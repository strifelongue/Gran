// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const records=new Map(),jobs=new Set(),prefs={enabled:true,limit:20},stats={}
let epoch=0,errors=0
const digest=a=>require('crypto').createHash('sha256').update(new Uint8Array(a)).digest('hex')
const ctx={prefs,stats,crypto:require('crypto').webcrypto,Blob,Response,CompressionStream,DecompressionStream,TextDecoder,TextEncoder,Float64Array,Uint32Array,indexedDB:{},jobs,MiB:1048576,block429:50,epoch:()=>epoch,digest,textHash:s=>digest(Buffer.from(s)),error:()=>errors++,get:k=>records.get(k),catalog:async(op,x)=>{
 assert.equal(op,'store');if(x.when!==epoch)return {}
 records.set(x.key,x.record)
 return {stored:true}
}}
vm.runInNewContext(fs.readFileSync('src/stepCache70.js','utf8'),ctx)
;(async()=>{
 const input=Uint8Array.of(12,65,123).buffer
 const mesh=Float64Array.from([1/3,1e-19,9,2,4,0,-0,1e9,Math.PI])
 Object.assign(mesh,{faces:Uint32Array.of(7),total:1,bodies003:[{name:'Профиль № 1',faces:1}],round5:[{r:.003}]})
 const lookup=signal=>ctx.stepLookup70(input,signal)
 const key=await lookup()
 assert.ok(key.key&&!key.mesh)
 ctx.stepStore70(key,mesh)
 await Promise.all(jobs)
 const got=(await lookup()).mesh
 assert.deepEqual([...got],[...mesh])
 assert.deepEqual([...got.faces],[...mesh.faces])
 assert.deepEqual(JSON.parse(JSON.stringify(got)),JSON.parse(JSON.stringify(mesh)))
 assert.equal(stats.stepHits,1)
 assert.equal((await ctx.stepLookup70(Uint8Array.of(12,66,123).buffer)).mesh,undefined)
 prefs.enabled=false
 assert.equal((await lookup()).key,undefined)
 prefs.enabled=true
 assert.equal(errors,0)
 records.get(key.key).check='bad'
 assert.equal((await lookup()).mesh,undefined)
 assert.equal(errors,1)
 const controller=new AbortController()
 controller.abort()
 await assert.rejects(lookup(controller.signal),{name:'AbortError'})
 records.clear()
 ctx.stepStore70(key,mesh);epoch++
 await Promise.all(jobs)
 assert.equal(records.size,0)
 console.log('STEP lossless cache, stale/corrupt, cancelled, disabled and cleared')
})().catch(e=>{console.error(e);process.exitCode=1})
