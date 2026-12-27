import { blend, puff, soft } from "./calm";
import { type Draw, INK, PAPER } from "./objectStyle";
import { BOLT, FIRST, GUST, LOOP, PUFFS, bowAt, crownAt, darkAt, goldAt, lampAt, lampSwingAt, leafAt, part, puddleAt, puffAt, rainAt, rnd, strokeAt, towelAt, vaneAt, wetAt, windAt } from "./stormMotion";
import { Own } from "./ownIds";

/**
 * A thunderstorm over a small patch of land with two houses, a lamp and a tree: a tower cloud floats up beside the sun,
 * then stillness, gust, a dark cloud that closes from the right and hides the sun, fat drops, downpour with two bolts;
 * the cloud breaks up from the right, a rainbow stands there, steam rises and the puddle mirrors the houses. Nothing
 * lies behind it but the page. The light never flashes: a bolt lights only its own surroundings. Timing: stormMotion.ts.
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
/** The first `share` of a line, cut anywhere between two of its points. */
const upTo = (p: P2[], share: number): P2[] => { const n = Math.max(0.01, (p.length - 1) * share); const i = Math.min(p.length - 2, Math.floor(n)); const [a, b, k] = [p[i], p[i + 1], n - i]; return [...p.slice(0, i + 1), [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]]; };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const STREET = 152;
const BASE = 104; // foot of the tower
const MIDDLE = 118;
/** The storm cloud: middle and radius of its balls, first the upper row, then the lower one. */
const BALLS = [[31, 38, 17], [52, 31, 20], [78, 27, 22], [104, 25, 23], [130, 27, 22], [153, 32, 20], [172, 40, 16], [22, 48, 11], [43, 51, 13.5], [65, 50, 13], [88, 52, 14.5], [112, 50, 14], [135, 52, 14.5], [157, 50, 13], [176, 50, 10]];
const LAND = "M12 153 Q100 149 188 153 Q198 157 195 170 Q191 185 168 190 Q118 197 66 194 Q20 192 8 180 Q2 158 12 153 Z";
const STONES = "M18 155 H182 Q191 158 189 168 Q185 181 164 185.6 Q118 192 68 189.4 Q26 187 14 177 Q9 159 18 155 Z";

const House = ({ x, w, h, wall, roof, isTimber, lit }: { x: number; w: number; h: number; wall: string; roof: string; isTimber?: boolean; lit: number }) => {
  const top = STREET - h;
  const panes = [0, 1].flatMap((r) => range(w > 32 ? 3 : 2).map((c) => ({ x: x + 5 + c * ((w - 15) / (w > 32 ? 2 : 1)), y: top + 4 + r * 14, r, c })));
  return (
    <g {...line}><path d={`M${x} ${STREET + 3} V${top} H${x + w} V${STREET + 3} Z`} fill={wall} strokeWidth="2.4" /><path d={`M${x + w - 6} ${top} H${x + w} V${STREET + 3} H${x + w - 6} Z`} fill={INK} stroke="none" opacity="0.1" />
      <path d={`M${x - 3.4} ${top + 1} L${x + w / 2} ${top - w * 0.56} L${x + w + 3.4} ${top + 1} Z`} fill={roof} strokeWidth="2.6" /><path d={range(4).map((i) => { const k = (i + 1) / 5; return `M${x + (w / 2) * (1 - k) + 1} ${top - w * 0.56 * (1 - k)} H${x + w - (w / 2) * (1 - k) - 1}`; }).join("")} stroke={INK} strokeWidth="0.8" opacity="0.4" />
      {isTimber && <path d={`M${x} ${top + 15} H${x + w} M${x + w / 3} ${top} V${STREET} M${x + (2 * w) / 3} ${top} V${STREET} M${x} ${top + 15} L${x + w / 3} ${top} M${x + w} ${top + 15} L${x + (2 * w) / 3} ${top}`} fill="none" stroke="#6B3F22" strokeWidth="1.9" />}
      {panes.map((q) => (q.r === 1 && q.c === (w > 32 ? 1 : 0) ? <path key={`${q.r}${q.c}`} d={`M${q.x - 0.6} ${STREET + 2} v-14 h6.6 v14 Z`} fill="#7A4A2A" strokeWidth="1.6" /> : <g key={`${q.r}${q.c}`}><path d={`M${q.x} ${q.y} h5.4 v7 h-5.4 Z`} fill={rnd(q.x, q.r) > 0.35 ? blend(lit, "#A9CBEA", "#FFD76A") : "#A9CBEA"} strokeWidth="1.4" /><path d={`M${q.x + 2.7} ${q.y} v7`} strokeWidth="0.7" /></g>))}
    </g>
  );
};

export const StormObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const s = Math.max(0, t) % LOOP;
  const [wind, rain, dark, gold, wet, puddle, lamp, bow] = [windAt(s), rainAt(s), darkAt(s), goldAt(s), wetAt(s), puddleAt(s), lampAt(s), bowAt(s)];

  // every ball swells out of its right neighbour and at the end draws back into its left one
  const balls = BALLS.map(([x, y, r], i) => { const late = 1 - x / 200; const [come, go] = [part(s, 92 + late * 42, 110 + late * 42), part(s, 256 + late * 54, 278 + late * 54)]; const k = come * (1 - go); return { i, x: x + (1 - come) * 22 - go * 22 * Math.min(1, x / 60) + 1.6 * Math.sin(s / 24 + i), y: y + 0.8 * Math.sin(s / 19 + i * 2), r: r * k, rim: 1.7 * Math.min(1, k * 4) }; }).filter((q) => q.r > 0.05);
  const leave = part(s, 262, 330);
  const strokes = [strokeAt(0, s), strokeAt(1, s)];
  const glow = Math.max(strokes[0].light * 0.7, strokes[1].light);
  const slant = Math.min(1.1, wind / 4.2);
  const crown = -crownAt(s);
  const leaf = -leafAt(s);
  const calm = 1 - dark;
  /* cloud tower: one outline round all puffs, then shade and light of each */
  const puffs = PUFFS.flatMap((_, i) => { const p = puffAt(i, s); return p ? [{ i, x: 100 + 74 * Math.tanh((MIDDLE - 100 + p.x - leave * 30) / 74), y: BASE - p.y, r: p.r, flat: p.flat }] : []; });
  const circles = (k: number, dx = 0, dy = 0) => puffs.map((p) => { const r = Math.max(0.2, p.r * k); return `M${(p.x + dx * p.r - r).toFixed(2)} ${(p.y + dy * p.r).toFixed(2)}a${r.toFixed(2)} ${(r * (1 - 0.3 * p.flat)).toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${(r * (1 - 0.3 * p.flat)).toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`; });
  const outline = puffs.map((p) => { const r = p.r + 1.3; return `M${(p.x - r).toFixed(2)} ${p.y.toFixed(2)}a${r.toFixed(2)} ${(r * (1 - 0.3 * p.flat)).toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${(r * (1 - 0.3 * p.flat)).toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`; }).join("");
  const [body, light] = [circles(1), circles(0.8, -0.16, -0.2)];
  /* rain: near and far streaks, as slanted as the wind of this moment */
  const streaks = (n: number, speed: number, long: number, k: number) => range(Math.ceil(n * Math.max(0, rain))).map((i) => { const y = ((rnd(i, k) * 210 + s * speed * (0.9 + rnd(i, k + 1) * 0.2)) % 210) - 6; const x = ((rnd(i, k + 2) * 260 - slant * y) % 260); const q = x < -10 ? x + 260 : x; /* longer and shorter instead of there and gone: at the cloud, at the ground, at both sides, when the rain sets in */ const share = Math.min(1, (y - 56) / 16, (184 - rnd(i, k + 3) * 32 - y) / 10, (q - 13 - rnd(i, k + 4) * 14) / 9, (187 - rnd(i, k + 5) * 14 - q) / 9, (n * rain - i) / 10); return share > 0.04 ? `M${q.toFixed(2)} ${y.toFixed(2)}l${(-slant * long * share).toFixed(2)} ${(long * share).toFixed(2)}` : ""; }).join("");
  const spots = range(46).map((i) => ({ i, at: FIRST + i * 0.62 + rnd(i, 11) * 6, x: 22 + rnd(i, 12) * 156, y: STREET + 7 + rnd(i, 13) * 24 }));
  const pud = (k: number) => `M${88 - 34 * k} 180 Q${78 - 24 * k} ${180 - 6 * k} ${98 - 8 * k} ${180 - 5 * k} Q${108} ${180 - 9 * k} ${116 + 10 * k} ${180 - 5.4 * k} Q${134 + 14 * k} ${180 - 4 * k} ${126 + 18 * k} ${180 + 1.6 * k} Q${120} ${180 + 6.4 * k} ${100} ${180 + 5.4 * k} Q${76 - 10 * k} ${180 + 6 * k} ${88 - 34 * k} 180 Z`;
  return (
    <g opacity={soft(t, 0, 14)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <Own.radialGradient id="storm-glow"><stop offset="0" stopColor="#DDD6FF" stopOpacity="0.8" /><stop offset="1" stopColor="#A99CE0" stopOpacity="0" /></Own.radialGradient>
        <Own.clipPath id="storm-stones"><path d={STONES} /></Own.clipPath><Own.radialGradient id="storm-lamp"><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></Own.radialGradient><Own.clipPath id="storm-puddle"><path d={pud(Math.max(0.02, puddle))} /></Own.clipPath>
      </defs>
      <g transform="translate(100 191) scale(0.95) translate(-100 -191)">
        {/* the sun stays where it is: the cloud hides it */}
        <g transform="translate(38 36)"><circle r="19" fill="#FFE9A8" opacity="0.6" /><g transform={`rotate(${(s * 0.5).toFixed(2)})`}>{range(8).map((i) => <path key={i} d="M0 -14 V-18.4" {...line} strokeWidth="3.4" transform={`rotate(${i * 45})`} />)}{range(8).map((i) => <path key={i} d="M0 -14 V-18.4" stroke="#FFC53D" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${i * 45})`} />)}</g><circle r="10.6" fill="#FFD23F" {...line} strokeWidth="2.6" /></g>
        {/* rainbow, red outside, behind the houses */}
        {bow > 0.01 && <g fill="none" opacity={0.85 * bow}>{["#E5484D", "#F59A3C", "#FFD23F", "#5CC48A", "#4C9BE8", "#7D6BC9"].map((c, i) => { const q = 74 - i * 3.4; return <path key={c} d={`M${114 - q} 158 V152 A${q} ${q} 0 0 1 ${114 + q} 152 V158`} stroke={c} strokeWidth="3.5" />; })}</g>}
        {/* tower with a flat foot, bright side to the sun */}
        <g opacity={(1 - part(s, 292, 336)).toFixed(3)} style={{ filter: `brightness(${(1 - 0.42 * dark).toFixed(3)})` }}><path d={outline} fill={INK} fillRule="nonzero" />{puffs.map((p, i) => <g key={p.i}><path d={body[i]} fill={p.y > BASE - 16 ? "#9FB0D0" : "#BCCAE4"} /><path d={light[i]} fill={p.y > BASE - 16 ? "#C6D2E8" : "#F6F9FE"} /></g>)}</g>
        {/* bolts, with a glow only near the channel */}
        {strokes.map((b, i) => { if (b.light <= 0) return null; const { main, twigs } = BOLT[i]; const d = poly(upTo(main, b.grown), true); return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={Math.min(1, b.light * 1.5)}><path d={d} stroke="#8F7BFF" strokeWidth="15" opacity="0.18" /><path d={d} stroke="#4A35B8" strokeWidth={i ? 6 : 5} />{b.twigs > 0 && <path d={twigs.map((q) => poly(q, true)).join("")} stroke="#6A56D8" strokeWidth="1.4" opacity={b.twigs} />}<path d={d} stroke="#FFF1A8" strokeWidth={i ? 3 : 2.4} /></g>; })}
        {/* the storm cloud: closes from the right, breaks up from the right, lit from inside by the bolts */}
        {balls.length > 0 && <g>{balls.map((q) => <circle key={q.i} cx={q.x} cy={q.y} r={q.r + q.rim} fill={INK} />)}{balls.map((q) => <circle key={q.i} cx={q.x} cy={q.y} r={q.r} fill={q.i < 7 ? "#46557C" : "#333F5E"} />)}{balls.filter((q) => q.i < 7).map((q) => <circle key={q.i} cx={q.x - q.r * 0.14} cy={q.y - q.r * 0.26} r={q.r * 0.66} fill="#5D6E99" />)}{balls.filter((q) => q.i < 7).map((q) => <path key={q.i} d={`M${(q.x - q.r * 0.5).toFixed(2)} ${(q.y - q.r * 0.5).toFixed(2)} A${(q.r * 0.7).toFixed(2)} ${(q.r * 0.7).toFixed(2)} 0 0 1 ${(q.x + q.r * 0.1).toFixed(2)} ${(q.y - q.r * 0.74).toFixed(2)}`} fill="none" stroke="#8A9BC6" strokeWidth="1.8" strokeLinecap="round" />)}{glow > 0.02 && <Own.ellipse cx={strokes[1].light > strokes[0].light ? 124 : 46} cy="42" rx="40" ry="20" fill="url(#storm-glow)" opacity={glow} />}</g>}
        {/* the land, darker under the cloud, golden in the low sun afterwards */}
        <g style={{ filter: `brightness(${(1 - 0.3 * dark).toFixed(3)}) saturate(${(1 - 0.25 * dark).toFixed(3)}) sepia(${(0.28 * gold).toFixed(3)})` }}>
        <path d={LAND} fill="#6DB36A" {...line} strokeWidth="3.2" /><path d={STONES} fill="#D3C9BB" {...line} strokeWidth="2" />
        {/* houses */}
        <House x={14} w={34} h={34} wall="#FFF1D8" roof="#C4513B" isTimber lit={lamp} /><House x={52} w={30} h={29} wall="#CFE3F2" roof="#A8432F" lit={lamp} />
        {/* weather cock: jumps round with the gust and swings past */}
        <g transform={`translate(31 ${STREET - 34 - 19})`} {...line}><path d="M0 0 V-11" strokeWidth="1.8" /><path d="M-4 -4 h8 M0 -8" strokeWidth="1.1" /><g transform={`translate(0 -12) scale(${(Math.cos((vaneAt(s) * Math.PI) / 180) || 0.02).toFixed(3)} 1)`}><path d="M-7 1 C-7.6 -5 -4 -5 -3 -2 C0 -1 2 -2 3 -6 L4.4 -4.4 L6.6 -4 L4.6 -2.4 C4.4 2 -1 4 -4 2 Z" fill="#FFC53D" strokeWidth="1.3" /></g></g>
        {/* gutter and downpipe, water from the roofs */}
        <g fill="none" strokeLinecap="round"><path d={`M48.6 ${STREET - 32} H52 M50 ${STREET - 32} V${STREET + 1} q0 3 4 3`} stroke={INK} strokeWidth="3.6" /><path d={`M50 ${STREET - 32} V${STREET + 1} q0 3 4 3`} stroke="#8E99AB" strokeWidth="1.5" />{rain > 0.1 && <path d={`M54 ${STREET + 4} q${5 + Math.sin(s * 0.22)} 2 7 ${8 + Math.sin(s * 0.29)}`} stroke="#BFE0FA" strokeWidth="3" opacity={soft(rain, 0.1, 0.6)} />}{rain > 0.1 && <path d={`M13 ${STREET - 34} L31 ${STREET - 54} L49 ${STREET - 34} M51 ${STREET - 29} L67 ${STREET - 47} L83 ${STREET - 29}`} stroke="#E4EEF9" strokeWidth="2" strokeDasharray="1.6 3" strokeDashoffset={s * 1.2} opacity={0.85 * soft(rain, 0.1, 1)} />}</g>
        {/* washing line */}
        <g {...line}><path d={`M112 ${STREET + 3} V${STREET - 27}`} strokeWidth="3.2" /><path d={`M82 ${STREET - 25} Q97 ${STREET - 20 + wind * 0.6} 112 ${STREET - 25}`} fill="none" strokeWidth="1.3" />{[0, 1, 2].map((i) => { const x = 86.4 + i * 8; const y = STREET - 23.4 + Math.sin(((i + 1) / 4) * Math.PI) * 1.6; const loose = i === 2 ? part(s, GUST + 4, GUST + 34) * (1 - part(s, 340, 368)) : 0; const a = towelAt(i, s) * (1 - 0.2 * loose); return <g key={i} transform={`translate(${x} ${y.toFixed(2)}) rotate(${(26 * loose).toFixed(2)})`}><path d={(() => { const r = (a * Math.PI) / 180; const [dx, dy] = [-Math.sin(r) * 12, Math.cos(r) * 12]; return `M0 0 Q${dx * 0.3} ${dy * 0.55} ${dx.toFixed(2)} ${dy.toFixed(2)} l${6 * (1 - 0.3 * Math.abs(Math.sin(r)))} ${(-1.2 * Math.sin(r) + Math.sin(s * 0.2 + i) * wind * 0.5).toFixed(2)} Q${6.4 + dx * 0.4} ${dy * 0.5} 6.4 0 Z`; })()} fill={["#E5484D", "#FFC53D", "#5CA0F2"][i]} strokeWidth="1.7" /></g>; })}</g>
        {/* street of cobbles; it gets dark spot by spot */}
        <Own.g clipPath="url(#storm-stones)">
        {spots.map((q) => s > q.at && s < 330 + rnd(q.i, 14) * 34 ? <ellipse key={q.i} cx={q.x} cy={q.y} rx={3.2 + rnd(q.i, 15)} ry="1.4" fill="#8B8374" opacity={0.9 * part(s, q.at, q.at + 12) * (1 - part(s, 326 + rnd(q.i, 14) * 24, 340 + rnd(q.i, 14) * 30))} /> : null)}
        <path d={STONES} fill="#6F6D70" opacity={(0.62 * wet).toFixed(3)} /><g fill="none" stroke={INK} strokeWidth="0.9" opacity="0.3">{range(5).map((r) => <path key={r} d={range(24).map((i) => `M${8 + ((i * 8 + (r % 2) * 4) % 188)} ${STREET + 9 + r * 7} q3.6 -2.8 7 0`).join("")} />)}</g></Own.g>
        {/* bench, dry below */}
        <g {...line}><path d={`M118 ${STREET + 7} h22 l1 4 h-24 Z`} fill="#E3DACB" stroke="none" /><path d={`M118 ${STREET - 3} H140 M118 ${STREET - 8} H140`} strokeWidth="3.6" /><path d={`M118 ${STREET - 3} H140 M118 ${STREET - 8} H140`} stroke="#3E8B5C" strokeWidth="1.5" /><path d={`M121 ${STREET - 10} V${STREET + 5} M137 ${STREET - 10} V${STREET + 5}`} strokeWidth="1.9" /></g>
        {/* puddle: grows out of the dip, mirrors, rings of the drops */}
        {puddle > 0.02 && <g><path d={pud(puddle)} fill={blend(dark, "#A9CDEC", "#7C8BA6")} {...line} strokeWidth="1.7" /><Own.g clipPath="url(#storm-puddle)"><g opacity="0.5"><path d="M74 170 h24 v10 l-12 8 l-12 -8 Z" fill="#C4513B" /><path d="M132 168 q8 18 -2 22 q-10 -4 -4 -22 Z" fill="#4C9562" /></g>{gold > 0 && <path d="M56 176 h20 l-6 12 h-20 Z" fill="#FFD76A" opacity={gold * 0.6} />}
          {rain > 0.06 && range(11).map((i) => { const k = ((s * 0.026 + rnd(i, 21)) % 1); const n = Math.floor(s * 0.026 + rnd(i, 21)); const [x, y] = [62 + rnd(n * 13 + i, 22) * 76, 175.6 + rnd(n * 7 + i, 23) * 9]; return <ellipse key={i} cx={x} cy={y} rx={1 + 9 * k} ry={0.4 + 2.4 * k} fill="none" stroke={PAPER} strokeWidth="1.1" opacity={puff(k) * Math.min(1, rain * 2)} />; })}</Own.g></g>}
        {/* linden tree: trunk, crown and leaves answer to the wind one after the other */}
        <g transform={`rotate(${(crown * 0.35).toFixed(2)} 166 ${STREET + 6})`} {...line}><path d={`M162 ${STREET + 7} Q164 ${STREET - 14} 161 ${STREET - 28} H171 Q168 ${STREET - 14} 171 ${STREET + 7} Z`} fill="#8A5A33" strokeWidth="2.6" /><g transform={`rotate(${(crown * 0.65).toFixed(2)} 166 ${STREET - 22})`}>{[[166, 104, 19], [151, 112, 14], [181, 113, 14], [158, 94, 14], [175, 94, 13], [166, 119, 15]].map(([x, y, r], i) => <circle key={i} cx={x + leaf * 0.03 * (i % 3)} cy={y} r={r + 1.5} fill={INK} strokeWidth="0" />)}{[[166, 104, 19], [151, 112, 14], [181, 113, 14], [158, 94, 14], [175, 94, 13], [166, 119, 15]].map(([x, y, r], i) => <circle key={i} cx={x + leaf * 0.03 * (i % 3)} cy={y} r={r - 0.6} fill="#57A866" strokeWidth="0" />)}{range(22).map((i) => { const a = rnd(i, 31) * 6.3; const q = Math.sqrt(rnd(i, 32)) * 21; const pale = rnd(i, 33) > 0.45 ? soft(wind, 0.5, 1.6) : 0; return <path key={i} d="M-3.4 0 Q0 -3 3.4 0 Q0 3 -3.4 0 Z" fill={blend(pale, i % 3 ? "#7CC47F" : "#3E8B50", "#CFE6B8")} strokeWidth="0" transform={`translate(${(166 + Math.cos(a) * q * 1.15).toFixed(2)} ${(106 + Math.sin(a) * q * 0.85).toFixed(2)}) rotate(${(leaf * (0.8 + rnd(i, 34)) + i * 40).toFixed(2)})`} />; })}</g></g>
        </g>
        {/* street lamp */}
        <g transform={`rotate(${(-lampSwingAt(s) * 0.05).toFixed(2)} 104 ${STREET + 14})`} {...line}>{lamp > 0.02 && <><Own.circle cx="104" cy={STREET - 30} r="26" stroke="none" fill="url(#storm-lamp)" opacity={lamp} /><path d={`M100 ${STREET - 26} L88 ${STREET + 16} H120 L108 ${STREET - 26} Z`} fill="#FFE08A" stroke="none" opacity={0.2 * lamp} /></>}<path d={`M104 ${STREET + 14} V${STREET - 24}`} strokeWidth="4.4" /><path d={`M100 ${STREET + 14} h8`} strokeWidth="4" /><path d={`M100 ${STREET - 25} L98.6 ${STREET - 35} H109.4 L108 ${STREET - 25} Z`} fill={blend(lamp, "#DCE6F2", "#FFE89A")} strokeWidth="2" /><path d={`M97 ${STREET - 35} L104 ${STREET - 41} L111 ${STREET - 35} Z`} fill="#33425E" strokeWidth="2" /></g>
        {/* gust: dust and leaves run along the street before the rain */}
        {s > GUST - 2 && s < 260 && range(14).map((i) => { const q = s - GUST - rnd(i, 41) * 40; if (q < 0) return null; const x = 206 - q * (1.7 + rnd(i, 42) * 0.9); const y = STREET - 4 - Math.sin(q * 0.07 + i) ** 2 * (10 + rnd(i, 43) * 46) + 14 * rnd(i, 44); return x > -8 ? <path key={i} d="M-3.6 0 Q0 -3 3.6 0 Q0 3 -3.6 0 Z" fill={["#E9A53C", "#7CC47F", "#C4703B"][i % 3]} {...line} strokeWidth="1.1" opacity={Math.min(1, Math.max(0, (196 - x) / 14), Math.max(0, (x - 2) / 14))} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(q * (3.4 + i * 0.3)).toFixed(2)}) scale(1 ${Math.cos(q * 0.13 + i).toFixed(3)})`} /> : null; })}
        {s > GUST && s < GUST + 90 && range(5).map((i) => { const q = (s - GUST) / 90; return <path key={i} d={`M${206 - q * 300 + i * 34} ${STREET + 10 + (i % 3) * 7} q-9 -7 -18 -2 q-8 -6 -16 1`} fill="none" stroke="#B9A88C" strokeWidth="2" strokeLinecap="round" opacity={Math.sin(q * Math.PI) * Math.min(1, Math.max(0, (212 - q * 300 + i * 34 - 24) / 20)) * Math.min(1, Math.max(0, (206 - (206 - q * 300 + i * 34)) / 30))} />; })}
        {/* rain */}
        {rain > 0.01 && <><path d={streaks(230, 2.4, 4.6, 51)} stroke="#7FA6D8" strokeWidth="1" strokeLinecap="round" opacity="0.6" /><path d={streaks(120, 4, 8.4, 61)} stroke="#3F78C0" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" /></>}
        {rain > 0.1 && range(16).map((i) => { const k = (s * 0.045 + rnd(i, 71)) % 1; const n = Math.floor(s * 0.045 + rnd(i, 71)); const [x, y] = [24 + rnd(n * 11 + i, 72) * 152, STREET + 9 + rnd(n * 5 + i, 73) * 24]; return <path key={i} d={`M${x - 2 - 2 * k} ${y - 3 * k} l-1 -1.4 M${x} ${y - 1} v${-2 - 3 * k} M${x + 2 + 2 * k} ${y - 3 * k} l1 -1.4`} stroke="#EAF3FD" strokeWidth="1.1" strokeLinecap="round" opacity={puff(k) * soft(rain, 0.1, 0.8)} />; })}
        {/* afterwards: drops from gutter and leaves, steam where the sun is */}
        {s > 280 && s < 356 && range(5).map((i) => { const k = ((s + i * 19) % (44 + i * 9)) / (44 + i * 9); const [x, y] = [[50, STREET - 30], [150, 122], [176, 124], [83, STREET - 26], [163, 130]][i]; return <path key={i} d={`M${x} ${(y + k * k * 30).toFixed(2)} v2.2`} stroke="#8CC3F0" strokeWidth="1.8" strokeLinecap="round" opacity={Math.min(1, puff(k) * 1.6) * part(s, 280, 292) * (1 - part(s, 336, 356))} />; })}
        {gold > 0 && range(6).map((i) => { const k = (s * 0.018 + i / 6) % 1; return <path key={i} d={`M${20 + i * 21} ${STREET + 18 - k * 22} q${4 * Math.sin(s / 9 + i)} -5 0 -10 q${-4 * Math.sin(s / 9 + i)} -5 0 -9`} fill="none" stroke="#A9B6CC" strokeWidth="2.4" strokeLinecap="round" opacity={Math.sin(k * Math.PI) * 0.6 * gold} />; })}
        {calm > 0.9 && s < 64 && range(3).map((i) => { const k = (s / 150 + i * 0.3) % 1; const a = Math.sin(s * 0.24 + i * 2) * 2.2; return <path key={i} d={`M-4.4 ${a} Q-2 -2 0 0 Q2 -2 4.4 ${a}`} fill="none" {...line} strokeWidth="1.5" transform={`translate(${20 + k * 90} ${70 - i * 9 + 8 * Math.sin(k * 7)})`} opacity={1 - part(s, 48, 64)} />; })}
      </g>
    </g>
  );
};
