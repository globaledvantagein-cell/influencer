import React from "react";
import { range } from "../vfxTools";
import { between01, fine, type Page, poly, type Spot } from "./pack23Stage";
import { soft } from "./softMotion";

/**
 * Light in the air, drawn as thin wedges that lie over each other with one gradient for all of them. It looks like an angular gradient under a
 * stack of masks, but costs a twentieth: it needs no layer of its own. Everything here belongs into an svg in units of the page.
 */
const WIDTHS = [1, 0.72, 0.46, 0.24]; // the wedges of one shaft from wide to narrow: together they are soft at the edge

/** Shafts all round a place, in an ellipse that ends above the words and below the site name. */
export const RayFan: React.FC<{ id: string; at: Spot; reach: Spot; count: number; seed: string; turn: number; k: number; tint?: string; inner?: number }> = ({ id, at, reach, count, seed, turn, k, tint = "#FFCD60", inner = 0.36 }) => {
  if (k <= 0.004) return null;
  const step = 360 / count;
  const fan = (width: number) => range(count).map((i) => {
    const middle = ((i * step + turn) * Math.PI) / 180;
    const half = (step * 0.62 * width * between01(i, seed, 0.45, 1) * Math.PI) / 180;
    return poly([[0, 0], [Math.cos(middle - half) * 100, Math.sin(middle - half) * 100], [Math.cos(middle + half) * 100, Math.sin(middle + half) * 100]]);
  }).join("");
  return (
    <g transform={`translate(${fine(at[0])} ${fine(at[1])}) scale(${(reach[0] / 100).toFixed(4)} ${(reach[1] / 100).toFixed(4)})`}>
      <radialGradient id={`${id}fan`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="98"><stop offset="0" stopColor={tint} /><stop offset={inner} stopColor={tint} /><stop offset="0.68" stopColor={tint} stopOpacity="0.42" /><stop offset="1" stopColor={tint} stopOpacity="0" /></radialGradient>
      {WIDTHS.map((width) => <path key={width} d={fan(width)} fill={`url(#${id}fan)`} fillOpacity={(0.24 * k).toFixed(3)} />)}
    </g>
  );
};
/** How far the shafts may reach from the middle of the object. */
export const reachOf = ({ isShort, object, text }: Page, y: number): Spot => {
  const wide = object.size * 0.98;
  return [wide, Math.min(wide, text.top - y - 10, isShort ? y - 266 : wide)];
};

const GAMMA = 3.6; // half the opening angle of the beam in degrees
/** A search beam from a lens to a place; behind the words it is thinner. */
export const LightBeam: React.FC<{ id: string; from: Spot; to: Spot; page: Page; k: number; t: number; lens: number }> = ({ id, from, to, page, k, t, lens }) => {
  if (k <= 0.004) return null;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const behind = lens / Math.tan((GAMMA * Math.PI) / 180);
  const apex: Spot = [from[0] - (dx / long) * behind, from[1] - (dy / long) * behind];
  const angle = Math.atan2(dy, dx);
  const end = behind + long + 240;
  const strength = (d: number) => {
    const y = from[1] + (dy * (d - behind)) / long;
    const words = soft(y, page.text.top - 90, page.text.top) * (1 - soft(y, page.text.bottom, page.text.bottom + 90));
    return soft(d, behind + lens * 0.3, behind + lens * 1.5) * (1 - 0.5 * soft(d, behind + long - 420, behind + long - 170)) * (1 - soft(d, behind + long - 170, end)) * (1 - 0.36 * words);
  };
  const first = behind / end;
  const wedge = (f: number, i: number) => {
    const middle = angle + (Math.sin(t / 31 + i * 1.7) * 0.22 * (1 - f) * GAMMA * Math.PI) / 180;
    const half = (GAMMA * f * Math.PI) / 180;
    const on = (a: number, d: number): Spot => [apex[0] + Math.cos(a) * d, apex[1] + Math.sin(a) * d];
    return poly([on(middle - half, behind), on(middle - half, end), on(middle + half, end), on(middle + half, behind)]);
  };
  return (
    <g>
      <radialGradient id={`${id}beam`} gradientUnits="userSpaceOnUse" cx={fine(apex[0])} cy={fine(apex[1])} r={fine(end)}>{range(17).map((i) => { const q = first + ((1 - first) * i) / 16; return <stop key={i} offset={q.toFixed(4)} stopColor="#FFDE8C" stopOpacity={strength(q * end).toFixed(3)} />; })}</radialGradient>
      {[1, 0.82, 0.64, 0.46, 0.26].map((f, i) => <path key={f} d={wedge(f, i)} fill={`url(#${id}beam)`} fillOpacity={(0.28 * k).toFixed(3)} />)}
    </g>
  );
};
