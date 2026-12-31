// Store geometry at the studio's 36 Hz timebase. Share UVs and indices across frames.
const fs=require('fs'),assert=require('assert'),clips={},frames=[],meshes=[],ids=new Map()
for(const base of ['front/Ros73','curl/Curl']){
 const path='./av73/'+base,model=require(path+'.json'),rig=require('./av73/rig')(model,fs.readFileSync(path+'.atlas','utf8'))
 const variants=[null,0,1,'up','lag']
 const basis=base.includes('Ros73')?require('./basis.cjs')(rig):null
 for(const clip of [...Object.keys(model.animations),...(basis?variants.map((_,i)=>'phys'+i):[])]){
  if(clip==='window')continue
  const physics=clip.startsWith('phys')
  const count=physics?36:require('./av73/validation.json').clips[clip].samples-1
  clips[clip]=[frames.length,count]
  for(let i=0;i<=count;i++){
   let list=[]
   for(const m of physics?basis(i,variants[+clip.slice(-1)]):rig.pose(clip,i/36+.000005).out){
    if(!m.tri.length||m.color[3]<=0)continue
    if(!ids.has(m)){
     ids.set(m,meshes.length)
     assert(m.tri.length<65536&&m.pos.length<65536&&m.tri.every(j=>j>=0&&j<m.pos.length))
     meshes.push(Uint16Array.from([m.pos.length,m.tri.length,...m.uv.flat().map(v=>Math.round(v*65535)),...m.tri]))
    }
    list.push(ids.get(m),Math.round(m.color[3]*65535))
    for(const [x,y] of m.pos){assert(Math.abs(x)<2047&&Math.abs(y)<2047);list.push(Math.round(x*16),Math.round(y*16))}
   }
   frames.push(Uint16Array.from(list))
  }
 }
}
let table=new Uint32Array(3+meshes.length+frames.length),off=table.byteLength
table[0]=meshes.length;table[1]=frames.length
let all=meshes.concat(frames)
all.forEach((a,i)=>{table[i+2]=off;off+=a.byteLength});table[table.length-1]=off
fs.writeFileSync('poses.bin',Buffer.concat([table,...all].map(a=>Buffer.from(a.buffer))))
fs.writeFileSync('clips.json',JSON.stringify(clips))
console.log(clips,off)
