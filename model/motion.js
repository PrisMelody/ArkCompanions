// Bend the original mouth's textured strip. Keep its original attachment and UVs.
function petDraw(nb,p){
 const ds=nb.draw(p),a=p.pat
 if(!a)return ds
 for(const d of ds){
 if(/F_[LR]_(Eye_[ABC]|Eyeshadow)$/.test(d.name)&&a.shutAmt>.72){d.color=d.color.slice();d.color[3]*=Math.max(0,(.90-a.shutAmt)/.18)}
 if(d.name==='F_Mouth'&&a.smile>0&&d.pos.length===4){
   let pos=[],uv=[],tri=[],s=a.smile
   for(let i=0;i<=12;i++){
    const u=i/12,x=2*u-1
    for(let j=0;j<2;j++){
     let lerp=k=>k[j].map((v,l)=>v+(k[3-j][l]-v)*u)
     let v=lerp(d.pos);v[1]+=s*(2.8*x*x-.65);pos.push(v);uv.push(lerp(d.uv))
    }
    let n=2*i;if(i)tri.push(n-2,n-1,n+1,n+1,n,n-2)
   }
   Object.assign(d,{pos,uv,tri})
 }
 if(a.shutAmt>0&&/F_[LR]_Eyelash$/.test(d.name)){
   const ref=(petDraw.refs??=nb.draw(a.lashPose)).find(v=>v.name===d.name)
   const h=a.lashPose.m[a.head],m=p.m[a.head]
   const theta=Math.atan2(m.c,m.a)-Math.atan2(h.c,h.a),c=Math.cos(theta),s=Math.sin(theta)
   const dy=(d.name==='F_R_Eyelash'?15:12)*a.shutAmt+(d.name==='F_R_Eyelash'?6.5:4.7)*(1-a.shutAmt)*(1-a.eyes)
   const u=Math.hypot(m.a,m.c)
   d.pos=ref.pos.map(([x,y])=>[m.x+c*(x-h.x)-s*(y-h.y)-dy*m.a/u,m.y+s*(x-h.x)+c*(y-h.y)-dy*m.c/u])
   d.tri=ref.tri;d.uv=ref.uv
 }
 }
 return ds
}
