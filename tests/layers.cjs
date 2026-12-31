// SPDX-License-Identifier: GPL-3.0-only
// Regression tests for sheet layers, named block definitions and Escape.
const fs=require('node:fs'),assert=require('node:assert/strict')
const root=require('node:path').join(__dirname,'../src/')
const html=fs.readFileSync(root+'gran.html','utf8'),js=fs.readFileSync(root+'layers47.js','utf8')
function part(s,start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a)
 assert(a>=0&&b>a,start)
 return s.slice(a,b)
}
const core=Function([
 part(html,'const baseLayer47=','function paper47('),
 part(html,' const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>',' const obj=(v,k='),
 part(html,' function mapped(o,fn)',' function transform(q)'),
 part(js,'function styled47(','function defaultPen47('),
 part(js,'function cleanName47(','function renderCatalog47('),
 part(js,'function basis47(','function unpack47('),
 part(js,'function placeRows47(','function place47('),
 `let serial=0,placement47=null
 const books47=()=>[B],share47=(l,d)=>B.blocks47=d
 const B={draw47:[]},id47=()=>String(++serial),current47=()=>baseLayer47,say47=x=>x
 const data=()=>B.draw47,definitions47=()=>B.blocks47||[],commit=out=>B.draw47=out
 return {B,baseLayer47,styled47,cleanName47,selectPaths47,newInstances47,makeBlock47,placeRows47,mapped}`
].join('\n'))()
const {B,baseLayer47,styled47,cleanName47,selectPaths47,newInstances47,makeBlock47,placeRows47,mapped}=core
const pen={...baseLayer47,id:'x',name:'Оси',type:'axis',c:'#551299',w:.5}
const line={k:'edge',v:[10,20,20,20],c:'#000000',w:.35,stroke004:'solid'}
B.layers47=[baseLayer47,pen]
assert.throws(()=>cleanName47(' ОСИ ',B.layers47))
assert.equal(styled47(line,pen,1).c,line.c)
assert.equal(styled47(line,pen,1).w,.5)
assert.equal(styled47(line,pen,2).w,.35)
assert.equal(styled47(line,pen).stroke004,'axis')
B.draw47=[styled47(line,baseLayer47),styled47({...line,v:[10,20,10,26]},baseLayer47)]
makeBlock47({name:'Узел',rows:B.draw47},[10,20])
const d=B.blocks47[0]
const pair=placeRows47(d,[30,60],[0,-2,2,0],pen)
B.draw47.push(...pair)
assert.deepEqual(pair[0].v,[30,60,30,40])
assert.deepEqual(selectPaths47(B,[pair[0]]),pair)
const copy=newInstances47(pair.map(o=>mapped(o,p=>[p[0]+5,p[1]+7])))
assert.notEqual(copy[0].instance47,pair[0].instance47)
assert.equal(copy[0].instance47,copy[1].instance47)
B.draw47.push(...copy)
const update={prior:d,name:d.name,rows:[line]}
B.draw47.push(line)
for(const key of ['hidden','locked']){
 pen[key]=true
 assert.deepEqual(selectPaths47(B,[pair[0]]),[])
 assert.throws(()=>makeBlock47(update,[10,20]))
 pen[key]=false
}
makeBlock47(update,[10,20])
assert.equal(B.draw47.length,4)
assert.deepEqual(B.draw47[2].v,[35,67,35,47])
assert.equal(B.draw47[2].layer47,pen.id)
const dialog29=new EventTarget()
dialog29.open=true
Function('dialog29','document',part(html,'// Never let WebView','let cancel=dialog29.oncancel'))(dialog29,{querySelector:()=>null})
for(let i=0;i<4;i++){
 const e=new Event('keydown',{cancelable:true})
 e.key='Escape'
 assert.equal(dialog29.dispatchEvent(e),false)
 assert.equal(dialog29.dispatchEvent(new Event('cancel',{cancelable:true})),false)
}
console.log('Layer overrides, grouped picking, locked references, block matrices, redefinition and Escape OK')