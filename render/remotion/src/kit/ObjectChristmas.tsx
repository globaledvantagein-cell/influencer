import { random } from "remotion";
import { blend, lamp, loop, puff, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView, linePath } from "./paperShapes";
import { Line } from "./SolidParts";
import { curveDots, growFrom } from "./solidShapes";

/**
 * Christmas: a fir with six whorls of drooping branches in its iron stand, hung with glass balls, straw stars and
 * gingerbread hearts, a string of warm lights wound round it, a star on top and presents below. Whorl after whorl unfolds
 * from the ground up, then the lights come on. In the calm part they breathe one after the other and one present lifts its lid.
 */
const [FIR, FIR_D, FIR_L] = ["#1F8A4C", "#12593A", "#46B473"];
const NEEDLE = "#7FD6A0";
const [BARK, BARK_D, BARK_L] = ["#8A5A3A", "#5E3A22", "#B98560"];
const [IRON, IRON_D, IRON_L] = ["#3F6E54", "#26483A", "#7FB095"];
const [STRAW, STRAW_D] = ["#F2D28B", "#B98A35"];
const [CAKE, CAKE_D] = ["#B0713C", "#7E4B22"];
const MID = 92;
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- branches */
type Whorl = { wide: number; y: number; high: number; twigs: number };
const WHORLS: Whorl[] = [
  { wide: 61, y: 141, high: 36, twigs: 11 }, { wide: 52, y: 121, high: 34, twigs: 10 }, { wide: 43, y: 101.6, high: 32, twigs: 9 },
  { wide: 33.6, y: 83, high: 29, twigs: 8 }, { wide: 24, y: 65, high: 26, twigs: 7 }, { wide: 14, y: 48, high: 22, twigs: 5 },
];
/** A twig: from the trunk outwards and down, its tip lifted a little, its edge toothed by the needles. */
const createTwig = ({ wide, high, twigs }: Whorl, k: number, seed: number) => {
  const angle = ((-84 + (168 * k) / (twigs - 1) + (random(`fir-${seed}-${k}`) - 0.5) * 9) * Math.PI) / 180;
  const reach = wide * (0.93 + 0.1 * random(`fir-long-${seed}-${k}`));
  const root: Dot = [Math.sin(angle) * wide * 0.07, -high];
  const tip: Dot = [Math.sin(angle) * reach, Math.cos(angle) * wide * 0.2 - 1.5];
  const bend: Dot = [root[0] + (tip[0] - root[0]) * 0.5, root[1] + (tip[1] - root[1]) * 0.66 + 1.5];
  const at = (p: number): Dot => [0, 1].map((n) => (1 - p) ** 2 * root[n] + 2 * p * (1 - p) * bend[n] + p * p * tip[n]) as unknown as Dot;
  const half = 3.4 + wide * 0.13;
  const steps = 11;
  const side = (s: 1 | -1) => Array.from({ length: steps * 2 }, (_, i): Dot => {
    const p = i / (steps * 2);
    const [a, b] = [at(p), at(p + 0.02)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = half * (0.25 + 1.02 * Math.sin(Math.PI * Math.min(1, 0.16 + p * 0.86)) ** 0.8) * (i % 2 ? 1 : 0.7);
    return [a[0] - ((b[1] - a[1]) / length) * w * s + (i % 2 ? ((b[0] - a[0]) / length) * 1.8 : 0), a[1] + ((b[0] - a[0]) / length) * w * s + (i % 2 ? ((b[1] - a[1]) / length) * 1.8 : 0)];
  });
  const needles = [0.34, 0.46, 0.58, 0.7, 0.82].map((p) => { const [a, b] = [at(p), at(p + 0.07)]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const long = Math.hypot(dx, dy) || 1; const [ux, uy] = [dx / long, dy / long]; const w = half * 0.42; return `M${f(a[0] - uy * w + ux * 2.4)} ${f(a[1] + ux * w + uy * 2.4)} L${f(a[0])} ${f(a[1])} L${f(a[0] + uy * w + ux * 2.4)} ${f(a[1] - ux * w + uy * 2.4)}`; }).join(" ");
  return { angle, tip, path: linePath([...side(1), tip, ...side(-1).reverse()]), rib: `M${f(at(0.3)[0])} ${f(at(0.3)[1])} Q${f(at(0.62)[0])} ${f(at(0.62)[1])} ${f(at(0.93)[0])} ${f(at(0.93)[1])}`, needles };
};
/** Twigs from the sides to the middle, so that those in front lie on top. */
const TWIGS = WHORLS.map((whorl, seed) => Array.from({ length: whorl.twigs }, (_, k) => createTwig(whorl, k, seed)).sort((a, b) => Math.abs(b.angle) - Math.abs(a.angle)));
const OUTLINES = TWIGS.map((twigs) => twigs.map(({ path }) => path).join(" "));

/* ---------------------------------------------------------------- lights and ornaments; places relative to their whorl */
const onWhorl = (i: number, degrees: number, share: number, down = 0): Dot => { const { wide, high } = WHORLS[i]; const a = (degrees * Math.PI) / 180; return [Math.sin(a) * wide * share, -high * (1 - share) * 1.05 + Math.cos(a) * wide * 0.2 * share + down]; };
const STRINGS = WHORLS.slice(0, 5).map((_, i) => curveDots([-86, -56, -28, 0, 28, 56, 86].map((a, k) => onWhorl(i, a, 0.74, k % 2 ? 2.4 : 0)), 7));
const BULBS = WHORLS.slice(0, 5).map((_, i) => (i === 4 ? [-50, 0, 50] : i > 1 ? [-66, -34, 0, 34, 66] : [-74, -46, -16, 16, 46, 74]).map((a, k) => onWhorl(i, a, 0.74, k % 2 ? 2 : 0.6)));
const LAMPS = ["#FFD35A", "#FF9E3D", "#FFE9A8"];
type Kind = "ball" | "star" | "heart";
const HANGING: { whorl: number; angle: number; share: number; kind: Kind; fill: string; dark: string; light: string; size: number }[] = [
  { whorl: 0, angle: -62, share: 0.84, kind: "ball", fill: RED, dark: RED_D, light: "#FF8A8F", size: 6.4 }, { whorl: 0, angle: -28, share: 0.84, kind: "star", fill: STRAW, dark: STRAW_D, light: PAPER, size: 7.4 },
  { whorl: 0, angle: 6, share: 0.84, kind: "ball", fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, size: 6.6 }, { whorl: 0, angle: 38, share: 0.84, kind: "heart", fill: CAKE, dark: CAKE_D, light: PAPER, size: 7 }, { whorl: 0, angle: 68, share: 0.84, kind: "ball", fill: BLUE, dark: BLUE_D, light: BLUE_L, size: 6.2 },
  { whorl: 1, angle: -46, share: 0.96, kind: "heart", fill: CAKE, dark: CAKE_D, light: PAPER, size: 6.6 }, { whorl: 1, angle: -8, share: 1, kind: "ball", fill: BLUE, dark: BLUE_D, light: BLUE_L, size: 6.2 }, { whorl: 1, angle: 50, share: 0.95, kind: "ball", fill: RED, dark: RED_D, light: "#FF8A8F", size: 6 },
  { whorl: 2, angle: -58, share: 0.93, kind: "ball", fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, size: 5.6 }, { whorl: 2, angle: 12, share: 1, kind: "star", fill: STRAW, dark: STRAW_D, light: PAPER, size: 6.6 }, { whorl: 2, angle: 60, share: 0.94, kind: "ball", fill: BLUE, dark: BLUE_D, light: BLUE_L, size: 5.4 },
  { whorl: 3, angle: -24, share: 1, kind: "ball", fill: RED, dark: RED_D, light: "#FF8A8F", size: 5.4 }, { whorl: 3, angle: 42, share: 0.95, kind: "heart", fill: CAKE, dark: CAKE_D, light: PAPER, size: 5.6 }, { whorl: 4, angle: 4, share: 1, kind: "ball", fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, size: 4.8 },
];

const Ornament = ({ kind, fill, dark, light, size: r }: Omit<(typeof HANGING)[number], "whorl" | "angle" | "share">) => {
  if (kind === "ball") return (
    <>
      <path d="M0 -1 V2.4" stroke={INK} strokeWidth="1.1" /><rect x="-1.9" y="1.6" width="3.8" height="2.8" rx="0.7" fill={YELLOW_L} stroke={INK} strokeWidth="1" />
      <circle cy={4 + r} r={r} fill={fill} stroke={INK} strokeWidth="2" />
      <path d={`M${f(r * 0.5)} ${f(4 + r * 0.24)} A${f(r * 0.9)} ${f(r * 0.9)} 0 0 1 ${f(-r * 0.62)} ${f(4 + r * 1.64)} Q${f(r * 0.6)} ${f(4 + r * 1.44)} ${f(r * 0.5)} ${f(4 + r * 0.24)} Z`} fill={dark} />
      <path d={`M${f(-r * 0.6)} ${f(4 + r * 0.92)} Q${f(-r * 0.58)} ${f(4 + r * 0.44)} ${f(-r * 0.12)} ${f(4 + r * 0.36)}`} fill="none" stroke={light} strokeWidth="1.7" strokeLinecap="round" /><circle cx={r * 0.3} cy={4 + r * 1.5} r="0.8" fill={light} />
    </>
  );
  if (kind === "star") return (
    <g transform={`translate(0 ${2 + r})`}>
      <path d={`M0 ${-r - 2} V${-r}`} stroke={RED} strokeWidth="1.1" />
      {[3.4, 1.7].map((w) => <path key={w} d={Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${f(-Math.sin(a) * r)} ${f(-Math.cos(a) * r)} L${f(Math.sin(a) * r)} ${f(Math.cos(a) * r)}`; }).join(" ")} stroke={w > 2 ? INK : fill} strokeWidth={w} strokeLinecap="round" />)}
      <circle r={r * 0.44} fill="none" stroke={RED} strokeWidth="1.1" /><circle r={r * 0.16} fill={dark} />
    </g>
  );
  return (
    <g transform={`translate(0 ${3 + r * 0.7}) scale(${f(r / 7)})`}>
      <path d="M0 -6 V-2" stroke={RED} strokeWidth="1.4" />
      <path d="M0 8.4 C-11 0.6 -8.4 -7 -4 -7 C-1.6 -7 -0.4 -5.4 0 -3.8 C0.4 -5.4 1.6 -7 4 -7 C8.4 -7 11 0.6 0 8.4 Z" fill={fill} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M5.4 -5.8 C8 -4 7 1.6 1.2 6.4 C5.6 0.4 6.4 -3 5.4 -5.8 Z" fill={dark} />
      <path d="M0 5.6 C-7.8 0 -6 -5 -3.8 -5 C-1.8 -5 -0.6 -3.4 0 -1.6 C0.6 -3.4 1.8 -5 3.8 -5 C6 -5 7.8 0 0 5.6 Z" fill="none" stroke={light} strokeWidth="1.1" strokeDasharray="0.1 1.8" strokeLinecap="round" /><circle cy="0.2" r="1.2" fill={light} />
    </g>
  );
};

/* ---------------------------------------------------------------- presents: boxes seen from the same side */
const floor = createView({ tilt: 22, far: 640, at: [100, 185] });
type Present = { x: number; y: number; w: number; dp: number; h: number; fill: string; dark: string; light: string; band: string; band_d: string };
const PRESENTS: Present[] = [
  { x: 44, y: 24, w: 42, dp: 26, h: 27, fill: BLUE, dark: BLUE_D, light: BLUE_L, band: PAPER, band_d: "#C5CEDD" },
  { x: -90, y: 14, w: 36, dp: 24, h: 19, fill: RED, dark: RED_D, light: "#F0686E", band: YELLOW, band_d: YELLOW_D },
  { x: 24, y: 0, w: 25, dp: 17, h: 14, fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, band: RED, band_d: RED_D },
];
const Box = ({ x, y, w, dp, h, z = 0, fill, dark, light, band, band_d, out = 0 }: Present & { z?: number; out?: number }) => {
  const at = (u: number, v: number, up: number) => floor(x - out + u * (w + 2 * out), y - out + v * (dp + 2 * out), z + up * h);
  const face = (u0: number, u1: number) => [at(u0, 0, 1), at(u1, 0, 1), at(u1, 0, 0), at(u0, 0, 0)];
  return (
    <>
      <Line dots={[at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(1, 1, 1), at(1, 0, 1), at(1, 0, 0)]} fill={fill} stroke={INK} width={3.4} />
      <Line dots={[at(0, 1, 1), at(1, 1, 1), at(1, 0, 1), at(0, 0, 1)]} fill={light} />
      <Line dots={face(0.8, 1)} fill={dark} opacity={0.55} />
      <Line dots={face(0.4, 0.6)} fill={band} stroke={INK} width={1.1} /><Line dots={face(0.54, 0.6)} fill={band_d} />
      <Line dots={[at(0.4, 1, 1), at(0.6, 1, 1), at(0.6, 0, 1), at(0.4, 0, 1)]} fill={band} stroke={INK} width={1.1} />
      <Line dots={[at(0, 0.62, 1), at(1, 0.62, 1), at(1, 0.38, 1), at(0, 0.38, 1)]} fill={band} stroke={INK} width={1.1} />
      <Line dots={[at(0, 0, 1), at(1, 0, 1)]} isOpen stroke={INK} width={1.5} />
    </>
  );
};
const Bow = ({ at: [x, y], size, band, band_d }: { at: Dot; size: number; band: string; band_d: string }) => (
  <g transform={`translate(${f(x)} ${f(y)}) scale(${size})`} strokeLinejoin="round">
    <path d="M0 0 Q-6 3 -9.4 7.4 L-5.6 7 L-4.6 9.6 Q-2 4 0 0 Z M0 0 Q6 3 9.4 7.4 L5.6 7 L4.6 9.6 Q2 4 0 0 Z" fill={band_d} stroke={INK} strokeWidth="1.8" />
    <path d="M0 0 Q-4.6 -9.6 -11.6 -8.6 Q-15.4 -7 -13 -2 Q-9.6 1.6 0 0 Z M0 0 Q4.6 -9.6 11.6 -8.6 Q15.4 -7 13 -2 Q9.6 1.6 0 0 Z" fill={band} stroke={INK} strokeWidth="2" />
    <path d="M-3 -1 Q-7 -5 -11 -4.6 Q-10 -1.6 -3 -1 Z M3 -1 Q7 -5 11 -4.6 Q10 -1.6 3 -1 Z" fill={band_d} />
    <rect x="-3" y="-3.4" width="6" height="6" rx="2" fill={band} stroke={INK} strokeWidth="1.8" />
  </g>
);

const Stand = () => (
  <>
    <ellipse cx={MID + 3} cy="173" rx="34" ry="6.4" fill={INK} opacity="0.22" />
    <path d={`M${MID - 6.4} 140 H${MID + 6.4} L${MID + 7} 164 H${MID - 7} Z`} fill={BARK} stroke={INK} strokeWidth="3" /><path d={`M${MID + 2} 141 H${MID + 5} L${MID + 5.6} 163 H${MID + 2} Z`} fill={BARK_D} />
    <path d={`M${MID - 4} 146 q1.6 3 0 6 M${MID - 1} 152 q1.4 3 0 7 M${MID - 4.4} 156 V160`} fill="none" stroke={BARK_L} strokeWidth="1.2" strokeLinecap="round" />
    {/* four claws, the basin for the water, pedal */}
    {[-1, 1].map((s) => <path key={s} d={`M${MID + s * 14} 165 Q${MID + s * 15} 156 ${MID + s * 7} 154.4`} fill="none" stroke={INK} strokeWidth="5.6" strokeLinecap="round" />)}
    {[-1, 1].map((s) => <path key={s} d={`M${MID + s * 14} 165 Q${MID + s * 15} 156 ${MID + s * 7} 154.4`} fill="none" stroke={GREY} strokeWidth="2" strokeLinecap="round" />)}
    <path d={`M${MID - 20} 163 Q${MID} 158.6 ${MID + 20} 163 L${MID + 27} 171 Q${MID} 178.6 ${MID - 27} 171 Z`} fill={IRON} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d={`M${MID + 9} 162 L${MID + 18.6} 163.6 L${MID + 24.6} 170.6 Q${MID + 18} 173 ${MID + 11} 173.8 Z`} fill={IRON_D} /><path d={`M${MID - 18} 165 L${MID - 22} 169.6`} stroke={IRON_L} strokeWidth="2" strokeLinecap="round" />
    <ellipse cx={MID} cy="163" rx="13" ry="2.9" fill="#1D2A25" stroke={INK} strokeWidth="1.6" /><path d={`M${MID - 7} 140 H${MID + 7} L${MID + 7} 163.4 Q${MID} 165 ${MID - 7} 163.4 Z`} fill="none" />
    <path d={`M${MID + 24} 170 L${MID + 36} 173.4`} stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d={`M${MID + 24} 170 L${MID + 36} 173.4`} stroke={GREY} strokeWidth="1.8" strokeLinecap="round" /><ellipse cx={MID + 38} cy="174" rx="4.4" ry="2.4" fill="#3B414E" stroke={INK} strokeWidth="1.7" />
  </>
);

/** Star on top: ten facets, light from the upper left. */
const POINTS = Array.from({ length: 10 }, (_, i): Dot => { const a = (i * Math.PI) / 5; const r = i % 2 ? 6 : 14.4; return [Math.sin(a) * r, -Math.cos(a) * r]; });
const FLAKES = Array.from({ length: 11 }, (_, i) => ({ x: [10, 26, 44, 150, 164, 178, 190, 18, 136, 186, 34][i], size: 1.9 + random(`flake-${i}`) * 1.5, pace: 210 + 80 * random(`flake-pace-${i}`), from: random(`flake-from-${i}`) * 260 }));

export const ChristmasObject: Draw = ({ t }) => {
  const star = soft(t, 28, 48);
  const lit = soft(t, 26, 60);
  const open = t < 100 ? 0 : swell(Math.min(1, ((t - 100) % 210) / 110));
  return (
    <>
      {/* snow crystals drift down behind everything */}
      {FLAKES.map(({ x, size, pace, from }, i) => { const p = ((t + from) % pace) / pace; return <path key={i} d={`M0 ${-size} V${size} M${-size * 0.87} ${-size / 2} L${size * 0.87} ${size / 2} M${-size * 0.87} ${size / 2} L${size * 0.87} ${-size / 2}`} stroke="#8FB2E8" strokeWidth="1.1" strokeLinecap="round" opacity={puff(p, 0.4) * soft(t, 4, 24)} transform={`translate(${f(x + Math.sin(p * 9 + i) * 4)} ${f(8 + p * 140)}) rotate(${f(p * 140)})`} />; })}
      {/* floor boards */}
      <Line dots={[floor(-97, -2), floor(97, -2), floor(88, 56), floor(-88, 56)]} fill="#D6A468" />
      <Line dots={[floor(-97, -2), floor(-66, -2), floor(-60, 56), floor(-88, 56)]} fill="#E7BE88" />
      {[8, 20, 34].map((y) => <Line key={y} dots={[floor(-96 + y * 0.15, y), floor(96 - y * 0.15, y)]} isOpen stroke="#A9743F" width={1.2} />)}
      {[[-40, 0, 8], [18, 0, 8], [64, 8, 20], [-16, 20, 34], [-70, 20, 34], [70, 34, 56], [-44, 34, 56]].map(([x, a, b]) => <Line key={`${x}`} dots={[floor(x, a), floor(x * 0.99, b)]} isOpen stroke="#A9743F" width={1.2} />)}
      <path d="M3 185.6 H197 V188.4 Q197 191 194 191 H6 Q3 191 3 188.4 Z" fill="#A9743F" />
      <Line dots={[floor(-97, -2), [3, 188.4], [6, 191], [194, 191], [197, 188.4], floor(97, -2), floor(88, 56), floor(-88, 56)]} stroke={INK} width={4} />
      <path d="M3.6 185.8 H196.4" stroke={INK} strokeWidth="1.8" />

      <g {...growFrom(soft(t, 0, 10), MID, 178)}><Stand /></g>
      {/* the fir */}
      <g transform={`rotate(${f(Math.sin(t / 34) * 0.45)} ${MID} 168)`}>
        {star > 0 && <circle cx={MID} cy="22" r={(18 + Math.sin(t / 24) * 1.2) * star} fill={YELLOW_L} opacity="0.5" />}
        {WHORLS.map(({ y }, i) => {
          const p = soft(t, i * 3, 14 + i * 3);
          return p > 0 && (
            <g key={i} transform={`translate(${MID} ${y}) scale(${f(0.25 + 0.75 * p)} ${f(0.4 + 0.6 * p)}) rotate(${f(Math.sin(t / 29 + i * 0.7) * 0.35)})`} opacity={Math.min(1, p * 90)}>
              <path d={OUTLINES[i]} fill={FIR_D} stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
              {TWIGS[i].map((twig, k) => {
                const shade = twig.angle > 0.75 ? FIR_D : twig.angle > 0.25 ? blend(0.45, FIR, FIR_D) : twig.angle < -0.8 ? blend(0.25, FIR, FIR_D) : FIR;
                return <g key={k}><path d={twig.path} fill={shade} stroke={FIR_D} strokeWidth="0.9" strokeLinejoin="round" /><path d={twig.needles} fill="none" stroke={twig.angle > 0.75 ? FIR : FIR_L} strokeWidth="1" strokeLinecap="round" /><path d={twig.rib} fill="none" stroke={twig.angle > 0.5 ? FIR_L : NEEDLE} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" /></g>;
              })}
              {/* string of lights */}
              {i < 5 && (
                <g opacity={soft(t, 20 + i * 3, 32 + i * 3)}>
                  <Line dots={STRINGS[i]} isOpen stroke="#0C3324" width={1.7} />
                  {BULBS[i].map(([x, by], k) => {
                    const on = lit * (0.45 + 0.55 * lamp(t - i * 17 - k * 29, 104));
                    return <g key={k} transform={`translate(${f(x)} ${f(by)})`}><circle cy="2.4" r={3 + on * 2.8} fill={LAMPS[(i + k) % 3]} opacity={on * 0.3} /><rect x="-1.2" y="-1.4" width="2.4" height="2" fill="#0C3324" /><path d="M-1.7 0.6 H1.7 Q2.6 3 0 5.6 Q-2.6 3 -1.7 0.6 Z" fill={blend(on, "#B98A35", LAMPS[(i + k) % 3])} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" /></g>;
                  })}
                </g>
              )}
            </g>
          );
        })}
        {/* ornaments hang plumb from the tips */}
        {HANGING.map(({ whorl, angle, share, ...look }, i) => {
          const [x, y] = onWhorl(whorl, angle, share, -2);
          const p = soft(t, 16 + i * 1.6, 34 + i * 1.6);
          return p > 0 && <g key={i} transform={`translate(${f(MID + x)} ${f(WHORLS[whorl].y + y)}) scale(${f(p)}) rotate(${f(Math.sin(t / 19 + i * 1.7) * 3.4)})`}><Ornament {...look} /></g>;
        })}
        {star > 0 && (
          <g transform={`translate(${MID} 22) scale(${f(star)})`}>
            <path d="M-2.4 7 H2.4 L3.4 15 H-3.4 Z" fill={YELLOW_D} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <Line dots={POINTS} fill={YELLOW} stroke={INK} width={3.4} />
            {POINTS.map((p, i) => <Line key={i} dots={[[0, 0], p, POINTS[(i + 1) % 10]]} fill={i % 2 ? YELLOW_L : i > 1 && i < 7 ? YELLOW_D : YELLOW} opacity={i % 2 ? 0.95 : 1} />)}
            <Line dots={POINTS} stroke={INK} width={2} />
          </g>
        )}
      </g>

      {/* presents; the blue one opens a little, light comes out */}
      {PRESENTS.map((box, i) => {
        const p = soft(t, 18 + i * 4, 36 + i * 4);
        const up = i === 0 ? open * 6.4 : 0;
        const top = floor(box.x + box.w / 2, box.y + box.dp / 2, box.h + 5 + up);
        return p > 0 && (
          <g key={i} {...growFrom(p, floor(box.x + box.w / 2, box.y)[0], floor(box.x + box.w / 2, box.y)[1])}>
            <Line dots={[floor(box.x - 2, box.y - 2), floor(box.x + box.w + 7, box.y - 2), floor(box.x + box.w + 10, box.y + box.dp), floor(box.x, box.y + box.dp)]} fill={INK} opacity={0.24} />
            <Box {...box} />
            {up > 0.05 && <><Line dots={[floor(box.x + 1, box.y + box.dp - 1, box.h), floor(box.x + box.w - 1, box.y + box.dp - 1, box.h), floor(box.x + box.w - 1, box.y + 1, box.h), floor(box.x + 1, box.y + 1, box.h)]} fill="#FFF3C4" stroke={INK} width={1.4} /></>}
            <Box {...box} z={box.h + up} h={5} out={1.4} />
            <Bow at={top} size={box.w / 37} band={box.band} band_d={box.band_d} />
            {i === 0 && up > 0.05 && [0, 1, 2].map((k) => { const q = loop(t + k * 23, 100, 70); const [sx, sy] = floor(box.x + 8 + k * 13, box.y, box.h + 4); return <path key={k} d="M0 -4 Q0.6 -0.6 4 0 Q0.6 0.6 0 4 Q-0.6 0.6 -4 0 Q-0.6 -0.6 0 -4 Z" fill={YELLOW} stroke={INK} strokeWidth="1" strokeLinejoin="round" opacity={puff(q, 0.4) * open} transform={`translate(${f(sx)} ${f(sy - 6 - q * 20)}) scale(${f(0.6 + 0.5 * puff(q, 0.4))})`} />; })}
          </g>
        );
      })}
      {/* a few needles that fell */}
      {[[-40, 4], [-34, 10], [-8, 2], [2, 7], [60, 6], [12, 16]].map(([x, y], i) => { const [nx, ny] = floor(x, y); return <path key={i} d="M-2 0 L2 0.6" stroke={FIR_D} strokeWidth="1.1" strokeLinecap="round" transform={`translate(${f(nx)} ${f(ny)}) rotate(${i * 47})`} opacity={soft(t, 30, 50)} />; })}
    </>
  );
};
