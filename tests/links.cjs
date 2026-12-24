// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/links.cjs from the repository root.
const fs=require('node:fs'),assert=require('node:assert/strict')
const h=fs.readFileSync('src/gran.html','utf8')
function block(from,to){
 const a=h.indexOf(from),b=h.indexOf(to,a+1)
 assert(a>=0&&b>a,from)
 return h.slice(a,b)
}
const strokes=Function('window',block('window.strokes28=',"$('bar25').insertAdjacentHTML")+';return window.strokes28')({})
for(const color of ['#751b55','#0d3856']){
 let line
 strokes({model:{lines:[[1,2,3,4]]},opts:{weight:2,colors:['','',color]}},true,(_,f,c)=>line=c)
 assert.equal(line,color)
}
const labels=Function(block('function simpleLabels005','function bbox(')+';return simpleLabels005')()
const names=['Профиль A - Профиль A-1234567-3D Проект 1','Профиль A - Профиль A-1234568-3D Проект 1']
const items=names.map((text,id004)=>({text,id004}))
const compact=labels(items,names,Infinity)
assert.deepEqual(compact.map(n=>n.raw005),names)
assert.deepEqual(compact.map(n=>n.text),['Профиль A · 1234567','Профиль A · 1234568'])
const body=(id,x)=>({id,box:[x,0,x+10,10]})
const p={scale:2,parts:[body(0,0),body(1,100),body(2,200)],linksE:[]}
const edit={t:{},binding:true,selected:new Set(),adding:false}
const buttons={}
function $(k){return buttons[k]??={}}
const g=Function('edit','$','p','doc31','bodyE','saveGuidesE','syncLinks8','renderLinks8','paintE',
 'let dragE;'+block('function guidePointE','function linkEndsE')+block('function selectLinkE','function lineWindow8')+';return {addEnd8,selectLinkE}')(
 edit,$,p,()=>({model:{partsE:p}}),()=>null,change=>Object.assign(p,change),()=>{},()=>{},()=>{})
function link(x,y){
 $('add8').onclick()
 g.addEnd8({partsE:p},x,5)
 g.addEnd8({partsE:p},y,5)
}
link(5,105);link(105,205);link(5,205);link(105,5)
assert.equal(p.linksE.length,3)
g.selectLinkE(0);g.selectLinkE(2,true);g.selectLinkE(1,true);g.selectLinkE(1,true)
assert.deepEqual([...edit.selected],[0,2])
$('remove8').onclick()
assert.deepEqual(p.linksE,[[[1,0,0],[2,0,0]]])
g.selectLinkE(0);$('remove8').onclick()
assert.deepEqual(p.linksE,[])
link(4,202)
assert.deepEqual(p.linksE,[[[0,-.5,0],[2,-1.5,0]]])
console.log('Outline palette, drawing IDs, add, reverse duplicate, Ctrl toggle, bulk delete and empty guide set OK')
