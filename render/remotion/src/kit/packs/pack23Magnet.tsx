import React, { useId, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { type Card, cardAt, COUNT, flockOf, project, RING, ringAngle, slotOf } from "./pack23Flock";
import { between01, box, ellipse, fine, type Page, pageOf, poly, type Spot } from "./pack23Stage";
import { RayFan, reachOf } from "./pack23Light";
import { blend, bump, nudge, soft } from "./softMotion";

/**
 * jobMagnet: a swarm of several hundred job cards drifts in, the object draws them into one ring that goes round it. One card after the
 * other is lifted out, gets its green tick and slides out of the picture; it comes back below and is laid on the stack of its town.
 */
const TONES = ["#1F6FEB", "#FFC53D", "#DD1F26", "#22A05A"];
/** Most cards are blue, so the swarm reads as one thing. */
const toneOf = (i: number) => { const v = between01(i, "tone"); return v < 0.62 ? 0 : v < 0.82 ? 1 : v < 0.91 ? 2 : 3; };
const TOWNS = ["Hamburg", "Berlin", "München"] as const;
/** Every card's way in ticks from the moment it is lifted; `next` = until the next one. */
const WAY = { first: 92, up: 26, tick: 24, ticked: 44, leaves: 52, gone: 88, in: 78, down: 122, next: 82 };
const ORDER = [1, 2, 0];
const runOf = (k: number) => { const town = ORDER[k % 3]; return { k, town, from: WAY.first + k * WAY.next, side: town === 0 ? -1 : 1, tone: TONES[[3, 0, 2][town]] }; };
const runsAt = (t: number) => range(Math.min(40, Math.max(0, Math.ceil((t - WAY.first) / WAY.next)))).map(runOf);

/* ------------------------------------------------------------------ the swarm */
const [CARD_W, CARD_H] = [7.7, 10.6];
const flat = (card: Card, size: number) => {
  const { x, y, z, right: r, up: v } = card;
  const at = (a: number, b: number) => project(x + (r[0] * a + v[0] * b) * size, y + (r[1] * a + v[1] * b) * size, z + (r[2] * a + v[2] * b) * size);
  const [w, h] = [CARD_W / 2, CARD_H / 2];
  const quad = (a0: number, b0: number, a1: number, b1: number) => poly([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]): Spot => { const q = at(a, b); return [q.x, q.y]; }));
  const stroke = (a0: number, b0: number, a1: number, b1: number) => { const [p, q] = [at(a0, b0), at(a1, b1)]; return `M${fine(p.x)} ${fine(p.y)}L${fine(q.x)} ${fine(q.y)}`; };
  return { body: quad(-w, h, w, -h), head: quad(-w * 0.94, h * 0.94, w * 0.94, h * 0.42), lines: stroke(-w * 0.62, h * 0.05, w * 0.62, h * 0.05) + stroke(-w * 0.62, -h * 0.32, w * 0.62, -h * 0.32) + stroke(-w * 0.62, -h * 0.66, w * 0.1, -h * 0.66) };
};
const BUCKET = 18;
/** The cards from the farthest to the nearest, in slices of a few cards that share their paths. */
const Swarm: React.FC<{ cards: { card: Card; size: number }[] }> = ({ cards }) => {
  // in the ring the rows lie behind each other: in front of the object the inner row is drawn first, behind it the outer one
  const rank = ({ card }: { card: Card }) => card.z + (card.caught >= 1 ? slotOf(card.i).row * (card.z < 0 ? -400 : 400) : 0);
  const rowOf = ({ card }: { card: Card }) => (card.caught >= 1 ? slotOf(card.i).row : -1);
  const slices: { card: Card; size: number }[][] = [];
  for (const one of [...cards].sort((a, b) => rank(a) - rank(b))) { const last = slices[slices.length - 1]; if (last && last.length < BUCKET && rowOf(last[0]) === rowOf(one)) last.push(one); else slices.push([one]); }
  return <>{slices.map((part, b) => {
    const slice = part.map(({ card, size }) => ({ i: card.i, z: card.z, ...flat(card, size) }));
    const depth = Math.min(1, Math.max(0, (slice[0].z + 170) / 300));
    return (
      <g key={b}>
        <path d={slice.map((c) => c.body).join("")} fill={blend("#CFCBEA", "#FFFFFF", depth)} stroke={blend("#5A5F8C", INK, depth)} strokeWidth={fine(mix(0.8, 1.7, depth))} />
        {TONES.map((tone, n) => { const d = slice.filter((c) => toneOf(c.i) === n).map((c) => c.head).join(""); return d && <path key={tone} d={d} fill={blend("#A9A8D6", tone, 0.35 + 0.65 * depth)} />; })}
        <path d={slice.map((c) => c.lines).join("")} fill="none" stroke={blend("#A3A6C8", "#8791A6", depth)} strokeWidth={fine(mix(0.5, 1, depth))} />
      </g>
    );
  })}</>;
};

/** A tick that is written; `k` 0 to 1. */
const Written: React.FC<{ d: string; k: number; width: number; color: string }> = ({ d, k, width, color }) => (k > 0 ? <path d={d} fill="none" stroke={color} strokeWidth={width} pathLength="1" strokeDasharray="1 2" strokeDashoffset={(1 - k).toFixed(3)} opacity={soft(k, 0, 0.2).toFixed(3)} /> : null);
/** A big card: job, town, two things it offers. Drawn round 0 0, 66 x 78. */
const BigCard: React.FC<{ town: string; tone: string; tick: number }> = ({ town, tone, tick }) => {
  const light = tone === "#FFC53D" ? INK : "#fff";
  return (
    <g>
      <path d="M-33 -33Q-33 -39 -27 -39H27Q33 -39 33 -33V33Q33 39 27 39H-27Q-33 39 -33 33Z" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M-31.5 -32Q-31.5 -37.5 -26 -37.5H26Q31.5 -37.5 31.5 -32V-18H-31.5Z" fill={tone} /><path d="M-31.5 -18H31.5" stroke={INK} strokeWidth="2" />
      <text x="-25" y="-21.8" fontFamily={FONT.display} fontWeight="700" fontSize="17" fill={light}>JOB</text>
      <path d="M13 -30.5h12v8.5h-12ZM16.5 -30.5v-2.8h5v2.8M13 -27h12" fill="none" stroke={light} strokeWidth="1.8" />
      <path d="M-24 2.5C-30.5 -5.5 -27.5 -12 -24 -12S-17.5 -5.5 -24 2.5Z" fill="#DD1F26" stroke={INK} strokeWidth="1.5" /><circle cx="-24" cy="-7" r="1.9" fill="#fff" />
      <text x="-15.5" y="0.6" fontFamily={FONT.display} fontWeight="700" fontSize="13.2" fill={INK}>{town}</text>
      {["ENGLISH", "VISUM"].map((word, i) => { const k = soft(tick, 0.15 + i * 0.25, 0.6 + i * 0.25); return <g key={word} transform={`translate(0 ${11 + i * 14})`}><path d={box(-29, -4.8, 10, 10)} fill={blend("#F1F4FA", "#DDF5E6", k)} stroke={INK} strokeWidth="1.6" /><Written d="M-27 0.2L-24.6 3L-19 -4.6" k={k} width={2.6} color="#22A05A" /><text x="-14.5" y="4" fontFamily={FONT.display} fontWeight="600" fontSize="11" fill="#525252">{word}</text></g>; })}
      <g transform={`translate(27 33) scale(${(0.5 + 0.5 * soft(tick, 0.1, 0.8)).toFixed(3)}) rotate(${fine(-24 * (1 - soft(tick, 0.1, 0.9)))})`} opacity={soft(tick, 0.05, 0.4).toFixed(3)}><circle r="13.5" fill="#22A05A" stroke={INK} strokeWidth="2.8" /><Written d="M-6 0.4L-1.6 5L6.6 -5" k={soft(tick, 0.4, 1)} width={3.8} color="#fff" /></g>
    </g>
  );
};

/** Slot in the ring that is just passing the place where cards are lifted; every run takes another one. */
const takenBy = ({ from, side }: ReturnType<typeof runOf>) => {
  const want = side > 0 ? 1.0 : 2.14; // angle at the front right or front left
  const base = RING.rows[0].n + RING.rows[1].n; // from the outer row
  const { n } = RING.rows[2];
  const turn = (want - ringAngle(from) - 0.04) / (Math.PI * 2);
  return base + (((Math.round(turn * n) % n) + n) % n);
};

export const MagnetRing: React.FC<ObjectFx> = ({ size, room = 60, zone, ...fx }) => {
  const id = `mr${useId().replace(/\W/g, "")}`;
  const { t, W, H, u, isOn, seen } = useFx(fx, 24);
  const isShort = H > W;
  // the stage may show the object smaller or larger than `size`: `zone` says how large it is on the page
  const seat = zone?.object ?? { x: (W - size) / 2, y: 0, size };
  const half = (W / seat.size) * 100;
  const flock = useMemo(() => flockOf(isShort ? half : Math.min(half, 420)), [half, isShort]);
  if (!isOn) return null;
  const runs = runsAt(t);
  const unit = seat.size / u / 200;
  const layout = layoutOf({ w: W / u, h: H / u, isShort, text: { half: 0, top: 0, bottom: 0 }, object: { x: seat.x / u, y: seat.y / u, size: seat.size / u } });
  const cards = range(COUNT).map((i) => {
    const card = cardAt(flock, i, t, Math.max(-34, 14 - room));
    // the place of a card that was taken stays empty for a while, then a new one grows there
    const gap = runs.reduce((k, run) => (takenBy(run) === i && t >= run.from ? soft(t, run.from + 96, run.from + 132) : k), 1);
    return { card, size: gap * mix(1.45, 1, card.caught) };
  }).filter((c) => c.size > 0.01);
  const come = soft(t, 0, 14);
  const pull = bump(t, 18, 118) * 0.85 + soft(t, 60, 120) * 0.22;
  // lines of force: out at the top, round and back in at the foot
  const loops = [-1, 1].flatMap((side) => range(5).map((i) => { const w = 44 + i * 30; const h = 52 + i * 14; return `M${fine(100 + side * (10 + i * 5))} ${fine(28 - i * 2)}C${fine(100 + side * (w * 0.62))} ${fine(30 - h * 0.62)} ${fine(100 + side * (w * 1.36))} ${fine(100 - h * 0.7)} ${fine(100 + side * (w * 1.3))} 104S${fine(100 + side * w * 0.6)} ${fine(178 + Math.min(18, h * 0.24))} ${fine(100 + side * (10 + i * 5))} ${fine(172 + i * 2)}`; }));
  return (
    <>
      <OnObject size={size} opacity={seen * come} isBehind>
        <defs><radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFF3C4" stopOpacity="0.95" /><stop offset="0.55" stopColor="#FFE08A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient></defs>
        <circle cx="100" cy="98" r="140" fill={`url(#${id}g)`} opacity={(0.35 + 0.5 * soft(t, 20, 70)).toFixed(3)} />
        <path d={loops.join("")} fill="none" stroke="#1F6FEB" strokeWidth="2" strokeDasharray="7 9" strokeDashoffset={fine(-t * 0.55)} opacity={(pull * 0.62).toFixed(3)} />
        <ellipse cx="100" cy="196" rx="152" ry="9" fill={INK} opacity={(0.13 * soft(t, 60, 110)).toFixed(3)} />
        <Swarm cards={cards.filter(({ card }) => card.z < 0)} />
      </OnObject>
      <OnObject size={size} opacity={seen * come}>
        <Swarm cards={cards.filter(({ card }) => card.z >= 0)} />
        {runs.map((run) => {
          const age = t - run.from;
          if (age > (isShort ? WAY.gone : WAY.down + 10)) return null;
          const i = takenBy(run);
          const { r, angle } = slotOf(i);
          const a = angle + ringAngle(run.from + age * 0.6 * (1 - soft(age, 0, 30) * 0.3));
          const slot = project(RING.x + Math.cos(a) * r, RING.y + Math.sin(a) * r * RING.tilt, Math.sin(a) * r);
          const up = soft(age, 0, WAY.up);
          const out = soft(age, WAY.leaves, isShort ? WAY.gone : WAY.down);
          const hold = { x: 100 + run.side * Math.min(half - 46, 126), y: 92 };
          const away = 100 + run.side * (half + 46);
          const x = mix(mix(slot.x, hold.x, up), away, out);
          const y = mix(mix(slot.y, hold.y, up) - Math.sin(Math.PI * up) * 16, hold.y + 46, out * out) + Math.sin(age / 15) * 1.2 * up;
          const scale = mix((CARD_H * 1.4) / 78, 1, up);
          const yaw = (1 - up) * 1.1 * -run.side + out * 0.95 * run.side;
          if (!isShort && out > 0) {
            // 16:9: straight to its stack beside the object, turning flat on the way
            const goal = lieAt(layout, layout.xs[run.town], placeOf(run) + 1, turnOf(run.town, placeOf(run))).map((v, n) => (v - (n === 4 ? seat.x / u : n === 5 ? seat.y / u : 0)) / unit) as Lie;
            const lean = (run.side * 3 * Math.PI) / 180;
            const m = ([Math.cos(lean), Math.sin(lean), -Math.sin(lean), Math.cos(lean), hold.x, hold.y] as Lie).map((v, n) => mix(v, goal[n], n < 4 ? soft(out, 0.2, 1) : out)) as Lie;
            m[5] -= Math.sin(Math.PI * out) * 30;
            // the stack has its own card by now: this one melts into it
            return <g key={run.k} transform={matrix(m)} opacity={(1 - soft(age, WAY.down, WAY.down + 10)).toFixed(3)}><BigCard town={TOWNS[run.town]} tone={run.tone} tick={2} /></g>;
          }
          return <g key={run.k} transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(run.side * (3 * up + 16 * out))}) scale(${(scale * Math.cos(yaw)).toFixed(3)} ${scale.toFixed(3)})`} opacity={soft(age, 0, 8).toFixed(3)}><path d="M-29 -33H37V44H-24Z" fill={INK} opacity={(0.16 * up).toFixed(3)} /><BigCard town={TOWNS[run.town]} tone={run.tone} tick={(age - WAY.tick) / (WAY.ticked - WAY.tick)} /></g>;
        })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ the table below: three towns, three stacks */
/** The table is seen from above. x right, y up, z towards us, in units of the page. */
const viewOf = (cx: number, cy: number, pitch: number) => (x: number, y: number, z: number): Spot => {
  const [up, near] = [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
  const k = 1700 / (1700 - near);
  return [cx + x * k, cy - up * k];
};
type View = ReturnType<typeof viewOf>;
/** Outlines of three sights, foot at 0 0, about 200 wide. */
const SIGHTS: Record<(typeof TOWNS)[number], { walls: string; lines: string }> = {
  Hamburg: (() => {
    // concert hall on the old brick warehouse: glass wave on top; harbour cranes beside it
    const glass = "M-74 -78V-158Q-58 -176 -40 -160Q-24 -196 0 -170Q16 -190 34 -164Q56 -204 78 -186V-78Z";
    return { walls: box(-78, -78, 160, 78) + glass + "M-128 0V-96H-118V0ZM-150 -96H-92V-88H-150ZM-104 -96L-118 -122L-124 -122L-124 -96Z", lines: range(5).map((r) => range(9).map((i) => box(-70 + i * 16.6, -70 + r * 14, 6, 7)).join("")).join("") + range(4).map((r) => `M-74 ${-92 - r * 16}H78`).join("") + range(9).map((i) => `M${-58 + i * 16} -78V${-150 - (i % 3) * 5}`).join("") };
  })(),
  Berlin: (() => {
    // gate with six columns, attic and a team on top left out as a plain block; television tower behind
    const columns = range(6).map((i) => box(-80 + i * 29.4, -92, 13, 86)).join("");
    return { walls: columns + box(-90, -8, 180, 8) + box(-88, -106, 176, 15) + box(-72, -128, 144, 22) + box(-24, -144, 48, 16) + `${poly([[96, 0], [101, -190], [106, -190], [111, 0]])}${ellipse(103.5, -194, 15)}${poly([[100.5, -208], [103.5, -262], [106.5, -208]])}`, lines: `M-88 -99H88M-72 -117H72${range(12).map((i) => `M${-66 + i * 12} -106v-5`).join("")}${range(6).map((i) => `M${-76 + i * 29.4} -88v78M${-71.5 + i * 29.4} -88v78`).join("")}M89 -194H118` };
  })(),
  "München": (() => {
    // two towers with onion domes and a long nave; hills behind
    const tower = (x: number) => `${box(x - 19, -164, 38, 164)}M${x - 20} -164C${x - 34} -196 ${x - 8} -196 ${x} -222C${x + 8} -196 ${x + 34} -196 ${x + 20} -164Z`;
    return { walls: `${box(38, -84, 96, 84)}${poly([[30, -84], [52, -124], [122, -124], [144, -84]])}${tower(-44)}${tower(14)}${box(-26, -96, 22, 96)}`, lines: [-44, 14].map((x) => `M${x - 19} -120h38M${x - 19} -78h38M${x} -222v-14${ellipse(x, -142, 8)}M${x - 5} -100v-10q5 -7 10 0v10M${x - 5} -30v-26q5 -7 10 0v26`).join("") + range(4).map((i) => `M${50 + i * 22} -14v-42q5 -8 10 0v42Z`).join("") };
  })(),
};
const pathOf = (view: View, points: [number, number, number][], isOpen = false) => poly(points.map(([x, y, z]) => view(x, y, z)), isOpen);
type Layout = { view: View; xs: number[]; scale: number; sights: number; stackZ: number; postZ: number; sightZ: number; backZ: number; frontZ?: number; props: [number, number][] };
/** On a Short the table fills the page below the words; on 16:9 it is the board the object stands on, its towns to the left and right. */
const layoutOf = (page: Pick<Page, "w" | "h" | "isShort" | "text" | "object">): Layout => {
  const { w, h, isShort, text, object } = page;
  if (!isShort) return { view: viewOf(w / 2, object.y + object.size * 0.95, 0.3), xs: [-w / 2 + 190, 470, 790], scale: 0.86, sights: 1.02, stackZ: 34, postZ: -84, sightZ: -112, backZ: -128, frontZ: 92, props: [[-560, 20], [-430, 50]] };
  const free = h - text.bottom;
  const back = text.bottom + Math.max(170, free * 0.4); // far edge of the table
  return { view: viewOf(w / 2, back + 100, 0.52), xs: [-348, 0, 348], scale: Math.min(1.25, free / 480), sights: Math.min(1.2, (back - text.bottom + 4) / 262), stackZ: 108, postZ: -52, sightZ: -150, backZ: -182, props: [[-172, 268], [176, 268]] };
};
const [THICK, SHEET] = [10, 2.45]; // of one card, and units of the page per unit of the card
type Lie = [number, number, number, number, number, number];
/** Matrix of a card that lies on the stack as number `n`. */
const lieAt = ({ view, stackZ, scale }: Layout, x: number, n: number, turn = 0): Lie => {
  const c = view(x, n * THICK, stackZ);
  const [ex, ez] = [view(x + Math.cos(turn), n * THICK, stackZ + Math.sin(turn)), view(x - Math.sin(turn), n * THICK, stackZ + Math.cos(turn))];
  const q = SHEET * scale;
  return [(ex[0] - c[0]) * q, (ex[1] - c[1]) * q, (ez[0] - c[0]) * q, (ez[1] - c[1]) * q, c[0], c[1]];
};
const putAt = ([a, b, c, dd, e, f]: Lie, x: number, y: number): Spot => [e + a * x + c * y, f + b * x + dd * y];
const matrix = (m: Lie) => `matrix(${m.map((v, i) => v.toFixed(i < 4 ? 4 : 1)).join(" ")})`;
const START = 2; // cards on every stack at the beginning
/** Number of the place a run's card takes on its stack. */
const placeOf = (run: ReturnType<typeof runOf>) => START + Math.floor(run.k / 3);
const turnOf = (town: number, n: number) => between01(n + town * 9, "pt", -0.045, 0.045);

const Station: React.FC<{ layout: Layout; town: number; t: number }> = ({ layout, town, t }) => {
  const { view, xs, scale, postZ, sightZ, sights } = layout;
  const x = xs[town];
  const name = TOWNS[town];
  const landed = runsAt(t).filter((run) => run.town === town);
  const down = (run: ReturnType<typeof runOf>) => run.from + WAY.down;
  const glow = landed.reduce((sum, run) => sum + bump(t, down(run) - 12, down(run) + 60), 0);
  const nod = landed.reduce((sum, run) => sum + nudge(t - down(run), 14), 0);
  const isWarm = landed.length ? soft(t, down(landed[0]) - 6, down(landed[0]) + 40) : 0;
  const [foot, post] = [view(x, 0, sightZ), view(x, 0, postZ)];
  const tone = TONES[[3, 0, 2][town]];
  const { walls, lines } = SIGHTS[name];
  const signW = name === "Berlin" ? 128 : 158;
  const flying = landed.find((run) => t < down(run));
  const coming = flying ? soft(t, down(flying) - 6, down(flying)) : 0;
  const pile = landed.filter((run) => t >= down(run)).length + START;
  const layers = range(pile + (coming > 0 ? 1 : 0)).map((n) => lieAt(layout, x, n + 1, turnOf(town, n)));
  const mat = lieAt(layout, x, 0);
  return (
    <g>
      <g transform={`translate(${fine(foot[0])} ${fine(foot[1])}) scale(${sights.toFixed(3)})`}>
        <path d={walls} fill={blend("#D6CDF2", "#FFDD94", Math.min(1, isWarm * 0.8 + glow * 0.2))} stroke={blend("#8F84C4", "#B07A42", isWarm)} strokeWidth="3" /><path d={lines} fill="none" stroke={blend("#A79CD6", "#CF965A", isWarm)} strokeWidth="2" />
      </g>
      {/* town sign as on the road, on two posts */}
      <g transform={`translate(${fine(post[0])} ${fine(post[1])}) scale(${scale.toFixed(3)}) rotate(${fine(nod * 1.6)})`}>
        <ellipse cx="6" cy="3" rx={signW * 0.5} ry="8" fill={INK} opacity="0.18" /><path d={box(-signW * 0.34, -46, 8, 48) + box(signW * 0.34 - 8, -46, 8, 48)} fill="#B9C2D0" stroke={INK} strokeWidth="3" />
        <path d={`M${-signW / 2 + 8} -108H${signW / 2 - 8}q8 0 8 8V-46q0 8 -8 8H${-signW / 2 + 8}q-8 0 -8 -8V-100q0 -8 8 -8Z`} fill="#FFCE1F" stroke={INK} strokeWidth="4" /><path d={`M${-signW / 2 + 11} -101H${signW / 2 - 11}q4 0 4 4V-49q0 4 -4 4H${-signW / 2 + 11}q-4 0 -4 -4V-97q0 -4 4 -4Z`} fill="none" stroke={INK} strokeWidth="2.6" />
        <text y="-59.5" textAnchor="middle" fontFamily={FONT.display} fontWeight="600" fontSize="42" fill={INK}>{name}</text>
      </g>
      {/* the stack on its leather mat */}
      <path d={poly([putAt(mat, -39, -45), putAt(mat, 39, -45), putAt(mat, 39, 45), putAt(mat, -39, 45)])} fill="#2F6B52" stroke={INK} strokeWidth="3" /><path d={poly([putAt(mat, -36, -42), putAt(mat, 36, -42), putAt(mat, 36, 42), putAt(mat, -36, 42)])} fill="none" stroke="#7DB79A" strokeWidth="1.8" strokeDasharray="6 5" />
      {layers.map((m, n) => { const [a, b, c, e] = [putAt(m, -33, -39), putAt(m, 33, -39), putAt(m, 33, 39), putAt(m, -33, 39)]; return <path key={n} opacity={n >= pile ? coming.toFixed(3) : 1} d={`${poly([a, b, c, e])}${poly([e, c, [c[0], c[1] + THICK * 0.92], [e[0], e[1] + THICK * 0.92]])}`} fill={n % 2 ? "#F6F7FA" : "#DDE4F0"} stroke={INK} strokeWidth="2.4" />; })}
      {layers.slice(-2).map((m, n, two) => <g key={n} transform={matrix(m)} opacity={n && coming > 0 ? coming.toFixed(3) : 1}>{(n === two.length - 1 || coming > 0) && <BigCard town={name} tone={tone} tick={2} />}</g>)}
    </g>
  );
};

/** The card on its way in, in front of all stacks. */
const Arriving: React.FC<{ layout: Layout; run: ReturnType<typeof runOf>; t: number; page: Page }> = ({ layout, run: flying, t, page }) => {
  const { town } = flying;
  const { scale } = layout;
  if (t - flying.from < WAY.in || t - flying.from >= WAY.down) return null;
  // comes in from outside the page, turns flat and is laid down
  const p = (t - flying.from - WAY.in) / (WAY.down - WAY.in);
  const fly = soft(p, 0, 0.9);
  const lay = soft(p, 0.25, 1);
  const goal = lieAt(layout, layout.xs[town], placeOf(flying) + 1, turnOf(town, placeOf(flying)));
  const edge = flying.side > 0 ? page.w + 130 * scale : -130 * scale;
  const lean = flying.side * (1 - lay) * 0.24;
  const q = SHEET * scale * 0.92;
  const free: Lie = [Math.cos(lean) * q, Math.sin(lean) * q, -Math.sin(lean) * q, Math.cos(lean) * q, 0, 0];
  const m = free.map((v, i) => mix(v, goal[i], lay)) as Lie;
  m[4] = mix(edge, goal[4], fly);
  m[5] = mix(goal[5] - 150 * scale, goal[5], soft(p, 0.2, 1)) - Math.sin(Math.PI * soft(p, 0, 1)) * 26;
  return <g><ellipse cx={fine(m[4])} cy={fine(goal[5] + 16)} rx={fine(88 * scale)} ry={fine(30 * scale)} fill={INK} opacity={(0.17 * soft(p, 0.3, 0.8) ).toFixed(3)} /><g transform={matrix(m)}><BigCard town={TOWNS[town]} tone={flying.tone} tick={2} /></g></g>;
};

export const JobMagnet: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = `jm${useId().replace(/\W/g, "")}`;
  const { t, W, H, u, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const page = pageOf(zone, W, H, u);
  const { w, h, isShort, object } = page;
  const come = soft(t, 0, 24);
  const layout = layoutOf(page);
  const { view, scale, props } = layout;
  const middle: Spot = [object.x + object.size / 2, object.y + object.size * 0.5];
  const [backZ, frontZ] = [layout.backZ, layout.frontZ ?? 560];
  const boards = isShort ? 8 : 4;
  const planks = range(boards).map((i) => mix(backZ, frontZ, (i + 1) / (boards + 0.6))).map((z) => pathOf(view, [[-1400, 0, z], [1400, 0, z]], true)).join("");
  const grain = range(26).map((i) => { const [gx, gz] = [between01(i, "gx", -900, 900), mix(backZ, frontZ, between01(i, "gz", 0.06, 0.94))]; return pathOf(view, [[gx, 0, gz], [gx + 40, 0, gz + 3], [gx + 120, 0, gz]], true); }).join("");
  const [magnet, cup] = props.map(([x, z]) => view(x, 0, z));
  const steam = range(3).map((i) => { const top = Math.sin(t / 19 + i * 2) * 6; return `M${fine(-12 + i * 12)} -72q${fine(-9 + top)} -16 0 -30t${fine(top)} -30`; }).join("");
  const front = frontZ < 500 ? view(0, 0, frontZ)[1] : h + 60;
  return (
    <AbsoluteFill style={{ opacity: seen, pointerEvents: "none" }}>
      <Full opacity={come}>
        <defs><linearGradient id={`${id}wood`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#E9BC82" /><stop offset="1" stopColor="#CF965A" /></linearGradient></defs>
        <g transform={`scale(${u.toFixed(4)})`}><RayFan id={id} at={middle} reach={reachOf(page, middle[1])} count={14} seed="gr" turn={t * 0.1} k={soft(t, 14, 70) * 0.85} /></g>
        <g transform={`scale(${u.toFixed(4)}) translate(0 ${fine((1 - come) * 46)})`}>
          <path d={`${pathOf(view, [[-1400, 0, backZ], [1400, 0, backZ]], true)}V${fine(front)}H-60Z`} fill={`url(#${id}wood)`} stroke={INK} strokeWidth="4" />
          <path d={planks} stroke="#B07A42" strokeWidth="2.6" fill="none" /><path d={grain} stroke="#BC8850" strokeWidth="2" fill="none" />
          {frontZ < 500 && <path d={box(-60, front, w + 120, 15)} fill="#A86F38" stroke={INK} strokeWidth="4" />}
          {[1, 0, 2].map((n) => <Station key={n} layout={layout} town={n} t={t} />)}
          {isShort && runsAt(t).slice(-3).map((run) => <Arriving key={run.k} layout={layout} run={run} t={t} page={page} />)}
          {/* a toy magnet and a cup of coffee: small life on the table */}
          <g transform={`translate(${fine(magnet[0])} ${fine(magnet[1])}) scale(${scale})`}>
            <ellipse cx="4" cy="6" rx="50" ry="12" fill={INK} opacity="0.18" /><path d="M-44 0V-30A44 36 0 0 1 44 -30V0H20V-28A20 15 0 0 0 -20 -28V0Z" fill="#DD1F26" stroke={INK} strokeWidth="4.4" /><path d="M-44 0V-18H-20V0ZM20 0V-18H44V0Z" fill="#E6ECF5" stroke={INK} strokeWidth="4" /><path d="M-34 -36Q-28 -54 -8 -58" fill="none" stroke="#FF8F8A" strokeWidth="5" />
            <path d={[1, 2].map((i) => `M${-32 - i * 5} ${9 + i * 6}Q0 ${26 + i * 12} ${32 + i * 5} ${9 + i * 6}`).join("")} fill="none" stroke="#1F6FEB" strokeWidth="2.6" strokeDasharray="7 7" strokeDashoffset={fine(-t * 0.5)} opacity="0.7" />
          </g>
          <g transform={`translate(${fine(cup[0])} ${fine(cup[1])}) scale(${scale})`}>
            <ellipse cx="4" cy="4" rx="56" ry="15" fill={INK} opacity="0.18" /><path d={ellipse(0, 0, 50, 14)} fill="#fff" stroke={INK} strokeWidth="4" /><path d="M30 -44Q58 -48 54 -28Q50 -12 26 -12" fill="none" stroke={INK} strokeWidth="11" /><path d="M30 -44Q58 -48 54 -28Q50 -12 26 -12" fill="none" stroke="#6FA3F7" strokeWidth="4" />
            <path d="M-34 -56V-20Q-32 2 0 2T34 -20V-56Z" fill="#6FA3F7" stroke={INK} strokeWidth="4" /><path d="M14 0Q30 -4 31 -22V-50H20V-22Q20 -8 14 0Z" fill="#1F6FEB" /><path d={ellipse(0, -56, 34, 9.5)} fill="#fff" stroke={INK} strokeWidth="4" /><path d={ellipse(0, -54.5, 26, 6)} fill="#7A4A26" />
            <path d={steam} fill="none" stroke="#B4A7D8" strokeWidth="4" opacity="0.5" />
          </g>
        </g>
      </Full>
    </AbsoluteFill>
  );
};
