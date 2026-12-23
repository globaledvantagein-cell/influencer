import { noise2D } from "@remotion/noise";
import React, { useId } from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, EASE } from "./motion";
import { COLORS } from "./theme";
import { useLite, type VfxProps } from "./VFX";

/**
 * The second half of the VFX pack. Same rules as VFX.tsx: `start`, `intensity`, `lite`; never over text; no strobe.
 * Behind a whole scene:  SpeedLines, Fireworks, GodRays, Spotlight, WindGust, Fog
 * Around one object (put them in its box, `size` = the object's size):
 *   behind it   ComicBurst, Radar, InkSplash, Flames
 *   around it   SmokePuff, Lightning, Orbit, Scan, Viewfinder, Reflection
 */
const INK = "#0C1628";
const SMOKE = "#EEF1F7";
const SMOKE_D = "#CDD5E3";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number, from: number, to: number) => interpolate(t, [from, to], [0, 1], clamp);
const pick = (i: number, what: string) => random(`vfx-${what}-${i}`);

type SceneFx = VfxProps & { duration?: number };
type ObjectFx = VfxProps & { size: number; duration?: number };

/** Time since `start`, the strength for drawing, and nothing before the start or after the end. */
const useFx = ({ start = 0, intensity = 1, lite, duration }: SceneFx, fade = 12) => {
  const frame = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const isLite = useLite(lite);
  const t = frame - start;
  const isOn = t >= 0 && intensity > 0 && (duration === undefined || t < duration);
  const seen = Math.min(1, intensity) * (duration === undefined ? 1 : 1 - ramp(t, duration - fade, duration));
  return { t, W, H, u: Math.min(W, H) / 1080, isLite, isOn, seen, power: Math.min(2, intensity) };
};
/** Drawing over the whole frame, behind the scene's content. */
const Full: React.FC<{ opacity?: number; children: React.ReactNode }> = ({ opacity, children }) => {
  const { width, height } = useVideoConfig();
  return <AbsoluteFill style={{ pointerEvents: "none", opacity }}><svg width={width} height={height} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">{children}</svg></AbsoluteFill>;
};
/** Drawing on the object's own 200 × 200 artboard; `isBehind` = under the object. */
const OnObject: React.FC<{ size: number; opacity?: number; isBehind?: boolean; children: React.ReactNode }> = ({ size, opacity, isBehind, children }) => (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity, zIndex: isBehind ? -1 : undefined, pointerEvents: "none" }} strokeLinejoin="round" strokeLinecap="round">{children}</svg>
);

/* ================================================================== behind a whole scene */
/** Comic lines rushing in from the edges towards the object: speed, urgency, "now". */
export const SpeedLines: React.FC<SceneFx & { origin?: { x: number; y: number } }> = ({ origin = { x: 0.5, y: 0.4 }, duration = 34, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const n = Math.round((isLite ? 34 : 64) * power);
  const far = Math.hypot(W, H) * 0.62;
  return (
    <Full opacity={seen}>
      <g transform={`translate(${origin.x * W} ${origin.y * H})`}>
        {range(n).map((i) => {
          // every wedge runs inwards on its own clock; the middle stays free
          const a = ((i + (pick(i, "a") - 0.5) * 0.9) / n) * 360;
          const k = (t / mix(9, 16, pick(i, "v")) + pick(i, "p")) % 1;
          const near = mix(far * 0.98, Math.min(W, H) * 0.44, EASE.out(k));
          const wide = mix(5, 24, pick(i, "w") ** 2) * u;
          return <path key={i} d={`M0 ${-near} L${wide} ${-far * 1.15} L${-wide} ${-far * 1.15} Z`} fill={i % 5 === 0 ? COLORS.yellow : INK} opacity={(i % 5 === 0 ? 0.95 : 0.3) * Math.sin(Math.PI * k) ** 0.6} transform={`rotate(${a.toFixed(1)})`} />;
        })}
      </g>
    </Full>
  );
};

const SHELLS: [number, number, number, string, string][] = [[0.24, 0.2, 0, COLORS.flagRed, "#A8141A"], [0.76, 0.15, 15, COLORS.blue, COLORS.blueDeep], [0.5, 0.1, 30, COLORS.yellow, "#D39A1C"], [0.14, 0.36, 46, COLORS.green, "#17804A"], [0.86, 0.34, 58, "#8566B8", "#5E4391"]];
/** Rockets climb, slow down to a stand and open: every star is braked by the air and pulled down by gravity. */
export const Fireworks: React.FC<SceneFx> = ({ duration = 118, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const rays = Math.round((isLite ? 14 : 24) * Math.min(1.5, power));
  return (
    <Full opacity={seen}>
      {SHELLS.map(([sx, sy, late, color, dark], s) => {
        const age = t - late;
        const climb = 17;
        if (age < 0 || age > climb + 46) return null;
        const [x, y] = [sx * W, sy * H];
        if (age < climb) {
          const k = age / climb;
          const at = mix(H * 1.02, y, 1 - (1 - k) ** 2);
          const sway = Math.sin(age * 1.4 + s) * 6 * u;
          return (
            <g key={s}>
              {range(9).map((i) => <circle key={i} cx={x + sway * (1 - i / 9) + (pick(i + s * 9, "t") - 0.5) * 16 * u} cy={at + (24 + i * 22) * u} r={(9 - i * 0.8) * u} fill={i % 2 ? "#F08A3C" : COLORS.yellow} opacity={1 - i / 9} />)}
              <path d={`M${x + sway} ${at - 26 * u} l${11 * u} ${20 * u} v${28 * u} h${-22 * u} v${-28 * u} Z`} fill={color} stroke={INK} strokeWidth={5 * u} />
            </g>
          );
        }
        const b = age - climb;
        // braked by the air: far in the first frames, hardly at all later
        const way = (q: number) => 9 * (1 - Math.exp(-q / 9));
        const fade = 1 - ramp(b, 24, 46);
        return (
          <g key={s} transform={`translate(${x} ${y})`} opacity={fade}>
            {range(rays).map((i) => {
              const a = ((i + pick(i + s * 40, "o") * 0.5) / rays) * Math.PI * 2;
              const v = (i % 2 ? 1 : 0.62) * mix(25, 33, pick(i + s * 40, "v")) * u;
              const place = (q: number) => [Math.cos(a) * way(q) * v, Math.sin(a) * way(q) * v + 0.16 * q * q * u] as const;
              const [px, py] = place(b);
              const [qx, qy] = place(Math.max(0, b - 5));
              return (
                <g key={i}>
                  <path d={`M${qx.toFixed(1)} ${qy.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}`} stroke={dark} strokeWidth={13 * u * fade} />
                  <path d={`M${qx.toFixed(1)} ${qy.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}`} stroke={i % 2 ? color : COLORS.yellow} strokeWidth={7 * u * fade} />
                  <circle cx={px} cy={py} r={(i % 2 ? 11 : 8) * u * mix(0.4, 1, fade)} fill={i % 2 ? color : COLORS.yellow} stroke={dark} strokeWidth={3 * u} />
                </g>
              );
            })}
            {b < 7 && <circle r={(20 + b * 16) * u} fill="none" stroke={color} strokeWidth={(12 - b * 1.6) * u} />}
          </g>
        );
      })}
    </Full>
  );
};

/** Sunlight falling in from a corner in broad beams, with dust in it. Warm and calm. */
export const GodRays: React.FC<SceneFx & { side?: "left" | "right" }> = ({ side = "left", ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx(fx);
  const id = `rays-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const come = EASE.out(ramp(t, 0, 20));
  const long = Math.hypot(W, H) * 1.05;
  const beams: [number, number][] = [[14, 5], [27, 9], [41, 4], [52, 10], [67, 6], [79, 4]];
  return (
    <Full opacity={seen * come}>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={long}>
        <stop offset="0" stopColor="#FFC53D" stopOpacity={0.5 * Math.min(1.3, power)} />
        <stop offset="0.55" stopColor="#FFD877" stopOpacity={0.3 * Math.min(1.3, power)} />
        <stop offset="1" stopColor="#FFE9B0" stopOpacity="0" />
      </radialGradient>
      <g transform={side === "left" ? `translate(${-40 * u} ${-60 * u})` : `translate(${W + 40 * u} ${-60 * u}) scale(-1 1)`}>
        {beams.map(([a, w], i) => {
          const turn = Math.sin(t / 52 + i * 1.7) * 1.6;
          const [p, q] = [((a - w / 2 + turn) * Math.PI) / 180, ((a + w / 2 + turn) * Math.PI) / 180];
          return <path key={i} d={`M0 0 L${Math.cos(p) * long} ${Math.sin(p) * long} L${Math.cos(q) * long} ${Math.sin(q) * long} Z`} fill={`url(#${id})`} opacity={0.72 + 0.28 * Math.sin(t / 34 + i * 2.3)} />;
        })}
        {!isLite && range(26).map((i) => {
          const a = (beams[i % 6][0] + (pick(i, "ga") - 0.5) * beams[i % 6][1]) * (Math.PI / 180);
          const r = (0.12 + pick(i, "gr") * 0.62) * long + noise2D(`g${i}`, t / 60, 1) * 60 * u;
          return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r + noise2D(`h${i}`, t / 70, 2) * 40 * u} r={(3 + pick(i, "gs") * 6) * u} fill="#B98A2E" opacity={0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t / 13 + i * 2))} />;
        })}
      </g>
    </Full>
  );
};

/** Two stage lamps search for the object and stay on it. For a winner, a name, a number. */
export const Spotlight: React.FC<SceneFx & { target?: { x: number; y: number } }> = ({ target = { x: 0.5, y: 0.4 }, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  const id = `spot-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const isWide = W > H;
  const found = EASE.inOut(ramp(t, 6, 34));
  const on = ramp(t, 0, 6);
  const [gx, gy] = [target.x * W, target.y * H + (isWide ? 0.12 : 0.08) * H];
  return (
    <Full opacity={seen}>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC53D" stopOpacity="0.6" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0.2" /></linearGradient>
      <ellipse cx={gx} cy={gy} rx={300 * u} ry={62 * u} fill="#FFD877" opacity={0.6 * found * on} />
      {([-1, 1] as const).map((s) => {
        const [lx, ly] = [s < 0 ? W * (isWide ? 0.024 : 0.09) : W * (isWide ? 0.976 : 0.91), H * (isWide ? 0.24 : 0.06)]; // in 16:9 beside and below the brand mark
        const aim: [number, number] = [mix(gx - s * W * 0.34 + Math.sin(t / 6 + s) * W * 0.2, gx, found), mix(H * 0.86, gy, found) + (isLite ? 0 : Math.sin(t / 26 + s) * 6 * u)];
        const a = Math.atan2(aim[1] - ly, aim[0] - lx);
        const long = Math.hypot(aim[0] - lx, aim[1] - ly) * 1.02;
        const deg = (a * 180) / Math.PI;
        const wide = mix(150, 235, found) * u;
        return (
          <g key={s} transform={`translate(${lx} ${ly})`}>
            <g transform={`rotate(${deg - 90})`}>
              <path d={`M${-30 * u} ${40 * u} L${-wide} ${long} Q0 ${long + 46 * u} ${wide} ${long} L${30 * u} ${40 * u} Z`} fill={`url(#${id})`} opacity={on} />
              <g stroke={INK} strokeWidth={6 * u}>
                <path d={`M${-34 * u} ${-34 * u} H${34 * u} L${42 * u} ${44 * u} H${-42 * u} Z`} fill="#33405C" />
                <path d={`M${-42 * u} ${44 * u} L${-64 * u} ${72 * u} M${42 * u} ${44 * u} L${64 * u} ${72 * u}`} strokeWidth={9 * u} />
                <ellipse cy={44 * u} rx={36 * u} ry={11 * u} fill={on > 0.5 ? "#FFE9B0" : "#8D97A8"} />
                {[-16, 0].map((y) => <path key={y} d={`M${-24 * u} ${y * u} H${24 * u}`} stroke="#5B6B8C" />)}
              </g>
            </g>
            <path d={`M${-44 * u} ${-8 * u} V${-54 * u} H${44 * u} V${-8 * u} M0 ${-54 * u} V${-H * 0.2}`} fill="none" stroke={INK} strokeWidth={9 * u} />
          </g>
        );
      })}
    </Full>
  );
};

/** Gusts drawn as curling lines that run across, a few leaves in them. Autumn, moving, change. */
export const WindGust: React.FC<SceneFx> = ({ duration = 84, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const gusts: [number, number, number, number][] = [[0.16, 0, 1, 1], [0.3, 13, 0.72, -1], [0.62, 6, 0.9, 1], [0.76, 24, 0.66, -1], [0.88, 33, 1, 1]];
  return (
    <Full opacity={seen}>
      {gusts.slice(0, isLite ? 3 : 5).map(([y, late, k, s], i) => {
        const p = ramp(t - late, 0, 40);
        if (p <= 0 || p >= 1) return null;
        const r = 92 * u * k;
        const [x1, y0] = [W * (0.52 + 0.32 * k), y * H];
        // straight run with a soft wave, then the line rolls up
        const d = `M${-W * 0.1} ${y0} C${W * 0.16} ${y0 - 110 * u * s} ${W * 0.3} ${y0 + 110 * u * s} ${x1} ${y0} c${r * 1.7} ${-r * 0.2 * s} ${r * 1.7} ${-r * 2.2 * s} ${r * 0.1} ${-r * 2 * s} c${-r * 1.1} ${r * 0.2 * s} ${-r * 0.8} ${r * 1.5 * s} ${r * 0.2} ${r * 1.1 * s}`;
        const e = EASE.inOut(p);
        const dash = 0.66;
        return (
          <g key={i} fill="none">
            {[[INK, 22], ["#A9C3EE", 13]].map(([color, w]) => <path key={color} d={d} stroke={color as string} strokeWidth={(w as number) * u * k} pathLength={1} strokeDasharray={`${dash} 2`} strokeDashoffset={dash - e * (1 + dash)} opacity={Math.min(1, p * 8, (1 - p) * 8)} />)}
          </g>
        );
      })}
      {!isLite && range(7).map((i) => {
        const p = ramp(t - i * 6, 0, 44);
        if (p <= 0 || p >= 1) return null;
        const x = mix(-0.08, 1.1, p) * W;
        const y = (0.2 + pick(i, "wy") * 0.6) * H + Math.sin(p * 9 + i) * 70 * u;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${t * 11 + i * 50}) scale(${u * (0.9 + pick(i, "ws") * 0.7)} ${u * (0.4 + 0.6 * Math.abs(Math.cos(t / 5 + i)))})`}><path d="M0 40 C-26 22 -24 -18 0 -42 C24 -18 26 22 0 40 Z" fill={["#E8622A", COLORS.yellow, "#9DB04A"][i % 3]} stroke={INK} strokeWidth="5" /><path d="M0 34 V-26" stroke={INK} strokeWidth="3.4" /></g>;
      })}
    </Full>
  );
};

/** Banks of mist drifting along the lower edge, the near ones faster. Uncertain things, early mornings. */
export const Fog: React.FC<SceneFx> = (fx) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  const come = EASE.out(ramp(t, 0, 26));
  return (
    <Full opacity={seen * come}>
      {range(isLite ? 2 : 4).map((l) => {
        const y = H * (0.74 + l * 0.075) + (1 - come) * 90 * u;
        const speed = (1.1 + l * 1.3) * u * (l % 2 ? -1 : 1);
        const step = 250 * u;
        const n = Math.ceil(W / step) + 3;
        const shift = (((t * speed) % step) + step) % step;
        const base = Math.floor((t * speed) / step);
        const tops = range(n).map((i) => { const id = i - base + l * 97; return { x: (i - 1) * step + shift, r: step * (0.44 + random(`fog${id}`) * 0.3), y: y + (random(`fogy${id}`) - 0.5) * 50 * u }; });
        return (
          <g key={l} opacity={Math.min(1, 0.62 * power)}>
            {tops.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r + 3 * u} fill="#AEBBD2" />)}
            {tops.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r} fill={l % 2 ? "#E8EDF6" : "#F4F7FC"} />)}
            <rect x={-20} y={y} width={W + 40} height={H - y + 40} fill={l % 2 ? "#E8EDF6" : "#F4F7FC"} />
          </g>
        );
      })}
    </Full>
  );
};

/* ================================================================== behind an object */
/** A comic star with printing dots pops up behind the object: "wow", a price, a record. */
export const ComicBurst: React.FC<ObjectFx & { color?: string }> = ({ size, color = COLORS.yellow, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  const id = `burst-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const k = EASE.outBack(ramp(t, 0, 11));
  const star = (r0: number, r1: number, n: number, seed: string) => `M${range(n * 2).map((i) => { const a = (i / (n * 2)) * Math.PI * 2; const r = (i % 2 ? r0 : r1) * (0.92 + random(`${seed}${i}`) * 0.16); return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L")}Z`;
  return (
    <OnObject size={size} isBehind opacity={seen}>
      {/* ends above the text under the object */}
      <g transform={`translate(100 92) rotate(${Math.sin(t / 24) * 3 + (1 - k) * -40}) scale(${k * 0.84})`}>
        <path d={star(100, 142, 15, "a")} fill={COLORS.flagRed} stroke={INK} strokeWidth="5" transform="translate(5 6)" />
        <path d={star(98, 138, 15, "a")} fill={color} stroke={INK} strokeWidth="5" />
        <clipPath id={id}><path d={star(80, 112, 13, "b")} /></clipPath>
        <path d={star(80, 112, 13, "b")} fill="#FFF4D6" />
        {!isLite && <g clipPath={`url(#${id})`}>{range(17).map((y) => range(17).map((x) => { const [dx, dy] = [(x - 8) * 14 + (y % 2) * 7, (y - 8) * 13]; const r = Math.hypot(dx, dy); return r > 52 && r < 118 ? <circle key={`${x}-${y}`} cx={dx} cy={dy} r={(r - 48) * 0.075} fill={color} /> : null; }))}</g>}
        <path d={star(80, 112, 13, "b")} fill="none" stroke={INK} strokeWidth="3" />
      </g>
    </OnObject>
  );
};

/** A radar screen searches behind the object; what it finds lights up and fades until the beam comes round again. */
export const Radar: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const k = EASE.out(ramp(t, 0, 14));
  const turn = t * 5; // once round in 72 frames
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <g transform={`translate(100 92) scale(${k * 0.9})`}>
        <circle r="132" fill="#E3F6EA" stroke={INK} strokeWidth="5" />
        {[98, 64, 30].map((r) => <circle key={r} r={r} fill="none" stroke="#8FD0A8" strokeWidth="2.6" />)}
        <path d="M-132 0 H132 M0 -132 V132" stroke="#8FD0A8" strokeWidth="2.6" />
        {range(36).map((i) => <path key={i} d={`M0 -132 V${i % 3 ? -126 : -119}`} stroke={INK} strokeWidth="2.6" transform={`rotate(${i * 10})`} />)}
        {range(isLite ? 5 : 11).map((i) => <path key={i} d={`M0 0 L0 -130 A130 130 0 0 0 ${-130 * Math.sin(Math.PI / 30)} ${-130 * Math.cos(Math.PI / 30)} Z`} fill={COLORS.green} opacity={0.44 * (1 - i / 11)} transform={`rotate(${turn - i * 6})`} />)}
        <path d="M0 0 V-130" stroke={COLORS.green} strokeWidth="5" transform={`rotate(${turn})`} />
        {[[40, 112], [118, 104], [205, 116], [286, 100], [330, 118]].map(([a, r], i) => {
          const since = (((turn - a) % 360) + 360) % 360;
          const isFound = turn > a;
          const glow = isFound ? 1 - ramp(since, 0, 300) : 0;
          const g = ((a - 90) * Math.PI) / 180;
          return <g key={i} transform={`translate(${Math.cos(g) * r} ${Math.sin(g) * r})`} opacity={glow}><circle r={7 + (1 - glow) * 9} fill="none" stroke={COLORS.green} strokeWidth="3" /><circle r="7" fill={i % 2 ? COLORS.yellow : COLORS.flagRed} stroke={INK} strokeWidth="3" /></g>;
        })}
      </g>
    </OnObject>
  );
};

/** Ink hits the paper behind the object: a splat with fingers, drops flying off, runs that creep down. */
export const InkSplash: React.FC<ObjectFx & { color?: string; dark?: string }> = ({ size, color = COLORS.blue, dark = COLORS.blueDeep, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const hit = EASE.out(ramp(t, 0, 9));
  const fingers = 17;
  const edge = range(fingers * 2).map((i) => {
    const a = (i / (fingers * 2)) * Math.PI * 2;
    const r = i % 2 ? 80 + pick(i, "in") * 8 : 98 + pick(i, "out") ** 2 * 46;
    return [Math.cos(a) * r * hit, Math.sin(a) * r * 0.92 * hit] as const;
  });
  const n = edge.length;
  const mid = (i: number) => [(edge[i % n][0] + edge[(i + 1) % n][0]) / 2, (edge[i % n][1] + edge[(i + 1) % n][1]) / 2];
  const splat = `M${mid(n - 1).map((v) => v.toFixed(1)).join(" ")}${edge.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${mid(i).map((v) => v.toFixed(1)).join(" ")}`).join("")}Z`;
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <g transform="translate(100 96) scale(0.96)">
        {/* runs: thick ink creeps, slower and slower */}
        {[[-52, 26], [-14, 38], [34, 30], [66, 18]].map(([x, long], i) => { const l = long * EASE.out(ramp(t, 8 + i * 3, 60 + i * 6)); return l > 1 && <g key={x}><path d={`M${x} 60 V${66 + l}`} stroke={INK} strokeWidth="15" /><path d={`M${x} 60 V${66 + l}`} stroke={color} strokeWidth="9.4" /></g>; })}
        <path d={splat} fill={color} stroke={INK} strokeWidth="5" />
        <path d={splat} fill={dark} transform="translate(5 9) scale(0.84)" opacity="0.5" />
        <path d="M-66 -34 Q-54 -62 -26 -70" fill="none" stroke="#8FB8F4" strokeWidth="8" opacity={hit} />
        {range(isLite ? 8 : 18).map((i) => {
          const a = (0.88 + pick(i, "da") * 1.24) * Math.PI; // to the sides and up, never down into the text
          const v = 100 + pick(i, "dv") * 96;
          const k = EASE.out(ramp(t, 1, 14));
          const [x, y] = [Math.cos(a) * v * k, Math.sin(a) * v * k + 26 * ramp(t, 4, 18) ** 2];
          const r = 3 + pick(i, "dr") ** 2 * 9;
          const pull = 1 + (1 - k) * 1.8; // drops are long while they fly
          return <ellipse key={i} rx={r * pull} ry={r} fill={color} stroke={INK} strokeWidth="3" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 180) / Math.PI})`} opacity={ramp(t, 1, 3)} />;
        })}
      </g>
    </OnObject>
  );
};

/** Flames licking up behind the object: three layers, each with its own noise. "Hot" jobs, urgent things. */
export const Flames: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  const up = EASE.outBack(ramp(t, 0, 16)) * Math.min(1.3, power);
  const layer = (l: number, wide: number, high: number) => {
    const n = 5 - l;
    const w = (wide * 2) / n;
    let d = `M${100 - wide} 190`;
    for (let i = 0; i < n; i++) {
      const x = 100 - wide + i * w;
      const middle = 1 - Math.abs((i + 0.5) / n - 0.5) * 1.15;
      const h = high * middle * (0.72 + 0.42 * (0.5 + 0.5 * noise2D(`fl${l}${i}`, t / 9, i))) * up;
      const lean = noise2D(`fx${l}${i}`, t / 11, 7) * w * 0.55;
      // up one side to the tip, down into the notch to the next tongue
      d += ` C${x - w * 0.34} ${190 - h * 0.5} ${x + w * 0.5 + lean * 0.2} ${190 - h * 0.6} ${x + w * 0.42 + lean} ${190 - h} C${x + w * 0.86 + lean * 0.3} ${190 - h * 0.72} ${x + w * 1.3} ${190 - h * 0.46} ${x + w} ${190 - (i === n - 1 ? 0 : high * 0.2 * up)}`;
    }
    return `${d} Z`;
  };
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <path d={layer(0, 122, 226)} fill="#E5484F" stroke={INK} strokeWidth="5" />
      <path d={layer(1, 100, 172)} fill="#F08A3C" stroke="#B9461A" strokeWidth="3" />
      {!isLite && <path d={layer(2, 76, 116)} fill={COLORS.yellow} stroke="#D9782A" strokeWidth="3" />}
      {!isLite && range(9).map((i) => { const k = (t / 34 + pick(i, "e")) % 1; return <circle key={i} cx={100 + (pick(i, "ex") - 0.5) * 210 + Math.sin(t / 7 + i) * 9} cy={130 - k * 190} r={(1 - k) * 5 + 1} fill={i % 2 ? COLORS.yellow : "#F08A3C"} stroke={INK} strokeWidth="1.6" opacity={Math.sin(Math.PI * k) * up} />; })}
    </OnObject>
  );
};

/* ================================================================== around an object */
/** Dust pushed out at the foot of the object when it lands. */
export const SmokePuff: React.FC<ObjectFx> = ({ size, duration = 30, ...fx }) => {
  const { t, isLite, isOn, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const puffs = range(isLite ? 8 : 16).map((i) => {
    const s = i % 2 ? 1 : -1;
    const late = Math.floor(i / 2) * 0.7;
    const age = Math.max(0, t - late);
    const v = 34 + pick(i, "sv") * 74;
    // a cloud of dust is braked like a blast: far at once, then it hangs and swells
    const way = (age / 30) ** 0.42;
    const x = 100 + s * (26 + v * way * power);
    const y = 190 - pick(i, "sh") * 30 * way - age * 0.35;
    const r = (6 + pick(i, "sr") * 13) * (0.5 + way * 0.9) * (1 - ramp(age, 14, 28) * 0.9);
    return { i, x, y, r, isIn: t >= late };
  }).filter((q) => q.isIn && q.r > 0.6);
  const draw = (list: typeof puffs) => (
    <>
      {list.map((q) => <circle key={`o${q.i}`} cx={q.x} cy={q.y} r={q.r + 2.6} fill={INK} />)}
      {list.map((q) => <circle key={`d${q.i}`} cx={q.x} cy={q.y} r={q.r} fill={SMOKE_D} />)}
      {list.map((q) => <circle key={`l${q.i}`} cx={q.x - q.r * 0.14} cy={q.y - q.r * 0.18} r={q.r * 0.8} fill={SMOKE} />)}
    </>
  );
  return (
    <>
      <OnObject size={size} isBehind>{draw(puffs.filter((q) => q.i % 3 !== 0))}</OnObject>
      <OnObject size={size}>{draw(puffs.filter((q) => q.i % 3 === 0))}</OnObject>
    </>
  );
};

/** Electricity crawls round the object: every arc is a broken line that takes a new way ten times a second. */
export const Lightning: React.FC<ObjectFx> = ({ size, duration = 54, ...fx }) => {
  const { t, isLite, isOn, seen, power } = useFx({ ...fx, duration }, 8);
  if (!isOn) return null;
  const step = Math.floor(t / 3);
  const arc = (from: number, to: number, r0: number, wild: number, seed: string) => {
    const n = 11;
    return range(n + 1).map((i) => {
      const a = ((mix(from, to, i / n) - 90) * Math.PI) / 180;
      const r = r0 + (i === 0 || i === n ? 0 : (random(`${seed}${step}${i}`) - 0.5) * wild);
      return [100 + Math.cos(a) * r, 94 + Math.sin(a) * r * 0.9] as const;
    });
  };
  const path = (points: readonly (readonly [number, number])[]) => `M${points.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}`;
  return (
    <OnObject size={size} opacity={seen * ramp(t, 0, 2)}>
      {range(isLite ? 2 : 4).map((i) => {
        const from = i * 90 + t * (i % 2 ? 3 : -2.4);
        const points = arc(from, from + 74, 112 + (i % 2) * 8, 26 * power, `b${i}`);
        const root = points[4 + (step % 3)];
        const a = Math.atan2(root[1] - 94, root[0] - 100) + (random(`t${i}${step}`) - 0.5) * 0.9;
        const twig: (readonly [number, number])[] = [root, [root[0] + Math.cos(a + 0.4) * 13, root[1] + Math.sin(a + 0.4) * 13], [root[0] + Math.cos(a) * 27, root[1] + Math.sin(a) * 27]];
        return (
          <g key={i} fill="none">
            {[points, twig].map((q, k) => <path key={k} d={path(q)} stroke={INK} strokeWidth={k ? 7 : 10} />)}
            {[points, twig].map((q, k) => <path key={k} d={path(q)} stroke={COLORS.yellow} strokeWidth={k ? 3.6 : 5.6} />)}
            <path d={path(points)} stroke="#FFF9E3" strokeWidth="1.8" />
            {[points[0], points[points.length - 1]].map((q, k) => <circle key={k} cx={q[0]} cy={q[1]} r="5" fill={COLORS.blueLight} stroke={INK} strokeWidth="2.6" />)}
          </g>
        );
      })}
    </OnObject>
  );
};

const SATELLITES = [
  <g key="coin"><circle r="15" fill={COLORS.yellow} stroke={INK} strokeWidth="4" /><path d="M5 -6 A7.6 7.6 0 1 0 5 6 M-10 -1.8 H1 M-10 2.4 H0" fill="none" stroke={INK} strokeWidth="3" /></g>,
  <g key="tick"><circle r="15" fill={COLORS.green} stroke={INK} strokeWidth="4" /><path d="M-6.6 0.6 L-1.8 5.6 L7 -5" fill="none" stroke="#fff" strokeWidth="4.6" /></g>,
  <g key="heart"><path d="M0 14 C-20 1 -19 -14 -7 -14 C-2.6 -14 0 -11 0 -8 C0 -11 2.6 -14 7 -14 C19 -14 20 1 0 14 Z" fill={COLORS.flagRed} stroke={INK} strokeWidth="4" /></g>,
  <g key="star"><path d="M0 -17 L5 -6 L17 -5 L8 3 L11 15 L0 8.6 L-11 15 L-8 3 L-17 -5 L-5 -6 Z" fill={COLORS.blueLight} stroke={INK} strokeWidth="4" /></g>,
];
/** Four small things circle round the object on a tilted ring: behind it they are smaller and hidden, in front larger. */
export const Orbit: React.FC<ObjectFx & { items?: React.ReactNode[] }> = ({ size, items = SATELLITES, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const open = EASE.outBack(ramp(t, 0, 18));
  const [rx, ry] = [138 * open, 40 * open];
  const placed = items.map((item, i) => {
    const a = (i / items.length) * Math.PI * 2 + t / 15; // once round in about 3 seconds
    return { item, i, x: Math.cos(a) * rx, y: Math.sin(a) * ry, near: Math.sin(a) };
  });
  const half = (isFront: boolean) => (
    <g transform="translate(100 108) rotate(-11)">
      <path d={isFront ? `M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0` : `M${-rx} 0 A${rx} ${ry} 0 0 1 ${rx} 0`} fill="none" stroke="#9FB4DA" strokeWidth="3.4" strokeDasharray={isLite ? undefined : "3 9"} />
      {placed.filter((q) => (q.near >= 0) === isFront).map((q) => <g key={q.i} transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(mix(0.72, 1.24, (q.near + 1) / 2) * Math.min(1, open)).toFixed(3)}) rotate(11)`}>{q.item}</g>)}
    </g>
  );
  return (
    <>
      <OnObject size={size} isBehind opacity={seen}>{half(false)}</OnObject>
      <OnObject size={size} opacity={seen}>{half(true)}</OnObject>
    </>
  );
};

/** A scanner reads the object from top to bottom and back, then says yes. "We check every ad", documents, ID. */
export const Scan: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  const id = `scan-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const come = EASE.out(ramp(t, 0, 8));
  const pass = t < 32 ? EASE.inOut(ramp(t, 6, 30)) : 1 - EASE.inOut(ramp(t, 32, 54));
  const y = mix(-2, 196, pass);
  const isDown = t < 32;
  const done = EASE.outBack(ramp(t, 56, 66));
  const beam = Math.min(ramp(t, 5, 8), 1 - ramp(t, 53, 57));
  const color = done > 0 ? COLORS.green : COLORS.blue;
  const out = (1 - come) * 26;
  return (
    <OnObject size={size} opacity={seen}>
      <linearGradient id={id} x1="0" x2="0" y1={isDown ? 0 : 1} y2={isDown ? 1 : 0}><stop offset="0" stopColor={COLORS.blue} stopOpacity="0" /><stop offset="1" stopColor={COLORS.blue} stopOpacity="0.42" /></linearGradient>
      {beam > 0 && (
        <g opacity={beam}>
          <rect x="-12" y={isDown ? y - 46 : y} width="224" height="46" fill={`url(#${id})`} />
          {!isLite && range(8).map((i) => <path key={i} d={`M${4 + i * 27.4} ${isDown ? y - 40 : y + 4} v36`} stroke="#fff" strokeWidth="1.6" opacity="0.7" />)}
          <path d={`M-14 ${y} H214`} stroke={INK} strokeWidth="8" /><path d={`M-14 ${y} H214`} stroke={COLORS.blueLight} strokeWidth="4.4" />
          {[-14, 214].map((x) => <circle key={x} cx={x} cy={y} r="7" fill={COLORS.blue} stroke={INK} strokeWidth="3" />)}
        </g>
      )}
      {[[0, 0, 1, 1], [200, 0, -1, 1], [0, 200, 1, -1], [200, 200, -1, -1]].map(([x, cy, dx, dy]) => (
        <g key={`${x}${cy}`} transform={`translate(${x - dx * (14 + out)} ${cy - dy * (10 + out)})`} fill="none" opacity={come}>
          <path d={`M0 ${dy * 34} V0 H${dx * 34}`} stroke={INK} strokeWidth="10" /><path d={`M0 ${dy * 34} V0 H${dx * 34}`} stroke={color} strokeWidth="5.4" />
        </g>
      ))}
      {done > 0 && <g transform={`translate(202 8) scale(${done})`}><circle r="27" fill={COLORS.green} stroke={INK} strokeWidth="5" /><path d="M-12 1 L-3.4 10 L13 -9" fill="none" stroke="#fff" strokeWidth="7.4" /></g>}
    </OnObject>
  );
};

/** The focus frame of a camera hunts for a moment, finds the object and turns green. */
export const Viewfinder: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  // the lens goes past the point, comes back, stands
  const hunt = t < 26 ? Math.cos((t / 26) * Math.PI * 3) * 24 * (1 - t / 26) ** 0.8 : 0;
  const isLocked = t >= 26;
  const pop = isLocked ? Math.sin(Math.min(1, (t - 26) / 7) * Math.PI) * -7 : 0;
  const g = 16 + hunt + pop;
  const color = isLocked ? COLORS.green : COLORS.yellow;
  const corner = (x: number, y: number, dx: number, dy: number) => `M${x} ${y + dy * 30} V${y + dy * 9} Q${x} ${y} ${x + dx * 9} ${y} H${x + dx * 30}`;
  const all = [corner(-g, -g, 1, 1), corner(200 + g, -g, -1, 1), corner(-g, 200 + g, 1, -1), corner(200 + g, 200 + g, -1, -1)].join("");
  return (
    <OnObject size={size} opacity={seen * ramp(t, 0, 4)}>
      <path d={all} fill="none" stroke={INK} strokeWidth="10" />
      <path d={all} fill="none" stroke={color} strokeWidth="5.6" />
      {!isLite && [[-g, 100, 1, 0], [200 + g, 100, -1, 0], [100, -g, 0, 1], [100, 200 + g, 0, -1]].map(([x, y, dx, dy]) => <path key={`${dx}${dy}`} d={`M${x} ${y} l${dx * 12} ${dy * 12}`} stroke={INK} strokeWidth="5" />)}
      {isLocked && <circle cx={200 + g} cy={-g - 16} r={6 * EASE.outBack(ramp(t, 26, 33))} fill={COLORS.green} stroke={INK} strokeWidth="3" />}
    </OnObject>
  );
};

/** The object stands on a polished floor: its mirror image fades out below it. `children` = the same object again. */
export const Reflection: React.FC<ObjectFx & { children: React.ReactNode }> = ({ size, children, ...fx }) => {
  const { t, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: size * 0.945, width: size, height: size * 0.36, overflow: "hidden", zIndex: -1, opacity: Math.min(0.5, 0.36 * power) * seen * ramp(t, 0, 12), maskImage: "linear-gradient(180deg, #000 0%, transparent 92%)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size * 1.04, transform: `translateY(${-size * 0.09}px) scaleY(-1)` }}>{children}</div>
    </div>
  );
};
