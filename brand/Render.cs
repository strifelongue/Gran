// SPDX-License-Identifier: GPL-3.0-only
// Rasterizes the original SVGs through the same engine as the desktop UI.
using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Render : Form {
    readonly WebView2 web=new WebView2();
    int index;
    string[] entries;
    [STAThread] static void Main(){
        Application.EnableVisualStyles();
        Application.Run(new Render());
    }
    public Render(){
        ShowInTaskbar=false;
        StartPosition=FormStartPosition.Manual;
        Location=new System.Drawing.Point(-24000,-24000);
        Controls.Add(web);
        Shown+=async (sender,args)=>{
            try{
                var dir=AppDomain.CurrentDomain.BaseDirectory;
                CoreWebView2Environment.SetLoaderDllFolderPath(dir);
                await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"render-profile")));
                var w=web.CoreWebView2;
                entries=File.ReadAllLines("build/images.txt");
                w.WebMessageReceived+=(s,e)=>{
                    try{
                        var data=e.TryGetWebMessageAsString();
                        if(data.StartsWith("error"))throw new Exception(data);
                        File.WriteAllBytes(entries[index].Split(' ')[1],Convert.FromBase64String(data));
                        index++;
                        Next();
                    }catch(Exception ex){Fail(ex);}
                };
                w.NavigationCompleted+=(s,e)=>Next();
                w.NavigateToString(@"<!doctype html><script>
                function paint(data,w,h){
                  const image=new Image(),c=document.createElement('canvas');
                  c.width=w;c.height=h;
                  image.onload=()=>{try{c.getContext('2d').drawImage(image,0,0,w,h);
                     chrome.webview.postMessage(c.toDataURL().split(',')[1])}catch(e){chrome.webview.postMessage('error '+e)}};
                  image.onerror=()=>chrome.webview.postMessage('error SVG');
                  image.src='data:image/svg+xml;base64,'+data
                }</script>");
            }catch(Exception ex){Fail(ex);}
        };
    }
    void Fail(Exception ex){Console.Error.WriteLine(ex);Environment.ExitCode=1;Close();}
    async void Next(){
        try{
            if(index==entries.Length){Close();return;}
            var a=entries[index].Split(' ');
            await web.ExecuteScriptAsync("paint('"+Convert.ToBase64String(File.ReadAllBytes(a[0]))+"',"+a[2]+","+a[3]+")");
        }catch(Exception ex){Fail(ex);}
    }
}
