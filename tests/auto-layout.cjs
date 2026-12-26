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
 const byId=id=>live.find(q=>q.id===id)
 const drive=[12,11,13,14,17,23,24].map(byId)
 assert(drive.every(q=>Math.abs(q.y+q.dy-drive[0].y-drive[0].dy)<1e-7))
 for(const [first,last,parent] of [[1,4,0],[6,7,5],[9,10,8],[19,22,18],[25,32,24]]){
  for(let id=first;id<=last;id++)assert.equal(byId(id).parent8,parent)
 }
 if(yaw===23){
  const first=byId(25)
  for(let id=26;id<=32;id++){
   const q=byId(id),u=q.x-first.x,v=q.y-first.y
   assert(Math.abs(u*(q.dy-first.dy)-v*(q.dx-first.dx))<1e-7,'Distorted fastener ring')
  }
 }
 for(const q of live)for(const z of live)if(q.id<z.id){
  assert(q.r+q.dx<z.l+z.dx||z.r+z.dx<q.l+q.dx||
    q.b+q.dy<z.t+z.dy||z.b+z.dy<q.t+q.dy,'Overlapping '+q.id+' & '+z.id+' at '+yaw+'/'+alt)
 }
}
// A row projected end-on must keep its order and pitch.
const pitch=Function(h.slice(h.indexOf('function interval9('),h.indexOf('function panelLayers8('))+'return pitch6')()
const row=Array.from({length:10},(_,i)=>({
 id:i,x:0,y:0,w:8,h:8,l:-4,r:4,t:-4,b:4,
 lo:[-4,-4,i*20],hi:[4,4,i*20+5],proj9:[[1,0,-4,4],[0,1,-4,4]]
}))
pitch(row,20,1,2,[0,0,1])
const gap=row[1].dy-row[0].dy
assert(Math.abs(gap)>8)
for(const q of row){
 assert.equal(q.dx,20)
 assert(Math.abs(q.dy-gap*q.id)<1e-6)
}
console.log('OK automatic layout and edge-on course pitch')
