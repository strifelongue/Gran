// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
#include <unordered_map>
#include <unordered_set>
namespace planar {
using Key=uint64_t;
struct Vertex{double x,y;vector<Id> out;};
struct Bounds{
 double x,y,X,Y;
 void add(Bounds b){x=min(x,b.x);y=min(y,b.y);X=max(X,b.X);Y=max(Y,b.Y);}
 bool over(Bounds b)const{return x<=b.X+eps&&X>=b.x-eps&&y<=b.Y+eps&&Y>=b.y-eps;}
 double center(bool k)const{return k?y+Y:x+X;}
};
struct Segment{Id a,b;double u,v;Bounds box;};
struct Cell{Bounds b;Id l,r;};
struct Link{Id a,b,next;bool used;double angle;};
struct Ring{vector<double> xy;double area,x,y;};
struct Graph{
 Job& job;
 vector<Vertex> verts;unordered_map<Key,Id> point;
 vector<Segment> edges;vector<Id> perm;vector<Cell> tree;
 vector<Link> links;vector<Ring> rings;vector<Seg> lines;
 unordered_set<Key> seen;
 explicit Graph(Job& j):job(j){}
 static Key key(int a,int b){return (Key(Id(a))<<32)|Id(b);}
 Id node(double x,double y){
  int a=int(floor(x*1e5+.5)),b=int(floor(y*1e5+.5));
  // One snapped vertex per 3x3 cell, retain the legacy lexicographic tie break.
  int u=a/3,v=b/3;Key k=key(u,v);
  auto it=point.find(k);if(it!=point.end()&&verts[it->second].x==a/1e5&&verts[it->second].y==b/1e5)return it->second;
  Id best=UINT_MAX;
  for(int i=(a-2)/3;i<=(a+2)/3;i++)for(int j=(b-2)/3;j<=(b+2)/3;j++){
   auto h=point.find(key(i,j));if(h==point.end())continue;
   auto f=h->second;auto& z=verts[f];
   if(abs(z.x*1e5-a)>2.1||abs(z.y*1e5-b)>2.1)continue;
   if(best==UINT_MAX||z.x<verts[best].x||(z.x==verts[best].x&&z.y<verts[best].y))best=f;
  }
  if(best!=UINT_MAX)return best;
  Id id=Id(verts.size());point.emplace(k,id);verts.push_back({a/1e5,b/1e5,{}});return id;
 }
 void add(Seg p){
  Id a=node(p.x,p.y),b=node(p.u,p.v);
  if(a==b||!seen.insert(key(min(a,b),max(a,b))).second)return;
  auto& v=verts[a];auto& w=verts[b];
  edges.push_back({a,b,w.x-v.x,w.y-v.y,{min(v.x,w.x),min(v.y,w.y),max(v.x,w.x),max(v.y,w.y)}});
 }
 void build(Id h,Id l,Id r,vector<Id>& traversal){
  auto& c=tree[h];c={edges[perm[l]].box,l,r};
  for(Id j=l+1;j<r;j++)c.b.add(edges[perm[j]].box);
  if(r-l<12){if(h==1)traversal=perm;return;}
  bool k=c.b.X-c.b.x<=c.b.Y-c.b.y;Id mid=l+(r-l)/2;
  auto less=[&](Id a,Id b){return edges[a].box.center(k)<edges[b].box.center(k);};
  if(h==1){
   // Match the first split in tree39: this fixes vertex insertion and face ordering.
   int64_t lo=l,hi=r-1;
   for(int pass=0;lo<hi;pass++){
    if(pass>=48){stable_sort(perm.begin(),perm.end(),less);break;}
    Id pivot=perm[(lo+hi)/2];auto i=lo,j=hi;
    while(i<=j){
     while(i<hi&&less(perm[i],pivot))++i;while(j>lo&&less(pivot,perm[j]))--j;
     if(i<=j){swap(perm[i],perm[j]);i++;j--;}
    }
    if(mid<=j)hi=j;else if(mid>=i)lo=i;else break;
   }
   traversal=perm;
  }else nth_element(perm.begin()+l,perm.begin()+mid,perm.begin()+r,less);
  build(h*2,l,mid,traversal);build(h*2+1,mid,r,traversal);
 }
 void split(Id index,vector<double>& ts)const{
  auto& e=edges[index];auto& a=verts[e.a];double len=e.u*e.u+e.v*e.v,epsLen=.000012*sqrt(len);
  Id stack[64],top=0;stack[top++]=1;
  while(top){
   Id h=stack[--top];auto& c=tree[h];if(!c.b.over(e.box))continue;
   if(c.r-c.l>=12){stack[top++]=h*2;stack[top++]=h*2+1;continue;}
   for(Id i=c.l;i<c.r;i++){
    Id j=perm[i];if(j==index)continue;
    auto& f=edges[j];if(!e.box.over(f.box))continue;
    double x=verts[f.a].x-a.x,y=verts[f.a].y-a.y,d=e.u*f.v-e.v*f.u;
    if(abs(d)>1e-10){
     double m=(x*f.v-y*f.u)/d,n=(x*e.v-y*e.u)/d;
     if(m>0&&m<1&&n>=-1e-8&&n<=1.00000001)ts.push_back(m);
    }
    for(Id id:{f.a,f.b}){
     double x=verts[id].x-a.x,y=verts[id].y-a.y;
     if(abs(x*e.v-y*e.u)<epsLen){double m=(x*e.u+y*e.v)/len;if(m>0&&m<1)ts.push_back(m);}
    }
   }
  }
  sort(ts.begin(),ts.end());
 }
 void link(Id a,Id b){
  auto& v=verts[a];auto& w=verts[b];
  v.out.push_back(Id(links.size()));links.push_back({a,b,0,false,atan2(w.y-v.y,w.x-v.x)});
 }
 void compute(){
  if(edges.empty())return;
  seen.clear();size_t size=1;while(size*11<edges.size())size*=2;tree.resize(2*size);
  perm.resize(edges.size());iota(perm.begin(),perm.end(),0u);vector<Id> traversal;build(1,0,Id(perm.size()),traversal);
  vector<vector<double>> cuts(edges.size());
  job.parallel(edges.size(),128,[&](size_t i,size_t end){for(;i<end;i++)split(Id(i),cuts[i]);});
  links.reserve(2*edges.size());lines.reserve(edges.size());
  for(Id idx:traversal){
   if(job.cancel)throw runtime_error("stop");
   auto& e=edges[idx];Id a=e.a;auto& t=cuts[idx];
   for(size_t j=0;j<=t.size();j++){
    Id b=j==t.size()?e.b:node(verts[e.a].x+t[j]*e.u,verts[e.a].y+t[j]*e.v);
    if(a==b)continue;
    if(seen.insert(key(min(a,b),max(a,b))).second){
     lines.push_back({verts[a].x,verts[a].y,verts[b].x,verts[b].y});link(a,b);link(b,a);
    }
    a=b;
   }
  }
  for(auto& v:verts){
   auto& w=v.out;
   sort(w.begin(),w.end(),[&](Id a,Id b){return links[a].angle==links[b].angle?a<b:links[a].angle<links[b].angle;});
   for(size_t j=0;j<w.size();j++)links[w[j]^1].next=w[j?j-1:w.size()-1];
  }
  for(auto& v:verts)for(auto first:v.out)if(!links[first].used){
   Ring ring{};Id j=first;double best=0;
   do{
    auto& t=links[j];t.used=true;auto& a=verts[t.a];auto& b=verts[t.b];
    double x=b.x-a.x,y=b.y-a.y,len=hypot(x,y);
    ring.area+=a.x*b.y-b.x*a.y;ring.xy.push_back(a.x);ring.xy.push_back(a.y);
    if(len>best){best=len;ring.x=(a.x+b.x)/2-y*.00004/len;ring.y=(a.y+b.y)/2+x*.00004/len;}
    j=t.next;
   }while(j!=first);
   if(abs(ring.area)>.000001){ring.area/=2;ring.xy.push_back(v.x);ring.xy.push_back(v.y);rings.push_back(std::move(ring));}
  }
 }
};
void assemble(Job& job){
 if(!job.length)throw runtime_error("empty");
 double x=INFINITY,y=x,r=-x,b=-x;
 for(auto& batch:job.results)for(auto p:batch){
  x=min({x,p.x,p.u});y=min({y,p.y,p.v});r=max({r,p.x,p.u});b=max({b,p.y,p.v});
 }
 double scale=1540/max(r-x,b-y);if(!isfinite(scale))throw runtime_error("scale");
 vector<Seg> lines;vector<Ring> skin;
 {
  Graph g(job);
  for(auto& batch:job.results){
   if(job.cancel)throw runtime_error("stop");
   for(auto p:batch)g.add({(p.x-x)*scale+14,(p.y-y)*scale+14,(p.u-x)*scale+14,(p.v-y)*scale+14});
   vector<Seg>().swap(batch);
  }
  g.compute();lines=std::move(g.lines);
  for(auto& a:g.rings){
   Pt p={(a.x-14)/scale+x,(a.y-14)/scale+y,0};auto z=job.box(p,p,p,0);z.l[2]=-INFINITY;z.h[2]=INFINITY;
   bool inside=false;job.scan(z,[&](Id j){return inside=job.T[j].inside(p);});
   if(!inside)skin.push_back(std::move(a));
  }
 }
 if(skin.empty()||lines.empty())throw runtime_error("silhouette");
 job.stage=7;vector<Tri>().swap(job.T);vector<Box>().swap(job.B);vector<Node>().swap(job.nodes);
 // Weld only endpoints connected by a micro-segment in the fill graph.
 // Keep the original linework intact for dimensions, snapping and export.
 Graph g(job);
 {
  unordered_map<Key,Key> parent;
  auto key=[](double x,double y){return Graph::key(int(floor(x*1e5+.5)),int(floor(y*1e5+.5)));};
  auto root=[&](Key id){
   auto p=parent.find(id);
   while(p!=parent.end()){id=p->second;p=parent.find(id);}
   return id;
  };
  for(auto p:lines)if(abs(p.x-p.u)<.0005&&abs(p.y-p.v)<.0005){
   auto a=root(key(p.x,p.y)),b=root(key(p.u,p.v));
   if(a!=b)parent[b]=a;
  }
  auto weld=[&](double& x,double& y){
   auto id=root(key(x,y));x=Id(id>>32)/1e5;y=Id(id)/1e5;
  };
  for(auto p:lines){
   if(!parent.empty()){weld(p.x,p.y);weld(p.u,p.v);}
   g.add(p);
  }
 }
 g.compute();
 auto& out=job.packed;
 out={ceil((r-x)*scale)+28,ceil((b-y)*scale)+28,double(lines.size()),double(skin.size()),double(g.rings.size()),double(job.culled.load())};
 for(auto p:lines)out.insert(out.end(),{p.x,p.y,p.u,p.v});
 for(auto group:{&skin,&g.rings})for(auto& a:*group){
  out.insert(out.end(),{double(a.xy.size()),a.area,a.x,a.y});out.insert(out.end(),a.xy.begin(),a.xy.end());
 }
 out.insert(out.end(),{x,y,scale});
 job.stage=8;
}
}

