// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict')
const read=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',file),'utf8')
const sheet=read('gran.html'),grips=read('grips47.js')
const part=(text,start,end)=>{
 const a=text.indexOf(start),b=text.indexOf(end,a)
 assert.ok(a>=0&&b>a,start);return text.slice(a,b)
}
const {dragValue47,gripAxis47,within47}=Function([
 part(sheet,' const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>',' const obj=(v,k='),
 part(sheet,' function within47(',' async function exact48('),
 part(read('layers47.js'),'function basis47(','function newInstances47('),
 part(read('detach47.js'),'function ends48(','function boundaries48('),
 part(grips,'function follow48(','function renderGrips47('),
 part(grips,'function choicesGrip47(','function gripPopup47('),
 part(grips,'function dragValue47(','function beginGrip47('),
 'const point30=e=>e.p,fmt47=n=>String(+n.toFixed(3));return {dragValue47,gripAxis47,within47}'
].join('\n'))()
const c={id:1,kind:'length',value:20,p:[0,0],q:[20,0]}
const flip={id:2,kind:'flip',value:false,p:[0,0],q:[0,5]}
const dynamic47={matrix:[.25,0,0,-.25],controls:[c,flip],actions:[
 {kind:'stretch',param:1,targets:[3]},{kind:'flip',param:2,targets:[3]}
]}
const edit={def:{dynamic47},params:{1:20,2:false},matrix:[0,2,-2,0],position:[10,20]}
const drag=(x,y)=>dragValue47({edit,c,p:[0,0],axis:gripAxis47(edit,c)},{p:[x,y]})
assert.deepEqual(gripAxis47(edit,c).pos,[10,30])
assert.equal(drag(900,1.25),22.5)
assert.equal(drag(0,-100),.001)
edit.params[2]=true
assert.deepEqual(gripAxis47(edit,c).pos,[10,10])
assert.equal(drag(900,-1.25),22.5)
c.options=[30,10,20,40]
assert.equal(drag(0,-4),30)
assert.equal(drag(10,11),10)
const box=[0,0,10,20],path=[0,0,3,10,10,20]
assert.ok(within47(path,box))
assert.ok(!within47([1,1,11,2,5,5],box))
assert.ok(!within47({g:[path,[3,-1,8,9,10,18]]},box))
console.log('Dynamic grips, rotated instances, flip, presets and DWG window containment OK')

const child={id:3,kind:'length',value:10,p:[20,0],q:[20,10],limits48:[7,5,50,5]}
dynamic47.controls.push(child)
dynamic47.actions[0].nodes48=[{id:3,pts:[0,1]}]
edit.params={1:28,2:false,3:10}
assert.deepEqual(gripAxis47(edit,child).pos,[15,34])
const step=x=>dragValue47({edit,c:child,p:[0,0],axis:gripAxis47(edit,child)},{p:[x,0]})
assert.equal(step(3),15)
assert.equal(step(80),50)
assert.equal(step(-20),5)
