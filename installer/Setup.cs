// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Input;
using System.Windows.Controls;
using System.Windows.Media.Imaging;
using System.Windows.Markup;
using Microsoft.Win32;

[assembly: AssemblyTitle("Грань")]
[assembly: AssemblyProduct("Грань")]
[assembly: AssemblyVersion("0.0.61.0")]

namespace GranSetup {
sealed class Wizard {
    readonly Window win;
    bool working,finished;
    string folder;
    T Find<T>(string name) where T:class {return (T)win.FindName(name);}
    TextBlock Label(string n){return Find<TextBlock>(n);}
    Button Btn(string n){return Find<Button>(n);}
    CheckBox Option(string n){return Find<CheckBox>(n);}
    TextBox Field{get{return Find<TextBox>("Folder");}}
    public Wizard(){
        using(var stream=Deployment.Resource("ui"))win=(Window)XamlReader.Load(stream);
        win.Width=Math.Min(win.Width,Math.Min(SystemParameters.WorkArea.Width-24,(SystemParameters.WorkArea.Height-20)*870/540));
        win.Height=win.Width*540/870;
        using(var stream=Deployment.Resource("art")){
            var image=new BitmapImage();
            image.BeginInit();image.StreamSource=stream;image.CacheOption=BitmapCacheOption.OnLoad;image.EndInit();
            Find<Image>("Artwork").Source=image;
        }
        win.MouseLeftButtonDown+=(s,e)=>{if(e.ButtonState==MouseButtonState.Pressed&&e.GetPosition(win).Y<52)win.DragMove();};
        win.Closing+=(s,e)=>e.Cancel=working;
        win.KeyDown+=(s,e)=>{if(e.Key==Key.Escape&&!working)win.Close();};
        Btn("Dismiss").Click+=(s,e)=>win.Close();
        bool update=Deployment.Installed;
        Label("Title").Text=update?"Обновление Грани":"Установка Грани";
        win.Title=Label("Title").Text;
        int mb=(int)Math.Ceiling(Int64.Parse(Deployment.Text("size"))/1048576d);
        Label("Subtitle").Text="Для текущего пользователя   ·   "+mb+" МБ на диске";
        Field.Text=update?Deployment.InstallPath:Deployment.DefaultFolder;
        Field.ToolTip=Field.Text;
        if(update){
            Btn("OK").Content="Обновить  →";
            Option("Desktop").IsChecked=Deployment.Desktop;
            Option("Associate").IsChecked=Deployment.Association;
            Field.IsReadOnly=true;
            Btn("Browse").IsEnabled=false;
        }
        Field.TextChanged+=(s,e)=>{Field.ToolTip=Field.Text;Label("Warning").Text="";};
        Btn("Browse").Click+=(s,e)=>{
            using(var pick=new System.Windows.Forms.FolderBrowserDialog()){
                pick.Description="Выберите пустую папку. В непустой папке будет создана подпапка Gran.";
                pick.SelectedPath=Directory.Exists(Field.Text)?Field.Text:Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                if(pick.ShowDialog()!=System.Windows.Forms.DialogResult.OK)return;
                try{
                    string dir=pick.SelectedPath;
                    Field.Text=Directory.EnumerateFileSystemEntries(dir).Any()?Path.Combine(dir,"Gran"):dir;
                    Field.CaretIndex=Field.Text.Length;Field.ScrollToEnd();
                }catch(Exception ex){Error(ex);}
            }
        };
        Action hint=()=>{
            Label("Hint").Text=Option("Associate").IsChecked!=true?"Текущая установка не будет связана с файлами .gran.":
                Deployment.OtherDefault?"Для .gran уже выбрана другая программа. После установки выбор можно изменить в Windows.":
                "Двойной щелчок по файлу откроет проект в Грани.";
        };
        Option("Associate").Click+=(s,e)=>hint();hint();
        Btn("DefaultApps").Click+=(s,e)=>Shell("ms-settings:defaultapps");
        Btn("License").Click+=(s,e)=>{
            if(finished){win.Close();return;}
            var viewer=new Window{Owner=win,Title="Лицензия Грани",Width=win.Width*.86,Height=win.Height*.9,WindowStartupLocation=WindowStartupLocation.CenterOwner,
                Content=new TextBox{Text=Deployment.Text("license"),IsReadOnly=true,TextWrapping=TextWrapping.Wrap,FontSize=14,Padding=new Thickness(22),VerticalScrollBarVisibility=ScrollBarVisibility.Auto}};
            viewer.KeyDown+=(a,k)=>{if(k.Key==Key.Escape)viewer.Close();};
            viewer.ShowDialog();
        };
        Btn("OK").Click+=(s,e)=>Next();
    }
    void Shell(string file){
        try{Process.Start(new ProcessStartInfo(file){UseShellExecute=true});}
        catch(Exception ex){Error(ex);}
    }
    static bool HasWebView(){
        const string key=@"Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
        foreach(var hive in new[]{RegistryHive.LocalMachine,RegistryHive.CurrentUser})
            using(var root=RegistryKey.OpenBaseKey(hive,RegistryView.Registry32))
            using(var k=root.OpenSubKey(key)){
                var version=k==null?null:k.GetValue("pv") as string;
                if(!String.IsNullOrEmpty(version)&&version!="0.0.0.0")return true;
            }
        return false;
    }
    void Error(Exception ex){
        Label("Warning").Text=(ex is UnauthorizedAccessException)?"Нет доступа для записи. Выберите папку в своём профиле.":ex.Message;
        Label("Warning").ToolTip=ex.Message;
    }
    void Busy(bool value){
        working=value;
        Btn("OK").IsEnabled=Btn("Dismiss").IsEnabled=Btn("License").IsEnabled=!value;
        Find<StackPanel>("Progress").Visibility=value?Visibility.Visible:Visibility.Collapsed;
        Find<StackPanel>("Options").Visibility=value||finished?Visibility.Collapsed:Visibility.Visible;
    }
    async void Next(){
        if(working)return;
        if(finished){
            if(!HasWebView()){
                Shell("https://developer.microsoft.com/microsoft-edge/webview2/");return;
            }
            try{
                Process.Start(new ProcessStartInfo(Path.Combine(folder,Deployment.App)){WorkingDirectory=folder,UseShellExecute=false});
                win.Close();
            }catch(Exception ex){Error(ex);}
            return;
        }
        Label("Warning").Text="";
        try{
            folder=Deployment.Validate(Field.Text);
            bool desktop=Option("Desktop").IsChecked==true,assoc=Option("Associate").IsChecked==true;
            Busy(true);
            Label("Step").Text="Копируем файлы…";
            var progress=Find<ProgressBar>("Bar");progress.Value=0;
            int kept=await Task.Run(()=>new Deployment().Apply(folder,desktop,assoc,false,value=>win.Dispatcher.Invoke(()=>{
                progress.Value=value;
                if(value>=86)Label("Step").Text="Настраиваем запуск…";
            })));
            finished=true;
            Find<StackPanel>("Finished").Visibility=Visibility.Visible;
            Label("Title").Text="Грань установлена";
            Label("Subtitle").Text="Версия "+Deployment.Release+"   ·   Windows x64";
            Label("Result").Text=assoc?"Откройте проект .gran двойным щелчком. Если Windows предложит выбрать приложение, укажите «Грань».":"Запускайте программу из меню «Пуск».";
            if(assoc&&Deployment.OtherDefault){
                Label("Result").Text="В Windows для .gran выбрана другая программа. Выберите «Грань» в приложениях по умолчанию.";
                Btn("DefaultApps").Visibility=Visibility.Visible;
            }
            Btn("OK").Content="Открыть Грань  →";
            Btn("License").Content="Закрыть";
            if(Option("Fonts").IsChecked==true){
                try{OpenGost.Install(folder);Label("Result").Text+=" Шрифты установлены. Перезапустите AutoCAD.";}
                catch(Exception ex){Error(new IOException("Грань установлена. Шрифты можно установить позже в настройках. "+ex.Message));}
            }
            if(kept>0)Label("Warning").Text="Изменённые примеры сохранены.";
            if(!HasWebView()){
                Label("Warning").Text="Для запуска нужен Microsoft Edge WebView2 Runtime. Установите его с сайта Microsoft.";
                Btn("OK").Content="Получить WebView2 ↗";
            }
        }catch(Exception ex){Error(ex);}
        finally{Busy(false);}
    }
    public void Show(){win.ShowDialog();}
#if QA
    internal void Preview(string file,string target){
        Field.Text=Path.Combine(@"C:\","Users","Designer",@"AppData\Local\Programs\Gran");
        win.WindowStartupLocation=WindowStartupLocation.Manual;win.Left=-16000;win.Top=-16000;win.ShowInTaskbar=false;
        win.ContentRendered+=async (s,e)=>{
            var image=new RenderTargetBitmap(870,540,96,96,System.Windows.Media.PixelFormats.Pbgra32);
            image.Render((System.Windows.Media.Visual)win.Content);
            var enc=new PngBitmapEncoder();enc.Frames.Add(BitmapFrame.Create(image));
            using(var f=File.Create(file))enc.Save(f);
            Field.Text=target;
            Btn("OK").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
            for(int i=0;i<300&&working;i++)await Task.Delay(50);
            win.Close();
        };
        Show();
        if(!finished)throw new IOException("Installation screen failed: "+Label("Warning").Text);
    }
#endif
    internal static void Upgrade(string folder,bool portable,Action<string> restart){
        folder=Deployment.Validate(folder,portable);
        if(!portable&&(!Deployment.Installed||!String.Equals(Deployment.InstallPath,folder,StringComparison.OrdinalIgnoreCase)))
            throw new IOException("Папка текущей установки не найдена.");
        var exe=Path.Combine(folder,Deployment.App);
        if(!File.Exists(exe))throw new IOException("Программа не найдена.");
        var version=AssemblyName.GetAssemblyName(exe).Version;
        if(version>=typeof(Wizard).Assembly.GetName().Version)
            throw new IOException("Эта или более новая версия уже установлена.");
        new Deployment().Apply(folder,!portable&&Deployment.Desktop,!portable&&Deployment.Association,false,x=>{},portable,restart);
    }
    static bool FromFeed(){
        var path=new FileInfo(Assembly.GetExecutingAssembly().Location);
        var cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GranStudio","Updates");
        Guid id;
        return path.Directory.Parent!=null&&String.Equals(path.Directory.Parent.FullName,cache,StringComparison.OrdinalIgnoreCase)
            &&Guid.TryParseExact(path.Directory.Name,"N",out id)&&path.Name=="Gran-"+Deployment.Release+"-Setup-x64.exe";
    }
    [STAThread] static int Main(string[] args){
        try{
            int parent;
            Guid key=Guid.Empty;
            bool resume=args.Length==5&&Guid.TryParseExact(args[4],"N",out key);
            bool updating=(args.Length==2||args.Length==4||resume)&&args[0]=="--wait-for-gran"&&FromFeed();
            string origin=null;
            if(updating){
                if(args.Length>=4&&args[2]!="--portable"&&args[2]!="--installed")throw new IOException("Неизвестный режим установки.");
                if(!Int32.TryParse(args[1],out parent)||parent<=0)throw new IOException("Неизвестный процесс.");
                try{
                    using(var app=Process.GetProcessById(parent)){
                        try{origin=app.MainModule.FileName;}catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
                        if(!app.WaitForExit(30000))throw new IOException("Грань не закрылась. Повторите обновление позже.");
                    }
                }catch(ArgumentException){}
            }
            bool first;
            using(var mutex=new Mutex(true,@"Local\GranSetup457",out first)){
                if(!first){MessageBox.Show("Установщик уже открыт.","Грань");return 1;}
#if QA
                Test.Run();
#else
                if(updating){
                    bool portable=args.Length>=4&&args[2]=="--portable";
                    string folder=args.Length>=4?args[3]:Deployment.InstallPath;
                    bool legacyPortable=args.Length==2&&(!Deployment.Installed||
                        (origin!=null&&!String.Equals(origin,Path.Combine(folder,Deployment.App),StringComparison.OrdinalIgnoreCase)));
                    if(!legacyPortable){
                        if(folder==null||(origin!=null&&!String.Equals(origin,Path.Combine(folder,Deployment.App),StringComparison.OrdinalIgnoreCase)))
                            throw new IOException("Путь к программе изменился. Запустите обновление заново.");
                        Upgrade(folder,portable,exe=>{
                            using(var child=Process.Start(new ProcessStartInfo(exe,"--no-splash"+(resume?" --resume="+key.ToString("N"):"")){WorkingDirectory=folder,UseShellExecute=false})){
                                if(child==null)throw new IOException("Не удалось перезапустить Грань.");
                            }
                        });
                        return 0;
                    }
                }
                new Wizard().Show();
#endif
            }
            return 0;
        }catch(Exception ex){
#if QA
            Console.WriteLine(ex);
#else
            MessageBox.Show(ex.Message,"Установка Грани");
#endif
            return 1;
        }
    }
}
}
