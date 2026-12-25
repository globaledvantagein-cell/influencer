import { noise2D } from "@remotion/noise";
import React, { useId } from "react";
import { AbsoluteFill, random } from "remotion";
import { EASE } from "./motion";
import { clearOfName } from "./particleTools";
import { COLORS } from "./theme";
import { grow, slowly, soft, softAbs, swellAt, useSlowFx } from "./slowMotion";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "./vfxTools";

/**
 * The second half of the VFX pack. Same rules as VFX.tsx: `start`, `intensity`, `lite`; never over text; no strobe.
 * Behind a whole scene:  SpeedLines, Fireworks, GodRays, Spotlight, WindGust, Fog
 * Around one object (put them in its box, `size` = the object's size):
 *   behind it   ComicBurst, Radar, InkSplash, Flames
 *   around it   SmokePuff, Lightning, Orbit, Scan, Viewfinder, Reflection
 */
const SMOKE = "#EEF1F7";
const SMOKE_D = "#CDD5E3";

/* ================================================================== behind a whole scene */
/** Comic lines glide in from the edges towards the object: speed, urgency, "now". */
export const SpeedLines: React.FC<SceneFx & { origin?: { x: number; y: number } }> = ({ origin = { x: 0.5, y: 0.4 }, duration = 84, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 1, { fade: 30 });
  if (!isOn) return null;
  const n = Math.round((isLite ? 34 : 64) * power);
  const far = Math.hypot(W, H) * 0.62;
  return (
    <Full opacity={seen * soft(t, 0, 16)}>
      <g transform={`translate(${origin.x * W} ${origin.y * H})`}>
        {range(n).map((i) => {
          // every wedge runs inwards on its own clock; the middle stays free
          const a = ((i + (pick(i, "a") - 0.5) * 0.9) / n) * 360;
          const k = (t / mix(30, 52, pick(i, "v")) + pick(i, "p")) % 1;
          const near = mix(far * 0.98, Math.min(W, H) * 0.44, EASE.camera(k));
          const wide = mix(5, 24, pick(i, "w") ** 2) * u;
          return <path key={i} d={`M0 ${-near} L${wide} ${-far * 1.15} L${-wide} ${-far * 1.15} Z`} fill={i % 5 === 0 ? COLORS.yellow : INK} opacity={(i % 5 === 0 ? 0.95 : 0.3) * Math.sin(Math.PI * k) ** 1.2} transform={`rotate(${a.toFixed(2)})`} />;
        })}
      </g>
    </Full>
  );
};

const SHELLS: [number, number, number, string, string][] = [[0.24, 0.2, 0, COLORS.flagRed, "#A8141A"], [0.76, 0.15, 20, COLORS.blue, COLORS.blueDeep], [0.5, 0.1, 40, COLORS.yellow, "#D39A1C"], [0.14, 0.36, 58, COLORS.green, "#17804A"], [0.86, 0.34, 74, "#8566B8", "#5E4391"]];
const FROM = [0.1, 0.93, 0.06, 0.05, 0.95]; // they start at the sides and bend inwards at the top: the words stay free
const CLIMB = 34;
const BLOOM = 84;
/** Rockets climb, slow down to a stand and open: every star is braked by the air and pulled down by gravity. In slow motion. */
export const Fireworks: React.FC<SceneFx> = ({ duration = 196, ...fx }) => {
  const { real: t, W, H, u, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration });
  const id = `shell-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const rays = Math.round((isLite ? 14 : 24) * Math.min(1.5, power));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", maskImage: clearOfName(W, H) }}><Full opacity={seen}>
      {SHELLS.map(([sx, sy, late, color, dark], s) => {
        const age = t - late;
        if (age < 0 || age > CLIMB + BLOOM) return null;
        const [x, y] = [sx * W, sy * H];
        const rocket = () => {
          const k = Math.min(1, age / CLIMB);
          const place = (q: number) => { const p = 1 - (1 - Math.max(0, q)) ** 2; return [mix(FROM[s] * W, x, p ** 4) + Math.sin(q * 3.8 + s) * 9 * u * (1 - p), mix(H * 1.04, y, p)] as const; };
          const [px, py] = place(k);
          const [qx, qy] = place(k - 0.02);
          const lean = (Math.atan2(px - qx, Math.max(1e-3, qy - py + 2 * u)) * 180) / Math.PI;
          return (
            <g opacity={1 - soft(age, CLIMB - 8, 14)}>
              {range(9).map((i) => <circle key={i} cx={px - Math.sin((lean * Math.PI) / 180) * (24 + i * 22) * u + (pick(i + s * 9, "t") - 0.5) * 16 * u} cy={py + Math.cos((lean * Math.PI) / 180) * (24 + i * 22) * u} r={(9 - i * 0.8) * u} fill={i % 2 ? "#F08A3C" : COLORS.yellow} opacity={1 - i / 9} />)}
              <path transform={`translate(${px} ${py}) rotate(${lean})`} d={`M0 ${-26 * u} l${11 * u} ${20 * u} v${28 * u} h${-22 * u} v${-28 * u} Z`} fill={color} stroke={INK} strokeWidth={5 * u} />
            </g>
          );
        };
        const b = age - CLIMB;
        if (b <= 0) return <g key={s}>{rocket()}</g>;
        // braked by the air: far at first, hardly at all later; then they sink and go out one by one
        const way = (q: number) => 10 * (1 - Math.exp(-q / 10));
        const now = slowly(b, 0.62, 12);
        return (
          <g key={s}>
          {b < 8 && rocket()}
          <g transform={`translate(${x} ${y})`}>
            <radialGradient id={`${id}${s}`}><stop offset="0" stopColor={color} stopOpacity="0.5" /><stop offset="0.5" stopColor={color} stopOpacity="0.16" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
            <circle r={(150 + 210 * EASE.out(ramp(b, 0, 40))) * u} fill={`url(#${id}${s})`} opacity={swellAt(b, -4, 60)} />
            {range(rays).map((i) => {
              const fade = 1 - soft(b, 38 + pick(i + s * 40, "out") * 14, 30);
              const a = ((i + pick(i + s * 40, "o") * 0.5) / rays) * Math.PI * 2;
              const v = (i % 2 ? 1 : 0.62) * mix(25, 33, pick(i + s * 40, "v")) * u;
              const place = (q: number) => [Math.cos(a) * way(q) * v, Math.sin(a) * way(q) * v + 0.16 * q * q * u] as const;
              const [px, py] = place(now);
              // its tail is the glowing way behind it and runs out to a point
              const tail = range(5).map((n) => place(Math.max(0, now - (n + 1) * 1.7)));
              const [ex, ey] = tail[4];
              const long = Math.hypot(px - ex, py - ey) || 1;
              const [nx, ny] = [-(py - ey) / long, (px - ex) / long];
              const side = (sign: number) => tail.slice(0, 4).map(([qx, qy], n) => { const w = sign * 5.4 * u * (1 - (n + 1) / 5); return `${(qx + nx * w).toFixed(2)} ${(qy + ny * w).toFixed(2)}`; });
              const trail = `M${(px + nx * 5.4 * u).toFixed(2)} ${(py + ny * 5.4 * u).toFixed(2)}L${side(1).join("L")}L${ex.toFixed(2)} ${ey.toFixed(2)}L${side(-1).reverse().join("L")}L${(px - nx * 5.4 * u).toFixed(2)} ${(py - ny * 5.4 * u).toFixed(2)}Z`;
              const glitter = 0.72 + 0.28 * Math.sin(b / 5 + i * 2.4) * ramp(b, 24, 44); // they shimmer while they go out
              return (
                <g key={i} opacity={fade * glitter}>
                  <path d={trail} fill={i % 2 ? color : COLORS.yellow} stroke={dark} strokeWidth={4.4 * u} paintOrder="stroke" />
                  <circle cx={px} cy={py} r={(i % 2 ? 11 : 8) * u * mix(0.5, 1, fade) * Math.min(1, 0.3 + b / 12)} fill={i % 2 ? color : COLORS.yellow} stroke={dark} strokeWidth={3 * u} />
                  <circle cx={px} cy={py} r={4 * u * fade} fill="#FFF9E3" />
                </g>
              );
            })}
            {b < 34 && <circle r={(16 + 190 * EASE.out(b / 34)) * u} fill="none" stroke={color} strokeWidth={9 * u * (1 - b / 34)} opacity={0.7 * soft(b, 0, 6)} />}
          </g>
          </g>
        );
      })}
    </Full></AbsoluteFill>
  );
};

/** Sunlight falling in from a corner in broad beams, with dust in it. Warm and calm. */
export const GodRays: React.FC<SceneFx & { side?: "left" | "right" }> = ({ side = "left", ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx(fx);
  const id = `rays-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const come = soft(t, 0, 48);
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
          const turn = Math.sin(t / 70 + i * 1.7) * 1.8;
          const [p, q] = [((a - w / 2 + turn) * Math.PI) / 180, ((a + w / 2 + turn) * Math.PI) / 180];
          return <path key={i} d={`M0 0 L${Math.cos(p) * long} ${Math.sin(p) * long} L${Math.cos(q) * long} ${Math.sin(q) * long} Z`} fill={`url(#${id})`} opacity={0.72 + 0.28 * Math.sin(t / 50 + i * 2.3)} />;
        })}
        {!isLite && range(26).map((i) => {
          const a = (beams[i % 6][0] + (pick(i, "ga") - 0.5) * beams[i % 6][1]) * (Math.PI / 180);
          const r = (0.12 + pick(i, "gr") * 0.62) * long + noise2D(`g${i}`, t / 110, 1) * 80 * u;
          return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r + noise2D(`h${i}`, t / 120, 2) * 60 * u} r={(3 + pick(i, "gs") * 6) * u} fill="#B98A2E" opacity={0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t / 34 + i * 2))} />;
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
  const found = EASE.camera(ramp(t, 10, 78));
  const on = soft(t, 0, 22);
  const [gx, gy] = [target.x * W, target.y * H + (isWide ? 0.12 : 0.08) * H];
  return (
    <Full opacity={seen}>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC53D" stopOpacity="0.6" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0.2" /></linearGradient>
      <ellipse cx={gx} cy={gy} rx={300 * u} ry={62 * u} fill="#FFD877" opacity={0.6 * found * on} />
      {([-1, 1] as const).map((s) => {
        const [lx, ly] = [s < 0 ? W * (isWide ? 0.024 : 0.09) : W * (isWide ? 0.976 : 0.91), H * (isWide ? 0.24 : 0.06)]; // in 16:9 beside and below the brand mark
        const aim: [number, number] = [mix(gx - s * W * 0.34 + Math.sin(t / 19 + s) * W * 0.17, gx, found), mix(H * 0.86, gy, found) + (isLite ? 0 : Math.sin(t / 44 + s) * 6 * u)];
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
                <ellipse cy={44 * u} rx={36 * u} ry={11 * u} fill="#8D97A8" /><ellipse cy={44 * u} rx={36 * u} ry={11 * u} fill="#FFE9B0" opacity={on} />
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
export const WindGust: React.FC<SceneFx> = ({ duration = 168, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen } = useSlowFx({ ...fx, duration });
  if (!isOn) return null;
  const gusts: [number, number, number, number][] = [[0.16, 0, 1, 1], [0.3, 24, 0.72, -1], [0.72, 11, 0.9, 1], [0.8, 44, 0.66, -1], [0.91, 60, 1, 1]];
  return (
    <AbsoluteFill style={{ pointerEvents: "none", maskImage: clearOfName(W, H) }}><Full opacity={seen}>
      {gusts.slice(0, isLite ? 3 : 5).map(([y, late, k, s], i) => {
        const p = ramp(t - late, 0, 92);
        if (p <= 0 || p >= 1) return null;
        const r = 92 * u * k;
        const [x1, y0] = [W * (0.52 + 0.32 * k), y * H];
        // straight run with a soft wave, then the line rolls up
        const d = `M${-W * 0.1} ${y0} C${W * 0.16} ${y0 - 110 * u * s} ${W * 0.3} ${y0 + 110 * u * s} ${x1} ${y0} c${r * 1.7} ${-r * 0.2 * s} ${r * 1.7} ${-r * 2.2 * s} ${r * 0.1} ${-r * 2 * s} c${-r * 1.1} ${r * 0.2 * s} ${-r * 0.8} ${r * 1.5 * s} ${r * 0.2} ${r * 1.1 * s}`;
        const e = EASE.camera(p);
        const dash = 0.66;
        return (
          <g key={i} fill="none">
            {[[INK, 22], ["#A9C3EE", 13]].map(([color, w]) => <path key={color} d={d} stroke={color as string} strokeWidth={(w as number) * u * k} pathLength={1} strokeDasharray={`${dash} 2`} strokeDashoffset={dash - e * (1 + dash)} opacity={Math.min(soft(p, 0, 0.16), 1 - soft(p, 0.8, 0.2))} />)}
          </g>
        );
      })}
      {!isLite && range(7).map((i) => {
        const p = ramp(t - i * 11, 0, 96);
        if (p <= 0 || p >= 1) return null;
        const x = mix(-0.08, 1.1, p) * W;
        const y = (pick(i, "wy") < 0.5 ? 0.14 + pick(i, "wy") * 0.7 : 0.5 + pick(i, "wy") * 0.42) * H + Math.sin(p * 7 + i) * 80 * u;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${t * 3.4 + i * 50}) scale(${u * (0.9 + pick(i, "ws") * 0.7)} ${u * (0.4 + 0.6 * softAbs(Math.cos(t / 17 + i)))})`}><path d="M0 40 C-26 22 -24 -18 0 -42 C24 -18 26 22 0 40 Z" fill={["#E8622A", COLORS.yellow, "#9DB04A"][i % 3]} stroke={INK} strokeWidth="5" /><path d="M0 34 V-26" stroke={INK} strokeWidth="3.4" /></g>;
      })}
    </Full></AbsoluteFill>
  );
};

/** Banks of mist drifting along the lower edge, the near ones faster. Uncertain things, early mornings. */
export const Fog: React.FC<SceneFx> = (fx) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  const come = soft(t, 0, 50);
  return (
    <Full opacity={seen * come}>
      {range(isLite ? 2 : 4).map((l) => {
        const y = H * (0.74 + l * 0.075) + (1 - come) * 90 * u;
        const speed = (0.8 + l * 0.9) * u * (l % 2 ? -1 : 1);
        const step = 250 * u;
        const n = Math.ceil(W / step) + 3;
        const shift = (((t * speed) % step) + step) % step;
        const base = Math.floor((t * speed) / step);
        const tops = range(n).map((i) => { const id = i - base + l * 97; return { x: (i - 1) * step + shift, r: step * (0.44 + random(`fog${id}`) * 0.3) * (1 + 0.05 * Math.sin(t / 46 + id * 2.1)), y: y + ((random(`fogy${id}`) - 0.5) * 50 + 9 * Math.sin(t / 58 + id * 1.3)) * u }; });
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
/** How much a round thing behind the object (middle at `y`, `reach` high) has to be flattened to stay below the site name. */
const flatten = (room = 40, y: number, reach: number) => Math.min(1, (y + room - 3) / reach);
/** A comic star with printing dots opens behind the object: "wow", a price, a record. */
export const ComicBurst: React.FC<ObjectFx & { color?: string }> = ({ size, room, color = COLORS.yellow, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  const id = `burst-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const k = grow(t, 0, 28);
  const star = (r0: number, r1: number, n: number, seed: string) => `M${range(n * 2).map((i) => { const a = (i / (n * 2)) * Math.PI * 2; const r = (i % 2 ? r0 : r1) * (0.92 + random(`${seed}${i}`) * 0.16); return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; }).join("L")}Z`;
  return (
    <OnObject size={size} isBehind opacity={seen}>
      {/* ends above the text under the object */}
      <g transform={`translate(100 92) scale(1 ${flatten(room, 92, 136).toFixed(3)}) rotate(${Math.sin(t / 44) * 3 + (1 - k) * -34}) scale(${k * 0.84})`}>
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
export const Radar: React.FC<ObjectFx> = ({ size, room, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const k = grow(t, 0, 28);
  const turn = slowly(t, 3, 30); // once round in four seconds
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <g transform={`translate(100 92) scale(${(k * 0.9 * flatten(room, 92, 122)).toFixed(4)})`}>
        <circle r="132" fill="#E3F6EA" stroke={INK} strokeWidth="5" />
        {[98, 64, 30].map((r) => <circle key={r} r={r} fill="none" stroke="#8FD0A8" strokeWidth="2.6" />)}
        <path d="M-132 0 H132 M0 -132 V132" stroke="#8FD0A8" strokeWidth="2.6" />
        {range(36).map((i) => <path key={i} d={`M0 -132 V${i % 3 ? -126 : -119}`} stroke={INK} strokeWidth="2.6" transform={`rotate(${i * 10})`} />)}
        {range(isLite ? 5 : 11).map((i) => <path key={i} d={`M0 0 L0 -130 A130 130 0 0 0 ${-130 * Math.sin(Math.PI / 30)} ${-130 * Math.cos(Math.PI / 30)} Z`} fill={COLORS.green} opacity={0.44 * (1 - i / 11)} transform={`rotate(${turn - i * 6})`} />)}
        <path d="M0 0 V-130" stroke={COLORS.green} strokeWidth="5" transform={`rotate(${turn})`} />
        {[[40, 112], [118, 104], [205, 116], [286, 100], [330, 118]].map(([a, r], i) => {
          const since = (((turn - a) % 360) + 360) % 360;
          const isFound = turn > a;
          const glow = isFound ? soft(since, 0, 26) * (1 - soft(since, 40, 300)) : 0;
          const g = ((a - 90) * Math.PI) / 180;
          return <g key={i} transform={`translate(${Math.cos(g) * r} ${Math.sin(g) * r})`} opacity={glow}><circle r={7 + (1 - glow) * 9} fill="none" stroke={COLORS.green} strokeWidth="3" /><circle r="7" fill={i % 2 ? COLORS.yellow : COLORS.flagRed} stroke={INK} strokeWidth="3" /></g>;
        })}
      </g>
    </OnObject>
  );
};

/** Ink hits the paper behind the object: a splat with fingers, drops flying off, runs that creep down. */
export const InkSplash: React.FC<ObjectFx & { color?: string; dark?: string }> = ({ size, room, color = COLORS.blue, dark = COLORS.blueDeep, ...fx }) => {
  const { t, isLite, isOn, seen } = useSlowFx(fx, 0.5, { wake: 10 });
  if (!isOn) return null;
  const hit = EASE.out(ramp(t, 0, 15));
  const fingers = 17;
  const flat = flatten(room, 96, 130); // the splat and the drops stay below the site name
  const flatDrops = flatten(room, 96, 200);
  const edge = range(fingers * 2).map((i) => {
    const a = (i / (fingers * 2)) * Math.PI * 2;
    const r = i % 2 ? 80 + pick(i, "in") * 8 : 98 + pick(i, "out") ** 2 * 46;
    return [Math.cos(a) * r * hit, Math.sin(a) * r * 0.92 * hit * (i > fingers ? flat : 1)] as const;
  });
  const n = edge.length;
  const mid = (i: number) => [(edge[i % n][0] + edge[(i + 1) % n][0]) / 2, (edge[i % n][1] + edge[(i + 1) % n][1]) / 2];
  const splat = `M${mid(n - 1).map((v) => v.toFixed(2)).join(" ")}${edge.map((q, i) => `Q${q[0].toFixed(2)} ${q[1].toFixed(2)} ${mid(i).map((v) => v.toFixed(2)).join(" ")}`).join("")}Z`;
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <g transform="translate(100 96) scale(0.96)">
        {/* runs: thick ink creeps, slower and slower */}
        {[[-52, 26], [-14, 38], [34, 30], [66, 18]].map(([x, long], i) => { const l = long * grow(t, 9 + i * 3, 46 + i * 4); return l > 1 && <g key={x}><path d={`M${x} 60 V${66 + l}`} stroke={INK} strokeWidth="15" /><path d={`M${x} 60 V${66 + l}`} stroke={color} strokeWidth="9.4" /></g>; })}
        <path d={splat} fill={color} stroke={INK} strokeWidth="5" />
        <path d={splat} fill={dark} transform="translate(5 9) scale(0.84)" opacity="0.5" />
        <path d="M-66 -34 Q-54 -62 -26 -70" fill="none" stroke="#8FB8F4" strokeWidth="8" opacity={hit} />
        {range(isLite ? 8 : 18).map((i) => {
          const a = (0.88 + pick(i, "da") * 1.24) * Math.PI; // to the sides and up, never down into the text
          const v = 100 + pick(i, "dv") * 96;
          const k = EASE.out(ramp(t, 1, 22));
          const [x, y] = [Math.cos(a) * v * k, Math.sin(a) * v * k * flatDrops + 26 * soft(t, 4, 22)];
          const r = 3 + pick(i, "dr") ** 2 * 9;
          const pull = 1 + (1 - k) * 1.8; // drops are long while they fly
          return <ellipse key={i} rx={r * pull} ry={r} fill={color} stroke={INK} strokeWidth="3" transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(a * 180) / Math.PI})`} opacity={soft(t, 1, 5)} />;
        })}
      </g>
    </OnObject>
  );
};

/** Flames licking up behind the object: three layers, each with its own noise. "Hot" jobs, urgent things. */
export const Flames: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  const up = grow(t, 0, 40) * Math.min(1.3, power);
  const layer = (l: number, wide: number, high: number) => {
    const n = 5 - l;
    const w = (wide * 2) / n;
    let d = `M${100 - wide} 190`;
    for (let i = 0; i < n; i++) {
      const x = 100 - wide + i * w;
      const middle = 1 - Math.abs((i + 0.5) / n - 0.5) * 1.15;
      const h = high * middle * (0.7 + 0.46 * (0.5 + 0.5 * noise2D(`fl${l}${i}`, t / 24, i))) * up;
      // a wave runs up the tongue: its tip does later what its middle does now
      const wave = (late: number) => noise2D(`fx${l}${i}`, (t - late) / 26, 7) * w * 0.6;
      const [belly, lean] = [wave(0), wave(13)];
      // up one side to the tip, down into the notch to the next tongue
      d += ` C${x - w * 0.34 + belly * 0.4} ${190 - h * 0.5} ${x + w * 0.5 + belly * 0.7} ${190 - h * 0.6} ${x + w * 0.42 + lean} ${190 - h} C${x + w * 0.86 + belly * 0.8} ${190 - h * 0.72} ${x + w * 1.3 + belly * 0.4} ${190 - h * 0.46} ${x + w} ${190 - (i === n - 1 ? 0 : high * 0.2 * up)}`;
    }
    return `${d} Z`;
  };
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <path d={layer(0, 122, 226)} fill="#E5484F" stroke={INK} strokeWidth="5" />
      <path d={layer(1, 100, 172)} fill="#F08A3C" stroke="#B9461A" strokeWidth="3" />
      {!isLite && <path d={layer(2, 76, 116)} fill={COLORS.yellow} stroke="#D9782A" strokeWidth="3" />}
      {!isLite && range(9).map((i) => { const k = (t / 84 + pick(i, "e")) % 1; return <circle key={i} cx={100 + (pick(i, "ex") - 0.5) * 210 + Math.sin(t / 19 + i) * 9} cy={130 - k * 190} r={(1 - k) * 5 + 1} fill={i % 2 ? COLORS.yellow : "#F08A3C"} stroke={INK} strokeWidth="1.6" opacity={Math.sin(Math.PI * k) * up} />; })}
    </OnObject>
  );
};

/* ================================================================== around an object */
/** Dust pushed out at the foot of the object when it lands. */
export const SmokePuff: React.FC<ObjectFx> = ({ size, duration = 84, ...fx }) => {
  const { t, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.4, { wake: 10, fade: 44 });
  if (!isOn) return null;
  const puffs = range(isLite ? 8 : 16).map((i) => {
    const s = i % 2 ? 1 : -1;
    const late = Math.floor(i / 2) * 0.7;
    const age = Math.max(0, t - late);
    const v = 34 + pick(i, "sv") * 74;
    // a cloud of dust is braked like a blast: far at once, then it hangs and swells
    const way = 1.04 * (1 - Math.exp(-age / 7.5));
    const x = 100 + s * (26 + v * way * power);
    const y = 190 - pick(i, "sh") * 30 * way - age * 0.35;
    const r = (6 + pick(i, "sr") * 13) * (0.35 + way * 1.05) * (1 - soft(age, 14, 20) * 0.42) * soft(age, 0, 3);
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
      <OnObject size={size} isBehind opacity={seen}>{draw(puffs.filter((q) => q.i % 3 !== 0))}</OnObject>
      <OnObject size={size} opacity={seen}>{draw(puffs.filter((q) => q.i % 3 === 0))}</OnObject>
    </>
  );
};

/** Electricity crawls round the object: every arc is a broken line whose corners wander, as filmed in slow motion. */
export const Lightning: React.FC<ObjectFx> = ({ size, duration = 100, ...fx }) => {
  const { t, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 1, { fade: 30 });
  if (!isOn) return null;
  const arc = (from: number, to: number, r0: number, wild: number, seed: string) => {
    const n = 11;
    return range(n + 1).map((i) => {
      const a = ((mix(from, to, i / n) - 90) * Math.PI) / 180;
      const r = r0 + (i === 0 || i === n ? 0 : noise2D(`${seed}${i}`, t / 13, i) * wild * 0.62);
      return [100 + Math.cos(a) * r, 94 + Math.sin(a) * r * 0.9] as const;
    });
  };
  const above = (y: number) => (y < 186 ? y : 186 + 17 * (1 - Math.exp(-(y - 186) / 17))); // flat over the words, which stand below
  const path = (points: readonly (readonly [number, number])[]) => `M${points.map((q) => `${q[0].toFixed(2)} ${above(q[1]).toFixed(2)}`).join("L")}`;
  return (
    <OnObject size={size} opacity={seen * soft(t, 0, 16)}>
      {range(isLite ? 2 : 4).map((i) => {
        const from = i * 90 + t * (i % 2 ? 1.5 : -1.2);
        const alive = 0.55 + 0.45 * noise2D(`bolt${i}`, t / 17, 4); // the current swells and sinks
        const points = arc(from, from + 30 + 44 * soft(t, i * 3, 24), 112 + (i % 2) * 8, 26 * power, `b${i}`);
        const root = points[4 + (i % 3)];
        const a = Math.atan2(root[1] - 94, root[0] - 100) + noise2D(`t${i}`, t / 15, 2) * 0.6;
        const out = 27 * mix(0.35, 1.1, alive);
        const twig: (readonly [number, number])[] = [root, [root[0] + Math.cos(a + 0.4) * out * 0.48, root[1] + Math.sin(a + 0.4) * out * 0.48], [root[0] + Math.cos(a) * out, root[1] + Math.sin(a) * out]];
        return (
          <g key={i} fill="none">
            {[points, twig].map((q, k) => <path key={k} d={path(q)} stroke={INK} strokeWidth={k ? 7 : mix(8, 10.6, alive)} />)}
            {[points, twig].map((q, k) => <path key={k} d={path(q)} stroke={COLORS.yellow} strokeWidth={k ? 3.6 : mix(4, 6.4, alive)} />)}
            <path d={path(points)} stroke="#FFF9E3" strokeWidth={mix(0.9, 2.8, alive)} />
            {[points[0], points[points.length - 1]].map((q, k) => <circle key={k} cx={q[0]} cy={above(q[1])} r="5" fill={COLORS.blueLight} stroke={INK} strokeWidth="2.6" />)}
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
  const open = grow(t, 0, 34);
  const [rx, ry] = [138 * open, 40 * open];
  const placed = items.map((item, i) => {
    const a = (i / items.length) * Math.PI * 2 + slowly(t, 1 / 25, 30); // once round in about 5 seconds
    return { item, i, x: Math.cos(a) * rx, y: Math.sin(a) * ry, near: Math.sin(a) };
  });
  const half = (isFront: boolean) => (
    <g transform="translate(100 108) rotate(-11)">
      <path d={isFront ? `M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0` : `M${-rx} 0 A${rx} ${ry} 0 0 1 ${rx} 0`} fill="none" stroke="#9FB4DA" strokeWidth="3.4" strokeDasharray={isLite ? undefined : "3 9"} />
      {placed.filter((q) => (q.near >= 0) === isFront).map((q) => <g key={q.i} transform={`translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${(mix(0.72, 1.24, (q.near + 1) / 2) * Math.min(1, open)).toFixed(3)}) rotate(11)`}>{q.item}</g>)}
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
  const come = grow(t, 0, 22);
  const [there, home] = [ramp(t, 12, 58), ramp(t, 60, 104)];
  const y = mix(-2, 196, EASE.camera(there) - EASE.camera(home));
  const done = grow(t, 104, 24);
  const beam = Math.min(soft(t, 8, 12), 1 - soft(t, 98, 14));
  const out = (1 - come) * 26;
  return (
    <OnObject size={size} opacity={seen}>
      {[0, 1].map((up) => <linearGradient key={up} id={`${id}${up}`} x1="0" x2="0" y1={up} y2={1 - up}><stop offset="0" stopColor={COLORS.blue} stopOpacity="0" /><stop offset="1" stopColor={COLORS.blue} stopOpacity="0.42" /></linearGradient>)}
      {beam > 0 && (
        <g opacity={beam}>
          {/* the light trails behind the beam: the faster it goes, the longer */}
          {[there, home].map((p, up) => { const long = Math.sin(Math.PI * p); return long > 0.01 && <g key={up} opacity={long} transform={`translate(0 ${y}) scale(1 ${up ? long : -long})`}><rect x="-12" width="224" height="46" fill={`url(#${id}1)`} />{!isLite && range(8).map((i) => <path key={i} d={`M${4 + i * 27.4} 4 v36`} stroke="#fff" strokeWidth="1.6" opacity="0.7" />)}</g>; })}
          <path d={`M-14 ${y} H214`} stroke={INK} strokeWidth="8" /><path d={`M-14 ${y} H214`} stroke={COLORS.blueLight} strokeWidth="4.4" />
          {[-14, 214].map((x) => <circle key={x} cx={x} cy={y} r="7" fill={COLORS.blue} stroke={INK} strokeWidth="3" />)}
        </g>
      )}
      {[[0, 0, 1, 1], [200, 0, -1, 1], [0, 200, 1, -1], [200, 200, -1, -1]].map(([x, cy, dx, dy]) => (
        <g key={`${x}${cy}`} transform={`translate(${x - dx * (14 + out)} ${cy - dy * (10 + out)})`} fill="none" opacity={come}>
          <path d={`M0 ${dy * 34} V0 H${dx * 34}`} stroke={INK} strokeWidth="10" /><path d={`M0 ${dy * 34} V0 H${dx * 34}`} stroke={COLORS.blue} strokeWidth="5.4" /><path d={`M0 ${dy * 34} V0 H${dx * 34}`} stroke={COLORS.green} strokeWidth="5.4" opacity={done} />
        </g>
      ))}
      {done > 0 && <g transform={`translate(202 8) scale(${done})`}><circle r="27" fill={COLORS.green} stroke={INK} strokeWidth="5" /><path d="M-12 1 L-3.4 10 L13 -9" fill="none" stroke="#fff" strokeWidth="7.4" /></g>}
    </OnObject>
  );
};

/** The focus frame of a camera closes softly round the object, breathes once and turns green. */
export const Viewfinder: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const g = 16 + 34 * (1 - EASE.camera(ramp(t, 0, 40))) - 7 * swellAt(t, 36, 40);
  const low = 200 + 13 + 0.1 * (g - 16); // the lower edge comes from no further away: the words stand there
  const locked = soft(t, 48, 18);
  const corner = (x: number, y: number, dx: number, dy: number) => `M${x} ${y + dy * 30} V${y + dy * 9} Q${x} ${y} ${x + dx * 9} ${y} H${x + dx * 30}`;
  const all = [corner(-g, -g, 1, 1), corner(200 + g, -g, -1, 1), corner(-g, low, 1, -1), corner(200 + g, low, -1, -1)].join("");
  return (
    <OnObject size={size} opacity={seen * soft(t, 0, 16)}>
      <path d={all} fill="none" stroke={INK} strokeWidth="10" />
      <path d={all} fill="none" stroke={COLORS.yellow} strokeWidth="5.6" /><path d={all} fill="none" stroke={COLORS.green} strokeWidth="5.6" opacity={locked} />
      {!isLite && [[-g, 100, 1, 0], [200 + g, 100, -1, 0], [100, -g, 0, 1], [100, low, 0, -1]].map(([x, y, dx, dy]) => <path key={`${dx}${dy}`} d={`M${x} ${y} l${dx * 12} ${dy * 12}`} stroke={INK} strokeWidth="5" />)}
      {locked > 0 && <circle cx={200 + g} cy={-g - 16} r={6 * locked} fill={COLORS.green} stroke={INK} strokeWidth={3 * locked} />}
    </OnObject>
  );
};

/** The object stands on a polished floor: its mirror image fades out below it. `children` = the same object again. */
export const Reflection: React.FC<ObjectFx & { children: React.ReactNode }> = ({ size, children, ...fx }) => {
  const { t, isOn, seen, power } = useFx(fx);
  if (!isOn) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: size * 0.945, width: size, height: size * 0.36, overflow: "hidden", zIndex: -1, opacity: Math.min(0.5, 0.36 * power) * seen * soft(t, 0, 26), maskImage: "linear-gradient(180deg, #000 0%, transparent 92%)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size * 1.04, transform: `translateY(${-size * 0.09}px) scaleY(-1)` }}>{children}</div>
    </div>
  );
};
