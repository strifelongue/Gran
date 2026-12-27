// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function functions(first,end){
 const i=source.indexOf('function '+first+'('),j=source.indexOf('function '+end+'(',i)
 assert(i>=0&&j>i)
 return source.slice(i,j)
}
const {nearest10,mating10,contactsE}=new Function(functions('nearest10','lineStyle004')+'return {nearest10,mating10,contactsE}')()
function part(id,x,y,z,w,dx){
 const a=[x,y,z,x+w,y,z,x,y+w,z]
 return {id,x,y,lo:[x,y,z],hi:[x+w,y+w,z],size:w,layer005:id,dx,dy:0,surfaces10:[{a,k:0}]}
}
const pin=part(1,8,8,0,1,2),empty=part(2,0,0,0,10,5),support=part(3,7,7,.01,4,8)
assert.deepEqual(nearest10([8,8,0],empty),[5,5,0])
assert.deepEqual(nearest10([1,1,2],empty),[1,1,0])
assert(mating10(pin,empty,10).cost>4)
assert(mating10(pin,support,10).cost<.02)
const connect=()=>contactsE([pin,empty,support],[1,0,0],[0,1,0],10)
const link=connect()[0]
assert.deepEqual(link,connect()[0])
assert.deepEqual(link.map(z=>z[0]),[1,3])
assert.equal(link[1][1]-link[0][1],6)
const retileNotes003=new WeakSet()
const env={W:420,H:297,A:[25,10,385,223],legacy445:()=>false,empty420:()=>false,doc31:()=>({model:{W:240,H:120}}),
 factor30:()=>1,paper31:()=>[97.5,61.5],page29:{querySelectorAll:()=>[]},
 hint30:()=>{},touch29:()=>{},labels30:()=>{},retileNotes003,tips44:()=>[],measureNote003:()=>({w:14,b:6})}
const items=Array.from({length:36},(_,i)=>({numbered003:true,text:String(i+1),id004:i,a:(i%9-4)*25,b:30*(Math.floor(i/9)-1.5)}))
const view={x:.5,y:.5,exploded005:true,bodyNotes003:{items,f:3,k:1,c:'#ff0000',h:2.5}}
const B={c:[2,3,0,0],v:[view]}
const layout=new Function('B',...Object.keys(env),functions('eskd5','syncStampForm5')+functions('wraps003','notes30')+'return layoutNotes003')(B,...Object.values(env))
function check(){
 assert.equal(layout(),0)
 const notes=B.notes30
 assert.equal(notes.length,items.length)
 const boxes=notes.map(n=>[n.x*420,n.y*297,n.x*420+14,n.y*297+6])
 const orient=([x,y,u,v],a,b)=>(u-x)*(b-y)-(v-y)*(a-x)
 function hits(p,q){
  const [x,y,u,v]=p,[a,b,c,d]=q
  if(Math.max(x,u)<Math.min(a,c)||Math.max(a,c)<Math.min(x,u)||Math.max(y,v)<Math.min(b,d)||Math.max(b,d)<Math.min(y,v))return false
  return orient(p,a,b)*orient(p,c,d)<=0&&orient(q,x,y)*orient(q,u,v)<=0
 }
 const lines=notes.map((n,j)=>{
  const a=217.5+n.a,b=121.5+n.b,[x,y,r,d]=boxes[j]
  return [[a,b,a<x?x:r,d],[x,d,r,d]]
 })
 lines.forEach((l,i)=>{for(const r of lines.slice(i+1))assert(!r.some(a=>l.some(b=>hits(a,b))))})
 assert(boxes.filter(([x,y])=>[51.5,185.5].includes(+y.toFixed(2))||[78.5,342.5].includes(+x.toFixed(2))).length>=30)
}
check()
retileNotes003.add(view)
check()
console.log('Exploded view OK: surface contacts, occupied corners, rows, crossing-free shelves, reflow')

// Every non-empty selection of edges must constrain new automatic shelves.
for(let edges11=1;edges11<15;edges11++){
 const testView={x:.5,y:.5,exploded005:true,edges11,bodyNotes003:{items:items.slice(0,4),f:1,k:3,c:'#005739',h:2.5,dotMM439:2,dotColor439:'#ababab'}}
 B.v=[testView];B.notes30=[]
 layout()
 assert.equal(B.notes30.length,4)
 for(const n of B.notes30){
  const x=n.x*420,y=n.y*297
  const side=y+6<61.5?1:y>181.5?2:x+14<97.5?4:x>337.5?8:0
  assert(side&edges11,'Outside allowed edges '+edges11)
  assert.deepEqual([n.f,n.k,n.c,n.h,n.dotMM439,n.dotColor439],[1,3,'#005739',2.5,2,'#ababab'])
 }
}
// Two neighbouring solids with no white seam. The upper one is another
// owner. A leader must take the clear lower exit when both are allowed.
const mm={a:126,b:126,s:1,owner004:[0,1,2],rows:Array.from({length:120},(_,j)=>j<59?[0,240,2]:[0,240,1])}
const e={...env,doc31:()=>({model:{W:240,H:120,mm}})}
B.v=[{x:.5,y:.5,exploded005:true,edges11:3,bodyNotes003:{items:[{...items[0],a:0,b:0}],f:1,k:1,c:'#005739',h:3}}];B.notes30=[]
new Function('B',...Object.keys(e),functions('eskd5','syncStampForm5')+functions('wraps003','notes30')+'layoutNotes003()')(B,...Object.values(e))
assert(B.notes30[0].y*297>181.5)
const inherit=new Function('B',functions('style11','pending004')+'return inherited11')(B)
const style=inherit(B.v[0],0)
assert.equal(style.overrides11[0].c,'#005739')
B.notes30[0].c='#000000'
assert.equal(style.overrides11[0].c,'#005739')
console.log('Edge combinations, contiguous surfaces, inherited annotation styles OK')

// A second view leaves no room. A failed layout must never erase the
// existing automatic annotation or edit its text.
const original=B.notes30[0]
original.c='#005739'
const existing={x:.5,y:.5}
B.v=[existing,{x:.5,y:.5}]
const crowded={...env,reflowE:new WeakSet([existing]),measureNote003:()=>({w:800,b:20})}
retileNotes003.add(existing)
new Function('B',...Object.keys(crowded),functions('eskd5','syncStampForm5')+functions('wraps003','notes30')+'layoutNotes003()')(B,...Object.values(crowded))
assert.equal(B.notes30.length,1)
assert.equal(B.notes30[0],original)
