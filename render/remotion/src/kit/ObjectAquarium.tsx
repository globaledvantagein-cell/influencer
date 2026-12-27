import React from "react";
import { ANGEL, CLICK, DASH, DEEP, HIGH, LOOP, type P3, STONE, type Swimmer, TABLET, WATER, WIDE, bubblesAt, catfishAt, clamp01, fishAt, flakeDepth, floorAt, leafAt, lightAt, minJerk, project, readTrack, rnd, spineAt, tabletAt, wrap } from "./aquariumMotion";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * A planted aquarium on its cabinet, standing free: neon tetras swim in bursts and glides, a clockwork drum on the lid lets food fall, the
 * school turns like one fish and snaps up flake after flake, two angelfish glide through, a catfish dashes to its tablet.
 * Every fish is a bent spine in space seen in true perspective: from the side a tail does not wag, it gets narrow and wide.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const TAU = Math.PI * 2;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
type P2 = [number, number];
const pt = ([x, y]: number[]) => `${f(x)} ${f(y)}`;
/** Smooth curve through points (Catmull-Rom), open or closed. */
const smooth = (p: number[][], closed = true) => {
  const n = p.length;
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  return `M${pt(p[0])}${range(closed ? n : n - 1).map((i) => { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${pt(c)}`; }).join("")}${closed ? "Z" : ""}`;
};
/** A limb or leaf along a line, with its own half width at every point. */
const limb = (p: number[][], half: (q: number) => number) => {
  const side = (k: number) => p.map((q, i) => { const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dy) || 1; const w = half(i / (p.length - 1)) * k; return [q[0] - (dy / l) * w, q[1] + (dx / l) * w]; });
  return smooth([...side(1), ...side(-1).reverse()]);
};
const mix = (a: string, b: string, p: number) => `#${[1, 3, 5].map((i) => { const [u, v] = [parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16)]; return Math.round(u + (v - u) * clamp01(p)).toString(16).padStart(2, "0"); }).join("")}`;
/** Far things take on the colour of the water, their outlines too. */
const deep = (color: string, z: number, much = 0.36) => mix(color, "#3F8F93", (z / DEEP) * much);
const far = (z: number) => ({ ...line, stroke: deep("#17191D", z, 0.42) });
const floor = (x: number, z: number) => project(x, floorAt(z), z);

// ------------------------------------------------------------------ fish: flat drawings (share of the length from the nose, height), bent onto the spine
type Spine = { at: P3; yaw: number; tilt: number }[];
type Bend = (s: number, h: number, side?: number) => P2;
const bend = (spine: Spine, len: number, mirror = false): Bend => (s, h, side = 0) => {
  const N = spine.length - 1;
  const u = s * N;
  const i = Math.min(N - 1, Math.max(0, Math.floor(u)));
  const [a, b] = [spine[i], spine[i + 1]];
  const [q, yaw, tilt] = [u - i, a.yaw + (b.yaw - a.yaw) * clamp01(u - i), a.tilt];
  const up = h * len;
  const p = [a.at[0] + (b.at[0] - a.at[0]) * q + Math.cos(yaw) * Math.sin(tilt) * up - Math.sin(yaw) * side * len, a.at[1] + (b.at[1] - a.at[1]) * q - Math.cos(tilt) * up, a.at[2] + (b.at[2] - a.at[2]) * q + Math.sin(yaw) * Math.sin(tilt) * up + Math.cos(yaw) * side * len];
  const [x, y] = project(p[0], mirror ? 2 * WATER - p[1] : p[1], p[2]);
  return [x, y];
};
const shape = (at: Bend, points: number[][]) => smooth(points.map(([s, h]) => at(s, h)));
const corners = (at: Bend, points: number[][]) => `M${points.map(([s, h]) => pt(at(s, h))).join("L")}Z`;
/** Cross sections: they fill the outline when the fish swims towards us or away from us. */
const rounds = (at: Bend, list: [number, number, number, number][], len: number, turned: number, k: number) => list.map(([s, h, tall, wide]) => { const [x, y] = at(s, h); const [rx, ry] = [wide * len * k * turned, tall * len * k]; return `M${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`; }).join("");

const TETRA_ART = {
  body: [[0, -0.008], [0.05, 0.042], [0.14, 0.092], [0.27, 0.13], [0.4, 0.132], [0.56, 0.098], [0.72, 0.052], [0.82, 0.04], [0.82, -0.038], [0.7, -0.062], [0.54, -0.112], [0.38, -0.138], [0.22, -0.126], [0.1, -0.082], [0.03, -0.04]],
  belly: [[0.04, -0.03], [0.16, -0.01], [0.34, -0.02], [0.44, -0.07], [0.4, -0.13], [0.22, -0.118], [0.1, -0.076]],
  stripe: [[0.1, 0.048], [0.24, 0.086], [0.42, 0.092], [0.6, 0.068], [0.75, 0.036], [0.6, 0.022], [0.42, 0.022], [0.24, 0.012], [0.12, -0.002]],
  red: [[0.36, -0.052], [0.46, -0.006], [0.62, 0.012], [0.83, 0.022], [0.83, -0.034], [0.7, -0.055], [0.56, -0.1], [0.44, -0.112]],
  back: [[0.4, 0.125], [0.46, 0.25], [0.52, 0.215], [0.55, 0.1]],
  anal: [[0.54, -0.105], [0.6, -0.215], [0.66, -0.12], [0.74, -0.055]],
  pelvic: [[0.36, -0.13], [0.42, -0.215], [0.46, -0.125]],
  tail: [[0.8, 0.036], [0.88, 0.09], [1, 0.165], [0.985, 0.07], [0.94, 0], [0.985, -0.075], [1, -0.165], [0.88, -0.09], [0.8, -0.034]],
};
const Tetra: React.FC<{ fish: Swimmer; t: number; i: number; mirror?: boolean }> = ({ fish, t, i, mirror }) => {
  const spine = spineAt(fish, t);
  const at = bend(spine, fish.len, mirror);
  const { at: mid, yaw } = spine[3];
  const [k, turned, away] = [project(...mid)[2], Math.abs(Math.sin(yaw)), Math.sin(yaw) > 0.45];
  const c = (color: string) => deep(color, mid[2]);
  const full = shape(at, TETRA_ART.body) + (turned > 0.45 ? rounds(at, [[0.16, 0, 0.09, 0.055], [0.36, 0, 0.13, 0.07], [0.58, 0, 0.09, 0.045]], fish.len, turned, k) : "");
  const side = Math.cos(yaw) >= 0 ? -1 : 1;
  const flare = Math.max(0, Math.cos(TAU * (t / 140 - i / 12))) ** 14 * 0.8 + clamp01((-spine[3].tilt - 0.35) * 1.6) * 0.4; // the stripe is a mirror: it shines when it is tilted to the lamp
  const net = clamp01((lightAt(mid[0], mid[2], t).gain - 1.2) / 3) * clamp01(mid[1] / 40);
  const flap = Math.sin((TAU * t * 56) / LOOP + i * 2) * (1 - fish.push[Math.floor(t)] * 0.7);
  const gill = 0.4 + 0.6 * Math.max(0, Math.sin((TAU * t) / 30 + i)) ** 2; // gills open once a second
  const now = spineAt(fish, t + 5)[0].yaw - spine[0].yaw; // the eye turns before the body
  const fin = { fill: c("#CFE6DF"), fillOpacity: 0.62, stroke: INK, strokeWidth: 0.45 * k, strokeOpacity: 0.8, strokeLinejoin: "round" as const };
  const tail = <g><path d={corners(at, TETRA_ART.tail)} {...fin} fill={mix(c("#CFE6DF"), INK, (1 - spine[8].seen) * 0.27)} /><path d={range(5).map((n) => `M${pt(at(0.82, (n - 2) * 0.014))}L${pt(at(n === 2 ? 0.93 : 0.97, (n - 2) * 0.062))}`).join("")} stroke={c("#7FA6A5")} strokeWidth={0.28 * k} fill="none" /></g>;
  return (
    <g>
      {!away && tail}
      <path d={corners(at, TETRA_ART.back) + corners(at, TETRA_ART.anal) + corners(at, TETRA_ART.pelvic)} {...fin} />
      <path d={full} fill={INK} {...line} strokeWidth={f(0.85 * k)} /><path d={full} fill={c("#6B7A58")} />
      {(!away || turned < 0.93) && (
        <g>
          <path d={shape(at, TETRA_ART.belly)} fill={c("#F2F5EC")} /><path d={shape(at, TETRA_ART.red)} fill={deep("#F0322B", mid[2], 0.12)} />
          <path d={shape(at, TETRA_ART.stripe)} fill={mix("#2ED9EA", "#D2FFF9", flare)} />
          <path d={`M${pt(at(0.13, 0.031))}Q${pt(at(0.4, 0.08))} ${pt(at(0.68, 0.045))}`} fill="none" stroke="#E4FFFB" strokeWidth={0.32 * k} strokeLinecap="round" opacity={f(0.35 + 0.6 * flare)} />
          <path d={`M${pt(at(0.215, 0.03))}Q${pt(at(0.25, -0.03))} ${pt(at(0.2, -0.085))}`} fill="none" stroke={INK} strokeWidth={f(0.4 * k * gill)} strokeLinecap="round" opacity="0.6" />
          <path d={`M${pt(at(0.26, -0.045, side * 0.05))}L${pt(at(0.35, -0.05 - 0.05 * flap, side * (0.1 + 0.03 * flap)))}L${pt(at(0.31, -0.095, side * 0.06))}Z`} {...fin} fillOpacity={0.8} strokeWidth={0.3 * k} />
        </g>
      )}
      <path d={`M${pt(at(0.12, 0.07))}Q${pt(at(0.32, 0.14))} ${pt(at(0.6, 0.078))}`} fill="none" stroke="#FFF6C9" strokeWidth={0.6 * k} strokeLinecap="round" opacity={f(0.12 + 0.6 * net)} />
      {!away && (turned > 0.6 ? [-1, 1] : [side]).map((n) => { const [x, y] = at(0.105, 0.012, n * 0.045); const r = 0.047 * fish.len * k; const wide = Math.max(0.55, Math.abs(Math.cos(yaw))); return <g key={n}><ellipse cx={f(x)} cy={f(y)} rx={f(r * wide)} ry={f(r)} fill={c("#CFF3EE")} stroke={INK} strokeWidth={f(0.34 * k)} /><ellipse cx={f(x + Math.max(-1, Math.min(1, -Math.sin(yaw) * now * 2)) * r * 0.35)} cy={f(y)} rx={f(r * 0.56 * wide)} ry={f(r * 0.56)} fill={INK} /><circle cx={f(x - r * 0.18)} cy={f(y - r * 0.25)} r={f(r * 0.17)} fill={PAPER} /></g>; })}
      {away && tail}
    </g>
  );
};

const ANGEL_ART = {
  body: [[0, -0.02], [0.05, 0.035], [0.13, 0.13], [0.24, 0.245], [0.38, 0.3], [0.52, 0.25], [0.64, 0.13], [0.74, 0.055], [0.74, -0.06], [0.64, -0.14], [0.5, -0.26], [0.36, -0.3], [0.22, -0.25], [0.11, -0.13], [0.04, -0.065]],
  top: [[0.27, 0.25], [0.42, 0.43], [0.6, 0.6], [0.8, 0.7], [0.72, 0.5], [0.67, 0.32], [0.69, 0.09]],
  low: [[0.36, -0.28], [0.48, -0.44], [0.66, -0.62], [0.85, -0.73], [0.76, -0.5], [0.69, -0.32], [0.7, -0.09]],
  tail: [[0.73, 0.055], [0.86, 0.125], [1.03, 0.22], [0.98, 0.08], [0.98, -0.07], [1.02, -0.2], [0.86, -0.125], [0.73, -0.058]],
  brow: [[0, -0.02], [0.05, 0.035], [0.13, 0.13], [0.24, 0.245], [0.38, 0.3], [0.5, 0.262], [0.36, 0.2], [0.22, 0.09], [0.1, -0.02]],
};
const Angel: React.FC<{ fish: Swimmer; t: number; i: number }> = ({ fish, t, i }) => {
  const spine = spineAt(fish, t, 5);
  const at = bend(spine, fish.len);
  const { at: mid, yaw } = spine[3];
  const [k, turned, away] = [project(...mid)[2], Math.abs(Math.sin(yaw)), Math.sin(yaw) > 0.45];
  const c = (color: string) => deep(color, mid[2]);
  const side = Math.cos(yaw) >= 0 ? -1 : 1;
  const full = shape(at, ANGEL_ART.body) + (turned > 0.5 ? rounds(at, [[0.16, 0, 0.15, 0.04], [0.36, 0, 0.3, 0.06], [0.56, 0, 0.2, 0.035]], fish.len, turned, k) : "");
  const fin = { fill: c(i ? "#F2E6C4" : "#D7DED6"), fillOpacity: 0.86, stroke: INK, strokeWidth: 0.8 * k, strokeLinejoin: "round" as const };
  const rays = (list: number[][][]) => list.map(([a, b]) => `M${pt(at(a[0], a[1]))}L${pt(at(b[0], b[1]))}`).join("");
  const bar = (s: number, top: number, low: number, w: number, drift: number) => shape(at, [[s - w, top], [s + w, top], [s + w + drift, 0], [s + w, low], [s - w, low], [s - w + drift, 0]]);
  const flap = Math.sin((TAU * t * 28) / LOOP + i);
  // the threads hang behind: their tips are where the body was eight frames ago
  const old = [0, 3, 5, 8].map((late) => bend(spineAt(fish, t - late, 5), fish.len));
  const thread = (n: number) => smooth([[0.2 + n * 0.03, -0.255], [0.24 + n * 0.04, -0.42], [0.36 + n * 0.05, -0.58], [0.56 + n * 0.04, -0.7]].map(([s, h], j) => old[j](s, h, n * 0.03)), false);
  return (
    <g>
      {[1, 0].map((n) => <g key={n} fill="none" strokeLinecap="round"><path d={thread(n)} stroke={INK} strokeWidth={f(1.5 * k)} /><path d={thread(n)} stroke={c("#F4F1E2")} strokeWidth={f(0.7 * k)} /></g>)}
      <path d={shape(at, ANGEL_ART.tail)} {...fin} /><path d={shape(at, ANGEL_ART.top)} {...fin} /><path d={shape(at, ANGEL_ART.low)} {...fin} />
      <path d={rays([[[0.42, 0.29], [0.62, 0.58]], [[0.5, 0.26], [0.67, 0.53]], [[0.58, 0.19], [0.68, 0.42]], [[0.46, -0.28], [0.66, -0.58]], [[0.54, -0.23], [0.71, -0.52]], [[0.6, -0.17], [0.7, -0.4]], [[0.77, 0.03], [0.98, 0.13]], [[0.77, 0], [0.96, 0]], [[0.77, -0.03], [0.98, -0.12]]])} stroke={c(i ? "#C9A15A" : "#8D9C98")} strokeWidth={f(0.45 * k)} fill="none" strokeLinecap="round" />
      <path d={full} fill={INK} {...line} strokeWidth={f(1.9 * k)} /><path d={full} fill={c(i ? "#F3EEDB" : "#E3E8E1")} />
      {(!away || turned < 0.93) && (
        <g>
          {i ? <path d={shape(at, ANGEL_ART.brow)} fill={c("#F0912D")} /> : <path d={shape(at, [[0.12, 0.1], [0.24, 0.225], [0.38, 0.285], [0.52, 0.235], [0.38, 0.2], [0.24, 0.14]])} fill={c("#D9B24A")} opacity="0.75" />}
          <path d={`M${pt(at(0.1, -0.09))}Q${pt(at(0.3, -0.33))} ${pt(at(0.6, -0.16))}`} fill="none" stroke={c("#A9BDB8")} strokeWidth={f(1.6 * k)} strokeLinecap="round" opacity="0.7" />
          {!i && <g fill={deep("#23262B", mid[2], 0.2)}><path d={bar(0.115, 0.095, -0.115, 0.016, -0.012)} /><path d={bar(0.31, 0.27, -0.28, 0.024, 0.02)} /><path d={shape(at, [[0.56, 0.42], [0.61, 0.5], [0.6, 0.2], [0.575, 0], [0.61, -0.22], [0.63, -0.52], [0.57, -0.42], [0.54, -0.2], [0.525, 0], [0.54, 0.2]])} /><path d={bar(0.745, 0.052, -0.055, 0.014, 0.004)} /></g>}
          <path d={`M${pt(at(0.215, 0.07))}Q${pt(at(0.26, -0.02))} ${pt(at(0.2, -0.1))}`} fill="none" stroke={INK} strokeWidth={f((0.5 + 0.5 * Math.max(0, Math.sin((TAU * t) / 35 + i))) * k)} strokeLinecap="round" opacity="0.7" />
          <path d={smooth([[0.27, 0.0], [0.38, 0.05 + 0.03 * flap], [0.43, -0.03 + 0.04 * flap], [0.36, -0.07]].map(([s, h], j) => at(s, h, side * (0.05 + (j % 3 ? 0.05 + 0.02 * flap : 0)))))} {...fin} strokeWidth={f(0.6 * k)} />
        </g>
      )}
      {!away && (turned > 0.6 ? [-1, 1] : [side]).map((n) => { const [x, y] = at(0.125, 0.03, n * 0.035); const r = 0.036 * ANGEL * k; const wide = Math.max(0.5, Math.abs(Math.cos(yaw))); return <g key={n}><ellipse cx={f(x)} cy={f(y)} rx={f(r * wide)} ry={f(r)} fill={i ? "#FFE9B8" : "#E9B33A"} stroke={INK} strokeWidth={f(0.6 * k)} /><ellipse cx={f(x)} cy={f(y)} rx={f(r * 0.55 * wide)} ry={f(r * 0.55)} fill={INK} /><circle cx={f(x - r * 0.2)} cy={f(y - r * 0.25)} r={f(r * 0.18)} fill={PAPER} /></g>; })}
      <path d={`M${pt(at(0.012, -0.03))}L${pt(at(0.045, -0.042))}`} {...line} strokeWidth={f(0.6 * k)} />
    </g>
  );
};

const CAT = 27;
const DOTS = range(34).map((i) => [0.1 + 0.72 * rnd(i, 1), rnd(i, 2)]).map(([s, q]) => [s, 0.015 + q * (0.2 - Math.abs(s - 0.32) * 0.26)]);
const Catfish: React.FC<{ t: number }> = ({ t }) => {
  const now = catfishAt(t);
  const y = floorAt(now.z) - 0.2;
  const N = 8;
  const wag = Math.sin((TAU * t) / 3.4) * now.swing;
  const spine: Spine = range(N + 1).map((i) => { const s = i / N; const side = 0.16 * s * s * CAT * wag; return { at: [now.x - Math.cos(now.yaw) * (s - 0.35) * CAT - Math.sin(now.yaw) * side, y, now.z - Math.sin(now.yaw) * (s - 0.35) * CAT + Math.cos(now.yaw) * side] as P3, yaw: now.yaw, tilt: 0 }; });
  const at = bend(spine, CAT);
  const [k, turned, away] = [project(now.x, y, now.z)[2], Math.abs(Math.sin(now.yaw)), Math.sin(now.yaw) > 0.45];
  const side = Math.cos(now.yaw) >= 0 ? -1 : 1;
  const chew = now.eats * 0.012 * Math.sin((TAU * t) / 10);
  const up = 0.06 * (0.5 + 0.5 * Math.sin((TAU * t) / 210)) + 0.12 * now.swing; // the back fin stands up when it is excited
  const full = shape(at, [[0 + chew, 0.025], [0.04 + chew, 0.095], [0.12, 0.165], [0.24, 0.215], [0.4, 0.205], [0.6, 0.145], [0.8, 0.088], [0.88, 0.075], [0.88, 0.005], [0.6, -0.008], [0.3, -0.012], [0.05 + chew, -0.004]]) + (turned > 0.4 ? rounds(at, [[0.2, 0.095, 0.105, 0.12], [0.5, 0.08, 0.085, 0.09]], CAT, turned, k) : "");
  const fin = { fill: "#7D7350", stroke: INK, strokeWidth: f(0.9 * k), strokeLinejoin: "round" as const };
  return (
    <g>
      <path d={shape(at, [[0.86, 0.07], [0.95, 0.15], [1.05, 0.215], [1.02, 0.08], [1.05, -0.02], [0.95, 0], [0.86, 0.01]])} {...fin} />
      <path d={shape(at, [[0.27, 0.2], [0.33, 0.33 + up], [0.42, 0.4 + up], [0.54, 0.33 + up], [0.6, 0.23], [0.57, 0.15]])} {...fin} /><path d={range(4).map((n) => `M${pt(at(0.32 + n * 0.06, 0.2 - n * 0.01))}L${pt(at(0.37 + n * 0.055, 0.35 - n * 0.02 + up))}`).join("")} stroke="#D8CFA0" strokeWidth={f(0.6 * k)} strokeDasharray="1 0.8" />
      <path d={full} fill={INK} {...line} strokeWidth={f(1.8 * k)} /><path d={full} fill="#5C5337" />
      <path d={`M${pt(at(0.08, 0.02))}Q${pt(at(0.4, 0.045))} ${pt(at(0.86, 0.02))}`} fill="none" stroke="#8C8157" strokeWidth={f(1.5 * k)} strokeLinecap="round" />
      {DOTS.map(([s, h], n) => { const [x, dy] = at(s, h, side * 0.05); return <circle key={n} cx={f(x)} cy={f(dy)} r={f((0.34 + 0.2 * rnd(n, 3)) * k)} fill="#E6DDAE" />; })}
      <path d={shape(at, [[0.2, 0.05], [0.3, 0.055], [0.43, 0.01], [0.46, -0.035], [0.34, -0.03], [0.22, 0.005]])} {...fin} fill="#8C8157" />
      {!away && range(4).map((n) => <path key={n} d={`M${pt(at(0.02 + n * 0.022 + chew, 0.05 + n * 0.026))}q${f(-side * -1.2 * k)} ${f(-0.7 * k)} ${f(side * (1.6 + n * 0.3) * k * Math.sign(Math.cos(now.yaw)) * Math.sign(Math.cos(now.yaw)))} ${f(-1.4 * k)}`} fill="none" {...line} strokeWidth={f(0.55 * k)} />)}
      {!away && (() => { const [x, dy] = at(0.17, 0.145, side * 0.06); return <g><circle cx={f(x)} cy={f(dy)} r={f(1.15 * k)} fill="#D9A441" stroke={INK} strokeWidth={f(0.5 * k)} /><circle cx={f(x)} cy={f(dy)} r={f(0.6 * k)} fill={INK} /></g>; })()}
    </g>
  );
};

// ------------------------------------------------------------------ plants, root, stones
const LEAVES = [
  ...range(11).map((i) => ({ x: 9 + i * 3.6 + rnd(i, 1) * 3, z: 76 + rnd(i, 2) * 11, long: 62 + rnd(i, 3) * 44, lean: -6 + rnd(i, 4) * 9 })),
  ...range(5).map((i) => ({ x: 66 + i * 5 + rnd(i, 11) * 3, z: 84 + rnd(i, 12) * 4, long: 46 + rnd(i, 13) * 26, lean: -4 + rnd(i, 14) * 6 })),
  ...range(13).map((i) => ({ x: 124 + i * 3.4 + rnd(i, 21) * 3, z: 74 + rnd(i, 22) * 13, long: 64 + rnd(i, 23) * 50, lean: -5 + rnd(i, 24) * 8 })),
].map((leaf, i) => ({ ...leaf, i })).sort((a, b) => b.z - a.z);
const Leaf: React.FC<{ leaf: (typeof LEAVES)[number]; t: number }> = ({ leaf, t }) => {
  const p = leafAt(leaf.x, leaf.z, leaf.long, leaf.lean, t, leaf.i).map((q) => project(...q));
  const wide = (q: number) => 0.2 + 1.55 * Math.min(1, (1 - q) * 3.2) * (0.75 + 0.25 * Math.sin(q * 3));
  return <g><path d={limb(p, wide)} fill={deep(leaf.i % 3 ? "#4E9A3B" : "#3B8234", leaf.z)} {...far(leaf.z)} strokeWidth="0.8" /><path d={smooth(p, false)} fill="none" stroke={deep(leaf.i % 3 ? "#8CCB5E" : "#6DB04E", leaf.z)} strokeWidth="0.55" strokeLinecap="round" /></g>;
};
/** Red stem plant: pairs of leaves at every knot, the top sways last. */
const Stem: React.FC<{ x: number; z: number; tall: number; t: number; i: number }> = ({ x, z, tall, t, i }) => {
  const n = Math.round(tall / 4.2);
  const knots = range(n + 1).map((j) => { const up = (j / n) * tall; const a = 0.05 + 0.045 * Math.sin((TAU * t) / 140 - up / 40 + i * 1.7); return project(x - up * a - (up * up) / 900, floorAt(z) - up, z); });
  const blades = (away: boolean) => knots.map(([px, py], j) => { if (!j) return ""; const q = j / n; const l = (away ? 4 : 7) * (0.65 + 0.5 * Math.sin(Math.min(1, (1 - q) * 1.6 + 0.12) * 1.57)); const rise = 0.35 + q * 0.75 + (j % 2) * 0.15; return [-1, 1].map((s) => { const [ex, ey] = [px + s * l * Math.cos(rise), py - l * Math.sin(rise)]; const [nx, ny] = [Math.sin(rise) * 1.7, Math.cos(rise) * 1.7 * s]; return `M${f(px)} ${f(py)}Q${f((px + ex) / 2 - nx)} ${f((py + ey) / 2 - Math.abs(ny))} ${f(ex)} ${f(ey)}Q${f((px + ex) / 2 + nx)} ${f((py + ey) / 2 + Math.abs(ny))} ${f(px)} ${f(py)}Z`; }).join(""); });
  const [back, front] = [blades(true), blades(false)];
  return <g><path d={back.join("")} fill="#9C3A34" {...far(z)} strokeWidth="0.5" /><path d={smooth(knots, false)} fill="none" stroke={INK} strokeWidth="1.7" /><path d={smooth(knots, false)} fill="none" stroke="#B9683F" strokeWidth="0.8" /><path d={front.slice(0, Math.ceil(n * 0.35)).join("")} fill="#A3A443" {...far(z)} strokeWidth="0.55" /><path d={front.slice(Math.ceil(n * 0.35), Math.ceil(n * 0.75)).join("")} fill="#DB6038" {...far(z)} strokeWidth="0.55" /><path d={front.slice(Math.ceil(n * 0.75)).join("")} fill="#F5835F" {...far(z)} strokeWidth="0.55" /></g>;
};
/** Broad leaves on stalks; they carry the pearls of oxygen. */
const SWORD = [[-15, 30], [-9, 41], [-2, 47], [6, 43], [12, 33], [-19, 18], [15, 19]];
const swordLeaf = (j: number, t: number) => { const [dx, up] = SWORD[j]; const [bx, by, k] = floor(152, 64); const sway = 0.9 * Math.sin((TAU * t) / 140 - up / 40 + j); const tip = [bx + (dx - 3 + sway * (up / 30)) * k, by - up * k]; const mid = [bx + dx * 0.32 * k, by - up * 0.56 * k]; return range(9).map((n) => { const q = n / 8; return [(1 - q) ** 2 * bx + 2 * q * (1 - q) * mid[0] + q * q * tip[0], (1 - q) ** 2 * by + 2 * q * (1 - q) * mid[1] + q * q * tip[1]]; }); };
const PEARLS = [[0, 0.7, 40], [1, 0.62, 150], [1, 0.86, 300], [2, 0.75, 95], [2, 0.92, 260], [3, 0.68, 205], [3, 0.88, 350], [4, 0.8, 10], [5, 0.75, 330], [6, 0.8, 120]];
const Sword: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[5, 6, 0, 4, 1, 3, 2].map((j) => { const p = swordLeaf(j, t); return <g key={j}><path d={limb(p, (q) => 0.45 + 3.1 * Math.max(0, Math.sin(clamp01((q - 0.32) / 0.68) * Math.PI)) ** 0.8)} fill={j % 2 ? "#5FAE46" : "#4A9440"} {...line} strokeWidth="0.9" /><path d={smooth(p, false)} fill="none" stroke="#A5DB72" strokeWidth="0.6" strokeLinecap="round" /></g>; })}
    {PEARLS.map(([j, q, off], n) => {
      const age = wrap(t - off);
      const p = swordLeaf(j, age < 80 ? off : t);
      const spot = p[Math.round(q * 8)];
      const y = spot[1] - 1.2 - 1.1 * age * 0.86; // a bubble of one millimetre rises straight, 11 cm a second
      return <g key={n} fill="#EAFBFF" stroke={INK} strokeWidth="0.3">{y > 9 && <circle cx={f(spot[0])} cy={f(y)} r="0.62" />}{age > 60 && <circle cx={f(swordLeaf(j, t)[Math.round(q * 8)][0])} cy={f(swordLeaf(j, t)[Math.round(q * 8)][1] - 0.8)} r={f(0.62 * Math.sqrt((age - 60) / (LOOP - 60)))} />}</g>;
    })}
  </g>
);
const Root = (() => {
  const limbs: [number[][], number, number][] = [
    [[[84, 63], [92, 57], [98, 49], [106, 44]], 2.6, 0.9], [[[95, 54], [94, 47], [97, 41]], 1.5, 0.6], [[[70, 68], [64, 60], [55, 55], [50, 47]], 2.4, 0.8], [[[60, 57], [60, 50], [64, 45]], 1.3, 0.5],
    [[[112, 84], [106, 74], [96, 66], [84, 63.5], [72, 67], [62, 76], [52, 84.5]], 4.6, 5.2], [[[78, 65], [80, 74], [77, 84]], 2.6, 3.6],
  ];
  return (
    <g>
      <ellipse cx="82" cy="85" rx="38" ry="3" fill={INK} opacity="0.2" />
      {limbs.map(([p, a, b], i) => { const d = limb(p, (q) => a + (b - a) * q + 0.5 * Math.sin(q * 9 + i)); return <g key={i}><path d={d} fill="#6B4630" {...line} strokeWidth="1.5" /><path d={smooth(p.map(([x, y]) => [x - 0.5, y - a * 0.42]), false)} fill="none" stroke="#9A6B47" strokeWidth={f(a * 0.3)} strokeLinecap="round" /><path d={smooth(p.map(([x, y]) => [x + 0.4, y + a * 0.4]), false)} fill="none" stroke="#472C1D" strokeWidth={f(a * 0.24)} strokeLinecap="round" strokeDasharray="7 3 12 2" /></g>; })}
      <circle cx="100" cy="70.5" r="1.7" fill="#472C1D" /><circle cx="68" cy="71.5" r="1.4" fill="#472C1D" />
      {/* small broad-leaved plants and moss that grow on the wood */}
      {[[74, 65, -24, 6], [74, 65, -62, 6.6], [74, 65, 14, 5.4], [75, 65, 48, 6], [88, 61, -38, 5.4], [88, 61, 6, 6], [88, 61, 42, 5]].map(([x, y, a, l], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path d={`M0 0 V${-l * 0.4} C${-l * 0.55} ${-l * 0.7} ${-l * 0.4} ${-l * 1.2} 0 ${-l * 1.5} C${l * 0.4} ${-l * 1.2} ${l * 0.55} ${-l * 0.7} 0 ${-l * 0.4}`} fill={i % 2 ? "#2F6B2E" : "#3F8638"} {...line} strokeWidth="0.9" /><path d={`M0 ${-l * 0.45} V${-l * 1.3}`} stroke="#8CCB5E" strokeWidth="0.45" /></g>)}
      <path d={range(26).map((i) => { const q = i / 25; const [x, y] = [53 + q * 17, 84 - q * 17 + 3 * Math.sin(q * 3)]; return `M${f(x)} ${f(y)}q${f(-1.5 + 3 * rnd(i, 3))} -2 ${f(-3 + 5 * rnd(i, 4))} ${f(-2.6 - 2 * rnd(i, 5))}`; }).join("")} fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" /><path d={range(26).map((i) => { const q = i / 25; const [x, y] = [53 + q * 17, 84 - q * 17 + 3 * Math.sin(q * 3)]; return `M${f(x)} ${f(y)}q${f(-1.5 + 3 * rnd(i, 3))} -2 ${f(-3 + 5 * rnd(i, 4))} ${f(-2.6 - 2 * rnd(i, 5))}`; }).join("")} fill="none" stroke="#5F9F3C" strokeWidth="0.9" strokeLinecap="round" />
    </g>
  );
})();
const Stones = (
  <g>
    {[[131, 60, 8.5, 6.6, "#A9AFA6"], [161, 48, 9.5, 8, "#8C948F"], [143, 34, 11, 7.4, "#BDB49B"]].map(([x, z, rx, ry, fill], i) => { const [px, py, k] = floor(x as number, z as number); const [a, b] = [(rx as number) * k, (ry as number) * k]; return <g key={i} transform={`translate(${f(px)} ${f(py)})`}><ellipse cx="2" cy="0.4" rx={f(a * 1.15)} ry="1.7" fill={INK} opacity="0.22" /><path d={smooth([[-a, 0.6], [-a * 0.94, -b * 0.6], [-a * 0.5, -b * 1.05], [a * 0.15, -b * 1.16], [a * 0.75, -b * 0.8], [a, -b * 0.1], [a * 0.8, 1.2], [0, 1.6]])} fill={fill as string} {...line} strokeWidth="1.5" /><path d={smooth([[-a * 0.75, -b * 0.55], [-a * 0.35, -b * 0.92], [a * 0.2, -b * 1], [a * 0.05, -b * 0.75], [-a * 0.4, -b * 0.6]])} fill={PAPER} opacity="0.4" /><path d={`M${f(-a * 0.2)} ${f(-b * 0.2)}q${f(a * 0.4)} ${f(-b * 0.2)} ${f(a * 0.8)} ${f(b * 0.05)}M${f(a * 0.3)} ${f(-b * 0.55)}l1.4 0.5M${f(-a * 0.55)} ${f(-b * 0.1)}l1.2 0.3`} fill="none" stroke={INK} strokeWidth="0.7" strokeLinecap="round" opacity="0.45" /></g>; })}
  </g>
);
/** Low carpet of grass in front. */
const Carpet: React.FC<{ t: number; from: number; to: number; z: number; seed: number }> = ({ t, from, to, z, seed }) => {
  const n = Math.round((to - from) / 1.15);
  const blades = range(n).map((i) => { const [x, y, k] = floor(from + ((to - from) * (i + rnd(i, seed))) / n, z + rnd(i, seed + 1) * 8); const h = (4.5 + 4.5 * rnd(i, seed + 2)) * k; const bow = -1.6 + (rnd(i, seed + 3) - 0.5) * 5 + 0.5 * Math.sin((TAU * t) / 140 + x / 14); return `M${f(x - 0.55)} ${f(y + 0.4)}Q${f(x - 0.4 + bow * 0.3)} ${f(y - h * 0.6)} ${f(x + bow)} ${f(y - h)}Q${f(x + 0.5 + bow * 0.3)} ${f(y - h * 0.5)} ${f(x + 0.6)} ${f(y + 0.4)}Z`; });
  return <g><path d={blades.join("")} fill="#3B8234" {...line} strokeWidth="0.9" /><path d={blades.filter((_, i) => i % 2).join("")} fill="#7CC24F" /></g>;
};

// ------------------------------------------------------------------ the tank itself
const back = [project(0, WATER, DEEP), project(WIDE, WATER, DEEP), project(WIDE, floorAt(DEEP), DEEP), project(0, floorAt(DEEP), DEEP)];
const BACK_ROCK = `${smooth([[14, 80], ...range(15).map((i) => [16 + i * 10.6, 44 + 9 * Math.sin(i * 1.1) + 11 * rnd(i, 76)]), [168, 80]], false)}Z`;
const sandEdge = (z: number) => range(31).map((i) => { const [x, y] = floor(i * 6, z); return [x, y - (z > 40 ? 1.1 * Math.sin(i * 0.55) + 0.7 * Math.sin(i * 1.3 + 1) : 0)]; });
const SAND = `M${sandEdge(DEEP).map(pt).join("L")}L${WIDE} ${HIGH - 12}V${HIGH}H0V${HIGH - 12}Z`;
const FLOOR = `M${sandEdge(DEEP).map(pt).join("L")}L${WIDE} ${HIGH - 12}H0Z`;
const PEBBLES = range(120).map((i) => ({ x: 3 + 174 * rnd(i, 31), z: 86 * rnd(i, 32) ** 1.3, r: 0.6 + 1.1 * rnd(i, 33), fill: ["#B79A66", "#EADDB8", "#9C8157", "#C9C2B0", "#8C8F8C"][i % 5] })).sort((a, b) => b.z - a.z);
const Ground = (
  <g>
    <Own.path d={SAND} fill="url(#aquarium-sand)" {...line} strokeWidth="1.1" />
    {PEBBLES.map(({ x, z, r, fill }, i) => { const [px, py, k] = floor(x, z); return <ellipse key={i} cx={f(px)} cy={f(py)} rx={f(r * k)} ry={f(r * k * 0.5)} fill={fill} stroke={INK} strokeWidth="0.25" strokeOpacity="0.6" />; })}
  </g>
);
/** What the front glass shows of the ground: gravel over dark soil. */
const Section = (
  <g>
    <path d={`M0 ${HIGH - 12}Q22 ${HIGH - 13} 45 ${HIGH - 12}T90 ${HIGH - 12}T135 ${HIGH - 12}T180 ${HIGH - 12}V${HIGH}H0Z`} fill="#CDB37C" /><path d={`M0 ${HIGH - 4.4}Q30 ${HIGH - 6} 60 ${HIGH - 4.2}T120 ${HIGH - 4.6}T180 ${HIGH - 4.4}V${HIGH}H0Z`} fill="#6E4F35" />
    {range(150).map((i) => { const [x, y] = [1 + 178 * rnd(i, 41), HIGH - 11 + 9.6 * rnd(i, 42)]; const r = 0.6 + 0.95 * rnd(i, 43); return <ellipse key={i} cx={f(x)} cy={f(y)} rx={f(r)} ry={f(r * 0.72)} fill={(y > HIGH - 4.8 ? ["#8B6B4A", "#523A27", "#A08A6C"] : ["#EADDB8", "#A98C5C", "#D8C79C", "#8F938F", "#BFA878"])[i % (y > HIGH - 4.8 ? 3 : 5)]} stroke={INK} strokeWidth="0.3" strokeOpacity="0.55" transform={`rotate(${f3(rnd(i, 44) * 60 - 30)} ${f3(x)} ${f3(y)})`} />; })}
    <path d={`M0 ${HIGH - 12}Q22 ${HIGH - 13} 45 ${HIGH - 12}T90 ${HIGH - 12}T135 ${HIGH - 12}T180 ${HIGH - 12}`} fill="none" stroke="#F2E4BC" strokeWidth="0.8" />
  </g>
);
/** The light net: small squares of the surface, drawn where their light meets the sand. Where they shrink, it is bright. */
const lightNet = (t: number) => {
  const step = 2.5;
  const [cols, rows] = [Math.ceil(WIDE / step) + 1, Math.ceil(DEEP / step) + 1];
  const grid = range(rows).map((j) => range(cols).map((i) => { const p = lightAt(i * step, j * step, t); const [x, y] = project(p.x, floorAt(p.z), p.z); return { q: `${x.toFixed(2)} ${y.toFixed(2)}`, gain: p.gain }; }));
  const levels = ["", ""];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const four = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
    const gain = four.reduce((sum, p) => sum + p.gain, 0) / 4;
    if (gain > 1.45) { const d = `M${four.map((p) => p.q).join("L")}Z`; levels[0] += d; if (gain > 2.3) levels[1] += d; }
  }
  return levels;
};
const surface = (x: number, t: number) => WATER + 0.34 * Math.sin(x / 7 + (TAU * t) / 84) + 0.24 * Math.sin(x / 4.1 - (TAU * t) / 60);

const FLAKE = "M-1.1 -0.3 L-0.4 -0.95 L0.7 -0.7 L1.15 0.1 L0.3 0.9 L-0.8 0.6 Z";
const FLAKES = ["#E0463A", "#F0A52E", "#5FAE46", "#F4D36B"];
const FEEDER = 117.4; // where the slot is seen
/** The drum on the lid: a clockwork turns a wheel with eight pins; each pin lifts the pawl, a weight turns the drum by one pocket. */
const Feeder: React.FC<{ t: number }> = ({ t }) => {
  const q = t - CLICK;
  const turn = 45 * minJerk((q + 10) / 22);
  const pins = ((t - CLICK) / LOOP) * 45;
  const lift = minJerk((q + 34) / 24) - minJerk((q + 4) / 20);
  const crumbs = (n: number, w: number, h: number, seed: number) => range(n).map((i) => <path key={i} d={FLAKE} transform={`translate(${f((rnd(i, seed) - 0.5) * w)} ${f(-rnd(i, seed + 1) * h)}) rotate(${f3(rnd(i, seed + 2) * 360)}) scale(1.25)`} fill={FLAKES[i % 4]} stroke={INK} strokeWidth="0.25" />);
  return (
    <g transform={`translate(${FEEDER} -14)`}>
      <path d="M-15 0 V-3 H24 V0 Z" fill="#59657A" {...line} strokeWidth="1.4" /><path d="M-12.4 -3 V-20 Q-12.4 -24 -9 -24 H19 Q22 -24 22 -21 V-3 Z" fill="#F2C230" {...line} strokeWidth="1.8" /><path d="M-9.6 -21.6 H18" stroke="#FFE08A" strokeWidth="1.2" strokeLinecap="round" />
      {/* funnel full of flakes */}
      <path d="M-9 -38 H9 L4.6 -24.4 V-22 H-4.6 V-24.4 Z" fill="#E8F6F8" fillOpacity="0.9" {...line} strokeWidth="1.5" /><Own.clipPath id="aquarium-hopper"><path d="M-8.2 -34 Q0 -36.4 8.2 -34.4 L4 -24.2 V-22 H-4 V-24.2 Z" /></Own.clipPath><Own.g clipPath="url(#aquarium-hopper)"><path d="M-9 -38 H9 V-22 H-9 Z" fill="#D88A3A" /><g transform="translate(0 -22)">{crumbs(44, 17, 14, 51)}</g></Own.g><path d="M-11 -40.6 H11 V-37.6 H-11 Z" fill="#E5484D" {...line} strokeWidth="1.4" /><path d="M-5.6 -36 L-3 -27" stroke={PAPER} strokeWidth="1" strokeLinecap="round" opacity="0.9" />
      {/* drum: the pocket below is empty after the turn, the one above fills up */}
      <circle cy="-12.6" r="9.6" fill={INK} /><g transform={`translate(0 -12.6) rotate(${f3(turn)})`}>
        <circle r="8.6" fill="#DCE6EC" />
        {range(8).map((n) => { const filled = n === 0 ? minJerk((t - CLICK - 2) / 14) : n === 4 ? 1 : n === 3 || n > 4 ? 0 : 1; return <g key={n} transform={`rotate(${n * 45 - 45})`}><path d="M-2.4 -3.2 L-3.2 -8.4 A9 9 0 0 1 3.2 -8.4 L2.4 -3.2 Z" fill="#8FA9B8" stroke={INK} strokeWidth="0.6" />{filled > 0.03 && <g transform={`translate(0 -3.8) scale(${f4(filled)})`}>{crumbs(6, 3.4, 3.6, 60 + n)}</g>}</g>; })}
        <circle r="2.6" fill="#E5484D" stroke={INK} strokeWidth="0.8" />
      </g><circle cx="-2.4" cy="-15.4" r="1.4" fill={PAPER} opacity="0.7" />
      {/* clockwork: pin wheel, pawl */}
      <g transform="translate(15.4 -9.6)"><circle r="5" fill="#C6CBD1" {...line} strokeWidth="1" /><g transform={`rotate(${f3(pins)})`}>{range(8).map((n) => <circle key={n} cy="-3.7" r="0.72" fill={INK} transform={`rotate(${n * 45})`} />)}<path d="M-1.8 0 H1.8 M0 -1.8 V1.8" stroke="#8E96A3" strokeWidth="0.8" /></g><circle r="0.8" fill={INK} /></g>
      <g transform={`rotate(${f3(-14 * lift)} 18.6 -18.2)`}><path d="M18.6 -18.2 L8.4 -15.2 L7.6 -13.2" fill="none" {...line} strokeWidth="2.2" /><path d="M18.6 -18.2 L8.4 -15.2" fill="none" stroke="#C6CBD1" strokeWidth="0.9" /></g><circle cx="18.6" cy="-18.2" r="1.2" fill="#59657A" stroke={INK} strokeWidth="0.7" />
    </g>
  );
};
const fall = (t: number, land: number) => clamp01((t - land + 11) / 11);

const Water: React.FC<{ t: number }> = ({ t }) => {
  const { tetras, angels, flakes } = fishAt();
  const [net, bright] = lightNet(t);
  const n = Math.floor(t);
  const cat = catfishAt(t);
  const tablet = tabletAt(t);
  const items: { z: number; node: React.ReactNode }[] = [
    ...LEAVES.map((leaf) => ({ z: leaf.z, node: <Leaf key={`l${leaf.i}`} leaf={leaf} t={t} /> })),
    { z: 64, node: <Sword key="sword" t={t} /> }, { z: 50, node: <React.Fragment key="root">{Root}</React.Fragment> }, { z: 47, node: <React.Fragment key="stones">{Stones}</React.Fragment> },
    ...[[38, 66, 46, 0], [46, 70, 57, 1], [30, 64, 36, 2], [51, 62, 33, 3]].map(([x, z, tall, i]) => ({ z, node: <Stem key={`s${i}`} x={x} z={z} tall={tall} t={t} i={i} /> })),
    ...tetras.map((fish, i) => ({ z: fish.at[n][2], node: <Tetra key={`t${i}`} fish={fish} t={t} i={i} /> })), ...angels.map((fish, i) => ({ z: i ? 54 : 46, node: <Angel key={`a${i}`} fish={fish} t={t} i={i} /> })),
    { z: cat.z, node: <Catfish key="cat" t={t} /> },
    ...bubblesAt(t).filter((b) => b.burst < 0).map((b) => ({ z: b.z, node: (() => { const [x, y, k] = project(b.x, b.y, b.z); const r = b.r * k * 1.7; return <g key={`b${b.key}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f3(b.tilt)})`}><ellipse rx={f(r * 1.14)} ry={f(r / 1.14)} fill="#D8F5F7" fillOpacity="0.75" stroke={INK} strokeWidth="0.35" /><circle cx={f(-r * 0.35)} cy={f(-r * 0.3)} r={f(r * 0.28)} fill={PAPER} /></g>; })() })),
    ...flakes.filter((k) => t > k.land - 11 && t < k.eaten).map((k, i) => {
      const p = clamp01((t - k.land) / (k.eaten - k.land));
      const go = 1 - (1 - p) ** 1.6;
      const down = t > k.land + 40;
      const sway = down ? Math.sin((t - k.land - 40) / 6.5) * Math.min(1, (t - k.land - 40) / 12) * clamp01((k.eaten - t) / 8) : 0;
      const at: P3 = [k.from[0] + (k.to[0] - k.from[0]) * go + sway * 1.6, t < k.land ? -14 + (k.from[1] + 14) * fall(t, k.land) ** 1.6 : flakeDepth(k.land, k.sink, t) - 0.35 * Math.abs(sway), k.from[2] + (k.to[2] - k.from[2]) * go];
      const [x, y, s] = project(...at);
      return { z: at[2] - 0.5, node: <g key={`f${k.land}-${k.eaten}`} transform={`translate(${f(t < k.land ? FEEDER + (x - FEEDER) * fall(t, k.land) : x)} ${f(y)}) rotate(${f3(t < k.land ? k.turn + t * 25 : sway * 28)}) scale(${f4(s * 1.35)} ${f4(s * 1.35 * (t < k.land ? 1 : down ? 0.55 + 0.3 * Math.abs(sway) : 0.5))}) rotate(${f3(t < k.land ? 0 : k.turn)})`}><path d={FLAKE} fill={FLAKES[i % 4]} stroke={INK} strokeWidth="0.35" strokeLinejoin="round" /></g> };
    }),
  ];
  if (t > TABLET.from + 3 && tablet.left > 0.02) items.push({ z: tablet.z + 0.5, node: (() => { const [x, y, k] = project(tablet.x, tablet.y, tablet.z); return <g key="tablet" transform={`translate(${f(x)} ${f(y)}) rotate(${f3(tablet.tilt)}) scale(${f4(k * (0.35 + 0.65 * tablet.left))} ${f4(k * (0.4 + 0.6 * tablet.left))})`}><path d="M-2.6 -0.9 V0.7 A2.6 1.1 0 0 0 2.6 0.7 V-0.9 Z" fill="#3F7A34" {...line} strokeWidth="0.7" /><ellipse cy="-0.9" rx="2.6" ry="1.1" fill="#7DB557" {...line} strokeWidth="0.7" /></g>; })() });
  items.sort((a, b) => b.z - a.z);
  const ring = (key: string, x: number, z: number, q: number, len: number, wide: number) => { const p = q / len; if (p <= 0 || p >= 1) return null; const [px, py, k] = project(x, WATER, z); return <ellipse key={key} cx={f(px)} cy={f(py)} rx={f(wide * p * k)} ry={f(wide * p * k * 0.12)} fill="none" stroke={PAPER} strokeWidth="0.7" opacity={f((1 - p) * 0.9)} />; };
  const near = tetras.map((fish, i) => ({ fish, i })).filter(({ fish }) => fish.at[n][1] < 18);
  return (
    <g>
      {/* back wall, side walls, underside of the surface */}
      <rect x="0" y="0" width={WIDE} height={HIGH} fill="#5DAAAB" /><Own.path d={`M${back.map(pt).join("L")}Z`} fill="url(#aquarium-back)" />
      <path d={BACK_ROCK} fill="#1E4D52" opacity="0.5" /><path d={range(7).map((i) => { const x = 26 + i * 20; const y = 40 + 14 * rnd(i, 71); return `M${x} ${f(y)}q5 -5 11 -3 M${x + 5} ${f(y + 13)}q6 -3 10 1`; }).join("")} fill="none" stroke="#2F7378" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
      <Own.path d={`M0 ${WATER}L${pt(back[0])}L${pt(back[3])}L0 ${HIGH - 12}Z`} fill="url(#aquarium-left)" /><Own.path d={`M${WIDE} ${WATER}L${pt(back[1])}L${pt(back[2])}L${WIDE} ${HIGH - 12}Z`} fill="url(#aquarium-right)" />
      <path d={`M0 ${WATER}H${WIDE}L${pt(back[1])}L${pt(back[0])}Z`} fill="#BFE7E2" />
      <Own.g clipPath="url(#aquarium-under)">
        <g opacity="0.55">{LEAVES.filter((leaf) => leaf.long > 78).map((leaf) => <path key={leaf.i} d={smooth(leafAt(leaf.x, leaf.z, leaf.long, leaf.lean, t, leaf.i).slice(5).map(([x, y, z]) => project(x, 2 * WATER - y, z)), false)} fill="none" stroke="#5E9E5E" strokeWidth="2" />)}{near.map(({ fish, i }) => <Tetra key={i} fish={fish} t={t} i={i} mirror />)}</g>
        <path d={range(26).map((i) => { const z = 6 + (i % 5) * 18 + rnd(i, 81) * 10; const [x, y, k] = project(((i * 37) % 180) + 5 * Math.sin((TAU * t) / 210 + i), WATER, z); const w = (5 + rnd(i, 82) * 9) * k * (0.75 + 0.25 * Math.sin((TAU * t) / 105 + i * 2)); return `M${f(x - w)} ${f(y)}Q${f(x)} ${f(y - 0.5)} ${f(x + w)} ${f(y)}`; }).join("")} fill="none" stroke={PAPER} strokeWidth="0.6" strokeLinecap="round" opacity="0.75" />
      </Own.g>
      {Ground}
      <Own.g clipPath="url(#aquarium-floor)"><path d={FLOOR} fill="#7A5F34" opacity="0.2" /><path d={net} fill="#FFF3C0" opacity="0.46" /><path d={bright} fill="#FFFBE2" opacity="0.62" />{[...tetras, ...angels].map((fish, i) => { const p = fish.at[n]; const [x, y, k] = floor(p[0], p[2]); const low = clamp01((p[1] - 8) / 60); return <ellipse key={i} cx={f(x)} cy={f(y)} rx={f(fish.len * 0.5 * k)} ry={f(fish.len * 0.07 * k)} fill="#5B4A2C" opacity={f(0.05 + 0.17 * low)} />; })}</Own.g>
      {/* air stone and its hose */}
      {(() => { const [x, y] = project(STONE[0], STONE[1], STONE[2]); return <g><path d={`M${f(x + 3)} ${f(y + 2)}C120 82 118 74 121 60 S122 24 124 9`} fill="none" stroke={INK} strokeWidth="1.5" /><path d={`M${f(x + 3)} ${f(y + 2)}C120 82 118 74 121 60 S122 24 124 9`} fill="none" stroke="#BFE3E6" strokeWidth="0.6" /><rect x={f(x - 3.6)} y={f(y)} width="7.2" height="3" rx="1.2" fill="#6F8FB5" {...line} strokeWidth="0.9" /></g>; })()}
      {/* filter: intake with its basket, the outlet blows to the left */}
      <path d="M160.6 12 V62" stroke={INK} strokeWidth="4.6" strokeLinecap="round" /><path d="M160.6 12 V62" stroke="#86B7A6" strokeWidth="2.6" /><path d="M159.8 14 V60" stroke="#C8E6DA" strokeWidth="0.6" /><rect x="157" y="58" width="7.2" height="13" rx="2" fill="#4B6F68" {...line} strokeWidth="1.1" /><path d="M158.6 61 h4 M158.6 63.6 h4 M158.6 66.2 h4 M158.6 68.8 h4" stroke={INK} strokeWidth="0.8" />
      {items.map((item) => item.node)}
      {/* outlet, bits of dust that show the stream */}
      <path d="M180 11 H171 L166.6 13.2" fill="none" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" strokeLinecap="round" /><path d="M180 11 H171 L166.6 13.2" fill="none" stroke="#86B7A6" strokeWidth="2.4" strokeLinejoin="round" />
      <g fill="#F4FBEA">{range(16).map((i) => { const age = wrap(t + i * 26.25, 140); const q = age / 140; const far = 95 * (1 - Math.exp(-q * 2.2)); return <circle key={i} cx={f(163 - far * (0.8 + 0.3 * rnd(i, 91)))} cy={f(13 + q * (10 + 26 * rnd(i, 92)) + 1.5 * Math.sin(age / 12 + i))} r={f(0.28 + 0.2 * rnd(i, 93))} opacity={f(0.7 * Math.sin(q * Math.PI))} />; })}</g>
      {/* sand whirled up by the tail */}
      <Own.g clipPath="url(#aquarium-inside)">{t > DASH && t < DASH + 66 && [0, 1].map((spot) => {
          const q = t - DASH - 1 - spot * 7;
          if (q <= 0) return null;
          const p = clamp01(q / 58);
          const [x0, y0] = floor(spot ? 98 : 70, TABLET.z - 2);
          const [grow, drift] = [1 - Math.exp(-q / 7), (spot ? 5 : -8) * (1 - Math.exp(-q / 12))];
          const puffs = (size: number, lift: number) => range(8).map((i) => { const r = (2.2 + 2.4 * rnd(i + spot * 9, 105)) * (0.35 + 0.65 * grow) * size; const [x, y] = [x0 + (i - 3.5) * 2.5 * (0.5 + 0.5 * grow) + drift * (0.6 + 0.6 * rnd(i, 104)), y0 - lift - (2 + 7.5 * rnd(i + spot * 9, 103)) * grow * (1 - p * p) + p * p * 2]; return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * 0.82)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r * 0.82)} 0 1 0 ${f(-2 * r)} 0Z`; }).join("");
          return <g key={spot} opacity={f(0.85 * (1 - p) ** 1.3)}><path d={puffs(1, 0)} fill="#C4AC78" /><path d={puffs(0.72, 1.2)} fill="#E6D6AA" />{range(12).map((i) => { const [vx, vy] = [(rnd(i, 106) - 0.5) * 1.1 + (spot ? 0.3 : -0.4), 0.5 + 0.6 * rnd(i, 107)]; const y = y0 - vy * q + 0.022 * q * q; return y < y0 + 0.5 && <circle key={i} cx={f(x0 + vx * q)} cy={f(y)} r="0.5" fill="#8A6E43" />; })}</g>;
        })}
        {cat.eats > 0 && range(5).map((i) => { const q = wrap(t + i * 12, 60) / 60; const [x, y] = floor(TABLET.x + 1 + i * 0.6, TABLET.z); return <circle key={i} cx={f(x + q * (4 + i))} cy={f(y - 1.5 - 5 * q + 5 * q * q)} r="0.45" fill="#8FC265" opacity={f(cat.eats * tablet.left * (1 - q))} />; })}</Own.g>
      <Carpet t={t} from={2} to={50} z={6} seed={111} /><Carpet t={t} from={128} to={178} z={4} seed={121} />
      {/* water line from below: a thin bright edge; rings where flakes land, bubbles burst and the drop falls */}
      {flakes.map((k, i) => i % 4 === 1 && ring(`r${i}`, k.from[0], k.from[2], t - k.land, 22, 9))}{flakes.map((k, i) => k.to[1] < 9 && ring(`e${i}`, k.to[0], k.to[2], t - k.eaten, 18, 11))}{bubblesAt(t).map((b) => ring(`o${b.key}`, b.x, b.z, b.burst, 12, 8))}{ring("drop", 58, 3, t - 356, 26, 12)}
      {/* soft shafts of lamp light */}
      <Own.g clipPath="url(#aquarium-inside)">{range(6).map((i) => { const x = 14 + i * 29 + 4 * Math.sin((TAU * t) / 210 + i * 2); return <Own.path key={i} d={`M${f(x)} ${WATER} h${9 + (i % 3) * 5} L${f(x + 26 + (i % 3) * 7)} ${HIGH - 14} H${f(x - 3)} Z`} fill="url(#aquarium-shaft)" opacity={f(0.55 + 0.4 * Math.sin((TAU * t) / 140 + i * 1.9))} />; })}</Own.g>
      <path d={`M0 0H${WIDE}V${f(surface(WIDE, t))}${range(46).map((i) => `L${WIDE - i * 4} ${f(surface(WIDE - i * 4, t))}`).join("")}Z`} fill="#F3F8EC" opacity="0.93" /><path d={`M${range(46).map((i) => `${i * 4} ${f(surface(i * 4, t))}`).join("L")}`} fill="none" stroke="#2F7F86" strokeWidth="1.5" /><path d={`M${range(46).map((i) => `${i * 4} ${f(surface(i * 4, t) + 0.9)}`).join("L")}`} fill="none" stroke={PAPER} strokeWidth="0.8" />
      {t > 230 && t < 357 && (() => { const grow = minJerk((t - 230) / 110); const y = 1.2 + Math.max(0, t - 351) ** 2 * 0.1; return <path d={`M58 ${f(y - 1.4 * grow)}q${f(0.95 * grow)} ${f(1.2 * grow)} 0 ${f(2.4 * grow)}q${f(-0.95 * grow)} ${f(-1.2 * grow)} 0 ${f(-2.4 * grow)}Z`} fill="#8FD3DC" stroke={INK} strokeWidth="0.35" />; })()}
    </g>
  );
};

/** Things on the front glass: thermometer, algae with a snail, the still reflection of a window. */
const Front: React.FC<{ t: number }> = ({ t }) => {
  const crawl = 1.5 * Math.sin((TAU * t) / LOOP);
  const long = 1 + 0.08 * Math.cos((TAU * t) / LOOP);
  return (
    <g>
      <path d="M180 93 V66 Q176 70 174.6 77 Q169 80 167 86 Q160 87 157 93 Z" fill="#6FA83C" opacity="0.5" /><path d="M172 84 q3 -2 5 -6 M165 90 q4 -1 6 -4" fill="none" stroke="#4B8230" strokeWidth="0.8" opacity="0.7" strokeLinecap="round" />
      <g transform={`translate(${f(167 + crawl)} ${f(79 - crawl * 0.7)}) rotate(-34)`}>
        <path d={`M-3.4 1.5 Q0 3 ${f(4.8 * long)} 1.4 Q${f(6 * long)} 0.2 ${f(4.6 * long)} -0.8 Q0 -1.6 -3.4 0.4 Z`} fill="#D9B98C" {...line} strokeWidth="0.9" />{[-1, 1].map((k) => <path key={k} d={`M${f(5 * long)} ${k * 0.5} l2.2 ${f(k * 1.1 + 0.5 * Math.sin((TAU * t) / 60))}`} {...line} strokeWidth="0.55" />)}
        <circle cx="-0.6" cy="-1" r="3.5" fill="#B5651D" {...line} strokeWidth="1" /><path d="M-3 -1 A2.4 2.4 0 1 1 -0.6 1.4 A1.6 1.6 0 1 1 0.6 -1 " fill="none" stroke="#F0C27A" strokeWidth="0.9" strokeLinecap="round" />
      </g>
      <g transform="translate(9.6 24)"><rect x="-3.4" y="-3" width="6.8" height="30" rx="3.4" fill="#F7FBFB" {...line} strokeWidth="1.1" /><rect x="-0.8" y="0" width="1.6" height="21" rx="0.8" fill="#D5DCE4" /><rect x="-0.8" y="9" width="1.6" height="13" fill="#E5484D" /><circle cy="23.4" r="1.9" fill="#E5484D" stroke={INK} strokeWidth="0.5" /><path d="M1.4 3 h1.2 M1.4 6 h1.2 M1.4 9 h1.2 M1.4 12 h1.2 M1.4 15 h1.2 M1.4 18 h1.2" stroke={INK} strokeWidth="0.45" /></g>
      <path d="M22 14 L46 10 V44 L22 50 Z M49 9.6 L66 7 V39 L49 43 Z" fill={PAPER} opacity="0.07" /><path d="M171 9 L176 9 L160 52 L155 52 Z" fill={PAPER} opacity="0.08" />
      <path d={`M0 -1 V${HIGH} M${WIDE} -1 V${HIGH}`} stroke={INK} strokeWidth="3.6" /><path d={`M0.4 0 V${HIGH - 1} M${WIDE - 0.4} 0 V${HIGH - 1}`} stroke="#8FD0BE" strokeWidth="1.3" />
      <path d={`M-2 ${HIGH + 1} H${WIDE + 2}`} stroke={INK} strokeWidth="4" /><path d={`M0 ${HIGH + 0.4} H${WIDE}`} stroke="#4A5262" strokeWidth="1" />
    </g>
  );
};

/** Low cabinet on four feet; the open bay on the left keeps food, a net and a bucket. */
const Cabinet = (
  <g>
    <path d="M6 139V145M174 139V145M62 139V145M118 139V145" {...line} strokeWidth="8" /><path d="M6 139V144.6M174 139V144.6M62 139V144.6M118 139V144.6" stroke="#8A5A30" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M-2 112H182V139H-2Z" fill="#C98C4C" {...line} strokeWidth="2.6" /><path d="M3 116.6H57V135H3Z" fill="#6E4522" {...line} strokeWidth="1.8" /><path d="M3 116.6H57V120H3Z" fill={INK} opacity="0.3" />
    <g transform="translate(13 135)"><path d="M-6 0V-13H6V0Z" fill="#2E8C8A" {...line} strokeWidth="1.5" /><path d="M-7 -15.6H7V-12.4H-7Z" fill="#F2C230" {...line} strokeWidth="1.3" /><path d="M-3.8 -6.2Q-0.8 -9.4 2.8 -6.2L4.8 -8V-4.4L2.8 -6.2Q-0.8 -3 -3.8 -6.2Z" fill="#F6E3C3" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" /></g>
    <g transform="translate(29 135)"><path d="M-7 -11H7L5.4 0H-5.4Z" fill="#E5484D" {...line} strokeWidth="1.5" /><path d="M-6.4 -11C-6 -17.4 6 -17.4 6.4 -11" fill="none" {...line} strokeWidth="1.3" /><path d="M-4.4 -8.6L-3.6 -2.4" stroke="#FFB3A8" strokeWidth="1.2" strokeLinecap="round" /></g>
    {[["#F0A52E", 14], ["#F6E3C3", 12], ["#7DB557", 13]].map(([fill, tall], i) => <g key={i}><rect x={40 + i * 4.8} y={135 - (tall as number)} width="4.8" height={tall} fill={fill as string} {...line} strokeWidth="1.2" /><path d={`M${41.8 + i * 4.8} ${138 - (tall as number)}h1.2`} stroke={INK} strokeWidth="0.8" /></g>)}
    {[62, 120].map((x, i) => <g key={x}><rect x={x} y="116.6" width="55" height="18.4" rx="1.4" fill="#D79B5A" {...line} strokeWidth="1.7" /><path d={`M${x + 4} 121q13 -2.4 26 0t20 0M${x + 4} 125.6q13 2.4 26 0t20 0M${x + 4} 130.4q13 -2.4 26 0t20 0`} fill="none" stroke="#B87A3C" strokeWidth="0.9" strokeLinecap="round" /><circle cx={i ? 126 : 111} cy="125.8" r="2" fill="#59657A" {...line} strokeWidth="1.1" /></g>)}
    <path d="M-5 106.4H185V112.6H-5Z" fill="#E0A968" {...line} strokeWidth="2.4" /><path d="M-3 108.4H183" stroke="#F4CB95" strokeWidth="1.2" strokeLinecap="round" />
  </g>
);
/** Hose of the filter and cable of the lamp: they go down behind the tank and the cabinet. */
const Hoses = (
  <g>
    <path d="M176 -4 C184 -8 186 0 185.6 14 V108 Q185.6 122 174 124" fill="none" stroke={INK} strokeWidth="4.2" /><path d="M176 -4 C184 -8 186 0 185.6 14 V108 Q185.6 122 174 124" fill="none" stroke="#6F9E90" strokeWidth="2.2" />
    <path d="M6 -8 C-6 -8 -5.6 10 -5.4 30 V108 Q-5.4 122 6 124" fill="none" stroke={INK} strokeWidth="1.8" />
  </g>
);
const Cover = (
  <g>
    <path d="M-3 0 V-9 Q-3 -14 2 -14 H178 Q183 -14 183 -9 V0 Z" fill="#2B303B" {...line} strokeWidth="2.4" /><path d="M3 -11.4 H176" stroke="#5A6375" strokeWidth="1.2" strokeLinecap="round" /><path d={range(9).map((i) => `M${20 + i * 6} -6.6 v3`).join(" ")} stroke="#0F131B" strokeWidth="2" strokeLinecap="round" />
    <rect x="6" y="-1.6" width="168" height="2.2" rx="1" fill="#FFF3C4" stroke={INK} strokeWidth="0.5" />
    {/* the chute through the lid */}
    <path d={`M${FEEDER - 5} -14 L${FEEDER - 3.4} 1 H${FEEDER + 3.4} L${FEEDER + 5} -14 Z`} fill="#DDEFF2" {...line} strokeWidth="1.2" />
    {/* a small net lies on the lid */}
    <g transform="translate(66 -14)"><path d="M4 -1.4 H30" {...line} strokeWidth="2.4" /><path d="M5 -1.4 H29" stroke="#E5484D" strokeWidth="1" /><path d="M-13 -1.2 Q-13 -7 -4 -7.4 Q3 -7 4 -1.2 Z" fill="#DCEBD8" {...line} strokeWidth="1.2" /><path d="M-10 -1.6 L-6 -6.6 M-6 -1.6 L-1.4 -6.8 M-2 -1.6 L1.6 -5.4 M-11 -4.4 H2.6" stroke="#7FA58F" strokeWidth="0.5" /></g>
  </g>
);

const S = 0.92;
const onPage = ([x, y]: P2): P2 => [100 + (x - 90) * S, 57.8 + y * S];
/** The magnifier at the lower right enlarges what the ring in the tank is held over: the school, the meal, the catfish. */
const LENS: [number, number, number] = [149, 143, 36];
const POWER = 2.15;
const LOOKS = [[12, 70], [106, 216], [225, 300]];
const lensAt = (t: number) => {
  const i = LOOKS.findIndex(([a, b]) => t > a && t < b);
  if (i < 0) return null;
  const open = minJerk((t - LOOKS[i][0]) / 17) * minJerk((LOOKS[i][1] - t) / 15);
  const school = () => { const all = fishAt().tetras.map((fish) => { const [x, y] = project(...readTrack(fish.at, t)); return [x, y]; }); return [all.reduce((sum, p) => sum + p[0], 0) / 12, all.reduce((sum, p) => sum + p[1], 0) / 12] as P2; };
  const eats: P2 = [119 - 9 * minJerk((t - 160) / 40), 17 + 3 * minJerk((t - 150) / 40)];
  return { open, at: i === 0 ? school() : i === 1 ? eats : [97 + 8 * minJerk((t - 231) / 14), 82] as P2 };
};

/** Slow motion: so many frames of the film for one frame of the picture. */
const FILM = 0.75;
/** The tank is shown from here on: food falls and the school rushes up within a scene of 5 s. */
const BEGIN = 70;

export const AquariumObject: Draw = ({ t: time }) => {
  const t = wrap(Math.max(0, time) * FILM + BEGIN);
  const lens = lensAt(t);
  const [lx, ly, r] = LENS;
  const small = r / POWER; // the ring in the tank shows how much the glass sees
  const [sx, sy] = lens ? onPage(lens.at) : [0, 0];
  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="aquarium-inside"><rect x="0" y="0" width={WIDE} height={HIGH} /></Own.clipPath><Own.clipPath id="aquarium-floor"><path d={FLOOR} /></Own.clipPath><Own.clipPath id="aquarium-under"><path d={`M0 ${WATER}H${WIDE}L${pt(back[1])}L${pt(back[0])}Z`} /></Own.clipPath><Own.clipPath id="aquarium-lens"><circle r={r} /></Own.clipPath>
        <Own.linearGradient id="aquarium-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6DBDBB" /><stop offset="0.4" stopColor="#3B878B" /><stop offset="1" stopColor="#24585D" /></Own.linearGradient>
        <Own.linearGradient id="aquarium-left" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7CC5BE" /><stop offset="1" stopColor="#3E8A8B" /></Own.linearGradient><Own.linearGradient id="aquarium-right" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#7CC5BE" /><stop offset="1" stopColor="#3E8A8B" /></Own.linearGradient>
        <Own.linearGradient id="aquarium-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A8926A" /><stop offset="0.6" stopColor="#D9C49A" /><stop offset="1" stopColor="#D9C49A" /></Own.linearGradient>
        <Own.linearGradient id="aquarium-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFBE0" stopOpacity="0.26" /><stop offset="1" stopColor="#FFFBE0" stopOpacity="0" /></Own.linearGradient>
      </defs>
      <g transform={`translate(${f(onPage([0, 0])[0])} ${f(onPage([0, 0])[1])}) scale(${S})`}>
        {Hoses}{Cabinet}
        <Own.g id="aquarium-scene">
          <Own.g clipPath="url(#aquarium-inside)"><Water t={t} />{Section}</Own.g>
          <Front t={t} />
          {Cover}
          {fishAt().flakes.filter((k) => t > k.land - 11 && t < k.land - 4).map((k, i) => <path key={i} d={FLAKE} transform={`translate(${f(FEEDER + (rnd(i, 7) - 0.5) * 4)} ${f(-14 + 15 * fall(t, k.land) * 1.4)}) rotate(${f3(k.turn + t * 8)}) scale(1.2)`} fill={FLAKES[i % 4]} stroke={INK} strokeWidth="0.3" />)}
        </Own.g>
        <Feeder t={t} />
      </g>
      {lens && (() => {
        const far = Math.hypot(lx - sx, ly - sy);
        const way = Math.atan2(ly - sy, lx - sx);
        const wide = r * lens.open;
        const lean = Math.acos((small - wide) / far); // the two lines touch both circles
        const rays = [-1, 1].map((k) => { const a = way + k * lean; return `M${f(sx + Math.cos(a) * small)} ${f(sy + Math.sin(a) * small)}L${f(lx + Math.cos(a) * wide)} ${f(ly + Math.sin(a) * wide)}`; }).join("");
        return (
          <g>
            <g opacity={f(lens.open)} fill="none"><path d={rays} stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><circle cx={f(sx)} cy={f(sy)} r={f(small)} stroke={INK} strokeWidth="3" /><path d={rays} stroke="#FFD84D" strokeWidth="1.1" strokeLinecap="round" /><circle cx={f(sx)} cy={f(sy)} r={f(small)} stroke="#FFD84D" strokeWidth="1.4" /></g>
            <g transform={`translate(${lx} ${ly}) scale(${lens.open.toFixed(4)})`}>
              <path d="M27.6 27.6L42 42" {...line} strokeWidth="9" /><path d="M29 29L42 42" stroke="#C4472C" strokeWidth="4.6" strokeLinecap="round" /><path d="M31 29.6L41 39.6" stroke="#F0937C" strokeWidth="1.2" strokeLinecap="round" />
              <circle r={r + 1.6} fill={INK} /><Own.g clipPath="url(#aquarium-lens)"><Own.use href="#aquarium-scene" transform={`scale(${POWER * S}) translate(${f(-lens.at[0])} ${f(-lens.at[1])})`} /></Own.g>
              <circle r={r} fill="none" stroke="#D6A544" strokeWidth="2.6" /><circle r={r - 1.6} fill="none" stroke={INK} strokeWidth="1.1" /><path d={`M${f(-r * 0.78)} ${f(-r * 0.36)}A${f(r * 0.86)} ${f(r * 0.86)} 0 0 1 ${f(-r * 0.36)} ${f(-r * 0.78)}`} fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
            </g>
          </g>
        );
      })()}
    </g>
  );
};
