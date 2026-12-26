# SPDX-License-Identifier: GPL-3.0-only
"""Offline checks for the GitVerse release workflow."""
import io
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import publish as p


class GitVerseTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.exe = self.root / "Gran-1.0.0-Setup-x64.exe"
        self.exe.write_bytes(b"setup")
        self.setup = p.installer_zip(self.exe, self.root)
        self.portable = self.root / "Gran-1.0.0-windows-x64.zip"
        with zipfile.ZipFile(self.portable, "w") as archive:
            archive.writestr("Gran.exe", b"app")
        self.files = (self.setup, self.portable)
        self.release = None
        self.assets = {}
        self.writes = []
        self.fail = False

    def request(self, token, method, path, **kwargs):
        self.assertEqual(token, "dummy")
        if method == "GET":
            if path == "/tags/v1.0.0":
                return self.release
            self.assertEqual(path.split("?")[0], "/42/assets")
            return [dict(name=k, size=len(v)) for k, v in self.assets.items()]
        self.writes.append((method, path))
        if path == "":
            self.assertTrue(kwargs["payload"]["draft"])
            self.release = dict(id=42, **kwargs["payload"])
        elif path == "/42/assets":
            item = kwargs["attachment"]
            if self.fail and item == self.portable:
                raise TimeoutError()
            self.assertNotIn(item.name, self.assets)
            self.assets[item.name] = item.read_bytes()
        else:
            self.assertEqual((method, path), ("PATCH", "/42"))
            self.assertEqual(set(self.assets), {x.name for x in self.files})
            self.release.update(kwargs["payload"])
        return self.release

    def download(self, url, timeout):
        data = io.BytesIO(self.assets[url.split("/")[-1]])
        data.url = url
        return data

    def publish(self):
        with patch.object(p, "verse_request", self.request), \
                patch.object(p.urllib.request, "urlopen", self.download), patch("builtins.print"):
            p.verse_release("dummy", "v1.0.0", "notes", self.files)

    def test_create_and_repeat(self):
        self.publish()
        self.assertFalse(self.release["draft"])
        self.assertEqual(self.writes, [("POST", ""), ("POST", "/42/assets"),
                                       ("POST", "/42/assets"), ("PATCH", "/42")])
        self.writes.clear()
        self.publish()
        self.assertFalse(self.writes)

    def test_resume_partial_upload(self):
        self.fail = True
        with self.assertRaises(TimeoutError):
            self.publish()
        self.assertTrue(self.release["draft"])
        self.fail = False
        self.writes.clear()
        self.publish()
        self.assertEqual(self.writes, [("POST", "/42/assets"), ("PATCH", "/42")])

    def test_conflicts(self):
        self.publish()
        self.writes.clear()
        for key in ("is_authorized_only", "prerelease"):
            self.release[key] = True
            with self.assertRaises(ValueError):
                self.publish()
            self.release[key] = False
        for data in (b"bad", b"x" * self.setup.stat().st_size):
            self.assets[self.setup.name] = data
            with self.assertRaises(ValueError):
                self.publish()
        self.assertFalse(self.writes)

    def test_installer(self):
        with zipfile.ZipFile(self.setup) as z:
            self.assertEqual(z.namelist(), [self.exe.name])
            self.assertEqual(z.read(self.exe.name), self.exe.read_bytes())
        dest = self.root / "again"
        dest.mkdir()
        self.assertEqual(p.sha(self.setup), p.sha(p.installer_zip(self.exe, dest)))

    def test_multipart(self):
        with patch.object(p.http.client, "HTTPSConnection") as factory:
            conn = factory.return_value
            conn.getresponse.return_value.status = 201
            conn.getresponse.return_value.read.return_value = b"{}"
            p.verse_request("dummy", "POST", "/42/assets", attachment=self.portable)
            args, kw = conn.request.call_args
            self.assertEqual(args, ("POST", p.GV_API + "/42/assets?name=" + self.portable.name))
            self.assertIn(b'name="attachment"', kw["body"])
            self.assertIn(self.portable.read_bytes(), kw["body"])
            self.assertTrue(kw["headers"]["Content-Type"].startswith("multipart/form-data;"))
            conn.close.assert_called_once()

    def test_batch_resume_and_feed_last(self):
        def git(*args):
            return p.run("git", *args, cwd=self.root)
        git("init", "-q", "-b", "downloads")
        git("config", "user.name", "Gran Test")
        git("config", "user.email", "test@example.invalid")
        git("config", "commit.gpgsign", "false")
        tag = "v1.0.0"
        target = self.root / tag
        target.mkdir()
        for i in range(1, 4):
            (target / f"upstream.zip.{i:03d}").write_bytes(bytes([i]))
        (target / "installer.exe").write_bytes(b"test")
        for name in ("latest.json", "README.md"):
            (self.root / name).write_bytes(b"new")
        batches = []
        def push():
            batches.append(git("show", "--format=", "--name-only", "HEAD").splitlines())
            if len(batches) == 2:
                raise TimeoutError()
        with self.assertRaises(TimeoutError):
            p.publish_downloads(self.root, tag, git, push)
        self.assertNotIn("latest.json", git("ls-tree", "-r", "--name-only", "HEAD"))
        for _ in range(2):
            p.publish_downloads(self.root, tag, git, push)
        self.assertEqual(batches, [[tag + f"/upstream.zip.{i:03d}"] for i in range(1, 4)]
                         + [[tag + "/installer.exe"], ["README.md", "latest.json"]])


if __name__ == "__main__":
    unittest.main()
