// SPDX-License-Identifier: GPL-3.0-only
// WebView2 module worker. The build appends the same connected-component
// routine as the OBJ worker. No URL from the input model is opened.
const maxFaces=5000000,chunk=32768
function triangles10(){
 const blocks=[],ids=[],names=[['','']],bodies=[]
 let count=0,last=-1,skipped=0
 function progress(p){
  p=Math.floor(p)
  if(p>last){postMessage({percent:p});last=p}
 }
 function group(path,name,handle){
  const clean=s=>String(s||'').replace(/[\x00-\x1f]+/g,' ').trim().slice(0,240)
  const id=names.push([clean(path),clean(name)])-1
  bodies.push({layer:clean(path),blockName:clean(name),handle:String(handle),firstFace:id,faces:1,n:0})
  return id
 }
 function add(id,array,stride,index,m,unit){
  if(!array?.length)return
  const n=index?index.length:array.length/stride
  if(n%3||count+n/3>maxFaces)throw Error('Нужна модель до 5 млн треугольников. Выберите подузел.')
  const temp=new Float64Array(9)
  const mirror=m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5])<0
  for(let i=0;i<n;i+=3){
   for(let j=0;j<3;j++){
    const a=i+(mirror&&j?3-j:j),k=stride*(index?index[a]:a)
    const x=array[k],y=array[k+1],z=array[k+2]
    for(let d=0;d<3;d++){
     const v=(x*m[d]+y*m[4+d]+z*m[8+d]+m[12+d])*unit
     if(!Number.isFinite(v))throw Error('Повреждены вершины или преобразование модели.')
     temp[j*3+d]=v
    }
   }
   const x=temp[3]-temp[0],y=temp[4]-temp[1],z=temp[5]-temp[2]
   const u=temp[6]-temp[0],v=temp[7]-temp[1],w=temp[8]-temp[2]
   if(!(y*w-z*v||z*u-x*w||x*v-y*u)){skipped++;continue}
   const k=count%chunk
   if(!k){blocks.push(new Float64Array(chunk*9));ids.push(new Uint32Array(chunk))}
   blocks.at(-1).set(temp,9*k);ids.at(-1)[k]=id;bodies[id-1].n++;count++
  }
 }
 function finish(ifc){
  if(!count)throw Error('Не найдены поверхности 3D. Проверьте геометрию модели и формат файла.')
  progress(89)
  if(count%chunk)blocks[blocks.length-1]=blocks.at(-1).slice(0,9*(count%chunk))
  const parts=new Uint32Array(count)
  ids.forEach((v,j)=>parts.set(v.subarray(0,Math.min(chunk,count-j*chunk)),j*chunk))
  postMessage({info10:{skipped}})
  if(!ifc)return finishSoup003(blocks,count*9,names,parts,false)
  // IFC products may consist of several disconnected surfaces. Keep their
  // EXPRESS identity for quantities, visibility and point picking.
  const table=new Uint32Array(names.length)
  const active=bodies.filter(b=>b.n)
  active.forEach((b,j)=>{table[b.firstFace]=j+1;b.firstFace=j+1})
  const owner=parts.map(v=>table[v])
  for(const data of blocks)postMessage({data},[data.buffer])
  postMessage({length:count*9,bodies:active,ids:owner,parts},[owner.buffer,parts.buffer])
 }
 return {add,group,progress,finish}
}
async function fbx10(data,s){
 const {FBXLoader}=await import('./lib/FBXLoader.js')
 const scene=new FBXLoader().parse(data,'')
 const {unit10,axis10,sign10}=scene.userData
 const mm=Number(unit10??1)*10
 if(!Number.isFinite(mm)||mm<=0)throw Error('Неверные единицы FBX.')
 const up=['X','Y','Z'][axis10]||'Y'
 postMessage({info10:{up,mm,assumed:unit10==null}})
 scene.updateMatrixWorld(true)
 const list=[]
 scene.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position)list.push(o)})
 const label=o=>String(o.userData.originalName||o.name||'').replace(/^Model::/,'')
 for(const [j,obj] of list.entries()){
  const parents=[]
  for(let p=obj.parent;p;p=p.parent)if(label(p))parents.unshift(label(p))
  const name=label(obj)||obj.geometry.name||'FBX '+(j+1)
  const id=s.group(parents.join(' / ')||name,name,obj.ID??j+1)
  const m=obj.matrixWorld.elements.slice()
  if(sign10===-1)for(let k=0;k<16;k+=4)m[k+axis10]*=-1
  const attr=obj.geometry.attributes.position
  s.add(id,attr.array,attr.itemSize,obj.geometry.index?.array,m,mm)
  s.progress(30+55*(j+1)/list.length)
 }
 s.finish(false)
}
async function ifc10(data,s){
 const {IfcAPI}=await import('./lib/web-ifc-api.js')
 const api=new IfcAPI()
 await api.Init(()=>new URL('./lib/web-ifc.wasm',import.meta.url).href,true)
 const model=api.OpenModel(new Uint8Array(data),{COORDINATE_TO_ORIGIN:true,CIRCLE_SEGMENTS:64})
 if(model<0)throw Error('Не удалось открыть IFC. Нужен файл STEP Physical File с геометрией.')
 const groups=new Map()
 try{
  postMessage({info10:{up:'Y',mm:1000,schema:api.GetModelSchema(model)}})
  api.StreamAllMeshes(model,(mesh,j,total)=>{
   const key=mesh.expressID
   if(!groups.has(key)){
    const kind=api.GetNameFromTypeCode(api.GetLineType(model,key))||'IFC'
    let item
    try{item=api.GetLine(model,key,false)}catch{}
    const title=item?.Name?.value||item?.ObjectType?.value||item?.Tag?.value||kind+' #'+key
    groups.set(key,s.group(kind,title,key))
   }
   for(let i=0;i<mesh.geometries.size();i++){
    const p=mesh.geometries.get(i),g=api.GetGeometry(model,p.geometryExpressID)
    try{
     const pv=g.GetVertexData(),nv=g.GetVertexDataSize(),pi=g.GetIndexData(),ni=g.GetIndexDataSize()
     const vertices=api.GetVertexArray(pv,nv),indices=api.GetIndexArray(pi,ni)
     s.add(groups.get(key),vertices,6,indices,p.flatTransformation,1000)
    }finally{g.delete()}
   }
   if(total)s.progress(15+70*(j+1)/total)
  },true)
 }finally{api.CloseModel(model)}
 s.finish(true)
}
self.onmessage=async({data:{file,format}})=>{
 try{
  const s=triangles10()
  const data=await readBytes10(file,'readAsArrayBuffer',reading=>postMessage({reading}))
  if(!data.byteLength)throw Error('Пустой файл.')
  s.progress(10)
  await (format==='IFC'?ifc10:fbx10)(data,s)
 }catch(e){postMessage({error:format+' · '+String(e?.message||e).slice(0,320)})}
}