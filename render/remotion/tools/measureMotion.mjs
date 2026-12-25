// Measures how everything in the kit moves, in half ticks (1/60 s), and says what would not look smooth at 60 fps.
// Usage: node tools/measureMotion.mjs [names...]        report only
//        node tools/measureMotion.mjs --write [names]   also writes src/kit/fastParts.json (when the camera shutter is needed)
//        node tools/measureMotion.mjs --lengths [names] draws everything in scenes of 1.5 to 20 s, both formats: nothing may crash
//        --part=1/4 measures only the first quarter (run the quarters side by side, then once with --join)
import { build } from "esbuild";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "../build/measure");
if (!existsSync(out)) mkdirSync(out, { recursive: true });
const outfile = path.join(out, `run-${process.pid}.cjs`);
/** The kit reads its time from `remotion`; here the time is a number we set. */
const fakeTime = {
  name: "fake-time",
  setup(b) {
    b.onResolve({ filter: /^remotion$/ }, (a) => (a.importer.includes("fake-time") ? undefined : { path: "remotion", namespace: "fake-time" }));
    b.onLoad({ filter: /.*/, namespace: "fake-time" }, () => ({
      resolveDir: here,
      loader: "jsx",
      contents: `export * from "${path.join(here, "../node_modules/remotion/dist/esm/index.mjs").replace(/\\/g, "/")}";
        export const useCurrentFrame = () => globalThis.kitTime;
        export const useVideoConfig = () => ({ ...globalThis.kitSize, fps: 30, durationInFrames: globalThis.kitLength ?? 900 });
        export const AbsoluteFill = ({ children, style }) => <div style={style}>{children}</div>;`,
    }));
  },
};
await build({ entryPoints: [path.join(here, "measureMotion.tsx")], outfile, bundle: true, platform: "node", format: "cjs", jsx: "automatic", logLevel: "error", plugins: [fakeTime], loader: { ".woff2": "empty", ".ttf": "empty" } });
globalThis.kitFolder = path.join(here, "..");
await import(pathToFileURL(outfile).href);
