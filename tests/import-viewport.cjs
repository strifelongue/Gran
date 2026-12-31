// SPDX-License-Identifier: GPL-3.0-only
// DWG/DXF import: browser CSS coordinates, CAD units and block ownership.
const assert=require('node:assert/strict')
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',name),'utf8')
const html=read('gran.html')
function part(a,b,text=html){
 const start=text.indexOf(a),end=text.indexOf(b,start)
 assert(start>=0&&end>start,a)
 return text.slice(start,end)
}
const cv={
 clientWidth:1398,clientHeight:610,setPointerCapture(){},
 getBoundingClientRect(){return {left:75,top:60,width:this.clientWidth+.375,height:this.clientHeight-.25}}
}
const view=Function('cv',[
 'let W,H,K,X,Y,g,box;const show=()=>{};',
 part(' let fitBounds47',' function reset(){'),
 part(' cv.onwheel=e=>{',' cv.onpointerup=e=>{'),
 'fitBounds47=[0,0,1240,490];sizeCad47();',
 'return {resize:sizeCad47,get:()=>({W,H,X,Y,K,box}),pixel:pixelCad47}'
].join('\n'))(cv)
function mouse(u,v){
 const r=cv.getBoundingClientRect()
 return {clientX:r.left+r.width*u,clientY:r.top+r.height*v,button:0,pointerId:1,preventDefault(){}}
}
const world=(u,v)=>{
 const {W,H,X,Y,K}=view.get()
 return [X+u*W/K,Y-v*H/K]
}
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8))
cv.clientWidth=914;cv.clientHeight=391;view.resize()
near(world(.5,.5),[620,245])
near(view.pixel(mouse(.7,.3)),[914*.7,391*.3])
const anchor=world(.25,.3)
cv.onwheel({...mouse(.25,.3),deltaY:-100})
near(world(.25,.3),anchor)
cv.onpointerdown({...mouse(.25,.3),button:1})
cv.onpointermove(mouse(.35,.25))
near(world(.35,.25),anchor)
cv.onpointercancel(mouse(0,0))
const center=world(.5,.5),scale=view.get().K
cv.onpointerdown(mouse(.35,.25))
cv.clientWidth=1398;cv.clientHeight=610;view.resize()
cv.onpointermove(mouse(.85,.75))
near(world(.5,.5),center)
const {box,K,W,H}=view.get()
assert.equal(scale,K)
near(world(box[0]/W,box[1]/H),anchor)
near([box[0]+box[2],box[1]+box[3]],[.85*W,.75*H])
cv.onlostpointercapture(mouse(0,0))
assert.equal(view.get().box,null)

const {strokes10,clippedPattern47,expand47,make}=Function([
 part('function hatch46(row','function dash46('),
 part('function clipFill(','async function cad55('),
 part(' function within47(',' async function exact48('),
 part('function expand47(','function selectPaths47('),
 read('hatch10.js'),
 'const mapped=(o,fn)=>({...o,v:fn(o.v)}),sub=(p,q)=>p.map((x,i)=>x-q[i]),unique47=n=>n,id47=()=>1;',
 part('function dynamicDef47(','window.cadRuns47=',read('detach47.js')),
 'return {strokes10,clippedPattern47,expand47,make:dynamicDef47}'
].join('\n'))()
const pat={rings:[[0,0,10,0,10,10,0,10]]},cache=new Map()
const clip=clippedPattern47(pat,[0,0,8,10],cache)
assert.equal(clippedPattern47(pat,[0,0,8,10],cache),clip)
assert.equal(pat.rings[0][2],10)
const strokes=strokes10({v:clip.rings[0],hatch10:{angle:0,scale:1,rows:[[0,0,0,0,1]]},masks47:[[[3,-1,5,-1,5,11,3,11]]]})
assert(strokes.length>=18)
for(const [x,y,a,b] of strokes)assert(x>=0&&a<=8&&(x>=5||a<=3))
const rows=[{instance47:'a',v:[10,20]},{instance47:'a',v:[11,21]},{instance47:'b',v:[12,22]}]
assert.deepEqual(expand47({draw47:rows},[rows[0]]),rows.slice(0,2))
const graph={name:'Bracket',matrix:[1,0,0,1,10,20],static47:true}
const def=make({graph,rows:rows.slice(0,2)},[],1,0,0)
assert.equal(def.items.length,2)
assert.deepEqual(def.items[1].v,[1,1])
assert(!def.dynamic47)
assert(make({graph:{...graph,static47:false},rows},[],1,0,0).dynamic47)
console.log('CAD viewport, clipped hatches and insert selection OK')