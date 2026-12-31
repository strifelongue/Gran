// Run after python build.py
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'gran-test-'))
try{
 fs.copyFileSync('examples/K-01.obj',path.join(root,'model.obj'))
 const calls=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list'],
  ...[['gran_inspect','model.obj'],['gran_explode','model.obj'],['gran_inspect','out.obj'],['gran_explode','model.obj'],['gran_inspect','../a.obj']].map(([name,file])=>['tools/call',{name,arguments:name==='gran_explode'?{file,output:'out.obj'}:{file}}])]
 const input=calls.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
 const results=require('node:child_process').execFileSync(process.execPath,['dist/app/gran-mcp.cjs',root],{encoding:'utf8',input}).trim().split('\n').map(s=>JSON.parse(s).result)
 const names=results[1].tools.map(t=>t.name)
 for(const tool of ['inspect','explode','project','geometry','open','check','measure','view','note','sheet','template','dimension','undo','batch','log','save','export','specification','arrange','move','screenshot'])assert(names.includes('gran_'+tool),tool)
 assert.equal(new Set(names).size,names.length)
 assert.equal(results[2].structuredContent.count,34)
 const read=i=>JSON.parse(results[i].content[0].text)
 assert.equal(read(2).count,34)
 assert(!results[3].isError,results[3].content[0].text)
 assert.equal(read(4).triangles,read(2).triangles)
 assert.equal(read(4).count,34)
 assert.notDeepEqual(read(4).bodies,read(2).bodies)
 assert(results[5].isError&&results[6].isError)
 console.log('OK MCP K-01',read(2).triangles,'triangles, 34 parts, unique output, path bounds')
}finally{
 for(const name of ['model.obj','out.obj'])if(fs.existsSync(path.join(root,name)))fs.unlinkSync(path.join(root,name))
 fs.rmdirSync(root)
}