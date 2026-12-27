// One loop at a time. Skip transparent margins, cap retained pixel storage.
typedef struct{int x,y,w,h;unsigned char *data;} Saved;
static Saved frames[288];
static size_t cacheBytes;
static int key=-1,pendingSave=-1,cacheHits,cacheOn=1;
static void flushLoop(void){
 for(int i=0;i<288;i++){free(frames[i].data);frames[i].data=NULL;}
 cacheBytes=0;cacheHits=0;pendingSave=-1;key=-1;
}
static JSValue replay(JSContext*c,JSValueConst t,int n,JSValueConst *args){
 int id,index;JS_ToInt32(c,&id,args[0]);JS_ToInt32(c,&index,args[1]);
 pendingSave=-1;if(key!=id){flushLoop();key=id;}
 if(!cacheOn||index<0||index>=288)return JS_FALSE;
 Saved s=frames[index];
 if(!s.data){pendingSave=index;return JS_FALSE;}
 X=s.x;Y=s.y;
 if(!allocateSurface(s.w,s.h))return JS_ThrowInternalError(c,"cached surface");
 memset(pixels,0,W*H*4);
 unsigned char *p=s.data;
 for(int y=0;y<H;y++){
 int l=p[0]+256*p[1],count=p[2]+256*p[3];p+=4;
 memcpy(pixels+4*(W*y+l),p,count*4);p+=count*4;}
 cacheHits++;return JS_TRUE;
}
static void rememberFrame(void){
 if(pendingSave<0)return;
 int i=pendingSave;pendingSave=-1;
 if(W>65535||cacheBytes>=24*1024*1024)return;
 size_t cap=(size_t)(W+1)*H*4;
 unsigned char *buf=malloc(cap),*p=buf;if(!buf)return;
 for(int y=0;y<H;y++){
 unsigned char *row=pixels+y*W*4;int l=0,r=W;
 while(l<r&&!row[l*4+3])l++;
 while(r>l&&!row[(r-1)*4+3])r--;
 int count=r-l;
 p[0]=l;p[1]=l>>8;p[2]=count;p[3]=count>>8;p+=4;
 memcpy(p,row+l*4,4*count);p+=4*count;}
 size_t bytes=p-buf;
 if(cacheBytes+bytes>24*1024*1024){free(buf);return;}
 unsigned char *z=realloc(buf,bytes);if(!z){free(buf);return;}
 frames[i]=(Saved){X,Y,W,H,z};cacheBytes+=bytes;
}
