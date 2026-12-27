(async()=>{
'use strict';
const $=id=>document.getElementById(id),stage=$('stage'),side=$('side'),front=$('front');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),E=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rt=createSpineRuntime(b64(SIDE.skel).buffer,new TextDecoder().decode(b64(SIDE.atlas))),nb=createNoBagLift(rt),pu=createPickupInteraction(rt,nb),F=.315,SEAT_BACK=-388*F,pose=player(D,FRONT.rect);
let preferSide=false
const sitDuration=rt.model.anims.find(a=>a.name==='Sit').duration
function seatedSide(){return nb.noBag(rt.sampleAnimation('Sit',frontTime%sitDuration))}
function sitAt(s){preferSide=true;enterFront('sideSeat',s,s==='window'?(geo.box.left+geo.box.right)/2:geo.w*.65,false)}
function paired(){return isOld()&&['sideSeat','seat'].includes(mode)&&geo.w*.48>=520*geo.k}
function centre(){return frontSurface==='window'?(geo.box.left+geo.box.right)/2:geo.w*.5}
function seatX(sideView){return paired()?centre()+(sideView?-139:139)*geo.k:frontX}
function drawSit(p){side.style.display='block';sideR.draw(nb.draw(p),{x:seatX(true)-dir*32*geo.k,y:targetSurface(frontSurface),angle:0},geo,dir)}
let peekTap=-1,edgeY=.49;
function startPeek(side,y=null){if(y!=null)$('uncover').checked=false;
 edgeY=y==null ? .49:y/geo.h;
 enterFront('peek',side,0,false);
}
function peekTouch(){
 if(peekTap<0&&frontTime>.65){peekTap=0;dirty=true}
}
let reading=true,clock=0,focus=null,reaction='',age=0,nextTap='tilt',queued='';
function newSeat(){clock=0;focus=null;reaction=queued='';age=0;dirty=true}
function respond(kind=nextTap){
 if(mode!=='seat')return;
 nextTap=kind==='tilt'?'grin':'tilt';
 if(reaction){queued=kind;return}
 reaction=kind;age=0;dirty=true
}
const load=async u=>{let im=new Image;im.src=u;await im.decode();return im};
let redraw=await load('data:image/png;base64,'+SIDE.hd),sideImg=await load('data:image/png;base64,'+SIDE.png),atlas=await load(FRONT.url);
const sideR=createSideRenderer(side,redraw),frontR=createFrontRenderer(front,atlas);
const boneId=Object.fromEntries(rt.model.bones.map((b,i)=>[b.name,i]));
function sideEyes(p){let a=p.m[boneId.F_L_Eye],b=p.m[boneId.F_R_Eye];return [(a.x+b.x)/2,-(a.y+b.y)/2]}
function frontEyes(p){return p.eyePoint.map(v=>v*F)}
let geo, machine,mode='side',dir=1,walking=false,walkT=0,walkX=0,walkStart=null,stopBlend=null,sideSurface='taskbar',frontSurface='taskbar',frontX=0,frontY=0,frontTime=0,writing=true,writeT=0,look=0,lookTarget=false,playing=true,auto=false,autoT=0,pointer=null,pending=null,last=0,dirty=true,history=[],lastMode='',lastDraw=null,manualTarget=null,dragTarget=null;
const baseP=pu.idle(0),siEye=sideEyes(baseP);const isOld=()=>$('oldStyle').checked,standPose=(t=0)=>pose(t%12,'idle'),frEye=()=>frontEyes(standPose());
const moveDuration=rt.model.anims.find(a=>a.name==='Move').duration;
function geometry(){
 const r=stage.getBoundingClientRect(),w=r.width,h=r.height,dpr=Math.min(devicePixelRatio||1,1.6),k=Math.min(.81,(h-105)/590,w/410),floor=h-62;
 const box={left:w*.46,right:w*.94,top:Math.max(h*.59,435*k+18)};
 box.top=Math.min(box.top,floor-70);
 const old=geo;geo={w,h,dpr,k,floor,box};
 for(let c of [side,front]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 let win=$('window');Object.assign(win.style,{left:box.left+'px',top:box.top+'px',width:(box.right-box.left)+'px',height:(floor-box.top+1)+'px'});
 Object.assign($('winDrop').style,{left:box.left+'px',width:(box.right-box.left)+'px',top:(box.top-20)+'px'});
 if(!machine){machine=pu.createMachine({width:w,height:h,scale:k});machine.placeIdle(w*.26,floor,floor);walkX=w*.26}
 else{
   let st=machine.get(),x=clamp(st.x*w/old.w,18,w-18);
   if(pointer){cancelPointer();stage.style.cursor='default'}machine.resize(w,h,k);walking=false;stopBlend=null;sideSurface='taskbar';machine.placeIdle(x,floor,floor);
   if(mode!=='side')positionFront(mode,frontSurface,frontX*w/old.w);
 }
 dirty=true;
}
function targetSurface(s){return s==='window'?geo.box.top:geo.floor}
function margin(){return 150*geo.k}
function sideGround(){return targetSurface(sideSurface)}
function clampX(x,s){let m=Math.min(margin(),geo.w*.2);if(s==='window'){let {left,right}=geo.box,m2=Math.min(35*geo.k,(right-left)*.2);return clamp(x,left+m2,right-m2)}return clamp(x,m,geo.w-m)}
function uncovered(){return mode==='peek'&&$('uncover').checked}
function positionFront(m,s,x){let {w,h,k,floor,box}=geo;frontSurface=s;frontX=clampX(x,s);frontY=targetSurface(s);if(m==='seat')frontY-=SEAT_BACK*k;if(m==='peek'){frontX=uncovered()?w/2:s==='left'?0:w;frontY=uncovered()?h/2+684*k*F:clamp(h*edgeY,66+530*k*F,floor-555*k*F)+880*k*F}}
function record(tag){if(tag===lastMode)return;lastMode=tag;history.push(tag);if(history.length>8)history.shift();$('history').textContent=history.slice(-4).join(' → ')}
function interrupt(){if(auto&&mode==='side'&&machine.get().phase==='dragging'){machine.setGround(geo.floor);machine.up()}auto=false;autoT=0;$('demo').textContent='自动巡游';manualTarget=null}
function enterFront(m,s,x,wr=true){if(m==='seat'||m==='sideSeat')preferSide=m==='sideSeat';walking=false;stopBlend=null;mode=m;peekTap=-1;positionFront(m,s,x);frontTime=0;writing=m==='seat'&&wr;writeT=0;look=0;lookTarget=false;dragTarget=null;newSeat();dirty=true}
function getSide(){if(walking){let p=nb.noBag(rt.sampleAnimation('Move',walkT%moveDuration));if(walkStart&&walkT<.20)p=pu.mix(walkStart,p,E(walkT/.20));return {pose:p,x:walkX,y:geo.floor,angle:0,phase:'walk',scale:geo.k}}let st=machine.get();if(stopBlend){let p=pu.mix(stopBlend.p,st.pose,E(stopBlend.t/.20));st={...st,pose:p}}return st}
function enterSide(useFeet=true,forcedX=null){let x=forcedX??(mode==='side'?getSide().x:frontX+(frEye()[0]-dir*siEye[0])*geo.k),s=mode==='stand'&&frontSurface==='window'?'window':'taskbar';if(!useFeet)s='taskbar';sideSurface=s;let g=targetSurface(s);mode='side';walking=false;stopBlend=null;machine.placeIdle(clampX(x,s),g,g);dirty=true}
function stopWalk(){if(!walking)return;let st=getSide();walking=false;sideSurface='taskbar';machine.placeIdle(st.x,geo.floor,geo.floor);stopBlend={p:st.pose,t:0};dirty=true}
function startWalk(){if(mode!=='side')enterSide(false);if(walking)return;let st=getSide();sideSurface='taskbar';walkX=clampX(st.x,'taskbar');walkT=0;walkStart=st.pose;stopBlend=null;walking=true;dirty=true}
function idle(){if(mode!=='side')enterSide(false);else if(walking)stopWalk();else if(!['idle','interact'].includes(machine.get().phase)){let x=machine.get().x;sideSurface='taskbar';machine.placeIdle(clampX(x,'taskbar'),geo.floor,geo.floor)}dirty=true}
function turn(){if(['sideSeat','seat'].includes(mode)){preferSide=mode==='seat';enterFront(preferSide?'sideSeat':'seat',frontSurface,frontX,!preferSide);return}if(mode==='stand'){enterSide(true);return}if(mode!=='side'){enterSide(false);return}if(walking)stopWalk();let st=getSide();if(st.phase!=='idle'&&st.phase!=='interact')return;let ep=sideEyes(st.pose);enterFront('stand',sideSurface,st.x+(dir*ep[0]-frEye()[0])*geo.k,false)}
function poke(){if(mode==='peek')return peekTouch();if(mode==='seat')return respond();idle();let st=machine.get(),ep=sideEyes(st.pose);machine.down(st.x+dir*ep[0]*geo.k,st.y+ep[1]*geo.k);machine.up();dirty=true}
function frontPose(){
 if(mode==='peek')return pose.peek(frontTime,frontSurface==='left'?1:-1,peekTap);
 if(mode!=='seat')return standPose(frontTime);
 const manual=focus?mix(focus.start,focus.goal,E(Math.min(1,(clock-focus.time)/.47))):null;
 const p=pose.seated(clock,reading,manual,reaction,age);
 look=p.gaze;lookTarget=focus?!!focus.goal:look>.5;writing=true;return p
}
function setLook(){if(mode==='seat'&&!reaction)focus={start:look,goal:+!lookTarget,time:clock}}
function selectSeat(read){reading=read;if(mode!=='seat')enterFront('seat','window',(geo.box.left+geo.box.right)/2);else newSeat()}
$('reading').onclick=action(()=>selectSeat(true));
$('loop').onclick=action(()=>selectSeat(false));
function cancelPointer(){if(pointer){let id=pointer.id;pointer=null;pending=null;try{if(stage.hasPointerCapture(id))stage.releasePointerCapture(id)}catch(e){}}dragTarget=null}
function action(f){return ()=>{playing=true;$('pause').textContent='暂停';cancelPointer();interrupt();f();dirty=true}}
$('original').onchange=()=>{dirty=true};$('walk').onclick=action(startWalk);$('idle').onclick=action(idle);$('poke').onclick=action(poke);$('turn').onclick=action(turn);
$('winSide').onclick=action(()=>sitAt('window'));$('taskSide').onclick=action(()=>sitAt('taskbar'));
$('windowSeat').onclick=action(()=>enterFront('seat','window',(geo.box.left+geo.box.right)/2));$('windowStand').onclick=action(()=>enterFront('stand','window',(geo.box.left+geo.box.right)/2,false));
$('taskStand').onclick=action(()=>enterFront('stand','taskbar',geo.w*.30,false));$('taskSeat').onclick=action(()=>enterFront('seat','taskbar',geo.w*.75));
$('peekLeft').onclick=action(()=>startPeek('left'));$('peekRight').onclick=action(()=>startPeek('right'));
$('look').onclick=action(setLook);$('tilt').onclick=action(()=>respond('tilt'));$('grin').onclick=action(()=>respond('grin'));
$('pause').onclick=()=>{playing=!playing;$('pause').textContent=playing?'暂停':'播放';dirty=true};
$('reset').onclick=action(()=>{preferSide=false;mode='side';sideSurface='taskbar';dir=1;walking=false;stopBlend=null;machine.placeIdle(geo.w*.26,geo.floor,geo.floor);history=[];lastMode='';playing=true;$('pause').textContent='暂停'});
$('demo').onclick=()=>{playing=true;$('pause').textContent='暂停';cancelPointer();if(auto){interrupt();idle()}else{auto=true;autoT=0;enterSide(false,geo.w*.26);$('demo').textContent='停止巡游'}dirty=true};
$('uncover').onchange=()=>{if(mode!=='peek')startPeek('left');positionFront(mode,frontSurface,frontX);dirty=true};
$('compare').onchange=$('guides').onchange=()=>dirty=true;$('oldStyle').onchange=()=>{if(isOld())$('compare').checked=false;if(isOld()&&mode==='peek')enterSide(false,geo.w*.27);dirty=true};
$('compare').onchange=()=>{if($('compare').checked)$('oldStyle').checked=false;dirty=true};
function coord(e){let r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function hit(X,Y){if(mode==='side'){let s=getSide(),dx=X-s.x,dy=Y-s.y,a=-s.angle*Math.PI/180,xx=(dx*Math.cos(a)-dy*Math.sin(a))/geo.k*dir,yy=-(dx*Math.sin(a)+dy*Math.cos(a))/geo.k,bb=rt.bbox(nb.draw(s.pose));return bb&&xx>bb.x0-5&&xx<bb.x1+5&&yy>Math.max(85,bb.y0)&&yy<bb.y1+8}
 if(mode==='sideSeat'){let bb=rt.bbox(nb.draw(seatedSide())),x=(X-seatX(true))*dir/geo.k+32,y=(frontY-Y)/geo.k;return x>=bb.x0&&x<=bb.x1&&y>=bb.y0&&y<=bb.y1}
 let pose=frontPose(),k=geo.k*F,xx=(X-(mode==='seat'?seatX(false):frontX))/k,yy=(Y-frontY)/k;if(mode==='peek'){
  const d=pose.peekDepth;
  if(uncovered()&&Math.abs(xx)<465&&yy>-860&&yy<-90)return true;
  return (xx* (frontSurface==='left'?1:-1)-d)**2/335**2+(yy+1020)**2/382**2<1 ||
    Math.abs(xx)<100&&yy>-816&&yy<-667 ||
    Math.abs(xx)<d+169&&yy>-820&&yy<-300;
 }let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(let [x,y] of pose.pos){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}return xx>=minX&&xx<=maxX&&yy>=minY&&yy<=maxY}
function frontGrab(X,Y){let ss=mode==='sideSeat',ep=ss?sideEyes(seatedSide()):frontEyes(frontPose()),hx=ss?seatX(true)+(ep[0]-32)*dir*geo.k:(mode==='seat'?seatX(false):frontX)+ep[0]*geo.k,hy=frontY+ep[1]*geo.k;
 // Align eye midpoint at the frame of the hard view cut. Feet are not pinned during pickup.
 let initial=pu.heldPose(baseP,.48,1,.08,'F_Mouth_3',0,0,.48,0,frontTime,0),eye=sideEyes(initial);
 let targetX=hx-dir*eye[0]*geo.k,targetY=hy-eye[1]*geo.k;
 mode='side';sideSurface='taskbar';walking=false;stopBlend=null;
 // A taskbar seat can have its feet below the display. Permit the initial grab anchor
 // to remain below the ordinary floor until release, so the head does not jump upward.
 machine.placeIdle(targetX,targetY,Math.max(geo.floor,targetY+10),initial);machine.down(X,Y);machine.liftNow();pending=null;dirty=true
}
function beginPointer(e){if(e.button!==0||pointer||!playing)return;let [x,y]=coord(e);if(!hit(x,y))return;interrupt();pointer={id:e.pointerId,x,y,t:0,lastX:x,lastY:y};stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';
 if(mode==='side'){if(walking){let st=getSide();walking=false;stopBlend=null;sideSurface='taskbar';machine.placeIdle(st.x,geo.floor,geo.floor,st.pose)}if(!machine.down(x,y)){cancelPointer();return}}else pending={x,y};e.preventDefault()
}
function movePointer(e){let [x,y]=coord(e);if(pointer?.id===e.pointerId){pointer.lastX=x;pointer.lastY=y;if(pending&&Math.hypot(x-pending.x,y-pending.y)>5)frontGrab(pending.x,pending.y);if(!pending)machine.move(x,y);dirty=true;e.preventDefault()}else if(!pointer)stage.style.cursor=hit(x,y)?'grab':'default'}
function chooseDrop(st){
 let {w,box,k,floor}=geo,r=st.angle*Math.PI/180,hip=st.pose.m[boneId.F_Hip],a=hip.x*k*dir,b=-hip.y*k,hx=st.x+a*Math.cos(r)-b*Math.sin(r),hy=st.y+a*Math.sin(r)+b*Math.cos(r);
 if(st.x<Math.max(34,56*k))return {mode:'peek',surface:'left',x:0,label:'左侧探身'};
 if(st.x>w-Math.max(34,56*k))return {mode:'peek',surface:'right',x:w,label:'右侧探身'};
 if(hx>=box.left+10&&hx<=box.right-10&&hy<=box.top+32*k&&st.y<floor-8)return {mode:preferSide?'sideSeat':'seat',surface:'window',x:clampX(hx,'window'),label:preferSide?'吸附到窗口 · 侧坐':'吸附到窗口 · 正坐'};
 if(st.x>w*.76&&st.x<w*.94&&st.y>=floor-35)return {mode:'stand',surface:'taskbar',x:clampX(st.x,'taskbar'),label:'吸附到任务栏 · 站姿'};
 return null
}
function release(e){if(!pointer||pointer.id!==e.pointerId)return;let wasPending=!!pending;pending=null;pointer=null;stage.style.cursor='default';
 if(wasPending){if(e.type&&e.type!=='pointerup')return;if(mode==='peek')peekTouch();else if(mode==='seat')respond();else if(mode==='stand'||mode==='sideSeat')turn();dirty=true;return}
 let st=machine.get();if(st.phase==='pressed'){machine.up();dirty=true;return}let target=st.phase==='dragging'?chooseDrop(st):null;if(target?.surface==='left'||target?.surface==='right'){startPeek(target.surface,st.y+sideEyes(st.pose)[1]*geo.k);return}
 if(target?.surface==='window'){
   manualTarget=target;machine.setGround(geo.box.top+110*geo.k)
 }else if(target?.surface==='taskbar'){manualTarget=target;machine.setGround(geo.floor)}
 else{manualTarget=null;sideSurface='taskbar';machine.setGround(geo.floor)}
 machine.up();dragTarget=null;dirty=true
}
stage.addEventListener('pointerdown',beginPointer);stage.addEventListener('pointermove',movePointer);stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
let demoX=0,demoY=0;function autoStep(dt){autoT+=dt;if(autoT<1.2)return;if(autoT<4.8){if(!walking)startWalk();return}if(autoT<6.5){if(walking)stopWalk();return}if(autoT<8.6){if(mode==='side')turn();return}if(autoT<10.5){if(mode==='stand')turn();return}if(autoT<23.6){if(autoT>=13.5&&autoT-dt<13.5)respond('tilt');if(autoT>=18&&autoT-dt<18)respond('grin');if(mode!=='seat')enterFront('seat','window',(geo.box.left+geo.box.right)/2);return}if(autoT<26.4){
if(mode==='seat'){demoX=frontX;demoY=frontY-300*geo.k;frontGrab(demoX,demoY)}
let u=E((autoT-23.6)/1.55);machine.move(mix(demoX,geo.w*.29,u),demoY-60*geo.k*Math.sin(Math.PI*u));return}
if(autoT<28.6){if(machine.get().phase==='dragging'){machine.setGround(geo.floor);machine.up()}return}
if(autoT<32.6){if(mode!=='sideSeat')sitAt('window');return}if(autoT<35){if(mode!=='peek')startPeek('right');return}
autoT=0;enterSide(false,geo.w*.26)}
function tick(dt){if(auto)autoStep(dt);if(pointer){pointer.t+=dt;if(pending&&pointer.t>.20){frontGrab(pending.x,pending.y);machine.move(pointer.lastX,pointer.lastY)}}
 if(mode==='side'){frontTime+=dt;
  if(walking){walkT+=dt;walkX+=dir*94.7159*geo.k*dt;let min=margin(),max=geo.w-margin();if(walkX>max){walkX=max;dir=-1}if(walkX<min){walkX=min;dir=1}}
  else{if(pointer&&machine.get().phase==='dragging'&&sideSurface==='window'){machine.setGround(geo.floor);sideSurface='taskbar'}machine.step(dt);if(stopBlend){stopBlend.t+=dt;if(stopBlend.t>=.20)stopBlend=null}let s=machine.get();if(manualTarget&&s.phase==='landing'){let t=manualTarget;manualTarget=null;enterFront(t.mode,t.surface,t.x,t.mode==='seat')}else if(manualTarget&&s.phase==='idle'){let t=manualTarget;manualTarget=null;enterFront(t.mode,t.surface,t.x,t.mode==='seat')}else if(pointer&&s.phase==='dragging')dragTarget=chooseDrop(s)}
 }
 else{frontTime+=dt;clock+=dt;if(peekTap>=0&&(peekTap+=dt)>2.25)peekTap=-1;if(reaction&&(age+=dt)>=1.76){reaction='';if(queued){respond(queued);queued=''}}}

}
function showDrops(){for(let id of ['winDrop','leftDrop','rightDrop','taskDrop','dropLabel'])$(id).classList.remove('on');if(!pointer||!dragTarget||!$('guides').checked)return;let d=dragTarget.surface,id=d==='window'?'winDrop':d==='left'?'leftDrop':d==='right'?'rightDrop':'taskDrop';$(id).classList.add('on');$('dropLabel').classList.add('on');$('dropLabel').textContent=dragTarget.label}
function drawFront(p,x,y,wr){frontR.draw(p,x,y,{...geo,k:geo.k*F});return {headView:p.eye==='eyes_down'?'down':'neutral',contact:wr&&!look&&!reading}}
const phases={walk:'侧面 · 原版 Move',idle:'侧面 · 原版 Relax',pressed:'侧面 · 察觉触碰',interact:'侧面 · 原版 Interact',dragging:'侧面 · 悬空抱紧终端',falling:'侧面 · 自然下落',landing:'侧面 · 落地缓冲'};
function beside(x){return x+(x>geo.w/2?-1:1)*Math.min(geo.w*.43,314*geo.k)}
function draw(){
 $('cut').style.display=uncovered()?'block':'none';
 sideR.swap($('original').checked?sideImg:redraw);let st=null,p=null,pen=null,showCompare=$('compare').checked||isOld(),tag='',surface='',label='';
 side.classList.remove('ghost');front.classList.remove('ghost');
 if(mode==='sideSeat'){
  p=seatedSide();drawSit(p);tag='sideSeat';surface=frontSurface;label=(surface==='window'?'窗口':'任务栏')+' · 侧坐 Sit';
  if(paired()){front.style.display='block';drawFront(pose.seated(frontTime,reading),seatX(false),frontY-SEAT_BACK*geo.k,true)}else front.style.display='none'
 }else if(mode==='side'){st=getSide();side.style.display='block';sideR.draw(nb.draw(st.pose),st,geo,dir);label=phases[st.phase]||st.phase;tag=st.phase;surface=sideSurface;
  if(showCompare&&['idle','interact','walk'].includes(st.phase)){front.style.display='block';if(!isOld())front.classList.add('ghost');let ep=sideEyes(st.pose),x=st.x+(dir*ep[0]-frEye()[0])*geo.k;drawFront(standPose(frontTime),isOld()?beside(st.x):x,st.y,false)}else front.style.display='none'
 }else{
  front.style.display='block';p=frontPose();pen=drawFront(p,mode==='seat'?seatX(false):frontX,frontY,mode==='seat'&&writing);surface=frontSurface;tag=mode==='seat'?(reaction||(look>.1?'look':reading?'read':'write')):mode==='peek'?'peek':'stand';
  label=mode==='seat'? (surface==='window'?'窗口':'任务栏')+'坐姿 · '+({tilt:'歪头挑眉',grin:'闭眼微笑',look:'抬头看看',read:'阅读',write:'书写'})[tag]:mode==='peek'?(surface==='left'?'左':'右')+'侧坐探身':(surface==='window'?'窗口':'任务栏')+' · 正面站姿';
  if(mode==='seat'&&paired())drawSit(seatedSide());else if(showCompare&&mode==='stand'){side.style.display='block';if(!isOld())side.classList.add('ghost');let ep=frontEyes(p);sideR.draw(nb.draw(baseP),{pose:baseP,x:isOld()?beside(frontX):frontX+(ep[0]-dir*siEye[0])*geo.k,y:frontY,angle:0},geo,dir)}else side.style.display='none'
 }
 for(let k of ['tilt','grin']){$(k).disabled=mode!=='seat';$(k).classList.toggle('active',mode==='seat'&&reaction===k)}
$('status').textContent=label;$('turn').disabled=mode==='peek'||mode==='side'&&!['walk','idle','interact'].includes(st?.phase);$('look').disabled=mode!=='seat'||!!reaction;
$('look').textContent=lookTarget?'继续低头':'抬头看看';
 for(let [id,on] of Object.entries({reading:mode==='seat'&&reading,loop:mode==='seat'&&!reading,winSide:mode==='sideSeat'&&surface==='window',taskSide:mode==='sideSeat'&&surface==='taskbar',walk:walking,idle:mode==='side'&&st?.phase==='idle',windowSeat:mode==='seat'&&surface==='window',windowStand:mode==='stand'&&surface==='window',taskStand:mode==='stand'&&surface==='taskbar',taskSeat:mode==='seat'&&surface==='taskbar',peekLeft:mode==='peek'&&surface==='left',peekRight:mode==='peek'&&surface==='right'}))$(id).classList.toggle('active',!!on);
 $('hint').textContent=mode==='seat'?'轻点迷迭香，交替触发歪头挑眉和闭眼微笑。按住或拖动可提起。':mode==='sideSeat'?(paired()?'正侧并排中，拖动当前选中的角色。':isOld()?'加宽窗口可并排查看坐姿。':'正侧切换可原位换坐姿。拖回窗口时沿用上次选择。'):uncovered()?'虚线标出屏幕边缘。取消勾选即可恢复遮挡。':mode==='peek'?'轻点让她躲一下。按住拖出，松手时可吸附到另一侧。':mode==='seat'&&surface==='taskbar'?'任务栏坐姿：腿在屏幕下沿自然被裁切。':'将角色拖到窗口上沿、左右边缘或任务栏右侧，松手吸附。';
 showDrops();record(({sideSeat:'侧坐',read:'阅读',write:'书写',look:'抬头',tilt:'歪头挑眉',grin:'闭眼微笑',stand:'正面站姿',peek:'探身',walk:'行走',idle:'侧面静止',pressed:'触碰',interact:'互动',dragging:'提起',falling:'下落',landing:'落地'})[tag]||tag);
 window.__petState={ready:true,mode,phase:tag,uncovered:uncovered(),peekDepth:p?.peekDepth,peekTap,surface,openBook:p?.bySlot?.spread!=null,reading,writing,headView:pen?.headView,look,pen,walking,dir,playing,x:st?.x??frontX,y:st?.y??frontY,k:geo.k,angle:st?.angle??0,air:st?.air??0,blink:st?.blink??0,calmed:st?.calmed,mouth:st?.mouth,gazeDown:st?.gazeDown,bag:mode==='sideSeat'?nb.draw(p).some(d=>d.name.startsWith('F_Bag_')):st?nb.draw(st.pose).some(d=>d.name.startsWith('F_Bag_')):false,drop:dragTarget?.surface??null,ground:geo.floor,box:geo.box,compare:showCompare,oldStyle:isOld(),render:sideR.type+'/'+frontR.type,history:history.slice(),auto};
}
geometry();new ResizeObserver(()=>geometry()).observe(stage);$('quality').textContent=sideR.type+' / '+frontR.type+' · 离线实时渲染';
let n=0;function frame(now){try{let dt=Math.min(.05,(now-(last||now))/1000);last=now;if(playing){let count=Math.max(1,Math.ceil(dt/.0167));for(let i=0;i<count;i++)tick(dt/count)}if(dirty||playing&&(sideR.type==='WebGL'&&frontR.type==='WebGL'||++n%2===0)){draw();dirty=false}requestAnimationFrame(frame)}catch(e){$('error').style.display='block';$('error').textContent='运行错误：'+e.message;console.error(e)}}
const softMode=location.hash==='#canvas';$('compat').textContent=softMode?'恢复自动渲染':'兼容模式';$('compat').onclick=()=>{location.hash=softMode?'auto':'canvas';location.reload()};
if(location.hash!=='#side')startPeek('left');window.__petReady=true;draw();requestAnimationFrame(frame)
})().catch(e=>{let a=document.getElementById('error');a.style.display='block';a.textContent='加载失败：'+e.message;console.error(e)});
