// SPDX-License-Identifier: GPL-3.0-only
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const page=fs.readFileSync('src/gran.html','utf8'),ctx={}
for(const name of ['up82','circles5']){
 const start=page.indexOf('function '+name+'(')
 assert.ok(start>=0)
 vm.runInNewContext(page.slice(start,page.indexOf('\n}',start)+2),ctx)
}
assert.equal(ctx.up82('# Blender 5.3.1\n# www.blender.org','Z'),'Y')
assert.equal(ctx.up82('# Blender 5\n# up: Z','Y'),'Z')
assert.equal(ctx.up82('# X-up','Y'),'X')
assert.equal(ctx.up82('o Blender','Z'),'Z')
vm.runInNewContext(fs.readFileSync('src/album70.js','utf8'),ctx)
assert.equal(ctx.family70('Document.123'),'')
assert.equal(ctx.family70('Cube.001'),'')
assert.equal(ctx.family70('Профиль_H_Hat22.003'),'Профиль H Hat22')
assert.equal(ctx.family70('Каретка_S20'),'Каретка S20')
const box=(x,y,z)=>[0,0,0,x,0,z,0,y,0]
const mesh=[...box(100,10,5),...box(1,1,7),...box(1,1,7),...box(1,1,7),...box(4,5,0.2),...box(1,1,7)]
mesh.bodyIds003=[1,2,3,4,5,6]
mesh.bodies003=['Профиль','Document.009','Document.010','Document.011','Cube','Винт М5'].map((blockName,i)=>({blockName,n:i===4?16:1000}))
const original=JSON.stringify(mesh.bodies003)
assert.deepEqual([...ctx.fittingHints82(mesh,false)],[undefined,'Крепёж*','Крепёж*','Крепёж*','Пластина*'])
assert.equal(ctx.fittingHints82(mesh,true)[4],'Plate*')
assert.equal(JSON.stringify(mesh.bodies003),original)
const pool=[{id:'J1',score:40,names:['Уголок','Профиль L20'],location:'Низ'}]
assert.equal(ctx.pickNodes70(pool,[{id:'J1',title:'Низ справа: 2 детали'}],1)[0].label,'Уголок / Профиль L20')
// Adjacent B-rep discs reuse the same vertex indices in opposite order.
// Internal spokes cancel. Circle recognition may not alter the input.
const xyz=[0,0,0],idx=[],n=192
for(let i=0;i<n;i++){
 const a=i*2*Math.PI/n
 xyz.push(12*Math.cos(a),12*Math.sin(a),0)
 idx.push(0,1+i,1+(i+1)%n)
}
const m={attributes:{position:{array:xyz}},index:{array:idx},brep_faces:[{first:0,last:n-1}]}
const before=JSON.stringify(m)
const rings=ctx.circles5(m,[12])
assert.equal(JSON.stringify(m),before)
assert.equal(rings.length,1)
assert.equal(rings[0].r,12)
assert.equal(rings[0].closed,true)
assert.equal(rings[0].edges.length,n)
idx.push(...idx.slice().reverse())
m.brep_faces.push({first:n,last:2*n-1})
assert.equal(ctx.circles5(m,[12]).reduce((s,c)=>s+c.edges.length,0),2*n)
console.log('OBJ presentation and STEP boundaries OK')
