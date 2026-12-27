import { useId } from "react";
import { HOOP, KEY, LONG, type LockPlace, WHEEL, barAt, breeze, isBehind, keyTurn, leanAt, lightAt, lockAt, rollAt, tagSwing, wheelTurn } from "./bikeparkingMotion";
import { Solid, Words, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { type Profile, type Spot, add, look, softened, trace } from "./homeSpace";
import { BLUE, BLUE_D, type Draw, INK, PAPER, RED, RED_D, YELLOW, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";

/**
 * City bike at a leaning hoop, in centimetres: 28 inch wheels, wheel base 108 cm, hub dynamo, chain case on its right side (it looks to the
 * right, so that is the side we see), basket with bread. The movement is in bikeparkingMotion.ts.
 */
const STEEL = "#B9C2CF";
const STEEL_L = "#E9EEF4";
const STEEL_D = "#7C8797";
const LEATHER = "#A8623A";
const LEATHER_D = "#7C4424";
const LEATHER_L = "#D08B5C";
const TYRE = "#EFE2C4";
const TYRE_D = "#C9B68C";
const WICKER = "#D9A863";
const WICKER_D = "#A87637";
const WICKER_L = "#F0CB90";
const CASE = "#39424F";
const CRUST = "#D2904A";
const CRUST_D = "#9C5D26";

const cam = look({ yaw: -20, pitch: 14, distance: 900, zoom: 0.77, target: [0, 60, 0], place: [101, 123] });
const Plate = plateFor(cam);
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const [L, R, BACK, NEAR] = [-108, 102, -76, 26];
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);

/** Cuts the corners of a line in space, so a few points give a soft bend. */
const bent = (spots: Vec3[], times = 3): Vec3[] => {
  if (times === 0) return spots;
  const cut = spots.slice(1).flatMap((b, i): Vec3[] => { const a = spots[i]; const step: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return [add(a, step, 0.25), add(a, step, 0.75)]; });
  return bent([spots[0], ...cut, spots[spots.length - 1]], times - 1);
};
/** Tubes that belong together: one outline round all of them, so no line cuts through a joint. `w` = width on the artboard. */
const Tubes = ({ of, w, fill, shine, outer = 2.6 }: { of: Vec3[][]; w: number; fill: string; shine?: string; outer?: number }) => {
  const d = of.map((spots) => cam.path(spots, true)).join(" ");
  return (
    <>
      <path d={d} {...line(w + outer)} />
      <path d={d} {...line(w, fill)} />
      {shine && <path d={of.map((spots) => trace(spots.map(cam.at).map(([x, y]): Spot => [x - w * 0.16, y - w * 0.2]), true)).join(" ")} {...line(w * 0.3, shine)} />}
    </>
  );
};

/* ---------------------------------------------------------------- the place */
const Ground = () => {
  const b = cam.box([L, -10, BACK], [R, 0, NEAR]);
  const front = cam.sheet([0, 0, NEAR], [1, 0, 0], [0, -1, 0]);
  const rows = [BACK, -42, -8, NEAR];
  return (
    <>
      <Solid outer={5} inner={1.6} sides={[{ d: b.left, fill: "#C3BBAF" }, { d: b.front, fill: "#A89F93" }, { d: b.top, fill: "#DAD4CA" }]} />
      {/* paving in rows, every second row shifted by half a slab */}
      {rows.slice(1, -1).map((z) => <path key={z} d={ground.line([[L + 1.4, z], [R - 1.4, z]])} {...line(1.1, "#A89F93")} />)}
      {rows.slice(0, -1).map((z, i) => Array.from({ length: 6 }, (_, k) => { const x = L + 20 + (i % 2) * 18 + k * 36; return x < R - 3 ? <path key={`${z}${k}`} d={ground.line([[x, z + 1.2], [x, rows[i + 1] - 1.2]])} {...line(1.1, "#A89F93")} /> : null; }))}
      {([[-70, 10, 28], [-20, -60, 24], [58, -28, 26], [30, 16, 22], [84, 8, 12]] as [number, number, number][]).map(([x, z, w]) => <path key={x} d={ground.line([[x, z], [x + w * 0.4, z]])} {...line(1, "#C3BBAF")} />)}
      <path d={front.line([[L + 3, 2.6], [R - 3, 2.6]])} {...line(1.1, "#C3BBAF")} />
      {[-52, 20, 66].map((x) => <path key={x} d={front.line([[x, 1.4], [x, 9]])} {...line(1.1, "#8D8478")} />)}
      {/* leaves that lie there */}
      {([[-88, 14, 20, YELLOW], [92, -20, -30, "#D9772F"], [44, 20, 50, YELLOW], [-34, 18, -10, "#D9772F"]] as [number, number, number, string][]).map(([x, z, turn, fill]) => {
        const leaf = cam.sheet([x, 0.2, z], [cos(rad(turn)), 0, sin(rad(turn))], [-sin(rad(turn)), 0, cos(rad(turn))]);
        return <g key={x}><path d={leaf.draw("M-8 0 C-4 -8.6 4 -8.6 8 0 C4 8.6 -4 8.6 -8 0 Z")} fill={fill} {...edge(0.8)} /><path d={leaf.line([[-11, 0], [4, 0]])} {...line(0.5)} /></g>;
      })}
    </>
  );
};
/** A leaning hoop: a round steel tube on two foot plates, each with its bolts. */
const Hoop = ({ x, z }: { x: number; z: number }) => {
  const [a, b] = [x - 16, x + 58];
  const tube = bent([[a, 0, z], [a, 68, z], [a, 84, z], [a + 16, 84, z], [b - 16, 84, z], [b, 84, z], [b, 68, z], [b, 0, z]]);
  return (
    <>
      <path d={ground.line([[a + 2, z + 1], [b + 14, z + 12]])} {...line(3.6)} opacity="0.12" />
      {[a, b].map((u) => <g key={u}><path d={ground.disc(u, z, 8, 8, 40)} fill={STEEL_D} {...edge(1.8)} />{[45, 135, 225, 315].map((w) => <path key={w} d={ground.disc(u + cos(rad(w)) * 5.4, z + sin(rad(w)) * 5.4, 1, 1, 32)} fill={INK} />)}</g>)}
      <Tubes of={[tube]} w={3.6} fill={STEEL} shine={STEEL_L} outer={3} />
    </>
  );
};
const Sign = () => {
  const [x, z] = [-75, -64];
  const put: Put = (u, v, w) => [x + u, 134 - v, z + 3 + w];
  const plate: Put = (u, v, w) => [x + u, 104 - v, z + 3 + w];
  const [face, low] = [cam.sheet([x, 134, z + 4], [1, 0, 0], [0, -1, 0]), cam.sheet([x, 104, z + 4], [1, 0, 0], [0, -1, 0])];
  const corners = (w: number, h: number): Spot[] => ([[w - 3, -h + 3, -90], [w - 3, h - 3, 0], [-w + 3, h - 3, 90], [-w + 3, -h + 3, 180]] as const).flatMap(([u, v, from]) => Array.from({ length: 7 }, (_, i): Spot => [u + cos(rad(from + i * 15)) * 3, v + sin(rad(from + i * 15)) * 3]));
  return (
    <>
      <path d={ground.disc(x, z, 7, 7, 40)} fill={STEEL_D} {...edge(1.8)} />
      <Tubes of={[[[x, 0, z], [x, 154, z]]]} w={3} fill={STEEL} shine={STEEL_L} outer={3} />
      <Plate put={plate} outline={corners(18, 10)} thick={[-1, 1]} fill={PAPER} side={STEEL_D} outer={3.4} inner={1.1} />
      <Plate put={put} outline={corners(18, 18)} thick={[-1, 1]} fill={BLUE} side={BLUE_D} outer={3.8} inner={1.2} />
      <path d={face.round(-15.6, -15.6, 15.6, 15.6, 2)} {...line(1.1, PAPER)} />
      <g transform={face.lay(0, 9.6)}><Words size={27} fill={PAPER} spacing={0}>P</Words></g>
      {/* small bicycle: this place is for bikes */}
      <path d={`${low.disc(-7, 2.6, 4.4)} ${low.disc(7.4, 2.6, 4.4)} ${low.draw("M-7 2.6 L-3.4 -4 H4.4 L7.4 2.6 M4.4 -4 L0 2.6 H-7 M0 2.6 L-4 -5.4 M-6 -5.6 H-2 M7.4 2.6 L3.8 -6.4 H6.6")}`} {...line(1.2)} />
    </>
  );
};

/* ---------------------------------------------------------------- the bike: x forwards, y up from the ground, z to its right side */
type At = (x: number, y: number, z?: number) => Vec3;
const placed = (roll: number, lean: number): At => {
  const [c, s] = [cos(rad(lean)), sin(rad(lean))];
  return (x, y, z = 0) => [x + roll, y * c + z * s, 2 + z * c - y * s];
};
const sideAt = (at: At, z: number) => { const o = at(0, 0, z); const [u, v] = [at(1, 0, z), at(0, 1, z)]; return cam.sheet(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]], [v[0] - o[0], v[1] - o[1], v[2] - o[2]]); };
const [REAR, FRONT, CRANK]: Spot[] = [[-46, WHEEL], [62, WHEEL], [0, 28]];
const SPOKES = 28;

const Wheel = ({ at, hub: [hx, hy], turn, isFront }: { at: At; hub: Spot; turn: number; isFront?: boolean }) => {
  const ring = (z: number, r1: number, r2: number) => { const s = sideAt(at, z); return `${s.disc(hx, hy, r1, r1, 72)} ${s.disc(hx, hy, r2, r2, 72)}`; };
  const on = sideAt(at, 0);
  const spot = (angle: number, r: number): Spot => [hx + cos(angle) * r, hy + sin(angle) * r];
  // each spoke leaves the hub sideways: neighbours lean to opposite sides, so they cross. The wheel turns clockwise as the bike rolls right
  const spokes = Array.from({ length: SPOKES }, (_, i) => { const a = (i / SPOKES) * PI * 2 - turn; return on.line([spot(a + (i % 2 ? 1.25 : -1.25), 3), spot(a, 28.4)]); }).join(" ");
  const mid = sideAt(at, 2);
  return (
    <>
      {[-2.2, 2].map((z) => <path key={z} d={ring(z, 34, 29)} fillRule="evenodd" fill={INK} {...edge(2.4)} />)}
      {[-2.2, -1.2, -0.2, 0.8].map((z) => <path key={z} d={ring(z, 34, 30)} fillRule="evenodd" fill={TYRE_D} />)}
      {[-1.6, 0].map((z) => <path key={z} d={ring(z, 30.2, 28.4)} fillRule="evenodd" fill={STEEL_D} />)}
      <path d={spokes} {...line(0.75, STEEL_D)} />
      <path d={ring(2, 34, 30.4)} fillRule="evenodd" fill={TYRE} />
      <path d={ring(2, 30.2, 28.4)} fillRule="evenodd" fill={STEEL} stroke={INK} strokeWidth="0.8" />
      <path d={mid.arc(hx, hy, 32.6, 115, 165, 20)} {...line(1, PAPER)} />
      {/* yellow reflectors between the spokes, and the valve */}
      {[0.6, 0.6 + PI].map((a) => <path key={a} d={mid.line([[-0.13, 21], [0.13, 21], [0.13, 25.4], [-0.13, 25.4]].map(([w, r]) => spot(a + w - turn, r)), false)} fill={YELLOW} {...edge(1)} />)}
      <path d={mid.line([spot(2.2 - turn, 28), spot(2.2 - turn, 24.6)])} {...line(1.3)} />
      <Tubes of={[[at(hx, hy, -5), at(hx, hy, 5)]]} w={isFront ? 4.4 : 3.6} fill={STEEL} outer={2.2} />
      <path d={sideAt(at, 5.4).disc(hx, hy, 2, 2, 32)} fill={STEEL_L} {...edge(1)} />
    </>
  );
};
/** Mudguard: a strip of metal bent round the wheel; one sees its outer skin and its near edge. */
const Guard = ({ at, hub: [hx, hy], from, till }: { at: At; hub: Spot; from: number; till: number }) => {
  const arc = (z: number, r: number) => Array.from({ length: 37 }, (_, i) => { const a = rad(from + ((till - from) * i) / 36); return at(hx + cos(a) * r, hy + sin(a) * r, z); });
  const skin = cam.path([...arc(-3.4, 37.4), ...arc(3.4, 37.4).reverse()]);
  const side = cam.path([...arc(3.4, 37.4), ...arc(3.4, 35).reverse()]);
  return (
    <>
      <path d={`${skin} ${side}`} fill={INK} {...edge(2.8)} />
      <path d={skin} fill="#F0555A" stroke="#F0555A" strokeWidth="0.3" />
      <path d={side} fill={RED} stroke={RED} strokeWidth="0.3" />
      <path d={cam.path(arc(3.4, 37.4), true)} {...line(0.9)} />
    </>
  );
};
const basketSpot = (side: "right" | "rear" | "front" | "left", p: number, q: number): Vec3 => {
  // q = 0 at the rim, 1 at the bottom; the basket is wider at its top
  const [x0, x1, z] = [49 + 3 * q, 84 - 3 * q, 17 - 3 * q];
  const y = 99 - 20 * q;
  if (side === "right" || side === "left") return [x0 + (x1 - x0) * p, y, side === "right" ? z : -z];
  return [side === "rear" ? x0 : x1, y, -z + 2 * z * p];
};
const LOAF: Profile = softened([[0, 10], [4, 12.4], [10, 10.6], [12, 4], [12, 0.4]].map(([h, r], i): [number, number] => [h + i * 0.02, r]), 3);
const Basket = ({ at, wave }: { at: At; wave: number }) => {
  const p = (side: Parameters<typeof basketSpot>[0], a: number, b: number) => at(...basketSpot(side, a, b));
  const quad = (side: Parameters<typeof basketSpot>[0]) => cam.path([p(side, 0, 0), p(side, 1, 0), p(side, 1, 1), p(side, 0, 1)]);
  const weave = (side: "right" | "rear", n: number) => Array.from({ length: 6 }, (_, row) => Array.from({ length: n }, (_, i) => { const a = 0.09 + ((i + (row % 2) * 0.42) / n) * 0.84; const b = (row + 1) / 6.8; return cam.path([p(side, a, b), p(side, Math.min(0.91, a + 0.5 / n), b)], true); }).join(" ")).join(" ");
  const rim = cam.path([p("rear", 0, 0), p("rear", 1, 0), p("right", 1, 0), p("front", 0, 0)]);
  const [bx, by, bz] = at(69, 94, 2);
  const loaf = cam.turned(LOAF, bx, bz, by);
  const [low, high] = [at(57, 84, -4), at(62, 124, -9)];
  const stick = (k: number): Vec3 => [low[0] + (high[0] - low[0]) * k, low[1] + (high[1] - low[1]) * k, low[2] + (high[2] - low[2]) * k];
  // cloth that hangs over the near rim, its lower corners move in the breeze
  const cloth = (a: number, q: number): Vec3 => { const [x, y, z] = basketSpot("right", 0.12 + a * 0.5, q * (0.62 + 0.14 * sin(a * PI))); return at(x + wave * 1.5 * q * q, y, z + 0.8 + (1 + wave) * 1.1 * q); };
  const clothEdge = [...Array.from({ length: 9 }, (_, i) => cloth(i / 8, 0)), ...Array.from({ length: 6 }, (_, i) => cloth(1, (i + 1) / 6)), ...Array.from({ length: 9 }, (_, i) => cloth(1 - i / 8, 1)), ...Array.from({ length: 6 }, (_, i) => cloth(0, 1 - (i + 1) / 6))];
  return (
    <>
      <path d={`${quad("rear")} ${quad("right")} ${rim}`} fill={INK} {...edge(4)} />
      <path d={rim} fill={WICKER_D} />
      {/* baguette and a round loaf */}
      <path d={cam.path([stick(0), stick(1)], true)} {...line(9.4)} />
      <path d={cam.path([stick(0), stick(1)], true)} {...line(6.6, CRUST)} />
      <path d={cam.path([stick(0.4), stick(0.99)].map(([x, y, z]): Vec3 => [x - 2, y, z]), true)} {...line(1.6, "#EDBB7C")} />
      {[0.5, 0.64, 0.78, 0.92].map((k) => { const [x, y, z] = stick(k); return <path key={k} d={cam.path([[x - 2, y - 2, z], [x + 2.4, y + 2.6, z]], true)} {...line(1.5, "#F8DDB0")} />; })}
      <path d={loaf.outline} fill={CRUST} {...edge(3)} />
      <path d={loaf.outline} fill={CRUST} />
      <path d={loaf.skin(0, 46)} fill={CRUST_D} />
      {[130, 100, 70].map((w) => <path key={w} d={loaf.down(w, 4.4, 10.8, 0.94)} {...line(1.3, "#F8DDB0")} />)}
      <path d={quad("rear")} fill={WICKER_L} {...edge(1.2)} />
      <path d={quad("right")} fill={WICKER} {...edge(1.2)} />
      <path d={weave("rear", 4)} {...line(1.1, WICKER)} />
      <path d={weave("right", 6)} {...line(1.1, WICKER_D)} />
      <path d={cam.path([p("rear", 0, 0), p("rear", 1, 0), p("right", 1, 0)], true)} {...line(4)} />
      <path d={cam.path([p("rear", 0, 0), p("rear", 1, 0), p("right", 1, 0)], true)} {...line(2, WICKER_L)} />
      <path d={cam.path(clothEdge)} fill={PAPER} {...edge(2.2)} />
      <path d={cam.path(clothEdge)} fill={PAPER} />
      {[0.2, 0.5, 0.8].map((a) => <path key={a} d={cam.path(Array.from({ length: 7 }, (_, i) => cloth(a, 0.04 + (i / 6) * 0.9)), true)} {...line(1.5, BLUE)} strokeLinecap="butt" />)}
      {[0.35, 0.72].map((q) => <path key={q} d={cam.path(Array.from({ length: 9 }, (_, i) => cloth(0.07 + (i / 8) * 0.86, q)), true)} {...line(1.5, BLUE)} strokeLinecap="butt" opacity="0.75" />)}
    </>
  );
};
const Bike = ({ at, turn, light, wave, id }: { at: At; turn: number; light: number; wave: number; id: string }) => {
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const c = (x: number, y: number, z: number) => at(x ? x1 : x0, y ? y1 : y0, z ? z1 : z0); return { left: cam.path([c(0, 1, 0), c(0, 1, 1), c(0, 0, 1), c(0, 0, 0)]), front: cam.path([c(0, 1, 1), c(1, 1, 1), c(1, 0, 1), c(0, 0, 1)]), top: cam.path([c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1)]) }; };
  const bar = (k: 1 | -1) => bent([at(36, 101, 0), at(40, 103, 7 * k), at(39, 104.4, 18 * k), at(29, 104, 26 * k), at(15, 102, 28 * k)]);
  const grip = (k: 1 | -1) => [at(26, 103.6, 26.6 * k), at(14, 101.8, 28.2 * k)];
  const crank = (k: 1 | -1): Spot => [CRANK[0] - 14 * k, CRANK[1] - 9.5 * k];
  const pedal = (k: 1 | -1) => { const [x, y] = crank(k); const b = box(x - 5, y - 1.6, k > 0 ? 10 : -19, x + 5, y + 1.6, k > 0 ? 19 : -10); const on = sideAt(at, k > 0 ? 19 : -10); return <><Solid outer={2.8} inner={0.9} sides={[{ d: b.left, fill: "#5A6472" }, { d: b.front, fill: CASE }, { d: b.top, fill: "#5A6472" }]} /><path d={on.rect(x - 3, y - 0.8, x + 3, y + 0.8)} fill={YELLOW} /></>; };
  const rack = (z: number) => [at(-79, 75, z), at(-22, 75, z)];
  const tail = box(-82.6, 68, -4, -79, 75, 4);
  const lampBody = box(77, 68.6, -4, 84, 76.4, 4);
  const caseShape = [...discSpots(CRANK[0], CRANK[1], 11, 11, 48).filter(([x]) => x > -1), ...discSpots(REAR[0], REAR[1], 6.6, 6.6, 48).filter(([x]) => x < REAR[0] + 1)].sort((a, b) => Math.atan2(a[1] - 31, a[0] + 23) - Math.atan2(b[1] - 31, b[0] + 23));
  const right = sideAt(at, 6.6);
  const saddle = { top: bent([at(-38, 96.4, -9), at(-24, 95.4, -8), at(-12, 95.6, -2.6), at(-7, 95, 0), at(-12, 95.6, 2.6), at(-24, 95.4, 8), at(-38, 96.4, 9)]) };
  const under = saddle.top.map(([x, y, z], i, all): Vec3 => [x, y - 4.4 + 2.2 * sin((i / (all.length - 1)) * PI), z]);
  const [lampX, lampY] = cam.at(at(84, 72.4, 0));
  return (
    <>
      {/* far side: left grip, left crank */}
      <Tubes of={[bar(-1)]} w={2} fill={STEEL} outer={2.2} />
      <Tubes of={[grip(-1)]} w={3.4} fill={LEATHER_D} outer={2.4} />
      <Tubes of={[[at(...CRANK, -6), at(...crank(-1), -8)]]} w={2} fill={STEEL_D} outer={2.2} />
      {pedal(-1)}
      <Tubes of={[[at(-14, 70, -4), at(...REAR, -5)], [at(-60, 75, -7), at(...REAR, -6)], [at(...CRANK, -4), at(...REAR, -5)]]} w={1.8} fill={RED_D} outer={2.2} />
      <Tubes of={[bent([at(47, 68, -3.6), at(56, 48, -5), at(...FRONT, -5)])]} w={2} fill={RED_D} outer={2.2} />
      <Wheel at={at} hub={REAR} turn={turn} />
      <Wheel at={at} hub={FRONT} turn={turn} isFront />
      <Guard at={at} hub={REAR} from={196} till={55} />
      <Guard at={at} hub={FRONT} from={158} till={22} />
      {/* luggage rack with its spring clip, tail light with reflector */}
      <Tubes of={[rack(-7), rack(7), [at(-79, 75, -7), at(-79, 75, 7)], [at(-60, 75, -7), at(-60, 75, 7)], [at(-41, 75, -7), at(-41, 75, 7)], [at(-22, 75, -7), at(-22, 75, 7)]]} w={1.4} fill={STEEL} outer={2} />
      <Solid outer={3} inner={1} sides={[{ d: tail.left, fill: "#FF6B66" }, { d: tail.front, fill: RED }, { d: tail.top, fill: RED_D }]} />
      {light > 0.02 && <path d={tail.left} fill="#FFD3CC" opacity={light * 0.8} />}
      {/* frame: every tube ends in the middle of its joint */}
      <Tubes of={[[at(...CRANK), at(-17, 79)], [at(45.4, 72), at(...CRANK)], bent([at(42.4, 81), at(24, 66), at(8, 54), at(-8.4, 53)]), [at(40, 88), at(47, 68)]]} w={3} fill={RED} shine="#FF8D8A" outer={3} />
      <Tubes of={[[at(-17, 79), at(-20.4, 91)], [at(40, 88), at(36, 101)]]} w={2} fill={STEEL} shine={STEEL_L} outer={2.4} />
      <Tubes of={[[at(-14.6, 71, 3), at(...REAR, 5)], [at(...CRANK, 3), at(...REAR, 5)], [at(-60, 75, 7), at(...REAR, 6)]]} w={1.8} fill={RED} outer={2.4} />
      <Tubes of={[bent([at(47, 68, 3.6), at(56, 48, 5), at(...FRONT, 5)])]} w={2.2} fill={RED} shine="#FF8D8A" outer={2.4} />
      <Tubes of={[[at(46.4, 70, -3.8), at(46.4, 70, 3.8)]]} w={2.4} fill={RED} outer={2.4} />
      {/* chain case with its rivets */}
      <Plate put={(u, v, w) => at(u, v, w)} outline={caseShape} thick={[4.6, 6.6]} fill={CASE} side="#59636F" outer={3} inner={0.9} />
      <path d={right.line([[-41, 38.4], [-4, 36.6]])} {...line(1.2, "#6B7684")} />
      <path d={right.disc(CRANK[0], CRANK[1], 7, 7, 40)} {...line(1, "#6B7684")} />
      <path d={`${right.disc(-34, 33.4, 0.8, 0.8, 32)} ${right.disc(-20, 31.6, 0.8, 0.8, 32)}`} fill={STEEL} />
      <Tubes of={[[at(...CRANK, 8), at(...crank(1), 9)]]} w={2.2} fill={STEEL} shine={STEEL_L} outer={2.4} />
      <path d={sideAt(at, 9).disc(CRANK[0], CRANK[1], 2.4, 2.4, 32)} fill={STEEL_L} {...edge(1.1)} />
      {pedal(1)}
      {/* saddle on its two springs */}
      <Tubes of={[-6, 6].map((z) => [at(-34, 86, z), at(-34, 92, z)])} w={2.6} fill={STEEL} outer={2} />
      <Tubes of={[[at(-34, 86, -6), at(-34, 86, 6)], [at(-34, 86, 5), at(-20, 89, 0)]]} w={1.4} fill={STEEL_D} outer={1.8} />
      <path d={cam.silhouette([...saddle.top, ...under])} fill={LEATHER_D} {...edge(3.4)} />
      <path d={cam.silhouette([...saddle.top, ...under])} fill={LEATHER_D} />
      <path d={cam.path(saddle.top)} fill={LEATHER} {...edge(1)} />
      <path d={cam.path([at(-33, 96.3, -4), at(-20, 95.7, -2), at(-12, 95.8, -0.6)], true)} {...line(1.3, LEATHER_L)} />
      {/* front light on the mudguard, its beam behind the housing */}
      {light > 0.02 && <path d={cam.path([at(84.6, 75.6, 0), at(122, 86, 0), at(122, 38, 0), at(84.6, 69.2, 0)])} fill={`url(#${id})`} opacity={0.85 * light} />}
      {light > 0.02 && <circle cx={lampX} cy={lampY} r="5" fill={YELLOW_L} opacity={0.45 * light} />}
      <Solid outer={3} inner={1} sides={[{ d: lampBody.left, fill: "#5A6472" }, { d: lampBody.front, fill: CASE }, { d: lampBody.top, fill: "#5A6472" }]} />
      <path d={cam.path([at(82.4, 69.4, 4), at(84, 69.4, 4), at(84, 75.6, 4), at(82.4, 75.6, 4)])} fill={light > 0.02 ? YELLOW_L : STEEL_L} />
      <Basket at={at} wave={wave} />
      {/* brake cable in a soft bow, then the near half of the handlebar with its bell */}
      <path d={cam.path(bent([at(34, 103, 20), at(48, 106, 14), at(50, 92, 6), at(47, 74, 4)]), true)} {...line(1.1)} />
      <Tubes of={[bar(1)]} w={2.2} fill={STEEL} shine={STEEL_L} outer={2.4} />
      <Tubes of={[grip(1)]} w={3.8} fill={LEATHER} shine={LEATHER_L} outer={2.6} />
      <path d={cam.path(bent([at(35, 102, 23), at(28, 99.4, 31), at(16, 98.4, 32)]), true)} {...line(2.8)} />
      <path d={cam.path(bent([at(35, 102, 23), at(28, 99.4, 31), at(16, 98.4, 32)]), true)} {...line(1.1, STEEL_L)} />
      <Bell at={at(39.4, 106, 12)} />
    </>
  );
};
const BELL: Profile = softened([[0, 3.8], [2, 4], [4.2, 3], [4.6, 0.3]], 3);
const Bell = ({ at: [x, y, z] }: { at: Vec3 }) => {
  const b = cam.turned(BELL, x, z, y);
  return (
    <>
      <path d={b.outline} fill={STEEL} {...edge(2.4)} />
      <path d={b.outline} fill={STEEL} />
      <path d={b.skin(0, 50)} fill={STEEL_D} />
      <path d={b.down(130, 0.8, 3.4, 0.8)} {...line(1, PAPER)} />
    </>
  );
};

/* ---------------------------------------------------------------- the lock */
const inLock = ({ at, turn }: LockPlace) => (a: number, d: number, h = 0): Vec3 => { const [c, s] = [cos(rad(turn)), sin(rad(turn))]; return [at[0] + a * c + d * s, at[1] + h, at[2] - a * s + d * c]; };
const HALF = 6.5; // the arms go through the gap between seat stay and post and past the seat tube
const Shackle = ({ place, part, from = HOOP }: { place: LockPlace; part: "whole" | "far" | "near"; from?: number }) => {
  const p = inLock(place);
  const bend = bent([p(-HALF, 11), p(-HALF, 0), p(0, 0), p(HALF, 0), p(HALF, 11)]);
  // the near arm passes the post, then goes behind the seat stay, then comes out before the seat tube: each time only its part from that depth on is drawn
  const start = Math.max(0, from - place.at[2]);
  if (part === "near") return start < LONG - 1 ? <Tubes of={[[p(-HALF, Math.max(11, start)), p(-HALF, LONG)]]} w={2.6} fill="#4B5563" shine="#8894A5" outer={2.6} /> : null;
  return <Tubes of={[[p(-HALF, LONG), ...bend, p(HALF, LONG)]]} w={2.6} fill="#4B5563" shine="#8894A5" outer={2.6} />;
};
const Bolt = ({ place, turn, swing }: { place: LockPlace; turn: number; swing: number }) => {
  const p = inLock(place);
  const [c, s] = [cos(rad(turn)), sin(rad(turn))];
  const key = (u: number, v: number, d = 11): Vec3 => p(u * c - v * s, d, u * s + v * c);
  const bow = discSpots(0, 0, 3.6, 3, 36).map(([u, v]) => key(u, v));
  const [hx, hy] = cam.at(p(0, 11, -3.4));
  const w = 32 * Math.tanh(swing / 24);
  return (
    <>
      <Tubes of={[[p(-HALF - 3.4, 0), p(HALF + 3.4, 0)]]} w={4.6} fill={YELLOW} shine={YELLOW_L} outer={3} />
      <path d={[-HALF, HALF].map((a) => cam.path([p(a, 2.4, -2), p(a, 2.4, 2)], true)).join(" ")} {...line(1.1)} />
      {/* key: shaft, flat bow that turns with it, and a tag on a ring that hangs down */}
      <path d={cam.path([p(0, 3), p(0, 11)], true)} {...line(3)} />
      <path d={cam.path([p(0, 3), p(0, 11)], true)} {...line(1.2, STEEL_L)} />
      <path d={cam.path(bow)} fill={BLUE} {...edge(2.4)} />
      <path d={cam.path(bow)} fill={BLUE} />
      <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)}) rotate(${w.toFixed(2)})`}>
        <path d="M0 0.4 V4" {...line(1.2)} />
        <rect x="-2.1" y="3.6" width="4.2" height="6.4" rx="1.2" fill={RED} {...edge(1.4)} />
        <path d="M-0.9 5.4 H0.9 M-0.9 7.2 H0.5" {...line(0.7, PAPER)} />
      </g>
    </>
  );
};

export const BikeparkingObject: Draw = ({ t }) => {
  const id = useId();
  const [roll, lean] = [rollAt(t), leanAt(t)];
  const at = placed(roll, lean);
  const [light, wave] = [lightAt(t) * (1 + 0.05 * sin(t / 14)), breeze(t)];
  const lock = lockAt(t, at(-34, 77.6, 0));
  const bolt = barAt(t, at(-34 - LONG, 77.6, 0));
  const behind = isBehind(t);
  const shade = (from: number, till: number, z: number) => ground.line([[from + roll, z], [till + roll + 6, z - 5]]);
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={YELLOW_L} stopOpacity="0.9" /><stop offset="1" stopColor={YELLOW_L} stopOpacity="0" /></linearGradient>
      </defs>
      <Ground />
      <Sign />
      <Hoop x={8} z={-58} />
      {/* shadow of the bike: dark under the tyres, light under the frame */}
      <path d={shade(-74, 76, 1)} {...line(8)} opacity="0.12" />
      {[REAR, FRONT].map(([x]) => <path key={x} d={ground.disc(x + roll + 3, 0.6, 15, 4, 40)} fill={INK} opacity="0.32" />)}
      {behind && <Shackle place={lock} part="far" />}
      <Hoop x={8} z={HOOP} />
      {behind && <Shackle place={lock} part="near" />}
      <Bike at={at} turn={wheelTurn(t)} light={light} wave={wave} id={id} />
      {behind ? <Shackle place={lock} part="near" from={7} /> : <Shackle place={lock} part="whole" />}
      <Bolt place={bolt} turn={keyTurn(t)} swing={t > KEY - 20 ? tagSwing(t) : 0} />
    </g>
  );
};
