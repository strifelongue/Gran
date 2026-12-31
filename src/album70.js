// SPDX-License-Identifier: GPL-3.0-only
// Only the CAD engine selects physical coordinates. The planner ranks opaque IDs.
function family70(text,name){
 const s=String(text||'').split('•')[0].replace(/\.\d{3,}$/,'').replace(/-\d{5,}-3D.*/i,'').trim()
 return !s||/^(compound|solid|body|тело|деталь|№|part|document|object|extrusion|cube|mesh|surface|unnamed|model|0_curve_|([a-z])\2{2,})[\s._#-]*\d*$/i.test(s)||/^\d+$/.test(s)||name?.toLowerCase()===s.toLowerCase()?'':s.replace(/_+/g,' ').slice(0,62)
}
// Presentation-only hints for anonymous mesh components. Work in ratios
// because OBJ coordinates need not be millimetres. Never rename inventory rows.
function fittingHints82(mesh,en){
 const ids=mesh.bodyIds003,bodies=mesh.bodies003
 if(!ids||!bodies?.length)return []
 const boxes=bodies.map((b,id)=>({id,n:b.n,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}))
 let tri=0
 for(const block of mesh.blocks410||[mesh])for(let i=0;i<block.length;i+=9,tri++){
  const box=boxes[ids[tri]-1]
  if(!box)continue
  for(let j=0;j<9;j++){
   const k=j%3,x=block[i+j]
   if(x<box.lo[k])box.lo[k]=x
   if(x>box.hi[k])box.hi[k]=x
  }
 }
 const count=new Map(),hints=[],rods=[],heads=[]
 let span=0
 for(const b of boxes){
  b.d=b.hi.map((v,i)=>v-b.lo[i]).sort((a,b)=>a-b)
  span=Math.max(span,b.d[2])
  count.set(b.n,(count.get(b.n)||0)+1)
 }
 const unknown=b=>!family70(bodies[b.id].blockName)
 for(const b of boxes){
  const [a,c,l]=b.d
  if(!unknown(b)||!(a>0)||l>span*.18||b.n<100||count.get(b.n)<3)continue
  if(l>c*3&&c<a*1.35&&b.n>=300){
   rods.push(b);hints[b.id]=en?'Fastener*':'Крепёж*'
  }else if(l<span*.025&&l<a*1.7&&b.n>=300&&count.get(b.n)>=6){
   heads.push(b);hints[b.id]=en?'Head*':'Головка*'
  }
 }
 const near=(b,r)=>b.lo.every((x,j)=>Math.max(x-r.hi[j],r.lo[j]-b.hi[j])<=r.d[1]*.45)
 for(const b of boxes){
  const [a,c,l]=b.d
  if(!unknown(b)||hints[b.id]||!(a>0)||l>span*.4||l>c*6||b.n<12)continue
  if(a<c*.12&&c>span*.025&&(rods.some(r=>near(b,r))||heads.some(r=>near(b,r))))hints[b.id]=en?'Plate*':'Пластина*'
  else if(c>span*.04&&l>1.3*a&&rods.some(r=>near(b,r)))hints[b.id]=en?'Support*':'Опора*'
 }
 return hints
}
function junctions70(m,catalog=[],name='',en=false){
 const {W:w,H:h,lines}=m
 if(!w||!h||lines.length<20)return []
 const radius=Math.min(.127*Math.max(w,h),.34*Math.min(w,h)),step=radius/5
 const cells=new Map()
 function cell(x,y){
  const i=Math.floor(x/step),j=Math.floor(y/step),key=i+','+j
  if(!cells.has(key))cells.set(key,{i,j,x:0,y:0,n:0,parts:[]})
  return cells.get(key)
 }
 for(const a of lines){
  for(let k=2;k<a.length;k+=2){
   const x=(a[k-2]+a[k])/2,y=(a[k-1]+a[k+1])/2
   const c=cell(x,y);c.x+=x;c.y+=y;c.n++
  }
 }
 for(const o of catalog){
  if(!Number.isFinite(o.a+o.b))continue
  const x=o.a+w/2,y=o.b+h/2
  cell(x,y).parts.push({x,y,key:family70(o.hint82||o.text,name)})
 }
 const choices=[]
 for(const c of cells.values()){
  if(!c.n)continue
  const x=c.x/c.n,y=c.y/c.n,keys=new Map(),bins=Array(4).fill(0)
  let score=0,count=0,parts=0
  for(let j=c.j-5;j<=c.j+5;j++)for(let i=c.i-5;i<=c.i+5;i++){
   const hit=cells.get(i+','+j)
   if(!hit)continue
   for(const p of hit.parts){
    const d=Math.hypot(p.x-x,p.y-y)/radius
    if(d>.96)continue
    parts++
    if(p.key)keys.set(p.key,Math.max(keys.get(p.key)||0,1-d))
   }
   if(!hit.n)continue
   const d=Math.hypot(hit.x/hit.n-x,hit.y/hit.n-y)/radius
   if(d>=1)continue
   score+=Math.log1p(hit.n)*(1-.72*d);count+=hit.n
   bins[Math.floor(d*4)]+=hit.n
  }
  if(count<10||score<5)continue
  const names=[...keys].sort((a,b)=>b[1]-a[1]).map(a=>a[0]).slice(0,10)
  score*=1+Math.min(1.6,[...keys.values()].reduce((s,v)=>s+v,0)*.43)+Math.min(.4,parts*.05)
  const zone=(v,total)=>Math.min(2,Math.max(0,Math.floor(3*v/total)))
  const location=(en?['Top','Middle','Bottom']:['Верх','Середина','Низ'])[zone(y,h)]+' · '+(en?['left','center','right']:['слева','по центру','справа'])[zone(x,w)]
  const roles=new Set(names.map(colorRole70))
  score*=1+.35*Math.min(4,names.length)+.45*roles.size
  choices.push({x,y,radius,score,location,names,count,parts,bins})
 }
 // Verify the visible owners inside each proposed detail before sending it to the planner.
 const pool=[]
 choices.sort((a,b)=>b.score-a.score)
 for(const point of choices){
  if(point.score<choices[0].score*.075||pool.length>=9)break
  if(pool.some(p=>{
   if(Math.hypot(point.x-p.x,point.y-p.y)<1.86*radius)return true
   const common=p.names.filter(v=>point.names.includes(v)).length
   const similar=common>=.85*Math.max(p.names.length,point.names.length)
   const distance=p.bins.reduce((s,n,i)=>s+Math.abs(n/p.count-point.bins[i]/point.count),0)
   return similar&&distance<.32&&Math.abs(Math.log(p.count/point.count))<.32
  }))continue
  pool.push({...point,id:'J'+(pool.length+1)})
 }
 const map=m.mm?.owner004?m.mm:m.pickE
 if(map?.owner004&&map.rows){
  const labels=new Map(catalog.map(o=>[o.id004,family70(o.hint82||o.text,name)]))
  for(const p of pool){
   const hits=cropTips004(map,p.x,p.y,radius,true)
   if(!hits.size)continue
   const names=[...new Set([...hits].sort((a,b)=>b[1].score-a[1].score).map(([id])=>labels.get(id)).filter(Boolean))]
   p.names=names.slice(0,10);p.parts=hits.size
   const connections=names.filter(s=>[1,2,3].includes(colorRole70(s)))
   p.score*=1+.45*Math.min(6,names.length)+.9*connections.length
   // If a fitting is near the edge of a busy patch, recentre the
   // crop on the fitting and check the visible contents again.
   const anchors=[...hits].filter(([id])=>connections.includes(labels.get(id))&&colorRole70(labels.get(id))!==3)
   if(anchors.length){
    const average=k=>anchors.reduce((sum,[,hit])=>sum+hit[k],0)/anchors.length
    const x=p.x+average('x')*.7,y=p.y+average('y')*.7
    const next=cropTips004(map,x,y,radius,true)
    const keys=[...new Set([...next.keys()].map(id=>labels.get(id)).filter(Boolean))]
    if(keys.length>=names.length&&connections.every(s=>keys.includes(s))){
     p.x=x;p.y=y;p.names=keys.slice(0,10);p.parts=next.size
    }
   }
  }
  pool.sort((a,b)=>b.score-a.score)
  const rich=[]
  for(const p of pool){
   if(p.names.filter(s=>!/^(головка|head)\*/i.test(s)).length<2||rich.some(z=>Math.hypot(z.x-p.x,z.y-p.y)<radius*1.52))continue
   if(rich.some(z=>p.names.length===z.names.length&&p.names.every(s=>z.names.includes(s))))continue
   rich.push(p)
  }
  for(const p of rich){
   // Determine what is actually central, then tighten a loose crop only
   // while the same connection remains visible. Recompute the names too.
   const hits=cropTips004(map,p.x,p.y,p.radius,true)
   const central=[...hits].filter(([id,h])=>[1,2].includes(colorRole70(labels.get(id)))&&Math.max(Math.abs(h.x),Math.abs(h.y))<p.radius*.78)
   if(!central.length)continue
   const middle=key=>central.reduce((s,[,v])=>s+v[key],0)/central.length
   const x=p.x+middle('x')*.65,y=p.y+middle('y')*.65
   for(const factor of [.64,.8,1]){
    const r=p.radius*factor
    const next=cropTips004(map,x,y,r,true)
    const keys=[...new Set([...next.keys()].map(id=>labels.get(id)).filter(Boolean))]
    if(keys.length<Math.max(2,p.names.length-1)||central.some(([id])=>!next.has(id)))continue
    if(p.names.some(s=>colorRole70(s)===5)&&!keys.some(s=>colorRole70(s)===5))continue
    Object.assign(p,{x,y,radius:r,names:keys.slice(0,10),parts:next.size})
    break
   }
  }
  // Clipping and recentering can make two originally different regions
  // show the exact same joint. Compare the final visible families.
  const final=[]
  for(const p of rich){
   const keepInside=(x,size)=>Math.max(.92*p.radius,Math.min(size-.92*p.radius,x))
   const x=keepInside(p.x,w),y=keepInside(p.y,h)
   const visible=cropTips004(map,x,y,p.radius,true)
   const names=[...new Set([...visible.keys()].map(id=>labels.get(id)).filter(Boolean))]
   if(names.length>=2&&p.names.every(s=>names.includes(s)))Object.assign(p,{x,y,names:names.slice(0,10),parts:visible.size})
   if(final.some(q=>q.names.length===p.names.length&&q.names.every(s=>p.names.includes(s))||Math.hypot(p.x-q.x,p.y-q.y)<.8*(p.radius+q.radius)))continue
   final.push(p)
  }
  if(final.length)return final
 }
 return pool
}
function shortTitle70(name){
 const clean=name.split(/\s+-\s+/)[0].replace(/(\d)_(\d+[хx×])/gi,'$1,$2').replace(/_+/g,' ').replace(/\s+/g,' ').trim()
 return clean.length>42?clean.slice(0,41).replace(/\s+\S*$/,'')+'…':clean
}
function pickNodes70(pool,requested,limit){
 const result=[],used=new Set()
 function take(p,title){
  if(!p||used.has(p.id)||result.length>=limit)return
  used.add(p.id)
  const label=typeof title==='string'?title.replace(/\s+/g,' ').trim().slice(0,48):''
  const ranked=p.names.slice().sort((a,b)=>priority70(a)-priority70(b))
  const pair=[ranked[0],ranked.find(s=>s!==ranked[0]&&colorRole70(s)===5)||ranked[1]]
  if(ranked.includes('Опора*')&&ranked.includes('Крепёж*'))pair.splice(0,2,'Опора*','Крепёж*')
  const fallback=[...new Set(pair.filter(Boolean))].join('  /  ').replace(/^икля/i,'Икля')
  const vague=/^(верх|низ|середина|top|bottom|middle)(?:$|[\s:.,])|\d+\s+(детал|parts)/i.test(label)
  const heading=label&&!vague?label:shortTitle70(fallback||p.location)
  result.push({...p,label:result.some(r=>r.label===heading)?heading+' · '+p.location:heading})
 }
 for(const r of requested||[])take(pool.find(p=>p.id===r?.id),r?.title)
 // On a missing or incomplete plan favour previously unseen part families.
 const target=result.length>=2?result.length:Math.min(limit,pool.length)
 while(result.length<target){
  const seen=new Set(result.flatMap(p=>p.names))
  const rank=p=>p.score*(1+p.names.filter(k=>!seen.has(k)).length)
  take(pool.filter(p=>!used.has(p.id)).sort((a,b)=>rank(b)-rank(a))[0])
 }
 return result
}
function namedNotes70(items,name){
 const seen=new Set(),out=[]
 for(const item of items){
  const caption=item.autoStamp003&&item.text?.endsWith('*')?item.text:''
  const key=family70(item.hint82||caption||item.raw005||item.part003||item.text,name)
  if(!key||seen.has(key))continue
  const text=item.hint82||String(item.text||'').replace(/\.\d{3,}$/,'').replace(/^икля/i,'Икля')
  out.push(text===item.text||item.autoStamp003?item:{...item,text});seen.add(key)
 }
 return out.length?out:items
}
function priority70(name){
 return [4,1,0,3,5,2,6][colorRole70(name)]
}
function colorRole70(name){
 const s=String(name||'').toLowerCase().replace(/_/g,' ')
 if(/головка\*|head\*|крепёж\*|анкер|гайк|винт|кл[её]п|болт|шайб|саморез|anchor|fastener|bolt|screw|nut\b|rivet|washer/.test(s))return 3
 if(/кроншт|закладн|икля|опор|ufox|macfox|bracket|support/.test(s))return 2
 if(/пластина\*|plate\*|аграф|клямм|фиксат|соедин|уголок|зацеп|каретк|зажим|термо|clip|clamp|connector|^trag\d|mdf\d/.test(s))return 1
 if(/облиц|камень|плит[ак]|кассет|cladding|stone|tile|panel/.test(s))return 4
 if(/профил|profile|channel|rail\b/.test(s))return 5
 return 0
}
function colorAlbum70(t){
 const d=doc31(t),m=d.model,g=m.mm?.owner004?m.mm:m.pickE
 if(!g?.owner004||!g.rows||!m.skin39||!m.light6||!t.catalog004?.length)return
 const roles=new Map(t.catalog004.map(o=>[o.id004+1,colorRole70(o.hint82||(o.text===d.name?null:o.text))]))
 // Muted context for unnamed OBJ solids. Never infer a part name from colour.
 if(m.format003==='OBJ'||m.sectionSource10?.sourceE?.params?.up&&m.pickE){
  for(const o of t.catalog004)if(!family70(o.hint82||o.text,d.name))roles.set(o.id004+1,6)
 }
 const rr=t.d?faces413(d):regions
 if(rr.length!==m.light6.length)return
 // Reuse the visible-surface scan, including holes and partially hidden faces.
 const ownerMap={...g,caps6:g.owner004,N:null}
 const palette70=rr.map(r=>{
  const votes=new Map()
  surface6(r,ownerMap,null,null,0,null,votes)
  let role=0,best=0
  for(const [id,n] of votes)if(n>best){role=roles.get(id)||0;best=n}
  return role
 })
 if(t.d)t.d={...d,palette70}
 else P={...d,palette70}
 maps44.delete(t)
}
// Section data is read-only. Editable geometry, notes and positions stay per sheet.
function shareSources70(q,load){
 const byObject=new Map(),sources=[]
 function doc(p){
  const m=p?.model
  if(!m)return p
  if(load&&m.sharedSection70!=null){
   const n=m.sharedSection70
   if(!Number.isSafeInteger(n)||n<0||n>=sources.length||m.sectionSource10)throw Error('Повреждена ссылка на модель')
   m.sectionSource10=sources[n];delete m.sharedSection70
  }else if(m.sectionSource10){
   if(!load&&byObject.has(m.sectionSource10))return {...p,model:{...m,sectionSource10:undefined,sharedSection70:byObject.get(m.sectionSource10)}}
   byObject.set(m.sectionSource10,sources.length);sources.push(m.sectionSource10)
  }
  return p
 }
 for(const sheet of [q,...q.album36.others]){
  const packed=doc(sheet)
  if(packed!==sheet)sheet.model=packed.model
  const b=sheet.book29
  if(!Array.isArray(b?.v))continue
  b.v=b.v.map(t=>{
   const d=doc(t?.d)
   return d!==t?.d?{...t,d}:t
  })
 }
}
