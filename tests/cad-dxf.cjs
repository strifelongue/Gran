// SPDX-License-Identifier: GPL-3.0-only
// Exercise the actual DXF writer with a small synthetic sheet, no WebView required.
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function between(a,b){
 const start=html.indexOf(a),end=html.indexOf(b,start)
 assert(start>=0&&end>start)
 return html.slice(start,end)
}
const items=[]
const {dxf49,layerStyle46}=Function('items',[
 between('function layerStyle46(','function rule46('),
 between('function clipFill(','async function cad55('),
 between('function stroke004(','function spread004('),
 between('async function dxf49(','function arc15('),
 `const W=100,H=80,A=[0,0,W,H],B={v:[{}],c:[2,4,0,2],layers47:[
  {id:'x',name:'Монтаж',c:'#c73322',w:.5,type:'dash',locked:true},
  {id:'off',name:'Невидимый',hidden:true}
 ],blocks47:[{id:'D',name:'Узел',items:[{v:[0,0,3,4,5,6]}]}],draw47:[
  {k:'edge',layer47:'off',v:[10,5,14253,123],w:.25,c:'#143c5c'},
  ...[12,25].map(x=>({k:'edge',v:[x,5,x+4,2,x+6,0],w:.5,c:'#c73322',layer47:'x',
   stroke004:'dash',instance47:'i'+x,def47:'D',matrix47:[0,-1,1,0],index47:0})),
  {k:'arc',ctr:[20,20],v:[30,20,26,12,20,10],w:.25,c:'#143c5c'},
  {k:'edge',v:[10,10,20,10,20,20],w:.25,c:'#143c5c'}
 ]},empty420=()=>false,
 legacy445=()=>false,doc31=()=>({model:{}}),factor30=()=>1,paper31=()=>[0,0],
 model29=()=>({scene416:{items,count416:items.length},kinds50:['VIEWS']})
 let P
 return {dxf49,layerStyle46}`
].join('\n'))(items)
const pen=['Контур','#123456',18,'Continuous',[],1]
const full=['Панель','#654321',10,'Continuous',[],1,-1,'auto',0,'DASHED',[6,-3],7]
assert.deepEqual(layerStyle46(pen),['#123456',18,'Continuous',[]])
assert.deepEqual(layerStyle46(full),['auto',0,'DASHED',[6,-3]])
assert.deepEqual(layerStyle46([...pen,null,'#ffffff']),['#ffffff',18,'Continuous',[]])
items.push(
 {line:pen[1],paths:[[1,2,3,4]],cadPen:pen,sw:.18},
 {fill:full[1],cadPen:full,paths:[[-5,1,25,1,25,20,-5,20,-5,1],[3,3,6,3,6,6,3,6]]},
 {fill:full[1],cadPen:full,paths:[[120,10,140,10,140,20]]},
 {fill:'#112233',paths:[[1,2,2,4,5,7]]}
)
const root={getScreenCTM:()=>({inverse:()=>({})}),children:[],querySelectorAll:()=>[]}
async function test(mode){
 const blocks=[]
 await dxf49(root,x=>blocks.push(Buffer.from(x)),()=>{},()=>{},mode)
 const data=Buffer.concat(blocks).toString('utf8')
 assert(!/undefined|NaN/.test(data))
 assert.equal(data.match(/HATCH/g)?.length,1)
 assert(data.includes('Контур')&&data.includes('Панель'))
 if(mode!=='bin'){
  const text=data.replaceAll('\r','')
  if(mode==='ascii'){
   const arc=text.split('\nARC\n')[1].split('\n0\n5\n')[0]
   assert(arc.includes('AcDbArc\n50\n0\n51\n90\n'))
   assert(text.includes('\nLWPOLYLINE\n'))
  }else assert(!text.includes('\nARC\n'))
  assert(text.includes('\n91\n2\n92\n2\n72\n0\n73\n1\n93\n4\n10\n0\n20\n79\n'))
  assert(text.indexOf('\nHATCH\n')<text.lastIndexOf('\nLINE\n'))
  assert(!text.includes('Невидимый')&&!text.includes('14253'))
  assert(text.includes('\nМонтаж\n70\n4\n')&&text.includes('\nGRAN_DASH\n'))
  assert.equal(text.match(/\nINSERT\n/g)?.length,2)
  assert(text.includes('AcDbBlockReference\n2\nУзел\n10\n12\n20\n75\n30\n0\n41\n1\n42\n1\n43\n1\n50\n90\n'))
  assert(text.includes('\n420\n'+parseInt('654321',16)+'\n'))
 }
}
Promise.all(['bin','ascii','line'].map(test)).then(()=>{
 assert.equal(pen.length,6)
 console.log('CAD layer defaults, solid-only layer, clipped hatch with hole, all DXF modes OK')
})
