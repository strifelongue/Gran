// SPDX-License-Identifier: GPL-3.0-only
// Generate real CAD projections before asking the planner. A candidate ID
// binds one camera, its visible owners and a detail in that projection.
async function cameras93(t,base,paint,en,progress){
 const m=doc31(t).model,src=await sectionSourceFor10(t)
 if(!src?.mesh)return base
 const params=src.params||{},yaw=params.yaw||0
 const names=src.names004||m.sectionSource10?.partsE?.names
 if(!names?.length)return base
 const hints=src.hints82||[],original=doc31(t)
 const views=[base.map(n=>({...n,camera:'A',yaw,alt:params.alt}))]
 const wrap=a=>((a+540)%360)-180
 // Avoid grazing an orthogonal facade. Preserve a clear oblique
 // angle on each side so a rail cannot hide an entire line of fittings.
 const oblique=a=>{
  const delta=a-Math.round(a/90)*90
  return wrap(Math.abs(delta)<26?a-delta+(delta<0?-26:26):a)
 }
 const dir=yaw<0?1:-1
 const options=[[oblique(yaw+dir*56),32],[oblique(-yaw),-13]]
 if([yaw,options[0][0]].some(a=>Math.abs(wrap(options[1][0]-a))<30))options[1][0]=oblique(yaw-dir*76)
 const mesh=src.mesh
 const triangles=(mesh.blocks410||[mesh]).reduce((sum,b)=>sum+b.length/9,0)
 if(triangles<300000&&m.lines.length<90000){
  const axes=[-145,-35,35,145]
  const clearance=a=>Math.min(...[yaw,...options.map(o=>o[0])].map(b=>Math.abs(wrap(a-b))))
  options.push([axes.sort((a,b)=>clearance(b)-clearance(a))[0],23])
 }
 for(const [k,[az,alt]] of options.entries()){
  progress(k+2,null,options.length+1)
  await wait49()
  try{
   const {model,child}=await projectSection10({...src,names004:names},[],null,{...params,yaw:az,alt},false)
   const d=drawing004(original.name,model)
   d.opts={...original.opts,colors:original.opts.colors.slice(),grid:false,dots:false,plane:0}
   const view={...item29(),d}
   sectionNotes10(view,child,t,m,src,[])
   if(!view.catalog004?.length)continue
   if(model.stlUnit003&&!model.mm)model.mm={px:model.stlUnit003/(src.mmPerUnit003||1),N:[],V:[],rows:[],a:0,b:0,s:1,unitOnly003:true}
   model.format003=m.format003
   for(const z of view.catalog004)if(hints[z.id004])z.hint82=hints[z.id004]
   const pool=junctions70(model,view.catalog004,original.name,en)
   if(!pool.length)continue
   delete view.manual004
   const camera='BCD'[k],projection={view,child,paint}
   views.push(pool.map(n=>({...n,camera,yaw:az,alt,projection})))
  }catch(e){progress(0,e.message)}
 }
 return views.flatMap(v=>v.slice(0,5)).map((n,i)=>({...n,id:'J'+(i+1)}))
}
function select93(pool,requests,limit){
 if(!pool.some(p=>p.projection))return pickNodes70(pool,requests,limit)
 const wanted=pickNodes70(pool,requests,limit)
 // Preserve the model's first pick for each camera, even if it is later
 // in reading order. Only replace repeats with a genuinely unused angle.
 const reserved=new Set(wanted.map(p=>p.camera))
 const selected=[],seen=new Set()
 for(const n of wanted){
  let match=n
  if(seen.has(n.camera)){
   const existing=new Set(selected.flatMap(p=>p.names))
   const rank=p=>Math.sqrt(p.score)*(1+p.names.filter(k=>!existing.has(k)).length)**2*
    (1+2*p.names.filter(k=>n.names.includes(k)).length/Math.max(1,p.names.length))
   const fresh=pool.filter(p=>!seen.has(p.camera)&&!reserved.has(p.camera)&&p.names.length>=2)
   const alt=fresh.sort((a,b)=>rank(b)-rank(a))[0]
   if(alt)match=pickNodes70([alt],[],1)[0]
  }
  if(!selected.some(p=>p.id===match.id)){
   if(selected.some(p=>p.label===match.label)){
    const names=new Set(selected.flatMap(p=>p.names))
    const fresh=match.names.find(s=>!names.has(s)&&!s.endsWith('*'))
    match={...match,label:fresh?shortTitle70(fresh):match.label+' · '+match.location}
   }
   selected.push(match);seen.add(match.camera)
  }
 }
 return selected
}
function activateCamera93(t,node){
 const {view,child,paint}=node.projection,d=view.d
 const copy={...d,opts:{...d.opts,colors:d.opts.colors.slice()},tones:[],seams:[],guides:[],marks:[]}
 const i=B.v.indexOf(t)
 const catalog=view.catalog004.map(z=>({...z}))
 const items=window.presentationItems82(catalog,P.name)
 const enabled=!!t.style004&&!t.noLabels11
 B.notes30=(B.notes30||[]).filter(n=>n.i!==i)
 const mm=copy.model.mm?.owner004?copy.model.mm:copy.model.pickE
 if(mm?.rows)t.outline003=outline93(mm,copy.model)
 else delete t.outline003
 delete t.manual004;delete t.bodyNotes003
 t.catalog004=catalog
 if(enabled)t.bodyNotes003={items:simpleLabels005(items,catalog.map(o=>o.text),7),k:1,f:2,h:3,c:'#193c59'}
 src29.set(t,child)
 if(B.i===i){init29(copy.model,copy.name,copy);source=child}
 else t.d=copy
 if(!copy.tones.length)copy.tones=autoColors(t.d?faces413(copy):regions,copy.model)
 maps44.delete(t)
 if(paint)colorAlbum70(t)
}


function nodeTitle93(title){
 return String(title||'').replace(/\s+/g,' ').trim()
  .replace(/^(?:(?:узел|detail)\s*№?\s*\d+\s*[·:–—.,-]?\s*)+/iu,'')
  .slice(0,48)
}

// A title is copied into every title block. Do not assign a new product
// identity from a visual guess. Retain the source name if it is unsupported.
function albumTitle93(title,file,parts,task,en){
 const base=file.replace(/\.[^.]+$/,'').trim()
 const terms=s=>s.toLowerCase().replace(/ё/g,'е').match(/[\p{L}\d]+/gu)||[]
 const known=new Set(terms([base,...parts,task,'узлы узел соединения соединений сборка монтаж схема общая общий вид и в на с для по из к assembly connections joints details views overview and with of the'].join(' ')))
 if(terms(title).length&&terms(title).every(word=>known.has(word)))return title
 const name=base.replace(/^./u,c=>c.toUpperCase())
 const suffix=en?' · Connection details':' · Узлы соединений'
 return name.length+suffix.length<=80?name+suffix:name.slice(0,80)
}
