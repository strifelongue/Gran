// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using Microsoft.Win32;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Collections.Generic;

internal static class OpenGost {
    const string Key=@"Software\Microsoft\Windows NT\CurrentVersion\Fonts";
    static readonly string[] Hashes={
        "F5C539D432E2FCEAE137AD746D4ACFDCCA941D2C7349F013A5BF60231D3E6D01",
        "98B28A48875A8EC4ED87CA0E96F00EEE65A5FF688ACBCDDBB0CFD2AA896D7C51"
    };
    static bool Matches(string path,int i){
        using(var sha=SHA256.Create())using(var stream=File.OpenRead(path))
            return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","")==Hashes[i];
    }
#if QA
    internal static string TestPath;
    internal static Dictionary<string,string> Registered=new Dictionary<string,string>();
    static string Read(string label){string path;return Registered.TryGetValue(label,out path)?path:null;}
    static void Register(string label,string path){if(path==null)Registered.Remove(label);else Registered[label]=path;}
    static int AddFontResourceW(string path){return 1;}
    static bool RemoveFontResourceW(string path){return true;}
    static void Notify(){}
#else
    [DllImport("gdi32.dll",CharSet=CharSet.Unicode,ExactSpelling=true)] static extern int AddFontResourceW(string path);
    [DllImport("gdi32.dll",CharSet=CharSet.Unicode,ExactSpelling=true)] static extern bool RemoveFontResourceW(string path);
    [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr w,uint m,IntPtr wp,IntPtr lp,uint flags,uint ms,out IntPtr value);
    static void Notify(){IntPtr result;SendMessageTimeout(new IntPtr(0xffff),0x1d,IntPtr.Zero,IntPtr.Zero,2,500,out result);}
    static string Read(string label){
        using(var key=Registry.CurrentUser.OpenSubKey(Key))return key==null?null:key.GetValue(label) as string;
    }
    static void Register(string label,string path){
        using(var key=Registry.CurrentUser.CreateSubKey(Key)){
            if(path!=null)key.SetValue(label,path);else key.DeleteValue(label,false);
        }
    }
#endif
    // Keep the installed fonts independent of upgrades and of the application uninstaller.
    internal static int Install(string root){
#if QA
        string dir=TestPath;
#else
        string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),@"Microsoft\Windows\Fonts");
#endif
        Directory.CreateDirectory(dir);
        var undo=new Stack<Action>();
        int count=0;
        try{
            for(int i=0;i<2;i++){
                string type=i==0?"A":"B";
                string label="OpenGost Type "+type+" TT (TrueType)";
                string file="OpenGostType"+type+"-Regular.ttf";
                string source=Path.Combine(root,"fonts",file),dest=Path.Combine(dir,file);
                if(!Matches(source,i))throw new IOException("Повреждён файл "+file);
                string registered=Read(label);
                if(registered!=null&&!String.Equals(dest,registered,StringComparison.OrdinalIgnoreCase))
                    throw new IOException("Уже зарегистрирована другая копия "+label+". Замена отменена.");
                if(File.Exists(dest)){
                    if(!Matches(dest,i))throw new IOException("Уже есть другой файл "+file+". Замена отменена.");
                    if(registered!=null)continue;
                }else{
                    File.Copy(source,dest,false);
                    undo.Push(()=>File.Delete(dest));
                }
                if(registered==null){
                    Register(label,dest);
                    undo.Push(()=>Register(label,null));
                }
                if(AddFontResourceW(dest)==0)throw new IOException("Windows не удалось подключить "+label);
                undo.Push(()=>RemoveFontResourceW(dest));
                count++;
            }
        }catch{
            while(undo.Count!=0)try{undo.Pop()();}catch{}
            throw;
        }
        if(count>0)Notify();
        return count;
    }
}
