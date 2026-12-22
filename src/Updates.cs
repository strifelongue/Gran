// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Linq;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;

partial class Workbench442 {
    readonly CancellationTokenSource updateLife=new CancellationTokenSource();
    readonly System.Windows.Forms.Timer updateClock=new System.Windows.Forms.Timer();
    Task<ReleaseFeed.Release> lookup;
    ReleaseFeed.Release latest;
    internal string Available {get{return latest==null?null:latest.Number;}}
    string OfflineFlag{get{return Path.Combine(Boot.root,"no-release-check");}}
    internal bool AutoCheck{
        get{return !File.Exists(OfflineFlag);}
        set{if(value)File.Delete(OfflineFlag);else File.WriteAllText(OfflineFlag,"off");}
    }
    void StartChecks(){
        if(Boot.test)return;
        updateClock.Interval=4500;
        updateClock.Tick+=async (sender,e)=>{
            updateClock.Interval=6*60*60*1000;
            if(closing||IsDisposed||!AutoCheck)return;
            try{await FindRelease();}catch(Exception ex){if(!closing)Diagnostic454.Error("release",ex);}
        };
        updateClock.Start();
        Disposed+=(s,e)=>{updateClock.Dispose();updateLife.Cancel();};
        Task.Run(()=>{try{ReleaseFeed.Cleanup(Boot.root);}catch(Exception ex){Diagnostic454.Error("update-cache",ex);}});
    }
    internal async Task<ReleaseFeed.Release> FindRelease(){
        if(lookup!=null)return await lookup;
        try{
            lookup=Task.Run(()=>ReleaseFeed.Check(updateLife.Token));
            latest=await lookup;
            if(!IsDisposed&&!closing)strip.Reveal();
            return latest;
        }finally{lookup=null;}
    }
    internal void UpdateDialog(){
        if(checking||closing||IsDisposed||!Enabled)return;
        using(var dialog=new UpdatesWindow(this,latest))dialog.ShowDialog(this);
    }
    internal async Task<bool> LaunchUpdate(ReleaseFeed.Release release,string file){
        if(closing||checking||openingProjects||projects.Count>0)throw new InvalidOperationException("Сначала завершите открытие проекта.");
        checking=true;
        try{
            var docs=Docs.ToArray();
            foreach(var t in docs){
                var info=await t.Inspect442();
                if(info==null||t.Saving442||t.Loading442!=null||info.busy||info.dirty||(!info.home&&String.IsNullOrEmpty(t.File442)))
                    throw new InvalidOperationException("Сначала завершите работу и сохраните изменения в проекте «"+t.Label442+"». Затем повторите обновление.");
            }
            if(projects.Count>0||Docs.Count!=docs.Length||!Docs.SequenceEqual(docs))throw new InvalidOperationException("Дождитесь открытия проектов.");
            using(var input=File.Open(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
                ReleaseFeed.Verify(input,release.Installer);
                var args="--wait-for-gran "+Process.GetCurrentProcess().Id;
                string folder=AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
                if(!File.Exists(Path.Combine(folder,"Gran.install"))&&!File.Exists(Path.Combine(folder,"Gran.portable")))
                    throw new InvalidOperationException("Не найден файл установки. Распакуйте полную сборку из ZIP.");
                args+=(File.Exists(Path.Combine(folder,"Gran.install"))?" --installed ":" --portable ")+"\""+folder+"\"";
                var token=ProjectLaunch.PrepareResume(release.Number,Current==null?null:Current.File442,
                    docs.Select(t=>t.File442).Where(p=>!String.IsNullOrEmpty(p)).ToArray());
                if(token!=null)args+=" "+token;
                try{
                    using(var child=Process.Start(new ProcessStartInfo(file,args){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(file)})){
                        if(child==null)throw new IOException();
                    }
                }catch{ProjectLaunch.Forget(token);throw;}
            }
            closing=true;
            BeginInvoke(new Action(()=>{
                foreach(var t in docs)t.Release442();
                Docs.Clear();Current=null;Close();
            }));
            return true;
        }finally{checking=false;}
    }
}

sealed class UpdatesWindow:Form {
    readonly Workbench442 host;
    readonly Label title=new Label(),status=new Label();
    readonly TextBox details=new TextBox();
    readonly Button go=new Button(),cancel=new Button();
    readonly CheckBox automatic=new CheckBox();
    readonly ProgressBar bar=new ProgressBar();
    readonly LinkLabel page=new LinkLabel();
    ReleaseFeed.Release release;
    CancellationTokenSource transfer;
    bool running;
    readonly bool installed=File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Gran.install"));
    readonly Color ink=Color.FromArgb(12,35,65),blue=Color.FromArgb(15,102,226);
    internal UpdatesWindow(Workbench442 parent,ReleaseFeed.Release known){
        host=parent;
        Font=new Font("Segoe UI",10f);
        Text="Обновления Грани";
        BackColor=Color.White;ForeColor=ink;ShowInTaskbar=false;
        FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=MinimizeBox=false;
        StartPosition=FormStartPosition.CenterParent;
        AutoScaleMode=AutoScaleMode.None;
        ClientSize=new Size(504,383);
        var head=new Label{Text="     Г Р А Н Ь      /      "+ReleaseFeed.Local,TextAlign=ContentAlignment.MiddleLeft,BackColor=ink,ForeColor=Color.White,Font=new Font(Font,FontStyle.Bold)};
        head.SetBounds(0,0,504,48);
        title.Font=new Font("Segoe UI Semibold",15f);title.SetBounds(24,62,455,36);
        status.SetBounds(25,106,456,49);status.ForeColor=Color.FromArgb(64,88,118);
        details.SetBounds(26,155,450,86);
        details.ReadOnly=true;details.Multiline=true;details.ScrollBars=ScrollBars.Vertical;
        details.BorderStyle=BorderStyle.None;details.BackColor=Color.White;details.ForeColor=ink;
        page.Text="Выпуски на GitHub ↗";page.LinkBehavior=LinkBehavior.HoverUnderline;page.LinkColor=blue;
        page.SetBounds(25,245,206,25);
        page.LinkClicked+=(s,e)=>{try{Process.Start(new ProcessStartInfo(ReleaseFeed.Site+"/releases"){UseShellExecute=true});}catch{status.Text="Не удалось открыть браузер.";}};
        bar.SetBounds(26,272,451,4);bar.Visible=false;
        automatic.Text="Проверять обновления при запуске и каждые 6 часов";
        automatic.Checked=host.AutoCheck;automatic.SetBounds(26,280,459,30);
        automatic.Click+=(s,e)=>{try{host.AutoCheck=automatic.Checked;}catch{automatic.Checked=host.AutoCheck;status.Text="Не удалось сохранить настройку.";}};
        cancel.Text="Закрыть";cancel.SetBounds(158,322,116,39);
        go.SetBounds(283,322,195,39);
        foreach(var b in new[]{cancel,go}){b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderColor=Color.FromArgb(203,217,235);b.Cursor=Cursors.Hand;}
        go.BackColor=blue;go.ForeColor=Color.White;go.FlatAppearance.BorderSize=0;
        cancel.Click+=(s,e)=>Close();
        go.Click+=async(s,e)=>{if(release==null)await Check();else await Install();};
        Controls.AddRange(new Control[]{head,title,status,details,page,bar,automatic,cancel,go});
        CancelButton=cancel;
        float scale;
        using(var dc=CreateGraphics())scale=dc.DpiX/96f;
        if(scale>1.05f)Scale(new SizeF(scale,scale));
        FormClosing+=(s,e)=>{if(running){e.Cancel=true;if(cancel.Enabled&&transfer!=null)transfer.Cancel();}};
        Shown+=async (s,e)=>{if(known!=null)ShowRelease(known);else await Check();};
    }
    void ShowRelease(ReleaseFeed.Release value){
        release=value;
        bool newer=value!=null;
        title.Text=newer?"Доступна Грань "+value.Number:"У вас последняя версия";
        status.Text=newer?(installed?"Грань обновится и перезапустится автоматически. Сохраните изменения во всех проектах.":"Грань обновится в текущей папке и перезапустится. Сохраните изменения во всех проектах."):"Установлена Грань "+ReleaseFeed.Local+". Новых стабильных выпусков на GitHub нет.";
        details.Text=newer?(value.body??"").Replace("\r","").Replace("\n","\r\n"):"При появлении новой версии вверху окна появится её номер. Можно сразу установить последнюю версию. Загрузка начнётся только по вашему выбору.";
        go.Text=newer?"Обновить  ·  "+(value.Installer.size/1048576d).ToString("0.#")+" МБ":"Проверить ещё раз";
        go.Enabled=true;
    }
    async Task Check(){
        title.Text="Поиск обновлений…";status.Text="Проверяем стабильные выпуски на GitHub.";details.Text="";
        go.Enabled=false;go.Text="Проверяем…";
        try{
            var result=await host.FindRelease();
            if(!IsDisposed)ShowRelease(result);
        }catch(Exception ex){
            if(IsDisposed)return;
            Diagnostic454.Error("release",ex);
            title.Text="Проверка не завершена";
            status.Text="Не удалось получить подтверждённые данные о выпуске. Проверьте подключение к GitHub или повторите позже.";
            go.Text="Повторить";go.Enabled=true;
        }
    }
    async Task Install(){
        if(running)return;
        transfer=new CancellationTokenSource();
        var token=transfer.Token;
        running=true;go.Enabled=false;go.Text="Загрузка…";cancel.Text="Отменить";
        title.Text="Загружаем Грань "+release.Number;
        status.Text="Проверим размер файла и контрольную сумму SHA-256.";
        bar.Value=0;bar.Visible=true;
        string file=null;
        try{
            IProgress<int> progress=new Progress<int>(p=>{if(!IsDisposed&&running)bar.Value=p;});
            file=await Task.Run(()=>ReleaseFeed.Download(release,Boot.root,token,progress.Report));
            token.ThrowIfCancellationRequested();
            cancel.Enabled=false;go.Text="Проверка проектов…";
            if(await host.LaunchUpdate(release,file)){
                file=null;running=false;Close();return;
            }
        }catch(Exception ex){
            ShowRelease(release);
            if(token.IsCancellationRequested)status.Text="Загрузка отменена.";
            else{
                Diagnostic454.Error("upgrade",ex);
                status.Text=ex is InvalidOperationException?ex.Message:ex is InvalidDataException?"Контрольная сумма или размер не совпали. Установщик не запущен.":"Не удалось получить или запустить установщик. Проверьте соединение и права доступа.";
                status.ForeColor=Color.FromArgb(171,59,12);
            }
        }finally{
            ReleaseFeed.Discard(file);
            transfer.Dispose();transfer=null;running=false;
            if(!IsDisposed){cancel.Text="Закрыть";cancel.Enabled=true;bar.Visible=false;}
        }
    }
}
