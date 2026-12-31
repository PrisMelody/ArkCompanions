#include "engine.h"
#include <time.h>
int allocateSurface(int w,int h){W=w;H=h;pixels=realloc(pixels,W*H*4);return pixels!=NULL;}
void draw(int n,int id){clock_t start=clock();for(int j=0;j<n;j++){call("frame",.033,0,0,0,0,0);if(*errorMsg){puts(errorMsg);exit(1);}}
printf("%d: %d %d %d %d %.1f ms/frame\n",id,X,Y,W,H,(clock()-start)*1000./CLOCKS_PER_SEC/n);
if(id==2){FILE*g=fopen("icon.raw","wb");fwrite(pixels,4,W*H,g);fclose(g);}
char file[60];sprintf(file,"p%d.ppm",id);FILE*f=fopen(file,"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(int i=0;i<W*H;i++)for(int j=2;j>=0;j--)fputc(low(255,pixels[4*i+j]+(255-pixels[4*i+3])*.91),f);fclose(f);}
int main(){SW=1600;SH=948;if(!init()){puts(errorMsg);return 1;}call("resize",SW,850,1,98,0,0);int commands[]={3,4,30,31,32,33,34,35,13};for(int i=0;i<9;i++){call("command",commands[i],0,0,0,0,0);draw(3,commands[i]);}return 0;}
