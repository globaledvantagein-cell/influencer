// Finds objects with a part that hangs down into the words of the scene at any moment of their story, such as a tower that
// rises from far below. The drawing ends at y = 200; the words begin about 20 units lower.
// Usage: node tools/checkSpill.mjs [names]
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPng } from "./readPng.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const WORDS_AT = 216; // units
const SEEN = 40; // of 255: paler than this nobody sees it
const wanted = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER || null;
const serveUrl = await bundle({ entryPoint: path.join(here, "checkSpill.tsx"), publicDir: path.join(here, "../public") });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable });
const composition = await selectComposition({ serveUrl, id: "Spill", puppeteerInstance, browserExecutable });
const { names, moments, across, perSheet } = composition.props;
const sheets = Math.ceil(names.length / perSheet);
const found = new Map();
for (let frame = 0; frame < composition.durationInFrames; frame++) {
  const { buffer } = await renderStill({ composition, serveUrl, frame, imageFormat: "png", puppeteerInstance, browserExecutable, licenseKey: "free-license" });
  const { px, w } = readPng(buffer);
  const t = moments[Math.floor(frame / sheets)];
  names.slice((frame % sheets) * perSheet, ((frame % sheets) + 1) * perSheet).forEach((name, n) => {
    const [left, top] = [(n % across) * 120, Math.floor(n / across) * 160];
    let [low, count] = [0, 0];
    for (let y = (WORDS_AT + 20) / 2; y < 160; y++) for (let x = 0; x < 120; x++) if (px[((top + y) * w + left + x) * 4 + 3] > SEEN) { low = y * 2 - 20; count++; }
    if (count < 4) return;
    const old = found.get(name) ?? { low: 0, moments: [] };
    found.set(name, { low: Math.max(old.low, low), moments: [...old.moments, t] });
  });
}
await puppeteerInstance.close({ silent: true });
const list = [...found].filter(([name]) => !wanted.length || wanted.includes(name)).sort((a, b) => b[1].low - a[1].low);
for (const [name, { low, moments: at }] of list) console.log(`${name.padEnd(20)} down to ${low}  at ticks ${at[0]} to ${at.at(-1)} (${at.length} of ${moments.length} looks)`);
console.log(`${list.length} of ${names.length} objects reach into the words`);
