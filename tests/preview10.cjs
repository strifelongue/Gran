// SPDX-License-Identifier: GPL-3.0-only
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const h=fs.readFileSync('src/gran.html','utf8'),d=JSON.parse(fs.readFileSync('src/en.json'))
for(const [ru,en] of [['ЕСКД','ESKD'],['СПДС','SPDS']]){
 for(const [key,value] of Object.entries(d))if(key.includes(ru))assert(value.includes(en),key)
 for(const [key,prefix] of [['Стандарт','Standard'],['Авторский','Custom']])assert.equal(d[key+' · '+ru],prefix+' · '+en)
}
assert(!/ESCD|ECDC|ESCO standard|SPDC/.test(JSON.stringify(d)))
const align=Function('W','H','measureNote003','clamp',h.slice(h.indexOf('function alignGroup6('),h.indexOf("$('alignPick6').onchange"))+'return alignGroup6')(210,297,n=>n,(x,a,b)=>Math.max(a,Math.min(x,b)))
const notes=[{x:.3,y:.1,w:12,b:12},{x:.1,y:.3,w:39,b:19},{x:.5,y:.6,w:25,b:9}]
assert(align(notes,'center'))
assert(align(notes,'gapy',5))
for(const [i,n] of notes.entries()){
 assert(Math.abs(n.x*210+n.w/2-69)<1e-6)
 if(i)assert(Math.abs(297*(n.y-notes[i-1].y)-notes[i-1].b-5)<1e-6)
}
const old=JSON.stringify(notes)
assert(!align(notes,'gapy',300));assert.equal(JSON.stringify(notes),old)
const separate=Function(h.slice(h.indexOf('function separate10('),h.indexOf('function layers005('))+'return separate10')()
const box=i=>({x:0,y:0,w:8,h:8,dx:0,dy:0,size:12,layer005:i,proj9:Array.from({length:8},(_,j)=>[Math.cos(j*Math.PI/8),Math.sin(j*Math.PI/8),-4,4])})
let parts=[box(1),box(2)]
separate(parts,100,1);assert(Math.hypot(parts[1].dx,parts[1].dy)>=8)
console.log('OK ESKD/SPDS, text alignment, invalid spacing rollback, overlap relief')
