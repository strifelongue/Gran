# SPDX-License-Identifier: GPL-3.0-only
"""Run after build.py. Build a single user-level installer and the local test harness."""
from pathlib import Path
import subprocess, sys, os, zipfile

root = Path(__file__).resolve().parents[1]
os.chdir(root)
build = root / 'build' / 'setup'
build.mkdir(exist_ok=True, parents=True)
dotnet = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319'
exe = 'Грань.exe'
payload = {}
for path in sorted(Path('dist').rglob('*')):
    if path.is_file():
        name = path.relative_to('dist')
        if name.as_posix()=='Gran.portable':continue
        if name.parts[0] not in {'app','fonts','brand','licenses','examples',exe,'INSTALL.md','CHANGELOG.md','LICENSE','CONTRIBUTING.md','README.md','README.en.md','MCP.md','WEBVIEW2-EXCEPTION.txt','THIRD-PARTY-NOTICES.txt','NOTICE.txt','SOURCES.md'}:
            raise ValueError(name)
        if path.suffix.lower()=='.gran' and name.as_posix() not in ('examples/Flange.gran','examples/Plate-A3.gran','examples/K-01.gran'):
            raise ValueError(name)
        payload['Грань.exe' if path.name==exe else name.as_posix()] = path
assert 'Грань.exe' in payload and 'app/gran.html' in payload
payload['Uninstall.exe'] = build/'Uninstall.exe'
(build/'files').write_text('\n'.join(n.replace('/','\\') for n in payload),encoding='utf8')
def compile(output, entry, resources, test=False):
    args = [dotnet/'csc.exe','/nologo','/platform:x64','/optimize+','/codepage:65001','/target:'+('exe' if test else 'winexe'),
        '/win32manifest:installer\\app.manifest','/win32icon:src\\app.ico','/out:'+str(output),
        '/reference:System.IO.Compression.dll','/reference:Microsoft.CSharp.dll']
    if entry=='Setup':
        args.extend('/reference:'+str(dotnet/'WPF'/(n+'.dll')) for n in ('PresentationFramework','PresentationCore','WindowsBase'))
        args.extend(['/reference:System.Xaml.dll',r'src\OpenGost.cs'])
    if test:args.extend(['/define:QA','installer\\Test.cs'])
    for k,v in dict(files=build/'files',**resources).items():
        args.append('/resource:'+str(v)+','+k)
    subprocess.run(args+['installer\\Deployment.cs','installer\\'+entry+'.cs'],check=True)

compile(payload['Uninstall.exe'],'Remove',{})
with zipfile.ZipFile(build/'data.zip','w',zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    for name,file in payload.items():z.write(file,name)
(build/'license').write_text('\n\n'.join(Path(n).read_text('utf-8-sig') for n in ('NOTICE.txt','WEBVIEW2-EXCEPTION.txt','LICENSE','THIRD-PARTY-NOTICES.txt','licenses/OpenGost-OFL.txt')),encoding='utf8')
(build/'size').write_text(str(sum(p.stat().st_size for p in payload.values())))
assets=dict(ui=root/'installer/Setup.xaml',art=root/'brand/setup.png',payload=build/'data.zip',license=build/'license',size=build/'size')
output=build/'Gran-0.1.0-Setup-x64.exe'
compile(output,'Setup',assets)
print(output)
if '--test' in sys.argv:
    qa=build/'InstallerTest.exe'
    compile(qa,'Setup',assets,True)
    test=subprocess.run([qa],cwd=build,timeout=120,creationflags=subprocess.CREATE_NO_WINDOW,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    print(test.stdout.decode('utf-8','replace'))
    test.check_returncode()
