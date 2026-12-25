import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { COLORS, FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { hump, inOut, soft } from "./packTiming";
import { bellAt, bellsOf, heardAt, type House, housesOf, panesOf, type Pigeon, pigeonsAt, ringsAt, swingOf } from "./pack15Bells";
import { BANDS, CHANNELS, coneAt, decibelsAt, faderAt, hopAt, levelsAt, masterAt, needleAt } from "./pack15Desk";
import { FLOW, FREED, LANE, onWay, runOf, strandAt, togetherAt, TONES, valueAt, wayOf } from "./pack15Metronomes";
import { BASE, bellowsAt, chordsAt, dustAt, keysAt, loudAt, type Pipe, pipesOf, pulledAt, risenAt, starTurnAt, STOPS, towerOf } from "./pack15Organ";
import { box, moved, n1, n2, oval, type Page, placeOf, poly, type Spot, springAt, usePage, wire } from "./pack15Page";
import { angleOf, flowersOf, NOTE_TONES, NOTES, riseAt, RISES, ringAt as staffAt, SINGS, songAt, type Swallow, swallowAt, wireAt, type Wires, wiresOf } from "./pack15Swallows";

/**
 * Music that plays by itself: instruments with their real mechanics, one for each effect. The laws and numbers are in the
 * motion file of each effect; here they are only drawn. Scene effects: `usePage` says where the object and the free floor are.
 */
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle" } as const;
const OAK = { body: "#B9783C", lit: "#D99C5B", dark: "#86501F", deep: "#5B3313" };
const GOLD = { body: "#F0B93A", lit: "#FFE694", dark: "#B97A14" };
const TIN = { body: "#D3DAE7", lit: "#FBFCFF", dark: "#97A4BB", deep: "#6D7A94" };

/* ------------------------------------------------------------------ OrganStops */
/** Outline and parts of the pipes, all pipes of one rank in one path each. */
const pipeParts = (pipes: { pipe: Pipe; k: number }[]) => {
  const [body, shade, light, lips, mouths, seams] = [[], [], [], [], [], []] as string[][];
  for (const { pipe: { x, w, foot, long }, k } of pipes) {
    if (k <= 0.02) continue;
    const [f, h] = [foot * Math.min(1, k * 1.6), w / 2];
    const mouth = BASE - f;
    const top = mouth - long * k;
    body.push(`M${n1(x - 1.6)} ${BASE}L${n1(x - h)} ${n1(mouth)}V${n1(top)}Q${n1(x)} ${n1(top - w * 0.16)} ${n1(x + h)} ${n1(top)}V${n1(mouth)}L${n1(x + 1.6)} ${BASE}Z`);
    shade.push(`M${n1(x + h * 0.38)} ${n1(top - w * 0.03)}L${n1(x + h)} ${n1(top)}V${n1(mouth)}L${n1(x + 1.6)} ${BASE}H${n1(x + 0.5)}L${n1(x + h * 0.38)} ${n1(mouth)}Z`);
    light.push(`M${n1(x - h * 0.6)} ${n1(top + 3)}V${n1(mouth - w * 1.1)}M${n1(x - h * 0.55)} ${n1(mouth + 2)}L${n1(x - 1.1)} ${n1(BASE - 3)}`);
    const up = w * 1.05 * Math.min(1, k);
    lips.push(`M${n1(x - h * 0.74)} ${n1(mouth - w * 0.24)}Q${n1(x - h * 0.5)} ${n1(mouth - up * 0.8)} ${n1(x)} ${n1(mouth - up)}Q${n1(x + h * 0.5)} ${n1(mouth - up * 0.8)} ${n1(x + h * 0.74)} ${n1(mouth - w * 0.24)}ZM${n1(x - h * 0.7)} ${n1(mouth + 0.6)}H${n1(x + h * 0.7)}L${n1(x)} ${n1(mouth + w * 0.6)}Z`);
    mouths.push(box(x - h * 0.74, mouth - w * 0.24, w * 0.74, w * 0.24));
    seams.push(`M${n1(x - h)} ${n1(mouth)}H${n1(x + h)}M${n1(x - h * 0.99)} ${n1(top + w * 0.35)}Q${n1(x)} ${n1(top + w * 0.2)} ${n1(x + h * 0.99)} ${n1(top + w * 0.35)}`);
  }
  return { body: body.join(""), shade: shade.join(""), light: light.join(""), lips: lips.join(""), mouths: mouths.join(""), seams: seams.join("") };
};
const Pipes: React.FC<{ pipes: { pipe: Pipe; k: number }[]; isFar: boolean }> = ({ pipes, isFar }) => {
  const d = pipeParts(pipes);
  return (
    <>
      <path d={d.body} fill={isFar ? "#E2E7F0" : TIN.body} stroke={isFar ? "#55617B" : INK} strokeWidth={isFar ? 1.5 : 2.2} />
      <path d={d.shade} fill={isFar ? "#B9C4D6" : TIN.dark} />
      <path d={d.light} stroke={TIN.lit} strokeWidth={isFar ? 1.5 : 2.4} fill="none" />
      <path d={d.seams} stroke={TIN.deep} strokeWidth="0.8" fill="none" />
      <path d={d.lips} fill={GOLD.body} stroke={isFar ? GOLD.dark : INK} strokeWidth={isFar ? 0.8 : 1.1} />
      <path d={d.mouths} fill={INK} />
    </>
  );
};
/** What the air does in the pipes that sound: the swinging column inside, the jet at the lip, waves that leave the top. */
const Sounding: React.FC<{ pipes: Pipe[]; loud: number[]; t: number; ceiling: number }> = ({ pipes, loud, t, ceiling }) => {
  const [bodies, waves, jets, rings] = [[], [], [], []] as string[][];
  pipes.forEach(({ x, w, foot, long }, i) => {
    const a = loud[i];
    if (a < 0.005) return;
    const [mouth, top] = [BASE - foot - w * 0.5, BASE - foot - long];
    const swing = a * w * 0.34 * Math.cos((t * Math.PI) / 17 + i);
    const side = (q: number) => range(11).map((n): Spot => { const s = n / 10; return [x + q * swing * Math.cos(Math.PI * s), mix(mouth - w * 0.7, top + 2, s)]; });
    waves.push(poly([...side(1), ...side(-1).reverse()]));
    const glows = w / 2 - 0.8;
    const lit = glows * soft(a, 0, 0.7);
    bodies.push(box(x - lit, top + 1.5, lit * 2, mouth - w * 0.6 - top));
    const out = Math.sin((t * Math.PI) / 13 + i);
    jets.push(`M${n1(x - w * 0.2)} ${n1(mouth + w * 0.4)}q${n1((w * 0.2 + out) * a)} ${n1(-w * 0.2 * a)} ${n1((w * 0.36 + out * 2) * a)} ${n1(-w * 0.62 * a)}`);
    for (const n of [0, 1]) {
      const age = (t + n * 17 + i * 5) % 34;
      const [r, y] = [w * (0.4 + age * 0.024) * inOut(age, 34, 9, 14) * Math.min(1, a * 1.4), top - 3 - age * 0.33];
      if (r > 0.1 && y - r * 0.3 > ceiling) rings.push(`M${n1(x - r)} ${n1(y)}Q${n1(x)} ${n1(y - r * 0.75)} ${n1(x + r)} ${n1(y)}`);
    }
  });
  return (
    <>
      <path d={bodies.join("")} fill="#FFC53D" opacity="0.6" />
      <path d={waves.join("")} fill="#FFF1B8" stroke="#E8742A" strokeWidth="1" />
      <path d={jets.join("")} fill="none" stroke={COLORS.blue} strokeWidth="1.5" />
      <path d={rings.join("")} fill="none" stroke={COLORS.blue} strokeWidth="1.7" opacity="0.8" />
    </>
  );
};
/** Trumpets that stand out of the front, as in Spain: brass cones, the bells look at us. */
const Trumpets: React.FC<{ middle: number; side: number; k: number; loud: number }> = ({ middle, side, k, loud }) => k <= 0.02 ? null : (
  <>
    {range(5).map((i) => {
      const a = ((i - 2) * 23 * Math.PI) / 180;
      const long = (29 + 5 * (i % 2)) * k;
      const [x, y] = [middle + side * (i - 2) * 9.6, BASE + 2];
      const [ex, ey] = [x + side * Math.sin(a) * long, y - Math.cos(a) * long * 0.92];
      const [nx, ny] = [Math.cos(a) * side, Math.sin(a)];
      const r = 7.4 * Math.min(1, k) * (1 + 0.05 * loud);
      return (
        <g key={i}>
          <path d={poly([[x - nx * 1.4, y], [ex - nx * r * 0.62, ey - ny * r * 0.62], [ex + nx * r * 0.62, ey + ny * r * 0.62], [x + nx * 1.4, y]])} fill={GOLD.body} stroke={INK} strokeWidth="1.8" />
          <path d={wire([[x + nx * 0.4, y - 3], [ex + nx * r * 0.2, ey]])} stroke={GOLD.dark} strokeWidth="1.8" />
          <ellipse cx={n1(ex)} cy={n1(ey)} rx={n1(r)} ry={n1(r * 0.9)} fill={GOLD.body} stroke={INK} strokeWidth="1.9" />
          <ellipse cx={n1(ex)} cy={n1(ey)} rx={n1(r * 0.68)} ry={n1(r * 0.6)} fill={GOLD.dark} /><ellipse cx={n1(ex)} cy={n1(ey + r * 0.06)} rx={n1(r * 0.34)} ry={n1(r * 0.3)} fill={INK} />
          <path d={`M${n1(ex - r * 0.78)} ${n1(ey - r * 0.12)}Q${n1(ex - r * 0.6)} ${n1(ey - r * 0.68)} ${n1(ex)} ${n1(ey - r * 0.76)}`} fill="none" stroke={GOLD.lit} strokeWidth="1.5" />
        </g>
      );
    })}
  </>
);
/** The star of a baroque organ: wind turns it, small bells on its axle ring. */
const CymbalStar: React.FC<{ y: number; k: number; turn: number }> = ({ y, k, turn }) => k <= 0.02 ? null : (
  <g transform={`translate(100 ${n1(y)}) scale(${n2(k)})`}>
    <path d={range(8).map((i) => { const a = (i * 45 * Math.PI) / 180 + 0.39; const r = 17.5 + 1.4 * Math.sin(turn / 14 + i); return `M${n1(14.6 * Math.cos(a))} ${n1(14.6 * Math.sin(a))}L${n1(r * Math.cos(a))} ${n1(r * Math.sin(a))}`; }).join("")} stroke={GOLD.dark} strokeWidth="1.5" />
    <g transform={`rotate(${n1(turn)})`}>
      <path d={range(16).map((i) => { const a = (i * 22.5 * Math.PI) / 180; const r = i % 2 ? 5.6 : 14; return `${i ? "L" : "M"}${n1(r * Math.sin(a))} ${n1(-r * Math.cos(a))}`; }).join("") + "Z"} fill={GOLD.body} stroke={INK} strokeWidth="1.9" />
      <path d={range(8).map((i) => { const a = (i * 45 * Math.PI) / 180; const b = a + Math.PI / 8; return `M0 0L${n1(13 * Math.sin(a))} ${n1(-13 * Math.cos(a))}L${n1(5.4 * Math.sin(b))} ${n1(-5.4 * Math.cos(b))}Z`; }).join("")} fill={GOLD.lit} />
    </g>
    <circle r="3.6" fill={COLORS.red} stroke={INK} strokeWidth="1.5" /><circle cx="-1" cy="-1.1" r="1" fill="#fff" />
  </g>
);

/** Carved oak round a tower: a post towards the middle, a crown with teeth, gold leaves and a ball on top. */
const Tower: React.FC<{ side: number; tower: ReturnType<typeof towerOf>; k: number }> = ({ side, tower: { top, inner, outer }, k }) => {
  if (k <= 0) return null;
  const y = mix(BASE - 9, top + 4, k);
  const [mid, half] = [(inner + outer) / 2, (outer - inner) / 2];
  const hang = range(7).map((i) => { const s = (i - 3) / 3; return `M${n1(mid + s * half * 0.84 - half * 0.13)} ${n1(y)}q${n1(half * 0.13)} ${n1(8 + 9 * s * s)} ${n1(half * 0.26)} 0Z`; }).join("");
  return (
    <g transform={`translate(100 0) scale(${side} 1)`} opacity={soft(k, 0, 0.2).toFixed(3)}>
      <path d={box(inner - 3, y, 6, BASE - y)} fill={OAK.lit} stroke={INK} strokeWidth="1.9" /><path d={`M${n1(inner + 1.2)} ${n1(y + 6)}V${BASE - 5}`} stroke={OAK.dark} strokeWidth="1.7" />
      <path d={box(inner - 4.4, y + 3, 8.8, 5) + box(inner - 4.4, BASE - 6, 8.8, 6)} fill={GOLD.body} stroke={INK} strokeWidth="1.5" />
      <path d={hang} fill={GOLD.body} stroke={INK} strokeWidth="1.3" />
      <path d={`M${n1(inner - 7)} ${n1(y)}Q${n1(inner - 5)} ${n1(y - 5)} ${n1(inner + 2)} ${n1(y - 6)}Q${n1(mid)} ${n1(y - 14)} ${n1(outer - 2)} ${n1(y - 6)}Q${n1(outer + 5)} ${n1(y - 5)} ${n1(outer + 7)} ${n1(y)}Z`} fill={OAK.body} stroke={INK} strokeWidth="2.2" />
      <path d={`M${n1(inner - 1)} ${n1(y - 4)}Q${n1(mid)} ${n1(y - 11)} ${n1(outer + 1)} ${n1(y - 4)}`} fill="none" stroke={OAK.lit} strokeWidth="1.8" /><path d={`M${n1(inner - 5)} ${n1(y - 0.8)}H${n1(outer + 5)}`} stroke={GOLD.body} strokeWidth="1.6" />
      <circle cx={n1(mid)} cy={n1(y - 12)} r="4" fill={GOLD.body} stroke={INK} strokeWidth="1.7" /><circle cx={n1(mid - side * 1.2)} cy={n1(y - 13.2)} r="1.1" fill={GOLD.lit} />
    </g>
  );
};

/** The ledge the object and the pipes stand on: carved oak with gold, as wide as the page. */
const Ledge: React.FC<{ page: Page; grown: number }> = ({ page: { board }, grown }) => {
  const wide = (board.right - board.left) / 2 + 6;
  const [l, r] = [100 - wide, 100 + wide];
  const teeth = Math.floor(wide / 5.2);
  return grown <= 0 ? null : (
    <g transform={`translate(100 0) scale(${grown.toFixed(4)} 1) translate(-100 0)`}>
      <path d={box(l, BASE + 5, r - l, 7)} fill={OAK.body} stroke={INK} strokeWidth="2" />
      <path d={range(teeth).flatMap((i) => [100 + i * 10.4 + 2.6, 100 - i * 10.4 - 7.8]).map((x) => box(x, BASE + 6.6, 5.2, 4)).join("")} fill={OAK.deep} />
      <path d={box(l, BASE - 1, r - l, 6.4)} fill={OAK.lit} stroke={INK} strokeWidth="2" />
      <path d={`M${n1(l)} ${BASE + 3.8}H${n1(r)}`} stroke={OAK.dark} strokeWidth="1.8" />
      <path d={`M${n1(l)} ${BASE + 13.4}H${n1(r)}`} stroke={INK} strokeWidth="5" /><path d={`M${n1(l)} ${BASE + 13.2}H${n1(r)}`} stroke={GOLD.body} strokeWidth="2.4" />
    </g>
  );
};

/** A wedge bellows on its trestle: two boards, leather folds between them, iron weights on top. The hinge is on the outer side. */
const Bellows: React.FC<{ x: number; side: number; open: number; up: number }> = ({ x, side, open, up }) => {
  const [long, y] = [70, -40];
  const angle = mix(5, 33, open);
  const at = (far: number, share: number): Spot => { const a = (angle * share * Math.PI) / 180; return [far * Math.cos(a), y - 5 - far * Math.sin(a)]; };
  const folds = 6;
  const mouth = range(folds + 1).map((i) => at(i % 2 ? long - 8 + open * 1.5 : long, i / folds));
  const [ax, ay] = at(long * 0.62, 1);
  return (
    <g transform={`translate(${n1(x)} ${n1((1 - up) * 120)}) scale(${side} 1)`}>
      <ellipse cx="38" cy="-3" rx="44" ry="5" fill={INK} opacity="0.22" />
      <path d="M10 -38L4 -3M62 -38L68 -3M7 -14H65" stroke={INK} strokeWidth="7" /><path d="M10 -38L4 -3M62 -38L68 -3M7 -14H65" stroke={OAK.body} strokeWidth="3" />
      <path d={poly([[0, y - 5], ...mouth, [0, y - 5]])} fill="#8A3E2B" stroke={INK} strokeWidth="2.4" />
      <path d={range(folds - 1).map((i) => wire([[4, y - 5], mouth[i + 1]])).join("")} stroke="#5D2417" strokeWidth="1.3" />
      <path d={range(folds / 2).map((i) => poly([[10, y - 5 - 10 * Math.sin((angle * (i * 2 + 1.5) * Math.PI) / (folds * 180))], mouth[i * 2 + 1], mouth[i * 2 + 2]])).join("")} fill="#B25A3F" />
      <path d={box(-3, y - 6, long + 8, 6.5)} fill={OAK.body} stroke={INK} strokeWidth="2.4" /><path d={`M0 ${y - 3.8}H${long + 2}`} stroke={OAK.lit} strokeWidth="1.4" />
      <g transform={`translate(0 ${y - 5}) rotate(${n1(-angle)})`}>
        <path d={box(-3, -6.5, long + 8, 6.5)} fill={OAK.lit} stroke={INK} strokeWidth="2.4" /><path d={`M0 -1.6H${long + 2}`} stroke={OAK.dark} strokeWidth="1.4" />
      </g>
      {[0, 1].map((i) => { const [wx, wy] = at(long * (0.42 + 0.34 * i), 1); return <g key={i} transform={`translate(${n1(wx)} ${n1(wy)}) rotate(${n1(-angle)})`}><path d="M-9 -7V-15Q-9 -17 -7 -17H7Q9 -17 9 -15V-7Z" fill="#4B566B" stroke={INK} strokeWidth="2" /><path d="M-6.4 -14.4H5" stroke="#9AA6BC" strokeWidth="1.4" /><path d="M-3 -17Q0 -22.5 3 -17" fill="none" stroke={INK} strokeWidth="2" /></g>; })}
      <path d={`M${n1(ax)} ${n1(ay)}`} />
    </g>
  );
};
/** Wooden wind duct up the edge of the page, with bands; blue strokes show the wind that runs in it. */
const Duct: React.FC<{ x: number; from: number; to: number; t: number; wind: number }> = ({ x, from, to, t, wind }) => {
  const w = 13;
  const bands = Math.max(1, Math.round((from - to) / 34));
  return (
    <>
      <path d={box(x - w / 2, to, w, from - to)} fill={OAK.lit} stroke={INK} strokeWidth="2.4" />
      <path d={box(x + w * 0.16, to, w * 0.26, from - to)} fill={OAK.body} />
      {range(3).map((i) => { const way = ((t * 1.5 + i * 47) % 141) / 141; const y = from - way * (from - to - 26) - 6; return <path key={i} d={`M${n1(x - 2)} ${n1(y)}q-3 -5 0 -10t0 -10`} fill="none" stroke={COLORS.blue} strokeWidth="1.8" opacity={(wind * inOut(way, 1, 0.15, 0.15)).toFixed(3)} />; })}
      <path d={range(bands).map((i) => box(x - w / 2 - 1.6, mix(from, to, (i + 0.5) / bands) - 2.4, w + 3.2, 4.8)).join("")} fill={OAK.dark} stroke={INK} strokeWidth="1.5" />
    </>
  );
};

const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** One keyboard, seen a little from above; keys that are down lie lower and in shadow. */
const Manual: React.FC<{ y: number; keys: Map<number, number>; deep: number }> = ({ y, keys, deep }) => {
  const w = 5.5;
  const white = range(22).map((i) => ({ x: -60.5 + i * w, down: keys.get(48 + 12 * Math.floor(i / 7) + WHITE[i % 7]) ?? 0 }));
  const black = range(22).flatMap((i) => { const step = WHITE[i % 7]; return i < 21 && ![4, 11].includes(step) ? [{ x: -60.5 + (i + 1) * w, down: keys.get(49 + 12 * Math.floor(i / 7) + step) ?? 0 }] : []; });
  const isDown = ({ down }: { down: number }) => down > 0;
  return (
    <>
      <path d={box(-67, y - 3, 134, deep + 9)} fill={OAK.deep} stroke={INK} strokeWidth="2" />
      <path d={white.map(({ x, down }) => box(x + 0.35, y + down * 1.7, w - 0.7, deep) + box(x + 0.35, y + deep + down * 1.7, w - 0.7, 4.2)).join("")} fill="#FFFDF6" stroke={INK} strokeWidth="0.8" />
      <path d={white.map(({ x, down }) => box(x + 0.7, y + deep + 0.6 + down * 1.7, w - 1.4, 3.2)).join("")} fill="#D6CDBB" />
      {white.filter(isDown).map(({ x, down }) => <path key={x} d={box(x + 0.7, y + 0.4 + down * 1.7, w - 1.4, deep)} fill="#FFC53D" opacity={down.toFixed(3)} />)}
      <path d={black.map(({ x, down }) => box(x - 1.6, y - 0.6 + down * 1.3, 3.2, deep * 0.6)).join("")} fill="#2A2530" stroke={INK} strokeWidth="0.7" />
      <path d={black.map(({ x, down }) => `M${n1(x - 0.6)} ${n1(y + 0.8 + down * 1.3)}v${n1(deep * 0.38)}`).join("")} stroke="#7F7A8C" strokeWidth="0.9" />
      {[-1, 1].map((side) => <path key={side} d={side < 0 ? `M-67.5 ${n1(y - 3)}H-61V${n1(y + deep + 5)}H-67.5Z` : `M67.5 ${n1(y - 3)}H61V${n1(y + deep + 5)}H67.5Z`} fill={OAK.lit} stroke={INK} strokeWidth="1.6" />)}
    </>
  );
};
const KNOBS = [[-81, -121], [-81, -96], [-81, -71], [81, -121], [81, -96], [81, -71]] as const;
/** The console: stops, two keyboards that are coupled, sheet of music, lamp and pedals. Nobody sits there. */
const Console: React.FC<{ t: number }> = ({ t }) => {
  const keys = keysAt(t);
  const coupled = soft(pulledAt(1, t), 0.2, 0.9);
  const both = new Map([...keys].map(([note, down]) => [note, down * coupled]));
  const bass = new Map(chordsAt(t).map(({ notes, loud }) => [notes[0], loud]));
  const pedal = range(19).map((i) => { const x = (i - 9) * 7.4; return { x, down: 1.6 * (bass.get(40 + i) ?? 0), isShort: i % 7 === 1 || i % 7 === 3 || i % 7 === 6 }; });
  return (
    <>
      <ellipse cx="4" cy="-3" rx="112" ry="8" fill={INK} opacity="0.22" />
      {/* case: sides, back wall and cornice */}
      <path d="M-100 -4V-140L-96 -146H96L100 -140V-4Z" fill={OAK.body} stroke={INK} strokeWidth="3" />
      <path d="M62 -4V-140H100V-4Z" fill={OAK.dark} opacity="0.55" />
      <path d="M-104 -146Q-100 -152 -96 -153H96Q100 -152 104 -146L101 -142H-101Z" fill={OAK.lit} stroke={INK} strokeWidth="2.4" /><path d="M-98 -146.6H98" stroke={GOLD.body} strokeWidth="2.2" />
      <path d={box(-62, -141, 124, 32)} fill={OAK.deep} stroke={INK} strokeWidth="2" />
      <path d={range(9).map((i) => `M${-54 + i * 13.5} -139v28`).join("")} stroke={OAK.dark} strokeWidth="1.6" />
      {/* sheet of music on its rest */}
      <path d="M-37 -112L-33 -139Q-16 -143 0 -138Q16 -143 33 -139L37 -112Q18 -116 0 -111.6Q-18 -116 -37 -112Z" fill="#FFFBEF" stroke={INK} strokeWidth="1.8" /><path d="M0 -138V-111.6" stroke="#B9AF97" strokeWidth="1.3" />
      <path d={[-1, 1].flatMap((side) => range(3).flatMap((row) => range(4).map((n) => `M${side * 4} ${n1(-133.6 + row * 7 + n * 1.3)}Q${side * 17} ${n1(-136.4 + row * 7 + n * 1.3)} ${side * 31.5} ${n1(-134.4 + row * 7 + n * 1.3)}`))).join("")} stroke="#8B8577" strokeWidth="0.45" fill="none" />
      <path d={[-1, 1].flatMap((side) => range(18).map((i) => { const [px, py] = [side * (7 + (i % 6) * 4.4), -134 + Math.floor(i / 6) * 7 + 3.6 * pick(i + side * 30, "sheet")]; return `${oval(px, py, 1, 0.75)}M${n1(px + 0.9)} ${n1(py)}v-3.4h-0.1v3.4Z`; })).join("")} fill={INK} stroke={INK} strokeWidth="0.3" />
      <path d="M-42 -110.4H42" stroke={INK} strokeWidth="4.4" /><path d="M-42 -110.6H42" stroke={OAK.lit} strokeWidth="2" />
      {/* lamp */}
      <path d="M44 -112Q54 -124 46 -136" fill="none" stroke={INK} strokeWidth="3.4" /><path d="M44 -112Q54 -124 46 -136" fill="none" stroke={GOLD.body} strokeWidth="1.5" />
      <path d="M32 -133Q36 -143 48 -142Q54 -140 53 -134Z" fill="#1F7A53" stroke={INK} strokeWidth="1.9" /><path d="M37 -136Q40 -140 46 -140" stroke="#8ED6B4" strokeWidth="1.3" fill="none" />
      <path d="M33 -132.4L22 -112H56L52 -133Z" fill="#FFE694" opacity="0.32" />
      <Manual y={-106} keys={both} deep={13} />
      <Manual y={-84} keys={keys} deep={15} />
      {/* key slip with small pistons, knee panel, pedals */}
      <path d={box(-67, -64.5, 134, 8)} fill={OAK.lit} stroke={INK} strokeWidth="2" /><path d={range(10).map((i) => oval(-49 + i * 10.9, -60.5, 1.8)).join("")} fill="#FFFDF6" stroke={INK} strokeWidth="0.9" />
      <path d={box(-61, -56, 122, 52)} fill={OAK.deep} stroke={INK} strokeWidth="2" />
      <path d={range(4).map((i) => `M${-52 + i * 27} -51h23v18h-23Z`).join("")} fill={OAK.dark} stroke="#3E220C" strokeWidth="1.4" />
      <path d={range(4).map((i) => `M${-40.5 + i * 27} -48.5l8 6.5l-8 6.5l-8 -6.5Z`).join("")} fill="none" stroke={GOLD.dark} strokeWidth="1.2" />
      <path d={pedal.map(({ x, down }) => poly([[x * 0.76 - 1.7, -28 + down * 0.4], [x * 0.76 + 1.7, -28 + down * 0.4], [x * 0.9 + 2.5, -5 + down], [x * 0.9 - 2.5, -5 + down]])).join("")} fill={OAK.lit} stroke={INK} strokeWidth="1.2" />
      {pedal.filter(({ down }) => down).map(({ x, down }) => <path key={x} d={poly([[x * 0.77 - 1, -26 + down * 0.4], [x * 0.77 + 1, -26 + down * 0.4], [x * 0.89 + 1.7, -6 + down], [x * 0.89 - 1.7, -6 + down]])} fill="#FFC53D" opacity={(down / 1.6).toFixed(3)} />)}
      <path d={pedal.filter(({ isShort: is }) => is).map(({ x }) => poly([[(x + 3.7) * 0.76 - 1.6, -30], [(x + 3.7) * 0.76 + 1.6, -30], [(x + 3.7) * 0.82 + 1.9, -17], [(x + 3.7) * 0.82 - 1.9, -17]])).join("")} fill="#2A2530" stroke={INK} strokeWidth="1" />
      {/* side panels with frames */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M62 -139H98L98 -56H62Z" fill={side < 0 ? OAK.lit : "#C98B4D"} stroke={INK} strokeWidth="2.2" /><path d="M65 -136H95V-59H65Z" fill="none" stroke={OAK.dark} strokeWidth="1.2" />
          <path d="M67 -49H94V-11H67Z" fill={OAK.lit} stroke={OAK.deep} strokeWidth="1.8" /><path d="M71 -45H90V-15H71Z" fill="none" stroke={OAK.dark} strokeWidth="1.3" />
          <path d="M96 -4H60V-8H96Z" fill={OAK.deep} />
        </g>
      ))}
      {KNOBS.map(([x, y], i) => {
        const out = pulledAt(i, t);
        const [dx, dy] = [(x < 0 ? 7 : -7) * out, 2.4 * out];
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="5" fill={OAK.deep} />
            {out > 0.03 && <><path d={`M${x} ${y}L${n1(x + dx)} ${n1(y + dy)}`} stroke={INK} strokeWidth="8" /><path d={`M${x} ${y}L${n1(x + dx)} ${n1(y + dy)}`} stroke={GOLD.body} strokeWidth="5" /></>}
            <ellipse cx={n1(x + dx * 1.5 + 1.4)} cy={n1(y + dy * 1.25 + 2)} rx="11.4" ry="10.8" fill={INK} opacity="0.3" />
            <circle cx={n1(x + dx)} cy={n1(y + dy)} r="11.2" fill="#3A2417" stroke={INK} strokeWidth="1.8" /><circle cx={n1(x + dx)} cy={n1(y + dy)} r="9.4" fill={interpolateColors(out, [0, 1], ["#FFFDF6", "#FFF3C9"])} />
            <path d={`M${n1(x + dx - 7.6)} ${n1(y + dy - 7)}A10.3 10.3 0 0 1 ${n1(x + dx + 3)} ${n1(y + dy - 9.9)}`} fill="none" stroke="#A9764A" strokeWidth="1.3" />
            <text {...LETTERS} fontSize={STOPS[i].name[0].length > 7 ? 4.9 : 5.6} fill={INK} x={n1(x + dx)} y={n1(y + dy - 0.4)}>{STOPS[i].name[0]}</text><text {...LETTERS} fontSize="5.4" fill={COLORS.red} x={n1(x + dx)} y={n1(y + dy + 5.2)}>{STOPS[i].name[1]}</text>
          </g>
        );
      })}
    </>
  );
};
/** Stone tiles in two colours that run back to a horizon, `high` units above the edge of the page. */
const Tiles: React.FC<{ half: number; high: number }> = ({ half, high }) => {
  const rows = [0, 0.3, 0.55, 0.76, 0.92, 1];
  const wide = (s: number) => 34 * (1 - 0.5 * s);
  const count = Math.ceil(half / 17) + 1;
  return (
    <>
      <path d={box(-half - 5, -high, half * 2 + 10, high + 5)} fill="#E9DFD0" />
      <path d={rows.slice(1).flatMap((far, r) => range(count * 2).filter((i) => (i + r) % 2 === 0).map((i) => { const [a, b] = [wide(rows[r]), wide(far)]; const c = i - count; return poly([[c * a, -rows[r] * high], [(c + 1) * a, -rows[r] * high], [(c + 1) * b, -far * high], [c * b, -far * high]]); })).join("")} fill="#C98F78" />
      <path d={`M${n1(-half - 5)} ${n1(-high)}H${n1(half + 5)}`} stroke={INK} strokeWidth="2.4" />
    </>
  );
};

/**
 * "Pull out all the stops": a pipe organ is built round the object, stop by stop. The bellows breathe, the knobs come out by
 * themselves, each one brings its pipes, and in the end the full organ plays a chorale for ever.
 */
export const OrganStops: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const pipes = pipesOf(page);
  const loud = loudAt(pipes, t);
  const drawn = pipes.map((pipe) => ({ pipe, k: risenAt(pipe, t) }));
  const tower = towerOf(page);
  const comes = EASE.out(ramp(t, 0, 26));
  const rise = (1 - comes) * 200;
  // the console: in the middle of a Short, in the right corner of a wide picture, as large as fits beside the words
  const scale = isShort ? Math.min(1, (floor.high - 6) / 154) : Math.min(0.8, Math.max(0.5, (floor.edge - floor.words - 8) / 208));
  const consoleX = isShort ? 0 : floor.edge - 104 * scale;
  const [, ledge] = page.toFloor([0, BASE + 14]);
  const wind = bellowsAt(t, 0);
  const edge = floor.edge - 9;
  const loudest = Math.max(0, ...loud);
  const beam = pulledAt(2, t);
  const starY = Math.max(board.top + 19, -25);
  const dust = isLite ? [] : dustAt(pipes, t);
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}warm`}><stop offset="0" stopColor="#FFC76B" stopOpacity="0.75" /><stop offset="0.6" stopColor="#FFD793" stopOpacity="0.3" /><stop offset="1" stopColor="#FFE3B0" stopOpacity="0" /></radialGradient></defs>
      <g transform={placeOf(floor)}>
        <g transform={`translate(0 ${n1(rise)})`}><Tiles half={floor.half} high={isShort ? 42 : 40} /></g>
        <g transform={`translate(0 ${n1((1 - EASE.out(ramp(t, 8, 34))) * (90 - ledge))})`}>{[-1, 1].map((side) => <Duct key={side} x={side * edge} from={isShort || side < 0 ? -34 : -12} to={ledge} t={t + side * 20} wind={ramp(t, 36, 60)} />)}</g>
        {isShort ? [0, 1].map((i) => <Bellows key={i} x={(i ? 1 : -1) * 184} side={i ? -1 : 1} open={i ? bellowsAt(t, 1) : wind} up={EASE.outBack(ramp(t, 4 + i * 4, 26 + i * 4))} />)
          : [1, 0].map((i) => <g key={i} transform={`translate(${n1(-floor.edge + 2 + i * 78 * scale * 1.2)} 0) scale(${n2(scale * 1.2)})`}><Bellows x={0} side={1} open={bellowsAt(t, i as 0 | 1)} up={EASE.outBack(ramp(t, 4 + i * 4, 26 + i * 4))} /></g>)}
        <g transform={`translate(${n1(consoleX)} ${n1(rise)}) scale(${n2(scale)})`}><Console t={t} /></g>
      </g>
      <g transform={placeOf(board)}>
        <ellipse cx="100" cy="92" rx="150" ry="104" fill={`url(#${id}warm)`} opacity={(0.8 * soft(t, STOPS[1].at, STOPS[3].at)).toFixed(3)} />
        <Pipes pipes={drawn.filter(({ pipe }) => pipe.rank === 1)} isFar />
        <Pipes pipes={drawn.filter(({ pipe }) => pipe.rank === 0)} isFar={false} />
        {[-1, 1].map((side) => <Tower key={side} side={side} tower={tower} k={springAt(t - STOPS[0].at + 8, 0.13)} />)}
        <Sounding pipes={pipes} loud={loud} t={t} ceiling={board.top} />
        <path d={dust.map(({ x, y, r }) => oval(x, y, r)).join("")} fill="#A99A86" />
        <Ledge page={page} grown={EASE.out(ramp(t, 12, 40))} />
        {[-1, 1].map((side) => <Trumpets key={side} middle={100 + side * ((board.right - board.left) / 2 - 41)} side={side} k={beam} loud={loudest} />)}
        <ellipse cx="100" cy={BASE + 2} rx={n1(84 * comes)} ry="3.4" fill={INK} opacity="0.3" />
        <CymbalStar y={starY} k={pulledAt(3, t - 6)} turn={starTurnAt(t)} />
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ BellTower */
const BRONZE = { body: "#C48A35", lit: "#F2CB74", dark: "#87571B", deep: "#4A2D0E" };
/** Spoked wheel that turns with the bell; the rope lies in its groove. */
const RopeWheel: React.FC<{ r: number }> = ({ r }) => (
  <>
    <path d={range(8).map((i) => { const a = (i * Math.PI) / 4; return `M0 0L${n1(r * Math.cos(a))} ${n1(r * Math.sin(a))}`; }).join("")} stroke={INK} strokeWidth="4.6" /><path d={range(8).map((i) => { const a = (i * Math.PI) / 4; return `M0 0L${n1(r * Math.cos(a))} ${n1(r * Math.sin(a))}`; }).join("")} stroke={OAK.lit} strokeWidth="2.2" />
    <circle r={r} fill="none" stroke={INK} strokeWidth="6.4" /><circle r={r} fill="none" stroke={OAK.body} strokeWidth="3.4" /><circle r={n1(r - 0.9)} fill="none" stroke={OAK.lit} strokeWidth="1" />
  </>
);
/** The bell from a little below: far wall inside, clapper, cast body with its bands, headstock with iron straps. */
const BellBody: React.FC<{ r: number; clapper: number; rung: number }> = ({ r, clapper, rung }) => {
  const [top, h] = [11, r * 1.56];
  const lip = top + h;
  const half = (s: number) => r * (0.55 + 0.05 * s + 0.4 * s ** 4.5); // profile from the shoulder to the lip
  const sides = range(11).map((i) => i / 10);
  const outline = `M${n1(-r * 0.3)} ${top}Q${n1(-r * 0.54)} ${top} ${n1(-half(0))} ${n1(top + h * 0.13)}L${sides.map((s) => `${n1(-half(s))} ${n1(top + h * (0.13 + 0.87 * s))}`).join("L")}Q0 ${n1(lip - r * 0.36)} ${n1(r)} ${n1(lip)}L${[...sides].reverse().map((s) => `${n1(half(s))} ${n1(top + h * (0.13 + 0.87 * s))}`).join("L")}Q${n1(r * 0.54)} ${top} ${n1(r * 0.3)} ${top}Z`;
  const band = (s: number, sag = 0.1) => `M${n1(-half(s))} ${n1(top + h * (0.13 + 0.87 * s))}Q0 ${n1(top + h * (0.13 + 0.87 * s) - r * sag)} ${n1(half(s))} ${n1(top + h * (0.13 + 0.87 * s))}`;
  const ring = soft(rung, 0, 9) * (1 - soft(rung, 9, 34));
  return (
    <>
      <ellipse cx="0" cy={n1(lip)} rx={n1(r)} ry={n1(r * 0.19)} fill={BRONZE.deep} stroke={INK} strokeWidth="2.4" />
      <path d={`M${n1(-r * 0.86)} ${n1(lip + r * 0.05)}Q0 ${n1(lip + r * 0.24)} ${n1(r * 0.86)} ${n1(lip + r * 0.05)}`} fill="none" stroke={BRONZE.dark} strokeWidth="1.8" />
      <g transform={`translate(0 ${top + 6}) rotate(${n1(clapper)})`}>
        <path d={`M0 0V${n1(h - 6)}`} stroke={INK} strokeWidth="4.6" /><path d={`M0 0V${n1(h - 6)}`} stroke="#8D97AA" strokeWidth="2" />
        <circle cx="0" cy={n1(h - 3)} r={n1(r * 0.2)} fill="#5B667C" stroke={INK} strokeWidth="2" /><circle cx={n1(-r * 0.06)} cy={n1(h - 3 - r * 0.07)} r={n1(r * 0.06)} fill="#DCE3EE" />
      </g>
      <path d={outline} fill={BRONZE.body} stroke={INK} strokeWidth="2.6" />
      <path d={`M${n1(r * 0.22)} ${n1(top + 1.4)}Q${n1(r * 0.5)} ${n1(top + 1)} ${n1(half(0) - 1.2)} ${n1(top + h * 0.14)}L${sides.map((s) => `${n1(half(s) - 1.3)} ${n1(top + h * (0.13 + 0.87 * s) - 1)}`).join("L")}L${n1(r * 0.5)} ${n1(lip - r * 0.14)}Q${n1(r * 0.2)} ${n1(top + h * 0.6)} ${n1(r * 0.22)} ${n1(top + 1.4)}Z`} fill={BRONZE.dark} />
      <path d={`M${n1(-r * 0.36)} ${n1(top + h * 0.1)}Q${n1(-r * 0.42)} ${n1(top + h * 0.6)} ${n1(-r * 0.56)} ${n1(top + h * 0.84)}`} fill="none" stroke={BRONZE.lit} strokeWidth={n1(r * 0.13)} />
      <path d={`M${n1(-r * 0.2)} ${n1(top + h * 0.12)}Q${n1(-r * 0.23)} ${n1(top + h * 0.4)} ${n1(-r * 0.28)} ${n1(top + h * 0.6)}`} fill="none" stroke="#FFF0C2" strokeWidth={n1(r * 0.05)} />
      <path d={band(0.12) + band(0.19) + band(0.66, 0.18) + band(0.86, 0.26) + band(0.92, 0.29)} fill="none" stroke={BRONZE.deep} strokeWidth="1.1" />
      <path d={range(9).map((i) => { const q = (i - 4) / 4.4; return `M${n1(q * half(0.3))} ${n1(top + h * 0.41 - r * 0.05 * (1 - q * q))}l1.5 2.4l-1.5 2.4l-1.5 -2.4Z`; }).join("")} fill={BRONZE.lit} stroke={BRONZE.deep} strokeWidth="0.5" />
      <path d={`M-10 -5H10L${n1(r * 0.36)} ${top + 1}H${n1(-r * 0.36)}Z`} fill={OAK.body} stroke={INK} strokeWidth="2.4" /><path d={`M${n1(-r * 0.22)} ${top + 2}L-5 -5M${n1(r * 0.22)} ${top + 2}L5 -5`} stroke="#5B667C" strokeWidth="2.6" />
      <circle r="4.6" fill="#8D97AA" stroke={INK} strokeWidth="2" /><circle r="1.4" fill={INK} />
      {ring > 0 && <path d={[-1, 1].flatMap((side) => [5, 9.5].map((far) => `M${n1(side * (r + far))} ${n1(lip - 7)}q${n1(side * 2.6)} 6 0 12`)).join("")} fill="none" stroke={COLORS.red} strokeWidth="2" opacity={ring.toFixed(3)} />}
    </>
  );
};
/** The rope of one bell with its woollen grip and the loose tail; it dances with the wheel. */
const BellRope: React.FC<{ x: number; from: number; to: number; turn: number; speed: number; side: number }> = ({ x, from, to, turn, speed, side }) => {
  const end = to + turn;
  const grip = 25;
  const slack = Math.max(-1, Math.min(1, speed * 0.5)) * side;
  const way = `M${n1(x)} ${n1(from)}V${n1(end - grip)}`;
  const tail = `M${n1(x)} ${n1(end)}q${n1(3 + slack * 4)} 5 ${n1(slack * 3)} 9t${n1(-2 - slack * 3)} 8`;
  return (
    <>
      <path d={way + tail} fill="none" stroke={INK} strokeWidth="3.6" /><path d={way + tail} fill="none" stroke="#E9D3A4" strokeWidth="1.8" strokeDasharray="3 1.1" strokeDashoffset={n1(-turn)} />
      <path d={`M${n1(x)} ${n1(end - grip)}V${n1(end)}`} stroke={INK} strokeWidth="9.4" /><path d={`M${n1(x)} ${n1(end - grip)}V${n1(end)}`} stroke={COLORS.red} strokeWidth="6.4" />
      <path d={range(4).map((i) => `M${n1(x - 2.8)} ${n1(end - grip + 4 + i * 6)}l5.6 -3`).join("")} stroke="#fff" strokeWidth="2.6" /><path d={`M${n1(x + 2)} ${n1(end - grip)}V${n1(end)}`} stroke={INK} strokeWidth="1.4" opacity="0.25" />
    </>
  );
};
const Beam: React.FC<{ d: string; wide: number; light?: string }> = ({ d, wide, light }) => <><path d={d} stroke={INK} strokeWidth={wide + 4.6} fill="none" strokeLinecap="butt" /><path d={d} stroke={OAK.body} strokeWidth={wide} fill="none" strokeLinecap="butt" />{light && <path d={light} stroke={OAK.lit} strokeWidth={wide * 0.26} fill="none" strokeLinecap="butt" />}</>;

const PLASTER = ["#F2C879", "#EFA184", "#A9D0BD", "#F6E7C6", "#A3C3E6", "#EDB9B3"];
const SHUTTER = ["#2F7D5B", "#2B5FA8", "#8E3B33", "#3C6E8F", "#A8492F", "#336B52"];
const ROOFS = ["#C65A3E", "#A9472F", "#8C5148"];
type Layer = { d: string; fill?: string; stroke?: string; wide?: number; opacity?: number };
/**
 * The houses of the old town, all of one row in the same few paths. The shutters are closed until the sound of the bells
 * arrives, window by window. `line` = how much thinner the strokes of a row at the back are.
 */
const Town: React.FC<{ houses: House[]; hear: (at: Spot) => { since: number; knock: number }; t: number; line: number }> = ({ houses, hear, t, line }) => {
  const layers = new Map<string, Layer>();
  for (const { x, y, k, w, wall, roof, look, tone, seed, ...rest } of houses) {
    const h = w / 2;
    const panes = panesOf({ x, y, k, w, wall, roof, look, tone, seed, ...rest }).map((pane) => ({ ...pane, open: springAt(hear([x + pane.x * k, y + pane.y * k]).since - 4 * pick(seed * 9 + pane.x, "wake"), 0.19) }));
    const { knock } = hear([x, y - wall * k]);
    /** Adds a drawing to a layer; layers lie on each other in the order in which they first appear. */
    const add = (name: string, d: string, look2: Omit<Layer, "d">) => { const old = layers.get(name); layers.set(name, { ...look2, d: (old?.d ?? "") + moved(d, x, y, k, k * (1 + 0.022 * knock)) }); };
    const [plaster, shutter, tiles] = [look === 0 ? "#FBF1DC" : PLASTER[tone], SHUTTER[tone], ROOFS[seed % 3]];
    const eaves = h + 4;
    const steps = range(4);
    const front = look === 1
      ? `M${n1(-h)} 0V${n1(-wall)}${steps.map((i) => `V${n1(-wall - ((i + 1) * roof) / 4)}H${n1(-h + ((i + 1) * h * 0.86) / 4)}`).join("")}${steps.map((i) => `H${n1(h * 0.14 + (i * h * 0.86) / 4)}V${n1(-wall - roof + (i * roof) / 4)}`).join("")}H${n1(h)}V0Z`
      : look === 0 ? `M${n1(-h)} 0V${n1(-wall)}L0 ${n1(-wall - roof)}L${n1(h)} ${n1(-wall)}V0Z` : box(-h, -wall, w, wall);
    const awake = Math.max(0, panes[0]?.open ?? 0);
    const cross = wall + roof * 0.36;
    const [cx, chimney] = [h * 0.5, wall + roof * (look === 2 ? 0.96 : 0.62)];
    add("chimney", box(cx - 4, -chimney - 9, 8, 22) + box(cx - 5.4, -chimney - 11, 10.8, 3.4), { fill: "#B4664C", stroke: INK, wide: 1.7 });
    if (awake > 0.05) add("smoke", range(3).map((i) => { const age = (t * 0.36 + i * 12 + seed * 7) % 36; return oval(cx + age * 0.22 + 1.5 * Math.sin(age / 5), -chimney - 13 - age * 0.55, (1.8 + age * 0.09) * soft(awake, 0.05, 0.9) * inOut(age, 36, 6, 14)); }).join(""), { fill: "#fff", stroke: "#8D97AA", wide: 1, opacity: 0.9 });
    add(`front${plaster}`, front, { fill: plaster, stroke: INK, wide: 2.4 });
    add("shade", box(h * 0.62, -wall, h * 0.38 - 1, wall), { fill: INK, opacity: 0.1 });
    if (look === 0) {
      add("timber", [`M${n1(-h)} ${n1(-wall)}H${n1(h)}`, `M${n1(-h)} ${n1(-wall / 2 + 2)}H${n1(h)}`, `M${n1(-h * 0.6)} ${n1(-cross)}H${n1(h * 0.6)}`, `M0 ${n1(-wall - roof + 6)}V${n1(-wall)}`, ...[-1, 1].flatMap((side) => [`M${n1(side * (h - 2))} ${n1(-wall)}V0`, `M${n1(side * h * 0.33)} ${n1(-wall)}V0`, `M${n1(side * h * 0.9)} ${n1(-wall + 1)}L${n1(side * h * 0.42)} ${n1(-cross)}`, `M${n1(side * (h - 3))} ${n1(-wall / 2 + 2)}L${n1(side * h * 0.36)} -2`])].join(""), { stroke: "#6B3F22", wide: 3 });
      const slope = `M${n1(-eaves)} ${n1(-wall + 4)}L0 ${n1(-wall - roof)}L${n1(eaves)} ${n1(-wall + 4)}`;
      add("slope", slope, { stroke: INK, wide: 8.4 });
      add(`slope${tiles}`, slope, { stroke: tiles, wide: 4.6 });
      add("slope-light", `M${n1(-eaves)} ${n1(-wall + 2.8)}L0 ${n1(-wall - roof - 1.4)}`, { stroke: "#F19A78", wide: 1.2 });
    }
    if (look === 1) {
      add("round", oval(0, -wall - roof * 0.42, 5.4), { fill: "#2C4A72", stroke: INK, wide: 1.8 });
      add("ledges", `M0 ${n1(-wall - roof * 0.42 - 5)}v10m-5 -5h10M${n1(-h)} ${n1(-wall)}H${n1(h)}`, { stroke: "#fff", wide: 1.9 });
    }
    if (look === 2) {
      add(`roof${tiles}`, poly([[-eaves, -wall + 2], [-h * 0.8, -wall - roof], [h * 0.8, -wall - roof], [eaves, -wall + 2]]), { fill: tiles, stroke: INK, wide: 2.4 });
      add("tiles", range(4).map((i) => { const s = (i + 0.7) / 4.4; const half = mix(eaves, h * 0.8, s) - 3; return `M${n1(-half)} ${n1(-wall + 1 - s * roof)}${range(8).map(() => `q${n1(half / 8)} 3 ${n1(half / 4)} 0`).join("")}`; }).join(""), { stroke: INK, wide: 1, opacity: 0.4 });
      add("dormers", [-1, 1].map((side) => `M${n1(side * h * 0.4 - 7)} ${n1(-wall - 4)}v-10l7 -7l7 7v10Z`).join(""), { fill: "#FBF1DC", stroke: INK, wide: 1.9 });
      add("dormers-dark", [-1, 1].map((side) => box(side * h * 0.4 - 3.2, -wall - 13, 6.4, 7.4)).join(""), { fill: "#2C4A72", stroke: INK, wide: 1.1 });
      const lit = 6.4 * Math.min(1, soft(awake, 0, 1));
      if (lit > 0.05) add("dormers-lit", [-1, 1].map((side) => box(side * h * 0.4 - lit / 2, -wall - 13, lit, 7.4)).join(""), { fill: "#FFC53D", stroke: INK, wide: 1.1 });
    }
    const open = panes.filter((p) => p.open > 0.01);
    add("frames", panes.map((p) => box(p.x - p.w / 2 - 1.1, p.y - 1.1, p.w + 2.2, p.h + 2.2)).join(""), { fill: "#fff", stroke: INK, wide: 1.1 });
    add("glass", panes.map((p) => box(p.x - p.w / 2, p.y, p.w, p.h)).join(""), { fill: "#2C4A72" });
    add("lit", open.map((p) => box(p.x - p.w / 2, p.y, p.w, p.h)).join(""), { fill: "#FFC53D" });
    add("bars", open.map((p) => `M${n1(p.x)} ${n1(p.y)}v${p.h}M${n1(p.x - p.w / 2)} ${n1(p.y + p.h * 0.42)}h${p.w}`).join(""), { stroke: "#fff", wide: 1.1 });
    add(`shutters${shutter}`, panes.flatMap((p) => [-1, 1].map((side) => {
      const edge = p.x + side * p.w * 0.5;
      const end = edge - side * p.w * 0.5 * Math.cos(Math.PI * Math.min(1.06, p.open));
      const dip = 1.3 * Math.sin(Math.PI * Math.min(1, p.open));
      return poly([[edge, p.y - 0.6], [end, p.y - 0.6 + dip], [end, p.y + p.h + 0.6 + dip], [edge, p.y + p.h + 0.6]]);
    })).join("") + `M${n1(h * 0.3 - 6)} 0V-15Q${n1(h * 0.3)} -21 ${n1(h * 0.3 + 6)} -15V0Z`, { fill: shutter, stroke: INK, wide: 1.2 });
    const boxes = panes.filter((_, i) => i % 2 === seed % 2);
    add("boxes", boxes.map((p) => box(p.x - p.w / 2 - 1, p.y + p.h + 1, p.w + 2, 2.8)).join(""), { fill: "#7A4B27", stroke: INK, wide: 0.9 });
    add(`flowers${seed % 2}`, boxes.flatMap((p) => range(4).map((i) => oval(p.x - p.w / 2 + 0.6 + (i * p.w) / 3.3, p.y + p.h + 0.4 - (i % 2), 1.6))).join(""), { fill: seed % 2 ? "#E5484D" : "#F27FA5", stroke: "#2F7D5B", wide: 0.7 });
  }
  // walls first, then what lies on them: a roof edge may reach over the neighbour
  const ORDER = ["chimney", "smoke", "front", "shade", "timber", "slope", "roof", "slope#", "tiles", "slope-light"];
  const order = (name: string) => { const i = ORDER.indexOf(name.replace(/#.+/, name.startsWith("slope#") ? "#" : "")); return i < 0 ? ORDER.length : i; };
  return <>{[...layers].sort(([a], [b]) => order(a) - order(b)).map(([name, { d, fill = "none", stroke, wide = 0, opacity }]) => <path key={name} d={d} fill={fill} stroke={stroke} strokeWidth={stroke && n2(wide * line)} opacity={opacity} />)}</>;
};
/** One pigeon: sitting with a nodding head, or flying with beating wings. */
const PigeonBird: React.FC<{ bird: Pigeon; t: number; seed: number; k: number }> = ({ bird: { x, y, flap, look, sits }, t, seed, k }) => {
  const nod = Math.max(0, Math.sin(t / 11 + seed * 2)) ** 4 * 1.4 * sits;
  const wing = Math.sin(flap);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(look * k)} ${n2(k)})`}>
      {sits < 1 && (
        <g opacity={(1 - sits).toFixed(3)}>
          <path d={`M0 -4Q${n1(-4)} ${n1(-4 - 13 * wing)} -9 ${n1(-4 - 17 * wing)}Q-1 ${n1(-6 - 12 * wing)} 5 -4.5Z`} fill="#7D8AA3" stroke={INK} strokeWidth="1.4" />
          <path d="M-14 -3L-7 -6Q-1 -8 5 -7Q7 -11 10.4 -9.4L13.4 -7.6L10.6 -6.6Q8 -1 0 -1Q-5 -1 -8 -3L-14 -0.4Z" fill="#B7C1D3" stroke={INK} strokeWidth="1.5" />
          <path d={`M1 -4Q${n1(-2)} ${n1(-3 - 11 * wing)} -5 ${n1(-3 - 19 * wing)}Q5 ${n1(-6 - 12 * wing)} 7 -4.5Z`} fill="#DDE4EF" stroke={INK} strokeWidth="1.4" />
        </g>
      )}
      {sits > 0 && (
        <g opacity={sits.toFixed(3)}>
          <path d="M-1 0v-2.4M2 0v-2.4" stroke="#D9536B" strokeWidth="1.4" />
          <path d={`M-11 -1.6L-5 -6Q-2 -9.6 3 -9Q${n1(3 + nod)} -14.4 ${n1(6.6 + nod)} -14.2Q${n1(9.4 + nod)} -14 ${n1(9.2 + nod)} -11.4L8 -8Q8 -2 1 -2Q-4 -2 -6 -3.4Z`} fill="#B7C1D3" stroke={INK} strokeWidth="1.5" />
          <path d="M-7 -4Q-2 -9 4 -7Q2 -3 -4 -3.4Z" fill="#7D8AA3" /><path d={`M${n1(4 + nod)} -9.6L${n1(8.4 + nod)} -9.4L7.6 -7L3.6 -7.4Z`} fill="#4FA58A" />
          <path d={`M${n1(9 + nod)} -12.4l3.4 1l-3.2 0.9Z`} fill="#F0A92A" stroke={INK} strokeWidth="0.9" /><circle cx={n1(7.2 + nod)} cy="-12" r="0.9" fill="#E8542A" />
        </g>
      )}
    </g>
  );
};
/** Street lamp of the square; it goes on with the windows. */
const StreetLamp: React.FC<{ x: number; k: number; lit: number; halo: string }> = ({ x, k, lit, halo }) => (
  <g transform={`translate(${n1(x)} -5) scale(${n2(k)})`}>
    <circle cy="-46" r="24" fill={`url(#${halo})`} opacity={n2(lit)} />
    <path d="M0 0V-38M-5 0H5M-3 -5H3" stroke={INK} strokeWidth="4" /><path d="M-5 -40L-6.6 -51H6.6L5 -40Z" fill={interpolateColors(lit, [0, 1], ["#DCE8F5", "#FFE08A"])} stroke={INK} strokeWidth="2" /><path d="M-8.4 -51Q0 -61 8.4 -51Z" fill="#2F3B52" stroke={INK} strokeWidth="1.8" /><path d="M0 -51V-40" stroke={INK} strokeWidth="1.2" />
  </g>
);

/**
 * "Good news travels fast": bells swing in the timber frame round the object, their ropes dance past the words, and rings of
 * sound run over a sleeping town. Where they arrive the shutters fly open, until every window is lit.
 */
export const BellTower: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen, H } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort, toFloor } = page;
  const bells = bellsOf(page);
  const beamY = Math.max(board.top + 20, -36);
  const axle = beamY + 17;
  const mouth = axle + 58;
  const come = EASE.out(ramp(t, 0, 24));
  const houses = housesOf(page);
  const roofLine = Math.max(...houses.filter(({ x }) => Math.abs(x) > floor.half * 0.8).map(({ y, k, wall, roof }) => (wall + roof) * k - y));
  const ropeEnd = ((floor.y - (roofLine + 14) * floor.k) - board.y) / board.k - 16;
  // the sound is reckoned on the floor's scale: middle of the bells there
  const [, soundY] = toFloor([0, mouth]);
  const ratio = board.k / floor.k;
  const heard = bells.map((bell) => ({ ...bell, x: toFloor([bell.x, 0])[0], r: bell.r * ratio }));
  const hear = (at: Spot) => heardAt(heard, soundY, at, t);
  const rings = ringsAt(bells, t, mouth, isShort ? 620 : 400);
  const post = (board.right - board.left) / 2 - (isShort ? 7 : 20);
  const deep = (H - board.y) / board.k;
  const rise = (1 - come) * 170;
  const seats = range(isLite ? 3 : 6).map((i): Spot => [100 + (isShort ? [-58, -30, -8, 214, 236, 262] : [-190, -90, 24, 128, 152, 176])[i], beamY - 6]);
  const startle = swingOf(bells[0]).strikes[0];
  const pigeons = pigeonsAt(t, startle, seats, { x: 100, y: isShort ? 84 : 70, rx: isShort ? 150 : 270, ry: isShort ? 80 : 74 });
  // the rings fade out round the words and round the brand line
  const foot = (H - floor.high * floor.k - board.y) / board.k;
  const wide = floor.words * floor.k / board.k;
  const quiet = [{ x: 100, y: (board.textTop + foot) / 2, rx: wide * 1.3, ry: (foot - board.textTop) * 0.82 }, { x: ((isShort ? 526 : 1632) - board.x) / board.k, y: ((isShort ? 215 : 80) - board.y) / board.k, rx: (isShort ? 330 : 240) / board.k, ry: 76 / board.k }];
  const lampsLit = soft(hear([0, -40]).since, 0, 34);
  // each half of the frame is pushed in from its side, with everything that hangs on it
  const away = (1 - EASE.out(ramp(t, 3, 30))) * ((board.right - board.left) / 2 + 60);
  return (
    <Full opacity={seen}>
      <defs>
        {/* the rings fade out round the quiet places */}
        <radialGradient id={`${id}hush`}><stop offset="0.72" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <mask id={`${id}quiet`} maskUnits="userSpaceOnUse" x="-900" y="-900" width="2000" height="2000"><rect x="-900" y="-900" width="2000" height="2000" fill="#fff" />{quiet.map(({ x, y, rx, ry }) => <ellipse key={x} cx={n1(x)} cy={n1(y)} rx={n1(rx * 1.3)} ry={n1(ry * 1.3)} fill={`url(#${id}hush)`} />)}</mask>
        <radialGradient id={`${id}halo`}><stop offset="0" stopColor="#FFD35E" stopOpacity="0.85" /><stop offset="1" stopColor="#FFD35E" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform={placeOf(board)} fill="none"><g mask={`url(#${id}quiet)`}>
        {rings.map(({ x, y, r, strong }, i) => (
          <g key={i} opacity={Math.min(1, strong * (isShort ? 1.25 : 0.9)).toFixed(3)}><circle cx={n1(x)} cy={n1(y)} r={n1(r)} stroke="#F0A92A" strokeWidth={n1(1.4 + (isShort ? 3.6 : 2.2) * strong)} /><circle cx={n1(x)} cy={n1(y)} r={n1(r - 3 - 3 * strong)} stroke={COLORS.red} strokeWidth="1.2" opacity="0.7" /></g>
        ))}
      </g></g>
      <g transform={placeOf(board)}>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${n1(side * away)} 0)`}>
            <Beam d={`M${n1(100 + side * post)} ${n1(beamY)}V${n1(deep)}`} wide={7.5} light={`M${n1(100 + side * post - 1.8)} ${n1(beamY)}V${n1(deep)}`} />
            <Beam d={`M${n1(100 + side * post)} ${n1(beamY + 34)}L${n1(100 + side * (post - 30))} ${n1(beamY + 2)}`} wide={4.6} />
            <Beam d={`M100 ${n1(beamY)}H${n1(side < 0 ? board.left - 4 : board.right + 4)}`} wide={11} light={`M100 ${n1(beamY - 3.4)}H${n1(side < 0 ? board.left : board.right)}`} />
            <path d={range(5).map((i) => `M${n1(100 + side * ((i + 0.6) / 5) * post)} ${n1(beamY + 1)}h${n1(12 + 12 * pick(i + side, "grain"))}`).join("")} stroke={OAK.dark} strokeWidth="1.2" />
            {bells.filter((bell) => bell.side === side).map((bell) => {
              const { turn, clapper, rung } = bellAt(bell, t);
              const before = bellAt(bell, t - 1).turn;
              const isOuter = Math.abs(bell.x - 100) > post - 80;
              return (
                <g key={bell.x}>
                  <Beam d={`M${n1(bell.x - 13)} ${n1(beamY + 5)}V${n1(axle + 3)}M${n1(bell.x + 13)} ${n1(beamY + 5)}V${n1(axle + 3)}`} wide={4.4} />
                  <BellRope x={bell.x + side * bell.wheel} from={axle} to={isOuter ? ropeEnd : 168} turn={bell.wheel * turn * side} speed={(turn - before) * 30} side={side} />
                  <g transform={`translate(${n1(bell.x)} ${n1(axle)}) rotate(${n1((turn * 180) / Math.PI)})`}><RopeWheel r={bell.wheel} /><BellBody r={bell.r} clapper={(((clapper - turn) * 180) / Math.PI) * 1.4} rung={rung} /></g>
                </g>
              );
            })}
          </g>
        ))}
        <g opacity={soft(t, 20, 34).toFixed(3)}><path d={box(92, beamY - 7.4, 16, 14.8)} fill="#5B667C" stroke={INK} strokeWidth="2" /><path d={oval(96, beamY - 3, 1.3) + oval(104, beamY - 3, 1.3) + oval(96, beamY + 3, 1.3) + oval(104, beamY + 3, 1.3)} fill="#DCE3EE" /></g>
        {pigeons.map((bird, i) => <PigeonBird key={i} bird={{ ...bird, x: bird.x + (i < seats.length / 2 ? -away : away), y: Math.max(bird.y, beamY - 6) }} t={t} seed={i} k={isShort ? 0.76 : 1.1} />)}
      </g>
      <g transform={placeOf(floor)}>
        <g transform={`translate(0 ${n1(rise)})`}>
          <Hills half={floor.half} high={Math.min(floor.high - 6, isShort ? 128 : 58)} />
          {[houses.filter(({ k }) => k <= 0.5), houses.filter(({ k }) => k > 0.5)].map((row, i) => row.length > 0 && <Town key={i} houses={row} hear={hear} t={t} line={row[0].k} />)}
          <Cobbles half={floor.half} high={isShort ? 20 : 24} />
          {(isShort ? [-76, 31, 136] : [-0.62, -0.22, 0.22, 0.62].map((s) => s * floor.half)).map((x) => <StreetLamp key={x} x={x} k={isShort ? 0.86 : 0.8} lit={lampsLit} halo={`${id}halo`} />)}
        </g>
      </g>
    </Full>
  );
};
/** Pale hills with a line of firs behind a town. */
const Hills: React.FC<{ half: number; high: number }> = ({ half, high }) => {
  const at = (x: number, i: number) => -high * (i ? 0.7 : 0.92) + high * 0.1 * Math.sin(x / (i ? 47 : 71) + i * 2) + high * 0.05 * Math.sin(x / 23 + i);
  const ridge = (i: number) => range(41).map((n): Spot => { const x = mix(-half - 6, half + 6, n / 40); return [x, at(x, i)]; });
  return (
    <>
      {[0, 1].map((i) => <path key={i} d={poly([[-half - 6, 2], ...ridge(i), [half + 6, 2]])} fill={["#BFD3EC", "#9DC3AE"][i]} stroke={["#7C98BF", "#5E8F78"][i]} strokeWidth="1.6" />)}
      <path d={range(Math.round(half / 5)).map((i) => { const x = mix(-half, half, pick(i, "fir")); const k = mix(5, 9, pick(i, "fir-k")) * Math.min(1, high / 100); return `M${n1(x)} ${n1(at(x, 1) - k * 1.5)}l${n1(-k * 0.5)} ${n1(k * 1.7)}h${n1(k)}Z`; }).join("")} fill="#5E8F78" />
    </>
  );
};
/** Cobbled ground in arcs, as in many German old towns. */
const Cobbles: React.FC<{ half: number; high: number }> = ({ half, high }) => (
  <>
    <path d={box(-half - 5, -high, half * 2 + 10, high + 5)} fill="#C9C3C4" stroke={INK} strokeWidth="2.2" />
    <path d={range(4).flatMap((r) => { const s = r / 4; const [y, w] = [-high * (1 - s) ** 1.4 + 2.5, mix(13, 26, s)]; return range(Math.ceil((half * 2) / w) + 1).map((i) => `M${n1(-half - w * (r % 2) * 0.5 + i * w)} ${n1(y + w * 0.22)}q${n1(w / 2)} ${n1(-w * 0.34)} ${n1(w)} 0`); }).join("")} fill="none" stroke="#8B8691" strokeWidth="1.3" />
    <path d={range(26).map((i) => oval(mix(-half, half, pick(i, "cobble")), -high * pick(i, "cobble-y") * 0.8 - 1, 2.6, 1.2)).join("")} fill="#E6E1DE" />
  </>
);

/* ------------------------------------------------------------------ InStep */
const STEEL = { body: "#C3CCDA", lit: "#F6F9FD", dark: "#7F8BA2" };
/** A wooden metronome with its front open: scale, steel rod with the sliding weight, winding key, brass plate. */
const Metronome: React.FC<{ x: number; tone: string; turn: number; weight: number; tick: number; wound: number }> = ({ x, tone, turn, weight, tick, wound }) => {
  const deg = (turn * 180) / Math.PI;
  return (
    <g transform={`translate(${n1(x)} 0)`}>
      <ellipse cx="3" cy="0.6" rx="34" ry="3.4" fill={INK} opacity="0.3" />
      {/* winding key on the shaded side: the spring drives it backwards */}
      <path d="M24 -22H31" stroke={INK} strokeWidth="4.4" /><ellipse cx="33" cy="-22" rx={n1(1.4 + 2.2 * Math.abs(Math.cos(wound)))} ry="6" fill={GOLD.body} stroke={INK} strokeWidth="1.7" />
      <path d="M-29 -3L-10.5 -101Q0 -106 10.5 -101L29 -3Z" fill={tone} stroke={INK} strokeWidth="2.6" />
      <path d="M12 -3L4.6 -103.4Q8 -103 10.5 -101L29 -3Z" fill={INK} opacity="0.22" /><path d="M-25.4 -7L-9 -98" stroke="#fff" strokeWidth="2.2" opacity="0.6" />
      <path d="M-18.6 -28L-7.4 -95H7.4L18.6 -28Z" fill="#3A2417" stroke={INK} strokeWidth="1.8" />
      <path d="M-8.4 -30L-4.6 -92H4.6L8.4 -30Z" fill="#FFF7DF" stroke={INK} strokeWidth="1.1" />
      <path d={range(11).map((i) => { const y = -86 + i * 5; const w = i % 2 ? 2.4 : 4; return `M${-w} ${y}h${w * 2}`; }).join("")} stroke={INK} strokeWidth="0.9" />
      <path d="M-32 -3H32V2H-32Z" fill={OAK.dark} stroke={INK} strokeWidth="2" /><path d="M-24 -24H24L25.8 -14H-25.8Z" fill="#fff" opacity="0.16" />
      <path d="M-10 -20H10V-10H-10Z" fill={GOLD.body} stroke={INK} strokeWidth="1.5" /><path d="M-7 -17H7M-7 -13.4H4" stroke={GOLD.dark} strokeWidth="1.3" />
      <g transform={`translate(0 -29) rotate(${n1(deg)})`}>
        <path d="M0 4V-83" stroke={INK} strokeWidth="4.2" /><path d="M0 4V-82" stroke={STEEL.lit} strokeWidth="1.9" />
        <path d={`M-8.4 ${n1(-weight - 5.5)}H8.4L6.2 ${n1(-weight + 6.5)}H-6.2Z`} fill={GOLD.body} stroke={INK} strokeWidth="2" /><path d={`M2.6 ${n1(-weight - 4.4)}H7L5.4 ${n1(-weight + 5.4)}H2.6Z`} fill={GOLD.dark} /><path d={`M-6 ${n1(-weight - 3)}L-4.8 ${n1(-weight + 4)}`} stroke={GOLD.lit} strokeWidth="1.6" />
        <circle cx="0" cy="-83" r="3.2" fill={tone} stroke={INK} strokeWidth="1.7" />
      </g>
      <circle cx="0" cy="-29" r="4" fill={STEEL.body} stroke={INK} strokeWidth="1.8" /><circle cx="0" cy="-29" r="1.2" fill={INK} />
      {tick > 0 && <path d="M-16 -112l-4 -5M0 -115v-6M16 -112l4 -5" stroke={tone} strokeWidth="2.6" opacity={tick.toFixed(3)} />}
    </g>
  );
};
/** A tin that rolls under the board, seen from its end. */
const RollingTin: React.FC<{ x: number; y: number; r: number; turn: number }> = ({ x, y, r, turn }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})`}>
    <circle r={r} fill={COLORS.red} stroke={INK} strokeWidth="2.4" /><circle r={n1(r * 0.76)} fill={STEEL.body} stroke={INK} strokeWidth="1.4" /><circle r={n1(r * 0.52)} fill="none" stroke={STEEL.dark} strokeWidth="1.1" />
    <path d={`M0 ${n1(-r * 0.12)}a2 2 0 1 0 0.1 0M0 ${n1(-r * 0.12)}V${n1(-r * 0.56)}`} fill="none" stroke={INK} strokeWidth="1.7" /><path d={`M${n1(-r * 0.6)} ${n1(-r * 0.3)}A${n1(r * 0.68)} ${n1(r * 0.68)} 0 0 1 ${n1(-r * 0.2)} ${n1(-r * 0.64)}`} fill="none" stroke="#fff" strokeWidth="1.6" />
  </g>
);
/** Mug on the moving board: the coffee leans against every push. */
const Mug: React.FC<{ x: number; tilt: number }> = ({ x, tilt }) => (
  <g transform={`translate(${n1(x)} 0)`}>
    <path d="M13 -24Q25 -25 24 -15Q23 -6 12 -8" fill="none" stroke={INK} strokeWidth="6" /><path d="M13 -24Q25 -25 24 -15Q23 -6 12 -8" fill="none" stroke={COLORS.blue} strokeWidth="2.6" />
    <path d="M-15 -30L-13 -3Q0 2 13 -3L15 -30Z" fill={COLORS.blue} stroke={INK} strokeWidth="2.4" /><path d="M5 -28L4 -1Q9 -1.6 12 -3L14 -28Z" fill={COLORS.blueDeep} /><path d="M-11 -24L-10 -8" stroke="#fff" strokeWidth="2.2" opacity="0.7" />
    <ellipse cy="-30" rx="15" ry="4.2" fill="#EAF1FC" stroke={INK} strokeWidth="2.2" /><ellipse cy="-29.4" rx="12.4" ry="3" fill="#6B3F22" transform={`rotate(${n1(tilt)} 0 -29.4)`} />
  </g>
);
const Books: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${n1(x)} 0)`}>
    {[[-30, 0, 58, "#22A05A"], [-26, -9, 52, COLORS.yellow], [-31, -18, 55, COLORS.red]].map(([bx, by, w, tone], i) => <g key={i}><path d={box(bx as number, (by as number) - 9, w as number, 9)} fill={tone as string} stroke={INK} strokeWidth="2" /><path d={box((bx as number) + (w as number) - 7, (by as number) - 7, 6, 5)} fill="#FFFDF6" stroke={INK} strokeWidth="1.1" /><path d={`M${(bx as number) + 5} ${(by as number) - 6.6}h${(w as number) * 0.5}`} stroke="#fff" strokeWidth="1.5" opacity="0.6" /></g>)}
  </g>
);

/**
 * "Find your team's rhythm": metronomes start one after the other, each in its own beat, on a board that can roll. Each one
 * writes its swing as a line that runs past the words and round the object: first a tangle, then one clean braid.
 */
export const InStep: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const corner = floor.edge - floor.words - 8;
  // a wide picture has three in each corner, or two larger ones beside a long headline
  const perSide = corner / 200 > 0.62 ? 3 : 2;
  const count = isShort ? 5 : perSide * 2;
  const run = runOf(count);
  const k = isShort ? Math.min(1, (floor.high - 8) / 158) : Math.min(0.92, Math.max(0.5, corner / (2 + 66 * perSide)));
  const places = isShort ? range(5).map((i) => (i - 2) * 68 * k) : [-1, 1].flatMap((side) => range(perSide).map((i) => side * (floor.edge - 36 * k - (side < 0 ? i : perSide - 1 - i) * 66 * k)));
  const push = valueAt(run.board, t);
  const shift = push * 2.1 * k * ramp(t, FREED[0], FREED[0] + 20);
  const tinR = 8.5 * k + 1;
  const deck = -9 - tinR * 2 - 9 * k; // upper side of the board
  const half = isShort ? places[4] + 38 * k : floor.half - 4;
  const comes = EASE.out(ramp(t, 0, 26));
  const onBoard = ([x, y]: Spot): Spot => [(floor.x + x * floor.k - board.x) / board.k, (floor.y + y * floor.k - board.y) / board.k];
  const starts = [-1, 1].map((side) => onBoard([isShort ? side * places[4] : side * (floor.edge - (3 + 33 * perSide) * k), deck - 118 * k]));
  const ways = [-1, 1].map((side, i) => wayOf(page, side, starts[i]));
  // on a wide picture each stream takes the lines of its own side: the others would have to cross the words
  const strands = range(count).flatMap((i) => ways.filter((_, side) => isShort || (i < perSide) === (side === 0)).map((way) => strandAt(way, { angles: run.angles[i], freed: FREED[i], lane: isShort ? i - 2 : (i < perSide ? 1 : -1) * ((i % perSide) - (perSide - 1) / 2), from: onBoard([places[i], 0])[0], t }).map(({ points, shown }, n) => ({ tone: TONES[i], d: wire(points), shown, n }))));
  const tips = Math.max(0, ...strands.flat().map(({ n }) => n));
  const together = togetherAt(run);
  const beat = together.filter((at) => at <= t).pop();
  const calm = soft(t, together[0] ?? 999, (together[0] ?? 999) + 90);
  const bars = together.flatMap((at) => ways.flatMap((way) => { const spot = onWay(way, (t - at) * FLOW); const next = onWay(way, (t - at) * FLOW + 2); return spot && next && (t - at) * FLOW > 74 ? [{ spot, turn: (Math.atan2(next[1] - spot[1], next[0] - spot[0]) * 180) / Math.PI, far: (t - at) * FLOW, left: way[way.length - 1].far - (t - at) * FLOW }] : []; }));
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFD35E" stopOpacity="0.8" /><stop offset="0.6" stopColor="#FFE08A" stopOpacity="0.35" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient></defs>
      <g transform={placeOf(board)}>
        <ellipse cx="100" cy="95" rx={n1(150 * calm)} ry={n1(106 * calm)} fill={`url(#${id}glow)`} />
        {/* what is written, then the tips of the lines, which fade away */}
        {range(tips + 1).map((n) => { const pieces = strands.flat().filter((q) => q.n === n); return <g key={n} opacity={n ? pieces[0].shown.toFixed(3) : 1} strokeLinecap={n ? "butt" : undefined}>{[2.8, 0].map((edge2) => pieces.map(({ d, tone }, i) => <path key={`${edge2}${i}`} d={d} fill="none" stroke={edge2 ? INK : tone} strokeWidth={LANE + 0.1 + edge2} />))}</g>; })}
        {bars.map(({ spot, turn, far, left }, i) => <g key={i} transform={`translate(${n1(spot[0])} ${n1(spot[1])}) rotate(${n1(turn)}) scale(${(soft(far, 74, 120) * soft(left, 4, 56)).toFixed(3)})`}><path d="M0 -11L5 0L0 11L-5 0Z" fill={COLORS.yellow} stroke={INK} strokeWidth="1.8" /><path d="M0 -7.6L-2.8 0H0Z" fill="#fff" /></g>)}
      </g>
      <g transform={`${placeOf(floor)} translate(0 ${n1((1 - comes) * 190)})`}>
        {/* the table */}
        <path d={box(-floor.half - 5, -10, floor.half * 2 + 10, 15)} fill={OAK.lit} stroke={INK} strokeWidth="2.4" /><path d={range(14).map((i) => `M${n1(mix(-floor.half, floor.half, pick(i, "table")))} ${n1(-8 + 7 * pick(i, "table-y"))}h${n1(20 + 40 * pick(i, "table-l"))}`).join("")} stroke={OAK.body} strokeWidth="1.3" />
        {[-1, 1].map((side) => { const x = side * half * 0.66 + shift / 2; return <g key={side}><ellipse cx={n1(x + 2)} cy="-8" rx={n1(tinR * 1.2)} ry="2" fill={INK} opacity="0.35" /><RollingTin x={x} y={-9 - tinR} r={tinR} turn={((shift / 2 / tinR) * 180) / Math.PI} /></g>; })}
        <g transform={`translate(${n1(shift)} ${n1(deck)})`}>
          <path d={box(-half, 0, half * 2, 9 * k)} fill={OAK.body} stroke={INK} strokeWidth="2.6" /><path d={`M${n1(-half + 3)} ${n1(2.2)}H${n1(half - 3)}`} stroke={OAK.lit} strokeWidth="1.8" /><path d={range(16).map((i) => `M${n1(mix(-half + 4, half - 30, pick(i, "deck")))} ${n1((4 + 3 * pick(i, "deck-y")) * k)}h${n1(8 + 18 * pick(i, "deck-l"))}`).join("")} stroke={OAK.dark} strokeWidth="1.1" />
          <g transform={`scale(${n2(k)})`}>
            {!isShort && <g transform={`scale(${n2(1.05 / k)})`}><Mug x={-floor.words * 0.5} tilt={push * 3.4} /><Books x={floor.words * 0.5} /></g>}
            {places.map((x, i) => {
              const last = run.ticks[i].filter((at) => at <= t && at > FREED[i]).pop();
              return <Metronome key={i} x={x / k} tone={TONES[i]} turn={valueAt(run.angles[i], t)} weight={50 + (i % 3) * 3} tick={last === undefined ? 0 : hump(Math.sqrt((t - last) / 17), 1)} wound={t / 40 + i} />;
            })}
          </g>
        </g>
        {beat !== undefined && calm > 0 && <path d={[-1, 1].map((side) => range(3).map((i) => { const r = half + 5 + i * 5; return `M${n1(side * r + shift)} ${n1(deck - 8 - i * 2)}q${side * 3} ${5 + i * 2} 0 ${10 + i * 4}`; }).join("")).join("")} fill="none" stroke={COLORS.red} strokeWidth="2.2" opacity={(isShort ? hump(Math.sqrt((t - beat) / 17), 1) : 0).toFixed(3)} />}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ WireSong */
const NAVY = { body: "#20376B", lit: "#4E79C7", dark: "#14244A" };
/** A barn swallow: blue-black back, rusty throat, white belly, two long tail streamers. */
const SwallowBird: React.FC<{ bird: Swallow; k: number }> = ({ bird: { x, y, turn, flap, look, sits, lift }, k }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(look * k)} ${n2(k)}) rotate(${n1(turn)})`}>
    {sits < 1 && (
      <g opacity={(1 - sits).toFixed(3)}>
        <path d={`M2 -1Q${n1(-3)} ${n1(-7 * flap - 2)} -13 ${n1(-15 * flap)}Q-2 ${n1(-6 * flap + 1)} 5 0.6Z`} fill={NAVY.dark} stroke={INK} strokeWidth="1.2" />
        <path d="M-6 0L-20 -5L-10.5 0L-20 4.6L-5 1.6Z" fill={NAVY.body} stroke={INK} strokeWidth="1.1" />
        <path d="M-8 0Q-2 -3.8 5 -3.2Q9 -3 10.6 -0.8Q7 2.6 1 2.8Q-5 2.6 -8 0Z" fill={NAVY.body} stroke={INK} strokeWidth="1.3" /><path d="M-6 1Q0 1.6 5.4 0.8Q3 2.4 0 2.4Q-4 2.2 -6 1Z" fill="#fff" /><path d="M5 0.9Q7 -1.4 10 -0.8Q8 1.4 4.6 1.9Z" fill="#C2451F" />
        <path d={`M3 -1Q${n1(1)} ${n1(-9 * flap - 2)} -9 ${n1(-19 * flap)}Q1 ${n1(-7 * flap + 1)} 6 0Z`} fill={NAVY.lit} stroke={INK} strokeWidth="1.2" />
      </g>
    )}
    {sits > 0 && (
      <g opacity={sits.toFixed(3)} transform={`translate(0 ${n1(-0.9 * lift)}) scale(1 ${n2(1 + 0.07 * lift)})`}>
        <path d="M-2.4 -2L-7.4 11.6L-4 3.4L-4.4 12L-0.6 -1Z" fill={NAVY.body} stroke={INK} strokeWidth="1.1" />
        <path d="M-1 0.6v1.6M1.8 0.4v1.6" stroke={INK} strokeWidth="1.5" />
        <path d="M-4 0Q-6.4 -7 -2.8 -12Q-1.6 -17 2.6 -17Q6.6 -17 6.9 -13.6Q6.8 -11 5.6 -9.6Q6.8 -4 2.6 0Q-1 1.5 -4 0Z" fill={NAVY.body} stroke={INK} strokeWidth="1.5" />
        <path d="M5.2 -9.4Q6.2 -4 2.4 -0.5Q0.4 0.5 -1.2 0Q2.6 -5 1.7 -9.2Z" fill="#fff" /><path d="M6.4 -13.2Q6.4 -10.6 5 -9.5Q3.4 -8.7 1.6 -9.6Q2.6 -12.4 6.4 -13.2Z" fill="#C2451F" />
        <path d="M-3.4 -10Q0.6 -8 0 -4Q-2 2.4 -7.4 5.4Q-6.4 -4 -3.4 -10Z" fill={NAVY.lit} stroke={INK} strokeWidth="1.1" /><path d="M-3 -7.6Q-1.8 -3 -5.2 2" fill="none" stroke={NAVY.dark} strokeWidth="0.9" />
        {lift > 0.01 ? <path d={`M6.4 -14.8L9.7 ${n1(-13.7 - 2.9 * lift)}L6.9 -13.6L9.7 ${n1(-13.7 + 2.1 * lift)}L6.6 -12.8Z`} fill="#F0A92A" stroke={INK} strokeWidth="0.9" /> : <path d="M6.6 -14.8L9.8 -13.7L6.8 -12.9Z" fill={INK} stroke={INK} strokeWidth="0.8" />}
        <circle cx="4.2" cy="-14.4" r="1.05" fill="#fff" /><circle cx="4.5" cy="-14.4" r="0.55" fill={INK} />
      </g>
    )}
  </g>
);
/** One note: tilted head, stem (up below the middle line, down above it), flag for the short ones. */
const notePath = (step: number, beats: number, k: number) => {
  const up = step < 4 ? -1 : 1;
  const r = 4.1 * k;
  const stem = up * 19 * k;
  const x = -up * r * 0.9;
  return { head: `M${n1(-r)} ${n1(r * 0.36)}C${n1(-r * 1.1)} ${n1(-r * 0.66)} ${n1(r * 0.5)} ${n1(-r * 1.1)} ${n1(r)} ${n1(-r * 0.36)}C${n1(r * 1.1)} ${n1(r * 0.66)} ${n1(-r * 0.5)} ${n1(r * 1.1)} ${n1(-r)} ${n1(r * 0.36)}Z`, stem: `M${n1(x)} 0V${n1(stem)}${beats < 1 ? `q${n1(6 * k)} ${n1(-up * 3 * k)} ${n1(5 * k)} ${n1(-up * 10 * k)}` : ""}`, isOpen: beats >= 2, dot: beats === 1.5 };
};
const Note: React.FC<{ at: Spot; i: number; k: number; turn?: number }> = ({ at, i, k, turn = 0 }) => {
  const { step, beats } = NOTES[i];
  const d = notePath(step, beats, k);
  const tone = NOTE_TONES[Math.min(4, Math.floor(step / 2))];
  return (
    <g transform={`translate(${n1(at[0])} ${n1(at[1])}) rotate(${n1(turn)})`}>
      <path d={d.stem} fill="none" stroke={INK} strokeWidth={n1(1.9 * k + 0.4)} />
      <path d={d.head} fill={d.isOpen ? "#fff" : tone} stroke={INK} strokeWidth={n1(1.3 * k)} />{d.isOpen && <path d={d.head} transform="scale(0.72)" fill="none" stroke={tone} strokeWidth={n1(2.4 * k)} />}
      {!d.isOpen && <path d={`M${n1(-2.2 * k)} ${n1(-0.4 * k)}Q${n1(-0.6 * k)} ${n1(-2.2 * k)} ${n1(1.4 * k)} ${n1(-2.1 * k)}`} fill="none" stroke="#fff" strokeWidth={n1(0.9 * k)} />}
      {d.dot && <circle cx={n1(8 * k)} cy="0" r={n1(1.3 * k)} fill={INK} />}
    </g>
  );
};
/** The treble clef as a coil of spare cable; `gap` = distance of the wires, its curl goes round the second wire. */
const CLEF = "M0.15 0.38C-0.5 0.36 -0.55 -0.5 0.1 -0.6C0.95 -0.7 1.2 0.4 0.62 0.85C0 1.35 -1.3 0.95 -1.28 -0.3C-1.24 -1.55 0.78 -2.1 0.78 -3.4C0.78 -4.3 0.2 -4.35 0 -3.6C-0.24 -2.7 0.5 1.1 0.5 2C0.5 2.95 -0.55 2.95 -0.62 2.2";
/** Telephone pole of tarred spruce with porcelain insulators, one for each wire. */
const WirePole: React.FC<{ x: number; top: number; foot: number; wires: number[]; side: number; k: number }> = ({ x, top, foot, wires, side, k }) => {
  const w = 8 * k;
  return (
    <>
      <ellipse cx={n1(x + 5 * k)} cy={n1(foot)} rx={n1(13 * k)} ry={n1(2.6 * k)} fill={INK} opacity="0.25" />
      <path d={poly([[x - w * 0.42, top], [x + w * 0.42, top], [x + w * 0.58, foot], [x - w * 0.58, foot]])} fill={OAK.dark} stroke={INK} strokeWidth="2.4" /><path d={poly([[x + w * 0.1, top + 1], [x + w * 0.34, top + 1], [x + w * 0.48, foot], [x + w * 0.14, foot]])} fill={OAK.deep} />
      <path d={range(9).map((i) => `M${n1(x - w * 0.25 + w * 0.3 * pick(i, "pole"))} ${n1(mix(top + 6, foot - 14, (i + 0.4 * pick(i, "pole-y")) / 9))}v${n1(6 + 9 * pick(i, "pole-l"))}`).join("")} stroke={OAK.lit} strokeWidth="1.1" />
      <path d={`M${n1(x - w * 0.7)} ${n1(top)}L${n1(x)} ${n1(top - 5 * k)}L${n1(x + w * 0.7)} ${n1(top)}Z`} fill="#8D97AA" stroke={INK} strokeWidth="1.8" />
      {wires.map((y) => (
        <g key={y} transform={`translate(${n1(x - side * w * 0.4)} ${n1(y)}) scale(${n2(-side * k)} ${n2(k)})`}><path d="M0 4.4H5.6V0.4" fill="none" stroke={INK} strokeWidth="2.6" /><path d="M2.4 0.6Q2.4 -3.6 5.6 -3.8Q8.8 -3.6 8.8 0.6L9.8 2.6H1.4Z" fill="#fff" stroke={INK} strokeWidth="1.4" /><path d="M7 -2.6L8.2 1.8" stroke="#B7C1D3" strokeWidth="1.3" /></g>
      ))}
    </>
  );
};
/** Meadow with hills, a village at the lake and flowers in front, which nod with the beat. */
const Meadow: React.FC<{ half: number; high: number; t: number; pulse: number; count: number }> = ({ half, high, t, pulse, count }) => {
  const lawn = (x: number) => -high * 0.56 + 3 * Math.sin(x / 58 + 1);
  const wind = (x: number) => 3.2 * Math.sin(t / 25 - x / 46) + 1.4 * Math.sin(t / 14 - x / 21);
  const flowers = flowersOf(half, count).map((f) => { const lean = wind(f.x) * (f.high / 30) + pulse * (f.x % 2 > 0 ? 1.6 : -1.6); return { ...f, hx: f.x + lean, hy: -5 - f.high * f.k * (high / 58) + 1.4 * pulse }; });
  const petals = (f: (typeof flowers)[number], n: number, far: number, r: number) => range(n).map((i) => { const a = (i / n) * Math.PI * 2 + f.x; return oval(f.hx + Math.cos(a) * far * f.k, f.hy + Math.sin(a) * far * 0.8 * f.k, r * f.k); }).join("");
  const of = (kind: number) => flowers.filter((f) => f.kind === kind);
  return (
    <>
      <path d={poly([[-half - 6, 2], ...range(41).map((n): Spot => { const x = mix(-half - 6, half + 6, n / 40); return [x, -high * 0.9 - high * 0.12 * Math.sin(x / 64) - high * 0.05 * Math.sin(x / 21)]; }), [half + 6, 2]])} fill="#B9D0EA" stroke="#7C98BF" strokeWidth="1.6" />
      <path d={box(-half - 6, -high * 0.76, half * 2 + 12, high * 0.76)} fill="#8CC6EE" stroke={INK} strokeWidth="1.8" /><path d={range(12).map((i) => `M${n1(mix(-half, half, pick(i, "lake")) + 5 * Math.sin(t / 34 + i))} ${n1(-high * mix(0.6, 0.73, pick(i, "lake-y")))}h${n1(8 + 18 * pick(i, "lake-l"))}`).join("")} stroke="#fff" strokeWidth="1.3" />
      <path d={range(7).map((i) => { const x = half * 0.18 + i * 9.4 - 30; const h = 5 + 3 * pick(i, "hut"); return box(x, -high * 0.76 - h, 8, h); }).join("")} fill="#FFF7E6" stroke={INK} strokeWidth="1.1" /><path d={range(7).map((i) => { const x = half * 0.18 + i * 9.4 - 30; const h = 5 + 3 * pick(i, "hut"); return `M${n1(x - 1)} ${n1(-high * 0.76 - h)}l5 -4.6l5 4.6Z`; }).join("") + `M${n1(half * 0.18 + 2)} ${n1(-high * 0.76 - 14)}l3.4 -11l3.4 11Z`} fill="#C65A3E" stroke={INK} strokeWidth="1.1" />
      <path d={poly([[-half - 6, 4], ...range(41).map((n): Spot => { const x = mix(-half - 6, half + 6, n / 40); return [x, lawn(x)]; }), [half + 6, 4]])} fill="#7DBB62" stroke={INK} strokeWidth="2.4" />
      <path d={poly([[-half - 6, 4], ...range(41).map((n): Spot => { const x = mix(-half - 6, half + 6, n / 40); return [x, lawn(x) * 0.55 - 2 * Math.sin(x / 33)]; }), [half + 6, 4]])} fill="#5FA34B" />
      <path d={range(Math.round(half / 2.6)).map((i) => { const x = mix(-half, half, (i + pick(i, "blade")) / Math.round(half / 2.6)); const h = mix(8, 17, pick(i, "blade-h")); return `M${n1(x)} 2Q${n1(x + wind(x) * 0.2)} ${n1(-h * 0.6)} ${n1(x + wind(x) + 3 * (pick(i, "blade-l") - 0.5))} ${n1(-h)}`; }).join("")} fill="none" stroke="#2F6B35" strokeWidth="1.9" />
      <path d={flowers.map((f) => `M${n1(f.x)} 2Q${n1(f.x)} ${n1(f.hy * 0.5)} ${n1(f.hx)} ${n1(f.hy)}M${n1(f.x)} ${n1(f.hy * 0.3)}q${n1(5 * f.k)} -1 ${n1(7 * f.k)} -5`).join("")} fill="none" stroke="#2F6B35" strokeWidth="2" />
      <path d={of(0).map((f) => petals(f, 5, 3.6, 4.2)).join("")} fill="#E5383B" stroke={INK} strokeWidth="1.3" /><path d={of(0).map((f) => oval(f.hx, f.hy, 2.6 * f.k, 2.2 * f.k)).join("")} fill="#2A2530" />
      <path d={of(1).map((f) => petals(f, 8, 5, 2.1)).join("")} fill="#fff" stroke={INK} strokeWidth="1.1" /><path d={of(1).map((f) => oval(f.hx, f.hy, 3.4 * f.k, 2.9 * f.k)).join("")} fill="#FFC53D" stroke={INK} strokeWidth="1.1" />
      <path d={of(2).map((f) => petals(f, 7, 4.2, 2.2)).join("")} fill="#3E6BE0" stroke={INK} strokeWidth="1.1" /><path d={of(2).map((f) => oval(f.hx, f.hy, 2.3 * f.k, 2 * f.k)).join("")} fill="#8A55D6" />
    </>
  );
};
/** Five lines round the object, half of the ring behind it and half in front, with the notes that have arrived. */
const StaffRing: React.FC<{ t: number; isFront: boolean }> = ({ t, isFront }) => {
  const grown = EASE.out(ramp(t, SINGS - 8, SINGS + 40));
  if (grown <= 0) return null;
  const drawn = EASE.inOut(ramp(t, SINGS - 8, SINGS + 62));
  // drawn from the left side both ways round
  const start = isFront ? Math.PI : -Math.PI;
  const lines = [0, 2, 4, 6, 8].map((step) => wire(range(29).map((n) => (n / 28) * drawn).map((s) => staffAt(start + (isFront ? -1 : 1) * Math.PI * s, step, t, grown)))).join("");
  return (
    <>
      <path d={lines} fill="none" stroke="#fff" strokeWidth="3.4" opacity={isFront ? 0.8 : 0} /><path d={lines} fill="none" stroke={isFront ? INK : "#6B7690"} strokeWidth={isFront ? 1.5 : 1.2} />
      {NOTES.map((note, i) => {
        const { since, rounds } = songAt(i, t);
        if (rounds < 1 || (rounds === 1 && since < RISES)) return null;
        const a = angleOf(i, t);
        if (Math.sin(a) >= 0 !== isFront) return null;
        const landed = rounds === 1 ? hump(since - RISES, 30) : hump(since, 30);
        return <Note key={i} at={staffAt(a, note.step, t, grown)} i={i} k={(1.06 + 0.24 * Math.sin(a)) * (1 + 0.3 * landed)} turn={6 * Math.cos(a)} />;
      })}
    </>
  );
};
const PageWires: React.FC<{ wires: Wires; isShort: boolean; t: number; grown: number }> = ({ wires, isShort, t, grown }) => {
  const d = range(5).map((line) => wire(range(33).map((n): Spot => { const x = mix(-wires.half, wires.half, (n / 32) * grown); return [x, wireAt(wires, isShort, line, x, t)]; }))).join("");
  return <><path d={d} fill="none" stroke={INK} strokeWidth={n1(1.9 * Math.sqrt(wires.k))} /><path d={d} transform="translate(0 -0.5)" fill="none" stroke="#7F8BA2" strokeWidth="0.6" /></>;
};

/**
 * "Write your own melody": swallows gather on five telephone wires and are the notes of a song; what they sing rises past the
 * words and settles on a staff that turns round the object. Goes on for ever.
 */
export const WireSong: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const { t, isOn, seen, isLite } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const wires = wiresOf(page);
  const comes = EASE.out(ramp(t, 0, 26));
  const high = isShort ? 60 : Math.min(56, floor.high - 8);
  const up = (i: number) => (1 - EASE.outBack(ramp(t, 4 + i * 5, 32 + i * 5))) * (high * 0.4 - wires.top + 40);
  const birds = NOTES.map((_, i) => swallowAt(wires, isShort, i, t));
  const pulse = Math.max(0, ...NOTES.map((_, i) => { const { since } = songAt(i, t); return since < 0 ? 0 : hump(Math.sqrt(since / 15), 1); }));
  const ends = range(5).map((line) => wires.top + (4 - line) * wires.gap);
  const onBoard = ([x, y]: Spot): Spot => [(floor.x + x * floor.k - board.x) / board.k, (floor.y + y * floor.k - board.y) / board.k];
  const foot = -high * 0.4;
  return (
    <Full opacity={seen}>
      <g transform={placeOf(floor)}>
        <g transform={`translate(0 ${n1((1 - comes) * 110)})`}><Meadow half={floor.half} high={high} t={t} pulse={pulse} count={isLite ? 9 : isShort ? 15 : 30} /></g>
      </g>
      <g transform={placeOf(floor)}>
        {[-1, 1].map((side, i) => <g key={side} transform={`translate(0 ${n1(up(i))})`}><WirePole x={side * (wires.half + 4)} top={wires.top - 12 * wires.k} foot={foot} wires={ends} side={side} k={isShort ? 1 : 1.35} /></g>)}
        {t > 28 && <PageWires wires={wires} isShort={isShort} t={t} grown={soft(t, 28, 60)} />}
        {t > 50 && <g transform={`translate(${n1(-wires.half + (isShort ? 26 : 40))} ${n1(wireAt(wires, isShort, 1, -wires.half + 15, t))}) scale(${n2(wires.gap)})`} fill="none" opacity={soft(t, 50, 62).toFixed(3)}><path d={CLEF} pathLength={1} strokeDasharray="1 1" strokeDashoffset={(1 - soft(t, 50, 92)).toFixed(4)} stroke={INK} strokeWidth="0.3" /></g>}
        {birds.map((bird, i) => bird && <SwallowBird key={i} bird={bird} k={wires.k} />)}
      </g>
      <g transform={placeOf(board)}>
        {!isLite && NOTES.map((_, i) => { const bird = birds[i]; const way = bird && riseAt(i, t, onBoard([bird.x + 9 * bird.look * wires.k, bird.y - 16 * wires.k]), page); if (!way) return null; const a = angleOf(i, t); const there = soft(way.k, 0.7, 1); return <Note key={i} at={way.at} i={i} k={mix(1.15 * soft(way.k, -0.12, 0.3), 1.06 + 0.24 * Math.sin(a), there)} turn={mix(16 * Math.sin(way.k * 9 + i), 6 * Math.cos(a), there)} />; })}
        <StaffRing t={t} isFront={false} />
      </g>
    </Full>
  );
};
/** The near half of the staff, in front of the object. */
export const WireSongFront: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isOn, seen } = useFx(fx);
  return isOn ? <OnObject size={size} opacity={seen}><StaffRing t={t} isFront /></OnObject> : null;
};

/* ------------------------------------------------------------------ SoundDesk */
const LED = ["#1F6FEB", "#22A05A", "#FFC53D", "#E5383B"];
const PANEL = { body: "#38435C", lit: "#5A6885", dark: "#232C40" };
/** Loudspeaker: wooden box with metal corners, horn, port and a cone that really goes in and out. */
const Speaker: React.FC<{ x: number; k: number; cone: number; hop: number; plant: boolean }> = ({ x, k, cone, hop, plant }) => {
  const r = 22;
  const out = 1 + 0.1 * cone;
  return (
    <g transform={`translate(${n1(x)} -3) scale(${n2(k)})`}>
      <ellipse cx="4" cy="0" rx="38" ry="4" fill={INK} opacity="0.28" />
      {/* what stands on it hops with the beat */}
      <ellipse cx="0" cy="-124.4" rx={n1(10 - hop * 0.3)} ry="1.8" fill={INK} opacity="0.4" />
      <g transform={`translate(0 ${n1(-125 - hop)}) rotate(${n1(hop * (plant ? 0.7 : -0.7))})`}>
        {plant ? (
          <>
            <path d="M-6 -12V-25Q-6 -31 0 -31Q6 -31 6 -25V-12Z" fill="#3E9B5B" stroke={INK} strokeWidth="2" /><path d="M6 -18H9.6Q12 -18 12 -21V-24.4M-6 -16H-9Q-11.4 -16 -11.4 -19V-21" fill="none" stroke={INK} strokeWidth="6" /><path d="M6 -18H9.6Q12 -18 12 -21V-24.4M-6 -16H-9Q-11.4 -16 -11.4 -19V-21" fill="none" stroke="#3E9B5B" strokeWidth="2.6" />
            <path d="M-2.4 -28V-13M2.4 -28V-13" stroke="#8FD6A2" strokeWidth="1.1" /><path d={oval(0, -31.6, 2.6, 2)} fill="#F27FA5" stroke={INK} strokeWidth="1.2" />
            <path d="M-9 -13H9L6.8 0H-6.8Z" fill="#D9743F" stroke={INK} strokeWidth="2" /><path d="M-10 -14.4H10V-10.6H-10Z" fill="#EE935F" stroke={INK} strokeWidth="1.6" />
          </>
        ) : (
          <><path d="M9 -13Q17 -14 16.4 -8Q15.6 -2.4 8.4 -3.6" fill="none" stroke={INK} strokeWidth="4.6" /><path d="M9 -13Q17 -14 16.4 -8Q15.6 -2.4 8.4 -3.6" fill="none" stroke={COLORS.yellow} strokeWidth="1.8" /><path d="M-9.6 -17L-8.4 -0.6H8.4L9.6 -17Z" fill={COLORS.yellow} stroke={INK} strokeWidth="2" /><ellipse cy="-17" rx="9.6" ry="2.6" fill="#6B3F22" stroke={INK} strokeWidth="1.7" /><path d="M-6 -12.6L-5.4 -4" stroke="#fff" strokeWidth="1.6" /></>
        )}
      </g>
      <path d="M-31 -124H31V-2H-31Z" fill={PANEL.dark} stroke={INK} strokeWidth="3" /><path d="M20 -122.6H29.6V-3.4H20Z" fill={INK} opacity="0.35" /><path d="M-28 -121V-6" stroke={PANEL.lit} strokeWidth="1.8" />
      <path d="M-31 -124H-20L-31 -113ZM31 -124H20L31 -113ZM-31 -2H-20L-31 -13ZM31 -2H20L31 -13Z" fill={STEEL.body} stroke={INK} strokeWidth="1.6" />
      <path d="M-20 -117H20V-91H-20Z" fill="#141A28" stroke={INK} strokeWidth="1.8" /><path d="M-17.6 -115L-6 -108V-100L-17.6 -93ZM17.6 -115L6 -108V-100L17.6 -93Z" fill={PANEL.body} /><path d="M-6 -108H6V-100H-6Z" fill="#05080F" /><path d="M-17 -115.4H17" stroke={PANEL.lit} strokeWidth="1.3" />
      <circle cy="-60" r={r + 4} fill={STEEL.body} stroke={INK} strokeWidth="2.2" />
      <path d={range(8).map((i) => { const a = (i * Math.PI) / 4 + 0.39; return oval((r + 1.9) * Math.cos(a), -60 + (r + 1.9) * Math.sin(a), 0.9); }).join("")} fill={INK} />
      <circle cy="-60" r={r} fill="#141A28" stroke={INK} strokeWidth="1.4" /><circle cy="-60" r={n1(r * 0.86 * (1 + 0.03 * cone))} fill="none" stroke={PANEL.lit} strokeWidth={n1(2.4 + 0.8 * cone)} />
      <circle cy="-60" r={n1(r * 0.74 * out)} fill={COLORS.red} stroke={INK} strokeWidth="1.5" />
      <path d={`M0 -60m${n1(-r * 0.52 * out)} ${n1(-r * 0.3 * out)}a${n1(r * 0.6 * out)} ${n1(r * 0.6 * out)} 0 0 1 ${n1(r * 0.5 * out)} ${n1(-r * 0.3 * out)}`} fill="none" stroke="#FF9C93" strokeWidth="2.2" />
      <circle cy="-60" r={n1(r * 0.31 * (1 + 0.24 * cone))} fill="#8E1A1C" stroke={INK} strokeWidth="1.5" /><circle cx={n1(-2.2 * out)} cy={n1(-62.4)} r="1.7" fill="#fff" opacity="0.85" />
      <path d="M-20 -22Q-20 -27 -15 -27H15Q20 -27 20 -22Q20 -17 15 -17H-15Q-20 -17 -20 -22Z" fill="#05080F" stroke={INK} strokeWidth="1.6" /><path d="M-9 -9.4H9" stroke={GOLD.body} strokeWidth="3" /><circle cx="22" cy="-9.4" r="1.8" fill="#7CF29A" />
    </g>
  );
};
/** The desk: needle meters and display on top, five channels with their names on tape, and the master fader. */
const Desk: React.FC<{ t: number }> = ({ t }) => {
  const needle = needleAt(t);
  const levels = levelsAt(t);
  const strips = [...CHANNELS.map((channel, i) => ({ name: channel.name as string, at: faderAt(i, t), level: levels[channel.band].level, tone: TONES[i] })), { name: "CHANCES", at: masterAt(t), level: Math.min(1, needle), tone: INK }];
  const pitch = 34;
  const left = -((strips.length - 1) * pitch) / 2;
  const slot = { top: -61, foot: -17 };
  const lamps = strips.flatMap(({ level }, i) => range(7).map((n) => ({ x: left + i * pitch + 11.4, y: slot.foot - 2 - n * 6.4, tone: n < 4 ? 1 : n < 6 ? 2 : 3, lit: soft(level * 7.4, n, n + 1) })));
  return (
    <>
      <ellipse cx="4" cy="-3" rx="116" ry="7" fill={INK} opacity="0.26" />
      {/* bridge with two needle meters and the display */}
      <path d="M-98 -112L-93 -152Q-92 -156 -88 -156H88Q92 -156 93 -152L98 -112Z" fill={PANEL.dark} stroke={INK} strokeWidth="3" /><path d="M-89 -153H89" stroke={PANEL.lit} strokeWidth="1.8" />
      {[-1, 1].map((side) => {
        const angle = -46 + 92 * Math.min(1.06, needle * (side < 0 ? 1 : 0.95));
        return (
          <g key={side} transform={`translate(${side * 62} -116)`}>
            <path d="M-25 -34H25V0H-25Z" fill="#FFF3CF" stroke={INK} strokeWidth="2.2" />
            <path d="M-17.3 -16.7A24 24 0 0 1 8.2 -24.6" transform="translate(0 2)" fill="none" stroke={INK} strokeWidth="1.5" /><path d="M8.2 -24.6A24 24 0 0 1 17.3 -16.7" transform="translate(0 2)" fill="none" stroke={COLORS.red} strokeWidth="3" />
            <path d={range(9).map((i) => { const a = ((-46 + i * 11.5) * Math.PI) / 180; return `M${n1(24 * Math.sin(a))} ${n1(2 - 24 * Math.cos(a))}L${n1((i % 2 ? 27 : 29) * Math.sin(a))} ${n1(2 - (i % 2 ? 27 : 29) * Math.cos(a))}`; }).join("")} stroke={INK} strokeWidth="1" />
            <text {...LETTERS} y="-7.4" fontSize="7" fill={INK}>VU</text>
            <path d={`M0 -1L${n1(27 * Math.sin((angle * Math.PI) / 180))} ${n1(-1 - 27 * Math.cos((angle * Math.PI) / 180))}`} stroke={INK} strokeWidth="1.5" /><path d="M-6 0A6 5 0 0 1 6 0Z" fill={INK} /><path d="M-22 -31L-10 -31L-20 -12Z" fill="#fff" opacity="0.6" />
          </g>
        );
      })}
      <path d="M-29 -148H29V-122H-29Z" fill="#0A1222" stroke={INK} strokeWidth="2" /><text {...LETTERS} y="-139.6" fontSize="7" fill="#8FB4F5">MASTER</text><text {...LETTERS} y="-126.2" fontSize="13" fill={COLORS.led}>{`${decibelsAt(t) > 0 ? "+" : ""}${decibelsAt(t)} dB`}</text>
      {/* sloping panel between its wooden cheeks */}
      <path d="M-98 -112H98L106 -8H-106Z" fill={PANEL.body} stroke={INK} strokeWidth="3" />
      <path d={range(strips.length - 1).map((i) => `M${n1((left + (i + 0.5) * pitch) * 0.985)} -110L${n1((left + (i + 0.5) * pitch) * 1.05)} -10`).join("")} stroke={PANEL.dark} strokeWidth="1.8" /><path d="M-96 -109.6H96" stroke={PANEL.lit} strokeWidth="1.6" />
      <path d="M-98 -113L-106 -115L-117 -4H-106ZM98 -113L106 -115L117 -4H106Z" fill={OAK.lit} stroke={INK} strokeWidth="2.4" /><path d="M-118 -8H118V0H-118Z" fill={OAK.body} stroke={INK} strokeWidth="2.6" /><path d="M-115 -5.6H115" stroke={OAK.lit} strokeWidth="1.6" />
      <path d={lamps.map(({ x, y }) => box(x - 2.6, y - 2.2, 5.2, 4.2)).join("")} fill="#141A28" />
      {[1, 2, 3].map((tone) => <path key={tone} d={lamps.filter((lamp) => lamp.lit > 0 && lamp.tone === tone).map(({ x, y, lit }) => box(x - 2.6, y + 2 - 4.2 * lit, 5.2, 4.2 * lit)).join("")} fill={LED[tone]} />)}
      {strips.map(({ name, at, level, tone }, i) => {
        const x = left + i * pitch;
        const y = mix(slot.foot, slot.top, at);
        const isMaster = i === strips.length - 1;

        return (
          <g key={name}>
            {[0, 1].map((n) => { const a = ((-135 + 270 * mix(0.2, 0.45 + 0.4 * pick(i * 2 + n, "knob"), isMaster ? 1 : ramp(at, 0.06, 0.6))) * Math.PI) / 180; const [kx, ky] = [x - 7.4 + n * 14.8, -101]; return <g key={n}><circle cx={n1(kx + 0.7)} cy={ky + 1.4} r="6" fill={INK} opacity="0.5" /><circle cx={n1(kx)} cy={ky} r="5.6" fill={n ? STEEL.body : tone === INK ? COLORS.red : tone} stroke={INK} strokeWidth="1.6" /><path d={`M${n1(kx)} ${ky}L${n1(kx + 4.8 * Math.sin(a))} ${n1(ky - 4.8 * Math.cos(a))}`} stroke={n ? INK : "#fff"} strokeWidth="1.7" /></g>; })}
            <path d={box(x - 12, -90.6, 24, 6)} fill={interpolateColors(at, [0.08, 0.4], ["#6B7690", "#7CF29A"])} stroke={INK} strokeWidth="1.5" />
            <path d={`M${n1(x - 15.6)} -81l1.4 2.6l-1.4 2.6l1.4 2.6l-1.4 2.6H${n1(x + 15.6)}l-1.4 -2.6l1.4 -2.6l-1.4 -2.6l1.4 -2.6Z`} fill="#FFFDF0" stroke={INK} strokeWidth="1.1" /><text {...LETTERS} x={n1(x)} y="-72.8" fontSize="8" fill={isMaster ? COLORS.red : INK}>{name}</text>
            <path d={range(9).map((n) => `M${n1(x - 13.6)} ${n1(mix(slot.foot, slot.top, n / 8))}h${n % 4 ? 3 : 5}`).join("")} stroke="#C3CCDA" strokeWidth="0.9" />
            <path d={`M${n1(x - 2)} ${slot.top - 4}V${slot.foot + 5}`} stroke="#05080F" strokeWidth="3.4" />
            <path d={box(x - 8.6, y - 3.4, 15, 11)} fill={INK} opacity="0.45" /><path d={box(x - 10, y - 5.6, 16, 11.2)} fill={isMaster ? COLORS.red : "#EEF2F8"} stroke={INK} strokeWidth="1.8" /><path d={box(x - 10, y + 1.8, 16, 3.6)} fill={INK} opacity="0.2" /><path d={`M${n1(x - 9)} ${n1(y)}h14`} stroke={isMaster ? "#fff" : tone} strokeWidth="2.2" />
            {level > 0.82 && isMaster && <path d={box(x - 12, -90.6, 24, 6)} fill={COLORS.red} opacity={soft(level, 0.82, 1).toFixed(3)} />}
          </g>
        );
      })}
    </>
  );
};
/** The equalizer behind the object: columns of glass blocks with a light top and a dark side, and falling caps. */
const Equalizer: React.FC<{ left: number; right: number; top: number; foot: number; t: number; up: number; count: number }> = ({ left, right, top, foot, t, up, count }) => {
  const pitch = (right - left) / count;
  const [w, block, rows] = [pitch * 0.8, (foot - top) / 19, 18];
  const levels = levelsAt(t);
  const columns = range(count).map((c) => { const at = (c / (count - 1)) * (BANDS - 1); const [a, b] = [levels[Math.floor(at)], levels[Math.min(BANDS - 1, Math.floor(at) + 1)]]; const k = at % 1; return { x: left + (c + 0.1) * pitch, level: mix(a.level, b.level, k), peak: mix(a.peak, b.peak, k) }; });
  const blocks = columns.flatMap(({ x, level }) => range(rows).filter((r) => r < up * rows).map((r) => ({ x, y: foot - (r + 1) * block, there: Math.min(1, up * rows - r), lit: soft(level * rows, r, r + 1), tone: r < 6 ? 0 : r < 11 ? 1 : r < 15 ? 2 : 3 })));
  const full = block * 0.74;
  return (
    <>
      <path d={blocks.map(({ x, y, there }) => box(x, y + full * (1 - there), w, full * there)).join("")} fill="#C9D2E3" opacity="0.4" />
      {LED.map((color, tone) => {
        // the glass fills up from below, so the light runs up and down without steps
        const lit = blocks.map((b) => ({ ...b, lit: Math.min(b.lit, b.there) })).filter((b) => b.lit > 0.004 && b.tone === tone).map((b) => ({ x: b.x, h: full * b.lit, y: b.y + full * (1 - b.lit), rim: 0.8 * soft(b.lit, 0, 0.3) }));
        return (
          <g key={color}>
            <path d={lit.map(({ x, y, h, rim }) => box(x - rim, y - rim, w + 2 * rim, h + 2 * rim)).join("")} fill={INK} /><path d={lit.map(({ x, y, h, rim }) => box(x + rim, y + rim, w - 2 * rim, Math.max(0.01, h - 2 * rim))).join("")} fill={color} />
            <path d={lit.map(({ x, y, h }) => box(x + w * 0.76, y + 0.8, w * 0.24 - 0.8, Math.max(0, h - 1.6))).join("")} fill={INK} opacity="0.25" />
            <path d={lit.filter(({ h }) => h > full * 0.4).map(({ x, y, h }) => `M${n1(x + 2)} ${n1(y + h * 0.3)}h${n1(w * 0.5 * soft(h, full * 0.4, full * 0.8))}`).join("")} stroke="#fff" strokeWidth="1.4" opacity="0.75" />
          </g>
        );
      })}
      {up > 0.8 && <path opacity={soft(up, 0.8, 1).toFixed(3)} d={columns.map(({ x, peak }) => box(x, Math.max(top, foot - peak * rows * block - block * 0.95), w, block * 0.34)).join("")} fill={INK} />}
    </>
  );
};

/**
 * "Turn up your chances": the faders of a mixing desk go up by themselves, each one wakes its part of an equalizer as high as
 * the page; the loudspeakers beside the desk pump, and what stands on them hops. In the end the master fader goes to the top.
 */
export const SoundDesk: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const { t, isOn, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const comes = EASE.out(ramp(t, 0, 28));
  const cone = coneAt(t);
  const corner = floor.edge - floor.words - 8;
  const k = isShort ? Math.min(1, (floor.high - 4) / 160) : Math.min(0.86, Math.max(0.5, corner / 240));
  const deskX = isShort ? 0 : floor.edge - 120 * k;
  const speakers = isShort ? [-148, 148] : [-floor.edge + 36 * k * 1.1, -floor.edge + 108 * k * 1.1];
  const [, stage] = page.toFloor([0, 203]);
  const [foot, top] = [189, Math.max(board.top + 8, -34)];
  const cables = isShort ? [-1, 1].map((side) => ({ side, from: [side * 148, -100] as Spot, x: side * (floor.edge - 9) })) : [-1, 1].map((side) => ({ side, from: [side < 0 ? speakers[0] : deskX + 60 * k, -90 * k] as Spot, x: side * (floor.edge - 9) }));
  const pulse = Math.max(0, cone);
  return (
    <Full opacity={seen}>
      <g transform={placeOf(floor)}>
        <g transform={`translate(0 ${n1((1 - comes) * 200)})`}>
          <path d={box(-floor.half - 5, -22, floor.half * 2 + 10, 28)} fill="#5B4A7A" stroke={INK} strokeWidth="2.4" /><path d={range(11).map((i) => `M${n1((i - 5) * floor.half * 0.17)} -22L${n1((i - 5) * floor.half * 0.24)} 4`).join("")} stroke="#44365F" strokeWidth="1.6" /><path d={`M${n1(-floor.half)} -19H${n1(floor.half)}`} stroke="#8B79B0" strokeWidth="1.6" />
        </g>
        {cables.map(({ side, from, x }) => {
          const d = `M${n1(from[0])} ${n1(from[1])}C${n1(from[0])} ${n1(from[1] - 60)} ${n1(x)} ${n1(from[1] - 24)} ${n1(x)} ${n1(from[1] - 80)}V${n1(stage)}`;
          const drawn = soft(t, 8, 46);
          return <g key={side} fill="none"><path d={d} pathLength={100} stroke={INK} strokeWidth="7" strokeDasharray="100 100" strokeDashoffset={n1(100 * (1 - drawn))} /><path d={d} pathLength={100} stroke={COLORS.blue} strokeWidth="3" strokeDasharray="100 100" strokeDashoffset={n1(100 * (1 - drawn))} />{drawn >= 1 && <path d={d} pathLength={100} stroke={COLORS.yellow} strokeWidth="3" strokeDasharray="5 20" strokeDashoffset={n1(-((t * 0.8) % 25))} opacity={n2(ramp(faderAt(0, t), 0.1, 0.5))} />}</g>;
        })}
        <g transform={`translate(0 ${n1((1 - comes) * 200)})`}>
          {speakers.map((x, i) => <Speaker key={i} x={x} k={isShort ? 1 : k * 1.1} cone={cone} hop={hopAt(t, i)} plant={i === 0} />)}
          <g transform={`translate(${n1(deskX)} 0) scale(${n2(k)})`}><Desk t={t} /></g>
        </g>
      </g>
      <g transform={placeOf(board)}>
        <Equalizer left={board.left + 2} right={board.right - 2} top={top} foot={foot} t={t} up={soft(t, 10, 60)} count={isShort ? 16 : 24} />
        <g transform={`translate(100 0) scale(${n2(EASE.out(ramp(t, 8, 32)))} 1) translate(-100 0)`}>
          <path d={box(board.left - 4, 189, board.right - board.left + 8, 14)} fill={PANEL.dark} stroke={INK} strokeWidth="2.6" /><path d={`M${n1(board.left)} 192H${n1(board.right)}`} stroke={PANEL.lit} strokeWidth="1.8" />
          {[0, 1].map((odd) => <path key={odd} d={range(Math.floor((board.right - board.left) / 12)).filter((i) => i % 2 === odd).map((i) => oval(board.left + 8 + i * 12, 198, 2.4)).join("")} fill={odd ? COLORS.yellow : "#fff"} opacity={n2(0.55 + 0.45 * Math.sin(t / 17 + odd * Math.PI))} />)}
        </g>
        <ellipse cx="100" cy="190.6" rx={n1(80 + 6 * pulse)} ry="3" fill={INK} opacity="0.4" />
      </g>
    </Full>
  );
};

/** Effects of pack 15: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack15 = { scene: { organStops: OrganStops, bellTower: BellTower, inStep: InStep, wireSong: WireSong, soundDesk: SoundDesk }, object: { wireSong: [WireSongFront, 2] } } satisfies Pack;
