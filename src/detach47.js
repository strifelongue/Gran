// SPDX-License-Identifier: GPL-3.0-only
// Flatten the visible projection only after the user accepts its inventory.
function fieldBtn47(id,path,fn){
 const b=document.createElement('button')
 b.id=id;b.type='button';b.onclick=fn
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 toggle.after(b)
}
fieldBtn47('blockMenu47','M3 6l8-4 8 4-8 4zM3 6v9l8 5V10m8-4v6m-5 3h7v7h-7z',()=>{
 if(!active)mode(true)
 toggleCatalog47('blocks')
})
fieldBtn47('splitView47','M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 8h8v8H8zM3 3l5 5m8 0 5-5M3 21l5-5m8 0 5 5',splitDialog47)
function modal47(title){
 const dlg=document.createElement('dialog')
 dlg.className='splitDialog47'
 dlg.innerHTML='<form method="dialog"><div class="head47"><strong></strong><button value="cancel" type="button">×</button></div><div class="body47"></div><div class="foot47"><button type="button"></button><button type="submit"></button></div></form>'
 dlg.querySelector('strong').textContent=title
 const [x,cancel,ok]=dlg.querySelectorAll('button')
 x.onclick=cancel.onclick=()=>dlg.close()
 cancel.textContent=say47('Отмена','Cancel')
 ok.textContent=say47('Применить','Apply')
 dlg.addEventListener('close',()=>dlg.remove())
 document.body.append(dlg)
 const main=dlg.querySelector('.body47')
 const row=(name,value)=>{
  const label=document.createElement('label'),span=document.createElement('span')
  span.textContent=name;label.append(span)
  if(value instanceof Node)label.append(value)
  else{const b=document.createElement('b');b.textContent=value;label.append(b)}
  main.append(label);return label
 }
 const info=text=>{const p=document.createElement('p');p.textContent=text;main.append(p);return p}
 return {dlg,row,info,ok,main}
}
document.head.insertAdjacentHTML('beforeend',`<style>
.splitDialog47{border:1px solid var(--border5,#9cb1c7);color:var(--ink5,#163853);background:var(--surface5,#fff);padding:0;width:min(460px,94vw);border-radius:14px;box-shadow:0 20px 70px #00132640;font:13px "Segoe UI",sans-serif}
.splitDialog47 form{display:flex;flex-direction:column;max-height:90vh;margin:0}
.splitDialog47 :is(.head47,.foot47,label){display:flex;align-items:center;gap:12px;justify-content:space-between}
.splitDialog47 .head47{font-size:16px;padding:12px 18px;color:white;background:#20364c}
.splitDialog47 .head47 strong,.splitDialog47 label span{min-width:0;overflow-wrap:anywhere}
.splitDialog47 .head47 button{flex:none;color:white!important;background:transparent!important;border-color:#ffffff30!important}
.splitDialog47 .body47{overflow:auto;min-height:0;padding:6px 18px 12px}
.splitDialog47 label{margin:0;padding:8px 0;border-bottom:1px solid #879bb440}
.splitDialog47 label b{flex:none;font-variant-numeric:tabular-nums}
.splitDialog47 label input:not([type=checkbox]),.splitDialog47 select{flex:0 0 53%;width:53%;min-width:0}
.splitDialog47 .foot47{flex:none;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #879bb440;background:var(--low5,#f5f8fc)}
.splitDialog47 p{line-height:1.55;overflow-wrap:anywhere;margin:10px 0 4px;color:var(--sub5,#49627a)}
.splitDialog47 p:empty{display:none}
html[data-ui5] dialog.splitDialog47 .foot47 button[type=submit]{background:#086ac3!important;color:white!important;border-color:#086ac3!important}
.splitDialog47 button:disabled{opacity:.55}
html[data-ui5=dark] .splitDialog47{background:#1b2939;color:#edf4ff;border-color:#39516b}
#sketch47 g.sel46{filter:drop-shadow(0 0 .5px #009aff)}
#sketch47 g.sel46 text{fill:#0789ef}
</style>`)
function path47(v,kind,pen){
 const closed=v.length>=6&&Math.hypot(v[0]-v.at(-2),v[1]-v.at(-1))<1e-6
 const o={...pen,k:v.length===4&&!/POLYLINE/.test(kind)?'edge':'poly',closed,v}
 if(v.length>=10&&(!kind||kind==='ARC'||kind==='CIRCLE')){
  const n=Math.floor(v.length/2),p=at(v,0),q=at(v,2*Math.floor(n*.33)),r=at(v,2*Math.floor(n*.66))
  const a=sub(q,p),b=sub(r,p),det=2*cross(a,b)
  if(Math.abs(det)>1e-10){
   const u=dot(a,a),w=dot(b,b),c=add(p,[(u*b[1]-w*a[1])/det,(a[0]*w-b[0]*u)/det]),radius=dist(c,p)
   let round=radius>1e-6&&radius<1e6
   for(let j=2;round&&j<v.length;j+=2)round=Math.abs(dist(at(v,j),c)-radius)<Math.max(1e-6,radius*1e-7)
   if(round){o.k=closed?'circ':'arc';o.ctr=c}
  }
 }
 if(closed)o.v=v.slice(0,-2)
 return o
}
function noteFromCad47(n,map,ink,mm){
 const texts=n.parts.filter(p=>p.fill||p.caption),glyphs=texts.flatMap(p=>p.paths.map(map))
 const lines=n.parts.filter(p=>!p.fill&&!p.caption).flatMap(p=>p.paths.map(map))
 const ext=v=>bbox(v)
 const boxes=glyphs.map(v=>ext([v]))
 const heights=boxes.map(b=>b[3]-b[1]).filter(x=>x>.001).sort((a,b)=>a-b)
 const glyph=texts.find(p=>p.type47)?.type47,frame=glyph&&map(glyph.box)
 const h=clamp(frame?dist(at(frame,0),at(frame,4)):heights[Math.floor(heights.length*.8)]||2.5,.01,100)
 const [x,y,a,b]=ext(glyphs.length?glyphs:lines)
 const text=String(glyph&&n.kind!=='dim'?texts.filter(p=>p.type47).map(p=>p.type47.text).join('\n'):n.text||'').trim()
 const decimals=Math.min(4,text.match(/[.,](\d+)/)?.[1].length||0)
 const st=[h,h*.9,clamp(h*.085,.025,.22),h*.26,h*.55,decimals,0,2,ink]
 if(n.kind==='dim'&&n.dim47){
  const [kind,p,value]=n.dim47,v=map(p)
  let m={a:at(v,0),b:at(v,2),q:at(v,4),axis:0,k:0}
  if(kind==='linear'){
   const [u,w]=sub(at(v,6),m.a)
   if(Math.abs(u)<1e-5)m.axis=2
   else if(Math.abs(w)<1e-5)m.axis=1
   else{
    const axis=div([u,w])
    m.b=add(m.a,mul(axis,dot(sub(m.b,m.a),axis)))
   }
  }
  if(kind==='angle')m={k:1,a:v.slice(0,4),b:v.slice(4,8),q:v.slice(8,10)}
  else if(kind==='radius'||kind==='diameter'){
   m.k=kind==='radius'?2:4;m.q=[(x+a)/2,(y+b)/2]
   if(dist(m.a,m.q)<.01)m.q=m.b
  }
  if(value>0&&mm>0)m.v=value*mm
  // A text-only DIMENSION can be a part mark. Its evaluated block contains
  // the actual prefix, text placement and glyphs, not an arrowed dimension.
  if(!m.k&&frame&&text&&n.parts.length===1&&glyphs.length&&value>0){
   const u=sub(at(frame,2),at(frame,0)),v=sub(at(frame,4),at(frame,0))
   const center=add(at(frame,0),mul(add(u,v),.5)),w=norm(u)
   if(w>1e-8&&norm(v)>1e-8){
    const digits=text.match(/^(.*?)(\d+(?:[.,]\d+)?)([^\d]*)$/)
    const shown=digits&&Number(digits[2].replace(',','.'))
    const format=n.dim47[4]
    const scale=format?.scale||[1,.1,.01,.001,10,100].find(k=>Math.abs(k*value-shown)<1e-4)
    const decimals=clamp(format?.decimals??digits?.[2].split(/[.,]/)[1]?.length??0,0,8)
    const tracked=digits&&scale&&Math.abs(shown-scale*value)<.50001*10**-decimals
    m.marker47={text,font:glyph.font,italic:glyph.italic,slant:glyph.slant,unit:tracked?scale/(mm||1):0,decimals,prefix:digits?.[1],suffix:digits?.[3],
     comma:digits?.[2].includes(','),u:div(u),w,
     paths:glyphs.map(path=>path.map((v,i)=>v-center[i%2]))}
    m.q=center
   }
  }
  const d=sheetDim47(m,st)
  if(d&&d.off.every(Number.isFinite))return {dim:d}
 }
 if(!text&&n.kind==='leader'&&lines.length>=2){
  // A leader with a landing but no text is a valid, editable CAD annotation.
  const [a,b,u,v]=lines[0],end=lines.at(-1),length=dist([u,v],end.slice(-2))
  if(length>0){
   const h=length/2.6
   return {note:{text:'',c:ink,h,f:0,k:1,x:(a<u?u:u-length)/W,y:(v-2.75*h)/H,a:a/W,b:b/H,title:false}}
  }
 }
 if(!text||!Number.isFinite(x+y)||n.kind==='dim')return null
 const note={text,c:ink,h,f:0,k:n.kind==='leader'?1:0,x:(x-.8*h)/W,y:(y-.85*h)/H,title:false}
 if(frame){
  const u=div(sub(at(frame,2),at(frame,0))),v=div(sub(at(frame,4),at(frame,0)))
  note.x=(frame[0]-h*(.8*u[0]+.85*v[0]))/W
  note.y=(frame[1]-h*(.8*u[1]+.85*v[1]))/H
  note.turn47=Math.atan2(u[1],u[0])*180/Math.PI
  if(!/gost/i.test(glyph.font))note.f=2
 }
 if(note.k){
  const arrows=n.parts.filter(p=>p.tip47).flatMap(p=>p.paths.map(map))
  const ends=(arrows.length?arrows:lines).map(v=>v.slice(0,2))
  if(!ends.length)return null
  const tips=ends.map(([x,y])=>({a:x/W,b:y/H}))
  Object.assign(note,tips.shift());note.legs44=tips
 }
 return {note}
}
function prepareView47(t){
 const doc=doc31(t),m=doc.model,cad=m.cad46,scene=model29(t).scene416
 if(m.photo54)throw Error(say47('Растровое изображение не содержит векторных объектов','The image contains no vector objects'))
 const scale=factor30(t),[x,y]=paper31(t,[0,0]),map=p=>p.map((a,i)=>a*scale+(i%2?y:x))
 const layers=layers47(B).slice(),paths=[],notes=[],dims=[],defs=definitions47().slice()
 const indexes=new Map(m.lines.map((line,i)=>[line,i])),solids=new Map((m.solid45||[]).map((r,i)=>[r,i]))
 const groups=[],byLine=new Map(),byNote=new Map(),byFill=new Map()
 for(const graph of t.cuts47?.length?[]:cad?.graphs47||[]){
  const group={graph,rows:[]};groups.push(group)
  for(const [field,table] of [['members',byLine],['notes',byNote],['fills',byFill]])
   for(const [key,entity] of Object.entries(graph[field]||{}))table.set(+key,{group,entity})
 }
 const push=(o,ref)=>{
  if(ref){o.entity47=ref.entity;ref.group.rows.push(o)}
  else paths.push(o)
 }
 const layerCache=new Map()
 const basePen=(pen,c,w,dash)=>{
  const name=String(pen?.[0]||'0'),color=/^#[0-9a-f]{6}$/i.test(c)?c:'#173c57',width=clamp(w||.25,.025,10)
  const type=dash?.length>2?'axis':dash?.length?'dash':'solid'
  let l=layerCache.get(name)
  if(!l){
   l=layers.find(a=>a.name.toLowerCase()===name.toLowerCase()&&available47(a))
   if(!l){
    l={id:id47(),name:unique47(name,layers),c:color,w:width,type,hidden:false,locked:false}
    layers.push(l)
   }
   layerCache.set(name,l)
  }
  return {c:color,w:width,layer47:l.id,stroke004:type,override47:(l.c===color?0:1)|(l.w===width?0:2)|((l.type||'solid')===type?0:4)}
 }
 let fallback=0
 const done=new Set(),hatches=new Map()
 if(cad&&!t.cuts47?.length)for(const g of cad.patterns47||[]){
  if(!g.ids.every(i=>m.lines[i]))continue
  for(const i of g.ids)hatches.set(i,g)
 }
 const stats={lines:0,poly:0,curves:0,hatches:0,solids:0,notes:0,dims:0,blocks:0,dynamic:0}
 const visible=pen=>pen&&!cad.hidden.includes(pen[0])
 for(const z of scene.items.slice(0,scene.count416)){
  if(z.ao||z.note48||!z.paths?.length)continue
  if(z.fill){
   if(z.cadPen){
    stats.solids++
    const pen=basePen(z.cadPen,z.fill,.18)
    push({...pen,k:'fill',fill:pen.c,c:null,v:map(z.paths[0]),holes:z.paths.slice(1).map(map),closed:true},byFill.get(solids.get(z.paths)))
   }
   continue
  }
  if(!z.line)continue
  const pen=basePen(z.cadPen,z.line,z.sw*scale,z.dash)
  for(const p of z.paths){
   if(p.length<4||!p.every(Number.isFinite))continue
   const i=indexes.get(p),ref=byLine.get(i),g=hatches.get(i)
   if(g){
    if(done.has(g))continue
    const rings=g.rings.map(map)
    const rows=g.rows.map(([angle,u,v,shift,pitch,...dash])=>[angle,x+u*scale,-y+v*scale,shift*scale,pitch*scale,...dash.map(d=>d*scale)])
    const o={...pen,k:'fill',v:rings[0],holes:rings.slice(1),masks47:g.masks?.map(r=>r.map(map)),fill:pen.c,c:null,closed:true,hatch10:{name:'CAD',angle:0,scale:1,rows,color:pen.c,w:pen.w}}
    try{if(strokes10(o).length){done.add(g);push(o,ref);stats.hatches++;continue}}catch{}
    for(const id of g.ids)hatches.delete(id)
    fallback++
   }
   const v=map(p)
   if(cad){
    const o=path47(v,cad.kinds47?.[i]||'',pen)
    if(ref&&ref.group.graph.pieces48?.[i]!=null)o.piece48=ref.group.graph.pieces48[i]
    if(ref&&cad.knots47?.[i])o.knots47=cad.knots47[i]
    push(o,ref);stats[o.ctr?'curves':o.k==='poly'?'poly':'lines']++
   }else{
    for(let j=2;j<v.length+(z.close?2:0);j+=2){
     const u=j%v.length
     if(Math.hypot(v[j-2]-v[u],v[j-1]-v[u+1])<1e-8)continue
     push({...pen,k:'edge',v:[v[j-2],v[j-1],v[u],v[u+1]]})
     stats.lines++
    }
   }
  }
 }
 for(const [idx,n] of (m.notes48||[]).entries()){
  if(!visible(cad.pens[n.pen]))continue
  const ref=byNote.get(idx),parts=n.parts.filter(z=>visible(cad.pens[z.pen]))
  if(!parts.length)continue
  const glyph=parts.find(z=>z.type47)||parts.findLast(z=>z.fill)
  const item=noteFromCad47({...n,parts},map,rgb46(cad.pens[glyph?.pen??n.pen]),cad.k/cad.u)
  if(item?.note){if(ref)push(wrapNote47(item.note),ref);else notes.push(item.note);stats.notes++}
  else if(item?.dim){if(ref)push(wrapDim47(sketchView003(),item.dim),ref);else dims.push(item.dim);stats.dims++}
  else{
   fallback++
   for(const z of parts){
    const p=cad.pens[z.pen],pen=basePen(p,rgb46(p),p[2]>0?p[2]/100:.2)
    if(z.fill)push({...pen,k:'fill',v:map(z.paths[0]),holes:z.paths.slice(1).map(map),c:null,fill:pen.c,closed:true},ref)
    else for(const v of z.paths)push(path47(map(v),'',pen),ref)
   }
  }
 }
 for(const d of doc.sheet31||[])if(!d.lost){
  const item=sheetDim47(data31(t,d),d.st)
  if(item){dims.push(item);stats.dims++}else throw Error(say47('Не удалось перенести размер','Could not detach a dimension'))
 }
 for(const d of doc.dims||[])if(!d.lost){
  if(!d.a||!d.b||!d.q){fallback++;continue}
  const item=sheetDim47({...d,a:map(d.a),b:map(d.b),q:map(d.q)},style19(doc))
  if(item){dims.push(item);stats.dims++}
 }
 for(const group of groups)if(group.rows.length){
  const def=dynamicDef47(group,defs,scale,x,y)
  defs.push(def)
  const layer=layers.find(l=>l.id===group.rows.find(o=>o.layer47)?.layer47)||current47()
  paths.push(...placeRows47(def,def.origin47,[1,0,0,1],layer))
  if(def.dynamic47)stats.dynamic++;else stats.blocks++
 }
 if(!paths.length&&!notes.length&&!dims.length)throw Error(say47('Нет видимой геометрии','No visible geometry'))
 return {stats,fallback,layers,paths,notes,dims,defs}
}
function splitDialog47(){
 const t=B.v[J]
 if(!t||empty420(t)||off33||t.pin34)return hint30(say47('Выберите незакреплённый вид на листе','Select an unlocked view on the sheet'))
 const {dlg,info,ok,row}=modal47(say47('Разбить вид','Explode view'))
 const sourceBook=B
 info(doc31(t).name)
 const status=info(say47('Подготовка объектов…','Preparing objects…'))
 ok.disabled=true;ok.textContent=say47('Разбить','Explode')
 dlg.id='detach47';dlg.showModal()
 setTimeout(()=>{
  if(!dlg.open||B!==sourceBook)return
  try{
   const plan=prepareView47(t)
   status.remove()
   const names={lines:['Отрезки','Lines'],poly:['Полилинии','Polylines'],curves:['Окружности и дуги','Circles and arcs'],hatches:['Штриховки','Hatches'],solids:['Сплошные заливки','Solid fills'],notes:['Текст и выноски','Text and leaders'],dims:['Размеры','Dimensions'],blocks:['Обычные блоки','Blocks'],dynamic:['Динамические блоки','Dynamic blocks']}
   for(const [key,n] of Object.entries(plan.stats))if(n)row(say47(...names[key]),n)
   if(plan.fallback)row(say47('Сохранено контурами','Preserved as outlines'),plan.fallback)
   if(plan.stats.dynamic){
    info(say47('Выберите блок для работы с ручками. Двойной щелчок открывает параметры.','Select a block to use grips. Double-click to edit its properties.'))
    const n=plan.defs.filter(d=>d.dynamic47?.unknown&&!B.blocks47?.includes(d)).length
    if(n)row(say47('Блоки с неподдерживаемыми действиями','Blocks with unsupported actions'),n)
   }
   info(say47('Связь с моделью будет снята. Останется видимая проекция. Отмена действия — Ctrl+Z.','This detaches the visible projection from the model. Press Ctrl+Z to undo.'))
   ok.disabled=false
   dlg.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(B!==sourceBook||B.v[J]!==t||t.pin34)return dlg.close()
    const original=B.v.indexOf(t)
    const keep=(B.notes30||[]).filter(n=>n.i===original||tips44(n).some(tip=>tip.i===original)).map(freezeNote47)
    if(active)mode(false)
    B.notes30=(B.notes30||[]).filter(n=>n.i!==original&&!tips44(n).some(tip=>tip.i===original))
    choose34([t]);delete420(true)
    share47(plan.layers,plan.defs,current47().id)
    B.notes30=[...(B.notes30||[]),...keep,...plan.notes]
    B.paperDims003=[...(B.paperDims003||[]),...plan.dims]
    replaceSketch003([...(B.draw47||[]),...plan.paths])
    touch29();draw29();choose34([]);dlg.close()
    hint30(say47('Вид разбит · Ctrl+Z вернёт исходный вид','View exploded · Ctrl+Z restores the original'))
   }
  }catch(err){status.textContent=err.message;console.error(err)}
 },35)
}

// Dynamic insert definitions use the evaluated anonymous block as their rest
// position. Rebuild from it each time so repeated changes do not accumulate drift.
function dynamicDef47({graph,rows},defs,scale,x,y){
 const [a,b,c,d,tx,ty]=graph.matrix
 const origin47=[x+tx*scale,y+ty*scale],matrix=[a*scale,b*scale,c*scale,d*scale]
 const {members,notes,fills,pieces48,clips48,pool48,...meta}=graph
 if(clips48){
  const local=v=>v.map((n,i)=>n*scale+(i%2?y:x)-origin47[i%2])
  meta.clips48=clips48.map(c=>({...c,v:local(c.v)}))
  meta.pool48=pool48.map(r=>r.map(local))
 }
 const items=rows.map(o=>{
  const item=mapped(o,p=>sub(p,origin47))
  item.override47=7
  delete item.layer47
  return item
 })
 const def={name:unique47(graph.name,defs),id:id47(),origin47,items}
 if(!graph.static47)def.dynamic47={...meta,matrix}
 return def
}
window.cadRuns47=({runs47})=>{
 const stream=unpackCad47(runs47),out=[]
 for(let i=0;i<stream.length;){
  const n=stream[i++]
  if(!Number.isInteger(n)||n<0||n>4096||i+(n?6:2)>stream.length||out.length+2*n>16000000)throw Error('CAD curve')
  let x=stream[i++],y=stream[i++]
  if(!n){out.push(x,y);continue}
  let u=stream[i++],v=stream[i++]
  const c=stream[i++],b=stream[i++]
  for(let j=0;j<n;j++){
   out.push(x,y);x+=u;y+=v
   const a=c*u-b*v;v=b*u+c*v;u=a
  }
 }
 return out
}
function unpackCad47(s){
 if(s?.runs47)return window.cadRuns47(s)
 if(Array.isArray(s))return s
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 return [...new Float64Array(bytes.buffer)]
}
function variants47(def,visible){
 const {extra,pens,matrix}=def.dynamic47
 const map=v=>{const out=[];for(let i=0;i<v.length;i+=2)out.push(...basis47(matrix,at(v,i)));return out}
 const rows=def.items.filter(o=>visible(o.entity47))
 for(const alt of extra){
  const entity47=alt.i
  if(!visible(entity47))continue
  for(const [idx,kind,payload,,patterns,xf,full] of alt.paths){
   const p=pens[idx],pen={entity47,c:rgb46(p),w:p[2]>0?p[2]/100:.25,override47:7,stroke004:p[4]?.length?'dash':'solid'}
   if(kind==='PAT'){
    // Keep an editable hatch even for a previously hidden visibility state.
    const [a,b,c,d,x,y]=xf
    const toLocal=([u,v])=>basis47(matrix,[x+a*u+c*v,y+b*u+d*v])
    const rings=(full||payload).map(data=>{
     const src=unpackCad47(data),v=[]
     for(let j=0;j<src.length;j+=2)v.push(...toLocal(at(src,j)))
     return v
    })
    const pattern=patterns.map(([angle,u,v,pitch,shift,dashes])=>{
     const C=Math.cos(angle),S=Math.sin(angle),p=toLocal([u,v])
     const axis=sub(toLocal([u+C,v+S]),p),len=norm(axis)
     const delta=sub(toLocal([u+C*shift-S*pitch,v+S*shift+C*pitch]),p)
     return [-Math.atan2(axis[1],axis[0])*180/Math.PI,p[0],-p[1],dot(axis,delta)/len,-cross(axis,delta)/len,...dashes.map(n=>n*len)]
    })
    if(rings.length)rows.push({...pen,k:'fill',v:rings[0],holes:rings.slice(1),fill:pen.c,c:null,closed:true,
     hatch10:{name:'CAD',angle:0,scale:1,rows:pattern,color:pen.c,w:pen.w}})
   }else if(kind==='FILL'){
    const rings=payload.map(v=>map(unpackCad47(v)))
    if(rings.length)rows.push({...pen,k:'fill',v:rings[0],holes:rings.slice(1),fill:pen.c,c:null,closed:true})
   }else if(kind!=='WIPEOUT'){
    const v=map(unpackCad47(payload))
    if(patterns&&kind.endsWith('POLYLINE'))pen.knots47=patterns
    if(v.length>=4)rows.push(path47(v,kind,pen))
   }
  }
  for(const [kind,text,parts,idx,dim47] of alt.notes){
   const n={kind,text,dim47,parts:parts.filter(z=>z[1]!=='PAT').map(([pen,k,p,,meta,label,font,italic,slant])=>{
    const fill=k==='FILL'||k==='GLYPH'
    return {pen,fill,paths:(fill?p:[p]).map(unpackCad47),tip47:meta==='tip',type47:k==='GLYPH'&&Array.isArray(meta)?{box:meta,text:label,font,italic,slant}:null}
   })}
   const obj=noteFromCad47(n,map,rgb46(pens[idx]),1)
   if(obj)rows.push({...obj.note?wrapNote47(obj.note):wrapDim47(sketchView003(),obj.dim),entity47})
  }
 }
 return rows
}
// A stretch references CAD vertices, not the sampled points on each arc.
// Map an entire bulge using the old and new chord so the head stays circular.
function stretchCurve47(o,pts,fn){
 const v=o.v.slice(),m=v.length,selected=new Set(pts)
 const knots=o.knots47
 for(let k=1;k<knots.length;k++){
  const i=knots[k-1]*2,j=knots[k]*2
  if(j>m||j<=i||j===m&&!o.closed)throw Error('CAD polyline')
  const a=at(o.v,i),b=at(o.v,j%m)
  const p=selected.has(k-1)?fn(a):a,q=selected.has(j===m?0:k)?fn(b):b
  const old=sub(b,a),next=sub(q,p),d=dot(old,old)
  const c=d?dot(old,next)/d:1,s=d?cross(old,next)/d:0
  for(let n=i;n<j;n+=2){
   const x=o.v[n]-a[0],y=o.v[n+1]-a[1]
   v[n]=p[0]+x*c-y*s;v[n+1]=p[1]+x*s+y*c
  }
  if(j<m){v[j]=q[0];v[j+1]=q[1]}
 }
 return {...o,v}
}
function restorePaths48(rows,graph){
 const seen=new Set(),out=[]
 for(const o of rows){
  if(o.piece48==null){out.push(o);continue}
  if(seen.has(o.piece48))continue
  seen.add(o.piece48)
  const src=graph.clips48[o.piece48]
  const open=path47(src.v,o.k==='edge'?'LINE':'LWPOLYLINE',{...o,knots47:src.knots})
  out.push(open)
 }
 return out
}
function maskPaths48(rows,graph){
 const out=[]
 for(const o of rows){
  if(o.piece48==null){out.push(o);continue}
  const src=graph.clips48[o.piece48]
  let parts=[o.closed?o.v.concat(o.v.slice(0,2)):o.v]
  for(const id of src.masks)parts=parts.flatMap(p=>cutCad47(p,graph.pool48[id]))
  for(const v of parts)if(v.length>=4)out.push(path47(v,o.k==='edge'?'LINE':'LWPOLYLINE',{...o,knots47:undefined}))
 }
 return out
}
// EndXDelta and BaseXDelta refer to different grips, even on one parameter.
function ends48(c,values,actions){
 const delta=values[c.id]-c.value
 const base=c.centered48?-delta/2:values['base_'+c.id]??
  (actions.some(a=>a.param===c.id&&a.fromBase48)&&!actions.some(a=>a.param===c.id&&!a.fromBase48)?-delta:0)
 return [base,base+delta]
}
function displacement48(c,values,actions,action){
 const [u,w]=c.kind==='point'?values[c.id].split(',').map(Number):
  mul(div(sub(c.q,c.p)),ends48(c,values,actions)[action.fromBase48?0:1])
 const r=action.angle||0
 return mul([u*Math.cos(r)-w*Math.sin(r),w*Math.cos(r)+u*Math.sin(r)],action.factor??1)
}
function limit48(c,value){
 const [flags,lo,hi,step]=c.limits48||[]
 const min=(flags&1)&&lo>0?lo:.001,max=(flags&2)&&hi>=min?hi:1e8
 if(flags&4&&step>0){
  const origin=flags&1?lo:0
  value=+(origin+step*Math.round((value-origin)/step)).toFixed(9)
 }
 return Math.min(max,Math.max(min,value))
}
// Rebuild each associative hatch from its own DWG boundary after all actions.
// A bound polyline supplies its bulges too. Several LINEs share end vertices.
function boundaries48(rows,before,links){
 if(!links||!Object.keys(links).length)return rows
 const refs=new Map()
 before.forEach((o,i)=>{
  if(o.k==='edge'||o.k==='poly')refs.set(o.entity47,i)
 })
 return rows.map((o,i)=>{
  const ids=links[o.entity47]
  if(!ids?.length||o.k!=='fill')return o
  const indices=ids.map(id=>refs.get(id)).filter(n=>n!=null)
  if(!indices.length)return o
  if(ids.length===1&&rows[indices[0]].closed){
   const v=rows[indices[0]].v
   if(v.length>=6)return {...o,v:v.slice()}
  }
  const key=(x,y)=>Math.round(x*1e6)+','+Math.round(y*1e6),vertices=new Map()
  for(const idx of indices){
   const from=before[idx].v,to=rows[idx].v
   for(let j=0;j<from.length;j+=2)vertices.set(key(from[j],from[j+1]),at(to,j))
  }
  const remap=(v,fallback)=>{
   const next=fallback.slice()
   for(let j=0;j<v.length;j+=2){
    const q=vertices.get(key(v[j],v[j+1]))
    if(q){next[j]=q[0];next[j+1]=q[1]}
   }
   return next
  }
  return {...o,v:remap(before[i].v,o.v),holes:o.holes?.map((v,j)=>remap(before[i].holes[j],v))}
 })
}
function evaluate47(def,values){
 const {controls,actions,matrix}=def.dynamic47
 const params=new Map(controls.map(c=>[c.id,c]))
 const hidden=new Set()
 for(const c of controls)if(c.kind==='state'){
  const state=c.states.find(s=>s.name===values[c.id])
  if(!state)throw Error(say47('Нет такого варианта','Unknown state'))
  const keep=new Set(state.ids)
  for(const s of c.states)for(const i of s.ids)if(!keep.has(i))hidden.add(i)
 }
 const alternative=controls.some(c=>c.kind==='state'&&values[c.id]!==c.value)
 let rows=alternative?variants47(def,i=>!hidden.has(i)):def.items.slice()
 const graph=def.dynamic47
 if(graph.clips48)rows=restorePaths48(rows,graph)
 const nested=new Set(def.dynamic47.inserts47)
 if(!def.dynamic47.inserts47){
  // Compatibility with projects saved before INSERT ids were exported.
  const seen=new Set()
  for(const o of rows){
   if(seen.has(o.entity47))nested.add(o.entity47)
   seen.add(o.entity47)
  }
 }
 const local=p=>basis47(matrix,p),before=rows
 // Apply distances in the source coordinate system before rotating or flipping.
 const ordered=actions.slice().sort((a,b)=>Number(['flip','angle'].includes(a.kind))-Number(['flip','angle'].includes(b.kind)))
 for(const action of ordered){
  const c=params.get(action.param)
  if(!c||values[c.id]===c.value&&!values["base_"+c.id])continue
  const v=values[c.id],ids=new Set(action.targets)
  const bindings=new Map((action.binds||[]).map(b=>[b.i,b.points]))
  let fn
  if(action.kind==='flip'){
   const a=local(c.p),u=div(sub(local(c.q),a))
   fn=p=>sub(add(a,mul(u,2*dot(u,sub(p,a)))),sub(p,a))
  }else if(action.kind==='angle'){
   const [a,b,x,y]=matrix,r=(v-c.value)*Math.PI/180*Math.sign(a*y-b*x),center=local(action.center||c.p)
   fn=p=>{const [u,w]=sub(p,center);return add(center,[u*Math.cos(r)-w*Math.sin(r),u*Math.sin(r)+w*Math.cos(r)])}
  }else{
   const offset=local(displacement48(c,values,actions,action))
   if(!offset[0]&&!offset[1])continue
   fn=p=>add(p,offset)
  }
  rows=rows.map(o=>{
   if(!ids.has(o.entity47)&&!bindings.has(o.entity47))return o
   const pts=bindings.get(o.entity47)
   if(action.kind==='flip'&&o.anno47?.note&&!o.anno47.note.k){
    // Reflect the location, keep the attribute readable (MIRRTEXT off).
    const mid=mul(add(at(o.v,0),at(o.v,4)),.5),delta=sub(fn(mid),mid)
    return mapped(o,p=>add(p,delta))
   }
   if(nested.has(o.entity47))return mapped(o,fn)
   if(action.kind==='stretch'&&o.k==='fill'&&graph.boundaries48?.[o.entity47]?.length)return o
   // CAD linear dimensions bind extension origins 0/1 independently.
   // Keep the extension line offset, and measure between the new origins.
   if(action.kind==='stretch'&&o.anno47?.dim?.refs.length===2&&o.anno47.dim.axis<=2&&pts?.length){
    const dim=structuredClone(o.anno47.dim),base=at(o.v,0)
    if(dim.marker47){
     // Points 0/1 change the measurement. Only point 4 moves the text.
     // A profile may bind 4 separately with a half-distance multiplier.
     const step=sub(fn([0,0]),[0,0])
     const factor=(Number(pts.includes(0))+Number(pts.includes(1)))/2
     const shift=Number(pts.includes(4))
     dim.off=add(dim.off,mul(step,shift-factor))
     for(const [i,r] of dim.refs.entries())r.fixed49=add(r.fixed49,mul(step,Number(pts.includes(i))-shift))
     const v=o.v.map((x,i)=>x+step[i%2]*shift)
     return {...o,v,anno47:{dim}}
    }
    const ends=dim.refs.map((r,i)=>{
     const p=add(base,r.fixed49)
     return pts.includes(i)?fn(p):p
    })
    dim.refs.forEach((r,i)=>r.fixed49=sub(ends[i],ends[0]))
    const v=o.v.slice()
    v.splice(0,2,...ends[0]);v.splice(-2,2,...ends[1])
    return {...o,v,anno47:{dim}}
   }
   if(!pts?.length||o.ctr||o.anno47||pts.length>=o.v.length/2)return mapped(o,fn)
   if(o.knots47)return stretchCurve47(o,pts,fn)
   const v=o.v.slice()
   for(const i of pts)if(i>=0&&i*2+1<v.length){
    const q=fn(at(o.v,i*2))
    v[2*i]=q[0];v[2*i+1]=q[1]
   }
   return {...o,v}
  })
 }
 if(rows!==before)rows=boundaries48(rows,before,graph.boundaries48)
 if(graph.clips48)rows=maskPaths48(rows,graph)
 if(!rows.length||rows.some(o=>o.v.length<4||!o.v.every(Number.isFinite)))throw Error(say47('Нет геометрии для выбранного варианта','No geometry for this state'))
 return rows
}
// Dialog and on-sheet handles share one evaluation and one undo transaction.
function dynamicEdit47(o){
 const group=(B.draw47||[]).filter(a=>a.instance47===o.instance47)
 const first=group.find(a=>!a.index47),def=definitions47().find(d=>d.id===o.def47)
 if(!first||!def?.dynamic47||group.some(a=>!editableLayer47(B,a)))return
 const book=B,matrix=first.matrix47
 const position=sub(at(first.v,0),basis47(matrix,first.originOffset47||def.items[0].v))
 const params={...first.params47,...Object.fromEntries(def.dynamic47.controls.map(c=>[c.id,first.params47?.[c.id]??c.value]))}
 function build(values){
  const items=evaluate47(def,values)
  const next=placeRows47({...def,items},position,matrix,layerOf47(B,o.layer47),o.instance47)
  next[0].params47=values;next[0].originOffset47=items[0].v.slice(0,2)
  return next
 }
 function apply(next){
  if(B!==book||!B.draw47.includes(first)||group.some(a=>!editableLayer47(B,a)))return
  const byEntity=new Map()
  for(const a of next){
   if(!byEntity.has(a.entity47))byEntity.set(a.entity47,[])
   byEntity.get(a.entity47).push(a)
  }
  const replacements=new Map(group.map(a=>[a,byEntity.get(a.entity47)?.shift()])),rows=[]
  for(const a of data())if(a===first)rows.push(...next);else if(!replacements.has(a))rows.push(a)
  closeCatalog47();commit(rows,next,replacements)
  if(!active)choose34(next)
  labels30()
 }
 return {book,def,first,group,position,matrix,params,build,apply}
}
// Lookup rows may mix a visibility name and numeric parameters. Preserve
// the exact allowed value (including the DWG floating point representation).
function presets48(columns,controls){
 const result=[],output=columns.find(c=>c.output)
 if(!output)return result
 const inputs=columns.filter(c=>!c.output)
 if(!inputs.length)return result
 for(const [i,name] of output.rows.entries()){
  const values={}
  for(const col of inputs){
   const c=controls.find(t=>t.id===col.id),raw=col.rows[i]
   if(!c||raw==null)break
   if(c.kind==='state'){
    if(!c.states.some(s=>s.name===raw))break
    values[c.id]=raw
   }else if(c.kind==='length'||c.kind==='angle'){
    const n=Number(String(raw).replace(',','.'))
    if(!Number.isFinite(n)||c.kind==='length'&&n<=0)break
    const option=c.options?.find(t=>Math.abs(t-n)<1e-6)
    if(c.options?.length&&option==null)break
    values[c.id]=Math.abs(c.value-n)<1e-6?c.value:option??n
   }else break
  }
  if(Object.keys(values).length===inputs.length)result.push({name,values})
 }
 return result
}
function matches48(values,params){
 return Object.entries(values).every(([k,n])=>typeof n==='number'?Math.abs(n-params[k])<1e-6:n===params[k])
}
function dynamicDialog47(o){
 const edit=dynamicEdit47(o)
 if(!edit)return
 const {def,first}=edit
 const {controls,lookup,actions,unknown}=def.dynamic47
 const {dlg,row,info,ok,main}=modal47(def.name)
 dlg.id='parameters47'
 const fields=new Map()
 for(const c of controls){
  const field=document.createElement(c.kind==='state'||c.options?.length?'select':'input')
  if(c.kind==='state')for(const s of c.states)field.add(new Option(s.name,s.name))
  else if(c.options?.length){
   const choices=c.options.slice()
   if(!choices.some(v=>Math.abs(v-c.value)<1e-7))choices.unshift(c.value)
   for(const v of choices)field.add(new Option(fmt47(v),Math.abs(v-c.value)<1e-7?c.value:v))
  }
  else if(c.kind==='flip')field.type='checkbox'
  else if(c.kind!=='point'){field.type='number';field.step='any';if(c.kind==='length')field.min=.00001}
  const value=first.params47?.[c.id]??c.value
  if(c.kind==='flip')field.checked=value
  else field.value=value
  field.dataset.parameter=c.id
  fields.set(c.id,field)
  row((c.label||c.kind)+(c.kind==='point'?' ΔX, ΔY':c.kind==='angle'?' °':''),field)
  if(c.kind!=='state'&&!actions.some(a=>a.param===c.id))field.disabled=true
 }
 const syncs=[]
 for(const columns of lookup){
  const presets=presets48(columns,controls)
  if(!presets.length)continue
  const sel=document.createElement('select')
  sel.add(new Option(say47('Вручную','Custom'),'-1'))
  presets.forEach((v,i)=>sel.add(new Option(v.name,i)))
  const sync=()=>{
   const params=Object.fromEntries([...fields].map(([k,f])=>[k,f.value]))
   sel.value=presets.findIndex(v=>matches48(v.values,params))
  }
  sync();syncs.push(sync)
  sel.onchange=()=>{
   const row=presets[+sel.value]
   if(!row)return
   for(const [key,value] of Object.entries(row.values))fields.get(+key).value=value
   syncs.forEach(fn=>fn())
   update()
  }
  for(const key of Object.keys(presets[0].values))fields.get(+key).addEventListener('input',sync)
  row(say47('Типоразмер','Preset'),sel)
 }
 const err=info('')
 if(unknown)info(say47('Некоторые действия исходного блока недоступны','Some source actions are unsupported'))
 function update(){
  try{
   const params={...edit.params}
   for(const c of controls){
    const input=fields.get(c.id)
    const v=input.type==='checkbox'?input.checked:c.kind==='state'||c.kind==='point'?input.value:+input.value
    if(!input.value||typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>1e8||c.kind==='length'&&v<=0)||c.kind==='point'&&!/^[+-]?[\d.]+\s*,\s*[+-]?[\d.]+$/.test(v))throw Error(say47('Проверьте параметры','Check parameter values'))
    if(c.kind==='length'&&c.limits48&&Math.abs(v-c.value)>1e-6&&Math.abs(limit48(c,v)-v)>1e-6)
     throw Error(say47('Ближайшее допустимое значение','Nearest allowed value')+' · '+fmt47(limit48(c,v)))
    params[c.id]=v
   }
   const next=edit.build(params)
   err.textContent=say47('Только выбранное вхождение · элементов ','Selected instance only · items ')+next.length
   ok.disabled=false;preview(next)
   return next
  }catch(e){err.textContent=e.message;ok.disabled=true}
 }
 main.addEventListener('input',update);main.addEventListener('change',update)
 dlg.addEventListener('close',()=>preview())
 dlg.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const next=update()
  if(!next)return
  dlg.close();edit.apply(next)
 }
 dlg.showModal();update()
}
