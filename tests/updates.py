# SPDX-License-Identifier: GPL-3.0-only
"""Test the same feed as the application. --live additionally downloads but never launches the latest release."""
import os, subprocess, sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
Path('build').mkdir(exist_ok=True)
compiler=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
exe=Path('build/UpdatesTest.exe')
subprocess.run([compiler,'/nologo','/platform:x64','/codepage:65001','/out:'+str(exe),'/reference:System.Web.Extensions.dll',
                Path('src/ReleaseFeed.cs'),Path('tests/updates.cs')],check=True)
subprocess.run([exe,*sys.argv[1:]],check=True,timeout=125)
