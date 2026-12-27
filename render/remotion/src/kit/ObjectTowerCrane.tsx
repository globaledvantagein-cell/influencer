import { puff, soft } from "./calm";
import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";
import { BACK_ARM, BASE, CLIMB, DOWN, GROUND, HOUSE, LAMPS, MAST_X, PACKS, PACK_X, RELEASE, STOREY, TIP, barsAt, bendAt, clamp01, coursesAt, downAt, formsAt, hookPlan, isBehind, jibAt, level, loadAt, mod, part, plasterAt, rainAt, scaffoldAt, slabAt, slideAt, strokeAt, swayAt, tilesAt, topX, when } from "./towerMotion";
import { Own } from "./ownIds";

/**
 * A house grows storey by storey under a tower crane: bricks in courses, props and formwork, a bucket that pours each
 * slab, a scaffold that is always one storey ahead. The crane climbs once (a cage lifts its head, a mast section slides
 * in), sets the rafters and the green tree, and is let go at last: the wind turns it like a weathercock over lit windows.
 * Crane and house stand free on a patch of building site; a round magnifier shows bricks, slab and climbing close up.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rand = (i: number) => mod(Math.sin(i * 91.7 + 1.3) * 43758.5453, 1);
const blend = (a: string, b: string, k: number) => { const n = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(mix(n(a, i), n(b, i), k)).toString(16).padStart(2, "0")).join("")}`; };
const CRANE = "#FFC21F";
const CRANE_D = "#D99A0A";
const STEEL = "#C3CBD6";
const STEEL_D = "#6E7B8D";
const CONCRETE = "#C4C8CC";
const WINDOWS = range(5).map((i) => HOUSE.x + 8.5 + i * 18);
const COURSE = 1.16;
const RIDGE = level(4) - 22;
const RAFTERS = range(9).map((i) => ({ foot: HOUSE.x + i * 12, head: HOUSE.x + 9 + i * 9.75 }));

/* ------------------------------------------------------------------ house */
/** One storey: bricks course by course with open windows, props, formwork, slab and starter bars. Its floor is y = 0. */
const Storey = ({ t, k }: { t: number; k: number }) => {
  const laid = coursesAt(t, k);
  const forms = formsAt(t, k);
  const strip = k < 4 ? part(t, when(k + 1, 0.3), when(k + 1, 0.42)) : part(t, PACKS[0] - 8, PACKS[0]);
  const slab = slabAt(t, k);
  const bars = barsAt(t, k) * (k < 4 ? 1 - ease(t, when(k + 1, 0.2), when(k + 1, 0.4)) : 1 - ease(t, PACKS[0] - 6, PACKS[0]));
  if (laid <= 0) return null;
  const row = Math.floor(laid);
  const mason = (laid - row) * HOUSE.w; // the course that is being laid grows from the left
  const highAt = (x: number) => (row + (mason > x - HOUSE.x + 7 ? 1 : 0)) * COURSE;
  const wall = `M0 0 V${f2(-Math.min(10, row + (mason > 0 ? 1 : 0)) * COURSE)} H${f2(row >= 10 ? HOUSE.w : mason)} V${f2(-row * COURSE)} H${HOUSE.w} V0 Z`;
  return (
    <g transform={`translate(${HOUSE.x} ${level(k - 1)})`}>
      <Own.path d={wall} fill="url(#tower-brick)" {...line} strokeWidth="1.3" />
      {WINDOWS.map((wx, i) => {
        const x = wx - HOUSE.x;
        const isDoor = k === 1 && i === 2;
        const [low, top] = [isDoor ? 0 : 2 * COURSE, 8 * COURSE];
        const h = Math.min(top, highAt(wx));
        if (h <= low) return null;
        return (
          <g key={i}>
            <path d={`M${x} ${f2(-low)} V${f2(-h)} H${x + 7} V${f2(-low)} Z`} fill="#5A3A33" stroke={INK} strokeWidth="0.8" /><path d={`M${x + 0.4} ${f2(-low - 0.4)} H${x + 6.6}`} stroke="#8D6253" strokeWidth="0.9" />
            {forms > 0 && strip < 1 && <g opacity={f2((1 - strip) * Math.min(1, forms * 3))}><path d={`M${x + 1.8} ${f2(-low)} V${f2(-low - (h - low - 0.5) * forms)} M${x + 5.2} ${f2(-low)} V${f2(-low - (h - low - 0.5) * forms)}`} stroke="#E2404A" strokeWidth="0.9" /><path d={`M${x + 0.6} ${f2(-low - (h - low - 0.7) * forms)} h5.8`} stroke="#F0B84A" strokeWidth="1" /></g>}
            {laid >= 8.4 && <path d={`M${x - 1.2} ${f2(-top)} h9.4 v-1.16 h-9.4 Z`} fill={CONCRETE} stroke={INK} strokeWidth="0.7" />}
          </g>
        );
      })}
      {/* formwork along the edge, then the slab that spreads behind the bucket */}
      {forms > 0 && <g><path d={`M-1.4 -11.4 H${HOUSE.w + 1.4} V-13.6 H-1.4 Z`} fill="#8A6A3C" opacity={f2(forms * (1 - strip) * 0.9)} stroke="none" />
        {slab > 0 && <path d={`M-1 -11.6 V-13 H${f2((HOUSE.w + 2) * slab - 1 - (slab < 1 ? 2.5 : 0))} L${f2((HOUSE.w + 2) * slab - 1)} -11.6 Z`} fill={slab < 1 ? "#A3A9AF" : blend("#A3A9AF", CONCRETE, clamp01((t - when(k, 0.8)) / 16))} {...line} strokeWidth="1.2" />}
        <g transform={`translate(0 ${f2((1 - forms) * 9)})`} opacity={f2(1 - strip)}><path d={`M-1.8 -11.2 H${HOUSE.w + 1.8} V-12.6 H-1.8 Z`} fill="#F0B84A" {...line} strokeWidth="1" /><path d={range(12).map((i) => `M${i * 8.6 + 0.6} -11.2 v-1.4`).join(" ")} stroke="#A8741C" strokeWidth="0.7" /></g></g>}
      {bars > 0 && <path d={range(17).map((i) => `M${i * 6} -13 v${f2(-3.2 * bars)}`).join(" ")} stroke="#8A4A2E" strokeWidth="0.9" strokeLinecap="round" />}
    </g>
  );
};
/** Plaster, glass and light: comes down from the eaves behind the scaffold. */
const Finish = ({ t, dusk }: { t: number; dusk: number }) => {
  const done = plasterAt(t);
  if (done <= 0) return null;
  const top = level(4) + 0.4;
  const low = top + (BASE - top) * done;
  const lit = [[1, 1], [3, 3], [2, 0], [4, 4]];
  return (
    <g>
      <path d={`M${HOUSE.x - 0.6} ${top} H${HOUSE.x + HOUSE.w + 0.6} V${f2(low)} H${HOUSE.x - 0.6} Z`} fill={blend("#F7E2AE", "#D9BE9A", dusk)} {...line} strokeWidth="1.5" />{done < 1 && <path d={`M${HOUSE.x} ${f2(low - 0.6)} H${HOUSE.x + HOUSE.w}`} stroke={PAPER} strokeWidth="1" opacity="0.7" />}
      {[1, 2, 3].map((k) => (level(k) < low ? <path key={k} d={`M${HOUSE.x} ${level(k)} H${HOUSE.x + HOUSE.w}`} stroke={blend("#E0C587", "#B99A78", dusk)} strokeWidth="1.2" /> : null))}
      {low > 180.6 && <path d={`M${HOUSE.x - 0.6} 180.6 H${HOUSE.x + HOUSE.w + 0.6} V184 H${HOUSE.x - 0.6} Z`} fill="#8C97A8" stroke={INK} strokeWidth="0.9" />}
      {[4, 3, 2, 1].map((k) => WINDOWS.map((x, i) => {
        const y = level(k - 1) - 2 * COURSE;
        const isDoor = k === 1 && i === 2;
        if (y - 7 > low - 3) return null;
        const pane = ease(t, DOWN.from + ((y - top) / 52) * (DOWN.to - DOWN.from), DOWN.from + ((y - top) / 52) * (DOWN.to - DOWN.from) + 8);
        const order = lit.findIndex(([a, b]) => a === k && b === i);
        const glow = order < 0 ? 0 : part(t, LAMPS[order], LAMPS[order] + 6);
        if (isDoor) return <g key={`${k}${i}`} opacity={f2(pane)}><path d={`M${x - 0.6} 184 V174.6 H${x + 7.6} V184 Z`} fill="#1F6B45" {...line} strokeWidth="1.1" /><path d={`M${x + 1.4} 180 V176.4 H${x + 5.6} V180 Z`} fill={blend("#BFE0F5", "#FFD978", dusk)} stroke={INK} strokeWidth="0.6" /><path d={`M${x - 2.4} 173.6 h11.8`} {...line} strokeWidth="1.8" /></g>;
        return (
          <g key={`${k}${i}`} opacity={f2(pane)}>
            <path d={`M${x - 0.7} ${f2(y)} V${f2(y - 7)} h8.4 v7 Z`} fill={PAPER} {...line} strokeWidth="1" /><path d={`M${x + 0.4} ${f2(y - 0.9)} V${f2(y - 6)} h6.2 v5.1 Z`} fill={blend("#8CC4EA", "#3C5C86", dusk)} stroke="none" />{glow > 0 && <path d={`M${x + 0.4} ${f2(y - 0.9)} V${f2(y - 6)} h6.2 v5.1 Z`} fill="#FFD466" opacity={f2(glow)} stroke="none" />}
            <path d={`M${x + 3.5} ${f2(y - 6.4)} v5.8`} stroke={PAPER} strokeWidth="0.8" /><path d={`M${x + 1.2} ${f2(y - 4.8)} l1.6 -1.1`} stroke={PAPER} strokeWidth="0.6" opacity="0.8" /><path d={`M${x - 1.4} ${f2(y + 0.4)} h9.8`} {...line} strokeWidth="1.4" />
            {(k + i) % 3 === 0 && <g stroke="none">{range(4).map((n) => <circle key={n} cx={f2(x + 0.6 + n * 1.9)} cy={f2(y - 0.7 - (n % 2) * 0.5)} r="1.05" fill={n % 2 ? "#E2404A" : "#3E9150"} />)}</g>}
          </g>
        );
      }))}
    </g>
  );
};
const Spruce = () => <g><path d="M0 0 V-11" {...line} strokeWidth="1.4" /><path d="M-4 -2 L0 -7 L4 -2 Z M-3.2 -5.2 L0 -10 L3.2 -5.2 Z M-2.3 -8.4 L0 -12.6 L2.3 -8.4 Z" fill="#2E8B4A" {...line} strokeWidth="1" /></g>;
const Ribbons = ({ t }: { t: number }) => <g fill="none" strokeWidth="0.9" strokeLinecap="round">{["#E2404A", "#FFC21F", "#3B78C2"].map((c, i) => <path key={c} d={`M${f2(-1 + i)} ${-4 - i * 2} q${f2(3 + Math.sin(t * 0.1 + i))} ${f2(0.6 + Math.sin(t * 0.13 + i))} ${f2(6 + Math.sin(t * 0.09 + i) * 0.8)} ${f2(1 + Math.cos(t * 0.11 + i))}`} stroke={c} />)}</g>;
/** Rafters in three packs, battens, tiles from the eaves up in rows. */
const Roof = ({ t, dusk }: { t: number; dusk: number }) => {
  if (t < PACKS[0]) return null;
  const eaves = level(4);
  const packs = PACKS.filter((at) => t >= at).length;
  const tiles = tilesAt(t) * 9;
  const edge = (k: number) => [mix(HOUSE.x - 3, RAFTERS[0].head - 2, k), mix(HOUSE.x + HOUSE.w + 3, RAFTERS[8].head + 2, k)];
  const battens = range(7).map((i) => { const k = (i + 0.6) / 7.4; const from = mix(RAFTERS[0].foot, RAFTERS[0].head, k); const reachTo = range(packs).map((p) => ({ p, k: part(t, PACKS[p] + 2 + i * 0.7, PACKS[p] + 16 + i * 0.7) })); const last = reachTo.reduce((x, q) => { const a = q.p ? mix(RAFTERS[q.p * 3 - 1].foot, RAFTERS[q.p * 3 - 1].head, k) : from; const b = mix(RAFTERS[q.p * 3 + 2].foot, RAFTERS[q.p * 3 + 2].head, k); return q.k > 0 ? mix(a, b, q.k) : x; }, from); return `M${f2(from)} ${f2(mix(eaves, RIDGE, k))} H${f2(last)}`; }).join(" ");
  return (
    <g>
      <path d={RAFTERS.slice(0, packs * 3).map((r) => `M${r.foot} ${eaves} L${f2(r.head)} ${RIDGE}`).join(" ")} {...line} strokeWidth="2.8" /><path d={RAFTERS.slice(0, packs * 3).map((r) => `M${r.foot} ${eaves} L${f2(r.head)} ${RIDGE}`).join(" ")} stroke="#E3A860" strokeWidth="1.4" strokeLinecap="round" /><path d={battens} stroke={INK} strokeWidth="1.6" /><path d={battens} stroke="#F0C98A" strokeWidth="0.8" />
      {packs > 0 && <path d={`M${f2(RAFTERS[0].head - 1)} ${RIDGE} H${f2(RAFTERS[packs * 3 - 1].head + 1)}`} {...line} strokeWidth="2.8" />}{packs > 0 && <path d={`M${f2(RAFTERS[0].head - 1)} ${RIDGE} H${f2(RAFTERS[packs * 3 - 1].head + 1)}`} stroke="#E3A860" strokeWidth="1.3" strokeLinecap="round" />}
      {range(9).map((i) => { const done = clamp01(tiles - i); if (done <= 0) return null; const [k0, k1] = [i / 9, (i + 1) / 9]; const [[a, b], [c, e]] = [edge(k0), edge(k1)]; const [y0, y1] = [mix(eaves + 1.6, RIDGE, k0), mix(eaves + 1.6, RIDGE, k1)]; const n = 26; return <g key={i}><path d={`M${f2(a)} ${f2(y0)} L${f2(c)} ${f2(y1)} H${f2(mix(c, e, done))} L${f2(mix(a, b, done))} ${f2(y0)} Z`} fill={blend(i % 2 ? "#C8503A" : "#D25B41", i % 2 ? "#8C3A3A" : "#96423F", dusk)} stroke={INK} strokeWidth="0.8" /><path d={range(Math.floor(n * done)).map((m) => `M${f2(mix(a, b, (m + 0.5 + (i % 2) * 0.5) / n))} ${f2(y0)} v-2.1`).join(" ")} stroke="#8F3323" strokeWidth="0.6" /></g>; })}
      {tiles >= 9 && <g opacity={f2(soft(t, 396, 410))}><path d={`M${f2(edge(1)[0])} ${RIDGE} H${f2(edge(1)[1])}`} {...line} strokeWidth="3.4" /><path d={`M${f2(edge(1)[0])} ${RIDGE} H${f2(edge(1)[1])}`} stroke="#B4442F" strokeWidth="1.6" strokeLinecap="round" /><path d={`M${HOUSE.x - 4} ${eaves + 2} H${HOUSE.x + HOUSE.w + 4}`} {...line} strokeWidth="2.6" /><path d={`M${HOUSE.x - 4} ${eaves + 2} H${HOUSE.x + HOUSE.w + 4}`} stroke={STEEL} strokeWidth="1.2" />{[108, 144].map((x) => <g key={x}><path d={`M${x} 124 l0.9 -7 h6.2 l0.9 7 Z`} fill={PAPER} {...line} strokeWidth="1" /><path d={`M${x + 1.1} 123 l0.6 -5 h4.6 l0.6 5 Z`} fill={blend("#8CC4EA", "#3C5C86", dusk)} stroke="none" /></g>)}<path d="M100 114 V103 h6 V113 Z" fill="#B4684C" {...line} strokeWidth="1.2" /><path d="M99 103 h8" {...line} strokeWidth="1.6" /></g>}
      {packs === 3 && <g transform={`translate(${f2(RAFTERS[7].head)} ${RIDGE})`}><Spruce /><Ribbons t={t} /></g>}
    </g>
  );
};
/** Scaffold before the house: poles every 11 units, boards every 9, a net on the right third. */
const Scaffold = ({ t, wet }: { t: number; wet: number }) => {
  const down = downAt(t);
  if (down >= 1) return null;
  const topAt = (side: number) => { const full = BASE - 5 - STOREY * scaffoldAt(t, side); return mix(full, BASE, down); };
  const poles = range(10).map((i) => ({ x: 78.5 + i * 11.3, top: topAt(i / 9) }));
  const wind = (i: number) => Math.sin(t * 0.21 - i * 0.9) * (0.5 + 0.5 * Math.sin(t * 0.043)) * 1.1;
  const deck = range(7).map((j) => BASE - 9 * (j + 1));
  const covered = poles.slice(6);
  const net = `M${covered[0].x} ${f2(Math.min(BASE - 4, covered[0].top + 2))} ${covered.slice(1).map((p) => `L${f2(p.x)} ${f2(Math.min(BASE - 4, p.top + 2))}`).join(" ")} ${range(6).map((j) => `L${f2(poles[9].x + 1 + wind(j) * (j / 5))} ${f2(mix(poles[9].top + 2, BASE - 3, (j + 1) / 6))}`).join(" ")} ${range(5).map((j) => `Q${f2(mix(poles[9].x, covered[0].x, (j + 0.5) / 5))} ${f2(BASE - 3 + wind(j + 3) * 1.6)} ${f2(mix(poles[9].x, covered[0].x, (j + 1) / 5))} ${f2(BASE - 3)}`).join(" ")} Z`;
  return (
    <g>
      <path d={deck.map((y) => { const last = poles.filter((p) => p.top < y + 0.5); return last.length > 1 ? `M${f2(last[0].x)} ${f2(y - 4)} H${f2(last[last.length - 1].x)}` : ""; }).join(" ")} stroke={STEEL} strokeWidth="0.7" />{[[INK, 1.4], ["#E4E9F0", 0.7]].map(([c, w]) => <path key={c} d={poles.map((p) => `M${f2(p.x)} ${GROUND - 1} V${f2(p.top - 3)}`).join(" ")} stroke={String(c)} strokeWidth={Number(w)} fill="none" strokeLinecap="round" />)}
      {deck.map((y) => { const last = poles.filter((p) => p.top < y + 0.5); return last.length > 1 ? <path key={y} d={`M${f2(last[0].x - 1.5)} ${y} H${f2(last[last.length - 1].x + 1.5)} v1.3 H${f2(last[0].x - 1.5)} Z`} fill="#E0AE64" stroke={INK} strokeWidth="0.6" /> : null; })}
      {range(4).map((i) => { const [a, b] = [poles[i], poles[i + 1]]; const y = BASE - 9 * (i + 1); return b.top < y - 8 ? <path key={i} d={`M${f2(a.x + 1)} ${y} L${f2(b.x - 1)} ${y - 9}`} stroke={STEEL_D} strokeWidth="1" /> : null; })}
      {covered[0].top < BASE - 8 && <g><path d={net} fill={blend("#3FB3A2", "#237F86", wet)} opacity="0.42" stroke="none" /><path d={net} fill="none" stroke="#1E7F78" strokeWidth="0.9" /><path d={range(4).map((j) => { const x = mix(covered[0].x, poles[9].x, (j + 0.6) / 4.4); return `M${f2(x)} ${f2(topAt(0.75) + 6)} q${f2(wind(j) * 2.4)} ${f2((BASE - topAt(0.75)) * 0.4)} 0 ${f2(Math.max(0, BASE - topAt(0.75) - 12))}`; }).join(" ")} stroke="#1E7F78" strokeWidth="0.8" fill="none" opacity="0.7" /></g>}
    </g>
  );
};

/* ------------------------------------------------------------------ loads, drawn below the hook at (0, 0) */
const Pallet = ({ rows }: { rows: number }) => <g><path d="M-5.6 8 H5.6 M-5.6 9 H5.6" stroke={INK} strokeWidth="1.6" /><path d="M-5.6 8.4 H5.6" stroke="#D9A55B" strokeWidth="0.9" />{range(Math.ceil(rows)).map((r) => <g key={r}><path d={`M-5 ${f2(7.6 - r * 1.75)} h10 v-1.75 h-10 Z`} fill="#C9603F" stroke={INK} strokeWidth="0.6" /><path d={`M${r % 2 ? -1.7 : -2.6} ${f2(7.6 - r * 1.75)} v-1.75 M${r % 2 ? 1.7 : 0} ${f2(7.6 - r * 1.75)} v-1.75 M2.6 ${f2(7.6 - r * 1.75)} v-1.75`} stroke="#8F3323" strokeWidth="0.5" /></g>)}</g>;
const Bucket = ({ isFull }: { isFull: boolean }) => <g><path d="M-3.6 -1 L0 -4.6 L3.6 -1" fill="none" {...line} strokeWidth="1.3" /><path d="M-4.4 -1 H4.4 L3.8 4.2 L1.3 8 H-1.3 L-3.8 4.2 Z" fill="#E2404A" {...line} strokeWidth="1.3" /><path d="M-3 1 L-2.6 4" stroke="#F58A90" strokeWidth="1.1" strokeLinecap="round" />{isFull && <path d="M-3.8 -1.2 q3.8 -2.4 7.6 0 Z" fill="#A3A9AF" stroke={INK} strokeWidth="0.7" />}<path d="M-1.6 8 h3.2 v1.4 h-3.2 Z" fill={STEEL_D} stroke={INK} strokeWidth="0.8" /></g>;
const RafterPack = ({ at, isLast, t }: { at: number; isLast: boolean; t: number }) => { const three = RAFTERS.slice(at * 3, at * 3 + 3); const d = three.map((r) => `M${f2(r.foot - PACK_X[at])} 22 L${f2(r.head - PACK_X[at])} 0`).join(" "); return <g><path d={d} {...line} strokeWidth="2.8" /><path d={d} stroke="#E3A860" strokeWidth="1.4" strokeLinecap="round" /><path d={`M${f2(three[0].foot - PACK_X[at])} 15 L${f2(three[2].foot - PACK_X[at] - 1)} 6`} stroke={INK} strokeWidth="1.5" /><path d={`M${f2(three[0].foot - PACK_X[at])} 15 L${f2(three[2].foot - PACK_X[at] - 1)} 6`} stroke="#F0C98A" strokeWidth="0.8" />{isLast && <g transform={`translate(${f2(RAFTERS[7].head - PACK_X[2])} 0)`}><Spruce /><Ribbons t={t} /></g>}</g>; };

/* ------------------------------------------------------------------ crane */
const Crane = ({ t, dusk }: { t: number; dusk: number }) => {
  const plan = hookPlan(t);
  const psi = (plan.psi * Math.PI) / 180;
  const [c, s] = [Math.cos(psi), Math.sin(psi)];
  const jib = jibAt(t);
  const head = bendAt(t) * 1.5 * c; // the way of the mast head is drawn larger than life
  const bow = (y: number) => head * ((177 - y) / (177 - jib)) ** 2;
  const mast = (y0: number, y1: number, dx = 0) => { const [a, b] = [MAST_X + dx + bow(y0), MAST_X + dx + bow(y1)]; return { chords: `M${f2(a - 3.4)} ${f2(y0)} L${f2(b - 3.4)} ${f2(y1)} M${f2(a + 3.4)} ${f2(y0)} L${f2(b + 3.4)} ${f2(y1)}`, web: `M${f2(a - 3.4)} ${f2(y0)} L${f2((a + b) / 2 + 3.4)} ${f2((y0 + y1) / 2)} L${f2(b - 3.4)} ${f2(y1)} M${f2(b - 3.4)} ${f2(y1)} H${f2(b + 3.4)}` }; };
  const Section = ({ y0, y1, dx = 0 }: { y0: number; y1: number; dx?: number }) => { const m = mast(y0, y1, dx); return <g fill="none"><path d={`${m.chords} ${m.web}`} {...line} strokeWidth="2.5" /><path d={m.web} stroke={CRANE_D} strokeWidth="1" /><path d={m.chords} stroke={CRANE} strokeWidth="1.3" /></g>; };
  const built = t >= CLIMB.slide[1] ? 9 : 8;
  const slid = slideAt(t);
  const cage = jib + 8;
  const hx = MAST_X + head;
  const along = (r: number, y: number, side = 0): string => `${f2(hx + r * c + side * s)} ${f2(jib + y)}`;
  const chord = (r: number) => mix(7.5, 3.6, clamp01((r - 8) / (TIP - 8))); // the lattice gets lower towards the tip
  const steps = range(15).map((i) => 4 + (i * (TIP - 4)) / 14);
  const jibWeb = steps.slice(0, 14).map((r, i) => { const m = (r + steps[i + 1]) / 2; return `M${along(r, 0, 2.6)} L${along(m, -chord(m))} L${along(steps[i + 1], 0, 2.6)} M${along(r, 0, -2.6)} L${along(m, -chord(m))} L${along(steps[i + 1], 0, -2.6)}`; }).join(" ");
  const jibChords = `M${along(2, 0, 2.6)} L${along(TIP, 0, 2.6)} M${along(2, 0, -2.6)} L${along(TIP, 0, -2.6)} M${along(4, -7.5)} L${along(TIP - 4, -3.6)} M${along(TIP, 0, 2.6)} L${along(TIP - 4, -3.6)} L${along(TIP, 0, -2.6)} Z`;
  const back = `M${along(-2, 0, 2.6)} L${along(-BACK_ARM, 0, 2.6)} M${along(-2, 0, -2.6)} L${along(-BACK_ARM, 0, -2.6)} ${range(7).map((i) => `M${along(-3 - i * 6.6, 0)} l0 -4.4`).join(" ")} M${along(-2, -4.4)} L${along(-BACK_ARM, -4.4)}`;
  const winch = ((plan.y - jib) * 2) / 2.6; // two falls: the drum winds twice the way of the hook
  const Slab = ({ r }: { r: number }) => { const w = 2.4 * Math.abs(c) + 3 * s; const [x, y] = along(-r, 0).split(" ").map(Number); return <path d={`M${f2(x - w)} ${f2(y - 1.4)} h${f2(w * 2)} v13 h${f2(-w * 2)} Z`} fill={r === 36 ? "#A3A9AF" : CONCRETE} {...line} strokeWidth="1.2" />; };
  const near = c < 0.96 ? s : 0;
  const stroke = strokeAt(t);
  const [ax, ay] = [hx, jib - 19];
  return (
    <g>
      {/* foot with ballast, mast sections */}
      <path d={`M${MAST_X - 12} ${GROUND} h24 v-3 h-24 Z`} fill={CRANE_D} {...line} strokeWidth="1.4" />{[-11, 4].map((dx) => [0, 1].map((r) => <path key={`${dx}${r}`} d={`M${MAST_X + dx} ${183 - r * 3.4} h7 v-3.4 h-7 Z`} fill={r ? CONCRETE : "#A3A9AF"} {...line} strokeWidth="1.1" />))}
      <Section y0={183} y1={177} />{range(built).map((i) => <Section key={i} y0={177 - i * 13} y1={164 - i * 13} />)}
      {/* climbing cage: rides below the slewing ring, carries the spare section on a rail */}
      {t < CLIMB.slide[1] && <Section dx={11.5 * (1 - slid)} y0={jib + 20.2} y1={jib + 7.2} />}
      <g><path d={`M${f2(hx - 6)} ${f2(cage - 1)} V${f2(cage + 20)} M${f2(hx + 6)} ${f2(cage - 1)} V${f2(cage + 20)}`} {...line} strokeWidth="2.6" /><path d={`M${f2(hx - 6)} ${f2(cage - 1)} V${f2(cage + 20)} M${f2(hx + 6)} ${f2(cage - 1)} V${f2(cage + 20)}`} stroke="#E8743B" strokeWidth="1.3" />{[14, 20].map((dy) => <path key={dy} d={`M${f2(hx - 6.6)} ${f2(cage + dy)} H${f2(hx + 6.6)} v1.6 H${f2(hx - 6.6)} Z`} fill="#E8743B" {...line} strokeWidth="1" />)}<path d={`M${f2(hx - 6)} ${f2(cage + 12.6)} H${f2(hx + 17)}`} {...line} strokeWidth="2.4" /><path d={`M${f2(hx - 6)} ${f2(cage + 12.6)} H${f2(hx + 17)}`} stroke={STEEL} strokeWidth="1" />
        {/* hydraulic cylinder */}
        <path d={`M${f2(hx - 9)} ${f2(cage + 2)} v8`} {...line} strokeWidth="4.4" /><path d={`M${f2(hx - 9)} ${f2(cage + 2)} v8`} stroke="#3B78C2" strokeWidth="2.4" strokeLinecap="round" /><path d={`M${f2(hx - 9)} ${f2(cage + 10)} v${f2(2.4 + stroke)}`} {...line} strokeWidth="2.6" /><path d={`M${f2(hx - 9)} ${f2(cage + 10)} v${f2(2.4 + stroke)}`} stroke={PAPER} strokeWidth="1.1" /><path d={`M${f2(hx - 10.6)} ${f2(cage + 12.8 + stroke)} H${f2(hx - 3)}`} {...line} strokeWidth="2" /></g>
      {/* counter jib with its slabs, winch and crow */}
      <path d={back} {...line} strokeWidth="2.4" /><path d={back} stroke={CRANE} strokeWidth="1.2" />{[31, 36, 41].map((r) => <Slab key={r} r={r} />)}
      <g transform={`translate(${along(-20, -3.4)}) scale(${Math.max(0.35, Math.abs(c)).toFixed(4)} 1)`}><circle r="3.4" fill="#3B78C2" {...line} strokeWidth="1.2" /><path d="M0 -2.6 V2.6 M-2.6 0 H2.6" stroke={PAPER} strokeWidth="0.8" transform={`rotate(${f2(winch * 57.3)})`} /></g>
      {(() => { const hop = part(t, CLIMB.first[0], CLIMB.first[0] + 5) - part(t, CLIMB.second[1], CLIMB.second[1] + 6); return <g transform={`translate(${along(-30, -4.8 - hop * 5)})`}><path d="M-3.4 0 Q-2 -3.4 1 -3 L2.6 -4.6 Q4.6 -4.6 4.4 -3 L6 -2.6 L4.2 -2 Q2.6 0.4 -0.4 0 L-4.6 1 Z" fill="#23262C" stroke={INK} strokeWidth="0.6" />{hop > 0.05 && <path d={`M-1 -2 Q-3 ${f2(-6 - 3 * Math.sin(t * 0.35))} -6 ${f2(-4 - 4 * Math.sin(t * 0.35))}`} fill="none" stroke="#23262C" strokeWidth="2" strokeLinecap="round" />}</g>; })()}
      {/* slewing ring, head with stay ropes */}
      <path d={`M${f2(hx - 5)} ${f2(jib + 2)} h10 v5.4 h-10 Z`} fill="#59627A" {...line} strokeWidth="1.4" /><path d={`M${f2(hx - 4.4)} ${f2(jib + 4.6)} h8.8`} stroke={STEEL} strokeWidth="1" strokeDasharray="1.2 1" strokeDashoffset={f2(plan.psi * 0.09)} />
      <path d={`M${f2(ax)} ${f2(ay)} L${along(-BACK_ARM + 4, -4.4)} M${f2(ax)} ${f2(ay)} L${along(46, -chord(46))} M${f2(ax)} ${f2(ay)} L${along(96, -chord(96))}`} stroke={INK} strokeWidth="1.1" fill="none" />
      <path d={`M${along(-3, 1)} L${f2(ax)} ${f2(ay)} L${along(4, 1)} M${along(-1.8, -7)} L${along(2.4, -7)}`} {...line} strokeWidth="2.8" fill="none" /><path d={`M${along(-3, 1)} L${f2(ax)} ${f2(ay)} L${along(4, 1)} M${along(-1.8, -7)} L${along(2.4, -7)}`} stroke={CRANE} strokeWidth="1.4" fill="none" />
      <circle cx={f2(ax)} cy={f2(ay - 1.6)} r="1.7" fill="#E2262D" stroke={INK} strokeWidth="0.8" />{dusk > 0.3 && <circle cx={f2(ax)} cy={f2(ay - 1.6)} r="4" fill="#FF5A5F" opacity={f2(dusk * 0.3)} stroke="none" />}<g transform={`translate(${f2(ax + 3.2)} ${f2(ay + 1)})`}><path d="M0 3 V-3" stroke={INK} strokeWidth="0.9" /><path d={[0, 1, 2].map((i) => `M0 -3 H${f2(Math.sin(t * 0.4 + i * 2.094) * 2.4)}`).join(" ")} stroke={INK} strokeWidth="0.6" />{[0, 1, 2].map((i) => <circle key={i} cx={f2(Math.sin(t * 0.4 + i * 2.094) * 2.4)} cy="-3" r="0.9" fill={PAPER} stroke={INK} strokeWidth="0.5" />)}</g>
      {/* jib, cabin */}
      <path d={jibWeb} fill="none" stroke={INK} strokeWidth={f2(1.7 + near * 0.3)} strokeLinejoin="round" /><path d={jibWeb} fill="none" stroke={CRANE_D} strokeWidth="0.8" strokeLinejoin="round" /><path d={jibChords} fill="none" {...line} strokeWidth={f2(2.4 + near * 0.5)} /><path d={jibChords} fill="none" stroke={CRANE} strokeWidth="1.2" strokeLinejoin="round" />
      <g transform={`translate(${along(7, 1, 3)})`}><path d="M-3.6 0 H3.8 L4.8 4 L3.6 7.6 H-3.6 Z" fill={CRANE} {...line} strokeWidth="1.3" /><path d="M-0.6 1.4 H3 L3.8 4 L3 5.6 H-0.6 Z" fill={blend("#7FB6DC", "#35507A", dusk)} stroke={INK} strokeWidth="0.7" /></g>
    </g>
  );
};
/** Trolley, ropes, hook block and what hangs on it. */
const Hook = ({ t }: { t: number }) => {
  const plan = hookPlan(t);
  const c = Math.cos((plan.psi * Math.PI) / 180);
  const x = topX(t) + bendAt(t) * 1.5 * c;
  const y = jibAt(t) + 1.6;
  const a = swayAt(t);
  const long = plan.y - y;
  const load = loadAt(t);
  const slack = load === "none" ? 1 - clamp01((t - PACKS[2]) / 4) : 0;
  const [hx, hy] = [x + Math.sin(a) * long, y + Math.cos(a) * long];
  const wide = 1.6 * Math.max(0.45, c);
  const pack = PACKS.findIndex((at) => t < at);
  const pours = [1, 2, 3, 4].some((k) => t > when(k, 0.555) && t < when(k, 0.77));
  const drips = [1, 2, 3, 4].some((k) => t >= when(k, 0.77) && t < when(k, 0.94));
  return (
    <g>
      <path d={`M${f2(x - wide)} ${f2(y)} Q${f2((x + hx) / 2 - wide - slack)} ${f2((y + hy) / 2)} ${f2(hx - 1.2)} ${f2(hy)} M${f2(x + wide)} ${f2(y)} Q${f2((x + hx) / 2 + wide + slack)} ${f2((y + hy) / 2)} ${f2(hx + 1.2)} ${f2(hy)}`} fill="none" stroke={INK} strokeWidth="0.95" />
      <path d={`M${f2(x - 2 - 2 * c)} ${f2(y - 1.8)} H${f2(x + 2 + 2 * c)} V${f2(y + 0.8)} H${f2(x - 2 - 2 * c)} Z`} fill="#E8743B" {...line} strokeWidth="1.1" />
      <g transform={`translate(${f2(hx)} ${f2(hy)}) rotate(${f2(-a * 57.3)})`}>
        <path d="M-2.4 -2 H2.4 V1.6 H-2.4 Z" fill={CRANE} {...line} strokeWidth="1.1" /><path d="M-1.4 1 L1.2 -1.6" stroke="#E2262D" strokeWidth="1.1" /><path d="M0 1.6 v1.4 q2 0.8 0.6 2.2 q-1.6 0.8 -2.2 -0.8" fill="none" {...line} strokeWidth="1.2" />
        {load === "bricks" && <g><path d="M0 3 L-5 5.6 M0 3 L5 5.6" stroke={INK} strokeWidth="0.9" /><g transform="translate(0 4)"><path d="M-5 -2.4 V8 M5 -2.4 V8" stroke={INK} strokeWidth="0.7" /><Pallet rows={5} /></g></g>}
        {load === "bucket" && <g transform="translate(0 4)"><Bucket isFull={!drips} />{pours && <path d="M-1 9.4 h2 l1.6 4 h-5.2 Z" fill="#A3A9AF" stroke={INK} strokeWidth="0.6" />}{drips && [0, 1].map((i) => { const q = mod(t / 17 + i / 2, 1); return <circle key={i} cx={i - 0.5} cy={f2(10 + q * q * 13)} r="0.8" fill="#8F969D" stroke="none" opacity={f2(puff(q))} />; })}</g>}
        {(load === "rafters" || load === "tree") && pack >= 0 && <g><path d="M0 3 L-7 9 M0 3 L7 9" stroke={INK} strokeWidth="0.9" /><g transform="translate(0 4)"><RafterPack at={pack} isLast={load === "tree"} t={t} /></g></g>}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ site */
const Site = ({ t, dusk }: { t: number; dusk: number }) => {
  const left = 4 - [1, 2, 3, 4].filter((k) => t >= (k === 1 ? 2 : k === 4 ? CLIMB.from : when(k, 0))).length;
  const hasBucket = loadAt(t) !== "bucket";
  const wet = rainAt(t);
  const puddle = Math.max(wet, 1 - clamp01((t - 190) / 110)) * (t < 166 ? 0 : 1);
  return (
    <g>
      <path d="M5 187.6 Q8 184.8 40 185.6 T100 185.4 T160 185.8 T195 187.6 Q193 191 180 191.6 Q172 196 158 194.8 Q146 199.6 128 196.6 Q112 200 96 196.8 Q78 200 62 196 Q46 198.6 36 194 Q26 194.6 20 191.4 Q8 191 5 187.6 Z" fill={blend("#C9A777", "#A48A6E", dusk)} {...line} strokeWidth="2.4" /><path d={[7, 12, 22, 36, 183, 188, 192].map((x, i) => `M${x} 187.6 q${f2(0.6 + Math.sin(t * 0.09 + i) * 0.5)} -3 ${f2(1.4 + Math.sin(t * 0.09 + i) * 0.9)} -${4 + (i % 3)}`).join(" ")} stroke="#3E8A4B" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M80 184 H180 V187 H80 Z" fill={CONCRETE} {...line} strokeWidth="1.3" />
      {t < when(1, 0.5) && <path d={range(17).map((i) => `M${82 + i * 6} 184 v${f2(-3.2 * (1 - ease(t, when(1, 0.22), when(1, 0.5))))}`).join(" ")} stroke="#8A4A2E" strokeWidth="0.9" strokeLinecap="round" />}
      {/* office, toilet, silo, sand */}
      <path d="M11 172 H33 V186 H11 Z" fill={PAPER} {...line} strokeWidth="1.5" /><path d="M11 172 H33 M14 174 V184 M30 174 V184" stroke="#B9C3D0" strokeWidth="0.9" /><path d="M10 172 H34" {...line} strokeWidth="2.2" /><path d="M14.6 175.4 h7 v4.6 h-7 Z" fill={blend("#8CC4EA", "#FFD466", part(t, 418, 426))} stroke={INK} strokeWidth="0.9" /><path d="M24.6 175.4 h4.6 V186 h-4.6 Z" fill="#3B78C2" stroke={INK} strokeWidth="0.9" />
      <path d="M35 176 h6 v10 h-6 Z" fill="#2FA39A" {...line} strokeWidth="1.2" /><path d="M34.4 176 h7.2 l-1.4 -2 h-4.4 Z" fill="#1E7F78" {...line} strokeWidth="1" /><path d="M38.6 180.6 h0.6" {...line} strokeWidth="1" />
      {/* bricks and bucket on the ground, where the hook picks them up */}
      {range(left).map((i) => <g key={i} transform={`translate(${69.4 + i * 0.5} ${177 - (left - 1 - i) * 0.6})`}><Pallet rows={5} /></g>).slice(-1)}
      {hasBucket && t < 390 && <g transform="translate(77.4 176.6)"><Bucket isFull={false} /></g>}
      {t > 300 && t < PACKS[2] - 12 && <g>{[0, 1, 2].slice(PACKS.filter((at) => t > at - 12).length).map((i) => <path key={i} d={`M60 ${185 - i * 2.6} h26`} {...line} strokeWidth="2.6" />)}{[0, 1, 2].slice(PACKS.filter((at) => t > at - 12).length).map((i) => <path key={i} d={`M60 ${185 - i * 2.6} h26`} stroke="#E3A860" strokeWidth="1.3" />)}</g>}
      {/* puddle */}
      {puddle > 0.02 && <ellipse cx="52" cy="190" rx={f2(8 * puddle)} ry={f2(1.4 * puddle)} fill="#7FB1D6" stroke={INK} strokeWidth="0.8" />}
      {/* red and white boards */}
      {range(9).map((i) => <g key={i} transform={`translate(${46 + i * 14} 188)`}><path d="M1 0 V6 M13 0 V6" {...line} strokeWidth="1.2" /><path d="M0 0.4 h14 v4 h-14 Z" fill={PAPER} {...line} strokeWidth="0.8" /><path d="M1.6 0.8 h2.6 v3.2 h-2.6 Z M5.8 0.8 h2.6 v3.2 h-2.6 Z M10 0.8 h2.6 v3.2 h-2.6 Z" fill="#E2262D" stroke="none" /></g>)}
    </g>
  );
};
/** What floats free above the site: sun, a cloud, the rain cloud, later moon and stars. */
const Weather = ({ t, dusk }: { t: number; dusk: number }) => {
  const wet = rainAt(t);
  const cloud = "M-14 6 q-5 -7 4 -8 q3 -9 11 -4 q9 -3 9 5 q8 0 5 7 Z";
  const sun = (1 - part(t, 396, 412)) * (1 - 0.7 * wet);
  const night = part(t, 416, 430);
  return (
    <g>
      <g transform={`translate(${f2(112 + t * 0.15)} ${f2(26 + t * 0.012)})`} opacity={f2(sun)}><path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2 + t * 0.015; return `M${f2(Math.cos(a) * 11.4)} ${f2(Math.sin(a) * 11.4)} L${f2(Math.cos(a) * 14.6)} ${f2(Math.sin(a) * 14.6)}`; }).join(" ")} {...line} strokeWidth="2" /><circle r="8" fill="#FFCF40" {...line} strokeWidth="2.2" /></g>
      <path transform={`translate(${f2(96 + t * 0.12)} 33) scale(0.9)`} d={cloud} fill={blend(PAPER, "#E8C9C2", dusk)} {...line} strokeWidth="2.2" opacity={f2(1 - wet)} />
      <g transform="translate(150 24)" opacity={f2(night)}><path d="M2.4 -8 A8 8 0 1 0 8 2.4 A6.8 6.8 0 0 1 2.4 -8 Z" fill="#FFF3D0" {...line} strokeWidth="2" />{[[22, -6, 2.4], [32, 8, 1.8], [-20, -7, 1.9]].map(([x, y, r]) => <path key={x} d={`M${x} ${y - r} L${x + r * 0.3} ${f2(y - r * 0.3)} L${x + r} ${y} L${x + r * 0.3} ${f2(y + r * 0.3)} L${x} ${y + r} L${x - r * 0.3} ${f2(y + r * 0.3)} L${x - r} ${y} L${x - r * 0.3} ${f2(y - r * 0.3)} Z`} fill="#FFD466" {...line} strokeWidth="1" />)}</g>
      {wet > 0 && <g opacity={f2(wet)}><path d={range(34).map((i) => { const x = 104 + rand(i) * 78; const y = 36 + mod(rand(i + 60) * 146 + t * 4.2, 146); return `M${f2(x)} ${f2(y)} l-1.1 5.4`; }).join(" ")} stroke="#5E9FD6" strokeWidth="1.2" strokeLinecap="round" /><path transform={`translate(${f2(132 + (t - 180) * 0.3)} 31) scale(1.7 1.35)`} d={cloud} fill="#94A1B2" {...line} strokeWidth="1.6" /><path transform={`translate(${f2(160 + (t - 180) * 0.2)} 34) scale(1.2)`} d={cloud} fill="#B3BECC" {...line} strokeWidth="1.9" /></g>}
    </g>
  );
};
/** Three close-ups: when they are open, what they look at, how large. */
const CLOSE_UPS = [{ from: 30, to: 62, size: 2.5 }, { from: 114, to: 140, size: 2.3 }, { from: 209, to: 252, size: 1.75 }];
const LENS = { x: 158, y: 97, r: 31 };

export const TowerCraneObject: Draw = ({ t }) => {
  const dusk = part(t, 392, 448) * 0.6;
  const wet = rainAt(t);
  const behind = isBehind(t);
  const pallet = [1, 2, 3, 4].find((k) => t >= when(k, 0.2) && t < when(k, 0.62));
  const psi = (hookPlan(t).psi * Math.PI) / 180;
  const shade = HOUSE.x + 20 + 60 * Math.cos(psi + 0.5);
  const wallTop = [1, 2, 3, 4].reduce((y, k) => (coursesAt(t, k) >= 10 ? level(k) : y), BASE);
  const World = (
    <g>
      <Site t={t} dusk={dusk} />
      {[1, 2, 3, 4].map((k) => <Storey key={k} t={t} k={k} />)}
      {pallet && <g transform={`translate(91 ${level(pallet - 1) - 9})`} opacity={f2(1 - part(t, when(pallet, 0.57), when(pallet, 0.62)))}><Pallet rows={5 * (1 - coursesAt(t, pallet) / 10)} /></g>}
      <Finish t={t} dusk={dusk} /><Roof t={t} dusk={dusk} />
      <Own.g clipPath="url(#tower-wall)"><path d={`M${f2(shade - 40)} 190 L${f2(shade + 30)} 120 h9 L${f2(shade - 31)} 190 Z`} fill="#2A1F3A" opacity={f2(0.17 * (1 - dusk) * (1 - wet))} stroke="none" /></Own.g>
      {behind && <Hook t={t} />}<Scaffold t={t} wet={wet} /><Crane t={t} dusk={dusk} />{!behind && <Hook t={t} />}
    </g>
  );
  const shot = CLOSE_UPS.findIndex((c) => t >= c.from && t < c.to);
  const lens = shot < 0 ? null : (() => {
    const c = CLOSE_UPS[shot];
    const open = part(t, c.from, c.from + 20) * (1 - part(t, c.to - 18, c.to));
    const at: [number, number] = shot === 0 ? [reach(t, [30, 62], [100, 118]), 176] : shot === 1 ? [topX(t) + 1, 153] : [65, jibAt(t) + 17];
    return { ...c, open, at };
  })();
  return (
    <g opacity={soft(t, 0, 14)}>
      <defs><Own.clipPath id="tower-lens"><circle r={LENS.r} /></Own.clipPath><Own.clipPath id="tower-wall"><rect x={HOUSE.x} y={wallTop} width={HOUSE.w} height={f2(BASE - wallTop)} /></Own.clipPath><Own.pattern id="tower-brick" patternUnits="userSpaceOnUse" width="4.8" height="2.32"><rect width="4.8" height="2.32" fill="#D0694A" /><path d="M0 0 H4.8 M0 1.16 H4.8 M0 0 V1.16 M2.4 1.16 V2.32" stroke="#9A4330" strokeWidth="0.34" /></Own.pattern></defs>
      <g transform="translate(0 -3)">
        <Weather t={t} dusk={dusk} />{World}
        {t > RELEASE && range(3).map((i) => { const q = mod((t - RELEASE) / 46 + i / 3, 1); return <path key={i} d={`M${f2(10 + q * 140)} ${40 + i * 22} q10 -4 20 0 t18 -1`} fill="none" stroke="#9FC6E4" strokeWidth="2" strokeLinecap="round" opacity={f2(0.9 * Math.sin(q * Math.PI) * ease(t, RELEASE, RELEASE + 10))} />; })}
        {/* magnifier with a ring at the place it shows */}
        {lens && lens.open > 0.01 && (() => { const ring = (LENS.r / lens.size) * 0.62; const [dx, dy] = [LENS.x - lens.at[0], LENS.y - lens.at[1]]; const far = Math.hypot(dx, dy); const [nx, ny] = [-dy / far, dx / far]; return (
          <g>
            <path d={[-1, 1].map((k) => `M${f2(lens.at[0] + nx * ring * k)} ${f2(lens.at[1] + ny * ring * k)} L${f2(LENS.x + nx * LENS.r * 0.96 * k * lens.open)} ${f2(LENS.y + ny * LENS.r * 0.96 * k * lens.open)}`).join(" ")} stroke={INK} strokeWidth="1.3" strokeDasharray="3 2.6" opacity={f2(Math.max(0, lens.open * 2 - 1))} /><circle cx={f2(lens.at[0])} cy={f2(lens.at[1])} r={f2(ring)} fill="none" stroke={INK} strokeWidth="2.8" /><circle cx={f2(lens.at[0])} cy={f2(lens.at[1])} r={f2(ring)} fill="none" stroke="#FFC53D" strokeWidth="1.3" />
            <g transform={`translate(${LENS.x} ${LENS.y}) scale(${f2(lens.open)})`}><circle r={LENS.r} fill="#CFE6F7" /><Own.g clipPath="url(#tower-lens)"><g transform={`scale(${lens.size}) translate(${f2(-lens.at[0])} ${f2(-lens.at[1])})`}>{World}</g></Own.g><circle r={LENS.r} fill="none" stroke={INK} strokeWidth="6" /><circle r={LENS.r} fill="none" stroke="#DDAE48" strokeWidth="2.6" /><path d="M-22 -9 Q-18 -18 -10 -22" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7" /></g>
          </g>
        ); })()}
      </g>
    </g>
  );
};
