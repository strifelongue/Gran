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
    public bool English{get{return Current!=null&&Current.English;}}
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
        string caption=(English?"New version available · ":"Доступна версия ")+Available;
        int h=Math.Max(Font.Height,15);
        var title=new Font("Segoe UI",10f,FontStyle.Bold);
        int width=Math.Max(20*h,TextRenderer.MeasureText(caption,title).Width+6*h);
        var box=notice5=new Panel{Size=new Size(width,7*h),BackColor=Color.FromArgb(24,44,68),AccessibleName=caption};
        var msg=new Label{Text=caption,Font=title,ForeColor=Color.White,AutoSize=true,Location=new Point(h,h)};
        var close=new ReleaseButton{Text="×",AccessibleName=(English?"Dismiss notification":"Закрыть уведомление"),FlatStyle=FlatStyle.Flat,ForeColor=Color.White,Bounds=new Rectangle(width-3*h,h/2,2*h,2*h),Cursor=Cursors.Hand};
        close.FlatAppearance.BorderSize=0;close.Click+=(s,e)=>DismissNotice5();
        var action=new ReleaseButton{Primary=true,Text=(English?"View update   →":"Посмотреть обновление   →"),BackColor=Color.FromArgb(15,105,203),ForeColor=Color.White,FlatStyle=FlatStyle.Flat,Bounds=new Rectangle(h,3*h,width-2*h,3*h),Cursor=Cursors.Hand};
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
        if(closing||checking||openingProjects||projects.Count>0)throw new InvalidOperationException((English?"Wait for the project to open.":"Сначала завершите открытие проекта."));
        checking=true;
        try{
            var docs=Docs.ToArray();
            foreach(var t in docs){
                var info=await t.Inspect442();
                if(info==null||t.Saving442||t.Loading442!=null||info.busy||info.dirty||(!info.home&&String.IsNullOrEmpty(t.File442)))
                    throw new InvalidOperationException((English?"Finish editing and save the project \"":"Сначала завершите работу и сохраните изменения в проекте «")+t.Label442+(English?"\". Then retry the update.":"». Затем повторите обновление."));
            }
            if(projects.Count>0||Docs.Count!=docs.Length||!Docs.SequenceEqual(docs))throw new InvalidOperationException((English?"Wait for the projects to open":"Дождитесь открытия проектов."));
            using(var input=File.Open(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
                ReleaseFeed.Verify(input,release.Installer);
                var args="--wait-for-gran "+Process.GetCurrentProcess().Id;
                string folder=AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
                if(!File.Exists(Path.Combine(folder,"Gran.install"))&&!File.Exists(Path.Combine(folder,"Gran.portable")))
                    throw new InvalidOperationException((English?"No installation file found. Unpack the complete assembly from ZIP.":"Не найден файл установки. Распакуйте полную сборку из ZIP."));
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
    // The system paints a white arrow even with owner-drawn list items.
    // Keep the native keyboard, accessibility and drop-down behaviour.
    sealed class MirrorBox:ComboBox {
        protected override void WndProc(ref Message m){
            base.WndProc(ref m);
            const int WM_PAINT=0xF,WM_PRINT=0x317,WM_PRINTCLIENT=0x318;
            if(DrawMode!=DrawMode.OwnerDrawFixed||(m.Msg!=WM_PAINT&&m.Msg!=WM_PRINT&&m.Msg!=WM_PRINTCLIENT))return;
            using(var g=m.Msg!=WM_PAINT&&m.WParam!=IntPtr.Zero?Graphics.FromHdc(m.WParam):CreateGraphics())
            using(var fill=new SolidBrush(BackColor))
            using(var stroke=new Pen(ForeColor,1.5f)){
                int w=SystemInformation.VerticalScrollBarWidth+2,x=Width-w/2,y=Height/2;
                int r=Math.Max(3,Height/7);
                g.FillRectangle(fill,Width-w,0,w,Height);
                g.DrawRectangle(Focused?stroke:Pens.SlateGray,0,0,Width-1,Height-1);
                g.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                g.DrawLines(stroke,new[]{new Point(x-r,y-r/2),new Point(x,y+r/2),new Point(x+r,y-r/2)});
            }
        }
    }
    readonly Workbench442 host;
    bool English{get{return host.English;}}
    readonly Label title=new Label(),status=new Label();
    readonly TextBox details=new TextBox();
    readonly Button go=new ReleaseButton{Primary=true},cancel=new ReleaseButton();
    readonly CheckBox automatic=new CheckBox();
    readonly ProgressBar bar=new ProgressBar();
    readonly LinkLabel page=new LinkLabel(),versePage=new LinkLabel();
    readonly ComboBox mirror=new MirrorBox{DropDownStyle=ComboBoxStyle.DropDownList,AccessibleName="Источник обновлений"};
    readonly Label summary=new Label();
    int requestId;
    ReleaseFeed.Release release;
    CancellationTokenSource transfer;
    bool running;
    readonly bool installed=File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Gran.install"));
    readonly Color muted,warning;
    [System.Runtime.InteropServices.DllImport("uxtheme.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
    static extern int SetWindowTheme(IntPtr handle,string theme,string id);
    internal UpdatesWindow(Workbench442 parent){
        host=parent;
        Font=new Font("Segoe UI",10f);
        Text=(English?"Gran updates":"Обновления Грани");
        bool dark=parent.Current!=null&&parent.Current.Dark5;
        var ink=Color.FromArgb(12,35,65);
        var blue=dark?Color.FromArgb(130,195,255):Color.FromArgb(15,102,226);
        muted=dark?Color.FromArgb(173,190,209):Color.FromArgb(64,88,118);
        warning=dark?Color.FromArgb(255,176,132):Color.FromArgb(171,59,12);
        BackColor=dark?Color.FromArgb(29,40,54):Color.White;
        ForeColor=dark?Color.FromArgb(230,237,247):ink;
        ShowInTaskbar=false;
        FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=MinimizeBox=false;
        StartPosition=FormStartPosition.CenterParent;
        AutoScaleMode=AutoScaleMode.None;
        ClientSize=new Size(504,459);
        var head=new Label{Text=(English?"     G R A N      /      ":"     Г Р А Н Ь      /      ")+ReleaseFeed.Local,TextAlign=ContentAlignment.MiddleLeft,BackColor=ink,ForeColor=Color.White,Font=new Font(Font,FontStyle.Bold)};
        head.SetBounds(0,0,504,48);
        title.Font=new Font("Segoe UI Semibold",15f);title.SetBounds(24,131,455,36);
        status.SetBounds(25,174,456,49);status.ForeColor=muted;
        details.SetBounds(26,225,450,86);
        details.ReadOnly=true;details.Multiline=true;details.ScrollBars=ScrollBars.Vertical;
        details.BorderStyle=BorderStyle.None;details.BackColor=BackColor;details.ForeColor=ForeColor;
        var caption=new Label{Text=(English?"Update source":"Источник обновлений"),AutoSize=true,Location=new Point(24,66)};
        mirror.SetBounds(201,62,276,30);
        mirror.AccessibleName=caption.Text;
        mirror.Items.AddRange(new object[]{(English?"Auto  ·  latest version":"Авто  ·  самая новая версия"),"GitHub","GitVerse"});
        mirror.SelectedIndex=(int)host.Source;
        summary.SetBounds(25,99,452,25);summary.ForeColor=blue;
        mirror.SelectionChangeCommitted+=async (s,e)=>{
            try{host.Source=(ReleaseFeed.Mirror)mirror.SelectedIndex;}
            catch{mirror.SelectedIndex=(int)host.Source;status.Text=(English?"Could not save the selected mirror.":"Не удалось сохранить выбор зеркала.");return;}
            await Check();
        };
        versePage.Text=(English?"Gran on GitVerse ↗":"Грань на GitVerse ↗");versePage.LinkColor=blue;
        versePage.LinkBehavior=LinkBehavior.HoverUnderline;versePage.SetBounds(217,316,220,25);
        versePage.LinkClicked+=(s,e)=>{try{Process.Start(new ProcessStartInfo(ReleaseFeed.Verse+"/content/downloads/README.md"){UseShellExecute=true});}catch{status.Text=(English?"Could not open the browser":"Не удалось открыть браузер.");}};
        Controls.AddRange(new Control[]{caption,mirror,summary,versePage});
        page.Text=(English?"GitHub releases ↗":"Выпуски на GitHub ↗");page.LinkBehavior=LinkBehavior.HoverUnderline;page.LinkColor=blue;
        page.SetBounds(25,316,180,25);
        page.LinkClicked+=(s,e)=>{try{Process.Start(new ProcessStartInfo(ReleaseFeed.Site+"/releases"){UseShellExecute=true});}catch{status.Text=(English?"Could not open the browser":"Не удалось открыть браузер.");}};
        bar.SetBounds(26,343,451,4);bar.Visible=false;
        automatic.Text=(English?"Check for updates at startup and every 6 hours":"Проверять обновления при запуске и каждые 6 часов");
        automatic.Checked=host.AutoCheck;automatic.SetBounds(26,352,459,30);
        automatic.Click+=(s,e)=>{try{host.AutoCheck=automatic.Checked;}catch{automatic.Checked=host.AutoCheck;status.Text=(English?"Could not save settings":"Не удалось сохранить настройку.");}};
        cancel.Text=(English?"Close":"Закрыть");cancel.SetBounds(158,394,116,39);
        go.SetBounds(283,394,195,39);
        foreach(var b in new[]{cancel,go}){b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderColor=Color.FromArgb(203,217,235);b.Cursor=Cursors.Hand;}
        go.BackColor=Color.FromArgb(15,102,226);go.ForeColor=Color.White;go.FlatAppearance.BorderSize=0;
        cancel.Click+=(s,e)=>Close();
        go.Click+=async(s,e)=>{if(release==null)await Check();else await Install();};
        Controls.AddRange(new Control[]{head,title,status,details,page,bar,automatic,cancel,go});
        if(dark){
            head.BackColor=Color.FromArgb(32,54,76);
            cancel.FlatAppearance.BorderColor=Color.FromArgb(70,93,119);
            cancel.FlatAppearance.MouseOverBackColor=Color.FromArgb(37,69,99);
            go.FlatAppearance.MouseOverBackColor=Color.FromArgb(19,113,219);
            foreach(var link in new[]{page,versePage})link.ActiveLinkColor=link.VisitedLinkColor=blue;
            mirror.FlatStyle=FlatStyle.Flat;
            mirror.BackColor=Color.FromArgb(21,32,46);
            mirror.ForeColor=ForeColor;
            mirror.DrawMode=DrawMode.OwnerDrawFixed;
            mirror.ItemHeight=Font.Height+4;
            mirror.DrawItem+=(sender,e)=>{
                if(e.Index<0)return;
                bool selected=(e.State&DrawItemState.Selected)!=0;
                var bg=selected?Color.FromArgb(37,69,99):mirror.BackColor;
                using(var brush=new SolidBrush(bg))e.Graphics.FillRectangle(brush,e.Bounds);
                TextRenderer.DrawText(e.Graphics,mirror.GetItemText(mirror.Items[e.Index]),mirror.Font,e.Bounds,
                    ForeColor,TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine);
                e.DrawFocusRectangle();
            };
            HandleCreated+=(sender,e)=>Workbench442.DarkTitle6(Handle,true);
            foreach(var control in new Control[]{details,automatic,mirror})
                control.HandleCreated+=(sender,e)=>SetWindowTheme(control.Handle,"DarkMode_Explorer",null);
        }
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
        title.Text=newer?(English?"Gran update available · ":"Доступна Грань ")+value.Number:(English?"Gran is up to date":"Обновлений не найдено");
        status.Text=newer?(installed?(English?"Gran will be updated and restart automatically. Save changes in all projects.":"Грань обновится и перезапустится автоматически. Сохраните изменения во всех проектах."):(English?"Gran will be updated in the current folder and restarted. Save the changes in all projects.":"Грань обновится в текущей папке и перезапустится. Сохраните изменения во всех проектах.")):(English?"Installed version · ":"Установлена Грань ")+ReleaseFeed.Local+(English?". Available mirrors checked.":". Проверены доступные источники.");
        details.Text=newer?(value.body??"").Replace("\r","").Replace("\n","\r\n"):(English?"When an update is available, the version number and release notes appear here. Downloads start only when you choose Update.":"При появлении новой версии вверху окна появится её номер. Можно сразу установить последнюю версию. Загрузка начнётся только по вашему выбору.");
        go.Text=newer?(English?"Update  ·  ":"Обновить  ·  ")+(value.Installer.size/1048576d).ToString("0.#")+(English?" MB":" МБ"):(English?"Check again":"Проверить ещё раз");
        go.Enabled=true;
    }
    async Task Check(){
        int id=++requestId;
        release=null;
        summary.Text=(English?"Checking mirrors…":"Запрашиваем версии…");
        status.ForeColor=muted;
        title.Text=(English?"Checking for updates…":"Поиск обновлений…");status.Text=(English?"Checking stable releases.":"Проверяем стабильные выпуски.");details.Text="";
        go.Enabled=false;go.Text=(English?"Checking…":"Проверяем…");
        try{
            var result=await host.FindRelease();
            if(IsDisposed||id!=requestId)return;
            summary.Text=result.Summary(host.Source).Replace("нет связи",English?"offline":"нет связи");
            ShowRelease(result.Newer);
        }catch(Exception ex){
            if(IsDisposed||id!=requestId)return;
            summary.Text="";
            Diagnostic454.Error("release",ex);
            title.Text=(English?"Update check failed":"Проверка не завершена");status.ForeColor=warning;
            status.Text=ex is InvalidDataException?ex.Message:(English?"Could not check for updates. Select another mirror or try again later.":"Не удалось проверить выпуск. Выберите другое зеркало или повторите позже.");
            go.Text=(English?"Retry":"Повторить");go.Enabled=true;
        }
    }
    async Task Install(){
        if(running)return;
        transfer=new CancellationTokenSource();
        var token=transfer.Token;
        running=true;mirror.Enabled=false;go.Enabled=false;go.Text=(English?"Downloading…":"Загрузка…");cancel.Text=(English?"Cancel":"Отменить");
        title.Text=(English?"Downloading Gran ":"Загружаем Грань ")+release.Number;
        status.Text=(English?"Source · ":"Источник — ")+release.Source+(release.Alternate==null?"":(English?" with GitVerse fallback":" с резервом на GitVerse"))+(English?". Verifying size and SHA-256.":". Проверим размер и SHA-256.");
        bar.Value=0;bar.Visible=true;
        string file=null;
        try{
            IProgress<int> progress=new Progress<int>(p=>{if(!IsDisposed&&running)bar.Value=p;});
            file=await Task.Run(()=>ReleaseFeed.Download(release,Boot.root,token,progress.Report));
            token.ThrowIfCancellationRequested();
            cancel.Enabled=false;go.Text=(English?"Checking projects…":"Проверка проектов…");
            if(await host.LaunchUpdate(release,file)){
                file=null;running=false;Close();return;
            }
        }catch(Exception ex){
            ShowRelease(release);
            if(token.IsCancellationRequested)status.Text=(English?"Download canceled.":"Загрузка отменена.");
            else{
                Diagnostic454.Error("upgrade",ex);
                status.Text=ex is InvalidOperationException?ex.Message:ex is InvalidDataException?(English?"Checksum or size mismatch. Installer not started.":"Контрольная сумма или размер не совпали. Установщик не запущен."):(English?"Could not get or run the installer. Check the connection and access rights.":"Не удалось получить или запустить установщик. Проверьте соединение и права доступа.");
                status.ForeColor=warning;
            }
        }finally{
            ReleaseFeed.Discard(file);
            transfer.Dispose();transfer=null;running=false;
            if(!IsDisposed){mirror.Enabled=true;cancel.Text=(English?"Close":"Закрыть");cancel.Enabled=true;bar.Visible=false;}
        }
    }
}

sealed class ReleaseButton:Button {
    readonly PressPulse10 pulse;
    public ReleaseButton(){DoubleBuffered=true;pulse=new PressPulse10(this);}
    protected override void OnKeyDown(KeyEventArgs e){
        if(e.KeyCode==Keys.Space||e.KeyCode==Keys.Enter)pulse.Start(0);
        base.OnKeyDown(e);
    }
    public bool Primary;
    bool hover,down;
    protected override void OnMouseEnter(EventArgs e){base.OnMouseEnter(e);hover=true;Invalidate();}
    protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);hover=down=false;Invalidate();}
    protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left){down=true;pulse.Start(0);Invalidate();}}
    protected override void OnMouseUp(MouseEventArgs e){base.OnMouseUp(e);down=false;Invalidate();}
    protected override void OnPaint(PaintEventArgs e){
        var g=e.Graphics;
        var bg=Parent.BackColor;
        bool dark=bg.GetBrightness()<.5;
        g.Clear(bg);
        pulse.Paint(g,0,ClientRectangle);
        g.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
        int w=Width-2,h=Height-2,d=Math.Min(h,Math.Max(8,h/2));
        if(w<d||h<1)return;
        var fill=Primary?(!Enabled?0x405e80:down?0x104485:hover?0x146cd3:0x095abb):
            dark?(hover?0x334a64:0x253548):(hover?0xe1efff:0xf4f7fb);
        using(var path=new System.Drawing.Drawing2D.GraphicsPath()){
            path.AddArc(1,1,d,d,180,90);path.AddArc(w-d,1,d,d,270,90);
            path.AddArc(w-d,h-d,d,d,0,90);path.AddArc(1,h-d,d,d,90,90);path.CloseFigure();
            using(var brush=new SolidBrush(Color.FromArgb(fill|unchecked((int)0xff000000))))g.FillPath(brush,path);
            using(var pen=new Pen(Focused&&ShowFocusCues?Color.Orange:Primary?Color.FromArgb(56,135,222):FlatAppearance.BorderColor))g.DrawPath(pen,path);
        }
        TextRenderer.DrawText(g,Text,Font,ClientRectangle,Primary||dark?Color.White:Color.FromArgb(29,53,79),TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis);
    }
}
