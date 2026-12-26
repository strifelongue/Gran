// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Security.Cryptography;

class UpdatesTest {
    static void Check(bool ok){if(!ok)throw new Exception("Test failed");}
    static void Invalid(Action test){try{test();}catch(InvalidDataException){return;}throw new Exception("Unexpected acceptance");}
    static readonly byte[] example=Encoding.UTF8.GetBytes("release bytes");
    static readonly Version old=new Version(0,0,1,0);
    static string Fixture(string tag,bool draft=false,bool pre=false){
        string name="Gran-"+tag.Substring(1)+"-Setup-x64.exe";
        using(var sha=SHA256.Create()){
            return new JavaScriptSerializer().Serialize(new{tag_name=tag,draft=draft,prerelease=pre,assets=new[]{
                new{name=name,size=example.Length,digest="sha256:"+BitConverter.ToString(sha.ComputeHash(example)).Replace("-",""),
                    browser_download_url=ReleaseFeed.Site+"/releases/download/"+tag+"/"+name}
            }});
        }
    }
    static ReleaseFeed.Release Make(string version,ReleaseFeed.Mirror source){
        string data=Fixture(version);
        if(source==ReleaseFeed.Mirror.GitVerse)
            data=data.Replace(ReleaseFeed.Site+"/releases/download/",ReleaseFeed.Files);
        return ReleaseFeed.Parse(data,old,source);
    }
    static void Mirrors(){
        const ReleaseFeed.Mirror auto=ReleaseFeed.Mirror.Auto,hub=ReleaseFeed.Mirror.GitHub,verse=ReleaseFeed.Mirror.GitVerse;
        var token=CancellationToken.None;
        int gh=0,gv=0;
        Func<ReleaseFeed.Mirror,CancellationToken,ReleaseFeed.Release> read=(m,t)=>{
            if(m==hub)gh++;else gv++;
            return Make(m==hub?"v0.0.9":"v0.0.10",m);
        };
        Check(ReleaseFeed.Compare(auto,old,token,read).Newer.Source==verse);
        Check(ReleaseFeed.Compare(hub,old,token,read).Newer.Source==hub&&gv==1);
        Check(ReleaseFeed.Compare(verse,old,token,read).Newer.Source==verse&&gh==2);
        Check(ReleaseFeed.Compare(auto,new Version(0,0,10,0),token,read).Newer==null);
        foreach(var live in new[]{hub,verse}){
            Check(ReleaseFeed.Compare(auto,old,token,(m,t)=>{
                if(m!=live)throw new IOException();
                return Make("v1.0.3",m);
            }).Newer.Source==live);
        }
        Check(ReleaseFeed.Compare(auto,old,token,(m,t)=>Make(m==hub?"v1.0.0":"v0.9.9",m)).Newer.Source==hub);
        Invalid(()=>ReleaseFeed.Parse(Fixture("v1.0.0"),old,verse));
        Invalid(()=>ReleaseFeed.Compare(auto,old,token,(m,t)=>{
            var r=Make("v1.0.0",m);
            if(m==verse)r.Installer.digest="sha256:"+new string('a',64);
            return r;
        }));
        var release=ReleaseFeed.Compare(auto,old,token,(m,t)=>Make("v0.1.0",m)).Newer;
        int attempts=0;
        using(var stream=new MemoryStream()){
            ReleaseFeed.Transfer(release,stream,token,x=>{},(url,accept)=>{
                attempts++;
                accept(new MemoryStream(url.StartsWith(ReleaseFeed.Files)?example:new byte[4]));
            });
            Check(attempts==2);
            ReleaseFeed.Verify(stream,release.Installer);
        }
        Console.WriteLine("OK independent selection, version ordering, offline, digest conflict and partial download retry");
    }
    static void Main(string[] args){
        Mirrors();
        foreach(var v in new[]{"v0.0.2","v0.0.10","v0.10.0","v1.0.0","v10.22.333"})
            Check(ReleaseFeed.Parse(Fixture(v),old).Number==v.Substring(1));
        foreach(var v in new[]{"v0.0.0","v0.0.1"})Check(ReleaseFeed.Parse(Fixture(v),old)==null);
        Check(ReleaseFeed.Parse(Fixture("v0.0.10"),new Version(0,0,9,0))!=null);
        Check(ReleaseFeed.Parse(Fixture("v1.2.3",true),old)==null);
        Check(ReleaseFeed.Parse(Fixture("v1.2.3",false,true),old)==null);
        foreach(var bad in new[]{"v1","v1.2","v0.0.2-rc","v1.2.3/../abc","v01.0.1","v3.4.5.6"})Invalid(()=>ReleaseFeed.Parse(Fixture(bad),old));
        string fixture=Fixture("v1.2.3");
        Invalid(()=>ReleaseFeed.Parse(fixture.Replace("github.com","foreign.invalid"),old));
        Invalid(()=>ReleaseFeed.Parse(fixture.Replace("sha256:","absent:"),old));
        Invalid(()=>ReleaseFeed.Parse(fixture.Replace("Setup-x64","portable"),old));
        var asset=ReleaseFeed.Parse(fixture,old).Installer;
        Action<byte[]> copy=b=>ReleaseFeed.Copy(new MemoryStream(b),new MemoryStream(),asset,CancellationToken.None,x=>{});
        copy(example);
        Invalid(()=>copy(new byte[4]));
        Invalid(()=>copy(new byte[example.Length+1]));
        Invalid(()=>copy(new byte[example.Length]));
        bool cancelled=false;
        try{ReleaseFeed.Copy(new MemoryStream(example),new MemoryStream(),asset,new CancellationToken(true),x=>{});}
        catch(OperationCanceledException){cancelled=true;}
        Check(cancelled);
        Console.WriteLine("OK version jumps, drafts, prerequisites, source, digest, size, cancellation");
        if(Array.IndexOf(args,"--live")>=0){
            var latest=ReleaseFeed.Inspect(Array.IndexOf(args,"--verse")>=0?ReleaseFeed.Mirror.GitVerse:
                Array.IndexOf(args,"--hub")>=0?ReleaseFeed.Mirror.GitHub:ReleaseFeed.Mirror.Auto,CancellationToken.None).Newer;
            if(latest==null)throw new Exception("Public release missing");
            var root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"feed-test");
            string file=ReleaseFeed.Download(latest,root,CancellationToken.None,p=>{});
            try{
                using(var data=File.OpenRead(file))ReleaseFeed.Verify(data,latest.Installer);
                Console.WriteLine("OK verified "+latest.tag_name+" "+new FileInfo(file).Length+" bytes (not executed)");
            }finally{ReleaseFeed.Discard(file);}
        }
    }
}
