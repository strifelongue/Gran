# SPDX-License-Identifier: GPL-3.0-only
"""Isolated Windows integration test. Start by file name and send two Explorer-style opens."""
from pathlib import Path
import tempfile, shutil, subprocess, sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import build
run=build.run
folder=Path(tempfile.mkdtemp(prefix='tabs-',dir=root/'build')).resolve()
profile=folder/'session'
profile.mkdir()
shutil.copytree(root/'dist/app',folder/'app')
exe=folder/'Грань.exe'
for p in (root/'src').glob('*.cs'):
    source=build.read(p)
    if p.name=='ProjectLaunch.cs':
        source=source.replace('MessageBox.Show("Не удалось связаться с открытой «Гранью». Повторите открытие через Ctrl+O в её окне.","Грань");','File.WriteAllText("failure",e.ToString());')
    if p.name=='Gran4540.cs':
        source=source.replace('root=test?', 'root=args!=null?').replace('if(!test) MessageBox.Show','if(test) MessageBox.Show')
    if p.name=='Tabs454.cs':
        source=source.replace('Test442();StartChecks();','Test442();')
        source=source.replace('if(Boot.test){StartPosition','if(!Boot.test){StartPosition')
        source=source.replace('if(Boot.test)Boot.Log(msg);','if(!Boot.test)File.WriteAllText("failure",msg);')
        source=source.replace('partial void Test442();',r'''async void Test442(){
            try{
                for(int i=0;i<320;i++){
                    await Task.Delay(100);
                    if(File.Exists("end"))break;
                    // Opening another file may activate a new WebView while Inspect442 awaits.
                    var doc=Current;
                    if(doc==null||doc.File442==null||!doc.Loaded442.IsCompleted)continue;
                    var state=await doc.Inspect442();
                    if(doc!=Current||state==null||state.home||state.busy)continue;
                    var fonts=await doc.Eval442("['A','B'].every(t=>Array.from(document.fonts).some(f=>f.family.includes('OpenGost Type '+t+' TT')&&f.status==='loaded'))");
                    if(doc!=Current||fonts!="true")continue;
                    // Both files live in the temporary profile. A save dialog here
                    // would leave the test waiting for the keyboard shortcut.
                    string marker="Shortcut5-"+Docs.IndexOf(doc);
                    if(!File.Exists(marker)){
                        string path=doc.File442;
                        File.SetLastWriteTimeUtc(path,new DateTime(2001,1,1));
                        var result=await doc.Eval442("!document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',key:'ы',ctrlKey:true,cancelable:true,bubbles:true}))");
                        for(int j=0;j<90 && (doc.Saving442||File.GetLastWriteTimeUtc(path).Year==2001);j++)await Task.Delay(50);
                        if(result!="true"||doc.File442!=path||File.GetLastWriteTimeUtc(path).Year==2001)
                            throw new Exception("Ctrl+S failed for "+path);
                        File.WriteAllText(marker,path);
                    }
                    string status=Docs.Count+" "+Path.GetFileName(Current.File442);
                    if(!openingProjects&&Docs.Count==2&&Current==Docs[0]&&!File.Exists("token")){
                        var token=ProjectLaunch.PrepareResume(ReleaseFeed.Local,Current.File442,new[]{Docs[0].File442,Docs[1].File442});
                        File.WriteAllText("token",token);
                    }
                    File.WriteAllText("tabs",status);
                }
            }catch(Exception e){File.WriteAllText("failure",e.ToString());}
            finally{closing=true;Close();}
        }''')
    (folder/p.name).write_text(source,encoding='utf-8-sig')

def compile_test(*args):
    if '/target:winexe' in args:
        run(*[('/out:'+str(exe)) if str(x).startswith('/out:') else (folder/x.name if isinstance(x,Path) and x.suffix=='.cs' else x) for x in args])
build.run=compile_test
build.build()
a,b=profile/'Вид номер 1.gran',profile/'Профиль №2.GRAN'
shutil.copyfile(root/'examples/Flange.gran',a)
shutil.copyfile(root/'examples/Plate-A3.gran',b)
def wait_for(status):
    import time
    for _ in range(110):
        if (profile/'failure').exists():raise RuntimeError(build.read(profile/'failure'))
        if (profile/'tabs').exists() and build.read(profile/'tabs')==status:
            print('OK',status,flush=True)
            return
        time.sleep(.1)
    raise RuntimeError('Expected '+status)
def launch(path):
    return subprocess.Popen([exe,'--no-splash',path],cwd=profile,creationflags=subprocess.CREATE_NO_WINDOW)
first=launch(a)
try:
    wait_for('1 '+a.name)
    for project in [b,a]:
        assert launch(project).wait(timeout=12)==0,(profile/'failure').read_text('utf8')
        wait_for('2 '+project.name)
finally:
    (profile/'end').touch()
    first.wait(timeout=12)

assert (profile/'Shortcut5-0').read_text('utf8')==str(a)
assert (profile/'Shortcut5-1').read_text('utf8')==str(b)
print('OK Ctrl+S in two independent projects')
# The updater forwards only a single-use token, never the project names.
token=(profile/'token').read_text('utf8')
manifest=profile/'wvtest'/('Resume-'+token+'.txt')
assert manifest.exists()
(profile/'end').unlink()
(profile/'tabs').unlink()
resumed=launch('--resume='+token)
try:
    wait_for('2 '+a.name)
    assert not manifest.exists()
    assert launch(b).wait(timeout=12)==0
    wait_for('2 '+b.name)
    print('OK restored two tabs, focus and single use')
finally:
    (profile/'end').touch()
    resumed.wait(timeout=12)
