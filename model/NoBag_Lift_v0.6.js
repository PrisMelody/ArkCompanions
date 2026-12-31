/*
 * v0.6 experimental lift - editing user-supplied Spine attachments and local bone transforms only.
 * Original closed-terminal grip comes from Move; extra face layers are existing disabled attachments.
 */
(function(root){
function createNoBagLift(runtime){
 const rt=runtime,{world,solveIk,clamp,lerp,normAng}=rt,DEG=Math.PI/180;
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},mixAngle=(a,b,w)=>a+normAng(b-a)*w;
 const base=()=>rt.sampleAnimation('Default',0),move=()=>rt.sampleAnimation('Move',0);
 const boneIndex=new Map(rt.model.bones.map((b,i)=>[b.name,i]));
 const slotIndex=new Map(rt.model.slots.map((s,i)=>[s.name,i]));
 const bagSlots=['F_Bag_A','F_Bag_B','F_Bag_C','F_Bag_D'];
 const bagSet=new Set(bagSlots);
 function noBag(p){for(let n of bagSlots){let s=p.slots[slotIndex.get(n)];if(s)s.attach=null;}return p;}
 function draw(p){let d=rt.drawables(noBag(p));if(p.slots[slotIndex.get('F_R_Eyelash')].attach==='F_Eyelash'&&!p.slots[slotIndex.get('F_L_Eyelash')].attach)d=d.filter(m=>!/^F_[LR]_Eye_[ABC]$/.test(m.name));return d;}
 const slot=(p,n)=>p.slots[slotIndex.get(n)],bone=(p,n)=>p.bones[boneIndex.get(n)];
 function setSlot(p,n,attachment,alpha=1){let s=slot(p,n);if(!s)return;s.attach=attachment;let rgb=rt.model.slots[slotIndex.get(n)].color>>>0;s.color=((rgb&0xffffff00)|Math.round(clamp(alpha,0,1)*255))>>>0;}
 const armBones=['F_L_Arm','F_L_Forearm','F_L_Hand','F_L_Diary','F_R_Arm','F_R_Forearm','F_R_Hand','F_R_Diary','F_R_Pen'];
 const armSlots=['F_L_Arm','F_L_Forearm','F_L_Hand','F_R_Arm','F_R_Forearm','F_R_Hand','F_Diary_1','F_Diary_2','F_R_Pen'];
 function terminalGrip(p,amount,pressure=0.7){
  amount=clamp(amount,0,1);let src=move();
  for(let n of armBones){let a=bone(p,n),b=bone(src,n);if(!a||!b)continue;a.rot=mixAngle(a.rot,b.rot,amount);for(let k of ['x','y','sx','sy','shx','shy'])a[k]=lerp(a[k],b[k],amount);}
  if(amount>=.5){for(let n of armSlots){let a=slot(p,n),b=slot(src,n);a.attach=b.attach;a.color=b.color;for(let [k,v] of src.deforms){if(k.startsWith(slotIndex.get(n)+':'))p.deforms.set(k,v)}}p.order=src.order.slice();}
  // Slightly tuck both elbows while preserving their forearm orientations. Right hand + terminal are in the same hierarchy.
  let q=amount*pressure;
  bone(p,'F_L_Arm').rot-=5.5*q;bone(p,'F_L_Forearm').rot+=5.5*q;
  bone(p,'F_R_Arm').rot+=5.5*q;bone(p,'F_R_Forearm').rot-=5.5*q;
  p.m=world(p.bones);return p;
 }
 function face(p,time,held=0,variant='uneasy'){
  // Source Interact includes eye / eyelid / brow and mouth changes; use as the base.
  rt.faceFrom(p,'Interact',clamp(time,0,1.26666665));
  if(held>0){
   const amp=ease(held);
   if(variant==='uneasy'||variant==='flustered'){
    setSlot(p,'F_Face_1','F_Face_1',variant==='flustered'?amp:amp*.78);
    setSlot(p,'F_Eyebrow_2','F_Eyebrow_2',amp);
    // Replace rather than duplicate the two ordinary brow attachments at full intensity.
    for(let n of ['F_L_Eyebrow','F_R_Eyebrow']){let s=slot(p,n);s.color=((s.color&0xffffff00)|Math.round(255*(1-amp)))>>>0;}
    if(amp>.48)setSlot(p,'F_Mouth',variant==='flustered'?'F_Mouth_4':'F_Mouth_2',1);
   }
  }else{setSlot(p,'F_Face_1',null);setSlot(p,'F_Eyebrow_2',null);}
  return p;
 }
 // Desired world direction. A near-vertical pair of thigh/calf angles gives gravity-aligned,
 // relaxed legs instead of the previous step-like bend. All source leg transforms are retained.
 function aim(p,n,target,w){
  let id=boneIndex.get(n),b=p.bones[id],m=p.m[id],cur=Math.atan2(m.c,m.a)/DEG;
  b.rot+=normAng(target-cur)*clamp(w,0,1);p.m=world(p.bones);
 }
 function freeLegs(p,amount,sway=0,ambient={}){
  p.m=world(p.bones);
  aim(p,'F_L_Leg',-83+2.6*sway+(ambient.lThigh||0),amount);aim(p,'F_L_Calf',-96+3.0*sway+(ambient.lCalf||0),amount);aim(p,'F_L_Foot',-79+2.6*sway+(ambient.lFoot||0),amount);
  aim(p,'F_R_Leg',-99-2.4*sway+(ambient.rThigh||0),amount);aim(p,'F_R_Calf',-88-2.7*sway+(ambient.rCalf||0),amount);aim(p,'F_R_Foot',-84-2.2*sway+(ambient.rFoot||0),amount);
  return p;
 }
 function pose(t,variant='uneasy',pressure=.7){
  t=Math.max(0,t);const p=base();
  const lift=ease((t-.06)/.29)*(1-ease((t-2.43)/.33));
  const grip=ease((t-.025)/.19)*(1-ease((t-2.85)/.28));
  const sway=Math.sin(Math.max(0,t-.16)*8.0)*Math.exp(-1.5*Math.max(0,t-.16))*.85+Math.sin(Math.max(0,t-.97)*7)*Math.exp(-2*Math.max(0,t-.97))*.6*ease((t-.97)/.12);
  const ex=ease((t-.16)/.27)*(1-ease((t-2.63)/.30));
  let faceT=t<.40?lerp(0,.27,ease(t/.40)):t<1.6?lerp(.27,.57,ease((t-.40)/1.2)):.57;
  if(t>=2.5)faceT=lerp(.57,1.26666665,ease((t-2.5)/.5));
  if(t>=2.76&&t<2.9){let v=(t-2.76)/.14;faceT=v<.42?lerp(0,.035,ease(v/.42)):lerp(.035,.10,ease((v-.42)/.58));}
  face(p,faceT,ex,variant);
  terminalGrip(p,grip,pressure);
  const off=(n,a)=>{let b=bone(p,n);if(b)b.rot+=a};
  // Keep the torso soft, not crouched. Head, ears, hair and tail carry only small lagging motion.
  for(let [n,d] of [
    ['F_Waist',lift*(-.5+1.0*sway)],['F_Chest',lift*(.5+.8*sway)],['F_Head',lift*(-2.8-2.0*sway)],
    ['F_L_Hair',lift*(-.8+3.0*sway)],['F_L_Hair_2',lift*(2.0*sway)],['F_L_Hair_3',lift*(2.0*sway)],
    ['F_R_Hair',lift*(.3-2.7*sway)],['F_R_Hair_2',lift*(2.0*sway)],['F_R_Hair_3',lift*(-2.0*sway)],
    ['F_L_Ear',lift*(-2.8-1.3*sway)],['F_R_Ear',lift*(3.2+1.3*sway)],['F_L_Ear_2',lift*(1.0*sway)],['F_R_Ear_2',lift*(-1.2*sway)],
    ['F_Coat_Back',lift*(1.5+2.5*sway)],['F_R_Coat',lift*(1.0+1.8*sway)],['F_L_Coat',lift*(-.8-1.6*sway)],
    ['F_Tail',lift*(-7+4.5*sway)],['F_Tail_2',lift*(-3+3*sway)],['F_Tail_3',lift*(1.7*sway)]
  ])off(n,d);
  freeLegs(p,lift,sway);
  // Brief landing compression with both foot targets fixed; revert the free legs to ground IK.
  if(t>=2.76&&t<3.04){let compression=9*Math.sin(Math.PI*clamp((t-2.76)/.28,0,1));bone(p,'F_Hip').x-=compression;for(let n of ['F_L_foot','F_R_foot'])bone(p,n).x+=compression;p.m=solveIk(p.bones,rt.model.ik.map(q=>({...q})),world(p.bones));}
  return noBag(p);
 }
 function motion(t){
  const u=Math.max(0,t);
  let up=u<.08?0:u<.42?112*ease((u-.08)/.34):u<2.36?112:u<2.76?112*(1-Math.pow((u-2.36)/.4,2)):0;
  let x=42*ease((u-.24)/.48)-18*ease((u-1.10)/.34);
  let a=-2.8*ease((u-.08)/.31)+3.8*Math.sin(Math.max(0,u-.10)*9)*Math.exp(-2.2*Math.max(0,u-.10))*ease((u-.10)/.1)+2.2*Math.sin(Math.max(0,u-.60)*8.5)*Math.exp(-2*Math.max(0,u-.60))*ease((u-.60)/.12)-2.0*Math.sin(Math.max(0,u-1.1)*8)*Math.exp(-2.1*Math.max(0,u-1.1))*ease((u-1.1)/.12);
  a*=1-ease((u-2.37)/.39);return {up,x,swing:a};
 }
 return {noBag,draw,pose,motion,terminalGrip,face,freeLegs,bagSlots};
}
if(typeof module!=='undefined')module.exports={createNoBagLift};else root.createNoBagLift=createNoBagLift;
})(typeof window!=='undefined'?window:this);
