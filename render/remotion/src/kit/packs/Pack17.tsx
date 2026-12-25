import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { hump, inOut, settle, soft } from "./packTiming";
import { byTone, type Face, jagged, pathOf, prismFaces, type Spot } from "./pack17Facets";
import { BREAK, crackedAt, drawHalf, fitOf, type Flying, halfAt, hammerAt, HIT, HITS, insideOf, jolt, lipPath, pieceAt, type Plan, planOf, rim, ringPath, type Small, stoneOf } from "./pack17Geode";
import { crestAt, duneHeight, type Fall, fallsOf, flowAt, FOX_OUT, foxAt, heightAt, hopsAt, LEFT as HEAP_LEFT, type Low, lowOf, RIGHT as HEAP_RIGHT, streamAt, strengthOf, surfaceAt, TOP as SLAB_TOP, WIND } from "./pack17Dune";
import { caughtOf, crowdAt, degreesAt, type Drifting, driftAt, type Flake, type FlakeDrawing, giantAt, kindOf, RADIUS, shownFrom, swayOf, wideOf } from "./pack17Flake";
import { beadsAt, type Cluster, crownAt, crownTips, DIPPED, dayAt, dropAt, feetAt, type Glass, hangingAt, levelAt, type Table, tableOf, threadPath, wetAt } from "./pack17Growth";
import { objectPageOf, type Page, type ScenePage, scenePageOf } from "./pack17Page";
import { BANDS, brineAt, type Cube, CUBES, cubeFaces, cubeSize, type Field, type Flight, flightAt, grazeAt, netOf, type Plain, placeOn, type Pose, ridgeAt, waterAt } from "./pack17Salt";

/**
 * Minerals. Every effect has a scene behind everything and a layer in front of the object, both on one clock and in the
 * same units. Laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
/** A star of light with four points. */
const star = (x: number, y: number, r: number) => `M${n1(x)} ${n1(y - r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x - r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y - r)}Z`;
/** Faces of cut stone, one path per tone. They lie on a ground of the middle tone, so that no gaps show; strokes on hundreds of faces would cost a third of the time. */
/** Faces of a stone that turns: the light goes over them softly from one tone to the next. */
const TurningFacets: React.FC<{ faces: readonly Face[]; tones: readonly string[] }> = ({ faces, tones }) => <g stroke="none">{faces.map(({ points, tone, light = tone }, i) => { const low = Math.min(tones.length - 2, Math.floor(light)); return <path key={i} d={pathOf(points)} fill={blend(tones[low], tones[low + 1], soft(light - low, 0.2, 0.8))} />; })}</g>;
const Facets: React.FC<{ fill: readonly string[]; tones: readonly string[] }> = ({ fill, tones }) => <g stroke="none">{fill.map((d, i) => d && <path key={i} d={d} fill={tones[i]} />)}</g>;

/* ------------------------------------------------------------------ GeodeOpen */
const AMETHYST = ["#43208A", "#6A3EBB", "#9468DA", "#BD9CF0", "#EADFFE"];
const HUES = [
  { tones: ["#8F4E00", "#CC7E0A", "#F2A81D", "#FFD25C", "#FFF2C2"], bands: ["#8A7D6C", "#F6F1E6", "#D9A566", "#FFF6E0", "#B9691A"] }, // citrine
  { tones: ["#1C4A86", "#2F7BC2", "#66ADE5", "#A8D5F7", "#E8F6FF"], bands: ["#857E78", "#EEF4FA", "#8FA9CE", "#FFFFFF", "#2D639F"] }, // celestine
  { tones: ["#0E5A3D", "#1F8E5E", "#52BD86", "#99DFB3", "#E3F9E9"], bands: ["#80796A", "#F2F6EC", "#8DB49B", "#FFFFFF", "#1C7650"] }, // green fluorite
];
const ROCK = { fill: "#9A9082", light: "#BDB4A5", shade: "#756B60", deep: "#564E47", tones: ["#6B6258", "#81776B", "#978D7F", "#ABA293", "#C0B7A8"] };
/** The layers on the wall of the big stone, from the outside to the roots of the crystals. */
const AGATE: [number, string][] = [[1, "#7D7367"], [0.952, "#5D8F70"], [0.93, "#F7F3FC"], [0.905, "#8FA3CF"], [0.888, "#E3E8F7"], [0.868, "#B79BE8"], [0.85, "#F5EEFF"], [0.832, "#5A2FA6"]];
const RINGS = AGATE.map(([k]) => ringPath(k));
const LIPS = AGATE.map(([k]) => lipPath(k, 0.832));
const FIELD = ringPath(0.82);
const RIND_SHADE = pathOf([...range(30).map((i) => rim(mix(-0.12, 0.72, i / 29) * Math.PI, 0.995)), ...range(30).reverse().map((i) => rim(mix(-0.12, 0.72, i / 29) * Math.PI, 0.965))]);

/** The open stone behind the object: rind, agate, a field of crystals, longer ones on the wall. */
const GeodeBowl: React.FC<{ t: number }> = ({ t }) => {
  const { back, glitter, tips, wall } = insideOf();
  return (
    <>
      <path d={RINGS[0]} fill={AGATE[0][1]} stroke={INK} strokeWidth="3" /><path d={RIND_SHADE} fill={ROCK.deep} opacity="0.7" />
      {AGATE.slice(1).map(([k, color], i) => <path key={k} d={RINGS[i + 1]} fill={color} stroke={i === 0 || i === 6 ? INK : "none"} strokeWidth=".9" />)}
      <path d={FIELD} fill="#AB86E6" /><Facets fill={back} tones={["#6A41BC", "#8A60D2", "#AB86E6", "#C9AFF5", "#E9DEFE"]} />
      {glitter.map((d, i) => <path key={i} d={d} fill="#FBF7FF" opacity={n1(0.75 * Math.max(0, Math.sin(t / 15 + i * 2.1)) ** 2)} />)}
      {wall.map(({ fill, outline }, i) => <React.Fragment key={i}><path d={outline} fill={AMETHYST[2]} stroke={INK} strokeWidth="2.4" /><Facets fill={fill} tones={AMETHYST} /></React.Fragment>)}
      <path d={range(5).map((i) => { const s = Math.max(0, Math.sin(t / 14 + i * 1.27)) ** 6; const [x, y] = tips[(i * 17 + 5) % tips.length]; return s > 0.01 ? star(x, y, 11 * s) : ""; }).join("")} fill="#fff" />
    </>
  );
};
/** A piece of the front: rough outside, crystals inside, and an edge with thickness. */
const Chunk: React.FC<{ piece: ReturnType<typeof stoneOf>["pieces"][number]; at: Flying; t: number }> = ({ piece, at, t }) => {
  const deep = soft(t, BREAK, BREAK + 16); // the edge comes into sight when the piece comes loose
  const isInside = at.flip < 0;
  const squeeze = Math.max(0.12, Math.abs(at.flip));
  const shape = pathOf(piece.points);
  const line = 2.4 / Math.sqrt(at.k);
  return (
    <g transform={`translate(${n1(at.x)} ${n1(at.y)}) rotate(${n1(at.turn)}) scale(${(squeeze * at.k * (isInside ? -1 : 1)).toFixed(3)} ${at.k.toFixed(3)})`}>
      <path d={shape} transform={`translate(${n1(3.5 * deep)} ${n1(5 * deep)})`} fill={ROCK.deep} stroke={INK} strokeWidth={line} />
      <path d={shape} fill={isInside ? "#F3EDFB" : ROCK.tones[piece.tone]} stroke={INK} strokeWidth={line} />
      {isInside ? <Facets fill={piece.inner} tones={AMETHYST} /> : <path d={piece.pits.map(([x, y]) => ellipse(x, y, 2.6, 1.9)).join("")} fill={ROCK.shade} />}
    </g>
  );
};
const LICHEN: [number, number, number][] = [[52, 60, 9], [61, 66, 5.5], [44, 71, 4], [118, 172, 8], [130, 168, 5], [84, 30, 5], [150, 118, 6]];
/** The whole stone from outside, until the third blow. */
const RoughStone: React.FC<{ t: number }> = ({ t }) => {
  const { cracks, pits } = stoneOf();
  const run = crackedAt(t);
  const seen = cracks.map((points) => {
    const start = Math.hypot(points[0][0] - HIT[0], points[0][1] - HIT[1]) / 260; // the cracks across open when the long ones have come there
    const part = Math.max(0, Math.min(1, (run - start) / (1 - start)));
    // the tip of the crack runs on between two corners
    const at = part * (points.length - 1), i = Math.min(points.length - 2, Math.floor(at));
    return part > 0 ? [...points.slice(0, i + 1), [mix(points[i][0], points[i + 1][0], at - i), mix(points[i][1], points[i + 1][1], at - i)] as Spot] : [];
  }).filter((points) => points.length);
  const open = `M${seen.map((points) => points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")).join("M")}`;
  return (
    <>
      <path d={RINGS[0]} fill={ROCK.fill} />
      <path d={pathOf([...range(40).map((i) => rim(mix(-0.2, 0.92, i / 39) * Math.PI, 0.995)), ...range(40).reverse().map((i): Spot => { const a = mix(-0.2, 0.92, i / 39) * Math.PI; return rim(a, 0.98 - 0.3 * Math.sin(((i + 0.001) / 39) * Math.PI) - 0.02 * Math.cos(a * 9)); })])} fill={ROCK.shade} />
      <path d={pathOf([...range(24).map((i) => rim(mix(0.02, 0.72, i / 23) * Math.PI, 0.995)), ...range(24).reverse().map((i): Spot => { const a = mix(0.02, 0.72, i / 23) * Math.PI; return rim(a, 0.98 - 0.12 * Math.sin((i / 23) * Math.PI)); })])} fill={ROCK.deep} opacity="0.75" />
      <path d={pathOf([...range(24).map((i) => rim(mix(1.05, 1.62, i / 23) * Math.PI, 0.93)), ...range(24).reverse().map((i): Spot => { const a = mix(1.05, 1.62, i / 23) * Math.PI; return rim(a, 0.92 - 0.17 * Math.sin((i / 23) * Math.PI) + 0.012 * Math.cos(a * 14)); })])} fill={ROCK.light} />
      <path d="M22 118Q48 108 70 121T118 122M96 52Q120 60 142 55M30 92Q42 86 56 91M112 146Q140 140 168 149" fill="none" stroke={ROCK.shade} strokeWidth="2.600" />
      <path d={pits.map(({ at: [x, y], r }) => ellipse(x, y, r, r * 0.74)).join("")} fill={ROCK.deep} />
      <path d={pits.map(({ at: [x, y], r }) => (r > 1.8 ? `M${n1(x - r)} ${n1(y + r * 0.8)}Q${n1(x)} ${n1(y + r * 1.5)} ${n1(x + r)} ${n1(y + r * 0.7)}` : "")).join("")} fill="none" stroke={ROCK.light} strokeWidth="1" />
      <path d={LICHEN.map(([x, y, r]) => pathOf(range(18).map((i): Spot => { const a = (i / 18) * Math.PI * 2; const q = r * (0.8 + 0.3 * pick(i, `gl${x}`)); return [x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q * 0.8]; }))).join("")} fill="#D9B64A" stroke="#A98524" strokeWidth=".8" />
      <path d={LICHEN.map(([x, y, r]) => ellipse(x - r * 0.2, y, r * 0.36, r * 0.24) + ellipse(x + r * 0.55, y + r * 0.2, r * 0.2)).join("")} fill="#F0D987" />
      <path d={RINGS[0]} fill="none" stroke={INK} strokeWidth="3" />
      {seen.length > 0 && <><path d={open} fill="none" stroke={ROCK.light} strokeWidth={n1(1.6 + run * 2)} transform="translate(1.100 1.300)" /><path d={open} fill="none" stroke={INK} strokeWidth={n1(1.2 + run * 2.6)} />{t >= HITS[1] && <path d={open} fill="none" stroke="#B48CF5" strokeWidth={n1(Math.max(0, run - 0.45) * 2.4)} />}</>}
    </>
  );
};
/** A geologist's hammer, its hand end at 0 0: square steel head, a pick behind, a blue grip. */
const Hammer = () => (
  <>
    <path d="M-4.500 0L-4 -150H4L4.500 0Z" fill="#C98A4B" stroke={INK} strokeWidth="2.600" /><path d="M-2 -60V-146" stroke="#F0BE82" strokeWidth="1.800" /><path d="M2.400 -66V-140" stroke="#9A5F28" strokeWidth="1.500" />
    <path d="M-6.500 4Q-8 -30 -6 -62H6Q8 -30 6.500 4Q0 8 -6.500 4Z" fill="#1F6FEB" stroke={INK} strokeWidth="2.600" /><path d="M-6 -14H6M-6 -24H6M-6 -34H6M-6 -44H6" stroke="#1148A5" strokeWidth="2" /><path d="M-3.600 -2V-56" stroke="#A9CDFF" strokeWidth="1.700" />
    <path d="M-25 -172H-14L-9 -169H8Q26 -168 40 -154Q24 -161 8 -157H-9L-14 -153H-25Z" fill="#8C99B3" stroke={INK} strokeWidth="2.800" />
    <path d="M-23 -169.500H-14.500L-9.500 -166.500H8Q20 -166 28 -161.500" fill="none" stroke="#EAF0FA" strokeWidth="2.400" /><path d="M-23 -155H-14L-9 -159H6" fill="none" stroke="#5A6782" strokeWidth="2" /><path d="M-20.500 -171V-154" stroke="#5A6782" strokeWidth="1.500" />
    <path d="M-5 -175H5V-151H-5Z" fill="#6E7B96" stroke={INK} strokeWidth="2.200" /><path d="M-2.500 -172V-154" stroke="#C3CEE1" strokeWidth="1.700" />
  </>
);
const PIVOT: Spot = [284, 156];
/** Dust and splinters of the blows. Splinters fly freely, dust is stopped by the air within a few frames. */
const Blows: React.FC<{ t: number }> = ({ t }) => {
  const chips = HITS.flatMap((at, h) => { const age = (t - at) * 0.55; return age < 0 || age > 26 ? [] : range(h === 2 ? 14 : 7).map((i) => { const a = -mix(0.05, 0.62, pick(i + h * 20, "gca")) * Math.PI; const v = mix(3, 8, pick(i + h * 20, "gcv")); return { x: HIT[0] + Math.cos(a) * v * age, y: HIT[1] + Math.sin(a) * v * age + 0.3 * age * age, r: mix(1.4, 3.6, pick(i + h * 20, "gcr")) * inOut(age, 26, 3, 10), a: age * mix(-0.5, 0.5, pick(i, "gcs")) }; }); });
  const puffs = HITS.flatMap((at, h) => { const age = (t - at) * 0.6; return age < 0 || age > 30 ? [] : range(h === 2 ? 16 : 5).map((i) => { const a = h === 2 ? (i / 16) * Math.PI * 2 : -mix(-0.1, 0.8, i / 4) * Math.PI; const from: Spot = h === 2 ? rim(a, 0.97) : HIT; const way = (h < 2 ? 22 : Math.sin(a) < -0.5 ? 5 : 18) * /* it stays under the brand mark */ (1 - Math.exp(-age / 7)); return { x: from[0] + Math.cos(a) * way, y: from[1] + Math.sin(a) * way - age * 0.2, r: (h === 2 ? 11 : 7) * (0.6 + 0.6 * pick(i, "gdr")) * soft(age, 0, 9) * (1 - soft(age, 9, 30)) }; }); }).filter(({ r }) => r > 0.05);
  return (
    <>
      <path d={puffs.map(({ x, y, r }) => ellipse(x, y, r)).join("")} fill="#B9AFA0" stroke="#8D8375" strokeWidth="1.200" opacity="0.85" />
      <path d={puffs.map(({ x, y, r }) => ellipse(x - r * 0.2, y - r * 0.25, r * 0.66)).join("")} fill="#DDD6CA" opacity="0.9" />
      <path d={chips.map(({ x, y, r, a }) => pathOf([[x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r], [x + Math.cos(a + 2.2) * r, y + Math.sin(a + 2.2) * r], [x + Math.cos(a + 4) * r, y + Math.sin(a + 4) * r * 1.2]])).join("")} fill={ROCK.fill} stroke={INK} strokeWidth="1.100" />
    </>
  );
};

/** Basalt, as it stands in old lava: six-sided columns, broken off at different heights. */
type Column = { x: number; half: number; top: number; foot: number };
const columnsOf = (from: number, to: number, wide: number, seed: string, topAt: (s: number, i: number) => number, footAt: (s: number) => number): Column[] => {
  const list: Column[] = [];
  for (let x = from, i = 0; x < to; i++) { const w = wide * mix(0.75, 1.3, pick(i, `${seed}w`)); const s = (x + w / 2 - from) / (to - from); list.push({ x: x + w / 2, half: w / 2 + 0.3, top: topAt(s, i), foot: footAt(s) }); x += w; }
  return list;
};
const Basalt: React.FC<{ list: Column[]; tones: readonly [string, string, string, string]; seed: string }> = ({ list, tones, seed }) => {
  const bent = list.map((column, i) => ({ ...column, cap: column.half * 0.42, a: column.x - column.half * mix(0.25, 0.6, pick(i, `${seed}a`)), b: column.x + column.half * mix(0.2, 0.62, pick(i, `${seed}b`)) }));
  const [lit, front, dark, cut] = tones;
  return (
    <g stroke={INK} strokeWidth="1.500">
      <path d={bent.map(({ x, half, top, foot, cap, a, b }) => pathOf([[x - half, top], [a, top + cap], [b, top + cap], [x + half, top], [x + half, foot], [x - half, foot]])).join("")} fill={front} />
      <path d={bent.map(({ x, half, top, foot, cap, a }) => pathOf([[x - half + 0.7, top], [a, top + cap], [a, foot], [x - half + 0.7, foot]])).join("")} fill={lit} stroke="none" />
      <path d={bent.map(({ x, half, top, foot, cap, b }) => pathOf([[b, top + cap], [x + half - 0.7, top], [x + half - 0.7, foot], [b, foot]])).join("")} fill={dark} stroke="none" />
      <path d={bent.flatMap(({ x, half, top, foot, cap, a, b }, i) => range(4).map((j) => { const y = mix(top + cap * 2, foot, (j + 0.2 + pick(i * 4 + j, `${seed}y`) * 0.7) / 4); return pick(i * 4 + j, `${seed}j`) > 0.35 ? `M${n1(x - half)} ${n1(y)}L${n1(a)} ${n1(y + cap * 0.7)}H${n1(b)}L${n1(x + half)} ${n1(y)}` : ""; })).join("")} fill="none" strokeWidth=".9" opacity="0.55" />
      <path d={bent.map(({ x, half, top, cap, a, b }) => pathOf([[x - half, top], [a + half * 0.1, top - cap], [b, top - cap], [x + half, top], [b, top + cap], [a, top + cap]])).join("")} fill={cut} />
      <path d={bent.filter((_, i) => pick(i, `${seed}m`) > 0.5).map(({ x, half, top, cap }) => `M${n1(x - half)} ${n1(top)}Q${n1(x - half * 0.6)} ${n1(top - cap * 1.9)} ${n1(x)} ${n1(top - cap * 1.2)}T${n1(x + half)} ${n1(top)}Q${n1(x + half * 0.8)} ${n1(top + cap * 2.4)} ${n1(x + half * 0.42)} ${n1(top + cap * 0.9)}T${n1(x - half * 0.3)} ${n1(top + cap * 1.3)}T${n1(x - half)} ${n1(top)}Z`).join("")} fill="#7BAE4F" strokeWidth="1.100" />
      <path d={bent.filter((_, i) => pick(i, `${seed}m`) > 0.5).map(({ x, half, top, cap }) => `M${n1(x - half * 0.6)} ${n1(top - cap * 0.6)}Q${n1(x - half * 0.2)} ${n1(top - cap * 1.1)} ${n1(x + half * 0.3)} ${n1(top - cap * 0.5)}`).join("")} fill="none" stroke="#B5D98A" strokeWidth="1.400" />
    </g>
  );
};
const BASALT = { far: ["#A9ACB4", "#8A8E9A", "#6D717F", "#C6C9CF"], near: ["#8F8F92", "#6C6D75", "#4C4E59", "#B2B3B6"] } as const;
/** Fern: fronds that bend over, leaflets on both sides. */
const fern = (x: number, y: number, size: number, t: number, seed: number) => range(5).map((f) => {
  const lean = mix(-1.15, 1.15, f / 4) + Math.sin(t / 24 + f + seed) * 0.05;
  const at = (s: number): Spot => [x + Math.sin(lean * (0.5 + s * 0.8)) * size * s, y - Math.cos(lean * (0.4 + s * 0.8)) * size * s];
  const stem = range(7).map((i) => at(i / 6));
  return `M${stem.map(([a, b]) => `${n1(a)} ${n1(b)}`).join("L")}` + range(6).map((i) => { const [a, b] = at((i + 1) / 7); const [c, d] = at((i + 1.6) / 7); const l = 0.34 * size * (1 - i / 7.5); const h = Math.hypot(c - a, d - b) || 1; const [ux, uy] = [(c - a) / h, (d - b) / h]; return `M${n1(a)} ${n1(b)}l${n1((ux * 0.5 - uy) * l)} ${n1((uy * 0.5 + ux) * l)}M${n1(a)} ${n1(b)}l${n1((ux * 0.5 + uy) * l)} ${n1((uy * 0.5 - ux) * l)}`; }).join("");
}).join("");

/** One of the small stones: whole, struck, open in two halves that rock and come to rest. */
const SmallStone: React.FC<{ small: Small; t: number }> = ({ small, t }) => {
  const { x, ground, r, seed, opensAt } = small;
  const { tones, bands } = HUES[small.hue];
  const age = t - opensAt;
  const whole = 1 - soft(age, 12, 24); // the stone melts into its two halves, which still stand close together
  const wholeStone = () => {
    const outline = pathOf(range(30).map((i): Spot => { const a = (i / 30) * Math.PI * 2; const q = r * (1 + 0.03 * Math.cos(2 * a + seed) + 0.022 * Math.cos(3 * a + seed * 2.3) + 0.013 * Math.cos(5 * a + seed * 3.1)); return [Math.cos(a) * q, Math.sin(a) * q]; }));
    return (
      <g transform={`translate(${n1(x)} ${n1(ground - r)})`} opacity={whole < 1 ? whole.toFixed(3) : undefined}>
        {age < 12 && <path d={ellipse(3, r * 0.98, r * 1.02, r * 0.2)} fill={INK} opacity="0.22" />}
        <path d={outline} fill={ROCK.fill} stroke={INK} strokeWidth="2.200" />
        <path d={`M${n1(r * 0.9)} ${n1(-r * 0.3)}A${r} ${r} 0 0 1 ${n1(-r * 0.75)} ${n1(r * 0.62)}Q${n1(r * 0.5)} ${n1(r * 0.6)} ${n1(r * 0.9)} ${n1(-r * 0.3)}Z`} fill={ROCK.shade} />
        <path d={`M${n1(-r * 0.8)} ${n1(-r * 0.2)}Q${n1(-r * 0.6)} ${n1(-r * 0.86)} ${n1(r * 0.1)} ${n1(-r * 0.88)}Q${n1(-r * 0.45)} ${n1(-r * 0.6)} ${n1(-r * 0.8)} ${n1(-r * 0.2)}Z`} fill={ROCK.light} />
        <path d={range(9).map((i) => { const a = pick(i, `gq${seed}`) * 6.28; const q = r * 0.8 * Math.sqrt(pick(i, `gw${seed}`)); return ellipse(Math.cos(a) * q, Math.sin(a) * q, 1.7, 1.2); }).join("")} fill={ROCK.deep} />
        {age > 0 && <path opacity={soft(age, 0, 6).toFixed(3)} d={`M${jagged([0, -r], [0, r], 9, 0.22, `gz${seed}`).map(([a, b]) => `${n1(a)} ${n1(b)}`).join("L")}`} fill="none" stroke={INK} strokeWidth={n1(3.7 * soft(age, 0, 12))} />}
      </g>
    );
  };
  if (age < 12) return wholeStone();
  return (
    <>
      {[-1, 1].map((side) => {
        const half = halfAt(small, side, age - 12);
        const { back, shade, layers, crystals } = drawHalf(half, seed);
        const glint = Math.max(0, Math.sin(t / 15 + side * 1.4 + seed)) ** 8;
        return (
          <g key={side} transform={`translate(${n1(half.x)} ${n1(half.y)})`}>
            <path d={ellipse(3, r * 0.98, r * 0.95, r * 0.18)} fill={INK} opacity="0.22" />
            <path d={back} fill={ROCK.fill} stroke={INK} strokeWidth="2.200" /><path d={shade} fill={ROCK.shade} />
            {layers.map((d, i) => <path key={i} d={d} fill={bands[i]} stroke={i === 0 || i === 4 ? INK : "none"} strokeWidth={i ? 0.7 : 1.7} />)}
            <Facets fill={crystals} tones={tones} />
            {glint > 0.01 && <path d={star(side * -r * 0.12, -r * 0.2, glint * 10 * soft(age, 30, 50))} fill="#fff" />}
          </g>
        );
      })}
      {whole > 0 && wholeStone()}
    </>
  );
};
/** A wall lizard sits on the rock in the sun, and is gone when it cracks. */
const Lizard: React.FC<{ x: number; groundAt: (x: number) => number; t: number }> = ({ x, groundAt, t }) => {
  const runs = Math.max(0, t - HITS[1] - 4) * 0.6;
  // it darts off, and looks round the corner again when all is quiet
  const back = t - 196;
  if (runs > 46 && back < 0) return null;
  const isBack = back >= 0;
  const darts = [0, 26, 44].reduce((sum, at) => sum + soft(back, at, at + 22) / 3, 0);
  const go = isBack ? -90 + 90 * darts : runs * 0.35 * Math.min(runs, 9);
  if (isBack) return <LizardBody x={x + go} y={groundAt(x + go)} runs={darts * 14} isRunning={hump(back % 24, 24)} />;
  return <LizardBody x={x + go} y={groundAt(x + go)} runs={runs} isRunning={soft(runs, 0, 6)} />;
};
const LizardBody: React.FC<{ x: number; y: number; runs: number; isRunning: number }> = ({ x, y, runs, isRunning }) => {
  const wave = (s: number) => Math.sin(s * 5 - runs * 1.7) * mix(1.3, 2.6, isRunning) * (0.3 + s * 0.7);
  const spine = range(16).map((i): Spot => [x + 10 - i * 2.9, y - 3 + (i > 7 ? wave((i - 7) / 8) * 0.9 + (i - 7) * 0.32 : wave(i / 9) * 0.25)]);
  const wide = [1.6, 2.6, 2.2, 2, 2.8, 3.1, 2.9, 2.3, 1.8, 1.5, 1.2, 1, 0.8, 0.6, 0.4, 0.2];
  const legs = [[3, 1], [7, -1]].map(([i, way]) => { const [a, b] = spine[i]; const step = mix(way * 2, Math.sin(runs * 1.7 + i) * 3, isRunning); return `M${n1(a)} ${n1(b + 1)}l${n1(step)} 3.200l2 .6M${n1(a - 1)} ${n1(b - 1)}l${n1(-step - 1)} -2.800`; }).join("");
  return (
    <g>
      <path d={legs} fill="none" stroke={INK} strokeWidth="2.600" /><path d={legs} fill="none" stroke="#7FA845" strokeWidth="1.200" />
      <path d={pathOf([...spine.map(([a, b], i): Spot => [a, b - wide[i]]), ...spine.map(([a, b], i): Spot => [a, b + wide[i]]).reverse()])} fill="#8DB84E" stroke={INK} strokeWidth="1.500" />
      <path d={`M${spine.slice(2, 13).map(([a, b]) => `${n1(a)} ${n1(b)}`).join("L")}`} fill="none" stroke="#4E6E25" strokeWidth="1.300" strokeDasharray="1.500 2.200" />
      <circle cx={n1(spine[0][0] - 1.2)} cy={n1(spine[0][1] - 1)} r=".9" fill={INK} />
    </g>
  );
};
const MinerSign: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  // the ground shakes when the pieces land
  const shake = settle(t - 140, 3, 46);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(-3 + shake)})`} stroke={INK} strokeWidth="1.800">
      <path d="M-3 0V-62H3V0Z" fill="#A9713B" /><path d="M1 -1V-60" stroke="#7C4C1F" strokeWidth="1.400" />
      <path d="M-34 -58L-31 -37L32 -38L38 -47L33 -57Z" fill="#D9A566" /><path d="M-30 -54.500L31 -53.800M-29 -41.500L4 -41.800M12 -41.900L30 -41.700" stroke="#B07A3A" strokeWidth="1" /><path d="M-32.500 -56.300L32 -55.400" stroke="#F6D6A4" strokeWidth="1.400" />
      <text x="-1" y="-42.500" fontSize="13.500" fill={INK} letterSpacing=".5" {...LETTERS}>GLÜCK AUF</text>
    </g>
  );
};
/** The quarry under the words of a Short, or a shelf of rock on each side of the object on a wide page. */
const Quarry: React.FC<{ page: ScenePage; t: number }> = ({ page, t }) => {
  const up = 1 - EASE.out(ramp(t, 0, 32));
  if (page.isShort) {
    const high = page.words.bottom + 14;
    return (
      <g transform={`translate(0 ${n1(up * 200)})`}>
        <Basalt list={columnsOf(-90, 290, 21, "gb", (s, i) => high + 10 + 34 * Math.sin(s * Math.PI) ** 2 - 14 * (pick(i, "gbt") - 0.5), () => 446)} tones={BASALT.far} seed="gb" />
        <Basalt list={columnsOf(-92, -8, 24, "gl", (s, i) => high + 34 + 44 * s - 9 * pick(i, "glt"), () => 456)} tones={BASALT.near} seed="gl" />
        <Basalt list={columnsOf(206, 296, 24, "gr", (s, i) => high + 80 - 46 * s - 9 * pick(i, "grt"), () => 456)} tones={BASALT.near} seed="gr" />
        <Lizard x={-34} groundAt={(x) => high + 9 + 34 * Math.sin(((x + 90) / 380) * Math.PI) ** 2} t={t} />
        <path d={`M-90 440Q-40 430 20 436T140 432T290 438V530H-90Z`} fill="#C79C6C" stroke={INK} strokeWidth="2" />
        <path d="M-90 462Q0 450 100 460T290 456V530H-90Z" fill="#B58655" /><path d="M-90 500Q20 488 110 498T290 494V530H-90Z" fill="#9C6E41" />
        <path d={range(46).map((i) => { const y = mix(442, 519, pick(i, "ggy")); const r = mix(1, 3.2, pick(i, "ggr")) * mix(0.7, 1.3, (y - 440) / 80); return ellipse(mix(-78, 278, pick(i, "ggx")), y, r * 1.3, r * 0.8); }).join("")} fill="#8A7D6C" stroke={INK} strokeWidth=".8" />
        <MinerSign x={176} y={455} t={t} />
        <path d={fern(28, 452, 24, t, 1) + fern(-6, 446, 17, t, 4) + fern(262, 452, 26, t, 2)} fill="none" stroke={INK} strokeWidth="3" /><path d={fern(28, 452, 24, t, 1) + fern(-6, 446, 17, t, 4) + fern(262, 452, 26, t, 2)} fill="none" stroke="#4E9A4B" strokeWidth="1.500" />
      </g>
    );
  }
  return (
    <>
      {([[page.left - 10, -58, 1], [262, page.right + 10, -1]] as const).map(([from, to, way]) => {
        const outside = (s: number) => (way > 0 ? 1 - s : s); // the shelf hangs lower towards the edge of the picture
        return (
          <g key={way} transform={`translate(${n1(-way * up * 300)} 0)`}>
            <Basalt list={way > 0 ? columnsOf(from, -176, 23, "gfl", (s, i) => 74 + 66 * s ** 1.4 - 10 * pick(i, "gfl"), () => 170) : columnsOf(392, to, 23, "gfr", (s, i) => 140 - 62 * s ** 0.8 - 10 * pick(i, "gfr"), () => 170)} tones={BASALT.far} seed={`gf${way}`} />
            <Basalt list={columnsOf(from, to, 21, `gb${way}`, (_, i) => 160 + 5 * pick(i, `gt${way}`), (s) => 183 + 13 * outside(s) + 6 * Math.sin(s * 40))} tones={BASALT.near} seed={`gb${way}`} />
            <path d={`M${from} 163Q${(from + to) / 2} 155 ${to} 163L${to - 6 * way} 178Q${(from + to) / 2} 184 ${from} 180Z`} fill="#C79C6C" stroke={INK} strokeWidth="1.800" />
            <path d={range(20).map((i) => ellipse(mix(from + 8, to - 8, pick(i, `gu${way}`)), mix(164, 177, pick(i, `gv${way}`)), 2.4, 1.4)).join("")} fill="#8A7D6C" stroke={INK} strokeWidth=".7" />
            {way > 0 ? <Lizard x={-190} groundAt={() => 159} t={t} /> : <MinerSign x={456} y={169} t={t} />}
          </g>
        );
      })}
    </>
  );
};
const piecesNow = (page: Page, plan: Plan, t: number) => stoneOf().pieces.map((piece) => ({ piece, at: pieceAt(piece, t, page, plan), isClear: t - BREAK - piece.delay > 32 }));
export const GeodeScene: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = scenePageOf(zone, W, H);
  const plan = planOf(page);
  const pop = EASE.outBack(ramp(t, 0, 24));
  const up = 1 - EASE.out(ramp(t, 0, 32));
  const loose = t < BREAK ? [] : piecesNow(page, plan, t).filter(({ isClear }) => isClear);
  // what lies behind the small stones is drawn first; while they fall, all of them pass in front
  const chunks = (isFar: boolean) => loose.filter(({ piece, at }) => (at.landedFor > 6 && plan.landings(piece.side, piece.order).ground < plan.middle) === isFar).map(({ piece, at }) => <Chunk key={`${piece.side}${piece.order}`} piece={piece} at={at} t={t} />);
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <Quarry page={page} t={t} />
        {chunks(true)}
        {plan.small.map((small) => <g key={small.x} transform={page.isShort ? `translate(0 ${n1(up * 200)})` : `translate(${n1(Math.sign(small.x - 100) * up * 300)} 0)`}><SmallStone small={small} t={t} /></g>)}
        {chunks(false)}
        <g transform={`translate(${n1(page.x(100))} ${n1(page.y(190))}) scale(${(page.k * fitOf(page) * mix(0.5, 1, pop)).toFixed(3)}) translate(-100 -190)`} opacity={soft(t, 0, 14)}><GeodeBowl t={t} /></g>
      </g>
    </Full>
  );
};
export const GeodeFront: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = objectPageOf(size, room, W, H);
  const plan = planOf(page);
  const pop = EASE.outBack(ramp(t, 0, 24));
  const push = jolt(t);
  const { foot } = insideOf();
  return (
    <OnObject size={size} opacity={seen}>
      <g transform={`translate(100 190) scale(${(fitOf(page) * mix(0.5, 1, pop)).toFixed(3)}) translate(-100 -190)`} opacity={soft(t, 0, 14)}>
        {LIPS.map((d, i) => <path key={i} d={d} fill={AGATE[i][1]} stroke={i === 1 || i === 7 ? INK : "none"} strokeWidth=".9" />)}
        {foot.map(({ fill, outline }, i) => <React.Fragment key={i}><path d={outline} fill={AMETHYST[2]} stroke={INK} strokeWidth="2.400" /><Facets fill={fill} tones={AMETHYST} /></React.Fragment>)}
      </g>
      {t >= BREAK && <g transform={page.to}>{piecesNow(page, plan, t).filter(({ isClear }) => !isClear).map(({ piece, at }) => <Chunk key={`${piece.side}${piece.order}`} piece={piece} at={at} t={t} />)}</g>}
      {/* the whole stone melts into its loose pieces, which still stand where they were */}
      {t < BREAK + 9 && <g transform={`translate(100 190) scale(${(fitOf(page) * mix(0.5, 1, pop)).toFixed(3)}) translate(-100 -190)`} opacity={(soft(t, 0, 14) * (1 - soft(t, BREAK, BREAK + 9))).toFixed(3)}><g transform={`translate(${n1(-push * 1.8)} ${n1(push * 1.3)})`}><RoughStone t={t} /></g></g>}
      {t < BREAK + 60 && <Blows t={t} />}
      {t < BREAK + 46 && <g transform={`translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${n1(hammerAt(t))}) translate(0 26) scale(0.92)`} opacity={(1 - soft(t, BREAK + 24, BREAK + 46)).toFixed(3)}><Hammer /></g>}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ CrystalGrow */
/** Food colours of the crystals: blue, green (where both meet), yellow. */
const DYES = [
  { tones: ["#0D3F9E", "#1E66DB", "#5296F4", "#97C4FC", "#E1EEFF"], liquid: "#3F86EE", deep: "#1C5CC9", thread: "#2E72DE" },
  { tones: ["#0B5C3B", "#189561", "#48C189", "#92E0B5", "#E2F9EA"], liquid: "#3DBB82", deep: "#178A58", thread: "#2BA36E" },
  { tones: ["#A85A00", "#E08E0B", "#FFBC2B", "#FFDA73", "#FFF6D2"], liquid: "#FFC13A", deep: "#E8960F", thread: "#F0A01C" },
];
const Clusters: React.FC<{ list: Cluster; edge?: number }> = ({ list, edge = 2.6 }) => (
  <>
    {list.map(({ key, hue, fill, outline, layers }) => outline && (
      <React.Fragment key={key}>
        <path d={outline} fill={DYES[hue].tones[2]} stroke={INK} strokeWidth={edge} /><Facets fill={fill} tones={DYES[hue].tones} />
        {layers && <path d={layers} fill="none" stroke="#fff" strokeWidth="1.100" opacity="0.75" />}
      </React.Fragment>
    ))}
  </>
);
/** Cotton thread: twisted, dry it is white, wet it takes the colour of the solution. */
const Thread: React.FC<{ dry: string; wet?: string; color: string; wide?: number }> = ({ dry, wet, color, wide = 2.6 }) => (
  <g fill="none">
    <path d={dry} stroke={INK} strokeWidth={wide + 1.8} /><path d={dry} stroke="#FBF6EA" strokeWidth={wide} />
    {wet && <path d={wet} stroke={color} strokeWidth={wide} />}
    <path d={dry} stroke={INK} strokeWidth={wide} strokeDasharray=".7 2.600" strokeLinecap="butt" opacity="0.35" />
  </g>
);
/** A pencil that lies across, long enough for the object to stand on. */
const Pencil: React.FC<{ from: number; to: number; y: number; r?: number }> = ({ from, to, y, r = 5.4 }) => (
  <g stroke={INK} strokeWidth="1.900">
    <path d={pathOf([[from + r * 2.6, y - r], [to - r * 2.6, y - r], [to - r * 2.6, y + r], [from + r * 2.6, y + r]])} fill="#F2A900" />
    <path d={`M${n1(from + r * 2.6)} ${n1(y - r + 0.9)}H${n1(to - r * 2.6)}V${n1(y - r * 0.42)}H${n1(from + r * 2.6)}Z`} fill="#FFDC6B" stroke="none" /><path d={`M${n1(from + r * 2.6)} ${n1(y + r * 0.45)}H${n1(to - r * 2.6)}V${n1(y + r - 0.9)}H${n1(from + r * 2.6)}Z`} fill="#C47F00" stroke="none" />
    <path d={`M${n1(to - r * 2.6)} ${n1(y - r)}L${n1(to)} ${n1(y)}L${n1(to - r * 2.6)} ${n1(y + r)}Q${n1(to - r * 3.3)} ${n1(y + r * 0.6)} ${n1(to - r * 2.6)} ${n1(y + r * 0.36)}Q${n1(to - r * 3.4)} ${n1(y)} ${n1(to - r * 2.6)} ${n1(y - r * 0.36)}Q${n1(to - r * 3.3)} ${n1(y - r * 0.6)} ${n1(to - r * 2.6)} ${n1(y - r)}Z`} fill="#F1CD9A" />
    <path d={pathOf([[to - r * 0.9, y - r * 0.34], [to, y], [to - r * 0.9, y + r * 0.34]])} fill={INK} />
    <path d={pathOf([[from + r * 1.5, y - r], [from + r * 2.8, y - r], [from + r * 2.8, y + r], [from + r * 1.5, y + r]])} fill="#C3CEE1" /><path d={`M${n1(from + r * 1.5)} ${n1(y - r)}H${n1(from + r * 0.7)}Q${n1(from)} ${n1(y)} ${n1(from + r * 0.7)} ${n1(y + r)}H${n1(from + r * 1.5)}Z`} fill="#F07F86" />
  </g>
);
const SQUASH = 0.17; // how flat a circle on the table looks
/** What is in the glass and the glass itself. The children hang in the solution. */
const Jar: React.FC<{ glass: Glass; level: number; waves?: number; children?: React.ReactNode }> = ({ glass, level, waves = -1, children }) => {
  const { x, ground, half, tall, hue } = glass;
  const { liquid, deep, tones } = DYES[hue];
  const flat = half * SQUASH;
  const [rim, neck] = [ground - tall, ground - tall * 0.86];
  const body = `M${n1(x - half * 0.86)} ${n1(rim + 3)}V${n1(neck - 3)}Q${n1(x - half)} ${n1(neck + 2)} ${n1(x - half)} ${n1(neck + 13)}V${n1(ground - 7)}Q${n1(x - half)} ${n1(ground + flat * 0.6)} ${n1(x)} ${n1(ground + flat * 0.75)}T${n1(x + half)} ${n1(ground - 7)}V${n1(neck + 13)}Q${n1(x + half)} ${n1(neck + 2)} ${n1(x + half * 0.86)} ${n1(neck - 3)}V${n1(rim + 3)}Z`;
  const top = mix(ground - 6, neck + 8, level);
  const wide = half - 3.4;
  const salt = range(9).map((i) => prismFaces({ x: x + mix(-0.8, 0.8, i / 8) * wide, y: ground - 2 + 3 * Math.sin((i / 8) * Math.PI), angle: -Math.PI / 2 + mix(-0.9, 0.9, pick(i, `js${x}`)), long: mix(5, 14, pick(i, `jl${x}`)) * (1.2 - level * 0.35), wide: 2.7, tip: 4, turn: i, sides: 4 }));
  const fill = byTone(salt.flatMap(({ faces }) => faces));
  return (
    <>
      {/* its shadow is coloured: light goes through the solution */}
      <path d={`M${n1(x - half * 0.8)} ${n1(ground + flat * 0.4)}L${n1(x + half * 1.15)} ${n1(ground - 5)}Q${n1(x + half * 1.9)} ${n1(ground + 2)} ${n1(x + half * 1.75)} ${n1(ground + 11)}Q${n1(x + half * 0.9)} ${n1(ground + 19)} ${n1(x - half * 0.4)} ${n1(ground + flat * 0.8)}Z`} fill={INK} opacity="0.2" />
      <path d={`M${n1(x + half * 0.5)} ${n1(ground + 5)}Q${n1(x + half * 1.6)} ${n1(ground)} ${n1(x + half * 1.55)} ${n1(ground + 8)}Q${n1(x + half * 1.1)} ${n1(ground + 14)} ${n1(x + half * 0.3)} ${n1(ground + 9)}Z`} fill={tones[2]} opacity="0.85" /><path d={`M${n1(x + half * 0.9)} ${n1(ground + 5.5)}Q${n1(x + half * 1.35)} ${n1(ground + 3)} ${n1(x + half * 1.36)} ${n1(ground + 7)}Q${n1(x + half * 1.15)} ${n1(ground + 9)} ${n1(x + half * 0.8)} ${n1(ground + 8)}Z`} fill={tones[4]} />
      <path d={body} fill="#EAF2FB" opacity="0.72" />
      <path d={`M${n1(x - half * 0.86)} ${n1(rim + 2)}A${n1(half * 0.86)} ${n1(flat * 0.86)} 0 0 1 ${n1(x + half * 0.86)} ${n1(rim + 2)}`} fill="none" stroke={INK} strokeWidth="1.300" />
      <path d={`M${n1(x - wide)} ${n1(top)}V${n1(ground - 8)}Q${n1(x - wide)} ${n1(ground + flat * 0.3)} ${n1(x)} ${n1(ground + flat * 0.42)}T${n1(x + wide)} ${n1(ground - 8)}V${n1(top)}Z`} fill={liquid} />
      <path d={`M${n1(x + wide * 0.45)} ${n1(top)}H${n1(x + wide)}V${n1(ground - 8)}Q${n1(x + wide)} ${n1(ground + flat * 0.3)} ${n1(x)} ${n1(ground + flat * 0.42)}Q${n1(x + wide * 0.62)} ${n1(ground - 8)} ${n1(x + wide * 0.45)} ${n1(top)}Z`} fill={deep} opacity="0.55" />
      <path d={ellipse(x, top, wide, flat * 0.9)} fill={tones[3]} stroke={deep} strokeWidth="1.400" />
      {waves >= 0 && waves < 36 && <path d={ellipse(x, top, 2 + waves * 0.9, (2 + waves * 0.9) * SQUASH) + (waves > 7.6 ? ellipse(x, top, waves * 0.8 - 6, (waves * 0.8 - 6) * SQUASH) : "")} fill="none" stroke="#fff" strokeWidth={n1(1.8 * soft(waves, 0, 4) * (1 - soft(waves, 10, 36)))} />}
      <path d={salt.map(({ outline }) => pathOf(outline)).join("")} fill={tones[2]} stroke={INK} strokeWidth="1.700" /><Facets fill={fill} tones={tones} />
      {children}
      {/* the glass in front: edges, reflections of the window, the thick rim */}
      <path d={`M${n1(x - half * 0.8)} ${n1(neck + 14)}V${n1(ground - 14)}M${n1(x - half * 0.64)} ${n1(neck + 12)}V${n1(ground - 40)}`} fill="none" stroke="#fff" strokeWidth={n1(half * 0.09)} opacity="0.85" /><path d={`M${n1(x + half * 0.84)} ${n1(neck + 18)}V${n1(ground - 18)}`} fill="none" stroke="#fff" strokeWidth="1.700" opacity="0.65" />
      <path d={body} fill="none" stroke={INK} strokeWidth="2.400" />
      <path d={`M${n1(x - half * 0.92)} ${n1(rim)}A${n1(half * 0.92)} ${n1(flat)} 0 0 0 ${n1(x + half * 0.92)} ${n1(rim)}V${n1(rim + 5)}A${n1(half * 0.92)} ${n1(flat)} 0 0 1 ${n1(x - half * 0.92)} ${n1(rim + 5)}Z`} fill="#DCE8F6" stroke={INK} strokeWidth="1.800" />
      <path d={`M${n1(x - half * 0.7)} ${n1(rim + flat * 0.7 + 3)}Q${n1(x - half * 0.4)} ${n1(rim + flat + 2.6)} ${n1(x - half * 0.1)} ${n1(rim + flat + 2.8)}`} fill="none" stroke="#fff" strokeWidth="2" />
    </>
  );
};
/** The label that counts the days, with a string round the neck of the glass. */
const DayTag: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const swing = 4 * Math.sin(t / 18) * Math.exp(-t / 60) + 1.4 * Math.sin(t / 27);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(6 + swing)})`} stroke={INK} strokeWidth="1.700">
      <path d="M0 0Q-1 5 0 11" fill="none" stroke="#B9863E" strokeWidth="1.500" />
      <path d="M-15 14L-9 7H9L15 14V44H-15Z" fill="#FFF8E6" /><path d="M11 12L15 16V44H-15V41H11Z" fill="#E5D6B4" stroke="none" /><path d="M-15 14L-9 7H9L15 14V44H-15Z" fill="none" /><circle cy="11.500" r="2" fill="#D93025" strokeWidth="1" />
      <text y="23" fontSize="9" fill="#5A4A2A" letterSpacing=".6" {...LETTERS}>TAG</text><text y="40" fontSize="18" fill={INK} {...LETTERS}>{dayAt(t)}</text>
    </g>
  );
};
/** The best crystal: it hangs free in the solution, turns slowly to and fro and shows one face after the other. */
const Hanging: React.FC<{ x: number; top: number; from: number; size: number; t: number }> = ({ x, top, from, size, t }) => {
  const { size: k, turn } = hangingAt(t);
  if (k <= 0.005) return <Thread dry={`M${x} ${n1(from)}V${n1(top)}`} color="#fff" wide={1.4} />;
  const long = size * k;
  const middle = top + long;
  const { faces, outline } = prismFaces({ x, y: middle, angle: -Math.PI / 2 + 0.05 * Math.sin(t / 31), long, wide: long * 0.42, tip: long * 0.5, turn, sides: 4 }, true);
  const glint = Math.max(0, Math.cos(turn * 2 + 0.6)) ** 10 * k;
  // around it the solution has lost its salt, is lighter and rises in threads
  const plume = [-1, 1].map((side) => `M${range(9).map((i) => `${n1(x + side * (long * 0.42 + 2 + Math.sin(i * 0.9 - t / 12) * 1.6 * k))} ${n1(middle - i * (long * 0.17))}`).join("L")}`).join("");
  return (
    <>
      <Thread dry={`M${x} ${n1(from)}V${n1(top + long * 0.2)}`} color="#fff" wide={1.4} />
      <path d={plume} fill="none" stroke="#fff" strokeWidth="1.100" opacity={(0.5 * soft(k, 0, 0.5)).toFixed(3)} />
      <path d={pathOf(outline)} fill={DYES[1].tones[2]} stroke={INK} strokeWidth="2.800" /><TurningFacets faces={faces} tones={DYES[1].tones} />
      <path d={`M${n1(x)} ${n1(top + 1)}V${n1(top + long * 0.55)}`} stroke="#fff" strokeWidth="1" opacity="0.7" />
      {glint > 0.01 && <path d={star(x - long * 0.16, middle - long * 0.4, glint * 11)} fill="#fff" />}
    </>
  );
};
const PLANKS = ["#E3B278", "#D9A569", "#E8BC86"];
const TableTop: React.FC<{ page: ScenePage }> = ({ page }) => {
  if (page.isShort) return (
    <>
      <path d="M-90 456H290V530H-90Z" fill={PLANKS[0]} /><path d="M-90 474H290V492H-90Z" fill={PLANKS[1]} /><path d="M-90 492H290V511H-90Z" fill={PLANKS[2]} />
      <path d="M-90 456H290M-90 474H290M-90 492H290" fill="none" stroke={INK} strokeWidth="1.300" /><path d="M-90 511H290" stroke={INK} strokeWidth="2.200" /><path d="M-90 511H290V530H-90Z" fill="#A9713B" />
      <path d="M34 456V474M196 456V474M-32 474V492M118 474V492M60 492V511M236 492V511" stroke={INK} strokeWidth="1" />
      <path d="M-70 465Q-40 461 -10 465T30 464M60 463Q110 467 180 463M210 466H270M-60 484Q-20 480 20 484T100 483M140 485Q190 480 270 484M-70 502Q-20 506 50 501M80 503Q150 498 220 503M-60 519H40M90 518H250" fill="none" stroke="#B07C41" strokeWidth="1.100" />
      <path d={ellipse(222, 464, 5, 1.7) + ellipse(222, 464, 2.4, 0.8) + ellipse(-48, 501, 6, 2) + ellipse(-48, 501, 3, 1)} fill="none" stroke="#8F5F2C" strokeWidth="1" />
    </>
  );
  return (
    <>
      {[-1, 1].map((side) => {
        const [from, to] = side < 0 ? [page.left - 10, -84] : [284, page.right + 10];
        return (
          <g key={side} stroke={INK}>
            <path d={`M${side < 0 ? -118 : 318} 196V214M${side < 0 ? -118 : 318} 208L${side < 0 ? -138 : 338} 196`} strokeWidth="6" fill="none" /><path d={`M${side < 0 ? -118 : 318} 196V213`} stroke="#8A97B0" strokeWidth="2.600" />
            <path d={`M${from} 174H${to - 6}L${to} 190H${from}Z`} fill={PLANKS[0]} strokeWidth="1.900" /><path d={`M${from} 190H${to}V199H${from}Z`} fill="#A9713B" strokeWidth="1.900" />
            <path d={`M${from} 180Q${(from + to) / 2} 176 ${to - 10} 180M${from} 186H${to - 30}M${from} 194.500H${to - 20}`} fill="none" stroke="#B07C41" strokeWidth="1.100" />
          </g>
        );
      })}
    </>
  );
};
/** A spoon with salt from the bag, and a few single crystals that got lost on the table. */
const Leftovers: React.FC<{ x: number; y: number; hue: number; turn: number }> = ({ x, y, hue, turn }) => {
  const heap = range(12).map((i) => prismFaces({ x: -21 + pick(i, "lox") * 13, y: -1.5 - pick(i, "loy") * 3.6, angle: pick(i, "loa") * 6.28, long: 5, wide: 1.4, tip: 2, turn: i, sides: 4 }));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={ellipse(-14, 3.4, 15, 3.4) + "M0 2L42 4.500V6.500L0 5Z"} fill={INK} opacity="0.22" />
      <path d="M-28 -1Q-27 5 -14 5Q-4 5 0 1.500L40 1.800Q45 0 40 -2L0 -1.600Q-5 -5.500 -14 -5.500Q-28 -5.500 -28 -1Z" fill="#C3CEE1" stroke={INK} strokeWidth="1.900" /><path d="M-25 -1.200Q-23 -3.800 -14 -3.800Q-6 -3.800 -3 -.6Q-8 2.200 -14 2.200Q-23 2.200 -25 -1.200Z" fill="#8A97B0" /><path d="M4 -.5H38" stroke="#fff" strokeWidth="1.200" />
      <Facets fill={byTone(heap.flatMap(({ faces }) => faces))} tones={DYES[hue].tones} />
    </g>
  );
};
const objectGroup = (page: Page) => `translate(${n1(page.x(0))} ${n1(page.y(0))}) scale(${page.k.toFixed(4)})`;
const Strands: React.FC<{ table: Table; t: number }> = ({ table, t }) => (
  <>
    {table.strands.map(({ strand, hue }) => {
      const wet = wetAt(t);
      const { fill, outline } = beadsAt(strand, t);
      return (
        <React.Fragment key={hue}>
          <Thread dry={threadPath(strand, 1)} wet={wet > 0.01 ? threadPath(strand, wet) : undefined} color={DYES[hue].thread} />
          {outline && <><path d={outline} fill={DYES[hue].tones[2]} stroke={INK} strokeWidth="1.900" /><Facets fill={fill} tones={DYES[hue].tones} /></>}
        </React.Fragment>
      );
    })}
  </>
);
/** Salt climbs up a thread out of the glasses, starts small crystals on its way and builds a crown behind the object. */
export const CrystalScene: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = scenePageOf(zone, W, H);
  const table = tableOf(page);
  const level = levelAt(t);
  const up = 1 - EASE.out(ramp(t, 0, 30));
  const [left, right, middle] = table.glasses;
  const drip = dropAt(t, middle.tall * (0.18 + 0.7 * (1 - level)) + 4);
  const rise = page.isShort ? `translate(0 ${n1(up * 190)})` : undefined;
  const side = (way: number) => (page.isShort ? undefined : `translate(${n1(way * up * 300)} 0)`);
  // the threads come down from the pencil into the glasses
  const down = mix(0.02, 1, soft(t, 2, DIPPED + 2));
  const tips = crownTips(page);
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <g transform={rise}>{page.isShort ? <TableTop page={page} /> : <g opacity={soft(t, 0, 14)}><TableTop page={page} /></g>}</g>
        <g transform={rise}><g transform={side(-1)}><Jar glass={left} level={level} /></g><g transform={side(1)}><Jar glass={right} level={level} /></g></g>
        <g transform={`translate(0 ${n1(table.pencil.y * (1 - down))}) scale(1 ${down.toFixed(3)})`} opacity={soft(t, 2, 14)}><Strands table={table} t={t} /></g>
        <g transform={rise}>
          <g transform={side(-1)}>
            <Jar glass={middle} level={level} waves={drip.ring}>
              <Hanging x={middle.x} from={middle.ground - middle.tall - 4} top={middle.ground - middle.tall * 0.63} size={middle.tall * 0.27} t={t} />
            </Jar>
            <Pencil from={middle.x - middle.half * 1.15} to={middle.x + middle.half * 1.2} y={middle.ground - middle.tall - 6} r={3.4} />
            <path d={`M${middle.x - 1} ${n1(middle.ground - middle.tall - 10)}V${n1(middle.ground - middle.tall - 2)}M${middle.x + 1.500} ${n1(middle.ground - middle.tall - 10)}V${n1(middle.ground - middle.tall - 2)}`} stroke={INK} strokeWidth="3.400" /><path d={`M${middle.x - 1} ${n1(middle.ground - middle.tall - 9.6)}V${n1(middle.ground - middle.tall - 2.4)}M${middle.x + 1.500} ${n1(middle.ground - middle.tall - 9.6)}V${n1(middle.ground - middle.tall - 2.4)}`} stroke="#FBF6EA" strokeWidth="1.700" />
            <DayTag x={middle.x + middle.half * 0.62} y={middle.ground - middle.tall * 0.86} t={t} />
          </g>
          {page.isShort ? <><Leftovers x={22} y={506} hue={0} turn={-4} /><Leftovers x={190} y={506} hue={2} turn={184} /></> : <g transform={side(1)}><Leftovers x={450} y={186} hue={2} turn={-3} /></g>}
        </g>
        <g transform={`translate(${n1((1 - EASE.out(ramp(t, 0, 22))) * -420)} 0)`}><Pencil {...table.pencil} /></g>
        <g transform={objectGroup(page)}>
          <Clusters list={crownAt(t, page)} />
          <path d={tips.map(([x, y], i) => { const s = soft(t, 140, 170) * Math.max(0, Math.sin(t / 15 + i * 2.4)) ** 9; return s > 0.01 ? star(x, y, 12 * s) : ""; }).join("")} fill="#fff" stroke="#fff" strokeWidth=".6" />
        </g>
      </g>
    </Full>
  );
};
export const CrystalFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  return <OnObject size={size} opacity={seen}><Clusters list={feetAt(t)} edge={2.2} /></OnObject>;
};

/* ------------------------------------------------------------------ GiantSnowflake */
const ICE = ["#2A62B4", "#5796E0", "#8FC1F5", "#C4E0FD", "#F3FAFF"];
/** A snow crystal: ribs of ice with an outline, a dark and a light side, plates with facets on the tips. */
const Crystal: React.FC<{ flake: FlakeDrawing; r: number; wide: number; edge: number; isSmall?: boolean }> = ({ flake, r, wide, edge, isSmall }) => {
  const [arm, side, twig] = [0.058 * r * wide, 0.038 * r, 0.02 * r];
  const ribs = (more: number, part: number, stroke: string, dx = 0, dy = 0) => (
    <g stroke={stroke} transform={dx || dy ? `translate(${dx} ${dy})` : undefined}>
      {flake.twigs && <path d={flake.twigs} strokeWidth={(twig * part + more).toFixed(2)} />}{flake.sides && <path d={flake.sides} strokeWidth={(side * part + more).toFixed(2)} />}<path d={flake.arms} strokeWidth={(arm * part + more).toFixed(2)} />
    </g>
  );
  return (
    <g fill="none">
      {ribs(edge * 2, 1, INK)}<path d={flake.outline} fill={ICE[2]} stroke={INK} strokeWidth={edge * 2.2} />
      {ribs(0, 1, isSmall ? ICE[2] : ICE[1])}
      {!isSmall && ribs(0, 0.62, ICE[2], -0.7, -0.9)}
      {ribs(0, isSmall ? 0.5 : 0.28, ICE[4], isSmall ? 0 : -1.1, isSmall ? 0 : -1.4)}
      <Facets fill={flake.plates} tones={ICE} />
      {!isSmall && flake.ridges && <path d={flake.ridges} stroke="#fff" strokeWidth="1.300" />}
    </g>
  );
};
const fir = (x: number, ground: number, tall: number) => {
  const tiers = range(4).map((i) => { const y = ground - tall * (0.1 + i * 0.2); const half = tall * (0.33 - i * 0.068); return { y, half, top: y - tall * 0.33 }; });
  const tier = ({ y, half, top }: (typeof tiers)[number]) => `M${n1(x)} ${n1(top)}L${n1(x + half)} ${n1(y)}Q${n1(x + half * 0.72)} ${n1(y - 1)} ${n1(x + half * 0.55)} ${n1(y + tall * 0.03)}Q${n1(x + half * 0.25)} ${n1(y - 1)} ${n1(x)} ${n1(y + tall * 0.035)}Q${n1(x - half * 0.3)} ${n1(y - 1)} ${n1(x - half * 0.55)} ${n1(y + tall * 0.03)}Q${n1(x - half * 0.75)} ${n1(y - 1)} ${n1(x - half)} ${n1(y)}Z`;
  const cap = ({ y, half, top }: (typeof tiers)[number]) => `M${n1(x)} ${n1(top)}L${n1(x + half * 0.62)} ${n1(mix(top, y, 0.62))}Q${n1(x + half * 0.4)} ${n1(mix(top, y, 0.6))} ${n1(x + half * 0.28)} ${n1(mix(top, y, 0.78))}Q${n1(x + half * 0.05)} ${n1(mix(top, y, 0.55))} ${n1(x - half * 0.2)} ${n1(mix(top, y, 0.82))}Q${n1(x - half * 0.45)} ${n1(mix(top, y, 0.66))} ${n1(x - half * 0.8)} ${n1(mix(top, y, 0.8))}Z`;
  return { trunk: `M${n1(x)} ${n1(ground - tall * 0.12)}V${n1(ground + 2)}`, body: tiers.map(tier), shade: tiers.map(({ y, half, top }) => pathOf([[x, top], [x + half, y], [x + half * 0.12, y + 1]])), snow: tiers.map(cap) };
};
const Firs: React.FC<{ list: [number, number, number][] }> = ({ list }) => {
  const trees = list.map(([x, ground, tall]) => fir(x, ground, tall));
  return (
    <>
      <path d={trees.map(({ trunk }) => trunk).join("")} stroke={INK} strokeWidth="5" /><path d={trees.map(({ trunk }) => trunk).join("")} stroke="#8A5A2E" strokeWidth="2.200" />
      {range(4).map((i) => (
        <React.Fragment key={i}>
          <path d={trees.map(({ body }) => body[i]).join("")} fill="#2F7F63" stroke={INK} strokeWidth="1.600" /><path d={trees.map(({ shade }) => shade[i]).join("")} fill="#1C5A49" opacity="0.8" />
          <path d={trees.map(({ snow }) => snow[i]).join("")} fill="#FDFEFF" stroke={INK} strokeWidth="1" />
        </React.Fragment>
      ))}
    </>
  );
};
/** A brass microscope on a tree stump; what lies on its slide is what we see big round the object. */
const Microscope: React.FC<{ x: number; ground: number; k: number; t: number }> = ({ x, ground, k, t }) => {
  // the tube is brought into focus while the crystal grows, the wheel turns with it
  const focus = Math.sin(t / 26) * 2.2 * (1 - ramp(t, 90, 150)) + 1.4;
  return (
    <g transform={`translate(${n1(x)} ${n1(ground)}) scale(${k})`} stroke={INK} strokeWidth="2">
      <path d="M-38 -12Q-41 4 -46 12Q-30 5 -22 13Q-8 6 2 14Q14 6 26 12Q36 6 46 11Q40 2 38 -12Z" fill="#9A6A3C" /><path d="M10 13Q14 6 26 12Q36 6 46 11Q40 2 38 -12L12 -5Z" fill="#6E4725" stroke="none" /><path d="M-30 -3V7M-18 -1V8M-4 0V9M10 0V8M24 -2V7" fill="none" stroke="#5A3818" strokeWidth="1.500" />
      <path d={ellipse(0, -12, 38, 8.5)} fill="#E9C793" /><path d={ellipse(-2, -12, 28, 6) + ellipse(-3, -12, 18, 3.8) + ellipse(-4, -12, 8, 1.7)} fill="none" stroke="#B98A52" strokeWidth="1.200" />
      <g transform="translate(0 -11)">
        <path d="M-23 1Q-24 -7 -14 -8H16Q25 -7 24 1Q12 -2 8 -2H-8Q-12 -2 -23 1Z" fill="#2C3D63" /><path d="M-19 -4.500Q-16 -6 -12 -6H8" fill="none" stroke="#8FA2C6" strokeWidth="1.500" />
        <path d="M-2 -8V-26H7V-8Z" fill="#E3A233" /><path d="M0 -9V-25" stroke="#FFE2A0" strokeWidth="1.800" />
        <path d="M3 -24Q29 -30 27 -56Q26 -74 9 -78H-6V-68H6Q17 -65 17 -53Q17 -39 -1 -36Z" fill="#E3A233" /><path d="M8 -29Q24 -35 23.500 -55Q22 -70 9 -74.500H2" fill="none" stroke="#FFE2A0" strokeWidth="2" />
        <g transform={`rotate(-24 -9 -18)`}><path d={ellipse(-9, -18, 8, 5)} fill="#CFE6FF" /><path d="M-13 -19.500Q-10 -21.500 -6 -20.500" fill="none" stroke="#fff" strokeWidth="1.600" /></g>
        <path d="M-27 -36H12V-31H-27Z" fill="#2C3D63" /><path d="M-24 -34.800H8" stroke="#8FA2C6" strokeWidth="1.200" />
        <path d="M-24 -39H4V-36H-24Z" fill="#E6F2FF" strokeWidth="1.300" />
        <g transform={`translate(0 ${n1(focus)})`}>
          <path d="M-13 -42.500L-15 -54H-3L-5 -42.500Z" fill="#8C99B3" strokeWidth="1.700" /><path d="M-17 -54H-1V-60H-17Z" fill="#2C3D63" strokeWidth="1.700" />
          <path d="M-16 -60H-2V-90H-16Z" fill="#F0B23C" /><path d="M-13 -62V-88" stroke="#FFF0C4" strokeWidth="2.600" /><path d="M-4.300 -61V-89" stroke="#B9770E" strokeWidth="2.400" /><path d="M-17.500 -78H-.5V-73.500H-17.500Z" fill="#E3A233" strokeWidth="1.500" />
          <path d="M-14.500 -90H-3.500L-2 -99H-16Z" fill="#2C3D63" /><path d={ellipse(-9, -99, 7, 1.9)} fill="#8FA2C6" strokeWidth="1.500" />
        </g>
        <g transform={`translate(21 -53) rotate(${n1(focus * 40)})`}><circle r="6.800" fill="#2C3D63" /><path d={range(8).map((i) => { const a = (i / 8) * Math.PI * 2; return `M${n1(Math.cos(a) * 4.4)} ${n1(Math.sin(a) * 4.4)}L${n1(Math.cos(a) * 6)} ${n1(Math.sin(a) * 6)}`; }).join("")} stroke="#8FA2C6" strokeWidth="1.300" /><circle r="2" fill="#E3A233" strokeWidth="1" /></g>
        <path d={range(6).map((i) => { const a = (i / 6) * Math.PI * 2; const r = 1.5 + 4.5 * shownFrom(t); return `M-10 -37.800L${n1(-10 + Math.cos(a) * r)} ${n1(-37.8 + Math.sin(a) * r * 0.45)}`; }).join("")} stroke="#1F6FEB" strokeWidth="1.300" />
      </g>
    </g>
  );
};
/** What grows at which temperature: plate, needles, wide plate, star. */
const FORMS: [number, (x: number, y: number) => string][] = [
  [-2, (x, y) => pathOf(range(6).map((i): Spot => [x + Math.cos(i * 1.0472) * 4, y + Math.sin(i * 1.0472) * 4]))],
  [-6, (x, y) => `M${n1(x - 4)} ${n1(y + 2.5)}L${n1(x + 3)} ${n1(y - 3)}M${n1(x - 2)} ${n1(y + 3.5)}L${n1(x + 4.5)} ${n1(y - 1)}`],
  [-11, (x, y) => range(6).map((i) => { const a = i * 1.0472; const [px, py] = [x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4]; return `M${n1(x)} ${n1(y)}L${n1(px)} ${n1(py)}${ellipse(px, py, 1.1)}`; }).join("")],
  [-15, (x, y) => range(6).map((i) => { const a = i * 1.0472; const at = (r: number, b: number) => `${n1(x + Math.cos(b) * r)} ${n1(y + Math.sin(b) * r)}`; return `M${n1(x)} ${n1(y)}L${at(5, a)}M${at(3, a)}L${at(4.4, a + 0.42)}M${at(3, a)}L${at(4.4, a - 0.42)}`; }).join("")],
];
const Thermometer: React.FC<{ x: number; ground: number; k: number; t: number }> = ({ x, ground, k, t }) => {
  const at = (degrees: number) => -64 + ((-degrees + 1) / 20) * 62 - 30;
  const now = at(degreesAt(t));
  return (
    <g transform={`translate(${n1(x)} ${n1(ground)}) scale(${k})`} stroke={INK} strokeWidth="2">
      <path d="M-4 4V-24H5V4Z" fill="#A9713B" /><path d="M2 3V-23" stroke="#7C4C1F" strokeWidth="1.700" />
      <path d="M-19 -18V-104Q-19 -112 -11 -112H13Q21 -112 21 -104V-18Q21 -11 13 -11H-11Q-19 -11 -19 -18Z" fill="#C98A4B" /><path d="M-16 -19V-103Q-16 -109 -10 -109H9" fill="none" stroke="#F0BE82" strokeWidth="1.700" /><path d="M18 -100V-19Q18 -14 13 -14H-6" fill="none" stroke="#8F5F2C" strokeWidth="1.700" />
      <path d="M-14.500 -104H16.500V-26H-14.500Z" fill="#FFFDF6" strokeWidth="1.300" />
      <path d={range(10).map((i) => `M-4 ${n1(at(-i * 2))}H${i % 5 ? -1 : 1}`).join("")} fill="none" strokeWidth="1" />
      {FORMS.map(([degrees, form]) => { const near = 1 - soft(Math.abs(degreesAt(t) - degrees), 0.9, 2.3); return <React.Fragment key={degrees}><path d={form(9, at(degrees))} fill="#C4E0FD" fillOpacity={near.toFixed(3)} stroke={interpolateColors(near, [0, 1], ["#6E7B96", "#1F6FEB"])} strokeWidth={n1(mix(1.1, 1.7, near))} /></React.Fragment>; })}
      <path d="M-8 -101V-24" stroke={INK} strokeWidth="7" /><path d="M-8 -101V-24" stroke="#F4F8FF" strokeWidth="4.400" /><path d={`M-8 ${n1(now)}V-22`} stroke="#DD1F26" strokeWidth="3" strokeLinecap="butt" />
      <circle cx="-8" cy="-20" r="5.800" fill="#DD1F26" strokeWidth="1.700" /><path d="M-10.500 -21.500Q-10 -23.500 -8 -23.500" fill="none" stroke="#FFB0AE" strokeWidth="1.500" />
      <text x="9" y="-15.500" fontSize="9" fill={INK} {...LETTERS}>{Math.round(degreesAt(t))} °C</text>
      <path d="M-23 -109Q-22 -118 -8 -118Q2 -123 12 -118Q25 -118 25 -109Q18 -106 12 -108Q4 -105 -4 -108Q-14 -105 -23 -109Z" fill="#FDFEFF" /><path d="M-18 -110Q-8 -108 2 -110T20 -110" fill="none" stroke="#A9CBEF" strokeWidth="1.500" />
    </g>
  );
};
/** A robin keeps an eye on the falling snow: quick turns of the head, a knee bend, a wag of the tail. */
const Robin: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const every = 64;
  const n = Math.floor(t / every), s = t - n * every;
  const look = (i: number) => [-1, 1, -1, -1, 1, 1][((i % 6) + 6) % 6];
  const facing = mix(look(n - 1), look(n), soft(s, 0, 18));
  const bob = 1.8 * hump(s - 22, 24);
  const wag = 8 * hump(s - 26, 28);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="1.700">
      <path d="M-2 0V-6M3 0V-6M-4 .3H0M1 .3H5" fill="none" stroke="#6E4725" strokeWidth="1.500" />
      <g transform={`translate(0 ${n1(bob)})`}>
        <path d="M8 -11L21 -9L20 -5.500L8 -6Z" fill="#7A5A3A" transform={`rotate(${n1(-wag)} 8 -9)`} />
        <path d="M-10 -14Q-11 -4 1 -4Q12 -5 11 -14Q9 -22 0 -22Q-9 -22 -10 -14Z" fill="#F4ECE0" /><path d="M-10 -14Q-10.500 -7.500 -5 -7Q1 -8 1.500 -15Q1 -22 -4 -22Q-9.500 -21 -10 -14Z" fill="#F0702A" stroke="none" />
        <path d="M1 -17Q9 -19 12 -10Q7 -7 2 -9Q-1 -13 1 -17Z" fill="#8C6A47" /><path d="M4 -13Q8 -13.500 10.500 -10M4 -10.500Q7 -10.500 9 -9" fill="none" stroke="#5A3F26" strokeWidth="1" />
        <g transform={`translate(${n1(facing * 1.6 - 1)} -23)`}>
          <circle r="7.600" fill="#8C6A47" /><path d={`M${n1(facing * 2 - 5)} 4.500Q${n1(facing * 6.5)} 7 ${n1(facing * 6.6)} 0Q${n1(facing * 5)} -4 ${n1(facing * 1)} -3Q${n1(facing * -1 - 3)} 0 ${n1(facing * 2 - 5)} 4.500Z`} fill="#F0702A" stroke="none" />
          <path d={`M${n1(facing * 6.4)} -1.800L${n1(facing * 12)} 0L${n1(facing * 6.4)} 1.600Z`} fill="#3A3A3A" strokeWidth="1" /><circle cx={n1(facing * 3)} cy="-1.600" r="1.500" fill={INK} stroke="none" /><circle cx={n1(facing * 3 + 0.4)} cy="-2.100" r=".5" fill="#fff" stroke="none" />
        </g>
      </g>
    </g>
  );
};
const Caught: React.FC<{ flake: Flake; at: Drifting }> = ({ flake, at }) => (
  <g transform={`translate(${n1(at.x)} ${n1(at.y)}) scale(1 ${at.tilt.toFixed(3)}) rotate(${n1(at.turn)})`}><Crystal flake={kindOf(flake.kind, flake.r, 0)} r={flake.r} wide={wideOf(flake.kind) * 1.7} edge={0.9} isSmall /></g>
);
/** Dark velvet, cold as the air: on it a snow crystal does not melt and can be seen. */
const Velvet: React.FC<{ left: number; right: number; top: number; low: number; slots: Spot[] }> = ({ left, right, top, low, slots }) => {
  const lean = (low - top) * 0.22;
  return (
    <g>
      <path d={`M${left + lean + 6} ${top + 5}L${right - lean + 9} ${top + 4}L${right + 10} ${low + 5}L${left - 2} ${low + 7}Z`} fill="#8FB4DE" opacity="0.8" />
      <path d={`M${left + lean} ${top}Q${(left + right) / 2} ${top + 3} ${right - lean} ${top}Q${right - lean * 0.4} ${(top + low) / 2} ${right} ${low}Q${mix(left, right, 0.75)} ${low + 4} ${mix(left, right, 0.5)} ${low + 1}T${left} ${low}Q${left + lean * 0.5} ${(top + low) / 2} ${left + lean} ${top}Z`} fill="#16264F" stroke={INK} strokeWidth="2.200" />
      <path d={`M${left + lean + 4} ${top + 5}H${right - lean - 4}L${right - 8} ${low - 5}H${left + 8}Z`} fill="none" stroke="#E3A233" strokeWidth="1.500" strokeDasharray="4 2.200" />
      <path d={`M${left + lean + 9} ${top + 9}Q${mix(left, right, 0.3)} ${top + 12} ${mix(left, right, 0.42)} ${top + 9}M${right - 30} ${low - 9}Q${right - 18} ${low - 12} ${right - 14} ${low - 9}`} fill="none" stroke="#3B5594" strokeWidth="2.600" />
      {slots.map(([x, y], i) => <g key={i} transform={`translate(${n1(x)} ${n1(y + (low - top > 30 ? 15 : 9.5))})`}><path d="M-6 -3H6V3.500H-6Z" fill="#FFF8E6" stroke={INK} strokeWidth=".9" /><text y="2.600" fontSize="6.600" fill={INK} {...LETTERS}>{i + 1}</text></g>)}
    </g>
  );
};
const SNOW = { fill: "#F4F9FF", shade: "#CFE2F8", deep: "#A9CBEF" };
/** Prints of a small bird that has walked over the snow. */
const prints = (x: number, y: number, count: number, dx: number, dy: number) => range(count).map((i) => { const [a, b] = [x + i * dx, y + i * dy + (i % 2) * 3.4]; return `M${n1(a)} ${n1(b)}l4 0M${n1(a + 1)} ${n1(b)}l-3.200 -1.600M${n1(a + 1)} ${n1(b)}l-3.200 1.600M${n1(a + 1)} ${n1(b)}l-4 0`; }).join("");
const WinterGround: React.FC<{ page: ScenePage; t: number; slots: Spot[] }> = ({ page, t, slots }) => {
  const up = 1 - EASE.out(ramp(t, 0, 32));
  const robin = (x: number, y: number, k: number) => { const flies = 1 - EASE.out(ramp(t, 24, 62)); return <g transform={`translate(${n1(flies * 160)} ${n1(-flies * 90)})`} opacity={soft(t, 24, 40)}><Robin x={x} y={y} k={k} t={t} /></g>; };
  if (page.isShort) {
    const top = page.words.bottom + 10;
    return (
      <g>
        <g transform={`translate(0 ${n1(up * 200)})`}>
          <path d={`M60 ${top + 60}Q110 ${top + 6} 160 ${top + 10}T290 ${top + 62}V${top + 90}H60Z`} fill="#BBD5F2" stroke={INK} strokeWidth="1.500" />
          <path d={`M-90 ${top + 58}Q-50 ${top + 22} 0 ${top + 40}Q60 ${top + 64} 120 ${top + 52}T220 ${top + 44}T290 ${top + 34}V530H-90Z`} fill="#D9E8FA" stroke={INK} strokeWidth="1.700" />
          <Firs list={[[18, top + 66, 40], [150, top + 62, 44], [118, top + 72, 34], [204, top + 74, 52], [-4, top + 82, 54], [54, top + 84, 58], [172, top + 86, 64], [92, top + 90, 46]]} />
          <path d={`M-90 ${top + 92}Q-20 ${top + 74} 50 ${top + 90}T180 ${top + 88}T290 ${top + 84}V530H-90Z`} fill={SNOW.fill} stroke={INK} strokeWidth="1.900" />
          <path d={`M-90 ${top + 112}Q0 ${top + 98} 60 ${top + 108}Q20 ${top + 122} -90 ${top + 126}ZM290 ${top + 108}Q230 ${top + 104} 210 ${top + 114}Q240 ${top + 124} 290 ${top + 126}Z`} fill={SNOW.shade} />
          <Microscope x={-28} ground={494} k={1.06} t={t} />
          <Thermometer x={236} ground={489} k={1.08} t={t} />
          <Velvet left={14} right={186} top={456} low={505} slots={slots} />
          <path d="M-90 508Q-40 496 0 506Q30 514 70 512Q130 508 170 512Q220 498 290 506V530H-90Z" fill={SNOW.fill} stroke={INK} strokeWidth="1.900" /><path d="M-90 518Q0 508 80 518T290 514V530H-90Z" fill={SNOW.shade} />
          <path d={prints(196, 480, 2, 8, -3)} stroke={SNOW.deep} strokeWidth="1.300" fill="none" />
        </g>
        {robin(236, 489 - 117.5 * 1.08, 0.95)}
      </g>
    );
  }
  return (
    <>
      {([[page.left - 10, -56, 1], [258, page.right + 10, -1]] as const).map(([from, to, way]) => (
        <g key={way} transform={`translate(${n1(-way * up * 310)} 0)`}>
          <Firs list={way > 0 ? [[-324, 160, 62], [-286, 162, 48], [-226, 160, 54], [-184, 163, 70]] : [[372, 160, 66], [404, 164, 88], [446, 160, 62], [486, 164, 96], [524, 160, 72]]} />
          <path d={`M${from} 158Q${mix(from, to, 0.3)} 148 ${mix(from, to, 0.55)} 157T${to} 164Q${to + way * 8} 178 ${to - way * 6} 186Q${mix(from, to, 0.7)} 200 ${mix(from, to, 0.45)} 193T${from} 199Z`} fill={SNOW.fill} stroke={INK} strokeWidth="2" />
          <path d={`M${from} 188Q${mix(from, to, 0.35)} 180 ${mix(from, to, 0.6)} 185T${to - way * 2} 180Q${to} 184 ${to - way * 6} 186Q${mix(from, to, 0.7)} 200 ${mix(from, to, 0.45)} 193T${from} 199Z`} fill={SNOW.shade} />
          {way > 0 ? <><Velvet left={-330} right={-136} top={158} low={188} slots={slots} /><Microscope x={-94} ground={174} k={1.12} t={t} /></> : <><Thermometer x={304} ground={176} k={1.2} t={t} /><path d={prints(336, 176, 9, 11, -0.6)} stroke={SNOW.deep} strokeWidth="1.300" fill="none" /></>}
        </g>
      ))}
      {robin(304, 176 - 117.5 * 1.2, 1.1)}
    </>
  );
};
/** A snow crystal grows round the object as the weather has it; below, five others are caught, and none is like another. */
export const SnowflakeScene: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = scenePageOf(zone, W, H);
  const caught = caughtOf(page).map((flake) => ({ flake, at: driftAt(flake, t, page) }));
  const slots = [...caught].map(({ flake }) => flake.to).sort((a, b) => a[0] - b[0]);
  const fit = Math.min(1, (88 + page.room - 6) / (RADIUS * 0.89));
  const crowd = crowdAt(page, t, isLite ? 14 : 30);
  const six = (x: number, y: number, r: number, turn: number) => range(3).map((i) => { const a = turn + (i * Math.PI) / 3; return `M${n1(x - Math.cos(a) * r)} ${n1(y - Math.sin(a) * r)}L${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}`; }).join("");
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <WinterGround page={page} t={t} slots={slots} />
        <path d={crowd.map(({ x, y, r, turn }) => six(x, y, r, turn)).join("")} stroke="#5796E0" strokeWidth="1.500" fill="none" opacity={soft(t, 2, 26).toFixed(3)} />
        {caught.filter(({ flake }) => t > flake.leaves).map(({ flake, at }) => <Caught key={flake.kind} flake={flake} at={at} />)}
        {shownFrom(t) > 0 && (
          <g transform={`translate(${n1(page.x(100))} ${n1(page.y(88))}) scale(${(page.k * fit * EASE.outBack(ramp(t, 4, 30))).toFixed(4)}) rotate(${n1(swayOf(t))})`}>
            <Crystal flake={giantAt(t)} r={RADIUS} wide={1} edge={1.5} />
            <path d={range(6).map((i) => { const s = soft(t, 100, 130) * Math.max(0, Math.sin(t / 15 + i * 2.2)) ** 9; const a = (i * Math.PI) / 3; return s > 0.01 ? star(Math.cos(a) * RADIUS * 0.88 - 3, Math.sin(a) * RADIUS * 0.88 - 3, 13 * s) : ""; }).join("")} fill="#fff" />
          </g>
        )}
      </g>
    </Full>
  );
};
/** Snow lies down round the foot of the object. */
export const SnowflakeFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const deep = 1 - (1 - ramp(t, 4, 140)) ** 2;
  const top = (x: number) => 199 - deep * (13 * Math.max(0, 1 - ((x - 100) / 104) ** 4) + 2.4 * Math.sin(x / 13) + 1.6 * Math.sin(x / 7 + 2)) * Math.min(1, Math.min(x + 6, 206 - x) / 26);
  const line = range(36).map((i): Spot => { const x = -6 + (i / 35) * 212; return [x, top(x)]; });
  return (
    <OnObject size={size} opacity={seen}>
      {deep > 0 && (
        <g opacity={soft(deep, 0, 0.2).toFixed(3)}>
          <path d={pathOf([...line, [200, 203], [150, 205], [50, 205], [0, 203]])} fill={SNOW.fill} stroke={INK} strokeWidth="2.400" />
          <path d={pathOf([...line.filter((_, i) => i > 2 && i < 33).map(([x, y]): Spot => [x, mix(y, 204, 0.6)]), [190, 203.4], [150, 204], [50, 204], [10, 203.4]])} fill={SNOW.shade} />
          <path d={range(9).map((i) => { const x = 14 + i * 21; const s = Math.max(0, Math.sin(t / 13 + i * 1.9)) ** 6; return s > 0.01 ? star(x, mix(top(x), 203, 0.3), 4 * s) : ""; }).join("")} fill="#5796E0" />
        </g>
      )}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ SaltFlat */
const blend = (a: string, b: string, s: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), s)).toString(16).padStart(2, "0")).join("")}`;
/** Water of the ponds: turquoise, then lilac, then pink, with a darker edge and a lighter mirror of the sky. */
const BRINE = [["#4FC3D0", "#1E8BA3", "#BFEFF2"], ["#B49BDC", "#7C63B4", "#E6DBF8"], ["#F27F9C", "#C94A72", "#FFD3DC"]];
const brineColor = (s: number, part: number) => (s < 0.5 ? blend(BRINE[0][part], BRINE[1][part], s * 2) : blend(BRINE[1][part], BRINE[2][part], s * 2 - 1));
const SALT = { fill: "#FBF9FD", shade: "#D9D3EA", deep: "#A8A0CB", tones: ["#C487A8", "#E0AFC7", "#F4D2E0", "#FDEEF4", "#FFFFFF"] };
/** A field with soft corners, `k` = how much of it. */
const pond = ({ middle: [mx, my], corners }: Field, k: number, dx = 0, dy = 0) => {
  const at = corners.map(([x, y]): Spot => [mix(mx, x, k) + dx, mix(my, y, k) + dy]);
  const half = at.map((q, i): Spot => { const p = at[(i + 1) % at.length]; return [(q[0] + p[0]) / 2, (q[1] + p[1]) / 2]; });
  return `M${n1(half[5][0])} ${n1(half[5][1])}${at.map((q, i) => `Q${n1(q[0])} ${n1(q[1])} ${n1(half[i][0])} ${n1(half[i][1])}`).join("")}Z`;
};
const smooth = (points: readonly Spot[]) => points.slice(1).reduce((d, q, i) => {
  const [a, b, c] = [points[Math.max(0, i - 1)], points[i], points[Math.min(points.length - 1, i + 2)]];
  return `${d}C${n1(b[0] + (q[0] - a[0]) / 6)} ${n1(b[1] + (q[1] - a[1]) / 6)} ${n1(q[0] - (c[0] - b[0]) / 6)} ${n1(q[1] - (c[1] - b[1]) / 6)} ${n1(q[0])} ${n1(q[1])}`;
}, `M${n1(points[0][0])} ${n1(points[0][1])}`);
const PLUME = { fill: "#F58AA4", light: "#FFC2CE", shade: "#D95A7E", black: "#26222E" };
/** A flamingo that looks to the right: far leg, body, near leg, neck, head with its bent bill, wings when it flies. */
const Flamingo: React.FC<{ pose: Pose; flap?: number; edge?: number }> = ({ pose, flap = 0, edge = 2 }) => {
  const { neck, head, legs, body, tilt, wing } = pose;
  const leg = (points: Spot[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
  const foot = (points: Spot[]) => { const [x, y] = points[2]; return wing > 0.5 ? `M${n1(x)} ${n1(y)}l-6 .5` : `M${n1(x - 1)} ${n1(y)}l6 .8M${n1(x)} ${n1(y)}l3 -1.200`; };
  const reach = flap * 50 * wing;
  const wingAt = (dx: number, part: number) => pathOf([[9 + dx, -7], [mix(9, -4, part) + dx, -7 - reach * part * 1.04], [mix(-19, -17, part) + dx, -4 - reach * part * 0.88], [-19 + dx, -4]]);
  const tips = (dx: number) => pathOf([[mix(9, -4, 0.55) + dx, -7 - reach * 0.57], [-4 + dx, -7 - reach * 1.04], [-11 + dx, -5 - reach * 1.02], [-17 + dx, -4 - reach * 0.88], [-18.6 + dx, -4 - reach * 0.4]]);
  const last = neck[neck.length - 1];
  const throat = smooth(neck);
  return (
    <g stroke={INK} strokeWidth={edge}>
      <g fill="none">{legs.map((points, i) => <React.Fragment key={i}><path d={leg(points) + foot(points)} strokeWidth={2.6 + edge * 1.2} /><path d={leg(points) + foot(points)} stroke={i ? PLUME.fill : PLUME.shade} strokeWidth="2.600" /></React.Fragment>)}<path d={legs.map((points) => ellipse(points[1][0], points[1][1], 1.5)).join("")} fill={PLUME.shade} strokeWidth={edge * 0.6} /></g>
      <g transform={`translate(${n1(body[0])} ${n1(body[1])}) rotate(${n1(tilt)})`}>
        {wing > 0 && <><path d={wingAt(5, 1)} fill={PLUME.shade} /><path d={tips(5)} fill={PLUME.black} strokeWidth={edge * 0.6} /></>}
        <path d="M-26 1L-37 7L-24 9L-17 8Z" fill={PLUME.black} strokeWidth={edge * 0.7} />
        <path d="M18 -5Q15 -15 0 -14Q-18 -12 -30 3Q-14 13 2 11Q17 8 18 -5Z" fill={PLUME.fill} /><path d="M17 0Q8 6 -4 6Q-16 6 -27 3.500Q-13 12 2 10Q15 7.500 17 0Z" fill={PLUME.shade} stroke="none" /><path d="M10 -9Q2 -12.500 -8 -9.500" fill="none" stroke={PLUME.light} strokeWidth="3" />
        {wing < 1 && <path opacity={(1 - wing).toFixed(3)} d="M-1 -2Q-8 3 -20 3M4 0Q-3 6 -14 6.500M-5 -6Q-12 -2 -21 0" fill="none" stroke={PLUME.shade} strokeWidth="1.700" />}
        {wing > 0 && <><path d={wingAt(0, 1)} fill={PLUME.fill} /><path d={tips(0)} fill={PLUME.black} strokeWidth={edge * 0.6} /><path d={wingAt(-1, 0.42)} fill={PLUME.light} stroke="none" opacity="0.8" /></>}
      </g>
      <path d={throat} fill="none" strokeWidth={6.6 + edge * 2} /><path d={throat} fill="none" stroke={PLUME.fill} strokeWidth="6.600" /><path d={throat} fill="none" stroke={PLUME.light} strokeWidth="2" transform="translate(-1 -1)" />
      <g transform={`translate(${n1(last[0])} ${n1(last[1])}) rotate(${n1(head)})`}>
        <path d="M-5.500 0Q-5 -6.500 2 -6Q8 -5.500 9.500 -2L16 1.500Q19.500 5 17 11Q12.500 8 9 5Q4 4.500 0 5Q-5 4.500 -5.500 0Z" fill={PLUME.fill} /><path d="M7 -3.500L16 1.500Q17 4 15 6.500L8.500 4Z" fill="#FBE3E0" stroke="none" /><path d="M14 .8Q19.500 4 17 11Q13 8.500 11.500 6.400Q13.500 3.500 14 .8Z" fill={PLUME.black} strokeWidth={edge * 0.4} />
        <circle cx="3" cy="-1.500" r="1.700" fill="#FFE48A" strokeWidth={edge * 0.5} /><circle cx="3.300" cy="-1.500" r=".7" fill={INK} stroke="none" />
      </g>
    </g>
  );
};
const Bird: React.FC<{ flight: Flight }> = ({ flight: { x, y, k, side, pitch, pose, flap } }) => <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(k * -side).toFixed(3)} ${k.toFixed(3)}) rotate(${n1(pitch)} 0 -58)`}><Flamingo pose={pose} flap={flap} edge={2 / Math.sqrt(k)} /></g>;
/** Mirror image of something upright in shallow water: broken into strips that waver. */
const smear = (x: number, y: number, half: number, long: number, t: number) => range(6).map((i) => { const s = (i + 0.4) / 6; const w = half * (1 - s * 0.55) * (0.8 + 0.3 * Math.sin(t / 13 + i * 1.8)); const cx = x + Math.sin(t / 16 + i * 1.3) * half * 0.16; const h = long / 13; return `M${n1(cx - w)} ${n1(y + s * long)}q${n1(w)} ${n1(-h)} ${n1(w * 2)} 0q${n1(-w)} ${n1(h)} ${n1(-w * 2)} 0Z`; }).join("");
const Cubes: React.FC<{ t: number; isFront: boolean }> = ({ t, isFront }) => (
  <>
    {CUBES.filter((cube: Cube) => cube.isFront === isFront && t > cube.born).map((cube) => {
      const { faces, steps, outline } = cubeFaces(cube, cubeSize(cube, t));
      return <React.Fragment key={cube.x}><path d={pathOf(outline)} fill={SALT.fill} stroke={INK} strokeWidth="2.200" /><Facets fill={byTone(faces)} tones={SALT.tones} />{steps.length > 0 && <path d={steps.map(pathOf).join("")} fill="none" stroke={SALT.tones[0]} strokeWidth=".8" />}</React.Fragment>;
    })}
  </>
);
/** Salt that has been raked together: its sides stand at 34 degrees, as every heap of loose grains does. */
const SaltHeap: React.FC<{ at: Spot; half: number; t: number; born: number }> = ({ at: [x, y], half, t, born }) => {
  const k = 1 - (1 - ramp(t, born, born + 80)) ** 2.4;
  if (k <= 0) return null;
  const [w, h] = [half * k, half * k * 0.72];
  return (
    <g stroke={INK} strokeWidth="1.500">
      <path d={smear(x, y + 1, w * 0.8, h * 0.9, t)} fill="#fff" stroke="none" opacity="0.75" />
      <path d={`M${n1(x - w)} ${n1(y)}L${n1(x - w * 0.12)} ${n1(y - h)}Q${n1(x)} ${n1(y - h * 1.06)} ${n1(x + w * 0.12)} ${n1(y - h)}L${n1(x + w)} ${n1(y)}Q${n1(x)} ${n1(y + w * 0.24)} ${n1(x - w)} ${n1(y)}Z`} fill="#FFFFFF" />
      <path d={`M${n1(x + w * 0.05)} ${n1(y - h)}L${n1(x + w * 0.12)} ${n1(y - h)}L${n1(x + w * 0.98)} ${n1(y)}Q${n1(x + w * 0.6)} ${n1(y + w * 0.12)} ${n1(x + w * 0.22)} ${n1(y + w * 0.12)}Q${n1(x + w * 0.36)} ${n1(y - h * 0.5)} ${n1(x + w * 0.05)} ${n1(y - h)}Z`} fill={SALT.shade} stroke="none" />
      <path d={`M${n1(x - w * 0.55)} ${n1(y - h * 0.3)}l${n1(w * 0.16)} ${n1(h * 0.24)}M${n1(x - w * 0.2)} ${n1(y - h * 0.6)}l${n1(w * 0.1)} ${n1(h * 0.3)}M${n1(x + w * 0.4)} ${n1(y - h * 0.34)}l${n1(w * 0.12)} ${n1(h * 0.2)}`} stroke={SALT.deep} strokeWidth="1" />
    </g>
  );
};
/** Mountains that swim in the haze over the hot plain, and their mirror image while there is still water. */
const Range: React.FC<{ plain: Plain; high: number; wet: number; t: number }> = ({ plain, high, wet, t }) => {
  const { horizon, left, right } = plain;
  const ridge = (seed: string, tall: number, every: number): Spot[] => range(Math.ceil((right - left) / every) + 3).map((i) => [left - every + i * every + (pick(i, `${seed}x`) - 0.5) * every * 0.6, tall * (i % 2 ? mix(0.6, 1, pick(i, `${seed}y`)) : mix(0.15, 0.45, pick(i, `${seed}y`)))]);
  const [far, near] = [ridge("srf", high, 26), ridge("srn", high * 0.55, 19)];
  const land = (points: Spot[], way: number) => pathOf([[left - 40, horizon], ...points.map(([x, h]): Spot => [x, horizon - way * h]), [right + 60, horizon]]);
  const snow = far.filter((_, i) => i % 2 === 1).map(([x, h]) => (h < high * 0.7 ? "" : pathOf([[x, horizon - h], [x + 7, horizon - h * 0.72], [x + 2.6, horizon - h * 0.78], [x - 0.6, horizon - h * 0.66], [x - 3, horizon - h * 0.78], [x - 6.4, horizon - h * 0.7]]))).join("");
  return (
    <>
      <path d={land(far, 1)} fill="#8E97CF" stroke={INK} strokeWidth="1.500" /><path d={snow} fill="#fff" stroke={INK} strokeWidth=".7" />
      <path d={land(near, 1)} fill="#6A6FAE" stroke={INK} strokeWidth="1.300" />
      {wet > 0.02 && <g opacity={n1(wet * 0.75)}><path d={land(far, -0.8)} fill="#4A9FBE" /><path d={land(near, -0.8)} fill="#2F7FA6" /><path d={range(9).map((i) => { const y = horizon + 3 + i * high * 0.1; const x = mix(left, right, pick(i, "srm")) + Math.sin(t / 15 + i) * 5; return `M${n1(x)} ${n1(y)}h${n1(18 + 30 * pick(i, "srw"))}`; }).join("")} stroke="#8FE0E6" strokeWidth="1.300" /></g>}
    </>
  );
};
const RIDGE_WIDE = [3.6, 2.5, 1.8, 1.3, 0.95];
const SaltPlain: React.FC<{ plain: Plain; high: number; t: number; isLite: boolean }> = ({ plain, high, t, isLite }) => {
  const { horizon, low, left, right } = plain;
  const { fields, ridges } = netOf(plain);
  const wet = 1 - soft(t, 22, 96);
  const strips = (seed: string, count: number) => range(count).map((i) => { const z = mix(4.4, 11, pick(i, `${seed}z`)); const y = horizon + (low - horizon) / z; const x = mix(left, right, pick(i, `${seed}x`)); const w = mix(14, 40, pick(i, `${seed}w`)); return `M${n1(x - w)} ${n1(y)}q${n1(w)} ${n1(-9 / z)} ${n1(w * 2)} 0q${n1(-w)} ${n1(9 / z)} ${n1(-w * 2)} 0Z`; }).join("");
  return (
    <>
      <path d={`M${left - 20} ${n1(horizon)}H${right + 20}V${low + 20}H${left - 20}Z`} fill={SALT.fill} />
      <path d={`M${left - 20} ${n1(horizon)}H${right + 20}V${n1(mix(horizon, low, 0.23))}H${left - 20}Z`} fill={blend("#EFE4F1", BRINE[0][0], wet)} />
      <path d={strips("ss1", 14)} fill={brineColor(brineAt(t, BANDS), 0)} /><path d={strips("ss2", 12)} fill="#fff" opacity={n1(1 - wet * 0.7)} />
      {range(BANDS).reverse().map((band) => {
        const own = fields.filter((field) => field.band === band).map((field, i) => ({ field, i, k: waterAt(field, t) })).filter(({ k }) => k > 0.01);
        const salty = brineAt(t, band);
        const grown = ridges.filter((ridge) => ridge.band === band).map((ridge) => ridgeAt(ridge, t)).filter((ridge) => ridge !== null);
        const net = grown.map(([p, q]) => `M${n1(p[0])} ${n1(p[1])}L${n1(q[0])} ${n1(q[1])}`).join("");
        const w = RIDGE_WIDE[band];
        return (
          <React.Fragment key={band}>
            <path d={own.map(({ field, k }) => pond(field, k * mix(0.97, 1.25, soft(k, 0.93, 1)))).join("")} fill={brineColor(salty, 0)} stroke={blend(brineColor(salty, 1), brineColor(salty, 0), soft(wet, 0.7, 1))} strokeWidth={n1(w * 0.55)} />
            {!isLite && <path d={own.filter(({ field, i }) => field.corners[0][1] - field.corners[3][1] !== 0 && i % 2 === 0).map(({ field, k }) => pond(field, k * 0.5, -3 / field.z, -2 / field.z)).join("")} fill={brineColor(salty, 2)} opacity={n1(0.6 - 0.35 * wet)} />}
            {band < 3 && <path d={fields.filter((field, i) => field.band === band && i % 3 !== 1).map((field, i) => { const s = 1 - waterAt(field, t); const [x, y] = field.middle; return s <= 0 ? "" : range(5).map((j) => { const [dx, dy] = [(pick(i * 5 + j, "sfx") - 0.5) * 58, (pick(i * 5 + j, "sfy") - 0.5) * 22]; return `M${n1(x + dx / field.z)} ${n1(y + dy / field.z)}l${n1((4 * s) / field.z)} ${n1(-1 / field.z)}`; }).join(""); }).join("")} stroke={SALT.shade} strokeWidth={n1(w * 0.6)} />}
            {net && <><path d={net} stroke={SALT.deep} strokeWidth={n1(w * 1.7)} transform={`translate(${n1(w * 0.25)} ${n1(w * 0.45)})`} /><path d={net} stroke="#fff" strokeWidth={w} /></>}
          </React.Fragment>
        );
      })}
      <Range plain={plain} high={high} wet={wet} t={t} />
      <path d={`M${left - 20} ${n1(horizon)}H${right + 20}`} stroke={INK} strokeWidth="1.700" />
      <path d={range(9).map((i) => { const s = soft(t, 84, 116) * Math.max(0, Math.sin(t / 14 + i * 2.3)) ** 9; const [x, y] = placeOn(plain, mix(-60, 260, pick(i, "sgx")) * 1.2, mix(1.05, 2.6, pick(i, "sgz"))); return s > 0.01 ? star(x, y, 7 * s) : ""; }).join("")} fill="#8C82D8" />
    </>
  );
};
const RESTS: [number, number, number][] = [[84, 1.72, 1], [196, 1.34, -1], [134, 2.5, 1]]; // x, distance and direction of the birds that stay
export const SaltScene: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = scenePageOf(zone, W, H);
  const high = page.isShort ? 25 : 15;
  const horizon = page.words.bottom + high + 5;
  const plain: Plain = { horizon, low: page.low, left: page.left, right: page.right };
  const deep = page.low - horizon;
  const up = 1 - EASE.out(ramp(t, 0, 32));
  const flights = [-1, 1].map((side) => flightAt(page, plain, side, t));
  const size = page.isShort ? 0.78 : 0.62;
  const heaps = page.isShort ? [[-6, 2.9, 25, 60], [38, 3.7, 18, 74], [218, 2.7, 27, 66]] : [[-200, 2.4, 26, 60], [-142, 3.2, 19, 74], [350, 2.3, 27, 66], [410, 3.1, 18, 80]];
  const pool = brineAt(t, 1);
  const wide = 1 - (1 - ramp(t, 2, 46)) ** 2.2;
  // rings on the water: each swells and fades as it runs out
  const wades = (x: number, y: number, k: number, own: number, wide: number, seen = 1) => range(2).map((i) => { const s = ((t / 58 + i / 2 + own) % 1); return <path key={i} d={ellipse(x, y, (4 + 15 * s) * k, (1 + 3.4 * s) * k)} fill="none" stroke="#fff" strokeWidth={wide} opacity={(seen * inOut(s, 1, 0.25, 0.5)).toFixed(3)} />; });
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <g transform={`translate(0 ${n1(up * (deep + high + 30))})`}>
          <SaltPlain plain={plain} high={high} t={t} isLite={isLite} />
          {heaps.map(([x, z, half, born]) => <SaltHeap key={x} at={[x, horizon + deep / z]} half={half} t={t} born={born} />)}
          {RESTS.map(([x, z, way], i) => {
            const at: Spot = [page.isShort ? x : 100 + (x - 120) * 2.6, horizon + deep / z];
            const k = (size / z) * 1.25;
            return (
              <g key={x}>
                {wades(at[0], at[1], k, i * 0.3, 1.1)}<path d={smear(at[0], at[1] + 1, 15 * k, 50 * k, t)} fill="#E2607F" opacity="0.55" />
                <g transform={`translate(${n1(at[0])} ${n1(at[1])}) scale(${(way * k).toFixed(3)} ${k.toFixed(3)})`}><Flamingo pose={grazeAt(t, i)} edge={2 / Math.sqrt(k)} /></g>
              </g>
            );
          })}
        </g>
        {/* where the object stands: a pan of brine with a crust of salt */}
        <g transform={objectGroup(page)}>
          <path d={ellipse(100, 200, 172 * wide, 10.5 * wide)} fill={SALT.fill} stroke={INK} strokeWidth="2" />
          <path d={ellipse(100, 199.4, 164 * wide, 8.2 * wide)} fill={brineColor(pool, 0)} stroke={brineColor(pool, 1)} strokeWidth="1.500" />
          <path d={`M${n1(100 - 140 * wide)} 201h${n1(34 * wide)}M${n1(100 + 104 * wide)} 202.500h${n1(40 * wide)}M${n1(100 - 118 * wide)} 204.500h${n1(26 * wide)}`} stroke={brineColor(pool, 2)} strokeWidth="1.700" />
          <path d={`M${n1(100 - 110 * wide)} 198Q${n1(100 - 80 * wide)} 190 ${n1(100 - 40 * wide)} 191T${n1(100 + 50 * wide)} 190.500T${n1(100 + 112 * wide)} 197Q${n1(100 + 70 * wide)} 207 100 206.500T${n1(100 - 110 * wide)} 198Z`} fill={SALT.fill} stroke={INK} strokeWidth="1.900" /><path d={`M${n1(100 - 100 * wide)} 199.500Q100 208 ${n1(100 + 104 * wide)} 198.500Q100 203 ${n1(100 - 100 * wide)} 199.500Z`} fill={SALT.shade} />
          <Cubes t={t} isFront={false} />
          {flights.map(({ side, isDown }) => isDown > 0 && t > 100 && <React.Fragment key={side}>{wades(100 + side * 143, 201, 1.1 * isDown, side * 0.2 + 1, 1.5, isDown)}</React.Fragment>)}
        </g>
        {flights.map((flight) => <g key={flight.side} transform={up > 0 ? `translate(0 ${n1(up * (deep + high + 30))})` : undefined}><Bird flight={flight} /></g>)}
      </g>
    </Full>
  );
};
export const SaltFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  return <OnObject size={size} opacity={seen}><Cubes t={t} isFront /></OnObject>;
};

/* ------------------------------------------------------------------ SandDune */
const SAND = { fill: "#F2B45A", light: "#FBD590", shade: "#C67A33", deep: "#8F4E1D", far: "#F8D9A8", farShade: "#E5AE70", mid: "#F5C67E", midShade: "#D7924B" };
/** Grains that hop in the wind: short strokes, each as long as its way in one frame. */
const grains = (list: ReturnType<typeof hopsAt>, groundAt: (x: number) => number) => list.map(({ x, up, long }) => `M${n1(x)} ${n1(groundAt(x) - up)}l${n1(-long)} ${n1(up > 6 ? 1.6 : 0.4)}`).join("");
/** Wind ripples: lines along the slope that wander down the wind. */
const ripples = (surface: (x: number) => number, from: number, to: number, rows: number, t: number, gap: number, ground: number) => range(rows).map((row) => {
  const deep = 8 + row * gap;
  let d = "";
  let last: { x: number; y: number; over: number } | undefined;
  for (let x = from; x <= to; x += 5) {
    const y = surface(x);
    const over = Number.isFinite(y) ? Math.min(Math.sin(x / 13 + row * 2.4 - t / 26) + 0.35, (ground - y - deep) / 8) : -9;
    const now = { x, y: y + deep + 1.6 * Math.sin(x / 6 - t / 15 + row * 2), over };
    // a line begins and ends exactly where it is over the limit, not on the next step
    if (last && last.over > -9 && over > -9 && last.over > 0 !== over > 0) {
      const s = last.over / (last.over - over);
      d += `${over > 0 ? "M" : "L"}${n1(mix(last.x, x, s))} ${n1(mix(last.y, now.y, s))}`;
    } else if (over > 0 && !(last && last.over > 0)) d += `M${n1(x)} ${n1(now.y)}`;
    if (over > 0) d += `L${n1(x)} ${n1(now.y)}`;
    last = now;
  }
  return d;
}).join("");
/** A dune with its bright back and its dark steep front; the crest line winds down towards us. */
const Dune: React.FC<{ x: number; base: number; high: number; low: number; tones: readonly [string, string, string]; t: number; seed: number; rows?: number }> = ({ x, base, high, low, tones, t, seed, rows = 0 }) => {
  const at = (u: number): Spot => [x + u * high, base - duneHeight(u) * high];
  const back = range(25).map((i) => at(mix(-2.9, 0, i / 24)));
  const crest: Spot = [x, base - high];
  const foot: Spot = [x + 1.5 * high, base];
  const wind = `Q${n1(x + 0.3 * high)} ${n1(base - 0.72 * high)} ${n1(x + 0.1 * high)} ${n1(base - 0.46 * high)}T${n1(x + 0.26 * high)} ${n1(base + 2)}Q${n1(x + 0.4 * high)} ${n1(mix(base, low, 0.5))} ${n1(x + 0.1 * high)} ${n1(low)}`;
  // tongues of sand that slide down the front, one after the other
  const slides = range(4).map((i) => { const s = ((t / 66 + i * 0.29 + seed) % 1); const gone = soft(s, 0.55, 1); const u = mix(0.35, 0.9, pick(i + seed * 7, "sdu")); const y0 = base - high * (1 - u / 1.5) + 3; const run = soft(s, 0, 0.75) * high * 0.42; return `M${n1(x + u * high + high * 0.02 * gone)} ${n1(y0 + run * gone)}q${n1(-high * 0.03 * (1 - gone))} ${n1(run * 0.5 * (1 - gone))} ${n1(high * 0.02 * (1 - gone))} ${n1(run * (1 - gone))}`; }).join("");
  return (
    <g stroke={INK} strokeWidth={high > 60 ? 2 : 1.3}>
      <path d={`M${back.map(([a, b]) => `${n1(a)} ${n1(b)}`).join("L")}L${n1(foot[0])} ${n1(foot[1])}Q${n1(x + 0.9 * high)} ${n1(low)} ${n1(x + 0.1 * high)} ${n1(low)}T${n1(back[0][0])} ${n1(back[0][1])}Z`} fill={tones[0]} />
      <path d={`M${n1(crest[0])} ${n1(crest[1])}${wind}Q${n1(x + 0.9 * high)} ${n1(low)} ${n1(foot[0])} ${n1(foot[1])}Z`} fill={tones[1]} />
      <path d={`M${back.slice(9).map(([a, b]) => `${n1(a)} ${n1(b + 2.2)}`).join("L")}L${n1(x - high * 0.02)} ${n1(base - high * 0.9)}Q${n1(x - high * 0.5)} ${n1(base - high * 0.76)} ${n1(back[9][0])} ${n1(back[9][1] + 5)}Z`} fill={tones[2]} stroke="none" />
      <path d={slides} fill="none" stroke={tones[0]} strokeWidth={high > 60 ? 2.4 : 1.2} opacity="0.75" />
      {rows > 0 && <path d={ripples((a) => { const u = (a - x) / high; return u > -0.06 ? Infinity : base - duneHeight(u) * high; }, Math.max(-90, x - 2.7 * high), x - high * 0.08, rows, t, high * 0.1, low)} fill="none" stroke={tones[1]} strokeWidth="1.200" opacity="0.7" />}
    </g>
  );
};
/** Camels go one behind the other, both legs of a side together, and carry luggage. */
const Camel: React.FC<{ x: number; y: number; k: number; t: number; load: string }> = ({ x, y, k, t, load }) => {
  const swing = (off: number) => Math.sin(t / 11 + off) * 5;
  const leg = (hip: number, off: number) => `M${hip} -16L${n1(hip + swing(off) * 0.5)} -8L${n1(hip + swing(off))} 0`;
  return (
    <g transform={`translate(${n1(x)} ${n1(y + Math.sin(t / 11) ** 2 * 0.5)}) scale(${k}) rotate(${n1(Math.sin(t / 11) * 1.4)})`} stroke={INK}>
      {[Math.PI, 0].map((off) => <React.Fragment key={off}><path d={leg(-9, off) + leg(9, off)} fill="none" strokeWidth="6" /><path d={leg(-9, off) + leg(9, off)} fill="none" stroke={off ? "#96602F" : "#C08A4E"} strokeWidth="3" /></React.Fragment>)}
      <path d="M-15 -15Q-18 -24 -9 -27Q-3 -38 3 -27Q10 -26 14 -22Q20 -17 24 -27L26 -38Q26 -43 31 -42L37 -39Q38 -36 33 -36L31 -35Q31 -20 24 -14Q16 -10 8 -12H-8Q-13 -11 -15 -15Z" fill="#C08A4E" strokeWidth="2.400" /><path d="M-16 -22Q-20 -17 -18 -11" fill="none" strokeWidth="2" />
      <path d="M-10 -26H8V-14H-10Z" fill={load} strokeWidth="2" /><path d="M-1 -26V-14M-10 -22H8" stroke="#fff" strokeWidth="1.400" opacity="0.8" /><circle cx="31" cy="-39.500" r="1" fill={INK} stroke="none" />
    </g>
  );
};
const ARMS: [string, number, number, number, string][] = [["JOBS", -94, 1, 58, "#FFCE00"], ["HAMBURG", -74, -1, 52, "#FBF3E2"], ["BERLIN", -58, 1, 46, "#FBF3E2"], ["MÜNCHEN", -42, -1, 52, "#FBF3E2"]]; // words, height, direction, length, colour
/** An old signpost: its arms swing a little on their nails when the wind gets hold of them. */
const Signpost: React.FC<{ x: number; y: number; k: number; t: number; freeAt: (up: number) => number }> = ({ x, y, k, t, freeAt }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k}) rotate(-3)`} stroke={INK} strokeWidth="2">
    <path d="M-4.500 6L-4 -106L0 -111L4 -106L4.500 6Z" fill="#A9713B" /><path d="M1.800 4V-104" stroke="#7C4C1F" strokeWidth="2.400" /><path d="M-2 -8V-34M-1.800 -48V-66M-2 -80V-100" stroke="#D9A566" strokeWidth="1.300" />
    {ARMS.map(([word, high, way, long, color]) => {
      const free = freeAt(-high * k);
      const swing = free * (2.2 * Math.sin(t / 18 + high) + 0.9 * Math.sin(t / 11 + high));
      const [a, b] = [-14 * way, (long - 14) * way];
      return (
        <g key={word} transform={`translate(0 ${high}) rotate(${n1(swing + way * 1.5)})`}>
          <path d={`M${a} -7H${b}L${b + 9 * way} 0L${b} 7H${a}Z`} fill={color} /><path d={`M${a + 2 * way} 4.800H${b}`} stroke={INK} strokeWidth="1.400" opacity="0.35" />
          <text x={(a + b) / 2 + 2 * way} y="4.300" fontSize="12" fill={INK} letterSpacing=".4" {...LETTERS}>{word}</text>
        </g>
      );
    })}
  </g>
);
/** A chest, half in the sand, full of papers with a tick on them. */
const Chest: React.FC<{ x: number; y: number; k: number; t: number; opens: number }> = ({ x, y, k, t, opens }) => {
  const lid = -soft(t, opens, opens + 38) * 34;
  const sheet = (dx: number, turn: number, color: string) => <g key={dx} transform={`translate(${dx} ${n1(mix(-8, -37, soft(t, opens + 12 + Math.abs(dx) / 3, opens + 56 + Math.abs(dx) / 3)))}) rotate(${turn})`}><path d="M-8 -13H5L9 -9V14H-8Z" fill="#fff" strokeWidth="1.500" /><path d="M-5 -7H3M-5 -3H6" stroke="#A9B5CB" strokeWidth="1.500" /><circle cx="1" cy="4" r="4" fill={color} strokeWidth="1" /><path d="M-1 4L.6 5.700L3.300 2.400" fill="none" stroke="#fff" strokeWidth="1.300" /></g>;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k}) rotate(5)`} stroke={INK} strokeWidth="2">
      <g transform={`translate(-25 -24) rotate(${n1(lid)}) translate(25 24)`}><path d="M-26 -24Q-26 -41 -10 -41H12Q27 -41 27 -24Z" fill="#B9783E" /><path d="M-22 -28Q-21 -37.500 -10 -37.500H11" fill="none" stroke="#E2A869" strokeWidth="2" /><path d="M-14 -41Q-18 -33 -18 -24M15 -41Q19 -33 19 -24" stroke="#E3A233" strokeWidth="4" fill="none" /></g>
      {t > opens && <><path d="M-24 -24H25V-14H-24Z" fill="#5A3417" />{sheet(-11, -13, "#22A05A")}{sheet(13, 12, "#1F6FEB")}{sheet(1, -2, "#22A05A")}</>}
      <path d="M-26 -24H27L24 8H-24Z" fill="#A5672F" /><path d="M-25 -13H26M-24.500 -2H25" stroke="#7A471B" strokeWidth="1.500" /><path d="M-18 -24L-16.500 8M19 -24L17.500 8" stroke="#E3A233" strokeWidth="4.400" /><path d="M-24 -21.500H24" stroke="#D58F4F" strokeWidth="1.700" />
      <path d="M-5 -26H6V-14Q0 -10 -5 -14Z" fill="#FFCE00" strokeWidth="1.500" /><circle cx=".5" cy="-19" r="1.500" fill={INK} stroke="none" />
    </g>
  );
};
/** A fennec: ears as long as its face, which hear a beetle under the sand. */
const Fennec: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const id = useId().replace(/:/g, "");
  const { out, left, right, look, blink } = foxAt(t);
  if (out <= 0) return null;
  const heap = soft(out, 0, 0.3); // the sand rises before the ears come through
  const crumbs = range(9).map((i) => { const age = (t - FOX_OUT) * 0.55 - i * 0.4; if (age < 0 || age > 22) return ""; const vx = (pick(i, "fxv") - 0.5) * 5, vy = -mix(2.5, 5, pick(i, "fxw")); return ellipse(vx * age, Math.min(0, vy * age + 0.225 * age * age), 1.7 * inOut(age, 22, 3, 8), 1.3 * inOut(age, 22, 3, 8)); }).join("");
  const ear = (way: number, turn: number) => (
    <g transform={`translate(${way * 9} -9) rotate(${n1(way * 14 + turn * 9)}) scale(${way} 1)`}><path d="M-6 2Q-6 -20 6 -31Q12 -16 8 3Z" fill="#EBC48A" /><path d="M-2.500 0Q-2 -16 5 -25Q8.500 -13 5.500 1Z" fill="#F7CFC4" stroke="none" /></g>
  );
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="1.900">
      <path d={ellipse(0, 1, 25 * heap, 6 * heap)} fill={SAND.shade} stroke="none" />
      <clipPath id={`${id}sand`}><path d="M-60 -90H60V6H-60Z" /></clipPath>
      <g clipPath={`url(#${id}sand)`}><g transform={`translate(0 ${n1((1 - out) * 64)})`}>
        <path d="M-12 6Q-13 -4 -7 -8H7Q13 -4 12 6Z" fill="#EBC48A" /><path d="M-5 6Q-5 -4 0 -6Q5 -4 5 6Z" fill="#FFF6E4" stroke="none" />
        <g transform={`translate(${n1(mix(-1, 1.5, look))} ${n1(mix(-15, -17, look))}) rotate(${n1(mix(-5, 7, look))})`}>
          {ear(-1, left)}{ear(1, right)}
          <path d="M-14 -7Q-10 -14 0 -14Q10 -14 14 -7Q13 0 7 4L0 10L-7 4Q-13 0 -14 -7Z" fill="#EBC48A" /><path d="M-13 -5Q-8 -4 -5 0L0 9.500L-7 4Q-12 1 -13 -5ZM13 -5Q8 -4 5 0L0 9.500L7 4Q12 1 13 -5Z" fill="#FFF6E4" stroke="none" />
          <path d={ellipse(-5.6, -4, 2.2, mix(2.6, 0.7, blink)) + ellipse(5.6, -4, 2.2, mix(2.6, 0.7, blink))} fill={INK} stroke="none" /><path d={ellipse(-5, -5, 0.8 * (1 - blink)) + ellipse(6.2, -5, 0.8 * (1 - blink))} fill="#fff" stroke="none" />
          <path d="M-2.400 6.500H2.400L0 9.500Z" fill={INK} strokeWidth=".8" />
        </g>
      </g></g>
      <g transform={`translate(0 ${n1(10 * (1 - heap))}) scale(1 ${n1(Math.max(0.02, heap))})`} opacity={n1(soft(heap, 0, 0.5))}><path d="M-30 14Q-28 1 -18 1.500Q-12 6 -4 3.500Q4 6.500 11 3Q19 0 23 3Q30 5 32 14Z" fill={SAND.fill} stroke="none" /><path d="M-28 6Q-24 1 -18 1.500Q-12 6 -4 3.500Q4 6.500 11 3Q19 0 23 3Q27 4 29 7" fill="none" strokeWidth="1.600" /></g>
      {crumbs && <path d={crumbs} fill={SAND.fill} strokeWidth=".8" />}
    </g>
  );
};
/** The stream of sand beside the words and the cone it builds where it lands. */
const SandFall: React.FC<{ fall: Fall; groundAt: (x: number) => number; t: number }> = ({ fall, groundAt, t }) => {
  const to = groundAt(fall.x);
  const outline = streamAt(fall, to, t);
  let sum = 0;
  for (let i = WIND; i < t - 30; i += 4) sum += strengthOf(fall.way, i) * Math.min(4, t - 30 - i);
  const high = 3 * Math.sqrt(sum);
  const x = fall.x + fall.way * 4.5;
  const [near, far] = [groundAt(x - high * 1.5) + 2, groundAt(x + high * 1.5) + 2];
  const cone = `M${n1(x - high * 1.5)} ${n1(near)}Q${n1(x - high * 0.4)} ${n1(to - high * 0.85)} ${n1(x)} ${n1(to - high)}Q${n1(x + high * 0.4)} ${n1(to - high * 0.85)} ${n1(x + high * 1.5)} ${n1(far)}`;
  const dust = strengthOf(fall.way, t - 40) * 0.9;
  return (
    <>
      {outline && <><path d={pathOf(outline)} fill={SAND.fill} stroke={SAND.deep} strokeWidth="1.200" /><path d={range(12).map((i) => { const y = ((i / 12 + t * 0.02) % 1) ** 2 * (to - fall.from); return y > outline[0][1] - fall.from + 12 && fall.from + y < outline[outline.length / 2 - 1][1] - 8 ? `M${n1(x + (pick(i, "ffx") - 0.5) * 3)} ${n1(fall.from + y)}v${n1(4 + y * 0.03)}` : ""; }).join("")} stroke={SAND.light} strokeWidth="1.500" /></>}
      {high > 0.1 && <><path d={cone} fill={SAND.fill} stroke={INK} strokeWidth={n1(1.7 * soft(high, 0, 4))} /><path d={`M${n1(x)} ${n1(to - high)}Q${n1(x + high * 0.4)} ${n1(to - high * 0.85)} ${n1(x + high * 1.5)} ${n1(far)}L${n1(x + high * 0.3)} ${n1(to + 2)}Q${n1(x + high * 0.36)} ${n1(to - high * 0.4)} ${n1(x)} ${n1(to - high)}Z`} fill={SAND.shade} /></>}
      {dust > 0.005 && <path d={range(7).map((i) => { const s = (t / 36 + i / 7) % 1; return ellipse(x + (pick(i, "fdx") - 0.5) * 34 * s, to - high - 9 * s, 4.6 * dust * Math.sin(s * Math.PI) ** 2); }).join("")} fill={SAND.light} opacity="0.9" />}
    </>
  );
};
/** The slab of sandstone the object stands on, in thin layers, eaten by the wind. */
const Slab: React.FC<{ left: number; right: number; y: number }> = ({ left, right, y }) => {
  const steps = Math.round((right - left) / 24);
  const edge = (deep: number, seed: string) => range(steps + 1).map((i): Spot => [mix(right - deep * 0.7, left + deep * 0.7, i / steps), y + deep + (pick(i, seed) - 0.5) * 2.6]);
  return (
    <g stroke={INK} strokeWidth="1.900">
      <path d={pathOf([[left, y], [right, y], [right + 2, y + 3.5], ...edge(12, "slb1"), [left - 2, y + 3.5]])} fill="#D9824A" />
      <path d={pathOf([[left - 1, y + 4], [right + 1, y + 4], ...edge(12, "slb1")])} fill="#B9612F" stroke="none" />
      <path d={`M${n1(left + 4)} ${n1(y + 4.4)}H${n1(right - 6)}M${n1(left + 20)} ${n1(y + 8)}H${n1(mix(left, right, 0.44))}M${n1(mix(left, right, 0.52))} ${n1(y + 7.6)}H${n1(right - 14)}`} stroke="#8A3F1B" strokeWidth="1" /><path d={`M${n1(left + 3)} ${n1(y + 1.8)}H${n1(right - 3)}`} stroke="#F2A870" strokeWidth="1.500" />
    </g>
  );
};
const Desert: React.FC<{ page: ScenePage; low: Low; top: number; t: number }> = ({ page, low, top, t }) => {
  const { base, k, from, to, sign, chest, fox } = low;
  const [left, right, wide] = [page.left - 30, page.right + 30, page.right - page.left + 60];
  // small dunes walk faster than big ones
  const walk = (i: number, high: number, start: number) => left - high * 3 + ((start * wide + (t * 26) / high + i * 3) % (wide + high * 5));
  const wind = soft(t, WIND, WIND + 26);
  const horizon = top + 34 * k;
  const high = 112 * k;
  const crest = crestAt(t, from, to);
  const covered = (x: number) => duneHeight((x - crest) / high) * high;
  const caravan = left + 40 + t * 0.42;
  const farGround = (x: number) => horizon - 7 * k - 9 * k * Math.sin((x - left) / 92) - 3 * k * Math.sin((x - left) / 37);
  const hill = (f: (x: number) => number) => `M${left} ${page.low + 20}L${range(41).map((i) => { const x = mix(left, right, i / 40); return `${n1(x)} ${n1(f(x))}`; }).join("L")}L${right} ${page.low + 20}Z`;
  const plain = (x: number) => base - 40 * k + 5 * k * Math.sin(x / 47);
  return (
    <>
      <path d={hill(farGround)} fill={SAND.far} stroke={INK} strokeWidth="1.400" />
      {range(4).map((i) => <Camel key={i} x={caravan + (3 - i) * 36 * Math.sqrt(k)} y={farGround(caravan + (3 - i) * 36 * Math.sqrt(k)) + 1} k={0.56 * Math.sqrt(k)} t={t + i * 7} load={["#1F6FEB", "#DD1F26", "#22A05A", "#7A3FC4"][i]} />)}
      {[[30, 0.12, 0], [24, 0.46, 1], [34, 0.8, 2]].map(([h, start, i]) => <Dune key={i} x={walk(i, h, start)} base={horizon + 20 * k} high={h * k} low={horizon + 20 * k + h * k * 0.2} tones={[SAND.far, SAND.farShade, "#FDEBCB"]} t={t} seed={i * 0.37} />)}
      <path d={hill((x) => horizon + 19 * k + 3 * k * Math.sin(x / 40))} fill={SAND.mid} />
      {[[46, 0.28, 3], [38, 0.74, 4]].map(([h, start, i]) => <Dune key={i} x={walk(i, h, start)} base={horizon + 56 * k} high={h * k} low={horizon + 56 * k + h * k * 0.2} tones={[SAND.mid, SAND.midShade, "#FCE0AF"]} t={t} seed={i * 0.21} rows={3} />)}
      <path d={hill(plain)} fill={SAND.fill} stroke={INK} strokeWidth="1.700" />
      <path d={range(9).map((row) => { const y = base - 30 * k + row * 6.4 * k; return range(Math.ceil(wide / 46) + 1).map((i) => { const x = left + ((i * 46 + pick(row, "rpx") * 40 + t * wind * 0.35) % (wide + 40)); return `M${n1(x - 17)} ${n1(y)}q8 ${n1(-3 * k)} 17 0t17 0`; }).join(""); }).join("")} fill="none" stroke={SAND.shade} strokeWidth="1.300" opacity="0.65" />
      <Signpost x={sign} y={base + 4 * k} k={k * 1.02} t={t} freeAt={(up) => ramp(up - covered(sign), 0, 16)} />
      <Chest x={chest} y={base + 2 * k} k={k * 1.05} t={t} opens={124} />
      <path d={`M${n1(chest - 40 * k)} ${n1(base + 14 * k)}Q${n1(chest - 26 * k)} ${n1(base - 5 * k)} ${n1(chest - 6 * k)} ${n1(base + 4 * k)}T${n1(chest + 34 * k)} ${n1(base - 6 * k)}Q${n1(chest + 50 * k)} ${n1(base + 2 * k)} ${n1(chest + 62 * k)} ${n1(base + 14 * k)}Z`} fill={SAND.light} stroke={INK} strokeWidth="1.500" />
      <Fennec x={fox} y={base - 3 * k} k={k * 1.02} t={t} />
      <Dune x={crest} base={base + 10 * k} high={high} low={page.low + 26} tones={[SAND.fill, SAND.shade, SAND.light]} t={t} seed={0.5} rows={6} />
      {wind > 0 && <path d={grains(hopsAt(t, 34, left, right, "gr"), (x) => Math.min(base + 8 * k, base + 10 * k - covered(x)))} stroke={SAND.deep} strokeWidth="1.500" opacity={n1(0.85 * wind)} />}
    </>
  );
};
/** The wind blows the sand off the object; it falls past the words, and below the dunes walk on and leave more behind. */
export const DuneScene: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = scenePageOf(zone, W, H);
  const top = page.words.bottom + 12;
  const low = lowOf(page, top);
  const { left, right, falls } = fallsOf(page);
  const up = 1 - EASE.out(ramp(t, 0, 32));
  const wind = soft(t, WIND, WIND + 26);
  const y = page.y(SLAB_TOP);
  // it lands on the plain, or on the back of the big dune once that has come there
  const groundAt = (x: number) => low.base - 10 * low.k + Math.min(0, 20 * low.k - 112 * low.k * duneHeight((x - crestAt(t, low.from, low.to)) / (112 * low.k)));
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <g transform={`translate(0 ${n1(up * (page.low - top + 20))})`}><Desert page={page} low={low} top={top} t={t} /></g>
        {falls.map((fall) => <SandFall key={fall.way} fall={fall} groundAt={groundAt} t={t} />)}
        <g opacity={soft(t, 0, 14)}>
          <Slab left={left} right={right} y={y} />
          {/* a thin sheet of sand on the way to the edge */}
          {wind > 0 && <><path d={range(Math.ceil((right - left) / 30)).map((i) => { const x = left + ((i * 30 + t * 1.5) % (right - left - 14)); const s = flowAt(t) * wind * inOut(x - left, right - left - 14, 24, 24); return s > 0.01 ? `M${n1(x)} ${n1(y + 0.5)}q${n1(9 * s)} ${n1(-5 * s)} ${n1(14 * Math.min(1, s * 6))} 0Z` : ""; }).join("")} fill={SAND.fill} stroke={INK} strokeWidth="1" />
          <path d={grains(hopsAt(t, page.isShort ? 10 : 26, left, right, "gs"), () => y)} stroke={SAND.deep} strokeWidth="1.300" opacity={n1(wind * 0.8)} /></>}
        </g>
      </g>
    </Full>
  );
};
export const DuneFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const surface = surfaceAt(t).filter(([x]) => x >= HEAP_LEFT && x <= HEAP_RIGHT);
  // the crest is the middle of the highest places, so it wanders evenly and does not hop from spot to spot
  const highest = Math.min(...surface.map(([, y]) => y));
  const weights = surface.map(([, y]) => Math.exp((highest - y) / 1.6));
  const crestX = surface.reduce((sum, [x], i) => sum + x * weights[i], 0) / weights.reduce((sum, w) => sum + w, 0);
  const crest: Spot = [crestX, SLAB_TOP - heightAt(t, crestX)];
  const lee: Spot[] = [crest, ...surface.filter(([x]) => x > crest[0])];
  const rise = EASE.out(ramp(t, 0, 24));
  const wind = soft(t, WIND, WIND + 26);
  const tall = SLAB_TOP - crest[1];
  const at = (x: number) => SLAB_TOP - heightAt(t, x);
  return (
    <OnObject size={size} opacity={seen}>
      <g transform={`translate(0 ${n1(SLAB_TOP * (1 - rise))}) scale(1 ${rise.toFixed(3)})`}>
        <path d={pathOf([...surface, [HEAP_RIGHT, SLAB_TOP + 1], [HEAP_LEFT, SLAB_TOP + 1]])} fill={SAND.fill} stroke={INK} strokeWidth="2.600" />
        {tall > 5 && (
          <>
            {/* the side that lies in the lee is dark, its edge winds down from the crest */}
            <path d={`M${lee.map(([x, y]) => `${n1(x)} ${n1(y + 1.3)}`).join("L")}L${n1(lee[lee.length - 1][0])} ${SLAB_TOP}H${n1(crest[0] + tall * 0.2)}Q${n1(crest[0] + tall * 0.42)} ${n1(SLAB_TOP - tall * 0.24)} ${n1(crest[0] + tall * 0.16)} ${n1(SLAB_TOP - tall * 0.5)}T${n1(crest[0])} ${n1(crest[1] + 1.3)}Z`} fill={SAND.shade} opacity="0.9" />
            <path d={`M${surface.filter(([x, y]) => x < crest[0] - 4 && SLAB_TOP - y > 5).map(([x, y]) => `${n1(x)} ${n1(y + 3.4)}`).join("L")}`} fill="none" stroke={SAND.light} strokeWidth="3.600" />
            <path d={ripples((x) => (SLAB_TOP - at(x) > 14 ? at(x) : Infinity), -50, crest[0] - 6, Math.ceil(tall / 13), t, 11, SLAB_TOP - 3)} fill="none" stroke={SAND.shade} strokeWidth="1.500" opacity="0.75" />
          </>
        )}
      </g>
      {wind > 0 && <path d={grains(hopsAt(t, 40, HEAP_LEFT, HEAP_RIGHT, "gh"), at)} stroke={SAND.deep} strokeWidth="1.700" opacity={n1(wind * (0.25 + 0.7 * flowAt(t)))} />}
    </OnObject>
  );
};

export const pack17 = {
  scene: { geodeOpen: GeodeScene, crystalGrow: CrystalScene, giantSnowflake: SnowflakeScene, saltFlat: SaltScene, sandDune: DuneScene },
  object: { geodeOpen: [GeodeFront, 0], crystalGrow: [CrystalFront, 6], giantSnowflake: [SnowflakeFront, 6], saltFlat: [SaltFront, 6], sandDune: [DuneFront, 0] },
} satisfies Pack;
