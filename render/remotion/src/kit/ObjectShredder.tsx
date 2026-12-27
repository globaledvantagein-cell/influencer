import React from "react";
import { BLUE, BLUE_D, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, back, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Loft, Sheet3, type Tones, type V, type View, createView, range, roundedRect, sub } from "./officeSpace";
import { EXIT, SHEET, STRIPS, fedAt, flyAt, isRunning, lampAt, stripAt, swayAt, teethAt } from "./shredderMotion";

/**
 * Paper shredder on a desk: two letters "ABSAGE" go through its cutters and fall as strips into the see-through bin; the letter "EINLADUNG" stays in its
 * stand. Sources: briefs/shredder.md. x to the right, y away from us, z up; the desk is z = 0. Parts of the machine are given from its middle.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const SHELL: Tones = { fill: "#4C5667", shade: "#333B49", light: "#6A7587" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F1F4F9" };
const WOOD: Tones = { fill: "#D9A05F", shade: "#A8713A", light: "#EBC08A" };
const OAK: Tones = { fill: "#A9673A", shade: "#7A4522", light: "#C98A57" };
const SECOND = "#FFF3CF"; // paper of the second letter

const DESK = { half: 88, front: -42, back: 47 };
const MX = -38; // middle of the machine
const [HALF, DEEP] = [39, 21]; // half its width and depth
const HEAD = 88; // its height
const NECK = 61; // lower edge of the head
const SLOT = 27; // half length of the slot

type Pose = (a: number, s: number, near?: number) => V; // `a` from the middle of the sheet, `s` up from its lower edge
const Letter = ({ view, pose, low = 0, paper, title, colour, isGood = false }: { view: View; pose: Pose; low?: number; paper: string; title: string; colour: string; isGood?: boolean }) => {
  const { w, h } = SHEET;
  if (h - low < 0.6) return null;
  const words = (a: number, s: number, size: number, text: string, fill: string) => {
    if (s < low + 0.6) return null;
    const o = pose(a, s, 0.1);
    return <g transform={view.lay(o, sub(pose(a + 0.5, s, 0.1), pose(a - 0.5, s, 0.1)), sub(pose(a, s - 0.5, 0.1), pose(a, s + 0.5, 0.1)))}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={fill}>{text}</text></g>;
  };
  const bar = (a: number, s: number, long: number) => (s > low + 1 ? view.d([pose(a, s, 0.1), pose(a + long, s, 0.1)], true) : "");
  const bars = isGood ? [[-17, 31, 34], [-17, 26.6, 30], [-17, 22.2, 33]] : [[-17, 40, 30], [-17, 35, 34], [-17, 30, 28], [-17, 25, 33], [-17, 20, 31], [-17, 15, 18]];
  return (
    <>
      <Sheet3 view={view} at={(u, v) => pose((u - 0.5) * w, low + (h - low) * v)} n={12} front={paper} back={PAPER_D} outer={3} shade={0.4} level={0.24} />
      {words(0, 47, isGood ? 9.6 : 10.4, title, colour)}
      {isGood && words(0, 38, 4, "zum Vorstellungsgespräch", INK)}
      <path d={bars.map(([a, s, long]) => bar(a, s, long)).join(" ")} fill="none" {...line(1.2, GREY)} />
      {!isGood && 5.4 > low && <path d={view.d([pose(-17, 6.4, 0.1), pose(-3, 6.4, 0.1)], true)} fill="none" {...line(0.9)} />}
      {isGood && (
        <>
          <path d={view.d(range(40).map((i) => { const q = (i / 40) * 2 * Math.PI; return pose(11 + Math.cos(q) * 6.4, 12 + Math.sin(q) * 6.4, 0.1); }))} fill={GREEN} {...line(1.4)} />
          <path d={view.d([pose(7.8, 12, 0.2), pose(10.2, 9.4, 0.2), pose(14.6, 15, 0.2)], true)} fill="none" {...line(2, PAPER)} />
          <path d={view.d(range(16).map((i) => pose(-17 + i * 0.95, 11.6 + Math.sin(i * 1.25) * (1.5 - i * 0.05), 0.1)), true)} fill="none" {...line(1.1, BLUE)} />
          <path d={view.d([pose(-17, 9, 0.1), pose(-1, 9, 0.1)], true)} fill="none" {...line(0.8)} />
        </>
      )}
    </>
  );
};

const Machine = ({ view, t, children }: { view: View; t: number; children: React.ReactNode }) => {
  const at = (x: number, y: number, z: number): V => [MX + x, y, z];
  const box = (from: V, to: V, tones: Tones, outer = 3, inner = 1.2, faces?: Partial<Record<"a0" | "a1" | "b0" | "b1" | "c0" | "c1", string>>) => <Box view={view} from={at(...from)} to={at(...to)} tones={tones} outer={outer} inner={inner} faces={faces} />;
  const shake = isRunning(t) ? 0.18 * Math.sin(t * 2.1) : 0;
  const way = teethAt(t);
  const profile = [[-DEEP - 1, NECK], [-DEEP - 1, HEAD - 12], [-DEEP + 7, HEAD], [DEEP - 3, HEAD], [DEEP + 1, HEAD - 5], [DEEP + 1, NECK]];
  const slope = (x: number, k: number, near = 0): V => at(x, -DEEP - 1 + 8 * k - near, HEAD - 12 + 12 * k + near * 0.6); // on the slanting front of the head
  const front = roundedRect(2 * HALF - 9, NECK - 13, 4, 5).map(([a, b]): V => at(-HALF + 4.5 + a, -DEEP, NECK - 4 - b));
  const lamp = lampAt(t);
  return (
    <g transform={`translate(${shake.toFixed(3)} 0)`}>
      <Cast view={view} points={[-HALF, HALF].flatMap((x) => [-DEEP, DEEP].flatMap((y) => [0, 60].map((z) => at(x, y, z))))} opacity={0.2} />
      {[-HALF + 4, HALF - 12].map((x) => <React.Fragment key={x}>{box([x, -DEEP + 1, 0], [x + 8, -DEEP + 6, 4], SHELL, 2.8, 1)}</React.Fragment>)}
      {/* bin: back, floor, sides; what falls into it; its clear front */}
      {box([-HALF, -DEEP, 3], [HALF, DEEP, NECK], SHELL, 5, 2)}
      <path d={view.d(front)} fill="#CBD8E6" {...line(2)} />
      <path d={view.d([at(-HALF + 4.5, -DEEP, 13), at(-HALF + 9, -DEEP, 8.8), at(HALF - 9, -DEEP, 8.8), at(HALF - 4.5, -DEEP, 13), at(HALF - 10, -DEEP, 17), at(-HALF + 6, -DEEP, 17)])} fill="#AFC0D3" />
      {/* cutters: two shafts of discs, their teeth run down and inwards */}
      <path d={view.d([at(-SLOT - 3, -DEEP, NECK - 4), at(SLOT + 3, -DEEP, NECK - 4), at(SLOT + 3, -DEEP, EXIT), at(-SLOT - 3, -DEEP, EXIT)])} fill="#262C36" {...line(1.4)} />
      {STRIPS.map((s, i) => {
        const strip = stripAt(s, t);
        if (!strip) return null;
        const points = strip.points.map(([x, z]) => at(x, -DEEP + 2 + (strip.y + 9) * 0.3, Math.min(EXIT, z)));
        const paper = s.isLate ? SECOND : PAPER;
        /** A little further than the end of the strip, so that its outline goes round the end too. */
        const past = (a: V, b: V): V => { const d = sub(b, a); const k = 0.6 / Math.max(0.01, Math.hypot(...d)); return [b[0] + d[0] * k, b[1] + d[1] * k, b[2] + d[2] * k]; };
        return (
          <g key={i} fill="none">
            <path d={view.d([past(points[1], points[0]), ...points, past(points[points.length - 2], points[points.length - 1])], true)} {...line(4.5)} strokeLinecap="butt" />
            <path d={view.d(points, true)} {...line(3.3, i % 3 === 1 ? blend(0.12, paper, "#6B7A93") : paper)} strokeLinecap="butt" />
            {i % 2 === 0 && <path d={view.d(points.slice(2, -2), true)} {...line(0.7, GREY)} strokeDasharray="1.7 3.2" strokeLinecap="butt" />}
          </g>
        );
      })}
      {range(14).map((i) => {
        const x = -SLOT - 1 + i * 4.2;
        const z = (k: number) => { const p = (((way * 0.8 + k * 3.4 + (i % 2) * 1.7) % 6.8) + 6.8) % 6.8; return NECK - 6.2 - p * 0.52; };
        return (
          <g key={i}>
            <path d={view.d([at(x, -DEEP - 0.3, NECK - 4), at(x + 2.6, -DEEP - 0.3, NECK - 4), at(x + 2.6, -DEEP - 0.3, EXIT + 0.8), at(x, -DEEP - 0.3, EXIT + 0.8)])} fill={i % 2 ? STEEL.fill : STEEL.shade} {...line(0.9)} />
            <path d={[0, 1].map((k) => view.d([at(x + 0.7, -DEEP - 0.4, z(k)), at(x + 1.9, -DEEP - 0.4, z(k))], true)).join(" ")} fill="none" {...line(0.7)} />
          </g>
        );
      })}
      {/* glass of the bin: a shine, the handle, the rim */}
      <path d={view.d([at(-24, -DEEP, 53), at(-14, -DEEP, 53), at(-29, -DEEP, 14), at(-32, -DEEP, 14), at(-32, -DEEP, 32)])} fill={PAPER} opacity="0.2" />
      <path d={view.d(front)} fill="none" {...line(2)} />
      {/* side: vents */}
      <path d={range(5).map((i) => view.d([at(HALF, -9, 45 - i * 6), at(HALF, 11, 45 - i * 6)], true)).join(" ")} fill="none" {...line(1.7)} />
      <path d={range(5).map((i) => view.d([at(HALF, -9, 43.6 - i * 6), at(HALF, 11, 43.6 - i * 6)], true)).join(" ")} fill="none" {...line(0.6, SHELL.light)} />

      {/* head with the slot */}
      <Loft view={view} rings={[-HALF - 1, HALF + 1].map((x) => profile.map(([y, z]) => at(x, y, z)))} tones={SHELL} outer={4.2} inner={1.7} crease={20} />
      <path d={view.d(roundedRect(2 * SLOT, 4.6, 2.2).map(([a, b]) => at(-SLOT + a, 4.4 - b, HEAD)))} fill="#15181E" {...line(1.4)} />
      {children}
      {/* the top in front of the slot covers the lower edge of the sheet */}
      <path d={view.d([at(-SLOT + 1.6, 0, HEAD), at(SLOT - 1.6, 0, HEAD), at(SLOT - 1.6, -8, HEAD), at(-SLOT + 1.6, -8, HEAD)])} fill={SHELL.light} />
      <path d={view.d([at(-SLOT + 1.6, 0, HEAD), at(SLOT - 1.6, 0, HEAD)], true)} fill="none" {...line(1.4)} />
      {/* switch, lamps */}
      <path d={view.d([[-31, 0.22], [-13, 0.22], [-13, 0.78], [-31, 0.78]].map(([x, k]) => slope(x, k)))} fill="#262C36" {...line(1.2)} />
      <path d={view.d([[-30, 0.3], [-23, 0.3], [-23, 0.7], [-30, 0.7]].map(([x, k]) => slope(x + 0.6 + 7.6 * lamp, k, 0)))} fill={blend(lamp, "#AEB9C8", "#5CE08F")} {...line(1)} />
      {[[-5, lamp, "#4BE08A"], [2, (1 - lamp) * (0.62 + 0.38 * Math.sin(t / 11)), "#7FB2FF"], [9, 0, RED]].map(([x, on, colour]) => <path key={x as number} d={view.d(range(24).map((i) => { const q = (i / 24) * 2 * Math.PI; return slope((x as number) + Math.cos(q) * 1.7, 0.5 + Math.sin(q) * 0.13); }))} fill={blend(on as number, "#5A6475", colour as string)} {...line(1)} />)}
    </g>
  );
};

export const ShredderObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const view = createView({ turn: 14, pitch: 21, far: 820, look: [0, 0, 64], at: [100, 104], zoom: 0.98 });
  const { half, front } = DESK;
  const ground = 188 - Math.max(view.p([-half, front, -8])[1], view.p([half, front, -8])[1]);
  /** Upright over the slot: held by the rollers it leans back a little and trembles while they pull. */
  const inSlot = (i: number): Pose => (a, s, near = 0) => { const up = s - fedAt(i, t); return [MX + a, 1.8 + 0.0024 * up * up + (isRunning(t) ? 0.012 * up * Math.sin(t * 0.7) : 0) - near, HEAD - 1 + up]; };
  const fly = flyAt(t);
  const flying: Pose = (a, s, near = 0) => {
    const q = (fly * 90 * Math.PI) / 180;
    const goal = inSlot(1)(a, s);
    const from: V = [49 + a, -39 + s, 1.4 + near];
    const bow = Math.sin(fly * Math.PI);
    const base: V = [49 + (MX - 49) * fly, -39 + 40.8 * fly - bow * 16, 1.4 + (HEAD - 2.4) * fly ** 0.7 + bow * 6];
    if (fly <= 0) return from;
    if (fly >= 1) return [goal[0], goal[1] - near, goal[2]];
    return [base[0] + a, base[1] + Math.cos(q) * s - Math.sin(q) * near + 0.0024 * s * s * fly, base[2] + Math.sin(q) * s + Math.cos(q) * near];
  };
  const isIn = fly >= 1;
  const lean = 0.2 + (swayAt(t) * Math.PI) / 180;
  const standing: Pose = (a, s, near = 0) => [52 + a, 31 + Math.sin(lean * Math.min(1, s / 30)) * s * 0.9 - near, 4 + Math.cos(lean) * s];
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[-half, front, -8]} to={[half, DESK.back, 0]} tones={WOOD} outer={5} inner={1.8} faces={{ a1: INK }} />
      <path d={[[-82, 34, 30], [-80, -36, 40], [2, 6, 26], [-8, -30, 24], [70, -24, 14], [6, 34, 20]].map(([x, y, len]) => view.d([[x, y, 0], [x + len / 2, y + 0.7, 0], [x + len, y, 0]], true)).join(" ")} fill="none" {...line(0.9, "#C48A49")} />
      <path d={[[-78, -3, 50], [-10, -5, 44], [48, -3.4, 30]].map(([x, z, len]) => view.d([[x, front, z], [x + len, front, z]], true)).join(" ")} fill="none" {...line(0.8, "#B5793C")} />

      {/* the good letter in its wooden stand */}
      <Cast view={view} points={[[30, 32, 0], [74, 32, 0], [74, 38, 24], [30, 38, 24]]} opacity={0.2} />
      <Box view={view} from={[26, 33, 0]} to={[78, 40, 6]} tones={OAK} outer={3.6} inner={1.3} />
      <Letter view={view} pose={standing} paper={PAPER} title="EINLADUNG" colour={BLUE_D} isGood />
      <Box view={view} from={[26, 25, 0]} to={[78, 29.6, 6]} tones={OAK} outer={3.6} inner={1.3} />

      <Machine view={view} t={t}>
        <Letter view={view} pose={inSlot(0)} low={fedAt(0, t)} paper={PAPER} title="ABSAGE" colour={RED} />
        {isIn && <Letter view={view} pose={inSlot(1)} low={fedAt(1, t)} paper={SECOND} title="ABSAGE" colour={RED} />}
      </Machine>
      {!isIn && (
        <>
          <path d={view.d([[28 - fly * 60, -37, 0.2], [74 - fly * 60, -37, 0.2], [74 - fly * 60, 22, 0.2], [28 - fly * 60, 22, 0.2]])} fill={INK} opacity={0.2 * Math.max(0, 1 - fly * 2.4)} />
          <Letter view={view} pose={flying} paper={SECOND} title="ABSAGE" colour={RED} />
        </>
      )}
    </g>
  );
};
