// SPDX-License-Identifier: GPL-3.0-only
// Paper-space dimensions, symbols and escaping for drawing and PDF output.
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
const ctx={save(){},restore(){},measureText:s=>({width:s.length*60,actualBoundingBoxAscent:72})}
const symbols=Function('$','face30','slant32','esc29','clamp',
 src.slice(src.indexOf('const tolerances5='),src.indexOf('let placing5'))+
 'return {markSize5,symbolSvg5,tolerances5,kmdNote6}')(
 ()=>({getContext:()=>ctx}),()=>'',()=>'',s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'),(x,a,b)=>Math.max(a,Math.min(x,b)))
const variants=[
 {kind:'datum'},
 ...[0,1,2].map(method=>({kind:'rough',method,process:'<test>'})),
 ...symbols.tolerances5.map((_,type)=>({kind:'tol',type,bases:['А','Б']}))
]
for(const mark5 of variants){
 const n={mark5,h:3.5,text:mark5.kind==='datum'?'А':mark5.kind==='rough'?'Ra 1,6':'0,02',k:1}
 const {w,b}=symbols.markSize5(n)
 const twice=symbols.markSize5({...n,h:7})
 assert(w>0&&b>0&&twice.w===2*w&&twice.b===2*b)
 for(const edit of [false,true])for(const a of [10,100]){
  const svg=symbols.symbolSvg5(n,3,40,40,'#000000',edit,a,15)
  assert(!/NaN|undefined|<test>/.test(svg))
  assert.equal(svg.includes('data-note="3"'),edit)
  assert(svg.includes(n.text))
  if(mark5.kind==='rough')assert(svg.includes('&lt;test&gt;'))
 }
}
const kmd=[
 {joint:'У2',leg:'5',seam:'60',pitch:'120',loop:true,site:true,below:true},
 {hardware:'Заклёпка',dia:'4.8',len:'12',qty:'8',spec:'<test>'},
 {hole:'Продолговатое',slot:'22',width:'14',count:'4',step:'40'},
 {tag:'КР-1',profile:'Уголок',steel:'С245',cut:'315',pieces:'2'}
]
kmd.forEach((data,i)=>{
 const n={...symbols.kmdNote6(i,data),h:3.5}
 assert.equal(n.error,'')
 assert(n.text.includes(['△5','⌀4,8×12','14×22','КР-1'][i]))
 const {w,b}=symbols.markSize5(n)
 assert(w>0&&b>0)
 for(const a of [10,200]){
  const svg=symbols.symbolSvg5(n,2,40,40,'#000000',true,a,15)
  assert(!/NaN|undefined|<test>/.test(svg))
  assert(svg.includes('data-note="2"'))
  assert(svg.includes(['<circle','&lt;test&gt;','Шаг 40 мм','L=315'][i]))
 }
})
assert(symbols.kmdNote6(0,{...kmd[0],pitch:'30'}).error)
assert(symbols.kmdNote6(1,{...kmd[1],qty:'2.5'}).error)
assert(symbols.kmdNote6(2,{...kmd[2],slot:'12'}).error)
assert(symbols.kmdNote6(3,{...kmd[3],tag:''}).error)
console.log('OK',variants.length,'detail symbols, KMD marks, sizes and leader directions')
