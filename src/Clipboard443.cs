// SPDX-License-Identifier: GPL-3.0-only
// See WEBVIEW2-EXCEPTION.txt for the additional permission.
using System;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

// One slot per workbench. Bytes stay in the shared environment, including
// when the source document is closed. No files or system clipboard writes.
partial class Workbench442 {
    public readonly SheetClipboard443 Clipboard443=new SheetClipboard443();
}

sealed class SheetClipboard443:IDisposable {
    [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    CoreWebView2SharedBuffer buffer;
    string token,kind,sequence;
    Studio writer;
    readonly System.Collections.Generic.Dictionary<Studio,string[]> waiting=new System.Collections.Generic.Dictionary<Studio,string[]>();
    readonly System.Windows.Forms.Timer timeout=new System.Windows.Forms.Timer{Interval=30000};
    public SheetClipboard443(){
        timeout.Tick+=(s,e)=>Abort("Истекло время копирования. Повторите Ctrl+C.");
    }
    void Drop(){
        timeout.Stop();
        if(buffer!=null)buffer.Close();
        buffer=null;writer=null;token=null;
    }
    void Abort(string reason){
        if(writer!=null)writer.Reply443("failed:"+token+":"+reason);
        Drop();
        foreach(var p in waiting)p.Key.Reply443("error:"+p.Value[1]+":"+reason);
        waiting.Clear();
    }
    public void Dispose(){Drop();waiting.Clear();timeout.Dispose();}
    public void Detach(Studio tab){
        waiting.Remove(tab);
        if(writer==tab)Abort("Копирование не завершилось.");
    }
    void Read(Studio tab,string[] p){
        if(tab.IsDisposed)return;
        if(writer!=null){waiting[tab]=p;return;}
        if(buffer==null||p[2]==token){tab.Reply443("local:"+p[1]);return;}
        try{
            tab.Transfer443(buffer,false,json.Serialize(new {read443=p[1],token,kind,sequence}));
        }catch(Exception e){tab.Reply443("error:"+p[1]+":"+e.Message);}
    }
    public void Message(Studio tab,CoreWebView2Environment env,string text){
        var p=text.Split(':');
        if(p.Length<2)return;
        if(p[0]=="read"&&p.Length==3){Read(tab,p);return;}
        if(p[0]=="put"&&p.Length==4){
            Guid id;int size;
            if(!Guid.TryParse(p[1],out id)||!int.TryParse(p[3],out size)||size<=0||(p[2]!="cad"&&p[2]!="sheet"))return;
            if(writer!=null)Abort("Буфер обновлён.");else Drop();
            writer=tab;token=p[1];kind=p[2];sequence=GetClipboardSequenceNumber().ToString();
            try{
                buffer=env.CreateSharedBuffer((ulong)size);
                tab.Transfer443(buffer,true,json.Serialize(new {write443=token}));
                timeout.Start();
            }catch(Exception e){Abort(e.Message);}
            return;
        }
        if(tab!=writer||p[1]!=token)return;
        if(p[0]=="cancel"){Abort("Не удалось передать выделение.");return;}
        if(p[0]!="done")return;
        timeout.Stop();writer=null;
        tab.ClearOlder443(token);
        foreach(var q in waiting)Read(q.Key,q.Value);
        waiting.Clear();
    }
}
partial class Studio {
    const string Prefix443="clip443:";
    public void ClearOlder443(string token){
        foreach(var tab in host442.Docs)
            if(tab!=this)tab.Reply443("changed:"+token);
    }
    void Connect443(CoreWebView2 w){
        var slot=host442.Clipboard443;
        FormClosed+=(sender,e)=>slot.Detach(this);
        w.WebMessageReceived+=(sender,e)=>{
            if(IsDisposed||e.Source!=home||host442.IsDisposed)return;
            var text=e.TryGetWebMessageAsString();
            if(text!=null&&text.StartsWith(Prefix443,StringComparison.Ordinal))
                slot.Message(this,env416,text.Substring(Prefix443.Length));
        };
    }
    public void Reply443(string text){
        if(IsDisposed||view.IsDisposed)return;
        try{view.CoreWebView2.PostWebMessageAsString(Prefix443+text);}
        catch(Exception e){Boot.Log("Clipboard "+e.Message);}
    }
    public void Transfer443(CoreWebView2SharedBuffer buffer,bool write,string data){
        view.CoreWebView2.PostSharedBufferToScript(buffer,write?CoreWebView2SharedBufferAccess.ReadWrite:CoreWebView2SharedBufferAccess.ReadOnly,data);
    }
}
