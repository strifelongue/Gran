(()=>{
 const dict=@@DICT@@, cache=new WeakMap()
 let english=false
 const skip='svg:not(#navCube003),canvas,script,style,textarea,[contenteditable=true],[translate=no],#paper29,#page29,#paper,#srcTitle,#name,#project419,#tabs36,#billInfo003 [data-name]'
 function translate(value){
  if(!english||!/[а-яё]/i.test(value)||value.length>2400)return value
  const key=value.trim()
  const lookup=s=>Object.hasOwn(dict,s)?dict[s]:s
  function part(s){
   if(Object.hasOwn(dict,s))return dict[s]
   return s.replace(/^([Вв]ключено тел|Групп|Слоёв)\s+(\d+) из (\d+)$/,(m,k,n,total)=>lookup(k)+' '+n+' of '+total)
    .replace(/^(Принято )?1 ед\. = ([\d.,e+-]+) мм$/,(m,assumed,n)=>(assumed?'Assumed ':'')+'1 unit = '+n+' mm')
    .replace(/^деталей (\d+)/,'Parts $1').replace(/^без имени пропущено (\d+)/,'Unnamed parts skipped $1')
    .replace('. Учитываются и перекрытые детали. ','. Includes occluded parts. ')
    .replace('Если места мало, таблица перейдёт на следующий лист.','The table moves to the next sheet if needed.')
    .replace('После чертежа появится отдельный лист.','A separate sheet will follow the drawing.')
    .replace(/^Грань(?=\s+\d)/,'Gran').replace(/^ГРАНЬ(?=\s+\d)/,'GRAN')
    .replace(/^А([0-4])$/,'A$1').replace(/^2а$/,'2a')
    .replace(/^Открываю (.+)…$/,'Opening $1…')
    .replace(/^Лист (\d+) из (\d+)/,'Sheet $1 of $2')
    .replace(/^Импорт (.+)$/,'Import $1')
    .replace(/^(.+?) (\d+(?:[.,]\d+)?%?)$/,(m,k,n)=>lookup(k)+' '+n)
    .replace(/^([\d\s.,]+) (.+)$/,(m,n,k)=>n+' '+lookup(k))
    .replace(/ЕСКД/g,'ESKD').replace(/СПДС/g,'SPDS')
  }
  const out=Object.hasOwn(dict,key)?dict[key]:key.split(/(\s+·\s+|\n)/).map(s=>Object.hasOwn(dict,s)?dict[s]:s.split(/( — )/).map(part).join('')).join('')
  return value.replace(key,()=>out)
 }
 window.granText=translate
 function apply(node,key){
  const raw=key?node.getAttribute(key):node.data
  if(!raw)return
  let entry=cache.get(node)
  const old=entry?.[key],source=old?.output===raw?old.source:raw
  const output=translate(source)
  if(raw===output)return
  if(!entry)cache.set(node,entry={})
  entry[key]={source,output}
  if(key)node.setAttribute(key,output)
  else{
   const p=node.parentElement
   if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.value=p.value
   node.data=output
  }
 }
 const attrs=['title','aria-label','placeholder','label','data-caption']
 function scan(node){
  if(node.nodeType===3){if(node.parentElement&&!node.parentElement.closest(skip))apply(node,'');return}
  if(node.nodeType!==1||node.closest(skip))return
  for(const a of attrs)if(node.hasAttribute(a))apply(node,a)
  for(const child of node.childNodes)scan(child)
 }
 const observer=new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='childList')r.addedNodes.forEach(scan)
   else if(r.type==='attributes'){if(!r.target.closest(skip))apply(r.target,r.attributeName)}
   else scan(r.target)
  }
 })
 window.setGranLanguage=value=>{
  observer.disconnect()
  const previous=english
  english=value===1
  const lang=english?'en':'ru'
  document.documentElement.lang=lang
  window.chrome?.webview?.postMessage('tabs442:lang:'+lang)
  if(english||previous)scan(document.body)
  if(english)observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
 }
 for(const key of ['alert','confirm','prompt']){
  const original=window[key].bind(window)
  window[key]=(s,...args)=>original(typeof s==='string'?translate(s):s,...args)
 }
 let language=0
 try{language=JSON.parse(localStorage.settings428).language}catch{}
 window.setGranLanguage(language)
})()