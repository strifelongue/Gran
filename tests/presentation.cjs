// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync('src/presentation51.js','utf8')
function draw(dimensions){
 const B={v:dimensions.map(([w,h],i)=>({w,h,catalog004:i?[]:['a']})),presentation51:{projection:'top'},f:{name:'A&B'},c:[0,3]}
 const ctx={B,A:[14,51,392,219],model29:t=>t,retileNotes003:new Set(),esc29:s=>s.replaceAll('&','&amp;')}
 vm.runInNewContext(source,ctx)
 ctx.presentationLayout51()
 for(const t of B.v)assert.ok(Number.isFinite(t.z)&&t.z>0&&t.x>0&&t.x<1&&t.y>0&&t.y<1)
 assert.equal(ctx.retileNotes003.size,B.v.length)
 const frame=()=>ctx.presentationFrame51(B,420,297,1,2,true)
 assert.match(frame(),/A&amp;B/)
 return {B,frame}
}
const solo=draw([[250,400]])
assert.equal(solo.B.v[0].x,.5)
assert.doesNotMatch(solo.frame(),/Сверху/)
const pair=draw([[107,100],[200,100]])
assert.equal(pair.B.presentation51.stack,false)
assert.ok(pair.B.presentation51.split>.5)
assert.match(pair.frame(),/Сверху/)
pair.B.presentation51.split='"><bad/>'
assert.doesNotMatch(pair.frame(),/bad|NaN/)
pair.B.presentation51.en=true
assert.match(pair.frame(),/Top/)
assert.ok(draw([[107,100],[86,100]]).B.presentation51.split>=.6)
const wide=draw([[800,100],[500,100]])
assert.ok(wide.B.presentation51.stack)
assert.ok(wide.B.v[0].y<wide.B.v[1].y)
wide.B.table5=true
assert.match(wide.frame(),/Спецификация/)
assert.doesNotMatch(wide.frame(),/Общий вид/)

// A presentation heading becomes normal editable text, without a duplicate
// in the frame. An edge cluster must be selectable even near a model end.
pair.B.presentation51.nativeHeadings=true
assert.doesNotMatch(pair.frame(),/Overview|Top/)
const ctx={}
vm.runInNewContext(source,ctx)
const focus=ctx.presentationFocus51({W:50,H:400,lines:[[5,2,6,3],[8,2,7,3],[9,4,10,5],[15,200,16,201]]})
assert.ok(focus.y<50&&focus.radius>0)

const sheet={presentation51:{split:.4},v:[{}, {detailE:{}}]}
Object.assign(ctx,{B:sheet,W:420,H:297,A:[15,51,390,219],doc31:()=>({model:{W:30,H:130}}),factor30:()=>1,paper31:t=>[t===sheet.v[0]?92:287,150],leaderAnchor49:n=>[n.i?285:100,n.y0],wraps003:n=>({w:16,b:9}),crossLeader49:()=>false,noteStamp003:()=>1})
sheet.notes30=[0,1,1].map((i,k)=>({k:1,i,y0:110+k,text:'Bolt'}))
ctx.presentationRails51()
for(const n of sheet.notes30){
 assert(n.i?n.x*420>180:n.x*420<165)
 assert.equal(n.text,'Bolt')
}
