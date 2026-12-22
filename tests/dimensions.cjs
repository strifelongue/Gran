// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/dimensions.cjs. Use the same geometry routines as the editor.
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function get(name){
 const start=html.indexOf('function '+name+'(')
 assert(start>=0,name)
 return html.slice(start,html.indexOf('\n}',start)+2)
}
const names=['make19','axis49','linked49','length49','interval003','dimSpacing003','advance003','spaceRows003','textDrag003','autoAxis003','chainPoint49','grips003','measureFrame003','frame16','data31','raw31']
const fn=new Function([
 'const localStorage={getItem:()=>null}',
 'const P={model:{},opts:{plane:0}},style19=p=>p.ds19,label19=d=>String(d.v)',
 'const sub21=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot21=(a,b)=>a[0]*b[0]+a[1]*b[1]',
 'const pos31=(t,r)=>r,paper31=(t,r)=>r.map(x=>x*t.f),unit30=t=>t.px,ratio30=()=>.5',
 ...names.map(get),'return {'+names.join(',')+'}'
].join('\n'))()
const st=[3.5,3,.25,1,1.5,1,2,1,'#123654']
const style={model:{mm:{px:1,N:[]}},ds19:st}
const A=[0,0],B=[70,0],C=[150,0]
const refs=[A,[70,66]]
for(const [p,axis] of [[[45,-10],1],[[-20,22],2],[[105,100],0]]){
 assert.equal(fn.autoAxis003(null,refs,p,false,false),axis)
 assert.equal(fn.autoAxis003(null,refs,p,true,false),0)
 assert.equal(fn.autoAxis003(null,[...refs].reverse(),p,false,false),axis)
}
for(const side of [-1,1]){
 const q=[35,side*12],base=fn.linked49(A,B,{axis:1,q})
 assert.deepEqual(fn.chainPoint49(null,base,[B,C]),[110,q[1]])
 const gap=fn.dimSpacing003(st)
 fn.advance003(base,A,B,q,gap)
 assert.deepEqual(fn.chainPoint49(null,base,[A,C]),[75,q[1]+side*gap])
}
for(const ratio of [1,.5,.1,2]){
 const t={f:ratio/5,px:5}
 const d={refs:[A,[350,0]],axis:1}
 const m=fn.data31(t,d,[15,10])
 assert.equal(m.v,70)
 assert.deepEqual(m.b,[70*ratio,0])
 const g=fn.make19(m,style,true)
 const shifted=fn.make19(fn.data31(t,{...d,textShift003:[2,-8]}),style,true)
 assert.deepEqual(shifted.ends,g.ends)
 assert.deepEqual(shifted.T,[g.T[0]+2,g.T[1]-8])
 assert.deepEqual(fn.grips003(m,g).map(x=>x[0]),['text','a','b','line','line'])
}
const circle=fn.make19({k:4,v:36,i:0,a:A,q:[250,0],unit49:5},{model:{cad46:{r:'1:2'}},ds19:st},true)
assert.deepEqual(circle.ends,[[-90,0],[90,0]])
const angle={k:1,a:[0,0,50,0],b:[0,0,0,50],i:0,q:[20,20]}
const g=fn.make19(angle,style,true)
assert.equal(angle.v,90)
assert(Math.hypot(g.T[0]-g.arcGrip[0],g.T[1]-g.arcGrip[1])>st[0]*.5)
console.log('DIM: projection, baseline, chain, view scales, grips, CAD diameter and angle OK')

const row=(a,b,y)=>({ends:[[a,y],[b,y]],m:{a:[a,0]}})
const baseRow=row(0,20,-7),left=row(0,30,-15),right=row(30,60,-15),outer=row(0,60,-44)
const other={ends:[[10,0],[10,70]],m:{a:[0,0]}}
const group=[baseRow,left,right,outer,other]
const result=fn.spaceRows003(group,baseRow,10)
assert.deepEqual(result.map(r=>r.delta[1]),[-2,-2,17])
assert.equal(fn.spaceRows003(group,baseRow,0).every(r=>r.row.ends[0][1]+r.delta[1]===-7),true)
const lin={a:A,b:B,q:[35,10],k:0,v:70,i:0}
const moved=fn.make19({...lin,textShift003:[15,30]},style,true)
assert.deepEqual(moved.leader[0],[35,10])
assert.deepEqual(fn.textDrag003(moved,[15,30],[-15,-30],1,false),undefined)
assert.deepEqual(fn.textDrag003(moved,[15,30],[-15,-29],1,true),[0,1])
const vertical=fn.make19({...lin,b:[0,70],q:[80,35],textShift003:[-40,0]},style,true)
assert.deepEqual(vertical.leader[0],[80,35])
assert(vertical.leader[1][0]>vertical.T[0])
console.log('DIM: pitch, independent chains, alignment, rotated leaders and snap-back OK')
