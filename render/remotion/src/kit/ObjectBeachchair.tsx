import type React from "react";
import { AWNING, FEET, GLASS, TABLE, awningSwing, ballWay, grassBend, hoodAngle } from "./beachchairMotion";
import { Solid, edge, line } from "./homeDrawing";
import { type Profile, type Spot, add, look, softened } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * Strandkorb: the hooded wicker chair of the German coast, on its own piece of beach. Two parts as in real life: the box with seat, arm rests
 * and foot rests, and the hood that hangs between its sides and is let back into a notch. The striped cloth is one sheet that runs up the
 * back, over the roof and out into the awning, so its stripes follow every bend. The movement is in beachchairMotion.ts.
 */
const CANE = "#F6F0E2";
const CANE_D = "#D8CBB0";
const CANE_DD = "#B9A98A";
const WOOD = "#C4864A";
const WOOD_D = "#955E2C";
const WOOD_L = "#E3B27E";
const SAND = "#F1D9A2";
const SAND_D = "#D9B874";
const SAND_DD = "#B8934E";

const cam = look({ yaw: -30, pitch: 15, distance: 600, zoom: 1.06, target: [0, 50, 0], place: [97, 96] });
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const HALF = 41; // half the width of the hood
const [IN, OUT] = [42, 46]; // side panels of the box
const SEAT = 33;

/* ---------------------------------------------------------------- weave: rows of short strips, each row shifted by half a strip */
type Sheet = ReturnType<typeof cam.sheet>;
/** Where a level line cuts a shape without hollows: from .. till. */
const spanAt = (shape: Spot[], v: number): Spot | null => {
  const cuts = shape.flatMap((a, i) => {
    const b = shape[(i + 1) % shape.length];
    return (a[1] <= v && b[1] > v) || (b[1] <= v && a[1] > v) ? [a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1])] : [];
  });
  return cuts.length < 2 ? null : [Math.min(...cuts), Math.max(...cuts)];
};
const Weave: React.FC<{ on: Sheet; shape: Spot[]; row?: number; brick?: number; inset?: number }> = ({ on, shape, row = 3.5, brick = 5.6, inset = 1.3 }) => {
  const [low, high] = [Math.min(...shape.map((p) => p[1])), Math.max(...shape.map((p) => p[1]))];
  const n = Math.floor((high - low - 1.6) / row);
  const start = low + (high - low - n * row) / 2;
  let [levels, ties, shades] = ["", "", ""];
  for (let k = 0; k < n; k++) {
    const [v0, v1] = [start + k * row, start + (k + 1) * row];
    const [a, b] = [spanAt(shape, v0 + 0.01), spanAt(shape, v1 - 0.01)];
    if (!a || !b) continue;
    const [from, till] = [Math.max(a[0], b[0]) + inset, Math.min(a[1], b[1]) - inset];
    if (k > 0) levels += on.line([[from, v0], [till, v0]]);
    for (let u = Math.ceil(from / brick) * brick + (k % 2 ? brick / 2 : 0); u < till; u += brick) {
      if (u - brick / 2 > from && u < till) ties += on.line([[u, v0 + 0.5], [u, v1 - 0.5]]);
      if (u + 0.6 > from && u + brick - 0.6 < till) shades += on.line([[u + 0.9, v1 - 0.9], [u + brick - 0.9, v1 - 0.9]]);
    }
  }
  return (
    <>
      <path d={shades} {...line(1.1, CANE_D)} strokeLinecap="butt" />
      <path d={levels} {...line(0.6, CANE_DD)} strokeLinecap="butt" />
      <path d={ties} {...line(0.8, CANE_DD)} strokeLinecap="butt" />
    </>
  );
};

/* ---------------------------------------------------------------- the hood in side view: (z, y), upright */
/** From the front edge over the roof and down the back. */
const ROOF: Spot[] = softened([[25, 107], [19, 110.4], [8, 113], [-6, 113.4], [-16, 111.6], [-23, 107], [-27, 99.5], [-28, 92], [-27, 78], [-25.4, 64], [-24, 50]]);
const FRONT_LOW: Spot = [17, 58.5];
const PIVOT: Spot = [-6, 54];
const makeHood = (angle: number) => {
  const [c, s] = [cos(rad(angle)), sin(rad(angle))];
  const at = (x: number, z: number, y: number): Vec3 => [x, PIVOT[1] + (z - PIVOT[0]) * s + (y - PIVOT[1]) * c, PIVOT[0] + (z - PIVOT[0]) * c - (y - PIVOT[1]) * s];
  // sheets to draw on: (z, -y) of the side view
  const side = (x: number) => cam.sheet(at(x, 0, 0), [0, s, c], [0, -c, s]);
  return { at, side };
};
type Hood = ReturnType<typeof makeHood>;
const SIDE: Spot[] = [FRONT_LOW, ...ROOF].map(([z, y]) => [z, -y]);
const STRIPES = 10;
const stripeAt = (k: number) => -HALF + (k * 2 * HALF) / STRIPES;

/** Which bends of the hood show us their outer side. */
const isOutside = (hood: Hood, i: number) => {
  const [a, b, c] = ([[-HALF, i], [HALF, i], [HALF, i + 1]] as const).map(([x, k]) => cam.at(hood.at(x, ...ROOF[k])));
  return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0;
};
/** A strip of the hood between two places across it, over the bends `from` .. `till`. */
const strip = (hood: Hood, x0: number, x1: number, from: number, till: number) => {
  const bends = ROOF.slice(from, till + 1);
  return cam.path([...bends.map((p) => hood.at(x0, ...p)), ...[...bends].reverse().map((p) => hood.at(x1, ...p))]);
};
const LAST = ROOF.length - 1;
/** The striped cloth inside: each stripe is one piece from the roof down the back, darker where it hangs over us. */
const ClothInside = ({ hood }: { hood: Hood }) => {
  const first = ROOF.findIndex((_, i) => i < LAST && !isOutside(hood, i));
  const bend = ROOF.findIndex((p, i) => i > 6 && p[1] < 109);
  return (
    <>
      <path d={strip(hood, -HALF, HALF, first, LAST)} fill={PAPER} />
      {first < bend && <path d={strip(hood, -HALF, HALF, first, bend)} fill={PAPER_D} />}
      {Array.from({ length: STRIPES / 2 }, (_, k) => {
        const [x0, x1] = [stripeAt(k * 2 + 1), stripeAt(k * 2 + 2)];
        return <g key={k}><path d={strip(hood, x0, x1, first, LAST)} fill={BLUE} />{first < bend && <path d={strip(hood, x0, x1, first, bend)} fill={BLUE_D} />}</g>;
      })}
    </>
  );
};
const RoofOutside = ({ hood }: { hood: Hood }) => {
  const seen = ROOF.map((_, i) => i).filter((i) => i < LAST && isOutside(hood, i));
  if (seen.length === 0) return null;
  const [from, till] = [seen[0], seen[seen.length - 1] + 1];
  const roof = strip(hood, -HALF, HALF, from, till);
  return (
    <>
      <path d={roof} fill={INK} {...edge(5)} />
      <path d={roof} fill={CANE} />
      {ROOF.map((p, i) => (i % 3 === 1 && i > from && i < till ? <path key={i} d={cam.path([hood.at(-HALF + 2, ...p), hood.at(HALF - 2, ...p)], true)} {...line(0.8, CANE_DD)} strokeDasharray="5 0.8" strokeLinecap="butt" /> : null))}
    </>
  );
};
const HoodInside = ({ hood }: { hood: Hood }) => {
  const right = hood.side(HALF);
  const outline = right.line(SIDE, false);
  const back = cam.path([...ROOF.map(([z, y]) => hood.at(-HALF, z, y)), ...[...ROOF].reverse().map(([z, y]) => hood.at(HALF, z, y))]);
  return (
    <>
      <path d={`${outline} ${back}`} fill={INK} {...edge(5)} />
      <ClothInside hood={hood} />
      <path d={outline} fill="#C9D9F2" />
      <path d={right.line([[16, -52], ...SIDE.slice(1, 22).map(([z, v]): Spot => [z - 4, v + 5]), [-8, -52]], false)} fill="#DCE7F8" />
      {/* cord for a towel across the side, on two buttons */}
      <path d={right.draw("M14 -84 C4 -80 -8 -80 -18 -84")} {...line(1.2, WOOD_D)} />
      {[14, -18].map((z) => <path key={z} d={right.disc(z, -84, 1.4, 1.4, 32)} fill={YELLOW} {...edge(0.9)} />)}
      <path d={outline} {...line(1.8)} />
    </>
  );
};
/** Two padded backs with buttons and piping; they lie on the cloth and go back with the hood. */
const BackPads = ({ hood }: { hood: Hood }) => (
  <>
    {[-1, 1].map((k) => {
      const [x0, x1] = k < 0 ? [-HALF + 2.4, -1.2] : [1.2, HALF - 2.4];
      const pad = cam.sheet(hood.at(x0, -19, 78), [1, 0, 0], add(hood.at(x0, -18.4, 77), hood.at(x0, -19, 78), -1).map((v) => v * 0.86) as Vec3);
      const [w, h] = [x1 - x0, 44];
      return (
        <g key={k}>
          <path d={pad.round(0, 0, w, h, 5)} fill={BLUE} {...edge(3)} />
          <path d={pad.round(w * 0.72, 3, w - 2, h - 2, 3.6)} fill={BLUE_D} />
          <path d={pad.round(2, 2, w - 2, h - 2, 3.8)} {...line(0.9, BLUE_L)} />
          {[0.28, 0.72].flatMap((u) =>
            [12, 26].map((v) => (
              <g key={`${u}-${v}`}>
                <path d={pad.disc(w * u, v, 1.5, 1.5, 40)} fill={PAPER} {...edge(0.9)} />
                <path d={pad.draw(`M${w * u - 4} ${v - 1.4} L${w * u - 2} ${v - 0.5} M${w * u + 2} ${v + 0.5} L${w * u + 4} ${v + 1.4}`)} {...line(0.9, "#123F92")} />
              </g>
            )),
          )}
        </g>
      );
    })}
  </>
);
const shrink = ([z, v]: Spot, kz: number, kv: number): Spot => [-1 + (z + 1) * kz, -80 + (v + 80) * kv];
const arcSpots = (u: number, v: number, r: number, from: number, till: number): Spot[] => Array.from({ length: 9 }, (_, i) => { const w = rad(from + ((till - from) * i) / 8); return [u + cos(w) * r, v + sin(w) * r]; });
const HoodOutside = ({ hood }: { hood: Hood }) => {
  const left = hood.side(-HALF);
  const outline = left.line(SIDE, false);
  const rim = [hood.at(-HALF, ...FRONT_LOW), hood.at(-HALF, ...ROOF[0]), hood.at(HALF, ...ROOF[0]), hood.at(HALF, ...FRONT_LOW)];
  const plait = left.line(SIDE.map((p) => shrink(p, 0.92, 0.95)), false);
  return (
    <>
      <path d={outline} fill={INK} {...edge(5)} />
      <RoofOutside hood={hood} />
      <path d={outline} fill={CANE} />
      <Weave on={left} shape={SIDE.map((p) => shrink(p, 0.87, 0.91))} />
      {/* plaited edge all round */}
      <path d={plait} {...line(2, CANE_D)} />
      <path d={plait} {...line(0.8, CANE_DD)} strokeDasharray="1.6 1.6" />
      <path d={outline} {...line(1.8)} />
      {/* a life belt instead of a rental number */}
      <path d={`${left.disc(-2, -90, 10, 10, 56)} ${left.disc(-2, -90, 4.8, 4.8, 40)}`} fillRule="evenodd" fill={RED} {...edge(1.5)} />
      {[45, 135, 225, 315].map((w) => <path key={w} d={left.line([...arcSpots(-2, -90, 9.4, w - 17, w + 17), ...arcSpots(-2, -90, 5.4, w + 17, w - 17)], false)} fill={PAPER} {...edge(0.7)} />)}
      {/* wooden bow round the opening */}
      <path d={cam.path(rim, true)} {...line(5.4)} />
      <path d={cam.path(rim, true)} {...line(2.6, WOOD)} />
      <path d={cam.path([add(rim[1], [4, 0.6, 0]), add(rim[2], [-6, 0.6, 0])], true)} {...line(0.8, WOOD_L)} />
    </>
  );
};

/** Striped cloth that unrolls from the front edge and hangs a little forward, with a frill at its end. */
const Awning = ({ hood, share, swing }: { hood: Hood; share: number; swing: number }) => {
  const start = hood.at(0, ...ROOF[0]);
  const long = 3 + 21 * share;
  const w = rad(26 + swing * 1.1); // 0 = straight down
  const down = (d: number): Spot => [start[1] - cos(w - rad(d * 0.5)) * d, start[2] + 1.5 + sin(w - rad(d * 0.5)) * d];
  const steps = 5;
  const row = Array.from({ length: steps + 1 }, (_, i) => down((long * i) / steps));
  const end = row[steps];
  const roll = 4.4 - 3 * share;
  const frill = 5.4 * soften(share, 0.5, 1);
  // the frill: small bows, each hanging from its own stripe, moved by the wind one after another
  const hem = (x: number): Vec3 => {
    const k = ((x + HALF) / (2 * HALF)) * STRIPES;
    const flap = sin(k * 0.9 + swing * 0.5) * 0.9 + swing * 0.12;
    return [x, end[0] - frill * (0.55 + 0.45 * Math.abs(sin(k * PI))), end[1] + flap * (frill / 5.4)];
  };
  const xs = Array.from({ length: STRIPES * 6 + 1 }, (_, i) => -HALF + (i * 2 * HALF) / (STRIPES * 6));
  const cloth = (x0: number, x1: number) => cam.path([...row.map(([y, z]): Vec3 => [x0, y, z]), ...[...row].reverse().map(([y, z]): Vec3 => [x1, y, z])]);
  const hanging = (x0: number, x1: number, low: Vec3[]) => cam.path([[x0, end[0], end[1]], ...low, [x1, end[0], end[1]]]);
  const ring = (x: number) => Array.from({ length: 40 }, (_, i): Vec3 => [x, end[0] + sin((i * PI) / 20) * roll, end[1] + cos((i * PI) / 20) * roll]);
  const hasFrill = frill > 0.3;
  return (
    <>
      <path d={`${cloth(-HALF, HALF)} ${hasFrill ? hanging(-HALF, HALF, xs.map(hem)) : ""}`} fill={INK} {...edge(4)} />
      {Array.from({ length: STRIPES }, (_, k) => {
        const [x0, x1] = [stripeAt(k), stripeAt(k + 1)];
        const fill = k % 2 ? BLUE : PAPER;
        return (
          <g key={k}>
            <path d={cloth(x0, x1)} fill={fill} stroke={fill} strokeWidth="0.4" />
            {hasFrill && <path d={hanging(x0, x1, xs.slice(k * 6, k * 6 + 7).map(hem))} fill={k % 2 ? BLUE_D : PAPER_D} />}
          </g>
        );
      })}
      {hasFrill && <path d={cam.path([[-HALF + 1, end[0], end[1]], [HALF - 1, end[0], end[1]]], true)} {...line(1.2)} />}
      {roll > 1.45 && (
        <>
          <path d={cam.silhouette([...ring(-HALF), ...ring(HALF)])} fill={PAPER} {...edge(3)} />
          {Array.from({ length: STRIPES / 2 }, (_, k) => <path key={k} d={cam.silhouette([...ring(stripeAt(k * 2 + 1)), ...ring(stripeAt(k * 2 + 2))])} fill={BLUE} />)}
          <path d={cam.path(ring(-HALF))} fill={PAPER_D} {...edge(1.3)} />
          <path d={cam.silhouette([...ring(-HALF), ...ring(HALF)])} {...line(1.2)} />
        </>
      )}
    </>
  );
};

/** Pleated cloth that opens like a fan between the arm rest and the hood when the hood goes back. */
const Bellows = ({ hood, side }: { hood: Hood; side: -1 | 1 }) => {
  const x = side * HALF;
  const low: Vec3 = [x, 57.5, 21];
  const high = hood.at(x, ...FRONT_LOW);
  const root: Vec3 = [x, 57.5, PIVOT[0] - 6];
  const between = (k: number): Vec3 => add(add(low, add(high, low, -1), k), [0, sin(k * PI) * 1.4, sin(k * PI) * 1.8]);
  if (high[1] - low[1] < 2.4) return null;
  const pleats = 5;
  return (
    <>
      <path d={cam.path([root, ...Array.from({ length: 11 }, (_, i) => between(i / 10))])} fill={INK} {...edge(3)} />
      {Array.from({ length: pleats }, (_, i) => <path key={i} d={cam.path([root, between(i / pleats), between((i + 1) / pleats)])} fill={i % 2 ? BLUE_L : side > 0 ? "#DCE7F8" : PAPER_D} />)}
    </>
  );
};

/* ---------------------------------------------------------------- the box: (z, y) of its sides */
const PANEL: Spot[] = [[27, 0], [24, 56], [-24, 56], [-27, 0]];
const panelAt = (x: number) => PANEL.map(([z, y]): Vec3 => [x, y, z]);
const ArmRest = ({ side }: { side: -1 | 1 }) => {
  const [x0, x1] = side < 0 ? [-OUT - 1.4, -IN + 2.4] : [IN - 2.4, OUT + 1.4];
  const b = cam.box([x0, 56, -26], [x1, 59.4, 27]);
  return (
    <>
      <Solid outer={3.8} inner={1.3} sides={[{ d: b.left, fill: WOOD_L }, { d: b.front, fill: WOOD_D }, { d: b.top, fill: WOOD }]} />
      <path d={cam.path([[(x0 + x1) / 2, 59.4, -22], [(x0 + x1) / 2, 59.4, 22]], true)} {...line(0.9, WOOD_L)} />
      {[-18, 19].map((z) => {
        const [x, y] = cam.at([side < 0 ? x0 : (x0 + x1) / 2, side < 0 ? 57.7 : 59.4, z]);
        return <circle key={z} cx={x} cy={y} r="0.8" fill={INK} />;
      })}
    </>
  );
};
const BoxInside = () => (
  <>
    <path d={cam.path(panelAt(IN))} fill={INK} {...edge(5)} />
    <path d={cam.path(panelAt(IN))} fill="#C9D9F2" {...edge(1.6)} />
    <path d={cam.path([[IN, 0, 27], [IN, 56, 24], [OUT, 56, 24], [OUT, 0, 27]])} fill={INK} {...edge(3.6)} />
    <path d={cam.path([[IN, 0, 27], [IN, 56, 24], [OUT, 56, 24], [OUT, 0, 27]])} fill={WOOD} {...edge(0.8)} />
    <ArmRest side={1} />
  </>
);
/** Seat cushions, board under them with the two openings of the foot rests. */
const Seat = () => {
  const board = cam.sheet([-IN, SEAT - 5, 25], [1, 0, 0], [0, -1, 0]);
  return (
    <>
      {[[-IN + 1, -0.8], [0.8, IN - 1]].map(([x0, x1]) => {
        const top = cam.sheet([x0, SEAT + 2.6, -20], [1, 0, 0], [0, 0, 1]);
        const front = cam.sheet([x0, SEAT + 2.6, 26], [1, 0, 0], [0, -1, 0]);
        const w = x1 - x0;
        return (
          <g key={x0}>
            <path d={`${top.round(0, 0, w, 46, [2, 2, 0.1, 0.1])} ${front.round(0, 0, w, 8, [0.1, 0.1, 3, 3])}`} fill={INK} {...edge(3.6)} />
            <path d={top.round(0, 0, w, 46, [2, 2, 0.1, 0.1])} fill={BLUE_L} />
            <path d={front.round(0, 0, w, 8, [0.1, 0.1, 3, 3])} fill={BLUE} />
            <path d={front.line([[1.4, 0], [w - 1.4, 0]])} {...line(1.2, PAPER)} />
            {[0.28, 0.72].map((u) => <path key={u} d={top.disc(w * u, 24, 2, 3, 40)} fill={PAPER} {...edge(0.8)} />)}
          </g>
        );
      })}
      <path d={board.rect(0, 0, 2 * IN, SEAT - 5)} fill={WOOD} {...edge(3)} />
      {[1, 24.6].map((v) => <path key={v} d={board.line([[2.4, v + 1.4], [2 * IN - 2.4, v + 1.4]])} {...line(0.9, WOOD_L)} />)}
      {[4.4, 45.4].map((u) => <path key={u} d={board.round(u, 4.4, u + 34.2, 20, 1.4)} fill="#4F3115" />)}
    </>
  );
};
/** A foot rest: a padded drawer that comes out from under the seat and gets a leg to stand on. */
const FootRest = ({ side, share }: { side: -1 | 1; share: number }) => {
  const [x0, x1] = side < 0 ? [-IN + 5.4, -IN + 37.6] : [IN - 37.6, IN - 5.4];
  const far = 25.6 + 24 * share;
  const b = cam.box([x0, 9, 25.6], [x1, 21, far]);
  const top = cam.sheet([x0, 22.6, 25.6], [1, 0, 0], [0, 0, 1]);
  const front = cam.sheet([x0, 21, far], [1, 0, 0], [0, -1, 0]);
  const w = x1 - x0;
  const leg = soften(share, 0.55, 1);
  const isOut = share > 0.03;
  const padLeft = cam.path([[x0, 22.6, 25.6], [x0, 22.6, far], [x0, 20, far], [x0, 20, 25.6]]);
  const padFront = (a: number, c: number) => cam.path([[a, 22.6, far], [c, 22.6, far], [c, 20, far], [a, 20, far]]);
  return (
    <>
      {isOut && <path d={cam.path([[x0 + 3, 0, 27], [x1 + 8, 0, 27], [x1 + 8, 0, far + 2], [x0 + 5, 0, far + 2]])} fill={INK} opacity={0.2 * soften(share, 0, 0.2)} />}
      {leg > 0 && [x0 + 3, x1 - 6].map((x) => {
        const l = cam.box([x, 9 - 9 * leg, far - 5], [x + 3, 9, far - 1.4]);
        return <Solid key={x} outer={3} inner={1} sides={[{ d: l.left, fill: WOOD_L }, { d: l.front, fill: WOOD }]} />;
      })}
      <Solid outer={2.4 + 1.6 * soften(share, 0, 0.12)} inner={1.4} sides={isOut ? [{ d: b.left, fill: WOOD_L }, { d: b.front, fill: WOOD }] : [{ d: b.front, fill: WOOD }]} />
      {isOut && (
        <>
          <path d={`${top.rect(0, 0, w, far - 25.6)} ${padLeft} ${padFront(x0, x1)}`} fill={INK} {...edge(3)} />
          <path d={padLeft} fill={PAPER_D} />
          <path d={padFront(x0, x1)} fill={PAPER_D} />
          {Array.from({ length: 4 }, (_, k) => <path key={k} d={top.rect((k * w) / 4, 0, ((k + 1) * w) / 4, far - 25.6)} fill={k % 2 ? BLUE : PAPER} />)}
          {[1, 3].map((k) => <path key={k} d={padFront(x0 + (k * w) / 4, x0 + ((k + 1) * w) / 4)} fill={BLUE_D} />)}
        </>
      )}
      <path d={front.line([[w / 2 - 5, 5.6], [w / 2 + 5, 5.6]])} {...line(3)} />
      <path d={front.line([[w / 2 - 4.6, 5.2], [w / 2 + 4.6, 5.2]])} {...line(1.2, PAPER)} />
      {[2.4, w - 2.4].map((u) => <path key={u} d={front.disc(u, 9, 0.8, 0.8, 10)} fill={INK} />)}
    </>
  );
};
const BoxOutside = () => {
  const on = cam.sheet([-OUT, 0, 0], [0, 0, 1], [0, -1, 0]);
  const shape = PANEL.map(([z, y]): Spot => [z, -y]);
  const inner: Spot[] = [[21.6, -5], [19.4, -51], [-19.4, -51], [-21.6, -5]];
  const frontEdge = cam.path([[-OUT, 0, 27], [-OUT, 56, 24], [-IN, 56, 24], [-IN, 0, 27]]);
  return (
    <>
      <path d={on.line(shape, false)} fill={INK} {...edge(5)} />
      <path d={frontEdge} fill={WOOD_D} {...edge(3)} />
      <path d={frontEdge} fill={WOOD_D} />
      <path d={on.line(shape, false)} fill={WOOD} {...edge(1.4)} />
      <path d={on.line([[25, -2], [22.4, -54], [-22.4, -54]])} {...line(0.9, WOOD_L)} />
      <path d={on.line(inner, false)} fill={CANE} />
      <Weave on={on} shape={inner} inset={0.9} />
      <path d={on.line(inner, false)} {...line(1.8)} />
      {/* handle for carrying: a wooden grip on two blocks */}
      <path d={on.round(-13, -38, 13, -32.4, 2.4)} fill={INK} opacity="0.2" />
      {[-9.6, 9.6].map((z) => <path key={z} d={on.round(z - 2.8, -41.4, z + 2.8, -33.4, 1)} fill={WOOD_D} {...edge(1.4)} />)}
      <path d={on.round(-13, -39.8, 13, -35, 2.4)} fill={WOOD_L} {...edge(1.6)} />
      <path d={on.line([[-10, -38.4], [10, -38.4]])} {...line(0.9, PAPER)} />
      <ArmRest side={-1} />
      {/* notched rail that holds the hood */}
      <path d={on.draw("M-20 -61 L-4 -61")} {...line(2.6)} />
      <path d={on.draw("M-20 -61 L-4 -61")} {...line(1, "#C3CBD8")} />
    </>
  );
};

/* ---------------------------------------------------------------- table and glass, on the right */
const GLASS_SHAPE: Profile = [[0, 3.6], [14, 5]];
const TableAndGlass = ({ t }: { t: number }) => {
  const w = rad(90 * soften(t, TABLE[0], TABLE[1]));
  const [hx, hy] = [IN - 3, 61];
  const p = (d: number, z: number, n = 0): Vec3 => [hx - sin(w) * d - cos(w) * n, hy + cos(w) * d - sin(w) * n, z];
  const size = t < GLASS ? 0 : 0.2 + 0.8 * soften(t, GLASS, GLASS + 14);
  const [gx, gz] = [hx - 9.4, 12];
  const g = cam.turned(GLASS_SHAPE, gx, gz, hy);
  const [ox, oy] = cam.at([gx, hy, gz]);
  const [sx, sy] = g.spot(14, -60, 0.4);
  const straw = `M${sx} ${sy + 8} L${sx + 4} ${sy - 7} l3 -1.4`;
  return (
    <>
      <Solid outer={2.8} inner={0.9} sides={[{ d: cam.path([p(0, 3), p(17, 3), p(17, 22), p(0, 22)]), fill: WOOD_L }, { d: cam.path([p(0, 22), p(17, 22), p(17, 22, 1.8), p(0, 22, 1.8)]), fill: WOOD_D }, { d: cam.path([p(17, 3), p(17, 22), p(17, 22, 1.8), p(17, 3, 1.8)]), fill: WOOD }]} />
      <path d={cam.path([p(4, 5), p(4, 20)], true)} {...line(0.8, WOOD)} />
      {size > 0.03 && (
        <>
          <path d={cam.sheet([gx + 1.6, hy + 0.1, gz], [1, 0, 0], [0, 0, 1]).disc(0, 0, 4, 3)} fill={INK} opacity={0.26 * size} />
          <g transform={size < 1 ? `translate(${ox} ${oy}) scale(${size}) translate(${-ox} ${-oy})` : undefined}>
            <path d={straw} {...line(3)} />
            <path d={straw} {...line(1.3, RED)} />
            <path d={g.outline} fill="#E9F4FD" {...edge(2.6)} />
            <path d={g.outline} fill="#E9F4FD" />
            <path d={g.skin(0, 180, 0.8, 10.4)} fill="#F6A93B" />
            <path d={g.skin(0, 48, 0.8, 10.4)} fill="#D9821C" />
            <path d={g.ring(10.4, 0.94)} fill="#FFCB73" />
            <path d={g.down(146, 1.8, 12, 0.84)} {...line(1, PAPER)} />
            <path d={g.ring(14)} {...line(0.9)} />
          </g>
        </>
      )}
    </>
  );
};

/* ---------------------------------------------------------------- the beach */
const [BL, BR, BB, BF] = [-70, 72, -46, 66];
const beach = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
/** Edge of the piece of beach: a rounded shape, a little uneven like a cake cut by hand. */
const RIM: Spot[] = Array.from({ length: 180 }, (_, i) => {
  const w = (i / 180) * PI * 2;
  const k = (Math.abs(cos(w)) ** 5 + Math.abs(sin(w)) ** 5) ** -0.2;
  const uneven = 1 + 0.012 * sin(w * 5 + 1) + 0.008 * sin(w * 9);
  return [(BL + BR) / 2 + ((BR - BL) / 2) * cos(w) * k * uneven, (BB + BF) / 2 + ((BF - BB) / 2) * sin(w) * k * uneven];
});
const rimAt = (y: number) => RIM.map(([x, z]): Vec3 => [x, y, z]);
/** The side of the slab: only the parts that look at us. */
const SLAB = (() => {
  const quads = RIM.map((a, i) => { const b = RIM[(i + 1) % RIM.length]; return [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], -11, b[1]], [a[0], -11, a[1]]] as Vec3[]; });
  return quads.filter((quad) => { const [p, q, r] = quad.map(cam.at); return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0; }).map((quad) => cam.path(quad)).join(" ");
})();
const RIPPLES = [[-60, 30, 22], [-48, 44, 30], [-8, 57, 26], [36, 50, 24], [50, 30, 14], [-62, 4, 9], [52, 4, 12]];
const Beach = () => (
    <>
      <path d={SLAB} fill={INK} {...edge(5)} />
      <path d={SLAB} fill={SAND_DD} stroke={SAND_DD} strokeWidth="0.4" />
      <path d={cam.path(rimAt(0))} fill={SAND} {...edge(1.6)} />
      {/* ripples the wind has drawn */}
      {RIPPLES.map(([x, z, w]) => <path key={`${x}-${z}`} d={beach.draw(`M${x} ${z} C${x + w * 0.25} ${z - 2} ${x + w * 0.35} ${z + 2} ${x + w * 0.55} ${z} C${x + w * 0.7} ${z - 1.8} ${x + w * 0.85} ${z + 1.4} ${x + w} ${z}`)} {...line(1.3, SAND_D)} />)}
      {Array.from({ length: 26 }, (_, i) => <path key={i} d={beach.disc(-62 + ((i * 47.3) % 124), 32 + ((i * 17.9) % 28), 0.6, 0.6, 7)} fill={i % 3 ? SAND_D : SAND_DD} />)}
    </>
);
/** Marram grass: long blades, each in two halves of green, that lean with the wind the more the longer they are. */
const Grass = ({ x, z, n, bend, t, seed }: { x: number; z: number; n: number; bend: number; t: number; seed: number }) => {
  const [bx, by] = cam.at([x, 0, z]);
  const blades = Array.from({ length: n }, (_, i) => {
    const k = ((i * 5) % n) / (n - 1) - 0.5; // from behind to the front they stand mixed
    const h = 27 + ((i * 7 + seed * 5) % 11) - Math.abs(k) * 12;
    const lean = k * 30 - bend * 0.62 * (0.8 + ((i * 3) % 5) * 0.12) + sin(t / 17 + i * 1.3 + seed) * 1.2;
    const [x0, tipX, tipY] = [bx + k * 11, bx + k * 11 + lean, by - h + Math.abs(lean) * 0.22];
    const spine = `Q${x0 + lean * 0.2} ${by - h * 0.58} ${tipX} ${tipY}`;
    return {
      whole: `M${x0 - 2.2} ${by} Q${x0 + lean * 0.2 - 2} ${by - h * 0.6} ${tipX} ${tipY} Q${x0 + lean * 0.2 + 2.2} ${by - h * 0.56} ${x0 + 2.2} ${by} Z`,
      shade: `M${x0} ${by} ${spine} Q${x0 + lean * 0.2 + 2.2} ${by - h * 0.56} ${x0 + 2.2} ${by} Z`,
      isLight: i % 2 === 0,
    };
  });
  return (
    <g>
      <path d={beach.disc(x + 3, z, 11, 6, 24)} fill={SAND_D} />
      {blades.map((b, i) => (
        <g key={i}>
          <path d={b.whole} fill={b.isLight ? "#8BC34A" : GREEN} {...edge(1.9)} />
          <path d={b.whole} fill={b.isLight ? "#8BC34A" : GREEN} />
          <path d={b.shade} fill={b.isLight ? "#6BA336" : GREEN_D} />
        </g>
      ))}
      <path d={beach.draw(`M${x - 9} ${z + 1} C${x - 6} ${z - 1.6} ${x + 6} ${z - 1.6} ${x + 9} ${z + 1} C${x + 5} ${z + 5} ${x - 5} ${z + 5} ${x - 9} ${z + 1} Z`)} fill={SAND} />
    </g>
  );
};
const BALL = 9.4;
const Ball = ({ t }: { t: number }) => {
  const way = ballWay(t);
  const [x, z] = [48 - way, 55];
  const [cx, cy] = cam.at([x, BALL - 0.6, z]);
  const r = BALL * cam.scaleAt([x, BALL, z]);
  const turn = -(way / BALL) * 57.3 - 24;
  // the ball is looked at a little from above its pole, so the sectors meet left of and above the middle
  const pole: Spot = [-r * 0.2, -r * 0.24];
  const rimSpot = (a: number): Spot => [cos(rad(a)) * r, sin(rad(a)) * r];
  const bow = (w: number): Spot => { const e = rimSpot(w + 16); return [pole[0] + (e[0] - pole[0]) * 0.56, pole[1] + (e[1] - pole[1]) * 0.56]; };
  return (
    <g>
      <path d={beach.disc(x + 4.5, z + 0.5, 10, 6.4)} fill={INK} opacity="0.2" />
      <g transform={`translate(${cx} ${cy})`}>
        <circle r={r} fill={PAPER} {...edge(4)} />
        {[RED, PAPER, YELLOW, PAPER, BLUE, PAPER].map((fill, i) => {
          const [a, b] = [turn + i * 60, turn + i * 60 + 60];
          return <path key={i} d={`M${pole} Q${bow(a)} ${rimSpot(a)} A${r} ${r} 0 0 1 ${rimSpot(b)} Q${bow(b)} ${pole} Z`} fill={fill} {...edge(1.1)} />;
        })}
        <path d={`M${r * 0.86} ${-r * 0.5} A${r} ${r} 0 0 1 ${-r * 0.5} ${r * 0.86} A${r * 1.24} ${r * 1.24} 0 0 0 ${r * 0.86} ${-r * 0.5} Z`} fill={INK} opacity="0.16" />
        <circle cx={pole[0]} cy={pole[1]} r="1.9" fill={PAPER} {...edge(1.1)} />
        <path d={`M${-r * 0.7} ${-r * 0.24} A${r * 0.74} ${r * 0.74} 0 0 1 ${-r * 0.3} ${-r * 0.68}`} {...line(1.5, PAPER)} />
      </g>
    </g>
  );
};
const PAIL: Profile = [[0, 5], [11, 7]];
const PAIL_RIM: Profile = [[11, 7.6], [13, 7.8]];
const Pail = () => {
  const [x, z] = [-57, 24];
  const [body, rim] = [cam.turned(PAIL, x, z), cam.turned(PAIL_RIM, x, z)];
  const [cx, cy] = cam.at([x, 13, z]);
  const spade = [`M${cx + 1} ${cy + 2} L${cx + 5.6} ${cy - 15}`, `M${cx + 2.4} ${cy - 16.4} L${cx + 9.4} ${cy - 14.4}`];
  return (
    <g>
      <path d={beach.disc(x + 5, z + 1, 9, 5.6)} fill={INK} opacity="0.2" />
      {/* spade standing in the sand of the pail */}
      {spade.map((d) => <path key={d} d={d} {...line(4.4)} />)}
      {spade.map((d) => <path key={d} d={d} {...line(2, YELLOW)} />)}
      <path d={`${body.outline} ${rim.outline}`} fill={INK} {...edge(3.6)} />
      <path d={body.outline} fill={RED} />
      <path d={body.skin(-4, 50)} fill={RED_D} />
      <path d={body.down(142, 1.6, 9.4, 0.92)} {...line(1.4, "#F58A8D")} />
      <path d={rim.outline} fill={RED} {...edge(1.2)} />
      <path d={rim.ring(13, 0.86)} fill={SAND} {...edge(1.1)} />
      <path d={`M${cx - 6.6} ${cy + 1} C${cx - 9} ${cy + 12} ${cx + 5} ${cy + 15} ${cx + 7} ${cy + 1}`} {...line(1.5)} />
    </g>
  );
};
const Shells = () => (
  <>
    {/* a mussel */}
    <path d={beach.draw("M-60 46 C-63 38 -51 35 -48 41 C-47 47 -54 52 -60 46 Z")} fill={PAPER} {...edge(1.5)} />
    <path d={beach.draw("M-58.6 45.4 L-53.4 39.4 M-58.6 45.4 L-50.4 41.6 M-58.6 45.4 L-51 45")} {...line(0.8, SAND_DD)} />
  </>
);

export const BeachchairObject: Draw = ({ t }) => {
  const hood = makeHood(hoodAngle(t));
  const unrolled = soften(t, AWNING[0], AWNING[1]);
  const swing = awningSwing(t) * unrolled;
  const bend = grassBend(t);
  const lit = [...[-HALF, HALF].flatMap((x) => ROOF.map(([z, y]) => hood.at(x, z, y))), ...panelAt(-OUT), ...panelAt(OUT)];
  return (
    <g opacity={ease(t, 0, 5)}>
      <Beach />
      <Grass x={-55} z={-14} n={7} bend={bend} t={t} seed={1} />
      <Grass x={62} z={-6} n={7} bend={bend} t={t} seed={4} />
      <path d={cam.silhouette(lit.map(([x, y, z]): Vec3 => [Math.min(BR - 4, x + y * 0.3), 0.1, Math.max(BB + 12, z + y * 0.06)]))} fill={INK} opacity="0.2" />
      <HoodInside hood={hood} />
      <BoxInside />
      <Bellows hood={hood} side={1} />
      <path d={cam.path([[-HALF, 30, -21], [HALF, 30, -21], [HALF, 57, -21], [-HALF, 57, -21]])} fill={BLUE_D} />
      <BackPads hood={hood} />
      <Seat />
      <TableAndGlass t={t} />
      <Bellows hood={hood} side={-1} />
      <HoodOutside hood={hood} />
      <Awning hood={hood} share={unrolled} swing={swing} />
      <BoxOutside />
      <FootRest side={1} share={soften(t, ...FEET[1])} />
      <FootRest side={-1} share={soften(t, ...FEET[0])} />
      <Pail />
      <Shells />
      <Ball t={t} />
    </g>
  );
};
