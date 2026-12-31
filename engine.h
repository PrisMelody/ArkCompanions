#include <stdio.h>
#include <math.h>
#include <stdint.h>
#include "quickjs.h"
#define STB_IMAGE_IMPLEMENTATION
#define STBI_ONLY_PNG
#define STBI_NO_STDIO
#include "stb_image.h"
extern unsigned char code[],codeEnd[],hd[],hdEnd[],edge[],edgeEnd[],skel[],skelEnd[];
static JSRuntime *runtime;
static JSContext *ctx;
static JSValue global;
static char errorMsg[2048];
typedef struct{unsigned char *px;int w,h;} Atlas;
extern unsigned char ros72[],ros72End[],curl72[],curl72End[],side72[],side72End[];
static Atlas textures[5];
static int ensureAtlas(int id){
 Atlas*a=textures+id;if(a->px)return 1;int nc;
 unsigned char*starts[]={hd,edge,ros72,curl72,side72},*ends[]={hdEnd,edgeEnd,ros72End,curl72End,side72End};
 a->px=stbi_load_from_memory(starts[id],ends[id]-starts[id],&a->w,&a->h,&nc,4);
 return !!a->px;
}
static int W,H,X,Y,SW,SH;
static unsigned char *pixels;
static int allocateSurface(int w,int h);
#include "cache.h"
static int low(int a,int b){return a<b?a:b;}
static int high(int a,int b){return a>b?a:b;}
static inline int topLeft(float *a,float*b){return a[1]<b[1]||(a[1]==b[1]&&a[0]<b[0]);}
static void triangle(Atlas tex,float *a,float *b,float *c,float *rgba){
 float dx=b[0]-a[0],dy=b[1]-a[1],ux=c[0]-a[0],uy=c[1]-a[1],det=dx*uy-dy*ux;
 if(fabsf(det)<1e-6)return;
 int left=high(X,floorf(fminf(a[0],fminf(b[0],c[0])))),right=low(X+W,ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))));
 int up=high(Y,floorf(fminf(a[1],fminf(b[1],c[1])))),down=low(Y+H,ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))));
 float inv=1/det;
 for(int y=up;y<down;y++)for(int x=left;x<right;x++){
 float i=x+.5f-a[0],j=y+.5f-a[1],p=(i*uy-j*ux)*inv,q=(j*dx-i*dy)*inv,r=1-p-q;
 if(p<0||q<0||r<0||(!p&&!topLeft(c,a))||(!q&&!topLeft(a,b))||(!r&&!topLeft(b,c)))continue;
 float u=(a[2]*r+b[2]*p+c[2]*q)*tex.w-.5f,v=(a[3]*r+b[3]*p+c[3]*q)*tex.h-.5f;
 u=fmaxf(0,fminf(u,tex.w-1.001f));v=fmaxf(0,fminf(v,tex.h-1.001f));
 int U=u,V=v;u-=U;v-=V;
 unsigned char *t=tex.px+4*(V*tex.w+U),*dest=pixels+4*((y-Y)*W+x-X);
 float src[4]={0};
 for(int k=0;k<4;k++){unsigned char *s=t+4*((k&1)+(k>>1)*tex.w);float w=(k&1?u:1-u)*(k&2?v:1-v)*s[3]*rgba[3];src[3]+=w;for(int m=0;m<3;m++)src[m]+=s[2-m]*w;}
 float remain=1-src[3]/255;
 for(int m=0;m<3;m++)dest[m]=low(255,src[m]*rgba[2-m]/255+dest[m]*remain+.5f);
 dest[3]=low(255,src[3]+dest[3]*remain+.5f);
 }}
#ifdef _WIN32
#include "gpu.h"
#endif
static JSValue paint(JSContext*c,JSValueConst t,int n,JSValueConst *args){
 size_t size;float *d=(float*)JS_GetArrayBuffer(c,&size,args[0]);int len,id;JS_ToInt32(c,&len,args[1]);JS_ToInt32(c,&id,args[2]);
 if(!d||len<0||len>size/4||id<0||id>4)return JS_ThrowRangeError(c,"input");
 int l=SW,r=0,up=SH,b=0;
 for(int i=0;i<len;){int count=d[i];if(count<0||count%3||count>(len-i-5)/4||i+5>len)return JS_ThrowRangeError(c,"batch");i+=5;
 for(int j=0;j<count;j++,i+=4){int x=d[i],y=d[i+1];l=low(l,x);r=high(r,x);up=low(up,y);b=high(b,y);}}
 X=high(0,low(SW-1,l-2));Y=high(0,low(SH-1,up-2));
 int w=low(SW-X,high(1,(r-X+35)&~31)),h=low(SH-Y,high(1,(b-Y+35)&~31));
 if(!allocateSurface(w,h))return JS_ThrowInternalError(c,"surface");
#ifdef _WIN32
 if(gpuDraw(d,len,id)){rememberFrame();return JS_UNDEFINED;}
#endif
 
 if(!ensureAtlas(id))return JS_ThrowInternalError(c,"atlas");
 static unsigned char*tmp;static size_t cap;
 size_t need=(size_t)W*H*16;
 if(need>cap){void*z=realloc(tmp,need);if(!z)return JS_ThrowInternalError(c,"memory");tmp=z;cap=need;}
 unsigned char *dst=pixels;pixels=tmp;memset(tmp,0,need);
 X*=2;Y*=2;W*=2;H*=2;
 for(int i=0;i<len;){int count=d[i];i+=5;for(int j=0;j<count;j++,i+=4){d[i]*=2;d[i+1]*=2;}}

 for(int i=0;i<len;){int count=d[i];float*color=d+i+1;i+=5;for(int j=0;j<count;j+=3,i+=12)triangle(textures[id],d+i,d+i+4,d+i+8,color);}

 X/=2;Y/=2;W/=2;H/=2;pixels=dst;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  unsigned char*a=tmp+(y*2*W*2+x*2)*4,*b=a+W*8;
  for(int j=0;j<4;j++)dst[(y*W+x)*4+j]=(a[j]+a[j+4]+b[j]+b[j+4]+2)>>2;
 }
 rememberFrame();return JS_UNDEFINED;
}
static JSValue utf(JSContext*c,JSValueConst t,int n,JSValueConst*args){
 size_t len;uint8_t*b=JS_GetArrayBuffer(c,&len,args[0]);int off,num;JS_ToInt32(c,&off,args[1]);JS_ToInt32(c,&num,args[2]);
 if(!b||off<0||num<0||off+(size_t)num>len)return JS_ThrowRangeError(c,"utf");
 return JS_NewStringLen(c,(char*)b+off,num);
}
static void except(void){
 JSValue e=JS_GetException(ctx),s=JS_GetPropertyStr(ctx,e,"stack");const char *msg=JS_ToCString(ctx,e),*trace=JS_ToCString(ctx,s);
 snprintf(errorMsg,sizeof errorMsg,"%s\n%s",msg?msg:"JS error",trace?trace:"");
 JS_FreeCString(ctx,msg);JS_FreeCString(ctx,trace);JS_FreeValue(ctx,e);JS_FreeValue(ctx,s);
}
#include "skin.h"
#include "entry.h"
#include "poses.h"
static int init(void){
 if(!ensureAtlas(0)||!ensureAtlas(1)||!ensureAtlas(2))return 0;
 runtime=JS_NewRuntime();JS_SetMaxStackSize(runtime,2*1024*1024);ctx=JS_NewContext(runtime);global=JS_GetGlobalObject(ctx);
JS_SetPropertyStr(ctx,global,"unpackPose",JS_NewCFunction(ctx,unpackPose,"unpackPose",5));
JS_SetPropertyStr(ctx,global,"unpackEntry",JS_NewCFunction(ctx,unpackEntry,"unpackEntry",5));
JS_SetPropertyStr(ctx,global,"skinPart",JS_NewCFunction(ctx,skinPart,"skinPart",5));
JS_SetPropertyStr(ctx,global,"replay",JS_NewCFunction(ctx,replay,"replay",2));
 JS_SetPropertyStr(ctx,global,"render",JS_NewCFunction(ctx,paint,"render",3));JS_SetPropertyStr(ctx,global,"utf8",JS_NewCFunction(ctx,utf,"utf8",3));
 JS_SetPropertyStr(ctx,global,"skeleton",JS_NewArrayBufferCopy(ctx,skel,skelEnd-skel));
 JSValue a=JS_Eval(ctx,(char*)code,codeEnd-code,"core.js",JS_EVAL_TYPE_GLOBAL);
 if(JS_IsException(a)){except();return 0;}JS_FreeValue(ctx,a);return 1;
}
static int call(const char*name,double a,double b,double c,double d,double e,double f){
 JSValue fun=JS_GetPropertyStr(ctx,global,name),argv[]={JS_NewFloat64(ctx,a),JS_NewFloat64(ctx,b),JS_NewFloat64(ctx,c),JS_NewFloat64(ctx,d),JS_NewFloat64(ctx,e),JS_NewFloat64(ctx,f)};
 JSValue ret=JS_Call(ctx,fun,global,6,argv);int val=0;
 if(JS_IsException(ret))except();else if(JS_IsNumber(ret))JS_ToInt32(ctx,&val,ret);
 JS_FreeValue(ctx,fun);JS_FreeValue(ctx,ret);return val;
}
