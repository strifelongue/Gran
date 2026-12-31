// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Diagnostics;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

partial class Studio {
    public sealed class ChatRequest51 {
        public int id {get;set;}
        public int port {get;set;}
        public string provider {get;set;}
        public string endpoint {get;set;}
        public bool consent {get;set;}
        public string token {get;set;}
        public string action {get;set;}
        public string file {get;set;}
        public string payload {get;set;}
    }

    // Only the settings UI supplies the destination. Model calls cannot change it.
    static Uri ChatUrl93(ChatRequest51 m,bool post){
        string root;
        switch(m.provider){
            case "openai":root="https://api.openai.com/v1";break;
            case "claude":root="https://api.anthropic.com/v1";break;
            case "gemini":root="https://generativelanguage.googleapis.com/v1beta/openai";break;
            case "deepseek":root="https://api.deepseek.com";break;
            case "custom":root=(m.endpoint??"").Trim().TrimEnd('/');break;
            case "lm":case "ollama":case "llama":case "other":case null:
                root="http://127.0.0.1:"+m.port+"/v1";break;
            default:throw new IOException("Unknown provider");
        }
        Uri url;
        if(!Uri.TryCreate(root,UriKind.Absolute,out url)||url.UserInfo!=""||url.Query!=""||url.Fragment!=""||
           (url.Scheme!="https"&&!(url.Scheme=="http"&&url.IsLoopback)))throw new IOException("Use an HTTPS API base URL or local loopback");
        if(!url.IsLoopback){
            if(!m.consent)throw new IOException("Remote access is off");
            if(m.provider!="custom"&&String.IsNullOrWhiteSpace(m.token))throw new IOException("API key required");
        }
        return new Uri(root+(post?"/chat/completions":"/models"));
    }
    void AttachChat51(CoreWebView2 core){
        HttpWebRequest current=null;
        int pending=0;
        var json=new JavaScriptSerializer{MaxJsonLength=8388608};
        FormClosed+=(s,e)=>{if(current!=null)current.Abort();};
        core.WebMessageReceived+=async(s,e)=>{
            if(e.Source!=home)return;
            var raw=e.TryGetWebMessageAsString();
            if(raw==null||!raw.StartsWith("chat51:",StringComparison.Ordinal)||raw.Length>8388608)return;
            ChatRequest51 m;
            try{m=json.Deserialize<ChatRequest51>(raw.Substring(7));}catch{return;}
            if(m==null||m.id<=0)return;
            if(m.action=="cancel"){
                if(pending==m.id&&current!=null)current.Abort();
                return;
            }
            string data=null,error=null;
            HttpWebRequest req=null;
            try{
                if(m.action=="wizard"){
                    if(e.AdditionalObjects==null||e.AdditionalObjects.Count!=1)throw new IOException("Missing document");
                    var input=e.AdditionalObjects[0] as CoreWebView2File;
                    if(input==null||Array.IndexOf(Workbench442.Filter447.Split('|')[1].Split(';'),"*"+Path.GetExtension(input.Path).ToLowerInvariant())<0)
                        throw new IOException(English?"Unsupported file type":"Формат файла не поддерживается");
                    var tab=host442.New442(null);
                    if(tab==null||!await tab.Loaded442||tab.IsDisposed)throw new IOException("Cannot open tab");
                    await tab.Import447(input.Path,"#document51");
                    tab.view.CoreWebView2.PostWebMessageAsString("wizard51:"+m.payload);
                    data="{}";
                }else if(m.action=="open"){
                    // Only the user's input box invokes this, never a tool response.
                    var path=m.file??"";
                    if(!System.Text.RegularExpressions.Regex.IsMatch(path,@"^[A-Za-z]:[\\/][^:*?""<>|\r\n]+$")||
                       Array.IndexOf(Workbench442.Filter447.Split('|')[1].Split(';'),"*"+Path.GetExtension(path).ToLowerInvariant())<0)
                        throw new IOException(English?"Expected a full local path to a supported file.":"Укажите полный путь к файлу поддерживаемого формата на локальном диске.");
                    path=Path.GetFullPath(path);
                    if(!File.Exists(path))throw new IOException(English?"File not found.":"Файл не найден. Проверьте путь.");
                    host442.Open442(new[]{path},this,true);
                    data="{}";
                }else if(m.port<1024||m.port>65535)throw new IOException("Invalid port");
                else if(m.action=="start"){
                    var cli=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".lmstudio","bin","lms.exe");
                    if(!File.Exists(cli))throw new IOException("LM Studio CLI not found");
                    await Task.Run(()=>{
                        var info=new ProcessStartInfo(cli,"server start --bind 127.0.0.1 --port "+m.port){UseShellExecute=false,CreateNoWindow=true};
                        using(var p=Process.Start(info)){
                            if(!p.WaitForExit(25000)||p.ExitCode!=0)throw new IOException("LM Studio server did not start");
                        }
                    });
                    data="{}";
                }else{
                    bool post=m.action=="chat";
                    if(!post&&m.action!="models")return;
                    req=(HttpWebRequest)WebRequest.Create(ChatUrl93(m,post));
                    req.Proxy=null;req.AllowAutoRedirect=false;req.UseDefaultCredentials=false;
                    if(!String.IsNullOrEmpty(m.token)){
                        if(m.token.Length>2048||m.token.IndexOfAny(new[]{'\r','\n'})>=0)throw new IOException("Invalid token");
                        if(m.provider=="claude"&&!post){
                            req.Headers["x-api-key"]=m.token;req.Headers["anthropic-version"]="2023-06-01";
                        }else req.Headers[HttpRequestHeader.Authorization]="Bearer "+m.token;
                    }
                    if(current!=null)current.Abort();
                    current=req;pending=m.id;
                    using(var timer=new Timer(_=>req.Abort(),null,post?600000:10000,Timeout.Infinite)){
                        if(post){
                            var bytes=Encoding.UTF8.GetBytes(m.payload);
                            req.Method="POST";req.ContentType="application/json";req.ContentLength=bytes.Length;
                            using(var stream=await req.GetRequestStreamAsync())await stream.WriteAsync(bytes,0,bytes.Length);
                        }
                        using(var reply=await req.GetResponseAsync())
                        using(var reader=new StreamReader(reply.GetResponseStream(),Encoding.UTF8)){
                            var buffer=new char[8192];var result=new StringBuilder();int n;
                            while((n=await reader.ReadAsync(buffer,0,buffer.Length))>0){
                                if(result.Length+n>1048576)throw new IOException("Local response too large");
                                result.Append(buffer,0,n);
                            }
                            data=result.ToString();
                        }
                    }
                }
            }catch(WebException ex){
                error=ex.Message;
                using(var reply=ex.Response){
                    if(reply!=null)try{
                        var buf=new char[500];
                        using(var reader=new StreamReader(reply.GetResponseStream()))error+=" "+new string(buf,0,reader.Read(buf,0,buf.Length));
                    }catch{}
                }
            }catch(Exception ex){error=ex.Message;}
            finally{if(req==current)current=null;}
            if(error!=null&&!String.IsNullOrEmpty(m.token))error=error.Replace(m.token,"***");
            if(!IsDisposed&&core==view.CoreWebView2)try{
                core.PostWebMessageAsString("chat51:"+json.Serialize(new{id=m.id,data,error}));
            }catch(ObjectDisposedException){}
        };
    }
}
