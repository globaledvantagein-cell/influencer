import type { CSSProperties } from "react";
import type { SceneZone } from "./textZone";

/** What the particle drawings share (VFX.tsx, particleDrawings.tsx). */
export type ParticleScene = { n: number; t: number; u: number; W: number; H: number; pick: (i: number, what: string) => number; x0: number; y0: number };

/** |v| without the corner at 0: what tumbles goes softly through the moment in which it shows only its edge. */
export const softAbs = (v: number, edge = 0.16) => Math.sqrt(v * v + edge * edge) / Math.sqrt(1 + edge * edge);
/** The clock of a slow-motion camera: a thrown thing starts from rest, then runs at `tempo` of its real speed. */
export const slowAge = (age: number, tempo: number, wake = 10) => (age <= 0 ? 0 : tempo * (age < wake ? (age * age) / (2 * wake) : age - wake / 2));

/** Thrown into the air it slows down towards its falling speed: exact for any frame, nothing is simulated step by step. */
export const flight = (age: number, v0x: number, v0y: number, fall: number, slow: number, wind = 0) => {
  const k = slow * (1 - Math.exp(-age / slow));
  return { x: wind * age + (v0x - wind) * k, y: fall * age + (v0y - fall) * k };
};

/** Holds a flying thing inside the picture: near the edge it is slowed down softly, it never crosses it. `half` = half its width. */
export const keepIn = (x: number, half: number, W: number) => {
  const reach = W / 2 - half;
  const v = (x - W / 2) / reach;
  return W / 2 + (reach * v) / (1 + v ** 6) ** (1 / 6);
};

/** How much of its throw a burst may use, so its highest pieces turn round below the site name. `peak` = height of a full throw in px at 1080. */
export const liftOf = ({ y0, u, W, H }: ParticleScene, peak: number) => (W > H ? 1 : Math.min(1, Math.max(0.2, (y0 / u - 300) / peak)));

/** A mask (CSS `maskImage`): what drifts across the site name melts away softly in front of it, so the name stays readable. */
export const clearOfName = (W: number, H: number, scale = 1, extra = 0) => {
  const name = W > H ? { x: W - 310, y: 82 } : { x: W / 2, y: 227 }; // where Brand.tsx puts the watermark; `scale`, `extra`: for a layer of another size
  return `radial-gradient(${330 / scale}px ${92 / scale}px at ${name.x / scale + extra}px ${name.y / scale + extra}px, transparent 58%, #000 100%)`;
};

/** The same for the words of the scene as well: what falls behind them melts away in front of them and comes out below. */
export const clearOfWords = (W: number, H: number, zone?: SceneZone): CSSProperties => {
  if (!zone) return { maskImage: clearOfName(W, H) };
  const { half, top, bottom } = zone.text;
  const soft = Math.min(W, H) * 0.045;
  const outside = (way: string, from: number, to: number) => `linear-gradient(${way}, #000 ${(from - soft).toFixed(1)}px, transparent ${(from + soft * 0.4).toFixed(1)}px, transparent ${(to - soft * 0.4).toFixed(1)}px, #000 ${(to + soft).toFixed(1)}px)`;
  return { maskImage: `${clearOfName(W, H)}, ${outside("90deg", W / 2 - half, W / 2 + half)}, ${outside("180deg", top, bottom)}`, maskComposite: "intersect, add, add" };
};

/**
 * For scenery in 16:9, where the ground lies behind the words: a soft round mist round the words (a hint of the ground stays), and the site name free.
 * What stands above the words stays whole. `scale`, `extra`: for a layer of another size, see `clearOfName`.
 */
export const mistBehindWords = (W: number, H: number, { text }: SceneZone, scale = 1, extra = 0): CSSProperties => {
  const at = (px: number) => (px / scale + extra).toFixed(1);
  const [half, tall] = [text.half / scale, (text.bottom - text.top) / 2 / scale];
  const inner = 0.72; // up to here the mist is full; the corners of the words lie inside
  const mist = `radial-gradient(${((half * 1.14) / inner).toFixed(1)}px ${((tall * 2.1) / inner).toFixed(1)}px at ${at(W / 2)}px ${at((text.top + text.bottom) / 2)}px, rgb(0 0 0 / 0.1) ${inner * 100}%, #000 100%)`;
  const above = `linear-gradient(180deg, #000 ${at(text.top - 14)}px, transparent ${at(text.top + 2)}px)`;
  return { maskImage: `${clearOfName(W, H, scale, extra)}, ${mist}, ${above}`, maskComposite: "intersect, add" };
};
