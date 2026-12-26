import React, { useId } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { box, type Camera, cameraOf, type Dot, n1, open, oval, type Place, plainId, poly, sheetOf } from "./pack31Page";
import { blend, rollOn, settleIn, soft } from "./softMotion";

/**
 * `doorsOpen`: the corridor of an office floor, built like an architect's model without a ceiling, so that no cut edge is needed.
 * In 9:16 we go along it, in 16:9 past one side of it. Doors as in German offices: a leaf of 0.9 x 2.1 m in a steel frame, a lever
 * handle at 1.05 m, a room plate beside it, a sign that stands out from the wall. They open into their rooms; the light on the floor
 * is as wide as the leaf lets it. Lengths are metres, times are ticks.
 */
const EYE = 2.95;
const [WALL, LEAF, TALL, HALF] = [2.5, 0.96, 2.1, 2.1]; // height of a wall, width and height of a door, half the corridor
const FIRST = 40; // the first door opens
const COLD = { wall: "#C9D4EA", low: "#A9B9D8", cap: "#F1F5FC", wood: "#A98663", woodD: "#8A6B4C", floor: "#B9C6DF" };
const WARM = { wall: "#FBEBD0", low: "#E7CDA6", cap: "#FFFDF6", wood: "#D79A55", woodD: "#B87C3C", floor: "#D9DCE8" };
/** A place on a wall: `s` along it, `y` up, `d` into the room behind it (below 0: out into the corridor). */
type On = (s: number, y: number, d: number) => Place;
const WORDS = ["JOB", "TEAM", "ENGLISH", "JOB", "START", "TEAM", "JOB", "ENGLISH"];

/** What is behind a door: floor, wall, a window with the morning in it, a desk with a screen, a plant. */
const Room: React.FC<{ c: Camera; on: On; s: number; line: number; seed: number; isWide: boolean; eye: number }> = ({ c, on, s, line, seed, isWide, eye }) => {
  const off = (d: number) => s + ((s - eye) * d) / 8; // 16:9: what stands so deep in the room is seen in the middle of its door
  const q = (a: number, b: number, y0: number, y1: number, d: number) => c.face([on(a, y0, d), on(b, y0, d), on(b, y1, d), on(a, y1, d)]);
  const [l, r] = isWide ? [off(2.6) - 1.4, off(2.6) + 1.4] : [s - 1.4, s + 4.2];
  const plant = c.put(on(isWide ? off(1.1) + 0.3 : s + 0.62, 0, isWide ? 1.1 : 0.62));
  const u = c.sizeAt(on(s + 0.4, 0, 1));
  return (
    <g strokeLinejoin="round">
      <path d={q(l, r, -0.1, 3, 2.6)} fill="#FFF1C9" /><path d={c.face([on(l, 0, 0), on(r, 0, 0), on(r, 0, 2.6), on(l, 0, 2.6)])} fill="#F5CE85" />
      {!isWide && <path d={c.face([on(s + 2.4, -0.1, 0), on(s + 2.4, -0.1, 3), on(s + 2.4, 3, 3), on(s + 2.4, 3, 0)])} fill="#FFE7AE" />}
      {isWide ? (
        <g stroke={INK} strokeWidth={n1(line * 0.7)}>
          <path d={q(off(2.6) - 0.5, off(2.6) + 0.5, 0.95, 2.05, 2.58)} fill="#BFE0FF" /><path d={(([x, y]) => oval(x, y, u * 0.16))(c.put(on(off(2.6) + (seed % 2 ? 0.22 : -0.22), 1.72, 2.57)))} fill="#FFE08A" stroke="none" /><path d={c.stroke([on(off(2.6), 0.95, 2.57), on(off(2.6), 2.05, 2.57)])} />
          <path d={q(off(1.7) - 0.5, off(1.7) + 0.06, 0.66, 0.74, 1.7)} fill="#D79A55" /><path d={c.stroke([on(off(1.7) - 0.44, 0.66, 1.7), on(off(1.7) - 0.44, 0, 1.7)]) + c.stroke([on(off(1.7), 0.66, 1.7), on(off(1.7), 0, 1.7)])} /><path d={q(off(1.7) - 0.4, off(1.7) - 0.05, 0.84, 1.1, 1.72)} fill="#1F6FEB" /><path d={c.stroke([on(off(1.7) - 0.22, 0.74, 1.72), on(off(1.7) - 0.22, 0.84, 1.72)])} />
        </g>
      ) : (
        <g stroke={INK} strokeWidth={n1(line * 0.7)}>
          <path d={c.face([on(s + 2.38, 1, 0.5), on(s + 2.38, 1, 1.7), on(s + 2.38, 2.05, 1.7), on(s + 2.38, 2.05, 0.5)])} fill="#BFE0FF" /><path d={c.stroke([on(s + 2.37, 1, 1.1), on(s + 2.37, 2.05, 1.1)])} />
          <path d={c.face([on(s + 1.5, 0.74, 0.3), on(s + 2.2, 0.74, 0.3), on(s + 2.2, 0.74, 1.6), on(s + 1.5, 0.74, 1.6)]) + c.face([on(s + 1.5, 0.66, 0.3), on(s + 1.5, 0.74, 0.3), on(s + 1.5, 0.74, 1.6), on(s + 1.5, 0.66, 1.6)])} fill="#D79A55" /><path d={c.face([on(s + 1.9, 0.84, 0.5), on(s + 1.9, 1.16, 0.5), on(s + 1.9, 1.16, 1), on(s + 1.9, 0.84, 1)])} fill="#1F6FEB" />
        </g>
      )}
      <g transform={`translate(${n1(plant[0])} ${n1(plant[1])}) scale(${(u / 100).toFixed(3)})`} stroke={INK} strokeWidth={n1((line * 70) / u)}><path d="M0 -26Q-34 -40 -30 -84Q-6 -66 0 -26Q4 -74 28 -92Q40 -48 0 -26Q-6 -84 2 -112Q18 -76 0 -26Z" fill="#22A05A" /><path d="M-15 -28H15L11 0H-11Z" fill="#DD1F26" /></g>
    </g>
  );
};

/** One door in its frame; `k` = how far it is open, 0 to 1. */
const Door: React.FC<{ c: Camera; on: On; s: number; k: number; id: string; seed: number; isWide: boolean; eye?: number }> = ({ c, on, s, k, id, seed, isWide, eye = 0 }) => {
  const [a, b] = [s - LEAF / 2, s + LEAF / 2];
  const u = c.sizeAt(on(s, 1, 0));
  const line = Math.min(5, Math.max(1.6, u * 0.022));
  const lit = soft(k, 0, 0.7);
  const wood = blend(COLD.wood, WARM.wood, lit);
  const turn = k * (isWide ? 1.68 : 1.5);
  // along the corridor the hinges are on the near side: the first gap opens far away from us and then we look into the room
  const [root, way] = isWide ? [b, -1] : [a, 1];
  const leaf = (q: number, y: number, thick = 0): Place => on(root + way * (LEAF * q * Math.cos(turn) + thick * Math.sin(turn)), y, LEAF * q * Math.sin(turn) - thick * Math.cos(turn));
  const panel = (q0: number, q1: number, y0: number, y1: number, thick = 0) => c.face([leaf(q0, y0, thick), leaf(q1, y0, thick), leaf(q1, y1, thick), leaf(q0, y1, thick)]);
  const hole = c.face([on(a, 0, 0), on(b, 0, 0), on(b, TALL, 0), on(a, TALL, 0)]);
  const f = 0.075;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <clipPath id={id}><path d={hole} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={hole} fill="#FFE3A0" />
        {k > 0.01 && <Room c={c} on={on} s={s} line={line} seed={seed} isWide={isWide} eye={eye} />}
        {/* the leaf: wood, a window slit, handle and lock, a steel foot plate */}
        <path d={panel(0, 1, 0, TALL)} fill={wood} stroke={INK} strokeWidth={n1(line)} />
        <path d={range(3).map((i) => c.stroke([leaf(0.14 + i * 0.2, 0.3), leaf(0.14 + i * 0.2, 2)])).join("")} stroke={blend(COLD.woodD, WARM.woodD, lit)} strokeWidth={n1(line * 0.6)} fill="none" />
        <path d={panel(0.02, 0.98, 0.03, 0.22)} fill="#C3CDDF" stroke={INK} strokeWidth={n1(line * 0.5)} />
        <path d={panel(0.66, 0.82, 1.2, 1.92)} fill={blend("#8FA6CF", "#FFF6D8", lit)} stroke={INK} strokeWidth={n1(line * 0.7)} />
        <path d={c.stroke([leaf(0.9, 1.05, 0.05), leaf(0.7, 1.05, 0.05)])} stroke={INK} strokeWidth={n1(u * 0.075)} /><path d={c.stroke([leaf(0.9, 1.05, 0.05), leaf(0.7, 1.05, 0.05)])} stroke="#F1F5FC" strokeWidth={n1(u * 0.036)} />
        <path d={(([x, y]) => oval(x, y, u * 0.022))(c.put(leaf(0.9, 0.93, 0.02)))} fill={INK} />
        {turn > 0.05 && <path d={c.face([leaf(1, 0), leaf(1, 0, 0.05), leaf(1, TALL, 0.05), leaf(1, TALL)])} fill={WARM.woodD} stroke={INK} strokeWidth={n1(line * 0.6)} />}
      </g>
      {/* steel frame */}
      <path d={c.face([on(a - f, 0, -0.02), on(a, 0, -0.02), on(a, TALL, -0.02), on(a - f, TALL + f, -0.02)]) + c.face([on(b + f, 0, -0.02), on(b, 0, -0.02), on(b, TALL, -0.02), on(b + f, TALL + f, -0.02)]) + c.face([on(a - f, TALL + f, -0.02), on(b + f, TALL + f, -0.02), on(b, TALL, -0.02), on(a, TALL, -0.02)])} fill={blend("#5B6E94", "#FFC53D", lit)} stroke={INK} strokeWidth={n1(line * 0.8)} />
      {/* room plate with two blank lines, light switch */}
      <path d={c.face([on(a - 0.42, 1.42, -0.02), on(a - 0.16, 1.42, -0.02), on(a - 0.16, 1.68, -0.02), on(a - 0.42, 1.68, -0.02)])} fill="#FFFFFF" stroke={INK} strokeWidth={n1(line * 0.6)} />
      <path d={c.stroke([on(a - 0.38, 1.6, -0.03), on(a - 0.2, 1.6, -0.03)]) + c.stroke([on(a - 0.38, 1.51, -0.03), on(a - 0.26, 1.51, -0.03)])} stroke="#1F6FEB" strokeWidth={n1(line * 0.9)} />
    </g>
  );
};

/** The sign over a door that stands out from the wall and looks along the corridor (9:16) or lies on it (16:9). */
const Flag: React.FC<{ c: Camera; from: Place; right: Place; wide: number; word: string; lit: number }> = ({ c, from: [x, y, z], right, wide, word, lit }) => {
  const h = 0.3;
  const p = (u: number, v: number): Place => [x + right[0] * u, y - v, z + right[2] * u];
  const u = c.sizeAt([x, y, z]);
  const line = Math.min(4.5, Math.max(1.4, u * 0.02));
  return (
    <g strokeLinejoin="round">
      <path d={c.face([p(0.03, 0.04), p(wide + 0.03, 0.04), p(wide + 0.03, h + 0.04), p(0.03, h + 0.04)])} fill={INK} />
      <path d={c.face([p(0, 0), p(wide, 0), p(wide, h), p(0, h)])} fill={blend("#6E7F9F", "#22A05A", lit)} stroke={INK} strokeWidth={n1(line)} />
      <text transform={c.lay(p(wide / 2, h * 0.79), right, [0, -1, 0])} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.27" fill="#FFFFFF">{word}</text>
    </g>
  );
};

/** Light that lies on the floor before an open door, as wide as the leaf lets it; it runs out softly. */
const Fallen: React.FC<{ c: Camera; on: On; s: number; k: number; reach: number; id: string; isNearHinge?: boolean }> = ({ c, on, s, k, reach, id, isNearHinge }) => {
  if (k <= 0) return null;
  const gap = LEAF * Math.min(1, k * 1.25);
  const [a, b] = isNearHinge ? [s + LEAF / 2 - gap, s + LEAF / 2] : [s - LEAF / 2, s - LEAF / 2 + gap];
  const far = reach * soft(k, 0, 0.9);
  const fan = 0.32 * far;
  const [p, q] = [c.put(on(s, 0, 0)), c.put(on(s, 0, -far - 0.01))];
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={n1(p[0])} y1={n1(p[1])} x2={n1(q[0])} y2={n1(q[1])}><stop offset="0" stopColor="#FFF0BE" /><stop offset="0.4" stopColor="#FFDC85" stopOpacity="0.85" /><stop offset="1" stopColor="#FFD166" stopOpacity="0" /></linearGradient>
      <path d={c.face([on(a, 0, 0), on(b, 0, 0), on(b + fan, 0, -far), on(a - fan, 0, -far)])} fill={`url(#${id})`} />
    </>
  );
};

const Motes: React.FC<{ c: Camera; t: number; k: number; places: (i: number) => Place; size: number }> = ({ c, t, k, places, size }) => (
  <path d={range(34).map((i) => { const [x, y, z] = places(i); const p = c.put([x + Math.sin(t / 60 + i * 2) * 0.16, y + Math.sin(t / 75 + i) * 0.22, z + Math.cos(t / 80 + i * 3) * 0.12]); return oval(p[0], p[1], size * mix(0.5, 1.2, pick(i, "mote"))); }).join("")} fill="#FFFFFF" stroke="#E0A211" strokeWidth={n1(size * 0.35)} opacity={(k * 0.85).toFixed(3)} />
);

/* ------------------------------------------------------------------ 9:16, along the corridor */
const END = 16.4;
const STEP = 2.7;
const Along: React.FC<{ t: number; W: number; H: number; near: number; id: string }> = ({ t, W, H, near, id }) => {
  const go = 4.9 * (1 - Math.exp(-rollOn(t + 10, 20) / 92)) + 0.0012 * rollOn(t, 60);
  const sway = Math.sin(t / 88) * 0.7;
  const c = cameraOf({ at: [Math.sin(t / 120) * 0.12, EYE, go], turn: sway, tilt: 0, zoom: 980, x: W / 2, y: near - 4 });
  const left: On = (s, y, d) => [-HALF - d, y, s];
  const right: On = (s, y, d) => [HALF + d, y, s];
  const doors = range(10).map((i) => { const n = Math.floor(i / 2); const isLeft = i % 2 === 0; const s = 4.75 + n * STEP; const from = FIRST + (i - 2) * 11; return { i, s, isLeft, on: isLeft ? left : right, k: i < 2 ? 0 : soft(t, from, from + 44) }; }).filter((q) => q.s > go + 2.2 && q.s < END - 0.8);
  const last = soft(t, FIRST + 66, FIRST + 118); // the double door at the end
  const lit = soft(t, FIRST, FIRST + 110);
  const start = go + 2.4;
  const side = (on: On) => c.face([on(start, 0, 0), on(END, 0, 0), on(END, WALL, 0), on(start, WALL, 0)]);
  const cap = (on: On) => c.face([on(start, WALL, 0), on(END, WALL, 0), on(END, WALL, 0.24), on(start, WALL, 0.24)]);
  const floor = (a: number, b: number, z0: number, z1: number) => c.face([[a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1]]);
  const wall = blend(COLD.wall, WARM.wall, lit * 0.85);
  const low = blend(COLD.low, WARM.low, lit * 0.8);
  const wide = 0.85 * last;
  const glow = c.put([0, 1.1, END]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFF6D8" stopOpacity="1" /><stop offset="0.4" stopColor="#FFD66B" stopOpacity="0.6" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}c`} gradientUnits="userSpaceOnUse" x1="0" y1={n1(c.put([0, 0, END])[1])} x2="0" y2={H}><stop offset="0" stopColor="#FFF1C2" /><stop offset="0.5" stopColor="#FFDD8C" stopOpacity="0.85" /><stop offset="1" stopColor="#FFD37A" stopOpacity="0.35" /></linearGradient>
      </defs>
      <path d={floor(-HALF, HALF, start, END)} fill={blend(COLD.floor, WARM.floor, lit)} />
      <path d={range(18).map((i) => { const z = Math.ceil(start / 0.9) * 0.9 + i * 0.9; return z < END ? c.stroke([[-HALF, 0, z], [HALF, 0, z]]) : ""; }).join("") + [-1.05, 1.05].map((x) => c.stroke([[x, 0, start], [x, 0, END]])).join("")} stroke={blend("#9FAECB", "#BFC3D3", lit)} strokeWidth="2.200" fill="none" />
      {/* the runner */}
      <path d={floor(-0.62, 0.62, start, END)} fill={blend("#8FA5CF", "#A9C4F2", lit)} stroke={INK} strokeWidth="3" /><path d={floor(-0.54, -0.48, start, END) + floor(0.48, 0.54, start, END)} fill={blend("#C9D4EA", "#FFFDF6", lit)} />
      {/* light from the rooms, then the light from the end that comes towards us */}
      {doors.map((q) => <Fallen key={q.i} c={c} on={q.on} s={q.s} k={q.k} reach={3.9} id={`${id}l${q.i}`} isNearHinge />)}
      {last > 0 && <path d={c.face([[-wide, 0, END], [wide, 0, END], [wide * 1.7, 0, mix(END, start, soft(t, FIRST + 74, FIRST + 150))], [-wide * 1.7, 0, mix(END, start, soft(t, FIRST + 74, FIRST + 150))]])} fill={`url(#${id}c)`} opacity="0.9" />}
      {/* the end of the corridor */}
      <path d={c.face([[-HALF, 0, END], [HALF, 0, END], [HALF, WALL, END], [-HALF, WALL, END]])} fill={blend(wall, "#FFFFFF", 0.25)} stroke={INK} strokeWidth="3" />
      <path d={c.face([[-0.9, 0, END], [0.9, 0, END], [0.9, 2.05, END], [-0.9, 2.05, END]])} fill={blend("#8FA6CF", "#FFF6D8", soft(last, 0, 0.4))} stroke={INK} strokeWidth="3.600" />
      {last > 0.02 && <g opacity={soft(last, 0, 0.4).toFixed(3)}><path d={c.face([[-0.9, 0, END], [0.9, 0, END], [0.9, 0.75, END], [-0.9, 0.75, END]])} fill="#8FD6A4" /><path d={(([x, y]) => oval(x, y, c.sizeAt([0, 0, END]) * 0.3))(c.put([0, 1.05, END]))} fill="#FFC53D" stroke={INK} strokeWidth="2.400" /><path d={c.face([[-0.9, 0, END], [0.9, 0, END], [0.9, 0.62, END], [0.3, 0.8, END], [-0.3, 0.66, END], [-0.9, 0.82, END]])} fill="#3DBB74" stroke={INK} strokeWidth="2.400" /></g>}
      {[-1, 1].map((e) => { const a = last * 1.7; const p = (q: number, y: number): Place => [e * (0.9 - 0.9 * q * Math.cos(a)), y, END - 0.9 * q * Math.sin(a)]; return <g key={e} stroke={INK} strokeLinejoin="round"><path d={c.face([p(0, 0), p(1, 0), p(1, 2.05), p(0, 2.05)])} fill={blend("#4C6FAE", "#2F78E6", lit)} strokeWidth="3" /><path d={c.face([p(0.2, 1.05), p(0.8, 1.05), p(0.8, 1.85), p(0.2, 1.85)])} fill="#DCEBFF" strokeWidth="2.200" /><path d={c.stroke([p(0.88, 0.9), p(0.88, 1.25)])} strokeWidth="4" stroke="#FFC53D" /></g>; })}
      {last > 0 && <path d={oval(glow[0], glow[1], 210, 170)} fill={`url(#${id}g)`} opacity={(last * (0.62 + 0.06 * Math.sin(t / 30))).toFixed(3)} />}
      <Flag c={c} from={[-0.78, 2.42, END - 0.03]} right={[1, 0, 0]} wide={1.56} word="WILLKOMMEN" lit={last} />
      {/* the two walls: paint, darker foot, skirting, the free upper edge of the model */}
      {([[left, 1], [right, 0]] as const).map(([on, isLeft]) => (
        <g key={isLeft} strokeLinejoin="round">
          <path d={side(on)} fill={blend(wall, isLeft ? "#FFFFFF" : "#8FA6CF", isLeft ? 0.12 : 0.14)} stroke={INK} strokeWidth="3.600" />
          <path d={c.face([on(start, 0, 0), on(END, 0, 0), on(END, 0.95, 0), on(start, 0.95, 0)])} fill={low} /><path d={c.stroke([on(start, 0.95, 0), on(END, 0.95, 0)])} stroke={INK} strokeWidth="2.200" />
          <path d={c.face([on(start, 0, 0), on(END, 0, 0), on(END, 0.09, 0), on(start, 0.09, 0)])} fill="#4A5874" />
          <path d={cap(on)} fill={blend(COLD.cap, WARM.cap, lit)} stroke={INK} strokeWidth="3.600" />
        </g>
      ))}
      {doors.slice().sort((a, b) => b.s - a.s).map((q) => (
        <React.Fragment key={q.i}>
          <Door c={c} on={q.on} s={q.s} k={q.k} id={`${id}d${q.i}`} seed={q.i} isWide={false} />
          <Beside c={c} on={q.on} s={q.s + STEP / 2} kind={q.i % 5} t={t} lit={lit} />
          <Flag c={c} from={q.isLeft ? [-HALF, 2.46, q.s] : [HALF - 0.95, 2.46, q.s]} right={[1, 0, 0]} wide={0.95} word={WORDS[q.i % WORDS.length]} lit={q.k} />
        </React.Fragment>
      ))}
      <Motes c={c} t={t} k={lit} size={3.4} places={(i) => [mix(-1.7, 1.7, pick(i, "mx")), mix(0.2, 1.9, pick(i, "my")), go + mix(3.6, 9.5, pick(i, "mz"))]} />
    </>
  );
};

/** What stands or hangs between two doors: a plant, a bench, an extinguisher with its sign, a notice board, a clock. */
const Beside: React.FC<{ c: Camera; on: On; s: number; kind: number; t: number; lit: number }> = ({ c, on, s, kind, t, lit }) => {
  const foot = on(s, 0, -0.3);
  if (c.far(foot) < 2.6) return null;
  const u = c.sizeAt(foot);
  const line = Math.min(4.5, Math.max(1.4, u * 0.02));
  const q = (a: number, b: number, y0: number, y1: number, d = -0.02) => c.face([on(a, y0, d), on(b, y0, d), on(b, y1, d), on(a, y1, d)]);
  const [x, y] = c.put(foot);
  const e = { stroke: INK, strokeWidth: n1(line), strokeLinejoin: "round" as const };
  if (kind === 0) return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(u / 100).toFixed(3)})`} stroke={INK} strokeWidth={n1((line * 100) / u)} strokeLinejoin="round">
      <path d={oval(4, 0, 30, 8)} fill={INK} opacity="0.2" stroke="none" />
      {[[-34, 0.9], [34, 1], [-12, 1.25], [14, 1.2]].map(([a, k], i) => <path key={i} transform={`translate(0 -36) rotate(${n1(a + Math.sin(t / 40 + i) * 1.6)}) scale(${k})`} d="M0 0C-24 -22 -20 -56 0 -74C20 -56 24 -22 0 0ZM0 -4V-60" fill={blend("#3C8763", i % 2 ? "#22A05A" : "#3DBB74", lit)} />)}
      <path d="M-20 -38H20L15 0H-15Z" fill={blend("#8693AE", "#FFFDF6", lit)} /><path d="M-22 -42H22V-34H-22Z" fill="#FFFFFF" />
    </g>
  );
  if (kind === 1) return (
    <g {...e}><path d={c.stroke([on(s - 0.05, 0, -0.42), on(s - 0.05, 0.42, -0.42)]) + c.stroke([on(s + 0.65, 0, -0.42), on(s + 0.65, 0.42, -0.42)])} strokeWidth={n1(u * 0.05)} /><path d={c.face([on(s - 0.15, 0.44, -0.46), on(s + 0.75, 0.44, -0.46), on(s + 0.75, 0.44, -0.04), on(s - 0.15, 0.44, -0.04)])} fill={blend("#6E7F9F", "#FFC53D", lit)} /><path d={q(s - 0.15, s + 0.75, 0.38, 0.44, -0.46)} fill="#B87C3C" /><path d={q(s - 0.15, s + 0.75, 0.6, 0.95, -0.04)} fill={blend("#6E7F9F", "#FFC53D", lit)} /></g>
  );
  if (kind === 2) return (
    <g {...e}><path d={q(s - 0.12, s + 0.12, 1.55, 1.8)} fill="#DD1F26" /><path d={c.stroke([on(s, 1.6, -0.03), on(s, 1.75, -0.03)])} stroke="#FFFFFF" strokeWidth={n1(u * 0.05)} /><path d={q(s - 0.08, s + 0.1, 0.75, 1.25, -0.1)} fill="#DD1F26" /><path d={q(s - 0.02, s + 0.05, 1.25, 1.36, -0.1)} fill={INK} /><path d={q(s - 0.08, s + 0.1, 0.95, 1.08, -0.11)} fill="#FFFFFF" strokeWidth={n1(line * 0.6)} /></g>
  );
  if (kind === 3) return (
    <g {...e}><path d={q(s - 0.4, s + 0.4, 1.1, 1.8)} fill="#D9A566" /><path d={q(s - 0.32, s - 0.08, 1.4, 1.72, -0.03) + q(s + 0.06, s + 0.32, 1.3, 1.6, -0.03)} fill="#FFFFFF" strokeWidth={n1(line * 0.6)} /><path d={q(s - 0.3, s - 0.06, 1.16, 1.32, -0.03)} fill="#FFE08A" strokeWidth={n1(line * 0.6)} /></g>
  );
  return <g {...e}><path d={poly(range(20).map((i) => { const a = (i / 20) * Math.PI * 2; return c.put(on(s + Math.cos(a) * 0.24, 1.75 + Math.sin(a) * 0.24, -0.03)); }))} fill="#FFFFFF" /><path d={c.stroke([on(s, 1.92, -0.03), on(s, 1.75, -0.03), on(s + Math.sin(t / 240) * 0.12, 1.75 + Math.cos(t / 240) * 0.12, -0.03)])} fill="none" /></g>;
};

/* ------------------------------------------------------------------ 16:9, past one side of the corridor */
const Past: React.FC<{ t: number; W: number; H: number; near: number; id: string }> = ({ t, W, H, near, id }) => {
  const size = Math.max(40, ((H - near) / 250) * 66); // pixels of a metre at the wall
  const deep = 8;
  const go = mix(-1.1, 0.9, soft(t, -10, 170)) + Math.sin(t / 130) * 0.12 * soft(t, 100, 200);
  const c = cameraOf({ at: [go, 2.72, -deep], turn: 0, tilt: 0, zoom: size * deep, x: W / 2, y: near - 8 });
  const wide = W / size / 2 + 1.6;
  const on: On = (s, y, d) => [s, y, d];
  const every = 2.74;
  const many = 2 * Math.floor(wide / every) + 1;
  const doors = range(many).map((i) => { const s = (i - (many - 1) / 2) * every; const from = FIRST + 10 + Math.abs(i - Math.round(many * 0.22)) * 9; return { i, s, k: i % 6 === 4 ? soft(t, from + 60, from + 108) : soft(t, from, from + 44) }; });
  const lit = soft(t, FIRST, FIRST + 100);
  const [l, r] = [-wide - 3, wide + 3];
  const wall = blend(COLD.wall, WARM.wall, lit * 0.85);
  const front = -4.2;
  const floorAt = (z: number) => c.stroke([[l, 0, z], [r, 0, z]]);
  return (
    <>
      <path d={c.face([[l, 0, front], [r, 0, front], [r, 0, 0], [l, 0, 0]])} fill={blend(COLD.floor, WARM.floor, lit)} />
      <path d={[-0.9, -1.8, -2.7, -3.6].map(floorAt).join("") + range(Math.ceil((r - l) / 1.2)).map((i) => c.stroke([[l + i * 1.2, 0, 0], [l + i * 1.2, 0, front]])).join("")} stroke={blend("#9FAECB", "#BFC3D3", lit)} strokeWidth="1.800" fill="none" />
      <path d={c.face([[l, 0, -2.5], [r, 0, -2.5], [r, 0, -1.3], [l, 0, -1.3]])} fill={blend("#8FA5CF", "#A9C4F2", lit)} stroke={INK} strokeWidth="2.600" /><path d={c.face([[l, 0, -2.4], [r, 0, -2.4], [r, 0, -2.33], [l, 0, -2.33]]) + c.face([[l, 0, -1.47], [r, 0, -1.47], [r, 0, -1.4], [l, 0, -1.4]])} fill={blend("#8FA6CF", "#FFE08A", lit)} />
      {doors.map((q) => <Fallen key={q.i} c={c} on={on} s={q.s} k={q.k} reach={4.2} id={`${id}l${q.i}`} />)}
      <path d={c.face([[l, 0, 0], [r, 0, 0], [r, WALL, 0], [l, WALL, 0]])} fill={wall} stroke={INK} strokeWidth="3" />
      <path d={c.face([[l, 0, 0], [r, 0, 0], [r, 0.95, 0], [l, 0.95, 0]])} fill={blend(COLD.low, WARM.low, lit * 0.8)} /><path d={c.stroke([[l, 0.95, 0], [r, 0.95, 0]])} stroke={INK} strokeWidth="1.800" /><path d={c.face([[l, 0, 0], [r, 0, 0], [r, 0.09, 0], [l, 0.09, 0]])} fill="#4A5874" />
      <path d={c.face([[l, WALL, 0], [r, WALL, 0], [r, WALL, 0.5], [l, WALL, 0.5]])} fill={blend(COLD.cap, WARM.cap, lit)} stroke={INK} strokeWidth="3" />
      {doors.map((q) => (
        <React.Fragment key={q.i}>
          <Door c={c} on={on} s={q.s} k={q.k} id={`${id}d${q.i}`} seed={q.i} isWide eye={go} />
          <Beside c={c} on={on} s={q.s + every / 2} kind={(q.i * 3) % 5} t={t} lit={lit} />
          <Flag c={c} from={[q.s - 0.48, 2.47, -0.06]} right={[1, 0, 0]} wide={0.96} word={WORDS[q.i % WORDS.length]} lit={q.k} />
        </React.Fragment>
      ))}
      <Motes c={c} t={t} k={lit} size={2.6} places={(i) => [mix(-wide, wide, pick(i, "mx")), mix(0.2, 1.7, pick(i, "my")), mix(-3, -0.6, pick(i, "mz"))]} />
    </>
  );
};

export const DoorsOpen: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plainId(useId());
  if (!isOn) return null;
  const { isShort, near } = sheetOf(props.zone, W, H);
  const come = soft(t, -4, 22);
  return <Full opacity={seen * come}><g transform={`translate(0 ${n1((1 - come) * 70)})`}>{isShort ? <Along t={t} W={W} H={H} near={near} id={id} /> : <Past t={t} W={W} H={H} near={near} id={id} />}</g></Full>;
};

/* ------------------------------------------------------------------ round the object, in units of its board */
/** A double door behind the object: it swings open towards us and lets the light out. */
export const DoorBehind: React.FC<ObjectFx> = (props) => {
  const id = plainId(useId());
  const { t, W, H, isOn, seen } = useFx(props, 22);
  if (!isOn) return null;
  const isShort = H > W;
  const { object, k: unit } = sheetOf(props.zone, W, H);
  const top = -Math.min((props.room ?? 30) - 8, isShort ? 26 : 22);
  const foot = 196;
  const beside = Math.min(object.x, W - object.x - object.size) / unit + 14;
  const [l, r] = [14, 186];
  const come = settleIn(t + 4, 26);
  const k = soft(t, 46, 104);
  const a = k * 1.95; // a leaf turns past the right angle
  const half = (r - l) / 2;
  const deep = 620; // how far the eye is away: what comes nearer grows
  const reachOf = (q: number) => Math.min(half * q * -Math.cos(a), beside * q);
  const leafAt = (e: number, q: number, y: number): Dot => {
    const near = half * q * Math.sin(a);
    const g = deep / (deep - near);
    const x = (e < 0 ? l : r) - e * (a < Math.PI / 2 ? half * q * Math.cos(a) : -reachOf(q));
    return [100 + (x - 100) * g, 90 + (y - 90) * g];
  };
  const breath = 1 + 0.03 * Math.sin(t / 32);
  return (
    <OnObject size={props.size} opacity={seen * soft(come, 0, 0.6)} isBehind>
      <defs>
        <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx="100" cy="112" r="150"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.45" stopColor="#FFF1C2" /><stop offset="1" stopColor="#FFC53D" /></radialGradient>
        <radialGradient id={`${id}h`}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.85" /><stop offset="0.55" stopColor="#FFD66B" stopOpacity="0.35" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient>
      </defs>
      {k > 0 && <path d={oval(100, 100, 178 * breath, 128 * breath)} fill={`url(#${id}h)`} opacity={k.toFixed(3)} />}
      <path d={box(l - 9, top - 9, r - l + 18, foot - top + 9)} fill="#C3CDDF" stroke={INK} strokeWidth="4.500" />
      <path d={box(l, top, r - l, foot - top)} fill={k > 0 ? `url(#${id}l)` : "#FFE08A"} stroke={INK} strokeWidth="3" />
      {k > 0 && <path d={range(9).map((i) => { const m = -Math.PI * (0.06 + i * 0.11) + Math.sin(t / 90) * 0.03; const w = 0.035 + (i % 2) * 0.02; const far = (g: number): Dot => { const [u, v] = [Math.cos(g), Math.sin(g)]; const s = Math.min((half - 2) / Math.max(0.01, Math.abs(u)), v < 0 ? (124 - top) / -v : 999); return [100 + u * s, 124 + v * s]; }; return poly([[100, 124], far(m - w), far(m + w)]); }).join("")} fill="#FFFFFF" opacity={(k * 0.6).toFixed(3)} />}
      {[-1, 1].map((e) => {
        const p = (q: number, y: number) => leafAt(e, q, y);
        const quad = (q0: number, q1: number, y0: number, y1: number) => poly([p(q0, y0), p(q1, y0), p(q1, y1), p(q0, y1)]);
        const tall = foot - top;
        const isBack = a > Math.PI / 2;
        return (
          <g key={e} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
            <path d={quad(0, 1, top, foot)} fill={isBack ? "#D79A55" : "#C98A45"} strokeWidth="4" />
            <path d={quad(0.16, 0.84, top + tall * 0.08, top + tall * 0.45) + quad(0.16, 0.84, top + tall * 0.54, top + tall * 0.92)} fill={isBack ? "#E8B775" : "#D79A55"} strokeWidth="2.600" />
            <path d={open([p(0.22, top + tall * 0.12), p(0.22, top + tall * 0.41)]) + open([p(0.22, top + tall * 0.58), p(0.22, top + tall * 0.88)])} stroke="#F8DDB0" strokeWidth="2.600" fill="none" />
            <path d={open([p(0.92, top + tall * 0.47), p(0.92, top + tall * 0.55)])} stroke={INK} strokeWidth="7" /><path d={open([p(0.92, top + tall * 0.47), p(0.92, top + tall * 0.55)])} stroke="#FFC53D" strokeWidth="3.600" />
          </g>
        );
      })}
    </OnObject>
  );
};
