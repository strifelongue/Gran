// SPDX-License-Identifier: GPL-3.0-only
// Run from the repository root with node tests/derived-views.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('src/gran.html','utf8')
function get(a,b){
 const i=h.indexOf('function '+a+'('),j=h.indexOf('function '+b+'(',i)
 assert(i>=0&&j>i,a)
 return h.slice(i,j)
}
const spread=Function(get('spread004','lineStyle004')+';return spread004')()
const tri=[0,0,0,2,3,1,1,-1,4]
for(const up of ['X','Y','Z'])for(const [yaw,alt] of [[0,0],[90,0],[180,0],[270,0],[0,90],[0,-90],[41.2,-26]]){
 const mesh=Float64Array.from([...tri,...tri,...tri])
 mesh.faces=[1,2,3];mesh.bodies003=[{},{},{}]
 const o={mesh,owner004:[0,1,2,3],params:{up,yaw,alt}}
 const result=spread(o)
 assert.equal(result.live.length,3)
 for(let i=0;i<27;i++)assert.equal(mesh[i],tri[i%9])
 for(let i=0;i<27;i+=9)for(let k=3;k<9;k++)
  assert(Math.abs(result.mesh[i+k]-result.mesh[i+k%3]-tri[k])<1e-8)
 for(let a of result.live)for(let b of result.live)if(a!==b)
  assert(Math.abs(a.dx-b.dx)>a.w||Math.abs(a.dy-b.dy)>a.h)
}
const crop=Function(get('segclip','trim')+get('crop004','border004')+';return crop004')()
assert.deepEqual(crop(-5,0,5,0,2,false),[-2,0,2,0])
assert.deepEqual(crop(-5,-5,5,5,2,true),[-2,-2,2,2])
assert.equal(crop(-5,3,5,3,2,false),null)
const hit=Function(get('cropTips004','detail004')+';return cropTips004')()
const mm={owner004:[0,1,2],a:0,b:0,s:1,rows:[[0,5,1,5,8,2]]}
assert.equal(hit(mm,128,126.5,1,false).size,1)
assert.equal(hit(mm,131,126.5,2,true).size,2)
const B={c:[1],f:{name:'First'}},sheet={b:{c:[2],f:{code:'R-1',stage:'Р'}}}
const link=Function('B','list36',get('eskd5','custom5')+get('linked004','coverPage445')+';return linked004')(B,[{b:B},sheet])
assert.equal(link('kind'),'Р')
assert.equal(link('code'),'R-1')
sheet.b.f.code='R-2'
assert.equal(link('code'),'R-2')
B.c=[1,4,1,5]
assert.equal(link('code'),'R-2')
assert.equal(link('kind'),'Р')
B.overrides004={code:true}
assert.equal(link('code'),undefined)
const vector=Function(get('stroke004','spread004')+get('vector47','paper47')+';return vector47')()
for(let k of ['edge','axis','rect47','circ','arc']){
 const o={k,w:.3,v:[1,2,3,4],stroke004:'dash'}
 assert(vector(o).includes('stroke-dasharray="4 2"'))
 o.stroke004='solid';assert(!vector(o).includes('stroke-dasharray'))
}
console.log('21 camera poses, rigid offsets, crop boundaries, visible IDs, live stamp and line types OK')