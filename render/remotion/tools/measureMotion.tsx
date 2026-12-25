import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OBJECTS } from "../src/kit/Objects";
import { PACK_OBJECT_FX, PACK_SCENE_FX } from "../src/kit/packs/registry";
import { OWN_OBJECT_FX, OWN_SCENE_FX } from "../src/kit/fxLists";

/** See measureMotion.mjs. What is compared is the drawing itself: every number in its markup, half a tick apart. */
declare global {
  // eslint-disable-next-line no-var
  var kitTime: number, kitLength: number | undefined, kitSize: { width: number; height: number }, kitFolder: string, kitZone: typeof ZONE | undefined;
}
type Shot = { shape: string; values: number[]; kinds: number[] };
const LONG = { width: 1920, height: 1080 };
const LONG_ZONE = { text: { half: 700, top: 700, bottom: 880 }, object: { x: 725, y: 170, size: 470 } };
const [SHORT, OBJECT] = [{ width: 1080, height: 1920 }, { x: 240, y: 357, size: 600 }];
const ZONE = { text: { half: 440, top: 1000, bottom: 1270 }, object: OBJECT };
/** Where words and object can stand on a page: small and large objects, one line and a full page. */
const PLACES = {
  short: [ZONE, { text: { half: 440, top: 640, bottom: 1370 }, object: { x: 390, y: 300, size: 300 } }, { text: { half: 480, top: 790, bottom: 990 }, object: { x: 280, y: 390, size: 380 } }, { text: { half: 480, top: 560, bottom: 1120 }, object: { x: 340, y: 300, size: 400 } }],
  long: [LONG_ZONE, { text: { half: 820, top: 480, bottom: 910 }, object: { x: 790, y: 150, size: 330 } }, { text: { half: 500, top: 620, bottom: 760 }, object: { x: 735, y: 160, size: 450 } }],
};
const LAST = 330; // ticks of an effect that are measured; objects have longer stories
const LAST_OBJECT = 420;
const FAST = 1.2; // units of an artboard of 200 in half a tick: about 4 px on the screen
const FAST_TOTAL = { object: 80, scene: 60 }; // ticks one drawing may be shown five times over, or a video takes too long

/** The numbers of a drawing and what they do: 1 = a place, 0.5 = degrees, 60 = a scale. Colours and names are left out. */
const read = (markup: string): Shot => {
  const plain = markup.replace(/#[0-9a-fA-F]{3,8}\b|(id|href|class|xlink:href|mask|clip-path|fill|stroke|filter)="[^"]*"|url\([^)]*\)|rgba?\([^)]*\)|<style>.*?<\/style>/g, "");
  const values: number[] = [];
  const kinds: number[] = [];
  let [last, shape] = [0, ""];
  let kind = 1;
  for (const m of plain.matchAll(/-?\d*\.?\d+(?:e-?\d+)?/g)) {
    const before = plain.slice(last, m.index);
    if (/scale/.test(before)) kind = 60;
    else if (/rotate|skew/.test(before)) kind = 0.5;
    else if (/opacity|stop|stroke-width|dash|font|std/i.test(before)) kind = 0;
    else if (/translate|[="<]/.test(before)) kind = 1;
    shape += before;
    values.push(Number(m[0]));
    kinds.push(kind);
    last = m.index + m[0].length;
  }
  return { shape: shape + plain.slice(last), values, kinds };
};

const args = process.argv.slice(2);
const isWriting = args.includes("--write");
const part = args.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
const only = args.filter((a) => !a.startsWith("--"));
const folder = path.join(globalThis.kitFolder, "build/measure");
const target = path.join(globalThis.kitFolder, "src/kit/fastParts.json");

type Thing = { key: string; board: "object" | "scene"; draw: () => React.ReactNode; last: number; unit: number };
const things: Thing[] = [
  ...Object.entries(OBJECTS).map(([name, Draw]): Thing => ({ key: `object:${name}`, board: "object", last: LAST_OBJECT, unit: 1, draw: () => <svg><Draw t={Math.max(0, globalThis.kitTime)} /></svg> })),
  ...Object.entries({ ...OWN_SCENE_FX, ...PACK_SCENE_FX }).map(([name, Effect]): Thing => ({ key: `behind:${name}`, board: "scene", last: LAST, unit: 3, draw: () => <Effect start={0} zone={globalThis.kitZone ?? ZONE} /> })),
  ...Object.entries({ ...OWN_OBJECT_FX, ...PACK_OBJECT_FX }).map(([name, [Effect]]): Thing => ({ key: `around:${name}`, board: "object", last: LAST, unit: 1, draw: () => <Effect start={0} size={600} room={48} /> })),
];

const measure = ({ draw, last, unit, board }: Thing) => {
  globalThis.kitSize = SHORT;
  const speeds: number[] = [];
  let [first, second, stuck, jumps] = [0, 0, 0, 0];
  let worst = { at: 0, by: 0 };
  let old: Shot | undefined;
  let before: number[] = [];
  let halves: number[] = [];
  for (let i = 0; i <= last * 2; i++) {
    globalThis.kitTime = i / 2;
    const now = read(renderToStaticMarkup(draw()));
    let fast = 0;
    const moved: number[] = [];
    if (old && old.shape === now.shape) {
      now.values.forEach((v, n) => {
        const d = (Math.abs(v - old!.values[n]) * now.kinds[n]) / unit;
        moved.push(d);
        if (d > fast) fast = d;
      });
      // a thing that waits in every first half and moves in every second one is drawn from whole ticks only
      if (i % 2 === 0 && halves.length === moved.length) moved.forEach((d, n) => { first += halves[n]; second += d; if (halves[n] === 0 && d > 0.12) stuck += d; });
      // a sudden place: far more than just before
      if (before.length === moved.length) moved.forEach((d, n) => { if (d > 9 && d > 5 * before[n] + 4) { jumps++; if (d > worst.by) worst = { at: i / 2, by: d }; } });
    }
    speeds.push(fast);
    if (i % 2) halves = moved;
    before = moved;
    old = now;
  }
  // the moments that need the shutter; if there are too many, only the fastest of them
  let limit = FAST;
  let windows: [number, number][] = [];
  for (;;) {
    windows = [];
    speeds.forEach((v, i) => {
      if (v <= limit || v > 60) return; // more than 60 is a cut or a restart, not a movement
      const t = i / 2;
      const open = windows[windows.length - 1];
      if (open && t - open[1] < 5) open[1] = t;
      else windows.push([t, t]);
    });
    windows = windows.filter(([a, b]) => b - a >= 1).map(([a, b]) => [Math.max(0, Math.floor(a - 1)), Math.ceil(b + 1)]);
    if (windows.reduce((sum, [a, b]) => sum + b - a, 0) <= FAST_TOTAL[board]) break;
    limit *= 1.35;
  }
  return { stutter: second > 1 ? stuck / second : 0, jumps, worst, windows };
};

const LENGTHS = [45, 62.5, 80, 100, 121.5, 150, 180, 210, 246, 300, 420, 600]; // ticks
/** What goes wrong when the scene is shorter or longer than the effect likes. */
const tryLengths = ({ draw, board }: Thing): string[] => {
  const wrong = new Map<string, string[]>();
  for (const size of [SHORT, LONG]) for (const zone of board === "scene" ? PLACES[size === LONG ? "long" : "short"] : [ZONE]) for (const length of LENGTHS) {
    [globalThis.kitSize, globalThis.kitLength, globalThis.kitZone] = [size, length, zone];
    for (const share of [-0.1, 0, 0.13, 0.31, 0.5, 0.77, 0.93, 1.04]) {
      globalThis.kitTime = Math.round(length * share * 2) / 2;
      let trouble = "";
      try { const bad = /.{0,70}(NaN|Infinity)/.exec(renderToStaticMarkup(draw())); if (bad) trouble = `no number in the drawing: ${bad[0]}`; } catch (error) { trouble = String(error).slice(0, 110); }
      if (trouble) { const kind = trouble.replace(/-?[\d.]+/g, "#"); wrong.set(kind, [...(wrong.get(kind) ?? []), `${size.width > size.height ? "long" : "short"} ${length} at ${globalThis.kitTime}`]); }
    }
  }
  [globalThis.kitLength, globalThis.kitZone] = [undefined, undefined];
  return [...wrong].map(([kind, where]) => `${kind} in scenes of ${[...new Set(where)].slice(0, 6).join(", ")} ticks`);
};

const readParts = () => readdirSync(folder).filter((f) => /^part-.*\.json$/.test(f)).map((f) => path.join(folder, f));
if (args.includes("--join")) {
  const all = Object.assign({}, ...readParts().map((f) => JSON.parse(readFileSync(f, "utf8"))));
  writeFileSync(target, `{\n${Object.keys(all).sort().map((k) => `${JSON.stringify(k)}:${JSON.stringify(all[k])}`).join(",\n")}\n}\n`);
  readParts().forEach((f) => unlinkSync(f));
  console.log(`${Object.keys(all).length} things with fast parts`);
} else {
  const fast: Record<string, [number, number][]> = isWriting && only.length && existsSync(target) ? JSON.parse(readFileSync(target, "utf8")) : {};
  let [count, bad] = [0, 0];
  things.forEach((thing, i) => {
    const name = thing.key.split(":")[1];
    if (only.length ? !only.includes(name) && !only.includes(thing.key) : part && i % part[1] !== part[0] - 1) return;
    count++;
    if (args.includes("--lengths")) {
      const wrong = tryLengths(thing);
      if (wrong.length) { bad++; wrong.forEach((w) => console.log(`${thing.key}: ${w}`)); }
      return;
    }
    try {
      const r = measure(thing);
      delete fast[thing.key];
      if (r.windows.length) fast[thing.key] = r.windows;
      const notes = [r.stutter > 0.04 ? `stutters ${(r.stutter * 100).toFixed(0)}%` : "", r.jumps ? `${r.jumps} jumps, worst ${r.worst.by.toFixed(0)} at ${r.worst.at}` : ""].filter(Boolean);
      if (notes.length) { bad++; console.log(`${thing.key}: ${notes.join("; ")}`); }
    } catch (error) { bad++; console.log(`${thing.key}: FAILED ${String(error).slice(0, 160)}`); }
  });
  if (isWriting) {
    const file = part ? path.join(folder, `part-${part[0]}.json`) : target;
    writeFileSync(file, `{\n${Object.keys(fast).sort().map((k) => `${JSON.stringify(k)}:${JSON.stringify(fast[k])}`).join(",\n")}\n}\n`);
  }
  console.log(`measured ${count}, to look at ${bad}`);
}
