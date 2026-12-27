import React from "react";
import { blend, soft } from "./calm";
import { INK, PAPER, PAPER_D, RED } from "./objectStyle";
import { type Dot, cutTo } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { type Ring, type Side, type Space, hullOf } from "./solidShapes";

/**
 * What the little model cities and houses are built of: the ground plate, prisms (octagons, spires, gables), rows of
 * windows on a wall, clouds and birds. x runs to the right along the front, y away from us, z up.
 */
const f = (n: number) => n.toFixed(2);
export type Wall = (u: number, z: number) => Dot;
/** A wall that looks to the front (at depth `y`) or to the right (at `x`): u runs along it, z up. */
export const frontWall = (on: Space, y: number): Wall => (u, z) => on(u, y, z);
export const sideWall = (on: Space, x: number): Wall => (u, z) => on(x, u, z);
export const rect = (on: Wall, u0: number, z0: number, u1: number, z1: number): Dot[] => [on(u0, z1), on(u1, z1), on(u1, z0), on(u0, z0)];
/** An opening with a round (`tip` 1) or pointed (`tip` 1.7) arch: `wide` = half its width, `z1` = its highest point. */
export const arch = (on: Wall, u: number, z0: number, z1: number, wide: number, tip = 1): Dot[] => {
  const spring = z1 - wide * tip;
  const bow = Array.from({ length: 11 }, (_, i): Dot => {
    const k = i / 10; // from the left springing to the right one
    if (tip === 1) return on(u - Math.cos(Math.PI * k) * wide, spring + Math.sin(Math.PI * k) * wide);
    const side = k < 0.5 ? -1 : 1;
    const q = k < 0.5 ? k * 2 : (1 - k) * 2;
    return on(u + side * wide * (1 - q * q), spring + wide * tip * Math.sin((Math.PI / 2) * q * 0.94) / Math.sin((Math.PI / 2) * 0.94));
  });
  return [on(u - wide, z0), ...bow, on(u + wide, z0)];
};

/** The plate a model stands on; its upper side lies at z = 0. */
export const PlateBase: React.FC<{ on: Space; box: [x0: number, y0: number, x1: number, y1: number]; top: string; front: string; right: string; high?: number; children?: React.ReactNode }> = ({ on, box: [x0, y0, x1, y1], top, front, right, high = 5, children }) => (
  <>
    <Block on={on} at={[x0, y0, -high]} size={[x1 - x0, y1 - y0, high]} tones={{ top, front, right, left: front, back: front, bottom: right }} line={4.4} inner={1.8} />
    {children}
    <Line dots={[on(x0, y0, 0), on(x1, y0, 0), on(x1, y1, 0), on(x0, y1, 0)]} stroke={INK} width={1.8} />
  </>
);

type Ground = [x: number, y: number][];
/** The corners of a regular prism, counter-clockwise seen from above; the first side looks to the front. */
export const polygon = (x: number, y: number, r: number, sides: number): Ground => Array.from({ length: sides }, (_, i) => { const a = ((i - 0.5) * 2 * Math.PI) / sides - Math.PI / 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/**
 * A prism over any ground plan that bulges outwards (corners counter-clockwise seen from above); `narrow` 0 lets it end in a point (a
 * spire), 1 keeps it straight. Each side gets its tone from where it looks: `light` left, `fill` front, `dark` right.
 */
export const Prism: React.FC<{ on: Space; ground: Ground; z0: number; z1: number; narrow?: number; fill: string; dark: string; light: string; top?: string; line?: number; inner?: number; children?: (sides: { from: [number, number]; to: [number, number]; isFront: boolean }[]) => React.ReactNode }> = ({ on, ground, z0, z1, narrow = 1, fill, dark, light, top, line = 3, inner = line * 0.4, children }) => {
  const n = ground.length;
  const [mx, my] = [ground.reduce((s, [x]) => s + x, 0) / n, ground.reduce((s, [, y]) => s + y, 0) / n];
  const upper: Ground = ground.map(([x, y]) => [mx + (x - mx) * narrow, my + (y - my) * narrow]);
  const sides = ground.map((from, i) => {
    const to = ground[(i + 1) % n];
    const [a, b, c, e] = [on(...from, z0), on(...to, z0), on(...upper[(i + 1) % n], z1), on(...upper[i], z1)];
    const turn = [a, b, c, e].reduce((s, p, k, all) => { const q = all[(k + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const right = (to[1] - from[1]) / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1); // how far this side looks to the right
    return { from, to, dots: [a, b, c, e], isSeen: turn < 0, tone: right > 0 ? blend(Math.min(1, right * 1.15), fill, dark) : blend(-right * 0.8, fill, light) };
  }).filter(({ isSeen }) => isSeen);
  const lid = upper.map(([x, y]) => on(x, y, z1));
  return (
    <>
      <Line dots={hullOf([...ground.map(([x, y]) => on(x, y, z0)), ...lid])} fill={INK} stroke={INK} width={line * 1.6} />
      {sides.map(({ dots, tone }, i) => <Line key={i} dots={dots} fill={tone} stroke={INK} width={inner} />)}
      {narrow > 0.02 && top && <Line dots={lid} fill={top} stroke={INK} width={inner} />}
      {children?.(sides.map(({ from, to }) => ({ from, to, isFront: Math.abs(to[1] - from[1]) < 0.01 })))}
    </>
  );
};
/** The wall of one side of a prism: u from 0 (its left corner) to 1. */
export const wallOf = (on: Space, from: [number, number], to: [number, number]): Wall => (u, z) => on(from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, z);

/** A window with frame, glass, cross bars and sill. `glow` 0 dark glass, 1 light on. */
export const Pane: React.FC<{ on: Wall; u: number; z: number; wide: number; high: number; glow?: number; glass?: string; lit?: string; frame?: string; sill?: string; line?: number; bars?: [across: number, up: number]; hasShine?: boolean }> = ({ on, u, z, wide, high, glow = 0, glass = "#3E6FC4", lit = "#FFD970", frame = PAPER, sill, line = 1.2, bars = [1, 1], hasShine = true }) => (
  <>
    <Line dots={rect(on, u - 1, z - 1, u + wide + 1, z + high + 1)} fill={frame} stroke={INK} width={line} />
    <Line dots={rect(on, u, z, u + wide, z + high)} fill={blend(glow, glass, lit)} />
    {hasShine && <Line dots={[on(u + wide * 0.16, z + high * 0.35), on(u + wide * 0.62, z + high * 0.96), on(u + wide * 0.86, z + high * 0.96), on(u + wide * 0.16, z + high * 0.08)]} fill={PAPER} opacity={0.24} />}
    {Array.from({ length: bars[0] }, (_, i) => { const p = u + (wide * (i + 1)) / (bars[0] + 1); return <Line key={`a${i}`} dots={[on(p, z), on(p, z + high)]} isOpen stroke={frame} width={line * 0.9} cap="butt" />; })}
    {Array.from({ length: bars[1] }, (_, i) => { const p = z + (high * (i + 1.24)) / (bars[1] + 1); return <Line key={`u${i}`} dots={[on(u, p), on(u + wide, p)]} isOpen stroke={frame} width={line * 0.9} cap="butt" />; })}
    <Line dots={rect(on, u, z, u + wide, z + high)} stroke={INK} width={line * 0.8} />
    {sill && <><Line dots={[on(u - 1.8, z - 1.6), on(u + wide + 1.8, z - 1.6)]} isOpen stroke={INK} width={line * 2.6} cap="butt" /><Line dots={[on(u - 1.4, z - 1.6), on(u + wide + 1.4, z - 1.6)]} isOpen stroke={sill} width={line * 1.1} cap="butt" /></>}
  </>
);

/** Water inside a flat outline: rows of short waves that wander slowly; each wave is cut to the shore. */
export const Waves: React.FC<{ on: Space; box: [x0: number, y0: number, x1: number, y1: number]; t: number; rows?: number; tones: [light: string, dark: string]; z?: number }> = ({ on, box: [x0, y0, x1, y1], t, rows = 4, tones, z = 0.2 }) => {
  const shore: Dot[] = [[x0 + 1.5, y0 + 1.2], [x1 - 1.5, y0 + 1.2], [x1 - 1.5, y1 - 1], [x0 + 1.5, y1 - 1]];
  const gap = 27;
  return (
    <>
      {Array.from({ length: rows }, (_, r) => {
        const y = y0 + ((y1 - y0) * (r + 0.5)) / rows;
        const go = (r % 2 ? -1 : 1) * t * 0.09 + r * 11;
        return Array.from({ length: Math.ceil((x1 - x0) / gap) + 1 }, (_, i) => {
          const x = x0 - gap + ((((i * gap + go) % (x1 - x0 + gap * 2)) + (x1 - x0 + gap * 2)) % (x1 - x0 + gap * 2));
          const long = 6 + ((i * 5 + r * 3) % 4) * 1.6;
          const bow = Array.from({ length: 9 }, (_, k): Dot => { const p = k / 8; return [x + (p - 0.5) * 2 * long, y + Math.sin(p * 2 * Math.PI) * 1.1 + Math.sin(t / 24 + i + r) * 0.4]; });
          const kept = cutTo([...bow, ...[...bow].reverse().map(([u, v]): Dot => [u, v + 1.1])], shore);
          return kept.length > 2 && <Line key={`${r}-${i}`} dots={kept.map(([u, v]) => on(u, v, z))} fill={tones[(i + r) % 2]} />;
        });
      })}
    </>
  );
};

export const Cloud: React.FC<{ t: number; x: number; y: number; size: number; pace?: number }> = ({ t, x, y, size, pace = 60 }) => (
  <g transform={`translate(${f(x + Math.sin(t / pace) * 7)} ${y}) scale(${f(size * (0.2 + 0.8 * soft(t, 2, 24)))})`} opacity={soft(t, 2, 5)} strokeLinejoin="round" strokeLinecap="round">
    <path d="M-20 8 Q-28 8 -27 0 Q-26 -7 -18 -6 Q-15 -16 -4 -14 Q6 -20 12 -9 Q22 -11 24 -2 Q25 8 16 8 Z" fill={PAPER} stroke={INK} strokeWidth={f(2.6 / size)} />
    <path d="M-20.4 5.4 H16 Q21.6 5.4 21.8 0 Q19 3 12 2.4 Q4 5.4 -4 2.6 Q-13 5 -22 2.4 Q-22 4.6 -20.4 5.4 Z" fill={PAPER_D} /><path d="M-13.4 -8.4 Q-10 -11.6 -5 -11" fill="none" stroke="#FFFFFF" strokeWidth="2" />
  </g>
);
/** Birds that glide, beating their wings now and then. */
export const Bird: React.FC<{ t: number; x: number; y: number; size?: number; wide?: number }> = ({ t, x, y, size = 1, wide = 9 }) => {
  const beats = 0.5 + 0.5 * Math.sin(t / 34 + y);
  const lift = 1.6 + Math.sin(t / 3.6 + x) * 2.6 * beats;
  const [px, py] = [x + Math.sin(t / 46 + y) * wide, y + Math.cos(t / 31 + x) * 2.4];
  return <path d={`M${f(px - 6.4 * size)} ${f(py - lift * size)} Q${f(px - 3 * size)} ${f(py - (lift + 1.4) * size)} ${f(px)} ${f(py)} Q${f(px + 3 * size)} ${f(py - (lift + 1.4) * size)} ${f(px + 6.4 * size)} ${f(py - lift * size)}`} fill="none" stroke={INK} strokeWidth={f(2 * size)} strokeLinecap="round" strokeLinejoin="round" opacity={soft(t, 10, 16)} />;
};
/** A round tree that stirs a little; (x, y) is its foot on the picture. */
export const RoundTree: React.FC<{ at: Dot; t: number; size?: number; tones: [fill: string, dark: string, light: string] }> = ({ at: [x, y], t, size = 1, tones: [fill, dark, light] }) => (
  <g transform={`translate(${f(x)} ${f(y)}) scale(${f(size)})`} strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="2" cy="0" rx="8" ry="2" fill={INK} opacity="0.22" /><path d="M0 0 V-10" stroke={INK} strokeWidth="4" /><path d="M0 -0.6 V-10" stroke="#9C6334" strokeWidth="1.7" />
    <g transform={`rotate(${f(Math.sin(t / 25 + x) * 1.6)} 0 -8)`}>
      <path d="M-7.6 -13 C-11 -16 -8 -21.6 -5 -21 C-4 -26 3 -26 4.4 -22.4 C9 -22.4 10.6 -17 8 -14 C8.6 -9.6 3.6 -7.4 0.6 -9 C-3.4 -6.8 -8 -9 -7.6 -13 Z" fill={fill} stroke={INK} strokeWidth="2.4" /><path d="M5 -20.6 C8.4 -19 8 -10.6 2 -9.8 C5.4 -12.4 6.2 -16.6 5 -20.6 Z" fill={dark} /><path d="M-5.4 -15.6 Q-5 -18.8 -2.4 -20" fill="none" stroke={light} strokeWidth="1.6" />
    </g>
  </g>
);
export type Tones = Record<Side, string>;
/** The tones of a block from its three main ones. */
export const tonesOf = (fill: string, dark: string, light: string): Tones => ({ top: light, front: fill, left: blend(0.4, fill, light), right: dark, back: fill, bottom: dark });
/** A clock on a wall: rim, twelve marks and two hands (`hour` 0..12). */
export const WallClock: React.FC<{ on: Wall; u: number; z: number; r: number; hour: number; face?: string; rim?: string; ink?: string; line?: number }> = ({ on, u, z, r, hour, face = PAPER, rim = "#F2C14E", ink = INK, line = 1.4 }) => {
  const dot = (turns: number, far: number): Dot => on(u + Math.sin(turns * 2 * Math.PI) * far, z + Math.cos(turns * 2 * Math.PI) * far);
  const circle = (far: number) => Array.from({ length: 32 }, (_, i) => dot(i / 32, far));
  return (
    <>
      <Line dots={circle(r)} fill={rim} stroke={INK} width={line} /><Line dots={circle(r * 0.8)} fill={face} stroke={INK} width={line * 0.5} />
      {Array.from({ length: 12 }, (_, i) => <Line key={i} dots={[dot(i / 12, r * 0.58), dot(i / 12, r * 0.7)]} isOpen stroke={ink} width={line * (i % 3 ? 0.4 : 0.7)} />)}
      <Line dots={[dot(hour / 12, 0), dot(hour / 12, r * 0.42)]} isOpen stroke={ink} width={line * 0.95} /><Line dots={[dot(hour % 1, 0), dot(hour % 1, r * 0.62)]} isOpen stroke={ink} width={line * 0.65} />
    </>
  );
};
/** The line that runs down a turned body (`rings` as in Turned) at `degrees` from the front. */
export const ribOf = (cx: number, rings: Ring[], flat: number, degrees: number, wide = 1): Dot[] => rings.map(([r, y]) => [cx + Math.sin((degrees * Math.PI) / 180) * r * wide, y + Math.cos((degrees * Math.PI) / 180) * r * flat * wide]);
/** A steel beam or strut: an open line with its own outline. */
export const Beam: React.FC<{ dots: Dot[]; tone?: string; width?: number }> = ({ dots, tone = RED, width = 2.4 }) => <><Line dots={dots} isOpen stroke={INK} width={width + 2.6} cap="butt" /><Line dots={dots} isOpen stroke={tone} width={width} cap="butt" /></>;
