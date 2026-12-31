// SPDX-License-Identifier: GPL-3.0-only
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const ctx=vm.createContext({})
for(const f of ['album70','cameras93']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src',f+'.js'),'utf8'),ctx)
}
const pool=['A','A','B','B','C'].map((camera,i)=>({
 camera,id:'J'+(i+1),location:'zone '+i,names:['Bracket '+i,'Rail'],
 projection:camera==='A'?undefined:{},score:[20,18,17,100,2][i]
}))
const pick=(ids,limit=3,input=pool)=>Array.from(ctx.select93(input,ids.map(id=>({id,title:'Joint '+id})),limit))
assert.deepEqual(pick(['J1','J2','J3']).map(n=>n.id),['J1','J5','J3'])
assert.deepEqual(pick(['J4','J5','J1']).map(n=>n.label),['Joint J4','Joint J5','Joint J1'])
assert.equal(new Set(pick(['unknown','J1','J1']).map(n=>n.camera)).size,3)
assert.equal(pick([],2).length,2)
assert.deepEqual(pick(['J2','J1'],3,pool.slice(0,2)).map(n=>n.id),['J2','J1'])
assert.deepEqual(pick([],3,[]),[])
assert.equal(pick(['J2','J1','J4','J3','J5'],5).length,5)
console.log('Camera selection OK')
assert.equal(ctx.nodeTitle93('Узел 01 · Узел 01 · Крепление'), 'Крепление')
assert.equal(ctx.nodeTitle93('Detail 02 · Joint'), 'Joint')
assert.equal(ctx.nodeTitle93('H20 / L20'), 'H20 / L20')
assert.equal(ctx.albumTitle93('Участок станины','участок.obj',['L20'],'',false),'Участок · Узлы соединений')
assert.equal(ctx.albumTitle93('Участок фасада','участок.obj',['L20'],'Название — Участок фасада',false),'Участок фасада')
assert.equal(ctx.albumTitle93('A2 assembly','X.step',['A2'],'',true),'A2 assembly')
