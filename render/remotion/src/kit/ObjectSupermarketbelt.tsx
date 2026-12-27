import { useId } from "react";
import { Solid, Words, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { type Profile, type Spot, look, softened, trace } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";
import { BAG, CELL, GOODS, type Goods, TOP, TRAY, barAt, beltWay, filled, goodsAt, lean, readAt, receiptLong, sway } from "./supermarketbeltMotion";

/**
 * Till of a German supermarket: belt with its joint, bar for the next customer, light beam, scanner glass, display, receipt printer and the
 * cloth bag at the end. No shop, no prices: the receipt has grey lines only. One unit is about a centimetre, the goods are drawn a little
 * larger. The movement is in supermarketbeltMotion.ts.
 */
const STEEL = "#B9C2CF";
const STEEL_L = "#E6EBF1";
const STEEL_D = "#7C8797";
const RUBBER = "#3B424D";
const RUBBER_D = "#2A3039";
const RUBBER_L = "#59626F";
const CLOTH = "#EFDFBC";
const CLOTH_D = "#D3BC8C";
const CLOTH_DD = "#A98F5E";
const CRUST = "#C9823C";
const CRUST_D = "#965722";
const CRUST_L = "#E9B06C";

const cam = look({ yaw: -30, pitch: 28, distance: 640, zoom: 1.02, target: [10, 45, 0], place: [100, 116] });
const Plate = plateFor(cam);
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const [L, R, DEEP] = [-73, 96, 25];
const top = cam.sheet([0, TOP, 0], [1, 0, 0], [0, 0, 1]);
const front = cam.sheet([0, 0, DEEP], [1, 0, 0], [0, -1, 0]);
const HALF = 17; // half the width of the belt
const BELT_END = 15;

/* ---------------------------------------------------------------- the desk */
const BODY: Spot[] = [[L, 0], [L, -TOP + 1], [51, -TOP + 1], [58, -TRAY], [R, -TRAY], [R, 0]];
const inDesk: Put = (u, v, w) => [u, -v, w];
const Desk = ({ t }: { t: number }) => {
  const way = beltWay(t);
  const end = cam.sheet([L, TOP, 0], [0, 0, 1], [0, -1, 0]);
  const joint = L + 5 + ((way + 46) % (BELT_END - L - 6));
  return (
    <>
      <Plate put={inDesk} outline={BODY} thick={[-DEEP, DEEP]} fill="#F5F7FB" side={STEEL} sideTone={(u, v) => (v < -0.9 ? STEEL_L : v < -0.2 ? STEEL : u < 0 ? PAPER_D : STEEL)} outer={5} inner={1.6} />
      {/* front: green band, panels, bumper along the floor */}
      <path d={front.rect(L + 0.8, -25, R - 0.8, -14)} fill={GREEN} />
      <path d={front.rect(L + 0.8, -17, R - 0.8, -14)} fill={GREEN_D} />
      <path d={front.line([[L + 0.8, -25], [R - 0.8, -25]])} {...line(1.1)} strokeLinecap="butt" />
      <path d={front.line([[L + 0.8, -14], [R - 0.8, -14]])} {...line(1.1)} strokeLinecap="butt" />
      {[-24, 28].map((x) => <path key={x} d={front.line([[x, -TRAY + 3], [x, -9]])} {...line(1.1, STEEL_D)} />)}
      <path d={front.rect(L + 0.8, -7.6, R - 0.8, -0.8)} fill={RUBBER} />
      <path d={front.line([[L + 3, -5.6], [R - 3, -5.6]])} {...line(1.2, RUBBER_L)} />
      <path d={front.line([[L + 0.8, -7.6], [R - 0.8, -7.6]])} {...line(1.3)} strokeLinecap="butt" />
      <path d={front.line([[L + 2.6, -TOP + 5], [48, -TOP + 5], [56, -TRAY + 4], [R - 3, -TRAY + 4]])} {...line(1.2, STEEL)} />
      {[L + 5, -28, -20, 24, 32, R - 5].map((x) => <path key={x} d={front.disc(x, -10.8, 0.9)} fill={STEEL_D} />)}
      <path d={end.rect(-DEEP + 0.8, TOP - 25, DEEP - 0.8, TOP - 14)} fill={GREEN_D} />
      <path d={end.rect(-DEEP + 0.8, TOP - 7.6, DEEP - 0.8, TOP - 0.8)} fill={RUBBER_D} />
      {/* the belt goes round its roller at the end */}
      <path d={end.round(-HALF - 1.4, 0, HALF + 1.4, 9, [0, 0, 3, 3])} fill={RUBBER_D} {...edge(1.4)} />
      <path d={end.line([[-HALF + 1, 3.4], [HALF - 1, 3.4]])} {...line(1.2, RUBBER_L)} />
      <path d={top.rect(L, -HALF - 1.4, BELT_END + 2.4, HALF + 1.4)} fill="#171B21" {...edge(1.4)} />
      <path d={top.rect(L, -HALF, BELT_END, HALF)} fill={RUBBER} />
      <path d={top.rect(L, -HALF, BELT_END, -HALF + 4)} fill={RUBBER_D} />
      {/* fine grain and the joint show how the belt runs */}
      {Array.from({ length: 11 }, (_, i) => {
        const x = L + 2 + ((((i * 8 + way) % 88) + 88) % 88);
        const seen = soften(x, L + 1, L + 5) * soften(x, BELT_END - 1, BELT_END - 5);
        return x < BELT_END - 1 ? <path key={i} d={[-13, -5, 3, 11].map((z, k) => top.line([[x + (k % 2) * 3, z], [x + (k % 2) * 3, z + 4]])).join(" ")} {...line(0.9, RUBBER_L)} opacity={0.75 * seen} /> : null;
      })}
      <path d={top.line(Array.from({ length: 13 }, (_, i): Spot => [joint + (i % 2 ? 1.6 : -1.6), -HALF + 1.5 + (i * (2 * HALF - 3)) / 12]))} {...line(1, STEEL_D)} opacity={soften(joint, L + 3, L + 8) * soften(joint, BELT_END - 2, BELT_END - 7)} />
      {/* steel rails beside the belt with their screws */}
      {[-1, 1].map((k) => <path key={k} d={top.line([[L + 3, k * 21.4 - 0.7], [48, k * 21.4 - 0.7]])} {...line(1.3, PAPER)} />)}
      {[-60, -30, 0].map((x) => <path key={x} d={top.disc(x, 22.6, 0.9, 0.9, 32)} fill={STEEL_D} />)}
    </>
  );
};
/** Scanner glass with its red cross, light beam before it; `reading` = 1 while a thing is read. */
const Scanner = ({ reading }: { reading: number }) => (
  <>
    <path d={top.round(19, -15, 47, 15, 2.4)} fill={STEEL} {...edge(1.4)} />
    <path d={top.round(22, -11.6, 44, 11.6, 1.6)} fill="#20262F" {...edge(1.4)} />
    <path d={top.line([[24.6, 7.4], [36, -9.4]])} {...line(2.4, "#4C5666")} />
    <path d={top.line([[28, 9.4], [40.6, -9.4]])} {...line(1, "#4C5666")} />
    {/* a star of thin laser lines while a thing lies on the glass, a weak glow otherwise */}
    <path d={top.disc(33, 0, 6, 6.4, 40)} fill={RED} opacity={0.2 + 0.16 * reading} />
    {reading > 0.02 && [0, 30, 60, 90, 120, 150].map((w) => <path key={w} d={top.line([-1, 1].map((k): Spot => [33 + cos(rad(w)) * 9.6 * k, sin(rad(w)) * 10 * k]))} {...line(0.75, "#FF6A6E")} opacity={reading} />)}
    {([[20.6, -13.4], [45.4, -13.4], [20.6, 13.4], [45.4, 13.4]] as Spot[]).map(([x, z]) => <path key={`${x}${z}`} d={top.disc(x, z, 0.8, 0.8, 32)} fill={STEEL_D} />)}
  </>
);
const Beam = ({ side, isBroken }: { side: -1 | 1; isBroken: boolean }) => {
  const b = cam.box([CELL + 3.4, TOP, side * 21 - 2.2], [CELL + 7.6, TOP + 9, side * 21 + 2.2]);
  const [ex, ey] = cam.at([CELL + 3.4, TOP + 6, side * 21]);
  return (
    <>
      <Solid outer={3} inner={1} sides={[{ d: b.left, fill: STEEL_L }, { d: b.front, fill: STEEL }, { d: b.top, fill: PAPER }]} />
      <circle cx={ex} cy={ey} r="1.3" fill={isBroken ? RED : "#5E1B1E"} />
    </>
  );
};
const TICK = "M-4 0.4 L-1.2 3.4 L4.4 -3.4";
/** Sign and display on their pole; the tick comes softly for every thing that has been read. */
const Pole = ({ t }: { t: number }) => {
  const [x, z] = [24, -21];
  const b = cam.box([x - 13, TOP + 19, z - 2.4], [x + 13, TOP + 37, z + 2.4]);
  const face = cam.sheet([x, TOP + 28, z + 2.4], [1, 0, 0], [0, -1, 0]);
  const s = cam.box([x - 14.6, TOP + 45, z - 1.8], [x + 14.6, TOP + 57, z + 1.8]);
  const sign = cam.sheet([x, TOP + 51, z + 1.8], [1, 0, 0], [0, -1, 0]);
  // the trolley goes before the tick comes, and the tick goes before the trolley is back
  const most = (part: (read: number, isLast: boolean) => number) => GOODS.reduce((high, _, k) => Math.max(high, part(readAt(k), k === GOODS.length - 1)), 0);
  const shown = most((read, isLast) => soften(t, read + 1, read + 7) * (isLast ? 1 : soften(t, read + 25, read + 20)));
  const waits = 1 - most((read, isLast) => soften(t, read - 4, read) * (isLast ? 1 : soften(t, read + 30, read + 26)));
  const pole = cam.path([[x, TOP, z], [x, TOP + 48, z]], true);
  return (
    <>
      <path d={top.disc(x, z, 5, 3, 40)} fill={STEEL_D} {...edge(1.6)} />
      <path d={pole} {...line(6)} strokeLinecap="butt" />
      <path d={pole} {...line(3, STEEL)} strokeLinecap="butt" />
      <Solid outer={4} inner={1.3} sides={[{ d: b.left, fill: STEEL_L }, { d: b.front, fill: STEEL }, { d: b.top, fill: PAPER }]} />
      <path d={face.round(-10.8, -7, 10.8, 7, 1.4)} fill={tint("#263B58", "#1E6B45", shown)} {...edge(1.2)} />
      {/* basket while it waits, tick when a thing is read */}
      <path d={face.draw("M-6 -2.6 H-4 L-2.6 2.6 H3.8 L5.2 -1.4 H-3.6")} {...line(1.3, "#9CC4FF")} opacity={waits} />
      <path d={`${face.disc(-1.8, 4.6, 0.9, 0.9, 32)} ${face.disc(3, 4.6, 0.9, 0.9, 32)}`} fill="#9CC4FF" opacity={waits} />
      {shown > 0.02 && <path d={face.draw(TICK)} {...line(2.2, PAPER)} strokeDasharray={`${14 * shown} 40`} />}
      <Solid outer={4} inner={1.3} sides={[{ d: s.left, fill: YELLOW_L }, { d: s.front, fill: YELLOW }, { d: s.top, fill: YELLOW_L }]} />
      <g transform={sign.lay(0, 3.2)}><Words size={8.6} spacing={0.3}>KASSE</Words></g>
    </>
  );
};
/** The receipt grows out of the printer, stands up and bends over backwards with its own weight. */
const Receipt = ({ t }: { t: number }) => {
  const [x0, x1, z] = [44.6, 56.6, -19];
  const b = cam.box([x0 - 3, TOP, z - 5.4], [x1 + 3, TOP + 11, z + 6]);
  const face = cam.sheet([x0 - 3, TOP + 11, z + 6], [1, 0, 0], [0, -1, 0]);
  const long = receiptLong(t);
  const steps = 30;
  const move = sway(t);
  // the free end is the part that came out first: it bends the most
  const line3: Vec3[] = [[0, TOP + 11, z]];
  for (let i = 0; i < steps; i++) {
    const s = ((i + 0.5) / steps) * long;
    const w = rad((s / 46) ** 2 * 54 + (s / 46) * (6 + move * 1.6));
    const [, y, zz] = line3[i];
    line3.push([0, y + (long / steps) * cos(w), zz - (long / steps) * sin(w)]);
  }
  const at = (u: number, s: number): Vec3 => { const k = Math.min(steps - 0.001, (s / long) * steps); const i = Math.floor(k); const [a, c] = [line3[i], line3[i + 1]]; const p = k - i; return [x0 + u, a[1] + (c[1] - a[1]) * p, a[2] + (c[2] - a[2]) * p]; };
  const W = x1 - x0;
  const strip = cam.path([...line3.map(([, y, zz]): Vec3 => [x0, y, zz]), ...[...line3].reverse().map(([, y, zz]): Vec3 => [x1, y, zz])]);
  // entries count from the free end: they come out of the slot and rise with the paper
  const entries = [4, ...GOODS.flatMap((_, k) => [8.6 + k * 5.6, 11.2 + k * 5.6])];
  const row = (from: number, till: number, s: number, w: number, colour: string) => { const place = long - s; return place > 1 ? <path key={`${from}-${s}`} d={cam.path([at(from, place), at(till, place)], true)} {...line(w, colour)} /> : null; };
  return (
    <>
      <path d={strip} fill={PAPER} {...edge(3)} />
      <path d={strip} fill={PAPER} />
      <path d={cam.path([at(W - 2.2, 0), at(W, 0), at(W, long), at(W - 2.2, long)])} fill={PAPER_D} />
      {entries.map((s, i) => (i === 0 ? row(3, W - 3, s, 1.6, INK) : <g key={s}>{row(1.8, i % 2 ? 6.4 : 5, s, 1, "#8E98A8")}{i % 2 === 1 && row(8.4, W - 1.8, s, 1, "#8E98A8")}</g>))}
      {row(1.8, W - 1.8, 31, 1.1, INK)}
      {row(1.8, 4.6, 33.2, 1.1, INK)}
      {row(7, W - 1.8, 33.2, 1.1, INK)}
      <Solid outer={3.6} inner={1.2} sides={[{ d: b.left, fill: RUBBER_L }, { d: b.front, fill: RUBBER }, { d: b.top, fill: RUBBER_L }]} />
      <path d={cam.path([[x0 - 0.8, TOP + 11, z + 0.8], [x1 + 0.8, TOP + 11, z + 0.8]], true)} {...line(1.6)} />
      <path d={face.round(2.6, 3.4, 15.4, 8, 1)} {...line(1, RUBBER_L)} />
      <path d={face.disc(13, 5.7, 0.9, 0.9, 32)} fill={GREEN} />
    </>
  );
};

/* ---------------------------------------------------------------- goods, each with its foot at `at`; tip = tipped up towards its end */
const putAt = (at: Vec3, tip: number, tilt = 0): Put => {
  const [ct, st, ca, sa] = [cos(rad(tip)), sin(rad(tip)), cos(rad(tilt)), sin(rad(tilt))];
  return (u, v, w) => {
    const [x, up] = [u * ca - v * sa, -v * ca - u * sa]; // leaning along the belt
    return [at[0] + x, at[1] + up * ct + w * st, at[2] - up * st + w * ct];
  };
};
/** A sheet to draw on: the front of a thing at depth w. */
const frontOf = (put: Put, w: number) => { const [a, b, c] = [put(0, 0, w), put(1, 0, w), put(0, 1, w)]; return cam.sheet(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); };
/** Its left side: u along w, v down. */
const leftOf = (put: Put, u: number) => { const [a, b, c] = [put(u, 0, 0), put(u, 0, 1), put(u, 1, 0)]; return cam.sheet(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); };
const tones = (light: string, middle: string, dark: string) => (u: number, v: number) => (v < -0.35 ? light : u < 0.2 ? middle : dark);

const CARTON: Spot[] = [[-6.6, 0], [-6.6, -21], [-1.2, -27.6], [-1.2, -31], [1.2, -31], [1.2, -27.6], [6.6, -21], [6.6, 0]];
const Milk = ({ at, tilt }: { at: Vec3; tilt: number }) => {
  const put = putAt(at, 0, tilt);
  const [on, side] = [frontOf(put, 6.6), leftOf(put, -6.6)];
  return (
    <>
      <Plate put={put} outline={CARTON} thick={[-6.6, 6.6]} fill={PAPER} side={PAPER_D} sideTone={tones(PAPER, PAPER_D, PAPER_D)} outer={3.8} inner={1.2} />
      <path d={on.draw("M-6 -0.8 V-8 C-3 -11 -1 -6 2 -9 C4 -11 5 -9.6 6 -9 V-0.8 Z")} fill={BLUE} />
      <path d={side.draw("M-6 -0.8 V-9 C-3 -6 0 -11 3 -8 C4.6 -6.6 5.4 -7.6 6 -8 V-0.8 Z")} fill={BLUE_D} />
      <path d={on.line([[-6, -21], [6, -21]])} {...line(1)} />
      <path d={on.line([[-1, -27.8], [1, -27.8]])} {...line(0.9)} />
      <path d={cam.path([put(-6.6, -21, 6), put(-6.6, -21, -6)], true)} {...line(1)} />
      <g transform={on.lay(0, -12.6)}><Words size={5} fill={BLUE_D} spacing={0}>MILCH</Words></g>
    </>
  );
};
const BOTTLE: Profile = [[0, 4.6], [1, 5.4], [17, 5.4], ...(softened([[19, 5.3], [24, 4.6], [27, 2.4], [29.4, 2.2]]) as Profile)];
const CAP: Profile = [[29, 2.9], [32.4, 2.8]];
const Bottle = ({ at: [x, y, z] }: { at: Vec3 }) => {
  const [b, c] = [cam.turned(BOTTLE, x, z, y), cam.turned(CAP, x, z, y)];
  return (
    <>
      <path d={`${b.outline} ${c.outline}`} fill={INK} {...edge(3.6)} />
      <path d={b.outline} fill="#A9DDF2" />
      <path d={b.skin(-20, 44)} fill="#77BBD9" />
      <path d={b.ring(23.4, 0.9)} fill="#CFEFFB" />
      <path d={b.skin(0, 180, 6, 16)} fill={PAPER} {...edge(1)} />
      <path d={b.skin(0, 44, 6.4, 15.6)} fill={PAPER_D} />
      {/* bottle with deposit: an arrow that comes back */}
      <path d={b.skin(70, 150, 10, 12)} fill={GREEN} />
      <path d={b.down(134, 17.4, 24, 0.84)} {...line(1.3, PAPER)} />
      <path d={c.outline} fill={BLUE} {...edge(0.9)} />
      <path d={c.skin(-20, 50)} fill={BLUE_D} />
      <path d={c.ring(32.4)} fill={BLUE_L} />
    </>
  );
};
const LOAF: Spot[] = softened([[-7.4, 0], [-8.6, -4], [-8.2, -9.6], [-3.6, -13.4], [3.6, -13.4], [8.2, -9.6], [8.6, -4], [7.4, 0]]);
const Bread = ({ at, tip }: { at: Vec3; tip: number }) => {
  const put = putAt(at, tip);
  const on = frontOf(put, 14);
  const cut = (w: number) => cam.path(softened([[-7.6, -9], [-4.4, -12.9], [0, -13.5], [2.4, -13.2]]).map(([u, v], i, all) => put(u * 0.99, v * 0.99, w + (i / all.length) * 4)), true);
  return (
    <>
      <Plate put={put} outline={LOAF} thick={[-14, 14]} fill={CRUST_L} side={CRUST} sideTone={(u, v) => (v < -0.75 ? "#DB9850" : u < 0 || v < 0 ? CRUST : CRUST_D)} outer={3.8} inner={1.2} />
      {[-11.6, -6, -0.4, 5.2].map((w) => <g key={w}><path d={cut(w)} {...line(3, CRUST_D)} /><path d={cut(w)} {...line(1.5, "#F6D3A0")} /></g>)}
      <path d={on.line(LOAF.map(([u, v]): Spot => [u * 0.76, -6.6 + (v + 6.6) * 0.76]), false)} fill="#F6DDB4" />
      {([[-3, -8], [1.6, -5], [3.4, -8.6], [-1.4, -4], [0, -9.6]] as Spot[]).map(([u, v]) => <path key={u} d={on.disc(u, v, 0.8, 0.6, 32)} fill="#D9AE74" />)}
    </>
  );
};
const EGGBOX: Spot[] = [[-6.4, 0], [-7.4, -4.6], [-7.6, -5.4], [-6.2, -10], [6.2, -10], [7.6, -5.4], [7.4, -4.6], [6.4, 0]];
const Eggs = ({ at, tip }: { at: Vec3; tip: number }) => {
  const put = putAt(at, tip);
  const [on, side] = [frontOf(put, 12.4), leftOf(put, -7.5)];
  return (
    <>
      <Plate put={put} outline={EGGBOX} thick={[-12.4, 12.4]} fill="#9AB3A0" side="#7C9783" sideTone={tones("#B9CDBD", "#9AB3A0", "#7C9783")} outer={3.8} inner={1.2} />
      <path d={on.line([[-7, -5], [7, -5]])} {...line(1)} />
      <path d={side.line([[-11.6, -5], [11.6, -5]])} {...line(1)} />
      {/* hollows of the six eggs along its lower half */}
      {[-8, 0, 8].map((w) => <path key={w} d={side.draw(`M${w - 2.6} -0.6 C${w - 2.4} -3.6 ${w + 2.4} -3.6 ${w + 2.6} -0.6`)} {...line(0.9, "#5F7A67")} />)}
      <path d={cam.path([put(-4.6, -10, -9), put(4.6, -10, -9), put(4.6, -10, 9), put(-4.6, -10, 9)])} fill={YELLOW} {...edge(1)} />
      <path d={cam.path([put(-2, -10, -6), put(-2, -10, 6)], true)} {...line(1, YELLOW_D)} />
      <path d={cam.path([put(1.4, -10, -6), put(1.4, -10, 2)], true)} {...line(1, YELLOW_D)} />
      <g transform={on.lay(0, -6.1)}><Words size={3.8} spacing={0}>EIER</Words></g>
    </>
  );
};
const Thing = ({ kind, at, tip, tilt }: { kind: Goods; at: Vec3; tip: number; tilt: number }) => {
  if (kind === "milk") return <Milk at={at} tilt={tilt} />;
  if (kind === "bottle") return <Bottle at={at} />;
  return kind === "bread" ? <Bread at={at} tip={tip} /> : <Eggs at={at} tip={tip} />;
};
const FOOTPRINT: Record<Goods, Spot> = { milk: [7, 7], bottle: [5.4, 5.4], bread: [8, 14], eggs: [7, 12.4] };

/** Bar between two customers: a three-sided profile that lies across the belt. */
const Bar = ({ x }: { x: number }) => {
  const put: Put = (u, v, w) => [x + u, TOP - v, w];
  const [a, b] = [put(-5, 0, -16.4), put(0, -9, -16.4)];
  const slope = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const on = cam.sheet(b, [0, 0, 1], [(a[0] - b[0]) / slope, (a[1] - b[1]) / slope, 0]);
  return (
    <>
      <path d={top.rect(x - 4, -15.6, x + 8.6, 17.4)} fill={INK} opacity="0.3" />
      <Plate put={put} outline={[[-5, 0], [-0.6, -8.6], [0.6, -8.6], [5, 0]]} thick={[-16.4, 16.4]} fill={RED_D} side={RED} sideTone={(u) => (u < 0 ? RED : RED_D)} outer={3.8} inner={1.2} />
      <path d={on.round(1.6, 1.6, 31.2, 8, 0.8)} fill={PAPER} />
      <g transform={on.lay(16.4, 6.4)}><Words size={4.8} spacing={-0.1}>NÄCHSTER KUNDE</Words></g>
    </>
  );
};

/* ---------------------------------------------------------------- the cloth bag */
const [WIDE, DEPTH, HIGH] = [16.4, 13, 33];
const bagSpot = (u: number, h: number, w: number): Vec3 => [BAG + u, TRAY + h, w];
/** A corner-rounded ring round the bag; `share` = how full it is. */
const ringAt = (angle: number, h: number, share: number, wider = 0): Vec3 => {
  const [c, s] = [cos(rad(angle)), sin(rad(angle))];
  const k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3) * belly(h, share);
  return bagSpot(c * k * (WIDE + wider), h, s * k * (DEPTH + wider));
};
/** Rim of the bag: it stands open, a little uneven. */
const rimAt = (angle: number, share: number, lower = 0): Vec3 => { const [x, y, z] = ringAt(angle, HIGH, share, 0.8 * share); return [x, y + 1.1 * sin(rad(angle * 3 + 40)) - lower, z]; };
const belly = (h: number, share: number) => 1 + (0.05 + 0.09 * share) * sin((h / HIGH) * PI);
const Handle = ({ isFront, share }: { isFront: boolean; share: number }) => {
  const w = (isFront ? 1 : -1) * (DEPTH + 0.6 + 0.8 * share);
  const spots = isFront
    ? softened([[-7, HIGH - 2.4], [-7, HIGH - 7], [-6.4, HIGH - 13], [0, HIGH - 18.6], [6.4, HIGH - 13], [7, HIGH - 7], [7, HIGH - 2.4]], 3) // hangs down over the front
    : softened([[-8, HIGH - 2], [-7.6, HIGH + 12], [0, HIGH + 19], [7.6, HIGH + 12], [8, HIGH - 2]], 3); // stands up behind
  const d = cam.path(spots.map(([u, h]) => bagSpot(u, h, w + (isFront ? 0.8 : 0))), true);
  return (
    <>
      <path d={d} {...line(4.6)} />
      <path d={d} {...line(2.2, isFront ? CLOTH_D : CLOTH_DD)} />
    </>
  );
};
const BagBack = ({ share }: { share: number }) => {
  const rim = Array.from({ length: 60 }, (_, i) => rimAt(i * 6, share));
  return (
    <>
      <path d={cam.sheet([0, TRAY + 0.1, 0], [1, 0, 0], [0, 0, 1]).line(discSpots(BAG + 4, 1.4, 21, 15).map(([x, z]): Spot => [Math.min(R - 2.5, x), Math.max(3 - DEEP, z)]), false)} fill={INK} opacity="0.22" />
      <Handle isFront={false} share={share} />
      {/* the outline of the whole bag lies behind everything, so that it makes no knots at the ends of the rim */}
      <path d={cam.path(bagShape(share).below, true)} {...line(4.4)} />
      <path d={cam.path(rim)} fill={CLOTH_DD} {...edge(4)} />
      <path d={cam.path(rim)} fill={CLOTH_DD} />
      <path d={cam.path(Array.from({ length: 25 }, (_, i) => rimAt(200 + i * 6, share)).map(([x, y, z]): Vec3 => [x, y - 3, z]), true)} {...line(1.2, "#8A7146")} />
    </>
  );
};
/** Outline of the bag as it is seen from here: its rim, and the open line down one side, along the bottom and up the other side. */
const bagShape = (share: number) => {
  // the bag ends to the left and right where its ring is seen farthest out
  const angles = Array.from({ length: 121 }, (_, i) => i * 3 - 90);
  const farthest = (k: 1 | -1) => angles.reduce((best, angle) => (k * cam.at(ringAt(angle, 16, share))[0] > k * cam.at(ringAt(best, 16, share))[0] ? angle : best), k > 0 ? 0 : 180);
  const [from, till] = [farthest(-1), farthest(1)];
  const between = Array.from({ length: 41 }, (_, i) => from + ((till - from) * i) / 40);
  const column = (angle: number) => Array.from({ length: 11 }, (_, i) => (i === 0 ? rimAt(angle, share) : ringAt(angle, HIGH * (1 - i / 10), share)));
  const rim = between.map((angle) => rimAt(angle, share));
  const below = [...column(till), ...[...between].reverse().slice(1, -1).map((angle) => ringAt(angle, 0, share)), ...column(from).reverse()];
  return { from, between, column, rim, below };
};
const BagFront = ({ share }: { share: number }) => {
  const { from, between, column, rim, below } = bagShape(share);
  const whole = cam.path([...rim, ...below.slice(1, -1)]);
  const on = cam.sheet(bagSpot(0, 0, DEPTH + 0.8 + share), [1, 0, 0], [0, -1, 0]);
  const turn = between.filter((angle) => angle > 138);
  return (
    <>
      <path d={whole} fill={CLOTH} />
      <path d={cam.path([...turn.map((angle) => rimAt(angle, share)), ...column(turn[turn.length - 1]).slice(1), ...[...turn].reverse().slice(1).map((angle) => ringAt(angle, 0, share)), ...column(from).reverse().slice(1)])} fill={CLOTH_D} />
      <path d={cam.path(between.slice(1, -1).map((angle) => rimAt(angle, share, 3)), true)} {...line(0.9, CLOTH_DD)} strokeDasharray="1.8 1.4" />
      <path d={cam.path(rim, true)} {...line(1.6)} strokeLinecap="butt" />
      {/* folds of the cloth, softer the fuller it is */}
      <path d={on.draw("M-10 -5 C-8 -9 -9.4 -13 -7 -17 M4 -3 C5 -5 4 -7 6 -8.4")} {...line(1.1, CLOTH_D)} opacity={1 - share * 0.5} />
      {/* print: a sprout */}
      <path d={on.draw("M0.4 -4.4 C0.4 -7 0.2 -8.6 0 -10")} {...line(1.5, GREEN_D)} />
      <path d={on.draw("M0 -9.4 C-6 -8.6 -7.6 -12.4 -7.4 -15 C-2.6 -15.4 0 -13 0 -9.4 Z")} fill={GREEN} />
      <path d={on.draw("M0.2 -10.4 C0 -14.6 2.6 -17 7 -16.8 C7.2 -12.8 4.4 -10.2 0.2 -10.4 Z")} fill="#8BC34A" />
      <Handle isFront share={share} />
    </>
  );
};

/** Where one sees the things in the bag: over its rim everywhere, below the rim only inside the bag. */
const openBag = (share: number) => {
  const spots = bagShape(share).below.map(cam.at);
  const [[rx, ry], [lx, ly]] = [spots[0], spots[spots.length - 1]];
  return trace([...spots, [lx - 90, ly], [lx - 90, -40], [rx + 60, -40], [rx + 60, ry]]);
};

export const SupermarketbeltObject: Draw = ({ t }) => {
  const id = useId();
  const [share, tilt, x] = [filled(t), lean(t), barAt(t)];
  const goods = GOODS.map((kind, k) => ({ kind, k, ...goodsAt(k, t) }));
  const reading = goods.reduce((most, { k }) => Math.max(most, soften(t, readAt(k) - 5, readAt(k)) * soften(t, readAt(k) + 9, readAt(k) + 3)), 0);
  const isBroken = goods.some(({ at }) => Math.abs(at[0] - CELL - 4) < 7 && at[1] < TOP + 6) || x > CELL - 6;
  const onDesk = goods.filter((thing) => !thing.isInBag);
  return (
    <g opacity={ease(t, 0, 5)}>
      <Desk t={t} />
      <Scanner reading={reading} />
      <Beam side={-1} isBroken={isBroken} />
      <Pole t={t} />
      <Receipt t={t} />
      <BagBack share={share} />
      <clipPath id={id}><path d={openBag(share)} /></clipPath>
      {goods.filter((thing) => thing.isInBag).sort((a, b) => a.at[2] - b.at[2]).map(({ kind, at, tip }) => <g key={kind} clipPath={kind === "eggs" ? undefined : `url(#${id})`}><Thing kind={kind} at={at} tip={tip} tilt={0} /></g>)}
      <BagFront share={share} />
      {onDesk.map(({ kind, at }) => { const [w, h] = FOOTPRINT[kind]; const high = at[1] - TOP; return <path key={kind} d={top.disc(Math.min(46, at[0] + 2.6), at[2] + 1.4, w + 1, h + 1, 40)} fill={INK} opacity={0.34 * soften(high, 34, 0) * soften(at[0], 52, 40)} />; })}
      {/* the farther a thing is on the belt, the earlier it is drawn: we stand at the left */}
      {onDesk.map(({ kind, at, tip }) => <Thing key={kind} kind={kind} at={at} tip={tip} tilt={kind === "milk" && at[0] < CELL + 1 ? tilt : 0} />)}
      <Bar x={x} />
      <Beam side={1} isBroken={isBroken} />
    </g>
  );
};
