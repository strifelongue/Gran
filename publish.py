# SPDX-License-Identifier: GPL-3.0-only
"""Publish a prepared stable Gran build. No credentials in the repository or manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

REPO = "strifelongue/Gran"
BASE = "https://gitverse.ru/api/repos/" + REPO + "/raw/branch/downloads/"

def run(*args, cwd=None):
    return subprocess.check_output(args, cwd=cwd).decode("utf8").strip()

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def prepare(folder, notes, tag, dest):
    version = tag[1:]
    prefix = "Gran-" + version + "-"
    installer = prefix + "Setup-x64.exe"
    sums = folder / (prefix + "SHA256.txt")
    wanted = {prefix + suffix for suffix in ("Setup-x64.exe", "windows-x64.zip", "source.zip", "upstream.zip", "brand.zip")}
    wanted.add("OpenGost-0.3-A-B.zip")
    digests = {}
    for line in sums.read_text("ascii").splitlines():
        digest, name = line.split("  ")
        if name not in wanted or name in digests or digest != sha(folder / name):
            raise ValueError("Check SHA-256: " + name)
        digests[name] = digest
    if set(digests) != wanted:
        raise ValueError("Incomplete package")
    target = dest / tag
    current = dest / "latest.json"
    if current.exists():
        last = json.loads(current.read_text("utf8"))["tag_name"]
        if tuple(map(int, last[1:].split("."))) >= tuple(map(int, version.split("."))):
            raise ValueError("Refusing to overwrite an existing version")
    target.mkdir()
    files = [folder / n for n in sorted(wanted)] + [sums]
    links = []
    for path in files:
        if path.name.endswith("-upstream.zip"):
            with path.open("rb") as f:
                # The dependency archive is larger than the per-file limit.
                for i in range(1, 4):
                    part = path.name + ".%03d" % i
                    data = f.read(80_000_000)
                    if not data:
                        raise ValueError("Review upstream archive parts")
                    (target / part).write_bytes(data)
                    links.append(part)
                if f.read(1):
                    raise ValueError("Review upstream archive size")
        else:
            shutil.copyfile(path, target / path.name)
            links.append(path.name)
    body = notes.read_text("utf8").strip()
    asset = dict(name=installer, size=(folder / installer).stat().st_size,
                 digest="sha256:" + digests[installer], browser_download_url=BASE + tag + "/" + installer)
    manifest = dict(tag_name=tag, draft=False, prerelease=False, body=body, assets=[asset])
    current.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf8")
    index = "# Грань " + version + " · Windows x64\n\n" + body + "\n\n## Файлы выпуска\n\n"
    for name in sorted(links, key=lambda x: x != installer):
        index += "- [" + name + "](" + BASE + tag + "/" + name + ")\n"
    index += "\n[Сборка из исходников и объединение частей upstream](https://gitverse.ru/strifelongue/Gran/content/main/SOURCES.md)\n"
    (dest / "README.md").write_text(index, "utf8")
    return files

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("notes", type=Path)
    parser.add_argument("--only", choices=["github", "gitverse"])
    args = parser.parse_args()
    tag = run(sys.executable, "version.py")
    if not re.fullmatch(r"v\d+\.\d+\.\d+", tag) or run("git", "rev-parse", tag+"^{}", "main", "HEAD").splitlines() != [run("git", "rev-parse", "HEAD")]*3:
        raise ValueError("Check tag and main")
    if run("git", "status", "--porcelain", "--untracked-files=no"):
        raise ValueError("Uncommitted changes")
    with tempfile.TemporaryDirectory() as temp:
        dest = Path(temp)
        def git(*a):
            return run("git", *a, cwd=dest)
        if args.only != "github":
            url = run("git", "remote", "get-url", "gitverse")
            if url != "https://gitverse.ru/" + REPO + ".git":
                raise ValueError("Check gitverse remote")
            git("init", "-b", "downloads")
            git("fetch", "--depth=1", url, "refs/heads/downloads")
            git("checkout", "-B", "downloads", "FETCH_HEAD")
        files = prepare(args.folder, args.notes, tag, dest)
        if args.only != "github":
            git("add", "latest.json", "README.md", tag)
            git("-c", "user.name="+run("git", "config", "user.name"), "-c", "user.email="+run("git", "config", "user.email"), "commit", "-m", tag)
            run("git", "push", "gitverse", "main", "refs/tags/"+tag)
            git("push", url, "downloads")
        if args.only != "gitverse":
            if run("git", "remote", "get-url", "github") != "https://github.com/" + REPO + ".git":
                raise ValueError("Check github remote")
            run("git", "push", "github", "main", "refs/tags/"+tag)
            print(run("gh", "release", "create", tag, *files, "--repo", REPO, "--verify-tag",
                      "--latest", "--title", "Грань "+tag[1:], "--notes-file", args.notes))

if __name__ == "__main__":
    main()
