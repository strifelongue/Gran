// SPDX-License-Identifier: GPL-3.0-only
// build.py inserts the same pure layout functions used by the desktop editor.
'use strict'
const fs=require('node:fs'),path=require('node:path')
/* GRAN_LAYOUT */
function parse(text){
 const vertices=[],points=[],parts=[],ids=[]
 let name='Body',body=-1
 for(const raw of text.split('\n')){
  const line=raw.split('#',1)[0].trim()
  if(!line)continue
  const [type,...args]=line.split(/\s+/)
  if(type==='v'){
   const v=args.slice(0,3).map(Number)
   if(v.length!==3||!v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e100))throw Error('Invalid OBJ vertex')
   vertices.push(v)
  }else if(type==='o'||type==='g'){
   name=args.join(' ')||'Body';body=-1
  }else if(type==='f'){
   if(args.length<3)throw Error('Invalid face')
   if(body<0){body=parts.length;parts.push({blockName:name})}
   const face=args.map(a=>{
    const i=Number(a.split('/')[0]),v=vertices[i<0?vertices.length+i:i-1]
    if(!v)throw Error('Invalid face index')
    return v
   })
   for(let j=2;j<face.length;j++){
    points.push(...face[0],...face[j-1],...face[j]);ids.push(body+1)
   }
  }
 }
 if(!ids.length)throw Error('No polygon faces')
 const mesh=Float64Array.from(points)
 mesh.bodyIds003=Uint32Array.from(ids);mesh.bodies003=parts
 return mesh
}
const input={type:'string',description:'OBJ filename or absolute local path'}
const tools=[
 ['gran_inspect','Report OBJ bodies, triangle count and bounds in original units',{file:input}],
 ['gran_explode','Create a new exploded triangle OBJ using Gran layout. Does not copy materials or UVs.',{file:input,output:{type:'string'},up:{enum:['X','Y','Z']},yaw:{type:'number',minimum:-360,maximum:360},alt:{type:'number',minimum:-90,maximum:90},spacing:{type:'number',minimum:.2,maximum:4}}]
].map(([name,description,properties])=>({name,description,inputSchema:{type:'object',properties,required:name==='gran_inspect'?['file']:['file','output'],additionalProperties:false}}))
function execute(root,name,args){
 const tool=tools.find(t=>t.name===name)
 if(!tool)throw Error('Unknown tool')
 function filename(s){
  if(typeof s!=='string'||!/^[^\\/:*?"<>|\x00-\x1f]+\.obj$/i.test(s)||/^(con|prn|aux|nul|com\d|lpt\d)\./i.test(s))throw Error('Expected a local .obj filename')
  return path.join(root,s)
 }
 const file=localInput(root,args.file,["obj"])
 const mesh=parse(fs.readFileSync(file,'utf8'))
 const bodies=mesh.bodies003.map(({blockName})=>({name:blockName,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}))
 for(let i=0;i<mesh.length;i++){
  const q=bodies[mesh.bodyIds003[Math.floor(i/9)]-1],j=i%3
  q.min[j]=Math.min(q.min[j],mesh[i]);q.max[j]=Math.max(q.max[j],mesh[i])
 }
 if(name==='gran_inspect')return {triangles:mesh.length/9,count:bodies.length,bodies}
 const output=filename(args.output),{up='Y',yaw=30,alt=25,spacing=1}=args
 if(!['X','Y','Z'].includes(up)||![yaw,alt,spacing].every(Number.isFinite)||Math.abs(yaw)>360||Math.abs(alt)>90||spacing<.2||spacing>4)throw Error('Invalid camera or spacing')
 const pack=spread004({mesh,params:{up,yaw,alt}},spacing)
 const lines=['# Gran exploded view']
 let prev=0
 for(let i=0;i<mesh.length;i+=9){
  const id=mesh.bodyIds003[i/9]
  if(prev!==id)lines.push('o '+bodies[id-1].name)
  prev=id
  for(let k=i;k<i+9;k+=3)lines.push('v '+pack.mesh.subarray(k,k+3).join(' '))
  lines.push('f -3 -2 -1')
 }
 fs.writeFileSync(output,lines.join('\n')+'\n',{flag:'wx'})
 return {output:args.output,count:bodies.length,connections:pack.bridges.length}
}
// Schemas are also enforced here. The renderer never receives a file path or a script.
const str={type:'string',minLength:1,maxLength:512},num={type:'number',minimum:-100000,maximum:100000}
const index={type:'integer',minimum:0},flag={type:'boolean'},options=(...a)=>({type:'string',enum:a})
const xy={x:num,y:num},page={offset:index,limit:{type:'integer',minimum:1,maximum:500}}
const file={...str,maxLength:4096,description:'Absolute local path, e.g. D:/CAD/model.step, or filename in workspace'}
const camera={direction:options('iso','front','back','left','right','top','bottom'),up:options('X','Y','Z'),crease:{type:'integer',minimum:2,maximum:85},yaw:{...num,minimum:-180,maximum:180},alt:{...num,minimum:-90,maximum:90},labels:flag}
const view={view:index},scale={fit:{type:'number',minimum:1,maximum:1000,description:'Percent of usable area'},scale:{...str,pattern:'^[0-9]+([.][0-9]+)?:[0-9]+([.][0-9]+)?$'}}
const rec=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const add=(name,description,props={},required=[])=>tools.push({name:'gran_'+name,description,inputSchema:rec(props,required)})
const output={output:{...str,description:'New filename in workspace'}}
add('open','Open a .gran project, DWG/DXF plan or 3D model (OBJ, STEP, STL, IGES, GLB, IFC, FBX, SAT), PDF (page starts at 1) or PNG/JPEG. If loading, poll gran_status until ready. For DWG ask the user to choose cadMode plan (2D) or solid (3D). presentation=true prepares an editable presentation sheet for a new import. Optional details (1–5) creates separate linked junction sheets for 3D. Set angles=true with details to compare multiple axonometric views. Set paint=false to keep the default palette. One isolated editor per session. Use replace=true to switch projects.',{file,replace:flag,presentation:flag,paint:flag,angles:flag,details:{type:'integer',minimum:1,maximum:5},page:{type:'integer',minimum:1},cadMode:options('plan','solid'),...camera},['file'])
add('status','Wait for the current import or projection. Repeat while status=loading. Never reopen a pending file.')
add('project','List sheets and active sheet content. All indices start at zero. Coordinates in paper mm from top left, Y down. Use after each edit.',{})
add('geometry','Read solids (3D bounds in mm), parts, visible anchors and paged drawing paths with vertices in paper mm. Use line and vertex indices for dimensions.',{...view,...page,firstVertex:index,kind:options('parts','lines','blocks','annotations','cadNotes','solids')})
add('screenshot','Get an actual PNG of the active sheet or projected model view without UI.',{...view,target:options('model','sheet'),width:{type:'integer',minimum:320,maximum:3000}})
add('sheet','Create, copy, select, rename or delete a sheet. Index defaults to active. Cannot delete the last sheet.',{action:options('create','copy','select','rename','delete'),sheet:index,name:str},['action'])
add('template','Apply paper, frame and stamp fields to the active drawing. Other sheets retain their settings.',{paper:options('A0','A1','A2','A3','A4'),portrait:flag,style:options('spds','custom_spds','none','eskd','custom_eskd','iso'),fields:rec(Object.fromEntries(['code','name','part','stage','org','head','r5_1','r6_1','material5'].map(k=>[k,str])))})
add('view','Add a projected view from a 3D file, or set sourceView for embedded geometry. Set sectionAxis for a linked hatched section, or detailRadius in paper mm with body or line for a linked detail. x,y set centre in mm.',{file,sourceView:index,...camera,...xy,...scale,sectionAxis:options('X','Y','Z'),sectionPercent:{...num,minimum:0.1,maximum:99.9},reverse:flag,hatch:flag,detailRadius:{...num,minimum:.1,maximum:500},magnification:{...num,minimum:1,maximum:100},line:index,vertex:index,body:index,square:flag})
add('move','Move a view centre, note top left or dimension label to paper x,y. Scale only for views. View index defaults to current.',{...view,...xy,...scale,note:index,dimension:index})
const measurement={...view,line:index,vertex:index,endLine:index,endVertex:index,axis:options('aligned','horizontal','vertical')}
add('dimension','Dimension a real path from start to end, or two vertices. Pick line indices via geometry. distance is offset on paper in mm. Returns actual mm.',{...measurement,distance:num},['line'])
add('measure','Measure between two vertices in model mm without editing. Default is first to last vertex.',measurement,['line'])
add('arrange','Use native layout and report possible overlaps. With shelves=true only align leaders on an overview + detail presentation.',{shelves:flag})
add('note','Place text, leader, datum or roughness. For attached symbols use a visible body id or line index. x,y in mm.',{...view,...xy,kind:options('text','leader','datum','rough'),text:str,body:index,line:index,vertex:index,height:{type:'number',minimum:1,maximum:20}},['kind','text','x','y'])
const row=rec({name:{...str,maxLength:240},count:{type:'integer',minimum:1,maximum:999999},designation:str,note:str},['name','count'])
add('specification','Populate a BOM using assembly data or explicit rows. Update an existing table with note index. Can place on subsequent sheets.',{...view,note:index,rows:{type:'array',minItems:1,maxItems:2000,items:row},numbered:flag,placement:options('auto','here','next'),form:options('auto','spds','eskd','simple')})
add('check','Check active sheet object boxes for overlap and page overflow. Broad phase warnings, not drafting certification.',{})
add('save','Save all sheets as a new .gran file. Never overwrites.',output,['output'])
add('export','Export current sheet to SVG, PNG, DXF or export PDF album (current=true for single PDF). New files only.',{...output,current:flag},['output'])
add('undo','Undo the last successful editor change including a batch. Does not remove files.')
add('log','Read the last 100 local actions, excluding geometry and file contents.')
add('batch','Apply up to 25 edits atomically. Use short tool names without gran_. No file operations or project switching.',{steps:{type:'array',minItems:1,maxItems:25,items:rec({tool:options('sheet','template','move','dimension','note','specification'),args:{type:'object'}},['tool','args'])}},['steps'])
function validate(s,v,k='arguments'){
 const bad=()=>{throw Error('Invalid '+k)}
 if(s.enum&&!s.enum.includes(v))bad()
 if(s.type==='object'){
  if(!v||typeof v!=='object'||Array.isArray(v))bad()
  if(!s.properties)return
  for(const a of s.required)if(!Object.hasOwn(v,a))throw Error('Missing '+k+'.'+a)
  for(const [a,b] of Object.entries(v)){
   if(!Object.hasOwn(s.properties,a))bad()
   validate(s.properties[a],b,k+'.'+a)
  }
 }else if(s.type==='array'){
  if(!Array.isArray(v)||v.length<s.minItems||v.length>s.maxItems)bad()
  v.forEach((a,i)=>validate(s.items,a,k+'['+i+']'))
 }else if(s.type==='integer'||s.type==='number'){
  if(!Number.isFinite(v)||s.type==='integer'&&!Number.isSafeInteger(v)||v<s.minimum||v>s.maximum)bad()
 }else if(s.type&&typeof v!==s.type)bad()
 if(typeof v==='string'&&(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)||v.length<s.minLength||v.length>s.maxLength||s.pattern&&!new RegExp(s.pattern).test(v)))bad()
}
function editor(){
 const child=require('node:child_process').spawn(path.resolve(__dirname,'..','Грань.exe'),['--mcp',...(process.argv.includes('--show')?['--show']:[])],{stdio:['pipe','pipe','inherit'],windowsHide:!process.argv.includes('--show')})
 let pending,closed=false
 function end(e){
  closed=true
  pending?.reject(e instanceof Error?e:Error('Editor closed. Reopen project.'))
  pending=null
 }
 child.on('exit',end).on('error',end);child.stdin.on('error',end)
 require('node:readline').createInterface({input:child.stdout}).on('line',line=>{
  if(!pending)return
  try{pending.resolve(JSON.parse(line))}catch(e){pending.reject(e)}
  pending=null
 })
 return {get closed(){return closed},close(){child.stdin.end();if(pending)child.kill()},run(data,source){
  return new Promise((resolve,reject)=>{
   if(closed)return reject(Error('Editor unavailable'))
   const timeout=['open','view'].includes(data.op)?3600000:600000
   const timer=setTimeout(()=>{child.kill();end(Error('Editor timed out after '+timeout/60000+' minutes'))},timeout)
   pending={resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}}
   child.stdin.write((source?Buffer.from(source).toString('base64')+':':'')+Buffer.from(JSON.stringify(data)).toString('base64')+'\n')
  })
 }}
}
function workspace(root,name,extensions){
 if(!name||/[\\/:*?"<>|\x00-\x1f]/.test(name)||/^(con|prn|aux|nul|com\d|lpt\d)\./i.test(name)||!extensions.includes(path.extname(name).toLowerCase().slice(1)))throw Error('Expected local filename: '+extensions.join(', '))
 return path.join(root,name)
}
function localInput(root,name,extensions){
 if(typeof name!=='string')throw Error('Expected file')
 // No network/device paths, alternate streams, relative traversal or arbitrary types.
 const absolute=process.platform==='win32'?/^[a-z]:[\\/]/i.test(name):path.isAbsolute(name)
 if(absolute&&(/[<>:*?"|\x00-\x1f]/.test(name.slice(2))||name.split(/[\\/]/).includes('..')))throw Error('Invalid path')
 const base=absolute?path.basename(name):name
 const candidate=workspace(absolute?path.dirname(name):root,base,extensions)
 const file=fs.realpathSync.native(candidate)
 if(!fs.lstatSync(candidate).isFile()||!extensions.includes(path.extname(file).slice(1).toLowerCase())||
   (process.platform==='win32'&&!/^[a-z]:[\\/]/i.test(file))||(!absolute&&path.dirname(file)!==root))throw Error('Invalid input')
 return file
}
function serve(root){
 const write=obj=>process.stdout.write(JSON.stringify(obj)+'\n'),history=[]
 let app,job
 async function poll(j,wait=4000){
  if(!j)return {status:'idle'}
  if(!j.done){
   let timer
   try{await Promise.race([j.task,new Promise(ok=>timer=setTimeout(ok,wait))])}
   finally{clearTimeout(timer)}
  }
  if(!j.done)return {status:'loading',file:j.file,seconds:Math.floor((Date.now()-j.start)/1000),next:'Call gran_status again. Do not retry the import.'}
  if(j.error)throw j.error
  return {...j.value,status:'ready'}
 }
 async function invoke(name,args){
  const tool=tools.find(t=>t.name===name)
  if(!tool)throw Error('Unknown tool')
  validate(tool.inputSchema,args)
  if(name==='gran_log')return {actions:history.slice()}
  if(name==='gran_status')return poll(job,20000)
  if(job&&!job.done){
   const r=await poll(job,0)
   return {...r,executed:false,next:'Command not executed. Poll gran_status before continuing.'}
  }
  if(name==='gran_inspect'||name==='gran_explode')return execute(root,name,args)
  const op=name.slice(5),data={op,args}
  if(op==='batch')for(const s of args.steps)validate(tools.find(t=>t.name==='gran_'+s.tool).inputSchema,s.args)
  let source
  if(args.file){
   source=localInput(root,args.file,['obj','stl','step','stp','igs','iges','glb','ifc','fbx','sat',...(op==='open'?['gran','dwg','dxf','pdf','png','jpg','jpeg']:[])])
   data.args={...args,file:path.basename(source)}
  }
  let dest
  if(args.output){
   dest=workspace(root,args.output,op==='save'?['gran']:['svg','png','pdf','dxf'])
   if(fs.existsSync(dest))throw Error('Output already exists')
  }
  if(!app||app.closed)app=editor()
  if(op==='open'||op==='view'){
   const j=job={start:Date.now(),file:data.args.file,done:false}
   j.task=app.run(data,source).then(r=>{
    if(!r||r.error)throw Error(r?.error||'Import failed')
    j.value=r
   }).catch(e=>{j.error=e}).finally(()=>{j.done=true})
   return poll(j)
  }
  const res=await app.run(data,source)
  if(!res||res.error)throw Error(res?.error||'Editor produced no output')
  if(dest){
   const b=res.blob?Buffer.from(res.blob,'base64'):Buffer.from(res.text||'')
   if(!b.length)throw Error('Empty export')
   fs.writeFileSync(dest,b,{flag:'wx'})
   return {output:args.output,bytes:b.length}
  }
  return res
 }
 const rl=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity})
 ;(async()=>{try{for await(const line of rl){
  let msg
  try{msg=JSON.parse(line)}catch{write({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}});continue}
  if(!msg||msg.id===undefined)continue
  const reply={jsonrpc:'2.0',id:msg.id}
  switch(msg.method){
   case 'initialize':{
    const v=msg.params?.protocolVersion
    reply.result={protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(v)?v:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'gran',version:'@@VERSION@@'}};break
   }
   case 'ping':reply.result={};break
   case 'tools/list':reply.result={tools};break
   case 'tools/call':{
    const {name,arguments:args={}}=msg.params||{},entry={time:new Date().toISOString(),name,ok:false}
    try{
     const data=await invoke(name,args)
     const content=[]
     if(data.image){content.push({type:'image',mimeType:'image/png',data:data.image});delete data.image}
     content.unshift({type:'text',text:JSON.stringify(data)})
     reply.result={content,structuredContent:data}
     entry.ok=true
     if(args.action)entry.action=args.action
     if(args.steps)entry.steps=args.steps.map(s=>s.tool)
     if(data.sheet!=null)entry.sheet=data.sheet
     if(data.output)entry.output=data.output
    }catch(e){
     entry.error=e.message
     reply.result={isError:true,structuredContent:{error:e.message},content:[{type:'text',text:e.message}]}
    }
    history.push(entry);if(history.length>100)history.shift()
    break
   }
   default:reply.error={code:-32601,message:'Method not found'}
  }
  write(reply)
 }}finally{app?.close()}})()
}
if(require.main===module){
 if(!process.argv[2])throw Error('Usage: node gran-mcp.cjs path-to-model-directory')
 serve(fs.realpathSync(process.argv[2]))
}
module.exports={execute,parse}
