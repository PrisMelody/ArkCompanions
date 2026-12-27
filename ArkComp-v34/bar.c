#include "engine.h"
#include <assert.h>
int allocateSurface(int w,int h){W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
static int run(double dt){int s=call("frame",dt,0,0,0,0,0);if(*errorMsg){puts(errorMsg);exit(1);}return s;}
int main(){if(!init())return 1;SW=1600;int floor=900;
for(int k=0;k<4;k++){
 double dpi=(double[]){1,1.25,1.5,1}[k];int bar=(int[]){48,60,72,0}[k];SH=floor+bar;
 call("resize",SW,floor,dpi,bar,0,0);
 for(int id=23;id<=25;id++){
 call("command",id,0,0,0,0,0);
 int bottom=0;
 for(int j=0;j<(k?4:48);j++){
 assert(run(.15)&8);assert(Y<floor&&Y+H<=SH);
 for(int t=W*H-1;t>=0;t--)if(pixels[t*4+3]>120){bottom=high(bottom,Y+t/W-floor);break;}
 }
 printf("bar %d cmd %d lowest=%d\n",bar,id,bottom);
 }
 call("command",9,0,0,0,0,0);run(.04);
 call("mouse",1,1090,790,0,0,0);call("mouse",2,670,893,0,0,0);run(.04);call("mouse",3,670,893,0,0,0);
 assert(!!(run(.04)&8)==!!bar);
 call("command",6,0,0,0,0,0);assert(!(run(.04)&8));
 call("command",7,0,0,0,0,0);assert(!(run(.04)&8));
}
puts("Taskbar tests passed");}
