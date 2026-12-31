const fs=require('fs'),read=n=>fs.readFileSync('model/'+n,'utf8');
const rect={};let slot;for(let line of read('Ros.atlas').split('\n')){if(/^\w/.test(line))slot=line.trim();if(line.includes('bounds:'))rect[slot]=line.split(':')[1].split(',').map(Number)}
let ctrl=read('Controller.js').split('\n'),part=(a,b)=>ctrl.slice(a-1,b).join('\n');
let src=['var window=globalThis;class TextDecoder{decode(s){return utf8(s.buffer,s.byteOffset,s.length)}}',...['Animation_Core_v0.5_Base.js','NoBag_Lift_v0.6.js','Pickup_Interaction_v0.10.js','player.js','motion.js'].map(read),
'const D='+read('Ros.json')+', FRONT={rect:'+JSON.stringify(rect)+'};',
'const rt=createSpineRuntime(skeleton,'+JSON.stringify(read('build_char_391_rosmon.atlas'))+'),nb=createNoBagLift(rt),pu=createPickupInteraction(rt,nb),F=.315,SEAT_BACK=-388*F,pose=player(D,FRONT.rect);',
part(4,4),part(7,10),part(15,30).replace("if(y!=null)$('uncover').checked=false;",''),part(34,39).replace("$('oldStyle').checked","false"),part(56,59),'function uncovered(){return false}',part(61,61).replace('frontY=targetSurface(s)','frontY=targetSurface(s)-seatRise(m,s)').replace('floor-555*k*F','floor-662*k*F'),part(64,79),part(107,115).replaceAll(/seatX\((true|false)\)/g,'frontX'),part(144,151).replace('peekTap+=dt)>2.25','peekTap+=dt)>1.55').replace('pointer.t>.20','pointer.t>.30').replace('if(auto)autoStep(dt);','').replace('dragTarget=chooseDrop(s)','dragTarget=null'),
'const clips73='+fs.readFileSync('clips.json','utf8')+';',fs.readFileSync('actions73.js','utf8'),fs.readFileSync('native.js','utf8')].join('\n');
src=src.replace('function enterFront(m,s,x,wr=true){','function enterFront(m,s,x,wr=true){clear73();')
src=src.replace('function frontGrab(X,Y){','function frontGrab(X,Y){clear73();')
 .replace('function respond(kind=nextTap){', "function respond(kind=nextTap){if(mode==='seat'&&!reaction&&kind==='grin'){oneShot('grin');nextTap='tilt';return}")
fs.writeFileSync('core.js',src)
