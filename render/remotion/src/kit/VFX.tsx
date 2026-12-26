import { useKitConfig, useKitFrame } from "./clock";
import { CameraMotionBlur, Trail } from "@remotion/motion-blur";
import { noise2D, noise3D } from "@remotion/noise";
import React, { createContext, useContext, useLayoutEffect, useState } from "react";
import { AbsoluteFill, interpolate, random, useDelayRender } from "remotion";
import { clamp, EASE, swell } from "./motion";
import { MORE_DRAWERS, type MoreParticles } from "./particleDrawings";
import { clearOfWords, flight, keepIn, liftOf, type ParticleScene, slowAge, softAbs } from "./particleTools";
import type { SceneZone } from "./textZone";
import { COLORS } from "./theme";
import { softBlur } from "./softBlur";

/**
 * VFX pack, made in code only: no footage, no overlays.
 *  MotionTrail   — motion blur or a speed trail for one fast object
 *  Particles     — coins, confetti, rain, snow, dust, paper; seeded, with real gravity and air drag
 *  Glow, LensStreak, Shine — light behind an object, across a reveal, over a card
 *  CameraShake, HandheldDrift, DepthBlur — what a real camera does
 *  Grain, Vignette — the film look, behind the content
 *  Shockwave, ImpactFlash — something landed
 *
 * Every effect takes `start` (frame of the scene), `intensity` (1 = as designed, 0 = off) and `lite` (the cheap version;
 * also switched on for a whole video by `<VfxLite.Provider value>`). Rules: put particles, glows, streaks and flashes
 * BEFORE the text in the page, so they lie behind it; never wrap text in MotionTrail or DepthBlur; one flash or shake
 * per second at most. The kit's background is almost white, and light cannot be added to white: glow and flares are
 * tinted colour in normal blending.
 */
export type VfxProps = { start?: number; intensity?: number; lite?: boolean };
export const VfxLite = createContext(false);
export const useLite = (lite?: boolean) => {
  const isLiteVideo = useContext(VfxLite);
  return lite ?? isLiteVideo;
};

const INK = "#0C1628";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rgba = (hex: string, alpha: number) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${alpha.toFixed(3)})`;
const cover: React.CSSProperties = { pointerEvents: "none" };
/** Middle of the parent, for effects that sit behind an object. */
const centred = (width: number, height: number): React.CSSProperties => ({ position: "absolute", left: "50%", top: "50%", width, height, marginLeft: -width / 2, marginTop: -height / 2, pointerEvents: "none" });

/* ------------------------------------------------------------------ MotionTrail */
/**
 * Motion blur for ONE fast object (never text). `blur` = what a camera with a 180° shutter records; `trail` = older
 * positions stay behind it, the comic way of showing speed. The object inside has to read the frame itself
 * (`useKitFrame`), or every copy shows the same moment. It is drawn `samples` + 1 times, so it only works between
 * `start` and `start + duration`: choose both at moments when the object stands still. `lite` draws it once.
 */
export const MotionTrail: React.FC<VfxProps & { duration?: number; samples?: number; kind?: "blur" | "trail"; width: number; height: number; children: React.ReactNode }> = ({
  start = 0,
  duration = 24,
  samples = 5,
  kind = "blur",
  intensity = 1,
  lite,
  width,
  height,
  children,
}) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  const isOn = !isLite && intensity > 0 && frame >= start && frame < start + duration;
  return (
    <div style={{ position: "relative", width, height, flexShrink: 0 }}>
      {!isOn ? (
        <AbsoluteFill>{children}</AbsoluteFill>
      ) : kind === "blur" ? (
        <CameraMotionBlur samples={samples} shutterAngle={Math.min(360, 324 * intensity)}>
          <AbsoluteFill>{children}</AbsoluteFill>
        </CameraMotionBlur>
      ) : (
        <Trail layers={samples} lagInFrames={1} trailOpacity={Math.min(0.6, 0.35 * intensity)}>
          <AbsoluteFill>{children}</AbsoluteFill>
        </Trail>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ Particles */
export type ParticlePreset = "coins" | "confetti" | "rain" | "snow" | "dust" | "paper" | MoreParticles;
type Body = {
  count: number;
  life: number; // frames one piece lives; for the endless ones the frames the whole effect lasts by default
  isLoop?: boolean; // falls through the picture again and again
};
/** Speeds are px per frame on a 1080 px wide picture; the physics behind them is written at each drawing below. */
export const PARTICLES: ParticlePreset[] = ["coins", "confetti", "rain", "snow", "dust", "paper", "leaves", "petals", "hearts", "notes", "balloons", "bubbles", "stars", "sparks"];
const BODIES: Record<ParticlePreset, Body> = {
  coins: { count: 16, life: 230 },
  confetti: { count: 70, life: 140 },
  paper: { count: 9, life: 150 },
  rain: { count: 80, life: 90, isLoop: true },
  snow: { count: 56, life: 120, isLoop: true },
  dust: { count: 26, life: 120, isLoop: true },
  leaves: { count: 16, life: 120, isLoop: true },
  petals: { count: 34, life: 120, isLoop: true },
  bubbles: { count: 22, life: 120, isLoop: true },
  stars: { count: 24, life: 120, isLoop: true },
  hearts: { count: 14, life: 185 },
  notes: { count: 11, life: 150 },
  balloons: { count: 8, life: 200 },
  sparks: { count: 84, life: 100 },
};
const GRAVITY = 3.27; // 9.81 m/s² at 300 px per metre and 30 frames a second
const CONFETTI = [COLORS.blue, COLORS.yellow, COLORS.flagRed, COLORS.green, COLORS.ink];
const CONFETTI_BACK = [COLORS.blueDeep, "#E0A211", "#A8141A", "#17804A", "#3A3A3A"];

type ParticlesProps = VfxProps & {
  preset: ParticlePreset;
  duration?: number; // frames until everything is gone
  count?: number;
  seed?: string;
  /** Where bursts (coins, confetti, paper) start, as parts of the frame. */
  origin?: { x: number; y: number };
  zone?: SceneZone; // where the words stand: nothing is seen in front of or behind them
};
export const Particles: React.FC<ParticlesProps> = ({ preset, start = 0, duration, count, seed = "fx", origin = { x: 0.5, y: 0.42 }, zone, intensity = 1, lite }) => {
  const frame = useKitFrame();
  const { width: W, height: H } = useKitConfig();
  const isLite = useLite(lite);
  const body = BODIES[preset];
  const lasts = duration ?? body.life;
  const t = frame - start;
  if (t < 0 || t >= lasts || intensity <= 0) return null;
  const u = Math.min(W, H) / 1080;
  const wide = W > H ? 1.5 : 1; // a wider picture needs more pieces for the same density
  const n = Math.round((count ?? body.count * (body.isLoop ? wide : 1)) * Math.min(2, intensity) * (isLite ? 0.5 : 1));
  const pick = (i: number, what: string) => random(`${seed}-${preset}-${i}-${what}`);
  // everything fades at the end, so nothing disappears at once
  const gone = interpolate(t, [lasts - Math.min(lasts * 0.38, 54), lasts], [1, 0], { ...clamp, easing: EASE.camera }) * interpolate(t, [0, body.isLoop ? 30 : 8], [0, 1], { ...clamp, easing: EASE.camera });
  const draw = DRAWERS[preset];
  return (
    <AbsoluteFill style={{ ...cover, ...clearOfWords(W, H, zone) }}>
      <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity: gone }}>
        {draw({ n, t, u, W, H, pick, x0: origin.x * W, y0: origin.y * H })}
      </svg>
    </AbsoluteFill>
  );
};
const ROLL = 34; // ticks of its own clock a coin rolls
const DRAWERS: Record<ParticlePreset, (s: ParticleScene) => React.ReactNode> = {
  ...MORE_DRAWERS,
  // Coins are heavy: free fall beside the words, then each one rolls along the lower edge to a place of its own and lies down.
  // Shown at 0.62 of real time, so the eye can follow each of them.
  coins: (scene) => {
    const { n, t, u, W, H, pick, x0, y0 } = scene;
    const lift = Math.sqrt(liftOf(scene, 296));
    return range(n).map((i) => {
      const age = slowAge(t - pick(i, "born") * 12, 0.62);
      if (age <= 0) return null;
      const size = mix(29, 44, pick(i, "size")) * u;
      const floor = H - 22 * u - size * 1.2; // the lower edge of the picture; every coin lies whole inside it
      const up = -mix(26, 44, pick(i, "up")) * u * lift;
      // out to both sides, so they come down beside the text and not behind the middle of it
      const way = i % 2 ? 1 : -1;
      const side = way * mix(8, 17, pick(i, "side")) * u * (W > H ? 1.6 : 1);
      const g = GRAVITY * u;
      const [from, fall] = [x0 + (pick(i, "x") - 0.5) * 60 * u, Math.max(0, floor - y0)];
      const lands = (-up + Math.sqrt(up * up + 2 * g * fall)) / g;
      const since = age - lands; // on the ground
      const hop = (2 * (up + g * lands) * 0.16) / g;
      const landX = keepIn(from + side * lands, size * 1.25, W);
      const goal = W / 2 + way * W * (0.05 + 0.39 * (((Math.floor(i / 2) * 5) % 8) + 0.5) / 8);
      const rolled = (goal - landX) * EASE.camera(Math.min(1, Math.max(0, since) / ROLL));
      const x = since < 0 ? keepIn(from + side * age, size * 1.25, W) : landX + rolled;
      const y = since < 0 ? y0 + up * age + (g * age * age) / 2 : floor - Math.max(0, (g * since * (hop - since)) / 2);
      const near = Math.min(1, age / lands);
      const face = Math.cos((1 - near) ** 1.3 * Math.round(mix(3, 6, pick(i, "spin"))) * Math.PI);
      const flat = mix(1, 0.34, EASE.camera(Math.min(1, Math.max(0, since - ROLL + 9) / 15)));
      const turn = ((rolled / size) * 180) / Math.PI;
      const w = softAbs(face, 0.17) * Math.min(1, age / 2);
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${(y + size * (1 - flat)).toFixed(2)}) rotate(${((pick(i, "tilt") - 0.5) * 70 * (1 - EASE.camera(near))).toFixed(2)}) scale(${size.toFixed(2)})`}>
          <ellipse cx={0.12 * ((flat - 0.34) / 0.66)} cy={0.16 * ((1 - flat) / 0.66)} rx={w} ry={flat} fill="#B97F12" stroke={INK} strokeWidth="0.13" />
          <ellipse rx={w} ry={flat} fill={COLORS.yellow} stroke={INK} strokeWidth="0.13" />
          {w > 0.4 && (
            <g transform={`scale(${w.toFixed(3)} ${flat.toFixed(3)}) rotate(${turn.toFixed(2)})`}>
              <circle r="0.74" fill="none" stroke="#D99A1B" strokeWidth="0.1" />
              <path d="M0.34 -0.36 A0.46 0.46 0 1 0 0.34 0.36 M-0.6 -0.1 H0.1 M-0.6 0.13 H0.06" fill="none" stroke={INK} strokeWidth="0.15" strokeLinecap="round" />
            </g>
          )}
        </g>
      );
    });
  },
  // Paper strips tumble round their long side at about 5 turns a second, filmed at 0.6 of the speed, and glide sideways while they sink.
  confetti: (scene) => {
    const { n, t, u, W, pick, x0, y0 } = scene;
    const lift = liftOf(scene, 700);
    return range(n).map((i) => {
      const age = slowAge(t - pick(i, "born") * 12, 0.6);
      if (age <= 0) return null;
      const a = mix(-165, -15, pick(i, "dir")) * (Math.PI / 180);
      const speed = mix(34, 92, pick(i, "speed")) * u;
      const at = flight(age, Math.cos(a) * speed, Math.sin(a) * speed * 1.15 * lift, mix(6, 11, pick(i, "fall")) * u, mix(6, 9, pick(i, "slow")), (pick(i, "wind") - 0.5) * 5 * u);
      const tumble = Math.cos(age * mix(0.25, 0.5, pick(i, "spin")) + pick(i, "phase") * 6);
      const c = i % CONFETTI.length;
      const [w, h] = [mix(26, 42, pick(i, "w")) * u, mix(15, 22, pick(i, "h")) * u];
      return <rect key={i} x={-w / 2} y={-h / 2} width={w} height={h} fill={tumble > 0 ? CONFETTI[c] : CONFETTI_BACK[c]} transform={`translate(${keepIn(x0 + at.x, 24 * u, W).toFixed(2)} ${(y0 + at.y).toFixed(2)}) rotate(${(pick(i, "turn") * 180 + age * (pick(i, "yaw") - 0.5) * 8).toFixed(2)}) scale(${Math.min(1, age / 2).toFixed(3)} ${(softAbs(tumble, 0.12) * Math.min(1, age / 2)).toFixed(3)})`} />;
    });
  },
  // Office paper sinks at 1.1 m/s; it swings from side to side and is slowest where it turns round.
  paper: (scene) => {
    const { n, t, u, W, pick, x0, y0 } = scene;
    const lift = liftOf(scene, 640);
    return range(n).map((i) => {
      const age = slowAge(t - pick(i, "born") * 18, 0.55);
      if (age <= 0) return null;
      const a = mix(-150, -30, pick(i, "dir")) * (Math.PI / 180);
      const speed = mix(50, 95, pick(i, "speed")) * u;
      const at = flight(age, Math.cos(a) * speed, Math.sin(a) * speed * lift, 11 * u, 8);
      const swing = (age / 35) * Math.PI * 2 + pick(i, "phase") * 6;
      const settled = 1 - Math.exp(-age / 14); // it only starts to swing when the throw is over
      const x = keepIn(x0 + at.x + Math.sin(swing) * W * 0.06 * settled, 105 * u, W);
      const y = y0 + at.y - Math.cos(swing * 2) * 9 * u * settled;
      const k = mix(0.8, 1.15, pick(i, "size")) * u;
      const tilt = Math.cos(swing) * 24 * settled + (pick(i, "turn") - 0.5) * 50;
      const lean = mix(1, 0.72 + 0.28 * softAbs(Math.cos(swing)), settled) * Math.min(1, age / 3);
      return (
        <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tilt.toFixed(2)}) scale(${k.toFixed(3)} ${(k * lean).toFixed(3)})`} strokeLinejoin="round" strokeLinecap="round">
          <path d="M-52 -74 H30 L52 -52 V74 H-52 Z" fill="#fff" stroke={INK} strokeWidth="5" />
          <path d="M30 -74 V-52 H52 Z" fill="#DDE3EE" stroke={INK} strokeWidth="5" />
          <path d="M-34 -50 H8" stroke={[COLORS.blue, COLORS.flagRed, COLORS.green][i % 3]} strokeWidth="9" />
          <path d="M-34 -24 H34 M-34 -6 H34 M-34 12 H18" stroke="#B9C3D6" strokeWidth="6" />
          <path d="M-32 48 q9 -20 16 0 t16 -4 t18 0" fill="none" stroke={COLORS.blue} strokeWidth="4.5" />
        </g>
      );
    });
  },
  // Drops of 2 to 3 mm fall at 7 to 8 m/s; the streak is the way they make while the shutter is open. Filmed at a third of the speed.
  rain: ({ n, t, u, W, H, pick }) => {
    const slant = 0.17;
    const layer = (isNear: boolean) =>
      range(n)
        .filter((i) => (i % 3 === 0) === isNear)
        .map((i) => {
          const v = mix(20, 26, pick(i, "v")) * u * (isNear ? 1.45 : 1);
          const long = v * 1.6;
          const way = pick(i, "y") * (H + 200) + v * t;
          const round = Math.floor(way / (H + 200));
          const y = (way % (H + 200)) - 100;
          const x = pick(i + round * 1000, "x") * W * 1.2 - W * 0.1 - y * slant;
          return `M${x.toFixed(2)} ${y.toFixed(2)}l${(-long * slant).toFixed(2)} ${long.toFixed(2)}`;
        })
        .join("");
    return (
      <g fill="none" stroke={COLORS.blue} strokeLinecap="round">
        <path d={layer(false)} strokeWidth={4 * u} opacity="0.34" />
        <path d={layer(true)} strokeWidth={6.5 * u} opacity="0.46" />
      </g>
    );
  },
  // Flakes sink at 0.4 to 1.2 m/s and sway; near ones are larger and faster.
  snow: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const near = pick(i, "near");
      const v = mix(2.2, 6.4, near) * u;
      const r = mix(5, 15, near * near) * u;
      const way = pick(i, "y") * (H + 80) + v * t;
      const round = Math.floor(way / (H + 80));
      const y = (way % (H + 80)) - 40;
      const x = pick(i + round * 1000, "x") * W + Math.sin((t / mix(100, 180, pick(i, "period"))) * Math.PI * 2 + i) * mix(18, 48, near) * u;
      return <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={r} fill="#fff" stroke={COLORS.blueLight} strokeWidth={2.4 * u} opacity={mix(0.65, 1, near)} />;
    }),
  // Dust hangs in the air and drifts on it; it comes and goes in the light.
  dust: ({ n, t, u, W, H, pick }) =>
    range(n).map((i) => {
      const x = pick(i, "x") * W + noise2D(`dx${i}`, t / 130, 0) * 90 * u;
      const y = pick(i, "y") * H - t * mix(0.2, 0.9, pick(i, "rise")) * u + noise2D(`dy${i}`, t / 130, 3) * 70 * u;
      const seen = 0.5 + 0.5 * Math.sin((t / mix(90, 140, pick(i, "breath"))) * Math.PI * 2 + i * 1.7);
      return <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={mix(4, 10, pick(i, "r")) * u} fill="#B98A2E" opacity={(0.16 + 0.4 * seen).toFixed(3)} />;
    }),
};

/* ------------------------------------------------------------------ light */
/** A soft bloom behind a hero object: put it before the object inside the same box. */
export const Glow: React.FC<VfxProps & { size?: number; color?: string }> = ({ start = 0, size = 600, color = COLORS.yellow, intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  if (frame < start || intensity <= 0) return null;
  const grow = interpolate(frame, [start, start + 45], [0, 1], { ...clamp, easing: EASE.out });
  const breath = isLite ? 1 : 1 + Math.sin(((frame - start) / 105) * Math.PI * 2) * 0.04;
  const a = Math.min(0.7, 0.45 * intensity) * grow;
  // the fall-off of light: a bell curve, so there is no edge to see
  return <div style={{ ...centred(size, size), zIndex: -1, scale: String((0.7 + 0.3 * grow) * breath), background: `radial-gradient(closest-side, ${rgba(color, a)} 0%, ${rgba(color, a * 0.75)} 25%, ${rgba(color, a * 0.32)} 50%, ${rgba(color, a * 0.08)} 75%, ${rgba(color, 0)} 100%)` }} />;
};

/** The thin horizontal flare of a cinema lens, once, when something is revealed. Behind the object, like Glow. */
export const LensStreak: React.FC<VfxProps & { width?: number; color?: string }> = ({ start = 0, width = 1000, color = COLORS.blueLight, intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  const t = frame - start;
  const lasts = 54;
  if (t < 0 || t > lasts || intensity <= 0) return null;
  const long = interpolate(t, [0, lasts], [0.35, 1], { ...clamp, easing: EASE.out });
  const a = swell(t / lasts) * Math.min(1, intensity);
  const bar = (w: number, h: number, alpha: number) => <div style={{ ...centred(w, h), borderRadius: "50%", background: `radial-gradient(closest-side, ${rgba(color, alpha * a)}, ${rgba(color, 0)})`, scale: `${long} 1` }} />;
  return (
    <div style={{ ...centred(0, 0), zIndex: -1 }}>
      {!isLite && bar(width, width * 0.11, 0.42)}
      {bar(width * 0.86, width * 0.018, 0.95)}
      {!isLite && bar(width * 0.3, width * 0.05, 0.6)}
    </div>
  );
};

/** At this strength white over ink text still has a contrast of 4.8 : 1, so words stay readable while it passes. */
const SHINE_MAX = 0.4;
/** A glint that crosses a card or badge. Put it last inside the card; `radius` = the card's corner radius. */
export const Shine: React.FC<VfxProps & { duration?: number; repeatEvery?: number; radius?: number; color?: string }> = ({ start = 0, duration = 48, repeatEvery, radius = 0, color = "#FFFFFF", intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  // never more than one glint in four seconds
  const t = repeatEvery ? (frame - start) % Math.max(120, repeatEvery) : frame - start;
  if (frame < start || t > duration || intensity <= 0) return null;
  const x = mix(-22, 122, EASE.inOut(t / duration));
  const a = Math.min(SHINE_MAX, 0.36 * intensity);
  const soft = isLite ? "" : `${rgba(color, a * 0.45)} ${x - 3}%,`;
  return <AbsoluteFill style={{ ...cover, borderRadius: radius, overflow: "hidden", background: `linear-gradient(105deg, ${rgba(color, 0)} ${x - 10}%, ${soft} ${rgba(color, a)} ${x - 2}%, ${rgba(color, a)} ${x + 2}%, ${rgba(color, 0)} ${x + 10}%)` }} />;
};

/* ------------------------------------------------------------------ camera */
const SHAKE_FRAMES = 30;
/**
 * Offset of a camera when something heavy lands: one soft nod in the direction of the weight and back, a second long. It
 * does not swing or tremble, so words stay readable all the time.
 * `direction` = where the blow comes to rest, in degrees (90 = downwards, a stamp).
 */
export const getShake = (t: number, amplitude: number, direction = 90) => {
  if (t < 0 || t >= SHAKE_FRAMES) return { x: 0, y: 0, turn: 0 };
  // down in a third of the time, back in the rest
  const k = t / SHAKE_FRAMES;
  const swing = swell(k ** 0.7) * amplitude;
  const a = (direction * Math.PI) / 180;
  return { x: Math.cos(a) * swing, y: Math.sin(a) * swing, turn: 0.08 * swell(k ** 0.7) };
};
/** Everything inside gives way softly when something heavy lands at `start`. Sharp: nothing is blurred. */
export const CameraShake: React.FC<VfxProps & { direction?: number; children: React.ReactNode }> = ({ start = 0, direction = 90, intensity = 1, lite, children }) => {
  const frame = useKitFrame();
  const { width, height } = useKitConfig();
  const isLite = useLite(lite);
  const s = getShake(frame - start, Math.min(width, height) * 0.006 * Math.min(2, intensity) * (isLite ? 0.5 : 1), direction);
  const isStill = s.x === 0 && s.y === 0;
  return <AbsoluteFill style={isStill ? undefined : { transform: `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px) rotate(${isLite ? 0 : s.turn.toFixed(4)}deg)` }}>{children}</AbsoluteFill>;
};

/** A camera held by a calm hand: slow sway and some breathing, no tremor. Instead of `Camera`'s own drift. */
export const HandheldDrift: React.FC<VfxProps & { seed?: string; children: React.ReactNode }> = ({ start = 0, seed = "hand", intensity = 1, lite, children }) => {
  const frame = useKitFrame();
  const { width, height, fps } = useKitConfig();
  const isLite = useLite(lite);
  const u = (Math.min(width, height) / 1080) * intensity * interpolate(frame - start, [0, 40], [0, 1], { ...clamp, easing: EASE.inOut });
  // the faster a movement of the hand, the smaller it is
  const sway = (axis: string) => [[0.22, 9], ...(isLite ? [] : [[0.7, 2]])].reduce((sum, [hz, px], i) => sum + noise2D(`${seed}${axis}${i}`, (frame * hz) / fps, i) * px, 0) * u;
  return <AbsoluteFill style={u > 0 ? { transform: `translate(${sway("x").toFixed(2)}px, ${sway("y").toFixed(2)}px) rotate(${(noise2D(`${seed}r`, (frame * 0.3) / fps, 9) * 0.16 * u).toFixed(3)}deg)` } : undefined}>{children}</AbsoluteFill>;
};

/**
 * Lets a BACK layer go out of focus and pale, as things far away look, so the object in front of it stands out and text
 * over it stays readable. Only for layers without text of their own. `lite` only pales it.
 */
export const DepthBlur: React.FC<VfxProps & { children: React.ReactNode }> = ({ start = 0, intensity = 1, lite, children }) => {
  const frame = useKitFrame();
  const { width, height } = useKitConfig();
  const isLite = useLite(lite);
  const off = interpolate(frame, [start, start + 45], [0, 1], { ...clamp, easing: EASE.camera }) * intensity;
  // 6 px at 1080: about a 50 mm lens at f/2.8 focused at 1.5 m, with the back 8 m away
  const px = Math.min(8, 6 * off) * (Math.min(width, height) / 1080);
  return <AbsoluteFill style={off > 0.02 ? { filter: isLite ? undefined : softBlur(px), opacity: 1 - 0.74 * Math.min(1, off), scale: String(1 + 0.02 * off) } : undefined}>{children}</AbsoluteFill>;
};

/* ------------------------------------------------------------------ film look */
const TILE = 192;
const GRAIN_PX = 2; // one speck: finer ones are lost when the platform encodes the video again
let grainTile: string | null = null;
/** One tile of noise as a picture, made once per page from @remotion/noise: dark and light specks around nothing. */
const getGrainTile = () => {
  if (grainTile) return grainTile;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const paint = canvas.getContext("2d");
  if (!paint) return null;
  const image = paint.createImageData(TILE, TILE);
  for (let i = 0; i < TILE * TILE; i++) {
    // sampled so far apart that no speck depends on its neighbours: evenly spaced samples would show slanted threads
    const [x, y] = [i % TILE, Math.floor(i / TILE)];
    const n = noise3D("grain", x * 1.93 + y * 0.37, y * 2.11 - x * 0.41, x * y * 0.137);
    const v = n < 0 ? 12 : 255;
    image.data.set([v, v, v, Math.min(255, Math.abs(n) * 255)], i * 4);
  }
  paint.putImageData(image, 0, 0);
  grainTile = canvas.toDataURL("image/png");
  return grainTile;
};
/**
 * Very light film grain. Every fifth of a second one pattern melts into the next, so it lives without a flicker. Lay it over the background, under the content, so text keeps
 * clean edges. Moving grain cannot be compressed well and makes the video file larger; `lite` keeps it still.
 * The sheets are tiled pictures, not canvases: the browser blends every canvas in as a layer of its own, a fifth of a plain scene's time.
 */
export const Grain: React.FC<VfxProps> = ({ start = 0, intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [tile, setTile] = useState<string | null>(null);
  useLayoutEffect(() => {
    const handle = delayRender("Painting the film grain");
    const noise = getGrainTile();
    const image = new Image();
    if (noise) image.src = noise;
    (noise ? image.decode() : Promise.resolve()).then(() => { setTile(noise); continueRender(handle); }, cancelRender);
    return () => continueRender(handle);
  }, [delayRender, continueRender, cancelRender]);
  if (frame < start || intensity <= 0 || !tile) return null;
  const at = isLite ? 0 : (frame - start) / 6;
  const step = Math.floor(at);
  const jump = (axis: string, n: number) => -Math.floor(random(`grain${axis}${n}`) * TILE) * GRAIN_PX;
  return (
    <AbsoluteFill style={{ ...cover, overflow: "hidden", opacity: Math.min(0.12, 0.035 * intensity) }}>
      {/* sheet i carries pattern number `step` or `step + 1`, in turn; sine and cosine keep the strength of the sum the same */}
      {(isLite ? [0] : [0, 1]).map((i) => {
        const n = step + ((step + i) % 2);
        const seen = isLite ? 1 : n === step ? Math.cos(((at - step) * Math.PI) / 2) : Math.sin(((at - step) * Math.PI) / 2);
        // eslint-disable-next-line @remotion/no-background-image -- the tile is decoded before the first frame is taken
        return <AbsoluteFill key={i} style={{ backgroundImage: `url(${tile})`, backgroundSize: TILE * GRAIN_PX, backgroundPosition: `${jump("x", n)}px ${jump("y", n)}px`, imageRendering: "pixelated", opacity: seen }} />;
      })}
    </AbsoluteFill>
  );
};

/** The corners get a little darker, as behind an 85 mm lens. Under the content, like Grain. */
export const Vignette: React.FC<VfxProps> = ({ start = 0, intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  if (frame < start || intensity <= 0) return null;
  const a = Math.min(0.12, 0.06 * intensity) * (isLite ? 0.7 : 1);
  return <AbsoluteFill style={{ ...cover, background: `radial-gradient(farthest-corner at 50% 46%, ${rgba(INK, 0)} 58%, ${rgba(INK, a * 0.18)} 72%, ${rgba(INK, a * 0.5)} 87%, ${rgba(INK, a)} 100%)` }} />;
};

/* ------------------------------------------------------------------ impact */
/**
 * A ring that swells away from where something landed: a soft start, then slower and slower. With `children` (the object that landed, never text)
 * the air in the ring bends the picture: a slightly larger copy shows inside it. Place it in the object's box.
 */
export const Shockwave: React.FC<VfxProps & { size?: number; color?: string; children?: React.ReactNode }> = ({ start = 0, size = 900, color = COLORS.blueLight, intensity = 1, lite, children }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  const t = frame - start;
  const lasts = 48;
  if (t < 0 || t >= lasts || intensity <= 0) return null;
  const r = (size / 2) * EASE.out(t / lasts);
  const left = swell(0.18 + 0.82 * (t / lasts)) * Math.min(1, t / 8);
  const thick = mix(4, 30, left) * (size / 900);
  const isBending = !isLite && children !== undefined && t < lasts * 0.6;
  return (
    <>
      <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} style={{ ...centred(size, size), overflow: "visible", zIndex: -1 }}>
        <circle r={r} fill="none" stroke={color} strokeWidth={thick} opacity={Math.min(1, 0.62 * intensity) * left} />
        {!isLite && <circle r={r * 0.86} fill="none" stroke={INK} strokeWidth={thick * 0.28} opacity={0.3 * left} />}
      </svg>
      {isBending && (
        <AbsoluteFill style={{ ...cover, scale: "1.05", maskImage: `radial-gradient(circle at 50% 50%, transparent ${(r / 1.05 - thick * 1.4).toFixed(1)}px, #000 ${(r / 1.05 - thick * 0.5).toFixed(1)}px, #000 ${(r / 1.05 + thick * 0.5).toFixed(1)}px, transparent ${(r / 1.05 + thick * 1.4).toFixed(1)}px)` }}>
          {children}
        </AbsoluteFill>
      )}
    </>
  );
};

/** 20 % is a hard limit: it changes the brightness by less than 10 %, which does not count as a flash (WCAG 2.3.1). */
const FLASH_MAX = 0.2;
/** One soft light that swells and dies away in a second and a half when something lands. Never repeats by itself. Before the text in the page. */
export const ImpactFlash: React.FC<VfxProps & { color?: string }> = ({ start = 0, color = "#FFFFFF", intensity = 1, lite }) => {
  const frame = useKitFrame();
  const isLite = useLite(lite);
  const t = frame - start;
  if (t < 0 || t > 45) return null;
  return <AbsoluteFill style={{ ...cover, background: color, opacity: Math.min(FLASH_MAX, FLASH_MAX * intensity) * (isLite ? 0.6 : 1) * swell((t / 45) ** 0.8) }} />;
};
