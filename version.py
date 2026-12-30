# SPDX-License-Identifier: GPL-3.0-only
"""Validate release numbers, or prepare the next three-component Windows build."""
from pathlib import Path
import re,sys
root=Path(__file__).resolve().parent
def number(s):
    if not re.fullmatch(r'(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2}',s):
        raise SystemExit('Expected X.Y.Z')
    result=tuple(map(int,s.split('.')))
    if max(result)>65534: raise SystemExit('Version field is too large for AssemblyVersion')
    return result
def main():
    current=re.search(r'const string Release="([^"]+)"',(root/'installer/Deployment.cs').read_text('utf-8-sig'))[1]
    future=sys.argv[1] if len(sys.argv)>1 else current
    if len(sys.argv)>1 and number(future)<=number(current):raise SystemExit('Choose a higher version')
    # Only files with release labels. Project coordinates and file formats never participate.
    files={'INSTALL.md':3,'NOTICE.txt':1,'README.md':14,'README.en.md':8,'SOURCES.md':6,
        'THIRD-PARTY-NOTICES.txt':1,'brand/draw.py':3,'installer/app.manifest':1,
        'installer/build_setup.py':1,'installer/Deployment.cs':1,'installer/Remove.cs':1,
        'installer/Setup.cs':1,'src/gran.html':5,'src/Gran4540.cs':2,'src/Tabs454.cs':2}
    updates={}
    for name,count in files.items():
        path=root/name
        data=path.read_bytes()
        pattern=rb'(?<![0-9])'+re.escape(current.encode())+rb'(?![0-9])'
        if len(re.findall(pattern,data))!=count:raise SystemExit('Review version markers in '+name)
        updates[path]=re.sub(pattern,future.encode(),data)
    if current!=future:
        for path,data in updates.items():path.write_bytes(data)
        print('Update CHANGELOG.md, rebuild artwork via brand/draw.py, refresh screenshots and test before release.')
    print('v'+future)
if __name__=='__main__':main()
