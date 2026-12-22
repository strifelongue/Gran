# SPDX-License-Identifier: GPL-3.0-only
"""Generate matching box geometry in two STL encodings, OBJ and ACIS SAT.
Run from the source directory after build.py."""
import json, struct, subprocess
from pathlib import Path
out=Path('build/solidtest')
out.mkdir(exist_ok=True)
vertices=[(0,0,0),(60,0,0),(60,40,0),(0,40,0),(0,0,10),(60,0,10),(60,40,10),(0,40,10)]
faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
normals=['0 0 -1','0 0 1','0 -1 0','1 0 0','0 1 0','-1 0 0']
def xyz(v):return ' '.join(map(str,v))
triangles=[(a,b,c) for i,j,k,l in faces for a,b,c in [(i,j,k),(i,k,l)]]
(out/'plate.obj').write_text(''.join('v '+xyz(v)+'\n' for v in vertices)+''.join('f '+xyz(v+1 for v in tri)+'\n' for tri in triangles))
binary=bytearray(b'solid binary header'.ljust(80,b' ')+struct.pack('<I',len(triangles)))
ascii_stl=['solid plate']
for n,tri in enumerate(triangles):
    ascii_stl.extend(['facet normal '+normals[n//2],'outer loop'])
    binary.extend(struct.pack('<12fH',*map(float,normals[n//2].split()),*(v for i in tri for v in vertices[i]),0))
    ascii_stl.extend('vertex '+xyz(vertices[i]) for i in tri)
    ascii_stl.extend(['endloop','endfacet'])
ascii_stl.append('endsolid plate')
(out/'binary.stl').write_bytes(binary)
(out/'text.stl').write_text('\n'.join(ascii_stl))
def solid(version,placements):
    rows=[]
    prefix='$-1 -1 $-1 ' if version>=700 else '$-1 '
    def add(text=''):
        rows.append(text)
        return len(rows)-1
    for x in placements:
        body=add();lump=add();shell=add()
        tr=add('transform $-1 '+('-1 ' if version>=700 else '')+'1 0 0 0 1 0 0 0 1 '+str(x)+' 0 0 1 no_rotate no_reflect no_shear')
        face_ids=[add() for f in faces]
        rows[body]=f'body {prefix}${lump} $-1 ${tr}'
        rows[lump]=f'lump {prefix}$-1 ${shell} ${body}'
        rows[shell]=f'shell {prefix}$-1 $-1 ${face_ids[0]} $-1 ${lump}'
        vert=[add() for v in vertices]
        edges={};co={};vedge={}
        for i,f in enumerate(faces):
            fid=face_ids[i]
            loop=add()
            plane=add('plane-surface '+prefix+xyz(vertices[f[0]])+' '+normals[i]+(' 0 1 0' if i in (3,5) else ' 1 0 0')+' forward_v I I I I')
            rows[fid]=f'face {prefix}${(face_ids+[-1])[i+1]} ${loop} ${shell} $-1 ${plane} forward single'
            cs=[add() for _ in f]
            rows[loop]=f'loop {prefix}$-1 ${cs[0]} ${fid}'
            for k,a in enumerate(f):
                b=f[(k+1)%4]
                if (b,a) in edges:
                    eid=edges[b,a];sense='reversed'
                else:
                    d=[q-p for p,q in zip(vertices[a],vertices[b])];length=max(map(abs,d))
                    curve=add('straight-curve '+prefix+xyz(vertices[a])+' '+xyz(v//length for v in d)+' I I')
                    eid=add(f'edge {prefix}${vert[a]} 0 ${vert[b]} {length} ${cs[k]} ${curve} forward @7 unknown')
                    edges[a,b]=eid;vedge[a]=vedge[b]=eid;sense='forward'
                co[a,b]=cs[k]
                rows[cs[k]]=f'coedge {prefix}${cs[(k+1)%4]} ${cs[k-1]} OTHER ${eid} {sense} ${loop} $-1'
        for (a,b),cid in co.items():rows[cid]=rows[cid].replace('OTHER','$'+str(co[b,a]))
        for i,v in enumerate(vertices):
            point=add('point '+prefix+xyz(v))
            rows[vert[i]]=f'vertex {prefix}${vedge[i]} ${point}'
    return (f'{version} {len(rows)} {len(placements)} 0\n4 GRAN 3 7.0 0 \n1 1e-06 1e-10\n'+''.join((f'-{j} ' if version>=700 else '')+row+' #\n' for j,row in enumerate(rows))+'End-of-ACIS-data\n').encode()
def read_sat(buf):
    data=subprocess.check_output(['build/GranReader.exe','sat','session'],input=struct.pack('<i',len(buf))+buf,timeout=12)
    n=struct.unpack_from('<i',data)[0]
    meta=json.loads(data[4:4+n])
    assert not meta.get('error'),meta
    return meta,list(struct.iter_unpack('<10d',data[8+n:-4]))
def washer():
    # Two planar annuli and inner and outer cylindrical walls. Shared
    # ellipses should produce a through-hole, not one solid disk.
    rows=['body $1 $-1 $-1','lump $-1 $2 $0','shell $-1 $-1 $3 $-1 $1']
    rows.extend(['']*4)
    def add(text):
        rows.append(text)
        return len(rows)-1
    pairs={}
    for i,(l,r) in enumerate([(0,1),(2,3),(0,2),(1,3)]):
        if i<2:
            surf=add(f'plane-surface 0 0 {10*i} 0 0 1 1 0 0 forward_v I I I I')
        else:
            surf=add(f'cone-surface 0 0 0 0 0 1 {20 if i==2 else 8} 0 0 1 I I 0 1 20 forward I I I I')
        link=-1
        for key in (r,l):
            cur=add('')
            loop=add(f'loop ${link} ${cur} ${i+3}')
            link=loop
            if key not in pairs:
                radius=8 if key%2 else 20
                z=10 if key>=2 else 0
                point=add(f'point {radius} 0 {z}')
                curve=add(f'ellipse-curve 0 0 {z} 0 0 1 {radius} 0 0 1 I I')
                vert=add('')
                e=add(f'edge ${vert} 0 ${vert} 6.283185307179586 ${cur} ${curve} forward @7 unknown')
                rows[vert]=f'vertex ${e} ${point}'
                pairs[key]=(e,cur)
                partner='NEXT'
            else:
                e,other=pairs[key];partner=str(other)
                rows[other]=rows[other].replace('NEXT',str(cur))
            rows[cur]=f'coedge ${cur} ${cur} ${partner} ${e} forward ${loop} $-1'
        rows[3+i]=f'face ${i+4 if i<3 else -1} ${link} $2 $-1 ${surf} forward single'
    return ('700 0 1 0\n4 GRAN 3 7.0 0 \n1 1e-06 1e-10\n'+''.join(r.replace(' ',' $-1 -1 $-1 ',1)+' #\n' for r in rows)+'End-of-ACIS-data\n').encode()

def patch_sat():
    # A rational quadratic quarter-cylinder, radius 20, extruded by 50.
    return b"""700 0 1 0
4 GRAN 3 7.0 0
1 1e-06 1e-10
body $-1 -1 $-1 $1 $-1 $-1 #
lump $-1 -1 $-1 $-1 $2 $0 #
shell $-1 -1 $-1 $-1 $-1 $3 $-1 $1 #
face $-1 -1 $-1 $-1 $-1 $2 $-1 $4 forward single #
spline-surface $-1 -1 $-1 forward { exactsur full nurbs 2 1 open open none none 2 2
0 2 1 2 0 1 1 1
20 0 0 1 20 20 0 0.7071067811865476 0 20 0 1
20 0 50 1 20 20 50 0.7071067811865476 0 20 50 1
1e-06 } I I I I #
End-of-ACIS-data
"""

if __name__=='__main__':
    patch=patch_sat()
    (out/'bend.sat').write_bytes(patch)
    meta,tri=read_sat(patch)
    assert len(tri)>50 and meta['approx']==meta['partial']==0,meta
    for t in tri:
        for j in (0,3,6):
            assert abs(t[j]**2+t[j+1]**2-400)<1e-6
        center=[sum(t[j:9:3])/3 for j in (0,1)]
        assert 20-(center[0]**2+center[1]**2)**.5<=.002001
    print('SAT rational cylinder, deviation check OK',len(tri))
    unsupported=patch.replace(b'spline-surface',b'unknown-surface')
    try:
        read_sat(unsupported)
    except AssertionError as error:
        assert 'error' in str(error)
    else:
        raise AssertionError('unsupported SAT surface silently filled')
    ring=washer()
    (out/'washer.sat').write_bytes(ring)
    meta,tri=read_sat(ring)
    assert not meta['partial'] and not meta['approx'] and meta['faces']==4 and len(tri)>300,meta
    for t in tri:
        assert sum((sum(t[k:9:3])/3)**2 for k in (0,1))>7.95**2
    print('SAT annular faces and cylindrical through hole OK')
    one=solid(700,[0])
    (out/'plate.sat').write_bytes(one)
    for version in [700,500]:
        buf=solid(version,[0,80])
        (out/('pair%d.sat'%version)).write_bytes(buf)
        meta,tri=read_sat(buf)
        assert meta['count']==2 and meta['faces']==12 and meta['partial']==meta['approx']==0 and len(tri)==24,meta
        assert {v for t in tri for v in t[:9:3]}=={0,60,80,140}
        print('SAT',version,'two transforms, 12 faces, 24 triangles OK')
