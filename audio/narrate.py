#!/usr/bin/env python3
"""Narrate script.md. Chatterbox (MIT, free for commercial use) is the main voice; Kokoro (Apache-2.0) is the fallback.

  python audio/narrate.py scripts/<id> --out voice.wav [--engine chatterbox|kokoro] [--seed 1]

Reads the script sentence by sentence, trims silence, joins with natural gaps, speeds up by
config/channel.json -> voice.speed, and writes 48 kHz stereo WAV.
Voice reference: audio/voices/ref.wav (10–15 s, a voice we own the rights to). If it's missing, Chatterbox's
built-in default voice is used, which is also consistent from video to video.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "meta"))
sys.path.insert(0, str(ROOT / "audio"))
from textutil import narration, sentences  # noqa: E402
from music import write_wav  # noqa: E402

CH = json.loads((ROOT / "config" / "channel.json").read_text())
VC = CH["voice"]


def trim(x, sr, thresh=0.012, keep=0.04):
    a = np.abs(x)
    idx = np.where(a > thresh)[0]
    if not len(idx):
        return x[:0]
    k = int(keep * sr)
    return x[max(0, idx[0] - k): min(len(x), idx[-1] + k)]


def join(parts, sr, text_parts):
    out = []
    for i, (p, t) in enumerate(zip(parts, text_parts)):
        out.append(p)
        if i + 1 < len(parts):
            gap = VC["sentence_gap_s"] * (1.4 if t.endswith(("?", "!")) else 1.0)
            out.append(np.zeros(int(gap * sr)))
    return np.concatenate(out) if out else np.zeros(1)


def chatterbox(sents, seed):
    import torch
    from chatterbox.tts import ChatterboxTTS
    torch.manual_seed(seed)
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTTS.from_pretrained(device=dev)
    ref = ROOT / VC["reference"]
    parts = []
    for s in sents:
        kw = {"exaggeration": VC.get("chatterbox_exaggeration", 0.4), "cfg_weight": VC.get("chatterbox_cfg_weight", 0.5)}
        if ref.is_file():
            kw["audio_prompt_path"] = str(ref)
        wav = model.generate(s, **kw)
        parts.append(trim(wav.squeeze(0).cpu().numpy().astype(np.float64), model.sr))
    return parts, model.sr


def kokoro(sents):
    from kokoro import KPipeline
    pipe = KPipeline(lang_code="a")
    parts = []
    for s in sents:
        chunks = [np.asarray(a, dtype=np.float64) for _, _, a in pipe(s, voice=VC["kokoro_voice"], speed=1.0)]
        parts.append(trim(np.concatenate(chunks), 24000))
    return parts, 24000


def narrate(pkg, out, engine="chatterbox", seed=1):
    text = narration(Path(pkg) / "script.md", voice=engine)
    sents = sentences(text)
    parts, sr = chatterbox(sents, seed) if engine == "chatterbox" else kokoro(sents)
    audio = join(parts, sr, sents)
    audio = audio / (np.abs(audio).max() + 1e-9) * 0.9
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        write_wav(raw, audio, sr)
        subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                               f"atempo={VC['speed']},aresample=48000", "-ac", "2", "-c:a", "pcm_s16le", str(out)])
    (Path(out).with_suffix(".txt")).write_text(text)  # exactly what was spoken, for the word check
    return engine


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--out", required=True)
    ap.add_argument("--engine", default=VC["engine"], choices=["chatterbox", "kokoro"])
    ap.add_argument("--seed", type=int, default=1)
    a = ap.parse_args()
    print(narrate(a.pkg, a.out, a.engine, a.seed), "->", a.out)


if __name__ == "__main__":
    main()
