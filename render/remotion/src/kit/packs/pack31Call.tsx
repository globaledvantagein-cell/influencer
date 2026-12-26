import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { Calendar, Checklist, CHOSEN, circle, Coffee, Glasses, Laptop, moved, Page, Pen, PEN, Phone, placeOn, RINGS, RUN, type Spot, TICKS } from "./pack31Desk";
import { type Dot, hold, lookAt, n1, open, oval, type Place, plainId, sheetOf } from "./pack31Page";
import { soft } from "./softMotion";

/**
 * `callComesIn`: a table, seen steeply from above. A telephone rings: rings of light run out over the wood. Whatever the first
 * one reaches moves to its place: papers become a pile, the list lies straight, the coffee ripples. A red pen draws a ring round one
 * day of the calendar (no figures, no date), then the three points of the list get their ticks. The things: pack31Desk.tsx.
 */
const LATER = 130; // once all is done a soft ring goes out so often
const laterRings = (t: number, many: number) => range(many).map((i) => RINGS[2] + 100 + (Math.floor(Math.max(0, t - RINGS[2] - 100) / LATER) - i) * LATER).filter((from) => from >= RINGS[2] + 100);

export const CallComesIn: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plainId(useId());
  if (!isOn) return null;
  const { isShort, near } = sheetOf(props.zone, W, H);
  const free = H - near;
  const size = isShort ? hold(free / 3.9, 116, 158) : hold(free / 2.45, 52, 118);
  const come = soft(t, -6, 24);
  const lens = { goal: [0, 0, isShort ? 0.25 : 0.1] as Place, far: 17, turn: (isShort ? 2.2 : 0.8) * Math.sin(t / 130) - 3 * (1 - soft(t, 0, 160)), tilt: isShort ? 50 : 40, size, x: W / 2, y: near + free * (isShort ? 0.54 : 0.6) };
  const desktop: Spot = { x: -6.3, z: -0.25, turn: 0.05 };
  const first = lookAt(lens);
  // 16:9: the upper edge of the screen stays below the words
  const c = isShort ? first : lookAt({ ...lens, y: lens.y + Math.max(0, near + 10 - Math.min(first.put(placeOn(desktop, -1.6, 1.8, 0.76))[1], first.put(placeOn(desktop, 1.6, 1.8, 0.76))[1])) });
  const line = size * 0.026;
  const call: Spot = isShort ? { x: -2.5, z: -0.5, turn: 0.16 } : { x: -2.95, z: 0, turn: 0.14 };
  const page: Spot = isShort ? { x: 0, z: 0.02, turn: -0.05 } : { x: -0.1, z: 0.05, turn: -0.03 };
  const list = moved(t, isShort ? { x: 2.95, z: -0.7, turn: -0.55 } : { x: 3.4, z: -0.2, turn: -0.6 }, isShort ? { x: 2.6, z: -0.1, turn: 0.04 } : { x: 2.7, z: 0.05, turn: 0.03 }, call);
  const papers = (isShort ? [[-0.75, 0.75, 0.42, 1.02], [2.2, 0.72, -0.4, 0.96], [0.7, 0.8, 0.16, 0.9]] : [[5.6, 0.6, 0.7, 5.42], [7.1, -0.4, -0.55, 5.36], [6.2, 0.2, 0.25, 5.3]]).map(([x, z, turn, to], i) => moved(t, { x, z, turn }, isShort ? { x: to, z: 0.86, turn: 0.02 + i * 0.02 } : { x: to, z: 0.12, turn: 0.02 + i * 0.02 }, call));
  const cup = isShort ? { x: -2.45, z: 1.5 } : { x: 7.75, z: 0.35 };
  const rest: Spot = isShort ? { x: -0.6, z: -1.5, turn: 0.4 } : { x: 1.35, z: -0.75, turn: 0.7 };
  // the edge of a round table: it leaves the picture on both sides and below
  const bend = (isShort ? 74 : 60) * 1.24;
  const edge = near + (isShort ? 12 : 8);
  const rim = (dy: number) => `M-60 ${n1(edge + bend + dy)}Q${n1(W / 2)} ${n1(edge - bend + dy)} ${W + 60} ${n1(edge + bend + dy)}`;
  /** The part of a ring that lies on the table: behind its edge there is nothing for the light to fall on. */
  const onTable = (r: number) => {
    const dots = range(73).map((i): Dot => { const a = (i / 72) * Math.PI * 2; return c.put([call.x + Math.cos(a) * r, 0, call.z + Math.sin(a) * r]); });
    const over = ([x, y]: Dot) => { const u = hold((x + 60) / (W + 120), 0, 1); return y - (edge + bend - 4 * u * (1 - u) * bend) - 12; };
    let d = "";
    dots.forEach((q, i) => {
      if (i === 0) { if (over(q) > 0) d = `M${n1(q[0])} ${n1(q[1])}`; return; }
      const [a, b] = [over(dots[i - 1]), over(q)];
      const cut = (): Dot => { const k = a / (a - b); return [mix(dots[i - 1][0], q[0], k), mix(dots[i - 1][1], q[1], k)]; };
      if (a <= 0 && b > 0) { const e = cut(); d += `M${n1(e[0])} ${n1(e[1])}`; }
      if (b > 0) d += `L${n1(q[0])} ${n1(q[1])}`;
      else if (a > 0) { const e = cut(); d += `L${n1(e[0])} ${n1(e[1])}`; }
    });
    return d;
  };
  const waves = [...RINGS.map((from) => ({ from, power: 1 })), ...laterRings(t, 2).map((from) => ({ from, power: 0.6 }))].filter((w) => t > w.from && t - w.from < 125);
  const out = soft(t, PEN[2], PEN[2] + 62);
  const halo = soft(t, PEN[2], PEN[2] + 12) * (1 - soft(t, PEN[2] + 20, PEN[2] + 62));
  const day = placeOn(page, ...CHOSEN);
  return (
    <Full opacity={seen * soft(t, -6, 14)}>
      <defs><radialGradient id={`${id}p`}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" /><stop offset="0.5" stopColor="#BFDCFF" stopOpacity="0.6" /><stop offset="1" stopColor="#BFDCFF" stopOpacity="0" /></radialGradient><linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3D3A0" /><stop offset="1" stopColor="#DFAE6C" /></linearGradient></defs>
      <g transform={`translate(0 ${n1((1 - come) * free * 0.5)})`}>
        <path d={`${rim(0)}V${H + 60}H-60Z`} fill={`url(#${id}t)`} stroke={INK} strokeWidth="5" />
        <path d={rim(9)} fill="none" stroke="#FCEBCB" strokeWidth="7" />
        <path d={range(isShort ? 9 : 7).map((i) => { const y = edge + bend * 0.8 + (i + 0.6) * (isShort ? 58 : 30); return `M-20 ${n1(y + 14)}C${n1(W * 0.3)} ${n1(y - 16 - (i % 3) * 8)} ${n1(W * 0.6)} ${n1(y + 18 + (i % 2) * 12)} ${W + 20} ${n1(y)}`; }).join("")} fill="none" stroke="#C99656" strokeWidth="2.600" opacity="0.7" />
        {!isShort && <Laptop c={c} s={desktop} line={line} on={soft(t, 40, 66)} />}
        {papers.map((s, i) => <Page key={i} c={c} s={s} line={line} tone={["#CFE0FB", "#FFE08A", "#CFE0FB"][i]} />)}
        <Checklist c={c} s={list} t={t} line={line} />
        <Calendar c={c} s={page} t={t} line={line} />
        {/* light runs out over the wood and over everything that lies flat */}
        {waves.map(({ from, power }) => {
          const age = t - from;
          const r = 0.5 + age * RUN;
          const shown = soft(age, 0, 14) * (1 - soft(age, 50, 125)) * power;
          const d = onTable(r);
          return <g key={from} fill="none"><path d={d} stroke="#FFFFFF" strokeWidth={n1(size * 0.17)} opacity={(shown * 0.55).toFixed(3)} /><path d={d} stroke="#1F6FEB" strokeWidth={n1(size * 0.045)} opacity={shown.toFixed(3)} /><path d={onTable(r - 0.2)} stroke="#FFFFFF" strokeWidth={n1(size * 0.035)} opacity={shown.toFixed(3)} /></g>;
        })}
        {halo > 0 && <path d={circle(c, day[0], 0.02, day[2], 0.3 + 0.7 * out)} fill="none" stroke="#FFC53D" strokeWidth={n1(size * 0.1 * (1 - 0.6 * out))} opacity={halo.toFixed(3)} />}
        <Coffee c={c} x={cup.x} z={cup.z} t={t} line={line} hit={RINGS[0] + Math.hypot(cup.x - call.x, cup.z - call.z) / RUN - 8} ceiling={near + 4} />
        {!isShort && <Glasses c={c} s={moved(t, { x: 5.9, z: -0.7, turn: 0.9 }, { x: 5.35, z: -0.55, turn: 0.12 }, call)} />}
        <Phone c={c} s={call} t={t} line={line} id={`${id}p`} />
        <Pen c={c} t={t} page={page} rest={rest} line={line} />
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object, in units of its board */
const SIGNS = ["paper", "talk", "way"] as const; // the same three points as on the list
/** The rings of the call go out behind the object; then the three points of the list stand beside it and get their ticks. */
export const CallRings: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  if (!isOn) return null;
  const { object, k: unit } = sheetOf(props.zone, W, H);
  const beside = Math.min(object.x, W - object.x - object.size) / unit;
  const top = -Math.min(34, (props.room ?? 30) - 6);
  const waves = [...RINGS.flatMap((r) => [r, r + 12]), ...laterRings(t, 1)].filter((from) => t > from && t - from < 84);
  const x = Math.min(beside - 27, 44);
  return (
    <>
      <OnObject size={props.size} opacity={seen} isBehind>
        {waves.map((from) => {
          const age = t - from;
          const go = 1 - (1 - age / 84) ** 2;
          const [rx, ry] = [mix(62, Math.min(beside + 92, 176), go), mix(50, Math.min(100 - top, 112), go)];
          const shown = soft(age, 0, 16) * (1 - soft(age, 34, 84));
          // two arcs, left and right, as a ringing bell is drawn: nothing above and below, there are the name and the words
          const arc = (s: number) => open(range(21).map((i): Dot => { const a = ((i - 10) / 10) * 0.86; return [100 + s * Math.cos(a) * rx, 96 + Math.sin(a) * ry]; }));
          return <g key={from} fill="none" opacity={shown.toFixed(3)}><path d={arc(-1) + arc(1)} stroke={INK} strokeWidth={n1(mix(11, 7, go))} /><path d={arc(-1) + arc(1)} stroke="#FFC53D" strokeWidth={n1(mix(6.5, 3.4, go))} /></g>;
        })}
      </OnObject>
      <OnObject size={props.size} opacity={seen}>
        {SIGNS.map((sign, i) => {
          const from = PEN[1] + i * 13;
          const k = soft(t, from, from + 32);
          if (k <= 0) return null;
          const done = soft(t, TICKS[i], TICKS[i] + 24);
          const cx = i === 1 ? 200 + x : -x;
          const cy = [44, 92, 142][i] + Math.sin(t / 38 + i * 2) * 1.6;
          return (
            <g key={sign} transform={`translate(${n1(mix(100, cx, k))} ${n1(mix(100, cy, k))}) scale(${mix(0.5, 1, k).toFixed(3)})`} opacity={soft(k, 0.1, 0.6).toFixed(3)} stroke={INK} strokeWidth="3" fill="none">
              <path d={oval(1.6, 2.6, 21)} fill={INK} /><path d={oval(0, 0, 21)} fill={["#FFFFFF", "#FFF4D6", "#E8F0FE"][i]} />
              {sign === "paper" && <><path d="M-9 -12H5L10 -7V12H-9Z" fill="#CFE0FB" /><path d="M-4 -3H5M-4 2H5M-4 7H2" strokeWidth="2.200" /></>}
              {sign === "talk" && <><path d="M-12 -10H12V6H1L-6 13V6H-12Z" fill="#FFC53D" /><path d={oval(-6, -2, 0.8) + oval(0, -2, 0.8) + oval(6, -2, 0.8)} /></>}
              {sign === "way" && <><path d="M0 13C-8 4 -10 0 -10 -4A10 10 0 0 1 10 -4C10 0 8 4 0 13Z" fill="#DD1F26" /><path d={oval(0, -4, 3.6)} fill="#FFFFFF" strokeWidth="2.200" /></>}
              {done > 0 && <g transform={`translate(15 -14) scale(${done.toFixed(3)})`}><path d={oval(0, 0, 9)} fill="#22A05A" strokeWidth="2.600" /><path d="M-4 0L-1 3.400L4.600 -3.600" stroke="#FFFFFF" /></g>}
            </g>
          );
        })}
      </OnObject>
    </>
  );
};
