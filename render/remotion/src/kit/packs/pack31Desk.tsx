import React from "react";
import { FONT } from "../theme";
import { INK, mix, range } from "../vfxTools";
import { type Camera, type Dot, hold, n1, open, oval, type Place, poly } from "./pack31Page";
import { blend, bump, nudge, soft } from "./softMotion";

/**
 * What lies on the table of `callComesIn` and when it does what. A length of 1 is 10 cm, y = 0 is the wood. Times are ticks.
 */
export const RINGS = [20, 56, 92]; // a ring of light leaves the telephone
export const RUN = 0.082; // so far it gets in a tick
const ANSWER = 104;
export const PEN = [92, 104, 150, 164, 196] as const; // lifts off, comes down, ring is closed, lifts, lies beside the calendar
export const TICKS = [172, 196, 220] as const;

export type Spot = { x: number; z: number; turn: number; y?: number };
export const placeOn = ({ x, z, turn, y = 0 }: Spot, u: number, v: number, up = 0): Place => [x + u * Math.cos(turn) - v * Math.sin(turn), y + up, z + u * Math.sin(turn) + v * Math.cos(turn)];
const laid = (c: Camera, s: Spot, u: number, v: number) => c.lay(placeOn(s, u, v), [Math.cos(s.turn), 0, Math.sin(s.turn)], [Math.sin(s.turn), 0, -Math.cos(s.turn)]);
/** Corners of a rectangle with round corners, middle at 0. */
const rounded = (w: number, h: number, r: number) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => range(5).map((i): Dot => { const a = (q + i / 4) * (Math.PI / 2); return [sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]; }));
const shapeOf = (c: Camera, s: Spot, dots: readonly Dot[], up = 0) => c.face(dots.map(([u, v]) => placeOn(s, u, v, up)));
const quad = (c: Camera, s: Spot, u: number, v: number, w: number, h: number, up = 0) => shapeOf(c, s, [[u, v], [u + w, v], [u + w, v + h], [u, v + h]], up);
const rule = (c: Camera, s: Spot, u: number, v: number, w: number) => c.stroke([placeOn(s, u, v), placeOn(s, u + w, v)]);
export const circle = (c: Camera, x: number, y: number, z: number, r: number) => c.face(range(40).map((i): Place => { const a = (i / 40) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }));
/** From where it lay to where it belongs, once the first ring has come to it. */
export const moved = (t: number, from: Spot, to: Spot, call: Spot): Spot => {
  const at = RINGS[0] + Math.hypot(from.x - call.x, from.z - call.z) / RUN - 6;
  const k = soft(t, at, at + 50);
  return { x: mix(from.x, to.x, k), z: mix(from.z, to.z, k), turn: mix(from.turn, to.turn, k), y: 0.16 * bump(k, 0, 1) };
};
const SHADE = "#5B3410";

const Sheet: React.FC<{ c: Camera; s: Spot; w: number; h: number; line: number; tone?: string; children?: React.ReactNode }> = ({ c, s, w, h, line, tone = "#FFFFFF", children }) => (
  <g strokeLinejoin="round">
    <path d={quad(c, { ...s, x: s.x + 0.07 + (s.y ?? 0) * 0.7, z: s.z - 0.07 - (s.y ?? 0) * 0.5, y: 0 }, -w / 2, -h / 2, w, h)} fill={SHADE} opacity="0.26" />
    <path d={quad(c, s, -w / 2, -h / 2, w, h)} fill={tone} stroke={INK} strokeWidth={n1(line)} />
    {children}
  </g>
);

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const [CW, CH] = [3.1, 2.36];
const cell = (col: number, row: number): Dot => [-CW / 2 + 0.17 + (col + 0.5) * 0.395, CH / 2 - 0.86 - row * 0.345];
export const CHOSEN = cell(3, 2);
/** Way of the pen: a ring that is not quite round and closes a little past its start. */
const ringAt = (p: number): Dot => { const a = 1.9 - p * Math.PI * 2.12; const r = 1 + 0.05 * p; return [CHOSEN[0] + Math.cos(a) * 0.3 * r, CHOSEN[1] + Math.sin(a) * 0.245 * r]; };
const drawnAt = (t: number) => soft(t, PEN[1], PEN[2]);
export const Calendar: React.FC<{ c: Camera; s: Spot; t: number; line: number }> = ({ c, s, t, line }) => {
  const u = c.sizeAt([s.x, 0, s.z]);
  const p = drawnAt(t);
  const on = soft(t, PEN[2] - 14, PEN[2] + 16);
  const cells = (isWeekend: boolean) => range(35).filter((i) => (i % 7 > 4) === isWeekend && !(i === 0 || i === 34)).map((i) => { const [a, b] = cell(i % 7, Math.floor(i / 7)); return quad(c, s, a - 0.17, b - 0.145, 0.34, 0.29); }).join("");
  return (
    <Sheet c={c} s={s} w={CW} h={CH} line={line}>
      <path d={quad(c, s, -CW / 2, CH / 2 - 0.42, CW, 0.42)} fill="#DD1F26" stroke={INK} strokeWidth={n1(line)} />
      <text transform={laid(c, s, 0, CH / 2 - 0.33)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.34" letterSpacing="0.03" fill="#FFFFFF">INTERVIEW</text>
      <path d={range(9).map((i) => shapeOf(c, s, [[-1.3 + i * 0.325, CH / 2 - 0.06], [-1.24 + i * 0.325, CH / 2 - 0.06], [-1.24 + i * 0.325, CH / 2 + 0.1], [-1.3 + i * 0.325, CH / 2 + 0.1]], 0.03)).join("")} fill="#C3CDDF" stroke={INK} strokeWidth={n1(line * 0.6)} />
      {DAYS.map((day, i) => <text key={day} transform={laid(c, s, cell(i, 0)[0], CH / 2 - 0.63)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.19" fill={i > 4 ? "#DD1F26" : INK}>{day}</text>)}
      <path d={cells(false)} fill="#EEF2F9" stroke="#A9B4C8" strokeWidth={n1(line * 0.4)} /><path d={cells(true)} fill="#FDE8E6" stroke="#D9A9A9" strokeWidth={n1(line * 0.4)} />
      {on > 0 && <path d={quad(c, s, CHOSEN[0] - 0.17, CHOSEN[1] - 0.145, 0.34, 0.29)} fill="#FFC53D" opacity={on.toFixed(3)} />}
      {on > 0 && <path d={open(([[-0.08, 0.01], [-0.02, -0.06], [0.1, 0.08]] as const).map(([a, b]) => c.put(placeOn(s, CHOSEN[0] + a, CHOSEN[1] + b))))} pathLength="1" strokeDasharray="1" strokeDashoffset={(1 - on).toFixed(3)} fill="none" stroke={INK} strokeWidth={n1(u * 0.04)} strokeLinecap="round" />}
      {p > 0 && <path d={c.stroke(range(45).map((i) => placeOn(s, ...ringAt((p * i) / 44))))} fill="none" stroke="#DD1F26" strokeWidth={n1(u * 0.062)} strokeLinecap="round" strokeLinejoin="round" />}
    </Sheet>
  );
};

/** The red pen: its tip on the paper, the shaft leans away from it. */
export const Pen: React.FC<{ c: Camera; t: number; page: Spot; rest: Spot; line: number }> = ({ c, t, page, rest, line }) => {
  const [up, down, end, off, lies] = PEN;
  const at = placeOn(page, ...ringAt(drawnAt(t)));
  const [a, b] = [soft(t, up - 12, down), soft(t, end, lies)];
  const from: Place = b > 0 ? [page.x - 0.62, 0.06, page.z - CH / 2 - 0.27] : placeOn(rest, -0.72, 0, 0.06);
  const k = a * (1 - b);
  const high = 0.75 * bump(t, up - 12, down) + 0.6 * bump(t, end, lies - 6) * soft(t, end, off);
  const tip: Place = [mix(from[0], at[0], k), mix(from[1], 0.02, k) + high, mix(from[2], at[2], k)];
  const flat: Place = b > 0 ? [1, 0, 0.02] : [Math.cos(rest.turn), 0, Math.sin(rest.turn)];
  const lean: Place = [0.5, 0.78, -0.36];
  const way = [mix(flat[0], lean[0], k), mix(flat[1], lean[1], k), mix(flat[2], lean[2], k)];
  const long = 1.5 / Math.hypot(...way);
  const p = (q: number) => c.put([tip[0] + way[0] * long * q, tip[1] + way[1] * long * q, tip[2] + way[2] * long * q]);
  const shade = (q: number) => c.put([tip[0] + way[0] * long * q + 0.08 + tip[1] * 0.4, 0, tip[2] + way[2] * long * q - 0.06 - tip[1] * 0.3]);
  const u = c.sizeAt(tip);
  return (
    <g strokeLinecap="round" fill="none">
      <path d={open([shade(0.04), shade(0.98)])} stroke={SHADE} opacity="0.26" strokeWidth={n1(u * 0.15)} />
      <path d={open([p(0.02), p(0.12)])} stroke={INK} strokeWidth={n1(u * 0.08 + line)} /><path d={open([p(0.02), p(0.12)])} stroke="#DD1F26" strokeWidth={n1(u * 0.06)} />
      <path d={open([p(0.14), p(0.98)])} stroke={INK} strokeWidth={n1(u * 0.17 + line * 1.4)} /><path d={open([p(0.14), p(0.98)])} stroke="#DD1F26" strokeWidth={n1(u * 0.17)} />
      <path d={open([p(0.2), p(0.62)])} stroke="#FF9A92" strokeWidth={n1(u * 0.035)} /><path d={open([p(0.68), p(0.96)])} stroke="#A8141A" strokeWidth={n1(u * 0.17)} strokeLinecap="butt" /><path d={open([p(0.65), p(0.68)])} stroke="#FFFFFF" strokeWidth={n1(u * 0.17)} strokeLinecap="butt" />
    </g>
  );
};

export const Phone: React.FC<{ c: Camera; s: Spot; t: number; line: number; id: string }> = ({ c, s, t, line, id }) => {
  const [w, h] = [1.02, 1.98];
  const u = c.sizeAt([s.x, 0, s.z]);
  const on = soft(t, 8, 26);
  const yes = soft(t, ANSWER, ANSWER + 26);
  const beat = Math.min(1, RINGS.reduce((m, r) => m + bump(t, r - 12, r + 26), 0)) * (1 - yes);
  const top = { ...s, y: 0.11 };
  const disc = (a: number, b: number, r: number) => shapeOf(c, top, range(28).map((i): Dot => [a + Math.cos((i / 28) * Math.PI * 2) * r, b + Math.sin((i / 28) * Math.PI * 2) * r]));
  const [gx, gy] = c.put(placeOn(top, 0, 0));
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={oval(gx, gy, u * 1.7, u * 1.5)} fill={`url(#${id})`} opacity={(on * (0.55 + 0.45 * beat)).toFixed(3)} />
      <path d={shapeOf(c, { ...s, x: s.x + 0.1, z: s.z - 0.1 }, rounded(w, h, 0.17))} fill={SHADE} opacity="0.3" />
      <path d={shapeOf(c, s, rounded(w, h, 0.17))} fill="#33415E" stroke={INK} strokeWidth={n1(line * 1.6)} /><path d={shapeOf(c, top, rounded(w, h, 0.17))} fill="#1B2742" stroke={INK} strokeWidth={n1(line)} />
      <path d={shapeOf(c, top, rounded(w - 0.12, h - 0.12, 0.12))} fill={blend("#22304F", "#CFE0FB", on)} />
      <g opacity={on.toFixed(3)}>
        <path d={shapeOf(c, top, [[-0.45, 0.3], [0.45, 0.3], [0.45, 0.82], [0.35, 0.93], [-0.35, 0.93], [-0.45, 0.82]])} fill="#1F6FEB" />
        <path d={disc(0, 0.44, 0.3)} fill="#FFFFFF" stroke={INK} strokeWidth={n1(line * 0.8)} />
        {/* a house of offices, the sign of the one who calls */}
        <path d={quad(c, top, -0.13, 0.27, 0.26, 0.36)} fill="#FFC53D" stroke={INK} strokeWidth={n1(line * 0.7)} /><path d={[0.34, 0.45, 0.55].map((v) => rule(c, top, -0.08, v, 0.05) + rule(c, top, 0.03, v, 0.05)).join("")} stroke={INK} strokeWidth={n1(u * 0.035)} strokeLinecap="butt" />
        <text transform={laid(c, top, 0, -0.17)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.36" fill={INK}>JOB</text>
        <path d={disc(-0.24, -0.62, 0.16 * (1 - yes) + 0.001)} fill="#DD1F26" stroke={INK} strokeWidth={n1(line * 0.8 * (1 - yes))} />
        <path d={disc(mix(0.24, 0, yes), -0.6, mix(0.16, 0.25, yes) + 0.025 * beat)} fill="#22A05A" stroke={INK} strokeWidth={n1(line * 0.9)} />
        <path d={c.stroke(([[-0.095, 0.0], [-0.03, -0.075], [0.11, 0.09]] as const).map(([a, b]) => placeOn(top, a, -0.6 + b)))} fill="none" stroke="#FFFFFF" strokeWidth={n1(u * 0.06)} opacity={yes.toFixed(3)} />
        <g opacity={(1 - yes).toFixed(3)} fill="none" stroke="#FFFFFF" strokeWidth={n1(u * 0.055)}><path d={c.stroke(([[-0.07, 0.05], [-0.05, -0.04], [0.02, -0.07], [0.08, -0.05]] as const).map(([a, b]) => placeOn(top, 0.24 + a, -0.61 + b)))} /><path d={c.stroke(([[-0.08, -0.03], [-0.03, 0.03], [0.04, 0.03], [0.09, -0.03]] as const).map(([a, b]) => placeOn(top, -0.24 + a, -0.62 + b)))} /></g>
      </g>
      <path d={rule(c, top, -0.1, 0.96, 0.2)} stroke="#0A0D14" strokeWidth={n1(u * 0.045)} />
    </g>
  );
};

const LIST = ["CV", "QUESTIONS", "ROUTE"];
export const Checklist: React.FC<{ c: Camera; s: Spot; t: number; line: number }> = ({ c, s, t, line }) => {
  const u = c.sizeAt([s.x, 0, s.z]);
  return (
    <Sheet c={c} s={s} w={1.75} h={2.2} line={line} tone="#FFF4D6">
      <path d={quad(c, s, -0.32, 0.98, 0.64, 0.24, 0.02)} fill="#8693AE" stroke={INK} strokeWidth={n1(line * 0.9)} />
      {LIST.map((word, i) => {
        const v = 0.52 - i * 0.55;
        const k = soft(t, TICKS[i], TICKS[i] + 24);
        return (
          <g key={word}>
            <path d={quad(c, s, -0.75, v - 0.14, 0.3, 0.3)} fill={blend("#FFFFFF", "#22A05A", k)} stroke={INK} strokeWidth={n1(line * 0.8)} />
            <path d={open(([[-0.68, 0.01], [-0.62, -0.07], [-0.5, 0.1]] as const).map(([a, b]) => c.put(placeOn(s, a, v + b))))} pathLength="1" strokeDasharray="1" strokeDashoffset={(1 - k).toFixed(3)} opacity={k > 0 ? 1 : 0} fill="none" stroke="#FFFFFF" strokeWidth={n1(u * 0.06)} strokeLinecap="round" />
            <text transform={laid(c, s, -0.36, v - 0.1)} fontFamily={FONT.display} fontWeight="700" fontSize="0.3" fill={INK}>{word}</text>
            <path d={rule(c, s, -0.75, v - 0.27, 1.5)} stroke="#E0C98A" strokeWidth={n1(line * 0.5)} />
          </g>
        );
      })}
    </Sheet>
  );
};

/** One page of a CV without any content: a box for a picture, bars. */
export const Page: React.FC<{ c: Camera; s: Spot; line: number; tone: string }> = ({ c, s, line, tone }) => {
  const u = c.sizeAt([s.x, 0, s.z]);
  return (
    <Sheet c={c} s={s} w={2.1} h={2.97} line={line}>
      <path d={quad(c, s, -1.02, 0.75, 2.04, 0.68)} fill={tone} /><path d={quad(c, s, -0.9, 0.84, 0.42, 0.5)} fill="#FFFFFF" stroke={INK} strokeWidth={n1(line * 0.6)} />
      <path d={rule(c, s, -0.32, 1.2, 0.9)} stroke={INK} strokeWidth={n1(u * 0.11)} /><path d={rule(c, s, -0.32, 0.96, 0.6)} stroke={INK} opacity="0.5" strokeWidth={n1(u * 0.05)} />
      <path d={range(9).map((i) => rule(c, s, -0.88, 0.5 - i * 0.22, [1.7, 1.5, 1.62, 0.9][i % 4])).join("")} stroke="#A9B4C8" strokeWidth={n1(u * 0.055)} />
    </Sheet>
  );
};

/** Coffee: saucer, cup, a spoon, rings in the coffee when the light passes, steam that never stops. */
export const Coffee: React.FC<{ c: Camera; x: number; z: number; t: number; line: number; hit: number; ceiling: number }> = ({ c, x, z, t, line, hit, ceiling }) => {
  const u = c.sizeAt([x, 0.5, z]);
  const [R, r, high] = [0.5, 0.3, 0.66];
  const ringOf = (rad: number, y: number, a0: number, a1: number) => range(21).map((i) => { const a = mix(a0, a1, i / 20); return c.put([x + Math.cos(a) * rad, y, z + Math.sin(a) * rad]); });
  const body = poly([...ringOf(R, high, Math.PI, Math.PI * 2), ...ringOf(r, 0.06, Math.PI * 2, Math.PI)]);
  const [sx, sy] = c.put([x, high, z]);
  const wave = nudge(t - hit, 16);
  const tall = Math.max(0, Math.min(u * 1.7, sy - ceiling));
  const handle = c.stroke([[x + 0.42, 0.52, z], [x + 0.78, 0.5, z], [x + 0.8, 0.26, z], [x + 0.36, 0.2, z]]);
  const spoon = c.stroke([[x - 0.1, 0.1, z - 0.6], [x + 0.66, 0.1, z - 0.3]]);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={circle(c, x + 0.12, 0, z - 0.1, 0.84)} fill={SHADE} opacity="0.26" />
      <path d={circle(c, x, 0.02, z, 0.8)} fill="#DDE3EE" stroke={INK} strokeWidth={n1(line * 1.2)} /><path d={circle(c, x, 0.05, z, 0.62)} fill="#FFFFFF" stroke="#B9C4D8" strokeWidth={n1(line * 0.6)} />
      <path d={spoon} stroke={INK} strokeWidth={n1(u * 0.1)} /><path d={spoon} stroke="#C3CDDF" strokeWidth={n1(u * 0.055)} />
      <path d={handle} fill="none" stroke={INK} strokeWidth={n1(u * 0.19)} /><path d={handle} fill="none" stroke="#FFFFFF" strokeWidth={n1(u * 0.1)} />
      <path d={body} fill="#FFFFFF" stroke={INK} strokeWidth={n1(line * 1.2)} /><path d={poly([...ringOf(R * 0.9, high * 0.66, Math.PI * 1.04, Math.PI * 1.96), ...ringOf(R * 0.78, high * 0.42, Math.PI * 1.96, Math.PI * 1.04)])} fill="#1F6FEB" />
      <path d={circle(c, x, high, z, R)} fill="#FFFFFF" stroke={INK} strokeWidth={n1(line * 1.2)} /><path d={circle(c, x, high - 0.03, z, R * 0.86)} fill="#7A4520" stroke={INK} strokeWidth={n1(line * 0.7)} />
      <path d={[0.28, 0.52, 0.74].map((q, i) => circle(c, x, high - 0.03, z, R * 0.86 * hold(q + 0.04 * Math.sin(t / 22 + i), 0.05, 0.94))).join("")} fill="none" stroke="#C08A4E" strokeWidth={n1(u * 0.03)} opacity={(0.3 + 0.7 * wave).toFixed(3)} />
      {range(3).map((i) => {
        const list = range(13).map((j): Dot => { const q = j / 12; return [sx + (i - 1) * u * 0.2 + Math.sin(q * 5.2 - t / 21 + i * 2.1) * u * 0.13 * q, sy - u * 0.04 - q * tall * (0.82 + 0.18 * Math.sin(t / 70 + i * 2))]; });
        return <g key={i} fill="none" stroke="#FFFFFF"><path d={open(list.slice(0, 6))} strokeWidth={n1(u * 0.1)} opacity="0.85" /><path d={open(list.slice(5, 10))} strokeWidth={n1(u * 0.085)} opacity="0.5" /><path d={open(list.slice(9))} strokeWidth={n1(u * 0.06)} opacity="0.22" /></g>;
      })}
    </g>
  );
};

/** 16:9 has room for a computer; its screen shows the call as a wave. */
export const Laptop: React.FC<{ c: Camera; s: Spot; line: number; on: number }> = ({ c, s, line, on }) => {
  const u = c.sizeAt([s.x, 0, s.z]);
  const back = (a: number, b: number): Place => placeOn(s, a, 1.05 + b * 0.75, 0.08 + b * 0.66);
  return (
    <g strokeLinejoin="round">
      <path d={quad(c, { ...s, x: s.x + 0.12, z: s.z - 0.1 }, -1.6, -1.05, 3.2, 2.1)} fill={SHADE} opacity="0.26" />
      <path d={quad(c, s, -1.6, -1.05, 3.2, 2.1)} fill="#8693AE" stroke={INK} strokeWidth={n1(line * 1.8)} /><path d={quad(c, s, -1.6, -1.05, 3.2, 2.1, 0.08)} fill="#D7DEEA" stroke={INK} strokeWidth={n1(line)} />
      <path d={range(4).map((j) => range(11).map((i) => quad(c, s, -1.4 + i * 0.257, 0.55 - j * 0.25, 0.21, 0.2, 0.09)).join("")).join("")} fill="#4A5874" /><path d={quad(c, s, -0.45, -0.92, 0.9, 0.55, 0.09)} fill="#C3CDDF" stroke={INK} strokeWidth={n1(line * 0.6)} />
      <path d={c.face([back(-1.6, 0), back(1.6, 0), back(1.6, 1), back(-1.6, 1)])} fill="#1B2742" stroke={INK} strokeWidth={n1(line * 1.2)} /><path d={c.face([back(-1.48, 0.08), back(1.48, 0.08), back(1.48, 0.92), back(-1.48, 0.92)])} fill={blend("#22304F", "#CFE0FB", on)} />
      <path d={range(9).map((i) => { const m = 0.1 + 0.2 * Math.sin(((i + 1) / 10) * Math.PI); return c.stroke([back(-0.8 + i * 0.2, 0.5 - m), back(-0.8 + i * 0.2, 0.5 + m)]); }).join("")} stroke="#1F6FEB" strokeWidth={n1(u * 0.07)} opacity={on.toFixed(3)} strokeLinecap="round" />
    </g>
  );
};
/** Reading glasses, waiting beside the papers. */
export const Glasses: React.FC<{ c: Camera; s: Spot }> = ({ c, s }) => {
  const u = c.sizeAt([s.x, 0, s.z]);
  const lens = (a: number) => shapeOf(c, { ...s, y: 0.1 }, rounded(0.56, 0.42, 0.18).map(([x, y]): Dot => [x + a, y]));
  return <g fill="none" stroke={INK} strokeWidth={n1(u * 0.055)} strokeLinecap="round" strokeLinejoin="round"><path d={lens(-0.34) + lens(0.34)} fill="#DCEBFF" fillOpacity="0.7" /><path d={c.stroke([placeOn(s, -0.06, 0.04, 0.1), placeOn(s, 0.06, 0.04, 0.1)]) + c.stroke([placeOn(s, -0.62, 0.08, 0.1), placeOn(s, -0.5, 1, 0.1), placeOn(s, -0.2, 1.08, 0.1)]) + c.stroke([placeOn(s, 0.62, 0.08, 0.1), placeOn(s, 0.46, 0.94, 0.1), placeOn(s, 0.12, 1, 0.1)])} /></g>;
};
