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

def model_assets():
    root=dist/'app/models'
    root.mkdir(exist_ok=True)
    lib=root/'lib'
    lib.mkdir(exist_ok=True)
    with tarfile.open(cache/'three-0.180.0.tgz') as t:
        for name in ['build/three.core.js','build/three.module.js','examples/jsm/loaders/FBXLoader.js',
                     'examples/jsm/curves/NURBSCurve.js','examples/jsm/curves/NURBSUtils.js','examples/jsm/libs/fflate.module.js']:
            data=t.extractfile('package/'+name).read().decode('utf8')
            data=data.replace("from 'three';","from './three.module.js';").replace("from '../libs/","from './").replace("from '../curves/","from './")
            if name.endswith('FBXLoader.js'):
                data=data.replace(r".replace( /\s/, '_' )",r".replace( /^Lcl\s/, 'Lcl_' )")
                # Static CAD geometry only. Do not fetch any model-supplied textures.
                data=data.replace('this.parseImages();','{};').replace('this.parseTextures( images );','new Map();').replace('this.parseMaterials( textures );','new Map();')
                data=data.replace('new AnimationParser().parse();','[];').replace('window.innerWidth','1').replace('window.innerHeight','1')
                data=data.replace('return sceneGraph;',"""sceneGraph.userData.unit10 = fbxTree.GlobalSettings?.UnitScaleFactor?.value;
        sceneGraph.userData.axis10 = fbxTree.GlobalSettings?.UpAxis?.value;
        sceneGraph.userData.sign10 = fbxTree.GlobalSettings?.UpAxisSign?.value;
        return sceneGraph;""")
                assert 'this.parseImages();' not in data and '.unit10 =' in data
            (lib/Path(name).name).write_text(data,encoding='utf8')
    with tarfile.open(cache/'web-ifc-0.0.81.tgz') as t:
        for name in ['web-ifc-api.js','web-ifc.wasm']:
            (lib/name).write_bytes(t.extractfile('package/'+name).read())
    html=read(src/'gran.html')
    split=html[html.index('function finishSoup003('):html.index('async function parseObj410(')]
    (root/'import.js').write_text(read(src/'models10.js')+'\n'+split,encoding='utf8')

def assets():
    model_assets()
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
    for module in ('hatch10','section10','draft47','layers47','project47','detach47','grips47','presentation51','stepCache70','album70','agent49'):
        html = html.replace('/* '+module.upper()+' */',read(src/(module+'.js')))
    start = html.index('function spread004(')
    stop = html.index('function lineStyle004(',start)
    version = read('installer/Deployment.cs').split('const string Release="')[1].split('"')[0]
    mcp = read(src/'gran-mcp.cjs')
    schemas = mcp[mcp.index('// Schemas are also enforced'):mcp.index('function editor(){')]
    html = html.replace('/* CAMERAS93 */',read(src/'cameras93.js'))
    chat = read(src/'chat51.js').replace('/* CHAT_SCHEMAS51 */',schemas)
    html = html.replace('/* CHAT51 */',chat.replace('/* WIZARD51 */',read(src/'wizard51.js')))
    server = mcp.replace('/* GRAN_LAYOUT */',html[start:stop]).replace('@@VERSION@@',version)
    (dist/'app/gran-mcp.cjs').write_text(server,encoding='utf8')

    css=''
    for letter in 'AB':
        file=Path('fonts')/f'OpenGostType{letter}-Regular.ttf'
        css+=('@font-face{font-family:"OpenGost Type '+letter+' TT";font-style:normal;font-weight:400;'
              'font-display:block;src:url(data:font/ttf;base64,'+b64(file.read_bytes())+') format("truetype")}')
    ofl=read('licenses/OpenGost-OFL.txt')
    notices+='\n'+ofl
    for key, value in dict(OPENFONTS=css, OFL=js(ofl), LOGODARK=read('brand/logo-dark.svg'), LOGOLIGHT=read('brand/logo-light.svg'),
                           ASSEMBLY=read('brand/assembly.svg'), PDFJS=pdf, WORKER=b64(worker), GALLERY=js(gallery),
                           RUST=b64((obj/'core.wasm').read_bytes()), NOTICES=js(notices)).items():
        token = '@@' + key + '@@'
        if html.count(token) != 1:
            raise ValueError(token)
        html = html.replace(token,value)
    html += '<script>'+read(src/'language.js').replace('@@DICT@@',js(json.loads(read(src/'en.json'))))+'</script>'
    (dist/'app/gran.html').write_bytes(html.encode())
    for name in ('LICENSE','NOTICE.txt','THIRD-PARTY-NOTICES.txt','WEBVIEW2-EXCEPTION.txt','README.md','README.en.md','MCP.md','SOURCES.md','CONTRIBUTING.md','CHANGELOG.md'):
        shutil.copyfile(name,dist/name)
    for letter in 'AB':
        file=Path('fonts')/f'OpenGostType{letter}-Regular.ttf'
        (dist/'fonts').mkdir(exist_ok=True)
        shutil.copyfile(file,dist/file)
    shutil.copytree('licenses', dist/'licenses', dirs_exist_ok=True)
    for folder in ('brand','examples'):
        (dist/folder).mkdir(exist_ok=True)
    for picture in ('banner.png','agent.png','k01.gif','section.png','start.png','editor.png','sheet.png','installer.png','parts.png','import.png','exploded.png','automatic.png','title-spds.png'):
        shutil.copyfile(Path('brand')/picture,dist/'brand'/picture)
    shutil.copyfile('brand/README.md',dist/'brand/README.md')
    for demo in ('examples/K-01.obj','examples/K-01.gran'):
        shutil.copyfile(demo,dist/demo)
    shutil.copyfile('examples/Assembly.obj',dist/'examples/Assembly.obj')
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
        '/reference:System.Web.Extensions.dll','src/Reader4270.cs','src/native/Dwg3.cs')
    run(obj/'GranReader.exe','test')
    with zipfile.ZipFile(cache/'wv.zip') as z:
        for lib in ('Core','WinForms'):
            dll(z,'lib/net45/Microsoft.Web.WebView2.'+lib+'.dll')
        dll(z,'build/native/x64/WebView2Loader.dll',False)
    run(csc,'/nologo','/platform:x64','/target:winexe','/out:dist/Грань.exe',
        '/win32icon:src/app.ico','/resource:brand/splash.png,splash.png','/reference:System.IO.Compression.dll','/reference:System.Web.Extensions.dll',
        *refs,*resources,'/resource:build/GranReader.exe,GranReader.exe',
        '/resource:build/GranEdge417.dll,GranEdge417.dll',
        *sorted(p for p in src.glob('*.cs') if p.name!='Reader4270.cs'))
    names = [p for p in sorted(dist.rglob('*')) if p.is_file() and p.name!='Gran.portable' and
             (p.relative_to(dist).parts[0] in ('app','fonts','licenses','brand','examples') or
              p.name in ('Грань.exe','INSTALL.md','CHANGELOG.md','LICENSE','CONTRIBUTING.md','README.md','README.en.md','MCP.md','WEBVIEW2-EXCEPTION.txt','THIRD-PARTY-NOTICES.txt','NOTICE.txt','SOURCES.md'))]
    (dist/'Gran.portable').write_text('\n'.join(str(p.relative_to(dist))+'|'+hashlib.sha256(p.read_bytes()).hexdigest() for p in names),encoding='utf8')
    print('OK',dist.resolve())

if __name__ == '__main__':
    build()
