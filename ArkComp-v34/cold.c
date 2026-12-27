#include "engine.h"
#include <time.h>
static int allocateSurface(int w,int h){if(w==W&&h==H)return 1;W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
int main(){
 SW=1600;SH=850;if(!init()){puts(errorMsg);return 1;}call("resize",SW,SH,1,0,0,0);
 cacheOn=0;
 int cmd[]={2,3,4,6};
 for(int i=0;i<4;i++){
 call("command",cmd[i],0,0,0,0,0);call("frame",.001,0,0,0,0,0);
 clock_t start=clock();
 for(int n=0;n<60;n++)call("frame",1./24,0,0,0,0,0);
 if(*errorMsg){puts(errorMsg);return 1;}
 printf("%d: %.2f ms/frame\n",cmd[i],1000.*(clock()-start)/CLOCKS_PER_SEC/60);fflush(stdout);
 }}
