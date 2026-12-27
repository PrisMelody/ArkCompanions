function arrival(b,e,rt,pu,nb){
 const retarget=bindCombat(b,rt)
 const sat=v=>Math.max(0,Math.min(1,v)),S=v=>sat(v)**2*(3-2*sat(v)),mix=(a,c,w)=>a+(c-a)*w
 const sample=(a,n,t)=>a.sampleAnimation(n,t),get=(p,i)=>p.m[p.bones.findIndex(z=>z.name==='F_Weapon_'+i)]
 const blade=d=>/^F_Weapon_/.test(d.name),id=d=>+d.name[9],body=d=>!blade(d)&&!/^C_|^F_Bag/.test(d.name)
 const base=sample(b,'Start',1),all=b.drawables(base),anchor=sample(e,'Start',.433),dust=b.drawables(sample(b,'Start',.19)).find(d=>d.name==='C_Soil_2')
 const info=[1,2,3,4].map(i=>{
   let ds=all.filter(d=>blade(d)&&id(d)===i),m=get(base,i),r=get(anchor,i)
   return {i,ds,m,r,theta:Math.atan2(m.c,m.a),land:[0,.14,.425,.235,.33][i],x:[0,-42,40,-123,101][i]}
 })
 function frame(clock){
  const t=clock<.94?clock*1.52/.94:clock+.58
  const ease=(a,z)=>S((t-a)/(z-a)),pulse=(a,h,z)=>ease(a,h)*(1-ease(h,z))
  let p
  if(t<1.52)p=sample(b,'Start',.32+.68*sat((t-.60)/.92))
  else if(t<2.46)p=b.blendSide(base,sample(b,'Idle',t-1.52),ease(1.52,1.73))
  else if(t<2.83)p=sample(b,'Skill_3_Begin',(t-2.46)/.37/6)
  else p=b.blendSide(sample(b,'Skill_3_Loop',t-2.83),sample(b,'Idle',t-2.83),ease(3.04,3.39))
  const look=pulse(1.55,1.97,2.44)
  if(look>0){
   for(let v of p.bones)v.rot+=look*({F_Head:4,F_L_Ear:-7,F_R_Ear:9,F_Front_Hair_A:-1.5}[v.name]||0)
   p.m=b.world(p.bones)
  }
  if(t>1.73&&t<2.08){b.faceFrom(p,"Start",.35+.32*Math.abs(t-1.9)/.17);p.m=b.world(p.bones)}
  if(t>=2.79&&t<3.71){ b.faceFrom(p,"Idle",t-2.79);p.m=b.world(p.bones) }
  let q=retarget(p)
  if(clock>=2.46){
   // Keep the hand and raised pen in their open-book keypose for half a second.
   const down=S((clock-3.45)/.36),write=Math.max(0,clock-3.81)
   const hold=pu.idle(4.85,clock-3.81+8)
   const target=pu.mix(hold,pu.idle(write,clock-3.81+8),down)
   q=pu.mix(q,target,S((clock-2.46)/.49))
  }
  const ds=petDraw(nb,look>0?Object.assign(q,{pat:{smile:look,shutAmt:0}}):q)
  for(let d of ds)d.hd=true
  if(t>=1.52){
   if(t>=2.83)return ds
   let weapons=b.drawables(p).filter(blade)
   return [...weapons.filter(d=>id(d)!==1),...ds,...weapons.filter(d=>id(d)===1)]
  }
  const back=[],front=[],soil=[],open=ease(.69,1.02)
  let u=t<.64?.42*t/.64:mix(.42,1,(t-.64)/.88),src=sample(e,'Start',u)
  for(const {i,m,r,ds:parts,theta,land,x} of info){
   const dt=t-land,ref=get(src,i),a=get(sample(e,'Start',Math.max(0,[0,.067,.133,.133,.2][i]+Math.min(0,dt)/1.63)),i)
   const h=i===2?770*sat(-dt/.125):Math.max(0,a.y-r.y)
   if(dt<-.13)continue
   const ang=mix(-Math.PI/2,Math.atan2(ref.c,ref.a),ease(.65,.76)),rot=(ang-theta)*(1-ease(.94,1.52)),c=Math.cos(rot),s=Math.sin(rot)
   const data=parts.map(d=>({...d,pos:d.pos.map(([X,Y])=>[c*(X-m.x)-s*(Y-m.y),s*(X-m.x)+c*(Y-m.y)])}))
   let box=b.bbox(data),snap=ease(.775,1.52)
   let X=mix(x-(box.x0+box.x1)/2+(ref.x-r.x)*.78*ease(.64,.74),m.x,snap)
   let Y=mix(-box.y0-12+Math.max(0,ref.y-r.y)*1.45*ease(.64,.74)+32*open,m.y,snap)+h-9*pulse(land,land+.022,land+.08)
   for(let d of data){
    d.pos=d.pos.map(([v,w])=>[v+X,w+Y])
    ;((i>2&&t>.795)||i===2&&t>.92?back:front).push(d)
   }
   if(dt>=0&&t<1.03){
    let sc=(.46+.24*pulse(land,land+.035,land+.19))*(1-ease(.72,1.03))
    soil.push({...dust,pos:dust.pos.map(([a,b])=>[x+(a+148)*sc,(b+26)*sc])})
   }
  }
  return [...back,...(t>.708?ds:[]),...front.sort((a,b)=>id(b)-id(a)),...soil]
 }
 return frame
}


// Pack both original source pages without resampling any image.
function makeEntrance(b,e,tex,side,pu,nb,rt){
 const frame=arrival(b,e,rt,pu,nb),sheet=document.createElement('canvas')
 sheet.width=side.width+tex.width;sheet.height=Math.max(side.height,tex.height)
 const g=sheet.getContext('2d');g.drawImage(side,0,0);g.drawImage(tex,side.width,0)
 const stage=document.createElement('canvas');stage.width=1064;stage.height=1134
 const renderer=createBattleRenderer(stage,sheet)
 return (canvas,t,{w,h,k,dpr},dir=1)=>{
  let u=Math.min(1,Math.max(0,(t-2.30)/.65)),start=Math.min(k,w/650)
  const s=start+(k-start)*u*u*(3-2*u),ds=frame(t)
  for(let d of ds)d.uv=d.uv.map(([x,y])=>d.hd?[x*side.width/sheet.width,y*side.height/sheet.height]:[(side.width+x*tex.width)/sheet.width,y*tex.height/sheet.height])
  renderer.draw(ds,{angle:0,x:532,y:1092},{w:1064,h:1134,k:1.4,dpr:1},1)
  const ctx=canvas.getContext('2d')
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h-26);ctx.scale(s*dir,s)
  ctx.beginPath();ctx.rect(-380,-780,760,782);ctx.clip();ctx.drawImage(stage,-380,-780,760,810);ctx.restore()
 }
}
