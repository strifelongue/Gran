// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function between(a,b){
 const start=html.indexOf('function '+a+'('),end=html.indexOf('function '+b+'(',start)
 assert(start>=0&&end>start)
 return html.slice(start,end)
}
const {pick,cross}=Function('clamp',between('segclip','trim')+between('pickSketch420','sketch420')+
 'return {pick:pickSketch420,cross:crossSketch420}')((v,l,h)=>Math.max(l,Math.min(h,v)))
const line={v:[0,0,20,0,30,10],w:.25,c:'#234567'}
const dot={v:[19,-1,21,-1,21,1,19,1],closed:true,fill:'#fff000'}
const plate={v:[0,-10,50,-10,50,20,0,20],closed:true,fill:'#446688'}
const hatch={...plate,hatch10:{}}
assert.equal(pick([line,hatch],[5,0],.25).o,line)
assert.equal(pick([line,hatch],[5,7],.25).o,hatch)
const hole={...plate,holes:[dot.v]}
for(const scale of [.25,.6,1,2,16]){
 const radius=5/scale
 assert.equal(pick([plate,line,dot],[20,0],radius).o,dot)
 assert.equal(pick([plate,dot,line],[20,0],radius).o,line)
 assert.equal(pick([line,hole],[20,0],radius).o,line)
 assert.equal(pick([plate,line],[18,0],radius).o,line)
 assert.equal(pick([plate,line],[18,2],radius).o,plate)
 assert.equal(pick([line,{...plate,fill:null}],[18,0],radius,true).o,line)
 assert.equal(pick([line],[10,100],radius),null)
}
assert(!cross(line,[5,4,12,8]))
assert(cross(line,[24,3,26,6]))
assert(!cross(hole,[19.5,-.5,20.5,.5]))
assert(cross(plate,[19.5,-.5,20.5,.5]))
console.log('Sheet picks, stacking, holes and crossing windows OK')
