// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

sealed class Recovery430 {
    const string prefix="recover430:";
    readonly CoreWebView2 core;
    readonly CoreWebView2Environment env;
    readonly string folder=Path.Combine(Boot.root,"Recovery");
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    readonly Dictionary<string,string> offered=new Dictionary<string,string>();
    FileStream lease;
    string session=Guid.NewGuid().ToString("N");
    class Job {
        public string id,session,name;
        public int keep;
        public CoreWebView2SharedBuffer buffer;
    }
    Job pending;
    public Recovery430(CoreWebView2 web, CoreWebView2Environment environment){
        core=web;env=environment;
        core.WebMessageReceived+=Message;
    }
    void Post(string cmd,object data){
        try{core.PostWebMessageAsString(prefix+cmd+":"+json.Serialize(data));}catch{}
    }
    string[] Copies(string group){
        return Directory.GetFiles(folder,group+"_*.gran").Where(f=>{
            string s=Path.GetFileName(f);long tick;
            return s.Length>53&&s[51]=='_'&&long.TryParse(s.Substring(33,18),out tick);
        }).OrderByDescending(f=>f,StringComparer.Ordinal).ToArray();
    }
    string LockName(string group){return Path.Combine(folder,group+".lock");}
    bool Active(string group){
        if(group==session)return true;
        try{
            if(!File.Exists(LockName(group)))return false;
            using(File.Open(LockName(group),FileMode.Open,FileAccess.Read,FileShare.None))return false;
        }catch{return true;}
    }
    void ListFiles(){
        var rows=new List<object>();offered.Clear();
        if(Directory.Exists(folder)){
            var groups=new HashSet<string>();
            foreach(string path in Directory.GetFiles(folder,"????????????????????????????????_*.gran")){
                string group=Path.GetFileName(path).Substring(0,32);Guid id;
                if(!Guid.TryParseExact(group,"N",out id)||!groups.Add(group)||Active(group))continue;
                int index=0;
                foreach(string f in Copies(group)){
                    var info=new FileInfo(f);
                    string k=Guid.NewGuid().ToString("N");
                    offered[k]=f;
                    rows.Add(new {id=k,group=group,version=++index,name=Path.GetFileNameWithoutExtension(f).Substring(52),
                        size=info.Length,when=(info.LastWriteTimeUtc.Ticks-621355968000000000L)/10000});
                }
            }
            foreach(string f in Directory.GetFiles(folder,"*.partial430")){
                Guid g;
                if(Guid.TryParseExact(Path.GetFileNameWithoutExtension(f),"N",out g)&&!Active(g.ToString("N")))TryDelete(f);
            }
        }
        Post("list",rows);
    }
    static void TryDelete(string p){try{File.Delete(p);}catch(Exception e){Diagnostic454.Error("Recovery",e);Boot.Log("Recovery "+e.Message);}}
    public void Clean(){
        string old=session;
        session=Guid.NewGuid().ToString("N");
        if(pending!=null){pending.buffer.Close();pending=null;}
        if(lease!=null){
            try{foreach(string f in Copies(old))TryDelete(f);}catch(Exception e){Diagnostic454.Error("Recovery",e);Boot.Log(e.Message);}
            lease.Dispose();lease=null;
        }
    }
    System.Threading.CancellationTokenSource loading;
    string loadId;
    async Task Read(string id,System.Threading.CancellationToken token){
        string path;
        if(!offered.TryGetValue(id,out path))throw new IOException("Обновите список копий.");
        using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,262144,FileOptions.SequentialScan)){
            long len=file.Length;
            if(len<2)throw new IOException("Пустая копия.");
            using(var shared=env.CreateSharedBuffer((ulong)len)){
                IntPtr ptr=shared.Buffer;
                IProgress<int> progress=new Progress<int>(percent=>{if(!token.IsCancellationRequested)Post("progress",new {id,percent});});
                await Task.Run(()=>{
                    var bytes=new byte[1048576];
                    int last=0;
                    for(long pos=0;pos<len;){
                        token.ThrowIfCancellationRequested();
                        int n=file.Read(bytes,0,(int)Math.Min(bytes.Length,len-pos));
                        if(n==0)throw new EndOfStreamException();
                        Marshal.Copy(bytes,0,new IntPtr(ptr.ToInt64()+pos),n);pos+=n;
                        int current=(int)(100L*pos/len);
                        if(current>last){last=current;progress.Report(current);}
                    }
                });
                if(!token.IsCancellationRequested)
                    core.PostSharedBufferToScript(shared,CoreWebView2SharedBufferAccess.ReadOnly,json.Serialize(new {restore430=id}));
            }
        }
    }
    async Task Commit(Job job){
        var b=job.buffer;
        string tmp=Path.Combine(folder,job.session+".partial430");
        try{
            IntPtr ptr=b.Buffer;long len=(long)b.Size;
            await Task.Run(()=>{
                using(var output=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None,262144,FileOptions.SequentialScan)){
                    byte[] data=new byte[1048576];
                    for(long i=0;i<len;i+=data.Length){
                        int n=(int)Math.Min(data.Length,len-i);
                        Marshal.Copy(new IntPtr(ptr.ToInt64()+i),data,0,n);
                        output.Write(data,0,n);
                    }
                    output.Flush(true);
                }
            });
            if(job.session!=session)return;
            string dest=Path.Combine(folder,session+"_"+DateTime.UtcNow.Ticks.ToString("D18")+"_"+job.name+".gran");
            File.Move(tmp,dest);
            foreach(string old in Copies(session).Skip(job.keep))TryDelete(old);
            Post("saved",job.id);
        }finally{b.Close();TryDelete(tmp);}
    }
    async void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!="https://gran.example/gran.html")return;
        string cmd="",id="";
        try{
            string msg=e.TryGetWebMessageAsString();
            if(msg==null||!msg.StartsWith(prefix,StringComparison.Ordinal))return;
            string[] parts=msg.Substring(prefix.Length).Split(new[]{':'},5);
            cmd=parts[0];id=parts.Length>1?parts[1]:"";
            if(cmd=="list"){ListFiles();return;}
            if(cmd=="cancelRead"){if(loading!=null&&loadId==id)loading.Cancel();return;}
            if(cmd=="read"){
                using(var stop=new System.Threading.CancellationTokenSource()){
                    loading=stop;loadId=id;
                    try{await Read(id,stop.Token);}
                    catch{if(!stop.IsCancellationRequested)throw;}
                    finally{if(loading==stop){loading=null;loadId=null;}}
                }
                return;
            }
            if(cmd=="clean"){Clean();return;}
            if(cmd=="remove"){
                string f;
                if(offered.TryGetValue(id,out f)){
                    string group=Path.GetFileName(f).Substring(0,32);
                    if(!Active(group))foreach(var path in Copies(group))File.Delete(path);
                }
                ListFiles();return;
            }
            if(cmd=="write"){
                long len;int keep;Guid ticket;
                if(parts.Length!=5||!Guid.TryParseExact(id,"N",out ticket)||!long.TryParse(parts[2],out len)||len<=0||
                   !int.TryParse(parts[3],out keep)||keep<1||keep>5||pending!=null)throw new IOException("Не удалось подготовить копию.");
                Directory.CreateDirectory(folder);
                if(lease==null)lease=new FileStream(LockName(session),FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None,256,FileOptions.DeleteOnClose);
                string name=new string(parts[4].Where(c=>!Char.IsSurrogate(c)&&Array.IndexOf(Path.GetInvalidFileNameChars(),c)<0).Take(64).ToArray()).Trim(' ','.');
                var buf=env.CreateSharedBuffer((ulong)len);
                pending=new Job{id=id,session=session,name=name.Length==0?"Проект":name,keep=keep,buffer=buf};
                core.PostSharedBufferToScript(buf,CoreWebView2SharedBufferAccess.ReadWrite,json.Serialize(new {save430=id}));
            }
            if(pending==null||pending.id!=id)return;
            if(cmd=="abort"){pending.buffer.Close();pending=null;return;}
            if(cmd=="commit"){var job=pending;pending=null;await Commit(job);}
        }catch(Exception ex){Diagnostic454.Error("Recovery",ex);
            if(pending!=null&&pending.id==id){pending.buffer.Close();pending=null;}
            Boot.Log("Recovery "+ex.ToString());Post("error",new {id=id,cmd=cmd,text=ex.Message});
        }
    }
}
