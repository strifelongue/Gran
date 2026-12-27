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
const input={type:'string',description:'OBJ filename in the configured directory, without a path'}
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
 const file=filename(args.file)
 if(!fs.lstatSync(file).isFile()||path.dirname(fs.realpathSync(file))!==root)throw Error('Invalid input')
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
function serve(root){
 const write=obj=>process.stdout.write(JSON.stringify(obj)+'\n')
 require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity}).on('line',line=>{
  let msg
  try{msg=JSON.parse(line)}catch{return write({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})}
  if(!msg||msg.id===undefined)return
  const reply={jsonrpc:'2.0',id:msg.id}
  switch(msg.method){
   case 'initialize':reply.result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'gran',version:'@@VERSION@@'}};break
   case 'ping':reply.result={};break
   case 'tools/list':reply.result={tools};break
   case 'tools/call':
    try{
     const data=execute(root,msg.params.name,msg.params.arguments)
     reply.result={content:[{type:'text',text:JSON.stringify(data)}]}
    }catch(e){reply.result={isError:true,content:[{type:'text',text:e.message}]}}
    break
   default:reply.error={code:-32601,message:'Method not found'}
  }
  write(reply)
 })
}
if(require.main===module){
 if(!process.argv[2])throw Error('Usage: node gran-mcp.cjs path-to-model-directory')
 serve(fs.realpathSync(process.argv[2]))
}
module.exports={execute,parse}
