// SPDX-License-Identifier: GPL-3.0-only
// Build a standalone file using the installed three.js modules and Gran layout.
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {execute,parse}=require('./dist/app/gran-mcp.cjs')
const read=file=>fs.readFileSync(file,'utf8')
const model=read('examples/K-01.obj')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gran-k01-'))
const moves=[]
try{
 fs.writeFileSync(path.join(dir,'sample.obj'),model)
 execute(dir,'gran_explode',{file:'sample.obj',output:'view.obj',up:'Y',yaw:30,alt:25})
 const a=parse(model),b=parse(read(path.join(dir,'view.obj')))
 for(let i=0;i<a.length;i+=9)if(a.bodyIds003[i/9]>moves.length)
  moves.push([0,1,2].map(j=>b[i+j]-a[i+j]))
}finally{
 for(const name of ['sample.obj','view.obj'])if(fs.existsSync(path.join(dir,name)))fs.unlinkSync(path.join(dir,name))
 fs.rmdirSync(dir)
}
const lib=n=>read('dist/app/models/lib/three.'+n+'.js')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={three:url(lib('module').replaceAll('./three.core.js','core')),core:url(lib('core'))}
if(moves.length!==34||model.includes('<'))throw Error('Unexpected K-01 data')
fs.writeFileSync(process.argv[2]||'build/K-01.html',`<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>Gran · K-01</title>
<style>
body{margin:0;overflow:hidden;font:15px system-ui;color:#0b314f;background:#eaf0f6}
canvas{touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
header,footer{position:absolute;display:flex;align-items:center;gap:14px}
header{left:4%;top:4%;pointer-events:none;flex-wrap:wrap;font-size:13px}b{letter-spacing:.13em;font-size:21px}
footer{bottom:4%;left:50%;transform:translateX(-50%);background:#102944;color:white;border-radius:20px;padding:10px;box-shadow:0 10px 24px #14324a33}
button{color:white;background:#2c5073;border:0;border-radius:12px;width:42px;height:40px;font-size:20px;cursor:pointer}
button:hover{background:#1768bc}input{width:min(42vw,360px);accent-color:#ff772b}output{width:3.3em;text-align:center}
</style><canvas id=scene></canvas>
<header><b>GRAN / K-01</b><span>34 PARTS　 ·　 Drag to rotate　 /　 Тяните для вращения</span></header>
<footer><button id=play aria-label="Play / Pause">▶</button><input id=amount type=range min=0 max=100 value=0 aria-label="Explode / Разнести"><output id=read>0%</output><button id=reset aria-label="Reset / Сброс">↺</button></footer>
<script id=mesh type=text/plain>${model}</script><script id=moves type=application/json>${JSON.stringify(moves)}</script>
<script type=importmap>${JSON.stringify({imports})}</script>
<script type=module>${read('src/demo10.js')}</script>
<template>${read('licenses/three.txt').replaceAll('<','&lt;')}</template></html>`)
