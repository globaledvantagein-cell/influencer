// Shows objects large at several moments in one picture: look at corners, seams and at what sticks out.
// Usage: node tools/showObjects.mjs build/look.png passport card [--at=0.4,1,2,4,6,9] [--cell=320] [--crop=-20,-20,240] [--page=#F3EEE9]
//   one row per object, one column per moment (seconds after it appeared); --cell = px of one field
//   --crop=x,y,size  the part of the 200 x 200 artboard that is shown; --crop=120,20,50 --cell=900 --at=6 shows one corner large
//   --at=still  every object once, at the moment its thumbnail shows (STILL_AT)
//   --page=#FF00FF   a loud page shows white bits and gaps that nobody sees on a pale one
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [output, ...rest] = process.argv.slice(2);
const option = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const inputProps = {
  names: rest.filter((a) => !a.startsWith("--")),
  moments: option("at") === "still" ? [] : option("at", "0.4,1,2,4,6,9").split(",").map(Number),
  cell: Number(option("cell", 320)),
  crop: option("crop", "-20,-20,240").split(",").map(Number),
  page: option("page", "#F3EEE9"),
};
const browserExecutable = process.env.REMOTION_BROWSER || null;
const outDir = path.join(here, "../build", `bundle-objects-${process.pid}`);
const serveUrl = await bundle({ entryPoint: path.join(here, "showObjects.tsx"), publicDir: path.join(here, "../public"), outDir });
try {
  const composition = await selectComposition({ serveUrl, id: "Objects", inputProps, browserExecutable });
  await renderStill({ composition, serveUrl, output: path.resolve(output), inputProps, browserExecutable, licenseKey: "free-license" });
  console.log(`${output}: ${composition.width} x ${composition.height}`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
