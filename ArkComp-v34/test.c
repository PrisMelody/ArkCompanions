#include "engine.h"
#include <time.h>
int allocateSurface(int w,int h){W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
void draw(int n,int id){clock_t start=clock();for(int j=0;j<n;j++){call("frame",.033,0,0,0,0,0);if(*errorMsg){puts(errorMsg);exit(1);}}
printf("%d: %d %d %d %d %.1f ms/frame\n",id,X,Y,W,H,(clock()-start)*1000./CLOCKS_PER_SEC/n);
if(id==2){FILE*g=fopen("icon.raw","wb");fwrite(pixels,4,W*H,g);fclose(g);}
char file[60];sprintf(file,"p%d.ppm",id);FILE*f=fopen(file,"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(int i=0;i<W*H;i++)for(int j=2;j>=0;j--)fputc(low(255,pixels[4*i+j]+(255-pixels[4*i+3])*.91),f);fclose(f);}
int main(){SW=1600;SH=850;if(!init()){puts(errorMsg);return 1;}call("resize",SW,SH,1,0,0,0);int commands[]={2,1,3,4,5,6,7,12,9};for(int i=0;i<9;i++){call("command",commands[i],0,0,0,0,0);draw(30,commands[i]);}
call("mouse",1,1080,700,0,0,0);call("mouse",2,700,350,0,0,0);draw(35,14);if(!call("mouse",3,700,350,300,1000,350))return 2;call("follow",400,1100,375,0,0,0);draw(55,15);call("follow",0,0,0,0,0,0);draw(2,16);}
