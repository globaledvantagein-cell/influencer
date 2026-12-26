import React, { useLayoutEffect, useState } from "react";
import { Img, useDelayRender } from "remotion";
import { mix } from "../vfxTools";
import { NET, RELIEF, type Spot, STATES } from "./pack32Map";
import { type Camera, inside, lookOf } from "./pack32Tools";

/** The land by night as a relief: worked out point by point from the real heights, drawn once into a picture. */
const { x0, y0, step, nx, ny, letters, text } = RELIEF;
const TOP = 6.4; // map units: how high the highest mountains stand on the plate, much more than in truth
const heights = (() => {
  const of = new Map([...letters].map((c, i) => [c, i]));
  const raw = Float32Array.from(text, (c) => ((of.get(c) ?? 0) / 63) ** 1.7);
  // two soft passes: the letters know only 64 heights
  const smooth = (from: Float32Array) => {
    const to = from.slice();
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const i = y * nx + x;
      to[i] = (from[i] * 4 + 2 * (from[i - 1] + from[i + 1] + from[i - nx] + from[i + nx]) + from[i - nx - 1] + from[i - nx + 1] + from[i + nx - 1] + from[i + nx + 1]) / 16;
    }
    return to;
  };
  return smooth(raw);
})();
/** Height of the land at a point of the map, in map units. */
export const landAt = (mx: number, my: number) => {
  const [a, b] = [inside((mx - x0) / step, 0, nx - 1.001), inside((my - y0) / step, 0, ny - 1.001)];
  const [i, j] = [Math.floor(a), Math.floor(b)];
  const [u, v, k] = [a - i, b - j, j * nx + i];
  const [p, q] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return TOP * mix(mix(heights[k], heights[k + 1], p), mix(heights[k + nx], heights[k + nx + 1], p), q);
};

const FINE = 8; // dots of the mask per map unit
const [MW, MH] = [76 * FINE, 96 * FINE];
const maskOf = () => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [MW, MH];
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  c.setTransform(FINE, 0, 0, FINE, 38 * FINE, 48 * FINE);
  c.lineWidth = 0.3;
  for (const { rings } of STATES) for (const { points, isHole } of rings) if (!isHole) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath(); c.fill(); c.stroke();
  }
  const { data } = c.getImageData(0, 0, MW, MH);
  return (mx: number, my: number) => { const [x, y] = [Math.round((mx + 38) * FINE), Math.round((my + 48) * FINE)]; return x < 0 || y < 0 || x >= MW || y >= MH ? 0 : data[(y * MW + x) * 4 + 3] / 255; };
};
/** Colour by height: [part of the highest, red, green, blue]. */
const STEPS: [number, number, number, number][] = [[0, 13, 31, 74], [0.05, 19, 45, 103], [0.18, 31, 70, 148], [0.42, 58, 112, 200], [0.72, 126, 176, 240], [1, 232, 243, 255]];
const colourAt = (h: number) => { const i = Math.max(1, STEPS.findIndex(([at]) => at >= h)); const [a, b] = [STEPS[i - 1], STEPS[i]]; const k = inside((h - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)] as const; };

export type Sheet = { left: number; top: number; wide: number; high: number };
const paint = (context: CanvasRenderingContext2D, camera: Camera, sheet: Sheet, dots: number, wall: number) => {
  const [w, h] = [Math.round(sheet.wide * dots), Math.round(sheet.high * dots)];
  const mask = maskOf();
  if (!mask) return;
  const image = context.createImageData(w, h);
  const px = image.data;
  const look = lookOf(camera);
  const put = (x: number, from: number, to: number, r: number, g: number, b: number, a: number) => {
    for (let y = Math.max(0, Math.round(from)); y <= Math.min(h - 1, Math.round(to)); y++) {
      const i = (y * w + x) * 4;
      const keep = (1 - a) * (px[i + 3] / 255);
      const all = a + keep;
      px[i] = (r * a + px[i] * keep) / all; px[i + 1] = (g * a + px[i + 1] * keep) / all; px[i + 2] = (b * a + px[i + 2] * keep) / all; px[i + 3] = all * 255;
    }
  };
  const fine = 0.62 / (camera.s * dots * Math.cos(camera.tilt)); // less than a dot per line
  const before = new Float32Array(w); // how much of the last line was land; -1 = the southern edge is drawn, what is left of the coast is not land any more
  for (let my = -48; my < 48; my += fine) {
    const [, flatY, k] = look(0, my, 0);
    const across = camera.s * k;
    const lift = look(0, my, 1)[1] - flatY;
    for (let x = 0; x < w; x++) {
      const mx = ((x + 0.5) / dots + sheet.left - camera.x) / across;
      const a = mx < -38 || mx > 38 ? 0 : mask(mx, my);
      if (a <= 0.02 && before[x] <= 0.5) { before[x] = a; continue; }
      const z = landAt(mx, my);
      const y = (flatY + lift * z - sheet.top) * dots;
      if (a <= 0.5 && before[x] > 0.5) {
        // the southern edge: the side of the plate, dark, with a lighter lip
        const deep = (flatY - sheet.top + wall) * dots - y;
        for (let q = 0; q < deep; q++) { const n = q / deep; put(x, y + q, y + q, mix(38, 8, n), mix(74, 17, n), mix(150, 43, n), 1); }
        before[x] = -1;
        continue;
      } else if (a > 0.02 && (before[x] >= 0 || a > 0.5)) {
        const [e, s] = [landAt(mx + 0.3, my) - landAt(mx - 0.3, my), landAt(mx, my + 0.3) - landAt(mx, my - 0.3)];
        const light = inside(0.86 + e * 1.5 + s * 1.1, 0.42, 1.9); // from the upper left
        const [r, g, b] = colourAt(inside(z / TOP));
        const bright = Math.max(0, light - 1) * 46;
        put(x, y, (flatY - sheet.top) * dots + 1, inside(r * light + bright, 0, 255), inside(g * light + bright, 0, 255), inside(b * light + bright * 1.3, 0, 255), a);
      }
      if (before[x] >= 0 || a > 0.5 || a <= 0.02) before[x] = a;
    }
  }
  context.putImageData(image, 0, 0);
  context.setTransform(dots, 0, 0, dots, -sheet.left * dots, -sheet.top * dots);
  context.lineJoin = "round";
  const trace = (points: readonly Spot[]) => points.forEach(([x, y], i) => { const [a, b] = look(x, y, landAt(x, y)); if (i) context.lineTo(a, b); else context.moveTo(a, b); });
  context.beginPath(); // borders of the states
  for (const { rings } of STATES) for (const { points } of rings) { trace(points); context.closePath(); }
  context.strokeStyle = "rgba(150,190,255,0.3)"; context.lineWidth = 1.3; context.stroke();
  context.beginPath(); // the small lines
  for (const track of NET) trace(track);
  context.strokeStyle = "rgba(122,170,255,0.3)"; context.lineWidth = 1.1; context.stroke();
};

/** The picture of the relief at its place on the page. */
export const Relief: React.FC<{ camera: Camera; sheet: Sheet; wall: number }> = ({ camera, sheet, wall }) => {
  const { delayRender, continueRender } = useDelayRender();
  const [src, setSrc] = useState<string | null>(null);
  useLayoutEffect(() => {
    const handle = delayRender("Drawing the relief of Germany");
    const canvas = document.createElement("canvas");
    const dots = 1.25;
    [canvas.width, canvas.height] = [Math.round(sheet.wide * dots), Math.round(sheet.high * dots)];
    const context = canvas.getContext("2d");
    if (context) { paint(context, camera, sheet, dots, wall); setSrc(canvas.toDataURL("image/png")); }
    continueRender(handle);
    return () => continueRender(handle);
  }, [camera, sheet, wall, delayRender, continueRender]);
  return src ? <Img src={src} style={{ position: "absolute", left: sheet.left, top: sheet.top, width: sheet.wide, height: sheet.high, maxWidth: "none" }} /> : null;
};
