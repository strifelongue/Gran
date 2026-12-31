// SPDX-License-Identifier: GPL-3.0-only
// PAT families in drawing units. Rotate origin and row direction together,
// reflecting the Y axis for paper coordinates.
const hatchLibrary10={
 ANSI31:[[45,0,0,0,3.175]],
 ANSI32:[[45,0,0,0,9.525],[45,3.175,0,0,9.525]],
 ANSI33:[[45,0,0,0,6.35],[45,0,4.49,0,6.35,3.175,-1.5875]],
 ANSI37:[[45,0,0,0,3.175],[135,0,0,0,3.175]],
 LINE:[[0,0,0,0,3]],NET:[[0,0,0,0,4],[90,0,0,0,4]],
 DASH:[[0,0,0,3,3,4,-2]],DOTS:[[0,0,0,0,3,0,-3]],
 CROSS:[[0,0,0,0,5,1,-4],[90,.5,-.5,0,5,1,-4]],
 BRICK:[[0,0,0,0,4],[90,0,0,4,5,4,-4]],
 HONEY:[[0,0,0,4.5,2.598,3,-6],[60,3,0,4.5,2.598,3,-6],[120,0,0,4.5,2.598,3,-6]],
 CONCRETE:[[0,0,0,3,7,2,-9],[60,0,0,5.5,9.526,2,-9],[120,2,0,5.5,9.526,2,-9],[12,0,1,2.7,2.1,0,-3,0,-5]],
 EARTH:[[0,0,0,4,4,4,-4],[0,0,1.3,4,4,4,-4],[0,0,2.6,4,4,4,-4],[90,4.7,0,4,4,4,-4],[90,6,0,4,4,4,-4],[90,7.3,0,4,4,4,-4]],
 STEEL:[[45,0,0,0,5],[45,0,1.4,0,5],[45,0,2.8,0,5]]
}
function checkPattern10(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>512||!rows.every(r=>Array.isArray(r)&&r.length>=5&&r.length<=100&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<1e9)&&Math.abs(r[4])>1e-8&&(r.length===5||r.slice(5).some(x=>x<0||x>0))))throw Error('Проверьте строки PAT')
 return rows
}
function parsePat10(text){
 const list=new Map()
 let rows
 for(const raw of text.split(/\r?\n/)){
  const s=raw.split(';')[0].trim()
  if(!s)continue
  if(s[0]==='*'){
   const name=s.slice(1).split(',')[0].trim()
   if(!name||name.length>120)throw Error('Проверьте имя PAT')
   rows=[];list.set(name,rows)
  }else{
   if(!rows)throw Error('Начните с *ИМЯ')
   rows.push(s.split(',').map(z=>z.trim()?Number(z):NaN))
  }
 }
 if(!list.size)throw Error('Пустой PAT')
 for(const rows of list.values())checkPattern10(rows)
 return list
}
function strokes10(o){
 const {rows,angle,scale}=o.hatch10
 if(!Number.isFinite(angle)||!Number.isFinite(scale)||scale<.01||scale>1e4)throw Error('Проверьте масштаб штриховки')
 const a=angle*Math.PI/180,C=Math.cos(a),S=Math.sin(a)
 const pat=checkPattern10(rows).map(([v,x,y,shift,pitch,...dash])=>[-a-v*Math.PI/180,scale*(x*C-y*S),-scale*(x*S+y*C),-pitch*scale,shift*scale,dash.map(x=>x*scale)])
 let strokes=hatch46([0,null,[o.v,...(o.holes||[])],0,pat,[1,0,0,1,0,0]],p=>p,120000,3000000).map(z=>z[2])
 // Retain CAD wipeouts even when the user changes the pattern or trims its boundary.
 for(const rings of o.masks47||[]){
  const visible=[]
  for(const path of strokes)for(const part of cutCad47(path,rings)){
   for(let i=2;i<part.length;i+=2)visible.push(part.slice(i-2,i+2))
   if(visible.length>120000)throw Error('Слишком плотная штриховка')
  }
  strokes=visible
 }
 return strokes
}
function hatchPath10(o){
 const f=n=>Math.round(n*1e5)/1e5
 return strokes10(o).map(([x,y,a,b])=>'M'+f(x)+' '+f(y)+'L'+f(a)+' '+f(b)).join('')
}
let applyHatch10,lastHatch10
function openHatch10(target){
 const last=target?.hatch10||lastHatch10||{name:'ANSI31',scale:1,angle:0,w:.18,color:'#324e68'}
 const patterns=new Map(Object.entries(hatchLibrary10))
 try{for(const [k,v] of JSON.parse(localStorage.pat10||'[]'))patterns.set(k,checkPattern10(v))}catch{}
 if(last.rows)patterns.set(last.name,last.rows)
 const dlg=document.createElement('dialog')
 dlg.className='tool10';dlg.id='hatchDlg10'
 dlg.innerHTML=`<form>
 <header>Штриховка<button type="button" class="dismiss10" aria-label="Закрыть">×</button></header>
 <div class="body10">
 <svg id="sample10" viewBox="0 0 84 23" preserveAspectRatio="xMidYMid slice"><path fill="none" stroke-linecap="round"/></svg>
 <div id="patSwatches10"></div>
 <label>Образец<select id="pattern10" translate="no"></select></label>
 <div class="grid10">
 <label>Масштаб<input id="pitch10" type="number" step="any" min=".01" max="10000" required></label>
 <label>Угол, °<input id="ang10" type="number" step="any" required></label>
 <label>Толщина, мм<input id="pen10" type="number" min=".05" max="10" step="any" required></label>
 <label>Цвет<input id="tone10" type="color"></label></div>
 <details><summary>Свой образец · PAT</summary>
 <input id="filePat10" type="file" accept=".pat,.txt">
 <textarea rows="4" spellcheck="false" translate="no">*MY-HATCH
45, 0,0, 0,4
135, 0,0, 0,4, 2,-2</textarea>
 <button type="button" id="loadPat10">Добавить в библиотеку</button></details>
 <output></output>
 </div><footer><button type="button" class="dismiss10">Отмена</button><button class="main">${target?'Применить':'Указать область'}</button></footer></form>`
 document.body.append(dlg)
 const form=dlg.querySelector('form'),sel=$('pattern10'),out=dlg.querySelector('output')
 function choices(k){
  sel.replaceChildren(...Array.from(patterns.keys(),n=>new Option(n,n)));sel.value=k
 }
 for(const [name,rows] of Object.entries(hatchLibrary10)){
  const b=document.createElement('button')
  b.type='button';b.title=name;b.setAttribute('aria-label',name)
  const d=hatchPath10({v:[0,0,20,0,20,12,0,12],hatch10:{rows,angle:0,scale:1}})
  b.innerHTML='<svg viewBox="0 0 20 12" preserveAspectRatio="xMidYMid slice"><path stroke="#203e62" stroke-width=".45" stroke-linecap="round" fill="none" d="'+d+'"/></svg>'
  b.onclick=()=>{sel.value=name;preview()}
  $('patSwatches10').append(b)
 }
 choices(last.name)
 $('tone10').value=target?.fill||last.color;$('pen10').value=target?.w||last.w
 $('ang10').value=last.angle;$('pitch10').value=last.scale
 const options=()=>({name:sel.value,rows:patterns.get(sel.value),angle:$('ang10').valueAsNumber,scale:$('pitch10').valueAsNumber,w:$('pen10').valueAsNumber,color:$('tone10').value})
 function preview(){
  const o=options(),p=$('sample10').firstElementChild
  for(const b of $('patSwatches10').children)b.setAttribute('aria-pressed',String(b.title===sel.value))
  out.textContent=''
  try{
   p.setAttribute('d',hatchPath10({v:[0,0,84,0,84,23,0,23],hatch10:o}))
   p.setAttribute('stroke',o.color);p.setAttribute('stroke-width',o.w)
  }catch(e){out.textContent=e.message;p.setAttribute('d','')}
 }
 form.oninput=preview
 $('filePat10').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  try{
   if(file.size>2e6)throw Error('PAT больше 2 МБ')
   form.querySelector('textarea').value=await fileRead10(file,'readAsText','',true);$('loadPat10').click()
  }catch(e){if(e.name!=='AbortError')out.textContent=e.message}
 }
 $('loadPat10').onclick=()=>{
  try{
   const added=parsePat10(form.querySelector('textarea').value)
   for(const [k,v] of added)patterns.set(k,v)
   choices(added.keys().next().value);preview()
   localStorage.pat10=JSON.stringify([...patterns].filter(([k,v])=>v!==hatchLibrary10[k]))
  }catch(e){out.textContent=e.message}
 }
 form.onsubmit=e=>{
  e.preventDefault();preview();if(out.textContent)return
  try{
   const o=options()
   if(target)applyHatch10(null,o,target)
   else start30('hatch10','Щёлкните внутри замкнутого контура')
   lastHatch10=o;dlg.close()
  }catch(e){out.textContent=e.message}
 }
 for(const b of dlg.querySelectorAll('.dismiss10'))b.onclick=()=>dlg.close()
 dlg.onclose=()=>dlg.remove()
 dlg.showModal();preview()
}