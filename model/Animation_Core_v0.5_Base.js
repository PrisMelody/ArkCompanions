/* Spine 3.8 model-specific review runtime. Use with user-supplied skeleton, atlas and texture only.
   Not an official Spine runtime; tested against the supplied model's constraints and timelines. */
(function(root){
function createSpineRuntime(buffer,atlasText){
'use strict';
const DEG=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t;
let model,atlas;
class Reader{constructor(buffer){this.v=new DataView(buffer);this.i=0;this.ss=[]}
 byte(){return this.v.getUint8(this.i++)} bool(){return !!this.byte()} int(){let x=this.v.getUint32(this.i,false);this.i+=4;return x} fl(){let x=this.v.getFloat32(this.i,false);this.i+=4;return x} vi(){let a,r=0,s=0;do{a=this.byte();r|=(a&127)<<s;s+=7;if(s>35)throw Error('损坏的变长整数')}while(a&128);return r>>>0} cnt(){let n=this.vi();if(n>100000)throw Error('数据计数异常 '+n);return n} str(){let n=this.vi();if(!n)return null;let s=new TextDecoder().decode(new Uint8Array(this.v.buffer,this.i,n-1));this.i+=n-1;return s} ref(){let i=this.vi();return i?this.ss[i-1]:null} floats(n){if(n>1e6)throw Error('数组异常');return Array.from({length:n},()=>this.fl())} shorts(){return Array.from({length:this.cnt()},()=>{let n=this.v.getUint16(this.i,false);this.i+=2;return n})}
 verts(n){if(!this.bool())return {weighted:false,v:this.floats(n*2),n};let list=[];for(let i=0;i<n;i++){let a=[];for(let j=0,k=this.cnt();j<k;j++)a.push({bone:this.vi(),x:this.fl(),y:this.fl(),w:this.fl()});list.push(a)}return {weighted:true,v:list,n}}
 curve(){let t=this.byte();return t===2?this.floats(4):t===1?'step':null}
}
function parseSkeleton(buffer){
 let r=new Reader(buffer),hash=r.str(),version=r.str();if(!version?.startsWith('3.8'))throw Error('本实验仅支持 Spine 3.8，检测到 '+version);
 let bounds=r.floats(4),non=r.bool();if(non){r.fl();r.str();r.str()}r.ss=Array.from({length:r.cnt()},()=>r.str());
 let bones=Array.from({length:r.cnt()},(_,i)=>{let name=r.str(),parent=i?r.vi():-1,[rot,x,y,sx,sy,shx,shy,len]=r.floats(8),mode=r.vi(),skin=r.bool();if(non)r.int();return {name,parent,rot,x,y,sx,sy,shx,shy,len,mode,skin}});
 let slots=Array.from({length:r.cnt()},()=>({name:r.str(),bone:r.vi(),color:r.int(),dark:r.int(),attach:r.ref(),blend:r.vi()}));
 let ik=Array.from({length:r.cnt()},()=>{let name=r.str(),order=r.vi(),skin=r.bool(),bones=Array.from({length:r.cnt()},()=>r.vi()),target=r.vi(),mix=r.fl(),softness=r.fl(),bend=r.byte()===255?-1:1;return {name,order,skin,bones,target,mix,softness,bend,compress:r.bool(),stretch:r.bool(),uniform:r.bool()}});
 let trans=Array.from({length:r.cnt()},()=>{let name=r.str(),order=r.vi(),skin=r.bool(),bones=Array.from({length:r.cnt()},()=>r.vi()),target=r.vi(),local=r.bool(),relative=r.bool(),vals=r.floats(10);return {name,order,skin,bones,target,vals}});
 let pathCount=r.cnt();if(pathCount)throw Error('实验版暂不支持路径约束');
 let records=[],skins=[];
 function skin(def){let nm=def?'default':r.ref();if(!def)for(let i=0;i<4;i++)Array.from({length:r.cnt()},()=>r.vi());let list=new Map;for(let i=0,n=r.cnt();i<n;i++){let si=r.vi(),a=new Map;list.set(si,a);for(let j=0,nj=r.cnt();j<nj;j++){let name=r.ref(),alt=r.ref()||name,type=r.byte(),o={name,alt,type,si};if(type===0){o.path=r.ref()||alt;[o.rot,o.x,o.y,o.sx,o.sy,o.w,o.h]=r.floats(7);o.color=r.int()}else if(type===2){o.path=r.ref()||alt;o.color=r.int();let n=r.cnt();o.uv=r.floats(n*2);o.tri=r.shorts();o.vert=r.verts(n);o.hull=r.vi();if(non){r.shorts();r.floats(2)}}else if(type===1){o.vert=r.verts(r.cnt());if(non)r.int()}else if(type===3){o.path=r.ref()||alt;o.color=r.int();o.skin=r.ref();o.source=r.ref();o.inherit=r.bool();if(non)r.floats(2)}else if(type===4){r.bool();r.bool();let n=r.cnt();o.vert=r.verts(n);r.floats(Math.floor(n/3));if(non)r.int()}else if(type===5){r.floats(3);if(non)r.int()}else if(type===6){r.vi();o.vert=r.verts(r.cnt());if(non)r.int()}else throw Error('未知附件类型 '+type);a.set(name,o);records.push(o)}}return {name:nm,slots:list}}
 skins.push(skin(true));for(let i=0,n=r.cnt();i<n;i++)skins.push(skin(false));
 let events=Array.from({length:r.cnt()},()=>{let name=r.ref();r.vi();r.fl();r.str();let audio=r.str();if(audio)r.floats(2);return {name,audio}});
 function track(n,read,curve=true){let a=[];for(let i=0;i<n;i++){let t=r.fl(),v=read(),c=curve&&i<n-1?r.curve():null;a.push({t,v,c})}return a}
 let anims=[];for(let a=0,na=r.cnt();a<na;a++){let name=r.str(),out={name,slot:[],bone:[],ik:[],deform:[],draw:[],duration:0};function add(list,x){list.push(x);if(x.keys.length)out.duration=Math.max(out.duration,x.keys.at(-1).t)}
 for(let i=0,n=r.cnt();i<n;i++){let id=r.vi();for(let j=0,m=r.cnt();j<m;j++){let type=r.byte(),k=r.cnt();add(out.slot,{id,type,keys:track(k,()=>type===0?r.ref():type===1?r.int():[r.int(),r.int()],type!==0)})}}
 for(let i=0,n=r.cnt();i<n;i++){let id=r.vi();for(let j=0,m=r.cnt();j<m;j++){let type=r.byte(),k=r.cnt();add(out.bone,{id,type,keys:track(k,()=>r.floats(type===0?1:2))})}}
 for(let i=0,n=r.cnt();i<n;i++){let id=r.vi(),k=r.cnt();add(out.ik,{id,keys:track(k,()=>[r.fl(),r.fl(),r.byte()===255?-1:1,r.bool(),r.bool()])})}
 for(let i=0,n=r.cnt();i<n;i++){r.vi();track(r.cnt(),()=>r.floats(4))}
 for(let i=0,n=r.cnt();i<n;i++){r.vi();for(let j=0,m=r.cnt();j<m;j++){let type=r.byte();track(r.cnt(),()=>r.floats(type===2?2:1))}}
 for(let i=0,n=r.cnt();i<n;i++){let skin=r.vi();for(let j=0,m=r.cnt();j<m;j++){let id=r.vi();for(let k=0,l=r.cnt();k<l;k++){let name=r.ref();add(out.deform,{id,skin,name,keys:track(r.cnt(),()=>{let n=r.vi();return n?{start:r.vi(),values:r.floats(n)}:{start:0,values:[]}})})}}}
 for(let i=0,n=r.cnt();i<n;i++){let t=r.fl(),offsets=Array.from({length:r.cnt()},()=>[r.vi(),r.vi()|0]);out.draw.push({t,offsets});out.duration=Math.max(out.duration,t)}
 for(let i=0,n=r.cnt();i<n;i++){let t=r.fl(),idx=r.vi();r.vi();r.fl();if(r.bool())r.str();if(events[idx]?.audio)r.floats(2);out.duration=Math.max(out.duration,t)}
 anims.push(out)}
 return {hash,version,bounds,bones,slots,ik,trans,skins,records,anims,complete:r.i===r.v.byteLength}
}
function parseAtlas(t){let lines=t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),file=lines.shift(),data={},reg=new Map,cur=data;for(let l of lines){let p=l.indexOf(':');if(p<0){cur={name:l};reg.set(l,cur)}else{let k=l.slice(0,p).trim(),v=l.slice(p+1).trim();cur[k]=v}}if(!data.size)throw Error('Atlas 未声明尺寸');let [w,h]=data.size.split(',').map(Number);for(let a of reg.values()){let xy=a.xy||a.bounds?.split(',').slice(0,2).join(','),size=a.size||a.bounds?.split(',').slice(2).join(',');if(!xy||!size)continue;[a.x,a.y]=xy.split(',').map(Number);[a.w,a.h]=size.split(',').map(Number);[a.ow,a.oh]=(a.orig||size).split(',').map(Number);[a.ox,a.oy]=(a.offset||'0,0').split(',').map(Number);a.rot=a.rotate==='true'||a.rotate==='90'}return {file,w,h,regions:reg}}
function easeCurve(t,c){if(c==='step')return 0;if(!Array.isArray(c))return t;let [x1,y1,x2,y2]=c,lo=0,hi=1,u=t;for(let i=0;i<11;i++){u=(lo+hi)/2;let a=1-u,x=3*a*a*u*x1+3*a*u*u*x2+u*u*u;if(x<t)lo=u;else hi=u}let a=1-u;return 3*a*a*u*y1+3*a*u*u*y2+u*u*u}
function bracket(keys,t){if(!keys.length||t<keys[0].t)return null;let i=keys.length-1;while(i>0&&keys[i].t>t)i--;let a=keys[i],b=keys[i+1];return [a,b,b?easeCurve(clamp((t-a.t)/(b.t-a.t),0,1),a.c):0]}
function sampleRotation(keys,t){let k=bracket(keys,t);if(!k)return undefined;let [a,b,q]=k;return [b?a.v[0]+normAng(b.v[0]-a.v[0])*q:a.v[0]]}
function sample(keys,t,interpolate=true){let k=bracket(keys,t);if(!k)return undefined;let [a,b,q]=k;if(!interpolate||!b)return a.v;return a.v.map((v,i)=>typeof v==='number'&&typeof b.v[i]==='number'?lerp(v,b.v[i],q):v)}
function world(bones){let m=[];for(let b of bones){let a=Math.cos((b.rot+b.shx)*DEG)*b.sx,c=Math.sin((b.rot+b.shx)*DEG)*b.sx,bb=Math.cos((b.rot+90+b.shy)*DEG)*b.sy,d=Math.sin((b.rot+90+b.shy)*DEG)*b.sy;let p=m[b.parent];m.push(p?{a:p.a*a+p.b*c,b:p.a*bb+p.b*d,c:p.c*a+p.d*c,d:p.c*bb+p.d*d,x:p.a*b.x+p.b*b.y+p.x,y:p.c*b.x+p.d*b.y+p.y}:{a,b:bb,c,d,x:b.x,y:b.y})}return m}
function invPt(p,x,y){if(!p)return [x,y];let det=p.a*p.d-p.b*p.c,dx=x-p.x,dy=y-p.y;return [(dx*p.d-dy*p.b)/det,(dy*p.a-dx*p.c)/det]}
const transform=(m,x,y)=>[m.a*x+m.b*y+m.x,m.c*x+m.d*y+m.y];
function normAng(a){return ((a+180)%360+360)%360-180}
function solveIk(bones,iks,m){for(let c of [...iks].sort((a,b)=>a.order-b.order)){if(c.mix===0)continue;let target=m[c.target];if(!target||!c.bones.length)continue;let first=c.bones[0],b=bones[first],p=m[b.parent],T=invPt(p,target.x,target.y);if(c.bones.length===1){let angle=Math.atan2(T[1]-b.y,T[0]-b.x)/DEG-b.shx;b.rot+=normAng(angle-b.rot)*c.mix;m=world(bones)}else if(c.bones.length===2){let j=c.bones[1],child=bones[j];let dx=T[0]-b.x,dy=T[1]-b.y,L1=Math.hypot(child.x*b.sx,child.y*b.sy),L2=Math.abs(child.len*child.sx);if(L1<.0001||L2<.0001)continue;let dist=Math.hypot(dx,dy),ca=clamp((dist*dist-L1*L1-L2*L2)/(2*L1*L2),-1,1),bend=Math.acos(ca)*c.bend,ang=Math.atan2(dy,dx)-Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend)),offs=Math.atan2(child.y,child.x);let r1=(ang-offs)/DEG,r2=(bend+offs)/DEG;b.rot+=normAng(r1-b.rot)*c.mix;child.rot+=normAng(r2-child.rot)*c.mix;m=world(bones)}}return m}
function makePose(anim,t){
 let bones=model.bones.map(x=>({...x})),slots=model.slots.map(x=>({...x})),iks=model.ik.map(x=>({...x})),deforms=new Map,order=slots.map((_,i)=>i);
 for(let q of anim?.bone||[]){let v=q.type===0?sampleRotation(q.keys,t):sample(q.keys,t);if(!v)continue;let b=bones[q.id],s=model.bones[q.id];if(q.type===0)b.rot=s.rot+v[0];else if(q.type===1){b.x=s.x+v[0];b.y=s.y+v[1]}else if(q.type===2){b.sx=s.sx*v[0];b.sy=s.sy*v[1]}else if(q.type===3){b.shx=s.shx+v[0];b.shy=s.shy+v[1]}}
 for(let q of anim?.slot||[]){let v=sample(q.keys,t,false);if(v===undefined)continue;if(q.type===0)slots[q.id].attach=v;else if(q.type===1)slots[q.id].color=v}
 for(let q of anim?.ik||[]){let v=sample(q.keys,t);if(v){iks[q.id].mix=v[0];iks[q.id].bend=v[2]}}
 for(let q of anim?.deform||[]){let v=bracket(q.keys,t);if(!v)continue;let [a,b,f]=v,att=model.skins[q.skin]?.slots.get(q.id)?.get(q.name);if(!att?.vert)continue;let n=att.vert.weighted?att.vert.v.reduce((s,r)=>s+r.length*2,0):att.vert.n*2;
 let out=new Float32Array(n);for(let i=0;i<n;i++){let av=a.v.values[i-a.v.start]||0,bv=b?(b.v.values[i-b.v.start]||0):av;out[i]=lerp(av,bv,f)}deforms.set(q.id+':'+q.name,out)}
 let d=(anim?.draw||[]).filter(q=>q.t<=t).at(-1);if(d?.offsets.length){let n=slots.length,draw=Array(n).fill(-1),unchanged=[],o=0;for(let [s,off] of d.offsets){while(o<s)unchanged.push(o++);draw[o+off]=o++}while(o<n)unchanged.push(o++);for(let k=n-1;k>=0;k--)if(draw[k]<0)draw[k]=unchanged.pop();if(new Set(draw).size===n&&draw.every(i=>i>=0&&i<n))order=draw}
 let m=world(bones);m=solveIk(bones,iks,m);return {bones,slots,m,deforms,order}
}
function uvAt(r,u,v){return r.rot?[(r.x+v*r.h)/atlas.w,(r.y+(1-u)*r.w)/atlas.h]:[(r.x+u*r.w)/atlas.w,(r.y+v*r.h)/atlas.h]}
function meshUV(r,u,v){let qx=(u*r.ow-r.ox)/r.w,qy=(v*r.oh-(r.oh-r.oy-r.h))/r.h;return uvAt(r,qx,qy)}
function rgba(c){return [(c>>>24)/255,((c>>>16)&255)/255,((c>>>8)&255)/255,(c&255)/255]}
function drawables(p){let out=[];for(let si of p.order){let s=p.slots[si];if(!s.attach)continue;let a=model.skins[0].slots.get(si)?.get(s.attach);if(!a||![0,2].includes(a.type))continue;let r=atlas.regions.get(a.path);if(!r)continue;let pos=[],uv=[],tri;let bone=p.m[s.bone];if(a.type===0){let sx=a.w/r.ow*a.sx,sy=a.h/r.oh*a.sy,x0=-a.w*a.sx/2+r.ox*sx,y0=-a.h*a.sy/2+r.oy*sy,x1=x0+r.w*sx,y1=y0+r.h*sy,cs=Math.cos(a.rot*DEG),sn=Math.sin(a.rot*DEG);for(let [x,y,u,v] of [[x0,y0,0,1],[x0,y1,0,0],[x1,y1,1,0],[x1,y0,1,1]]){pos.push(transform(bone,x*cs-y*sn+a.x,x*sn+y*cs+a.y));uv.push(uvAt(r,u,v))}tri=[0,1,2,2,3,0]}else{let v=a.vert,df=p.deforms.get(si+':'+a.name),di=0;if(v.weighted){for(let terms of v.v){let x=0,y=0;for(let q of terms){let pt=transform(p.m[q.bone],q.x+(df?.[di++]||0),q.y+(df?.[di++]||0));x+=pt[0]*q.w;y+=pt[1]*q.w}pos.push([x,y])}}else{for(let i=0;i<v.n;i++)pos.push(transform(bone,v.v[i*2]+(df?.[i*2]||0),v.v[i*2+1]+(df?.[i*2+1]||0)))}for(let i=0;i<v.n;i++)uv.push(meshUV(r,a.uv[i*2],a.uv[i*2+1]));tri=a.tri}
 let c=rgba(s.color),ac=rgba(a.color);out.push({si,name:s.name,bone:s.bone,pos,uv,tri,color:c.map((v,i)=>v*ac[i]),blend:s.blend})}return out}
function bbox(list){let ps=list.flatMap(x=>x.pos);return ps.length?{x0:Math.min(...ps.map(p=>p[0])),x1:Math.max(...ps.map(p=>p[0])),y0:Math.min(...ps.map(p=>p[1])),y1:Math.max(...ps.map(p=>p[1]))}:null}
function center(b){return [(b.x0+b.x1)/2,(b.y0+b.y1)/2]}

function _s(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function _anim(n){return model.anims.find(a=>a.name===n)}
const _facen=/^(F_Head|F_Face|F_Mouth|F_Eyebrow_2|F_[LR]_Eye(?:brow|lash|shadow|_[ABC])?|F_Front_Hair_[ABC])$/;
function faceFrom(p,n,t){
  let e=makePose(_anim(n),t);
  for(let i=0;i<p.bones.length;i++){let b=p.bones[i];if(/^(F_Face|F_[LR]_Eye|F_Mouth)$/.test(b.name)){for(let key of ['rot','x','y','sx','sy','shx','shy'])b[key]=e.bones[i][key];}}
  for(let i=0;i<p.slots.length;i++){if(_facen.test(p.slots[i].name)){p.slots[i].attach=e.slots[i].attach;p.slots[i].color=e.slots[i].color;}}
  for(let [k,v] of e.deforms){let i=+k.split(':')[0];if(_facen.test(p.slots[i]?.name||''))p.deforms.set(k,v);}
  return p;
}
function liftPose(t){
 // t is local time from the press. Use only the original attachments and bone/deform data.
 let open=_s((t-.06)/.25),extend=_s((t-2.02)/.30),lift=open*(1-extend);
 let q=Math.max(0,t-.08),spring=Math.sin(12*q)*Math.exp(-2.4*q);
 let kick=Math.sin(9*Math.max(0,t-.42))*Math.exp(-1.85*Math.max(0,t-.42))*_s((t-.42)/.1);
 let settle=Math.sin(10*Math.max(0,t-1.07))*Math.exp(-2.0*Math.max(0,t-1.07))*_s((t-1.07)/.1);
 let secondary=spring+.65*kick-.5*settle;
 let p=makePose(_anim('Default'),0);
 // Original Interact has blink at ~0.033 s and surprise mouth attachment at 0.10..0.70.
 let ft=t<.45?lerp(0,.28,_s(t/.45)):t<1.35?lerp(.28,.61,_s((t-.45)/.9)):t<1.72?lerp(.61,.83,_s((t-1.35)/.37)):.83;
 let landT=t-2.35;
 if(landT>=0&&landT<.13){ft=landT<.06?lerp(0,.035,_s(landT/.06)):lerp(.035,.1,_s((landT-.06)/.07))}
 if(t>=2.56){ft=lerp(.83,1.26666665,_s((t-2.56)/.22))}
 faceFrom(p,'Interact',clamp(ft,0,1.26666665));
 let by=(name,d)=>{let b=p.bones.find(b=>b.name===name);if(b)b.rot+=d};
 // Relaxed asymmetric free limbs; toes point more downward than the planted pose.
 for(let [n,d] of [
 ['F_L_Leg',lift*(14+8*secondary)],['F_L_Calf',lift*(-33-10*secondary)],['F_L_Foot',lift*(2-5*secondary)],
 ['F_R_Leg',lift*(-9+7*secondary)],['F_R_Calf',lift*(-8+8*secondary)],['F_R_Foot',lift*(-8-4*secondary)],
 ['F_Waist',lift*(-3+3.1*secondary)],['F_Chest',lift*(2+2.6*secondary)],['F_Head',lift*(-5-4.2*secondary)],
 ['F_L_Arm',lift*(-3+2*secondary)],['F_L_Forearm',lift*(6-3*secondary)],['F_R_Arm',lift*(-5+3*secondary)],['F_R_Forearm',lift*(5-2*secondary)],
 ['F_L_Hair',lift*(2+7*secondary)],['F_L_Hair_2',lift*(4*secondary)],['F_L_Hair_3',lift*(6*secondary)],
 ['F_R_Hair',lift*(-3+6*secondary)],['F_R_Hair_2',lift*(-2+6*secondary)],['F_R_Hair_3',lift*(4*secondary)],
 ['F_L_Ear',lift*(-4-3*secondary)],['F_R_Ear',lift*(5+3*secondary)],
 ['F_L_Ear_2',lift*(3*secondary)],['F_R_Ear_2',lift*(-4*secondary)],
 ['F_Bag',lift*(-2-3*secondary)],['F_Bag_String',lift*(8*secondary)],['F_Coat_Back',lift*(5+6*secondary)],
 ['F_R_Coat',lift*(-2+4*secondary)],['F_L_Coat',lift*(4+3*secondary)],
 ['F_Tail',lift*(-6-8*secondary)],['F_Tail_2',lift*(-4-6*secondary)],['F_Tail_3',lift*(5*secondary)]
 ])by(n,d);
 // Land with a planted-foot compression; re-enable ground IK only after the free limbs extend.
 if(landT>=0&&landT<.27){
   let compression=11*Math.sin(Math.PI*clamp(landT/.27,0,1));
   let hip=p.bones.find(b=>b.name==='F_Hip');hip.x-=compression;
   for(let name of ['F_L_foot','F_R_foot'])p.bones.find(b=>b.name===name).x+=compression;
   p.m=solveIk(p.bones,model.ik.map(q=>({...q})),world(p.bones));
 }else p.m=world(p.bones);
 return p;
}
function blendSide(p,q,w) {
 let z={bones:p.bones.map((b,i)=>{let r=q.bones[i],out={...b};out.rot=b.rot+normAng(r.rot-b.rot)*w;for(let k of ['x','y','sx','sy','shx','shy'])out[k]=lerp(b[k],r[k],w);return out}),slots:(w<.5?p.slots:q.slots).map(s=>({...s})),order:(w<.5?p.order:q.order).slice(),deforms:new Map};
 const keys=new Set([...p.deforms.keys(),...q.deforms.keys()]);
 for(let k of keys){let a=p.deforms.get(k),b=q.deforms.get(k);if(!a||!b||a.length!==b.length){let v=w<.5?a:b;if(v)z.deforms.set(k,v);continue}let v=new Float32Array(a.length);for(let i=0;i<v.length;i++)v[i]=lerp(a[i],b[i],w);z.deforms.set(k,v)}
 z.m=solveIk(z.bones,model.ik.map(x=>({...x})),world(z.bones));
 return z;
}
model=parseSkeleton(buffer);if(!model.complete)throw Error('Skeleton parsing incomplete');
atlas=parseAtlas(atlasText);
function sampleAnimation(name,t=0){let a=_anim(name);if(!a)throw Error('Unknown animation '+name);return makePose(a,clamp(t,0,a.duration));}
function pickupMotion(t){
 const u=Math.max(0,t),ease=_s;
 let up=u<.08?0:u<.42?110*ease((u-.08)/.34):u<1.99?110:u<2.35?110*(1-Math.pow((u-1.99)/.36,2)):0;
 let x=54*ease((u-.25)/.45)-30*ease((u-1.05)/.30);
 let swing=u<.05?0:6.5*Math.sin((u-.05)*11)*Math.exp(-2.1*(u-.05))+6*Math.sin(Math.max(0,u-.36)*8)*Math.exp(-1.5*Math.max(0,u-.36))*ease((u-.36)/.1)-4.8*Math.sin(Math.max(0,u-1.10)*10)*Math.exp(-2*Math.max(0,u-1.10))*ease((u-1.10)/.1);
 swing=(swing-10.5*ease((u-.08)/.31))*(1-ease((u-2.0)/.35));return {up,x,swing};
}
return {model,atlas,sampleAnimation,drawables,bbox,blendSide,pickupPose:liftPose,pickupMotion,faceFrom,world,solveIk,clamp,lerp,normAng};
}
if(typeof module!=='undefined')module.exports={createSpineRuntime};else root.createSpineRuntime=createSpineRuntime;
})(typeof window!=='undefined'?window:this);
