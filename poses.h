// Read immutable little-endian pose tables embedded by assets.S.
extern unsigned char poses72[],poses72End[];
// Optional additive blend targets. Match by mesh identity, never by draw order.
typedef struct {const uint16_t *v[512];double gain;} PoseDelta;
static int readDelta(PoseDelta *dst,const uint32_t *tab,size_t nm,size_t nf,int frame,size_t bytes){
 if(frame<0||frame>=nf||nm>512)return 0;
 uint32_t a=tab[nm+frame],b=tab[nm+frame+1];
 if(a>b||b>bytes||((a|b)&1))return 0;
 const uint16_t *p=(const uint16_t*)(poses72+a),*end=(const uint16_t*)(poses72+b);
 while(p<end){
  if(end-p<2)return 0;
  unsigned id=*p++;p++;
  if(id>=nm||tab[id]>bytes-4||(tab[id]&1))return 0;
  unsigned count=2*(*(const uint16_t*)(poses72+tab[id]));
  if(end-p<count)return 0;
  dst->v[id]=p;p+=count;
 }
 return 1;
}
static JSValue unpackPose(JSContext*c,JSValueConst self,int argc,JSValueConst*args){
 if(argc<5)return JS_ThrowRangeError(c,"pose arguments");
 size_t cap,bytes=poses72End-poses72;
 float*out=(float*)JS_GetArrayBuffer(c,&cap,args[0]);int frame;double x,y,k;
 JS_ToInt32(c,&frame,args[1]);JS_ToFloat64(c,&x,args[2]);JS_ToFloat64(c,&y,args[3]);JS_ToFloat64(c,&k,args[4]);
 if(!out||bytes<12||frame<0)goto fail;
 const uint32_t*tab=(const uint32_t*)poses72;
 size_t nm=tab[0],nf=tab[1],n=0;
 if(nm+nf+3>bytes/4||frame>=nf)goto fail;
 tab+=2;
 PoseDelta mix[3]={0};int count=0;
 for(int j=5;j+1<argc&&count<3;j+=2){
  int other;double gain;
  JS_ToInt32(c,&other,args[j]);JS_ToFloat64(c,&gain,args[j+1]);
  if(!gain)continue;
  if(!isfinite(gain)||fabs(gain)>1.01||!readDelta(&mix[count],tab,nm,nf,other,bytes))goto fail;
  mix[count++].gain=gain;
 }
 uint32_t a=tab[nm+frame],b=tab[nm+frame+1];
 if(a>b||b>bytes||((a|b)&1))goto fail;
 const uint16_t*p=(const uint16_t*)(poses72+a),*end=(const uint16_t*)(poses72+b);
 while(p<end){
  if(end-p<2)goto fail;
  unsigned id=*p++,alpha=*p++;
  if(id>=nm)goto fail;
  a=tab[id];b=tab[id+1];
  if(a>b||b>bytes||((a|b)&1)||b-a<4)goto fail;
  const uint16_t*uv=(const uint16_t*)(poses72+a);
  unsigned nv=*uv++,nt=*uv++;
  if(nt%3||4+nv*4+nt*2!=b-a||end-p<nv*2||n+5+4*nt>cap/4)goto fail;
  const uint16_t*tri=uv+2*nv;
  out[n++]=nt;out[n++]=1;out[n++]=1;out[n++]=1;out[n++]=alpha/65535.f;
  for(unsigned j=0;j<nt;j++){
   unsigned i=2*tri[j];if(i>=2*nv)goto fail;
   const int px=(int16_t)p[i],py=(int16_t)p[i+1];
   double dx=px,dy=py;
   for(int q=0;q<count;q++){
    const uint16_t*v=mix[q].v[id];if(!v)continue;
    dx+=mix[q].gain*((int16_t)v[i]-px);dy+=mix[q].gain*((int16_t)v[i+1]-py);
   }
   out[n++]=x+dx*k/16.;out[n++]=y-dy*k/16.;
   out[n++]=uv[i]/65535.f;out[n++]=uv[i+1]/65535.f;
  }
  p+=nv*2;
 }
 return JS_NewInt32(c,n);
 fail:return JS_ThrowRangeError(c,"AV73 pose");
}
