// SPDX-License-Identifier: GPL-3.0-only
// Exercise the sheet geometry without browser UI or user project files.
const fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('src/gran.html','utf8'),js=fs.readFileSync('src/draft47.js','utf8')
function part(s,start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a)
 assert(a>=0&&b>a,start)
 return s.slice(a,b)
}
const core=Function([
 part(html,' const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>',' const obj=(v,k='),
 part(html,' const circles=(x,r,t=',' function inside(o,p)'),
 part(html,' function mapped(o,fn)',' function transform(q)'),
 part(js,'function exact47(s)','function report47(err)'),
 js.slice(js.indexOf('function array47(a,b)')),
 `let rows,chosen,manual,typed47,last,active='edge',pts=[],H=297
 const placement47=null,B={},visible47=()=>true,$=()=>({}),act=()=>{},num=id=>id==='a47'?3:2
 const say47=r=>r,data=()=>rows,commit=out=>rows=out
 return {
  cut(o,cutters,p,grow=false){rows=[o,...cutters];trimCurve47({o,p},grow);return rows.slice(cutters.length)},
  point(s,start){pts=start?[start]:[];exact47(s);return last},
  array(o){chosen=[o];return array47([0,0],[12,-15])},
  circle(c,r){return {k:'circ',ctr:c,v:circles(c,r),closed:true}},curve47
 }`
].join('\n'))()
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,[x,y].join(' vs '))
const c=core.circle([0,0],5),line={v:[0,-6,0,6]}
for(const sign of [-1,1]){
 const [arc]=core.cut(c,[line],[sign*5,0])
 near(core.curve47(arc).len,Math.PI)
 assert(arc.v.every((v,i)=>i%2||v*sign<1e-6))
 const [more]=core.cut(arc,[{v:[2*sign,-6,2*sign,6]}],[0,5],true)
 assert(core.curve47(more).len>Math.PI)
}
assert.throws(()=>core.cut(c,[{v:[0,0,0,10]}],[5,0]))
const [arc]=core.cut(c,[core.circle([5,0],5)],[5,0])
near(core.curve47(arc).len,4*Math.PI/3)
assert.deepEqual(core.point('12,5;20,5'),[12.5,276.5])
assert.deepEqual(core.point('@20,-10',[1,3]),[21,13])
const polar=core.point('@10<90',[1,3]);near(polar[0],1);near(polar[1],-7)
assert.throws(()=>core.point('@20,10'))
assert.throws(()=>core.point('1e10,0'))
const array=core.array(c)
assert.equal(array.length,5);assert.deepEqual(array.at(-1).ctr,[24,-15])
assert.deepEqual(c.ctr,[0,0])
console.log('Drafting coordinates, arrays, circle and arc trimming OK')