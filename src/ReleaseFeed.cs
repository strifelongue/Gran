// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using System.Threading;
using System.Web.Script.Serialization;

// No credentials, project names or paths are sent. Never use a URL supplied by a project.
internal static class ReleaseFeed {
    internal const string Repository="strifelongue/Gran";
    internal const string Site="https://github.com/"+Repository;
    internal static readonly Version Current=typeof(ReleaseFeed).Assembly.GetName().Version;
    internal static readonly string Local=Current.ToString(3);
    internal sealed class Asset {
        public string name{get;set;}
        public string browser_download_url{get;set;}
        public string digest{get;set;}
        public long size{get;set;}
    }
    internal sealed class Release {
        public string tag_name{get;set;}
        public bool? draft{get;set;}
        public bool? prerelease{get;set;}
        public string body{get;set;}
        public Asset[] assets{get;set;}
        public Asset Installer;
        public string Number;
    }
    internal static Release Parse(string json, Version local){
        var r=new JavaScriptSerializer{MaxJsonLength=1048576,RecursionLimit=20}.Deserialize<Release>(json);
        if(r==null||r.draft==null||r.prerelease==null)throw new InvalidDataException();
        if(r.draft.Value||r.prerelease.Value)return null;
        if(!Regex.IsMatch(r.tag_name??"", @"\Av(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\z",RegexOptions.CultureInvariant))
            throw new InvalidDataException();
        r.Number=r.tag_name.Substring(1);
        Version v;
        if(!Version.TryParse(r.Number+".0",out v))throw new InvalidDataException();
        if(v<=local)return null;
        string name="Gran-"+r.Number+"-Setup-x64.exe";
        foreach(var a in r.assets??new Asset[0]){
            if(a==null||a.name!=name)continue;
            if(r.Installer!=null||a.browser_download_url!=Site+"/releases/download/"+r.tag_name+"/"+name||
               a.size<1||a.size>536870912||!Regex.IsMatch(a.digest??"",@"\Asha256:[0-9a-fA-F]{64}\z"))
                throw new InvalidDataException();
            r.Installer=a;
        }
        if(r.Installer==null)throw new InvalidDataException();
        return r;
    }
    static void Get(string url,bool download,CancellationToken cancel,Action<Stream> receive){
        // Standalone csc builds can default to legacy TLS on .NET Framework.
        // Keep OS defaults when the runtime already negotiates modern TLS.
        if((int)ServicePointManager.SecurityProtocol!=0 && (ServicePointManager.SecurityProtocol&SecurityProtocolType.Tls12)==0)
            ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        for(int i=0;i<5;i++){
            cancel.ThrowIfCancellationRequested();
            var uri=new Uri(url,UriKind.Absolute);
            if(uri.Scheme!="https"||!uri.IsDefaultPort||uri.UserInfo!=""||
               !(download?(uri.Host=="github.com"||uri.Host=="release-assets.githubusercontent.com"||uri.Host=="objects.githubusercontent.com"):uri.Host=="api.github.com"))
                throw new InvalidDataException();
            var request=(HttpWebRequest)WebRequest.Create(uri);
            request.UserAgent="Gran-Desktop/"+Local;
            request.AllowAutoRedirect=false;
            request.Accept=download?"application/octet-stream":"application/vnd.github+json";
            request.Timeout=download?30000:12000;
            request.ReadWriteTimeout=request.Timeout;
            request.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
            using(cancel.Register(request.Abort))
            using(var response=(HttpWebResponse)request.GetResponse()){
                int code=(int)response.StatusCode;
                if(download&&(code==301||code==302||code==303||code==307||code==308)){
                    url=response.Headers["Location"];
                    continue;
                }
                if(code!=200)throw new InvalidDataException();
                using(var stream=response.GetResponseStream())receive(stream);
                return;
            }
        }
        throw new InvalidDataException();
    }
    internal static Release Check(CancellationToken cancel){
        Release value=null;
        Get("https://api.github.com/repos/"+Repository+"/releases/latest",false,cancel,stream=>{
            using(var data=new MemoryStream()){
                byte[] buf=new byte[16384];int n;
                while((n=stream.Read(buf,0,buf.Length))>0){
                    if(data.Length+n>1048576)throw new InvalidDataException();
                    data.Write(buf,0,n);
                }
                value=Parse(Encoding.UTF8.GetString(data.ToArray()),Current);
            }
        });
        return value;
    }
    internal static void Verify(Stream file,Asset a){
        if(file.Length!=a.size)throw new InvalidDataException();
        file.Position=0;
        using(var sha=SHA256.Create()){
            string actual="sha256:"+BitConverter.ToString(sha.ComputeHash(file)).Replace("-","");
            if(!String.Equals(a.digest,actual,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
        }
    }
    internal static void Copy(Stream stream,Stream file,Asset a,CancellationToken cancel,Action<int> progress){
        byte[] buf=new byte[81920];int n,last=-1;
        while((n=stream.Read(buf,0,buf.Length))>0){
            cancel.ThrowIfCancellationRequested();
            if(file.Position+n>a.size)throw new InvalidDataException();
            file.Write(buf,0,n);
            int pct=(int)(file.Position*100/a.size);
            if(last!=pct){last=pct;progress(pct);}
        }
        cancel.ThrowIfCancellationRequested();
        Verify(file,a);
    }
    internal static string Download(Release r,string root,CancellationToken cancel,Action<int> progress){
        var dir=Path.Combine(root,"Updates",Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        string file=Path.Combine(dir,r.Installer.name);
        try{
            using(var output=new FileStream(file,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None)){
                Get(r.Installer.browser_download_url,true,cancel,input=>Copy(input,output,r.Installer,cancel,progress));
            }
            cancel.ThrowIfCancellationRequested();
            return file;
        }catch{Discard(file);throw;}
    }
    internal static void Discard(string file){
        if(String.IsNullOrEmpty(file))return;
        try{File.Delete(file);Directory.Delete(Path.GetDirectoryName(file),false);}catch(IOException){}catch(UnauthorizedAccessException){}
    }
    internal static void Cleanup(string root){
        string dir=Path.Combine(root,"Updates");
        if(!Directory.Exists(dir))return;
        foreach(string sub in Directory.EnumerateDirectories(dir)){
            if(!Regex.IsMatch(Path.GetFileName(sub),@"\A[0-9a-f]{32}\z")||(File.GetAttributes(sub)&FileAttributes.ReparsePoint)!=0)continue;
            foreach(string file in Directory.EnumerateFiles(sub,"Gran-*-Setup-x64.exe"))
                if(Regex.IsMatch(Path.GetFileName(file),@"\AGran-\d+\.\d+\.\d+-Setup-x64\.exe\z")&&File.GetLastWriteTimeUtc(file)<DateTime.UtcNow.AddDays(-1))Discard(file);
        }
    }
}
