#!/usr/bin/env python3
"""Builder chat: render a video HERE, on the voice GitHub Actions made, then push the hand-off branch.

  python render/pipeline/builder.py <id>            # fetch voice/<id> → render → QA → push handoff/<id>
  python render/pipeline/builder.py <id> --no-push  # render + QA only (look at build/<id>/contact.jpg)

GitHub Actions (voice.yml) makes only the audio: voice.wav, words.json, mix.wav on branch voice/<id>.
Everything you see (scenes, kit components, layout) is built in the chat from render/remotion/.
Exit 0 = QA passed and handoff/<id> pushed.
"""
import argparse
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PY = sys.executable
REPO = "https://github.com/globaledvantagein-cell/influencer"
LOCAL_BROWSERS = sorted(Path("/opt/pw-browsers").glob("chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell"))


def sh(*args, cwd=None, check=True):
    print("+", " ".join(str(a) for a in args), flush=True)
    rc = subprocess.run([str(a) for a in args], cwd=cwd).returncode
    if check and rc != 0:
        sys.exit(f"failed: {args[0]} {args[1] if len(args) > 1 else ''}")
    return rc


def fetch_voice(vid, out):
    """Copy branch voice/<id> into out/ (and out/teaser/)."""
    if subprocess.run(["git", "-C", ROOT, "fetch", "-q", "origin", f"voice/{vid}"]).returncode != 0:
        sys.exit(f"no voice/{vid} branch yet — voice.yml is still running or failed (see the Actions page)")
    tmp = Path(tempfile.mkdtemp())
    subprocess.run(["git", "-C", ROOT, f"--work-tree={tmp}", "checkout", "FETCH_HEAD", "--", "."], check=True)
    subprocess.run(["git", "-C", ROOT, "reset", "-q"], check=True)
    out.mkdir(parents=True, exist_ok=True)
    shutil.copytree(tmp, out, dirs_exist_ok=True)


def setup_node():
    if not os.environ.get("REMOTION_BROWSER") and LOCAL_BROWSERS:
        os.environ["REMOTION_BROWSER"] = str(LOCAL_BROWSERS[-1])
    if not (ROOT / "render/remotion/node_modules").is_dir():
        sh("npm", "ci", "--no-audit", "--no-fund", "--loglevel=error", cwd=ROOT / "render/remotion")


def push_handoff(vid, out):
    tmp = Path(tempfile.mkdtemp())
    shutil.copytree(out, tmp, dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.wav", "frames", "stills"))
    g = ["git", "-c", "user.name=eg-pipeline", "-c", "user.email=actions@users.noreply.github.com"]
    sh("git", "init", "-q", "-b", f"handoff/{vid}", cwd=tmp)
    sh("git", "add", "-A", cwd=tmp)
    sh(*g, "commit", "-q", "-m", f"handoff: {vid}", cwd=tmp)
    url = subprocess.run(["git", "-C", ROOT, "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip() or REPO
    sh("git", "push", "-q", "-f", url, f"handoff/{vid}", cwd=tmp)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("--no-push", action="store_true")
    a = ap.parse_args()
    vid = a.id
    pkg, out = ROOT / "videos" / vid, ROOT / "build" / vid
    fetch_voice(vid, out)
    setup_node()
    ok = sh(PY, ROOT / "render/pipeline/build.py", pkg, "--out", out, "--skip-voice", check=False) == 0
    if (pkg / "teaser").is_dir():
        ok = sh(PY, ROOT / "render/pipeline/build.py", pkg / "teaser", "--out", out / "teaser", "--skip-voice", check=False) == 0 and ok
    print(f"QA {'PASS' if ok else 'FAIL'} — look at {out}/contact.jpg and {out}/report.json")
    if not ok:
        sys.exit(1)
    if not a.no_push:
        push_handoff(vid, out)
        print(f"pushed handoff/{vid}")


if __name__ == "__main__":
    main()
