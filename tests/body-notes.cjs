// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/body-notes.cjs. Projection rows contain only the frontmost face.
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function functions(first,end){
 const i=source.indexOf('function '+first+'('),j=source.indexOf('function '+end+'(',i)
 assert(i>=0&&j>i)
 return source.slice(i,j)
}
const name=new Function(functions('bodyName003','bodyPanel003')+'return bodyName003')()
for(const blockName of ['*U21','Тело 123','Узел 1','Тело','Solid.003','Тело ACIS 21',''])
 assert.equal(name({blockName,layer:'0'}),'')
assert.equal(name({blockName:'3457',layer:'0'}),'3457')
assert.equal(name({blockName:'*U21',layer:'Анкеры'}),'Анкеры')
assert.equal(name({blockName:'Пластина 1',layer:'Группа'}),'Пластина 1')
const visible=new Function(functions('visibleBodies003','layersDWG003')+'return visibleBodies003')()
const model={W:60,H:60},mm={a:126,b:126,s:1,rows:[]}
// Ring with an open centre, two faces on the left and another part at its right.
for(let i=0;i<60;i++)mm.rows.push(i<9||i>=51?[0,50,1,50,60,2]:[0,4,1,4,8,3,42,50,1,50,60,2])
const calc=flags=>visible(mm,[0,3,4,5],[0,0,0,1,2,1],['A','B','hidden'],flags,model)
assert.deepEqual(calc([0,0,1]),[])
assert.deepEqual(calc([1,0,1]).map(x=>x.text),['A'])
const bodies=calc([1,1,1])
assert.deepEqual(bodies.map(x=>x.text),['A','B'])
for(const {text,a,b,extra} of bodies)for(const [x,y] of [[a,b],...extra]){
 const inside=x+30<8||x+30>=42||y+30<9||y+30>=51
 assert(text==='A'?inside&&x<20:x>=20)
}
// Exercise actual placement code with paper-space text metrics and a reserved dimension.
const env={W:420,H:297,A:[25,10,385,223],legacy445:()=>false,empty420:()=>false,doc31:()=>({model}),
 factor30:()=>1,paper31:()=>[187.5,91.5],page29:{querySelectorAll:()=>[{hasAttribute:()=>false,getBBox:()=>({x:254,y:75,width:55,height:45})}]},
 hint30:()=>{},touch29:()=>{},labels30:()=>{},retileNotes003:new WeakSet(),tips44:()=>[],
 measureNote003:()=>({w:35,b:7})}
const items=Array.from({length:10},(_,i)=>({text:'Part '+i,a:i%2?25:-25,b:i*5-24}))
const B={c:[2,3,0,0],v:[{x:.5,y:.5,bodyNotes003:{items,f:3,k:3,c:'#ff0000',h:2.5}}]}
const layout=new Function('B',...Object.keys(env),functions('eskd5','syncStampForm5')+functions('wraps003','notes30')+'return layoutNotes003')(B,...Object.values(env))
layout()
assert.equal(B.notes30.length,10)
const boxes=[[254,75,309,120]]
for(const n of B.notes30){
 const x=n.x*420,y=n.y*297
 assert(x>25&&y>10&&x+35<410&&y+7<233)
 for(const [l,t,r,b] of boxes)assert(x+35<l||x>r||y+7<t||y>b)
 boxes.push([x,y,x+35,y+7])
}
layout()
assert.equal(B.notes30.length,10)
console.log('Body annotations OK: names, occlusion, holes, hidden bodies, paper bounds and spacing')
// Crowded fragment, with an existing dimension blocking its upper right.
B.notes30=[]
B.v[0].detailE={key:'detail'}
B.v[0].bodyNotes003={items:items.map((z,i)=>({...z,a:11-(i%3)*9,b:i*3-18})),f:3,k:1,c:'#103958',h:2.5}
layout()
assert.equal(B.notes30.length,10)
const lines=B.notes30.map(n=>{
 const a=217.5+n.a,d=121.5+n.b,u=n.x*420
 return [a,d,a<u?u:u+35,n.y*297+7]
})
const side=([a,b,c,d],x,y)=>(c-a)*(y-b)-(d-b)*(x-a)
const passes=(s,t)=>side(s,t[0],t[1])*side(s,t[2],t[3])<0
for(const a of lines)for(const b of lines)assert(!(passes(a,b)&&passes(b,a)))
console.log('OK: 10 fragment leaders without crossings')
