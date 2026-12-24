import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { BOLT, FIRST, GUST, LOOP, PUFFS, bowAt, crownAt, darkAt, goldAt, lampAt, lampSwingAt, leafAt, part, puddleAt, puffAt, rainAt, rnd, rumbleAt, strokeAt, towelAt, vaneAt, wetAt, windAt } from "./stormMotion";

/**
 * A thunderstorm passes over a small German street: tower cloud with its anvil, stillness, gust, fat drops, downpour with
 * two bolts, then low sun, rainbow, steam and a puddle that mirrors the houses. Nobody is in the street. The sky never
 * flashes: a bolt lights only its own surroundings. All timing comes from stormMotion.ts.
 */
const [L, T, W, H] = [8, 8, 184, 184];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}${isOpen ? "" : "Z"}`;
const STREET = 152;
const BASE = 116; // foot of the tower
const MIDDLE = 128;

const House = ({ x, w, h, wall, roof, isTimber, lit, tremble }: { x: number; w: number; h: number; wall: string; roof: string; isTimber?: boolean; lit: number; tremble: number }) => {
  const top = STREET - h;
  const panes = [0, 1].flatMap((r) => range(w > 32 ? 3 : 2).map((c) => ({ x: x + 5 + c * ((w - 15) / (w > 32 ? 2 : 1)), y: top + 4 + r * 14, r, c })));
  return (
    <g {...line}><path d={`M${x} ${STREET + 3} V${top} H${x + w} V${STREET + 3} Z`} fill={wall} strokeWidth="2.4" /><path d={`M${x + w - 6} ${top} H${x + w} V${STREET + 3} H${x + w - 6} Z`} fill={INK} stroke="none" opacity="0.1" />
      <path d={`M${x - 3.4} ${top + 1} L${x + w / 2} ${top - w * 0.56} L${x + w + 3.4} ${top + 1} Z`} fill={roof} strokeWidth="2.6" /><path d={range(4).map((i) => { const k = (i + 1) / 5; return `M${x + (w / 2) * (1 - k) + 1} ${top - w * 0.56 * (1 - k)} H${x + w - (w / 2) * (1 - k) - 1}`; }).join("")} stroke={INK} strokeWidth="0.8" opacity="0.4" />
      {isTimber && <path d={`M${x} ${top + 15} H${x + w} M${x + w / 3} ${top} V${STREET} M${x + (2 * w) / 3} ${top} V${STREET} M${x} ${top + 15} L${x + w / 3} ${top} M${x + w} ${top + 15} L${x + (2 * w) / 3} ${top}`} fill="none" stroke="#6B3F22" strokeWidth="1.9" />}
      {panes.map((q) => (q.r === 1 && q.c === (w > 32 ? 1 : 0) ? <path key={`${q.r}${q.c}`} d={`M${q.x - 0.6} ${STREET + 2} v-14 h6.6 v14 Z`} fill="#7A4A2A" strokeWidth="1.6" /> : <g key={`${q.r}${q.c}`} transform={`translate(${tremble.toFixed(2)} 0)`}><path d={`M${q.x} ${q.y} h5.4 v7 h-5.4 Z`} fill={rnd(q.x, q.r) > 0.35 && lit > 0.3 ? "#FFD76A" : "#A9CBEA"} strokeWidth="1.4" /><path d={`M${q.x + 2.7} ${q.y} v7`} strokeWidth="0.7" /></g>))}
    </g>
  );
};

export const StormObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const [wind, rain, dark, gold, wet, puddle, lamp, bow] = [windAt(s), rainAt(s), darkAt(s), goldAt(s), wetAt(s), puddleAt(s), lampAt(s), bowAt(s)];
  const tremble = rumbleAt(s);
  const shade = 200 - 200 * part(s, 70, 86); // edge of the shadow of the anvil
  const roll = part(s, 98, 134) - part(s, 256, 316); // the shelf over the roofs
  const leave = part(s, 262, 330);
  const strokes = [strokeAt(0, s), strokeAt(1, s)];
  const glow = Math.max(strokes[0].light * 0.7, strokes[1].light);
  const slant = Math.min(1.1, wind / 4.2);
  const crown = -crownAt(s);
  const leaf = -leafAt(s);
  const calm = 1 - dark;
  /* cloud tower: one outline round all puffs, then shade and light of each */
  const puffs = PUFFS.flatMap((_, i) => { const p = puffAt(i, s); return p ? [{ i, x: MIDDLE + p.x + leave * 60 + s * 0.02, y: BASE - p.y, r: p.r, flat: p.flat }] : []; });
  const circles = (k: number, dx = 0, dy = 0) => puffs.map((p) => { const r = Math.max(0.2, p.r * k); return `M${(p.x + dx * p.r - r).toFixed(1)} ${(p.y + dy * p.r).toFixed(1)}a${r.toFixed(1)} ${(r * (1 - 0.3 * p.flat)).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * (1 - 0.3 * p.flat)).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`; });
  const outline = puffs.map((p) => { const r = p.r + 1.3; return `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r.toFixed(1)} ${(r * (1 - 0.3 * p.flat)).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * (1 - 0.3 * p.flat)).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`; }).join("");
  const [body, light] = [circles(1), circles(0.8, -0.16, -0.2)];
  /* rain: near and far streaks, as slanted as the wind of this moment */
  const streaks = (n: number, speed: number, long: number, k: number) => range(Math.round(n * Math.max(0, rain))).map((i) => { const y = ((rnd(i, k) * 210 + s * speed * (0.9 + rnd(i, k + 1) * 0.2)) % 210) - 6; const x = ((rnd(i, k + 2) * 260 - slant * y) % 260); const q = x < -10 ? x + 260 : x; return y < 186 - rnd(i, k + 3) * 34 ? `M${q.toFixed(1)} ${y.toFixed(1)}l${(-slant * long).toFixed(1)} ${long}` : ""; }).join("");
  const spots = range(46).map((i) => ({ i, at: FIRST + i * 0.62 + rnd(i, 11) * 6, x: 12 + rnd(i, 12) * 178, y: STREET + 5 + rnd(i, 13) * 32 }));
  const pud = (k: number) => `M${88 - 34 * k} 180 Q${78 - 24 * k} ${180 - 6 * k} ${98 - 8 * k} ${180 - 5 * k} Q${108} ${180 - 9 * k} ${116 + 10 * k} ${180 - 5.4 * k} Q${134 + 14 * k} ${180 - 4 * k} ${126 + 18 * k} ${180 + 1.6 * k} Q${120} ${180 + 6.4 * k} ${100} ${180 + 5.4 * k} Q${76 - 10 * k} ${180 + 6 * k} ${88 - 34 * k} 180 Z`;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <linearGradient id="storm-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6FB2F0" /><stop offset="1" stopColor="#D8ECFC" /></linearGradient><linearGradient id="storm-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#43506E" /><stop offset="0.75" stopColor="#65759A" /><stop offset="1" stopColor="#A3AFC4" /></linearGradient>
        <linearGradient id="storm-gold" x1="0" y1="0.6" x2="1" y2="0.3"><stop offset="0" stopColor="#FFC65C" stopOpacity="0.85" /><stop offset="0.6" stopColor="#FFC65C" stopOpacity="0.22" /><stop offset="1" stopColor="#FFC65C" stopOpacity="0" /></linearGradient>
        <linearGradient id="storm-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#27324E" stopOpacity="0" /><stop offset="0.35" stopColor="#27324E" stopOpacity="0.26" /><stop offset="1" stopColor="#27324E" stopOpacity="0.26" /></linearGradient><radialGradient id="storm-glow"><stop offset="0" stopColor="#DDD6FF" stopOpacity="0.8" /><stop offset="1" stopColor="#A99CE0" stopOpacity="0" /></radialGradient><linearGradient id="storm-curtain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#C6D0E0" stopOpacity="0" /><stop offset="0.5" stopColor="#C6D0E0" stopOpacity="1" /><stop offset="1" stopColor="#C6D0E0" stopOpacity="0" /></linearGradient>
        <clipPath id="storm-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath><radialGradient id="storm-lamp"><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></radialGradient><clipPath id="storm-over"><rect x="0" y="0" width="200" height={BASE} /></clipPath><clipPath id="storm-puddle"><path d={pud(Math.max(0.02, puddle))} /></clipPath>
      </defs>
      <g clipPath="url(#storm-frame)">
        <rect x={L} y={T} width={W} height="140" fill="url(#storm-day)" />
        <g opacity={1 - part(s, 72, 88) + part(s, 330, LOOP - 4)}><circle cx="38" cy="34" r="17" fill="#FFF3C4" opacity="0.65" /><circle cx="38" cy="34" r="11" fill="#FFD75E" /></g>
        {/* tower with a flat foot, bright side to the sun */}
        <g clipPath="url(#storm-over)" opacity={(1 - part(s, 292, 346)).toFixed(3)}><path d={outline} fill="#5E6E93" fillRule="nonzero" />{puffs.map((p, i) => <g key={p.i}><path d={body[i]} fill={p.y > BASE - 16 ? "#8D9ABA" : "#B4C1DB"} /><path d={light[i]} fill={p.y > BASE - 16 ? "#B9C5DC" : "#F6F9FE"} /></g>)}</g>
        <rect x={L} y={T} width={W} height="140" fill="url(#storm-dark)" opacity={(0.93 * dark).toFixed(3)} />
        {/* low light and rainbow, red outside */}
        <rect x={L} y={T} width={W} height="140" fill="url(#storm-gold)" opacity={0.8 * gold} />
        {bow > 0.01 && <g fill="none" opacity={0.62 * bow}>{["#E5484D", "#F59A3C", "#FFDf5A", "#5CC48A", "#4C9BE8", "#7D6BC9"].map((c, i) => <circle key={c} cx="152" cy="168" r={92 - i * 3} stroke={c} strokeWidth="3.1" />)}</g>}
        {/* far hills, rain curtain that comes over them */}
        <path d={`M0 156 V136 Q26 126 54 135 T112 130 T166 134 T210 128 V156 Z`} fill="#8FB7C9" /><path d={`M0 158 V143 Q40 135 86 143 T200 140 V158 Z`} fill="#79AE86" />
        {rain > 0.1 && range(7).map((i) => <path key={i} d={`M${200 - 200 * part(s, 148, 164) + i * 32 + ((s * 0.9) % 32) - 16} 38 h34 l${-30 * slant - 8} 120 h-34 Z`} fill="url(#storm-curtain)" opacity={0.3 * rain} />)}
        {/* the shelf: a dark roll that slides over the roofs, lit from inside by the bolts */}
        {roll > 0.01 && <g transform={`translate(${(200 * (1 - part(s, 98, 134)) - 210 * part(s, 256, 316)).toFixed(1)} 0)`}><path d={`M-12 -10 H216 Q246 14 224 40 Q206 58 188 47 Q170 62 150 49 Q132 63 112 50 Q92 63 74 49 Q56 60 38 47 Q20 57 2 44 Q-10 38 -12 -10 Z`} fill="#2C364D" stroke="#1D2436" strokeWidth="2.4" /><path d="M-6 30 Q16 42 38 32 T84 34 T130 34 T176 33 T220 30 M10 16 Q40 26 70 17 T132 19 T196 15" fill="none" stroke="#4C5977" strokeWidth="4" strokeLinecap="round" />{glow > 0.02 && <ellipse cx={strokes[1].light > strokes[0].light ? 124 : 46} cy="38" rx="46" ry="26" fill="url(#storm-glow)" opacity={glow} />}</g>}
        {/* houses */}
        <House x={14} w={34} h={34} wall="#FFF1D8" roof="#C4513B" isTimber lit={lamp} tremble={tremble} /><House x={52} w={30} h={29} wall="#CFE3F2" roof="#A8432F" lit={lamp} tremble={tremble} />
        {/* weather cock: jumps round with the gust and swings past */}
        <g transform={`translate(31 ${STREET - 34 - 19})`} {...line}><path d="M0 0 V-11" strokeWidth="1.8" /><path d="M-4 -4 h8 M0 -8" strokeWidth="1.1" /><g transform={`translate(0 -12) scale(${(Math.cos((vaneAt(s) * Math.PI) / 180) || 0.02).toFixed(3)} 1)`}><path d="M-7 1 C-7.6 -5 -4 -5 -3 -2 C0 -1 2 -2 3 -6 L4.4 -4.4 L6.6 -4 L4.6 -2.4 C4.4 2 -1 4 -4 2 Z" fill="#FFC53D" strokeWidth="1.3" /></g></g>
        {/* gutter and downpipe, water from the roofs */}
        <g fill="none" strokeLinecap="round"><path d={`M48.6 ${STREET - 32} H52 M50 ${STREET - 32} V${STREET + 1} q0 3 4 3`} stroke={INK} strokeWidth="3.6" /><path d={`M50 ${STREET - 32} V${STREET + 1} q0 3 4 3`} stroke="#8E99AB" strokeWidth="1.5" />{rain > 0.3 && <path d={`M54 ${STREET + 4} q${5 + Math.sin(s) * 1} 2 7 ${8 + Math.sin(s * 1.3)}`} stroke="#BFE0FA" strokeWidth="3" />}{rain > 0.3 && <path d={`M13 ${STREET - 34} L31 ${STREET - 54} L49 ${STREET - 34} M51 ${STREET - 29} L67 ${STREET - 47} L83 ${STREET - 29}`} stroke="#E4EEF9" strokeWidth="2" strokeDasharray="1.6 3" strokeDashoffset={s * 3} opacity={0.85 * rain} />}</g>
        {/* washing line */}
        <g {...line}><path d={`M112 ${STREET + 3} V${STREET - 27}`} strokeWidth="3.2" /><path d={`M82 ${STREET - 25} Q97 ${STREET - 20 + wind * 0.6} 112 ${STREET - 25}`} fill="none" strokeWidth="1.3" />{[0, 1, 2].map((i) => { const x = 86.4 + i * 8; const y = STREET - 23.4 + Math.sin(((i + 1) / 4) * Math.PI) * 1.6; const isLoose = i === 2 && s > GUST + 7 && s < 350; const a = towelAt(i, s) * (isLoose ? 0.8 : 1); return <g key={i} transform={`translate(${x} ${y.toFixed(2)}) rotate(${(isLoose ? 26 : 0).toFixed(1)})`}><path d={(() => { const r = (a * Math.PI) / 180; const [dx, dy] = [-Math.sin(r) * 12, Math.cos(r) * 12]; return `M0 0 Q${dx * 0.3} ${dy * 0.55} ${dx.toFixed(2)} ${dy.toFixed(2)} l${6 * (1 - 0.3 * Math.abs(Math.sin(r)))} ${(-1.2 * Math.sin(r) + Math.sin(s * 0.8 + i) * wind * 0.5).toFixed(2)} Q${6.4 + dx * 0.4} ${dy * 0.5} 6.4 0 Z`; })()} fill={["#E5484D", "#FFC53D", "#5CA0F2"][i]} strokeWidth="1.7" /></g>; })}</g>
        {/* street of cobbles; it gets dark spot by spot */}
        <path d={`M0 ${STREET + 3} H200 V200 H0 Z`} fill="#D3C9BB" {...line} strokeWidth="2.6" />
        {spots.map((q) => s > q.at && s < 330 + rnd(q.i, 14) * 34 ? <ellipse key={q.i} cx={q.x} cy={q.y} rx={3.2 + rnd(q.i, 15)} ry="1.4" fill="#8B8374" opacity={Math.min(0.9, (s - q.at) / 3) * (1 - part(s, 326 + rnd(q.i, 14) * 24, 340 + rnd(q.i, 14) * 30))} /> : null)}
        <path d={`M0 ${STREET + 4} H200 V200 H0 Z`} fill="#6F6D70" opacity={(0.62 * wet).toFixed(3)} /><g fill="none" stroke={INK} strokeWidth="0.9" opacity="0.3">{range(5).map((r) => <path key={r} d={range(24).map((i) => `M${L + ((i * 8 + (r % 2) * 4) % 188)} ${STREET + 9 + r * 7} q3.6 -2.8 7 0`).join("")} />)}</g>
        {/* bench, dry below */}
        <g {...line}><path d={`M118 ${STREET + 7} h22 l1 4 h-24 Z`} fill="#E3DACB" stroke="none" /><path d={`M118 ${STREET - 3} H140 M118 ${STREET - 8} H140`} strokeWidth="3.6" /><path d={`M118 ${STREET - 3} H140 M118 ${STREET - 8} H140`} stroke="#3E8B5C" strokeWidth="1.5" /><path d={`M121 ${STREET - 10} V${STREET + 5} M137 ${STREET - 10} V${STREET + 5}`} strokeWidth="1.9" /></g>
        {/* puddle: grows out of the dip, mirrors, rings of the drops */}
        {puddle > 0.02 && <g><path d={pud(puddle)} fill={dark > 0.5 ? "#7C8BA6" : "#A9CDEC"} {...line} strokeWidth="1.7" /><g clipPath="url(#storm-puddle)"><g transform={`translate(${tremble.toFixed(2)} 0)`} opacity="0.5"><path d="M74 170 h24 v10 l-12 8 l-12 -8 Z" fill="#C4513B" /><path d="M132 168 q8 18 -2 22 q-10 -4 -4 -22 Z" fill="#4C9562" /></g>{gold > 0.1 && <path d="M56 176 h20 l-6 12 h-20 Z" fill="#FFD76A" opacity={gold * 0.6} />}
          {rain > 0.06 && range(11).map((i) => { const k = ((s * 0.075 + rnd(i, 21)) % 1); const n = Math.floor(s * 0.075 + rnd(i, 21)); const [x, y] = [62 + rnd(n * 13 + i, 22) * 76, 175.6 + rnd(n * 7 + i, 23) * 9]; return <ellipse key={i} cx={x} cy={y} rx={1 + 9 * k} ry={0.4 + 2.4 * k} fill="none" stroke={PAPER} strokeWidth="1.1" opacity={(1 - k) * Math.min(1, rain * 2)} />; })}</g></g>}
        {/* linden tree: trunk, crown and leaves answer to the wind one after the other */}
        <g transform={`rotate(${(crown * 0.35).toFixed(2)} 166 ${STREET + 6})`} {...line}><path d={`M162 ${STREET + 7} Q164 ${STREET - 14} 161 ${STREET - 28} H171 Q168 ${STREET - 14} 171 ${STREET + 7} Z`} fill="#8A5A33" strokeWidth="2.6" /><g transform={`rotate(${(crown * 0.65).toFixed(2)} 166 ${STREET - 22})`}>{[[166, 104, 19], [151, 112, 14], [181, 113, 14], [158, 94, 14], [175, 94, 13], [166, 119, 15]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 1.5} fill={INK} strokeWidth="0" />)}{[[166, 104, 19], [151, 112, 14], [181, 113, 14], [158, 94, 14], [175, 94, 13], [166, 119, 15]].map(([x, y, r], i) => <circle key={i} cx={x + leaf * 0.03 * (i % 3)} cy={y} r={r - 0.6} fill="#57A866" strokeWidth="0" />)}{range(22).map((i) => { const a = rnd(i, 31) * 6.3; const q = Math.sqrt(rnd(i, 32)) * 21; const isPale = wind > 1 && rnd(i, 33) > 0.45; return <path key={i} d="M-3.4 0 Q0 -3 3.4 0 Q0 3 -3.4 0 Z" fill={isPale ? "#CFE6B8" : i % 3 ? "#7CC47F" : "#3E8B50"} strokeWidth="0" transform={`translate(${(166 + Math.cos(a) * q * 1.15).toFixed(1)} ${(106 + Math.sin(a) * q * 0.85).toFixed(1)}) rotate(${(leaf * (0.8 + rnd(i, 34)) + i * 40).toFixed(1)})`} />; })}</g></g>
        {/* street lamp */}
        <g transform={`rotate(${(-lampSwingAt(s) * 0.05).toFixed(2)} 104 ${STREET + 14})`} {...line}>{lamp > 0.02 && <><circle cx="104" cy={STREET - 30} r="26" stroke="none" fill="url(#storm-lamp)" opacity={lamp} /><path d={`M100 ${STREET - 26} L88 ${STREET + 16} H120 L108 ${STREET - 26} Z`} fill="#FFE08A" stroke="none" opacity={0.2 * lamp} /></>}<path d={`M104 ${STREET + 14} V${STREET - 24}`} strokeWidth="4.4" /><path d={`M100 ${STREET + 14} h8`} strokeWidth="4" /><path d={`M100 ${STREET - 25} L98.6 ${STREET - 35} H109.4 L108 ${STREET - 25} Z`} fill={lamp > 0.3 ? "#FFE89A" : "#DCE6F2"} strokeWidth="2" /><path d={`M97 ${STREET - 35} L104 ${STREET - 41} L111 ${STREET - 35} Z`} fill="#33425E" strokeWidth="2" /></g>
        {/* shadow edge of the anvil, storm light on everything below */}
        {s < 130 && <path d={`M${shade + 6} 88 H210 V200 H${shade - 14} Z`} fill="url(#storm-shade)" opacity={0.8 * part(s, 68, 74) * (1 - part(s, 100, 130))} />}
        <rect x={L} y={T} width={W} height={H} fill="#1E2947" opacity={(0.33 * dark).toFixed(3)} /><rect x={L} y={T} width={W} height={H} fill="url(#storm-gold)" opacity={0.36 * gold} />
        {/* bolts: glow only near the channel */}
        {strokes.map((b, i) => { if (b.light <= 0) return null; const { main, twigs } = BOLT[i]; const n = Math.max(2, Math.round(main.length * b.grown)); const d = poly(main.slice(0, n), true); return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={b.light}><path d={d} stroke="#B9A6FF" strokeWidth="13" opacity="0.2" /><path d={d} stroke="#CFC4FF" strokeWidth="6" opacity="0.4" />{b.grown >= 1 && <path d={twigs.map((q) => poly(q, true)).join("")} stroke="#E6DFFF" strokeWidth="1" />}<path d={d} stroke={PAPER} strokeWidth={i ? 2.7 : 2} /></g>; })}
        {/* gust: dust and leaves run along the street before the rain */}
        {s > GUST - 2 && s < 210 && range(14).map((i) => { const q = s - GUST - rnd(i, 41) * 34; if (q < 0) return null; const x = 206 - q * (2.6 + rnd(i, 42) * 1.7); const y = STREET - 4 - Math.abs(Math.sin(q * 0.13 + i)) * (10 + rnd(i, 43) * 46) + 14 * rnd(i, 44); return x > -8 ? <path key={i} d="M-3.6 0 Q0 -3 3.6 0 Q0 3 -3.6 0 Z" fill={["#E9A53C", "#7CC47F", "#C4703B"][i % 3]} {...line} strokeWidth="1.1" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(q * (11 + i)).toFixed(0)}) scale(1 ${Math.cos(q * 0.4 + i).toFixed(2)})`} /> : null; })}
        {s > GUST && s < GUST + 46 && range(5).map((i) => { const q = (s - GUST) / 46; return <path key={i} d={`M${206 - q * 300 + i * 34} ${STREET + 10 + (i % 3) * 7} q-9 -7 -18 -2 q-8 -6 -16 1`} fill="none" stroke="#E9DFCF" strokeWidth="2.6" strokeLinecap="round" opacity={Math.sin(q * Math.PI)} />; })}
        {/* rain */}
        {rain > 0.01 && <><path d={streaks(230, 5.2, 4.6, 51)} stroke="#C9D8EC" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" /><path d={streaks(120, 9.4, 8.4, 61)} stroke="#EAF3FD" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" /></>}
        {rain > 0.25 && range(16).map((i) => { const k = (s * 0.17 + rnd(i, 71)) % 1; const n = Math.floor(s * 0.17 + rnd(i, 71)); const [x, y] = [12 + rnd(n * 11 + i, 72) * 176, STREET + 8 + rnd(n * 5 + i, 73) * 30]; return <path key={i} d={`M${x - 2 - 2 * k} ${y - 3 * k} l-1 -1.4 M${x} ${y - 1} v${-2 - 3 * k} M${x + 2 + 2 * k} ${y - 3 * k} l1 -1.4`} stroke="#EAF3FD" strokeWidth="1.1" strokeLinecap="round" opacity={(1 - k) * rain} />; })}
        {/* afterwards: drops from gutter and leaves, steam where the sun is */}
        {s > 280 && s < 356 && range(5).map((i) => { const k = ((s + i * 9) % (18 + i * 5)) / (18 + i * 5); const [x, y] = [[50, STREET - 30], [150, 122], [176, 124], [83, STREET - 26], [163, 130]][i]; return <path key={i} d={`M${x} ${(y + k * k * 30).toFixed(1)} v2.2`} stroke="#8CC3F0" strokeWidth="1.8" strokeLinecap="round" opacity={(1 - k * 0.6) * (1 - part(s, 336, 356))} />; })}
        {gold > 0.1 && range(6).map((i) => { const k = (s * 0.018 + i / 6) % 1; return <path key={i} d={`M${20 + i * 21} ${STREET + 18 - k * 22} q${4 * Math.sin(s / 9 + i)} -5 0 -10 q${-4 * Math.sin(s / 9 + i)} -5 0 -9`} fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity={Math.sin(k * Math.PI) * 0.5 * gold} />; })}
        {calm > 0.9 && s < 64 && range(3).map((i) => { const k = (s / 150 + i * 0.3) % 1; const a = Math.sin(s * 0.5 + i * 2) * 2.2; return <path key={i} d={`M-4.4 ${a} Q-2 -2 0 0 Q2 -2 4.4 ${a}`} fill="none" {...line} strokeWidth="1.5" transform={`translate(${20 + k * 90} ${70 - i * 9 + 8 * Math.sin(k * 7)})`} opacity={1 - part(s, 48, 64)} />; })}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
