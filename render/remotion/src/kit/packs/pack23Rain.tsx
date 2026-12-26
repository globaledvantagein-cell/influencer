import React, { useId, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { lookAt, type Plate, plateAt, stillAt, storyAt, swingAt, TIMES, type View, yawAt } from "./pack23Fall";
import { awayFromWords, between01, box, ellipse, fine, type Page, pageOf, poly, type Spot } from "./pack23Stage";
import { RayFan } from "./pack23Light";
import { HAZE, HOUSE_LONG, Lamp, Tree, useBackRow } from "./pack23Street";
import { blend, bump, soft } from "./softMotion";

/**
 * offerRain: letters and offers fall in slow motion on a market square. At the high point time almost stands still and the view turns more than
 * half round them; then one opens and shows what is in it, the others come down softly on the stones.
 */
type Kind = { paper: string; stamp: string; isSheet: boolean };
const kindOf = (seed: number): Kind => ({ paper: ["#FFFFFF", "#FFF1CF", "#DCE9FB", "#FFFFFF", "#F2D3A2", "#FFE08A"][seed % 6], stamp: ["#DD1F26", "#1F6FEB", "#22A05A"][seed % 3], isSheet: seed % 7 === 3 || seed % 7 === 5 });
type Letter = { seed: number; plate: Plate; seen: number; lift?: number };
/** One letter in the air or on the ground: outline, flap or address, a shade when it turns away from the light. */
const LetterArt: React.FC<{ letter: Letter; line: number }> = ({ letter: { seed, plate, seen }, line }) => {
  const { paper, stamp, isSheet } = kindOf(seed);
  const { put, isFront, k } = plate;
  const [w, h] = isSheet ? [0.47, 0.64] : [0.72, 0.5];
  const quad = (a0: number, b0: number, a1: number, b1: number) => poly([put(a0 * w, b0 * h), put(a1 * w, b0 * h), put(a1 * w, b1 * h), put(a0 * w, b1 * h)]);
  const way = (...points: Spot[]) => poly(points.map(([a, b]) => put(a * w, b * h)), true);
  const s = line * Math.min(1.5, k);
  const shade = blend(paper, "#8E9CC4", isFront ? 0 : 0.22);
  return (
    <g opacity={seen < 1 ? seen.toFixed(3) : undefined}>
      <path d={quad(-1, -1, 1, 1)} fill={shade} stroke={INK} strokeWidth={fine(s * 1.25)} />
      {isSheet ? (isFront && <><path d={quad(-0.82, -0.86, 0.82, -0.5)} fill={stamp} /><path d={way([-0.8, -0.2], [0.8, -0.2]) + way([-0.8, 0.1], [0.8, 0.1]) + way([-0.8, 0.4], [0.3, 0.4])} fill="none" stroke="#8791A6" strokeWidth={fine(s * 0.8)} /><path d={way([0.35, 0.62], [0.5, 0.78], [0.82, 0.4])} fill="none" stroke="#22A05A" strokeWidth={fine(s * 1.5)} /></>)
        : isFront ? <><path d={quad(0.52, -0.82, 0.86, -0.28)} fill={stamp} stroke={INK} strokeWidth={fine(s * 0.6)} /><path d={way([-0.2, 0.12], [0.5, 0.12]) + way([-0.2, 0.38], [0.62, 0.38]) + way([-0.2, 0.64], [0.3, 0.64]) + way([-0.86, -0.72], [-0.3, -0.72])} fill="none" stroke="#58627C" strokeWidth={fine(s * 0.85)} /></>
          : <><path d={way([-1, 1], [-0.12, 0.02], [0.12, 0.02], [1, 1])} fill="none" stroke={INK} strokeWidth={fine(s * 0.8)} /><path d={`${way([-1, -1], [0, 0.28], [1, -1])}Z`} fill={blend(shade, "#FFFFFF", 0.35)} stroke={INK} strokeWidth={fine(s)} /><path d={ellipse(...put(0, 0.12 * h), 3.4 * s)} fill={stamp} stroke={INK} strokeWidth={fine(s * 0.6)} /></>}
    </g>
  );
};
/** Where the letter has just been: the air it stirred up, only seen while time stands still. */
/** The part of a closed outline or of an open line that lies between two heights. A clipPath would do it too, but costs a second painting of the page. */
const between = (points: readonly Spot[], low: number, high: number, isOpen = false): Spot[] => [[low, 1], [high, -1]].reduce<Spot[]>((shape, [edge, way]) => shape.flatMap((q, i): Spot[] => {
  const p = shape[(i + shape.length - 1) % shape.length];
  const [isIn, wasIn] = [(q[1] - edge) * way >= 0, (p[1] - edge) * way >= 0];
  const cut: Spot[] = isIn !== wasIn && (i > 0 || !isOpen) ? [[p[0] + ((q[0] - p[0]) * (edge - p[1])) / (q[1] - p[1]), edge]] : [];
  return isIn ? [...cut, q] : cut;
}), [...points]);
const trailOf = (place: (s: number) => Plate, s: number, low: number, high: number) => { const points = range(9).map((i) => place(s - i * 1.7)); return [-0.55, 0.55].map((side) => { const line = between(points.map((p, i) => p.put(0, side * (1 - i / 14))), low, high, true); return line.length > 1 ? poly(line, true) : ""; }).join(""); };

/* ------------------------------------------------------------------ the upper half: letters round the object */
const NAME_FOOT = 122; // on 16:9 everything stays below the site name at the top right
export const LettersRound: React.FC<ObjectFx> = ({ size, room = 60, zone, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const isShort = H > W;
  const wide = zone?.object.size ?? size; // as large as it is on the page
  const half = (W / wide) * 100;
  const s = storyAt(t);
  const view: View = { yaw: yawAt(t), lens: 620, cx: 100, cy: 92, sink: 0.16 };
  const [top, foot] = [isShort ? 16 - room : Math.max(-66, zone ? ((NAME_FOOT * W) / 1920 - zone.object.y) / (wide / 200) : -20), isShort ? 204 : 196];
  const count = isShort ? 30 : 46;
  const reach = Math.min(half * 0.94, 330);
  const still = stillAt(t);
  const letters = range(count).flatMap((i) => {
    const size3 = between01(i, "us", 27, 40);
    const [a, r] = [between01(i, "ua", 0, 6.283), mix(112, Math.max(120, reach), between01(i, "ur"))];
    const { pace } = swingAt(i, 0);
    const long = foot - top + 90;
    const fallen = between01(i, "uy") * long + s * pace * size3 * 1.15;
    const round = Math.floor(fallen / long);
    // after the first rain fewer and fewer set off: it ends as a light one, and nothing disappears on its way
    const setOff = ((round - between01(i, "uy")) * long) / (pace * size3 * 1.15);
    if (i % 3 && round > 0 && setOff > storyAt(TIMES.wakes) + between01(i, "last", -14, 30)) return [];
    const place = (at: number) => {
      const w = swingAt(i, at);
      const head = between01(i, "uh", 0, 6.283);
      const y = top - 45 + (between01(i, "uy") * long + at * w.pace * size3 * 1.15) - round * long + w.y * size3 * 0.7;
      return plateAt(view, [Math.cos(a) * r + Math.cos(head) * w.x * size3 * 0.55, y - view.cy, Math.sin(a) * r + Math.sin(head) * w.x * size3 * 0.55], size3, head, w.tilt * 0.9, between01(i, "uo", -0.75, 0.75));
    };
    const plate = place(s);
    const radius = size3 * plate.k * 0.62;
    // thin air at the top and over the words: they come and go softly
    const visible = soft(plate.y, top + radius * 0.6, top + radius * 0.6 + 26) * (1 - soft(plate.y, foot - radius - 24, foot - radius * 0.7)) * (1 - soft(plate.near, 190, 300)) * soft(t, -2, 16);
    return visible > 0.01 ? [{ seed: i, plate, seen: visible, trail: still > 0.02 && visible > 0.4 ? trailOf(place, s, top + 5, foot) : "" }] : [];
  }).sort((p, q) => p.plate.near - q.plate.near);
  // the front ones pass before the object, but never many at once
  const back = letters.filter(({ plate }) => plate.near < 24);
  const front = letters.filter(({ plate }) => plate.near >= 24);
  const layer = (list: typeof letters) => <><path d={list.map((l) => l.trail).join("")} fill="none" stroke="#5B8DEF" strokeWidth="1.1" strokeDasharray="5 4" strokeOpacity={(still * 0.7).toFixed(3)} />{list.map((letter) => <LetterArt key={letter.seed} letter={letter} line={1.5} />)}</>;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>{layer(back)}</OnObject>
      <OnObject size={size} opacity={seen}>{layer(front)}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ the square below */
type Ground = { view: View; reach: number; scale: number; horizon: number };
/** On a Short a round square below the words; on 16:9 the object stands in the middle of a wide one. */
const groundOf = (page: Page, yaw: number): Ground => {
  const { w, h, isShort, text, object } = page;
  if (!isShort) { const y = object.y + object.size * 0.93; return { view: { yaw, lens: 5200, cx: w / 2, cy: y, sink: 0.055 }, reach: 760, scale: 0.72, horizon: y - 46 }; }
  const free = h - text.bottom;
  return { view: { yaw, lens: 2100, cx: w / 2, cy: h - free * 0.27, sink: 0.36 }, reach: 430, scale: Math.min(1.1, free / 540), horizon: h - free * 0.27 - 158 * Math.min(1.1, free / 540) };
};
const DOWN = 26; // letters that come down on the square
const LAST_YAW = 3.6; // where the view comes to rest: nothing lands between us and the letter that opens
const Square: React.FC<{ page: Page; ground: Ground; t: number }> = ({ page, ground: { view, horizon }, t }) => {
  const { w, h, isShort } = page;
  const rings = useMemo(() => range(isShort ? 9 : 10).map((ring) => { const count = 12 + ring * 7; const r = (isShort ? 92 : 170) + ring * (isShort ? 62 : 92); return { r, deep: isShort ? 26 : 40, count, shift: (ring % 2) * 0.5 }; }), [isShort]);
  const front = isShort ? h + 40 : Math.min(page.text.top - 4, view.cy + 58);
  const tones = ["", "", ""];
  rings.forEach(({ r, deep, count, shift }, n) => range(count).forEach((i) => {
    const [a, b] = [((i + shift + 0.07) / count) * Math.PI * 2, ((i + shift + 0.93) / count) * Math.PI * 2];
    const at = (radius: number, angle: number): Spot => { const p = lookAt(view, [Math.cos(angle) * radius, 0, Math.sin(angle) * radius]); return [p.x, p.y]; };
    const [p, q, c, dd] = [at(r - deep, a), at(r - deep, b), at(r + deep, b), at(r + deep, a)];
    if (Math.max(p[0], q[0], c[0], dd[0]) < -10 || Math.min(p[0], q[0], c[0], dd[0]) > w + 10 || Math.min(p[1], q[1], c[1], dd[1]) > h + 10) return;
    const m = at(r + deep * 1.12, (a + b) / 2);
    const isCut = Math.min(p[1], q[1], c[1], dd[1]) < horizon || Math.max(p[1], q[1], c[1], dd[1], m[1]) > front;
    if (isCut) { const shape = between([p, q, ...range(6).map((j): Spot => { const v = j / 5; return [0, 1].map((o) => (1 - v) ** 2 * c[o] + 2 * v * (1 - v) * m[o] + v * v * dd[o]) as unknown as Spot; })], horizon, front); if (shape.length > 2) tones[(i * 5 + n * 3) % 3] += poly(shape); return; }
    tones[(i * 5 + n * 3) % 3] += `M${fine(p[0])} ${fine(p[1])}L${fine(q[0])} ${fine(q[1])}L${fine(c[0])} ${fine(c[1])}Q${fine(m[0])} ${fine(m[1])} ${fine(dd[0])} ${fine(dd[1])}Z`;
  }));
  const star = (inner: number, outer: number, turn: number) => poly(range(16).map((i): Spot => { const a = (i / 16) * Math.PI * 2 + turn; const p = lookAt(view, [Math.cos(a) * (i % 2 ? inner : outer), 0, Math.sin(a) * (i % 2 ? inner : outer)]); return [p.x, p.y]; }));
  const base = isShort ? 56 : 116;
  return (
    <g>
      <path d={isShort ? box(-20, horizon, w + 40, h - horizon + 40) : `M-20 ${fine(horizon)}H${w + 20}V${fine(front)}H-20Z`} fill="#CFC4D8" stroke={INK} strokeWidth="3.4" />
      {["#EDE3DC", "#DFD5DD", "#F6EFE8"].map((tone, n) => <path key={tone} d={tones[n]} fill={tone} stroke="#A598B4" strokeWidth="1.8" />)}
      <path d={star(base, base, 0)} fill="#F6EFE8" stroke="#8F81A3" strokeWidth="2.4" /><path d={star(base * 0.36, base * 0.94, 0)} fill="#1F6FEB" stroke={INK} strokeWidth="2.4" /><path d={star(base * 0.12, base * 0.3, 0.2)} fill="#FFC53D" stroke={INK} strokeWidth="1.8" />
      {!isShort && <path d={`M-20 ${fine(front)}H${w + 20}`} stroke={INK} strokeWidth="4" />}
      <path d={`M-20 ${fine(horizon)}H${w + 20}`} stroke="#8F81A3" strokeWidth="3" opacity={(0.8 + 0.2 * soft(t, 0, 20)).toFixed(2)} />
    </g>
  );
};

/** The letter that opens: envelope from behind, its flap turns up, the offer comes out and gets its ticks. Drawn 300 x 200 round 0 0. */
const OpenLetter: React.FC<{ t: number; tall: number }> = ({ t, tall }) => {
  const flap = soft(t, TIMES.opens, TIMES.opens + 26); // 0 closed, 1 open
  const out = soft(t, TIMES.letter, TIMES.letter + 38);
  const turn = Math.cos(flap * Math.PI);
  const rise = 26 - (tall - 10) * out;
  const tick = (i: number) => soft(t, TIMES.ticks + i * 13, TIMES.ticks + i * 13 + 18);
  const lid = <path d={`M-150 -96L-14 ${fine(-96 + 118 * turn)}Q0 ${fine(-96 + 130 * turn)} 14 ${fine(-96 + 118 * turn)}L150 -96Z`} fill={turn > 0 ? "#FFE08A" : "#E9B23C"} stroke={INK} strokeWidth="5.4" />;
  const seal = 1 - soft(t, TIMES.opens - 2, TIMES.opens + 12);
  return (
    <g>
      <path d="M-150 -92Q-150 -100 -142 -100H142Q150 -100 150 -92V92Q150 100 142 100H-142Q-150 100 -150 92Z" fill="#C98F22" stroke={INK} strokeWidth="6" />
      {turn <= 0 && lid}
      <g>
        <g transform={`translate(0 ${fine(rise)})`}>
          {/* its lower end stays behind the front of the envelope */}
          <path d={`M-126 -110Q-126 -118 -118 -118H118Q126 -118 126 -110V${fine(Math.min(110, 60 - rise))}H-126Z`} fill="#fff" stroke={INK} strokeWidth="5" /><path d="M-123.5 -110Q-123.5 -115.5 -118 -115.5H118Q123.5 -115.5 123.5 -110V-66H-123.5Z" fill="#1F6FEB" /><path d="M-123.5 -66H123.5" stroke={INK} strokeWidth="3.4" />
          <text x="-104" y="-76" fontFamily={FONT.display} fontWeight="700" fontSize="44" letterSpacing="2" fill="#fff">JOB</text><path d="M66 -100h38v28h-38ZM78 -100v-7h14v7M66 -88h38" fill="none" stroke="#fff" strokeWidth="4.4" />
          {["ENGLISH", "VISUM"].map((word, i) => <g key={word} transform={`translate(-104 ${-44 + i * 38})`}><path d={box(0, 0, 27, 27)} fill={blend("#F1F4FA", "#DDF5E6", tick(i))} stroke={INK} strokeWidth="3.6" /><path d="M5 13L12 21L28 -2" fill="none" stroke="#22A05A" strokeWidth="6" pathLength="1" strokeDasharray="1 2" strokeDashoffset={(1 - tick(i)).toFixed(3)} strokeOpacity={soft(tick(i), 0, 0.2).toFixed(3)} /><text x="42" y="25" fontFamily={FONT.display} fontWeight="700" fontSize="32" letterSpacing="1" fill={INK}>{word}</text></g>)}
          <g transform={`translate(82 -10) rotate(-12) scale(${mix(1.25, 1, tick(2)).toFixed(3)})`} opacity={soft(tick(2), 0, 0.6).toFixed(3)}><circle r="27" fill="#22A05A" stroke={INK} strokeWidth="4" /><circle r="21" fill="none" stroke="#fff" strokeWidth="1.8" strokeDasharray="3 3" /><path d="M-11 1L-3 9L12 -9" fill="none" stroke="#fff" strokeWidth="6" /></g>
          <path d="M-104 44H100M-104 62H40" stroke="#A8B1C2" strokeWidth="6" />
        </g>
      </g>
      <path d="M-150 -92L-18 14Q0 26 18 14L150 -92V92Q150 100 142 100H-142Q-150 100 -150 92Z" fill="#FFD25E" stroke={INK} strokeWidth="5.4" /><path d="M-146 97L-20 6M146 97L20 6" stroke={INK} strokeWidth="4" /><path d="M-138 -72L-22 20Q0 36 22 20L138 -72" fill="none" stroke="#FFF0BE" strokeWidth="4" />
      {turn > 0 && <>{lid}<g opacity={seal.toFixed(3)}><path d={range(12).map((i) => ellipse(Math.cos((i * Math.PI) / 6) * 16, 20 + Math.sin((i * Math.PI) / 6) * 16, 6)).join("") + ellipse(0, 20, 18)} fill="#DD1F26" stroke={INK} strokeWidth="3" /><path d={range(12).map((i) => ellipse(Math.cos((i * Math.PI) / 6) * 15, 20 + Math.sin((i * Math.PI) / 6) * 15, 6)).join("") + ellipse(0, 20, 18)} fill="#DD1F26" /><path d="M-7 20L-2 26L8 13" fill="none" stroke="#fff" strokeWidth="4" /></g></>}
    </g>
  );
};

export const OfferRain: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = `or${useId().replace(/\W/g, "")}`;
  const { t, W, H, u, isOn, seen } = useFx(fx, 24);
  const row = useBackRow();
  if (!isOn) return null;
  const page = pageOf(zone, W, H, u);
  const { w, h, isShort, text, object } = page;
  const yaw = yawAt(t);
  const ground = groundOf(page, yaw);
  const { view, reach, scale, horizon } = ground;
  const come = soft(t, 0, 24);
  const [s, still] = [storyAt(t), stillAt(t)];
  const size = (isShort ? 108 : 92) * scale;
  const ceiling = isShort ? text.bottom + 10 : 130;
  /** A letter on its way to its place on the square: `left` = ticks of the story until it lies there. */
  const letters = range(DOWN).flatMap((i) => {
    const isLate = i >= 18;
    const a = LAST_YAW + (isLate ? (i % 2) * Math.PI + between01(i, "la", -0.35, 0.35) : Math.PI / 2 + between01(i, "la", 0.72, 5.56));
    const r = Math.sqrt(between01(i, "lr", isLate ? 0.55 : 0.3, 1)) * reach * (isShort ? 0.92 : 1);
    const lands = i < 18 ? 46 + i * 2.2 + between01(i, "ll", 0, 5) : 96 + (i - 18) * 26;
    const head = between01(i, "lh", 0, 6.283);
    const place = (at: number) => {
      const left = lands - at;
      const w0 = swingAt(i + 11, lands - Math.max(0, left));
      // the last bit it slides on its own cushion of air: it slows down and lies flat
      const soften = 26;
      const way = left <= 0 ? 0 : left < soften ? (left * left) / (2 * soften) : left - soften / 2;
      const high = way * w0.pace * size * 1.15;
      const free = soft(left, 0, 34);
      return plateAt(view, [Math.cos(a) * r + Math.cos(head) * w0.x * size * 0.6 * free, -high - Math.max(0, i * 0.8 - 2) - Math.max(0, -w0.y) * size * 0.5 * free, Math.sin(a) * r + Math.sin(head) * w0.x * size * 0.6 * free], size, head, w0.tilt * 0.85 * free, between01(i, "lo", -0.6, 0.6) * free);
    };
    const plate = place(s);
    const radius = size * plate.k * 0.62;
    const visible = soft(plate.y, ceiling + radius * 0.5, ceiling + radius * 0.5 + 50) * (isShort ? soft(awayFromWords(page, plate.x, plate.y), radius * 0.6, radius * 0.6 + 34) : soft(awayFromWords(page, plate.x, plate.y), 2, 20)) * soft(t, 0, 16);
    const floor = lookAt(view, [Math.cos(a) * r, 0, Math.sin(a) * r]);
    const high = Math.max(0, floor.y - plate.y);
    const shadow = visible > 0.01 && high < 260 ? { x: plate.x + high * 0.12, y: floor.y + 5, r: radius * (0.95 + high / 420), o: visible * (0.3 - 0.24 * Math.min(1, high / 240)) } : undefined;
    return visible > 0.01 ? [{ seed: i + 11, plate, seen: visible, isDown: s >= lands, high, shadow, trail: still > 0.02 && visible > 0.4 ? trailOf(place, s, ceiling + 6, (isShort ? h : text.top) - 6) : "" }] : [];
  }).sort((p, q) => Number(q.isDown) - Number(p.isDown) || p.plate.near - q.plate.near);
  // the one that opens comes down in the middle, held by nothing, and turns its back to us
  const near = soft(t, 60, TIMES.opens);
  const bob = Math.sin(t / 31) * 5 * soft(t, 90, 150);
  const spread = isShort ? 0.94 * scale : 0.62;
  const free = isShort ? view.cy - 24 - text.bottom : 330;
  const tall = Math.min(158, Math.max(70, free / spread - 178)); // how far the sheet can come out below the words
  const hero = { x: isShort ? w / 2 : w * 0.835, y: isShort ? view.cy - 20 - 100 * spread * 0.98 : view.cy - 104 * spread };
  const spin = 0.9 * (1 - near) * Math.PI;
  const face = Math.cos(spin);
  const houses = ((-yaw * 640) % HOUSE_LONG) - HOUSE_LONG;
  const houseScale = isShort ? Math.min(0.78, (horizon - text.bottom - 14) / 330) : Math.min(1, (horizon - NAME_FOOT) / 330);
  // lamps and trees stand round the square: they show best how the view turns
  const posts = range(8).map((i) => { const a = (i * Math.PI) / 4 + 0.35; const far = isShort ? 600 : 940; const p = lookAt(view, [Math.cos(a) * far, 0, Math.sin(a) * far]); return { i, ...p }; }).filter(({ near: n, x }) => n < (isShort ? 60 : 260) && x > -120 && x < w + 120).sort((p, q) => p.near - q.near);
  const middle = `${((object.x + object.size / 2) * u).toFixed(0)}px ${((object.y + object.size * 0.5) * u).toFixed(0)}px`;
  const haze = isShort ? undefined : `radial-gradient(ellipse ${(object.size * 0.86 * u).toFixed(0)}px ${(object.size * 0.7 * u).toFixed(0)}px at ${middle}, rgba(0,0,0,0.12) 48%, #000 100%)`;
  const lit = soft(t, TIMES.letter - 6, TIMES.letter + 40);
  // behind the open letter; it ends below the words and above the front edge
  const glowY = hero.y - 60 * spread;
  const glowHigh = isShort ? Math.min(330 * spread, glowY - text.bottom - 4) : Math.min(330 * spread, text.top - 14 - glowY);
  return (
    <AbsoluteFill style={{ opacity: seen, pointerEvents: "none" }}>
      <AbsoluteFill style={{ opacity: come, maskImage: haze, WebkitMaskImage: haze }}>
        <Full>
          <defs>
            <linearGradient id={`${id}air`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#CFE0FB" stopOpacity="0" /><stop offset="1" stopColor="#FFE3C2" /></linearGradient>
          </defs>
          <g transform={`scale(${u.toFixed(4)})`}>
            <path d={box(-20, horizon - 270 * houseScale, w + 40, 270 * houseScale)} fill={`url(#${id}air)`} />
            {range(isShort ? 3 : 4).map((n) => { const x = houses * houseScale + n * HOUSE_LONG * houseScale; return x < w && x + HOUSE_LONG * houseScale > 0 && <g key={n} transform={`translate(${fine(x)} ${fine(horizon + 2)}) scale(${houseScale.toFixed(3)})`}><path d={row.ink} fill="none" stroke="#9C8FBE" strokeWidth="3.4" />{row.tones.map(({ tone, d }) => <path key={tone} d={d} fill={HAZE[tone]} />)}<path d={row.beams} fill="none" stroke="#B49DBE" strokeWidth="4" /><path d={row.panes} fill="#BFCDEB" /></g>; })}
            <Square page={page} ground={ground} t={t} />
            {posts.map(({ i, x, y, k, near: n }) => <g key={i} transform={`translate(${fine(x)} ${fine(y)}) scale(${((isShort ? 0.86 * scale : Math.min(1.05, (y - NAME_FOOT) / 248)) * k).toFixed(3)})`} opacity={(1 - soft(n, isShort ? 0 : 180, isShort ? 60 : 260)).toFixed(3)}>{i % 2 ? <Lamp x={0} /> : <Tree x={0} t={t} seed={i} />}</g>)}
          </g>
        </Full>
      </AbsoluteFill>
      <Full>
        <g transform={`scale(${u.toFixed(4)})`}>
          <RayFan id={id} at={[hero.x, glowY]} reach={[330 * spread, Math.max(150 * spread, glowHigh)]} count={12} seed="or" turn={t * 0.14} k={lit} tint="#FFD66B" />
          {letters.map(({ seed, shadow }) => shadow && <ellipse key={seed} cx={fine(shadow.x)} cy={fine(shadow.y)} rx={fine(shadow.r)} ry={fine(shadow.r * 0.36)} fill={INK} fillOpacity={shadow.o.toFixed(3)} />)}
          <path d={letters.map((l) => l.trail).join("")} fill="none" stroke="#5B8DEF" strokeWidth="3" strokeDasharray="13 10" strokeOpacity={(still * 0.65).toFixed(3)} />
          {letters.filter((l) => l.isDown || l.plate.near < 0).map((letter) => <LetterArt key={letter.seed} letter={letter} line={3.1} />)}
          <ellipse cx={fine(hero.x)} cy={fine(view.cy + (isShort ? 26 : 8))} rx={fine(150 * spread)} ry={fine(150 * spread * (isShort ? 0.2 : 0.09))} fill={INK} fillOpacity={(0.24 * near - bob * 0.004).toFixed(3)} />
          <g transform={`translate(${fine(hero.x)} ${fine(hero.y - (1 - near) * 60 + bob * near)}) rotate(${fine(-14 * (1 - near) + Math.sin(t / 43) * 1.2)}) scale(${(spread * mix(0.55, 1, near) * (Math.abs(face) < 0.04 ? 0.04 : Math.abs(face))).toFixed(4)} ${(spread * mix(0.55, 1, near)).toFixed(4)})`} opacity={soft(t, 58, 78).toFixed(3)}><OpenLetter t={t} tall={tall} /></g>
          {letters.filter((l) => !l.isDown && l.plate.near >= 0).map((letter) => <LetterArt key={letter.seed} letter={{ ...letter, seen: letter.seen * (1 - 0.75 * near * soft(letter.high, 20, 90) * bump(letter.plate.x, hero.x - 260 * spread, hero.x + 260 * spread)) }} line={3.1} />)}
        </g>
      </Full>
    </AbsoluteFill>
  );
};
