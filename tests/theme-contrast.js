// SPDX-License-Identifier: GPL-3.0-only
// WebView regression probe. Invoke in an isolated UI test after loading gran.html.
// Uses computed colors, so specificity and inline overrides are tested too.
function themeProbe5(){
 const issues=new Map(),panels=new Set()
 let checked=0
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number)
 function lum(a){
  return a.slice(0,3).reduce((sum,c,j)=>sum+[.2126,.7152,.0722][j]*(c<=10?c/3294.6:Math.pow((c/255+.055)/1.055,2.4)),0)
 }
 const mix=(fg,bg,a)=>bg.map((c,i)=>c+(fg[i]-c)*a)
 const loc=el=>el.id||el.className||el.tagName
 function audit(root,name){
  if(!root)return
  panels.add(name||root.id)
  for(const el of root.querySelectorAll('*')){
   if(el.closest('style,script,svg,option,[hidden],.picture450,#page29,#sheet,#stage,.media452')||!el.getClientRects().length)continue
   const text=Array.from(el.childNodes).filter(t=>t.nodeType===3).map(t=>t.textContent).join('').trim()
   if(!text&&!el.matches('select,input[type=number],input[type=text],textarea'))continue
   const style=getComputedStyle(el)
   if(style.visibility!=='visible')continue
   const chain=[]
   for(let at=el;at;at=at.parentElement){
    const st=getComputedStyle(at),bg=rgb(st.backgroundColor)
    chain.push([bg,bg[3]??1,+st.opacity])
    if(bg.length===3&&+st.opacity===1)break
   }
   let base=[255,255,255],opacity=1
   for(const [bg,alpha,o] of chain.reverse()){base=mix(bg,base,alpha);opacity*=o}
   const ink=rgb(style.color)
   const a=lum(mix(ink,base,opacity*(ink[3]??1))),b=lum(base)
   const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
   const low=el.matches(':disabled')||parseFloat(style.fontSize)>=24?3:4.5
   checked++
   if(ratio<low){
    const id=[loc(el.parentElement),loc(el),ink.slice(0,3).join(','),base.map(Math.round).join(',')].join('/')
    issues.set(id,[text.slice(0,14),ratio.toFixed(2)])
   }
  }
 }
 // Mirror hover selectors in place while preserving specificity.
 const restore=[]
 function simulateHover(root,name){
  const visit=rules=>{
   for(const rule of rules){
    if(rule.selectorText?.includes(':hover')){
     const before=rule.selectorText
     restore.push(()=>rule.selectorText=before)
     rule.selectorText=before.replaceAll(':hover',':is(:hover,.probeHover5)')
    }else if(rule.cssRules)visit(rule.cssRules)
   }
  }
  if(!restore.length)for(const sheet of document.styleSheets)visit(sheet.cssRules)
  const controls=root.querySelectorAll('button,label,.r,.step450,tr,summary')
  controls.forEach(el=>el.classList.add('probeHover5'))
  try{audit(root,name)}finally{controls.forEach(el=>el.classList.remove('probeHover5'))}
 }
 return {audit,simulateHover,finish(){
  for(const reset of restore)reset()
  return {checked,panels:panels.size,issues:[...issues]}
 }}
}