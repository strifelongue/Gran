// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

sealed class Accel411 {
 const string dll="GranEdge417.dll";
 [DllImport("kernel32",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr LoadLibraryW(string path);
 [DllImport(dll)] static extern IntPtr New411();
 [DllImport(dll)] static extern void Del411(IntPtr j);
 [DllImport(dll)] static extern void Cancel411(IntPtr j);
 [DllImport(dll)] static extern int Stage411(IntPtr j);
 [DllImport(dll)] static extern long Run411(IntPtr j,IntPtr input,long n,double[] a,int up,int nt,int res);
 [DllImport(dll)] static extern long Step003(IntPtr j,IntPtr input,long n,double[] a,int up,int nt,int res);
 [DllImport(dll)] static extern long Rings417(IntPtr j,IntPtr input,long n,int nt);
 [DllImport(dll)] static extern int Copy411(IntPtr j,IntPtr output,long n);
 readonly CoreWebView2 w;
 readonly CoreWebView2Environment env;
 readonly Timer timer=new Timer(){Interval=200};
 Job active;
 class Job {
  public IntPtr ptr;
  public int id,state;
  public long count;
  public bool busy,step;
  public CoreWebView2SharedBuffer data;
  public void Clear(){if(data!=null)data.Close();data=null;}
  public void Free(){Clear();if(ptr!=IntPtr.Zero)Del411(ptr);ptr=IntPtr.Zero;}
 }
 public Task Ready=Task.FromResult(0);
 public Accel411(CoreWebView2 web, CoreWebView2Environment environment){
  w=web;env=environment;
  if(LoadLibraryW(Path.Combine(Boot.assets,dll))==IntPtr.Zero)return;
  w.WebMessageReceived+=Message;
  timer.Tick+=(s,e)=>{var j=active;if(j!=null&&j.busy)Send(j,"stage:"+Stage411(j.ptr));};
  Ready=w.AddScriptToExecuteOnDocumentCreatedAsync("window.accel411="+Environment.ProcessorCount+";");
 }
 void Send(Job j,string msg){
  if(active==j)try{w.PostWebMessageAsString("obj411:"+j.id+":"+msg);}catch{}
 }
 void Share(Job j,string key,bool writable){
  w.PostSharedBufferToScript(j.data,writable?CoreWebView2SharedBufferAccess.ReadWrite:CoreWebView2SharedBufferAccess.ReadOnly,
   "{\"job411\":"+j.id+",\"kind\":\""+key+"\"}");
 }
 public void Stop(){
  timer.Stop();var j=active;active=null;
  if(j==null)return;
  if(j.ptr!=IntPtr.Zero)Cancel411(j.ptr);if(!j.busy)j.Free();
 }
 async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
  if(e.Source!="https://gran.example/gran.html")return;
  string msg;
  try{msg=e.TryGetWebMessageAsString();}catch{return;}
  if(msg==null||!msg.StartsWith("obj411:"))return;
  var a=msg.Split(':');int id;
  if(a.Length<3||!int.TryParse(a[1],out id))return;
  string cmd=a[2];Job j=active;bool owner=false;
  try{
   if(cmd=="start"||cmd=="step"){
    Stop();j=new Job(){id=id,step=cmd=="step"};active=j;j.ptr=New411();if(j.ptr==IntPtr.Zero)throw new OutOfMemoryException();
    j.count=long.Parse(a[3]);if(j.count<1)throw new InvalidDataException();
    j.data=env.CreateSharedBuffer(checked((ulong)j.count*(cmd=="step"?80UL:72UL)+64));j.state=1;
    Share(j,"mesh",true);return;
   }
   if(j==null||j.id!=id)return;
   if(cmd=="stop"){Stop();return;}
   if(j.busy)return;
   if((cmd=="run"||cmd=="rings")&&j.state==1){
    var values=new double[8];Marshal.Copy(j.data.Buffer,values,0,8);
    foreach(double x in values)if(double.IsNaN(x)||double.IsInfinity(x)||Math.Abs(x)>65536)throw new InvalidDataException();
    int nt=Math.Max(1,Math.Min(Environment.ProcessorCount,(int)values[6])),res=values[7]>0?4096:0;
    var addr=IntPtr.Add(j.data.Buffer,64);
    owner=j.busy=true;timer.Start();
    long n=await Task.Run(()=>cmd=="rings"?Rings417(j.ptr,addr,j.count,nt):j.step?Step003(j.ptr,addr,j.count,values,(int)values[5],nt,res):Run411(j.ptr,addr,j.count,values,(int)values[5],nt,res));
    if(active!=j)return;
    timer.Stop();j.Clear();if(n<=0)throw new InvalidDataException();
    Send(j,"stage:"+Stage411(j.ptr));
    j.data=env.CreateSharedBuffer(checked((ulong)n*8));addr=j.data.Buffer;
    int success=await Task.Run(()=>Copy411(j.ptr,addr,n));
    if(active!=j)return;
    if(success!=1)throw new InvalidDataException();
    j.state=2;Share(j,"lines",false);
   }
  }catch(Exception ex){Diagnostic454.Error("Bridge",ex);
   Boot.Log(ex.ToString());if(j!=null&&active==j){Send(j,"error");Stop();}
  }finally{
   if(owner){j.busy=false;if(active!=j)j.Free();}
  }
 }
}

