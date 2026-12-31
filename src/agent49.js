// SPDX-License-Identifier: GPL-3.0-only
// This adapter is inside the sheet editor's closure. Never evaluate client code.
;(()=>{
 if(!window.granAgent49&&!window.host442)return
 const undo=[],wait49=()=>new Promise(ok=>{const timer=setTimeout(ok,80);requestAnimationFrame(()=>{clearTimeout(timer);ok()})})
 let lastFile,active=false
 function require49(ok,message){if(!ok)throw Error(message)}
 const current=a=>a.view??(B.v[J]?J:B.i)
 const center=t=>[A[0]+t.x*A[2],A[1]+t.y*A[3]]
 function summary(){
  keep36()
  return {sheet:at36,size:[W,H],units:'paper mm',currentView:current({}),
   sheets:list36.map(({b},i)=>({sheet:i,name:label36(i),views:b.v.length,notes:b.notes30?.length||0,camera:b.v.some(t=>t.detailE)?b.presentation51?.camera93:undefined,template:b.c,fields:b.f})),
   views:B.v.map((t,view)=>{
    const p=doc31(t),m=p.model
    return {view,name:p.name,empty:!!m.empty35,hatchLines:m.sectionHatch10?.length||0,kind:t.cutMark10?'section':t.detailE?'detail':'view',center:center(t),scale:t.r30||null,fit:t.z,lines:m.lines.length,
     dimensions:(p.sheet31||[]).map((d,i)=>({dimension:i,mm:data31(t,d)?.v})),visibleParts:m.detectE?.length||0,cadAnnotations:m.notes48?.length||0,bom:t.partsBill003?.rows?.length||0}
   }),notes:(B.notes30||[]).slice(0,24).map((n,note)=>({note,text:n.text,view:n.i,at:[n.x*W,n.y*H],rows:n.bill003?.rows.length,symbol:n.mark5?.kind})),
   sketch:B.draw47?.length||0,blocks:B.blocks47?.length||0}
 }
 async function geometry(a,t){
  const m=doc31(t).model,start=a.offset||0,limit=a.limit??20
  const page=(arr,fn)=>({total:arr.length,offset:start,items:arr.slice(start,start+limit).map((o,j)=>fn(o,start+j))})
  if(a.kind==='solids'){
   const source=await sectionSourceFor10(t)
   require49(source,'No embedded 3D source in this view')
   const {mesh,owner004,names004}=source,bodies=new Map(),unit=source.mmPerUnit003||1
   let tri=0
   for(const chunk of mesh.blocks410||[mesh])for(let i=0;i<chunk.length;i+=9,tri++){
    const body=(mesh.faces?owner004?.[mesh.faces[tri]]||1:mesh.bodyIds003?.[tri]||1)-1
    let row=bodies.get(body)
    if(!row){
     const low=[Infinity,Infinity,Infinity]
     bodies.set(body,row={body,name:names004?.[body]||mesh.bodies003?.[body]?.blockName,triangles:0,low,high:low.map(v=>-v)})
    }
    row.triangles++
    for(let k=0;k<9;k++){
     const x=chunk[i+k]*unit,axis=k%3
     row.low[axis]=Math.min(row.low[axis],x);row.high[axis]=Math.max(row.high[axis],x)
    }
   }
   return {units:'model mm',mmPerUnit:unit,triangles:tri,...page([...bodies.values()],o=>o)}
  }
  if(a.kind==='lines')return page(m.lines,(p,line)=>{
   const first=a.firstVertex??0,length=clamp(p.length/2-first,0,64)
   const points=Array.from({length},(_,i)=>paper31(t,p.slice(2*(i+first),2*(i+first+1))))
   return {line,vertices:p.length/2,first,points,kind:m.cad46?.kinds47?.[line]}
  })
  if(a.kind==='blocks')return page(m.cad46?.graphs47||B.blocks47||[],(g,block)=>({block,name:g.name,parameters:(g.controls||g.dynamic47?.controls||[]).map(c=>({name:c.label,value:c.value}))}))
  if(a.kind==='cadNotes')return page(m.notes48||[],(n,id)=>({id,kind:n.kind,text:n.text}))
  if(a.kind==='annotations')return page(B.notes30||[],(n,note)=>({note,text:n.text,at:[n.x*W,n.y*H],view:n.i,symbol:n.mark5,rows:n.bill003?.rows}))
  const detections=t.catalog004||m.detectE||[],[x,y]=center(t),f=factor30(t)
  const parts=page(detections,p=>({body:p.id004,name:p.text,anchor:[x+p.a*f,y+p.b*f]}))
  const positions=t.partsBill003?positions9(t.partsBill003):[]
  const inventory=page(t.partsBill003?.rows||[],([name,count],i)=>({position:positions[i],name,count}))
  return {visible:parts,inventory,lines:m.lines.length,unit:unit30(t)||null,source:m.format003,modelBounds:bbox(m.lines)}
 }
 async function picture(a,t){
  await window.openGostReady
  const model=a.target==='model',v=model?model29(t):null
  const xml=model?v.s:svgSheet49(),width=a.width||1440,height=Math.max(1,Math.round(width*(model?v.h/v.w:H/W)))
  require49(height<=8192,'Image too tall. Reduce width.')
  const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
  try{
   const img=new Image();img.src=url;await img.decode()
   const cv=document.createElement('canvas');cv.width=width;cv.height=height
   const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,width,height);c.drawImage(img,0,0,width,height)
   return {width,height,image:cv.toDataURL('image/png').split(',')[1]}
  }finally{URL.revokeObjectURL(url)}
 }
 function check(){
  const legs=[]
  const nodes=rects46(true),r=page29.querySelector('svg').getBoundingClientRect(),boxes=[],issues=[]
  for(const [item,q] of nodes){
   if(!item||!q.width||!q.height)continue
   const vi=B.v.indexOf(item),ni=B.notes30?.indexOf(item)??-1
   const view=vi<0&&ni<0?B.v.findIndex(t=>doc31(t).sheet31?.includes(item)):-1
   const id=vi>=0?'view:'+vi:ni>=0?'note:'+ni:view<0?'paper-dimension:'+B.paperDims003?.indexOf(item):'dimension:'+view+':'+doc31(B.v[view]).sheet31.indexOf(item)
   let x=(q.left-r.left)*W/r.width,y=(q.top-r.top)*H/r.height,w=q.width*W/r.width,h=q.height*H/r.height
   // Ignore the natural overlap between a leader shaft and its own projection.
   if(ni>=0&&!item.fig49){
    if(item.k&&!item.mark5){
     const paths=[]
     reserveLeader49(item,[],paths)
     for(const p of paths)legs.push({p,id})
    }
    const size=item.bill003?billSize003(item):measureNote003(item)
    x=item.x*W;y=item.y*H;w=size.w;h=size.b
   }
   if(x<-.05||y<-.05||x+w>W+.05||y+h>H+.05)issues.push({overflow:id})
   // Extension lines necessarily touch their parent view. For dimensions
   // use the actual rotated text box, still check overall bounds above.
   if(view>=0){
    const text=page29.querySelector('[data-d31="'+view+','+doc31(B.v[view]).sheet31.indexOf(item)+'"] > rect:not([data-handle003])')?.getBoundingClientRect()
    if(text?.width){
     x=(text.left-r.left)*W/r.width;y=(text.top-r.top)*H/r.height
     w=text.width*W/r.width;h=text.height*H/r.height
    }
   }
   boxes.push({id,x,y,right:x+w,bottom:y+h,vi,ni})
  }
  legs.sort((a,b)=>Math.min(a.p[0],a.p[2])-Math.min(b.p[0],b.p[2]))
  for(let i=0;i<legs.length&&issues.length<200;i++){
   const {p,id}=legs[i]
   for(let j=i+1;j<legs.length&&issues.length<200;j++){
    const other=legs[j],q=other.p
    if(Math.min(q[0],q[2])>Math.max(p[0],p[2]))break
    if(id!==other.id&&crossLeader49(p,q))issues.push({crossing:[id,other.id]})
   }
  }
  boxes.sort((a,b)=>a.x-b.x)
  for(let i=0;i<boxes.length&&issues.length<200;i++){
   const a=boxes[i]
   for(let j=i+1;j<boxes.length&&boxes[j].x<a.right-.05&&issues.length<200;j++){
    const b=boxes[j]
    if(a.y>=b.bottom-.05||a.bottom<=b.y+.05)continue
    // Empty corners of the projection's bounding box often contain labels.
    const v=a.vi>=0?a:b,n=v===a?b:a
    if(v.vi>=0&&n.ni>=0){
     const t=B.v[v.vi],outline=t.outline003
     if(outline?.length===96&&v.bottom>v.y){
      const f=factor30(t),[left,top]=paper31(t,[0,0]),h=doc31(t).model.H*f
      if(!outline.some((span,k)=>span&&top+k*h/96<n.bottom&&top+(k+1)*h/96>n.y&&
        left+span[0]*f<n.right&&left+span[1]*f>n.x))continue
     }
    }
    issues.push({overlap:[a.id,b.id]})
   }
  }
  return {checked:boxes.length,issues,truncated:issues.length>=200,method:'leader intersections and paper bounding boxes of views, note bodies, tables and dimension text'}
 }
 async function show(){
  await wait49()
  if(!dialog29.open)open29()
  else draw29()
  await wait49()
 }
 async function restore(s){
  if($('source').open)$('source').close()
  window.add29=false
  await inputProject(s);await show()
 }
 async function open(a,input,adding){
  const derived=a.sectionAxis||a.detailRadius
  require49(!derived||adding&&!input&&!(a.sectionAxis&&a.detailRadius),'Specify one section or detail, from an existing view')
  const file=input?input:adding&&!derived&&a.sourceView==null&&lastFile
  const ext=file?file.name.split('.').pop().toLowerCase():''
  require49(ext!=='dwg'||['plan','solid'].includes(a.cadMode),'DWG: select cadMode plan (2D) or solid (3D)')
  require49(!active||adding||a.replace,'Project already open. Save it before using replace=true.')
  const [yaw,alt]=({front:[0,0],back:[180,0],top:[0,90],bottom:[0,-90],left:[-90,0],right:[90,0],iso:[45,35.26438968]})[a.direction||'iso']
  const camera={yaw:a.yaw??yaw,alt:a.alt??alt}
  if(['X','Y','Z'].includes(a.up))camera.up=a.up
  if(a.crease!=null){
   require49(Number.isInteger(a.crease)&&a.crease>=2&&a.crease<=85,'Edge angle must be 2–85°')
   camera.crease=a.crease
  }
  if(adding){
   require49(B.v.length<100,'Sheet already has 100 views')
   require49(!input||a.sourceView==null,'Use file or sourceView')
   if(!file){
    const t=B.v[a.sourceView??current(a)]
    require49(t,'Unknown source view')
    if(a.detailRadius){
     const m=doc31(t).model
     let point
     if(a.body!=null){
      const part=(t.catalog004||m.detectE||[]).find(o=>o.id004===a.body)
      require49(part,'Body not visible in this projection')
      point=[m.W/2+part.a,m.H/2+part.b]
     }else{
      require49(a.line!=null,'A detail requires a visible body or a line')
      point=pos31(t,ref(t,a.line,a.vertex))
     }
     J=B.v.indexOf(t)
     detail004(paper31(t,point),a.detailRadius,!!a.square,a.magnification??3,[a.x??W*.73,a.y??H*.5],null,null,t)
     if(a.fit||a.scale)move(a,B.v.at(-1))
     await show();return summary()
    }
    const source=await sectionSourceFor10(t)
    require49(source,'No 3D source. Specify a model file.')
    if(a.sectionAxis){
     const axis='XYZ'.indexOf(a.sectionAxis),{low,high}=bounds10(source.mesh)
     require49(axis>=0&&high[axis]>low[axis],'No depth along section axis')
     const at=low[axis]+(high[axis]-low[axis])*(a.sectionPercent??50)/100
     const T=await import('./models/lib/three.module.js')
     const params=a.direction||a.yaw!=null||a.alt!=null?{...source.params,...camera}:source.params
     const facing=sectionAxes10(params).D[axis]
     const side=(facing>0?-1:1)*(a.reverse?-1:1)
     const view=await insertSection10(B,t,source,[{axis,at,side}],T,{params,hatch:a.hatch!==false})
     require49(view,'Sheet changed during section creation')
     move(a,view);await show();return summary()
    }
    const {model,child}=await projectSection10(source,[],null,{...source.params,...camera},false)
    const doc=doc31(t),d=drawing004(doc.name,model)
    d.opts={...doc.opts,colors:doc.opts.colors.slice(),grid:false,dots:false,plane:0}
    d.wire003=!!doc.wire003
    if(!d.wire003&&doc.tones?.some(x=>x>=0))d.tones=autoColors(faces413(d),model)
    const view={...item29(),d}
    sectionNotes10(view,child,t,doc.model,source,[])
    if(!a.labels)delete view.manual004
    else if(!view.manual004&&view.catalog004?.length){
     view.bodyNotes003={items:view.catalog004,k:1,c:'#123654',f:B.font30||0,h:3.5}
    }
    src29.set(view,child)
    B.v.push(view);J=B.v.length-1
    place005.add(view);fresh005.add(view);off33=null;touch29();draw29();keep36()
    move(a,view);await show();return summary()
   }
   modelAdd424=false;dialog29.close();window.add29=true
  }else{
   if(dialog29.open)dialog29.close()
   params29('a29',[2,3,0,0])
  }
  try{
   const previous=P
   const job=beginImport10()
   $('busy').hidden=false;$('task').textContent=file.name
   try{
    await loadFile(file,job.signal,{camera,presentation51:a.presentation51,chooseSide:a.presentation51&&a.yaw==null&&a.alt==null&&(!a.direction||a.direction==='iso'),page:a.page,cadMode:a.cadMode,paper:adding?[W,H]:[420,297]})
    job.signal.throwIfAborted()
   }finally{finishImport10(job)}
   if($('source').open){
    const toggle=$('autoBodies003')
    if(toggle&&toggle.checked!==!!a.labels)toggle.click()
    await $('create').onclick({agent49:true,presentation51:a.presentation51})
   }
   require49(P&&P!==previous,$('source').open&&$('summary').textContent||'Import did not create a view')
   active=true
   lastFile=/^(gran|dwg|dxf)$/.test(ext)?null:file
   await show()
   if(adding){move(a,B.v[B.i]);await show()}
   return summary()
  }finally{
   if($('source').open)$('source').close()
   window.add29=false
  }
 }
 function ref(t,line,vertex=0){
  const p=doc31(t).model.lines[line]
  require49(p&&vertex*2<p.length,'Unknown path or vertex')
  return {n:line,k:Math.max(2,vertex*2),t:vertex?1:0}
 }
 function move(a,t){
  require49(!(a.scale&&a.fit),'Use scale or fit')
  if(a.note!=null||a.dimension!=null){
   require49(!a.scale&&!a.fit&&!(a.note!=null&&a.dimension!=null),'Select one object')
   if(a.note!=null){
    const n=B.notes30?.[a.note];require49(n,'Unknown note')
    if(a.x!=null)n.x=a.x/W
    if(a.y!=null)n.y=a.y/H
   }else{
    const d=doc31(t).sheet31?.[a.dimension];require49(d,'Unknown dimension')
    const m=data31(t,d);require49(m,'Lost dimension')
    d.off=[(a.x??m.q[0])-m.q[0]+d.off[0],(a.y??m.q[1])-m.q[1]+d.off[1]]
   }
   return
  }
  require49(!t.pin34,'View locked')
  const i=B.v.indexOf(t),before=factor30(t)
  if(a.scale){require49(ratio30(a.scale)&&unit30(t),'Invalid scale or uncalibrated view');t.r30=a.scale}
  if(a.fit){delete t.r30;t.z=a.fit}
  followScale003(i,before)
  const [x,y]=center(t),dx=(a.x??x)-x,dy=(a.y??y)-y
  t.x+=dx/A[2];t.y+=dy/A[3];B.manual=true
  for(const n of B.notes30||[])if(n.i===i&&n.k){n.x+=dx/W;n.y+=dy/H}
 }
 async function edit(op,a){
  const i=current(a),t=B.v[i]
  require49(t,'Unknown view')
  let extra={}
  switch(op){
  case 'sheet':{
   const j=a.sheet??at36
   require49(list36[j],'Unknown sheet')
   if(j!==at36){keep36();go36(j)}
   if(a.action==='delete'){
    require49(list36.length>1,'Cannot delete the last sheet')
    removeSheet49()
   }else{
    if(a.action==='create'||a.action==='copy')add36(a.action==='copy')
    if(a.action==='rename')require49(a.name?.trim(),'Missing name')
    if(a.name)B.tab36=a.name.trim()
   }
   break
  }
  case 'template':{
   require49(B.c[0]===2,'Select a drawing sheet')
   if(a.paper)B.c[1]=+a.paper[1]
   if(a.portrait!=null)B.c[2]=+a.portrait
   if(a.style==='none'&&!a.presentation51)delete B.presentation51
   if(a.style)B.c[3]={spds:0,custom_spds:1,none:2,eskd:3,custom_eskd:4,iso:6}[a.style]
   normalizeSheet5(B.c)
   B.f={...B.f,...a.fields}
   break
  }
  case 'move':move(a,t);break
  case 'measure':case 'dimension':{
   require49(unit30(t)>0,'View needs calibration')
   const p=doc31(t),end=a.endLine??a.line
   const refs=[ref(t,a.line,a.vertex),ref(t,end,a.endVertex??(p.model.lines[end]?.length/2-1))]
   const axis={aligned:0,horizontal:1,vertical:2}[a.axis||'aligned']
   const st=sheetStyle49(t),d={axis,st,refs,title:B.c[0]===1,off:[0,0]}
   const m=data31(t,d);require49(m,'Zero or invalid dimension')
   if(op==='measure')return {mm:m.v,start:m.a,end:m.b}
   const l=a.distance??12,u=m.b[0]-m.a[0],v=m.b[1]-m.a[1],len=Math.hypot(u,v)
   d.off=axis===1?[0,l]:axis===2?[l,0]:[-l*v/len,l*u/len]
   extra={dimension:(p.sheet31??=[]).push(d)-1,mm:m.v}
   break
  }
  case 'note':{
   const n={text:a.text,k:a.kind==='text'?0:1,c:'#123654',f:B.font30||0,h:a.height??3.5,title:B.c[0]===1,x:a.x/W,y:a.y/H,a:0,b:0}
   const m=doc31(t).model
   if(n.k){
    n.i=i
    if(a.body!=null){
     const part=(t.catalog004||m.detectE||[]).find(o=>o.id004===a.body)
     require49(part,'Body not visible in this projection')
     n.a=part.a;n.b=part.b;n.id004=a.body;n.part003=part.text
    }else{
     require49(a.line!=null,'A leader or symbol requires a line or body')
     const [x,y]=pos31(t,ref(t,a.line,a.vertex));n.a=x-m.W/2;n.b=y-m.H/2
    }
    if(['datum','rough'].includes(a.kind))n.mark5={kind:a.kind,method:0,process:'',bases:[],general:false}
   }
   extra={note:(B.notes30??=[]).push(n)-1}
   break
  }
  case 'specification':{
   const old=a.note==null?null:B.notes30?.[a.note]
   if(a.note!=null)require49(old?.bill003&&old.i===i,'Unknown table on this view')
   if(a.rows)require49(a.rows.every(r=>r.name.trim()),'Empty part name')
   if(a.rows)t.partsBill003={rows:a.rows.map(r=>[r.name,r.count])}
   const parts=linkBill9(t)
   require49(parts?.rows.length,'No assembly inventory. Supply rows.')
   const fields=a.rows?.map(r=>({code:r.designation||'',comment:r.note||''}))||old?.bill003.rows.map(r=>r[3])||[]
   require49(placeBill003(i,1,parts.rows.length,old,a.numbered,a.placement??'auto',fields,a.form??old?.bill003.form5??'auto'),'Table does not fit')
   extra={rows:parts.rows.length}
   break
  }
  default:throw Error('Unknown operation')
  }
  touch29();await show();return {sheet:at36,...extra}
 }
 // Overall dimensions refer to real projected vertices, never to the
 // view rectangle or the isometric image. Native dimensions remain editable.
 async function overall51(index){
  const t=B.v[index],m=doc31(t).model
  if(!unit30(t)||!m.lines.length)return false
  const extrema=[null,null,null,null]
  for(let line=0;line<m.lines.length;line++){
   const path=m.lines[line]
   for(let j=0;j<path.length;j+=2){
    for(let k=0;k<4;k++){
     const v=path[j+(k>>1)]*(k%2?1:-1)
     if(!extrema[k]||v>extrema[k].v)extrema[k]={line,vertex:j/2,v}
    }
   }
  }
  const [left,right,top,bottom]=extrema
  if(!left||left.v+right.v<=0||top.v+bottom.v<=0)return false
  move({fit:t.z*.82},t)
  const [x,y]=paper31(t,[right.v,bottom.v])
  for(const [a,b,axis,coord,outer] of [[left,right,'horizontal',1,y],[top,bottom,'vertical',0,x]]){
   const args={view:index,line:a.line,vertex:a.vertex,endLine:b.line,endVertex:b.vertex,axis}
   const measured=await edit('measure',args)
   const distance=outer+7-(measured.start[coord]+measured.end[coord])/2
   await edit('dimension',{...args,distance})
  }
  return true
 }
 async function finishPresentation51(t,detail,node){
  if(!detail||!presentationDetail51(t,node))presentationLayout51()
  J=B.v.indexOf(t);touch29();await show()
  // Captions are ordinary text notes, independent of title-block fields.
  const p=B.presentation51
  for(const [i,label] of presentationCaptions51(B,W,H).entries()){
   const {note}=await edit('note',{kind:'text',x:label.x+(node?4:1.6),y:label.y-1.6,height:node?4:3.4,text:label.text})
   const n=B.notes30[note];n.heading51=true;n.c='#103447';if(node)n.f=2
  }
  // The source catalogue stays intact for editing or adding more labels.
  for(const [i,t] of B.v.entries()){
   const auto=B.notes30.filter(n=>n.i===i&&n.k&&n.autoStamp003&&n.autoStamp003===noteStamp003(n))
   const keep=new Set(namedNotes70(auto,p.source))
   const omit=new Set(auto.filter(n=>!keep.has(n)))
   if(omit.size)B.notes30=B.notes30.filter(n=>!omit.has(n))
  }
  presentationRails51()
  p.nativeHeadings=true
  touch29();await show()
 }
 /* CAMERAS93 */
 async function sheets70(view,nodes,progress=()=>{},review=null,pool=[],vision=false){
  const drafts=[]
  const id=B.v.indexOf(view),original=B.tab36,labels=[]
  if(view.partsBill003)view.partsBill003.key9??=detailKeyE()
  keep36()
  const source=src29.get(view),seed=review||nodes.length>1?duplicate438(list36[at36]):null
  let done=0,issues=0
  for(const node of nodes){
   progress(done+1,nodes.length)
   const number=String(done+1).padStart(2,'0')
   if(done){
    keep36()
    const x=!review&&done===nodes.length-1?seed:duplicate438(seed)
    if(source)src29.set(x.b.v[id],source)
    insertSheet70(x)
   }
   if(node.projection)activateCamera93(B.v[id],node)
   if(node.camera)B.presentation51.camera93={id:node.id,yaw:node.yaw,alt:node.alt}
   const label=(B.presentation51.en?'Detail ':'Узел ')+number+' · '+(nodeTitle93(node.label)||node.location)
   B.presentation51.nodeLabel=label
   B.presentation51.detailNumber=number
   B.tab36=label
   await finishPresentation51(B.v[id],true,node)
   if(!B.v[1]?.detailE){
    if(done)removeSheet49()
    else{B.tab36=original;delete B.presentation51.nodeLabel;break}
    continue
   }
   done++
   const report=check()
   issues+=report.issues.length
   if(review){
    let image
    if(vision)try{image=(await picture({width:760},null)).image}catch(e){console.warn(e)}
    drafts.push({sheet:done,index:at36,node,label,notes:B.notes30.filter(n=>n.k).map(n=>n.text),report,image})
   }
   labels.push(label)
  }
  if(review&&done){
   keep36()
   const changes=await review(drafts),seen=new Set()
   for(const change of changes){
    if(!Number.isInteger(change?.sheet)||seen.has(change.sheet)||typeof change.title!=='string')continue
    const draft=drafts[change.sheet-1],node=pool.find(n=>n.id===change.id)
    if(!draft||!node||drafts.some(d=>d!==draft&&d.node.id===node.id))continue
    if(node.camera!==draft.node.camera&&drafts.some(d=>d!==draft&&d.node.camera===node.camera))continue
    const title=nodeTitle93(change.title)
    if(!title||draft.node.id===node.id&&nodeTitle93(draft.node.label)===title)continue
    seen.add(change.sheet)
    const old=list36[draft.index],x=duplicate438(seed)
    if(source)src29.set(x.b.v[id],source)
    list36[draft.index]=x
    try{
     go36(draft.index)
     if(node.projection)activateCamera93(B.v[id],node)
     const number=String(change.sheet).padStart(2,'0')
     const label=(B.presentation51.en?'Detail ':'Узел ')+number+' · '+title
     Object.assign(B.presentation51,{nodeLabel:label,detailNumber:number,camera93:{id:node.id,yaw:node.yaw,alt:node.alt}})
     B.tab36=label
     await finishPresentation51(B.v[id],true,node)
     const report=check()
     if(!B.v[1]?.detailE||report.issues.length>draft.report.issues.length)throw Error('Review rejected')
     keep36()
     issues+=report.issues.length-draft.report.issues.length
     draft.node=node;labels[change.sheet-1]=label
    }catch{list36[draft.index]=old;go36(draft.index)}
   }
  }
  return {done,issues,labels}
 }
 async function call({op,args:a,bytes}){
  if(op!=='open')require49(active,'Use gran_open first')
  if(op==='project')return summary()
  if(op==='undo'){
   require49(undo.length,'No edits to undo')
   if(!window.granAgent49){chatHistory51.undo(undo.at(-1));undo.pop();return summary()}
   const backup=undo.at(-1);await restore(backup.project);lastFile=backup.file;undo.pop();return summary()
  }
  if(op==='save')return {text:window.pack29(true)}
  if(op==='export'){
   const ext=a.output.split('.').pop().toLowerCase()
   if(ext==='pdf'){
    window.pdfResult417=false
    await output417(true,a.current?[at36]:list36.map((_,i)=>i))
    require49(window.pdfResult417,'PDF export failed');return null
   }
   if(ext==='dxf'){await export416(false,'line',true);return null}
   await window.openGostReady
   if(ext==='svg')return {text:svgSheet49()}
   return {blob:(await picture({},null)).image}
  }
  if(op==='geometry'||op==='screenshot'){
   const t=B.v[current(a)];require49(t,'Unknown view')
   return op==='geometry'?geometry(a,t):picture(a,t)
  }
  if(op==='check')return check()
  if(op==='measure')return edit(op,a)
  if(op==='arrange')require49(B.c[0]===2,'Select drawing')
  const live=!window.granAgent49,oldFile=lastFile
  const before=live?chatHistory51.begin():active?window.pack29(true):null
  try{
   if(op==='open'){
    const album=a.presentation&&bytes&&!/\.gran$/i.test(a.file)
    const data=await open(album?{...a,presentation51:true,labels:a.labels!==false}:a,bytes,false)
    undo.length=0
    if(!album)return data
    const base=window.pack29(true),t=B.v[0],m=doc31(t).model
    try{
     B.presentation51={en:document.documentElement.lang==='en',source:P.name}
     await edit('template',{paper:'A3',style:'none',portrait:false,presentation51:true,fields:{name:P.name}})
     if(a.paint!==false)colorAlbum70(t)
     const three=!!(src29.get(t)?.mesh||m.sectionSource10)
     let pool=three&&a.details>0?junctions70(m,t.catalog004,P.name,B.presentation51.en):[]
     if(three&&a.angles&&a.details>1)pool=await cameras93(t,pool,a.paint!==false,B.presentation51.en,()=>{})
     if(pool.length){
      const start=at36
      await sheets70(t,select93(pool,[],a.details))
      if(at36!==start){keep36();go36(start);await show()}
     }else await finishPresentation51(t,three&&m.H>1.8*m.W&&m.lines.length>500)
     undo.push({project:base,file:lastFile})
     return summary()
    }catch(error){await restore(base);throw error}
   }
   let data
   if(op==='arrange'){
    if(a.shelves){
     require49(B.c[3]===2&&B.presentation51&&B.v.length===2&&B.v[1].detailE,'Select a presentation with a linked detail')
     presentationRails51()
    }else tile29()
    touch29();await show();data=check()
   }
   else if(op==='view')data=await open(a,bytes,true)
   else if(op==='batch'){
    const results=[]
    for(const step of a.steps)results.push(await edit(step.tool,step.args))
    data={results}
   }else data=await edit(op,a)
   if(live){
    const pair=chatHistory51.finish(before,true)
    if(pair)undo.push(pair)
    if(undo.length>20)undo.shift()
    return data
   }
   undo.push({project:before,file:oldFile})
   while(undo.length>1&&(undo.length>20||undo.reduce((s,v)=>s+v.project.length,0)>64000000))undo.shift()
   return data
  }catch(e){
   lastFile=oldFile
   if(live)chatHistory51.finish(before,false)
   else if(before)await restore(before)
   else active=false
   throw e
  }
 }
 if(!window.granAgent49){
  /* CHAT51 */
  return
 }
 const file49=document.createElement("input");file49.id="input49";file49.type="file";file49.hidden=true;document.body.append(file49)
 window.runAgent49=async()=>{
  let result
  try{
   const raw=window.in49;window.in49=null
   const req=JSON.parse(new TextDecoder().decode(bytes(raw)))
   if(req.args.file){
    // A client still connected during an update may send the original bytes envelope.
    req.bytes=file49.files[0]||(req.bytes&&new File([bytes(req.bytes)],req.args.file))
    file49.value=''
    require49(req.bytes&&req.bytes.name.toLowerCase()===req.args.file.toLowerCase(),'File not received')
   }
   result=await call(req)
  }catch(e){result={error:e.message||String(e)}}
  window.chrome.webview.postMessage('mcp49:'+JSON.stringify(result))
 }
})()
