// What an effect really costs: render time of a whole scene against the same scene without it (1.00). Only on a quiet computer.
// Usage: node tools/measureCost.mjs aurora calmTown [--long]        "listOnly" = a list without an effect
import { bundle } from "@remotion/bundler"; import { renderFrames, selectComposition, openBrowser } from "@remotion/renderer"; import path from "node:path";
const isLong = process.argv.includes("--long"); const names = ["none", ...process.argv.slice(2).filter((n) => !n.startsWith("--"))];
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public"), outDir: path.resolve("build/bundle-cost") });
const browser = await openBrowser("chrome", { logLevel: "error", chromiumOptions: { gl: process.env.GL_KIND || null } }); const best = {};
for (let round = 0; round < Number(process.env.ROUNDS || 3); round++) for (const vfx of names) {
  const type = (vfx.startsWith("calm") || vfx === "listOnly") ? { type: "list", title: "What you need", items_data: [{ text: "A CV in English" }, { text: "Your degree" }, { text: "Health insurance" }], items: [60, 120, 180] } : { type: "hook", headline: "You need *this* first", icon: "passport", items: [] };
  const props = { id: "demo", format: isLong ? "long" : "short", fps: 60, durationInFrames: 420, transition: 54, audio: null, site: "englishjobsgermany.com", scenes: [{ ...type, from: 0, dur: 420, enter: 8, vfx: vfx === "listOnly" ? "none" : vfx }], captions: [], pages: [], words: [], showCaptions: false };
  const composition = await selectComposition({ serveUrl, id: isLong ? "Long" : "Short", inputProps: props, puppeteerInstance: browser });
  const at = performance.now();
  await renderFrames({ composition, serveUrl, inputProps: props, imageFormat: "jpeg", outputDir: null, onFrameBuffer: () => {}, onStart: () => {}, onFrameUpdate: () => {}, concurrency: 2, everyNthFrame: 7, puppeteerInstance: browser });
  best[vfx] = Math.min(best[vfx] ?? Infinity, (performance.now() - at) / 60);
}
await browser.close({ silent: true });
for (const [k, v] of Object.entries(best).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(16), v.toFixed(0), "ms", "x" + (v / best.none).toFixed(2));
process.exit(0);
