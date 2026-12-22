// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/mesh-groups.cjs. Includes interleaved triangles,
// coincident instances, edge vs. vertex contact and multiple worker blocks.
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
const extract=(a,b)=>source.slice(source.indexOf('function '+a+'('),source.indexOf(b,source.indexOf('function '+a+'(')))
let result
const finish=new Function('postMessage',extract('finishSoup003','async function parseObj410')+';return finishSoup003')(msg=>{if(msg.length)result=msg})
const subset=new Function(extract('selectedMesh003','const soupPick003=')+';return selectedMesh003')()
const face=[0,0,0,1,0,0,0,1,0]
const second=[-0,1,0,1,0,0,1,1,0]
const shifted=face.map((x,i)=>i%3===2?x+1e-10:x)
const touch=[1,1,0,2,1,0,2,2,0]
const input=[face,shifted,second,touch,face,second]
const blocks=[Float64Array.from(input.slice(0,2).flat()),Float64Array.from(input.slice(2).flat())]
finish(blocks,54,[null,['Frame','Left'],['Frame','Right']],Uint32Array.from([1,1,1,1,2,2]),false)
assert.deepEqual([...result.ids],[1,2,1,3,4,4])
const full={length:54,blocks410:blocks,bodyIds003:result.ids,parts003:result.parts}
for(let mask=0;mask<16;mask++){
 const enabled=result.bodies.map((_,i)=>Boolean(mask&(1<<i)))
 const part=subset(full,result.bodies,enabled)
 const indices=input.map((_,i)=>i).filter(i=>enabled[result.ids[i]-1])
 assert.deepEqual(part.blocks410.flatMap(b=>Array.from(b)),indices.flatMap(i=>input[i]))
 assert.deepEqual([...part.parts003],indices.map(i=>result.parts[i]))
 assert.deepEqual([...part.bodyIds003],indices.map(i=>result.ids[i]))
}
const grid=new Float64Array(200*200*18)
for(let i=0;i<40000;i++)for(let j=0;j<18;j++){
 const v=(j<9?face:second)[j%9]
 grid[i*18+j]=v+(j%3===0?i%200:j%3===1?Math.floor(i/200):0)
}
finish([grid],grid.length,[],null,true)
assert.equal(result.bodies.length,1)
console.log('OBJ/STL: 16 combinations, overlapping groups, exact edge contact and 80,000 triangles OK')
