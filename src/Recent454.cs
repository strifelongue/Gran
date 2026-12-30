// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using System.Runtime.InteropServices;

// Persist only user-selected .gran files. The page can request a known entry
// by opaque identifier, never supply a path for the reader to open.
sealed class Recent422 {
    public static void FolderMenu(string path,bool english,Point position){
        var menu=new ContextMenuStrip{ShowImageMargin=false};
        var item=menu.Items.Add(english?"Show in File Explorer":"Показать в папке");
        if(String.IsNullOrEmpty(path)){
            item.Enabled=false;
            item.Text=english?"Save the project first":"Сначала сохраните проект";
        }
        item.Click+=(sender,e)=>{
            try{
                if(!File.Exists(path))throw new FileNotFoundException();
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"),
                    "/select,\""+Path.GetFullPath(path)+"\""){UseShellExecute=false});
            }catch(Exception){
                MessageBox.Show(english?"Cannot show the file. Check its location.":"Не удалось показать файл. Проверьте его расположение.",path);
            }
        };
        // WinForms still uses the dropdown handle while dispatching ItemClicked.
        var ui=SynchronizationContext.Current;
        menu.Closed+=(sender,e)=>ui.Post(_=>menu.Dispose(),null);
        menu.Show(position);
    }
    const string prefix="recent422:";
    const int limit=12;
    sealed class Entry {
        public string id, path, thumb;
        public long when, size;
        public Entry(){}
    }
    readonly string file=Path.Combine(Boot.root,"RecentProjects.json");
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=8000000};
    readonly CoreWebView2 core;
    readonly CoreWebView2Environment env;
    readonly Form form;
    static readonly List<Entry> items=new List<Entry>();
    bool reading;
    int serial;
    public Recent422(Form f,CoreWebView2 web,CoreWebView2Environment environment){
        form=f;core=web;env=environment;
        try{
            if(items.Count==0&&File.Exists(file)&&new FileInfo(file).Length<=8000000){
                foreach(var e in json.Deserialize<Entry[]>(File.ReadAllText(file))){
                    Guid guid;
                    if(e==null||!Valid(e.path)||!Guid.TryParseExact(e.id,"N",out guid)||Find(e.id)!=null)continue;
                    if(e.thumb!=null&&e.thumb.Length>360000)e.thumb=null;
                    items.Add(e);if(items.Count==limit)break;
                }
            }
        }catch(Exception ex){Diagnostic454.Error("Recent",ex);Boot.Log("Recent list "+ex.Message);}
        core.WebMessageReceived+=Message;
    }
    static bool Valid(string path){
        return !String.IsNullOrEmpty(path)&&Path.IsPathRooted(path)&&
            String.Equals(Path.GetExtension(path),".gran",StringComparison.OrdinalIgnoreCase);
    }
    Entry Find(string id){return items.Find(x=>x.id==id);}
    void Post(string cmd,object value){
        if(!form.IsDisposed)core.PostWebMessageAsString(prefix+cmd+":"+json.Serialize(value));
    }
    void List(){Post("list",items);}
    void Persist(){
        string tmp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
            File.WriteAllText(tmp,json.Serialize(items),new System.Text.UTF8Encoding(false));
            if(File.Exists(file))File.Replace(tmp,file,null);else File.Move(tmp,file);
        }catch(Exception e){Diagnostic454.Error("Recent",e);
            Boot.Log("Recent write "+e.Message);
            try{if(File.Exists(tmp))File.Delete(tmp);}catch{}
            Post("warning","Не удалось сохранить историю проектов");
        }
    }
    public async void Remember(string path,string replace=null){
        try{
            if(!Valid(path))return;
            int request=++serial;
            path=Path.GetFullPath(path); ((Studio)form).File442=path;
            long length=await Task.Run(()=>new FileInfo(path).Length);
            if(request!=serial||form.IsDisposed)return;
            var e=items.Find(x=>String.Equals(x.path,path,StringComparison.OrdinalIgnoreCase))??new Entry{id=Guid.NewGuid().ToString("N")};
            items.RemoveAll(x=>x.id==replace||String.Equals(x.path,path,StringComparison.OrdinalIgnoreCase));
            e.path=path;e.size=length;e.when=(DateTime.UtcNow.Ticks-621355968000000000L)/10000;
            items.Insert(0,e);if(items.Count>limit)items.RemoveAt(limit);
            Persist();
            // The first sheet opens on the next event loop turn and GPU
            // views need a frame to settle. Never include a modal or a menu.
            await Task.Delay(320);
            for(int i=0;i<5;i++){
                if(request!=serial||form.IsDisposed)return;
                string rect=await core.ExecuteScriptAsync("window.recentCrop422?.()");
                if(rect=="null"){await Task.Delay(210);continue;}
                var region=json.Deserialize<double[]>(rect);
                if(region==null||region.Length!=4)return;
                using(var stream=new MemoryStream()){
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                    var jpg=await Task.Run(()=>Preview(stream,region));
                    if(jpg!=null&&request==serial&&items.Contains(e)){
                        e.thumb=jpg;Persist();Boot.Log("Recent preview OK "+jpg.Length);
                    }
                }
                break;
            }
        }catch(Exception ex){Diagnostic454.Error("Recent",ex);Boot.Log("Recent preview "+ex.Message);}
    }
    static string Preview(Stream s,double[] region){
        s.Position=0;
        using(var src=Image.FromStream(s)){
            var r=Rectangle.Intersect(new Rectangle(0,0,src.Width,src.Height),
                Rectangle.Round(new RectangleF((float)(region[0]*src.Width),(float)(region[1]*src.Height),
                    (float)(region[2]*src.Width),(float)(region[3]*src.Height))));
            if(r.Width<10||r.Height<10)return null;
            double f=Math.Min(480.0/r.Width,314.0/r.Height);
            using(var dst=new Bitmap(Math.Max(1,(int)Math.Round(f*r.Width)),Math.Max(1,(int)Math.Round(f*r.Height))))
            using(var g=Graphics.FromImage(dst))
            using(var jpg=new MemoryStream()){
                g.Clear(Color.White);
                g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
                g.DrawImage(src,new Rectangle(0,0,dst.Width,dst.Height),r,GraphicsUnit.Pixel);
                dst.Save(jpg,System.Drawing.Imaging.ImageFormat.Jpeg);
                return Convert.ToBase64String(jpg.ToArray());
            }
        }
    }
    public void Refresh442(){List();}
    CancellationTokenSource loading;
    string loadId;
    public async Task Read442(string path,string id){
        var tab=(Studio)form;
        var stop=new CancellationTokenSource();
        var token=stop.Token;
        loading=stop;loadId=id;
        tab.Loading442=path;
        try{
                using(var fileStream=await Task.Run(()=>new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,262144,FileOptions.SequentialScan))){
                    token.ThrowIfCancellationRequested();
                    long size=fileStream.Length;
                    if(size<=0)throw new IOException("Пустой файл проекта");
                    using(var buffer=env.CreateSharedBuffer((ulong)size)){
                        IntPtr ptr=buffer.Buffer;
                        IProgress<int> progress=new Progress<int>(percent=>{if(!token.IsCancellationRequested)Post("progress",new {id,percent});});
                        await Task.Run(()=>{
                            byte[] data=new byte[1048576];
                            long offset=0;
                            int last=0;
                            while(offset<size){
                                token.ThrowIfCancellationRequested();
                                int n=fileStream.Read(data,0,(int)Math.Min(size-offset,data.Length));
                                if(n==0)throw new EndOfStreamException();
                                Marshal.Copy(data,0,new IntPtr(ptr.ToInt64()+offset),n);
                                offset+=n;
                                int current=(int)(100L*offset/size);
                                if(current>last){last=current;progress.Report(current);}
                            }
                        });
                        if(form.IsDisposed||token.IsCancellationRequested)return;
                        pendingPath=path;pendingId=id;
                        core.PostSharedBufferToScript(buffer,CoreWebView2SharedBufferAccess.ReadOnly,json.Serialize(new {recent422=id}));
                    }
                }
        }catch{
            if(!stop.IsCancellationRequested){tab.Loading442=null;throw;}
        }
        finally{
            if(loading==stop){loading=null;loadId=null;}
            stop.Dispose();
        }
    }
    string pendingPath,pendingId;
    async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs args){
        if(args.Source!="https://gran.example/gran.html")return;
        try{
            string msg=args.TryGetWebMessageAsString();
            if(msg==null||!msg.StartsWith(prefix,StringComparison.Ordinal))return;
            var parts=msg.Substring(prefix.Length).Split(':');
            string cmd=parts[0],id=parts.Length>1?parts[1]:"";
            var found=Find(id);
            if(cmd=="folder"){
                if(found!=null)FolderMenu(found.path,((Studio)form).English,Cursor.Position);
                return;
            }
            if(cmd=="list"){List();return;}
            if(cmd=="opened"){
                var files=args.AdditionalObjects;
                var entry=files!=null&&files.Count==1?files[0] as CoreWebView2File:null;
                if(entry!=null&&Valid(entry.Path))Remember(entry.Path);
                else Post("warning","Не удалось добавить файл в недавние проекты");
                return;
            }
            if(cmd=="clear"||cmd=="remove"){
                ++serial;
                if(cmd=="clear")items.Clear();else items.Remove(found);
                Persist();List();return;
            }
            if(cmd=="loaded"||cmd=="cancel"){
                if(cmd=="cancel"&&id==loadId&&loading!=null){
                    loading.Cancel();
                    ((Studio)form).Loading442=null;
                }
                if(id==pendingId){
                    ((Studio)form).Loading442=null;
                    if(cmd=="loaded")Remember(pendingPath,id);
                    pendingId=pendingPath=null;
                }
                return;
            }
            if(cmd!="read"&&cmd!="locate")return;
            if(reading||found==null){Post("error","Обновите список проектов");return;}
            reading=true;
            try{
                var path=found.path;
                if(cmd=="locate"){
                    using(var d=new OpenFileDialog()){
                        d.Filter=((Studio)form).English?"Gran project|*.gran":"Проект Грань|*.gran";d.Title=((Studio)form).English?"Locate project":"Найти проект";d.FileName=Path.GetFileName(path);
                        if(d.ShowDialog(form)!=DialogResult.OK){Post("error","");return;}
                        path=d.FileName;
                    }
                }
                if(!Valid(path))throw new IOException("Выберите проект .gran");
                var tab=(Studio)form;
                if(tab.Already442(path)){Post("error","");return;}
                await Read442(path,id);
            }catch(FileNotFoundException){Post("missing",id);}
            catch(DirectoryNotFoundException){Post("missing",id);}
            finally{reading=false;}
        }catch(Exception ex){Diagnostic454.Error("Recent",ex);
            Boot.Log("Recent "+ex.Message);
            if(!form.IsDisposed)Post("error",ex.Message);
        }
    }
}
