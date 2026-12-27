function player(d,rect){
 const skin=d.skins[0].attachments,ids=Object.fromEntries(d.bones.map((b,i)=>[b.name,i])),cache={};
 for(let sl of d.slots)for(let [n,r] of Object.entries(skin[sl.name])){
 let [x,y,w,h]=rect[n],verts=[],p=0;
 for(let i=0;i<r.uvs.length;i+=2){let count=r.vertices[p++],W=[];while(count--){W.push(r.vertices.slice(p,p+4));p+=4}
 verts.push({uv:[(x+w*r.uvs[i])/2048,(y+h*r.uvs[i+1])/2048],W})}
 cache[n]={verts,tri:r.triangles}}
 // Clip in attachment space. Barycentric intersections retain the original skin weights.
 function trim(n, distance){
   let src=cache[n],verts=src.verts.slice(),tri=[], [x,y]=rect[n];
   const test=i=>distance(2048*verts[i].uv[0]-x,2048*verts[i].uv[1]-y);
   for(let i=0;i<src.tri.length;i+=3){
    const p=src.tri.slice(i,i+3),out=[];
    for(let j=0;j<3;j++){
      let a=p[j],b=p[(j+1)%3],l=test(a),r=test(b);
      if(l>=0)out.push(a);
      if((l<0)!=(r<0)){
       let t=l/(l-r),W=[];
       for(let [v,k] of [[verts[a],1-t],[verts[b],t]])for(let [id,u,vv,w] of v.W)W.push([id,u,vv,w*k]);
       out.push(verts.length);verts.push({W,uv:verts[a].uv.map((q,h)=>q*(1-t)+verts[b].uv[h]*t)})
      }
    }
    for(let j=2;j<out.length;j++)tri.push(out[0],out[j-1],out[j])
   }
   cache[n]={verts,tri};
 }
 trim('rearL',(x,y)=>380+.63*x-y);
 trim('seatBody',(x,y)=>x-262+.42*y+Math.max(0,y-139)*2.3);
 trim('chest',(x,y)=>x-198);
 trim('coatL',(x,y)=>x-175+.24*y+Math.max(0,y-70)*1.15);
 trim('head',(x,y)=>438+.39*x-y);
 // Anchor the top edge behind the cheek curl, fading to the unmodified hair below.
 const strand=cache.bridge={verts:cache.seatLockR.verts.slice(0,10),tri:[]};
 for(let i=0;i<10;i++){
   let v=strand.verts[i],j=strand.verts.length;
   strand.verts.push({uv:v.uv,W:v.W.map(([b,x,y,w])=>[b,x-1,y+14,w])});
   if(i)strand.tri.push(j-1,j,i-1,j,i,i-1)
 }
 // Resolve trim coordinates before normalizing the extended motion page.
 for(const uv of new Set(Object.values(cache).flatMap(a=>a.verts.map(v=>v.uv))))uv[1]*=2048/3280;
 const blink=cache.eyes_closed,[ex,ey]=rect.eyes_closed;
 for(let f=1;f<=5;f++){
   cache['joy'+f]={tri:blink.tri,verts:blink.verts.map(v=>({W:v.W,uv:[v.uv[0]+(4+350*(f-1)-ex)/2048,v.uv[1]+(2053-ey)/3280]}))}
 }

 const fast=typeof skinPart==='function'
 if(fast)for(let a of Object.values(cache)){
   const w=[a.verts.length,a.tri.length]
   for(let v of a.verts){w.push(v.uv[0],v.uv[1],v.W.length);for(let r of v.W)w.push(...r)}
   for(let i of a.tri)w.push(i)
   a.buf=Float64Array.from(w).buffer
 }
 const order=d.slots.slice();order.splice(1,0,{name:"bridge",attachment:"bridge"});
 function sample(arr,t){if(!arr)return 0;let i=0;while(i+1<arr.length&&arr[i+1].time<=t)i++;let a=arr[i],b=arr[i+1];return b?a.value+(b.value-a.value)*(t-a.time)/(b.time-a.time):a.value}
 function pose(t,mode='write',fx=null){let idle=d.animations[mode],mat=[],T=t,ear=-1;
 for(let b of d.bones){let track=idle.bones?.[b.name],get=k=>{
   const v=sample(track?.[k],T);
   return fx?v+(sample(fx.up.bones[b.name]?.[k],T)-v)*fx.lift+(fx.offsets[b.name]?.[k]||0):v
 },rot=get('rotate')+((ear>=0&&ear<.48)?sample(d.animations.ear_flick.bones[b.name]?.rotate,ear):0),a=rot*Math.PI/180,x=(b.x||0)+get('translatex'),y=(b.y||0)+get('translatey'),m=mat[ids[b.parent]]||[1,0,0,0],c=Math.cos(a),s=Math.sin(a);
 mat.push([c*m[0]-s*m[1],s*m[0]+c*m[1],m[0]*x-m[1]*y+m[2],m[1]*x+m[0]*y+m[3]])}
 let parts=[],eye, pos=[],vertices=[],triangles=[],bySlot={};
 for(let sl of order){let n=sl.name==='bridge'&&(!fx)?null:sl.attachment;for(let k of idle.slots?.[sl.name]?.attachment||[])if(k.time<=T+.000001)n=k.name;if(fx){
  if(sl.name==='eyes'&&fx.eye)n=fx.eye;
  if(fx.lift>.71||fx.joy>.36){if(sl.name==='face')n='seatFace';if(sl.name==='smile')n='smile'}
 }if(fx?.peek&&n==='lockR')n='seatLockR';if(fx?.peek&&n==='lockL')n='seatLockL';if(!n)continue;if(sl.name==='eyes')eye=n;let a=cache[fx?.frame&&sl.name==='eyes'?fx.frame:n],off=pos.length;if(fast){parts.push([sl.name,a.buf]);continue}bySlot[sl.name]=off;for(let v of a.verts){let X=0,Y=0;for(let [i,x,y,w] of v.W){let [c,s,u,z]=mat[i];X+=(c*x-s*y+u)*w;Y+=(s*x+c*y+z)*w}if(fx&&(sl.name==='whiteBrows'||sl.name==='smile')){
  let [co,si,u,z]=mat[ids.head],local=(X-u)*co+(Y-z)*si-7;
  const dy=sl.name==='whiteBrows'?fx.tiltAmt*(local<0?18+(local+105)*.13:-3):fx.joy*Math.min(6,local*local*.012);
  X-=si*dy;Y+=co*dy
 }pos.push([X,-Y]);vertices.push(v)}
 for(let k of a.tri)triangles.push(k+off)}
 let [a,b,x,y]=mat[ids.head],dx=10-(3),dy=879-(834);return {fast,parts,fx,hi:ids.head,mat:fast?Float64Array.from(mat.flat()).buffer:null,gaze:fx?.lift,pos,vertices,triangles,eye,bySlot,eyePoint:[x+a*dx-b*dy,-(y+b*dx+a*dy)]}}
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 pose.seated=function(t,reading=true,focus=null,react='',age=0){
  const pulse=(a,b,c,e)=>smooth((age-a)/(b-a))*(1-smooth((age-c)/(e-c)));
  const tilt=react==='tilt', grin=react==='grin', active=tilt||grin;
  const base=focus??(1-smooth((t-1.08)/.51)), lift=base+(1-base)*(active?pulse(0,.31,1.27,1.75):0);
  const tiltAmt=tilt?pulse(.12,.56,.94,1.49):0, joy=grin?pulse(.22,.54,1.02,1.46):0;
  const roll=8.2*tiltAmt-3.3*joy, lag=active?(tilt?8.2:-3.3)*pulse(tilt ? .22 : .32,.69,1.07,1.61):0;
  let flick=active?pulse(.08,.24,.25,.53)-.33*pulse(.3,.51,.55,.79):0;
  let offsets={
    head:{rotate:roll,translatey:-6*joy+3*flick,translatex:3*tiltAmt},
    earL:{rotate:6*flick+5*joy},earR:{rotate:-3*flick-5*joy},
    forelock:{rotate:.32*(lag-roll),translatey:-3*joy},
    whiteBrows:{translatey:4*joy},smile:{translatey:2*joy}
  };
  for(let side of ['L','R']){
    offsets['follow'+side]={rotate:-.72*lag};
    offsets['swing'+side]={rotate:-.34*lag+.2*(roll-lag)}
  }
  let T=t%12,prefix=reading?'read_':'',up=d.animations[prefix+'look'];
  let eye=['eyes_down','gaze7','gaze6','gaze5','gaze4','gaze3','gaze2','gaze1','eyes'][Math.round(8*lift)];
  let close=grin?pulse(.29,.51,.99,1.22):0;
  let step=Math.round(7*close),frame=step>2?'joy'+(step-2):null;
  if(close>0)eye=['eyes','up1','up2'][step]||'eyes_closed';
  else if(tilt&&age>.29&&age<1.08)eye=age<.35||age>1?'eyes_half':'wide';
  else if(lift===1)for(let k of up.slots.eyes.attachment)if(k.time<=T)eye=k.name;
  if(!lift)eye=null;
  let fx={frame,lift,up,offsets,eye,tiltAmt,joy};
  return pose(T,prefix+'write',fx)
 };
 pose.peek=function(t,side=1,age=-1){
   const ease=(x,d)=>smooth(x/d),wave=(a,b,c,e)=>ease(age-a,b-a)*(1-ease(age-c,e-c));
   const reach=ease(t-.09,.76),settle=ease(t-.79,.45);
   const duck=.5*wave(0,.15,.25,.62),back=.5*wave(.45,.65,.69,.96),happy=wave(.24,.52,.94,1.44);
   const drift=Math.sin(2.0943951023931953*t), sway=Math.sin(1.5707963267948966*t-.8);
   const rad=Math.PI/180,turn=deg=>[Math.cos(deg*rad),Math.sin(deg*rad)];
   const blink=wave(.025,.14,.34,.52),step=Math.round(7*blink);
   const fx={peek:true,up:d.animations.idle,lift:0,tiltAmt:0,joy:happy,offsets:{earR:{rotate:7*back-5*duck+3*drift},earL:{rotate:-5*back+3*duck}},eye:step?['eyes','up1','up2'][step]||'eyes_closed':null,frame:step>2?'joy'+(step-2):null};
   let p=pose(t%12,'idle',fx);
   const top=new Set('bridge lockL lockR rearL rearR head earL earR fringe face bangTips eyes whiteBrows smile'.split(' '));
   const slots=Object.entries(p.bySlot);
   const gap=1-reach,slide=-525*gap+18*(reach-settle);
   const [c,s]=turn(.65*sway),[h,k]=turn(17+2*sway+2.4*duck-.65*happy+5*(reach-settle));
   function body(x,y){
     let w=ease(900-y,200),leg=ease(y-918,235)*ease(430-x,70);
     // Keep the chin and the hooked fingers in place. Expand the jacket
     // and legs together and add the missing length at the waist.
     const width=1+.108*ease(y-548,116),extra=29*ease(y-752,140)
     const dx=(x-560)*width,dy=(y-550)*1.108+extra
     return [slide+5+1.04*(dx+w*(dx*(c-1)-(dy-400)*s)+leg*(6*sway)), -800+1.04*(dy+w*(dx*s+(dy-400)*(c-1)+4*drift))]
   }
   const [rootX,rootY]=body(662,549),cx=rootX-7*duck+1.5*back,cy=rootY+28*duck-4*back,head=(x,y)=>[cx+x*h-(y+800)*k,cy+x*k+(y+800)*h];
   if(fast){
    p.parts=p.parts.filter(a=>top.has(a[0]))
    p.turn={cx,cy,h,k,side,t,duck,back,happy}
   }
   let use=[],keep=[],under=[];
   for(let [i,[name,start]] of slots.entries()){
     if(!top.has(name))continue;
     for(let j=start;j<(slots[i+1]?.[1]??p.pos.length);j++){
       use[j]=true;let [x,y]=p.pos[j];
       if(name==='face'){let [u,v]=p.vertices[j].uv,sm=happy>.36;if(v*3280-(sm?1520:1158)>161){v+=10/3280;y+=11}p.vertices[j]={uv:[u+(1420-(sm?1730:993))/2048,v+((sm?2380:2200)-(sm?1520:1158))/3280]}}
       if(name==='lockR'||name==='lockL'||name==='bridge'){let r=name!=='lockL',f=ease(y+790,310); x+=f*((r?31:78)+12*Math.sin(t*2.0943951023931953-(r?.8:1.35))+5*back-6*duck); y-=5*f;}
       let [u,v]=head(x,y);p.pos[j]=[side*u,v]
     }
   }
   for(let i=0;i<p.triangles.length;i+=3)if(use[p.triangles[i]])(p.triangles[i]<p.bySlot.head?under:keep).push(...p.triangles.slice(i,i+3));
   p.triangles=[];
   function mesh(name,x,y,w,H,u,v,N,M,fn){
    let m=p.pos.length;p.bySlot[name]=m;
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      let r=w*i/N,l=H*j/M,[a,b]=fn(x+r,y+l);
      p.pos.push([a*side,b]);p.vertices.push({uv:[(u+r)/2048,(v+l)/3280]});
      if(i*j){let z=m+j*(N+1)+i;p.triangles.push(z-N-2,z-N-1,z,z-N-2,z,z-1)}
    }
   }
   mesh('perchTail',740,900,265,132,800,2180,12,3,(x,y)=>{
     let a=ease(x-778,212),[u,v]=body(x-9,y-5);
     return [u-5*a,v+a*(23*Math.sin(t*2.0943951023931953-a))]
   });
   mesh('perchCoat',160,450,775,750,4,2180,32,36,body);
   mesh('hug',505,605,306,136,1100,2200,5,3,body);p.triangles.push(...under);
   p.triangles.push(...keep);
   p.breakAt=p.triangles.length;mesh('grip',380,465,220,236,800,2340,6,6,(x,y)=>{let [u,v]=body(x,y);return [u+ease(x-510,40)*(3-5*drift),v]});
   let [ex,ey]=head(...p.eyePoint);p.eyePoint=[side*ex,ey];
   p.peekSide=side;p.peekDepth=head(0,-1040)[0];return p
 };
 return pose
}

function jaw(g){
 for(const y of [2200,2380]){
  g.save();g.translate(1420,y)
  const skin=g.createLinearGradient(0,153,0,167)
  skin.addColorStop(0,'rgba(255,238,223,0)');skin.addColorStop(.6,'#ffeedf');skin.addColorStop(1,'#fae3d3')
  g.beginPath();g.moveTo(92,158);g.bezierCurveTo(127,168.8,183,168.8,218,158)
  g.lineTo(208,153);g.lineTo(101,153);g.closePath();g.fillStyle=skin;g.fill()
  g.beginPath();g.moveTo(89,157);g.bezierCurveTo(124,168.8,185,168.8,221,157)
  g.strokeStyle='#28232a';g.lineCap='round';g.lineWidth=3.35;g.stroke();g.restore()
 }
}
