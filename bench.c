#include "engine.h"
#include <time.h>
#include <assert.h>
int allocateSurface(int w,int h){if(w==W&&h==H)return 1;W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
int main(){
 SW=1600;SH=850;if(!init()){puts(errorMsg);return 1;}call("resize",SW,SH,1,0,0,0);
 int ids[]={2,3,6};for(int j=0;j<3;j++){
 call("command",ids[j],0,0,0,0,0);
 int count=j?288:192;
 for(int i=0;i<24;i++)call("frame",1./24,0,0,0,0,0);
 for(int run=0;run<2;run++){
 int hits=cacheHits;clock_t t=clock();
 for(int i=0;i<count;i++){
 call("frame",1./24,0,0,0,0,0);
 if(*errorMsg){puts(errorMsg);return 2;}}
 printf("cmd %d loop %d | %.5f ms/frame | hits %d/%d | %.2f MiB\n",ids[j],run,(clock()-t)*1e3/CLOCKS_PER_SEC/count,cacheHits-hits,count,cacheBytes/1048576.);
 fflush(stdout);}
 }
 call("mouse",1,30,400,0,0,0);call("mouse",2,550,400,0,0,0);call("frame",.03,0,0,0,0,0);assert(cacheBytes==0);
}
