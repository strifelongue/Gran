# SPDX-License-Identifier: GPL-3.0-only
"""Publish a prepared stable Gran build. No credentials in the repository or manifest."""
import argparse
import base64
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid
import zipfile

REPO = "strifelongue/Gran"
BASE = "https://gitverse.ru/api/repos/" + REPO + "/raw/branch/downloads/"

def run(*args, cwd=None):
    return subprocess.check_output(args, cwd=cwd).decode("utf8").strip()

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

GITVERSE = "https://gitverse.ru/" + REPO
GV_API = "/repos/" + REPO + "/releases"
ACCEPT = "application/vnd.gitverse.object+json;version=1"


def gitverse_token():
    """Use a repo-scoped Git credential or an explicit CI secret. Never log the result."""
    token = os.environ.get("GITVERSE_TOKEN")
    if not token:
        record = f"protocol=https\nhost=gitverse.ru\npath={REPO}.git\n\n"
        result = subprocess.run(
            ["git", "-c", "credential.useHttpPath=true", "credential", "fill"],
            input=record, capture_output=True, text=True,
            timeout=60, env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "never"})
        if result.returncode == 0:
            token = dict(x.split("=", 1) for x in result.stdout.splitlines() if "=" in x).get("password")
    if not token or not token.isascii() or not token.isprintable() or " " in token:
        raise RuntimeError("Sign in with git push --dry-run gitverse main (see SOURCES.md) or set GITVERSE_TOKEN")
    return token


def verse_git(token, *args, cwd=None):
    # The token is passed to Git in memory, never in the remote URL or command line.
    auth = base64.b64encode((REPO.split("/")[0] + ":" + token).encode()).decode()
    env = {**os.environ, "GRAN_GV_HTTP": "Authorization: Basic " + auth,
           "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "never"}
    return subprocess.check_output(
        ["git", "-c", "credential.helper=", "-c", "http.followRedirects=false",
         "--config-env=http." + GITVERSE + ".git.extraHeader=GRAN_GV_HTTP", *args],
        cwd=cwd, env=env).decode("utf8").strip()


def verse_request(token, method, path, *, payload=None, attachment=None, missing_ok=False):
    headers = {"Accept": ACCEPT, "Authorization": "Bearer " + token, "User-Agent": "Gran-release"}
    data = None
    if attachment:
        boundary = uuid.uuid4().hex
        headers["Content-Type"] = "multipart/form-data; boundary=" + boundary
        path += "?name=" + attachment.name
        data = (f'--{boundary}\r\nContent-Disposition: form-data; name="attachment"; '
                f'filename="{attachment.name}"\r\nContent-Type: application/zip\r\n\r\n').encode()
        data += attachment.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    elif payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload, ensure_ascii=False).encode("utf8")
    # Fixed API host, no redirects carrying Authorization.
    conn = http.client.HTTPSConnection("api.gitverse.ru", timeout=150)
    try:
        conn.request(method, GV_API + path, body=data, headers=headers)
        response = conn.getresponse()
        if response.status == 404 and missing_ok:
            return None
        if not 200 <= response.status < 300:
            raise RuntimeError(f"GitVerse {method} {path}: HTTP {response.status}")
        raw = response.read()
        return json.loads(raw) if raw else None
    finally:
        conn.close()


def installer_zip(exe, dest):
    # Reproducible across retries, even if a copy of the EXE has a new timestamp.
    archive = dest / (exe.stem + ".zip")
    with zipfile.ZipFile(archive, "x") as z:
        z.writestr(zipfile.ZipInfo(exe.name), exe.read_bytes(),
                   compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(archive) as z:
        if z.namelist() != [exe.name] or z.read(exe.name) != exe.read_bytes():
            raise ValueError("Invalid installer archive")
    return archive


def check_public(tag, path):
    url = GITVERSE + "/releases/download/" + tag + "/" + path.name
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=100) as response:
                if not response.url.startswith("https://"):
                    raise ValueError("Expected HTTPS")
                digest = hashlib.file_digest(response, "sha256").hexdigest()
            break
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    if digest != sha(path):
        raise ValueError("GitVerse SHA-256 mismatch: " + path.name)
    print("Verified", url)


def verse_release(token, tag, body, archives):
    def api(method, path, **kwargs):
        return verse_request(token, method, path, **kwargs)

    release = api("GET", "/tags/" + tag, missing_ok=True)
    if release is None:
        release = api("POST", "", payload=dict(
            tag_name=tag, target_commitish="main", name="Грань " + tag[1:] + " · Windows x64",
            body=body, draft=True, prerelease=False, is_authorized_only=False))
    if (release.get("tag_name") != tag or release.get("prerelease") or
            release.get("is_authorized_only") or not isinstance(release.get("draft"), bool)):
        raise ValueError("Check existing release and its visibility")
    path = "/" + str(int(release["id"]))
    def assets():
        return {a["name"]: a["size"] for a in api("GET", path + "/assets?per_page=50")}
    known = assets()
    for archive in archives:
        if archive.name in known and known[archive.name] != archive.stat().st_size:
            raise ValueError("Conflicting GitVerse asset: " + archive.name)
    for archive in archives:
        if archive.name not in known:
            api("POST", path + "/assets", attachment=archive)
    sizes = assets()
    if any(sizes.get(p.name) != p.stat().st_size for p in archives):
        raise ValueError("Incomplete GitVerse assets")
    if release["draft"]:
        api("PATCH", path, payload={"draft": False, "prerelease": False, "is_authorized_only": False})
    for archive in archives:
        check_public(tag, archive)
    print(GITVERSE + "/releases/tag/" + tag)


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
    last = None
    if current.exists():
        last = json.loads(current.read_text("utf8"))["tag_name"]
        if tuple(map(int, last[1:].split("."))) > tuple(map(int, version.split("."))):
            raise ValueError("Refusing to overwrite an existing version")
    files = [folder / n for n in sorted(wanted)] + [sums]
    if last == tag:
        # A previous invocation may have completed the downloads push.
        if (not (target / sums.name).exists() or (target / sums.name).read_bytes() != sums.read_bytes()
                or any(sha(target / name) != digests[name] for name in wanted if not name.endswith("-upstream.zip"))):
            raise ValueError("This tag already has different files")
        upstream = prefix + "upstream.zip"
        digest = hashlib.sha256()
        for i in range(1, 4):
            with (target / (upstream + ".%03d" % i)).open("rb") as part:
                for block in iter(lambda: part.read(1024 * 1024), b""):
                    digest.update(block)
        if digest.hexdigest() != digests[upstream]:
            raise ValueError("Check upstream archive parts")
        return files
    # A previous push may have transferred some batches but not latest.json.
    # Never replace already-published bytes with a different build.
    if target.exists():
        existing = {p.name: sha(p) for p in target.iterdir()}
    else:
        target.mkdir()
        existing = {}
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
    if any(n not in links or sha(target / n) != digest for n, digest in existing.items()):
        raise ValueError("Conflicting files in unfinished GitVerse upload")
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

def publish_downloads(dest, tag, git, push):
    # Each upstream part already fits the server's request limit. A combined
    # pack of them can still trigger HTTP 413. Publish the feed last.
    def batch(*paths):
        git("add", "--", *paths)
        if git("diff", "--cached", "--name-only"):
            git("commit", "-m", tag + " · " + paths[0])
            push()

    for path in sorted((dest / tag).glob("*.zip.???")):
        batch(tag + "/" + path.name)
    batch(tag)
    batch("latest.json", "README.md")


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
    if args.only != "gitverse":
        if run("git", "remote", "get-url", "github") != "https://github.com/" + REPO + ".git":
            raise ValueError("Check github remote")
        gh = shutil.which("gh") or subprocess.run(
            ["git", "config", "--local", "--get", "gran.githubCli"],
            capture_output=True, text=True).stdout.strip()
        if not gh or not Path(gh).is_absolute() or not Path(gh).is_file():
            raise RuntimeError("Install GitHub CLI or configure gran.githubCli (see SOURCES.md)")
        run(gh, "api", "--hostname", "github.com", "user", "--jq", ".login")
    with tempfile.TemporaryDirectory() as temp:
        dest = Path(temp) / "downloads"
        dest.mkdir()
        def git(*a):
            return run("git", *a, cwd=dest)
        if args.only != "github":
            url = run("git", "remote", "get-url", "gitverse")
            if url != "https://gitverse.ru/" + REPO + ".git":
                raise ValueError("Check gitverse remote")
            token = gitverse_token()
            git("init", "-b", "downloads")
            git("config", "core.autocrlf", "false")
            verse_git(token, "fetch", "--depth=1", url, "refs/heads/downloads", cwd=dest)
            git("checkout", "-B", "downloads", "FETCH_HEAD")
        files = prepare(args.folder, args.notes, tag, dest)
        if args.only != "github":
            manifest = json.loads((dest / "latest.json").read_text("utf8"))
            setup = installer_zip(args.folder / ("Gran-" + tag[1:] + "-Setup-x64.exe"), Path(temp))
            portable = args.folder / ("Gran-" + tag[1:] + "-windows-x64.zip")
            with zipfile.ZipFile(portable) as z:
                if z.testzip() is not None:
                    raise ValueError("Invalid portable ZIP")
            archives = (setup, portable)
            if any(p.stat().st_size > 100_000_000 for p in archives):
                raise ValueError("GitVerse attachment exceeds 100 MB")
            for key in ("user.name", "user.email"):
                git("config", key, run("git", "config", key))
            verse_git(token, "push", url, "main", "refs/tags/"+tag)
            file_base = BASE + tag + "/Gran-" + tag[1:] + "-"
            body = ("Во вложениях выберите Setup-x64 для установки или windows-x64 для запуска из папки. "
                    "Распакуйте выбранный архив.\n\n" + manifest["body"] +
                    "\n\n[Исходники](" + file_base + "source.zip) · "
                    "[SHA-256 установщика EXE и портативного ZIP](" + file_base + "SHA256.txt)")
            verse_release(token, tag, body, archives)
            # Advance auto-update only after both published files are verified.
            publish_downloads(dest, tag, git, lambda: verse_git(token, "push", url, "downloads", cwd=dest))
        if args.only != "gitverse":
            run("git", "push", "github", "main", "refs/tags/"+tag)
            print(run(gh, "release", "create", tag, *files, "--repo", REPO, "--verify-tag",
                      "--latest", "--title", "Грань "+tag[1:], "--notes-file", args.notes))

if __name__ == "__main__":
    main()
