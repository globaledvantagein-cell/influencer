import React from "react";
import { blend, during, loop, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, layOn, lightStripe, ring } from "./paperShapes";
import { Line, Plate } from "./SolidParts";
import { growFrom } from "./solidShapes";

/**
 * Sparkles, the "new" badge: a prize rosette like those pinned on at shows. Two ribbon tails with pinked ends, a ruff of
 * blue satin laid in pleats, a second one of cream, a navy ring whose lettering keeps going round, and a domed gold button
 * with NEW pressed into it. The rosette sways a little, light runs over the button, sparks light up round it.
 */
const [NAVY, NAVY_D, NAVY_L] = ["#1B2E5C", "#0F1C3C", "#3E5A9C"];
const [CREAM, CREAM_D] = ["#FBF1DA", "#D9C7A0"];
const DEG = Math.PI / 180;
const f = (n: number) => n.toFixed(2);
const WORDS = "NEW ON THE SITE ★ NEW ON THE SITE ★ ";
/** How much room each letter takes on the ring: narrow ones less. */
const ROOM = [...WORDS].map((letter) => (letter === " " ? 0.62 : letter === "I" ? 0.6 : letter === "W" ? 1.4 : letter === "★" ? 1.3 : 1));
const PLACES = ROOM.map((room, i) => (ROOM.slice(0, i).reduce((sum, v) => sum + v, 0) + room / 2) / ROOM.reduce((sum, v) => sum + v, 0));
const star = (r: number): Dot[] => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; const far = i % 2 ? r * 0.44 : r; return [Math.sin(a) * far, -Math.cos(a) * far]; });
const spot = (r: number, a: number): Dot => [Math.cos(a) * r, Math.sin(a) * r];

/** A ruff of pleats between two radii: every fold has a lit and a shaded side and stands out a little at the rim. */
const Ruff = ({ on, r0, r1, count, z, tones: [fill, dark, light], line }: { on: (x: number, y: number, z?: number) => Dot; r0: number; r1: number; count: number; z: number; tones: [string, string, string]; line: number }) => {
  const step = (2 * Math.PI) / count;
  const rim = Array.from({ length: count }, (_, i) => [spot(r1 - 2, i * step - step * 0.02), spot(r1, i * step + step * 0.3), spot(r1 - 0.4, i * step + step * 0.66), spot(r1 - 3.4, i * step + step * 0.96)]).flat();
  return (
    <>
      <Line dots={rim.map(([u, v]) => on(u, v, z - 3))} fill={dark} stroke={INK} width={line * 1.5} />
      <Line dots={rim.map(([u, v]) => on(u, v, z))} fill={fill} stroke={INK} width={line} />
      {Array.from({ length: count }, (_, i) => {
        const a = i * step;
        const lit = 0.5 + 0.5 * Math.cos(a + 2.3); // the upper left looks into the light
        const quad = (k0: number, k1: number, far0: number, far1: number) => [spot(r0, a + step * k0), spot(far0, a + step * k0), spot(far1, a + step * k1), spot(r0, a + step * k1)].map(([u, v]) => on(u, v, z));
        return (
          <React.Fragment key={i}>
            <Line dots={quad(0.08, 0.46, r1 - 2.6, r1 - 1)} fill={blend(lit * 0.8, fill, light)} /><Line dots={quad(0.6, 1, r1 - 1.6, r1 - 3.6)} fill={blend(0.85 - lit * 0.4, fill, dark)} />
            <Line dots={[spot(r0, a), spot(r1 - 3, a)].map(([u, v]) => on(u, v, z))} isOpen stroke={INK} width={line * 0.42} />
          </React.Fragment>
        );
      })}
    </>
  );
};

/** A tail of ribbon: hangs from behind the button, `lean` to the side, waves softly; its end is pinked. */
const Tail = ({ on, x, lean, long, t }: { on: (x: number, y: number, z?: number) => Dot; x: number; lean: number; long: number; t: number }) => {
  const [sin, cos] = [Math.sin(lean * DEG), Math.cos(lean * DEG)];
  const at = (u: number, k: number): Dot => { const wave = Math.sin(k * 4.2 - t / 21 + x) * 2.6 * k; const v = 30 + long * k; return on(x + u * cos * (1 + 0.16 * k) + v * sin + wave, v * cos - u * sin * 0.4, -9); };
  const ks = Array.from({ length: 13 }, (_, i) => i / 12);
  const strip = (u0: number, u1: number) => [...ks.map((k) => at(u0, k * 0.9)), ...[...ks].reverse().map((k) => at(u1, k * 0.9))]; // ends above the pinked edge
  const end = Array.from({ length: 7 }, (_, i) => at(-14 + (i * 14) / 3, 1 + (i % 2 ? -0.085 : 0.02)));
  return (
    <>
      <Line dots={[...ks.map((k) => at(-14, k)), ...end, ...[...ks].reverse().map((k) => at(14, k))]} fill={BLUE} stroke={INK} width={4} />
      <Line dots={strip(4, 12.8)} fill={BLUE_D} opacity={0.75} /><Line dots={strip(-9.6, -5.6)} fill={BLUE_L} opacity={0.8} />
      {[-11.6, 11.6].map((u) => <Line key={u} dots={ks.slice(0, -1).map((k) => at(u, k))} isOpen stroke={YELLOW} width={1.8} />)}
      {[0.34, 0.6].map((k) => <Line key={k} dots={[at(-12, k), at(-3, k + 0.05), at(6, k + 0.02), at(12.6, k + 0.07)]} isOpen stroke={BLUE_D} width={1.2} />)}
      <Line dots={star(4.4).map(([u, v]) => at(u, 0.8 + v / long))} fill={YELLOW} stroke={INK} width={1.1} />
    </>
  );
};

export const SparklesObject: Draw = ({ t }) => {
  const p = soft(t, 0, 26);
  const [cx, cy] = [100, 82];
  const on = createTurn({ at: [cx, cy], yaw: -15 + Math.sin(t / 34) * 9, pitch: 5 + Math.sin(t / 47) * 2, roll: (1 - p) * -30 - 6 + Math.sin(t / 41) * 1.4, far: 560 });
  const still = createTurn({ at: [cx, cy], yaw: -15 + Math.sin(t / 34 - 0.4) * 9, pitch: 5, roll: (1 - p) * -16, far: 560 }); // the tails hang plumb and follow a little later
  const turn = t * 0.7 * DEG;
  const circle = (r: number, z: number, parts = 60) => ring(0, 0, r, parts).map(([u, v]) => on(u, v, z));
  const bow = (r: number, from: number, to: number, z: number) => Array.from({ length: 25 }, (_, i) => { const [u, v] = spot(r, (from + ((to - from) * i) / 24) * DEG); return on(u, v, z); });
  const word = (u: number, v: number) => on(u, v, 10.4);
  const shine = soft(t, 28, 64);
  const next = loop(t, 150, 170);
  const stripes = [shine, soft(next, 0, 0.24)].map((way) => ({ way, dots: lightStripe(ring(0, 0, 33, 40), way, 15, 20) }));
  return (
    <g {...growFrom(p, cx, cy)}>
      <Tail on={still} x={11} lean={-17} long={86} t={t + 30} /><Tail on={still} x={-11} lean={15} long={82} t={t} />
      <Ruff on={on} r0={56} r1={78} count={30} z={-2} tones={[BLUE, BLUE_D, BLUE_L]} line={2.6} />
      <Ruff on={on} r0={52} r1={64} count={36} z={1} tones={[CREAM, CREAM_D, "#FFFFFF"]} line={2} />
      {/* the ring with its lettering turns on the button */}
      <Plate on={on} dots={ring(0, 0, 57.4, 60)} back={1} front={5} fill={NAVY} dark={NAVY_D} line={3} slices={3} />
      <Line dots={circle(55, 5)} stroke={YELLOW} width={1.6} /><Line dots={bow(56.6, 186, 262, 5)} isOpen stroke={NAVY_L} width={1.6} />
      {[...WORDS].map((letter, i) => {
        const a = PLACES[i] * 2 * Math.PI + turn;
        const place = (u: number, v: number): Dot => { const far = 46.4 - v; return on(Math.sin(a) * far + Math.cos(a) * u, -Math.cos(a) * far + Math.sin(a) * u, 5.2); };
        if (letter === " ") return null;
        if (letter === "★") return <Line key={i} dots={star(5).map(([u, v]) => place(u, v))} fill={YELLOW} />;
        return <g key={i} transform={layOn(place, 0, 5.1)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="14.4" fill={CREAM}>{letter}</text></g>;
      })}
      {/* button: a dome of gold with a rope of beads round it */}
      <Plate on={on} dots={ring(0, 0, 38.4, 48)} back={5} front={7} fill={YELLOW_D} dark="#8E6410" line={3} slices={3} />
      {Array.from({ length: 32 }, (_, i) => { const a = i * 11.25 * DEG; const [u, v] = spot(36, a); const lit = 0.5 + 0.5 * Math.cos(a + 2.3); return <Line key={i} dots={ring(u, v, 2.5, 12).map(([m, n]) => on(m, n, 7.6))} fill={blend(lit, YELLOW, YELLOW_L)} stroke={INK} width={0.9} />; })}
      <Line dots={circle(33.4, 7.6)} fill={YELLOW_D} stroke={INK} width={2} /><Line dots={circle(32, 8.4)} fill={YELLOW} />
      <Line dots={[...bow(31.4, -58, 92, 8.4), ...bow(25, 86, -46, 10)]} fill={YELLOW_D} opacity={0.75} /><Line dots={bow(28.4, 172, 262, 9.4)} isOpen stroke={YELLOW_L} width={3.4} /><Line dots={bow(28.4, 270, 280, 9.4)} isOpen stroke={YELLOW_L} width={3.4} />
      {[-19.4, 20.4].map((v) => <React.Fragment key={v}><Line dots={star(4.6).map(([a, b]) => word(a + 0.5, v + b + 0.7))} fill={YELLOW_L} /><Line dots={star(4.6).map(([a, b]) => word(a, v + b))} fill={INK} /></React.Fragment>)}
      {[[0.8, 1, YELLOW_L], [0, 0, INK]].map(([du, dv, fill]) => <g key={String(fill)} transform={layOn(word, Number(du), 10 + Number(dv))}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="29" letterSpacing="1" fill={String(fill)}>NEW</text></g>)}
      {stripes.map(({ way, dots }, i) => way > 0.01 && way < 0.99 && dots.length > 2 && <Line key={i} dots={dots.map(([u, v]) => on(u, v, 10))} fill={PAPER} opacity={0.55} />)}
      {/* sparks round the rosette, one after another */}
      {[[176, 34, 9, 30], [22, 40, 8, 74], [186, 116, 6.6, 118], [14, 122, 7, 160]].map(([x, y, size, from]) => { const k = loop(t, from, 180); const there = puff(k / 0.46, 0.45) * during(t, from, 1e9); return there > 0.01 && <path key={x} d="M0 -1 Q0.14 -0.14 1 0 Q0.14 0.14 0 1 Q-0.14 0.14 -1 0 Q-0.14 -0.14 0 -1 Z" fill={blend(0.5, YELLOW, PAPER)} stroke={INK} strokeWidth={f(2.2 / size)} strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${f(k * 60)}) scale(${f(size * there)})`} />; })}
    </g>
  );
};
