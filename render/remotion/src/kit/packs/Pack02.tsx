import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE, swell } from "../motion";
import { grow, soft, stateAt, useSlowFx } from "../slowMotion";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range } from "../vfxTools";
import { LayerFloor } from "./layerTools";
import type { Pack } from "./pack";
import { type Curtain, hemAt, lightAt, rayHeight, stormAt, ZENITH } from "./pack02Aurora";
import { CANOPY, canopyDrop, dentAt, FRAMES as HAIL_FRAMES, GIANT, groundOf, hailOf, type Hit, kickAt, LAWN_HALF, meltedSize, MELTS, openedAt, POT, sunAfterHail } from "./pack02Hail";
import { BOW, bowAt, COLORS_OF_LIGHT, glintsAt, GROUND, onBow, openAt, pondRingsAt, rainAt, roughAt, SECOND, SLANT, splashesAt } from "./pack02Rainbow";
import { discPath, glitterAt, gullAt, HORIZON, SUN, sunAt, type Swell, swellAt } from "./pack02Sunrise";
import { fieldAt, funnelAt, gustAt, type Kind, type Piece, PIECES, piecesAt, powerAt, TILT, tipAt, turnAt } from "./pack02Tornado";

/**
 * The sky. Laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;

/**
 * The page in units of the object's board. A scene centres object and text in a box and scales both to fit, so the edges
 * depend on the text: the longer it is, the smaller the object and the more lines on a Short. `ceiling` lies just under the
 * line at the top of the page, `near` under the headline, `foot` is a height that is always in the picture, `left` and
 * `right` are edges every scene shows. Ground must go on by SPARE to the sides and downwards.
 */
const roomOf = (size: number, W: number, H: number) => {
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const half = W / 2 / unit;
  const letters = 72 - ((size - 360) / 240) * 43.2;
  const tall = Math.min(1060, size * 1.04 + 36 + (letters < 34.5 ? 250 : letters < 52 ? 385 : 515));
  const top = isShort ? 812 - tall / 2 : 195;
  return { isShort, half, left: 100 - half, right: 100 + half, foot: (H - top) / unit - (letters < 34.5 ? 8 : 18), ceiling: isShort ? (262 - top) / unit : -58, near: isShort ? (Math.max(1385, 812 + tall / 2 + 62) - top) / unit : 308 };
};
const SPARE = 190;

type Puff = readonly [x: number, y: number, r: number];
/** Puffs of a cloud on a flat base at y 0: high in the middle, low at both ends. */
const puffsOf = (seed: string, wide: number, tall: number, count: number): Puff[] =>
  range(count).map((i) => {
    const across = (i + 0.5) / count;
    const r = tall * 0.5 * mix(0.42, 1, Math.sin(Math.PI * across) ** 0.8) * mix(0.82, 1.12, pick(i, seed));
    return [(across - 0.5) * (wide - tall * 0.5), -r, r] as const;
  });
/** Puffs of a long, low bank of cloud: they stand as close as their size asks for. */
const bankOf = (seed: string, wide: number, tall: number): Puff[] => {
  const puffs: Puff[] = [];
  let x = -wide / 2;
  while (x < wide / 2) {
    const across = (x + wide / 2) / wide;
    const r = tall * 0.5 * mix(0.5, 1, Math.sin(Math.PI * Math.min(0.98, across + 0.02)) ** 0.6) * mix(0.68, 1.12, pick(puffs.length, seed));
    puffs.push([x, -r, r]);
    x += r * 0.98;
  }
  return puffs;
};
type CloudColors = { light: string; mid: string; dark: string; line?: string };
/** A cloud in three tones: dark flat base, body, and tops lit from (`dx`, `dy`), the way to the light. */
const Cloud: React.FC<{ puffs: Puff[]; x: number; y: number; k?: number; colors: CloudColors; dx?: number; dy?: number; stretch?: number; opacity?: number; line?: number }> = ({ puffs, x, y, k = 1, colors, dx = -0.12, dy = -0.16, stretch = 1, opacity, line = 2.2 }) => {
  const base = Math.min(...puffs.map(([, , r]) => r));
  const [from, to] = [puffs[0][0], puffs[puffs.length - 1][0]];
  const floor = `M${n1(from)} ${n1(-base * 1.4)}V0H${n1(to)}V${n1(-base * 1.4)}Z`; // same way round as the puffs, so that overlaps stay filled
  const all = (grow: number, sx: number, sy: number) => puffs.map(([px, py, r]) => ellipse(px + sx * r, py + sy * r, r * grow)).join("");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(k * stretch).toFixed(3)} ${k.toFixed(3)})`} opacity={opacity}>
      {colors.line && <path d={all(1, 0, 0) + floor} fill={colors.line} stroke={colors.line} strokeWidth={line * 2} />}
      <path d={all(1, 0, 0) + floor} fill={colors.dark} />
      <path d={all(0.86, dx * 0.6, dy * 0.7)} fill={colors.mid} />
      <path d={all(0.62, dx * 2, dy * 2)} fill={colors.light} />
    </g>
  );
};

/* ------------------------------------------------------------------ SunriseGlow */
const DAWN = [0, 0.45, 1];
const SKY = { sun: ["#F0503F", "#FF8B2E", "#FFC933"], core: ["#FF7A52", "#FFAE45", "#FFE07A"], rim: ["#B92D3A", "#D9591B", "#E79A00"], glow: ["#F08AA0", "#FFA36B", "#FFCF6B"], ring: ["#F4A0B4", "#FFB98A", "#FFDF9A"] };
const SEA = [["#F2A7B5", "#F7B08A", "#BFE0F5"], ["#D98AAE", "#EE9A86", "#8FC6EE"], ["#A877B4", "#C887A0", "#62A8E6"], ["#7A62A8", "#9A74A8", "#3E86D8"], ["#544C90", "#6A5CA0", "#2767C2"], ["#383A78", "#46478C", "#1A4DA3"]];
const CLOUDS = [
  { x: -36, y: 100, wide: 96, tall: 21, isFront: false }, { x: 226, y: 70, wide: 104, tall: 24, isFront: false }, { x: 22, y: 137, wide: 116, tall: 15, isFront: true },
  { x: 206, y: 126, wide: 118, tall: 17, isFront: true }, { x: -58, y: 40, wide: 66, tall: 15, isFront: false }, { x: 262, y: 24, wide: 60, tall: 14, isFront: false },
  { x: -190, y: 84, wide: 130, tall: 26, isFront: false }, { x: 385, y: 108, wide: 140, tall: 24, isFront: false }, { x: -270, y: 134, wide: 110, tall: 15, isFront: false }, { x: 470, y: 60, wide: 90, tall: 18, isFront: false },
].map((c, i) => ({ ...c, puffs: bankOf(`sunCloud${i}`, c.wide * 0.88, c.tall) }));
const BLADES = range(26).map((i) => ({ x: (i % 2 ? 1 : -1) * mix(66, 104, pick(i, "sbx")), long: mix(8, 21, pick(i, "sbl")), lean: mix(-7, 7, pick(i, "sbn")) }));

const SailingBoat: React.FC<{ x: number; y: number; k: number; lean: number; t: number; lit: string }> = ({ x, y, k, lean, t, lit }) => {
  const flag = range(5).map((i) => `${n1(-i * 4)} ${n1(-73 + Math.sin(t * 0.2 - i * 0.8) * i * 0.4)}`);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`}>
      <path d={range(7).map((i) => `M${n1(-22 + i * 3.4 + Math.sin(t * 0.16 + i * 1.8) * 4)} ${9 + i * 5.2}h${n1(40 - i * 5)}`).join("")} stroke="#fff" strokeWidth="2.4" opacity="0.4" />
      <g transform={`rotate(${lean.toFixed(2)})`} stroke={INK} strokeWidth="2.6">
        <path d="M2 -4V-74" strokeWidth="3" />
        <path d={`M2 -76L${flag.join("L")}L2 -69Z`} fill="#DD1F26" strokeWidth="1.8" />
        <path d={`M5 -68Q${n1(29 + Math.sin(t * 0.08) * 2)} -34 27 -11Q15 -8 5 -10Z`} fill="#fff" />
        <path d={`M-1 -60Q${n1(-19 + Math.sin(t * 0.08) * 1.4)} -30 -23 -11Q-11 -8 -1 -11Z`} fill={lit} />
        <path d="M8 -52Q18 -45 19 -40M7 -33Q19 -28 23 -24" fill="none" strokeWidth="1.3" opacity="0.45" />
        <path d="M-31 -6H34Q30 9 20 9H-19Q-28 7 -31 -6Z" fill="#E0503A" />
        <path d="M-28 0H31.500" stroke="#fff" strokeWidth="2.4" />
        <path d="M-31 -6H34" />
      </g>
      <path d={`M-34 8Q-24 ${n1(5 + Math.sin(t * 0.2))} -14 9T8 9T30 8T44 9`} fill="none" stroke="#fff" strokeWidth="3" />
    </g>
  );
};

/** The sun rises over the sea behind the object, which stands on a sandbank: green flash, flat red disc, foot on the water, rays, glitter. */
export const SunriseGlow: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, left, right, foot, near, ceiling } = roomOf(size, W, H);
  const { x, y, high, day } = sunAt(t);
  const at = (colors: readonly string[]) => interpolateColors(day, DAWN, colors as string[]);
  const come = grow(t, 0, 39);
  const up = ramp(high, -SUN, 40);
  const page = { x: left - SPARE, width: (half + SPARE) * 2 };
  // rays end below the line at the top of the page
  const rays = range(isLite ? 9 : 18).map((i) => {
    const a = (i / (isLite ? 9 : 18)) * Math.PI * 2 + t * 0.0016;
    const wide = mix(0.035, 0.085, pick(i, "srw")) * (1 + 0.2 * Math.sin(t * 0.05 + i * 2));
    const from = SUN + 13;
    const wish = mix(130, isShort ? 210 : 290, i % 2 ? pick(i, "srl") : 1);
    const reach = Math.max(from, Math.min(wish, Math.sin(a) < -0.05 ? (y - ceiling - 12) / -Math.sin(a) : wish));
    const spot = (r: number, w: number) => `${n1(x + Math.cos(a + w) * r)} ${n1(y + Math.sin(a + w) * r)}`;
    return `M${spot(from, -wide * 0.6)}L${spot(reach, -wide)}L${spot(reach, wide)}L${spot(from, wide * 0.6)}Z`;
  }).join("");
  const layers = SEA.map((colors, i): Swell & { colors: string[]; lit: string } => {
    const k = i / (SEA.length - 1);
    const zone = foot - near;
    return { y: near + zone * (0.05 + 0.86 * k ** 1.35), high: mix(1.3, 5.2, k), long: mix(44, 128, k), colors, lit: mix(0.75, 0.35, k).toFixed(2) };
  });
  const step = isShort ? 6 : 11;
  const waves = layers.map((layer, i) => {
    const crest = range(Math.ceil(page.width / step) + 1).map((q) => { const px = page.x + q * step; return [px, layer.y - swellAt(layer, i, px, t)] as const; });
    const line = crest.map(([px, py]) => `${n1(px)} ${n1(py)}`).join("L");
    const caps = crest.map(([px, py], q) => { const next = crest[q + 1]; return next && py < layer.y - layer.high * 0.62 ? `M${n1(px)} ${n1(py + 1.6)}L${n1(next[0])} ${n1(next[1] + 1.6)}` : ""; }).join("");
    return { ...layer, body: `M${line}L${n1(right + SPARE)} ${n1(foot + SPARE)}L${n1(left - SPARE)} ${n1(foot + SPARE)}Z`, line: `M${line}`, caps };
  });
  const sparks = (from: number, to: number, count: number, seed: number) => range(count).map((q) => {
    const k = (q + 0.5) / count;
    const spark = glitterAt(q + seed, t, k);
    const sy = mix(from, to, k ** 1.25);
    return spark.wide > 1.2 ? `M${n1(x + spark.side - spark.wide / 2)} ${n1(sy)}h${n1(spark.wide)}` : "";
  });
  const glitter = sparks(near + 3, foot - 4, isLite ? 24 : 84, 0);
  const boatLayer = layers[2];
  const boat = isShort ? { x: -34 + t * 0.34, y: boatLayer.y, k: 0.92 } : { x: -250 + t * 0.2, y: 190, k: 0.56 };
  const lift = swellAt(boatLayer, 2, boat.x, t);
  const lean = 3 + (swellAt(boatLayer, 2, boat.x - 12, t) - swellAt(boatLayer, 2, boat.x + 12, t)) * 1.5;
  const lap = Math.sin(t * 0.055) * 3; // the water runs up the sand and back
  const cloudColors: CloudColors = { light: at(["#E58AA4", "#FFC2A0", "#FFFFFF"]), mid: at(["#B871A6", "#F59A93", "#FFF0D8"]), dark: at(["#8E62A2", "#D97F94", "#F6CF9E"]), line: at(["#5F3F7C", "#9A4A6C", "#C98A4E"]) };
  const clouds = (isFront: boolean) => CLOUDS.filter((c) => c.isFront === isFront && Math.abs(c.x - 100) < half + 50).map((c, i) => {
    const px = c.x + (1 - come) * (c.x < 100 ? -46 : 46) + t * 0.05 * (c.isFront ? 1.5 : 1);
    const [sx, sy] = [x - px, y - c.y + 8];
    const far = Math.hypot(sx, sy) || 1;
    return <Cloud key={i} puffs={c.puffs} x={px} y={c.y} colors={cloudColors} dx={(sx / far) * 0.17} dy={(sy / far) * 0.2} line={1.5} opacity={come} />;
  });
  const flash = ramp(high, -SUN, -SUN + 3) * (1 - ramp(high, -SUN + 7, -SUN + 15));
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r="172"><stop offset="0.4" stopColor={at(SKY.glow)} stopOpacity="0.85" /><stop offset="0.62" stopColor={at(SKY.glow)} stopOpacity="0.36" /><stop offset="1" stopColor={at(SKY.glow)} stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={isShort ? 210 : 290}><stop offset="0.4" stopColor={at(SKY.sun)} stopOpacity="0.75" /><stop offset="1" stopColor={at(SKY.sun)} stopOpacity="0.05" /></radialGradient>
          <radialGradient id={`${id}s`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={SUN}><stop offset="0.52" stopColor={at(SKY.core)} /><stop offset="0.53" stopColor={at(SKY.sun)} /></radialGradient>
          <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={HORIZON} y2={foot}>
            <stop offset="0" stopColor={at(SEA[1])} /><stop offset="0.07" stopColor={at(SEA[0])} stopOpacity="0.7" /><stop offset="0.16" stopColor={at(SEA[0])} stopOpacity="0.2" /><stop offset={((near - HORIZON) / (foot - HORIZON) - 0.06).toFixed(3)} stopColor={at(SEA[0])} stopOpacity="0.2" /><stop offset={((near - HORIZON) / (foot - HORIZON) + 0.05).toFixed(3)} stopColor={at(SEA[0])} />
          </linearGradient>
          <clipPath id={`${id}sky`}><rect {...page} y="-140" height={HORIZON + 140} /></clipPath>
          <clipPath id={`${id}foot`}><rect {...page} y={HORIZON - 6} height="6" /></clipPath>
          <clipPath id={`${id}sun`}><path d={discPath(t)} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}sky)`}>
          <circle cx={x} cy={y} r="172" fill={`url(#${id}g)`} opacity={(0.25 + 0.75 * up) * come} />
          <path d={rays} fill={`url(#${id}r)`} opacity={(ramp(high, -30, 45) * Math.min(1, power)).toFixed(3)} />
          {[34, 23, 12].map((wide, i) => <circle key={wide} cx={x} cy={y} r={SUN + wide} fill={at(SKY.ring)} opacity={(up * (0.34 + i * 0.12)).toFixed(3)} />)}
          {high > -SUN && <g>
            <g clipPath={`url(#${id}foot)`}><path d={discPath(t, true)} fill={at(SKY.sun)} stroke={at(SKY.rim)} strokeWidth="2" /></g>
            <path d={discPath(t)} fill={`url(#${id}s)`} stroke={at(SKY.rim)} strokeWidth="2.6" />
            {/* thin bands of haze cross the low sun and get fewer as it climbs */}
            <g clipPath={`url(#${id}sun)`} fill={at(SKY.rim)}>{range(5).map((i) => <rect key={i} x={x - SUN} width={SUN * 2} y={HORIZON - 9 - i * 13} height={(4.6 - i * 0.75) * (1 - ramp(high, 10, 80))} opacity="0.42" />)}</g>
            {flash > 0 && <path d={discPath(t)} fill="#1FBF72" stroke="#0E8F55" strokeWidth="2.4" opacity={flash.toFixed(3)} />}
          </g>}
          {clouds(false)}
          <g fill="none" stroke={INK} strokeWidth="2" opacity={soft(t, 24, 24)}>
            {range(isLite ? 4 : 7).map((i) => { const g = gullAt(i, t); const tip = -7 * g.wing; return <path key={i} d={`M-8 ${n1(tip + 1.5)}Q-4.500 ${n1(tip * 1.1 - 1.5)} 0 0Q4.500 ${n1(tip * 1.1 - 1.5)} 8 ${n1(tip + 1.5)}`} transform={`translate(${n1(g.x)} ${n1(g.y)}) scale(${g.k.toFixed(2)})`} />; })}
          </g>
          {clouds(true)}
        </g>
        <g opacity={come}>
          <rect {...page} y={HORIZON} height={foot - HORIZON} fill={`url(#${id}w)`} />
          <path d={`M${n1(left - SPARE)} ${HORIZON}H${n1(right + SPARE)}`} stroke={at(["#7A4A8C", "#B0567A", "#2F7CC9"])} strokeWidth="2.4" />
          <path d={range(26).map((i) => { const k = pick(i, "shy"); const px = mix(left, right, pick(i, "shx")) + Math.sin(t * 0.05 + i) * 4; return `M${n1(px)} ${n1(HORIZON + 4 + k * 20)}h${n1(mix(5, 24, k))}`; }).join("")} fill="none" stroke="#fff" strokeWidth="1.7" opacity="0.55" />
          <path d={sparks(HORIZON + 3, HORIZON + 26, 13, 60).join("")} fill="none" stroke={at(["#F0503F", "#FF8B2E", "#FFB400"])} strokeWidth="2.6" opacity={up.toFixed(3)} />
        </g>
        {/* morning mist lies on the water until the sun has warmed it */}
        {range(4).map((i) => <ellipse key={i} cx={[-20, 214, 90, 330][i] + t * 0.12 * (i % 2 ? -1 : 1)} cy={HORIZON - 2 + (i % 3) * 4} rx={(72 + i * 9) * (1 - 0.4 * day)} ry={6 - i * 0.7} fill="#fff" opacity={(0.8 * come * (1 - ramp(day, 0.35, 0.95))).toFixed(3)} />)}
        <g opacity={come}>
          {waves.map((wave, i) => (
            <g key={i}>
              <path d={wave.body} fill={at(wave.colors)} />
              <path d={wave.line} fill="none" stroke={at(SEA[Math.min(5, i + 1)])} strokeWidth={1.2 + i * 0.28} />
              <path d={wave.caps} fill="none" stroke="#fff" strokeWidth={1.3 + i * 0.35} opacity={wave.lit} />
            </g>
          ))}
          <path d={glitter.filter((_, i) => i % 3 !== 0).join("")} fill="none" stroke={at(["#FF7A52", "#FFA24A", "#FFD34D"])} strokeWidth="3.6" opacity={up.toFixed(3)} />
          <path d={glitter.filter((_, i) => i % 3 === 0).join("")} fill="none" stroke="#FFF6DC" strokeWidth="2.6" opacity={up.toFixed(3)} />
          <SailingBoat {...boat} y={boat.y - lift * (isShort ? 1 : 0.5) + 2} lean={lean} t={t} lit={at(["#F2A7B5", "#FFB98A", "#FFE9B8"])} />
        </g>
        <g opacity={soft(t, 0, 16)} transform={`translate(0 ${n1((1 - come) * 14)})`}>
          <path d={ellipse(100, 189, 128 + lap, 12 + lap * 0.3)} fill="#fff" opacity="0.85" />
          <path d={ellipse(100, 188.500, 121, 10.500)} fill="#C98F4E" stroke={INK} strokeWidth="2.4" />
          <path d={ellipse(100, 186, 119, 9)} fill={at(["#E3A98C", "#F2C08C", "#F8DC9E"])} />
          <path d={ellipse(100 + (100 - x) * 0.16, 187.500, 74 - day * 8, 5.500)} fill="#9A6234" opacity="0.5" />
          <path d={range(17).map((i) => `M${n1(100 + (i % 2 ? 1 : -1) * mix(30, 112, pick(i, "spx")))} ${n1(mix(183, 191, pick(i, "spy")))}h.01`).join("")} stroke="#A86F3A" strokeWidth="2" fill="none" />
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {/* beach grass, bending in the morning breeze */}
        <g opacity={soft(t, 6, 16)}>
          {[0, 1].map((tone) => <path key={tone} d={BLADES.filter((_, i) => (i >> 1) % 2 === tone).map(({ x: bx, long, lean: bend }, i) => { const sway = bend + Math.sin(t * 0.07 + bx * 0.05) * 2.4; const grown = long * grow(t, 6 + i, 27); return `M${n1(100 + bx - 2.4)} 188Q${n1(100 + bx + sway * 0.2)} ${n1(188 - grown * 0.6)} ${n1(100 + bx + sway)} ${n1(188 - grown)}Q${n1(100 + bx + 2.6 + sway * 0.3)} ${n1(188 - grown * 0.5)} ${n1(100 + bx + 2.6)} 188Z`; }).join("")} fill={tone ? "#4C9A56" : "#7DBB5A"} stroke={INK} strokeWidth="1" />)}
          <path d="M170 190l2.200 -4.600 2.200 4.600 5 .3 -3.900 3 1.500 4.700 -4.800 -2.700 -4.800 2.700 1.500 -4.700 -3.900 -3z" fill="#F0664E" stroke={INK} strokeWidth="1.500" transform="translate(0 -3)" />
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ RainbowArc */
const arcPath = (r: number, from: number, to: number) => {
  const [a, b] = [onBow(Math.abs(from), Math.sign(from) || 1, r), onBow(Math.abs(to), Math.sign(to) || 1, r)];
  return `M${n1(a.x)} ${n1(a.y)}A${n1(r)} ${n1(r)} 0 ${to - from > Math.PI ? 1 : 0} 1 ${n1(b.x)} ${n1(b.y)}`;
};
const BAND = BOW.wide / COLORS_OF_LIGHT.length;
const RAIN_CLOUD = puffsOf("bowCloudA", 152, 47, 8);
const FOOT_COLORS = { rain: { light: "#8794B4", mid: "#66759B", dark: "#4B5980" }, sun: { light: "#FFFFFF", mid: "#E3ECFA", dark: "#B4C6E4" } };
const POND_SHAPE = range(56).map((i) => { const a = (i / 56) * Math.PI * 2; const r = 0.95 + 0.035 * Math.sin(3 * a + 0.7) + 0.02 * Math.sin(5 * a + 2); return [Math.cos(a) * r, Math.sin(a) * r] as const; });
const PETALS = ["#FFFFFF", "#FFD23F", "#F58FB4", "#FFFFFF", "#C79BEA"];
/** A bunch of grass blades as one path; `lean` bends them all. */
const bladesPath = (x: number, y: number, count: number, wide: number, tall: number, seed: number, lean: (x: number) => number) =>
  range(count).map((i) => {
    const px = x + (count === 1 ? 0 : (i / (count - 1) - 0.5) * wide) + mix(-1.5, 1.5, pick(seed + i, "blx"));
    const h = tall * mix(0.55, 1.1, pick(seed + i, "blh"));
    const bend = lean(px) + mix(-4, 4, pick(seed + i, "bln"));
    return `M${n1(px - 2.5)} ${n1(y)}Q${n1(px - 1.6 + bend * 0.25)} ${n1(y - h * 0.6)} ${n1(px + bend)} ${n1(y - h)}Q${n1(px + 2.4 + bend * 0.35)} ${n1(y - h * 0.5)} ${n1(px + 2.7)} ${n1(y)}Z`;
  }).join("");
const Duck: React.FC<{ x: number; y: number; k: number; t: number; isChick?: boolean }> = ({ x, y, k, t, isChick }) => {
  const nod = Math.sin(t * (isChick ? 0.24 : 0.17)) * (isChick ? 1.5 : 1);
  const [body, wing, head] = isChick ? ["#FFD94A", "#F2B31F", "#FFD94A"] : ["#C9A27C", "#9A6B45", "#A67850"];
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth={isChick ? 2.6 : 2.1}>
      {/* the wake opens at 19.5 degrees to each side, whatever the speed */}
      <path d={`M-14 1L52 ${n1(1 + 66 * 0.12)}M-14 2L44 ${n1(2 + 58 * 0.3)}M2 5q10 2 20 1`} fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.75" />
      <path d="M-15 0Q-17 -9 -8 -9Q6 -12 14 -8L21 -13Q22 -3 15 0Z" fill={body} />
      <path d="M-6 -6Q5 -11 13 -6Q8 -1 -1 -2Q-5 -3 -6 -6Z" fill={wing} strokeWidth="1.6" />
      <g transform={`translate(${n1(-nod)} ${n1(Math.abs(nod) * 0.4)})`}>
        <path d="M-8 -7Q-9 -14 -13 -14L-12 -20Q-6 -24 -2 -18Q0 -13 -2 -7Z" fill={head} stroke="none" /><path d="M-9 -8Q-10 -13 -13 -14Q-15 -22 -8 -23Q-1 -22 -2 -15Q-3 -11 0 -8.500" fill={head} />
        <path d="M-13.500 -18.500L-21 -16Q-20 -13.500 -13 -14.500Z" fill="#F28A24" strokeWidth="1.6" />
        <circle cx="-9" cy="-18.500" r="1.500" fill={INK} stroke="none" />
      </g>
    </g>
  );
};
const Reeds: React.FC<{ x: number; y: number; t: number; k: number }> = ({ x, y, t, k }) => {
  const sway = (px: number) => Math.sin(t * 0.05 + px * 0.06) * 3.4;
  return (
    <g stroke={INK} strokeWidth="1.8">
      {[-13, -2, 9, 19].map((dx, i) => { const h = (52 + ((i * 17) % 23)) * k; const lean = sway(x + dx) + dx * 0.16; return <g key={dx}><path d={`M${n1(x + dx)} ${n1(y)}Q${n1(x + dx)} ${n1(y - h * 0.5)} ${n1(x + dx + lean)} ${n1(y - h)}`} fill="none" stroke="#3E7F45" strokeWidth="2.6" /><path d={`M${n1(x + dx + lean)} ${n1(y - h - 5)}v-6`} strokeWidth="1.6" /><rect x={n1(x + dx + lean - 3)} y={n1(y - h - 6)} width="6" height={n1(17 * k)} rx="3" fill="#8A5530" transform={`rotate(${n1(lean)} ${n1(x + dx + lean)} ${n1(y - h)})`} /></g>; })}
      <path d={bladesPath(x + 2, y + 2, 13, 50, 46 * k, 700, sway)} fill="#5DAE58" strokeWidth="1.1" />
      <path d={bladesPath(x + 4, y + 3, 9, 54, 28 * k, 760, sway)} fill="#86C85F" strokeWidth="1.1" />
    </g>
  );
};
/** A shower falls on the object, its cloud opens in two, and each half draws one side of the rainbow while it slides down to the foot of it. */
export const RainbowArc: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.8);
  if (!isOn) return null;
  const { isShort, half, left, right, foot, near, ceiling } = roomOf(size, W, H);
  const open = openAt(t);
  const bow = bowAt(t);
  const sun = EASE.inOut(ramp(t, 52, 100));
  const share = Math.min(1, power) * (isLite ? 0.5 : 1);
  const blow = (px: number) => Math.sin(t * 0.06 + px * 0.05) * 2.2 - 4 * soft(t, 10, 16) * (1 - soft(t, 60, 30));
  // the clouds: they drift in, rain, and slide down the bow
  const clouds = [-1, 1].map((side) => {
    const spot = onBow(open, side);
    const come = grow(t, 0, 30);
    const down = ramp(open, 0.4, 1.65);
    const heavy = 1 + 0.02 * Math.sin(t * 0.09 + side);
    return { side, x: spot.x + side * (1 - come) * (half + 40), y: Math.max(ceiling + 54, spot.y + mix(17, 24, down)), k: mix(1, 0.86, down) * heavy };
  });
  const tone = (key: "light" | "mid" | "dark") => interpolateColors(sun, [0, 1], [FOOT_COLORS.rain[key], FOOT_COLORS.sun[key]]);
  const cloudColors: CloudColors = { light: tone("light"), mid: tone("mid"), dark: tone("dark"), line: INK };
  const rain = [30, 30, 26].map((count, layer) => rainAt(t, layer, Math.round(count * share), -22, 246).map(({ x, y, long }) => `M${n1(x)} ${n1(Math.min(GROUND, y))}L${n1(x - long * SLANT)} ${n1(y - long)}`).join(""));
  const splash = splashesAt(t, -20, 220);
  const drops = glintsAt(t, Math.round(26 * share), half, ceiling + 10);
  // the pond in the empty part under the words, and the bow standing on its head in it
  const zone = foot - near;
  const pond = isShort ? { x: 100, y: near + zone * 0.46, rx: half * 0.94, ry: zone * 0.37 } : { x: 100, y: near + zone * 0.5, rx: half * 0.86, ry: zone * 0.36 };
  const shore = (grow: number, dy = 0) => `M${POND_SHAPE.map(([a, b]) => `${n1(pond.x + a * pond.rx * grow)} ${n1(pond.y + dy + b * pond.ry * grow)}`).join("L")}Z`;
  const rough = roughAt(t);
  const mirrorY = pond.y + pond.ry * 0.74 - BOW.outer;
  const mirrored = COLORS_OF_LIGHT.map((_, i) => {
    const r = BOW.outer - BAND * (i + 0.5);
    const reach = Math.min(bow, 1.25);
    return `M${range(47).map((q) => { const a = ((q - 23) / 23) * reach; const y = mirrorY + Math.cos(a) * r; return `${n1(BOW.x + Math.sin(a) * r + Math.sin(y * 0.62 - t * 0.21) * rough)} ${n1(y + Math.sin(a * 21 + t * 0.17) * rough * 0.5)}`; }).join("L")}`;
  });
  const rings = pondRingsAt(t, isLite ? 14 : 34).filter(({ r, across, deep }) => Math.hypot(across, deep) + r / pond.rx < 0.97);
  const wet = ramp(t, 24, 70);
  const wideRow = half * 2 + (isShort ? 10 : SPARE * 1.6);
  const flowers = range(isShort ? 9 : 15).map((i) => { const count = isShort ? 9 : 15; return { i, x: mix(left + 12, right - 60, i / (count - 1)), h: mix(15, 30, pick(i, "rfh")), open: grow(t, 84 + i * 4, 36) }; });
  const ducks = [0, 1, 2, 3].map((i) => ({ i, x: (isShort ? 247 : 432) - Math.max(0, t - 66 - i * 25) * (isShort ? 0.78 : 1.25), y: pond.y + pond.ry * (i ? 0.2 : 0.12) + (i % 2) * 5 }));
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          {[...COLORS_OF_LIGHT].reverse().map((c, i) => <linearGradient key={c} id={`${id}t${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={ceiling + 6} y2={ceiling + 106}><stop offset="0" stopColor={c} stopOpacity="0" /><stop offset="0.5" stopColor={c} stopOpacity="0.34" /><stop offset="1" stopColor={c} stopOpacity="0.4" /></linearGradient>)}
          <linearGradient id={`${id}a`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={ceiling + 6} y2={ceiling + 96}><stop offset="0" stopColor="#5B6E9C" stopOpacity="0" /><stop offset="1" stopColor="#5B6E9C" stopOpacity="0.14" /></linearGradient>
          <radialGradient id={`${id}i`} gradientUnits="userSpaceOnUse" cx={BOW.x} cy={BOW.y} r={BOW.outer - BOW.wide}><stop offset="0.45" stopColor="#FFF3C4" stopOpacity="0" /><stop offset="1" stopColor="#FFF0B8" stopOpacity="0.95" /></radialGradient>
          <linearGradient id={`${id}w`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={interpolateColors(sun, [0, 1], ["#8FA3C9", "#BFE0FB"])} /><stop offset="1" stopColor={interpolateColors(sun, [0, 1], ["#5F7BB4", "#5BA6EE"])} /></linearGradient>
          <clipPath id={`${id}p`}><path d={shore(1, 2)} /></clipPath>
        </defs>
        {bow > 0 && <g fill="none" strokeLinecap="butt">
          <path d={`${arcPath(BOW.outer - BOW.wide, -bow, bow)}Z`} fill={`url(#${id}i)`} opacity={sun} />
          <path d={arcPath((BOW.outer + SECOND.from) / 2, -bow, bow)} stroke={`url(#${id}a)`} strokeWidth={SECOND.from - BOW.outer} opacity={sun} />
          <g opacity={ramp(t, 96, 126)}>{COLORS_OF_LIGHT.map((c, i) => <path key={c} d={arcPath(mix(SECOND.from, SECOND.to, (i + 0.5) / 7), -bow, bow)} stroke={`url(#${id}t${i})`} strokeWidth={(SECOND.to - SECOND.from) / 7 + 0.2} />).reverse()}</g>
          <path d={arcPath(BOW.outer - BOW.wide / 2, -bow, bow)} stroke={INK} strokeWidth={BOW.wide + 4.6} />
          {COLORS_OF_LIGHT.map((c, i) => <path key={c} d={arcPath(BOW.outer - BAND * (i + 0.5), -bow, bow)} stroke={c} strokeWidth={BAND + 0.3} />)}
          <path d={arcPath(BOW.outer - 1.6, -bow, bow)} stroke="#fff" strokeWidth="1.3" opacity="0.55" />
          <path d={arcPath(BOW.outer - BOW.wide + 1.2, -bow, bow)} stroke={INK} strokeWidth="2.4" opacity="0.2" />
          {/* very even drops add fine extra bows inside the violet one */}
          {["#C9A0E8", "#9ADDB0", "#F0A8CC"].map((c, i) => <path key={c} d={arcPath(BOW.outer - BOW.wide - 5.6 - i * 4.4, -bow, bow)} stroke={c} strokeWidth={2.6 - i * 0.6} opacity={(soft(t, 104, 39) * (0.9 - i * 0.2)).toFixed(3)} />)}
        </g>}
        <path d={rain[0]} stroke="#A9BEE2" strokeWidth="1.5" /><path d={rain[1]} stroke="#6F97DC" strokeWidth="2" />
        {clouds.map(({ side, x, y, k }) => <Cloud key={side} puffs={RAIN_CLOUD} x={x} y={y} k={k * (isShort ? 1 : 1.05)} stretch={-side * mix(1, 0.86, ramp(open, 0.4, 1.6))} colors={cloudColors} dx={-side * -0.1} dy={-0.17} line={2.3} />)}
        {/* the last drops of the shower take on the colour that their place in the bow sends to the eye */}
        {range(8).map((slot) => { const mine = drops.filter(({ band }) => band === slot - 1); return mine.length ? <g key={slot}><path d={mine.map(({ x, y, r, seen: s }) => `M${n1(x)} ${n1(y - r * 2.1 * s)}Q${n1(x + r * 1.05 * s)} ${n1(y - r * 0.4)} ${n1(x + r * s)} ${n1(y + r * 0.2)}A${n1(r * s)} ${n1(r * s)} 0 0 1 ${n1(x - r * s)} ${n1(y + r * 0.2)}Q${n1(x - r * 1.05 * s)} ${n1(y - r * 0.4)} ${n1(x)} ${n1(y - r * 2.1 * s)}Z`).join("")} fill={slot ? COLORS_OF_LIGHT[slot - 1] : "#BFDCFB"} stroke={slot ? "#fff" : INK} strokeWidth={slot ? 1.7 : 1.3} /></g> : null; })}
        <path d={drops.filter(({ r }) => r > 2.8).map(({ x, y, r, seen: s }) => ellipse(x - r * 0.35, y, r * 0.24 * s, r * 0.36 * s)).join("")} fill="#fff" />
        {/* wet grass under the object, a puddle that grows while it rains */}
        <g opacity={soft(t, 0, 16)}>
          <path d={bladesPath(100, 186, 34, 206, 15, 300, blow)} fill="#4E9E50" stroke={INK} strokeWidth="1.1" />
          <path d={ellipse(100, 189, 116, 10.500)} fill="#4B9A4D" stroke={INK} strokeWidth="2.4" />
          <path d={ellipse(100, 186.800, 114, 8.600)} fill="#83C65E" />
          <path d={ellipse(100, 188, 24 + 66 * wet, 1.500 + 5 * wet)} fill={interpolateColors(sun, [0, 1], ["#7E97C6", "#8CC6F7"])} stroke={INK} strokeWidth="1.8" />
          {sun > 0.5 && <path d={`M${n1(28)} 188.500q30 3.400 72 3.400t72 -3.400`} fill="none" stroke="#fff" strokeWidth="1.5" opacity={sun} />}
          <ellipse cx="100" cy="186" rx="66" ry="4" fill={INK} opacity="0.22" />
        </g>
        {/* meadow and pond in the lower page */}
        <g transform={`translate(0 ${n1((1 - grow(t, 2, 36)) * (zone + 20))})`}>
          <path d={`M${n1(left - SPARE)} ${n1(near + 14)}Q${n1(left + half * 0.5)} ${n1(near - 1)} 100 ${n1(near + 4)}T${n1(right + SPARE)} ${n1(near + 12)}V${n1(foot + SPARE)}H${n1(left - SPARE)}Z`} fill="#8FCF68" stroke={INK} strokeWidth="2.6" />
          <path d={range(isShort ? 22 : 40).map((i) => { const gx = mix(left, right, pick(i, "rmx")); const gy = near + 20 + pick(i, "rmy") * (zone - 20); return `M${n1(gx - 4)} ${n1(gy - 5)}l3 5l1.500 -8l1.500 8l3 -5`; }).join("")} fill="none" stroke="#4E9E50" strokeWidth="1.8" />
          <path d={shore(1.045, 0)} fill="#6B4A2E" stroke={INK} strokeWidth="2.6" />
          <path d={shore(1, 2)} fill={`url(#${id}w)`} />
          <g clipPath={`url(#${id}p)`}>
            {[-1, 1].map((side) => <path key={side} d={range(6).map((i) => ellipse(BOW.x + side * (Math.sin(Math.min(open, 1.3)) * BOW.outer * 0.95 - i * 9 + 22) + Math.sin(i * 2 + t * 0.2) * rough, pond.y - pond.ry * 0.72 + i * 4.2, 34 - i * 5, 3)).join("")} fill={cloudColors.light as string} opacity="0.75" />)}
            {bow > 0.4 && <g fill="none" opacity={(0.92 * ramp(bow, 0.4, 0.8)).toFixed(3)}>{mirrored.map((d, i) => <path key={i} d={d} stroke={COLORS_OF_LIGHT[i]} strokeWidth={BAND + 0.4} />)}</g>}
            <path d={range(isShort ? 16 : 30).map((i) => { const k = pick(i, "rwy"); return `M${n1(pond.x + (pick(i, "rwx") * 2 - 1) * pond.rx * 0.85 + Math.sin(t * 0.05 + i) * 5)} ${n1(pond.y + (k * 2 - 1) * pond.ry * 0.85)}h${n1(mix(6, 24, k))}`; }).join("")} fill="none" stroke="#fff" strokeWidth="1.8" opacity="0.6" />
            {[0, 1, 2].map((q) => <path key={q} d={rings.filter(({ seen: s }) => Math.min(2, Math.floor(s * 3)) === q).map(({ across, deep, r }) => ellipse(pond.x + across * pond.rx, pond.y + deep * pond.ry, r, r * 0.42) + (r > 8 ? ellipse(pond.x + across * pond.rx, pond.y + deep * pond.ry, r * 0.55, r * 0.23) : "")).join("")} fill="none" stroke="#fff" strokeWidth={1 + q * 0.6} opacity={0.3 + q * 0.3} />)}
            <path d={rings.filter(({ r }) => r < 6).map(({ across, deep, r }) => { const [px, py] = [pond.x + across * pond.rx, pond.y + deep * pond.ry]; const h = Math.sin(((r - 1.5) / 4.5) * Math.PI) * 9; return `M${n1(px - 1.6)} ${n1(py)}Q${n1(px)} ${n1(py - h)} ${n1(px)} ${n1(py - h)}Q${n1(px)} ${n1(py - h)} ${n1(px + 1.6)} ${n1(py)}Z`; }).join("")} fill="#EAF4FF" stroke={INK} strokeWidth="1.1" />
            <path d={shore(1, 2)} fill="none" stroke="#2F6BC0" strokeWidth="7" opacity="0.35" />
          </g>
          <path d={shore(1, 2)} fill="none" stroke={INK} strokeWidth="1.8" />
          <g clipPath={`url(#${id}p)`}>{ducks.map(({ i, x, y }) => <Duck key={i} x={x} y={y + Math.sin(t * 0.1 + i) * 0.8} k={i ? 0.62 : 1.18} t={t + i * 9} isChick={i > 0} />)}</g>
          <Reeds x={isShort ? 250 : 440} y={pond.y + pond.ry * 0.62} t={t} k={isShort ? 1.12 : 0.8} />
          <path d={bladesPath(100, foot + 6, isShort ? 34 : 100, wideRow, 24, 900, blow)} fill="#4E9E50" stroke={INK} strokeWidth="1.5" />
          {/* flowers hang their heads in the rain and open when the sun is out */}
          {flowers.map(({ i, x, h, open: wide }) => {
            const lean = mix(9, 0, wide) + blow(x) * 0.7;
            const [hx, hy] = [x + lean, foot + 4 - h + mix(5, 0, wide)];
            const color = PETALS[i % PETALS.length];
            return (
              <g key={i} stroke={INK} strokeWidth="1.5">
                <path d={`M${n1(x)} ${n1(foot + 8)}Q${n1(x)} ${n1(hy + 4)} ${n1(hx)} ${n1(hy)}`} fill="none" stroke="#2F7A3C" strokeWidth="2.8" />
                <g transform={`translate(${n1(hx)} ${n1(hy)}) rotate(${n1((1 - wide) * 80 + lean * 2)}) scale(${n1(1.25 - pick(i, "rfk") * 0.3)})`}>
                  {wide > 0.12
                    ? <><path d={range(8).map((p) => { const a = (p / 8) * Math.PI * 2; const r = mix(2.4, 6.4, wide); return ellipse(Math.cos(a) * r, Math.sin(a) * r * mix(0.5, 1, wide), 3.2); }).join("")} fill={color} strokeWidth={mix(0.7, 1.5, wide)} /><circle r={mix(2, 3.6, wide)} fill={i % 5 === 1 ? "#A0622D" : "#FFB81F"} /></>
                    : <><path d="M0 -9Q-5.500 -3 -3.500 3H3.500Q5.500 -3 0 -9Z" fill={color} /><path d="M-4 0Q0 -4 4 0Q4 6 0 6Q-4 6 -4 0Z" fill="#58AC55" /></>}
                </g>
              </g>
            );
          })}
          <path d={bladesPath(100, foot + 9, isShort ? 40 : 120, wideRow, 14, 1200, blow)} fill="#7CC25A" stroke={INK} strokeWidth="1.4" />
          {!isShort && [40, 84].map((below, row) => <g key={below} stroke={INK} strokeWidth="1.3"><path d={bladesPath(100, foot + below, 90, wideRow, 20 + row * 8, 1500 + row * 300, blow)} fill={row ? "#4E9E50" : "#6DB957"} /><path d={range(13).map((i) => { const x = mix(left - 90, right + 90, (i + pick(i + row * 20, "rlx")) / 13); const y = foot + below - 16 - row * 6 - pick(i + row * 20, "rly") * 9; return range(6).map((p) => ellipse(x + Math.cos(p * 1.047) * 4.2 * sun, y + Math.sin(p * 1.047) * 4.2 * sun, 1 + 1.8 * sun)).join(""); }).join("")} fill={row ? "#FFD23F" : "#fff"} strokeWidth="1.1" /></g>)}
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <path d={rain[2]} stroke="#3F78D6" strokeWidth="2.4" opacity="0.85" />
        <path d={splash.map(({ x, y, age, k }) => ellipse(x, y, (1.5 + age * 0.9) * k, (0.6 + age * 0.3) * k)).join("")} fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.9" />
        <path d={splash.map(({ x, y, age, k }) => [-1.25, -0.5, 0.45, 1.2].map((v, i) => ellipse(x + v * age * k, y - ((1.75 + (i % 2) * 0.35) * age - 0.155 * age * age) * k, 1.35 * k)).join("")).join("")} fill="#9CC6FA" stroke={INK} strokeWidth="0.9" />
        <path d={bladesPath(-2, 192, 9, 26, 15, 420, blow) + bladesPath(203, 192, 9, 26, 17, 440, blow)} fill="#6DB957" stroke={INK} strokeWidth="1.4" opacity={soft(t, 0, 16)} />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Hailstorm */
const ICE = { body: "#EAF3FE", core: "#FFFFFF", shade: "#9DBCE6", deep: "#6F97CF" };
const HAIL_CLOUD = puffsOf("hailCloud", 172, 66, 8);
const RIBS = [180, 141, 104, 64, 32, 0].map((deg) => { const a = (deg * Math.PI) / 180; return { across: Math.cos(a), front: Math.sin(a) }; });
const PANELS = ["#1F6FEB", "#FFFFFF", "#1F6FEB", "#FFFFFF", "#1F6FEB"];
const TULIPS = [["#E8343B", -13, 41, -0.14], ["#FFCB1F", 1, 52, 0.02], ["#E8343B", 13, 38, 0.17], ["#F07BA8", -5, 33, -0.05], ["#F07BA8", 7, 30, 0.1]] as const;

/** The umbrella: cloth between ribs of a fixed length, so the rim sinks as it folds. Every hit dents the cloth. */
const Umbrella: React.FC<{ t: number; hits: Hit[]; id: string; top: number }> = ({ t, hits, id, top }) => {
  const open = openedAt(t);
  const { down, lean } = kickAt(hits, t);
  const half = CANOPY.half * open;
  const sag = CANOPY.sag + Math.max(0, 1 - open) * 78;
  const rise = (1 - grow(t, 0, 24)) * 84; // from behind the object, never over the words
  const foot = n1(178 - rise); // the shaft pushes up out of the stand
  const spot = (across: number, front: number, s: number): readonly [number, number] => {
    const x = across * half * s;
    return [x, top + sag * canopyDrop(s) + front * 9 * s ** 2 + dentAt(hits, CANOPY.x + x, t) * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08))];
  };
  const xy = ([x, y]: readonly [number, number]) => `${n1(x)} ${n1(y)}`;
  const seams = RIBS.map(({ across, front }) => range(13).map((i) => spot(across, front, i / 12)));
  const rim = seams.map((seam) => seam[12]);
  const scallop = (i: number, isBack = false) => { const [a, b] = [rim[i], rim[i + 1]]; return `Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 - (isBack ? 9 : 8.5) * Math.min(1, open))} ${xy(b)}`; };
  const crown = `M${[...seams[0]].reverse().map(xy).join("L")}L${seams[5].map(xy).join("L")}`;
  const front = `M${xy(rim[0])}${range(5).map((i) => scallop(i)).join("")}`;
  return (
    <g transform={`translate(100 ${n1(rise + down)}) rotate(${lean.toFixed(2)} 0 90)`} stroke={INK} strokeWidth="2.6">
      <path d={`M0 ${top - 4}V${foot}`} strokeWidth="7" /><path d={`M0 ${top - 4}V${foot}`} stroke="#B9C6DC" strokeWidth="3" /><path d={`M-0.900 ${top + 12}V${foot}`} stroke="#fff" strokeWidth="0.9" />
      {/* the dark inside, seen under the front edge, with its ribs */}
      <path d={`M${xy(rim[0])}Q0 ${n1(rim[0][1] - 9)} ${xy(rim[5])}${range(5).map((i) => { const j = 4 - i; const [a, b] = [rim[j], rim[j + 1]]; return `Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 - 8.5)} ${xy(a)}`; }).join("")}Z`} fill="#16305F" />
      {seams.slice(0, 5).map((seam, i) => (
        <path key={i} d={`M${seam.map(xy).join("L")}${scallop(i)}L${[...seams[i + 1]].reverse().map(xy).join("L")}Z`} fill={PANELS[i]} strokeWidth="1.8" />
      ))}
      <path d={`${crown}${range(5).map((i) => { const j = 4 - i; const [a, b] = [rim[j], rim[j + 1]]; return `Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 - 8.5)} ${xy(a)}`; }).join("")}Z`} fill={`url(#${id}cloth)`} stroke="none" />
      {/* light on the shoulder of each panel, a seam along the rim */}
      <path d={seams.slice(0, 3).map((_, i) => { const mid = { across: (RIBS[i].across + RIBS[i + 1].across) / 2, front: (RIBS[i].front + RIBS[i + 1].front) / 2 }; return `M${[0.34, 0.45, 0.56, 0.66, 0.74].map((s) => xy(spot(mid.across, mid.front, s))).join("L")}`; }).join("")} fill="none" stroke="#fff" strokeWidth="3.4" opacity="0.6" />
      <path d={front} fill="none" stroke="#0E47A8" strokeWidth="1.4" strokeDasharray="3 3" transform="translate(0 -4.500)" opacity="0.6" />
      <path d={`${crown}`} fill="none" /><path d={front} fill="none" />
      <path d={rim.map(([x, y]) => ellipse(x, y + 1.5, 2.6)).join("")} fill="#FFCB1F" strokeWidth="1.5" />
      <path d={`M-4 ${top + 1}Q0 ${top - 4} 4 ${top + 1}M0 ${top - 2}v-4`} strokeWidth="3.4" fill="#FFCB1F" />
    </g>
  );
};
/** The giant stone: it cracks, its front half falls off, and the cut shows the rings of clear and milky ice like an onion. */
const GiantStone: React.FC<{ x: number; y: number; r: number; turn: number; t: number }> = ({ x, y, r, turn, t }) => {
  const age = (t - GIANT.opens) * (t > GIANT.opens ? 0.5 : 1); // it falls open slowly
  const shows = soft(age, 0, 6);
  const lumps = range(40).map((i) => { const a = (i / 40) * Math.PI * 2; const k = r * (1 + 0.045 * Math.sin(5 * a + 1) + 0.03 * Math.sin(9 * a)); return `${n1(Math.cos(a) * k)} ${n1(Math.sin(a) * k)}`; }).join("L");
  const rings = [0.86, 0.7, 0.54, 0.36, 0.18];
  const tones = ["#FFFFFF", "#A9CBF4", "#F4F9FF", "#86B2EA", "#FFFFFF"];
  const fall = Math.min(1, Math.max(0, age) ** 2 / 90);
  const rock = 5 * swell((age - 8) / 24);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`} stroke={INK} strokeWidth="2.4">
      <g transform={`rotate(${n1((turn * 180) / Math.PI)})`}>
        <path d={`M${lumps}Z`} fill={ICE.body} />
        {age > 0 && <g opacity={shows}>{rings.map((k, i) => <circle key={k} r={r * k} fill={tones[i]} stroke={i ? "#5D8CCB" : INK} strokeWidth={i ? 1.1 : 1.8} />)}</g>}
        {shows < 1 && <path opacity={1 - shows} d={ellipse(-r * 0.3, -r * 0.34, r * 0.3, r * 0.22) + ellipse(r * 0.38, r * 0.1, r * 0.16, r * 0.12) + ellipse(-r * 0.2, r * 0.42, r * 0.18, r * 0.12)} fill="#fff" stroke={ICE.shade} strokeWidth="1.3" />}
        {age > 0 && <path d={range(9).map((i) => { const a = i * 0.7 + 0.3; return `M${n1(Math.cos(a) * r * 0.56)} ${n1(Math.sin(a) * r * 0.56)}L${n1(Math.cos(a) * r * 0.68)} ${n1(Math.sin(a) * r * 0.68)}`; }).join("")} stroke="#fff" strokeWidth="1.6" />}
      </g>
      <path d={`M${n1(r * 0.86)} ${n1(-r * 0.2)}A${n1(r * 0.9)} ${n1(r * 0.9)} 0 0 1 ${n1(-r * 0.1)} ${n1(r * 0.87)}`} fill="none" stroke={ICE.deep} strokeWidth="2.6" opacity="0.65" />
      {age > -18 && shows < 1 && <path opacity={1 - shows} d={`M${n1(-r * 0.2)} ${n1(-r)}l5 ${n1(r * 0.4)}l-7 ${n1(r * 0.35)}l8 ${n1(r * 0.4)}l-5 ${n1(r * 0.5)}l4 ${n1(r * 0.3)}`} fill="none" strokeWidth="1.8" pathLength="1" strokeDasharray="1" strokeDashoffset={(1 - soft(age, -18, 16)).toFixed(3)} />}
      {age > 0 && (
        <g opacity={shows} transform={`translate(${n1(-r * 1.55 * EASE.camera(Math.min(1, age / 9.5)))} ${n1(r * 0.5 * fall)}) rotate(${n1(-8 + rock)}) scale(1 ${mix(1, 0.98, fall).toFixed(3)})`}>
          <path d={`M${n1(-r)} 0A${n1(r)} ${n1(r * mix(1, 0.62, fall))} 0 0 0 ${n1(r)} 0Z`} fill={ICE.body} />
          <path d={`M${n1(r * 0.8)} ${n1(r * 0.16)}A${n1(r * 0.9)} ${n1(r * 0.54)} 0 0 1 0 ${n1(r * 0.5)}`} fill="none" stroke={ICE.deep} strokeWidth="2.2" opacity="0.6" />
          {[1, ...rings].map((k, i) => <ellipse key={k} rx={r * k} ry={r * k * mix(1, 0.34, fall)} fill={i ? tones[i - 1] : ICE.body} stroke={i ? "#5D8CCB" : INK} strokeWidth={i ? 1 : 2.2} />)}
        </g>
      )}
      {age > 0 && age < 20 && <path d={range(9).map((i) => { const a = -Math.PI * (0.1 + 0.8 * pick(i, "gsa")); const v = mix(1.6, 3.4, pick(i, "gsv")); const [px, py] = [Math.cos(a) * v * age, Math.sin(a) * v * age + 0.14 * age * age]; return py < r ? `M${n1(px)} ${n1(py)}l3 1.500l-1.500 -4z` : ""; }).join("")} fill="#fff" strokeWidth="1.1" />}
    </g>
  );
};
const TulipPot: React.FC<{ x: number; y: number; k: number; t: number; storm: number }> = ({ x, y, k, t, storm }) => (
  <g transform={`translate(${x} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
    {TULIPS.map(([color, dx, h, lean], i) => {
      const bend = lean * 60 + (Math.sin(t * 0.11 + i) * 2 + Math.sin(t * 0.19 + i * 2) * 2) * storm - 5 * storm + Math.sin(t * 0.05 + i) * 1.2;
      const [hx, hy] = [dx + bend, -POT.tall - h];
      const wide = mix(0.82, 1.12, grow(t, 172 + i * 4, 39));
      return (
        <g key={i}>
          <path d={`M${dx * 0.7} ${-POT.tall + 4}Q${n1(dx * 0.8)} ${n1(-POT.tall - h * 0.5)} ${n1(hx)} ${n1(hy)}`} fill="none" stroke="#2F7A3C" strokeWidth="3.2" />
          <path d={`M${dx * 0.7} ${-POT.tall + 2}Q${n1(dx * 0.7 + (i % 2 ? 13 : -13))} ${n1(-POT.tall - h * 0.35)} ${n1(dx * 0.8 + (i % 2 ? 11 : -11) + bend * 0.3)} ${n1(-POT.tall - h * 0.66)}Q${n1(dx * 0.7 + (i % 2 ? 3 : -3))} ${n1(-POT.tall - h * 0.4)} ${dx * 0.7} ${-POT.tall + 2}Z`} fill="#58AC55" strokeWidth="1.6" />
          <g transform={`translate(${n1(hx)} ${n1(hy)}) rotate(${n1(bend * 0.8)}) scale(${wide.toFixed(3)} 1)`}><path d="M-8 -14Q-10 1 0 2Q10 1 8 -14L4 -9L0 -16L-4 -9Z" fill={color} strokeWidth="2" /><path d="M-3.500 -9Q-5 -3 -2 0M3.500 -9Q5 -3 2 0" fill="none" strokeWidth="1.1" opacity="0.6" /><path d="M-6 -9Q-6.500 -4 -5 -2" fill="none" stroke="#fff" strokeWidth="1.8" opacity="0.7" /></g>
        </g>
      );
    })}
    <path d={`M${-POT.half + 2} ${-POT.tall + 8}H${POT.half - 2}L${POT.half - 7} 1H${-POT.half + 7}Z`} fill="#D9713C" />
    <path d={`M4 ${-POT.tall + 9}H${POT.half - 4}L${POT.half - 9} -1H7Z`} fill="#B4552A" stroke="none" />
    <rect x={-POT.half} y={-POT.tall} width={POT.half * 2} height="11" rx="2" fill="#EC8A52" />
    <path d={`M${-POT.half + 5} ${-POT.tall + 3.5}h16M${-POT.half + 8} ${-POT.tall + 16}l2.500 15`} fill="none" stroke="#fff" strokeWidth="2" opacity="0.55" />
  </g>
);
/** Hail falls, an umbrella springs open over the object: the stones dent the cloth, jump off, pile up on the lawn below and melt in the sun. */
export const Hailstorm: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.66);
  if (!isOn) return null;
  const { isShort, half, left, right, foot, ceiling } = roomOf(size, W, H);
  const top = Math.max(CANOPY.top, ceiling + 15);
  const room = { isShort, left, right, foot, top };
  const { at, size: sizes, born, hits: allHits, giant } = hailOf(room);
  const f = Math.min(HAIL_FRAMES - 1, Math.max(1, t));
  const [now, before] = [stateAt(at, f), stateAt(at, f - 1)];
  const hits = allHits.filter((hit) => hit.t <= t && t - hit.t < 34);
  const { floor, potX, potScale } = groundOf(room);
  const sun = EASE.inOut(sunAfterHail(t));
  const storm = soft(t, 4, 30) * (1 - sun);
  const lawnHalf = isShort ? half + 10 : LAWN_HALF;
  const share = Math.min(1, power) * (isLite ? 0.6 : 1);
  // stones that overlap lie in different layers, so one covers the other; the last layer is beside the words of a Short and paler
  const LAYERS = 7;
  const marks = range(LAYERS + 1).map(() => ({ body: "", shade: "", core: "", streak: "" }));
  for (let i = 0; i < giant * share; i++) {
    if (t < born[i]) continue;
    const r = meltedSize(sizes[i], t);
    const [x, y, turn] = [now[i * 3], now[i * 3 + 1], now[i * 3 + 2]];
    if (r < 0.7 || y < (isShort ? ceiling - 39 : -66)) continue; // melted, or still in the cloud
    const mark = marks[isShort && y > 196 && y < 350 ? LAYERS : i % LAYERS];
    mark.body += ellipse(x, y, r);
    mark.shade += `M${n1(x + r * 0.62)} ${n1(y - r * 0.05)}A${n1(r * 0.63)} ${n1(r * 0.63)} 0 0 1 ${n1(x - r * 0.05)} ${n1(y + r * 0.62)}`;
    mark.core += ellipse(x + Math.cos(turn - 2.2) * r * 0.32, y + Math.sin(turn - 2.2) * r * 0.32, r * 0.36, r * 0.32);
    const speed = y - before[i * 3 + 1];
    if (speed > 5) mark.streak += `M${n1(x)} ${n1(y - r - 1.5)}L${n1(x - (x - before[i * 3]) * 1.3)} ${n1(y - r - speed * 1.5)}`;
  }
  const splinters = hits.filter((hit) => t - hit.t < 12).flatMap((hit, q) => range(4).map((i) => {
    const age = t - hit.t;
    const a = -Math.PI * mix(0.12, 0.88, pick(i + Math.round(hit.x * 7) + q, "hpa"));
    const v = mix(1.6, 3.6, pick(i + Math.round(hit.x * 3), "hpv")) * Math.min(1.6, 0.7 + hit.hard * 0.4);
    const k = 3.6 * (1 - age / 14);
    return `M${n1(hit.x + Math.cos(a) * v * age)} ${n1(hit.y + Math.sin(a) * v * age + 0.17 * age * age)}l${n1(k)} ${n1(k * 0.6)}l${n1(-k * 0.4)} ${n1(-k * 1.6)}z`;
  }));
  const gx = now[giant * 3];
  const gy = now[giant * 3 + 1];
  const melted = ramp(t, MELTS - 14, MELTS + 90);
  const tone = (storm_: string, calm: string) => interpolateColors(sun, [0, 1], [storm_, calm]);
  // hail clouds look greenish: the light has to pass a lot of ice and water
  const cloudColors: CloudColors = { light: tone("#8FA8A6", "#FFFFFF"), mid: tone("#66808A", "#E3ECFA"), dark: tone("#435A6B", "#B4C6E4"), line: INK };
  const clouds = isShort ? [{ x: -50, y: ceiling - 29, k: 0.76 }, { x: 254, y: ceiling - 29, k: 0.76 }] : [{ x: -222, y: -50, k: 0.98 }, { x: 246, y: -51, k: 0.98 }, { x: 118, y: -56, k: 0.9 }, { x: -96, y: -54, k: 0.95 }, { x: 6, y: -48, k: 1.02 }];
  const come = grow(t, 0, 33);
  const drips = t > MELTS - 26 ? RIBS.flatMap(({ across, front }, i) => {
    const every = 30 + i * 3;
    const age = (t - MELTS + 26 + i * 11) % every;
    const x = 100 + across * CANOPY.half;
    const y = top + CANOPY.sag + 11 + front * 9;
    const grows = Math.min(1, age / 14);
    const fall = age > 14 ? 0.26 * (age - 14) ** 2 : 0;
    const end = Math.abs(x - 100) < 112 ? 184 : 196;
    return y + fall < end ? [{ x, y: y + fall, r: 2.7 * grows }] : [];
  }) : [];
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        <linearGradient id={`${id}cloth`} gradientUnits="userSpaceOnUse" x1="-110" x2="122" y1="-20" y2="14"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.42" stopColor="#fff" stopOpacity="0" /><stop offset="0.6" stopColor="#0A2350" stopOpacity="0.08" /><stop offset="1" stopColor="#0A2350" stopOpacity="0.4" /></linearGradient>
      </defs>
      <Umbrella t={t} hits={hits} id={id} top={top} />
      {drips.length > 0 && <path d={drips.map(({ x, y, r }) => `M${n1(x)} ${n1(y - r * 1.8)}Q${n1(x + r)} ${n1(y - r * 0.3)} ${n1(x + r)} ${n1(y + r * 0.3)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x - r)} ${n1(y + r * 0.3)}Q${n1(x - r)} ${n1(y - r * 0.3)} ${n1(x)} ${n1(y - r * 1.8)}Z`).join("")} fill="#8DC0F8" stroke={INK} strokeWidth="1.3" />}
      <g transform={isShort ? `translate(0 ${n1((1 - grow(t, 2, 33)) * 130)})` : undefined} opacity={isShort ? 1 : soft(t, 0, 16)}>
        <path d={bladesPath(100, floor + 5, isShort ? 44 : 96, lawnHalf * 2 - 14, isShort ? 17 : 13, 2000, (x) => Math.sin(t * 0.15 + x * 0.06) * 3 * storm - 4 * storm + Math.sin(t * 0.05 + x) * 1.2)} fill="#4E9E50" stroke={INK} strokeWidth="1.4" />
        {isShort
          ? <path d={`M${n1(left - 10)} ${n1(floor - 1)}H${n1(right + 10)}V${n1(foot + SPARE)}H${n1(left - 10)}Z`} fill="#7DC35B" stroke={INK} strokeWidth="2.6" />
          : <><path d={`M${n1(100 - lawnHalf)} ${floor + 5}q2 13 24 14H${n1(76 + lawnHalf)}q22 -1 24 -14Z`} fill="#8A5A35" stroke={INK} strokeWidth="2.4" /><path d={`M${n1(100 - lawnHalf)} ${floor + 4}q0 -5 14 -5H${n1(86 + lawnHalf)}q14 0 14 5q-3 6 -20 6H${n1(120 - lawnHalf)}q-17 0 -20 -6Z`} fill="#7DC35B" stroke={INK} strokeWidth="2.4" /></>}
        <path d={range(isShort ? 18 : 40).map((i) => `M${n1(100 + (pick(i, "hgx") * 2 - 1) * (lawnHalf - 26))} ${n1(floor + 3 + pick(i, "hgy") * (isShort ? foot - floor + 24 : 4))}h${n1(mix(5, 16, pick(i, "hgw")))}`).join("")} fill="none" stroke="#5AA54A" strokeWidth="2" />
        {/* kerb stones hold the hail at both ends of the strip */}
        {!isShort && [-1, 1].map((side) => <g key={side} stroke={INK} strokeWidth="2.2"><path d={`M${n1(100 + side * (lawnHalf - 5) - 9)} ${floor + 3}v-17q0 -8 9 -8t9 8v17Z`} fill="#A9B4CA" /><path d={`M${n1(100 + side * (lawnHalf - 5) + 3)} ${floor + 1}v-19`} stroke="#7E8CA8" strokeWidth="5" opacity="0.6" /></g>)}
        <TulipPot x={potX} y={floor} k={potScale} t={t} storm={storm} />
      </g>
      {/* dry stone under the object, wet all round */}
      <g opacity={soft(t, 0, 16)}>
        <path d={ellipse(100, 190, 114, 11)} fill="#7E8CA8" stroke={INK} strokeWidth="2.4" />
        <path d={ellipse(100, 186.500, 112, 9)} fill="#C9D3E4" />
        <path d="M22 180.500L36 193M70 178L66 195.500M130 178L134 195.500M178 180.500L164 193M-8 185.500H208" fill="none" stroke="#93A1BC" strokeWidth="1.5" />
        <ellipse cx="100" cy="186" rx={mix(50, 78, openedAt(t))} ry="5.500" fill={INK} opacity="0.24" />
      </g>
      {marks.map(({ streak }, q) => <path key={q} d={streak} fill="none" stroke="#7FA6DD" strokeWidth="1.7" opacity={q === LAYERS ? 0.2 : 0.75} />)}
      {/* melt water spreads between the stones */}
      {melted > 0 && <g><path d={[-1, 1].map((side) => ellipse(100 + side * lawnHalf * (isShort ? 0.62 : 0.66), floor + 3, lawnHalf * 0.27 * Math.sqrt(melted), (isShort ? 7 : 4) * Math.sqrt(melted))).join("")} fill="#8CC6F7" stroke={INK} strokeWidth="1.8" /></g>}
      {marks.map(({ body, shade, core }, q) => (
        <g key={q} opacity={q === LAYERS ? 0.6 : 1}>
          <path d={body} fill={ICE.body} stroke={q === LAYERS ? ICE.deep : "#2B4675"} strokeWidth="1.3" />
          <path d={shade} fill="none" stroke={ICE.shade} strokeWidth="1.7" />
          <path d={core} fill={ICE.core} />
        </g>
      ))}
      {t >= GIANT.born && <GiantStone x={gx} y={gy} r={meltedSize(GIANT.r, t)} turn={now[giant * 3 + 2]} t={t} />}
      {/* the stones come out of the clouds */}
      {clouds.map(({ x, y, k }, i) => { const side = x < 100 ? -1 : 1; return <Cloud key={i} puffs={HAIL_CLOUD} x={x + side * ((1 - come) * (half + 60) + sun * 26) + Math.sin(t * 0.05 + i) * 1.6} y={y} k={k} stretch={side} colors={cloudColors} dx={-0.12 * side} dy={-0.17} line={2.4} />; })}
      {splinters.length > 0 && <path d={splinters.join("")} fill="#fff" stroke="#3E6CB4" strokeWidth="0.9" />}
      <path d={bladesPath(100, isShort ? foot + 9 : floor + 9, isShort ? 42 : 90, lawnHalf * 2 - 24, isShort ? 16 : 9, 2300, (x) => Math.sin(t * 0.15 + x * 0.07) * 3 * storm - 4 * storm)} fill="#6DB957" stroke={INK} strokeWidth="1.4" opacity={soft(t, 10, 21)} />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Aurora */
const NIGHT = { far: "#5A6AA8", ridge: "#33427E", snow: "#E9F2FF", snowShade: "#A9BFE6", lake: "#14204A", land: "#22315F" };
const FAR_CURTAIN: Curtain = { y: 112, long: 470, high: 120, swing: 20, waves: 2.1, deep: 9, seed: 2.6 };
const MAIN_CURTAIN: Curtain = { y: 160, long: 420, high: 172, swing: 47, waves: 2.4, deep: 17, seed: 0.4 };
/** One curtain: narrow strips, each with its own light; the folds overlap and get dense by themselves. */
const AuroraCurtain: React.FC<{ curtain: Curtain; t: number; strips: number; id: string; strength: number; top: number }> = ({ curtain, t, strips, id, strength, top }) => {
  const hem = range(strips + 1).map((i) => hemAt(curtain, i / strips, t));
  const step = curtain.long / strips;
  const up = (p: { x: number; y: number }, h: number) => { const k = Math.min(h, p.y - top) / (p.y - ZENITH.y); return [p.x + (ZENITH.x - p.x) * k, p.y + (ZENITH.y - p.y) * k] as const; };
  let threads = "";
  const folds: { d: string; much: number }[] = []; // seen along its length a fold is bright; it comes and goes softly
  const sheets = hem.slice(0, -1).map((a, i) => {
    const b = hem[i + 1];
    const s = (i + 0.5) / strips;
    const light = lightAt(curtain, s, t) * ramp(s, 0, 0.13) * (1 - ramp(s, 0.87, 1));
    const dense = Math.min(1.5, (step * 1.25) / (Math.abs(b.x - a.x) + step * 0.35));
    const [ha, hb] = [rayHeight(curtain, i / strips, t), rayHeight(curtain, (i + 1) / strips, t)];
    const [ta, tb] = [up(a, ha), up(b, hb)];
    if (i % 2 === 0) { const m = up(a, ha * mix(0.35, 0.8, light)); threads += `M${n1(a.x)} ${n1(a.y - 3)}L${n1(m[0])} ${n1(m[1])}`; }
    const much = 1 - ramp(Math.abs(b.x - a.x), step * 0.15, step * 0.75);
    if (much > 0.02) folds.push({ d: `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`, much });
    return { i, near: a.near, hot: ramp(light * strength * dense, 0.42, 0.95), d: `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}L${n1(tb[0])} ${n1(tb[1])}L${n1(ta[0])} ${n1(ta[1])}Z`, opacity: Math.min(0.97, (0.12 * Math.min(1, light * 6) + light) * dense * strength) };
  }).sort((a, b) => a.near - b.near);
  const line = `M${hem.map(({ x, y }) => `${n1(x)} ${n1(y)}`).join("L")}`;
  const ends = `${id}hem${curtain.y}`;
  return (
    <g>
      <linearGradient id={ends} gradientUnits="userSpaceOnUse" y1="0" y2="0" x1={100 - curtain.long / 2} x2={100 + curtain.long / 2}><stop offset="0.04" stopColor="#0B8E63" stopOpacity="0" /><stop offset="0.16" stopColor="#0B8E63" /><stop offset="0.84" stopColor="#0B8E63" /><stop offset="0.96" stopColor="#0B8E63" stopOpacity="0" /></linearGradient>
      {sheets.map(({ i, d, opacity, hot }) => <React.Fragment key={i}><path d={d} fill={`url(#${id}calm)`} fillOpacity={(opacity * (1 - hot * 0.5)).toFixed(3)} />{hot > 0.04 && <path d={d} fill={`url(#${id}storm)`} fillOpacity={(opacity * hot).toFixed(3)} />}</React.Fragment>)}
      <path d={threads} stroke="#EFFFF6" strokeWidth="0.9" strokeOpacity={(0.5 * strength).toFixed(3)} fill="none" />
      <path d={line} fill="none" stroke={`url(#${ends})`} strokeWidth="2" strokeOpacity={(0.8 * strength ** 2).toFixed(3)} />
      <g fill="none" stroke="#D93A9A" strokeWidth="2.6" strokeLinecap="round" opacity={(0.9 * strength * stormAt(t)).toFixed(3)}>{folds.map(({ d, much }, i) => <path key={i} d={d} strokeOpacity={much.toFixed(3)} />)}</g>
    </g>
  );
};
const Spruce: React.FC<{ x: number; y: number; h: number; t: number; glow: string }> = ({ x, y, h, t, glow }) => {
  const lean = Math.sin(t * 0.03 + x * 0.2) * 0.9;
  const tier = (k: number, side: number) => { const w = h * (0.1 + 0.21 * k); const top = -h * (1 - 0.8 * k); return [side * w, top + h * 0.27] as const; };
  const tiers = [0.06, 0.34, 0.64, 1];
  const side = (s: number) => tiers.map((k) => { const [ex, ey] = tier(k, s); return `L${n1(ex)} ${n1(ey)}L${n1(ex * 0.5)} ${n1(ey - h * 0.035)}`; }).join("");
  const back = [...tiers].reverse().map((k) => { const [ex, ey] = tier(k, 1); return `L${n1(ex * 0.5)} ${n1(ey - h * 0.035)}L${n1(ex)} ${n1(ey)}`; }).join("");
  const caps = tiers.map((k) => { const [ex, ey] = tier(k, -1); const top = ey - h * 0.24; return `M${n1(ex * 0.96)} ${n1(ey - 0.5)}Q${n1(ex * 0.45)} ${n1(ey - h * 0.13)} ${n1(0)} ${n1(top)}Q${n1(-ex * 0.12)} ${n1(ey - h * 0.1)} ${n1(ex * 0.15)} ${n1(ey - h * 0.075)}T${n1(ex * 0.96)} ${n1(ey - 0.5)}Z`; }).join("");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${lean.toFixed(2)})`} stroke={INK} strokeWidth="2">
      <path d={`M${n1(-h * 0.05)} 0V${n1(-h * 0.1)}H${n1(h * 0.05)}V0Z`} fill="#5B3B2A" />
      <path d={`M0 ${n1(-h)}${side(-1)}L0 ${n1(-h * 0.06)}${back}Z`} fill="#1F4F52" />
      <path d={caps} fill={glow} strokeWidth="1.1" />
    </g>
  );
};
const Cabin: React.FC<{ x: number; y: number; k: number; t: number; snow: string }> = ({ x, y, k, t, snow }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="2.4">
    {range(5).map((i) => { const age = (t * 0.55 + i * 13) % 65; return <circle key={i} cx={n1(17 + age * 0.16 + Math.sin(age * 0.12 + i) * 2.4)} cy={n1(-53 - age * 0.75)} r={n1(2.5 + age * 0.09)} fill="#C9D6F2" stroke="none" fillOpacity={(0.8 * (1 - age / 65) * ramp(age, 0, 6)).toFixed(3)} />; })}
    <path d="M12 -34V-52H22V-26Z" fill="#8D5B45" /><path d="M10 -52H24V-56Q17 -60 10 -56Z" fill={snow} strokeWidth="1.8" />
    <path d="M-28 0V-24L0 -45L28 -24V0Z" fill="#A9502F" />
    <path d="M-27 -18H27M-28 -12H28M-28 -6H28" strokeWidth="1.2" opacity="0.5" />
    <path d="M-36 -19L0 -47L36 -19Q37 -25 32 -28L3 -52Q0 -54 -3 -52L-32 -28Q-37 -25 -36 -19Z" fill={snow} />
    <path d="M-34 -20L0 -46L34 -20" fill="none" stroke={NIGHT.snowShade} strokeWidth="2" transform="translate(0 -1.500)" />
    <path d="M-20 -17H-4V-5H-20Z" fill={interpolateColors(Math.sin(t / 15), [-1, 1], ["#FFCB45", "#FFD255"])} /><path d="M-12 -17V-5M-20 -11H-4" strokeWidth="1.6" />
    <path d="M6 0V-18H18V0Z" fill="#5A2E22" /><circle cx="15" cy="-8" r="1.100" fill="#FFCB45" stroke="none" />
    <path d="M-23 3L-1 3L3 13H-31Z" fill="#FFD255" stroke="none" fillOpacity="0.55" />
  </g>
);
/** Northern lights hang round the object: a quiet arc, a surge, big folds, then slow patches. Below, a winter night with a lake that mirrors them. */
export const Aurora: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, foot, near, ceiling, ...room } = roomOf(size, W, H);
  const half = room.half * (isShort ? 1 : 1.36); // 16:9 may show more to the sides
  const [left, right] = [100 - half, 100 + half];
  const zone = foot - near;
  const down = (k: number) => near + zone * k;
  const storm = stormAt(t);
  const come = ramp(t, 14, 52) * Math.min(1, power);
  const rise = (late: number) => (1 - EASE.camera(ramp(t, late, late + 58)) ** 0.75) * (zone + 30);
  const wide = isShort ? 1.2 : 2.1;
  const main = { ...MAIN_CURTAIN, long: MAIN_CURTAIN.long * (isShort ? 1.18 : 1.7), swing: MAIN_CURTAIN.swing * (isShort ? 1 : 1.2) };
  const far = { ...FAR_CURTAIN, long: FAR_CURTAIN.long * wide };
  const glow = interpolateColors(storm * come, [0, 1], [NIGHT.snow, "#B9F7DA"]);
  const shade = interpolateColors(storm * come, [0, 1], [NIGHT.snowShade, "#74CFC0"]);
  // two ridges: every peak has a lit and a shaded face
  const ridge = (seed: string, count: number, base: number, tall: number) => range(count).map((i) => { const x = mix(left - 20, right + 20, (i + mix(0.25, 0.75, pick(i, `${seed}x`))) / count); return { x, y: down(base) - zone * tall * mix(0.55, 1, pick(i, `${seed}y`)), half: ((half * 2 + 40) / count) * mix(0.85, 1.15, pick(i, `${seed}w`)) }; });
  const mountains = (peaks: ReturnType<typeof ridge>, base: number) => ({
    body: peaks.map(({ x, y, half: w }) => `M${n1(x - w)} ${n1(down(base))}L${n1(x - w * 0.42)} ${n1(mix(y, down(base), 0.46))}L${n1(x - w * 0.3)} ${n1(mix(y, down(base), 0.4))}L${n1(x)} ${n1(y)}L${n1(x + w * 0.26)} ${n1(mix(y, down(base), 0.34))}L${n1(x + w * 0.44)} ${n1(mix(y, down(base), 0.4))}L${n1(x + w)} ${n1(down(base))}Z`),
    snow: peaks.map(({ x, y, half: w }) => { const p = (dx: number, k: number) => `${n1(x + w * dx)} ${n1(mix(y, down(base), k))}`; return `M${p(0, 0)}L${p(-0.3, 0.4)}L${p(-0.17, 0.33)}L${p(-0.12, 0.47)}L${p(-0.03, 0.34)}L${p(0.05, 0.52)}L${p(0.12, 0.3)}L${p(0.26, 0.34)}Z`; }).join(""),
    dark: peaks.map(({ x, y, half: w }) => { const p = (dx: number, k: number) => `${n1(x + w * dx)} ${n1(mix(y, down(base), k))}`; return `M${p(0, 0)}L${p(0.04, 0.24)}L${p(-0.02, 0.42)}L${p(0.1, 0.66)}L${p(0.05, 1)}L${p(1, 1)}L${p(0.44, 0.4)}L${p(0.26, 0.34)}Z`; }).join(""),
  });
  const back = mountains(ridge("auB", isShort ? 5 : 11, 0.4, 0.36), 0.4);
  const front = mountains(ridge("auF", isShort ? 4 : 9, 0.44, 0.27), 0.44);
  const water = down(0.43);
  const lakeEnd = down(0.86);
  const inLake = (x: number) => Math.min(right + 10, Math.max(left - 10, x));
  const mirrorStrips = isLite ? 20 : 36;
  const mirror = range(mirrorStrips).map((i) => {
    const s = (i + 0.5) / mirrorStrips;
    const light = lightAt(main, s, t);
    const x = mix(left - 10, right + 10, s) + Math.sin(t * 0.04 + i) * 1.4 + (hemAt(main, s, t).x - 100 - (s - 0.5) * main.long) * 0.4;
    const w = ((half * 2 + 20) / mirrorStrips) * 0.95;
    const [a, b] = [inLake(x - w), inLake(x + w)];
    return { d: `M${n1(a)} ${n1(water)}H${n1(b)}V${n1(water + (lakeEnd - water) * (0.55 + 0.5 * light))}H${n1(a)}Z`, opacity: (light * 0.72 * come * mix(0.6, 1, storm)).toFixed(3) };
  });
  const ripples = range(isShort ? 78 : 130).map((i) => { const k = pick(i, "auy"); const w = mix(6, 34, k) * (0.8 + 0.2 * Math.sin(t * 0.07 + i)); return `M${n1(mix(left, right, pick(i, "aux")) - w / 2 + Math.sin(t * 0.045 + i * 2) * 4)} ${n1(water + 3 + k * (lakeEnd - water))}h${n1(w)}`; });
  const shore = `M${n1(left - 10)} ${n1(down(0.68))}Q${n1(left + half * 0.32)} ${n1(down(0.64))} ${n1(left + half * 0.66)} ${n1(down(0.8))}T${n1(100 + half * 0.36)} ${n1(down(0.86))}Q${n1(right - half * 0.25)} ${n1(down(0.83))} ${n1(right + 10)} ${n1(down(0.7))}V${n1(foot + SPARE)}H${n1(left - 10)}Z`;
  const trees = isShort ? [[-66, 0.79, 62], [-41, 0.86, 44], [262, 0.82, 74], [236, 0.9, 50], [212, 0.93, 34]] : [[-318, 0.8, 58], [-284, 0.88, 44], [-196, 0.9, 32], [512, 0.8, 62], [474, 0.88, 46], [440, 0.92, 30], [-372, 1.62, 92], [-318, 1.78, 66], [566, 1.6, 98], [520, 1.8, 60]];
  const flakes = range(isLite ? 10 : 24).map((i) => { const k = (pick(i, "afp") + t * mix(0.0022, 0.0042, pick(i, "afv"))) % 1; const x = mix(left, right, pick(i, "afx")) + Math.sin(t * 0.03 + i * 2) * 9; return ellipse(x, mix(near + 4, foot, k), mix(0.8, 1.8, pick(i, "afr"))); });
  const stars = range(isShort ? 17 : 30).map((i) => ({ x: mix(left + 6, right - 6, (i + pick(i, "asx") * 0.8) / (isShort ? 17 : 30)), y: mix(ceiling + 10, 150, pick(i, "asy")), r: mix(2, 5, pick(i, "asr") ** 2) * (0.78 + 0.22 * Math.sin(t * 0.06 + i * 1.9)) * grow(t, 4 + i, 24) })).filter(({ x }) => Math.abs(x - 100) > 66);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}calm`} x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="#14A874" /><stop offset="0.07" stopColor="#22C98C" /><stop offset="0.32" stopColor="#2BC89B" stopOpacity="0.72" /><stop offset="0.62" stopColor="#3E9FD0" stopOpacity="0.36" /><stop offset="1" stopColor="#7C5BE0" stopOpacity="0" /></linearGradient>
          <linearGradient id={`${id}storm`} x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="#E0409A" /><stop offset="0.045" stopColor="#D85BA8" /><stop offset="0.09" stopColor="#19C184" /><stop offset="0.34" stopColor="#1CC58E" stopOpacity="0.85" /><stop offset="0.56" stopColor="#3C8FDB" stopOpacity="0.6" /><stop offset="0.78" stopColor="#8A4FE0" stopOpacity="0.4" /><stop offset="1" stopColor="#D13F9C" stopOpacity="0" /></linearGradient>
          <linearGradient id={`${id}mirror`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8BFFD0" /><stop offset="0.35" stopColor="#35E0A0" stopOpacity="0.9" /><stop offset="0.7" stopColor="#5B86F0" stopOpacity="0.55" /><stop offset="1" stopColor="#A35BF0" stopOpacity="0" /></linearGradient>
          <linearGradient id={`${id}lake`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1B2C62" /><stop offset="1" stopColor={NIGHT.lake} /></linearGradient>
          <linearGradient id={`${id}haze`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#22C98C" stopOpacity="0" /><stop offset="1" stopColor="#22C98C" stopOpacity="0.55" /></linearGradient>
        </defs>
        <LayerFloor box={[left - 10, ceiling, half * 2 + 20, foot - ceiling + 20]} />
        <path d={stars.map(({ x, y, r }) => `M${n1(x)} ${n1(y - r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x - r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y - r)}Z`).join("")} fill="#2C3F86" />
        <AuroraCurtain curtain={far} t={t} strips={isLite ? 22 : 40} id={id} strength={0.62 * come} top={ceiling + 4} />
        <AuroraCurtain curtain={main} t={t} strips={isLite ? 40 : 80} id={id} strength={1.12 * come} top={ceiling + 3} />
        {/* the snow the object stands on takes the colour of the sky */}
        <g opacity={soft(t, 0, 16)}>
          <path d="M-22 190Q-12 177 24 179Q100 172 176 179Q212 177 222 190Q214 200 100 200.500Q-14 200 -22 190Z" fill={shade} stroke={INK} strokeWidth="2.4" />
          <path d="M-18 188Q-8 179 26 181Q100 174 174 181Q208 179 218 188Q200 193 150 191T60 192T-18 188Z" fill={glow} />
          <ellipse cx="100" cy="185" rx="70" ry="5" fill="#2A3E78" fillOpacity="0.4" />
          <path d="M-4 186h14M26 189h9M176 187h15M196 184h8" stroke="#fff" strokeWidth="2" />
        </g>
        <g transform={`translate(0 ${n1(rise(0))})`}>
          <rect x={left - 10} width={half * 2 + 20} y={down(0) - 4} height={zone * 0.4} fill={`url(#${id}haze)`} fillOpacity={(come * mix(0.45, 1, storm)).toFixed(3)} />
          <path d={back.body.join("")} fill={NIGHT.far} stroke={INK} strokeWidth="2" /><path d={back.body.join("")} fill={NIGHT.far} /><path d={back.snow} fill={shade} fillOpacity="0.85" />
          <rect x={left - 10} width={half * 2 + 20} y={down(0.4) - 1} height={zone} fill={NIGHT.far} />
        </g>
        <g transform={`translate(0 ${n1(rise(1))})`}>
          {front.body.map((d, i) => <path key={i} d={d} fill={NIGHT.ridge} stroke={INK} strokeWidth="2.2" />)}
          <rect x={left - 10} width={half * 2 + 20} y={down(0.44) - 1} height={zone} fill={NIGHT.ridge} /><path d={front.dark} fill="#1D2856" fillOpacity="0.6" /><path d={front.snow} fill={glow} stroke={INK} strokeWidth="1.2" />
        </g>
        <g transform={`translate(0 ${n1(rise(2))})`}>
          <rect x={left - 10} width={half * 2 + 20} y={water} height={foot - water + 12} fill={`url(#${id}lake)`} />
          <g>
            {mirror.map(({ d, opacity }, i) => <path key={i} d={d} fill={`url(#${id}mirror)`} fillOpacity={opacity} />)}
            <path d={ripples.filter((_, i) => i % 3 !== 0).join("")} fill="none" stroke={NIGHT.lake} strokeWidth="2.2" strokeOpacity="0.7" />
            <path d={ripples.filter((_, i) => i % 3 === 0).join("")} fill="none" stroke="#D8FFF0" strokeWidth="1.5" strokeOpacity={(0.35 + 0.5 * storm).toFixed(3)} />
          </g>
          <path d={`M${n1(left - 10)} ${n1(water)}H${n1(right + 10)}`} stroke={INK} strokeWidth="2.2" />
        </g>
        <g transform={`translate(0 ${n1(rise(3))})`}>
          <path d={shore} fill={shade} stroke={INK} strokeWidth="2.6" />
          <path d={shore} fill={glow} transform={`translate(0 ${n1(zone * 0.035)})`} />
          <path d={range(isShort ? 9 : 44).map((i) => { const x = mix(left, right, pick(i, "awx")); const y = down(mix(0.93, isShort ? 1.02 : 1.85, pick(i, "awy"))); const w = mix(12, 30, pick(i, "aww")); return `M${n1(x - w)} ${n1(y)}Q${n1(x)} ${n1(y - 5)} ${n1(x + w)} ${n1(y)}`; }).join("")} fill="none" stroke={shade} strokeWidth="2.6" />
          {trees.map(([x, k, h], i) => <Spruce key={i} x={x} y={down(k)} h={h * (isShort ? 1.15 : 0.95)} t={t} glow={glow} />)}
          <Cabin x={isShort ? 6 : -240} y={down(isShort ? 0.9 : 0.93)} k={isShort ? 0.98 : 0.8} t={t} snow={glow} />
        </g>
        <path d={flakes.join("")} fill="#fff" stroke="#6E86C0" strokeWidth="0.6" opacity={soft(t, 20, 36)} />
      </OnObject>
      {/* fine ice floats in the cold air in front of the object and glints */}
      <OnObject size={size} opacity={seen * soft(t, 24, 39)}>
        <path d={range(isLite ? 8 : 18).map((i) => { const k = (pick(i, "adp") + t * mix(0.003, 0.0055, pick(i, "adv"))) % 1; const x = 100 + (i % 2 ? 1 : -1) * mix(76, 150, pick(i, "adx")) + Math.sin(t * 0.035 + i) * 8; const y = mix(20, 186, k); const r = mix(2.4, 5, pick(i, "adr")) * Math.max(0, Math.sin(t * 0.06 + i * 2.2)) * Math.min(1, k * 8, (1 - k) * 8); return r < 0.4 ? "" : `M${n1(x)} ${n1(y - r)}L${n1(x + r * 0.24)} ${n1(y - r * 0.24)}L${n1(x + r)} ${n1(y)}L${n1(x + r * 0.24)} ${n1(y + r * 0.24)}L${n1(x)} ${n1(y + r)}L${n1(x - r * 0.24)} ${n1(y + r * 0.24)}L${n1(x - r)} ${n1(y)}L${n1(x - r * 0.24)} ${n1(y - r * 0.24)}Z`; }).join("")} fill="#fff" stroke="#2C3F86" strokeWidth="0.8" />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Tornado */
const STORM_CLOUD = bankOf("tornadoCloud", 258, 30);
const AIRS = { pale: "#C5CEE0", mid: "#8E9BB8", dark: "#5F6D8E" };
const DUST = { light: "#F6E8CB", mid: "#E6CFA0", dark: "#C9A772" };
/** Loose things, about 24 wide, middle at 0/0, standing or lying as they would on the ground. */
const THINGS: Record<Kind, React.ReactNode> = {
  sheet: <><path d="M-8 -11H4L9 -6V11H-8Z" fill="#fff" /><path d="M4 -11V-6H9" fill="#D5DEEE" strokeWidth="1.3" /><path d="M-5 -5H1M-5 -1H6M-5 3H6M-5 7H2" strokeWidth="1.2" stroke="#7C8AA8" /></>,
  envelope: <><path d="M-12 -8H12V8H-12Z" fill="#FFF1CF" /><path d="M-12 -8L0 2L12 -8" fill="none" strokeWidth="1.6" /><path d="M7 3h3v3h-3z" fill="#E8343B" strokeWidth="1" /></>,
  leaf: <><path d="M-10 0Q-3 -8 10 0Q-3 8 -10 0Z" fill="#7DB84F" /><path d="M-13 0H7M-3 0l3 -3M0 0l3 3" fill="none" strokeWidth="1.2" /></>,
  folder: <><path d="M-12 -9H-3L0 -6H12V9H-12Z" fill="#1F6FEB" /><path d="M-9 -4H10V5H-9Z" fill="#fff" strokeWidth="1.2" /><path d="M-12 -1H12V9H-12Z" fill="#5B9DF3" /></>,
  tile: <><path d="M-9 -6H9V5Q0 10 -9 5Z" fill="#D9583B" /><path d="M-5 -6V6M4 -6V6.500" strokeWidth="1.2" /></>,
  plank: <><path d="M-17 -3.500H15L17 0L14 3.500H-17Z" fill="#C98F4E" /><path d="M-13 -0.500H2M6 1h5" strokeWidth="1.1" /><circle cx="-14" r="0.800" fill={INK} stroke="none" /></>,
  cone: <><path d="M-3 -13H3L8 7H-8Z" fill="#F57F22" /><path d="M-4.600 -6H4.600L6.200 0H-6.200Z" fill="#fff" strokeWidth="1.2" /><path d="M-11 7H11V11H-11Z" fill="#C95A12" /></>,
  sign: <><path d="M0 2V19" strokeWidth="3.4" /><path d="M-15 -11Q-15 -13 -13 -13H13Q15 -13 15 -11V2Q15 4 13 4H-13Q-15 4 -15 2Z" fill="#FFCB1F" /><path d="M-9 -7H9M-6 -2H6" strokeWidth="2" /></>,
  chair: <><path d="M-7 -15V13M-7 2H8V13M-7 2L-9 13M6 2L10 13" fill="none" strokeWidth="2.6" /><path d="M-9 -16H-4V-5H-9Z" fill="#E8343B" /><path d="M-9 -1H9V3H-9Z" fill="#E8343B" /></>,
  bucket: <><path d="M-8 -7H8L6 9H-6Z" fill="#A9B4CA" /><path d="M-8 -7Q0 -4 8 -7Q0 -11 -8 -7Z" fill="#5F6D8E" strokeWidth="1.4" /><path d="M-8 -6Q0 -21 8 -6" fill="none" strokeWidth="1.4" /></>,
};
const Thing: React.FC<{ piece: Piece; grown: number }> = ({ piece: { kind, x, y, deep, high, turn, face }, grown }) => {
  const k = 0.92 * (1 + deep / 520) * grown;
  const air = Math.min(1, high / 18);
  // flat things tumble and show their edge, on the ground they lie flat
  const isFlat = kind === "sheet" || kind === "envelope" || kind === "leaf" || kind === "folder" || kind === "tile" || kind === "plank";
  const wide = isFlat ? mix(1, Math.abs(Math.cos(face)) < 0.14 ? 0.14 : Math.cos(face), air) : 1;
  const flat = isFlat ? mix(0.36, 1, air) : 1;
  return <g transform={`translate(${n1(x)} ${n1(y - (isFlat ? 0 : 11 * k * (1 - air)))}) scale(1 ${flat.toFixed(3)}) rotate(${n1(turn)}) scale(${(k * wide).toFixed(3)} ${k.toFixed(3)})`} stroke={INK} strokeWidth="2">{THINGS[kind]}</g>;
};
/** A band of air on the funnel, thick in its middle, thin at both ends; only the half behind or in front of the axis. */
const bandPath = (t: number, top: number, h: number, start: number, long: number, thick: number, isFront: boolean, climb: number, out = 0) => {
  const edge: string[] = [];
  const back: string[] = [];
  let d = "";
  const close = () => { if (edge.length > 2) d += `M${edge.join("L")}L${back.reverse().join("L")}Z`; edge.length = 0; back.length = 0; };
  range(33).forEach((q) => {
    const k = q / 32;
    const a = start - k * long;
    if ((Math.sin(a) >= 0) !== isFront) { close(); return; }
    const level = Math.min(1, h + climb * k);
    const { x, y, r } = funnelAt(level, t, top);
    const [px, py] = [x + Math.cos(a) * (r + out), y + Math.sin(a) * (r + out) * TILT];
    const half = thick * Math.sin(Math.PI * Math.min(1, k * 0.96 + 0.02)) ** 0.7 * (isFront ? 1 : 0.8) * Math.min(1, r / 34);
    edge.push(`${n1(px)} ${n1(py - half)}`);
    back.push(`${n1(px)} ${n1(py + half)}`);
  });
  close();
  return d;
};
/** What stands in the fields of the lower page and shows the wind: tree, windsock, weather vane, fence, a rolling bale, paper. */
const StormField: React.FC<{ t: number; left: number; half: number; near: number; foot: number; isShort: boolean }> = ({ t, left, half, near, foot, isShort }) => {
  const { wind, tree, bale, vane, litter } = fieldAt(t);
  const right = left + half * 2;
  const k = isShort ? 1 : 0.62;
  const line = isShort ? near + (foot - near) * 0.63 : near + 66;
  const hill = (x: number) => line + 6 * Math.sin((x - left) / 74) * k - (isShort ? 5 : 2) * Math.sin((x - left) / 31);
  const [treeX, sockX, barnX] = isShort ? [left + 47, right - 60, 108] : [left + 150, right - 170, 40];
  const lean = tree * 62;
  // trunk: a rod fixed in the ground bends most at its thin top
  const trunk = (h: number) => ({ x: lean * (h / 60) ** 1.8, y: -h * (1 - tree * 0.14) });
  const top = trunk(60);
  const crown = [[-16, 2, 15], [15, 3, 15], [0, -12, 18], [-11, -14, 13], [13, -13, 13]].map(([x, y, r], i) => { const drag = tree * (i === 2 ? 20 : 12) + Math.sin(t * 0.27 + i * 2) * 2.2 * wind; return [top.x + x * (1 - tree * 0.12) + drag, top.y + y + tree * 5 + Math.sin(t * 0.24 + i) * 1.5 * wind, r] as const; });
  const flying = range(16).flatMap((i) => { const age = (t * 0.9 + i * 11.3) % 74; const g = gustAt(t - age * 0.3); return g > 0.3 && t > age ? [((big: number) => ellipse(treeX + (top.x + age * 4.2 * g + 8) * k, hill(treeX) - (62 - Math.sin(age * 0.16 + i) * 12 - age * 0.12 + pick(i, "tfl") * 18) * k, 2.9 * k * big, 1.7 * k * big))(Math.max(0, Math.min(1, (g - 0.3) * 7, age / 9, (74 - age) / 12)))] : []; });
  const sock = Math.atan2(1, 5.5 * wind * wind + 0.02); // hangs by its weight, lifted by the pressure of the wind
  const rings = range(6).map((i) => { const a = sock + Math.sin(t * 0.33 - i * 0.9) * 0.1 * i * 0.5 * wind; return { a, r: 7.5 - i * 0.75 }; });
  let [sx, sy] = [0, 0];
  const sockParts = rings.slice(0, 5).map(({ a, r }, i) => {
    const from = [sx, sy, a, r] as const;
    sx += Math.cos(a) * 9; sy += Math.sin(a) * 9;
    const next = rings[i + 1];
    const side = (x: number, y: number, b: number, w: number) => `${n1(x - Math.sin(b) * w)} ${n1(y + Math.cos(b) * w)}`;
    return `M${side(from[0], from[1], from[2], from[3])}L${side(sx, sy, next.a, next.r)}L${side(sx, sy, next.a, -next.r)}L${side(from[0], from[1], from[2], -from[3])}Z`;
  });
  const baleX = mix(left, right, 0.24) + bale * half * 0.86;
  const baleR = 15 * k;
  const arrow = Math.cos(vane);
  const fence = range(isShort ? 13 : 24).map((i) => { const x = left - 6 + i * (half * 2 + 12) / (isShort ? 12 : 23); return { x, y: hill(x), a: Math.sin(t * 0.3 + i) * 1.6 * wind + wind * 4 }; });
  const bend = (x: number) => wind * 15 + Math.sin(t * 0.17 - x * 0.055) * 4 * wind + Math.sin(t * 0.05 + x * 0.1) * 1.4;
  return (
    <g>
      {/* streaks of wind over the fields */}
      <path d={range(9).flatMap((i) => { const run = (t * 0.028 + pick(i, "twp")) % 1; const see = Math.sin(Math.PI * run) * wind; if (see < 0.15) return []; const x = mix(left - 60, right, run); const y = mix(near + 8, line - 8, pick(i, "twy")); const l = mix(26, 60, pick(i, "twl")) * k; return [`M${n1(x)} ${n1(y)}h${n1(l)}q${n1(9 * k)} 0 ${n1(9 * k)} ${n1(-6 * k)}t${n1(-8 * k)} ${n1(-4 * k)}`]; }).join("")} fill="none" stroke={AIRS.mid} strokeWidth="2" opacity="0.85" />
      <path d={`M${n1(left - 10)} ${n1(line - 6 * k)}Q${n1(left + half * 0.4)} ${n1(line - 34 * k)} ${n1(left + half * 0.95)} ${n1(line - 12 * k)}T${n1(right + 10)} ${n1(line - 22 * k)}V${n1(foot)}H${n1(left - 10)}Z`} fill="#BFE0A0" stroke={INK} strokeWidth="2" />
      <path d={range(isShort ? 9 : 16).map((i) => { const x = mix(left + 12, right - 12, pick(i, "tbx")); return `M${n1(x - 13)} ${n1(line - 5 * k)}q13 -4 26 0`; }).join("")} fill="none" stroke="#8FC274" strokeWidth="2" />
      {/* barn with a weather vane */}
      <g transform={`translate(${barnX} ${n1(hill(barnX) + 2)}) scale(${k})`} stroke={INK} strokeWidth="2.4">
        <path d="M-27 0V-25L-17 -40L0 -48L17 -40L27 -25V0Z" fill="#C2402F" /><path d="M0 -48L17 -40L27 -25V0H8V-44Z" fill="#8E2A22" stroke="none" opacity="0.55" />
        <path d="M-32 -23L-19 -43L0 -52L19 -43L32 -23" fill="none" strokeWidth="7" /><path d="M-32 -23L-19 -43L0 -52L19 -43L32 -23" fill="none" stroke="#E9EDF6" strokeWidth="3" />
        <path d="M-11 0V-19H11V0Z" fill="#fff" /><path d="M-9 -1L9 -18M-9 -18L9 -1M0 0V-19" strokeWidth="2" stroke="#C2402F" /><path d="M-11 0V-19H11V0" fill="none" />
        <circle cy="-31" r="5" fill="#FFE07A" strokeWidth="2" /><path d="M-5 -31H5M0 -36V-26" strokeWidth="1.3" />
        <path d="M0 -52V-70" strokeWidth="2.6" />
        <g transform={`translate(0 -70) scale(${(Math.sign(arrow) * Math.max(0.12, Math.abs(arrow))).toFixed(3)} 1)`}><path d="M-13 0H12" strokeWidth="2.8" /><path d="M10 -5L19 0L10 5Z" fill="#FFCB1F" strokeWidth="1.6" /><path d="M-10 0L-15 -6H-20L-16 0L-20 6H-15Z" fill="#FFCB1F" strokeWidth="1.6" /></g><circle cy="-70" r="2.600" fill="#FFCB1F" strokeWidth="1.4" />
      </g>
      {/* the tree */}
      <g transform={`translate(${n1(treeX)} ${n1(hill(treeX) + 2)}) scale(${k})`} stroke={INK} strokeWidth="2.4">
        <path d={`M-5 0L${range(7).map((i) => { const p = trunk(i * 10); return `${n1(p.x - 4 + i * 0.4)} ${n1(p.y)}`; }).join("L")}L${range(7).map((i) => { const p = trunk(60 - i * 10); return `${n1(p.x + 1.6 + i * 0.5)} ${n1(p.y)}`; }).join("L")}Z`} fill="#8A5A35" />
        <path d={crown.map(([x, y, r]) => ellipse(x, y, r)).join("")} fill="#3F8E45" strokeWidth="4.6" /><path d={crown.map(([x, y, r]) => ellipse(x, y, r)).join("")} fill="#3F8E45" stroke="none" />
        <path d={crown.map(([x, y, r]) => ellipse(x - r * 0.12, y - r * 0.16, r * 0.8)).join("")} fill="#62B053" stroke="none" /><path d={crown.map(([x, y, r]) => ellipse(x - r * 0.26, y - r * 0.34, r * 0.48, r * 0.42)).join("")} fill="#90CF68" stroke="none" />
      </g>
      {flying.length > 0 && <path d={flying.join("")} fill="#62B053" stroke={INK} strokeWidth="1.1" />}
      <g transform={`translate(${n1(sockX)} ${n1(hill(sockX) + 2)}) scale(${k})`} stroke={INK} strokeWidth="2.2">
        <g transform={`rotate(${n1(wind * 3)})`}><path d="M0 0V-78" strokeWidth="5.4" /><path d="M0 -1V-77" stroke="#C7D0E2" strokeWidth="2" />
          <g transform={`translate(0 -73) scale(1)`}>{sockParts.map((d, i) => <path key={i} d={d} fill={i % 2 ? "#fff" : "#E8343B"} strokeWidth="1.9" />)}<ellipse rx="2.600" ry="7.800" transform={`rotate(${n1((sock * 180) / Math.PI)})`} fill="#8E1F28" /></g>
          <circle cy="-80" r="3" fill="#FFCB1F" /></g>
      </g>
      <g stroke={INK} strokeWidth="1.8">
        {[13, 7].map((h) => <path key={h} d={fence.map(({ x, y, a }, i) => `${i ? "L" : "M"}${n1(x + a * h * 0.03)} ${n1(y - h * k)}`).join("")} fill="none" strokeWidth={4.6 * k} />)}
        {[13, 7].map((h) => <path key={h} d={fence.map(({ x, y, a }, i) => `${i ? "L" : "M"}${n1(x + a * h * 0.03)} ${n1(y - h * k)}`).join("")} fill="none" stroke="#E7C48F" strokeWidth={2 * k} />)}
        <path d={fence.map(({ x, y, a }) => { const [w, h] = [2.6 * k, 19 * k]; const dx = a * 0.25; return `M${n1(x - w)} ${n1(y + 2)}L${n1(x - w + dx)} ${n1(y - h)}h${n1(w * 2)}L${n1(x + w)} ${n1(y + 2)}Z`; }).join("")} fill="#D9A764" />
      </g>
      <path d={`M${n1(left - 10)} ${n1(line + 4)}${range(25).map((i) => { const x = left - 10 + (i / 24) * (half * 2 + 20); return `L${n1(x)} ${n1(hill(x))}`; }).join("")}V${n1(foot + (isShort ? SPARE : 0))}H${n1(left - 10)}Z`} fill="#83C65E" stroke={INK} strokeWidth="2.6" />
      <path d={range(3).map((row) => `M${range(isShort ? 13 : 30).map((i) => { const x = left - 10 + (i / (isShort ? 12 : 29)) * (half * 2 + 20); return `${n1(x)} ${n1(hill(x) + (13 + row * 14) * k + Math.sin(t * 0.3 * Math.sign(wind) - i * 1.1 + row) * 2.6 * wind)}`; }).join("L")}`).join("")} fill="none" stroke="#69AF4B" strokeWidth="2.2" />
      {/* the bale rolls: its turn is its way divided by its radius */}
      <g transform={`translate(${n1(baleX)} ${n1(hill(baleX) + 9 * k)})`} stroke={INK}>
        <ellipse cy={baleR * 0.95} rx={baleR * 1.1} ry={3 * k} fill={INK} stroke="none" opacity="0.22" />
        <g transform={`rotate(${n1((((bale * half * 0.86) / baleR) * 180) / Math.PI)}) scale(${baleR / 15})`}><circle r="15" fill="#F0C24B" strokeWidth="2.4" /><path d="M0 0a3 3 0 0 1 5 2a6 6 0 0 1 -10 3a8 8 0 0 1 3 -13a10.500 10.500 0 0 1 12 14" fill="none" stroke="#B9812A" strokeWidth="1.8" /><path d="M-14 4l-4 2M-6 -13l-2 -4M12 -8l4 -2M7 13l2 4" strokeWidth="1.4" /></g>
      </g>
      {litter.map(({ x, high, turn, face }, i) => { const px = 100 + x * half; const air = Math.min(1, high / 10); const wide = mix(1, Math.abs(Math.cos(face)) < 0.15 ? 0.15 : Math.cos(face), air); return <g key={i} transform={`translate(${n1(px)} ${n1(hill(px) + (15 + (i % 5) * 7) * k - high * k * 1.5)}) scale(1 ${mix(0.4, 1, air).toFixed(2)}) rotate(${n1(turn)}) scale(${(wide * 0.66 * mix(k, 1, 0.3)).toFixed(3)} ${(0.66 * mix(k, 1, 0.3)).toFixed(3)})`} stroke={INK} strokeWidth="2.4">{THINGS[i % 4 === 3 ? "envelope" : "sheet"]}</g>; })}
      <path d={bladesPath(100, foot + 5, isShort ? 40 : 96, half * 2 + 14, isShort ? 21 : 13, 3100, bend)} fill="#4E9E50" stroke={INK} strokeWidth="1.4" />
      {isShort && <path d={bladesPath(100, foot + 9, 44, half * 2 + 20, 13, 3300, bend)} fill="#7CC25A" stroke={INK} strokeWidth="1.3" />}
    </g>
  );
};
/** The object stands in the calm eye of a tornado: papers and furniture fly round it, the fields below feel the wind, then the storm dies and all of it falls. */
export const Tornado: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power: strength } = useSlowFx({ ...fx, duration }, 0.74);
  if (!isOn) return null;
  const { isShort, half, left, foot, near, ceiling } = roomOf(size, W, H);
  const base = Math.max(-2, ceiling + 39); // of the cloud
  const top = base - 14;
  const power = powerAt(t);
  const tip = tipAt(t);
  const pieces = piecesAt(t).slice(0, Math.round(PIECES * Math.min(1, strength) * (isLite ? 0.6 : 1))).sort((a, b) => a.deep - b.deep);
  const bands = range(isLite ? 9 : 17).map((i) => {
    const h = (pick(i, "tbh") * 0.4 + i / 17 + t * 0.0032) % 1;
    const start = turnAt(h, t) + i * 2.4;
    const see = Math.min(1, h * 9) * (1 - ramp(h, 0.84, 0.95)) * ramp(h, tip + 0.02, tip + 0.16);
    return { i, h, start, see, long: mix(2.6, 4.4, pick(i, "tbl")), thick: mix(2.6, 6.4, pick(i, "tbt")) * mix(0.8, 1.35, h) };
  }).filter(({ see }) => see > 0.03);
  const side = (s: number) => range(23).map((i) => { const h = mix(tip, 1, i / 22); const f = funnelAt(h, t, top); return `${n1(f.x + s * (f.r + Math.sin(h * 26 - t * 0.28 * s) * 2.2))} ${n1(f.y)}`; });
  const body = `M${side(-1).join("L")}L${side(1).reverse().join("L")}Z`;
  const isUp = tip < 0.97;
  // dust thrown up where the air races in along the ground
  const skirt = range(isLite ? 18 : 36).map((i) => { const a = turnAt(0, t) * 0.9 + ((i + pick(i, "tda") * 0.7) / (isLite ? 18 : 36)) * Math.PI * 2; const grown = power * mix(0.6, 1, pick(i, "tdg")) * (1 + 0.12 * Math.sin(t * 0.17 + i * 2)); const r = 92 + 13 * pick(i, "tdr") + Math.sin(t * 0.13 + i) * 4; return { isFront: Math.sin(a) > 0, x: 100 + Math.cos(a) * r, y: GROUND + 3 + Math.sin(a) * r * TILT - (3 + 7 * pick(i, "tdh")) * grown, r: (7 + 8 * pick(i, "tdz") ** 1.4) * grown }; }).filter(({ r }) => r > 0.8);
  const dust = (isFront: boolean) => { const mine = skirt.filter((p) => p.isFront === isFront); const all = (k: number, dx: number, dy: number) => mine.map(({ x, y, r }) => ellipse(x + r * dx, y + r * dy, r * k, r * k * 0.86)).join(""); return mine.length ? <g><path d={all(1, 0, 0)} fill={DUST.dark} stroke={INK} strokeWidth="3" /><path d={all(1, 0, 0)} fill={DUST.dark} /><path d={all(0.84, -0.06, -0.12)} fill={DUST.mid} /><path d={all(0.5, -0.2, -0.34)} fill={DUST.light} /></g> : null; };
  const calm = EASE.inOut(ramp(t, 142, 176));
  const tone = (a: string, b: string) => interpolateColors(calm, [0, 1], [a, b]);
  const cloudColors: CloudColors = { light: tone("#8C98B3", "#FFFFFF"), mid: tone("#66738F", "#E3ECFA"), dark: tone("#434F6C", "#B4C6E4"), line: INK };
  const come = grow(t, 0, 36);
  const shadow = (piece: Piece) => ellipse(piece.x, GROUND + 4 + piece.deep * TILT, Math.max(3, 10 - piece.high * 0.05), Math.max(0.8, 2.4 - piece.high * 0.015));
  const band = (isFront: boolean) => bands.map(({ i, h, start, see, long, thick }) => {
    // in front of the object the bands are thin veils, so it can always be seen
    const veil = isFront ? mix(0.62, 0.34, Math.sin(Math.PI * Math.min(1, h * 1.1))) : 1;
    const d = bandPath(t, top, h, start, long, thick * (isFront ? 0.72 : 1), isFront, 0.06, isFront ? 3 : 0);
    return d ? <path key={i} d={d} fill={isFront ? AIRS.pale : i % 3 ? AIRS.mid : AIRS.pale} stroke={INK} strokeWidth={isFront ? 1.5 : 1.7} opacity={(see * veil).toFixed(3)} /> : null;
  });
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="-20" x2="220" y1="0" y2="0"><stop offset="0" stopColor="#7D8AA8" stopOpacity="0.9" /><stop offset="0.3" stopColor="#B7C2D8" stopOpacity="0.7" /><stop offset="0.55" stopColor="#CDD6E6" stopOpacity="0.55" /><stop offset="1" stopColor="#5F6D8E" stopOpacity="0.95" /></linearGradient>
        </defs>
        {/* bare earth the object stands on */}
        <g opacity={soft(t, 0, 16)}>
          <path d={ellipse(100, 191, 170, 12.500)} fill="#8F6B42" stroke={INK} strokeWidth="2.4" />
          <path d={ellipse(100, 188, 168, 11)} fill="#DDBF8B" />
          <path d={range(3).map((i) => { const a = turnAt(0, t) + i * 2.1; const r = 122 + i * 14; return `M${n1(100 + Math.cos(a) * r)} ${n1(187 + Math.sin(a) * r * 0.066)}A${r} ${n1(r * 0.066)} 0 0 0 ${n1(100 + Math.cos(a - 1.5) * r)} ${n1(187 + Math.sin(a - 1.5) * r * 0.066)}`; }).join("")} fill="none" stroke="#B8935A" strokeWidth="2" />
          <ellipse cx="100" cy="186" rx="68" ry="5" fill={INK} opacity="0.24" />
          <path d={pieces.map(shadow).join("")} fill={INK} opacity="0.17" />
        </g>
        {isUp && <path d={body} fill={`url(#${id}b)`} opacity={1 - ramp(tip, 0.8, 0.97)} />}
        {isUp && <path d={`M${side(-1).join("L")}M${side(1).join("L")}`} fill="none" stroke={INK} strokeWidth="2.2" opacity={1 - ramp(tip, 0.8, 0.97)} />}
        {dust(false)}
        {isUp && <g>{band(false)}</g>}
        {pieces.filter(({ deep }) => deep < 0).map((piece, i) => <Thing key={i} piece={piece} grown={EASE.outBack(ramp(t, 2 + (i % 9), 14 + (i % 9)))} />)}
        <Cloud puffs={STORM_CLOUD} x={100 + Math.sin(t * 0.04) * 3} y={base} k={mix(0.55, 1, come) * mix(1, 0.86, calm)} colors={cloudColors} line={2.4} opacity={come} />
        <g opacity={soft(t, 0, 18)} transform={isShort ? `translate(0 ${n1((1 - grow(t, 2, 36)) * 170)})` : undefined}>
          <StormField t={t} left={left} half={half} near={near} foot={foot} isShort={isShort} />
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {isUp && <g>{band(true)}</g>}
        {pieces.filter(({ deep }) => deep >= 0).map((piece, i) => <Thing key={i} piece={piece} grown={EASE.outBack(ramp(t, 2 + (i % 9), 14 + (i % 9)))} />)}
        {dust(true)}
      </OnObject>
    </>
  );
};

/** Effects of pack 02: the sky. */
export const pack02 = { scene: {}, object: { aurora: [Aurora, 0], hailstorm: [Hailstorm, 0], rainbowArc: [RainbowArc, 0], sunriseGlow: [SunriseGlow, 0], tornado: [Tornado, 0] } } satisfies Pack;
