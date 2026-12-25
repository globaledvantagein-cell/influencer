import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE, swell } from "../motion";
import { grow, soft, useSlowFx } from "../slowMotion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx } from "../vfxTools";
import type { Pack } from "./pack";
import { BOOK, type Desk, FLIGHTS, FLYERS, gateOf, JOINED, LANDED, landedAt, lineAt, NORTH, onNorth, onPage, onWinter, OPEN, RING, RISE, riseAt, settleAt, type Star, turningPage, turnsAt, WINTER } from "./pack06Atlas";
import { beadsAt, birdAt, CONTACT, CORONA, coronaAt, crescentPath, darkAt, diamondAt, freeAt, LOOPS, MOON, MOON_SHAPE, moonAt, type Ray, STREAMERS, SUN } from "./pack06Eclipse";
import { BOLIDE, COASTS, cometAt, dustTail, FRAMES_OF_LIGHT, gasRay, GERMANY, type Globe, lightsOf, onGlobe, stoneAt, STONES, type Track, tracksOf, windAt } from "./pack06Meteors";
import { BANDS, BREAK, BREAK_AT, GAP, gapEdge, geyserAt, HITS, kepler, moonAt as fallingMoonAt, onRing, PIECES, piecesAt, PLANET, RING_SPACE, ROCHE, spreadAt } from "./pack06Rings";
import { BRAKE, coffeeAt, GO, irisAt, planetAt, PORT, pushAt, rapidityAt, shakeAt, SHIFTED, speedAt, springAt, STOP, streaksAt, tunnelAt } from "./pack06Warp";

/**
 * Space. Laws and numbers are in the motion file of each effect; here they are only drawn. Every effect has two parts: one
 * behind the whole scene, which knows where the words are, and one in front of the object.
 */
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
/** A star with four thin points. */
const sparkle = (x: number, y: number, r: number, waist = 0.13) => `M${n1(x)} ${n1(y - r)}Q${n1(x + r * waist)} ${n1(y - r * waist)} ${n1(x + r)} ${n1(y)}Q${n1(x + r * waist)} ${n1(y + r * waist)} ${n1(x)} ${n1(y + r)}Q${n1(x - r * waist)} ${n1(y + r * waist)} ${n1(x - r)} ${n1(y)}Q${n1(x - r * waist)} ${n1(y - r * waist)} ${n1(x)} ${n1(y - r)}Z`;
const blend = (k: number, from: string, to: string) => interpolateColors(k, [0, 1], [from, to]);

/**
 * The page in units of the object's board: its edges, `ceiling` just under the line at the top (on 16:9 that line is at the
 * right, beside the object), `words` from above to below them, and `near` where the free part under the words begins.
 */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const unit = object.size / 200;
  const x = (px: number) => (px - object.x) / unit;
  const y = (px: number) => (px - object.y) / unit;
  return { isShort, left: x(0), right: x(W), top: y(0), foot: y(H), ceiling: y(isShort ? 266 : 20), wordsTop: y(text.top), wordsLeft: x(W / 2 - text.half), wordsRight: x(W / 2 + text.half), near: y(text.bottom + 16), place: `translate(${object.x} ${object.y}) scale(${unit})` };
};
type Page = ReturnType<typeof pageOf>;
/** A strip of land: a wavy upper edge from side to side, down past the foot of the page. */
const landPath = (page: Page, y: number, wave: (x: number) => number) => `M${range(41).map((i) => { const x = mix(page.left - 12, page.right + 12, i / 40); return `${n1(x)} ${n1(y + wave(x))}`; }).join("L")}L${n1(page.right + 12)} ${n1(page.foot + 20)}L${n1(page.left - 12)} ${n1(page.foot + 20)}Z`;

/* ------------------------------------------------------------------ Eclipse */
const rayPath = ({ from, to, long, wide }: Ray, t: number, i: number) => {
  const reach = SUN.r + long * (1 + 0.05 * Math.sin(t * 0.045 + i * 1.7));
  const spot = (a: number, r: number) => `${n1(SUN.x + Math.cos(a) * r)} ${n1(SUN.y + Math.sin(a) * r)}`;
  const middle = (SUN.r + reach) / 2;
  return `M${spot(from - wide, SUN.r - 3)}Q${spot(from - wide * 0.4 + (to - from) * 0.25, middle)} ${spot(to, reach)}Q${spot(from + wide * 0.4 + (to - from) * 0.25, middle)} ${spot(from + wide, SUN.r - 3)}Z`;
};
const streamerPath = (at: number, wide: number, long: number) => {
  const spot = (a: number, r: number) => `${n1(SUN.x + Math.cos(a) * r)} ${n1(SUN.y + Math.sin(a) * r)}`;
  const side = (s: number) => [spot(at + s * wide, SUN.r - 3), spot(at + s * wide * 1.02, SUN.r + long * 0.2), spot(at + s * wide * 0.16, SUN.r + long * 0.34), spot(at, SUN.r + long)];
  const [a, b] = [side(-1), side(1)];
  return `M${a[0]}C${a[1]} ${a[2]} ${a[3]}C${b[2]} ${b[1]} ${b[0]}Z`;
};
/** Seas and craters of the moon's near side, as parts of its radius: [x, y, rx, ry]. */
const SEAS = [[-0.42, -0.42, 0.27, 0.23], [-0.62, -0.02, 0.22, 0.36], [0.17, -0.44, 0.19, 0.17], [0.32, -0.14, 0.23, 0.17], [0.56, 0.06, 0.16, 0.2], [0.42, 0.24, 0.1, 0.13], [0.72, -0.28, 0.1, 0.08], [-0.2, 0.32, 0.2, 0.14], [-0.5, 0.38, 0.12, 0.11], [-0.05, -0.7, 0.36, 0.05]];
const CRATERS = [[-0.12, 0.7, 0.09], [-0.32, -0.12, 0.065], [-0.56, -0.13, 0.045], [0.24, 0.55, 0.07], [0.05, 0.5, 0.05], [0.62, 0.45, 0.06], [-0.42, 0.7, 0.06], [0.1, 0.12, 0.05], [0.42, -0.62, 0.045], [-0.74, 0.42, 0.045], [0.3, 0.78, 0.05]];
const TYCHO_RAYS = range(11).map((i) => { const a = (i / 11) * Math.PI * 2 + 0.2; const long = mix(0.2, 0.62, pick(i, "ety")); return `M${n1((-0.12 + Math.cos(a) * 0.12) * MOON)} ${n1((0.7 + Math.sin(a) * 0.12) * MOON)}L${n1((-0.12 + Math.cos(a) * long) * MOON)} ${n1((0.7 + Math.sin(a) * long) * MOON)}`; }).join("");
const SPOTS = [[-0.34, -0.22, 0.06], [-0.24, -0.18, 0.035], [0.36, 0.3, 0.07], [0.47, 0.34, 0.04], [0.1, -0.36, 0.03], [-0.5, 0.3, 0.035]];
const GRAINS_OF_SUN = range(70).map((i) => { const a = pick(i, "ega") * 6.283; const r = Math.sqrt(pick(i, "egr")) * 0.93 * SUN.r; return `M${n1(SUN.x + Math.cos(a) * r)} ${n1(SUN.y + Math.sin(a) * r)}h.01`; }).join("");
/** Planets and stars that come out: Venus, Jupiter, Mercury, Mars, then the winter stars round them. */
const PLANETS = [{ x: 196, y: 36, r: 9, color: "#FFFDF2" }, { x: -2, y: 142, r: 7, color: "#FFE9C4" }, { x: 210, y: 128, r: 5, color: "#FFFFFF" }, { x: -14, y: 52, r: 4.5, color: "#FFB59A" }];
const STARS = range(46).map((i) => { const a = pick(i, "esa") * 6.283; const r = mix(1.16, 1.9, Math.sqrt(pick(i, "esr"))); return { x: SUN.x + Math.cos(a) * r * 96, y: SUN.y + Math.sin(a) * r * 54, wide: mix(0.9, 2.1, pick(i, "esw") ** 2) }; }).filter((s) => Math.hypot(s.x - SUN.x, s.y - SUN.y) > MOON + 12);
const LAND = [["#9CCB8F", "#27356B"], ["#79BD6A", "#1F2C5C"], ["#5DAA55", "#17224A"]] as const;
const TREE_PUFFS = [[-24, -50, 16], [-10, -62, 18], [9, -64, 18], [25, -52, 16], [-30, -36, 14], [31, -37, 14], [0, -44, 22], [-14, -33, 14], [16, -33, 14]] as const;
const LEAF_SPOTS = range(30).map((i) => { const a = pick(i, "ela") * 6.283; const r = Math.sqrt(pick(i, "elr")); return { x: Math.cos(a) * r * 46, y: Math.sin(a) * r * 9.5, k: mix(0.7, 1.15, pick(i, "elk")) }; });

/** Telescope that throws the sun on a white disc, as one watches it without harm; the picture stands on its head. */
const SunTelescope: React.FC<{ x: number; y: number; k: number; dark: number; t: number }> = ({ x, y, k, dark, t }) => {
  const tone = (day: string, night: string) => blend(dark, day, night);
  const aim = (Math.atan2(SUN.y - y + 55 * k, SUN.x - x) * 180) / Math.PI;
  const image = crescentPath(t, 13.5, true);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="2.2">
      <path d={ellipse(4, 1, 42, 5)} fill={INK} stroke="none" opacity="0.2" />
      <path d="M0 -50L-21 0M0 -50L25 1M0 -50L4 4" strokeWidth="6.4" />
      <path d="M0 -50L-21 0M0 -50L25 1M0 -50L4 4" stroke={tone("#C98B4B", "#5A4A6E")} strokeWidth="2.8" />
      <path d="M-12 -21L14.5 -20.5" strokeWidth="1.8" />
      <circle cx="-21" cy="0" r="2.4" fill={INK} /><circle cx="25" cy="1" r="2.4" fill={INK} /><circle cx="4" cy="4" r="2.4" fill={INK} />
      <g transform={`translate(0 -55) rotate(${n1(aim)})`}>
        <path d="M-34 9L-66 13M-34 -7L-66 -11" strokeWidth="1.8" />
        {/* the disc behind the eyepiece, seen a little from the side */}
        <ellipse cx="-68" cy="1" rx="14" ry="20.5" fill={tone("#AEB9CF", "#3A4777")} />
        <ellipse cx="-65.5" cy="1" rx="14" ry="20.5" fill={tone("#FFFFFF", "#8793BC")} />
        <path d="M-37 -5.500L-62 -13L-62 14L-37 5.500Z" fill="#FFD23F" stroke="none" opacity={(0.34 * (1 - dark)).toFixed(3)} />
        <g transform={`translate(-65.5 1) scale(.7 1) rotate(${n1(-aim)})`}>
          {image && <path d={image} fill="#FFC21F" stroke="#D9780F" strokeWidth="1.6" />}
        </g>
        <rect x="-38" y="-4.5" width="13" height="9" rx="2" fill={tone("#46546F", "#1A2446")} />
        <path d="M-27 -6.500H-14V6.500H-27Z" fill={tone("#E8B33C", "#77643F")} />
        <path d="M-14 -8.500H34V8.500H-14Z" fill={tone("#1F6FEB", "#1B3B82")} />
        <path d="M-13 -5.500H33" stroke={tone("#8DB9FA", "#4467B4")} strokeWidth="2.6" /><path d="M-13 6.200H33" stroke={tone("#1554C0", "#132A62")} strokeWidth="2.6" />
        <path d="M34 -11H54V11H34Z" fill={tone("#2B67C9", "#182F6A")} /><path d="M36 -7.500H52" stroke={tone("#8DB9FA", "#4467B4")} strokeWidth="2.2" />
        <path d="M2 -8.500V8.500M22 -8.500V8.5" stroke={tone("#FFCE00", "#8A7430")} strokeWidth="3.4" />
        <path d="M-6 -13H20M-1 -9V-13M15 -9V-13" strokeWidth="3" /><path d="M-9 -13H-5M20 -13H26" stroke={INK} strokeWidth="5" />
      </g>
      <circle cy="-52" r="5.5" fill={tone("#E8B33C", "#77643F")} /><circle cy="-52" r="1.5" fill={INK} stroke="none" />
    </g>
  );
};
/** The tree: under it lie dozens of small suns, one from every gap between its leaves. */
const EclipseTree: React.FC<{ x: number; y: number; k: number; dark: number; t: number }> = ({ x, y, k, dark, t }) => {
  const sway = (py: number) => Math.sin(t * 0.045 + py * 0.05) * -py * 0.018;
  const puffs = (grow: number, dx: number, dy: number) => TREE_PUFFS.map(([px, py, r]) => ellipse(px + sway(py) + dx, py + dy, r * grow)).join("");
  const spot = crescentPath(t, 4.4, true);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}>
      <path d={ellipse(0, 8, 56, 13)} fill={blend(dark, "#3C7F48", "#111A3C")} />
      {spot && LEAF_SPOTS.map((s, i) => <path key={i} d={spot} transform={`translate(${n1(s.x + Math.sin(t * 0.06 + i) * 1.1)} ${n1(s.y + 8)}) scale(${s.k.toFixed(2)} ${(s.k * 0.72).toFixed(2)})`} fill="#FFE98C" />)}
      <path d="M-6 9Q-3 -8 -5 -28L5 -28Q4 -8 8 9Q1 5 -6 9ZM-3 -24L-15 -38M3 -24L15 -39" fill={blend(dark, "#8A5A34", "#31264A")} stroke={INK} strokeWidth="2.2" />
      <path d={puffs(1, 0, 0)} fill={INK} stroke={INK} strokeWidth="4.6" />
      <path d={puffs(1, 0, 0)} fill={blend(dark, "#3E9350", "#16264F")} />
      <path d={puffs(0.8, -2, -4)} fill={blend(dark, "#5DB35C", "#1F3666")} />
      <path d={puffs(0.42, -5, -8)} fill={blend(dark, "#93D47A", "#2C4A80")} />
    </g>
  );
};
/** Houses, a church and a lamp whose photocell takes the eclipse for the evening. */
const EclipseVillage: React.FC<{ x: number; y: number; k: number; dark: number }> = ({ x, y, k, dark }) => {
  const tone = (day: string, night: string) => blend(dark, day, night);
  const light = ramp(dark, 0.62, 0.8);
  const pane = blend(light, "#5B7FB5", "#FFD23F");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="1.8">
      <path d="M-4 4V-30L4 -52L12 -30V4Z" fill={tone("#F4EAD8", "#3C4577")} /><path d="M-6 -29L4 -54L14 -29Z" fill={tone("#4F7A78", "#232E5E")} /><path d="M4 -54V-62M1 -59H7" strokeWidth="1.4" />
      <circle cx="4" cy="-21" r="4" fill={tone("#FFFFFF", "#B9C3E4")} strokeWidth="1.3" /><path d="M4 -21V-23.500M4 -21H6" strokeWidth="1" />
      {[[-38, 25, 15, "#FBF3E4", "#D8553F"], [14, 28, 17, "#F6D9A8", "#B5402F"], [44, 21, 13, "#FFFFFF", "#D8553F"]].map(([hx, wide, high, wall, roof]) => { const [a, w, h] = [Number(hx), Number(wide), Number(high)]; return (
        <g key={a}>
          <path d={`M${a} 5V${-h}H${a + w}V5Z`} fill={tone(String(wall), "#39427A")} /><path d={`M${a - 3} ${-h}L${a + w / 2} ${-h - 12}L${a + w + 3} ${-h}Z`} fill={tone(String(roof), "#4A2E5C")} />
          <path d={`M${a + 4} ${-h + 4}h5v5h-5ZM${a + w - 9} ${-h + 4}h5v5h-5Z`} fill={pane} strokeWidth="1.2" />
        </g>
      ); })}
    </g>
  );
};
const StreetLamp: React.FC<{ x: number; y: number; k: number; dark: number; t: number }> = ({ x, y, k, dark, t }) => {
  // a sodium lamp comes on softly and then warms up
  const light = soft(dark, 0.62, 0.26) * (0.55 + 0.45 * ramp(t, CONTACT.second + 4, CONTACT.second + 26));
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="2">
      {light > 0 && <><path d="M-10 -56L-27 0Q-10 6 7 0Z" fill="#FFC53D" stroke="none" opacity={(light * 0.34).toFixed(3)} /><path d={ellipse(-10, 0, 21, 5)} fill="#FFD978" stroke="none" opacity={(light * 0.75).toFixed(3)} /></>}
      <path d="M6 2V-56Q6 -64 -2 -64H-5" fill="none" strokeWidth="4.4" /><path d="M6 2V-56Q6 -64 -2 -64H-5" fill="none" stroke={blend(dark, "#7E8BA6", "#3B4678")} strokeWidth="1.8" />
      <path d="M-18 -58Q-17 -66 -5 -66L-3 -58Z" fill={blend(dark, "#56637F", "#2A3565")} /><path d="M-17 -57.500H-4Q-7 -52.5 -11 -52.500T-17 -57.500Z" fill={blend(light, "#DCE4F2", "#FFE27A")} strokeWidth="1.5" />
      <path d="M2 2H10" strokeWidth="4" />
    </g>
  );
};
/** A flower that closes in the dark; `shut` 0..1. */
const SleepyFlower: React.FC<{ x: number; y: number; high: number; shut: number; dark: number; color: string; lean: number }> = ({ x, y, high, shut, dark, color, lean }) => {
  const [hx, hy] = [x + lean, y - high];
  const petals = range(7).map((i) => { const a = -Math.PI / 2 + (i - 3) * mix(0.86, 0.13, shut); const long = mix(6.6, 8.4, shut); return `M${n1(hx)} ${n1(hy)}Q${n1(hx + Math.cos(a - 0.42) * long * 0.8)} ${n1(hy + Math.sin(a - 0.42) * long * 0.8)} ${n1(hx + Math.cos(a) * long)} ${n1(hy + Math.sin(a) * long)}Q${n1(hx + Math.cos(a + 0.42) * long * 0.8)} ${n1(hy + Math.sin(a + 0.42) * long * 0.8)} ${n1(hx)} ${n1(hy)}Z`; }).join("");
  return (
    <g stroke={INK} strokeWidth="1.3">
      <path d={`M${n1(x)} ${n1(y + 6)}Q${n1(x)} ${n1(y - high * 0.5)} ${n1(hx)} ${n1(hy)}M${n1(x)} ${n1(y)}q6 -2 8 -9q-8 1 -8 9`} fill={blend(dark, "#4F9E4A", "#1C3160")} stroke={blend(dark, "#2F7A3C", "#0F1A3E")} strokeWidth="2" />
      <path d={petals} fill={blend(dark * 0.75, color, "#4A4A92")} /><circle cx={n1(hx)} cy={n1(hy)} r={n1(mix(2.7, 1.2, shut))} fill={blend(dark * 0.75, "#F6B21B", "#4A4A92")} />
    </g>
  );
};

/** The moon slides in front of the sun behind the object: crescent, beads, diamond ring, corona; the land below goes to sleep and wakes up. */
export const EclipseSky: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, ceiling, wordsTop } = page;
  const [free, dark, corona, moon] = [freeAt(t), darkAt(t), coronaAt(t), moonAt(t)];
  const come = grow(t, 0, 30);
  const late = (x: number) => ((right - x) / (right - left)) * 9 - 4; // the shadow runs over the land from the right
  const land = (i: number) => range(6).map((q) => <stop key={q} offset={q / 5} stopColor={blend(darkAt(t, late(mix(left, right, q / 5))), LAND[i][0], LAND[i][1])} />);
  const k = isShort ? 1 : 0.56;
  const zoneHigh = foot - near;
  const lines = [near + zoneHigh * 0.2, near + zoneHigh * 0.34, near + zoneHigh * 0.6];
  const tree = { x: isShort ? right - 74 : right - 92, y: lines[2] + (isShort ? 14 : 8) };
  const scope = { x: isShort ? left + 92 : left + 150, y: foot - (isShort ? 26 : 9) };
  const shadow = t < 128 ? 1 - EASE.camera(ramp(t, CONTACT.second - 30, CONTACT.second + 14)) : -EASE.camera(ramp(t, CONTACT.third - 12, CONTACT.third + 34)); // 1 = still at the right, 0 = here, -1 = gone to the left
  const dusk = { x: SUN.x + shadow * (isShort ? 420 : 770), rx: isShort ? 232 : 320, up: SUN.y - ceiling, down: wordsTop - SUN.y - 2 };
  const duskShape = `M${n1(dusk.x - dusk.rx)} ${SUN.y}A${n1(dusk.rx)} ${n1(dusk.up)} 0 0 1 ${n1(dusk.x + dusk.rx)} ${SUN.y}A${n1(dusk.rx)} ${n1(dusk.down)} 0 0 1 ${n1(dusk.x - dusk.rx)} ${SUN.y}Z`;
  const glare = ramp(free, 0.02, 0.5) * come;
  const chill = Math.sin(t * 0.07) * 1.6 + 3.2 * dark; // the wind of the eclipse
  const birds = range(isLite ? 5 : 11).map((i) => birdAt(i, t, { x: tree.x, y: tree.y - 50 * k }, left)).filter((b) => !b.isAway);
  const flowers = range(isShort ? 9 : 17).map((i) => { const x = mix(left + 8, right - 8, (i + pick(i, "efx") * 0.7) / (isShort ? 9 : 17)); return { x, y: foot - 1 + pick(i, "efy") * 5, high: mix(15, 27, pick(i, "efh")) * (isShort ? 1 : 0.62), color: ["#F2683C", "#FFFFFF", "#F6B21B", "#E8566F"][i % 4], dark: darkAt(t, late(x) + 2) }; });
  const bands = Math.max(swell((t - CONTACT.second + 32) / 36), swell((t - CONTACT.third) / 36));
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}s`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r={SUN.r}><stop offset="0.3" stopColor="#FFE36B" /><stop offset="0.8" stopColor="#FFC629" /><stop offset="1" stopColor="#FB9A16" /></radialGradient>
        <radialGradient id={`${id}d`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${n1(dusk.x)} ${SUN.y}) scale(${n1(dusk.rx)} ${n1(Math.min(dusk.up, dusk.down))})`}>
          <stop offset="0" stopColor="#0B1438" /><stop offset="0.62" stopColor="#13205A" stopOpacity="0.98" /><stop offset="0.76" stopColor="#34367F" stopOpacity="0.9" /><stop offset="0.86" stopColor="#8A4F8E" stopOpacity="0.68" /><stop offset="0.94" stopColor="#F28C54" stopOpacity="0.42" /><stop offset="1" stopColor="#FFB36B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}c`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r={SUN.r + 100}><stop offset={(SUN.r / (SUN.r + 100)).toFixed(3)} stopColor="#FFFDF4" /><stop offset="0.55" stopColor="#FFE9B8" stopOpacity="0.85" /><stop offset="0.75" stopColor="#B9CCFF" stopOpacity="0.55" /><stop offset="1" stopColor="#8FA8F0" stopOpacity="0.05" /></radialGradient>
        <radialGradient id={`${id}h`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r={SUN.r + 34}><stop offset="0.66" stopColor="#FFF9E6" stopOpacity="0.95" /><stop offset="0.8" stopColor="#FFE3A3" stopOpacity="0.4" /><stop offset="1" stopColor="#FFE3A3" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}m`} gradientUnits="userSpaceOnUse" cx={-20} cy={-24} r={MOON * 1.3}><stop offset="0" stopColor={blend(dark, "#5B6C9C", "#2A3870")} /><stop offset="1" stopColor={blend(dark, "#2C3A66", "#101A44")} /></radialGradient>
        <clipPath id={`${id}mc`}><path d={`M${MOON_SHAPE}Z`} /></clipPath>
        {LAND.map((_, i) => <linearGradient key={i} id={`${id}l${i}`} gradientUnits="userSpaceOnUse" x1={left} x2={right} y1="0" y2="0">{land(i)}</linearGradient>)}
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#FFB45E" stopOpacity="0" /><stop offset="0.55" stopColor="#FF9E55" stopOpacity="0.85" /><stop offset="1" stopColor="#F2605A" /></linearGradient>
      </defs>
      <g transform={page.place}>
        {/* the moon's shadow in the air, with the light of the evening all round it */}
        {Math.abs(shadow) < 1 && <path d={duskShape} fill={`url(#${id}d)`} opacity={Math.min(1, power)} />}
        {corona > 0 && <g opacity={corona.toFixed(3)}>
          <path d={STARS.map((s) => ellipse(s.x, s.y, s.wide * (0.55 + 0.1 * Math.sin(t * 0.09 + s.x)))).join("")} fill="#E9F0FF" />
          {PLANETS.map((p, i) => <path key={i} d={sparkle(p.x, p.y, p.r * (1 + 0.08 * Math.sin(t * 0.13 + i * 2)) * corona)} fill={p.color} />)}
          <circle cx={SUN.x} cy={SUN.y} r={SUN.r + 34} fill={`url(#${id}h)`} />
          {CORONA.map((rays, i) => <path key={i} d={rays.filter((_, q) => !isLite || q % 2 === 0).map((r, q) => rayPath(r, t, q + i * 60)).join("")} fill={`url(#${id}c)`} opacity={[0.34, 0.4, 0.55][i]} />)}
          {STREAMERS.map((s, i) => { const long = s.long * (1 + 0.03 * Math.sin(t * 0.04 + i * 2)); return <g key={i}><path d={streamerPath(s.at, s.wide, long)} fill={`url(#${id}c)`} opacity="0.42" /><path d={streamerPath(s.at, s.wide * 0.55, long * 0.82)} fill={`url(#${id}c)`} opacity="0.5" /></g>; })}
          {/* closed arches under the big streamers */}
          <path d={STREAMERS.flatMap((s) => [0.8, 0.55, 0.32].map((w) => { const r = SUN.r + 3; const a = [s.at - s.wide * w, s.at + s.wide * w].map((q) => `${n1(SUN.x + Math.cos(q) * r)} ${n1(SUN.y + Math.sin(q) * r)}`); const top = r + s.long * 0.62 * w; return `M${a[0]}Q${n1(SUN.x + Math.cos(s.at) * top)} ${n1(SUN.y + Math.sin(s.at) * top)} ${a[1]}`; })).join("")} fill="none" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.62" />
          <circle cx={SUN.x} cy={SUN.y} r={SUN.r + 1} fill="none" stroke="#FF4F78" strokeWidth="3.6" />
          {LOOPS.map((loop, i) => { const high = loop.high * (1 + 0.07 * Math.sin(t * 0.05 + i)); const feet = [-1, 1].map((s) => [SUN.x + Math.cos(loop.at + s * loop.wide) * (SUN.r + 1), SUN.y + Math.sin(loop.at + s * loop.wide) * (SUN.r + 1)]); const tops = [-1.5, 1.5].map((s) => [SUN.x + Math.cos(loop.at + s * loop.wide) * (SUN.r + high * 1.35), SUN.y + Math.sin(loop.at + s * loop.wide) * (SUN.r + high * 1.35)]); const d = `M${n1(feet[0][0])} ${n1(feet[0][1])}C${n1(tops[0][0])} ${n1(tops[0][1])} ${n1(tops[1][0])} ${n1(tops[1][1])} ${n1(feet[1][0])} ${n1(feet[1][1])}`; return <g key={i} fill="none"><path d={d} stroke="#F23D6C" strokeWidth="4" /><path d={d} stroke="#FFB3C4" strokeWidth="1.3" /></g>; })}
        </g>}
        {/* the sun: short rays that shrink with its light, darker edge, spots */}
        {free > 0 && <g>
          <path d={range(24).map((i) => { const a = (i / 24) * 6.2832 + t * 0.002; const from = SUN.r + 9; const wish = from + (i % 2 ? 11 : 20) * (1 + 0.12 * Math.sin(t * 0.08 + i * 1.9)) * glare; const up = -Math.sin(a) > 0.05 ? (SUN.y - ceiling - 4) / -Math.sin(a) : 999; const reach = Math.min(wish, up); const w = i % 2 ? 0.025 : 0.042; return glare > 0.02 && reach > from + 2 ? `M${n1(SUN.x + Math.cos(a - w) * from)} ${n1(SUN.y + Math.sin(a - w) * from)}L${n1(SUN.x + Math.cos(a) * reach)} ${n1(SUN.y + Math.sin(a) * reach)}L${n1(SUN.x + Math.cos(a + w) * from)} ${n1(SUN.y + Math.sin(a + w) * from)}Z` : ""; }).join("")} fill="#FFB52E" stroke="#E58A12" strokeWidth="1.6" />
          <circle cx={SUN.x} cy={SUN.y} r={SUN.r * come} fill={`url(#${id}s)`} stroke={blend(dark, "#D9780F", "#FFE9A8")} strokeWidth="2.6" />
          <g opacity={soft(t, 8, 16)}>
            <path d={GRAINS_OF_SUN} stroke="#FFF1A6" strokeWidth="3.4" fill="none" opacity="0.6" />
            <path d={SPOTS.map(([x, y, r]) => ellipse(SUN.x + x * SUN.r, SUN.y + y * SUN.r, r * SUN.r * 1.7, r * SUN.r * 1.4)).join("")} fill="#F29A1B" /><path d={SPOTS.map(([x, y, r]) => ellipse(SUN.x + x * SUN.r, SUN.y + y * SUN.r, r * SUN.r * 0.8, r * SUN.r * 0.65)).join("")} fill="#8A3F0C" />
          </g>
        </g>}
        <g transform={`translate(${n1(moon.x)} ${n1(moon.y)})`}>
          <path d={`M${MOON_SHAPE}Z`} fill={`url(#${id}m)`} stroke={INK} strokeWidth={n1(2.4 * (1 - dark))} />
          {/* earthshine: the seas can still be seen on the dark side */}
          <g clipPath={`url(#${id}mc)`}>
            <path d={SEAS.map(([x, y, rx, ry]) => ellipse(x * MOON, y * MOON, rx * MOON, ry * MOON)).join("")} fill={blend(dark, "#2B3763", "#0E173C")} opacity="0.75" />
            <path d={TYCHO_RAYS} stroke={blend(dark, "#8B9BC9", "#42528E")} strokeWidth="1.5" opacity="0.6" />
            <path d={CRATERS.map(([x, y, r]) => ellipse(x * MOON, y * MOON, r * MOON)).join("")} fill={blend(dark, "#7D8DBB", "#3A4A86")} /><path d={CRATERS.map(([x, y, r]) => ellipse((x + r * 0.22) * MOON, (y + r * 0.22) * MOON, r * MOON * 0.72)).join("")} fill={blend(dark, "#33416F", "#141F4B")} />
          </g>
        </g>
        <path d={beadsAt(t).map((b) => ellipse(b.x, b.y, 0.05 + 3 * b.light)).join("")} fill="#FFFBE0" stroke="#FFD76A" strokeWidth="1" />
        {/* the land */}
        <g transform={`translate(0 ${n1((1 - grow(t, 0, 36)) * (zoneHigh + 30))})`}>
          <rect x={left - 12} width={right - left + 24} y={lines[0] - 17} height="26" fill={`url(#${id}g)`} opacity={(ramp(dark, 0.55, 1) * 0.95).toFixed(3)} />
          <path d={landPath(page, lines[0], (x) => Math.sin(x * 0.021 + 1) * 6 * k + Math.sin(x * 0.05) * 2.6 * k)} fill={`url(#${id}l0)`} stroke={INK} strokeWidth="2" />
          <path d={range(isShort ? 26 : 60).map((i) => { const x = mix(left, right, pick(i, "ewx")); const y = lines[0] + Math.sin(x * 0.021 + 1) * 6 * k + Math.sin(x * 0.05) * 2.6 * k; const h = mix(5, 10, pick(i, "ewh")) * (0.5 + 0.5 * k); return `M${n1(x - h * 0.34)} ${n1(y + 1)}L${n1(x)} ${n1(y - h)}L${n1(x + h * 0.34)} ${n1(y + 1)}Z`; }).join("")} fill={blend(dark, "#4E8F62", "#1B2755")} />
          <EclipseVillage x={isShort ? 92 : 40} y={lines[1] + 3} k={isShort ? 0.72 : 0.5} dark={darkAt(t, 1)} />
          <path d={landPath(page, lines[1], (x) => Math.sin(x * 0.017 + 4) * 7 * k)} fill={`url(#${id}l1)`} stroke={INK} strokeWidth="2.2" />
          <path d={range(4).map((q) => `M${range(25).map((i) => { const x = mix(left - 8, right + 8, i / 24); return `${n1(x)} ${n1(lines[1] + Math.sin(x * 0.017 + 4) * 7 * k + 7 + q * 6.5 * k + (x - left) * 0.02)}`; }).join("L")}`).join("")} fill="none" stroke={blend(dark, "#67AA5B", "#19254F")} strokeWidth="1.7" />
          <StreetLamp x={isShort ? 132 : 210} y={lines[2] + 1} k={isShort ? 0.86 : 0.6} dark={darkAt(t, 1)} t={t} />
          <path d={landPath(page, lines[2], (x) => Math.sin(x * 0.014 + 2.2) * 6 * k)} fill={`url(#${id}l2)`} stroke={INK} strokeWidth="2.4" />
          <path d={range(isShort ? 44 : 90).map((i) => { const [x, y] = [mix(left, right, pick(i, "egx")), mix(lines[2] + 12 * k, foot, pick(i, "egy"))]; return `M${n1(x - 3)} ${n1(y)}l${n1(1.5 + chill * 0.4)} -5M${n1(x)} ${n1(y)}l${n1(chill * 0.6)} -7M${n1(x + 3)} ${n1(y)}l${n1(-1 + chill * 0.4)} -5`; }).join("")} fill="none" stroke={blend(dark, "#3F8A45", "#0F1838")} strokeWidth="1.5" />
          {/* shadow bands: the thin crescent flickers like a star, its ripples run over the ground */}
          {bands > 0 && <path d={range(9).map((q) => { const x0 = left + ((q * 46 + t * 1.1) % (right - left + 40)) - 20; return `M${range(19).map((i) => { const y = lines[2] + 14 * k + (i / 18) * (foot - lines[2]); return `${n1(x0 - i * 1.7 + Math.sin(y * 0.16 + q * 2 + t * 0.08) * 3)} ${n1(y)}`; }).join("L")}`; }).join("")} fill="none" stroke="#1B2A5C" strokeWidth="3" opacity={(bands * 0.26).toFixed(3)} />}
          <EclipseTree {...tree} k={isShort ? 1.12 : 0.66} dark={darkAt(t, late(tree.x))} t={t} />
          <path d={birds.map((b) => { const [w, h] = [6.5, b.wing * 3.6]; return `M${n1(b.x - w)} ${n1(b.y - 2.5 + h)}Q${n1(b.x - w * 0.4)} ${n1(b.y - 3 - h * 0.4)} ${n1(b.x)} ${n1(b.y)}Q${n1(b.x + w * 0.4)} ${n1(b.y - 3 - h * 0.4)} ${n1(b.x + w)} ${n1(b.y - 2.5 + h)}`; }).join("")} fill="none" stroke={INK} strokeWidth="2.3" />
          <SunTelescope {...scope} k={isShort ? 1.02 : 0.62} dark={darkAt(t, late(scope.x))} t={t} />
          {flowers.map((f, i) => <SleepyFlower key={i} x={f.x} y={f.y} high={f.high} color={f.color} dark={f.dark} shut={EASE.inOut(ramp(f.dark, 0.3, 0.95))} lean={chill * f.high * 0.05} />)}
        </g>
      </g>
    </Full>
  );
};
/** The blaze of the diamond ring lies in front of the object. */
export const EclipseDiamond: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  const { power, x, y } = diamondAt(t);
  if (!isOn || power <= 0) return null;
  return (
    <OnObject size={size} opacity={seen}>
      <defs><radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.3" stopColor="#FFF3C0" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD76A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0" /></radialGradient></defs>
      <circle cx={x} cy={y} r={30 * power} fill={`url(#${id}g)`} />
      <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(t * 0.35)})`}><path d={sparkle(0, 0, 46 * power, 0.06)} fill="#FFFFFF" /><path d={sparkle(0, 0, 26 * power, 0.1)} fill="#FFF3C0" transform="rotate(45)" /></g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ PlanetRings */
const ICE_TONES = [["#FFF3D2", "#E8C583", "#A9793E"], ["#F6E3BE", "#D9A85F", "#8E5F34"], ["#FFFFFF", "#CBDDF7", "#7690C4"]] as const;
const BAND_TONES = ["#FFE9B8", "#EDBB6C", "#B98A66"];
/** An angular chip of ice round 0, 0. */
const chipPoints = (seed: number, r: number, turn: number) => range(6).map((q) => { const a = turn + (q / 6) * Math.PI * 2; const reach = r * mix(0.72, 1.18, pick(seed * 7 + q, "rch")); return [Math.cos(a) * reach, Math.sin(a) * reach * 0.86] as const; });
const chipPath = (x: number, y: number, r: number, seed: number, turn: number) => `M${chipPoints(seed, r, turn).map(([px, py]) => `${n1(x + px)} ${n1(y + py)}`).join("L")}Z`;
const arc = (a: number, from: number, to: number) => (to - from >= Math.PI * 2 - 0.01 ? `M${-a} 0A${a} ${a} 0 0 1 ${a} 0A${a} ${a} 0 0 1 ${-a} 0` : `M${n1(a * Math.cos(from))} ${n1(a * Math.sin(from))}A${a} ${a} 0 ${to - from > Math.PI ? 1 : 0} 1 ${n1(a * Math.cos(to))} ${n1(a * Math.sin(to))}`);

/** The rings: the far half lies behind the planet, the near half in front of the object. */
const Rings: React.FC<{ t: number; id: string; isFront: boolean; count: number }> = ({ t, id, isFront, count }) => {
  const parts = piecesAt(t, count).filter((p) => p.isFront === isFront);
  const chips = (tone: number, isBig: boolean) => parts.filter((p) => p.tone === tone && (p.index < 30) === isBig);
  const done = ramp(t, BREAK + 84, BREAK + 116);
  const little = BREAK_AT + kepler(GAP.a) * (t - BREAK) + 2.2;
  const half = (side: -1 | 1) => `M${range(121).map((i) => { const phi = (isFront ? 0 : Math.PI) + (i / 120) * Math.PI; const a = gapEdge(side, phi, little, done); return `${n1(a * Math.cos(phi))} ${n1(a * Math.sin(phi))}`; }).join("L")}`;
  const moonlet = onRing(GAP.a, little);
  return (
    <g>
      <g transform={RING_SPACE} clipPath={`url(#${id}${isFront ? "f" : "b"})`} fill="none" strokeLinecap="butt">
        {BANDS.map((band) => {
          const { half: open, middle } = spreadAt(band, t);
          // the ends of the arc are thinner than its middle until it closes
          return open > 0 && <g key={band.a} stroke={BAND_TONES[band.tone]} strokeWidth={band.wide + 0.4}>{[1, 0.78, 0.5].map((part, i) => { const reach = Math.min(Math.PI, open * part); return <path key={part} d={arc(band.a, middle - reach, middle + reach)} opacity={(band.strength * [0.34, 0.45, 0.8][i]).toFixed(3)} />; })}</g>;
        })}
        <g opacity={done.toFixed(3)}>
          <path d={[93.3, 145, 151.6, 176.5].map((a) => arc(a, 0, 6.2832)).join("")} stroke={INK} strokeWidth="1.3" />
          <path d={[101.3, 109, 119, 125, 133.5, 139, 160.3].map((a) => arc(a, 0, 6.2832)).join("")} stroke="#8E5F34" strokeWidth="0.8" opacity="0.7" />
          <path d={[116, 123, 131, 136.5, 157.5].map((a) => arc(a, 0, 6.2832)).join("")} stroke="#FFF9E6" strokeWidth="1.1" opacity="0.85" />
          <path d={half(-1) + half(1)} stroke={INK} strokeWidth="1" />
        </g>
        {/* the planet's shadow lies on the far side of the rings */}
        {!isFront && <path d={`M${n1(80 * Math.cos(-0.72))} ${n1(80 * Math.sin(-0.72))}L${n1(178 * Math.cos(-0.72))} ${n1(178 * Math.sin(-0.72))}L${n1(178 * Math.cos(-1.35))} ${n1(178 * Math.sin(-1.35))}L${n1(80 * Math.cos(-1.35))} ${n1(80 * Math.sin(-1.35))}Z`} fill="#121B40" opacity={(0.62 * ramp(t, BREAK + 40, BREAK + 90)).toFixed(3)} />}
      </g>
      {[0, 1, 2].map((tone) => { const small = chips(tone, false); return <g key={tone}>
        <path d={small.map((p) => chipPath(p.x, p.y + p.size * 0.35, p.size, p.index, p.turn)).join("")} fill={ICE_TONES[tone][2]} />
        <path d={small.map((p) => chipPath(p.x, p.y, p.size * 0.92, p.index, p.turn)).join("")} fill={ICE_TONES[tone][0]} />
      </g>; })}
      {[0, 1, 2].map((tone) => { const big = chips(tone, true); return <g key={tone}>
        <path d={big.map((p) => chipPath(p.x, p.y, p.size, p.index, p.turn)).join("")} fill={ICE_TONES[tone][1]} stroke={INK} strokeWidth="2" />
        <path d={big.map((p) => chipPath(p.x - p.size * 0.16, p.y - p.size * 0.2, p.size * 0.6, p.index, p.turn)).join("")} fill={ICE_TONES[tone][0]} />
        <path d={big.map((p) => { const q = chipPoints(p.index, p.size, p.turn); return `M${n1(p.x)} ${n1(p.y)}L${n1(p.x + q[1][0] * 0.9)} ${n1(p.y + q[1][1] * 0.9)}M${n1(p.x)} ${n1(p.y)}L${n1(p.x + q[3][0] * 0.9)} ${n1(p.y + q[3][1] * 0.9)}`; }).join("")} fill="none" stroke={ICE_TONES[tone][2]} strokeWidth="0.9" />
      </g>; })}
      {done > 0 && moonlet.isFront === isFront && <g opacity={done.toFixed(3)}><circle cx={n1(moonlet.x)} cy={n1(moonlet.y)} r="4.2" fill="#8FA3D4" stroke={INK} strokeWidth="1.8" /><circle cx={n1(moonlet.x - 1.1)} cy={n1(moonlet.y - 1.3)} r="1.7" fill="#E6EEFF" /></g>}
    </g>
  );
};
/** The icy moon: the tides pull it long, cracks open, water shines through. */
const FallingMoon: React.FC<{ t: number; isFront: boolean }> = ({ t, isFront }) => {
  const m = fallingMoonAt(t);
  if (t > BREAK + 18 || m.isFront !== isFront) return null;
  const toPlanet = (Math.atan2(PLANET.y - m.y, PLANET.x - m.x) * 180) / Math.PI;
  const r = 19 * mix(0.78, 1.06, ramp(Math.sin(m.phi), -1, 1)) * grow(t, 2, 32);
  const crack = range(5).map((i) => { const a = i * 1.26 + 0.4; const reach = r * 0.95 * ramp(m.pull, 0.12 + i * 0.1, 0.5 + i * 0.1); return reach > 0.5 ? `M0 0L${n1(Math.cos(a + 0.3) * reach * 0.45)} ${n1(Math.sin(a + 0.3) * reach * 0.45)}L${n1(Math.cos(a) * reach * 0.7)} ${n1(Math.sin(a) * reach * 0.7)}L${n1(Math.cos(a + 0.2) * reach)} ${n1(Math.sin(a + 0.2) * reach)}` : ""; }).join("");
  return (
    <g opacity={(1 - soft(t, BREAK, 18)).toFixed(3)} transform={`translate(${n1(m.x)} ${n1(m.y)}) rotate(${n1(toPlanet)}) scale(${(1 + 0.42 * m.pull).toFixed(3)} ${(1 - 0.2 * m.pull).toFixed(3)})`}>
      {/* vapour streams off along the orbit */}
      {range(9).map((i) => { const k = ((t * 0.026 + i / 9) % 1); return <circle key={i} cx={n1(mix(0, 14, pick(i, "rvx")) * (i % 2 ? -1 : 1))} cy={n1((r + k * 26) * 1)} r={n1(mix(3.6, 0.6, k))} fill="#BFD6FF" opacity={(m.pull * (1 - k) * Math.min(1, k * 6)).toFixed(3)} />; })}
      <circle r={r} fill="#C9DAF6" stroke={INK} strokeWidth="2.4" />
      <path d={`M${n1(-r * 0.2)} ${n1(-r * 0.98)}A${r} ${r} 0 0 0 ${n1(-r * 0.2)} ${n1(r * 0.98)}A${n1(r * 1.5)} ${n1(r * 1.5)} 0 0 1 ${n1(-r * 0.2)} ${n1(-r * 0.98)}Z`} fill="#7F98CF" />
      <path d={ellipse(r * 0.4, -r * 0.4, r * 0.24, r * 0.2) + ellipse(r * 0.1, r * 0.46, r * 0.17) + ellipse(-r * 0.45, -r * 0.2, r * 0.14) + ellipse(r * 0.62, r * 0.2, r * 0.11)} fill="#9DB4E2" /><path d={ellipse(r * 0.45, -r * 0.35, r * 0.17, r * 0.14) + ellipse(r * 0.13, r * 0.5, r * 0.11)} fill="#F4F8FF" />
      <path d={crack} fill="none" stroke={INK} strokeWidth="3" /><path d={crack} fill="none" stroke="#3FE0E8" strokeWidth="1.3" />
    </g>
  );
};
/** Weather bands of the planet: edge above, edge below (parts of its radius), colour. */
const ZONES = [[-1, -0.78, "#2B4FA8"], [-0.78, -0.62, "#5E8FE6"], [-0.62, -0.42, "#3A66C4"], [-0.42, -0.16, "#7FB0F4"], [-0.16, 0.1, "#B4D6FF"], [0.1, 0.26, "#4C7ED8"], [0.26, 0.5, "#6E9FEE"], [0.5, 0.68, "#345DBB"], [0.68, 1, "#24459A"]] as const;
const Planet: React.FC<{ t: number; id: string; grow: number }> = ({ t, id, grow }) => {
  const { x, y, r } = PLANET;
  // a latitude is an ellipse seen from above: its near side hangs down
  const edge = (lat: number, seed: number, back = false) => { const pts = range(25).map((i) => { const a = (back ? 24 - i : i) / 24; const px = Math.cos(Math.PI * (1 - a)); const wide = Math.sqrt(Math.max(0, 1 - lat * lat)); const wave = Math.sin(a * 19 + t * 0.035 * (1 + (seed % 3) * 0.4) + seed * 2) * 0.014 + Math.sin(a * 43 - t * 0.05 + seed) * 0.006; return `${n1(px * wide * r)} ${n1((lat * 0.92 + Math.sqrt(1 - px * px) * wide * 0.3 - 0.06 + wave) * r)}`; }); return pts.join("L"); };
  const storm = ((t * 0.0035 + 0.3) % 1.4) - 0.2;
  const shadow = ramp(t, BREAK + 50, BREAK + 100);
  return (
    <g transform={`translate(${x} ${y}) rotate(-11.5) scale(${grow.toFixed(3)})`}>
      <circle r={r + 9} fill="#8DB9FA" opacity="0.28" /><circle r={r + 4.5} fill="#6FA3F7" opacity="0.5" />
      <g clipPath={`url(#${id}p)`}>
        <circle r={r} fill="#24459A" />
        {ZONES.map(([from, to, color], i) => <path key={color} d={`M${edge(from, i)}L${edge(to, i + 1, true)}Z`} fill={color} stroke={color} strokeWidth="0.6" />)}
        <path d={range(22).map((i) => { const lat = mix(-0.8, 0.75, pick(i, "rzy")); const a = (pick(i, "rzx") + t * 0.0018 * mix(0.6, 1.5, pick(i, "rzs"))) % 1; const px = (a * 2 - 1) * 1.05; const wide = Math.sqrt(1 - lat * lat); return Math.abs(px) < 0.95 ? `M${n1(px * wide * r)} ${n1((lat * 0.92 + Math.sqrt(1 - px * px) * wide * 0.3 - 0.06) * r)}q6 2.5 ${n1(mix(9, 20, pick(i, "rzl")))} 1.5` : ""; }).join("")} fill="none" stroke="#E4F0FF" strokeWidth="2" opacity="0.6" />
        <g transform={`translate(${n1((storm * 2 - 1) * r * 0.9)} ${n1(r * 0.5)}) scale(${n1(Math.sqrt(Math.max(0.05, 1 - (storm * 2 - 1) ** 2)))} 1)`}><ellipse rx="14" ry="7.5" fill="#1B377F" /><ellipse rx="10.5" ry="5" fill="#F28C54" /><path d={`M-7 0a7 3.4 0 1 1 7 3.400a4.5 2.2 0 1 1 3 -3.4`} fill="none" stroke="#FFD9A8" strokeWidth="1.5" /></g>
        {/* shadows of the rings on the clouds, and the night side */}
        <g fill="none" stroke="#132454" opacity={(0.55 * shadow).toFixed(3)}><path d={`M${-r} -16Q0 ${-r * 0.62} ${r} -16`} strokeWidth="9" /><path d={`M${-r} -32Q0 ${-r * 0.9} ${r} -32`} strokeWidth="4" /></g>
        <path d={`M${n1(r * 0.36)} ${-r * 1.1}Q${n1(r * 1.05)} ${n1(-r * 0.1)} ${n1(-r * 0.2)} ${n1(r * 1.1)}H${r * 1.2}V${-r * 1.1}Z`} fill="#0C1538" opacity="0.62" />
        <path d={`M${n1(r * 0.66)} ${-r * 1.1}Q${n1(r * 1.2)} ${n1(r * 0.05)} ${n1(r * 0.16)} ${n1(r * 1.1)}H${r * 1.2}V${-r * 1.1}Z`} fill="#070D26" opacity="0.72" />
        <path d={`M${n1(-r * 0.93)} ${n1(-r * 0.24)}A${n1(r * 0.96)} ${n1(r * 0.96)} 0 0 1 ${n1(-r * 0.24)} ${n1(-r * 0.93)}`} fill="none" stroke="#EAF4FF" strokeWidth="3.6" opacity="0.75" />
      </g>
      <circle r={r} fill="none" stroke={INK} strokeWidth="2.8" />
    </g>
  );
};
/** A lander on the ice; its dish follows the moon and then the rings. */
const Lander: React.FC<{ x: number; y: number; k: number; t: number; aim: number }> = ({ x, y, k, t, aim }) => {
  const down = ramp(t, 14, 64);
  const high = (1 - EASE.camera(down)) * 60; // braked fall
  const legs = 1 - 0.14 * swell((t - 54) / 40); // the legs give a little, once
  const lit = soft(Math.sin(t * 0.08), -0.5, 1.3);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="2">
      <path d={ellipse(0, 4, 34 * (1 - high / 130), 6 * (1 - high / 130))} fill="#22316B" stroke="none" opacity="0.5" />
      {t > 40 && <path d={range(10).map((i) => { const k2 = ramp(t, 44 + i, 84 + i); const side = i % 2 ? 1 : -1; return k2 > 0 && k2 < 1 ? ellipse(side * (10 + k2 * mix(24, 52, pick(i, "rld"))), 2 - Math.sin(k2 * Math.PI) * mix(4, 13, pick(i, "rle")), (5 * (1 - k2) + 1) * Math.min(1, k2 * 6, (1 - k2) * 5)) : ""; }).join("")} fill="#EFF5FF" strokeWidth="1.2" />}
      <g transform={`translate(0 ${n1(-high)})`}>
        {high > 0.05 && <path d={`M-7 -15L${n1(Math.sin(t * 0.21) * 1.5)} ${n1(-15 + (13 + high * 0.22 + Math.sin(t * 0.3) * 1.5) * Math.min(1, high / 8))}L7 -15Z`} fill="#6FD9F5" strokeWidth="1.3" />}
        <g transform={`translate(0 ${n1((1 - legs) * 14)})`}>
          <path d={`M-13 -22L${n1(-27 / legs)} ${n1(1 - (1 - legs) * 14)}M13 -22L${n1(27 / legs)} ${n1(1 - (1 - legs) * 14)}M-9 -18L-24 -8M9 -18L24 -8`} strokeWidth="5" /><path d={`M-13 -22L${n1(-27 / legs)} ${n1(1 - (1 - legs) * 14)}M13 -22L${n1(27 / legs)} ${n1(1 - (1 - legs) * 14)}`} stroke="#D9E1F0" strokeWidth="1.8" />
          <path d={`M${n1(-33 / legs)} ${n1(2 - (1 - legs) * 14)}h12M${n1(21 / legs)} ${n1(2 - (1 - legs) * 14)}h12`} strokeWidth="3.6" />
          <path d="M-8 -20L-6 -13H6L8 -20Z" fill="#4A5878" />
          <path d="M-17 -20L-20 -32L-12 -40H12L20 -32L17 -20Z" fill="#F5B52A" /><path d="M-20 -32L-9 -31L-12 -40M-9 -31L-6 -20M-9 -31L8 -32L12 -40M8 -32L20 -32M8 -32L6 -20" fill="none" strokeWidth="1" opacity="0.6" /><path d="M-9 -31L-12 -40H12L8 -32Z" fill="#FFE07A" strokeWidth="1" /><path d="M8 -32L20 -32L17 -20H6Z" fill="#C97F16" strokeWidth="1" />
          <path d="M-11 -40V-51H8V-40Z" fill="#F3F6FC" /><path d="M2 -40V-51H8V-40Z" fill="#B7C3DC" strokeWidth="1.2" /><circle cx="-4.5" cy="-45.5" r="3.2" fill="#1B2A5C" /><circle cx="-5.3" cy="-46.4" r="1" fill="#9CC4FF" stroke="none" />
          {/* solar wings unfold after the touch-down */}
          {[-1, 1].map((side) => { const open = grow(t, 70, 42); return <g key={side} transform={`translate(${side * 20} -33) scale(${n1(side * Math.max(0.08, open))} 1)`}><path d="M0 0H4M4 -7L26 -11V3L4 7Z" fill="#2E6BE0" strokeWidth="1.7" /><path d="M11.3 -8.300V5.700M18.6 -9.700V4.300M4 0L26 -4" strokeWidth="0.9" stroke="#BFD6FF" /></g>; })}
          <path d="M5 -51V-63" strokeWidth="2.4" /><g transform={`translate(5 -65) rotate(${n1(aim)})`}><path d="M-2 -11Q8 0 -2 11Q-10 0 -2 -11Z" fill="#FFFFFF" /><path d="M-2 -11Q3 0 -2 11" fill="none" strokeWidth="1.2" /><path d="M1 0H10" strokeWidth="1.6" /><circle cx="10.5" r="1.9" fill="#DD1F26" strokeWidth="1.2" /></g>
          <path d="M-8 -51V-60" strokeWidth="1.5" /><circle cx="-8" cy="-61.5" r="2.3" fill={blend(lit, "#7A2230", "#FF4B4B")} strokeWidth="1.2" />
        </g>
      </g>
    </g>
  );
};
/** Crests from side to side: [place across 0..1, height]. */
const ICE_RIDGES = [{ deep: 0.13, count: 15, high: 15, color: "#B9CDF4", shade: "#8FA9E2" }, { deep: 0.33, count: 11, high: 17, color: "#8FA8E4", shade: "#6B86CF" }, { deep: 0.56, count: 8, high: 15, color: "#6C85D0", shade: "#4F67B6" }].map((ridge, i) => ({ ...ridge, peaks: range(ridge.count * 2 + 1).map((q) => [(q + (pick(q + i * 50, "ipx") - 0.5) * 0.7) / (ridge.count * 2), (q % 2 ? mix(0.35, 1, pick(q + i * 50, "ipy")) : mix(-0.3, 0.15, pick(q + i * 50, "ipy"))) * ridge.high] as const) }));
const ICE_CRATERS = range(15).map((i) => ({ x: (i + 0.2 + pick(i, "rcx") * 0.6) / 15, deep: ((i * 0.618) % 1), r: mix(5, 17, pick(i, "rcr") ** 1.6) }));

/** An icy moon sinks towards a planet behind the object, is torn apart and spreads into rings; seen from another moon, where a lander watches. */
export const RingsSky: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.95);
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = isShort ? 1 : 0.55;
  const middle = (left + right) / 2;
  const half = (right - left) / 2;
  const high = foot - near;
  // a small world: its horizon is round
  const horizon = (x: number) => near + high * 0.3 + ((x - middle) / half) ** 2 * high * (isShort ? 0.17 : 0.24) + (Math.sin(x * 0.09) * 1.7 + Math.sin(x * 0.23 + 1) * 1) * k;
  const edge = `M${range(61).map((i) => { const x = mix(left - 14, right + 14, i / 60); return `${n1(x)} ${n1(horizon(x))}`; }).join("L")}`;
  const ground = `${edge}V${n1(foot + 20)}H${n1(left - 14)}Z`;
  const at = (across: number, deep: number) => { const x = mix(left, right, across); return { x, y: mix(horizon(x) + 9 * k, foot + 4, deep), k: mix(0.5, 1.1, deep) * k }; };
  const vents = (isShort ? [0.1, 0.27, 0.93] : [0.05, 0.13, 0.9, 0.97]).map((across) => ({ x: mix(left, right, across), y: horizon(mix(left, right, across)) + 3, high: (near - 2 + high * 0.3 - near) * 1.05 }));
  const lander = at(isShort ? 0.64 : 0.76, 0.5);
  const m = fallingMoonAt(t);
  const target = t < BREAK ? m : { x: PLANET.x, y: PLANET.y };
  const aim = (Math.atan2(target.y - lander.y + 65 * k, target.x - lander.x) * 180) / Math.PI;
  const seenAim = t < BREAK ? aim : mix((Math.atan2(fallingMoonAt(BREAK).y - lander.y, fallingMoonAt(BREAK).x - lander.x) * 180) / Math.PI, aim, EASE.inOut(ramp(t, BREAK + 10, BREAK + 50)));
  const come = grow(t, 0, 39);
  return (
    <Full opacity={seen}>
      <defs>
        <clipPath id={`${id}p`}><circle r={PLANET.r} /></clipPath><clipPath id={`${id}b`}><rect x="-190" y="-190" width="380" height="190" /></clipPath><clipPath id={`${id}g`}><path d={ground} /></clipPath>
        <linearGradient id={`${id}i`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near + high * 0.25} y2={foot}><stop offset="0" stopColor="#DCE8FC" /><stop offset="0.35" stopColor="#A5BCEA" /><stop offset="1" stopColor="#5268B4" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <Rings t={t} id={id} isFront={false} count={isLite ? PIECES / 2 : Math.round(PIECES * Math.min(1, power))} />
        <FallingMoon t={t} isFront={false} />
        <Planet t={t} id={id} grow={grow(t, 0, 32)} />
        <g transform={`translate(0 ${n1((1 - come) * (high + 30))})`}>
          {vents.map((v, i) => <g key={i}>
            {range(8).map((q) => { const s = (t * 0.017 + q / 8 + i * 0.3) % 1; return <circle key={q} cx={n1(v.x + Math.sin(q * 2.4 + i) * s * 5 * k)} cy={n1(v.y - v.high * s ** 0.75)} r={n1((2 + s * 9) * (0.5 + 0.5 * k))} fill={q % 2 ? "#BFD5FF" : "#96B8FA"} opacity={(0.75 * (1 - s) ** 0.8).toFixed(3)} />; })}
            <path d={`M${n1(v.x - 1.6 * k)} ${n1(v.y)}L${n1(v.x)} ${n1(v.y - v.high * 0.62)}L${n1(v.x + 1.6 * k)} ${n1(v.y)}Z`} fill="#FFFFFF" />
            <path d={range(isLite ? 10 : 26).map((q) => { const g = geyserAt(q + i * 40, t, v.high); return ellipse(v.x + g.side, v.y - g.up, g.size * 0.7 * (0.6 + k * 0.4)); }).join("")} fill="#3F6FD8" />
          </g>)}
          <path d={ground} fill={`url(#${id}i)`} stroke={INK} strokeWidth="2.6" />
          <g clipPath={`url(#${id}g)`}>
            <path d={`${edge}`} fill="none" stroke="#FFFFFF" strokeWidth="2.6" transform="translate(0 2.6)" opacity="0.9" />
            {/* ridges of ice one behind the other, each with a lit crest */}
            {ICE_RIDGES.map((ridge, i) => { const crest = ridge.peaks.map(([px, py]) => { const x = mix(left - 14, right + 14, px); return [x, horizon(x) + high * ridge.deep - py * k * (isShort ? 1 : 0.8)] as const; }); return <g key={i}>
              <path d={`M${joined(crest)}V${n1(foot + 20)}H${n1(left - 14)}Z`} fill={ridge.color} stroke={INK} strokeWidth="1.8" />
              <path d={crest.slice(1).map(([px, py], q) => { const [ox, oy] = crest[q]; return py < oy ? "" : `M${n1(ox)} ${n1(oy)}L${n1(px)} ${n1(py)}L${n1(mix(ox, px, 0.62))} ${n1(py + 7 * k)}Z`; }).join("")} fill={ridge.shade} />
              <path d={`M${joined(crest)}`} fill="none" stroke="#FFFFFF" strokeWidth={1.8 * k} transform={`translate(0 ${n1(2.2 * k)})`} opacity="0.85" />
            </g>; })}
            {/* warm cracks, from which the water comes */}
            {[0.42, 0.86].map((deep, i) => { const d = `M${range(21).map((q) => { const x = mix(left - 10, right + 10, q / 20); return `${n1(x)} ${n1(mix(horizon(x), foot, deep) + (Math.sin(x * 0.045 + i * 2) * 6 + (pick(q + i * 30, "rkc") - 0.5) * 7) * k)}`; }).join("L")}${[4, 9, 15].map((q) => { const x = mix(left - 10, right + 10, (q + i) / 20); const y = mix(horizon(x), foot, deep) + Math.sin(x * 0.045 + i * 2) * 6 * k; return `M${n1(x)} ${n1(y)}l${n1(9 * k)} ${n1(8 * k)}l${n1(2 * k)} ${n1(9 * k)}`; }).join("")}`; return <g key={deep} fill="none"><path d={d} stroke="#34478F" strokeWidth={n1((3 + i) * k + 0.6)} /><path d={d} stroke="#43D9E6" strokeWidth={n1((1.2 + i * 0.4) * k + 0.4)} opacity={(0.7 + 0.3 * Math.sin(t * 0.06 + i * 2)).toFixed(3)} /></g>; })}
            {ICE_CRATERS.map((c, i) => { const p = at(c.x, c.deep); const r = c.r * p.k; return <g key={i}><path d={ellipse(p.x, p.y, r * 1.18, r * 0.5)} fill="#E9F1FF" /><path d={ellipse(p.x, p.y, r, r * 0.38)} fill="#3B4E9B" stroke={INK} strokeWidth="1.3" /><path d={ellipse(p.x + r * 0.14, p.y + r * 0.1, r * 0.76, r * 0.25)} fill="#8FA7E0" /></g>; })}
            <path d={range(isShort ? 40 : 80).map((i) => { const p = at(pick(i, "rsx"), pick(i, "rsy")); const r = mix(1, 3.2, pick(i, "rsr") ** 2) * p.k; return chipPath(p.x, p.y, r, i + 300, i); }).join("")} fill="#F4F8FF" stroke={INK} strokeWidth="1" />
          </g>
          {HITS.map((hit, i) => { const p = at(hit.x, hit.deep); const fall = ramp(t, hit.at - 38, hit.at); const r = 13 * hit.size * p.k; const age = t - hit.at; const [fx0, fy0] = [p.x + 74 * k, p.y - 160 * k]; return <g key={i}>
            {age >= 0 && <g opacity={soft(age, 0, 14)}><path d={range(11).map((q) => { const a = (q / 11) * 6.2832; const long = r * mix(1.5, 2.7, pick(q + i * 20, "rhl")) * EASE.inOut(ramp(age, 0, 34)); return `M${n1(p.x + Math.cos(a) * r)} ${n1(p.y + Math.sin(a) * r * 0.4)}L${n1(p.x + Math.cos(a) * long)} ${n1(p.y + Math.sin(a) * long * 0.4)}`; }).join("")} stroke="#FFFFFF" strokeWidth={2.2 * p.k} fill="none" /><path d={ellipse(p.x, p.y, r, r * 0.38)} fill="#2C3E88" stroke={INK} strokeWidth="1.7" /><path d={ellipse(p.x, p.y + r * 0.08, r * 0.6, r * 0.18)} fill="#43D9E6" opacity={(1 - ramp(age, 20, 90)).toFixed(3)} /></g>}
            {age >= 0 && age < 90 && <path d={range(13).map((q) => { const g = age / mix(48, 90, pick(q + i * 20, "rhg")); if (g >= 1) return ""; const side = (pick(q + i * 20, "rhs") - 0.5) * 110 * p.k; return chipPath(p.x + side * g, p.y - 4 * g * (1 - g) * mix(22, 62, pick(q + i * 20, "rhh")) * p.k, mix(1.3, 3.4, pick(q, "rhr")) * p.k * Math.min(1, g * 8, (1 - g) * 6), q, age * 0.08 + q); }).join("")} fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />}
            {fall > 0 && fall < 1 && <path d={chipPath(mix(fx0, p.x, fall), mix(fy0, p.y, fall * fall), 5 * hit.size * k * soft(fall, 0, 0.35), i, t * 0.09)} fill="#FFF3D2" stroke={INK} strokeWidth="1.7" />}
          </g>; })}
          <Lander {...lander} k={(isShort ? 1.05 : 0.62)} t={t} aim={seenAim} />
        </g>
      </g>
    </Full>
  );
};
/** The near half of the rings, and the moon when it passes on this side of the object. */
export const RingsFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.95);
  if (!isOn) return null;
  const burst = t - BREAK;
  const at = onRing(ROCHE, BREAK_AT + kepler(ROCHE) * burst);
  return (
    <OnObject size={size} opacity={seen}>
      <defs><clipPath id={`${id}f`}><rect x="-190" y="0" width="380" height="190" /></clipPath></defs>
      <Rings t={t} id={id} isFront count={isLite ? PIECES / 2 : Math.round(PIECES * Math.min(1, power))} />
      <FallingMoon t={t} isFront />
      {burst > -8 && burst < 60 && <g transform={`translate(${n1(at.x)} ${n1(at.y)})`} opacity={(soft(burst, -8, 14) * (1 - soft(burst, 18, 42))).toFixed(3)}>
        <path d={range(12).map((i) => { const a = (i / 12) * 6.2832 + 0.2; const k = EASE.inOut(ramp(burst, -8, 50)); const [from, to] = [14 + k * 20, 18 + k * mix(24, 46, pick(i, "rbl"))]; return `M${n1(Math.cos(a) * from)} ${n1(Math.sin(a) * from * 0.75)}L${n1(Math.cos(a) * to)} ${n1(Math.sin(a) * to * 0.75)}`; }).join("")} stroke={INK} strokeWidth="2.4" fill="none" />
        <path d={range(9).map((i) => { const a = i * 0.7 + 0.3; const k = EASE.inOut(ramp(burst, -8, 56)); const d = k * mix(12, 30, pick(i, "rbd")); return ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.7, mix(7, 13, pick(i, "rbr")) * (0.5 + 0.6 * k)); }).join("")} fill="#D6E4FC" opacity="0.8" />
      </g>}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ StarWarp */
const BLADES = 11;
/** The blades of the iris: every edge touches the round opening, the whole ring turns while it opens. */
const irisBlades = (open: number) => {
  const [hole, edge] = [PORT.r * open * 1.02, PORT.r + 3];
  const turn = 0.5 + open * 1.5;
  const step = (Math.PI * 2) / BLADES;
  const spot = (r: number, a: number) => `${n1(PORT.x + Math.cos(a) * r)} ${n1(PORT.y + Math.sin(a) * r)}`;
  const corner = (i: number) => spot(hole / Math.cos(step / 2), turn + (i + 0.5) * step);
  const reach = (i: number) => turn + i * step + Math.acos(Math.min(1, hole / edge));
  return open >= 0.985 ? [] : range(BLADES).map((i) => ({ d: `M${corner(i - 1)}L${spot(edge, reach(i))}A${edge} ${edge} 0 0 1 ${spot(edge, reach(i + 1))}L${corner(i)}Z`, seam: `M${corner(i - 1)}L${spot(edge, reach(i))}` }));
};
const dial = (r: number, share: number) => { const a = ((-215 + share * 250) * Math.PI) / 180; return `${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`; };
const dialArc = (r: number, from: number, to: number) => `M${dial(r, from)}A${r} ${r} 0 ${(to - from) * 250 > 180 ? 1 : 0} 1 ${dial(r, to)}`;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;

/** Speed as a share of the speed of light: the needle follows the push softly and never reaches 1. */
const SpeedDial: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const speed = speedAt(t - 2);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
      <circle cy="3" r="47" fill={INK} opacity="0.45" stroke="none" /><circle r="46" fill="#C9D4EA" /><path d="M-43 -9A44 44 0 0 1 38 -21" fill="none" stroke="#FFFFFF" strokeWidth="2.6" /><circle r="40" fill="#0E1738" />
      <g fill="none" strokeLinecap="butt" strokeWidth="5.5"><path d={dialArc(34, 0, 0.6)} stroke="#2FA866" /><path d={dialArc(34, 0.6, 0.85)} stroke="#FFC53D" /><path d={dialArc(34, 0.85, 1)} stroke="#E8433A" /></g>
      <path d={range(21).map((i) => `M${dial(37, i / 20)}L${dial(i % 4 ? 33 : 29, i / 20)}`).join("")} stroke="#FFFFFF" strokeWidth="1.3" />
      <g {...LETTERS} fill="#E8EEFC" fontSize="8.5">{["0", ".2", ".4", ".6", ".8", "1"].map((label, i) => { const [lx, ly] = dial(22.5, i / 5).split(" ").map(Number); return <text key={label} x={n1(lx)} y={n1(ly + 3)}>{label}</text>; })}</g>
      <text {...LETTERS} y="25" fill="#FFC53D" fontSize="13">× c</text>
      <g transform={`rotate(${n1(-215 + speed * 250)})`}><path d="M-9 0L-5 -2.600L31 0L-5 2.600Z" fill="#FF5B4D" strokeWidth="1.2" /></g><circle r="4.6" fill="#C9D4EA" strokeWidth="1.6" />
      <path d="M-30 -20A36 36 0 0 1 6 -35.500Q-14 -24 -30 -20Z" fill="#FFFFFF" stroke="none" opacity="0.13" />
      {range(4).map((i) => { const a = i * 1.571 + 0.785; return <circle key={i} cx={n1(Math.cos(a) * 43)} cy={n1(Math.sin(a) * 43)} r="1.5" fill="#7E8BA6" strokeWidth="0.9" />; })}
    </g>
  );
};
/** The map of the way: a dotted course, the ship on it, the goal that answers when it is reached. */
const CourseScreen: React.FC<{ x: number; y: number; k: number; t: number; done: number }> = ({ x, y, k, t, done }) => {
  const at = (q: number) => [(1 - q) ** 2 * -21 + 2 * q * (1 - q) * 2 + q * q * 17, (1 - q) ** 2 * 15 + 2 * q * (1 - q) * 20 + q * q * -14] as const;
  const [sx, sy] = at(done * 0.8);
  const [ax, ay] = at(done * 0.8 + 0.05);
  const there = springAt(t, STOP + 6);
  const ping = ((t - STOP - 6) % 45) / 45;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
      <circle cy="3" r="38" fill={INK} opacity="0.45" stroke="none" /><circle r="37" fill="#C9D4EA" /><path d="M-34 -8A35 35 0 0 1 30 -18" fill="none" stroke="#FFFFFF" strokeWidth="2.4" /><circle r="31.5" fill="#0B3B4A" />
      <path d={`${ellipse(0, 0, 21)}${ellipse(0, 0, 10.5)}M-31 0H31M0 -31V31`} fill="none" stroke="#1F7F86" strokeWidth="0.9" />
      <path d={`M0 0L${n1(Math.cos(t * 0.05) * 30.5)} ${n1(Math.sin(t * 0.05) * 30.5)}A30.5 30.5 0 0 0 ${n1(Math.cos(t * 0.05 - 0.6) * 30.5)} ${n1(Math.sin(t * 0.05 - 0.6) * 30.5)}Z`} fill="#38D6C4" stroke="none" opacity="0.22" />
      <path d={range(15).map((i) => { const [px, py] = at(i / 14); return `M${n1(px)} ${n1(py)}h.01`; }).join("")} stroke="#BFF5EA" strokeWidth="2" />
      <path d={`M${range(13).map((i) => at((i / 12) * done * 0.8).map(n1).join(" ")).join("L")}`} fill="none" stroke="#FFC53D" strokeWidth="2.6" />
      <circle cx="-21" cy="15" r="3" fill="#FFFFFF" strokeWidth="1" />
      {there > 0 && ping >= 0 && <circle cx="17" cy="-14" r={n1(5 + ping * 13)} fill="none" stroke="#7CF29A" strokeWidth="1.6" opacity={(swell(ping) * there).toFixed(3)} />}
      <circle cx="17" cy="-14" r={n1(5 + there * 2.5)} fill={blend(there, "#4C8DF0", "#2FA866")} strokeWidth="1.2" />{there > 0.2 && <path opacity={ramp(there, 0.2, 0.9)} d="M13.5 -14L16.3 -11L21 -17" fill="none" stroke="#FFFFFF" strokeWidth="2" />}
      <path d="M5.5 0L-4 -3.800L-1.8 0L-4 3.800Z" transform={`translate(${n1(sx)} ${n1(sy)}) rotate(${n1((Math.atan2(ay - sy, ax - sx) * 180) / Math.PI)})`} fill="#FFFFFF" strokeWidth="1.1" />
      <path d="M-24 -15A28 28 0 0 1 2 -28Q-12 -20 -24 -15Z" fill="#FFFFFF" stroke="none" opacity="0.16" />
    </g>
  );
};
/** The lever that starts the engine: pushed forward, held, pulled back. */
const ThrustLever: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const on = springAt(t, GO - 14) - springAt(t, BRAKE - 12);
  const lift = mix(-16, 17, on);
  const light = blend(Math.max(0, Math.min(1, on)), "#43507F", "#FFB52E");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
      <path d="M-21 -36Q-21 -41 -16 -41H16Q21 -41 21 -36V34Q21 39 16 39H-16Q-21 39 -21 34Z" fill="#31457F" /><path d="M-17 -37H15" stroke="#7F9BE0" strokeWidth="2" />
      <path d="M-4 -30H4V29H-4Z" fill="#080E24" strokeWidth="1.5" />
      <path d="M-15 -25H-9M-15 -11H-11M-15 3H-11M-15 17H-9M9 -25H15M11 -11H15M11 3H15M9 17H15" stroke="#E8EEFC" strokeWidth="1.7" />
      {[-16, 0, 16].map((lx, i) => <circle key={lx} cx={lx * 0.86} cy="33.5" r="2.3" fill={blend(ramp(on, 0.1 + i * 0.25, 0.4 + i * 0.25), "#1A2550", light)} strokeWidth="1" />)}
      <path d={`M-3.2 0L-4.5 ${n1(-lift)}H4.500L3.2 0Z`} fill="#9FB0D2" />
      <g transform={`translate(0 ${n1(-lift)})`}><path d="M-15 5Q-15 10 -9 10H9Q15 10 15 5V-3H-15Z" fill="#8E1B1B" /><rect x="-15" y="-9" width="30" height="13" rx="6" fill="#E8433A" /><path d="M-10 -5.500H7" stroke="#FFB0A6" strokeWidth="2.4" /></g>
    </g>
  );
};
/** A glass of coffee on the panel: its surface leans with the push, and when the engine stops the coffee floats away. */
const CoffeeGlass: React.FC<{ x: number; y: number; k: number; t: number; rise: number }> = ({ x, y, k, t, rise }) => {
  const lean = Math.max(-0.55, Math.min(0.55, pushAt(t - 2) * 0.42));
  const balls = coffeeAt(t, rise);
  const level = -17 + 6.5 * balls.reduce((sum, b) => sum + b.out, 0) * 0.6;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
      <path d={ellipse(1, 1, 15, 3)} fill={INK} stroke="none" opacity="0.35" />
      <path d="M11 -20H16Q21 -20 21 -14.500T16 -9H10" fill="none" strokeWidth="5" /><path d="M11 -20H16Q21 -20 21 -14.500T16 -9H10" fill="none" stroke="#DCE8FB" strokeWidth="1.8" />
      <path d="M-12 -28L-10 0H10L12 -28Z" fill="#EAF2FF" />
      <path d={`M${n1(-11.3)} ${n1(level + lean * 11)}L-10.2 -1.500H10.200L${n1(11.3)} ${n1(level - lean * 11)}Z`} fill="#7A4524" strokeWidth="1.3" /><path d={`M${n1(-10.3)} ${n1(level + lean * 10)}L${n1(10.3)} ${n1(level - lean * 10)}`} stroke="#E2B07A" strokeWidth="2.6" />
      <path d="M-7.5 -24L-6.5 -5" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
      {balls.filter((b) => b.out > 0.02).map((b, i) => <g key={i}><ellipse cx={n1(b.x)} cy={n1(-20 + b.y)} rx={n1(b.rx)} ry={n1(b.ry)} fill="#7A4524" strokeWidth="1.7" /><ellipse cx={n1(b.x - b.rx * 0.3)} cy={n1(-20 + b.y - b.ry * 0.35)} rx={n1(b.rx * 0.32)} ry={n1(b.ry * 0.22)} fill="#F0CFA2" stroke="none" /></g>)}
    </g>
  );
};
/** Switches that go on one by one before the start, each with its lamp. */
const SwitchRow: React.FC<{ x: number; y: number; k: number; t: number; count: number; from: number }> = ({ x, y, k, t, count, from }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="1.7">
    {range(count).map((i) => { const on = springAt(t, from + i * 7, 0.45); return (
      <g key={i} transform={`translate(${i * 17} 0)`}>
        <circle cy="-13" r="3.6" fill={blend(on, "#5A2130", "#5DE08A")} /><circle cx="-1" cy="-14" r="1.1" fill="#FFFFFF" stroke="none" opacity={(0.3 + 0.6 * on).toFixed(3)} />
        <circle r="5.6" fill="#8B9CC4" /><path d={`M0 0L${n1(Math.sin(on * 0.5) * 2)} ${n1(mix(9, -9, on))}`} strokeWidth="6" /><path d={`M0 0L${n1(Math.sin(on * 0.5) * 2)} ${n1(mix(9, -9, on))}`} stroke="#F2F6FF" strokeWidth="2.8" />
      </g>
    ); })}
  </g>
);
/** Bars of power that climb with the engine. */
const PowerBars: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const power = rapidityAt(t) / 1.1;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="1.7">
      <rect x="-28" y="-20" width="56" height="30" rx="5" fill="#0E1738" />
      {range(5).map((i) => { const level = (0.18 + 0.72 * power * (1 - i * 0.05) + 0.1 * Math.sin(t * 0.07 + i * 1.8)) * 6; return range(6).map((q) => <rect key={`${i}-${q}`} x={-23.5 + i * 10} y={3.5 - q * 4} width="7" height="2.7" fill={blend(ramp(level, q, q + 1), "#24315F", ["#4C8DF0", "#4C8DF0", "#43D9E6", "#43D9E6", "#FFC53D", "#FF6A5C"][q])} stroke="none" />); })}
    </g>
  );
};
/** Days that are left, as a counter with rolling digits. */
const DayCounter: React.FC<{ x: number; y: number; k: number; left: number; clip: string }> = ({ x, y, k, left, clip }) => {
  const ones = left % 10;
  const tens = Math.floor(left / 10) + Math.max(0, ones - 9);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2">
      <rect x="-47" y="-13" width="94" height="26" rx="6" fill="#0E1738" />
      <text {...LETTERS} x="17" y="5.5" fill="#FFC53D" fontSize="14.5">DAYS TO GO</text>
      <rect x="-43" y="-10" width="13" height="20" rx="2" fill="#F7F1E3" strokeWidth="1.2" /><rect x="-29" y="-10" width="13" height="20" rx="2" fill="#F7F1E3" strokeWidth="1.2" />
      <g clipPath={`url(#${clip})`} {...LETTERS} fill={INK} fontSize="18">{[tens, ones].map((value, i) => { const low = Math.floor(value); return [low, low + 1].map((digit) => <text key={`${i}-${digit}`} x={-36.5 + i * 14} y={n1(6.5 + (value - digit) * 20)}>{((digit % 10) + 10) % 10}</text>); })}</g>
    </g>
  );
};
/** Engraved plates under the instruments. */
const PanelLabels: React.FC<{ spots: [string, number, number][] }> = ({ spots }) => (
  <>{spots.map(([label, x, y]) => <text key={label} {...LETTERS} x={n1(x)} y={n1(y)} fontSize="8" letterSpacing="1.4" fill="#A9BCEE">{label}</text>)}</>
);
const CLOUDS_FAR = [["#33276F", 0.7, 52, 40], ["#5A2F86", 2.5, 60, 34], ["#1D4C8F", 4.1, 56, 42], ["#7A3A86", 5.4, 66, 26]] as const;
/** The coast lines of the goal: Europe and Africa, roughly, as parts of its radius. */
const GOAL_LAND = ["M-.32 -.62L-.18 -.72L-.05 -.66L.02 -.78L.16 -.8L.2 -.66L.4 -.7L.62 -.56L.72 -.3L.5 -.28L.42 -.18L.26 -.2L.2 -.3L.1 -.24L.04 -.34L-.06 -.36L-.16 -.26L-.34 -.24L-.36 -.4L-.22 -.44Z", "M-.42 -.1L-.2 -.16L.02 -.14L.12 -.06L.36 -.06L.5 .18L.62 .2L.46 .44L.36 .74L.18 .82L.08 .56L.04 .3L-.12 .22L-.36 .24L-.52 .06Z", "M-.44 -.64L-.36 -.7L-.34 -.56L-.42 -.5ZM-.62 -.84L-.46 -.86L-.5 -.78Z"].join("");

/** The round window of a ship opens behind the object: stars, the lever, streaks in all colours, and the goal grows out of a point. */
export const StarWarp: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const [open, speed, shake, planet] = [irisAt(t), speedAt(t), shakeAt(t), planetAt(t)];
  const come = grow(t, 0, 32);
  const streaks = streaksAt(t, Math.round((isLite ? 90 : 190) * Math.min(1, power)));
  const inside = SHIFTED.flatMap((color, c) => [0, 1].map((big) => ({ color, big, d: streaks.filter((s) => s.color === c && (s.near > 0.55 ? 1 : 0) === big).map((s) => `M${n1(s.x)} ${n1(s.y)}L${n1(s.x2)} ${n1(s.y2 + 0.05)}`).join("") }))).filter((s) => s.d);
  // light that leaves the window beside the object, as coloured ink on the page
  const rush = ramp(speed, 0.35, 0.8);
  const outside = range(isShort ? 22 : 40).map((i) => {
    const angle = (i % 2 ? 0 : Math.PI) + (pick(i, "wra") - 0.5) * 1.1;
    const k = (t * mix(0.028, 0.045, pick(i, "wrs")) + pick(i, "wrk")) % 1;
    const reach = isShort ? 100 : 330;
    const r = PORT.rim + 8 + reach * k ** 1.6;
    const sine = Math.sin(angle);
    const room = Math.abs(sine) < 0.02 ? 999 : ((sine > 0 ? page.wordsTop - 6 : page.ceiling) - PORT.y - sine * r) / sine; // it gets short before it meets the words
    const long = Math.max(0, Math.min(mix(6, 46, k) * Math.min(1, k * 6, (1 - k) * 4), room)) * rush;
    const ends = [r, r + long].map((q) => PORT.y + Math.sin(angle) * q);
    const isBrand = !isShort && PORT.x + Math.cos(angle) * (r + long) > right - 215 && Math.min(...ends) < page.ceiling + 58; // the name of the site stands there
    return { i, isClear: long > 0.2 && !isBrand, d: `M${n1(PORT.x + Math.cos(angle) * r)} ${n1(PORT.y + Math.sin(angle) * r)}L${n1(PORT.x + Math.cos(angle) * (r + long))} ${n1(PORT.y + Math.sin(angle) * (r + long))}` };
  });
  const blades = irisBlades(open);
  const done = ramp(t, GO, STOP);
  const share = done * done * (3 - 2 * done);
  const high = foot - near;
  const k = isShort ? 1 : 0.46;
  const top = (x: number) => { const s = Math.abs(x - 100) / ((right - left) / 2); return near + high * (isShort ? 0.05 + 0.3 * s ** 2.2 : 0.04 + 0.34 * s ** 3); };
  const deck = (dy: number) => `M${range(33).map((i) => { const x = mix(left - 14, right + 14, i / 32); return `${n1(x)} ${n1(top(x) + dy)}`; }).join("L")}V${n1(foot + 24)}H${n1(left - 14)}Z`;
  const rise = (1 - grow(t, 0, 36)) * (high + 20);
  const lampsOn = range(12).map((i) => soft(t, 12 + i * 2.6, 16));
  const glow = blend(rush, "#4C6FD0", "#8FC0FF");
  const lampColor = blend(soft(t, STOP + 2, 20), blend(soft(t, GO - 14, 16), "#FF6A5C", "#FFC53D"), "#5DE08A");
  return (
    <Full opacity={seen}>
      <defs>
        <clipPath id={`${id}w`}><circle cx={PORT.x} cy={PORT.y} r={PORT.r + 1} /></clipPath><clipPath id={`${id}q`}><circle r={Math.max(1, planet.r)} /></clipPath><clipPath id={`${id}n`}><rect x="-43" y="-9" width="27" height="18" /></clipPath><clipPath id={`${id}t`}><path d={deck(0)} /></clipPath>
        <radialGradient id={`${id}v`} gradientUnits="userSpaceOnUse" cx={PORT.x} cy={PORT.y} r={PORT.r}><stop offset="0" stopColor={blend(rush, "#1A2560", "#5C8CF0")} /><stop offset="0.35" stopColor={blend(rush, "#141D4E", "#24398F")} /><stop offset="1" stopColor="#090F2C" /></radialGradient>
        <linearGradient id={`${id}d`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near} y2={foot}><stop offset="0" stopColor="#4A63B4" /><stop offset="0.3" stopColor="#2B3E82" /><stop offset="1" stopColor="#18244F" /></linearGradient>
        <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="20" y1="10" x2="180" y2="190"><stop offset="0" stopColor="#F3F7FF" /><stop offset="0.45" stopColor="#B9C6E0" /><stop offset="1" stopColor="#6E7EA8" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8494BD" /><stop offset="1" stopColor="#414F7E" /></linearGradient>
      </defs>
      <g transform={page.place}>
        {[0, 1, 2].map((tone) => <path key={tone} d={outside.filter((s) => s.i % 3 === tone && s.isClear && rush > 0.02).map((s) => s.d).join("")} fill="none" stroke={["#1F6FEB", "#7B61E8", "#F0705A"][tone]} strokeWidth={2.8 - tone * 0.5} opacity={(rush * 0.8).toFixed(3)} />)}
        <g transform={`translate(${n1(PORT.x + shake.x)} ${n1(PORT.y + shake.y)}) scale(${come.toFixed(3)}) translate(${-PORT.x} ${-PORT.y})`}>
          <circle cx={PORT.x + 2} cy={PORT.y + 5} r={PORT.rim + 1} fill="#1B2A5C" opacity="0.28" />
          <g clipPath={`url(#${id}w)`}>
            <circle cx={PORT.x} cy={PORT.y} r={PORT.r + 1} fill={`url(#${id}v)`} />
            {CLOUDS_FAR.map(([color, angle, far, wide], i) => { const out = far + 90 * EASE.inOut(ramp(t, GO, GO + 50)); return out < 130 && <path key={i} d={range(6).map((q) => ellipse(PORT.x + Math.cos(angle + (q - 2.5) * 0.17) * (out + (pick(i * 9 + q, "wnx") - 0.5) * 18), PORT.y + Math.sin(angle + (q - 2.5) * 0.17) * (out + (pick(i * 9 + q, "wny") - 0.5) * 18), wide * mix(0.28, 0.5, pick(i * 9 + q, "wnr")))).join("")} fill={color} opacity="0.55" />; })}
            {tunnelAt(t).map((ring, i) => ring.light > 0.02 && <circle key={i} cx={PORT.x} cy={PORT.y} r={n1(ring.r)} fill="none" stroke={["#7FB4FF", "#B9A3FF", "#43D9E6"][i % 3]} strokeWidth={n1(1 + ring.r * 0.055)} opacity={(ring.light * 0.42).toFixed(3)} />)}
            {inside.map((s, i) => <path key={i} d={s.d} fill="none" stroke={s.color} strokeWidth={s.big ? 2.7 : 1.5} />)}
            {planet.r > 0 && <g transform={`translate(${n1(planet.x)} ${n1(planet.y)}) rotate(-12)`}>
              <circle r={planet.r * 1.13} fill="#5C9BFF" opacity="0.28" /><circle r={planet.r * 1.06} fill="#9CC8FF" opacity="0.5" /><circle r={planet.r} fill="#2F7DE0" />
              {planet.r > 5 && <g clipPath={`url(#${id}q)`} opacity={ramp(planet.r, 5, 15).toFixed(3)}>
                <g transform={`translate(${n1(-planet.r * 0.12 + (t - STOP) * 0.045)} 0) scale(${n1(planet.r)})`}><path d={GOAL_LAND} fill="#57B36A" stroke="#1D5B3A" strokeWidth="0.022" /><path d="M-.3 -.05L.3 0L.36 .14L-.36 .12Z" fill="#E9C46A" opacity="0.9" /><path d="M.02 -.44q.1 -.05 .18 0" fill="none" stroke="#FFFFFF" strokeWidth="0.035" /></g>
                <path d={range(11).map((i) => { const [cx, cy] = [(((pick(i, "wcx") + (t - STOP) * 0.0011) % 1) * 2 - 1) * planet.r, (pick(i, "wcy") * 2 - 1) * planet.r * 0.9]; const w = planet.r * mix(0.12, 0.3, pick(i, "wcw")); return ellipse(cx, cy, w, w * 0.2) + ellipse(cx + w * 0.5, cy - w * 0.14, w * 0.6, w * 0.17); }).join("")} fill="#FFFFFF" opacity="0.88" />
                <path d={`M${n1(planet.r * 0.42)} ${n1(-planet.r * 1.1)}Q${n1(planet.r * 0.86)} 0 ${n1(planet.r * 0.2)} ${n1(planet.r * 1.1)}H${n1(planet.r * 1.3)}V${n1(-planet.r * 1.1)}Z`} fill="#0B1440" opacity="0.72" />
                <path d={range(16).map((i) => `M${n1(planet.r * mix(0.7, 0.93, pick(i, "wlx")))} ${n1(planet.r * mix(-0.5, 0.4, pick(i, "wly")))}h.01`).join("")} stroke="#FFD76A" strokeWidth={n1(planet.r * 0.032)} fill="none" />
                <path d={`M${n1(-planet.r * 0.94)} ${n1(-planet.r * 0.1)}A${n1(planet.r * 0.95)} ${n1(planet.r * 0.95)} 0 0 1 ${n1(-planet.r * 0.3)} ${n1(-planet.r * 0.9)}`} fill="none" stroke="#FFFFFF" strokeWidth={n1(planet.r * 0.045)} opacity="0.7" />
              </g>}
              <circle r={planet.r} fill="none" stroke={INK} strokeWidth={Math.min(2.2, planet.r * 0.1)} />
            </g>}
            {/* the blades of the iris, each a little darker than the one before */}
            {blades.map((b, i) => <path key={i} d={b.d} fill={blend((Math.sin((i / BLADES) * Math.PI * 2 - 0.8 + open) + 1) / 2, "#5B6CA0", "#A3B3D8")} stroke={INK} strokeWidth="1.8" />)}
            <path d={blades.map((b) => b.seam).join("")} fill="none" stroke="#E6EDFB" strokeWidth="1.2" transform="translate(-.8 -1.2)" opacity="0.8" />
            <circle cx={PORT.x + 3} cy={PORT.y + 5} r={PORT.r + 2} fill="none" stroke="#050A1E" strokeWidth="9" opacity="0.45" />
          </g>
          <circle cx={PORT.x} cy={PORT.y} r={(PORT.r + PORT.rim) / 2} fill="none" stroke={INK} strokeWidth={PORT.rim - PORT.r + 5} /><circle cx={PORT.x} cy={PORT.y} r={(PORT.r + PORT.rim) / 2} fill="none" stroke={`url(#${id}m)`} strokeWidth={PORT.rim - PORT.r} />
          <circle cx={PORT.x} cy={PORT.y} r={PORT.r + 1.6} fill="none" stroke={glow} strokeWidth="2.2" opacity={(open * (0.55 + 0.45 * rush)).toFixed(3)} /><circle cx={PORT.x} cy={PORT.y} r={PORT.rim - 3} fill="none" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.65" />
          <path d={range(12).map((i) => { const a = (i / 12) * Math.PI * 2; return `M${n1(PORT.x + Math.cos(a) * (PORT.r + 4.5))} ${n1(PORT.y + Math.sin(a) * (PORT.r + 4.5))}L${n1(PORT.x + Math.cos(a) * PORT.rim)} ${n1(PORT.y + Math.sin(a) * PORT.rim)}`; }).join("")} stroke={INK} strokeWidth="1.2" opacity="0.65" />
          {range(24).map((i) => { const a = ((i + 0.5) / 24) * Math.PI * 2; const [bx, by] = [PORT.x + Math.cos(a) * (PORT.r + 9), PORT.y + Math.sin(a) * (PORT.r + 9)]; const lamp = i % 2 ? undefined : lampsOn[i / 2]; return lamp === undefined
            ? <g key={i}><circle cx={n1(bx)} cy={n1(by)} r="2.3" fill="#8494BD" stroke={INK} strokeWidth="1" /><path d={`M${n1(bx - 1.3)} ${n1(by + 0.7)}L${n1(bx + 1.3)} ${n1(by - 0.7)}`} stroke={INK} strokeWidth="0.9" /></g>
            : <circle key={i} cx={n1(bx)} cy={n1(by)} r="2.9" fill={blend(lamp, "#4A5682", lampColor)} stroke={INK} strokeWidth="1.3" />; })}
        </g>
        {/* the panel of the ship */}
        <g transform={`translate(${n1(shake.x * 0.6)} ${n1(rise + shake.y * 0.8)})`}>
          <path d={deck(0)} fill={`url(#${id}d)`} stroke={INK} strokeWidth="2.8" />
          <g clipPath={`url(#${id}t)`}>
            <path d={deck(4)} fill="none" stroke="#9DB4F0" strokeWidth="2.6" /><path d={deck(12 * k + 3)} fill="none" stroke={INK} strokeWidth="1.8" opacity="0.7" /><path d={deck(12 * k + 5.2)} fill="none" stroke="#6F8AD6" strokeWidth="1.3" />
            <path d={isShort ? `M46 ${n1(near + 10)}L32 ${n1(foot + 10)}M154 ${n1(near + 10)}L168 ${n1(foot + 10)}` : `M-22 ${n1(near)}L-32 ${n1(foot + 10)}M222 ${n1(near)}L232 ${n1(foot + 10)}M-196 ${n1(near)}L-210 ${n1(foot + 10)}M396 ${n1(near)}L410 ${n1(foot + 10)}`} stroke={INK} strokeWidth="1.8" opacity="0.6" />
          </g>
          <PanelLabels spots={isShort ? [["THRUST", -6, near + 154], ["COURSE", 212, near + 53], ["POWER", 233, near + 188], ["SPEED", 100, near + 24]] : [["POWER", 284, near + 22], ["CABIN", 354, near + 34], ["HEAT", -266, near + 47]]} />
          <path d={(isShort ? [[-70, 88], [40, 34], [160, 34], [270, 88], [36, 186], [164, 186], [-70, 190], [270, 190]] : [[-316, 30], [-190, 22], [-34, 14], [234, 14], [404, 24], [516, 38], [-190, 76], [404, 76]]).map(([bx, by]) => ellipse(bx, near + by, 2.6 * (isShort ? 1 : 0.8))).join("")} fill="#9DB0DC" stroke={INK} strokeWidth="1.1" /><path d={(isShort ? [[-70, 88], [40, 34], [160, 34], [270, 88], [36, 186], [164, 186], [-70, 190], [270, 190]] : [[-316, 30], [-190, 22], [-34, 14], [234, 14], [404, 24], [516, 38], [-190, 76], [404, 76]]).map(([bx, by], i) => { const a = i * 1.3; return `M${n1(bx - Math.cos(a) * 1.7)} ${n1(near + by - Math.sin(a) * 1.7)}L${n1(bx + Math.cos(a) * 1.7)} ${n1(near + by + Math.sin(a) * 1.7)}`; }).join("")} stroke={INK} strokeWidth="0.8" />
          {isShort ? <>
            <SpeedDial x={100} y={near + 74} k={1.02} t={t} /><DayCounter x={100} y={near + 142} k={1.02} left={90 * (1 - share)} clip={`${id}n`} />
            <ThrustLever x={-6} y={near + 102} k={0.98} t={t} /><CourseScreen x={217} y={near + 98} k={1.02} t={t} done={share} />
            <SwitchRow x={-60} y={near + 176} k={0.9} t={t} count={5} from={8} /><PowerBars x={233} y={near + 167} k={1.05} t={t} /><SwitchRow x={76} y={near + 178} k={0.88} t={t} count={4} from={20} />
            <CoffeeGlass x={-52} y={top(-52) + 5} k={0.95} t={t} rise={1} />
          </> : <>
            <SpeedDial x={100} y={near + 45} k={0.8} t={t} /><DayCounter x={-86} y={near + 32} k={0.92} left={90 * (1 - share)} clip={`${id}n`} /><CourseScreen x={186} y={near + 47} k={0.86} t={t} done={share} /><ThrustLever x={12} y={near + 49} k={0.78} t={t} />
            <SwitchRow x={-120} y={near + 66} k={0.8} t={t} count={6} from={8} /><PowerBars x={284} y={near + 48} k={1.05} t={t} /><SwitchRow x={340} y={near + 54} k={0.8} t={t} count={4} from={22} /><SwitchRow x={-300} y={near + 66} k={0.72} t={t} count={6} from={14} /><PowerBars x={456} y={near + 60} k={0.8} t={t} />
            <CoffeeGlass x={-168} y={top(-168) + 5} k={0.8} t={t} rise={0.3} />
          </>}
        </g>
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ MeteorShower */
const METEOR_TONES = [["#7CF0A8", "#EFFFF4"], ["#FFC04D", "#FFF6D8"], ["#79DDFF", "#F2FCFF"], ["#FF9A6B", "#FFF1E4"]] as const;
const joined = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L");
/** A streak that is pointed behind and round in front. */
const dartPath = (x: number, y: number, x2: number, y2: number, wide: number) => {
  const long = Math.hypot(x2 - x, y2 - y) || 1;
  const [nx, ny] = [(-(y2 - y) / long) * wide, ((x2 - x) / long) * wide];
  return `M${n1(x)} ${n1(y)}L${n1(x2 + nx)} ${n1(y2 + ny)}A${n1(wide)} ${n1(wide)} 0 0 0 ${n1(x2 - nx)} ${n1(y2 - ny)}Z`;
};
/** The stones between the comet and the earth: dark, tumbling, lit from one side. */
const Stones: React.FC<{ t: number; page: { left: number; right: number; down: number }; isNear: boolean; count: number }> = ({ t, page, isNear, count }) => {
  const stones = range(count).map((i) => ({ i, ...stoneAt(i, t, page) })).filter((s) => s.isSeen && s.isNear === isNear);
  return (
    <>{stones.map((s) => (
      <g key={s.i} opacity={s.light.toFixed(3)}>
<path d={ellipse(s.x + s.r * 1.7, s.y - s.r * 2.3, s.r * 0.32) + ellipse(s.x + s.r * 2.9, s.y - s.r * 3.3, s.r * 0.2) + ellipse(s.x + s.r * 1.9, s.y - s.r * 4.1, s.r * 0.14)} fill="#8A7BB0" />
        <path d={chipPath(s.x, s.y, s.r, s.i + 500, s.turn)} fill="#6B5A8E" stroke={INK} strokeWidth="1.7" /><path d={chipPath(s.x - s.r * 0.2, s.y + s.r * 0.18, s.r * 0.62, s.i + 500, s.turn)} fill="#C2B2DE" />
        {s.r > 2.6 && <path d={ellipse(s.x + Math.cos(s.turn) * s.r * 0.35, s.y + Math.sin(s.turn) * s.r * 0.35, s.r * 0.2)} fill="#54447A" />}
      </g>
    ))}</>
  );
};
/** A meteor over the night side, then the train it leaves, which the winds bend. */
const Meteor: React.FC<{ track: Track; t: number; end: { x: number; y: number }; from: { x: number; y: number }; long: number; k: number; index: number }> = ({ track, t, end, from, long, k, index }) => {
  const age = (t - track.at) * 0.7; // slow motion
  const lasts = track.big ? 100 : index % 3 === 0 ? 48 : 12;
  if (age < 0 || age >= FRAMES_OF_LIGHT + lasts) return null;
  const f = Math.min(FRAMES_OF_LIGHT - 1, Math.floor(age));
  const between = (list: Float32Array) => mix(list[f], list[Math.min(FRAMES_OF_LIGHT - 1, f + 1)], age - f);
  const far = Math.hypot(end.x - from.x, end.y - from.y) || 1;
  const [dx, dy] = [(end.x - from.x) / far, (end.y - from.y) / far];
  const at = (s: number, side = 0) => [end.x - dx * long * (1 - s) - dy * side, end.y - dy * long * (1 - s) + dx * side] as const;
  const [way, light] = age < FRAMES_OF_LIGHT ? [between(track.way), between(track.light) * soft(age, 0, 16) * (1 - ramp(age, FRAMES_OF_LIGHT - 8, FRAMES_OF_LIGHT - 1))] : [track.way[f], 0];
  const [head, tail] = [at(way), at(Math.max(0, way - (track.big ? 0.42 : 0.5)))];
  const wide = (track.big ? 6 : 2.7) * k * light + 0.02;
  const [color, core] = METEOR_TONES[track.tone];
  // the train: where the meteor has been, fading from its thin beginning
  const old = age / (FRAMES_OF_LIGHT + lasts);
  const train = range(15).map((q) => { const s = 0.1 + (q / 14) * (way - 0.1); return at(s, windAt(s, Math.max(0, age - s * 34), index) * k * (track.big ? 1.6 : 1)); });
  const hasTrain = way > 0.11 && (track.big || index % 3 === 0);
  const pieces = track.big ? [{ side: 0.7, from: 19, lag: 0.05 }, { side: -0.9, from: 19, lag: 0.08 }, { side: 1.7, from: 29, lag: 0.12 }, { side: -1.8, from: 29, lag: 0.15 }, { side: 0.2, from: 29, lag: 0.2 }] : [];
  return (
    <g>
      {hasTrain && <g fill="none" opacity={(ramp(way, 0.11, 0.3) * (1 - soft(old, 0.4, 0.6))).toFixed(3)}><path d={`M${joined(train)}`} stroke={track.big ? "#8E9BD8" : color} strokeWidth={n1((track.big ? 4.6 : 1.5) * k * (1 + old))} opacity="0.42" /><path d={`M${joined(train)}`} stroke={track.big ? "#FFD9A0" : core} strokeWidth={n1((track.big ? 1.7 : 0.7) * k)} opacity={(0.9 * (1 - old)).toFixed(3)} /></g>}
      {light > 0.005 && <>
        <circle cx={n1(head[0])} cy={n1(head[1])} r={n1((track.big ? 30 : 9) * k * light)} fill={color} opacity={track.big ? "0.2" : "0.24"} />{track.big && <circle cx={n1(head[0])} cy={n1(head[1])} r={n1(16 * k * light)} fill={core} opacity="0.4" />}
        {pieces.map((p, i) => { const since = age - p.from; if (since < 0) return null; const s = Math.max(0, way - p.lag * ramp(since, 0, 22)); const side = p.side * since * 0.42 * k; const [a, b] = [at(s, side), at(Math.max(0, s - 0.13), side * 0.55)]; const w = wide * 0.42 * ramp(since, 0, 5) * (1 - ramp(since, 12, 27)); return w > 0.1 && <path key={i} d={dartPath(b[0], b[1], a[0], a[1], w)} fill="#FFC04D" />; })}
        <path d={dartPath(tail[0], tail[1], head[0], head[1], wide)} fill={color} opacity="0.85" /><path d={dartPath(mix(tail[0], head[0], 0.35), mix(tail[1], head[1], 0.35), head[0], head[1], wide * 0.55)} fill={core} />
        <path d={sparkle(head[0], head[1], wide * (track.big ? 3 : 3.4) , 0.1)} fill="#FFFFFF" />
      </>}
    </g>
  );
};
const NIGHT_CLOUDS = range(26).map((i) => ({ lo: mix(-14, 42, pick(i, "mcx")), la: mix(36, 66, pick(i, "mcy")), wide: mix(9, 26, pick(i, "mcw")) }));

/** A comet passes behind the object and loses stones; they burn up over Europe at night, and the biggest one wakes the lights of Germany. */
export const MeteorSky: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, ceiling, wordsTop } = page;
  const k = isShort ? 1 : 0.62;
  const lane = isShort ? { from: 300, to: -36 } : { from: 520, to: -150 };
  const comet = cometAt(t, lane);
  const come = grow(t, 0, 45);
  const top = near + (isShort ? 24 : 13);
  const globe: Globe = isShort ? { x: 100, y: top + 640, r: 640, lat: -9.5, lon: 10.6 - (t - 150) * 0.014 } : { x: 100, y: top + 2200, r: 2200, lat: -26.5, lon: 10.4 - (t - 150) * 0.007 };
  const place = (at: readonly [number, number], lift = 0) => { const p = onGlobe(globe, at, lift); return [p.x, p.y] as const; };
  const shapeOf = (shape: readonly (readonly [number, number])[]) => `M${joined(shape.map((at) => place(at)))}Z`;
  const wake = EASE.inOut(ramp(t, BOLIDE + 38, BOLIDE + 88));
  const goal = onGlobe(globe, [10.3, 51]);
  const inPicture = (x: number, y: number) => x > left - 6 && x < right + 6 && y < foot + 8;
  const lamps = lightsOf().filter((_, i) => !isLite || i % 2 === 0).map((l) => ({ ...l, ...onGlobe(globe, l.at) })).filter((l) => l.isSeen && inPicture(l.x, l.y));
  const lampPath = (list: typeof lamps, grow: number) => list.map((l) => ellipse(l.x, l.y, l.size * grow * (isShort ? 0.82 : 0.75), l.size * grow * (isShort ? 0.62 : 0.42))).join("");
  const [home, abroad] = [lamps.filter((l) => l.isGerman), lamps.filter((l) => !l.isGerman)];
  const from = { x: right + 70, y: near - 330 };
  const tracks = tracksOf().filter((_, i) => i >= tracksOf().length - 1 || (!isLite || i % 2 === 0) && pick(i, "mtp") < power);
  const gas = range(5).map((i) => gasRay(t, lane, i, isShort ? 215 : 300));
  const dust = [0.12, 0.24, 0.37, 0.52, 0.68, 0.84, 1].map((push) => dustTail(t, lane, push * (isShort ? 0.62 : 0.8)));
  // the hem of the polar lights swings to and fro, rays of changing height stand on it
  const curtain = range(isLite ? 45 : 90).map((i) => {
    const q = i / (isLite ? 44 : 89);
    const x = mix(isShort ? left + 8 : left + 200, isShort ? 150 : 240, q);
    const y = globe.y - Math.sqrt((globe.r - 8 - 5 * Math.sin(q * 17 + t * 0.045)) ** 2 - (x - globe.x) ** 2);
    const ray = 0.5 + 0.28 * Math.sin(q * 41 - t * 0.06) + 0.22 * Math.sin(q * 97 + t * 0.09);
    return { x, y, high: (9 + 11 * ray) * k * Math.sin(Math.PI * mix(0.03, 0.97, q)) ** 0.6 };
  });
  const probe = { x: mix(left - 60, right + 60, ((t + 40) % 420) / 420), y: top + (isShort ? 34 : 20) };
  const storm = Math.max(0, Math.sin(t * 0.06)) ** 6;
  const stormAt = onGlobe(globe, isShort ? [3.5, 41] : [-3, 47]);
  return (
    <Full opacity={seen}>
      <defs>
        <clipPath id={`${id}s`}><path d={`M${n1(left - 5)} ${n1(ceiling + 4)}H${n1(isShort ? right + 5 : right - 210)}V${n1(isShort ? ceiling + 4 : ceiling + 56)}H${n1(right + 5)}V${n1(wordsTop)}H${n1(left - 5)}Z`} /></clipPath><clipPath id={`${id}e`}><circle cx={globe.x} cy={globe.y} r={globe.r} /></clipPath>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={comet.x} cy={comet.y} r={isShort ? 200 : 260}><stop offset="0" stopColor="#2F7DF0" /><stop offset="0.45" stopColor="#5AA2FF" stopOpacity="0.75" /><stop offset="1" stopColor="#9CC8FF" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}d`} gradientUnits="userSpaceOnUse" cx={comet.x} cy={comet.y} r={isShort ? 215 : 290}><stop offset="0" stopColor="#FFB02E" /><stop offset="0.4" stopColor="#FFBE5C" stopOpacity="0.8" /><stop offset="1" stopColor="#FFDDA0" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}c`} gradientUnits="userSpaceOnUse" cx={comet.x} cy={comet.y} r="25"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.35" stopColor="#A8F5DA" /><stop offset="0.7" stopColor="#3CCFA8" stopOpacity="0.6" /><stop offset="1" stopColor="#3CCFA8" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}n`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={foot}><stop offset="0" stopColor="#2A4294" /><stop offset="0.16" stopColor="#14205A" /><stop offset="1" stopColor="#0A1136" /></linearGradient>
        <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={foot}><stop offset="0" stopColor="#3B56A8" /><stop offset="0.3" stopColor="#263A7C" /><stop offset="1" stopColor="#1B2A62" /></linearGradient>
        <radialGradient id={`${id}w`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${n1(goal.x)} ${n1(goal.y)}) scale(${isShort ? 58 : 150} ${isShort ? 42 : 46})`}><stop offset="0" stopColor="#FFC53D" stopOpacity="0.75" /><stop offset="0.6" stopColor="#FF9E3D" stopOpacity="0.3" /><stop offset="1" stopColor="#FF9E3D" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}a`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top - 13 * k} y2={top + 16}><stop offset="0" stopColor="#8F6BE8" stopOpacity="0.1" /><stop offset="0.35" stopColor="#7C7BE8" stopOpacity="0.7" /><stop offset="0.7" stopColor="#2FCB86" /><stop offset="1" stopColor="#6BFFB4" /></linearGradient>
      </defs>
      <g transform={page.place}>
        {/* the comet: blue gas straight away from the sun, dust bent back along its way */}
        <g clipPath={`url(#${id}s)`} opacity={soft(t, 0, 21)}>
          <path d={`M${joined(dust[0])}L${joined([...dust[6]].reverse())}Z`} fill={`url(#${id}d)`} opacity="0.42" />
          {dust.slice(0, -1).map((edge, i) => <path key={i} d={`M${joined(edge)}L${joined([...edge.map((q, n) => [mix(q[0], dust[i + 1][n][0], 0.52), mix(q[1], dust[i + 1][n][1], 0.52)] as const)].reverse())}Z`} fill={`url(#${id}d)`} opacity={0.5 + (i % 2) * 0.25} />)}
          {/* bands across the tail: the comet turns, and throws out more dust each time its active side sees the sun */}
          {range(9).map((q) => { const n = 2 + ((q * 1.42 + t * 0.045) % 12); const [low, up] = [Math.floor(n), n % 1]; const spot = (edge: number) => { const line = dust[edge]; const [a, b] = [line[low], line[Math.min(14, low + 1)]]; return [mix(a[0], b[0], up), mix(a[1], b[1], up)] as const; }; return <path key={q} d={`M${joined([spot(1), spot(3), spot(5)])}`} fill="none" stroke="#FFF3D2" strokeWidth="1.7" opacity={(0.65 * Math.min(1, (n - 2) / 2, (14 - n) / 3)).toFixed(3)} />; })}
          {gas.map((ray, i) => <path key={i} d={`M${joined(ray)}`} fill="none" stroke={`url(#${id}g)`} strokeWidth={[2.2, 3.4, 5, 3, 2][i]} />)}
          <path d={range(12).map((i) => { const s = (t * 0.017 + i / 12) % 1; const ray = gas[i % 5]; const q = Math.floor(s * 12); const part = s * 12 - q; return ellipse(mix(ray[q][0], ray[q + 1][0], part), mix(ray[q][1], ray[q + 1][1], part), (1.3 + s * 2.6) * Math.min(1, s * 8, (1 - s) * 5) + 0.01); }).join("")} fill={`url(#${id}g)`} />
          <circle cx={n1(comet.x)} cy={n1(comet.y)} r="25" fill={`url(#${id}c)`} />
          {/* jets from the sunny side of the core */}
          <path d={range(4).map((i) => { const a = 2.62 + (i - 1.5) * 0.5 + 0.18 * Math.sin(t * 0.05 + i); const long = 11 + 3 * Math.sin(t * 0.09 + i * 2); return `M${n1(comet.x)} ${n1(comet.y)}Q${n1(comet.x + Math.cos(a) * long)} ${n1(comet.y + Math.sin(a) * long)} ${n1(comet.x + Math.cos(a - 0.5) * long * 1.5)} ${n1(comet.y + Math.sin(a - 0.5) * long * 1.5)}`; }).join("")} fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.9" />
          <g transform={`translate(${n1(comet.x)} ${n1(comet.y)}) rotate(${n1(t * 0.5)})`}><path d="M-8 -2Q-9 -7 -3.5 -6.500Q0 -6 2 -3.500Q8 -6 9 -0.500Q9.5 5 4 5.500Q0 5.5 -2 3.500Q-7 4 -8 -2Z" fill="#6D6488" stroke={INK} strokeWidth="1.9" /><path d="M-6 -2.500Q-6 -5 -3 -5Q-1 -4.5 0 -2.500Q-3 -0.5 -6 -2.500ZM3.5 -1.500Q6 -3 7 -0.500Q5.5 1.5 3.5 -1.500Z" fill="#B9AED6" /><circle cx="5" cy="3" r="1.1" fill={INK} /></g>
        </g>
        <Stones t={t} page={{ left, right, down: wordsTop }} isNear={false} count={isLite ? 12 : STONES} />
        <g transform={`translate(0 ${n1((1 - come) * (foot - near + 40))})`}>
          {/* thin shells of air: blue, and the green glow that lies 95 km high */}
          <circle cx={globe.x} cy={globe.y} r={globe.r + 11 * k} fill="none" stroke="#3FBF86" strokeWidth={n1(1.5 * k)} opacity="0.75" /><circle cx={globe.x} cy={globe.y} r={globe.r + 5.5 * k} fill="#B8D2FF" /><circle cx={globe.x} cy={globe.y} r={globe.r + 3.2 * k} fill="#5C93F5" /><circle cx={globe.x} cy={globe.y} r={globe.r + 1.3 * k} fill="#1F4FC0" />
          <circle cx={globe.x} cy={globe.y} r={globe.r} fill={`url(#${id}n)`} />
          <g clipPath={`url(#${id}e)`}>
            <path d={COASTS.map(shapeOf).join("")} fill={`url(#${id}l)`} stroke="#5674CC" strokeWidth={isShort ? 0.9 : 0.8} />
            <ellipse cx={goal.x} cy={goal.y} rx={isShort ? 58 : 150} ry={isShort ? 42 : 46} fill={`url(#${id}w)`} opacity={wake.toFixed(3)} />
            <path d={shapeOf(GERMANY)} fill={blend(wake, "#2C4288", "#B9762F")} fillOpacity={(0.35 + 0.35 * wake).toFixed(2)} stroke={blend(wake, "#5674CC", "#FFD23F")} strokeWidth={n1(mix(0.8, 2.2, wake))} />
            <path d={lampPath(abroad.filter((l) => l.size > 1), 2.1)} fill="#FF9E3D" opacity="0.26" /><path d={lampPath(abroad, 1)} fill="#FFC766" /><path d={lampPath(abroad.filter((l) => l.size > 1.5), 0.45)} fill="#FFFBE8" />
            <path d={lampPath(home.filter((l) => l.size > 1), 2.2 + wake)} fill="#FFB13D" opacity={(0.28 + 0.2 * wake).toFixed(2)} /><path d={lampPath(home, 1 + 0.55 * wake)} fill={blend(wake, "#FFC766", "#FFE58A")} /><path d={lampPath(home.filter((l) => l.size > 1), 0.5 + 0.2 * wake)} fill="#FFFFFF" />
            {/* clouds in the light of the moon, one of them with a storm in it */}
            {[0, 1].map((layer) => <path key={layer} d={NIGHT_CLOUDS.map((c, i) => { const p = onGlobe(globe, [c.lo + t * 0.006, c.la]); const clear = p.isSeen ? Math.max(ramp(Math.abs(p.x - goal.x), isShort ? 44 : 118, isShort ? 62 : 150), ramp(Math.abs(p.y - goal.y), 36, 50)) : 0; if (clear <= 0) return ""; const w = clear * c.wide * (isShort ? 1 : 1.5) * (layer ? 0.72 : 1); const flat = isShort ? 0.2 : 0.11; return range(4).map((q) => ellipse(p.x + (q - 1.5) * w * 0.5 - layer * 1.2, p.y + Math.sin(q * 2 + i) * w * 0.09 - layer * 1.2, w * mix(0.35, 0.6, pick(i * 5 + q, "mcr")), w * flat * mix(0.7, 1.2, pick(i * 5 + q, "mcs")))).join(""); }).join("")} fill={layer ? "#8EA6E4" : "#4D66B4"} opacity={layer ? 0.34 : 0.42} />)}
            {storm > 0.02 && <g opacity={storm.toFixed(3)}><ellipse cx={stormAt.x} cy={stormAt.y} rx={17 * k} ry={6 * k} fill="#C9D8FF" opacity="0.6" /><path d={`M${n1(stormAt.x - 2)} ${n1(stormAt.y - 3)}l3 2.500l-3 1l4 3`} fill="none" stroke="#FFFFFF" strokeWidth="1.1" /></g>}
            {/* the edge of the day comes nearer */}
            <circle cx={globe.x} cy={globe.y} r={globe.r - 2 * k} fill="none" stroke="#7FA9F5" strokeWidth={4 * k} opacity="0.4" />
          </g>
          {/* polar lights stand on the far edge */}
          <path d={`M${joined(curtain.map((c) => [c.x, c.y - c.high] as const))}L${joined([...curtain].reverse().map((c) => [c.x, c.y] as const))}Z`} fill={`url(#${id}a)`} opacity="0.8" />
          <path d={curtain.filter((_, i) => i % 2 === 0).map((c) => `M${n1(c.x)} ${n1(c.y - 1)}V${n1(c.y - c.high * 0.8)}`).join("")} stroke="#D9FFEC" strokeWidth={0.8 * k} opacity="0.5" fill="none" />
          {tracks.map((track, i) => {
            const isLast = track.big;
            const end = isLast ? { x: goal.x + 4, y: goal.y - 1 } : { x: mix(left + 4, right + 12, track.x), y: mix(top + (isShort ? 34 : 20), foot - 4, track.y) };
            return <Meteor key={i} index={i} track={track} t={t} end={end} from={isLast ? { x: goal.x + 230, y: goal.y - (isShort ? 118 : 44) } : from} long={track.long * (isLast ? (isShort ? 1 : 1.7) : isShort ? 1 : 0.7)} k={k} />;
          })}
          {/* a satellite crosses the picture */}
          <g transform={`translate(${n1(probe.x)} ${n1(probe.y - Math.cos(((probe.x - 100) / (right - left)) * 2) * 8 * k)}) rotate(${n1(-14 + (probe.x - 100) * 0.05)}) scale(${0.9 * k})`} stroke={INK} strokeWidth="1.6">
            <path d="M-9 0H9" strokeWidth="3" /><path d="M-29 -5H-9V5H-29ZM9 -5H29V5H9Z" fill="#3C7BF0" /><path d="M-24 -5V5M-19 -5V5M-14 -5V5M14 -5V5M19 -5V5M24 -5V5M-29 0H-9M9 0H29" stroke="#BFD6FF" strokeWidth="0.7" />
            <rect x="-6" y="-7" width="12" height="14" rx="2" fill="#F5B52A" /><path d="M-6 -2H6" strokeWidth="1" /><path d="M-4 7Q0 13 4 7Z" fill="#FFFFFF" /><circle cy="-10" r={n1(1.5 + 0.7 * Math.sin(t * 0.13))} fill="#FF5B4D" strokeWidth="0.8" />
          </g>
        </g>
      </g>
    </Full>
  );
};
/** Stones that pass on this side of the object. */
export const MeteorStones: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const half = W / 2 / ((size * (H > W ? 1 : 1.5)) / 200);
  return <OnObject size={size} opacity={seen}><Stones t={t} page={{ left: 100 - half, right: 100 + half, down: 206 }} isNear count={isLite ? 12 : STONES} /></OnObject>;
};

/* ------------------------------------------------------------------ Constellation */
const starSize = (magnitude: number) => mix(3.4, 0.8, Math.min(1, Math.max(0, (magnitude + 1) / 5.5)));
/** A star with five points, a little round. */
const fivePoints = (x: number, y: number, r: number, turn = 0) => `M${range(10).map((i) => { const a = turn - Math.PI / 2 + (i / 10) * Math.PI * 2; const reach = i % 2 ? r * 0.47 : r; return `${n1(x + Math.cos(a) * reach)} ${n1(y + Math.sin(a) * reach)}`; }).join("L")}Z`;
/** A star on its way: gold on a drop of night, so that it can be seen on the light page. */
const StarBead: React.FC<{ x: number; y: number; r: number; turn: number; pulse?: number }> = ({ x, y, r, turn, pulse = 0 }) => (
  <g transform={`translate(${n1(x)} ${n1(y)})`}>
    {pulse > 0 && pulse < 1 && <circle r={n1(r * (1.2 + pulse * 1.7))} fill="none" stroke="#FFB52E" strokeWidth={n1(2.6 * (1 - pulse))} opacity={Math.min(1, pulse * 5)} />}
    <circle r={n1(r + 1.3)} fill={INK} /><circle r={n1(r)} fill="#1D2D6E" /><path d={`M${n1(-r * 0.78)} ${n1(-r * 0.2)}A${n1(r * 0.8)} ${n1(r * 0.8)} 0 0 1 ${n1(r * 0.1)} ${n1(-r * 0.8)}`} fill="none" stroke="#6F8AE0" strokeWidth={n1(r * 0.16)} />
    <path d={fivePoints(0, r * 0.04, r * 0.74, turn)} fill="#FFC53D" stroke="#FFF1B8" strokeWidth={n1(r * 0.09)} />
  </g>
);
/** Size and turn of a star on its way are the same in both halves of its flight. */
const beadSize = (magnitude: number) => mix(9.5, 6.5, Math.min(1, Math.max(0, (magnitude + 1) / 4)));
const beadTurn = (since: number) => Math.max(0, RISE + 40 - since) ** 2 * 0.0014;
/** Everything that is printed on one page: title, lines of text, and the round chart with its figures. */
const ChartPage: React.FC<{ desk: Desk; side: -1 | 1; t: number; id: string; print?: number }> = ({ desk, side, t, id, print = 1 }) => {
  const isWinter = side > 0;
  const at = (cx: number, cy: number) => onPage(desk, side, 0.52 + side * cx * 0.385, 0.565 + cy * 0.4);
  const round = (r: number) => `M${joined(range(48).map((i) => { const a = (i / 48) * Math.PI * 2; return at(Math.cos(a) * r, Math.sin(a) * r); }))}Z`;
  const flat = desk.k / desk.across;
  const page = side < 0 ? 0 : 1;
  const gone = (star: Star) => { const flight = FLIGHTS.find((f) => f.page === page && f.from === star); return flight ? soft(t, flight.leaves - 2, 16) : 0; };
  const shine = soft(t, 44, 27);
  const figures = isWinter ? WINTER : NORTH;
  const place = isWinter ? onWinter : onNorth;
  const k = Math.sqrt(desk.k * desk.across);
  const drawn = figures.map((figure, f) => ({ seen: EASE.inOut(ramp(t, 46 + f * 3, 76 + f * 3)), spots: figure.stars.map((star) => ({ star, at: at(...place(star)), r: starSize(star[2]) * k })), lines: figure.lines }));
  const words = (v: number, from: number, to: number, seed: number) => { let u = from; let d = ""; let n = 0; while (u < to) { const long = mix(0.03, 0.085, pick(seed + n, "aty")); const [a, b] = [onPage(desk, side, side > 0 ? u : 1 - u, v), onPage(desk, side, side > 0 ? Math.min(to, u + long) : 1 - Math.min(to, u + long), v)]; d += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`; u += long + 0.022; n++; } return d; };
  const outline = [...range(13).map((i) => onPage(desk, side, i / 12, 0)), ...range(13).map((i) => onPage(desk, side, 1 - i / 12, 1))];
  const title = onPage(desk, side, 0.52, 0.105);
  return (
    <g>
      <path d={`M${joined(outline)}Z`} fill={`url(#${id}${side > 0 ? "r" : "l"})`} stroke={INK} strokeWidth="2" />
      {print > 0 && <g opacity={print.toFixed(3)}>
      <text {...LETTERS} fontSize={13.5 * k} transform={`translate(${n1(title[0])} ${n1(title[1])}) rotate(${side * 1.5}) scale(1 ${n1(Math.max(0.6, flat))})`} fill="#3A2C22" letterSpacing="1.5">{isWinter ? "WINTER SKY" : "NORTHERN SKY"}</text>
      <path d={words(0.95, 0.1, 0.42, side * 9 + 60) + words(0.985 - 0.005, 0.62, 0.9, side * 9 + 90) + words(0.2, 0.06, 0.17, side * 9 + 20) + words(0.235, 0.06, 0.15, side * 9 + 30) + words(0.2, 0.86, 0.96, side * 9 + 40) + words(0.235, 0.86, 0.94, side * 9 + 50)} stroke="#A08B72" strokeWidth={1.3 * k} fill="none" />
      <path d={round(1.075)} fill="#C98F2E" stroke={INK} strokeWidth="1.5" /><path d={round(1.045)} fill="#F2D38A" />
      <path d={range(48).map((i) => { const a = (i / 48) * Math.PI * 2; const [p, q] = [at(Math.cos(a) * 1.045, Math.sin(a) * 1.045), at(Math.cos(a) * (i % 4 ? 1.02 : 1), Math.sin(a) * (i % 4 ? 1.02 : 1))]; return `M${n1(p[0])} ${n1(p[1])}L${n1(q[0])} ${n1(q[1])}`; }).join("")} stroke="#7A4F12" strokeWidth={0.9 * k} />
      <path d={round(1)} fill={`url(#${id}n)`} stroke={INK} strokeWidth="1.3" />
      {/* the band of the Milky Way, and the lines of the sky's own map */}
      <path d={`M${joined(range(15).map((i) => { const s = i / 7 - 1; return at(s * 0.8 * Math.cos(0.9) - 0.2 * Math.cos(s * 2), s * 0.8 * Math.sin(0.9) + 0.16 * Math.sin(s * 3)); }))}`} stroke="#5D78D0" strokeWidth={15 * k} opacity="0.32" fill="none" /><path d={`M${joined(range(15).map((i) => { const s = i / 7 - 1; return at(s * 0.8 * Math.cos(0.9) - 0.2 * Math.cos(s * 2), s * 0.8 * Math.sin(0.9) + 0.16 * Math.sin(s * 3)); }))}`} stroke="#9DB2F2" strokeWidth={6 * k} opacity="0.3" fill="none" />
      <path d={round(0.366) + round(0.68) + range(6).map((i) => { const a = (i / 6) * Math.PI; return `M${joined([at(Math.cos(a), Math.sin(a)), at(-Math.cos(a), -Math.sin(a))])}`; }).join("")} fill="none" stroke="#5C76C8" strokeWidth={0.8 * k} opacity="0.7" />
      <path d={range(46).map((i) => { const a = pick(i + side * 60, "atd") * 6.283; const r = Math.sqrt(pick(i + side * 60, "ate")) * 0.95; const p = at(Math.cos(a) * r, Math.sin(a) * r); return `M${n1(p[0])} ${n1(p[1])}h.01`; }).join("")} stroke="#C9D6FF" strokeWidth={1.2 * k} fill="none" opacity="0.8" />
      {drawn.map((figure, f) => <path key={f} d={figure.lines.map(([a, b], q) => { const [p, e] = [figure.spots[a].at, figure.spots[b].at]; const share = ramp(figure.seen, (q / figure.lines.length) * 0.7, (q / figure.lines.length) * 0.7 + 0.3); return share > 0 ? `M${n1(p[0])} ${n1(p[1])}L${n1(mix(p[0], e[0], share))} ${n1(mix(p[1], e[1], share))}` : ""; }).join("")} stroke={f % 2 ? "#FFD98A" : "#FFC53D"} strokeWidth={1.25 * k} fill="none" />)}
      <path d={drawn.flatMap((figure) => figure.spots.map((s, i) => { const left = 1 - gone(s.star); return left > 0.01 ? ellipse(s.at[0], s.at[1], left * s.r * (0.7 + 0.3 * shine) * (1 + 0.1 * Math.sin(t * 0.08 + i * 2 + s.r * 9)), left * s.r * Math.max(0.6, flat)) : ""; })).join("")} fill="#FFFFFF" />
      <path d={drawn.flatMap((figure) => figure.spots.filter((s) => s.star[2] < 1.5 && gone(s.star) < 0.99).map((s) => sparkle(s.at[0], s.at[1], s.r * 2.6 * shine * (1 - gone(s.star))))).join("")} fill="#FFF3C0" opacity="0.9" />
      {/* a star that has left leaves an empty ring */}
      <path d={drawn.flatMap((figure) => figure.spots.filter((s) => gone(s.star) > 0.01).map((s) => ellipse(s.at[0], s.at[1], gone(s.star) * s.r * 1.05, gone(s.star) * s.r * Math.max(0.6, flat)))).join("")} fill="#0C1538" stroke="#FFC53D" strokeWidth={0.9 * k} />
      </g>}
    </g>
  );
};
/** Brass dividers walk over the chart and measure from star to star. */
const Dividers: React.FC<{ desk: Desk; t: number }> = ({ desk, t }) => {
  const stops = [WINTER[1].stars[0], WINTER[0].stars[1], WINTER[0].stars[2], WINTER[2].stars[0], WINTER[3].stars[0], WINTER[4].stars[3], WINTER[0].stars[0], WINTER[1].stars[0], WINTER[0].stars[1]].map((s) => { const [cx, cy] = onWinter(s); return onPage(desk, 1, 0.52 + cx * 0.385, 0.565 + cy * 0.4); });
  const pace = Math.max(0, t - 100) / 54;
  const step = Math.floor(pace);
  const k = EASE.inOut(ramp(pace - step, 0.1, 0.9));
  const n = stops.length - 2;
  const [rest, lifted, next] = [stops[(step + 1) % n], stops[step % n], stops[(step + 2) % n]];
  const lift = Math.sin(Math.PI * k) * 12 * desk.k;
  const foot = [mix(lifted[0], next[0], k), mix(lifted[1], next[1], k) - lift] as const;
  const size = desk.k > 0.8 ? 1 : 0.62;
  const top = [(rest[0] + foot[0]) / 2 + 5 * size, Math.min(rest[1], foot[1]) - 45 * size] as const;
  const come = grow(t, 72, 32);
  return (
    <g transform={`translate(${n1((1 - come) * 90)} ${n1((1 - come) * 60)})`} opacity={soft(t, 72, 20)} stroke={INK} strokeWidth="1.7">
      <path d={`M${n1(rest[0])} ${n1(rest[1])}L${n1(rest[0] + 24 * size)} ${n1(rest[1] + 5 * size)}`} strokeWidth="3" opacity={(0.25 * swell(pace - step)).toFixed(3)} />
      {[rest, foot].map((p, i) => { const middle = [mix(top[0], p[0], 0.6), mix(top[1], p[1], 0.6)]; return <g key={i}><path d={`M${n1(middle[0])} ${n1(middle[1])}L${n1(p[0])} ${n1(p[1])}`} strokeWidth={3.4 * size} /><path d={`M${n1(middle[0])} ${n1(middle[1])}L${n1(p[0])} ${n1(p[1])}`} stroke="#D7DFEE" strokeWidth={1.2 * size} /><path d={`M${n1(top[0])} ${n1(top[1])}L${n1(middle[0])} ${n1(middle[1])}`} strokeWidth={7.4 * size} /><path d={`M${n1(top[0])} ${n1(top[1])}L${n1(middle[0])} ${n1(middle[1])}`} stroke="#E8AE35" strokeWidth={4.2 * size} /><path d={`M${n1(top[0] - 0.9)} ${n1(top[1])}L${n1(middle[0] - 0.9)} ${n1(middle[1])}`} stroke="#FFE59A" strokeWidth={1.2 * size} /></g>; })}
      <path d={`M${n1(top[0])} ${n1(top[1])}v${n1(-9 * size)}`} strokeWidth={5 * size} /><circle cx={n1(top[0])} cy={n1(top[1])} r={n1(5.6 * size)} fill="#E8AE35" /><circle cx={n1(top[0])} cy={n1(top[1])} r={n1(1.8 * size)} fill="#8A5A12" strokeWidth="1" /><circle cx={n1(top[0])} cy={n1(top[1] - 11 * size)} r={n1(3 * size)} fill="#FFD76A" />
    </g>
  );
};
const deskOf = (page: Page): Desk => (page.isShort ? { x: 100, y: page.near + 44, k: 1, across: 1.03 } : { x: 100, y: page.near + 15, k: 0.49, across: 1.3 });

/** An old star atlas opens under the words; its brightest stars leave the charts and join to a constellation round the object, which fills with night. */
export const AtlasTable: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const desk = deskOf(page);
  const { x, y, k, across } = desk;
  const turns = turnsAt(t);
  const isOpen = turns[0] >= 1;
  const slide = (1 - turns[0]) * -BOOK.wide * 0.5 * across; // the shut book lies in the middle, open it needs both sides
  const rise = (1 - grow(t, 0, 34)) * (page.foot - page.near + 40);
  const edge = (side: number, grow: number, dy: number) => { const c = (u: number, v: number) => { const [px, py] = onPage(desk, side, u, v); return [px + (u > 0.5 ? side * grow * across : 0), py + (v > 0.5 ? grow + dy : -grow + dy) * k] as const; }; return `M${joined([c(0, 0), c(0.5, 0), c(1, 0), c(1, 1), c(0.5, 1), c(0, 1)])}Z`; };
  const block = (side: number, n: number) => `M${joined(range(9).map((i) => { const [px, py] = onPage(desk, side, i / 8, 1); return [px, py + n * 1.7 * k] as const; }))}`;
  const cover = turningPage({ ...desk, y: y - 2 }, turns[0]);
  // the cover bends: the part near the spine shows its inside first, the outer edge comes last
  const firstOutside = range(10).find((i) => cover.upper[i + 1][0] > cover.upper[i][0]) ?? 10;
  const outside = firstOutside < 10 ? `M${joined(cover.upper.slice(firstOutside))}L${joined(cover.lower.slice(firstOutside).reverse())}Z` : "";
  const leaves = [1, 2, 3].map((i) => { const { upper, lower } = turningPage(desk, turns[i]); return { i, upper, lower, isLeft: upper[10][0] < x }; });
  const pile = [...leaves.filter(({ isLeft }) => isLeft), ...leaves.filter(({ isLeft }) => !isLeft).reverse()];
  const left = soft(t, OPEN.to, 14); // the left half of the book comes up softly out of the inside of the cover
  const onCover = (u: number, v: number) => { const low = Math.min(9, Math.floor(u * 10)); const up = u * 10 - low; const c = (axis: 0 | 1) => mix(mix(cover.upper[low][axis], cover.upper[low + 1][axis], up), mix(cover.lower[low][axis], cover.lower[low + 1][axis], up), v); return [c(0), c(1)] as const; };
  const goldStar = (long: number, waist: number) => `M${joined(range(8).map((i) => { const a = (i / 8) * Math.PI * 2; const r = i % 2 ? waist * 1.4 : long; return onCover(0.5 + Math.sin(a) * r, 0.5 - Math.cos(a) * r * 1.25); }))}Z`;
  const flights = FLIGHTS.map((f) => {
    const k1 = (t - f.leaves) / RISE;
    if (k1 < 0 || k1 >= 1) return null;
    const side = f.page ? 1 : -1;
    const [cx, cy] = (f.page ? onWinter : onNorth)(f.from);
    const from = onPage(desk, side, 0.52 + side * cx * 0.385, 0.565 + cy * 0.4);
    const gate = gateOf(f.page, f.page ? page.right : page.left);
    return { ...f, k1, at: riseAt(from, gate, k1), tail: range(7).map((q) => riseAt(from, gate, Math.max(0, k1 - q * 0.036))) };
  });
  const wind = Math.sin(t * 0.06) * 1.5;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1={x - BOOK.wide * across} x2={x} y1="0" y2="0"><stop offset="0" stopColor="#FFF6DF" /><stop offset="0.78" stopColor="#F8E7C2" /><stop offset="1" stopColor="#C7A777" /></linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1={x} x2={x + BOOK.wide * across} y1="0" y2="0"><stop offset="0" stopColor="#D2B384" /><stop offset="0.2" stopColor="#FBEBC9" /><stop offset="1" stopColor="#FFF8E6" /></linearGradient>
        <linearGradient id={`${id}n`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y} y2={y + BOOK.deep * k}><stop offset="0" stopColor="#24377F" /><stop offset="1" stopColor="#0F1A4A" /></linearGradient>
        <linearGradient id={`${id}c`} gradientUnits="userSpaceOnUse" x1={x} x2={x + BOOK.wide * across} y1={y} y2={y + BOOK.deep * k}><stop offset="0" stopColor="#2F4BA8" /><stop offset="1" stopColor="#16245F" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <g transform={`translate(${n1(slide)} ${n1(rise)})`}>
          <path d={ellipse(x + (1 - turns[0]) * BOOK.wide * 0.5 * across, y + (BOOK.deep + 9) * k, BOOK.wide * across * (0.58 + 0.5 * turns[0]), 12 * k)} fill="#1B2A5C" opacity="0.3" />
          {/* cover, block of pages, ribbon */}
          <path d={edge(1, 6, 7)} fill="#16245F" stroke={INK} strokeWidth="2.4" />
          {isOpen && left < 1 && <path d={`M${joined(cover.upper)}L${joined([...cover.lower].reverse())}Z`} fill="#E9D5AE" stroke={INK} strokeWidth="2.8" />}
          {(isOpen ? [1, -1] : [1]).map((side) => <g key={side} opacity={side < 0 ? left : 1}>{side < 0 && <path d={edge(-1, 6, 7)} fill="#1D2F78" stroke={INK} strokeWidth="2.4" />}<path d={`${block(side, 4)}L${joined([...range(9).map((i) => onPage(desk, side, 1 - i / 8, 1))])}Z`} fill="#F1DDB4" stroke={INK} strokeWidth="1.6" /><path d={[1, 2, 3].map((n) => block(side, n)).join("")} fill="none" stroke="#B79A6B" strokeWidth="0.8" />
            {side > 0 ? <ChartPage desk={desk} side={1} t={t} id={id} /> : <ChartPage desk={desk} side={-1} t={t} id={id} print={soft(t, OPEN.to + 14, 10)} />}
          </g>)}
          {isOpen && <path d={`M${n1(x)} ${n1(y + 6 * k)}Q${n1(x + 9)} ${n1(y + 70 * k)} ${n1(x + 3)} ${n1(y + (BOOK.deep + 2) * k)}Q${n1(x + wind)} ${n1(y + (BOOK.deep + 16) * k)} ${n1(x + 10 + wind * 2)} ${n1(y + (BOOK.deep + 27) * k)}L${n1(x + 14 + wind * 2)} ${n1(y + (BOOK.deep + 21) * k)}L${n1(x + 19 + wind * 2)} ${n1(y + (BOOK.deep + 24) * k)}Q${n1(x + 8 + wind)} ${n1(y + (BOOK.deep + 12) * k)} ${n1(x + 9)} ${n1(y + (BOOK.deep + 2) * k)}Q${n1(x + 14)} ${n1(y + 70 * k)} ${n1(x + 3)} ${n1(y + 6 * k)}Z`} fill="#DD1F26" stroke={INK} strokeWidth="1.5" opacity={left} />}
          {/* the pages turn first, the cover before them all; once they lie, the chart comes through */}
          {turns[0] > 0.02 && t < LANDED + 14 && <g opacity={1 - soft(t, LANDED, 14)}>{pile.map(({ i, upper, lower }) => (
            <g key={i}><path d={`M${joined(upper)}L${joined([...lower].reverse())}Z`} fill={blend(Math.sin(Math.PI * turns[i]), "#FFF6DF", "#EBD6AC")} stroke={INK} strokeWidth="1.7" /><path d={range(7).map((q) => `M${joined(range(7).map((n) => { const u = 2 + n; const v = 0.14 + q * 0.12; return [mix(upper[u][0], lower[u][0], v), mix(upper[u][1], lower[u][1], v)] as const; }))}`).join("")} fill="none" stroke="#C9AE80" strokeWidth={1.5 * k} strokeDasharray={`${11 * k} ${4 * k}`} /></g>
          ))}</g>}
          {turns[0] < 1 && <g>
            <path d={`M${joined(cover.upper)}L${joined([...cover.lower].reverse())}Z`} fill="#E9D5AE" stroke={INK} strokeWidth="2.8" />
            {outside && <g clipPath={`url(#${id}o)`}>
              <clipPath id={`${id}o`}><path d={outside} /></clipPath>
              <path d={outside} fill={`url(#${id}c)`} />
              <path d={`M${joined([onCover(0.07, 0), onCover(0.07, 1)])}`} stroke="#0F1A4A" strokeWidth="3" />
              <path d={[0, 1].map((v) => `M${joined([onCover(1, v), onCover(0.83, v), onCover(1, v ? 0.83 : 0.17)])}Z`).join("") + goldStar(0.22, 0.045)} fill="#F2B632" stroke={INK} strokeWidth="1.5" /><path d={goldStar(0.12, 0.03)} fill="#FFF1B8" />
              <path d={[0.25, 0.285].map((r) => `M${joined(range(33).map((i) => { const a = (i / 32) * Math.PI * 2; return onCover(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r * 1.25); }))}Z`).join("")} fill="none" stroke="#FFC53D" strokeWidth={1.9 * k} />
            </g>}
            {outside && <path d={outside} fill="none" stroke={INK} strokeWidth="2.8" />}
          </g>}
          {t > OPEN.to + 28 && <Dividers desk={desk} t={t} />}
        </g>
        {/* first half of every flight: out of the chart and up beside the words, with gold dust behind it */}
        {flights.map((f) => f && <g key={f.index}>
          <path d={f.tail.slice(1).map(([px, py], q) => ellipse(px + Math.sin(q * 2.3 + t * 0.12) * 1.5, py + q, (2.3 - q * 0.3) * soft(f.k1, 0, 0.3) + 0.01)).join("")} fill="#FFB52E" stroke="#C97F16" strokeWidth="0.6" />
          <StarBead x={f.at[0]} y={f.at[1]} r={mix(0.3, beadSize(f.magnitude), soft(f.k1, 0, 0.6))} turn={beadTurn(t - f.leaves)} />
        </g>)}
      </g>
    </Full>
  );
};
/** The constellation: stars on this side of the object, their line and the piece of night inside it behind it. */
export const ConstellationRing: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const half = W / 2 / ((size * (H > W ? 1 : 1.5)) / 200);
  const night = EASE.inOut(ramp(t, JOINED - 6, JOINED + 26));
  const sway = (i: number) => [Math.sin(t * 0.045 + i * 1.3) * 0.8, Math.cos(t * 0.04 + i * 2.1) * 0.8] as const;
  const stars = RING.map((p, i) => {
    const flight = FLIGHTS.find((f) => f.place === i) ?? FLIGHTS[0];
    const age = t - flight.leaves - RISE;
    const [px, py] = settleAt(gateOf(flight.page, flight.page ? 100 + half : 100 - half), i, Math.max(0, age));
    const [dx, dy] = sway(i).map((v) => v * soft(age, 0, 34));
    return { i, age, x: px + dx, y: py + dy, home: [p.x + dx, p.y + dy] as const, r: beadSize(flight.magnitude), pulse: ramp(t, landedAt(i) - 20, landedAt(i) + 22) };
  });
  const lines = range(FLYERS).map((i) => { const [a, b] = [stars[i].home, stars[(i + 1) % FLYERS].home]; const k = lineAt(i, t); return k > 0 ? `M${n1(a[0])} ${n1(a[1])}L${n1(mix(a[0], b[0], k))} ${n1(mix(a[1], b[1], k))}` : ""; }).join("");
  const shape = `M${joined(stars.map((s) => s.home))}Z`;
  // a spark runs round the line for ever
  const lap = ((t - JOINED) * 0.055) % FLYERS;
  const spark = range(6).map((q) => { const s = (lap - q * 0.1 + FLYERS) % FLYERS; const [a, b] = [stars[Math.floor(s)].home, stars[(Math.floor(s) + 1) % FLYERS].home]; return [mix(a[0], b[0], s % 1), mix(a[1], b[1], s % 1)] as const; });
  const shot = ((t - JOINED - 40) % 110) / 44; // a shooting star inside the night, once in a while
  const inner = [[13, 2], [3, 6], [6, 9], [10, 13]] as const;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <clipPath id={`${id}s`}><path d={shape} /></clipPath>
          <radialGradient id={`${id}n`} gradientUnits="userSpaceOnUse" cx="100" cy="100" r="128"><stop offset="0" stopColor="#3B57B8" /><stop offset="0.55" stopColor="#1D2D74" /><stop offset="1" stopColor="#0D1640" /></radialGradient>
        </defs>
        {/* the rim of a star chart draws itself round the figure */}
        <g fill="none" stroke="#5B73C4" opacity={(0.75 * ramp(t, JOINED - 10, JOINED + 20)).toFixed(3)}>
          <path d={range(isLite ? 36 : 72).filter((i) => i / 72 < ramp(t, JOINED - 10, JOINED + 40)).map((i) => { const a = (i / (isLite ? 36 : 72)) * Math.PI * 2 + t * 0.0012; const [r, r2] = [119, i % 6 ? 122.5 : 126.5]; return `M${n1(100 + Math.cos(a) * r)} ${n1(97 + Math.sin(a) * r * 0.985)}L${n1(100 + Math.cos(a) * r2)} ${n1(97 + Math.sin(a) * r2 * 0.985)}`; }).join("")} strokeWidth="1.7" />
        </g>
        {night > 0 && <g clipPath={`url(#${id}s)`}>
          <circle cx="100" cy="98" r={n1(night * 150)} fill={`url(#${id}n)`} />
          <g opacity={ramp(night, 0.55, 1)}>
            <path d="M-20 170Q50 120 96 104T220 14" fill="none" stroke="#6E86DE" strokeWidth="44" opacity="0.26" /><path d="M-20 172Q50 124 96 108T220 18" fill="none" stroke="#A9B8F5" strokeWidth="17" opacity="0.24" /><path d="M40 128Q80 112 110 96T170 52" fill="none" stroke="#141F55" strokeWidth="5" opacity="0.6" />
            {[0, 1, 2].map((tone) => <path key={tone} d={range(isLite ? 40 : 105).filter((i) => i % 3 === tone).map((i) => ellipse(mix(-4, 204, pick(i, "acx")), mix(-6, 202, pick(i, "acy")), mix(0.5, 1.5, pick(i, "acr") ** 2) * (1 + 0.25 * Math.sin(t * 0.1 + i)))).join("")} fill={["#FFFFFF", "#CFE0FF", "#FFE3B0"][tone]} />)}
            <path d={[[24, 40], [178, 60], [30, 150], [168, 168], [98, 8]].map(([sx, sy], i) => sparkle(sx, sy, 6 * (1 + 0.18 * Math.sin(t * 0.11 + i * 1.7)))).join("")} fill="#FFFFFF" />
            {shot > 0 && shot < 1 && <path d={dartPath(mix(150, 10, Math.max(0, shot - 0.3)), mix(4, 66, Math.max(0, shot - 0.3)), mix(150, 10, shot), mix(4, 66, shot), 1.9 * Math.sin(Math.PI * shot) + 0.1)} fill="#FFF3C0" />}
          </g>
        </g>}
        {/* thin lines to the inner side, as on old maps */}
        <path d={inner.map(([a, b], i) => { const k = EASE.inOut(ramp(t, JOINED + 8 + i * 5, JOINED + 38 + i * 5)); const [p, q] = [stars[a].home, stars[b].home]; return k > 0 ? `M${n1(p[0])} ${n1(p[1])}L${n1(mix(p[0], q[0], k))} ${n1(mix(p[1], q[1], k))}` : ""; }).join("")} fill="none" stroke="#8FA8F5" strokeWidth="1.3" strokeDasharray="1 5" />
        <path d={lines} fill="none" stroke={INK} strokeWidth="6" /><path d={lines} fill="none" stroke="#FFC53D" strokeWidth="2.8" /><path d={lines} fill="none" stroke="#FFF3C0" strokeWidth="0.9" transform="translate(-.5 -.7)" />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {stars.map((s) => s.age >= 0 && <StarBead key={s.i} x={s.x} y={s.y} r={s.r * (1 + 0.05 * Math.sin(t * 0.09 + s.i * 1.9) * soft(s.age, 0, 34))} turn={beadTurn(s.age + RISE) + Math.sin(t * 0.05 + s.i) * 0.12 * soft(s.age, 0, 34)} pulse={s.pulse} />)}
        {t > JOINED + 4 && <g opacity={soft(t, JOINED + 4, 20)}><path d={spark.map(([px, py], q) => ellipse(px, py, 3.2 - q * 0.45)).join("")} fill="#FFFFFF" stroke="#E08A12" strokeWidth="0.9" /><path d={sparkle(spark[0][0], spark[0][1], 9, 0.12)} fill="#FFFFFF" stroke="#E08A12" strokeWidth="0.8" /></g>}
      </OnObject>
    </>
  );
};

/** Effects of pack 06: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack06 = {
  scene: { eclipse: EclipseSky, planetRings: RingsSky, starWarp: StarWarp, meteorShower: MeteorSky, constellation: AtlasTable },
  object: { eclipse: [EclipseDiamond, 8], planetRings: [RingsFront, 8], meteorShower: [MeteorStones, 8], constellation: [ConstellationRing, 6] },
} satisfies Pack;
