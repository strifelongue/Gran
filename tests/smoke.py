# SPDX-License-Identifier: GPL-3.0-only
"""Regression checks using a temporary profile, not the user's GranStudio data."""
import ctypes as c
import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
def check(ok, detail):
    if not ok:
        raise RuntimeError(detail)

def native():
    dll = c.CDLL(str(root/'build/GranEdge417.dll'))
    ptr = c.c_void_p
    dbl = c.c_double
    dll.New411.restype = ptr
    dll.Del411.argtypes = [ptr]
    dll.Copy411.argtypes = [ptr, ptr, c.c_size_t]
    dll.Run411.argtypes = [ptr,ptr,c.c_size_t,ptr,c.c_int,c.c_int,c.c_int]
    dll.Rings417.argtypes = [ptr,ptr,c.c_size_t,c.c_int]
    dll.Run411.restype = dll.Rings417.restype = c.c_longlong
    def execute(fn,*args):
        job = dll.New411()
        check(job,'New411')
        try:
            n = fn(job,*args)
            check(0<n<100000, (fn,n))
            data = (dbl*n)()
            check(dll.Copy411(job,data,n) and all(map(math.isfinite,data)), 'Copy411')
            return list(data)
        finally:
            dll.Del411(job)
    square = (dbl*16)(10,10,110,10,110,10,110,110,110,110,10,110,10,110,10,10)
    data = execute(dll.Rings417,square,4,2)
    # Each edge is traversed twice, bounding the inner and outer faces.
    check(data[0]==2 and sorted([data[2],data[16]])==[-10000,10000],data)
    points = [(x,y,z) for z in [0,1] for y in [0,1] for x in [0,1]]
    quads = [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
    mesh = (dbl*108)(*(v for a,b,h,d in quads for i in [a,b,h,a,h,d] for v in points[i]))
    az,el = map(math.radians,(32,24))
    params = (dbl*5)(math.cos(az),math.sin(az),math.cos(el),math.sin(el),math.cos(math.radians(28)))
    result = execute(dll.Run411,mesh,12,params,0,2,0)
    check(result[2]==9,result[:6])
    print('Native OK, square area 10000, cube edges',int(result[2]))

def smoke(folder, mode):
    app = folder/'program'
    work = folder/mode
    work.mkdir()
    shutil.copyfile(root/'build/cube.stp',work/'cube.stp')
    module = app/'app/step/occt-import-js.js'
    wasm = module.with_suffix('.wasm')
    if mode=='replaced':
        # A valid WebAssembly custom section named "gran-test".
        with wasm.open('ab') as stream:
            stream.write(b'\x00\x0a\x09gran-test')
        with module.open('a',encoding='utf8') as js:
            js.write("""
;window.occtimportjs=((original)=>options=>{
 const mod=new WebAssembly.Module(options.wasmBinary)
 window.replaced455=WebAssembly.Module.customSections(mod,'gran-test').length===1
 return original(options)
})(window.occtimportjs)
""")
    before = module.read_bytes(),wasm.read_bytes()
    subprocess.run([app/'Грань 0.0.1.exe','--smoke'],cwd=work,timeout=65,
                   creationflags=subprocess.CREATE_NO_WINDOW,check=True)
    text = (work/'selftest.log').read_text('utf8')
    check('passed 9 STEP OK '+mode in text, text)
    check((module.read_bytes(),wasm.read_bytes())==before, 'step module overwritten')
    output = work/'wvtest'
    for ext,magic in [('pdf',b'%PDF'),('png',b'\x89PNG'),('svg',b'<svg')]:
        check(magic in (output/('smoke.'+ext)).read_bytes()[:512],ext)
    check(len(json.loads((output/'smoke.gran').read_text('utf-8-sig'))['model']['lines'])==9,'project')
    print(mode,'STEP cube 10 mm, Rust, GRAN, PDF, PNG, SVG OK')

if __name__=='__main__':
    native()
    with tempfile.TemporaryDirectory(dir=root/'build',ignore_cleanup_errors=True) as tmp:
        folder = Path(tmp)
        shutil.copytree(root/'dist',folder/'program')
        for mode in ('standard','replaced'):
            smoke(folder,mode)
