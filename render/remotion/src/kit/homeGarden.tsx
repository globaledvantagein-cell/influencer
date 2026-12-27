import type React from "react";
import { Body, Solid, edge, line } from "./homeDrawing";
import { type Spot, type look } from "./homeSpace";
import { INK, PAPER, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";

/** A cut-out piece of meadow with grass and flowers, for all objects that stand outside. */
export const MEADOW = { light: "#8FD67C", middle: "#6CC26A", dark: "#3F9C55", deep: "#2B7A45" };
const EARTH = { middle: "#A06B42", dark: "#7F5233", light: "#BD8857" };
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A number between 0 and 1 that is always the same for the same i. */
export const chance = (i: number) => { const v = sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

type Bounds = { left: number; right: number; back: number; near: number; deep: number };
/** Turf, grass and flowers for one camera; `wind` gives the strength of the wind (-1 .. 1) at a time. */
export const gardenFor = (cam: ReturnType<typeof look>, { left, right, back, near, deep }: Bounds, wind: (t: number) => number) => {
  const slab = cam.box([left, -deep, back], [right, 0, near]);
  const front = cam.sheet([0, 0, near], [1, 0, 0], [0, -1, 0]);
  /** The turf hangs over the earth in uneven tongues. */
  const lip = (isFront: boolean) => {
    const [from, till] = isFront ? [left, right] : [back, near];
    const side = isFront ? front : cam.sheet([left, 0, 0], [0, 0, 1], [0, -1, 0]);
    const n = isFront ? 15 : 3;
    const node = (i: number) => from + ((till - from) * (i + (i > 0 && i < n ? 0.6 * (chance(i + 7) - 0.5) : 0))) / n;
    return side.draw(`M${from} 0 ${range(n).map((i) => { const [a, b, low] = isFront ? [node(i), node(i + 1), 3.2 + 3.4 * chance(i)] : [from + (i * (till - from)) / n, from + ((i + 1) * (till - from)) / n, 5.4]; const step = b - a; return `L${a} 2 C${a + step * 0.15} ${low + 1.6} ${a + step * 0.8} ${low + 1.6} ${b} 2`; }).join(" ")} L${till} 0 Z`);
  };
  const lips = [lip(false), lip(true)];
  const [k, w] = [deep / 14, (right - left) / 152];
  const middle = (left + right) / 2;
  const x = (u: number) => middle + u * w;
  const strata = front.draw(`M${x(-74.6)} ${9.6 * k} C${x(-50)} ${8 * k} ${x(-30)} ${11.4 * k} ${x(-8)} ${9.8 * k} C${x(20)} ${8 * k} ${x(44)} ${11.4 * k} ${x(74.6)} ${9.4 * k} V${13 * k} H${x(-74.6)} Z`);
  const stones: [number, number, number][] = [[-58, 10.2, 2.8], [-31, 10.6, 2.6], [-4, 8.2, 3], [22, 10.4, 3.4], [47, 8, 2.8], [64, 10.8, 2.2]];

  /** The slab of earth; what lies on the grass comes as children. */
  const Turf = ({ children }: { children?: React.ReactNode }) => (
    <>
      <Solid outer={5} inner={1.6} sides={[{ d: slab.left, fill: EARTH.light }, { d: slab.front, fill: EARTH.middle }, { d: slab.top, fill: MEADOW.middle }]} />
      <path d={strata} fill={EARTH.dark} />
      {stones.map(([u, y, r]) => <path key={u} d={front.disc(x(u), y * k, r, r * 0.66, 32)} fill="#C9B9A4" {...edge(1.1)} />)}
      {lips.map((d, i) => <path key={d} d={d} fill={i ? MEADOW.dark : MEADOW.middle} {...edge(1.2)} />)}
      <path d={slab.top} fill={MEADOW.middle} {...edge(1.2)} />
      {children}
    </>
  );
  /** Three blades of grass that bend in the wind; the wave runs over the meadow from left to right. */
  const Tuft = ({ x: u, z, t, size = 1 }: { x: number; z: number; t: number; size?: number }) => {
    const [a, b] = cam.at([u, 0, z]);
    const bend = (1.4 + 1.6 * wind(t - u * 0.16)) * size;
    const d = [[-2.4, 5, -2.2], [0, 7.4, 0.2], [2.4, 5.4, 2.4]].map(([foot, high, out]) => `M${a + (foot - 0.9) * size} ${b} Q${a + (foot + out * 0.3) * size} ${b - high * 0.6 * size} ${a + (foot + out) * size + bend} ${b - high * size} Q${a + (foot + out * 0.3 + 1.2) * size} ${b - high * 0.4 * size} ${a + (foot + 0.9) * size} ${b} Z`).join(" ");
    return <Body d={d} fill={chance(u) > 0.5 ? MEADOW.dark : "#54B062"} w={1.8} />;
  };
  const Flower = ({ x: u, z, t, kind }: { x: number; z: number; t: number; kind: "gentian" | "daisy" }) => {
    const [a, b] = cam.at([u, 0, z]);
    const head: Spot = [a + 1 + 1.3 * wind(t - u * 0.16), b - 6.2];
    return (
      <>
        <path d={`M${a} ${b} Q${a} ${b - 3} ${head[0]} ${head[1]}`} {...line(1.3, MEADOW.deep)} />
        {[2.3, 1.55].map((r, layer) => range(5).map((i) => <circle key={`${r}${i}`} cx={head[0] + cos(rad(i * 72 - 90)) * 1.9} cy={head[1] + sin(rad(i * 72 - 90)) * 1.6} r={r} fill={layer ? (kind === "gentian" ? "#3F63E8" : PAPER) : INK} />))}
        <circle cx={head[0]} cy={head[1]} r="1.1" fill={kind === "gentian" ? "#CFE0FF" : YELLOW} />
      </>
    );
  };
  return { Turf, Tuft, Flower };
};

/** The sun; its rays grow with `size` (0.5 = half hidden, 1 = free). */
export const Sun = ({ place: [x, y], size, t }: { place: Spot; size: number; t: number }) => (
  <>
    {range(10).map((i) => { const a = rad(i * 36 + t * 0.25); const long = 14 + 4.5 * size + (i % 2) * 1.6 * size; return <path key={i} d={`M${x + cos(a) * 14} ${y + sin(a) * 14} L${x + cos(a) * long} ${y + sin(a) * long}`} {...line(2.2 * size, YELLOW_D)} />; })}
    <circle cx={x} cy={y} r="10" fill={YELLOW} {...edge(1.9)} />
    <path d={`M${x - 6} ${y - 2.4} C${x - 5} ${y - 5.4} ${x - 2.6} ${y - 6.8} ${x} ${y - 7}`} {...line(1.6, YELLOW_L)} />
  </>
);
const CLOUD = "M-15 6 C-20 6 -20.4 -1.4 -14.6 -2 C-14.6 -8.4 -6.6 -10.4 -3.6 -6 C0 -12 10 -10 10.2 -3.4 C16 -4.4 19.6 5.6 13 6 Z";
export const Cloud = ({ place: [x, y], size }: { place: Spot; size: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${size})`}>
    <path d={CLOUD} fill={PAPER} {...edge(1.9 / size)} />
    <path d="M-13.6 4.4 C-8 5 6 5 12.6 4.4 C15 3.4 14.6 0 12 -0.8 C11 2 4 2.4 0 1.4 C-5 3 -10 2.6 -13.6 4.4 Z" fill="#CFDCEB" />
    <path d="M-11.6 -3.4 C-11 -5.8 -8.4 -6.8 -6.4 -5.8" {...line(1.1, "#E4ECF5")} />
  </g>
);
