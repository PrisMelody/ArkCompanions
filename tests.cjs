const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let b=fs.readFileSync('model/build_char_391_rosmon.skel');
let ctx=vm.createContext({unpackPose:()=>6,skeleton:b.buffer.slice(b.byteOffset,b.byteOffset+b.length),utf8:(b,i,n)=>Buffer.from(b,i,n).toString(),render:(b,n)=>assert(n>0&&n<1e6)});
vm.runInContext(fs.readFileSync('core.js','utf8'),ctx)
const read=s=>vm.runInContext(s,ctx),{resize,command,frame,mouse,follow}=ctx;
let run=n=>{while(n--)frame(1/30)};
resize(1600,850,1);run(1)
for(let m of [1,2,3,4,5,6,7,8,9,10,10,11,12,13,9]){command(m);run(3)}
for(let x of [10,1590,780]){
 command(9);run(2);mouse(1,1090,710);mouse(2,x,400);run(12);mouse(3,x,400,300,1100,400);run(2);
 assert.equal(read('mode'),x===780?'sideSeat':'peek');
 if(x===780){assert(follow(400,1200,440));assert.equal(read('frontX'),880);command(4);assert.equal(read('frontSurface'),'window');assert(!follow(0,0,0));assert.equal(read('mode'),'side')}
}
command(9);mouse(1,1090,710);mouse(3,1090,710);run(12);assert.equal(read('machine.get().phase'),'interact')
command(9);mouse(1,1090,710);mouse(2,920,350);run(10);mouse(3,920,350,0,0,0);run(75);assert.equal(read('machine.get().phase'),'idle')
console.log('Desktop controls and simulated docking OK')
