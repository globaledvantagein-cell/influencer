import React, { useId, useMemo } from "react";
import { BLUE, BLUE_D, BLUE_L, GREEN, GREEN_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "../objectStyle";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { dropsAt, filmOf, shiverAt, TEAR } from "./pack33Film";
import { box, clamp01, curve, n1, n2, n4, open, oval, type P2, pageOf, poly, TAU } from "./pack33Page";
import { bump, nudge, settleIn, soft, soften } from "./softMotion";

/**
 * mythBreaks: a castle in the air (German: Luftschloss, something too good to be true) swims in a soap bubble with the wobbling
 * word MYTH; the bubble thins out and tears, and a solid house stands there behind the solid word FACT. Film: pack33Film.ts.
 */
const [OBJECT_BURST, BURST, SECOND] = [48, 64, 92]; // ticks: round the object, below, the second one on 16:9
type Warp = (x: number, y: number) => P2;

/* ------------------------------------------------ the bubble */
const DROP_TONES = ["#BDE4FA", "#F6C3E4", "#FFE59A", "#C5F0D3"];
/** Unit: the ball has the radius 100. */
const Bubble: React.FC<{ id: string; t: number; burst: number; seed: number; line: number; solid?: number }> = ({ id, t, burst, seed, line, solid = 0.6 }) => {
  const age = t - burst;
  if (age > TEAR) return null;
  const { bands, edge, rim, behind } = filmOf(t, soften((t + 10) / (burst + 10)), age, seed, shiverAt(t, burst));
  const left = 1 - soft(age, TEAR * 0.7, TEAR);
  return (
    <g strokeLinejoin="round" opacity={left < 1 ? n2(left) : undefined}>
      <defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="101"><stop offset="0.62" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="0.86" stopColor="#FFFFFF" stopOpacity="0.32" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0.85" /></radialGradient></defs>
      {behind && <path d={behind} fill="none" stroke="#8FA6D8" strokeWidth={n1(line * 0.8)} />}
      <g opacity={solid}>{bands.map(({ d, colour }, i) => <path key={i} d={d} fill={colour} stroke={colour} strokeWidth="0.5" />)}</g>
      {age < 3 && <circle r="99" fill={`url(#${id})`} opacity={n2(1 - soft(age, -26, 3))} />}
      <path d={edge} fill="none" stroke="#FFFFFF" strokeWidth={n1(line * 2.6)} opacity="0.7" /><path d={edge} fill="none" stroke={INK} strokeWidth={n1(line)} />
      {rim && <><path d={rim} fill="none" stroke={INK} strokeWidth={n1(line * 2.3)} /><path d={rim} fill="none" stroke="#E9F4FF" strokeWidth={n1(line * 1.1)} /></>}
      {/* the window it mirrors, above on its front and below on its back */}
      <g opacity={n2(1 - soft(age, 0, 7))}>
        <path d="M-70 -28Q-62 -62 -30 -76Q-24 -72 -28 -66Q-52 -54 -60 -26Q-66 -20 -70 -28Z" fill="#FFFFFF" opacity="0.92" /><path d="M-72 -8Q-74 -16 -68 -16Q-62 -14 -64 -4Q-68 2 -72 -8Z" fill="#FFFFFF" opacity="0.92" /><path d="M66 40Q54 66 28 78Q22 76 28 71Q48 60 60 36Q66 32 66 40Z" fill="#FFFFFF" opacity="0.6" />
      </g>
    </g>
  );
};
/** Drops of the torn film, in the unit of the bubble. */
const Drops: React.FC<{ age: number; count: number; ground: number; ceiling: number; seed: string; line: number }> = ({ age, count, ground, ceiling, seed, line }) => {
  const drops = dropsAt(age, count, ground, ceiling, seed);
  if (!drops.length) return null;
  const all = (k: number, dx = 0, dy = 0, tone = -1, least = 0) => drops.filter((q) => (tone < 0 || q.tone === tone) && q.r > least).map((q) => { const r = q.r * 100 * q.see; return oval(q.x * 100 + dx * r, q.y * 100 + dy * r, r * k); }).join("");
  return <><path d={all(1)} fill="#6E93D6" /><path d={all(1, 0, 0, -1, 0.0125)} stroke={INK} strokeWidth={n1(line * 1.3)} fill={INK} />{DROP_TONES.map((c, i) => <path key={c} d={all(1, 0, 0, i, 0.0125)} fill={c} />)}<path d={all(0.34, -0.3, -0.34, -1, 0.013)} fill="#FFFFFF" /></>;
};

/* ------------------------------------------------ inside: the castle in the air */
const line = (a: P2, b: P2, parts = 6): P2[] => range(parts + 1).map((i) => [mix(a[0], b[0], i / parts), mix(a[1], b[1], i / parts)]);
const block = (x: number, y: number, w: number, h: number): P2[] => [...line([x, y], [x + w, y], 3), ...line([x + w, y], [x + w, y + h]), ...line([x + w, y + h], [x, y + h], 3), ...line([x, y + h], [x, y])];
type Tower = { x: number; foot: number; w: number; h: number; roof: number; tone: 0 | 1; flag: string };
const TOWERS: Tower[] = [
  { x: -52, foot: -4, w: 26, h: 46, roof: 34, tone: 0, flag: RED }, { x: 52, foot: -4, w: 26, h: 52, roof: 34, tone: 0, flag: BLUE },
  { x: -24, foot: -2, w: 24, h: 66, roof: 32, tone: 1, flag: YELLOW }, { x: 25, foot: -2, w: 24, h: 60, roof: 32, tone: 1, flag: RED }, { x: 0, foot: 0, w: 34, h: 84, roof: 40, tone: 0, flag: BLUE },
];
const CLOUD = ([[-64, 6, 20], [-38, 14, 24], [-8, 18, 27], [24, 17, 25], [52, 11, 23], [72, 3, 15]] as const).map(([x, y, r]) => range(18).map((i): P2 => [x + r * Math.cos((i / 18) * TAU), y + r * 0.72 * Math.sin((i / 18) * TAU)]));
const Castle: React.FC<{ warp: Warp; t: number }> = ({ warp, t }) => {
  const by = (spots: readonly P2[]) => poly(spots.map(([x, y]) => warp(x, y)));
  const clouds = CLOUD.map((c) => curve(c.map(([x, y]) => warp(x, y)), true)).join("");
  return (
    <g strokeLinejoin="round">
      {TOWERS.map(({ x, foot, w, h, roof, tone, flag }, i) => {
        const [body, dark] = tone ? ["#F3D2F0", "#D79FDB"] : ["#FFE3F1", "#F0A9D0"];
        const top = foot - h;
        const tip = top - roof;
        const blow = (u: number): P2 => [x + 1 + u * 16, tip - 9 + 2.2 * Math.sin(u * 5 - t / 7 + i)];
        return (
          <g key={i}>
            <path d={open([warp(x, tip), warp(x, tip - 13)])} stroke={INK} strokeWidth="2.2" /><path d={poly([...range(5).map((j) => { const [a, b] = blow(j / 4); return warp(a, b - 3.6); }), ...range(5).map((j) => { const [a, b] = blow(1 - j / 4); return warp(a, b + 3.6); })])} fill={flag} stroke={INK} strokeWidth="1.5" />
            <path d={by(block(x - w / 2, top, w, h))} fill={body} stroke={INK} strokeWidth="2.6" /><path d={by(block(x + w * 0.16, top + 1, w * 0.31, h - 1))} fill={dark} />
            <path d={by([...line([x - w * 0.68, top + 2], [x, tip]), ...line([x, tip], [x + w * 0.68, top + 2]), ...line([x + w * 0.68, top + 2], [x - w * 0.68, top + 2])])} fill={tone ? "#8F7BE0" : "#F78FB8"} stroke={INK} strokeWidth="2.6" /><path d={by([...line([x + w * 0.62, top + 1], [x, tip + 1]), ...line([x, tip + 1], [x + w * 0.2, top + 1])])} fill={tone ? "#6E59C4" : "#DB6596"} />
            <path d={by([...line([x - 4, top + 24], [x - 4, top + 14], 2), [x - 2, top + 10.5], [x, top + 9.5], [x + 2, top + 10.5], ...line([x + 4, top + 14], [x + 4, top + 24], 2)])} fill={YELLOW_L} stroke={INK} strokeWidth="1.6" />
          </g>
        );
      })}
      <path d={clouds} fill={INK} stroke={INK} strokeWidth="5" /><path d={clouds} fill="#FFFFFF" /><path d={open(range(13).map((i) => warp(-60 + i * 10, 28 - ((i - 6) / 6) ** 2 * 12)))} fill="none" stroke="#C8D6F4" strokeWidth="5" />
    </g>
  );
};
/** Letters as strokes, so that every point of them can swim. 26 wide, 38 high. */
const LETTERS: Record<string, P2[][]> = {
  M: [[[0, 38], [0, 0], [13, 22], [26, 0], [26, 38]]], Y: [[[0, 0], [13, 19], [26, 0]], [[13, 19], [13, 38]]], T: [[[0, 0], [26, 0]], [[13, 0], [13, 38]]], H: [[[0, 0], [0, 38]], [[26, 0], [26, 38]], [[0, 19], [26, 19]]],
  F: [[[25, 0], [0, 0], [0, 38]], [[0, 18], [20, 18]]], A: [[[0, 38], [13, 0], [26, 38]], [[4.4, 25], [21.6, 25]]], C: [[[26, 8], [20, 1.5], [13, 0], [5, 3], [0, 11], [0, 27], [5, 35], [13, 38], [20, 36.5], [26, 30]]],
};
const wordOf = (word: string, step = 39): P2[][] => [...word].flatMap((c, i) => LETTERS[c].map((s) => s.flatMap((p, j): P2[] => (j ? line(s[j - 1], p, 5).slice(1) : [p])).map(([x, y]): P2 => [x + i * step - ((word.length - 1) * step + 26) / 2, y])));
const [MYTH, FACT] = [wordOf("MYTH"), wordOf("FACT", 40)];
const Wobbly: React.FC<{ warp: Warp; y: number }> = ({ warp, y }) => {
  const d = MYTH.map((s) => open(s.map(([a, b]) => warp(a * 1.04, y + b)))).join("");
  return <g fill="none"><path d={d} stroke={INK} strokeWidth="16" /><path d={d} stroke="#F05FA0" strokeWidth="10.500" /><path d={d} stroke="#FFC0DC" strokeWidth="3.2" transform="translate(-1.6 -1.8)" /></g>;
};
const QUESTION: P2[] = [...range(12).map((i): P2 => { const a = Math.PI * 1.06 + (i / 11) * Math.PI * 1.32; return [27 * Math.cos(a), -22 + 27 * Math.sin(a)]; }), [8, 8], [1, 20], [0, 32]];
const Question: React.FC<{ warp: Warp }> = ({ warp }) => {
  const d = curve(QUESTION.map(([x, y]) => warp(x * 1.15, y * 1.15 - 8)));
  const [x, y] = warp(0, 52);
  return <g fill="none"><path d={`${d}M${n2(x)} ${n2(y)}v0.1`} stroke={INK} strokeWidth="25" /><path d={`${d}M${n2(x)} ${n2(y)}v0.1`} stroke="#8F7BE0" strokeWidth="17" /><path d={d} stroke="#D6CCFF" strokeWidth="5" transform="translate(-3 -3)" /></g>;
};

/* ------------------------------------------------ what stands there afterwards */
const facts = FACT.map((s) => open(s)).join("");
/** Thick letters of enamelled steel; `glint` 0 to 1 = a light that runs over them. */
const Solid: React.FC<{ glint: number }> = ({ glint }) => (
  <g fill="none" strokeLinecap="butt" strokeLinejoin="miter" strokeMiterlimit="1.6">
    <path d={range(6).map((i) => FACT.map((s) => open(s.map(([x, y]) => [x + 1.6 * i, y - 1.05 * i]))).join("")).join("")} stroke={INK} strokeWidth="17.500" /><path d={range(6).map((i) => FACT.map((s) => open(s.map(([x, y]) => [x + 1.5 * i, y - i]))).join("")).join("")} stroke={BLUE_D} strokeWidth="11.500" />
    <path d={facts} stroke={INK} strokeWidth="15" /><path d={facts} stroke={BLUE} strokeWidth="11.500" />
    {glint > 0 && glint < 1 && <path d={facts} stroke="#D7E6FF" strokeWidth="3.4" strokeDasharray="20 400" strokeDashoffset={n1(mix(18, -80, glint))} transform="translate(-2.4 -2.4)" opacity={n2(0.9 * bump(glint, 0, 1))} />}
  </g>
);
const Tick: React.FC<{ k: number; t: number; ink?: number }> = ({ k, t, ink = 1 }) => (
  <g transform={`scale(${n4(k)}) rotate(${n2(3 * Math.sin(t / 33))})`}>
    <circle cx={3 * ink} cy={-2 * ink} r="24" fill={GREEN_D} stroke={INK} strokeWidth={4 * ink} /><circle r="24" fill={GREEN} stroke={INK} strokeWidth={3 * ink} /><path d="M-17 -9A19 19 0 0 1 2 -19" fill="none" stroke="#8FE0AE" strokeWidth="3.6" /><path d="M-11 0L-3 8L12 -9" fill="none" stroke={INK} strokeWidth="11" /><path d="M-11 0L-3 8L12 -9" fill="none" stroke="#FFFFFF" strokeWidth="6.4" />
  </g>
);
/** An honest house: plinth of stone, three rows of windows, tiled roof, a light over the door. Foot at y = 0. */
const House = React.memo(({ light }: { light: number }) => (
  <g strokeLinejoin="round">
    <path d="M50 -112L64 -122V-8L50 0Z" fill="#D3C5AE" stroke={INK} strokeWidth="2.8" /><path d="M-50 -112H50V0H-50Z" fill="#FBF3E3" stroke={INK} strokeWidth="2.8" /><path d="M-50 -12H50V0H-50Z" fill="#B9C4D6" stroke={INK} strokeWidth="2" />
    <path d="M-59 -110L-36 -160H40L63 -110Z" fill={RED} stroke={INK} strokeWidth="2.800" /><path d="M63 -110L40 -160L54 -166L77 -119Z" fill={RED_D} stroke={INK} strokeWidth="2.800" />
    <path d={range(4).map((r) => range(9 - r).map((i) => `M${n1(-52 + r * 5 + i * 12.4)} ${-115 - r * 11}q5 5 10 0`).join("")).join("")} fill="none" stroke={RED_D} strokeWidth="2" />
    <path d="M18 -152V-178H32V-152Z" fill="#C9705A" stroke={INK} strokeWidth="2.600" /><path d="M15 -178H35V-184H15Z" fill="#E9EDF5" stroke={INK} strokeWidth="2.400" />
    {[-104, -70].map((y) => [-36, -8, 20].map((x) => <g key={`${x}${y}`}><rect x={x} y={y} width="17" height="24" fill="#FFFFFF" stroke={INK} strokeWidth="2" /><rect x={x + 2.500} y={y + 2.500} width="12" height="19" fill="#9CC4F5" /><rect x={x + 2.500} y={y + 2.500} width="12" height="19" fill="#FFD766" opacity={n2(light)} /><path d={`M${x + 8.500} ${y + 1}V${y + 23}M${x + 1} ${y + 9}H${x + 16}`} stroke="#FFFFFF" strokeWidth="1.800" /><path d={`M${x - 2} ${y + 25}h21`} stroke={INK} strokeWidth="2.600" /></g>))}
  </g>
));
House.displayName = "House";

/* ------------------------------------------------ the stage: bubble first, facts later */
type StageProps = { id: string; x: number; y: number; k: number; t: number; burst: number; kind: "word" | "question"; seed: number; ceiling: number };
const RISE = 104; // height of the middle of the ball above the plinth
/** Unit: the ball has the radius 100; 0 0 = middle of the plinth's top. */
const Stage: React.FC<StageProps> = ({ id, x, y, k, t, burst, kind, seed, ceiling }) => {
  const age = t - burst;
  const edge = 4.6 / k; // ink of the bubble, the same on every page
  const come = settleIn(t + 12, 34);
  // inside, everything swims; when the film is gone it runs down and away
  const lively = (1 + 0.7 * nudge(t - burst + 30, 24)) * (1 + 2.4 * soft(age, 2, 30));
  const sink = 26 * soften((age - 4) / 34) ;
  const warp: Warp = (a, b) => {
    const [u, v] = [a * 0.98, b];
    return [u + lively * (2.8 * Math.sin(v / 15 + t / 9 + seed) + 1.6 * Math.sin(v / 7 - t / 13)), v + lively * (2.6 * Math.sin(u / 17 - t / 11 + seed) + 1.1 * Math.sin(u / 8 + t / 7)) + sink * (0.6 + 0.4 * Math.sin(u / 11))];
  };
  const inside = 1 - soft(age, 4, 25);
  const born = settleIn(age - 12, 34);
  const stands = soft(age, 12, 28);
  const glow = soft(age, 10, 50);
  const bob = 1.6 * Math.sin(t / 21 + seed) * (1 - soft(t, burst - 20, burst));
  return (
    <g transform={`translate(${n2(x)} ${n2(y)}) scale(${n4(k)})`}>
      <defs><radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx="0" cy="-90" r="150"><stop offset="0" stopColor="#FFDB75" stopOpacity="0.95" /><stop offset="0.5" stopColor="#FFE9A8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient></defs>
      {glow > 0 && <path d={range(12).map((i) => { const a = (i / 12) * TAU + t * 0.0036; const w = 0.1 + 0.05 * (i % 3); return poly([[0, -90], [150 * Math.cos(a - w), -90 + 150 * Math.sin(a - w)], [150 * Math.cos(a + w), -90 + 150 * Math.sin(a + w)]]); }).join("")} fill={`url(#${id}r)`} opacity={n2(glow * 0.85)} />}
      {/* plinth: two round steps of stone */}
      <ellipse cx="6" cy="29" rx="152" ry="17" fill={INK} opacity="0.13" />
      {[[134, 26, 15], [112, 13, 13]].map(([r, top, high]) => <g key={r}><path d={`M${-r} ${top - high}V${top}A${r} ${r * 0.12} 0 0 0 ${r} ${top}V${top - high}Z`} fill="#A9B6D2" stroke={INK} strokeWidth="3" /><path d={`M${r * 0.2} ${n1(top - high + r * 0.117)}V${n1(top + r * 0.117)}A${r} ${r * 0.12} 0 0 0 ${r} ${top}V${top - high}Z`} fill="#8492B4" /><ellipse cy={top - high} rx={r} ry={n1(r * 0.12)} fill="#E8EDF9" stroke={INK} strokeWidth="3" /></g>)}
      {stands > 0 && kind === "word" && (
        <g opacity={n2(stands)}>
          <g transform={`translate(-3 -2) scale(${n4(mix(0.98, 1.08, born))})`}><House light={0.65 * soft(age, 40, 90)} /></g>
          <g transform={`translate(0 ${n2(mix(-54, -60, born))}) scale(${n4(mix(1.28, 1.4, born))})`}><Solid glint={((age - 50) / 40) % 4} /></g>
          <g transform="translate(84 -124)"><Tick k={1.05 * settleIn(age - 26, 40)} t={t} /></g>
        </g>
      )}
      {stands > 0 && kind === "question" && <g transform="translate(0 -84)" opacity={n2(stands)}><Tick k={mix(2.5, 3, born)} t={t} ink={0.5} /></g>}
      <g transform={`translate(0 ${n2(-RISE + bob)}) scale(${n4(mix(0.55, 1, come))})`} opacity={n2(soft(t, -12, 6))}>
        {inside > 0 && <g opacity={inside < 1 ? n2(inside) : undefined}>{kind === "word" ? <g transform="translate(0 4) scale(0.77)"><g transform="translate(0 6)"><Castle warp={warp} t={t} /></g><Wobbly warp={warp} y={38} /></g> : <Question warp={warp} />}</g>}
        <Bubble id={`${id}b`} t={t} burst={burst} seed={seed} line={edge} solid={0.42} />
        <Drops age={age} count={170} ground={1.12} ceiling={((ceiling - y) / k + RISE) / 100} seed={`drop${seed}`} line={edge} />
      </g>
      {/* rings on the wet stone where drops land */}
      {range(9).map((i) => { const p = clamp01((age - 30 - i * 5.5) / 34); const [px, py] = [(pick(i, `rx${seed}`) - 0.5) * 210, 2 + pick(i, `ry${seed}`) * 9]; return p > 0 && p < 1 ? <ellipse key={i} cx={n1(px)} cy={n1(py)} rx={n1(3 + 15 * soften(p))} ry={n1(0.6 + 2.2 * soften(p))} fill="none" stroke="#6FA3F7" strokeWidth="1.8" opacity={n2(bump(p, 0, 1))} /> : null; })}
    </g>
  );
};

/** Small bubbles that rise for ever and go softly: a ring, two colours, a light. */
type Rising = { x: number; from: number; to: number; r: number; late: number; life: number };
const Small: React.FC<{ list: readonly Rising[]; t: number }> = ({ list, t }) => (
  <>{list.map(({ x, from, to, r, late, life }, i) => {
    const age = t - late;
    if (age <= 0) return null;
    const p = (age % life) / life;
    const see = soft(p, 0, 0.12) * (1 - soft(p, 0.86, 1));
    const [cx, cy, q] = [x + 16 * Math.sin(age / 27 + i * 2), mix(from, to, p), r * (0.7 + 0.3 * soft(p, 0, 0.3)) * (1 + 0.12 * soft(p, 0.86, 1))];
    return see > 0 ? <g key={i} transform={`translate(${n2(cx)} ${n2(cy)}) scale(${n4(q / 20)})`} opacity={n2(see)}><circle r="20" fill="#FFFFFF" fillOpacity="0.35" stroke={INK} strokeWidth={n1(60 / q)} /><path d="M-15 6A16 16 0 0 0 8 14" fill="none" stroke="#F49BCB" strokeWidth="4" /><path d="M15 -5A16 16 0 0 1 11 11" fill="none" stroke="#7CC5F2" strokeWidth="4" /><path d="M-13 -5Q-11 -12 -4 -14" fill="none" stroke="#FFFFFF" strokeWidth="4.600" /></g> : null;
  })}</>
);
/** A jar of soap with its ring, from which the small bubbles come. Foot at 0 0. */
const Jar: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n4(k)})`}>
    <ellipse cx="5" cy="1" rx="36" ry="7" fill={INK} opacity="0.16" />
    <path d="M10 -58L26 -108" stroke={INK} strokeWidth="9" /><path d="M10 -58L26 -108" stroke={YELLOW} strokeWidth="4" /><ellipse cx="31" cy="-125" rx="14" ry="18" transform="rotate(17 31 -125)" fill="#BDE4FA" fillOpacity="0.5" stroke={INK} strokeWidth="9" /><ellipse cx="31" cy="-125" rx="14" ry="18" transform="rotate(17 31 -125)" fill="none" stroke={YELLOW} strokeWidth="4" />
    <path d="M-28 -52Q-28 -58 -22 -58H22Q28 -58 28 -52V-6Q28 0 22 0H-22Q-28 0 -28 -6Z" fill={BLUE} stroke={INK} strokeWidth="4.400" /><path d="M14 -56H22Q26 -56 26 -52V-6Q26 -2 22 -2H14Z" fill={BLUE_D} /><path d="M-20 -48V-10" stroke={BLUE_L} strokeWidth="4" /><circle cx="-1" cy="-28" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="2.600" /><circle cx="2" cy="-30" r="4" fill="none" stroke={BLUE} strokeWidth="2.400" /><path d="M-32 -64H32V-54H-32Z" fill={YELLOW} stroke={INK} strokeWidth="4" /><path d="M20 -62H30V-56H20Z" fill={YELLOW_D} />
  </g>
);

/* ------------------------------------------------ the page */
/** A ledge of rock that grows out of the side of a wide page, 0 0 = the page's edge at the height of its top; it runs to the right. */
export const Ledge: React.FC<{ wide: number; near: number; id: string }> = ({ wide, near, id }) => {
  const under: P2[] = [[wide, 6], [wide - 34, 17], [near + 60, 19], [near, 34], [near * 0.86, 74], [near * 0.66, 102], [near * 0.52, 168], [near * 0.24, 196], [-20, 262]];
  return (
    <>
      <path d={`M-20 -4L${n1(wide * 0.5)} -8L${n1(wide - 12)} -4${under.map(([x, y]) => `L${n1(x)} ${n1(y)}`).join("")}Z`} fill={`url(#${id})`} stroke={INK} strokeWidth="5" />
      <path d={`M-20 -2L${n1(wide * 0.5)} -6L${n1(wide - 14)} -2L${n1(wide - 30)} 7L${n1(wide * 0.6)} 9L${n1(wide * 0.3)} 7L-20 12Z`} fill="#E8EDF9" />
      <path d={`M${n1(near * 0.3)} 26L${n1(near * 0.42)} 78L${n1(near * 0.3)} 120M${n1(near * 0.7)} 22L${n1(near * 0.62)} 62M20 60L52 104L34 160`} stroke="#66749A" strokeWidth="3.600" fill="none" />
    </>
  );
};
export const MythScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = `m${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  if (!isOn) return null;
  const { isShort, low, words } = page;
  const come = soft(t, -8, 12);
  if (isShort) {
    const foot = H - 118;
    const k = Math.min(2.55, (foot - low - 4) / 206);
    const back = foot - 26;
    const list: Rising[] = [{ x: 176, from: foot - 130, to: low + 40, r: 26, late: 6, life: 170 }, { x: 150, from: foot - 130, to: low + 90, r: 17, late: 62, life: 150 }, { x: 912, from: foot - 40, to: low + 60, r: 34, late: -40, life: 190 }, { x: 985, from: foot - 30, to: low + 120, r: 20, late: 40, life: 160 }, { x: 200, from: foot - 130, to: low + 60, r: 14, late: 110, life: 140 }];
    return (
      <Full opacity={seen * come}>
        <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9E4FB" stopOpacity="0" /><stop offset="0.28" stopColor="#CFDDFA" /><stop offset="1" stopColor="#A9BFEF" /></linearGradient></defs>
        <path d={box(-20, back - 30, W + 40, H - back + 60)} fill={`url(#${id}g)`} />
        <path d={range(6).map((i) => oval(W / 2, foot + 34, 420 + i * 120, 46 + i * 21)).join("")} fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.75" />
        {/* the stage mirrors in the wet floor */}
        <path d={`M${n1(W / 2 - 126 * k)} ${n1(foot + 48 * k)}Q${W / 2} ${n1(foot + 70 * k)} ${n1(W / 2 + 126 * k)} ${n1(foot + 48 * k)}`} fill="none" stroke="#FFFFFF" strokeWidth="7" opacity="0.6" />
        <Small list={list.slice(2, 4)} t={t} />
        <Stage id={`${id}a`} x={W / 2} y={foot} k={k} t={t} burst={BURST} kind="word" seed={1} ceiling={low + 4} />
        <Jar x={128} y={foot + 52} k={1.35} /><Small list={[list[0], list[1], list[4]]} t={t} />
      </Full>
    );
  }
  const top = words.top - 34; // the ledges end above the words
  const wide = page.x - 46;
  const k = Math.min(2, (top - 126) / 250);
  const [xa, xb] = [wide * 0.5, W - wide * 0.5];
  const near = Math.max(120, words.left - 24);
  const list: Rising[] = [{ x: 78, from: top - 120, to: 60, r: 22, late: 6, life: 170 }, { x: 60, from: top - 120, to: 90, r: 14, late: 70, life: 150 }, { x: W - 70, from: top - 30, to: 150, r: 26, late: -40, life: 190 }, { x: W - 110, from: top - 30, to: 170, r: 15, late: 50, life: 160 }, { x: 90, from: H + 30, to: top + 280, r: 26, late: -60, life: 200 }, { x: W - 84, from: H + 30, to: top + 280, r: 20, late: -20, life: 190 }];
  return (
    <Full opacity={seen * come}>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9B6D2" /><stop offset="1" stopColor="#7C8BB0" /></linearGradient></defs>
      {/* calm water along the lower edge; now and then a drop makes a ring on it */}
      <path d={`${open(range(49).map((i): P2 => { const x = -20 + (i / 48) * (W + 40); return [x, H - 78 + 5 * Math.sin(x / 150 + t / 34) + 3 * Math.sin(x / 67 - t / 27)]; }))}V${H + 20}H-20Z`} fill="#DCE8FC" stroke="#A9C0EA" strokeWidth="4" />
      {range(7).map((i) => { const life = 130 + 12 * i; const p = (((t + i * 47) % life) + life) % life / life; return <ellipse key={i} cx={n1(((i + 0.5) / 7) * W + 40 * Math.sin(i * 2.6))} cy={n1(H - 34 + 9 * Math.sin(i * 1.9))} rx={n1(12 + 92 * p)} ry={n1(2.4 + 15 * p)} fill="none" stroke="#FFFFFF" strokeWidth="4" opacity={n2(Math.sin(Math.PI * p) ** 1.500)} />; })}
      <g transform={`translate(0 ${n1(top)})`}><Ledge wide={wide} near={near} id={`${id}g`} /></g><g transform={`translate(${W} ${n1(top)}) scale(-1 1)`}><Ledge wide={wide} near={near} id={`${id}g`} /></g>
      <Small list={list.slice(2)} t={t} />
      <Stage id={`${id}a`} x={xa} y={top - 30 * k} k={k} t={t} burst={BURST} kind="word" seed={1} ceiling={112} /><Stage id={`${id}q`} x={xb} y={top - 30 * k} k={k} t={t} burst={SECOND} kind="question" seed={4} ceiling={116} />
      <Jar x={62} y={top - 1} k={1.1} /><Small list={list.slice(0, 2)} t={t} />
    </Full>
  );
};

/** Round the object: the skin that makes it look unreal, and its drops. */
export const MythFilm: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = `f${useId().replace(/\W/g, "")}`;
  if (!isOn) return null;
  const { size, room = 30 } = props;
  const r = Math.min(116, Math.max(104, (100 + room + 106) / 2));
  const edge = (4.6 / (size / 200)) / (r / 100);
  const glow = soft(t, OBJECT_BURST + 8, OBJECT_BURST + 50);
  return (
    <>
      {glow > 0 && <OnObject size={size} opacity={seen * glow} isBehind><path d={range(14).map((i) => { const a = (i / 14) * TAU - t * 0.003; const [from, to] = [100, 118 + 7 * Math.sin(t / 24 + i * 2.1)]; return open([[100 + from * Math.cos(a), 100 + from * Math.sin(a) * 0.96], [100 + to * Math.cos(a), 100 + to * Math.sin(a) * 0.96]]); }).join("")} stroke={YELLOW} strokeWidth="4.6" /></OnObject>}
      <OnObject size={size} opacity={seen}>
        <g transform={`translate(100 ${n2(206 - r)}) scale(${n4((r / 100) * mix(0.7, 1, settleIn(t + 4, 30)))})`} opacity={n2(soft(t, -2, 14))}>
          <Bubble id={id} t={t} burst={OBJECT_BURST} seed={2} line={edge} solid={0.29} />
          <Drops age={t - OBJECT_BURST} count={150} ground={1.04} ceiling={-(100 + (H > W ? room : 44) + 106 - r + 4) / r + 0.0} seed="own" line={edge} />
        </g>
      </OnObject>
    </>
  );
};
