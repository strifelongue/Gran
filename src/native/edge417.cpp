// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
#include "edge411.cpp"
API long long Rings417(Job* job,const Seg* in,size_t count,int threads){
 try{
  if(!job||!in||count==0||count>50000000)return -1;
  job->threads=max(1,min(threads,int(thread::hardware_concurrency())));
  planar::Graph g(*job);
  g.point.reserve(count);g.verts.reserve(count);g.edges.reserve(count);g.seen.reserve(count);
  for(size_t i=0;i<count;i++){
   auto s=in[i];
   if(job->cancel||!(s.x>=1&&s.y>=1&&s.u>=1&&s.v>=1&&s.x<=2000&&s.y<=2000&&s.u<=2000&&s.v<=2000))return -1;
   g.add(s);
  }
  g.compute();
  size_t n=1;
  for(auto& a:g.rings)n+=a.xy.size()+4;
  auto& v=job->packed;v.reserve(n);v.push_back(double(g.rings.size()));
  for(auto& a:g.rings){
   v.insert(v.end(),{double(a.xy.size()),a.area,a.x,a.y});v.insert(v.end(),a.xy.begin(),a.xy.end());
  }
  return v.size();
 }catch(...){return -1;}
}
