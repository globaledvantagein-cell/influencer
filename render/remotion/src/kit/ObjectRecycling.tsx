import React from "react";
import { blend, puff, soft, toss } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, SKY, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { type Dot, createView, layOn, ring, roundRect } from "./paperShapes";
import { Line } from "./SolidParts";
import { growFrom, hullOf } from "./solidShapes";

/**
 * Sorting rubbish the German way: four wheeled bins (yellow for packaging, blue for paper, brown for bio waste, black for
 * the rest). One lid after the other swings up on its hinge at the back, the right thing drops in, the lid comes down, a
 * tick says it was right. The bins are true boxes that get narrower downwards, so rim, label and lid lie on their faces.
 */
const STEEL = "#C6CDD9";
const LOOP = 224;
const EACH = 42; // from one piece of rubbish to the next
const FLY = 40;
const [WIDE, DEEP, HIGH, LOW] = [17.4, 31, 73, 7]; // half the width and the depth at the rim; rim and floor height
const [WIDE_LOW, DEEP_LOW] = [14, 24];
const LID_LONG = DEEP + 3.4;

type Kind = { fill: string; dark: string; light: string; word: string; art: React.ReactNode };
const thin = { stroke: INK, strokeWidth: 0.9, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const KINDS: Kind[] = [
  { fill: YELLOW, dark: "#D0940A", light: YELLOW_L, word: "Verpackung", art: <><path d="M-4.6 -5.4 H0.4 L-0.4 4.6 H-3.8 Z" fill={PAPER} {...thin} /><path d="M-4.4 -2.4 H0.1 L-0.2 1.6 H-4 Z" fill={RED} /><path d="M-5 -5.4 H0.8" {...thin} strokeWidth={1.5} /><path d="M2.4 -3 H6 V4.6 H2.4 Z" fill={STEEL} {...thin} /><path d="M2.4 -0.8 H6 V2 H2.4 Z" fill={BLUE} /></> },
  { fill: BLUE, dark: "#0F449F", light: BLUE_L, word: "Papier", art: <><path d="M-2.4 -5.6 H5 V3.4 H-2.4 Z" fill={SKY} {...thin} /><path d="M-5 -3.8 H2.4 V4.8 H-5 Z" fill={PAPER} {...thin} /><path d="M-3.6 -1.8 H1 M-3.6 0.2 H1 M-3.6 2.2 H-0.8" {...thin} strokeWidth={0.8} /></> },
  { fill: "#9A6238", dark: "#63391B", light: "#C6936A", word: "Bioabfall", art: <><path d="M-0.4 5 Q-0.6 0 1.6 -3" fill="none" {...thin} strokeWidth={1.2} /><path d="M0 1.6 Q-6.4 1.8 -6 -4 Q-0.6 -4.4 0 1.6 Z" fill={GREEN} {...thin} /><path d="M1.2 -1.4 Q0.8 -6.4 6 -6 Q6.6 -0.8 1.2 -1.4 Z" fill="#7ED6A3" {...thin} /></> },
  { fill: "#4A505E", dark: "#23262E", light: "#858D9D", word: "Restmüll", art: <><path d="M-4.4 -3.2 Q0 -5 4.4 -3.2 Q6.4 4.6 0 4.8 Q-6.4 4.6 -4.4 -3.2 Z" fill={GREY} {...thin} /><path d="M-2.6 -3.8 L-3.4 -6 L0 -5 L3.4 -6 L2.6 -3.8" fill={GREY} {...thin} /><path d="M-2.4 -1 Q-3.2 1.6 -2 3.2 M1.6 -1.4 Q2.6 0.6 1.8 2.6" fill="none" {...thin} strokeWidth={0.8} /></> },
];
const VIEWS = KINDS.map((_, i) => createView({ tilt: 21, far: 640, at: [21.6 + i * 47.8, 182], turn: 15 }));

/* the things thrown away, each about 24 wide */
const line = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const THINGS: React.ReactNode[] = [
  // yoghurt pot with its lid torn half off
  <g key="pot">
    <path d="M-10 -8 L-7 11 Q0 14 7 11 L10 -8 Z" fill={PAPER} {...line} />
    <path d="M-9.2 -2.6 Q0 0.6 9.2 -2.6 L8 5 Q0 8 -8 5 Z" fill={RED} />
    <path d="M4 -7 L9.4 -7.6 L6.6 10.4 Q5.4 11.6 3.4 12 Z" fill={INK} opacity="0.14" />
    <path d="M-3.4 1.4 q1.6 -2.6 3.4 -0.4 q1.8 -2.2 3.4 0.4 q-1 3 -3.4 4 q-2.4 -1 -3.4 -4 Z" fill={PAPER} />
    <ellipse cy="-8" rx="10.6" ry="3" fill={PAPER_D} {...line} />
    <ellipse cy="-7.6" rx="7.8" ry="1.8" fill="#F4F6FA" />
    <path d="M-8 -9.6 Q-4 -19 6 -18.4 Q13 -17 11.6 -12.6 Q8 -14.6 3 -10.8 Z" fill={STEEL} {...line} />
    <path d="M-3.6 -12.6 Q0 -16.4 6 -16" fill="none" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" />
  </g>,
  // folded newspaper
  <g key="news">
    <path d="M-12 -8.6 L11 -12 L14.4 7.6 L-8.6 12 Z" fill={PAPER_D} {...line} />
    <path d="M-13.4 -9.6 L10 -12.4 L12.4 6.4 L-10.8 10 Z" fill={PAPER} {...line} />
    <path d="M-10 -5.6 L7.6 -8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-9.4 -1.6 L-1.6 -2.6 L-0.6 5.4 L-8.4 6.6 Z" fill={BLUE_L} stroke={INK} strokeWidth="1" />
    <path d="M-8.8 5 L-5.6 1.6 L-3.6 3.6 L-1.4 0.6" fill="none" stroke={BLUE_D} strokeWidth="1" />
    <path d="M1.6 -3.6 L8.6 -4.6 M2 -0.6 L9 -1.6 M2.4 2.4 L9.4 1.4 M2.8 5.2 L7 4.6" stroke={GREY} strokeWidth="1.3" strokeLinecap="round" />
  </g>,
  // banana peel: four flaps that hang from the stalk
  <g key="peel">
    <path d="M-1 -8 Q-9 -4 -11.6 9.6 Q-5 7 -1.6 -1 Z" fill={YELLOW_D} {...line} />
    <path d="M1 -8 Q9.6 -5 13.4 8 Q6 7 2 -1 Z" fill={YELLOW_D} {...line} />
    <path d="M-2.6 -9 Q-6 2 -2.4 13.4 Q4.4 7 3 -9 Z" fill={YELLOW} {...line} />
    <path d="M-0.6 -6 Q-2.4 3 -0.8 9.6" fill="none" stroke={YELLOW_L} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M-7.6 0.6 Q-9.4 3.6 -10 7 M8 -0.4 Q10.4 2.4 11.6 5.8" fill="none" stroke={YELLOW_L} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M-2.6 -8.4 L-1.4 -15 Q0.4 -16.4 2.2 -15 L3 -8.4 Q0 -6.6 -2.6 -8.4 Z" fill="#8A6A1E" {...line} />
    <path d="M1.4 2 l1.2 1.6 M0.2 6.4 l1 1" stroke="#8A6A1E" strokeWidth="1.2" strokeLinecap="round" />
  </g>,
  // broken mug: jagged edge, a crack, a splinter beside it
  <g key="mug">
    <path d="M8 -4 Q15.4 -4.6 15.4 1 Q15.4 6.4 8 6" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <path d="M8 -4 Q15.4 -4.6 15.4 1 Q15.4 6.4 8 6" fill="none" stroke="#5DBE8B" strokeWidth="2" strokeLinecap="round" />
    <path d="M-9 -8.6 L-5 -4.6 L-1.6 -9.4 L2.4 -4 L6 -7.6 L9 -5.6 V7.4 Q8.4 11.4 0 11.4 Q-8.4 11.4 -9 7.4 Z" fill="#7ED6A3" {...line} />
    <path d="M4.4 -5.6 L6 -7 L7.8 -5.8 V7 Q7.4 9.6 3 10.2 Q5.4 4 4.4 -5.6 Z" fill="#4DA97B" />
    <path d="M-6.6 -4 V5.6" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M-1.6 -8.6 L-0.4 -2.4 L-3 1.4 L-0.6 6" fill="none" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M-5 -13 L0 -15.6 L-0.8 -11.4 Z" fill="#7ED6A3" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
  </g>,
];

const Bin = ({ index, kind, lid, thing }: { index: number; kind: Kind; lid: number; thing: React.ReactNode }) => {
  const view = VIEWS[index];
  const { fill, dark, light } = kind;
  /** A spot on the bin: u -1 to 1 across, w 0 (front) to 1 (back), z up; `out` = how far it stands out from the wall. */
  const on = (u: number, w: number, z: number, out = 0): Dot => {
    const p = (z - LOW) / (HIGH - LOW);
    const [half, deep] = [WIDE_LOW + (WIDE - WIDE_LOW) * p + out, DEEP_LOW + (DEEP - DEEP_LOW) * p];
    return view(u * half, (1 - p) * 3 - out + w * (deep + 2 * out), z);
  };
  const front = (u: number, z: number) => on(u, 0, z);
  const side = (w: number, z: number) => on(1, w, z);
  /* the lid turns round the rod at the back rim */
  const angle = (lid * 104 * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const lidOn = (u: number, along: number, up: number) => view(u, DEEP + 1.6 - along * cos + up * sin, HIGH + 1.4 + along * sin + up * cos);
  const [half, crown] = [WIDE + 1.6, WIDE - 3];
  const under = [lidOn(-half, 0, 0), lidOn(half, 0, 0), lidOn(half, LID_LONG, 0), lidOn(-half, LID_LONG, 0)];
  const upper = [lidOn(-crown, 3, 5.6), lidOn(crown, 3, 5.6), lidOn(crown, LID_LONG - 4, 5.6), lidOn(-crown, LID_LONG - 4, 5.6)];
  // the lower side comes into view exactly when the lid passes the edge-on moment, so no side ever swaps its tone
  const isUnderSeen = under.reduce((sum, a, i) => { const b = under[(i + 1) % 4]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0) < 0;
  const inside = soft(lid, 0.2, 0.9);
  const Lid = (
    <>
      <Line dots={hullOf([...under, ...upper, lidOn(-6, LID_LONG + 2.6, 0.6), lidOn(6, LID_LONG + 2.6, 0.6)])} fill={isUnderSeen ? blend(inside, fill, dark) : fill} stroke={INK} width={3.6} />
      {isUnderSeen ? (
        <>
          <Line dots={under} fill={blend(0.35 + 0.3 * (1 - inside), dark, fill)} stroke={INK} width={1.6} />
          <Line dots={[lidOn(-half + 3, 3, 0), lidOn(half - 3, 3, 0), lidOn(half - 3, LID_LONG - 3, 0), lidOn(-half + 3, LID_LONG - 3, 0)]} stroke={dark} width={1.6} />
          <Line dots={[lidOn(-half + 4, LID_LONG - 5, 0), lidOn(-half + 4, 8, 0)]} isOpen stroke={light} width={1.2} opacity={0.7} />
        </>
      ) : (
        <>
          <Line dots={[lidOn(half, 0, 0), lidOn(half, LID_LONG, 0), lidOn(crown, LID_LONG - 4, 5.6), lidOn(crown, 3, 5.6)]} fill={dark} />
          <Line dots={[lidOn(-half, LID_LONG, 0), lidOn(half, LID_LONG, 0), lidOn(crown, LID_LONG - 4, 5.6), lidOn(-crown, LID_LONG - 4, 5.6)]} fill={fill} />
          <Line dots={upper} fill={blend(0.55, fill, light)} stroke={dark} width={0.9} />
          <Line dots={[lidOn(-crown + 3, LID_LONG - 7, 5.6), lidOn(-crown + 3, 6, 5.6), lidOn(crown - 9, 6, 5.6)]} isOpen stroke={light} width={1.5} />
          <Line dots={[lidOn(-6, LID_LONG + 2.6, 0.6), lidOn(6, LID_LONG + 2.6, 0.6), lidOn(5, LID_LONG - 1, 2), lidOn(-5, LID_LONG - 1, 2)]} fill={dark} stroke={INK} width={1.3} />
          <Line dots={[lidOn(-half, LID_LONG, 0), lidOn(half, LID_LONG, 0), lidOn(half, 0, 0)]} isOpen stroke={INK} width={1.6} />
        </>
      )}
      {/* the rod with its two eyes */}
      {[-0.62, 0.62].map((u) => <Line key={u} dots={[view(u * WIDE - 2.4, DEEP + 1.8, HIGH + 2), view(u * WIDE + 2.4, DEEP + 1.8, HIGH + 2)]} isOpen stroke={INK} width={4.4} />)}
      {[-0.62, 0.62].map((u) => <Line key={u} dots={[view(u * WIDE - 1.8, DEEP + 1.8, HIGH + 2), view(u * WIDE + 1.8, DEEP + 1.8, HIGH + 2)]} isOpen stroke={fill} width={1.8} />)}
    </>
  );
  const label = roundRect(-0.72, -56, 0.72, -31, 0, 1).map(([u, v]) => front(u, -v));
  const wheel = (x: number) => ring(0, 0, 7, 26).map(([a, b]) => view(x, DEEP_LOW - 0.6 + a, 7 + b));
  return (
    <>
      <Line dots={hullOf([view(-13, 0), view(17, 0), view(24, DEEP_LOW + 4), view(-8, DEEP_LOW + 4)])} fill={INK} opacity={0.22} />
      {/* inside: far wall and the dark */}
      <Line dots={[on(-1, 0, HIGH), on(1, 0, HIGH), on(1, 1, HIGH), on(-1, 1, HIGH)]} fill="#15181E" stroke={INK} width={3} />
      <Line dots={[on(-0.9, 1, HIGH), on(0.94, 1, HIGH), on(0.9, 0.62, HIGH), on(-0.86, 0.62, HIGH)]} fill={dark} opacity={0.75} />
      {lid > 0.4 && Lid}
      {thing}
      {/* wheel on the far left, body, wheel on the right */}
      <Line dots={hullOf([...wheel(-WIDE_LOW - 2.6), ...wheel(-WIDE_LOW + 1)])} fill={INK} stroke={INK} width={1.6} />
      <Line dots={hullOf([...[LOW, HIGH].flatMap((z) => [on(-1, 0, z), on(1, 0, z), on(1, 1, z)])])} fill={fill} />
      <Line dots={[side(0, HIGH), side(1, HIGH), side(1, LOW), side(0, LOW)]} fill={dark} />
      <Line dots={[front(0.8, HIGH), front(1, HIGH), side(0.12, HIGH), side(0.12, LOW), front(1, LOW), front(0.8, LOW)]} fill={blend(0.55, fill, dark)} />
      <Line dots={[front(-0.94, HIGH), front(-0.78, HIGH), front(-0.78, LOW + 3), front(-0.94, LOW + 3)]} fill={light} opacity={0.75} />
      {/* ribs pressed into the front below the label, a rail and a panel on the side */}
      {[25.4, 21, 16.6].map((z) => <React.Fragment key={z}><Line dots={[front(-0.62, z), front(0.62, z)]} isOpen stroke={dark} width={1.7} /><Line dots={[front(-0.62, z - 1.5), front(0.62, z - 1.5)]} isOpen stroke={light} width={0.7} opacity={0.8} /></React.Fragment>)}
      <Line dots={[side(0.34, 60), side(0.8, 60), side(0.8, 18), side(0.34, 18)]} stroke={INK} width={0.9} opacity={0.5} />
      <Line dots={[front(-1, 11), front(1, 11), side(0.7, 11)]} isOpen stroke={dark} width={1.3} />
      <Line dots={hullOf([LOW, HIGH].flatMap((z) => [on(-1, 0, z), on(1, 0, z), on(1, 1, z)]))} stroke={INK} width={3.6} />
      {/* rim with the comb the lorry takes hold of */}
      <Line dots={[on(-1, 0, HIGH, 1.5), on(1, 0, HIGH, 1.5), on(1, 0, HIGH - 7, 1.5), on(-1, 0, HIGH - 7, 1.5)]} fill={fill} stroke={INK} width={2} />
      <Line dots={[on(1, 0, HIGH, 1.5), on(1, 1, HIGH, 1.5), on(1, 1, HIGH - 7, 1.5), on(1, 0, HIGH - 7, 1.5)]} fill={dark} stroke={INK} width={2} />
      {[-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84].map((u) => <Line key={u} dots={[on(u, 0, HIGH - 2.6, 1.5), on(u, 0, HIGH - 5.8, 1.5)]} isOpen stroke={dark} width={1.6} />)}
      <Line dots={[on(-0.96, 0, HIGH - 0.8, 1.5), on(0.96, 0, HIGH - 0.8, 1.5)]} isOpen stroke={light} width={1.1} />
      {/* label: picture and word */}
      <Line dots={label} fill={PAPER} stroke={INK} width={1.5} />
      <g transform={layOn((u, v) => front(u / 15.8, -v), 0, -46.4, 1.18)}>{kind.art}</g>
      <g transform={layOn((u, v) => front(u / 15.8, -v), 0, -33.4)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="5.2" fill={INK} textLength={kind.word.length > 8 ? 20 : 17} lengthAdjust="spacingAndGlyphs">{kind.word}</text></g>
      {/* wheel with its hub cap */}
      <Line dots={hullOf([...wheel(WIDE_LOW + 1), ...wheel(WIDE_LOW + 4.4)])} fill={INK} stroke={INK} width={1.6} />
      <Line dots={ring(0, 0, 4.2, 20).map(([a, b]) => view(WIDE_LOW + 4.6, DEEP_LOW - 0.6 + a, 7 + b))} fill={GREY} />
      <Line dots={ring(0, 0, 1.5, 12).map(([a, b]) => view(WIDE_LOW + 4.8, DEEP_LOW - 0.6 + a, 7 + b))} fill={PAPER} />
      {lid <= 0.4 && Lid}
    </>
  );
};

export const RecyclingObject: Draw = ({ t }) => {
  const c = t < 12 ? -1 : (t - 12) % LOOP;
  return (
    <>
      {/* pavement: slabs that run away from us, kerb in front */}
      <path d="M10 160 H190 L198 184 H2 Z" fill="#D5DAE3" />
      <path d="M10 160 H46 L38 184 H2 Z" fill="#E6E9EF" />
      <path d="M46 160 L38 184 M82 160 L79 184 M118 160 L121 184 M154 160 L162 184 M7 169.6 H193" stroke="#A7AFBD" strokeWidth="1.4" />
      <path d="M2 184 H198 V188 Q198 191 195 191 H5 Q2 191 2 188 Z" fill={GREY} />
      <path d="M58 184 V191 M130 184 V191" stroke="#6E7788" strokeWidth="1.4" />
      <path d="M10 160 H190 L198 184 V188 Q198 191 195 191 H5 Q2 191 2 188 V184 Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M3 184 H197" stroke={INK} strokeWidth="2" />
      {KINDS.map((kind, i) => {
        const at = i * EACH;
        const come = soft(t, i * 2, 15 + i * 2);
        const lid = reach(c, [at + 2, at + 22, at + 36, at + 60], [0, 1, 1, 0]);
        const p = c < 0 ? -1 : (c - at) / FLY;
        const x = 24 + i * 47.8;
        const start = i < 2 ? x + 58 : x - 58;
        const way = soft(Math.max(0, p), 0, 1);
        const y = 34 + (128 - 34) * way ** 1.7 - toss(way) * 20;
        const tick = reach(c, [at + 44, at + 60, at + 78, at + 98], [0, 1, 1, 0]);
        return (
          <g key={kind.word} {...growFrom(come, x, 176)}>
            <Bin
              index={i} kind={kind} lid={lid}
              thing={p > 0 && p < 1 && <g transform={`translate(${(start + (x + 3 - start) * soft(way, 0, 0.86)).toFixed(2)} ${y.toFixed(2)}) rotate(${((1 - way) * (i % 2 ? -120 : 120)).toFixed(2)}) scale(${(0.35 + 0.65 * soft(p, 0, 0.3)).toFixed(3)})`} opacity={Math.min(1, p * 14)}>{THINGS[i]}</g>}
            />
            {tick > 0.02 && (
              <g transform={`translate(${x + 3} ${(78 - tick * 7).toFixed(2)}) scale(${tick.toFixed(3)})`}>
                <circle r="10.4" fill={GREEN} stroke={INK} strokeWidth="3" />
                <path d="M7.2 -5 A8.8 8.8 0 0 1 -5 7.2 Q6 6 7.2 -5 Z" fill={GREEN_D} />
                <path d="M-6.6 -3.6 Q-5 -6.6 -2 -7.4" fill="none" stroke="#7ED6A3" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M-4.6 0.4 L-1.4 3.8 L4.8 -3.8" fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}
      {/* a leaf on the pavement stirs a little */}
      <g transform={`translate(${(98 + puff((t % 260) / 260, 0.5) * 4).toFixed(2)} 180.6) scale(0.8) rotate(${(-12 + swell(((t % 260) / 260) * 1.6) * 14).toFixed(2)})`} opacity={soft(t, 6, 24)}>
        <path d="M-6 0 Q-1 -4 6 -1 Q1 3.4 -6 0 Z" fill="#E08A35" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" /><path d="M-8.4 0.4 L3 -0.8" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
      </g>
    </>
  );
};
