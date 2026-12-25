// Measures the shape and colours of every object and writes src/kit/objectShapes.json (read by objectShape.ts).
// The effects that touch an object need it: a cloth lies on its outline, grains fly to its colours.
// Usage: node tools/buildObjectShapes.mjs      run it again after adding objects; unknown names get a round shape
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPng } from "./readPng.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const GRID = 50; // cells per side, 4 artboard units each
const TONES = ["", "141414", "FFFFFF", "DDE3EE", "9AA3B2", "1F6FEB", "1554C0", "6FA3F7", "CFE0FB", "FFC53D", "E0A211", "FFE08A", "DD1F26", "A8141A", "22A05A", "17804A"];
const RGB = TONES.map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2) || "0", 16)));
const THIN = 0.1; // a cell counts as soon as this much of it is drawn: a thin ring is a part of the shape too
const RUN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const nearest = (r, g, b) => {
  let [best, far] = [1, Infinity];
  for (let i = 1; i < RGB.length; i++) {
    const d = (RGB[i][0] - r) ** 2 + (RGB[i][1] - g) ** 2 + (RGB[i][2] - b) ** 2;
    if (d < far) [best, far] = [i, d];
  }
  return best;
};

const browserExecutable = process.env.REMOTION_BROWSER || null;
const serveUrl = await bundle({ entryPoint: path.join(here, "objectShapes.tsx"), publicDir: path.join(here, "../public") });
const composition = await selectComposition({ serveUrl, id: "Shapes", browserExecutable });
const { names } = composition.props;
const shapes = {};
const seen = new Map();
for (let frame = 0; frame < composition.durationInFrames; frame++) {
  const { buffer } = await renderStill({ composition, serveUrl, frame, imageFormat: "png", browserExecutable, licenseKey: "free-license" });
  const { px, w } = readPng(buffer);
  const step = w / 10 / GRID;
  names.slice(frame * 100, frame * 100 + 100).forEach((name, n) => {
    let code = "";
    let [last, run] = [-1, 0];
    const flush = () => { if (run) code += last.toString(16) + RUN[run - 1]; };
    for (let i = 0; i < GRID * GRID; i++) {
      const [cx, cy] = [(n % 10) * GRID + (i % GRID), Math.floor(n / 10) * GRID + Math.floor(i / GRID)];
      const votes = new Array(16).fill(0);
      for (let q = 0; q < step * step; q++) {
        const p = ((cy * step + Math.floor(q / step)) * w + cx * step + (q % step)) * 4;
        votes[px[p + 3] < 30 ? 0 : nearest(px[p], px[p + 1], px[p + 2])]++;
      }
      const tone = votes[0] > step * step * (1 - THIN) ? 0 : votes.indexOf(Math.max(...votes.slice(1)), 1);
      if (tone !== last || run === RUN.length) { flush(); [last, run] = [tone, 0]; }
      run++;
    }
    flush();
    if (seen.has(code)) shapes[name] = `=${seen.get(code)}`;
    else { seen.set(code, name); shapes[name] = code; }
  });
}
const out = path.join(here, "../src/kit/objectShapes.json");
writeFileSync(out, `{\n${Object.entries(shapes).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`${names.length} objects, ${seen.size} different, ${Math.round(JSON.stringify(shapes).length / 1024)} kB`);
process.exit(0);
