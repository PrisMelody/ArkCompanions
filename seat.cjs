const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let b=fs.readFileSync('model/build_char_391_rosmon.skel')
let ctx=vm.createContext({unpackPose:()=>6,skeleton:b.buffer.slice(b.byteOffset,b.byteOffset+b.length),utf8:(b,i,n)=>Buffer.from(b,i,n).toString(),render:()=>{}})
vm.runInContext(fs.readFileSync('core.js','utf8'),ctx,{filename:'core.js'})
const read=s=>vm.runInContext(s,ctx),{resize,command,frame,mouse,follow}=ctx
resize(1600,850,1)
for(let id of [3,4,5])for(let kind of ['hold','drag','tap'])for(let win of [false,true]){
 command(9);command(id)
 if(win)read("geo.box={left:320,right:1080,top:400};enterFront(mode,'window',700)")
 let x=win?700:1088,y=win?310:730
 let expected=read('nextTap');frame(.033);mouse(1,x,y)
 if(kind==='tap'){frame(.08);mouse(3,x,y);frame(.04);assert.equal(read('mode'),'seat');if(id!==5)assert.equal(read('reaction||action73'),expected)}
 else{
 if(kind==='drag')mouse(2,x+40,y-50)
 for(let i=0;i<10;i++)frame(.035)
 assert.equal(read('machine.get().phase'),'dragging')
 mouse(2,760,350);frame(.033);mouse(3,760,350,0,0,0)
 for(let i=0;i<70;i++)frame(.033)
 assert.equal(read('machine.get().phase'),'idle')
 }
}
console.log('18 seated press, drag and tap cases OK')
