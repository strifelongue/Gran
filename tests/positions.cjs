// SPDX-License-Identifier: GPL-3.0-only
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function code(a,b){
 const start=h.indexOf('function '+a+'('),end=h.indexOf('function '+b+'(',start)
 assert(start>=0&&end>start)
 return h.slice(start,end)
}
const pages=[]
const f=Function('list36','keep36','labels30','touch29',code('partKey003','bodyPanel003')+code('compactLabel8','bbox')+
 code('positions9','placeBill003')+code('noteStamp003','layoutNotes003')+
 'return {map9,validPositions9,billRange9,syncBill9,numberedItems9,copies9,noteStamp003}')(pages,()=>{},()=>{},()=>{})
const parts={key9:'first',rows:[['Профиль',2],['Болт',1],['Профиль.023',1]]}
const t={exploded005:true,partsBill003:structuredClone(parts)}
const items=['Профиль','Болт','профиль','Профиль.023','№ 5'].map((text,id004)=>({text,id004,a:id004*2,b:5}))
const all=f.numberedItems9(t,items)
assert.deepEqual(all.map(n=>n.text),['1','2','3'])
assert.deepEqual(all[0].alternatives9,[[4,5,2]])
assert.equal(f.numberedItems9(t,items,[{part003:'Болт'}]).length,2)
const table={i:0,bill003:{rows:[[2,'Болт',1],[3,'Профиль.023',1]]}}
const n={i:0,part003:'Болт',text:'2',numbered003:true}
n.autoStamp003=f.noteStamp003(n)
const custom={...n,text:'Проверить при монтаже'}
const isolated={...n,i:1}
pages.push({b:{v:[{partsBill003:parts}],notes30:[table]}},{b:{v:[t,{partsBill003:{...parts,key9:'other'}}],notes30:[n,custom,isolated]}})
for(const nums of [[1,1,3],[1.5,2,3],[-1,2,3],[1,2,10000],[1,2],[0,2,3]])assert.throws(()=>f.syncBill9(parts,nums))
f.syncBill9(parts,[99,12,4])
assert.equal(n.text,'12')
assert.equal(n.autoStamp003,f.noteStamp003(n))
assert.equal(table.bill003.rows[0][0],12)
assert.deepEqual(f.billRange9(table,parts),[2,3])
assert.equal(custom.text,'Проверить при монтаже')
assert.equal(isolated.text,'2')
f.syncBill9(t.partsBill003,[4,99,12])
assert.equal(table.bill003.rows[0][0],99)
assert.equal(n.text,'99')
const tri=[0,0,0,1,0,0,0,2,0,0,0,0,1,0,0,0,0,3]
const move=(x,y,z)=>tri.map((a,i)=>a+[x,y,z][i%3])
const m={blocks410:[Float64Array.from([...tri,...move(2,3,7),...tri.map((a,i)=>i===17?4:a),...tri.map((a,i)=>i===17?-3:a)])],
 bodyIds003:[1,1,2,2,3,3,4,4],bodies003:Array(4).fill({n:2})}
assert.deepEqual(f.copies9(m,['A','A.001','A.002','A.003']),[0,0,2,3])
console.log('Linked positions, ranges, alternate instances, manual text, isolated imports and OBJ copy verification OK')