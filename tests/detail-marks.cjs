// SPDX-License-Identifier: GPL-3.0-only
// Paper-space dimensions, symbols and escaping for drawing and PDF output.
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
const ctx={save(){},restore(){},measureText:s=>({width:s.length*60,actualBoundingBoxAscent:72})}
const symbols=Function('$','face30','slant32','esc29','clamp',
 src.slice(src.indexOf('const tolerances5='),src.indexOf('let placing5'))+
 'return {markSize5,symbolSvg5,tolerances5}')(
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
console.log('OK',variants.length,'detail symbols, sizes and leader directions')