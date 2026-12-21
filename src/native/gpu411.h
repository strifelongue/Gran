// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
#include <d3d11.h>
#include <d3dcompiler.h>
#include <wrl/client.h>
#pragma comment(lib,"d3d11.lib")
#pragma comment(lib,"d3dcompiler.lib")
using Microsoft::WRL::ComPtr;
struct HintMap{
 int size=0;
 std::vector<unsigned> pixels;
 char device[128]={};
 unsigned get(double x,double y)const{
  if(!size||!(x>=0&&y>=0&&x<3200&&y<3200))return 0;
  return pixels[size_t(int(y*(size/3200.0)))*size+int(x*(size/3200.0))];
 }
 // IDs are hints only. Candidates are always re-tested in double precision.
 void render(const Tri* t,size_t n,int res,const std::atomic<bool>& cancel){
  auto ok=[](HRESULT h){if(FAILED(h))throw h;};
  ComPtr<ID3D11Device>d;ComPtr<ID3D11DeviceContext>c;
  D3D_FEATURE_LEVEL f=D3D_FEATURE_LEVEL_11_0;
  ok(D3D11CreateDevice(nullptr,D3D_DRIVER_TYPE_HARDWARE,nullptr,0,&f,1,D3D11_SDK_VERSION,&d,nullptr,&c));
  ComPtr<IDXGIDevice>dx;ok(d.As(&dx));ComPtr<IDXGIAdapter>ad;ok(dx->GetAdapter(&ad));
  DXGI_ADAPTER_DESC desc={};ok(ad->GetDesc(&desc));
  if(desc.VendorId==0x1414)throw E_FAIL;
  WideCharToMultiByte(CP_UTF8,0,desc.Description,-1,device,sizeof device,nullptr,nullptr);
  const char shader[]=R"(
   struct V{float4 p:SV_Position;nointerpolation uint id:TEXCOORD0;};
   V vs(float3 p:POSITION,uint id:INDEX){V o;o.p=float4(p.xy*float2(1./1600,-1./1600)+float2(-1,1),p.z,1);o.id=id;return o;}
   uint ps(V v):SV_Target{return v.id;}
  )";
  ComPtr<ID3DBlob>v,p;
  ok(D3DCompile(shader,sizeof shader-1,nullptr,nullptr,nullptr,"vs","vs_5_0",0,0,&v,nullptr));
  ok(D3DCompile(shader,sizeof shader-1,nullptr,nullptr,nullptr,"ps","ps_5_0",0,0,&p,nullptr));
  ComPtr<ID3D11VertexShader>vs;ComPtr<ID3D11PixelShader>ps;
  ok(d->CreateVertexShader(v->GetBufferPointer(),v->GetBufferSize(),nullptr,&vs));
  ok(d->CreatePixelShader(p->GetBufferPointer(),p->GetBufferSize(),nullptr,&ps));
  D3D11_INPUT_ELEMENT_DESC elems[]={{"POSITION",0,DXGI_FORMAT_R32G32B32_FLOAT,0,0,D3D11_INPUT_PER_VERTEX_DATA,0},{"INDEX",0,DXGI_FORMAT_R32_UINT,0,12,D3D11_INPUT_PER_VERTEX_DATA,0}};
  ComPtr<ID3D11InputLayout>layout;ok(d->CreateInputLayout(elems,2,v->GetBufferPointer(),v->GetBufferSize(),&layout));
  D3D11_TEXTURE2D_DESC td={UINT(res),UINT(res),1,1,DXGI_FORMAT_R32_UINT,{1,0},D3D11_USAGE_DEFAULT,D3D11_BIND_RENDER_TARGET};
  ComPtr<ID3D11Texture2D>color,z,copy;ok(d->CreateTexture2D(&td,nullptr,&color));
  ComPtr<ID3D11RenderTargetView>rt;ok(d->CreateRenderTargetView(color.Get(),nullptr,&rt));
  td.BindFlags=D3D11_BIND_DEPTH_STENCIL;td.Format=DXGI_FORMAT_D32_FLOAT;ok(d->CreateTexture2D(&td,nullptr,&z));
  ComPtr<ID3D11DepthStencilView>ds;ok(d->CreateDepthStencilView(z.Get(),nullptr,&ds));
  td.Format=DXGI_FORMAT_R32_UINT;td.BindFlags=0;td.CPUAccessFlags=D3D11_CPU_ACCESS_READ;td.Usage=D3D11_USAGE_STAGING;ok(d->CreateTexture2D(&td,nullptr,&copy));
  D3D11_RASTERIZER_DESC rd={D3D11_FILL_SOLID,D3D11_CULL_NONE};rd.DepthClipEnable=TRUE;
  ComPtr<ID3D11RasterizerState>rs;ok(d->CreateRasterizerState(&rd,&rs));
  D3D11_VIEWPORT vp={0,0,float(res),float(res),0,1};float black[4]={};
  c->RSSetState(rs.Get());c->RSSetViewports(1,&vp);c->OMSetRenderTargets(1,rt.GetAddressOf(),ds.Get());
  c->ClearRenderTargetView(rt.Get(),black);c->ClearDepthStencilView(ds.Get(),D3D11_CLEAR_DEPTH,1,0);
  c->VSSetShader(vs.Get(),nullptr,0);c->PSSetShader(ps.Get(),nullptr,0);
  c->IASetInputLayout(layout.Get());c->IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);
  struct Vertex{float x,y,z;unsigned id;};const unsigned chunk=65536;
  D3D11_BUFFER_DESC bd={chunk*3*sizeof(Vertex),D3D11_USAGE_DYNAMIC,D3D11_BIND_VERTEX_BUFFER,D3D11_CPU_ACCESS_WRITE};
  ComPtr<ID3D11Buffer>vb;ok(d->CreateBuffer(&bd,nullptr,&vb));UINT stride=16,off=0;
  c->IASetVertexBuffers(0,1,vb.GetAddressOf(),&stride,&off);
  double lo=1e300,hi=-lo;
  for(size_t i=0;i<n;++i)for(auto a:t[i].p){lo=std::min(lo,a.z);hi=std::max(hi,a.z);}
  double k=.98/std::max(hi-lo,1e-12);
  D3D11_MAPPED_SUBRESOURCE m={};
  for(size_t i=0;i<n&&!cancel;i+=chunk){
   size_t end=std::min(n,i+chunk);
   ok(c->Map(vb.Get(),0,D3D11_MAP_WRITE_DISCARD,0,&m));auto ptr=(Vertex*)m.pData;
   for(size_t j=i;j<end;++j)for(auto a:t[j].p)*ptr++={float(a.x),float(a.y),float(.01+(hi-a.z)*k),unsigned(j+1)};
   c->Unmap(vb.Get(),0);c->Draw(UINT(3*(end-i)),0);
  }
  if(cancel)return;
  c->CopyResource(copy.Get(),color.Get());
  pixels.resize(size_t(res)*res);
  ok(c->Map(copy.Get(),0,D3D11_MAP_READ,0,&m));
  for(int j=0;j<res;++j)memcpy(&pixels[j*res],(unsigned char*)m.pData+j*m.RowPitch,res*4);
  c->Unmap(copy.Get(),0);size=res;
 }
};
