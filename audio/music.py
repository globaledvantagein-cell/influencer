#!/usr/bin/env python3
"""Original background music + sound effects, synthesised from scratch (no samples, no copyrighted music).

Every video gets its own bed, seeded by the video id, so beds never repeat exactly.
  python audio/music.py <video-id> <seconds> out.wav
"""
import sys
import wave
from pathlib import Path
import hashlib

import numpy as np

SR = 48000
NOTES = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
# calm, optimistic progressions (scale degrees as semitone offsets of chord roots, major/minor)
PROGS = [
    [(0, "M"), (7, "M"), (9, "m"), (5, "M")],
    [(0, "M"), (9, "m"), (5, "M"), (7, "M")],
    [(5, "M"), (0, "M"), (7, "M"), (9, "m")],
    [(0, "M"), (5, "M"), (9, "m"), (7, "M")],
]


def seed_of(s):
    return int(hashlib.sha256(s.encode()).hexdigest()[:8], 16)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def env(n, a, r):
    e = np.ones(n)
    a, r = min(a, n), min(r, n)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def pad_voice(freq, n, rng):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for det in (-0.06, 0.0, 0.07):  # gentle chorus
        f = freq * 2 ** (det / 12)
        ph = rng.uniform(0, 2 * np.pi)
        out += np.sin(2 * np.pi * f * t + ph) + 0.35 * np.sin(4 * np.pi * f * t + ph) + 0.12 * np.sin(6 * np.pi * f * t)
    return out / 3


def pluck(freq, n):
    t = np.arange(n) / SR
    e = np.exp(-t * 7)
    return (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)) * e


def kick(n):
    t = np.arange(n) / SR
    f = 110 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def hat(n, rng):
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = np.diff(noise, prepend=0)  # crude high-pass
    return noise * np.exp(-t * 60) * 0.25


def bed(vid, seconds):
    rng = np.random.default_rng(seed_of(vid))
    key = 48 + rng.integers(0, 12)          # C3..B3
    bpm = int(rng.integers(92, 108))
    prog = PROGS[rng.integers(0, len(PROGS))]
    beat = 60 / bpm
    bar = beat * 4
    n = int(seconds * SR) + SR
    L = np.zeros(n)
    R = np.zeros(n)
    nb = int(np.ceil(seconds / bar)) + 1
    for b in range(nb):
        root, q = prog[b % len(prog)]
        third = 3 if q == "m" else 4
        chord = [key + root, key + root + third, key + root + 7, key + root + 12]
        s0 = int(b * bar * SR)
        ln = int(bar * SR)
        if s0 >= n:
            break
        ln = min(ln, n - s0)
        p = np.zeros(ln)
        for m in chord[:3]:
            p += pad_voice(hz(m), ln, rng)
        p *= env(ln, int(0.25 * SR), int(0.3 * SR)) * 0.10
        L[s0:s0 + ln] += p
        R[s0:s0 + ln] += p
        # arpeggio 8ths, panned alternately
        for k in range(8):
            m = chord[(k * 3 + b) % 4] + 12
            st = s0 + int(k * beat / 2 * SR)
            ln2 = min(int(beat * SR), n - st)
            if ln2 <= 0:
                continue
            v = pluck(hz(m), ln2) * 0.05
            (L if k % 2 else R)[st:st + ln2] += v
            (R if k % 2 else L)[st:st + ln2] += v * 0.5
        # light drums after the first bar
        if b >= 1:
            for k in range(4):
                st = s0 + int(k * beat * SR)
                ln3 = min(int(0.4 * SR), n - st)
                if ln3 > 0 and k in (0, 2):
                    L[st:st + ln3] += kick(ln3) * 0.18
                    R[st:st + ln3] += kick(ln3) * 0.18
                st2 = s0 + int((k + 0.5) * beat * SR)
                ln4 = min(int(0.1 * SR), n - st2)
                if ln4 > 0:
                    h = hat(ln4, rng)
                    L[st2:st2 + ln4] += h * 0.6
                    R[st2:st2 + ln4] += h
    out = np.stack([L, R], 1)[: int(seconds * SR)]
    fade = int(1.5 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    out[: int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))[:, None]
    return out / (np.abs(out).max() + 1e-9) * 0.8


def whoosh(seconds=0.45, seed=1):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    noise = rng.standard_normal(n)
    # sweep a one-pole low-pass from low to high and back
    cut = np.concatenate([np.linspace(0.02, 0.35, n // 2), np.linspace(0.35, 0.02, n - n // 2)])
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc += cut[i] * (noise[i] - acc)
        y[i] = acc
    y *= np.sin(np.linspace(0, np.pi, n)) ** 2
    y /= np.abs(y).max() + 1e-9
    return np.stack([y, y], 1) * 0.5


def pop(seconds=0.12):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t * 25) + 500
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40)
    return np.stack([y, y], 1) * 0.5


def write_wav(path, x, sr=SR):
    x = np.clip(x, -1, 1)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((x * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    write_wav(Path(sys.argv[3]), bed(sys.argv[1], float(sys.argv[2])))
    print(sys.argv[3])
