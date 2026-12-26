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
    Task<ReleaseFeed.Report> lookup;
    string MirrorFile{get{return Path.Combine(Boot.root,"release-mirror");}}
    internal ReleaseFeed.Mirror Source {
        get{
            try{
                string name=File.ReadAllText(MirrorFile);
                if(name=="GitHub")return ReleaseFeed.Mirror.GitHub;
                if(name=="GitVerse")return ReleaseFeed.Mirror.GitVerse;
            }catch(IOException){}catch(UnauthorizedAccessException){}
            return ReleaseFeed.Mirror.Auto;
        }
        set{
            File.WriteAllText(MirrorFile,value.ToString());
            lookup=null;latest=null;announced5=null;
            DismissNotice5();strip.Reveal();
        }
    }
    ReleaseFeed.Release latest;
    internal string Available {get{return latest==null?null:latest.Number;}}
    string OfflineFlag{get{return Path.Combine(Boot.root,"no-release-check");}}
    internal bool AutoCheck{
        get{return !File.Exists(OfflineFlag);}
        set{if(value)File.Delete(OfflineFlag);else File.WriteAllText(OfflineFlag,"off");}
    }
    Panel notice5;
    string announced5;
    void PositionNotice5(){
        if(notice5!=null)notice5.Location=new Point(ClientSize.Width-notice5.Width-18,ClientSize.Height-notice5.Height-48);
    }
    void DismissNotice5(){
        if(notice5!=null){notice5.Dispose();notice5=null;}
    }
    void Announce5(){
        if(Available==null){DismissNotice5();return;}
        if(announced5==Available||!ContainsFocus||!Enabled||!Visible||WindowState==FormWindowState.Minimized)return;
        DismissNotice5();
        announced5=Available;
        string caption="Доступна версия "+Available;
        int h=Math.Max(Font.Height,15);
        var title=new Font("Segoe UI",10f,FontStyle.Bold);
        int width=Math.Max(20*h,TextRenderer.MeasureText(caption,title).Width+6*h);
        var box=notice5=new Panel{Size=new Size(width,7*h),BackColor=Color.FromArgb(24,44,68),AccessibleName=caption};
        var msg=new Label{Text=caption,Font=title,ForeColor=Color.White,AutoSize=true,Location=new Point(h,h)};
        var close=new Button{Text="×",AccessibleName="Закрыть уведомление",FlatStyle=FlatStyle.Flat,ForeColor=Color.White,Bounds=new Rectangle(width-3*h,h/2,2*h,2*h),Cursor=Cursors.Hand};
        close.FlatAppearance.BorderSize=0;close.Click+=(s,e)=>DismissNotice5();
        var action=new Button{Text="Посмотреть обновление   →",BackColor=Color.FromArgb(15,105,203),ForeColor=Color.White,FlatStyle=FlatStyle.Flat,Bounds=new Rectangle(h,3*h,width-2*h,3*h),Cursor=Cursors.Hand};
        action.FlatAppearance.BorderSize=0;action.Click+=(s,e)=>UpdateDialog();
        box.Controls.AddRange(new Control[]{msg,action,close});
        Controls.Add(box);PositionNotice5();box.BringToFront();
        var timeout=new System.Windows.Forms.Timer{Interval=15000};
        timeout.Tick+=(s,e)=>DismissNotice5();
        box.Disposed+=(s,e)=>{timeout.Dispose();title.Dispose();};
        timeout.Start();
    }
    void StartChecks(){
        if(Boot.test)return;
        Resize+=(s,e)=>{PositionNotice5();if(WindowState!=FormWindowState.Minimized)Announce5();};
        Activated+=(s,e)=>BeginInvoke(new Action(()=>{if(!closing&&!IsDisposed)Announce5();}));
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
    internal async Task<ReleaseFeed.Report> FindRelease(){
        if(lookup!=null)return await lookup;
        var mode=Source;
        var check=lookup=Task.Run(()=>ReleaseFeed.Inspect(mode,updateLife.Token));
        try{
            var result=await check;
            if(lookup==check&&!IsDisposed&&!closing){
                latest=result.Newer;
                strip.Reveal();Announce5();
            }
            return result;
        }finally{if(lookup==check)lookup=null;}
    }
    internal void UpdateDialog(){
        if(checking||closing||IsDisposed||!Enabled)return;
        DismissNotice5();
        using(var dialog=new UpdatesWindow(this))dialog.ShowDialog(this);
        announced5=Available;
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
    readonly LinkLabel page=new LinkLabel(),versePage=new LinkLabel();
    readonly ComboBox mirror=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,AccessibleName="Источник обновлений"};
    readonly Label summary=new Label();
    int requestId;
    ReleaseFeed.Release release;
    CancellationTokenSource transfer;
    bool running;
    readonly bool installed=File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Gran.install"));
    readonly Color ink=Color.FromArgb(12,35,65),blue=Color.FromArgb(15,102,226);
    internal UpdatesWindow(Workbench442 parent){
        host=parent;
        Font=new Font("Segoe UI",10f);
        Text="Обновления Грани";
        BackColor=Color.White;ForeColor=ink;ShowInTaskbar=false;
        FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=MinimizeBox=false;
        StartPosition=FormStartPosition.CenterParent;
        AutoScaleMode=AutoScaleMode.None;
        ClientSize=new Size(504,459);
        var head=new Label{Text="     Г Р А Н Ь      /      "+ReleaseFeed.Local,TextAlign=ContentAlignment.MiddleLeft,BackColor=ink,ForeColor=Color.White,Font=new Font(Font,FontStyle.Bold)};
        head.SetBounds(0,0,504,48);
        title.Font=new Font("Segoe UI Semibold",15f);title.SetBounds(24,131,455,36);
        status.SetBounds(25,174,456,49);status.ForeColor=Color.FromArgb(64,88,118);
        details.SetBounds(26,225,450,86);
        details.ReadOnly=true;details.Multiline=true;details.ScrollBars=ScrollBars.Vertical;
        details.BorderStyle=BorderStyle.None;details.BackColor=Color.White;details.ForeColor=ink;
        var caption=new Label{Text="Источник обновлений",AutoSize=true,Location=new Point(24,66)};
        mirror.SetBounds(201,62,276,30);
        mirror.Items.AddRange(new object[]{"Авто  ·  самая новая версия","GitHub","GitVerse"});
        mirror.SelectedIndex=(int)host.Source;
        summary.SetBounds(25,99,452,25);summary.ForeColor=blue;
        mirror.SelectionChangeCommitted+=async (s,e)=>{
            try{host.Source=(ReleaseFeed.Mirror)mirror.SelectedIndex;}
            catch{mirror.SelectedIndex=(int)host.Source;status.Text="Не удалось сохранить выбор зеркала.";return;}
            await Check();
        };
        versePage.Text="Грань на GitVerse ↗";versePage.LinkColor=blue;
        versePage.LinkBehavior=LinkBehavior.HoverUnderline;versePage.SetBounds(217,316,220,25);
        versePage.LinkClicked+=(s,e)=>{try{Process.Start(new ProcessStartInfo(ReleaseFeed.Verse+"/content/downloads/README.md"){UseShellExecute=true});}catch{status.Text="Не удалось открыть браузер.";}};
        Controls.AddRange(new Control[]{caption,mirror,summary,versePage});
        page.Text="Выпуски на GitHub ↗";page.LinkBehavior=LinkBehavior.HoverUnderline;page.LinkColor=blue;
        page.SetBounds(25,316,180,25);
        page.LinkClicked+=(s,e)=>{try{Process.Start(new ProcessStartInfo(ReleaseFeed.Site+"/releases"){UseShellExecute=true});}catch{status.Text="Не удалось открыть браузер.";}};
        bar.SetBounds(26,343,451,4);bar.Visible=false;
        automatic.Text="Проверять обновления при запуске и каждые 6 часов";
        automatic.Checked=host.AutoCheck;automatic.SetBounds(26,352,459,30);
        automatic.Click+=(s,e)=>{try{host.AutoCheck=automatic.Checked;}catch{automatic.Checked=host.AutoCheck;status.Text="Не удалось сохранить настройку.";}};
        cancel.Text="Закрыть";cancel.SetBounds(158,394,116,39);
        go.SetBounds(283,394,195,39);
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
        Shown+=async (s,e)=>{await Check();};
    }
    void ShowRelease(ReleaseFeed.Release value){
        release=value;
        bool newer=value!=null;
        title.Text=newer?"Доступна Грань "+value.Number:"Обновлений не найдено";
        status.Text=newer?(installed?"Грань обновится и перезапустится автоматически. Сохраните изменения во всех проектах.":"Грань обновится в текущей папке и перезапустится. Сохраните изменения во всех проектах."):"Установлена Грань "+ReleaseFeed.Local+". Проверены доступные источники.";
        details.Text=newer?(value.body??"").Replace("\r","").Replace("\n","\r\n"):"При появлении новой версии вверху окна появится её номер. Можно сразу установить последнюю версию. Загрузка начнётся только по вашему выбору.";
        go.Text=newer?"Обновить  ·  "+(value.Installer.size/1048576d).ToString("0.#")+" МБ":"Проверить ещё раз";
        go.Enabled=true;
    }
    async Task Check(){
        int id=++requestId;
        release=null;
        summary.Text="Запрашиваем версии…";
        status.ForeColor=Color.FromArgb(64,88,118);
        title.Text="Поиск обновлений…";status.Text="Проверяем стабильные выпуски.";details.Text="";
        go.Enabled=false;go.Text="Проверяем…";
        try{
            var result=await host.FindRelease();
            if(IsDisposed||id!=requestId)return;
            summary.Text=result.Summary(host.Source);
            ShowRelease(result.Newer);
        }catch(Exception ex){
            if(IsDisposed||id!=requestId)return;
            summary.Text="";
            Diagnostic454.Error("release",ex);
            title.Text="Проверка не завершена";
            status.Text=ex is InvalidDataException?ex.Message:"Не удалось проверить выпуск. Выберите другое зеркало или повторите позже.";
            go.Text="Повторить";go.Enabled=true;
        }
    }
    async Task Install(){
        if(running)return;
        transfer=new CancellationTokenSource();
        var token=transfer.Token;
        running=true;mirror.Enabled=false;go.Enabled=false;go.Text="Загрузка…";cancel.Text="Отменить";
        title.Text="Загружаем Грань "+release.Number;
        status.Text="Источник — "+release.Source+(release.Alternate==null?"":" с резервом на GitVerse")+". Проверим размер и SHA-256.";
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
            if(!IsDisposed){mirror.Enabled=true;cancel.Text="Закрыть";cancel.Enabled=true;bar.Visible=false;}
        }
    }
}
