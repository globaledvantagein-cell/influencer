import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { FACES, FOLDS, LAUNCH, type P2, type Piece, REST, STEPS, TOUCH, type V3, airAt, bankAt, bookAt, foldAt, keel, loadAt, middleAt, noseAt, part, place, pullAt, viewAt, wingsAt } from "./paperMotion";

/**
 * A CV folds itself into a paper plane, is shot off a desk by a rubber band, nearly stalls over the roofs, dives, pulls
 * out and lands on the window sill of an office. Every piece of paper knows its place on the sheet, so the printed side
 * and the blank side stay true through all folds and in the air (paperMotion.ts).
 */
const [L, T, W, H] = [8, 8, 184, 184];
const M = 40; // units per metre of the way
const PLANE_X = 82;
const HIGH = (h: number) => 158 - h * 41;
const BLANK = "#D3E3F8";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const RAD = Math.PI / 180;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z`;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };

/** What is printed on the sheet, in millimetres: a CV without any real data. */
const Print = () => (
  <g strokeLinecap="round">
    <rect x="-105" y="0" width="210" height="58" fill="#1F6FEB" /><rect x="-88" y="14" width="30" height="30" rx="4" fill={PAPER} /><path d="M-80 36 v-9 h14 v9 Z M-76 27 v-5 h6 v5" fill="none" stroke="#1F6FEB" strokeWidth="3" /><path d="M-46 23 H34" stroke={PAPER} strokeWidth="8" /><path d="M-46 38 H8" stroke="#A9C8FA" strokeWidth="5" />
    <rect x="-105" y="58" width="210" height="6" fill="#FFC53D" />
    {[84, 150, 216].map((y, k) => <g key={y}><path d={`M-88 ${y} h44`} stroke={INK} strokeWidth="6.5" />{range(4).map((i) => <path key={i} d={`M-88 ${y + 13 + i * 10} H${[62, 78, 50, 70][(i + k) % 4]}`} stroke="#9FB4DA" strokeWidth="4" />)}<circle cx="86" cy={y + 6} r="6" fill={["#2BAA6B", "#FFC53D", "#E5484D"][k]} /></g>)}
    <path d="M-88 274 H-30 M10 274 H76" stroke="#C5D2EA" strokeWidth="4" />
  </g>
);

type Cam = { heading: number; pitch: number; roll: number; lift: number; size: number; at: P2 };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Projects a point of the plane (to the right, forward, up; millimetres) on the picture. */
const camera = (c: Cam) => {
  const [h, p, r, e] = [c.heading, c.pitch, c.roll, c.lift].map((v) => v * RAD);
  const right: V3 = [Math.cos(h), -Math.sin(h), 0];
  const ahead: V3 = [Math.sin(h) * Math.cos(p), Math.cos(h) * Math.cos(p), Math.sin(p)];
  const up = cross(right, ahead);
  const R = right.map((v, i) => v * Math.cos(r) - up[i] * Math.sin(r)) as V3;
  const U = up.map((v, i) => v * Math.cos(r) + right[i] * Math.sin(r)) as V3;
  return (x: number, f: number, z: number) => { const q = [0, 1, 2].map((i) => R[i] * x + ahead[i] * f + U[i] * z); return { p: [c.at[0] + q[0] * c.size, c.at[1] - (q[2] * Math.cos(e) + q[1] * Math.sin(e)) * c.size] as P2, near: q[2] * Math.sin(e) - q[1] * Math.cos(e) }; };
};
type Drawn = { path: string; matrix: string; paper: string; isPrint: boolean; shade: number; near: number; order: number };

/** One flat piece of paper, given where three of its points come to lie. */
const drawPiece = (piece: Piece, toRoom: (q: P2) => V3, see: ReturnType<typeof camera>, shade: number, group: number): Drawn => {
  const at = (q: P2) => see(...toRoom(place(piece, q)));
  // three corners that are well apart (a cut through a corner leaves that corner twice)
  const far = <T,>(list: T[], f: (q: T) => number) => list.reduce((best, q) => (f(q) > f(best) ? q : best));
  const a = piece.paper[0];
  const b = far(piece.paper, (q) => Math.hypot(q[0] - a[0], q[1] - a[1]));
  const c = far(piece.paper, (q) => Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])));
  // the picture of the print follows from three corners
  const [A, B, C] = [a, b, c].map((q) => at(q).p);
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const solve = (i: 0 | 1) => { const [u, v] = [B[i] - A[i], C[i] - A[i]]; const mx = (u * (c[1] - a[1]) - v * (b[1] - a[1])) / det; const my = (v * (b[0] - a[0]) - u * (c[0] - a[0])) / det; return [mx, my, A[i] - mx * a[0] - my * a[1]]; };
  const [mx, my] = [solve(0), solve(1)];
  const all = piece.paper.map(at);
  return { path: poly(all.map((q) => q.p)), matrix: `matrix(${[mx[0], my[0], mx[1], my[1], mx[2], my[2]].map((v) => v.toFixed(5)).join(" ")})`, paper: poly(piece.paper), isPrint: mx[0] * my[1] - mx[1] * my[0] > 0, shade, near: all.reduce((s, q) => s + q.near, 0) / all.length, order: group };
};

const sheetOf = (p: Piece): Piece => ({ ...p, paper: [[-105, 0], [105, 0], [105, 297], [-105, 297]] });
const Cloud = ({ x, y, k }: { x: number; y: number; k: number }) => <path d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} opacity="0.92" transform={`translate(${x.toFixed(2)} ${y}) scale(${k})`} />;
const Roof = ({ x, i }: { x: number; i: number }) => { const w = 24 + (i % 3) * 6; const h = 13 + ((i * 7) % 11); const y = 178; const wall = ["#F6D9A8", "#E7E3EE", "#F3C6A5", "#D9E6EF"][i % 4]; return <g transform={`translate(${x.toFixed(2)} 0)`} {...line} strokeWidth="1.9">{i % 5 === 2 ? <><path d={`M2 ${y} V${y - 34} H14 V${y} Z`} fill="#EFE3CC" /><path d={`M0 ${y - 34} L8 ${y - 58} L16 ${y - 34} Z`} fill="#56718A" /><circle cx="8" cy={y - 27} r="2.4" fill={PAPER} strokeWidth="1.2" /></> : <><path d={`M0 ${y + 14} V${y - h} H${w} V${y + 14} Z`} fill={wall} /><path d={`M-3 ${y - h} L${w * 0.24} ${y - h - 13} H${w * 0.76} L${w + 3} ${y - h} Z`} fill={i % 2 ? "#C4513B" : "#A8432F"} /><path d={`M${w * 0.62} ${y - h - 8} v-9 h5 v9`} fill="#8E4A35" /><path d={`M5 ${y - h + 4} h5 v5 h-5 Z M${w - 10} ${y - h + 4} h5 v5 h-5 Z`} fill="#FFE08A" strokeWidth="1.2" /></>}</g>; };

export const PaperPlaneObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const view = viewAt(t);
  const air = airAt(t);
  const cam = airAt(t - 9).x;
  const X = (metre: number, depth = 1) => PLANE_X + (metre - cam) * M * depth;
  const isFlying = t >= LAUNCH;
  const load = loadAt(t);
  const pull = pullAt(t);
  const see = camera({
    heading: 70 * view, pitch: noseAt(t) * view, roll: bankAt(t), lift: mix(90, 30, view), size: mix(0.56, 0.262, view),
    at: [mix(100, X(air.x) - pull, view), mix(101, HIGH(air.h), view) + (view < 1 ? -16 * Math.sin(view * Math.PI) : 0)],
  });

  /* paper */
  const [book, wings] = [bookAt(t), wingsAt(t, load)];
  const pieces: Drawn[] = [];
  const flat = (layer: number) => (q: P2): V3 => [q[0], 148.5 - q[1], layer * 0.5];
  if (t < FOLDS[0].from) {
    const a = middleAt(t) * RAD;
    const sheet = STEPS.steps[0].rest[0];
    const whole: Piece = { ...sheet, paper: [[-105, 0], [0, 0], [0, 297], [-105, 297]] };
    if (a < 0.02) pieces.push(drawPiece(sheetOf(sheet), flat(0), see, 0, 0));
    else pieces.push(drawPiece(whole, flat(0), see, 0, 0), drawPiece({ ...whole, paper: [[0, 0], [105, 0], [105, 297], [0, 297]] }, (q) => [q[0] * Math.cos(a), 148.5 - q[1], q[0] * Math.sin(a) + 0.5], see, 0.2 * Math.sin(a), 1));
  } else if (t < 96) {
    let step = 0;
    while (step < 3 && t >= FOLDS[step + 1].from) step++;
    // two folds may overlap: the second flap is not part of the first one, so it can already move
    const { rest, moving } = STEPS.steps[step];
    const before = step % 2 === 1 ? step - 1 : -1;
    const f = FOLDS[step];
    const turned = foldAt(step, t) * RAD;
    const flap = (fold: typeof f, a: number) => (q: P2): V3 => { const [u, v] = [q[0] * fold.dir[0] + q[1] * fold.dir[1], q[0] * fold.n[0] + q[1] * fold.n[1]]; return [u * fold.dir[0] + v * Math.cos(a) * fold.n[0], 148.5 - (u * fold.dir[1] + v * Math.cos(a) * fold.n[1]), v * Math.sin(a) + 0.5]; };
    const sorted = [...rest].sort((a, b) => a.layer - b.layer);
    const late = before >= 0 && foldAt(before, t) < 180;
    sorted.forEach((p, i) => {
      // pieces the earlier flap has just turned over are still on their way
      const isOnWay = late && p.moved === before;
      if (!isOnWay) { pieces.push(drawPiece(p, flat(p.layer), see, 0, i)); return; }
      const g = FOLDS[before];
      const a = Math.PI - foldAt(before, t) * RAD;
      const back_ = { ...g, n: [-g.n[0], -g.n[1]] as P2 };
      pieces.push(drawPiece(p, flap(back_, a), see, 0.2 * Math.sin(a), 40 + i));
    });
    [...moving].sort((a, b) => (turned < Math.PI / 2 ? a.layer - b.layer : b.layer - a.layer)).forEach((p, i) => pieces.push(drawPiece(p, flap(f, turned), see, 0.2 * Math.sin(turned), 80 + i)));
  } else {
    const [b, w] = [book * RAD, wings * RAD];
    const light: V3 = [-0.35, -0.45, 0.82];
    for (const p of FACES) {
      const g = p.wing ? b - w : b;
      const lift = p.layer * 0.9;
      const room = (q: P2): V3 => { const d = Math.abs(q[0]); const k = keel(q[1]); const [x, z] = p.wing ? [k * Math.cos(b) + (d - k) * Math.cos(g), k * Math.sin(b) + (d - k) * Math.sin(g)] : [d * Math.cos(b), d * Math.sin(b)]; return [p.side * (x - Math.sin(g) * lift + 0.5), 148.5 - q[1], z + Math.cos(g) * lift]; };
      const shade = view * (p.wing ? 0.05 + 0.1 * (p.side < 0 ? 1 : 0) : 0.24) + 0.14 * Math.sin(g) * (1 - view) * light[2];
      pieces.push(drawPiece(p, room, see, shade, p.layer));
    }
    // the four faces from far to near, inside each the layers as they lie
    const key = (p: Piece) => `${p.side}${p.wing}`;
    const depth: Record<string, number[]> = {};
    FACES.forEach((p, i) => (depth[key(p)] ??= []).push(pieces[i].near));
    const mean = (k: string) => depth[k].reduce((x, y) => x + y, 0) / depth[k].length;
    const rank = new Map(FACES.map((p, i) => [pieces[i], [mean(key(p)), p.layer, p.wing ? 1 : 0] as const]));
    pieces.sort((x, y) => { const [a, c] = [rank.get(x)!, rank.get(y)!]; return a[0] - c[0] || (x.isPrint || a[2] ? a[1] - c[1] : c[1] - a[1]); });
  }
  const edge = mix(1.7, 0.9, view); // between the layers; round the whole paper runs a stronger line

  /* room and city */
  const desk = { far: mix(-20, 151, view), front: mix(230, 170, view), right: mix(230, X(0.98), view) };
  const tools = 1 - Math.min(1, view * 2.6);
  const sill = X(REST - 2.9);
  const pot = X(REST + 1.34);
  const down = Math.max(0, t - TOUCH);
  const nod = down > 10 ? 9 * Math.sin((down - 10) * 0.42) * Math.exp(-(down - 10) / 16) : 0;
  const tick = back(t, TOUCH + 16, TOUCH + 28);
  const band = isFlying ? 3.6 * Math.sin((t - LAUNCH) * 1.9) * Math.exp(-(t - LAUNCH) / 9) : 0;
  const post = X(0.62);
  const hook = see(0, 26, 4).p;
  const gear = part(t, 128, 150);
  const roll = (a: number, dir: P2, long: number, from: number) => { const k = (t - from) / 10; if (k <= 0 || k >= 1) return null; const p = see(dir[0] * long * k, 148.5 - dir[1] * long * k, 2).p; const q = Math.min(1, k * 6, (1 - k) * 6); return <g key={a} transform={`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${((Math.atan2(dir[1], dir[0]) * 180) / Math.PI - 90).toFixed(1)}) scale(${q.toFixed(2)})`} {...line}><rect x="-13" y="-4.4" width="26" height="8.8" rx="2" fill="#E8B94F" strokeWidth="2.6" /><path d={`M-10 ${-2 + ((k * 40) % 4)} H10`} stroke="#FBE9B4" strokeWidth="1.8" /><path d="M-15 0 H-13 M13 0 H15" strokeWidth="4" /></g>; };
  const shadowOnDesk = X(air.x) < desk.right - 4 && view > 0.4;
  const shadowOnSill = X(air.x) > sill + 14;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><linearGradient id="plane-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8DC0F6" /><stop offset="1" stopColor="#E4F1FF" /></linearGradient><clipPath id="plane-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath></defs>
      <g clipPath="url(#plane-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#plane-sky)" />
        {view > 0.2 && (
          <>
            <circle cx="160" cy="34" r="17" fill="#FFF3CF" opacity="0.7" /><circle cx="160" cy="34" r="11" fill="#FFE08A" />
            {range(7).map((i) => <Cloud key={i} x={((((i * 74 - cam * M * 0.13 + 30) % 340) + 340) % 340) - 50} y={26 + rnd(i, 1) * 46} k={0.7 + rnd(i, 2) * 0.6} />)}
            <path d={`M-60 192 V152 ${range(10).map((i) => `q22 ${-10 - (i % 3) * 5} 44 0`).join(" ")} V192 Z`} fill="#A9CDB4" transform={`translate(${(-cam * M * 0.2).toFixed(2)} 0)`} />
            {range(26).map((i) => ({ i, x: 40 + i * 32 - cam * M * 0.55 })).filter(({ x }) => x > -40 && x < 200 && x + 34 < sill + 30).map(({ i, x }) => <Roof key={i} x={x} i={i} />)}
          </>
        )}
        {/* office: wall, open window, sill with a flower pot */}
        {sill < 200 && (
          <g {...line}>
            <path d={`M${sill + 16} 0 H260 V200 H${sill + 16} Z`} fill="#EDE3D2" strokeWidth="3.4" /><path d={`M${sill + 34} 22 H250 V150 H${sill + 34} Z`} fill="#4B6C96" strokeWidth="3.4" /><path d={`M${sill + 40} 28 H250 V150 H${sill + 40} Z`} fill="#7C9DC6" strokeWidth="0" />
            {/* inside: lamp, shelf with folders */}
            <g strokeWidth="2.2"><path d={`M${pot - 34} 62 h46 M${pot - 30} 62 v-18 h6 v18 M${pot - 23} 62 v-22 h6 v22 M${pot - 16} 62 v-17 h6 v17`} fill="#FFC53D" /><path d={`M${pot - 4} 28 v10`} fill="none" /><path d={`M${pot - 14} 46 Q${pot - 12} 37 ${pot - 4} 37 Q${pot + 4} 37 ${pot + 6} 46 Z`} fill="#E5484D" /></g>
            <path d={`M${sill} 159 H260 V170 H${sill} Z`} fill="#F4F6FA" strokeWidth="3.6" /><path d={`M${sill + 6} 170 H260 V200 H${sill + 6} Z`} fill="#D8CDB9" strokeWidth="3" /><path d={`M${sill + 5} 162.6 H250`} stroke="#C5CEDF" strokeWidth="1.8" />
            <g transform={`translate(${pot.toFixed(2)} 0)`}><g transform={`rotate(${nod.toFixed(2)} 0 138)`} strokeWidth="2.2">{[[-9, 118, -14], [0, 108, 2], [10, 117, 15]].map(([x, y, a], i) => <g key={i}><path d={`M0 141 Q${x * 0.3} ${(y + 141) / 2} ${x} ${y}`} fill="none" stroke={INK} strokeWidth="4" /><path d={`M0 141 Q${x * 0.3} ${(y + 141) / 2} ${x} ${y}`} fill="none" stroke="#57AE62" strokeWidth="1.8" /><g transform={`translate(${x} ${y}) rotate(${a})`}>{range(6).map((k) => <ellipse key={k} cy="-4.6" rx="2.7" ry="4" fill={["#E5484D", "#FFC53D", "#F58CB4"][i]} strokeWidth="1.5" transform={`rotate(${k * 60})`} />)}<circle r="2.4" fill="#FFF0BC" strokeWidth="1.4" /></g></g>)}<path d="M-3 140 C-12 138 -14 131 -13 127 C-6 129 -3 134 -3 140 Z M3 140 C12 138 14 132 13 128 C6 130 3 134 3 140 Z" fill="#57AE62" /></g><path d="M-10 139 H10 L7.6 159 H-7.6 Z" fill="#C8683F" strokeWidth="2.6" /><path d="M-12 137 H12 V143 H-12 Z" fill="#DE8155" strokeWidth="2.6" /></g>
          </g>
        )}
        {/* desk: seen from above while the paper folds, then it tips away under the camera */}
        {desk.right > -20 && (
          <g {...line}>
            <path d={`M-20 ${desk.far} H${desk.right} V${desk.front} H-20 Z`} fill="#DDA76B" strokeWidth="3.2" /><g stroke="#B97F45" strokeWidth="1.5" fill="none">{range(6).map((i) => { const y = mix(20 + i * 32, desk.far + 3 + i * 3.1, view); return y < desk.front - 1 && y > desk.far + 1 ? <path key={i} d={`M-20 ${y} H${desk.right - 2}`} /> : null; })}</g>
            {view > 0.25 && <path d={`M-20 ${desk.front} H${desk.right} V${desk.front + 6} H-20 Z M-20 ${desk.front + 6} H${desk.right - 8} V210 H-20 Z`} fill="#B97F45" strokeWidth="3" />}
            {tools > 0.01 && <g opacity={tools} strokeWidth="2.4"><g transform="rotate(8 22 100)"><path d="M18 62 H27 V138 L22.5 148 L18 138 Z" fill="#FFC53D" /><path d="M18 138 L22.5 148 L27 138 Z" fill="#F6E0C0" /><path d="M18 62 V56 H27 V62 Z" fill="#F58CB4" /><path d="M22.5 63 V137" stroke="#E0A211" strokeWidth="1.6" /></g><circle cx="177" cy="46" r="13" fill={PAPER} /><circle cx="177" cy="46" r="9" fill="#6B3F22" /><path d="M171 42 q5 -4 10 -1" stroke="#A8754B" fill="none" /><path d="M174 118 v16 a4 4 0 0 0 8 0 v-19 a3 3 0 0 0 -6 0 v16" fill="none" stroke="#5B6B86" /></g>}
          </g>
        )}
        {/* launcher: fork with a rubber band, and a latch that holds the tail */}
        {gear > 0.01 && post > -40 && (
          <g {...line} transform={`translate(0 ${((1 - gear) * 60).toFixed(2)})`}>
            <path d={`M${post - 78} 151 H${post + 12} V157 H${post - 78} Z`} fill="#8A552F" strokeWidth="2.6" /><path d={`M${post - 3.4} 151 V104 h6.8 V151 Z`} fill="#BB8049" strokeWidth="2.6" /><path d={`M${post - 4} 105 Q${post - 7} 96 ${post - 5} 90 M${post + 4} 105 Q${post + 7} 96 ${post + 5} 90`} fill="none" strokeWidth="6" /><path d={`M${post - 4} 105 Q${post - 7} 96 ${post - 5} 90 M${post + 4} 105 Q${post + 7} 96 ${post + 5} 90`} fill="none" stroke="#BB8049" strokeWidth="2.6" />
            {/* sloping rail on which the plane waits, with the latch at its end */}
            <path d={`M${post - 66} 151 V92 M${post - 26} 151 V87`} strokeWidth="6.4" /><path d={`M${post - 66} 151 V92 M${post - 26} 151 V87`} stroke="#BB8049" strokeWidth="2.6" /><path d={`M${post - 74} 95.4 L${post - 12} 86.6`} strokeWidth="7" /><path d={`M${post - 74} 95.4 L${post - 12} 86.6`} stroke="#E8B777" strokeWidth="2.8" />
            <g transform={`rotate(${isFlying ? -58 : 0} ${post - 76} 96)`}><path d={`M${post - 76} 96 V82 h6`} fill="none" strokeWidth="4.8" /><path d={`M${post - 76} 96 V82 h6`} fill="none" stroke="#CBD3DF" strokeWidth="1.9" /></g>
            {isFlying && <path d={`M${post - 5} 92 Q${post + band * 3} ${97 + band} ${post + 5} 92`} fill="none" stroke="#E5484D" strokeWidth="2.4" />}
          </g>
        )}
        {gear >= 1 && !isFlying && <path d={`M${post - 5} 92 L${hook[0]} ${hook[1]} L${post + 5} 92`} fill="none" stroke="#E5484D" strokeWidth={2.6 - pull * 0.04} strokeLinejoin="round" strokeLinecap="round" />}
        {/* shadow of the paper */}
        {view < 0.5 && <g transform="translate(2.6 4)" opacity={0.22 * (1 - view * 2)}>{pieces.map((p, i) => <path key={i} d={p.path} fill={INK} />)}</g>}
        {(shadowOnDesk || shadowOnSill) && <ellipse cx={X(air.x) + 6} cy={shadowOnDesk ? 160 : 162} rx={30 - air.h * 6} ry={2.2} fill={INK} opacity={0.3 / (1 + air.h * 1.4)} />}
        {/* the paper itself */}
        {pieces.map((p, i) => <path key={i} d={p.path} fill={INK} stroke={INK} strokeWidth={mix(4.6, 3.8, view)} strokeLinejoin="round" />)}
        {pieces.map((p, i) => (
          <g key={i} strokeLinejoin="round"><clipPath id={`plane-piece-${i}`}><path d={p.paper} /></clipPath><path d={p.path} fill={p.isPrint ? PAPER : BLANK} stroke={INK} strokeWidth={edge} />{p.isPrint && <g transform={p.matrix}><g clipPath={`url(#plane-piece-${i})`}><Print />{t > 20 && <path d="M0 0 V297" stroke="#9FB4DA" strokeWidth="1.6" />}</g></g>}{p.shade > 0.005 && <path d={p.path} fill="#1B2A55" opacity={p.shade.toFixed(3)} />}</g>
        ))}
        {[roll(0, [0, 1], 297, 20), ...FOLDS.map((f, i) => roll(i + 1, f.dir, i < 2 ? 148 : 274, f.to - 3))]}
        {/* air that streams off the wing tips when it is fast */}
        {isFlying && t < TOUCH && air.v > 3.4 && range(3).map((i) => { const [x, y] = see([-66, 66, 0][i], -150, 14).p; const l = (air.v - 3) * 9; return <path key={i} d={`M${x - 3 - ((t * 3 + i * 5) % 9)} ${y} h${-l}`} stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />; })}
        {/* arrived */}
        {tick > 0.01 && <g transform={`translate(${(X(REST) + 2).toFixed(2)} 104) scale(${tick.toFixed(3)})`} {...line}><path d="M-15 -14 H15 Q19 -14 19 -10 V10 Q19 14 15 14 H5 L0 21 L-5 14 H-15 Q-19 14 -19 10 V-10 Q-19 -14 -15 -14 Z" fill="#2BAA6B" strokeWidth="3.2" /><path d="M-8 0 L-2.4 6 L9 -6.6" fill="none" stroke={PAPER} strokeWidth="5" /></g>}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
