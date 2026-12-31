#define main oldTest
#include "combined.c"
#undef main
int main(){
 SW=1600;SH=948;if(!init()){puts(errorMsg);return 1;}
 check("function ok(x){if(!x)throw Error('state '+action73+' '+rest73+' '+mode+' '+frontX+' '+JSON.stringify(dyn))};resize(1600,900,1,48);command(3);anchor=.5;geo.box={left:300,right:1100,top:500};enterFront('seat','window',700);let ms=100;function move(x,y=500){ms+=20;follow(x-400,x+400,y,ms);ok(frontX===x&&geo.box.top===y)} move(700);frame(.04);");
 save(370);
 check("move(724);move(748);frame(.04);ok(dyn.lean<-.4)");save(371);
 check("move(724);move(700);frame(.04);ok(dyn.lean>.4)");save(372);
 check("for(let i=0;i<35;i++)move(700+Math.round(120*Math.sin(i*.35)));ok(dyn.brace===1);frame(.04)");save(373);
 check("for(let v of [-1.5,0,1.5]){dyn.lean=v;dyn.trail=v;dyn.bob=.3;frame(.04)}");save(374);
 check("dyn.lean=-1.5;dyn.trail=-1.5;frame(.04)");save(375);
 check("for(let j=0;j<140;j++)move(700);ok(!action73&&!dyn.brace);command(4);frame(22.3);function tap37(){mouse(1,700,410);mouse(3,700,410)};tap37();ok(action73==='wake'&&!reaction);frame(.12);tap37();ok(action73==='wake'&&elapsed73===.12);frame(.5)");save(376);
 check("frame(1.9);ok(!action73&&!rest73&&nextTap==='grin');tap37();ok(action73==='grin'&&!reaction);frame(.85)");save(377);
 check("frame(1);ok(!action73);tap37();ok(reaction==='tilt');command(30);frame(.3);tap37();ok(action73==='wake');mouse(1,700,410);mouse(2,740,360);ok(mode==='side'&&!action73);mouse(3,740,360);command(34);frame(.04);ok(rest73==='Sleep');");
 puts("CV37 motion, wake and drag OK");
}
