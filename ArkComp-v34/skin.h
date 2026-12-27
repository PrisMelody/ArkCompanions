// Apply the model's original weights and emit the same interleaved vertices
// as the JavaScript reference, avoiding a JS allocation for every vertex.
static JSValue skinPart(JSContext*c,JSValueConst self,int argc,JSValueConst*args){
 size_t cap,sz,ms,cs;int off;
 float*out=(float*)JS_GetArrayBuffer(c,&cap,args[0]);JS_ToInt32(c,&off,args[1]);
 double*src=(double*)JS_GetArrayBuffer(c,&sz,args[2]),*mat=(double*)JS_GetArrayBuffer(c,&ms,args[3]),*ctl=(double*)JS_GetArrayBuffer(c,&cs,args[4]);
 if(!out||!src||!mat||!ctl||sz<16||cs<19*8||off<0)goto fail;
 int n=src[0],nt=src[1],at=2;
 if(n<1||n>16384||nt<0||nt%3||nt>250000||(size_t)off+nt*4+5>cap/4)goto fail;
 static float v[16384][4];
 for(int j=0;j<n;j++){
   if(at+3>sz/8)goto fail;
   double u=src[at++],vv=src[at++],x=0,y=0;int count=src[at++];
   if(count<0||count>512||at+4*count>sz/8)goto fail;
   for(int k=0;k<count;k++){
    int index=src[at++];if(index<0||index>=ms/32)goto fail;
    double *m=mat+4*index,a=src[at++],b=src[at++],w=src[at++];
    x+=(m[0]*a-m[1]*b+m[2])*w;y+=(m[1]*a+m[0]*b+m[3])*w;
   }
   if(ctl[3]){
    int hi=ctl[4];if(hi<0||hi>=ms/32)goto fail;double*m=mat+4*hi;
    double loc=(x-m[2])*m[0]+(y-m[3])*m[1]-7;
    double dy=ctl[3]==1?ctl[5]*(loc<0?18+(loc+105)*.13:-3):ctl[6]*fmin(6,loc*loc*.012);
    x-=m[1]*dy;y+=m[0]*dy;
   }
   y=-y;
   if(ctl[7]){
    if(ctl[13] && vv*3280-(ctl[6]>.36?1520:1158)>161){vv+=10.0/3280;y+=11;}
    if(ctl[12]){double f=fmin(1,fmax(0,(y+790)/310));f=f*f*(3-2*f);x+=f*ctl[12];y-=5*f;}
    double old=x;x=ctl[7]*(ctl[8]+old*ctl[10]-(y+800)*ctl[11]);y=ctl[9]+old*ctl[11]+(y+800)*ctl[10];
    u+=ctl[13];vv+=ctl[14];
   }
   v[j][0]=ctl[0]+x*ctl[2];v[j][1]=ctl[1]+y*ctl[2];v[j][2]=u;v[j][3]=vv;
 }
 if(at+nt>sz/8)goto fail;
 out[off++]=nt;for(int i=0;i<4;i++)out[off++]=1;
 for(int i=0;i<nt;i++){int ind=src[at++];if(ind<0||ind>=n)goto fail;memcpy(out+off,v[ind],16);off+=4;}
 return JS_NewInt32(c,off);
 fail:return JS_ThrowRangeError(c,"invalid mesh");
}
