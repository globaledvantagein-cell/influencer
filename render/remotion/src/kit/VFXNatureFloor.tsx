import React from "react";
import { random } from "remotion";
import { ashFlakes, SHEET } from "./burnMotion";
import { EASE } from "./motion";
import { curlAt } from "./natureAMotion";
import { type Ash, ashAt, DROPS, heapAt, lanesOf, layerAt, SINKS, sinksFrom, sunkAt } from "./settleMotion";
import { softAbs } from "./particleTools";
import { soft, useSlowFx } from "./slowMotion";
import { Full, line, mix, ramp, range, type SceneFx } from "./vfxTools";

/**
 * The lower part of two effects of VFXNatureA.tsx: what is heavy passes the words on their left and right and gathers on
 * the floor of the picture (settleMotion.ts). `zone` tells where the words are.
 */
const FLOOR_AT = 0.945; // height of the floor, share of the picture
/** The burning sheet and its ash run on one clock, a bit slower than life. */
export const PAPER_TEMPO = 0.75;

/* ------------------------------------------------------------------ ink */
/** Heavy drops sink past the words on long threads and run apart on the floor as a dark layer. Part of InkWater. */
export const InkFloor: React.FC<{ t: number; W: number; H: number; u: number; top: number; half: number; bottom: number; color: string; dark: string; isLite: boolean }> = ({ t, W, H, u, top, half, bottom, color, dark, isLite }) => {
  const lanes = lanesOf(W, H, half, true);
  const floor = H * FLOOR_AT;
  const xOf = (n: number) => (n % 2 ? lanes.right : lanes.left);
  const roomOf = (n: number) => (n % 2 ? lanes.room : Math.min(lanes.left, lanes.room));
  const alive = range(DROPS).filter((n) => t > sinksFrom(n) && t < sinksFrom(n) + SINKS + 60);
  const layer = layerAt(t, lanes.left / W, lanes.right / W);
  const high = (W > H ? 58 : 178) * u;
  // slow billows on the layer: where it is thin it lies still
  const surface = range(layer.length).map((i) => { const h = layer[i]; const k = Math.min(1, h * 5); return [(i / (layer.length - 1)) * W, floor - h * high - (Math.sin(i / 3.4 + t / 25) + 0.5 * Math.sin(i / 1.7 - t / 34)) * 9 * u * k] as const; });
  const core = surface.map(([x, y]) => [x, floor - (floor - y) * 0.5] as const);
  return (
    <g strokeLinejoin="round">
      {alive.map((n) => {
        const age = t - sinksFrom(n);
        const big = 0.78 + random(`sink-r${n}`) * 0.22;
        const r = Math.min(34 * u, (roomOf(n) - 6 * u) / 1.95) * big;
        const k = sunkAt(age);
        const y = mix(top - r, floor - r * 0.6, k);
        const x0 = xOf(n) + (random(`sink-x${n}`) - 0.5) * Math.max(0, roomOf(n) - r * 2) * 0.7;
        const bend = Math.min(24 * u, roomOf(n) - r * 1.75);
        // under the words there is room: the ring opens wide, as every sinking ring does, and moves in from the edge
        const inwards = xOf(n) < W / 2 ? 1 : -1;
        const opens = (py: number) => 1 + (W > H ? 0.5 : 1.7) * EASE.inOut(ramp(py, bottom, floor - 90 * u));
        const sway = (py: number) => x0 + (Math.sin(py / (190 * u) + t / 31 + n * 2) * 0.7 + Math.sin(py / (71 * u) - t / 23 + n) * 0.3) * bend * opens(py) + inwards * (opens(py) - 1) * r * 1.9;
        const s = r * opens(y);
        // the head: the same rolled umbrella as above, no two at the same moment of their story, leaning into its way
        const curl = curlAt(0.4 + (0.9 + random(`sink-c${n}`) * 2.5) * (1 - Math.exp(-age / 21)));
        const foot = Math.max(...curl.map((q) => q[1]));
        const lean = Math.atan2(sway(y + 40 * u) - sway(y - 40 * u), 80 * u) * 0.9;
        const place = (px: number, py: number, s: number) => [sway(y) + (px * Math.cos(lean) + py * Math.sin(lean)) * s, y + (py * Math.cos(lean) - px * Math.sin(lean)) * s] as const;
        const head = curl.filter((q) => q[1] > foot - 3 && !(Math.abs(q[0]) < 0.17 && q[1] < foot - 0.7)).map((q) => place(q[0], q[1] - foot, s));
        // its thread: a ribbon of ink that gets thinner upwards, uneven where the water has pulled at it, torn off far above
        const long = Math.min(y - top, 640 * u);
        const ribbon = (thick: number) => {
          const middle = range(33).map((i) => { const k2 = i / 32; const py = y - s * 0.55 - (long - s * 0.55) * k2; return { x: sway(py), py, w: r * opens(py) * thick * (0.5 * (1 - k2) ** 1.6 + 0.07) * (1 + 0.38 * Math.sin(py / (31 * u) + n * 3) * (0.4 + k2)) }; });
          return `M${line([...middle.map((q) => [q.x - q.w, q.py] as const), ...middle.reverse().map((q) => [q.x + q.w, q.py] as const)])}Z`;
        };
        const lands = ramp(age, SINKS - 5, SINKS + 5);
        const goes = 1 - ramp(age, SINKS, SINKS + 45);
        return (
          <g key={n}>
            {!isLite && <path d={ribbon(1.9)} fill={color} opacity={0.14 * goes} />}
            <path d={ribbon(1)} fill={color} fillOpacity={0.5 * goes} stroke={dark} strokeOpacity={0.6 * goes} strokeWidth={2.4 * u} />
            {!isLite && <path d={ribbon(0.34)} fill={dark} opacity={0.6 * goes} />}
            {lands < 1 && <path d={`M${line(head)}Z`} fill={color} stroke={dark} strokeWidth={s * 0.08} opacity={0.92 * (1 - lands)} />}
            {/* the ring hits the floor and runs apart: two rolls travel outwards on it */}
            {lands > 0 && goes > 0 && !isLite && [-1, 1].map((side) => {
              const a = age - SINKS;
              const roll = curlAt(3.4 + Math.min(1.6, a / 22));
              const front = Math.max(...roll.map((q) => q[1]));
              const way = side * (s * 0.8 + 5.4 * Math.max(0, a) ** 0.86 * u * 2.1);
              const rolls = s * (0.8 + a / 110);
              return <path key={side} d={`M${line(roll.filter((q) => q[1] > front - 2.9 && !(Math.abs(q[0]) < 0.17 && q[1] < front - 0.7)).map((q) => [sway(floor) + way + side * (q[1] - front) * rolls, Math.min(floor, floor - rolls * 0.8 + q[0] * rolls)] as const), 2)}Z`} fill={color} fillOpacity={0.6 * lands * goes} stroke={dark} strokeOpacity={0.8 * lands * goes} strokeWidth={r * 0.07} />;
            })}
          </g>
        );
      })}
      <path d={`M0 ${floor}L${line(surface)}L${W} ${floor}Z`} fill={color} fillOpacity="0.5" />
      <path d={`M0 ${floor}L${line(core)}L${W} ${floor}Z`} fill={dark} fillOpacity="0.55" />
      <path d={`M${line(surface.map(([x, y]) => [x, Math.min(y, floor - 2 * u)] as const))}`} fill="none" stroke={dark} strokeWidth={4 * u} opacity={0.75 * ramp(t, SINKS - 6, SINKS + 10)} />
      <path d={`M-20 ${floor}H${W + 20}`} stroke="#4E86D8" strokeWidth={5 * u} opacity={EASE.out(ramp(t, 4, 24))} />
      <rect x={-20} y={floor} width={W + 40} height={H - floor + 20} fill="#7FA9E3" opacity={0.3 * EASE.out(ramp(t, 4, 24))} />
    </g>
  );
};

/* ------------------------------------------------------------------ ash */
const FLAKE = [[-9, -3], [-3, -9], [5, -8], [10, -1], [6, 8], [-2, 7], [-8, 5]] as const;
const CURL = [[-7, 3], [-2, 6.6], [4, 6.4], [8, 2], [3, 4]] as const;
/** Ash and embers of the burning sheet flutter down beside the words and gather on the floor in two mounds. Part of paperBurn. */
export const PaperAsh: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useSlowFx(fx, PAPER_TEMPO);
  if (!isOn || !zone) return null;
  const { text, object } = zone;
  const floor = H * FLOOR_AT;
  const lanes = lanesOf(W, H, text.half, false);
  const one = object.size / 200;
  const all: Ash[] = ashFlakes().filter((q) => (isLite ? q.i % 5 === 0 : q.i % 3 !== 0)).map((q) => {
    const from = [object.x + q.x * one, object.y + (190 - (190 - q.y) * 0.92) * one] as const;
    const luck = (what: string) => random(`ash-${what}${q.i}`);
    const isRight = q.x > SHEET.x + SHEET.w / 2;
    const lane = isRight ? lanes.right : lanes.left;
    return {
      i: q.i, from, isEmber: luck("e") < 0.34, r: q.r * (luck("e") < 0.34 ? 1 : 0.85 + luck("s") * 0.4) * Math.min(1, lanes.room / (44 * u)) * u * (W > H ? 1.35 : 2),
      born: 14 + q.born + 5 + luck("w") * 16, fall: 13.5 + luck("f") * 6,
      lane: lane + (luck("j") - 0.5) * Math.max(0, lanes.room * 2 - 60 * u) * 0.8,
      rest: W * (isRight ? mix(0.96, 0.5, luck("x") ** 1.25) : mix(0.04, 0.5, luck("x") ** 1.25)),
    };
  }).filter((q) => q.born < 14 + 128 && random(`ash-n${q.i}`) < power);
  const flying = all.filter((q) => t > q.born);
  // the heap grows with what has landed: later flakes lie higher
  const landed = flying.length ? flying.filter((q) => ashAt(q, t, { ...text, floor, u }).isDown).length : 0;
  const heap = (k: number) => heapAt(k) * (W > H ? 24 : 84) * u * (landed / Math.max(1, all.length)) ** 0.7;
  const [dark, rim, pale] = [[] as string[], [] as string[], [] as string[]];
  const embers: string[][] = [[], [], []];
  for (const q of flying) {
    const ground = floor - heapAt(q.rest / W) * (W > H ? 24 : 82) * u * random(`ash-h${q.i}`) * Math.min(1, q.born / 90);
    const at = ashAt(q, t, { ...text, floor: ground, u });
    if (q.isEmber) {
      // yellow in the air, red on the floor, then only a grey crumb
      const heat = at.isDown ? 2 : at.age < 26 ? 0 : 1;
      if (at.landed < 70) embers[heat].push(`M${at.x.toFixed(1)} ${at.y.toFixed(1)}h.01`);
      else dark.push(`M${(at.x - 3 * u).toFixed(1)} ${at.y.toFixed(1)}h${5 * u}v${3 * u}h${-5 * u}Z`);
      continue;
    }
    const come = soft(at.age, 0, 9);
    const flat = mix(0.22 + 0.5 * softAbs(Math.cos(at.age * 0.13 + q.i)), 0.42, soft(at.landed, 0, 8));
    const [c, s] = [Math.cos(at.turn + at.tilt * 0.5 * (at.isDown ? 0.3 : 1)), Math.sin(at.turn + at.tilt * 0.5 * (at.isDown ? 0.3 : 1))];
    const k = (q.r / 10) * come;
    const shape = (points: readonly (readonly [number, number])[]) => `M${line(points.map(([px, py]) => { const [x, y] = [px * k, py * k]; return [at.x + x * c - y * s, at.y + (x * s + y * c) * flat] as const; }))}Z`;
    (at.age < 34 ? rim : dark).push(shape(FLAKE));
    pale.push(shape(CURL));
  }
  const mound = `M0 ${floor + 3 * u}L${line(range(41).map((i) => [(i / 40) * W, floor + 3 * u - heap(i / 40)] as const))}L${W} ${floor + 3 * u}Z`;
  return (
    <Full opacity={seen}>
      <ellipse cx={W / 2} cy={floor + 6 * u} rx={W * 0.47} ry={15 * u} fill="#0C1628" opacity={0.1 * ramp(landed, 0, 8)} />
      <path d={mound} fill="#6E6763" opacity={0.8 * ramp(landed, 1, 8)} />
      <path d={dark.join("")} fill="#37322F" stroke="#1B1614" strokeWidth={2.6 * u} />
      <path d={rim.join("")} fill="#37322F" stroke="#E5542A" strokeWidth={3.4 * u} />
      <path d={pale.join("")} fill="#8C8681" />
      {embers.map((list, h) => list.length > 0 && <g key={h}><path d={list.join("")} stroke="#B9401A" strokeWidth={[19, 16, 13][h] * u} /><path d={list.join("")} stroke={["#FFC53D", "#F58A32", "#E5542A"][h]} strokeWidth={[13, 10.5, 8][h] * u} /></g>)}
    </Full>
  );
};
