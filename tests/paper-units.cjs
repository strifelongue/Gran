// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/paper-units.cjs
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function range(start,end){
 const i=source.indexOf(start),j=source.indexOf(end,i+start.length)
 assert(i>=0&&j>i,start)
 return source.slice(i,j)
}
const {meshUnits003:units,imageDensity003:density}=new Function(
 range('function meshUnits003','function scaleUI003')+
 range('function imageDensity003','async function photo54')+
 'return {meshUnits003,imageDensity003}')()
assert.equal(units('# Blender\nv 100 0 0'),null)
assert.equal(units('# File units: centimeters\n'),10)
assert.equal(units('# единицы измерения = м'),1000)
assert.equal(units('# Units=mm\n# Units=m'),null)
assert.equal(units('o units=ft\nv 1 4 5'),null)
assert.equal(units('solid shell UNITS=in',true),25.4)
const jpeg=new Uint8Array([255,216,255,224,0,16,74,70,73,70,0,1,1,1,0,254,0,254,0,0])
assert.equal(density(jpeg.buffer,false),10)
jpeg[17]=72
assert.equal(density(jpeg.buffer,false),0)
const png=new DataView(new ArrayBuffer(29))
png.setUint32(8,9);png.setUint32(12,0x70485973)
png.setUint32(16,10000);png.setUint32(20,10000);png.setUint8(24,1)
assert.equal(density(png.buffer,true),10)
png.setUint8(24,0)
assert.equal(density(png.buffer,true),0)
const rect={k:'rect47',closed:true,v:[10,20,90,20,90,60,10,60]}
const line={k:'edge',v:[10,10,13,14]}
const B={draw47:[rect,line],paperDims003:[{axis:0,refs:[{n:1,k:2,t:0},{n:1,k:2,t:1}],off:[0,5]}]}
const {view,value,replace}=new Function('B',[
 'const W=420,H=297,sub21=(a,b)=>a.map((v,i)=>v-b[i]);',
 range('const doc31=t=>','const valid31='),
 range('function unit30(t)','const ratio30='),
 range('function pos31(t','const hiddenCache46'),
 range('function data31(t','function textDrag003'),
 'return {view:sketchView003,value:()=>data31(sketchView003(),B.paperDims003[0]).v,replace:replaceSketch003}'
].join('\n'))(B)
assert.deepEqual(view().d.model.lines[0],rect.v.concat(10,20))
assert.equal(value(),5)
replace([line])
assert.equal(value(),5)
const longer={k:'edge',v:[0,0,30,40]}
replace([longer],new Map([[line,longer]]))
assert.equal(value(),50)
replace([])
assert.equal(B.paperDims003.length,0)
console.log('OBJ/STL headers, JPEG/PNG density, closed sketch, paper mm, linked resizing and deletion OK')
