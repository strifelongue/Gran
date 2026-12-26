// SPDX-License-Identifier: GPL-3.0-only
// Nominal radius, separate visible segments, projection and STEP units.
const fs=require('node:fs'),assert=require('node:assert/strict')
const text=fs.readFileSync('src/gran.html','utf8')
const {radii5,circles5,projectCircles5,roundEdge5}=Function(text.slice(text.indexOf('function radii5('),text.indexOf('async function exact003('))+';return {radii5,circles5,projectCircles5,roundEdge5}')()
const source=Buffer.from("#42=SI_UNIT(.MILLI.,.METRE.); #22=CIRCLE('Part',#23,2.6E0);")
assert.deepEqual(radii5(source),[2.6])
assert.deepEqual(radii5(Buffer.from("#22=CIRCLE('',#23,2.6);")),[])
for(const closed of [true,false]){
 const points=[0,0,0],idx=[],n=closed?120:30
 for(let k=0;k<(closed?n:n+1);k++){
  const a=Math.PI*k/60
  points.push(2.6*Math.cos(a),2.6*Math.sin(a),0)
 }
 for(let k=1;k<=n;k++)idx.push(0,k,closed&&k===n?1:k+1)
 const m={attributes:{position:{array:points}},index:{array:idx},brep_faces:[{first:0,last:n-1}]}
 const circles=circles5(m,[2.6])
 assert.equal(circles.length,1)
 assert.equal(circles[0].closed,closed)
 assert.equal(circles5(m,[2.61]).length,0)
 const mesh=Float64Array.from(idx.flatMap(k=>points.slice(3*k,3*k+3)))
 mesh.round5=circles
 for(const alt of [19,90]){
  const sin=Math.sin(alt*Math.PI/180),px=21
  const screen=([x,y])=>[14+px*(x+(closed?2.6:0)),14+px*sin*(2.6-y)]
  const lines=circles[0].edges.map(([a,b])=>[...screen(a),...screen(b)])
  const model={mm:{px},lines}
  lines.push([1,1,2,2])
  projectCircles5(mesh,{yaw:0,up:'Z',alt},model,[0,0,1])
  const loaded=JSON.parse(JSON.stringify(model))
  for(const path of lines.slice(0,-1)){
   const g=roundEdge5(loaded,path)
   assert.equal(g.r,2.6)
   assert.equal(g.closed,closed)
  }
  assert.equal(roundEdge5(loaded,lines.at(-1)),undefined)
  const altered=lines[0].slice()
  altered[0]+=1
  assert.equal(roundEdge5(loaded,altered),undefined)
 }
}
console.log('STEP nominal radii, oblique projection, arc and rim selection OK')