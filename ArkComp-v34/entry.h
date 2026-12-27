// The clip contains indexed rig vertices in model coordinates, not screen pixels.
extern unsigned char entryData[],entryEnd[];
static JSValue unpackEntry(JSContext*c,JSValueConst self,int argc,JSValueConst*args){
 size_t cap;float *out=(float*)JS_GetArrayBuffer(c,&cap,args[0]);int frame;double x,y,k;
 JS_ToInt32(c,&frame,args[1]);JS_ToFloat64(c,&x,args[2]);JS_ToFloat64(c,&y,args[3]);JS_ToFloat64(c,&k,args[4]);
 if(!out||frame<0||frame>=240)goto fail;
 uint32_t a,b;memcpy(&a,entryData+4*frame,4);memcpy(&b,entryData+4*frame+4,4);
 if(a>b||b>(size_t)(entryEnd-entryData)||(a|b)&1)goto fail;
 const uint16_t*p=(const uint16_t*)(entryData+a),*end=(const uint16_t*)(entryData+b);
 size_t n=0;
 while(p<end){
  if(end-p<6)goto fail;
  unsigned nv=*p++,nt=*p++;
  if(nt%3||end-p<4+nv*4+nt||n+5+4*nt>cap/4)goto fail;
  out[n++]=nt;for(int i=0;i<4;i++)out[n++]=*p++/65535.f;
  const uint16_t *v=p;p+=nv*4;
  for(unsigned i=0;i<nt;i++){
   unsigned j=*p++;if(j>=nv)goto fail;
   const uint16_t *t=v+j*4;
   out[n++]=x+(int16_t)t[0]*k/16.;out[n++]=y-(int16_t)t[1]*k/16.;
   out[n++]=t[2]/65535.f;out[n++]=t[3]/65535.f;
  }
 }
 return JS_NewInt32(c,n);
 fail:return JS_ThrowRangeError(c,"entrance frame");
}
