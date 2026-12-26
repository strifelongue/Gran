// SPDX-License-Identifier: GPL-3.0-only
// Exercise the real automatic layout on the bundled geometry, without
// copying the saved illustration's offsets or reusing its part rectangles.
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('src/gran.html','utf8')
function get(a,b){
 const i=h.indexOf('function '+a+'('),j=h.indexOf('function '+b+'(',i)
 assert(i>=0&&j>i,a)
 return Function(h.slice(i,j).replace(/async\s*$/,"")+';return '+a)()
}
const spread=get('spread004','lineStyle004')
const model=JSON.parse(fs.readFileSync('examples/K-01.gran','utf8')).album36.others[0].model
const {data,count,params}=model.sourceE,names=model.partsE.names
const raw=require('node:zlib').gunzipSync(Buffer.from(data,'base64'))
const mesh=new Float64Array(raw.buffer,raw.byteOffset,count*9)
mesh.bodyIds003=new Uint32Array(raw.buffer,raw.byteOffset+count*72,count)
mesh.bodies003=names.map(()=>({}))
for(const [yaw,alt] of [[23,19],[0,0],[90,0],[0,90],[0,-90],[-48,28]]){
 const input={mesh,params:{...params,yaw,alt},names004:names}
 const {live}=spread(input)
 assert.equal(live.length,34)
 const offsets=parts=>parts.map(p=>[p.id,p.dx,p.dy])
 assert.deepEqual(offsets(live),offsets(spread(input).live))
 for(const q of live)for(const z of live)if(q.id<z.id){
  assert(q.r+q.dx<z.l+z.dx||z.r+z.dx<q.l+q.dx||
    q.b+q.dy<z.t+z.dy||z.b+z.dy<q.t+q.dy,'Overlapping '+q.id+' & '+z.id+' at '+yaw+'/'+alt)
 }
}
console.log('OK automatic layout')
