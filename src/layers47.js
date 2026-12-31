// SPDX-License-Identifier: GPL-3.0-only
// Definitions store local geometry. Placed objects keep their editable paths so
// old projects, snaps, dimensions and print renderers share a single geometry.
const layerPanel47=document.createElement('section')
layerPanel47.id='organize47'
layerPanel47.hidden=true
menu47.insertAdjacentHTML('beforeend','<div id="catalog47"><button id="manage47">Слои</button><select id="draftLayer47" aria-label="Слой"></select><button id="blocks47">Блоки</button></div>')
menu47.append(layerPanel47)
let catalogTab47='',placement47=null,styleMask47=0,layerBook47=null
const id47=()=>crypto.randomUUID()
const definitions47=()=>B.blocks47||[]
const current47=()=>layerOf47(B,B.current47||'0')
function styled47(o,l,mask=0){
 const a={...o,layer47:l.id,override47:mask}
 if(!(mask&1)){
  if(o.c)a.c=l.c
  else if(o.fill)a.fill=l.c
 }
 if(!(mask&2))a.w=l.w
 if(!(mask&4))a.stroke004=l.type||(o.k==='axis'?'axis':'solid')
 return a
}
function defaultPen47(){
 const l=current47()
 styleMask47=0
 $('color47').value=l.c;$('weight47').value=l.w;$('stroke004').value=l.type||''
}
function toggleCatalog47(tab){
 if(tab===catalogTab47&&!layerPanel47.hidden)return closeCatalog47()
 if(placement47){placement47=null;preview()}
 catalogTab47=tab;layerPanel47.hidden=false
 renderCatalog47()
}
function closeCatalog47(){
 layerPanel47.hidden=true;catalogTab47=''
 for(const id of ['manage47','blocks47'])$(id).setAttribute('aria-expanded','false')
}
$('manage47').onclick=()=>toggleCatalog47('layers')
$('blocks47').onclick=()=>toggleCatalog47('blocks')
const available47=l=>!l.hidden&&!l.locked
function syncLayers47(){
 if(!active)return
 const l=current47(),select=$('draftLayer47')
 if(layerBook47!==B){layerBook47=B;defaultPen47()}
 const ids=new Set(chosen.map(o=>o.layer47||'0'))
 const selected=ids.size>1?'':ids.size?[...ids][0]:l.id
 const key=JSON.stringify([selected,l.id,layers47(B),!!chosen.length,en47()])
 if(select.dataset.key!==key){
  select.replaceChildren()
  if(!selected)select.add(new Option(say47('Разные слои','Mixed layers'),''))
  for(const a of layers47(B)){
   const option=new Option((a.id===l.id?'✓ ':'')+a.name+(a.locked?' 🔒':a.hidden?' ○':''),a.id)
   option.disabled=!available47(a)
   select.add(option)
  }
  select.value=selected
  select.title=chosen.length?say47('Перенести выделение на слой','Move selection to layer'):say47('Текущий слой','Current layer')
  select.style.setProperty('--swatch',selected?layerOf47(B,selected).c:'#8494a2')
  select.dataset.key=key
 }
 if(!layerPanel47.hidden)renderCatalog47()
}
function saveLayers47(layers,current=B.current47,refresh=null,attribute=0){
 const l=layers.find(l=>l.id===current&&available47(l))||layers.find(available47)
 if(!l)throw Error(say47('Оставьте один видимый незаблокированный слой','Keep one visible unlocked layer'))
 share47(layers,null,l.id)
 if(refresh){
  const keep=new Set(chosen)
  for(const book of books47())book.draw47=(book.draw47||[]).map(o=>{
   if((o.layer47||'0')!==refresh.id)return o
   // A color change must not override a legacy path's explicit weight or pattern.
   const next=styled47(o,refresh,o.override47||0)
   if(attribute!==1){next.c=o.c;next.fill=o.fill}
   if(attribute!==2)next.w=o.w
   if(attribute!==4)next.stroke004=o.stroke004
   if(keep.delete(o))keep.add(next)
   return next
  })
  chosen=Array.from(keep)
 }
 chosen=chosen.filter(o=>editableLayer47(B,o))
 clear();defaultPen47();touch29();redraw();info47()
}
function patchLayer47(l,changes){
 const next={...l,...changes}
 const bit='c' in changes?1:'w' in changes?2:'type' in changes?4:0
 saveLayers47(layers47(B).map(a=>a.id===l.id?next:a),B.current47,bit?next:null,bit)
}
function assign47(l){
 if(!available47(l))return
 const changes=new Map(chosen.map(o=>[o,styled47(o,l)]))
 if(changes.size)commit(data().map(o=>changes.get(o)||o),[...changes.values()],changes)
 else saveLayers47(layers47(B),l.id)
}
$('draftLayer47').onchange=e=>{assign47(layerOf47(B,e.target.value));e.target.blur()}
function cleanName47(text,items,except){
 const name=text.trim()
 if(!name||name.length>60||/[\x00-\x1f<>/\\":;?*|=,\x60]/.test(name))throw Error(say47('Проверьте имя · до 60 символов','Check name · up to 60 characters'))
 if(items.some(x=>x.id!==except&&x.name.toLowerCase()===name.toLowerCase()))throw Error(say47('Имя уже занято','Name already in use'))
 return name
}
function unique47(base,items){
 let n=1,name=base
 const names=new Set(items.map(x=>x.name.toLowerCase()))
 while(names.has(name.toLowerCase()))name=base.slice(0,53)+' '+(++n)
 return name
}
function renderCatalog47(){
 const panel=layerPanel47,blocks=catalogTab47==='blocks',scroll=panel.scrollTop
 if(panel.hidden)return
 panel.replaceChildren()
 $('manage47').setAttribute('aria-expanded',String(!blocks))
 $('blocks47').setAttribute('aria-expanded',String(blocks))
 function el(tag,box,text,cls){
  const x=document.createElement(tag)
  if(text!=null)x.textContent=text
  if(cls)x.className=cls
  box.append(x);return x
 }
 const row=(parent,cls='')=>el('div',parent,null,'line47 '+cls)
 const safe=fn=>()=>{try{fn()}catch(err){warning.textContent=err.message}}
 function button(parent,name,fn,tip='',cls=''){
  const b=el('button',parent,name,cls)
  b.type='button';b.onclick=safe(fn);b.title=tip||name;b.setAttribute('aria-label',b.title)
  return b
 }
 function field(parent,value,title,type='text'){
  const x=el('input',parent)
  x.type=type;x.value=value;x.title=title;x.setAttribute('aria-label',title)
  x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();x.blur()}}
  return x
 }
 const head=row(panel,'heading47')
 el('strong',head,blocks?say47('Блоки проекта','Project blocks'):say47('Слои проекта','Project layers'))
 button(head,'×',closeCatalog47,'Закрыть')
 const warning=el('div',panel,'','warning47')
 const list=blocks?definitions47():layers47(B),paths=B.draw47||[]
 if(list.length>5){
  const search=field(row(panel),'',say47('Фильтр по имени','Filter by name'),'search')
  search.placeholder=search.title
  search.oninput=()=>{
   for(const box of panel.querySelectorAll('.card47'))box.hidden=!box.querySelector('input').value.toLowerCase().includes(search.value.trim().toLowerCase())
  }
 }
 const make=row(panel)
 const name=field(make,'',blocks?'Имя блока':'Имя слоя')
 name.maxLength=60;name.placeholder=name.title
 if(!blocks){
  const create=button(make,'+ Слой',()=>{
   const title=cleanName47(name.value,list)
   const next={...current47(),id:id47(),name:title,hidden:false,locked:false}
   saveLayers47([...list,next],next.id)
  },'Создать и сделать текущим','main47')
  name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();create.click()}}
  const actions=row(panel)
  button(actions,'Показать все',()=>saveLayers47(list.map(l=>({...l,hidden:false}))))
  button(actions,'Разблокировать все',()=>saveLayers47(list.map(l=>({...l,locked:false}))))
  button(actions,'По слою',()=>{
   if(!chosen.length)return defaultPen47()
   const changed=new Map(chosen.map(o=>[o,styled47(o,layerOf47(B,o.layer47))]))
   commit(data().map(o=>changed.get(o)||o),[...changed.values()],changed)
  },'Сбросить цвет, толщину и тип линии')
  const occupied=new Set(books47().flatMap(b=>(b.draw47||[]).map(o=>o.layer47||'0')))
  const counts=new Map()
  for(const o of paths)counts.set(o.layer47||'0',(counts.get(o.layer47||'0')||0)+1)
  for(const l of list){
   const count=counts.get(l.id)||0,box=el('div',panel,null,'card47'+(current47().id===l.id?' selected47':''))
   const top=row(box)
   button(top,l.id===current47().id?'●':'○',()=>saveLayers47(list,l.id),'Сделать текущим').disabled=!available47(l)
   const title=field(top,l.name,'Имя слоя');title.disabled=l.id==='0'
   title.onchange=safe(()=>patchLayer47(l,{name:cleanName47(title.value,list,l.id)}))
   button(top,String(count),()=>{chosen=paths.filter(o=>(o.layer47||'0')===l.id);command('pick');closeCatalog47()},'Выбрать все на слое').disabled=!count||!available47(l)
   button(top,l.hidden?'Показать':'Скрыть',()=>patchLayer47(l,{hidden:!l.hidden}))
   button(top,l.locked?'Разблокировать':'Защитить',()=>patchLayer47(l,{locked:!l.locked}),l.locked?'Разблокировать':'Заблокировать')
   const props=row(box,'pen47')
   const c=field(props,l.c,'Цвет','color')
   c.onchange=()=>patchLayer47(l,{c:c.value})
   const w=field(props,l.w,'Толщина, мм','number')
   w.min=.05;w.max=10;w.step=.05
   w.onchange=()=>{if(+w.value>=.05&&+w.value<=10)patchLayer47(l,{w:+w.value});else w.value=l.w}
   el('span',props,'мм')
   const t=el('select',props)
   t.title='Тип линии'
   for(const [value,title] of [['','По типу'],['solid','Сплошная'],['dash','Штриховая'],['axis','Штрихпунктир']])t.add(new Option(title,value))
   t.value=l.type;t.onchange=()=>patchLayer47(l,{type:t.value})
   button(props,'Изолировать',()=>saveLayers47(list.map(a=>({...a,hidden:a.id!==l.id})),l.id)).disabled=l.locked
   button(props,'×',()=>saveLayers47(list.filter(a=>a.id!==l.id)),'Удалить пустой слой').disabled=occupied.has(l.id)||l.id==='0'||l.locked
  }
  el('p',panel,chosen.length?'Список слоёв на панели переносит выделение. «По слою» снимает ручные настройки.':'Выберите текущий слой для новых фигур. Для переноса выделите объекты и смените слой на панели.')
  panel.scrollTop=scroll
  return
 }
 const create=button(make,'+ Блок',()=>beginBlock47(cleanName47(name.value,list)),'Указать базовую точку','main47')
 create.disabled=!chosen.length&&!extra47Picked.length
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();create.click()}}
 const buttons=row(panel)
 button(buttons,'Расчленить',()=>{unpack47(chosen);closeCatalog47()}).disabled=!chosen.some(o=>o.instance47)
 el('span',buttons,say47('Выбрано ','Selected ')+(chosen.length+extra47Picked.length))
 button(buttons,say47('Выбрать на листе','Pick on sheet'),()=>{
  const selected=[...chosen,...extra47Picked]
  mode(false);choose34(selected)
  hint30(say47('Выберите фигуры, текст, выноски и размеры. Нажмите «Блоки».','Select shapes, text, leaders and dimensions. Click Blocks.'))
 })
 const used=new Map()
 for(const b of books47()){
  const ids=new Set()
  for(const o of b.draw47||[])if(o.def47&&!ids.has(o.instance47)){
   ids.add(o.instance47)
   const record=used.get(o.def47)||{n:0,locked:false}
   record.n++;record.locked||=!editableLayer47(b,o)
   used.set(o.def47,record)
  }
 }
 const byDef=new Map()
 for(const o of paths)if(o.def47){
  if(!byDef.has(o.def47))byDef.set(o.def47,[])
  byDef.get(o.def47).push(o)
 }
 const dyn=chosen.find(o=>o.instance47&&definitions47().some(d=>d.id===o.def47&&d.dynamic47))
 if(dyn&&chosen.every(o=>o.instance47===dyn.instance47)){
  button(row(panel),say47('Параметры динамического блока','Dynamic block properties'),()=>dynamicDialog47(dyn),'','main47')
 }
 const props=row(panel)
 el('span',props,'Масштаб')
 const factor=field(props,1,'Масштаб','number');factor.min=.001;factor.step=.1
 el('span',props,'Угол °')
 const angle=field(props,0,'Угол °','number')
 for(const def of list){
  const card=el('div',panel,null,'card47 block47')
  const sample=el('canvas',card,null,'sample47')
  sample.width=124;sample.height=100
  const pen=sample.getContext('2d')
  if(pen){
   const [x,y,a,b]=bbox(def.items.map(o=>o.v)),scale=Math.min(108/Math.max(.01,a-x),84/Math.max(.01,b-y))
   pen.translate(62,50);pen.scale(scale,scale);pen.translate(-(x+a)/2,-(y+b)/2)
   pen.lineWidth=2/scale;pen.strokeStyle='#174977';pen.fillStyle='#b5d7ed';pen.lineJoin='round'
   for(const o of def.items){
    pen.beginPath()
    for(const v of [o.v,...(o.holes||[])]){
     pen.moveTo(v[0],v[1])
     for(let i=2;i<v.length;i+=2)pen.lineTo(v[i],v[i+1])
     if(o.closed)pen.closePath()
    }
    if(o.fill)pen.fill('evenodd')
    pen.stroke()
   }
  }
  const box=el('div',card)
  const top=row(box)
  const title=field(top,def.name,'Имя блока')
  title.onchange=safe(()=>{def.name=cleanName47(title.value,list,def.id);touch29();renderCatalog47()})
  const instances=byDef.get(def.id)||[]
  const count=new Set(instances.map(o=>o.instance47)).size
  const total=used.get(def.id)
  button(top,count+' / '+(total?.n||0),()=>{chosen=instances.filter(o=>editableLayer47(B,o));command('pick');closeCatalog47()},say47('На листе / в проекте · выбрать на листе','On sheet / in project · select on sheet')).disabled=!count
  button(top,'Вставить',()=>{
   if(!(+factor.value>0&&+factor.value<=1000&&angle.value&&Number.isFinite(+angle.value)))throw Error(say47('Проверьте масштаб и угол','Check scale and angle'))
   command('pick');chosen=[];closeCatalog47()
   const t=-angle.value*Math.PI/180,u=+factor.value*Math.cos(t),v=+factor.value*Math.sin(t)
   placement47={def,matrix:[u,v,-v,u]}
   preview();info47()
  },'Вставить на текущий слой','main47')
  button(top,'×',()=>{share47(null,list.filter(d=>d!==def));touch29();renderCatalog47()},'Удалить неиспользуемый блок').disabled=!!total
  const lower=row(box)
  const change=button(lower,'Обновить по выделению',()=>beginBlock47(def.name,def),say47('Обновить все вхождения во всём проекте','Update all instances across this project'))
  if(def.dynamic47){change.hidden=true;el('span',lower,say47('Динамический','Dynamic'))}
  change.disabled=(!chosen.length&&!extra47Picked.length)||!!total?.locked
  el('span',lower,say47('Фигур ','Shapes ')+def.items.length)
 }
 el('p',panel,say47('Выберите фигуры, штриховки, текст, размеры и выноски. Задайте имя и базовую точку. Изменение образца обновит все листы.','Select geometry, hatches, text, dimensions and leaders. Enter a name and pick a base point. Updating a definition affects every sheet.'))
 panel.scrollTop=scroll
}


// Instance matrices contain direction vectors only. The first vertex is the
// translation anchor, so whole-sheet drags need no second position update.
function basis47(m,p){return [m[0]*p[0]+m[2]*p[1],m[1]*p[0]+m[3]*p[1]]}
function transformBasis47(m,fn){
 const zero=fn([0,0])
 return [...sub(fn(m.slice(0,2)),zero),...sub(fn(m.slice(2)),zero)]
}
function newInstances47(rows){
 const ids=new Map()
 for(const o of rows)if(o.instance47){
  if(!ids.has(o.instance47))ids.set(o.instance47,id47())
  o.instance47=ids.get(o.instance47)
 }
 return rows
}
function freePath47(o){
 const a={...o}
 for(const k of ['def47','instance47','matrix47','index47','hatchLock10','entity47','params47','originOffset47'])delete a[k]
 return a
}
function unpack47(rows){
 const changes=new Map(expand47(B,rows).filter(o=>o.instance47).map(o=>[o,freePath47(o)]))
 if(!changes.size)return
 command('pick')
 const ordinary=[]
 for(const o of changes.values()){
  if(!o.anno47){ordinary.push(o);continue}
  const n=unwrap47(o)
  if(o.anno47.note)(B.notes30??=[]).push(n)
  else (B.paperDims003??=[]).push(n)
 }
 commit(data().map(o=>changes.get(o)||o).filter(o=>!o.anno47||o.instance47),ordinary,changes)
 labels30()
}
function beginBlock47(name,prior){
 if((!chosen.length&&!extra47Picked.length)||chosen.some(o=>o.instance47||o.source004))throw Error(say47('Сначала расчлените блок или исключите связанные контуры','Explode the block or omit linked outlines first'))
 const picked=new Set(chosen),rows=data().filter(o=>picked.has(o))
 const extras=extra47Picked.slice()
 for(const o of extras){
  if(B.notes30?.includes(o))rows.push(wrapNote47(o))
  else eachDimView003(t=>{if(doc31(t).sheet31?.includes(o))rows.push(wrapDim47(t,o))})
 }
 if(!rows.length)return
 command('pick');closeCatalog47()
 placement47={name,prior,rows,extras}
 info47()
}
function placeRows47(def,base,matrix,layer,instance=id47()){
 const fn=p=>add(base,basis47(matrix,p))
 return def.items.map((o,index47)=>{
  const item=mapped(o,fn)
  return {...styled47(item,layer,item.override47),def47:def.id,instance47:instance,matrix47:matrix,index47}
 })
}
function makeBlock47(plan,base){
 const {name,prior,rows}=plan,l=current47(),id=prior?.id||id47()
 const items=rows.map(o=>{
  const a=mapped(freePath47(o),p=>sub(p,base))
  // Geometry drawn ByLayer follows the insertion layer. Preserve explicit pens.
  a.override47=o.override47??(o.layer47?0:7)
  delete a.layer47
  return a
 })
 const def={name,id,items},changes=new Map(),placed=placeRows47(def,base,[1,0,0,1],l)
 const updates=[]
 let budget=0
 const cost=items.reduce((sum,o)=>sum+o.v.length,0)
 for(const book of books47()){
  const paths=book===B?data():book.draw47||[]
  if(book!==B&&!paths.some(o=>o.def47===id))continue
  const old=new Map(),next=[],delta=book===B?changes:new Map()
  for(const o of paths)if(o.def47===id){
   if(!editableLayer47(book,o))throw Error(say47('Разблокируйте и покажите все вхождения','Show and unlock all references'))
   if(!old.has(o.instance47))old.set(o.instance47,[])
   old.get(o.instance47).push(o)
  }
  budget+=old.size*cost
  if(budget>12000000)throw Error(say47('Слишком много вхождений','Too many references'))
  const groups=new Map()
  for(const [key,group] of old){
   const first=group.find(o=>o.index47===0)
   if(!first||!first.matrix47||!prior)throw Error(say47('Неполный блок','Incomplete instance'))
   const m=first.matrix47,p=sub(first.v.slice(0,2),basis47(m,prior.items[0].v))
   const out=placeRows47(def,p,m,layerOf47(book,first.layer47),key)
   groups.set(key,out)
   for(const o of group)if(out[o.index47])delta.set(o,out[o.index47])
  }
  if(book===B)rows.forEach((o,i)=>delta.set(o,placed[i]))
  for(const o of paths){
   if(o.def47===id){
    if(groups.has(o.instance47))next.push(...groups.get(o.instance47))
    groups.delete(o.instance47)
   }else next.push(delta.get(o)||o)
  }
  if(book===B)next.push(...placed.filter(o=>o.anno47))
  updates.push({book,next,delta})
 }
 if(plan.extras?.length){
  const set=new Set(plan.extras)
  B.notes30=(B.notes30||[]).filter(n=>!set.has(n))
  eachDimView003(t=>{
   const p=doc31(t)
   if(p.sheet31)p.sheet31=p.sheet31.filter(d=>!set.has(d))
  })
 }
 share47(null,[...definitions47().filter(o=>o.id!==id),def])
 placement47=null
 for(const {book,next,delta} of updates)if(book!==B)replaceOther47(book,next,delta)
 commit(updates.find(q=>q.book===B).next,placed,changes)
 if(plan.extras?.length)labels30()
}
function place47(e,done){
 const plan=placement47,p=typed47?last:snap(e)
 describe47(p)
 if(!plan.def){
  if(done)makeBlock47(plan,p)
  else preview([],p)
  return
 }
 const out=placeRows47(plan.def,p,plan.matrix,current47())
 if(!done)return preview(out,p)
 commit([...data(),...out])
 placement47=plan;info47()
}
function layerCaption47(){
 syncLayers47()
 if(!placement47)return false
 $('name47').textContent=placement47.def?.name||placement47.name
 $('step47').textContent=placement47.def?say47('Точка вставки · Esc завершить','Insertion point · Esc to finish'):say47('Укажите базовую точку блока','Pick a block base point')
 return true
}
function pasteCatalog47(figures,meta){
 if(!meta||!figures.length)return
 const layers=layers47(B).slice(),defs=definitions47().slice()
 const ls=new Map(),ds=new Map()
 for(const l of meta.layers||[]){
  let a=layers.find(o=>o.id===l.id||o.name===l.name)
  if(!a){a={...l,hidden:false,locked:false};layers.push(a)}
  ls.set(l.id,available47(a)?a:current47())
 }
 for(const def of meta.defs||[]){
  let d=defs.find(o=>o.id===def.id&&JSON.stringify(o.items)===JSON.stringify(def.items))
  if(!d){d={...def,id:id47(),name:unique47(def.name,defs)};defs.push(d)}
  ds.set(def.id,d.id)
 }
 for(const o of newInstances47(figures)){
  if(o.def47)o.def47=ds.get(o.def47)
  const l=ls.get(o.layer47||'0')
  if(l)Object.assign(o,styled47(o,l,o.override47??7))
 }
 share47(layers,defs,current47().id)
}
window.pasteCatalog47=pasteCatalog47

let extra47Picked=[]
function extraSelection47(items){
 const set=new Set(items),out=[]
 for(const n of B.notes30||[])if(set.has(n)&&!n.pin34&&!n.fig49&&!n.bill003&&!n.mark5&&!n.title)out.push(n)
 eachDimView003(t=>{for(const d of doc31(t).sheet31||[])if(set.has(d)&&!d.lost&&!d.title)out.push(d)})
 return out
}
function showExtra47(){
 const set=new Set(extra47Picked)
 for(const g of page29.querySelectorAll('[data-note],[data-d31]'))g.classList.toggle('sel46',set.has(item46(g)))
}
function pickExtra47(list,e,box=false){
 const set=new Set(e.ctrlKey||e.shiftKey?extra47Picked:[])
 if(!e.ctrlKey&&!e.shiftKey)chosen=[]
 for(const o of list)if(e.shiftKey||!box&&set.has(o))set.delete(o);else set.add(o)
 extra47Picked=[...set];showExtra47()
}
