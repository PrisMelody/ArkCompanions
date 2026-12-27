// Compile a mapping once. Deformation streams are indexed by (vertex, influencing bone).
function bindCombat(src,dst){
 const sm=src.model,dm=dst.model
 const bi=dm.bones.map(b=>sm.bones.findIndex(v=>v.name===b.name))
 const si=sm.slots.map(b=>dm.slots.findIndex(v=>v.name===b.name))
 const maps=new Map()
 function terms(a,m){
  let r=[]
  for(let i=0;i<a.vert.n;i++){
   const weights=a.vert.weighted?a.vert.v[i]:[{}]
   for(const w of weights)r.push({u:a.uv[i*2],v:a.uv[i*2+1],bone:m.bones[w.bone]?.name})
  }return r
 }
 si.forEach((j,i)=>{
  if(j<0)return
  for(const [key,a] of sm.skins[0].slots.get(i)){
   const b=dm.skins[0].slots.get(j).get(key)
   if(!a.vert||!b?.vert)continue
   let from=terms(a,sm),to=terms(b,dm)
   const links=to.map(q=>{
    const near=from.map((v,k)=>({k,d:(v.u-q.u)**2+(v.v-q.v)**2+(q.bone===v.bone?0:4)})).sort((x,y)=>x.d-y.d)
    if(near[0].d<1e-10)return [[near[0].k,1]]
    let ns=near.slice(0,4),sum=ns.reduce((s,v)=>s+1/v.d,0)
    return ns.map(v=>[v.k,1/v.d/sum])
   })
   maps.set(i+':'+key,{name:j+':'+key,links:from.length===to.length&&links.every((q,k)=>q[0][0]===k&&q.length===1)?null:links})
  }
 })
 return p=>{
  const bones=dm.bones.map((v,i)=>bi[i]<0?{...v}:{...p.bones[bi[i]],parent:v.parent})
  const slots=dm.slots.map(v=>({...v,attach:null})),order=[],deforms=new Map
  for(let i of p.order){
   const j=si[i];if(j<0)continue
   order.push(j);slots[j].color=p.slots[i].color;slots[j].attach=p.slots[i].attach
  }
  for(const [key,v] of p.deforms){
   let m=maps.get(key);if(!m)continue
   if(!m.links){deforms.set(m.name,v);continue}
   let data=new Float32Array(m.links.length*2)
   m.links.forEach((ls,i)=>{for(let [j,w] of ls){data[2*i]+=w*v[2*j];data[2*i+1]+=w*v[2*j+1]}})
   deforms.set(m.name,data)
  }
  const m=dm.bones.map((v,i)=>bi[i]<0?dst.world(bones)[i]:p.m[bi[i]])
  return {bones,slots,order,deforms,m}
 }
}
