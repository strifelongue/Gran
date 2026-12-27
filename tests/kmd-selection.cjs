// SPDX-License-Identifier: GPL-3.0-only
// Coordinate-frame invariance, hardware identity and paper-space annotations.
const fs=require('node:fs'),assert=require('node:assert/strict')
const text=fs.readFileSync('src/gran.html','utf8')
function range(a,b){
 const start=text.indexOf(a),end=text.indexOf(b,start)
 assert(start>=0&&end>start)
 return text.slice(start,end)
}
const {patternK6,projectK6,sourceK6,fastenerK6,kmdNote6,alignGroup6}=Function('W','H','measureNote003','clamp',
 range('function fastenerK6(','async function exact003(')+
 range('const mmK6=','function featuresOnK6(')+
 range('function kmdNote6(','function kmdShelf6(')+
 range('function alignGroup6(',"$('alignPick6').onchange")+
 'return {patternK6,projectK6,sourceK6,fastenerK6,kmdNote6,alignGroup6}')(420,297,z=>z,(n,a,b)=>Math.max(a,Math.min(n,b)))
assert.deepEqual(fastenerK6('Болт М10х90 нерж. DIN 933'),{hardware:'Болт',d:10,len:90})
assert.deepEqual(fastenerK6('Заклепка - 5_0х12 Аl_А2'),{hardware:'Заклёпка',d:5,len:12})
assert.equal(fastenerK6('Пластина 100х200'),undefined)
const mesh={},blocks=[]
for(const insert of [77,78])for(const x of [0,27])for(const y of [0,29.5]){
 const a=x+(insert-77)*400
 blocks.push({insert,capped:true,rings6:[[a,y,2,0,0,1,4],[a,y,5,0,0,1,4]]})
}
blocks.push({insert:77,rings6:[[13,15,2,0,0,1,11],[13,15,5,0,0,-1,11]]})
sourceK6(mesh,blocks)
for(const up of ['X','Y','Z'])for(const alt of [19,60,90]){
 mesh.shiftK6=[{dx:47,dy:80}]
 const proj=projectK6(mesh,{up,yaw:-115,alt},0,0,2,0,0)
 const opts=patternK6(proj[1],proj)
 assert.deepEqual([opts[0].list.length,opts[0].step,opts[0].second],[4,27,29.5])
 assert.equal(opts.at(-1).list.length,8)
 assert.equal(patternK6(proj.at(-1),proj)[0].list.length,1)
}
const holes=[0,70,140,210].map(y=>({id:0,p:[10,y,3],n:[1,0,0],d:12}))
const extra=[{...holes[0],id:1},{...holes[0],d:14},{...holes[0],p:[13,70,3]}]
const row=patternK6(holes[1],[...holes,...extra])[0]
assert.equal(row.list.length,4)
assert.equal(row.step,70)
assert.equal(kmdNote6(4,{number:'4',distance:'70'}).text,'3 × 70 = 210 мм')
assert(kmdNote6(4,{number:'1',distance:'70'}).error)
assert.equal(kmdNote6(1,{hardware:'Заклёпка',qty:'4',dia:'4',spacing:'27',spacing2:'29.5'}).mark5.sub,'Шаг 27 × 29,5 мм')
const notes=[{x:.2,y:.4,w:10,b:10,a:23},{x:.3,y:.1,w:40,b:12},{x:.6,y:.7,w:24,b:30}]
assert(alignGroup6(notes,'center'))
assert(alignGroup6(notes,'gapy'))
for(const n of notes)assert(Math.abs(n.x*420+n.w/2-89)<1e-8)
assert.equal(notes[0].a,23)
assert(Math.abs((notes[0].y-notes[1].y)*297-12-((notes[2].y-notes[0].y)*297-10))<1e-8)
console.log('OK: local rivet grid, true pitch, face and body isolation, row dimension, text centres')
const rivet=kmdNote6(1,{hardware:'Заклёпка',qty:'4',dia:'4',spacing:'27'},true)
assert.equal(rivet.text,'Rivet ⌀4   4 pcs')
assert.equal(rivet.mark5.sub,'Pitch 27 mm')
assert.equal(kmdNote6(2,{count:'2',width:'8'},true).text,'2 holes ⌀8')
assert.equal(kmdNote6(1,{hardware:'Шайба',qty:'2',dia:'12'},true).text,'Washer ⌀12   2 pcs')
