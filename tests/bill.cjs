// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/bill.cjs
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function functions(first,end){
 const i=source.indexOf('function '+first+'('),j=source.indexOf('function '+end+'(',i)
 assert(i>=0&&j>i)
 return source.slice(i,j)
}
const parts=new Function(functions('partKey003','bodyPanel003')+'return parts003')()
const bill=parts(['Кассета 01','Кронштейн','кассета   01','  ','Кронштейн','Кассета 02','Кассета 01.001'],[1,1,1,1,0,1,1])
assert.deepEqual(bill,{rows:[['Кассета 01',2],['Кронштейн',1],['Кассета 02',1],['Кассета 01.001',1]],unnamed:1})
assert.equal(parts(['A'],[0]).rows.length,0)
const table=new Function('billMetrics003','clamp','$','face30','slant32','esc29',functions('billSize003','billLocation003')+'return {billSize003,billSvg003}')(
 new WeakMap(),(v,l,h)=>Math.max(l,Math.min(v,h)),()=>({getContext:()=>({save(){},restore(){},measureText:s=>({width:s.length*60,actualBoundingBoxAscent:72})})}),()=>'',()=>'',s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'))
const n={bill003:{rows:[[1,'<script>',1],[2,'B',2],[3,'X'.repeat(100),3]],limit:45},f:1}
const size=table.billSize003(n)
assert.equal(size.columns.length,2)
assert.equal(size.columns[1].rows[0].lines.join(''),'X'.repeat(100))
global.B={c:[2,3,0,0]}
const svg=table.billSvg003(n,0,20,20,false)
assert(!svg.includes('<script>'))
assert(svg.includes('&lt;script&gt;'))
assert.equal((svg.match(/Спецификация/g)||[]).length,2)
const t={x:.5,y:.5,f:1}
const sheet={c:[2,3,0,0],v:[t],notes30:[]}
const follow=new Function('B','factor30','A','W','H','measureNote003','noteStamp003','clamp',functions('followScale003','adjust29')+'return followScale003')(
 sheet,t=>t.f,[20,10,360,240],400,300,()=>({w:30,b:10}),()=>'',(v,l,h)=>Math.max(l,Math.min(v,h)))
const lead={i:0,k:1,x:80/400,y:65/300,a:-32,b:-18,title:false}
const right={i:0,k:3,x:320/400,y:175/300,a:45,b:10,title:false}
const fixed=[{...lead,k:0},{...lead,i:1},{...lead,title:true},{...right,i:null}]
sheet.notes30.push(lead,right,...fixed)
const saved=JSON.stringify(fixed)
const resize=f=>{const before=t.f;t.f=f;follow(0,before)}
const near=(x,y)=>assert(Math.abs(x-y)<1e-8)
resize(.5)
near(lead.x*400+30,155)
near(lead.y*300+10,102.5)
near(right.x*400,260)
near(right.y*300+5,155)
resize(20)
assert(right.x*400+30<400)
resize(1)
near(lead.x*400,80)
near(right.x*400,320)
right.x=300/400
resize(.5)
near(right.x*400,250)
assert.equal(JSON.stringify(fixed),saved)
console.log('BOM grouping, wrapped names, columns, escaped text, scaling, clipping and manual placement OK')

const splitBill=new Function('billSize003',functions('billChunks12','linkedTables12')+'return billChunks12')(table.billSize003)
const rows=Array.from({length:317},(_,i)=>[1000-i,'Деталь '+i+' '+ 'X'.repeat(i%140),i+2])
for(const width of [105,171,258,381,554]){
 const limit=164
 const pages=splitBill({bill003:{rows,limit},f:1},width)
 assert(pages.length>1)
 assert.deepEqual(pages.flat(),rows)
 for(const page of pages){
  const m=table.billSize003({bill003:{rows:page,limit},f:1})
  assert(page.length&&m.w<=width&&m.b<=limit)
 }
}
assert.deepEqual(splitBill(n,104),[])
assert.deepEqual(splitBill({bill003:{rows:[[27,'X'.repeat(500),1]],limit:45},f:1},258),[])
console.log('Multi-sheet BOM pagination, numbering, dimensions and overflow OK')
