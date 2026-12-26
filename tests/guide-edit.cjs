// SPDX-License-Identifier: GPL-3.0-only
// Run from the repository root with node tests/guide-edit.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('src/gran.html','utf8')
function get(a,b){
 const i=h.indexOf('function '+a+'('),j=h.indexOf(b,i)
 assert(i>=0&&j>i,a)
 return Function(h.slice(i,j)+';return '+a)()
}
const tip=get('guidePointE','function linkEndsE')
const p={scale:2,parts:[{id:2,box:[20,40,120,90]},{id:4,box:[500,0,510,10]}]}
const v=tip(p,[2,105,82],true)
assert.deepEqual(tip(p,v),[2,105,82])
const other=tip(p,[4,505,4],true)
p.parts[0].box=[30,35,130,85]
assert.deepEqual(tip(p,v),[2,115,77])
assert.deepEqual(tip(p,other),[4,505,4])
p.scale*=2
for(const z of p.parts)z.box=z.box.map(k=>k*2)
assert.deepEqual(tip(p,v),[2,230,154])
const clip=get('clipFillE','function detail004')
const square=[-4,-4,4,-4,4,4,-4,4,-4,-4]
assert.equal(clip(square,10,10,1,1,false,740),undefined)
for(const quad of [false,true]){
 const ring=clip(square,0,0,1,2,quad,370)
 assert(ring.length>=10)
 for(let i=0;i<ring.length;i+=2){
  const x=ring[i]-750,y=ring[i+1]-750
  assert(Math.abs((quad?Math.max(Math.abs(x),Math.abs(y)):Math.hypot(x,y))-740)<.001)
 }
 assert.deepEqual(clip(square,0,0,.1,2,quad,370),square.map(x=>750+x*37))
}
const i=h.indexOf('window.axisDragE=')
const drag=Function('window','$',h.slice(i,h.indexOf(';(()=>',i))+';return window.axisDragE')({},()=>({checked:true}))
assert.deepEqual(drag(-5,4,{}),[-5,0])
assert.deepEqual(drag(3,-9,{}),[0,-9])
assert.deepEqual(drag(-5,4,{shiftKey:true}),[-5,4])
const spread=get('spread004','function lineStyle004')
const parts=[],vertices=[],owners=[]
function body(x,y,z,w,d,h){
 parts.push({})
 vertices.push(x,y,z,x+w,y+d,z,x,y,z+h)
 owners.push(parts.length)
}
for(const y of [0,450]){
 body(0,y,0,50,50,2850)
 for(let j=0;j<5;j++)body(50,y-60,200+j*600,30,170,50)
}
const mesh=Object.assign(Float64Array.from(vertices),{bodies003:parts,bodyIds003:owners})
for(const yaw of [32,68,130,-50]){
 const result=spread({mesh,params:{up:'Y',alt:24,yaw}})
 for(const z of result.live.filter(q=>q.id%6)){
  const r=result.live.find(q=>q.id===z.id-z.id%6)
  assert(Math.hypot(z.dx-r.dx,z.dy-r.dy)>50)
 }
}
const {repeats6,trailsE}=Function(h.slice(h.indexOf('function guidePointE('),h.indexOf('async function renderExplosionE('))+'return {repeats6,trailsE}')()
const panel={scale:1,parts:[],names:[],linksE:[]}
for(let i=0;i<20;i++){
 const x=(i%2)*100,y=Math.floor(i/2)*50
 panel.parts.push({id:i,layer:i%2,box:[x,y,x+10,y+10]})
 panel.names.push((i%2?'Rail':'Tile')+'.'+String(i).padStart(3,'0'))
 if(i%2)panel.linksE.push([[i-1,0,0],[i,0,0]])
}
panel.repeats6=repeats6(panel)
assert.equal(panel.repeats6.length,8)
const count=()=>trailsE(panel,{s:1,a:126,b:126,rows:[]}).length
const all=count()
panel.sparse6=true
const reduced=count()
assert(reduced>0&&reduced<all)
panel.linksE.push([[1,0,0],[18,0,0]])
assert(count()>reduced)
panel.sparse6=false
assert(count()>all)
console.log('Guide rebinding, repeated guides, spacing, axis override, circular and square fills, and rail brackets OK')
