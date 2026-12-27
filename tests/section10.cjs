// SPDX-License-Identifier: GPL-3.0-only
// Build assets first so the test uses Gran's own triangulator.
const assert=require('node:assert/strict'),fs=require('node:fs')
const T=require('../dist/app/models/lib/three.core.js')
const read=name=>fs.readFileSync('src/'+name,'utf8')
const main=read('gran.html')
const range=(start,end)=>main.slice(main.indexOf(start),main.indexOf(end,main.indexOf(start)))
const {sliceMesh10,sectionLines10,strokes10,parsePat10,magnet10}=Function(read('section10.js')+'\n'+range('function hatch46(row','function dash46(')+'\n'+read('hatch10.js')+'\n'+range('function magnet10(','function dragText10(')+'\nreturn {sliceMesh10,sectionLines10,strokes10,parsePat10,magnet10}')()
const cube=s=>new T.BoxGeometry(s,s,s).toNonIndexed().attributes.position.array
function volume(mesh){
 let sum=0
 for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i+=9){
  const [a,b,c]=[0,3,6].map(j=>new T.Vector3().fromArray(block,i+j))
  sum+=a.dot(b.cross(c))/6
 }
 return sum
}
const planes=[0,1,2].map(axis=>({axis,side:axis===1?1:-1,at:0}))
const base=Float64Array.from(cube(2))
base.faces=Uint32Array.from({length:12},(_,i)=>(i>>1)+1)
const cad={mesh:base,owner004:new Uint32Array(7).fill(1)}
for(let n=1;n<=3;n++){
 const r=sliceMesh10(cad,planes.slice(0,n),T)
 assert(!r.open)
 assert(r.mesh.faces.every(id=>r.owner004[id]===1))
 assert(Math.abs(volume(r.mesh)-8/2**n)<1e-8)
 assert.equal(base.length,108)
}
const other=[{axis:0,at:.25,side:1}]
const cut=sliceMesh10(cad,other,T)
assert(Math.abs(volume(cut.mesh)-3)<1e-8)
const hole=cube(1)
for(let i=0;i<hole.length;i+=9)for(let k=i;k<i+3;k++)[hole[k],hole[k+3]]=[hole[k+3],hole[k]]
const shell={mesh:{blocks410:[cube(2),hole],bodyIds003:new Uint32Array(24).fill(1)}}
const hollow=sliceMesh10(shell,other,T)
assert(!hollow.open)
assert(Math.abs(volume(hollow.mesh)-2.75)<1e-8)
const pat=parsePat10('; Test\n*H1, Section\n0, 0,0, 0,1\n*H2\n90, 0,0, 0,1, 1,-1')
assert.equal(pat.size,2)
assert.throws(()=>parsePat10('*bad\n0,0,0,0,0'))
const v=[0,0,10,0,10,10,0,10],holes=[[2,2,8,2,8,8,2,8]]
const lines=strokes10({v,holes,hatch10:{rows:pat.get('H1'),angle:0,scale:1}})
assert.deepEqual(lines.filter(a=>a[1]===4),[[0,4,2,4],[8,4,10,4]])
assert.equal(magnet10(.503,[{pos:.5}],null,1000).pos,.5)
assert.equal(magnet10(.507,[{pos:.5}],null,1000),null)
assert.equal(magnet10(.507,[],{pos:.5},1000).pos,.5)
console.log('OK CAD, three cuts, flipped offset, hollow shell, PAT holes and text snap hysteresis')

function hatch(cut,yaw,alt){
 const m={}
 sectionLines10({...cut,params:{yaw,alt,up:'Z'}},m,[0,0,1/4])
 return m.sectionHatch10||[]
}
assert(!hatch(hollow,90,0).length)
const hatched=hatch(hollow,-90,0)
assert(hatched.length>40)
for(const [x,y,a,b] of hatched)for(let k=0;k<=20;k++){
 const u=x+(a-x)*k/20,v=y+(b-y)*k/20
 assert(Math.max(Math.abs(u-412),Math.abs(v-412))>=199-1e-6,'void')
}
const right=cube(2).map((v,i)=>i%3===0?v+2:v)
const pair={mesh:{blocks410:[cube(2),right],bodyIds003:new Uint32Array(24).fill(1).fill(39,12)}}
const pairCut=sliceMesh10(pair,planes.slice(2),T)
const traces=hatch(pairCut,0,90)
assert(traces.length>30)
assert(traces.every(([x,y,a,b])=>((x+a)/2<412?(b-y)>0:(b-y)<0)&&a>x))
const corner=sliceMesh10(cad,planes,T)
assert.equal(corner.caps.length,3)
assert(hatch(corner,45,35).length>40)
assert(!hatch(corner,-135,-35).length)
assert(!sliceMesh10(cad,[{...planes[2],at:1}],T).caps.length)
console.log('OK automatic hatching, voids, adjacent bodies, three planes, backfaces, tangent plane')

const drawing={c:[2],v:[{link004:'parent'}]}
const sec=Function('B','document','paper31','measureNote003','slant32','esc29','frameTop5','clamp',
 read('section10.js')+'\nconst doc31=t=>t.d;return {sectionMark10,sectionMarks10,sectionHits10,sectionFrame10}')(
 drawing,{documentElement:{lang:'ru'}},(t,[x,y])=>[x*t.scale+t.x,y*t.scale+t.y],()=>({em:6}),()=>'',s=>s,()=>5,(v,l,h)=>Math.max(l,Math.min(v,h)))
const front={...cad,params:{yaw:0,alt:0,up:'Z'},registration004:[0,0,.25]}
const mark=sec.sectionMark10(front,{},[planes[0]])
assert.equal(mark.letter,'А')
assert(mark.lines[0].v[0]===412&&mark.lines[0].v[2]===412)
const tip={x:412,y:412}
sec.sectionHits10(front,sec.sectionFrame10(front,{},front.registration004),[tip])
assert.equal(tip.id,0)
assert.deepEqual(tip.p,[0,-1,0])
Object.assign(drawing.v[0],{x:10,y:15,scale:.1})
mark.parent='parent'
drawing.v.push({cutMark10:mark,d:{model:{W:824}},scale:.1,x:120,y:20})
assert.equal(sec.sectionMark10(front,{},planes).letter,'Б')
const original=sec.sectionMarks10(false)
assert(original.includes('А–А')&&original.match(/>А</g).length===2)
drawing.v[0].scale=.2
assert.notEqual(original,sec.sectionMarks10(false))
mark.letter='В'
mark.title='Разрез {A}–{A}'
assert(sec.sectionMarks10(false).includes('Разрез В–В'))
drawing.v.shift()
assert(!sec.sectionMarks10(false).includes('<path'))
console.log('Section mark OK: linked letters, camera pick, source scale and deletion')

// A thin strip at 45 degrees next to a different cut must not vanish
// between parallel hatch rows. Both walls of the same tube are separate.
const {movePlane10,cutDimensions10}=Function('clamp',read('section10.js')+';return {movePlane10,cutDimensions10}')((v,l,h)=>Math.max(l,Math.min(v,h)))
const l=mark.lines[0]
assert.equal(movePlane10(l,l.step*.5*.15,.15),.5)
assert.equal(movePlane10(l,10000,.25),-1)
assert.equal(movePlane10({...l,depth:true},10,.25),l.at)
const bars=[]
for(const off of [-13,13]){
 const vertices=[[-110,-110+off],[110,110+off],[111,109+off],[-109,-111+off]]
 for(const i of [0,1,2,2,3,0])bars.push(vertices[i][0],-vertices[i][1],0)
}
const cuts=hatch({mesh:Float64Array.from(bars),caps:[{body:1,axis:2,side:-1,first:0,last:4}]},0,90)
assert(cuts.length>60)
for(const [x,y,a,b] of cuts)assert(Math.hypot(a-x,b-y)<12)
const oldDim={model:{lines:[[1,2,3,4]]},sheet31:[{refs:[{n:0,t:.5}]}]}
const ref={px:1,point:()=>[0,0]}
assert.equal(cutDimensions10(oldDim,{lines:[[2,1,3,5]]},ref,ref)[0].lost,true)
assert.equal(cutDimensions10(oldDim,{lines:[[2,3,4,5],[1,2,3,4]]},ref,ref)[0].refs[0].n,1)
console.log('OK section travel, bounds, depth, thin diagonal faces and dimension relinking')
