// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const ctx={}
vm.runInNewContext(fs.readFileSync('src/album70.js','utf8'),ctx)
const lines=[],catalog=[]
for(const [i,text] of ['Верхний кронштейн','Стык профилей','Нижняя опора'].entries()){
 const y=100+400*i
 catalog.push({a:0,b:y-500,text})
 for(let j=0;j<90;j++)lines.push([110+j%9*10,y+Math.floor(j/9)*3,115+j%9*10,y+Math.floor(j/9)*3])
}
const pool=ctx.junctions70({lines,W:300,H:1000},catalog)
assert.equal(pool.length,3)
const choice=ctx.pickNodes70(pool,[{id:'J2',title:'Узел'},{id:'J2'},{id:'J8'}],3)
assert.equal(choice[0].label,'Узел')
assert.equal(new Set(choice.map(p=>p.id)).size,3)
for(const p of choice)for(const q of choice)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>p.radius*1.8)
assert.equal(ctx.pickNodes70(pool,[],2).length,2)
assert.equal(ctx.junctions70({lines:[],W:300,H:1000},catalog).length,0)
assert.equal(ctx.colorRole70('COMPOUND'),0)
assert.equal(ctx.colorRole70('Заклёпка'),3)
assert.equal(ctx.colorRole70('MacFOX 150'),2)
assert.equal(ctx.colorRole70('Соединитель'),1)
assert.equal(ctx.namedNotes70([{text:'COMPOUND'},{text:'MacFOX • 150'},{text:'MacFOX • 200'}]).length,1)
const data={mesh:[1,2,3]},model={sectionSource10:data}
const v={d:{model}}
const q={model,book29:{v:[]},album36:{others:[{model,book29:{v:[v]}}]}}
ctx.shareSources70(q,false)
assert.equal(v.d.model.sectionSource10,data)
const raw=JSON.stringify(q)
assert.equal(raw.split('"mesh"').length,2)
const saved=JSON.parse(raw)
ctx.shareSources70(saved,true)
assert.equal(saved.album36.others[0].model.sectionSource10,saved.model.sectionSource10)
assert.equal(saved.album36.others[0].book29.v[0].d.model.sectionSource10,saved.model.sectionSource10)
assert.throws(()=>ctx.shareSources70(JSON.parse(raw.replace('"sharedSection70":0','"sharedSection70":9')),true))
console.log('Album selection, anti-duplication, labels, palette and shared geometry')
