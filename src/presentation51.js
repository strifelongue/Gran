// SPDX-License-Identifier: GPL-3.0-only
// Sheet artwork in paper mm. Shared by editing, screenshots, SVG and PDF.
function presentationFrame51(sheet,w,h,number,total,edit){
 const navy='#103447',teal='#008789',muted='#547387',p=sheet.presentation51
 const l=14,r=w-l,y=h-21,k=Math.min(1,w/380),band=21*k
 const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
 const text=(x,y,value,size,max,color=navy,anchor='start',key='')=>{
  const label=String(value||'').replace(/\s+/g,' ').slice(0,170)
  const fs=Math.min(size,max/Math.max(1,label.length*.63))
  return '<text '+(edit&&key?'data-k="'+key+'" ':'')+'x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+fs+'" fill="'+color+'">'+esc29(label)+'</text>'
 }
 const n=String(number).padStart(2,'0'),f=sheet.f
 const two=sheet.v.length===2&&!sheet.table5
 let frame=rect(l,10,r-l,band,navy)+rect(r-27*k,10,27*k,band,teal)
 const title=sheet.table5?(p.en?'Parts list':'Спецификация'):f.name||sheet.tab36
 frame+='<g transform="translate('+(l+6*k)+' '+(10+6*k)+') scale('+k+')"><path d="M0 0L4 2V11L0 9Z" fill="#6ee0d1"/><path d="M4 2L8 0V9L4 11Z" fill="#00aba5"/><path d="M8 0L12 2V11L8 9Z" fill="white"/></g>'
 frame+=text(l+27*k,10+13.8*k,title,9*k,(r-l)*.62,'white','start',sheet.table5?'':'name')
 frame+=text(r-36*k,10+12.6*k,f.org,3.8*k,(r-l)*.19,'white','end','org')
 frame+=text(r-13.5*k,10+14*k,n,9*k,22*k,'white','middle')
 if(two&&p.nodeLabel&&sheet.v[1].detailE){
  const axis=presentationAxis51(p,w)
  frame+=rect(axis+4,35,r-axis-4,15,'#edf5f7')+rect(l,35,axis-l-4,15,'#edf5f7')
  frame+=rect(l,39,1.3,7,teal)+rect(axis+7,39,1.3,7,'#e05228')
  const ratio=sheet.v[1].detailE.mult
  if(sheet.notes30?.some(n=>n.k&&n.text?.includes('*'))){
   frame+=text(axis+6,y-5,p.en?'* Identified by shape. Verify against the source model.':'* Названия по форме детали. Сверьте с исходной моделью.',3.45,r-axis-10,muted)
  }
  frame+=rect(r-24,38,21,9,teal)+text(r-13.5,44.1,'× '+ratio,4,18,'white','middle')
 }
 if(two){
  if(p.stack)frame+=rect(l,51+(h-78)*.59,r-l,.23,'#9bbdcc')
  else frame+=rect(presentationAxis51(p,w),40,.23,y-49,'#9bbdcc')
 }
 if(!p.nativeHeadings)for(const label of presentationCaptions51(sheet,w,h)){
  frame+=rect(label.x,label.y,1.3,6,teal)+text(label.x+5,label.y+5,label.text,4.7,w*.34)
 }
 frame+=rect(l,y,r-l,.27,'#a8c9d4')
 const slot=Math.min(16,(w*.35)/total)
 for(let i=0;i<total;i++)frame+=rect(l+i*slot,y-.7,slot*.87,1.7,i===number-1?teal:'#c8dce2')
 frame+=text(l,y+9,f.code||p.source,3.7,w*.45,muted,'start','code')
 frame+=text(w*.75,y+9,'A'+sheet.c[1]+(p.en?' / mm':' / мм'),3.7,w*.13,muted,'middle')
 frame+=text(r,y+9,(p.en?'Sheet ':'Лист ')+n+(p.en?' of ':' из ')+String(total).padStart(2,'0'),3.7,w*.18,muted,'end')
 return '<g font-family="Segoe UI, Arial">'+frame+'</g>'
}
function presentationLayout51(){
 const two=B.v.length===2,primary=model29(B.v[0]),aux=two&&model29(B.v[1])
 // Compare the visible paper area of both views, with priority to the overview.
 const scale=(m,w,h,notes)=>Math.min((w-(notes?Math.min(89,w*.32):9))/m.w,(h-(notes?9:2))/m.h)
 const area=(m,w,h)=>m.w*m.h*scale(m,w,h,m===primary&&B.v[0].catalog004?.length)**2
 let best=-1,split=.5,stack=false
 if(two){
  const [, ,w,h]=A
  for(const fraction of [.5,.55,.6,.65,.7,1]){
   const rows=fraction===1
   const main=area(primary,w*fraction,rows?h*.59-3:h)
   const extra=area(aux,rows?w:w*(1-fraction),rows?h*.41-13:h)
   // Keep the overview dominant, without shrinking a useful projection to a thumbnail.
   const score=main**.6*Math.min(extra,main)**.4
   if(score>best){best=score;stack=rows;split=rows?.5:fraction}
  }
 }
 Object.assign(B.presentation51,{stack,split})
 for(const [i,t] of B.v.entries()){
  if(t.pin34||t.paper003||t.r30)continue
  const m=model29(t),notes=!i&&t.catalog004?.length
  const w=A[2]*(two&&!stack?(i?1-split:split):1),h=stack?A[3]*(i?.41:.59)-(i?13:3):A[3]
  const factor=scale(m,w,h,notes)
  t.z=Math.max(1,100*factor/Math.min(A[2]/m.w,A[3]/m.h))
  t.x=two&&!stack?(i+split)/2:.5;t.y=stack?(i?.795+6.5/A[3]:.295-1.5/A[3]):.5
  retileNotes003.add(t)
 }
 B.manual=true
}

// Place an ordinary linked detail at a dense junction in an elongated assembly.
// Work in projected coordinates so a non-front view does not change the region.
function presentationFocus51(m){
 const {W:w,H:h}=m
 if(!w||!h||!m.lines.length)return
 const bins=new Float64Array(32*32)
 for(const line of m.lines){
  if(line.length<4)continue
  const i=Math.floor((line[0]+line[2])*16/w),j=Math.floor((line[1]+line[3])*16/h)
  if(i>=0&&i<32&&j>=0&&j<32)bins[j*32+i]++
 }
 let best=0,point
 const radius=Math.min(.14*h,.43*w)
 for(let i=0;i<32;i++)for(let j=0;j<32;j++){
  const x=(i+.5)*w/32,y=(j+.5)*h/32
  if(!bins[j*32+i])continue
  let score=0
  for(let k=0;k<1024;k++){
   if(!bins[k])continue
   const d=Math.hypot((k%32-i)*w/32,((k>>5)-j)*h/32)/radius
   if(d<1)score+=Math.sqrt(bins[k])*(1-d)
  }
  if(score>best){point={x,y,radius};best=score}
 }
 return point
}
function presentationDetail51(t,node){
 const m=doc31(t).model,point=node||presentationFocus51(m)
 if(!point)return false
 const split=node?Math.min(.435,Math.max(.34,.26+.26*m.W/m.H)):Math.min(.46,Math.max(.36,.29+.42*m.W/m.H))
 const f=Math.min((A[2]*split-(node&&m.W/m.H>.36?69:38))/m.W,(A[3]-10)/m.H)
 const size=model29(t)
 const old={x:t.x,y:t.y,z:t.z}
 t.x=split/2;t.y=.5;t.z=100*f/Math.min(A[2]/size.w,A[3]/size.h)
 const radius=factor30(t)*point.radius
 const extent=Math.min(A[2]*(1-split)-(node?74:104),A[3]-28)
 const mult=Math.floor(5*extent/radius)/10
 if(mult<1.2||!isFinite(mult)){Object.assign(t,old);return false}
 const target=[A[0]+A[2]*(1+split)/2,A[1]+A[3]/2]
 const preset=B.presentation51
 Object.assign(preset,{stack:false,split})
 try{
  detail004(paper31(t,[point.x,point.y]),radius,!!node,mult,target,null,null,t,7)
 }catch(e){
  if(B.v.length!==1)throw e
  Object.assign(t,old);return false
 }
 const mark=B.draw47.at(-1)
 if(mark?.source004){mark.c='#e05228';mark.w=.45}
 retileNotes003.add(t)
 return true
}

function presentationAxis51(p,w){
 return 14+(w-28)*(Number.isFinite(p.split)?Math.min(.7,Math.max(.28,p.split)):.5)
}
function presentationCaptions51(sheet,w,h){
 if(sheet.table5)return []
 const p=sheet.presentation51,labels=[{x:14,y:40,text:p.en?'Overview':'Общий вид'}]
 if(sheet.v.length===2){
  const t=sheet.v[1],dir=p.projection
  const names=p.en?{top:'Top',front:'Front',right:'Right',left:'Left'}:{top:'Сверху',front:'Спереди',right:'Справа',left:'Слева'}
  const text=t.detailE?p.nodeLabel||(p.en?'Enlarged detail':'Увеличенный фрагмент'):t.cutMark10?(p.en?'Section':'Разрез'):Object.hasOwn(names,dir)?names[dir]:(p.en?'Projection':'Проекция')
  labels.push({text,x:p.stack?14:presentationAxis51(p,w)+10,y:p.stack?55+(h-78)*.59:40})
 }
 return labels
}

// One-time shelf placement on a fresh two-column sheet. Keep the original
// note, part ID and anchor so subsequent edits use the normal drawing tools.
function presentationRails51(){
 if(B.v.length!==2||!B.v[1].detailE||B.presentation51.stack)return
 const split=presentationAxis51(B.presentation51,W)
 for(const [i,t] of B.v.entries()){
  const m=doc31(t).model,f=factor30(t)
  const [cx,cy]=paper31(t,[m.W/2,m.H/2])
  const margin=Math.min(cx-(i?split:14),(i?W-14:split)-cx)-m.W*f/2-7
  if(margin<20)continue
  const notes=(B.notes30||[]).filter(n=>n.i===i&&n.k===1&&!n.mark5&&!n.legs44?.length)
  if(!notes.length||notes.length>10)continue
  // The general layout may not find space because the detail itself
  // occupies a full rectangle. Its side rails are reserved and can also
  // take fitting labels that had no free slot in that pass.
  const added=[]
  if(i&&t.detailE&&B.presentation51.nodeLabel&&!t.number9){
   for(const z of t.catalog004||[]){
    if(notes.length>=7)break
    if(!z.hint82||notes.some(n=>n.text===z.hint82||n.id004===z.id004))continue
    const n={title:false,i,k:1,f:2,h:3,c:'#193c59',text:z.hint82,part003:z.text,a:z.a,b:z.b,id004:z.id004}
    n.autoStamp003=noteStamp003(n)
    notes.push(n);added.push(n)
   }
  }
  const items=notes.map(n=>{
   const copy={...n,f:2,text:n.text.replace(/\s+/g,' ')}
   let size=wraps003(copy,margin)
   if(size.w>margin){
    copy.h=2.6
    size=measureNote003(copy)
    // Allow long part designations to break across shelves without losing digits.
    const rows=[]
    for(const row of copy.text.split('\n')){
     let run=''
     for(const c of row){
      if(run&&measureNote003({...copy,text:run+c}).w>margin){rows.push(run);run=''}
      run+=c
     }
     rows.push(run)
    }
    copy.text=rows.join('\n');size=measureNote003(copy)
   }
   const [x,y]=leaderAnchor49(n)
   return {n,copy,x,y,...size}
  }).sort((a,b)=>a.y-b.y)
  if(items.some(z=>z.w>margin))continue
  let best=Infinity,layout
  for(let mask=0;mask<1<<items.length;mask++){
   let total=0
   const plan=[]
   for(const side of [-1,1]){
    const edge=cx+side*(m.W*f/2+4)
    const lane=items.filter((z,k)=>(mask>>k&1?1:-1)===side)
    let top=A[1]+1
    for(const z of lane){
     z.v=Math.max(top,z.y-z.b)
     top=z.v+z.b+5
    }
    let bottom=A[1]+A[3]-1
    for(const z of lane.reverse()){
     const v=Math.min(z.v,bottom-z.b),x=side>0?edge:edge-z.w
     if(v<A[1]){total=Infinity;break}
     const line=[z.x,z.y,edge,v+z.b]
     total+=Math.hypot(edge-z.x,v+z.b-z.y)+Math.abs(v+z.b-z.y)
     if(plan.some(p=>crossLeader49(p.line,line)))total+=1000
     plan.push({z,x,v,line})
     bottom=v-5
    }
   }
   if(total<best){best=total;layout=plan}
  }
  if(layout)B.notes30.push(...added)
  for(const {z,x,v} of layout||[]){
   const {n,copy}=z,automatic=n.autoStamp003===noteStamp003(n)
   Object.assign(n,{x:x/W,y:v/H,text:copy.text,h:copy.h,f:copy.f})
   if(automatic||n.detailStampE){
    n.point82=true;n.dotMM439=i?1.8:1.4
    n.dotColor439='#d95327'
   }
   if(automatic)n.autoStamp003=noteStamp003(n)
   if(n.detailStampE)n.detailStampE=noteStamp003(n)
  }
 }
}

function detailBadge82(sheet){
 const number=sheet.presentation51?.detailNumber
 if(!number||!sheet.v[1]?.detailE)return ''
 const mark=sheet.draw47?.find(o=>o.mark004&&o.detailKeyE===sheet.v[1].detailE.key)
 if(!mark?.v?.length||!visible47(sheet,mark))return ''
 const x=Math.min(...mark.v.filter((v,j)=>!(j%2))),y=Math.min(...mark.v.filter((v,j)=>j%2))
 return '<g pointer-events="none"><rect x="'+x+'" y="'+(y-7)+'" width="10" height="7" fill="#e05228"/><text x="'+(x+5)+'" y="'+(y-2)+'" font-family="Segoe UI, Arial" text-anchor="middle" font-size="3.8" fill="white">'+esc29(String(number))+'</text></g>'
}
