// SPDX-License-Identifier: GPL-3.0-only
const fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('src/gran.html','utf8')
function block(a,b){
 const start=html.indexOf(a),end=html.indexOf(b,start)
 assert(start>=0&&end>start)
 return html.slice(start,end)
}
const {autoColors,capture6,brush6,setBrush6,validTone6,pigment6,encode6}=Function(
 block('const triplet=x','function noteDistance48')+
 block('const normalMaps6=','function guidesFor')+
 'return {autoColors,capture6,brush6,setBrush6,validTone6,pigment6,encode6}')()
const opts={custom:'#001234',colors:['','','','','#88bcde','#69a4c4','#d8ebff','#387292','#999999']}
const d={tones:[5,0,1,2,-1],opts}
setBrush6(d,'#d5620a')
d.tones[1]=brush6(d,5)
setBrush6(d,'#000000')
d.tones[2]=brush6(d,5)
setBrush6(d,'#ffffff')
d.tones[3]=brush6(d,5)
const saved=JSON.parse(JSON.stringify(d))
assert(saved.tones.every(validTone6))
assert.deepEqual(saved.tones.slice(0,4).map(t=>pigment6(t,saved.opts,1,.7)),
 ['#001234','#d5620a','#000000','#ffffff'])
assert(![65031,0x2000000,-2,6.2,'5',null].some(validTone6))
const rect=(x,w)=>({box:[x,0,x+w,6],paths:[[x,0,x+w,0,x+w,6,x,6]]})
const samples=[rect(0,3),rect(3,4),rect(7,3)]
const ids=Array.from({length:60},(_,j)=>j%10>=3&&j%10<7?3:0)
const g=capture6({rows:[],s:1,a:126,b:126},ids,[0,-.8,.6,.8,0,.6],10,6)
const m={skin39:[],pickE:g}
const colors=autoColors(samples,m)
assert.deepEqual(colors,[encode6(0,-.8),encode6(.8,0),encode6(0,-.8)])
assert.deepEqual(autoColors(samples,JSON.parse(JSON.stringify(m))),colors)
assert.notEqual(pigment6(colors[0],opts,1,.7),pigment6(colors[1],opts,1,.7))
assert.notEqual(pigment6(colors[0],opts,1,.7),pigment6(colors[0],opts,4,.7))
const ring=rect(0,10)
ring.paths.push([3,0,7,0,7,6,3,6])
const map=capture6({rows:[],s:1,a:126,b:126},ids,[0,-.8,.6,.8,0,.6],10,6)
assert.equal(autoColors([ring],{skin39:[],pickE:map})[0],colors[0])
const weld=Function(block('function microEdge6(','function trace(')+'return fillLines6')()
const edges=[[0,1,1,1],[1,1,1.00015,1],[1.00015,1,1.0002,1],[1.0002,1,4,1],[1,1.0001,2,2]]
const clean=weld(edges)
assert.deepEqual(clean[3],[1,1,4,1])
assert.deepEqual(clean[4],edges[4]) // nearby but disconnected
assert.equal(edges[3][0],1.0002)
const noise=Array(60).fill(0)
noise[35]=3
const plane={skin39:[],pickE:capture6({rows:[],s:1,a:126,b:126},noise,[0,-.8,.6,.8,0,.6],10,6)}
assert.equal(autoColors([rect(0,10)],plane)[0],colors[0])
assert.deepEqual(plane.curves6,{})
const cylinder={skin39:[],pickE:capture6({rows:[],s:1,a:126,b:126},
 Array.from({length:60},(_,i)=>(i%10)*3),
 Array.from({length:10},(_,i)=>[(i-4.5)/5,0,.5]).flat(),10,6)}
autoColors([rect(0,10)],cylinder)
const [a,b,x,y,u,v]=cylinder.curves6[0]
assert.notEqual(a,b)
assert.deepEqual([x,y,u,v],[0,3,10,3])
// Split cap faces share a highlight. The adjacent plain face gets none.
const dome={skin39:[],mm:{N:[null,[0,0,1],[0,0,1]],s:1,a:125,b:125,
 rows:Array.from({length:8},()=>[0,6,1,6,8,2]),caps6:[0,7,0]}}
autoColors([rect(0,3),rect(3,3),rect(6,2)],dome)
assert.deepEqual(JSON.parse(JSON.stringify(dome)).domes6,{0:[3,3,3],1:[3,3,3]})
const render=Function('window','fmt','rule46',
 block('const triplet=x','function noteDistance48')+
 block('function capFill6(','function scene(')+block('function svg(sh)','async function rasterPNG(')+
 'return {capFill6,svg,vectorPDF}')({svg26:()=>''},n=>n,()=>'')
const fill=render.capFill6(dome.domes6[0],opts.colors.with(2,'#163854'),0,.5)
const scene={w:8,h:6,pad:0,items:[{paths:rect(0,6).paths,fill,close:true}]}
assert.match(render.svg(scene),/<radialGradient/)
assert.match(render.vectorPDF(scene),/\/ShadingType 3 /)
console.log('OK visible normals, holes, palette, independent RGB, legacy swatch, JSON round trip')
