// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function block(begin,end){
 const i=html.indexOf(begin),j=html.indexOf(end,i)
 assert(i>=0&&j>i)
 return html.slice(i,j)
}
const [index,find]=Function('blank003',block('function albumKey10(',';(()=>{')+
 'return [albumRows10,filterAlbum10]')(d=>d.empty)
const leader={k:1,title:false,text:'Крепёж\n  М12'}
const table={title:false,bill003:{rows:[[7,'Пластина',2]]}}
const sheets=[
 {p:{empty:true},b:{c:[1],v:[{}],notes30:[{title:true,text:'Проект'},leader]}},
 {p:{name:'К-01'},b:{c:[2],v:[{}],notes30:[leader,table]}}
]
const rows=index(sheets,i=>['Титульный лист','Узел'][i])
assert.deepEqual(find(rows,' ').map(x=>x.sheet),[0,1])
assert.deepEqual(find(rows,'М12 крепеж').map(x=>x.item),[leader])
assert.equal(find(rows,'7 пластина')[0].item,table)
assert.equal(find(rows,'к-01')[0].sheet,1)
assert.equal(find(rows,'[1]').length,0)

// Percentages stay below 100 until the reader confirms success.
let reader
class Reader{
 constructor(){reader=this}
 readAsArrayBuffer(){}
 abort(){this.aborted=true;this.onabort();this.onloadend()}
}
const read=Function('FileReader',block('function readBytes10(','async function parseObj410(')+'return readBytes10')(Reader)
async function test(){
 const events=[]
 const pending=read({size:512},'readAsArrayBuffer',v=>events.push(v))
 reader.onprogress({loaded:128})
 reader.onprogress({lengthComputable:true,loaded:512,total:512})
 assert.deepEqual(events,[0,25,99])
 reader.result=new ArrayBuffer(512)
 reader.onload()
 assert.equal(await pending,reader.result)
 assert.equal(events.at(-1),100)
 const failed=read({size:1},'readAsArrayBuffer',v=>events.push(v))
 reader.error=Error('read failed')
 reader.onerror()
 await assert.rejects(failed,/read failed/)
 assert.equal(events.at(-1),0)
 const job=new AbortController()
 const loading=read({size:512},'readAsArrayBuffer',v=>events.push(v),job.signal)
 reader.onprogress({loaded:64})
 job.abort()
 await assert.rejects(loading,{name:'AbortError'})
 assert.equal(reader.aborted,true)
 assert.equal(events.at(-1),12)
 assert.throws(()=>read({},'readAsArrayBuffer',()=>{},job.signal),{name:'AbortError'})
 console.log('Album navigation, project text lookup and file progress OK')
}
test().catch(error=>{console.error(error);process.exitCode=1})
