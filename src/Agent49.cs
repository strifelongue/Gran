// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

partial class Studio {
    // Only the child process launched by the stdio server has this channel.
    // No listener, arbitrary script, or destination path supplied by a client.
    string agentOutput49;
    TaskCompletionSource<string> reply49;
    void AttachAgent49(CoreWebView2 core){
        Text="Грань  ·  MCP";
        core.Settings.AreDefaultScriptDialogsEnabled=false;
        core.ScriptDialogOpening+=(s,e)=>{Diagnostic454.Write("MCP dialog "+e.Message);};
        core.WebMessageReceived+=(s,e)=>{
            if(e.Source!=home || reply49==null)return;
            string msg=e.TryGetWebMessageAsString();
            if(msg!=null && msg.StartsWith("mcp49:",StringComparison.Ordinal))
                reply49.TrySetResult(msg.Substring(6));
        };
        core.NavigationCompleted+=AgentLoop49;
    }
    async void AgentLoop49(object sender, CoreWebView2NavigationCompletedEventArgs e){
        view.CoreWebView2.NavigationCompleted-=AgentLoop49;
        var utf=new UTF8Encoding(false);
        try{
            using(var input=new StreamReader(Console.OpenStandardInput(),utf))
            using(var output=new StreamWriter(Console.OpenStandardOutput(),utf){AutoFlush=true}){
                if(!e.IsSuccess||await Eval442("typeof window.runAgent49")==@"""undefined""")return;
                for(;;){
                    string line=await Task.Run(()=>input.ReadLine());
                    if(line==null)break;
                    // The launcher validates the path. Pass a browser File instead of three
                    // nested base64 copies of a potentially very large CAD document.
                    int sep=line.IndexOf(':');
                    if(sep>=0){
                        try{
                            var path=utf.GetString(Convert.FromBase64String(line.Substring(0,sep)));
                            if(!System.Text.RegularExpressions.Regex.IsMatch(path,@"^[A-Za-z]:[\\/][^:]+\.(gran|dwg|dxf|pdf|png|jpe?g|obj|step|stp|igs|iges|sat|stl|glb|fbx|ifc)$",System.Text.RegularExpressions.RegexOptions.IgnoreCase)||!File.Exists(path))throw new IOException("Invalid input path");
                            await Import447(path,"#input49");
                        }catch(Exception err){
                            output.WriteLine(json442.Serialize(new{error=err.Message}));continue;
                        }
                        line=line.Substring(sep+1);
                    }
                    if(line.Length==0||!System.Text.RegularExpressions.Regex.IsMatch(line,@"\A[A-Za-z0-9+/=]+\z"))break;
                    reply49=new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
                    for(int i=0;i<line.Length;i+=524288)
                        await Eval442("window.in49"+(i==0?"=":"+=")+"'"+line.Substring(i,Math.Min(524288,line.Length-i))+"';void 0");
                    await Eval442("window.runAgent49();void 0");
                    string result=await reply49.Task;
                    reply49=null;
                    if(agentOutput49!=null){
                        try{
                            if(result=="null"&&File.Exists(agentOutput49))
                                result="{\"blob\":\""+Convert.ToBase64String(File.ReadAllBytes(agentOutput49))+"\"}";
                        }finally{File.Delete(agentOutput49);agentOutput49=null;}
                    }
                    await Task.Run(()=>output.WriteLine(result));
                }
            }
        }catch(Exception ex){Diagnostic454.Error("MCP",ex);}
        finally{
            if(agentOutput49!=null)File.Delete(agentOutput49);
            confirmed=true;if(!IsDisposed)Close();
        }
    }
}
