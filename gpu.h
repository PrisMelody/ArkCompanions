// D3D11 hardware path. One dynamic vertex upload per pose; a small BGRA
// staging texture feeds the per-pixel hit-tested Win32 layered window.
#include <d3d11.h>
#include <d3dcompiler.h>
typedef struct {
 ID3D11Device *dev; ID3D11DeviceContext *ctx;
 ID3D11Texture2D *rt,*resolve,*read;
 ID3D11RenderTargetView *view;
 ID3D11ShaderResourceView *srv[5];
 ID3D11VertexShader *vs; ID3D11PixelShader *ps;
 ID3D11InputLayout *layout; ID3D11Buffer *vb;
 ID3D11SamplerState *sample; ID3D11BlendState *blend;
 ID3D11RasterizerState *raster;
 UINT w,h,cap,ms;
} Pipeline;
static Pipeline gp;
static HMODULE d3dModule,compilerModule;
static int wantGPU=0,failedGPU=0;
static HRESULT gpuError;
#define DROP(p) do{if(p){IUnknown_Release((IUnknown*)(p));(p)=NULL;}}while(0)
#define OK(x) do{HRESULT hr_=(x);if(FAILED(hr_)){gpuError=hr_;goto fail;}}while(0)
static void freeTargets(){
 if(gp.ctx)ID3D11DeviceContext_OMSetRenderTargets(gp.ctx,0,NULL,NULL);
 DROP(gp.view);DROP(gp.rt);DROP(gp.resolve);DROP(gp.read);gp.w=gp.h=0;
}
static void freeGPU(){
 if(gp.ctx)ID3D11DeviceContext_ClearState(gp.ctx);
 freeTargets();DROP(gp.vb);DROP(gp.layout);DROP(gp.vs);DROP(gp.ps);DROP(gp.srv[0]);DROP(gp.srv[1]);DROP(gp.srv[2]);DROP(gp.srv[3]);DROP(gp.srv[4]);DROP(gp.blend);DROP(gp.raster);DROP(gp.sample);DROP(gp.ctx);DROP(gp.dev);
 memset(&gp,0,sizeof gp);
 if(compilerModule)FreeLibrary(compilerModule);
 if(d3dModule)FreeLibrary(d3dModule);
 d3dModule=compilerModule=NULL;
}
static const char shader[]=
"struct V{float2 p:POSITION;float2 uv:TEXCOORD0;float4 tint:COLOR0;};"
"struct P{float4 p:SV_POSITION;float2 uv:TEXCOORD0;float4 tint:COLOR0;};"
"P vert(V v){P o;o.p=float4(v.p,0,1);o.uv=v.uv;o.tint=v.tint;return o;}"
"Texture2D tex:register(t0);SamplerState samp:register(s0);"
"float4 frag(P v):SV_TARGET{return tex.Sample(samp,v.uv)*v.tint;}";
static int startGPU(){
 ID3DBlob *vs=NULL,*ps=NULL;UINT levels=0;
 D3D_FEATURE_LEVEL features[]={D3D_FEATURE_LEVEL_11_0,D3D_FEATURE_LEVEL_10_1,D3D_FEATURE_LEVEL_10_0};
 d3dModule=LoadLibraryExW(L"d3d11.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
 compilerModule=LoadLibraryExW(L"d3dcompiler_47.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
 if(!d3dModule||!compilerModule){gpuError=E_NOINTERFACE;return 0;}
 __typeof__(&D3D11CreateDevice) createDevice=(__typeof__(&D3D11CreateDevice))GetProcAddress(d3dModule,"D3D11CreateDevice");
 __typeof__(&D3DCompile) compileShader=(__typeof__(&D3DCompile))GetProcAddress(compilerModule,"D3DCompile");
 if(!createDevice||!compileShader){gpuError=E_NOINTERFACE;return 0;}
 OK(createDevice(NULL,D3D_DRIVER_TYPE_HARDWARE,NULL,D3D11_CREATE_DEVICE_BGRA_SUPPORT|D3D11_CREATE_DEVICE_SINGLETHREADED,features,3,D3D11_SDK_VERSION,&gp.dev,NULL,&gp.ctx));
 OK(compileShader(shader,sizeof shader-1,NULL,NULL,NULL,"vert","vs_4_0",0,0,&vs,NULL));
 OK(compileShader(shader,sizeof shader-1,NULL,NULL,NULL,"frag","ps_4_0",0,0,&ps,NULL));
 #define BLOB(b) ID3D10Blob_GetBufferPointer(b),ID3D10Blob_GetBufferSize(b)
 OK(ID3D11Device_CreateVertexShader(gp.dev,ID3D10Blob_GetBufferPointer(vs),ID3D10Blob_GetBufferSize(vs),NULL,&gp.vs));
 OK(ID3D11Device_CreatePixelShader(gp.dev,ID3D10Blob_GetBufferPointer(ps),ID3D10Blob_GetBufferSize(ps),NULL,&gp.ps));
 D3D11_INPUT_ELEMENT_DESC list[]={{"POSITION",0,DXGI_FORMAT_R32G32_FLOAT,0,0,0,0},{"TEXCOORD",0,DXGI_FORMAT_R32G32_FLOAT,0,8,0,0},{"COLOR",0,DXGI_FORMAT_R32G32B32A32_FLOAT,0,16,0,0}};
 OK(ID3D11Device_CreateInputLayout(gp.dev,list,3,ID3D10Blob_GetBufferPointer(vs),ID3D10Blob_GetBufferSize(vs),&gp.layout));DROP(vs);DROP(ps);
 ID3D11Device_CheckMultisampleQualityLevels(gp.dev,DXGI_FORMAT_B8G8R8A8_UNORM,4,&levels);
 gp.ms=levels?4:1;
 D3D11_RASTERIZER_DESC rd={.FillMode=D3D11_FILL_SOLID,.CullMode=D3D11_CULL_NONE,.DepthClipEnable=TRUE,.MultisampleEnable=TRUE};
 OK(ID3D11Device_CreateRasterizerState(gp.dev,&rd,&gp.raster));
 D3D11_BLEND_DESC bd={0};
 bd.RenderTarget[0]=(D3D11_RENDER_TARGET_BLEND_DESC){TRUE,D3D11_BLEND_ONE,D3D11_BLEND_INV_SRC_ALPHA,D3D11_BLEND_OP_ADD,D3D11_BLEND_ONE,D3D11_BLEND_INV_SRC_ALPHA,D3D11_BLEND_OP_ADD,15};
 OK(ID3D11Device_CreateBlendState(gp.dev,&bd,&gp.blend));
 D3D11_SAMPLER_DESC sd={.Filter=D3D11_FILTER_MIN_MAG_MIP_LINEAR,.AddressU=D3D11_TEXTURE_ADDRESS_CLAMP,.AddressV=D3D11_TEXTURE_ADDRESS_CLAMP,.AddressW=D3D11_TEXTURE_ADDRESS_CLAMP,.MaxAnisotropy=1,.ComparisonFunc=D3D11_COMPARISON_NEVER,.MaxLOD=0};
 OK(ID3D11Device_CreateSamplerState(gp.dev,&sd,&gp.sample));
 return 1;
 fail:DROP(vs);DROP(ps);return 0;
}
static int upload(int id){
 if(!ensureAtlas(id))return 0;
 Atlas a=textures[id];ID3D11Texture2D*t=NULL;unsigned char *buf=malloc(a.w*a.h*4);
 if(!buf)return 0;
 for(int i=0;i<a.w*a.h*4;i+=4){int alpha=buf[i+3]=a.px[i+3];for(int j=0;j<3;j++)buf[i+j]=(a.px[i+j]*alpha+127)/255;}
 D3D11_TEXTURE2D_DESC td={a.w,a.h,1,1,DXGI_FORMAT_R8G8B8A8_UNORM,{1,0},D3D11_USAGE_IMMUTABLE,D3D11_BIND_SHADER_RESOURCE,0,0};
 D3D11_SUBRESOURCE_DATA src={buf,a.w*4,0};
 OK(ID3D11Device_CreateTexture2D(gp.dev,&td,&src,&t));
 OK(ID3D11Device_CreateShaderResourceView(gp.dev,(ID3D11Resource*)t,NULL,&gp.srv[id]));
 free(buf);DROP(t);stbi_image_free(textures[id].px);textures[id].px=NULL;return 1;
 fail:free(buf);DROP(t);return 0;
}
static int gpuDraw(float*d,int len,int id){
 if(!wantGPU||failedGPU)return 0;
 if(!gp.dev&&!startGPU())goto fail;
 if(!gp.srv[id]&&!upload(id))goto fail;
 ID3D11DeviceContext *c=gp.ctx;
 if(gp.w<W||gp.h<H){
 UINT w=high(gp.w,(W+63)&~63),h=high(gp.h,(H+63)&~63);freeTargets();gp.w=w;gp.h=h;
 D3D11_TEXTURE2D_DESC td={w,h,1,1,DXGI_FORMAT_B8G8R8A8_UNORM,{gp.ms,0},D3D11_USAGE_DEFAULT,D3D11_BIND_RENDER_TARGET,0,0};
 OK(ID3D11Device_CreateTexture2D(gp.dev,&td,NULL,&gp.rt));
 OK(ID3D11Device_CreateRenderTargetView(gp.dev,(ID3D11Resource*)gp.rt,NULL,&gp.view));
 td.SampleDesc.Count=1;td.BindFlags=0;
 if(gp.ms>1)OK(ID3D11Device_CreateTexture2D(gp.dev,&td,NULL,&gp.resolve));
 td.Usage=D3D11_USAGE_STAGING;td.CPUAccessFlags=D3D11_CPU_ACCESS_READ;
 OK(ID3D11Device_CreateTexture2D(gp.dev,&td,NULL,&gp.read));
 }
 if(gp.cap<len*8||!gp.vb){
 DROP(gp.vb);gp.cap=(len*8+65535)&~65535;
 D3D11_BUFFER_DESC desc={gp.cap,D3D11_USAGE_DYNAMIC,D3D11_BIND_VERTEX_BUFFER,D3D11_CPU_ACCESS_WRITE,0,0};
 OK(ID3D11Device_CreateBuffer(gp.dev,&desc,NULL,&gp.vb));}
 D3D11_MAPPED_SUBRESOURCE m;
 OK(ID3D11DeviceContext_Map(c,(ID3D11Resource*)gp.vb,0,D3D11_MAP_WRITE_DISCARD,0,&m));
 float *out=m.pData;UINT count=0;
 for(int i=0;i<len;){int n=d[i];float *col=d+i+1;i+=5;
 for(int j=0;j<n;j++,i+=4){*out++=(d[i]-X)*2/W-1;*out++=1-(d[i+1]-Y)*2/H;*out++=d[i+2];*out++=d[i+3];
 for(int z=0;z<3;z++)*out++=col[z]*col[3];*out++=col[3];count++;}}
 ID3D11DeviceContext_Unmap(c,(ID3D11Resource*)gp.vb,0);
 FLOAT zero[4]={0};UINT stride=32,offset=0;D3D11_VIEWPORT vp={0,0,W,H,0,1};
 ID3D11DeviceContext_ClearRenderTargetView(c,gp.view,zero);
 ID3D11DeviceContext_OMSetRenderTargets(c,1,&gp.view,NULL);
 ID3D11DeviceContext_OMSetBlendState(c,gp.blend,NULL,~0u);
 ID3D11DeviceContext_RSSetState(c,gp.raster);ID3D11DeviceContext_RSSetViewports(c,1,&vp);
 ID3D11DeviceContext_IASetInputLayout(c,gp.layout);ID3D11DeviceContext_IASetVertexBuffers(c,0,1,&gp.vb,&stride,&offset);
 ID3D11DeviceContext_IASetPrimitiveTopology(c,D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
 ID3D11DeviceContext_VSSetShader(c,gp.vs,NULL,0);ID3D11DeviceContext_PSSetShader(c,gp.ps,NULL,0);
 ID3D11DeviceContext_PSSetShaderResources(c,0,1,&gp.srv[id]);ID3D11DeviceContext_PSSetSamplers(c,0,1,&gp.sample);
 ID3D11DeviceContext_Draw(c,count,0);
 ID3D11DeviceContext_OMSetRenderTargets(c,0,NULL,NULL);
 ID3D11Resource *source=(ID3D11Resource*)gp.rt;
 if(gp.ms>1){ID3D11DeviceContext_ResolveSubresource(c,(ID3D11Resource*)gp.resolve,0,source,0,DXGI_FORMAT_B8G8R8A8_UNORM);source=(ID3D11Resource*)gp.resolve;}
 D3D11_BOX box={0,0,0,W,H,1};
 ID3D11DeviceContext_CopySubresourceRegion(c,(ID3D11Resource*)gp.read,0,0,0,0,source,0,&box);
 OK(ID3D11DeviceContext_Map(c,(ID3D11Resource*)gp.read,0,D3D11_MAP_READ,0,&m));
 for(int i=0;i<H;i++)memcpy(pixels+i*W*4,(char*)m.pData+i*m.RowPitch,W*4);
 ID3D11DeviceContext_Unmap(c,(ID3D11Resource*)gp.read,0);return 1;
 fail:failedGPU=1;freeGPU();return 0;
}
