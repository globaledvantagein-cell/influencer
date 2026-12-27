import type React from "react";
import { useId } from "react";
import { Words, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { type Spot, add, look, roundedPoints } from "./homeSpace";
import { ENTER, FREE, HANGERS, hangerAngle, keyTurn, keyWay, ringTilt, ringTwist } from "./keybundleMotion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, INK, PAPER, RED, RED_D, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/**
 * Bundle of keys and a German profile cylinder, cut open along its axis like the models in a locksmith's window. The core is cut in half too, so
 * one sees the pins in it, and the cut turns away with the core. The ring goes through every hole: one half of it lies before a key, the
 * other half behind. x runs along the lock, its axis is y = 0, z = 0; the movement is in keybundleMotion.ts.
 */
const BRASS = "#E9BE62";
const BRASS_L = "#F8DE9E";
const BRASS_D = "#C08F35";
const BRASS_DD = "#8A6220";
const NICKEL = "#DAD8D0";
const NICKEL_L = "#F6F4EE";
const NICKEL_D = "#A5A297";
const STEEL = "#AEB8C6";
const STEEL_L = "#DCE3EB";
const STEEL_D = "#6C7789";
const HOLLOW = "#39424F";
const WOOD = "#D9A467";
const WOOD_D = "#B47C3F";
const WOOD_L = "#EDC592";

const cam = look({ yaw: -25, pitch: 9, distance: 720, zoom: 0.97, target: [0, -34, 0], place: [106, 109] });
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;

const flat = (put: Put, spots: Spot[], w: number) => cam.path(spots.map(([u, v]) => put(u, v, w)));
const Plate = plateFor(cam);

/* ---------------------------------------------------------------- the house key: u along the axis, v = away from its straight back */
const PINS = 5;
const pinAt = (i: number) => 9 + i * 9.4;
const DEPTHS = [2.6, 6.4, 3.6, 7, 4.6];
const [BACK_EDGE, CUT_EDGE] = [-8, 8];
const POINT = 57;
const CORE = 13; // radius of the core
/** The notched edge at one place of the blade: a flat ground under each pin, slopes to both sides, a slanted point. */
const notchAt = (u: number) => {
  const deep = Math.max(0, ...DEPTHS.map((d, i) => d - Math.max(0, Math.abs(u - pinAt(i)) - 1.4) * 1.25));
  return CUT_EDGE - Math.max(deep, (u - 49.6) * 1.35);
};
const BLADE: Spot[] = Array.from({ length: 119 }, (_, i): Spot => { const u = -2 + (i * (POINT + 2)) / 118; return [u, notchAt(u)]; });
const [HOLE_U, BOW_FROM, BOW_TILL] = [-41, -8, -50];
/** The bow: a circle flattened at both sides, melting into the neck. */
const BOW: Spot[] = Array.from({ length: 121 }, (_, i): Spot => {
  const w = rad(24 + (i / 120) * 312);
  const k = (Math.abs(cos(w)) ** 2.7 + Math.abs(sin(w)) ** 2.7) ** (-1 / 2.7);
  return [(BOW_FROM + BOW_TILL) / 2 + ((BOW_FROM - BOW_TILL) / 2) * cos(w) * k, 19.5 * sin(w) * k];
});
const HOUSE_KEY: Spot[] = [...BLADE, [POINT, -3.6], [POINT - 4, BACK_EDGE], [-2, BACK_EDGE], [-2, -9.4], [-7, -9.4], ...[...BOW].reverse(), [-7, 9.4], [-2, 9.4]];
const KEY_HOLE = discSpots(HOLE_U, 0, 4.6);

type Turned = { up: Vec3; out: Vec3 };
/** The core turned by an angle: `up` is where its top has gone, `out` is where the cut face looks. */
const turnBy = (angle: number): Turned => ({ up: [0, cos(rad(angle)), -sin(rad(angle))], out: [0, sin(rad(angle)), cos(rad(angle))] });
const HouseKey = ({ way, turned }: { way: number; turned: Turned }) => {
  const put: Put = (u, v, w) => add(add([way + u, 0, 0], turned.up, -v), turned.out, w);
  const isFront = cam.seen(turned.out)[2] > cam.seen([0, 0, 0])[2];
  const near = isFront ? 2 : -2;
  const on = cam.sheet(put(0, 0, near), [1, 0, 0], turned.up.map((k) => -k) as Vec3);
  const tone = 0.5 + 0.5 * Math.abs(turned.out[2]);
  const k = soften(Math.abs(cam.seen(turned.out)[2] - cam.seen([0, 0, 0])[2]), 0.36, 0.8);
  const grip = (size: number, from = 1, till = 120) => on.line(BOW.slice(from, till).map(([u, v]): Spot => [-29 + (u + 29) * size, v * size]));
  return (
    <>
      <Plate put={put} outline={HOUSE_KEY} hole={KEY_HOLE} thick={[-2, 2]} fill={tint(NICKEL_D, NICKEL, tone)} side={NICKEL_D} outer={4.6} inner={1.3} />
      {/* two milled grooves, the coloured ring on the bow, the worn rim of the hole, dots stamped where a number would be;
          all of them get thinner while the face turns away */}
      <path d={on.line([[-1, -3.4], [54, -3.4]])} {...line(2 * k, NICKEL_D)} />
      <path d={on.line([[-1, -2.5], [53, -2.5]])} {...line(0.7 * k, NICKEL_L)} />
      <path d={on.line([[-1, 0.6], [55, 0.6]])} {...line(0.9 * k, NICKEL_D)} />
      <path d={grip(0.86)} {...line(2 + 2.4 * k)} />
      <path d={grip(0.86)} {...line(0.8 + 1.6 * k, RED)} />
      {k > 0.05 && (
        <>
          <path d={grip(0.88, isFront ? 68 : 18, isFront ? 101 : 50)} {...line(0.8 * k, "#F58A8D")} />
          <path d={on.disc(HOLE_U, 0, 5.4)} {...line(0.8 * k, NICKEL_D)} />
          {[-8, -4, 0, 4, 8].map((v) => <path key={v} d={on.disc(-23, v, 0.8, 0.8, 12)} fill={NICKEL_D} />)}
          <path d={on.line([[-29, -8], [-29, 8]])} {...line(1.2 * k, NICKEL_L)} />
          <path d={on.line([[-15.4, -5.4], [-3.4, -5.4]])} {...line(1.2 * k, NICKEL_L)} />
        </>
      )}
    </>
  );
};

/* ---------------------------------------------------------------- ring and what hangs on it */
const RING = 15;
type Ring = { at: (angle: number) => Vec3; along: Vec3 };
/** Angle 0 = lowest point, 90 = nearest to us, 180 = in the hole of the house key. `flat` = 1 while the key lies level: then the ring lies on it. */
const makeRing = (way: number, tilt: number, twist: number, flat: number): Ring => {
  const down: Vec3 = [sin(rad(tilt)), -cos(rad(tilt)), 0];
  const along: Vec3 = [sin(rad(twist)), 0, cos(rad(twist))];
  const centre = add([way + HOLE_U, -1.4 + 3.2 * flat, 0], down, RING);
  return { at: (angle) => add(add(centre, down, RING * cos(rad(angle))), along, RING * sin(rad(angle))), along };
};
/** The angle at which the wire, followed from inside a hole, has come out before the near face of the thing. */
const leavesAt = (ring: Ring, inHole: number, step: 1 | -1, on: Vec3, out: Vec3, thick: number) => {
  const inside = (angle: number) => { const p = ring.at(angle); return (p[0] - on[0]) * out[0] + (p[1] - on[1]) * out[1] + (p[2] - on[2]) * out[2] < thick; };
  let angle = inHole;
  while (Math.abs(angle - inHole) < 26 && inside(angle)) angle += step;
  return angle;
};
/** A piece of the wire that is still in a hole: one sees it only through the hole. */
const WireInHole: React.FC<{ hole: string; ring: Ring; from: number; till: number }> = ({ hole, ring, from, till }) => {
  const id = useId();
  return (
    <>
      <clipPath id={id}><path d={hole} /></clipPath>
      <g clipPath={`url(#${id})`}><Wire ring={ring} from={from} till={till} /></g>
    </>
  );
};
const Wire = ({ ring, from, till }: { ring: Ring; from: number; till: number }) => {
  const n = Math.max(2, Math.ceil(Math.abs(till - from) / 9));
  const d = cam.path(Array.from({ length: n + 1 }, (_, i) => ring.at(from + ((till - from) * i) / n)), true);
  return (
    <>
      <path d={d} {...line(5.2)} strokeLinecap="butt" />
      <path d={d} {...line(3, STEEL_L)} strokeLinecap="butt" />
      <path d={d} {...line(0.8, STEEL_D)} strokeLinecap="butt" />
    </>
  );
};
const Hanger = { room: 0, flat: 1, letter: 2, tag: 3 };
const PLACES = [-30, -11, 9, 30]; // where on the ring, from behind to the front

const arcSpots = (u: number, v: number, ru: number, rv: number, from: number, till: number, n = 22): Spot[] => Array.from({ length: n + 1 }, (_, i) => { const w = rad(from + ((till - from) * i) / n); return [u + cos(w) * ru, v + sin(w) * rv]; });
/** An old room key: oval bow, round shank with a collar, a bit with two cuts. */
const ROOM: Spot[] = [...arcSpots(0, 8.4, 11.6, 12, 104, 436), [2.9, 23], [4.4, 23.6], [4.4, 26.6], [2.9, 27.2], [2.9, 67], [13, 67], [13, 71], [9.4, 71], [9.4, 73.4], [13, 73.4], [13, 80], [2.9, 80], [2.9, 84.6], [0, 86], [-2.9, 84.6], [-2.9, 27.2], [-4.4, 26.6], [-4.4, 23.6], [-2.9, 23]];
const blade = (half: number, from: number, till: number, cuts: number[], pitch: number): Spot[] => {
  const right = Array.from({ length: 61 }, (_, i): Spot => { const v = from + ((till - from) * i) / 60; const deep = Math.min(2 * half - 3.4, Math.max(0, ...cuts.map((d, k) => d - Math.max(0, Math.abs(v - from - pitch * (k + 0.9)) - 0.9) * 1.2), (v - till + 5) * 1.1)); return [half - deep, v]; });
  return [...right, [-half + 3, till], [-half, till - 3.4], [-half, from]];
};
const FLAT_BLADE = blade(6, 21, 80, [2.4, 5, 3, 5.4, 2.8], 9);
const LETTER: Spot[] = [...arcSpots(0, 6, 10.6, 10.6, 118, 422), ...blade(3.8, 16.4, 48, [1.8, 3, 1.4], 7.4)];
const HangerDrawing = ({ kind, put, on }: { kind: number; put: Put; on: ReturnType<typeof cam.sheet> }) => {
  if (kind === Hanger.room) {
    return (
      <>
        <Plate put={put} outline={ROOM} hole={HOLES[0]} thick={[-1.5, 1.5]} fill={BRASS_D} side={BRASS_DD} />
        <path d={on.line(arcSpots(0, 8.4, 9.3, 9.8, 170, 285))} {...line(1.3, BRASS_L)} />
        <path d={on.line([[-1.4, 29], [-1.4, 82]])} {...line(1.4, BRASS_L)} />
        <path d={on.line([[1.6, 29], [1.6, 83]])} {...line(1.4, BRASS_DD)} />
        <path d={on.line([[-3, 25.1], [3, 25.1]])} {...line(0.9, BRASS_DD)} />
        <path d={on.line([[5.6, 69], [5.6, 78]])} {...line(1, BRASS_DD)} />
      </>
    );
  }
  if (kind === Hanger.flat) {
    return (
      <>
        <Plate put={put} outline={FLAT_BLADE} thick={[-1.3, 1.3]} fill={NICKEL} side={NICKEL_D} />
        <path d={on.line([[-2.6, 24], [-2.6, 76]])} {...line(1.7, NICKEL_D)} />
        <path d={on.line([[-1.8, 24], [-1.8, 75]])} {...line(0.6, NICKEL_L)} />
        <path d={on.line([[-4.7, 26], [-4.7, 74]])} {...line(0.9, NICKEL_L)} />
        <Plate put={put} outline={roundedPoints(-13, -7, 13, 23, [9, 9, 5, 5])} hole={HOLES[1]} thick={[-2.4, 2.4]} fill={BLUE} side={BLUE_D} />
        <path d={on.round(-10.4, -4.4, 10.4, 20.4, [7, 7, 3.4, 3.4])} {...line(0.9, BLUE_L)} />
        {[9, 12, 15].map((v) => <path key={v} d={on.line([[-5.4, v], [5.4, v]])} {...line(1.2, BLUE_D)} />)}
        <path d={on.disc(0, 0, 5)} {...line(0.9, BLUE_D)} />
      </>
    );
  }
  if (kind === Hanger.letter) {
    return (
      <>
        <Plate put={put} outline={LETTER} hole={HOLES[2]} thick={[-1, 1]} fill={NICKEL} side={NICKEL_D} outer={3.4} />
        <path d={on.line(arcSpots(0, 6, 8.2, 8.2, 150, 235))} {...line(1.2, NICKEL_L)} />
        <path d={on.disc(0, 9.6, 3.6)} {...line(0.9, NICKEL_D)} />
        <path d={on.line([[-1, 19], [-1, 45]])} {...line(1.1, NICKEL_D)} />
      </>
    );
  }
  return (
    <>
      <Plate put={put} outline={roundedPoints(-12, -7, 12, 36, [7, 7, 3.4, 3.4])} hole={HOLES[3]} thick={[-1.8, 1.8]} fill={RED} side={RED_D} />
      <path d={on.line([[-9.8, -1], [-8.6, -3]])} {...line(1, "#F58A8D")} />
      <path d={on.disc(0, 0, 5)} {...line(0.9, RED_D)} />
      <path d={on.round(-9.4, 8, 9.4, 32.6, 1.4)} fill={PAPER} {...edge(1.4)} />
      <path d={on.draw("M-4.6 14.6 V20.4 H4.6 V14.6")} fill="#CFE0FA" stroke={BLUE} strokeWidth="1.1" strokeLinejoin="round" />
      <path d={on.draw("M-6.6 15.4 L0 10 L6.6 15.4")} {...line(1.4, BLUE)} />
      <path d={on.rect(-1.2, 16.6, 1.6, 20.4)} fill={BLUE} />
      <g transform={on.lay(0, 27)}><Words size={5} spacing={0}>ZUHAUSE</Words></g>
      <path d={on.line([[-6, 30], [6, 30]])} {...line(0.9, STEEL)} />
      <path d={on.line([[3.4, 9.4], [8, 14]])} {...line(0.9, STEEL_L)} />
    </>
  );
};
const HOLES = [discSpots(0, 7.6, 7, 7.6), discSpots(0, 0, 4), discSpots(0, 0, 3.8), discSpots(0, 0, 4)];
const NEAR = [1.5, 2.4, 1, 1.8]; // half the thickness of each thing
/** From behind to the front: the wire into a hole, the thing, the wire out of its hole again, and so on up to the house key. */
const Bundle = ({ t, ring, way, turned }: { t: number; ring: Ring; way: number; turned: Turned }) => {
  const twist = ringTwist(t);
  const isFront = cam.seen(turned.out)[2] > cam.seen([0, 0, 0])[2];
  const keyOut = turned.out.map((value) => (isFront ? value : -value)) as Vec3;
  const keyHole: Vec3 = [way + HOLE_U, 0, 0];
  const top = leavesAt(ring, 180, -1, keyHole, keyOut, 2);
  const edgeOfHole = cam.path(KEY_HOLE.map(([u, v]) => add(add([way + u, 0, 0], turned.up, -v), keyOut, 2)));
  return (
    <>
      {HANGERS.map((_, i) => {
        const angle = hangerAngle(t, i);
        const turn = twist * (0.4 - i * 0.03) + [7, -5, 6, 4][i];
        const [c, s] = [cos(rad(turn)), sin(rad(turn))];
        const turnRound = ([x, y, z]: Vec3): Vec3 => [x * c + z * s, y, -x * s + z * c];
        const [across, down, out] = ([[cos(rad(angle)), sin(rad(angle)), 0], [sin(rad(angle)), -cos(rad(angle)), 0], [0, 0, 1]] as Vec3[]).map(turnRound);
        const foot = ring.at(PLACES[i]);
        const put: Put = (u, v, w) => add(add(add(foot, across, u), down, v - 1.6), out, w);
        const free = leavesAt(ring, PLACES[i], 1, foot, out, NEAR[i]);
        return (
          <g key={i}>
            <HangerDrawing kind={i} put={put} on={cam.sheet(put(0, 0, NEAR[i]), across, down)} />
            <WireInHole hole={flat(put, HOLES[i], NEAR[i])} ring={ring} from={PLACES[i] - 24} till={free + 1} />
            <Wire ring={ring} from={free} till={PLACES[i + 1] ?? top} />
          </g>
        );
      })}
      <WireInHole hole={edgeOfHole} ring={ring} from={top - 1} till={206} />
    </>
  );
};

/* ---------------------------------------------------------------- the lock, cut open at z = 0 */
const LENGTH = 61;
const [ROUND, NARROW, FOOT] = [17.5, 10, -50];
/** Half of the profile seen from the end: u = z, v = -y. */
const HALF_PROFILE: Spot[] = [...arcSpots(0, 0, ROUND, ROUND, 270, 145, 16), [-NARROW, 15], ...arcSpots(0, -FOOT - NARROW, NARROW, NARROW, 180, 90, 8), [0, -ROUND]];
const alongLock = (x0: number): Put => (u, v, w) => [x0 + w, -v, u];
const cut = cam.sheet([0, 0, 0], [1, 0, 0], [0, -1, 0]);
const [CHAMBER, SPRING_FOOT, DRIVER] = [2.9, 44, 9]; // half width of a pin hole, its ground, length of the lower pins

/** How far up the tip of a pin stands (v on the cut): on the notch above it, or at its stop when there is no key. */
const pinTip = (i: number, way: number) => {
  const u = pinAt(i) - way;
  const here = Math.max(...[-1.2, 0, 1.2].map((d) => (u + d > POINT ? -0.6 : notchAt(u + d))));
  return Math.max(-0.6, here);
};
const pinLong = (i: number) => CORE - (CUT_EDGE - DEPTHS[i]);
const Hatch = ({ x0, x1, v0, v1 }: { x0: number; x1: number; v0: number; v1: number }) => {
  const lines: string[] = [];
  const high = v1 - v0;
  for (let x = x0 - high + 3; x < x1 - 1; x += 5) { const [a, b] = [Math.max(x, x0 + 0.8), Math.min(x + high, x1 - 0.8)]; if (b - a > 1.4) lines.push(cut.line([[a, v1 - (a - x) - (a === x ? 0.8 : 0)], [b, v1 - (b - x) + (b === x + high ? 0.8 : 0)]])); }
  return <path d={lines.join(" ")} {...line(0.7, BRASS_D)} strokeLinecap="butt" />;
};
const Body = ({ way }: { way: number }) => (
  <>
    <Plate put={alongLock(0)} outline={HALF_PROFILE} thick={[0, LENGTH]} fill={BRASS_L} side={BRASS} outer={5} inner={1.4} />
    <path d={cut.rect(0, -ROUND, LENGTH, -FOOT)} fill={BRASS_L} {...edge(1.6)} />
    {/* the bore, hollow and round */}
    <path d={cut.rect(0, -CORE, LENGTH, CORE)} fill={BRASS_DD} {...edge(1.4)} />
    <path d={cut.rect(0.8, -9, LENGTH - 0.8, 5)} fill={BRASS_D} />
    {Array.from({ length: PINS + 1 }, (_, i) => { const [x0, x1] = [i ? pinAt(i - 1) + CHAMBER : 0, i < PINS ? pinAt(i) - CHAMBER : LENGTH]; return <Hatch key={i} x0={x0} x1={x1} v0={CORE} v1={-FOOT} />; })}
    {Array.from({ length: PINS }, (_, i) => {
      const x = pinAt(i);
      const top = pinTip(i, way) + pinLong(i); // where the two pins part
      const low = top + DRIVER;
      const turns = 11;
      const coil = Array.from({ length: turns + 1 }, (_, k): Spot => [x + (k === 0 || k === turns ? 0 : k % 2 ? 1.9 : -1.9), low + 0.8 + ((SPRING_FOOT - 1.2 - low) * k) / turns]);
      return (
        <g key={i}>
          <path d={cut.rect(x - CHAMBER, CORE, x + CHAMBER, SPRING_FOOT)} fill={HOLLOW} {...edge(1)} />
          <path d={cut.line(coil)} {...line(1.9)} />
          <path d={cut.line(coil)} {...line(0.9, STEEL_L)} />
          <path d={cut.round(x - 2.3, Math.max(top, CORE), x + 2.3, low, 0.9)} fill={STEEL} {...edge(1)} />
          <path d={cut.line([[x - 1, Math.max(top, CORE) + 1.4], [x - 1, low - 1.6]])} {...line(0.9, STEEL_L)} />
        </g>
      );
    })}
    <path d={cut.rect(0, -ROUND, LENGTH, -FOOT)} {...line(1.6)} />
  </>
);
/** The half of the core that is left: it turns with the key, its cut face with it. */
const HALF_CORE: Spot[] = arcSpots(0, 0, CORE - 0.4, CORE - 0.4, 90, 270, 18);
const Core = ({ turned, children, way }: { turned: Turned; children: React.ReactNode; way: number }) => {
  const put: Put = (u, v, w) => add(add([w, 0, 0], turned.up, -v), turned.out, u);
  const face = cam.sheet([0, 0, 0], [1, 0, 0], turned.up.map((k) => -k) as Vec3);
  const isOpen = face.isSeen();
  const plug = <Plate put={put} outline={HALF_CORE} thick={[-1.6, LENGTH]} fill={BRASS_L} side={tint(BRASS_D, BRASS, 0.5 + 0.5 * turned.up[1])} outer={2.8} inner={1.2} />;
  if (!isOpen) return <>{children}{plug}</>;
  return (
    <>
      {plug}
      <path d={face.rect(-1.6, -CORE + 0.4, LENGTH, CORE - 0.4)} fill={tint(BRASS_D, BRASS, 0.3 + 0.7 * turned.out[2])} {...edge(1.3)} />
      <path d={face.rect(-1.6, BACK_EDGE - 0.6, LENGTH - 1, CUT_EDGE + 0.4)} fill={BRASS_DD} {...edge(1)} />
      {children}
      {Array.from({ length: PINS }, (_, i) => {
        const x = pinAt(i);
        const top = pinTip(i, way);
        const low = Math.min(CORE - 0.2, top + pinLong(i));
        return (
          <g key={i}>
            <path d={face.rect(x - CHAMBER, CUT_EDGE + 0.4, x + CHAMBER, CORE - 0.4)} fill={HOLLOW} />
            {CORE - 0.4 - low > 0.4 && <path d={face.rect(x - 2.3, low, x + 2.3, CORE - 0.4)} fill={STEEL} {...edge(1)} />}
            <path d={face.line([[x - 0.9, top], [x + 0.9, top], [x + 2.3, top + 1.8], [x + 2.3, low], [x - 2.3, low], [x - 2.3, top + 1.8]], false)} fill={RED} {...edge(1)} />
            {low - top > 5 && <path d={face.line([[x - 1, top + 2.4], [x - 1, low - 1.4]])} {...line(0.8, "#F9A3A5")} />}
          </g>
        );
      })}
    </>
  );
};
/** Nose at the end of the core: it takes the bolt along once in every turn. */
const NOSE: Spot[] = [...arcSpots(0, 0, 12.6, 12.6, 112, 428, 26), [4.4, 22], [3, 23.4], [-3, 23.4], [-4.4, 22]];
const Nose = ({ turned }: { turned: Turned }) => (
  <>
    <Plate put={(u, v, w) => add(add([LENGTH + 2.4 + w, 0, 0], turned.up, -v), turned.out, u)} outline={NOSE} thick={[0, 8]} fill={STEEL} side={STEEL_D} outer={3.8} inner={1.3} />
  </>
);

/* ---------------------------------------------------------------- the piece of door behind it, cut at DOOR_Z */
const DOOR_Z = -19;
const [DOOR_L, DOOR_R, DOOR_LOW, DOOR_TOP] = [9, 93, -64, 56];
const door = cam.sheet([0, 0, DOOR_Z], [1, 0, 0], [0, -1, 0]);
const outside = cam.sheet([DOOR_L, 0, 0], [0, 0, 1], [0, -1, 0]);
const Door = () => {
  const body = cam.box([DOOR_L, DOOR_LOW, DOOR_Z - 30], [DOOR_R, DOOR_TOP, DOOR_Z]);
  const plate = cam.box([DOOR_L - 5, -42, DOOR_Z - 24], [DOOR_L, 34, DOOR_Z]);
  return (
    <>
      <path d={`${body.left} ${body.front} ${body.top}`} fill={INK} {...edge(5)} />
      <path d={body.left} fill={BLUE} />
      <path d={outside.line([[DOOR_Z - 26, 60], [DOOR_Z - 26, -52]])} {...line(1.4, BLUE_L)} />
      <path d={body.top} fill={WOOD_L} {...edge(1.4)} />
      <path d={body.front} fill={WOOD} {...edge(1.4)} />
      {/* solid wood left and right of the lock, its rings cut through */}
      {[[11.6, 16], [85.4, 90.4]].map(([a, b]) => <path key={a} d={[0, 0.5, 1].map((k) => door.draw(`M${a + (b - a) * k} ${-DOOR_TOP + 4} C${a + (b - a) * k + 1.4} -20 ${a + (b - a) * k - 1.4} 20 ${a + (b - a) * k} ${-DOOR_LOW - 4}`)).join(" ")} {...line(0.9, WOOD_D)} />)}
      <path d={door.draw("M22 -52 H80 M22 60 H80")} {...line(1, WOOD_D)} />
      {/* case of the lock */}
      <path d={door.round(19, -47, 83, 55, 2)} fill={STEEL} {...edge(2)} />
      <path d={door.round(22, -44, 80, 52, 1)} fill={HOLLOW} {...edge(1.2)} />
      <path d={door.rect(22.8, -43.2, 79.2, -38)} fill="#252C37" />
      {[[27, -38], [75, 46], [27, 46]].map(([u, v]) => <g key={`${u}-${v}`}><path d={door.disc(u, v, 3)} fill={STEEL} {...edge(1.2)} /><path d={door.line([[u - 1.5, v + 0.8], [u + 1.5, v - 0.8]])} {...line(1)} /></g>)}
      {/* lever that holds the bolt, with its spring */}
      <path d={door.draw("M27 -30 C34 -34 40 -32 46 -28 L46 -24 C40 -27 34 -27 29 -25 Z")} fill={BRASS_D} {...edge(1.3)} />
      <path d={door.draw("M30 -38 C38 -42 44 -40 48 -35")} {...line(1.2, STEEL_L)} />
      {/* fitting on the outer side of the door */}
      <path d={`${plate.left} ${plate.front} ${plate.top}`} fill={INK} {...edge(3.6)} />
      <path d={plate.top} fill={PAPER} {...edge(1.1)} />
      <path d={plate.left} fill={STEEL_L} {...edge(1.1)} />
      <path d={plate.front} fill={STEEL} {...edge(1.2)} />
    </>
  );
};
const Bolt = ({ share }: { share: number }) => {
  const [x0, x1, y0, y1] = [50, 73, 25, 41];
  const front = DOOR_Z + 0.4 + share * 35;
  const b = cam.box([x0, y0, DOOR_Z], [x1, y1, front]);
  const nose = cam.sheet([x0, y1, front], [1, 0, 0], [0, -1, 0]);
  const side = cam.sheet([x0, y1, DOOR_Z], [0, 0, 1], [0, -1, 0]);
  const out = soften(share, 0.08, 0.22); // its side is only drawn when one can see it
  return (
    <>
      <path d={door.rect(x0 - 2.4, -y1 - 2.4, x1 + 2.4, -y0 + 2.4)} fill="#1B212A" />
      <path d={out > 0 ? `${b.left} ${b.front} ${b.top}` : b.front} fill={INK} {...edge(1.8 + 1.4 * out)} />
      {out > 0 && <path d={b.left} fill={STEEL_L} />}
      {out > 0 && <path d={b.top} fill={NICKEL_L} stroke={NICKEL_L} strokeWidth="0.6" />}
      <path d={b.front} fill={STEEL} stroke={INK} strokeWidth={1.1 * out} strokeLinejoin="round" />
      <path d={nose.round(3, 3, x1 - x0 - 3, y1 - y0 - 3, 1)} {...line(0.9, STEEL_L)} />
      {share > 0.2 && [4, 12].map((v) => <path key={v} d={side.line([[3, v], [front - DOOR_Z - 2.4, v]])} {...line(0.9, STEEL)} />)}
    </>
  );
};

export const KeybundleObject: Draw = ({ t }) => {
  const [way, angle] = [keyWay(t), keyTurn(t)];
  const turned = turnBy(angle);
  const ring = makeRing(way, ringTilt(t), ringTwist(t), Math.abs(turned.out[1]));
  const free = soften(t, ...FREE);
  // the picture opens wide enough for the whole key outside the lock and comes closer while it goes in
  const near = 0.8 + 0.2 * soften(t, ENTER[0] - 6, ENTER[1]);
  return (
    <g opacity={ease(t, 0, 5)} transform={near < 1 ? `translate(190 160) scale(${near}) translate(-190 -160)` : undefined}>
      <Door />
      <Plate put={alongLock(LENGTH + 13)} outline={HALF_PROFILE} thick={[0, 14]} fill={BRASS_L} side={BRASS} outer={4.4} inner={1.4} />
      <Nose turned={turned} />
      <Bolt share={soften(angle, 118, 242)} />
      <Body way={way} />
      <Wire ring={ring} from={-180} till={PLACES[0]} />
      <Core turned={turned} way={way}><HouseKey way={way} turned={turned} /></Core>
      {/* the pins part exactly here */}
      {free > 0 && <path d={cut.line([[1.6, CORE], [1.6 + (LENGTH - 3.2) * free, CORE]])} {...line(1.7, GREEN)} />}
      <Bundle t={t} ring={ring} way={way} turned={turned} />
    </g>
  );
};
