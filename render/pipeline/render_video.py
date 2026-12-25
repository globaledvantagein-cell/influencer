#!/usr/bin/env python3
"""Render a video with the Remotion kit (render/remotion).

  python render/pipeline/render_video.py videos/<id> --words words.json --audio mix.wav --out <dir>
  python render/pipeline/render_video.py videos/<id> --preview --out <dir>      # fake timings, silent

Writes into <dir>: props.json, video.mp4, stills/, contact.jpg, layout.json (scene times + on-screen texts for QA).
Local sandboxes without Remotion's own browser can set REMOTION_BROWSER=/path/to/chrome-headless-shell.
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RM = ROOT / "render" / "remotion"
sys.path.insert(0, str(ROOT / "render" / "pipeline"))
import remotion_props  # noqa: E402
import plan  # noqa: E402

TEXT_KEYS = ("headline", "kicker", "flap", "sub", "value", "label", "title", "text", "by", "line", "url", "caption", "note")


def texts_of(scene):
    out = [str(scene[k]) for k in TEXT_KEYS if scene.get(k)]
    for it in scene.get("items_data", []):
        out.append(it.get("text", ""))
    for j in scene.get("jobs", []):
        out += [j.get("role", ""), j.get("company", ""), j.get("city", ""), j.get("salary", "")] + j.get("tags", [])
    for b in scene.get("bars", []):
        out += [b.get("label", ""), f"{b.get('display', b.get('value'))}{scene.get('unit', '')}"]
    if isinstance(scene.get("marker"), dict):
        out.append(str(scene["marker"].get("label", "")))
    for side in ("left", "right"):
        if isinstance(scene.get(side), dict):
            out += [str(v) for v in scene[side].values()]
    return [t for t in out if t]


def remotion(args):
    cmd = ["npx", "remotion", *args, "--license-key=free-license", "--log=error"]
    if os.environ.get("REMOTION_BROWSER"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER']}")
    print("+", " ".join(cmd[:6]), "…", flush=True)
    return subprocess.run(cmd, cwd=RM).returncode


def contact(paths, out, w=270):
    ims = [Image.open(p).convert("RGB") for p in paths]
    if not ims:
        return
    h = int(ims[0].height * w / ims[0].width)
    cols = min(4, len(ims))
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (w + 8) + 8, rows * (h + 8) + 8), (40, 40, 40))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((w, h), Image.LANCZOS), (8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)))
    sheet.save(out, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--words")
    ap.add_argument("--audio")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--stills-only", action="store_true")
    a = ap.parse_args()
    pkg, out = Path(a.pkg).resolve(), Path(a.out).resolve()
    out.mkdir(parents=True, exist_ok=True)

    words = plan.preview_words(pkg / "script.md") if a.preview else plan.load_words(a.words)
    if a.audio:
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                             "-of", "csv=p=0", a.audio]).decode())
        audio_rel = f"build/{pkg.name}.wav"
        (RM / "public" / "build").mkdir(parents=True, exist_ok=True)
        (RM / "public" / audio_rel).write_bytes(Path(a.audio).read_bytes())
    else:
        dur, audio_rel = words[-1]["e"] + remotion_props.TAIL, None
    props = remotion_props.build(pkg, words, dur, audio_rel)
    pj = out / "props.json"
    pj.write_text(json.dumps(props, ensure_ascii=False))
    comp = "Short" if props["format"] == "short" else "Long"
    fps = props["fps"]

    # stills: each scene once it has settled (the only images a chat should look at)
    frames = []
    for s in props["scenes"]:
        settle = s["from"] + max([s["enter"] + round(4 / 3 * fps), int(s["dur"] * 0.72)] + [i + round(5 / 6 * fps) for i in s["items"]])
        frames.append(min(s["from"] + s["dur"] - props["transition"] - 2, settle))
    sd = out / "stills"
    sd.mkdir(exist_ok=True)
    rc = remotion(["render", comp, str(sd), f"--props={pj}", f"--frames={','.join(map(str, frames))}",
                   "--image-format=jpeg", "--scale=0.5"])
    if rc != 0:
        sys.exit("stills failed")
    contact(sorted(sd.glob("*.jpeg")), out / "contact.jpg")

    layout = {"id": props["id"], "format": props["format"], "renderer": "remotion",
              "W": 1080 if comp == "Short" else 1920, "H": 1920 if comp == "Short" else 1080,
              "duration": props["durationInFrames"] / fps,
              "scenes": [{"type": s["type"], "t0": s["from"] / fps, "t1": (s["from"] + s["dur"]) / fps,
                          "events": [(s["from"] + i) / fps for i in s["items"]], "texts": texts_of(s)}
                         for s in props["scenes"]]}
    (out / "layout.json").write_text(json.dumps(layout, indent=1, ensure_ascii=False))
    if a.stills_only:
        print(out / "contact.jpg")
        return
    rc = remotion(["render", comp, str(out / "video.mp4"), f"--props={pj}", "--codec=h264", "--crf=19",
                   "--pixel-format=yuv420p", "--audio-codec=aac", "--audio-bitrate=192k", "--x264-preset=medium"])
    if rc != 0:
        sys.exit("render failed")
    # Final encode: standard TV-range yuv420p (Remotion writes full-range yuvj420p), animation tuning,
    # capped bitrate for 5–15 MB Shorts, +faststart so playback starts before the download finishes.
    tmp = out / "video.tmp.mp4"
    mbit = (4 if props["format"] == "short" else 8) * (1.5 if fps > 30 else 1)  # twice the frames need about half more
    rate = ["-maxrate", f"{mbit:g}M", "-bufsize", f"{2 * mbit:g}M"]
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(out / "video.mp4"), "-c:v", "libx264",
                           "-preset", "slow", "-tune", "animation", "-crf", "20", *rate, "-pix_fmt", "yuv420p",
                           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                           "-color_range", "tv", "-c:a", "copy", "-movflags", "+faststart", str(tmp)])
    tmp.replace(out / "video.mp4")
    print(out / "video.mp4")


if __name__ == "__main__":
    main()
