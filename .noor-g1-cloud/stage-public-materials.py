#!/usr/bin/env python3
# Stage only public, previously approved synthetic fixtures. Do not execute them.
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import urllib.request

REPO = "engaboali9226-mastoura/noor-platform"
BASE = "24fede74146c70f27fcec82155b619739f2bc30c"
SOURCE_PIN = "dcb965f9bfd44e090bf12414aa57cb1c73706467f8eb29587d76a3acabd847a8"
INPUT_PIN = "64e79aa22593612f4b3e80318c5b8352d580b4d52ffa36011186233f7cd51654"
SUPPLEMENTAL_PIN = "c2a5b2bf162f9e63c172933c5393e9db215a29d00b275c11cf85b34b513c5a5d"
INDEX = json.loads("[[\"input\",\"A-guard.sql.review\",\"4cc873703d3907b6c9cadff357f13e1bf93e72964b4d3649cee3f19346f1b22e\",[[7911026648,1]]],[\"input\",\"AB-synthetic-baseline.sql.review\",\"a627beb63af5e8605d1c40e699495f04a1e1e31d96d2b1ed7cf8df1260547f2a\",[[7911026648,0]]],[\"input\",\"B-acl.sql.review\",\"08ea389d57ff1d969208ad1d727178f654c02673c07b3c0c886bc88a8518d924\",[[7911028176,0]]],[\"input\",\"C-fixture-dependencies.sql.review\",\"1c252d1c6d681ae008191b00fddd0e6bbba8c7c07290b47cc7a7e46c811d85e4\",[[7911030245,0]]],[\"input\",\"C-reference-function.sql.review\",\"345602247aa96da35e1ed4d58db7b72c2253d915b6804d7886eaf9295d69ee34\",[[7911030245,1]]],[\"input\",\"C-source.diff.review\",\"cbf01c20627567219919b8d3b1886d900d43301757a8d45ce3d69cd2ea8fe155\",[[7911032028,0],[7911033547,0],[7911035277,0]]],[\"input\",\"C-upgrade.sql.review\",\"0243d1a68abfa2c5db9e0999a99b12f74a1fe840dd96668d954a2dfc281350e9\",[[7911037040,0]]],[\"input\",\"B-edges.csv\",\"59bb9c4fd61a8afd2ffd45e533175172e9c3fead4ce90451f0ce3340e5da7b31\",[[7911028176,1]]],[\"input\",\"README.md\",\"e2f2fe1ce1f0e58d231172daf7f8063944b8e32b8513329be1e8e31004fdbe49\",[[7911038584,0]]],[\"supplemental\",\"01-bootstrap.sql.review\",\"ebfbd315af62d3b8041865d1be198aa3b18feabed0049691596a89a4054e0721\",[[7916687700,0]]],[\"supplemental\",\"02-session-marker.sql.review\",\"bcc2d5689b6edcb05cac9b7c043aa589dab75ff0f7d6cfa403f2f9b6190903c1\",[[7916687700,1]]],[\"supplemental\",\"03-legacy-seed.sql.review\",\"7301f72c49ce67b1576adc8f54b9d13a0c85b5af0b296e6cee24a3ccac433efb\",[[7916687700,2]]],[\"supplemental\",\"04-owner-fixture.sql.review\",\"6ed20d12ca395bc0db1d72a6bccc25476d888dc4c17949b574f02a7f87dc1a4c\",[[7916687700,3]]],[\"supplemental\",\"05-A-guard-check.sql.review\",\"1491b3138086007fb376a9f66047bdf8cd9761b4e0e35133bb10654a240078b9\",[[7916689861,0]]],[\"supplemental\",\"06-save-and-receipt-check.sql.review\",\"2439c0ffa59950bf740ec0f1fc64b7744da08e792e014e151cd7db41aef43712\",[[7916689861,1]]],[\"supplemental\",\"07-B-acl-check.sql.review\",\"2c129e3633649928ffaab442129bb51e7337c67c09bccf3173660af646accc67\",[[7916689861,2]]],[\"supplemental\",\"08-C-s4-check.sql.review\",\"10a77365e1654cf453a9c8976c1c25fd07a747f441f7eca6a6b5b3cda5191b75\",[[7916692518,0]]],[\"supplemental\",\"09-readback.sql.review\",\"87ea2e83f13c22f5b5e41c99b01d41a6b49a22cb28a96e6049e91668986a4b38\",[[7916692518,1]]],[\"supplemental\",\"run-isolated.sh.review\",\"84ac008ea5f3a67d2592372fef8408f911a9f9659de591934893782229227b73\",[[7916695617,0]]],[\"supplemental\",\"run-isolated-linux.sh.review\",\"46b9890291acaf0c59fc0877be0976c903952cd503d8c8efa66d9358d2e142e5\",[[7917138840,0]]]]")

def sha(data):
    return hashlib.sha256(data).hexdigest()

def require(ok, message):
    if not ok:
        raise SystemExit(message)

def git(*args):
    return subprocess.check_output(["git", *args])

def put(path, data):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with path.open("xb") as handle:
        handle.write(data)

def fetch(cid):
    url = f"https://api.github.com/repos/{REPO}/issues/comments/{cid}"
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "noor-g1-cloud"}
    token = os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = "Bearer " + token
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as response:
        obj = json.load(response)
    require(obj["id"] == cid, "comment identity mismatch")
    require(obj["issue_url"] in (
        f"https://api.github.com/repos/{REPO}/issues/326",
        f"https://api.github.com/repos/{REPO}/issues/327"), "comment issue mismatch")
    require(obj["user"]["id"] == 292347489, "unexpected comment author")
    return [m.encode("utf-8") for m in re.findall(r"````\w*\n([\s\S]*?)````", obj["body"])]

def main():
    os.umask(0o077)
    require(len(sys.argv) == 3, "usage: stage-public-materials.py SOURCE_MANIFEST NEW_ROOT")
    root = Path(sys.argv[2])
    require(root.is_absolute() and not root.exists(), "require new absolute staging root")
    manifest = Path(sys.argv[1]).read_bytes()
    require(sha(manifest) == SOURCE_PIN, "source manifest mismatch")
    require(git("rev-parse", BASE + "^{commit}").decode().strip() == BASE, "base mismatch")
    root.mkdir(mode=0o700)
    for name in ("source", "input", "supplemental", "log", "snapshots", "socket"):
        (root / name).mkdir(mode=0o700)
    put(root / "source-files.sha256", manifest)
    seen = set()
    for line in manifest.decode("utf-8").splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  (.+)", line)
        require(match is not None, "malformed source manifest")
        digest, name = match.groups()
        path = PurePosixPath(name)
        require(not path.is_absolute() and ".." not in path.parts and not name.startswith("-"), "unsafe source path")
        name = path.as_posix()
        require(name.startswith("tools/data-foundation/r386/"), "unexpected source path; stop for review")
        require(name not in seen, "duplicate source file")
        seen.add(name)
        meta = git("ls-tree", BASE, "--", name).decode().split()
        require(len(meta) >= 4 and meta[0] in ("100644", "100755") and meta[1] == "blob", "not a regular tracked source file")
        data = git("show", BASE + ":" + name)
        require(sha(data) == digest, "source file mismatch: " + name)
        put(root / "source" / name, data)
    require(seen, "empty source manifest")
    cache = {}
    manifests = {"input": [], "supplemental": []}
    for folder, name, digest, parts in INDEX:
        chunks = []
        for cid, idx in parts:
            if cid not in cache:
                cache[cid] = fetch(cid)
            chunks.append(cache[cid][idx])
        data = b"".join(chunks)
        require(sha(data) == digest, "material mismatch: " + name)
        put(root / folder / name, data)
        if name != "run-isolated-linux.sh.review":
            manifests[folder].append(f"{digest}  {name}\n")
    for folder, expected in (("input", INPUT_PIN), ("supplemental", SUPPLEMENTAL_PIN)):
        data = "".join(manifests[folder]).encode("utf-8")
        require(sha(data) == expected, "manifest mismatch: " + folder)
        put(root / folder / "SHA256SUMS", data)
    print("STAGE_VERIFIED", BASE, len(seen), len(INDEX), SOURCE_PIN, INPUT_PIN, SUPPLEMENTAL_PIN)

if __name__ == "__main__":
    main()
