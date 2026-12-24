// SPDX-License-Identifier: GPL-3.0-only
// Test-only entry. No registry calls or real desktop paths in the QA build.
using System;
using System.IO;
using System.Linq;
using System.Diagnostics;
using System.IO.Compression;
using System.Collections.Generic;
namespace GranSetup {
static class Test {
    static void Check(bool ok,string detail){if(!ok)throw new Exception(detail);}
    static void ExpectError(Action action){
        bool failed=false;
        try{action();}catch(IOException){failed=true;}
        Check(failed,"Expected a rejected operation");
    }
    public static void Run(){
        string t=Path.Combine(Environment.CurrentDirectory,"Проверка "+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(t);
        Deployment.TestFolder=t;
        OpenGost.TestPath=Path.Combine(t,"LocalFonts");
        var ui=Path.Combine(t,"Тест кнопки");
        new Wizard().Preview("preview.png",ui);
        Check(Deployment.Installed&&Deployment.InstallPath==ui,"wizard install");
        Check(OpenGost.Registered.Count==0,"no system install by default");
        Directory.CreateDirectory(OpenGost.TestPath);
        var conflict=Path.Combine(OpenGost.TestPath,"OpenGostTypeB-Regular.ttf");
        File.WriteAllText(conflict,"other font");
        ExpectError(()=>OpenGost.Install(ui));
        Check(File.ReadAllText(conflict)=="other font"&&OpenGost.Registered.Count==0&&Directory.GetFiles(OpenGost.TestPath).Length==1,"font conflict rollback");
        File.Delete(conflict);
        Check(OpenGost.Install(ui)==2&&OpenGost.Install(ui)==0&&OpenGost.Registered.Count==2,"fonts and repeat");
        new Deployment().Apply(ui,false,false,true,p=>{});
        Check(Directory.GetFiles(OpenGost.TestPath).Length==2,"fonts kept");
        Console.WriteLine("OK TTF hashes, simulated per-user install, conflict, repeat and uninstall");
        Check(!Directory.Exists(ui)&&Deployment.Mock.Count==0,"wizard uninstall");
        Console.WriteLine("OK WPF install button");
        string dir=Path.Combine(t,"Грань Проект 01"),exe=Path.Combine(dir,Deployment.App),link=Path.Combine(t,@"Desktop\Грань.lnk");
        Action install=()=>new Deployment().Apply(dir,true,true,false,p=>{});
        ExpectError(()=>Deployment.Validate(@"C:\"));
        Directory.CreateDirectory(dir);
        string doc=Path.Combine(dir,"Мой проект.gran");
        File.WriteAllText(doc,"project");
        ExpectError(install);
        Check(File.ReadAllText(doc)=="project","foreign directory");
        File.Delete(doc);
        Deployment.FailCommit=true;ExpectError(install);
        Check(!File.Exists(exe)&&!File.Exists(link)&&Deployment.Mock.Count==0,"rollback");
        Deployment.FailCommit=false;
        install();
        Check(File.Exists(exe)&&Deployment.Desktop&&Deployment.Association&&Deployment.Installed,"integration");
        Check(Deployment.Mock.Values.OfType<string>().Contains("\""+exe+"\" \"%1\""),"command");
        Check(File.Exists(Path.Combine(dir,"app","step","occt-import-js.wasm")),"wasm");
        Check(File.Exists(Path.Combine(dir,Deployment.Uninstaller)),"uninstaller");
        Console.WriteLine("OK install, rollback, shortcut and file command");
        var smoke=new ProcessStartInfo(exe,"--smoke"){WorkingDirectory=t,UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden};
        using(var process=Process.Start(smoke)){
            Check(process.WaitForExit(35000)&&process.ExitCode==0&&File.ReadAllText(Path.Combine(t,"selftest.log")).Contains("passed 9"),"installed application");
        }
        ExpectError(()=>Wizard.Upgrade(dir,false,x=>{throw new Exception("same build started");}));
        string old=Environment.GetEnvironmentVariable("GRAN_TEST_OLD");
        if(!String.IsNullOrEmpty(old)){
            string portable=Path.Combine(t,"Portable");
            Directory.CreateDirectory(portable);
            File.WriteAllText(doc,"project");
            foreach(string home in new[]{dir,portable}){
                bool zip=home==portable;
                string main=Path.Combine(home,Deployment.App);
                string manifest=Path.Combine(home,zip?"Gran.portable":"Gran.install");
                string payload=Environment.GetEnvironmentVariable("GRAN_TEST_PAYLOAD");
                if(!zip&&!String.IsNullOrEmpty(payload)){
                    var rows=new List<string>();
                    using(var stream=File.OpenRead(payload))
                    using(var archive=new ZipArchive(stream,ZipArchiveMode.Read)){
                        foreach(var entry in archive.Entries){
                            var name=entry.FullName.Replace('/','\\');
                            var full=Path.GetFullPath(Path.Combine(home,name));
                            if(!full.StartsWith(home+"\\",StringComparison.OrdinalIgnoreCase))throw new IOException();
                            Directory.CreateDirectory(Path.GetDirectoryName(full));
                            using(var input=entry.Open())using(var output=File.Create(full))input.CopyTo(output);
                            rows.Add(name+"|"+Deployment.Hash(full));
                        }
                    }
                    foreach(string name in Deployment.Names())if(!rows.Any(line=>line.StartsWith(name+"|")))File.Delete(Path.Combine(home,name));
                    File.WriteAllLines(manifest,rows);
                    Check(Deployment.Hash(old)==Deployment.Hash(main),"previous package");
                    // Releases since 0.0.2 already include the fonts. Verify against the actual archive.
                    foreach(var asset in new[]{@"fonts\OpenGostTypeA-Regular.ttf",@"fonts\OpenGostTypeB-Regular.ttf",@"examples\K-01.gran",@"examples\K-01.obj"})
                        Check(File.Exists(Path.Combine(home,asset))==rows.Any(line=>line.StartsWith(asset+"|")),"previous files "+asset);
                    Console.WriteLine("OK previous installer payload "+rows.Count+" files");
                }else File.Copy(old,main,true);
                string hash=Deployment.Hash(main);
                File.WriteAllLines(manifest,(zip?new string[0]:File.ReadAllLines(manifest)).Where(x=>!x.StartsWith(Deployment.App+"|")).Concat(new[]{Deployment.App+"|"+hash}).ToArray());
                ExpectError(()=>Wizard.Upgrade(home,zip,x=>{throw new IOException("rollback restart");}));
                Check(Deployment.Hash(main)==hash,"restart rollback");
                int count=0;
                Wizard.Upgrade(home,zip,x=>{
                    Check(x==main&&Deployment.Hash(x)!=hash,"updated path");
                    Check(File.Exists(Path.Combine(home,"fonts","OpenGostTypeA-Regular.ttf")),"new fonts after update");
                    Check(File.Exists(Path.Combine(home,"examples","K-01.gran"))&&File.Exists(Path.Combine(home,"examples","K-01.obj")),"updated examples");
                    var start=new ProcessStartInfo(x,"--smoke"){WorkingDirectory=t,UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden};
                    using(var child=Process.Start(start))Check(child.WaitForExit(30000)&&child.ExitCode==0,"restart");
                    count++;
                });
                Check(count==1&&File.ReadAllText(doc)=="project"&&Deployment.Desktop&&Deployment.Association&&Deployment.InstallPath==dir,"preserve");
                Check(!zip||!File.Exists(Path.Combine(home,Deployment.Uninstaller)),"portable only");
                Console.WriteLine("OK upgrade and restart "+(zip?"portable":"installed"));
            }
        }
        var previous=Deployment.Hash(exe);
        File.WriteAllText(doc,"project");
        Deployment.FailCommit=true;
        ExpectError(()=>new Deployment().Apply(dir,false,false,false,p=>{}));
        Check(Deployment.Desktop&&Deployment.Association&&previous==Deployment.Hash(exe),"failed update rollback");
        Deployment.FailCommit=false;
        new Deployment().Apply(dir,false,false,false,p=>{});
        Check(!File.Exists(link)&&!Deployment.Association&&File.Exists(exe),"options");
        string other=@"Software\Classes\.gran|";
        Deployment.Mock[other]="Example.CAD";
        install();
        Check(Deployment.OtherDefault&&Deployment.Mock[other].Equals("Example.CAD"),"prior app");
        string example=Path.Combine(dir,"examples","Flange.gran");
        Check(File.Exists(Path.Combine(dir,"examples","K-01.gran"))&&File.Exists(Path.Combine(dir,"examples","K-01.obj")),"K-01 example");
        File.AppendAllText(example,"changed");
        var kept=new Deployment().Apply(dir,false,false,true,p=>{});
        Check(kept==1&&File.ReadAllText(doc)=="project"&&File.Exists(example),"user files");
        Check(!File.Exists(link)&&!File.Exists(exe)&&!File.Exists(Path.Combine(t,@"Start\Грань.lnk"))&&Deployment.Mock.Count==1,"removal");
        Check(Deployment.Mock[other].Equals("Example.CAD"),"default retained");
        Console.WriteLine("OK installed app, update, user files, removal and previous association");
    }
}
}
