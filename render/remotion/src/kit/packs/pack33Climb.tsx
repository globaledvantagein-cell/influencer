import React, { useId, useMemo } from "react";
import { BLUE, BLUE_D, BLUE_L, GREEN, GREEN_D, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "../objectStyle";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { Ledge } from "./pack33Myth";
import { box, clamp01, n1, n2, n4, open, oval, type P2, type Page, pageOf, poly, TAU } from "./pack33Page";
import { blend, bump, nudge, settleIn, soft, soften } from "./softMotion";

/**
 * pointsClimb: requirement after requirement stacks up to a stair; a ball climbs it, every step it stands on starts to glow and gets
 * its tick, and at the top a door opens on a bright morning. It shows a way that adds up, not a result: there is no word on the door.
 */
type Tone = readonly [string, string, string]; // fill, shade, light
const TONES: readonly Tone[] = [[BLUE, BLUE_D, BLUE_L], [YELLOW, YELLOW_D, YELLOW_L], [RED, RED_D, "#F07A7F"], ["#8F7BE0", "#6E59C4", "#C3B7F5"], [GREEN, GREEN_D, "#7FDCA4"]];
const STEPS = 5;
const DEEP: P2 = [32, -21]; // how far the top of a block goes back, for a step of 68 px

/* ------------------------------------------------ when what happens */
const [FIRST, EACH, FLIGHT] = [4, 5.6, 26]; // ticks: first block sets off, from block to block, how long it is on its way
const countBefore = (i: number) => (i * (i + 1)) / 2; // blocks in the columns before column i
const standsAt = (i: number) => FIRST + (countBefore(i + 1) - 1) * EACH + FLIGHT;
const HOP = 17;
const hopAt = (i: number) => standsAt(i) + 1 + 2 * i; // the ball sets off for step i
const litAt = (i: number) => hopAt(i) + HOP - 2;

type Plan = { k: number; foot: number; x0: number; w: number; h: number; stairs: number; tops: P2[]; door: P2; doorK: number; from: P2; crosses: number; opens: number; tower: [number, number]; top: number };
const planOf = (page: Page): Plan => {
  const { isShort, H, low, words, x, k: unit } = page;
  const foot = isShort ? H - 84 : words.top - 34;
  const doorK = isShort ? Math.min(1.12, (foot - low) / 520) : 0.82;
  const top = isShort ? low + 6 + 214 * doorK : 128 + 206 * doorK; // level of the last step
  const h = (foot - top) / STEPS;
  const [x0, w] = isShort ? [66, 128] : [150, Math.min(108, (x - 214) / STEPS)];
  const k = Math.min(1.1, h / 62);
  const tops = range(STEPS).map((i): P2 => [x0 + (i + 0.5) * w + DEEP[0] * k * 0.5, foot - (i + 1) * h + DEEP[1] * k * 0.5]);
  const tower: [number, number] = isShort ? [x0 + STEPS * w, x0 + STEPS * w + 300] : [x + 200 * unit + 108, x + 200 * unit + 108 + 250];
  const doorX = isShort ? tower[0] + 168 : tower[0] + 132;
  const crosses = isShort ? HOP + 4 : 46;
  return { k, foot, x0, w, h, stairs: x0 + STEPS * w, tops, door: [doorX, top + DEEP[1] * k * 0.5], doorK, from: [x0 - 62 * (isShort ? 0.7 : 1), foot + DEEP[1] * k * 0.4], crosses, opens: hopAt(STEPS - 1) + HOP + crosses - 14, tower, top };
};
/** Where the ball stands, and how far it has rolled. */
const ballAt = (plan: Plan, t: number): P2 => {
  let at = plan.from;
  for (let i = 0; i < STEPS; i++) {
    const p = clamp01((t - hopAt(i)) / HOP);
    if (p <= 0) return at;
    const to = plan.tops[i];
    const [u, v] = [soften(p), soften(p * 1.25)];
    at = [mix(at[0], to[0], u), mix(at[1], to[1], v) - 0.62 * plan.h * Math.sin(Math.PI * p) ** 2];
    if (p < 1) return at;
  }
  const p = soften((t - hopAt(STEPS - 1) - HOP - 4) / plan.crosses);
  return [mix(at[0], plan.door[0] - 92 * plan.doorK, p), mix(at[1], plan.door[1], p) + (plan.crosses > 40 ? 15 * Math.sin(Math.PI * p) : 0)];
};

/* ------------------------------------------------ blocks */
/** Signs on the blocks, 40 x 40 round 0 0, white on the colour. */
const Sign: React.FC<{ kind: number; dark: string }> = ({ kind, dark }) => {
  const line = { fill: "none", stroke: "#FFFFFF", strokeWidth: 4.4 };
  if (kind === 0) return <><path d="M0 -15L22 -5L0 5L-22 -5Z" fill="#FFFFFF" /><path d="M-12 2V11Q0 18 12 11V2" {...line} /><path d="M18 -4V11" {...line} strokeWidth="3" /><circle cx="18" cy="13" r="3.200" fill="#FFFFFF" /></>;
  if (kind === 1) return <><path d="M-20 -15H20V9H-2L-11 18V9H-20Z" fill="#FFFFFF" /><path d="M-13 -7H13M-13 1H6" stroke={dark} strokeWidth="4" fill="none" /></>;
  if (kind === 2) return <><path d="M-20 -8H20V15H-20Z" fill="#FFFFFF" /><path d="M-7 -9V-15H7V-9" {...line} /><path d="M-20 2H20" stroke={dark} strokeWidth="3" /><path d="M-3 -1H3V6H-3Z" fill={dark} /></>;
  if (kind === 3) return <><path d="M-19 -9Q-19 -14 -14 -14H13V-9H20V15H-14Q-19 15 -19 10Z" fill="#FFFFFF" /><path d="M-18 -8H13" stroke={dark} strokeWidth="3" /><path d="M20 -1H9Q5 3 9 7H20" fill="none" stroke={dark} strokeWidth="3" /><circle cx="11" cy="3" r="1.800" fill={dark} /></>;
  return <><path d="M-14 -18H7L15 -10V18H-14Z" fill="#FFFFFF" /><path d="M-7 -8H4M-7 -1H8" stroke={dark} strokeWidth="3" fill="none" /><path d="M-6 8L-1 13L9 4" stroke={dark} strokeWidth="4" fill="none" /></>;
};
/** One block; 0 0 = lower left corner of its front. `lit` 0 to 1 = how much it glows. */
const Block: React.FC<{ w: number; h: number; k: number; tone: Tone; lit: number; sign?: number; done?: number }> = ({ w, h, k, tone: [fill, dark, light], lit, sign, done = 0 }) => {
  const [dx, dy] = [DEEP[0] * k, DEEP[1] * k];
  const pale = 0.62 * (1 - lit);
  const [f, d, l] = [blend(fill, "#EEF2FB", pale), blend(dark, "#C3CEE6", pale), blend(light, "#FFFFFF", mix(0.75, 0.25, lit))];
  const size = Math.min(w * 0.62, h * 0.8) / 40;
  return (
    <>
      <path d={poly([[0, 0], [w, 0], [w + dx, dy], [w + dx, dy - h], [dx, dy - h], [0, -h]])} fill={INK} stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d={poly([[w, 0], [w + dx, dy], [w + dx, dy - h], [w, -h]])} fill={d} /><path d={poly([[0, -h], [w, -h], [w + dx, dy - h], [dx, dy - h]])} fill={l} stroke={INK} strokeWidth="2.400" />
      <path d={box(0, -h, w, h)} fill={f} stroke={INK} strokeWidth="2.400" /><path d={`M6 ${n1(-h + 7)}H${n1(w * 0.62)}`} stroke={l} strokeWidth="4.400" strokeLinecap="round" />
      {sign !== undefined && <g transform={`translate(${n1(w * (done > 0 ? mix(0.5, 0.36, done) : 0.5))} ${n1(-h * 0.47)}) scale(${n4(size)})`}><Sign kind={sign} dark={blend(dark, "#8C9ABB", pale)} /></g>}
      {done > 0 && <g transform={`translate(${n1(w * 0.77)} ${n1(-h * 0.47)}) scale(${n4(size * 0.82 * done)})`}><circle r="18" fill="#FFFFFF" stroke={INK} strokeWidth="3.600" /><path d="M-8 0L-2 7L9 -6" fill="none" stroke={GREEN} strokeWidth="6.400" /></g>}
    </>
  );
};
const Ball: React.FC<{ x: number; y: number; r: number; turn: number; glow: number; id: string }> = ({ x, y, r, turn, glow, id }) => (
  <g transform={`translate(${n2(x)} ${n2(y - r)})`}>
    {glow > 0 && <circle r={n1(r * 2.7)} fill={`url(#${id})`} opacity={n2(glow)} />}
    <circle r={n1(r)} fill={RED} stroke={INK} strokeWidth={n1(r * 0.2)} />
    <g transform={`rotate(${n2((turn * 180) / Math.PI)}) scale(${n4(r / 26)})`}><path d={poly(range(10).map((i): P2 => { const a = (i / 10) * TAU - Math.PI / 2; const q = i % 2 ? 6.4 : 14.5; return [q * Math.cos(a), q * Math.sin(a)]; }))} fill="#FFFFFF" /><path d="M-21 3A21 21 0 0 0 5 20.500" fill="none" stroke={RED_D} strokeWidth="5" /></g>
    <path d={`M${n1(-r * 0.62)} ${n1(-r * 0.24)}Q${n1(-r * 0.52)} ${n1(-r * 0.62)} ${n1(-r * 0.14)} ${n1(-r * 0.7)}`} fill="none" stroke="#FFFFFF" strokeWidth={n1(r * 0.17)} opacity="0.85" />
  </g>
);

/* ------------------------------------------------ the door */
/** Foot in the middle at 0 0, 200 high. `open` 0 to 1: the leaves swing away from us; behind them a morning. */
const Door: React.FC<{ swing: number; t: number; id: string }> = ({ swing, t, id }) => {
  const a = swing * 1.32;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const leaf = (side: 1 | -1) => {
    // a leaf hangs at x = 52 * side and is 52 wide; its free edge goes back and gets smaller
    const at = (u: number, v: number): P2 => { const far = 1 / (1 + 0.42 * u * s); return [side * (52 - 52 * u * c), -8 - (84 + (v - 84) * far) + 10 * u * s * 0.4]; };
    const quad = (u0: number, v0: number, u1: number, v1: number) => poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
    return <g key={side}><path d={quad(0, 0, 1, 154)} fill={blend(BLUE, BLUE_D, swing * 0.8)} stroke={INK} strokeWidth="4" /><path d={quad(0.18, 12, 0.82, 62) + quad(0.18, 76, 0.82, 142)} fill={blend(BLUE_L, BLUE, swing * 0.8)} stroke={INK} strokeWidth="2.600" /><path d={open([at(0.24, 134), at(0.7, 134)])} stroke="#CFE0FB" strokeWidth="3" opacity={n2(1 - swing)} />{(() => { const [x, y] = at(0.88, 70); return <circle cx={n1(x)} cy={n1(y)} r="4.200" fill={YELLOW} stroke={INK} strokeWidth="2.400" />; })()}</g>;
  };
  const sun = 1 + 0.03 * Math.sin(t / 25);
  return (
    <g strokeLinejoin="round">
      <path d="M-66 0V-168Q-66 -186 -48 -186H48Q66 -186 66 -168V0Z" fill="#E9EDF7" stroke={INK} strokeWidth="5" /><path d="M56 0V-168Q56 -180 46 -185Q66 -186 66 -168V0Z" fill="#B9C4DC" />
      <path d="M-78 -182H78V-196H-78Z" fill={PAPER} stroke={INK} strokeWidth="4.400" /><path d="M-78 -186H78V-182H-78Z" fill={PAPER_D} /><path d="M-10 -196L-7 -180H7L10 -196Z" fill={YELLOW} stroke={INK} strokeWidth="3" />
      <path d={box(-54, -164, 108, 158)} fill="#FFF1C4" stroke={INK} strokeWidth="4" />
      {swing > 0 && (
        <g opacity={n2(soft(swing, 0, 0.25))}>
          <path d={box(-52, -162, 104, 154)} fill={`url(#${id})`} /><circle cx="6" cy="-92" r={n1(20 * sun)} fill="#FFFFFF" stroke="#FFD766" strokeWidth="5" />
          <path d="M-52 -74Q-24 -90 6 -76Q30 -66 52 -80V-8H-52Z" fill="#9BD6A8" /><path d="M-52 -54Q-20 -66 10 -54Q34 -46 52 -56V-8H-52Z" fill="#5FBE7C" /><path d="M-26 -8Q-10 -34 8 -44Q16 -50 8 -57Q22 -52 18 -42Q8 -30 22 -8Z" fill="#FFF7DE" />
          <path d="M-40 -58V-66M-40 -66a7 8 0 1 1 0.100 0M36 -62V-70M36 -70a6 7 0 1 1 0.100 0" fill="#3E9C5C" stroke="#2E7D48" strokeWidth="2" />
        </g>
      )}
      {leaf(-1)}{leaf(1)}
      <path d="M-72 0H72V-8H-72Z" fill="#B9C4DC" stroke={INK} strokeWidth="4" />
    </g>
  );
};
/** A little box tree in a pot. */
const Pot: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n4(k)})`} strokeLinejoin="round"><path d="M-15 -24H15L11 0H-11Z" fill="#D9714E" stroke={INK} strokeWidth="4" /><path d="M-18 -30H18V-22H-18Z" fill="#EE9270" stroke={INK} strokeWidth="3.600" /><g transform={`rotate(${n2(1.6 * Math.sin(t / 31 + x))} 0 -30)`}><path d="M0 -30V-42" stroke={INK} strokeWidth="6" /><circle cy="-60" r="21" fill={GREEN} stroke={INK} strokeWidth="4" /><path d="M-13 -66Q-8 -76 3 -76M-4 -56l5 5M6 -66l5 5M-10 -52l4 5" fill="none" stroke="#7FDCA4" strokeWidth="3.600" /></g></g>
);

/* ------------------------------------------------ the page */
const cloud = (x: number, y: number, k: number) => [[-52, 0, 20], [-26, -14, 27], [6, -20, 32], [38, -8, 25], [60, 2, 16]].map(([a, b, r]) => oval(x + a * k, y + b * k, r * k, r * k * 0.86)).join("");
export const ClimbScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = `p${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  if (!isOn) return null;
  const { isShort, low, words } = page;
  const { k, foot, x0, w, h, door, doorK, opens, tower, top, stairs, tops } = plan;
  const come = soft(t, -8, 12);
  const swing = settleIn(t - opens, 62);
  const shine = soft(t, opens + 4, opens + 50);
  const done = soft(t, opens + 20, opens + 60);
  const [bx, by] = ballAt(plan, t);
  const r = isShort ? 28 * Math.min(1, k + 0.1) : 24;
  const drift = 0.32 * t;
  const clouds: [number, number, number, number][] = isShort ? [[190, low + 88, 1.25, 1], [560, low + 40, 0.8, 0.7], [1010, low + 250, 1, 0.8]] : [[210, 210, 1.1, 1], [560, 160, 0.8, 0.7], [1730, 250, 1.2, 0.9], [1330, 180, 0.7, 0.6]];
  // light that runs up the stair for ever, once all of it glows
  const wave = (i: number) => done * bump((((t - i * 9) / 118) % 1) * 118, 0, 44);
  const pressed = (i: number) => 5 * nudge(t - litAt(i), 5) * (h / 62);
  const planks = Math.round((tower[0] - stairs) / 30);
  const sag = (u: number) => 15 * Math.sin(Math.PI * u);
  return (
    <Full opacity={seen * come}>
      <defs>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFDB75" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFE9A8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FC4FA" /><stop offset="0.55" stopColor="#FFE9B8" /><stop offset="1" stopColor="#FFF6DE" /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DCE6FB" /><stop offset="1" stopColor="#B4C7F0" /></linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9B6D2" /><stop offset="1" stopColor="#7C8BB0" /></linearGradient>
      </defs>
      {/* far away: clouds, and the light behind the door */}
      <path d={clouds.map(([x, y, q, v]) => cloud(x + drift * v * 0.4, y, q)).join("")} fill="#E4ECFB" />
      <path d={clouds.map(([x, y, q, v]) => `M${n1(x + drift * v * 0.4 - 66 * q)} ${n1(y + 19 * q)}h${n1(136 * q)}`).join("")} stroke="#C3D2F2" strokeWidth="5" />
      {shine > 0 && <g transform={`translate(${n1(door[0])} ${n1(door[1] - 92 * doorK)})`} opacity={n2(shine)}><path d={range(12).map((i) => { const a = (i / 12) * TAU + t * 0.0034; const v = 0.09 + 0.05 * (i % 3); const q = isShort ? 235 : 215; return poly([[0, 0], [q * Math.cos(a - v), q * Math.sin(a - v)], [q * Math.cos(a + v), q * Math.sin(a + v)]]); }).join("")} fill={`url(#${id}g)`} transform={`scale(${isShort ? 1 : 0.8})`} opacity="0.9" /></g>}
      {!isShort && ( // low hills along the lower edge
        <><path d={`${open(range(33).map((i): P2 => [-20 + (i / 32) * (W + 40), H - 74 - 26 * Math.sin(i * 0.46 + 1) - 10 * Math.sin(i * 1.1)]))}V${H + 20}H-20Z`} fill="#DCE6FB" /><path d={`${open(range(33).map((i): P2 => [-20 + (i / 32) * (W + 40), H - 44 - 22 * Math.sin(i * 0.39 + 3.6) - 7 * Math.sin(i * 0.93 + 1)]))}V${H + 20}H-20Z`} fill="#BFD8EF" stroke="#8FB0DA" strokeWidth="4" /></>
      )}
      {/* ground */}
      {isShort ? (
        <><path d={box(-20, foot - 30, W + 40, H)} fill={`url(#${id}f)`} /><path d={`M-20 ${n1(foot - 30)}H${W + 20}`} stroke="#9DB2E2" strokeWidth="4" /><path d={range(9).map((i) => { const x = W / 2 + (i - 4) * 150; return `M${n1(x)} ${n1(foot - 30)}L${n1(W / 2 + (i - 4) * 262)} ${H + 10}`; }).join("") + `M-20 ${n1(foot + 14)}H${W + 20}`} stroke="#FFFFFF" strokeWidth="3" opacity="0.8" /></>
      ) : (
        <><g transform={`translate(0 ${n1(foot)})`}><Ledge wide={stairs + 70} near={Math.max(120, words.left - 24)} id={`${id}l`} /></g><g transform={`translate(${W} ${n1(foot)}) scale(-1 1)`}><Ledge wide={W - tower[0] + 40} near={Math.max(120, words.left - 24)} id={`${id}l`} /></g></>
      )}
      <path d={oval((x0 + stairs) / 2 + 20, foot + 4, (stairs - x0) / 2 + 40, 12) + oval((tower[0] + tower[1]) / 2 + 20, foot + 4, (tower[1] - tower[0]) / 2 + 40, 12)} fill={INK} opacity="0.16" />
      {/* on a wide page a bridge leads behind the object */}
      {!isShort && (
        <g fill="none">
          <path d={open(range(25).map((i): P2 => [mix(stairs - 6, tower[0] + 6, i / 24), top + DEEP[1] * k - 34 + sag(i / 24) * 1.500]))} stroke={INK} strokeWidth="6" /><path d={range(planks + 1).filter((i) => i % 3 === 0).map((i) => { const x = mix(stairs, tower[0], i / planks); return `M${n1(x)} ${n1(top + DEEP[1] * k - 34 + sag(i / planks) * 1.500)}V${n1(top + sag(i / planks))}`; }).join("")} stroke={INK} strokeWidth="4" />
          {range(planks).map((i) => { const [a, b] = [mix(stairs, tower[0], (i + 0.08) / planks), mix(stairs, tower[0], (i + 0.92) / planks)]; const [ya, yb] = [top + sag((i + 0.08) / planks), top + sag((i + 0.92) / planks)]; const d = poly([[a, ya], [b, yb], [b + DEEP[0] * k, yb + DEEP[1] * k], [a + DEEP[0] * k, ya + DEEP[1] * k]]); return <path key={i} d={d} fill={i % 2 ? "#E6BC84" : "#F3D3A2"} stroke={INK} strokeWidth="3.600" />; })}
        </g>
      )}
      {/* tower with the door */}
      <g>
        <path d={poly([[tower[0], foot], [tower[1], foot], [tower[1] + DEEP[0] * k, foot + DEEP[1] * k], [tower[1] + DEEP[0] * k, top + DEEP[1] * k], [tower[0] + DEEP[0] * k, top + DEEP[1] * k], [tower[0], top]])} fill="#8C9AC0" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
        <path d={poly([[tower[0], top], [tower[1], top], [tower[1] + DEEP[0] * k, top + DEEP[1] * k], [tower[0] + DEEP[0] * k, top + DEEP[1] * k]])} fill="#F3F6FD" stroke={INK} strokeWidth="2.400" />
        <path d={box(tower[0], top, tower[1] - tower[0], foot - top)} fill="#D3DDF3" stroke={INK} strokeWidth="2.400" /><path d={box(tower[0], top, tower[1] - tower[0], 10)} fill="#FFFFFF" />
        <path d={range(Math.ceil((foot - top) / (34 * Math.max(0.6, k)))).flatMap((j) => { const s = 34 * Math.max(0.6, k); const y = top + 12 + j * s; if (y > foot - 6) return []; return [`M${n1(tower[0])} ${n1(y)}H${n1(tower[1])}`, ...range(5).map((i) => { const x = tower[0] + ((i + (j % 2 ? 0.25 : 0.75)) * (tower[1] - tower[0])) / 5; return `M${n1(x)} ${n1(y)}V${n1(Math.min(foot, y + s))}`; })]; }).join("")} stroke="#A3B2D6" strokeWidth="2.600" fill="none" />
        {range(11).map((i) => { // ivy on the edge of the wall
          const y = top + 6 + i * 17 * Math.max(0.6, k);
          if (y > foot - 24) return null;
          const x = tower[1] - 26 - 11 * Math.sin(i * 1.3) - i * 2 + 1.4 * Math.sin(t / 27 + i * 0.7);
          return <path key={i} d={oval(x, y, 11 - i * 0.45, 8 - i * 0.3) + oval(x - 13 + (i % 2) * 26, y + 7, 8 - i * 0.35, 6 - i * 0.25)} fill={i % 3 ? GREEN : GREEN_D} stroke={INK} strokeWidth="2.600" />;
        })}
        {shine > 0 && <path d={poly([[door[0] - 50 * doorK, door[1]], [door[0] + 50 * doorK, door[1]], [door[0] + 78 * doorK, top + 2], [door[0] - 92 * doorK, top + 2]])} fill="#FFE59A" opacity={n2(0.85 * shine)} />}
        <Pot x={door[0] + 104 * doorK} y={door[1] + 3} k={0.86 * doorK} t={t} />
        <g transform={`translate(${n1(door[0])} ${n1(door[1] - 3)}) scale(${n4(doorK)})`}><Door swing={swing} t={t} id={`${id}s`} /></g>
      </g>
      {/* the stair */}
      {range(STEPS).map((i) => {
        const lit = soft(t, litAt(i), litAt(i) + 16);
        const glow = lit * (0.72 + 0.28 * wave(i));
        const [tx, ty] = tops[i];
        return (
          <g key={i} transform={`translate(0 ${n2(pressed(i))})`}>
            {lit > 0 && <ellipse cx={n1(tx)} cy={n1(ty - 2)} rx={n1(w * 0.98)} ry={n1(Math.min(70, h * 1.15))} fill={`url(#${id}g)`} opacity={n2(glow)} />}
            {range(i + 1).map((j) => {
              const age = t - FIRST - (countBefore(i) + j) * EACH;
              const p = clamp01(age / FLIGHT);
              if (p <= 0) return null;
              const go = soften(p);
              const late = soften((p - 0.35) / 0.65); // it comes from the side, hangs over its place and is set down
              const isTop = j === i;
              const mine = isTop ? lit : lit * 0.62;
              const [dx, dy] = [(1 - go) * (isShort ? 210 : 120), -(1 - late) * h * 0.72 + (1 - go) * 40];
              return <g key={j} transform={`translate(${n2(x0 + i * w + dx)} ${n2(foot - j * h + dy)}) rotate(${n2((1 - go) * 13)} ${n1(w / 2)} ${n1(-h / 2)}) scale(${n4(mix(0.72, 1, go))})`} opacity={n2(soft(age, 0, 10))}><Block w={w - 2} h={h - 1} k={k} tone={TONES[i]} lit={Math.min(1, mine + 0.25 * wave(i) * (isTop ? 1 : 0.6))} sign={isTop ? i : undefined} done={isTop ? settleIn(t - litAt(i) - 3, 30) : 0} /></g>;
            })}
          </g>
        );
      })}
      {/* sparks of light that rise from the steps that glow */}
      {range(16).map((i) => {
        const step = i % STEPS;
        const from = litAt(step) + 4;
        if (t < from) return null;
        const life = 74 + 40 * pick(i, "sparkl");
        const p = (((t - from + (i >= STEPS ? life * pick(i, "sparkf") : 0)) % life) / life);
        const [x, y] = [tops[step][0] + (pick(i, "sparkx") - 0.5) * w * 0.9 + 6 * Math.sin(p * 9 + i), tops[step][1] - 8 - p * 92 * Math.max(0.7, k)];
        const q = (4 + 4 * pick(i, "sparks")) * bump(p, 0, 1);
        return q > 0.3 ? <path key={i} d={poly([[x, y - q * 1.500], [x + q * 0.6, y], [x, y + q * 1.500], [x - q * 0.6, y]])} fill={i % 2 ? YELLOW : "#FFFFFF"} stroke={YELLOW_D} strokeWidth="1.800" /> : null;
      })}
      <ellipse cx={n1(bx)} cy={n1(Math.max(by, by) + 2)} rx={n1(r * 0.8)} ry={n1(r * 0.2)} fill={INK} opacity="0.22" />
      <Ball x={bx} y={by + (t >= litAt(0) ? range(STEPS).reduce((s, i) => s + (Math.abs(bx - tops[i][0]) < 6 ? pressed(i) : 0), 0) : 0)} r={r} turn={(bx - plan.from[0]) / r} glow={0.25 + 0.65 * shine} id={`${id}g`} />
    </Full>
  );
};

/* ------------------------------------------------ round the object: a winding stair of light */
const N = 15;
const ringTone = (i: number) => TONES[i % 5];
const [RING_FIRST, RING_EACH] = [6, 6];
const spotOf = (i: number) => { // i may be a fraction: the ball goes from one to the next
  const u = i / (N - 1);
  const a = 0.72 + u * 5.18; // front right, front, left, behind, right
  return { x: 100 + 117 * Math.cos(a), y: 184 + 17 * Math.sin(a) - 128 * u ** 1.25, near: Math.sin(a) };
};
const isFrontOf = (i: number) => spotOf(i).near > -0.12 && i < N * 0.62;
const ringHop = (i: number) => 24 + i * 10.500; // the ball sets off for block i
const Half: React.FC<{ t: number; isFront: boolean; id: string }> = ({ t, isFront, id }) => {
  const last = N - 1;
  const at = clamp01((t - ringHop(1) + 10.500) / (10.500 * last)) * last;
  const base = Math.min(last - 1e-6, at);
  const [i0, p] = [Math.floor(base), base % 1];
  const [a, b] = [spotOf(i0), spotOf(i0 + 1)];
  const q = soften(p);
  const arrived = soft(t, ringHop(last), ringHop(last) + 34);
  const [x, y] = [mix(a.x, b.x, q), mix(a.y, b.y, soften(p * 1.2)) - 6.500 * Math.sin(Math.PI * p) ** 2];
  const isBallHere = isFrontOf(i0 + (q > 0.5 ? 1 : 0)) === isFront;
  const order = range(N).filter((i) => isFrontOf(i) === isFront).sort((m, n) => spotOf(m).near - spotOf(n).near);
  return (
    <>
      <defs><radialGradient id={id}><stop offset="0" stopColor="#FFDB75" stopOpacity="0.95" /><stop offset="0.5" stopColor="#FFE9A8" stopOpacity="0.45" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient></defs>
      {!isFront && arrived > 0 && <circle cx={n1(spotOf(last).x)} cy={n1(spotOf(last).y - 6)} r="40" fill={`url(#${id})`} opacity={n2(arrived * (0.85 + 0.1 * Math.sin(t / 22)))} />}
      {order.map((i) => {
        const spot = spotOf(i);
        const come = settleIn(t - RING_FIRST - i * RING_EACH, 30);
        if (come <= 0) return null;
        const touched = ringHop(i) + (i ? 0 : -14);
        const lit = soft(t, touched - 2, touched + 12);
        const wave = arrived * bump((((t - i * 6) / 130) % 1) * 130, 0, 40);
        const [fill, dark, light] = ringTone(i);
        const pale = 0.62 * (1 - lit);
        const [f, d, l] = [blend(fill, "#EEF2FB", pale), blend(dark, "#C3CEE6", pale), blend(light, "#FFFFFF", mix(0.7, 0.2, lit) + 0.4 * wave)];
        const k = (1 + 0.13 * spot.near) * mix(0.6, 1, come);
        const sinks = 1.4 * nudge(t - touched, 5);
        return (
          <g key={i} transform={`translate(${n2(spot.x)} ${n2(spot.y + 12 * (1 - come) + sinks + 0.8 * Math.sin(t / 24 + i))}) scale(${n4(k)})`} opacity={n2(soft(t, RING_FIRST + i * RING_EACH, RING_FIRST + i * RING_EACH + 10))} strokeLinejoin="round">
            {lit > 0 && <ellipse cy="2" rx="23" ry="13" fill={`url(#${id})`} opacity={n2(lit * (0.6 + 0.4 * wave))} />}
            <path d="M-13 -1L-7.500 -6H15.500L10 -1ZM-13 -1H10V9H-13ZM10 -1L15.500 -6V4L10 9Z" fill={INK} stroke={INK} strokeWidth="4.200" /><path d="M10 -1L15.500 -6V4L10 9Z" fill={d} /><path d="M-13 -1L-7.500 -6H15.500L10 -1Z" fill={l} stroke={INK} strokeWidth="1.200" /><path d="M-13 -1H10V9H-13Z" fill={f} stroke={INK} strokeWidth="1.200" /><path d="M-6 4.200L-3 7L3 1.400" fill="none" stroke="#FFFFFF" strokeWidth="2.600" opacity={n2(lit)} />
          </g>
        );
      })}
      {isBallHere && t > 8 && <g opacity={n2(soft(t, 8, 20))}><Ball x={x + 1} y={y - 2.500 + 0.8 * Math.sin(t / 24 + at)} r={7} turn={at * 1.900} glow={0.2 + 0.6 * arrived} id={id} /></g>}
    </>
  );
};
export const ClimbRing: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const id = `r${useId().replace(/\W/g, "")}`;
  if (!isOn) return null;
  return <><OnObject size={props.size} opacity={seen} isBehind><Half t={t} isFront={false} id={`${id}b`} /></OnObject><OnObject size={props.size} opacity={seen}><Half t={t} isFront id={`${id}f`} /></OnObject></>;
};
