import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import { FONT } from "../theme";
import type { SceneZone } from "../textZone";
import type { Pack } from "./pack";
import { ARCH, brickAt, centringAt, COURSE, crumbsAt, DONE_AT, type Flight, flightsOf, type Flying, GROUND, KEYSTONE_AT, LAMPS_AT, lineAt, LONG, OPENS_AT, pileAt, puffsAt, sparrowAt, trowelAt, type Yard } from "./pack12Bricks";
import { CRATE, fallAt, FLOOR, HITS as FALL_HITS, type Hook, HOOKED, hookAt, LANDS, OPENS, type Reach, slamAt, strawAt, truckAt, yawAt } from "./pack12Crane";
import { BASE, BEAM, type Chute, DONE, FUNNEL, funnelsAt, HANGS, hoistAt, knocksAt, LEVEL, levelAt, LEVELS, rubbleAt, SHEET, sheetAt, sheetDustAt, thudsAt, TOWER } from "./pack12Scaffold";
import { AROUND, ballAt, dripsAt, fallingAt, FIELD, LANES, onOutline, outlineBetween, ROLLER, rollerAt, roofAt, SKIRT, smallRollerAt, spatterAt, STRIPE, stripeAt, strokesAt, TAPE, tapeAt, TIMES, type Tool, type Way } from "./pack12Paint";
import { blend, bump, nudge, rollOn, soft } from "./softMotion";
import { BLADE, bladeAt, bubbleAt, caseAt, chipsAt, type Course, type Desk, FLOOR_LINE, HEIGHT_LINE, LIMB, NOTE, onBlade, pencilAt, ruleAt, SHUTS, TIMES as TAPE_TIMES, WIDTH_LINE, writingAt, writtenAt } from "./pack12Tape";

/**
 * Building. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${fine(x)} ${fine(y)}h${fine(w)}v${fine(h)}h${fine(-w)}Z`;
type Spot = readonly [number, number];
const poly = (points: readonly Spot[], isOpen = false) => `M${points.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}${isOpen ? "" : "Z"}`;
/** Points of a part turned round its own middle. */
const turned = (points: readonly Spot[], x: number, y: number, turn: number, scale = 1): Spot[] => { const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale]; return points.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]); };
const rect = (w: number, h: number): Spot[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** Puffs that touch run together to one cloud with one outline. */
const Dust: React.FC<{ d: string; fill: string; line: string }> = ({ d, fill, line }) => <g opacity="0.92"><path d={d} fill={line} stroke={line} strokeWidth="2.4" /><path d={d} fill={fill} /></g>;

/**
 * The page in units of the object's board, and the building site: on a Short under the words (its unit is a 360th of the
 * page), on 16:9 beside the object, on the ground the object stands on.
 */
const siteOf = (zone: SceneZone | undefined, W: number, H: number, u: number) => {
  const isShort = H > W;
  const object = zone?.object ?? { x: W / 2 - 300 * u, y: H * 0.19, size: 600 * u };
  const text = zone?.text ?? { half: 440 * u, top: H * 0.53, bottom: H * 0.68 };
  const unit = object.size / 200;
  const half = W / 2 / unit;
  return {
    isShort, unit, left: 100 - half, right: 100 + half, foot: (H - object.y) / unit, half,
    words: { half: text.half / unit, top: (text.top - object.y) / unit, bottom: (text.bottom - object.y) / unit },
    room: isShort ? (object.y - 268 * u) / unit : 40, // free height above the board, up to the brand mark
    site: isShort ? (W / 360) / unit : 1.2,
    place: `translate(${fine(object.x)} ${fine(object.y)}) scale(${unit.toFixed(4)})`,
  };
};

/* ------------------------------------------------------------------ BrickAssemble */
const BRICKS = ["#CC5540", "#B94433", "#D87052", "#A83C33", "#C4624B", "#35534F", "#EBD6A8"];
const EDGE = { light: "#FFC7A6", dark: "#5E1E22", mortar: "#EFE5D3" };
const LAID: Omit<Flying, "x" | "y" | "turn"> = { scale: 1, state: "laid", age: 0 };
const bodyOf = (b: Flight, at: Flying, gap = 0.55): Spot[] => {
  if (b.kind === "ring" || b.kind === "keystone") {
    // a wedge: narrow end towards the middle of the arch; the keystone stands out at both ends
    const more = b.kind === "keystone" ? 4 : 0;
    const wide = (r: number) => (b.w / (ARCH.inner + ARCH.outer)) * r + (more ? 2.5 : -gap);
    return turned([[-wide(ARCH.outer + more), -b.h / 2 - more], [wide(ARCH.outer + more), -b.h / 2 - more], [wide(ARCH.inner - more), b.h / 2 + more], [-wide(ARCH.inner - more), b.h / 2 + more]], at.x, at.y, at.turn, at.scale);
  }
  return turned(rect(b.w - gap * 2, b.h - (b.kind === "coping" ? 0 : gap * 2)), at.x, at.y, at.turn, at.scale);
};
/** Many bricks as a few shared paths: one per colour, one for the edges in the light, one for those in the shade. */
const BrickLayer: React.FC<{ list: { b: Flight; at: Flying }[]; line: number }> = ({ list, line }) => {
  const shapes = list.map(({ b, at }) => ({ tone: b.kind === "keystone" ? 6 : b.tone, seed: b.seed, points: bodyOf(b, at), at }));
  // the edge that looks up catches the light, whichever way the brick is turned
  const edges = (isUp: boolean) => shapes.map(({ points }) => { const [x, y] = [0, 1].map((n) => points.reduce((sum, p) => sum + p[n], 0) / 4); return points.map((p, i) => [p, points[(i + 1) % 4]] as const).filter(([p, q]) => { const lean = ((p[1] + q[1]) / 2 - y) * 1.6 + ((p[0] + q[0]) / 2 - x) * 0.32; return isUp ? lean < -2.4 : lean > 2.4; }).map(([p, q]) => poly([p, q].map(([px, py]) => [mix(px, x, 0.1), mix(py, y, 0.24)] as const), true)).join(""); }).join("");
  return (
    <>
      {BRICKS.map((color, tone) => { const d = shapes.filter((s) => s.tone === tone).map((s) => poly(s.points)).join(""); return d && <path key={color} d={d} fill={color} stroke={INK} strokeWidth={line} />; })}
      <path d={edges(true)} fill="none" stroke={EDGE.light} strokeWidth="1.2" opacity="0.75" /><path d={edges(false)} fill="none" stroke={EDGE.dark} strokeWidth="1.3" opacity="0.6" />
      <path d={shapes.map(({ points: p, seed }) => range(3).map((i) => { const [k, q] = [pick(seed * 3 + i, "bpx"), pick(seed * 3 + i, "bpy") * 0.6 + 0.2]; return ellipse(mix(mix(p[0][0], p[1][0], k), mix(p[3][0], p[2][0], k), q), mix(mix(p[0][1], p[1][1], k), mix(p[3][1], p[2][1], k), q), 0.6, 0.45); }).join("")).join("")} fill={EDGE.dark} opacity="0.5" />
    </>
  );
};

/** One brick on its way, drawn by itself: it may pass in front of others. */
const FlyingBrick: React.FC<{ b: Flight; at: Flying; seen?: number }> = ({ b, at, seen = 1 }) => {
  const p = bodyOf(b, at);
  const inner = turned(p.map(([x, y]) => [x - at.x, y - at.y]), at.x, at.y, 0, 0.72);
  const lit = p.map((q, i) => (q[1] + p[(i + 1) % 4][1]) / 2).reduce((best, y, i, all) => (y < all[best] ? i : best), 0);
  const low = (lit + 2) % 4;
  return (
    <g fill="none" opacity={seen < 1 ? seen.toFixed(3) : undefined}>
      <path d={poly(p)} fill={BRICKS[b.kind === "keystone" ? 6 : b.tone]} stroke={INK} strokeWidth="2" />
      <path d={poly([inner[lit], inner[(lit + 1) % 4]], true)} stroke={EDGE.light} strokeWidth="1.6" opacity="0.85" /><path d={poly([inner[low], inner[(low + 1) % 4]], true)} stroke={EDGE.dark} strokeWidth="1.6" opacity="0.6" />
    </g>
  );
};

/** The wooden centring under the arch: ribs, king post, struts, props on wedges. Each half turns back at its jamb. */
const Centring: React.FC<{ t: number }> = ({ t }) => {
  const { sink, width, isThere } = centringAt(t);
  if (!isThere) return null;
  const { x, y, inner } = ARCH;
  const r = inner - 1;
  const arc = (radius: number) => range(13).map((i): Spot => { const a = (i / 12) * (Math.PI / 2); return [x - Math.cos(a) * radius, y - Math.sin(a) * radius]; });
  const beam = (a: Spot, b: Spot, w: number) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); return poly(turned(rect(long, w), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]))); };
  const at = (deg: number, radius: number): Spot => [x - Math.cos((deg * Math.PI) / 180) * radius, y - Math.sin((deg * Math.PI) / 180) * radius];
  return (
    <g>
      {[1, -1].map((side) => (
        // the left half is drawn; the right one is its mirror image
        <g key={side} transform={side > 0 ? undefined : `translate(${x * 2} 0) scale(-1 1)`}>
          <g transform={`translate(${fine(x - inner)} ${fine(sink)}) scale(${width.toFixed(3)} 1) translate(${fine(inner - x)} 0)`} stroke={INK} strokeWidth="1.6">
            <path d={beam([x - r + 10, y + 8], [x - r + 10, GROUND - 7], 7) + beam([x - 30, y + 8], [x - 30, GROUND - 7], 6)} fill="#C08A4E" />
            <path d={beam([x - 30, y + 2], at(62, r - 8), 4.5) + beam([x - 32, y + 2], at(24, r - 7), 4.5) + beam([x - 0.5, y + 4], [x - 0.5, y - r + 6], 6)} fill="#DDAA6A" />
            <path d={poly([...arc(r), ...arc(r - 8).reverse()])} fill="#E8BD80" />
            <path d={box(x - r - 0.5, y + 1, r + 0.5, 7.5)} fill="#D29C5A" />
            <path d={range(11).map((i) => { const [p, q] = [at(8 + i * 8, r), at(8 + i * 8, r - 8)]; return poly([p, q], true); }).join("")} strokeWidth="0.8" fill="none" />
            {/* nails, grain, folding wedges under the props */}
            <path d={`M${x - r + 5} ${y + 4}H${x - 42}M${x - 36} ${y + 6}H${x - 8}M${x - r + 11} ${y + 20}V${GROUND - 24}`} stroke="#8A5A2B" strokeWidth="0.8" fill="none" />
            <path d={[x - r + 10, x - 30].map((px) => ellipse(px - 1.6, y + 4.6, 0.9) + ellipse(px + 1.8, y + 5.4, 0.9)).join("")} fill={INK} stroke="none" />
            <path d={[x - r + 10, x - 30].map((px) => poly([[px - 9, GROUND - 7 + sink * 0.4], [px + 9, GROUND - 4 + sink * 0.2], [px + 9, GROUND - 1], [px - 9, GROUND - 1]])).join("")} fill="#F0CB92" />
          </g>
        </g>
      ))}
    </g>
  );
};

const Trowel: React.FC<{ x: number; y: number; turn: number; scale?: number; seen: number }> = ({ x, y, turn, scale = 1, seen }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)}) scale(${scale})`} stroke={INK} strokeWidth="1.6" opacity={seen.toFixed(3)}>
    <path d="M-20 1.5Q-14 -5 2 -4L4 0L2 3Q-12 4 -20 1.5Z" fill="#DCE5F2" /><path d="M-17 1.2Q-10 -2.6 1 -2.2" fill="none" stroke="#fff" strokeWidth="1.2" />
    <path d="M3 -0.6Q8 -1 8.5 -6" fill="none" strokeWidth="3.6" /><path d="M3 -0.6Q8 -1 8.5 -6" fill="none" stroke="#A9B8D3" strokeWidth="1.4" />
    <path d="M6 -6.5Q5.5 -9.5 9 -9.5H22Q26 -9 25.5 -6.5T21 -4H9Q6.2 -4 6 -6.5Z" fill="#D9772E" /><path d="M10 -8H21" fill="none" stroke="#FFC38A" strokeWidth="1.1" />
  </g>
);
/** An iron wall lantern; its light falls on the bricks behind it. */
const WallLantern: React.FC<{ x: number; y: number; lit: number; side: number; id: string }> = ({ x, y, lit, side, id }) => (
  <g transform={`translate(${fine(x)} ${fine(y)})`}>
    <circle r="46" cy="6" fill={`url(#${id}l)`} opacity={lit} />
    <g stroke={INK} strokeWidth="1.8">
      <path d={`M${side * 15} -20Q${side * 4} -26 0 -15M${side * 15} -9Q${side * 9} -10 ${side * 8} -18`} fill="none" strokeWidth="2.6" /><path d={box(side * 15 - 2, -25, 4, 21)} fill="#3A455E" />
      <path d="M-7 -8L0 -15L7 -8Z" fill="#3A455E" /><path d="M-6 -8H6L4.4 9H-4.4Z" fill={blend("#DDE7F5", "#FFD66B", lit)} />
      <path d="M0 6V1" strokeWidth="1.2" />{lit > 0 && <path d={`M0 3Q-3 0 0 ${fine(3 - 8 * lit)}Q3 0 0 3Z`} fill="#FFF6D8" stroke="#F08A24" strokeWidth="1" opacity={Math.min(1, lit * 3).toFixed(3)} />}
      <path d="M-6 -8L-3 9M6 -8L3 9" fill="none" strokeWidth="1" /><path d={box(-5.5, 9, 11, 2.6)} fill="#3A455E" />
    </g>
  </g>
);

/** Euro pallet, 120 units long at scale 1.. 64: three blocks, boards above and below, a strap lies on the ground. */
const Pallet: React.FC<{ x: number; y: number; scale: number }> = ({ x, y, scale }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${scale.toFixed(3)})`} stroke={INK} strokeWidth="1.6">
    <ellipse cx="4" cy="11" rx="42" ry="5" fill={INK} opacity="0.2" stroke="none" />
    <path d={box(-35, 7, 70, 3.4)} fill="#B9854C" /><path d={[-34, -6, 22].map((px) => box(px, 2.6, 12, 5)).join("")} fill="#9A6A38" /><path d={box(-36, 0, 72, 3.4)} fill="#E0B377" />
    <path d="M-30 1.6H-12M-6 1.8H14M20 1.6H31" stroke="#9A6A38" strokeWidth="0.8" fill="none" /><path d={[-31, -3, 25].map((px) => ellipse(px + 2, 5, 0.8)).join("")} fill={INK} stroke="none" />
  </g>
);
/** The drum of the mixer turns round its slanting axis: gear teeth, a dent and splashes of mortar wander across its front. */
const Mixer: React.FC<{ t: number }> = ({ t }) => {
  // when the work is done it runs out
  const out = Math.min(50, Math.max(0, t - 176));
  const turn = (Math.min(t, 176) + out - (out * out) / 100) * 0.06;
  const across = (x: number, r: number, phase: number) => { const a = turn + phase; return { x, y: r * Math.sin(a), seen: Math.cos(a) }; };
  return (
    <g stroke={INK} strokeWidth="2.2">
      <ellipse cx="2" cy="1" rx="50" ry="6.5" fill={INK} opacity="0.2" stroke="none" />
      <path d="M-34 0L-10 -48M34 -4L12 -48M-26 -14H28" fill="none" strokeWidth="6" /><path d="M-34 0L-10 -48M34 -4L12 -48M-26 -14H28" fill="none" stroke="#3E6FD0" strokeWidth="2.6" />
      <circle cx="29" cy="-9" r="9.5" fill="#26324E" /><circle cx="29" cy="-9" r="4.4" fill="#DCE5F2" /><path d="M29 -15V-3M23 -9H35" strokeWidth="1.2" />
      <g transform="translate(0 -55) rotate(-30)">
        <path d="M34 -15Q38 0 34 15L10 25Q-8 29 -24 17Q-31 0 -24 -17Q-8 -29 10 -25Z" fill="#F08A24" />
        <path d="M34 15L10 25Q-8 29 -24 17Q-27 11 -28 5Q-8 15 10 11L35 6Z" fill="#C25E12" stroke="none" />
        <path d="M-22 -14Q-8 -24 10 -20L30 -12" fill="none" stroke="#FFD09A" strokeWidth="2.6" />
        {[0, 2.1, 4.2].map((phase) => { const p = across(-9, 23, phase); return p.seen > 0 && <path key={phase} d={ellipse(p.x + phase * 3, p.y, 4.5, 3.4 * p.seen)} fill="#E6DAC4" strokeWidth="1.2" />; })}
        <path d="M8 -26Q14 0 8 26L12 25Q18 0 12 -25Z" fill="#26324E" strokeWidth="1.4" />
        <path d={range(18).map((i) => across(0, 25, (i / 18) * Math.PI * 2)).filter(({ seen }) => seen > 0.05).map(({ y, seen }) => `M${fine(8 + 5 * seen)} ${fine(y)}h4`).join("")} stroke="#DCE5F2" strokeWidth="1.4" />
        <path d={ellipse(34.5, 0, 5.5, 15)} fill="#4A2A1C" /><path d={`M30.4 ${fine(6 + Math.sin(turn) * 1.5)}Q34 ${fine(3 + Math.sin(turn * 2) * 2)} 38.6 ${fine(6 - Math.sin(turn) * 1.5)}Q37 14 34.5 14Q32 14 30.4 6Z`} fill="#CFC3AE" strokeWidth="1.2" />
        {range(3).map((i) => { const a = turn + i * 2.09; return Math.cos(a) < 0 && <path key={i} d={`M34.5 0L${fine(34.5 + 4 * Math.cos(a))} ${fine(12 * Math.sin(a))}`} strokeWidth="2.4" stroke="#8A4A1C" opacity={soft(-Math.cos(a), 0, 0.5).toFixed(3)} />; })}
      </g>
      <path d="M-22 -48H-3V-26H-22Z" fill="#2F6BD8" /><path d="M-19 -43H-7M-19 -39H-7M-19 -35H-7" strokeWidth="1.3" fill="none" /><path d="M-20 -46H-6" stroke="#A9C8FF" strokeWidth="1.4" fill="none" />
    </g>
  );
};
const Sacks: React.FC = () => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="2" cy="0" rx="34" ry="4.5" fill={INK} opacity="0.2" stroke="none" />
    {[[0, 0, 0], [3, -12, -2], [-2, -24, 1.5]].map(([x, y, turn], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <path d="M-28 -1Q-31 -6 -28 -12Q0 -15 28 -12Q31 -6 28 -1Q0 2 -28 -1Z" fill={i === 1 ? "#E6D3AE" : "#F1E3C6"} /><path d="M-28 -4Q0 -1 28 -4L28 -1Q0 2 -28 -1Z" fill="#C9B083" stroke="none" />
        <path d="M-23 -12.6V-0.8M23 -12.6V-0.8" strokeWidth="0.9" strokeDasharray="1.6 1.6" /><path d={box(-14, -10, 28, 6.6)} fill={i === 1 ? "#2F6BD8" : "#D5402F"} strokeWidth="1" />
        <text x="0" y="-4.9" fontFamily={FONT.display} fontWeight={700} fontSize="5.6" textAnchor="middle" fill="#fff" stroke="none">MÖRTEL</text>
      </g>
    ))}
  </g>
);
const Tub: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="2" cy="0" rx="26" ry="4" fill={INK} opacity="0.2" stroke="none" />
    <path d="M-24 -17L-19 0H19L24 -17Z" fill="#2B344B" /><path d="M-22 -14L-18 -2" stroke="#7485A8" strokeWidth="1.6" fill="none" />
    <path d={ellipse(0, -17, 25, 5)} fill="#3C4866" /><path d={`M-21 -17Q-12 ${fine(-25 + Math.sin(t / 9))} -2 -20Q9 -26 21 -17Q12 -13 0 -13T-21 -17Z`} fill="#D9CDB8" strokeWidth="1.2" /><path d="M-14 -19Q-8 -21 -3 -18M6 -20Q11 -21 15 -18" fill="none" stroke="#fff" strokeWidth="1.2" />
  </g>
);
const Sparrow: React.FC<{ t: number; seed: number }> = ({ t, seed }) => {
  const { x, y, air, isAway, beat, hop, way } = sparrowAt(t, seed);
  if (isAway) return null;
  return (
    <g transform={`translate(${fine(x)} ${fine(y - hop)}) scale(${way * 1.15} 1.15) rotate(${fine(-14 * air)})`} stroke={INK} strokeWidth="1.3">
      <path d={`M-1 -1.5V${fine(1.5 - 3 * air)}M1.6 -1.5V${fine(1.5 - 3 * air)}`} />
      <path d="M-5 -4L-12 -1.6L-11 -4.4L-5 -7Z" fill="#7A4B2A" /><path d="M-6 -5Q-5 -10 1 -9.6Q2 -13 5.6 -12.6Q9 -12 8.6 -8.6Q7 -1 0 -1Q-5 -1 -6 -5Z" fill="#B9794A" /><path d="M8.4 -8.6Q7 -1 0 -1Q3 -6 5 -7Z" fill="#F0E2CC" stroke="none" /><path d="M3 -12Q6 -14 8 -11.4Q5 -11 3 -12Z" fill="#7A4B2A" stroke="none" />
      <path d="M8.5 -10L11.6 -9L8.6 -8.2Z" fill="#F0A93A" strokeWidth="0.9" /><circle cx="6.4" cy="-10" r="0.8" fill={INK} stroke="none" />
      {/* one wing: folded on the back, or beating */}
      <path d={`M${fine(mix(-6, -3, air))} ${fine(mix(-4.4, -7, air))}Q${fine(mix(-3, -5, air))} ${fine(mix(-8.4, -7 - 7 * beat, air))} ${fine(mix(2.6, -6, air))} ${fine(mix(-7, -7 - 10 * beat, air))}Q${fine(mix(0, 1, air))} ${fine(mix(-3, -7.4 - 4 * beat, air))} ${fine(mix(-6, 4, air))} ${fine(mix(-4.4, -7.4, air))}Z`} fill="#7A4B2A" />
    </g>
  );
};
/** Pale stepped gables of the old town, on the line y = 0. */
const OldTown: React.FC = () => {
  const gable = (x: number, w: number, h: number) => { const s = w / 10; return `M${fine(x)} 0V${fine(-h * 0.62)}h${fine(s)}v${fine(-h * 0.13)}h${fine(s * 1.5)}v${fine(-h * 0.13)}h${fine(s * 1.5)}v${fine(-h * 0.12)}h${fine(s * 2)}v${fine(h * 0.12)}h${fine(s * 1.5)}v${fine(h * 0.13)}h${fine(s * 1.5)}v${fine(h * 0.13)}h${fine(s)}V0Z`; };
  const houses = [[-182, 40, 62], [-141, 34, 78], [-106, 44, 58], [-60, 36, 70], [-22, 48, 80], [28, 34, 60], [64, 42, 76], [108, 36, 62], [146, 42, 72]] as const;
  const windows = houses.flatMap(([x, w, h]) => range(3).flatMap((row) => range(row ? 3 : 1).map((c) => `M${fine(x + w / 2 + (row ? (c - 1) * w * 0.25 : 0) - 2.4)} ${fine(-h * 0.72 + row * h * 0.24 + 8)}v-5a2.4 2.4 0 0 1 4.8 0v5Z`)));
  return <><path d={houses.map(([x, w, h]) => gable(x, w, h)).join("")} fill="#D8D3EA" stroke="#8D88B5" strokeWidth="1.3" /><path d={windows.join("")} fill="#F4F1FB" stroke="#8D88B5" strokeWidth="0.9" /></>;
};
/** Low in the page: a yard before the old gables of the town. `high` = free height under the words. */
const Yard: React.FC<{ t: number; id: string; high: number }> = ({ t, id, high }) => {
  return (
    <g>
      <g transform={`translate(0 -80) scale(1 ${Math.min(1, (high - 92) / 84).toFixed(3)})`}><OldTown /></g>
      <path d="M-182 -84Q-90 -88 0 -85T182 -84V4H-182Z" fill={`url(#${id}g)`} stroke={INK} strokeWidth="2.2" />
      {/* the fence of the site stands on blocks of concrete */}
      <g fill="none" stroke="#7C88A8"><path d={range(4).map((i) => { const x = -172 + i * 88; return `M${x} -84V-112H${x + 82}V-84M${x} -98H${x + 82}`; }).join("")} strokeWidth="1.8" /><path d={range(4).map((i) => range(12).map((q) => `M${-172 + i * 88 + 6.3 * (q + 1)} -111V-85`).join("")).join("")} strokeWidth="0.6" /></g>
      <path d={range(5).map((i) => box(-182 + i * 88, -86, 16, 6)).join("")} fill="#AEB6C8" stroke={INK} strokeWidth="1.4" />
      {/* tracks, pebbles, planks to walk on */}
      <path d="M-182 -60Q-80 -70 20 -58T182 -62M-182 -53Q-80 -63 20 -51T182 -55" fill="none" stroke="#B98F55" strokeWidth="2.4" strokeDasharray="7 4" opacity="0.7" />
      <path d={range(46).map((i) => ellipse(mix(-178, 178, pick(i, "ybx")), mix(-78, 0, pick(i, "yby")), mix(1, 2.8, pick(i, "ybr")), mix(0.7, 1.7, pick(i, "ybr")))).join("")} fill="#C9A46A" stroke="#8F6B3A" strokeWidth="0.7" />
      <g stroke={INK} strokeWidth="1.6"><path d="M-104 -10L96 -16L98 -9L-102 -3Z" fill="#DDB27A" /><path d="M-90 -8L60 -13M-60 -5.6L84 -10.4" stroke="#9A6A38" strokeWidth="0.9" /></g>
      <g transform="translate(0 -30)"><ellipse cx="0" cy="0" rx="26" ry="4.6" fill="#9CB6DC" stroke={INK} strokeWidth="1.2" opacity={0.9} /><path d={`M-12 ${fine(-0.5 + Math.sin(t / 14) * 0.5)}Q-2 -2.4 8 -0.6`} stroke="#fff" strokeWidth="1.4" fill="none" /></g>
    </g>
  );
};

/** Bricks leap from their pallets past the words and build a stepped gable round the object; its arch rests on a wooden centring until the keystone sits. */
export const BrickAssemble: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const { isShort, left, right, foot, words, room, site, place, half } = siteOf(zone, W, H, u);
  const base = isShort ? foot - 40 * site : GROUND + 5 - 10 * site; // the boards of the pallets
  const from: Yard["from"] = isShort ? [left + 38 * site, right - 38 * site] : [left + 44 * site, right - 44 * site];
  const middle = (words.half - 6 + half) / 2;
  const yard: Yard = { from, fromY: base, scale: site, lane: isShort ? [100 - middle, 100 + middle] : null, words, ceiling: 9 - room };
  const [pulse, sunk] = isShort ? [1, (1 - soft(t, -4, 36)) * 150 * site] : [soft(t, 0, 22), 0]; // the yard comes up from below
  const bricks = flightsOf(yard).map((b) => { const at = brickAt(b, yard, t); return { b, at: at.state === "air" ? { ...at, y: at.y + sunk * (1 - ramp(at.age, 0, b.up)) } : at }; });
  const laid = bricks.filter(({ at }) => at.state === "laid");
  const air = bricks.filter(({ at }) => at.state === "air");
  const wall = laid.filter(({ b }) => b.kind === "brick");
  const ring = laid.filter(({ b }) => b.kind === "ring" || b.kind === "keystone");
  // the mortar and the outline of a fresh brick grow out from under it
  const cells = (list: typeof laid) => list.map(({ b, at }) => poly(bodyOf(b, at, at.age < 16 && at.age > 0 ? mix(3.4, -0.2, soft(at.age, 0, 16)) : -0.2))).join("");
  const isRingDone = t >= KEYSTONE_AT;
  const lit = soft(t, LAMPS_AT, LAMPS_AT + 30) * (0.94 + 0.06 * Math.sin(t / 13) * Math.sin(t / 19));
  const string = lineAt(t);
  const puffs = puffsAt(t);
  // the thickness of the wall, seen at the two jambs and under the arch
  const pierHeight = (side: number) => Math.max(0, ...wall.filter(({ b }) => b.side === side && b.y > ARCH.y).map(({ b, at }) => GROUND - b.y + COURSE / 2 - COURSE * (1 - soft(at.age, 0, 16))));
  const jamb = (side: number) => { const [a, b] = [100 + side * ARCH.inner, 100 + side * (ARCH.inner - ARCH.depth)]; const top = GROUND - pierHeight(side); return poly([[a, GROUND], [a, top], [b, Math.min(GROUND, top + Math.min(3, Math.max(0, top - ARCH.y)))], [b, GROUND]]); };
  const under = (from2: number, to: number) => { const arc = (r: number) => range(19).map((i): Spot => { const a = mix(from2, to, i / 18); return [ARCH.x + Math.sin(a) * r, ARCH.y - Math.cos(a) * r]; }); return poly([...arc(ARCH.inner), ...arc(ARCH.inner - ARCH.depth).reverse()]); };
  const inYard = (x: number, y: number, k: number, children: React.ReactNode) => <g transform={`translate(${fine(x)} ${fine(y + sunk)}) scale(${(site * k).toFixed(3)})`}>{children}</g>;
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}l`}><stop offset="0" stopColor="#FFCF5A" stopOpacity="0.85" /><stop offset="0.45" stopColor="#FFB23E" stopOpacity="0.4" /><stop offset="1" stopColor="#FFB23E" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EBD3A2" /><stop offset="1" stopColor="#D3AC6C" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.14" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#2A1038" stopOpacity="0.26" /></linearGradient>
      </defs>
      <g transform={place}>
        {isShort && <g transform={`translate(100 ${fine(foot + sunk)}) scale(${site.toFixed(3)})`}><Yard t={t} id={id} high={(foot - words.bottom) / site - 6} /></g>}
        {!isShort && [-1, 1].map((side) => <g key={side} opacity={pulse} transform={`translate(${fine(100 + side * (half * 0.74))} ${GROUND}) scale(${fine(site)})`}><OldTown /></g>)}
        {/* the ground under the wall: a kerb of long stones */}
        <g opacity={soft(t, 0, 22)}>
          <path d={box(left - 4, GROUND, half * 2 + 8, isShort ? 9 : 14)} fill="#C9CFDD" stroke={INK} strokeWidth="2.2" />
          <path d={range(Math.ceil((half * 2) / 38)).map((i) => `M${fine(left + 14 + i * 38)} ${GROUND + 1}v7`).join("")} stroke={INK} strokeWidth="1.2" /><path d={`M${fine(left)} ${GROUND + 2}H${fine(right)}`} stroke="#fff" strokeWidth="1.6" opacity="0.8" />
        </g>
        {/* daylight in the gateway */}
        <path d={under(-Math.PI / 2, Math.PI / 2)} fill="#8E3A33" stroke={INK} strokeWidth="1.4" opacity={soft(t, OPENS_AT - 10, OPENS_AT + 16)} />
        <Centring t={t} />
        <path d={jamb(-1)} fill="#7A2C2C" stroke={INK} strokeWidth="1.6" /><path d={jamb(1)} fill="#E08A6C" stroke={INK} strokeWidth="1.6" />
        <path d={[-1, 1].map((side) => range(Math.floor(pierHeight(side) / COURSE)).map((i) => `M${100 + side * ARCH.inner} ${GROUND - (i + 1) * COURSE}l${-side * ARCH.depth} 0`).join("")).join("")} stroke={INK} strokeWidth="0.9" opacity="0.7" />
        {/* the wall: outline and mortar first, then the bricks */}
        <path d={cells(wall)} fill={INK} stroke={INK} strokeWidth="5" /><path d={cells(wall)} fill={EDGE.mortar} stroke={EDGE.mortar} strokeWidth="0.6" />
        <BrickLayer list={wall} line={0.8} />
        {ring.length > 0 && <><path d={cells(ring)} fill={INK} stroke={INK} strokeWidth="4.4" /><path d={cells(ring)} fill={EDGE.mortar} /><BrickLayer list={ring.filter(({ b }) => b.kind === "ring")} line={0.8} /></>}
        <BrickLayer list={laid.filter(({ b }) => b.kind === "coping")} line={1.8} />
        {isRingDone && laid.filter(({ b }) => b.kind === "keystone").map(({ b, at }) => <Keystone key="k" b={b} at={at} />)}
        {!isLite && t > DONE_AT - 6 && <path d={cells([...wall, ...ring])} fill={`url(#${id}s)`} opacity={soft(t, DONE_AT - 6, DONE_AT + 24)} />}
        {[-1, 1].map((side) => t > KEYSTONE_AT - 24 && <g key={side} opacity={soft(t, KEYSTONE_AT - 24, KEYSTONE_AT)}><WallLantern x={100 + side * 126} y={126} side={side} lit={lit} id={id} /></g>)}
        {t > DONE_AT - 4 && <StreetSign x={100 + 133} y={164} drop={soft(t, DONE_AT - 4, DONE_AT + 20)} turn={24 * (1 - soft(t, DONE_AT + 10, DONE_AT + 44))} />}
        {string !== null && <g opacity={string.seen.toFixed(3)}><path d={`M${fine(Math.max(left, 100 - 176))} ${fine(string.y)}H${fine(Math.min(right, 100 + 176))}`} stroke="#fff" strokeWidth="2.6" /><path d={`M${fine(Math.max(left, 100 - 176))} ${fine(string.y)}H${fine(Math.min(right, 100 + 176))}`} stroke="#D5241F" strokeWidth="1.2" /></g>}
        {[-1, 1].map((side) => { const at = trowelAt(t, side as -1 | 1); return at && <Trowel key={side} seen={at.seen} x={at.x} y={at.y} turn={side < 0 ? at.tilt - 14 : at.tilt - 6} scale={1.05} />; })}
        <Dust d={puffs.map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#F3E7D2" line="#A98B66" />
        <path d={crumbsAt(t).map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#8E3A33" stroke={INK} strokeWidth="0.5" />
        {/* the yard: pallets at both edges, the mixer and its helpers between them */}
        <g opacity={pulse}>
          {inYard(isShort ? 100 - 34 * site : left + 142 * site, isShort ? foot - 34 * site : GROUND + 4, isShort ? 1.1 : 1, <Mixer t={t} />)}
          {inYard(isShort ? 100 + 44 * site : right - 142 * site, isShort ? foot - 40 * site : GROUND + 4, 1, <Sacks />)}
          {isShort && inYard(100 + 26 * site, foot - 14 * site, 1, <Tub t={t} />)}
        </g>
        {!isLite && isShort && [[-96, -112], [64, -112], [16, -91]].map(([x, y], i) => <g key={x} opacity={pulse}>{inYard(100 + x * site, foot + y * site, 1, <Sparrow t={t} seed={i} />)}</g>)}
        {from.map((x, i) => {
          const side = i ? 1 : -1;
          const pile = pileAt(yard, t, side).map(({ column, row, n, tone }) => ({ b: { x: 0, y: 0, w: LONG, h: COURSE, turn: 0, kind: "brick" as const, tone, side: side as -1 | 1, land: 0, seed: 700 + n + i * 50, pair: 0, half: 0 as const, start: 0, up: 0, peak: 0, fromX: 0, fromY: 0, order: n, lane: 0 }, at: { ...LAID, x: x + (column - 0.5) * LONG * site, y: base + sunk - (row + 0.5) * COURSE * site, turn: 0, scale: site } }));
          return <g key={x} opacity={pulse}><Pallet x={x} y={base + sunk} scale={site} /><path d={cells(pile)} fill="none" stroke={INK} strokeWidth="4" /><BrickLayer list={pile} line={1.4} /></g>;
        })}
        {/* a fresh brick keeps its strong outline for a moment, then it is one of the wall */}
        {laid.filter(({ at }) => at.age < 18).map((one) => <FlyingBrick key={one.b.seed} {...one} seen={1 - soft(one.at.age, 1, 18)} />)}
        {air.map((one) => <FlyingBrick key={one.b.seed} {...one} />)}
      </g>
    </Full>
  );
};
/** The last stone of the arch: pale sandstone with a star. */
const Keystone: React.FC<{ b: Flight; at: Flying }> = ({ b, at }) => (
  <g>
    <path d={poly(bodyOf(b, at))} fill="#F1DDAF" stroke={INK} strokeWidth="2.4" />
    <path d={poly(turned([[5, -11], [7.4, -11], [5.6, 11], [3.4, 11]], at.x, at.y, 0))} fill="#C9A86C" />
    <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 2.3 : 5.4; return `${i ? "L" : "M"}${fine(at.x + Math.cos(a) * r)} ${fine(at.y - 1 + Math.sin(a) * r)}`; }).join("") + "Z"} fill="#FFC53D" stroke={INK} strokeWidth="1.3" />
  </g>
);
/** A blue enamel street sign: it hangs on its first screw and is turned level before the second one holds it. */
const StreetSign: React.FC<{ x: number; y: number; drop: number; turn: number }> = ({ x, y, drop, turn }) => (
  <g transform={`translate(${x - 26} ${y - 5}) rotate(${fine(turn)}) scale(${mix(0.7, 1, drop).toFixed(4)})`} opacity={drop}>
    <path d="M-4 -4H56V13H-4Z" fill="#1F4FB8" stroke={INK} strokeWidth="2" /><path d="M-2 -2H54V11H-2Z" fill="none" stroke="#fff" strokeWidth="1.1" />
    <text x="26" y="8" textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize="10" fill="#fff">Am Neuanfang</text>
    <path d={ellipse(0, 0, 1.1) + ellipse(52, 0, 1.1)} fill="#DCE5F2" stroke={INK} strokeWidth="0.6" />
  </g>
);

/* ------------------------------------------------------------------ CraneDelivery */
const STEEL = { yellow: "#FFC53D", shade: "#D98E12", dark: "#26324E", mid: "#5A6A8C", light: "#DCE5F2" };
const PINE = { light: "#F0CB92", mid: "#DDB077", dark: "#B47F43", deep: "#7C5329" };
/** Lattice between two chords; `long` along x, `w` high, bays of `bay`. */
const lattice = (long: number, w: number, bay: number) => `M0 0H${fine(long)}M0 ${w}H${fine(long)}${range(Math.floor(long / bay)).map((i) => `M${fine(i * bay)} ${i % 2 ? 0 : w}L${fine((i + 1) * bay)} ${i % 2 ? w : 0}M${fine((i + 1) * bay)} 0V${w}`).join("")}`;
const Lattice: React.FC<{ long: number; w: number; bay: number }> = ({ long, w, bay }) => {
  const d = lattice(long, w, bay);
  return <g fill="none"><path d={d} stroke={INK} strokeWidth="4.2" /><path d={d} stroke={STEEL.yellow} strokeWidth="1.9" /><path d={`M0 ${w + 0.6}H${fine(long)}`} stroke={STEEL.shade} strokeWidth="0.9" /></g>;
};
/** The whole crane without its hook: mast with ladder, cab, jib, trolley. */
const TowerCrane: React.FC<{ mast: number; ground: number; jib: number; tip: number; trolley: number; t: number }> = ({ mast, ground, jib, tip, trolley, t }) => (
  <g>
    <g transform={`translate(${fine(mast + 6)} ${fine(ground)}) rotate(-90)`}><Lattice long={ground - jib - 4} w={-12} bay={13} /><path d={`M4 -9H${fine(ground - jib - 10)}M4 -5.6H${fine(ground - jib - 10)}${range(Math.floor((ground - jib - 14) / 5)).map((i) => `M${6 + i * 5} -9v3.4`).join("")}`} fill="none" stroke={STEEL.dark} strokeWidth="0.7" /></g>
    {/* the short arm with its concrete weights runs out of the page */}
    <g transform={`translate(${fine(mast)} ${fine(jib - 9)})`}><Lattice long={110} w={7} bay={11} /><path d={box(54, 2, 13, 24) + box(68, 2, 13, 24)} fill="#B9C0CF" stroke={INK} strokeWidth="1.8" /></g>
    <g transform={`translate(${fine(tip)} ${fine(jib - 9)})`}><Lattice long={mast - tip} w={7} bay={11} /></g>
    <path d={box(mast - 9, jib - 11, 18, 15)} fill={STEEL.shade} stroke={INK} strokeWidth="2" /><path d={box(mast - 7, jib - 9, 14, 3)} fill={STEEL.yellow} />
    <g stroke={INK} strokeWidth="1.8"><path d={`M${fine(mast - 24)} ${fine(jib + 1)}h16v18h-13L${fine(mast - 24)} ${fine(jib + 11)}Z`} fill={STEEL.light} /><path d={`M${fine(mast - 22)} ${fine(jib + 3)}h9v8h-9Z`} fill="#6FA3F7" strokeWidth="1.2" /><path d={`M${fine(mast - 20)} ${fine(jib + 9.5)}l5 -5`} stroke="#fff" strokeWidth="1.4" /><path d={`M${fine(mast - 11)} ${fine(jib + 3)}v14`} strokeWidth="1" /></g>
    {/* the lamp at the tip breathes slowly */}
    <circle cx={tip + 3} cy={jib - 12} r="2.6" fill={blend("#8E2A22", "#F0442E", 0.5 + 0.5 * Math.sin(t / 14))} stroke={INK} strokeWidth="1.2" />
    <g transform={`translate(${fine(trolley)} ${fine(jib)})`} stroke={INK} strokeWidth="1.6"><path d="M-9 -2H9L7 3.4H-7Z" fill="#D5402F" /><path d={ellipse(-6, -2.6, 2.1) + ellipse(6, -2.6, 2.1)} fill={STEEL.light} strokeWidth="1.2" /></g>
  </g>
);
/** Two falls of rope and the hook block; the weight in the block keeps them tight. */
const CraneHook: React.FC<{ hook: Hook; jib: number }> = ({ hook, jib }) => (
  <g>
    <path d={`M${fine(hook.trolley - 3.4)} ${fine(jib + 3)}L${fine(hook.x - 3)} ${fine(hook.y - 9)}M${fine(hook.trolley + 3.4)} ${fine(jib + 3)}L${fine(hook.x + 3)} ${fine(hook.y - 9)}`} stroke={INK} strokeWidth="1.5" />
    <g transform={`translate(${fine(hook.x)} ${fine(hook.y)}) rotate(${fine((-hook.angle * 180) / Math.PI)})`} stroke={INK} strokeWidth="1.7">
      <path d="M-6 -11H6L7 -4L4 0H-4L-7 -4Z" fill={STEEL.yellow} /><path d="M-6.4 -5L-3 -11H0L-4.6 -1ZM1.4 0L5 -11H6L7 -5L4 0Z" fill={INK} stroke="none" /><g transform={`rotate(${fine(hook.rope * 9)} 0 -6)`}><circle cy="-6" r="2.8" fill={STEEL.light} strokeWidth="1.2" /><path d="M0 -8.4V-3.6" strokeWidth="1" /></g>
      <path d="M0 0V2.6Q4.6 3.6 4.4 7T0 10.4T-4 7.4" fill="none" strokeWidth="4" /><path d="M0 0V2.6Q4.6 3.6 4.4 7T0 10.4T-4 7.4" fill="none" stroke={STEEL.light} strokeWidth="1.4" />
    </g>
  </g>
);
/** The wreath of a topping-out feast: fir, berries, golden balls, ribbons in the wind and a board. Hangs from 0, 0. */
const WREATH = { r: 23, hang: 44 };
const Wreath: React.FC<{ yaw: number; t: number; swing: number }> = ({ yaw, t, swing }) => {
  const { r, hang } = WREATH;
  const flat = Math.max(0.12, Math.abs(Math.cos(yaw)));
  const at = (a: number, radius: number): Spot => [Math.sin(a) * radius * flat, hang - Math.cos(a) * radius];
  const tufts = (phase: number, inner: number, outer: number, count: number) => range(count).map((i) => { const a = ((i + phase) / count) * Math.PI * 2; const lean = (pick(i + phase * 90, "wrl") - 0.5) * 0.34 + 0.2; const [p, q] = [at(a, inner), at(a + lean, outer * mix(0.92, 1.06, pick(i, "wro")))]; const [m, o] = [at(a + 0.1, inner), at(a - 0.08, inner)]; return `M${fine(o[0])} ${fine(o[1])}L${fine(q[0])} ${fine(q[1])}L${fine(m[0])} ${fine(m[1])}L${fine(p[0])} ${fine(p[1])}Z`; }).join("");
  const ring = (radius: number) => ellipse(0, hang, radius * flat, radius);
  const ribbon = (i: number) => { const x = (i - 2) * 6.4 * flat; const long = 25 + (i % 2) * 6; const wave = (k: number) => Math.sin(t / 12 - k * 3.2 + i * 1.3) * 3.4 * k + Math.sin(t / 29) * 3 * k - swing * 60 * k; const side = (dx: number) => range(7).map((q): Spot => [x + dx * (0.4 + 0.6 * flat) + wave(q / 6), hang + r - 3 + (q / 6) * long]); const [a, b] = [side(-2), side(2)]; const end = a[6]; return poly([...a, [end[0] + 2, end[1] - 3.4], ...b.reverse()]); };
  const colors = ["#1F6FEB", "#FFC53D", "#DD1F26", "#FFC53D", "#1F6FEB"];
  return (
    <g stroke={INK} strokeWidth="1.3">
      <path d={[-0.9, -0.35, 0.35, 0.9].map((a) => { const [x, y] = at(a, r); return `M0 0L${fine(x)} ${fine(y)}`; }).join("")} fill="none" strokeWidth="2.4" /><path d={[-0.9, -0.35, 0.35, 0.9].map((a) => { const [x, y] = at(a, r); return `M0 0L${fine(x)} ${fine(y)}`; }).join("")} fill="none" stroke="#DD1F26" strokeWidth="1" />
      <circle r="2.4" fill={STEEL.light} />
      {colors.map((color, i) => <path key={i} d={ribbon(i)} fill={color} />)}
      <path d={tufts(0, r - 5, r + 5.6, 26)} fill="#17804A" strokeWidth="1.6" />
      <path d={ring(r + 1.6) + ring(r - 5)} fill="#22A05A" fillRule="evenodd" stroke="none" />
      <path d={tufts(0.5, r - 1.5, r - 8.5, 22)} fill="#17804A" strokeWidth="0.9" /><path d={tufts(0.3, r - 3, r + 3, 30)} fill="#34B871" strokeWidth="0.7" />
      <path d={range(9).map((i) => { const [x, y] = at(i * 0.7 + 0.2, r - 1); return ellipse(x, y, 2.5 * (0.4 + 0.6 * flat), 2.5); }).join("")} fill="#DD1F26" strokeWidth="1" /><path d={range(8).map((i) => { const [x, y] = at(i * 0.785 + 0.55, r - 2); return ellipse(x, y, 1.9 * (0.4 + 0.6 * flat), 1.9); }).join("")} fill="#FFC53D" strokeWidth="1" />
      {/* the bow at its foot */}
      <g transform={`translate(0 ${hang + r}) scale(${fine(0.35 + 0.65 * flat)} 1)`}><path d="M0 0Q-13 -9 -13 -1T0 1Q13 9 13 -1T0 0Z" fill="#DD1F26" /><path d="M0 0Q-13 7 -12 -2Q-9 -5 0 0Q9 -5 12 -2Q13 7 0 0Z" fill="#F2545A" /><circle r="2.8" fill="#DD1F26" /></g>
    </g>
  );
};
/** One wall of the crate, 0..w and 0..h, from outside or from inside. */
const crateWall = (w: number, h: number) => ({
  joints: range(9).map((i) => `M${fine((w * (i + 1)) / 10)} 0V${h}`).join(""),
  grain: range(20).map((i) => { const x = (Math.floor(i / 2) + 0.25 + 0.5 * pick(i, "cwx")) * (w / 10); const y = pick(i, "cwy") * h * 0.7 + 10; return `M${fine(x)} ${fine(y)}q1.6 ${fine(mix(7, 16, pick(i, "cwl")))} 0 ${fine(mix(14, 32, pick(i, "cwl")))}`; }).join(""),
  frame: box(0, 0, w, 15) + box(0, h - 15, w, 15) + box(0, 15, 15, h - 30) + box(w - 15, 15, 15, h - 30),
  brace: poly([[15, 27], [27, 15], [w - 15, h - 27], [w - 27, h - 15]]),
  nails: [7.5, w - 7.5].flatMap((x) => range(6).map((i) => ellipse(x, 7 + (i * (h - 14)) / 5, 1.3))).join("") + range(8).flatMap((i) => [7.5, h - 7.5].map((y) => ellipse(22 + i * ((w - 44) / 7), y, 1.3))).join(""),
});
const WALL = crateWall(CRATE.w, CRATE.h);
const CrateFront: React.FC<{ isInside?: boolean }> = ({ isInside }) => (
  <g>
    <path d={box(0, 0, CRATE.w, CRATE.h)} fill={isInside ? PINE.dark : PINE.mid} stroke={INK} strokeWidth="3" /><path d={WALL.joints} stroke={PINE.deep} strokeWidth="1.6" /><path d={WALL.grain} fill="none" stroke={PINE.deep} strokeWidth="0.9" opacity="0.55" />
    {!isInside && (
      <>
        <path d={WALL.brace} fill={PINE.light} stroke={INK} strokeWidth="2" /><path d={WALL.frame} fill={PINE.light} stroke={INK} strokeWidth="2" />
        <path d={`M3 3H${CRATE.w - 3}M3 3V${CRATE.h - 3}`} stroke="#fff" strokeWidth="1.6" opacity="0.6" fill="none" /><path d={WALL.nails} fill={PINE.deep} />
        {/* stencils: this side up, keep dry, fragile */}
        <g transform="translate(112 26)" fill={INK} stroke={INK} strokeWidth="1"><path d="M6 34V13H1L10 1L19 13H14V34ZM28 34V13H23L32 1L41 13H36V34Z" /><path d="M0 38H42" strokeWidth="2.6" /></g>
        <g transform="translate(28 116)" fill={INK}><path d="M2 18Q4 2 20 1Q36 2 38 18Q33 13 29 18Q24.5 13 20 18Q15.5 13 11 18Q7 13 2 18Z" /><path d="M20 16V31Q20 36 24.5 36T28.5 32" fill="none" stroke={INK} strokeWidth="2.6" /></g>
        <text x="62" y="75" fontFamily={FONT.display} fontWeight={700} fontSize="25" textAnchor="middle" fill="#B3261E" transform="rotate(-7 62 70)">VORSICHT</text>
        <path d="M23 83.5L103 73.7M22 60L100 50.4" stroke="#B3261E" strokeWidth="2.6" />
      </>
    )}
  </g>
);
/** Side wall and its half of the lid, seen on edge: one stiff piece that turns over its lower corner. */
const CrateSide: React.FC<{ side: -1 | 1; angle: number }> = ({ side, angle }) => (
  <g transform={`translate(${side < 0 ? CRATE.x : CRATE.x + CRATE.w} ${FLOOR}) scale(${side < 0 ? 1 : -1} 1) rotate(${fine((-angle * 180) / Math.PI)})`} stroke={INK} strokeWidth="2">
    <path d={box(-3, -CRATE.h - 3, CRATE.w / 2 + 3, 7)} fill={PINE.light} /><path d={`M${fine(CRATE.w / 2 - 16)} ${-CRATE.h - 3}v7M8 ${-CRATE.h - 3}v7`} strokeWidth="1.4" />
    <path d={box(-4, -CRATE.h, 8, CRATE.h)} fill={PINE.mid} /><path d={box(-8, -CRATE.h, 5, 15) + box(-8, -15, 5, 15) + box(-8, -CRATE.h / 2 - 7, 5, 14)} fill={PINE.light} /><path d={`M2 ${-CRATE.h + 6}V-6`} stroke={PINE.deep} strokeWidth="1.6" />
    <path d={poly([[4, -CRATE.h + 20], [4, -CRATE.h + 4], [20, -CRATE.h + 4]])} fill="#A9B8D3" strokeWidth="1.4" />
  </g>
);
const straws = (list: ReturnType<typeof strawAt>, tone: number) => list.filter((s) => s.tone === tone).map(({ x, y, turn, long }) => `M${fine(x - Math.cos(turn) * long)} ${fine(y - Math.sin(turn) * long)}Q${fine(x + 1.5)} ${fine(y - 2.5)} ${fine(x + Math.cos(turn) * long)} ${fine(y + Math.sin(turn) * long)}`).join("");
const STRAW = ["#F2C14E", "#D99A2B", "#FFE08A"];
/** A soft bed of straw round the foot of the object. */
const STRAW_BED = range(64).map((i) => { const x = mix(14, 186, pick(i, "sbx")); const a = (pick(i, "sba") - 0.5) * 1.5; const long = mix(5, 13, pick(i, "sbl")); const y = FLOOR - 1 - pick(i, "sby") * 7 * (1 - Math.abs(x - 100) / 130); return { x, y, turn: a, long, tone: i % 3 }; });

/** The crate round the object: it is set down, its walls fall open one after the other, straw flies. */
const CrateOpens: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const drop = -10 * (1 - soft(t, 0, LANDS));
  const front = fallAt(t - OPENS.front);
  // seen from a little above: a wall that lies flat is still a narrow strip
  const high = Math.cos(front) - 0.105 * Math.sin(front);
  const wide = 1 + 0.07 * Math.sin(front);
  const straw = strawAt(t);
  const dust = [...slamAt(t, LANDS - 8, 0, 200, 1), ...slamAt(t, FALL_HITS.front, -10, 210, 40), ...slamAt(t, FALL_HITS.left, -180, -20, 80), ...slamAt(t, FALL_HITS.right, 220, 380, 120)];
  return (
    <OnObject size={size} opacity={seen}>
      <g transform={`translate(0 ${fine(drop)})`}>
        <CrateSide side={-1} angle={fallAt(t - OPENS.left)} /><CrateSide side={1} angle={fallAt(t - OPENS.right)} />
        {t > OPENS.front && <><path d={straws(STRAW_BED, 0) + straws(STRAW_BED, 1) + straws(STRAW_BED, 2)} fill="none" stroke={INK} strokeWidth="3" />{STRAW.map((color, i) => <path key={color} d={straws(STRAW_BED, i)} fill="none" stroke={color} strokeWidth="1.6" />)}</>}
        <g transform={`translate(${fine(100 - (CRATE.w / 2) * wide)} ${FLOOR}) scale(${wide.toFixed(4)} ${high.toFixed(4)}) translate(0 ${-CRATE.h})`}>
          <CrateFront isInside={high < 0} />
          <path d={box(0, 0, CRATE.w, CRATE.h)} fill={INK} opacity={(0.3 * Math.sin(front) * (high > 0 ? 1 : 0.3)).toFixed(3)} />
        </g>
        {high < 0 && <path d={`M${fine(100 - (CRATE.w / 2) * wide)} ${fine(FLOOR + CRATE.h * -high)}h${fine(CRATE.w * wide)}v4h${fine(-CRATE.w * wide)}Z`} fill={PINE.light} stroke={INK} strokeWidth="2" />}
      </g>
      {!isLite && straw.length > 0 && <><path d={[0, 1, 2].map((i) => straws(straw, i)).join("")} fill="none" stroke={INK} strokeWidth="2.6" />{STRAW.map((color, i) => <path key={color} d={straws(straw, i)} fill="none" stroke={color} strokeWidth="1.4" />)}</>}
      {dust.length > 0 && <Dust d={dust.map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#EFE3CF" line="#A98B66" />}
    </OnObject>
  );
};

const Wheel: React.FC<{ x: number; roll: number }> = ({ x, roll }) => <g transform={`translate(${x} -11) rotate(${fine(roll)})`} stroke={INK} strokeWidth="1.6"><circle r="11" fill="#26324E" /><circle r="6.4" fill={STEEL.light} /><path d={range(6).map((i) => { const a = (i / 6) * Math.PI * 2; return ellipse(Math.cos(a) * 4, Math.sin(a) * 4, 0.9); }).join("")} fill={INK} stroke="none" /><circle r="1.9" fill="#D5402F" strokeWidth="1" /></g>;
/** A flat truck, looking to the right; 0 = the middle of its bed. */
const Truck: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const { x, roll, pitch, lift, running } = truckAt(t);
  return (
    <g transform={`translate(${fine(x)} 0)`} stroke={INK} strokeWidth="2">
      <ellipse cx="6" cy="1" rx="84" ry="6" fill={INK} opacity="0.22" stroke="none" />
      <path d="M-62 -19H70V-12H-62Z" fill="#3A455E" />
      <g transform={`translate(0 ${fine(lift)}) rotate(${fine(pitch)} -10 -20)`}>
        {children}
        <path d="M-66 -30H32V-20H-66Z" fill="#2F6BD8" /><path d="M-64 -28H30" stroke="#A9C8FF" strokeWidth="1.6" /><path d={range(7).map((i) => `M${-58 + i * 14} -30v10`).join("")} strokeWidth="1.2" />
        <path d="M-66 -30V-48M-50 -30V-40" strokeWidth="3.4" /><path d="M-67 -26h4v5h-4Z" fill="#F0442E" strokeWidth="1" />
        <path d="M36 -18V-58Q36 -62 40 -62H58Q62 -62 64 -58L72 -38Q74 -34 74 -28V-18Z" fill="#D5402F" /><path d="M36 -26H74V-18H36Z" fill="#A8241E" stroke="none" />
        <path d="M46 -57H58L65 -39H46Z" fill="#CFE0FB" strokeWidth="1.6" /><path d="M49 -42L56 -55M54 -42L59 -51" stroke="#fff" strokeWidth="2" /><path d="M44 -36H50" strokeWidth="1.6" /><path d="M43.5 -58V-20M43.5 -20H66" fill="none" strokeWidth="1" />
        <path d="M71 -30H75V-24H71Z" fill="#FFE08A" strokeWidth="1.2" /><path d="M66 -52h4v9h-4Z" fill="#26324E" strokeWidth="1.2" /><path d="M38 -64Q41 -68 47 -65" fill="none" strokeWidth="1.4" /><path d="M36 -60H33V-74" fill="none" strokeWidth="3.6" /><path d="M33 -30V-72" stroke={STEEL.light} strokeWidth="1.4" />
      </g>
      <path d="M40 -14Q42 -25 53 -25T66 -14Z" fill={INK} stroke="none" /><Wheel x={53} roll={roll} /><Wheel x={-24} roll={roll} /><Wheel x={-48} roll={roll} />
      {running > 0 && range(4).map((i) => { const k = (t * 0.018 + i / 4) % 1; return <circle key={i} cx={fine(33 - k * 26)} cy={fine(-76 - k * 18)} r={fine(2 + k * 6)} fill="#C9CFDD" stroke="#7C88A8" strokeWidth="1" opacity={(running * soft(k, 0, 0.25) * (1 - soft(k, 0.35, 1))).toFixed(3)} />; })}
    </g>
  );
};
/** Two site containers, one on the other, with a stair and lit windows. */
const SiteOffice: React.FC<{ t: number }> = ({ t }) => {
  const box2 = (y: number, color: string, shade: string) => (
    <g transform={`translate(0 ${y})`}>
      <path d={box(-44, -36, 88, 36)} fill={color} /><path d={range(14).map((i) => `M${-39 + i * 6} -31V-5`).join("")} stroke={shade} strokeWidth="2.2" /><path d={box(-44, -36, 88, 5) + box(-44, -5, 88, 5)} fill={shade} strokeWidth="1.4" /><path d="M-42 -34.5H42" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
      {[-34, 14].map((x) => <g key={x}><path d={box(x, -27, 20, 15)} fill="#FFE59A" strokeWidth="1.8" /><path d={`M${x + 10} -27v15M${x + 2} -14l6 -11`} strokeWidth="1.2" stroke={INK} /></g>)}
    </g>
  );
  return (
    <g stroke={INK} strokeWidth="2">
      <ellipse cx="4" cy="1" rx="60" ry="5" fill={INK} opacity="0.2" stroke="none" />
      {box2(0, "#F4F7FC", "#BFCBE0")}{box2(-36, "#3E7BE8", "#2558B8")}
      <path d={box(-9, -28, 17, 28)} fill="#D5402F" strokeWidth="1.8" /><circle cx="4.5" cy="-13" r="1.3" fill="#FFC53D" strokeWidth="0.8" />
      {/* stair to the upper floor */}
      <path d="M44 -36H60V-32H44ZM60 -36L80 0M52 -36L72 0" fill="none" strokeWidth="2.2" /><path d={range(8).map((i) => `M${fine(54 + i * 2.5)} ${fine(-32 + i * 4.5)}h8`).join("")} strokeWidth="1.6" /><path d="M46 -36V-52H60L82 -14V0" fill="none" strokeWidth="1.6" />
      <path d="M-30 -72V-90" strokeWidth="2" /><path d={`M-30 -90Q-22 ${fine(-94 + Math.sin(t / 13) * 2)} -14 -89T0 ${fine(-88 + Math.sin(t / 13 + 1) * 2)}V${fine(-79 + Math.sin(t / 13 + 1) * 2)}Q-8 ${fine(-76 + Math.sin(t / 13) * 2)} -15 -80T-30 -80Z`} fill="#FFC53D" />
    </g>
  );
};
/** Pale blocks of flats that are still being built, with small cranes: the depth of the site. */
const FarSite: React.FC<{ t: number }> = ({ t }) => {
  const blocks = [[-186, 52, 3, 1], [-122, 40, 5, 0], [-70, 58, 4, 1], [2, 44, 6, 0], [58, 50, 4, 1], [120, 62, 5, 0]] as const;
  return (
    <g stroke="#8D9CC4" strokeWidth="1.3">
      {[[-92, 104, 1], [44, 118, -1]].map(([x, h, way]) => { const turn = 0.82 + 0.18 * Math.sin(t / 60 + x); return <path key={x} d={`M${x} 0V${-h}M${x + 4} 0V${-h}${range(12).map((i) => `M${x} ${-i * 8.5}l4 -8.5`).join("")}M${fine(x - way * 16)} ${-h}H${fine(x + way * 62 * turn)}M${x + 2} ${-h - 11}L${fine(x + way * 40 * turn)} ${-h}M${x + 2} ${-h - 11}L${x - way * 14} ${-h}M${fine(x + way * 48 * turn)} ${-h}v${fine(30 + 8 * Math.sin(t / 40))}`} fill="none" strokeWidth="1.5" />; })}
      <path d={blocks.map(([x, w, floors]) => box(x, -floors * 14, w, floors * 14)).join("")} fill="#D5DFF5" /><path d={blocks.map(([x, w, floors, open]) => range(floors).map((f) => box(x - 2, -(f + 1) * 14 - 1.5, w + 4, 3) + (open && f === floors - 1 ? range(5).map((i) => box(x + 3 + (i * (w - 8)) / 4, -(f + 1) * 14 - 9, 1.2, 8)).join("") : "")).join("")).join("")} fill="#B7C5E6" strokeWidth="0.8" />
      <path d={blocks.flatMap(([x, w, floors]) => range(floors).flatMap((f) => range(4).map((i) => box(x + 4 + (i * (w - 8)) / 4, -(f + 1) * 14 + 4, 5, 6.5)))).join("")} fill="#F4F7FD" strokeWidth="0.7" />
    </g>
  );
};
/** The foot of the crane: a cross of steel with blocks of concrete on it. */
const CraneFoot: React.FC = () => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="0" cy="2" rx="40" ry="5" fill={INK} opacity="0.2" stroke="none" /><path d={box(-36, -7, 72, 7)} fill={STEEL.shade} />
    {[-33, 9].flatMap((x) => [0, 1, 2].map((i) => <g key={`${x}${i}`}><path d={box(x, -16 - i * 9, 24, 9)} fill={i % 2 ? "#B9C0CF" : "#CDD3DF"} /><path d={`M${x + 3} ${-14 - i * 9}h12`} stroke="#fff" strokeWidth="1.3" /></g>))}
  </g>
);
/** What lies about on the site: a cable drum, pipes, cones. */
const SiteThings: React.FC = () => (
  <g stroke={INK} strokeWidth="1.7">
    <g transform="translate(-22 -14)"><ellipse cx="2" cy="14" rx="20" ry="3" fill={INK} opacity="0.2" stroke="none" /><circle r="14" fill={PINE.mid} /><circle r="10.5" fill="none" stroke={PINE.deep} strokeWidth="1" /><path d="M0 -14V14M-14 0H14M-10 -10L10 10M10 -10L-10 10" strokeWidth="1" stroke={PINE.deep} /><circle r="4" fill={PINE.light} /><circle r="1.5" fill={INK} /></g>
    <g transform="translate(22 0)">{[[0, -6], [13, -6], [26, -6], [6.5, -17], [19.5, -17]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="6.3" fill="#F08A24" /><circle cx={x} cy={y} r="3.8" fill="#4A2A1C" strokeWidth="1.2" /><path d={`M${x - 4.6} ${y - 2}a5 5 0 0 1 4 -3`} fill="none" stroke="#FFD09A" strokeWidth="1.3" /></g>)}</g>
  </g>
);
const Cone: React.FC<{ x: number; y: number }> = ({ x, y }) => <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.5"><path d="M-8 0H8V-2.5H-8Z" fill="#F08A24" /><path d="M-5.5 -2.5L-1.5 -18H1.5L5.5 -2.5Z" fill="#F0602E" /><path d="M-4.3 -7L-3 -12H3L4.3 -7Z" fill="#fff" strokeWidth="1" /></g>;

/** A tower crane sets a crate down round the object; it falls open. The hook goes down past the words and fetches a wreath from the truck. */
export const CraneDelivery: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const { isShort, left, right, foot, words, room, site, place, half } = siteOf(zone, W, H, u);
  const edge = (words.half - 6 + half) / 2; // middle of the free strip beside the words
  const mast = isShort ? 100 + edge + 1 : right - 34;
  const ground = isShort ? foot - 40 * site : FLOOR + 8;
  const truckY = isShort ? foot - 14 * site : FLOOR + 14;
  const pickX = isShort ? 100 - edge : left + 78 * site;
  const load = (WREATH.hang + WREATH.r + 5) * 1;
  const reach: Reach = { jib: Math.max(-room + 21, -22), pickX, pickY: truckY - 30 * site - load, homeX: isShort ? 100 - edge + 13 : pickX + 62, homeY: isShort ? 26 : 20 };
  const hook = hookAt(reach, t);
  const lift = truckAt(t);
  const yaw = yawAt(t);
  const hangs = soft(t, HOOKED, HOOKED + 26); // how much of the wreath's weight the hook has taken
  const wreath = (x: number, y: number, turn: number) => <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)})`}><Wreath yaw={yaw} t={rollOn(t - HOOKED, 24)} swing={hook.angle * hangs} /></g>;
  const at = (x: number, y: number, k: number, children: React.ReactNode) => <g transform={`translate(${fine(x)} ${fine(y)}) scale(${(site * k).toFixed(3)})`}>{children}</g>;
  const sunk = isShort ? (1 - soft(t, -4, 36)) * 120 * site : 0;
  const back = Math.cos(fallAt(t - OPENS.back));
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9DEE9" /><stop offset="1" stopColor="#AEB8CC" /></linearGradient></defs>
      <g transform={place}>
        {isShort ? (
          <g transform={`translate(100 ${fine(foot + sunk)}) scale(${site.toFixed(3)})`}>
            <g transform={`translate(0 -62) scale(1 ${Math.min(1, ((foot - words.bottom) / site - 66) / 128).toFixed(3)})`}><FarSite t={t} /></g>
            <path d="M-184 -62Q-80 -66 10 -63T184 -62V4H-184Z" fill={`url(#${id}g)`} stroke={INK} strokeWidth="2.2" /><path d="M-184 -30H184V-1H-184Z" fill="#7C88A8" stroke={INK} strokeWidth="1.8" /><path d="M-176 -15H184" stroke="#fff" strokeWidth="2.6" strokeDasharray="22 14" />
            <path d={range(34).map((i) => ellipse(mix(-178, 178, pick(i, "csx")), mix(-58, -34, pick(i, "csy2")), mix(1, 2.6, pick(i, "csz")), mix(0.6, 1.4, pick(i, "csz")))).join("")} fill="#8D97AF" />
          </g>
        ) : (
          <g>
            {[-1, 1].map((side) => <g key={side} transform={`translate(${fine(100 + side * half * 0.6)} ${FLOOR + 6}) scale(1.05 1.3)`}><FarSite t={t} /></g>)}
            <path d={box(left - 4, FLOOR + 4, half * 2 + 8, 16)} fill="#AEB8CC" stroke={INK} strokeWidth="2.2" /><path d={`M${fine(left)} ${FLOOR + 14}H${fine(right)}`} stroke="#fff" strokeWidth="2" strokeDasharray="22 14" />
          </g>
        )}
        <TowerCrane mast={mast} ground={ground + sunk} jib={reach.jib} tip={Math.max(left + 4, pickX - 26)} trolley={hook.trolley} t={t} />
        {at(mast, ground + sunk + 1, isShort ? 1 : 0.9, <CraneFoot />)}
        {isShort && <>{at(100 + 44 * site, foot - 40 * site + sunk, 0.94, <SiteOffice t={t} />)}{at(100 - 40 * site, foot - 38 * site + sunk, 0.9, <SiteThings />)}{at(100 + 156 * site, foot - 26 * site + sunk, 1, <><Cone x={0} y={0} /><Cone x={-26} y={3} /></>)}</>}
        {!isShort && at(mast - 78, FLOOR + 6, 0.62, <SiteOffice t={t} />)}
        {at(pickX, truckY + (isShort ? sunk : 0), 1, <Truck t={t}><g stroke={INK} strokeWidth="1.8"><path d={box(-58, -44, 24, 14)} fill={PINE.mid} /><path d="M-58 -37H-34M-46 -44V-30" strokeWidth="1.2" /><path d="M-14 -30L0 -34L14 -30Z" fill={PINE.dark} /></g></Truck>)}
        {!hook.hasWreath && wreath(pickX + lift.x * site, truckY + sunk - 30 * site - load, 0)}
        {/* the back wall of the crate falls away from us */}
        {back > 0.01 && <g transform={`translate(${CRATE.x} ${FLOOR}) scale(1 ${back.toFixed(4)}) translate(0 ${-CRATE.h})`}><CrateFront isInside /></g>}
        <CraneHook hook={hook} jib={reach.jib} />
        {hook.hasWreath && wreath(mix(pickX, hook.x, hangs), hook.y + 9, ((-hook.angle * 180) / Math.PI) * hangs)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ ScaffoldRise */
const TUBE = { dark: "#5A6A8C", light: "#E6EDF8", couple: "#F0A93A" };
/** Steel tubes: ink, metal, a bright line on the side of the light. */
const Tubes: React.FC<{ d: string; w?: number }> = ({ d, w = 4.4 }) => <g fill="none" strokeLinecap="butt"><path d={d} stroke={INK} strokeWidth={w} /><path d={d} stroke="#A9B8D3" strokeWidth={w * 0.5} /><path d={d} stroke="#fff" strokeWidth={w * 0.17} transform="translate(-0.5 -0.4)" /></g>;

/** One tower beside the object, built up level by level. */
const ScaffoldTower: React.FC<{ side: -1 | 1; t: number }> = ({ side, t }) => {
  const [near, far] = [100 + side * TOWER.inner, 100 + side * (TOWER.inner + TOWER.wide)];
  const parts = range(LEVELS).map((level) => {
    const at = levelAt(t, level, side);
    if (!at.hasStarted) return null;
    const floor = BASE - level * LEVEL;
    const top = floor - LEVEL * at.frame;
    const deckTop = floor - LEVEL;
    const swing = (1 - at.deck) * 74 * side; // the deck hangs on its far hook until it swings up
    const [a, b] = [near + (far - near) * 0.04, near + (far - near) * 0.96];
    const reach = mix(0, 1, at.brace);
    const rail = (h: number) => deckTop - h * at.rail;
    return (
      <g key={level} opacity={Math.min(1, at.frame * 5)}>
        {/* ladder inside the bay */}
        {at.brace > 0 && <g opacity={at.brace}><path d={`M${near + side * 12} ${floor - 2}L${near + side * 24} ${deckTop}M${near + side * 19} ${floor - 2}L${near + side * 31} ${deckTop}${range(8).map((i) => { const k = (i + 1) / 9; return `M${fine(near + side * (12 + 12 * k))} ${fine(floor - LEVEL * k)}h${side * 7}`; }).join("")}`} fill="none" stroke={INK} strokeWidth="2.6" /><path d={`M${near + side * 12} ${floor - 2}L${near + side * 24} ${deckTop}M${near + side * 19} ${floor - 2}L${near + side * 31} ${deckTop}`} fill="none" stroke="#FFC53D" strokeWidth="1.1" /></g>}
        <Tubes d={`M${near} ${fine(floor)}V${fine(top)}M${far} ${fine(floor)}V${fine(top)}M${near} ${fine(top + 5)}H${far}`} />
        {at.brace > 0 && <Tubes w={3.2} d={`M${near} ${floor - 6}L${fine(mix(near, far, reach))} ${fine(mix(floor - 6, deckTop + 9, reach))}`} />}
        <path d={[near, far].map((x) => box(x - 3.2, top - 1, 6.4, 6) + box(x - 3.2, floor - 9, 6.4, 5)).join("")} fill={TUBE.couple} stroke={INK} strokeWidth="1.4" />
        <g transform={`translate(${far} ${deckTop}) rotate(${fine(-swing)}) translate(${-far} ${-deckTop})`} opacity={Math.min(1, at.deck * 7)}>
          <path d={box(Math.min(a, b) - 2, deckTop - 4, Math.abs(b - a) + 4, 6)} fill={PINE.mid} stroke={INK} strokeWidth="1.8" /><path d={`M${fine(Math.min(a, b))} ${deckTop - 2.6}h${fine(Math.abs(b - a))}`} stroke={PINE.light} strokeWidth="1.3" /><path d={range(4).map((i) => `M${fine(Math.min(a, b) + 9 + i * 10)} ${deckTop - 3.6}v5`).join("")} stroke={PINE.deep} strokeWidth="1" />
        </g>
        {at.rail > 0 && <g opacity={Math.min(1, at.rail * 3)}><Tubes w={3} d={`M${near} ${fine(rail(24))}H${far}M${near} ${fine(rail(13))}H${far}`} /><path d={box(Math.min(near, far), rail(8.5), TOWER.wide, 4.6)} fill={level % 2 ? "#fff" : "#F0602E"} stroke={INK} strokeWidth="1.3" /><path d={range(5).map((i) => poly([[Math.min(near, far) + 3 + i * 10, rail(8.5)], [Math.min(near, far) + 8 + i * 10, rail(8.5)], [Math.min(near, far) + 5 + i * 10, rail(3.9)], [Math.min(near, far) + i * 10, rail(3.9)]])).join("")} fill={level % 2 ? "#D5402F" : "#fff"} /></g>}
      </g>
    );
  });
  const top = BASE - LEVELS * LEVEL;
  const last = levelAt(t, LEVELS - 1, side);
  return (
    <g>
      <path d={ellipse((near + far) / 2 + 4, BASE + 3, 34, 4)} fill={INK} opacity="0.18" />
      {/* foot plates on screws, on planks */}
      <path d={[near, far].map((x) => box(x - 10, BASE + 1, 20, 4)).join("")} fill={PINE.dark} stroke={INK} strokeWidth="1.6" /><path d={[near, far].map((x) => box(x - 6, BASE - 2, 12, 3)).join("")} fill="#A9B8D3" stroke={INK} strokeWidth="1.4" />
      {parts}
      {last.rail > 0 && <Tubes d={`M${near} ${top}V${fine(top - 26 * last.rail)}M${far} ${top}V${fine(top - 26 * last.rail)}`} />}
      {/* the green release tag: this scaffold may be used */}
      {t > BEAM[1] && side < 0 && <g opacity={soft(t, BEAM[1], BEAM[1] + 16)} transform={`translate(${far - side * 1} ${BASE - 46}) rotate(${fine(14 * (1 - soft(t, BEAM[1] + 4, BEAM[1] + 48)) + 2 * Math.sin(t / 27))})`}><path d="M0 0V6" stroke={INK} strokeWidth="1.2" /><path d="M-7 6H7V25H-7Z" fill="#22A05A" stroke={INK} strokeWidth="1.6" /><path d="M-3.6 16L-0.8 19L4 12" fill="none" stroke="#fff" strokeWidth="2.2" /><path d="M-4 9.5H4" stroke="#fff" strokeWidth="1.3" /></g>}
    </g>
  );
};
/** The printed sheet between the towers; knocks push it out from behind, wind moves it. */
const Sheet: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const { low, roll, isOut } = sheetAt(t);
  if (t < BEAM[1] - 14) return null;
  const { x, y, w } = SHEET;
  const knocks = knocksAt(t).filter(({ push, y: ky }) => push > 0.004 && ky < low - 4);
  const breeze = (k: number, q: number) => 1.6 * Math.sin(t / 15 + q * 5 + k * 3);
  // both edges are laced to the towers: they curve in between the laces
  const LACED = SHEET.h / 7;
  const laces = range(8).map((i) => ({ y: y + 3 + ((SHEET.h - 5) * i) / 7, there: soft(low - i * LACED, i ? -4 : 0, 10) })).filter(({ there }) => there > 0);
  const side = (way: number) => [...range(Math.ceil(low / 6)).map((i) => i * 6), low].map((d): Spot => [(way < 0 ? x : x + w) - way * 3.4 * Math.abs(Math.sin((d / LACED) * Math.PI)), y + d]);
  const foot = range(13).map((i): Spot => [x + (w * i) / 12, y + low + (i % 12 ? breeze(1, i / 12) * 0.35 : 0)]);
  const cloth = poly([...side(-1), ...foot.slice(1, -1), ...side(1).reverse()]);
  const text = (size: number, at: number, words: string, color: string) => <text x="100" y={at} fontFamily={FONT.display} fontWeight={700} fontSize={size} textAnchor="middle" fill={color}>{words}</text>;
  return (
    <g>
      {isOut && low > 1 && (
        <g>
          <clipPath id={`${id}c`}><path d={cloth} /></clipPath>
          <path d={cloth} fill="#1F6FEB" stroke={INK} strokeWidth="3" />
          <g clipPath={`url(#${id}c)`}>
            <path d={box(x, y + 118, w, 70)} fill="#FFC53D" /><path d={box(x, y + 114, w, 5)} fill="#fff" />
            <path d={range(13).map((i) => poly([[x - 12 + i * 18, y + 186], [x - 3 + i * 18, y + 186], [x + 9 + i * 18, y + 166], [x + i * 18, y + 166]])).join("")} fill={INK} />
            {text(45, y + 53, "WIR BAUEN", "#fff")}{text(45, y + 100, "UM", "#FFC53D")}{text(25, y + 150, "Bald wie neu!", INK)}
            <path d="M40 74H72M128 74H160" stroke="#fff" strokeWidth="3" transform={`translate(0 ${y + 10})`} />
            {/* folds run down, the wind moves them */}
            {range(7).map((i) => { const px = x + 14 + i * 28; const lean = breeze(0.4, i); return <path key={i} d={`M${fine(px)} ${y}C${fine(px + lean * 3)} ${y + 60} ${fine(px - lean * 3)} ${y + 120} ${fine(px + lean * 2)} ${y + 186}L${fine(px + 9 + lean * 2)} ${y + 186}C${fine(px + 7 - lean * 3)} ${y + 120} ${fine(px + 11 + lean * 3)} ${y + 60} ${fine(px + 7)} ${y}Z`} fill={i % 2 ? "#fff" : "#0B1E52"} opacity={i % 2 ? 0.16 : 0.2} />; })}
            {knocks.map(({ x: kx, y: ky, push }) => <g key={kx}><circle cx={kx} cy={ky} r="34" fill={`url(#${id}b)`} opacity={Math.abs(push)} /><path d={range(8).map((i) => { const a = i * 0.785 + 0.3; return `M${fine(kx + Math.cos(a) * 19)} ${fine(ky + Math.sin(a) * 19)}L${fine(kx + Math.cos(a) * (24 + 13 * Math.abs(push)))} ${fine(ky + Math.sin(a) * (24 + 13 * Math.abs(push)))}`; }).join("")} stroke="#fff" strokeWidth="2.6" opacity={Math.max(0, push)} /></g>)}
          </g>
          <path d={cloth} fill="none" stroke={INK} strokeWidth="3" />
          <path d={laces.map(({ y: py, there }) => `M${x + 3} ${fine(py)}l${fine(-12 * there)} ${fine(-3 * there)}M${x + w - 3} ${fine(py)}l${fine(12 * there)} ${fine(-3 * there)}`).join("")} stroke={INK} strokeWidth="1.5" />
          <path d={laces.map(({ y: py, there }) => ellipse(x + 4, py, 1.9 * there) + ellipse(x + w - 4, py, 1.9 * there)).join("")} fill={STEEL.light} stroke={INK} strokeWidth="1" />
          <path d={box(x - 3, y + low - 3, w + 6, 5.5)} fill="#A9B8D3" stroke={INK} strokeWidth="1.8" /><path d={`M${x} ${fine(y + low - 1.5)}h${w}`} stroke="#fff" strokeWidth="1.2" />
        </g>
      )}
      <g stroke={INK} strokeWidth="1.8" opacity={soft(t, BEAM[1] - 14, BEAM[1] + 6)}><path d={box(x + 1, y - roll, w - 2, roll * 2)} fill="#2F6BD8" /><path d={`M${x + 4} ${fine(y - roll * 0.5)}h${w - 8}`} stroke="#A9C8FF" strokeWidth="1.6" /><path d={ellipse(x + 1, y, roll * 0.5, roll) + ellipse(x + w - 1, y, roll * 0.5, roll)} fill="#1F4FB8" strokeWidth="1.4" /></g>
    </g>
  );
};
/** The lattice beam that joins the towers: it slides over from the left. */
const Bridge: React.FC<{ t: number }> = ({ t }) => {
  const out = soft(t, ...BEAM);
  if (out <= 0) return null;
  const long = (TOWER.inner + TOWER.wide) * 2;
  return <g transform={`translate(${fine(100 - long / 2 - (1 - out) * long * 0.62)} -17)`} opacity={Math.min(1, out * 6)}><Tubes w={4.4} d={lattice(long, 11, 15.1)} /></g>;
};
/** Cobwebs and dust from the time before; the fresh glints after it. */
const OldDust: React.FC<{ t: number }> = ({ t }) => {
  if (t > SHEET.drops + SHEET.falls) return null; // the sheet hides it
  const web = (x: number, y: number, kx: number, ky: number) => { const rays = range(5).map((i): Spot => { const a = (i / 4) * (Math.PI / 2); return [x + Math.cos(a) * kx, y + Math.sin(a) * ky]; }); return rays.map((p) => poly([[x, y], p], true)).join("") + [0.36, 0.62, 0.88].map((k) => rays.slice(1).map((p, i) => { const q = rays[i]; return `M${fine(mix(x, q[0], k))} ${fine(mix(y, q[1], k))}Q${fine(mix(x, (p[0] + q[0]) / 2, k * 0.84))} ${fine(mix(y, (p[1] + q[1]) / 2, k * 0.84))} ${fine(mix(x, p[0], k))} ${fine(mix(y, p[1], k))}`; }).join("")).join(""); };
  const shiver = Math.sin(t / 13) * 0.8;
  const d = web(26, 14, 44, 40 + shiver) + web(176, 14, -38, 44 - shiver) + web(24, 184, 30, -34);
  return (
    <g opacity={soft(t, 2, 26)} fill="none">
      <path d={d} stroke="#6E7690" strokeWidth="2" opacity="0.9" /><path d={d} stroke="#fff" strokeWidth="0.8" />
      <g transform={`translate(146 ${fine(66 + 6 * Math.sin(t / 26))})`}><path d="M0 0V-46" stroke="#6E7690" strokeWidth="1" /><path d="M-3 -1L-8 -5L-9 1M3 -1L8 -5L9 1M-3 2L-8 3L-8 8M3 2L8 3L8 8" stroke={INK} strokeWidth="1.3" /><circle r="4" fill="#3A455E" stroke={INK} strokeWidth="1.4" cy="1" /></g>
    </g>
  );
};
/** What happens in front of the object: towers, beam, sheet, dust, and glints when all is new. */
const ScaffoldFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const dust = sheetDustAt(t);
  const glints = [[38, 44, 13], [158, 30, 17], [172, 128, 12], [64, 150, 10]].map(([x, y, r], i) => { const age = t - DONE + 12 - i * 11; return { x, y, r: age < 0 ? 0 : r * bump(age % 96, 0, 50) }; });
  return (
    <OnObject size={size} opacity={seen * soft(t, 0, 18)}>
      <defs><radialGradient id={`${id}b`} cx="0.4" cy="0.36"><stop offset="0" stopColor="#fff" stopOpacity="0.8" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.7" stopColor="#0B1E52" stopOpacity="0.5" /><stop offset="1" stopColor="#0B1E52" stopOpacity="0" /></radialGradient></defs>
      {!isLite && <OldDust t={t} />}
      <Sheet t={t} id={id} />
      <Bridge t={t} />
      <ScaffoldTower side={-1} t={t} /><ScaffoldTower side={1} t={t} />
      {dust.length > 0 && <Dust d={dust.map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#E9E2D6" line="#9A93A8" />}
      {glints.map((g) => <Glint key={g.x} {...g} />)}
    </OnObject>
  );
};
const Glint: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => r < 0.05 ? null : <path opacity={Math.min(1, r / 3).toFixed(3)} d={`M${x} ${fine(y - r)}Q${fine(x + r * 0.12)} ${fine(y - r * 0.12)} ${fine(x + r)} ${y}Q${fine(x + r * 0.12)} ${fine(y + r * 0.12)} ${x} ${fine(y + r)}Q${fine(x - r * 0.12)} ${fine(y + r * 0.12)} ${fine(x - r)} ${y}Q${fine(x - r * 0.12)} ${fine(y - r * 0.12)} ${x} ${fine(y - r)}Z`} fill="#fff" stroke={INK} strokeWidth="1.8" />;

/** Rubble chute: funnels on two chains, one in the other, the last one with a wide mouth. */
const RubbleChute: React.FC<{ chute: Chute; t: number }> = ({ chute, t }) => {
  const list = [...funnelsAt(chute, t)].reverse();
  if (!list.length) return null;
  const funnel = (f: { x: number; y: number }) => poly([[f.x - 12, f.y], [f.x + 12, f.y], [f.x + 8.6, f.y + FUNNEL + 5], [f.x - 8.6, f.y + FUNNEL + 5]]);
  return (
    <g stroke={INK} opacity={soft(t, HANGS - 8, HANGS + 14)}>
      {list.map((f) => (
        <g key={f.i} strokeWidth="1.8">
          <path d={funnel(f)} fill={f.i % 4 === 3 ? "#1F6FEB" : "#FFC53D"} /><path d={poly([[f.x + 4, f.y + 3], [f.x + 11.4, f.y + 3], [f.x + 8.2, f.y + FUNNEL + 4], [f.x + 3, f.y + FUNNEL + 4]])} fill={f.i % 4 === 3 ? "#1554C0" : "#D98E12"} stroke="none" /><path d={`M${fine(f.x - 8.6)} ${fine(f.y + 5)}l1.6 ${FUNNEL - 4}`} stroke="#fff" strokeWidth="1.5" />
          <path d={box(f.x - 13, f.y - 2, 26, 4.4)} fill={f.i % 4 === 3 ? "#6FA3F7" : "#FFE08A"} strokeWidth="1.4" />
        </g>
      ))}
      <path d={[-13.6, 13.6].map((dx) => poly(list.map((f): Spot => [f.x + dx, f.y]), true)).join("")} fill="none" strokeWidth="1.3" strokeDasharray="2.4 1.6" />
      <path d={`M${fine(chute.x - 16)} ${chute.top - 14}H${fine(chute.x + 14)}L${fine(chute.x + 11)} ${chute.top + 2}H${fine(chute.x - 11)}Z`} fill="#8E9BB8" strokeWidth="1.8" /><path d={`M${fine(chute.x - 13)} ${chute.top - 11.4}h24`} stroke="#fff" strokeWidth="1.4" />
    </g>
  );
};
const stone = (x: number, y: number, r: number, turn: number, seed: number) => poly(range(5).map((i): Spot => { const a = turn + (i / 5) * Math.PI * 2; const q = r * mix(0.72, 1.2, pick(seed * 5 + i, "stn")); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86]; }));
/** The skip under the chute; it fills up. 0, 0 = middle of its foot. */
const Skip: React.FC<{ full: number }> = ({ full }) => {
  const heap = 15 * full;
  const there = (i: number) => soft(full * 32 - i, 0, 2.5);
  const lumps = range(30).filter((i) => there(i) > 0);
  return (
    <g stroke={INK} strokeWidth="2">
      <ellipse cx="4" cy="1" rx="60" ry="6" fill={INK} opacity="0.22" stroke="none" />
      <path d="M-50 -34L-44 -39H44L50 -34Z" fill="#7A3A12" strokeWidth="1.6" />
      {full > 0 && <g opacity={soft(full, 0, 0.06)}><path d={`M-44 -33Q-20 ${fine(-36 - heap * 1.1)} 6 ${fine(-37 - heap * 1.5)}T44 -33Z`} fill="#A7A1B4" strokeWidth="1.6" /><path d={lumps.map((i) => { const x = mix(-36, 38, pick(i, "skh")); const top = heap * 1.35 * (1 - (Math.abs(x - 8) / 50) ** 1.7); return stone(x, -34 - top * mix(0.2, 1, pick(i, "skv")), mix(2.6, 6, pick(i, "skr")) * there(i), i, i); }).join("")} fill="#D8D3DE" strokeWidth="1.2" /><path d={lumps.filter((i) => i % 4 === 1).map((i) => { const x = mix(-34, 36, pick(i, "skp")); return poly(turned(rect(13, 9), x, -36 - heap * 0.7 * (1 - Math.abs(x) / 60), pick(i, "ska") * 3, there(i))); }).join("")} fill="#fff" strokeWidth="1.3" /></g>}
      <g>
        <path d="M-56 -36H56L42 0H-42Z" fill="#F0852D" /><path d="M-53 -29H53L42 0H-42Z" fill="#D86A17" stroke="none" /><path d="M-54 -34H54" stroke="#FFD09A" strokeWidth="2" /><path d="M-56 -36H56L42 0H-42Z" fill="none" />
        <path d="M-28 -35L-22 -1M0 -35V-1M28 -35L22 -1" strokeWidth="3.6" /><path d="M-28 -35L-22 -1M0 -35V-1M28 -35L22 -1" stroke="#F7A258" strokeWidth="1.3" />
        <path d={box(-52, -28, 15, 7) + box(37, -28, 15, 7)} fill="#fff" strokeWidth="1.2" /><path d={[-52, 37].map((x) => poly([[x + 1, -21], [x + 5, -21], [x + 9, -28], [x + 5, -28]]) + poly([[x + 8, -21], [x + 12, -21], [x + 15, -27], [x + 13, -28]])).join("")} fill="#D5241F" stroke="none" />
        <path d={ellipse(-47, -14, 2.8) + ellipse(47, -14, 2.8)} fill="#A9B8D3" strokeWidth="1.3" /><path d="M-16 -9l5 -2M8 -14l6 1M12 -8l3 -1" stroke="#7A3A12" strokeWidth="1.6" />
      </g>
    </g>
  );
};
/** Bucket of the rope hoist with fresh paint and a brush. Hangs from 0, 0. */
const HoistBucket: React.FC<{ turn: number }> = ({ turn }) => (
  <g transform={`rotate(${fine(turn)})`} stroke={INK} strokeWidth="1.8">
    <path d="M0 0V8M-9 24Q-9 8 0 8T9 24" fill="none" strokeWidth="1.6" /><path d="M-3 12L-8 -2L-4.5 -3.5L0 11Z" fill={PINE.mid} strokeWidth="1.2" transform="translate(4 8)" />
    <path d="M-11 20L-8.5 40H8.5L11 20Z" fill="#22A05A" /><path d="M3 21L2.5 39H8L10.4 21Z" fill="#17804A" stroke="none" /><path d={ellipse(0, 20, 11, 3)} fill="#FFE08A" strokeWidth="1.5" /><path d="M-6 26L-5 36" stroke="#fff" strokeWidth="1.5" />
  </g>
);
const Winch: React.FC<{ spin: number }> = ({ spin }) => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="0" cy="1" rx="19" ry="3.6" fill={INK} opacity="0.2" stroke="none" /><path d={box(-16, -5, 32, 5)} fill="#5A6A8C" /><path d={box(5, -20, 11, 15)} fill="#D5402F" /><path d="M7 -16H14M7 -12.5H14M7 -9H14" strokeWidth="1" />
    <g transform={`translate(-5 -12) rotate(${fine(spin)})`}><circle r="9" fill="#FFC53D" /><circle r="5.6" fill={PINE.light} strokeWidth="1.2" /><path d="M0 -9V9M-9 0H9" strokeWidth="1.3" /><circle r="2" fill={INK} /></g>
  </g>
);
/** A cat on the barrier follows every load of rubble with its head. */
const SiteCat: React.FC<{ t: number; thuds: number[] }> = ({ t, thuds }) => {
  const looks = Math.min(1, thuds.reduce((sum, age) => sum + nudge(age, 12), 0));
  const start = -1.4 * looks; // it sits up for a moment
  const tail = Math.sin(t / 19) * 7;
  const lid = 1 - 0.92 * bump(t % 97, 40, 52);
  return (
    <g transform={`translate(0 ${fine(start)})`} stroke={INK} strokeWidth="1.7">
      <path d={`M-7 -2Q-14 4 -12 11Q${fine(-11 + tail * 0.4)} 17 ${fine(-6 + tail)} 17`} fill="none" strokeWidth="5" /><path d={`M-7 -2Q-14 4 -12 11Q${fine(-11 + tail * 0.4)} 17 ${fine(-6 + tail)} 17`} fill="none" stroke="#5B6072" strokeWidth="2.4" />
      <path d="M-9 0Q-11 -13 -2 -17Q6 -18 7 -8L8 0Z" fill="#5B6072" /><path d="M2 0Q1 -8 5 -12Q8 -6 8 0Z" fill="#fff" strokeWidth="1.2" />
      <g transform={`translate(3 -19) rotate(${fine(8 + 5 * Math.sin(t / 31) + 6 * looks)})`}><path d="M-7 -3L-7.5 -11L-2.5 -7H2.5L7.5 -11L7 -3Q8 5 0 6T-7 -3Z" fill="#5B6072" /><path d="M-3 2Q0 -1 3 2Q2 5.6 0 5.6T-3 2Z" fill="#fff" stroke="none" /><path d={ellipse(-3, -1.5, 1.6, 1.9 * lid) + ellipse(3.2, -1.5, 1.6, 1.9 * lid)} fill="#FFE08A" strokeWidth="1" /><path d={[-2.7, 3.5].map((ex) => `M${ex} ${fine(-1.5 - 1.1 * lid)}v${fine(2.2 * lid)}`).join("")} strokeWidth="1.1" /><path d="M-1 1.5H1L0 2.7Z" fill="#F2809A" strokeWidth="0.6" /></g>
    </g>
  );
};
const Barrier: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="1.7">
    <ellipse cx="0" cy="1" rx="36" ry="3.6" fill={INK} opacity="0.2" stroke="none" /><path d="M-26 0V-30M26 0V-30" strokeWidth="4.2" /><path d={box(-33, -4, 14, 4) + box(19, -4, 14, 4)} fill="#5A6A8C" />
    <path d={box(-34, -28, 68, 9) + box(-34, -14, 68, 6)} fill="#fff" /><path d={range(5).map((i) => poly([[-32 + i * 14, -19], [-25 + i * 14, -19], [-21 + i * 14, -28], [-28 + i * 14, -28]]) + poly([[-32 + i * 14, -8], [-25 + i * 14, -8], [-22 + i * 14, -14], [-29 + i * 14, -14]])).join("")} fill="#D5241F" stroke="none" /><path d={box(-34, -28, 68, 9) + box(-34, -14, 68, 6)} fill="none" />
    {[-26, 26].map((x, i) => <g key={x} transform={`translate(${x} -30)`}><path d="M-3 0H3V-2H-3Z" fill={INK} /><circle cy="-7" r="5" fill={blend("#C98B1E", "#FFC53D", 0.5 + 0.5 * Math.sin(t / 12 + i * 3))} /><path d="M-2 -9a3 3 0 0 1 3 -1.5" fill="none" stroke="#fff" strokeWidth="1.2" /></g>)}
  </g>
);
/** The little blue cabin every building site has, with a heart cut into its door. */
const Cabin: React.FC = () => (
  <g stroke={INK} strokeWidth="1.9">
    <ellipse cx="2" cy="1" rx="24" ry="4" fill={INK} opacity="0.2" stroke="none" /><path d={box(-18, -56, 36, 56)} fill="#3E9BC9" /><path d={box(9, -56, 9, 56)} fill="#2A779F" stroke="none" /><path d={box(-18, -56, 36, 56)} fill="none" /><path d="M-21 -56Q0 -68 21 -56Z" fill="#F4F7FC" /><path d={box(-13, -49, 21, 46)} fill="#56B4E0" strokeWidth="1.5" />
    <path d="M-2.5 -31Q-9 -36 -7.5 -39.5Q-5 -42 -2.5 -38.5Q0 -42 2.5 -39.5Q4 -36 -2.5 -31Z" fill={INK} stroke="none" /><path d="M4 -24V-19" strokeWidth="2.2" /><path d="M-11 -46V-6" stroke="#CFEAF8" strokeWidth="1.4" /><path d={[-46, -43, -40].map((y) => `M11 ${y}h5`).join("")} strokeWidth="1.1" />
  </g>
);
/** Old town houses across the street, pale; one of them wears a scaffold as well. */
const OldStreet: React.FC = () => {
  const houses = [[-188, 58, 92, "#F6DFCB"], [-130, 50, 104, "#E6E3F3"], [-80, 62, 88, "#DDEBE0"], [-18, 54, 108, "#F7E6C8"], [36, 60, 94, "#E3E8F6"], [96, 52, 102, "#F6DFCB"], [148, 44, 90, "#DDEBE0"]] as const;
  const [roofs, panes, trims] = [["", ""], ["", ""], ["", ""]].map(([a]) => a);
  const draw = houses.reduce((all, [x, w, h]) => {
    all.roofs += `M${x - 1.5} ${-h}L${x + 7} ${-h - 17}H${x + w - 7}L${x + w + 1.5} ${-h}Z`;
    all.trims += box(x - 1, -h - 1, w + 2, 4) + box(x, -26, w, 2.5);
    const count = w > 53 ? 4 : 3;
    range(3).forEach((row) => range(count).forEach((i) => { const px = x + (w * (i + 0.5)) / count - 4; const py = -h + 11 + row * ((h - 38) / 3); all.panes += `M${fine(px)} ${fine(py + 14)}V${fine(py + 3)}Q${fine(px + 4)} ${fine(py - 1)} ${fine(px + 8)} ${fine(py + 3)}V${fine(py + 14)}ZM${fine(px + 4)} ${fine(py + 1)}v13M${fine(px)} ${fine(py + 6)}h8`; }));
    range(2).forEach((i) => { all.panes += box(x + 6 + i * (w - 26), -20, 14, i ? 20 : 14); });
    return all;
  }, { roofs, panes, trims });
  return (
    <g stroke="#A596A0" strokeWidth="1.2">
      <path d={draw.roofs} fill="#D9A79A" />{houses.map(([x, w, h, color]) => <path key={x} d={box(x, -h, w, h)} fill={color} />)}<path d={draw.trims} fill="#fff" strokeWidth="0.8" /><path d={draw.panes} fill="#F4F8FF" strokeWidth="0.9" />
      <path d={`M-20 0V-114M8 0V-114M38 0V-114${range(4).map((i) => `M-20 ${-28 * (i + 1)}H38M-20 ${-28 * i}L8 ${-28 * (i + 1)}`).join("")}`} fill="none" stroke="#8E93AE" strokeWidth="1.6" />
    </g>
  );
};

/** Two scaffold towers rise beside the object, a sheet hides it; knocks send rubble down a chute into a skip; then it is as new. */
export const ScaffoldRise: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const { isShort, left, foot, words, site, place, half } = siteOf(zone, W, H, u);
  const edge = (words.half - 6 + half) / 2;
  const street = isShort ? foot - 34 * site : BASE + 4;
  const heap = street - 42 * site; // height of the rim of the skip
  const reach = isShort ? edge : TOWER.inner + TOWER.wide + 17;
  const deck = BASE - 2 * LEVEL;
  const chute: Chute = { x: 100 + reach, top: deck - 8, end: heap - 20 * site, heap };
  const { flying, full } = rubbleAt(chute, t);
  const thuds = thudsAt(chute, t);
  const hoist = hoistAt(t);
  const ropeX = 100 - reach;
  const arm = BASE - LEVELS * LEVEL - 4;
  const bucketY = mix(street - 48 * site, deck - 34, hoist.high);
  const sunk = isShort ? (1 - soft(t, -4, 36)) * 130 * site : 0;
  const put = (x: number, y: number, k: number, children: React.ReactNode) => <g transform={`translate(${fine(x)} ${fine(y + sunk)}) scale(${(site * k).toFixed(3)})`}>{children}</g>;
  const hasArm = t > 58;
  const puffs = thuds.map((age, n) => range(6).map((i) => { const k = 1 - Math.exp(-age / 20); const seed = i + n * 7; return ellipse(chute.x - 30 * site + (i - 2.5) * 13 * k * site * 1.5, heap - 5 - k * mix(4, 26, pick(seed, "tdy")) * site, mix(4, 10, pick(i, "tdr")) * (0.4 + k) * soft(age, 0, 16) * (1 - soft(age, 16, 70)) * site); }).join("")).join("");
  return (
    <Full opacity={seen * soft(t, 0, 18)}>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D5D9E4" /><stop offset="1" stopColor="#B3BACB" /></linearGradient></defs>
      <g transform={place}>
        {isShort ? (
          <g transform={`translate(100 ${fine(foot + sunk)}) scale(${site.toFixed(3)})`}>
            <g transform={`translate(0 -54) scale(1 ${Math.min(1, ((foot - words.bottom) / site - 62) / 126).toFixed(3)})`}><OldStreet /></g>
            <path d="M-184 -56H184V4H-184Z" fill={`url(#${id}g)`} stroke={INK} strokeWidth="2.2" />
            <path d={range(4).map((row) => `M-184 ${-46 + row * 12}H184${range(16).map((i) => `M${-184 + i * 25 + (row % 2) * 12} ${-46 + row * 12}v12`).join("")}`).join("")} stroke="#8D97AF" strokeWidth="1" fill="none" /><path d="M-184 -54H184" stroke="#fff" strokeWidth="1.8" />
          </g>
        ) : (
          <g>
            {[-1, 1].map((side) => <g key={side} transform={`translate(${fine(100 + side * half * 0.62)} ${BASE + 3}) scale(1.05 1.25)`}><OldStreet /></g>)}
            <path d={box(left - 4, BASE + 3, half * 2 + 8, 15)} fill="#C3CAD9" stroke={INK} strokeWidth="2.2" /><path d={range(Math.ceil(half / 13)).map((i) => `M${fine(left + 8 + i * 26)} ${BASE + 4}v13`).join("")} stroke="#8D97AF" strokeWidth="1.2" />
          </g>
        )}
        {isShort && <path d={box(left - 4, BASE + 5, half * 2 + 8, 6)} fill="#C3CAD9" stroke={INK} strokeWidth="2" opacity={soft(t, 0, 22)} />}
        {/* the hoist: arm with pulley, rope, bucket, winch */}
        {hasArm && <g opacity={soft(t, 58, 82)}><Tubes w={3.6} d={`M${100 - TOWER.inner - TOWER.wide + 8} ${arm + 22}L${fine(ropeX - 2)} ${arm + 3}M${100 - TOWER.inner - TOWER.wide + 10} ${arm + 3}H${fine(ropeX - 4)}`} />
          <path d={`M${fine(ropeX + 3)} ${arm + 7}V${fine(bucketY + 1)}M${fine(ropeX - 3.4)} ${arm + 7}V${fine(street - 14 * site)}`} stroke={INK} strokeWidth="1.5" /><g transform={`translate(${fine(ropeX)} ${arm + 7}) rotate(${fine(hoist.high * 900)})`} stroke={INK} strokeWidth="1.6"><circle r="5" fill="#FFC53D" /><path d="M-4 0H4M0 -4V4" strokeWidth="1" /></g></g>}
        {put(ropeX, street + 3 * site, 1, <Winch spin={hoist.high * 900} />)}
        {hasArm && <g transform={`translate(${fine(ropeX + 3)} ${fine(bucketY)}) scale(${(site * 0.92).toFixed(3)})`} opacity={soft(t, 58, 82)}><HoistBucket turn={hoist.sway} /></g>}
        {isShort && <>{put(100 - 112 * site, street - 2 * site, 1, <Cabin />)}{put(100 - 34 * site, street + 12 * site, 1, <><Barrier t={t} /><g transform="translate(-4 -28)"><SiteCat t={t} thuds={thuds} /></g></>)}</>}
        {!isShort && <>{put(left + 60, street, 0.95, <Cabin />)}{put(left + 128, street + 4, 0.9, <><Barrier t={t} /><g transform="translate(-4 -28)"><SiteCat t={t} thuds={thuds} /></g></>)}</>}
        {put(isShort ? 100 + 124 * site : chute.x + 34 * site, street + (isShort ? 10 : 4) * site, 1, <Skip full={full} />)}
        {/* where the tower stands far from the chute, a gangway leads to it */}
        {reach > TOWER.inner + TOWER.wide + 24 && t > 34 && <g opacity={soft(t, 34, 58)}><Tubes w={3.6} d={`M${100 + TOWER.inner + TOWER.wide} ${deck + 34}L${fine(chute.x - 14)} ${deck + 2}M${100 + TOWER.inner + TOWER.wide} ${deck - 24}H${fine(chute.x - 12)}V${deck}`} /><path d={box(100 + TOWER.inner + TOWER.wide, deck - 4, chute.x - 112 - TOWER.inner - TOWER.wide, 6)} fill={PINE.mid} stroke={INK} strokeWidth="1.8" /></g>}
        <RubbleChute chute={chute} t={t} />
        {flying.length > 0 && <><path d={flying.filter(({ seed }) => seed % 4).map((p) => stone(p.x, p.y, p.r * site, p.turn, p.seed)).join("")} fill="#D8D3DE" stroke={INK} strokeWidth="1.5" /><path d={flying.filter(({ seed }) => seed % 4 === 0).map((p) => poly(turned(rect(11 * site, 8 * site), p.x, p.y, p.turn))).join("")} fill="#fff" stroke={INK} strokeWidth="1.5" /></>}
        {puffs && <Dust d={puffs} fill="#E9E2D6" line="#9A93A8" />}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ PaintRoller */
const PAINT = { wall: "#FFC53D", wallWet: "#EBA31E", wallDeep: "#C97F0C", base: "#1F6FEB", baseWet: "#1650B4", baseDeep: "#0F3E92", tape: "#EFDCA8", tapeEdge: "#B99A55" };

/** The painted lanes: rough where the sleeve has just been, smooth and lighter when they are dry. */
const PaintedField: React.FC<{ t: number; isLite: boolean }> = ({ t, isLite }) => {
  const stripe = stripeAt(t);
  const rough = (seed: number) => (pick(seed, "rgh") - 0.5) * 3.4;
  return (
    <g>
      {strokesAt(t).map(({ now, from, to, left, right, wet, i, isUp }) => {
        const steps = 9;
        const [low, high] = isUp ? [from + 9, now - 7 - 18 * (1 - ramp(now - to, 0, 26))] : [now + 7, -99];
        // the upper end follows the roof, the working end is ragged
        const top = range(steps).map((q): Spot => { const x = mix(left, right, q / (steps - 1)); return [x, Math.max(roofAt(x), high + (isUp ? rough(i * 40 + q) : 0))]; });
        const bottom = range(steps).map((q): Spot => { const x = mix(left, right, q / (steps - 1)); return [x, Math.max(roofAt(x), Math.min(SKIRT, low + (isUp ? 0 : rough(i * 40 + q))))]; });
        const edge = (x: number, seed: number) => range(8).map((q): Spot => { const [a, b] = [top[x === left ? 0 : steps - 1][1], bottom[x === left ? 0 : steps - 1][1]]; return [x + rough(seed + q) * 0.5, mix(a, b, (q + 0.5) / 8)]; });
        const outside = i === 0 ? left : right;
        const sides = [i === 0 ? [] : edge(left, i * 90), i === LANES - 1 ? [] : edge(right, i * 90 + 30)];
        const [y0, y1] = [Math.max(...top.map((p) => p[1])), Math.min(...bottom.map((p) => p[1]))];
        return (
          <g key={i} data-edge={outside === left ? "left" : undefined}>
            <path d={poly([...top, ...sides[1], ...bottom.reverse(), ...sides[0].reverse()])} fill={blend(PAINT.wall, PAINT.wallWet, wet * 0.8)} />
            {!isLite && y1 > y0 + 8 && wet > 0.02 && <><path d={range(4).map((q) => { const x = mix(left + 5, right - 5, (q + 0.5) / 4) + rough(i * 7 + q); return `M${fine(x)} ${fine(y0 + 5 + pick(i * 5 + q, "shn") * 20)}V${fine(Math.max(y0 + 6, y1 - 4 - pick(i * 5 + q, "she") * 40))}`; }).join("")} stroke="#FFF3CC" strokeWidth="2.2" opacity={(0.75 * wet).toFixed(2)} />
              <path d={range(26).map((q) => { const y = mix(y0, y1, pick(i * 60 + q, "nay")); const x = mix(left + 2, right - 2, pick(i * 60 + q, "nax")); return ellipse(x, y, 1.5, 1); }).join("")} fill={PAINT.wallDeep} opacity={(0.4 * wet).toFixed(2)} /></>}
            {i > 0 && <path d={`M${fine(left + 3)} ${fine(Math.max(y0, roofAt(left)) + 2)}V${fine(y1)}`} stroke={PAINT.wallDeep} strokeWidth="1.5" opacity={(0.16 + 0.4 * wet).toFixed(2)} />}
          </g>
        );
      })}
      {dripsAt(t).map((d) => <g key={d.x}><path d={`M${fine(d.x - d.r * 0.7)} ${fine(d.from)}L${fine(d.x - d.r)} ${fine(d.y)}A${fine(d.r)} ${fine(d.r)} 0 0 0 ${fine(d.x + d.r)} ${fine(d.y)}L${fine(d.x + d.r * 0.7)} ${fine(d.from)}Z`} fill={PAINT.wallWet} stroke={PAINT.wallDeep} strokeWidth="0.7" /><path d={`M${fine(d.x - d.r * 0.4)} ${fine(d.y - 3)}v2.6`} stroke="#fff" strokeWidth="1" /></g>)}
      {stripe.isThere && (
        <g>
          <path d={poly([...range(9).map((q): Spot => [Math.max(FIELD.left, stripe.from + (rough(q + 900) * soft(stripe.from - FIELD.left, 0, 16) - 6) * soft(FIELD.right - stripe.from, 0, 16)), mix(STRIPE.top, SKIRT, q / 8)]), [FIELD.right, SKIRT], [FIELD.right, STRIPE.top]])} fill={blend(PAINT.base, PAINT.baseWet, stripe.wet * 0.8)} />
          <path d={range(3).map((q) => `M${fine(Math.max(FIELD.left + 4, stripe.from + 4 + q * 9))} ${fine(STRIPE.top + 7 + q * 11)}H${FIELD.right - 8 - q * 13}`).join("")} stroke="#9CC4FF" strokeWidth="2" opacity={(0.7 * stripe.wet).toFixed(2)} />
          <path d={`M${fine(Math.max(FIELD.left, stripe.from - 6))} ${STRIPE.top}H${FIELD.right}`} stroke={PAINT.baseDeep} strokeWidth="1.5" opacity="0.7" />
        </g>
      )}
    </g>
  );
};
/** Masking tape round the field with paint on its inner half; the roll that lays it, the ball it becomes. */
const MaskingTape: React.FC<{ t: number }> = ({ t }) => {
  const { laid, pulled, roll, ball } = tapeAt(t);
  const strip = poly(outlineBetween(pulled, laid), true);
  const head = onOutline(laid);
  const front = onOutline(pulled);
  const paintedTo = Math.min(1, ramp(t, ...TIMES.paint));
  const isLaying = t > TIMES.tape[0] - 8 && t < TIMES.tape[1] + 34;
  const drop = Math.max(0, t - TIMES.tape[1]);
  return (
    <g fill="none" strokeLinecap="butt" strokeLinejoin="miter">
      {laid > pulled + 0.5 && <><path d={strip} stroke={PAINT.tapeEdge} strokeWidth={TAPE + 1.6} /><path d={strip} stroke={PAINT.tape} strokeWidth={TAPE - 0.6} /><path d={strip} stroke="#fff" strokeWidth="0.9" strokeDasharray="2.5 5" opacity="0.8" /></>}
      {/* smears of paint on the tape itself */}
      {paintedTo > 0 && laid > pulled + 0.5 && <path d={range(46).flatMap((i) => { const way = ((i + 0.5) / 46) * AROUND; const at = onOutline(way); const fresh = soft(mix(FIELD.left, FIELD.right, paintedTo) - at.x, 0, 26); if (way < pulled || !fresh) return []; const [nx, ny] = [-Math.sin(at.angle), Math.cos(at.angle)]; return [poly(turned(rect(13, 4.6 * mix(0.6, 1.3, pick(i, "tpp"))), at.x + nx * 1.8, at.y + ny * 1.8, at.angle, fresh))]; }).join("")} fill={blend(PAINT.wall, PAINT.wallWet, 0.4)} />}
      {isLaying && (
        <g transform={`translate(${fine(head.x + rollOn(drop, 10))} ${fine(head.y)}) rotate(${fine((head.angle * 180) / Math.PI)}) translate(0 ${fine(-roll - 2)}) rotate(${fine((laid / roll) * 57.3)}) scale(${(soft(t, TIMES.tape[0] - 8, TIMES.tape[0] + 10) * (1 - soft(drop, 4, 34))).toFixed(4)})`} stroke={INK}>
          <circle r={roll} fill={PAINT.tape} strokeWidth="2" /><circle r={roll * 0.78} strokeWidth="0.8" stroke={PAINT.tapeEdge} /><circle r={roll * 0.6} fill="#D9A25A" strokeWidth="1.6" /><circle r={roll * 0.42} fill="#F4EEFB" strokeWidth="1.4" /><path d={`M0 ${fine(-roll * 0.42)}V${fine(-roll * 0.6)}`} strokeWidth="1.4" />
        </g>
      )}
      {pulled > 0 && t < TIMES.peel[1] && (
        <g>
          <path opacity={(1 - soft(t, TIMES.peel[1] - 9, TIMES.peel[1])).toFixed(3)} d={`M${fine(front.x)} ${fine(front.y)}q${fine(Math.cos(front.angle - 1.9) * ball)} ${fine(Math.sin(front.angle - 1.9) * ball)} ${fine(Math.cos(front.angle - 1.2) * ball * 1.6)} ${fine(Math.sin(front.angle - 1.2) * ball * 1.6)}`} stroke={INK} strokeWidth="5" /><path opacity={(1 - soft(t, TIMES.peel[1] - 9, TIMES.peel[1])).toFixed(3)} d={`M${fine(front.x)} ${fine(front.y)}q${fine(Math.cos(front.angle - 1.9) * ball)} ${fine(Math.sin(front.angle - 1.9) * ball)} ${fine(Math.cos(front.angle - 1.2) * ball * 1.6)} ${fine(Math.sin(front.angle - 1.2) * ball * 1.6)}`} stroke={PAINT.wall} strokeWidth="2.6" />
          <TapeBall x={front.x + Math.cos(front.angle - 1.2) * ball * 1.8} y={front.y + Math.sin(front.angle - 1.2) * ball * 1.8} r={ball} turn={pulled / Math.max(4, ball)} />
        </g>
      )}
    </g>
  );
};
/** Crumpled tape: strips lie over each other in all directions, sticky side and painted side. */
const TapeBall: React.FC<{ x: number; y: number; r: number; turn: number }> = ({ x, y, r, turn }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine((turn * 180) / Math.PI)}) scale(${(r / 12).toFixed(3)})`} stroke={INK} strokeWidth="1.5">
    <path d={poly(range(11).map((i): Spot => { const a = (i / 11) * Math.PI * 2; const q = 12 * mix(0.86, 1.14, pick(i, "tbl")); return [Math.cos(a) * q, Math.sin(a) * q]; }))} fill={PAINT.tape} strokeWidth="2" />
    <path d="M-11 -3L4 -11L8 -6L-9 3ZM-6 9L10 1L11 6L-2 12Z" fill={PAINT.wall} strokeWidth="1.1" /><path d="M-3 -4L3 11L8 9L2 -6Z" fill="#F8ECC8" strokeWidth="1.1" /><path d="M-9 4L-4 7M4 -9L7 -4M-2 0L4 -2" fill="none" strokeWidth="0.9" stroke={PAINT.tapeEdge} />
  </g>
);
/** A paint roller seen from the front; `yaw` turns it to its narrow side, `free` = down to where its handle may reach. */
const PaintTool: React.FC<{ tool: Tool; wide: number; r: number; color: string; deep: string; scale: number; loaded: number; free: number; speed?: number }> = ({ tool, wide, r, color, deep, scale, loaded, free, speed = 0 }) => {
  // near the words, and in the tray, the handle leans towards us: it looks short
  const lean = mix(Math.min(1, Math.max(0.34, (free - tool.y - r - 14) / 44)), 1, Math.sin(tool.yaw) ** 4);
  const flat = Math.max(0.3, Math.abs(Math.cos(tool.yaw)));
  const half = (wide / 2) * flat;
  const nap = range(5).map((i) => { const a = tool.spin + (i / 5) * Math.PI * 2; return Math.cos(a) > 0.1 ? `M${fine(-half + 2)} ${fine(Math.sin(a) * r)}q${fine(half - 2)} ${fine(1.6)} ${fine(half * 2 - 4)} 0` : ""; }).join("");
  const arm = half + 6;
  return (
    <g transform={`translate(${fine(tool.x)} ${fine(tool.y)}) rotate(${fine(tool.tilt)}) scale(${scale.toFixed(3)})`} stroke={INK} strokeWidth="1.9">
      <path d={`M${fine(half)} 0H${fine(arm)}V${fine(r + 9)}Q${fine(arm)} ${fine(r + 13)} ${fine(arm - 4 * flat)} ${fine(r + 13)}H${fine(4 * flat)}Q0 ${fine(r + 13)} 0 ${fine(r + 13 + 5 * lean)}V${fine(r + 13 + 11 * lean)}`} fill="none" strokeWidth="5" /><path d={`M${fine(half)} 0H${fine(arm)}V${fine(r + 9)}Q${fine(arm)} ${fine(r + 13)} ${fine(arm - 4 * flat)} ${fine(r + 13)}H${fine(4 * flat)}Q0 ${fine(r + 13)} 0 ${fine(r + 13 + 5 * lean)}V${fine(r + 13 + 11 * lean)}`} fill="none" stroke="#DCE5F2" strokeWidth="2" />
      <g transform={`translate(0 ${fine(r + 13)}) scale(1 ${lean.toFixed(3)}) translate(0 ${fine(-r - 13)})`}><path d={`M-4 ${fine(r + 22)}H4L5 ${fine(r + 30)}Q3.4 ${fine(r + 40)} 5 ${fine(r + 52)}Q5 ${fine(r + 57)} 0 ${fine(r + 57)}T-5 ${fine(r + 52)}Q-3.4 ${fine(r + 40)} -5 ${fine(r + 30)}Z`} fill="#D5402F" /><path d={`M-2 ${fine(r + 27)}V${fine(r + 48)}`} stroke="#FF9A8A" strokeWidth="1.5" /><path d={ellipse(0, r + 53, 1.3)} fill={INK} stroke="none" /></g>
      <path d={`M${fine(-half)} ${-r}H${fine(half)}Q${fine(half + 2.4)} 0 ${fine(half)} ${r}H${fine(-half)}Q${fine(-half - 2.4)} 0 ${fine(-half)} ${-r}Z`} fill={blend("#FBF7EC", color, loaded)} />
      <path d={`M${fine(-half)} ${fine(r * 0.35)}H${fine(half)}V${fine(r - 1)}H${fine(-half)}Z`} fill={blend("#D9D2C0", deep, loaded)} stroke="none" opacity="0.8" /><path d={nap} fill="none" stroke={blend("#C9C0AA", deep, loaded)} strokeWidth="1.3" opacity={(1 - soft(speed / r, 0.35, 1.2)).toFixed(3)} /><path d={`M${fine(-half + 3)} ${fine(-r + 3)}H${fine(half - 6)}`} stroke="#fff" strokeWidth="1.7" opacity="0.85" />
      <path d={`M${fine(-half)} ${-r}Q${fine(-half - 2.4)} 0 ${fine(-half)} ${r}`} fill="none" />
    </g>
  );
};

const PaintTin: React.FC<{ x: number; y: number; color: string; deep: string; k?: number }> = ({ x, y, color, deep, k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} stroke={INK} strokeWidth="1.8">
    <ellipse cx="2" cy="1" rx="18" ry="3.4" fill={INK} opacity="0.2" stroke="none" /><path d="M-14 -28V-2Q0 2.5 14 -2V-28Z" fill="#DCE5F2" /><path d="M7 -26V0Q11 -0.5 14 -2V-28Z" fill="#8E9BB8" stroke="none" /><path d="M-14 -21V-7Q0 -3 14 -7V-21Q0 -17 -14 -21Z" fill={color} strokeWidth="1.4" /><path d="M-6 -16H3M-6 -12.5H-1" stroke="#fff" strokeWidth="1.6" />
    <path d={ellipse(0, -28, 14, 4)} fill="#F4F7FC" /><path d={ellipse(0, -28, 11.4, 2.9)} fill={color} strokeWidth="1.2" /><path d="M-7 -28.5Q-2 -30 2 -28.5" stroke="#fff" strokeWidth="1.2" fill="none" /><path d="M8 -25.5Q9 -17 10.5 -16T12.8 -25" fill={color} stroke={deep} strokeWidth="1" />
  </g>
);
const PaintTray: React.FC = () => (
  <g stroke={INK} strokeWidth="1.9">
    <ellipse cx="2" cy="6" rx="42" ry="5" fill={INK} opacity="0.2" stroke="none" /><path d="M-40 -9L-34 5H34L40 -9Z" fill="#3A455E" /><path d="M-40 -9H40L36 -3H-36Z" fill={PAINT.wallWet} strokeWidth="1.4" /><path d="M-30 -7H-8M2 -6.5H20" stroke="#FFF3CC" strokeWidth="1.5" /><path d="M-31 0H-20M-14 0H-2" stroke="#7485A8" strokeWidth="1.3" /><path d="M22 -3Q23 3 25 3T28 -3" fill={PAINT.wall} strokeWidth="1" />
  </g>
);
/** A folding ladder with the sign every wet wall in Germany gets. */
const Ladder: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="1.9">
    <ellipse cx="4" cy="1" rx="40" ry="4.5" fill={INK} opacity="0.2" stroke="none" /><path d="M14 -92L38 -6M10 -92L20 -6" fill="none" strokeWidth="4.6" /><path d="M14 -92L38 -6M10 -92L20 -6" fill="none" stroke="#8E9BB8" strokeWidth="1.8" />
    <path d={range(5).map((i) => { const k = (i + 1) / 6; return box(-9 - 19 * k, -92 + 90 * k, 22 + 15 * k, 4); }).join("")} fill="#DCE5F2" strokeWidth="1.5" /><path d="M-6 -94L-30 0M12 -94L10 0" fill="none" strokeWidth="6" /><path d="M-6 -94L-30 0M12 -94L10 0" fill="none" stroke="#DCE5F2" strokeWidth="2.6" /><path d={box(-12, -98, 30, 6)} fill="#D5402F" /><path d="M-34 0h8v-4h-7ZM6 0h8v-4h-8Z" fill={INK} />
    <g transform={`translate(-1 -80) rotate(${fine(-3 + 2.4 * Math.sin(t / 19))})`}><path d="M0 -8L-17 0M0 -8L17 0" strokeWidth="1.1" fill="none" /><path d="M-23 0H23V25H-23Z" fill="#fff" /><path d="M-23 0H23V5H-23Z" fill="#D5241F" /><text y="13.5" textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize="8.5" fill={INK} stroke="none">FRISCH</text><text y="22" textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize="8.5" fill={INK} stroke="none">GESTRICHEN</text></g>
  </g>
);
/** The painter's radio: it hums along, notes rise from it. */
const PaintRadio: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="1" cy="1" rx="22" ry="3" fill={INK} opacity="0.2" stroke="none" /><path d="M11 -24L22 -46" strokeWidth="2.2" /><circle cx="22" cy="-46" r="1.6" fill="#D5402F" strokeWidth="1" /><path d="M-10 -24Q-10 -31 0 -31T10 -24" fill="none" strokeWidth="3" /><path d="M-20 -21Q-20 -24 -17 -24H17Q20 -24 20 -21V0H-20Z" fill="#22A05A" /><path d="M-20 -5H20V0H-20Z" fill="#17804A" stroke="none" />
    <circle cx="-9" cy="-12" r={fine(7.3 + Math.sin(t * 0.22) * 0.4)} fill="#26324E" /><circle cx="-9" cy="-12" r="2.6" fill="#8E9BB8" strokeWidth="1" /><path d={box(2, -20, 14, 6)} fill="#FFE59A" strokeWidth="1.3" /><path d={`M${fine(5 + 4 * (0.5 + 0.5 * Math.sin(t / 60)))} -19.5v5`} stroke="#D5241F" strokeWidth="1.2" /><circle cx="5" cy="-8" r="2.2" fill="#DCE5F2" strokeWidth="1" /><circle cx="13" cy="-8" r="2.2" fill="#DCE5F2" strokeWidth="1" />
    {range(3).map((i) => { const k = (t / 78 + i / 3) % 1; const x = 4 + i * 4 + Math.sin(k * 7 + i) * 5; const y = -34 - k * 44; return <g key={i} transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(12 * Math.sin(k * 6 + i))})`} opacity={fine(Math.min(1, k * 6) * Math.min(1, (1 - k) * 3))}><path d="M0 0V-10L7 -12V-2" fill="none" strokeWidth="1.7" /><path d={ellipse(-2.2, 0, 2.7, 2) + ellipse(4.8, -2, 2.7, 2)} fill={INK} stroke="none" /></g>; })}
  </g>
);
/** Trial strokes on the wall of the room; the yellow one wins. */
const Swatches: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[["#6FA3F7", "#1554C0"], [PAINT.wall, PAINT.wallDeep], ["#7FCB9C", "#17804A"]].map(([color, deep], i) => {
      const k = soft(t, 4 + i * 9, 36 + i * 9);
      return k > 0 && <g key={color} transform={`translate(${i * 27} 0)`}><path d={poly([...range(6).map((q): Spot => [(q / 5) * 21, (pick(q + i * 9, "swt") - 0.5) * 3]), ...range(6).map((q): Spot => [21 - (q / 5) * 21, 36 * k + (pick(q + i * 9, "swb") - 0.5) * 7])])} fill={color} stroke={deep} strokeWidth="1.3" /><path d={`M4 4V${fine(26 * k)}M9 5V${fine(20 * k)}`} stroke="#fff" strokeWidth="1.3" opacity="0.7" /></g>;
    })}
    <path d="M22 16Q20 -9 38 -8T55 18T36 44T23 14" fill="none" stroke="#D5241F" strokeWidth="2.6" strokeDasharray="150" strokeDashoffset={fine(150 * (1 - soft(t, 40, 74)))} opacity={soft(t, 40, 44)} />
  </g>
);
/** The bright empty room below: window, radiator, floor boards under a sheet. */
const EmptyRoom: React.FC<{ id: string; t: number }> = ({ id, t }) => (
  <g>
    <g transform="translate(-158 -166)" stroke="#8D88B5" strokeWidth="1.5">
      <path d="M0 0H66V84H0Z" fill="#fff" /><path d="M5 5H61V79H5Z" fill="#CFE6FB" /><path d={`M5 60Q18 50 32 58T61 54V79H5Z`} fill="#CBE6CF" strokeWidth="1" /><path d={`M${fine(12 + ((t * 0.08) % 30))} 24q3 -7 10 -5q6 -5 10 2q7 1 5 6h-26q-3 -1 1 -3Z`} fill="#fff" strokeWidth="1" /><path d="M33 5V79M5 34H61" strokeWidth="3" stroke="#fff" /><path d="M31 5V79M35 5V79M5 32H61M5 36H61" strokeWidth="0.8" /><path d="M-4 84H70V89H-4Z" fill="#F4F1FB" />
    </g>
    <g transform="translate(-127 -82) scale(0.9)"><PaintRadio t={t} /></g>
    <path d="M-184 -48H184V4H-184Z" fill={`url(#${id}f)`} stroke={INK} strokeWidth="2.2" /><path d="M-184 -53H184V-47H-184Z" fill="#F7F5FC" stroke={INK} strokeWidth="1.5" />
    <path d={range(4).map((row) => `M-184 ${-38 + row * 11}H184${range(5).map((i) => `M${-184 + i * 84 + (row % 2) * 40} ${-38 + row * 11}v11`).join("")}`).join("")} stroke="#9A6A38" strokeWidth="1" fill="none" />
    {/* daylight from the window lies on the floor */}
    <path d="M-120 -46L-84 -46L-30 2H-96Z" fill="#FFF3CC" opacity="0.55" />
    {/* the painter's sheet: soft edge, folds */}
    <path d="M-176 -20Q-172 -36 -150 -34Q-90 -38 -20 -34T120 -35Q168 -37 172 -22Q180 -8 168 -1Q60 5 -40 1T-170 -1Q-182 -8 -176 -20Z" fill="#F4F0E6" stroke={INK} strokeWidth="1.8" /><path d="M-150 -27Q-90 -31 -40 -26M10 -29Q70 -26 140 -29M-140 -6Q-80 -10 -10 -5M50 -8Q100 -4 150 -9M-30 -32Q-20 -16 -34 0M96 -33Q104 -18 92 -1" fill="none" stroke="#C9C0AA" strokeWidth="1.3" />
    <path d={range(16).map((i) => ellipse(mix(-150, 156, pick(i, "spx")), mix(-28, -5, pick(i, "spy")), mix(1.2, 4, pick(i, "spz")), mix(0.7, 1.9, pick(i, "spz")))).join("")} fill="#9DBADF" />
  </g>
);
/** Moving boxes that wait until the walls are dry. */
const MovingBoxes: React.FC = () => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="2" cy="1" rx="34" ry="4" fill={INK} opacity="0.2" stroke="none" />
    {([[-28, 0, 56, 32, "BÜCHER"], [-20, -32, 42, 27, "KÜCHE"]] as const).map(([x, y, w, h, words]) => (
      <g key={words}>
        <path d={box(x, y - h, w, h)} fill="#D6A56A" /><path d={box(x + w * 0.8, y - h, w * 0.2, h)} fill="#B9854C" stroke="none" /><path d={box(x, y - h, w, h)} fill="none" /><path d={box(x + w * 0.42, y - h, 8, 9)} fill="#F0DDB4" strokeWidth="1" /><path d={`M${x + 3} ${y - h + 2.4}H${x + w * 0.4}`} stroke="#F6D9AC" strokeWidth="1.4" />
        <text x={x + w * 0.42} y={y - h * 0.27} textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize="9.5" fill={INK} stroke="none">{words}</text><path d={`M${x + w * 0.84} ${y - 5}v-7m-2.4 2.4l2.4 -2.4l2.4 2.4`} fill="none" strokeWidth="1.2" />
      </g>
    ))}
    <path d="M-14 -59Q-18 -74 -9 -78M-9 -59Q-7 -72 2 -76M-4 -59Q2 -68 10 -66" fill="none" stroke="#17804A" strokeWidth="2.2" /><path d="M-9 -78Q-20 -82 -20 -72Q-13 -70 -9 -78ZM2 -76Q-5 -84 -9 -74Q-4 -70 2 -76ZM10 -66Q6 -75 0 -68Q3 -62 10 -66Z" fill="#22A05A" strokeWidth="1.3" /><path d="M-18 -67H2L-1 -59H-15Z" fill="#D5402F" />
  </g>
);
const Socket: React.FC<{ x: number; y: number }> = ({ x, y }) => <g transform={`translate(${fine(x)} ${fine(y)})`} stroke={INK} strokeWidth="1.5"><path d="M-9 -9H9V9H-9Z" fill="#fff" /><circle r="6.4" fill="#EEF1F7" strokeWidth="1.2" /><path d={ellipse(-2.8, 0, 1) + ellipse(2.8, 0, 1)} fill={INK} stroke="none" /><path d="M0 -6.4V-4.4M0 6.4V4.4" strokeWidth="1.6" /></g>;

/** A wall is masked with tape, rolled in lanes behind the object, gets a blue stripe; the tape is pulled off and leaves a house with sharp edges. */
export const PaintRoller: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const { isShort, left, right, foot, words, site, place, half } = siteOf(zone, W, H, u);
  const edge = (words.half - 6 + half) / 2;
  const floor = isShort ? foot - 17 * site : SKIRT + 10;
  const sunk = isShort ? (1 - soft(t, -4, 36)) * 130 * site : 0;
  const [trayX, tinX] = isShort ? [100 - 98 * site, 100 + 96 * site] : [left + 150, right - 150];
  const lift = { low: words.bottom + 26, high: words.top - 6 };
  const way: Way = { homeX: trayX, homeY: floor - 15 * site, lane: isShort ? 100 - edge : null, ...lift };
  const small: Way = { homeX: tinX, homeY: floor - 34 * site, lane: isShort ? 100 + edge : null, ...lift };
  const bucket = isShort ? { x: 100 + edge, y: floor - 14 * site } : { x: FIELD.right + 44, y: SKIRT - 6 };
  const tool = rollerAt(way, t);
  const before = rollerAt(way, t - 0.5);
  const mini = smallRollerAt(small, t);
  const size = (at: Tool) => (isShort ? mix(1, site * 0.9, ramp(at.y, words.top, floor)) : 1);
  const tape = tapeAt(t);
  const ball = ballAt(t, { x: bucket.x, y: bucket.y - 6 * site }, tape.ball);
  const put = (x: number, y: number, k: number, children: React.ReactNode) => <g transform={`translate(${fine(x)} ${fine(y + sunk)}) scale(${(site * k).toFixed(3)})`}>{children}</g>;
  const spatter = spatterAt(way, t);
  const drops = fallingAt(way, floor + 4, t);
  const glow = soft(t, TIMES.peel[1] - 4, TIMES.peel[1] + 22);
  const shape = [[FIELD.left, SKIRT], [FIELD.left, FIELD.eaves], [FIELD.x, FIELD.peak], [FIELD.right, FIELD.eaves], [FIELD.right, SKIRT]] as const;
  return (
    <Full opacity={seen * soft(t, 0, 18)}>
      <defs><linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B57A" /><stop offset="1" stopColor="#C98F4E" /></linearGradient></defs>
      <g transform={place}>
        {isShort ? <g transform={`translate(100 ${fine(foot + sunk)}) scale(${site.toFixed(3)})`}><g transform={`translate(0 -48) scale(1 ${Math.min(1, ((foot - words.bottom) / site - 56) / 120).toFixed(3)}) translate(0 48)`}><EmptyRoom id={id} t={t} /></g><g transform="translate(-72 -134)"><Swatches t={t} /></g></g>
          : <><g transform={`translate(${fine(left + 108)} ${SKIRT - 108})`}><Swatches t={t} /></g><path d={box(left - 4, SKIRT + 7, half * 2 + 8, 13)} fill="#D9A566" stroke={INK} strokeWidth="2" /></>}
        {/* a pencil line first, where the tape will go */}
        <path d={poly(shape, true)} fill="none" stroke="#8D88B5" strokeWidth="1.2" strokeDasharray="5 4" opacity={soft(t, 0, 20) * (1 - soft(t, 52, 84))} />
        <PaintedField t={t} isLite={isLite} />
        {glow > 0 && <path d={poly(shape, true)} fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="miter" opacity={glow} />}
        <MaskingTape t={t} />
        <Socket x={isShort ? left + 17 : FIELD.left - 40} y={158} /><Socket x={isShort ? left + 17 : FIELD.left - 40} y={138} />
        {/* skirting board */}
        <g opacity={soft(t, 0, 22)}><path d={box(left - 4, SKIRT, half * 2 + 8, 9)} fill="#F7F5FC" stroke={INK} strokeWidth="2.2" /><path d={`M${fine(left)} ${SKIRT + 2.6}H${fine(right)}`} stroke="#fff" strokeWidth="1.5" /><path d={`M${fine(left)} ${SKIRT + 5.6}H${fine(right)}`} stroke="#A79FC4" strokeWidth="1.1" /></g>
        {spatter.length > 0 && <path d={spatter.map((p) => ellipse(p.x, p.y, p.r)).join("")} fill={PAINT.wallWet} />}
        {put(isShort ? 100 + 42 * site : left + 60, floor - 8 * site, isShort ? 0.94 : 1.1, <Ladder t={t} />)}
        {!isShort && put(right - 36, floor, 0.9, <PaintRadio t={t} />)}
        {put(isShort ? 100 + 134 * site : tinX + 62, floor - (isShort ? 15 : 0) * site, 1, <MovingBoxes />)}
        {put(tinX, floor, 1, <><PaintTin x={0} y={0} color={PAINT.base} deep={PAINT.baseDeep} /><PaintTin x={-29} y={isShort ? 5 : 2} color="#22A05A" deep="#17804A" k={0.86} /></>)}
        {put(trayX, floor, 1, <PaintTray />)}
        {/* drops that fell on the way up */}
        <path d={drops.filter((d) => d.state === "falls").map((d) => ellipse(d.x, d.y, d.r * 0.8, d.r * 1.25)).join("") + drops.filter((d) => d.state === "lies").map((d) => { const k = 1 - Math.exp(-d.age / 9); return ellipse(d.x, floor + 4, d.r * mix(0.8, 2.8 * site, k), d.r * mix(1.25, 0.55 * site, k)) + ellipse(d.x + d.r * 4 * k * site, floor + 3, 1.1 * site * k, 0.7 * site * k); }).join("")} fill={PAINT.wall} stroke={INK} strokeWidth="1.2" />
        {t >= TIMES.small[0] - 20 && t < TIMES.smallBack[1] && <g opacity={(soft(t, TIMES.small[0] - 20, TIMES.small[0] - 2) * (1 - soft(t, TIMES.smallBack[1] - 14, TIMES.smallBack[1]))).toFixed(3)}><PaintTool tool={mini} wide={STRIPE.tall} r={6} color={PAINT.base} deep={PAINT.baseDeep} scale={size(mini) * 0.94} loaded={1} free={mini.y > words.bottom ? 0 : words.top - 3} /></g>}
        <PaintTool tool={{ ...tool, y: tool.y + (t < TIMES.go[0] || t > TIMES.back[1] ? sunk : 0) }} wide={ROLLER.wide} r={ROLLER.r} color={PAINT.wall} deep={PAINT.wallDeep} scale={size(tool)} loaded={soft(t, 10, 38)} speed={Math.abs(tool.y - before.y) * 2} free={tool.y > words.bottom ? 0 : words.top - 3} />
        {ball && <TapeBall {...ball} />}
        {put(bucket.x, bucket.y + 14 * site - (isShort ? 0 : 4), 1, <WasteBucket />)}
      </g>
    </Full>
  );
};
const WasteBucket: React.FC = () => <g stroke={INK} strokeWidth="1.9"><path d="M-15 -22L-11 0Q0 3 11 0L15 -22Q0 -17 -15 -22Z" fill="#5A6A8C" /><path d="M4 -19L3 1Q8 1 11 0L15 -22Q10 -20 4 -19Z" fill="#3A455E" stroke="none" /><path d="M-11 -16L-8.5 -3" stroke="#A9B8D3" strokeWidth="1.6" /><path d="M-15 -22Q0 -17 15 -22" fill="none" /></g>;
const PaintGlints: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  return <OnObject size={size} opacity={seen}>{[[FIELD.left + 14, FIELD.eaves + 6, 12], [FIELD.right - 10, 84, 14], [FIELD.x + 40, 8, 11]].map(([x, y, r], i) => { const age = t - TIMES.peel[1] + 6 - i * 12; return <Glint key={x} x={x} y={y} r={age > 0 ? r * bump(age % 108, 0, 52) : 0} />; })}</OnObject>;
};

/* ------------------------------------------------------------------ TapeMeasure */
const RULER = { face: "#FFD23F", shade: "#E0A211", light: "#FFF0B0", red: "#D5241F" };
/** The steel blade with its marks, which move with it; the hook at its free end. */
const SteelBlade: React.FC<{ course: Course; t: number; isLite: boolean }> = ({ course, t, isLite }) => {
  const long = bladeAt(course, t);
  if (long < 1) return null;
  const side = (way: number, off: number): Spot => { const p = onBlade(course, t, way, long); return [p.x - Math.sin(p.angle) * off, p.y + Math.cos(p.angle) * off]; };
  const ways = range(Math.ceil(long / 7) + 1).map((i) => Math.min(long, i * 7));
  const band = (a: number, b: number) => poly([...ways.map((way) => side(way, a)), ...[...ways].reverse().map((way) => side(way, b))]);
  const half = BLADE / 2;
  const marks = (every: number, not: number, deep: number) => range(Math.floor(long / 4)).map((i) => i + 1).filter((i) => i % every === 0 && (!not || i % not)).map((i) => poly([side(long - i * 4, half - 0.8), side(long - i * 4, half - deep)], true)).join("");
  const end = onBlade(course, t, long, long);
  return (
    <g>
      <path d={band(-half + 3, half + 3)} fill={INK} opacity="0.14" />
      <path d={band(-half, half)} fill={RULER.face} stroke={INK} strokeWidth="2.2" />
      {/* the blade is hollow: a bright line in its middle, a dark edge */}
      <path d={band(-half + 1, -half + 3.4)} fill={RULER.shade} /><path d={band(-1.6, 0.6)} fill={RULER.light} />
      <path d={marks(1, 5, 4)} stroke={INK} strokeWidth="0.9" /><path d={marks(5, 10, 6.2)} stroke={INK} strokeWidth="1.3" /><path d={marks(10, 0, BLADE - 0.8)} stroke={RULER.red} strokeWidth="1.5" />
      {!isLite && range(Math.floor(long / 40)).map((i) => { const p = onBlade(course, t, long - (i + 1) * 40 + 6, long); return <text key={i} transform={`translate(${fine(p.x)} ${fine(p.y)}) rotate(${fine((p.angle * 180) / Math.PI)})`} y="-0.4" x="0" fontFamily={FONT.display} fontWeight={700} fontSize="7.5" textAnchor="middle" fill={RULER.red}>{(i + 1) * 10}</text>; })}
      <g transform={`translate(${fine(end.x)} ${fine(end.y)}) rotate(${fine((end.angle * 180) / Math.PI)})`} stroke={INK} strokeWidth="1.8"><path d={`M-10 ${-half + 2.5}H1V${half - 2.5}H-10Z`} fill="#C3CEE2" /><path d={`M0 ${-half - 1.5}H4V${half + 6}H0Z`} fill={STEEL.light} /><path d={ellipse(-7, -1.6, 1.1) + ellipse(-7, 1.8, 1.1)} fill={INK} stroke="none" /></g>
    </g>
  );
};
/** The case of the tape: red shell, black rubber, a lock button. 0, 0 = its mouth, it stands on the bench below. */
const TapeCase: React.FC<{ open: number; spin: number }> = ({ open, spin }) => (
  <g stroke={INK} strokeWidth="2">
    <path d="M-12 0H14Q34 0 34 20V34Q34 46 22 46H-4Q-14 46 -14 36V4Z" fill="#26324E" /><path d="M-8 4H13Q29 4 29 20V32Q29 41 20 41H-2Q-9 41 -9 34V6Z" fill="#D5402F" /><path d="M20 41H-2Q-9 41 -9 34V30Q-6 36 4 36H18Q28 36 29 26V32Q29 41 20 41Z" fill="#9E2019" stroke="none" /><path d="M-5 8H11Q20 8 24 14" fill="none" stroke="#FF9A8A" strokeWidth="2" />
    <circle cx="10" cy="23" r="12" fill="#F4F7FC" /><g transform={`rotate(${fine(spin)} 10 23)`}><circle cx="10" cy="23" r="9.2" fill={RULER.face} strokeWidth="1.2" /><path d="M10 14V20M10 26V32M1 23H7M13 23H19" strokeWidth="1.2" /></g><circle cx="10" cy="23" r="5.6" fill="#fff" strokeWidth="1.2" /><text x="10" y="25.8" textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize="7.5" fill={INK} stroke="none">5 m</text>
    <path d={box(-13, -3.5, 13, 5)} fill="#5A6A8C" strokeWidth="1.5" /><rect x={fine(17 + 4 * open)} y="-4.5" width="10" height="6" rx="2" fill="#FFC53D" strokeWidth="1.6" transform="rotate(18 24 0)" />
  </g>
);
/** Ten limbs of a folding rule: white wood with yellow edges, brass joints. */
const FoldingRule: React.FC<{ t: number }> = ({ t }) => {
  const limbs = ruleAt(t);
  const order = [...limbs].sort((a, b) => (a.i % 2) - (b.i % 2));
  return (
    <g stroke={INK}>
      {order.map(({ x, y, angle, i }) => (
        <g key={i} transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine((angle * 180) / Math.PI)})`}>
          <rect x="-5" y="-5" width={LIMB + 10} height="10" rx="4.5" fill={i % 2 ? "#FFF9E8" : RULER.face} strokeWidth="1.9" />
          <path d={`M-1 3.4H${LIMB + 1}`} stroke={i % 2 ? "#D9CBA0" : RULER.shade} strokeWidth="1.8" />
          <path d={range(9).map((q) => `M${fine(3 + q * 3.6)} -4.2v${q % 5 === 4 ? 4 : 2.4}`).join("")} strokeWidth="0.8" />
          <text x={LIMB / 2} y="3.2" fontFamily={FONT.display} fontWeight={700} fontSize="6" textAnchor="middle" fill={RULER.red} stroke="none" opacity={soft(Math.abs(Math.cos(angle) + 0.2), 0, 0.3).toFixed(3)} transform={Math.cos(angle) < -0.2 ? `rotate(180 ${LIMB / 2} 0.6)` : undefined}>{(i + 1) * 20}</text>
        </g>
      ))}
      <path d={limbs.slice(1).map((l) => ellipse(l.x, l.y, 2.7)).join("")} fill="#D98E12" strokeWidth="1.3" /><path d={limbs.slice(1).map((l) => ellipse(l.x - 0.7, l.y - 0.8, 0.9)).join("")} fill="#FFF0B0" stroke="none" />
    </g>
  );
};
/** A flat carpenter's pencil; 0, 0 = its point. */
const CarpenterPencil: React.FC<{ x: number; y: number; turn: number; scale: number }> = ({ x, y, turn, scale }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(-55 + turn * 0.63)}) scale(${scale.toFixed(3)})`} stroke={INK} strokeWidth="1.8">
    <path d="M0 0L13 -5H58V5H13Z" fill="#D5402F" /><path d="M13 1H58V5H13Z" fill="#9E2019" stroke="none" /><path d="M0 0L13 -5Q15.5 -2.5 13.5 0T13 5Z" fill="#EBC48E" /><path d="M0 0L5.5 -2.1V2.1Z" fill={INK} stroke="none" /><path d="M18 -3H50" stroke="#FFB3A6" strokeWidth="1.5" /><path d="M58 -5V5" /><path d="M54 -5V5" strokeWidth="1.2" />
  </g>
);
/** Spirit level on the bench: the air in its glass feels every knock. */
const SpiritLevel: React.FC<{ bubble: number }> = ({ bubble }) => (
  <g stroke={INK} strokeWidth="1.9">
    <ellipse cx="2" cy="1" rx="50" ry="3.6" fill={INK} opacity="0.2" stroke="none" /><path d={box(-48, -17, 96, 17)} fill="#22A05A" /><path d={box(-48, -5, 96, 5)} fill="#17804A" stroke="none" /><path d="M-44 -14.5H-16M16 -14.5H44" stroke="#A9E8C6" strokeWidth="1.5" /><path d={box(-48, -17, 5, 17) + box(43, -17, 5, 17)} fill="#26324E" />
    <rect x="-14" y="-15" width="28" height="10" rx="5" fill="#E9FF8A" strokeWidth="1.6" /><ellipse cx={fine(Math.max(-8, Math.min(8, bubble)))} cy="-11" rx="5" ry="2.6" fill="#fff" strokeWidth="1.1" /><path d="M-6 -15V-5M6 -15V-5" strokeWidth="1.3" /><circle cx="-32" cy="-9" r="3.6" fill="#E9FF8A" strokeWidth="1.4" /><circle cx="32" cy="-9" r="3.6" fill="#E9FF8A" strokeWidth="1.4" />
  </g>
);
/** A wood plane with its curls. */
const WoodPlane: React.FC = () => (
  <g stroke={INK} strokeWidth="1.8">
    <ellipse cx="0" cy="1" rx="34" ry="3.6" fill={INK} opacity="0.2" stroke="none" /><path d="M-32 0V-11H-6L2 -3L8 -11H30V0Z" fill={PINE.mid} /><path d="M-32 -3.5H30V0H-32Z" fill={PINE.deep} stroke="none" /><path d="M-1 -3L9 -23H13L4 -3Z" fill="#C3CEE2" /><path d="M-27 -11Q-31 -23 -22 -24Q-15 -24 -17 -16L-15 -11Z" fill="#8A4A1C" /><circle cx="22" cy="-15" r="4.6" fill="#8A4A1C" /><path d="M-29 -8.5H-8" stroke={PINE.light} strokeWidth="1.4" />
    <path d="M38 0Q34 -9 42 -9T46 -2Q42 1 41 -4M52 0Q48 -7 55 -7T58 -1" fill="none" strokeWidth="3.4" /><path d="M38 0Q34 -9 42 -9T46 -2Q42 1 41 -4M52 0Q48 -7 55 -7T58 -1" fill="none" stroke={PINE.light} strokeWidth="1.5" />
  </g>
);
/** Wall of a workshop: a board with holes, pale tools on their hooks; its foot lies at y = -44. */
const ToolWall: React.FC = () => {
  const tools = [
    "M-158 -108q6 -14 22 -13h14l7 4v9l-7 4h-12l-1 44h-9l1 -44q-8 -6 -15 -4Z", // hammer
    "M-96 -122l46 14v9l-46 -4ZM-96 -124h-14q-6 14 4 22h10ZM-104 -118v9h4v-9Z", // saw
    "M-28 -124q-9 2 -8 11l6 9l-3 38h10l-3 -38l6 -9q1 -9 -8 -11v11h-0Z", // spanner
    "M18 -124h8v18h-8ZM20 -106h4v26h-4ZM36 -124h8v18h-8ZM38 -106h4v20h-4ZM54 -124h8v18h-8ZM56 -106h4v30h-4Z", // screwdrivers
    "M95 -88q-11 16 -7 34h7q-3 -17 5 -28q8 11 5 28h7q4 -18 -7 -34q7 -17 -5 -32q-12 15 -5 32Z", // pliers
    "M132 -92h46v13h-46ZM138 -126h9v34h-9Z", // square
  ];
  return (
    <g>
      <path d="M-172 -136H184V-44H-172Z" fill="#F0E4CF" stroke="#B99A6E" strokeWidth="1.8" /><path d="M-172 -136H184V-132H-172Z" fill="#DCC7A2" />
      <path d={range(7).flatMap((row) => range(29).map((i) => ellipse(-166 + i * 12.4, -126 + row * 12.4, 0.9))).join("")} fill="#B99A6E" />
      <path d={tools.join("")} fill="#D3BC96" transform="translate(2.5 3)" /><path d={tools.join("")} fill="#FBF6EA" stroke="#9A7F56" strokeWidth="1.5" />
      <path d={`M-134 -122v-4M-103 -125v-4M-26 -127v-4M22 -127v-4M40 -127v-4M58 -127v-4M100 -122v-5M142 -128v-4`} stroke="#9A7F56" strokeWidth="2" />
    </g>
  );
};
/** The workshop under the words: tool wall and bench. `h` = free height. */
const Workshop: React.FC<{ id: string; h: number }> = ({ id, h }) => (
  <g>
    <g transform={`translate(0 -44) scale(1 ${Math.min(1, (h - 50) / 98).toFixed(3)}) translate(0 44)`}><ToolWall /></g>
    <path d="M-184 -44H184V4H-184Z" fill={`url(#${id}b)`} stroke={INK} strokeWidth="2.2" /><path d="M-184 -44H184V-39H-184Z" fill="#F0C58B" /><path d="M-184 -14H184V4H-184Z" fill="#A86F38" stroke={INK} strokeWidth="1.8" />
    <path d="M-180 -33Q-90 -37 0 -32T180 -34M-180 -24Q-60 -20 40 -25T180 -22M-120 -29Q-100 -33 -84 -29Q-100 -26 -120 -29" fill="none" stroke="#B47F43" strokeWidth="1.3" /><path d="M-180 -6Q-60 -9 60 -5T180 -7" fill="none" stroke="#7C5329" strokeWidth="1.2" />
    <path d={range(22).map((i) => { const x = mix(-90, 170, pick(i, "shx")); const y = mix(-34, -18, pick(i, "shy")); return `M${fine(x)} ${fine(y)}q${fine(2 + pick(i, "shl") * 4)} -3 ${fine(4 + pick(i, "shl") * 4)} 0`; }).join("")} fill="none" stroke="#FFE9C4" strokeWidth="1.8" />
  </g>
);
const handLine = (points: readonly Spot[], w: number, color: string) => <path d={poly(points, true)} fill="none" stroke={color} strokeWidth={w} />;

/** A steel tape runs up beside the words and round the object, a folding rule turns into a house and a tick, a pencil writes "Passt!". */
export const TapeMeasure: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const { isShort, left, right, foot, words, room, site, place, half } = siteOf(zone, W, H, u);
  const edge = (words.half - 6 + half) / 2;
  const sunk = isShort ? (1 - soft(t, -4, 36)) * 130 * site : 0;
  const bench = isShort ? foot - 24 * site : FLOOR_LINE + 8;
  const course: Course = { left: 100 - (isShort ? edge + 2 : 168), right: 100 + (isShort ? edge : 166), mouth: bench - 46 * site, top: Math.max(-14, 14 - room) };
  const shell = caseAt(t);
  const desk: Desk = { x: isShort ? 100 + 46 * site : right - 48, y: bench - (isShort ? 17 : 1) * site, lane: isShort ? 100 + edge - 8 : null, low: words.bottom + 24, high: words.top - 6 };
  const pencil = pencilAt(desk, t);
  const drawn = (from: number, to: number, [a, b]: readonly [number, number]) => { const k = ramp(t, a, b); return mix(from, to, k * k * (3 - 2 * k)); };
  const [wide, high] = [drawn(WIDTH_LINE.from, WIDTH_LINE.to, WIDTH_LINE.at), drawn(HEIGHT_LINE.from, HEIGHT_LINE.to, HEIGHT_LINE.at)];
  const wobble = (i: number) => (pick(i, "hnd") - 0.5) * 1.1;
  const along = (from: number, to: number, seed: number) => range(12).map((i) => ({ at: mix(from, to, i / 11), off: wobble(seed + i) }));
  const arrow = (x: number, y: number, a: number) => poly([[x + Math.cos(a - 0.5) * 9, y + Math.sin(a - 0.5) * 9], [x, y], [x + Math.cos(a + 0.5) * 9, y + Math.sin(a + 0.5) * 9]], true);
  const graphite = "#33415F";
  const note = writingAt(writtenAt(t)).done;
  const lined = ramp(t, ...TAPE_TIMES.underline);
  const under = lined * lined * (3 - 2 * lined);
  const put = (x: number, y: number, k: number, children: React.ReactNode) => <g transform={`translate(${fine(x)} ${fine(y + sunk)}) scale(${(site * k).toFixed(3)})`}>{children}</g>;
  const chips = [...chipsAt(course.right, FLOOR_LINE, t - TAPE_TIMES.out[1] + 8, 9, 3), ...chipsAt(course.left, course.mouth, t - SHUTS, 11, 40)];
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B57A" /><stop offset="1" stopColor="#CB9252" /></linearGradient></defs>
      <g transform={place}>
        {isShort ? <g transform={`translate(100 ${fine(foot + sunk)}) scale(${site.toFixed(3)})`}><Workshop id={id} h={(foot - words.bottom) / site - 8} /></g>
          : <g>{[-1, 1].map((side) => <g key={side} opacity={soft(t, 0, 22)} transform={`translate(${fine(100 + side * half * 0.7)} ${FLOOR_LINE + 4}) scale(0.68 1.1) translate(-6 44)`}><ToolWall /></g>)}<path d={box(left - 4, FLOOR_LINE + 4, half * 2 + 8, 16)} fill="#D9A566" stroke={INK} strokeWidth="2.2" /><path d={`M${fine(left)} ${FLOOR_LINE + 7}H${fine(right)}`} stroke="#F6D9AC" strokeWidth="1.8" /><path d={range(9).map((i) => `M${fine(left + i * 100)} ${FLOOR_LINE + 13}q50 -4 92 0`).join("")} stroke="#A86F38" strokeWidth="1.2" fill="none" /></g>}
        {/* what the pencil has noted: width and height with arrows, then the verdict */}
        {t > WIDTH_LINE.at[0] && <>{handLine(along(WIDTH_LINE.from, wide, 1).map(({ at, off }): Spot => [at, WIDTH_LINE.y + off]), 2, graphite)}<path d={arrow(WIDTH_LINE.from, WIDTH_LINE.y, Math.PI) + (t > WIDTH_LINE.at[1] ? arrow(WIDTH_LINE.to, WIDTH_LINE.y, 0) : "")} fill="none" stroke={graphite} strokeWidth="2" /></>}
        {t > HEIGHT_LINE.at[0] && <>{handLine(along(HEIGHT_LINE.from, high, 30).map(({ at, off }): Spot => [HEIGHT_LINE.x + off, at]), 2, graphite)}<path d={arrow(HEIGHT_LINE.x, HEIGHT_LINE.from, -Math.PI / 2) + (t > HEIGHT_LINE.at[1] ? arrow(HEIGHT_LINE.x, HEIGHT_LINE.to, Math.PI / 2) : "") + `M${HEIGHT_LINE.x - 6} ${HEIGHT_LINE.from + 1}h${24}` + (t > HEIGHT_LINE.at[1] ? `M${HEIGHT_LINE.x - 6} ${HEIGHT_LINE.to - 1}h${24}` : "")} fill="none" stroke={graphite} strokeWidth="1.7" /></>}
        {note.length > 0 && t > TAPE_TIMES.write[0] && <g transform={`translate(${NOTE.x} ${NOTE.y}) rotate(${NOTE.turn}) scale(${NOTE.scale})`} fill="none"><path d={note.map((s) => poly(s, true)).join("")} stroke="#17804A" strokeWidth="5" />{under > 0 && <path d={poly(range(10).map((i): Spot => [mix(70, mix(70, 4, under), i / 9), 42 + 1.6 * Math.sin((i / 9) * under * 9)]), true)} stroke={RULER.red} strokeWidth="3.6" />}</g>}
        {isShort ? put(100 + 139 * site, bench - 13 * site, 0.86, <WoodPlane />) : put(left + 40, bench, 0.9, <WoodPlane />)}
        {put(isShort ? 100 + 106 * site : left + 158, isShort ? bench + 6 * site : bench, isShort ? 1 : 1.1, <SpiritLevel bubble={bubbleAt(t)} />)}
        {put(isShort ? 100 - 14 * site : right - 128, isShort ? bench - 6 * site : bench - 8, isShort ? 1 : 0.72, <FoldingRule t={t} />)}
        <SteelBlade course={{ ...course, mouth: course.mouth + sunk }} t={t} isLite={isLite} />
        <g transform={`translate(${fine(course.left)} ${fine(course.mouth + sunk + shell.y)}) scale(${site.toFixed(3)}) rotate(${fine(shell.turn)} 8 46)`}><TapeCase open={shell.open} spin={bladeAt(course, t) * 2.2} /></g>
        <CarpenterPencil x={pencil.x} y={pencil.y + (t < 60 ? sunk : 0)} turn={pencil.turn} scale={isShort ? mix(1, site, ramp(pencil.y, words.bottom, bench + 40)) : Math.min(site, 1)} />
        {chips.length > 0 && <path d={chips.map((p) => ellipse(p.x, p.y, p.r)).join("")} fill="#FFE08A" stroke={INK} strokeWidth="1.1" />}
      </g>
    </Full>
  );
};

/** Effects of pack 12: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack12 = { scene: { brickAssemble: BrickAssemble, craneDelivery: CraneDelivery, scaffoldRise: ScaffoldRise, paintRoller: PaintRoller, tapeMeasure: TapeMeasure }, object: { craneDelivery: [CrateOpens, -4], scaffoldRise: [ScaffoldFront, 0], paintRoller: [PaintGlints, -4] } } satisfies Pack;
