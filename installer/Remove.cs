// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Threading;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;
[assembly: AssemblyTitle("Удаление Грани")]
[assembly: AssemblyVersion("0.0.61.0")]

namespace GranSetup {
static class Remove {
    [STAThread] static int Main(string[] args){
        Application.EnableVisualStyles();
        try{
            string folder=Deployment.InstallPath;
            if(!Deployment.Installed)throw new IOException("Установка не найдена.");
            string original=Path.Combine(folder,Deployment.Uninstaller),self=Application.ExecutablePath;
            if(String.Equals(self,original,StringComparison.OrdinalIgnoreCase)){
                if(MessageBox.Show("Удалить «Грань» из этой папки?\r\n\r\n"+folder+
                    "\r\n\r\nВаши проекты, настройки и файлы восстановления сохранятся.",
                    "Удаление Грани",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return 0;
                // A running image cannot be deleted. Relaunch the small remover outside the installation.
                var temp=Path.Combine(Path.GetTempPath(),"GranRemove-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(self,temp,false);
                Process.Start(new ProcessStartInfo(temp,"--finish "+Process.GetCurrentProcess().Id){UseShellExecute=false,WorkingDirectory=Path.GetTempPath()});
                return 0;
            }
            int pid;
            if(args.Length!=2||args[0]!="--finish"||!Int32.TryParse(args[1],out pid)||Deployment.Hash(original)!=Deployment.Hash(self))
                throw new IOException("Запустите удаление через раздел «Установленные приложения».");
            try{using(var parent=Process.GetProcessById(pid))parent.WaitForExit(5000);}catch(ArgumentException){}
            bool first;
            using(var mutex=new Mutex(true,@"Local\GranSetup457",out first)){
                if(!first)throw new IOException("Закройте установщик и повторите удаление.");
                var kept=new Deployment().Apply(folder,false,false,true,v=>{});
                MessageBox.Show(kept>0||Directory.Exists(folder)?"Грань удалена. Дополнительные и изменённые файлы оставлены в папке установки.":"Грань удалена.","Грань");
            }
            return 0;
        }catch(Exception e){MessageBox.Show(e.Message,"Удаление Грани",MessageBoxButtons.OK,MessageBoxIcon.Warning);return 1;}
    }
}
}
