// Renders a short 60 fps clip of the kit without a voice, to look at motion. Pictures and clips go to build/ (not in git).
// Usage: node tools/demo.mjs scenes.json build/demo.mp4 [--fps=60] [--scale=0.5] [--from=0 --to=119] [--transition=0.9] [--long] [--strip=12] [--curve] [--jobs=2]
//   scenes.json = [{ "type": "hook", "seconds": 3, "headline": "...", "icon": "coin", "vfx": "...", "transition_in": "..." }, ...]
//   --strip=12  also writes 12 frames, evenly spread, side by side (build/demo.png)
//   --curve     prints how much the picture changes from frame to frame: it has to rise and fall softly, without a spike
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const [input, output] = args.filter((a) => !a.startsWith("--"));
const option = (name, or) => { const a = args.find((v) => v === `--${name}` || v.startsWith(`--${name}=`)); return a === undefined ? or : a.includes("=") ? Number(a.split("=")[1]) : true; };
const fps = option("fps", 60);
const transition = Math.round(option("transition", 0.9) * fps);
let at = 0;
const list = JSON.parse(readFileSync(input, "utf8"));
const scenes = list.map(({ seconds = 3, items, item_times: times, ...scene }, i) => {
  const from = at;
  const alone = Math.round(seconds * fps);
  at += alone;
  const count = Array.isArray(items) ? items.length : Array.isArray(scene.jobs) ? scene.jobs.length : Array.isArray(scene.bars) ? scene.bars.length : 0;
  const spoken = times ?? Array.from({ length: count }, (_, k) => 1 + (k * (seconds - 1.5)) / Math.max(1, count));
  return { ...scene, ...(items ? { items_data: items } : {}), from, dur: alone + (i < list.length - 1 ? transition : 0), items: spoken.map((s) => Math.round(s * fps)), enter: i ? transition / 2 : Math.round((4 / 30) * fps) };
});
const isLong = option("long", false);
const props = { id: "demo", format: isLong ? "long" : "short", fps, durationInFrames: at, transition, audio: null, site: "englishjobsgermany.com", scenes, captions: [], pages: [], words: [], showCaptions: false };
const browserExecutable = process.env.REMOTION_BROWSER || null;
const own = path.join(here, `../build/bundle-${process.pid}`); // a folder of its own, so several demos can be made at once
const serveUrl = await bundle({ entryPoint: path.join(here, "../src/index.ts"), publicDir: path.join(here, "../public"), outDir: own, enableCaching: false });
const composition = await selectComposition({ serveUrl, id: isLong ? "Long" : "Short", inputProps: props, browserExecutable });
mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
const range = [Math.max(0, option("from", 0)), Math.min(at - 1, option("to", at - 1))];
const start = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, outputLocation: output, inputProps: props, frameRange: range, scale: option("scale", 0.5), concurrency: option("jobs", 2), muted: true, imageFormat: "jpeg", browserExecutable, licenseKey: "free-license", logLevel: "error", timeoutInMilliseconds: 120000 });
rmSync(own, { recursive: true, force: true });
const count = range[1] - range[0] + 1;
console.log(`${output}: ${count} frames, ${((Date.now() - start) / count).toFixed(0)} ms a frame`);
const strip = option("strip", 0);
if (strip) execFileSync("ffmpeg", ["-y", "-v", "error", "-i", output, "-vf", `select='not(mod(n,${Math.max(1, Math.floor(count / strip))}))',scale=-2:480,tile=${Math.min(strip, 12)}x${Math.ceil(strip / 12)}`, "-frames:v", "1", output.replace(/\.\w+$/, ".png")]);
if (option("curve", false)) {
  const text = execFileSync("ffprobe", ["-v", "error", "-f", "lavfi", "-i", `movie=${output.replace(/\\/g, "/").replace(/:/g, "\\\\:")},tblend=all_mode=difference,signalstats`, "-show_entries", "frame_tags=lavfi.signalstats.YAVG", "-of", "csv=p=0"]).toString();
  const v = text.trim().split(/\s+/).map((x) => Number.parseFloat(x));
  const top = Math.max(...v, 0.1);
  v.forEach((x, i) => console.log(`${String(range[0] + i + 1).padStart(4)} ${x.toFixed(2).padStart(6)} ${"#".repeat(Math.round((x / top) * 60))}`));
}
process.exit(0);
