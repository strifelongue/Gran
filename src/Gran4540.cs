// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly: AssemblyTitle("Грань — Аксонометрия")]
[assembly: AssemblyProduct("Грань")]
[assembly: AssemblyVersion("0.1.2.0")]
class Boot {
    public static bool test,agent49,hidden49;
    public static string root, assets;
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    public static void Log(string msg) { if(test) File.AppendAllText(Path.Combine(Environment.CurrentDirectory,"selftest.log"),msg+"\r\n"); }
    public static void Fail(Exception ex){
        Splash456.Finish();
        Diagnostic454.Error("host",ex);Log(ex.ToString()); Environment.ExitCode=1;
        if(!test) MessageBox.Show("Проверьте установку Microsoft Edge WebView2 Runtime и доступ к локальным файлам.\r\n"+ex.Message,"Грань");
    }
    [STAThread] static void Main(string[] args){
        agent49=args.Length>0&&args[0]=="--mcp"&&Console.IsInputRedirected&&Console.IsOutputRedirected;
        hidden49=agent49&&Array.IndexOf(args,"--show")<0;
        test=args.Length>0 && args[0]=="--smoke";
        try{
            SetProcessDPIAware(); Application.EnableVisualStyles();
            root=test?Path.Combine(Environment.CurrentDirectory,"wvtest"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GranStudio");
            Diagnostic454.Install();Assembly a=Assembly.GetExecutingAssembly();
            if(agent49)root=Path.Combine(root,"MCP");
            if(!test&&!agent49&&!ProjectLaunch.Start(args))return;
            if(!test && !agent49 && Array.IndexOf(args,"--no-splash")<0)Splash456.Begin();
            assets=Path.Combine(root,a.ManifestModule.ModuleVersionId.ToString("N"));
            Directory.CreateDirectory(assets);
            foreach(string k in a.GetManifestResourceNames()){
                if(k=="splash.png")continue;
                string p=Path.Combine(assets,k);
                using(var stream=a.GetManifestResourceStream(k)){
                    if(File.Exists(p)&&new FileInfo(p).Length==stream.Length){
                        using(var hash=System.Security.Cryptography.SHA256.Create())
                        using(var cached=File.OpenRead(p))
                            if(Convert.ToBase64String(hash.ComputeHash(stream))==Convert.ToBase64String(hash.ComputeHash(cached)))continue;
                        stream.Position=0;
                    }
                    using(var output=File.Create(p))stream.CopyTo(output);
                }
            }
            AppDomain.CurrentDomain.AssemblyResolve+=(s,e)=>{
                string name=new AssemblyName(e.Name).Name;
                if(Array.IndexOf(new string[]{"ACadSharp","System.Memory","System.Buffers","System.Numerics.Vectors","System.Runtime.CompilerServices.Unsafe"},name)<0)if(name!="Microsoft.Web.WebView2.Core"&&name!="Microsoft.Web.WebView2.WinForms")return null;
                return Assembly.LoadFrom(Path.Combine(assets,name+".dll"));
            };
            Log("Extract OK"); Run();
        }catch(Exception e){Fail(e);}
        finally{Splash456.Finish();ProjectLaunch.Stop();}
    }
    [MethodImpl(MethodImplOptions.NoInlining)] static void Run(){ if(test||agent49)Application.Run(new Studio());else Application.Run(new Workbench442()); }
}
partial class Studio:Form {
    WebView2 view=new WebView2();
    Recovery430 recovery;
    bool confirmed=false,checking=false;
    const string home="https://gran.example/gran.html";
    public Studio(Workbench442 parent=null){
        host442=parent;
        Text="Грань   /   Аксонометрия     0.1.2"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Width=1420; Height=900; MinimumSize=new Size(930,640);
        if(Boot.test||Boot.hidden49){StartPosition=FormStartPosition.Manual;Location=new Point(-16000,-16000);ShowInTaskbar=false;}
        else if(parent==null)WindowState=FormWindowState.Maximized;
        Controls.Add(view);view.Dock=DockStyle.Fill;
        if(parent!=null){
            TopLevel=false;FormBorderStyle=FormBorderStyle.None;MinimumSize=Size.Empty;Dock=DockStyle.Fill;
            Load+=Ready;
        }else Shown+=Ready; FormClosing+=ClosingStudio;
    }
    async void ClosingStudio(object sender,FormClosingEventArgs e){
        if(saving&&!Boot.test){e.Cancel=true;return;}if(confirmed||Boot.test||view.CoreWebView2==null||e.CloseReason!=CloseReason.UserClosing)return;
        e.Cancel=true;if(checking)return; checking=true;
        try{
            await Task.Yield();
            string dirty=await view.ExecuteScriptAsync("typeof changed!='undefined' && (changed||!!window.dirty29)");
            if(dirty=="false"||MessageBox.Show(this,English?"Close project without saving changes?":"Закрыть проект без сохранения изменений?",English?"Gran":"Грань",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes){if(recovery!=null && (dirty=="false"||dirty=="true"))recovery.Clean();confirmed=true;Close();}
        }catch{confirmed=true;Close();}finally{checking=false;}
    }
    async void Ready(object sender,EventArgs e){
        try {
            if(shared442==null){
                CoreWebView2Environment.SetLoaderDllFolderPath(Boot.assets);
                shared442=CoreWebView2Environment.CreateAsync(null,Path.Combine(Boot.root,"Profile"));
            }
            var env=await shared442;
            await view.EnsureCoreWebView2Async(env);
            env416=env;var w=view.CoreWebView2;var imp56=new Import56();w.AddHostObjectToScript("import56",imp56);FormClosed+=(s56,e56)=>imp56.Reset56();
            w.SetVirtualHostNameToFolderMapping("gran.example",Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"app"),CoreWebView2HostResourceAccessKind.DenyCors);
            w.Settings.AreDefaultContextMenusEnabled=false;w.Settings.AreDevToolsEnabled=false;
            w.Settings.IsStatusBarEnabled=false;w.Settings.AreBrowserAcceleratorKeysEnabled=false;
            w.NavigationStarting+=(s,a)=>{Boot.Log(a.Uri);if(a.Uri!=home)a.Cancel=true;};
            w.NewWindowRequested+=(s,a)=>{a.Handled=true;};
            var accel=new Accel411(w,env);await accel.Ready;FormClosed+=(s,e411)=>accel.Stop();recent422=new Recent422(this,w,env);recovery=new Recovery430(w,env);w.WebMessageReceived+=Save;w.DownloadStarting+=(s,a)=>a.Cancel=true;
            if(Boot.agent49){await w.AddScriptToExecuteOnDocumentCreatedAsync("window.granAgent49=true");AttachAgent49(w);}else if(host442!=null){AttachChat51(w);Connect443(w);await Connect442(w);}else if(Boot.test) w.NavigationCompleted+=Check;
            w.ProcessFailed+=(s,p)=>{
                Diagnostic454.Write("webview "+p.ProcessFailedKind);Boot.Log("Failure "+p.ProcessFailedKind);
                if(!Boot.test&&!confirmed&&(p.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited||p.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited)){
                    confirmed=true;
                    BeginInvoke(new Action(()=>{MessageBox.Show(this,"Окно редактора WebView2 остановлено. Перезапустите Грань. Если есть копии восстановления, они появятся при запуске.","Грань");Close();}));
                }
            }; Boot.Log("WebView OK "+w.BrowserProcessId);w.Navigate(home); if(host442==null&&Boot.test){ await Task.Delay(31000);if(!IsDisposed)Close();}
        }catch(Exception ex){Boot.Fail(ex);confirmed=true;Close();}
    }
    async void Check(object s,CoreWebView2NavigationCompletedEventArgs a){
        try{
            Boot.Log("Page "+a.IsSuccess);
            await Task.Delay(1700);
            Boot.Log(await view.ExecuteScriptAsync("[document.title,document.querySelector('footer').innerText,regions.length]"));
            var cube=Path.Combine(Environment.CurrentDirectory,"cube.stp");
            if(File.Exists(cube)){
                var input=Convert.ToBase64String(File.ReadAllBytes(cube));
                await view.ExecuteScriptAsync("window.testCube455='"+input+"';void 0");
            }
            await view.ExecuteScriptAsync("selftest();void 0");
            for(int i=0;i<125;i++){
                await Task.Delay(200);
                string check=await view.ExecuteScriptAsync("doneTest");
                if(check.Length>2){Boot.Log(check);break;}
            }
        }catch(Exception ex){Boot.Fail(ex);}Close();
    }
    Recent422 recent422;
    CoreWebView2Environment env416;
    async Task<bool> Write416(FileStream file){
        var w=view.CoreWebView2;
        const int cap=1048576;
        byte[] chunk=new byte[cap];
        var buf=env416.CreateSharedBuffer(cap);
        var next=new TaskCompletionSource<string>();
        EventHandler<CoreWebView2WebMessageReceivedEventArgs> message=(s,e)=>{
            if(e.Source!=home)return;
            string cmd=e.TryGetWebMessageAsString();
            if(cmd!=null&&cmd.StartsWith("part416:"))next.TrySetResult(cmd.Substring(8));
        };
        EventHandler<CoreWebView2ProcessFailedEventArgs> broken=(s,e)=>{
            if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited||e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited)
                next.TrySetException(new IOException("Окно экспорта закрыто"));
        };
        w.WebMessageReceived+=message;
        w.ProcessFailed+=broken;
        long seedOffset=-1;
        try{
            w.PostSharedBufferToScript(buf,CoreWebView2SharedBufferAccess.ReadWrite,"{\"dxf416\":true}");
            for(;;){
                string part=await next.Task;
                await Task.Yield();
                if(part=="stop")return false;
                if(part.StartsWith("end:")){
                    ulong seed;
                    if(seedOffset<0||!ulong.TryParse(part.Substring(4),out seed)||seed==0||seed>0xffffffffffffUL)
                        throw new IOException("Некорректный счётчик объектов DXF");
                    file.Position=seedOffset;
                    var patch=System.Text.Encoding.ASCII.GetBytes(seed.ToString("X12"));
                    await file.WriteAsync(patch,0,patch.Length);
                    return true;
                }
                int len;
                if(!int.TryParse(part,out len)||len<=0||len>cap)throw new IOException("Ошибка блока DXF");
                Marshal.Copy(buf.Buffer,chunk,0,len);
                if(file.Position==0){
                    string head=System.Text.Encoding.ASCII.GetString(chunk,0,Math.Min(1024,len));
                    seedOffset=head.IndexOf("FFFFFFFFFFFF",StringComparison.Ordinal);
                    if(seedOffset<0)throw new IOException("Ошибка заголовка DXF");
                }
                await file.WriteAsync(chunk,0,len);
                next=new TaskCompletionSource<string>();
                w.PostWebMessageAsString("dxf416:next");
            }
        }finally{
            w.ProcessFailed-=broken;w.WebMessageReceived-=message;
            buf.Close();
        }
    }

    async void ResetSave(){await view.ExecuteScriptAsync("pendingData=null");} bool saving;
    async void Save(object s,CoreWebView2WebMessageReceivedEventArgs a){
        if(a.Source!=home)return;
        string message443=a.TryGetWebMessageAsString()??"";
        const string prefix="diagnostic454:";
        if(message443.StartsWith("mcp49:",StringComparison.Ordinal)||message443.StartsWith("chat51:",StringComparison.Ordinal))return;
        if(message443.StartsWith(prefix,StringComparison.Ordinal)){Diagnostic454.Receive(this,message443.Substring(prefix.Length));return;}
        // Unrelated WebView messages must not reset a pending file transfer.
        if(saving||message443.Length==0||message443.StartsWith("recent422:")||message443.StartsWith("obj411:")||message443.StartsWith("part416:"))return;
        if(message443.StartsWith("tabs442:",StringComparison.Ordinal)||message443.StartsWith(Prefix443,StringComparison.Ordinal))return;
        try{if((a.TryGetWebMessageAsString()??"").StartsWith("recover430:",StringComparison.Ordinal))return;}catch{return;}
        saving=true;string tmp=null;bool stream416=false,zip417=false;string result416="cancel";
        try{
            bool quick=message443.StartsWith("quick5:",StringComparison.Ordinal);
            string raw=quick?message443.Substring(7):message443;
            if(quick&&!raw.EndsWith(".gran",StringComparison.OrdinalIgnoreCase))return;
            if(raw.StartsWith("zip417:")){zip417=stream416=true;raw=raw.Substring(7);if(!raw.EndsWith(".zip"))throw new IOException("ZIP");}
            else if(raw.StartsWith("dxf416:")){stream416=true;raw=raw.Substring(7);if(!raw.EndsWith(".dxf"))throw new IOException("DXF");}string file=Path.GetFileName(raw),ext=Path.GetExtension(file).ToLowerInvariant(),target=null;
            if(!zip417&&ext!=".png"&&ext!=".svg"&&ext!=".pdf"&&ext!=".gran"&&ext!=".clip"&&ext!=".dxf")return;
            await Task.Yield();
            if(ext==".clip"){
                using(var stream=new MemoryStream()){
                    await WriteData(stream);
                    stream.Position=0;
                    using(var bitmap=new Bitmap(stream)){
                        var obj=new DataObject();
                        stream.Position=0;obj.SetData("PNG",false,stream);
                        obj.SetData(DataFormats.Bitmap,true,bitmap);
                        Clipboard.SetDataObject(obj,true,5,120);
                    }
                }
                await view.ExecuteScriptAsync("saved('clip')");
                return;
            }
            // Only the active document supplies the destination. Never accept a path from JS.
            if(quick&&File442!=null&&File.Exists(File442)&&String.Equals(Path.GetExtension(File442),".gran",StringComparison.OrdinalIgnoreCase)){
                target=File442;
                if(host442!=null&&host442.FindFile(target,this)!=null)
                    throw new IOException("Проект уже открыт в другой вкладке.");
            }
            else if(Boot.agent49&&reply49!=null&&(ext==".pdf"||ext==".dxf")){
                if(agentOutput49!=null)throw new IOException("Export already in progress");
                target=agentOutput49=Path.Combine(Boot.root,Guid.NewGuid().ToString("N")+ext);
            }
            else if(Boot.test)target=Path.Combine(Boot.root,"smoke"+ext);
            else using(var dialog=new SaveFileDialog()){
                dialog.FileName=file;dialog.AddExtension=true;dialog.OverwritePrompt=true;dialog.Filter=(English?(zip417?"DXF archive":ext==".gran"?"Gran project":"Illustration "+ext.ToUpperInvariant().Substring(1)):zip417?"Архив с чертежом DXF":ext==".gran"?"Проект Грань":"Иллюстрация "+ext.ToUpperInvariant().Substring(1))+"|*"+ext;
                dialog.DefaultExt=ext.Substring(1);
                if(dialog.ShowDialog(TopLevelControl)!=DialogResult.OK){await view.ExecuteScriptAsync("status('Сохранение отменено')");return;}
                target=dialog.FileName;
                if(ext==".gran"&&host442!=null&&host442.FindFile(target,this)!=null)
                    throw new IOException("Этот файл уже открыт в другой вкладке. Выберите другое имя.");
                if(!target.EndsWith(ext,StringComparison.OrdinalIgnoreCase))throw new IOException("Ожидается расширение "+ext);
            }
            tmp=Path.Combine(Path.GetDirectoryName(target),"."+Guid.NewGuid().ToString("N")+".tmp");
            using(var output=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write)){
                if(ext==".pdf" && (await view.ExecuteScriptAsync("!!window.albumPDF36"))=="true"){
    var core36=view.CoreWebView2;
    if(File442!=null)await view.ExecuteScriptAsync("document.title="+json442.Serialize(Path.GetFileNameWithoutExtension(File442)));
    string meta=await core36.CallDevToolsProtocolMethodAsync("Page.printToPDF",
        @"{""preferCSSPageSize"":true,""printBackground"":true,""displayHeaderFooter"":false,""marginTop"":0,""marginBottom"":0,""marginLeft"":0,""marginRight"":0,""transferMode"":""ReturnAsStream""}");
    var parser=new System.Web.Script.Serialization.JavaScriptSerializer();
    var dict=parser.Deserialize<System.Collections.Generic.Dictionary<string,object>>(meta);
    string handle=parser.Serialize((string)dict["stream"]);
    Task closing417=null;
    try{
        for(;;){
            var chunk=await core36.CallDevToolsProtocolMethodAsync("IO.read","{\"handle\":"+handle+",\"size\":524288}");
            var result=parser.Deserialize<System.Collections.Generic.Dictionary<string,object>>(chunk);
            var data=(string)result["data"];
            var bytes=result.ContainsKey("base64Encoded")&&(bool)result["base64Encoded"]?Convert.FromBase64String(data):System.Text.Encoding.UTF8.GetBytes(data);
            if(output.Position==0&&(bytes.Length<5||System.Text.Encoding.ASCII.GetString(bytes,0,5)!="%PDF-"))throw new IOException("Некорректный PDF");
            await output.WriteAsync(bytes,0,bytes.Length);
            if((bool)result["eof"])break;
        }
    }finally{closing417=core36.CallDevToolsProtocolMethodAsync("IO.close","{\"handle\":"+handle+"}");}

    await closing417;

}else if(stream416){
                    if(!await Write416(output))return;
                }else await WriteData(output);
            }
            if(zip417){
                string archive=tmp+".zip",src=tmp;
                try{
                    await Task.Run(()=>{
                        using(var os=new FileStream(archive,FileMode.CreateNew,FileAccess.Write))
                        using(var zip=new System.IO.Compression.ZipArchive(os,System.IO.Compression.ZipArchiveMode.Create))
                        using(var entry=zip.CreateEntry(Path.GetFileNameWithoutExtension(target)+".dxf",System.IO.Compression.CompressionLevel.Optimal).Open())
                        using(var data=File.OpenRead(src))data.CopyTo(entry,262144);
                    });
                    File.Delete(src);tmp=archive;archive=null;
                }finally{if(archive!=null&&File.Exists(archive))File.Delete(archive);}
            }
            if(File.Exists(target))File.Replace(tmp,target,null);else File.Move(tmp,target);
            tmp=null;Boot.Log("Save OK "+ext);if(ext==".gran"){recent422.Remember(target);if(host442!=null)host442.Update442();}if(stream416){result416="ok:"+new FileInfo(target).Length;return;}
            await view.ExecuteScriptAsync("window.pdfResult417=true;saved('"+ext.Substring(1)+"')");
        }catch(Exception ex){
            Diagnostic454.Error("save",ex);Boot.Log(ex.ToString());if(stream416)result416="error:"+ex.Message;else if(!Boot.test&&!Boot.agent49)MessageBox.Show(this,ex.Message,"Не удалось сохранить файл");
        }finally{
            saving=false;
            if(tmp!=null&&File.Exists(tmp))try{File.Delete(tmp);}catch{}
            if(!view.IsDisposed){if(stream416)view.CoreWebView2.PostWebMessageAsString("dxf416:"+result416);else ResetSave();}
        }
    }

    async Task WriteData(Stream output){
            long len=long.Parse(await view.ExecuteScriptAsync("pendingData.length"));
            {
                for(long i=0;i<len;i+=786432){
                    string data=await view.ExecuteScriptAsync("b64(pendingData.subarray("+i+","+(i+786432)+"))");
                    byte[] buf=Convert.FromBase64String(data.Trim('"'));
                    await output.WriteAsync(buf,0,buf.Length);
                }
                if(output.Length!=len||len<=0)throw new IOException("Ошибка размера файла");
            }

    }
}


[ComVisible(true),ClassInterface(ClassInterfaceType.AutoDual)]
public sealed class Import56 {
 MemoryStream buf;
 System.Diagnostics.Process child;
 volatile int geometryPercent6;
 public int GeometryPercent6(){return geometryPercent6;}
 Task<System.Collections.Generic.List<byte[]>> job;

 public void Reset56(){
  if(child!=null){
   try{
    if(!child.HasExited)child.Kill();
   }catch{}

   try{child.Dispose();}catch{}
   child=null;
  }

  if(buf!=null)buf.Dispose();

  buf=null;
  job=null;
 }

 [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
 [DllImport("user32.dll")] static extern bool OpenClipboard(IntPtr owner);
 [DllImport("user32.dll")] static extern bool CloseClipboard();
 [DllImport("user32.dll")] static extern uint EnumClipboardFormats(uint previous);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClipboardFormatName(uint id,System.Text.StringBuilder name,int n);
 [DllImport("user32.dll")] static extern IntPtr GetClipboardData(uint id);
 [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr p);
 [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr p);
 [DllImport("kernel32.dll")] static extern UIntPtr GlobalSize(IntPtr p);
 [DllImport("shell32.dll",CharSet=CharSet.Unicode)] static extern uint DragQueryFile(IntPtr h,uint i,System.Text.StringBuilder name,uint n);
 public string Sequence46(){return GetClipboardSequenceNumber().ToString();}
 static bool CadPath(string f,bool temp){
  try{
   if(String.IsNullOrWhiteSpace(f)||f.Length<5||f[1]!=':'||f[2]!='\\'||f.IndexOf(':',2)!=-1)return false;
   var ext=Path.GetExtension(f).ToLowerInvariant();
   if(ext!=".dwg"&&ext!=".dxf")return false;
   if(!temp)return true;
   string root=Path.GetFullPath(Path.GetTempPath()).TrimEnd('\\')+"\\";
   return Path.GetFullPath(f).StartsWith(root,StringComparison.OrdinalIgnoreCase);
  }catch{return false;}
 }
 static string Find46(byte[] raw){
  foreach(var enc in new[]{System.Text.Encoding.Unicode,System.Text.Encoding.Default,System.Text.Encoding.UTF8}){
   for(int j=0;j<(enc==System.Text.Encoding.Unicode?2:1);j++){
    string s=enc.GetString(raw,j,raw.Length-j);
    foreach(System.Text.RegularExpressions.Match m in System.Text.RegularExpressions.Regex.Matches(s,@"[a-zA-Z]:\\[^\x00\r\n]{1,512}?\.(?:dwg|dxf)\b",System.Text.RegularExpressions.RegexOptions.IgnoreCase)){
     if(CadPath(m.Value,true))return m.Value;
    }
   }
  }
  return null;
 }
 static byte[] Bytes46(IntPtr h,int max){
  int size=(int)Math.Min(GlobalSize(h).ToUInt64(),(ulong)max);
  if(size<2)return new byte[0];
  var p=GlobalLock(h);if(p==IntPtr.Zero)return new byte[0];
  try{var a=new byte[size];Marshal.Copy(p,a,0,size);return a;}finally{GlobalUnlock(h);}
 }
 public string Clipboard46(){
  if(child!=null||buf!=null)throw new IOException("Дождитесь завершения импорта");
  if(!OpenClipboard(IntPtr.Zero))throw new IOException("Буфер обмена занят. Повторите вставку.");
  string path=null;bool cad=false;byte[] data=null;
  try{
   var name=new System.Text.StringBuilder(1024);
   for(uint id=EnumClipboardFormats(0);id!=0;id=EnumClipboardFormats(id)){
    if(id==15){
     var h=GetClipboardData(id);
     if(DragQueryFile(h,0xffffffff,null,0)==1&&DragQueryFile(h,0,name,1024)>0&&CadPath(name.ToString(),false)){path=name.ToString();break;}
    }
    if(id<49152||GetClipboardFormatName(id,name,1024)==0)continue;
    var format=name.ToString();
    if(format.StartsWith("AutoCAD",StringComparison.OrdinalIgnoreCase)){
     cad=true;
     path=Find46(Bytes46(GetClipboardData(id),8192));
     if(path!=null)break;
    }else if(format.Equals("DXF",StringComparison.OrdinalIgnoreCase)){
     data=Bytes46(GetClipboardData(id),350*1024*1024);break;
    }
   }
   if(path==null&&data==null){
    var h=GetClipboardData(13);
    if(h!=IntPtr.Zero){
     var head=System.Text.Encoding.Unicode.GetString(Bytes46(h,512)).TrimStart();
     if(System.Text.RegularExpressions.Regex.IsMatch(head,@"^0\s+SECTION\s+2\s+")){
      var txt=System.Text.Encoding.Unicode.GetString(Bytes46(h,350*1024*1024)).TrimEnd('\0');
      data=System.Text.Encoding.UTF8.GetBytes(txt);
     }
    }
   }
  }finally{CloseClipboard();}
  if(path==null&&data==null)return cad?"missing":"";
  string ext=path==null?"dxf":Path.GetExtension(path).Substring(1).ToLowerInvariant();
  if(path!=null){
   if(!File.Exists(path))return "missing";
   using(var stream=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete)){
    if(stream.Length>350L*1024*1024)throw new IOException("Файл больше 350 МБ");
    var ms=new MemoryStream((int)stream.Length);stream.CopyTo(ms);ms.Position=0;buf=ms;
   }
  }else buf=new MemoryStream(data);
  return ext;
 }

 public void Begin56(){
  Reset56();
  buf=new MemoryStream();
 }

 public void Push56(string s){
  byte[] a=Convert.FromBase64String(s);

  if(buf==null||buf.Length+a.Length>350L*1024*1024)
   throw new IOException("Размер файла");

  buf.Write(a,0,a.Length);
 }

 public void Run56(string format){
  if(buf==null||child!=null)
   throw new IOException("Не получен файл");

  var si=new System.Diagnostics.ProcessStartInfo(
   Path.Combine(Boot.assets,"GranReader.exe"),
   format=="sat"?"sat session":format=="dwg3"?"dwg3 session":format=="dwg"?"dwg session":"dxf session"
  ){
   UseShellExecute=false,
   CreateNoWindow=true,
   RedirectStandardInput=true,
   RedirectStandardOutput=true,
   RedirectStandardError=true,
   StandardOutputEncoding=System.Text.Encoding.UTF8
  };

  var p=child=System.Diagnostics.Process.Start(si);
  geometryPercent6=0;
  p.ErrorDataReceived+=(sender,e)=>{
   int value;
   if(child==p&&e.Data!=null&&e.Data.StartsWith("GRAN_PCT ",StringComparison.Ordinal)
      &&int.TryParse(e.Data.Substring(9),out value)&&value>geometryPercent6&&value<=90)
    geometryPercent6=value;
  };
  var b=buf;
  buf=null;

  job=Task.Run(async ()=>{
   using(b){
    var input=p.StandardInput.BaseStream;
    var len=BitConverter.GetBytes((int)b.Length);
    await input.WriteAsync(len,0,4);
    b.Position=0;await b.CopyToAsync(input);await input.FlushAsync();
    return Read48(p);
   }
  });
  p.BeginErrorReadLine();
 }
 static System.Collections.Generic.List<byte[]> Read48(System.Diagnostics.Process p){
  var output=new BinaryReader(p.StandardOutput.BaseStream);
  var chunks=new System.Collections.Generic.List<byte[]>();
  long total=0;
  try{
   for(;;){
    int n=output.ReadInt32();
    if(n==0)return chunks;
    if(n<0||(total+=n)>1000000000)throw new IOException("Слишком большой объём геометрии. Выделите меньший участок.");
    var x=output.ReadBytes(n);
    if(x.Length!=n)throw new EndOfStreamException();
    chunks.Add(x);
   }
  }catch(EndOfStreamException){throw new IOException("Модуль CAD прервал обработку. Проверьте файл и объём выбранной области.");}
 }
 public void Exact48(string packed){
  var p=child;
  var bytes=Convert.FromBase64String(packed);
  job=Task.Run(()=>{
   var w=new BinaryWriter(p.StandardInput.BaseStream);
   w.Write(bytes.Length/4);w.Write(bytes);w.Flush();
   return Read48(p);
  });
 }
 public int Size56(){
  if(job==null)throw new IOException("Импорт прерван");
  if(!job.IsCompleted)return -1;
  if(job.IsFaulted||job.IsCanceled)return -2;
  return job.Result.Count;
 }
 public string Error56(){
  return job.Exception==null?"Импорт прерван":job.Exception.GetBaseException().Message;
 }
 public string Geometry003(int pos){
  var chunks=job.Result;
  var data=chunks[pos];chunks[pos]=null;
  return Convert.ToBase64String(data);
 }
 public string Part56(int pos){
  var data=job.Result;
  var r=System.Text.Encoding.UTF8.GetString(data[pos]);
  data[pos]=null;return r;
 }
}

