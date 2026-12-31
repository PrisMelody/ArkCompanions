const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const b=fs.readFileSync('model/build_char_391_rosmon.skel')
const ctx=vm.createContext({skeleton:b.buffer.slice(b.byteOffset,b.byteOffset+b.length),utf8:(b,i,n)=>Buffer.from(b,i,n).toString()})
vm.runInContext(fs.readFileSync('core.js','utf8'),ctx)
vm.runInContext('resize(1920,1080,1);anchor=.5;geo.box={left:400,right:1200,top:500};enterFront("seat","window",800);globalThis.getD=()=>dyn',ctx)
for(const hz of [1,2,3,4]){
 ctx.command(3)
 let changes=0,last=0,peak=0,support=0
 for(let i=0;i<=600;i++){
  const x=Math.round(100*Math.sin(2*Math.PI*i*hz/100))
  ctx.follow(400+x,1200+x,500,i*10)
  const d=ctx.getD()
  if(i>100){
   let sign=Math.sign(d.lean)
   if(last&&sign!==last)changes++
   peak=Math.max(peak,Math.abs(d.lean));support=Math.max(support,d.brace)
   last=sign
  }
 }
 console.log(hz,'Hz input,',changes,'sign changes in 5s, peak',peak.toFixed(2),'brace',support)
 assert(Math.abs(changes-10*hz)<=1);if(hz>=3)assert(support===1)
 for(let j=1;j<=240;j++)ctx.follow(400,1200,500,6000+j*10)
 assert(Math.abs(ctx.getD().lean)<.01&&!ctx.getD().brace)
}
ctx.command(3)
for(let i=0;i<100;i++)ctx.follow(400+i*4,1200+i*4,500,i*10)
assert(Math.abs(ctx.getD().lean)<.01)
ctx.follow(796,1596,500,1040);assert(ctx.getD().lean>.1)
ctx.command(3);ctx.follow(400,1200,500,0);ctx.follow(400,1200,530,40)
assert(ctx.getD().bob>.1)
console.log('constant speed, braking, vertical impulse OK')
const rig=require('./av73/rig')(require('./av73/front/Ros73.json'),fs.readFileSync('av73/front/Ros73.atlas','utf8'))
const pose=require('./basis.cjs')(rig)
const points=v=>pose(0,v).find(m=>m.name==='topPalm').pos
const pinned=structuredClone(points(null))
for(const variant of [0,1,'lag','up'])assert.deepEqual(points(variant),pinned)
console.log('Fully braced palm is fixed across all four motion targets')
