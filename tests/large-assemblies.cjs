// SPDX-License-Identifier: GPL-3.0-only
// Run from the repository root with node tests/large-assemblies.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const text=fs.readFileSync('src/gran.html','utf8')
function block(start,end){
 const a=text.indexOf(start),b=text.indexOf(end,a+1)
 assert(a>=0&&b>a,start)
 return text.slice(a,b)
}
const spread=Function(block('function spread004(','function lineStyle004(')+'return spread004')()
const mesh=new Float64Array(4006*9),names=[],owner=[0]
mesh.bodies003=[];mesh.faces=new Uint32Array(4006)
for(let i=0;i<4006;i++){
 const large=i<2,d=large?100:1,x=large?i*110:i===2?10:23000+i*2
 mesh.set([x,0,0,x+d,1,d,x,d,1],i*9)
 mesh.faces[i]=i+1
 names.push(large?'Рама':'Шайба')
 mesh.bodies003.push({blockName:names[i]});owner.push(i+1)
}
const obj={mesh,owner004:owner,names004:names,params:{up:'Z',yaw:32,alt:24,crease:28}}
for(const direction of ['screen','reverse']){
 const out=spread(obj,1,{},direction)
 assert.equal(out.live.length,4006)
 const rack=out.live.filter(q=>q.loose6)
 assert.equal(rack.length,4003)
 assert(!rack.some(q=>q.id===2))
 const positions=new Set(rack.map(q=>[q.x+q.dx,q.y+q.dy].map(x=>x.toFixed(5)).join(',')))
 assert.equal(positions.size,rack.length)
 assert(rack.every(q=>Math.abs(q.x+q.dx)<1000))
 assert.equal(mesh[27],23006)
}
const {bindExplosionE,sourceE}=Function('window','b64','bytes','const meshesE=new WeakMap();'+
 block('async function bindExplosionE(','// Transfer a painted region')+'return {bindExplosionE,sourceE}')(
 globalThis,a=>Buffer.from(a).toString('base64'),s=>Buffer.from(s,'base64'))
;(async()=>{
 const model={partsE:{names}}
 await bindExplosionE(model,obj)
 const reload=()=>sourceE(JSON.parse(JSON.stringify(model)))
 const restored=await reload()
 assert.deepEqual(restored.mesh.faces,mesh.faces)
 assert.deepEqual(Array.from(restored.mesh),Array.from(mesh))
 assert.deepEqual(Array.from(restored.owner004),owner)
 model.sourceE.count++
 await assert.rejects(reload,/Неполная/)
 console.log('4006 bodies, rack separation, lossless compressed project verified')
})().catch(err=>{console.error(err);process.exitCode=1})