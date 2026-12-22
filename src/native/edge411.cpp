// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
#define NOMINMAX
#include <windows.h>
#include <vector>
#include <array>
#include <thread>
#include <mutex>
#include <atomic>
#include <algorithm>
#include <cmath>
#include <numeric>
#include <cstdio>
#include <memory>
#include <exception>
#include <stdexcept>
using namespace std;
using Id=unsigned;
constexpr double eps=1e-6;
struct Pt{double x,y,z;
 bool operator==(const Pt& b)const{return x==b.x&&y==b.y&&z==b.z;}
};
inline double side(Pt a,Pt b,Pt p){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
inline Pt ler(Pt a,Pt b,double t){return {a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t};}
struct Tri{
 Pt p[3]; double u,v,n;
 double dz(Pt a)const{return u*(a.x-p[0].x)+v*(a.y-p[0].y)+p[0].z-a.z;}
 bool covers(Pt a)const{return side(p[0],p[1],a)>eps&&side(p[1],p[2],a)>eps&&side(p[2],p[0],a)>eps&&dz(a)>eps*4;}
 bool inside(Pt a)const{return side(p[0],p[1],a)>=0&&side(p[1],p[2],a)>=0&&side(p[2],p[0],a)>=0;}
};
#include "gpu411.h"
struct Box{
 float l[5],h[5];
 void include(const Box& b){for(int k=0;k<5;k++){l[k]=min(l[k],b.l[k]);h[k]=max(h[k],b.h[k]);}}
 bool test(const Box& b)const{
  return h[0]>=b.l[0]&&l[0]<=b.h[0]&&h[1]>=b.l[1]&&l[1]<=b.h[1]&&h[2]>=b.l[2]&&l[2]<=b.h[2]&&h[3]>=b.l[3]&&l[3]<=b.h[3]&&h[4]>=b.l[4]&&l[4]<=b.h[4];
 }
};
struct Node{Box b;Id l,r,left,right;};
struct Seg{double x,y,u,v;};
struct Clip{double l=0,r=1;bool opp=false,same=false;};
// Only screen occlusion is clipped in XY. For a point on the triangle
// plane use its largest projection to avoid degeneracy at grazing angles.
template<bool intersection=false>
inline bool clip(const Tri& t,Pt a,Pt b,Clip& c){
 const int axis=intersection&&max(abs(t.u),abs(t.v))>1?(abs(t.u)>=abs(t.v)?0:1):2;
 for(int i=0;i<3;i++){
  Pt x=t.p[i],y=t.p[(i+1)%3];double h=side(x,y,a),g=side(x,y,b);
  if constexpr(intersection){
   if(axis!=2){
    const double sign=axis==0?copysign(1.,-t.u):copysign(1.,t.v);
    const double du=axis==0?y.y-x.y:y.x-x.x,dz=y.z-x.z;
    h=sign*(du*(a.z-x.z)-dz*(axis==0?a.y-x.y:a.x-x.x));
    g=sign*(du*(b.z-x.z)-dz*(axis==0?b.y-x.y:b.x-x.x));
   }
  }
  if(abs(h)<eps)h=0;if(abs(g)<eps)g=0;
  if(h<0&&g<0)return false;
  if(!h&&!g){if((b.x-a.x)*(y.x-x.x)+(b.y-a.y)*(y.y-x.y)<0)c.opp=true;else c.same=true;}
  if(h<0)c.l=max(c.l,h/(h-g));if(g<0)c.r=min(c.r,h/(h-g));if(c.l>=c.r)return false;
 }
 return true;
}
struct Job{
 const uint32_t* faceIds=nullptr;
 vector<double> packed;
 int threads=1;
 atomic<bool> cancel{false};atomic<int> stage{0},gpu{0};
 atomic<size_t> count{0};size_t total=0;
 double ax,ay,bx,by,limit;
 vector<Tri> T;vector<Box> B;vector<Id> order;vector<Node> nodes;
 vector<unsigned char> skip,hidden;
 vector<vector<Seg>> results;size_t length=0;
 HintMap hint;atomic<size_t> culled{0};
 template<class F> void parallel(size_t n,size_t batch,F f){
  atomic<size_t> at{0};mutex lock;exception_ptr err;vector<thread> pool;
  int priority=GetThreadPriority(GetCurrentThread());
  auto work=[&](){
   SetThreadPriority(GetCurrentThread(),THREAD_PRIORITY_BELOW_NORMAL);
   try{while(!cancel){
    size_t i=at.fetch_add(batch);if(i>=n)break;f(i,min(n,i+batch));
   }}catch(...){lock_guard<mutex> g(lock);err=current_exception();cancel=true;}
  };
  try{for(int j=1;j<threads&&j*batch<n;++j)pool.emplace_back(work);}catch(...){}
  work();if(priority!=THREAD_PRIORITY_ERROR_RETURN)SetThreadPriority(GetCurrentThread(),priority);for(auto& t:pool)t.join();if(err)rethrow_exception(err);
  if(cancel)throw runtime_error("stop");
 }
 Box box(Pt p,Pt q,Pt r,double tol)const{
  double a=p.x*ax+p.y*ay,b=q.x*ax+q.y*ay,c=r.x*ax+r.y*ay;
  double d=p.x*bx+p.y*by,e=q.x*bx+q.y*by,f=r.x*bx+r.y*by;
  return {{float(min({p.x,q.x,r.x})-eps),float(min({p.y,q.y,r.y})-eps),float(min({p.z,q.z,r.z})-eps),float(min({a,b,c})-tol),float(min({d,e,f})-tol)},
   {float(max({p.x,q.x,r.x})+eps),float(max({p.y,q.y,r.y})+eps),float(max({p.z,q.z,r.z})+eps),float(max({a,b,c})+tol),float(max({d,e,f})+tol)}};
 }
 static Id hashPt(Pt a){
  auto h=[](double x){uint64_t w=0;if(x!=0)memcpy(&w,&x,8);return Id((w^(w>>32))*0x9e3779b9u);};
  Id m=h(a.x)*73856093u ^ h(a.y)*19349663u ^ h(a.z)*83492791u;m^=m>>16;m*=0x85ebca6bu;return m^(m>>13);
 }
 void cut(){
  size_t n=T.size(),sz=1;while(sz<4*n)sz*=2;
  vector<Id> heads(sz),next(3*n);skip.resize(n);
  // Matching uses identical projected vertices, independent of the order of BVH construction.
  for(Id i=0;i<n&&!cancel;i++){
   auto& t=T[i];if(!t.n)continue;auto p=t.p;
   Id h[3]={hashPt(p[0]),hashPt(p[1]),hashPt(p[2])};
   for(Id k=0;k<3;k++){
    Id slot=(h[k]+h[(k+1)%3])&(sz-1);
    for(Id j=heads[slot];j;j=next[j-1]){
     Id u=(j-1)/3,l=(j-1)%3;auto& q=T[u];
     if(faceIds&&faceIds[i]!=faceIds[u])continue;
     if(p[k]==q.p[(l+1)%3]&&p[(k+1)%3]==q.p[l]&&1+t.u*q.u+t.v*q.v>=limit*t.n*q.n){
      skip[i]|=1<<k;skip[u]|=1<<l;break;
     }
    }
    next[3*i+k]=heads[slot];heads[slot]=3*i+k+1;
   }
  }
 }
 void make(Id no,Id l,Id r,int depth,vector<array<Id,3>>* todo){
  if(cancel)return;
  if(todo&&depth==0){todo->push_back({no,l,r});return;}
  auto& v=nodes[no];v.l=l;v.r=r;v.b=B[order[l]];double w[5]={};
  for(Id j=l;j<r;j++){auto& b=B[order[j]];v.b.include(b);for(int k=0;k<5;k++)w[k]+=b.h[k]-b.l[k];}
  if(r-l<=10){sort(order.begin()+l,order.begin()+r,[&](Id a,Id b){return B[a].h[2]>B[b].h[2];});return;}
  int k=0;double best=-1;
  for(int j=0;j<5;j++){double span=v.b.h[j]-v.b.l[j],s=span*span/(1e-9+span+12*w[j]/(r-l));if(s>best){best=s;k=j;}}
  Id mid=l+(r-l)/2;
  nth_element(order.begin()+l,order.begin()+mid,order.begin()+r,[&](Id a,Id b){return B[a].l[k]+B[a].h[k]<B[b].l[k]+B[b].h[k];});
  v.left=2*no;v.right=2*no+1;
  make(v.left,l,mid,depth-1,todo);make(v.right,mid,r,depth-1,todo);
 }
 void index(){
  Id n=Id(T.size());order.reserve(n);for(Id i=0;i<n;i++)if(T[i].n)order.push_back(i);
  if(order.empty())throw runtime_error("empty");
  size_t size=1;while(size*10<order.size())size*=2;nodes.resize(2*size);
  vector<array<Id,3>> tasks;make(1,0,Id(order.size()),6,&tasks);
  parallel(tasks.size(),1,[&](size_t i,size_t){auto a=tasks[i];make(a[0],a[1],a[2],0,nullptr);});
  for(auto& n:nodes)if(n.left&&nodes[n.left].b.h[2]<nodes[n.right].b.h[2])swap(n.left,n.right);
 }
 template<class F> void scan(const Box& query,F fn)const{
  Id stack[64],top=0;stack[top++]=1;
  while(top){
   auto& node=nodes[stack[--top]];
   if(!node.b.test(query))continue;
   if(node.left){stack[top++]=node.right;stack[top++]=node.left;}
   else for(Id j=node.l;j<node.r;j++){
    Id i=order[j];if(B[i].h[2]<query.l[2])break;
    if(B[i].test(query)&&fn(i))return;
   }
  }
 }
 void edge(Pt a,Pt b,Id i,Id other,vector<Seg>& out)const{
  double len=hypot(a.x-b.x,a.y-b.y);if(len<eps)return;
  auto& t=T[i];Box z=box(a,b,b,0);z.h[2]=INFINITY;
  using Interval=pair<double,double>;
  vector<Interval> parts,buf;parts.emplace_back(0,1);
  auto test=[&](Id j){
   if(i==j||j==other)return false;
   auto& q=T[j];double x=q.dz(a),y=q.dz(b);if(x< -eps&&y< -eps)return false;
   Clip c;if(!clip(q,a,b,c))return false;
   double l=c.l,r=c.r;
   if(abs(x)<eps&&abs(y)<eps){
    if(other!=UINT_MAX||c.same||(faceIds&&faceIds[i]!=faceIds[j])||(!c.opp&&abs(t.u-q.u)+abs(t.v-q.v)>eps)||1+t.u*q.u+t.v*q.v<limit*t.n*q.n)return false;
   }else{
    if(c.opp||max(x,y)<=eps)return false;
    if(x<0)l=max(l,x/(x-y));if(y<0)r=min(r,x/(x-y));
   }
   if(r<=l||r<=parts.front().first||l>=parts.back().second)return false;
   if(l<=parts.front().first&&r>=parts.back().second){parts.clear();return true;}
   buf.clear();for(auto [s,e]:parts){if(s<l)buf.emplace_back(s,min(e,l));if(e>r)buf.emplace_back(max(s,r),e);}
   parts.swap(buf);return parts.empty();
  };
  Id g=hint.get((a.x+b.x)*.5,(a.y+b.y)*.5);
  if(g&&g<=T.size()&&B[g-1].test(z)&&test(g-1))return;
  scan(z,test);
  for(auto [s,e]:parts)if((e-s)*len>eps){Pt p=ler(a,b,s),q=ler(a,b,e);out.push_back({p.x,p.y,q.x,q.y});}
 }
 void visible(Id i,vector<Seg>& out)const{
  auto& t=T[i];if(!t.n||hidden[i])return;auto p=t.p;
  for(int k=0;k<3;k++)if(!(skip[i]&(1<<k)))edge(p[k],p[(k+1)%3],i,UINT_MAX,out);
  scan(B[i],[&](Id j){
   if(j<=i||hidden[j])return false;auto& q=T[j];
   double d[3]={q.dz(p[0]),q.dz(p[1]),q.dz(p[2])};
   if(min({d[0],d[1],d[2]})>=-eps*q.n||max({d[0],d[1],d[2]})<=eps*q.n)return false;
   Pt s[3];int cnt=0;
   for(int k=0;k<3;k++){int h=(k+1)%3;if(d[k]==0)s[cnt++]=p[k];if(d[k]*d[h]<0)s[cnt++]=ler(p[k],p[h],d[k]/(d[k]-d[h]));}
   Clip c;if(cnt>=2&&clip<true>(q,s[0],s[1],c))edge(ler(s[0],s[1],c.l),ler(s[0],s[1],c.r),i,j,out);
   return false;
  });
 }

 void run(const Pt* src,size_t n,const double* args,int up,int nt,int res){
  stage=1;threads=max(1,min(int(thread::hardware_concurrency()),nt));total=n;
  if(!n||n>UINT_MAX/3)throw runtime_error("size");
  double ca=args[0],sa=args[1],ce=args[2],se=args[3];limit=args[4];
  ax=sa*se;ay=-ca;bx=ca*se;by=sa;
  T.resize(n);B.resize(n);hidden.resize(n);
  parallel(n,4096,[&](size_t l,size_t r){
   for(size_t i=l;i<r;++i)for(int j=0;j<3;j++){
    auto [x,y,z]=src[3*i+j];if(up==1){swap(y,z);y=-y;}else if(up==2){swap(x,z);x=-x;}
    double d=x*sa-y*ca;
    Pt a{x*ca+y*sa,d*se-z*ce,d*ce+z*se};
    if(!isfinite(a.x)||!isfinite(a.y)||!isfinite(a.z))throw runtime_error("NaN");
    T[i].p[j]=a;
   }
  });
  double l=INFINITY,t=l,r=-l,b=-l,mid=0;
  for(auto& q:T)for(auto a:q.p){l=min(l,a.x);r=max(r,a.x);t=min(t,a.y);b=max(b,a.y);mid+=a.z/(n*3);}
  double k=3184/max(r-l,b-t);if(!isfinite(k))throw runtime_error("projection");
  parallel(n,4096,[&](size_t i,size_t end){
   for(;i<end;i++){
    auto& q=T[i];for(auto& a:q.p){a.x=(a.x-l)*k;a.y=(a.y-t)*k;a.z=(a.z-mid)*k;}
    auto [a,b,c]=q.p;double D=side(a,b,c);
    // A numerically edge-on strip must not occlude its own silhouette.
    if(abs(D)<1e-8||abs(D)<1e-9*max({abs(b.x-a.x),abs(b.y-a.y),abs(c.x-a.x),abs(c.y-a.y),abs(c.x-b.x),abs(c.y-b.y)}))continue;
    q.u=((b.z-a.z)*(c.y-a.y)-(c.z-a.z)*(b.y-a.y))/D;
    q.v=((c.z-a.z)*(b.x-a.x)-(b.z-a.z)*(c.x-a.x))/D;
    q.n=hypot(q.u,q.v,1.0);if(D<0)swap(q.p[1],q.p[2]);
    double tol=eps+3*eps*(max({a.x,b.x,c.x})-min({a.x,b.x,c.x})+max({a.y,b.y,c.y})-min({a.y,b.y,c.y}))/abs(D);
    B[i]=box(a,b,c,tol);
   }
  });
  stage=2;
  thread gpuThread;
  if(res)try{gpuThread=thread([&]{
   SetThreadPriority(GetCurrentThread(),THREAD_PRIORITY_BELOW_NORMAL);
   try{hint.render(T.data(),n,res,cancel);gpu=hint.size?1:-1;}catch(...){gpu=-1;}
  });}catch(...){gpu=-1;}
  try{cut();stage=3;index();}catch(...){cancel=true;if(gpuThread.joinable())gpuThread.join();throw;}
  if(gpuThread.joinable())gpuThread.join();
  stage=4;
  if(hint.size)parallel(n,4096,[&](size_t i,size_t end){
   size_t hits=0;
   for(;i<end;++i){
    auto p=T[i].p;
    Id g=hint.get((p[0].x+p[1].x+p[2].x)/3,(p[0].y+p[1].y+p[2].y)/3);
    if(!g||g>n||g-1==i)continue;
    auto& q=T[g-1];
    if(q.n&&q.covers(p[0])&&q.covers(p[1])&&q.covers(p[2])){hidden[i]=1;hits++;}
   }
   culled+=hits;
  });
  stage=5;size_t chunk=256;results.resize((n+chunk-1)/chunk);
  parallel(n,chunk,[&](size_t i,size_t end){
   size_t start=i;auto& out=results[i/chunk];
   for(;i<end&&!cancel;++i)visible(Id(i),out);
   count+=end-start;
  });
  for(auto& a:results)length+=a.size();
  stage=6;
 }
};
#include "graph411.h"
#define API extern "C" __declspec(dllexport)
API Job* New411(){try{return new Job;}catch(...){return nullptr;}}
API void Del411(Job* p){delete p;}
API void Cancel411(Job* p){p->cancel=true;}
API int Stage411(Job* p){auto s=p->stage.load();return s*1000+(p->gpu+1)*100+(s==5?int(p->count*99/p->total):0);}
API long long Run411(Job* p,const Pt* src,size_t n,double* args,int up,int threads,int res){
 try{p->run(src,n,args,up,threads,res);planar::assemble(*p);return p->packed.size();}catch(...){return -1;}
}
API long long Step003(Job* p,const Pt* src,size_t n,double* args,int up,int threads,int res){
 static_assert(sizeof(Pt)==3*sizeof(double));
 p->faceIds=reinterpret_cast<const uint32_t*>(src+3*n);
 return Run411(p,src,n,args,up,threads,res);
}
API int Copy411(Job* p,void* dest,size_t n){
 if(n!=p->packed.size())return 0;
 memcpy(dest,p->packed.data(),8*n);return 1;
}
