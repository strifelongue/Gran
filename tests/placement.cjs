// SPDX-License-Identifier: GPL-3.0-only
// Run from the repository root with node tests/placement.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('src/gran.html','utf8')
function get(a,b){
 const i=h.indexOf('function '+a+'('),j=h.indexOf('function '+b+'(',i)
 assert(i>=0&&j>i,a)
 return Function(h.slice(i,j).replace(/async\s*$/,"")+';return '+a)()
}
const spaces=get('spaces005','position005')
const sheet=[10,10,390,220],blocks=[[90,10,150,210],[210,25,240,160],[345,130,380,210]]
const free=spaces(sheet,blocks)
assert(free.some(([x,y,u,v])=>x===240&&y===10&&u===345&&v===220))
assert.deepEqual(spaces(sheet,[sheet]),[])
for(const [x,y,u,v] of free){
 assert(x>=10&&y>=10&&u<=390&&v<=220)
 for(const [a,b,c,d] of blocks)assert(x>=c||y>=d||u<=a||v<=b)
}
const labels=get('simpleLabels005','bbox')
const names=['Профиль_L20','Профиль_L20.001','Профиль_L20.002','Document.111','Планка_M21.05Z','М18.053']
const items=names.map((text,id004)=>({text,id004,extra:[[0,1]]}))
assert.deepEqual(labels(items,names,8).map(n=>n.text),['Профиль L20','№ 4','Планка M21.05Z','М18.053'])
assert.equal(labels(items,names,1,[{id004:2},{id004:3}])[0].raw005,'Планка_M21.05Z')
assert.deepEqual(items.map(i=>i.text),names)
const spread=get('spread004','lineStyle004')
const v=[],meta=[]
for(let z of [0,2,4,6])for(let x=0;x<8;x++){
 v.push(x,0,z,x+.9,0,z,x+.9,60,z)
 meta.push({})
}
const mesh=Float64Array.from(v)
mesh.bodies003=meta
mesh.bodyIds003=meta.map((_,i)=>i+1)
for(const up of ['X','Y','Z'])for(const [yaw,alt] of [[0,0],[90,0],[0,90],[0,-90],[35,-24]]){
 const pack=spread({mesh,params:{up,yaw,alt}})
 const offset=spread({mesh,params:{up,yaw,alt}},1,{9:[2,-3]})
 for(let [i,p] of pack.live.entries()){
  assert.equal(offset.live[i].dx,p.dx+(p.id===9?2:0));assert.equal(offset.live[i].dy,p.dy-(p.id===9?3:0))
 }
 assert.equal(pack.live.length,32)
 assert.equal(new Set(pack.live.map(q=>q.layer005)).size,4)
 // Every body has a mating endpoint. The same pair is drawn only once.
 const endpoints=new Set(pack.bridges.flat().map(p=>p[0]))
 assert.equal(endpoints.size,meta.length)
 assert(pack.bridges.length<=meta.length)
 assert(pack.bridges.flat().every(p=>p.every(Number.isFinite)))
 // Test separation of the actual projected triangles, including tilted beams
 // whose axis-aligned bounding rectangles can overlap.
 const r=yaw*Math.PI/180,e=alt*Math.PI/180
 const project=({id})=>[0,3,6].map(k=>{
  const j=id*9+k,[a,b,c]=pack.mesh.slice(j,j+3)
  const [x,y,z]=up==='X'?[-c,b,a]:up==='Y'?[a,-c,b]:[a,b,c]
  return [x*Math.cos(r)+y*Math.sin(r),(x*Math.sin(r)-y*Math.cos(r))*Math.sin(e)-z*Math.cos(e)]
 })
 function apart(a,b){
  const axes=[[1,0],[0,1]]
  for(const p of [a,b])for(const [i,[x,y]] of p.entries()){
   const [u,v]=p[(i+1)%3]
   axes.push([y-v,u-x])
  }
  return axes.some(([u,v])=>{
   const dot=([x,y])=>x*u+y*v
   return Math.max(...a.map(dot))+1e-8<Math.min(...b.map(dot))||Math.max(...b.map(dot))+1e-8<Math.min(...a.map(dot))
  })
 }
 for(const a of pack.live)for(const b of pack.live){
  if(Math.floor(a.id/8)===Math.floor(b.id/8)){
   assert.equal(a.dx,b.dx);assert.equal(a.dy,b.dy)
  }else assert(apart(project(a),project(b)))
 }
 assert.deepEqual([...mesh],v)
}
// The depth axis here is Z. With X up and yaw 180 it projects right.
const frame={mesh,params:{up:'X',yaw:180,alt:0}}
const ordered=direction=>spread(frame,1,{},direction).live.filter(q=>q.id%8===0)
  .sort((a,b)=>a.layer005-b.layer005).map(q=>q.id)
assert.deepEqual(ordered('screen'),[0,8,16,24])
assert.deepEqual(ordered('reverse'),[24,16,8,0])
frame.params={up:'Z',yaw:0,alt:90}
assert.deepEqual(ordered('front'),[24,16,8,0])
frame.params.alt=-90
assert.deepEqual(ordered('front'),[0,8,16,24])
const pick=get('inWindowE','arrangeE')
const m={partsE:{parts:[{id:0,box:[126,126,129,130]},{id:1,box:[130,126,133,130]}]},
 pickE:{a:0,b:0,s:1,owner004:[1,2],rows:[[0,3,0,4,7,1]]}}
assert.deepEqual([...pick(m,[125,125,131,131],false)],[0])
assert.deepEqual([...pick(m,[125,125,131,131],true)],[0,1])
assert.deepEqual([...pick(m,[129,126,130,127],true)],[])
const code=h.slice(h.indexOf('window.strokes28='),h.indexOf("$('bar25').insertAdjacentHTML",h.indexOf('window.strokes28=')))
const strokes=Function('window',code+';return window.strokes28')({})
for(const weight of [.5,2.1,6]){
 let value
 strokes({opts:{weight},model:{lines:[[1,2,3,4]]}},true,(p,f,c,w)=>value=w)
 assert.equal(value,weight)
}
console.log('Free areas, grouped labels, layer separation at 15 angles and contour widths OK')
