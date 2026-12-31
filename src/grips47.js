// SPDX-License-Identifier: GPL-3.0-only
// Controls are in screen pixels and are never serialized with the paper SVG.
const gripHost47=document.createElement('div')
gripHost47.id='dynamicGrips47'
dialog29.append(gripHost47)
document.head.insertAdjacentHTML('beforeend',`<style>
#book29 #dynamicGrips47{position:fixed;inset:0;pointer-events:none;z-index:75;font:13px 'Segoe UI',sans-serif;color:var(--ink5,#17314a)}
#dynamicGrips47>*{position:absolute;pointer-events:auto}
#book29 #dynamicGrips47 button{font:600 12px 'Segoe UI',sans-serif;min-width:0;min-height:0;height:26px;cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center;gap:6px;border-radius:6px}
#book29 #dynamicGrips47 .handle47{padding:0!important;border:0!important;width:18px;height:18px;background:transparent!important;color:#085dde!important;touch-action:none;box-shadow:none!important;cursor:grab}
#book29 #dynamicGrips47 .handle47 svg{pointer-events:none;overflow:visible;width:18px;height:18px;filter:drop-shadow(0 1px 1px #0e284666);color:inherit!important}
#book29 #dynamicGrips47 .handle47:is(:hover,:focus-visible){color:#e96300!important}
#book29 #dynamicGrips47 .handle47:active{color:#d82a12!important;cursor:grabbing}
#book29 #dynamicGrips47 .handle47:is([aria-haspopup],[data-kind=flip]){cursor:pointer}
#dynamicGrips47 .pop47{display:flex;flex-direction:column;gap:4px;padding:8px;min-width:175px;max-width:min(320px,75vw);max-height:min(330px,55vh);overflow:auto;border-radius:10px;background:var(--low5,#fff);border:1px solid var(--line5,#a4b9ce);box-shadow:0 8px 26px #102f5050}
#dynamicGrips47 .pop47 strong{font-size:12px;padding:4px;overflow-wrap:anywhere}
#book29 #dynamicGrips47 .pop47 :is(button,input){background:var(--surface5,#fff)!important;color:var(--ink5,#17314a)!important;border:1px solid var(--key5,#c8d6e5)!important}
#book29 #dynamicGrips47 .pop47 button:focus-visible{outline:2px solid var(--accent5,#0869cb);outline-offset:-2px}
#book29 #dynamicGrips47 .pop47 button{justify-content:flex-start;flex:none;padding:6px 9px!important;height:auto;min-height:28px;line-height:1.25;white-space:normal;text-align:left;overflow-wrap:anywhere}
#book29 #dynamicGrips47 .pop47 button:is(:hover,:focus-visible,[aria-pressed=true]){background:var(--wash5,#dfedff)!important;color:var(--accent5,#0057b4)!important}
#dynamicGrips47 .pop47 form{display:flex;gap:4px}
#book29 #dynamicGrips47 .pop47 input{width:128px;padding:6px}
#book29 #dynamicGrips47 .pop47 input:invalid{border-color:#e96a48!important}
#dynamicGrips47 .read47{background:#122d48;color:white;border:1px solid #91b9e6;box-shadow:0 2px 6px #16375030;border-radius:6px;padding:5px 9px;font-weight:600;pointer-events:none;font-variant-numeric:tabular-nums}
</style>`)
let displayedGrip47=null,gripSession47=null,gripFrame47=0
function gripSelection47(){
 if(!dialog29.open||!B||action30||drag34||placement47||active&&active!=='pick'||active&&extra47Picked.length)return
 const selected=active?chosen:pick46,o=selected[0]
 if(!o?.instance47||!selected.every(a=>a.instance47===o.instance47))return
 return o
}
dialog29.refreshGrips47=(force=false)=>{
 if(force)displayedGrip47=null
 if(gripFrame47)return
 gripFrame47=requestAnimationFrame(()=>{
  gripFrame47=0
  const o=gripSelection47()
  if(gripSession47){
   if(gripSession47.edit.book===B&&o?.instance47===gripSession47.edit.first.instance47)return
   endGrip47()
  }
  if(displayedGrip47&&o===displayedGrip47.picked&&o.v===displayedGrip47.v)return
  gripHost47.replaceChildren()
  displayedGrip47=null
  if(!o||!B.draw47?.includes(o))return
  const edit=dynamicEdit47(o)
  if(!edit)return
  displayedGrip47=Object.assign(edit,{picked:o,v:o.v})
  renderGrips47(edit)
 })
}
function reflowGrips47(){
 if(gripSession47?.pop)endGrip47()
 if(!gripSession47)dialog29.refreshGrips47(true)
}
new ResizeObserver(reflowGrips47).observe(page29)
$('desk29').addEventListener('scroll',reflowGrips47,{passive:true})
dialog29.addEventListener('close',()=>{endGrip47();gripHost47.replaceChildren();displayedGrip47=null})
function gripButton47(parent,title,text){
 const b=document.createElement('button')
 b.type='button';b.title=title;b.setAttribute('aria-label',title);b.textContent=text
 parent.append(b)
 return b
}
function locateGrip47(el,x,y){
 const desk=$('desk29').getBoundingClientRect()
 el.style.left=clamp(x,desk.left+4,desk.right-el.offsetWidth-12)+'px'
 el.style.top=clamp(y,desk.top+3,desk.bottom-el.offsetHeight-12)+'px'
}
// A parameter is also a target of other actions. Use the actual node links,
// including the selected end of a two-point parameter, to locate its handles.
function follow48(graph,params,id,p,end=0){
 const {controls,actions}=graph
 for(const op of actions){
  if(op.param===id)continue
  const c=controls.find(t=>t.id===op.param)
  if(!c||params[c.id]===c.value&&!params['base_'+c.id])continue
  if(op.kind==='stretch'){
   if(!op.nodes48?.some(n=>n.id===id&&n.pts.includes(end)))continue
  }else if(op.links48?!op.links48.includes(id):
    op.kind!=='flip'||!actions.some(a=>a.param===id&&a.targets.some(i=>op.targets.includes(i))))continue
  if(op.kind==='flip'){
   const u=div(sub(c.q,c.p)),v=sub(p,c.p)
   p=add(c.p,sub(mul(u,2*dot(u,v)),v))
  }else if(op.kind==='angle'){
   const center=op.center||c.p,[x,y]=sub(p,center),r=(params[c.id]-c.value)*Math.PI/180
   p=add(center,[x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)])
  }else p=add(p,displacement48(c,params,actions,op))
 }
 return p
}
function gripAxis47(edit,c){
 const {matrix,position,params,def}=edit,graph=def.dynamic47
 const paper=p=>add(position,basis47(matrix,basis47(graph.matrix,p)))
 if(c.kind==='point'){
  const targets=graph.actions.filter(op=>op.param===c.id).flatMap(op=>op.targets)
  const mark=edit.group?.find(o=>targets.includes(o.entity47)&&o.anno47?.dim?.marker47)
  const pos=mark?at(mark.v,0):paper(follow48(graph,params,c.id,add(c.p,String(params[c.id]).split(',').map(Number))))
  return {origin:pos,pos,dir:[0,0]}
 }
 const u=sub(c.q,c.p),start=follow48(graph,params,c.id,c.p),finish=follow48(graph,params,c.id,c.q,1)
 if(c.kind==='angle'){
  const r=params[c.id]*Math.PI/180
  return {origin:paper(start),pos:paper(add(start,mul([Math.cos(r),Math.sin(r)],norm(u))))}
 }
 const [base,end]=ends48(c,params,graph.actions)
 const dir=div(sub(finish,start))
 const origin=paper(add(start,mul(dir,base))),pos=paper(add(finish,mul(dir,end)))
 return {origin,pos,dir:sub(paper(add(start,dir)),paper(start))}
}
function renderGrips47(edit){
 const {controls,actions}=edit.def.dynamic47
 const rect=page29.getBoundingClientRect(),desk=$('desk29').getBoundingClientRect()
 const screen=([x,y])=>[rect.left+x*rect.width/W,rect.top+y*rect.height/H]
 const [x,y,a,b]=bbox(edit.group.map(o=>o.v))
 const [l,t]=screen([x,y]),[r,d]=screen([a,b])
 if(r<desk.left||l>desk.right||d<desk.top||t>desk.bottom)return
 const {matrix,base47,handles47={},lookup=[]}=edit.def.dynamic47
 const paper=p=>add(edit.position,basis47(edit.matrix,basis47(matrix,p)))
 const taken=[]
 const icons={
  base:'M4 4H14V14H4Z',state:'M1 5H17L9 14Z',length:'M3 2L16 9L3 16Z',
  flip:'M0 9L7 3V15ZM18 9L11 3V15Z',point:'M9 0L13 5H10V8H13V5L18 9L13 13V10H10V13H13L9 18L5 13H8V10H5V13L0 9L5 5V8H8V5H5Z',
  angle:'M9 2A7 7 0 1 1 8.999 2M9 6A3 3 0 1 0 9.001 6'
 }
 function handle(kind,title,pt,icon=kind,angle=0){
  const button=gripButton47(gripHost47,title,'')
  button.className='handle47';button.dataset.kind=kind
  button.innerHTML='<svg viewBox="0 0 18 18" aria-hidden="true"><path transform="rotate('+angle+' 9 9)" d="'+icons[icon]+'" stroke="white" stroke-width="1.5" paint-order="stroke" fill="currentColor" fill-rule="evenodd"/></svg>'
  const [px,py]=screen(pt)
  // Prefer the DWG point; offset coincident handles by the smallest clear step.
  for(let i=0;i<80;i++){
   const offset=18*Math.ceil(i/4),dx=[0,1,-1,0][i%4],dy=[1,0,0,-1][i%4]
   locateGrip47(button,px-9+offset*dx,py-9+offset*dy)
   const pos=[button.offsetLeft,button.offsetTop]
   if(!taken.some(p=>Math.abs(p[0]-pos[0])<17&&Math.abs(p[1]-pos[1])<17)){
    taken.push(pos);break
   }
  }
  return button
 }
 const graph=edit.def.dynamic47
 const base=paper(base47||[0,0])
 const square=handle('base',say47('Переместить блок','Move block'),base)
 square.onpointerdown=e=>beginGrip47(e,edit,{kind:'base',label:square.title},square,{pos:base})
 // A single lookup grip can set e.g. both width and height or the
 // visibility and profile size. Apply the whole row as one undo operation.
 for(const table of lookup){
  const output=table.find(t=>t.output)
  if(!output||table.filter(t=>!t.output).length<2)continue
  const presets=presets48(table,controls)
  if(!presets.length)continue
  const where=handles47[output.id]||base47||[0,0]
  const title=say47('Типоразмер','Preset')
  const h=handle('lookup',title,paper(follow48(graph,edit.params,output.id,where)),'state')
  h.setAttribute('aria-haspopup','true')
  h.onclick=()=>{
   const c={kind:'state',label:title,id:'lookup_'+output.id,states:presets}
   const params={...edit.params,[c.id]:presets.find(v=>matches48(v.values,edit.params))?.name}
   const build=v=>edit.build({...edit.params,...presets.find(t=>t.name===v[c.id]).values})
   gripPopup47({...edit,params,build},c,h)
  }
 }
 for(const c of controls){
  const value=edit.params[c.id],pt=handles47[c.id]
  if(c.kind!=='state'&&controls.some(t=>t.kind==='state'&&t.states.some(s=>s.nodes48?.includes(c.id))&&
   !t.states.find(s=>s.name===edit.params[t.id])?.nodes48?.includes(c.id)))continue
  if(c.kind==='state'){
   const button=handle('state',(c.label||say47('Вид','View'))+' · '+value,pt?paper(follow48(graph,edit.params,c.id,pt)):base)
   button.setAttribute('aria-haspopup','true')
   button.onclick=()=>gripPopup47(edit,c,button)
   continue
  }
  const ops=actions.filter(a=>a.param===c.id)
  if(!ops.some(a=>edit.group.some(o=>a.targets.includes(o.entity47)||a.binds?.some(z=>z.i===o.entity47))))continue
  if(c.kind==='flip'){
   const u=sub(paper(c.q),paper(c.p))
   const button=handle('flip',c.label||say47('Отразить','Flip'),paper(follow48(graph,edit.params,c.id,pt||c.p)),'flip',Math.atan2(u[1],u[0])*180/Math.PI+90)
   button.setAttribute('aria-pressed',String(value))
   button.onclick=()=>{try{edit.apply(edit.build({...edit.params,[c.id]:!value}))}catch(e){hint30(e.message)}}
   continue
  }
  const axis=gripAxis47(edit,c)
  const table=lookup.find(cols=>cols.filter(col=>!col.output).length===1&&cols.some(col=>!col.output&&col.id===c.id))
  const output=table?.find(col=>col.output)
  const labels=output&&table.find(col=>!col.output).rows.map((n,i)=>[Number(n),output.rows[i]])
  const listPoint=output&&handles47[output.id]
  let pos=axis.pos
  if(listPoint&&!pt)pos=paper(listPoint)
  else if(pt&&c.kind==='length')pos=add(pos,sub(paper(pt),paper(c.q)))
  const title=(c.label||c.kind)+' · '+(typeof value==='number'?fmt47(value):value)
  if(c.kind==='length'&&c.baseGrip48&&ops.some(a=>a.fromBase48)){
   const h=handle('length',title,axis.origin,'length',Math.atan2(-axis.dir[1],-axis.dir[0])*180/Math.PI)
   h.dataset.param=c.id;h.dataset.end='base'
   h.onpointerdown=e=>beginGrip47(e,edit,c,h,{...axis,dir:mul(axis.dir,-1),base48:true})
   h.onclick=e=>{if(!e.detail)gripPopup47(edit,c,h)}
   if(!ops.some(a=>!a.fromBase48))continue
  }
  const h=handle(c.kind,title,pos,listPoint&&!pt?'state':c.kind,c.kind==='length'&&(!listPoint||pt)?Math.atan2(axis.dir[1],axis.dir[0])*180/Math.PI:0)
  h.dataset.param=c.id
  if(output){h.setAttribute('aria-haspopup','true');h.lookup47=labels}
  h.onpointerdown=e=>beginGrip47(e,edit,c,h,axis)
  h.onclick=e=>{if(!e.detail&&c.kind!=='point')gripPopup47(edit,c,h)}
 }
}
function endGrip47(next){
 const s=gripSession47
 if(!s)return
 gripSession47=null
 cancelAnimationFrame(s.frame)
 if(s.h?.hasPointerCapture(s.id))s.h.releasePointerCapture(s.id)
 s.pop?.remove();s.read?.remove()
 for(const el of s.faded||[])el.style.opacity=''
 if(page29.querySelector('#temp47'))preview()
 if(next&&s.edit.book===B)s.edit.apply(next)
 dialog29.refreshGrips47(true)
}
function ghostGrip47(s,value){
 if(s!==gripSession47)return
 try{
  const params={...s.edit.params,[s.c.id]:value}
  if((s.axis?.base48||s.base48)&&!s.c.centered48){
   const key='base_'+s.c.id
   params[key]=(s.edit.params[key]||0)+s.edit.params[s.c.id]-value
  }
  const next=s.c.kind==='base'?s.edit.group.map(o=>mapped(o,p=>add(p,value))):s.edit.build(params)
  const el=page29.querySelector('#temp47')
  if(!el)return
  if(!s.faded){
   const selected=new Set(s.edit.group)
   s.faded=[]
   const nodes=page29.querySelector('#sketch47').children
   B.draw47.forEach((o,i)=>{if(selected.has(o)&&nodes[i]){nodes[i].style.opacity='.18';s.faded.push(nodes[i])}})
  }
  el.innerHTML=next.map(o=>vector47(o)).join('')
  return next
 }catch(e){hint30(e.message)}
}
function choicesGrip47(c){
 if(c.kind==='state')return c.states.map(s=>s.name)
 return [...new Set(c.options||[])].filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b)
}
function gripPopup47(edit,c,h){
 if(gripSession47)endGrip47()
 const pop=document.createElement('div'),r=h.getBoundingClientRect()
 pop.className='pop47';gripHost47.append(pop)
 const s=gripSession47={edit,c,pop,base48:h.dataset.end==='base'},initial=edit.params[c.id]
 const title=document.createElement('strong')
 title.textContent=c.label||say47('Вариант','Variant');pop.append(title)
 const choices=choicesGrip47(c)
 const apply=value=>{
  if(value===initial)return endGrip47()
  const next=ghostGrip47(s,value)
  if(next)endGrip47(next)
 }
 if(!choices.length&&c.kind!=='state'){
  const form=document.createElement('form'),input=document.createElement('input')
  input.value=fmt47(initial);input.inputMode='decimal';input.setAttribute('aria-label',title.textContent)
  form.append(input);pop.append(form)
  const ok=gripButton47(form,say47('Применить','Apply'),'✓')
  ok.type='submit'
  const read=()=>{
   const value=Number(input.value.trim().replace(',','.'))
   const valid=(c.kind!=='length'||Math.abs(limit48(c,value)-value)<1e-6)&&input.value.trim()&&Number.isFinite(value)&&Math.abs(value)<=1e8&&(c.kind!=='length'||value>0)
   input.setCustomValidity(valid?'':say47('Проверьте значение','Check value'))
   return valid?value:null
  }
  input.oninput=()=>{const v=read();if(v!==null)ghostGrip47(s,v)}
  form.onsubmit=e=>{e.preventDefault();const v=read();if(v!==null)apply(v)}
  input.focus({preventScroll:true});input.select()
 }
 for(const v of choices){
  const text=typeof v==='string'?v:fmt47(v),on=typeof v==='number'?Math.abs(v-initial)<1e-6:v===initial
  const display=h.lookup47?.find(([n])=>Math.abs(v-n)<1e-5)?.[1]||text
  const b=gripButton47(pop,text,(on?'✓  ':'')+display)
  b.setAttribute('aria-pressed',String(on))
  b.onpointerenter=()=>{cancelAnimationFrame(s.frame);s.frame=requestAnimationFrame(()=>ghostGrip47(s,v))}
  b.onclick=()=>apply(v)
 }
 const desk=$('desk29').getBoundingClientRect()
 locateGrip47(pop,r.left,r.bottom+pop.offsetHeight+6<desk.bottom?r.bottom+4:r.top-pop.offsetHeight-4)
 const current=pop.querySelector('[aria-pressed=true]')
 if(current){current.focus({preventScroll:true});pop.scrollTop=Math.max(0,current.offsetTop-pop.clientHeight/2)}
}
function dragValue47(s,e){
 const delta=sub(point30(e),s.p),c=s.c,v=s.edit.params[c.id],dir=s.axis.dir
 if(c.kind==='base')return window.axisDragE(delta[0],delta[1],e)
 if(c.kind==='length'){
  const n=v+(c.centered48?2:1)*dot(delta,dir)/(dot(dir,dir)||1),options=choicesGrip47(c)
  if(options.length)return options.reduce((a,b)=>Math.abs(a-n)<=Math.abs(b-n)?a:b)
  return limit48(c,e.shiftKey?Math.round(n):+n.toFixed(3))
 }
 const inverse=(m,[x,y])=>{
  const [a,b,u,w]=m,det=a*w-b*u
  if(!det)return [0,0]
  return [(x*w-y*u)/det,(a*y-b*x)/det]
 }
 const local=p=>inverse(s.edit.def.dynamic47.matrix,inverse(s.edit.matrix,p))
 if(c.kind==='angle'){
  const p=local(sub(add(s.axis.pos,delta),s.axis.origin))
  const angle=Math.atan2(p[1],p[0])*180/Math.PI
  return e.shiftKey?15*Math.round(angle/15):+angle.toFixed(2)
 }
 return add(String(v).split(',').map(Number),local(delta)).map(fmt47).join(',')
}
function beginGrip47(e,edit,c,h,axis){
 if(e.button||gripSession47)return
 e.preventDefault();e.stopPropagation()
 const s=gripSession47={edit,c,h,axis,p:point30(e),id:e.pointerId}
 h.setPointerCapture(e.pointerId)
 const update=e=>{
  if(gripSession47!==s)return
  const v=dragValue47(s,e)
  if(!s.read){
   s.read=document.createElement('div');s.read.className='read47';gripHost47.append(s.read)
  }
  s.read.textContent=(c.label||c.kind)+'  '+(Array.isArray(v)?v.map(fmt47).join(' × '):typeof v==='number'?fmt47(v):v)+(c.kind==='angle'?'°':'')
  locateGrip47(s.read,e.clientX+16,e.clientY+16)
  if(s.value!==v){s.value=v;s.next=ghostGrip47(s,v)}
 }
 s.update=update
 h.onpointermove=e=>{
  if(gripSession47!==s||s.id!==e.pointerId)return
  if(!s.moved&&dist(s.p,point30(e))<2*unit())return
  s.moved=true
  cancelAnimationFrame(s.frame);s.frame=requestAnimationFrame(()=>update(e))
 }
 h.onpointerup=e=>{
  if(gripSession47!==s||s.id!==e.pointerId)return
  if(!s.moved&&dist(s.p,point30(e))<2*unit()){
   if(c.kind==='base'){
    s.free=true
    hint30(say47('Укажите новое положение блока · Esc — отмена','Pick the new block position · Esc to cancel'))
    return
   }
   endGrip47()
   if(c.kind!=='point')gripPopup47(edit,c,h)
   return
  }
  update(e);endGrip47(s.value!==edit.params[c.id]?s.next:null)
 }
 h.onpointercancel=()=>{if(gripSession47===s)endGrip47()}
 h.onlostpointercapture=()=>{if(!s.free)h.onpointercancel()}
}
dialog29.dynamicKey47=e=>{
 const s=gripSession47
 if(!s)return false
 if(e.key==='Escape'){
  e.preventDefault();e.stopImmediatePropagation();endGrip47();return true
 }
 if(s.pop&&['ArrowDown','ArrowUp'].includes(e.key)){
  const buttons=[...s.pop.querySelectorAll('button[aria-pressed]')]
  if(buttons.length){
   e.stopImmediatePropagation();e.preventDefault()
   const i=buttons.indexOf(document.activeElement)
   const b=buttons[(i+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length]
   b.focus();const v=choicesGrip47(s.c)[buttons.indexOf(b)];ghostGrip47(s,v)
   return true
  }
 }
 if(s.pop&&s.pop.contains(e.target)){
  if(e.key==='Tab'){endGrip47();e.preventDefault()}
  e.stopImmediatePropagation();return true
 }
 e.preventDefault();e.stopImmediatePropagation();return true
}
window.addEventListener('pointermove',e=>{
 const s=gripSession47
 if(!s?.free)return
 e.stopImmediatePropagation()
 cancelAnimationFrame(s.frame)
 s.frame=requestAnimationFrame(()=>{if(gripSession47===s)s.update(e)})
},true)
window.addEventListener('pointerdown',e=>{
 const s=gripSession47
 if(s?.free){
  e.preventDefault();e.stopImmediatePropagation()
  if(e.button||!page29.contains(e.target))return endGrip47()
  s.update(e)
  return endGrip47(s.next)
 }
 if(s&&!s.pop?.contains(e.target))endGrip47()
},true)
window.addEventListener('blur',()=>endGrip47())
gripHost47.addEventListener('click',e=>e.stopPropagation())
gripHost47.addEventListener('contextmenu',e=>e.preventDefault())
