import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { BACK_WAY, BUMPERS, INSERTS, LIT_FROM, LOOP, R, ballAt, flipperAt, lampAt, lookAt, plungerAt, ringAt, scoreAt, shakeAt, speedAt } from "./pinballMotion";

/**
 * A pinball table from above that plays itself: plunger, arch, a storm between three bumpers, three saves by the
 * flippers, the drain, and the ball coming back under the apron. On the right the score reels (they count more slowly
 * than the ball hits) and a magnifier that follows the ball. The ball's way is calculated: pinballMotion.ts.
 */
const TEAL = "#1F6F78";
const CREAM = "#F2E3BE";
const RED = "#D8432F";
const GOLD = "#FFC53D";
const STEEL = "#B9C0CA";
const WOOD = "#8A552F";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const RAD = Math.PI / 180;
const mixHex = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
const FIELD = "M10 58 A46 46 0 0 1 102 58 V204 H10 Z";

const Field = ({ f }: { f: number }) => {
  const ball = ballAt(f);
  const speed = speedAt(f);
  const tip = plungerAt(f);
  const gate = f > 5 && f < 40 ? -70 * Math.exp(-(f - 5) / 9) * Math.cos((f - 5) * 0.55) : 0;
  const near = BUMPERS.map(([x, y], j) => ({ j, d: Math.hypot(ball.x - x, ball.y - y), a: Math.atan2(y - ball.y, x - ball.x) })).sort((p, q) => p.d - q.d)[0];
  const off = f > 356 ? ease(f, 356, 372) : 0; // lamps go out before the next ball
  return (
    <g>
      <path d={FIELD} fill={TEAL} />
      <g clipPath="url(#pin-field)">
        {/* printed field: sun, rays, garden beds */}
        {range(11).map((i) => <path key={i} d={`M56 58 L${f2(56 + Math.cos((i * 18 + 180) * RAD) * 60)} ${f2(58 + Math.sin((i * 18 + 180) * RAD) * 60)} L${f2(56 + Math.cos((i * 18 + 189) * RAD) * 60)} ${f2(58 + Math.sin((i * 18 + 189) * RAD) * 60)} Z`} fill="#2A8791" />)}
        <circle cx="56" cy="58" r="25" fill={GOLD} stroke={INK} strokeWidth="1" /><circle cx="56" cy="58" r="19" fill="#FFDD7A" />
        <path d="M10 92 Q56 78 102 92 V132 Q56 118 10 132 Z" fill={CREAM} stroke={INK} strokeWidth="1" />{range(8).map((i) => <path key={i} d={`M${16 + i * 11} 98 q3 -5 6 0 q-3 4 -6 0 M${19 + i * 11} 100 v9`} fill="#5FA862" stroke="#2E7D4F" strokeWidth="0.9" />)}
        <path d="M30 172 L56 132 L82 172 Z" fill="#17555C" /><path d="M40 166 l6 -9 M72 166 l-6 -9 M50 160 h12" stroke={CREAM} strokeWidth="1.4" opacity="0.45" />
        {INSERTS.map(([x, y], i) => { const lit = f >= LIT_FROM[i] ? Math.min(1, (f - LIT_FROM[i]) / 4) * (1 - off) : 0; return <g key={i}><circle cx={x} cy={y} r="3.4" fill={mixHex("#7A5A22", "#FFE9A0", lit)} stroke={INK} strokeWidth="0.8" /><circle cx={x} cy={y} r="5.4" fill="#FFE9A0" opacity={f2(lit * 0.28)} /></g>; })}
      </g>
      {/* apron with its cards, outhole, the covered way back */}
      <path d="M10 150 L37 172 V177 L48 190 V204 H10 Z M94.5 156 L75 172 V177 L64 190 V204 H94.5 Z" fill={CREAM} {...line} strokeWidth="1.4" /><path d="M48 190 H64 V204 H48 Z" fill="#12222A" stroke={INK} strokeWidth="1.2" />
      <path d="M15 178 l14 10 v10 h-14 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" /><path d="M17 186 h9 M17 190 h9 M17 194 h6" stroke={STEEL} strokeWidth="0.9" />
      <path d={`M${BACK_WAY.map((p) => p.join(" ")).join(" L")}`} fill="none" stroke="#12222A" strokeWidth="6.4" strokeLinejoin="round" strokeLinecap="round" />
      {ball.hidden && <circle cx={f2(ball.x)} cy={f2(ball.y)} r={R} fill="#8E96A3" />}
      <path d={`M${BACK_WAY.map((p) => p.join(" ")).join(" L")}`} fill="none" stroke={CREAM} strokeWidth="6.4" strokeDasharray="1.5 2.3" strokeLinejoin="round" opacity="0.8" />
      <rect x="70" y="181" width="12" height="4.4" rx="2.2" fill="#BFE3D0" stroke={INK} strokeWidth="0.7" /><circle cx={f2(76 + shakeAt(f) * 4)} cy="183.2" r="1.3" fill={PAPER} stroke={INK} strokeWidth="0.4" />
      {/* launch lane, plunger with spring and cam, wire gate */}
      <path d="M94.5 114 V204 H102 V58" fill="#17555C" stroke="none" /><path d="M94.5 114 V156" {...line} strokeWidth="2.2" /><path d="M94.5 114 V156" stroke={STEEL} strokeWidth="0.9" />
      <path d={`M98 ${f2(tip + 1)} ${range(7).map((i) => `L${i % 2 ? 100.4 : 95.6} ${f2(tip + 1.5 + ((190 - tip - 2) * (i + 0.5)) / 7)}`).join(" ")} L98 190`} fill="none" stroke={STEEL} strokeWidth="1" strokeLinejoin="round" /><path d={`M98 ${f2(tip)} V204`} stroke={INK} strokeWidth="1.5" /><rect x="95.6" y={f2(tip)} width="4.8" height="2" rx="0.8" fill={RED} stroke={INK} strokeWidth="0.8" /><rect x="95" y="189" width="6" height="3" fill={STEEL} stroke={INK} strokeWidth="0.8" />
      <g transform={`translate(98 198) rotate(${f2(f > 380 ? (f - 380) * 9 : 0)})`}><ellipse cx="1" rx="3" ry="2.2" fill={GOLD} stroke={INK} strokeWidth="0.8" /><circle r="0.8" fill={INK} /></g>
      <path d="M94.5 113 L102 111" stroke={INK} strokeWidth="1.2" transform={`rotate(${f2(gate)} 94.5 113)`} />
      {/* slingshots */}
      {[[[22, 140], [36, 162], [20, 153]], [[90, 140], [76, 162], [92, 153]]].map((p, i) => <g key={i}><path d={`M${p.map((q) => q.join(" ")).join(" L")} Z`} fill={RED} stroke={PAPER} strokeWidth="2.6" strokeLinejoin="round" /><path d={`M${p.map((q) => q.join(" ")).join(" L")} Z`} fill="none" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />{p.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.5" fill={STEEL} stroke={INK} strokeWidth="0.7" />)}</g>)}
      <path d="M10 150 L37 172 M102 150 L94.5 156 L75 172" fill="none" {...line} strokeWidth="2.6" /><path d="M10 150 L37 172 M94.5 156 L75 172" fill="none" stroke={STEEL} strokeWidth="1.1" />
      {/* bumpers: skirt ring that comes down, cap with star and lamp */}
      {BUMPERS.map(([x, y], j) => { const ring = ringAt(j, f); const lamp = lampAt(j, f); const cap = j === 1 ? GOLD : RED; return (
        <g key={j} transform={`translate(${x} ${y})`}>
          <circle cx="1.2" cy="1.4" r={f2(8.5 * ring)} fill={INK} opacity="0.3" /><circle r={f2(8.5 * ring)} fill={PAPER} {...line} strokeWidth="1.2" />{range(8).map((i) => <path key={i} d={`M${f2(Math.cos(i * 45 * RAD) * 6.3 * ring)} ${f2(Math.sin(i * 45 * RAD) * 6.3 * ring)} L${f2(Math.cos(i * 45 * RAD) * 8.2 * ring)} ${f2(Math.sin(i * 45 * RAD) * 8.2 * ring)}`} stroke={cap} strokeWidth="1.5" />)}
          <circle r="10.5" fill="#FFF1B8" opacity={f2(lamp * 0.35)} /><circle r="6" fill={mixHex(cap, "#FFF6D6", lamp * 0.62)} {...line} strokeWidth="1.2" />
          <path d={`M${range(10).map((i) => `${f2(Math.sin(i * 36 * RAD) * (i % 2 ? 1.6 : 3.9))} ${f2(-Math.cos(i * 36 * RAD) * (i % 2 ? 1.6 : 3.9))}`).join(" L")} Z`} fill={PAPER} stroke={INK} strokeWidth="0.6" />
        </g>
      ); })}
      {/* flippers */}
      {[0, 1].map((side) => { const a = 28 - 60 * flipperAt(side, f); const k = side ? -1 : 1; return <g key={side} transform={`translate(${side ? 75 : 37} 172) scale(${k} 1) rotate(${f2(a)})`}><path d="M0 -2.7 L16 -1.6 A1.6 1.6 0 0 1 16 1.6 L0 2.7 A2.7 2.7 0 0 1 0 -2.7 Z" fill={RED} {...line} strokeWidth="1.1" /><path d="M0 -1.2 L15.6 -0.5 A0.5 0.5 0 0 1 15.6 0.5 L0 1.2 A1.2 1.2 0 0 1 0 -1.2 Z" fill={PAPER} stroke={INK} strokeWidth="0.5" /><circle r="1" fill={INK} /></g>; })}
      {/* the ball: its shine does not turn with it */}
      {!ball.hidden && (
        <g>
          {speed > 5 && [1, 2, 3].map((k) => { const b = ballAt(Math.max(0, f - k * 0.5)); return <circle key={k} cx={f2(b.x)} cy={f2(b.y)} r={R} fill="#E8EDF4" opacity={[0.25, 0.12, 0.05][k - 1]} />; })}
          <ellipse cx={f2(ball.x + 1.5)} cy={f2(ball.y + 1.6)} rx={R} ry={R * 0.8} fill={INK} opacity="0.32" />
          <circle cx={f2(ball.x)} cy={f2(ball.y)} r={R} fill="url(#pin-ball)" stroke={INK} strokeWidth="0.75" />
          {near.d < 26 && <path d={`M${f2(ball.x + Math.cos(near.a - 0.7) * 1.7)} ${f2(ball.y + Math.sin(near.a - 0.7) * 1.7)} A1.7 1.7 0 0 1 ${f2(ball.x + Math.cos(near.a + 0.7) * 1.7)} ${f2(ball.y + Math.sin(near.a + 0.7) * 1.7)}`} fill="none" stroke={near.j === 1 ? GOLD : "#FF7A66"} strokeWidth="0.7" strokeLinecap="round" opacity={f2(1 - near.d / 26)} />}
          <circle cx={f2(ball.x - 0.8)} cy={f2(ball.y - 0.9)} r="0.62" fill={PAPER} />
        </g>
      )}
    </g>
  );
};

export const PinballObject: Draw = ({ t }) => {
  const f = Math.max(0, t) % LOOP;
  const shake = shakeAt(f);
  const look = lookAt(f);
  const score = scoreAt(f);
  const drums = [0, score.thousands, score.hundreds, 0, 0];
  const bob = (f > 84 && f < 150 ? 2.4 * Math.sin((f - 84) * 0.42) * Math.exp(-Math.max(0, f - 96) / 16) : 0) + shake * 2;
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="pin-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <clipPath id="pin-field"><path d={FIELD} /></clipPath>
        <clipPath id="pin-lens"><circle cx="152" cy="118" r="29" /></clipPath>
        <clipPath id="pin-reels"><rect x="125" y="50" width="54" height="15" /></clipPath>
        <radialGradient id="pin-ball" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.35" stopColor="#C9D0DA" /><stop offset="0.75" stopColor="#5C6475" /><stop offset="1" stopColor="#2B303C" /></radialGradient>
      </defs>
      <g clipPath="url(#pin-frame)">
        <rect x="8" y="8" width="184" height="184" fill="#3B2B4F" />{range(10).flatMap((r) => range(10).map((c) => <path key={`${r}${c}`} d={`M${18 + c * 20 + (r % 2) * 10} ${14 + r * 20} l4 4 l-4 4 l-4 -4 Z`} fill="#4A3763" />))}
        {/* the table */}
        <g transform={`translate(${f2(12 + shake)} 6) scale(0.9)`}>
          <path d="M5 58 A51 51 0 0 1 107 58 V209 H5 Z" fill={WOOD} {...line} strokeWidth="2.6" /><path d="M7.4 58 A48.6 48.6 0 0 1 104.6 58 V206.6 H7.4 Z" fill={STEEL} stroke={INK} strokeWidth="0.9" />
          <Field f={f} />
          <path d={FIELD} fill="none" {...line} strokeWidth="1.6" />
          <path d="M22 204 L62 12 H78 L38 204 Z" fill={PAPER} opacity="0.1" clipPath="url(#pin-field)" />
          {[[7, 70], [7, 130], [7, 190], [105, 70], [105, 130], [105, 190]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" fill={INK} />)}
        </g>
        {/* backbox with sun, watering can and four reels */}
        <path d="M118 14 H186 V72 H118 Z" fill={WOOD} {...line} strokeWidth="2.6" /><path d="M122 18 H182 V68 H122 Z" fill="#2A8791" stroke={INK} strokeWidth="1.2" />
        <circle cx="136" cy="32" r="8" fill={GOLD} stroke={INK} strokeWidth="1.2" />{range(8).map((i) => <path key={i} d={`M${f2(136 + Math.cos(i * 45 * RAD) * 10)} ${f2(32 + Math.sin(i * 45 * RAD) * 10)} L${f2(136 + Math.cos(i * 45 * RAD) * 13)} ${f2(32 + Math.sin(i * 45 * RAD) * 13)}`} stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />)}
        <path d="M156 28 h14 l2 14 h-18 Z M172 31 l8 -5 M154 32 q-6 0 -5 8 M161 28 q2 -6 7 0" fill="#7FB98A" {...line} strokeWidth="1.5" /><path d="M180 26 l2 -2 M181 28 l3 0" stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
        <rect x="123.6" y="48.6" width="56.8" height="17.8" rx="2" fill={INK} /><g clipPath="url(#pin-reels)">{drums.slice(1).map((v, i) => { const x = 126 + i * 13.4; const n = Math.floor(v); const k = v - n; return <g key={i}><rect x={x} y="50" width="12" height="15" fill="#FFF8E6" />{[0, 1].map((m) => <text key={m} x={x + 6} y={f2(61.6 + k * 15 - m * 15)} textAnchor="middle" fontSize="12" fontWeight="900" fontFamily="Georgia, serif" fill={INK}>{(n + m) % 10}</text>)}<path d={`M${x} 50 v15`} stroke="#C9BFA6" strokeWidth="0.8" /></g>; })}</g>
        {/* magnifier that follows the ball */}
        <circle cx="152" cy="118" r="29" fill={TEAL} /><g clipPath="url(#pin-lens)"><g transform={`translate(${f2(152 - look.x * 2.3)} ${f2(118 - look.y * 2.3)}) scale(2.3)`}><rect x="-40" y="-40" width="200" height="300" fill="#3B2B4F" /><path d="M5 58 A51 51 0 0 1 107 58 V209 H5 Z" fill={WOOD} /><Field f={f} /><path d={FIELD} fill="none" stroke={INK} strokeWidth="1.2" /></g><path d="M130 100 q8 -12 22 -13" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" opacity="0.35" /></g>
        <circle cx="152" cy="118" r="29" fill="none" {...line} strokeWidth="5" /><circle cx="152" cy="118" r="29" fill="none" stroke={GOLD} strokeWidth="2.2" /><path d="M173 139 L186 152" {...line} strokeWidth="7" /><path d="M173 139 L186 152" stroke={WOOD} strokeWidth="3.6" strokeLinecap="round" />
        {/* tilt switch: a plumb bob in a ring */}
        <path d="M124 158 H166 V186 H124 Z" fill="#241A33" {...line} strokeWidth="2.2" /><path d="M145 160 V163" stroke={STEEL} strokeWidth="1.2" /><g transform={`rotate(${f2(bob)} 145 161)`}><path d="M145 161 V176" stroke={STEEL} strokeWidth="0.9" /><path d="M142.6 174 h4.8 l-2.4 7 Z" fill={GOLD} stroke={INK} strokeWidth="0.9" /></g><ellipse cx="145" cy="177.4" rx="6.4" ry="1.9" fill="none" stroke={STEEL} strokeWidth="1.3" />
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
