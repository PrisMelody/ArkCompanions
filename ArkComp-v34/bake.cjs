const fs=require('fs'),{loadImage,createCanvas}=require('@napi-rs/canvas'),read=n=>fs.readFileSync('model/'+n,'utf8')
const {arrival,jaw}=Function(['player.js','motion.js','transfer.js','arrival.js'].map(read).join('\n')+';return {arrival,jaw}')()
function load(n){let v=fs.readFileSync('model/'+n+'.skel');return require('./model/Animation_Core_v0.5_Base').createSpineRuntime(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength),read(n+'.atlas'))}
const rt=load('build_char_391_rosmon'),nb=require('./model/NoBag_Lift_v0.6').createNoBagLift(rt),pu=require('./model/Pickup_Interaction_v0.10').createPickupInteraction(rt,nb)
const draw=arrival(load('char_391_rosmon'),load('char_391_rosmon_epoque_17'),rt,pu,nb)
;(async()=>{
 const sheet=createCanvas(4064,2048),g=sheet.getContext('2d')
 g.drawImage(await loadImage('HD.png'),0,0);g.drawImage(await loadImage('Arsenal.png'),2016,0)
 fs.writeFileSync('side.png',sheet.toBuffer('image/png'))
 const edge=createCanvas(2048,3280),eg=edge.getContext('2d')
 eg.drawImage(await loadImage('Edge.png'),0,0);jaw(eg);fs.writeFileSync('front.png',edge.toBuffer('image/png'))
 const frames=[],table=Buffer.alloc(241*4);let off=table.length
 for(let i=0;i<240;i++){
  let a=[]
  for(let d of draw(i/60)){
   if(d.color[3]<.002)continue
   a.push(d.pos.length,d.tri.length,...d.color.map(x=>Math.round(65535*x)))
   for(let j=0;j<d.pos.length;j++){
    let [x,y]=d.pos[j],[u,v]=d.uv[j]
    if(!Number.isFinite(x+y+u+v)||Math.max(Math.abs(x),Math.abs(y))>=2048)throw Error(d.name)
    a.push(Math.round(x*16),Math.round(y*16),Math.round(65535*(d.hd?2016*u:2016+2048*u)/4064),Math.round(65535*(d.hd?2016*v/2048:v)))
   }
   a.push(...d.tri)
  }
  let b=Buffer.from(Uint16Array.from(a).buffer)
  table.writeUInt32LE(off,4*i);off+=b.length;frames.push(b)
 }
 table.writeUInt32LE(off,960);fs.writeFileSync('entry.bin',Buffer.concat([table,...frames]));console.log(off)
})()
