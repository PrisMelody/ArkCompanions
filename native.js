let entryTime=-1,petting=null,tap=null,clickDelay=.36
function clickTime(ms){clickDelay=Math.min(1,Math.max(.15,ms/1000))}
function startPetting(){
 sync();tap=null;walking=false;stopBlend=null;roam=false
 const st=machine.get()
 petting={t:0,start:st.pose,soft:st.softTime}
}
function exitEntry(){
 if(entryTime>=0){entryTime=-1;machine.advanceIdle(.19,false);serial++}
}
// Desktop coordinates are physical pixels relative to the primary work area.
let scale=1,anchor=0,paused=false,roam=false,delay=0;
let serial=0,stale=false;function sync(){if(stale)machine.advanceIdle(0,false);stale=false;serial++}
function resize(w,h,dpi,bar=0){
 const k=Math.min(.54*scale*dpi,h/510,w/450)
 geo={w,h,k,bar,floor:h,box:{left:0,right:w,top:h}}
 machine=pu.createMachine({width:w,height:h,scale:k})
 reset()
}
function seatRise(m,s){
 if(s!=='taskbar'||geo.bar<=0||!['seat','sideSeat'].includes(m))return 0
 return Math.min(geo.k*15,Math.max(0,geo.k*(m==='seat'?98:101)+1-geo.bar))
}
function reset(){
 clear73()
 entryTime=-1;petting=tap=null;stale=false;serial++;pointer=pending=manualTarget=stopBlend=null;dir=1;paused=walking=roam=false;mode='side';sideSurface='taskbar';machine.placeIdle(geo.w*.68,geo.h,geo.h)
}
function command(i){
 sync()
 if(i===10){paused=!paused;return}
 if(pointer)return
 clear73();exitEntry();petting=tap=null
 paused=false;roam=false;manualTarget=null
 let x=mode==='side'?getSide().x:frontX
 switch(i){
 case 29:case 30:case 31:case 32:case 33:case 34:case 35:
   reading=true
   enterFront(i>=34?'sideSeat':'seat',mode!=='side'&&frontSurface==='window'?'window':'taskbar',x)
   rest73=['doze','sleep_loop','curl','stretch','compact','Sleep','Relax'][i-29];break
 case 27:reset();entryTime=0;break
 case 28:enterSide(false);startPetting();break
 case 1: startWalk();break
 case 2: enterSide(false);break
 case 3: case 4: case 5:
   preferSide=i===5;reading=true
   enterFront(i===5?'sideSeat':'seat',mode!=='side'&&frontSurface==='window'?'window':'taskbar',x);if(i===4)rest73='doze';break
 case 23: case 24: case 25:
   preferSide=i===25;reading=true
   enterFront(preferSide?'sideSeat':'seat','taskbar',x);if(i===24)rest73='doze';break
 case 6: startPeek('left');break
 case 7:startPeek('right');break
 case 8:turn();break
 case 9:reset();break
 case 11:roam=true;delay=6;startWalk();break
 case 12: enterFront('stand','taskbar',x,false);break
 case 13: if(mode==='seat')setLook();break
 }
}
function mouse(i,x,y,l,r,top){
 if(i===1){
   if(paused||pointer)return
   if(entryTime>=0&&entryTime<2.46)return
   exitEntry();sync();roam=false;manualTarget=null
   let second=!!tap&&Math.hypot(tap.x-x,tap.y-y)<Math.max(14,36*geo.k)
   tap=null;petting=null;pointer={t:0,lastX:x,lastY:y,second}
   if(mode==='side'){
     if(walking){let st=getSide();walking=false;stopBlend=null;machine.placeIdle(st.x,geo.h,geo.h,st.pose)}
     if(!machine.down(x,y))pointer=null
   }else pending={x,y}
   return
 }
 if(!pointer)return
 pointer.lastX=x;pointer.lastY=y
 if(pending&&Math.hypot(x-pending.x,y-pending.y)>Math.max(7,geo.k*12))frontGrab(pending.x,pending.y)
 if(!pending)machine.move(x,y)
 if(i!==3)return
 const twice=pointer.second;pointer=null
 if(pending){pending=null;if(mode==='peek')peekTouch();else if(mode==='seat')touch73();else turn();return}
 let st=machine.get()
 if(st.phase==='pressed'){
   machine.deferTap()
   if(twice)startPetting()
   else tap={x,y,left:clickDelay}
   return
 }
 if(st.phase==='dragging'){
   const edge=Math.max(28,geo.k*57)
   if(x<edge||x>geo.w-edge){startPeek(x<edge?'left':'right',y);return}
   if(geo.bar>0&&y>=geo.floor-Math.max(12,27*geo.k)){
     enterFront(preferSide?'sideSeat':'seat','taskbar',x);return 0
   }
   if(top>0&&r>l){
     geo.box={left:l,right:r,top};anchor=(x-l)/(r-l)
     enterFront(preferSide?'sideSeat':'seat','window',x);return 1
   }
   machine.setGround(geo.h)
 }
 machine.up()
}
function follow(l,r,top,ms=0){
 if(mode==='side'||frontSurface!=='window')return 0
 if(top<1||geo.box.left!==l||geo.box.right!==r||geo.box.top!==top)serial++;
 if(top<1){clear73();enterSide(false);return 0}
 if(mode==='sideSeat'&&rest73&&(l!==geo.box.left||r!==geo.box.right||top!==geo.box.top))clear73()
 const edge=Math.min(35*geo.k,(r-l)*.2)
 sampleMotion(clamp(l+(r-l)*anchor,l+edge,r-edge),top,ms)
 geo.box={left:l,right:r,top};positionFront(mode,'window',l+(r-l)*anchor);return 1
}
let rate=24;function changeRate(n){rate=n;serial++}
const data=new Float32Array(1000000)
function frame(dt){

 if(entryTime>=0){
   if(!paused)entryTime+=dt
   if(entryTime<4){
     if(typeof replay==='function')replay(serial,-1)
     const k=Math.min(geo.k,geo.w/1020,geo.h/525)
     const n=unpackEntry(data.buffer,Math.min(239,Math.floor(entryTime*60+1e-6)),machine.get().x,geo.floor,k)
     render(data.buffer,n,0)
     return paused?1:20
   }
   exitEntry();dt=0
 }
 if(tap&&!paused&&(tap.left-=dt)<=0){
   const a=tap;tap=null;sync();if(machine.down(a.x,a.y))machine.up()
 }
 if(petting&&!paused&&(petting.t+=dt)>=pu.patDuration){
   machine.finishPat(pu.patDuration);petting=null;serial++;dt=0
 }
 advance73(dt)
 const idle=!petting&&mode==='side'&&!walking&&!stopBlend&&machine.get().phase==='idle'
 let cycle=0,phase=0
 if(!paused&&!pointer&&!roam&&!(mode==="seat"&&reaction)&&!pending){
   if(idle){cycle=8;phase=machine.get().idleT}
   if(mode==='seat'&&!action73&&rest73!=='doze'&&!focus){cycle=4;phase=clock}
   if(mode==='stand'||(mode==='peek'&&peekTap<0&&frontTime>=1.3)){cycle=12;phase=frontTime}
 }
 let idx=cycle?Math.floor((phase+dt)*rate+1e-6)%(cycle*rate):-1
 const cached=typeof replay==='function'&&replay(serial,idx)
 if(idle&&!paused&&!roam&&!pointer){
    machine.advanceIdle(dt,cached);stale=cached;frontTime+=dt
 }else if(!paused&&!petting){
   if(roam&&(delay-=dt)<=0){if(walking){stopWalk();delay=6+Math.random()*8}else{startWalk();delay=5+Math.random()*6}}
   let n=mode==="side"&&!walking?Math.ceil(dt/(.040)):1;for(let i=0;i<n;i++)tick(dt/n)
 }
 const overBar=frontSurface==='taskbar'&&(mode==='seat'||mode==='sideSeat')?8:0
 if(cached)return overBar;
 let off=0,k=geo.k
 function batch(ps,uv,tri,x,y,f,c,s,color,front){
   if(off+5+tri.length*4>data.length)throw Error('mesh overflow')
   data[off++]=tri.length;for(let j=0;j<4;j++)data[off++]=color[j]
   for(let j of tri){
    let a=ps[j][0]*f,b=ps[j][1]*(front?1:-1),u=front?uv[j].uv:uv[j]
    data[off++]=x+a*c-b*s;data[off++]=y+a*s+b*c;data[off++]=front?u[0]:u[0];data[off++]=front?u[1]:u[1]
   }
 }
 const front=mode!=='side'&&mode!=='sideSeat'
 if(mode==='seat'&&!reaction&&!focus){
  draw73(k)
  return overBar+(paused?1:0)+(action73||rest73==='doze'||pointer?4:0)
 }
 if(front){
  const p=frontPose(),z=k*F
  if(!p.fast)batch(p.pos,p.vertices,p.triangles,frontX,frontY,1,z,0,[1,1,1,1],true)
  else{
   let r=p.turn,q=new Float64Array(19)
   q.set([frontX,frontY,z,0,p.hi,p.fx?.tiltAmt||0,p.fx?.joy||0])
   if(r){
    q.set([r.side,r.cx,r.cy,r.h,r.k],7)
    batch(p.pos,p.vertices,p.triangles.slice(0,p.breakAt),frontX,frontY,1,z,0,[1,1,1,1],true)
   }
   for(let [name,buf] of p.parts){
     q[3]=!p.fx?0:name==='whiteBrows'?1:name==='smile'?2:0
     if(r){
      const right=name!=='lockL',sm=r.happy>.36
      q[12]=['lockR','lockL','bridge'].includes(name)?(right?31:78)+12*Math.sin(r.t*2.0943951023931953-(right?.8:1.35))+5*r.back-6*r.duck:0
      q[13]=name==='face'?(1420-(sm?1730:993))/2048:0
      q[14]=name==='face'?((sm?2380:2200)-(sm?1520:1158))/3280:0
     }
     off=skinPart(data.buffer,off,buf,p.mat,q.buffer)
   }
   if(r)batch(p.pos,p.vertices,p.triangles.slice(p.breakAt),frontX,frontY,1,z,0,[1,1,1,1],true)
  }
 }
 else{
  let st=mode==='side'?getSide():{pose:seatedSide(),x:frontX-dir*32*k,y:frontY,angle:0}
  if(mode==='sideSeat'&&(rest73==='Sleep'||rest73==='Relax')){
   const sleep=rest73==='Sleep'
   st.pose=nb.noBag(rt.sampleAnimation(rest73,frontTime%(sleep?4:8)))
   st.x=frontX+dir*(sleep?63:0)*k;st.y=targetSurface(frontSurface)-(sleep?7:0)*k
  }
  let a=st.angle*Math.PI/180
  if(petting)st.pose=pu.patPose(petting.start,petting.t,petting.soft)
  for(let d of petDraw(nb,st.pose))if(d.color[3]>.002)batch(d.pos,d.uv,d.tri,st.x,st.y,dir,k*Math.cos(a),k*Math.sin(a),d.color,false)
 }
 render(data.buffer,off,front?1:4)
 return overBar+(paused?1:0)+(roam?2:0)+((mode==="side"&&(walking||machine.get().phase!=="idle")||(mode==="seat"&&(reaction||clock<1.7||focus&&clock-focus.time<.55))||(mode==="peek"&&(peekTap>=0||frontTime<1.3))||pointer||petting||tap)?4:0)
}
