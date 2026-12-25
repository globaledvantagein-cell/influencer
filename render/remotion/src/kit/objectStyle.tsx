import React from "react";
import { interpolate } from "remotion";
import { EASE, clamp } from "./motion";
import { COLORS } from "./theme";

/**
 * The shared drawing style of the object library (Objects*.tsx). Every object uses these and nothing else, so
 * the whole library looks like one illustrator made it:
 *  - 200×200 artboard; `o` = 5 px ink outline with round joins, `d` = 3 px detail line, `none` = no stroke
 *  - three tones per surface: the fill, its _D shade (right / underside), its _L highlight (top-left)
 *  - `ease` / `back` turn ticks into 0→1 progress; neither overshoots; `t` = frames since the object appeared
 *  - `iso()` + `Block` draw isometric 3-D boxes
 */
export const INK = COLORS.ink;
export const BLUE = COLORS.blue;
export const BLUE_D = "#1554C0";
export const BLUE_L = "#6FA3F7";
export const YELLOW = COLORS.yellow;
export const YELLOW_D = "#E0A211";
export const YELLOW_L = "#FFE08A";
export const RED = COLORS.flagRed;
export const RED_D = "#A8141A";
export const GREEN = COLORS.green;
export const GREEN_D = "#17804A";
export const PAPER = "#FFFFFF";
export const PAPER_D = "#DDE3EE";
export const SKY = "#CFE0FB";
export const GREY = "#9AA3B2";
export const o = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }; // outline
export const d = { ...o, strokeWidth: 3 }; // detail line
export const none = { stroke: "none" };

export type Draw = React.FC<{ t: number }>; // t = frames since the object appeared
export const ease = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: EASE.out });
export const back = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: EASE.outBack });

/** Moves through a list of poses: at frame `at[i]` the value is `to[i]`, eased between each pair. */
export const pose = (t: number, at: number[], to: number[], easing = EASE.inOut) => interpolate(t, at, to, { ...clamp, easing });
/** The softest way from one rest to another: "minimum jerk" (Flash & Hogan 1985), a bell-shaped speed. */
export const minJerk = (p: number) => p * p * p * (10 - 15 * p + 6 * p * p);
/** `pose` for tools that move on their own (pens, lids, bottles): every move follows the minimum-jerk curve. */
export const reach = (t: number, at: number[], to: number[], easing = minJerk) => interpolate(t, at, to, { ...clamp, easing });
/** A wobble that starts at `from` and dies out over `len` frames (follow-through after a hit). */
export const settle = (t: number, from: number, len: number, amp: number, speed = 0.8) => (t < from ? 0 : Math.sin((t - from) * speed) * amp * Math.max(0, 1 - (t - from) / len) ** 2);
/** 0→1 progress of an idle beat that repeats every `every` frames from `from` on; 0 while it rests. */
export const beat = (t: number, from: number, every: number, len: number) => (t < from ? 0 : Math.min(1, ((t - from) % every) / len) % 1);

/* ------------------------------------------------------------------ isometric helpers */
// A small isometric world: x runs down-right, y runs down-left, z is up. `U` = px per unit.
export const ISO = { cx: 100, cy: 108, u: 14 };
export const iso = (x: number, y: number, z = 0): string => `${(ISO.cx + (x - y) * 0.866 * ISO.u).toFixed(1)} ${(ISO.cy + (x + y) * 0.5 * ISO.u - z * ISO.u).toFixed(1)}`;
/** A box standing on the ground at (x, y), w × dp footprint, h tall: top face + the two visible sides. */
export const Block: React.FC<{ x: number; y: number; w: number; dp: number; h: number; top: string; left: string; right: string; z?: number; sw?: number }> = ({ x, y, w, dp, h, top, left, right, z = 0, sw = 2.2 }) => {
  const e = { stroke: INK, strokeWidth: sw, strokeLinejoin: "round" as const };
  return (
    <>
      <path d={`M${iso(x, y + dp, z)} L${iso(x + w, y + dp, z)} L${iso(x + w, y + dp, z + h)} L${iso(x, y + dp, z + h)} Z`} fill={left} {...e} />
      <path d={`M${iso(x + w, y, z)} L${iso(x + w, y + dp, z)} L${iso(x + w, y + dp, z + h)} L${iso(x + w, y, z + h)} Z`} fill={right} {...e} />
      <path d={`M${iso(x, y, z + h)} L${iso(x + w, y, z + h)} L${iso(x + w, y + dp, z + h)} L${iso(x, y + dp, z + h)} Z`} fill={top} {...e} />
    </>
  );
};

