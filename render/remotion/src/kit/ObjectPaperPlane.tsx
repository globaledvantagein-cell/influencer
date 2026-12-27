import { soft } from "./calm";
import { type Draw, INK, PAPER } from "./objectStyle";
import { FACES, FOLDS, LAUNCH, type P2, type Piece, REST, STEPS, TOUCH, type V3, airAt, bankAt, bookAt, foldAt, keel, latchAt, loadAt, middleAt, noseAt, part, place, pullAt, viewAt, wingsAt } from "./paperMotion";
import { Own } from "./ownIds";

/**
 * A CV folds itself into a paper plane, is shot off a desk by a rubber band and flies round a small world: the desk goes
 * down on the left, little houses pass below, it nearly stalls, dives, pulls out, and the office comes up on the right,
 * where it lands on the window sill. Nothing lies behind it but the page. Every piece of paper knows its place on the
 * sheet, so the printed side and the blank side stay true through all folds and in the air (paperMotion.ts).
 */
const M = 28; // units per metre of the way
const SMALL = 0.763; // plane and launcher in the air view against the size they were drawn in
const PLANE_X = 100;
const HIGH = (h: number) => 97.6 - h * M;
/** The small world: middle, radius, and the distance from the middle at which the sill moves as fast as the plane. */
const [WX, WY, WR, SILL_R] = [106, 152, 42, 54];
const STOP = REST - 0.62; // where it touches the sill
const TURN = (STOP * M) / SILL_R / (Math.PI / 180); // degrees from the desk to the office, a little more than one full turn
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
const Cloud = ({ x, y, k }: { x: number; y: number; k: number }) => <path d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} {...line} strokeWidth="2.6" transform={`translate(${x.toFixed(2)} ${y}) scale(${k})`} />;
const Roof = ({ i }: { i: number }) => { const w = 24 + (i % 3) * 6; const h = 13 + ((i * 7) % 11); const y = 0; const wall = ["#F6D9A8", "#E7E3EE", "#F3C6A5", "#D9E6EF"][i % 4]; return <g transform={`translate(${-(i % 5 === 2 ? 16 : w) / 2} 0)`} {...line} strokeWidth="2.6">{i % 5 === 2 ? <><path d={`M2 ${y} V${y - 34} H14 V${y} Z`} fill="#EFE3CC" /><path d={`M0 ${y - 34} L8 ${y - 58} L16 ${y - 34} Z`} fill="#56718A" /><circle cx="8" cy={y - 27} r="2.4" fill={PAPER} strokeWidth="1.2" /></> : <><path d={`M0 ${y + 14} V${y - h} H${w} V${y + 14} Z`} fill={wall} /><path d={`M-3 ${y - h} L${w * 0.24} ${y - h - 13} H${w * 0.76} L${w + 3} ${y - h} Z`} fill={i % 2 ? "#C4513B" : "#A8432F"} /><path d={`M${w * 0.62} ${y - h - 8} v-9 h5 v9`} fill="#8E4A35" /><path d={`M5 ${y - h + 4} h5 v5 h-5 Z M${w - 10} ${y - h + 4} h5 v5 h-5 Z`} fill="#FFE08A" strokeWidth="1.2" /></>}</g>; };

export const PaperPlaneObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const view = viewAt(t);
  const air = airAt(t);
  // the view follows a little late and stops softly where the plane touches the sill; from there it slides to the pot
  const late = 18 - 11 * part(t, TOUCH - 60, TOUCH - 6);
  const cam = range(13).reduce((sum, i) => sum + Math.min(STOP, airAt(t - (late * i) / 12).x), 0) / 13;
  const planeX = PLANE_X - (REST - STOP) * M * part(t, LAUNCH + 30, TOUCH - 30);
  const X = (metre: number) => planeX + (metre - cam) * M;
  const isFlying = t >= LAUNCH;
  const load = loadAt(t);
  const pull = pullAt(t);
  const see = camera({
    heading: 70 * view, pitch: noseAt(t) * view, roll: bankAt(t), lift: mix(90, 30, view), size: mix(0.56, 0.262 * SMALL, view),
    at: [mix(100, X(air.x) - pull * SMALL, view), mix(101, HIGH(air.h), view) + (view < 1 ? -16 * Math.sin(view * Math.PI) : 0)],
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
  const edge = mix(1.7, 0.8, view); // between the layers; round the whole paper runs a stronger line

  /* the small world: `home` = degrees from the desk at which a thing stands. Things grow as they come up over the edge. */
  const turn = (cam * M) / SILL_R / RAD;
  const onWorld = (home: number) => { const a = home - turn; if (Math.abs(a) > 78) return null; const soft = home < TURN ? 1 : part(Math.abs(a), -8, 45); return { x: WX + Math.sin(a * RAD) * WR, y: WY - Math.cos(a * RAD) * WR, lean: a * soft, size: 1 - part(Math.abs(a), 8, 80) }; }; // the office stands nearly upright before the plane is there
  const stand = (home: number, node: React.ReactNode, key?: number) => { const q = onWorld(home); return q && <g key={key} transform={`translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) rotate(${q.lean.toFixed(2)}) scale(${q.size.toFixed(3)})`} opacity={Math.min(1, q.size * 7)}>{node}</g>; };
  const world = soft(t, 112, 146);
  const tools = 1 - Math.min(1, view * 2.6);
  const down = Math.max(0, t - TOUCH);
  const nod = down > 16 ? 5 * soft(down, 16, 26) * Math.sin((down - 16) * 0.17) * Math.exp(-(down - 16) / 20) : 0;
  const tick = soft(t, TOUCH + 16, TOUCH + 36);
  const band = 3 * (1 - soft(t, LAUNCH, LAUNCH + 24));
  const post = 119; // the fork while the plane waits
  const bandY = 53.2;
  const hook = see(0, 26, 4).p;
  const gear = part(t, 128, 150);
  const roll = (a: number, dir: P2, long: number, from: number) => { const k = (t - from) / 17; if (k <= 0 || k >= 1) return null; const p = see(dir[0] * long * soft(k, 0, 1), 148.5 - dir[1] * long * soft(k, 0, 1), 2).p; const q = soft(k, 0, 0.35) * (1 - soft(k, 0.65, 1)); return <g key={a} transform={`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${((Math.atan2(dir[1], dir[0]) * 180) / Math.PI - 90).toFixed(2)}) scale(${q.toFixed(2)})`} {...line}><rect x="-13" y="-4.4" width="26" height="8.8" rx="2" fill="#E8B94F" strokeWidth="2.6" /><path d={`M-10 ${-1.6 + 3.2 * k} H10`} stroke="#FBE9B4" strokeWidth="1.8" /><path d="M-15 0 H-13 M13 0 H15" strokeWidth="4" /></g>; };
  const onSill = part(t, TOUCH - 22, TOUCH + 1);
  return (
    <g opacity={soft(t, 0, 14)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <g>
        {view > 0.2 && (
          <>
            <g transform="translate(174 26)" opacity={part(view, 0.2, 0.6)}><circle r="15" fill="#FFE9A8" opacity="0.6" />{range(8).map((i) => <path key={i} d="M0 -11.4 V-14.6" {...line} strokeWidth="2.6" transform={`rotate(${i * 45 + t * 0.4})`} />)}<circle r="8.4" fill="#FFD23F" {...line} strokeWidth="2.4" /></g>
            {range(4).map((i) => { const x = ((((i * 57 - cam * M * 0.3 + 24) % 228) + 228) % 228) - 14; const k = Math.min(1, (x - 10) / 24, (190 - x) / 24) * part(view, 0.3, 0.8); return k > 0.12 ? <g key={i} opacity={Math.min(1, (k - 0.12) * 5)}><Cloud x={x} y={20 + rnd(i, 1) * 34} k={(0.4 + 0.6 * k) * (0.62 + rnd(i, 2) * 0.3)} /></g> : null; })}
          </>
        )}
        {world > 0.01 && (
          <g transform={`translate(${WX} ${WY}) scale(${world.toFixed(3)}) translate(${-WX} ${-WY})`}>
            {/* little houses and trees on the way */}
            {range(22).map((i) => stand(74 + i * 13.2, i % 2 ? <g transform="scale(0.62)"><Roof i={(i - 1) / 2} /></g> : <g {...line} strokeWidth="1.6"><path d="M0 3 V-8" strokeWidth="3" /><circle cy={-10 - (i % 3)} r={4.4 + (i % 4) * 0.7} fill={i % 3 ? "#4E9A57" : "#7CC47F"} /></g>, i))}
            {/* office: a house with an open window, its sill with a flower pot */}
            {stand(TURN, <g {...line}>
              <path d="M24 -66 V-84 H33 V-60 Z" fill="#8E4A35" strokeWidth="2.6" /><path d="M-36 -10 V-56 H36 V-10 L26 12 H-26 Z" fill="#EDE3D2" strokeWidth="3.2" /><path d="M-43 -53 L0 -88 L43 -53 Z" fill="#C4513B" strokeWidth="3.2" /><path d="M-29 -59 H29 M-20 -67 H20 M-10 -75 H10" stroke="#8E3526" strokeWidth="1.4" /><circle cy="-66" r="5" fill="#CFE4F8" strokeWidth="2.2" />
              <path d="M-28 -50 H28 V-12 H-28 Z" fill="#7C9DC6" strokeWidth="2.8" /><path d="M-28 -50 H28 V-46.4 H-28 Z" fill="#4B6C96" strokeWidth="0" />
              <g strokeWidth="1.8"><path d="M-22 -26 h24 M-20 -26 v-10 h4 v10 M-15.4 -26 v-13 h4 v13 M-10.8 -26 v-9 h4 v9" fill="#FFC53D" /><path d="M14 -47 v5" fill="none" /><path d="M7.4 -36.6 Q8.4 -42 14 -42 Q19.6 -42 20.6 -36.6 Z" fill="#E5484D" /></g>
              <path d="M-44 -12 H46 V-5.6 H-44 Z" fill="#F4F6FA" strokeWidth="3" /><path d="M-41 -8.4 H43" stroke="#C5CEDF" strokeWidth="1.4" />
              <g transform="translate(35 -133.3) scale(0.763)"><g transform={`rotate(${nod.toFixed(2)} 0 138)`} strokeWidth="2.2">{[[-9, 118, -14], [0, 108, 2], [10, 117, 15]].map(([x, y, a], i) => <g key={i}><path d={`M0 141 Q${x * 0.3} ${(y + 141) / 2} ${x} ${y}`} fill="none" stroke={INK} strokeWidth="4" /><path d={`M0 141 Q${x * 0.3} ${(y + 141) / 2} ${x} ${y}`} fill="none" stroke="#57AE62" strokeWidth="1.8" /><g transform={`translate(${x} ${y}) rotate(${a})`}>{range(6).map((k) => <ellipse key={k} cy="-4.6" rx="2.7" ry="4" fill={["#E5484D", "#FFC53D", "#F58CB4"][i]} strokeWidth="1.5" transform={`rotate(${k * 60})`} />)}<circle r="2.4" fill="#FFF0BC" strokeWidth="1.4" /></g></g>)}<path d="M-3 140 C-12 138 -14 131 -13 127 C-6 129 -3 134 -3 140 Z M3 140 C12 138 14 132 13 128 C6 130 3 134 3 140 Z" fill="#57AE62" /></g><path d="M-10 139 H10 L7.6 159 H-7.6 Z" fill="#C8683F" strokeWidth="2.6" /><path d="M-12 137 H12 V143 H-12 Z" fill="#DE8155" strokeWidth="2.6" /></g>
            </g>)}
            {/* desk with the launcher: fork with a rubber band, sloping rail, and a latch that holds the tail */}
            {stand(0, <g {...line}>
              <path d="M-36 -4 V26 M16 -4 V20" strokeWidth="6.4" /><path d="M-36 -4 V26 M16 -4 V20" stroke="#B97F45" strokeWidth="2.8" /><path d="M-50 -7.4 H28 V-1.6 H-50 Z" fill="#DDA76B" strokeWidth="2.8" /><path d="M-46 -4.4 H24" stroke="#B97F45" strokeWidth="1.2" />
              {gear > 0.01 && <g transform={`translate(13 -7.3) scale(${(SMALL * gear).toFixed(4)}) translate(0 -157)`}>
            <path d={`M${-78} 151 H${12} V157 H${-78} Z`} fill="#8A552F" strokeWidth="2.6" /><path d={`M${-3.4} 151 V104 h6.8 V151 Z`} fill="#BB8049" strokeWidth="2.6" /><path d={`M${-4} 105 Q${-7} 96 ${-5} 90 M${4} 105 Q${7} 96 ${5} 90`} fill="none" strokeWidth="6" /><path d={`M${-4} 105 Q${-7} 96 ${-5} 90 M${4} 105 Q${7} 96 ${5} 90`} fill="none" stroke="#BB8049" strokeWidth="2.6" />
            {/* sloping rail on which the plane waits, with the latch at its end */}
            <path d={`M${-66} 151 V92 M${-26} 151 V87`} strokeWidth="6.4" /><path d={`M${-66} 151 V92 M${-26} 151 V87`} stroke="#BB8049" strokeWidth="2.6" /><path d={`M${-74} 95.4 L${-12} 86.6`} strokeWidth="7" /><path d={`M${-74} 95.4 L${-12} 86.6`} stroke="#E8B777" strokeWidth="2.8" />
            <g transform={`rotate(${(-58 * latchAt(t)).toFixed(2)} ${-76} 96)`}><path d={`M${-76} 96 V82 h6`} fill="none" strokeWidth="4.8" /><path d={`M${-76} 96 V82 h6`} fill="none" stroke="#CBD3DF" strokeWidth="1.9" /></g>
            {isFlying && <path d={`M${-5} 92 Q${band * 3} ${97 + band} ${5} 92`} fill="none" stroke="#E5484D" strokeWidth="2.4" />}
              </g>}
            </g>)}
            {/* the ground covers the feet of everything; its patches turn with it */}
            <circle cx={WX} cy={WY} r={WR} fill="#6DB36A" {...line} strokeWidth="3.4" />
            <Own.clipPath id="plane-world"><circle cx={WX} cy={WY} r={WR - 1.6} /></Own.clipPath>
            <Own.g clipPath="url(#plane-world)"><g transform={`translate(${WX} ${WY}) rotate(${(-turn).toFixed(2)})`}><path d="M-60 6 C-30 -6 -22 16 -2 10 S20 -14 60 -8" fill="none" stroke="#7FC1EA" strokeWidth="6.4" /><path d="M-60 6 C-30 -6 -22 16 -2 10 S20 -14 60 -8" fill="none" stroke="#B5DDF5" strokeWidth="1.6" strokeDasharray="6 8" />{[[-16, -24, 12, 6, 20], [20, 22, 13, 7, -30], [-22, 27, 9, 5, 50], [24, -24, 9, 5, 60], [2, -8, 6, 4, 0]].map(([x, y, a, b, q], i) => <ellipse key={i} cx={x} cy={y} rx={a} ry={b} fill={["#8CCB7E", "#F0CB4E", "#58A05C"][i % 3]} transform={`rotate(${q} ${x} ${y})`} />)}</g><path d={`M${WX - 60} ${WY + 60} V${WY + 8} A52 52 0 0 0 ${WX + 60} ${WY - 14} V${WY + 60} Z`} fill={INK} opacity="0.1" /></Own.g>
          </g>
        )}
        {tools > 0.01 && <g opacity={tools} {...line} strokeWidth="2.4"><g transform="rotate(8 22 100)"><path d="M18 62 H27 V138 L22.5 148 L18 138 Z" fill="#FFC53D" /><path d="M18 138 L22.5 148 L27 138 Z" fill="#F6E0C0" /><path d="M18 62 V56 H27 V62 Z" fill="#F58CB4" /><path d="M22.5 63 V137" stroke="#E0A211" strokeWidth="1.6" /></g><path d="M187 41 q8 1 6 7 q-2 4 -7 3" fill="none" strokeWidth="5.4" /><circle cx="176" cy="46" r="13" fill={PAPER} /><circle cx="176" cy="46" r="9" fill="#6B3F22" /><path d="M170 42 q5 -4 10 -1" stroke="#A8754B" fill="none" /><path d="M174 118 v16 a4 4 0 0 0 8 0 v-19 a3 3 0 0 0 -6 0 v16" fill="none" stroke="#5B6B86" /></g>}
        {t > 140 && !isFlying && <path opacity={part(t, 140, 154)} d={`M${post - 3.8} ${bandY} L${hook[0]} ${hook[1]} L${post + 3.8} ${bandY}`} fill="none" stroke="#E5484D" strokeWidth={2.2 - pull * 0.03} strokeLinejoin="round" strokeLinecap="round" />}
        {/* shadow of the paper */}
        {view < 0.5 && <g transform="translate(2.6 4)" opacity={0.22 * (1 - view * 2)}>{pieces.map((p, i) => <path key={i} d={p.path} fill={INK} />)}</g>}
        {onSill > 0 && <ellipse cx={X(air.x) + 3} cy="100" rx={24 - air.h * 6} ry={1.7} fill={INK} opacity={0.28 * onSill} />}
        {/* the paper itself */}
        {pieces.map((p, i) => <path key={i} d={p.path} fill={INK} stroke={INK} strokeWidth={mix(4.6, 3.4, view)} strokeLinejoin="round" />)}
        {pieces.map((p, i) => (
          <g key={i} strokeLinejoin="round"><Own.clipPath id={`plane-piece-${i}`}><path d={p.paper} /></Own.clipPath><path d={p.path} fill={p.isPrint ? PAPER : BLANK} stroke={INK} strokeWidth={edge} />{p.isPrint && <g transform={p.matrix}><Own.g clipPath={`url(#plane-piece-${i})`}><Print />{t > 20 && <path d="M0 0 V297" stroke="#9FB4DA" strokeWidth="1.6" opacity={part(t, 20, 34)} />}</Own.g></g>}{p.shade > 0.005 && <path d={p.path} fill="#1B2A55" opacity={p.shade.toFixed(3)} />}</g>
        ))}
        {[roll(0, [0, 1], 297, 20), ...FOLDS.map((f, i) => roll(i + 1, f.dir, i < 2 ? 148 : 274, f.to - 3))]}
        {/* air that streams off the wing tips when it is fast */}
        {isFlying && t < TOUCH && air.v > 3.4 && range(3).map((i) => { const [x, y] = see([-66, 66, 0][i], -150, 14).p; const l = (air.v - 3) * 9; return <path key={i} d={`M${x - 5 - i * 2} ${y} h${-l}`} stroke="#7FA6D8" strokeWidth="1.7" strokeLinecap="round" opacity={0.9 * soft(air.v, 3.4, 4.4) * soft(t, LAUNCH + 2, LAUNCH + 16) * (1 - soft(t, TOUCH - 20, TOUCH - 2))} />; })}
        {/* arrived */}
        {tick > 0.01 && <g transform={`translate(${(X(REST) - 4).toFixed(2)} 68) scale(${(tick * 0.86).toFixed(3)})`} {...line}><path d="M-15 -14 H15 Q19 -14 19 -10 V10 Q19 14 15 14 H5 L0 21 L-5 14 H-15 Q-19 14 -19 10 V-10 Q-19 -14 -15 -14 Z" fill="#2BAA6B" strokeWidth="3.2" /><path d="M-8 0 L-2.4 6 L9 -6.6" fill="none" stroke={PAPER} strokeWidth="5" /></g>}
      </g>
    </g>
  );
};
