// SPDX-License-Identifier: GPL-3.0-only
// Run with node tests/sheet-standards.cjs
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/gran.html'),'utf8')
function block(a,b){
 const i=source.indexOf(a),j=source.indexOf(b,i+a.length)
 assert(i>=0&&j>i,a)
 return source.slice(i,j)
}
const spds={c:[2,3,0,0],f:{name:'Объект'}}
const mech={c:[2,3,0,3],f:{name:'Изделие',material5:'Сталь'}}
const other={c:[2,3,0,4],f:{}}
const list=[spds,mech,other].map(b=>({b}))
const api=Function('B','list36','at36','keep36','touch29','draw29',
 block('function eskd5(b)','function syncStampForm5()')+
 block('let prefs37=read37()','const keys37=')+
 block('function reorder5(','function move36(')+
 block('function alignment5(','function setVertical6(')+
 'return {authorLayout7,coverStyles6,normalizeSheet5,form5,frameRight5,stampHeight5,newStamp5,read37,set37,value37,alignment5,vertical6,reorder5,index:()=>at36,save:()=>JSON.stringify(prefs37)}'
)(mech,list,1,()=>{},()=>{},()=>{})
for(const style of [0,1,2,3,4])for(const orientation of [0,1]){
 const c=[2,4,orientation,style]
 assert.deepEqual(api.normalizeSheet5(c.slice()),c)
}
assert.deepEqual(api.normalizeSheet5([2,4,0,2]),[2,4,0,2])
for(const [form,height] of [['1',55],['2',40],['2а',15],['3',55],['4',55],['5',40],['6',15]]){
 const b={c:[2,3,0,'12'.includes(form[0])?3:0],eForm5:form,sForm5:form}
 assert.equal(api.form5(b),form)
 assert.equal(api.stampHeight5(b),height)
}
assert.equal(api.frameRight5({c:[2,3,1,3]}),19)
assert.deepEqual(api.newStamp5(mech).f,{})
api.set37('org','Механика')
assert.deepEqual(other.f,{org:'Механика'})
assert.deepEqual(api.newStamp5(mech).f,{org:'Механика'})
assert.deepEqual(api.newStamp5(spds).f,{})
assert.equal(api.read37(JSON.parse(api.save())).eskd5.org,'Механика')
assert.equal(api.read37({f:{name:'Архив'}}).f.name,'Архив')
assert.equal(api.value37('num',1),2)
api.reorder5(0,2)
assert.equal(list[api.index()].b,mech)
assert.equal(api.value37('num',api.index()),1)
api.reorder5(0,1)
assert.equal(list[api.index()].b,mech)
assert.equal(api.value37('num',api.index()),2)
assert.equal(api.alignment5({numbered003:true}),1)
assert.equal(api.alignment5({}),0)
assert.equal(api.alignment5({align5:2}),2)
assert.equal(api.vertical6({}),0)
assert.equal(api.vertical6({vertical6:1}),1)
// Exercise the ribbon with a minimal select, including sheet and family changes.
const picker={dataset:{},replaceChildren(...items){this.options=items},
 get selectedOptions(){return this.options.filter(o=>o.value===this.value)}}
const first={c:[2,3,0,3]},second={c:[2,3,0,0]}
let edits=0
const sync=Function('$','Option','touch29',
 'let B;'+block('function eskd5(b)','const sizes29=')+
 'function draw29(){syncStampForm5()} return b=>{B=b;draw29()}'
)(id=>id==='stdForm5'?picker:null,class{constructor(text,value){Object.assign(this,{text,value})}},()=>edits++)
for(const [style,ids,value] of [[3,['1','2','2а'],'2а'],[1,['3','4','5','6'],'6']]){
 first.c[3]=style
 sync(first)
 assert.equal(picker.hidden,false)
 assert.deepEqual(picker.options.map(o=>o.value),ids)
 picker.value=value;picker.onchange()
 assert.equal(api.form5(first),value)
}
sync(second);assert.equal(picker.value,'3')
for(const [style,value] of [[4,'2а'],[0,'6']]){
 first.c[3]=style;sync(first);assert.equal(picker.value,value)
}
for(const c of [[1,3,0,3],[2,3,0,2],[0,3,0,1]]){
 sync({c});assert.equal(picker.hidden,true)
}
assert.equal(edits,2)
console.log('OK forms, A4 orientation, tab moves, local and shared stamp fields, text alignment')

const opts={options:Array.from({length:6},()=>({})),selectedIndex:1}
api.coverStyles6(opts,true)
assert.equal(opts.options[1].textContent,'Авторский')
assert.ok(opts.options[2].hidden&&!opts.options[5].hidden)
opts.selectedIndex=5
api.coverStyles6(opts,false)
assert.equal(opts.selectedIndex,1)
assert.ok(opts.options[5].hidden&&!opts.options[2].hidden)
assert.equal(opts.options[1].textContent,'Авторский · СПДС')
for(const size of [0,1,2,3,4])for(const orientation of [0,1]){
 assert.deepEqual(api.normalizeSheet5([1,size,orientation,5]),[1,size,orientation,5])
 assert.deepEqual(api.normalizeSheet5([1,size,orientation,1]),[1,size,orientation,1])
 assert.deepEqual(api.normalizeSheet5([2,size,orientation,5]),[2,size,orientation,1])
}

const setup=Function(block('function setup445(b)','function addOnTitle445()')+'return setup445')()
const prior={cover445:true,c:[1,4,1,1]}
setup(prior)
assert.equal(prior.c[1],3)
prior.c[1]=4
setup(prior)
assert.equal(prior.c[1],4)
const params=Function('$','window',block('function params29(id,C)',"params29('a29',[")+'return params29')
const sizes=[[841,1189],[594,841],[420,594],[297,420],[210,297]]
for(const size of sizes.keys())for(const portrait of [0,1]){
 const controls=Array.from({length:4},()=>({options:Array.from({length:6},()=>({}))}))
 const cfg=[1,size,portrait,1]
 assert.deepEqual(params(id=>controls[+id.at(-1)],api)('b29',cfg),cfg)
 assert.equal(controls[1].hidden,false)
 const [W,H]=portrait?sizes[size]:sizes[size].slice().reverse()
 const {area:[x,y,w,h]}=api.authorLayout7(W,H,portrait)
 assert(x>0&&y>0&&w>0&&h>0&&x+w<W&&y+h<H)
 if(size===3)assert.deepEqual([x,y,w,h],portrait?[13,169,271,222]:[196,33,216,237])
}
