import React from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { Loft, type Pt, type Tones, Turned3, type V, type View, add, createView, range, ringOf, roundedRect, sub, softTone, unit, cross, mul } from "./officeSpace";
import { heightAt, leanAt, leverAt, partsAt, yawAt } from "./officechairMotion";

/**
 * A swivel chair that puts itself together: star base with five double castors, gas spring, seat, back, arm rests. Sources: briefs/officechair.md
 * (five arms 72 degrees apart, base wider than the seat, back held by a bar from under the seat). x to the right, y away from us, z up. Parts of
 * the upper chair are given as (a, b, c): to its right, to its back, up from the underside of the cushion.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const CLOTH: Tones = { fill: "#2F6FDB", shade: "#1E4A9C", light: "#5C93F0" };
const SEAM = "#17397B";
const SPECK = "#A9C6FA";
const BLACK: Tones = { fill: "#434B59", shade: "#272C36", light: "#69748A" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F4F7FB" };
const MAT: Tones = { fill: "#F2B96B", shade: "#C98A3C", light: "#F7CB8C" };

const REACH = 40; // from the middle of the base to a castor
const FLOOR = 3; // upper side of the round floor mat
const HUB = [FLOOR + 9, FLOOR + 17];
const SEAT_Z = 54;
type Place = (a: number, b: number, c: number) => V;

/* ---------------------------------------------------------------- base */
const Castor = ({ view, at, turn }: { view: View; at: V; turn: number }) => {
  const axis: V = [Math.cos(turn), Math.sin(turn), 0];
  const r = 4.6;
  const foot = add([at[0], at[1], FLOOR + r], axis, -3.6);
  const isTo = view.sees(add(foot, axis, 7.2), axis);
  const cap = isTo ? add(foot, axis, 7.3) : add(foot, axis, -0.1);
  return (
    <>
      <Turned3 view={view} foot={foot} axis={axis} n={40} shape={[[0, 3.7], [0.7, r], [2.7, r], [2.8, 3.4], [4.4, 3.4], [4.5, r], [6.5, r], [7.2, 3.7]]} tones={BLACK} outer={3.2} inner={0.9} />
      <path d={view.d(ringOf(cap, axis, 1.9, 32))} fill={STEEL.fill} {...line(0.8)} />
    </>
  );
};
const Arm = ({ view, turn }: { view: View; turn: number }) => {
  const out: V = [Math.cos(turn), Math.sin(turn), 0];
  const side: V = [-out[1], out[0], 0];
  const rings = [[4, 4.2, 9, HUB[1] - 1.5], [REACH + 2.6, 2.4, 9.3, HUB[1] - 6.6]].map(([r, w, low, high]) =>
    ([[-w, low], [w, low], [w * 0.62, high - FLOOR], [-w * 0.62, high - FLOOR]] as Pt[]).map(([s, z]) => add(add([0, 0, FLOOR + z], out, r), side, s)));
  return <Loft view={view} rings={rings} tones={BLACK} outer={3.8} inner={1} crease={28} />;
};
const START = -Math.PI / 2 + 0.24;
const Base = ({ view }: { view: View }) => {
  const arms = range(5).map((i) => { const turn = START + (i * 2 * Math.PI) / 5; return { i, turn, at: [Math.cos(turn) * REACH, Math.sin(turn) * REACH, 0] as V }; }).sort((a, b) => view.depth(b.at) - view.depth(a.at));
  const one = ({ i, turn, at }: (typeof arms)[number]) => (
    <React.Fragment key={i}>
      <Castor view={view} at={at} turn={turn + [0.5, 1.9, 1.1, 2.3, 0.2][i]} />
      <Arm view={view} turn={turn} />
    </React.Fragment>
  );
  const isFar = (q: (typeof arms)[number]) => q.at[1] > 0;
  return (
    <>
      {arms.filter(isFar).map(one)}
      <Turned3 view={view} foot={[0, 0, HUB[0] - 2]} shape={[[0, 6.4], [7.4, 6.4], [10.4, 4.8]]} tones={BLACK} outer={3.8} inner={1} />
      {arms.filter((q) => !isFar(q)).map(one)}
    </>
  );
};

/* ---------------------------------------------------------------- upper chair */
const [W, D] = [54, 49]; // cushion
const TALL = 62; // back
/** Points between the ends of long edges, or a bend is lost; every ring of a body gets as many as its `model`. */
const fine = (points: Pt[], model: Pt[]) => points.flatMap((p, i) => { const j = (i + 1) % points.length; const q = points[j]; const n = Math.max(1, Math.round(Math.hypot(model[j][0] - model[i][0], model[j][1] - model[i][1]) / 2.6)); return range(n).map((k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
const cushionEdge = (inset: number): Pt[] => roundedRect(W - inset * 2, D - inset * 2, 15 - inset * 0.6, 9).map(([x, y]) => [x - W / 2 + inset, y - D / 2 + inset]);
const flat = (inset: number) => fine(cushionEdge(inset), cushionEdge(0));
/** The cushion falls off to the front like a waterfall and is a little hollow. */
const sag = (a: number, b: number) => -3.4 * Math.max(0, (-b - 9) / 15) ** 2 - 0.8 * (1 - Math.min(1, (a / 24) ** 2 + (b / 22) ** 2));
const Seat = ({ view, on }: { view: View; on: Place }) => {
  const ring = (inset: number, c: number, k = 1) => flat(inset).map(([a, b]) => on(a, b, c + sag(a, b) * k));
  const top = (a: number, b: number) => on(a, b, 11.1 + sag(a, b));
  return (
    <>
      <Loft view={view} rings={[ring(5, -2.4, 0.8), ring(2, 0.6, 0.9)]} tones={BLACK} outer={4.4} inner={1.2} />
      <Loft view={view} rings={[ring(1.8, 0.6), ring(0.3, 2.6), ring(0, 5), ring(0.7, 8), ring(2.6, 10), ring(5.4, 11)]} tones={CLOTH} outer={4.4} inner={0} crease={80} />
      <path d={view.d(ring(8.4, 11.1))} fill="none" {...line(1.3, SEAM)} />
      <path d={range(9).flatMap((i) => range(7).map((k) => [-15.4 + i * 3.85 + (k % 2) * 1.6 - 0.8, -11 + k * 3.7])).filter(([a, b]) => (a / 17.4) ** 4 + (b / 13.4) ** 4 < 0.8).map(([a, b]) => view.d([top(a, b), top(a + 0.4, b)], true)).join(" ")} fill="none" {...line(0.8, SPECK)} />
    </>
  );
};
const Back = ({ view, on }: { view: View; on: Place }) => {
  /** Skin of the back: `b` = depth from its front; wings come forward, the small of the back is supported. */
  const skin = (a: number, z: number, b: number): V => on(a, 21.5 + b - 0.0042 * a * a + 2.6 * Math.cos((z / TALL) * Math.PI * 1.7 + 0.5) + z * 0.1, 11 + z);
  const outline = (inset: number) => roundedRect(50 - 2 * inset, TALL - 2 * inset, 15 - inset * 0.6, 10).map(([x, y]): Pt => { const z = TALL - inset - y; return [(x - 25 + inset) * (0.86 + 0.14 * Math.sin((z / TALL) * Math.PI * 0.9 + 0.3)), z]; });
  const ring = (inset: number, b: number) => fine(outline(inset), outline(0)).map(([a, z]) => skin(a, z, b));
  /** Direction the skin looks to at a place: `s` = 1 for the front, -1 for the shell behind. */
  const normalAt = (a: number, z: number, s: number) => mul(unit(cross(sub(skin(a + 1, z, 0), skin(a - 1, z, 0)), sub(skin(a, z + 1, 0), skin(a, z - 1, 0)))), s);
  /** Lines on the skin, only where it looks at us. */
  const lineOn = (points: Pt[], b: number, s: number, isClosed = false) => {
    const list = isClosed ? [...points, points[0]] : points;
    const isSeen = list.map(([a, z]) => view.sees(skin(a, z, b), normalAt(a, z, s)));
    return list.slice(1).map((q, i) => (isSeen[i] && isSeen[i + 1] ? view.d([skin(...list[i], b), skin(...q, b)], true) : "")).join(" ");
  };
  /** The curved face as rings of small patches; a patch that looks away is left out. */
  const faceOf = (first: number, b: number, s: number) => {
    const steps = 6;
    const nets = range(steps + 1).map((k) => fine(outline(first + (k * (22 - first)) / steps), outline(0)));
    const patches = range(steps).flatMap((k) => nets[k].map((p, i) => { const j = (i + 1) % nets[k].length; return [p, nets[k][j], nets[k + 1][j], nets[k + 1][i]]; }));
    return [...patches, nets[steps]].filter((q) => { const [a, z] = [0, 1].map((n) => q.reduce((sum, p) => sum + p[n], 0) / q.length); return view.sees(skin(a, z, b), normalAt(a, z, s)); }).map((q) => view.d(q.map(([a, z]) => skin(a, z, b)))).join(" ");
  };
  const middle = skin(0, 30, 0);
  const isFront = view.sees(middle, normalAt(0, 30, 1));
  /** Rim and face share one outline: first the dark under both, then the face, then the rim, whose near side may cover the face. */
  const bodyOf = (rings: V[][], face: string, fill: string, tones: Tones) => (
    <>
      <path d={face} fill={INK} {...line(4.4)} />
      <Loft view={view} rings={rings} tones={tones} outer={4.4} inner={0} crease={80} isOpen />
      <path d={face} fill={fill} {...line(0.8, fill)} />
      <Loft view={view} rings={rings} tones={tones} outer={0} inner={0} crease={80} isOpen />
    </>
  );
  const shell = bodyOf([ring(1.2, 5), ring(2, 7.6), ring(5, 9)], faceOf(5, 9, -1), softTone(normalAt(0, 30, -1), { ...BLACK, light: BLACK.fill }), BLACK);
  const cushion = bodyOf([ring(3.4, 0), ring(1.2, 1), ring(0, 2.8), ring(0.6, 5)], faceOf(3.4, 0, 1), softTone(normalAt(0, 30, 1), { ...CLOTH, light: CLOTH.fill }), CLOTH);
  const dots = range(7).flatMap((i) => range(6).map((k): Pt => [-11.8 + i * 3.8 + (k % 2) * 1.6 - 0.8, 31.6 + k * 3.7]));
  const slit = roundedRect(16, 4.6, 2.2).map(([x, y]): Pt => [x - 8, TALL - 9 - y]);
  return (
    <>
      {isFront ? shell : cushion}
      {isFront ? cushion : shell}
      {isFront ? (
        <>
          <path d={[lineOn(fine(outline(7), outline(0)), -0.1, 1, true), ...[17, 27].map((z) => lineOn(range(13).map((i): Pt => [-16.4 + i * 2.73, z]), -0.1, 1))].join(" ")} fill="none" {...line(1.3, SEAM)} />
          <path d={dots.map(([a, z]) => lineOn([[a, z], [a + 0.4, z]], -0.1, 1)).join(" ")} fill="none" {...line(0.8, SPECK)} />
        </>
      ) : (
        <>
          <path d={lineOn(fine(outline(6), outline(0)), 9, -1, true)} fill="none" {...line(1.1)} />
          {slit.every(([a, z]) => view.sees(skin(a, z, 9.1), normalAt(a, z, -1))) && <path d={view.d(slit.map(([a, z]) => skin(a, z, 9.1)))} fill="#14171D" {...line(1.4)} />}
          <path d={range(4).map((k) => lineOn(range(9).map((i): Pt => [-12 + i * 3, 36 + k * 3.4]), 9.1, -1)).join(" ")} fill="none" {...line(1, BLACK.shade)} />
        </>
      )}
    </>
  );
};
/** A straight bar between two cross sections. */
const Bar = ({ view, path }: { view: View; path: V[][] }) => <Loft view={view} rings={path} tones={BLACK} outer={3.6} inner={1} crease={50} />;
/** What holds the arm rests: a bar under the seat that comes out at the side. */
const UnderArm = ({ view, on, s }: { view: View; on: Place; s: number }) => <Bar view={view} path={[9, 34.4].map((a) => ([[-3.6, -5.6], [3.6, -5.6], [3.6, -2.8], [-3.6, -2.8]] as Pt[]).map(([b, c]) => on(s * a, 3 + b, c)))} />;
const ArmRest = ({ view, on, s }: { view: View; on: Place; s: number }) => {
  const post = [-2.8, 25].map((c) => ([[-1.5, -3.4], [1.5, -3.4], [1.5, 3.4], [-1.5, 3.4]] as Pt[]).map(([a, b]) => on(s * 32 + a, 3 + b, c)));
  const pad = (inset: number, c: number) => roundedRect(9 - 2 * inset, 29 - 2 * inset, 4 - inset * 0.5, 5).map(([x, y]) => on(s * 32 + x - 4.5 + inset, y - 12.5 + inset, c));
  return (
    <>
      <Bar view={view} path={post} />
      <path d={view.d([on(s * 33.5, 1.4, 15), on(s * 33.5, 4.6, 15)], true)} fill="none" {...line(1.4, view.sees(on(s * 33.5, 3, 15), sub(on(s * 2, 0, 0), on(s, 0, 0))) ? STEEL.fill : "none")} />
      <Loft view={view} rings={[pad(0.6, 24.6), pad(0, 25.8), pad(0.4, 28), pad(1.8, 29)]} tones={BLACK} outer={3.8} inner={0} crease={80} />
      <path d={view.d(pad(1.8, 29))} fill="none" {...line(0.9)} />
    </>
  );
};

export const OfficechairObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 0, pitch: 19, far: 850, look: [0, 0, 62], at: [100, 104], zoom: 1.09 });
  const ground = 190 - Math.max(...ringOf([0, 0, 0], [0, 0, 1], 60, 60).map((q) => view.p(q)[1]));
  const part = partsAt(t);
  const yaw = (yawAt(t) * Math.PI) / 180;
  const seat = SEAT_Z + heightAt(t);
  /** Place in the upper chair for a part that still hovers `up` over its place. */
  const chair = (up: number, behind = 0, aside = 0): Place => (a, b, c) => { const [x, y] = [a + aside, b + behind]; return [x * Math.cos(yaw) - y * Math.sin(yaw), x * Math.sin(yaw) + y * Math.cos(yaw), seat + up + c]; };
  const on = chair(part.seat * 13);
  const lean = (leanAt(t) * Math.PI) / 180;
  const backPlace: Place = (a, b, c) => chair(part.back * 15, part.back * 9)(a, b * Math.cos(lean) + c * Math.sin(lean), c * Math.cos(lean) - (b - 20) * Math.sin(lean) * 0.4);
  const lift = leverAt(t);
  const spring = part.spring * 8;
  const barAt = (corners: Pt[]) => [corners.slice(0, 2), corners.slice(2)].map(([p, q]) => [[-5.4, ...p], [5.4, ...p], [5.4, ...q], [-5.4, ...q]].map(([a, b, c]) => backPlace(a, b, c)));
  const upright = barAt([[30.4, -6], [33.2, -6], [34.6, 34], [31, 34]]);
  const underBar = barAt([[4, -6], [4, -3.2], [31.8, -6], [31.8, -3.2]]);
  const armPlace = (s: number) => chair(part.seat * 13, 0, s * part.arms * 15);
  const parts: { at: V; draw: React.ReactNode }[] = [
    { at: on(0, -4, 0), draw: <Seat view={view} on={on} /> },
    { at: backPlace(0, 25, 10), draw: <Back view={view} on={backPlace} /> },
    { at: backPlace(0, 33, 10), draw: <Bar view={view} path={upright} /> },
    ...[-1, 1].map((s) => ({ at: armPlace(s)(s * 30, 3, 0), draw: <ArmRest view={view} on={armPlace(s)} s={s} /> })),
  ].map((q) => ({ ...q, at: [q.at[0], q.at[1], 0] as V })).sort((a, b) => view.depth(b.at) - view.depth(a.at));
  const handle = (a: number, b: number, c: number) => on(a, b - 13, -5 + c + lift * (a - 8) * 0.16);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* round floor mat with a stitched edge, the shadow of the chair on it */}
      <Turned3 view={view} foot={[0, 0, 0]} shape={[[0, 60], [FLOOR, 60]]} n={96} tones={MAT} outer={4.4} inner={1.5} />
      <path d={view.d(ringOf([0, 0, FLOOR], [0, 0, 1], 55.6, 96))} fill="none" {...line(1, "#FFE3B8")} strokeDasharray="3 2.6" />
      <path d={view.d(ringOf([5, 1.5, FLOOR], [0, 0, 1], [45, 42], 72))} fill={INK} opacity={0.17} />

      <Base view={view} />
      {/* gas spring: black tube in the hub, chrome piston up to the seat */}
      <Turned3 view={view} foot={[0, 0, HUB[1] - 1 + spring]} shape={[[0, 3.7], [18, 3.7]]} tones={BLACK} outer={3.4} inner={0.9} />
      <Turned3 view={view} foot={[0, 0, HUB[1] + 17.1 + spring]} shape={[[0, 2], [Math.max(3, seat - 6 - HUB[1] - 17.1 + part.seat * 2), 2]]} tones={STEEL} outer={3} inner={0.6} />
      {/* mechanism under the seat with its lever */}
      <Loft view={view} rings={[[-3.4, -9.6], [0, -8.4], [0, -2]].map(([grow, c]) => roundedRect(18 + grow, 24 + grow, 3).map(([x, y]) => on(x - 9 - grow / 2, y - 12 - grow / 2, c)))} tones={BLACK} outer={3.6} inner={1} crease={50} />
      <Loft view={view} rings={[8, 31].map((a) => [handle(a, -1.8, 0.9), handle(a, 1.8, 0.9), handle(a, 1.8, -0.9), handle(a, -1.8, -0.9)])} tones={STEEL} outer={2.8} inner={0.7} />
      {[-1, 1].map((s) => <UnderArm key={s} view={view} on={armPlace(s)} s={s} />)}
      <Bar view={view} path={underBar} />
      {parts.map((q, i) => <React.Fragment key={i}>{q.draw}</React.Fragment>)}
    </g>
  );
};
