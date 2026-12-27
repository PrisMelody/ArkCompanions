/* Runtime-only animation extension; source character artwork is supplied by the user. */
(function(root){
'use strict';
function createPickupInteraction(rt,nb){
 const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), E=x=>{x=C(x);return x*x*(3-2*x)}, L=(a,b,t)=>a+(b-a)*t;
 const N=new Map(rt.model.bones.map((b,i)=>[b.name,i])), S=new Map(rt.model.slots.map((s,i)=>[s.name,i]));
 const bone=(p,n)=>p.bones[N.get(n)], slot=(p,n)=>p.slots[S.get(n)];
 function alpha(p,n,a,attachment){let s=slot(p,n);if(!s)return;if(attachment!==undefined)s.attach=attachment;s.color=((s.color&0xffffff00)|Math.round(255*C(a)))>>>0}
 function clonePose(p){return {bones:p.bones.map(b=>({...b})),slots:p.slots.map(s=>({...s})),deforms:new Map(p.deforms),order:p.order.slice(),m:p.m.map(m=>({...m}))}}
 // Blending already evaluated bones avoids solving planted-foot IK in the air.
 function mix(p,q,w){w=C(w);let z=clonePose(w<.5?p:q);z.bones=p.bones.map((a,i)=>{let b=q.bones[i],o={...a};o.rot=a.rot+rt.normAng(b.rot-a.rot)*w;for(let k of ['x','y','sx','sy','shx','shy'])o[k]=L(a[k],b[k],w);return o});
  for(let i=0;i<z.slots.length;i++){let a=p.slots[i],b=q.slots[i];if(a.attach===b.attach){let v=0;for(let shift of [24,16,8,0])v|=Math.round(L((a.color>>>shift)&255,(b.color>>>shift)&255,w))<<shift;z.slots[i].color=v>>>0}}
  for(let k of new Set([...p.deforms.keys(),...q.deforms.keys()])){let a=p.deforms.get(k),b=q.deforms.get(k);if(a&&b&&a.length===b.length){z.deforms.set(k,Float32Array.from(a,(v,i)=>L(v,b[i],w)))}}
  z.m=rt.world(z.bones);return nb.noBag(z)
 }
 const defaultPose=()=>rt.sampleAnimation('Default',0);
 function clearFaceShadow(p){for(let n of ['F_Face_1','F_Head_Shadow'])alpha(p,n,0,null);return p}
 // Preserve original Relax body, eye and blink timings. Neutral mouth remains constant after landing.
 const idle=(t,softT=t)=>{let p=rt.sampleAnimation('Relax',((t%8)+8)%8);clearFaceShadow(p);alpha(p,'F_Mouth',1,'F_Mouth_3');
   // Preserve the original body/read cycle, but let the soft parts keep their own continuous phase.
   if(Math.abs(softT-t)>1e-6){transferSoft(p,softT,t,1);p.m=rt.world(p.bones)}return nb.noBag(p)};
 // Original Relax's authored two-second hair/fabric subcycle, sampled once at 60Hz.
 // Only these real, independently animated soft-part bones are affected. No face, body, limbs or tail.
 const softNames=['F_Front_Hair_A','F_Front_Hair_B','F_Front_Hair_B_2','F_Front_Hair_C','F_Front_Hair_C_2',
   'F_L_Hair','F_L_Hair_2','F_L_Hair_3','F_R_Hair','F_R_Hair_2','F_R_Hair_3',
   'F_L_Coat','F_L_Coat_2','F_R_Coat','F_R_Coat_2','F_Coat_Back','F_Coat_Back_2',
   'F_Coat_Belt_2','F_Coat_Belt_3','F_Coat_Belt_4','F_Hood_Belt'];
 const softIds=softNames.map(n=>N.get(n));
 const softBase=rt.sampleAnimation('Relax',0);
 const softCache=Array.from({length:121},(_,j)=>{let p=rt.sampleAnimation('Relax',j/60);return softIds.map(i=>[rt.normAng(p.bones[i].rot-softBase.bones[i].rot),p.bones[i].sx-softBase.bones[i].sx])});
 function softAt(t){let u=((t%2)+2)%2*60,i=Math.floor(u),f=u-i;return softCache[i].map((a,j)=>[L(a[0],softCache[i+1][j][0],f),L(a[1],softCache[i+1][j][1],f)])}
 function transferSoft(p,t,fromT,fromWeight=1,gain=1){let a=softAt(t),b=softAt(fromT);for(let j=0;j<softIds.length;j++){let x=p.bones[softIds[j]];x.rot+=gain*a[j][0]-fromWeight*b[j][0];if(softNames[j]==='F_Coat_Back_2')x.sx+=gain*a[j][1]-fromWeight*b[j][1]}return p}
 
 const look=rt.sampleAnimation('Interact',.35), shut=rt.sampleAnimation('Interact',.033333335), read=rt.sampleAnimation('Relax',0);
 const eyeGroup=/^(?:F_Head|F_[LR]_(?:Eye_[ABC]|Eyelash|Eyeshadow))$/; // F_Head is the original face mesh which masks the eye aperture
 // The user's original face attachment has 80 vertices: 0..18 form the hull, 19..67 are
 // the two eye-aperture neighborhoods, 68..79 fill the surrounding face/forehead.
 // The original blink also moved outer face vertices, which caused the apparent head stretch.
 const headId=S.get('F_Head'),headKey=headId+':F_Head',headVert=rt.model.skins[0].slots.get(headId).get('F_Head').vert;
 if(headVert.n!==80)throw Error('Unexpected F_Head topology: cannot safely isolate blink mask');
 const blinkMask=[];for(let i=0;i<headVert.n;i++){let len=headVert.weighted?2*headVert.v[i].length:2;for(let j=0;j<len;j++)blinkMask.push(i>=19&&i<=67)}
 function lockBlinkOutline(p,before){let a=before.deforms.get(headKey),b=p.deforms.get(headKey);if(!b)return;let q=new Float32Array(b);for(let i=0;i<q.length;i++)if(!blinkMask[i])q[i]=a?.[i]??0;p.deforms.set(headKey,q)}
 const browGroup=/^F_[LR]_Eyebrow$/;
 const keys=['rot','x','y','sx','sy','shx','shy'];
 function blendEyeBones(p,a,b,w){for(let n of ['F_L_Eye','F_R_Eye']){let d=bone(p,n),x=bone(a,n),y=bone(b,n);for(let k of keys)d[k]=k==='rot'?x[k]+rt.normAng(y[k]-x[k])*w:L(x[k],y[k],w)}}
 function blendGroup(p,a,b,w,group){
   for(let i=0;i<p.slots.length;i++){let d=p.slots[i];if(!group.test(d.name))continue;let x=a.slots[i],y=b.slots[i];d.attach=w<.5?x.attach:y.attach;let c=0;for(let shift of [24,16,8,0])c|=Math.round(L((x.color>>>shift)&255,(y.color>>>shift)&255,w))<<shift;d.color=c>>>0;
    let key=i+':'+d.attach,da=a.deforms.get(key),db=b.deforms.get(key);if(da&&db&&da.length===db.length)p.deforms.set(key,Float32Array.from(da,(v,j)=>L(v,db[j],w)));else {let v=w<.5?da:db;if(v)p.deforms.set(key,v);else p.deforms.delete(key)}
   }
 }
 // Independent eyelid clock. Never re-sample the whole Interact animation to blink.
 function blinkShape(q){return q<0||q>=.205?0:q<.070?E(q/.070):q<.105?1:1-E((q-.105)/.100)}
 function blinkAt(t){if(t<.4)return blinkShape(t-.026);let u=(t-2.55)%14.3;if(u<0)return 0;for(let b of [0,3.35,7.56,10.82]){let z=blinkShape(u-b);if(z>0)return z}return 0}
 function express(p,from,t,worry,mouth,gazeDown=0){
   const rise=E((t-.025)/.155),down=C(gazeDown),blink=blinkAt(t)*(1-down),tension=C(worry);
   // Source look-up pose stays identical throughout suspended, calm and falling states.
   blendGroup(p,from,look,rise,eyeGroup);blendEyeBones(p,from,look,rise);
   // A short independent blink uses only original eyelid/eye mesh deformations.
   if(blink>0){let a=clonePose(p);blendGroup(p,a,shut,blink,eyeGroup);lockBlinkOutline(p,a);blendEyeBones(p,a,shut,blink)}
   if(down>0){let a=clonePose(p);blendGroup(p,a,read,down,eyeGroup);blendEyeBones(p,a,read,down)}
   blendGroup(p,from,look,rise,browGroup);
   alpha(p,'F_Eyebrow_2',tension*(1-down),tension*(1-down)>.005?'F_Eyebrow_2':null);
   for(let n of ['F_L_Eyebrow','F_R_Eyebrow']){let s=slot(p,n);alpha(p,n,(s.color&255)/255*(1-tension*(1-down)))}
   if(down>0){let a=clonePose(p);blendGroup(p,a,read,down,browGroup)}
   alpha(p,'F_Mouth',1,mouth);clearFaceShadow(p);p.m=rt.world(p.bones);
   return p
 }
 // Gentle, asynchronous pendulum motion of the free legs. Clock is independent of the cursor and blink.
 // World-angle peak amplitudes are deliberately small, and the air blend fades them before foot planting.
 function legAt(t){let l=2*Math.PI*t/2.75+.18,r=2*Math.PI*t/3.10+1.03;
   return {lThigh:1.05*Math.sin(l),lCalf:1.30*Math.sin(l-.30),lFoot:1.48*Math.sin(l-.63),
           rThigh:.95*Math.sin(r),rCalf:1.18*Math.sin(r-.35),rFoot:1.35*Math.sin(r-.70)}}
 function heldPose(start,t,air,worry,mouth,sway,pressureExtra=0,faceTime=t,gazeDown=0,softT=t,softGrab=0){
   // Body settles from the actual sampled idle pose instead of snapping to setup.
   let blend=E(t/.30),p=mix(start,defaultPose(),blend), grip=E((t-.025)/.25);
   // Keep the authored motion at its current phase, instead of freezing/duplicating the captured idle pose.
   // This independent layer remains at full amplitude when the mouse stops, including when air=0 on landing.
   transferSoft(p,softT,softGrab,1-blend,1);
   // Deliberate grip: a fast inward impulse, slight rebound, then a firm hold.
   let u=Math.max(0,t-.18), squeeze=E((t-.12)/.12)*(1-E((t-.26)/.22));
   let rebound=.09*Math.sin(u*22)*Math.exp(-u*6), pressure=C(.64+.57*squeeze+rebound+pressureExtra,0,1.35);
   nb.terminalGrip(p,grip,pressure);
   // Slight inward terminal relocation with the two hands: no texture stretching.
   let chest=grip*(1.15+1.8*squeeze);
   for(let n of ['F_L_Diary','F_R_Diary']){let b=bone(p,n);if(b)b.x-=chest}
   express(p,start,faceTime,worry,mouth,gazeDown);
   const a=C(air),s=C(sway,-2,2);
   for(let [n,d] of [['F_Waist',-.3+.5*s],['F_Chest',.3+.6*s],['F_Head',-2.1-1.8*s],
    ['F_L_Hair',-.8+4.2*s],['F_L_Hair_2',2.7*s],['F_L_Hair_3',2.5*s],
    ['F_R_Hair',.5-3.8*s],['F_R_Hair_2',2.5*s],['F_R_Hair_3',-3*s],
    ['F_L_Ear',-2.8-.9*s],['F_R_Ear',3.2+.9*s],['F_L_Ear_2',1.5*s],['F_R_Ear_2',-1.5*s],
    ['F_Coat_Back',1.5+3*s],['F_R_Coat',1+2.2*s],['F_L_Coat',-.8-2.4*s],
    ['F_Tail',-5+6*s],['F_Tail_2',-2+5*s],['F_Tail_3',2.5*s],['F_Tail_4',2*s]]){let b=bone(p,n);if(b)b.rot+=a*d}
   nb.freeLegs(p,a,s*.48,legAt(softT));return nb.noBag(p)
 }
 function compact(p,compression){let z=clonePose(p);let hip=bone(z,'F_Hip');hip.x-=compression;for(let n of ['F_L_foot','F_R_foot'])bone(z,n).x+=compression;z.m=rt.solveIk(z.bones,rt.model.ik.map(q=>({...q})),rt.world(z.bones));return nb.noBag(z)}
 function createMachine({width=900,height=620,scale=.91}={}){
  let w=width,h=height,k=scale,ground=h-51,x=w*.5,y=ground,angle=0,omega=0,sway=0,swayVel=0;
  let phase='idle',age=0,idleT=0,pose=idle(0),start=clonePose(pose),releasePose=null,landPose=null,grab={x:0,y:-330*k},px=x+grab.x,py=y+grab.y,lastX=px,lastY=py;
  let vx=0,vy=0,fallVX=0,fallVY=0,shock=0,worry=0,air=0,dragTime=0,dist=0,pressX=0,pressY=0;
  let faceTime=0,stillTime=0,calmed=false,mouth='F_Mouth_3',blink=0,gazeDown=1,softTime=0,softGrab=0,landSoftTime=0;
  function beginDrag(){start=clonePose(pose);softGrab=softTime;change('dragging');shock=1;worry=.82;faceTime=0;stillTime=0;calmed=false;mouth='F_Mouth_3';gazeDown=0}
  function faceState(){blink=blinkAt(faceTime)*(1-gazeDown)}
  const change=(n)=>{phase=n;age=0};
  function bound(){x=C(x,18,w-18);y=Math.min(y,ground)}
  function place(){return {x,y,angle,grab:{...grab},scale:k}}
  function get(){return {pose,phase,age,idleT,air,worry,shock,faceTime,stillTime,calmed,mouth,blink,gazeDown,softTime,speed:Math.hypot(vx,vy),angle,sway, ...place()}}
  function reset(){x=w*.5;y=ground;angle=omega=sway=swayVel=vx=vy=shock=worry=air=0;idleT=0;faceTime=stillTime=blink=softTime=softGrab=0;calmed=false;gazeDown=1;mouth='F_Mouth_3';pose=idle(0);start=clonePose(pose);change('idle')}
  // Integration-only placement APIs; animation channels and state timing remain v0.10.
  function setGround(G){ground=G}
  function placeIdle(X,Y,G=ground,initialPose=null){reset();ground=G;x=X;y=Y;if(initialPose){pose=clonePose(initialPose);start=clonePose(pose)}}
  function resize(W,H,K=k){let oldu=ground;w=W;h=H;k=K;ground=h-51;y+=ground-oldu;bound()}
  function down(X,Y){
   if(!['idle','interact','landing'].includes(phase))return false;
   start=clonePose(pose);softGrab=softTime;pressX=px=lastX=X;pressY=py=lastY=Y;let a=-angle*Math.PI/180,dx=X-x,dy=Y-y;grab={x:dx*Math.cos(a)-dy*Math.sin(a),y:dx*Math.sin(a)+dy*Math.cos(a)};
   grab.x=C(grab.x,-140*k,140*k);grab.y=C(grab.y,-440*k,-120*k);
   vx=vy=0;shock=worry=0;air=0;dragTime=dist=0;faceTime=stillTime=blink=0;calmed=false;mouth='F_Mouth_3';gazeDown=1;angle=omega=0;change('pressed');return true;
  }
  function move(X,Y){px=X;py=Y;dist=Math.max(dist,Math.hypot(px-pressX,py-pressY));if(phase==='pressed'&&dist>5)beginDrag()}
  function up(){if(phase==='pressed'){change('interact');return}if(phase!=='dragging')return;
   releasePose=clonePose(pose);fallVX=C(vx*.30,-260,260);fallVY=C(vy*.23,-250,500);
   if(y>=ground-1){y=ground;landPose=releasePose;landSoftTime=softTime;change('landing')}else change('falling')
  }
  function step(dt){
   dt=C(dt,0,.04);age+=dt;softTime+=dt;const tau=1-Math.exp(-dt*14),moveX=(px-lastX)/Math.max(dt,.001),moveY=(py-lastY)/Math.max(dt,.001);
   if(phase==='pressed'||phase==='dragging'){vx=L(vx,C(moveX,-2200,2200),tau);vy=L(vy,C(moveY,-2200,2200),tau)}
   else{vx*=Math.exp(-dt*7);vy*=Math.exp(-dt*7)}lastX=px;lastY=py;
   if(phase==='idle'){idleT=(idleT+dt)%8;pose=idle(idleT,softTime);y=ground;angle=0;gazeDown=1;mouth='F_Mouth_3';blink=0}
   else if(phase==='pressed'){pose=transferSoft(clonePose(start),softTime,softGrab,1);pose.m=rt.world(pose.bones);if(age>.20)beginDrag()}
   else if(phase==='interact'){pose=clearFaceShadow(mix(start,nb.noBag(rt.sampleAnimation('Interact',Math.min(age,1.26666665))),E(age/.1)));
    if(age>1.27){idleT=0;change('idle')}}
   else if(phase==='dragging'){
    dragTime+=dt;faceTime+=dt;let speed=Math.hypot(vx,vy),target=C(vx*.023,-19,19);
    omega+=(70*(target-angle)-10.8*omega)*dt;angle=C(angle+omega*dt,-23,23);
    let swayTarget=C(vx/650+omega/135,-1.85,1.85);swayVel+=(64*(swayTarget-sway)-10*swayVel)*dt;sway=C(sway+swayVel*dt,-2,2);
    let r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    x=px-(grab.x*c-grab.y*s);y=py-(grab.x*s+grab.y*c);let desired=C((ground-y)/24);air=L(air,desired,1-Math.exp(-dt*18));bound();
    shock=Math.max(0,shock-dt*2.1);
    // Relax only after actual quiet motion, not simply elapsed time; once calm, the mouth cannot regress.
    const still=speed<45&&Math.abs(omega)<8&&Math.abs(angle)<4;stillTime=still?stillTime+dt:0;
    if(!calmed&&dragTime>.65&&stillTime>.50)calmed=true;
    let targetW=calmed?.03+.15*C(speed/1000):.40+.34*C(speed/850);
    worry=L(worry,targetW,1-Math.exp(-dt*(calmed?5.8:4.5)));
    mouth=faceTime<.085?'F_Mouth_3':faceTime<.32?'F_Mouth_4':calmed?'F_Mouth_3':'F_Mouth_2';
    gazeDown=0;faceState();
    pose=heldPose(start,dragTime,air,worry,mouth,sway,.18*C(speed/950),faceTime,gazeDown,softTime,softGrab);
   }else if(phase==='falling'){
    fallVY+=1450*dt;y+=fallVY*dt;x+=fallVX*dt;fallVX*=Math.exp(-dt*3.6);
    omega+=(-65*angle-11*omega)*dt;angle+=omega*dt;swayVel+=(-55*sway-10*swayVel)*dt;sway+=swayVel*dt;air=C((ground-y)/40);
    // Releasing never triggers a new surprise mouth. Continue the same gaze, blink clock, and mouth.
    faceTime+=dt;shock=0;worry*=Math.exp(-dt*2.4);gazeDown=0;faceState();
    pose=heldPose(start,Math.max(dragTime,.45),air,worry,mouth,sway,0,faceTime,gazeDown,softTime,softGrab);
    if(y>=ground){y=ground;landPose=clonePose(pose);landSoftTime=softTime;change('landing')}bound();
   }else if(phase==='landing'){
    let landT=age;faceTime+=dt;angle*=Math.exp(-dt*15);air=0;sway*=Math.exp(-dt*9);shock=0;worry=L(worry,0,1-Math.exp(-dt*5));
    // Keep the release mouth through impact (already calm in the normal long hold).
    if(landT>.28){calmed=true;mouth='F_Mouth_3'}
    // Body plants and the terminal opens at ~0.60 s. The eyes remain on the viewer until then.
    let hold=heldPose(start,Math.max(dragTime,.48),0,worry,mouth,0,0,faceTime,0,softTime,softGrab);
    // Both endpoints use the current soft-part clock, so landing blends never freeze the impact frame's cloth.
    let impact=landPose?transferSoft(clonePose(landPose),softTime,landSoftTime,1):hold;
    let settle=mix(impact,hold,E(landT/.12)),comp=landT<.25?8.5*Math.sin(Math.PI*C(landT/.25)):0;
    if(comp>0)settle=compact(settle,comp);
    if(landT>.40){let ret=idle(0,softTime);settle=mix(settle,ret,E((landT-.40)/.40))}
    const openBook=!!slot(settle,'F_Diary_2').attach;
    gazeDown=openBook?E((landT-.61)/.30):0;
    express(settle,start,faceTime,worry,mouth,gazeDown);faceState();
    pose=settle;if(landT>=.95){idleT=0;change('idle');worry=0;gazeDown=1;mouth='F_Mouth_3';blink=0}
   }
   return get()
  }
  function liftNow(){if(phase==='pressed')beginDrag()}
  function advanceIdle(dt,skip){age+=dt;idleT=(idleT+dt)%8;softTime+=dt;y=ground;if(!skip)pose=idle(idleT,softTime)}
  return {deferTap(){if(phase==='pressed')change('idle')},finishPat(dt){softTime+=dt;pose=idle(idleT,softTime)},advanceIdle,get,down,move,up,step,reset,resize,setGround,placeIdle,liftNow}
 }
// Side-facing head pat, time in seconds.
const patDuration=4.35
const lashPose=idle(4.85)
function patPose(start,t,softStart=0,rock=false){
 t=C(t,0,patDuration)
 const ramp=(a,b)=>E((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d))
 const bow=pulse(.025,.26,1.04,1.69),nod=.34*pulse(.29,.475,.51,.705)+.24*pulse(.705,.88,.91,1.13)
 const sway=rock?(pulse(.19,.425,.46,.79)-.87*pulse(.46,.79,.83,1.16)+.27*pulse(.83,1.16,1.18,1.51)):0
 const lag=rock?(pulse(.29,.53,.57,.90)-.87*pulse(.57,.90,.93,1.26)+.27*pulse(.93,1.26,1.29,1.62)):0
 const wake=pulse(1.12,1.77,3.51,4.27),eyes=pulse(1.16,1.53,3.58,4.16)
 const shutAmt=pulse(0,.106,1.19,1.55),smile=pulse(1.49,1.96,3.28,3.78)
 const after=pulse(.11,.35,1.19,1.82),echo=.34*pulse(.41,.56,.59,.77)+.24*pulse(.81,.97,1,1.22)
 const flick=pulse(1.35,1.60,1.64,1.88)-.35*pulse(1.68,1.9,1.91,2.19)
 let p=clonePose(start),q=idle(4.82+.15*Math.sin(t*2.8),softStart+t)
 transferSoft(p,softStart+t,softStart,1)
 p=mix(p,q,wake)
 blendGroup(p,start,q,eyes,eyeGroup);blendEyeBones(p,start,q,eyes)
 blendGroup(p,start,q,eyes,browGroup)
 if(shutAmt>0){
   let prev=clonePose(p)
   blendGroup(p,prev,shut,shutAmt,eyeGroup);lockBlinkOutline(p,prev);blendEyeBones(p,prev,shut,shutAmt)
 }
 alpha(p,'F_Mouth',1,'F_Mouth_3');clearFaceShadow(p)
 const tilt=pulse(1.72,2.32,2.45,3.37),float=wake*Math.sin(t*3.15)
 const angles={
 F_Chest:.38*sway-1.25*bow-.55*nod+.55*float,F_Waist:-.35*bow,
 F_Head:1.9*sway-4.4*bow-2.9*nod+1.4*flick-4.9*tilt+.7*float,
 F_L_Ear:-9*bow-3*echo+6*flick,F_L_Ear_2:-5*after+4*flick,
 F_R_Ear:12*bow+4*echo-8*flick,F_R_Ear_2:5*after-4*flick,
 F_Front_Hair_A:1.6*after+1.3*echo,F_Front_Hair_B:2*wake-1.2*after,
 F_R_Hair:-2*lag+3.8*after+2*echo+2.1*tilt,F_R_Hair_2:2*after-1.2*flick,
 F_L_Hair:-2*lag+3*after+2*echo+2*tilt,F_L_Hair_2:2*after-1.6*flick,
 F_Coat_Back:-1.7*after+1.3*tilt,F_Tail:-4*bow+6*smile,F_Tail_2:-4*after+6*tilt,F_Tail_3:-5*after+3*tilt}
 for(let n in angles)bone(p,n).rot+=angles[n]
 let hd=bone(p,'F_Head');hd.x+=wake*1.4-6*bow-4.8*nod;hd.y+=3.2*sway+1.6*tilt-1.2*bow
 p.m=rt.world(p.bones);p.pat={eyes,smile,shutAmt,bow,nod,lashPose,head:N.get('F_Head')}
 return p
}
 return {patDuration,patPose,createMachine,heldPose,mix,idle,express,blinkAt,softAt,softNames,legAt}
}
if(typeof module!=='undefined')module.exports={createPickupInteraction};else root.createPickupInteraction=createPickupInteraction;
})(typeof window!=='undefined'?window:this);
