import { during, puff, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, beat, reach } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createTurn, cutTo, linePath, ring } from "./paperShapes";
import { Disc, Mark, Plate, Slab } from "./SolidParts";
import type { Space } from "./solidShapes";

/**
 * Shield: two bent steel halves close, a gold rim runs over the seam, rivets turn in and a round boss screws itself on with
 * the tick. Laurel grows up both sides leaf by leaf. Then it does its job: spiked balls float in from alternating sides and
 * are softly turned away, while a ripple runs over the field and the shield gives a little.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const MINT = "#7ED6A3";
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- outlines: the right half from the top to the point, x from the middle, y from the middle of the boss */
const bow = (a: Dot, b: Dot, c: Dot, parts = 12): Dot[] => Array.from({ length: parts }, (_, i) => { const k = (i + 1) / parts; return [a[0] * (1 - k) ** 2 + 2 * b[0] * k * (1 - k) + c[0] * k * k, a[1] * (1 - k) ** 2 + 2 * b[1] * k * (1 - k) + c[1] * k * k]; });
const halfOf = (wide: number, top: number, shoulder: number, side: number, foot: number): Dot[] => [
  [0, top], ...bow([0, top], [wide * 0.42, shoulder - 2], [wide, shoulder], 10), ...bow([wide, shoulder], [wide, (shoulder + side) / 2], [wide, side], 4), ...bow([wide, side], [wide, side + (foot - side) * 0.6], [0, foot], 18),
];
const RIM = halfOf(63, -82, -61, 0, 88);
const BAND = halfOf(57, -74, -55.6, 0, 80);
const FIELD = halfOf(48.6, -63, -46.6, 0, 69.6);
/** The middle line back up: the halves meet along it. */
const seam = (half: Dot[]): Dot[] => { const [top, foot] = [half[0][1], half[half.length - 1][1]]; return [0.75, 0.5, 0.25].map((k) => [0, top + (foot - top) * k]); };
const CLOSED = { rim: [...RIM, ...seam(RIM)], band: [...BAND, ...seam(BAND)], field: [...FIELD, ...seam(FIELD)] };
/** Chevrons and the light of the forging, cut to the right half of the field. */
const CHEVRONS = [-44, -16, 12, 40].map((y) => cutTo([[0, y], [70, y - 36], [70, y - 24], [0, y + 12]], FIELD));
const RIVETS: Dot[] = [7, 12, 15, 20, 25, 30].map((i) => BAND[Math.min(i, BAND.length - 1)]);
/** The gold band as a face with square ends, so that both halves meet flat at the seam; `p` = how far it is laid on. */
const goldTo = (p: number): Dot[] => {
  const last = 1 + Math.round((BAND.length - 2) * p);
  const side = (by: number) => BAND.slice(0, last + 1).map(([x, y], i): Dot => {
    const [a, b] = [BAND[Math.max(0, i - 1)], BAND[Math.min(BAND.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const isSeam = i === 0 || i === BAND.length - 1;
    return isSeam ? [0, y + (i === 0 ? -by : by) * 1.08] : [x + ((b[1] - a[1]) / long) * by, y - ((b[0] - a[0]) / long) * by];
  });
  return [...side(3.3), ...side(-3.3).reverse()];
};
/** Points between the corners of a shape, so that it bends with the shield. */
const fine = (dots: Dot[]): Dot[] => dots.flatMap((a, i) => { const b = dots[(i + 1) % dots.length]; const parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); return Array.from({ length: parts }, (_, k): Dot => [a[0] + ((b[0] - a[0]) * k) / parts, a[1] + ((b[1] - a[1]) * k) / parts]); });

const TICK: Dot[] = [[-14, 1], [-4, 12], [15, -11]];
const tickTo = (p: number): Dot[] => { const [a, b, c] = TICK; const mix = (u: Dot, v: Dot, k: number): Dot => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]; return p < 0.4 ? [a, mix(a, b, p / 0.4)] : [a, b, mix(b, c, (p - 0.4) / 0.6)]; };

/** One half of the laurel; `m` = -1 left, 1 right. */
const Laurel = ({ t, m }: { t: number; m: number }) => (
  <g transform={`translate(100 98) scale(${m} 1)`} strokeLinejoin="round" strokeLinecap="round">
    {[[INK, 4.6], [GREEN_D, 2.2]].map(([colour, width]) => <path key={colour} d="M4 88 A84 87 0 0 0 76 -37" fill="none" stroke={colour as string} strokeWidth={width} pathLength={1} strokeDasharray="1 2" strokeDashoffset={f(1 - soft(t, 4, 24))} opacity={t > 4.4 ? 1 : 0} />)}
    {Array.from({ length: 10 }, (_, i) => {
      const a = 1.42 - i * 0.2;
      const p = soft(t, 6 + i * 1.1, 17 + i * 1.1);
      const sway = Math.sin(t / 18 + i * 0.7) * 3;
      return p > 0.02 && [-1, 1].map((k) => (
        <g key={`${i}${k}`} transform={`translate(${f(Math.cos(a) * 84)} ${f(Math.sin(a) * 87)}) rotate(${f((a * 180) / Math.PI + k * 38 + sway)}) scale(${f(p * (1.02 - i * 0.035))})`}>
          <path d="M0 0 Q-7.6 -8 -1 -21 Q7 -10 0 0 Z" fill={k < 0 ? GREEN : GREEN_D} stroke={INK} strokeWidth="2" /><path d="M0 -2 Q-0.6 -9 -0.8 -16" fill="none" stroke={k < 0 ? MINT : GREEN} strokeWidth="1.2" /><path d="M-0.4 -7 L-3 -10.4 M-0.6 -10 L2 -13" stroke={k < 0 ? MINT : GREEN} strokeWidth="0.7" />
        </g>
      ));
    })}
    {soft(t, 14, 24) > 0.02 && [[62, 34], [74, 2]].map(([x, y]) => <g key={x} transform={`scale(${f(soft(t, 14, 24))})`}><circle cx={x + 13} cy={y + 8} r="2.8" fill={RED} stroke={INK} strokeWidth="1.5" /><circle cx={x + 12.2} cy={y + 7.2} r="0.8" fill={PAPER} /></g>)}
  </g>
);

export const ShieldObject: Draw = ({ t }) => {
  // whole with its tick after 1.2 s on screen (23 ticks of story), so a short scene shows it too
  const SHUT = 13;
  const gap = reach(t, [0, SHUT], [28, 0]);
  const gold = soft(t, 5, 21);
  const boss = soft(t, 6, 19);
  const tick = soft(t, 13, 23);
  const [FIRST, EVERY, HIT] = [58, 120, 32];
  const round = Math.max(0, Math.floor((t - FIRST) / EVERY));
  const s = round % 2 ? -1 : 1; // the side this ball comes from
  const u = t < FIRST ? -1 : (t - FIRST) % EVERY;
  const recoil = -s * swell((u - HIT + 8) / 40);
  // it slows down in front of the shield as if on a cushion, and drifts off again in an arc
  const [near, away] = [soft(u, 0, HIT), soft(u, HIT - 2, HIT + 44)];
  const [hx, hy] = [100 + s * 46, 58];
  const ball = u < 0 ? null : { x: hx + s * (62 - near * 54 + away * 46), y: hy - 40 + near * 34 - Math.sin(away * Math.PI * 0.62) * 34 };
  const clash = (t - SHUT + 5) / 34;
  const gleam = beat(t, 100, 120, 44);
  const turn = createTurn({ at: [100 + recoil * 1.6, 95], yaw: -9 + Math.sin(t / 40) * 7 + recoil * 3, pitch: 5, roll: recoil * 1.2, far: 520 });
  /** The steel is bent round an upright axis: its sides lie further back. */
  const on: Space = (x, y, z = 0) => turn(x, y, 6 - 0.0042 * x * x + z);
  const mirrored = (dots: Dot[], m: number): Dot[] => (m > 0 ? dots : dots.map(([x, y]) => [-x, y]));
  const turnIn = (dots: Dot[]) => { const a = (1 - boss) * -2.6; const [c, w] = [Math.cos(a) * boss, Math.sin(a) * boss]; return dots.map(([x, y]): Dot => [x * c - y * w, x * w + y * c]); };
  const fieldPath = [-1, 1].map((m) => linePath(mirrored(fine(CLOSED.field), m).map(([x, y]) => on(x, y, 0.4)))).join("");
  return (
    <>
      {[-1, 1].map((m) => <Laurel key={m} t={t} m={m} />)}
      {[-1, 1].map((m) => {
        const half: Space = (x, y, z = 0) => { const [px, py] = on(x, y, z); return [px + m * gap, py]; };
        const shape = (dots: Dot[]) => fine(mirrored(dots, m));
        return (
          <g key={m}>
            <Plate on={half} dots={shape(CLOSED.rim)} back={-8} front={0} fill={m < 0 ? STEEL : "#AEB7C6"} dark={STEEL_D} line={4.8} />
            {/* gold band, laid on from the top to the point */}
            {gold > 0.02 && <Mark on={half} dots={mirrored(goldTo(gold), m)} isClosed fill={m < 0 ? YELLOW : YELLOW_D} stroke={INK} width={2} />}
            {gold > 0.4 && <Mark on={half} dots={mirrored(BAND.slice(1, Math.floor(BAND.length * gold * 0.62)).map(([x, y]): Dot => [x * 0.985, y * 0.985]), m)} stroke={m < 0 ? YELLOW_L : YELLOW} width={1.4} />}
            <Mark on={half} dots={shape(CLOSED.field)} isClosed fill={m < 0 ? BLUE : BLUE_D} stroke={INK} width={3} />
            {CHEVRONS.map((dots, i) => <Mark key={i} on={half} dots={shape(dots)} isClosed fill={m < 0 ? (i % 2 ? "#3B82F5" : BLUE_L) : (i % 2 ? "#1A57C4" : BLUE)} />)}
            <Mark on={half} dots={mirrored(FIELD.map(([x, y]): Dot => [x * 0.93, y * 0.93]).slice(2, 24), m)} stroke={m < 0 ? BLUE_L : BLUE} width={1.4} />
            <Mark on={half} dots={shape(CLOSED.field)} isClosed stroke={INK} width={2.6} />
            {RIVETS.map(([x, y], i) => { const p = soft(t, 7 + i, 17 + i); return p > 0.02 && <g key={y}><Disc on={half} cx={m * x} cy={y} z={0.6} r={3.4 * p} fill={STEEL_D} stroke={INK} width={1.4} /><Disc on={half} cx={m * x} cy={y} z={2} r={2.8 * p} fill={STEEL_L} stroke={INK} width={0.9} /><Mark on={half} z={2} dots={[[m * x - 1.6 * p, y - (1 - p) * 2], [m * x + 1.6 * p, y + (1 - p) * 2]]} stroke={INK} width={0.9} /></g>; })}
          </g>
        );
      })}
      <Own.clipPath id="shield-field"><path d={fieldPath} /></Own.clipPath>
      <Own.g clipPath="url(#shield-field)">
        {/* the touch running across the field in rings */}
        {u >= HIT - 6 && [0, 9, 18].map((lag) => { const life = (u - HIT + 6 - lag) / 52; return life > 0 && life < 1 && <Mark key={lag} on={on} z={0.6} dots={ring(s * 46, -37, 6 + life * 92, 48)} isClosed stroke={PAPER} width={6 * (1 - life) + 0.6} opacity={0.75 * puff(life, 0.3)} />; })}
        {gleam > 0 && <Mark on={on} z={0.6} dots={fine([[-88 + gleam * 190, -80], [-70 + gleam * 190, -80], [-112 + gleam * 190, 80], [-130 + gleam * 190, 80]])} isClosed fill={PAPER} opacity={0.28} />}
      </Own.g>
      {/* light along the seam when the halves meet */}
      {clash > 0 && clash < 1 && [22, 50, 80, 112, 144, 172].map((y, i) => [-1, 1].map((m) => <path key={`${y}${m}`} d={`M${f(100 + m * (6 + clash * 22))} ${f(y + (i - 2.5) * clash * 5)} l${f(m * 13 * (1 - clash))} ${(i - 2.5) * 2}`} stroke={YELLOW} strokeWidth={f(5 * puff(clash, 0.4))} strokeLinecap="round" />))}
      {/* the boss, screwed on */}
      {boss > 0.02 && (
        <>
          <Mark on={on} z={0.6} dots={ring(3, 5, 38 * boss, 44)} isClosed fill={INK} opacity={0.28} />
          <Slab on={(x, y, z = 0) => turn(x, y, 6 + z)} dots={ring(0, 0, 37 * boss, 60)} back={0} front={7} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={2.6}>
            <Mark on={turn} z={13} dots={ring(0, 0, 33.6 * boss, 60).slice(31, 44)} stroke={YELLOW_L} width={2} />
            {Array.from({ length: 28 }, (_, i) => { const a = (i * Math.PI) / 14; return <Mark key={i} on={turn} z={13} dots={turnIn([[Math.cos(a) * 32.4, Math.sin(a) * 32.4], [Math.cos(a) * 35, Math.sin(a) * 35]])} stroke={INK} width={1.5} />; })}
          </Slab>
          <Slab on={turn} dots={ring(0, 0, 28.6 * boss, 56)} back={13} front={17} fill="#DCE3EE" dark="#A3ADBE" light={PAPER} face={PAPER} line={2.2}>
            <Mark on={turn} z={17} dots={ring(0, 0, 24.4 * boss, 48).slice(4, 21)} stroke="#D5DCE8" width={3} />
            {tick > 0.03 && <><Mark on={turn} z={17} dots={tickTo(tick)} stroke={INK} width={12.6} /><Mark on={turn} z={17} dots={tickTo(tick)} stroke={GREEN} width={7.4} /><Mark on={turn} z={17} dots={tickTo(tick).slice(-2).map(([x, y]): Dot => [x - 0.6, y - 1.4])} stroke={MINT} width={1.4} /></>}
          </Slab>
        </>
      )}
      {/* ribbon that ties the laurel */}
      {soft(t, 14, 26) > 0.02 && <g transform={`translate(100 184) scale(${f(soft(t, 14, 26))})`} strokeLinejoin="round"><path d="M-3 0 Q-14 -8 -20 -2 Q-16 5 -3 2 Z M3 0 Q14 -8 20 -2 Q16 5 3 2 Z" fill={RED} stroke={INK} strokeWidth="2.2" /><path d="M-6 1 Q-12 3.4 -16 0" fill="none" stroke={RED_D} strokeWidth="1.6" /><path d="M-4 -3 H4 V4 H-4 Z" fill={RED} stroke={INK} strokeWidth="2" /></g>}
      {/* the attack */}
      {u >= HIT - 4 && u < HIT + 30 && [-70, -35, 0, 35, 70].map((a) => { const p = soft(u, HIT - 4, HIT + 30); return <path key={a} d={`M${f(8 + p * 12)} 0 H${f(17 + p * 15)}`} stroke={INK} strokeWidth={f(3.5 * puff((u - HIT + 4) / 34, 0.35))} strokeLinecap="round" transform={`translate(${hx} ${hy}) scale(${s} 1) rotate(${a - 25})`} />; })}
      {ball && u < HIT + 44 && (
        <g transform={`translate(${f(ball.x)} ${f(ball.y)}) scale(${f(during(u, 0, HIT + 42, 12, 16))})`} strokeLinejoin="round">
          <g transform={`rotate(${f(u * 4 * -s)})`}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M-3.8 -7 L0 -15.4 L3.8 -7 Z" fill={STEEL} stroke={INK} strokeWidth="1.8" /><path d="M0.6 -7.4 L0.4 -13 L2.8 -7.4 Z" fill={STEEL_D} /></g>)}</g>
          <circle r="9" fill={RED} stroke={INK} strokeWidth="2.6" /><path d="M3 -7 A7.6 7.6 0 0 1 -3 7 Q6 5 3 -7 Z" fill={RED_D} /><path d="M-5 -2 Q-4 -5 -1 -5.6" fill="none" stroke="#FF8A8F" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </>
  );
};
