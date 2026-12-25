import React from "react";
import { AbsoluteFill, random } from "remotion";
import { TimeWarp } from "./clock";
import type { SceneZone } from "./textZone";
import { COLORS } from "./theme";
import { Grain } from "./VFX";

/**
 * The look of a scene (`"look"` in cues.json): what the colourist, the lamps and the glass in front of the camera do.
 * Everything here lies behind the words, or works on the drawing of the object itself; the background gradient, the brand
 * mark and the words keep their own colours. Light cannot be added to an almost white picture, so all light is tinted.
 */
export const LOOKS = ["grade", "rimLight", "anamorphic", "bokeh", "filmGrain", "lensFlare"] as const;
export type LookName = (typeof LOOKS)[number];
export const isLookName = (name: unknown): name is LookName => LOOKS.some((known) => known === name);

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };

/* ------------------------------------------------------------------ grade */
/** Colour moods (`"look_mood"`): where black, a quarter, the middle, three quarters and white go, for red, green and blue. */
const MOODS = {
  tealOrange: { r: "0.02 0.21 0.53 0.83 1", g: "0.11 0.29 0.51 0.75 0.965", b: "0.16 0.32 0.48 0.68 0.89", saturate: 1.04 },
  golden: { r: "0.09 0.33 0.61 0.86 1", g: "0.05 0.25 0.5 0.75 0.95", b: "0.06 0.2 0.42 0.62 0.8", saturate: 1.02 },
  blueHour: { r: "0.03 0.18 0.42 0.7 0.93", g: "0.07 0.25 0.5 0.75 0.97", b: "0.19 0.38 0.62 0.84 1", saturate: 0.94 },
} as const;
export type MoodName = keyof typeof MOODS;
export const isMoodName = (name: unknown): name is MoodName => typeof name === "string" && name in MOODS;
/** The grade as an SVG filter: shadows go one way, lights the other, the middle (the brand colours) nearly stays. */
export const GradeFilter: React.FC<{ id: string; mood: MoodName }> = ({ id, mood }) => {
  const { r, g, b, saturate } = MOODS[mood];
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      {/* a wide region: effects reach far out of the object's box and must not be cut off */}
      <filter id={id} x="-200%" y="-200%" width="500%" height="500%" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values={String(saturate)} />
        <feComponentTransfer>
          <feFuncR type="table" tableValues={r} />
          <feFuncG type="table" tableValues={g} />
          <feFuncB type="table" tableValues={b} />
        </feComponentTransfer>
      </filter>
    </svg>
  );
};

/* ------------------------------------------------------------------ the object's body and its rim light */
/**
 * Works on the outline the object really has. `turn`: the object gets a thick edge on the side it turns away from, so it is
 * a body and not a sheet of card. `rim`: a lamp behind it draws a bright line along the edge that looks at it, and a weak
 * cool one along the other side. `lamp` = where the lamp stands, in degrees (0 = right, 90 = above).
 */
export const BodyFilter: React.FC<{ id: string; size: number; turn?: { yaw: number; pitch: number }; lamp?: number }> = ({ id, size, turn, lamp }) => {
  const thick = size * 0.085;
  const [wx, wy] = turn ? [-thick * Math.sin((turn.yaw * Math.PI) / 180), thick * Math.sin((turn.pitch * Math.PI) / 180)] : [0, 0];
  const hasWall = Math.hypot(wx, wy) > 0.3;
  const a = ((lamp ?? 0) * Math.PI) / 180;
  const [lx, ly] = [Math.cos(a), -Math.sin(a)];
  const line = size * 0.015;
  const at = (k: number) => ({ dx: (lx * k).toFixed(2), dy: (ly * k).toFixed(2) });
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <filter id={id} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
        {/* the body only: the pale shadow on the ground is left out */}
        <feComponentTransfer in="SourceAlpha" result="body"><feFuncA type="linear" slope="1.28" intercept="-0.28" /></feComponentTransfer>
        {hasWall && (
          <>
            {/* only what is solid has a thick edge: glass and parts that fade in would show the dark wall through themselves */}
            <feComponentTransfer in="SourceAlpha" result="solid"><feFuncA type="linear" slope="7" intercept="-6" /></feComponentTransfer>
            {[1, 2, 4, 8].map((step, i) => (
              <React.Fragment key={step}>
                <feOffset in={i ? `wall${i}` : "solid"} dx={((wx * step) / 15).toFixed(2)} dy={((wy * step) / 15).toFixed(2)} result="moved" />
                <feMerge result={`wall${i + 1}`}><feMergeNode in={i ? `wall${i}` : "solid"} /><feMergeNode in="moved" /></feMerge>
              </React.Fragment>
            ))}
            <feFlood floodColor="#2C3A57" />
            <feComposite in2="wall4" operator="in" result="wall" />
          </>
        )}
        {lamp !== undefined && (
          <>
            {/* the glow in the air behind it */}
            <feGaussianBlur in="body" stdDeviation={(size * 0.022).toFixed(1)} />
            <feOffset {...at(size * 0.02)} result="air" />
            <feFlood floodColor="#FFB23E" floodOpacity="0.6" />
            <feComposite in2="air" operator="in" result="glow" />
            {/* warm light that wraps round the edge */}
            <feGaussianBlur in="body" stdDeviation={(size * 0.012).toFixed(1)} result="softBody" />
            <feOffset in="softBody" {...at(-size * 0.022)} result="inside" />
            <feComposite in="body" in2="inside" operator="out" result="wrap" />
            <feFlood floodColor="#FFC25A" floodOpacity="0.95" />
            <feComposite in2="wrap" operator="in" result="warm" />
            {/* the bright line itself */}
            <feOffset in="body" {...at(-line)} result="inner" />
            <feComposite in="body" in2="inner" operator="out" />
            <feGaussianBlur stdDeviation={(size * 0.0022).toFixed(2)} result="edge" />
            <feFlood floodColor="#FFF6DC" />
            <feComposite in2="edge" operator="in" result="white" />
            {/* the cool lamp on the other side */}
            <feOffset in="body" {...at(line * 0.7)} result="other" />
            <feComposite in="body" in2="other" operator="out" result="back" />
            <feFlood floodColor="#8FBBFF" floodOpacity="0.8" />
            <feComposite in2="back" operator="in" result="cool" />
          </>
        )}
        <feMerge>
          {lamp !== undefined && <feMergeNode in="glow" />}
          {hasWall && <feMergeNode in="wall" />}
          <feMergeNode in="SourceGraphic" />
          {lamp !== undefined && <feMergeNode in="cool" />}
          {lamp !== undefined && <feMergeNode in="warm" />}
          {lamp !== undefined && <feMergeNode in="white" />}
        </feMerge>
      </filter>
    </svg>
  );
};

/* ------------------------------------------------------------------ light behind the scene */
type Behind = {
  id: string;
  time: number; // ticks of the video, so the lights go on wandering through a cut
  seen: number; // 0 to 1: they come in softly
  width: number;
  height: number;
  zone: SceneZone;
  view: { x: number; y: number; scale: number }; // what the camera does to the far depth, px
};
const LIGHTS = ["#FFC15A", "#7FB0FF", "#FF9F6B", "#B7A6FF", "#7FD3B0"];

/** Round (or, behind an anamorphic lens, tall oval) lights far behind, out of focus: an even disc with a slightly brighter rim. */
export const Bokeh: React.FC<Behind & { isOval?: boolean; count?: number }> = ({ id, time, seen, width, height, zone, view, isOval = false, count = 16 }) => {
  const u = Math.min(width, height) / 1080;
  const middle = zone.object.x + zone.object.size / 2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: seen }}>
      <svg width={width} height={height} style={{ position: "absolute" }}>
        <defs>
          {LIGHTS.map((color, i) => (
            <radialGradient key={color} id={`${id}-light-${i}`}>
              <stop offset="0" stopColor={color} stopOpacity="0.62" />
              <stop offset="0.72" stopColor={color} stopOpacity="0.74" />
              <stop offset="0.86" stopColor={color} stopOpacity="1" />
              <stop offset="0.93" stopColor={color} stopOpacity="0.55" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        {Array.from({ length: count }, (_, i) => {
          const pick = (what: string) => random(`bokeh-${isOval ? "oval" : "round"}-${i}-${what}`);
          const far = pick("far"); // 0 = the nearest of the far lights
          // spread evenly over the picture, a little by chance
          const [col, row] = [(i * 0.618034 + 0.17) % 1, (i + 0.5 + (pick("y") - 0.5) * 0.8) / count];
          const drift = 26 * u;
          const x = mix(-0.04, 1.04, col) * width + Math.sin(time / mix(170, 300, pick("a")) + i) * drift + view.x * mix(1.25, 0.6, far);
          const y = mix(0.03, 0.97, row) * height + Math.cos(time / mix(190, 330, pick("b")) + i * 2) * drift * 0.8 + view.y * mix(1.25, 0.6, far);
          const r = mix(118, 46, far) * u * mix(0.75, 1.2, pick("r")) * (1 + (view.scale - 1) * 0.8);
          // pale where words stand in front of it, and round the brand mark
          const gap = Math.max(Math.abs(x - middle) - zone.text.half - r, zone.text.top - r - y, y - zone.text.bottom - r);
          const isMark = Math.min(Math.abs(y - 228 * u) - 40 * u - r, 0) < 0 && height > width;
          const calm = (0.45 + 0.55 * smooth(gap / (60 * u))) * (isMark ? 0.6 : 1);
          const breath = 0.86 + 0.14 * Math.sin(time / mix(60, 110, pick("t")) + i * 3);
          return <ellipse key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} rx={(r * (isOval ? 0.62 : 1)).toFixed(2)} ry={(r * (isOval ? 1.32 : 1)).toFixed(2)} fill={`url(#${id}-light-${i % LIGHTS.length})`} opacity={(mix(0.42, 0.26, far) * calm * breath).toFixed(3)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** A long thin line of light: brightest in the middle, gone long before its ends. */
const Streak: React.FC<{ x: number; y: number; long: number; thick: number; color: string; core?: string; opacity: number }> = ({ x, y, long, thick, color, core = "#FFFFFF", opacity }) => (
  <>
    <div style={{ position: "absolute", left: x - long / 2, top: y - thick * 5, width: long, height: thick * 10, background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: opacity * 0.55 }} />
    <div style={{ position: "absolute", left: x - long / 2, top: y - thick, width: long, height: thick * 2, background: `radial-gradient(closest-side, ${color} 0%, ${color} 30%, transparent 100%)`, opacity }} />
    <div style={{ position: "absolute", left: x - long * 0.21, top: y - thick * 0.45, width: long * 0.42, height: thick * 0.9, background: `radial-gradient(closest-side, ${core} 0%, ${core} 35%, transparent 100%)`, opacity }} />
  </>
);

/** Anamorphic glass: two blue lines of light behind the object, and tall oval bokeh. They swell slowly and pass with the camera. */
export const Anamorphic: React.FC<Behind> = (p) => {
  const { time, seen, width, height, zone, view } = p;
  const u = Math.min(width, height) / 1080;
  const { x, y, size } = zone.object;
  const lights = [
    { at: 0.3, across: 0.16, long: 2.1, thick: 7, strong: 0.95, slow: 210 },
    { at: 0.76, across: -0.3, long: 1.5, thick: 4.5, strong: 0.7, slow: 270 },
  ];
  return (
    <>
      <Bokeh {...p} isOval count={11} />
      <AbsoluteFill style={{ pointerEvents: "none", opacity: seen, overflow: "hidden" }}>
        {lights.map((l, i) => (
          <Streak
            key={l.at}
            x={x + size * (0.5 + l.across) + view.x * 1.5 + Math.sin(time / l.slow + i * 2.4) * 120 * u}
            y={y + size * l.at + view.y * 0.7 + Math.cos(time / (l.slow * 1.2) + i) * 12 * u}
            long={width * l.long}
            thick={l.thick * u}
            color={i ? COLORS.blueLight : COLORS.blue}
            opacity={l.strong * (0.82 + 0.18 * Math.sin(time / 47 + i * 2))}
          />
        ))}
      </AbsoluteFill>
    </>
  );
};

/** One lamp at the edge of the picture shines into the lens: a soft star, one streak, and its pale ghosts on the line through the middle. */
export const LensFlare: React.FC<Behind> = ({ time, seen, width, height, zone, view }) => {
  const u = Math.min(width, height) / 1080;
  const { x, y, size } = zone.object;
  const [mx, my] = [x + size / 2, y + size / 2];
  // it wanders along a flat arc beside the object, and further when the camera moves
  const way = Math.sin(time / 230 - 0.9);
  const [fx, fy] = [mx + size * 0.62 * way - size * 0.1 + view.x * 1.8, y + size * 0.1 + Math.cos(time / 230 - 0.9) * size * 0.07 + view.y];
  const disc = (k: number, r: number, color: string, opacity: number, isRing = false) => {
    const [cx, cy] = [mx + (mx - fx) * k, my + (my - fy) * k];
    return <div key={k} style={{ position: "absolute", left: cx - r * u, top: cy - r * u, width: 2 * r * u, height: 2 * r * u, borderRadius: "50%", opacity, background: isRing ? `radial-gradient(closest-side, transparent 58%, ${color} 84%, transparent 100%)` : `radial-gradient(closest-side, ${color} 0%, ${color} 62%, transparent 100%)` }} />;
  };
  const glow = 0.9 + 0.1 * Math.sin(time / 53);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: seen, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: fx - 330 * u, top: fy - 330 * u, width: 660 * u, height: 660 * u, background: "radial-gradient(closest-side, rgba(255,186,73,0.8), rgba(255,170,80,0.32) 38%, rgba(255,170,80,0.09) 68%, transparent)", opacity: glow }} />
      <Streak x={fx} y={fy} long={width * 1.9} thick={6 * u} color="#FFA63D" core="#FFFDF4" opacity={0.85 * glow} />
      {disc(0.35, 34, "#7FB0FF", 0.3)}
      {disc(0.8, 74, "#FFB45E", 0.2)}
      {disc(1.25, 128, "#8FC7FF", 0.34, true)}
      {disc(1.7, 52, "#9BE0BE", 0.26)}
    </AbsoluteFill>
  );
};

const GRAIN_HOLD = 3; // `Grain` lays out a new pattern every three ticks
/** Fine film grain that lives: two sheets take turns and melt into each other, so at 60 fps it moves and never flickers. */
export const FilmGrain: React.FC<{ time: number; seen: number }> = ({ time, seen }) => {
  const turn = Math.sin((Math.PI * ((((time % GRAIN_HOLD) + GRAIN_HOLD) % GRAIN_HOLD) / GRAIN_HOLD))) ** 2;
  return (
    <>
      <AbsoluteFill style={{ opacity: seen * Math.sqrt(turn) }}><TimeWarp warp={() => 3000 + time}><Grain intensity={2.3} /></TimeWarp></AbsoluteFill>
      <AbsoluteFill style={{ opacity: seen * Math.sqrt(1 - turn) }}><TimeWarp warp={() => 9000 + time + GRAIN_HOLD / 2}><Grain intensity={2.3} /></TimeWarp></AbsoluteFill>
    </>
  );
};
