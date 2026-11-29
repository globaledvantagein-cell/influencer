// Renders many stills from one bundle (much faster than one `remotion still` call per slide).
// Usage: node tools/renderStills.mjs <jobs.json>
//   jobs.json = [{ "composition": "Post", "props": {...}, "frame": 85, "output": "/abs/path/slide_01.png" }, ...]
// Env: REMOTION_BROWSER = optional path to a local chrome-headless-shell.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));
const serveUrl = await bundle({ entryPoint: path.join(here, "../src/index.ts"), publicDir: path.join(here, "../public") });
const browserExecutable = process.env.REMOTION_BROWSER || null;
for (const job of jobs) {
  const composition = await selectComposition({ serveUrl, id: job.composition, inputProps: job.props, browserExecutable });
  await renderStill({
    composition,
    serveUrl,
    output: job.output,
    inputProps: job.props,
    frame: job.frame ?? 85,
    ...(job.output.endsWith(".jpg") ? { imageFormat: "jpeg", jpegQuality: 95 } : { imageFormat: "png" }),
    browserExecutable,
    licenseKey: "free-license",
  });
  console.log(job.output);
}
