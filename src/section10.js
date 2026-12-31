// SPDX-License-Identifier: GPL-3.0-only
// Plane equations and cuts always use the source's native coordinates.
function bounds10(mesh){
 const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v)
 for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i++){
  const a=i%3,x=block[i]
  if(x<low[a])low[a]=x
  if(x>high[a])high[a]=x
 }
 return {low,high}
}
// Stitch the cut edges per body. Shared edges cancel. Keep holes as holes
// when triangulating the material, including nested islands.
function closeCut10(edges,axis,side,eps,T,emit){
 const bx=(axis+1)%3,by=(axis+2)%3,graph=new Map(),vertices=new Map()
 function key(p){
  const k=Math.round(p[bx]/eps)+','+Math.round(p[by]/eps)
  if(!vertices.has(k)){vertices.set(k,p);graph.set(k,new Set())}
  return k
 }
 for(const [p,q] of edges){
  const a=key(p),b=key(q)
  if(a===b)continue
  if(graph.get(a).delete(b))graph.get(b).delete(a)
  else{graph.get(a).add(b);graph.get(b).add(a)}
 }
 const loops=[]
 let open=false
 for(const [first,adj] of graph)while(adj.size){
  const points=[],path=[]
  let at=first
  do{
   const next=graph.get(at).values().next().value
   if(next===undefined)break
   graph.get(at).delete(next);graph.get(next).delete(at)
   const p=vertices.get(at)
   points.push(p);path.push(new T.Vector2(p[bx],p[by]));at=next
  }while(at!==first)
  if(at!==first){open=true;continue}
  const area=Math.abs(T.ShapeUtils.area(path))
  if(area>eps*eps)loops.push({points,path,area,depth:0,holes:[]})
 }
 function contains(r,p){
  let inside=false
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const a=r[i],b=r[j]
   if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside
  }
  return inside
 }
 loops.sort((a,b)=>b.area-a.area)
 for(let i=0;i<loops.length;i++){
  const l=loops[i]
  for(let k=i-1;k>=0;k--)if(contains(loops[k].path,l.path[0])){
   l.depth=loops[k].depth+1
   if(l.depth%2)loops[k].holes.push(l)
   break
  }
 }
 for(const l of loops)if(!(l.depth%2)){
  const all=[l,...l.holes].flatMap(h=>h.points)
  const tris=T.ShapeUtils.triangulateShape(l.path,l.holes.map(h=>h.path))
  if(!tris.length)open=true
  for(const [i,j,k] of tris){
   const a=all[i],b=all[j],c=all[k]
   const normal=(b[bx]-a[bx])*(c[by]-a[by])-(b[by]-a[by])*(c[bx]-a[bx])
   if(normal*side>0)emit(a,c,b)
   else emit(a,b,c)
  }
 }
 return open
}
function sliceMesh10(source,planes,T){
 let mesh=source.mesh,owner=source.owner004,open=false,caps=[]
 const {low,high}=bounds10(mesh)
 const eps=Math.max(...high.map((x,i)=>x-low[i]))*1e-9||1e-10
 for(const {axis,at,side} of planes){
  const cad=!!mesh.faces,groups=new Map(),coords=[],ids=[],parts=[]
  // A later plane can split or remove earlier cap triangles.
  const ranges=new Map(caps.flatMap(r=>[[r.first,0],[r.last,0]])),inside=new Set(),outside=new Set()
  let maxId=0,t=0
  function triangle(a,b,c,id,part){
   coords.push(...a,...b,...c);ids.push(id)
   if(mesh.parts003)parts.push(part)
  }
  for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i+=9,t++){
   const id=cad?mesh.faces[t]:mesh.bodyIds003?.[t]||1,part=mesh.parts003?.[t]
   if(ranges.has(t))ranges.set(t,ids.length)
   const body=cad?owner?.[id]||1:id
   maxId=Math.max(id,maxId)
   const a=(block[i+axis]-at)*side,b=(block[i+3+axis]-at)*side,c=(block[i+6+axis]-at)*side
   if(Math.max(a,b,c)>eps)inside.add(body)
   if(Math.min(a,b,c)<-eps)outside.add(body)
   if(Math.max(a,b,c)<-eps)continue
   if(Math.min(a,b,c)>eps){
    for(let k=i;k<i+9;k++)coords.push(block[k])
    ids.push(id);if(mesh.parts003)parts.push(part)
    continue
   }
   const poly=[],dist=[a,b,c].map(x=>Math.abs(x)<=eps?0:x)
   for(let j=0;j<3;j++){
    const k=(j+1)%3,p=i+j*3,q=i+k*3
    if(dist[j]>=0){
     const u=[block[p],block[p+1],block[p+2]]
     if(!dist[j])u[axis]=at
     poly.push(u)
    }
    if(dist[j]*dist[k]<0){
     const r=dist[j]/(dist[j]-dist[k])
     poly.push([0,1,2].map(n=>n===axis?at:block[p+n]+(block[q+n]-block[p+n])*r))
    }
   }
   if(poly.length<3)continue
   const edge=poly.filter(p=>p[axis]===at)
   if(edge.length>=2){
    if(!groups.has(body))groups.set(body,[])
    if(edge.length===2)groups.get(body).push(edge)
    else for(let j=0;j<3;j++)groups.get(body).push([edge[j],edge[(j+1)%3]])
   }
   for(let k=2;k<poly.length;k++)triangle(poly[0],poly[k-1],poly[k],id,part)
  }
  ranges.set(t,ids.length)
  caps=caps.map(r=>({...r,first:ranges.get(r.first),last:ranges.get(r.last)})).filter(r=>r.last>r.first)
  for(const body of groups.keys())if(!inside.has(body)||!outside.has(body))groups.delete(body)
  if(!ids.length)throw Error('Разрез удаляет всю модель')
  if(cad){
   const next=new Uint32Array(Math.max(owner?.length||0,maxId+1)+groups.size)
   if(owner)next.set(owner);else next.fill(1)
   maxId=next.length-groups.size-1;owner=next
  }
  for(const [body,edges] of groups){
   const id=cad?++maxId:body,first=ids.length
   if(cad)owner[id]=body
   const incomplete=closeCut10(edges,axis,side,eps,T,(a,b,c)=>triangle(a,b,c,id,body))
   if(ids.length>first)caps.push({body,axis,side,first,last:ids.length})
   open||=incomplete
  }
  const pos=Float64Array.from(coords),keys=Uint32Array.from(ids)
  const before=mesh
  mesh=cad?Object.assign(pos,{faces:keys,total:new Set(ids).size,pick003:true,format003:mesh.format003}):
   {length:pos.length,blocks410:[pos],bodyIds003:keys,parts003:parts.length?Uint32Array.from(parts):undefined,obj39:true,format003:mesh.format003}
  // A cut arc is no longer a complete hole. Keep dimensions on intact rims.
  if(before.round5)mesh.round5=before.round5.flatMap(g=>{
   const edges=g.edges.filter(edge=>edge.every(p=>(p[axis]-at)*side>=-eps))
   return edges.length?[{...g,edges,closed:g.closed&&edges.length===g.edges.length}]:[]
  })
  if(before.featuresK6&&!before.shiftK6)mesh.featuresK6=before.featuresK6.filter(g=>
   (g.p[axis]-at)*side+eps>=Math.sqrt(Math.max(0,1-g.n[axis]**2))*(g.rim||g.d)/2)
 }
 return {mesh,owner004:owner,open,caps}
}
async function rememberSection10(model,source){
 if(model.sectionSource10||!source.mesh?.length)return
 const mesh=source.mesh
 let max=1
 if(!source.names004||!source.owner004){
  for(const id of mesh.faces||mesh.bodyIds003||[])max=Math.max(max,id)
 }
 const names=source.names004||Array.from({length:mesh.faces?1:max},(_,i)=>String(i+1))
 const data={partsE:{names}}
 const input={...source,owner004:source.owner004||new Uint32Array(mesh.faces?max+1:1).fill(1)}
 if(!mesh.faces&&!mesh.bodyIds003)input.mesh={length:mesh.length,blocks410:mesh.blocks410||[mesh],bodyIds003:new Uint32Array(mesh.length/9).fill(1)}
 await bindExplosionE(data,input)
 if(data.sourceE){
  if(mesh.round5?.length)data.sourceE.round5=mesh.round5
  if(source.registration004)data.projection=Array.from(source.registration004)
  model.sectionSource10=data
 }
}
function planar10(m,planes,units){
 const box=[0,0,m.W,m.H]
 for(const p of planes)box[p.axis+(p.side>0?0:2)]=p.at
 const lines=trim(m.lines,box)
 lines.pxPaper003=units||m.mm?.px||m.autoPx003||m.stlUnit003
 return normalized(lines)
}
async function sectionSourceFor10(v){
  const m=doc31(v).model
  let source=src29.get(v)
  if(m.partsE&&m.sourceE){
   const o=await sourceE(m),p=m.partsE
   source={...o,mesh:spread004(o,p.spacing,p.offsets||{},p.direction,p).mesh}
  }else if(!source?.mesh&&m.sectionSource10)source=await sourceE(m.sectionSource10)
  if(!source?.mesh)source=null
  else if(!source.mesh.round5&&Array.isArray(m.sectionSource10?.sourceE?.round5))source.mesh.round5=m.sectionSource10.sourceE.round5
  return source
}
async function projectSection10(source,planes,T,params,hatch){
   let model,child
   if(source){
    child={...source,...sliceMesh10(source,planes,T),params,autoHatch10:hatch}
    if(!child.mesh.length)throw Error('Разрез удаляет всю модель')
    const output=await exact003({mesh:child.mesh,params:child.params})
    if(!output)throw Error('Нет подходящих линий')
    child.registration004=output.projection
    model=normalized(output)
    if(output.stlRate003)model.stlUnit003=output.stlRate003*model.cover35.s
    if(model.stlUnit003)model.autoPx003=model.stlUnit003/(source.mmPerUnit003||1)
    model.fine35=true;model.cad=!!child.mesh.faces&&child.params.detail!==false
    if(hatch)sectionLines10(child,model,output.projection)
    await rememberSection10(model,child)
   }
   return {model,child}
}
async function sheetSection10(){
 const book=B,v=B.v[J]
 if(!v||!doc31(v).model.lines?.length)return hint30('Выберите вид с геометрией')
 const doc=doc31(v),m=doc.model
 try{
  const source=await sectionSourceFor10(v)
  if(B!==book||!book.v.includes(v))return
  await showSection10(source,m,(planes,T,opts)=>insertSection10(book,v,source,planes,T,opts))
 }catch(e){hint30(e.message)}
}
async function insertSection10(book,v,source,planes,T,{params,hatch}){
   const doc=doc31(v),m=doc.model
   if(book.v.length>=100)throw Error('На листе уже 100 видов.')
   const {model,child}=source?await projectSection10(source,planes,T,params,hatch):{model:planar10(m,planes,v.u30)}
   if(B!==book||!book.v.includes(v))return
   const label=window.granText(source?'Разрез':'Обрезка 2D')+' '+planes.map(p=>'XYZ'[p.axis]).join('/')
   const d=drawing004(doc.name+' · '+label,model)
   d.opts={...doc.opts,colors:doc.opts.colors.slice(),grid:false,dots:false,plane:0};d.wire003=!!doc.wire003
   if(!d.wire003&&doc.tones?.some(t=>t>=0))d.tones=autoColors(faces413(d),model)
   const view={...item29(),d,z:89}
   if(child){
    view.cutMark10=sectionMark10(source,m,planes)
    view.cutMark10.hatch=hatch
    sectionNotes10(view,child,v,m,source,planes)
    view.cutMark10.parent=v.link004??=detailKeyE()
    src29.set(view,child)
   }
   B.v.push(view);J=B.v.length-1
   place005.add(view);fresh005.add(view)
   off33=null;touch29();draw29();keep36()
   if(child?.open)hint30('Есть незамкнутые контуры сечения')
   else if(child)hint30('Тяните линию разреза или заголовок. Двойной щелчок — параметры разреза')
   return view
}
const baseSections10=new WeakMap()
function updateCut10(obj,base,planes,T){
 const cut=sliceMesh10(base,planes,T)
 obj.mesh=cut.mesh;obj.owner004=cut.owner004;obj.caps=cut.caps
 if(planes.length)baseSections10.set(obj,{base,planes,T})
 else baseSections10.delete(obj)
 return cut
}
function recut10(obj){
 const s=baseSections10.get(obj)
 if(!s)return
 const base={mesh:obj.mesh,owner004:s.base.owner004}
 try{
  if(obj.mesh.length)updateCut10(obj,base,s.planes,s.T)
  else s.base=base
 }catch(e){
  obj.owner004=base.owner004;obj.caps=[];baseSections10.delete(obj);alert(window.granText(e.message))
 }
}
async function importSection10(obj){
 const previous=baseSections10.get(obj),base=previous?.base||{mesh:obj.mesh,owner004:obj.owner004}
 if(!base.mesh.length)return
 await showSection10({...obj,...base},null,async (planes,T,{hatch,params})=>{
  const cut=updateCut10(obj,base,planes,T)
  obj.autoHatch10=hatch
  Object.assign(obj.params,{yaw:params.yaw,alt:params.alt})
  $('iso')?.syncCut10?.()
  forget003();await meshPreview()
  if(cut.open)$('summary').textContent+=' · '+window.granText('Есть незамкнутые контуры сечения')
 },previous?.planes)
}
// Interactive preview uses local coordinates near zero even for georeferenced models.
function previewCut10(host,source,T,m,low,high,controls,refresh){
 const mid=low.map((x,i)=>(x+high[i])/2),extent=low.map((x,i)=>high[i]-x)
 const span=Math.hypot(...extent)||1
 const canvas=document.createElement('canvas')
 host.prepend(canvas)
 let draw,dispose=()=>{},rotate,drag,panX=0,panY=0,mag=1
 const hand=$('panCut10'),pick=$('cameraCut10')
 hand.onclick=()=>hand.setAttribute('aria-pressed',String(hand.getAttribute('aria-pressed')!=='true'))
 $('fitCut10').onclick=()=>{panX=panY=0;mag=1;render()}
 if(source){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,12)
  if(!canvas.getContext('webgl2',{antialias:true,alpha:true})){
   draw=profileCut10(host,canvas,source,controls,low,high,position,()=>[mag,panX,panY])
  }else{
  const renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2'),antialias:true,alpha:true})
  renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  const p=source.params

  const back=(x,y,z)=>new T.Vector3(...(p.up==='X'?[z,y,-x]:p.up==='Y'?[x,z,-y]:[x,y,z]))
  const dirs=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
  const planes=dirs.map(d=>new T.Plane(d.clone(),2))
  const material=new T.MeshStandardMaterial({color:0x669ec3,side:T.DoubleSide,flatShading:true,roughness:.72,clippingPlanes:planes})
  for(const block of source.mesh.blocks410||[source.mesh]){
   const geo=new T.BufferGeometry(),pts=Float32Array.from(block,(x,i)=>(x-mid[i%3])/span)
   geo.setAttribute('position',new T.BufferAttribute(pts,3))
   geo.computeVertexNormals()
   scene.add(new T.Mesh(geo,material))
  }
  const lamp=new T.DirectionalLight(0xfffaf0,2.1)
  scene.add(lamp,new T.HemisphereLight(0xf4fcff,0xaabbd3,1.52))
  const panels=controls.map(({axis:i,color})=>{
   const geo=new T.PlaneGeometry(extent[(i+1)%3]/span+.08,extent[(i+2)%3]/span+.08)
   const obj=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}))
   obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dirs[(i+1)%3],dirs[(i+2)%3],dirs[i]))
   obj.add(new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color})))
   scene.add(obj);return obj
  })
  rotate=(dx,dy)=>{
   p.yaw=((p.yaw-dx*.52+180)%360+360)%360-180
   p.alt=clamp(p.alt+dy*.52,-90,90);pick.value='free'
  }
  draw=(w,h)=>{
   const az=p.yaw*Math.PI/180,alt=p.alt*Math.PI/180
   renderer.setSize(w,h,false)
   const r=.60/(1.16*mag),x=r*Math.max(1,w/h),y=r*Math.max(1,h/w)
   const u=2*x*panX/w,v=2*y*panY/h
   Object.assign(camera,{left:-x-u,right:x-u,top:y+v,bottom:-y+v})
   camera.updateProjectionMatrix()
   const s=Math.sin(az),c=Math.cos(az),a=Math.sin(alt),b=Math.cos(alt)
   const right=back(c,s,0),up=back(-s*a,c*a,b)
   camera.position.copy(back(s*b,-c*b,a)).multiplyScalar(3)
   camera.up.copy(up);camera.lookAt(0,0,0)
   lamp.position.copy(camera.position).addScaledVector(up,3).addScaledVector(right,-1)
   for(const z of controls){
    const i=z.axis,d=dirs[i],t=(z.at-mid[i])/span
    planes[i].normal.copy(d).multiplyScalar(z.side)
    planes[i].constant=z.on?-z.side*t:2
    panels[i].visible=z.on;panels[i].position.copy(d).multiplyScalar(t)
    const vx=d.dot(right)*w/(2*x),vy=-d.dot(up)*h/(2*y)
    z.vector=[vx/span,vy/span]
    position(z,w/2+vx*t+right.dot(dirs[(i+1)%3])*(.038+extent[(i+1)%3]/span*.5)*w/(2*x),
     h/2+vy*t-up.dot(dirs[(i+1)%3])*(.038+extent[(i+1)%3]/span*.5)*h/(2*y))
   }
   renderer.render(scene,camera)
  }
  dispose=()=>{scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss()}
  }
 }else{
  draw=(w,h)=>{
   canvas.width=w*2;canvas.height=h*2
   const ctx=canvas.getContext('2d'),s=mag*.9*Math.min(w/m.W,h/m.H),x=(w-m.W*s)/2,y=(h-m.H*s)/2
   ctx.scale(2,2);ctx.translate(x+panX,y+panY);ctx.scale(s,s)
   ctx.strokeStyle='#234561';ctx.lineWidth=.85/s;ctx.beginPath()
   for(const v of m.lines){
    ctx.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1])
   }
   ctx.stroke()
   for(const z of controls){
    const i=z.axis
    z.vector=i?[0,s]:[s,0];position(z,i?x+18:x+z.at*s,i?y+z.at*s:y+18)
    if(!z.on)continue
    ctx.save();if(i)ctx.transform(0,1,1,0,0,0)
    ctx.fillStyle='#b8c5d8a8';ctx.fillRect(z.at,0,z.side>0?-z.at:high[i]-z.at,high[1-i])
    ctx.strokeStyle=z.color;ctx.lineWidth=2/s;ctx.beginPath();ctx.moveTo(z.at,0);ctx.lineTo(z.at,high[1-i]);ctx.stroke();ctx.restore()
   }
  }
 }
 function position(z,x,y){
  z.handle.hidden=!z.on
  z.handle.style.left=clamp(x+panX,16,host.clientWidth-16)+'px';z.handle.style.top=clamp(y+panY,16,host.clientHeight-16)+'px'
 }
 function render(){if(host.clientWidth&&host.clientHeight)draw(host.clientWidth,host.clientHeight)}
 const resize=new ResizeObserver(render);resize.observe(host)
 host.oncontextmenu=host.onauxclick=e=>e.preventDefault()
 host.onpointerdown=e=>{
  if(drag||e.button>2)return
  const z=e.button===0&&controls.find(t=>t.handle===e.target)
  const pan=e.button!==0||!rotate||hand.getAttribute('aria-pressed')==='true'
  e.preventDefault();e.stopPropagation()
  drag={z,pan,x:e.clientX,y:e.clientY,start:z?.at,id:e.pointerId};host.setPointerCapture(e.pointerId)
 }
 host.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const {z,pan,x,y,start}=drag,dx=e.clientX-x,dy=e.clientY-y
  if(z){
   const [u,v]=z.vector
   const diff=(u*u+v*v)*span*span<900?dx*span/host.clientWidth:(dx*u+dy*v)/(u*u+v*v)
   z.at=clamp(start+diff,low[z.axis],high[z.axis]);refresh()
  }else{
   if(pan){panX+=dx;panY+=dy}else rotate(dx,dy)
   drag.x=e.clientX;drag.y=e.clientY;render()
  }
 }
 host.onlostpointercapture=host.onpointercancel=host.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null}
 host.onwheel=e=>{
  e.preventDefault();e.stopPropagation()
  if(drag?.z)return
  const r=host.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const next=clamp(mag*Math.exp(-e.deltaY*.001),.2,32)
  panX=x-(x-panX)*next/mag;panY=y-(y-panY)*next/mag;mag=next;render()
 }
 return {render,dispose:()=>{resize.disconnect();dispose()}}
}
async function showSection10(source,m,apply,previous){
 const origin=source&&{...source.params}
 if(source)source={...source,params:{...origin}}
 const {low,high}=source?bounds10(source.mesh):{low:[0,0],high:[m.W,m.H]}
 const dlg=document.createElement('dialog')
 dlg.id='cutDlg10';dlg.className='tool10'
 dlg.innerHTML=`<header>${source?'Создать разрез':'Обрезка 2D'}<button class="dismiss10" aria-label="Закрыть">×</button></header>
 <div class="body10"><div id="cutLeft10"><div id="cutBar10">
 ${source?'<select id="cameraCut10" aria-label="Ракурс"></select>':''}
 <button id="panCut10" aria-pressed="false" title="Панорамирование"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 13V5a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-5a1.7 1.7 0 0 1 3.4 0v6-3a1.7 1.7 0 0 1 3.4 0v7a7 7 0 0 1-7 7h-1c-3 0-5-2-7-5l-3-5c-1-2 1-3 2-2Z"/></svg>Панорама</button>
 <button id="fitCut10">Вписать</button></div><div id="cutScene10"></div></div><div id="cutSide10">
 <b>${source?'Плоскости модели':'Границы вида'}</b>
 <p id="cutInfo10">${source?'Метка двигает плоскость. ЛКМ вращает вид. Колесо — масштаб, зажатое колесо — сдвиг.':'В этом виде нет 3D-данных. Обрезается только проекция.'}</p>
 <div id="cutAxes10"></div>
 <div class="grid10"><button id="allCut10">Все оси</button><button id="resetCut10">Сбросить</button></div>
 <p>${source?'Координата в единицах модели. Стрелка показывает сохраняемую сторону.':'Координата в процентах. Стрелка показывает сохраняемую сторону.'}</p>
 ${source?'<label class="autoCut10"><input type="checkbox" id="autoCut10">Штриховать сечения</label>':''}
 <output></output>
 </div></div>
 <footer><button class="dismiss10">Отмена</button><button class="main" id="acceptCut10">${m?'Добавить вид':'Применить'}</button></footer>`
 document.body.append(dlg)
 const host=$('cutScene10'),out=dlg.querySelector('output'),ok=$('acceptCut10')
 let preview,T,busy=false
 if(source){
  $('autoCut10').checked=source.autoHatch10!==false
  const pick=$('cameraCut10'),p=source.params
  const views=[['Исходный ракурс',origin.yaw,origin.alt],['Спереди',0,0],['Сзади',180,0],['Справа',90,0],['Слева',-90,0],['Сверху',0,90],['Снизу',0,-90],['Изометрия',45,35.26439]]
  for(const [i,[name]] of views.entries())pick.add(new Option(window.granText(name),String(i)))
  const free=new Option(window.granText('Произвольный'),'free');free.disabled=true;pick.add(free)
  pick.onchange=()=>{
   const v=views[pick.value];if(!v)return
   p.yaw=v[1];p.alt=v[2];preview?.render()
  }
 }
 const controls=low.map((lo,i)=>{
  const prior=previous?.find(p=>p.axis===i),hi=high[i],name='XYZ'[i],color=['#cb4950','#008772','#176cd2'][i]
  const row=document.createElement('div'),handle=document.createElement('button')
  row.className='cutRow10';row.style.setProperty('--axis',color);handle.className='cutHandle10';handle.textContent=name;handle.style.setProperty('--cutColor',color)
  handle.style.setProperty('color','white','important')
  handle.style.setProperty('background-color',color,'important')
  row.innerHTML=`<label><input type="checkbox"><b style="color:${color}">${name}</b></label><input type="number" step="any" aria-label="${name}"><button title="Сменить сторону"></button><input type="range" min="0" max="1000" aria-label="${name}">`
  $('cutAxes10').append(row);host.append(handle)
  const [toggle,field,flip,range]=row.children
  const check=toggle.firstChild
  const z={axis:i,color,side:prior?.side||-1,at:prior?.at??(lo+hi)/2,on:previous?!!prior:i===(source?2:0),handle,check,field,range,flip}
  check.onchange=()=>{z.on=check.checked;refresh()}
  flip.onclick=()=>{z.side*=-1;z.on=true;refresh()}
  range.oninput=()=>{z.at=lo+(hi-lo)*range.valueAsNumber/1000;z.on=true;refresh()}
  field.onchange=()=>{if(Number.isFinite(field.valueAsNumber)){z.at=clamp(source?field.valueAsNumber:hi*field.valueAsNumber/100,lo,hi);z.on=true}refresh()}
  return z
 })
 function refresh(){
  ok.disabled=busy||!!m&&!controls.some(z=>z.on)
  for(const {axis:i,side,at,on,field,check,flip,range} of controls){
   check.checked=on
   field.value=+(source?at:100*at/high[i]).toFixed(6)
   flip.textContent=!source&&i===1?(side>0?'+ ↓':'↑ −'):(side>0?'+ →':'← −')
   range.value=1000*(at-low[i])/(high[i]-low[i]||1)
   range.style.setProperty("--power",range.value/10+"%")
  }
  preview?.render()
 }
 $('allCut10').onclick=()=>{for(const z of controls)z.on=true;refresh()}
 $('resetCut10').onclick=()=>{for(const z of controls){z.on=false;z.side=-1;z.at=(low[z.axis]+high[z.axis])/2}refresh()}
 for(const b of dlg.querySelectorAll('.dismiss10'))b.onclick=()=>{if(!busy)dlg.close()}
 dlg.oncancel=e=>{if(busy)e.preventDefault()}
 dlg.onclose=()=>{preview?.dispose();dlg.remove()}
 ok.disabled=true;dlg.showModal()
 try{
  if(source)T=await import('./models/lib/three.module.js')
  if(!dlg.open)return
  host.classList.toggle('flat10',!source)
  preview=previewCut10(host,source,T,m,low,high,controls,refresh)
 }catch(e){out.textContent=e.message;if(source&&!T)return}
 refresh()
 ok.onclick=async()=>{
  if(busy)return
  busy=true;ok.disabled=true;out.textContent='Расчёт геометрии…'
  $('cutSide10').inert=$('cutLeft10').inert=true
  try{
   await pause()
   await apply(controls.filter(z=>z.on).map(({axis,at,side})=>({axis,at,side})),T,{hatch:$('autoCut10')?.checked,params:source?.params})
   dlg.close()
  }catch(e){out.textContent=e.message;busy=false;ok.disabled=false;$('cutLeft10').inert=$('cutSide10').inert=false}
 }
}
// Without WebGL draw one orthographic silhouette per cutting direction.
// Each row has its own draggable plane and retains the native coordinate.
function profileCut10(host,canvas,source,controls,low,high,position,transform){
 const w=720,h=166,ctx=canvas.getContext('2d')
 host.classList.add('flat10')
 $('cutInfo10').textContent='Режим без WebGL. Перемещайте метки на проекциях.'
 canvas.width=w;canvas.height=3*h
 const back=document.createElement('canvas')
 back.width=w;back.height=3*h
 const pen=back.getContext('2d')
 pen.fillStyle='#416786'
 for(const z of controls){
  const i=z.axis,j=(i+1)%3,k=Math.min((w-52)/(high[i]-low[i]||1),(h-22)/(high[j]-low[j]||1))
  const x=w/2-(low[i]+high[i])*k/2,y=(i+.5)*h+(low[j]+high[j])*k/2
  z.k=k;z.x=x
  for(const block of source.mesh.blocks410||[source.mesh])for(let n=0;n<block.length;n+=9){
   pen.beginPath()
   pen.moveTo(x+k*block[n+i],y-k*block[n+j])
   pen.lineTo(x+k*block[n+i+3],y-k*block[n+j+3])
   pen.lineTo(x+k*block[n+i+6],y-k*block[n+j+6])
   pen.fill()
  }
 }
 return (width,height)=>{
  const [mag,dx,dy]=transform()
  canvas.style.transform='translate('+dx+'px,'+dy+'px) scale('+mag+')'
  ctx.clearRect(0,0,w,h*3);ctx.drawImage(back,0,0)
  for(const z of controls){
   const x=z.x+z.k*z.at,y=z.axis*h
   z.handle.hidden=!z.on
   if(!z.on)continue
   position(z,width*(.5+(x/w-.5)*mag),height*(.5+((y+h/2)/(3*h)-.5)*mag))
   z.vector=[width/w*mag*z.k,0]
   ctx.fillStyle='#d5dfedbd';ctx.fillRect(x,y,z.side===1?-x:w-x,h)
   ctx.fillStyle=z.color;ctx.fillRect(x-1,y,2,h)
  }
 }
}

// Every cap lies on a supporting plane of the retained half-spaces. Its
// front is unobstructed. Only visit its surviving triangles, never the
// projected outlines of the original bodies or the back of the cut.
function sectionAxes10(p){
 const a=p.yaw*Math.PI/180,e=p.alt*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e)
 const back=(x,y,z)=>p.up==='X'?[z,y,-x]:p.up==='Y'?[x,z,-y]:[x,y,z]
 const U=back(ca,sa,0),V=back(sa*se,-ca*se,-ce),D=back(sa*ce,-ca*ce,se)

 return {U,V,D}
}
function sectionFrame10({mesh,params:p},model,projection){
 const {U,V,D}=sectionAxes10(p)
 const dot=(pos,i,v)=>pos[i]*v[0]+pos[i+1]*v[1]+pos[i+2]*v[2]
 let l=Infinity,t=l,r=-l,b=-l
 for(const pos of mesh.blocks410||[mesh])for(let i=0;i<pos.length;i+=3){
  const u=dot(pos,i,U),v=dot(pos,i,V)
  l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
 }
 let px,x0,y0
 if(projection){
  if(!Array.isArray(projection)||projection.length!==3||!projection.every(Number.isFinite))return
  const [ox,oy,s]=projection
  px=3184/Math.max(r-l,b-t)*s;x0=14-ox*s;y0=14-oy*s
 }else{
  const reg=model.mm||model.cover35
  if(!reg)return
  const pad=model.mm?126:14,shift=(mesh.faces&&p.detail===false?8:8.5)+(model.mm?0:1)
  px=reg.px||model.stlUnit003
  x0=pad+(shift-reg.a)*reg.s;y0=pad+(shift-reg.b)*reg.s
 }
 if(!(px>0&&Number.isFinite(px)))return
 const point=(q,i=0)=>[(dot(q,i,U)-l)*px+x0,(dot(q,i,V)-t)*px+y0]
 return {U,V,D,point,px,dot}
}
function sectionLines10(source,model,projection){
 const {mesh,caps}=source
 if(!caps?.length)return
 const frame=sectionFrame10(source,model,projection)
 if(!frame)return
 const {D,point}=frame
 const visible=caps.filter(r=>D[r.axis]*r.side < -1e-8)
 if(!visible.length)return
 const pos=mesh.blocks410?.[0]||mesh
 const bodies=new Map()
 for(const {body,first,last} of visible){
  if(!bodies.has(body))bodies.set(body,{body,xy:[],l:Infinity,t:Infinity,r:-Infinity,b:-Infinity})
  const g=bodies.get(body)
  // Score hatch angles against actual boundary edges. A diagonal tube
  // can otherwise fall entirely between parallel scan lines.
  const boundary=new Map()
  for(let i=first*9;i<last*9;i+=9){
   for(let j=0;j<9;j+=3){
    const u=i+j,v=i+(j+3)%9
    const a=pos[u]+','+pos[u+1]+','+pos[u+2],b=pos[v]+','+pos[v+1]+','+pos[v+2]
    const key=a<b?a+';'+b:b+';'+a
    if(!boundary.delete(key))boundary.set(key,[u,v])
   }
  }
  g.edges??=[]
  for(const [u,v] of boundary.values()){
   const [x,y]=point(pos,u),[a,b]=point(pos,v)
   g.edges.push([a-x,b-y,Math.hypot(a-x,b-y)])
  }
  for(let i=first*9;i<last*9;i+=3){
   const [x,y]=point(pos,i)
   g.l=Math.min(g.l,x);g.t=Math.min(g.t,y);g.r=Math.max(g.r,x);g.b=Math.max(g.b,y)
   g.xy.push(x,y)
  }
 }
 // Conservative neighbour test includes near-touching edges and T joints.
 // One direction per body, even if a hole separates several islands.
 const active=[],paths=[],angles=[45,-45,30,-30,60,-60,15,-15]
 for(const g of [...bodies.values()].sort((a,b)=>a.l-b.l||a.t-b.t||a.body-b.body)){
  const used=new Set()
  for(let j=active.length-1;j>=0;j--){
   const q=active[j]
   if(q.r<g.l-1)active.splice(j,1)
   else if(q.b>=g.t-1&&q.t<=g.b+1)used.add(q.angle)
  }
  const available=angles.filter(n=>!used.has(n))
  if(!available.length){let n=44;while(used.has(n))n-=.5;available.push(n)}
  let best=Infinity
  const perimeter=g.edges.reduce((v,e)=>v+e[2],0)
  for(const [rank,n] of available.entries()){
   const a=n*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
   let cost=rank*.008*perimeter
   for(const [x,y,len] of g.edges)cost+=Math.max(0,len-Math.abs(x*v-y*u)*2.5)
   if(cost<best){best=cost;g.angle=n}
  }
  g.edges=null
  active.push(g)
  const theta=g.angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
  const step=Math.min(16,Math.max(3,Math.max(g.r-g.l,g.b-g.t)/6))
  const origin=((g.t+g.b)*c-(g.l+g.r)*s)/2,rows=new Map(),xy=g.xy
  for(let i=0;i<xy.length;i+=2){
   const x=xy[i],y=xy[i+1]
   xy[i]=c*x+s*y;xy[i+1]=(c*y-s*x-origin)/step
  }
  // Merge intervals on each scanline so tessellation seams disappear
  // while holes and open gaps between disjoint pieces stay clear.
  for(let i=0;i<xy.length;i+=6){
   const y0=xy[i+1],y1=xy[i+3],y2=xy[i+5]
   for(let k=Math.ceil(Math.min(y0,y1,y2));k<Math.max(y0,y1,y2);k++){
    let lo=Infinity,hi=-Infinity
    for(let j=0;j<6;j+=2){
     const u=i+j,v=i+(j+2)%6
     if((xy[u+1]>k)===(xy[v+1]>k))continue
     const x=xy[u]+(xy[v]-xy[u])*(k-xy[u+1])/(xy[v+1]-xy[u+1])
     lo=Math.min(lo,x);hi=Math.max(hi,x)
    }
    if(hi>lo){
     if(!rows.has(k))rows.set(k,[])
     rows.get(k).push([lo,hi])
    }
   }
  }
  for(const [k,segments] of rows){
   const y=origin+step*k
   segments.sort((a,b)=>a[0]-b[0])
   let [lo,hi]=segments[0]
   function emit(){if(hi-lo>1e-6)paths.push([c*lo-s*y,s*lo+c*y,c*hi-s*y,s*hi+c*y])}
   for(let i=1;i<segments.length;i++){
    const [x,x2]=segments[i]
    if(x>hi+1e-5){emit();lo=x}
    hi=Math.max(hi,x2)
   }
   emit()
  }
  g.xy=null
 }
 if(paths.length)model.sectionHatch10=paths
}

// Model-space traces are saved on the derived view, not as loose paper
// sketches. Reproject their endpoints at render time for each sheet scale.
function sectionLetter10(used){
 const abc=document.documentElement.lang==='en'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':'АБВГДЕЖЗИКЛМНПРСТУФХЦЧШЩЭЮЯ'
 for(let i=0;;i++){
  const name=abc[i%abc.length]+(i<abc.length?'':Math.floor(i/abc.length)+1)
  if(!used.has(name))return name
 }
}
function sourceProjection10(source,m){
 const reg=m.mm?.rows?.length?m.mm:m.pickE
 return m.sectionSource10?.projection||(m.partsE&&reg?
   [reg.a-8-112/reg.s,reg.b-8-112/reg.s,reg.s]:source.registration004)
}
function sectionMark10(source,m,planes){
 const mesh=source.mesh,frame=sectionFrame10(source,m,sourceProjection10(source,m))
 const letter=sectionLetter10(new Set(B.v.map(t=>t.cutMark10?.letter)))
 const lines=[],mark={letter,lines,h:5,gap:5,x:0,y:0,color:'#142d43'}
 if(!frame)return mark
 const {U,V,point,px}=frame
 const {low,high}=bounds10(mesh)
 for(const {axis,at,side} of planes){
  const center=low.map((v,i)=>i===axis?at:(v+high[i])/2)
  const [x,y]=point(center),norm=Math.hypot(U[axis],V[axis])
  // A cut parallel to the image plane has no unique line of intersection
  // with the drawing. Indicate the depth explicitly beside the arrows.
  const nx=norm<1e-6?0:side*U[axis]/norm,ny=norm<1e-6?-side:side*V[axis]/norm
  const dx=-ny,dy=nx
  let l=Infinity,r=-Infinity
  // Extend the two end strokes just past the complete projected silhouette.
  for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i+=3){
   const u=(block[i]-center[0])*(dx*U[0]+dy*V[0])+(block[i+1]-center[1])*(dx*U[1]+dy*V[1])+(block[i+2]-center[2])*(dx*U[2]+dy*V[2])
   l=Math.min(l,u);r=Math.max(r,u)
  }
  const end=t=>[x+t*px*dx,y+t*px*dy]
  lines.push({axis,at,side,lo:low[axis],hi:high[axis],step:side*norm*px,depth:norm<1e-6,v:[...end(l),...end(r),nx,ny]})
 }
 return mark
}
function cutTitle10(x,y,h,m,label){
 const half=(measureNote003({text:label,h,f:B.font30}).w||h*2)/2
 const top=h+frameTop5(B)+1,cy=Math.max(top,y-4)
 const u=x+(+m.x||0),v=cy+(+m.y||0)
 if(typeof W==='undefined'||typeof H==='undefined')return [u,v]
 return [clamp(u,half+2,W-half-2),clamp(v,top,H-h*.4-2)]
}
function sectionMarks10(edit){
 if(B.c[0]!==2)return ''
 let result=''
 for(const [i,t] of B.v.entries()){
  const m=t.cutMark10
  if(!m||typeof m.letter!=='string'||!Array.isArray(m.lines))continue
  const h=clamp(+m.h||5,2,12),color=/^#[0-9a-f]{6}$/i.test(m.color)?m.color:'#142d43'
  const letter=m.letter.slice(0,8),parent=m.parent&&B.v.find(v=>v.link004===m.parent)
  const group=(part,html)=>'<g '+(edit?'data-section-mark="'+i+'" data-piece="'+part+'" ':'')+'fill="'+color+'">'+html+'</g>'
  const size=measureNote003({text:letter,h,f:B.font30}).em
  const text=(x,y,s)=>'<text '+slant32(B.font30,y)+'x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="'+color+'">'+esc29(s)+'</text>'
  const box=s=>edit?'<g data-section-box="">'+s+'</g>':s
  const edge=(a,b,w)=>'<path d="M'+a.join(' ')+'L'+b.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+w+'"/>'
  const [x,y]=paper31(t,[doc31(t).model.W/2,0])
  const label=m.title?String(m.title).slice(0,80).replaceAll('{A}',()=>letter):letter+'–'+letter
  const [tx,ty]=cutTitle10(x,y,h,m,label)
  result+=group(-1,box(text(tx,ty,label)))
  if(!parent)continue
  for(const [k,line] of m.lines.slice(0,3).entries()){
   if(!Array.isArray(line?.v)||line.v.length!==6||!line.v.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))continue
   const [u,v,a,b,nx,ny]=line.v,flip=line.flip?-1:1,ex=-ny,ey=nx
   const gap=clamp(+m.gap||5,1,25)
   const start=paper31(parent,[u,v]),end=paper31(parent,[a,b])
   const at=(p,along,across)=>[p[0]+ex*along+nx*across,p[1]+ey*along+ny*across]
   const len=Math.hypot(end[0]-start[0],end[1]-start[1])
   let body=''
   if(!line.depth&&len>0){
    // Explicit dashes survive the line-only DXF exporter.
    for(let d=0;d<Math.min(len,20000);d+=14){
     body+=edge(at(start,d,0),at(start,Math.min(len,d+9),0),.18)
     if(d+11<len)body+=edge(at(start,d+11,0),at(start,Math.min(len,d+12),0),.18)
    }
    if(edit)body+='<path d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="transparent" stroke-width="2.4"/>'
   }
   for(const [p,sign] of [[start,-1],[end,1]]){
    const c=at(p,sign*(gap+4),0)
    const tip=at(c,0,0),tail=at(c,0,-10*flip)
    const [tx,ty]=at(c,0,-(11+h*.56)*flip)
    const arrow=[tip,at(c,-.85,-3.6*flip),at(c,.85,-3.6*flip)]
    const depth=line.depth&&sign===1&&Number.isInteger(line.axis)?'  '+'XYZ'[line.axis]+'='+Number(line.at).toFixed(2):''
    body+=box(edge(at(p,sign*gap,0),at(p,sign*(gap+7),0),.75)+edge(tail,tip,.32)+
     '<path d="M'+arrow.map(q=>q.join(' ')).join('L')+'Z" stroke="'+color+'" stroke-width=".15" fill="'+color+'"/>'+
     text(tx,ty+h*.34,letter+depth))
   }
   result+=group(k,body)
  }
 }
 return result
}
// After final sheet placement, re-route just the automatic shelves which
// would cover new arrows. Leave authored positions and unrelated views alone.
function clearSectionMarks10(t){
 const boxes=Array.from(page29.querySelectorAll('[data-section-mark="'+B.v.indexOf(t)+'"] [data-section-box]'),g=>g.getBBox())
 for(const n of B.notes30||[]){
  if(!n.k||n.title||n.bill003||n.fig49||!n.autoStamp003||!B.v[n.i]||retileNotes003.has(B.v[n.i])||
     n.autoStamp003!==noteStamp003(n)&&B.v[n.i]!==parentCut10(t.cutMark10))continue
  const x=n.x*W,y=n.y*H,{w,b}=measureNote003(n)
  if(boxes.some(z=>z.x<x+w+1&&z.x+z.width>x-1&&z.y<y+b+1&&z.y+z.height>y-1)){
   rerouteE.add(n);t.needsLayoutE=true
  }
 }
}
// Old projects stored only the projected mark. Recover its signed travel
// from the source camera, not from the (possibly reversed) arrow artwork.
function parentCut10(mark){
 return mark.parent&&B.v.find(v=>v.link004===mark.parent)
}
async function prepareCut10(t){
 const mark=t.cutMark10,v=parentCut10(mark)
 if(!v||v===t)throw Error('Нет исходного вида')
 const old=doc31(v).model,source=await sectionSourceFor10(v)
 if(!source)throw Error('Нет исходной 3D-геометрии')
 const frame=sectionFrame10(source,old,sourceProjection10(source,old))
 if(!frame)throw Error('Не удалось определить масштаб вида')
 const {low,high}=bounds10(source.mesh)
 let prior=src29.get(t)
 const saved=doc31(t).model.sectionSource10
 if(!prior?.mesh&&saved?.sourceE)prior=await sourceE(saved)
 const lines=mark.lines.map(l=>{
  const k=l.axis,n=Math.hypot(frame.U[k],frame.V[k])
  if(![0,1,2].includes(k)||!Number.isFinite(l.at)||!l.v?.every(Number.isFinite))throw Error('Проверьте параметры разреза')
  const side=l.side===1||l.side===-1?l.side:n<1e-6?-Math.sign(l.v[5]):Math.sign(frame.U[k]*l.v[4]+frame.V[k]*l.v[5])
  return {...l,side:side||-1,lo:low[k],hi:high[k],step:(side||-1)*frame.px*n}
 })
 return {source,old,prior,lines,v}
}
function movePlane10(line,distance,factor){
 if(line.depth||!line.step)return line.at
 return clamp(line.at+distance/(line.step*factor),line.lo,line.hi)
}
function cutLabelStyle10(n){
 return JSON.stringify([n.text,style11(n)])
}
function updateCutLeaders10(t,index,view,mark){
 const keep=[],fresh=view.manual004||[],byId=new Map()
 for(const n of fresh){
  if(!byId.has(n.id004))byId.set(n.id004,[])
  byId.get(n.id004).push(n)
 }
 const hidden=[],hits=new Map((view.catalog004||[]).map(h=>[h.id004,h]))
 // Keep hand-authored section labels, including edits to inherited text.
 // Stash temporarily occluded ones so a reverse move can reveal them.
 for(const n of [...(B.notes30||[]),...restored()]){
  if(n.i!==index||!n.k||n.bill003||n.fig49||n.title){keep.push(n);continue}
  const copy=n.fromSection10&&byId.get(n.id004)?.shift()
  const changed=n.copied10&&n.copied10!==cutLabelStyle10(n)
  if(copy){
   if(changed||!n.copied10&&n.text!==copy.text)
    Object.assign(copy,style11(n),{text:n.text,sectionAuto10:false})
   else if(n.copied10&&n.autoStamp003===noteStamp003(n))copy.sectionAuto10=true
   continue
  }
  if(n.fromSection10&&!changed)continue
  const id=n.id004??bodyE(doc31(t).model,n.a,n.b)
  const hit=hits.get(id)
  if(!hit){
   if(id==null||id<0)keep.push(n)
   else hidden.push({...n,id004:id})
   continue
  }
  const legs44=tips44(n).flatMap(z=>{
   if(z.i!==index)return [z]
   const q=hits.get(z.id004)
   return q?[{...z,a:q.a,b:q.b}]:[]
  })
  const updated={...n,legs44,id004:id,a:hit.a,b:hit.b}
  delete updated.follow003
  if(n.autoStamp003===noteStamp003(n))updated.autoStamp003=noteStamp003(updated)
  keep.push(updated)
 }
 function restored(){return Array.isArray(mark.hidden10)?mark.hidden10.map(n=>({...n,i:index})):[]}
 mark.hidden10=hidden
 return keep
}
function cutDimensions10(d,model,before,after){
 if(!before||!after)return d.sheet31.map(o=>({...o,lost:true}))
 const origin=[0,0,0],p=before.point(origin),q=after.point(origin),scale=after.px/before.px
 const map=(v,i)=>q[i%2]+(v-p[i%2])*scale
 const lookup=new Map(),wanted=new Set(d.sheet31.flatMap(o=>o.refs.map(r=>r.n)))
 const key=(a,k)=>a[k].toFixed(3)+','+a[k+1].toFixed(3)
 for(const n of wanted){
  const line=d.model.lines[n]
  if(line?.length>=4)lookup.set(key(line.map(map),0),[])
 }
 for(const [n,line] of model.lines.entries())if(line.length>=4)lookup.get(key(line,0))?.push(n)
 function resolve(r){
  if(r.fixed49)return {...r,fixed49:r.fixed49.map(map)}
  if(r.edge49)return {...r,edge49:r.edge49.map(map)}
  if(r.s||r.v!=null||r.c)return null
  const line=d.model.lines[r.n]?.map(map)
  if(!line)return null
  const n=lookup.get(key(line,0))?.find(i=>model.lines[i].length===line.length&&line.every((v,j)=>Math.abs(v-model.lines[i][j])<.001))
  if(n!=null)return {...r,n}
  return null
 }
 return d.sheet31.map(dim=>{
  if(dim.lost)return dim
  const refs=dim.refs.map(resolve)
  return refs.every(Boolean)?{...dim,refs}:{...dim,lost:true}
 })
}
async function rebuildCut10(t,next,prepared){
 const book=B,index=B.v.indexOf(t),current=t.cutMark10,d=doc31(t)
 const {source:base,old,prior,v}=prepared||await prepareCut10(t)
 const T=await import('./models/lib/three.module.js')
 const planes=next.lines.map(({axis,at,side})=>({axis,at,side}))
 const params={...(prior?.params||d.model.sectionSource10?.sourceE?.params||source.params)}
 const {model,child}=await projectSection10(base,planes,T,params,next.hatch)
 if(book!==B||t!==B.v[index]||current!==t.cutMark10||!B.v.includes(v)||old!==doc31(v).model)return
 const same=current.lines.every((l,i)=>l.at===planes[i].at)&&model.W===d.model.W&&model.H===d.model.H&&
  model.lines.length===d.model.lines.length&&model.lines.every((a,i)=>a.length===d.model.lines[i].length&&a.every((x,j)=>Math.abs(x-d.model.lines[i][j])<1e-6))
 // On a hatch-only refresh the region indices and their hand-applied
 // colors, bevels and lighting must stay together.
 if(same)for(const key of ['domes6','curves6','light6'])if(d.model[key]!=null)model[key]=d.model[key]
 const nd=same?{...d,model}:drawing004(d.name,model)
 nd.opts={...d.opts,colors:d.opts.colors.slice()};nd.wire003=!!d.wire003
 if(!same)nd.opts.plane=0
 if(!same&&!nd.wire003&&d.tones?.some(c=>c>=0))nd.tones=autoColors(faces413(nd),model)
 const mark={...next,lines:sectionMark10(base,old,planes).lines.map((l,i)=>({...l,flip:!!next.lines[i].flip}))}
 const view={d:nd}
 sectionNotes10(view,child,v,old,base,planes)
 // Rebind dimensions only to matching geometry, never to an unrelated
 // edge which happens to reuse a previous index. Keep failed references
 // in the existing lost-dimensions workflow.
 if(!same&&d.sheet31?.length){
  const before=prior&&sectionFrame10(prior,d.model,sourceProjection10(prior,d.model))
  const after=sectionFrame10(child,model,child.registration004)
  nd.sheet31=cutDimensions10(d,model,before,after)
 }
 const notes=updateCutLeaders10(t,index,view,mark)
 if(index===B.i){init29(model,nd.name,nd);source=child}
 else t.d=nd
 t.cutMark10=mark;t.catalog004=view.catalog004||[]
 t.manual004=view.manual004||[]
 delete t.outline003
 src29.set(t,child);B.notes30=notes;B.manual=true
 pick46=[];bundle005=null;off33=null;maps44.delete(t);clear44()
 retileNotes003.add(t)
 refreshChildrenE(t,d.model,model)
 touch29();draw29();keep36()
 clearSectionMarks10(t)
 if(t.needsLayoutE){delete t.needsLayoutE;layoutNotes003()}
 if(child.open||!same&&nd.sheet31?.length)queueMicrotask(()=>hint30(child.open?'Есть незамкнутые контуры сечения':'Проверьте размеры после перестроения разреза'))
}
function beginSectionDrag10(e,hit){
 const t=B.v[+hit.dataset.sectionMark],part=+hit.dataset.piece,m=t?.cutMark10
 if(!m)return
 e.preventDefault();e.stopPropagation()
 const line=m.lines[part],v=parentCut10(m)
 if(part>=0&&(!v||!line))return
 if(line?.depth){hint30('Дважды щёлкните по стрелке и задайте глубину разреза');return}
 drag34={id:e.pointerId,x:e.clientX,y:e.clientY,start:point30(e),t,part,hit,cut:true,mark:m}
 try{e.target.setPointerCapture(e.pointerId)}catch{}
}
function moveSectionDrag10(d,e){
 const [x,y]=point30(e),dx=x-d.start[0],dy=y-d.start[1]
 const m=d.mark
 if(!d.captured){
  d.captured=true

  d.hit.style.opacity='.76'
 }
 if(d.part<0){
  const b=d.box??=d.hit.getBBox()
  d.dx=clamp(dx,2-b.x,W-2-b.x-b.width)
  d.dy=clamp(dy,2-b.y,H-2-b.y-b.height)
  d.hit.setAttribute('transform','translate('+d.dx+' '+d.dy+')')
  return
 }
 const l=m.lines[d.part],nx=l.v[4],ny=l.v[5]
 d.travel=dx*nx+dy*ny
 if(!d.loading)d.loading=prepareCut10(d.t).then(p=>{
  d.ready=p
  if(d===drag34)previewPlane10(d)
  return p
 }).catch(err=>{d.error=err;hint30(err.message)})
 previewPlane10(d)
}
function previewPlane10(d){
 const p=d.ready,l=(p?.lines||d.mark.lines)[d.part]
 let r=d.travel
 if(p){
  const f=factor30(p.v)
  d.at=movePlane10(l,r,f)
  r=(d.at-l.at)*l.step*f
  hint30('XYZ'[l.axis]+' = '+Number(d.at.toFixed(3))+' · '+window.granText('Отпустите для перестроения разреза'))
 }
 d.hit.setAttribute('transform','translate('+r*l.v[4]+' '+r*l.v[5]+')')
}
async function finishSectionDrag10(d,cancel){
 if(!d.moved)return
 const t=d.t,m=d.mark
 d.hit.removeAttribute('transform');d.hit.style.opacity=''
 if(cancel||!B.v.includes(t)||m!==t.cutMark10){hint30();return}
 if(d.part<0){
  const anchor=paper31(t,[doc31(t).model.W/2,0]),h=+m.h||5
  const [x,y]=cutTitle10(...anchor,h,m,m.title||m.letter+'–'+m.letter)
  t.cutMark10={...m,x:x-anchor[0]+d.dx,y:y-Math.max(h+frameTop5(B)+1,anchor[1]-4)+d.dy}
  touch29();labels30();return
 }
 const wait=document.createElement('dialog')
 wait.className='tool10';wait.id='rebuildingCut10'
 wait.textContent=window.granText('Перестроение разреза…')
 document.body.append(wait);wait.oncancel=e=>e.preventDefault();wait.showModal()
 try{
  const p=await d.loading
  if(!p||!B.v.includes(t)||t.cutMark10!==m)return
  const l=p.lines[d.part],at=movePlane10(l,d.travel,factor30(p.v))
  if(Math.abs(l.at-at)<1e-10)return
  l.at=at
  await rebuildCut10(t,{...m,lines:p.lines,hatch:m.hatch??!!doc31(t).model.sectionHatch10?.length},p)
 }catch(err){hint30(err.message)}finally{wait.close();wait.remove()}
}

function editCutMark10(t,part){
 const mark=t.cutMark10,dlg=document.createElement('dialog')
 dlg.className='tool10';dlg.id='markDlg10'
 dlg.innerHTML=`<header>Разрез<button class="dismiss10" aria-label="Закрыть">×</button></header>
 <div class="body10">
 <div id="positionCut10" class="grid10">
 <label>Плоскость<select id="axisCut10"></select></label>
 <label>Координата в модели<input id="coordCut10" type="number" step="any" disabled required></label>
 <input id="rangeCut10" type="range" aria-label="Координата в модели" min="0" max="10000" disabled>
 <div id="limitsCut10"></div>
 <label class="rowCut10"><input type="checkbox" id="hatchMark10">Штриховать сечения</label>
 <button id="refreshCut10" disabled>Перестроить разрез</button>
 </div>
 <label>Буква разреза<input id="letterCut10" type="text" required maxlength="8"></label>
 <label>Заголовок разреза<input id="titleCut10" type="text" maxlength="80" placeholder="{A}–{A}"></label>
 <label>Высота текста, мм<input id="heightCut10" type="number" step=".1" min="2" max="12" required></label>
 <label>Цвет<input id="colorCut10" type="color"></label>
 <label>Сдвиг заголовка X, мм<input id="dxCut10" type="number" step="any" required></label>
 <label>Сдвиг заголовка Y, мм<input id="dyCut10" type="number" step="any" required></label>
 <div class="infoCut10">Сдвиг на листе от центра над разрезом. X вправо, Y вниз. Саму линию можно перетащить на исходном виде.</div>
 <label>Отступ стрелок, мм<input id="gapCut10" type="number" step=".1" min="1" max="25" required></label>
 <label class="rowCut10"><input id="flipCut10" type="checkbox">Развернуть стрелки</label>
 <output></output>
 </div><footer><button class="dismiss10">Отмена</button><button class="main">Применить</button></footer>`
 document.body.append(dlg)
 const fields={letter:'letter',title:'title',h:'height',x:'dx',y:'dy',color:'color',gap:'gap'}
 for(const [key,id] of Object.entries(fields))$(id+'Cut10').value=mark[key]??''
 const axis=$('axisCut10'),flip=$('flipCut10'),pos=$('coordCut10'),range=$('rangeCut10'),limits=$('limitsCut10')
 const hatch=$('hatchMark10'),refresh=$('refreshCut10'),out=dlg.querySelector('output')
 const initial=mark.hatch??!!doc31(t).model.sectionHatch10?.length
 let prepared,busy=false,lines=mark.lines.map(v=>({...v}))
 hatch.checked=initial;hatch.disabled=true
 for(const [i,v] of lines.entries())axis.add(new Option('XYZ'[v.axis],String(i)))
 axis.selectedIndex=Math.max(0,part)
 const active=()=>lines[axis.selectedIndex]
 const round=x=>Number(x.toFixed(5))
 function show(){
  const l=active()
  if(!l)return
  flip.checked=!!l.flip
  pos.value=prepared?clamp(round(l.at),l.lo,l.hi):round(l.at)
  pos.title=String(l.at)
  if(prepared){
   pos.min=l.lo;pos.max=l.hi
   range.value=(l.at-l.lo)*10000/(l.hi-l.lo||1)
   limits.textContent=round(l.lo)+' … '+round(l.hi)
  }
 }
 axis.onchange=show;show()
 flip.onchange=()=>{active().flip=flip.checked}
 range.oninput=()=>{
  const l=active()
  l.at=clamp(round(l.lo+(l.hi-l.lo)*range.valueAsNumber/10000),l.lo,l.hi)
  pos.value=l.at;pos.title=String(l.at)
 }
 pos.oninput=()=>{
  const l=active()
  if(!pos.validity.valid)return
  l.at=pos.valueAsNumber;pos.title=String(l.at);range.value=(l.at-l.lo)*10000/(l.hi-l.lo||1)
 }
 if(!parentCut10(mark)||!lines.length){$('positionCut10').hidden=true;flip.disabled=true}
 else prepareCut10(t).then(p=>{
  if(!dlg.open)return
  prepared=p
  lines=p.lines.map((l,i)=>({...l,flip:lines[i].flip}))
  refresh.disabled=pos.disabled=range.disabled=hatch.disabled=false
  show()
 }).catch(e=>{out.textContent=window.granText(e.message)})
 const letter=$('letterCut10')
 letter.oninput=()=>letter.setCustomValidity('')
 const x=$('dxCut10'),y=$('dyCut10')
 const [cx,top]=paper31(t,[doc31(t).model.W/2,0])
 function limit(reset){
  const h=clamp(+$('heightCut10').value||5,2,12)
  const name=letter.value.trim().toUpperCase(),s=($('titleCut10').value.trim()||'{A}–{A}').replaceAll('{A}',()=>name)
  const half=measureNote003({text:s,h,f:B.font30}).w/2+2
  const min=h+frameTop5(B)+1,cy=Math.max(min,top-4)
  x.min=half-cx;x.max=W-half-cx
  y.min=min-cy;y.max=H-h*.4-2-cy
  if(reset)for(const el of [x,y])if(!el.validity.valid)el.value=clamp(0,+el.min,+el.max)
 }
 limit(true)
 async function apply(force){
  if(busy)return
  const name=letter.value.trim().toUpperCase()
  if(!name||name.length>8||B.v.some(z=>z!==t&&z.cutMark10?.letter===name))letter.setCustomValidity(window.granText('Укажите свободное обозначение разреза'))
  limit(false)
  for(const input of dlg.querySelectorAll('input'))if(!input.reportValidity())return
  const next={...mark,lines,hatch:hatch.checked}
  for(const [key,id] of Object.entries(fields)){
   const input=$(id+'Cut10')
   next[key]=input.type==='number'?input.valueAsNumber:input.value.trim()
  }
  next.letter=name
  if(force||next.hatch!==initial||lines.some((l,i)=>l.at!==mark.lines[i].at)){
   busy=true;out.textContent=window.granText('Перестроение разреза…')
   dlg.querySelector('.body10').inert=dlg.querySelector('footer').inert=true
   try{await rebuildCut10(t,next,prepared)}
   catch(e){out.textContent=window.granText(e.message);return}
   finally{busy=false;dlg.querySelector('.body10').inert=dlg.querySelector('footer').inert=false}
  }else{t.cutMark10=next;touch29();labels30()}
  dlg.close()
 }
 dlg.querySelector('.main').onclick=()=>apply(false)
 refresh.onclick=()=>apply(true)
 for(const b of dlg.querySelectorAll('.dismiss10'))b.onclick=()=>{if(!busy)dlg.close()}
 dlg.oncancel=e=>{if(busy)e.preventDefault()}
 dlg.onclose=()=>dlg.remove()
 dlg.showModal();letter.select()
}


// Recompute visible IDs from the final clipped mesh and the new camera.
// An existing leader is the source of its text and formatting, never the
// imported catalog. Hidden bodies and deliberately deleted labels stay out.
function sectionNotes10(view,child,v,old,source,planes){
 const i=B.v.indexOf(v),m=view.d.model
 const notes=(B.notes30||[]).filter(n=>!n.title&&n.k&&!n.bill003&&!n.fig49&&
  (n.i===i||tips44(n).some(z=>z.i===i)))
 const {mesh,params,registration004:[x,y,s]}=child
 const names=child.names004||old.sectionSource10?.partsE?.names||['1']
 const owner=mesh.faces?child.owner004:Uint32Array.from({length:names.length+1},(_,i)=>i)
 if(!mesh.faces&&!mesh.bodyIds003)return
 const mm=m.mm?.rows?.length?m.mm:project(mesh,params,3200,false,{soup:true,a:x+8+112/s,b:y+8+112/s,s})
 const ids=dwgFaces003.get(mm.N)
 if(!ids)return
 mm.owner004=Array.from(ids,k=>owner[k]||0)
 if(mm!==m.mm)m.pickE={a:mm.a,b:mm.b,s:mm.s,rows:mm.rows,owner004:mm.owner004}
 const visible=visibleBodies003(mm,ids,owner,names.map((name,j)=>name||'№ '+(j+1)),names.map(()=>1),m)
 const byId=new Map(visible.map(a=>[a.id004,a]))
 m.detectE=visible.map(({id004,a,b,text})=>({id004,a,b,text}))
 view.catalog004=visible;view.style004=inherited11(v,i)
 if(v.partsBill003?.rows?.length){
  v.partsBill003.key9??=detailKeyE()
  view.partsBill003={...v.partsBill003}
 }
 view.number9=v.number9
 const tips=sectionTips10(notes,i,source,child,old,m,planes)
 const copies=[]
 for(const n of notes){
  const anchors=[]
  for(const tip of [n,...tips44(n)]){
   if(tip.i!==i)continue
   const picked=tips.get(tip)
   const id=tip.id004??picked?.id??bodyE(old,tip.a,tip.b)
   const hit=byId.get(id)
   if(picked?.anchor?.id004===id)anchors.push(picked.anchor)
   else if(hit&&!n.mark5)anchors.push({id004:id,a:hit.a,b:hit.b})
  }
  if(!anchors.length)continue
  const [first,...legs44]=anchors
  const copy={...n,...first,legs44,fromSection10:true,sectionAuto10:n.autoStamp003===noteStamp003(n)}
  copy.copied10=cutLabelStyle10(copy)
  if(copy.sectionAuto10&&!legs44.length&&!copy.mark5)copy.sectionExtra10=byId.get(first.id004)?.extra
  delete copy.autoStamp003;delete copy.detailStampE;delete copy.fromDetailE
  copies.push(copy)
 }
 if(copies.length)view.manual004=copies
}

// Ray pick a batch of manually placed tips in one scan. This distinguishes
// two fasteners with the same name and avoids moving a surface symbol onto
// a different face when the original point is no longer visible.
function sectionHits10(source,frame,queries){
 if(!frame||!queries.length)return
 const {mesh,owner004}=source,{point,D,dot}=frame
 const sorted=queries.slice().sort((a,b)=>a.x-b.x)
 let t=0
 for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i+=9,t++){
  const [x,y]=point(block,i),[u,v]=point(block,i+3),[a,b]=point(block,i+6)
  const l=Math.min(x,u,a),r=Math.max(x,u,a)
  if(l>sorted.at(-1).x||r<sorted[0].x)continue
  const ux=u-x,uy=v-y,vx=a-x,vy=b-y,det=ux*vy-uy*vx
  if(Math.abs(det)<1e-10)continue
  let lo=0,hi=sorted.length
  while(lo<hi){
   const k=(lo+hi)>>1
   if(sorted[k].x<l)lo=k+1;else hi=k
  }
  for(let j=lo;j<sorted.length&&sorted[j].x<=r;j++){
   const q=sorted[j],dx=q.x-x,dy=q.y-y
   const c=(dx*vy-dy*vx)/det,d=(ux*dy-uy*dx)/det
   if(c< -1e-8||d< -1e-8||c+d>1+1e-8)continue
   const p=[0,1,2].map(k=>block[i+k]*(1-c-d)+block[i+3+k]*c+block[i+6+k]*d)
   const z=dot(p,0,D)
   if(q.z!=null&&z<=q.z)continue
   q.z=z;q.p=p
   q.id=(mesh.faces?owner004?.[mesh.faces[t]]||1:mesh.bodyIds003?.[t]||1)-1
  }
 }
}
function sectionTips10(notes,index,source,child,old,m,planes){
 const queries=new Map()
 for(const n of notes){
  if(n.autoStamp003===noteStamp003(n)&&n.id004!=null&&!n.legs44?.length)continue
  for(const t of [n,...tips44(n)])if(t.i===index)
   queries.set(t,{x:t.a+old.W/2,y:t.b+old.H/2})
 }
 if(!queries.size)return queries
 const frame=sectionFrame10(source,old,sourceProjection10(source,old))
 const after=sectionFrame10(child,m,child.registration004)
 sectionHits10(source,frame,[...queries.values()])
 if(!after)return queries
 const remain=[]
 for(const hit of queries.values()){
  if(!hit.p||planes.some(z=>(hit.p[z.axis]-z.at)*z.side< -1e-7))continue
  const [x,y]=after.point(hit.p)
  remain.push({x,y,hit})
 }
 sectionHits10(child,after,remain)
 for(const {x,y,p,hit,id} of remain)if(p&&id===hit.id&&Math.hypot(...p.map((u,j)=>u-hit.p[j]))*after.px<.5)
  hit.anchor={a:x-m.W/2,b:y-m.H/2,id004:id}
 return queries
}
