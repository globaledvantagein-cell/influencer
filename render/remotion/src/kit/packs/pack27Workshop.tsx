import React, { useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { hump, soft, softStart } from "./packTiming";
import { clamp01, ellipse, n1, open, type P, type Page, pageOf, poly, Rod } from "./pack27Tools";
import { blend, blendAlong } from "./softMotion";

/**
 * workshopBuild: one long camera glide along a workbench. A pillar drill makes the plate, a plane the wooden base, a soldering
 * iron closes the boiler, a caliper checks the flywheel in the vice; every part goes over to the trolley in front, where a model
 * steam engine grows (the classic first project of a metal apprenticeship) and starts to run. Round the object an exploded
 * drawing of a ball bearing closes at the same moments. Lengths are pixels on 9:16; y = 0 is the top of the bench.
 */
const GAP = 880; // from station to station
const BEAT = 44; // ticks per station
const FIRST = 20; // when the camera passes the first one
const JOIN = [32, 76, 118, 166]; // when plate, base, boiler and wheel leave their station
const FLY = 20;
const RUN = 196; // the engine starts
const END = 206; // the camera stands
/** The glide: a little slower at every station; it never stops before the end. */
const cameraAt = (t: number) => {
  const u = (t - FIRST) / BEAT;
  if (u <= 3) return GAP * (u - (0.5 * Math.sin(Math.PI * 2 * u)) / (Math.PI * 2));
  const long = END - FIRST - 3 * BEAT;
  const p = clamp01((t - FIRST - 3 * BEAT) / long);
  return GAP * 3 + (p * p * p - 2 * p * p + p) * ((GAP / BEAT) * 0.5 * long) + (3 * p * p - 2 * p * p * p) * REST;
};
const REST = 470; // way from the last station to the end
const angleAt = (t: number) => softStart(t - RUN, 60) * 0.15;

/* ------------------------------------------------------------------ small drawing helpers */
const box = (x: number, y: number, w: number, h: number, r = 0) => (r ? `M${n1(x + r)} ${n1(y)}h${n1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n1(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n1(-w + 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n1(-h + 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`);
const E = { stroke: INK, strokeWidth: 5 } as const;
const THIN = { stroke: INK, strokeWidth: 3 } as const;
const STEEL = "#C3CEDF"; const STEEL_D = "#8896B2"; const STEEL_L = "#F1F5FB";
const BRASS = "#F2B632"; const BRASS_D = "#C07F12"; const BRASS_L = "#FFE79B";
const WOOD = "#D9A05E"; const WOOD_D = "#A66C30"; const WOOD_L = "#F2CB94";
const COPPER = "#D9793F";

/* ------------------------------------------------------------------ the parts, each round its own middle */
type PartProps = { t: number; turn: number };
/** Wooden base: planed on two edges. */
const Plinth: React.FC<PartProps> = () => (
  <g><path d="M-165 17V-7L-155 -17H155L165 -7V17Z" fill={WOOD} {...E} /><path d="M-160 -7L-152 -14H152L160 -7Z" fill={WOOD_L} /><path d="M-162 6H162V14H-162Z" fill={WOOD_D} opacity="0.55" /><path d="M-140 0C-90 -5 -60 5 -10 0S80 -4 140 1M-100 8C-60 4 -20 11 30 8" stroke={WOOD_D} strokeWidth="2.600" fill="none" /></g>
);
const Plate: React.FC<PartProps & { holes: number }> = ({ holes }) => (
  <g><path d={box(-150, -6, 300, 12, 3)} fill={STEEL} {...E} /><path d="M-146 -3H146" stroke={STEEL_L} strokeWidth="3" />{holes > 0 && <path d={range(4).map((i) => box(-132 + i * 84 - 5, -6, 10, 12 * holes)).join("")} fill="#33405F" />}</g>
);
/** Brass boiler with its chimney, the copper pipe and the cylinder. `heat` = the seam glows. */
const Boiler: React.FC<PartProps & { heat: number; seam: number; fire: number }> = ({ turn, heat, seam, fire }) => {
  const cross = 192 + 17 * Math.cos(turn) - Math.sqrt(48 * 48 - (17 * Math.sin(turn)) ** 2);
  return (
    <g>
      {/* fire box and saddles */}
      <path d="M-56 64V38H56V64Z" fill="#5B6A89" {...E} /><path d={box(-38, 44, 76, 15, 3)} fill={blend("#2A3452", "#FF9A2E", fire)} {...THIN} />{fire > 0 && <path d={range(5).map((i) => { const h = (7 + 4 * Math.sin(turn * 0.8 + i * 2)) * fire; const x = -28 + i * 14; return `M${x - 5} 58Q${x - 3} ${n1(58 - h)} ${x} ${n1(56 - h)}Q${x + 4} ${n1(58 - h)} ${x + 5} 58Z`; }).join("")} fill="#FFE36B" />}
      <path d="M-46 -40L-50 -104H-24L-28 -40Z" fill="#54617F" {...E} /><path d="M-56 -104H-18V-116H-56Z" fill="#DD1F26" {...E} /><path d="M-42 -46L-44 -98" stroke="#8C9AB8" strokeWidth="4" />
      <path d={box(-62, -42, 124, 84, 26)} fill={BRASS} {...E} /><path d="M-52 22C-30 34 30 34 52 22C46 36 36 38 30 38H-34C-44 38 -48 32 -52 22Z" fill={BRASS_D} /><path d="M-46 -27C-20 -33 14 -33 44 -28" stroke={BRASS_L} strokeWidth="7" fill="none" />
      <path d="M-30 -41V41M28 -41V41" stroke={BRASS_D} strokeWidth="7" /><path d={range(7).map((i) => ellipse(-30, -33 + i * 11, 2.3) + ellipse(28, -33 + i * 11, 2.3)).join("")} fill={BRASS_L} />
      {/* water gauge, valve */}
      <circle cx="0" cy="-2" r="16" fill="#FFFFFF" {...THIN} /><path d="M-9 4A10 10 0 1 1 9 4" stroke="#2FA866" strokeWidth="3" fill="none" /><path d={`M0 0L${n1(9 * Math.sin(-1.6 + 2.5 * fire))} ${n1(-9 * Math.cos(-1.6 + 2.5 * fire))}`} stroke="#DD1F26" strokeWidth="3" />
      <path d="M-6 -42V-54H6V-42Z" fill={BRASS_D} {...THIN} /><path d="M-12 -54H12" stroke={INK} strokeWidth="6" />
      {/* pipe and its seam */}
      <Rod d="M44 -38C44 -74 100 -72 100 -36V4" w={9} fill={COPPER} ink={INK} edge={7} shine="#FFC79A" />
      <path d={`M34 -40h20`} stroke={blendAlong(["#D7DEEA", "#FF7A2E", "#FFE36B"], heat)} strokeWidth="9" strokeDasharray={`${n1(20 * seam)} 40`} />
      {/* cylinder with piston rod and cross head */}
      <path d={box(74, 4, 54, 34, 5)} fill="#2E7BEF" {...E} /><path d={box(70, 0, 9, 42, 2) + box(122, 0, 9, 42, 2)} fill={STEEL} {...THIN} /><path d="M84 11H118" stroke="#8FBBFF" strokeWidth="5" /><path d={box(84, 40, 36, 24)} fill="#5B6A89" {...THIN} />
      <path d={`M131 21H${n1(cross)}`} stroke={INK} strokeWidth="10" /><path d={`M131 21H${n1(cross)}`} stroke={STEEL_L} strokeWidth="5" />
    </g>
  );
};
const WHEEL = 62;
const Wheel: React.FC<PartProps & { stand: number }> = ({ turn, stand }) => (
  <g>
    {stand > 0 && <path d="M-9 -4L-26 50H26L9 -4Z" fill="#5B6A89" {...E} opacity={stand} />}
    <path d={ellipse(0, 0, WHEEL) + ellipse(0, 0, WHEEL - 15)} fill="#DD1F26" fillRule="evenodd" {...E} /><path d={`M${n1(-52 * 0.8)} -34A54 54 0 0 1 12 -53`} stroke="#FF8F8A" strokeWidth="5" fill="none" />
    <path d={range(6).map((i) => { const a = turn + (i * Math.PI) / 3; const [c, s] = [Math.cos(a), Math.sin(a)]; return `M${n1(c * 12)} ${n1(s * 12)}L${n1(c * 48)} ${n1(s * 48)}`; }).join("")} stroke={INK} strokeWidth="12" /><path d={range(6).map((i) => { const a = turn + (i * Math.PI) / 3; const [c, s] = [Math.cos(a), Math.sin(a)]; return `M${n1(c * 12)} ${n1(s * 12)}L${n1(c * 50)} ${n1(s * 50)}`; }).join("")} stroke="#F0564C" strokeWidth="6" />
    <circle r="21" fill={STEEL} {...E} /><circle r="8" fill={BRASS} {...THIN} />
  </g>
);

/* ------------------------------------------------------------------ the stations */
/** Hot chips: thrown from the drill, they fall, lie and cool from yellow to grey. */
const Chips: React.FC<{ t: number }> = ({ t }) => (
  <g>{range(18).map((i) => {
    const age = t - 1 - i * 1.3;
    if (age <= 0) return null;
    const [vx, vy] = [mix(-3.4, 3.4, pick(i, "chx")), -mix(1.5, 5.2, pick(i, "chy"))];
    const floor = Math.abs(vx) > 2.1 ? 100 : -4; // the outer ones miss the table
    const land = (-vy + Math.sqrt(vy * vy + 2 * 0.32 * (floor + 8))) / 0.32;
    const a = Math.min(age, land);
    const slip = age > land ? vx * 3 * (1 - Math.exp(-(age - land) / 5)) : 0;
    const [x, y] = [vx * a + slip, -8 + vy * a + 0.16 * a * a];
    const turn = (a * 26 * Math.sign(vx) + i * 50) % 360;
    return <path key={i} d="M-7 3C-6 -6 5 -7 6 0C6 5 -1 5 -1 1" fill="none" stroke={blendAlong(["#FFF0A0", "#FFB52E", "#F0652E", "#9AA7BF", "#9AA7BF"], age / 70)} strokeWidth="4.500" transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${n1(soft(age, 0, 5) * mix(0.8, 1.25, pick(i, "chs")))})`} />;
  })}</g>
);
const Drill: React.FC<{ t: number }> = ({ t }) => {
  const feed = 36 * soft(t, -4, 15) * (1 - soft(t, 19, 34));
  const spin = softStart(t + 34, 20) - softStart(t - 28, 26);
  const twist = (spin * 5) % 16;
  return (
    <g>
      <path d="M46 -14V-352H76V-14Z" fill={STEEL} {...E} /><path d="M54 -20V-348" stroke={STEEL_L} strokeWidth="5" />
      <path d="M-96 0V-12Q-96 -26 -80 -26H96Q112 -26 112 -12V0Z" fill="#3E8E6C" {...E} /><path d="M-84 -18H98" stroke="#7CC7A4" strokeWidth="4" />
      {/* table on its bracket */}
      <path d="M44 -96L-20 -104V-118H84V-88Z" fill="#2F7055" {...E} /><path d={box(-92, -122, 184, 14, 3)} fill={STEEL_D} {...E} /><path d="M-86 -118H86" stroke={STEEL_L} strokeWidth="3" /><path d={box(-88, -146, 22, 24, 2) + box(66, -146, 22, 24, 2)} fill="#5B6A89" {...THIN} />
      {/* spindle, chuck and bit go down together */}
      <g transform={`translate(0 ${n1(feed)})`}>
        <path d={box(-13, -262, 26, 50)} fill={STEEL_L} {...E} /><path d="M-22 -222H22L15 -190H-15Z" fill={STEEL_D} {...E} /><path d={range(3).map((i) => { const x = -16 + ((i * 12 + spin * 7) % 36); return x < 17 ? `M${n1(x)} -217L${n1(x * 0.72)} -195` : ""; }).join("")} stroke={INK} strokeWidth="3" />
        <path d="M-6 -190V-142L0 -134L6 -142V-190Z" fill={STEEL_L} {...THIN} /><path d={range(4).map((i) => { const y = -190 + ((i * 16 + twist) % 56); return y < -144 ? `M-6 ${n1(y + 7)}L6 ${n1(y - 1)}` : ""; }).join("")} stroke={INK} strokeWidth="3" />
      </g>
      {/* head, belt cover, motor behind, switches */}
      <path d={box(70, -336, 66, 74, 8)} fill="#2F7055" {...E} /><path d={range(4).map((i) => `M${84 + i * 13} -326v54`).join("")} stroke="#1F5440" strokeWidth="4" />
      <path d="M-58 -248V-324Q-58 -340 -42 -340H84V-248Z" fill="#3E8E6C" {...E} /><path d="M-48 -320Q-48 -330 -38 -330H74" stroke="#7CC7A4" strokeWidth="6" fill="none" /><path d="M-66 -340H104V-358Q104 -366 96 -366H-40Q-66 -366 -66 -340Z" fill="#2F7055" {...E} />
      <circle cx="-36" cy="-300" r="8" fill="#2FA866" {...THIN} /><circle cx="-36" cy="-274" r="11" fill="#DD1F26" {...THIN} /><path d={box(-16, -316, 40, 16, 3)} fill="#FFF7DE" {...THIN} />
      <g transform={`translate(54 -272) rotate(${n1(feed * 4.4 - 60)})`}><path d={range(3).map((i) => { const a = (i * Math.PI * 2) / 3; return `M0 0L${n1(Math.cos(a) * 54)} ${n1(Math.sin(a) * 54)}`; }).join("")} stroke={INK} strokeWidth="11" /><path d={range(3).map((i) => { const a = (i * Math.PI * 2) / 3; return `M0 0L${n1(Math.cos(a) * 54)} ${n1(Math.sin(a) * 54)}`; }).join("")} stroke={STEEL_L} strokeWidth="5" />{range(3).map((i) => { const a = (i * Math.PI * 2) / 3; return <circle key={i} cx={n1(Math.cos(a) * 54)} cy={n1(Math.sin(a) * 54)} r="10" fill="#22304F" {...THIN} />; })}<circle r="13" fill={STEEL} {...E} /></g>
    </g>
  );
};

/** A shaving that rolls up: a spiral of `long` pixels of wood, as wide as a ribbon seen from the side. */
const curl = (x: number, y: number, long: number, open0: number, turn0: number): string => {
  const steps = 40;
  const pts = range(steps + 1).map((i): P => { const s = i / steps; const a = turn0 + s * long * 0.055; const r = open0 * (1 - 0.72 * s); return [x + Math.sin(a) * r, y - Math.cos(a) * r]; });
  return open(pts);
};
const Planing: React.FC<{ t: number }> = ({ t }) => {
  // two long strokes; between them the plane goes back in a low arch
  const go = -150 + 270 * soft(t, 36, 53) - 250 * soft(t, 53, 62) + 250 * soft(t, 62, 77);
  const back = hump(t - 53, 9) * 10;
  const cut = [soft(t, 37, 53) * (1 - soft(t, 53, 59)), soft(t, 63, 77) * (1 - soft(t, 79, 87))];
  const roll = Math.max(cut[0], cut[1]);
  const lying = [[-206, 0.9, 20], [-232, 0.7, 12], [200, 1, 50], [230, 0.75, 55], [214, 0.6, 78], [-252, 0.62, 80]] as const;
  return (
    <g>
      {/* stops of the bench, the base lies between them on two strips */}
      <path d={box(-186, -34, 16, 34) + box(170, -34, 16, 34)} fill={WOOD_D} {...E} />
      {lying.map(([x, s, from], i) => { const p = soft(t, from, from + 22); return p > 0 && <g key={i} transform={`translate(${x} ${n1(mix(-120, -11 * s, p * p))}) scale(${n1(s * soft(p, 0, 0.2))}) rotate(${n1(140 * (1 - p) + i * 70)})`} fill="none"><path d={curl(0, 0, 130, 15, i)} stroke={INK} strokeWidth="9" /><path d={curl(0, 0, 130, 15, i)} stroke={i % 2 ? WOOD_L : "#FFE3B8"} strokeWidth="4.500" /></g>; })}
      {/* the plane: wooden body, horn in front, iron with its wedge */}
      <g transform={`translate(${n1(go)} ${n1(-36 - back)})`}>
        {roll > 0 && <g fill="none"><path d={curl(-4 - 10 * roll, -52 - 22 * roll, 40 + 170 * roll, 9 + 17 * roll, 2.6)} stroke={INK} strokeWidth="10" /><path d={curl(-4 - 10 * roll, -52 - 22 * roll, 40 + 170 * roll, 9 + 17 * roll, 2.6)} stroke="#FFE3B8" strokeWidth="5" /></g>}
        <path d="M-92 0V-40H-34L-20 -30H6L18 -44H88V0Z" fill="#C98A4B" {...E} /><path d="M-84 -34H-38M24 -38H82" stroke={WOOD_L} strokeWidth="5" /><path d="M-88 -9H84" stroke={WOOD_D} strokeWidth="5" />
        <path d="M-8 -6L-46 -92L-30 -98L6 -12Z" fill={STEEL_L} {...E} /><path d="M-14 -26L-44 -74L-54 -66L-30 -28Z" fill={WOOD_D} {...THIN} />
        <path d="M52 -44C46 -66 58 -72 58 -86C58 -100 80 -98 80 -82C80 -66 74 -60 78 -44Z" fill={WOOD_D} {...E} /><path d="M62 -52C60 -66 68 -74 67 -86" stroke={WOOD_L} strokeWidth="4" fill="none" />
        <path d="M-90 -40C-92 -66 -78 -76 -64 -66C-56 -60 -60 -48 -56 -40Z" fill={WOOD_D} {...E} />
      </g>
    </g>
  );
};

const SolderBack: React.FC = () => (
  <g>
    {/* fire bricks, coil of solder, the holder of the iron with its sponge */}
    <path d={box(-92, -26, 60, 26, 2) + box(-30, -26, 60, 26, 2) + box(32, -26, 60, 26, 2)} fill="#EED9C2" {...E} /><path d="M-84 -18h20M-20 -10h26M44 -18h22" stroke="#C9A98A" strokeWidth="4" />
    <path d="M-214 0V-18H-146V0Z" fill="#54617F" {...E} /><path d={box(-208, -26, 30, 10, 3)} fill="#FFC53D" {...THIN} /><path d={range(6).map((i) => `M${-166 + i * 5} ${-20 - i * 9}l22 -8`).join("")} stroke={INK} strokeWidth="7" /><path d={range(6).map((i) => `M${-166 + i * 5} ${-20 - i * 9}l22 -8`).join("")} stroke={STEEL} strokeWidth="3" />
    <circle cx="214" cy="-34" r="34" fill="#F0564C" {...E} /><circle cx="214" cy="-34" r="23" fill={STEEL_L} {...THIN} /><circle cx="214" cy="-34" r="14" fill="none" stroke={STEEL_D} strokeWidth="3" /><circle cx="214" cy="-34" r="8" fill={INK} />
  </g>
);
/** Iron and solder wire meet at the seam; `x`, `y` = where. */
const SolderTools: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const near = soft(t, 82, 97) * (1 - soft(t, 114, 128));
  const along = 18 * soft(t, 97, 114) - 9;
  const [ix, iy] = [x + along + 130 * (1 - near), y - 5 - 60 * (1 - near)];
  const heat = soft(t, 90, 101);
  const sparks = range(10).map((i) => { const age = (t - 97 - i * 1.8); return age > 0 && age < 26 ? ellipse(x + along + mix(-2.6, 2.6, pick(i, "spx")) * age, y - 4 - mix(0.8, 3, pick(i, "spy")) * age + 0.1 * age * age, 3.6 * hump(age + 4, 30)) : ""; }).join("");
  const smoke = range(9).map((i) => { const age = t - 97 - i * 2.4; if (age <= 0 || age > 54) return ""; const p = age / 54; return ellipse(x + along * 0.5 + 12 * Math.sin(p * 5 + i * 0.5) * p, y - 12 - 116 * p, mix(4, 13, p) * hump(p * 0.94 + 0.06, 1)); }).join("");
  return (
    <g>
      <path d={smoke} fill="#C9D2E2" opacity="0.7" />
      <path d={`M${n1(ix - 14)} ${n1(iy - 2)}C${n1(x - 50)} ${n1(y - 26)} ${n1(x - 70)} ${n1(y - 120)} ${n1(x + 40)} ${n1(y - 128)}`} stroke={STEEL_D} strokeWidth="5" fill="none" opacity={near.toFixed(3)} />
      {near > 0 && <circle cx={n1(x + along)} cy={n1(y - 3)} r={n1(20 * near)} fill="#FFD766" opacity={(0.45 * near * heat).toFixed(3)} />}
      <g transform={`translate(${n1(ix)} ${n1(iy)}) rotate(-42)`}>
        <path d="M150 0C190 4 200 40 260 34" stroke={INK} strokeWidth="11" fill="none" /><path d="M150 0C190 4 200 40 260 34" stroke="#54617F" strokeWidth="5" fill="none" />
        <path d="M0 0L14 -5H46V5H14Z" fill={blendAlong([COPPER, "#FF8A3D", "#FFE36B"], heat * near)} {...THIN} /><path d={box(44, -9, 38, 18, 3)} fill={STEEL} {...THIN} /><path d={box(80, -14, 12, 28, 3)} fill={STEEL_D} {...THIN} /><path d={box(92, -12, 62, 24, 10)} fill="#1F6FEB" {...E} /><path d="M102 -5H142" stroke="#8FBBFF" strokeWidth="4" />
      </g>
      <path d={sparks} fill="#FFB52E" stroke="#F0652E" strokeWidth="1.500" />
    </g>
  );
};

/** Vice: the jaws open when the wheel has been checked. */
const Vice: React.FC<{ t: number }> = ({ t }) => {
  const gap = 12 * (1 - soft(t, 134, 146)) + 14 * soft(t, 162, 174);
  return (
    <g>
      <path d="M-70 0V-14H-34L-30 -52H34L38 -14H74V0Z" fill="#1C5BC4" {...E} /><path d="M-62 -8h20M46 -8h18" stroke="#6FA3F7" strokeWidth="4" />
      <path d={`M${n1(26 + gap)} -84H${n1(84 + gap)}V-56H30Z`} fill="#1F6FEB" {...E} /><path d={`M${n1(84 + gap)} -70h44`} stroke={INK} strokeWidth="14" /><path d={`M${n1(84 + gap)} -70h44`} stroke={STEEL} strokeWidth="7" />
      <g transform={`translate(${n1(126 + gap)} -70) rotate(${n1(gap * 9)})`}><path d="M0 -36V36" stroke={INK} strokeWidth="10" /><path d="M0 -36V36" stroke={STEEL_L} strokeWidth="4" /><circle cy="-37" r="7" fill={STEEL} {...THIN} /><circle cy="37" r="7" fill={STEEL} {...THIN} /></g>
      <path d="M-64 -56V-84Q-64 -92 -56 -92H-12V-56Z" fill="#1F6FEB" {...E} /><path d="M-54 -82H-22" stroke="#8FBBFF" strokeWidth="6" />
      <path d={`${box(-16, -112, 13, 34, 2)}${box(5 + gap, -112, 13, 34, 2)}M${n1(16 + gap)} -92h22v14h-22Z`} fill={STEEL} {...THIN} />
    </g>
  );
};
/** Caliper with a round dial: it closes on the wheel until the hand stands in the green part. */
const Caliper: React.FC<{ t: number }> = ({ t }) => {
  const shut = soft(t, 138, 160);
  const away = soft(t, 164, 182);
  const half = WHEEL + 3 + 44 * (1 - shut) + 34 * away;
  const y = -190 - 90 * away;
  return (
    <g transform={`translate(0 ${n1(y)})`} opacity={(soft(t, 120, 134) * (1 - soft(t, 172, 190))).toFixed(3)}>
      <path d={`M${n1(-half - 24)} -76H190V-54H${n1(-half - 24)}Z`} fill={STEEL_L} {...E} /><path d={range(26).map((i) => `M${n1(-half + 4 + i * 9)} -57v${i % 5 ? -7 : -13}`).join("")} stroke={INK} strokeWidth="2.400" />
      <path d={`M${n1(-half - 24)} -80H${n1(-half)}V24L${n1(-half - 12)} 34L${n1(-half - 24)} -20Z`} fill={STEEL} {...E} />
      <path d={`M${n1(half)} -84H${n1(half + 66)}V-46H${n1(half + 24)}V-20L${n1(half + 12)} 34L${n1(half)} 24Z`} fill={STEEL} {...E} />
      <g transform={`translate(${n1(half + 42)} -70)`}><circle r="27" fill="#FFFFFF" {...E} /><path d="M-17 -8A19 19 0 0 1 -3 -19" stroke="#2FA866" strokeWidth="6" fill="none" /><path d={range(8).map((i) => { const a = (i * Math.PI) / 4; return `M${n1(Math.cos(a) * 17)} ${n1(Math.sin(a) * 17)}L${n1(Math.cos(a) * 21)} ${n1(Math.sin(a) * 21)}`; }).join("")} stroke={INK} strokeWidth="2.400" /><path d="M0 5V-17" stroke="#DD1F26" strokeWidth="4" transform={`rotate(${n1(-32 + 300 * (1 - shut))})`} /><circle r="4" fill={INK} /></g>
    </g>
  );
};

/** Dynamo with a lamp on it; a belt comes from the shaft of the wheel. Round the foot of the dynamo. */
const Lamp: React.FC<{ glow: number; turn: number }> = ({ glow, turn }) => (
  <g>
    {glow > 0 && [96, 70, 48].map((r) => <circle key={r} cy="-172" r={n1(r * mix(0.7, 1, glow))} fill="#FFE36B" opacity={(0.2 * glow).toFixed(3)} />)}
    <path d="M-52 0V-14H52V0Z" fill={WOOD_D} {...E} /><path d={box(-36, -72, 72, 58, 14)} fill="#2F7055" {...E} /><path d={range(4).map((i) => `M${-22 + i * 15} -64v42`).join("")} stroke="#1F5440" strokeWidth="4" /><path d="M-28 -64H28" stroke="#7CC7A4" strokeWidth="4" />
    <path d="M-12 -72V-104H12V-72Z" fill={BRASS_D} {...E} /><path d="M-12 -94L12 -90M-12 -84L12 -80" stroke={BRASS_L} strokeWidth="4" />
    <path d="M-14 -106C-16 -126 -36 -136 -36 -168A36 36 0 0 1 36 -168C36 -136 16 -126 14 -106Z" fill={blend("#E8EEF7", "#FFF3B0", glow)} {...E} /><path d="M-8 -108V-140L-13 -160L-5 -152L0 -164L5 -152L13 -160L8 -140V-108" stroke={blend("#8896B2", "#FF9A2E", glow)} strokeWidth="4" fill="none" /><path d="M-24 -174C-22 -188 -14 -194 -6 -196" stroke="#FFFFFF" strokeWidth="6" fill="none" />
    <g transform={`translate(0 -43) rotate(${n1((turn * 57.3 * 21) / 14)})`}><circle r="15" fill={STEEL} {...E} /><path d="M-8 0H8M0 -8V8" stroke={INK} strokeWidth="4" /></g>
  </g>
);

/** What every apprentice has on the bench: the record book, folders, a flask, a plant. Seen on 16:9, right of the object. */
const Shelf: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <path d={ellipse(10, 2, 330, 11)} fill={INK} opacity="0.2" />
    {([["#1F6FEB", "#6FA3F7", 0], ["#DD1F26", "#FF8F8A", 66], ["#2FA866", "#8FDDB0", 132]] as const).map(([fill, light, x], i) => <g key={x} transform={i === 2 ? "translate(150 0) rotate(9)" : `translate(${x} 0)`}><path d={box(0, -236, 62, 236, 5)} fill={fill} {...E} /><path d="M10 -226V-12" stroke={light} strokeWidth="5" /><path d={box(18, -214, 32, 118, 3)} fill="#FFFDF4" {...THIN} /><circle cx="34" cy="-44" r="13" fill="#0F172B" {...THIN} /><circle cx="34" cy="-44" r="6" fill={STEEL} /></g>)}
    <text transform="translate(41 -108) rotate(-90)" fontSize="24" fontFamily="Barlow Condensed" fontWeight="700" fill={INK} stroke="none">AUSBILDUNG</text>
    <text transform="translate(107 -103) rotate(-90)" fontSize="21" fontFamily="Barlow Condensed" fontWeight="700" fill={INK} stroke="none">BERICHTSHEFT</text>
    <path d="M-128 0V-120Q-128 -138 -112 -138H-64Q-48 -138 -48 -120V0Z" fill={STEEL} {...E} /><path d="M-114 -124V-10" stroke={STEEL_L} strokeWidth="7" /><path d="M-128 -96H-48V-70H-128Z" fill="#F0564C" {...THIN} /><path d={box(-120, -166, 64, 32, 7)} fill="#33405F" {...E} />
    <g transform="translate(300 0)">
      {[-52, -26, 0, 25, 50].map((a, i) => <path key={a} d="M0 -76C-22 -110 -20 -160 0 -196C20 -160 22 -110 0 -76Z" fill={i % 2 ? "#5CC98B" : "#2FA866"} {...E} transform={`rotate(${n1(a + 1.6 * Math.sin(t * 0.04 + i))} 0 -76)`} />)}
      <path d="M-46 -84H46L36 0H-36Z" fill="#E58C5A" {...E} /><path d="M-52 -96H52V-76H-52Z" fill="#F0A878" {...E} />
    </g>
    <path d="M-262 -4C-262 -40 -216 -44 -206 -22C-196 -44 -150 -40 -150 -4Z" fill="#CFE4FF" {...E} /><path d="M-250 -10C-248 -26 -234 -30 -224 -28M-194 -12C-190 -28 -178 -30 -168 -26" stroke="#FFFFFF" strokeWidth="5" fill="none" /><path d="M-262 -16H-276M-150 -16H-138" stroke={INK} strokeWidth="9" />
  </g>
);

/* ------------------------------------------------------------------ the room */
/** Tools on the wall, pale because they hang far behind. One tile of 760 pixels. */
const WALL = "M-20 0H800M60 0V26M40 26H80L70 150Q60 168 50 150ZM60 164V206M150 0V20M150 20a17 17 0 1 0 .1 0ZM143 52H157V170H143ZM150 168a15 15 0 1 0 .1 0ZM206 0V20M206 20a14 14 0 1 0 .1 0ZM200 46H212V146H200ZM206 144a13 13 0 1 0 .1 0ZM252 0V20M252 20a11 11 0 1 0 .1 0ZM247 40H257V124H247ZM252 122a10 10 0 1 0 .1 0ZM330 0V18M310 18H350V50H310ZM326 50H336V206H326ZM440 0V20M412 20H470Q480 20 480 32V62H458V44H412ZM412 62L560 104V122L412 96ZM640 0V16M624 16H656V34H706V52H656V64H624ZM632 64H648V196H632Z";
const Back: React.FC<{ shift: number; W: number; y: number; k: number }> = ({ shift, W, y, k }) => {
  const wide = 760 * k;
  const first = Math.floor(shift / wide);
  return <g>{range(Math.ceil(W / wide) + 2).map((i) => <path key={first + i} d={WALL} transform={`translate(${n1((first + i) * wide - shift - 20)} ${n1(y)}) scale(${k.toFixed(3)})`} fill="#DDE4F4" stroke="#AEBBDA" strokeWidth="5" />)}</g>;
};
/** What stands on the front edge, near the lens: jars of screws, a pencil mug, a folding rule. Tile of 1500. */
const FRONT: { x: number; what: number }[] = [{ x: 160, what: 0 }, { x: 760, what: 1 }, { x: 1220, what: 2 }];
const Front: React.FC<{ shift: number; W: number; H: number }> = ({ shift, W, H }) => {
  const tile = 1500;
  const first = Math.floor((shift - 300) / tile);
  return (
    <g>{range(Math.ceil(W / tile) + 2).flatMap((i) => FRONT.map(({ x, what }) => {
      const at = (first + i) * tile + x - shift;
      if (at < -260 || at > W + 260) return null;
      return (
        <g key={`${first + i}-${what}`} transform={`translate(${n1(at)} ${H + 30})`} stroke="#33405F" strokeWidth="8">
          {what === 0 && <><path d={box(-78, -112, 156, 130, 18)} fill="#B7CBEE" /><path d={range(11).map((j) => ellipse(-56 + ((j * 37) % 112), -20 - ((j * 23) % 52), 13)).join("")} fill="#8DA3CF" strokeWidth="5" /><path d={box(-84, -134, 168, 28, 8)} fill="#F2B95A" /></>}
          {what === 1 && <><path d="M-34 -96L-58 -170L-40 -178L-14 -96ZM2 -96L8 -186L28 -184L24 -96Z" fill="#F2B95A" /><path d="M-60 20L-68 -100H68L60 20Z" fill="#E58C86" /><path d="M66 -76C112 -80 108 -16 62 -22" fill="none" strokeWidth="16" /></>}
          {what === 2 && <path d="M-190 6L-150 -50L-40 -18L-80 38ZM-60 20L-24 -84L90 -44L52 60Z" fill="#F6DD9A" />}
        </g>
      );
    }))}</g>
  );
};

/* ------------------------------------------------------------------ the scene */
const stageOf = (page: Page) => {
  const { W, H, isShort, object, near, ceiling } = page;
  const base = isShort ? H - 148 : object.y + object.size * 0.968;
  const k = Math.min(1, (base - (isShort ? near : ceiling + 20)) / 384);
  return isShort ? { base, k, work: 0.3 * W, trolley: 0.735 * W, rest: 0.39 * W, face: 200 } : { base, k, work: 0.145 * W, trolley: 0.335 * W, rest: 0.15 * W, face: 24 };
};
/** Middle of every part on the finished engine (its foot = 0), and where it lies at its station. */
const PARTS = [{ x: 0, y: -40, sx: 0, sy: -128 }, { x: 0, y: -17, sx: 0, sy: -18 }, { x: -80, y: -110, sx: 0, sy: -90 }, { x: 112, y: -96, sx: 2, sy: -168 }] as const;
const LAMP_AT = 296; // from the middle of the engine to the dynamo
const DECK = 24; // the trolley is this high

const Bench: React.FC<SceneFx> = (props) => {
  const { t, W, H, isLite, isOn, seen } = useFx(props);
  const page = useMemo(() => pageOf(props.zone, W, H), [props.zone, W, H]);
  if (!isOn) return null;
  const { isShort, near, ceiling } = page;
  const { base, k, work, trolley, rest, face } = stageOf(page);
  const come = Math.max(soft(t, -34, -6), soft(t, 0, 20));
  const cam = cameraAt(t);
  const turn = angleAt(t);
  const run = soft(t, RUN - 6, RUN + 50);
  const grow = soft(t, 150, END);
  const size = mix(0.92, isShort ? 1.4 : 1.12, grow);
  const mx = mix(trolley, rest, grow) / k; // the engine in bench pixels from the left edge of the picture
  const lane = 8; // it rolls in front of the stations
  const stationX = (i: number) => work / k + i * GAP - cam;
  const isSeen = (x: number, half = 260) => x > -half && x < W / k + half;
  // a part on its way: from its station over a low arch to its place on the trolley
  const stack = 34 * soft(t, JOIN[1] + 10, JOIN[1] + FLY + 6); // the plate waits lower until the wood is under it
  const parts = PARTS.map((p, i) => {
    const q = soft(t, JOIN[i], JOIN[i] + FLY);
    const lift = 74 * hump(q, 1) * (i === 1 ? 0.2 : 1);
    const goal = { x: mx + p.x * size, y: lane - DECK + (p.y + (i === 0 ? 34 - stack : 0)) * size };
    return { q, x: mix(stationX(i) + p.sx, goal.x, q), y: mix(p.sy, goal.y, q) - lift, k: mix(i === 1 ? 0.92 : 1, size, q) };
  });
  const place = (i: number) => `translate(${n1(parts[i].x)} ${n1(parts[i].y)}) scale(${parts[i].k.toFixed(4)})`;
  const heat = soft(t, 94, 106) * (1 - soft(t, 116, 156));
  const roll = (cam / 13) * 57.3 * 0.18; // wheels of the trolley, slowed so that they do not flicker
  const lampX = mx + LAMP_AT * size; // stands on the bench where the camera stops
  const lampWorld = lampX + cameraAt(END) - cam;
  const shelfX = (0.755 * W) / k + cameraAt(END) - cam;
  const hub = { x: parts[3].x, y: parts[3].y };
  const belted = soft(t, RUN - 22, RUN - 4);
  const pulley = { x: lampWorld, y: lane - 12 - 43 * size };
  const beltTo = { x: mix(pulley.x - 24, hub.x, belted), y: mix(pulley.y, hub.y, belted) };
  const belt = `M${n1(beltTo.x)} ${n1(beltTo.y - 19 * size)}L${n1(pulley.x)} ${n1(pulley.y - 13 * size)}A${n1(13 * size)} ${n1(13 * size)} 0 0 1 ${n1(pulley.x)} ${n1(pulley.y + 13 * size)}L${n1(beltTo.x)} ${n1(beltTo.y + 19 * size)}A${n1(19 * size)} ${n1(19 * size)} 0 0 1 ${n1(beltTo.x)} ${n1(beltTo.y - 19 * size)}Z`;
  // steam: a puff at each turn of the wheel, thinner and wider while it rises
  const top = isShort ? near + 26 : ceiling + 10;
  const chimney = { x: mx + (-80 - 37) * size, y: lane - DECK + (-110 - 118) * size };
  const free = Math.max(60, chimney.y - (top - base) / k);
  const puffs = [0, 1].map((tone) => range(isLite ? 5 : 11).map((i) => {
    const born = RUN + 8 + i * 9;
    const life = 99;
    if (t < born) return "";
    const age = (t - born) % life;
    const p = age / life;
    return range(3).map((j) => ellipse(chimney.x + (30 * p + 14 * Math.sin(p * 4 + i)) + (j - 1) * 13 * (0.4 + p) - tone * 4, chimney.y - 8 - free * (1 - (1 - p) ** 1.6) + (j === 1 ? -9 : 0) * (0.5 + p) - tone * 4, mix(8, 23, p) * Math.min(1, hump(p, 1) * 1.8) * (tone ? 0.62 : 1))).join("");
  }).join(""));
  const surface = { back: -44, front: 26 };
  const grain = range(Math.ceil(W / k / 240) + 2).map((i) => { const x0 = Math.floor(cam / 240) + i; const x = x0 * 240 - cam; return `M${n1(x)} ${n1(-30 + 34 * pick(x0, "gn"))}h${n1(90 + 90 * pick(x0, "gm"))}M${n1(x + 110)} ${n1(-24 + 40 * pick(x0, "go"))}h${n1(60 + 40 * pick(x0, "gp"))}`; }).join("");
  const plank = range(Math.ceil(W / k / 620) + 2).map((i) => { const x0 = Math.floor(cam / 620) + i; return { x0, x: x0 * 620 - cam }; });
  return (
    <Full opacity={seen}>
      <g opacity={come.toFixed(3)} transform={`translate(0 ${n1((1 - come) * (isShort ? 90 : 30))})`}>
        <Back shift={(cam + 900) * 0.42 * k} W={W} y={base - (isShort ? 372 : 356) * k} k={k} />
        <g transform={`translate(0 ${n1(base)}) scale(${k.toFixed(4)})`}>
          {/* the bench: top, front board, drawers */}
          <path d={box(-60, surface.back, W / k + 120, surface.front - surface.back)} fill="#E8BE84" stroke={INK} strokeWidth="6" /><path d={grain} stroke="#C99658" strokeWidth="3" fill="none" /><path d={plank.map(({ x }) => `M${n1(x + 34)} ${surface.back + 3}L${n1(x)} ${surface.front - 3}`).join("")} stroke="#C99658" strokeWidth="4" />
          {isShort ? (
            <>
              <path d={box(-60, surface.front, W / k + 120, face)} fill="#B9743A" stroke={INK} strokeWidth="6" /><path d={`M-40 ${surface.front + 9}H${n1(W / k + 40)}`} stroke="#E3A566" strokeWidth="6" />
              {plank.map(({ x, x0 }) => <g key={x0}><path d={box(x + 60, surface.front + 34, 500, 120, 8)} fill="#A8652E" stroke={INK} strokeWidth="5" /><path d={`M${n1(x + 74)} ${surface.front + 46}h472`} stroke="#C98A4B" strokeWidth="5" /><path d={`M${n1(x + 262)} ${surface.front + 72}q48 26 96 0`} stroke={INK} strokeWidth="14" fill="none" /><path d={`M${n1(x + 262)} ${surface.front + 72}q48 26 96 0`} stroke={BRASS} strokeWidth="6" fill="none" /></g>)}
            </>
          ) : (
            <><path d={box(-60, surface.front, W / k + 120, face)} fill="#B9743A" stroke={INK} strokeWidth="6" /><path d={`M-40 ${surface.front + 9}H${n1(W / k + 40)}`} stroke="#E3A566" strokeWidth="5" /></>
          )}
          {/* contact shadows */}
          <path d={range(4).filter((i) => isSeen(stationX(i))).map((i) => ellipse(stationX(i) + 6, -4, [118, 200, 150, 88][i], 11)).join("")} fill={INK} opacity="0.2" />
          {isSeen(stationX(0)) && <g transform={`translate(${n1(stationX(0))} -8)`}><Drill t={t} /></g>}
          {isSeen(stationX(2)) && <g transform={`translate(${n1(stationX(2))} -8)`}><SolderBack /></g>}
          {isSeen(stationX(3)) && <g transform={`translate(${n1(stationX(3))} -8)`}><Vice t={t} /></g>}
          {isSeen(lampWorld, 160) && <g transform={`translate(${n1(lampWorld)} ${lane - 12}) scale(${size.toFixed(4)})`}><path d={ellipse(4, 2, 62, 9)} fill={INK} opacity="0.2" /><Lamp glow={run * (0.92 + 0.08 * Math.sin(t * 0.06))} turn={turn} /></g>}
          {!isShort && isSeen(shelfX, 360) && <g transform={`translate(${n1(shelfX)} -6)`}><Shelf t={t} /></g>}
          {/* the trolley */}
          <g transform={`translate(${n1(mx)} ${lane}) scale(${size.toFixed(4)})`}>
            <path d={ellipse(4, 4, 184, 11)} fill={INK} opacity="0.24" /><path d={box(-178, -DECK, 356, 12, 5)} fill="#FFC53D" {...E} /><path d="M-170 -20H170" stroke="#FFE79B" strokeWidth="3" />
            {[-140, 140].map((x) => <g key={x} transform={`translate(${x} -5) rotate(${n1(roll)})`}><circle r="11" fill="#33405F" {...E} /><path d="M-6 0H6M0 -6V6" stroke={STEEL_L} strokeWidth="3" /></g>)}
          </g>
          {/* the parts; each tool works in front of its own */}
          <g transform={place(1)}><Plinth t={t} turn={turn} /></g>
          {isSeen(stationX(1), 340) && <g transform={`translate(${n1(stationX(1))} 0)`}><Planing t={t} /></g>}
          <g transform={place(0)}><Plate t={t} turn={turn} holes={soft(t, 4, 18)} /></g>
          {isSeen(stationX(0)) && <g transform={`translate(${n1(stationX(0))} -126)`}><Chips t={t} /></g>}
          {belted > 0 && <g opacity={soft(belted, 0, 0.3)} fill="none"><path d={belt} stroke={INK} strokeWidth="9" /><path d={belt} stroke="#7B4A2E" strokeWidth="4" strokeDasharray="12 9" strokeDashoffset={n1(-turn * 19)} /></g>}
          <g transform={place(2)}><Boiler t={t} turn={parts[3].q >= 1 ? turn : 0} heat={heat} seam={soft(t, 96, 114)} fire={run} /></g>
          {t < 160 && isSeen(stationX(2)) && <g transform={`translate(${n1(stationX(2))} 0)`}><SolderTools t={t} x={PARTS[2].sx + 44} y={PARTS[2].sy - 40} /></g>}
          <g transform={place(3)}><Wheel t={t} turn={turn} stand={parts[3].q} /></g>
          {isSeen(stationX(3)) && t < 192 && <g transform={`translate(${n1(stationX(3) + 2)} 0)`}><Caliper t={t} /></g>}
          {/* the rod from the piston to the crank */}
          {parts[3].q > 0.6 && (() => {
            const from = { x: mx + (112 + 17 * Math.cos(turn) - Math.sqrt(48 * 48 - (17 * Math.sin(turn)) ** 2)) * size, y: lane - DECK - 89 * size };
            const to = { x: hub.x + 17 * Math.cos(turn) * size, y: hub.y + 17 * Math.sin(turn) * size };
            const d = `M${n1(from.x)} ${n1(from.y)}L${n1(to.x)} ${n1(to.y)}`;
            return <g opacity={soft(parts[3].q, 0.7, 1)}><path d={d} stroke={INK} strokeWidth={13 * size} /><path d={d} stroke={BRASS} strokeWidth={7 * size} /><path d={ellipse(from.x, from.y, 8 * size) + ellipse(to.x, to.y, 8 * size)} fill={STEEL_L} {...THIN} /></g>;
          })()}
          <path d={range(4).map((i) => box(mx + (-126 + i * 84 - 9) * size, lane - DECK - 56 * size, 18 * size, 10 * size, 2)).join("")} fill={BRASS} {...THIN} opacity={soft(t, 182, 200)} />
          <path d={puffs[0]} fill="#B9C6DE" opacity="0.85" /><path d={puffs[1]} fill="#F4F7FC" />
        </g>
        {isShort && !isLite && <Front shift={(cam + 500) * 1.5} W={W} H={H} />}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ the exploded drawing round the object */
const FLAT = 0.24; // a ring seen from above: height of its ellipse to its width
const RINGS = [{ r: 122, high: 13, y: 183, up: 74 }, { r: 112, high: 8, y: 170, up: 112 }, { r: 113, high: 9, y: 161, up: 150 }] as const;
const BALLS = 18;
/** Part of a ring from angle `a` to `b` (0 = right, a quarter turn = nearest to us), at most half a turn; `isOn` = it goes on from the point before. */
const arcOf = (r: number, y: number, a: number, b: number, isOn = false) => `${isOn ? "L" : "M"}${n1(100 + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r * FLAT)}A${n1(r)} ${n1(r * FLAT)} 0 0 ${b > a ? 1 : 0} ${n1(100 + Math.cos(b) * r)} ${n1(y + Math.sin(b) * r * FLAT)}`;
/** One half of a flat ring: `inner` is seen at the back, `outer` in front. */
const Half: React.FC<{ r: number; y: number; high: number; wide: number; isFront: boolean; fill: string; dark: string; light: string; w: number }> = ({ r, y, high, wide, isFront, fill, dark, light, w }) => {
  const [a, b] = isFront ? [0, Math.PI] : [Math.PI, Math.PI * 2];
  const wallR = isFront ? r : r - wide;
  const top = y - high;
  return <g><path d={`${arcOf(wallR, top, a, b)}${arcOf(wallR, y, b, a, true)}Z`} fill={dark} stroke={INK} strokeWidth={w} /><path d={`${arcOf(r, top, a, b)}${arcOf(r - wide, top, b, a, true)}Z`} fill={fill} stroke="none" /><path d={arcOf(r, top, a, b) + arcOf(r - wide, top, a, b)} fill="none" stroke={INK} strokeWidth={w} /><path d={arcOf(r - wide * 0.5, top, a + 0.47, a + (isFront ? 1.49 : 2.59))} fill="none" stroke={light} strokeWidth={w * 0.8} /></g>;
};

const Exploded: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const room = Math.min(20, props.room ?? 20);
  const come = Math.max(soft(t, -34, -14), soft(t, 0, 22));
  const close = [soft(t, 24, 56), soft(t, 58, 92), soft(t, 96, 132)];
  const bolt = soft(t, 150, 186);
  const click = t - 184;
  const spin = softStart(t - RUN, 60) * 0.012;
  const w = 3;
  const lift = RINGS.map(({ up }, i) => Math.min(up, RINGS[i].y + room - 40) * (1 - close[i]));
  const tone = (i: number, line: string, full: string) => blend(line, full, soft(close[i], 0.35, 1)); // from paper to metal
  const teeth = (isFront: boolean) => range(30).map((i) => { const a = (i / 30) * Math.PI * 2 + spin; const s = Math.sin(a); if (s > 0 !== isFront) return ""; const r = RINGS[0].r; const y = RINGS[0].y - lift[0]; const at = (b: number, q: number, h: number): P => [100 + Math.cos(a + b) * q, y - h + Math.sin(a + b) * q * FLAT]; const h = RINGS[0].high; return poly([at(-0.05, r, 0), at(-0.035, r + 8, 0), at(0.035, r + 8, 0), at(0.05, r, 0), at(0.05, r, h), at(0.035, r + 8, h), at(-0.035, r + 8, h), at(-0.05, r, h)]); }).join("");
  const balls = (isFront: boolean) => range(BALLS).map((i) => (i / BALLS) * Math.PI * 2 + spin * 0.5).filter((a) => Math.sin(a) > 0 === isFront).map((a) => ({ x: 100 + Math.cos(a) * 107, y: RINGS[1].y - lift[1] - 6 + Math.sin(a) * 107 * FLAT, r: 5.4 * (1 + 0.12 * Math.sin(a)) }));
  const screws = (isFront: boolean) => range(6).map((i) => ((i + 0.5) / 6) * Math.PI * 2 + spin).filter((a) => Math.sin(a) > 0 === isFront).map((a) => { const x = 100 + Math.cos(a) * 107; const y = RINGS[2].y - RINGS[2].high + Math.sin(a) * 107 * FLAT; return { x, y: y - lift[2] - Math.min(34, RINGS[2].y - RINGS[2].high - lift[2] + room - 26) * (1 - bolt) }; });
  const guide = (isFront: boolean) => (bolt < 1 ? screws(isFront).map(({ x, y }) => `M${n1(x)} ${n1(y)}V${n1(RINGS[0].y + (isFront ? 1 : -1) * 18)}`).join("") : "");
  const part = (isFront: boolean) => (
    <g>
      <path d={guide(isFront)} stroke="#5B7FC4" strokeWidth="1.300" strokeDasharray="7 3 1.500 3" opacity={(1 - bolt).toFixed(3)} fill="none" />
      <path d={teeth(isFront)} fill={tone(0, "#E3ECFC", "#154FAF")} stroke={INK} strokeWidth={w * 0.8} /><Half r={RINGS[0].r} y={RINGS[0].y - lift[0]} high={RINGS[0].high} wide={18} isFront={isFront} fill={tone(0, "#F6F9FF", "#1F6FEB")} dark={tone(0, "#E3ECFC", "#154FAF")} light="#8FBBFF" w={w} />
      <Half r={RINGS[1].r} y={RINGS[1].y - lift[1]} high={RINGS[1].high} wide={12} isFront={isFront} fill={tone(1, "#FFFDF5", BRASS)} dark={tone(1, "#FBF1D6", BRASS_D)} light={BRASS_L} w={w} />
      <path d={balls(isFront).map((b) => ellipse(b.x, b.y, b.r)).join("")} fill={tone(1, "#FFFFFF", STEEL)} stroke={INK} strokeWidth={w * 0.8} /><path d={balls(isFront).map((b) => ellipse(b.x - 1.6, b.y - 1.8, 1.5)).join("")} fill="#FFFFFF" />
      <Half r={RINGS[2].r} y={RINGS[2].y - lift[2]} high={RINGS[2].high} wide={14} isFront={isFront} fill={tone(2, "#FBFCFF", "#DCE4F0")} dark={tone(2, "#EEF2FA", STEEL_D)} light="#FFFFFF" w={w} />
      {bolt < 0.98 && <path d={screws(isFront).map(({ x, y }) => `M${n1(x - 2)} ${n1(y)}v${n1(9 * (1 - soft(bolt, 0.8, 1)))}h4V${n1(y)}Z`).join("")} fill={STEEL} stroke={INK} strokeWidth="1.600" />}
      <path d={screws(isFront).map(({ x, y }) => `M${n1(x - 5.5)} ${n1(y - 5)}h11v5a5.500 2 0 0 1 -11 0Z`).join("")} fill={BRASS} stroke={INK} strokeWidth="2.200" /><path d={screws(isFront).map(({ x, y }) => ellipse(x, y - 5, 5.5, 2)).join("")} fill={BRASS_L} stroke={INK} strokeWidth="2.200" />
    </g>
  );
  // numbers of the parts list, as on every exploded drawing; they go when their part is in place
  const labels = RINGS.map(({ r, y, high }, i) => { const side = i % 2 ? -1 : 1; const at = y - lift[i] - high / 2; return { i, side, x: 100 + side * (r + (i ? 3 : 11)), y: at, o: come * (1 - soft(close[i], 0.55, 1)) }; });
  return (
    <>
      <OnObject size={props.size} opacity={seen * come} isBehind><path d={ellipse(100, 186, 126, 126 * FLAT * 0.9)} fill={INK} opacity={(0.14 * close[0]).toFixed(3)} />{part(false)}</OnObject>
      <OnObject size={props.size} opacity={seen * come}>
        {part(true)}
        {labels.map(({ i, side, x, y, o }) => o > 0 && <g key={i} opacity={o.toFixed(3)}><path d={`M${n1(x)} ${n1(y)}l${side * 12} -9h${side * 5}`} stroke={INK} strokeWidth="1.600" fill="none" /><circle cx={n1(x + side * 24)} cy={n1(y - 9)} r="7.500" fill="#FFFFFF" stroke={INK} strokeWidth="2" /><text x={n1(x + side * 24)} y={n1(y - 5.2)} fontSize="11" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fill={INK} stroke="none">{i + 1}</text></g>)}
        {/* the soft click: one wave of light runs outwards over the ring */}
        {click > 0 && click < 50 && [0, 7].map((late) => { const p = clamp01((click - late) / 42); return <path key={late} d={arcOf(124 + 26 * soft(p, 0, 1), 180, 0, Math.PI)} fill="none" stroke="#FFC53D" strokeWidth={n1(5 * hump(p, 1))} />; })}
      </OnObject>
    </>
  );
};
export const workshopBuild = { scene: Bench, object: [Exploded, 6] as const };
