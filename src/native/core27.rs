// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
use std::{cell::RefCell,collections::HashMap};

#[derive(Default)]
struct Core {
 p:Vec<f64>,
 out:Vec<f32>,
 hits:Vec<u32>,
 grid:HashMap<(i32,i32),Vec<usize>>,
 big:Vec<usize>
}

thread_local!{
 static CORE:RefCell<Core> = RefCell::new(Core::default());
}

#[no_mangle]
pub extern "C" fn input(n:usize)->*mut f64{
 CORE.with(|s|{
  let mut b=s.borrow_mut();
  b.p.resize(n,0.0);
  b.p.as_mut_ptr()
 })
}

fn cell(x:f64)->i32{
 (x/64.0).floor() as i32
}

#[no_mangle]
pub extern "C" fn index(){
 CORE.with(|s|{
  let mut b=s.borrow_mut();
  let Core{p,grid,big,..}=&mut *b;
  grid.clear();
  big.clear();
  for (n,v) in p.chunks_exact(5).enumerate(){
   let (x,u)=(cell(v[0].min(v[2])),cell(v[0].max(v[2])));
   let (y,w)=(cell(v[1].min(v[3])),cell(v[1].max(v[3])));
   if (u-x+1)*(w-y+1)>36{
    big.push(n);
    continue
   }
   for i in x..=u{
    for j in y..=w{
     grid.entry((i,j)).or_default().push(n)
    }
   }
  }
 })
}

#[no_mangle]
pub extern "C" fn query(x:f64,y:f64,r:f64)->usize{
 CORE.with(|s|{
  let mut b=s.borrow_mut();
  let Core{p,grid,big,hits,..}=&mut *b;
  hits.clear();

  let mut visit=|n:usize|{
   let v=&p[n*5..];
   let (u,w)=(v[2]-v[0],v[3]-v[1]);
   let (a,c)=(x-v[0],y-v[1]);
   let d=u*u+w*w;
   if d==0.0{return}
   let t=((a*u+c*w)/d).clamp(0.0,1.0);
   if (a-u*t).powi(2)+(c-w*t).powi(2)<=r*r+1e-10{
    hits.push(v[4] as u32)
   }
  };

  for &n in big.iter(){
   visit(n)
  }
  for i in cell(x-r)..=cell(x+r){
   for j in cell(y-r)..=cell(y+r){
    if let Some(list)=grid.get(&(i,j)){
     for &n in list{
      visit(n)
     }
    }
   }
  }
  hits.sort_unstable();
  hits.dedup();
  hits.len()
 })
}

#[no_mangle]
pub extern "C" fn hits()->*const u32{
 CORE.with(|s|s.borrow().hits.as_ptr())
}

#[no_mangle]
pub extern "C" fn depth(w:usize,h:usize)->*const f32{
 CORE.with(|s|{
  let mut b=s.borrow_mut();
  let Core{p,out,..}=&mut *b;
  let n=w*h;
  out.clear();
  out.resize(n*2+p.len()/3,0.0);

  let (zbuf,rest)=out.split_at_mut(n);
  let (ids,norm)=rest.split_at_mut(n);

  zbuf.fill(f32::NEG_INFINITY);
  ids.fill(-1.0);

  for (i,t) in p.chunks_exact(9).enumerate(){
   let (x,y,z)=(t[0],t[1],t[2]);
   let (a,b,c)=(t[3]-x,t[4]-y,t[5]-z);
   let (d,e,f)=(t[6]-x,t[7]-y,t[8]-z);
   let det=a*e-b*d;
   if det.abs()<1e-8{continue}

   let (u,v)=(b*f-c*e,c*d-a*f);
   let len=(u*u+v*v+det*det).sqrt()*det.signum();
   let j=i*3;

   norm[j]=(u/len) as f32;
   norm[j+1]=(v/len) as f32;
   norm[j+2]=(det/len) as f32;

   let left=x.min(t[3]).min(t[6]).ceil() as usize;
   let right=(x.max(t[3]).max(t[6]) as usize).min(w-1);
   let top=y.min(t[4]).min(t[7]).ceil() as usize;
   let bottom=(y.max(t[4]).max(t[7]) as usize).min(h-1);

   // Thin diagonal faces can have almost empty bounding boxes. Intersect
   // each row with the three expanded half-planes, leaving a pixel of
   // guard space. Keep the final barycentric and depth tests unchanged.
   let sign=det.signum();
   let slack=det.abs()*1.1e-7;
   for row in top..=bottom{
    let (mut begin,mut end)=(left,right);
    if right>left+24 {
     let dy=row as f64-y;
     for (slope,bias) in [(e,-dy*d),(-b,dy*a),(b-e,det+dy*(d-a))] {
      let m=slope*sign;
      if m.abs()<1e-6 {continue}
      let bound=x-(bias*sign+slack)/m;
      if m>0.0 {begin=begin.max((bound-1.0) as usize);}
      else {end=end.min((bound+1.0) as usize);}
     }
    }
    for col in begin..=end{
     let (dx,dy)=(col as f64-x,row as f64-y);
     let r=(dx*e-dy*d)/det;
     let s=(dy*a-dx*b)/det;

     if r< -1e-7||s< -1e-7||r+s>1.0000001{
      continue
     }

     let k=row*w+col;
     let height=z+c*r+f*s;

     if height>zbuf[k] as f64{
      zbuf[k]=height as f32;
      ids[k]=j as f32
     }
    }
   }
  }
  out.as_ptr()
 })
}