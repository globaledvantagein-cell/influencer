#!/usr/bin/env python3
"""Voice audition: the same lines in every candidate voice, so the owner can choose by ear.
Only models that allow commercial use: Chatterbox (MIT) and Kokoro (Apache-2.0).

  python audio/voice_test.py --out build/voices [--text "..."]

Writes one MP3 per candidate + timings.json (seconds to generate each, on CPU).
"""
import argparse
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "audio"))
sys.path.insert(0, str(ROOT / "meta"))
from music import write_wav  # noqa: E402
from textutil import sentences  # noqa: E402

DEFAULT = ("Looking for a job in Germany, but your German isn't there yet? Here's the good news. "
           "Thousands of companies hire in English. On English Jobs Germany dot com, every job is in English. "
           "So, which city are you moving to?")

CANDIDATES = [
    ("chatterbox-calm", "chatterbox", {"exaggeration": 0.4, "cfg_weight": 0.5}),
    ("chatterbox-default", "chatterbox", {"exaggeration": 0.5, "cfg_weight": 0.5}),
    ("chatterbox-lively", "chatterbox", {"exaggeration": 0.7, "cfg_weight": 0.3}),
    ("kokoro-af_heart", "kokoro", {"voice": "af_heart", "lang": "a"}),
    ("kokoro-af_bella", "kokoro", {"voice": "af_bella", "lang": "a"}),
    ("kokoro-am_michael", "kokoro", {"voice": "am_michael", "lang": "a"}),
    ("kokoro-bf_emma", "kokoro", {"voice": "bf_emma", "lang": "b"}),
    ("kokoro-bm_george", "kokoro", {"voice": "bm_george", "lang": "b"}),
]


def save_mp3(audio, sr, path, speed):
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        write_wav(raw, audio / (np.abs(audio).max() + 1e-9) * 0.9, sr)
        subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                               f"atempo={speed},loudnorm=I=-16", "-b:a", "128k", str(path)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--text", default=DEFAULT)
    ap.add_argument("--speed", type=float, default=1.06)
    ap.add_argument("--confirm", action="store_true", help="only the chosen voice, at a few speeds")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    sents = sentences(a.text)
    gap = lambda sr: np.zeros(int(0.22 * sr))  # noqa: E731
    results = {}

    import torch
    from chatterbox.tts import ChatterboxTTS
    cb = ChatterboxTTS.from_pretrained(device="cpu")
    from kokoro import KPipeline
    kp = {"a": KPipeline(lang_code="a"), "b": KPipeline(lang_code="b")}

    todo = [(n, e, k, a.speed) for n, e, k in CANDIDATES]
    if a.confirm:
        cfg = json.loads((ROOT / "config" / "channel.json").read_text())["voice"]
        kw0 = {"exaggeration": cfg["chatterbox_exaggeration"], "cfg_weight": cfg["chatterbox_cfg_weight"]}
        todo = [(f"chosen-speed-{sp:.2f}", "chatterbox", kw0, sp) for sp in (1.06, 1.0, 0.96)]
    for name, engine, kw, speed in todo:
        t0 = time.time()
        parts = []
        try:
            if engine == "chatterbox":
                torch.manual_seed(1)
                for s in sents:
                    parts += [cb.generate(s, **kw).squeeze(0).numpy().astype(np.float64), gap(cb.sr)]
                sr = cb.sr
            else:
                for s in sents:
                    chunks = [np.asarray(x, dtype=np.float64) for _, _, x in kp[kw["lang"]](s, voice=kw["voice"])]
                    parts += [np.concatenate(chunks), gap(24000)]
                sr = 24000
            audio = np.concatenate(parts)
            save_mp3(audio, sr, out / f"{name}.mp3", speed)
            results[name] = {"seconds_to_make": round(time.time() - t0, 1), "audio_seconds": round(len(audio) / sr, 1)}
        except Exception as e:  # one broken voice shouldn't stop the audition
            results[name] = {"error": f"{type(e).__name__}: {str(e)[:200]}"}
        print(name, results[name], flush=True)
    (out / "timings.json").write_text(json.dumps(results, indent=1))


if __name__ == "__main__":
    main()
