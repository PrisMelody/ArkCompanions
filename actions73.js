// CV37. QPC samples move the pose, never the screen anchor.
let rest73='',action73='',elapsed73=0,still73=0,wakeFrom=-1
let dyn
function resetDynamics(){
 dyn={t:null,x:0,y:0,vx:0,vy:0,lean:0,bob:0,dx:0,dy:0,trail:0,load:0,brace:0,hold:0,quiet:0}
}
resetDynamics()
function clear73(){
 rest73=action73='';elapsed73=still73=0;wakeFrom=-1;resetDynamics()
}
function sleeping73(){return mode==='seat'&&(rest73==='sleep_loop'||(rest73==='doze'&&elapsed73>=17.9))}
function clipFrame(name,t){
 const [first,len]=clips73[name];return first+clamp(Math.round(t*36),0,len)
}
function oneShot(name){
 const from=name==='wake'?clipFrame(rest73,rest73==='doze'?elapsed73:clock%4):-1
 clear73();focus=null;reaction=queued='';serial++;action73=name;wakeFrom=from
}
function touch73(){
 if(action73==='wake'||action73==='grin')return
 if(sleeping73()){oneShot('wake');return}
 clear73()
 if(!reaction&&nextTap==='grin'){oneShot('grin');nextTap='tilt'}
 else respond()
}
function sampleMotion(x,y,ms){
 if(mode!=='seat'||frontSurface!=='window'||paused||pointer){resetDynamics();return}
 const d=dyn
 if(d.t===null||ms-d.t>280){
  if(d.t!==null){resetDynamics();if(action73==='motion'){action73='';serial++}}
  Object.assign(dyn,{x,y,t:ms});return
 }
 const dt=(ms-d.t)*.001
 if(dt<.003)return
 const scale=.54/geo.k,ux=(x-d.x)*scale,uy=(y-d.y)*scale
 d.x=x;d.y=y;d.t=ms
 if(Math.hypot(ux,uy)>.5){
  if(action73!=='motion'){
   rest73='';action73='motion';focus=null;reaction=queued='';serial++
  }
  still73=d.quiet=0
 }else d.quiet+=dt
 if(action73!=='motion')return
 // A change in base velocity imparts the opposite impulse to the body.
 // Integrate with small steps, retaining momentum through direction changes.
 const steps=Math.ceil(dt*240),h=dt/steps,alpha=1-Math.exp(-h/.022)
 const vx=clamp(ux/dt,-3200,3200),vy=clamp(uy/dt,-2600,2600)
 for(let j=0;j<steps;j++){
  const ax=(vx-d.vx)*alpha,ay=(vy-d.vy)*alpha
  d.vx+=ax;d.vy+=ay
  d.dx-=ax*.048;d.dy+=ay*.036
  d.dx-=h*(625*d.lean+32*d.dx)
  d.dy-=h*(1024*d.bob+44*d.dy)
  d.lean=clamp(d.lean+h*d.dx,-1.6,1.6)
  d.bob=clamp(d.bob+h*d.dy,-1.4,1.4)
  d.trail+=(d.lean-d.trail)*(1-Math.exp(-h/.095))
  d.load=d.load*Math.exp(-h/.34)+Math.hypot(ax,ay*.55)/3300
  if(d.load>1.03||Math.abs(d.lean)>1.16)d.hold=.58
  else d.hold=Math.max(0,d.hold-h)
  d.brace=clamp(d.brace+h*(d.hold>0?3.5:-1.8),0,1)
 }
 if(d.quiet>.42&&!d.brace&&!d.hold&&Math.abs(d.lean)+Math.abs(d.bob)<.012){
  action73='';clock=0;serial++
 }
}
function advance73(dt){
 if(mode!=='seat'||paused||focus||reaction)return
 if(action73==='wake'||action73==='grin'){
  if((elapsed73+=dt)>=clips73[action73][1]/36){
   if(action73==='wake')nextTap='grin'
   clear73();clock=-dt;serial++
  }
  return
 }
 if(pointer||action73)return
 if(rest73==='doze'){
  elapsed73+=dt
  if(elapsed73>=24){rest73='sleep_loop';clock=elapsed73-24-dt;elapsed73=0;serial++}
 }else if(!rest73&&(still73+=dt)>=90){rest73='doze';elapsed73=0;serial++}
}
function draw73(k){
 const name=action73||rest73||'read',curl=['curl','stretch','compact'].includes(name)
 const ground=targetSurface(frontSurface)
 const x=frontX-(curl?35.91*k:0),y=curl?ground-31*k:ground-seatRise('seat',frontSurface)
 const z=k*(curl?1.1214:F)
 let n
 if(name==='motion'){
  const d=dyn,i=Math.round(36*(1-d.brace)),bank=v=>clips73['phys'+v][0]+i
  n=unpackPose(data.buffer,bank(0),x,y,z,bank(d.lean<0?1:2),Math.tanh(Math.abs(d.lean)),
   bank(3),Math.tanh(d.bob),bank(4),clamp(.78*(d.trail-d.lean),-1,1))
 }else{
  const idx=clipFrame(name,action73||name==='doze'?elapsed73:clock%4)
  n=name==='wake'&&elapsed73<.24?unpackPose(data.buffer,idx,x,y,z,wakeFrom,1-E(elapsed73/.24)):unpackPose(data.buffer,idx,x,y,z)
 }
 render(data.buffer,n,curl?3:2)
}
