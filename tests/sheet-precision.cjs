// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function block(a,b){
 const start=html.indexOf('function '+a+'('),end=html.indexOf('function '+b+'(',start)
 assert(start>=0&&end>start)
 return html.slice(start,end)
}
const check=Function(block('checkDrawingPaths10','inputProject')+'return checkDrawingPaths10')()
const poly=[1,1,1,2,2,2,1,1]
const model={
 cad46:{pens:[['0','auto',10,'Continuous',[],1]],hidden:[]},
 solid45:[[poly]],notes48:[{pen:0,parts:[{pen:0,paths:[poly]}]}]
}
check({}, {})
check(model,{draw47:[{v:poly,ctr:[1,2],holes:[poly]}]})
assert.throws(()=>check({...model,solid45:[[[0,0,null,1]]]}),/CAD/)
assert.throws(()=>check({...model,cad46:{pens:[]}}),/CAD/)
assert.throws(()=>check({...model,notes48:[{pen:1,parts:[]}]}),/CAD/)
for(const shape of [{v:[1,1,2]},{v:poly,ctr:[0]},{v:poly,holes:[[0,1,2,null]]}])
 assert.throws(()=>check(null,{draw47:[shape]}),/эскиза/)

// A file acknowledgement applies only to the revisions sent to the writer.
const respond=Function('rev','sheet',`
 let changed=false,savedRev=0,cursor=0,historyList=[{rev}],outputRevision=1,removed=false
 const window={chrome:{webview:{}},rev29:sheet,saved29:2,recovery430:{manual(){removed=true}}}
 const hint={open:true},$=()=>hint,status=()=>{}
 ${block('saved','save')}
 saved('gran')
 return [changed,window.dirty29,removed,hint.textContent]
`)
assert.deepEqual(respond(1,2),[false,false,true,'Проект сохранён'])
assert.deepEqual(respond(2,2),[true,false,false,'Файл записан. Остались несохранённые изменения'])
assert.deepEqual(respond(1,3),[false,true,false,'Файл записан. Остались несохранённые изменения'])

const move=Function('A','B','H','clamp','shift34',block('movePaper10','move34')+'return movePaper10')(
 [20,5,390,287],{c:[2,0,0,0]},297,(v,l,h)=>Math.max(l,Math.min(v,h)),
 (d,x,y)=>{d.dx=x*390;d.dy=y*287})
const group={rows:[[{},.5,.5],[{},1,.75]]}
move(group,.1,-10)
assert.equal(group.dx,0)
assert.equal(group.dy,-10)
move(group,-.1,1)
assert(Math.abs(group.dx+.1)<1e-10)
assert.equal(group.dy,1)
console.log('CAD and sketch integrity, save revisions and paper movement OK')
