import React from "react";
import { random } from "remotion";
import { EASE } from "./motion";
import { COLORS } from "./theme";
import { grow, slowly, soft, swellAt, useSlowFx } from "./slowMotion";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range, useFx } from "./vfxTools";

/**
 * Marks and small stories around one object. Drawn with a red marker: `MarkerCircle`, `MarkerArrows`, `MarkerRays`.
 * Behind it: `ClockSpin`, `GearWorks`, `Blueprint`, `GrowArrow`. Around it: `ShieldDome`, `QuestionMarks`,
 * `NotificationPop`, `Steam`, `NewSticker`. All stay above the text under the object (y < 214 on its 200 × 200 board).
 */
const RED = COLORS.flagRed;

/** A stroke of a felt pen: draws itself, a little uneven, darker where the pen was slow. */
const Pen: React.FC<{ d: string; p: number; w?: number; color?: string }> = ({ d, p, w = 7, color = RED }) => {
  if (p <= 0) return null;
  const dash = { pathLength: 1, strokeDasharray: "1 1.2", strokeDashoffset: 1 - p, fill: "none" } as const;
  return <g><path d={d} stroke="#fff" strokeWidth={w + 5} {...dash} /><path d={d} stroke={color} strokeWidth={w} {...dash} /><path d={d} stroke="#fff" strokeWidth={w * 0.22} opacity="0.4" {...dash} transform="translate(-0.8 -1.2)" /></g>;
};

/** Someone circles the object with a red marker, one and a quarter times round. "Look at this." */
export const MarkerCircle: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const n = 46;
  const at = range(n + 1).map((i) => {
    const a = (-118 + (i / n) * 452) * (Math.PI / 180);
    const off = 1 + (i / n) * 0.075 + (random(`mc${Math.floor(i / 6)}`) - 0.5) * 0.03;
    return [100 + Math.cos(a) * 122 * off, 98 + Math.sin(a) * 104 * off] as const;
  });
  const d = `M${at[0].map((v) => v.toFixed(1)).join(" ")}${at.slice(1).map((q, i) => { const m = at[Math.min(n, i + 2)]; return `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${((q[0] + m[0]) / 2).toFixed(1)} ${((q[1] + m[1]) / 2).toFixed(1)}`; }).join("")}`;
  return <OnObject size={size} opacity={seen}><Pen d={d} p={EASE.camera(ramp(t, 0, 54))} w={8} /></OnObject>;
};

/** Two or three curved arrows are drawn towards the object and then nudge at it. */
export const MarkerArrows: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const arrows: [string, string, number, number, number][] = [
    ["M-62 -6 C-34 -34 -6 -18 14 22", "M-10 17 L15 25 L22 -1", 0, 0.7, 0.72],
    ["M262 -6 C234 -34 206 -18 186 22", "M210 17 L185 25 L178 -1", 16, -0.7, 0.72],
    ["M-66 178 C-40 206 -14 190 4 160", "M-20 162 L6 157 L10 184", 32, 0.7, -0.5],
  ];
  return (
    <OnObject size={size} opacity={seen}>
      {arrows.slice(0, isLite ? 2 : 3).map(([shaft, head, late, dx, dy]) => {
        const k = t - late;
        const nudge = k > 52 ? swellAt((k - 52) % 78, 0, 56) * 7 : 0;
        return <g key={shaft} transform={`translate(${dx * nudge} ${dy * nudge})`}><Pen d={shaft} p={EASE.camera(ramp(k, 0, 30))} w={8} /><Pen d={head} p={grow(k, 26, 20)} w={8} /></g>;
      })}
    </OnObject>
  );
};

/** Short strokes flick out round the object, twice in a while: surprise, "ta-da". */
export const MarkerRays: React.FC<ObjectFx & { color?: string }> = ({ size, color = RED, ...props }) => {
  const { t, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const c = t % 104;
  const out = grow(c, 0, 30);
  const gone = EASE.camera(ramp(c, 34, 72));
  if (gone >= 1) return null;
  const n = isLite ? 9 : 15;
  return (
    <OnObject size={size} opacity={seen}>
      {range(n).map((i) => {
        const a = mix(-206, 26, i / (n - 1)) * (Math.PI / 180); // over the top from one side to the other
        const long = i % 2 ? 24 : 38;
        const [r0, r1] = [112 + gone * long * 0.9, 112 + out * long];
        if (r1 - r0 < 1) return null;
        const p = (r: number) => `${(100 + Math.cos(a) * r * 1.06).toFixed(1)} ${(104 + Math.sin(a) * r).toFixed(1)}`;
        return <g key={i} opacity={soft(r1 - r0, 1, 9)}><path d={`M${p(r0)} L${p(r1)}`} stroke={INK} strokeWidth={i % 2 ? 9 : 12} /><path d={`M${p(r0)} L${p(r1)}`} stroke={i % 2 ? COLORS.yellow : color} strokeWidth={i % 2 ? 4.4 : 7} /></g>;
      })}
    </OnObject>
  );
};

/** A big clock behind the object: the hands run through hours and brake softly. Deadlines, waiting, time saved. */
export const ClockSpin: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const k = grow(t, 0, 28);
  const run = EASE.camera(ramp(t, 8, 124)) * 3; // three hours pass, then normal time
  const minute = run * 360 + slowly(t - 110, 0.1, 30);
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <g transform={`translate(100 92) scale(${k * 0.95})`}>
        <circle r="126" fill={COLORS.blue} stroke={INK} strokeWidth="5" /><circle r="110" fill="#fff" stroke={INK} strokeWidth="4" />
        {range(60).map((i) => <path key={i} d={`M0 -104 V${i % 5 ? -98 : -86}`} stroke={INK} strokeWidth={i % 5 ? 2.2 : i % 15 ? 5 : 8} transform={`rotate(${i * 6})`} />)}
        {/* time that has gone by, as a slice behind the hand */}
        {range(9).map((i) => <path key={i} d="M0 0 L0 -94" stroke={COLORS.blueLight} strokeWidth="10" opacity={0.34 * (1 - i / 9) * Math.sin(Math.PI * ramp(t, 8, 124))} transform={`rotate(${minute - i * 6})`} />)}
        <path d="M0 14 V-62" stroke={INK} strokeWidth="12" transform={`rotate(${minute / 12 + 300})`} />
        <path d="M0 20 V-92" stroke={INK} strokeWidth="8" transform={`rotate(${minute})`} />
        <path d="M0 26 V-96" stroke={RED} strokeWidth="3.4" transform={`rotate(${slowly(t, 1.6, 30)})`} /><circle r="9" fill={RED} stroke={INK} strokeWidth="4" />
      </g>
    </OnObject>
  );
};

const Cog: React.FC<{ x: number; y: number; r: number; teeth: number; turn: number; fill: string; shade: string }> = ({ x, y, r, teeth, turn, fill, shade }) => {
  const rim = range(teeth).flatMap((i) => ([[-0.34, 0.9], [-0.2, 1.08], [0.2, 1.08], [0.34, 0.9]] as const).map(([a, k]) => { const g = ((i + a) / teeth) * Math.PI * 2; return `${(Math.cos(g) * r * k).toFixed(1)} ${(Math.sin(g) * r * k).toFixed(1)}`; }));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={`M${rim.join("L")}Z`} fill={fill} stroke={INK} strokeWidth="4.4" />
      <circle r={r * 0.7} fill={shade} stroke={INK} strokeWidth="3" />
      {range(5).map((i) => <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * r * 0.46} cy={Math.sin((i / 5) * Math.PI * 2) * r * 0.46} r={r * 0.13} fill="#fff" stroke={INK} strokeWidth="2.8" />)}
      <circle r={r * 0.2} fill="#C3CBD8" stroke={INK} strokeWidth="3.4" />
    </g>
  );
};
/** Three gears that really mesh turn behind the object: each one the other way, the small one faster. */
export const GearWorks: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const k = (late: number) => grow(t, late, 28);
  const a = slowly(t, 0.95, 40);
  // speed follows from the number of teeth: 18 : 12 : 10
  const cogs: [number, number, number, number, number, string, string][] = [[52, 62, 72, 18, a, COLORS.blueLight, "#CFE0FB"], [167, 84, 48, 12, -a * 1.5 + 12, COLORS.yellow, "#FFF4D6"], [138, -8, 40, 10, a * 1.8 + 8, "#F48A8F", "#FBD5D7"]];
  return (
    <OnObject size={size} isBehind opacity={seen}>
      {cogs.map(([x, y, r, teeth, turn, fill, shade], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k(i * 7)}) translate(${-x} ${-y})`}><Cog x={x} y={y} r={r} teeth={teeth} turn={turn} fill={fill} shade={shade} /></g>)}
    </OnObject>
  );
};

/** A technical drawing builds up behind the object: grid, outline circle, measures. Engineering, planning, precision. */
export const Blueprint: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const open = grow(t, 0, 32);
  const [w, h] = [292 * open, 226];
  const [x0, x1] = [100 - w / 2, 100 + w / 2];
  const draw = (from: number, to: number) => ({ pathLength: 1, strokeDasharray: "1 1.2", strokeDashoffset: 1 - EASE.camera(ramp(t, from * 1.9, to * 1.9)), fill: "none" }) as const;
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <rect x={x0 + 5} y={-20 + 6} width={w} height={h} rx="4" fill={INK} opacity="0.16" />
      <rect x={x0} y="-20" width={w} height={h} rx="4" fill="#2F6BD8" stroke={INK} strokeWidth="5" />
      {!isLite && range(23).map((i) => { const x = 100 + (i - 11) * 13; return x > x0 + 4 && x < x1 - 4 ? <path key={i} d={`M${x} -16 V202`} stroke="#fff" strokeWidth={i % 4 === 3 ? 1.5 : 0.7} opacity={0.34 * Math.min(1, (x - x0 - 4) / 16, (x1 - 4 - x) / 16)} /> : null; })}
      {!isLite && range(16).map((i) => <path key={i} d={`M${x0 + 3} ${-7 + i * 13.6} H${x1 - 3}`} stroke="#fff" strokeWidth={i % 4 === 3 ? 1.5 : 0.7} opacity="0.34" />)}
      <g stroke="#fff" strokeWidth="2.6">
        <circle cx="100" cy="94" r="92" {...draw(12, 40)} /><path d="M-24 94 H224 M100 -14 V200" strokeWidth="1.8" strokeDasharray="12 5 3 5" opacity={soft(t, 28, 26)} />
        {/* measures with their arrow heads */}
        <path d="M8 -4 V-16 M192 -4 V-16 M10 -10 H190" {...draw(30, 48)} /><path d="M20 -14 L10 -10 L20 -6 M180 -14 L190 -10 L180 -6" fill="none" opacity={soft(t, 84, 16)} />
        <path d="M222 4 H234 M222 184 H234 M228 6 V182" {...draw(38, 56)} /><path d="M224 16 L228 6 L232 16 M224 172 L228 182 L232 172" fill="none" opacity={soft(t, 98, 16)} />
        <path d="M165 28 L200 6 H226" {...draw(46, 58)} />
        <path d="M-38 168 H4 V198 H-38 Z M-38 178 H4 M-38 188 H4 M-18 168 V198" {...draw(24, 44)} strokeWidth="2" />
      </g>
      {[[x0 + 7, -13], [x1 - 7, -13], [x0 + 7, 199], [x1 - 7, 199]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.6" fill={COLORS.yellow} stroke={INK} strokeWidth="2.4" />)}
    </OnObject>
  );
};

/** Bars grow and an arrow climbs over them, behind the object. Rising pay, more jobs, growth. */
export const GrowArrow: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const bars = [44, 66, 58, 92, 118, 158];
  const p = EASE.camera(ramp(t, 30, 100));
  const points = [[-46, 146], [-8, 116], [34, 128], [78, 88], [128, 62], [212, -14]] as const;
  const legs = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
  const whole = legs.reduce((a, b) => a + b, 0);
  /** The point after `way` units of the line, and the leg it lies on. */
  const along = (way: number) => {
    let left = Math.min(whole, Math.max(0, way));
    let i = 0;
    while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
    const f = left / legs[i];
    return { i, x: mix(points[i][0], points[i + 1][0], f), y: mix(points[i][1], points[i + 1][1], f) };
  };
  const { i, ...tip } = along(p * whole);
  const head = [tip.x, tip.y];
  // the head turns before and after a corner, not in it
  const [a, b] = [along(Math.min(p * whole - 16, whole - 32)), along(Math.max(32, p * whole + 16))];
  const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const d = `M${[...points.slice(0, i + 1).map((q) => q.join(" ")), head.join(" ")].join("L")}`;
  const bob = Math.sin((t - 100) / 26) * 3 * soft(t, 100, 40);
  return (
    <OnObject size={size} isBehind opacity={seen}>
      {bars.map((h, n) => { const g = grow(t, n * 6, 34) * h; return <g key={n}><rect x={-52 + n * 52} y={190 - g} width="40" height={Math.max(0, g)} fill={n === 5 ? COLORS.yellow : n % 2 ? "#A9C8F6" : COLORS.blueLight} stroke={INK} strokeWidth="4.4" />{g > 22 && <path d={`M${-44 + n * 52} ${200 - g} v${g * 0.5}`} stroke="#fff" strokeWidth="5" opacity={0.7 * soft(g, 22, 20)} />}</g>; })}
      <path d="M-62 191 H262" stroke={INK} strokeWidth="6" />
      {p > 0 && <g transform={`translate(0 ${bob})`} opacity={soft(t, 32, 14)}><path d={d} fill="none" stroke={INK} strokeWidth="18" /><path d={d} fill="none" stroke={COLORS.green} strokeWidth="10" /><path d="M-10 -21 L30 0 L-10 21 Z" fill={COLORS.green} stroke={INK} strokeWidth="5" transform={`translate(${head[0]} ${head[1]}) rotate(${turn})`} /></g>}
    </OnObject>
  );
};

/** A glass dome closes over the object; what flies at it bounces off. Insurance, rights, protection, savings. */
export const ShieldDome: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, real, isLite, isOn, seen } = useSlowFx(props, 0.42);
  if (!isOn) return null;
  const up = EASE.camera(ramp(real, 0, 44));
  const r = 118;
  const point = (deg: number, k = 1) => [100 + Math.cos((deg * Math.PI) / 180) * r * k, 178 + Math.sin((deg * Math.PI) / 180) * r * 1.42 * k] as const;
  const arc = (a: number, b: number, k = 1) => `M${range(25).map((i) => point(mix(a, b, i / 24), k).map((v) => v.toFixed(1)).join(" ")).join("L")}`;
  const hits = [[214, 22], [322, 46], [262, 70]] as const;
  return (
    <>
      <OnObject size={size} isBehind opacity={seen}><path d={`${arc(180, 360)} Z`} fill="#CFE0FB" opacity={0.55 * up} /><ellipse cx="100" cy="184" rx={132 * up} ry="15" fill="#B9CFF2" stroke={INK} strokeWidth="4.4" /></OnObject>
      <OnObject size={size} opacity={seen}>
        {/* both halves close at the top */}
        {[180, 360].map((a) => <g key={a} fill="none"><path d={arc(a, mix(a, 270, up))} stroke={INK} strokeWidth="9" /><path d={arc(a, mix(a, 270, up))} stroke={COLORS.blueLight} strokeWidth="4.6" /></g>)}
        <path d={arc(202, 236, 0.9)} fill="none" stroke="#fff" strokeWidth="7" opacity={up * 0.9} /><path d={arc(240, 246, 0.9)} fill="none" stroke="#fff" strokeWidth="7" opacity={up * 0.9} />
        {hits.slice(0, isLite ? 2 : 3).map(([deg, at], i) => {
          const c = ((t - at + 10) % 96) - 10; // comes again every 96 frames
          if (t < at - 10 || c > 26) return null;
          const [x, y] = point(deg, 1.06);
          const g = (deg * Math.PI) / 180;
          // it comes straight in, is braked by the air in front of the glass, turns round and falls
          const far = 5 * c + 20 * Math.log(1 + Math.exp(-c)) - 11.2;
          const [px, py] = [x + Math.cos(g) * far, y + Math.sin(g) * far + 0.42 * Math.max(0, c) ** 2];
          return (
            <g key={deg}>
              {c >= 0 && c < 14 && [0, 5].map((l) => { const w = c - l; return w > 0 ? <path key={l} d={arc(deg - w * 3.4, deg + w * 3.4, 1.005)} fill="none" stroke={i % 2 ? COLORS.yellow : "#fff"} strokeWidth={9 - w * 0.5} opacity={soft(w, 0, 3) * (1 - soft(c, 3, 11))} /> : null; })}
              <g transform={`translate(${px} ${py}) rotate(${t * 11})`} opacity={soft(c, -10, 5) * (1 - soft(c, 12, 14))}><path d="M0 -15 L4 -5 L14 -8 L7 1 L15 10 L4 7 L0 17 L-5 7 L-15 9 L-7 1 L-14 -9 L-4 -5 Z" fill={i % 2 ? "#F08A3C" : RED} stroke={INK} strokeWidth="4" /></g>
            </g>
          );
        })}
      </OnObject>
    </>
  );
};

/** Question marks rise round the object, sway and dissolve. "But how does it work?" */
export const QuestionMarks: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isLite, isOn, seen } = useSlowFx(props, 0.5);
  if (!isOn) return null;
  return (
    <OnObject size={size} opacity={seen}>
      {range(isLite ? 5 : 8).map((i) => {
        const every = 84;
        const age = t - i * 9;
        if (age < 0) return null;
        const c = age % every;
        const s = i % 2 ? 1 : -1;
        const x = 100 + s * (104 + pick(i, "qx") * 46) + Math.sin(c / 9 + i) * 7;
        const y = 168 - pick(i, "qy") * 40 - c * 1.75;
        const k = grow(c, 0, 14) * (0.72 + pick(i, "qk") * 0.55) * (1 + soft(c, 56, 20) * 0.25);
        return <text key={i} x="0" y="22" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="64" fill={[COLORS.yellow, COLORS.blueLight, "#F48A8F"][i % 3]} stroke={INK} strokeWidth="9" paintOrder="stroke" opacity={1 - soft(c, 56, 18)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.sin(c / 8 + i) * 13).toFixed(1)}) scale(${k.toFixed(3)})`}>?</text>;
      })}
    </OnObject>
  );
};

const NOTES: [number, number, string, React.ReactNode][] = [
  [-34, 16, COLORS.blue, <path key="m" d="M-14 -9 H14 V10 H-14 Z M-14 -8 L0 3 L14 -8" fill="none" stroke="#fff" strokeWidth="4.4" />],
  [230, -4, COLORS.green, <path key="t" d="M-11 1 L-3 9 L12 -8" fill="none" stroke="#fff" strokeWidth="6.4" />],
  [-38, 90, RED, <path key="h" d="M0 12 C-18 0 -17 -13 -6 -13 C-2 -13 0 -10 0 -7 C0 -10 2 -13 6 -13 C17 -13 18 0 0 12 Z" fill="#fff" />],
  [234, 78, COLORS.yellow, <path key="b" d="M-12 7 H12 C8 3 9 -2 8 -6 C7 -14 -7 -14 -8 -6 C-9 -2 -8 3 -12 7 Z M-3.4 11 Q0 15 3.4 11" fill="#fff" stroke={INK} strokeWidth="3" />],
  [-28, 162, "#8566B8", <path key="c" d="M-13 -9 H13 V6 H-1 L-8 13 V6 H-13 Z" fill="#fff" stroke="#fff" strokeWidth="2" />],
  [226, 156, "#F08A3C", <path key="s" d="M0 -14 L4 -5 L14 -4 L7 3 L9 13 L0 8 L-9 13 L-7 3 L-14 -4 L-4 -5 Z" fill="#fff" />],
];
/** Messages, ticks, hearts and bells pop up round the object as on a busy phone. Replies, job alerts, comments. */
export const NotificationPop: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  return (
    <OnObject size={size} opacity={seen}>
      {NOTES.slice(0, isLite ? 4 : 6).map(([x, y, color, mark], i) => {
        const age = t - i * 11;
        if (age < 0) return null;
        const k = grow(age, 0, 26);
        const count = 1 + Math.floor(ramp(age, 26, 130) * (3 + pick(i, "nc") * 6));
        const ring = EASE.out(ramp(age, 8, 46));
        return (
          <g key={i} transform={`translate(${x} ${(y + Math.sin(t / 32 + i * 1.6) * 4).toFixed(1)}) scale(${k.toFixed(3)}) rotate(${((1 - k) * -18).toFixed(1)})`}>
            {ring > 0 && ring < 1 && <circle r={24 + ring * 22} fill="none" stroke={color} strokeWidth={6 * (1 - ring)} />}
            <path d={`M-27 -20 Q-27 -28 -19 -28 H19 Q27 -28 27 -20 V16 Q27 24 19 24 H${x < 100 ? 12 : -4} L${x < 100 ? 20 : -20} 37 L${x < 100 ? -2 : -12} 24 H-19 Q-27 24 -27 16 Z`} fill={color} stroke={INK} strokeWidth="4.6" /><g transform="translate(0 -2)">{mark}</g>
            <circle cx="25" cy="-26" r="12.4" fill={RED} stroke={INK} strokeWidth="3.6" /><text x="25" y="-19.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="19" fill="#fff">{count}</text>
          </g>
        );
      })}
    </OnObject>
  );
};

/** Steam curls up from the object: coffee, soup, a hot topic. */
export const Steam: React.FC<ObjectFx> = ({ size, ...props }) => {
  const { t, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  return (
    <OnObject size={size} opacity={seen}>
      {range(isLite ? 3 : 5).map((i) => {
        const c = (t + i * 57) % 150;
        const k = c / 150;
        const x = 100 + (i - (isLite ? 1 : 2)) * 27;
        const y = 48 - k * 42;
        // the curl runs up the wisp while it rises: wider and slower at the top, thin at both ends
        const middle = range(17).map((n) => { const h = n / 16; return { x: Math.sin(h * 5.4 - t / 17 + i * 2) * (2 + 11 * h) * (0.7 + 0.5 * k) + Math.sin(t / 41 + i) * 7 * h * h, y: -h * 48, w: Math.sin(Math.PI * Math.min(1, 0.08 + h * 0.92)) ** 0.7 * (4.4 - 1.2 * k) }; }); // ends below the brand mark
        const d = `M${[...middle.map((q) => `${(q.x - q.w).toFixed(1)} ${q.y.toFixed(1)}`), ...middle.reverse().map((q) => `${(q.x + q.w).toFixed(1)} ${q.y.toFixed(1)}`)].join("L")}Z`;
        return <g key={i} transform={`translate(${x} ${y})`} opacity={Math.sin(Math.PI * k) ** 1.4 * soft(t, 0, 30)}><path d={d} fill="#9FB4DA" stroke="#9FB4DA" strokeWidth="5" /><path d={d} fill="#fff" /></g>;
      })}
    </OnObject>
  );
};

/** A round sticker is laid onto the corner of the object and its edge lifts again and again. */
export const NewSticker: React.FC<ObjectFx & { text?: string }> = ({ size, text = "NEU", ...props }) => {
  const { t, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const k = EASE.camera(ramp(t, 0, 28));
  const land = 1 + (1 - k) * 0.7; // from in front of the picture onto the object
  const curl = t > 34 ? 0.5 - 0.5 * Math.cos((t - 34) / 32) : 0;
  const edge = `M${range(48).map((i) => { const a = (i / 48) * Math.PI * 2; const r = i % 2 ? 43 : 48; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L")}Z`;
  const ring = EASE.out(ramp(t, 24, 54));
  return (
    <OnObject size={size} opacity={seen * soft(t, 0, 16)}>
      <g transform={`translate(182 24) rotate(${14 + (1 - k) * 40}) scale(${land.toFixed(3)})`}>
        {ring > 0 && ring < 1 && range(8).map((i) => <path key={i} d={`M0 ${-56 - ring * 10} v${-12 * (1 - ring)}`} stroke={INK} strokeWidth="5" opacity={Math.min(1, ring * 5) * (1 - ring)} transform={`rotate(${i * 45})`} />)}
        <path d={edge} fill={INK} opacity="0.2" transform={`translate(${4 + (land - 1) * 12} ${6 + (land - 1) * 12})`} />
        <path d={edge} fill={RED} stroke={INK} strokeWidth="4.6" /><circle r="35" fill="none" stroke="#fff" strokeWidth="2.6" strokeDasharray="5 4" />
        <text y="13.5" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={text.length > 3 ? 100 / text.length : 39} letterSpacing="1.4" fill="#fff">{text}</text>
        {/* the lower edge comes off the paper: its white back shows */}
        <path d={`M${20 + curl * 4} ${43 - curl * 2} Q${30 - curl * 10} ${30 - curl * 9} ${43 - curl * 2} ${20 + curl * 4} Z`} fill="#F4F6FA" stroke={INK} strokeWidth="3.6" />
      </g>
    </OnObject>
  );
};
