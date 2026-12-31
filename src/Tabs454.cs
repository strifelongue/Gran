// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

partial class Studio {
    static Task<CoreWebView2Environment> shared442;
    readonly Workbench442 host442;
    readonly JavaScriptSerializer json442=new JavaScriptSerializer();
    public string File442,Loading442;
    public bool Dark5,English;
    public bool Released442,First442;
    public class State442 {
        public bool home{get;set;}
        public bool dirty{get;set;}
        public bool busy{get;set;}
        public bool modal{get;set;}
        public string name{get;set;}
    }
    public State442 Info=new State442{home=true};
    readonly TaskCompletionSource<bool> ready442=new TaskCompletionSource<bool>();
    public Task<bool> Loaded442 {get{return ready442.Task;}}
    public bool Saving442 {get{return saving;}}
    public string Label442 {
        get{
            string path=Loading442??File442;
            if(path!=null)return Path.GetFileNameWithoutExtension(path);
            return Info.home?(English?"Home":"Главная"):Info.name??(English?"New project":"Новый проект");
        }
    }
    public Task<string> Eval442(string script){return view.ExecuteScriptAsync(script);}
    public void Focus442(){
        if(view.IsDisposed||!Visible)return;
        view.Focus();
        if(Info.home&&recent422!=null&&Loaded442.IsCompleted)recent422.Refresh442();
    }
    public bool Already442(string path){
        if(host442==null)return false;
        var tab=host442.FindFile(path,this);
        if(tab==null)return false;
        host442.BeginInvoke(new Action(()=>host442.Activate442(tab)));
        return true;
    }
    // Send the selected document or validated MCP input to its dedicated
    // file input. WebView supplies a File object without loading it as base64.
    async Task Import447(string path,string selector="#file"){
        var core=view.CoreWebView2;
        var tree=json442.Deserialize<Dictionary<string,object>>(await core.CallDevToolsProtocolMethodAsync("DOM.getDocument","{}"));
        var root=(Dictionary<string,object>)tree["root"];
        var node=json442.Deserialize<Dictionary<string,object>>(await core.CallDevToolsProtocolMethodAsync("DOM.querySelector",json442.Serialize(new{nodeId=root["nodeId"],selector=selector})));
        if(Convert.ToInt32(node["nodeId"])==0)throw new IOException("Не удалось подготовить импорт.");
        if(selector=="#file")await Eval442("document.getElementById('file').value=''");
        await core.CallDevToolsProtocolMethodAsync("DOM.setFileInputFiles",json442.Serialize(new{nodeId=node["nodeId"],files=new[]{path}}));
    }
    public async Task ReadFile442(string path){
        try{
            if(!await Loaded442||IsDisposed)return;
            if(!String.Equals(Path.GetExtension(path),".gran",StringComparison.OrdinalIgnoreCase)){
                try{await Import447(path);}
                finally{Loading442=null;host442.Update442();}
                return;
            }
            var id=Guid.NewGuid().ToString("N");
            if(await Eval442("window.receive442("+json442.Serialize(id)+","+json442.Serialize(Path.GetFileName(path))+")")!="true")
                throw new IOException("Сначала завершите действие на начальной странице.");
            await recent422.Read442(path,id);
        }catch(Exception ex){Diagnostic454.Error("Tabs",ex);
            Loading442=null;
            if(!IsDisposed){
                view.CoreWebView2.PostWebMessageAsString("recent422:error:"+json442.Serialize(ex.Message));
                Boot.Log("Open "+ex.Message);
            }
        }
        host442.Update442();
    }
    public async Task<State442> Inspect442(){
        if(!Loaded442.IsCompleted||!Loaded442.Result)return null;
        return json442.Deserialize<State442>(await Eval442("window.info442()"));
    }
    public void Release442(){
        Released442=true;
        if(recovery!=null)recovery.Clean();
        confirmed=true; Close(); Dispose();
    }
    async Task Connect442(CoreWebView2 w){
        await w.AddScriptToExecuteOnDocumentCreatedAsync("window.first442="+(First442?"true":"false")+";"+@"window.host442=true;
window.addEventListener('keydown',e=>{
 if(!e.ctrlKey||e.altKey||e.metaKey)return;
 const cmd=e.code==='Tab'?(e.shiftKey?'previous':'next'):e.shiftKey?null:({KeyN:'new',KeyW:'close',KeyO:'pick'})[e.code];
 if(cmd){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||e.code==='Tab')window.chrome.webview.postMessage('tabs442:'+cmd)}
},true)");
        w.NavigationCompleted+=(sender,e)=>{
            if(!IsDisposed){
                ready442.TrySetResult(e.IsSuccess);
                if(First442)Splash456.Finish();
                if(Visible)view.Focus();
                host442.Update442();
            }
        };
        w.WebMessageReceived+=(sender,e)=>{
            if(e.Source!=home||IsDisposed||host442.IsDisposed)return;
            string msg=e.TryGetWebMessageAsString();
            if(msg==null||!msg.StartsWith("tabs442:",StringComparison.Ordinal))return;
            string cmd=msg.Substring(8);
            if(cmd=="unbind5"){File442=null;host442.Update442();return;}
            if(cmd=="lang:en"||cmd=="lang:ru"){
                English=cmd=="lang:en";
                if(host442.Current==this)host442.Update442();
                return;
            }
            if(cmd=="theme5:dark"||cmd=="theme5:light"){
                Dark5=cmd=="theme5:dark";
                if(host442.Current==this)host442.Update442();
                return;
            }
            if(cmd.StartsWith("state:")){
                Info=json442.Deserialize<State442>(cmd.Substring(6));
                host442.Update442();
                return;
            }
            var paths=new List<string>();
            if(cmd=="open"&&e.AdditionalObjects!=null){
                foreach(var obj in e.AdditionalObjects){
                    var f=obj as CoreWebView2File;
                    if(f!=null&&String.Equals(Path.GetExtension(f.Path),".gran",StringComparison.OrdinalIgnoreCase))paths.Add(f.Path);
                }
            }
            host442.BeginInvoke(new Action(()=>{
                if(!IsDisposed)host442.Command442(this,cmd,paths);
            }));
        };
    }
}

partial class Workbench442:Form {
    public readonly List<Studio> Docs=new List<Studio>();
    public Studio Current;
    readonly Panel area=new Panel{Dock=DockStyle.Fill};
    readonly Strip442 strip;
    bool checking,closing;
    public Workbench442(){
        Text="Грань 0.1.2"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Size=new Size(1420,930);MinimumSize=new Size(930,678);
        if(Boot.test){StartPosition=FormStartPosition.Manual;Location=new Point(-16000,-16000);ShowInTaskbar=false;}
        else WindowState=FormWindowState.Maximized;
        strip=new Strip442(this);
        Disposed+=(s,e)=>Clipboard443.Dispose();
        Controls.Add(area);Controls.Add(strip);
        if(Splash456.Active)Opacity=0;
        Shown+=(s,e)=>{
            if(Splash456.Active)Splash456.Attach(this);else Opacity=1;
            New442(null);ProjectLaunch.Listen(this);Test442();StartChecks();
        };
        FormClosing+=(s,e)=>{if(!closing){e.Cancel=true;if(!checking)BeginInvoke(new Action(()=>Close442(null)));}};
    }
    partial void Test442();
    bool darkCaption5;
    [System.Runtime.InteropServices.DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr window,int attribute,ref int value,int size);
    internal static void DarkTitle6(IntPtr window,bool dark){
            int mode=dark?1:0;
            if(DwmSetWindowAttribute(window,20,ref mode,4)!=0)DwmSetWindowAttribute(window,19,ref mode,4);
    }
    public void Update442(){
        if(IsDisposed||closing)return;
        if(Current!=null)Text=(Current.Info.dirty?"● ":"")+Current.Label442+"   —   "+(English?"Gran":"Грань")+" 0.1.2";
        bool dark=Current!=null&&Current.Dark5;
        if(IsHandleCreated&&darkCaption5!=dark){
            DarkTitle6(Handle,dark);
            darkCaption5=dark;
        }
        strip.Invalidate();
    }
    public Studio FindFile(string path,Studio except){
        string full=Path.GetFullPath(path);
        return Docs.Find(t=>t!=except&&(String.Equals(t.Loading442,full,StringComparison.OrdinalIgnoreCase)||String.Equals(t.File442,full,StringComparison.OrdinalIgnoreCase)));
    }
    public Studio New442(string path){
        if(closing||checking)return null;
        var t=new Studio(this){Loading442=path,First442=Docs.Count==0};
        t.FormClosed+=(s,e)=>{
            if(!t.Released442&&!closing&&!IsDisposed)BeginInvoke(new Action(()=>{
                if(!Docs.Contains(t))return;
                Docs.Remove(t);if(Current==t)Current=null;
                if(Docs.Count==0){closing=true;Close();}
                else Activate442(Current??Docs.Last());
            }));
        };
        Docs.Add(t);area.Controls.Add(t);
        Activate442(t);
        return t;
    }
    public void Activate442(Studio t){
        if(closing||checking||!Docs.Contains(t)||t.IsDisposed)return;
        if(Current!=t){
            if(Current!=null)Current.Hide();
            Current=t;t.BringToFront();t.Show();
        }
        t.Focus442();strip.Reveal();Update442();
    }
    public void Step442(int delta){
        if(Docs.Count>0)Activate442(Docs[(Docs.IndexOf(Current)+Docs.Count+delta)%Docs.Count]);
    }
    public const string Filter447="Все поддерживаемые файлы|*.gran;*.obj;*.glb;*.fbx;*.ifc;*.stl;*.igs;*.iges;*.sat;*.stp;*.step;*.dwg;*.dxf;*.pdf;*.png;*.jpg;*.jpeg|Проекты Грань|*.gran|Модели|*.obj;*.glb;*.fbx;*.ifc;*.stl;*.igs;*.iges;*.sat;*.step;*.stp|Чертежи|*.dwg;*.dxf;*.pdf|Изображения|*.png;*.jpg;*.jpeg";
    public void Command442(Studio t,string cmd,List<string> files=null){
        if(checking||closing||(t!=Current&&cmd!="open"))return;
        switch(cmd){
            case "help451":
                var topic=strip.Help451(strip.PointToClient(Cursor.Position));
                t.Eval442("window.stripGuide451('"+topic+"')");
                break;
            case "fonts":
                if(MessageBox.Show(this,English?"Install OpenGost Type A TT and Type B TT for this Windows user? Gran already includes them. The fonts will remain installed after removing Gran.":"Установить OpenGost Type A TT и Type B TT для текущего пользователя Windows? В Грани они уже доступны. Шрифты останутся в системе после удаления программы.",English?"AutoCAD fonts":"Шрифты для AutoCAD",MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes)break;
                try{
                    int installed=OpenGost.Install(AppDomain.CurrentDomain.BaseDirectory);
                    Notify442(English?((installed==0?"Fonts already installed.":"Both fonts installed.")+" Restart AutoCAD and select OpenGost Type A TT or OpenGost Type B TT."):(installed==0?"Шрифты уже установлены.":"Оба шрифта установлены.")+" Перезапустите AutoCAD. В списке шрифтов выберите OpenGost Type A TT или OpenGost Type B TT.");
                }catch(Exception ex){Notify442((English?"Could not install fonts. ":"Не удалось установить шрифты. ")+ex.Message);}
                break;
            case "releases":UpdateDialog();break;
            case "next":Step442(1);break;
            case "previous":Step442(-1);break;
            case "close":Close442(t);break;
            case "new":New442(null);break;
            case "pick":
                using(var d=new OpenFileDialog{Title=English?"Open file":"Открыть файл",Filter=English?Filter447.Replace("Все поддерживаемые файлы","All supported files").Replace("Проекты Грань","Gran projects").Replace("Модели","Models").Replace("Чертежи","Drawings").Replace("Изображения","Images"):Filter447,Multiselect=true}){
                    if(d.ShowDialog(this)==DialogResult.OK)Open442(d.FileNames,t);
                }break;
            case "open":Open442(files,t);break;
        }
    }
    public async void Open442(IEnumerable<string> paths,Studio source,bool chat=false){
        await OpenPaths442(paths,source,chat);
    }
    async Task OpenPaths442(IEnumerable<string> paths,Studio source,bool chat=false){
        try{
            foreach(string path in paths){
                if(closing||checking||IsDisposed)break;
                var match=FindFile(path,null);
                if(match!=null){Activate442(match);if(chat)await match.Eval442("window.showChat51?.()");continue;}
                Studio tab=null;
                if(source==Current&&source!=null&&source.File442==null&&source.Loading442==null&&source.Info.home){
                    var info=await source.Inspect442();
                    if(checking||closing||IsDisposed)break;
                    if(info!=null&&info.home&&!info.busy&&!info.modal&&!info.dirty&&source.Loading442==null&&!source.IsDisposed)tab=source;
                }
                source=null;
                match=FindFile(path,null);
                if(match!=null){Activate442(match);if(chat)await match.Eval442("window.showChat51?.()");continue;}
                if(tab==null)tab=New442(path);
                if(tab==null)return;
                tab.Loading442=path;Update442();
                await tab.ReadFile442(path);
                if(chat&&!tab.IsDisposed)await tab.Eval442("window.showChat51?.()");
            }
        }catch(Exception ex){Diagnostic454.Error("Tabs",ex);if(!IsDisposed)Notify442(ex.Message);}
    }
    void Notify442(string msg){
        if(Boot.test)Boot.Log(msg);
        else MessageBox.Show(this,msg,English?"Gran":"Грань",MessageBoxButtons.OK,MessageBoxIcon.Information);
    }
    public async void Close442(Studio one){
        if(checking||closing||one!=null&&!Docs.Contains(one))return;
        checking=true;
        try{
            var tabs=one==null?Docs.ToArray():new[]{one};
            var dirty=new List<string>();
            foreach(var t in tabs){
                var info=await t.Inspect442();
                if(info==null||t.Saving442||t.Loading442!=null||info.busy){
                    Notify442(English?"Finish the current operation in "+t.Label442+" and try closing again.":"Завершите текущее действие в проекте «"+t.Label442+"» и повторите закрытие.");return;
                }
                t.Info=info;
                if(info.dirty)dirty.Add(t.Label442);
            }
            if(dirty.Count>0){
                string text=(English?"Close without saving changes?":"Закрыть без сохранения изменений?")+"\r\n\r\n"+String.Join("\r\n",dirty.Select(x=>"•  "+x));
                if(Boot.test){Boot.Log("Protected "+text);return;}
                if(MessageBox.Show(this,text,English?"Gran":"Грань",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
            }
            if(one==null){
                closing=true;foreach(var t in tabs)t.Release442();
                Docs.Clear();Current=null;Close();return;
            }
            int i=Docs.IndexOf(one);
            Docs.Remove(one);if(one==Current)Current=null;
            one.Release442();checking=false;
            if(Docs.Count==0)New442(null);
            else Activate442(Current??Docs[Math.Min(i,Docs.Count-1)]);
        }catch(Exception ex){Diagnostic454.Error("Tabs",ex);Notify442((English?"Could not check project status. ":"Не удалось проверить состояние проекта. ")+ex.Message);}
        finally{checking=false;Update442();}
    }
}
