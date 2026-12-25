// Puts every effect into a hook with a flap board, a plain hook, a quote and a stat scene and says which one covers the words or the site name.
// Usage: node tools/checkCover.mjs [names] [--long] [--jobs=2] [--all] [--keep]
//   --all   prints every effect, not only those to look at          --keep  keeps the pictures of those to look at in build/cover/
// Numbers: words = % of the letters that look different, round = % of the space between them, name = % of the site name.
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPng } from "./readPng.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith("--"));
const jobs = Number(args.find((a) => a.startsWith("--jobs="))?.slice(7) ?? 2);
const [SCENES, MOMENTS] = [["hook with flap", "hook", "quote", "stat"], ["0.7 s", "1.7 s", "3.4 s", "6.3 s"]];
const SCALE = 0.3;
const SEEN = 70; // of 255: a letter that changed by less can be read as before
const LIMIT = { words: 4.5, round: 8.5, name: 1 }; // %; a word that stands half a pixel lower already gives 3 and 7
const NAME_BOX = { short: [310, 200, 770, 254], long: [1380, 55, 1840, 109] }; // where Brand.tsx puts the site name

const browserExecutable = process.env.REMOTION_BROWSER || null;
const own = path.join(here, `../build/bundle-${process.pid}`);
const serveUrl = await bundle({ entryPoint: path.join(here, "checkCover.tsx"), publicDir: path.join(here, "../public"), outDir: own, enableCaching: false });
const isLong = args.includes("--long");
const id = isLong ? "CoverLong" : "CoverShort";
const first = await selectComposition({ serveUrl, id, browserExecutable });
const inputProps = { names: names.length ? names : first.props.names };
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
const folder = path.join(here, "../build/cover");
mkdirSync(folder, { recursive: true });

const far = (a, b, i) => Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
/** Pixels of the letters, pixels close round them, pixels of the site name. */
const readPage = (plain, words, empty, w) => {
  const h = plain.length / 4 / w;
  const isInk = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) isInk[i] = far(words, empty, i * 4) > 45 ? 1 : 0;
  const [ink, round, name] = [[], [], []];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (isInk[i]) { ink.push(i); continue; }
    let isNear = false;
    for (let dy = -4; dy <= 4 && !isNear; dy++) for (let dx = -4; dx <= 4; dx++) if (isInk[i + dy * w + dx]) { isNear = true; break; }
    if (isNear) round.push(i);
  }
  const box = NAME_BOX[isLong ? "long" : "short"].map((v) => Math.round(v * SCALE));
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) name.push(y * w + x);
  return { plain, ink, round, name };
};
const share = (px, plain, list) => { let n = 0; for (const i of list) if (far(px, plain, i * 4) > SEEN) n++; return (100 * n) / Math.max(1, list.length); };

const pictures = new Map(); // the pages without an effect
const results = [];
const pages = new Map();
const CLEAN = 1 + SCENES.length * 2; // jobs without an effect
const look = (frame, { px, w }, buffer) => {
  const [job, moment] = [Math.floor(frame / MOMENTS.length) - CLEAN, frame % MOMENTS.length];
  const scene = job % SCENES.length;
  const { plain, ink, round, name } = pages.get(`${scene}-${moment}`);
  const effect = inputProps.names[Math.floor(job / SCENES.length)];
  const r = { effect, scene, moment, words: share(px, plain, ink), round: share(px, plain, round), name: share(px, plain, name) };
  r.isBad = r.words > LIMIT.words || r.round > LIMIT.round || r.name > LIMIT.name;
  const isBroken = px[0] + px[1] + px[2] === 0;
  results.push({ ...r, isBroken });
  if (r.isBad && args.includes("--keep")) writeFileSync(path.join(folder, `${effect}-${scene}-${moment}${isLong ? "-long" : ""}.png`), buffer);
};
const render = (frameRange, onFrameBuffer) => renderFrames({ composition, serveUrl, inputProps, imageFormat: "png", outputDir: null, frameRange, scale: SCALE, concurrency: jobs, muted: true, onStart: () => undefined, onFrameUpdate: () => undefined, onFrameBuffer, browserExecutable, licenseKey: "free-license", logLevel: "error" });
await render([0, CLEAN * MOMENTS.length - 1], (buffer, frame) => { pictures.set(frame, readPng(buffer)); if (args.includes("--keep")) writeFileSync(path.join(folder, `plain-${frame}.png`), buffer); });
const at = (job, moment) => pictures.get(job * MOMENTS.length + moment);
SCENES.forEach((_, s) => MOMENTS.forEach((__, m) => pages.set(`${s}-${m}`, readPage(at(1 + s * 2, m).px, at(2 + s * 2, m).px, at(0, m).px, at(0, m).w))));
await render([CLEAN * MOMENTS.length, composition.durationInFrames - 1], (buffer, frame) => look(frame, readPng(buffer), buffer));
rmSync(own, { recursive: true, force: true });
const byEffect = Map.groupBy(results.sort((a, b) => a.scene - b.scene || a.moment - b.moment), (r) => r.effect);
let bad = 0;
for (const effect of inputProps.names) {
  const seen = byEffect.get(effect) ?? [];
  const wrong = seen.filter((r) => r.isBad);
  if (wrong.length) bad++;
  if (wrong.length || args.includes("--all")) console.log(`${effect}: ${(wrong.length ? wrong : seen).map((r) => `${SCENES[r.scene]} ${MOMENTS[r.moment]}${r.isBroken ? " CRASHED" : ""} words ${r.words.toFixed(1)} round ${r.round.toFixed(1)} name ${r.name.toFixed(1)}`).join(" | ")}`);
}
console.log(`${inputProps.names.length} effects, ${bad} to look at`);
process.exit(0);
