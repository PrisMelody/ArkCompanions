#include "engine.h"
#include <assert.h>
#include <time.h>
static int allocateSurface(int w,int h){W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
static void check(const char*s){
 JSValue r=JS_Eval(ctx,s,strlen(s),"combined.js",JS_EVAL_TYPE_GLOBAL);
 if(JS_IsException(r)){except();puts(errorMsg);exit(1);}JS_FreeValue(ctx,r);
}
static void save(int i){
 char name[40];sprintf(name,"native%d.ppm",i);FILE*f=fopen(name,"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(int j=0;j<W*H;j++)for(int k=2;k>=0;k--)fputc(low(255,pixels[j*4+k]+(255-pixels[j*4+3])*.90),f);fclose(f);
}
int main(){
 SW=1920;SH=1080;if(!init()){puts(errorMsg);return 1;}
 check("function ok(x){if(!x)throw Error('combined check failed: '+mode+' '+machine.get().phase)};resize(1920,1032,1,48);command(27);frame(0);ok(entryTime===0);command(10);frame(.1);ok(entryTime===0);command(10)");
 clock_t start=clock();
 for(int i=1;i<=241;i++){call("frame",1./60,0,0,0,0,0);if(errorMsg[0]){puts(errorMsg);return 1;}if(i==20||i==62||i==195||i==241)save(i);}
 printf("entry: %.2f ms per frame\n",1000.*(clock()-start)/CLOCKS_PER_SEC/241);
 check("ok(entryTime<0);function tapNow(){mouse(1,1305,900);mouse(3,1305,900)};tapNow();frame(.12);ok(tap&&machine.get().phase==='idle');tapNow();frame(.45);ok(petting&&!tap)");
 save(300);
 check("for(let i=0;i<43;i++)frame(.1);ok(!petting);tapNow();frame(.12);mouse(1,1305,900);mouse(2,1220,700);frame(.04);ok(!petting&&!tap&&machine.get().phase==='dragging');mouse(3,1220,700,0,0,0);command(9);tapNow();for(let i=0;i<14;i++)frame(.033);ok(machine.get().phase==='interact');command(6);for(let i=0;i<15;i++)frame(.1);mouse(1,50,500);mouse(3,50,500);frame(.18);ok(mode==='peek'&&peekTap>0)");
 save(301);
 check("command(7);frame(1.5);mouse(1,1890,540);mouse(3,1890,540);frame(.22);ok(peekTap>0);command(27);frame(.4);ok(entryTime>.3);command(9);frame(.01);ok(entryTime<0);command(28);frame(.2);ok(petting)");
 puts("combined OK");return 0;
}
