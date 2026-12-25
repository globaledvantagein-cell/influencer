import React from "react";
import { interpolateColors } from "remotion";
import { EASE } from "./motion";
import { LEAF_COLORS, LEAVES } from "./leafShapes";
import { flight, keepIn, liftOf, type ParticleScene, slowAge, softAbs } from "./particleTools";
import { COLORS } from "./theme";

/** The second set of particles for `Particles` in VFX.tsx. Speeds in px per frame on a 1080 px wide picture. */
export type MoreParticles = "leaves" | "petals" | "hearts" | "notes" | "balloons" | "bubbles" | "stars" | "sparks";

const INK = "#0C1628";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Falls (or rises, v < 0) through the picture again and again; `round` changes with every pass, so the place does too. */
const passing = (from: number, v: number, t: number, room: number) => {
  const way = from * room + v * t;
  const round = Math.floor(way / room);
  return { at: way - round * room, round };
};
const NOTES: [string, string, string][] = [["#9CC3F5", "#5E8FDB", "20"], ["#F5B37A", "#D9823A", "50"], ["#9AD9AE", "#4FA873", "100"]];
const PETALS = ["#FFC2D1", "#FF9DB5", "#FFE0E8"];
const HEART = "M0 34 C-46 4 -44 -34 -16 -34 C-6 -34 0 -26 0 -19 C0 -26 6 -34 16 -34 C44 -34 46 4 0 34 Z";

export const MORE_DRAWERS: Record<MoreParticles, (s: ParticleScene) => React.ReactNode> = {
  // A leaf sinks at about 1 m/s and swings from side to side; it lies flat in the air where it turns round.
  leaves: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const near = pick(i, "near");
      const { at, round } = passing(pick(i, "y"), mix(4.2, 8.4, near) * u, t, H + 240);
      const swing = (t / mix(52, 80, pick(i, "period"))) * Math.PI * 2 + i;
      const x = pick(i + round * 1000, "x") * W * 1.1 - W * 0.05 + Math.sin(swing) * 90 * u + (at / H) * 120 * u;
      const y = at - 120 - Math.cos(swing * 2) * 12 * u;
      const [fill, dark] = LEAF_COLORS[i % LEAF_COLORS.length];
      const leaf = LEAVES[i % LEAVES.length];
      const k = mix(0.3, 0.62, near) * u;
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(pick(i, "turn") * 360 + Math.cos(swing) * 46 + t * (pick(i, "spin") - 0.5) * 1.6).toFixed(2)}) scale(${(k * (0.62 + 0.38 * softAbs(Math.sin(swing)))).toFixed(3)} ${k.toFixed(3)})`} strokeLinejoin="round" strokeLinecap="round">
          <path d={leaf.d} fill={fill} stroke={INK} strokeWidth="9" />
          <path d={leaf.veins} fill="none" stroke={dark} strokeWidth="6" />
          <path d="M0 60 V98" stroke={INK} strokeWidth="9" />
        </g>
      );
    }),
  // Blossom: very light, the wind carries it further than it falls.
  petals: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const near = pick(i, "near");
      const { at, round } = passing(pick(i, "y"), mix(2.6, 5.8, near) * u, t, H + 80);
      const x = (((pick(i + round * 1000, "x") * W * 1.3 + t * mix(2, 4.6, near) * u) % (W * 1.3)) + W * 1.3) % (W * 1.3) - W * 0.15 + Math.sin(t / 26 + i * 2) * 30 * u;
      const tumble = Math.cos(t * mix(0.06, 0.12, pick(i, "spin")) + i);
      return <path key={i} d="M0 -20 C15 -17 17 4 0 21 C-17 4 -15 -17 0 -20 M0 -20 L-4 -12 M0 -20 L4 -12" fill={PETALS[i % 3]} stroke="#C9506F" strokeWidth="2.6" strokeLinecap="round" transform={`translate(${x.toFixed(2)} ${(at - 40).toFixed(2)}) rotate(${(pick(i, "turn") * 360 + t * 1.3).toFixed(2)}) scale(${(mix(0.8, 1.5, near) * u * softAbs(tumble, 0.27)).toFixed(3)} ${(mix(0.8, 1.5, near) * u).toFixed(3)})`} />;
    }),
  // Hearts leave the object one after the other, rise and sway.
  hearts: ({ n, t, u, pick, x0, y0 }) =>
    range(n).map((i) => {
      const age = slowAge(t - i * 6, 0.56, 14);
      if (age <= 0) return null;
      const grow = EASE.inOut(Math.min(1, age / 14));
      const x = x0 + (i % 2 ? 1 : -1) * mix(130, 400, pick(i, "x")) * u + Math.sin(age / 9 + i) * 34 * u; // left and right of the object, not behind it
      const y = y0 + 60 * u - age * mix(8, 13, pick(i, "v")) * u;
      const k = mix(1.3, 2.5, pick(i, "size")) * u * grow;
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(Math.sin(age / 9 + i + 1) * 13).toFixed(2)}) scale(${k.toFixed(3)})`} opacity={1 - EASE.camera(Math.min(1, Math.max(0, age - 32) / 18))} strokeLinecap="round" strokeLinejoin="round">
          <path d={HEART} fill={i % 3 ? COLORS.flagRed : "#FF7A8A"} stroke={INK} strokeWidth="5.5" />
          <path d="M-24 -14 Q-23 -22 -16 -23" fill="none" stroke="#fff" strokeWidth="5" />
        </g>
      );
    }),
  // Banknotes of no real design: paper of 1 m/s falling speed, thrown up, then they glide in wide swings.
  notes: (scene) => {
    const { n, t, u, W, pick, x0, y0 } = scene;
    const lift = liftOf(scene, 560);
    return range(n).map((i) => {
      const age = slowAge(t - pick(i, "born") * 16, 0.55);
      if (age <= 0) return null;
      const a = mix(-155, -25, pick(i, "dir")) * (Math.PI / 180);
      const v = mix(56, 100, pick(i, "speed")) * u;
      const at = flight(age, Math.cos(a) * v, Math.sin(a) * v * lift, 10 * u, 8);
      const settled = 1 - Math.exp(-age / 13);
      const swing = age / 6.4 + pick(i, "phase") * 6;
      const x = keepIn(x0 + at.x + Math.sin(swing) * W * 0.055 * settled, 112 * u, W); // half a note, turned any way
      const y = y0 + at.y - Math.cos(swing * 2) * 8 * u * settled;
      const [fill, dark, value] = NOTES[i % 3];
      const k = mix(0.85, 1.15, pick(i, "size")) * u;
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((pick(i, "turn") - 0.5) * 110 + Math.cos(swing) * 20 * settled).toFixed(2)}) scale(${k.toFixed(3)} ${(k * mix(1, 0.6 + 0.4 * softAbs(Math.cos(swing)), settled) * Math.min(1, age / 3)).toFixed(3)})`} strokeLinejoin="round" strokeLinecap="round">
          <path d="M-82 -42 Q0 -50 82 -42 V42 Q0 34 -82 42 Z" fill={fill} stroke={INK} strokeWidth="5" />
          <path d="M-72 -33 Q0 -41 72 -33 V32 Q0 25 -72 32 Z" fill="none" stroke={dark} strokeWidth="3.4" />
          <path d="M-14 26 V-6 A19 19 0 0 1 24 -6 V26" fill="none" stroke={dark} strokeWidth="6.5" />
          <path d="M38 -28 V20" stroke={dark} strokeWidth="5" strokeDasharray="5 6" />
          <text x="-62" y="2" fontFamily="Barlow Condensed" fontWeight="700" fontSize="34" fill={INK}>{value}</text>
        </g>
      );
    });
  },
  // Party balloons with 14 g of lift: about 1.6 m/s, the string trails behind.
  balloons: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const near = pick(i, "near");
      const age = slowAge(t - pick(i, "born") * 44, 0.62, 4);
      if (age < 0) return null;
      const y = H + 190 * u - age * mix(16, 25, near) * u * (H / (1500 * u));
      const sway = Math.sin(age / 15 + i * 2);
      const x = W * (i % 2 ? 1 - mix(0.05, 0.24, pick(i, "x")) : mix(0.05, 0.24, pick(i, "x"))) + sway * 24 * u; // up both sides, the text stays free
      const k = mix(0.85, 1.35, near) * u;
      const color = [COLORS.flagRed, COLORS.yellow, COLORS.blue, COLORS.green][i % 4];
      const bend = Math.cos(age / 15 + i * 2) * -26;
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)}) rotate(${(sway * -6).toFixed(2)})`} strokeLinejoin="round" strokeLinecap="round">
          <path d={`M0 86 q${bend} 50 0 96 t${bend * 0.4} 84`} fill="none" stroke={INK} strokeWidth="4" />
          <path d="M0 74 L-11 90 H11 Z" fill={color} stroke={INK} strokeWidth="5" />
          <path d="M0 76 C-46 54 -62 14 -58 -16 C-54 -56 -28 -78 0 -78 C28 -78 54 -56 58 -16 C62 14 46 54 0 76 Z" fill={color} stroke={INK} strokeWidth="6" />
          <path d="M30 -58 C48 -40 52 -10 42 18 C36 38 22 56 6 66 C34 34 42 -16 30 -58 Z" fill={INK} opacity="0.16" />
          <path d="M-38 -18 Q-36 -46 -16 -58" fill="none" stroke="#fff" strokeWidth="9" />
        </g>
      );
    }),
  // Soap bubbles rise slowly, wobble, and burst into a ring of drops at a height of their own.
  bubbles: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const near = pick(i, "near");
      const { at, round } = passing(pick(i, "y"), mix(4, 8.6, near) * u, t, H * 1.15);
      const top = mix(0.06, 0.55, pick(i + round * 1000, "top")) * H;
      const y = H * 1.08 - at;
      const x = pick(i + round * 1000, "x") * W + Math.sin(t / 34 + i * 3) * 38 * u;
      const r = mix(24, 78, near * near) * u;
      const gone = (top - y) / (r * 1.8); // 0 at the moment it bursts, 1 when the drops are gone
      if (gone >= 1) return null;
      if (gone > 0) return <g key={i} transform={`translate(${x.toFixed(2)} ${top.toFixed(2)})`} fill="none" stroke={COLORS.blue} strokeWidth={4 * u} strokeLinecap="round" opacity={EASE.camera(1 - gone)}>{range(8).map((k) => <path key={k} d={`M0 ${-r * (0.94 + EASE.out(gone) * 0.6)} v${-r * 0.22 * (1 - gone * 0.8)}`} transform={`rotate(${k * 45})`} />)}</g>;
      const wobble = 1 + Math.sin(t / 15 + i) * 0.045;
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(r * wobble).toFixed(2)} ${(r / wobble).toFixed(2)})`} strokeLinecap="round">
          <circle r="1" fill="#CFE0FB" fillOpacity="0.62" stroke={COLORS.blue} strokeWidth="0.11" />
          <path d="M-0.66 -0.24 A0.7 0.7 0 0 1 -0.24 -0.66" fill="none" stroke="#fff" strokeWidth="0.2" />
          <path d="M0.72 0.16 A0.74 0.74 0 0 1 0.2 0.72" fill="none" stroke="#FF9DB5" strokeWidth="0.11" />
          <path d="M0.56 0.1 A0.58 0.58 0 0 1 0.16 0.56" fill="none" stroke={COLORS.yellow} strokeWidth="0.1" />
          <circle cx="0.46" cy="-0.46" r="0.09" fill="#fff" />
        </g>
      );
    }),
  // Stars keep their place; every one swells and fades on its own beat, never faster than once in two seconds.
  stars: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const beat = 0.5 + 0.5 * Math.sin((t / mix(90, 150, pick(i, "period"))) * Math.PI * 2 + i * 2.1);
      const r = mix(24, 62, pick(i, "size") ** 1.6) * u * mix(0.35, 1, beat);
      return (
        <g key={i} transform={`translate(${(pick(i, "x") * W).toFixed(2)} ${(pick(i, "y") * H).toFixed(2)}) rotate(${(t * 0.3 + i * 20).toFixed(2)}) scale(${r.toFixed(2)})`} opacity={mix(0.35, 1, beat)}>
          <path d="M0 -1 C0.1 -0.28 0.28 -0.1 1 0 C0.28 0.1 0.1 0.28 0 1 C-0.1 0.28 -0.28 0.1 -1 0 C-0.28 -0.1 -0.1 -0.28 0 -1 Z" fill={[COLORS.yellow, COLORS.blueLight, COLORS.yellow][i % 3]} stroke={INK} strokeWidth="0.13" strokeLinejoin="round" />
        </g>
      );
    }),
  // Glowing metal: thrown out fast, free fall, one bounce. Its line is the way it makes while the shutter is open.
  sparks: ({ n, t, u, H, pick, x0, y0 }) => {
    const g = 3.27 * u;
    const floor = H * 0.98;
    return range(n).map((i) => {
      const age = slowAge(t - pick(i, "born") * 34, 0.46, 6);
      const life = mix(16, 31, pick(i, "life"));
      if (age <= 0 || age > life) return null;
      const a = mix(-172, -8, pick(i, "dir")) * (Math.PI / 180);
      const v = mix(30, 84, pick(i, "speed") ** 1.2) * u;
      const [vx, up] = [Math.cos(a) * v, Math.sin(a) * v];
      const land = (-up + Math.sqrt(up * up + 2 * g * (floor - y0))) / g;
      const isUp = age > land;
      const left = isUp ? age - land : age;
      const vy = isUp ? -(up + g * land) * 0.42 + g * left : up + g * left;
      const x = x0 + vx * (isUp ? land + left * 0.6 : left);
      const y = isUp ? floor - (up + g * land) * 0.42 * left + (g * left * left) / 2 : y0 + up * left + (g * left * left) / 2;
      const hot = 1 - age / life;
      const open = Math.min(0.6, age * 0.3); // no line is longer than the way already made
      return <path key={i} d={`M${x.toFixed(2)} ${Math.min(floor, y).toFixed(2)} l${(-vx * open).toFixed(2)} ${(-vy * open).toFixed(2)}`} stroke={interpolateColors(hot, [0.1, 0.4, 0.72], [COLORS.flagRed, "#F08A3C", COLORS.yellow])} strokeWidth={mix(4, 15, hot) * u} opacity={Math.min(1, hot * 4)} strokeLinecap="round" />;
    });
  },
};
