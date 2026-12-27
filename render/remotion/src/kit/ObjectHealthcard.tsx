import { type Draw, GREEN, GREY, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, reach } from "./objectStyle";
import { blend, lamp, loop, puff, soft } from "./calm";
import { swell } from "./motion";
import { ContactChip, PhotoField, PrintedLines, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, cutTo, linePath, roundRect, straight } from "./paperShapes";

/**
 * Health card at the doctor's: an ID-1 card with photo field at the upper right and the contact chip at the lower left goes into the
 * slot of a table reader, chip first. The slot light turns from amber to green, a pulse runs over the screen, "GÜLTIG"
 * (valid) appears. The reader stands on rubber feet, its cable goes off behind it. Layout of the card invented.
 */
const TEAL = "#2FA7A0";
const TEAL_D = "#1F7F7A";
const TEAL_L = "#8FD8D2";
const NAVY = "#16264A";
const LINE = "#2A4175";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const STEEL_L = "#E6EAF1";
const plain: Place = (u, v) => [u, v];
const [CW, CH] = [116, 73.2];
const card = roundRect(0, 0, CW, CH, 6, 7);
const wave = (from: number, swing: number): Dot[] => Array.from({ length: 25 }, (_, i): Dot => [(i / 24) * CW, from + Math.sin((i / 24) * 4.4 + 0.5) * swing]);
const HEART = "M0 8 C-13 -1 -8 -10 0 -4.4 C8 -10 13 -1 0 8 Z";

const Card = ({ on, t }: { on: Place; t: number }) => (
  <>
    <Shape on={on} dots={card} fill={PAPER} stroke={INK} width={5} />
    <Shape on={on} dots={card} fill={PAPER} />
    <Shape on={on} dots={[[0, 0], [CW, 0], ...wave(33, 4).reverse()]} within={card} fill={TEAL_L} />
    <Shape on={on} dots={[[0, 0], [CW, 0], ...wave(28, 4).reverse()]} within={card} fill={TEAL} />
    <Shape on={on} dots={cutTo([[84, 0], [CW, 0], ...wave(28, 4).reverse().slice(0, 9)], card)} fill={TEAL_D} />
    <Words on={on} u={9} v={13.4} size={9.4} fill={PAPER} length={56}>GESUNDHEITSKARTE</Words>
    <PrintedLines on={on} lines={[[9.4, 19.4, 34]]} stroke={TEAL_L} width={1.8} />
    <PhotoField on={on} u={81} v={8} width={26} height={33} t={t} radius={2} line={2.2} />
    <ContactChip on={on} u={9} v={41} width={25} height={20} line={2.2} />
    <PrintedLines on={on} lines={[[42, 39.6, 14], [42, 50.4, 18]]} stroke={GREY} width={1.4} />
    <PrintedLines on={on} lines={[[42, 44.4, 31], [42, 55.2, 26], [81, 50, 26], [81, 56, 18]]} stroke={INK} width={2.4} />
    <Shape on={on} dots={card} stroke={INK} width={5} />
  </>
);

/** The reader's front: a trapezium with round corners. */
const front: Dot[] = (() => {
  const corners: [Dot, number][] = [[[28, 95], 9], [[172, 95], 9], [[181, 180], 8], [[19, 180], 8]];
  return corners.flatMap(([corner, r], i) => {
    const [before, after] = [corners[(i + 3) % 4][0], corners[(i + 1) % 4][0]];
    const toward = (to: Dot): Dot => { const long = Math.hypot(to[0] - corner[0], to[1] - corner[1]); return [corner[0] + ((to[0] - corner[0]) / long) * r, corner[1] + ((to[1] - corner[1]) / long) * r]; };
    const [a, b] = [toward(before), toward(after)];
    return Array.from({ length: 8 }, (_, k): Dot => { const p = k / 7; return [(1 - p) ** 2 * a[0] + 2 * p * (1 - p) * corner[0] + p * p * b[0], (1 - p) ** 2 * a[1] + 2 * p * (1 - p) * corner[1] + p * p * b[1]]; });
  });
})();
const PULSE_LINE: Dot[] = [[41, 131], [59, 131], [64, 123], [70, 141], [78, 114], [85, 137], [89, 131], [121, 131]];
/** The pulse line up to `share` of its width. */
const pulseUpTo = (share: number): Dot[] => {
  const end = 41 + 80 * share;
  const dots: Dot[] = [PULSE_LINE[0]];
  for (let i = 1; i < PULSE_LINE.length; i++) {
    const [a, b] = [PULSE_LINE[i - 1], PULSE_LINE[i]];
    if (b[0] <= end) { dots.push(b); continue; }
    if (a[0] < end) dots.push([end, a[1] + ((b[1] - a[1]) * (end - a[0])) / (b[0] - a[0])]);
    break;
  }
  return dots;
};

export const HealthcardObject: Draw = ({ t }) => {
  const IN = 42;
  const down = reach(t, [4, IN], [0, 45]);
  const lean = (1 - soft(t, 0, 24)) * -7;
  const read = soft(t, IN - 4, IN + 12); // the reader has seen the card
  const ok = soft(t, 80, 96);
  const line = 1 - soft(t, 70, 80); // the pulse is gone before the answer comes
  const PULSE = 68;
  const run = loop(t, IN, PULSE);
  const throb = (at: number) => swell((run * PULSE - at) / 22);
  const thump = 1 + throb(14) * 0.08 + throb(28) * 0.05;
  const light = blend(read, blend(lamp(t, 36), YELLOW, YELLOW_D), GREEN);
  const [s, c] = [Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
  const on: Place = (u, v) => { const [x, y] = [u - CW / 2, v - CH]; return [100 + x * c - y * s, 7 + down + CH + x * s + y * c]; };
  const trace = Math.min(1, Math.max(0, (t - IN) / 30)); // the pulse crosses the whole screen before it goes out
  const head = pulseUpTo(trace).slice(-1)[0];
  return (
    <>
      <path d="M179 170 Q190 168 188.6 157 Q187 148 193 143" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M179 170 Q190 168 188.6 157 Q187 148 193 143" fill="none" stroke="#5E6878" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M5 186.4 H195" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* throat of the slot behind the card, the card, then the reader in front of its lower part */}
      <path d="M36 97 V92 Q36 88.4 40 88.4 H160 Q164 88.4 164 92 V97 Z" fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <Card on={on} t={t} />
      {[34, 150].map((x) => <path key={x} d={`M${x} 178 h16 v5.4 h-16 Z`} fill="#5E6878" stroke={INK} strokeWidth="3" strokeLinejoin="round" />)}
      <path d={linePath(front)} fill={STEEL} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d={linePath(cutTo(front, [[162, 90], [185, 90], [185, 185], [170, 185]]))} fill={STEEL_D} />
      <path d={linePath(cutTo(front, [[0, 171], [200, 171], [200, 185], [0, 185]]))} fill={INK} opacity="0.1" />
      <path d={linePath(front)} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M31.4 118 L33 106 Q33.6 103.4 36.4 103.4 H58" fill="none" stroke={STEEL_L} strokeWidth="2.8" strokeLinecap="round" />
      {/* lip of the slot with its light */}
      <rect x="33" y="91" width="134" height="8.4" rx="4.2" fill="#39404F" stroke={INK} strokeWidth="3.6" />
      <path d="M41 95.2 H159" stroke={light} strokeWidth="2.6" strokeLinecap="round" />
      {/* screen in its frame */}
      <rect x="36.4" y="106.6" width="89" height="49" rx="5.4" fill="#39404F" stroke={INK} strokeWidth="2.8" />
      <rect x="40" y="110.2" width="81.8" height="41.8" rx="2.4" fill={NAVY} />
      {[119, 127, 135, 143].map((y) => <path key={y} d={`M40.6 ${y} H121.2`} stroke={LINE} strokeWidth="0.9" />)}
      {trace > 0 && ok < 1 && <Stroke on={plain} dots={pulseUpTo(trace)} stroke="#7ED6A3" width={2.8} opacity={line} />}
      {trace > 0 && trace < 1 && <circle cx={head[0]} cy={head[1]} r={(2.8 * puff(trace, 0.12)).toFixed(2)} fill={PAPER} />}
      {read < 1 && (
        <g opacity={1 - read}>
          <Words on={plain} u={81} v={129} size={10.6} anchor="middle" fill={PAPER} spacing={0.6}>KARTE STECKEN</Words>
          {[0, 1, 2].map((i) => <circle key={i} cx={71 + i * 10} cy="139" r="2.5" fill={blend(swell(((t / 42 + 1 - i / 3) % 1) * 1.5), LINE, YELLOW)} />)}
        </g>
      )}
      {ok > 0.02 && (
        <g opacity={Math.min(1, ok * 2)}>
          <g transform={`translate(57 131) scale(${(0.2 + 0.8 * ok).toFixed(4)})`}>
            <circle r="12.4" fill={GREEN} stroke={INK} strokeWidth="2.4" />
            <path d="M-5.4 0.4 L-1.6 4.4 L6 -4.6" fill="none" stroke={PAPER} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - soft(t, 88, 104)} />
          </g>
          <Words on={plain} u={74.6} v={136} size={14.6} fill="#7ED6A3" length={39}>GÜLTIG</Words>
        </g>
      )}
      {/* keypad: ten figures, stop and confirm */}
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((key, i) => (
        <g key={key} transform={`translate(${131.2 + (i % 3) * 12.2} ${106.4 + Math.floor(i / 3) * 11.6})`}>
          <rect y="1.2" width="9.2" height="7.4" rx="1.9" fill={GREY} stroke={INK} strokeWidth="1.5" />
          <rect width="9.2" height="7.4" rx="1.9" fill={PAPER} stroke={INK} strokeWidth="1.5" />
          <text x="4.6" y="6" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="6.4" fill={INK}>{key}</text>
        </g>
      ))}
      <rect x="131.2" y="142" width="15.2" height="9.8" rx="2.4" fill={RED} stroke={INK} strokeWidth="1.8" />
      <path d="M136.7 144.7 l4.4 4.4 m0 -4.4 l-4.4 4.4" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" />
      <rect x="149.6" y="142" width="15.2" height="9.8" rx="2.4" fill={blend(swell((t - IN - 20) / 30), GREEN, "#7ED6A3")} stroke={INK} strokeWidth="1.8" />
      <path d="M154.6 146.9 l2 2.2 l3.8 -4.4" fill="none" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      {/* heart that beats, two lines, a grille */}
      <g transform="translate(50 166.6)">
        {run > 0 && <path d={HEART} fill="none" stroke={RED} strokeWidth="1.5" opacity={puff(run, 0.3) * 0.8} transform={`scale(${(1 + run * 0.36).toFixed(4)})`} />}
        <g transform={`scale(${(thump * 0.92).toFixed(4)})`}>
          <path d={HEART} fill={RED} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M3.4 -5.2 C8 -5.6 9 -0.6 0.6 6 C5.4 0.6 5.4 -3 3.4 -5.2 Z" fill={RED_D} /><path d="M-6.2 -2.4 Q-5.6 -4.8 -3.4 -4.8" fill="none" stroke="#FF8A8F" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </g>
      <path d="M68 164 h40 M68 170 h26" stroke={STEEL_D} strokeWidth="2.6" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={linePath(straight([136 + i * 5.6, 161], [137 + i * 5.6, 171], 1), true)} stroke="#5E6878" strokeWidth="1.8" strokeLinecap="round" />)}
    </>
  );
};
