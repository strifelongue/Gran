// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using System.Threading.Tasks;
static class Diagnostic454 {
    static readonly object gate=new object();
    static DateTime next;
    static int count;
    const int limit=1048576;
    static string Dir {get{return Path.Combine(Boot.root,"Logs");}}
    public static string FileName {get{return Path.Combine(Dir,"errors.log");}}
    public static void Install(){
        AppDomain.CurrentDomain.UnhandledException+=(s,a)=>Error("fatal",a.ExceptionObject as Exception);
        TaskScheduler.UnobservedTaskException+=(s,a)=>Error("task",a.Exception.GetBaseException());
    }
    public static void Error(string area,Exception e){
        if(e is OperationCanceledException)return;
        try{Write(area+" "+(e==null?"Exception":e.GetType().Name+" 0x"+e.HResult.ToString("X8")));}catch{}
    }
    public static void Write(string detail){
        try{
            lock(gate){
                var now=DateTime.UtcNow;
                if(now>=next){next=now.AddSeconds(10);count=0;}
                if(++count>40)return;
                Directory.CreateDirectory(Dir);
                string row=now.ToString("O")+"  "+typeof(Boot).Assembly.GetName().Version+"  "+detail+"\r\n";
                var f=new FileInfo(FileName);
                if(f.Exists && f.Length+Encoding.UTF8.GetByteCount(row)>limit){
                    string backup=Path.Combine(Dir,"errors.1.log");
                    File.Delete(backup);File.Move(FileName,backup);
                }
                File.AppendAllText(FileName,row,new UTF8Encoding(false));
            }
        }catch{}
    }
    public static void Receive(Form owner,string code){
        if(code=="open"){
            if(Boot.test){Boot.Log("OPEN 454");return;}
            owner.BeginInvoke((Action)(()=>Show(owner)));return;
        }
        if(code.Length<80 && Regex.IsMatch(code,@"\A(js|promise|operation|cad|pdf|dxf|recovery|import|save):(Error|TypeError|RangeError|SyntaxError|ReferenceError|InvalidStateError|QuotaExceededError|DataError|NetworkError):[0-9]{1,6}:[0-9]{1,9}\z"))
            Write(code);
    }
    static void Show(Form owner){
        if(owner.IsDisposed)return;
        bool en=owner is Studio&&((Studio)owner).English;
        try{
            string body=File.Exists(FileName)?File.ReadAllText(FileName):"";
            using(var form=new Form{Text=en?"Error log · UTC":"Журнал ошибок · время UTC",Width=850,Height=480,StartPosition=FormStartPosition.CenterParent,ShowInTaskbar=false}){
                var box=new TextBox{ReadOnly=true,Multiline=true,WordWrap=false,ScrollBars=ScrollBars.Both,Dock=DockStyle.Fill,Text=body.Length==0?(en?"No errors recorded.":"Ошибок пока нет."):body};
                form.Controls.Add(box);
                form.Controls.Add(new TextBox{ReadOnly=true,Dock=DockStyle.Top,Text=FileName});
                form.Shown+=(s,e)=>{box.SelectionStart=box.TextLength;box.ScrollToCaret();};
                form.ShowDialog(owner);
            }
        }catch{MessageBox.Show(owner,en?"Could not open the error log.":"Не удалось открыть журнал ошибок.",en?"Gran":"Грань");}
    }
}
