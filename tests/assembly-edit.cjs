// SPDX-License-Identifier: GPL-3.0-only
// Run from the repository root with node tests/assembly-edit.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const text=fs.readFileSync('src/gran.html','utf8')
function block(first,last){
 const a=text.indexOf(first),b=text.indexOf(last,a+first.length)
 assert(a>=0&&b>a,first)
 return text.slice(a,b)
}
const pick=Function(block('function bodyE(m,a,b)','async function arrangeE')+';return bodyE')()
const model={W:252,H:252,mm:{a:0,b:0,s:1,owner004:[0,9,7],rows:[[1,10,1,10,19,2]]}}
assert.equal(pick(model,2,0),8)
assert.equal(pick(model,16,0),6)
assert.equal(pick({...model,pickE:model.mm,mm:null},2,0),8)
assert.equal(pick(model,55,0),undefined)
const B={c:[2,3,0,0]}
const target=Function('B','W','H','clamp',block('function eskd5(b)','function syncStampForm5()')+block('function target(p,r)','function handle(e)')+';return target')(B,420,297,(x,l,r)=>Math.max(l,Math.min(x,r)))
assert.deepEqual(target([30,266],21),[42,266])
assert.deepEqual(target([310,280],21),[310,215])
assert.deepEqual(target([200,100],20),[200,100])
assert.equal(target([20,40],160),undefined)
B.c[3]=2
assert.deepEqual(target([419,290],10),[410,287])
const visible=Function(block('function visibleBodies003(','function layersDWG003(')+';return visibleBodies003')()
const small=visible({a:126,b:126,s:1,rows:[[0,1,1]]},[0,1],[0,1],['A'],[1],{W:1,H:1})
assert.equal(small.length,1)
assert.equal(small[0].area,1)
const labels=Function(block('function simpleLabels005(','function bbox(')+';return simpleLabels005')()
const names=Array.from({length:42},(_,i)=>'Rail '+i)
assert.equal(labels(names.map((text,id004)=>({text,id004})),names,Infinity).length,42)
console.log('Picking, one-pixel body, labels without count cut-off and sheet edge/stamp snapping OK')