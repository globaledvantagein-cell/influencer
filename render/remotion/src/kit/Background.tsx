import { useKitConfig, useKitFrame } from "./clock";
import { noise2D } from "@remotion/noise";
import React, { useLayoutEffect, useState } from "react";
import { AbsoluteFill, Img, useDelayRender } from "remotion";
import { COLORS } from "./theme";

/**
 * The site's hero background, alive: white base, four soft colour glows that drift slowly
 * (noise-driven, never repeating), and a whisper of film grain so flat colour never looks digital.
 * `accent` (0–3) shifts which glow leads, so each scene gets its own mood while the brand stays the same.
 */
const GLOWS = [
  { color: COLORS.glowPeach, x: 0.78, y: 0.22, r: 0.62 },
  { color: COLORS.glowLavender, x: 0.9, y: 0.78, r: 0.58 },
  { color: COLORS.glowMint, x: 0.08, y: 0.6, r: 0.55 },
  { color: COLORS.glowSky, x: 0.3, y: 0.05, r: 0.45 },
];

export const Background: React.FC<{ accent?: number }> = ({ accent = 0 }) => {
  const frame = useKitFrame();
  const { width, height } = useKitConfig();
  const t = frame / 140;
  const big = Math.max(width, height);
  const layers = GLOWS.map((g, i) => {
    const lead = (i + accent) % GLOWS.length === 0 ? 1.18 : 1;
    const x = (g.x + noise2D(`gx${i}`, t, i) * 0.08) * width;
    const y = (g.y + noise2D(`gy${i}`, t, i + 9) * 0.06) * height;
    const r = g.r * big * lead * (1 + noise2D(`gr${i}`, t * 0.6, 3) * 0.06);
    return `radial-gradient(circle at ${x}px ${y}px, ${g.color} 0px, transparent ${r}px)`;
  });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <AbsoluteFill style={{ backgroundImage: layers.join(","), filter: "saturate(1.05)" }} />
      {/* a soft pool of light behind the content, so cards and text sit on the brightest part of the frame */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 40% at 50% 42%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 100%)" }} />
      <Grain />
    </AbsoluteFill>
  );
};

const noiseOf = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#grain)"/></svg>`)}`;

/** The noise as an ordinary picture, painted once per page. */
const paintNoise = async (width: number, height: number) => {
  const drawn = new Image();
  drawn.src = noiseOf(width, height);
  await drawn.decode();
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [width, height];
  sheet.getContext("2d")?.drawImage(drawn, 0, 0);
  return sheet.toDataURL("image/png");
};

/**
 * Static SVG turbulence; 3.5 % opacity. Static on purpose: moving grain makes the video heavier to encode.
 * As a live filter the browser would work it out again for every frame, a quarter of a plain scene's time. It is an <img> and not
 * a <canvas>, because a canvas is a layer of its own, and blending that one in costs even more than the filter.
 */
const Grain: React.FC = () => {
  const { width, height } = useKitConfig();
  const [src, setSrc] = useState<string | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  useLayoutEffect(() => {
    const handle = delayRender("Painting the grain of the background");
    let isHere = true;
    paintNoise(width, height)
      .then((noise) => { if (isHere) setSrc(noise); })
      .then(() => continueRender(handle), cancelRender);
    return () => { isHere = false; continueRender(handle); };
  }, [width, height, delayRender, continueRender, cancelRender]);
  if (!src) return null;
  return <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.035, mixBlendMode: "multiply" }} />;
};
