import { type Draw, INK, PAPER, ease, o } from "./objectStyle";
import { DOWN, FLAKES, GROUND, HOUSES, type House, LAMP, LOOP, TOWER, TREE, WELL, bubbleAt, lagAt, liftAt, rockAt, snowOf, turnAt } from "./snowMotion";

/**
 * A snow globe with a small German town: lifted, turned over twice, put down; then the storm inside calms for ten
 * seconds. Everything in the liquid is bent by the ball like by a lens. What belongs to the globe turns with it; the
 * reflections of the room stay where they are. The flakes come from snowMotion.ts and lie on the roofs, too.
 */
const K = 1.06;
const PIVOT = -8; // middle of the whole thing, seen from the middle of the ball
const FEET = 186;
const WOOD = "#9A5B34";
const WOOD_D = "#6B3A1D";
const WOOD_L = "#C98654";
const BRASS = "#E0B04A";
const ROOF = "#C4513B";
const ROOF_D = "#96382A";
const GLOW = "#FFD76A";
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** From the globe's own room to the picture: a little from above, bigger in the middle, stretched at the edge. */
const see = (x: number, y: number, z: number): P2 => { const v = -z + y * 0.14; const k = 1.2 / (1 + 0.2 * ((x * x + v * v) / 3969)); return [x * k, v * k]; };
/** A flat outline standing at the depth y; its edges are cut in short pieces, so that the lens can bend them. */
const shape = (y: number, points: P2[], isOpen = false) => {
  const out: string[] = [];
  points.forEach((p, i) => { if (isOpen && i === points.length - 1) { out.push(see(p[0], y, GROUND + p[1]).map((v) => v.toFixed(2)).join(" ")); return; } const q = points[(i + 1) % points.length]; for (let s = 0; s < 4; s++) out.push(see(p[0] + ((q[0] - p[0]) * s) / 4, y, GROUND + p[1] + ((q[1] - p[1]) * s) / 4).map((v) => v.toFixed(2)).join(" ")); });
  return `M${out.join("L")}${isOpen ? "" : "Z"}`;
};
const box = (x0: number, z0: number, x1: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const line = { stroke: INK, strokeWidth: 1.9, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Gabled house seen from the eaves; two of them half-timbered. */
const Gable = ({ b, i }: { b: House; i: number }) => {
  const [l, r, t] = [b.x - b.w, b.x + b.w, b.h];
  const y = b.y + b.d;
  const top = b.h + b.roof;
  const isTimber = i % 2 === 0;
  const windows = range(Math.round(b.w / 3)).flatMap((k) => [0, 1].map((f): P2 => [l + 3 + (k * (b.w * 2 - 6)) / Math.max(1, Math.round(b.w / 3) - 1), f ? t - 6 : 4]));
  return (
    <g>
      {i !== 3 && <path d={shape(b.y, box(b.x + 3, top - 4, b.x + 6, top + 4))} fill="#B9674A" {...line} strokeWidth={1.5} />}
      <path d={shape(y, box(l, 0, r, t))} fill={["#FFF3DC", "#F6C98A", "#FFF6E6", "#CFE3F2"][i]} {...line} /><path d={shape(y, box(r - 3.4, 0, r, t))} fill={INK} opacity="0.12" />
      {isTimber && <path d={`${shape(y, [[l, t * 0.5], [r, t * 0.5]], true)}${shape(y, [[l + b.w * 0.66, 0], [l + b.w * 0.66, t]], true)}${shape(y, [[r - b.w * 0.66, 0], [r - b.w * 0.66, t]], true)}${shape(y, [[l, t * 0.5], [l + b.w * 0.66, t]], true)}${shape(y, [[r, t * 0.5], [r - b.w * 0.66, t]], true)}`} fill="none" stroke="#6B3F22" strokeWidth="1.5" />}
      {windows.map(([x, z], k) => (k === 2 ? <path key={k} d={shape(y, box(x - 1.8, 0, x + 1.8, 7.4))} fill="#7A4A2A" {...line} strokeWidth={1.2} /> : <g key={k}><path d={shape(y, box(x - 1.7, z, x + 1.7, z + 4))} fill={GLOW} stroke={INK} strokeWidth="1.1" /><path d={shape(y, [[x, z], [x, z + 4]], true)} stroke={INK} strokeWidth="0.6" /></g>))}
      <path d={shape(y - b.d * 0.4, [[l - 2, t - 1.4], [r + 2, t - 1.4], [r - 1, top], [l + 1, top]])} fill={ROOF} {...line} /><path d={`${shape(y - b.d * 0.4, [[l, t + b.roof * 0.3], [r, t + b.roof * 0.3]], true)}${shape(y - b.d * 0.4, [[l + 0.6, t + b.roof * 0.6], [r - 0.6, t + b.roof * 0.6]], true)}`} stroke={ROOF_D} strokeWidth="0.9" fill="none" />
      {/* snow that stays on the roof: a cap on the ridge, a rolled edge at the eaves */}
      <path d={shape(y - b.d * 0.4, [[l + 0.4, top - 4.4], [l + b.w * 0.5, top - 5.8], [b.x, top - 4], [r - b.w * 0.5, top - 6.2], [r - 0.4, top - 4.4], [r - 0.8, top + 1.6], [l + 0.8, top + 1.6]])} fill={PAPER} {...line} strokeWidth={1.3} /><path d={shape(y - b.d * 0.4, [[l - 1.8, t - 0.6], [r + 1.8, t - 0.6]], true)} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
};

const Tower = ({ swing }: { swing: number }) => {
  const { x, y, w, h, roof } = TOWER;
  const [bx, by] = see(x, y, GROUND + h - 5.6);
  return (
    <g>
      <path d={shape(y, box(x - w, 0, x + w, h))} fill="#EFE3CC" {...line} /><path d={shape(y, box(x + w - 2.6, 0, x + w, h))} fill={INK} opacity="0.14" /><path d={`${shape(y, [[x - w, 14], [x + w, 14]], true)}${shape(y, [[x - w, 28], [x + w, 28]], true)}`} stroke="#B49C78" strokeWidth="1.2" />
      <path d={shape(y, [[x - 2.3, h - 11], [x + 2.3, h - 11], [x + 2.3, h - 5], [x, h - 2.4], [x - 2.3, h - 5]])} fill="#4A3426" stroke={INK} strokeWidth="1.2" /><path d="M-1.7 2.6 Q-1.4 -1.8 0 -1.8 Q1.4 -1.8 1.7 2.6 Z" fill={BRASS} stroke={INK} strokeWidth="0.8" transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)}) rotate(${swing.toFixed(1)} 0 -2)`} />
      <circle cx={see(x, y, GROUND + h - 16.5)[0]} cy={see(x, y, GROUND + h - 16.5)[1]} r="3.3" fill={PAPER} stroke={INK} strokeWidth="1.2" /><path d={shape(y, [[x + 1.2, h - 15.6], [x, h - 16.5], [x, h - 14.2]], true)} stroke={INK} strokeWidth="0.9" fill="none" />
      <path d={shape(y, [[x - w - 1.6, h - 0.6], [x + w + 1.6, h - 0.6], [x, h + roof]])} fill="#5C7C93" {...line} /><path d={shape(y, [[x + 1, h - 0.4], [x + w + 1, h - 0.4], [x, h + roof - 2]])} fill="#3F5C72" /><path d={shape(y, [[x - w - 1, h], [x - 1, h + 2.4], [x + 2, h + 0.6], [x + w + 1, h + 1], [x + w - 1, h + 5], [x + 1, h + 4], [x - w + 1.4, h + 5.4]])} fill={PAPER} stroke={INK} strokeWidth="0.9" />
      <path d={shape(y, [[x, h + roof], [x, h + roof + 4]], true)} stroke={INK} strokeWidth="1.6" strokeLinecap="round" /><circle cx={see(x, y, GROUND + h + roof + 4)[0]} cy={see(x, y, GROUND + h + roof + 4)[1]} r="1.6" fill={BRASS} stroke={INK} strokeWidth="1" />
    </g>
  );
};
const Fir = ({ nod }: { nod: number }) => { const { x, y } = TREE; return <g><path d={shape(y, box(x - 1.2, 0, x + 1.2, 6))} fill="#7A4A2A" {...line} strokeWidth={1.4} />{range(3).map((i) => { const [z, w] = [4 + i * 7.4, 8.4 - i * 2]; const n = nod * (i + 1) * 0.6; return <g key={i}><path d={shape(y, [[x - w + n * 0.4, z], [x + w + n * 0.4, z], [x + n, z + 11]])} fill={["#2F7A55", "#35875E", "#3E9A6B"][i]} {...line} strokeWidth={1.6} /><path d={shape(y, [[x - w * 0.5 + n * 0.6, z + 4], [x + n * 0.6, z + 6], [x + w * 0.45 + n * 0.6, z + 4.4], [x + n, z + 10.6]])} fill={PAPER} /></g>; })}</g>; };

export const SnowGlobeObject: Draw = ({ t }) => {
  const s = Math.max(0, t) % LOOP;
  const { at, isResting, size, phase } = snowOf();
  const f = Math.floor(s);
  const [now, next, start] = [at[f], at[f + 1], at[0]];
  const k = s - f;
  const home = soft((s - 336) / 22); // the snow of this round changes places with that of the next
  const angle = (turnAt(s) * 180) / Math.PI + rockAt(s);
  const lift = liftAt(s) + (1 - ease(t, 0, 11)) * 24;
  const calm = 1 - soft((s - DOWN - 20) / 90) * (s > DOWN ? 1 : 0);
  const storm = s < 14 ? 0 : s < DOWN ? soft((s - 14) / 22) : calm;
  const stream = lagAt(s); // things in the liquid lean with its stream
  const bell = s < 14 ? 0 : -angle * (s < DOWN ? 0 : 0) + (s > DOWN ? 26 * Math.exp(-(s - DOWN) / 16) * Math.sin((s - DOWN) * 0.55) : Math.max(-50, Math.min(50, stream * 300)));
  const bubble = bubbleAt(s);

  // flakes, sorted in layers by depth, brightness and size; every layer is one path of round dots
  const cuts = [-16, -5, 8, 16];
  const layers: Record<string, string[]> = {};
  const put = (p: Float32Array, i: number, q: Float32Array | null, lies: boolean, alpha: number) => {
    const j = i * 3;
    const m = q ? k : 0;
    const [x, y, z] = [p[j] + ((q ?? p)[j] - p[j]) * m, p[j + 1] + ((q ?? p)[j + 1] - p[j + 1]) * m, p[j + 2] + ((q ?? p)[j + 2] - p[j + 2]) * m];
    if (lies && z > GROUND + 1 && y < 0) return; // on the far side of a roof
    const depth = cuts.filter((c) => y > c).length;
    const face = lies ? 1 : Math.abs(Math.cos(phase[i] + s * (0.05 + 0.02 * (i % 5))));
    const isWarm = Math.hypot(x - LAMP.x, z - GROUND - LAMP.h) < 11 && y > 8;
    const big = Math.round(size[i] * (0.62 + 0.38 * face) * (1 + y / 260) * 2) / 2;
    const [sx, sy] = see(x, y, z - (lies ? 0.4 : 0));
    (layers[`${depth}|${big}|${isWarm ? "w" : face > 0.5 ? "a" : "b"}|${alpha.toFixed(2)}`] ??= []).push(`M${sx.toFixed(1)} ${sy.toFixed(1)}h0`);
  };
  for (let i = 0; i < FLAKES; i++) { if (home < 1) put(now, i, next, !!isResting[f][i], 1 - home); if (home > 0) put(start, i, null, true, home); }
  const Flakes = ({ depth }: { depth: number }) => <g fill="none" strokeLinecap="round">{Object.entries(layers).filter(([key]) => key.startsWith(`${depth}|`)).map(([key, dots]) => { const [, w, tone, alpha] = key.split("|"); return <path key={key} d={dots.join("")} strokeWidth={Number(w) * 1.15} stroke={tone === "w" ? "#FFE7A6" : tone === "a" ? PAPER : "#D3E4F8"} opacity={alpha} />; })}</g>;

  const y0 = FEET - 74 * K - lift; // the pivot on the screen
  const [lx, ly] = see(LAMP.x, LAMP.y, GROUND + LAMP.h);
  // a tiny train goes round the town once and waits behind the houses
  const way = -Math.PI / 2 + Math.PI * 2 * soft((s - 215) / 105);
  const train = range(4).map((i) => { const a = way - i * 0.17; return { i, x: Math.cos(a) * 43, y: Math.sin(a) * 27 }; });
  const Train = ({ isFront }: { isFront: boolean }) => <g>{train.filter((c) => c.y > 15 === isFront).map((c) => { const [x, y] = see(c.x, c.y, GROUND + 3.4); return <g key={c.i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(1 + c.y / 120).toFixed(3)})`}><rect x="-3.4" y="-3.2" width="6.8" height="5.6" rx="1" fill={c.i ? "#E5484D" : "#2E6B4F"} stroke={INK} strokeWidth="1.3" />{c.i ? <path d="M-1.8 -1.6 h1.4 v1.8 h-1.4 Z M0.6 -1.6 h1.4 v1.8 h-1.4 Z" fill={GLOW} /> : <path d="M1 -3.2 V-6" stroke={INK} strokeWidth="1.8" />}<circle cx="-1.8" cy="2.8" r="1.1" fill={INK} /><circle cx="1.8" cy="2.8" r="1.1" fill={INK} /></g>; })}</g>;
  const [cx, cy] = [100 + PIVOT * K * Math.sin((-angle * Math.PI) / 180) * -1, y0 + PIVOT * K * Math.cos((angle * Math.PI) / 180)]; // middle of the ball on the screen
  const hit = s > DOWN && s < DOWN + 16 ? (s - DOWN) / 16 : null;
  return (
    <g opacity={ease(t, 0, 5)}>
      {/* shelf, shadow with the bright spot that the ball throws into it */}
      <path d={`M8 ${FEET + 1} H192 V${FEET + 9} H8 Z`} fill={WOOD_L} {...o} strokeWidth={4} /><path d={`M20 ${FEET + 5.4} H92 M110 ${FEET + 5.4} H176`} stroke={WOOD} strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="104" cy={FEET + 2} rx={62 - lift * 0.8} ry="3.4" fill={INK} opacity={0.4 - lift * 0.012} /><ellipse cx="108" cy={FEET + 2} rx={8 + lift * 0.5} ry="1.6" fill="#FFF1C2" opacity="0.55" />
      <g transform={`translate(100 ${y0.toFixed(2)}) rotate(${angle.toFixed(3)}) scale(${K}) translate(0 ${PIVOT})`}>
        <clipPath id="globe-ball"><circle r="64.5" /></clipPath>
        <radialGradient id="globe-sea" cx="0.5" cy="0.62" r="0.62"><stop offset="0" stopColor="#7FB0EA" /><stop offset="0.6" stopColor="#4A7FCB" /><stop offset="1" stopColor="#2B4F92" /></radialGradient>
        <circle r="66" fill="url(#globe-sea)" />
        <g clipPath="url(#globe-ball)">
          {/* hills behind the town, then the mound */}
          <path d={shape(-34, [[-60, 0], [-46, 12], [-30, 7], [-12, 15], [10, 8], [30, 16], [48, 9], [60, 0]])} fill="#B9D3F2" opacity="0.8" />
          <path d="M-70 44 Q-40 31 0 32 T70 44 V80 H-70 Z" fill="#E3EEFB" stroke={INK} strokeWidth="1.6" />
          <Flakes depth={0} /><Train isFront={false} />
          <Tower swing={bell} /><Flakes depth={1} />
          <Gable b={HOUSES[0]} i={0} /><Gable b={HOUSES[1]} i={1} /><Flakes depth={2} />
          <path d={shape(9, [[-60, -1], [-34, 3], [-14, 1], [14, 3], [40, 1], [60, 3], [60, -40], [-60, -40]])} fill="#F1F7FE" />
          <Fir nod={stream * 26 + Math.sin(s * 0.05) * 0.4} /><Gable b={HOUSES[2]} i={2} /><Gable b={HOUSES[3]} i={3} /><Flakes depth={3} />
          <path d={shape(24, [[-62, 4], [-40, 1.5], [-10, 2.6], [10, 0.6], [34, 2.4], [62, 4.6], [62, -40], [-62, -40]])} fill={PAPER} /><path d={shape(24, [[-62, 4], [-40, 1.5], [-10, 2.6], [10, 0.6], [34, 2.4], [62, 4.6]], true)} fill="none" stroke="#B4CBE8" strokeWidth="1.4" />
          {/* fence, well, lamp */}
          <path d={range(5).map((i) => shape(24, [[-50 + i * 4.6, 1], [-50 + i * 4.6, 7.4]], true)).join("") + shape(24, [[-52, 5.4], [-30, 4.6]], true)} stroke="#7A4A2A" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d={shape(WELL.y, box(WELL.x - 5, -1, WELL.x + 5, 6.4))} fill="#C3C9D3" {...line} strokeWidth={1.6} /><path d={`${shape(WELL.y, [[WELL.x - 5, 2.8], [WELL.x + 5, 2.8]], true)}${shape(WELL.y, [[WELL.x - 1, -1], [WELL.x - 1, 2.8]], true)}${shape(WELL.y, [[WELL.x + 2, 2.8], [WELL.x + 2, 6]], true)}`} stroke="#7F8896" strokeWidth="1" /><path d={shape(WELL.y, [[WELL.x - 5.6, 6], [WELL.x + 5.6, 6], [WELL.x + 4, 8.6], [WELL.x - 4, 8.4]])} fill={PAPER} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx={lx} cy={ly} r="15" fill={GLOW} opacity="0.28" /><circle cx={lx} cy={ly} r="8" fill={GLOW} opacity="0.35" /><path d={shape(LAMP.y, [[LAMP.x, -1], [LAMP.x, LAMP.h - 2.6]], true)} stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><path d={shape(LAMP.y, [[LAMP.x - 1.8, LAMP.h - 3], [LAMP.x + 1.8, LAMP.h - 3], [LAMP.x + 2.8, LAMP.h + 2.4], [LAMP.x - 2.8, LAMP.h + 2.4]])} fill="#FFF1B0" {...line} strokeWidth={1.4} /><path d={shape(LAMP.y, [[LAMP.x - 3.4, LAMP.h + 2.2], [LAMP.x + 3.4, LAMP.h + 2.2], [LAMP.x, LAMP.h + 5.4]])} fill={PAPER} {...line} strokeWidth={1.3} />
          <Train isFront />
          {/* the storm lies like a veil over everything; windows shine through */}
          <circle r="66" fill="#E8F2FF" opacity={0.3 * storm} /><Flakes depth={4} />
          <path d="M-66 56 Q0 62 66 56 V80 H-66 Z" fill="#59616F" stroke={INK} strokeWidth="1.6" />
          <g transform={`rotate(${((bubble.angle * 180) / Math.PI).toFixed(2)})`}><ellipse cy="-59.4" rx={4.4 * bubble.long} ry={3.8 / bubble.long} fill="#DDEEFF" stroke={INK} strokeWidth="1.4" /><ellipse cx="-1.4" cy="-60.4" rx="1.3" ry="0.8" fill={PAPER} /></g>
        </g>
        <circle r="66" fill="none" stroke={INK} strokeWidth="4.6" />
        {/* turned walnut foot with a brass ring and a plain plate */}
        <g transform="translate(0 6)"><path d="M-43 40 H43 L45 47 Q42 51 45 55 Q50 60 50 68 L52 71 V76 H-52 V71 L-50 68 Q-50 60 -45 55 Q-42 51 -45 47 Z" fill={WOOD} {...o} strokeWidth={4.4} /><path d="M20 48 L22 74 H50 V70 L48 67 Q48 60 43 55 Q40 51 43 48 Z" fill={WOOD_D} opacity="0.75" /><path d="M-38 60 Q-20 57 0 60 T34 59 M-40 66 Q-14 63 10 66 M-30 52 Q-10 50 12 52" fill="none" stroke={WOOD_D} strokeWidth="1.3" strokeLinecap="round" /><path d="M-42 53 Q-46 58 -46 67" fill="none" stroke={WOOD_L} strokeWidth="2.6" strokeLinecap="round" /><path d="M-50 70.4 H50" stroke={INK} strokeWidth="1.8" />
        <path d="M-46 37 H46 V45 H-46 Z" fill={BRASS} {...o} strokeWidth={3.6} /><path d="M-41 40 H-8" stroke="#FBE7A8" strokeWidth="2" strokeLinecap="round" /><rect x="-15" y="56" width="30" height="9" rx="2" fill={BRASS} stroke={INK} strokeWidth="1.8" /><circle cx="-11.6" cy="60.5" r="1" fill={INK} /><circle cx="11.6" cy="60.5" r="1" fill={INK} /></g>
      </g>
      {/* reflections of the room: they do not turn */}
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${K})`} fill={PAPER}><path d="M-50 -14 Q-46 -38 -24 -49 L-18 -40 Q-36 -31 -40 -11 Z" opacity="0.62" /><path d="M-38 -34 L-31 -27 M-46 -25 L-37 -21" stroke="#6E9BDC" strokeWidth="1.8" opacity="0.8" /><path d="M57 14 Q50 40 28 52 Q48 36 53 13 Z" opacity="0.6" /><circle cx="-13" cy="-51" r="2.4" opacity="0.8" /></g>
      {hit !== null && <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity={1 - hit}>{[-1, 1].map((q) => <path key={q} d={`M${100 + q * (62 + hit * 14)} ${FEET - 4 - hit * 6} l${q * 7} -4 M${100 + q * (64 + hit * 16)} ${FEET - 1} h${q * 8}`} />)}</g>}
    </g>
  );
};
