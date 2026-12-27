// SPDX-License-Identifier: GPL-3.0-only
// Static teaching model only. No file or network access.
import * as T from 'three'
const $=id=>document.getElementById(id)
const r=new T.WebGLRenderer({antialias:true,canvas:$('scene')})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,6000)
scene.background=new T.Color(0xeaf0f6)
const light=new T.DirectionalLight(0xfffaf5,2.4)
light.position.set(3,8,4)
scene.add(light,new T.HemisphereLight(0xffffff,0xadc2de,1.9))
const vertices=[null],groups=[]
for(const line of $('mesh').textContent.split('\n')){
 const [key,...a]=line.trim().split(/ +/)
 if(key==='o')groups.push([])
 if(key==='v')vertices.push(a.map(Number))
 if(key==='f')groups.at(-1).push(...a.flatMap(i=>vertices[i]))
}
const offsets=JSON.parse($('moves').textContent)
const parts=groups.map((points,i)=>{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.computeVertexNormals()
 const color=[12,13,33].includes(i)?0xf46823:[0,5,8,18,23].includes(i)?0x3379a1:0xb0cadb
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color,metalness:.22,roughness:.52,side:T.DoubleSide}))
 m.add(new T.LineSegments(new T.EdgesGeometry(g,28),new T.LineBasicMaterial({color:0x183950})))
 scene.add(m)
 return m
})
function bounds(t){
 parts.forEach((m,i)=>m.position.fromArray(offsets[i]).multiplyScalar(t))
 return new T.Box3().setFromObject(scene)
}
const assembled=bounds(0),exploded=bounds(1)
let yaw=.52,tilt=.43,zoom=1,drag,playing=false,time=0,previous=0
function draw(){
 const t=+$('amount').value/100
 $('read').textContent=Math.round(t*100)+'%'
 const box=assembled.clone()
 box.min.lerp(exploded.min,t);box.max.lerp(exploded.max,t)
 const center=box.getCenter(new T.Vector3()),d=box.getSize(new T.Vector3())
 const aspect=innerWidth/innerHeight
 const w=Math.abs(Math.cos(yaw))*d.x+Math.abs(Math.sin(yaw))*d.z
 const height=Math.cos(tilt)*d.y+Math.abs(Math.sin(tilt))*(Math.abs(Math.sin(yaw))*d.x+Math.abs(Math.cos(yaw))*d.z)
 const h=Math.max(height*1.35,w/aspect*1.11)/2/zoom
 Object.assign(camera,{left:-h*aspect,right:h*aspect,top:h,bottom:-h})
 camera.position.setFromSphericalCoords(2000,Math.PI/2-tilt,yaw).add(center)
 camera.lookAt(center);camera.updateProjectionMatrix()
 parts.forEach((m,i)=>m.position.fromArray(offsets[i]).multiplyScalar(t))
 r.render(scene,camera)
}
function resize(){r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(innerWidth,innerHeight);draw()}
window.onresize=resize;resize()
const c=$('scene')
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
c.onlostpointercapture=()=>drag=null
c.onpointermove=e=>{
 if(!drag)return
 yaw-=(e.clientX-drag[0])*.009;tilt=T.MathUtils.clamp(tilt+(e.clientY-drag[1])*.009,-1.52,1.52)
 drag=[e.clientX,e.clientY];draw()
}
c.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.5,6);draw()}
function stop(){playing=false;$('play').textContent='▶';cancelAnimationFrame(previous)}
function frame(now){
 if(!playing)return
 $('amount').value=50-50*Math.cos((now-time)/1300)
 draw();previous=requestAnimationFrame(frame)
}
$('amount').oninput=()=>{stop();draw()}
$('play').onclick=()=>{
 if(playing)return stop()
 playing=true;time=performance.now()-1300*Math.acos(1-+$('amount').value/50)
 $('play').textContent='Ⅱ';frame(performance.now())
}
$('reset').onclick=()=>{stop();yaw=.52;tilt=.43;zoom=1;$('amount').value=0;draw()}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('play').click()