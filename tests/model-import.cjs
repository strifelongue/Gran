// SPDX-License-Identifier: GPL-3.0-only
// Build first, then run node tests/model-import.cjs from the project root.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL,fileURLToPath}=require('node:url')
const worker=path.resolve('dist/app/models/import.js')
if(!fs.existsSync(worker)){console.log('Build the application to exercise the model worker');process.exit(0)}
require('node:child_process').execFileSync('python',['tests/fixtures10.py'])
const messages=[]
// Emulate the browser environment used by the single-threaded IFC module.
global.self=global
global.window=global

global.location=pathToFileURL(worker)
global.postMessage=m=>messages.push(m)
global.fetch=async url=>{
 assert.equal(fileURLToPath(url),path.resolve('dist/app/models/lib/web-ifc.wasm'))
 return new Response(fs.readFileSync(fileURLToPath(url)),{headers:{'Content-Type':'application/wasm'}})
}
async function run(){
 await import(pathToFileURL(worker))
 for(const name of ['rack-binary.fbx','rack-ascii.fbx','rack.ifc']){
  const file=new Blob([fs.readFileSync('build/fixtures10/'+name)])
  const format=name.endsWith('.ifc')?'IFC':'FBX'
  messages.length=0
  const host=global.process
  try{
   if(format==='IFC')global.process=undefined
   await self.onmessage({data:{file,format}})
  }finally{global.process=host}
  const end=messages.at(-1)
  assert(!end.error,end.error)
  assert.deepEqual(end.bodies.map(z=>z.blockName),['Base','Clamp','Clamp'])
  assert.equal(new Set(end.ids).size,3)
  assert.equal(end.length,36*9)
  const data=messages.filter(m=>m.data).flatMap(m=>Array.from(m.data))
  const dimensions=[0,1,2].map(i=>{
   const a=data.filter((_,k)=>k%3===i)
   return Math.round(Math.max(...a)-Math.min(...a))
  })
  assert.deepEqual(dimensions.sort((a,b)=>a-b),[10,40,60])
  assert.equal(messages.find(m=>m.info10?.up).info10.up,format==='IFC'?'Y':'Z')
  console.log(name,'OK')
 }
 for(const format of ['IFC','FBX']){
  await self.onmessage({data:{file:new Blob([]),format}})
  assert(messages.at(-1).error.startsWith(format))
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
