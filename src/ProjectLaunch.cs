// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Linq;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Diagnostics;
using System.Runtime.InteropServices;

// Forward Explorer opens to a message-only window on this interactive desktop.
// WM_COPYDATA is synchronous. Copy and validate before scheduling UI work.
static class ProjectLaunch {
    const int Message=0x004A;
    static Mutex instance;
    static Receiver receiver;
    static string[] startup;
    static readonly IntPtr MessageParent=new IntPtr(-3);
    [StructLayout(LayoutKind.Sequential)]
    struct Payload { public IntPtr tag;public int length;public IntPtr data; }
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string type,string title);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(uint pid);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr window,int msg,IntPtr from,ref Payload data,uint flags,uint millis,out IntPtr reply);

    sealed class Receiver:NativeWindow {
        readonly Workbench442 main;
        public Receiver(Workbench442 main,string title){
            this.main=main;
            CreateHandle(new CreateParams{Caption=title,Parent=MessageParent});
        }
        protected override void WndProc(ref Message msg){
            if(msg.Msg!=Message){base.WndProc(ref msg);return;}
            msg.Result=IntPtr.Zero;
            if(msg.LParam==IntPtr.Zero||main.IsDisposed)return;
            try{
                var packet=(Payload)Marshal.PtrToStructure(msg.LParam,typeof(Payload));
                if(packet.tag.ToInt64()!=457||packet.length<2||packet.length>131072||packet.length%2!=0||packet.data==IntPtr.Zero)return;
                string value=Marshal.PtrToStringUni(packet.data,packet.length/2);
                var items=value.Split(new[]{'\0'},StringSplitOptions.RemoveEmptyEntries);
                if(items.Length>4096||items.Any(p=>p.Length<4||p[1]!=':'||p[2]!='\\'||!p.EndsWith(".gran",StringComparison.OrdinalIgnoreCase)))return;
                var paths=items.Select(Path.GetFullPath).ToArray();
                main.BeginInvoke(new Action(()=>main.RequestProjects(paths)));
                msg.Result=new IntPtr(1);
            }catch(Exception ex){Diagnostic454.Error("launch",ex);}
        }
    }
    static string title;
    static string resumeTab;
    static string Manifest(string id){
        return Path.Combine(Boot.root,"Resume-"+id+".txt");
    }
    internal static string PrepareResume(string version,string active,string[] files){
        if(files.Length==0)return null;
        if(files.Any(path=>!File.Exists(path)))throw new IOException("Один из открытых файлов недоступен. Сохраните проект перед обновлением.");
        string id=Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(Boot.root);
        try{
            File.WriteAllLines(Manifest(id),new[]{version,active??""}.Concat(files),Encoding.UTF8);
            return id;
        }catch{Forget(id);throw;}
    }
    internal static void Forget(string id){
        if(id!=null)try{File.Delete(Manifest(id));}catch(Exception e){Diagnostic454.Error("resume",e);}
    }
    internal static string[] Resume(string[] args){
        string arg=args.FirstOrDefault(x=>x.StartsWith("--resume=",StringComparison.Ordinal));
        Guid key;
        if(arg==null||!Guid.TryParseExact(arg.Substring(9),"N",out key))return new string[0];
        string id=key.ToString("N"),file=Manifest(id);
        try{
            if(!File.Exists(file))return new string[0];
            var lines=File.ReadAllLines(file,Encoding.UTF8);
            if(lines.Length>=3&&lines[0]==ReleaseFeed.Local){
                var files=lines.Skip(2).Where(p=>Path.IsPathRooted(p)&&p.EndsWith(".gran",StringComparison.OrdinalIgnoreCase)&&File.Exists(p)).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
                resumeTab=files.FirstOrDefault(p=>String.Equals(p,lines[1],StringComparison.OrdinalIgnoreCase));
                if(files.Length!=lines.Length-2)Diagnostic454.Error("resume",new IOException("Часть проектов недоступна после обновления."));
                return files;
            }
        }catch(Exception e){Diagnostic454.Error("resume",e);}
        finally{Forget(id);}
        return new string[0];
    }
    public static bool Start(string[] args){
        startup=args.Where(p=>p.Length>0&&!p.StartsWith("--")&&p.EndsWith(".gran",StringComparison.OrdinalIgnoreCase))
            .Select(Path.GetFullPath).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        startup=Resume(args).Concat(startup).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        using(var sha=System.Security.Cryptography.SHA256.Create()){
            string key=WindowsIdentity.GetCurrent().User.Value+"|"+Process.GetCurrentProcess().SessionId+"|"+Application.ExecutablePath.ToUpperInvariant();
            title="GranProject-"+BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(key))).Replace("-","");
        }
        bool first;
        instance=new Mutex(true,@"Local\"+title,out first);
        if(first)return true;
        try{
            var deadline=Stopwatch.StartNew();
            IntPtr hwnd;
            while((hwnd=FindWindowEx(MessageParent,IntPtr.Zero,null,title))==IntPtr.Zero){
                if(deadline.ElapsedMilliseconds>10000)throw new TimeoutException();
                Thread.Sleep(65);
            }
            uint pid;GetWindowThreadProcessId(hwnd,out pid);
            AllowSetForegroundWindow(pid);
            var text=String.Join("\0",startup);
            var packet=new Payload{tag=new IntPtr(457),length=2*(text.Length+1),data=Marshal.StringToHGlobalUni(text)};
            try{
                IntPtr reply;
                if(SendMessageTimeout(hwnd,Message,IntPtr.Zero,ref packet,0x22,10000,out reply)==IntPtr.Zero||reply.ToInt64()!=1)
                    throw new IOException("Project handoff failed");
            }finally{Marshal.FreeHGlobal(packet.data);}
        }catch(Exception e){
            Diagnostic454.Error("launch",e);
            MessageBox.Show("Не удалось связаться с открытой «Гранью». Повторите открытие через Ctrl+O в её окне.","Грань");
            Environment.ExitCode=1;
        }
        return false;
    }
    public static void Stop(){
        if(receiver!=null)receiver.DestroyHandle();
        if(instance!=null)instance.Dispose();
    }
    public static void Listen(Workbench442 main){
        if(title==null)return;
        receiver=new Receiver(main,title);
        if(startup.Length>0)main.RequestProjects(startup,resumeTab);
    }
}
partial class Workbench442 {
    readonly System.Collections.Generic.Queue<string> projects=new System.Collections.Generic.Queue<string>();
    bool openingProjects;
    public async void RequestProjects(string[] items,string restore=null){
        if(IsDisposed||closing)return;
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Maximized;
        Activate();
        foreach(string path in items)projects.Enqueue(path);
        if(openingProjects)return;
        openingProjects=true;
        try{
            while(projects.Count>0&&!closing&&!IsDisposed){
                if(checking){await Task.Delay(100);continue;}
                var current=Current;
                if(current==null||!await current.Loaded442)return;
                string path=projects.Dequeue();
                if(!File.Exists(path)){Notify442("Файл не найден или недоступен.\r\n"+path);continue;}
                await OpenPaths442(new[]{path},current);
            }
            if(restore!=null&&!closing&&!IsDisposed){
                var tab=FindFile(restore,null);
                if(tab!=null)Activate442(tab);
            }
        }catch(Exception e){Diagnostic454.Error("open",e);if(!IsDisposed)Notify442("Не удалось открыть проект. "+e.Message);}
        finally{openingProjects=false;}
    }
}
