import { BURSTS, DROPS, DRY, LIT, OFF, SPRAY, brewAt, levelOf, lidAt, shakeAt } from "./mokaMotion";
import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";

/**
 * A stove-top coffee maker, cut open: warm air presses the water up the tube and through the coffee, drops become a
 * stream, at the end it gurgles; then the gas goes out, the front closes and a tilting arm pours the coffee into a glass.
 * Levels, pressure and flow are calculated (mokaMotion.ts). Inside the pot: x 0 = middle, y 0 = floor, up is negative.
 */
const METAL = "#C6CBD2";
const METAL_D = "#8E96A3";
const METAL_L = "#EEF1F5";
const COFFEE = "#3B1F12";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const mixHex = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
const POUR = 362;

const OUTSIDE = "M-37 0 H37 L30 -56 V-66 L39 -126 H-34 L-51 -131 L-35 -107 L-29 -66 V-56 Z";

/** A curl of steam that rises, widens and fades. */
const Steam = ({ x, y, t, i, power }: { x: number; y: number; t: number; i: number; power: number }) => { const k = ((t + i * 23) % 69) / 69; const y0 = y - k * 34; const w = 1.6 + k * 4; const q = t * 0.07 + i * 2; return <path d={`M${x + Math.sin(q) * k * 4} ${y0} q${w} -4 0 -8 t0 -8`} fill="none" stroke={PAPER} strokeWidth={2 + k * 2.4} strokeLinecap="round" opacity={(power * Math.sin(Math.PI * k) * 0.6).toFixed(3)} />; };

export const MokaObject: Draw = ({ t }) => {
  const b = brewAt(t);
  const cut = reach(t, [18, 38, OFF + 2, OFF + 16], [0, 1, 1, 0]);
  const near = reach(t, [40, 84, 330, 356], [0, 1, 1, 0]);
  const zoom = 1 + near * 0.34;
  const cx = 100 + near * 12;
  const cy = 100 + near * 5;
  const tip = reach(t, [POUR, POUR + 22, POUR + 44, POUR + 66], [0, 1, 1, 0]);
  const moved = reach(t, [POUR - 6, POUR + 12, POUR + 56, POUR + 72], [0, 1, 1, 0]);
  const pouring = Math.min(1, Math.max(0, (t - POUR - 12) / 6)) * Math.min(1, Math.max(0, (POUR + 50 - t) / 7));
  const poured = reach(t, [POUR + 15, POUR + 50], [0, 1], (p) => p);

  // --- levels
  const water = Math.min(190, 150 - b.out);
  const waterTop = -3 - levelOf(water / 190, 34, 27, 53); // y of the water in the vessel
  const lift = Math.min(1, Math.max(0, (b.over + 0.002) / 0.03)); // how far it has climbed in the tube
  const tubeTop = t > DRY ? -40 : waterTop + (-41 - waterTop) * lift;
  const wet = Math.min(1, b.out / 8); // wet front in the coffee
  const jug = Math.max(0, b.out - 8);
  const jugTop = -69 - levelOf(jug / 150, 25, 34, 53);
  const riser = Math.min(1, Math.max(0, (b.out - 6.2) / 1.8)); // coffee in the column before it comes out
  const blue = mixHex("#8CC4EE", "#A9C6E6", Math.min(1, (b.temp - 20) / 80));
  const pale = mixHex("#4A2412", "#9A5A2C", Math.min(1, Math.max(0, (b.out - 40) / 90)));
  const hot = Math.min(1, Math.max(0, (b.temp - 88) / 14));
  const gurgle = t >= DRY && t < OFF + 6;
  const flames = (i: number) => ease(t, LIT + i * 1.2, LIT + 5 + i * 1.2) * (1 - ease(t, OFF + i * 1.4, OFF + 4 + i * 1.4));
  const hiss = Math.min(1, b.flow / 2.3);
  const shake = shakeAt(t);

  const body = (
    <g>
      <path d="M33 -122 L52 -125 Q64 -123 63 -112 L56 -80 Q53 -72 47 -76 Q46 -80 49 -84 L54 -108 Q54 -113 48 -113 L36 -110 Z" fill="#2B2F3A" {...line} strokeWidth="3" /><path d="M42 -120 L52 -121 Q59 -120 58.6 -112 L54 -92" fill="none" stroke="#5C6475" strokeWidth="2" strokeLinecap="round" />
      <path d={OUTSIDE} fill={METAL} {...line} strokeWidth="4" />
      {/* facets: eight sides, light from the left */}
      <path d="M-37 0 L-30 -56 L-20 -56 L-23 0 Z M-29 -66 L-34 -122 L-22 -124 L-19 -66 Z" fill={METAL_L} /><path d="M12 0 L10 -56 L22 -56 L26 0 Z M10 -66 L12 -124 L27 -124 L21 -66 Z" fill="#A7AFBB" /><path d="M26 0 L22 -56 H30 L37 0 Z M21 -66 L27 -124 H38 L30 -66 Z" fill={METAL_D} />
      <path d="M-23 0 L-20 -56 M12 0 L10 -56 M26 0 L22 -56 M-19 -66 L-22 -124 M10 -66 L12 -124 M21 -66 L27 -124" stroke={INK} strokeWidth="1.1" /><path d="M-51 -131 L-36 -126 L-34 -112" fill="none" stroke={METAL_L} strokeWidth="2" />
      <path d="M-30 -56 H30 V-66 H-30 Z" fill={METAL_D} {...line} strokeWidth="2.4" /><path d="M-29 -63 H29 M-29 -59.4 H29" stroke={METAL_L} strokeWidth="1.1" />
      <path d="M-30 -20 l6 3 M14 -96 l5 -3 M-10 -8 l7 1.4" stroke={METAL_D} strokeWidth="1" />
      <path d="M-24 -30 h7 v7 h-7 Z" fill="#D6A544" {...line} strokeWidth="1.8" /><circle cx="-20.5" cy="-26.5" r="1.6" fill={INK} />
      {/* the flames shine in the facets */}
      <path d="M-34 -3 H34 L33 -11 H-33 Z" fill="#5AA7FF" opacity={0.3 * flames(4)} />
    </g>
  );
  const lidLift = lidAt(t);
  const lid = (
    <g transform={`rotate(${lidLift.toFixed(2)} 38 -126)`}>
      <path d="M-38 -126 Q-22 -135 -7 -139 H9 Q26 -135 40 -126 Z" fill={METAL} {...line} strokeWidth="3.4" /><path d="M-30 -127.6 Q-18 -134 -6 -137 L-10 -127.6 Z" fill={METAL_L} /><path d="M14 -127.6 L8 -137 Q24 -133.6 34 -127.6 Z" fill={METAL_D} /><path d="M-5 -139 L-8.4 -153 H10.4 L7 -139 Z" fill="#2B2F3A" {...line} strokeWidth="2.6" /><path d="M-3.4 -150 L-1.6 -141" stroke="#5C6475" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M33 -129 h9 v6 h-7 Z" fill={METAL_D} {...line} strokeWidth="1.8" />
    </g>
  );

  const inside = (
    <g>
      {/* cut metal, hatched */}
      <path d={OUTSIDE} fill="url(#moka-cut)" {...line} strokeWidth="4" />
      {/* vessel */}
      <path d="M-34 -3 H34 L27 -57 H-27 Z" fill="#E6EFF6" stroke={INK} strokeWidth="1.4" />
      <clipPath id="moka-vessel"><path d="M-34 -3 H34 L27 -57 H-27 Z" /></clipPath>
      <g clipPath="url(#moka-vessel)">
        <path d={`M-40 0 V${waterTop.toFixed(2)} q10 ${(Math.sin(t * 0.2) * (0.3 + hot)).toFixed(2)} 20 0 t20 0 t20 0 t20 0 V0 Z`} fill={blue} stroke={INK} strokeWidth="1.2" /><path d={`M-32 ${(waterTop + 2.4).toFixed(2)} H32`} stroke="#D8ECFB" strokeWidth="1.4" opacity="0.8" />
        {/* warm water swirls up from the floor */}
        {b.temp > 28 && range(4).map((i) => { const x = -26 + i * 17.4 + (i > 1 ? 1 : 0); const h = Math.max(4, -waterTop - 8) * 0.8; return <path key={i} d={`M${x} -5 q${3 * Math.sin(t * 0.08 + i)} ${-h * 0.33} 0 ${-h * 0.5} t0 ${-h * 0.5}`} fill="none" stroke="#FFB38A" strokeWidth="1.5" strokeLinecap="round" opacity={Math.min(0.5, (b.temp - 28) / 60)} />; })}
        {/* bubbles: small ones sit on the floor from 60 degrees, from 95 they rise */}
        {range(16).map((i) => { const x = -31 + rnd(i, 1) * 62; if (Math.abs(x) < 5 || b.temp < 55 + i * 2) return null; const speed = 0.5 + hot * 2.6; const path = Math.max(6, -waterTop - 4); const y = b.temp < 92 ? -4 - rnd(i, 2) * 2 : -4 - ((t * speed + rnd(i, 3) * path) % path); return <circle key={i} cx={(x + Math.sin(t * 0.3 + i) * hot).toFixed(2)} cy={y.toFixed(2)} r={(0.6 + rnd(i, 4) * 0.5 + hot * 0.5).toFixed(2)} fill="#EAF6FF" stroke={INK} strokeWidth="0.45" />; })}
      </g>
      {/* arrows: the air presses on the water */}
      {t > 60 && t < DRY && range(4).map((i) => { const x = [-21, -12, 12, 21][i]; const k = (t * 0.03 + i * 0.25) % 1; const gap = waterTop + 55; return gap > 7 ? <path key={i} d={`M${x} ${(-54 + k * (gap - 7)).toFixed(2)} v4 m-1.9 -1.7 l1.9 2 l1.9 -2`} fill="none" stroke="#E5484D" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity={(Math.sin(Math.PI * k) * 0.9).toFixed(2)} /> : null; })}
      {/* safety valve in the wall */}
      <path d="M-38 -31 h9 v6 h-9 Z" fill="#D6A544" {...line} strokeWidth="1.4" /><path d="M-29 -29.6 h3 v3.2 h-3" fill="#A97A20" stroke={INK} strokeWidth="1" />
      {/* funnel: basket, cone, tube down to just above the floor */}
      <path d="M-25 -62 V-43 L-4.2 -37 V-7.5 H4.2 V-37 L25 -43 V-62 Z" fill="#AEB6C2" {...line} strokeWidth="1.8" /><path d="M-23.4 -60 V-44 L-2.6 -38 V-7.5 H2.6 V-38 L23.4 -44 V-60 Z" fill="#E6EFF6" />
      <clipPath id="moka-tube"><path d="M-23.4 -43.4 L-2.6 -38 V-7.5 H2.6 V-38 L23.4 -43.4 Z" /></clipPath>
      <g clipPath="url(#moka-tube)">
        {!gurgle && t < OFF && <path d={`M-24 -7 V${(lift >= 1 ? -45 : tubeTop).toFixed(2)} H24 V-7 Z`} fill={blue} />}
        {gurgle && range(4).map((i) => { const y = -8 - ((t * 2.1 + i * 10) % 40); return <rect key={i} x="-24" y={y} width="48" height="5" rx="2.4" fill={blue} />; })}
        {b.flow > 0.02 && range(5).map((i) => { const y = -8 - ((t * (0.5 + hiss * 1.9) + i * 7) % 34); return <path key={i} d={`M-1.3 ${y.toFixed(2)} l1.3 -1.5 l1.3 1.5`} fill="none" stroke={PAPER} strokeWidth="0.8" strokeLinecap="round" />; })}
      </g>
      {/* the coffee: dry grains, wet front coming up from below */}
      {(() => { const swell = wet * 1.4; const top = -58 - swell; const f = -43 - wet * (16.4 + swell); return <g><path d={`M-23.4 -43 V${top} H23.4 V-43 Z`} fill="#8A5A38" /><path d={`M-23.4 -43 V${f.toFixed(2)} Q-12 ${(f + 1.6 * Math.sin(1)).toFixed(2)} 0 ${(f - 1.6 * (1 - wet)).toFixed(2)} T23.4 ${f.toFixed(2)} V-43 Z`} fill={COFFEE} />{range(46).map((i) => <circle key={i} cx={(-22.4 + rnd(i, 5) * 44.8).toFixed(2)} cy={(-44 - rnd(i, 6) * 13.4).toFixed(2)} r="0.75" fill={rnd(i, 7) > 0.5 ? "#C08A5C" : "#2A140A"} opacity="0.75" />)}{range(12).map((i) => <circle key={i} cx={-20.6 + i * 3.75} cy="-43" r="0.75" fill={INK} />)}</g>; })()}
      {/* rubber ring and filter plate */}
      <path d="M-28 -62 H28 V-65 H-28 Z" fill="#E5484D" stroke={INK} strokeWidth="1.1" /><path d="M-23 -61.4 H23" stroke={INK} strokeWidth="2.6" /><path d="M-22 -61.4 H22" stroke={METAL_L} strokeWidth="1.1" strokeDasharray="2 1.4" />
      {/* jug */}
      <path d="M-25.6 -69 H26.6 L35 -124 H-31 L-46.6 -128.6 L-32.4 -106.5 Z" fill="#F4F1EA" stroke={INK} strokeWidth="1.4" />
      <path d="M-31.6 -101 q3 1.4 6 0.4 M29 -99 q-3 1.4 -5 0.2" stroke="#C99E78" strokeWidth="1.1" fill="none" />
      <clipPath id="moka-jug"><path d="M-25.6 -69 H26.6 L35 -124 H-31 L-46.6 -128.6 L-32.4 -106.5 Z" /></clipPath>
      <path d="M-6 -69 L-4.4 -112 H4.4 L6 -69 Z" fill={METAL} {...line} strokeWidth="1.6" /><path d="M-2.2 -66 L-1.7 -110 H1.7 L2.2 -66 Z" fill="#E6EFF6" /><path d={`M-2.2 -66 L-1.8 ${(-66 - riser * 44).toFixed(2)} H1.8 L2.2 -66 Z`} fill={pale} opacity={riser > 0 ? 1 : 0} />
      <path d="M-5 -112 H5 L4 -117 H-4 Z" fill={METAL_D} {...line} strokeWidth="1.5" />{[-1, 1].map((k) => <circle key={k} cx={k * 3.7} cy="-109" r="1.3" fill={INK} />)}
      <g clipPath="url(#moka-jug)">
        {/* streams grow out of the drops */}
        {b.flow > 0.45 && t < DRY && [-1, 1].map((k) => { const w = 0.8 + hiss * 2; const out = 3 + hiss * 7; return <path key={k} d={`M${k * 4} -109.4 Q${k * (4 + out)} -109 ${k * (5 + out)} ${(jugTop + 1).toFixed(2)}`} fill="none" stroke={mixHex(pale, "#D79A55", 0.35)} strokeWidth={(w + 0.5 * Math.sin(t * 0.9 + k)).toFixed(2)} strokeLinecap="round" />; })}
        {DROPS.map(({ from, side }, i) => { const q = t - from; const y = -108 + Math.max(0, q - 5) * 1.3 + Math.max(0, q - 5) ** 2 * 0.05; if (q < 0 || y > jugTop) return null; const slide = 4.6 + ((y + 109) / 40) * 1.7; const k = Math.min(1, q / 5); return <path key={i} d={`M${side * (slide + 0.2)} ${(y - 3.4 * k).toFixed(2)} q${side * 2.4} ${3 * k} ${side * 0.4} ${4.6 * k} q${-side * 1.6} ${-1.6 * k} ${-side * 0.4} ${-4.6 * k} Z`} fill={COFFEE} stroke={INK} strokeWidth="0.5" />; })}
        {jug > 0.2 && <g><path d={`M-48 -66 V${jugTop.toFixed(2)} q8 ${(Math.sin(t * 0.33) * (0.3 + hiss)).toFixed(2)} 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 V-66 Z`} fill={COFFEE} opacity="0.94" stroke={INK} strokeWidth="1.1" /><path d="M-6 -69 L-4.4 -112" stroke="#6B3A22" strokeWidth="1" opacity="0.6" /></g>}
        {/* golden foam */}
        {b.out > 20 && range(26).map((i) => { const x = -31 + i * 2.55; const k = Math.min(1, Math.max(0, (b.out - 20 - rnd(i, 8) * 40) / 40)); return k > 0 ? <circle key={i} cx={(x + Math.sin(t * 0.05 + i) * 0.7).toFixed(2)} cy={(jugTop - 0.2 - rnd(i, 9) * 1.4 * k).toFixed(2)} r={(k * (0.9 + rnd(i, 10) * 1.1)).toFixed(2)} fill={i % 3 ? "#D79A55" : "#EBC08A"} stroke={COFFEE} strokeWidth="0.5" /> : null; })}
        {/* the gurgle at the end */}
        {SPRAY.map((p, i) => { const q = t - p.from; if (q < 0 || q > 26) return null; const x = Math.sign(p.vx) * 4 + p.vx * q; const y = -110 + p.vy * q + 0.05 * q * q; return y < jugTop && y > -125 ? <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={(p.r * 1.35).toFixed(2)} fill="#B8753C" stroke={INK} strokeWidth="0.5" /> : null; })}
        {BURSTS.map((from) => { const q = t - from; return q >= 0 && q < 15 ? <g key={from} opacity={(0.6 * (1 - q / 15)).toFixed(2)}>{[-1, 1].map((k) => <circle key={k} cx={k * (6 + q * 0.7)} cy={-111 - q * 0.4} r={2 + q * 0.32} fill={PAPER} />)}</g> : null; })}
      </g>
    </g>
  );

  const glassTop = 171 - poured * 14;
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="moka-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <clipPath id="moka-closed"><path d={`M-70 -160 H${(-52 * cut).toFixed(2)} V10 H-70 Z M${(66 * cut).toFixed(2)} -160 H80 V10 H${(66 * cut).toFixed(2)} Z`} /></clipPath>
        <pattern id="moka-cut" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#DCE0E6" /><path d="M0 0 V3" stroke="#8E96A3" strokeWidth="1.1" /></pattern>
        <linearGradient id="moka-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8EC5F4" /><stop offset="0.7" stopColor="#FFE3B0" /><stop offset="1" stopColor="#FFC98A" /></linearGradient>
      </defs>
      <g clipPath="url(#moka-frame)">
        <g transform={`translate(${(100 - cx * zoom + near * 3).toFixed(3)} ${(100 - cy * zoom).toFixed(3)}) scale(${zoom.toFixed(4)})`}>
          {/* kitchen wall with tiles, window with the morning */}
          <rect x="0" y="0" width="200" height="200" fill="#F2E6D2" /><path d={`${range(8).map((i) => `M0 ${22 + i * 20} H200`).join(" ")} ${range(8).flatMap((r) => range(9).map((c) => `M${c * 24 + (r % 2) * 12} ${2 + r * 20} v20`)).join(" ")}`} stroke="#DFCDB0" strokeWidth="1.4" />
          <path d="M18 18 H78 V92 H18 Z" fill="url(#moka-dawn)" {...line} strokeWidth="3.4" /><circle cx={40 + t * 0.012} cy={(74 - t * 0.055).toFixed(2)} r="7" fill="#FFF3C4" /><path d="M19.6 82 L30 74 L40 80 L52 71 L64 79 L76.4 73 V90.4 H19.6 Z" fill="#7FA98B" /><path d="M48 18 V92 M18 52 H78" stroke={INK} strokeWidth="4.4" /><path d="M48 18 V92 M18 52 H78" stroke={PAPER} strokeWidth="2" /><path d="M14 92 H82 V97 H14 Z" fill={PAPER} {...line} strokeWidth="2.4" />
          <path d="M22 91 v-7 h10 v7 Z" fill="#E5684A" {...line} strokeWidth="1.8" /><path d={`M27 84 q-7 -3 -7 -10 q6 1 7 8 q-1 -9 4 -13 q4 6 -3 14`} fill="#2E9E5B" {...line} strokeWidth="1.4" transform={`rotate(${Math.sin(t * 0.05).toFixed(2)} 27 84)`} />
          {/* stand with the tilting arm */}
          <path d="M173 176 V60 H179 V176 Z" fill={METAL_D} {...line} strokeWidth="2.6" /><path d="M175 172 V64" stroke={METAL_L} strokeWidth="1.2" /><circle cx="176" cy="58" r="4" fill="#E5484D" {...line} strokeWidth="2" />
          {/* counter and stove */}
          <path d="M0 176 H200 V200 H0 Z" fill="#C98D55" {...line} strokeWidth="3" /><path d="M0 182 q50 -2 100 1 t100 -1" fill="none" stroke="#A56C42" strokeWidth="1.2" />
          <path d="M78 176 H164 L161 193 H81 Z" fill="#3A4152" {...line} strokeWidth="3.2" /><path d="M82 178.6 H160" stroke="#6B7488" strokeWidth="1.6" />
          <g transform="translate(121 185.6)"><circle r="5" fill={METAL} {...line} strokeWidth="1.8" /><path d="M0 0 V-4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${(120 * ease(t, 6, LIT) - 120 * ease(t, LIT + 10, OFF)).toFixed(1)})`} />{range(5).map((i) => <path key={i} d="M0 -6.4 V-7.4" stroke={METAL_L} strokeWidth="1" transform={`rotate(${i * 30})`} />)}</g>
          <path d="M104 176 L107 170 H131 L134 176 Z" fill="#59627A" {...line} strokeWidth="2" /><path d="M106 170 H132" stroke="#20242E" strokeWidth="2" strokeDasharray="1.6 1.4" />
          {range(8).map((i) => { const k = flames(i); if (k < 0.02) return null; const u = i - 3.5; const x = 119 + u * 4; const h = (8 + Math.sin(t * 0.7 + i * 2.1) * 0.9 + Math.sin(t * 0.43 + i) * 0.6) * k; const out = u * 1.5; return <g key={i}><path d={`M${x - 2.2} 169.6 Q${x - 2.6 + out * 0.4} ${169.6 - h * 0.6} ${x + out} ${169.6 - h} Q${x + 2.6 + out * 0.4} ${169.6 - h * 0.6} ${x + 2.2} 169.6 Z`} fill="#3D8BF2" stroke="#1B4FA8" strokeWidth="0.9" /><path d={`M${x - 0.9} 169.4 Q${x + out * 0.4} ${169.4 - h * 0.55} ${x + 0.9} 169.4 Z`} fill="#D9F0FF" /></g>; })}
          <path d="M84 176 V162 H156 V176" fill="none" {...line} strokeWidth="4.6" /><path d="M84 176 V162 H156 V176" fill="none" stroke="#6B7488" strokeWidth="1.6" />

          {/* the pot */}
          <g transform={`translate(${(118 - moved * 5 + shake).toFixed(2)} ${(160 - moved * 12).toFixed(2)}) scale(0.8) rotate(${(-49 * tip).toFixed(2)} 0 -62)`}>
            {cut > 0.01 && inside}
            <g clipPath="url(#moka-closed)">{cut < 0.99 && body}</g>
            {cut >= 0.99 && <path d="M33 -122 L52 -125 Q64 -123 63 -112 L56 -80 Q53 -72 47 -76 Q46 -80 49 -84 L54 -108 Q54 -113 48 -113 L36 -110 Z" fill="#2B2F3A" {...line} strokeWidth="3" />}
            {lid}
          </g>
          {/* arm grips the waist */}
          {(() => { const x = 118 - moved * 5 + shake; const y = 110.4 - moved * 12; return <g><path d={`M176 ${y} H${x + 25}`} {...line} strokeWidth="7" /><path d={`M176 ${y} H${x + 25}`} stroke={METAL} strokeWidth="3.4" /><path d={`M170 ${y - 6} h12 v12 h-12 Z`} fill="#59627A" {...line} strokeWidth="2.2" /><circle cx="176" cy={y} r="2" fill={METAL_L} stroke={INK} strokeWidth="1" /><g transform={`rotate(${(-49 * tip).toFixed(2)} ${x} ${y})`}><path d={`M${x - 26} ${y - 5} H${x + 26} V${y + 5} H${x - 26} Z`} fill="none" {...line} strokeWidth="2.6" opacity={cut > 0.5 ? 0 : 1} /><circle cx={x + 25} cy={y} r="4.4" fill="#D6A544" {...line} strokeWidth="1.8" /></g></g>; })()}
          {/* steam at the spout while it brews */}
          {t > 250 && t < POUR && [0, 1, 2].map((i) => <Steam key={i} x={76} y={52} t={t} i={i} power={Math.min(1, (t - 250) / 40) * Math.min(1, (POUR - t) / 14)} />)}

          {/* glass on its saucer; the stream */}
          {pouring > 0 && <path d={`M47.6 91.4 Q42 95 40.4 ${glassTop.toFixed(2)}`} fill="none" stroke={INK} strokeWidth={4.4 * pouring + 0.6} strokeLinecap="round" />}{pouring > 0 && <path d={`M47.6 91.4 Q42 95 40.4 ${glassTop.toFixed(2)}`} fill="none" stroke="#6B3A1E" strokeWidth={(2.6 + 0.4 * Math.sin(t)) * pouring} strokeLinecap="round" />}
          <path d="M20 171 H60 L54 176 H26 Z" fill={PAPER} {...line} strokeWidth="2.4" />
          <clipPath id="moka-glass"><path d="M29.4 148 H50.6 L48 171 H32 Z" /></clipPath>
          <g clipPath="url(#moka-glass)"><path d="M28 148 H52 V172 H28 Z" fill="#E4F1F8" opacity="0.65" />{poured > 0 && <><path d={`M28 ${glassTop.toFixed(2)} H52 V172 H28 Z`} fill={COFFEE} /><path d={`M28 ${(glassTop - 0.4).toFixed(2)} H52 v${1 + poured * 2.6} H28 Z`} fill="#D79A55" />{range(7).map((i) => <circle key={i} cx={30 + i * 3.3} cy={glassTop + 0.6 + (i % 2)} r="0.9" fill="#EBC08A" />)}</>}</g>
          <path d="M29 147 L32 171 H48 L51 147" fill="none" {...line} strokeWidth="2.4" /><path d="M33 151 L35 167" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" /><path d="M50 151 q8 0 7 7 q-1 6 -8 6" fill="none" {...line} strokeWidth="2.4" />
          <path d="M53 171 l1 -5 h6 l1 5 Z" fill={PAPER} {...line} strokeWidth="1.5" />
          {t > POUR + 50 && t < POUR + 72 && (() => { const q = t - POUR - 50; const y = 92 + q * q * 0.35; return y < glassTop ? <path d={`M42 ${y - 3} q2.4 4 0 5.6 q-2.4 -1.6 0 -5.6 Z`} fill="#6B3A1E" stroke={INK} strokeWidth="0.9" /> : null; })()}
          {t > POUR + 26 && [0, 1, 2].map((i) => <Steam key={i} x={36 + i * 4} y={148} t={t} i={i} power={Math.min(1, (t - POUR - 26) / 30)} />)}
        </g>
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
