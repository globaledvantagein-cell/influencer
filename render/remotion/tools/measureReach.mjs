// Measures how far each effect round an object reaches above and below its artboard (0 to 200) and writes src/kit/fxReach.json.
// A scene with too little room below the site name or above the words makes object and effect smaller together (Scenes.tsx).
// Usage: node tools/measureReach.mjs      after a change of such an effect
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPng } from "./readPng.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SEEN = 90; // of 255: how solid a part must be to count
const ROW = 3; // pixels in one row, so a single spark does not count
const NAME_HALF = 100; // units: what flies up left and right of the site name does not matter
const FREE = { top: 6, bottom: 10 }; // units every scene has
const WIDE = 190; // units to the side: what goes further belongs to the page, made smaller it would show where it ends
const MOST = 80; // units: what goes further is thrown; -1 in the file: it melts away before the site name instead
const browserExecutable = process.env.REMOTION_BROWSER || null;
const own = path.join(here, `../build/bundle-${process.pid}`);
const serveUrl = await bundle({ entryPoint: path.join(here, "measureReach.tsx"), publicDir: path.join(here, "../public"), outDir: own, enableCaching: false });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable });
const composition = await selectComposition({ serveUrl, id: "Reach", puppeteerInstance, browserExecutable });
const { names, across, perSheet, cell, size, moments } = composition.props;
const reach = new Map(names.map((name) => [name, { top: 0, bottom: 0, side: 0 }]));
const unit = 200 / size;
const middle = cell / 2;
for (let frame = 0; frame < composition.durationInFrames; frame++) {
  const { buffer } = await renderStill({ composition, serveUrl, frame, imageFormat: "png", puppeteerInstance, browserExecutable, licenseKey: "free-license", logLevel: "error" });
  const { px, w } = readPng(buffer);
  const sheet = Math.floor(frame / moments);
  names.slice(sheet * perSheet, (sheet + 1) * perSheet).forEach((name, n) => {
    const [left, top] = [(n % across) * cell, Math.floor(n / across) * cell];
    const r = reach.get(name);
    for (const x of [middle - WIDE / unit, middle + WIDE / unit]) {
      let count = 0;
      for (let y = 0; y < cell; y++) if (px[((top + y) * w + left + Math.round(x)) * 4 + 3] > SEEN) count++;
      if (count >= ROW) r.side++;
    }
    for (let y = 0; y < cell; y++) {
      const units = (y - middle) * unit + 100; // 0 to 200 = the artboard
      if (units > 0 && units < 200) continue;
      const far = units < 0 ? NAME_HALF / unit : middle;
      let count = 0;
      for (let x = Math.ceil(middle - far); x < middle + far; x++) if (px[((top + y) * w + left + x) * 4 + 3] > SEEN) count++;
      if (count < ROW) continue;
      if (units < 0) r.top = Math.max(r.top, -units);
      else r.bottom = Math.max(r.bottom, units - 200 + unit);
    }
  });
}
await puppeteerInstance.close({ silent: true });
rmSync(own, { recursive: true, force: true });
const wide = [...reach].map(([name, { top, bottom, side }]) => [name, side > 3 && top > FREE.top ? [-1, 0] : [top > MOST ? -1 : Math.round(top), bottom > MOST ? 0 : Math.round(bottom)]]).filter(([, [top, bottom]]) => top < 0 || top > FREE.top || bottom > FREE.bottom).sort(([a], [b]) => (a < b ? -1 : 1));
writeFileSync(path.join(here, "../src/kit/fxReach.json"), `{\n${wide.map(([name, r]) => `${JSON.stringify(name)}:${JSON.stringify(r)}`).join(",\n")}\n}\n`);
console.log(`${names.length} effects, ${wide.length} reach further than their object`);
