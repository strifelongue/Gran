// SPDX-License-Identifier: GPL-3.0-only
// No proprietary drawings are required. Exercise the same functions as the editor.
const assert=require('node:assert/strict')
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',name),'utf8')
function part(s,start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a)
 assert(a>=0&&b>a,start)
 return s.slice(a,b)
}
const html=read('gran.html'),detach=read('detach47.js')
const {mergeCatalog47,omitCatalog47,B,other,evaluate47,unpackCad47}=Function([
 part(html,'const baseLayer47=','function paper47('),
 part(html,' const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>',' const obj=(v,k='),
 part(html,' function mapped(o,fn)',' function transform(q)'),
 part(read('layers47.js'),'function basis47(','function newInstances47('),
 part(read('project47.js'),'function books47()','function replaceOther47('),
 'const B={},other={},list36=[{b:B},{b:other}],window={},say47=x=>x',
 part(html,' function insideCad47(','async function cad55('),
 part(detach,'function path47(','function noteFromCad47('),
 part(detach,'window.cadRuns47=','function dynamicDialog47('),
 'return {mergeCatalog47,omitCatalog47,B,other,evaluate47,unpackCad47}'
].join('\n'))()
B.layers47=[{id:'0',name:'0'},{id:'a',name:'Panel'}]
B.current47='a'
B.blocks47=[{id:'one',name:'Bracket',items:[]}]
other.blocks47=[{id:'two',name:'Bracket',items:[]}]
other.draw47=[{def47:'two'}]
mergeCatalog47()
assert.equal(other.blocks47,B.blocks47)
assert.equal(other.draw47[0].def47,'one')
assert.equal(other.layers47,B.layers47)
omitCatalog47(B)
assert.equal(B.blocks47,undefined)
mergeCatalog47()
assert.equal(B.blocks47,other.blocks47)
assert.equal(B.current47,'a')
const def={items:[
 {entity47:2,v:[0,0,270,0],anno47:{dim:{axis:1,refs:[{fixed49:[0,0]},{fixed49:[270,0]}]}}},
 {entity47:3,v:[0,0,270,0,270,30,0,30]},
 {entity47:4,v:[-2,0,-2,8]}
],dynamic47:{matrix:[1,0,0,-1],controls:[
 {id:17,kind:'length',p:[0,0],q:[270,0],value:270},
 {id:4,kind:'state',states:[{name:'large',ids:[2,3,4]},{name:'small',ids:[2,3]}],value:'large'},
 {id:55,kind:'flip',p:[0,0],q:[0,2],value:false}
],extra:[],actions:[
 {kind:'stretch',param:17,targets:[2,3],binds:[{i:2,points:[1,3]},{i:3,points:[1,2]}]},
 {kind:'flip',param:55,targets:[3]}
]}}
const items=evaluate47(def,{17:240,4:'small',55:false})
assert.equal(items.length,2)
assert.deepEqual(items[0].anno47.dim.refs[1].fixed49,[240,0])
assert.deepEqual(items[1].v,[0,0,240,0,240,30,0,30])
assert.equal(def.items[0].anno47.dim.refs[1].fixed49[0],270)
assert.equal(evaluate47(def,{17:270,4:'large',55:true})[1].v[2],-270)
const arc={...def,items:[{entity47:3,v:[0,0,1,1,2,0,2,-1],knots47:[0,2,3]}]}
const shifted=evaluate47(arc,{17:272,4:'large',55:false})
assert.deepEqual(shifted[0].v,[0,0,2,2,4,0,4,-1])
const packed=vs=>({runs47:Buffer.from(new Float64Array(vs).buffer).toString('base64')})
assert.deepEqual(unpackCad47(packed([4,1,0,-1,1,0,1,0,1,0])),[1,0,0,1,-1,0,0,-1,1,0])
assert.throws(()=>unpackCad47(packed([9000,1,2])))
console.log('Shared catalogues, dynamic visibility, stretch, flip and curve transport OK')

// A stretch bound to grip 0 of a nested INSERT must translate every point,
// including the sampled arcs and both endpoints of the centre lines.
const rivet={items:[
 {entity47:12,v:[2,4,3,5,4,4],knots47:[0,2]},
 {entity47:12,v:[2,4,4,4]},
 {entity47:13,v:[2,4,20,4]},
],dynamic47:{matrix:[1,0,0,-1],controls:[{id:7,kind:'length',p:[0,0],q:[-210,0],value:210}],
 inserts47:[12],actions:[{kind:'stretch',param:7,targets:[12,13],binds:[{i:12,points:[0]},{i:13,points:[0]}]}]}}
assert.deepEqual(evaluate47(rivet,{7:180}).map(o=>o.v),[[32,4,33,5,34,4],[32,4,34,4],[32,4,20,4]])
assert.deepEqual(evaluate47(rivet,{7:210}),rivet.items)
delete rivet.dynamic47.inserts47
assert.deepEqual(evaluate47(rivet,{7:180})[1].v,[32,4,34,4])

const marker={text:'HH103',prefix:'HH',suffix:'',unit:.1,decimals:0,u:[0,-1],w:60}
const profile={items:[{entity47:5,v:[0,0,1,1],anno47:{dim:{axis:2,refs:[{fixed49:[15,515]},{fixed49:[15,-515]}],off:[-15,0],marker47:marker}}}],
 dynamic47:{matrix:[1,0,0,-1],controls:[{id:1,kind:'length',p:[0,0],q:[0,1030],value:1030}],actions:[
 {kind:'stretch',param:1,targets:[5],binds:[{i:5,points:[1,3]}]},
 {kind:'stretch',param:1,targets:[5],binds:[{i:5,points:[4]}],factor:.5}
 ]}}
const mark=evaluate47(profile,{1:930})[0]
assert.equal(mark.v[1],50)
assert.deepEqual(mark.anno47.dim.refs.map(r=>r.fixed49[1]),[465,-465])
assert.deepEqual(mark.anno47.dim.off,[-15,0])
const {label19,make19}=Function([
 'const manual24=()=>false',
 part(html,'function label19(','let runDim49='),
 part(html,'function make19(',' let {a,b,q,k}=d,s=style19(p)')+'}',
 'return {label19,make19}'
].join('\n'))()
const native={marker47:marker,q:[10,20],v:930}
assert.equal(label19(native,[]),'HH93')
assert.deepEqual(make19(native,{ds19:[3]}),[])
assert.deepEqual(make19(native,{ds19:[3]},true).U,[0,-1])

const mapAnnotation47=Function('sub21',part(read('project47.js'),'function mapAnnotation47(','function renderItem47(')+';return mapAnnotation47')((a,b)=>a.map((v,i)=>v-b[i]))
const styleDim={anno47:{dim:{...mark.anno47.dim,st:[2,1,.2,0,1],off:[5,0],marker47:{...marker,paths:[[0,0,1,1,0,1]]}}}}
const reflected=mapAnnotation47(styleDim,([x,y])=>[10-x,y]).dim
assert.deepEqual(reflected.off,[-5,0])
assert.deepEqual(reflected.marker47.paths,styleDim.anno47.dim.marker47.paths)

// A type number has no text grip (4). It must keep its anchor when the
// measured span changes. The example above explicitly binds text and moves.
profile.dynamic47.actions.pop()
const fixed=evaluate47(profile,{1:800})[0]
assert.deepEqual(fixed.v.slice(0,2),[0,0])
assert.deepEqual(fixed.anno47.dim.off,[-15,-115])

const panel={items:[{entity47:0,v:[0,0,10,0,10,20,0,20],closed:true,k:'poly'},
 {entity47:1,k:'fill',v:[0,0,10,0,10,20,0,20],hatch10:{angle:0,scale:1}}],
 dynamic47:{matrix:[1,0,0,1],controls:[{id:2,kind:'length',p:[0,0],q:[10,0],value:10}],
 boundaries48:{1:[0]},inserts47:[],actions:[
 {kind:'stretch',param:2,targets:[0,1],binds:[{i:0,points:[1,2]}]},
 {kind:'stretch',param:2,fromBase48:true,targets:[0,1],binds:[{i:0,points:[0,3]}]}]}}
for(const [params,x,x2] of [[{2:14},0,14],[{2:14,base_2:-4},-4,10],[{2:14,base_2:-1},-1,13]]){
 const [edge,hatch]=evaluate47(panel,params)
 assert.deepEqual(edge.v,[x,0,x2,0,x2,20,x,20])
 assert.deepEqual(hatch.v,edge.v)
}
panel.dynamic47.controls[0].centered48=true
assert.deepEqual(evaluate47(panel,{2:14})[0].v,[-2,0,12,0,12,20,-2,20])
const masked={items:[{entity47:0,k:'poly',piece48:0,v:[0,0,10,0,10,5]},
 {entity47:0,k:'poly',piece48:0,v:[10,7,10,20,0,20,0,0]}],
 dynamic47:{...panel.dynamic47,clips48:[{v:[0,0,10,0,10,20,0,20,0,0],masks:[0],knots:[0,1,2,3,4]}],
 pool48:[[[7,5,30,5,30,7,7,7]]]}}
assert.deepEqual(evaluate47(masked,{2:14}).map(o=>o.v),[[-2,0,12,0,12,5],[12,7,12,20,-2,20,-2,0]])
const mixed=[{id:1,kind:'state',states:[{name:'mullion'},{name:'rail'}],value:'rail'},
 {id:11,kind:'length',options:[61.9999999999,85],value:85}]
const preset=Function(part(detach,'function presets48(','function dynamicDialog47(')+';return {presets48,matches48}')()
const options=preset.presets48([{id:1,rows:['mullion','rail']},{id:11,rows:['62','85']},{output:true,id:16,rows:['A','B']}],mixed)
assert.equal(options.length,2)
assert.ok(preset.matches48(options[0].values,{1:'mullion',11:'62'}))
assert.ok(!preset.matches48(options[0].values,{1:'rail',11:'62'}))
assert.equal(options[0].values[11],mixed[1].options[0])
