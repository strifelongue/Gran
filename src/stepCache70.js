// SPDX-License-Identifier: GPL-3.0-only
// This shares the geometry cache, its size budget, clearing epoch and disabled
// state. Never rely on paths or timestamps. Bump the revision on OCCT changes.
const stepRevision70='step:occt-0.0.23:millimeter:0.000055:0.075:1:'
async function stepLookup70(buffer,signal){
 if(!prefs.enabled||!crypto.subtle||!globalThis.indexedDB||!globalThis.CompressionStream||!globalThis.DecompressionStream)return {}
 const when=epoch()
 let key
 try{
  key=stepRevision70+await digest(buffer)
  signal?.throwIfAborted()
  const record=await get(key)
  if(!record)return {key,when}
  const {blob,lengths,check}=record
  if(!(blob instanceof Blob)||blob.size>prefs.limit*MiB||!Array.isArray(lengths)||lengths.length!==3||
     lengths.some(n=>!Number.isSafeInteger(n)||n<=0)||lengths[0]%72||lengths[0]!==18*lengths[1]||
     lengths[0]>2147483648||lengths[2]>512*MiB)throw Error('Размер записи STEP')
  if(check!==await stepDigest70(key,blob,lengths,signal))throw Error('Контрольная сумма STEP')
  const arrays=lengths.map(n=>new Uint8Array(n))
  const reader=blob.stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  let part=0,pos=0
  try{
   for(;;){
    signal?.throwIfAborted()
    const {value,done}=await reader.read()
    if(done)break
    for(let i=0;i<value.length;){
     if(part>=3)throw Error('Переполнение STEP')
     const n=Math.min(value.length-i,lengths[part]-pos)
     arrays[part].set(value.subarray(i,i+n),pos)
     i+=n;pos+=n
     if(pos===lengths[part]){part++;pos=0}
    }
   }
  }finally{await reader.cancel().catch(()=>{})}
  if(part!==3)throw Error('Неполная запись STEP')
  const mesh=new Float64Array(arrays[0].buffer)
  const {total,bodies003,round5}=JSON.parse(new TextDecoder().decode(arrays[2]))
  if(!Array.isArray(bodies003)||!bodies003.length)throw Error('Состав STEP')
  mesh.faces=new Uint32Array(arrays[1].buffer);mesh.bodies003=bodies003;mesh.total=total
  if(round5)mesh.round5=round5
  if(when!==epoch()||!prefs.enabled)return {}
  stats.stepHits=(stats.stepHits||0)+1
  return {mesh}
 }catch(e){signal?.throwIfAborted();error(e);return {key,when}}
}
async function stepDigest70(key,blob,lengths,signal){
 const chunks=[]
 for(let p=0;p<blob.size;p+=block429){
  signal?.throwIfAborted()
  chunks.push(await digest(await blob.slice(p,p+block429).arrayBuffer()))
 }
 return textHash(JSON.stringify([key,lengths,chunks]))
}
function stepStore70({key,when},mesh){
 if(!key||!prefs.enabled||when!==epoch())return
 try{
  // Snapshot before the projection can attach state, filter bodies or move buffers.
  const meta=new TextEncoder().encode(JSON.stringify({total:mesh.total,bodies003:mesh.bodies003,round5:mesh.round5}))
  const lengths=[mesh.byteLength,mesh.faces.byteLength,meta.byteLength]
  const input=new Blob([mesh,mesh.faces,meta])
  const job=(async()=>{
   const stream=input.stream().pipeThrough(new CompressionStream('deflate'))
   const blob=await new Response(stream).blob()
   if(!prefs.enabled||when!==epoch()||blob.size>prefs.limit*MiB)return
   const check=await stepDigest70(key,blob,lengths)
   const record={blob,lengths,check}
   if((await catalog('store',{key,record,size:blob.size,when})).stored)stats.stepStores=(stats.stepStores||0)+1
  })().catch(error)
  jobs.add(job);job.finally(()=>jobs.delete(job))
 }catch(e){error(e)}
}
