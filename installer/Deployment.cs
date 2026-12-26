// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using Microsoft.Win32;

namespace GranSetup {
internal sealed class Deployment {
    internal const string App="Грань.exe", Uninstaller="Uninstall.exe", Product="GranStudio.Desktop", ProgId="GranStudio.Project";
    const string Arp=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\"+Product;
    const string Classes=@"Software\Classes\", Ext=Classes+".gran", Project=Classes+ProgId;
    const string Cap=@"Software\GranStudio\Capabilities", Registered=@"Software\RegisteredApplications";
    const string State="Gran.install";
    internal const string Release="0.0.61";
    internal static readonly string DefaultFolder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Gran");
    internal static readonly Assembly Assembly=typeof(Deployment).Assembly;
    internal static string Hash(string path){
        using(var input=File.OpenRead(path))using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(input)).Replace("-","");
    }
    static bool Same(string a,string b){return String.Equals(a,b,StringComparison.OrdinalIgnoreCase);}
    public static Stream Resource(string name){return Assembly.GetManifestResourceStream(name);}
    public static string Text(string name){using(var r=new StreamReader(Resource(name)))return r.ReadToEnd();}
    public static string InstallPath {get {return Read(Arp,"InstallLocation") as string;}}
    public static bool Installed {get {var p=InstallPath;return !String.IsNullOrEmpty(p)&&File.Exists(Path.Combine(p,State));}}
    public static bool Association {get{return Same(Read(Project+@"\shell\open\command","") as string,Command(InstallPath??DefaultFolder));}}
    public static bool Desktop {get{return OwnedLink(Shortcut(true),InstallPath??DefaultFolder);}}
    public static bool OtherDefault {
        get{
            var value=Read(@"Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.gran\UserChoice","ProgId") as string;
            if(String.IsNullOrEmpty(value))value=Read(Ext,"") as string;
            return !String.IsNullOrEmpty(value)&&!Same(value,ProgId);
        }
    }
    static string Command(string dir){return "\""+Path.Combine(dir,App)+"\" \"%1\"";}
    static string Shortcut(bool desktop){
#if QA
        string folder=Path.Combine(TestFolder,desktop?"Desktop":"Start");
#else
        string folder=Environment.GetFolderPath(desktop?Environment.SpecialFolder.DesktopDirectory:Environment.SpecialFolder.Programs);
#endif
        if(String.IsNullOrEmpty(folder))throw new IOException("Не удалось определить путь к ярлыку.");
        return Path.Combine(folder,"Грань.lnk");
    }
    [DllImport("shell32.dll")] static extern void SHChangeNotify(int what,uint flags,IntPtr item1,IntPtr item2);
#if QA
    internal static string TestFolder;
    internal static bool FailCommit;
    internal static readonly Dictionary<string,object> Mock=new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase);
    static object Read(string key,string name){object v;return Mock.TryGetValue(key+"|"+name,out v)?v:null;}
    static void Write(string key,string name,object value){
        if(value==null)Mock.Remove(key+"|"+name);else Mock[key+"|"+name]=value;
    }
    static void Refresh(){}
#else
    static object Read(string key,string name){
        using(var k=Registry.CurrentUser.OpenSubKey(key))return k==null?null:k.GetValue(name,null,RegistryValueOptions.DoNotExpandEnvironmentNames);
    }
    static void Write(string key,string name,object value){
        if(value!=null){
            using(var k=Registry.CurrentUser.CreateSubKey(key))k.SetValue(name,value);
        }else{
            using(var k=Registry.CurrentUser.OpenSubKey(key,true)){
                if(k==null)return;
                k.DeleteValue(name,false);
            }
            // Only prune empty keys. Another program's verbs and OpenWith entries stay intact.
            while(key.Length>Classes.Length && key!=Registered&&key!=@"Software\GranStudio"&&key!=@"Software\Microsoft\Windows\CurrentVersion\Uninstall"){
                using(var k=Registry.CurrentUser.OpenSubKey(key)){
                    if(k==null||k.ValueCount>0||k.SubKeyCount>0)break;
                }
                Registry.CurrentUser.DeleteSubKey(key,false);
                key=key.Substring(0,key.LastIndexOf('\\'));
            }
        }
    }
    static void Refresh(){SHChangeNotify(0x08000000,0,IntPtr.Zero,IntPtr.Zero);}
#endif
    static void CheckLink(string path){
        if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)
            throw new IOException("Выберите обычную папку без ссылок или перенаправлений.");
    }
    internal static string Validate(string value,bool portable=false){
        string path=value.Trim().Trim('"');
        if(path.Length<3||path[1]!=':'||path[2]!='\\'||path.IndexOfAny(Path.GetInvalidPathChars())>=0)
            throw new IOException("Укажите полный путь на локальном диске.");
        string root=Path.GetFullPath(path).TrimEnd('\\');
        if(root.Length<4||root.Length>175||root.Split('\\').Skip(1).Any(n=>n.EndsWith(".")||n.EndsWith(" ")||n.IndexOfAny(Path.GetInvalidFileNameChars())>=0))
            throw new IOException("Выберите другую папку с более коротким именем.");
        if(File.Exists(root))throw new IOException("Это файл. Выберите папку.");
        if(portable){
            if(!File.Exists(Path.Combine(root,"Gran.portable"))||File.Exists(Path.Combine(root,State)))
                throw new IOException("Не найдена портативная сборка. Скачайте полный ZIP.");
            CheckLink(root);
            return root;
        }
        if(Installed&&!Same(root,InstallPath))throw new IOException("Сначала удалите предыдущую установку через параметры Windows или выберите её папку.");
        if(Directory.Exists(root)){
            CheckLink(root);
            if(Directory.EnumerateFileSystemEntries(root).Any()&&(!Installed||!Same(InstallPath,root)))
                throw new IOException("Папка занята. Выберите пустую папку или добавьте к пути \\Gran.");
        }
        return root;
    }
    static void CheckRunning(string dir){
        var exe=Path.Combine(dir,App);
        if(!File.Exists(exe))return;
        try{using(File.Open(exe,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){}}
        catch(IOException){throw new IOException("Закройте «Грань» и повторите попытку.");}
    }
    static string Link(string file,string target,string folder){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell",true));
        try{
            dynamic shortcut=shell.CreateShortcut(file);
            try{
                if(target!=null){
                    shortcut.TargetPath=target;shortcut.WorkingDirectory=folder;
                    shortcut.IconLocation=target+",0";shortcut.Description="Грань · Оформление чертежей";shortcut.Save();
                }
                return (string)shortcut.TargetPath;
            }finally{Marshal.FinalReleaseComObject(shortcut);}
        }finally{Marshal.FinalReleaseComObject(shell);}
    }
    static bool OwnedLink(string file,string folder){return File.Exists(file)&&Same(Link(file,null,null),Path.Combine(folder,App));}
    readonly Stack<Action> undo=new Stack<Action>();
    readonly Stack<Action> cleanup=new Stack<Action>();
    void Set(string key,string name,object value){
        var previous=Read(key,name);
        if(Object.Equals(value,previous))return;
        undo.Push(()=>Write(key,name,previous));
        Write(key,name,value);
    }
    void Register(string folder,bool associate,bool remove,long bytes){
        string exe=Path.Combine(folder,App);
        bool ours=Same(Read(Project+@"\shell\open\command","") as string,Command(folder));
        if(associate||ours){
            Set(Project,"",associate?"Проект Грани":null);
            Set(Project+@"\DefaultIcon","",associate?"\""+exe+"\",0":null);
            Set(Project+@"\shell\open\command","",associate?Command(folder):null);
            Set(Ext+@"\OpenWithProgids",ProgId,associate?"":null);
            Set(Cap,"ApplicationName",associate?"Грань":null);
            Set(Cap,"ApplicationDescription",associate?"Оформление чертежей и 3D-иллюстраций":null);
            Set(Cap+@"\FileAssociations",".gran",associate?ProgId:null);
            Set(Registered,Product,associate?Cap:null);
            string current=Read(Ext,"") as string;
            if(associate&&String.IsNullOrEmpty(current))Set(Ext,"",ProgId);
            if(!associate&&Same(current,ProgId))Set(Ext,"",null);
        }
        Set(Arp,"DisplayName",remove?null:"Грань");
        Set(Arp,"DisplayVersion",remove?null:Release);
        Set(Arp,"DisplayIcon",remove?null:"\""+exe+"\",0");
        Set(Arp,"UninstallString",remove?null:"\""+Path.Combine(folder,Uninstaller)+"\"");
        Set(Arp,"NoModify",remove?null:(object)1);
        Set(Arp,"NoRepair",remove?null:(object)1);
        Set(Arp,"EstimatedSize",remove?null:(object)(int)((bytes+1023)/1024));
        Set(Arp,"InstallLocation",remove?null:folder);
    }
    void Backup(string file){
        if(!File.Exists(file))return;
        CheckLink(file);
        string save=file+"."+Guid.NewGuid().ToString("N")+".bak";
        File.Move(file,save);
        undo.Push(()=>File.Move(save,file));
        cleanup.Push(()=>File.Delete(save));
    }
    void Ensure(string dir){
        if(Directory.Exists(dir)){CheckLink(dir);return;}
        Directory.CreateDirectory(dir);
        undo.Push(()=>Directory.Delete(dir,false));
    }
    void MakeLink(string dir,bool desktop,bool enabled){
        string path=Shortcut(desktop);
        if(File.Exists(path)&&!OwnedLink(path,dir)){
            if(enabled)throw new IOException("Уже есть другой ярлык «Грань». Переименуйте его или отключите создание ярлыка.");
            return;
        }
        Backup(path);
        if(enabled){
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            undo.Push(()=>File.Delete(path));
            Link(path,Path.Combine(dir,App),dir);
        }
    }
    internal static string[] Names(){
        return Text("files").Split(new[]{'\n','\r'},StringSplitOptions.RemoveEmptyEntries);
    }
    // Never use a path from the installed manifest as a deletion target.
    static Dictionary<string,string> Previous(string root,string manifest){
        string path=Path.Combine(root,manifest);
        var all=new Dictionary<string,string>();
        if(File.Exists(path)){
            CheckLink(path);
            foreach(string row in File.ReadAllLines(path)){
                var bits=row.Split('|');
                if(bits.Length==2)all[bits[0]]=bits[1];
            }
        }
        return all;
    }
    static string Target(string folder,string name){
        string path=Path.Combine(folder,name);
        for(string d=Path.GetDirectoryName(path);d!=null&&!Same(d,folder);d=Path.GetDirectoryName(d))
            if(Directory.Exists(d))CheckLink(d);
        return path;
    }
    internal int Apply(string destination,bool desktop,bool associate,bool remove,Action<int> progress,bool portable=false,Action<string> restart=null){
        if(portable&&remove)throw new InvalidOperationException();
        string root=Validate(destination,portable);
        string manifest=portable?"Gran.portable":State;
        if(remove&&(!Installed||!Same(root,InstallPath)))throw new IOException("Установка не найдена.");
        CheckRunning(root);
        var old=Previous(root,manifest);
        var hashes=new List<string>();
        var paths=Names().Where(n=>!portable||n!=Uninstaller).ToArray();
        int kept=0;
        long bytes=0;
        try{
            if(!remove)Ensure(root);
            int i=0;
            using(var zip=remove?null:new ZipArchive(Resource("payload"),ZipArchiveMode.Read)){
                foreach(string name in paths){
                    var file=Target(root,name);
                    string original;
                    if(File.Exists(file)&&(!old.TryGetValue(name,out original)||!Same(Hash(file),original))){
                        if(remove||name.StartsWith(@"examples\")){kept++;continue;}
                        throw new IOException("Файл изменён вручную. Сохраните его копию и освободите путь перед обновлением.\n"+name);
                    }
                    Backup(file);
                    if(!remove){
                        Ensure(Path.GetDirectoryName(file));
                        var item=zip.GetEntry(name.Replace('\\','/'));
                        using(var source=item.Open())
                        using(var output=File.Open(file,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                            undo.Push(()=>File.Delete(file));source.CopyTo(output);
                        }
                        hashes.Add(name+"|"+Hash(file));
                        bytes+=item.Length;
                    }
                    progress(++i*80/paths.Length);
                }
            }
            string state=Path.Combine(root,manifest);
            Backup(state);
            if(!remove){
                undo.Push(()=>File.Delete(state));
                File.WriteAllLines(state,hashes);
            }
            progress(86);
            if(!portable){
                MakeLink(root,false,!remove);
                MakeLink(root,true,!remove&&desktop);
                Register(root,!remove&&associate,remove,bytes);
            }
#if QA
            if(FailCommit)throw new IOException("QA rollback");
#endif
            progress(100);
            if(restart!=null)restart(Path.Combine(root,App));
        }catch{
            bool error=false;
            while(undo.Count!=0)try{undo.Pop()();}catch{error=true;}
            if(error)throw new IOException("Не удалось полностью отменить изменения. Проверьте папку установки и резервные файлы .bak.");
            throw;
        }
        undo.Clear();
        while(cleanup.Count!=0)try{cleanup.Pop()();}catch{kept++;}
        if(remove){
            var folders=paths.Select(n=>Path.GetDirectoryName(Path.Combine(root,n))).Distinct().OrderByDescending(s=>s.Length);
            foreach(var dir in folders)try{Directory.Delete(dir,false);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        if(!portable)Refresh();
        return kept;
    }
}
}
