import React from "react";
import { blend, during, lamp, loop, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, ring } from "./paperShapes";
import { SCREEN, Smartphone, StatusBar } from "./Smartphone";
import { Disc, Mark, Patch, Slab } from "./SolidParts";
import type { Space } from "./solidShapes";
import { Bubble, bubbleDots } from "./SpeechBubble";

/**
 * Chat: a question gets its answer. The two bubbles come forward out of a phone. A suitcase badge asks: three dots type and
 * turn into a message with a "?". The office badge types back, and its reply arrives with a tick, two read marks and a heart.
 */
const [SW] = SCREEN;
const f = (n: number) => n.toFixed(2);
const phone = createTurn({ at: [100, 99], yaw: -9, pitch: 3, far: 700 });
const onPhone: Space = (x, y, z = 0) => phone(x * 1.1, y * 1.1, z * 1.1);

const ASK = bubbleDots(67, 32, 1);
const REPLY = bubbleDots(67, 32, -1);
/** Enamel badge with a metal rim and thickness; the light at its corner shows who is there. */
const Badge: React.FC<{ fill: string; dark: string; light: string; on: Space; children: React.ReactNode }> = ({ on, fill, dark, light, children }) => (
  <Slab on={on} dots={ring(0, 0, 24, 48)} back={-7} front={0} fill="#C6CDD9" dark="#7C8594" light={PAPER} face="#E4E9F1" line={3}>
    <Disc on={on} cx={0} cy={0} r={20} fill={fill} stroke={INK} width={1.8} />
    <Mark on={on} dots={ring(0, 0, 18.6, 40).slice(3, 18)} stroke={dark} width={2.6} /><Mark on={on} dots={ring(0, 0, 18, 40).slice(22, 32)} stroke={light} width={2} />
    {children}
  </Slab>
);
/** A tick that is drawn on from its short end. */
const Tick: React.FC<{ on: Space; dots: [Dot, Dot, Dot]; shown: number; colour: string; width: number; z?: number }> = ({ on, dots: [a, b, c], shown, colour, width, z }) => {
  if (shown < 0.02) return null;
  const mix = (p: Dot, q: Dot, k: number): Dot => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  return <Mark on={on} z={z} dots={shown < 0.4 ? [a, mix(a, b, shown / 0.4)] : [a, b, mix(b, c, (shown - 0.4) / 0.6)]} stroke={colour} width={width} />;
};
/** Heart round (0, 0), 24 wide. */
const HEART: Dot[] = Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18; return [0.72 * 16 * Math.sin(a) ** 3 / 1.05, -0.66 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
const heartPath = (scale: number) => `M${HEART.map(([x, y]) => `${f(x * scale)} ${f(y * scale)}`).join("L")}Z`;

export const ChatObject: Draw = ({ t }) => {
  const [a, b] = [soft(t, 0, 24), soft(t, 36, 60)];
  const [asks, ticks] = [soft(t, 28, 46), soft(t, 62, 80)];
  const heart = soft(t, 82, 100);
  const ask = createTurn({ at: [114, 47 + Math.sin(t / 30) * 0.8], yaw: -10 + Math.sin(t / 37) * 1.5, pitch: 6, far: 620 });
  const reply = createTurn({ at: [92, 135 - Math.sin(t / 27) * 0.8], yaw: 10 + Math.sin(t / 41) * 1.5, pitch: 6, far: 620 });
  const grow = (p: number, [x, y]: Dot) => `translate(${f(x)} ${f(y)}) scale(${f(0.2 + 0.8 * p)}) translate(${f(-x)} ${f(-y)})`;
  /** Three typing dots between `from` and `to`; they shrink away as the text comes in. */
  const typing = (on: Space, cx: number, from: number, to: number) =>
    [0, 1, 2].map((i) => {
      const p = soft(t, from + i * 3, from + 13 + i * 3) * (1 - soft(t, to - 8 + i * 2, to + 5 + i * 2));
      return p > 0.02 && <Disc key={i} on={on} cx={cx + (i - 1) * 21} cy={-lamp(t - from - i * 4, 24) * 5} r={6.8 * p} fill={PAPER} stroke={INK} width={2.2 * Math.min(1, p * 2)} />;
    });
  const text = (on: Space, x: number, y: number, long: number, at: number, colour: string) => { const p = soft(t, at, at + 18); return p > 0.01 && <Mark on={on} dots={[[x, y], [x + long * p, y]]} stroke={colour} width={5.4} />; };
  const badge = (x: number, y: number, yaw: number, at: number, from: number, to: number): { on: Space; shown: number; wave: number; hop: number } => ({
    on: createTurn({ at: [x, y], yaw: yaw + Math.sin(t / 26 + x) * 5, pitch: 7, far: 400 }), shown: soft(t, at, at + 22), wave: t < to ? loop(t, from, (to - from) / 2) : 0, hop: lamp(t - from, 24) * 2.2 * during(t, from, to, 10, 10),
  });
  const who = badge(27, 90, -20, 0, 6, 36);
  const office = badge(172, 163, 20, 30, 44, 72);
  const p = loop(t, 104, 96) * 1.55; // the heart that floats away: 62 of 96 ticks
  return (
    <>
      <ellipse cx="102" cy="189.4" rx="58" ry="3" fill={INK} opacity="0.24" />
      <g transform={`translate(0 ${f((1 - soft(t, -8, 14)) * 16)})`} opacity={soft(t, -6, 3)}>
        <Smartphone on={onPhone} id="chat-screen" line={5} shine={0.12}>
          <Patch on={onPhone} box={[-SW, -76, SW, 76]} fill="#DCE8F8" />
          {Array.from({ length: 30 }, (_, i) => <Disc key={i} on={onPhone} cx={-30 + (i % 5) * 15 + (Math.floor(i / 5) % 2) * 7} cy={-42 + Math.floor(i / 5) * 18} r={1.1} fill="#BFD2EE" />)}
          <Patch on={onPhone} box={[-SW, -76, SW, -50]} fill={GREEN} /><Patch on={onPhone} box={[SW - 8, -76, SW, -50]} fill={GREEN_D} /><StatusBar on={onPhone} colour={PAPER} />
          <Mark on={onPhone} dots={[[-29, -61], [-32, -57.6], [-29, -54.2]]} stroke={PAPER} width={2} /><Mark on={onPhone} dots={[[-20, -57.6], [6, -57.6]]} stroke={PAPER} width={3} /><Mark on={onPhone} dots={[[-SW, -50], [SW, -50]]} stroke={INK} width={1.5} />
          {/* field for writing and its send key */}
          <Patch on={onPhone} box={[-SW, 55, SW, 77]} fill={PAPER_D} /><Mark on={onPhone} dots={[[-SW, 55], [SW, 55]]} stroke={INK} width={1.4} />
          <Patch on={onPhone} box={[-32, 58.4, 16, 69]} round={5} fill={PAPER} stroke={INK} width={1.3} /><Mark on={onPhone} dots={[[-26, 63.8], [-6, 63.8]]} stroke={GREY} width={2} /><Mark on={onPhone} dots={[[-2.6, 61], [-2.6, 66.4]]} stroke={BLUE} width={1.3} opacity={soft(lamp(t, 60), 0.3, 0.7)} />
          <Disc on={onPhone} cx={26} cy={63.6} r={6} fill={BLUE} stroke={INK} width={1.4} /><Mark on={onPhone} dots={[[23, 60.6], [30, 63.6], [23, 66.8], [24.4, 63.6]]} isClosed fill={PAPER} />
          <Mark on={onPhone} dots={[[-10, 73.4], [10, 73.4]]} stroke={INK} width={1.8} />
          {/* shadows of the bubbles on the glass */}
          <Patch on={onPhone} box={[-28, -37, 60, 22]} round={12} fill="#7E97BE" opacity={0.45 * a} /><Patch on={onPhone} box={[-60, 28, 36, 74]} round={12} fill="#7E97BE" opacity={0.45 * b} />
        </Smartphone>
      </g>

      {/* the question */}
      <g transform={grow(a, [36, 86])} opacity={soft(a, 0, 0.12)}>
        <Bubble on={ask} dots={ASK} fill={BLUE} dark={BLUE_D} light={BLUE_L}>
          {typing(ask, 2, 8, 28)}
          {text(ask, -14, -14, 68, 30, PAPER)}{text(ask, -14, 0, 50, 34, PAPER)}{text(ask, -14, 14, 60, 38, BLUE_L)}
          {asks > 0.02 && (
            <>
              <Disc on={ask} cx={-40} cy={0} r={18 * asks} fill={YELLOW_D} stroke={INK} width={2.4} /><Disc on={ask} z={2.4} cx={-40} cy={0} r={17 * asks} fill={YELLOW} stroke={INK} width={1.6} /><Mark on={ask} z={2.4} dots={ring(-40, 0, 13.6 * asks, 36).slice(19, 28)} stroke={YELLOW_L} width={2} />
              {/* the sign is built of points, so it lies in the badge when that turns */}
              <Mark on={ask} z={2.4} dots={[...Array.from({ length: 13 }, (_, i): Dot => { const w = ((180 + i * 19) * Math.PI) / 180; return [-40 + (Math.cos(w) * 6) * asks, (-5 + Math.sin(w) * 6) * asks]; }), [-39.4, 1.6 * asks], [-39.6, 4 * asks]]} stroke={INK} width={4 * asks} /><Disc on={ask} z={2.4} cx={-39.6} cy={10 * asks} r={2.4 * asks} fill={INK} />
            </>
          )}
        </Bubble>
      </g>
      {/* the answer */}
      {t > 36 && (
        <g transform={grow(b, [162, 168])} opacity={soft(b, 0, 0.12)}>
          <Bubble on={reply} dots={REPLY} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L}>
            {typing(reply, -2, 46, 64)}
            {text(reply, -24, -14, 72, 66, INK)}{text(reply, -24, 0, 56, 70, INK)}{text(reply, -24, 14, 32, 74, YELLOW_D)}
            {ticks > 0.02 && (
              <>
                <Disc on={reply} cx={-44} cy={0} r={17 * ticks} fill={GREEN_D} stroke={INK} width={2.4} /><Disc on={reply} z={2.4} cx={-44} cy={0} r={16 * ticks} fill={GREEN} stroke={INK} width={1.6} /><Mark on={reply} z={2.4} dots={ring(-44, 0, 12.8 * ticks, 36).slice(19, 28)} stroke="#8EDBAF" width={2} />
                <Tick on={reply} dots={[[-51.4, 0.6], [-46, 6.6], [-36, -6]]} shown={soft(t, 72, 88)} colour={PAPER} width={4.8} z={2.4} />
              </>
            )}
            {[0, 7].map((k, i) => <Tick key={k} on={reply} dots={[[22 + k, 16], [26 + k, 20.6], [34 + k, 11]]} shown={soft(t, 80 + i * 6, 94 + i * 6)} colour={BLUE_D} width={2.8} />)}
          </Bubble>
        </g>
      )}
      {[{ ...who, at: [27, 90], tones: { fill: RED, dark: RED_D, light: "#F0797E" } }, { ...office, at: [172, 163], tones: { fill: BLUE, dark: BLUE_D, light: BLUE_L } }].map(({ on, shown, wave, hop, at: [x, y], tones }, i) => shown > 0.001 && (
        <g key={x} transform={`translate(${x} ${y}) scale(${f(0.2 + 0.8 * shown)}) translate(${-x} ${-y})`} opacity={soft(shown, 0, 0.12)}>
          {wave > 0 && <circle cx={x} cy={y} r={f(24 + wave * 5)} fill="none" stroke={tones.fill} strokeWidth="3" opacity={f(puff(wave, 0.35))} />}
          <Badge on={on} {...tones}>
            {i === 0 ? (
              <>
                <Mark on={on} dots={[[-5, -7 - hop], [-5, -12 - hop], [5, -12 - hop], [5, -7 - hop]]} stroke={INK} width={2.6} />
                <Patch on={on} box={[-12, -7.6 - hop, 12, 10.4 - hop]} round={2.6} fill={PAPER} stroke={INK} width={2.4} /><Patch on={on} box={[8, -6 - hop, 10.8, 9 - hop]} fill={PAPER_D} />
                {[-6.4, 6].map((u) => <Mark key={u} on={on} dots={[[u, -7 - hop], [u, 10 - hop]]} stroke={INK} width={1.8} />)}<Mark on={on} dots={[[-2.6, -2 - hop], [2.6, -2 - hop]]} stroke={BLUE} width={2.4} />
              </>
            ) : (
              <>
                <Patch on={on} box={[3, -4 - hop, 12, 11 - hop]} fill={PAPER_D} stroke={INK} width={2} /><Patch on={on} box={[-11, -13 - hop, 4, 11 - hop]} fill={PAPER} stroke={INK} width={2.4} />
                {[0, 1, 2, 3].map((k) => <Patch key={k} on={on} box={[-8.4 + (k % 2) * 6, -9.6 + Math.floor(k / 2) * 6.4 - hop, -5 + (k % 2) * 6, -5.8 + Math.floor(k / 2) * 6.4 - hop]} fill={blend(lamp(t + k * 28, 84), BLUE_D, YELLOW)} />)}
                <Patch on={on} box={[-5.8, 4.6 - hop, -1.4, 11 - hop]} fill={INK} />{[0, 4.4].map((v) => <Mark key={v} on={on} dots={[[6.2, v - hop], [9.4, v - hop]]} stroke={INK} width={1.6} />)}
              </>
            )}
          </Badge>
          <Disc on={on} z={1} cx={16.4} cy={16.4} r={5.6} fill={GREEN} stroke={INK} width={2.2} /><Disc on={on} z={1} cx={15} cy={14.8} r={1.4} fill="#8EDBAF" />
        </g>
      ))}
      {/* heart on the answer, and one that floats away now and then */}
      {heart > 0.01 && <g transform={`translate(150 105) scale(${f(heart * (1 + lamp(t, 48) * 0.05))})`}><circle cx="1.4" cy="2" r="13" fill={GREY} stroke={INK} strokeWidth="2.6" /><circle r="13" fill={PAPER} stroke={INK} strokeWidth="2.6" /><path d={heartPath(0.78)} fill={RED} stroke={INK} strokeWidth="1.4" /><path d="M-5.4 -2.4 Q-5 -5 -2.8 -5" fill="none" stroke="#FFB3B6" strokeWidth="1.6" strokeLinecap="round" /></g>}
      {p > 0 && p < 1 && <path d={heartPath(0.75 * Math.min(1, p * 5, (1 - p) * 4))} fill={RED} stroke={INK} strokeWidth={f(1.8 * Math.min(1, p * 5, (1 - p) * 4))} strokeLinejoin="round" transform={`translate(${f(154 + p * 32)} ${f(105 - Math.sin(p * Math.PI) * 9 + p * 4)}) rotate(${f(Math.sin(p * 8) * 14)})`} />}
    </>
  );
};
