import React, { useId } from "react";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import { CutOut } from "./layerTools";
import type { Pack } from "./pack";
import { hump, inOut, settle, soft as softly, standUp } from "./packTiming";
import { arcAt, corkAt, floatAt, JOURNEY, nightAt, NIGHT, DAWN, openAt, OPENS, POPS, seaAt, travelled, windAt } from "./pack25Bottle";
import { DONE, foldsOf, grownAt, GROWS, growthAt, LANDS, larvaAt, twigsOf } from "./pack25Coral";
import { armAt, bellOf, blinkAt, bodyAt, closedAt, FIRST, HERO, litTimes, PLANKTON, type Swim, trailAt } from "./pack25Jelly";
import { type Beach, BRING, carriedAt, edgeAt, laceOf, LETTER, type P, runOf, SHELL_SPOTS, upTime, WASH, wavesAt, wetAt, WORD, WORD_WIDE } from "./pack25Tide";
import { boatAt, CATCH, circleAt, deepAt, FILLS, foamAt, formsAt, LIP, lyingAt, pulledAt, RISES, SAVED, scarsAt, seen, turned, type View, visibleAt } from "./pack25Whirl";

/**
 * Effects of the sea. Laws and numbers are in the motion file of each effect; here they are only drawn. The scene part
 * plays in the lower page and beside the words, the object part round the object; both share one clock.
 */
const PACE = 0.88; // all stories of this pack run a little slower than the clock
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const open = (points: readonly P[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
const poly = (points: readonly P[]) => `${open(points)}Z`;
/** A closed soft line through the middles of the sides. */
const soft = (points: readonly P[]) => { const m = (i: number): P => { const [a, b] = [points[i % points.length], points[(i + 1) % points.length]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; return `M${n1(m(0)[0])} ${n1(m(0)[1])}${points.map((_, i) => { const [p, q] = [points[(i + 1) % points.length], m(i + 1)]; return `Q${n1(p[0])} ${n1(p[1])} ${n1(q[0])} ${n1(q[1])}`; }).join("")}Z`; };
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;

/** The page in pixels: what is free under the words and beside them. */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { W, H, isShort, object, wordsLeft: W / 2 - text.half, wordsRight: W / 2 + text.half, wordsTop: text.top, near: text.bottom + 12 };
};
type Page = ReturnType<typeof pageOf>;

/* ------------------------------------------------------------------ TideFoam */
const SAND = { light: "#F8E2AE", main: "#EFCB8A", shade: "#D9A964", wet: "#CC9E60", groove: "#9C6B34", dark: "#6E4720" } as const;
const beachPlan = ({ W, H, isShort, near, wordsLeft }: Page) => {
  const k = isShort ? 1 : 0.46;
  const high = 172 * k; // of a letter
  const left = W / 2 - (WORD_WIDE * high) / 2 + (isShort ? 0 : 20);
  const top = isShort ? Math.max(near + 204, H - 432) : H - 142;
  const beach: Beach = { rest: H - (isShort ? 74 : 10), tongue: 0, low: 0, split: left + (WORD[2].x - 0.13) * high, k };
  beach.tongue = isShort ? beach.rest - top + 62 * k : Math.min(beach.rest - top + 62 * k, beach.rest - Math.max(near + 2, H - 200) - 22);
  beach.low = beach.rest - top - high - 92 * k; // room for the birds under the letters
  // the dune: a soft line, on 16:9 it climbs beside the words as far as they leave room
  const hill = isShort ? 0 : 150 * ramp(wordsLeft, 180, 360);
  const slope = (d: number) => 1 / (1 + Math.exp((d - wordsLeft + 150) / 34));
  const dune = (x: number) => (isShort ? near + 92 + 20 * Math.sin(x / 210 + 0.6) + 9 * Math.sin(x / 74) : Math.max(near + 2, H - 200) - hill * (slope(x) + slope(W - x)) + 5 * Math.sin(x / 90));
  return { k, high, left, top, beach, dune, hill };
};
type BeachPlan = ReturnType<typeof beachPlan>;

/** A stroke drawn into sand with a stick: pushed-up rims, a shaded wall, a lighter floor and crumbs beside it. */
const Groove: React.FC<{ d: string; crumbs: string; high: number; left: number }> = ({ d, crumbs, high, left }) => {
  if (left < 0.03) return null;
  const w = high * mix(0.6, 1, left);
  return (
    <g fill="none" opacity={n1(Math.min(1, left * 1.6))}>
      <path d={d} stroke={SAND.shade} strokeWidth={n1(w * 0.225)} transform={`translate(${n1(w * 0.014)} ${n1(w * 0.03)})`} />
      <path d={d} stroke={SAND.light} strokeWidth={n1(w * 0.2)} transform={`translate(${n1(-w * 0.012)} ${n1(-w * 0.022)})`} />
      <path d={d} stroke={SAND.dark} strokeWidth={n1(w * 0.142)} />
      <path d={d} stroke={SAND.groove} strokeWidth={n1(w * 0.1)} transform={`translate(${n1(w * 0.008)} ${n1(w * 0.016)})`} />
      <path d={d} stroke="#BB8648" strokeWidth={n1(w * 0.04)} transform={`translate(${n1(w * 0.02)} ${n1(w * 0.034)})`} />
      <path d={crumbs} fill={SAND.shade} stroke={SAND.dark} strokeWidth={n1(high * 0.008)} opacity={left} />
    </g>
  );
};
const written = (plan: BeachPlan, from: number, to: number) => {
  const { left, top, high } = plan;
  const lines = WORD.slice(from, to).flatMap(({ c, x }) => LETTER[c].lines.map((l) => l.map(([a, b]): P => [left + (x + a) * high, top + b * high])));
  const crumbs = lines.flatMap((l, n) => l.filter((_, i) => l.length < 5 || i % 3 === 0).flatMap(([x, y], i) => [-1, 1].map((s) => { const r = high * mix(0.012, 0.026, pick(n * 40 + i * 2 + s, "crumb")); return ellipse(x + s * high * 0.125, y + (pick(n * 40 + i + s, "crumby") - 0.5) * high * 0.16, r, r * 0.8); })));
  return { d: lines.map(open).join(""), crumbs: crumbs.join("") };
};

/** Beach finds, 1 = half their size. */
const Find: React.FC<{ kind: number; tone: number }> = ({ kind, tone }) => {
  const [main, dark, light] = ([["#FF9E80", "#D9573B", "#FFE0D2"], ["#FFFFFF", "#C9CFE0", "#FFFFFF"], ["#FFC53D", "#D18A12", "#FFF0BC"], ["#B58CF0", "#6F42B8", "#E9DBFF"]] as const)[tone % 4];
  if (kind === 0) return ( // a cockle: fan with ribs
    <g strokeWidth="0.16" stroke={INK}><path d="M0 0.86C-0.5 0.8 -1.04 0.2 -0.98 -0.24C-0.86 -0.66 -0.62 -0.74 -0.5 -0.7C-0.36 -0.96 -0.12 -0.96 0 -0.86C0.12 -0.96 0.36 -0.96 0.5 -0.7C0.62 -0.74 0.86 -0.66 0.98 -0.24C1.04 0.2 0.5 0.8 0 0.86Z" fill={main} /><path d="M0.2 0.8C0.7 0.5 0.9 0.1 0.9 -0.2C1.04 0.2 0.5 0.8 0.2 0.8Z" fill={dark} stroke="none" /><path d="M0 0.7V-0.72M-0.1 0.66L-0.5 -0.56M0.1 0.66L0.5 -0.56M-0.18 0.6L-0.8 -0.2M0.18 0.6L0.8 -0.2" fill="none" stroke={dark} strokeWidth="0.1" /><path d="M-0.7 -0.3Q-0.6 -0.56 -0.4 -0.52" fill="none" stroke={light} strokeWidth="0.14" /></g>
  );
  if (kind === 1) return ( // a blue mussel
    <g strokeWidth="0.16" stroke={INK}><path d="M-0.96 0.4C-0.9 -0.3 -0.1 -0.8 0.6 -0.6C1.1 -0.4 1.06 0.3 0.5 0.56C0.1 0.72 -0.6 0.7 -0.96 0.4Z" fill="#3F5FA8" /><path d="M-0.8 0.34C-0.6 -0.1 0 -0.42 0.6 -0.36M-0.7 0.42C-0.3 0.14 0.2 0 0.8 0" fill="none" stroke="#24376E" strokeWidth="0.1" /><path d="M-0.5 -0.1Q0 -0.56 0.5 -0.46" fill="none" stroke="#BCD0FF" strokeWidth="0.13" /></g>
  );
  if (kind === 2) return ( // a starfish
    <g strokeWidth="0.16" stroke={INK}><path d={soft(range(10).map((i): P => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 0.44 : 1.32; return [Math.cos(a) * r, Math.sin(a) * r]; }))} fill="#FF7A3D" /><path d={range(5).flatMap((i) => range(3).map((j) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; const r = 0.2 + j * 0.24; return ellipse(Math.cos(a) * r, Math.sin(a) * r, 0.07); })).join("")} fill="#FFE0B0" stroke="none" /></g>
  );
  return ( // sea glass and pebbles
    <g strokeWidth="0.16" stroke={INK}><path d="M-0.8 0.2C-0.86 -0.36 -0.3 -0.62 0.2 -0.56C0.8 -0.5 0.94 -0.1 0.8 0.26C0.6 0.64 -0.1 0.66 -0.4 0.56C-0.66 0.5 -0.78 0.4 -0.8 0.2Z" fill={["#58C9A0", "#8FA0B8", "#58B7E8", "#F4F1E6"][tone % 4]} /><path d="M-0.5 -0.12Q-0.2 -0.4 0.24 -0.34" fill="none" stroke="#FFFFFF" strokeWidth="0.14" /></g>
  );
};

/** A sanderling: runs before the water and after it. `run` = angle of its legs, `go` 0 = stands .. 1 = runs. */
const Sanderling: React.FC<{ x: number; y: number; k: number; run: number; go: number; look: number; peck: number }> = ({ x, y, k, run, go, look, peck }) => {
  const leg = (s: number) => { const a = mix(s * 5 - 2, Math.sin(run + s * Math.PI) * 9, go); const up = go * Math.max(0, Math.cos(run + s * Math.PI)) ** 2 * 6; return `M${s * 6 - 2} 12L${n1(s * 4 + a * 0.4 - 4)} ${n1(20 - up)}L${n1(s * 5 + a)} ${n1(31 - up)}l5 1`; };
  return (
    <g transform={`translate(${n1(x)} ${n1(y - go * Math.sin(run) ** 2 * 3)}) scale(${n1(look * k * 10)} ${n1(k * 10)}) scale(0.1)`}>
      <path d={ellipse(2, 33, 26, 5)} fill={SAND.dark} fillOpacity="0.35" />
      <path d={leg(0) + leg(1)} fill="none" stroke={INK} strokeWidth="4.4" />
      <path d="M-34 -4C-24 -16 -4 -22 10 -14C22 -8 20 8 8 13C-8 19 -22 10 -34 -4Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      <path d="M-36 -4C-24 -17 -6 -22 8 -14C10 -4 -6 4 -18 1Z" fill="#8E97A8" stroke={INK} strokeWidth="3" /><path d="M-22 -6L-4 -11M-16 -2L0 -6" stroke="#5C6579" strokeWidth="2.4" fill="none" />
      <g transform={`rotate(${n1(peck * 52)} 8 -6)`}><path d="M27 -23L44 -18L27 -16Z" fill={INK} stroke={INK} strokeWidth="2.4" /><circle cx="18" cy="-20" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" /><path d="M8 -23C10 -32 24 -33 28 -24C22 -22 14 -20 8 -23Z" fill="#8E97A8" /><circle cx="21" cy="-21" r="2.6" fill={INK} /></g>
    </g>
  );
};

/** The roofed wicker chair of German beaches, 220 wide, its feet at 0 0. */
const BeachChair: React.FC = () => (
  <g stroke={INK} strokeWidth="6">
    <path d="M-118 2C-60 -10 150 -10 176 6C120 20 -70 20 -118 2Z" fill={SAND.dark} stroke="none" fillOpacity="0.4" />
    <path d="M96 -150L122 -138V-8L98 0Z" fill="#A86F32" />
    <path d="M-98 0V-164Q-98 -224 -40 -224H40Q98 -224 98 -164V0Z" fill="#E2AC62" />
    <path d={`${range(5).map((i) => `M-92 ${-30 - i * 13}H-80M80 ${-30 - i * 13}H92`).join("")}${range(9).map((i) => `M${-64 + i * 16} -218v12`).join("")}${range(6).map((i) => `M-94 ${-108 - i * 14}h14M80 ${-108 - i * 14}h14`).join("")}`} stroke="#A86F32" strokeWidth="5" />
    <path d="M-76 -78V-160Q-76 -204 -36 -204H36Q76 -204 76 -160V-78Z" fill="#FFFFFF" />
    <path d="M-60 -80V-190L-42 -202V-80ZM-26 -80V-202H-8V-80ZM10 -80V-202H28V-80ZM46 -80V-201L62 -190V-80Z" fill="#2B6FD6" stroke="none" />
    <path d="M-76 -160Q-76 -204 -36 -204H36Q76 -204 76 -160Q50 -184 0 -184T-76 -160Z" fill={INK} stroke="none" fillOpacity="0.22" />
    <path d="M-80 -84Q0 -98 80 -84V-56H-80Z" fill="#F4F7FC" /><path d="M-52 -90V-58M-18 -93V-58M18 -93V-58M52 -90V-58" stroke="#DD1F26" strokeWidth="9" />
    <path d="M-104 -92H-74V-80H-104ZM74 -92H104V-80H74Z" fill="#C98A45" />
    <path d="M-84 -52H-6V-8H-84ZM6 -52H84V-8H6Z" fill="#C98A45" /><path d="M-76 -40H-14M-76 -30H-14M-76 -20H-14M14 -40H76M14 -30H76M14 -20H76" stroke="#8F5A26" strokeWidth="3.4" /><path d="M-54 -32h18M36 -32h18" stroke="#F4F7FC" strokeWidth="7" />
    <path d="M-88 -160Q-88 -212 -40 -214H10" fill="none" stroke="#FFDF9E" strokeWidth="5" />
  </g>
);

const Crab: React.FC<{ t: number; glad: number; go: number }> = ({ t, glad, go }) => {
  const step = t * 0.5;
  const claw = (s: 1 | -1) => { const up = glad * (16 + 7 * Math.sin(t * 0.17 + (s > 0 ? 1.2 : 0))); const [x, y] = [s * 50, -18 - up]; const bite = 5 + 5 * Math.max(0, Math.sin(t * 0.12 + s)) ** 2; return <g key={s}><path d={`M${s * 28} -8Q${s * 46} -4 ${x} ${n1(y + 6)}`} fill="none" stroke={INK} strokeWidth="13" /><path d={`M${s * 28} -8Q${s * 46} -4 ${x} ${n1(y + 6)}`} fill="none" stroke="#F0563C" strokeWidth="6.5" /><path d={`M${x} ${n1(y + 8)}C${x + s * 19} ${n1(y + 4)} ${x + s * 19} ${n1(y - 17)} ${n1(x + s * bite)} ${n1(y - 23)}L${x + s * 2} ${n1(y - 9)}L${n1(x - s * bite * 0.8)} ${n1(y - 21)}C${x - s * 14} ${n1(y - 10)} ${x - s * 10} ${n1(y + 7)} ${x} ${n1(y + 8)}Z`} fill="#F0563C" stroke={INK} strokeWidth="4" /></g>; };
  return (
    <g>
      <path d={ellipse(0, 24, 52, 8)} fill={SAND.dark} fillOpacity="0.4" />
      <path d={[-1, 1].flatMap((s) => range(3).map((i) => { const lift = go * Math.max(0, Math.sin(step + i * 2.1 + (s > 0 ? 1.5 : 0))) ** 2 * 7; const wide = go * Math.cos(step + i * 2.1 + (s > 0 ? 1.5 : 0)) * 5; return `M${s * 24} ${4 + i * 4}L${n1(s * (44 + i * 2) + wide)} ${n1(-2 + i * 7 - lift)}L${n1(s * (54 - i * 3) + wide)} ${n1(18 + i * 5 - lift)}`; })).join("")} fill="none" stroke={INK} strokeWidth="6" />
      {([-1, 1] as const).map(claw)}
      <path d="M-11 -18V-32M11 -18V-32" stroke={INK} strokeWidth="5" />
      <path d="M-36 -4C-36 -24 36 -24 36 -4C36 14 20 20 0 20S-36 14 -36 -4Z" fill="#F0563C" stroke={INK} strokeWidth="4.6" /><path d="M-24 10C-10 17 12 17 26 8C22 18 -18 20 -24 10Z" fill="#B93220" /><path d="M-24 -9Q-12 -16 4 -15" fill="none" stroke="#FFB49E" strokeWidth="5" /><path d="M-7 5Q0 10 7 5" fill="none" stroke={INK} strokeWidth="3" />
      <path d={ellipse(-11, -34, 7.5) + ellipse(11, -34, 7.5)} fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><path d={ellipse(-9, -34, 3.2) + ellipse(13, -34, 3.2)} fill={INK} />
    </g>
  );
};

/** One wave on the sand: a film of water, deeper bands behind it, the lace of its foam and the thick edge with its shadow. */
const SwashSheet: React.FC<{ plan: BeachPlan; W: number; H: number; t: number; wave: ReturnType<typeof wavesAt>[number]; isLite: boolean }> = ({ plan: { beach, k }, W, H, t, wave, isLite }) => {
  const id = useId().replace(/:/g, "");
  const run = runOf(wave, t);
  if (run <= 0.004) return null;
  const isBack = t - wave.at > upTime(wave);
  const back = isBack ? 1 - run : 0;
  const xs = range(Math.ceil(W / 14) + 3).map((i) => (i - 1) * 14);
  const edges = xs.map((x) => edgeAt(beach, wave, x, t));
  const edge = (x: number) => { const s = Math.min(xs.length - 1.001, Math.max(0, x / 14 + 1)); const i = Math.floor(s); return mix(edges[i], edges[i + 1], s - i); };
  const slide = wave.seed * 37;
  const lump = (x: number) => Math.abs(Math.sin((x + slide) / (15 * k))) * 9 * k + Math.abs(Math.sin((x + slide) / (41 * k) + 1)) * 8 * k;
  const fine = range(Math.ceil(W / 7) + 5).map((i) => (i - 2) * 7);
  const front = fine.map((x): P => [x, edge(x) - lump(x) * (1 - 0.5 * back)]);
  const fat = mix(30, 11, back) * k;
  const rear = [...fine].reverse().map((x): P => [x, edge(x) + fat + 5 * k * Math.sin(x / (23 * k) + wave.seed)]);
  const under = (d: number) => `${open(xs.map((x, i): P => [x, edges[i] + d + 9 * k * Math.sin(x / (90 * k) + d)]))}L${W + 40} ${H + 20}H-40Z`;
  // old foam is pulled long by the water that runs back, and its bubbles burst
  const long = 1 + back * 0.9;
  const deep = 190 * k * Math.min(1, run * 1.6);
  const holes = laceOf(W / k).filter((c) => c.d > 12).map((c) => { const y = c.d * k * long; const born = Math.min(1, (c.d * k) / Math.max(30, deep)); const s = Math.min(0.99, mix(0.62, 0.95, born) + back * 0.16); const x = c.x * k; const y0 = edge(x) + y; return y > deep * long + 60 * k ? "" : soft(c.ring.map(([a, b]): P => [x + a * s * k, y0 + b * s * k * long])); }).join("");
  const bore = range(Math.ceil(W / (150 * k)) + 1).map((i) => { const x = (i * 150 + 70 * pick(i + wave.seed * 9, "bore")) * k; const w = mix(34, 62, pick(i, "borew")) * k; const y = edge(x) + (252 + 26 * pick(i + wave.seed, "borey")) * k * long; return soft(range(14).map((j): P => { const a = (j / 14) * Math.PI * 2; const up = Math.sin(a) < 0 ? 15 + 5 * (j % 2) : 6; return [x + Math.cos(a) * w, y + Math.sin(a) * up * k + ((x - W / 2) / W) * 10]; })); }).join("");
  const streaks = range(Math.ceil(W / (120 * k))).map((i) => { const x = (i * 120 + 60 * pick(i + wave.seed * 5, "streak")) * k; const l = mix(20, 46, pick(i, "streakl")) * k; const y = edge(x) + mix(205, 380, pick(i + wave.seed, "streaky")) * k; return `M${n1(x - l)} ${n1(y)}q${n1(l * 0.5)} ${n1(-9 * k)} ${n1(l)} 0t${n1(l)} 0`; }).join("");
  const sheet = `${open(front)}L${open([...fine].reverse().map((x): P => [x, edge(x) + deep * long * 0.82 + 16 * k * Math.sin(x / (52 * k) + wave.seed)])).slice(1)}Z`;
  return (
    <g opacity={ramp(run, 0, 0.24).toFixed(2)}>
      <path d={open(front)} fill="none" stroke={SAND.dark} strokeWidth={12 * k} strokeOpacity={(0.36 * (1 - back * 0.6)).toFixed(3)} transform={`translate(${5 * k} ${-6 * k})`} />
      <path d={under(0)} fill="#8FE0DC" fillOpacity="0.62" /><path d={under(74 * k)} fill="#54C4D2" fillOpacity="0.6" /><path d={under(190 * k)} fill="#2FA3C6" fillOpacity="0.7" /><path d={under(300 * k)} fill="#1F86B4" fillOpacity="0.6" />
      {/* the crest that follows, broken into pieces, and the light on its back */}
      <path d={bore} fill="#FFFFFF" stroke="#8FD3E2" strokeWidth={3 * k} /><path d={streaks} fill="none" stroke="#D8F6F8" strokeWidth={4.6 * k} />
      {!isLite && <CutOut id={`${id}foam`} d={sheet} box={[-60, 0, W + 120, H + 20]} opacity={(0.92 - 0.35 * back).toFixed(3)}><path d={`M-60 0H${W + 60}V${H + 20}H-60Z${holes}`} fill="#FFFFFF" fillRule="evenodd" /></CutOut>}
      <path d={`${open(front)}L${open(rear).slice(1)}Z`} fill="#FFFFFF" /><path d={open(rear)} fill="none" stroke="#A9DDE6" strokeWidth={5 * k} />
      <path d={open(front)} fill="none" stroke={INK} strokeWidth={n1(mix(5, 3.4, back) * k)} />
    </g>
  );
};

const TideBeach: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now0, W, H, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const t = now0 * PACE;
  const page = pageOf(zone, W, H);
  const plan = beachPlan(page);
  const { k, high, left, top, beach, dune, hill } = plan;
  const { isShort } = page;
  const come = 1 - softly(t, 0, 34);
  const xs = range(61).map((i) => (i / 60) * W);
  const waves = wavesAt(t);
  // the water smooths the letters as long as it stands on them
  const under = softly(t, WASH + 14, WASH + 72);
  const wet = xs.map((x): P => [x, wetAt(beach, x, t) - 3]);
  const now = (x: number) => Math.min(beach.rest, ...waves.map((w) => edgeAt(beach, w, x, t)));
  const sheen = 0.62 * Math.exp(-Math.max(0, t - WASH - 90) / 260);
  // puddles of sky in the wet sand, each dries from its edge
  const mirrors = range(12).map((i) => { const x = (pick(i, "mx") * (isShort ? 0.94 : 0.42) + (isShort ? 0.03 : 0.12)) * W; const y0 = wetAt(beach, x, t) + 34 * k; const y = y0 + pick(i, "my") * (beach.rest - y0); const w = mix(34, 92, pick(i, "mw")) * k * Math.min(1, sheen * 2) * softly(now(x) - 14 * k - y, 0, 70 * k); return w < 1 ? "" : soft(range(10).map((j): P => { const a = (j / 10) * Math.PI * 2; return [x + Math.cos(a) * w * (1 + 0.2 * Math.sin(j * 2.3 + i)), y + Math.sin(a) * w * 0.13]; })); }).join("");
  const ground = `${open(xs.map((x): P => [x, dune(x)]))}L${W + 10} ${H + 10}H-10Z`;
  const [ab, sage] = [written(plan, 0, 2), written(plan, 2, 6)];
  const chair = isShort ? { x: W - 190, y: dune(W - 190) + 78, s: 0.84 } : { x: W - 150, y: dune(W - 150) + 66, s: 0.8 * (hill / 150) };
  const grass = isShort ? [[60, 1.1], [150, 0.8], [420, 0.7], [640, 0.62], [1040, 1.05]] : [[30, 1.2], [110, 0.9], [180, 0.7], [W - 22, 1.1], [W - 280, 0.55]].map(([x, s]) => [x, (s * hill) / 150]);
  const blades = (part: number) => grass.flatMap(([x, s], g) => range(11).filter((i) => i % 3 === part).map((i) => { const a = (i - 5) * 0.13 + 0.06 * Math.sin(t * 0.07 + x * 0.01 + i * 0.3) + 0.12; const l = s * mix(52, 104, pick(g * 11 + i, "blade")) ; const [x0, y0] = [x + (i - 5) * 6 * s, dune(x) + 12]; return `M${n1(x0 - 7 * s)} ${n1(y0)}Q${n1(x0 + a * l * 0.3 - 4 * s)} ${n1(y0 - l * 0.6)} ${n1(x0 + Math.sin(a * 1.5) * l)} ${n1(y0 - l * Math.cos(a))}Q${n1(x0 + a * l * 0.3 + 9 * s)} ${n1(y0 - l * 0.5)} ${n1(x0 + 7 * s)} ${n1(y0)}Z`; })).join("");
  // three birds keep just out of reach of the edge; they run after the water when it goes, to pick up what it leaves
  const birds = range(3).map((i) => {
    const x = isShort ? 560 + i * 150 : W * 0.65 + i * 110;
    const want = (at: number) => Math.min(beach.rest - 66 * k, ...wavesAt(at).map((w) => edgeAt(beach, w, x, at) - 24 * k)) - (i % 2) * 10 * k;
    const ease = (at: number) => range(7).reduce((sum, j) => sum + want(at + 5 - j * 2.2), 0) / 7;
    const y = Math.max(top + high + 70 * k, ease(t));
    const speed = Math.abs(ease(t + 1) - ease(t - 1));
    const go = softly(speed, 0.4, 1.8);
    const wait = (t + i * 29) % 84;
    return { x: x + 26 * k * Math.sin(t / 47 + i), y: y - 34 * k, go, run: t * 0.55 + i, look: i === 1 ? -1 : 1, peck: (1 - go) * softly(wait, 30, 46) * (1 - softly(wait, 52, 72)) };
  });
  const crabWay = softly(t, 214, 264); // it stops over the Z: the U must stay open at its top
  const glad = softly(t, 258, 284);
  const size = high * 0.118;
  const sun = ramp(t, 244, 300);
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}sand`} x2="0" y2="1"><stop offset="0" stopColor="#FBE8BC" /><stop offset="0.45" stopColor={SAND.main} /><stop offset="1" stopColor="#E5B871" /></linearGradient></defs>
      <g transform={`translate(0 ${n1(come * (H - page.near + 160))})`}>
        <path d={blades(0)} fill="#3E7D4A" stroke={INK} strokeWidth={2.4 * k} />
        <path d={ground} fill={`url(#${id}sand)`} stroke={INK} strokeWidth={5} />
        {/* ripples of the wind and grains */}
        <path d={range(9).map((i) => { const x = W * ((i * 0.37 + 0.06) % 1); const y = dune(x) + (34 + (i % 3) * 30) * k; return `M${n1(x - 60 * k)} ${n1(y)}q${30 * k} ${-14 * k} ${60 * k} 0t${60 * k} ${2 * k}`; }).join("")} fill="none" stroke={SAND.shade} strokeWidth={5 * k} />
        <path d={range(70).map((i) => { const x = pick(i, "gx") * W; const y = mix(dune(x) + 20 * k, H, pick(i, "gy")); return ellipse(x, y, mix(1.6, 3.4, pick(i, "gr")) * k); }).join("")} fill="#B07F41" />
        <path d={blades(1)} fill="#5DA45C" stroke={INK} strokeWidth={2.4 * k} /><path d={blades(2)} fill="#A5D27A" stroke={INK} strokeWidth={2.4 * k} />
        <g transform={`translate(${chair.x} ${n1(chair.y)}) scale(${chair.s}) rotate(-3)`}><BeachChair /></g>
        {/* wet sand is darker, and as long as a film of water stands on it, it mirrors the sky */}
        <path d={`${open(wet)}L${W + 10} ${H}H-10Z`} fill={SAND.wet} fillOpacity="0.62" /><path d={open(wet)} fill="none" stroke="#FFF6DC" strokeWidth={3.4 * k} strokeDasharray={`${16 * k} ${7 * k} ${4 * k} ${9 * k}`} strokeOpacity="0.9" />
        {t > WASH && <path d={`${open(xs.map((x, i): P => [x, wet[i][1] + 14 * k]))}L${open([...xs].reverse().map((x): P => [x, Math.max(now(x), wetAt(beach, x, t) + 14 * k)])).slice(1)}Z`} fill="#D8ECF4" fillOpacity={(sheen * 0.5).toFixed(2)} />}
        {t > WASH + 40 && <path d={mirrors} fill="#F3FBFF" fillOpacity={(0.75 * Math.min(1, sheen * 1.8)).toFixed(2)} />}
        <Groove {...ab} high={high} left={1 - under} /><Groove {...sage} high={high} left={1} />
        {/* what the second wave carries in */}
        {t > BRING + 8 && SHELL_SPOTS.map(([x, y], i) => {
          const go = carriedAt(t, pick(i, "late"));
          const [x1, y1] = [left + x * high, top + y * high];
          const [x0, y0] = [x1 + (pick(i, "fromx") - 0.5) * 190 * k, H + 60 * k];
          const s = size * mix(0.88, 1.16, pick(i, "size"));
          const kind = [0, 3, 0, 1, 0, 3, 2, 0, 1][i % 9];
          const cx = mix(x0, x1, go); const cy = mix(y0, y1, go);
          return cy > H + 40 * k ? null : <g key={i} transform={`translate(${n1(cx)} ${n1(cy)})`}><ellipse cx={n1(s * 0.2)} cy={n1(s * 0.7)} rx={n1(s * 1.05)} ry={n1(s * 0.5)} fill={SAND.dark} fillOpacity="0.4" /><g transform={`rotate(${n1((1 - go) * 200 * (i % 2 ? 1 : -1) + (pick(i, "turn") - 0.5) * 70)}) scale(${n1(s)})`}><Find kind={kind} tone={i} /></g></g>;
        })}
        {/* the calm sea, then every wave on top of it */}
        <path d={`M-10 ${beach.rest}${range(12).map((i) => `Q${n1(((i + 0.5) * W) / 12)} ${n1(beach.rest + (i % 2 ? 9 : -9) * k + 5 * Math.sin(t * 0.05 + i))} ${n1(((i + 1) * W) / 12)} ${beach.rest}`).join("")}V${H + 10}H-10Z`} fill="#45B8CE" stroke="#FFFFFF" strokeWidth={9 * k} />
        {waves.map((wave) => <SwashSheet key={wave.at} plan={plan} W={W} H={H} t={t} wave={wave} isLite={isLite} />)}
        <path d={range(8).map((i) => { const x = ((i * 0.29 + 0.05) % 1) * W + 16 * Math.sin(t * 0.03 + i); const y = mix(beach.rest + 26 * k, H - 8, (i * 0.41) % 1); const l = mix(28, 62, pick(i, "sea")) * k; return `M${n1(x - l)} ${n1(y)}q${n1(l / 2)} ${n1(-9 * k)} ${n1(l)} 0t${n1(l)} 0`; }).join("")} fill="none" stroke="#E6FAFB" strokeWidth={4.4 * k} />
        {birds.map((b, i) => <Sanderling key={i} {...b} k={k * 1.12} />)}
        {t > 212 && <g transform={`translate(${n1(mix(-90 * k, left + 0.3 * high, crabWay))} ${n1(top - 44 * k)}) scale(${k})`}><Crab t={t} glad={glad} go={softly(t, 212, 224) * (1 - softly(t, 250, 264))} /></g>}
        {sun > 0 && sun < 1 && <path d={range(9).map((i) => { const a = Math.PI * (1.08 + (i / 8) * 0.84); const [cx, cy, r] = [left + 0.95 * high, top + high * 0.5, high * mix(1.1, 1.32, sun)]; const l = high * 0.17 * Math.sin(Math.PI * sun); return i === 6 || i === 5 ? "" : `M${n1(cx + Math.cos(a) * r)} ${n1(cy + Math.sin(a) * r * 0.72)}l${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}`; }).join("")} stroke="#E2571E" strokeWidth={8 * k} fill="none" strokeOpacity={n1(inOut(sun, 1, 0.3, 0.4))} />}
      </g>
    </Full>
  );
};

/** A herring gull, 60 wide; `wing` = angle of the open wings (undefined: folded, it stands), `cry` 0 .. 1 = beak open. */
const Gull: React.FC<{ wing?: number; look?: number; cry?: number }> = ({ wing, look = 0, cry = 0 }) => {
  const spread = (s: number) => { const a = ((wing ?? 0) + s * 8) * (Math.PI / 180); const [ex, ey] = [-4 + 24 * Math.cos(a) * s * 0.5 - 6, -8 - 25 * Math.sin(a)]; const [tx, ty] = [ex - 20 + s * 10, ey - 24 * Math.sin(a * 0.72)]; return { d: `M9 -8Q${n1(ex + 12)} ${n1(ey - 3)} ${n1(tx)} ${n1(ty)}Q${n1(ex - 8)} ${n1(ey + 12)} -12 -3Z`, tip: `M${n1(tx)} ${n1(ty)}Q${n1(mix(tx, ex + 9, 0.3))} ${n1(mix(ty, ey, 0.3) - 2)} ${n1(mix(tx, ex + 9, 0.38))} ${n1(mix(ty, ey - 3, 0.38))}L${n1(mix(tx, ex - 8, 0.45))} ${n1(mix(ty, ey + 12, 0.45))}Z` }; };
  const [far, near] = [spread(1), spread(-1)];
  return (
    <g stroke={INK} strokeWidth="2.2">
      {wing === undefined ? <path d="M-3 8V22M5 8V22M-3 22h7M5 22h7" stroke="#F08A5D" strokeWidth="2.6" fill="none" /> : <><path d={far.d} fill="#8894AB" /><path d={far.tip} fill={INK} /></>}
      <path d="M-30 -1C-20 -12 -4 -15 8 -12C20 -8 18 6 6 9C-8 12 -20 6 -30 -1Z" fill="#FFFFFF" /><path d="M-18 3C-6 9 8 8 14 1C10 8 4 9 0 9C-8 9 -14 7 -18 3Z" fill="#C9D3E6" stroke="none" />
      {wing === undefined ? <><path d="M-34 1C-26 -8 -12 -14 2 -9C8 -4 2 4 -8 5C-16 5 -24 1 -34 1Z" fill="#A9B4C9" /><path d="M-38 3L-22 -3L-16 3L-28 4Z" fill={INK} /><path d="M-14 -7Q-4 -10 1 -6" stroke="#DDE4F1" strokeWidth="2" fill="none" /></> : <><path d={near.d} fill="#A9B4C9" /><path d={near.tip} fill={INK} /></>}
      <g transform={`rotate(${n1(look)} 10 -10)`}><path d={`M22 -17L35 ${n1(-15 - cry * 5)}L24 -13ZM23 -14L33 ${n1(-12 + cry * 3)}L22 -11Z`} fill="#FFC53D" strokeWidth="1.8" /><path d="M4 -8C4 -24 22 -27 25 -16C26 -9 16 -6 12 -3Z" fill="#FFFFFF" stroke="none" /><path d="M5 -10C5 -25 22 -27 25 -16C26 -10 19 -8 16 -6" fill="none" /><circle cx="18" cy="-17" r="1.7" fill={INK} stroke="none" /><circle cx="30" cy="-13" r="1.1" fill="#DD1F26" stroke="none" /></g>
    </g>
  );
};
const POSTS = [{ x: -74, top: 152, w: 9 }, { x: -56, top: 134, w: 10 }, { x: -35, top: 118, w: 11.5 }, { x: 238, top: 128, w: 11 }, { x: 258, top: 146, w: 10 }, { x: 274, top: 158, w: 9 }];

/** Round the object: a sandbank in shallow water that breathes with the same waves, old groynes, and two gulls that wait for the good news. */
const TideBank: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now, isOn, seen } = useFx({ duration, ...fx });
  if (!isOn) return null;
  const t = now * PACE;
  const come = softly(t, 0, 34);
  const run = Math.max(0, ...wavesAt(t).map((w) => runOf(w, t, 6) * (w.isTongue ? 1 : 0.5)));
  const ring = (rx: number, ry: number, bump: number, n = 96) => range(n).map((i): P => { const a = (i / n) * Math.PI * 2; const q = 1 + 0.02 * Math.sin(a * 3 + t * 0.03) + 0.014 * Math.sin(a * 5 - 1) + bump * Math.abs(Math.sin(a * 18)); return [100 + Math.cos(a) * rx * q, 187 + Math.sin(a) * ry * q]; });
  const dry = [mix(136, 104, run), mix(13.5, 10, run)] as const;
  const post = POSTS.map((p) => ({ ...p, foot: 189 }));
  // the second gull comes in from the right, brakes with high wings and sits down when the word is complete
  const land = softly(t, 212, 268);
  const guest = { x: mix(330, 238, land), y: mix(34, 104, land) - 22 * Math.sin(land * Math.PI) };
  const sits = softly(t, 262, 278); // it folds its wings when it stands
  const cry = (at: number) => hump(t - at, 30) + hump(t - at - 32, 30);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs><linearGradient id={`${id}wood`}><stop offset="0" stopColor="#8E6A48" /><stop offset="0.4" stopColor="#B99470" /><stop offset="1" stopColor="#6B4C30" /></linearGradient></defs>
      <g transform={`translate(100 187) scale(${come.toFixed(3)}) translate(-100 -187)`}>
        <path d={poly(ring(186, 17.5, 0))} fill="#2FA3C6" stroke={INK} strokeWidth="2.2" />
        <path d={poly(ring(170, 15.6, 0))} fill="#6CCFD8" /><path d={poly(ring(dry[0] + 19, dry[1] + 3, 0))} fill="#B5ECE6" />
        <path d={range(9).map((i) => { const a = i * 0.7 + 0.35; return `M${n1(100 + Math.cos(a) * 172 - 8)} ${n1(188 + Math.sin(a) * 14)}q4 -1.6 8 0t8 0`; }).join("")} stroke="#E9FBFB" strokeWidth="1.7" fill="none" />
        <path d={poly(ring(140, 13.8, 0))} fill={SAND.wet} fillOpacity="0.75" />
        <path d={`${poly(ring(dry[0] + 7, dry[1] + 1.4, 0.022))}${poly(ring(dry[0], dry[1], 0))}`} fill="#FFFFFF" stroke={INK} strokeWidth="1.1" fillRule="evenodd" />
        <path d="M2 188C20 178 50 175 100 175S182 178 198 188C176 196 24 196 2 188Z" fill={SAND.main} /><path d="M20 184C50 177 146 176 178 184" stroke="#FFF3D0" strokeWidth="2.4" fill="none" /><path d="M30 189q8 -2 16 0t16 0M136 189q8 -2 16 0t16 0" stroke={SAND.shade} strokeWidth="1.8" fill="none" />
        {post.map((p) => (
          <g key={p.x} stroke={INK} strokeWidth="2.2">
            <path d={ellipse(p.x, p.foot + 1, p.w * 0.95, 2.6)} fill="#FFFFFF" strokeWidth="1.1" />
            <path d={`M${p.x - p.w / 2} ${p.foot}V${p.top}Q${p.x} ${p.top - 5} ${p.x + p.w / 2} ${p.top}V${p.foot}Q${p.x} ${p.foot + 2.4} ${p.x - p.w / 2} ${p.foot}Z`} fill={`url(#${id}wood)`} />
            <path d={`M${p.x - p.w / 2 + 1} ${p.foot - 15}q${p.w / 4} 3 ${p.w / 2 - 1} 0t${p.w / 2 - 1} 0V${p.foot - 0.6}H${p.x - p.w / 2 + 1}Z`} fill="#4C7A46" stroke="none" />
            <path d={`M${p.x - 1.5} ${p.top + 5}v${n1((p.foot - p.top) * 0.4)}M${p.x + 2} ${p.top + 10}v${n1((p.foot - p.top) * 0.25)}`} stroke="#5B3F26" strokeWidth="1.2" />
          </g>
        ))}
        <g transform={`translate(-34 ${n1(92.5 - cry(278) * 2)})`}><Gull look={7 * Math.sin(t / 19) * ramp(Math.sin(t / 31), 0, 0.5) - cry(278) * 20} cry={cry(278)} /></g>
        {land > 0 && (
          <g transform={`translate(${n1(guest.x)} ${n1(guest.y)}) scale(-1 1) rotate(${n1(-16 * Math.sin(land * Math.PI))})`}>
            {sits > 0 && <g opacity={n1(Math.min(1, sits * 2))}><Gull cry={cry(300)} look={-cry(300) * 20} /></g>}
            {sits < 1 && <g opacity={n1(softly(land, 0, 0.16) * Math.min(1, 2 - sits * 2))}><Gull wing={mix(34, 8, sits) + 34 * (1 - land * 0.5) * (1 - sits) * Math.sin((t - 212) * 0.27)} /></g>}
          </g>
        )}
      </g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Whirlpool */
const DEPTHS = ["#38AAC9", "#2796BF", "#1A7FB1", "#12689F", "#0D538A", "#0A4274", "#08345F", "#06284C", "#051E3B", "#04162D", "#031022", "#020B18"] as const;
const FORMS = [["ANTRAG", "#2B6FD6"], ["FORMULAR", "#DD1F26"], ["ANLAGE K", "#22A05A"], ["BESCHEID", "#E08A12"], ["KOPIE", "#7A4FD0"]] as const;
const whirlPlan = (page: Page) => {
  const { W, H, isShort, near, object, wordsRight } = page;
  const k = isShort ? 1 : 0.62;
  const horizon = near + (isShort ? 84 : 8);
  const view: View = isShort ? { x: 500, y: Math.max(horizon + 196, H - 372), k, flat: 0.46 } : { x: W / 2, y: H - 112, k, flat: 0.25 };
  const deck = object.y + object.size * 0.955;
  // the rope runs down outside the words
  const rope = isShort ? W - 34 : Math.max(W - 210, wordsRight + 60);
  return { k, horizon, view, deck, rope, crane: rope - 96 * (isShort ? 1 : 0.9), berth: isShort ? [W - 168, horizon + 98] as P : [rope - 120, horizon + 62] as P };
};

/** A form that lies on the water: head, lines, boxes, and a stamp on some. 64 x 90, middle at 0 0. */
const Form: React.FC<{ i: number }> = ({ i }) => {
  const [name, color] = FORMS[i % FORMS.length];
  return (
    <g stroke={INK}>
      <path d="M-32 -45H20L32 -33V45H-32Z" fill="#FFFFFF" strokeWidth="4" /><path d="M20 -45V-33H32Z" fill="#C9D6EA" strokeWidth="3" />
      <path d="M-26 -39H14V-26H-26Z" fill={color} stroke="none" /><text x="-6" y="-29" fontSize="11" fill="#FFFFFF" {...LETTERS}>{name}</text>
      <path d="M-24 -16H24M-24 -7H24M-24 2H10M-4 29H24" stroke="#93A2BC" strokeWidth="3.4" /><path d="M-24 11h9v9h-9ZM-24 27h9v9h-9Z" fill="#EEF3FB" strokeWidth="2.4" />
      {i % 2 === 0 && <><circle cx="12" cy="16" r="10" fill="none" stroke={color} strokeWidth="3" /><path d="M6 19L18 12" stroke={color} strokeWidth="3" /></>}
    </g>
  );
};
/** A paper boat with a pennant, 130 wide, its keel at 0 0. */
const PaperBoat: React.FC<{ flap: number; safe: number }> = ({ flap, safe }) => (
  <g stroke={INK} strokeWidth="5">
    <path d="M2 -52V-104" strokeWidth="6" /><path d={`M4 -102Q${n1(18)} ${n1(-106 + flap)} 32 ${n1(-97 - flap)}L4 -84Z`} fill={blend("#DD1F26", "#22A05A", safe)} strokeWidth="4" />
    <path d="M-32 -26L0 -72L34 -26Z" fill="#FFFFFF" /><path d="M0 -72L34 -26H8Z" fill="#CBD8EC" /><path d="M-18 -30L-3 -52M-9 -30L-1 -42" stroke="#93A2BC" strokeWidth="3" />
    <path d="M-66 -40L-30 -26H34L66 -40L40 2Q0 8 -38 2Z" fill="#FFFFFF" /><path d="M66 -40L40 2Q22 6 6 6L34 -26Z" fill="#CBD8EC" /><path d="M-38 2L-30 -26M40 2L34 -26" strokeWidth="3" />
    <path d="M-48 -26L-41 -10M-24 -15H2M-24 -6H-6" stroke="#93A2BC" strokeWidth="3.4" />
  </g>
);
/** A ring buoy, seen flat (`flat`) or upright, with its grab line. */
const RingBuoy: React.FC<{ flat: number }> = ({ flat }) => {
  const part = (from: number, to: number) => open(range(7).map((i): P => { const a = mix(from, to, i / 6); return [Math.cos(a) * 32, Math.sin(a) * 32 * flat]; }));
  const bands = range(4).map((i) => part(i * (Math.PI / 2) + 0.5, i * (Math.PI / 2) + 1.07)).join("");
  return (
    <g fill="none">
      <path d={ellipse(0, 0, 32, 32 * flat)} stroke={INK} strokeWidth="25" /><path d={ellipse(0, 0, 32, 32 * flat)} stroke="#FF6A2B" strokeWidth="16" /><path d={bands} stroke="#FFFFFF" strokeWidth="16" strokeLinecap="butt" />
      <path d={part(3.5, 5.2)} stroke="#FFD0B4" strokeWidth="4" transform={`translate(0 ${n1(-3)})`} /><path d={part(0.3, 2.6)} stroke="#A83A0C" strokeWidth="4" opacity="0.7" transform="translate(0 5)" />
      <path d={range(4).map((i) => { const a = i * (Math.PI / 2) - 0.1; const b = a + 1.77; return `M${n1(Math.cos(a) * 41)} ${n1(Math.sin(a) * 41 * flat)}Q${n1(Math.cos((a + b) / 2) * 62)} ${n1(Math.sin((a + b) / 2) * 62 * flat)} ${n1(Math.cos(b) * 41)} ${n1(Math.sin(b) * 41 * flat)}`; }).join("")} stroke={INK} strokeWidth="4" />
    </g>
  );
};
/** The file everything ends up in: a marbled lever arch folder, its foot at 0 0, 120 wide. */
const Folder: React.FC<{ tick: number }> = ({ tick }) => (
  <g stroke={INK} strokeWidth="6">
    <path d="M30 -168L74 -150V6L30 0Z" fill="#48536B" /><path d="M36 -156L68 -143V-8" stroke="#FFFFFF" strokeWidth="5" fill="none" /><path d="M42 -152V-6M50 -149V-4M58 -146V-3" stroke="#DDE5F2" strokeWidth="4" />
    <path d="M-56 -168H34V4H-56Z" fill="#69768F" /><path d={range(16).map((i) => { const [x, y] = [mix(-50, 26, pick(i, "marx")), mix(-160, -4, pick(i, "mary"))]; return `M${n1(x)} ${n1(y)}q5 -7 10 0t9 -2`; }).join("")} stroke="#A9B5CB" strokeWidth="3" fill="none" />
    <path d="M-46 -156H24V-62H-46Z" fill="#FFFFFF" strokeWidth="4" /><path d="M-46 -156H24V-134H-46Z" fill="#22A05A" stroke="none" /><text x="-11" y="-139" fontSize="19" fill="#FFFFFF" {...LETTERS}>ERLEDIGT</text>
    <path d="M-28 -98L-14 -80L10 -120" stroke="#22A05A" strokeWidth="12" fill="none" strokeDasharray="76" strokeDashoffset={n1(76 * (1 - tick))} opacity={tick > 0 ? 1 : 0} />
    <circle cx="-11" cy="-32" r="13" fill={INK} strokeWidth="4" stroke="#C9D3E6" /><path d="M-50 -158V-6" stroke="#93A2BC" strokeWidth="4" />
  </g>
);

const Whirlpool: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now, W, H, isLite, isOn, seen: shown } = useFx(fx);
  if (!isOn) return null;
  const t = now * PACE;
  const page = pageOf(zone, W, H);
  const { k, horizon, view, deck, rope, crane, berth } = whirlPlan(page);
  const { isShort, object } = page;
  const come = 1 - softly(t, 0, 36);
  const q = deepAt(t);
  const feel = turned(t);
  const swell = (x: number, d: number) => Math.sin(x / (70 * k) + t * 0.06 + d) * 5 * k + Math.sin(x / (31 * k) - t * 0.045 + d * 2) * 2.4 * k;
  const radii = range(12).map((i) => 420 * (0.735 ** i));
  // the lip: a rope of foam that is thickest in front, lumpy because it turns
  const lip = range(41).map((i): P => { const a = mix(-0.1, Math.PI + 0.1, i / 40); return seen(view, q, LIP * (1 + 0.03 * Math.sin(a * 3 - feel * 0.1)), a); });
  const lipFoam = (fat: number, dy: number) => { const w = (i: number, s: number) => s * Math.sin((i / 40) * Math.PI) ** 0.7 * fat * q * k * (1 + 0.28 * Math.sin(i * 1.7 + feel * 0.5 * s)); return poly([...lip.map(([x, y], i): P => [x, y - w(i, 1) + dy * k]), ...lip.map(([x, y], i): P => [x, y - w(i, -1) + dy * k]).reverse()]); };
  const foam = foamAt(view, q, t, isLite ? 24 : 62);
  const forms = formsAt(t, isLite ? 7 : 13);

  // the boat: round the hole, caught, pulled to its berth, then it rides the swell
  const here = boatAt(t);
  const floats = seen(view, q, here.r, here.a);
  const last = t < CATCH ? floats : seen(view, 1, here.r, here.a);
  const out = pulledAt(t);
  const held = softly(t, CATCH - 8, CATCH + 26); // the rope takes over
  const bob = 3.4 * k * Math.sin(t * 0.13);
  const boat: P = [mix(last[0], berth[0], out), mix(last[1], berth[1], out) + bob * out - 16 * k * Math.sin(out * Math.PI)];
  const far = (y: number) => mix(0.9, 1.4, ramp(y, horizon, H - 200 * k)) * (isShort ? 1 : 0.84);
  const boatTurn = mix(17 * Math.cos(here.a) * q, (1 - out) * 9 - 13 * Math.sin(out * Math.PI), held) + 3.6 * Math.sin(t * 0.11);
  // the buoy: let go, it falls on its rope, hops over the water to the boat, from then on they belong together
  const top: P = [rope, deck - 128];
  const throwAt = CATCH - 50;
  const fly = ramp(t, throwAt, CATCH + 2);
  const [drop, hop, lay] = [softly(fly, 0, 0.66), softly(fly, 0.44, 1), softly(fly, 0.1, 1)]; // first down beside the words, then under them to the boat
  const hang: P = [rope, deck + (isShort ? 150 : 40) * k];
  const beside: P = [boat[0] + 58 * k * far(boat[1]), boat[1] - 2 * k];
  const sways = 7 * k * Math.sin(t * 0.09) * (1 - softly(t, throwAt - 24, throwAt));
  const buoy: P = [mix(hang[0], beside[0], hop) + sways, mix(mix(hang[1], horizon - 12 * k, drop), beside[1], hop * hop) - 34 * k * Math.sin(hop * Math.PI) ** 2];
  const tight = softly(t, CATCH - 2, CATCH + 26);
  const slack = (softly(fly, 0.3, 0.9) * (1 - tight) * 70 + 26 * softly(t, SAVED - 6, SAVED + 34)) * k;
  // outside the words the rope goes straight down, below them it turns to the boat
  const knot: P = [buoy[0] + 20 * k * lay, buoy[1] - mix(34, 4, lay) * k];
  const bendY = Math.min(knot[1], horizon - 6 * k);
  const line = `M${n1(top[0])} ${n1(top[1])}L${n1(mix(knot[0], rope, softly(fly, 0, 0.4)))} ${n1(bendY)}Q${n1(rope - slack * 0.3)} ${n1(mix(bendY, knot[1], 0.55) + slack)} ${n1(knot[0])} ${n1(knot[1])}`;
  const reel = lay * -220 + out * 900;
  const strain = tight * (1 - softly(t, SAVED - 24, SAVED)) * (0.8 + 0.2 * Math.sin(t * 0.2));
  // what comes up again: air first, then the folder, slowly, like every light thing; it sways once
  const up = t - RISES;
  const rise = Math.max(0, standUp(up, 52));
  const fileY = view.y + (1 - rise) * 190 * k + 4 * k * Math.sin(t * 0.1);
  const filed = Math.min(1.12 * k, (view.y - page.near) / 152); // never taller than the room under the words
  const rings = [0, 14, 30, 52, 80].map((d) => t - RISES + 6 - d).filter((a) => a > 0 && a < 90);
  const mark = (x: number, y: number, r: number) => ellipse(x, y, r, r * view.flat);
  const planks = range(Math.floor((rope + 40 - (isShort ? 26 : object.x - 90)) / 74));
  const left = isShort ? 26 : object.x - 90;
  const right = left + planks.length * 74;
  const float = { x: view.x, w: 70 * filed };
  return (
    <Full opacity={shown}>
      <defs>
        <linearGradient id={`${id}sea`} x2="0" y2="1"><stop offset="0" stopColor="#8AD6E0" /><stop offset="0.3" stopColor="#4DB8D0" /><stop offset="1" stopColor="#2E9DC2" /></linearGradient>
        <clipPath id={`${id}air`}><path d={`M0 0H${W}V${n1(view.y + 14 * k)}H0Z`} /></clipPath>
      </defs>
      {/* the quay under the object, with the rescue crane at its end */}
      <g transform={`translate(${n1(-come * (W + 60))} 0)`}>
        <path d={`M${left + 40} ${n1(deck + 40)}q20 -10 40 0v26q-20 10 -40 0ZM${n1(right - 190)} ${n1(deck + 40)}q20 -10 40 0v26q-20 10 -40 0Z`} fill="#2C3550" stroke={INK} strokeWidth="5" /><path d={`M${left + 52} ${n1(deck + 42)}v20M${n1(right - 178)} ${n1(deck + 42)}v20`} stroke="#7F8CAE" strokeWidth="5" />
        <path d={`M${left} ${n1(deck)}H${right}V${n1(deck + 24)}H${left}Z`} fill="#A66C30" stroke={INK} strokeWidth="5" /><path d={`M${left} ${n1(deck - 9)}H${right}V${n1(deck + 9)}H${left}Z`} fill="#D9A15E" stroke={INK} strokeWidth="5" />
        <path d={`M${left + 8} ${n1(deck - 4)}H${right - 8}`} stroke="#F4CE95" strokeWidth="4" /><path d={planks.slice(1).map((i) => `M${left + i * 74} ${n1(deck - 9)}v33`).join("")} stroke={INK} strokeWidth="3.4" /><path d={planks.map((i) => ellipse(left + i * 74 + 14, deck + 1, 2.6) + ellipse(left + i * 74 + 60, deck + 1, 2.6)).join("")} fill={INK} />
        <g transform={`translate(${n1(left + 50)} ${n1(deck - 9)})`} stroke={INK} strokeWidth="5"><path d="M-22 0V-8H22V0ZM-12 -8V-34H12V-8Z" fill="#48536B" /><path d="M-20 -34Q-20 -46 0 -46T20 -34Z" fill="#69768F" /><path d="M-14 -16Q0 -9 14 -16M-14 -24Q0 -17 14 -24" stroke="#F1D9A6" strokeWidth="6" fill="none" /></g>
        <g transform={`translate(${n1(crane)} ${n1(deck - 9)}) scale(${isShort ? 1 : 0.8})`} stroke={INK} strokeWidth="5">
          <path d="M-26 0V-12H26V0Z" fill="#48536B" />
          <path d={`M-9 -12V-${isShort ? 118 : 146}Q-9 ${isShort ? -150 : -178} 30 ${isShort ? -150 : -178}H104V${isShort ? -132 : -160}H36Q11 ${isShort ? -132 : -160} 11 ${isShort ? -110 : -138}V-12Z`} fill="#DD1F26" /><path d={`M-3 -20V-112`} stroke="#FF9A8C" strokeWidth="4" /><path d="M-9 -84H11M-9 -66H11" stroke="#FFFFFF" strokeWidth="7" />
          <g transform="translate(1 -40)"><circle r="25" fill="#FFC53D" /><circle r="17" fill="#F1D9A6" /><path d="M-15 -7Q0 -13 15 -7M-17 1Q0 -5 17 1M-14 9Q0 3 14 9" stroke="#B98A44" strokeWidth="3" fill="none" /><g transform={`rotate(${n1(reel)})`}><path d="M0 0L0 -34" strokeWidth="9" /><path d="M0 0L0 -34" stroke="#C9D3E6" strokeWidth="4" /><circle cy="-36" r="7" fill="#DD1F26" strokeWidth="4" /></g><circle r="5" fill={INK} /></g>
        </g>
      </g>
      <g transform={`translate(0 ${n1(come * (H - horizon + 90))})`}>
        {/* the far shore: harbour cranes, a lighthouse, a church, dikes */}
        <path d={`M-10 ${n1(horizon + 6)}V${n1(horizon - 20 * k)}Q${W * 0.12} ${n1(horizon - 46 * k)} ${W * 0.26} ${n1(horizon - 20 * k)}T${W * 0.52} ${n1(horizon - 18 * k)}T${W * 0.8} ${n1(horizon - 24 * k)}T${W + 10} ${n1(horizon - 16 * k)}V${n1(horizon + 6)}Z`} fill="#8CC79A" stroke={INK} strokeWidth={4 * k} />
        <g transform={`translate(${n1(isShort ? W * 0.1 : page.wordsLeft - 24)} ${n1(horizon - 26 * k)}) scale(${0.62 * k})`} stroke={INK} strokeWidth="6"><path d="M-15 0L-10 -92H10L15 0Z" fill="#FFFFFF" /><path d="M-13.5 -24H13.5L12 -46H-12.3ZM-11 -68H11L10 -88H-10Z" fill="#DD1F26" stroke="none" /><path d="M-10 -92V-114H10V-92ZM-15 -92H15M-13 -114L0 -128L13 -114Z" fill="#FFC53D" /></g>
        <g transform={`translate(${n1(isShort ? W * 0.3 : page.wordsLeft - 130)} ${n1(horizon - 20 * k)}) scale(${0.6 * k})`} stroke={INK} strokeWidth="6" fill="none">{[0, 116].map((x) => <path key={x} d={`M${x} 0V-74H${x + 44}V0M${x - 44} -74H${x + 92}M${x + 22} -74V-112L${x - 40} -76M${x + 22} -112L${x + 88} -76`} stroke={x ? "#2B6FD6" : INK} strokeWidth="8" />)}<path d="M-30 2V-18H4V2ZM52 2V-18H86V2ZM60 -18V-36H94V-18Z" fill="#F0803C" /></g>
        <path d={`${open(range(46).map((i): P => { const x = (i / 45) * (W + 20) - 10; return [x, horizon + swell(x, 0) * 0.5]; }))}V${H + 20}H-10Z`} fill={`url(#${id}sea)`} stroke={INK} strokeWidth={5 * k} />
        <path d={range(isShort ? 9 : 14).map((i) => { const y = mix(horizon + 46 * k, H - 24 * k, (i * 0.618 + 0.2) % 1); const x = ((pick(i, "lensx") * (W + 400) + t * 0.8 * k) % (W + 400)) - 200; const l = mix(90, 190, pick(i, "lensl")) * k * far(y); return `M${n1(x - l)} ${n1(y)}Q${n1(x)} ${n1(y - 26 * k * far(y))} ${n1(x + l)} ${n1(y)}Q${n1(x)} ${n1(y + 7 * k)} ${n1(x - l)} ${n1(y)}Z`; }).join("")} fill="#2A97BE" opacity="0.55" />
        {/* swell of the open sea; it dies away towards the hole */}
        <path d={range(isShort ? 20 : 26).map((i) => { const y = mix(horizon + 20 * k, H - 6, ((i * 0.618) % 1) ** 1.1); const x = ((pick(i, "swx") * W + t * (0.5 + 0.5 * far(y)) * k) % (W + 160)) - 80; const calm = mix(20, 58, pick(i, "swl")) * k * far(y); const far0 = Math.hypot((x - view.x) / k, (y - view.y) / k / view.flat); const l = calm * (1 - softly(q, 0.02, 0.3) * (1 - softly(far0, 400, 520))) * softly(x, -80, 40) * (1 - softly(x, W - 40, W + 80)); return l < 0.5 ? "" : `M${n1(x - l)} ${n1(y)}q${n1(l * 0.5)} ${n1(-10 * k * far(y))} ${n1(l)} 0t${n1(l)} 0`; }).join("")} stroke="#E4F8FA" strokeWidth={4.6 * k} fill="none" />
        {/* the hole, circle in circle, darker with the depth */}
        {q > 0.02 && radii.map((r, i) => <path key={i} d={poly(circleAt(view, q, r, feel, isLite ? 32 : 60))} fill={DEPTHS[i]} stroke={i > 1 ? "#6FCBDD" : "none"} strokeWidth={2 * k} strokeOpacity="0.45" opacity={i < 2 ? Math.min(1, q * 1.4).toFixed(2) : ramp(q, 0, 0.3).toFixed(2)} />)}
        {q > 0.1 && <path d={scarsAt(view, q, feel, isLite ? 10 : 22).map(open).join("")} stroke="#8FE0EC" strokeWidth={2.6 * k} fill="none" opacity={n1(0.5 * q * softly(q, 0.1, 0.3))} />}
        <path d={foam.filter((s) => s.isDark).map((s) => poly(s.line)).join("")} fill="#0B4A7C" opacity="0.5" /><path d={foam.filter((s) => !s.isDark).map((s) => poly(s.line)).join("")} fill="#F2FCFE" />
        {forms.map((f, n) => {
          const wide = mix(0.52, 1.05, ramp(f.r, 30, 330)) * k * f.fresh;
          const lie = lyingAt(view, q, f.r, f.a, f.spin, wide);
          const shows = visibleAt(view, q, f.r, lie.p, 34);
          if (shows < 0.01) return null;
          // the file is open: the last forms float into it, one after the other
          const jump = softly(t, RISES + 34 + n * 5, RISES + 72 + n * 5);
          if (jump >= 1) return null;
          const upright = softly(jump, 0, 0.5); // from lying on the water to standing before the file
          const [turn, big] = [((1 - jump) * 110 * Math.PI) / 180, filed * 0.86 * (1 - 0.3 * softly(jump, 0.7, 1))];
          const stand = [Math.cos(turn) * big, Math.sin(turn) * big, -Math.sin(turn) * big, Math.cos(turn) * big];
          const place = [mix(lie.p[0], view.x + 14 * k, jump), mix(lie.p[1], view.y - 100 * filed, jump) - (isShort ? 130 : 18) * Math.sin(jump * Math.PI) ** 2];
          const matrix = `matrix(${[...lie.parts.map((part, i) => mix(part, stand[i], upright)), ...place].map((v) => v.toFixed(3)).join(" ")})`;
          return <g key={f.i} opacity={n1(shows * (1 - softly(jump, 0.76, 1)))}><path d={ellipse(lie.p[0] + 4 * k, lie.p[1] + 8 * k, 40 * wide, 20 * wide)} fill="#063A63" opacity={n1(0.35 * (1 - softly(jump, 0, 0.3)))} /><g transform={matrix}><Form i={f.i} /></g></g>;
        })}
        {q > 0.1 && <><path d={lipFoam(9, -7)} fill="#0B4A7C" opacity={n1(0.5 * softly(q, 0.1, 0.3))} /><path d={lipFoam(8, 0)} fill="#FFFFFF" opacity={n1(softly(q, 0.1, 0.25))} /><path opacity={n1(softly(q, 0.1, 0.35))} d={open(lip.slice(9, 32))} stroke="#8FD3E2" strokeWidth={n1(3 * k)} fill="none" strokeDasharray={`${30 * k} ${16 * k} ${12 * k} ${22 * k}`} strokeDashoffset={n1(-feel * 6 * k)} transform={`translate(0 ${2 * k})`} /></>}
        {/* the water closes, rings run out, the folder comes up */}
        {rings.map((a) => <path key={Math.round(a - t)} d={mark(view.x, view.y, (30 + a * 3.6) * k)} fill="none" stroke="#F2FCFE" strokeWidth={n1(9 * k * inOut(a, 90, 18, 45))} />)}
        {t > FILLS + 14 && t < RISES + 52 && <path d={range(16).map((i) => { const age = t - FILLS - 14 - pick(i, "airt") * 30; const r = mix(5, 14, pick(i, "airr")) * k * inOut(age, 36, 14, 16); return r > 0.4 ? ellipse(view.x + (pick(i, "airx") - 0.5) * 170 * k, view.y + (pick(i, "airy") - 0.5) * 50 * k, r, r * 0.8) : ""; }).join("")} fill="#D8F6F8" stroke={INK} strokeWidth={3 * k} />}
        {up > 0 && (
          <g>
            <path d={ellipse(float.x + 10 * k, view.y + 12 * k, 96 * filed, 27 * filed)} fill="#0B4A7C" opacity={n1(0.35 * softly(up, 0, 24))} />
            <g clipPath={`url(#${id}air)`}><g transform={`translate(${view.x} ${n1(fileY + 26 * k)}) rotate(${n1(-5 + settle(up, 6, 70) + 1.6 * Math.sin(t * 0.07))}) scale(${filed.toFixed(3)})`}><Folder tick={softly(up, 38, 68)} /></g></g>
            <path d={range(11).map((i) => { const a = (i / 10) * Math.PI; return ellipse(view.x + 8 * k + Math.cos(a) * float.w, view.y + 13 * k + Math.sin(a) * 9 * k, (9 + 4 * Math.sin(i * 2 + t * 0.1)) * k * softly(up, 0, 26), 7 * k * softly(up, 0, 26)); }).join("")} fill="#FFFFFF" stroke="#8FD3E2" strokeWidth={2 * k} />
            <path d={up > 96 ? "" : range(12).map((i) => { const a = -Math.PI * mix(0.2, 0.8, i / 11); const v = mix(3.2, 5.4, pick(i, "spv")) * k; const [x, y] = [Math.cos(a) * v * up * 1.1, Math.sin(a) * v * up + 0.08 * k * up * up]; const r = mix(4, 9, pick(i, "spr")) * k * softly(up, 0, 12) * softly(10 * k - y, 0, 26 * k); return r < 0.4 ? "" : ellipse(view.x + x, view.y + y, r); }).join("")} fill="#D8F6F8" stroke={INK} strokeWidth={3 * k} />
          </g>
        )}
        {/* the boat, its bow wave when it is pulled, the splash of the buoy */}
        <g transform={`translate(${n1(boat[0])} ${n1(boat[1])}) scale(${(far(boat[1]) * k).toFixed(3)})`}>
          <path d={ellipse(4, 6, 74, 15)} fill="#0B4A7C" opacity="0.4" />
          {out > 0.02 && out < 0.98 && <path d={[1, 1.5, 2].map((s) => `M${n1(-50 * s)} ${n1(10 + 8 * s)}q${n1(40 * s)} ${n1(14 * s)} ${n1(96 * s)} ${n1(-6 * s)}`).join("")} stroke="#FFFFFF" strokeWidth="7" fill="none" opacity={n1(Math.sin(out * Math.PI))} />}
          <g transform={`rotate(${n1(boatTurn)})`}><PaperBoat flap={6 * Math.sin(t * 0.2)} safe={softly(t, SAVED - 8, SAVED + 14)} /></g>
          <path d="M-52 5q13 9 26 0t26 0t26 0t26 0" stroke="#F2FCFE" strokeWidth="6" fill="none" />
        </g>
        {t >= CATCH - 8 && t < CATCH + 52 && <path d={range(9).map((i) => { const a = t - CATCH + 8; const x = (i - 4) * 0.95 * a * k; const y = (-(9 - Math.abs(i - 4)) * 0.42 * a + 0.086 * a * a) * k; const r = mix(4, 8, pick(i, "bus")) * k * softly(a, 0, 10) * softly(8 * k - y, 0, 18 * k); return r < 0.4 ? "" : ellipse(buoy[0] + x, buoy[1] + y, r); }).join("")} fill="#D8F6F8" stroke={INK} strokeWidth={3 * k} />}
      </g>
      {/* rope and buoy in front of everything */}
      <g transform={`translate(0 ${n1(come * (H - deck))})`}>
        <path d={line} stroke={INK} strokeWidth={n1(11 * k)} fill="none" /><path d={line} stroke="#F1D9A6" strokeWidth={n1(5.6 * k)} fill="none" /><path d={line} stroke="#B98A44" strokeWidth={n1(5.6 * k)} strokeDasharray={`${4 * k} ${9 * k}`} strokeDashoffset={n1(reel * 0.6)} fill="none" />
        {strain > 0.05 && <path d={range(3).map((i) => `M${n1(rope - 16 * k)} ${n1(page.wordsTop + 60 * k + i * 90 * k)}l${n1(-9 * k)} ${n1(-7 * k)}M${n1(rope + 14 * k)} ${n1(page.wordsTop + 90 * k + i * 90 * k)}l${n1(9 * k)} ${n1(-7 * k)}`).join("")} stroke={INK} strokeWidth={3.4 * k} opacity={n1(strain)} />}
        <g transform={`translate(${n1(rope)} ${n1(top[1])})`} stroke={INK} strokeWidth={4.4 * k}><circle r={n1(14 * k)} fill="#FFC53D" /><circle r={n1(4 * k)} fill={INK} /></g>
        <g transform={`translate(${n1(buoy[0])} ${n1(buoy[1])}) scale(${(k * mix(0.72, 0.95, lay)).toFixed(3)}) rotate(${n1(Math.sin(lay * Math.PI) ** 2 * -26)})`}><RingBuoy flat={mix(1, 0.42, lay)} /></g>
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ JellyGlow */
type Skin = { dim: string; dimDark: string; main: string; dark: string; light: string; heart: string; kind: "compass" | "moon" | "blue" | "crystal" };
const SKINS: readonly Skin[] = [
  { dim: "#47648F", dimDark: "#2C4470", main: "#FFB052", dark: "#D3601C", light: "#FFE9BE", heart: "#8A3410", kind: "compass" },
  { dim: "#4B5F98", dimDark: "#2E3F75", main: "#C79BFF", dark: "#7B45D6", light: "#F3E6FF", heart: "#FF7FD0", kind: "moon" },
  { dim: "#3F6A98", dimDark: "#264875", main: "#5CC4FF", dark: "#1C6FD6", light: "#DDF4FF", heart: "#FFFFFF", kind: "blue" },
  { dim: "#3E7088", dimDark: "#264E68", main: "#6FF0B4", dark: "#17A57A", light: "#E2FFF0", heart: "#FFF29A", kind: "crystal" },
  { dim: "#5A5F94", dimDark: "#383F70", main: "#FF9CC8", dark: "#DB3F8C", light: "#FFE6F1", heart: "#FFFFFF", kind: "moon" },
];
/** Two colours mixed, both as #RRGGBB. */
const blend = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), Math.min(1, Math.max(0, k)))).toString(16).padStart(2, "0")).join("")}`;

/** One jellyfish round 0 0 (middle of the edge of its bell), drawn in its own size. `lit` 0 .. 1 = how much it glows. */
const Jelly: React.FC<{ id: string; swim: Swim; t: number; lit: number; skin: Skin; k: number; isBig?: boolean; isLite: boolean }> = ({ id, swim, t, lit, skin, k, isBig, isLite }) => {
  const { r, seed } = swim;
  const c = closedAt(swim, t);
  const { w, h, rim, dome, edge, on } = bellOf(c, isBig ? 16 : 10);
  const out = (points: readonly P[]) => points.map(([x, y]): P => [x * r, y * r]);
  const ink = Math.max(1.6 * k, Math.min(5.5 * k, r * 0.052));
  const [main, dark, light] = [blend(skin.dim, skin.main, lit), blend(skin.dimDark, skin.dark, lit), blend("#7F9CC6", skin.light, lit)];
  const count = isBig ? 14 : isLite ? 5 : 8;
  // the big one keeps its threads above the words
  const threads = range(count).map((i) => { const side = mix(-0.96, 0.96, (i + 0.5) / count); const down = i % 2 ? 0 : rim * Math.sqrt(1 - side * side); return trailAt(swim, t, side, (isBig ? 0.62 : 2.5) + (isBig ? 0.2 : 0.6) * pick(i + seed * 9, "thread"), i * 0.37 + seed, isBig ? 14 : 11).map(([x, y]): P => [x, y + down]); });
  const [back, front] = [threads.filter((_, i) => i % 2), threads.filter((_, i) => !(i % 2))];
  const arms = [-0.42, 0.36, -0.12, 0.13].map((side, i) => armAt(swim, t, side, (isBig ? 0.66 : 1.65) + (isBig ? 0.12 : 0.25) * pick(i + seed, "arm"), i + seed));
  const beads = front.flatMap((l) => l.filter((_, i) => i % 2 === 1)).map(([x, y]) => ellipse(x * r, y * r, r * 0.026 + 0.8 * k)).join("");
  const ribs = skin.kind === "compass" ? range(9).map((i) => (i - 4) / 4.4) : [];
  const vein = (u: number) => open(out(range(7).map((j) => on(u, 0.3 + (j / 6) * 0.66))));
  return (
    <g stroke={INK} strokeWidth={n1(ink)} fill="none">
      <path d={back.map((l) => open(out(l))).join("")} stroke={dark} strokeWidth={n1(ink * 0.85)} opacity="0.8" />
      <path d={ellipse(0, 0, w * r * 0.99, rim * r)} fill={dark} />
      {arms.map(({ ring, mid }, i) => <g key={i}><path d={soft(out(ring))} fill={i < 2 ? main : light} strokeWidth={n1(ink * 0.72)} /><path d={open(out(mid.slice(0, 15)))} stroke={i < 2 ? dark : main} strokeWidth={n1(ink * 0.8)} /></g>)}
      <path d={poly(out([...dome, ...edge]))} fill={`url(#${id})`} fillOpacity={isBig ? 0.93 : 0.9} />
      {/* shaded side, what shows through the bell, the marks of its kind */}
      <path d={poly(out([...range(9).map((j) => on(0.98, j / 8)), ...range(9).map((j) => on(0.5 + 0.1 * Math.sin((j / 8) * 3), 1 - j / 8))]))} fill={dark} stroke="none" opacity="0.42" />
      {skin.kind === "compass" && <><path d={ribs.map((u) => poly(out([on(u - 0.07, 0.98), on(u * 0.9, 0.36), on(u + 0.07, 0.98), on(u, 0.8)]))).join("")} fill={blend(skin.dimDark, skin.heart, lit)} stroke="none" opacity="0.85" /><path d={ellipse(0, -h * r * 0.93, w * r * 0.16, r * 0.045)} fill={blend(skin.dimDark, skin.heart, lit)} stroke="none" /></>}
      {skin.kind === "moon" && <><path d={range(9).map((i) => vein((i - 4) / 4.5)).join("")} stroke={light} strokeWidth={n1(ink * 0.5)} opacity="0.55" /><path d={[-0.42, -0.14, 0.16, 0.44].map((u, i) => { const [x, y] = on(u, i % 3 ? 0.5 : 0.62); return ellipse(x * r, y * r, r * 0.13, r * 0.095); }).join("")} stroke={INK} strokeWidth={n1(ink * 2.5)} /><path d={[-0.42, -0.14, 0.16, 0.44].map((u, i) => { const [x, y] = on(u, i % 3 ? 0.5 : 0.62); return ellipse(x * r, y * r, r * 0.13, r * 0.095); }).join("")} stroke={blend("#6E86B8", skin.heart, lit)} strokeWidth={n1(ink * 1.4)} /></>}
      {skin.kind === "blue" && <><path d={range(13).map((i) => vein((i - 6) / 6.4)).join("")} stroke={dark} strokeWidth={n1(ink * 0.75)} opacity="0.8" /><path d={ellipse(0, -h * r * 0.44, w * r * 0.4, r * 0.15)} fill={light} stroke="none" opacity="0.55" /></>}
      {skin.kind === "crystal" && <path d={range(17).map((i) => vein((i - 8) / 8.4)).join("")} stroke={light} strokeWidth={n1(ink * 0.45)} opacity="0.8" />}
      <path d={open(out(edge))} stroke={light} strokeWidth={n1(ink * 0.9)} transform={`translate(0 ${n1(-ink * 0.95)})`} />
      <path d={edge.filter((_, i) => i % 4 === 2).map(([x, y]) => ellipse(x * r, (y - 0.075) * r, r * 0.034)).join("")} fill={blend("#8FA9D0", "#FFFFFF", lit)} stroke={dark} strokeWidth={n1(ink * 0.35)} />
      <path d={open(out(range(7).map((j) => on(-0.66, 0.3 + j * 0.075))))} stroke="#FFFFFF" strokeWidth={n1(ink * 1.5)} opacity={n1(mix(0.35, 0.95, lit))} /><path d={ellipse(on(-0.5, 0.22)[0] * r, on(-0.5, 0.22)[1] * r, r * 0.035)} fill="#FFFFFF" stroke="none" opacity={n1(mix(0.35, 0.95, lit))} />
      <path d={front.map((l) => open(out(l))).join("")} strokeWidth={n1(ink * 1.05)} /><path d={front.map((l) => open(out(l))).join("")} stroke={isBig ? main : light} strokeWidth={n1(ink * 0.5)} />
      {lit > 0.05 && <path d={beads} fill={isBig ? skin.dark : skin.light} stroke="none" opacity={n1(lit)} />}
    </g>
  );
};
const BellTone: React.FC<{ id: string; skin: Skin; lit: number }> = ({ id, skin, lit }) => (
  <radialGradient id={id} cx="0.4" cy="0.72" r="0.85"><stop offset="0" stopColor={blend("#6F8BB8", skin.light, lit)} /><stop offset="0.45" stopColor={blend(skin.dim, skin.main, lit)} /><stop offset="1" stopColor={blend(skin.dimDark, skin.dark, lit)} /></radialGradient>
);

/** An angler fish: only its eye shows until its own lamp goes on. 190 wide, looks to the left. */
const Angler: React.FC<{ t: number; lit: number; id: string }> = ({ t, lit, id }) => {
  const nod = 3 * Math.sin(t * 0.08);
  const body = blend("#0C1D45", "#6A4B7E", lit);
  const blink = blinkAt(t);
  return (
    <g stroke={blend("#081432", INK, lit)} strokeWidth="6">
      {lit > 0 && <circle cx="-92" cy={n1(-60 + nod)} r="150" fill={`url(#${id}lamp)`} stroke="none" opacity={n1(lit)} />}
      <path d={`M62 4L${n1(112 + 4 * Math.sin(t * 0.2))} -34Q98 0 ${n1(114 + 4 * Math.sin(t * 0.2))} 38Z`} fill={body} />
      <path d="M-62 26C-84 -20 -34 -62 14 -56C58 -50 84 -16 76 10C66 48 18 66 -20 58C-40 54 -54 44 -62 26Z" fill={body} />
      <path d="M-30 57C10 66 60 46 75 12C78 44 28 72 -30 57Z" fill={blend("#0A1838", "#43305C", lit)} stroke="none" />
      <path d="M-12 -54Q8 -84 34 -50M18 -54L24 -70" fill={body} /><path d={`M20 14Q${n1(44 + 5 * Math.sin(t * 0.16))} 8 48 28Q32 34 20 14Z`} fill={blend("#13285A", "#8D6AA3", lit)} strokeWidth="5" />
      <path d="M-64 20Q-30 4 -6 22Q-22 48 -52 42Z" fill={blend("#050C22", "#2A1230", lit)} /><path d="M-60 21l5 12l6 -15l6 15l7 -15l6 14l7 -12l5 10M-50 41l4 -9l6 11l6 -10l6 8" fill="none" stroke={blend("#35508C", "#FFFFFF", lit)} strokeWidth="4.4" />
      <path d={`M-22 -50C-34 -96 -74 -96 -92 ${n1(-66 + nod)}`} fill="none" /><circle cx="-92" cy={n1(-60 + nod)} r="12" fill={blend("#1E3A78", "#FFF08A", lit)} /><circle cx="-95" cy={n1(-64 + nod)} r="3.6" fill="#FFFFFF" stroke="none" opacity={n1(lit)} />
      <g transform={`translate(-26 -18) scale(1 ${blink})`}><circle r="14" fill={blend("#C9DCF5", "#FFFFFF", lit)} /><circle cx={n1(-4 + 2 * Math.sin(t / 23))} cy="-2" r="6" fill={INK} stroke="none" /></g>
      <path d={ellipse(18, -24, 4) + ellipse(34, -10, 5) + ellipse(44, -28, 3.4) + ellipse(6, -36, 3)} fill={blend("#13285A", "#A98ABD", lit)} stroke="none" />
    </g>
  );
};

const deepPlan = ({ W, H, isShort, near }: Page) => {
  const k = isShort ? 1 : 0.6;
  const top = near + (isShort ? 56 : 10);
  const at = (x: number, y: number) => ({ x: x * W, y: mix(top, H, y) });
  const jelly = (x: number, from: number, to: number, r: number, beat: number, seed: number): Swim => ({ x: at(x, 0).x, from: at(x, from).y, to: at(x, to).y, r: r * k, beat, at: seed * 13, sway: 16 * k, seed, settle: 80 });
  const swims = isShort
    ? [jelly(0.16, 1.04, 0.6, 58, 42, 1), jelly(0.42, 0.9, 0.34, 92, 54, 2), jelly(0.62, 1.0, 0.66, 44, 36, 3), jelly(0.8, 0.86, 0.3, 76, 48, 4), jelly(0.93, 1.05, 0.62, 38, 34, 5), jelly(0.1, 0.8, 0.2, 40, 36, 6)]
    : [jelly(0.05, 1.1, 0.56, 70, 42, 1), jelly(0.17, 0.9, 0.3, 92, 54, 2), jelly(0.33, 1.1, 0.5, 52, 36, 3), jelly(0.84, 0.9, 0.3, 90, 48, 4), jelly(0.68, 1.1, 0.5, 52, 34, 5), jelly(0.5, 1.0, 0.38, 60, 38, 6)];
  return { k, top, swims, lit: litTimes(swims, isShort ? 9 : 17) };
};
const SCENE_SKINS = [0, 1, 3, 2, 4, 4] as const;

const JellyDeep: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now0, W, H, isLite, isOn, seen: shown } = useFx(fx);
  if (!isOn) return null;
  const t = now0 * PACE;
  const page = pageOf(zone, W, H);
  const { k, top, swims, lit } = deepPlan(page);
  const { isShort } = page;
  const come = 1 - softly(t, 0, 36);
  const surface = range(61).map((i): P => { const x = (i / 60) * (W + 20) - 10; return [x, top + 7 * k * Math.sin(x / (92 * k) + t * 0.055) + 4 * k * Math.sin(x / (41 * k) - t * 0.04)]; });
  const now = swims.map((s, i) => ({ s, i, skin: SKINS[SCENE_SKINS[i]], lit: softly(t, lit[i], lit[i] + 34), ...bodyAt(s, t) }));
  const mean = now.reduce((sum, j) => sum + j.lit, 0) / now.length;
  const late = Math.max(...lit);
  const lamp = softly(t, late + 40, late + 84);
  const kelp = (x: number, high: number, seed: number) => {
    const mid = range(13).map((j): P => { const q = j / 12; return [x + (20 * Math.sin(q * 5 - t * 0.045 + seed) * q + 10 * Math.sin(seed)) * k, H + 14 - q * high]; });
    const leaves = mid.slice(1, 12).map(([a, b], j) => { const s = j % 2 ? 1 : -1; const l = (34 + 12 * pick(j + seed * 7, "kelp")) * k; const w = 6 * Math.sin(t * 0.06 + j + seed) * k; return `M${n1(a)} ${n1(b)}q${n1(s * l * 0.5)} ${n1(-16 * k)} ${n1(s * l)} ${n1(-12 * k + w)}q${n1(-s * l * 0.4)} ${n1(16 * k)} ${n1(-s * l)} ${n1(12 * k - w)}Z`; }).join("");
    return { stem: open(mid), leaves };
  };
  const plants = (isShort ? [[0.03, 330, 1], [0.27, 190, 2], [0.52, 150, 3], [0.98, 360, 4]] : [[0.015, 200, 1], [0.25, 130, 2], [0.43, 90, 3], [0.6, 110, 5], [0.76, 130, 6], [0.985, 210, 4]]).map(([x, high, seed]) => kelp(x * W, high, seed));
  // a school of small fish that turns to the light, the way herring do
  const fish = range(isLite ? 8 : 18).map((i) => { const go = ((t * 1.15 + 260 * pick(0, "school")) % (W + 700)) - 350; const row = i % 5; const x = W - go + (i * 24 + 16 * Math.sin(i * 2.3)) * k; const y = mix(top, H, isShort ? 0.79 : 0.72) + (row - 2) * 20 * k + 12 * k * Math.sin(t * 0.05 + x * 0.006) + 5 * k * Math.sin(i * 7); const wag = 3.4 * k * Math.sin(t * 0.34 + i * 1.7); return `M${n1(x - 17 * k)} ${n1(y)}Q${n1(x - 3 * k)} ${n1(y - 8 * k)} ${n1(x + 11 * k)} ${n1(y)}L${n1(x + 20 * k)} ${n1(y - 6 * k + wag)}V${n1(y + 6 * k + wag)}L${n1(x + 11 * k)} ${n1(y)}Q${n1(x - 3 * k)} ${n1(y + 8 * k)} ${n1(x - 17 * k)} ${n1(y)}Z`; });
  const goal = page.object.y + page.object.size * 0.5;
  const motes = range(isLite ? 6 : 16).map((i) => {
    const age = t - HERO + 44 - i * 6.9;
    const p = (age % 110) / 110;
    if (age < 0) return "";
    const side = i % 2 ? 1 : -1;
    const edgeX = isShort ? W / 2 + side * (W / 2 - 14 - 30 * pick(i, "motex")) : W / 2 + side * (page.wordsRight - W / 2 + 24 + 70 * pick(i, "motex"));
    const x = mix(edgeX, W / 2 + side * page.object.size * 0.62, ramp(p, 0.62, 1) ** 1.6) + 7 * k * Math.sin(p * 11 + i);
    const y = mix(top, goal, 1 - (1 - p) ** 1.5);
    const r = mix(4.5, 10, pick(i, "moter")) * k * Math.sin(Math.PI * Math.min(1, p * 1.05));
    return r < 0.2 ? "" : `M${n1(x)} ${n1(y - r * 1.7)}Q${n1(x + r * 0.3)} ${n1(y - r * 0.3)} ${n1(x + r * 1.5)} ${n1(y)}Q${n1(x + r * 0.3)} ${n1(y + r * 0.3)} ${n1(x)} ${n1(y + r * 1.7)}Q${n1(x - r * 0.3)} ${n1(y + r * 0.3)} ${n1(x - r * 1.5)} ${n1(y)}Q${n1(x - r * 0.3)} ${n1(y - r * 0.3)} ${n1(x)} ${n1(y - r * 1.7)}Z`;
  }).join("");
  const floor = `M-10 ${H + 10}V${n1(H - 46 * k)}Q${W * 0.1} ${n1(H - 84 * k)} ${W * 0.2} ${n1(H - 40 * k)}T${W * 0.42} ${n1(H - 30 * k)}T${W * 0.66} ${n1(H - 34 * k)}T${W * 0.86} ${n1(H - 52 * k)}T${W + 10} ${n1(H - 60 * k)}V${H + 10}Z`;
  const angler = isShort ? { x: 770, y: H - 96, s: 0.92 } : { x: W * 0.755, y: H - 58, s: 0.52 };
  const spark = PLANKTON.slice(0, isLite ? 24 : 64).map((p) => { const seenAt = softly(t, FIRST + p.late + p.y * 30, FIRST + p.late + p.y * 30 + 36); const twinkle = 0.62 + 0.38 * Math.sin(t * 0.07 + p.late); return { x: p.x * W + 14 * k * Math.sin(t * 0.02 + p.late), y: mix(top + 24 * k, H - 20 * k, 1 - ((1 - p.y + (t * p.drift) / 900) % 1)), r: p.r * k * mix(0.55, 1.25, seenAt * twinkle), glows: seenAt }; });
  return (
    <Full opacity={shown}>
      <defs>
        <linearGradient id={`${id}deep`} x2="0" y2="1"><stop offset="0" stopColor="#3C86CC" /><stop offset="0.16" stopColor="#2360A8" /><stop offset="0.5" stopColor="#123B7C" /><stop offset="1" stopColor="#081C48" /></linearGradient>
        <clipPath id={`${id}water`}><path d={`${open(surface)}V${H + 20}H-10Z`} /></clipPath>
        <radialGradient id={`${id}lamp`}><stop offset="0" stopColor="#FFF08A" stopOpacity="0.55" /><stop offset="1" stopColor="#FFF08A" stopOpacity="0" /></radialGradient>
        {now.map((j) => <React.Fragment key={j.i}><BellTone id={`${id}bell${j.i}`} skin={j.skin} lit={j.lit} /><radialGradient id={`${id}halo${j.i}`}><stop offset="0" stopColor={j.skin.main} stopOpacity="0.62" /><stop offset="0.5" stopColor={j.skin.main} stopOpacity="0.22" /><stop offset="1" stopColor={j.skin.main} stopOpacity="0" /></radialGradient></React.Fragment>)}
      </defs>
      {/* sparks that leave the water and carry the light up beside the words */}
      {t > HERO - 44 && <path d={motes} fill="#FF9CC8" stroke="#B02A72" strokeWidth={2.6 * k} />}
      <g transform={`translate(0 ${n1(come * (H - top + 60))})`}>
        <path d={`${open(surface)}V${H + 20}H-10Z`} fill={`url(#${id}deep)`} stroke={INK} strokeWidth={5 * k} />
        {/* daylight that still comes down, slowly moving */}
        <path d={range(6).map((i) => { const x = ((i + 0.4) / 6) * W + 22 * k * Math.sin(t * 0.02 + i * 2); const l = mix(170, 330, pick(i, "ray")) * k; return poly([[x - 16 * k, top + 6 * k], [x + 26 * k, top + 6 * k], [x + 70 * k, top + l], [x - 42 * k, top + l]]); }).join("")} fill="#8CC8F5" opacity="0.13" />
        <path d={open(surface)} stroke="#CDEBFA" strokeWidth={5 * k} fill="none" transform={`translate(0 ${8 * k})`} /><path d={range(9).map((i) => { const x = ((i * 0.23 + 0.05) % 1) * W; const y = top + 26 * k + 8 * k * Math.sin(i * 3 + t * 0.05); return `M${n1(x)} ${n1(y)}q${20 * k} ${-8 * k} ${40 * k} 0`; }).join("")} stroke="#9CD0F2" strokeWidth={4 * k} fill="none" />
        <path d={plants.map((p) => p.stem).join("")} stroke="#0A2147" strokeWidth={9 * k} fill="none" /><path d={plants.map((p) => p.leaves).join("")} fill={blend("#0E2F5E", "#1D7A72", mean)} stroke="#0A2147" strokeWidth={3 * k} />
        <path d={spark.filter((p) => p.glows < 1).map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#7FA9DC" opacity="0.7" /><path d={spark.filter((p) => p.glows > 0).map((p) => ellipse(p.x, p.y, p.r * p.glows)).join("")} fill="#B9FFE6" />
        <path d={fish.join("")} fill={blend("#2C5796", "#BFE3FF", mean)} stroke="#0A2147" strokeWidth={2.6 * k} />
        {/* the light: a halo for everyone who glows, and the ring that carries it on */}
        <g clipPath={`url(#${id}water)`}>
        {now.map((j) => (j.lit > 0.02 ? <circle key={j.i} cx={n1(j.x)} cy={n1(j.y - j.s.r * 0.2)} r={n1(j.s.r * 3.1 * (0.6 + 0.4 * j.lit) * (1 + 0.05 * closedAt(j.s, t)))} fill={`url(#${id}halo${j.i})`} opacity={n1(j.lit)} /> : null))}
        {now.map((j) => { const age = t - lit[j.i]; return age > 0 && age < 60 ? <circle key={j.i} cx={n1(j.x)} cy={n1(j.y - j.s.r * 0.2)} r={n1(j.s.r * 0.8 + age * 9 * k)} fill="none" stroke={j.skin.light} strokeWidth={n1(7 * k * (1 - age / 60))} opacity={n1(0.9 * inOut(age, 60, 14, 40))} /> : null; })}
        </g>
        <path d={floor} fill={blend("#071738", "#16386B", mean)} stroke="#050F28" strokeWidth={5 * k} />
        <path d={range(12).map((i) => ellipse(((i * 0.37 + 0.03) % 1) * W, H - mix(6, 26, pick(i, "stone")) * k, mix(7, 20, pick(i, "stoner")) * k, mix(5, 11, pick(i, "stonek")) * k)).join("")} fill={blend("#0D2450", "#2B5A94", mean)} stroke="#050F28" strokeWidth={3 * k} />
        <g transform={`translate(${n1(angler.x - 26 * k * Math.sin(t * 0.017))} ${n1(angler.y + 5 * Math.sin(t * 0.06))}) scale(${angler.s})`}><Angler t={t} lit={lamp} id={id} /></g>
        {now.map((j) => <g key={j.i} transform={`translate(${n1(j.x)} ${n1(j.y)}) rotate(${n1(j.tilt)})`}><Jelly id={`${id}bell${j.i}`} swim={j.s} t={t} lit={j.lit} skin={j.skin} k={k} isLite={isLite} /></g>)}
      </g>
    </Full>
  );
};

/** Behind the object: a great compass jellyfish that carries it like a lamp; it gets the light last, when the deep glows. */
const JellyLamp: React.FC<ObjectFx> = ({ size, duration, room = 40, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now0, isLite, isOn, seen: shown } = useFx({ duration, ...fx });
  if (!isOn) return null;
  const t = now0 * PACE;
  const lit = softly(t, HERO, HERO + 50);
  const come = softly(t, 0, 36);
  const r = Math.min(138, 74 + room); // the top of the closed bell stays under the logo
  const swim: Swim = { x: 100, from: 128, to: 84, r, beat: 66, at: 8, sway: 5, seed: 7, settle: 26 };
  const now = bodyAt({ ...swim, r: r * 0.16 }, t);
  const skin = { ...SKINS[4], kind: "compass", heart: "#A8206A", dim: "#A9BCE6", dimDark: "#7F95CC" } as const;
  return (
    <OnObject size={size} opacity={shown * come} isBehind>
      <defs><BellTone id={`${id}bell`} skin={skin} lit={lit} /><radialGradient id={`${id}halo`}><stop offset="0.3" stopColor="#FF9CC8" stopOpacity="0.75" /><stop offset="0.65" stopColor="#FFC58A" stopOpacity="0.32" /><stop offset="1" stopColor="#FFC58A" stopOpacity="0" /></radialGradient></defs>
      {lit > 0.02 && <circle cx="100" cy="80" r={n1(r * 1.14 * (0.8 + 0.2 * lit))} fill={`url(#${id}halo)`} opacity={n1(lit)} />}
      <g transform={`translate(${n1(now.x)} ${n1(now.y)}) rotate(${n1(now.tilt * 0.35)}) scale(1.14 1)`}><Jelly id={`${id}bell`} swim={{ ...swim, r }} t={t} lit={lit} skin={skin} k={0.42} isBig isLite={isLite} /></g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ CoralGrow */
type Tone = readonly [main: string, dark: string, light: string];
const REEF = { rose: ["#FF6F86", "#BE2E55", "#FFD0D4"], orange: ["#FF9440", "#C4520F", "#FFE0B0"], violet: ["#A76CF2", "#6330B4", "#E6D2FF"], yellow: ["#FFC93F", "#C5830A", "#FFF3BE"], teal: ["#2FC6AE", "#0D766E", "#C6F8EA"], blue: ["#5790F7", "#2250B5", "#D2E3FF"] } as const satisfies Record<string, Tone>;
type CoralKind = "staghorn" | "fan" | "brain" | "tubes" | "table" | "anemone";
type Planted = { kind: CoralKind; x: number; y: number; s: number; tone: keyof typeof REEF; late: number; seed: number };

/** One coral, its foot at 0 0, `s` = its height. `ink` = width of the outline. */
const CoralBody: React.FC<{ plant: Planted; g: number; t: number; ink: number }> = ({ plant: { kind, s, tone, seed }, g, t, ink }) => {
  const [main, dark, light] = REEF[tone];
  const up = (points: readonly P[]) => points.map(([x, y]): P => [x * s, y * s]);
  const flow = Math.sin(t * 0.045 + seed * 1.7);
  if (kind === "staghorn" || kind === "fan") {
    const isFan = kind === "fan";
    const { layers, tips } = grownAt(twigsOf(seed, isFan), g, ([x, y]) => [x + (isFan ? 0.05 : 0.006) * flow * y * y, y]);
    const wide = (deep: number) => s * (isFan ? 0.045 : 0.115) * 0.79 ** deep * (0.5 + 0.5 * g);
    const lines = layers.map((l) => l.map((p) => open(up(p))).join(""));
    return (
      <g fill="none">
        {isFan && <path d={layers.slice(1).map((l) => open(up(l.map((q) => q[2]))) + open(up(l.map((q) => q[1])))).join("")} stroke={main} strokeWidth={n1(s * 0.012)} />}
        {lines.map((d, i) => <path key={i} d={d} stroke={INK} strokeWidth={n1(wide(i) + ink * (isFan ? 1.2 : 2))} />)}
        {lines.map((d, i) => <path key={i} d={d} stroke={isFan ? dark : main} strokeWidth={n1(wide(i))} />)}
        {!isFan && <><path d={lines.join("")} stroke={dark} strokeWidth={n1(s * 0.018)} transform={`translate(${n1(s * 0.018)} 0)`} opacity="0.7" /><path d={lines.join("")} stroke={light} strokeWidth={n1(s * 0.014)} strokeDasharray={`${n1(s * 0.02)} ${n1(s * 0.04)}`} transform={`translate(${n1(-s * 0.017)} 0)`} /></>}
        <path d={tips.map(([x, y]) => ellipse(x * s, y * s, s * (isFan ? 0.012 : 0.026))).join("")} fill={light} stroke={INK} strokeWidth={n1(ink * (isFan ? 0.3 : 0.7))} />
      </g>
    );
  }
  if (kind === "brain") {
    const r = s * mix(0.12, 1, g);
    return (
      <g>
        <path d={`M${n1(-r)} ${n1(r * 0.05)}C${n1(-r * 1.08)} ${n1(-r * 0.62)} ${n1(-r * 0.55)} ${n1(-r * 0.92)} 0 ${n1(-r * 0.9)}S${n1(r * 1.08)} ${n1(-r * 0.62)} ${n1(r)} ${n1(r * 0.05)}Q0 ${n1(r * 0.24)} ${n1(-r)} ${n1(r * 0.05)}Z`} fill={main} stroke={INK} strokeWidth={ink} />
        <path d={`M${n1(r * 0.3)} ${n1(-r * 0.86)}C${n1(r * 0.8)} ${n1(-r * 0.76)} ${n1(r * 1.03)} ${n1(-r * 0.4)} ${n1(r * 0.98)} ${n1(r * 0.05)}Q${n1(r * 0.6)} ${n1(r * 0.13)} ${n1(r * 0.2)} ${n1(r * 0.13)}C${n1(r * 0.7)} ${n1(-r * 0.2)} ${n1(r * 0.66)} ${n1(-r * 0.6)} ${n1(r * 0.3)} ${n1(-r * 0.86)}Z`} fill={dark} opacity="0.45" />
        <path d={foldsOf(g, seed).map((l) => open(l.map(([x, y]): P => [x * r, y * r]))).join("")} stroke={dark} strokeWidth={n1(s * 0.055)} fill="none" /><path d={foldsOf(g, seed).map((l) => open(l.map(([x, y]): P => [x * r - s * 0.006, y * r - s * 0.034]))).join("")} stroke={light} strokeWidth={n1(s * 0.018)} fill="none" />
      </g>
    );
  }
  if (kind === "tubes") {
    const tubes = ([[-0.3, 0.62, -0.16], [0.28, 0.72, 0.15], [-0.08, 1, -0.04], [0.08, 0.5, 0.05]] as const).flatMap(([x, h, lean], i) => {
      const q = ramp(g, i * 0.1, 0.65 + i * 0.1);
      const [x0, y0, y1, w] = [x * s * 0.8, i > 2 ? s * 0.05 : 0, -h * s * q, s * 0.108 * (0.6 + 0.4 * q) * softly(q, 0, 0.14)];
      return q > 0 ? [{ i, x0, y0, y1, w, x1: x0 + (lean + 0.012 * flow) * s * q * 1.6 }] : [];
    });
    return (
      <g stroke={INK} strokeWidth={ink}>
        {tubes.map(({ i, x0, y0, x1, y1, w }) => <React.Fragment key={i}><path d={`M${n1(x0 - w * 0.72)} ${n1(y0)}Q${n1(x0 - w)} ${n1(y1 * 0.5)} ${n1(x1 - w)} ${n1(y1)}H${n1(x1 + w)}Q${n1(x0 + w * 1.1)} ${n1(y1 * 0.5)} ${n1(x0 + w * 0.72)} ${n1(y0)}Z`} fill={main} /><path d={`M${n1(x1 + w * 0.55)} ${n1(y1 + w * 0.6)}Q${n1(x0 + w * 0.75)} ${n1(y1 * 0.5)} ${n1(x0 + w * 0.4)} 0`} stroke={dark} strokeWidth={n1(w * 0.5)} fill="none" /><path d={ellipse(x1, y1, w * 1.12, w * 0.5)} fill={light} /></React.Fragment>)}
        <path d={tubes.flatMap(({ x0, x1, y1, w }) => range(4).map((j) => `M${n1(mix(x0, x1, (1 - j * 0.22) ** 2) - w * 0.6)} ${n1(y1 * (1 - j * 0.22) + w * 0.9)}q${n1(w * 0.3)} ${n1(w * 0.2)} ${n1(w * 0.6)} 0`)).join("")} stroke={light} strokeWidth={n1(s * 0.02)} fill="none" /><path d={tubes.map(({ x1, y1, w }) => ellipse(x1, y1 + w * 0.06, w * 0.66, w * 0.25)).join("")} fill={dark} stroke="none" />
      </g>
    );
  }
  if (kind === "table") {
    const plates = [[0, 0.44, 0.62], [-0.16, 0.7, 0.5], [0.14, 0.94, 0.38]] as const;
    return <g stroke={INK} strokeWidth={ink}><path d={`M${n1(-s * 0.13)} 0Q${n1(-s * 0.05)} ${n1(-s * 0.3 * g)} ${n1(-s * 0.09)} ${n1(-s * 0.86 * g)}H${n1(s * 0.09)}Q${n1(s * 0.05)} ${n1(-s * 0.3 * g)} ${n1(s * 0.15)} 0Z`} fill={dark} />{plates.map(([x, y, w], i) => { const q = ramp(g, i * 0.26, 0.5 + i * 0.25); if (q <= 0) return null; const [cx, cy, rw] = [x * s, -y * s * mix(0.6, 1, g), w * s * q]; return <g key={i}><path d={`M${n1(cx - rw)} ${n1(cy)}Q${n1(cx - rw * 0.4)} ${n1(cy + rw * 0.36)} ${n1(cx)} ${n1(cy + rw * 0.42)}T${n1(cx + rw)} ${n1(cy)}Z`} fill={dark} /><path d={soft(range(18).map((j): P => { const a = (j / 18) * Math.PI * 2; const b = 1 + 0.07 * Math.sin(j * 2.6 + i); return [cx + Math.cos(a) * rw * b, cy + Math.sin(a) * rw * 0.2 * b]; }))} fill={main} /><path d={range(13).map((j) => { const a = j * 2.4; const d = Math.sqrt((j + 0.5) / 13) * 0.82; return `M${n1(cx + Math.cos(a) * d * rw)} ${n1(cy + Math.sin(a) * d * rw * 0.19)}v${n1(-s * 0.045)}`; }).join("")} stroke={light} strokeWidth={n1(s * 0.03)} /></g>; })}</g>;
  }
  // an anemone: a foot and soft arms that all lean with the swell, one after the other
  const arms = range(17).map((i) => { const u = mix(-1, 1, ((i * 7) % 17) / 16); const h = s * mix(0.62, 0.95, pick(i + seed, "arm")) * g * (1 - 0.3 * u * u); const bend = s * 0.13 * Math.sin(t * 0.06 + u * 1.6 + seed) * g; const x0 = u * s * 0.36 * mix(0.5, 1, g); return { tip: [x0 + u * s * 0.34 * g + bend, -s * 0.22 - h * 0.8] as P, d: `M${n1(x0)} ${n1(-s * 0.2)}Q${n1(x0 + u * s * 0.1 - bend * 0.8)} ${n1(-s * 0.2 - h * 0.45)} ${n1(x0 + u * s * 0.34 * g + bend)} ${n1(-s * 0.22 - h * 0.8)}` }; });
  const [far, near] = [arms.slice(0, 8), arms.slice(8)];
  return (
    <g fill="none">
      {[far, near].map((set, i) => <g key={i}><path d={set.map((a) => a.d).join("")} stroke={INK} strokeWidth={n1(s * 0.085 + ink * 1.5)} /><path d={set.map((a) => a.d).join("")} stroke={i ? main : dark} strokeWidth={n1(s * 0.085)} /><path d={set.map(({ tip: [x, y] }) => ellipse(x, y, s * 0.058)).join("")} fill={light} stroke={INK} strokeWidth={n1(ink * 0.8)} /></g>)}
      <path d={`M${n1(-s * 0.4 * mix(0.5, 1, g))} ${n1(-s * 0.24)}Q0 ${n1(-s * 0.08)} ${n1(s * 0.4 * mix(0.5, 1, g))} ${n1(-s * 0.24)}Q${n1(s * 0.3)} ${n1(s * 0.02)} ${n1(s * 0.26)} ${n1(s * 0.04)}H${n1(-s * 0.26)}Q${n1(-s * 0.3)} ${n1(s * 0.02)} ${n1(-s * 0.4 * mix(0.5, 1, g))} ${n1(-s * 0.24)}Z`} fill={dark} stroke={INK} strokeWidth={ink} />
    </g>
  );
};

/** A coral comes out of the stone as a point: its foot, its lines and its first arms get their size together. */
const Coral: React.FC<React.ComponentProps<typeof CoralBody>> = (props) => {
  const born = softly(props.g, 0, 0.12);
  if (born < 0.002) return null;
  return born < 1 ? <g transform={`scale(${born.toFixed(4)})`}><CoralBody {...props} /></g> : <CoralBody {...props} />;
};
/** A small round fish, 60 long, looks to the right; `kind` 0 = clown fish, 1 = blue tang, 2 = yellow. */
const ReefFish: React.FC<{ kind: number; wag: number }> = ({ kind, wag }) => {
  const [main, dark] = ([["#FF7A2E", "#D14E0D"], ["#3C78F0", "#1C3FA8"], ["#FFCB3B", "#D8920C"]] as const)[kind];
  return (
    <g stroke={INK} strokeWidth="4">
      <path d={`M-22 0Q-34 ${n1(-15 + wag)} -44 ${n1(-14 + wag * 1.6)}Q-38 ${n1(wag)} -44 ${n1(14 + wag * 1.6)}Q-34 ${n1(15 + wag)} -22 0Z`} fill={kind === 1 ? "#FFCB3B" : main} />
      <path d="M-14 -13Q0 -30 16 -13ZM-8 14Q0 26 10 14Z" fill={dark} /><path d="M-28 0C-18 -20 14 -23 30 0C14 23 -18 20 -28 0Z" fill={main} />
      {kind === 0 && <path d="M10 -15Q4 0 10 15L2 17Q-4 0 2 -17ZM-10 -15Q-14 0 -10 15L-17 11Q-20 0 -17 -11Z" fill="#FFFFFF" strokeWidth="2.6" />}
      {kind === 1 && <path d="M-22 -3C-10 -16 6 -14 12 -5C4 -8 -4 -2 -8 6C-12 4 -18 2 -22 -3Z" fill={INK} stroke="none" />}
      <path d={`M-2 3Q${n1(-10 + wag * 0.4)} ${n1(9 + wag * 0.6)} -5 12Q3 11 4 4Z`} fill={dark} strokeWidth="2.6" /><circle cx="19.5" cy="-4" r="3.6" fill={INK} stroke="#FFFFFF" strokeWidth="2.6" />
    </g>
  );
};
/** A green turtle, 190 long, flies to the right with slow strokes. */
const Turtle: React.FC<{ beat: number }> = ({ beat }) => {
  const flap = Math.sin(beat);
  return (
    <g stroke={INK} strokeWidth="5">
      <path d={`M34 -2Q${n1(52)} ${n1(-46 * flap - 10)} ${n1(14)} ${n1(-78 * flap - 6)}Q${n1(8)} ${n1(-40 * flap)} 14 -4Z`} fill="#4F8A4C" />
      <path d={`M-56 4Q-86 ${n1(-6 + 10 * flap)} -92 ${n1(12 + 12 * flap)}Q-74 ${n1(18 + 4 * flap)} -50 12Z`} fill="#6FAE5E" />
      <path d="M50 2Q66 -22 88 -14Q102 -4 92 8Q74 18 52 14Z" fill="#8CC46A" /><path d="M60 -6l9 -5l7 6l-7 7ZM74 -12l8 1M62 8h12" fill="#5D9A50" strokeWidth="2.6" /><circle cx="86" cy="-3" r="4" fill={INK} stroke="none" /><path d="M92 5q-6 3 -11 1" fill="none" strokeWidth="3" />
      <path d="M-62 8C-52 -34 34 -40 58 6C30 24 -36 26 -62 8Z" fill="#B9813E" /><path d="M-62 8C-36 26 30 24 58 6C40 14 -30 16 -62 8Z" fill="#F0D99A" />
      <path d="M-44 -8L-26 -22L-8 -26L-2 -8L-18 4L-38 4ZM-2 -8L-8 -26L18 -24L34 -10L22 4L6 4ZM34 -10L48 2" fill="#D9A55A" strokeWidth="3.4" />
      <path d={`M30 8Q${n1(40)} ${n1(-54 * flap + 26)} ${n1(-4)} ${n1(-86 * flap + 26)}Q${n1(-8)} ${n1(-40 * flap + 20)} 8 10Z`} fill="#8CC46A" /><path d={`M24 6Q${n1(26)} ${n1(-40 * flap + 24)} ${n1(4)} ${n1(-64 * flap + 24)}`} fill="none" stroke="#5D9A50" strokeWidth="5" strokeDasharray="7 8" />
    </g>
  );
};

const lagoonPlan = ({ W, H, isShort, near }: Page) => {
  const k = isShort ? 1 : 0.62;
  const top = near + (isShort ? 46 : 8);
  const floor = (x: number) => H - (isShort ? 118 : 46) - 16 * k * Math.sin(x / (170 * k) + 0.8) - 7 * k * Math.sin(x / (61 * k));
  const make = (kind: CoralKind, x: number, down: number, s: number, tone: keyof typeof REEF, late: number, seed: number): Planted => ({ kind, x: x * W, y: floor(x * W) + down * k, s: s * k, tone, late, seed });
  const plants = isShort
    ? [make("fan", 0.13, 6, 330, "violet", 0.42, 3), make("staghorn", 0.5, 0, 330, "rose", 0, 1), make("tubes", 0.72, 10, 190, "yellow", 0.5, 4), make("fan", 0.93, 8, 270, "orange", 0.7, 6), make("table", 0.29, 34, 200, "teal", 0.3, 2), make("brain", 0.66, 62, 96, "orange", 0.22, 5), make("staghorn", 0.06, 76, 170, "yellow", 0.62, 7), make("anemone", 0.87, 70, 150, "rose", 0.45, 8), make("brain", 0.4, 88, 66, "violet", 0.78, 9), make("staghorn", 0.2, 96, 96, "blue", 0.9, 10)]
    : [make("fan", 0.05, 4, 205, "violet", 0.42, 3), make("staghorn", 0.5, 0, 200, "rose", 0, 1), make("tubes", 0.63, 6, 170, "yellow", 0.5, 4), make("fan", 0.955, 6, 205, "orange", 0.7, 6), make("table", 0.38, 12, 180, "teal", 0.3, 2), make("brain", 0.57, 22, 76, "orange", 0.22, 5), make("staghorn", 0.14, 10, 200, "yellow", 0.62, 7), make("anemone", 0.77, 22, 140, "rose", 0.45, 8), make("brain", 0.24, 26, 80, "violet", 0.78, 9), make("staghorn", 0.86, 14, 170, "blue", 0.9, 10)];
  return { k, top, floor, plants, home: plants[7] };
};

const CoralLagoon: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now, W, H, isLite, isOn, seen: shown } = useFx(fx);
  if (!isOn) return null;
  const t = now * PACE;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { k, top, floor, plants, home } = lagoonPlan(page);
  const come = 1 - softly(t, 0, 36);
  const surface = range(61).map((i): P => { const x = (i / 60) * (W + 20) - 10; return [x, top + 6 * k * Math.sin(x / (80 * k) + t * 0.06) + 3.4 * k * Math.sin(x / (37 * k) - t * 0.05)]; });
  const sand = `${open(range(61).map((i): P => { const x = (i / 60) * (W + 20) - 10; return [x, floor(x) - 10 * k]; }))}V${H + 10}H-10Z`;
  const first = plants[1];
  const larva = larvaAt(t, [first.x + 60 * k, top + 20 * k], [first.x, first.y - 8 * k]);
  const polyp = softly(t, LANDS - 2, LANDS + 22) * (1 - softly(t, GROWS + 12, GROWS + 46));
  // the leaf with the year closes, and opens again with the next one
  const years = Math.max(0, ((t - GROWS) / (DONE - GROWS)) * 9);
  const year = 1 + Math.min(9, Math.floor(years));
  const flip = (year > 1 ? softly(years - year + 1, 0, 0.32) : 1) * (year < 10 ? 1 - softly(years - year + 1, 0.68, 1) : 1);
  const board = isShort ? { x: W * 0.375, y: H - 26, s: 1 } : { x: W * 0.445, y: H - 8, s: 0.58 };
  // light that the waves focus on the floor
  const net = range(isLite ? 5 : 11).map((i) => { const x = ((i * 0.37 + 0.04) % 1) * W + 22 * k * Math.sin(t * 0.035 + i * 2); const y = mix(floor(x) + 12 * k, H - 6, (i * 0.618) % 1); const w = mix(50, 110, pick(i, "net")) * k; return `M${n1(x - w)} ${n1(y)}q${n1(w * 0.5)} ${n1(-15 * k + 5 * Math.sin(t * 0.07 + i))} ${n1(w)} 0t${n1(w)} ${n1(-4 * k)}`; }).join("");
  // the fish come when there is something to live in: first the small ones, one after the other
  const fish = range(isLite ? 3 : 5).map((i) => {
    const at = 112 + i * 13;
    const come2 = EASE.inOut(ramp(t, at, at + 72));
    const way = t * mix(0.018, 0.028, pick(i, "fw")) + i * 1.7;
    const spot: P = [W * ([0.36, 0.62, 0.8, 0.22, 0.5, 0.7, 0.12][i]) + Math.cos(way) * 84 * k, mix(top + 70 * k, floor(W / 2) - 60 * k, [0.55, 0.3, 0.62, 0.36, 0.12, 0.16, 0.7][i]) + Math.sin(way * 2) * 16 * k];
    const side = i % 2 ? 1 : -1;
    const x = mix(side > 0 ? W + 90 : -90, spot[0], come2);
    const look = mix(-side, -Math.tanh(4 * Math.sin(way)), softly(t, at + 44, at + 80)); // it turns round softly
    return { i, x, y: spot[1], flip: look, kind: i % 2 ? 1 : 2, s: mix(0.62, 0.95, pick(i, "fs")) * k * (isShort ? 1 : 0.86), wag: 7 * Math.sin(t * 0.27 + i * 2), seen: come2 > 0 };
  });
  const nemo = EASE.inOut(ramp(t, 190, 256));
  const nemoSpot: P = [mix(W + 90, home.x + 26 * k * Math.sin(t * 0.05), nemo), mix(home.y - 260 * k, home.y - home.s * 0.92 + 9 * k * Math.sin(t * 0.09), nemo)];
  const glide = ((t - 160) % 420) / 210;
  const tube = plants[2];
  return (
    <Full opacity={shown}>
      <defs><linearGradient id={`${id}sea`} x2="0" y2="1"><stop offset="0" stopColor="#B4F0EC" /><stop offset="0.3" stopColor="#6FDCDD" /><stop offset="1" stopColor="#2FAFC8" /></linearGradient><linearGradient id={`${id}sand`} x2="0" y2="1"><stop offset="0" stopColor="#FFF4D2" /><stop offset="1" stopColor="#EFCF92" /></linearGradient></defs>
      <g transform={`translate(0 ${n1(come * (H - top + 60))})`}>
        <path d={`${open(surface)}V${H + 20}H-10Z`} fill={`url(#${id}sea)`} stroke={INK} strokeWidth={5 * k} /><path d={open(surface)} stroke="#FFFFFF" strokeWidth={6 * k} fill="none" transform={`translate(0 ${8 * k})`} />
        <path d={range(7).map((i) => { const x = ((i + 0.3) / 7) * W + 18 * k * Math.sin(t * 0.022 + i * 1.9); const l = mix(200, 420, pick(i, "ray")) * k; return poly([[x, top + 8 * k], [x + 34 * k, top + 8 * k], [x - 40 * k + l * 0.1, top + l], [x - 110 * k + l * 0.1, top + l]]); }).join("")} fill="#FFFFFF" opacity="0.22" />
        {/* the old reef far away, blue with distance */}
        <path d={`M-10 ${n1(floor(0))}${range(16).map((i) => { const x = ((i + 0.5) / 16) * W; const h = mix(40, 128, pick(i, "far")) * k; return `Q${n1(x - W / 40)} ${n1(floor(x) - h * 1.25)} ${n1(x)} ${n1(floor(x) - h)}T${n1(x + W / 32)} ${n1(floor(x) - 22 * k)}`; }).join("")}V${H}H-10Z`} fill="#3BA9C4" opacity="0.65" />
        {glide > 0 && glide < 1 && <g transform={`translate(${n1(mix(-150, W + 150, glide))} ${n1(mix(top + 130 * k, top + 74 * k, Math.sin(glide * Math.PI)) + 8 * k * Math.sin(t * 0.09))}) scale(${n1((isShort ? 0.95 : 0.5) * 10)}) scale(0.1) rotate(${n1(-7 * Math.cos(glide * Math.PI))})`}><Turtle beat={t * 0.13} /></g>}
        <path d={sand} fill={`url(#${id}sand)`} stroke={INK} strokeWidth={5 * k} />
        <path d={net} stroke="#FFFFFF" strokeWidth={6 * k} fill="none" opacity="0.85" />
        <path d={range(18).map((i) => { const x = pick(i, "shx") * W; return ellipse(x, mix(floor(x) + 14 * k, H - 6, pick(i, "shy")), mix(3, 8, pick(i, "shr")) * k, mix(2.4, 5, pick(i, "shr")) * k); }).join("")} fill="#D8A964" stroke="#A87434" strokeWidth={2 * k} />
        {/* bare stones first; the corals cover them */}
        {plants.map((p, i) => { const w = p.s * (p.kind === "brain" ? 1.05 : p.kind === "anemone" ? 0.42 : 0.3); return <g key={p.seed}><path d={ellipse(p.x + 10 * k, p.y + 12 * k, w * 1.15, 14 * k)} fill="#A87434" opacity="0.4" /><path d={`M${n1(p.x - w)} ${n1(p.y + 12 * k)}Q${n1(p.x - w * 0.92)} ${n1(p.y - 22 * k)} ${n1(p.x - w * 0.2)} ${n1(p.y - 18 * k)}T${n1(p.x + w)} ${n1(p.y + 10 * k)}Q${n1(p.x)} ${n1(p.y + 28 * k)} ${n1(p.x - w)} ${n1(p.y + 12 * k)}Z`} fill="#8F8AA0" stroke={INK} strokeWidth={4 * k} /><path d={`M${n1(p.x - w * 0.7)} ${n1(p.y - 4 * k)}Q${n1(p.x - w * 0.4)} ${n1(p.y - 13 * k)} ${n1(p.x)} ${n1(p.y - 9 * k)}`} stroke="#C9C5D6" strokeWidth={4 * k} fill="none" /><g transform={`translate(${n1(p.x)} ${n1(p.y)})`}><Coral plant={p} g={growthAt(t, p.late)} t={t} ink={4.2 * k} /></g>{i === 5 && fish.filter((f) => f.seen).map((f) => <g key={f.i} transform={`translate(${n1(f.x)} ${n1(f.y)}) scale(${(f.flip * f.s).toFixed(3)} ${f.s.toFixed(3)})`}><ReefFish kind={f.kind} wag={f.wag} /></g>)}</g>; })}
        {nemo > 0 && <g transform={`translate(${n1(nemoSpot[0])} ${n1(nemoSpot[1])}) scale(${n1(-12 * k)} ${n1(12 * k)}) scale(0.1) rotate(${n1(5 * Math.sin(t * 0.09))})`}><ReefFish kind={0} wag={8 * Math.sin(t * 0.28)} /></g>}
        {/* bubbles from the sponge */}
        <path d={range(6).map((i) => { const age = (t + i * 28) % 168; const y = tube.y - tube.s - age * 1.55 * k; const r = mix(4, 8, pick(i, "spr")) * k * (0.7 + age / 300) * softly(age, 0, 14) * softly(y - top - 16 * k, 0, 46 * k) * (1 - softly(age, 146, 168)); return t - age < 160 || r < 0.3 ? "" : ellipse(tube.x - 10 * k + 9 * k * Math.sin(age * 0.07 + i), y, r); }).join("")} fill="#E9FCFB" fillOpacity="0.7" stroke={INK} strokeWidth={2.6 * k} />
        {/* the board that counts the years */}
        <g transform={`translate(${n1(board.x)} ${n1(board.y)}) scale(${board.s}) rotate(-2)`} stroke={INK} strokeWidth="5">
          <path d="M-7 0V-70H7V0Z" fill="#A66C30" /><path d="M-64 -140H64V-66H-64Z" fill="#D9A15E" /><path d="M-56 -132H56" stroke="#F4CE95" strokeWidth="4" /><circle cx="-54" cy="-76" r="3" fill={INK} stroke="none" /><circle cx="54" cy="-76" r="3" fill={INK} stroke="none" />
          <text x="-20" y="-90" fontSize="34" fill={INK} {...LETTERS}>JAHR</text><g transform={`translate(34 -103) scale(1 ${mix(0.15, 1, flip).toFixed(2)})`}><path d="M-20 -25H20V25H-20Z" fill="#FFFDF4" strokeWidth="4" /><text y="14" fontSize="40" fill="#C4263B" {...LETTERS}>{year}</text></g>
        </g>
        {/* how it starts: one larva looks for a place and opens its arms */}
        {t < LANDS + 16 && t > 4 && <g opacity={n1(softly(t, 4, 18) * (1 - softly(t, LANDS, LANDS + 16)))} transform={`translate(${n1(larva[0])} ${n1(larva[1])}) rotate(${n1(18 * Math.sin(t * 0.15))})`}><path d={range(8).map((i) => `M${-15 + i * 4.3} ${n1(9 - Math.abs(i - 3.5))}l${n1(-3 + 2 * Math.sin(t * 0.36 + i))} 9M${-15 + i * 4.3} ${n1(-9 + Math.abs(i - 3.5))}l${n1(-3 + 2 * Math.sin(t * 0.36 + i))} -9`).join("")} stroke="#BE2E55" strokeWidth="3" /><path d={ellipse(0, 0, 21, 11)} fill="#FF6F86" stroke={INK} strokeWidth="4" /><path d="M-10 -4Q0 -8 9 -5" stroke="#FFD0D4" strokeWidth="4" fill="none" /></g>}
        {polyp > 0.02 && <g transform={`translate(${n1(first.x)} ${n1(first.y - 14 * k)}) scale(${(polyp * k).toFixed(3)})`} stroke={INK} strokeWidth="4"><path d={range(9).map((i) => { const a = -Math.PI * mix(0.08, 0.92, i / 8); const w = 4 * Math.sin(t * 0.12 + i); return `M${n1(Math.cos(a) * 10)} -26Q${n1(Math.cos(a) * 30 + w)} ${n1(-26 + Math.sin(a) * 18)} ${n1(Math.cos(a) * 42 + w)} ${n1(-26 + Math.sin(a) * 34)}`; }).join("")} strokeWidth="13" fill="none" /><path d={range(9).map((i) => { const a = -Math.PI * mix(0.08, 0.92, i / 8); const w = 4 * Math.sin(t * 0.12 + i); return `M${n1(Math.cos(a) * 10)} -26Q${n1(Math.cos(a) * 30 + w)} ${n1(-26 + Math.sin(a) * 18)} ${n1(Math.cos(a) * 42 + w)} ${n1(-26 + Math.sin(a) * 34)}`; }).join("")} stroke="#FF9FAE" strokeWidth="6.5" fill="none" /><path d="M-15 2Q-12 -16 -17 -28H17Q12 -16 15 2Z" fill="#FF6F86" /></g>}
      </g>
    </Full>
  );
};

const HOUSE_REEF: readonly Planted[] = [
  { kind: "fan", x: 6, y: 186, s: 150, tone: "orange", late: 0.3, seed: 11 }, { kind: "fan", x: 196, y: 186, s: 146, tone: "violet", late: 0.42, seed: 12 }, { kind: "staghorn", x: -28, y: 189, s: 108, tone: "teal", late: 0.1, seed: 13 },
  { kind: "staghorn", x: 226, y: 189, s: 116, tone: "rose", late: 0, seed: 14 }, { kind: "tubes", x: -60, y: 192, s: 62, tone: "violet", late: 0.56, seed: 15 }, { kind: "tubes", x: 262, y: 192, s: 58, tone: "yellow", late: 0.66, seed: 16 },
];
const HOUSE_FRONT: readonly Planted[] = [
  { kind: "brain", x: 0, y: 195, s: 21, tone: "rose", late: 0.5, seed: 17 }, { kind: "staghorn", x: 32, y: 197, s: 30, tone: "yellow", late: 0.86, seed: 18 }, { kind: "anemone", x: 198, y: 197, s: 38, tone: "teal", late: 0.6, seed: 19 }, { kind: "brain", x: 166, y: 198, s: 13, tone: "orange", late: 0.92, seed: 20 },
];
/** Round the object: the same reef on a rock of its own; what is behind the object rises beside it, small ones stand at its foot. */
const CoralRock: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t: now, isOn, seen: shown } = useFx({ duration, ...fx });
  if (!isOn) return null;
  const t = now * PACE;
  const come = softly(t, 0, 36);
  const way = t * 0.026;
  const round = EASE.inOut(ramp(t, 146, 226));
  const guest = [0, 1].map((i) => ({ i, x: 100 + Math.cos(way + i * 0.36) * 158 * mix(1.6, 1, round), y: 96 - i * 12 + Math.sin(way * 2 + i) * 9, look: -Math.tanh(4 * Math.sin(way + i * 0.36)) }));
  const rows = (list: readonly Planted[]) => list.map((p) => <g key={p.seed} transform={`translate(${p.x} ${p.y})`}><Coral plant={p} g={growthAt(t, p.late)} t={t} ink={1.7} /></g>);
  return (
    <>
      <OnObject size={size} opacity={shown} isBehind>
        <g transform={`translate(100 192) scale(${come.toFixed(3)}) translate(-100 -192)`}>
          <path d={ellipse(100, 201, 186, 6)} fill={INK} opacity="0.16" />
          {rows(HOUSE_REEF)}
          {round > 0 && guest.map((g) => <g key={g.i} opacity={n1(softly(round, 0, 0.3))} transform={`translate(${n1(g.x)} ${n1(g.y)}) scale(${(g.look * 0.4).toFixed(3)} 0.4)`}><ReefFish kind={g.i === 1 ? 2 : 1} wag={7 * Math.sin(t * 0.27 + g.i * 2)} /></g>)}
          <path d="M-84 200C-86 188 -58 184 -40 187C-20 181 16 184 40 183C70 180 130 180 160 183C190 181 214 186 236 186C262 184 286 188 284 200C240 209 -40 209 -84 200Z" fill="#8F8AA0" stroke={INK} strokeWidth="2.4" /><path d="M-76 200C-30 207 230 207 276 200C240 212 -40 212 -76 200Z" fill="#625C78" />
          <path d="M-66 192Q-48 188 -34 191M20 188Q44 185 62 187M150 187Q176 185 190 189M226 191Q246 189 262 192" stroke="#C9C5D6" strokeWidth="2.2" fill="none" /><path d={range(14).map((i) => ellipse(-60 + i * 25 + 8 * pick(i, "pit"), 197 + 3 * pick(i, "pity"), 2.2, 1.2)).join("")} fill="#625C78" />
        </g>
      </OnObject>
      <OnObject size={size} opacity={shown}>{rows(HOUSE_FRONT)}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ MessageBottle */
const BOTTLE_BODY = "M-150 -34Q-152 -50 -134 -50H34C66 -50 74 -22 104 -20H146V20H104C74 22 66 50 34 50H-134Q-152 50 -150 34Z";
/** A bottle that lies on the water, 300 long, its middle at 0 0, the neck to the right. `letter` 1 = in it, 0 = gone. */
const Bottle: React.FC<{ letter: number; hasCork: boolean; roll: number }> = ({ letter, hasCork, roll }) => (
  <g stroke={INK} strokeWidth="6">
    <path d={BOTTLE_BODY} fill="#BFEBD6" stroke="none" opacity="0.8" />
    {/* sand from the beach where it started, and a shell in it */}
    <path d={`M-143 ${n1(28 - roll)}Q-90 ${n1(18 - roll * 0.4)} -40 ${n1(33 + roll * 0.3)}Q0 40 28 44L22 47H-134Q-146 47 -143 ${n1(28 - roll)}Z`} fill="#EFCB8A" strokeWidth="3" />
    {letter > 0 && (
      <g transform={`rotate(${n1(-3 + roll * 0.25)})`} opacity={n1(letter)}>
        <path d="M-104 -24H40Q48 -8 40 14H-104Z" fill="#FFF9E8" strokeWidth="4.4" /><path d="M-100 2H42Q43 8 40 14H-104Z" fill="#E4D3A8" stroke="none" /><ellipse cx="-104" cy="-5" rx="8" ry="19" fill="#F3E6C4" strokeWidth="4.4" /><path d="M-104 -14Q-98 -5 -104 4" fill="none" strokeWidth="3" />
        <path d="M-42 -25H-24V15H-42Z" fill="#DD1F26" strokeWidth="4" /><circle cx="-33" cy="-5" r="13" fill="#DD1F26" strokeWidth="4" /><path d="M-39 -5l4 5l8 -10" fill="none" stroke="#FFFFFF" strokeWidth="4" />
      </g>
    )}
    <path d="M-134 50Q-152 50 -150 34V14Q-100 34 -20 34T104 8V20C74 22 66 50 34 50Z" fill="#3FA37C" stroke="none" opacity="0.45" />
    <path d={BOTTLE_BODY} fill="none" /><path d="M-138 -30Q-128 -16 -128 0T-138 30" fill="none" stroke="#3FA37C" strokeWidth="5" />
    <path d="M124 -26H148V26H124Z" fill="#8FD8B5" /><path d="M129 -18v12" stroke="#FFFFFF" strokeWidth="4" />
    {hasCork && <><path d="M146 -17H176Q180 0 176 17H146Z" fill="#D9A15E" strokeWidth="5" /><path d="M154 -8h6M164 4h6M156 9h4" stroke="#8F5A26" strokeWidth="3.4" /></>}
    <path d="M-120 -37H8M22 -36Q44 -33 58 -22" fill="none" stroke="#FFFFFF" strokeWidth="8" /><path d="M-134 -26Q-138 -14 -138 -2M88 -12H116" fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.85" />
  </g>
);

type Seascape = { base: number; share: number; tone: readonly [string, string]; crest: string; shift: number };
const SEAS: readonly Seascape[] = [
  { base: 226, share: 0.34, tone: ["#A9D8F0", "#2E4F8C"], crest: "#E8F6FD", shift: 1 }, { base: 276, share: 0.6, tone: ["#6DBBE4", "#223F7C"], crest: "#D3EEFB", shift: 2 },
  { base: 346, share: 1, tone: ["#3C97D0", "#19326B"], crest: "#BCE3F8", shift: 3 }, { base: 446, share: 1.5, tone: ["#2174B4", "#112553"], crest: "#8FCBEE", shift: 4 },
];

const BottleSea: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now, W, H, isLite, isOn, seen: shown } = useFx(fx);
  if (!isOn) return null;
  const t = now * PACE;
  const page = pageOf(zone, W, H);
  const { isShort, near } = page;
  const k = isShort ? 1 : 0.46;
  const lift = isShort ? 0 : -96; // on 16:9 the sea begins right under the words
  const come = 1 - softly(t, 0, 36);
  const wind = windAt(t);
  const night = nightAt(t);
  const way = travelled(t);
  const baseOf = (s: Seascape) => near + (s.base + lift) * k;
  const heightAt = (s: Seascape, x: number) => baseOf(s) - seaAt(x / k + way * s.share, t, wind, s.shift) * k * mix(0.62, 1.1, s.shift / 4);
  const line = (s: Seascape) => range(isLite ? 40 : isShort ? 73 : 141).map((i, _, all): P => { const x = (i / (all.length - 1)) * (W + 40) - 20; return [x, heightAt(s, x)]; });
  // places on the way: where they stand on the page when the bottle has come so far
  const passing = (share: number, at: number, home = 0.5) => W * home + (at * JOURNEY - way) * share * (isShort ? 1 : 1.15);
  const x0 = W * (isShort ? 0.4 : 0.44);
  const mine = SEAS[2];
  const { up, tilt } = floatAt(x0 / k + way, t, wind, mine.shift, 260);
  const { tilt: before } = floatAt(x0 / k + travelled(t - 7), t - 7, wind, mine.shift, 260);
  const by = baseOf(mine) - up * k * 0.98 - 4 * k;
  const turn = tilt * 0.62 + before * 0.25 - 5;
  const size = k * (isShort ? 1.08 : 1);
  const cork = corkAt(t);
  const mouth: P = [x0 + 150 * size, by + Math.sin((turn * Math.PI) / 180) * 150 * size];
  const pop = t - POPS;
  // the letter leaves the bottle, rises over the sea and opens
  const rise = softly(t, OPENS - 4, OPENS + 36);
  const dark = softly(night, 0.25, 0.8); // lamps are lit
  const wide = openAt(t);
  const goal: P = [W / 2, near + (isShort ? 112 : 30)];
  const letter: P = [mix(mouth[0], goal[0], rise), mix(mouth[1], goal[1], rise) + 4 * k * Math.sin(t * 0.07) * wide];
  const half = Math.max(6, (isShort ? 262 : 300) * wide) * (isShort ? 1 : 0.5);
  const tall = (isShort ? 66 : 27);
  const sun = arcAt(t, -70, NIGHT + 6);
  const moon = arcAt(t, NIGHT - 6, DAWN + 14);
  const dawn = arcAt(t, DAWN + 6, DAWN + 900);
  const sky = near + (isShort ? 210 : 46) * 1;
  const reachUp = isShort ? 120 : 14;
  const island = passing(0.6, 0.02, 0.2);
  const ship = passing(0.7, 0.34, 0.5) + t * 0.7 * k;
  const berg = passing(1.15, 0.5, 0.5);
  const light = passing(1.25, 1, 0.13);
  const quay = passing(1, 1, isShort ? 0.74 : 0.66);
  const tail = t - 126;
  const whale = tail > 0 && tail < 76 ? Math.sin((tail / 76) * Math.PI) : 0;
  const km = Math.max(0, Math.round((6000 * (1 - way / JOURNEY)) / 100) * 100);
  const fill = (s: Seascape) => blend(s.tone[0], s.tone[1], night);
  const dashes = (s: Seascape, seed: number) => range(isShort ? 9 : 16).map((i) => { const gap = (W + 240) / (isShort ? 9 : 16); const x = ((((i * gap - way * s.share * k + 60 * pick(i, `dash${seed}`)) % (W + 240)) + W + 240) % (W + 240)) - 120; const y = heightAt(s, x) + mix(26, seed === 3 ? 130 : 56, pick(i, `dashy${seed}`)) * k; const l = mix(18, 46, pick(i, `dashl${seed}`)) * k; return `M${n1(x - l)} ${n1(y)}q${n1(l * 0.5)} ${n1(-9 * k)} ${n1(l)} 0t${n1(l)} 0`; }).join("");
  const Water = ({ n }: { n: number }) => { const s = SEAS[n]; const top = line(s); const d = open(top); return <><path d={`${d}V${H + 20}H-20Z`} fill={fill(s)} stroke={INK} strokeWidth={5 * k} /><path d={d} fill="none" stroke={blend(s.crest, "#7FA6E8", night)} strokeWidth={6 * k} transform={`translate(0 ${n1(8 * k)})`} /><path d={dashes(s, n)} fill="none" stroke={blend(s.crest, "#6C92D8", night)} strokeWidth={4.4 * k} opacity="0.8" /></>; };
  const ray = (cx: number, cy: number, r: number) => range(12).map((i) => { const a = (i / 12) * Math.PI * 2 + t * 0.006; const q = i % 2 ? 1.5 : 1.36; return `M${n1(cx + Math.cos(a) * r * 1.2)} ${n1(cy + Math.sin(a) * r * 1.2)}L${n1(cx + Math.cos(a) * r * q)} ${n1(cy + Math.sin(a) * r * q)}`; }).join("");
  return (
    <Full opacity={shown}>
      <defs><clipPath id={`${id}sky`}><path d={`M-10 ${n1(near - 6)}H${W + 10}V${H}H-10Z`} /></clipPath></defs>
      <g transform={`translate(0 ${n1(come * (H - near + 40))})`}>
        <g clipPath={`url(#${id}sky)`}>
          {[sun, dawn].map((s, i) => { if (!s) return null; const [cx, cy, r] = [W * s.x, sky + 50 * k - s.up * reachUp, 46 * (isShort ? 1 : 0.5)]; return <g key={i}><path d={ray(cx, cy, r)} stroke="#F09A1A" strokeWidth={7 * k} /><circle cx={n1(cx)} cy={n1(cy)} r={r} fill="#FFC53D" stroke={INK} strokeWidth={5 * k} /><path d={`M${n1(cx - r * 0.6)} ${n1(cy - r * 0.1)}A${n1(r * 0.62)} ${n1(r * 0.62)} 0 0 1 ${n1(cx)} ${n1(cy - r * 0.62)}`} stroke="#FFF1BE" strokeWidth={6 * k} fill="none" /></g>; })}
          {moon && <g transform={`translate(${n1(W * moon.x)} ${n1(sky + 50 * k - moon.up * reachUp)}) scale(${isShort ? 1 : 0.5}) rotate(-18)`}><path d="M12 -44A46 46 0 1 0 40 26A38 38 0 1 1 12 -44Z" fill="#FFE59A" stroke={INK} strokeWidth="5" /><path d="M-26 -22A36 36 0 0 0 -22 28" stroke="#FFFFFF" strokeWidth="5" fill="none" /></g>}
          {night > 0.05 && <path d={range(isShort ? 13 : 22).map((i) => { const x = ((i + 0.5 * pick(i, "starx")) / (isShort ? 13 : 22)) * W; const y = near + (isShort ? mix(18, 150, pick(i, "stary")) : mix(4, 24, pick(i, "stary"))); const r = mix(6, 13, pick(i, "starr")) * night * (0.85 + 0.15 * Math.sin(t * 0.08 + i * 2)) * (isShort ? 1 : 0.6); return `M${n1(x)} ${n1(y - r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x - r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y - r)}Z`; }).join("")} fill="#4A6BC4" stroke="#2A3F8C" strokeWidth={2 * k} />}
        </g>
        {/* a container ship on the horizon */}
        {ship > -240 * k && ship < W + 240 * k && <g transform={`translate(${n1(ship)} ${n1(heightAt(SEAS[0], ship) + 14 * k)}) scale(${0.78 * k})`} stroke={INK} strokeWidth="6"><path d="M-108 -58h32v24h-32ZM-74 -58h32v24h-32ZM-40 -58h32v24h-32ZM-6 -58h32v24h-32ZM-74 -84h32v24h-32ZM-6 -84h32v24h-32Z" fill="#F0803C" /><path d="M-108 -34h32v20h-32ZM-40 -84h32v24h-32ZM-40 -34h32v20h-32Z" fill="#2FA36B" /><path d="M52 -96H92V-14H52Z" fill="#FFFFFF" /><path d="M58 -86H86V-72H58Z" fill={blend("#8CC3EA", "#FFE59A", dark)} strokeWidth="4" /><path d="M-134 -18H112L98 26H-112Z" fill="#C4263B" /></g>}
        <Water n={0} />
        {/* where it began: a palm island */}
        {island > -260 * k && <g transform={`translate(${n1(island)} ${n1(baseOf(SEAS[1]) + 6 * k)}) scale(${k})`} stroke={INK} strokeWidth="5"><path d="M4 -20Q-14 -90 26 -150" fill="none" strokeWidth="19" /><path d="M4 -20Q-14 -90 26 -150" fill="none" stroke="#B0783E" strokeWidth="10" /><path d={range(6).map((i) => { const a = [-3.0, -2.5, -1.9, -1.1, -0.5, 0.0][i] + 0.06 * Math.sin(t * 0.12 + i); const [ex, ey] = [26 + Math.cos(a) * 88, -150 + Math.sin(a) * 46 + 26]; return `M26 -150Q${n1(26 + Math.cos(a) * 50)} ${n1(-176 + Math.sin(a) * 40)} ${n1(ex)} ${n1(ey)}Q${n1(26 + Math.cos(a) * 40)} ${n1(-150 + Math.sin(a) * 26)} 26 -150Z`; }).join("")} fill="#3FA35C" /><path d={ellipse(18, -140, 8) + ellipse(34, -138, 8)} fill="#8F5A26" /><path d="M-120 20Q-90 -34 0 -32T124 20Z" fill="#F3D591" /></g>}
        {berg > -240 * k && berg < W + 240 * k && <g transform={`translate(${n1(berg)} ${n1(heightAt(SEAS[1], berg) + 22 * k)}) scale(${k})`} stroke={INK} strokeWidth="5"><path d="M-108 0L-84 -66L-46 -84L-18 -142L18 -118L44 -132L78 -58L112 0Z" fill="#F4FBFF" /><path d="M-18 -142L18 -118L44 -132L78 -58L112 0H20L34 -52L6 -88Z" fill="#B5DAF0" /><path d="M-70 -56L-44 -68M-52 -30L-14 -44" stroke="#B5DAF0" fill="none" /></g>}
        {light < W + 200 * k && <g transform={`translate(${n1(light)} ${n1(baseOf(SEAS[1]) + 18 * k)}) scale(${0.86 * k})`} stroke={INK} strokeWidth="6"><path d="M-110 10Q-60 -34 0 -30T130 10Z" fill="#8C95A8" /><path d="M-34 -26L-22 -160H22L34 -26Z" fill="#FFFFFF" /><path d="M-31 -58L-28 -92H28L31 -58ZM-25 -126L-22 -156H22L25 -126Z" fill="#DD1F26" stroke="none" /><path d="M-30 -160H30V-170H-30Z" fill="#48536B" /><path d="M-16 -170V-196H16V-170Z" fill="#FFE59A" /><path d="M-22 -196L0 -216L22 -196Z" fill="#DD1F26" /></g>}
        <Water n={1} />
        {/* a whale shows its tail in the moonlight */}
        {whale > 0 && <g transform={`translate(${n1(W * 0.78 - tail * 2 * k)} ${n1(heightAt(SEAS[1], W * 0.78) + (150 - 150 * whale) * k)}) scale(${k}) rotate(${n1(-14 + tail * 0.42)})`} stroke={INK} strokeWidth="5"><path d="M-20 70C-16 10 -10 -20 -4 -44C-30 -84 -78 -86 -96 -72C-74 -54 -44 -34 -4 -36C36 -34 66 -58 86 -78C66 -90 22 -84 0 -46C4 -20 14 10 24 70Z" fill="#41598F" /><path d="M-84 -72C-62 -66 -34 -52 -10 -40M74 -78C54 -70 26 -56 6 -40" stroke="#9DB3E0" strokeWidth="4" fill="none" /></g>}
        {/* the quay at the end of the way */}
        {quay < W + 40 && <g transform={`translate(${n1(quay)} ${n1(baseOf(mine) - 60 * k)}) scale(${k})`} stroke={INK} strokeWidth="5.5"><path d="M34 0V210H62V0ZM170 0V210H198V0ZM300 0V210H328V0Z" fill="#8F5A26" /><path d={`M0 -14H${n1((W - quay) / k + 40)}V20H0Z`} fill="#D9A15E" /><path d={range(9).map((i) => `M${60 + i * 62} -14v34`).join("")} strokeWidth="3.4" /><path d="M8 -8H600" stroke="#F4CE95" strokeWidth="4" /><path d="M112 -14V-104H126V-14Z" fill="#A66C30" /><path d="M30 -166H222L244 -136L222 -106H30Z" fill="#FFC53D" /><text x="128" y="-119" fontSize="50" fill={INK} {...LETTERS}>HAMBURG</text><path d="M12 -14V-22H50V-14ZM20 -22V-44H42V-22Z" fill="#48536B" /><path d="M14 -44Q14 -54 31 -54T48 -44Z" fill="#69768F" /></g>}
        {/* the bottle: under water its colours are those of the sea */}
        <g transform={`translate(${n1(x0)} ${n1(by)}) scale(${size.toFixed(3)}) rotate(${n1(turn)})`}><Bottle letter={1 - softly(t, OPENS - 8, OPENS + 10)} hasCork={pop < 0} roll={before * 0.5} /></g>
        <Water n={2} />
        <g opacity="0.42" clipPath={`url(#${id}under)`}><g transform={`translate(${n1(x0)} ${n1(by)}) scale(${size.toFixed(3)}) rotate(${n1(turn)})`}><path d={BOTTLE_BODY} fill="#BFEBD6" stroke={INK} strokeWidth="6" /></g></g>
        <clipPath id={`${id}under`}><path d={`${open(line(mine).map(([x, y]): P => [x, y + 8 * k]))}V${H}H-20Z`} /></clipPath>
        <path d={[-150, -96, -30, 40, 104, 152].map((d, i) => { const x = x0 + d * size; return ellipse(x, heightAt(mine, x) + 3 * k, (17 + 6 * Math.sin(t * 0.16 + i * 1.9)) * k, 6.5 * k); }).join("")} fill="#FFFFFF" stroke={INK} strokeWidth={2.4 * k} />
        <Water n={3} />
        {/* a buoy board swims along and counts the way that is left */}
        {(() => { const bx = W * (isShort ? 0.77 : 0.2); const f = floatAt(bx / k + way * 1.5, t, wind, 4, 90); return <g transform={`translate(${n1(bx)} ${n1(heightAt(SEAS[3], bx) + 26 * k)}) rotate(${n1(f.tilt * 0.6)}) scale(${(isShort ? 0.92 : 0.7).toFixed(2)})`} stroke={INK} strokeWidth="5"><path d="M-52 -8Q-50 34 0 36T52 -8Z" fill="#DD1F26" /><path d="M-52 -8Q0 8 52 -8Q0 -24 -52 -8Z" fill="#FF7A6B" /><path d="M-5 -10V-46H5V-10Z" fill="#48536B" /><path d="M-74 -100H74V-42H-74Z" fill={INK} /><path d="M-66 -92H66V-50H-66Z" fill="#101B33" stroke="#2C3D63" strokeWidth="3" /><text y="-57" fontSize="40" fill="#FFB52E" {...LETTERS}>{km} KM</text><circle cy="-108" r="8" fill={blend("#C9D3E6", "#FFE59A", dark)} strokeWidth="4" /><path d="M-66 8q11 -12 22 0t22 0t22 0t22 0t22 0t22 0q-10 18 -66 16T-66 8Z" fill="#FFFFFF" strokeWidth="3" /></g>; })()}
        {/* the cork and the foam of joy */}
        {pop >= 0 && <><g transform={`translate(${n1(mouth[0] + 11 * size + cork.x * k)} ${n1(mouth[1] + cork.y * k)}) rotate(${n1(cork.turn + turn * (1 - softly(pop, 0, 24)))}) scale(${size.toFixed(3)})`}><path d="M-15 -17H15Q19 0 15 17H-15Z" fill="#D9A15E" stroke={INK} strokeWidth="5" /><path d="M-7 -8h6M3 4h6M-5 9h4" stroke="#8F5A26" strokeWidth="3.4" /></g>{pop < 64 && <path d={range(9).map((i) => { const a = mix(-1.3, 0.25, i / 8); const r = (26 + 110 * mix(0.5, 1, pick(i, "joy")) * (1 - Math.exp(-pop / 26))) * k; return ellipse(mouth[0] + Math.cos(a) * r, mouth[1] + Math.sin(a) * r + 0.016 * pop * pop * k, 7 * k * inOut(pop, 64, 10, 44)); }).join("")} fill="#FFFFFF" stroke={INK} strokeWidth={2.6 * k} />}</>}
      </g>
      {/* the letter opens over the sea */}
      {t > OPENS - 4 && (
        <g opacity={n1(softly(t, OPENS - 4, OPENS + 8))} transform={`translate(${n1(letter[0])} ${n1(letter[1])}) rotate(${n1((1 - rise) * 160 + 1.2 * Math.sin(t * 0.06))})`} stroke={INK} strokeWidth={n1(5 * (isShort ? 1 : 0.6))}>
          <path d={`M${n1(-half)} ${-tall}Q0 ${n1(-tall - 7)} ${n1(half)} ${-tall}V${tall}Q0 ${n1(tall + 7)} ${n1(-half)} ${tall}Z`} fill="#FFF9E8" />
          {wide > 0.55 && <g transform={`scale(${(tall / 66).toFixed(2)})`} opacity={n1(ramp(wide, 0.55, 0.9))}><path d="M-232 -48H232M-232 48H232" stroke="#E4D3A8" strokeWidth="4" /><text x="-46" y="29" fontSize="82" fill="#14509E" {...LETTERS}>WILLKOMMEN</text><circle cx="196" cy="0" r="32" fill="#22A05A" strokeWidth="5" /><path d="M181 1l11 12l20 -25" stroke="#FFFFFF" strokeWidth="9" fill="none" /></g>}
          {[-1, 1].map((s) => <g key={s}><path d={`M${n1(s * half - tall * 0.22)} ${n1(-tall * 1.14)}h${n1(tall * 0.44)}v${n1(tall * 2.28)}h${n1(-tall * 0.44)}Z`} fill="#F3E6C4" /><path d={`M${n1(s * half + tall * 0.1)} ${n1(-tall * 1.04)}v${n1(tall * 2.08)}`} stroke="#CDB67E" strokeWidth={n1(tall * 0.12)} /><path d={ellipse(s * half, -tall * 1.14, tall * 0.22, tall * 0.09) + ellipse(s * half, tall * 1.14, tall * 0.22, tall * 0.09)} fill="#E4D3A8" /></g>)}
        </g>
      )}
    </Full>
  );
};

/** Round the object: a ring of sea, half behind and half before it, on which the bottle makes its way round. */
const BottleOrbit: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t: now, isOn, seen: shown } = useFx({ duration, ...fx });
  if (!isOn) return null;
  const t = now * PACE;
  const come = softly(t, 0, 36);
  const [rx, ry, cy] = [146, 33, 122];
  const at = (a: number, r: number, up = 0): P => [100 + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r - up];
  const swell = (a: number) => 2 * Math.sin(a * 8 + t * 0.12) + 1 * Math.sin(a * 13 - t * 0.09);
  // it starts behind on the left; when the big one arrives, this one is in front and stays there, rocking
  const a = mix(-2.7, 1.9 + Math.PI * 2, softly(t, 4, OPENS + 10) * 0.6 + EASE.inOut(ramp(t, 4, OPENS - 8)) * 0.4);
  const half = (isBack: boolean) => {
    const angles = range(49).map((i) => (isBack ? Math.PI : 0) + (i / 48) * Math.PI * come);
    const outer = angles.map((b) => at(b, 1.08, -2 + swell(b)));
    const inner = angles.map((b) => at(b, 0.86, 2 + swell(b)));
    const mid = angles.map((b) => at(b, 0.97, swell(b)));
    return (
      <g fill="none">
        <path d={poly([...outer, ...[...inner].reverse()])} fill={isBack ? "#6DBBE4" : "#3C97D0"} />
        {!isBack && <path d={poly([...outer, ...[...outer].reverse().map(([x, y], i): P => [x, y + 7 * Math.sin((i / 48) * Math.PI) ** 0.5])])} fill="#2174B4" />}
        <path d={open(outer) + open(inner) + (isBack ? "" : open(outer.map(([x, y], i): P => [x, y + 7 * Math.sin((i / 48) * Math.PI) ** 0.5])))} stroke={INK} strokeWidth="2.4" />
        <path d={open(inner.map(([x, y]): P => [x, y + 2.4]))} stroke="#E8F6FD" strokeWidth="2.4" /><path d={open(mid)} stroke="#FFFFFF" strokeWidth="2" strokeDasharray="7 6 3 6" strokeDashoffset={n1(-t * 0.5)} />
      </g>
    );
  };
  const isBack = Math.sin(a) < 0;
  const p = at(a, 0.97, 5 + swell(a));
  const depth = 0.84 + 0.2 * Math.sin(a);
  const heading = Math.cos(a) * -1; // to the left when it is in front
  const wake = open(range(12).map((i) => at(a - 0.06 - i * 0.045, 0.97, swell(a - i * 0.045))));
  const small = (
    <g>
      <path d={wake} stroke="#FFFFFF" strokeWidth="3.6" fill="none" />
      <g transform={`translate(${n1(p[0])} ${n1(p[1])}) scale(${(0.27 * depth * Math.tanh(-4 * Math.sin(a))).toFixed(3)} ${(0.27 * depth).toFixed(3)}) rotate(${n1(-8 + 7 * Math.sin(t * 0.14) + heading * 4)})`}><Bottle letter={1} hasCork roll={4 * Math.sin(t * 0.14)} /></g>
      <path d={range(5).map((i) => ellipse(p[0] - 30 * depth + i * 15 * depth, p[1] + 9 * depth + 1.4 * Math.sin(t * 0.2 + i), 5.6, 2.2)).join("")} fill="#FFFFFF" stroke={INK} strokeWidth="0.9" />
    </g>
  );
  return (
    <>
      <OnObject size={size} opacity={shown} isBehind>{half(true)}{isBack && small}</OnObject>
      <OnObject size={size} opacity={shown}>{half(false)}{!isBack && small}</OnObject>
    </>
  );
};

/** Effects of pack 25: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack25 = { scene: { tideFoam: TideBeach, whirlpool: Whirlpool, jellyfish: JellyDeep, coralGrow: CoralLagoon, messageBottle: BottleSea }, object: { tideFoam: [TideBank, 6], jellyfish: [JellyLamp, 6], coralGrow: [CoralRock, 6], messageBottle: [BottleOrbit, 6] } } satisfies Pack;
