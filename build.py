# SPDX-License-Identifier: GPL-3.0-only
"""Windows x64. No Visual Studio installation or administrator privileges needed."""
import base64, hashlib, json, os, shutil, subprocess, sys, tarfile, urllib.request, zipfile
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)
src, obj, dist, cache = map(Path, ('src', 'build', 'dist', '.cache'))
step = dist / 'app/step'
for p in (obj, step, cache):
    p.mkdir(exist_ok=True, parents=True)

def read(name):
    return Path(name).read_text('utf-8-sig')

def run(*args):
    if str(args[0]).lower().endswith('csc.exe'):
        args = [str(x)[:1] + str(x)[1:].replace('/', '\\') for x in args]
    subprocess.run([str(x) for x in args], check=True)

def b64(data):
    return base64.b64encode(data).decode('ascii')

def js(value):
    return json.dumps(value, ensure_ascii=False).replace('</', r'<\/')

def restore():
    for name, info in json.loads(read('dependencies.json')).items():
        target = cache / name
        tmp = target.with_suffix(target.suffix + '.part')
        if not target.exists():
            if '--offline' in sys.argv:
                raise FileNotFoundError(target)
            print('Downloading', name, flush=True)
            with urllib.request.urlopen(info['url'], timeout=100) as response, tmp.open('wb') as f:
                shutil.copyfileobj(response, f)
        source = target if target.exists() else tmp
        if hashlib.sha256(source.read_bytes()).hexdigest() != info['sha256']:
            raise ValueError(f'SHA-256 mismatch for {source}')
        if source == tmp:
            tmp.replace(target)

def assets():
    with tarfile.open(cache/'occt.tgz') as t:
        for ext in ('js','wasm'):
            name = 'occt-import-js.' + ext
            (step/name).write_bytes(t.extractfile('package/dist/' + name).read())
    with tarfile.open(cache/'wrapper.tgz') as t:
        (obj/'cube.stp').write_bytes(t.extractfile('occt-import-js-0.0.23/test/testfiles/cube-10x10mm/Cube 10x10.stp').read())
    with tarfile.open(cache/'pdf.tgz') as t:
        pdf = t.extractfile('package/build/pdf.min.js').read().decode()
        worker = t.extractfile('package/build/pdf.worker.min.js').read()
    gallery = json.loads(read(src/'guide-images.json'))
    for entry in gallery.values():
        entry['src'] = 'data:image/png;base64,' + b64((src / entry.pop('image')).read_bytes())
    notices = '\n\n'.join(read(n) for n in ('NOTICE.txt','WEBVIEW2-EXCEPTION.txt','LICENSE','THIRD-PARTY-NOTICES.txt'))
    html = read(src/'gran.html')
    for key, value in dict(LOGODARK=read('brand/logo-dark.svg'), LOGOLIGHT=read('brand/logo-light.svg'),
                           ASSEMBLY=read('brand/assembly.svg'), PDFJS=pdf, WORKER=b64(worker), GALLERY=js(gallery),
                           RUST=b64((obj/'core.wasm').read_bytes()), NOTICES=js(notices)).items():
        token = '@@' + key + '@@'
        if html.count(token) != 1:
            raise ValueError(token)
        html = html.replace(token,value)
    (dist/'app/gran.html').write_bytes(html.encode())
    for name in ('LICENSE','NOTICE.txt','THIRD-PARTY-NOTICES.txt','WEBVIEW2-EXCEPTION.txt','README.md','SOURCES.md','CONTRIBUTING.md','CHANGELOG.md'):
        shutil.copyfile(name,dist/name)
    shutil.copytree('licenses', dist/'licenses', dirs_exist_ok=True)
    for folder in ('brand','examples'):
        (dist/folder).mkdir(exist_ok=True)
    for picture in ('banner.png','start.png','editor.png','sheet.png','installer.png'):
        shutil.copyfile(Path('brand')/picture,dist/'brand'/picture)
    shutil.copyfile('brand/README.md',dist/'brand/README.md')
    shutil.copyfile('examples/Flange.gran',dist/'examples/Flange.gran')
    shutil.copyfile('examples/Plate-A3.gran',dist/'examples/Plate-A3.gran')
    shutil.copyfile('INSTALL.md',dist/'INSTALL.md')

def build():
    restore()
    clang = os.environ.get('GRAN_CLANG','x86_64-w64-mingw32-clang++.exe')
    rust = os.environ.get('GRAN_RUSTC','rustc.exe')
    run(clang,'-std=c++17','-O2','-ffp-contract=off','-static','-shared','src/native/edge417.cpp',
        '-ld3d11','-ld3dcompiler','-Wl,--no-insert-timestamp','-s','-o',obj/'GranEdge417.dll')
    run(rust,'--edition=2021','--crate-type=cdylib','--target=wasm32-unknown-unknown',
        '-Copt-level=3','-Cpanic=abort','-Cstrip=symbols','src/native/core27.rs','-o',obj/'core.wasm')
    assets()
    csc = Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    refs, resources = [], []
    def dll(z,path,reference=True):
        name = path.split('/')[-1]
        (obj/name).write_bytes(z.read(path))
        resources.append(f'/resource:build/{name},{name}')
        if reference:
            refs.append('/reference:build/'+name)
    for name in json.loads(read('dependencies.json')):
        if name.endswith('.nupkg'):
            with zipfile.ZipFile(cache/name) as z:
                folder = 'lib/net48/' if name.startswith('acadsharp.') else 'lib/net462/'
                path, = [p for p in z.namelist() if p.startswith(folder) and p.endswith('.dll')]
                dll(z,path)
    run(csc,'/nologo','/platform:x64','/target:exe','/out:build/GranReader.exe',*refs,
        '/reference:System.Drawing.dll','/reference:Microsoft.CSharp.dll',
        '/reference:System.Web.Extensions.dll','src/Reader4270.cs')
    run(obj/'GranReader.exe','test')
    with zipfile.ZipFile(cache/'wv.zip') as z:
        for lib in ('Core','WinForms'):
            dll(z,'lib/net45/Microsoft.Web.WebView2.'+lib+'.dll')
        dll(z,'build/native/x64/WebView2Loader.dll',False)
    run(csc,'/nologo','/platform:x64','/target:winexe','/out:dist/Грань 0.0.1.exe',
        '/win32icon:src/app.ico','/resource:brand/splash.png,splash.png','/reference:System.IO.Compression.dll','/reference:System.Web.Extensions.dll',
        *refs,*resources,'/resource:build/GranReader.exe,GranReader.exe',
        '/resource:build/GranEdge417.dll,GranEdge417.dll',
        *sorted(p for p in src.glob('*.cs') if p.name!='Reader4270.cs'))
    print('OK',dist.resolve())

if __name__ == '__main__':
    build()
