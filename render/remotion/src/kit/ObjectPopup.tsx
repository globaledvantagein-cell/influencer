import { blend, puff, soft } from "./calm";
import { type Draw, INK, PAPER, o } from "./objectStyle";
import { LOOP, PAGE, type V3, foldOf, glueOf, lagAt, openAt, pageOf, part, pullAt, yawAt } from "./popupMotion";
import { Own } from "./ownIds";

/**
 * A pop-up book opens and a small German old town stands up out of the page: hills with the town wall, church, two rows
 * of houses, town gate, trees and fountain; a tram on a pull strip, windows that light up. All parts are stiff paper with
 * white backs and white cut edges; where they stand follows only from how far the book is open (popupMotion.ts).
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z`;
const [BASE, HIGH, DEEP] = [146, 0.866, 0.5];
const plus = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/* what is printed on the plates: x = way from the fold, y = down; the left plate shows the same, mirrored */
const Edge = ({ d, fill }: { d: string; fill: string }) => <><path d={d} fill={PAPER} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" /><path d={d} fill={fill} stroke={PAPER} strokeWidth="1.3" strokeLinejoin="round" /></>;
const Panes = ({ at, lit, w = 3, h = 4 }: { at: P2[]; lit: number; w?: number; h?: number }) => <>{at.map(([x, y], i) => <g key={i}><path d={`M${x} ${y} h${w} v${h} h${-w} Z`} fill="#6F8FB5" stroke={INK} strokeWidth="0.8" />{lit > 0.01 && <path d={`M${x} ${y} h${w} v${h} h${-w} Z`} fill="#FFD75E" opacity={Math.min(1, Math.max(0, lit * 3 - (i % 3)))} />}</g>)}</>;
const Hills = () => <><Edge d="M0 2 V-24 Q12 -33 25 -27 Q38 -37 52 -28 Q62 -32 70 -22 V2 Z" fill="#8CC79A" /><path d="M0 2 V-13 H70 V2 Z" fill="#C9BFAE" stroke={INK} strokeWidth="1" /><path d={range(9).map((i) => `M${2 + i * 7.8} -13 v-3 h4 v3`).join("")} fill="#C9BFAE" stroke={INK} strokeWidth="1" /><path d="M0 -8 H70 M0 -3 H70" stroke="#A99E8A" strokeWidth="0.8" />{[24, 56].map((x) => <g key={x}><path d={`M${x} 2 V-21 h9 V2 Z`} fill="#DCD2C0" stroke={INK} strokeWidth="1.1" /><path d={`M${x - 1.6} -21 L${x + 4.5} -31 L${x + 10.6} -21 Z`} fill="#C4513B" stroke={INK} strokeWidth="1.1" /><path d={`M${x + 3.4} -15 h2.4 v5 h-2.4 Z`} fill={INK} /></g>)}</>;
const Church = ({ lit }: { lit: number }) => <><Edge d="M0 2 V-79 L2.4 -72 L12.6 -45 H10.6 V-22 L26 -15 V2 Z" fill="#F1E5CF" /><path d="M0 -78 L12 -45.4 H0 Z" fill="#56718A" stroke={INK} strokeWidth="1.1" /><path d="M10.6 -21.6 L25.4 -14.8 V-9 L10.6 -14 Z" fill="#8E4436" stroke={INK} strokeWidth="1" /><path d="M0 -44 H10.6 M0 -26 H10.6 M0 -8 H25" stroke="#CDBE9F" strokeWidth="1" /><path d="M0 -42 A5.4 5.4 0 0 1 0 -31.2" fill={PAPER} stroke={INK} strokeWidth="1.1" /><path d="M0 -36.6 L3 -38.6" stroke={INK} strokeWidth="1" /><path d="M0 2 V-7 Q4 -7 4 -2 V2 Z" fill="#7A4A2A" stroke={INK} strokeWidth="1" /><Panes at={[[3, -23], [14, -11], [20, -9]]} lit={lit} w={2.6} h={5} /></>;
const Row = ({ lit }: { lit: number }) => <><Edge d="M13 2 V-25 L21.5 -37 L30 -25 V-28 L38.5 -42 L47 -28 V-22 L55 -33 L63 -22 V2 Z" fill="#F6D9A8" /><path d="M13 2 V-25 H30 V2 Z" fill="#FFF6E6" stroke={INK} strokeWidth="1.1" /><path d="M30 2 V-28 H47 V2 Z" fill="#F3C6A5" stroke={INK} strokeWidth="1.1" /><path d="M47 2 V-22 H63 V2 Z" fill="#DCE8F2" stroke={INK} strokeWidth="1.1" />{[[13, 30, 25, 37, "#C4513B"], [30, 47, 28, 42, "#A8432F"], [47, 63, 22, 33, "#C4513B"]].map(([a, b, h, top, c]) => <path key={a} d={`M${a} ${-h} L${(Number(a) + Number(b)) / 2} ${-Number(top) + 0.6} L${b} ${-h} Z`} fill={c as string} stroke={INK} strokeWidth="1.1" />)}<path d="M13 -12 H30 M21.5 -25 V0 M13 -12 L21.5 -25 L30 -12 M47 -11 H63 M55 -22 V0" fill="none" stroke="#6B3F22" strokeWidth="1.3" /><Panes at={[[15.6, -21], [24.6, -21], [33, -24], [40.6, -24], [33, -15], [40.6, -15], [49.6, -19], [57.4, -19], [15.6, -8], [57.4, -8]]} lit={lit} /><path d="M36.6 2 V-6 H41 V2 Z M49.4 2 V-6 H53.4 V2 Z M23.6 2 V-6 H27.6 V2 Z" fill="#7A4A2A" stroke={INK} strokeWidth="0.9" /></>;
const Gate = ({ lit }: { lit: number }) => <><Edge d="M0 -13 V-27 H9 V-31 H11.4 L17.6 -43 L24 -31 V2 H8.6 V-6 Q8.6 -13 0 -13 Z" fill="#DCC9A6" /><path d="M9.6 -30.4 L17.6 -43 L25.4 -30.4 Z" fill="#56718A" stroke={INK} strokeWidth="1.1" /><path d="M0 -27 V-31 h3 v4 h3 v-4 h3.4 v4" fill="#DCC9A6" stroke={INK} strokeWidth="1" /><path d="M0 -13 Q8.6 -13 8.6 -6 V2" fill="none" stroke={INK} strokeWidth="1.3" /><path d="M11.4 -18 H24 M11.4 -8 H24" stroke="#B8A47E" strokeWidth="1" /><Panes at={[[15.4, -27], [15.4, -15]]} lit={lit} w={3.6} h={5} /></>;
const Green = () => <><Edge d="M0 1 V-13 Q5 -13 5 -8 H13 V-4 H16 V-9 C10 -11 11 -20 17 -20 C18 -27 29 -27 29 -19 C35 -18 34 -9 27 -9 V-4 H42 V-8 C37 -10 38 -17 43 -17 C45 -22 53 -20 52 -14 C56 -12 53 -7 49 -8 V1 Z" fill="#6DB57E" /><path d="M0 1 V-5 H13 V1 Z" fill="#C9BFAE" stroke={INK} strokeWidth="1" /><path d="M0 -5 V-13 Q5 -13 5 -8 M0 -10 Q9 -12 9.4 -5" fill="none" stroke="#5FA8EE" strokeWidth="1.8" /><path d="M21 1 V-10 M46 1 V-8" stroke="#7A4A2A" strokeWidth="2.4" />{[[18, -15], [25, -17], [27, -12], [45, -13], [49, -12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" fill="#A9D99B" />)}<path d="M13 1 V-3 H54 V1 Z" fill="#4F9B62" stroke={INK} strokeWidth="0.9" /></>;

export const PopupObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const s = Math.max(0, t) % LOOP;
  const open = openAt(s);
  const yaw = (yawAt(s) * Math.PI) / 180;
  const lit = part(s, 196, 226) * (1 - part(s, 292, 304));
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  /** Picture of a point; `far` grows away from us. */
  const see = (p: V3) => { const [x, y] = [p[0] * cy - p[1] * sy, p[0] * sy + p[1] * cy]; return { p: [100 + x, BASE - p[2] * HIGH - y * DEEP + 20 * (1 - open / 180)] as P2, far: y * HIGH - p[2] * DEEP }; };
  const matrix = (at: V3, e: V3, c: V3) => { const [a, b, d] = [see(at).p, see(plus(at, e, 1)).p, see(plus(at, c, 1)).p]; const m = [b[0] - a[0], b[1] - a[1], -(d[0] - a[0]), -(d[1] - a[1]), a[0], a[1]]; return { css: `matrix(${m.map((v) => v.toFixed(4)).join(" ")})`, det: m[0] * m[3] - m[1] * m[2] }; };

  /* pages and covers */
  const Leaf = ({ side }: { side: 1 | -1 }) => {
    const p = pageOf(open, side);
    const n: V3 = [side * p[2], 0, -Math.abs(p[0])]; // outwards, away from the inside
    const corner = (w: number, y: number, out: number): V3 => plus(plus([0, y, 0], p, w), n, out);
    const quad = (w: number, f: number, b: number, out: number) => poly([corner(0, f, out), corner(w, f, out), corner(w, b, out), corner(0, b, out)].map((q) => see(q).p));
    const inside = matrix([0, 0, 0], [p[0], p[1], p[2]], [0, 1, 0]);
    const seesInside = inside.det * side > 0;
    const { w, front, back: far } = PAGE;
    const rim = poly([corner(0, front, 0), corner(w, front, 0), corner(w, front, 5.4), corner(0, front, 5.4)].map((q) => see(q).p));
    const cover = <g {...line}><path d={quad(w + 3.6, front - 3.4, far + 3.4, 6.4)} fill="#1F5FC8" strokeWidth="3.4" /><path d={poly([corner(0, front - 3.4, 4.2), corner(w + 3.6, front - 3.4, 4.2), corner(w + 3.6, front - 3.4, 7), corner(0, front - 3.4, 7)].map((q) => see(q).p))} fill="#174A9E" strokeWidth="2.6" /></g>;
    const block = <g {...line}><path d={quad(w, front, far, 1.6)} fill="#F4F1EA" strokeWidth="2.4" /><path d={rim} fill="#F4F1EA" strokeWidth="2" /><path d={range(3).map((i) => { const [a, b] = [see(corner(1, front, 1.2 + i * 1.3)).p, see(corner(w - 1, front, 1.2 + i * 1.3)).p]; return `M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`; }).join("")} stroke="#B9C2D2" strokeWidth="0.9" /></g>;
    if (!seesInside) { const q = matrix(corner(0, 0, 6.6), [p[0], p[1], p[2]], [0, 1, 0]); return <g>{block}{cover}<g transform={q.css}><path d="M9 -48 H76 V48 H9 Z M13 -44 H72 V44 H13 Z" fill="none" stroke="#FFC53D" strokeWidth="1.4" /><path d="M42 0 l10 -13 l10 13 v15 h-20 Z M20 15 v-9 h7 v-6 h8 v6 h7 v9 Z" fill="none" stroke="#FFC53D" strokeWidth="1.8" strokeLinejoin="round" transform="rotate(90 42 0)" /></g></g>; }
    return (
      <g>{cover}{block}<path d={quad(w, front, far, 0)} fill="#BFE0B4" {...line} strokeWidth="2.4" />
        <g transform={inside.css} strokeLinecap="round"><path d="M0 58 H84 V26 Q60 20 40 27 T0 22 Z" fill="#8CC79A" /><path d="M0 28 Q34 22 40 0 T30 -34 Q26 -44 30 -58 H0 Z" fill="#E3D8C4" /><g fill="none" stroke="#CBBCA0" strokeWidth="0.9">{range(6).map((i) => <path key={i} d={`M2 ${-50 + i * 13} q4 -3 8 0 t8 0 t8 0`} />)}</g><path d={`M${side > 0 ? 58 : 66} 58 Q50 30 64 8 T54 -58`} fill="none" stroke="#5FA8EE" strokeWidth="9" /><path d={`M${side > 0 ? 58 : 66} 58 Q50 30 64 8 T54 -58`} fill="none" stroke="#A9D2F7" strokeWidth="2" /><path d="M0 -42 H84" stroke="#8E99AB" strokeWidth="3" /><path d="M0 -42 H84" stroke="#F4F1EA" strokeWidth="0.8" strokeDasharray="3 3" /></g>
        {/* darker near the gutter, where the pages bend down */}
        <path d={quad(9, front, far, 0)} fill={INK} opacity="0.1" />
      </g>
    );
  };
  const order = ([1, -1] as const).map((side) => { const p = pageOf(open, side); const m = matrix([0, 0, 0], [p[0], p[1], p[2]], [0, 1, 0]); return { side, far: see(plus([0, 0, 0], p, PAGE.w / 2)).far, isOutside: m.det * side <= 0 }; }).sort((a, b) => b.far - a.far);

  /* V-folds from back to front */
  const FOLDS: { y: number; al: number; wide: number; high: number; art: React.ReactNode; tip: number }[] = [
    { y: 42, al: 80, wide: 70, high: 36, art: <Hills />, tip: 0.2 }, { y: 27, al: 62, wide: 26, high: 79, art: <Church lit={lit} />, tip: 1 }, { y: 8, al: 74, wide: 63, high: 42, art: <Row lit={lit} />, tip: 0.5 }, { y: -12, al: 62, wide: 25, high: 43, art: <Gate lit={lit} />, tip: 0.6 }, { y: -30, al: 66, wide: 54, high: 26, art: <Green />, tip: 0.4 },
  ];
  const isShut = open < 3;
  const shade = part(s, 118, 158) * (1 - part(s, 304, 324));
  const Fold = ({ f }: { f: (typeof FOLDS)[number] }) => {
    const at: V3 = [0, f.y, 0];
    const lag = (lagAt(s) * f.tip * Math.PI) / 180;
    const c0 = foldOf(f.al, open);
    const c: V3 = [0, c0[1] * Math.cos(lag) - c0[2] * Math.sin(lag), c0[2] * Math.cos(lag) + c0[1] * Math.sin(lag)];
    const sides = ([1, -1] as const).map((side) => { const e = glueOf(f.al, open, side); return { side, m: matrix(at, e, c), far: see(plus(plus(at, e, f.wide / 2), c, f.high / 3)).far }; }).sort((a, b) => b.far - a.far);
    return <g>{sides.map(({ side, m }) => { const isFront = m.det * side > 0; return <g key={side} transform={m.css}><Own.g filter={isFront ? undefined : "url(#popup-back)"}>{f.art}</Own.g>{side < 0 && isFront && <path d={`M0 2 V${-f.high + 2}`} stroke={INK} strokeWidth="1" opacity="0.35" />}</g>; })}</g>;
  };
  const shadow = (f: (typeof FOLDS)[number]) => ([1, -1] as const).map((side) => { const e = glueOf(f.al, open, side); const c = foldOf(f.al, open); const q = (w: number, v: number): V3 => { const p = plus(plus([0, f.y, 0], e, w), c, v); return [p[0] + p[2] * 0.42, p[1] + p[2] * 0.3, 0]; }; return poly([q(0, 0), q(f.wide, 0), q(f.wide, f.high * 0.45), q(f.wide * 0.3, f.high * 0.8), q(0, f.high * 0.9)].map((v) => see(v).p)); }).join("");
  const pull = pullAt(open);
  const tram = ((): React.ReactNode => { if (pull < 0.02) return null; const a = (pull * Math.PI) / 2; const x = -58 + 104 * part(s, 176, 286); const m = matrix([x, -47, 0], [1, 0, 0], [0, -Math.cos(a), Math.sin(a)]); return <g transform={m.css} opacity={soft(pull, 0.02, 0.25)} {...line}><path d="M-15 0 V-11 Q-15 -14.4 -11.6 -14.4 H11.6 Q15 -14.4 15 -11 V0 Z" fill={PAPER} strokeWidth="2.6" /><path d="M-13.6 -1.4 V-11 Q-13.6 -13 -11 -13 H11 Q13.6 -13 13.6 -11 V-1.4 Z" fill="#E5484D" strokeWidth="1" /><path d="M-12 -11 H12 V-6 H-12 Z" fill={blend(lit, "#BFDCFB", "#FFE08A")} strokeWidth="1" /><path d="M-6 -11 V-6 M0 -11 V-6 M6 -11 V-6" strokeWidth="0.9" /><path d="M-13 -3.4 H13" stroke={PAPER} strokeWidth="1" />{[-8.4, 8.4].map((q) => <circle key={q} cx={q} cy="-0.6" r="2" fill="#33373F" strokeWidth="0.9" />)}</g>; })();
  const near = order.filter((q) => q.isOutside);
  const sunUp = part(s, 168, 200) - part(s, 288, 304);
  return (
    <g opacity={soft(t, 0, 14)} transform={`translate(0 ${((1 - up) * 44).toFixed(2)})`}>
      <defs><Own.filter id="popup-back"><feColorMatrix type="matrix" values="0.1 0.2 0.06 0 0.62 0.1 0.2 0.06 0 0.61 0.1 0.2 0.06 0 0.57 0 0 0 1 0" /></Own.filter></defs>
      {/* table */}
      <path d="M2 184 H198" {...o} strokeWidth={4.6} />
      {/* paper sun on a wheel behind the hills */}
      {sunUp > 0.01 && <g transform={`translate(148 ${(88 - 40 * sunUp).toFixed(2)})`} {...line} opacity={Math.min(1, sunUp * 3)}><g transform={`rotate(${s * 0.7})`}>{range(10).map((i) => <path key={i} d="M-2.6 -13 L0 -20 L2.6 -13 Z" fill="#FFC53D" strokeWidth="1.5" transform={`rotate(${i * 36})`} />)}</g><circle r="12.4" fill={PAPER} strokeWidth="2.6" /><circle r="10.6" fill="#FFD75E" strokeWidth="1" /></g>}
      {order.filter((q) => !q.isOutside).map((q) => <Leaf key={q.side} side={q.side} />)}
      {shade > 0.01 && <path d={FOLDS.map(shadow).join("")} fill="#274A38" opacity={(0.2 * shade).toFixed(3)} />}
      {!isShut && FOLDS.map((f) => <Fold key={f.y} f={f} />)}
      {tram}
      {near.map((q) => <Leaf key={q.side} side={q.side} />)}
      {/* weather cock on the church, the last thing that flips up */}
      {(() => { const k = part(s, 146, 166) * (1 - part(s, 300, 310)); if (k < 0.02) return null; const c = foldOf(62, open); const [x, y] = see(plus([0, 27, 0], c, 78)).p; return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(k * Math.cos(s / 24)).toFixed(3)} ${k.toFixed(3)})`} {...line}><path d="M0 0 V-6" strokeWidth="1.5" /><path d="M-6 -7 C-6.6 -12 -3.6 -12 -2.8 -9.4 C0 -8.6 2 -9.4 2.8 -13 L6 -11.6 L4 -9.6 C3.6 -5.6 -1 -4 -3.6 -5.6 Z" fill="#FFC53D" strokeWidth="1.3" /></g>; })()}
      {/* a little paper dust when it is open */}
      {s > 146 && s < 200 && range(9).map((i) => { const k = (s - 146) / 54; const a = Math.PI * (0.1 + 0.8 * (i / 8)); return <path key={i} d="M-1.6 -1 h3.2 v2 h-3.2 Z" fill={["#FFC53D", "#E5484D", "#5CA0F2"][i % 3]} stroke={INK} strokeWidth="0.7" transform={`translate(${(100 + Math.cos(a) * (40 + 44 * k)).toFixed(2)} ${(118 - Math.sin(a) * (30 + 62 * k) + 26 * k * k).toFixed(2)}) rotate(${i * 40 + s * 3})`} opacity={puff(k)} />; })}
    </g>
  );
};
