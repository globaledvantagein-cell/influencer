import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { hump, settle, slide, soft } from "./packTiming";
import { discOf, discPath } from "./pack11Disc";
import { angleAt, ballOf, ballStart, crankAt, eye, facesOf, type Fall, fallOf, placeOf, restOf, RING, RING_TILE, ringAngle, rowOf, spotsOf, START, type Tile } from "./pack16Domino";
import { axisAt, bandOf, CORD, FREE, hammerAt, KNOCK, outerAt, ringsAt, spinAt, STORM, type V, weightAt, wheelAt } from "./pack16Gyro";
import { BOUNCE, buildCourt, type Court, EVERY, goneAt, HOOP, releaseOf, SLIDE } from "./pack16Marbles";
import { buildHarp, combAt, COUNT, type Harp, LET_GO, HALF, metAt, roundAt, swingAt } from "./pack16Pendulum";
import { flightNo, springAt, type Stairs, treadAt, TURNS, type Walk, wireOf } from "./pack16Slinky";

/**
 * Physics toys. Laws and numbers are in the motion file of each effect; here they are only drawn. The scene part knows
 * where the words are and plays round them and in the lower page. Both parts of an effect share one clock.
 */
type P = readonly [number, number];
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const open = (points: readonly P[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
const poly = (points: readonly P[]) => `${open(points)}Z`;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
/** Colours from side to side (or down) of something round. */
const Across: React.FC<{ id: string; stops: readonly (readonly [number, string])[]; isDown?: boolean }> = ({ id, stops, isDown }) => (
  <linearGradient id={id} x2={isDown ? 0 : 1} y2={isDown ? 1 : 0}>{stops.map(([at, color]) => <stop key={at} offset={at} stopColor={color} />)}</linearGradient>
);
const BRASS = [[0, "#B9770E"], [0.18, "#F2B632"], [0.36, "#FFF0B0"], [0.55, "#F5BC38"], [0.82, "#C98715"], [1, "#8D5A0C"]] as const;
const STEEL = [[0, "#66748F"], [0.2, "#B7C3D8"], [0.36, "#F6F9FE"], [0.6, "#A9B6CE"], [0.86, "#6D7B97"], [1, "#4B5872"]] as const;
const WOOD = [[0, "#E2AE6C"], [0.4, "#CF9550"], [1, "#A66C30"]] as const;

/** The page in pixels: what is free under the words and beside them. */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { W, H, isShort, object, wordsLeft: W / 2 - text.half, wordsRight: W / 2 + text.half, wordsTop: text.top, near: text.bottom + 12, ceiling: isShort ? 268 : 24 };
};
type Page = ReturnType<typeof pageOf>;

/* ------------------------------------------------------------------ SlinkySteps */
const RAINBOW = [["#FF5B52", "#A8141A"], ["#FF8A3D", "#B14E0C"], ["#FFC53D", "#B87D08"], ["#C7DB3C", "#73860C"], ["#46C66F", "#17713B"], ["#2FC4C0", "#0E7472"], ["#3F9BFF", "#1554A8"], ["#5A6BFF", "#2A35A6"], ["#9C5CF5", "#5A26A3"], ["#EC5BB5", "#97256D"]] as const;
/** Where everything of the walk stands. The spring starts left of the object, `col` = where it goes down beside the words. */
const slinkyPlan = (page: Page) => {
  const { W, H, isShort, object, wordsRight, near } = page;
  const free = W - wordsRight;
  const r = isShort ? Math.max(38, Math.min(60, free / 2 - 10)) : 36;
  const k = r / 54;
  const shelf = object.y + object.size * 0.962;
  const col = isShort ? W - r - 14 : Math.max(W - 168, wordsRight + r + 20);
  const middle = object.x + object.size / 2;
  const shelfRight = col - 2.45 * r;
  const first = isShort ? 132 : middle - 400;
  const second = isShort ? shelfRight : middle + 400;
  const more = isShort ? [] : range(Math.max(1, Math.round((shelfRight - second) / 150))).map((i, _, all) => mix(second, shelfRight, (i + 1) / all.length));
  const line: P[] = [first, second, ...more].map((x) => [x, shelf] as const);
  const going = isShort ? 148 : 92;
  const stairs: Stairs = { x: col, y: isShort ? near + 186 : Math.max(near + 44, H - 190), going, rise: going * 0.577, steps: isShort ? 4 : 2 };
  const down = line.length; // the number of the spot on the upper landing
  const beat = 38; // ticks per step on the stairs
  const [throwAt, over, wait] = [24, 58, 14];
  const takes = [0, throwAt, throwAt + over + wait];
  const lands = [0, throwAt + over, throwAt + 2 * over + wait + 14];
  for (let j = 3; j < 40; j++) { const isDown = j === down; takes.push(lands[j - 1] + (j === 3 ? 14 : 12)); lands.push(takes[j] + (j === down + 1 ? 74 : isDown && !isShort ? 44 : beat - 12)); } // from the shelf to the stairs it is a long way: it sinks slowly
  // the stairs wake up when the spring is on them: they run against it, as fast as it walks
  const wake = lands[down + 3] - 12;
  const beltAt = (t: number) => { const s = Math.max(0, t - wake); const soft = 40; return (s < soft ? (s * s) / (2 * soft) : s - soft / 2) / beat; };
  const walk: Walk = {
    spot: (j, t) => (j < down ? line[Math.max(0, j)] : j === down ? [stairs.x, stairs.y] : treadAt(stairs, j - down - beltAt(t))),
    take: (j) => takes[j], land: (j) => lands[j],
    reach: (j) => (j === 1 ? shelf - r - (isShort ? page.ceiling + 26 : 34) : j === down ? r * 1.7 : j < down ? r * 3.4 : r * 2.05),
    mid: (j) => (j === down + 1 ? 0.7 : j === 2 ? 0.62 : j === down ? 0.4 : 0.5), pop: (j) => (j === 1 ? shelf - TURNS * 3.9 * k - r - (isShort ? page.ceiling + 26 : 34) : r * (j === down ? 0.5 : 0.35)),
    r, gap: 3.9 * k, open: 21 * k,
  };
  return { r, k, shelf, shelfRight: shelfRight + r * 1.5, shelfLeft: first - r * (isShort ? 2.2 : 2.4), stairs, walk, wake, beltAt, throwAt, down };
};
type SlinkyPlan = ReturnType<typeof slinkyPlan>;

/** The spring itself: back halves of all turns, then the front halves, each with an ink line under the colour. */
const Spring: React.FC<{ walk: Walk; t: number; isLite: boolean }> = ({ walk, t, isLite }) => {
  const per = isLite ? 10 : 16;
  const wire = wireOf(springAt(walk, t, per), walk.r, per);
  const k = walk.r / 54;
  const tone = (n: number) => Math.min(RAINBOW.length - 1, Math.floor((n / TURNS) * RAINBOW.length));
  const lineOf = (side: "front" | "back", c: number) => wire.map((w, n) => (tone(n) === c ? open(w[side]) : "")).join("");
  // pulled apart, a turn stands alone and shows its full width; closed turns hide half of each other
  const wide = RAINBOW.map((_, c) => { const mid = Math.min(TURNS - 2, Math.round(((c + 0.5) * TURNS) / RAINBOW.length)); const [a, b] = [wire[mid].front[0], wire[mid + 1].front[0]]; return 1 + 0.75 * ramp(Math.hypot(a[0] - b[0], a[1] - b[1]) / k, 6, 26); });
  const part = (from: number, to: number) => wire.map((w) => open(w.front.slice(Math.round(from * (w.front.length - 1)), Math.round(to * (w.front.length - 1)) + 1))).join("");
  return (
    <g fill="none">
      {(["back", "front"] as const).map((side, front) => (
        <React.Fragment key={side}>
          {RAINBOW.map((_, c) => <path key={c} d={lineOf(side, c)} stroke={INK} strokeWidth={n1((3.6 + 4 * wide[c]) * k)} />)}
          {RAINBOW.map((tones, c) => <path key={c} d={lineOf(side, c)} stroke={tones[1 - front]} strokeWidth={n1(4 * wide[c] * k)} />)}
        </React.Fragment>
      ))}
      <path d={part(0.62, 0.78)} stroke="#FFFFFF" strokeWidth={1.7 * k} opacity="0.85" />
      <path d={part(0.02, 0.2)} stroke={INK} strokeWidth={4 * k} opacity="0.2" />
    </g>
  );
};

/** An escalator with its side open: steps, chain, wheels, the motor under the upper landing. `belt` = steps moved so far. */
const StairsBack: React.FC<{ plan: SlinkyPlan; W: number; belt: number; run: number; id: string }> = ({ plan, W, belt, run, id }) => {
  const { stairs: e, k } = plan;
  const w = 80 * k; // half the width of a step
  const [dx, dy] = [0.2 * w, 0.24 * w]; // towards us on the screen
  const way = (from: number, to: number, side: number, up: number) => range(41).map((i): P => { const [x, y] = treadAt(e, mix(from, to, i / 40)); return [x + dx * side, y + dy * side - up]; });
  const high = (W > 1500 ? 104 : 168) * k; // on 16:9 the rail stays below the words
  const end = e.steps + 1.25;
  const start = (e.x - W - 60) / e.going;
  const rail = way(start, end, -1, high);
  const foot = way(start, end, -1, 6 * k);
  const [lx, ly] = rail[40];
  const [, fy] = foot[40];
  const nose = `C${n1(lx - 78 * k)} ${n1(ly)} ${n1(lx - 78 * k)} ${n1(fy - 26 * k)} ${n1(lx + 4 * k)} ${n1(fy - 30 * k)}`;
  const joints = range(e.steps + 2).map((i) => { const s = i * 1.0 + 0.55 - 0.5; const [x, y] = treadAt(e, s); return [x - dx, y - dy] as P; });
  const shift = (belt * e.going) % 74;
  return (
    <g>
      {/* glass with joints and mirrored light, then the rubber rail that runs with the steps */}
      <path d={`${open(rail)}${nose}L${open([...foot].reverse()).slice(1)}Z`} fill="#BFE3F2" opacity="0.62" />
      <path d={joints.map(([x, y]) => poly([[x + 16 * k, y - high + 4], [x + 52 * k, y - high + 4], [x - 14 * k, y - 10 * k], [x - 50 * k, y - 10 * k]])).join("")} fill="#FFFFFF" opacity="0.5" />
      <path d={joints.map(([x, y]) => `M${n1(x)} ${n1(y - high + 6 * k)}V${n1(y - 6 * k)}`).join("")} stroke="#5E8CA6" strokeWidth={3 * k} />
      <path d={joints.map(([x, y]) => ellipse(x, y - 24 * k, 6 * k) + ellipse(x, y - high + 30 * k, 6 * k)).join("")} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={2.4 * k} />
      <path d={`${open(way(start, end, -1, 14 * k))}`} stroke={mixGlow(run)} strokeWidth={5 * k} fill="none" />
      <path d={`${open(rail)}${nose}`} fill="none" stroke={INK} strokeWidth={24 * k} />
      <path d={`${open(rail)}${nose}`} fill="none" stroke="#2C3550" strokeWidth={15 * k} />
      <path d={`${open(rail)}${nose}`} fill="none" stroke="#7F8CAE" strokeWidth={4 * k} strokeDasharray={`${30} ${44}`} strokeDashoffset={n1(-shift)} transform={`translate(0 ${n1(-3 * k)})`} />
    </g>
  );
};
const mixGlow = (run: number) => interpolateColors(run, [0, 1], ["#93A2BC", "#46C66F"]);

/** What lies in front of the slinky's plane but under its feet: the steps, the landings and the open machine. */
const StairsFront: React.FC<{ plan: SlinkyPlan; page: Page; belt: number; run: number; id: string }> = ({ plan, page: { W, H, isShort }, belt, run, id }) => {
  const { stairs: e, k } = plan;
  const w = 80 * k;
  const [dx, dy] = [0.2 * w, 0.24 * w];
  const g = e.going;
  const at = (s: number, side = 1, down = 0): P => { const [x, y] = treadAt(e, s); return [x + dx * side, y + dy * side + down]; };
  const way = (from: number, to: number, down: number) => range(31).map((i) => at(mix(from, to, i / 30), 1, down));
  const [from, to] = [-0.62, e.steps + 1.25];
  const steps = range(e.steps + 3).map((n) => n - (belt % 1)).filter((s) => s > -0.4 && s < e.steps + 1.35);
  const tread = (s: number, a: number, b: number, side0: number, side1: number) => { const [x, y] = treadAt(e, s); return poly([[x + a * g + dx * side0, y + dy * side0], [x + b * g + dx * side0, y + dy * side0], [x + b * g + dx * side1, y + dy * side1], [x + a * g + dx * side1, y + dy * side1]]); };
  const drop = (s: number) => treadAt(e, s + 1)[1] - treadAt(e, s)[1];
  const riser = (s: number, a: number, b: number, inset = 0) => { const [x, y] = treadAt(e, s); const h = drop(s) - inset; return poly([[x - g / 2 + dx * a, y + dy * a + inset], [x - g / 2 + dx * b, y + dy * b + inset], [x - g / 2 + dx * b, y + dy * b + h], [x - g / 2 + dx * a, y + dy * a + h]]); };
  const floorTop = e.y + dy;
  // the wheels at both ends carry the chain; the upper one is driven
  const wheel = { x: e.x + 6 * k, y: e.y + 116 * k, r: 62 * k };
  const low = { x: treadAt(e, e.steps + 1.05)[0], y: treadAt(e, e.steps + 1.05)[1] + 112 * k, r: 54 * k };
  const turn = -(belt * g) / wheel.r;
  const teeth = (c: { x: number; y: number; r: number }, n: number, a0: number, high: number) => poly(range(n * 4).map((i) => { const a = a0 + (i / (n * 4)) * Math.PI * 2; const q = c.r + (i % 4 === 1 || i % 4 === 2 ? high : 0); return [c.x + Math.cos(a) * q, c.y + Math.sin(a) * q] as P; }));
  const spokes = (c: { x: number; y: number; r: number }, n: number, a0: number) => range(n).map((i) => { const a = a0 + (i / n) * Math.PI * 2; return ellipse(c.x + Math.cos(a) * c.r * 0.58, c.y + Math.sin(a) * c.r * 0.58, c.r * 0.19); }).join("");
  // they turn round at the wheels: small there, full size on the straight way
  const back = range(e.steps + 3).map((n) => n + (belt % 1) - 1).filter((s) => s > 0.4 && s < e.steps + 1).map((s) => ({ p: at(s, 1, 158 * k), q: soft(s, 0.4, 0.85) * (1 - soft(s, e.steps + 0.55, e.steps + 1)) }));
  const chainUp = way(0.05, e.steps + 1.05, 54 * k);
  const chainLow = way(0.05, e.steps + 1.05, 178 * k);
  const motor = { x: e.x - (isShort ? 112 : 96) * k, y: Math.min(H - 62, e.y + 356 * k) };
  const pulley = { x: motor.x + 96 * k, y: motor.y - 44 * k, r: 26 * k };
  const roomLeft = e.x - g * 1.72;
  const pitTop = way(from, to, 14 * k);
  const pitLow = way(0.9, to, 214 * k);
  const bolts = range(e.steps * 2 + 3).map((i) => mix(0.7, to - 0.1, i / (e.steps * 2 + 2)));
  const lattice = bolts.slice(1).map((s, i) => `M${at(bolts[i], 1, (i % 2 ? 206 : 26) * k).map(n1).join(" ")}L${at(s, 1, (i % 2 ? 26 : 206) * k).map(n1).join(" ")}`).join("");
  const earth = poly([...way((e.x - W - 60) / g, (e.x + 60) / g, 2), [-40, H + 20], [W + 40, H + 20]]);
  const speckle = range(46).map((i) => { const x = pick(i, "scx") * W; const y = mix(at((e.x - x) / g, 1, 16)[1], H, pick(i, "scy")); return ellipse(x, y, mix(1.5, 5, pick(i, "scr")) * k); }).join("");
  return (
    <g>
      {/* concrete, cut open: the machine lies in its pit */}
      <path d={earth} fill="#D3D9E5" />
      <clipPath id={`${id}earth`}><path d={earth} /></clipPath>
      <g clipPath={`url(#${id}earth)`}>
        <path d={speckle} fill="#A9B4C8" /><path d={range(16).map((i) => `M${-80 + i * W * 0.075} ${H + 10}l${H * 0.24} ${-H * 0.24}`).join("")} stroke="#BDC6D7" strokeWidth={3 * k} />
        <path d={poly([...pitTop, ...pitLow.reverse(), [roomLeft, at(0.9, 1, 214 * k)[1]], [roomLeft, H - 34 * k], [W + 20, H - 34 * k], [W + 20, floorTop]])} fill="#33405F" stroke={INK} strokeWidth={6 * k} />
        <path d={poly([[roomLeft + 8 * k, H - 38 * k], [roomLeft + 8 * k, H - 70 * k], [W + 20, H - 70 * k], [W + 20, H - 38 * k]])} fill="#4A5A80" />
        <path d={range(9).map((i) => `M${n1(roomLeft + (30 + i * 52) * k)} ${n1(floorTop + 40 * k)}V${n1(H - 74 * k)}`).join("")} stroke="#3D4B6E" strokeWidth={5 * k} />
      </g>
      {/* the way back: steps hang upside down, the chain runs round both wheels */}
      <path d={back.map(({ p: [x, y], q }) => poly([[x - g * 0.42 * q, y + 14 * k * q], [x + g * 0.42 * q, y + 14 * k * q], [x - g * 0.32 * q, y - 34 * k * q]])).join("")} fill="#6F7E9F" stroke={INK} strokeWidth={4 * k} />
      <path d={back.map(({ p: [x, y], q }) => `M${n1(x - g * 0.42 * q)} ${n1(y + 14 * k * q)}H${n1(x + g * 0.42 * q)}`).join("")} stroke="#FFC53D" strokeWidth={5 * k} />
      <path d={`${open(chainUp)}${open(chainLow)}`} fill="none" stroke={INK} strokeWidth={11 * k} />
      <path d={`${open(chainUp)}`} fill="none" stroke="#B9C4D8" strokeWidth={6 * k} strokeDasharray={`${n1(g / 14)} ${n1(g / 14)}`} strokeDashoffset={n1(belt * g * 1.1)} />
      <path d={`${open(chainLow)}`} fill="none" stroke="#B9C4D8" strokeWidth={6 * k} strokeDasharray={`${n1(g / 14)} ${n1(g / 14)}`} strokeDashoffset={n1(-belt * g * 1.1)} />
      <path d={teeth(low, 16, turn * 1.15, 9 * k)} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={4 * k} /><path d={spokes(low, 5, turn * 1.15)} fill="#33405F" stroke={INK} strokeWidth={3 * k} />
      {/* motor, belt and the driven wheel */}
      <g>
        <path d={`M${n1(motor.x - 86 * k)} ${n1(H - 70 * k)}h${n1(196 * k)}`} stroke={INK} strokeWidth={16 * k} /><path d={`M${n1(motor.x - 84 * k)} ${n1(H - 70 * k)}h${n1(192 * k)}`} stroke="#8C9AB8" strokeWidth={8 * k} />
        <rect x={motor.x - 78 * k} y={motor.y - 84 * k} width={136 * k} height={80 * k} rx={16 * k} fill={`url(#${id}motor)`} stroke={INK} strokeWidth={5 * k} />
        <path d={range(9).map((i) => `M${n1(motor.x + (-48 + i * 10) * k)} ${n1(motor.y - 78 * k)}v${n1(68 * k)}`).join("")} stroke="#A8740A" strokeWidth={3 * k} />
        <rect x={motor.x - 34 * k} y={motor.y - 106 * k} width={48 * k} height={24 * k} rx={5 * k} fill="#5B6A89" stroke={INK} strokeWidth={4 * k} />
        <path d={`M${n1(motor.x + 58 * k)} ${n1(pulley.y)}h${n1(38 * k)}`} stroke={INK} strokeWidth={14 * k} /><path d={`M${n1(motor.x + 58 * k)} ${n1(pulley.y)}h${n1(38 * k)}`} stroke="#C9D3E4" strokeWidth={7 * k} />
        <path d={`M${n1(pulley.x - pulley.r)} ${n1(pulley.y)}L${n1(wheel.x - wheel.r * 0.62)} ${n1(wheel.y)}M${n1(pulley.x + pulley.r)} ${n1(pulley.y)}L${n1(wheel.x + wheel.r * 0.62)} ${n1(wheel.y)}`} stroke={INK} strokeWidth={9 * k} />
        <path d={`M${n1(pulley.x - pulley.r)} ${n1(pulley.y)}L${n1(wheel.x - wheel.r * 0.62)} ${n1(wheel.y)}M${n1(pulley.x + pulley.r)} ${n1(pulley.y)}L${n1(wheel.x + wheel.r * 0.62)} ${n1(wheel.y)}`} stroke="#7B4A2E" strokeWidth={4 * k} strokeDasharray={`${10 * k} ${8 * k}`} strokeDashoffset={n1(-belt * g * 0.6)} />
        <path d={ellipse(pulley.x, pulley.y, pulley.r)} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={4 * k} />
        <path d={range(3).map((i) => { const a = turn * 1.6 + (i * Math.PI * 2) / 3; return `M${n1(pulley.x)} ${n1(pulley.y)}l${n1(Math.cos(a) * pulley.r * 0.8)} ${n1(Math.sin(a) * pulley.r * 0.8)}`; }).join("")} stroke={INK} strokeWidth={4 * k} />
      </g>
      <path d={teeth(wheel, 18, turn, 10 * k)} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={5 * k} />
      <path d={spokes(wheel, 5, turn)} fill="#33405F" stroke={INK} strokeWidth={3.5 * k} /><path d={ellipse(wheel.x, wheel.y, wheel.r * 0.2)} fill="#FFC53D" stroke={INK} strokeWidth={4 * k} />
      {/* control box with lamps and a cable, where the room under the landing is high enough */}
      {H - e.y > 480 * k && <g transform={`translate(${n1(W - 92 * k)} ${n1(H - 236 * k)}) scale(${k.toFixed(3)})`}>
        <path d="M34 92C34 132 -30 118 -70 132" stroke={INK} strokeWidth="9" fill="none" /><path d="M34 92C34 132 -30 118 -70 132" stroke="#DD1F26" strokeWidth="4" fill="none" />
        <rect width="78" height="96" rx="7" fill="#E3E9F5" stroke={INK} strokeWidth="5" /><rect x="10" y="12" width="58" height="26" rx="4" fill="#0C1628" />
        <path d={`M16 ${n1(28 - run * 4)}q7 ${n1(-10 * run)} 14 0t14 0t14 0`} stroke="#46C66F" strokeWidth="3" fill="none" />
        <circle cx="20" cy="54" r="7" fill={interpolateColors(run, [0, 1], ["#8FA39A", "#46C66F"])} stroke={INK} strokeWidth="3" /><circle cx="40" cy="54" r="7" fill={interpolateColors(run, [0, 1], ["#FF5B52", "#B98F8F"])} stroke={INK} strokeWidth="3" /><path d="M58 47v14" stroke={INK} strokeWidth="6" /><path d="M14 74h50M14 84h34" stroke="#93A2BC" strokeWidth="4" />
      </g>}
      {/* lattice of the frame */}
      <path d={lattice} stroke={INK} strokeWidth={13 * k} fill="none" /><path d={lattice} stroke="#9DB0D3" strokeWidth={6.5 * k} fill="none" />
      <path d={open(way(0.55, to, 210 * k))} stroke={INK} strokeWidth={19 * k} fill="none" /><path d={open(way(0.55, to, 210 * k))} stroke="#7F93BC" strokeWidth={11 * k} fill="none" /><path d={open(way(0.55, to, 207 * k))} stroke="#C6D3EB" strokeWidth={3 * k} fill="none" />
      <path d={bolts.map((s, i) => ellipse(...at(s, 1, (i % 2 ? 208 : 26) * k), 5 * k)).join("")} fill="#DCE4F0" stroke={INK} strokeWidth={2.6 * k} />
      {/* sides of the steps on their rollers */}
      <path d={open(way(0.2, to, 62 * k))} stroke={INK} strokeWidth={8 * k} fill="none" />
      {/* a new step comes softly out of the dark under the lower landing */}
      {[steps.filter((s) => s <= e.steps + 0.7), ...steps.filter((s) => s > e.steps + 0.7).map((s) => [s])].map((list, n) => <g key={n} opacity={n ? (1 - soft(list[0], e.steps + 0.72, e.steps + 1.3)).toFixed(3) : 1}>
        <path d={list.map((s) => { const [x, y] = at(s); const h = drop(s); return `M${n1(x - g / 2)} ${n1(y)}H${n1(x + g / 2)}V${n1(y + 15 * k)}L${n1(x - g / 2 + 24 * k)} ${n1(y + 50 * k)}L${n1(x - g / 2 + 5 * k)} ${n1(y + Math.max(h, 10) + 10 * k)}Z`; }).join("")} fill={`url(#${id}side)`} stroke={INK} strokeWidth={4.5 * k} />
        <path d={list.map((s) => { const [x, y] = at(s); return poly([[x - g / 2 + 22 * k, y + 14 * k], [x + g / 2 - 40 * k, y + 14 * k], [x - g / 2 + 26 * k, y + 36 * k]]); }).join("")} fill="#33405F" stroke={INK} strokeWidth={3 * k} />
        <path d={list.map((s) => { const [x, y] = at(s); return ellipse(x + g / 2 - 16 * k, y + 50 * k, 12 * k) + ellipse(x - g / 2 + 22 * k, y + 54 * k, 12 * k); }).join("")} fill="#2C3550" stroke={INK} strokeWidth={3 * k} />
        <path d={list.map((s) => { const [x, y] = at(s); return ellipse(x + g / 2 - 16 * k, y + 50 * k, 4 * k) + ellipse(x - g / 2 + 22 * k, y + 54 * k, 4 * k); }).join("")} fill="#FFC53D" />
      </g>)}
      {/* risers and treads with their grooves, the yellow edges */}
      <path d={steps.map((s) => riser(s, -1, 1)).join("")} fill="#5D6C8E" stroke={INK} strokeWidth={4 * k} />
      <path d={steps.map((s) => range(8).map((i) => { const a = -0.88 + i * 0.25; const [x, y] = treadAt(e, s); return `M${n1(x - g / 2 + dx * a)} ${n1(y + dy * a + 6 * k)}v${n1(Math.max(0, drop(s) - 8 * k))}`; }).join("")).join("")} stroke="#8594B4" strokeWidth={2 * k} />
      <path d={steps.map((s) => tread(s, -0.5, 0.5, -1, 1)).join("")} fill="#AEBBD2" stroke={INK} strokeWidth={4 * k} />
      <path d={steps.map((s) => range(7).map((i) => { const a = -0.78 + i * 0.26; const [x, y] = treadAt(e, s); return `M${n1(x - g * 0.44 + dx * a)} ${n1(y + dy * a)}h${n1(g * 0.9)}`; }).join("")).join("")} stroke="#71809F" strokeWidth={2 * k} />
      <path d={steps.map((s) => { const [x, y] = treadAt(e, s); return `M${n1(x - g * 0.47 - dx * 0.9)} ${n1(y - dy * 0.9)}L${n1(x - g * 0.47 + dx * 0.9)} ${n1(y + dy * 0.9)}H${n1(x + g * 0.47)}`; }).join("")} stroke="#FFC53D" strokeWidth={5.5 * k} fill="none" />
      {/* landings with their combs */}
      {[{ a: e.x - 0.42 * g, b: W + 30, y: e.y, comb: -1 }, { a: -30, b: treadAt(e, e.steps + 0.92)[0], y: treadAt(e, e.steps + 1.4)[1], comb: 1 }].map(({ a, b, y, comb }) => {
        const [tip, wide] = comb < 0 ? [a, 46 * k] : [b, -46 * k];
        return (
          <g key={comb}>
            <path d={poly([[a - dx, y - dy], [b - dx, y - dy], [b + dx, y + dy], [a + dx, y + dy]])} fill="#E9EDF5" stroke={INK} strokeWidth={5 * k} />
            <path d={poly([[a + dx, y + dy], [b + dx, y + dy], [b + dx, y + dy + 17 * k], [a + dx, y + dy + 17 * k]])} fill="#8896B4" stroke={INK} strokeWidth={5 * k} />
            <path d={poly([[tip - dx, y - dy], [tip + wide - dx, y - dy], [tip + wide + dx, y + dy], [tip + dx, y + dy]])} fill="#FFC53D" stroke={INK} strokeWidth={4 * k} />
            <path d={range(9).map((i) => { const q = -0.86 + i * 0.215; return `M${n1(tip + dx * q)} ${n1(y + dy * q)}h${n1(wide * 0.6)}`; }).join("")} stroke="#8A5A00" strokeWidth={2.6 * k} />
            <path d={range(Math.ceil((b - a) / (74 * k))).map((i) => { const x = comb < 0 ? a + (70 + i * 74) * k : b - (70 + i * 74) * k; return x > a && x < b ? `M${n1(x - dx)} ${n1(y - dy)}L${n1(x + dx)} ${n1(y + dy)}` : ""; }).join("") + `M${n1(comb < 0 ? tip + wide : a)} ${n1(y)}H${n1(comb < 0 ? b : tip + wide)}`} stroke="#B4BFD3" strokeWidth={2.6 * k} />
          </g>
        );
      })}
    </g>
  );
};

/** Post on the lower landing: a station clock and a display that counts the steps of the spring. */
const StepCounter: React.FC<{ x: number; y: number; k: number; t: number; steps: number; since: number }> = ({ x, y, k, t, steps, since }) => {
  // the red hand of a station clock waits at the top, then runs
  const second = (t / 30 + 21) * 6;
  const hop = 1 + 0.07 * hump(since, 22);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}>
      <path d={ellipse(6, 4, 46, 10)} fill={INK} opacity="0.2" />
      <path d="M0 0V-330" stroke={INK} strokeWidth="19" /><path d="M0 -4V-330" stroke="#8FA0C2" strokeWidth="10" /><path d="M-2.500 -4V-330" stroke="#DDE6F5" strokeWidth="3" />
      <path d="M-26 0h52l-6 -14h-40Z" fill="#5B6A89" stroke={INK} strokeWidth="5" />
      <g transform="translate(20 -196)">
        <path d="M-90 -44h196a9 9 0 0 1 9 9v84a9 9 0 0 1 -9 9h-196a9 9 0 0 1 -9 -9v-84a9 9 0 0 1 9 -9Z" fill="#1554C0" stroke={INK} strokeWidth="6" />
        <path d="M-90 -39h196" stroke="#6FA3F7" strokeWidth="4" />
        <text x="8" y="-13" fontSize="27" letterSpacing="2.500" fill="#FFFFFF" {...LETTERS}>SCHRITTE</text>
        <rect x="-52" y="-4" width="120" height="52" rx="5" fill="#0A1222" stroke={INK} strokeWidth="4" />
        <g transform={`translate(8 40) scale(${hop.toFixed(3)})`}><text fontSize="50" letterSpacing="5" fill="#FFB52E" {...LETTERS}>{String(steps).padStart(3, "0")}</text></g>
        <path d="M-82 8l-7 12h5v16h5v-16h5ZM92 8l-7 12h5v16h5v-16h5Z" fill="#FFFFFF" transform="translate(0 2)" />
      </g>
      <g transform="translate(0 -344)">
        <circle r="54" fill="#33405F" stroke={INK} strokeWidth="6" /><circle r="44" fill="#FFFFFF" stroke={INK} strokeWidth="4" /><path d="M-38 -10A40 40 0 0 1 -6 -39" stroke="#DCE6F6" strokeWidth="6" fill="none" />
        <path d={range(12).map((i) => { const a = (i * Math.PI) / 6; const q = i % 3 ? 34 : 30; return `M${n1(Math.sin(a) * q)} ${n1(-Math.cos(a) * q)}L${n1(Math.sin(a) * 40)} ${n1(-Math.cos(a) * 40)}`; }).join("")} stroke={INK} strokeWidth="5" />
        <path d="M-1 5L1 -22" stroke={INK} strokeWidth="7" transform={`rotate(${n1(218 + t / 60)})`} /><path d="M0 7V-34" stroke={INK} strokeWidth="5" transform={`rotate(${n1(96 + t / 5)})`} />
        <g transform={`rotate(${n1(Math.min(360, (second % 360) * 1.02))})`}><path d="M0 10V-24" stroke="#DD1F26" strokeWidth="3" /><circle cy="-26" r="5.500" fill="#DD1F26" /></g><circle r="4.500" fill="#DD1F26" />
      </g>
    </g>
  );
};

/** The arm that throws the first turn over the object: a weight falls on one side, the hook flies up on the other. */
const Thrower: React.FC<{ x: number; y: number; r: number; k: number; age: number }> = ({ x, y, r, k, age }) => {
  // latched, a quarter turn in 7 frames, then it rings down round its rest
  const a = 74 * soft(age, -8, 20) + settle(age - 10, 8, 50);
  const hang = settle(age, 26, 60);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="5">
      <path d="M-12 4L-5 -146H5L12 4Z" fill="#C98A3E" /><path d="M-3 -138L-8 0" stroke="#F0C98E" strokeWidth="3" />
      <g transform={`translate(0 -142) rotate(${n1(-a)})`}>
        <path d={`M-34 -6L${n1(r / k + 14)} -3.500V3.500L-34 6Z`} fill="#DD1F26" /><path d={`M-28 -2.500H${n1(r / k)}`} stroke="#FF8A84" strokeWidth="2.500" />
        <path d={`M${n1(r / k + 14)} 0q9 2 7 11t-11 4`} fill="none" strokeWidth="6" />
        <g transform={`translate(-29 0) rotate(${n1(a + hang)})`}><path d="M0 0V18" /><path d="M-15 18h30l5 30h-40Z" fill="#5B6A89" /><path d="M-9 24l-3 18" stroke="#B7C3D8" strokeWidth="3.500" /></g>
        <circle r="7" fill="#FFC53D" strokeWidth="4" />
      </g>
      <path d="M-24 6h48l-7 -12h-34Z" fill="#8A5A26" />
    </g>
  );
};

/** The board under the object on which the walk begins, held by two steel ropes. */
const Shelf: React.FC<{ plan: SlinkyPlan; thud: number; id: string }> = ({ plan: { shelf: y, shelfLeft: a, shelfRight: b, k }, thud, id }) => {
  const [dx, dy] = [30 * k, 32 * k]; // deep enough for the shadow of the object
  const at = y + thud;
  const grain = range(9).map((i) => { const x = mix(a + 20, b - 160, pick(i, "sgx")); const q = mix(-0.7, 0.8, i / 8); return `M${n1(x + dx * q)} ${n1(at + dy * q)}q${n1(40 * k)} ${n1(-3 * k)} ${n1(mix(70, 150, pick(i, "sgl")) * k)} 0`; }).join("");
  return (
    <g stroke={INK} strokeWidth={5 * k}>
      {[a + 14 * k, b - 14 * k].map((x) => <g key={x} fill="none"><path d={`M${n1(x)} ${n1(at - dy * 0.4)}V${n1(y - 218 * k)}`} strokeWidth={6 * k} /><path d={`M${n1(x)} ${n1(at - dy * 0.4)}V${n1(y - 218 * k)}`} stroke="#C9D3E4" strokeWidth={2.4 * k} /><path d={ellipse(x, y - 222 * k, 9 * k)} fill={`url(#${id}brass)`} strokeWidth={4 * k} /></g>)}
      <path d={poly([[a - dx, at - dy], [b - dx, at - dy], [b + dx, at + dy], [a + dx, at + dy]])} fill="#E8BB7E" />
      <path d={grain} stroke="#B87E3E" strokeWidth={2.4 * k} fill="none" />
      <path d={poly([[a - dx, at - dy], [a + dx, at + dy], [a + dx, at + dy + 17 * k], [a - dx, at - dy + 17 * k]])} fill="#8A5A26" />
      <path d={poly([[a + dx, at + dy], [b + dx, at + dy], [b + dx, at + dy + 17 * k], [a + dx, at + dy + 17 * k]])} fill={`url(#${id}wood)`} />
      <path d={`M${n1(a + dx + 8 * k)} ${n1(at + dy + 4.5 * k)}H${n1(b + dx - 8 * k)}`} stroke="#F8DDB0" strokeWidth={2.4 * k} />
    </g>
  );
};

/** One step at a time: a rainbow spring is thrown over the object, pours itself down beside the words and walks on against an escalator. */
export const SlinkyWalk: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const plan = slinkyPlan(page);
  const { r, k, stairs, walk } = plan;
  const belt = plan.beltAt(t);
  const run = ramp(t, plan.wake, plan.wake + 30);
  const j = flightNo(walk, t);
  const landed = t >= walk.land(j) ? j : j - 1;
  const since = j ? t - walk.land(Math.max(1, landed)) : 99;
  const come = EASE.outBack(ramp(t, 0, 26));
  const feet = j ? [[j - 1, 1], [j, soft(t, walk.land(j) - 16, walk.land(j))], [j - 2, 1 - soft(t, walk.take(j), walk.take(j) + 14)]].filter(([n, a]) => n >= 0 && a > 0) : [[0, 1]];
  const hits = [landed, landed - 1].filter((n) => n > 0).map((n) => ({ n, age: t - walk.land(n) })).filter(({ age }) => age < 30);
  const lower = treadAt(stairs, stairs.steps + 1.4);
  const post = page.isShort ? { x: 86, y: lower[1] - 4 } : { x: 112, y: lower[1] - 2 };
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}steel`} stops={STEEL} isDown /><Across id={`${id}wood`} stops={WOOD} isDown /><Across id={`${id}brass`} stops={BRASS} />
        <Across id={`${id}motor`} isDown stops={[[0, "#FFE08A"], [0.4, "#FFC53D"], [1, "#C4820A"]]} /><Across id={`${id}side`} isDown stops={[[0, "#C3CEE2"], [1, "#7E8DAE"]]} />
      </defs>
      <g transform={`translate(0 ${n1((1 - EASE.out(ramp(t, 0, 24))) * (H - page.near + 40))})`}>
        <StairsBack plan={plan} W={W} belt={belt} run={run} id={id} />
        <StepCounter {...post} k={k * 0.86} t={t} steps={Math.max(0, landed)} since={landed > 0 ? since : 99} />
        <StairsFront plan={plan} page={page} belt={belt} run={run} id={id} />
      </g>
      <g transform={`translate(${n1((1 - come) * -40)} 0) scale(1)`} opacity={soft(t, 0, 14)}>
        <Shelf plan={plan} thud={landed > 0 && landed < plan.down ? 2.5 * k * hump(since, 24) : 0} id={id} />
        <Thrower x={walk.spot(0, t)[0] - r - 22 * k} y={plan.shelf - 2} r={r} k={k} age={t - plan.throwAt} />
      </g>
      <path d={feet.map(([n, a]) => { const [x, y] = walk.spot(n, t); return ellipse(x + r * 0.16, y + r * 0.06, r * 1.16 * a, r * 0.32 * a); }).join("")} fill={INK} opacity="0.24" />
      {hits.map(({ n, age }) => { const [x, y] = walk.spot(n, t); const go = EASE.out(age / 30); return <path key={n} d={[-1, 1].map((s) => range(3).map((i) => ellipse(x + s * r * (1.05 + go * (0.45 + i * 0.22)), y - go * (4 + i * 9) * k, (9 - i * 2) * k * (1 - age / 40) * soft(age, 0, 7) + 0.1)).join("")).join("")} fill="#C4B59C" stroke={INK} strokeWidth={2 * k} opacity={(soft(age, 0, 5) * (1 - soft(age, 10, 30))).toFixed(3)} />; })}
      <g transform={`translate(${n1((1 - come) * -40)} 0)`} opacity={soft(t, 0, 14)}><Spring walk={walk} t={t} isLite={isLite} /></g>
    </Full>
  );
};

/* ------------------------------------------------------------------ BouncingMarbles */
const GLASS = [["#FF6B5E", "#C4161D", "#FFE08A"], ["#5B9BFF", "#1449A6", "#FFFFFF"], ["#FFCB45", "#C27A05", "#DD1F26"], ["#4CCB7C", "#13693A", "#F2FFB8"], ["#A871F7", "#54249B", "#FFB3DC"]] as const;
type Marble = { x: number; y: number; roll: number; n: number };
/** Glass marbles with a coloured twist inside that turns as they roll; every colour is one path. */
const Marbles: React.FC<{ list: Marble[]; r: number }> = ({ list, r }) => {
  const of = (c: number) => list.filter((m) => m.n % GLASS.length === c);
  const twist = (m: Marble) => { const [c, s] = [Math.cos(m.roll), Math.sin(m.roll)]; const at = (x: number, y: number) => `${n1(m.x + (x * c - y * s) * r)} ${n1(m.y + (x * s + y * c) * r)}`; return `M${at(-0.66, 0.1)}C${at(-0.2, -0.75)} ${at(0.2, 0.75)} ${at(0.66, -0.1)}C${at(0.3, 0.35)} ${at(-0.1, -0.35)} ${at(-0.66, 0.1)}Z`; };
  return (
    <g>
      {GLASS.map(([light], c) => <path key={c} d={of(c).map((m) => ellipse(m.x, m.y, r)).join("")} fill={light} stroke={INK} strokeWidth={r * 0.17} />)}
      {GLASS.map(([, dark], c) => <path key={c} d={of(c).map((m) => `M${n1(m.x + r * 0.93)} ${n1(m.y - r * 0.1)}A${n1(r * 0.94)} ${n1(r * 0.94)} 0 0 1 ${n1(m.x - r * 0.6)} ${n1(m.y + r * 0.72)}A${n1(r * 1.25)} ${n1(r * 1.25)} 0 0 0 ${n1(m.x + r * 0.93)} ${n1(m.y - r * 0.1)}Z`).join("")} fill={dark} />)}
      {GLASS.map(([, , band], c) => <path key={c} d={of(c).map(twist).join("")} fill={band} opacity="0.9" />)}
      <path d={list.map((m) => ellipse(m.x - r * 0.36, m.y - r * 0.42, r * 0.24, r * 0.17)).join("")} fill="#FFFFFF" />
      <path d={list.map((m) => ellipse(m.x + r * 0.42, m.y + r * 0.46, r * 0.11)).join("")} fill="#FFFFFF" opacity="0.7" />
    </g>
  );
};

const DRUMS = [["#DD1F26", "#8E1016", "#FF7A70"], ["#1F6FEB", "#134A9E", "#7FB0FF"], ["#FFC53D", "#C27A05", "#FFE9A3"], ["#22A05A", "#13693A", "#7FDDA0"], ["#9C5CF5", "#54249B", "#CDB0FF"]] as const;
/** A drum on a joint: the skin gives way and rings, the lamp on its stand answers, a screw with a scale sets the tilt. `foot` = how far below the skin its stand ends. */
const Drum: React.FC<{ x: number; y: number; k: number; tilt: number; since: number; n: number; foot: number; screw: number; id: string }> = ({ x, y, k, tilt, since, n, foot, screw, id }) => {
  const [mid, dark, light] = DRUMS[n % DRUMS.length];
  // the skin gives way once and comes back softly, before the next marble lands
  const deep = 10 * hump(Math.sqrt(since / EVERY), 1);
  const lit = hump(Math.sqrt(since / EVERY), 1);
  const [w, h] = [58, 40];
  const sag = 13; // half the height of the skin's oval
  const zigzag = range(9).map((i) => { const s = -1 + i * 0.25; const drop = sag * Math.sqrt(Math.max(0, 1 - s * s)); return `${n1(s * w * (i % 2 ? 0.93 : 1))} ${n1((i % 2 ? h - 5 : 9) + drop)}`; }).join("L");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="5">
      {/* stand, joint, scale and screw */}
      <path d={`M-7 52L-11 ${n1(foot)}H11L7 52Z`} fill={`url(#${id}steelx)`} /><path d={`M-34 ${n1(foot)}h68l-9 -14h-50Z`} fill="#5B6A89" />
      <path d="M-30 46A52 52 0 0 0 30 46L22 66A40 40 0 0 1 -22 66Z" fill="#F7F1E3" strokeWidth="4" /><path d={range(7).map((i) => { const a = Math.PI / 2 + (i - 3) * 0.2; return `M${n1(Math.cos(a) * 60)} ${n1(8 + Math.sin(a) * 60)}L${n1(Math.cos(a) * (i % 3 ? 54 : 50))} ${n1(8 + Math.sin(a) * (i % 3 ? 54 : 50))}`; }).join("")} strokeWidth="2.500" fill="none" />
      <g transform={`translate(0 86) rotate(${n1(screw * 360)})`}><circle r="13" fill={`url(#${id}brass)`} strokeWidth="4" /><path d="M-8 0H8" strokeWidth="4" /></g>
      <circle cx="25" cy="88" r="7" fill={interpolateColors(lit, [0, 1], ["#F2F4F8", "#FFE27A"])} strokeWidth="3.500" />{lit > 0 && <circle cx="25" cy="88" r={n1(11 + lit * 6)} fill="#FFC53D" stroke="none" opacity={lit * 0.45} />}
      <g transform={`rotate(${n1((tilt * 180) / Math.PI)})`}>
        <path d="M0 40V64" stroke="#DD1F26" strokeWidth="4.500" />
        <path d={`M${-w} 0L${-w * 0.93} ${h}Q0 ${h + sag * 1.9} ${w * 0.93} ${h}L${w} 0Z`} fill={mid} />
        <path d={`M${w * 0.42} ${sag}L${w * 0.4} ${h + sag * 0.8}Q${w * 0.8} ${h + 8} ${w * 0.93} ${h}L${w} 0Z`} fill={dark} stroke="none" opacity="0.75" /><path d={`M${-w * 0.8} ${sag * 0.7}L${-w * 0.75} ${h + sag * 0.4}`} stroke={light} strokeWidth="7" />
        <path d={`M${zigzag}`} fill="none" stroke={INK} strokeWidth="5.500" /><path d={`M${zigzag}`} fill="none" stroke="#FFFDF4" strokeWidth="2.600" />
        <path d={`M${-w * 0.95} ${h - 4}Q0 ${h + sag * 1.7} ${w * 0.95} ${h - 4}`} fill="none" stroke={INK} strokeWidth="11" /><path d={`M${-w * 0.95} ${h - 4}Q0 ${h + sag * 1.7} ${w * 0.95} ${h - 4}`} fill="none" stroke="#E8BB7E" strokeWidth="5" />
        <path d={ellipse(0, 0, w + 4, sag + 3)} fill="#E8BB7E" /><path d={ellipse(0, -1, w - 5, sag - 1)} fill="#FFFBEF" strokeWidth="3" />
        {deep > 0 && <path opacity={Math.min(1, deep / 4).toFixed(3)} d={`${ellipse(0, -1 + deep * 0.35, w * 0.6, sag * 0.55)}${ellipse(0, -1 + deep * 0.7, w * 0.3, sag * 0.28)}`} fill="#E4D9BC" stroke="#B9A77C" strokeWidth="2.500" />}
        <path d={`M${-w * 0.7} -4Q${-w * 0.35} -11 0 -11.500`} stroke="#FFFFFF" strokeWidth="3" fill="none" />
      </g>
    </g>
  );
};

/** Sizes of the course for a page: rail over the object, pole beside the words, drums in the lower page, lift at the right. */
const marblePlan = (page: Page) => {
  const { W, H, isShort, wordsLeft, wordsRight, near } = page;
  const r = isShort ? 25 : 18;
  const k = isShort ? 1 : 0.62;
  const side = Math.min(isShort ? 66 : 74, Math.max(46, wordsLeft / 2));
  const liftX = Math.min(W - 46, Math.max(W - 62, wordsRight + 40));
  const poleR = Math.min(side - r - 6, isShort ? 36 : 40);
  const outY = isShort ? near + 34 : near + r - 4;
  const g = isShort ? 2.7 : 1.35;
  const first = isShort ? near + 262 : H - 92;
  // a level drum gives back a jump of BOUNCE squared: each one stands lower by just that loss
  const lower = (first - r - outY) * (1 - BOUNCE ** 2);
  // on 16:9 there is no room for steps: the drums stand level and the jumps get smaller, so they stand closer and closer
  const shrink = range(5).map((i) => (1 - BOUNCE ** i) / (1 - BOUNCE));
  const fall = 10 * Math.sqrt((2 * (first - r - outY)) / g); // way to the first drum at 10 px per frame
  const pads = range(5).map((i): P => (isShort ? [212 + i * 158, first + i * lower] : [side + poleR + fall * (1 + 2 * BOUNCE * shrink[i]), first]));
  const floor = isShort ? H - 84 : H - 20;
  const court: Court = {
    queue: isShort ? 9 : 13, g, r, padHalf: 50 * k, pads,
    out: [side + poleR, outY],
    goal: isShort ? [liftX - 20, pads[4][1] - 74] : [pads[4][0] + 146, H - 92],
    tray: { x0: 10, y0: floor - (isShort ? 34 : 12), x1: isShort ? liftX - 40 : pads[4][0] + 122, y1: floor },
    rail: isShort ? { x0: side, y0: 352, x1: liftX - 34, y1: 312 } : { x0: side, y0: 190, x1: liftX - 30, y1: 150 },
    pole: { x: side, r: poleR, turns: isShort ? 4.25 : 3.25 },
    lift: { x: liftX, low: floor - 14, cup: isShort ? 96 : 84 },
  };
  return { ...page, r, k, side, liftX, floor, court, sim: buildCourt(court) };
};
type MarblePlan = ReturnType<typeof marblePlan>;
let marbleCache: { key: string; plan: MarblePlan } | undefined;
const marblePlanOf = (page: Page) => {
  const key = `${page.W} ${page.near} ${page.wordsLeft} ${page.wordsRight}`;
  if (marbleCache?.key !== key) marbleCache = { key, plan: marblePlan(page) };
  return marbleCache.plan;
};
/** A tube or wire: ink line, colour, light on top. */
const Rod: React.FC<{ d: string; w: number; fill: string; shine?: string; edge?: number }> = ({ d, w, fill, shine, edge = 7 }) => (
  <g fill="none"><path d={d} stroke={INK} strokeWidth={w + edge} /><path d={d} stroke={fill} strokeWidth={w} />{shine && <path d={d} stroke={shine} strokeWidth={w * 0.3} transform={`translate(${n1(-w * 0.16)} ${n1(-w * 0.2)})`} />}</g>
);

/** The rail over the object with its gate, and the garland under it that lights up when a marble makes it. `glad` = frames since the first success. */
const MarbleRail: React.FC<{ plan: MarblePlan; t: number; glad: number; id: string }> = ({ plan: { court: c, k, r }, t, glad, id }) => {
  const { x0, y0, x1, y1 } = c.rail;
  const y = (x: number) => mix(y0, y1, (x - x0) / (x1 - x0));
  const ties = range(Math.round((x1 - x0) / (62 * k))).map((i, _, all) => mix(x0 + 30 * k, x1 - 16 * k, i / (all.length - 1)));
  const bulbs = range(Math.round((x1 - x0) / (74 * k))).map((i, _, all) => { const s = (i + 0.5) / all.length; const x = mix(x0, x1, s); return { x, y: y(x) + (17 + 13 * Math.sin(s * all.length * 0.5 * Math.PI) ** 2) * k, c: i % DRUMS.length, lit: soft(glad, (1 - s) * 36, (1 - s) * 36 + 18) * (1 - 0.4 * soft(glad, 60, 100) * (0.5 + 0.5 * Math.sin(glad / 14 + i * 2.1))) }; });
  const bulb = (b: { x: number; y: number }) => `M${n1(b.x - 4 * k)} ${n1(b.y + 4 * k)}C${n1(b.x - 14 * k)} ${n1(b.y + 14 * k)} ${n1(b.x - 7 * k)} ${n1(b.y + 25 * k)} ${n1(b.x)} ${n1(b.y + 26 * k)}S${n1(b.x + 14 * k)} ${n1(b.y + 14 * k)} ${n1(b.x + 4 * k)} ${n1(b.y + 4 * k)}Z`;
  const cord = `M${n1(x0)} ${n1(y0 + 8 * k)}${bulbs.map((b) => `L${n1(b.x)} ${n1(b.y)}`).join("")}L${n1(x1)} ${n1(y1 + 8 * k)}`;
  const step = goneAt(t);
  return (
    <g>
      <Rod d={`M${n1(x0 - 4)} ${n1(y0 - 9 * k)}L${n1(x1)} ${n1(y1 - 9 * k)}`} w={3.5 * k} fill="#8FA0C2" edge={5 * k} />
      <path d={cord} fill="none" stroke="#24503A" strokeWidth={3.5 * k} />
      <path d={bulbs.map((b) => `M${n1(b.x - 4 * k)} ${n1(b.y - 3 * k)}h${n1(8 * k)}v${n1(7 * k)}h${n1(-8 * k)}Z`).join("")} fill="#24503A" stroke={INK} strokeWidth={2.4 * k} />
      {glad > 0 && bulbs.map((b, i) => b.lit > 0 && <path key={i} d={ellipse(b.x, b.y + 13 * k, 17 * k)} fill="#FFC53D" opacity={(0.32 * b.lit).toFixed(3)} />)}
      {DRUMS.map(([mid, dark, light], q) => <React.Fragment key={mid}>{bulbs.filter((b) => b.c === q).map((b) => <path key={b.x} d={bulb(b)} fill={b.lit > 0 ? interpolateColors(b.lit, [0, 1], [dark, light]) : dark} stroke={INK} strokeWidth={3 * k} />)}</React.Fragment>)}
      <path d={ties.map((x) => `M${n1(x - 3 * k)} ${n1(y(x) - 10 * k)}L${n1(x + 3 * k)} ${n1(y(x) + 4 * k)}`).join("")} stroke={INK} strokeWidth={7 * k} /><path d={ties.map((x) => `M${n1(x - 3 * k)} ${n1(y(x) - 10 * k)}L${n1(x + 3 * k)} ${n1(y(x) + 4 * k)}`).join("")} stroke="#C98A3E" strokeWidth={3.4 * k} />
      <Rod d={`M${n1(x0 - 4)} ${n1(y0 + 3 * k)}L${n1(x1)} ${n1(y1 + 3 * k)}`} w={5 * k} fill="#B7C3D8" shine="#FFFFFF" edge={5.5 * k} />
      {/* the star wheel at the gate lets one marble pass with every quarter turn */}
      <g transform={`translate(${n1(x0 + r * 1.02)} ${n1(y0 - r * 2.95)}) scale(${k.toFixed(3)})`} stroke={INK}>
        <path d="M-34 -6L-52 30" strokeWidth="9" /><path d="M-34 -6L-52 30" stroke="#8FA0C2" strokeWidth="4" /><path d="M-36 -8H0" strokeWidth="9" /><path d="M-36 -8H0" stroke="#8FA0C2" strokeWidth="4" />
        <g transform={`rotate(${n1(-step * 90 + 45)})`}><path d={`M${range(4).map((i) => { const a = (i * Math.PI) / 2; const at = (q: number, u: number) => `${n1(Math.cos(a + u) * q)} ${n1(Math.sin(a + u) * q)}`; return `${at(23, -0.16)}L${at(23, 0.16)}Q${at(5, Math.PI / 4)} `; }).join("")}${n1(Math.cos(-0.16) * 23)} ${n1(Math.sin(-0.16) * 23)}Z`} fill={`url(#${id}brass)`} strokeWidth="4" /></g>
        <circle r="5.500" fill="#DD1F26" strokeWidth="3.500" />
      </g>
    </g>
  );
};

/** The striped pole and the two wires that wind round it; `part` = what lies behind the marbles or in front of the pole. */
const MarblePole: React.FC<{ plan: MarblePlan; part: "back" | "front"; id: string }> = ({ plan: { court: c, sim, k, r, floor }, part, id }) => {
  const steps = 150;
  const track = range(steps + 1).map((i) => sim.slideAt((i / steps) * (SLIDE - 0.01)));
  const wire = (dy: number) => { let [d, isOn] = ["", false]; for (const p of track) { const mine = p.isBehind === (part === "back"); if (mine) d += `${isOn ? "L" : "M"}${n1(p.x)} ${n1(p.y + dy)}`; isOn = mine; } return d; };
  const top = c.rail.y0 - r * 3.6;
  const w = 8 * k;
  const stripes = range(Math.ceil((floor - top) / (44 * k))).map((i) => { const y = top + i * 44 * k; return poly([[c.pole.x - w, y + 18 * k], [c.pole.x + w, y], [c.pole.x + w, y + 20 * k], [c.pole.x - w, y + 38 * k]]); }).join("");
  if (part === "back") return (
    <g>
      <Rod d={wire(r * 0.5) + wire(r * 1.05)} w={4 * k} fill="#74839F" edge={4.5 * k} />
      <rect x={c.pole.x - w} y={top} width={w * 2} height={floor - top} fill="#FFFDF4" stroke={INK} strokeWidth={5 * k} /><path d={stripes} fill="#DD1F26" />
      <path d={`M${n1(c.pole.x + w * 0.62)} ${n1(top + 4)}V${n1(floor)}`} stroke={INK} strokeWidth={w * 0.62} opacity="0.2" /><path d={`M${n1(c.pole.x - w * 0.5)} ${n1(top + 4)}V${n1(floor)}`} stroke="#FFFFFF" strokeWidth={w * 0.3} opacity="0.8" />
      <circle cx={c.pole.x} cy={top - 8 * k} r={15 * k} fill={`url(#${id}brass)`} stroke={INK} strokeWidth={5 * k} /><circle cx={c.pole.x - 5 * k} cy={top - 13 * k} r={4 * k} fill="#FFFBE6" />
    </g>
  );
  const [ex, ey] = c.out;
  return <Rod d={`${wire(r * 0.5)}${wire(r * 1.05)}M${n1(ex - 14 * k)} ${n1(ey + r * 1.05)}H${n1(ex + 16 * k)}`} w={4.5 * k} fill="#C6D1E3" shine="#FFFFFF" edge={5 * k} />;
};

/** The lift: a chain with cups between two posts. Behind the marbles the tower, in front of them the cups. */
const MarbleLift: React.FC<{ plan: MarblePlan; t: number; part: "back" | "front"; glad: number }> = ({ plan: { court: c, k, r, floor, liftX: x, isShort }, t, part, glad }) => {
  const top = c.rail.y1 - r;
  const shift = goneAt(t) * c.lift.cup;
  const cups = range(Math.ceil((c.lift.low - top) / c.lift.cup) + 2).map((i) => top + i * c.lift.cup - (shift % c.lift.cup)).filter((y) => y > top - 8 && y < c.lift.low + 40);
  const half = r * 1.12 + 6 * k;
  const head = top - r * 1.5;
  if (part === "front") return (
    <g>
      <path d={cups.map((y) => `M${n1(x - r * 1.12)} ${n1(y + r * 0.1)}Q${n1(x - r * 0.9)} ${n1(y + r * 1.35)} ${n1(x)} ${n1(y + r * 1.35)}T${n1(x + r * 1.12)} ${n1(y + r * 0.1)}Q${n1(x)} ${n1(y + r * 0.86)} ${n1(x - r * 1.12)} ${n1(y + r * 0.1)}Z`).join("")} fill="#FFC53D" stroke={INK} strokeWidth={4.5 * k} />
      <path d={cups.map((y) => `M${n1(x - r * 0.72)} ${n1(y + r * 0.82)}Q${n1(x - r * 0.4)} ${n1(y + r * 1.14)} ${n1(x)} ${n1(y + r * 1.16)}`).join("")} fill="none" stroke="#FFF3C9" strokeWidth={3.4 * k} />
    </g>
  );
  const star = range(10).map((i): P => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const q = (i % 2 ? 11 : 25) * k; return [Math.cos(a) * q, Math.sin(a) * q]; });
  return (
    <g>
      <path d={`M${n1(x)} ${n1(head)}V${n1(floor)}`} stroke={INK} strokeWidth={12 * k} /><path d={`M${n1(x)} ${n1(head)}V${n1(floor)}`} stroke="#A9B6CE" strokeWidth={6 * k} strokeDasharray={`${n1(9 * k)} ${n1(5 * k)}`} strokeDashoffset={n1(shift)} />
      <path d={range(Math.floor((floor - head) / (118 * k))).map((i) => `M${n1(x - half)} ${n1(head + (60 + i * 118) * k)}h${n1(half * 2)}`).join("")} stroke={INK} strokeWidth={9 * k} /><path d={range(Math.floor((floor - head) / (118 * k))).map((i) => `M${n1(x - half)} ${n1(head + (60 + i * 118) * k)}h${n1(half * 2)}`).join("")} stroke="#6FA3F7" strokeWidth={4 * k} />
      <Rod d={`M${n1(x + half)} ${n1(head)}V${n1(floor)}`} w={8 * k} fill="#1F6FEB" shine="#A9C8FF" edge={6 * k} /><Rod d={`M${n1(x - half)} ${n1(top + r * 1.9)}V${n1(floor)}`} w={8 * k} fill="#1F6FEB" shine="#A9C8FF" edge={6 * k} />
      <g transform={`translate(${n1(x)} ${n1(head)})`} stroke={INK}>
        <path d={`M${n1(-half - 8 * k)} ${n1(4 * k)}Q0 ${n1(-52 * k)} ${n1(half + 8 * k)} ${n1(4 * k)}Z`} fill="#DD1F26" strokeWidth={5 * k} /><path d={`M${n1(-half * 0.6)} ${n1(-11 * k)}Q${n1(-half * 0.2)} ${n1(-22 * k)} ${n1(half * 0.2)} ${n1(-21 * k)}`} fill="none" stroke="#FF9A92" strokeWidth={4 * k} />
        {isShort && <g transform={`translate(0 ${n1(-42 * k)}) rotate(${n1(glad > 0 ? 72 * EASE.inOut(ramp(glad, 0, 40)) + Math.sin(glad * 0.09) * 7 : 0)})`}>{glad > 0 && <circle r={n1(34 * k)} fill="#FFC53D" stroke="none" opacity={(0.35 * soft(glad, 0, 24)).toFixed(3)} />}<path d={poly(star)} fill={interpolateColors(glad, [0, 24], ["#E3E9F5", "#FFE27A"])} strokeWidth={4 * k} /></g>}
      </g>
    </g>
  );
};

/** The board that keeps count: two crosses, a tick, then a tick for every marble that makes it. */
const TryBoard: React.FC<{ x: number; y: number; k: number; marks: { isIn: boolean; age: number }[]; more: number; isWide: boolean }> = ({ x, y, k, marks, more, isWide }) => {
  const cell = (i: number): P => (isWide ? [-92 + i * 92, 22] : [0, -52 + i * 60]);
  const [w, h, top] = isWide ? [146, 74, -46] : [54, 142, -128];
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK}>
      <path d={`M-20 ${h}L-34 ${h + (isWide ? 34 : 86)}M20 ${h}L34 ${h + (isWide ? 34 : 86)}`} strokeWidth="15" /><path d={`M-20 ${h}L-34 ${h + (isWide ? 34 : 86)}M20 ${h}L34 ${h + (isWide ? 34 : 86)}`} stroke="#C98A3E" strokeWidth="7" />
      <rect x={-w - 9} y={top - 9} width={w * 2 + 18} height={h - top + 18} rx="8" fill="#C98A3E" strokeWidth="5" /><path d={`M${-w - 2} ${top - 4}h${w * 1.7}`} stroke="#F0C98E" strokeWidth="3" />
      <rect x={-w} y={top} width={w * 2} height={h - top} fill="#24503A" strokeWidth="4" />
      <path d={`M${-w + 12} ${h - 12}q40 -9 ${w} -3M${-w + 20} ${top + 46}q22 -5 44 0`} stroke="#FFFFFF" strokeWidth="7" opacity="0.1" fill="none" />
      <text x="0" y={top + 32} fontSize={isWide ? 34 : 30} letterSpacing="1.500" fill="#FFFDF4" {...LETTERS}>{isWide ? "VERSUCHE" : "VERSUCH"}</text>
      {range(3).map((i) => {
        const [cx, cy] = cell(i);
        const mark = marks[i];
        const s = mark ? EASE.outBack(ramp(mark.age, 0, 12)) : 0;
        return (
          <g key={i} transform={`translate(${cx} ${cy})`} fill="none">
            <text x="-26" y="14" fontSize="42" fill="#FFFDF4" {...LETTERS}>{i + 1}</text><rect x="-4" y="-20" width="42" height="42" rx="5" stroke="#FFFDF4" strokeWidth="3" strokeDasharray="60 3 20 2" />
            {mark && <g transform={`translate(17 1) scale(${s.toFixed(3)})`}><path d={mark.isIn ? "M-16 0Q-8 8 -5 14Q6 -12 24 -24" : "M-14 -14Q2 0 14 15M14 -15Q0 0 -14 14"} stroke={mark.isIn ? "#7FF0A4" : "#FF7A70"} strokeWidth="8" /></g>}
          </g>
        );
      })}
      {more > 0 && !isWide && <text opacity={soft(more, 1, 1.6).toFixed(3)} x="0" y={h - 4} fontSize="22" fill="#7FF0A4" {...LETTERS}>+ {Math.floor(more)}</text>}
    </g>
  );
};

/** Missed? A turn of the screw and once more: marbles jump over tuned drums, the third one makes it, then they all do. */
const MARBLE_PACE = 0.72; // the marbles are filmed in slow motion
export const MarbleCourt: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: time, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  const t = time * MARBLE_PACE;
  if (!isOn) return null;
  const plan = marblePlanOf(pageOf(zone, W, H));
  const { court: c, sim, r, k, floor, liftX, isShort } = plan;
  const list = range(isLite ? 45 : 80).map((n) => ({ n, at: sim.marbleAt(n, t) })).filter((m) => m.at).map(({ n, at }) => ({ n, ...at! }));
  const layer = (name: string) => list.filter((m) => m.layer === name);
  const rise = 1 - EASE.outBack(ramp(time, 2, 34));
  const hang = EASE.outBack(ramp(time, 0, 28));
  const glad = t - sim.good.end;
  const late = releaseOf(4) - releaseOf(3);
  const marks = [0, 1, 2].map((n) => { const run = sim.run(n); const at = n < 2 ? run.knocks[0].t : run.end; return { isIn: run.isIn, age: t - at }; }).filter((m) => m.age >= 0);
  const knocks = [0, 1].flatMap((n) => sim.run(n).knocks).map((q) => ({ ...q, age: t - q.t })).filter((q) => q.age >= 0 && q.age < 14);
  const loop = sim.good.arcs[HOOP + 1];
  const peak = -loop.vy / c.g;
  const hoop = { x: loop.x + loop.vx * peak, y: loop.y + loop.vy * peak + (c.g * peak * peak) / 2, rx: 17 * k, ry: isShort ? 62 : 33 };
  const through = glad + (sim.good.end - loop.t - peak); // since the first marble went through the ring
  const pass = through < 0 ? 0 : (through % late) / late; // each marble through the ring lets it glow once
  const lit = hump(Math.sqrt(pass), 1);
  const ring = (isFront: boolean) => `M${n1(hoop.x)} ${n1(hoop.y - hoop.ry)}A${n1(hoop.rx)} ${n1(hoop.ry)} 0 0 ${isFront ? 0 : 1} ${n1(hoop.x)} ${n1(hoop.y + hoop.ry)}`;
  const hoopDots = (isFront: boolean) => range(6).map((i) => { const a = Math.PI * ((i + 0.5) / 6) + (isFront ? Math.PI : 0) - Math.PI / 2; return ellipse(hoop.x + Math.cos(a) * hoop.rx, hoop.y + Math.sin(a) * hoop.ry, 3.2 * k); }).join("");
  const trails = [0, 1, 2].map((n) => { const run = sim.run(n); const gone = t - (run.roll?.t ?? run.end); return { n, isIn: run.isIn, seen: 1 - ramp(gone, 18, 40), dots: gone < 40 ? sim.dots(n, t - 4) : [], from: releaseOf(n) + SLIDE }; }).filter((q) => q.dots.length);
  const funnel = { x: c.goal[0], y: c.goal[1] + r * 0.6, w: isShort ? 58 : 54 };
  const tray = (x: number) => mix(c.tray.y0, c.tray.y1, (x - c.tray.x0) / (c.tray.x1 - c.tray.x0));
  const trayEnd = c.tray.x1 + (isShort ? 6 : 14);
  const drop = rise * (H - plan.near + 60);
  const board = isShort ? { x: 70, y: H - 288, k: 0.98 } : { x: (funnel.x + liftX) / 2 + 40, y: H - 122, k: 1.05 };
  const waves = c.pads.map(([x, y], i) => ({ x, y, since: sim.sinceHit(i, t), i })).filter((q) => q.since < 13);
  return (
    <Full opacity={seen}>
      <defs><Across id={`${id}steelx`} stops={STEEL} /><Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}wood`} stops={WOOD} isDown /></defs>
      <g transform={`translate(0 ${n1((1 - hang) * -160)})`} opacity={soft(time, 0, 16)}><MarbleRail plan={plan} t={t} glad={glad} id={id} /></g>
      <g transform={`translate(0 ${n1((1 - hang) * 200)})`} opacity={soft(time, 0, 16)}>
        <Marbles list={layer("behind")} r={r} />
        <MarblePole plan={plan} part="back" id={id} />
        <MarbleLift plan={plan} t={t} part="back" glad={glad} />
        <MarblePole plan={plan} part="front" id={id} />
        <Marbles list={layer("cup")} r={r} />
        <MarbleLift plan={plan} t={t} part="front" glad={glad} />
      </g>
      <g transform={`translate(0 ${n1(drop)})`}>
        {/* back wall of the tray, then what stands in it */}
        <path d={poly([[-20, tray(0) - 30 * k], [trayEnd, floor - 30 * k], [trayEnd, floor + 8], [-20, tray(0) + 8]])} fill="#A66C30" stroke={INK} strokeWidth={5 * k} /><path d={`M-20 ${n1(tray(0) - 25 * k)}L${n1(trayEnd)} ${n1(floor - 25 * k)}`} stroke="#D9A867" strokeWidth={4 * k} />
        <path d={ring(false)} fill="none" stroke={INK} strokeWidth={13 * k} /><path d={ring(false)} fill="none" stroke="#A8141A" strokeWidth={7 * k} /><path d={hoopDots(false)} fill={interpolateColors(lit, [0, 1], ["#E9C9C4", "#FFE27A"])} />
        <Rod d={`M${n1(hoop.x)} ${n1(hoop.y + hoop.ry + 5)}V${n1(floor - 4)}`} w={7 * k} fill="#8FA0C2" shine="#FFFFFF" edge={6 * k} />
        {c.pads.map(([x, y], i) => <Drum key={i} x={x} y={y} k={k} tilt={sim.tiltAt(i, t)} since={sim.sinceHit(i, t)} n={i} foot={(tray(x) - y + 2) / k} screw={sim.tiltAt(i, t) * 14} id={id} />)}
        <TryBoard {...board} marks={marks} more={glad < late ? 0 : glad / late} isWide={!isShort} />
      </g>
      {trails.map((q) => <path key={q.n} d={q.dots.map(([x, y], i) => ellipse(x, y, 4.2 * k * soft(t - 4 - q.from - i * 3, 0, 6) + 0.05)).join("")} fill={q.isIn ? "#22A05A" : "#DD1F26"} opacity={q.seen * 0.8} />)}
      {waves.map((q) => <path key={q.i} d={[-1, 1].map((s) => range(2).map((n) => { const a = 62 + n * 13 + q.since * 2.6; return `M${n1(q.x + s * a * k)} ${n1(q.y - 24 * k)}Q${n1(q.x + s * (a + 11) * k)} ${n1(q.y - 6 * k)} ${n1(q.x + s * a * k)} ${n1(q.y + 12 * k)}`; }).join("")).join("")} fill="none" stroke={DRUMS[q.i][0]} strokeWidth={n1(5 * k * hump(Math.sqrt(q.since / 13), 1))} />)}
      <Marbles list={layer("front")} r={r} />
      {knocks.map((q, i) => <path key={i} d={[-1, 1].map((s) => range(3).map((n) => ellipse(q.x + s * (14 + q.age * (2 + n)) * k, q.y + r - (3 + n * 6 * Math.sin((q.age / 14) * Math.PI)) * k, (8 - n * 2) * k * (1 - q.age / 14) * soft(q.age, 0, 3) + 0.05)).join("")).join("")} opacity={(soft(q.age, 0, 2) * (1 - soft(q.age, 8, 14))).toFixed(3)} fill="#E2C79C" stroke={INK} strokeWidth={1.8 * k} />)}
      <g transform={`translate(0 ${n1(drop)})`}>
        <path d={ring(true)} fill="none" stroke={INK} strokeWidth={14 * k} /><path d={ring(true)} fill="none" stroke="#DD1F26" strokeWidth={8 * k} /><path d={hoopDots(true)} fill={interpolateColors(lit, [0, 1], ["#FFFFFF", "#FFE27A"])} stroke={INK} strokeWidth={1.4 * k} />
        {lit > 0 && <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const [p, q] = [1.16, 1.16 + 0.26 * pass + 0.1]; return `M${n1(hoop.x + Math.cos(a) * (hoop.rx * p + 12 * k))} ${n1(hoop.y + Math.sin(a) * hoop.ry * p)}L${n1(hoop.x + Math.cos(a) * (hoop.rx * q + 24 * k))} ${n1(hoop.y + Math.sin(a) * hoop.ry * q)}`; }).join("")} stroke="#E08A12" strokeWidth={n1(6 * k * lit)} fill="none" />}
        {/* front of the tray: arrows show that a miss only goes back to the start */}
        <path d={poly([[-20, tray(0) - 9 * k], [trayEnd, floor - 9 * k], [trayEnd, H + 20], [-20, H + 20]])} fill={`url(#${id}wood)`} stroke={INK} strokeWidth={5.5 * k} />
        <path d={`M-20 ${n1(tray(0) - 2 * k)}L${n1(trayEnd - 6)} ${n1(floor - 2 * k)}`} stroke="#F8DDB0" strokeWidth={3.6 * k} />
        {isShort && <><path d={range(12).map((i) => { const x = mix(20, trayEnd - 160, pick(i, "mgx")); const y = mix(tray(x) + 14, H - 8, pick(i, "mgy")); return `M${n1(x)} ${n1(y)}q50 ${n1(-4 + pick(i, "mgs") * 6)} ${n1(mix(70, 150, pick(i, "mgl")))} 3`; }).join("")} stroke="#9A602A" strokeWidth="2.600" fill="none" />
          <path d={range(6).map((i) => { const x = 118 + i * 154; const y = tray(x) + 46; return `M${x} ${n1(y - 9)}h34v-12l30 21l-30 21v-12h-34Z`; }).join("")} fill="#8A5A26" stroke="#6E431A" strokeWidth="3" /><path d={range(6).map((i) => { const x = 118 + i * 154; const y = tray(x) + 46; return `M${x + 2} ${n1(y + 12)}h34v10l28 -19`; }).join("")} fill="none" stroke="#F0C98E" strokeWidth="2.500" /></>}
        {/* the funnel at the end feeds the lift */}
        <path d={`M${n1(funnel.x - funnel.w)} ${n1(funnel.y)}L${n1(funnel.x - funnel.w * 0.62)} ${n1(funnel.y + 62 * k)}V${n1(H + 20)}H${n1(isShort ? W + 20 : funnel.x + funnel.w * 0.62)}V${n1(funnel.y + 62 * k)}L${n1(isShort ? W + 20 : funnel.x + funnel.w)} ${n1(funnel.y)}Z`} fill="#1F6FEB" stroke={INK} strokeWidth={5.5 * k} />
        <path d={`M${n1(funnel.x - funnel.w * 0.8)} ${n1(funnel.y + 12 * k)}L${n1(funnel.x - funnel.w * 0.5)} ${n1(funnel.y + 60 * k)}V${n1(H)}`} stroke="#7FB0FF" strokeWidth={6 * k} fill="none" />
        <path d={`M${n1(funnel.x - funnel.w * 1.08)} ${n1(funnel.y)}H${n1(isShort ? W + 20 : funnel.x + funnel.w * 1.08)}`} stroke={INK} strokeWidth={17 * k} /><path d={`M${n1(funnel.x - funnel.w * 1.08)} ${n1(funnel.y)}H${n1(isShort ? W + 20 : funnel.x + funnel.w * 1.08)}`} stroke="#6FA3F7" strokeWidth={9 * k} />
        <g transform={`translate(${n1(isShort ? (funnel.x - funnel.w * 0.62 + W) / 2 + 4 : funnel.x)} ${n1(funnel.y + (isShort ? 118 : 58) * k)}) scale(${n1(isShort ? 1 : 0.7)})`}><circle r="31" fill="#FFFDF4" stroke={INK} strokeWidth="5" /><text y="10" fontSize="28" fill="#1554C0" {...LETTERS}>ZIEL</text></g>
        {!isShort && <><path d={poly([[funnel.x + funnel.w * 0.62, H - 34], [liftX + 60, H - 22], [liftX + 60, H + 20], [funnel.x + funnel.w * 0.62, H + 20]])} fill={`url(#${id}wood)`} stroke={INK} strokeWidth={5.5 * k} /></>}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ Gyroscope */
/** Rings round the object: outer radius, how thick and how broad, on the object's board. */
const RINGS = [{ r: 105, thick: 5, wide: 11, tones: ["#FFD766", "#C98715", "#F5BC38", "#8D5A0C"] }, { r: 95.500, thick: 4.500, wide: 9, tones: ["#D5DEEC", "#8896B4", "#B7C3D8", "#5B6A89"] }, { r: 87, thick: 4, wide: 8, tones: ["#7FB0FF", "#1F6FEB", "#3F83F0", "#134A9E"] }] as const;
const MIDDLE = { x: 100, y: 97 };
/** Three rings that hang in each other tumble round the object; their back halves lie behind it, the front halves before it. */
export const GyroRings: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const rings = ringsAt(t);
  const half = (isFront: boolean) => RINGS.map(({ r, thick, wide, tones }, i) => {
    const grow = EASE.outBack(ramp(t, 2 + i * 5, 30 + i * 5));
    if (grow <= 0) return null;
    const { band, face, middle, ticks, at } = bandOf(rings[i], r, thick, wide, isFront, isLite ? 24 : 40);
    const { u, v, n } = rings[i];
    // a ring that lies in the plane of the page has no front and no back: there both halves have the same colour
    const deep = soft(Math.hypot(u[2], v[2]), 0.02, 0.42);
    const tone = (front: string, back: string) => interpolateColors(isFront ? 0.5 + deep / 2 : 0.5 - deep / 2, [0, 1], [back, front]);
    const [bright, dull] = [tone(tones[0], tones[1]), tone(tones[2], tones[3])];
    const before = (z: number) => soft(z, -0.09, 0.09); // from behind the other rings to before them
    // the axle on which the ring hangs in the next one, and the brass weight that puts it out of balance
    const pins = [1, -1].map((s) => ({ x: u[0] * s * r, y: -u[1] * s * r, near: i === 0 ? 1 : before(u[2] * s) })).filter((q) => (isFront ? q.near > 0 : q.near < 1));
    const heavy = at(Math.PI / 2, r - thick / 2, 0);
    const near = before(v[2]);
    const isHeavyHere = i > 0 && (isFront ? near > 0 : near < 1);
    const tilt = discOf([n[0], n[1], n[2]], 0);
    return (
      <g key={i} transform={`translate(${MIDDLE.x} ${MIDDLE.y}) scale(${grow.toFixed(3)})`} stroke={INK} strokeWidth="2">
        <path d={poly(band)} fill={dull} />
        <path d={open(middle)} fill="none" stroke={bright} strokeWidth="1.700" />
        <path d={ticks.map((q) => open(q)).join("")} strokeWidth=".9" fill="none" opacity={(0.62 + (isFront ? 0.18 : -0.17) * deep).toFixed(3)} />
        <path d={poly(face)} fill={bright} strokeWidth="1.700" />
        {pins.map(({ x, y, near: shown }, side) => <g key={side} opacity={isFront ? shown.toFixed(3) : 1}><circle cx={n1(x)} cy={n1(y)} r="5" fill="#DD1F26" /><path d={`M${n1(x - 2.200)} ${n1(y)}h4.400`} strokeWidth="1.500" /><circle cx={n1(x - 1.500)} cy={n1(y - 2)} r="1.100" fill="#FFB8B0" stroke="none" /></g>)}
        {isHeavyHere && <g opacity={isFront ? near.toFixed(3) : 1} transform={`translate(${n1(heavy[0])} ${n1(heavy[1])}) rotate(${n1(tilt.angle)})`}><rect x="-7" y="-5.500" width="14" height="11" rx="2.500" fill="#FFC53D" /><path d="M-4 -2.500h6" stroke="#FFF3C9" strokeWidth="1.600" /></g>}
      </g>
    );
  });
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>{half(false)}</OnObject>
      <OnObject size={size} opacity={seen}>{half(true)}</OnObject>
    </>
  );
};

const PITCH = 0.25; // the camera looks down on the bench by 14 degrees
const flat = ([x, y, z]: V): P => [x, -(y * Math.cos(PITCH) - z * Math.sin(PITCH))];
const add = (a: V, b: V, s: number): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
/** The toy itself, 0, 0 = tip of the tower. In pixels at scale 1: wheel 86, its cage 101, the axle reaches 246. */
const TOY = { wheel: 128, r: 86, cage: 101, end: 246 };
const Toy: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const { axis, round } = axisAt(t);
  const spin = spinAt(t);
  const wheel = wheelAt(t);
  const disc = discOf(axis, PITCH);
  const p = (s: number) => flat(add([0, 0, 0], axis, s));
  // the cage: a ring that holds the axle, it stands upright and does not spin
  const side: V = [Math.sin(round), 0, -Math.cos(round)];
  const up: V = [axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0]];
  const cage = range(49).map((i) => { const a = (i / 48) * Math.PI * 2; const v = add(add([0, 0, 0], axis, TOY.wheel + Math.cos(a) * TOY.cage), up, Math.sin(a) * TOY.cage); return { at: flat(v), z: v[2] - axis[2] * TOY.wheel }; });
  const hoop = range(49).map((i) => { const a = (i / 48) * Math.PI * 2; const v = add(add([0, 0, 0], axis, TOY.wheel), add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], up, Math.sin(a)), TOY.cage); return { at: flat(v), z: v[2] - axis[2] * TOY.wheel }; });
  const part = (list: typeof cage, isFront: boolean) => { let [d, isOnLine] = ["", false]; for (const q of list) { const mine = q.z >= 0 === isFront; if (mine) d += `${isOnLine ? "L" : "M"}${n1(q.at[0])} ${n1(q.at[1])}`; isOnLine = mine; } return d; };
  // blue tube: bright where it is near, dull where it is far, one colour as long as the ring lies in the plane of the page
  const tube = (list: typeof cage, isFront: boolean) => {
    const deep = soft(Math.max(...list.map((q) => q.z)) / TOY.cage, 0.02, 0.4);
    const to = isFront ? 0.5 + deep / 2 : 0.5 - deep / 2;
    return <Rod d={part(list, isFront)} w={7} fill={interpolateColors(to, [0, 1], ["#1554C0", "#1F6FEB"])} shine={interpolateColors(to, [0, 1], ["#1554C0", "#A9C8FF"])} edge={6} />;
  };
  const face = disc.facing >= 0 ? 1 : -1;
  const [near, far] = [p(TOY.wheel + face * 13), p(TOY.wheel - face * 13)];
  const long: P = [Math.cos((disc.angle * Math.PI) / 180) * TOY.r, Math.sin((disc.angle * Math.PI) / 180) * TOY.r]; // half the long axis of its oval
  const onDisc = (a: number, q: number) => { const v = add(add(add([0, 0, 0], axis, TOY.wheel + face * 13), side, Math.cos(a) * q), up, Math.sin(a) * q); return flat(v); };
  const wedge = (i: number, n: number, wide: number, r0: number, r1: number) => { const a = wheel + (i / n) * Math.PI * 2; return poly([onDisc(a, r0), onDisc(a, r1), onDisc(a + wide / 2, r1), onDisc(a + wide, r1), onDisc(a + wide, r0)]); };
  const blur = ramp(spin, 0.15, 0.7);
  const isToUs = axis[2] > 0;
  const rod = (a: number, b: number) => { const [q, w] = [p(a), p(b)]; return `M${n1(q[0])} ${n1(q[1])}L${n1(w[0])} ${n1(w[1])}`; };
  const outer = <g><Rod d={rod(TOY.wheel + 13, TOY.end - 8)} w={8} fill="#C6D1E3" shine="#FFFFFF" edge={6} /><circle cx={n1(p(TOY.end)[0])} cy={n1(p(TOY.end)[1])} r="13" fill="#DD1F26" stroke={INK} strokeWidth="5" /><circle cx={n1(p(TOY.end)[0] - 4)} cy={n1(p(TOY.end)[1] - 5)} r="3.500" fill="#FFB8B0" /></g>;
  const inner = <Rod d={rod(6, TOY.wheel - 13)} w={8} fill="#C6D1E3" shine="#FFFFFF" edge={6} />;
  return (
    <g>
      {tube(cage, false)}{tube(hoop, false)}
      {isToUs ? inner : outer}
      <path d={`${discPath(disc, TOY.r, ...far)}`} fill="#8D5A0C" stroke={INK} strokeWidth="6" />
      {/* the rim between both faces */}
      <path d={poly([[near[0] + long[0], near[1] + long[1]], [near[0] - long[0], near[1] - long[1]], [far[0] - long[0], far[1] - long[1]], [far[0] + long[0], far[1] + long[1]]])} fill="#C98715" stroke={INK} strokeWidth="5" />
      <path d={discPath(disc, TOY.r, ...near)} fill={`url(#${id}wheel)`} stroke={INK} strokeWidth="5" />
      <path d={discPath(disc, TOY.r * 0.8, ...near)} fill="#9A6A14" stroke={INK} strokeWidth="3" />
      <path d={range(6).map((i) => wedge(i, 6, 0.46, 16, TOY.r * 0.79)).join("")} fill="#F2B632" opacity={n1(1 - blur * 0.72)} stroke={INK} strokeWidth={n1(3 * (1 - blur))} />
      <path d={range(2).map((i) => wedge(i, 2, 0.7, TOY.r * 0.8, TOY.r * 0.985)).join("")} fill="#DD1F26" opacity={n1(1 - blur * 0.55)} />
      {blur > 0 && <path d={[0.34, 0.5, 0.66].map((q) => discPath(disc, TOY.r * q, ...near)).join("")} fill="none" stroke="#FFE9A3" strokeWidth="2.500" opacity={0.7 * blur} />}
      {/* light stands still on a wheel that spins */}
      <path d={[-0.62, 2.52].map((a) => poly([onDisc(a, 20), ...range(5).map((i) => onDisc(a + i * 0.09, TOY.r * 0.96)), onDisc(a + 0.36, 20)])).join("")} fill="#FFFFFF" opacity="0.42" />
      <path d={discPath(disc, 15, ...near)} fill="#E8EEF8" stroke={INK} strokeWidth="4" />
      {isToUs ? outer : inner}
      {tube(cage, true)}{tube(hoop, true)}
      <circle r="8" fill="#FFC53D" stroke={INK} strokeWidth="4" />
    </g>
  );
};

/** Where the test stand has its parts: two posts beside the words carry the rings, the toy stands on the bench. */
const gyroPlan = (page: Page) => {
  const { W, H, isShort, object, wordsLeft, wordsRight, near } = page;
  const k = isShort ? 1.1 : 0.42;
  const left = isShort ? Math.max(34, Math.min(56, wordsLeft / 2)) : Math.max(60, wordsLeft - 46);
  const right = isShort ? W - left : Math.min(W - 200, wordsRight + 34);
  const unit = object.size / 200;
  const bench = isShort ? H - 128 : H - 66;
  const x = isShort ? W / 2 : W - 122;
  return { k, left, right, axle: object.y + MIDDLE.y * unit, reach: RINGS[0].r * unit, middle: object.x + object.size / 2, bench, tip: { x, y: isShort ? near + 276 : bench - 98 }, arm: isShort ? near + 26 : bench - 222, W, H, isShort, near };
};
type GyroPlan = ReturnType<typeof gyroPlan>;

/** Dial of the wheel's speed and the switch from calm to storm. 0, 0 = middle of its foot. */
const GyroPanel: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const needle = -120 + 218 * spinAt(t) + Math.sin(t * 0.13) * 1.4 * spinAt(t);
  const lever = slide(t, STORM - 14, STORM + 12, -34, 34);
  const on = soft(t, STORM - 4, STORM + 14);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK}>
      <path d={ellipse(6, 2, 92, 13)} fill={INK} opacity="0.2" stroke="none" />
      <path d="M-78 0L-66 -196Q-64 -206 -54 -206H54Q64 -206 66 -196L78 0Z" fill="#22A05A" strokeWidth="6" /><path d="M44 -200Q57 -204 59 -193L71 -4H50Z" fill="#13693A" stroke="none" /><path d="M-57 -188L-67 -16" stroke="#7FDDA0" strokeWidth="5" />
      <circle cy="-138" r="56" fill={`#F7F1E3`} strokeWidth="6" /><circle cy="-138" r="47" fill="none" strokeWidth="1.500" />
      <path d={range(9).map((i) => { const a = ((-120 + i * 30) * Math.PI) / 180; return `M${n1(Math.sin(a) * 45)} ${n1(-138 - Math.cos(a) * 45)}L${n1(Math.sin(a) * (i % 2 ? 38 : 34))} ${n1(-138 - Math.cos(a) * (i % 2 ? 38 : 34))}`; }).join("")} strokeWidth="3.500" />
      <path d={`M${n1(Math.sin(1.05) * 41)} ${n1(-138 - Math.cos(1.05) * 41)}A41 41 0 0 1 ${n1(Math.sin(2.09) * 41)} ${n1(-138 - Math.cos(2.09) * 41)}`} fill="none" stroke="#DD1F26" strokeWidth="7" />
      <text y="-108" fontSize="17" fill={INK} {...LETTERS}>U/MIN</text>
      <path d="M-4 -128L0 -178L4 -128Z" fill="#DD1F26" strokeWidth="2.500" transform={`rotate(${n1(needle)} 0 -138)`} /><circle cy="-138" r="7" fill={INK} />
      <rect x="-54" y="-70" width="108" height="26" rx="5" fill="#0C3A22" strokeWidth="4" />
      <g transform={`translate(0 -56) rotate(${n1(lever)})`}><path d="M0 0V-26" strokeWidth="12" transform="scale(1 -1)" /><path d="M0 2V22" stroke="#D5DEEC" strokeWidth="5" /><circle cy="32" r="11" fill={interpolateColors(on, [0, 1], ["#FFC53D", "#FF5B52"])} strokeWidth="4.500" /></g>
      <text x="-37" y="-51" fontSize="17" fill={interpolateColors(on, [0, 1], ["#FFFFFF", "#7FA892"])} {...LETTERS}>RUHE</text><text x="34" y="-51" fontSize="17" fill={interpolateColors(on, [0, 1], ["#7FA892", "#FFC53D"])} {...LETTERS}>STURM</text>
    </g>
  );
};

/** Keep your balance: a falling weight spins up a gyroscope, it walks round its tower and survives a knock, while a storm of rings tumbles round the object. */
export const GyroStand: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const plan: GyroPlan = gyroPlan(pageOf(zone, W, H));
  const { k, left, right, axle, reach, middle, bench, tip, arm, isShort } = plan;
  const come = 1 - EASE.out(ramp(t, 0, 30));
  const place = (v: V): P => { const [x, y] = flat(v); return [tip.x + x * k, tip.y + y * k]; };
  const now = axisAt(t);
  const isToyInFront = now.axis[2] > -0.05;
  const end = place(add([0, 0, 0], now.axis, TOY.end));
  const deep = bench - tip.y; // height of the tower on the screen
  const rose = TOY.end * k * 1.12;
  const ground = (v: V): P => [tip.x + v[0] * k, bench + v[2] * Math.sin(PITCH) * k * 1.35];
  // the way of the axle's end: loops while it nods, a smooth curve when it is calm
  const trail = t > FREE ? range(isLite ? 40 : 80).map((i) => t - i * 1.25).filter((s) => s >= FREE).map((s) => { const { axis } = axisAt(s); return { at: place(add([0, 0, 0], axis, TOY.end)), isFront: axis[2] > 0, age: (t - s) / 100 }; }) : [];
  const trailOf = (isFront: boolean, from: number, to: number) => { let [d, isLine] = ["", false]; for (const q of trail) { const mine = q.isFront === isFront && q.age >= from && q.age <= to + 0.013; if (mine) d += `${isLine ? "L" : "M"}${n1(q.at[0])} ${n1(q.at[1])}`; isLine = mine; } return d; };
  const Trail = (isFront: boolean) => [0.66, 0.33, 0].map((a) => <path key={a} d={trailOf(isFront, a, a + 0.33)} fill="none" stroke="#DD1F26" strokeWidth={6 * k} opacity={0.85 - a} />);
  const shadow = range(25).map((i) => { const a = (i / 24) * Math.PI * 2; const wide = TOY.cage; const c = add([0, 0, 0], now.axis, TOY.wheel); return ground([c[0] + Math.cos(a) * wide * mix(0.35, 1, Math.abs(Math.sin(now.round))), 0, c[2] + Math.sin(a) * wide * mix(1, 0.35, Math.abs(Math.sin(now.round)))]); });
  // the weight on its cord
  const wheelX = isShort ? right - 112 : tip.x + (W - tip.x) * 0.62;
  const fallen = weightAt(t);
  const [high, low] = [arm + 96 * k, bench - 36 * k];
  const weightY = mix(high, low, fallen);
  const axleAt = place(add([0, 0, 0], now.axis, 58));
  const isPulling = t < CORD.to;
  const slack = soft(t, CORD.to, CORD.to + 30);
  // the fork folds away
  const fork = add([0, 0, 0], axisAt(0).axis, TOY.end - 26);
  const [fx0, fy0] = [place(fork), ground(fork)];
  const fold = t < FREE ? 0 : 96 * soft(t, FREE, FREE + 26);
  // the hammer over the tower
  const swing = hammerAt(t);
  const knockAt = place(add([0, 0, 0], axisAt(KNOCK).axis, TOY.end));
  const rod = knockAt[1] - arm - 8 * k;
  const hit = t - KNOCK;
  const turn = (outerAt(t) * 180) / Math.PI;
  const motor = { x: isShort ? left + 26 : left - 70, y: bench - 46 * k };
  const belt = (outerAt(t) * 26 * k) % 1000;
  const drive = { x: isShort ? left : left, r: 25 * (isShort ? 1 : 0.8) };
  const postTop = axle - 40 * k;
  const holes = range(isShort ? 27 : 46).flatMap((i) => range(3).map((j): P => [(i + (j % 2) * 0.5) * 42, bench + (isShort ? 14 : 8) + j * (isShort ? 24 : 13)])).filter(([x, y]) => ((x - tip.x) / (rose * 1.1)) ** 2 + ((y - bench) / (rose * 0.4)) ** 2 > 1);
  const board = bench - (isShort ? 34 : 18);
  const Post = ({ x, s }: { x: number; s: number }) => (
    <g>
      <path d={poly([[x - 34 * k, bench + 6], [x + 34 * k, bench + 6], [x + 14 * k, bench - 26 * k], [x - 14 * k, bench - 26 * k]])} fill="#5B6A89" stroke={INK} strokeWidth={5 * k} />
      <Rod d={`M${n1(x)} ${n1(postTop)}V${n1(bench - 14 * k)}`} w={17 * k} fill="#93A5C8" shine="#F1F5FC" edge={9 * k} />
      <path d={range(Math.floor((bench - postTop) / (92 * k))).map((i) => `M${n1(x - 5 * k)} ${n1(postTop + (70 + i * 92) * k)}h${n1(10 * k)}`).join("")} stroke={INK} strokeWidth={5 * k} opacity="0.55" />
      {/* shaft to the outer ring with its coupling */}
      <Rod d={`M${n1(x)} ${n1(axle)}H${n1(middle + s * (reach + 6))}`} w={12 * k} fill="#C6D1E3" shine="#FFFFFF" edge={8 * k} />
      <path d={range(3).map((i) => { const a = ((turn + i * 120) * Math.PI) / 180; return Math.cos(a) > 0 ? `M${n1(x - s * 44 * k)} ${n1(axle - Math.sin(a) * 6 * k)}H${n1(middle + s * (reach + 30 * k))}` : ""; }).join("")} stroke="#DD1F26" strokeWidth={2.6 * k} />
      <rect x={middle + s * (reach + 20 * k) - 9 * k} y={axle - 17 * k} width={18 * k} height={34 * k} rx={4 * k} fill="#FFC53D" stroke={INK} strokeWidth={4.5 * k} />
      <rect x={x - 24 * k} y={axle - 28 * k} width={48 * k} height={56 * k} rx={9 * k} fill="#1F6FEB" stroke={INK} strokeWidth={5.5 * k} /><path d={ellipse(x - 14 * k, axle - 18 * k, 3.4 * k) + ellipse(x + 14 * k, axle - 18 * k, 3.4 * k) + ellipse(x - 14 * k, axle + 18 * k, 3.4 * k) + ellipse(x + 14 * k, axle + 18 * k, 3.4 * k)} fill="#DCE4F0" stroke={INK} strokeWidth={1.8 * k} />
    </g>
  );
  const Tower = (
    <g>
      <path d={ellipse(tip.x, bench + 2, 62 * k, 17 * k)} fill="#5B6A89" stroke={INK} strokeWidth={5 * k} />
      <path d={poly([[tip.x - 46 * k, bench], [tip.x - 13 * k, tip.y + deep * 0.42], [tip.x - 5 * k, tip.y + 8 * k], [tip.x + 5 * k, tip.y + 8 * k], [tip.x + 13 * k, tip.y + deep * 0.42], [tip.x + 46 * k, bench], [tip.x + 25 * k, bench], [tip.x, bench - deep * 0.3], [tip.x - 25 * k, bench]])} fill={`url(#${id}tower)`} stroke={INK} strokeWidth={5 * k} />
      <path d={range(6).map((i) => { const [a, b] = [i / 6, (i + 1) / 6]; const wide = (s: number) => mix(5, 15, s ** 1.5) * k; const y = (s: number) => mix(tip.y + 12 * k, bench - deep * 0.36, s); return `M${n1(tip.x - wide(a))} ${n1(y(a))}L${n1(tip.x + wide(b))} ${n1(y(b))}M${n1(tip.x + wide(a))} ${n1(y(a))}L${n1(tip.x - wide(b))} ${n1(y(b))}`; }).join("")} stroke={INK} strokeWidth={2.6 * k} />
      <path d={`M${n1(tip.x - 19 * k)} ${n1(tip.y + deep * 0.46)}h${n1(38 * k)}M${n1(tip.x - 36 * k)} ${n1(bench - deep * 0.2)}h${n1(72 * k)}`} stroke={INK} strokeWidth={9 * k} /><path d={`M${n1(tip.x - 18 * k)} ${n1(tip.y + deep * 0.46)}h${n1(36 * k)}M${n1(tip.x - 35 * k)} ${n1(bench - deep * 0.2)}h${n1(70 * k)}`} stroke="#FF8A84" strokeWidth={4 * k} />
      <path d={`M${n1(tip.x - 9 * k)} ${n1(tip.y + 10 * k)}Q${n1(tip.x)} ${n1(tip.y - 5 * k)} ${n1(tip.x + 9 * k)} ${n1(tip.y + 10 * k)}Z`} fill="#FFC53D" stroke={INK} strokeWidth={4 * k} />
    </g>
  );
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}steel`} stops={STEEL} isDown /><Across id={`${id}wheel`} stops={BRASS} isDown /><Across id={`${id}tower`} stops={[[0, "#FF8A84"], [0.4, "#DD1F26"], [1, "#8E1016"]]} />
        <Across id={`${id}bench`} isDown stops={[[0, "#EEF2F9"], [1, "#C6D0E2"]]} />
      </defs>
      <g transform={`translate(0 ${n1(come * (H - plan.near + 60))})`}>
        <path d={poly([[-20, board], [W + 20, board], [W + 20, H + 20], [-20, H + 20]])} fill={`url(#${id}bench)`} stroke={INK} strokeWidth={5.5 * k} /><path d={`M-20 ${n1(board + 5)}H${W + 20}`} stroke="#FFFFFF" strokeWidth={4 * k} />
        <path d={holes.map(([x, y]) => ellipse(x, y, 5 * k, 2.6 * k)).join("")} fill="#7F8DAA" />
        {isShort && <><path d={`M-20 ${H - 34}H${W + 20}V${H + 20}H-20Z`} fill="#5B6A89" stroke={INK} strokeWidth="5.500" /><path d={`M-20 ${H - 27}H${W + 20}`} stroke="#A9B6CE" strokeWidth="4" /></>}
        {/* a rose with degrees under the tower */}
        <path d={ellipse(tip.x, bench, rose, rose * 0.335)} fill="#FFFDF4" stroke={INK} strokeWidth={4 * k} /><path d={ellipse(tip.x, bench, rose * 0.86, rose * 0.288) + ellipse(tip.x, bench, rose * 0.5, rose * 0.167)} fill="none" stroke="#1554C0" strokeWidth={2.4 * k} />
        <path d={range(72).map((i) => { const a = (i / 72) * Math.PI * 2; const q = i % 6 ? 0.93 : 0.89; return `M${n1(tip.x + Math.cos(a) * rose * 0.985)} ${n1(bench + Math.sin(a) * rose * 0.33)}L${n1(tip.x + Math.cos(a) * rose * q)} ${n1(bench + Math.sin(a) * rose * q * 0.335)}`; }).join("")} stroke={INK} strokeWidth={2.2 * k} />
        <path d={range(8).map((i) => { const a = (i / 8) * Math.PI * 2; const at = (b: number, q: number): P => [tip.x + Math.cos(b) * rose * q, bench + Math.sin(b) * rose * q * 0.335]; const q = i % 2 ? 0.55 : 0.82; return poly([at(a, q), at(a + 0.32, 0.22), [tip.x, bench], at(a - 0.32, 0.22)]); }).join("")} fill="#BFD6FA" stroke="#1554C0" strokeWidth={2 * k} />
        <path d={poly(shadow)} fill={INK} opacity="0.26" /><path d={`M${n1(tip.x)} ${n1(bench)}L${ground(add([0, 0, 0], now.axis, TOY.end)).map(n1).join(" ")}`} stroke={INK} strokeWidth={11 * k} opacity="0.26" />
      </g>
      <g transform={`translate(0 ${n1(come * (H - axle + 90))})`}>
        <Post x={left} s={-1} /><Post x={right} s={1} />
        {/* belt from the motor to the shaft */}
        <g>
          <path d={`M${n1(motor.x - 17 * k)} ${n1(motor.y)}L${n1(drive.x - drive.r)} ${n1(axle)}A${n1(drive.r)} ${n1(drive.r)} 0 0 1 ${n1(drive.x + drive.r)} ${n1(axle)}L${n1(motor.x + 17 * k)} ${n1(motor.y)}Z`} fill="none" stroke={INK} strokeWidth={8 * k} />
          <path d={`M${n1(motor.x - 17 * k)} ${n1(motor.y)}L${n1(drive.x - drive.r)} ${n1(axle)}A${n1(drive.r)} ${n1(drive.r)} 0 0 1 ${n1(drive.x + drive.r)} ${n1(axle)}L${n1(motor.x + 17 * k)} ${n1(motor.y)}Z`} fill="none" stroke="#C97B45" strokeWidth={3.6 * k} strokeDasharray={`${n1(22 * k)} ${n1(12 * k)}`} strokeDashoffset={n1(-belt)} />
          <circle cx={drive.x} cy={axle} r={drive.r * 0.82} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={5 * k} /><path d={range(3).map((i) => { const a = ((turn + i * 60) * Math.PI) / 180; const q = drive.r * 0.7; return `M${n1(drive.x - Math.cos(a) * q)} ${n1(axle - Math.sin(a) * q)}L${n1(drive.x + Math.cos(a) * q)} ${n1(axle + Math.sin(a) * q)}`; }).join("")} stroke={INK} strokeWidth={4 * k} />
          <g>
            <rect x={motor.x - 40 * k} y={motor.y - 32 * k} width={80 * k} height={70 * k} rx={13 * k} fill="#FFC53D" stroke={INK} strokeWidth={5 * k} /><path d={range(5).map((i) => `M${n1(motor.x - 31 * k)} ${n1(motor.y + (4 + i * 7) * k)}h${n1(62 * k)}`).join("")} stroke="#A8740A" strokeWidth={2.8 * k} />
            <circle cx={motor.x} cy={motor.y - 6 * k} r={17 * k} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={4.5 * k} /><path d={`M${n1(motor.x - 12 * k)} ${n1(motor.y - 6 * k)}h${n1(24 * k)}`} stroke={INK} strokeWidth={4 * k} transform={`rotate(${n1(turn * 1.5)} ${n1(motor.x)} ${n1(motor.y - 6 * k)})`} />
          </g>
        </g>
        {/* the beam that carries weight and hammer */}
        <path d={`M${n1(right)} ${n1(arm + 86 * k)}L${n1(mix(right, tip.x, 0.2))} ${n1(arm)}`} stroke={INK} strokeWidth={13 * k} /><path d={`M${n1(right)} ${n1(arm + 86 * k)}L${n1(mix(right, tip.x, 0.2))} ${n1(arm)}`} stroke="#6FA3F7" strokeWidth={6 * k} />
        <Rod d={`M${n1(right)} ${n1(arm)}H${n1(isShort ? tip.x - 20 : W - 34)}`} w={12 * k} fill="#1F6FEB" shine="#A9C8FF" edge={8 * k} />
        <g transform={`translate(${n1(wheelX)} ${n1(arm + 34 * k)}) scale(${k})`}>
          <path d="M0 -30V0" stroke={INK} strokeWidth="13" /><circle r="25" fill={`url(#${id}brass)`} stroke={INK} strokeWidth="5" /><path d={range(3).map((i) => { const a = fallen * 14 + (i * Math.PI) / 3; return `M${n1(-Math.cos(a) * 18)} ${n1(-Math.sin(a) * 18)}L${n1(Math.cos(a) * 18)} ${n1(Math.sin(a) * 18)}`; }).join("")} stroke={INK} strokeWidth="3.500" /><circle r="6" fill="#DD1F26" stroke={INK} strokeWidth="3" />
        </g>
        <g>
          {(() => { const [sx, sy] = [wheelX - 24 * k, arm + 32 * k]; const loose = `M${n1(sx)} ${n1(sy)}q${n1(-10 * k - Math.sin(t * 0.12) * 5 * k)} ${n1(60 * k)} ${n1(2 * k)} ${n1(128 * k)}`; const tight = `M${n1(axleAt[0])} ${n1(axleAt[1])}Q${n1(mix(axleAt[0], sx, 0.5))} ${n1(mix(axleAt[1], sy, 0.5) + 16 * (1 - soft(t, CORD.from - 12, CORD.from + 4)) * k + slack * 200 * k)} ${n1(sx)} ${n1(sy)}`; const d = `${isPulling ? tight : slack >= 1 ? loose : ""}M${n1(wheelX + 24 * k)} ${n1(arm + 34 * k)}V${n1(weightY - 30 * k)}`; const whip = !isPulling && slack < 1 ? `M${n1(sx)} ${n1(sy)}Q${n1(mix(axleAt[0], sx, 0.5 + slack * 0.5) - (10 + Math.sin(t * 0.12) * 5) * k * slack)} ${n1(mix(mix(axleAt[1], sy, 0.5), sy + 60 * k, slack))} ${n1(mix(axleAt[0], sx + 2 * k, slack))} ${n1(mix(axleAt[1], sy + 128 * k, slack))}` : ""; return <><path d={d + whip} fill="none" stroke={INK} strokeWidth={6.5 * k} /><path d={d + whip} fill="none" stroke="#F0C98E" strokeWidth={3 * k} /></>; })()}
          <g transform={`translate(${n1(wheelX + 24 * k)} ${n1(weightY)}) scale(${k})`} stroke={INK}><path d="M-9 -26a9 9 0 0 1 18 0" fill="none" strokeWidth="6" /><path d="M-24 -20H24L33 34H-33Z" fill="#5B6A89" strokeWidth="5.500" /><path d="M-18 -13L-25 27" stroke="#B7C3D8" strokeWidth="5" /><text y="21" fontSize="27" fill="#FFFFFF" {...LETTERS}>5</text></g>
          {t > CORD.to && t < CORD.to + 28 && <path opacity={hump(Math.sqrt((t - CORD.to) / 28), 1).toFixed(3)} d={[-1, 1].map((s) => range(3).map((i) => ellipse(wheelX + 24 * k + s * (34 + (t - CORD.to) * (1 + i * 0.5)) * k, bench - 4 - i * 8 * k, (9 - i * 2) * k * (1 - (t - CORD.to) / 40))).join("")).join("")} fill="#E3E9F5" stroke={INK} strokeWidth={2 * k} />}
        </g>
      </g>
      <g transform={`translate(0 ${n1(come * (H - plan.near + 60))})`}>
        {isShort && <GyroPanel x={176} y={bench - 6} k={0.92} t={t} />}
        {!isShort && <GyroPanel x={Math.max(left + 130, 330)} y={bench + 4} k={0.62} t={t} />}
        {Trail(false)}
        {isToyInFront && Tower}
        <g transform={`translate(${n1(tip.x)} ${n1(tip.y)}) scale(${k})`}><Toy t={t} id={id} /></g>
        {!isToyInFront && Tower}
        {/* the fork that holds it until it spins */}
        <g transform={`rotate(${n1(fold)} ${n1(fy0[0])} ${n1(fy0[1])})`}>
          <Rod d={`M${n1(fy0[0])} ${n1(fy0[1])}L${n1(fx0[0])} ${n1(fx0[1] + 22 * k)}M${n1(fx0[0] - 15 * k)} ${n1(fx0[1] - 4 * k)}Q${n1(fx0[0] - 15 * k)} ${n1(fx0[1] + 21 * k)} ${n1(fx0[0])} ${n1(fx0[1] + 21 * k)}T${n1(fx0[0] + 15 * k)} ${n1(fx0[1] - 4 * k)}`} w={7 * k} fill="#22A05A" shine="#A6EBC0" edge={6 * k} />
        </g>
        <circle cx={fy0[0]} cy={fy0[1]} r={10 * k} fill="#13693A" stroke={INK} strokeWidth={4 * k} />
        {Trail(true)}
      </g>
      <g transform={`translate(${n1(tip.x)} ${n1(arm + come * 900)}) rotate(${n1((swing * 180) / Math.PI)})`} stroke={INK}>
        <Rod d={`M0 0V${n1(rod)}`} w={8 * k} fill="#D9A867" shine="#FBE3BC" edge={6 * k} />
        <g transform={`translate(0 ${n1(rod)}) scale(${k})`}><rect x="16" y="-26" width="66" height="52" rx="9" fill="#C98A3E" strokeWidth="5" /><rect x="8" y="-23" width="17" height="46" rx="6" fill="#F7F1E3" strokeWidth="4" /><path d="M34 -16h38" stroke="#F0C98E" strokeWidth="5" /><path d="M50 -24v48" strokeWidth="3" opacity=".6" /></g>
        <circle r={11 * k} fill="#FFC53D" strokeWidth={4.5 * k} />
      </g>
      {hit >= 0 && hit < 26 && <path opacity={hump(Math.sqrt(hit / 26), 1).toFixed(3)} d={range(9).map((i) => { const a = (i / 9) * Math.PI * 2 + 0.3; const [q, w] = [22 + 30 * EASE.in(hit / 26), 30 + 44 * EASE.out(hit / 26)]; return `M${n1(end[0] + Math.cos(a) * q * k)} ${n1(end[1] + Math.sin(a) * q * k)}L${n1(end[0] + Math.cos(a) * w * k)} ${n1(end[1] + Math.sin(a) * w * k)}`; }).join("")} stroke="#E08A12" strokeWidth={n1(8 * k * (1 - (hit / 12) * 0.7))} />}
    </Full>
  );
};

/* ------------------------------------------------------------------ DominoRing */
/** Painted wood: broad side, narrow sides, edge that catches the light. */
const PAINT = [["#FF6B5E", "#A8141A"], ["#FFC53D", "#B5700A"], ["#46C06F", "#13693A"], ["#4D93FF", "#134A9E"], ["#A871F7", "#54249B"]] as const;
/** One domino. `n` gives its colour and the marks on it. */
const Domino: React.FC<{ faces: ReturnType<typeof facesOf>; tone: number; line: number }> = ({ faces, tone, line }) => {
  const [light, dark] = PAINT[tone % PAINT.length];
  return (
    <g strokeWidth={line}>
      <path d={poly(faces.broad) + poly(faces.side) + poly(faces.top)} fill={light} stroke={INK} />
      <path d={poly(faces.side)} fill={dark} stroke={INK} />
      <path d={faces.spots.map(poly).join("") + poly([...faces.line, ...[...faces.line].reverse()])} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={line * 0.6} />
    </g>
  );
};
const RING_EYE = eye(0, RING.pitch);
/** A ring of dominoes round the object: a plunger pushes two of them, both waves run round the object and meet at the right. */
export const DominoCircle: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { x, y, r, plate, pitch, count } = RING;
  const sin = Math.sin(pitch);
  const row = (isFront: boolean) => range(count).map((i) => {
    const a = placeOf(i);
    const s = isFront ? 1 : -1;
    // they are put up one after the other
    const up = EASE.outBack(ramp(t, 1 + i * 0.6, 14 + i * 0.6));
    if (up <= 0) return null;
    const faces = facesOf(RING_EYE, { ...RING_TILE, h: RING_TILE.h * up }, [Math.cos(a) * r, 0, s * Math.sin(a) * r], [Math.sin(a), -s * Math.cos(a)], ringAngle(i, t), [...spotsOf((i % 6) + 1, 1), ...spotsOf(((i * 5) % 6) + 1, -1)]);
    return { i, z: Math.sin(a), node: <Domino key={i} faces={faces} tone={i} line={1.700} /> };
  }).filter((q) => q !== null).sort((a, b) => (isFront ? a.z - b.z : b.z - a.z)).map((q) => q.node);
  const push = 5 * soft(t, START - 10, START + 2) - 2.5 * soft(t, START + 10, START + 36);
  const grow = EASE.outBack(ramp(t, 0, 20));
  const plateAt = `translate(${x} ${y}) scale(${grow.toFixed(3)})`;
  const press = 4 * soft(t, START - 14, START - 2) * (1 - soft(t, START + 6, START + 26));
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={plateAt} stroke={INK}>
          <path d={`M${-plate} 0A${plate} ${n1(plate * sin)} 0 0 0 ${plate} 0V7A${plate} ${n1(plate * sin)} 0 0 1 ${-plate} 7Z`} fill="#A66C30" strokeWidth="2" /><path d={`M${n1(-plate + 1)} 3.500A${plate} ${n1(plate * sin)} 0 0 0 0 ${n1(plate * sin + 3.500)}`} fill="none" stroke="#F0C98E" strokeWidth="1.500" />
          <path d={ellipse(0, 0, plate, plate * sin)} fill="#E8BB7E" strokeWidth="2" /><path d={ellipse(0, 0, plate - 5, (plate - 5) * sin) + ellipse(0, 0, r - 11, (r - 11) * sin)} fill="none" stroke="#C98A3E" strokeWidth="1.200" />
          <path d={range(9).map((i) => { const q = -0.8 + i * 0.2; const w = Math.sqrt(1 - q * q) * (plate - 9); return `M${n1(-w + pick(i, "dga") * w)} ${n1(q * plate * sin)}q${n1(w * 0.3)} -1.500 ${n1(w * 0.7)} 0`; }).join("")} fill="none" stroke="#D39A56" strokeWidth="1.100" />
        </g>
        <g transform={`translate(${x} ${y})`}>{row(false)}</g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={`translate(${x} ${y})`}>{row(true)}</g>
        {/* the button that starts it */}
        <g transform={`translate(${n1(x - r - 9)} ${n1(y + 1)}) scale(${grow.toFixed(3)})`} stroke={INK} strokeWidth="1.900">
          <path d={`M4 -9h${n1(9 + push)}`} strokeWidth="5" /><path d={`M4 -9h${n1(9 + push)}`} stroke="#D5DEEC" strokeWidth="2.200" /><rect x={n1(10 + push)} y="-15" width="4" height="12" rx="1.500" fill="#FFC53D" />
          <path d="M-9 0L-8 -16H6L7 0Z" fill="#33405F" /><path d="M-6 -13L-6.600 -3" stroke="#8FA0C2" strokeWidth="1.500" /><path d={`M-6 ${n1(-21 + press)}Q-1 ${n1(-26 + press)} 4 ${n1(-21 + press)}V-16H-6Z`} fill="#DD1F26" /><path d={`M-3.500 ${n1(-21.500 + press)}q1.500 -1.500 3 -1.300`} stroke="#FFB8B0" strokeWidth="1.300" fill="none" />
        </g>
      </OnObject>
    </>
  );
};

/** The row in the lower page: a rail carries the ball from the ring to the side, a gorge waits at the end of the row. */
const dominoPlan = (page: Page) => {
  const { W, H, isShort, object, near, wordsRight } = page;
  const unit = object.size / 200;
  const ground = isShort ? H - 176 : H - 58;
  const high = isShort ? Math.min(338, ground - near - 30) : Math.min(172, ground - near - 18);
  const tiles = isShort ? rowOf(7, 42, high) : rowOf(9, 27, high);
  const col = Math.min(W - 34, Math.max(W - 70, wordsRight + 34));
  const g = isShort ? 1.6 : 0.95;
  const cam = eye(0.42, 0.2);
  const first = col - (isShort ? 104 : 90);
  const place = (i: number) => first / Math.cos(0.42) - tiles[i].at; // x in the world of the row
  const from: P = [object.x + (RING.x + RING.r + 5) * unit, object.y + (RING.y - 3) * unit];
  const edge: P = [Math.max(from[0] + 26, col - 16), from[1] + Math.max(10, (col - from[0]) * 0.1)];
  const cup: P = [col, ground - (isShort ? 108 : 84)];
  const ball = ballOf(from, edge, cup, g);
  const last = tiles[tiles.length - 1];
  const pivot = place(tiles.length - 1) * Math.cos(0.42);
  const bridge = { right: pivot, left: pivot - last.h * Math.cos(0.42) };
  const fall: Fall = fallOf(tiles, g, 0.32 * Math.sqrt((g / 4) * (42 / tiles[0].h)), 300);
  return { ...page, ground, tiles, cam, place, from, edge, cup, ball, col, bridge, fall, gorge: { right: bridge.right - (isShort ? 30 : 14), left: bridge.left + (isShort ? 44 : 24) }, k: isShort ? 1 : 0.62, unit };
};
type DominoPlan = ReturnType<typeof dominoPlan>;
let dominoCache: { key: string; plan: DominoPlan } | undefined;
const dominoPlanOf = (page: Page) => {
  const key = `${page.W} ${page.near} ${page.wordsRight} ${page.object.y}`;
  if (dominoCache?.key !== key) dominoCache = { key, plan: dominoPlan(page) };
  return dominoCache.plan;
};

/** Hills, village, river and the two banks of the gorge. */
const Gorge: React.FC<{ plan: DominoPlan; t: number; joy: number; id: string }> = ({ plan: { W, H, ground: y, gorge: { left, right }, k, isShort }, t, joy, id }) => {
  const back = y - 58 * k;
  const water = y + 92 * k;
  const mid = (left + right) / 2;
  const hill = (seed: string, base: number, high: number, wave: number) => { const pts = range(25).map((i): P => { const x = (i / 24) * (W + 80) - 40; return [x, base - high * (0.5 + 0.5 * Math.sin(x * wave + pick(1, seed) * 6)) - high * 0.3 * Math.sin(x * wave * 2.3 + pick(2, seed) * 6)]; }); return poly([...pts, [W + 40, y + 20], [-40, y + 20]]); };
  const lip = 34 * k; // how far the front edge of a bank lies below the row
  const tree = (x: number, base: number, s: number) => ({ stem: `M${n1(x)} ${n1(base)}v${n1(-15 * s)}`, top: `M${n1(x - 16 * s)} ${n1(base - 13 * s)}C${n1(x - 24 * s)} ${n1(base - 32 * s)} ${n1(x - 10 * s)} ${n1(base - 52 * s)} ${n1(x)} ${n1(base - 50 * s)}S${n1(x + 24 * s)} ${n1(base - 32 * s)} ${n1(x + 16 * s)} ${n1(base - 13 * s)}Z` });
  const trees = range(isShort ? 9 : 17).map((i) => { const x = (pick(i, "dtx") * 0.94 + 0.03) * W; return { x, ...tree(x, back + mix(4, 26, pick(i, "dty")) * k, mix(0.6, 1.05, pick(i, "dts")) * k) }; }).filter((q) => Math.abs(q.x - mid) > 100 * k);
  const house = (x: number, b: number, s: number, i: number) => ({ wall: `M${n1(x)} ${n1(b)}v${n1(-20 * s)}h${n1(30 * s)}v${n1(20 * s)}Z`, roof: `M${n1(x - 4 * s)} ${n1(b - 19 * s)}l${n1(19 * s)} ${n1(-19 * s)}l${n1(19 * s)} ${n1(19 * s)}Z`, light: `M${n1(x + 6 * s)} ${n1(b - 13 * s)}h${n1(6 * s)}v${n1(6 * s)}h${n1(-6 * s)}ZM${n1(x + (18 + (i % 2)) * s)} ${n1(b - 13 * s)}h${n1(6 * s)}v${n1(6 * s)}h${n1(-6 * s)}Z` });
  const town = range(6).map((i) => house((isShort ? 380 : 470) + i * 46 * k + (i > 2 ? 60 * k : 0), back + (8 + (i % 2) * 8) * k, 1.15 * k, i));
  const tower = (isShort ? 380 : 470) + 3 * 46 * k + 2 * k;
  const flow = t * 0.7;
  const river = `M${n1(mid + 96 * k)} ${n1(back + 6 * k)}C${n1(mid + 10 * k)} ${n1(back + 22 * k)} ${n1(mid + 150 * k)} ${n1(back + 34 * k)} ${n1(right - 6 * k)} ${n1(y - 6)}L${n1(right + 40 * k)} ${n1(H + 10)}H${n1(left - 40 * k)}L${n1(left + 10 * k)} ${n1(y - 6)}C${n1(left + 60 * k)} ${n1(back + 40 * k)} ${n1(mid - 60 * k)} ${n1(back + 22 * k)} ${n1(mid + 62 * k)} ${n1(back + 6 * k)}Z`;
  const waves = range(15).map((i) => { const s = (pick(i, "dwy") + flow * 0.0035) % 1; const wy = mix(water - 20 * k, H + 4, s ** 1.3); const x = mix(left + 26 * k, right - 70 * k, pick(i, "dwx")); const l = mix(16, 46, s) * k; return `M${n1(x)} ${n1(wy)}q${n1(l / 4)} ${n1(-5 * k)} ${n1(l / 2)} 0t${n1(l / 2)} 0`; }).join("");
  const duckAt = (i: number) => { const s = ((t * 0.62 + i * 34 + 40) % 330) / 330; return { x: mix(right - 44 * k, left + 20 * k, s) + Math.sin(t * 0.05 + i) * 6 * k, y: mix(water + 4 * k, H - (isShort ? 26 : 8), 0.25 + 0.3 * i) + Math.sin(t * 0.13 + i * 2) * 2 * k }; };
  const bank = (a: number, b: number, isRight: boolean) => {
    const edge = isRight ? a : b;
    const s = isRight ? 1 : -1;
    const cliff: P[] = [[edge + 14 * k * s, y + lip], [edge + 2 * k * s, y + lip + 34 * k], [edge + 18 * k * s, y + lip + 62 * k], [edge + 6 * k * s, y + lip + 104 * k], [edge + 26 * k * s, H + 20]];
    const far = isRight ? W + 30 : -30;
    const strata = [30, 62, 98].map((q, i) => `M${n1(edge + (18 + (i % 2) * 6) * k * s)} ${n1(y + lip + q * k)}Q${n1(mix(edge, far, 0.4))} ${n1(y + lip + (q + 12) * k)} ${n1(far)} ${n1(y + lip + (q - 6) * k)}`).join("");
    const stones = range(isRight ? 12 : 5).map((i) => { const x = mix(edge + 50 * k * s, far, pick(i + (isRight ? 0 : 40), "dsx")); return ellipse(x, y + lip + mix(20, 124, pick(i, "dsy")) * k, mix(5, 14, pick(i, "dsr")) * k, mix(4, 9, pick(i, "dsr")) * k); }).join("");
    const tufts = range(Math.round(Math.abs(far - edge) / (46 * k))).map((i) => { const x = edge + (30 + i * 46 + pick(i, "dfx") * 20) * k * s; return `M${n1(x)} ${n1(y + lip + 3)}l${n1(-6 * k)} ${n1(-15 * k)}M${n1(x)} ${n1(y + lip + 3)}l${n1(1 * k)} ${n1(-20 * k)}M${n1(x)} ${n1(y + lip + 3)}l${n1(8 * k)} ${n1(-13 * k)}`; }).join("");
    return (
      <g key={s}>
        <path d={poly([...cliff, [far, H + 20], [far, y + lip]])} fill="#B07A47" stroke={INK} strokeWidth={5 * k} />
        <path d={strata} fill="none" stroke="#8A5A2E" strokeWidth={8 * k} /><path d={stones} fill="#D8B48A" stroke="#6E431A" strokeWidth={2.6 * k} />
        {isRight && <path d={poly([[edge - 26 * k, y - 22 * k], [edge + 14 * k, y + lip], ...cliff.slice(1), [edge - 14 * k, H + 20], [edge - 30 * k, y + 70 * k]])} fill="#7A4C22" stroke={INK} strokeWidth={5 * k} />}
        <path d={poly([[edge - 26 * k, y - 22 * k], [far - 26 * k, y - 22 * k], [far, y + lip], [edge + 14 * k * s, y + lip]])} fill="#7CC46A" stroke={INK} strokeWidth={5 * k} />
        <path d={`M${n1(edge + 14 * k * s)} ${n1(y + lip + 3)}${range(Math.ceil(Math.abs(far - edge) / (34 * k))).map(() => `q${n1(9 * k * s)} ${n1(15 * k)} ${n1(17 * k * s)} ${n1(3 * k)}t${n1(17 * k * s)} ${n1(-3 * k)}`).join("")}`} fill="none" stroke="#3F8F3B" strokeWidth={9 * k} />
        <path d={tufts} fill="none" stroke="#2C6E2E" strokeWidth={3.4 * k} />
      </g>
    );
  };
  return (
    <g>
      <path d={hill("a", back - 30 * k, 60 * k, 0.0052)} fill="#CFE6DA" stroke="#8FB9A6" strokeWidth={3 * k} />
      <path d={hill("b", back - 4 * k, 34 * k, 0.0078)} fill="#A9D79B" stroke={INK} strokeWidth={4 * k} />
      <path d={town.map((q) => q.wall).join("") + `M${n1(tower)} ${n1(back + 10 * k)}v${n1(-46 * k)}h${n1(19 * k)}v${n1(46 * k)}Z`} fill="#FFFDF4" stroke={INK} strokeWidth={3 * k} /><path d={town.map((q) => q.roof).join("")} fill="#D9502F" stroke={INK} strokeWidth={3 * k} /><path d={`M${n1(tower - 3 * k)} ${n1(back - 35 * k)}l${n1(12.5 * k)} ${n1(-40 * k)}l${n1(12.5 * k)} ${n1(40 * k)}Z`} fill="#2C6E77" stroke={INK} strokeWidth={3 * k} />
      <path d={town.map((q) => q.light).join("")} fill={interpolateColors(joy, [0, 30], ["#6F8FB4", "#FFC53D"])} />
      <path d={trees.map((q) => q.stem).join("")} stroke={INK} strokeWidth={5 * k} /><path d={trees.map((q) => q.top).join("")} fill="#3E9A4B" stroke={INK} strokeWidth={3 * k} />
      <path d={river} fill={`url(#${id}river)`} stroke={INK} strokeWidth={4 * k} />
      <path d={waves} fill="none" stroke="#E4F4FF" strokeWidth={4 * k} />
      {[0, 1].map((i) => { const q = duckAt(i); return <g key={i} transform={`translate(${n1(q.x)} ${n1(q.y)}) scale(${((i ? 0.8 : 1.05) * k).toFixed(3)})`} stroke={INK} strokeWidth="3.500"><path d="M-30 9q16 5 34 1t34 2" stroke="#E4F4FF" fill="none" /><path d="M-19 -2Q-24 9 -6 9H12Q26 7 25 -10Q17 -1 7 -4Q-2 -8 -9 -5Z" fill={i ? "#B98A5A" : "#F7F1E3"} /><path d="M-2 -1Q9 1 16 -5" fill="none" /><circle cx="-14" cy="-13" r="9.500" fill={i ? "#B98A5A" : "#22A05A"} /><path d="M-22 -13l-12 3l12 3Z" fill="#FFC53D" strokeWidth="2.800" /><circle cx="-17" cy="-15" r="1.800" fill={INK} stroke="none" /></g>; })}
      {bank(right, W, true)}
      {bank(0, left, false)}
    </g>
  );
};

/** One small push builds a bridge: the ring round the object sends off a ball, it starts a row of growing dominoes, the last one falls across a gorge. */
export const DominoGorge: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const plan = dominoPlanOf(pageOf(zone, W, H));
  const { ground, tiles, cam, place, from, edge, cup, ball, col, bridge, fall, k, isShort, unit, gorge } = plan;
  const go = ballStart();
  const b = ball.at(t - go);
  const landed = t - go - ball.time;
  const crank = crankAt(landed);
  const s = landed - 6; // time of the row
  const joy = s - restOf(fall);
  const come = 1 - EASE.out(ramp(t, 0, 30));
  const shake = 3 * k * hump(joy + 6, 26); // the ground gives way once under the bridge
  const r = 15 * k;
  const pin = { x: cup[0] - 52 * k, y: cup[1] + 14 * k };
  const arm = (a: number, long: number): P => [pin.x + Math.cos(a) * long, pin.y + Math.sin(a) * long];
  const cupAt = arm(crank - 0.02, 52 * k);
  const inCup = landed > 0;
  const low = arm(Math.PI / 2 + 0.12 + crank, ground - pin.y - 24 * k);
  const railEnd: P = [edge[0], edge[1]];
  const post = { x: isShort ? Math.max(58, gorge.left - 76) : gorge.left - 120, y: ground + 10 * k };
  const flag = EASE.outBack(ramp(joy, 4, 34));
  const puffs = joy > 0 && joy < 40 ? [bridge.left + 20 * k, bridge.right].flatMap((x) => [-1, 1].flatMap((side) => range(4).map((i) => ellipse(x + side * (20 + 40 * EASE.out(joy / 40) * (1 + i * 0.5)) * k, ground + 10 * k - Math.sin((joy / 40) * Math.PI) * (10 + i * 13) * k, (20 - i * 3) * k * hump(Math.sqrt(joy / 40), 1))))).join("") : "";
  const wet = joy * 0.55; // the water flies in slow motion
  const drops = joy > 0 && wet < 26 ? range(9).map((i) => { const vx = (i - 4) * 2.6 * k; const vy = -(9 + pick(i, "dvy") * 6) * k; return ellipse((gorge.left + gorge.right) / 2 + vx * wet + (i - 4) * 8 * k, H - 40 * k + vy * wet + 0.5 * wet * wet * k, (6 - wet * 0.15) * k * soft(wet, 0, 4) * (1 - soft(wet, 18, 26))); }).join("") : "";
  const list = tiles.map((tile: Tile, i) => ({ i, faces: facesOf(cam, tile, [place(i), 0, 0], [-1, 0], s > 0 ? angleAt(fall, i, s) : 0, [...spotsOf(i % 7, 1), ...spotsOf((i + 3) % 7, -1)]) }));
  const shadow = tiles.map((tile, i) => { const a = s > 0 ? angleAt(fall, i, s) : 0; const at = (x: number, z: number) => { const [px, py] = cam.see([x, 0, z]); return [px, ground + py] as P; }; const reach = Math.sin(a) * tile.h; const x = place(i); return i === tiles.length - 1 && a > 0.9 ? "" : poly([at(x + tile.d, tile.w * 0.6), at(x - reach - 8 * k, tile.w * 0.6), at(x - reach - 8 * k, -tile.w * 0.4), at(x + tile.d, -tile.w * 0.4)]); }).join("");
  return (
    <Full opacity={seen}>
      <defs><Across id={`${id}river`} isDown stops={[[0, "#A9D8F5"], [0.45, "#4D9BE8"], [1, "#1B5FB8"]]} /><Across id={`${id}steel`} stops={STEEL} isDown /><Across id={`${id}brass`} stops={BRASS} /></defs>
      {/* rail from the ring to the side of the page */}
      <g opacity={soft(t, 2, 18)}>
        <Rod d={`M${n1(from[0] - 16 * unit)} ${n1(from[1] + r + 2)}L${n1(railEnd[0])} ${n1(railEnd[1] + r + 2)}`} w={6 * k} fill="#B7C3D8" shine="#FFFFFF" edge={5.500 * k} />
        <path d={`M${n1(col + r + 7 * k)} ${n1(railEnd[1] - 34 * k)}V${n1(railEnd[1] + 34 * k)}`} stroke={INK} strokeWidth={13 * k} /><path d={`M${n1(col + r + 7 * k)} ${n1(railEnd[1] - 34 * k)}V${n1(railEnd[1] + 34 * k)}`} stroke="#DD1F26" strokeWidth={7 * k} />
      </g>
      <g transform={`translate(0 ${n1(come * (H - plan.near + 40) + shake)})`}>
        <Gorge plan={plan} t={t} joy={joy} id={id} />
        {/* signpost on the far bank; its flag goes up when the bridge lies */}
        <g transform={`translate(${n1(post.x)} ${n1(post.y)}) scale(${k})`} stroke={INK}>
          <path d="M0 0V-190" strokeWidth="17" /><path d="M0 -2V-188" stroke="#C98A3E" strokeWidth="9" /><path d="M-2.500 -4V-186" stroke="#F0C98E" strokeWidth="2.500" />
          {flag > 0 && <path d={`M4 -186C${n1(26 * flag)} ${n1(-196 + Math.sin(t * 0.2) * 5)} ${n1(44 * flag)} ${n1(-174 + Math.sin(t * 0.2 + 1) * 5)} ${n1(66 * flag)} ${n1(-184 + Math.sin(t * 0.2 + 2) * 5)}V${n1(-184 + 42 * flag)}C${n1(44 * flag)} ${n1(-174 + 42 * flag)} ${n1(26 * flag)} ${n1(-196 + 42 * flag)} 4 ${n1(-186 + 42 * flag)}Z`} fill="#22A05A" strokeWidth="4.500" />}
          <g transform={`rotate(${n1(-3 + shake)})`}><path d="M34 -128H-36L-54 -104L-36 -80H34Z" fill="#FFC53D" strokeWidth="5.500" /><text x="-4" y="-91" fontSize="37" fill={INK} {...LETTERS}>JOB</text></g>
          <circle cy="-192" r="8" fill="#FFC53D" strokeWidth="4" />
        </g>
        <path d={shadow} fill={INK} opacity="0.2" />
        <g transform={`translate(0 ${n1(ground)})`}>{list.map((q) => <Domino key={q.i} faces={q.faces} tone={q.i + 3} line={Math.min(5.500, 2.4 + q.i * 0.5) * (isShort ? 1 : 0.8)} />)}</g>
        {/* the crank under the falling ball */}
        <path d={`M${n1(pin.x)} ${n1(pin.y)}L${n1(pin.x + 34 * k)} ${n1(ground + 12 * k)}M${n1(pin.x)} ${n1(pin.y)}L${n1(pin.x + 4 * k)} ${n1(ground + 16 * k)}`} stroke={INK} strokeWidth={13 * k} /><path d={`M${n1(pin.x)} ${n1(pin.y)}L${n1(pin.x + 34 * k)} ${n1(ground + 12 * k)}M${n1(pin.x)} ${n1(pin.y)}L${n1(pin.x + 4 * k)} ${n1(ground + 16 * k)}`} stroke="#8FA0C2" strokeWidth={6 * k} />
        <Rod d={`M${n1(cupAt[0])} ${n1(cupAt[1])}L${n1(pin.x)} ${n1(pin.y)}L${n1(low[0])} ${n1(low[1])}`} w={8 * k} fill="#DD1F26" shine="#FF9A92" edge={6 * k} />
        <circle cx={pin.x} cy={pin.y} r={9 * k} fill={`url(#${id}brass)`} stroke={INK} strokeWidth={4 * k} />
        {puffs && <path d={puffs} fill="#E9D8BC" stroke={INK} strokeWidth={2.4 * k} />}
        {drops && <path d={drops} fill="#8CC8F5" stroke={INK} strokeWidth={2.2 * k} />}
      </g>
      <g transform={`translate(${n1(inCup ? cupAt[0] : b.x)} ${n1((inCup ? cupAt[1] - r * 0.9 + (b.y - cup[1]) : b.y))}) rotate(${n1((b.roll / r) * 57.3)})`} opacity={soft(t, 2, 18)}>
        <circle r={r} fill="#FFC53D" stroke={INK} strokeWidth={4.5 * k} /><path d={`M${n1(-r)} 0A${n1(r)} ${n1(r)} 0 0 0 ${n1(r)} 0Z`} fill="#DD1F26" stroke={INK} strokeWidth={3 * k} />
      </g>
      <path d={ellipse((inCup ? cupAt[0] : b.x) - r * 0.35, (inCup ? cupAt[1] - r * 0.9 + (b.y - cup[1]) : b.y) - r * 0.42, r * 0.22)} fill="#FFFFFF" opacity={soft(t, 2, 18)} />
      <path d={`M${n1(cupAt[0] - 23 * k)} ${n1(cupAt[1] - 12 * k + come * 900 + shake)}Q${n1(cupAt[0])} ${n1(cupAt[1] + 26 * k + come * 900 + shake)} ${n1(cupAt[0] + 23 * k)} ${n1(cupAt[1] - 12 * k + come * 900 + shake)}Z`} fill="#1F6FEB" stroke={INK} strokeWidth={5 * k} />
    </Full>
  );
};

/* ------------------------------------------------------------------ PendulumWave */
/** Eleven colours from red to violet: light, middle, dark. */
const BALLS = [["#FF8A7E", "#E8323A", "#8E1016"], ["#FFA66B", "#F26B1D", "#97390A"], ["#FFD27A", "#F9A11B", "#9C5A05"], ["#FFEB8F", "#F2C81A", "#957505"], ["#D3EA7C", "#8DBB1E", "#4C6A08"], ["#93E0A6", "#2FA85A", "#125A2C"], ["#8AE3DA", "#1FA79C", "#0A5C57"], ["#93CCFF", "#2C86E8", "#114486"], ["#A3AEFF", "#4A5CE8", "#222F8E"], ["#C9A3FF", "#8347E0", "#431D86"], ["#FFA5D8", "#D93F9D", "#7D1656"]] as const;
/** A soft closed or open line through points (Catmull-Rom). */
const through = (p: readonly P[], isClosed = false) => {
  const n = p.length;
  const at = (i: number) => (isClosed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  return `M${p[0].map(n1).join(" ")}${range(isClosed ? n : n - 1).map((i) => { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (d[0] - b[0]) / 6)} ${n1(c[1] - (d[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`; }).join("")}${isClosed ? "Z" : ""}`;
};
let harpCache: { key: string; harp: Harp } | undefined;
const harpOf = (longest: number, reach: number) => { const key = `${longest} ${reach}`; if (harpCache?.key !== key) harpCache = { key, harp: buildHarp(longest, reach) }; return harpCache.harp; };
/** How far every ball is out, -1 (back) to 1 (front). The same on every page: the times do not depend on the size. */
const HARP = { longest: 430, reach: 112 };
const outAt = (t: number) => { const harp = harpOf(HARP.longest, HARP.reach); return range(COUNT).map((i) => (harp.long[i] * Math.sin(swingAt(harp, i, t))) / harp.reach); };

/** A star of brass spokes behind the object shows the swing of every ball on both sides: zigzag, flower, waves, and at the meeting a circle. */
export const PendulumStar: React.FC<ObjectFx> = ({ size, duration, room = 30, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const swing = Math.min(12.5, 5 + room / 3);
  const middle = { x: 100, y: 94, r: 98 };
  const out = outAt(t);
  const n = COUNT * 2;
  const beads = range(n).map((i) => {
    const ball = i < COUNT ? i : n - 1 - i;
    const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
    const up = EASE.outBack(ramp(t, 1 + ball * 1.2, 20 + ball * 1.2));
    const r = (middle.r + swing * out[ball]) * up;
    return { ball, a, up, at: [middle.x + Math.cos(a) * r, middle.y + Math.sin(a) * r] as P };
  });
  const met = metAt(t);
  const glad = soft(met, -8, 12) * (1 - soft(met, 24, 90));
  const ray = (q0: number, q1: number) => beads.map(({ a, up }) => `M${n1(middle.x + Math.cos(a) * q0 * up)} ${n1(middle.y + Math.sin(a) * q0 * up)}L${n1(middle.x + Math.cos(a) * q1 * up)} ${n1(middle.y + Math.sin(a) * q1 * up)}`).join("");
  const line = through(beads.map((q) => q.at), true);
  const show = soft(t, 12, 34);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs><radialGradient id={`${id}disc`} cx="100" cy="94" r="112" gradientUnits="userSpaceOnUse"><stop offset="0.55" stopColor="#BFD9FF" stopOpacity="0.25" /><stop offset="1" stopColor="#5E9BF5" stopOpacity="0.72" /></radialGradient></defs>
      <path d={ray(70, middle.r + swing + 3)} stroke={INK} strokeWidth="3.600" /><path d={ray(70, middle.r + swing + 3)} stroke="#E9B23A" strokeWidth="1.800" />
      <g opacity={show}>
        <path d={line} fill={`url(#${id}disc)`} stroke={INK} strokeWidth="4.600" /><path d={line} fill="none" stroke={interpolateColors(glad, [0, 0.6], ["#FFFFFF", "#FFC53D"])} strokeWidth="2" />
        <path d={ellipse(middle.x, middle.y, middle.r)} fill="none" stroke="#1554C0" strokeWidth="1" strokeDasharray="2 4" />
      </g>
      {BALLS.map(([light, main], c) => <g key={main}><path d={beads.filter((q) => q.ball === c).map((q) => ellipse(...q.at, 5.4 * Math.min(1, q.up))).join("")} fill={main} stroke={INK} strokeWidth="1.900" /><path d={beads.filter((q) => q.ball === c).map((q) => ellipse(q.at[0] - 1.700, q.at[1] - 1.900, 1.600)).join("")} fill={light} /></g>)}
      {met >= 0 && met < 40 && <path d={range(n).map((i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; const [q0, q1] = [116 + 8 * EASE.in(met / 40), 119 + 9 * EASE.out(met / 40)]; const y1 = middle.y + Math.sin(a) * q1; return y1 > 205 || y1 < -room - 2 ? "" : `M${n1(middle.x + Math.cos(a) * q0)} ${n1(middle.y + Math.sin(a) * q0)}L${n1(middle.x + Math.cos(a) * q1)} ${n1(y1)}`; }).join("")} stroke="#E08A12" strokeWidth={n1(3.4 * hump(Math.sqrt(met / 40), 1))} />}
    </OnObject>
  );
};

const TILT = 0.63; // we look down on the table by 36 degrees
/** Find one rhythm: eleven pendulums start in two rows, run through waves and meet in one line; a dial shows the round. */
export const PendulumHarp: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, near } = pageOf(zone, W, H);
  const harp = harpOf(HARP.longest, HARP.reach);
  const [cos, sin] = [Math.cos(TILT), Math.sin(TILT)];
  const row = isShort ? H - 224 : H - 98; // where the balls hang on the page
  const k = Math.min(1, (row - near - (isShort ? 46 : 10)) / (HARP.longest * cos));
  const body = isShort ? 1 : 0.55; // things that must stay visible on 16:9 shrink less than the strings
  const gap = isShort ? 80 : 112;
  const mid = isShort ? 500 : W / 2 - 40;
  const x = (i: number) => mid + (i - (COUNT - 1) / 2) * gap;
  const deep = HARP.reach * k;
  const margin = isShort ? 1.75 : 1.5; // the table is that much deeper than the swing
  const pivot = (i: number) => row - harp.long[i] * cos * k;
  const big = (isShort ? 31 : 34 * body);
  const out = outAt(t);
  const low = big * 1.5 * cos; // from the middle of a hanging ball down to the table
  const floor = (z: number) => row + low + z * sin;
  const balls = out.map((q, i) => { const a = swingAt(harp, i, t); const l = harp.long[i] * k; const z = q * deep; return { i, z, x: x(i), y: pivot(i) + l * Math.cos(a) * cos + z * sin, r: big * (1 + z / (1500 * k)) }; });
  const come = 1 - EASE.out(ramp(t, 0, 30));
  const met = metAt(t);
  const [left, right] = [x(0) - gap * 0.86, x(COUNT - 1) + gap * 0.86];
  const [backEdge, frontEdge] = [floor(-deep * margin), floor(deep * margin)];
  const slant = (y: number, s: number) => (s < 0 ? left - 30 * body : right + 30 * body) + s * ((y - backEdge) / (frontEdge - backEdge)) * 34 * body;
  const beam = through([[left, pivot(0) - 26 * body], ...range(COUNT).map((i): P => [x(i), pivot(i) - 16 * body]), [right, pivot(COUNT - 1) - 6 * body]]);
  // the combs: a bar behind the back row and one before the front row, held at the height of the balls, then laid on the table
  const lie = combAt(t);
  const comb = (s: 1 | -1) => through([-0.6, ...range(COUNT), COUNT - 0.4].map((i): P => { const n = Math.max(0, Math.min(COUNT - 1, Math.round(i))); const l = harp.long[n] * k; const held = pivot(n) + Math.sqrt(l * l - (HARP.reach * k) ** 2) * cos + s * (deep + big * 0.9) * sin; return [mid + (i - (COUNT - 1) / 2) * gap, mix(held, floor(s * deep * (margin - 0.23)), Math.min(1, lie / 1.5))]; }));
  const dial = isShort ? { x: W - 104, y: Math.min(near + 128, pivot(COUNT - 1) - 176), r: 78 } : { x: right + 120, y: H - 128, r: 52 };
  const turn = roundAt(t) * (t < LET_GO + HALF ? 180 : 360) + (t < LET_GO + HALF ? 180 : 0);
  const ringing = settle(met, 9, 36);
  const lamps = out.map((q) => ramp(q, 0.35, 0.95));
  const cord = through(balls.map((b): P => [b.x, floor(b.z)]));
  const lanes = range(COUNT).map((i) => `M${n1(x(i))} ${n1(floor(-deep * 1.25))}V${n1(floor(deep * 1.25))}`).join("");
  const Leg = ({ at, top }: { at: number; top: number }) => (
    <g><path d={ellipse(at + 4 * body, floor(0) + 3, 34 * body, 13 * body)} fill={INK} opacity="0.3" /><path d={`M${n1(at - 27 * body)} ${n1(floor(0))}Q${n1(at)} ${n1(floor(0) + 16 * body)} ${n1(at + 27 * body)} ${n1(floor(0))}L${n1(at + 12 * body)} ${n1(floor(0) - 24 * body)}H${n1(at - 12 * body)}Z`} fill="#6E3F1C" stroke={INK} strokeWidth={5 * body} /><Rod d={`M${n1(at)} ${n1(floor(0) - 16 * body)}V${n1(top)}`} w={15 * body} fill="#9A5B2B" shine="#E0A566" edge={8 * body} /></g>
  );
  return (
    <Full opacity={seen}>
      <defs><Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}felt`} isDown stops={[[0, "#16407F"], [1, "#2461BD"]]} /><Across id={`${id}wood`} isDown stops={[[0, "#B9743A"], [1, "#6E3F1C"]]} /></defs>
      <g transform={`translate(0 ${n1(come * (H - near + 80))})`}>
        {/* the table: felt with a lane for every ball, lamps in the front edge */}
        <path d={ellipse(W / 2, H - 6, W * (isShort ? 0.47 : 0.44), 20 * body)} fill={INK} opacity="0.16" />
        <path d={poly([[slant(backEdge, -1) - 22 * body, backEdge - 14 * body], [slant(backEdge, 1) + 22 * body, backEdge - 14 * body], [slant(frontEdge, 1) + 26 * body, frontEdge + 12 * body], [slant(frontEdge, -1) - 26 * body, frontEdge + 12 * body]])} fill="#C98A4B" stroke={INK} strokeWidth={6 * body} />
        <path d={`M${n1(slant(backEdge, -1) - 16 * body)} ${n1(backEdge - 8 * body)}H${n1(slant(backEdge, 1) + 16 * body)}`} stroke="#F0C98E" strokeWidth={3.5 * body} />
        <path d={poly([[slant(backEdge, -1), backEdge], [slant(backEdge, 1), backEdge], [slant(frontEdge, 1), frontEdge], [slant(frontEdge, -1), frontEdge]])} fill={`url(#${id}felt)`} stroke={INK} strokeWidth={4 * body} />
        <path d={lanes} stroke="#7FB0FF" strokeWidth={7 * body} opacity="0.35" /><path d={range(COUNT).map((i) => [-1, 1].map((s) => `M${n1(x(i) - 13 * body)} ${n1(floor(s * deep))}h${n1(26 * body)}`).join("")).join("") + `M${n1(x(0) - gap * 0.5)} ${n1(floor(0))}H${n1(x(COUNT - 1) + gap * 0.5)}`} stroke="#CFE0FB" strokeWidth={2.6 * body} />
        <path d={poly([[slant(frontEdge, -1) - 26 * body, frontEdge + 12 * body], [slant(frontEdge, 1) + 26 * body, frontEdge + 12 * body], [slant(frontEdge, 1) + 26 * body, frontEdge + (isShort ? 66 : 34)], [slant(frontEdge, -1) - 26 * body, frontEdge + (isShort ? 66 : 34)]])} fill={`url(#${id}wood)`} stroke={INK} strokeWidth={6 * body} /><path d={`M${n1(slant(frontEdge, -1) - 20 * body)} ${n1(frontEdge + 18 * body)}H${n1(slant(frontEdge, 1) + 20 * body)}`} stroke="#E8AE70" strokeWidth={3.5 * body} />
        {lamps.map((q, i) => { const [cx, cy, r] = [x(i) + (x(i) - mid) * 0.03, frontEdge + (isShort ? 40 : 23), 14 * (isShort ? 1 : 0.62)]; return <g key={i}>{q > 0 && <circle cx={cx} cy={cy} r={n1(r * (1.3 + q * 0.6))} fill={BALLS[i][0]} opacity={0.75 * q} />}<circle cx={cx} cy={cy} r={r} fill={interpolateColors(q, [0, 1], [BALLS[i][2], BALLS[i][0]])} stroke={INK} strokeWidth={4 * body} /><circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.25} fill="#FFFFFF" opacity={0.4 + 0.6 * q} /></g>; })}
        {/* shadows, joined by a cord of light: the wave as seen from above */}
        <path d={cord} fill="none" stroke="#FFFFFF" strokeWidth={5 * body} opacity={0.5 * soft(t, LET_GO + 4, LET_GO + 36)} />
        <path d={balls.map((b) => ellipse(b.x + 5 * body, floor(b.z), b.r * 0.98, b.r * 0.55)).join("")} fill="#081A3A" opacity="0.5" />
        <Leg at={left} top={pivot(0) - 26 * body} /><Leg at={right} top={(isShort ? dial.y + dial.r : pivot(COUNT - 1) - 6 * body)} />
        <path d={comb(-1)} fill="none" stroke={INK} strokeWidth={15 * body} /><path d={comb(-1)} fill="none" stroke="#E9B23A" strokeWidth={8 * body} />
        {/* the harp: a bent beam, a peg for every string */}
        <path d={beam} fill="none" stroke={INK} strokeWidth={42 * body} /><path d={beam} fill="none" stroke="#9A5B2B" strokeWidth={32 * body} /><path d={beam} fill="none" stroke="#7A431B" strokeWidth={9 * body} transform={`translate(0 ${n1(10 * body)})`} /><path d={beam} fill="none" stroke="#E0A566" strokeWidth={5 * body} transform={`translate(0 ${n1(-9 * body)})`} />
        <path d={ellipse(left, pivot(0) - 26 * body, 25 * body) + ellipse(right, pivot(COUNT - 1) - 6 * body, 22 * body)} fill="#7A431B" stroke={INK} strokeWidth={5 * body} /><path d={ellipse(left, pivot(0) - 26 * body, 10 * body) + ellipse(right, pivot(COUNT - 1) - 6 * body, 9 * body)} fill={`url(#${id}brass)`} stroke={INK} strokeWidth={3 * body} />
        {balls.map((b) => { const top = b.y - b.r * 0.98; const y0 = pivot(b.i); const w = 13 * body; return <g key={b.i}><path d={`M${n1(b.x - w)} ${n1(y0)}L${n1(b.x)} ${n1(top)}L${n1(b.x + w)} ${n1(y0)}`} fill="none" stroke={INK} strokeWidth={4.2 * body} /><path d={`M${n1(b.x - w)} ${n1(y0)}L${n1(b.x)} ${n1(top)}L${n1(b.x + w)} ${n1(y0)}`} fill="none" stroke="#FFF6DC" strokeWidth={1.8 * body} /></g>; })}
        <path d={range(COUNT).flatMap((i) => [-1, 1].map((s) => ellipse(x(i) + s * 13 * body, pivot(i) - 6 * body, 6.5 * body))).join("")} fill="#FFC53D" stroke={INK} strokeWidth={3 * body} />
        {!isLite && isShort && range(COUNT).map((i) => <text key={i} x={x(i)} y={n1(pivot(i) - 17)} fontSize="17" fill="#FFE9C4" {...LETTERS}>{14 + i}</text>)}
        {[...balls].sort((a, b) => a.z - b.z).map((b) => {
          const [light, main, dark] = BALLS[b.i];
          const r = b.r;
          return (
            <g key={b.i} transform={`translate(${n1(b.x)} ${n1(b.y)})`}>
              <rect x={n1(-r * 0.2)} y={n1(-r * 1.2)} width={n1(r * 0.4)} height={n1(r * 0.34)} rx="2" fill="#FFC53D" stroke={INK} strokeWidth={3 * body} />
              <circle r={n1(r)} fill={main} stroke={INK} strokeWidth={5 * body} />
              <path d={`M${n1(r * 0.93)} ${n1(-r * 0.12)}A${n1(r * 0.93)} ${n1(r * 0.93)} 0 0 1 ${n1(-r * 0.66)} ${n1(r * 0.66)}A${n1(r * 1.3)} ${n1(r * 1.3)} 0 0 0 ${n1(r * 0.93)} ${n1(-r * 0.12)}Z`} fill={dark} />
              <path d={`${ellipse(-r * 0.34, -r * 0.4, r * 0.3, r * 0.22)}M${n1(r * 0.1)} ${n1(r * 0.78)}Q${n1(r * 0.5)} ${n1(r * 0.7)} ${n1(r * 0.72)} ${n1(r * 0.34)}Q${n1(r * 0.5)} ${n1(r * 0.56)} ${n1(r * 0.1)} ${n1(r * 0.78)}Z`} fill={light} /><circle cx={n1(-r * 0.4)} cy={n1(-r * 0.46)} r={n1(r * 0.12)} fill="#FFFFFF" />
            </g>
          );
        })}
        <path d={comb(1)} fill="none" stroke={INK} strokeWidth={15 * body} /><path d={comb(1)} fill="none" stroke="#E9B23A" strokeWidth={8 * body} />
        {!isShort && <><path d={ellipse(dial.x + 4, H - 14, 40, 9)} fill={INK} opacity="0.2" /><Rod d={`M${n1(dial.x)} ${n1(dial.y + 40)}V${H - 18}M${n1(dial.x - 24)} ${H - 16}h48`} w={8} fill="#9A5B2B" shine="#E0A566" edge={5} /></>}
        {/* the dial of the round; its bell rings when all meet */}
        <g transform={`translate(${n1(dial.x)} ${n1(dial.y)}) scale(${(dial.r / 78).toFixed(3)})`} stroke={INK}>
          <g transform={`rotate(${n1(ringing)} 0 -78)`}><path d="M-30 -84C-28 -118 28 -118 30 -84Z" fill="#FFC53D" strokeWidth="5" /><path d="M-19 -92C-17 -105 -8 -109 0 -109" stroke="#FFF3C9" strokeWidth="4" fill="none" /><circle cy="-114" r="6" fill="#DD1F26" strokeWidth="4" /></g>
          {met >= 0 && met < 44 && <path d={[-1, 1].map((s) => range(2).map((i) => `M${n1(s * (40 + i * 13 + met * 0.4))} -116q${s * 9} 13 ${s * 3} 28`).join("")).join("")} stroke="#E08A12" strokeWidth={n1(6 * hump(Math.sqrt(met / 44), 1))} fill="none" />}
          <circle r="78" fill={`url(#${id}brass)`} strokeWidth="6" /><circle r="64" fill="#FFFDF4" strokeWidth="4" />
          <path d={`M0 0V-58A58 58 0 ${turn % 360 > 180 ? 1 : 0} 1 ${n1(Math.sin((turn * Math.PI) / 180) * 58)} ${n1(-Math.cos((turn * Math.PI) / 180) * 58)}Z`} fill="#BFD9FF" stroke="none" />
          {met >= 0 && met < 36 && <circle r="58" fill="#BFD9FF" stroke="none" opacity={(1 - soft(met, 4, 36)).toFixed(3)} />}
          <path d={range(24).map((i) => { const a = (i / 24) * Math.PI * 2; const q = i % 12 === 0 ? 42 : i % 6 === 0 || i % 8 === 0 ? 48 : 54; return `M${n1(Math.sin(a) * q)} ${n1(-Math.cos(a) * q)}L${n1(Math.sin(a) * 60)} ${n1(-Math.cos(a) * 60)}`; }).join("")} strokeWidth="4" />
          <path d="M-5 10L0 -52L5 10Z" fill="#DD1F26" strokeWidth="3" transform={`rotate(${n1(turn)})`} /><circle r="8" fill="#FFC53D" strokeWidth="4" />
        </g>
      </g>
    </Full>
  );
};

/** Effects of pack 16: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack16 = {
  scene: { slinkySteps: SlinkyWalk, bouncingMarbles: MarbleCourt, gyroscope: GyroStand, dominoRing: DominoGorge, pendulumWave: PendulumHarp },
  object: { gyroscope: [GyroRings, 6], dominoRing: [DominoCircle, 6], pendulumWave: [PendulumStar, 6] },
} satisfies Pack;
