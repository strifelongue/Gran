// SPDX-License-Identifier: GPL-3.0-only
// One catalogue per open document. Keep IDs stable for clipboard and undo.
// Older albums had independent sheet catalogues. Never merge by name alone.
function books47(){
 return [...new Set([B,...list36.map(x=>x?.b)].filter(Boolean))]
}
function share47(layers,defs,current){
 for(const b of books47()){
  if(layers){
   b.layers47=layers
   b.current47=current
  }
  if(defs)b.blocks47=defs
 }
}
function omitCatalog47(b){
 if(!b.layers47&&!b.blocks47)return
 delete b.layers47;delete b.blocks47;delete b.current47;b.shared47=true
}
function mergeCatalog47(){
 const books=books47()
 if(!books.some(b=>b.layers47||b.blocks47))return
 const current=books.find(b=>!b.shared47&&b.current47)?.current47
 const layers=[],defs=[],names=new Set(),titles=new Set()
 const combine=(existing,list,used,item)=>{
  const prior=list.find(x=>x.id===item.id)
  if(prior&&JSON.stringify(prior)===JSON.stringify(item))return prior.id
  const other=list.find(x=>x.name===item.name&&JSON.stringify({...x,id:null})===JSON.stringify({...item,id:null}))
  if(other){existing.set(item.id,other.id);return other.id}
  let name=item.name,i=1
  while(used.has(name.toLowerCase()))name=item.name.slice(0,51)+' ('+(++i)+')'
  used.add(name.toLowerCase())
  const id=prior?crypto.randomUUID():item.id
  list.push({...item,name,id})
  if(id!==item.id)existing.set(item.id,id)
  return id
 }
 for(const b of books){
  if(b.shared47){delete b.shared47;continue}
  const ls=new Map(),ds=new Map()
  for(const l of layers47(b))combine(ls,layers,names,l)
  for(const d of b.blocks47||[])combine(ds,defs,titles,d)
  if(ls.size||ds.size)for(const o of b.draw47||[]){
   if(ls.has(o.layer47||'0'))o.layer47=ls.get(o.layer47||'0')
   if(ds.has(o.def47))o.def47=ds.get(o.def47)
  }
 }
 share47(layers,defs,current||'0')
}
function inherit47(b,origin){
 if(origin.layers47){b.layers47=origin.layers47;b.current47=origin.current47}
 if(origin.blocks47)b.blocks47=origin.blocks47
}
function replaceOther47(b,rows,changes){
 const old=b.draw47||[],indexes=new Map(rows.map((o,i)=>[o,i]))
 if(b.paperDims003)b.paperDims003=b.paperDims003.filter(d=>{
  const refs=d.refs.map(r=>{
   if(r.n==null)return r
   const o=old[r.n],n=indexes.get(changes.get(o)||o)
   return n==null?null:{...r,n}
  })
  if(refs.some(r=>!r))return false
  d.refs=refs;return true
 })
 b.draw47=rows;paperViews003.delete(b)
}
// A note within a block uses paper millimetres relative to its insertion
// corner. Attached leader endpoints are resolved before detaching a view.
function freezeNote47(n){
 const copy=structuredClone(n)
 for(const t of [copy,...(copy.legs44||[])]){
  if(t.i!=null&&B.v[t.i]){
   const v=B.v[t.i],s=factor30(v)
   if(Number.isFinite(t.a)&&Number.isFinite(t.b)){
    t.a=(A[0]+v.x*A[2]+s*t.a)/W;t.b=(A[1]+v.y*A[3]+s*t.b)/H
   }
  }
  for(const key of ['i','id004','autoStamp003','detailStampE','pos003','auto003','pin34'])delete t[key]
 }
 return copy
}
function sheetDim47(m,st,title=false){
 if(!m||!m.q||!m.a||!m.b)return
 let axis=m.axis||0,refs,base
 if(m.k===1){
  axis=4
  refs=[m.a,m.b].map(edge49=>({fixed49:edge49.slice(0,2),edge49}))
  const [x,y,a,b]=m.a,[u,v,c,d]=m.b
  const det=(a-x)*(d-v)-(b-y)*(c-u)
  if(Math.abs(det)<1e-8)return
  const f=((u-x)*(d-v)-(v-y)*(c-u))/det
  base=[x+f*(a-x),y+f*(b-y)]
 }else if(m.k===2||m.k===4){
  axis=m.k===4?8:7
  base=m.a.slice(0,2)
  const [x,y]=base,u=m.b[0]-x,v=m.b[1]-y
  if(Math.hypot(u,v)<1e-8)return
  refs=[[x+u,y+v],[x-v,y+u],[x-u,y-v]].map(fixed49=>({fixed49}))
 }else{
  axis=[1,2].includes(axis)?axis:0
  refs=[m.a,m.b].map(p=>({fixed49:p.slice(0,2)}))
  base=m.a.slice(0,2).map((x,i)=>(x+m.b[i])/2)
 }
 const d={axis,refs,off:sub21(m.q,base),st:st.slice(),title,plane32:0}
 if(m.marker47)d.marker47=m.marker47
 if(m.textShift003)d.textShift003=m.textShift003.slice()
 if(m.note24)d.note24=m.note24
 if(m.k!==1&&m.v>0){
  const measured=axis>=7?Math.hypot(...sub21(m.b,base))*(axis===8?2:1):axis?Math.abs(m.a[axis-1]-m.b[axis-1]):Math.hypot(...sub21(m.a,m.b))
  if(measured>1e-8)d.ratio47=m.v/measured
 }
 return d
}
function wrapNote47(n){
 const copy=freezeNote47(n),x=copy.x*W,y=copy.y*H
 let {w,b}=measureNote003(copy)
 for(const tip of [copy,...(copy.legs44||[])])if(Number.isFinite(tip.a)&&Number.isFinite(tip.b)){
  tip.a=tip.a*W-x;tip.b=tip.b*H-y
 }
 delete copy.x;delete copy.y
 return {k:'label47',anno47:{note:copy},v:[x,y,x+w,y,x+w,y+b,x,y+b],closed:true,c:null,fill:copy.c,w:.15,override47:7}
}
function wrapDim47(t,d){
 const m=data31(t,d)
 if(!m)throw Error('Не удалось перенести размер')
 const value=sheetDim47(m,d.st,d.title)
 if(!value)throw Error('Проверьте размер')
 const marker=m.marker47
 const [x,y]=marker?m.q:m.a
 for(const r of value.refs){
  r.fixed49=sub21(r.fixed49,[x,y])
  if(r.edge49)r.edge49=r.edge49.map((z,i)=>z-(i%2?y:x))
 }
 const g=make19(m,{model:{mm:{px:1}},ds19:d.st},true)
 const v=marker?[x,y,...markerCorners47(g)]:[x,y,...(g?.ends||[m.q,m.b]).flatMap(p=>p.slice(0,2)),...m.b.slice(0,2)]
 return {k:'dim47',anno47:{dim:value},v,c:d.st[8],w:d.st[2],override47:7}
}
function unwrap47(o){
 const [x,y]=o.v
 const {note,dim}=structuredClone(o.anno47)
 if(note){
  note.x=x/W;note.y=y/H;note.c=o.fill||note.c
  for(const tip of [note,...(note.legs44||[])])if(Number.isFinite(tip.a)&&Number.isFinite(tip.b)){
   tip.a=(x+tip.a)/W;tip.b=(y+tip.b)/H
  }
  return note
 }
 for(const r of dim.refs){
  r.fixed49=[x+r.fixed49[0],y+r.fixed49[1]]
  if(r.edge49)r.edge49=r.edge49.map((z,i)=>z+(i%2?y:x))
 }
 dim.st[8]=o.c||dim.st[8]
 return dim
}
function mapAnnotation47(o,fn){
 const {note,dim}=structuredClone(o.anno47)
 const zero=fn([0,0]),relative=p=>sub21(fn(p),zero)
 const [u,v]=relative([1,0]),scale=Math.hypot(u,v)
 if(note){
  note.h*=scale
  for(const t of [note,...(note.legs44||[])])if(Number.isFinite(t.a)&&Number.isFinite(t.b))[t.a,t.b]=relative([t.a,t.b])
  note.turn47=(note.turn47||0)+Math.atan2(v,u)*180/Math.PI
  return {note}
 }
 for(const r of dim.refs){
  r.fixed49=relative(r.fixed49)
  if(r.edge49)r.edge49=[...relative(r.edge49.slice(0,2)),...relative(r.edge49.slice(2))]
 }
 if(dim.marker47){
  const mark=dim.marker47,up=relative([0,1])
  // Transform the label location with the block, but keep the lettering
  // right-reading when a flip parameter reflects the insert.
  const mirrored=u*up[1]-v*up[0]<0
  const glyph=mirrored?p=>[p[0]*scale,p[1]*scale]:relative
  mark.w*=scale
  mark.u=glyph(mark.u).map(n=>n/(scale||1))
  mark.paths=mark.paths.map(path=>{
   const out=[]
   for(let i=0;i<path.length;i+=2)out.push(...glyph(path.slice(i,i+2)))
   return out
  })
 }
 dim.off=relative(dim.off)
 if(dim.textShift003)dim.textShift003=relative(dim.textShift003)
 for(let i=0;i<5;i++)dim.st[i]*=scale
 if(dim.axis===1||dim.axis===2){
  if(Math.abs(u)<1e-7)dim.axis=3-dim.axis
  else if(Math.abs(v)>1e-7)dim.axis=0
 }
 return {dim}
}
function renderItem47(o){
 const n=unwrap47(o)
 if(o.anno47.note)return '<g data-block-text47="1">'+oldNotes31(false,null,n)+'</g>'
 return '<g data-block-dim47="1">'+draw31(sketchView003(),n,-1,0,null,false).replace(/ data-d31="[^"]+"/,'')+'</g>'
}
