#include "engine.h"
#include <assert.h>
static int allocateSurface(int w,int h){W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
static void evaltest(const char*src){
 JSValue ret=JS_Eval(ctx,src,strlen(src),"interaction.js",JS_EVAL_TYPE_GLOBAL);
 if(JS_IsException(ret)){except();puts(errorMsg);exit(1);}JS_FreeValue(ctx,ret);
}
int main(){
 SW=1600;SH=850;if(!init()){puts(errorMsg);return 1;}
 evaltest("resize(1600,850,1);function ok(x){if(!x)throw Error('failed '+mode+' '+machine.get().phase)};"
 "for(let id of [3,4,5])for(let kind of ['hold','drag','tap'])for(let win of [false,true]){"
 "command(9);command(id);if(win){geo.box={left:320,right:1080,top:400};enterFront(mode,'window',700)}"
 "let x=win?700:1088,y=win?310:730,expected=nextTap;frame(.033);mouse(1,x,y);"
 "if(kind==='tap'){frame(.1);mouse(3,x,y);frame(.04);ok(mode==='seat'&&(id===5||(reaction||action73)===expected))}"
 "else{if(kind==='drag')mouse(2,x+40,y-50);for(let i=0;i<10;i++)frame(.035);ok(machine.get().phase==='dragging');mouse(2,760,350);frame(.033);mouse(3,760,350,0,0,0);ok(pointer===null)}"
 "}command(9);changeRate(12);frame(.08);changeRate(24);frame(.04)");
 puts("18 QuickJS/native interaction cases OK");
}
