// SPDX-License-Identifier: GPL-3.0-only
// Test-only entry. No registry calls or real desktop paths in the QA build.
using System;
using System.IO;
using System.Linq;
using System.Diagnostics;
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
        var ui=Path.Combine(t,"Тест кнопки");
        new Wizard().Preview("preview.png",ui);
        Check(Deployment.Installed&&Deployment.InstallPath==ui,"wizard install");
        new Deployment().Apply(ui,false,false,true,p=>{});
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
        File.AppendAllText(example,"changed");
        var kept=new Deployment().Apply(dir,false,false,true,p=>{});
        Check(kept==1&&File.ReadAllText(doc)=="project"&&File.Exists(example),"user files");
        Check(!File.Exists(link)&&!File.Exists(exe)&&!File.Exists(Path.Combine(t,@"Start\Грань.lnk"))&&Deployment.Mock.Count==1,"removal");
        Check(Deployment.Mock[other].Equals("Example.CAD"),"default retained");
        Console.WriteLine("OK installed app, update, user files, removal and previous association");
    }
}
}
