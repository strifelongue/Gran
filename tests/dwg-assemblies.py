# SPDX-License-Identifier: GPL-3.0-only
"""Optional local regression fixtures. Run after build.py with a DWG folder."""
from pathlib import Path
import json
import struct
import subprocess
import sys

reader = Path(__file__).resolve().parents[1] / 'build' / 'GranReader.exe'
cases = {
    # bodies, ACIS faces, BODY instances, repaired planar boundaries
    'М-1.dwg': (372, 5565, 0, 0),
    'МП-1.dwg': (478, 9177, 0, 8),
    'шпора-зацеп.dwg': (484, 7465, 340, 0),
    'петля-петлеприемник.dwg': (4006, 30344, 476, 0),
}


def check(path, expected):
    def size():
        return struct.unpack('<i', proc.stdout.read(4))[0]

    with subprocess.Popen([reader, 'dwg3', 'x'], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        proc.stdin.write(struct.pack('<i', path.stat().st_size))
        proc.stdin.write(path.read_bytes())
        proc.stdin.close()
        meta = json.loads(proc.stdout.read(size()))
        assert 'error' not in meta, meta.get('error')
        assert not (meta['bad'] or meta['partial'] or meta['approx'])
        instances = meta['bodies']
        bodies = [b for b in instances if b['acisBody']]
        actual = (meta['count'], meta['faces'], len(bodies), meta['planeTrims'])
        assert actual == expected, actual
        assert all(b['capped'] and b['faces'] == 12 for b in bodies)
        heads = set()
        for b in bodies:
            assert len(b['rings6']) == 2
            assert all(len(q) == 7 and q[6] > 0 for q in b['rings6'])
            ids = [v for v in b['caps'] if v]
            assert len(b['caps']) == b['faces'] and len(ids) == 4
            assert len(set(ids)) == 2 and all(ids.count(v) == 2 for v in ids)
            assert heads.isdisjoint(ids)
            heads.update(ids)
        if path.name == 'шпора-зацеп.dwg':
            for i in (416, 417, 418, 419):
                assert abs(instances[i]['rings6'][0][6] - 4) < 1e-6
            assert any(abs(q[6] - 11) < 1e-6 for q in instances[420]['rings6'])
        assert len({(b['insert'], b['handle']) for b in instances}) == len(instances)
        faces = set()
        total = 0
        while n := size():
            assert 0 < n <= 800000 and n % 80 == 0
            data = proc.stdout.read(n)
            assert len(data) == n
            faces.update(int(v) for v, in struct.iter_unpack('<72xd', data))
            total += n // 80
        assert proc.wait(timeout=20) == 0
        assert total == meta['n'] == sum(b['n'] for b in instances)
        assert faces == set(range(1, meta['faces'] + 1))
        print(path.name, actual, total, 'triangles OK', flush=True)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for name in sys.argv[2:] or cases:
        check(folder / name, cases[name])
