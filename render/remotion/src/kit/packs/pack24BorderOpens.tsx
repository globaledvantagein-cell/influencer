import React, { useId, useMemo } from "react";
import { useKitConfig } from "../clock";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { armAt, banksOf, bendAt, LAMP, lensOf, mistAt, partAt, ridgeOf, type Road, roadOf, seenBy, type Thing, thingsOf } from "./pack24Border";
import { boxOf, f1, f2, f4, ovalOf, type P2, type Page, pageOf, shapeOf, wireOf } from "./pack24Page";
import { blend, soft } from "./softMotion";

/** A barrier in the morning mist: green light, the arms rise, the mist opens and the view glides through. Laws: pack24Border.ts. */
type See = ReturnType<typeof seenBy>;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
const MIST = "#F7F3FB";

/* ------------------------------------------------ along the road; (0, 0) = foot, 100 units = 1 m */
const TREE = { body: "#5DB06A", lit: "#9AD67F", dark: "#2F8355" };
const Tree: React.FC<{ i: number }> = ({ i }) => (
  <>
    <ellipse cx="50" cy="2" rx="130" ry="14" fill={INK} fillOpacity="0.16" />
    <path d="M-15 0Q-8 -60 -13 -130L-50 -190L-38 -198L-4 -150L6 -210L18 -208L12 -146L46 -186L56 -176L17 -112Q12 -50 18 0Z" fill="#8A5A3A" stroke={INK} strokeWidth="9" />
    <path d="M-100 -168Q-138 -196 -112 -238Q-122 -288 -70 -296Q-46 -346 10 -330Q60 -352 88 -304Q136 -292 124 -240Q142 -194 98 -172Q66 -144 28 -162Q-8 -142 -40 -160Q-72 -146 -100 -168Z" fill={TREE.body} stroke={INK} strokeWidth="10" />
    <path d="M-96 -176Q-40 -168 6 -178Q70 -170 112 -208Q124 -186 96 -178Q66 -152 28 -169Q-8 -150 -40 -167Q-72 -154 -96 -176Z" fill={TREE.dark} />
    <path d="M-96 -240Q-100 -278 -62 -284Q-42 -322 0 -318Q-30 -300 -38 -274Q-74 -272 -96 -240Z" fill={TREE.lit} />
    <path d={range(9).map((n) => ovalOf(-86 + 176 * pick(n + i * 11, "bo-ax"), -300 + 118 * pick(n + i * 11, "bo-ay"), 9)).join("")} fill={i % 3 ? "#FFFFFF" : "#DD1F26"} stroke={INK} strokeWidth="3.4" />
  </>
);
/** German delineator post; the back is not seen, `isRight` has one high reflector, the left ones two round. */
const Delineator: React.FC<{ isRight: boolean }> = ({ isRight }) => (
  <>
    <path d="M-7 0V-96L7 -104V0Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" /><path d="M3 0V-101L7 -104V0Z" fill="#C5CCDA" />
    <path d={isRight ? "M-7 -58L7 -66V-90L-7 -82Z" : "M-7 -66L7 -58V-82L-7 -90Z"} fill="#141414" />
    <path d={isRight ? boxOf(-2.6, -83, 5.2, 17) : ovalOf(0, -78.5, 3) + ovalOf(0, -69, 3)} fill="#FFE08A" />
  </>
);
const Small: React.FC<{ thing: Thing; sway: number }> = ({ thing: { kind, i }, sway }) => {
  if (kind === "stone") return <><path d="M-24 0Q-26 -18 -6 -22Q18 -22 24 -2V0Z" fill="#B9B4C6" stroke={INK} strokeWidth="5" /><path d="M-14 -13Q-6 -18 6 -17" stroke="#FFFFFF" strokeWidth="4" fill="none" /></>;
  const blade = (x: number, h: number, b: number) => `M${x - 3} 0Q${f1(x + b * 0.3 + sway * 0.3)} ${-h * 0.6} ${f1(x + b + sway)} ${-h}Q${f1(x + b * 0.4 + 3 + sway * 0.4)} ${-h * 0.5} ${x + 4} 0Z`;
  const grass = blade(-11, 26, -9) + blade(-4, 38, -3) + blade(4, 34, 5) + blade(11, 24, 10);
  if (kind === "tuft") return <path d={grass} fill="#4FA35F" stroke={INK} strokeWidth="3.6" />;
  const tone = ["#FFC53D", "#FFFFFF", "#DD1F26", "#6FA3F7"][i % 4];
  return <><path d={grass} fill="#4FA35F" stroke={INK} strokeWidth="3.4" /><path d={`M-8 0Q-9 -28 ${f1(-14 + sway)} -46M7 0Q8 -24 ${f1(13 + sway)} -38`} stroke={INK} strokeWidth="3.4" fill="none" /><path d={ovalOf(-14 + sway, -48, 8) + ovalOf(13 + sway, -40, 7)} fill={tone} stroke={INK} strokeWidth="3.6" /></>;
};

/* ------------------------------------------------ the barrier */
const Barrier: React.FC<{ see: See; road: Road; t: number; side: number }> = ({ see, road, t, side }) => {
  const { arm, pivot, post, barrier: z } = road;
  const a = armAt(t);
  const go = soft(t, LAMP, LAMP + 14);
  const p = (X: number, Y: number, dz = 0): P2 => { const [x, y] = see(side * X, Y, z + dz); return [x, y]; };
  const m = see(0, 0, z)[2];
  const high = 0.98;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const on = (along: number, off: number): P2 => p(pivot - along * c + off * s, high + along * s + off * c); // off = across the arm
  const wide = (along: number) => mix(0.085, 0.05, along / arm);
  const fields = 7;
  const field = (i: number) => { const [u, v] = [(i / fields) * arm, ((i + 1) / fields) * arm]; return shapeOf([on(u, wide(u)), on(v, wide(v)), on(v, -wide(v)), on(u, -wide(u))]); };
  const rods = range(9).map((i) => { const u = arm * (0.1 + 0.105 * i); const q: P2 = [pivot - u * c, high + u * s]; return [q, [q[0], q[1] - 0.5]] as const; });
  const lamp = (tone: string, isOn: number) => blend("#3A4150", tone, isOn);
  const [w, d] = [0.32, 0.5];
  const front = [p(pivot - 0.12, 0), p(pivot - 0.12 + 2 * w, 0), p(pivot - 0.12 + 2 * w, 1.12), p(pivot - 0.12, 1.12)];
  const [bx, by] = p(post, 0);
  const u = m / 100;
  const tall = Math.min(1, road.half / 2.7); // on 16:9 there is less room under the words
  const line = Math.max(2.4, m * 0.045);
  return (
    <g>
      {/* traffic light on its pole */}
      <g transform={`translate(${f1(bx)} ${f1(by)}) scale(${f4(u * tall)})`}>
        <path d="M-6 0V-250H6V0Z" fill="#9AA3B2" stroke={INK} strokeWidth="6" /><path d="M2 0V-250" stroke="#66708A" strokeWidth="4" /><path d="M-18 2H18V-10H-18Z" fill="#66708A" stroke={INK} strokeWidth="5" />
        <rect x="-23" y="-318" width="46" height="92" rx="12" fill="#1C2436" stroke={INK} strokeWidth="6" /><path d="M-19 -306V-240" stroke="#3E4B69" strokeWidth="5" />
        <circle cy="-294" r={f1(24 + 12 * (1 - go))} fill="#FF4A3D" fillOpacity={f2(0.35 * (1 - go))} /><circle cy="-250" r={f1(24 + 16 * go)} fill="#3BE07F" fillOpacity={f2(0.42 * go)} />
        <circle cy="-294" r="15" fill={lamp("#FF3B30", 1 - go)} stroke={INK} strokeWidth="4" /><circle cy="-250" r="15" fill={lamp("#2EE07A", go)} stroke={INK} strokeWidth="4" />
        <path d="M-17 -300Q0 -318 17 -300M-17 -256Q0 -274 17 -256" stroke={INK} strokeWidth="7" fill="none" />
      </g>
      <path d={shapeOf([p(pivot - 0.3, 0, -0.4), p(pivot + 0.8, 0, -0.4), p(pivot + 0.9, 0, 0.8), p(pivot - 0.3, 0, 0.8)])} fill="#C9C4D8" stroke={INK} strokeWidth={f1(line * 0.7)} />
      {/* hanging grille: rods stay upright */}
      <path d={rods.map(([q, r]) => wireOf([p(...q), p(...r)])).join("") + wireOf([p(...rods[0][1]), p(...rods[8][1])])} stroke={INK} strokeWidth={f1(line * 0.95)} fill="none" /><path d={rods.map(([q, r]) => wireOf([p(...q), p(...r)])).join("") + wireOf([p(...rods[0][1]), p(...rods[8][1])])} stroke="#E7EAF2" strokeWidth={f1(line * 0.42)} fill="none" />
      {/* the arm with its weight behind the pivot */}
      <path d={shapeOf([on(0, 0.1), on(-0.62, 0.13), on(-0.62, -0.13), on(0, -0.1)])} fill="#4A5570" stroke={INK} strokeWidth={f1(line)} />
      <path d={shapeOf([on(0, wide(0)), on(arm, wide(arm)), on(arm, -wide(arm)), on(0, -wide(0))])} fill="#FFFFFF" stroke={INK} strokeWidth={f1(line * 1.7)} />
      {range(fields).map((i) => <path key={i} d={field(i)} fill={i % 2 ? "#FFFFFF" : "#DD1F26"} />)}
      <path d={wireOf([on(0.05, wide(0) * 0.45), on(arm * 0.98, wide(arm) * 0.45)])} stroke="#FFFFFF" strokeWidth={f1(line * 0.4)} opacity="0.55" />
      {[0.3, 0.64, 0.97].map((q) => { const [x, y] = on(arm * q, wide(arm * q) + 0.05); return <g key={q}><circle cx={f1(x)} cy={f1(y)} r={f1(m * 0.13)} fill={blend("#FF4A3D", "#3BE07F", go)} fillOpacity="0.35" /><circle cx={f1(x)} cy={f1(y)} r={f1(m * 0.055)} fill={blend("#FF3B30", "#2EE07A", go)} stroke={INK} strokeWidth={f1(line * 0.6)} /></g>; })}
      {/* housing with motor: front and inner side */}
      <path d={shapeOf([p(pivot - 0.12, 0), p(pivot - 0.12, 1.12), p(pivot - 0.12, 1.12, d), p(pivot - 0.12, 0, d)])} fill="#B07C0E" stroke={INK} strokeWidth={f1(line)} />
      <path d={shapeOf([p(pivot - 0.16, 1.12), p(pivot + 0.56, 1.12), p(pivot + 0.5, 1.22, d), p(pivot - 0.12, 1.22, d)])} fill="#FFE08A" stroke={INK} strokeWidth={f1(line)} />
      <path d={shapeOf(front)} fill="#FFC53D" stroke={INK} strokeWidth={f1(line)} />
      <path d={shapeOf([p(pivot + 0.34, 0.02), p(pivot + 0.5, 0.02), p(pivot + 0.5, 1.1), p(pivot + 0.34, 1.1)])} fill="#E0A211" />
      <path d={[0.24, 0.32, 0.4].map((y) => wireOf([p(pivot, y), p(pivot + 0.3, y)])).join("")} stroke={INK} strokeWidth={f1(line * 0.6)} />
      <circle cx={f1(p(pivot, high)[0])} cy={f1(p(pivot, high)[1])} r={f1(m * 0.115)} fill="#B9C4D6" stroke={INK} strokeWidth={f1(line)} /><circle cx={f1(p(pivot, high)[0])} cy={f1(p(pivot, high)[1])} r={f1(m * 0.035)} fill={INK} />
    </g>
  );
};
/** A small booth beside the barrier, its lamp is on. (0, 0) = foot, 100 units = 1 m. */
const Booth: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ellipse cx="0" cy="4" rx="120" ry="14" fill={INK} fillOpacity="0.2" />
    <path d="M-84 0V-210H84V0Z" fill="#1F6FEB" stroke={INK} strokeWidth="7" /><path d="M52 -3V-207H81V-3Z" fill="#1554C0" /><path d="M-68 -90V-186H40V-90Z" fill="#FFE9A8" stroke={INK} strokeWidth="6" />
    <path d="M-14 -90V-186M-68 -140H40" stroke={INK} strokeWidth="5" /><path d="M-60 -100L-30 -176M-46 -100L-26 -150" stroke="#FFFFFF" strokeWidth="6" />
    <path d="M-100 -206L-88 -236H88L104 -206Z" fill="#FFC53D" stroke={INK} strokeWidth="7" /><path d="M-74 -78H46V-68H-74Z" fill="#DDE3EE" stroke={INK} strokeWidth="5" />
    <path d="M-62 -68V-50H-38V-68M-20 -68V-54H0V-68" fill="#DD1F26" stroke={INK} strokeWidth="4" /><circle cx="-50" cy="-74" r="12" fill="#FF8FA8" stroke={INK} strokeWidth="4" /><circle cx="-10" cy="-74" r="10" fill="#FFC53D" stroke={INK} strokeWidth="4" />
    <path d={`M62 -236V-268q0 -8 ${f1(8 + 2 * Math.sin(t / 30))} -14`} stroke={INK} strokeWidth="6" fill="none" />
  </>
);
/** Place-name sign, yellow with a black edge, on two posts. */
const TownSign: React.FC = () => (
  <>
    <path d="M-78 0V-160H-66V0ZM66 0V-160H78V0Z" fill="#9AA3B2" stroke={INK} strokeWidth="5" />
    <rect x="-116" y="-226" width="232" height="92" rx="10" fill="#FFD23D" stroke={INK} strokeWidth="7" /><rect x="-105" y="-215" width="210" height="70" rx="5" fill="none" stroke={INK} strokeWidth="4" />
    <text {...LETTERS} y="-164" fontSize="46" fill={INK} textLength="186" lengthAdjust="spacingAndGlyphs">WILLKOMMEN</text>
  </>
);

/* ------------------------------------------------ the painted view: town, hills, sun */
const TOWN_ROOFS = ["#D8452F", "#B3392B", "#E0703A", "#C94A3A"] as const;
/** (0, 0) = ground in the middle of the town, about 330 wide. */
const PaintedTown: React.FC<{ t: number }> = ({ t }) => {
  const houses = useMemo(() => range(17).map((i) => { const row = i < 9 ? 0 : 1; const n = row ? i - 9 : i; return { x: row ? -118 + n * 33 : -150 + n * 36 + 8 * pick(i, "bo-hx"), y: row ? 0 : -15, w: 25 + 11 * pick(i, "bo-hw"), h: 15 + 9 * pick(i, "bo-hh"), i }; }), []);
  return (
    <>
      <path d={range(24).map((i) => ovalOf(-176 + i * 15.5, -8 - 8 * pick(i, "bo-b"), 13, 11)).join("")} fill="#3F8F63" stroke={INK} strokeWidth="2" /><path d={range(24).map((i) => ovalOf(-178 + i * 15.5, -11 - 8 * pick(i, "bo-b"), 8, 6)).join("")} fill="#69B878" />
      {/* minster with two towers, round tower with a gate */}
      <path d="M-46 -8V-66H-28V-8ZM-20 -8V-66H-2V-8Z" fill="#F3E4C8" stroke={INK} strokeWidth="2.6" /><path d="M-48 -65L-37 -112L-26 -65ZM-22 -65L-11 -112L0 -65Z" fill="#2E8F7A" stroke={INK} strokeWidth="2.6" /><path d="M-30 -8V-52H42V-8Z" fill="#FFF1D6" stroke={INK} strokeWidth="2.6" /><path d="M-4 -51L6 -72H36L45 -51Z" fill="#B3392B" stroke={INK} strokeWidth="2.6" />
      <path d="M8 -42V-28M18 -42V-28M28 -42V-28M-37 -56V-46M-11 -56V-46" stroke="#3B4768" strokeWidth="3.6" />
      <path d="M88 -8V-54H112V-8Z" fill="#E9CFA4" stroke={INK} strokeWidth="2.6" /><path d="M84 -53L100 -84L116 -53Z" fill="#7A4E8A" stroke={INK} strokeWidth="2.6" /><path d="M95 -44H105V-34H95Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
      {houses.map(({ x, y, w, h, i }) => (
        <g key={i} transform={`translate(${f1(x)} ${y})`}>
          <path d={`M0 0V${f1(-h)}H${f1(w)}V0Z`} fill={["#FFFFFF", "#FFE9C2", "#F9D7C0", "#E4ECFB"][i % 4]} stroke={INK} strokeWidth="2.3" /><path d={`M-3 ${f1(-h + 1)}L${f1(w / 2)} ${f1(-h - 15)}L${f1(w + 3)} ${f1(-h + 1)}Z`} fill={TOWN_ROOFS[i % 4]} stroke={INK} strokeWidth="2.3" />
          <path d={`${boxOf(w * 0.2, -h * 0.68, 4.4, 5)}${boxOf(w * 0.62, -h * 0.68, 4.4, 5)}`} fill={i % 3 ? "#FFD45C" : "#3B4768"} />
          {i % 3 === 0 && <path d={`M${f1(w * 0.5)} 0V${f1(-h)}M0 ${f1(-h * 0.45)}H${f1(w)}M0 0L${f1(w * 0.5)} ${f1(-h * 0.45)}L${f1(w)} 0`} stroke="#7A4E2A" strokeWidth="1.8" fill="none" />}
        </g>
      ))}
      <path d={[[-88, -34], [64, -40]].map(([x, y], n) => `M${x} ${y}q${f1(5 + 3 * Math.sin(t / 31 + n))} -12 -2 -22t${f1(4 + 4 * Math.sin(t / 37 + n))} -24`).join("")} stroke="#FFFFFF" strokeWidth="6" fill="none" strokeOpacity="0.55" />
    </>
  );
};
const Turbine: React.FC<{ x: number; y: number; k: number; a: number }> = ({ x, y, k, a }) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f4(k)})`}><path d="M-3 0L-1.6 -84H1.6L3 0Z" fill="#FFFFFF" stroke="#5E6A9A" strokeWidth="2" /><g transform={`translate(0 -85) rotate(${f1(a)})`}><path d={range(3).map((i) => { const b = (i * 2 * Math.PI) / 3; const q = (r: number, o: number): P2 => [r * Math.sin(b) + o * Math.cos(b), -r * Math.cos(b) + o * Math.sin(b)]; return shapeOf([q(0, -2), q(12, -4), q(44, -0.6), q(44, 0.6), q(0, 2)]); }).join("")} fill="#FFFFFF" stroke="#5E6A9A" strokeWidth="1.8" /><circle r="3.6" fill="#FFFFFF" stroke="#5E6A9A" strokeWidth="1.8" /></g></g>
);

/** Beams from one point; the ones that would meet the words are short. `reach(angle)` = how far one may go. */
const Beams: React.FC<{ id: string; at: P2; t: number; count: number; from: number; to: number; isLong: (a: number) => boolean; far: number; near: number; see: number; name: string }> = ({ id, at, t, count, from, to, isLong, far, near, see, name }) => {
  if (see <= 0) return null;
  const beams = range(count).map((i) => {
    const a = mix(from, to, (i + 0.5) / count);
    const wide = ((to - from) / count) * (0.2 + 0.3 * pick(i, `${name}w`));
    const r = isLong(a) ? far : near;
    const lean = a + 0.02 * Math.sin(t / 70 + i * 2.1);
    return { isFar: r === far, light: 0.45 + 0.35 * Math.sin(t / 44 + i * 1.9), d: shapeOf([[at[0], at[1]], [at[0] + r * Math.cos(lean - wide), at[1] + r * Math.sin(lean - wide)], [at[0] + r * Math.cos(lean + wide), at[1] + r * Math.sin(lean + wide)]]) };
  });
  return (
    <g opacity={f2(see)}>
      <defs>{([["n", near], ["f", far]] as const).map(([n, r]) => <radialGradient key={n} id={`${id}${n}`} gradientUnits="userSpaceOnUse" cx={f1(at[0])} cy={f1(at[1])} r={f1(r)}><stop offset="0" stopColor="#FFD766" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFE39A" stopOpacity="0.55" /><stop offset="0.95" stopColor="#FFF0C4" stopOpacity="0" /></radialGradient>)}</defs>
      {beams.map(({ d, isFar, light }, i) => <path key={i} d={d} fill={`url(#${id}${isFar ? "f" : "n"})`} fillOpacity={f2(light)} />)}
    </g>
  );
};
/** One bank of mist: three tones of the same heap. */
const Mist: React.FC<{ puffs: readonly { x: number; y: number; r: number }[]; dx: number; see: number; t: number; tone: string }> = ({ puffs, dx, see, t, tone }) => {
  if (see <= 0.004) return null;
  const heap = (k: number, off: number) => puffs.map(({ x, y, r }, i) => ovalOf(x + dx + 7 * Math.sin(t / 60 + i * 1.3), y + off * r + 3 * Math.sin(t / 47 + i), r * k * 1.35, r * k * 0.62)).join("");
  // each heap has its own transparency: one for the whole bank would cost a layer
  return <g><path d={heap(1.16, 0.05)} fill={tone} fillOpacity={f2(0.4 * see)} /><path d={heap(1, 0)} fill={tone} fillOpacity={f2(0.75 * see)} /><path d={heap(0.7, -0.16)} fill="#FFFFFF" fillOpacity={f2(0.75 * see)} /></g>;
};

const paintOf = ({ W, H, isShort, words }: Page, horizon: number) => {
  const free = horizon - (isShort ? words.bottom + 34 : words.bottom + 12);
  const side = isShort ? 40 : 190; // on 16:9 the hills rise beside the words
  const hill = (high: number, rise: number, seed: number) => { const edge = ridgeOf(W, horizon + 4, high, rise, seed); return { edge, d: shapeOf([...edge, [W + 40, horizon + 30], [-40, horizon + 30]]) }; };
  return { free, far: hill(free * 0.78, side, 1.2), middle: hill(free * 0.56, side * 0.72, 4.1), near: hill(free * 0.3, side * 0.4, 2.6), banks: banksOf(W / 2, H - horizon, "bo", isShort ? 9 : 17) };
};
export const BorderScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = useId();
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const road = useMemo(() => roadOf(page.isShort), [page]);
  const things = useMemo(() => thingsOf(road), [road]);
  const horizon = lensOf(page, 0).horizon;
  const paint = useMemo(() => paintOf(page, horizon), [page, horizon]);
  if (!isOn) return null;
  const { isShort, words, low, k, x: ox, y: oy } = page;
  const lens = lensOf(page, t);
  const see = seenBy(lens);
  const { cx, at: way } = lens;
  const come = soft(t, -16, 10);
  const day = soft(t, 60, 190); // the light of the morning
  const near = isShort ? 2.2 : 7.6;
  /** Nothing stands before the words: what would reach up to them is not seen, softly. */
  const clear = (x: number, top: number) => 1 - (1 - soft(Math.abs(x - cx), words.right - cx - 10, words.right - cx + 40)) * soft(low - 4 - top, -26, 14);
  const flat = (X: number, z: number): P2 => { const [x, y] = see(X + bendAt(z), 0, z); return [x, y]; };
  const strip = (a: number, b: number, from: number, to: number) => { const n = 14; const at = range(n + 1).map((i) => from * (to / from) ** (i / n)); return shapeOf([...at.map((d) => flat(a, way + d)), ...at.reverse().map((d) => flat(b, way + d))]); };
  const dash = (z: number) => { const [a, b] = [Math.max(z, way + near), z + 3]; return b > a + 0.05 ? shapeOf([flat(-0.09, a), flat(0.09, a), flat(0.09, b), flat(-0.09, b)]) : ""; };
  const step = 7;
  const sun: P2 = [cx + (isShort ? 118 : 250), horizon - paint.free * mix(0.12, 0.52, day)];
  const zoom = (depth: number) => 1 + (way / 34) * depth; // painted layers come nearer, the far ones hardly
  const layer = (depth: number) => `translate(${f1(cx)} ${f1(horizon)}) scale(${f4(zoom(depth))}) translate(${f1(-cx)} ${f1(-horizon)})`;
  const drawn = things.map((thing) => ({ thing, d: thing.z - way })).filter(({ d, thing }) => d > 3 && (thing.kind === "post" || thing.kind === "tree" || d < 46)).sort((a, b) => b.d - a.d);
  const stands = (X: number, z: number, high: number, node: React.ReactNode, key: string, size = 1) => {
    const d = z - way;
    const [x, y, m] = see(X + bendAt(z), 0, z);
    const seenK = soft(d, 3.4, 6.4) * clear(x, y - high * m) * (1 - soft(d, 90, 128));
    return seenK > 0.004 && <g key={key} transform={`translate(${f1(x)} ${f1(y)}) scale(${f4((m / 100) * size)})`} opacity={seenK < 1 ? f2(seenK) : undefined}>{node}</g>;
  };
  const node = (thing: Thing, n: number) => stands(thing.X, thing.z, thing.kind === "tree" ? 3.5 * thing.k * (isShort ? 1 : 0.74) : 1, thing.kind === "tree" ? <Tree i={thing.i} /> : thing.kind === "post" ? <Delineator isRight={thing.X > 0} /> : <Small thing={thing} sway={5 * Math.sin(t / 27 + thing.i)} />, `${thing.kind}${n}`, thing.kind === "tree" ? thing.k * (isShort ? 1 : 0.74) : thing.k);
  const gate = road.barrier - way;
  const gateTop = see(0, 0.98 + road.arm * Math.sin(armAt(t)) + 0.1, road.barrier);
  const lightTop = see(road.post, 3.2 * Math.min(1, road.half / 2.7), road.barrier);
  const gateSeen = gate > 1 ? soft(gate, isShort ? 5.6 : 7, isShort ? 8.4 : 10.4) * Math.min(clear(see(road.pivot, 0, road.barrier)[0], Math.min(gateTop[1], lightTop[1]))) : 0;
  const behind = drawn.filter(({ thing }) => thing.z > road.barrier);
  const before = drawn.filter(({ thing }) => thing.z <= road.barrier);
  const bank = (depth: number) => paint.banks.filter((b) => b.depth === depth).map(({ side, puffs }) => { const p = mistAt(t, depth); return <Mist key={side} t={t} puffs={puffs.map((q) => ({ x: cx + q.x, y: horizon + q.y, r: q.r }))} dx={side * p * W * 0.34} see={come * mix(1, 0.13, p)} tone={blend(MIST, "#FFF3DE", day)} />; });
  const field = (a: number, b: number, z0: number, z1: number, tone: string) => { const [p, q] = [Math.max(z0, way + near), z1]; return q > p + 0.5 && <path d={shapeOf([flat(a, p), flat(b, p), flat(b, q), flat(a, q)])} fill={tone} />; };
  const [mx, my] = [ox + 100 * k, oy + 100 * k];
  const wordsAngle = (a: number) => { const s = Math.sin(a); if (s >= -0.05) return true; const q = (words.bottom - sun[1]) / s; const reachX = sun[0] + Math.cos(a) * q; return reachX < words.left - 26 || reachX > words.right + 26; };
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f1(horizon - paint.free * 1.05)} y2={f1(horizon)}><stop offset="0" stopColor="#FFD9A0" stopOpacity="0" /><stop offset="0.5" stopColor="#FFDDA8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC98A" stopOpacity="0.95" /></linearGradient>
        <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f1(horizon)} y2={H}><stop offset="0" stopColor="#A9D98C" /><stop offset="0.5" stopColor="#7DC07A" /><stop offset="1" stopColor="#5BA768" /></linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f1(horizon)} y2={H}><stop offset="0" stopColor="#C9C4D4" /><stop offset="0.35" stopColor="#8E90A6" /><stop offset="1" stopColor="#6B6F88" /></linearGradient>
        <radialGradient id={`${id}h`}><stop offset="0" stopColor="#FFE9A8" stopOpacity="1" /><stop offset="0.4" stopColor="#FFDF94" stopOpacity="0.6" /><stop offset="1" stopColor="#FFF0C4" stopOpacity="0" /></radialGradient>
      </defs>
      {/* light behind the object */}
      <ellipse cx={f1(mx)} cy={f1(my)} rx={f1(150 * k)} ry={f1(106 * k)} fill={`url(#${id}h)`} fillOpacity={f2(0.9 * soft(t, 50, 120))} />
      <Beams id={`${id}o`} at={[mx, my]} t={t} count={15} from={Math.PI * 0.97} to={Math.PI * 2.03} isLong={(a) => Math.abs(Math.cos(a)) > 0.72} far={210 * k} near={isShort ? 128 * k : 160 * k} see={0.9 * soft(t, 56, 128)} name="bo-o" />
      <g opacity={f2(come)}>
        <path d={boxOf(-10, horizon - paint.free * 1.05, W + 20, paint.free * 1.05 + 6)} fill={`url(#${id}s)`} fillOpacity={f2(mix(0.4, 1, day))} />
        <Beams id={`${id}b`} at={sun} t={t} count={17} from={Math.PI * 0.99} to={Math.PI * 2.01} isLong={wordsAngle} far={isShort ? 1050 : 900} near={Math.max(60, sun[1] - words.bottom - 8)} see={day} name="bo-b" />
        <circle cx={f1(sun[0])} cy={f1(sun[1])} r={f1((isShort ? 118 : 90) * mix(0.7, 1, day))} fill={`url(#${id}h)`} fillOpacity={f2(day)} /><circle cx={f1(sun[0])} cy={f1(sun[1])} r={isShort ? 40 : 28} fill={blend("#FFF3DC", "#FFD23D", day)} stroke={INK} strokeWidth="4" strokeOpacity={f2(0.25 + 0.75 * day)} /><path d={`M${f1(sun[0] - (isShort ? 26 : 18))} ${f1(sun[1] - 6)}q4 ${isShort ? -19 : -13} ${isShort ? 22 : 15} ${isShort ? -21 : -14}`} stroke="#FFFFFF" strokeWidth="5" fill="none" strokeOpacity={f2(day)} />
        {/* painted hills: each with its lit edge and brush strokes */}
        <g transform={layer(0.05)}>
          <path d={paint.far.d} fill={blend("#D9D8EC", "#A9B4DE", day)} stroke={blend("#C6C4DD", "#6E7DB5", day)} strokeWidth="3.4" /><path d={wireOf(paint.far.edge.map(([x, y]): P2 => [x - 3, y + 7]))} stroke={blend("#E6E4F3", "#D3DBF5", day)} strokeWidth="5" fill="none" />
          {[0.1, 0.17, 0.86].map((u, i) => { const e = paint.far.edge[Math.round(u * 60)]; return <Turbine key={u} x={e[0]} y={e[1] + 5} k={isShort ? 0.72 : 0.9} a={t * 0.9 + i * 40} />; })}
        </g>
        <g transform={layer(0.1)}>
          <path d={paint.middle.d} fill={blend("#D3DCE4", "#8FC4A4", day)} stroke={blend("#C0C6D6", "#3F7F68", day)} strokeWidth="3.8" />
          <path d={range(22).map((i) => { const e = paint.middle.edge[3 + Math.floor(pick(i, "bo-mx") * 54)]; const y = e[1] + 10 + 30 * pick(i, "bo-my"); return `M${f1(e[0] - 34)} ${f1(y + 6)}q30 -11 62 -2`; }).join("")} stroke={blend("#DEE5EC", "#B4DDB4", day)} strokeWidth="6" fill="none" />
          <path d={range(26).map((i) => { const e = paint.middle.edge[2 + Math.floor(pick(i, "bo-fx") * 56)]; return `M${f1(e[0] - 8)} ${f1(e[1] + 8)}l8 -24l8 24Z`; }).join("")} fill={blend("#C4CDD8", "#3F8F6B", day)} stroke={blend("#B4BACB", "#24584A", day)} strokeWidth="2.4" />
        </g>
      </g>
      {bank(2)}
      <g opacity={f2(come)}>
        <g transform={layer(0.2)}>
          <path d={paint.near.d} fill={blend("#CFE0CF", "#74B87A", day)} stroke={blend("#B9C6C6", "#2C6B4C", day)} strokeWidth="4" />
          <path d={range(5).map((i) => { const e = paint.near.edge[6 + i * 12]; return `M${f1(e[0] - 60)} ${f1(e[1] + 20)}Q${f1(e[0])} ${f1(e[1] + 6)} ${f1(e[0] + 74)} ${f1(e[1] + 18)}`; }).join("")} stroke={blend("#DCEADC", "#BFE39A", day)} strokeWidth="7" fill="none" />
          <g transform={`translate(${f1(cx - (isShort ? 172 : 330))} ${f1(horizon - 2)}) scale(${f4(isShort ? 1.04 : Math.min(0.9, (paint.free - 4) / 142))})`} opacity={f2(mix(0.25, 1, mistAt(t, 1)))}><PaintedTown t={t} /></g>
        </g>
        {/* meadow, fields, road */}
        <path d={boxOf(-10, horizon, W + 20, H - horizon + 10)} fill={`url(#${id}m)`} /><path d={`M-10 ${f1(horizon)}H${W + 10}`} stroke="#2C6B4C" strokeWidth="3.4" />
        {field(9, 46, 34, 62, "#FFD84A")}{field(-60, -12, 44, 78, "#D9E77A")}{field(-34, -8.4, 22, 33, "#C4E489")}{field(13, 70, 78, 130, "#8FD07F")}
        <path d={strip(road.half + 0.55, -road.half - 0.55, near, 105)} fill="#C9BE9A" stroke={INK} strokeWidth="3.4" />
        <path d={strip(road.half, -road.half, near, 105)} fill={`url(#${id}r)`} />
        <path d={strip(road.half - 0.18, road.half - 0.34, near, 100) + strip(-road.half + 0.18, -road.half + 0.34, near, 100) + range(20).map((i) => dash(i * step)).join("")} fill="#FFFFFF" />
        <path d={range(44).map((i) => { const z = 2 + 78 * pick(i, "bo-rz"); if (z < way + near) return ""; const X = (pick(i, "bo-rx") - 0.5) * road.half * 1.7; return wireOf([flat(X, z), flat(X, z + 0.5 + pick(i, "bo-rl"))]); }).join("")} stroke="#A9ABBF" strokeWidth="2.6" opacity="0.7" />
        {gate > near && <path d={shapeOf([flat(-road.half + 0.4, road.barrier - 1.6), flat(road.half - 0.4, road.barrier - 1.6), flat(road.half - 0.4, road.barrier - 1.2), flat(-road.half + 0.4, road.barrier - 1.2)])} fill="#FFFFFF" fillOpacity={f2(soft(gate, 3, 7))} />}
        {/* long shadows towards us, the light comes from behind */}
        <path d={drawn.filter(({ thing, d }) => thing.kind === "tree" && d > near).map(({ thing: { X, z, k: q } }) => shapeOf([flat(X - 0.25, z), flat(X + 0.25, z), flat(X - 1.2 * q, Math.max(way + near, z - 5)), flat(X - 2.6 * q, Math.max(way + near, z - 5))])).join("")} fill="#23604A" fillOpacity={f2(0.24 * day)} />
        {behind.map(({ thing }, n) => node(thing, n))}
        {stands(road.half + (isShort ? 1.75 : 2.4), 53, 2.3, <TownSign />, "sign", isShort ? 1 : 0.72)}
      </g>
      {bank(1)}
      {!isShort && bank(0)}
      <g opacity={f2(come)}>
        {stands(road.post + (isShort ? 1.65 : 2.4), road.barrier + 1.4, 2.6, <Booth t={t} />, "booth", isShort ? 1 : 0.72)}
        {/* one transparency for both would be a layer for each, as they stand far apart */}
        {gateSeen > 0.004 && [-1, 1].map((side) => <g key={side} opacity={gateSeen < 1 ? f2(gateSeen) : undefined}><Barrier see={see} road={road} t={t} side={side} /></g>)}
        {before.map(({ thing }, n) => node(thing, n))}
      </g>
      {isShort && bank(0)}
      {/* birds */}
      <path d={range(5).map((i) => { const p = (((t - 120) / 620 + i * 0.05) % 1 + 1) % 1; const x = mix(-60, W + 60, p) + i * 16; const y = horizon - paint.free * (isShort ? 0.72 : 0.6) + 14 * Math.sin(p * 9 + i) + i * 7; const w = 9 + 4 * Math.sin(t / 5.5 + i * 1.7); return `M${f1(x - 13)} ${f1(y - w * 0.4)}Q${f1(x - 5)} ${f1(y - w)} ${f1(x)} ${f1(y)}Q${f1(x + 5)} ${f1(y - w)} ${f1(x + 13)} ${f1(y - w * 0.4)}`; }).join("")} stroke={INK} strokeWidth="3" fill="none" strokeOpacity={f2(0.8 * soft(t, 130, 170))} />
    </Full>
  );
};

/** Mist in front of the object: it opens to both sides like a curtain and leaves thin wisps at the foot. */
const PUFFS = [-1, 1].map((side) => range(13).map((i) => ({ x: side * (8 + 92 * pick(i, `bo-cx${side}`)), y: 26 + 150 * ((i + 0.5) / 13), r: 24 + 17 * pick(i, `bo-cr${side}`) })));
const WISPS = [-1, 1].map((side) => range(6).map((i) => ({ x: side * (44 + i * 15), y: 182 + 8 * pick(i, `bo-wy${side}`), r: 13 + 9 * pick(i, `bo-wr${side}`) })));
export const BorderMist: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const { width: W } = useKitConfig();
  if (!isOn) return null;
  const { size } = props;
  const p = partAt(t);
  const side = W / 2 / (size / 200);
  const see = soft(t, 2, 22) * (1 - soft(p, 0.35, 0.96));
  return (
    <OnObject size={size} opacity={seen}>
      <path d={boxOf(100 - side, 20, 2 * side, 176)} fill="#FFFFFF" fillOpacity="0.003" />{/* as wide as the page: all banks are painted into one layer */}
      <g transform="translate(100 0)">
        {PUFFS.map((puffs, i) => <Mist key={i} t={t} puffs={puffs.map((q) => ({ ...q, r: q.r * mix(1, 0.8, p) }))} dx={(i ? 1 : -1) * p * Math.min(150, side)} see={0.86 * see} tone="#EFE9F7" />)}
        {WISPS.map((puffs, i) => <Mist key={`w${i}`} t={t} puffs={puffs} dx={(i ? 1 : -1) * mix(-20, 12, p) + 5 * Math.sin(t / 70 + i * 2)} see={0.62 * soft(t, 20, 60)} tone="#FFF1DA" />)}
      </g>
    </OnObject>
  );
};
