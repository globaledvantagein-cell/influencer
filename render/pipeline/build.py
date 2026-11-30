#!/usr/bin/env python3
"""One command for the whole produce stage (used by produce.yml, also runnable by hand).

  python render/pipeline/build.py videos/<id> --out build/<id>              # voice → words → mix → video → QA
  python render/pipeline/build.py videos/<id> --out build/<id> --preview    # no voice: fake timings + music only
  python render/pipeline/build.py videos/<id> --out build/<id> --voice-only # GitHub Actions: voice + mix only
  python render/pipeline/build.py videos/<id> --out build/<id> --skip-voice # builder chat: render on the voice branch

Voice stage with the skipped-word guard:
  Chatterbox (seed 1) → word match ≥ min? → else Chatterbox (seed 2) → else Kokoro fallback.
Writes into --out: voice.wav, words.json, mix.wav, video.mp4, cover.jpg, thumbnail*.jpg, captions.srt,
layout.json, report.json, contact.jpg, SHA256SUMS.
"""
import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PY = sys.executable


def sh(*args):
    print("+", " ".join(str(a) for a in args), flush=True)
    return subprocess.run([str(a) for a in args]).returncode


def voice_stage(pkg, out):
    """Chatterbox seeds 1-3, then Kokoro. A take with no misheard word wins at once; otherwise the passing take
    with the fewest misheard words is kept (a misheard word = the voice probably said it wrong, e.g. "tell" → "teal")."""
    import shutil
    attempts = [("chatterbox", 1), ("chatterbox", 2), ("chatterbox", 3), ("kokoro", 1)]
    log, best = [], None
    for engine, seed in attempts:
        rc = sh(PY, ROOT / "audio/narrate.py", pkg, "--out", out / "voice.wav", "--engine", engine, "--seed", seed)
        if rc != 0:
            log.append({"engine": engine, "seed": seed, "result": "narration failed"})
            continue
        rc = sh(PY, ROOT / "meta/align_words.py", out / "voice.wav", out / "voice.txt", "--out", out / "words.json")
        chk = json.loads((out / "words.check.json").read_text()) if (out / "words.check.json").is_file() else {}
        mis = chk.get("misheard", [])
        log.append({"engine": engine, "seed": seed, "result": "ok" if rc == 0 else "word check failed",
                    "ratio": chk.get("ratio"), "misheard": mis})
        if rc != 0:
            continue
        if not mis:
            return engine, log
        tag = f"{engine}{seed}"
        for f in ("voice.wav", "words.json", "words.check.json"):
            shutil.copy(out / f, out / f"take_{tag}_{f}")
        if best is None or len(mis) < best[2]:
            best = (engine, tag, len(mis))
    if best:
        engine, tag, _ = best
        for f in ("voice.wav", "words.json", "words.check.json"):
            shutil.copy(out / f"take_{tag}_{f}", out / f)
        return engine, log
    # last resort: keep the best we have so the video isn't blocked, but flag it
    if (out / "words.json").is_file():
        return "kokoro-unverified", log
    sys.exit("voice stage failed completely")


def sums(out):
    lines = []
    for f in sorted(out.iterdir()):
        if f.is_file() and f.name != "SHA256SUMS" and f.suffix in (".mp4", ".jpg", ".srt", ".json"):
            lines.append(f"{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}")
    (out / "SHA256SUMS").write_text("\n".join(lines) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--skip-voice", action="store_true", help="reuse voice.wav + words.json already in --out")
    ap.add_argument("--voice-only", action="store_true", help="GitHub Actions: voice + word check + mix, no video")
    a = ap.parse_args()
    pkg, out = Path(a.pkg), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    if sh(PY, ROOT / "meta/check_package.py", pkg, "--allow-repeat") != 0:
        sys.exit("package check failed")

    voice_log = []
    if a.preview:
        engine = "preview"
        sys.path.insert(0, str(ROOT / "render/pipeline"))
        import plan
        (out / "words.json").write_text(json.dumps(plan.preview_words(pkg / "script.md")))
        rc = sh(PY, ROOT / "audio/mix.py", pkg, "--preview", "--out", out / "mix.wav")
    else:
        if a.skip_voice and (out / "voice.wav").is_file() and (out / "words.json").is_file():
            engine = "reused"
        else:
            engine, voice_log = voice_stage(pkg, out)
        rc = sh(PY, ROOT / "audio/mix.py", pkg, "--voice", out / "voice.wav", "--words", out / "words.json",
                "--out", out / "mix.wav")
    if rc != 0:
        sys.exit("mix failed")
    if a.voice_only:
        for f in out.glob("take_*"):
            f.unlink()
        chk = json.loads((out / "words.check.json").read_text()) if (out / "words.check.json").is_file() else {}
        info = {"engine": engine, "attempts": voice_log, "misheard": chk.get("misheard", []),
                "seconds": round(json.loads((out / "words.json").read_text())[-1]["e"], 2)}
        (out / "voice_report.json").write_text(json.dumps(info, indent=1))
        sys.exit(0)
    if engine == "reused" and (out / "voice_report.json").is_file():
        vr = json.loads((out / "voice_report.json").read_text())
        engine, voice_log = vr["engine"], vr["attempts"]
    steps = [
        (PY, ROOT / "render/pipeline/render_video.py", pkg, "--words", out / "words.json", "--audio", out / "mix.wav", "--out", out),
        (PY, ROOT / "render/images/poster.py", pkg, "--out", out),
        (PY, ROOT / "meta/captions.py", out / "words.json", "--out", out / "captions.srt"),
    ]
    for st in steps:
        if sh(*st) != 0:
            sys.exit(f"step failed: {st[1].name}")
    qa = sh(PY, ROOT / "render/pipeline/check_video.py", pkg, "--dir", out)
    rep = json.loads((out / "report.json").read_text())
    rep["voice"] = {"engine": engine, "attempts": voice_log}
    if engine == "kokoro-unverified":
        rep["warnings"].append("voice failed the word check 3 times — listen before approving")
    (out / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
    sums(out)
    sys.exit(qa)


if __name__ == "__main__":
    main()
