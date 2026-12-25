import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Page } from "./pack10Page";

/**
 * A white circuit board, seen from above, in the units of pack10Page.ts.
 * - Traces turn in steps of 45 degrees, as on every real board: sharp corners would be etched away.
 * - Parts fall along the line of sight: a part in the air looks bigger and its shadow lies further away; both close in with t².
 * - No current runs while one part is missing: it goes as far as the gap, and round the whole loop once the gap is closed.
 * - A lamp behind a capacitor does not jump on: its voltage grows with 1 - exp(-t / RC).
 */
export type Point = readonly [x: number, y: number];
export type Trace = { d: string; long: number; born: number; live: number; runs: number; end: Point };
export const TIME = { socket: 2, parts: 22, power: 82, gap: 104, live: 109 };
const GROWS = 5.2; // units per frame: a trace of 200 needs 1.3 s
const RUNS = { short: 14, long: 30 }; // units per frame of the first current: both pages are lit in the same time

/** Waypoints at right angles become a trace with 45 degree corners. */
const traceOf = (points: Point[], born: number, live: number, runs: number, corner = 9): Trace => {
  const line: Point[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [before, at, after] = [points[i - 1], points[i], points[i + 1]];
    const cut = (to: Point): Point => {
      const far = Math.hypot(to[0] - at[0], to[1] - at[1]) || 1;
      const k = Math.min(corner, far / 2) / far;
      return [mix(at[0], to[0], k), mix(at[1], to[1], k)];
    };
    line.push(cut(before), cut(after));
  }
  line.push(points[points.length - 1]);
  const long = line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
  return { d: `M${line.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`, long, born, live, runs, end: line[line.length - 1] };
};
/** Length of a trace that is there, and length of it under current. */
export const grownAt = (trace: Trace, t: number) => EASE.inOut(ramp(t, trace.born, trace.born + Math.max(10, trace.long / GROWS))) * trace.long;
export const liveAt = (trace: Trace, t: number) => Math.max(0, Math.min(trace.long, (t - trace.live) * trace.runs));

/** Height of a part over the board: it falls 60 units in 9 frames, jumps back once by a tenth, and lies still. */
const FALL = 9;
export const heightAt = (age: number) => {
  if (age < FALL) return 60 * (1 - (Math.max(0, age) / FALL) ** 2);
  const jump = (age - FALL) / 6;
  return jump < 1 ? 24 * jump * (1 - jump) : 0;
};
export const chargeAt = (age: number, rc = 9) => (age <= 0 ? 0 : 1 - Math.exp(-age / rc));

export type PartKind = "resistor" | "can" | "led" | "chip" | "crystal" | "via" | "coil";
export type Part = { kind: PartKind; x: number; y: number; k: number; turn: number; born: number; live: number; tone: number; tag: string; isTagAbove?: boolean };

type Layout = {
  loop: Trace[]; // battery to gap, gap to display, display to socket, socket to battery
  bus: Trace[]; // thin lines that go with the loop
  rays: Trace[]; // from behind the object outwards
  fan: Trace[]; // from the missing part to the row of lamps and to its helpers
  parts: Part[];
  battery: Point;
  switch: Point;
  gap: Point;
  display: Point;
  lamps: Point[];
  holes: Point[];
  fanAt: Point; // a small fan that starts once there is current
  starts: Point[]; // where the rays come up through the board
};
const part = (kind: PartKind, x: number, y: number, born: number, live: number, more: Partial<Part> = {}): Part => ({ kind, x, y, k: 1, turn: 0, born, live, tone: 0, tag: "", ...more });

/** One ray: out from behind the object, a jog of 45 degrees, on to its end. */
const RAYS: { short: [from: number, to: number, reach: number, kind: PartKind][]; long: [from: number, to: number, reach: number, kind: PartKind][] } = {
  short: [[52, -14, 132, "led"], [70, 22, 156, "can"], [88, 62, 138, "led"], [104, 92, 160, "via"], [118, 122, 142, "led"], [134, 152, 162, "resistor"]],
  long: [[40, -34, 196, "led"], [52, -4, 300, "chip"], [66, 30, 214, "led"], [80, 58, 372, "can"], [94, 88, 236, "led"], [108, 116, 330, "crystal"], [122, 140, 252, "led"], [136, 168, 396, "coil"]],
};
const START = 46; // the rays start under the object's sides
const NAMES: Record<PartKind, string> = { resistor: "R", can: "C", led: "D", chip: "U", crystal: "Y", coil: "L", via: "" };
const layouts: Record<string, Layout> = {};
export const layoutOf = (page: Page): Layout => (layouts[`${page.isShort}${page.k}${page.top}`] ??= build(page));
const build = (page: Page): Layout => {
  const { isShort, k: big } = page;
  const place: Record<"battery" | "switch" | "gap" | "display", Point> & { left: number; right: number } = isShort
    ? { battery: [-32, 402], switch: [32, 402], gap: [108, 402], display: [212, 354], left: -69, right: 269 }
    : { battery: [-276, 340], switch: [-150, 340], gap: [100, 340], display: [340, 340], left: -318, right: 518 };
  const { battery, switch: key, gap, display, left, right } = place;
  const { power, live, socket } = TIME;
  const runs = isShort ? RUNS.short : RUNS.long;
  const wire = (points: Point[], born: number, from: number, corner?: number) => traceOf(points, born, from, runs, corner);
  const [dock, arm] = [page.y(191), 66 * big]; // the pin strip under the object: height, and how far it reaches to both sides
  const above = battery[1] - (isShort ? 50 : 48);
  const first = wire([[battery[0] + 24, battery[1]], [gap[0] - 34, gap[1]]], socket + 22, power);
  const second = wire(isShort ? [[gap[0] + 34, gap[1]], [display[0], gap[1]], [display[0], display[1] + 20]] : [[gap[0] + 34, gap[1]], [display[0] - 46, display[1]]], socket + 20, live);
  const third = wire([[display[0] + 40, display[1]], [right, display[1]], [right, dock], [100 + arm, dock]], socket, live + second.long / runs);
  const back = live + (second.long + third.long) / runs;
  const fourth = wire([[100 - arm, dock], [left, dock], [left, above], [battery[0], above], [battery[0], battery[1] - 28]], socket, back);
  const bus = [1, 2].flatMap((i) => [
    wire([[100 + arm, dock + i * 5], [right - i * 5, dock + i * 5], [right - i * 5, display[1] - 28 + i * 3]], socket + i * 3, back),
    wire([[100 - arm, dock + i * 5], [left + i * 5, dock + i * 5], [left + i * 5, above - 14 + i * 3]], socket + i * 3, back),
  ]);
  const lamps = range(7).map((i): Point => [gap[0] + (i - 3) * (isShort ? 24 : 40), gap[1] + (isShort ? 82 : 42)]);
  const fan = lamps.map((lamp, i) => {
    const off = i - (lamps.length - 1) / 2;
    const pin = gap[0] + off * 7;
    const middle = gap[1] + (isShort ? 30 + (3 - Math.abs(off)) * 7 : 23 + (3 - Math.abs(off)) * 2);
    return wire([[pin, gap[1] + 16], [pin, middle], [lamp[0], middle], [lamp[0], lamp[1] - 5]], socket + 26 + Math.abs(off) * 2, live + 4 + i * 3, isShort ? 7 : 2);
  });
  const rays: Trace[] = [];
  const parts: Part[] = [];
  const starts: Point[] = [];
  const counts: Partial<Record<PartKind, number>> = { resistor: 2, can: 2, coil: 1, crystal: 1, chip: 2 };
  const tagOf = (kind: PartKind) => { counts[kind] = (counts[kind] ?? 0) + 1; return kind === "via" ? "" : `${NAMES[kind]}${counts[kind]}`; };
  const others: PartKind[] = ["can", "led", "resistor", "chip"];
  RAYS[isShort ? "short" : "long"].forEach(([from, to, reach, kind], i, all) => [-1, 1].forEach((side) => {
    const seed = i * 2 + (side > 0 ? 1 : 0);
    const far = reach - pick(seed, "crReach") * 8;
    const end: Point = [100 + side * far, page.y(to)];
    const jog = 100 + side * mix(78, Math.min(far - 34, isShort ? 100 : 170), pick(seed, "crJog"));
    const start: Point = [100 + side * START * big, page.y(from)];
    const lit = back + 3 + (all.length - i) * 4 + (side > 0 ? 2 : 0);
    const is = kind !== "led" && side > 0 && isShort ? others[(i + 2) % 4] : kind;
    starts.push(start);
    rays.push(wire([start, [jog, start[1]], [jog, end[1]], end], socket + 4 + i * 2, lit, Math.max(4, (Math.abs(to - from) * big) / 2)));
    parts.push(part(is, end[0], end[1], TIME.parts + 4 + seed * 2.6, lit + far / runs / 3, { tone: seed, k: (isShort ? 0.9 : 1.2) * Math.min(1, big * 1.12), tag: isShort || kind !== "led" ? tagOf(is) : "", isTagAbove: isShort && i === 4 }));
    // on a wide page a small resistor sits in the line of every fourth ray
    if (kind === "led" && !isShort && i % 4 === 0) parts.push(part("resistor", 100 + side * (far - 34), page.y(to), TIME.parts + 10 + seed * 2.4, lit, { k: 0.8, tone: seed + 1, tag: tagOf("resistor") }));
  }));
  const extras: Part[] = isShort
    ? [part("resistor", 178, 402, 40, live + 4, { tag: "R1", tone: 2 }), part("can", 254, 414, 46, live + 8, { k: 1.4, tag: "C1", isTagAbove: true }), part("can", 218, 436, 52, live + 8, { k: 0.95, tag: "C2", tone: 1 }), part("crystal", 66, 348, 49, live + 6, { tag: "Y1", isTagAbove: true }), part("chip", 138, 346, 55, live + 6, { tag: "U1", tone: 1, isTagAbove: true }), part("coil", 2, 456, 58, live + 10, { k: 1.1, tag: "L1" }), part("resistor", -46, 470, 61, live + 10, { turn: 90, tag: "R2", tone: 3 })]
    : [part("resistor", 206, 340, 40, live + 4, { k: 1.1, tag: "R1", tone: 2, isTagAbove: true }), part("can", 430, 374, 46, live + 8, { k: 1.2, tag: "C1", isTagAbove: true }), part("crystal", 284, 376, 49, live + 6, { tag: "Y1", k: 0.9, isTagAbove: true }), part("coil", -214, 372, 58, live + 10, { tag: "L1", isTagAbove: true }), part("resistor", -10, 340, 61, power + 14, { tag: "R2", tone: 3, k: 1.1, isTagAbove: true })];
  if (isShort) {
    fan.push(wire([[gap[0] - 14, gap[1] - 16], [gap[0] - 14, 370], [66, 370], [66, 356]], socket + 30, live + 3, 6));
    fan.push(wire([[gap[0] + 14, gap[1] - 16], [gap[0] + 14, 372], [138, 372], [138, 358]], socket + 32, live + 3, 6));
    fan.push(wire([[254, 414], [254, 436], [218, 436]], socket + 36, live + 8));
    fan.push(wire([[battery[0], battery[1] + 26], [battery[0], 456], [2, 456]], socket + 34, power + 4));
  }
  return {
    loop: [first, second, third, fourth], bus, rays, fan, parts: [...parts, ...extras], battery, switch: key, gap, display, lamps, starts,
    fanAt: isShort ? [248, 482] : [-84, 368],
    holes: isShort ? [[-64, 498]] : [[-324, 384], [524, 384], [-324, -76]],
  };
};

/** Seven segments a..g as bits, and the word the display comes to rest on. */
export const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const JOBS = [0x1e, 0x3f, 0x7c, 0x6d];
/** The digits count like a clock that runs slower and slower, and stop from left to right. */
export const segmentsAt = (t: number) => {
  const age = t - TIME.live - 6;
  if (age < 0) return [0, 0, 0, 0];
  return JOBS.map((word, i) => {
    const stop = 14 + i * 7;
    if (age >= stop) return word;
    const turns = Math.floor(3.2 * Math.sqrt(age) + i * 3);
    return DIGITS[(turns * 7 + i * 3) % 10];
  });
};
/** Turns of the fan: the motor pulls it up to speed, drag holds it there (time constant 20 frames). */
export const fanTurnAt = (age: number) => (age <= 0 ? 0 : 0.62 * (age - 20 * (1 - Math.exp(-age / 20))));
