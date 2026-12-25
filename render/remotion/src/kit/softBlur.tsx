import React from "react";

/**
 * Blur without steps. The browser that renders the videos rounds the width of `filter: blur()` to whole pixels: below 0.8 px
 * there is no blur at all, then it jumps from 0.8 to 1.4, 1.9, 2.4 ... So a focus pull went from soft to sharp in one frame,
 * and the picture seemed to hop at the end of every arrival. Here each strength is a mix of the two nearest whole widths, so
 * the blur really fades to zero. `SoftBlurs` has to stand once in the page (Video.tsx); `softBlur(px)` is the CSS `filter`.
 */
const FINE = 0.05; // px between two strengths, up to `FINE_END`
const FINE_END = 6;
const COARSE = 0.1;
const LARGEST = 30; // px; above it one step more or less cannot be seen
const STRENGTHS = [
  ...Array.from({ length: Math.round(FINE_END / FINE) }, (_, i) => (i + 1) * FINE),
  ...Array.from({ length: Math.round((LARGEST - FINE_END) / COARSE) }, (_, i) => FINE_END + (i + 1) * COARSE),
];
const idOf = (px: number) => `soft-blur-${Math.round(px * 100)}`;

/** The `filter` for a blur of `px`; `undefined` for nothing. */
export const softBlur = (px: number): string | undefined => {
  if (px < FINE / 2) return undefined;
  if (px > LARGEST) return `blur(${px.toFixed(2)}px)`;
  const step = px < FINE_END ? FINE : COARSE;
  return `url(#${idOf(Math.max(FINE, Math.round(px / step) * step))})`;
};

const WIDTH_PER_PX = (3 * Math.sqrt(2 * Math.PI)) / 4; // width of the box in pixels = floor(px * this + 0.5)
/** The two strengths the browser can draw next to `px`, and how much of the upper one is needed. */
export const blurSteps = (px: number): [number, number, number] => {
  const density = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const width = Math.max(0, px) * density * WIDTH_PER_PX;
  const strengthOf = (n: number) => (n <= 1 ? 0 : n / WIDTH_PER_PX / density);
  return width < 2 ? [0, strengthOf(2), width / 2] : [strengthOf(Math.floor(width)), strengthOf(Math.floor(width) + 1), width - Math.floor(width)];
};
/** The filters themselves. They take no room and are drawn only where they are used. */
export const SoftBlurs: React.FC = React.memo(() => {
  const density = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1; // previews are rendered smaller
  const strengthOf = (width: number) => (width <= 1 ? 0 : width / WIDTH_PER_PX / density);
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      {STRENGTHS.map((px) => {
        const width = Math.max(1, px * density * WIDTH_PER_PX);
        // from nothing on: the first width that blurs is two pixels
        const [low, part] = px * density < 2 / WIDTH_PER_PX ? [1, (px * density * WIDTH_PER_PX) / 2] : [Math.floor(width), width - Math.floor(width)];
        return (
          // a wide region, or the soft edge would be cut off; an endless one makes the browser five times slower
          <filter key={px} id={idOf(px)} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
            {low > 1 ? <feGaussianBlur in="SourceGraphic" stdDeviation={strengthOf(low).toFixed(4)} result="low" /> : <feOffset in="SourceGraphic" result="low" />}
            <feGaussianBlur in="SourceGraphic" stdDeviation={strengthOf(low + 1).toFixed(4)} result="high" />
            <feComposite in="low" in2="high" operator="arithmetic" k1="0" k2={(1 - part).toFixed(4)} k3={part.toFixed(4)} k4="0" />
          </filter>
        );
      })}
    </svg>
  );
});
SoftBlurs.displayName = "SoftBlurs";
