// SPDX-License-Identifier: GPL-3.0-only
// Sheet drafting commands. All geometry is in paper millimetres, Y down internally.
const aliases47={
 match:'MA MATCHPROP КОПСВ',
 pick:'SEL SELECT ВЫБРАТЬ',edge:'L LINE ОТРЕЗОК',poly:'PL PLINE ПЛИНИЯ',rect47:'REC RECTANG ПРЯМОУГОЛЬНИК',
 circ:'C CIRCLE ОКРУЖНОСТЬ',arc:'A ARC ДУГА',axis:'XL AXIS ОСЬ',shift25:'M MOVE ПЕРЕНЕСТИ',
 dup:'CO COPY КОПИРОВАТЬ',offs:'O OFFSET ПОДОБИЕ',fil:'F FILLET СОПРЯЖЕНИЕ',chamfer:'CHA CHAMFER ФАСКА',
 cut:'TR TRIM ОБРЕЗАТЬ',grow:'EX EXTEND УДЛИНИТЬ',rot26:'RO ROTATE ПОВЕРНУТЬ',mirror26:'MI MIRROR ЗЕРКАЛО',
 scale:'SC SCALE МАСШТАБ',array:'AR ARRAY МАССИВ',del25:'E ERASE УДАЛИТЬ',paint:'B FILL ЗАЛИВКА',
 erase:'ER RUBBER ЛАСТИК',measure:'DI DIST РАССТОЯНИЕ',explode:'X EXPLODE РАСЧЛЕНИТЬ',join:'J JOIN СОЕДИНИТЬ'
}
const icons47={
 match:'M3 3h15v6H3zM18 6h3v6H11v3M9 15h4v6H9z',
 poly:'M3 16L10 6L20 16V4M1 14h4v4H1zM8 4h4v4H8zM18 14h4v4h-4z',
 chamfer:'M4 21V10L11 3H21M4 6V3H7',
 scale:'M3 12V3H21V21H12M3 14h7v7H3zM11 13l6-6M13 7h4v4',
 array:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 measure:'M2 16L16 2L22 8L8 22ZM6 12l3 3M10 8l2 2M14 4l3 3',
 explode:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M9 9L5 5M15 15L19 19M9 15L5 19M15 9L19 5',
 join:'M2 17L10 9M14 9L22 17M9 6h6v6H9z'
}
const en47=()=>document.documentElement.lang==='en'
const say47=(ru,en)=>en47()?en:ru
const fmt47=n=>String(+n.toFixed(3))
const line47=k=>['edge','axis','poly'].includes(k)
const motion47=k=>['shift25','dup','rot26','mirror26','scale','array'].includes(k)
const base47=k=>line47(k)||['shift25','dup','mirror26','array','measure'].includes(k)
const menu47=document.createElement('div')
menu47.id='cmd47'
menu47.hidden=true
menu47.innerHTML='<span class="prompt47">›_</span><input id="type47" autocomplete="off" spellcheck="false" aria-label="Командная строка"><button id="run47" title="Выполнить">↵</button><strong id="name47"></strong><span id="step47"></span><button id="end47" hidden>Завершить</button><button id="loop47" hidden>Замкнуть</button><output id="xy47"></output><div id="list47" hidden></div>'
bar.after(menu47)
const cmd47=$('type47'),list47=$('list47')
let poly47=[],repeat47='edge',grip47=null,typed47=false,focus47=0,history47=[],pos47=0,measure47=''
const defaults47=new Map()
function info47(){
 const k=active,p=pts.length,n=chosen.length
 if(!k||layerCaption47())return
 $('name47').textContent=bar.querySelector('[data-cmd="'+k+'"]')?.getAttribute('aria-label')||''
 cmd47.placeholder=p?say47('Длина или @50<30','Length or @50<30'):say47('Команда или X,Y','Command or X,Y')
 cmd47.title=say47('Миллиметры от левого нижнего угла · X,Y или X;Y · @ΔX,ΔY · @длина<угол · ↑ история','mm from bottom left · X,Y or X;Y · @ΔX,ΔY · @length<angle · ↑ history')
 $('end47').hidden=!(poly47.length>=2||continuing433)
 $('loop47').hidden=poly47.length<3
 let step
 if(k==='match')step=first?say47('Щёлкайте по объектам для переноса свойств','Pick objects to receive properties'):say47('Укажите образец линии','Pick a source line')
 else if(k==='pick')step=n?say47('Выбрано ','Selected ')+n+'   '+summary47()+(n===1?say47(' · тяните за ручки',' · drag grips'):''):say47('Рамка → внутри · ← пересечение · Ctrl добавить · Shift убрать','Window → inside · ← crossing · Ctrl add · Shift remove')
 else if(k==='poly'&&p)step=say47('Следующая вершина · Backspace назад','Next vertex · Backspace undo')
 else if(k==='measure')step=p?say47('Конечная точка','End point'):measure47||say47('Укажите первую точку','Specify first point')
 else if(['fil','chamfer','offs'].includes(k))step=first?(k==='offs'?say47('Сторона смещения','Side to offset'):say47('Второй отрезок','Second segment')):say47('Выберите участок контура','Pick a segment')
 else if(k==='cut'||k==='grow')step=say47('Shift меняет обрезку и удлинение местами','Hold Shift to switch trim and extend')
 else if(motion47(k))step=!n?say47('Выберите объект','Select object'):!p?say47('Базовая точка','Base point'):k==='scale'?say47('Коэффициент → Enter','Scale factor → Enter'):k==='array'?say47('Шаг между копиями · @X,Y','Copy spacing · @X,Y'):say47('Следующая точка','Next point')
 else if(k==='explode'||k==='join')step=k==='explode'?say47('Укажите ломаную','Select polyline'):say47('Выберите два отрезка или ломаные с общим концом','Select two connected lines or polylines')
 else if(line47(k)||['rect47','circ','arc'].includes(k))step=p?say47('Следующая точка · @X,Y или длина<угол','Next point · @X,Y or length<angle'):say47('Точка мышью или X,Y · мм от левого нижнего угла','Pick or enter X,Y · mm from bottom left')
 else step=say47('Укажите объект','Pick object')
 $('step47').textContent=step
 $('step47').title=step
}
function hide47(){list47.hidden=true;cmd47.value='';pos47=history47.length;cmd47.blur()}
function lookup47(){
 const raw=cmd47.value.toUpperCase().trim().replace(/^_/,'')
 const latin=Array.from(raw,c=>'QWERTYUIOPASDFGHJKLZXCVBNM'['ЙЦУКЕНГШЩЗФЫВАПРОЛДЯЧСМИТЬ'.indexOf(c)]||c).join('')
 const s=Object.values(aliases47).some(a=>a.split(' ')[0]===latin)?latin:raw
 const found=[]
 for(const [k,name] of tools){
  const words=[...aliases47[k].split(' '),name.toUpperCase(),bar.querySelector('[data-cmd="'+k+'"]').getAttribute('aria-label').toUpperCase()]
  const score=words.includes(s)?0:words.some(v=>v.startsWith(s))?1:words.some(v=>v.includes(s))?2:3
  if(score<3)found.push({k,score})
 }
 return found.sort((a,b)=>a.score-b.score)
}
function suggest47(){
 focus47=0;list47.replaceChildren()
 const s=cmd47.value.trim()
 if(!/^[a-zа-яё_]/i.test(s)){list47.hidden=true;return}
 for(const {k} of lookup47().slice(0,7)){
  const b=document.createElement('button')
  b.type='button';b.dataset.tool=k
  b.textContent=aliases47[k].split(' ')[0]+'   '+bar.querySelector('[data-cmd="'+k+'"]').getAttribute('aria-label')
  b.onpointerdown=e=>e.preventDefault()
  b.onclick=()=>{hide47();command(k)}
  list47.append(b)
 }
 list47.hidden=!list47.children.length
 list47.firstChild?.classList.add('current47')
}
function exact47(s){
 const origin=pts[0],rel=s.startsWith('@'),raw=rel?s.slice(1):s
 const value=x=>{
  if(!/^[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)$/.test(x)||Math.abs(+x.replace(',','.'))>100000)throw Error(say47('Проверьте число','Check number'))
  return +x.replace(',','.')
 }
 if(placement47){if(!/[,;]/.test(raw))throw Error(say47('Введите X,Y','Enter X,Y'))}
 else if(!['edge','poly','axis','measure','rect47','circ','arc'].includes(active)&&!(motion47(active)&&chosen.length))throw Error(say47('Сначала выберите инструмент и объект','Select a tool and object first'))
 if(rel&&!origin)throw Error(say47('Сначала укажите базовую точку','Specify a base point first'))
 let q
 const sep=raw.includes('<')?'<':raw.includes(';')?';':','
 const pair=raw.split(sep)
 if(pair.length===2){
  const [x,y]=pair.map(value)
  if(sep==='<'){
   if(!origin||x<=0)throw Error(say47('Укажите начало и положительную длину','Specify start point and positive length'))
   const t=y*Math.PI/180
   q=add(origin,[x*Math.cos(t),-x*Math.sin(t)])
  }else q=add(rel?origin:[0,H],[x,-y])
 }else{
  const x=value(raw)
  if(!origin||active==='arc'||active==='rect47')throw Error(say47('Введите пару X,Y','Enter X,Y'))
  if(['rot26','scale'].includes(active)){$('a47').value=String(x);q=origin}
  else{
   if(x<=0)throw Error(say47('Укажите положительную длину','Enter positive length'))
   const direction=last&&dist(origin,last)>.0001?div(sub(last,origin)):[1,0]
   q=add(origin,mul(direction,x))
  }
 }
 if(!['rot26','scale','array'].includes(active))$('a47').value=$('b47').value=''
 manual=typed47=true;last=q
 try{act({},true)}finally{manual=typed47=false}
}
function report47(err){$('step47').textContent=err.message;msg(err.message)}
function submit47(){
 const s=cmd47.value.trim()
 try{
  if(!s){hide47();return repeatCommand47()}
  if(/^(la|layer|слои)$/i.test(s))toggleCatalog47('layers')
  else if(/^(block|блок|блоки|insert|i)$/i.test(s))toggleCatalog47('blocks')
  else if(active==='poly'&&poly47.length>=3&&/^(c|close|з|замкнуть)$/i.test(s))endPoly47(true)
  else if(/^[a-zа-яё_]/i.test(s)){
   const k=list47.hidden?lookup47()[0]?.k:list47.children[focus47]?.dataset.tool
   if(!k)throw Error(say47('Команда не найдена','Unknown command'))
   command(k)
  }else if(['offs','fil','chamfer'].includes(active)){
   const x=Number(s.replace(',','.'))
   if(!Number.isFinite(x)||x<0||x>100000||active==='offs'&&!x)throw Error(say47('Проверьте число','Check number'))
   $('a47').value=String(x);notice()
  }else exact47(s)
  history47=[...history47.filter(v=>v!==s),s].slice(-30)
  hide47();info47()
 }catch(err){report47(err);cmd47.select()}
}
new MutationObserver(()=>{if(active)info47()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
cmd47.oninput=suggest47
cmd47.onblur=()=>{list47.hidden=true}
cmd47.onfocus=suggest47
$('run47').onpointerdown=e=>e.preventDefault()
$('run47').onclick=submit47
$('end47').onclick=()=>active==='poly'?endPoly47(false):command('edge')
$('loop47').onclick=()=>endPoly47(true)
function repeatCommand47(){
 if(active==='poly'&&poly47.length>=2)return endPoly47(false)
 if(finish433())return
 if(pts.length)return manual47(true)
 if(active==='pick')command(repeat47)
 else command(active)
}
function undoVertex47(){
 if(active!=='poly'||!poly47.length||owner!==B||!dialog29.open)return false
 poly47.pop();pts=poly47.slice(-1);last=pts[0]||null;aim431=null;preview();info47()
 return true
}
window.undoVertex47=undoVertex47
function nudge47(e){
 if(active!=='pick'||!chosen.length||grip47||dragBox||e.metaKey||e.altKey||owner!==B||
    e.target.closest?.('input,textarea,select,[contenteditable=true]'))return false
 const axis={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(!Array.isArray(axis))return false
 const delta=mul(axis,e.ctrlKey ? 0.1 : e.shiftKey ? 10 : 1)
 const changes=new Map(chosen.map(o=>[o,mapped(o,p=>add(p,delta))]))
 commit(data().map(o=>changes.get(o)||o),[...changes.values()],changes)
 return true
}
function input47(e){
 if(nudge47(e))return true
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return false
 if(e.target===cmd47){
  if(e.key==='Enter'||e.key===' ')submit47()
  else if(['ArrowUp','ArrowDown','Tab'].includes(e.key)){
   const d=e.key==='ArrowUp'||e.shiftKey?-1:1
   if(!list47.hidden){
    const n=list47.children.length;focus47=(focus47+n+d)%n
    Array.from(list47.children).forEach((el,i)=>el.classList.toggle('current47',i===focus47))
   }else if(e.key!=='Tab'){
    pos47=clamp(pos47+d,0,history47.length);cmd47.value=history47[pos47]||''
   }else return false
  }else return false
  return true
 }
 if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return false
 if(e.key==='Backspace'&&undoVertex47())return true
 if(e.key===' '||e.key==='Enter'){
  if(e.target.closest?.('button:focus-visible')&&e.target.closest?.('#cmd47'))return false
  if(!e.repeat)repeatCommand47()
  return true
 }
 if(!/^[а-яёa-z0-9@.,+_-]$/i.test(e.key))return false
 cmd47.focus({preventScroll:true});cmd47.value=e.key;cmd47.setSelectionRange(1,1);suggest47()
 return true
}
function endPoly47(close){
 if(poly47.length<(close?3:2))return
 commit([...data(),obj(poly47.flat(),'edge',close)])
}
function topology47(items,k){
 if(!items.length)return
 if(items.some(o=>o.source004||o.instance47))throw Error(say47('Связанный контур фрагмента','Linked detail boundary'))
 const selected=new Set(items),out=[]
 for(const o of items){
  if(o.fill||o.ctr||o.k==='arc'||k==='join'&&o.closed)throw Error(say47('Выберите прямолинейные контуры','Select straight paths'))
 }
 if(k==='explode'){
  for(const o of items)parts(o,(a,b)=>{if(dist(a,b)>1e-7)out.push(segment({o,a,b}))})
  if(out.length===items.length)throw Error(say47('Уже разбито на отрезки','Already separate segments'))
 }else{
  if(items.reduce((n,o)=>n+o.v.length,0)>60000)throw Error(say47('Соединяйте контуры по частям','Join paths in smaller groups'))
  const rest=items.slice(1),v=items[0].v.slice()
  while(rest.length){
   const start=at(v,0),end=v.slice(-2)
   let found=false
   for(let i=0;i<rest.length;i++){
    const u=rest[i].v,a=at(u,0),b=u.slice(-2)
    const reverse=()=>{const r=[];for(let j=u.length-2;j>=0;j-=2)r.push(...at(u,j));return r}
    if(dist(end,a)<.0001)v.push(...u.slice(2))
    else if(dist(end,b)<.0001)v.push(...reverse().slice(2))
    else if(dist(start,b)<.0001)v.unshift(...u.slice(0,-2))
    else if(dist(start,a)<.0001)v.unshift(...reverse().slice(0,-2))
    else continue
    rest.splice(i,1);found=true;break
   }
   if(!found)throw Error(say47('Концы линий должны совпадать','Endpoints must coincide'))
  }
  const closed=dist(at(v,0),v.slice(-2))<.0001
  if(closed)v.splice(-2)
  if(v.length<(closed?6:4))throw Error(say47('Совпадающие линии','Overlapping lines'))
  out.push({...items[0],v,closed,k:items[0].k==='axis'?'axis':'edge'})
 }
 commit([...data().filter(o=>!selected.has(o)),...out])
}

function handles47(){
 if(active!=='pick'||chosen.length!==1)return []
 const o=chosen[0],v=o.v
 if(o.fill||o.source004||o.instance47||o.k==='arc')return []
 if(o.ctr)return [[o.ctr,-1],...[0,1,2,3].map(i=>[at(v,2*Math.round((v.length/2-1)*i/4)),i])]
 if(v.length>400)return []
 const list=[]
 for(let j=0;j<v.length;j+=2){
  if(j===v.length-2&&o.closed&&dist(at(v,j),at(v,0))<1e-7)continue
  list.push([at(v,j),j])
 }
 if(v.length===4)list.push([mul(add(at(v,0),at(v,2)),.5),-1])
 return list
}
function moveGrip47(e){
 const {o,index,base}=grip47
 let p=snap(e)
 if(ortho.checked&&!e.shiftKey){
  const [x,y]=sub(p,base)
  p=Math.abs(x)>=Math.abs(y)?[p[0],base[1]]:[base[0],p[1]]
 }
 if(index===-1)return mapped(o,q=>add(q,sub(p,base)))
 if(o.ctr){
  const r=dist(p,o.ctr)
  if(r<.001)return
  return {...o,v:circles(o.ctr,r)}
 }
 const v=o.v.slice()
 if(o.k==='rect47'){
  const anchor=at(v,(index+4)%8),delta=sub(p,anchor)
  for(const i of [(index+2)%8,(index+6)%8]){
   const axis=div(sub(at(v,i),anchor)),d=dot(delta,axis)
   if(Math.abs(d)<.001)return
   v.splice(i,2,...add(anchor,mul(axis,d)))
  }
 }
 if(!index&&o.closed&&dist(at(v,0),v.slice(-2))<1e-7)v.splice(-2,2,...p)
 v.splice(index,2,...p)
 let valid=true
 parts({...o,v},(a,b)=>{if(dist(a,b)<.001)valid=false})
 if(valid)return {...o,v}
}
// Block selection in Draft used to start a marquee even on a selected insert.
// Keep the original geometry immutable until pointerup so Esc cancels the drag.
function dragInsert47(e){
 const {group,id,start}=grip47
 if(id!==e.pointerId||!['pointermove','pointerup'].includes(e.type))return
 const delta=sub(point30(e),start)
 const [x,y]=window.axisDragE(delta[0],delta[1],e)
 const moved=Math.hypot(x,y)>3*unit()
 if(e.type==='pointermove'){
  const temp=page29.querySelector('#temp47')
  if(temp)temp.setAttribute('transform','translate('+x+' '+y+')')
  return
 }
 grip47=null
 page29.querySelector('#temp47')?.removeAttribute('transform')
 if(!moved){preview();return}
 const changed=new Map(group.map(o=>[o,mapped(o,p=>add(p,[x,y]))]))
 commit(data().map(o=>changed.get(o)||o),[...changed.values()],changed)
 dialog29.refreshGrips47(true)
}
function gripEvent47(e){
 if(grip47?.group){dragInsert47(e);return true}
 if(!grip47){
  if(active!=='pick'||e.type!=='pointerdown'||e.button||e.ctrlKey||e.shiftKey)return false
  const p=point30(e),h=handles47().sort(([a],[b])=>dist(p,a)-dist(p,b))[0]
  if(!h||dist(h[0],p)>6*unit()){
   if(e.altKey||e.target.closest?.('[data-note],[data-d31]'))return false
   const hit=nearest(p,true)?.o
   if(!hit?.instance47)return false
   const group=chosen.includes(hit)&&!extra47Picked.length?chosen:expand47(B,[hit])
   if(!group.every(o=>o.instance47&&editableLayer47(B,o)))return false
   clear();chosen=group;preview();info47()
   grip47={id:e.pointerId,group,start:p}
   page29.setPointerCapture(e.pointerId)
   return true
  }
  grip47={o:chosen[0],base:h[0],index:h[1],p};page29.setPointerCapture(e.pointerId)
 }else if(e.type==='pointermove'||e.type==='pointerup'){
  const {p,o}=grip47,updated=moveGrip47(e)
  if(e.type==='pointermove')preview(updated?[updated]:[],aim431?.p)
  else{
   grip47=null;aim431=null
   if(updated&&dist(p,point30(e))>2*unit())commit(data().map(v=>v===o?updated:v),[updated],new Map([[o,updated]]))
   else preview()
  }
 }
 return true
}
function dimensionTip47(p){
 if(!pts.length||!p||!['poly','edge','rect47','axis','circ','measure','shift25','dup','array'].includes(active))return ''
 const [x,y]=sub(p,pts[0]),l=Math.hypot(x,y)
 if(l<.001)return ''
 const label=active==='rect47'||active==='array'?fmt47(Math.abs(x))+' × '+fmt47(Math.abs(y)):
  active==='circ'?'R '+fmt47(l):fmt47(l)+'  ∠ '+fmt47(-Math.atan2(y,x)*180/Math.PI)+'°'
 const z=unit(),w=label.length*7+16
 const left=clamp(x>=0?p[0]/z+14:p[0]/z-w-14,0,Math.max(0,W/z-w))
 const top=clamp(p[1]/z+18,0,Math.max(0,H/z-22))
 return '<g transform="translate('+left*z+' '+top*z+') scale('+z+')"><rect width="'+w+'" height="21" rx="4" fill="#133954" fill-opacity=".92"/><text x="8" y="15" font-size="12" font-family="Consolas,monospace" fill="white">'+label+'</text></g>'
}
function describe47(p){
 if(!p||!active)return
 const origin=pts[0]
 let text='X '+fmt47(p[0])+'   Y '+fmt47(H-p[1])
 if(origin){
  const [x,y]=sub(p,origin)
  text='ΔX '+fmt47(x)+'   ΔY '+fmt47(-y)+'   L '+fmt47(dist(origin,p))+'   ∠ '+fmt47(-Math.atan2(y,x)*180/Math.PI)+'°'
 }
 if($('xy47').textContent!==text)$('xy47').textContent=text
}
function extra47(k,q,done){
 if(k==='match'){
  const hit=nearest(q,false,true)
  if(!done){hover=hit;preview();return true}
  if(!hit||!hit.o.c||hit.o.fill||hit.o.instance47)throw Error(say47('Укажите линию','Pick a line'))
  if(!first){first=hit;info47();preview();return true}
  if(first.o===hit.o)return true
  const source=first,o=hit.o
  const next={...o,override47:7,c:source.o.c,w:source.o.w,stroke004:stroke004(source.o)}
  commit(data().map(x=>x===o?next:x),[],new Map([[o,next]]))
  first=source;info47();preview();return true
 }
 if(k==='explode'||k==='join'){
  const hit=nearest(q)
  if(!done){hover=hit;preview();return true}
  if(!hit)throw Error(say47('Укажите линию','Pick a line'))
  if(hit.o.instance47){
   if(k==='explode')return unpack47([hit.o]),true
   throw Error(say47('Сначала расчлените блок','Explode the block first'))
  }
  if(k==='explode')topology47([hit.o],k)
  else if(!chosen.length){chosen=[hit.o];preview()}
  else if(chosen[0]!==hit.o)topology47([chosen[0],hit.o],k)
  return true
 }
 if(k==='measure'){
  if(!pts.length){
   if(done){pts=[q];measure47='';info47()}
   preview([],q)
  }else{
   const [x,y]=sub(q,pts[0])
   const label=fmt47(norm([x,y]))+say47(' мм',' mm')+'   ΔX '+fmt47(x)+'   ΔY '+fmt47(-y)+'   ∠ '+fmt47(-Math.atan2(y,x)*180/Math.PI)+'°'
   if(done){clear();measure47=label;info47();msg(label);preview()}
   else preview([obj([...pts[0],...q])],q)
  }
  return true
 }
 return false
}
function array47(a,b){
 const nx=num('a47'),ny=num('b47'),[x,y]=sub(b,a)
 if(![nx,ny].every(n=>Number.isInteger(n)&&n>=1)||nx*ny<2)throw Error(say47('Укажите число столбцов и рядов','Enter column and row counts'))
 if(nx*ny*chosen.length>10000||nx*ny*chosen.reduce((n,o)=>n+o.v.length,0)>2000000)throw Error(say47('Уменьшите размер массива','Reduce array size'))
 if(nx>1&&Math.abs(x)<.001||ny>1&&Math.abs(y)<.001)throw Error(say47('Укажите ненулевой шаг','Use nonzero spacing'))
 const out=[]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(i||j)
  for(const o of chosen)out.push(mapped(o,p=>add(p,[x*i,y*j])))
 return out
}

// Circular parameters increase along the original edge, even after mirroring.
function curve47(o){
 const c=o.ctr,v=o.v,r=dist(c,at(v,0)),start=Math.atan2(v[1]-c[1],v[0]-c[0]),tau=2*Math.PI
 let sweep=0
 for(let i=2;i<v.length;i+=2){
  const a=sub(at(v,i-2),c),b=sub(at(v,i),c)
  sweep+=Math.atan2(cross(a,b),dot(a,b))
 }
 const dir=Math.sign(sweep)||1,len=o.closed?tau:Math.abs(sweep)
 function t(p){
  const d=(dir*(Math.atan2(p[1]-c[1],p[0]-c[0])-start)+tau)%tau
  return d>tau-1e-8?0:d
 }
 return {c,r,len,t,part:(x,y)=>({...o,k:'arc',closed:false,v:circles(c,r,start+dir*x,dir*(y-x))})}
}
function lineCircle47(a,b,g,finite,emit){
 const v=sub(b,a),d=dot(v,v)
 if(d<1e-14)return
 const t=dot(sub(g.c,a),v)/d,mid=add(a,mul(v,t)),h=g.r**2-dist(mid,g.c)**2
 if(h< -1e-8)return
 const dt=Math.sqrt(Math.max(0,h)/d)
 for(const x of [t-dt,t+dt])if(!finite||x>=-1e-8&&x<=1+1e-8)emit(add(a,mul(v,x)),x)
}
function trimCurve47(h,grow){
 const o=h.o,g=curve47(o),angles=[],tau=2*Math.PI,e=1e-7
 if(grow&&o.closed)throw Error(say47('У окружности нет свободного конца','A circle has no free end'))
 function record(p){angles.push(g.t(p))}
 for(const u of data()){
  if(u===o||u.fill||!visible47(B,u))continue
  if(!u.ctr){parts(u,(a,b)=>lineCircle47(a,b,g,true,record));continue}
  const f=curve47(u),d=dist(g.c,f.c)
  if(d<e||d>g.r+f.r+e||d<Math.abs(g.r-f.r)-e)continue
  const axis=div(sub(f.c,g.c)),x=(g.r*g.r-f.r*f.r+d*d)/(2*d),y=Math.sqrt(Math.max(0,g.r*g.r-x*x))
  for(const sign of [-1,1]){
   const p=add(g.c,add(mul(axis,x),mul(perp(axis),y*sign)))
   if(f.t(p)<=f.len+e)record(p)
  }
 }
 const sorted=angles.sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>e)
 const t=g.t(h.p),pieces=[]
 if(grow){
  const ext=sorted.filter(x=>x>g.len+e)
  if(ext.length)pieces.push(t<g.len/2?g.part(ext.at(-1)-tau,g.len):g.part(0,ext[0]))
 }else if(o.closed&&sorted.length>=2){
  const next=sorted.findIndex(x=>x>t)
  const a=sorted[Math.max(0,next)],b=sorted.at(next<=0?-1:next-1)
  pieces.push(g.part(a,b<a?b+tau:b))
 }else if(!o.closed){
  const cuts=sorted.filter(x=>x>e&&x<g.len-e)
  const l=cuts.filter(x=>x<t).at(-1),r=cuts.find(x=>x>=t)
  if(l!=null)pieces.push(g.part(0,l))
  if(r!=null)pieces.push(g.part(r,g.len))
 }
 if(!pieces.length)throw Error(say47('Нет подходящих пересечений','No usable intersections'))
 commit(data().filter(x=>x!==o).concat(pieces))
}
function summary47(){
 let length=0,area=0
 for(const o of chosen){
  if(o.ctr){
   const g=curve47(o)
   length+=g.r*g.len
   if(o.closed)area+=Math.PI*g.r*g.r
  }else{
   let sum=0
   parts(o,(a,b)=>{length+=dist(a,b);sum+=cross(a,b)})
   if(o.closed)area+=Math.abs(sum)/2
  }
  for(const v of o.holes||[]){
   let sum=0
   parts({v,closed:true},(a,b)=>{sum+=cross(a,b);length+=dist(a,b)})
   area-=Math.abs(sum)/2
  }
 }
 return 'L '+fmt47(length)+say47(' мм',' mm')+(area>0?'   S '+fmt47(area)+say47(' мм²',' mm²'):'')
}
