// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/glb.cjs [optional output GLB for local integration tests].
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const source=fs.readFileSync(path.join(__dirname,'../src/gran.html'),'utf8')
function fn(name){
 const i=source.indexOf('function '+name+'(')
 return source.slice(i,source.indexOf('\n}',i)+2)
}
async function load(data){
 const messages=[],read=new Function('postMessage',fn('finishSoup003')+'\n'+fn('readBytes10')+'\nasync '+fn('parseGLB003')+'\nreturn parseGLB003')(v=>messages.push(v))
 await read(new Blob([data]))
 return {data:messages.filter(x=>x.data).flatMap(x=>[...x.data]),...messages.at(-1)}
}
const buffer=Buffer.alloc(8*16+72)
for(let i=0;i<8;i++)for(let j=0;j<3;j++)buffer.writeFloatLE((i>>j&1)*.125,i*16+j*4)
;[0,2,1,1,2,3,4,5,6,6,5,7,0,1,4,4,1,5,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,5,3,7].forEach((v,i)=>buffer.writeUInt16LE(v,128+i*2))
const gl={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[
 {name:'Сборка',children:[1,2],translation:[1,0,0]},
 {name:'Корпус',mesh:0},{name:'Крышка',mesh:0,translation:[0,.16,0],scale:[1,.2,1]},
 {mesh:0}
],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],
 buffers:[{byteLength:200}],bufferViews:[{buffer:0,byteLength:128,byteStride:16},{buffer:0,byteOffset:128,byteLength:72}],
 accessors:[{componentType:5126,count:8,type:'VEC3',bufferView:0},{componentType:5123,count:36,type:'SCALAR',bufferView:1}]}
function glb(gl){
 const raw=Buffer.from(JSON.stringify(gl)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32)
 raw.copy(json)
 const header=(...a)=>{const b=Buffer.alloc(4*a.length);a.forEach((v,i)=>b.writeUInt32LE(v,i*4));return b}
 return Buffer.concat([header(0x46546c67,2,28+json.length+buffer.length,json.length,0x4e4f534a),json,header(buffer.length,0x004e4942),buffer])
}
async function test(){
 const file=glb(gl),p=await load(file)
 if(process.argv[2])fs.writeFileSync(process.argv[2],file)
 assert.equal(p.length,216,p.error)
 assert.deepEqual(p.bodies.map(z=>[z.layer,z.blockName,z.n]),[['Сборка','Корпус',12],['Сборка','Крышка',12]])
 assert.deepEqual(p.data.slice(0,9),[1000,0,0,1000,125,0,1125,0,0])
 assert.equal(Math.max(...p.data.filter((_,i)=>i%3===1)),185)
 const primitive=gl.meshes[0].primitives[0]
 gl.nodes[0].children=[1]
 gl.nodes[1].matrix=[1,0,0,0,0,0,1,0,0,-1,0,0,0,1,0,1]
 assert.deepEqual((await load(glb(gl))).data.slice(0,6),[1000,1000,0,1000,1000,125])
 delete primitive.indices
 for(const mode of [5,6]){primitive.mode=mode;assert.equal((await load(glb(gl))).length,54)}
 gl.extensionsRequired=['KHR_draco_mesh_compression']
 assert.match((await load(glb(gl))).error,/draco/)
 assert.match((await load(file.subarray(0,file.length-2))).error,/GLB/)
 console.log('GLB scene, instances, groups, mm, matrix, strips, fans, compression and truncation checks OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
