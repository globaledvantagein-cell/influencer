import { BEGIN, CRASH, HIT, LATE, LATE_DOWN, MARBLE, SLAB, type Stone, anglesAt, bellAt, lateAt, marbleAt, quakeAt, stones } from "./dominoMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { soften, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Dominoes on a green felt table: a marble rolls down a ramp and tips the first of 43 stones; the wave runs along the
 * back, through two bends, up through ever bigger stones, and a slab of stone hesitates, then crashes. Every stone is a
 * real box seen from 45 degrees above; which stone stands at which angle is geometry (dominoMotion.ts).
 */
type V3 = [number, number, number];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const S = Math.SQRT1_2;
const see = (p: V3): P2 => [100 + p[0], 141 - p[1] * S - p[2] * S];
const VIEW: V3 = [0, -S, S];
const LIGHT: V3 = [-0.48, -0.3, 0.82];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
// lit, half, shade; the last one is the slab
const PAINT = [["#FFFFFF", "#DDE4F0", "#B4BFD3"], ["#FFD25E", "#EDB02E", "#C48716"], ["#5C97F8", "#2F6FE6", "#1B4FB3"], ["#D5DAE2", "#B0B8C5", "#868F9E"]];
const PIP: Record<number, P2[]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };

const hull = (points: P2[]): P2[] => {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => { const h: P2[] = []; for (const p of list) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
};
/** The box of a stone that has tipped by `a` over its front bottom edge. */
const boxOf = (s: Stone, a: number, lift: number) => {
  const go: V3 = [Math.cos(s.dir), Math.sin(s.dir), 0];
  const [c, k] = [Math.cos(a), Math.sin(a)];
  const up: V3 = [go[0] * k, go[1] * k, c];
  const face: V3 = [go[0] * c, go[1] * c, -k];
  const side: V3 = [-go[1], go[0], 0];
  const at = (f: number, u: number, w: number): V3 => [s.x + face[0] * f + up[0] * u + side[0] * w, s.y + face[1] * f + up[1] * u + side[1] * w, lift + face[2] * f + up[2] * u];
  return { up, face, side, at };
};
const minus = (v: V3): V3 => [-v[0], -v[1], -v[2]];

const Block = ({ s, a, lift = 0 }: { s: Stone; a: number; lift?: number }) => {
  const { up, face, side, at } = boxOf(s, a, lift);
  const [h, w, d] = [s.h, s.w / 2, s.d];
  const paint = PAINT[s.run];
  const thin = Math.min(2.6, 1 + h * 0.03);
  const tone = (n: V3) => { const l = dot(n, LIGHT); return tint(tint(paint[2], paint[1], soften(l, -0.05, 0.15)), paint[0], soften(l, 0.4, 0.64)); }; // the light glides over a stone that tips
  const big: { n: V3; p: V3[]; f?: number }[] = [
    { n: face, p: [at(0, 0, -w), at(0, 0, w), at(0, h, w), at(0, h, -w)], f: 0 }, { n: minus(face), p: [at(-d, 0, -w), at(-d, 0, w), at(-d, h, w), at(-d, h, -w)], f: -d },
    { n: up, p: [at(0, h, -w), at(0, h, w), at(-d, h, w), at(-d, h, -w)] }, { n: minus(up), p: [at(0, 0, -w), at(0, 0, w), at(-d, 0, w), at(-d, 0, -w)] },
    { n: side, p: [at(0, 0, w), at(0, h, w), at(-d, h, w), at(-d, 0, w)] }, { n: minus(side), p: [at(0, 0, -w), at(0, h, -w), at(-d, h, -w), at(-d, 0, -w)] },
  ];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {big.filter((q) => dot(q.n, VIEW) > 0.02).map((q, i) => {
        const slant = dot(q.n, VIEW);
        const f = q.f;
        return (
          <g key={i}>
            <path d={poly(q.p.map(see))} fill={tone(q.n)} stroke={INK} strokeWidth={thin} />
            {f !== undefined && slant > 0.12 && s.run < 3 && (
              <g opacity={soften(slant, 0.12, 0.3)}>
                <path d={poly([see(at(f, h / 2, -w * 0.8)), see(at(f, h / 2, w * 0.8))], true)} stroke={INK} strokeWidth={thin * 0.55} opacity="0.75" />
                {[0, 1].flatMap((half) => PIP[s.pips[half]].map(([u, v], k) => { const c = h * (half ? 0.75 : 0.25); const m = at(f, c + v * h * 0.14, u * w * 0.5); const r = h * 0.047; const ring = range(8).map((q8) => { const g = (q8 / 8) * Math.PI * 2; return see([m[0] + up[0] * Math.sin(g) * r + side[0] * Math.cos(g) * r, m[1] + up[1] * Math.sin(g) * r + side[1] * Math.cos(g) * r, m[2] + up[2] * Math.sin(g) * r]); }); return <path key={`${half}${k}`} d={poly(ring)} fill={s.run === 2 ? PAPER : INK} />; }))}
              </g>
            )}
            {f !== undefined && slant > 0.15 && s.run === 3 && <path d={`${poly([see(at(f, h * 0.9, -w * 0.82)), see(at(f, h * 0.9, w * 0.82)), see(at(f, h * 0.1, w * 0.82)), see(at(f, h * 0.1, -w * 0.82))])}${poly([see(at(f, h * 0.7, -w * 0.5)), see(at(f, h * 0.62, -w * 0.1)), see(at(f, h * 0.66, w * 0.14))], true)}${poly([see(at(f, h * 0.34, w * 0.5)), see(at(f, h * 0.27, w * 0.2))], true)}`} fill="none" stroke="#6D7686" strokeWidth="1.3" />}
          </g>
        );
      })}
      {/* light on the upper edge; it runs along with the wave */}
      {a > 0.02 && a < 1.25 && <path opacity={(soften(a, 0.02, 0.22) * (1 - soften(a, 0.95, 1.25))).toFixed(3)} d={poly([see(at(-d * 0.5, h, -w * 0.7)), see(at(-d * 0.5, h, w * 0.7))], true)} stroke={PAPER} strokeWidth={Math.min(2.4, s.d * 0.5)} />}
    </g>
  );
};
const shadowOf = (s: Stone, a: number, lift: number) => { const { at } = boxOf(s, a, lift); const w = s.w / 2; return poly(hull([at(0, 0, -w), at(0, 0, w), at(-s.d, 0, -w), at(-s.d, 0, w), at(0, s.h, -w), at(0, s.h, w), at(-s.d, s.h, -w), at(-s.d, s.h, w)].map((p) => see([p[0] - (p[2] * LIGHT[0]) / LIGHT[2], p[1] - (p[2] * LIGHT[1]) / LIGHT[2], 0])))); };

/** Far stones first. Where the row comes towards us, a standing stone hides the one behind it, but a leaning one lies on the next. */
const ORDER = (angles: number[]) => [0, 1, 2, 3, 4].flatMap((part) => {
  const list: number[] = [];
  for (let i = SLAB; i >= 0; i--) {
    if (stones[i].part !== part) continue;
    const spot = list.indexOf(i + 1);
    const isBehind = Math.sin(stones[i].dir) < -0.3 && angles[i] < 0.75;
    list.splice(spot < 0 ? 0 : isBehind ? spot : spot + 1, 0, i);
  }
  return list;
});

export const DominoObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const angles = anglesAt(t);
  const late = lateAt(t);
  const quake = quakeAt(t);
  const crash = t - CRASH;
  const rise = (i: number) => (1 - back(time, 1 + i * 0.13, 15 + i * 0.13)) * 26; // at the beginning they drop into their places
  const marble = marbleAt(t);
  const [mx, my] = see([marble.x, 104, marble.z + MARBLE]);
  const swing = bellAt(t);
  const [bx, by] = see([-24, 66, 0]);
  const board = (x0: number, y0: number, x1: number, y1: number, z = 0) => poly([see([x0, y0, z]), see([x1, y0, z]), see([x1, y1, z]), see([x0, y1, z])]);
  const lateFace = late > 0.6;
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(0 ${((1 - up) * 40 + quake).toFixed(2)})`}>
      {/* table: wooden frame, green felt */}
      <path d={`M7 50 V185 Q7 189 11 189 H189 Q193 189 193 185 V50 Z`} fill="#8A552C" {...o} /><path d={board(-93, -54, 93, 129)} fill="#B9793F" {...o} /><path d={board(-86, -47, 86, 122)} fill="#5FAE83" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <Own.clipPath id="domino-felt"><path d={board(-85, -46, 85, 121)} /></Own.clipPath><path d={board(-86, 114, 86, 122)} fill={INK} opacity="0.14" /><path d="M20 185.4 H92 M112 185.4 H176" stroke="#C98A4E" strokeWidth="1.8" strokeLinecap="round" />
      <g fill="none" stroke="#8ACBA6" strokeWidth="1.1" strokeLinecap="round" opacity="0.7">{range(26).map((i) => { const [x, y] = see([-80 + ((i * 61) % 160), -42 + ((i * 47) % 158), 0]); return <path key={i} d={`M${x} ${y} h${2 + (i % 3)}`} />; })}</g>
      <Own.path d={range(SLAB + 1).filter((i) => rise(i) < 2).map((i) => shadowOf(stones[i], angles[i], 0)).join("") + shadowOf(LATE, late, 0)} fill="#123D2A" fillRule="nonzero" opacity="0.3" clipPath="url(#domino-felt)" />
      {/* ramp with the marble */}
      <g strokeLinejoin="round">{(() => { const [a, b, c, e] = [see([-92.5, 100, 14]), see([-86, 100, 13]), see([-73, 100, 0]), see([-92.5, 100, 0])]; const deep = 8 * S; return <><path d={poly([[a[0], a[1] - deep], [b[0], b[1] - deep], [c[0], c[1] - deep], c, b, a])} fill="#E8B777" stroke={INK} strokeWidth="2.6" /><path d={poly([a, b, c, e])} fill="#C98A4E" stroke={INK} strokeWidth="2.6" /></>; })()}</g>
      <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)})`}><ellipse cx="1.6" cy="3.8" rx="4.4" ry="2.2" fill="#123D2A" opacity={0.35 * (1 - soften(marble.z, 0, 4))} /><circle r={MARBLE} fill="#E5484D" stroke={INK} strokeWidth="1.7" /><path d="M-2 0.8 Q0 -1.8 2.2 0.6" fill="none" stroke="#FFC53D" strokeWidth="1.3" strokeLinecap="round" transform={`rotate(${(((marble.x + 90) / MARBLE) * 57.3).toFixed(3)})`} /><circle cx="-1.1" cy="-1.3" r="0.75" fill={PAPER} /></g>
      {/* row, with the lonely stone and the bell between its parts */}
      {(() => {
        const order = ORDER(angles);
        const cut = order.findIndex((i) => stones[i].part >= 2);
        const block = (i: number) => <Block key={i} s={stones[i]} a={angles[i]} lift={rise(i)} />;
        return (
          <>
            {order.slice(0, cut).map(block)}
            {!lateFace && <Block s={LATE} a={late} lift={rise(16)} />}{lateFace && <Block s={LATE} a={late} />}
            <g transform={`translate(${bx} ${by})`} strokeLinecap="round" strokeLinejoin="round"><ellipse cx="6" cy="1" rx="15" ry="4" fill="#123D2A" opacity="0.3" /><path d="M-11 0 V-19 Q-11 -23 -7 -23 H7 Q11 -23 11 -19 V0" fill="none" stroke={INK} strokeWidth="5.4" /><path d="M-11 0 V-19 Q-11 -23 -7 -23 H7 Q11 -23 11 -19 V0" fill="none" stroke="#C98A4E" strokeWidth="2.2" /><path d="M-14.6 0.6 H-7.4 M7.4 0.6 H14.6" stroke={INK} strokeWidth="4.4" />
              <g transform={`rotate(${(-swing * 0.8).toFixed(3)} 0 -22)`}><path d="M0 -8.6 L0 -5.4" stroke={INK} strokeWidth="1.6" transform={`rotate(${(swing * 1.5).toFixed(3)} 0 -18)`} /><circle cx={-Math.sin((-swing * 1.5 * Math.PI) / 180) * 13} cy="-5.4" r="1.7" fill={INK} /><path d="M-6.6 -7.6 Q-5 -9.6 -4.6 -13.4 Q-4 -19 0 -19 Q4 -19 4.6 -13.4 Q5 -9.6 6.6 -7.6 Z" fill="#FFC53D" stroke={INK} strokeWidth="2.2" /><path d="M-2.4 -14 Q-2.2 -16.4 -0.6 -17" fill="none" stroke={PAPER} strokeWidth="1.3" /><path d="M0 -19 V-22" stroke={INK} strokeWidth="2" /></g>
              {crash > 1 && crash < 46 && [-1, 1].map((k) => { const q = (crash % 23) / 23; return <path key={k} d={`M${k * (13 + q * 5)} ${-17} q${k * 3} 4 0 9`} fill="none" stroke={INK} strokeWidth="1.8" opacity={Math.sin(q * Math.PI) * (1 - crash / 46)} />; })}
            </g>
            {order.slice(cut).map(block)}
          </>
        );
      })()}
      {/* the click at the start, dust under the slab at the end */}
      {t > HIT - 3 && t < HIT + 17 && (() => { const [x, y] = see([stones[0].x - 3, 104, 15]); const k = (t - HIT + 3) / 20; return <path d={`M${x} ${y - 3 - k * 3} v-4 M${x - 4 - k * 2} ${y - 1 - k * 2} l-3 -3 M${x + 5 + k * 2} ${y - 2 - k * 2} l3 -3`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity={swell(k)} />; })()}
      {crash > -8 && crash < 52 && range(12).map((i) => { const k = (crash + 8) / 60; const s = stones[SLAB]; const g = (i / 12) * Math.PI * 2; const far = 1 + 0.5 * (1 - (1 - k) ** 3); const [x, y] = see([s.x + s.h * 0.55 + Math.cos(g) * s.h * 0.55 * far, s.y + Math.sin(g) * s.w * 0.72 * far, 1.5 + 7 * k]); return <circle key={i} cx={x} cy={y} r={(2.2 + (i % 3)) * (0.7 + 1.3 * k)} fill="#EDE6D6" stroke={INK} strokeWidth={1.3 * (1 - k)} opacity={0.95 * (1 - k) * soften(k, 0, 0.22)} />; })}
      {t > LATE_DOWN - 5 && t < LATE_DOWN + 17 && (() => { const [x, y] = see([LATE.x - 15, LATE.y + 5, 0]); const k = (t - LATE_DOWN + 5) / 22; return <path d={`M${x - 5 - k * 3} ${y - 4} l-3 -2 M${x} ${y - 6 - k * 3} v-3.4 M${x + 6 + k * 3} ${y - 5} l3 -2`} stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity={swell(k)} />; })()}
    </g>
  );
};
