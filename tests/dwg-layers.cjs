// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/dwg-layers.cjs. No drawing or installed CAD required.
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const source=readFileSync(join(__dirname,'../src/gran.html'),'utf8')
const extract=source.slice(source.indexOf('function subsetDWG003('),source.indexOf('function layersDWG003('))
const subset=new Function(extract+';return subsetDWG003')()
const full=Float64Array.from({length:36},(_,i)=>1234567.890123+i/77)
full.faces=new Uint32Array([1,2,2,3])
full.dwg003={count:3,faces:3,n:4}
const original=full.slice()
const bodies=['frame','panel','frame'].map((layer,i)=>({
 layer,handle:i===1?'AB':'CD',start:[0,1,3][i],n:i===1?2:1,faces:1,partial:0,approx:0
}))
const select=(...flags)=>subset(full,bodies,Uint8Array.from(flags))
for(let mask=0;mask<8;mask++){
 const enabled=bodies.map((_,i)=>Boolean(mask&(1<<i)))
 const part=select(...enabled)
 const indices=[0,1,2,3].filter(i=>enabled[full.faces[i]-1])
 assert.deepEqual([...part.faces],indices.map(i=>full.faces[i]))
 assert.deepEqual([...part],indices.flatMap(i=>[...original.slice(i*9,i*9+9)]))
 assert.equal(part.dwg003.count,enabled.filter(Boolean).length)
 assert.equal(part.dwg003.n,indices.length)
}
assert.equal(select(1,1,1),full)
assert.equal(select(1,0,1).dwg003.layers.frame,2)
assert.deepEqual(full.slice(),original)
console.log('DWG visibility: all 8 combinations OK, exact coordinates, repeated instances, original face IDs')
