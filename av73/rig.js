function rosRig(model,atlas){
const names=model.bones.map(b=>b.name),parents=model.bones.map(b=>names.indexOf(b.parent)),mesh={},regions={}
const [W,H]=atlas.match(/size: (\d+),(\d+)/).slice(1).map(Number)
for(let a of atlas.matchAll(/(\w+)\n  bounds: ([0-9,]+)/g))regions[a[1]]=a[2].split(',').map(Number)
for(let [slot,attachments] of Object.entries(model.skins[0].attachments))for(let [key,r] of Object.entries(attachments)){
let [x,y,w,h]=regions[r.path||key],uv=[],weights=[],p=0
for(let i=0;i<r.uvs.length;i+=2){
uv.push([(x+r.uvs[i]*w)/W,(y+r.uvs[i+1]*h)/H])
let n=r.vertices[p++],row=[];while(n-->0){row.push(r.vertices.slice(p,p+4));p+=4}weights.push(row)}
if(p!==r.vertices.length||r.triangles.some(i=>i>=uv.length))throw Error('invalid mesh '+key)
mesh[slot+'/'+key]={uv,weights,tri:r.triangles,pos:uv.map(()=>[0,0]),name:slot,color:[1,1,1,1]}}
function sample(a,t,k='value',fallback=0){
if(!a||!a.length||a[0].time>t)return fallback
let lo=0,hi=a.length;while(hi-lo>1){let i=(lo+hi)>>1;if(a[i].time<=t)lo=i;else hi=i}
let x=a[lo],y=a[hi],v=x[k]??fallback
if(k==='name')return x.name;return !y||x.curve==='stepped'?v:v+((y[k]??fallback)-v)*(t-x.time)/(y.time-x.time)}
function pose(clip,time,view={}){
let anim=model.animations[clip],mat=[],out=[]
for(let [i,b] of model.bones.entries()){
let z=anim.bones[b.name]||{},r=((b.rotation||0)+sample(z.rotate,time))*Math.PI/180,C=Math.cos(r),S=Math.sin(r),X=(b.x||0)+sample(z.translate,time,'x'),Y=(b.y||0)+sample(z.translate,time,'y')
let [c,s,u,v]=mat[parents[i]]||[1,0,0,0]
mat.push([c*C-s*S,s*C+c*S,u+c*X-s*Y,v+s*X+c*Y])}
if(view.adjust)view.adjust(mat,names)
for(let sl of model.slots){
let z=anim.slots[sl.name]||{},key=sample(z.attachment,time,'name',sl.attachment||null)
if(!key)continue
if(view.bare&&sl.name==="seatBody")key="legsOnly";if(view.bare&&sl.name==="dress")key="dressCheck";let m=mesh[sl.name+'/'+key];m.color[3]=sample(z.alpha,time,'value',1)
if(!m.color[3])continue
const frames=anim.attachments?.default?.[sl.name]?.[key]?.deform
let k=0,prev,next,q=0
if(frames&&time>=frames[0].time){
let l=0,h=frames.length;while(h-l>1){let mid=l+h>>1;if(frames[mid].time<=time)l=mid;else h=mid}
prev=frames[l].vertices;next=frames[l+1]?.vertices||prev
if(next!==prev)q=(time-frames[l].time)/(frames[l+1].time-frames[l].time)}
for(let i=0;i<m.weights.length;i++){
let X=0,Y=0;for(let [id,x,y,w] of m.weights[i]){if(prev){x+=prev[k]+q*(next[k]-prev[k]);k++;y+=prev[k]+q*(next[k]-prev[k]);k++}let [c,s,u,v]=mat[id];X+=(u+c*x-s*y)*w;Y+=(v+s*x+c*y)*w}m.pos[i][0]=X;m.pos[i][1]=Y}
out.push(m)}
if(view.bare){out=out.filter(m=>!["sideFold","flap","supportLapel","bookLapel","neckline"].includes(m.name));let hair=out.filter(m=>m.name.startsWith("seatLock"));out=[...hair,...out.filter(m=>!hair.includes(m))]}if(view.noBook)out=out.filter(m=>m.name!=="pages");return {out,mat}}
return {pose,names,mesh}}
if(typeof module!=='undefined')module.exports=rosRig
