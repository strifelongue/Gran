// Windows / WebView2 integration. Run after building with: node tests/mcp-editor.cjs
// Starts its own isolated Gran. Only temporary copies are read or written.
const assert=require('node:assert/strict')
if(process.platform!=='win32'){console.log('Windows WebView2 required');process.exit(0)}
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'gran-editor-'))
const names=['K-01.obj','Plate-A3.gran']
for(const f of names)fs.copyFileSync(path.join('examples',f),path.join(root,f))
const child=require('node:child_process').spawn(process.execPath,['dist/app/gran-mcp.cjs',root],{stdio:['pipe','pipe','inherit']})
const lines=require('node:readline').createInterface({input:child.stdout})[Symbol.asyncIterator]()
let id=0
async function call(tool,args={},error=false){
 const params={name:'gran_'+tool,arguments:args}
 child.stdin.write(JSON.stringify({id:++id,jsonrpc:'2.0',method:'tools/call',params})+'\n')
 const msg=JSON.parse((await lines.next()).value)
 assert.equal(msg.id,id)
 const {structuredContent:data,isError,content}=msg.result
 if(data.status==='loading')return call('status',{},error)
 assert.equal(!!isError,error,tool+' '+data.error)
 if(error)return
 if(tool==='screenshot'){
  assert.equal(content[1].mimeType,'image/png')
  const b=Buffer.from(content[1].data,'base64')
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a')
  assert.equal(b.readUInt32BE(16),args.width)
 }
 return data
}
async function run(){
 assert.equal((await call('status')).status,'idle')
 await call('open',{file:'../K-01.obj'},true)
 await call('open',{file:path.resolve('build.py')},true)
 await call('open',{file:path.resolve('examples/Plate-A3.gran')})
 assert.equal((await call('status')).status,'ready')
 await call('save',{output:path.resolve(root,'ShouldNotWrite.gran')},true)
 const nodes=await call('open',{file:'K-01.obj',presentation:true,details:3,replace:true})
 console.log('K01',nodes.sheets.map(o=>[o.name,o.views]))
 assert(nodes.sheets.length>=2&&nodes.sheets.length<=3)
 assert(nodes.sheets.every(o=>o.views===2))
 await call('save',{output:'Nodes.gran'})
 await call('undo')
 assert.equal((await call('project')).sheets.length,1)
 const restored=await call('open',{file:'Nodes.gran',replace:true})
 assert.equal(restored.sheets.length,nodes.sheets.length)
 await call('sheet',{action:'select',sheet:1})
 assert.equal((await call('geometry',{kind:'solids',view:0})).total,34)
 await call('screenshot',{target:'sheet',width:640})
 const angles=await call('open',{file:'K-01.obj',presentation:true,details:3,angles:true,replace:true})
 await call('save',{output:'Angles.gran'})
 const saved=JSON.parse(fs.readFileSync(path.join(root,'Angles.gran'),'utf8').replace(/^\uFEFF/,''))
 assert(angles.sheets.every(s=>Number.isFinite(s.camera?.yaw)&&Number.isFinite(s.camera?.alt)))
 const cameras=new Set()
 let leaders=0
 for(const {book29:b} of [saved,...saved.album36.others]){
  const cam=b.presentation51.camera93
  cameras.add(cam.yaw+','+cam.alt)
  assert(b.v[1].detailE)
  for(const n of b.notes30.filter(n=>n.k)){
   const body=b.v[n.i].catalog004.find(o=>o.id004===n.id004)
   assert(body,'leader has visible body')
   assert([[body.a,body.b],...body.extra||[]].some(([x,y])=>Math.hypot(n.a-x,n.b-y)<1e-4),'leader attached')
   leaders++
  }
 }
 assert(leaders>0)
 assert(cameras.size>=2&&cameras.size===angles.sheets.length)
 console.log('Verified',cameras.size,'cameras and',leaders,'leader anchors')
 const album=await call('open',{file:'K-01.obj',presentation:true,replace:true})
 assert.equal(album.sheets[0].template[3],2)
 assert(album.notes.some(n=>n.text==='Общий вид'||n.text==='Overview'))
 await call('undo')
 await call('open',{file:'K-01.obj',labels:true,replace:true})
 assert.equal((await call('geometry',{kind:'solids'})).total,34)
 const {visible}=await call('geometry')
 assert(visible.total>0)
 for(const target of ['model','sheet'])await call('screenshot',{target,width:640})
 const g=await call('geometry',{kind:'lines',limit:1})
 assert(g.total>0&&g.items[0].points.length===2)
 const {mm}=await call('measure',{line:0})
 assert(mm>0)
 await call('template',{paper:'A2',style:'eskd',fields:{code:'K-01'}})
 const seq=await call('batch',{steps:[
  {tool:'note',args:{kind:'datum',text:'A',line:3,x:40,y:20}},
  {tool:'dimension',args:{line:0}},
  {tool:'note',args:{kind:'leader',text:'Base',body:visible.items[0].body,x:50,y:105}}
 ]})
 assert.equal(seq.results[1].mm,mm)
 await call('move',{dimension:0,x:110,y:90})
 await call('save',{output:'Saved.gran'})
 await call('save',{output:'Saved.gran'},true)
 await call('open',{file:'Saved.gran',replace:true})
 const cut=await call('view',{sourceView:0,sectionAxis:'X',sectionPercent:45,hatch:true,fit:40,x:330,y:120})
 assert.equal(cut.views[1].kind,'section')
 assert(cut.views[1].lines>0)
 assert(cut.views[1].hatchLines>0)
 await call('undo')
 const detail=await call('view',{sourceView:0,detailRadius:10,line:0,magnification:3,x:360,y:140})
 assert.equal(detail.views[1].kind,'detail')
 await call('save',{output:'Detail.gran'})
 await call('open',{file:'Detail.gran',replace:true})
 assert.equal((await call('project')).views[1].kind,'detail')
 await call('open',{file:'Saved.gran',replace:true})
 await call('view',{sourceView:0,direction:'front',fit:45,x:315,y:132})
 await call('arrange')
 await call('sheet',{action:'create',name:'Copy'})
 await call('sheet',{action:'rename',name:'Renamed'})
 await call('sheet',{action:'delete'})
 assert.equal((await call('undo')).sheets[1].name,'Renamed')
 await call('sheet',{action:'delete'})
 await call('batch',{steps:[{tool:'sheet',args:{action:'create'}},{tool:'dimension',args:{line:123456}}]},true)
 const p=await call('project')
 assert.equal(p.sheets.length,1)
 assert.equal(p.views.length,2)
 assert.equal(p.views[0].dimensions[0].mm,mm)
 assert.equal(p.sheets[0].fields.code,'K-01')
 assert((await call('check')).checked>1)
 assert((await call('specification',{view:0,placement:'next'})).rows>0)
 assert((await call('project')).sheets.length>1)
 for(const [ext,header] of Object.entries({pdf:'%PDF-',svg:'<svg',png:'PNG',dxf:'SECTION'})){
  const output='sheet.'+ext
  const {bytes}=await call('export',{output})
  const b=fs.readFileSync(path.join(root,output))
  assert.equal(b.length,bytes)
  assert(b.subarray(0,200).includes(header),ext)
 }
 await call('open',{file:'Plate-A3.gran',replace:true})
 assert((await call('log')).actions.some(a=>a.name==='gran_batch'&&!a.ok))
 console.log('OK',id,'Gran MCP editor requests, projection, rollback, output formats')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 child.stdin.end()
 for(const f of [...names,'Angles.gran','Nodes.gran','Saved.gran','Detail.gran','sheet.pdf','sheet.svg','sheet.png','sheet.dxf']){
  const file=path.join(root,f)
  if(fs.existsSync(file))fs.unlinkSync(file)
 }
 fs.rmdirSync(root)
})
