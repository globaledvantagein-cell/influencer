import { BEGIN, FREE, LANDED, LOCKED, ROUND, WAY, flipAt, heightAt, lockAt, part, phaseAt, sunkAt, swayAt, trolleyAt, trucksAt } from "./craneMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { during, soften, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Container harbour: a crane lifts a box off a ship, rides it over the quay and sets it on a truck; then a second truck
 * brings a box and the crane loads it into the gap. Seen in an oblique view, because a container hangs ACROSS the boom: we
 * see its doors and its long side. The load lags and catches up as craneMotion.ts computes it. A whole small ship lies in
 * its own piece of water at its own piece of quay, free on the page. Cabins are empty, nothing carries a name.
 */
type P2 = [number, number];
const BASE = 158;
const at = (x: number, y: number, z: number): P2 => [x + y * 0.5, BASE - z - y * 0.32];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const BLUE = ["#4F8DF0", "#2C64C6", "#8AB4F8"];
const COATS = [["#E5484D", "#B52B33", "#F08085"], ["#2F7FD0", "#1F5C9E", "#6FA9E4"], ["#3DA56F", "#287A50", "#79C99D"], ["#F08A3C", "#C26620", "#F7B27C"], ["#DDE3EC", "#AEB8C8", "#F6F8FB"], ["#7D6BC9", "#5A4B9C", "#A99CE0"]];
const GOLD = ["#FFC53D", "#D8951A", "#FFE08A"];
const [BW, BH, BL] = [13, 13, 38]; // a container: wide, high, long
const DECK = 7;
const COLUMNS = [20, 34, 48, 62];
const PICK = 2; // column of the box that is taken, upper row
const LANE = 128;
const BOOM = 108;
const HIGH = 66;
const BED = 9;
const CLOUD = "M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z";
const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
/** Soft line through points (Catmull-Rom); closed unless `isOpen`. */
const softLine = (p: P2[], isOpen = false): P2[] => { const n = p.length; const g = (i: number) => (isOpen ? p[Math.min(n - 1, Math.max(0, i))] : p[((i % n) + n) % n]); return range(isOpen ? n - 1 : n).flatMap((i) => range(8).map((k): P2 => { const u = k / 8; const f = (a: 0 | 1) => { const [w, x, y, z] = [g(i - 1)[a], g(i)[a], g(i + 1)[a], g(i + 2)[a]]; return 0.5 * (2 * x + (y - w) * u + (2 * w - 5 * x + 4 * y - z) * u * u + (3 * x - w - 3 * y + z) * u ** 3); }; return [f(0), f(1)]; })).concat(isOpen ? [p[n - 1]] : []); };
/** Outline round a flat shape and its copy `dy` lower: a slab with that thickness. */
const slabOf = (top: P2[], dy: number) => { const q = top.flatMap(([x, y]): P2[] => [[x, y], [x, y + dy]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (list: P2[]) => { const h: P2[] = []; for (const c of list) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 1][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 1][0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; };
const WATER = softLine(([[1, -12], [9, -40], [38, -64], [70, -64], [104, -56], [104, 176], [64, 190], [24, 184], [4, 164], [-2, 90]] as P2[]).map(([x, y]) => at(x, y, -17)));
const QUAY = [at(92, -58, 0), at(92, 172, 0), ...softLine(([[92, 172], [106, 171], [126, 140], [147, 104], [165, 66], [177, 28], [178, -12], [167, -45], [140, -61], [112, -63], [92, -58]] as P2[]).map(([x, y]) => at(x, y, 0)), true)];
/** Side of the hull from the bow (k = 0) to where it runs straight, at the height z. */
const bow = (side: number, z: number) => range(13).map((i): P2 => { const k = i / 12; const low = (6 - z) / 23; return at(49 + side * (37 - 3 * low) * (1 - (1 - k) ** 1.9), -52 + 11 * low + (44 - 6 * low) * k, z); });
const hullSide = (z: number) => [...bow(1, z), at(86 - 3 * ((6 - z) / 23), 162, z)];
const DECK_LINE = poly([...bow(1, 6), at(86, 160, 6), at(78, 169, 6), at(20, 169, 6), at(12, 160, 6), ...bow(-1, 6).reverse()]);

/** A box in the oblique view: front, top and right side. */
const Slab = ({ x, y, z, w, d, h, c, sw = 2 }: { x: number; y: number; z: number; w: number; d: number; h: number; c: string[]; sw?: number }) => (
  <g {...line} strokeWidth={sw}><path d={poly([at(x + w, y, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x + w, y, z + h)])} fill={c[1]} /><path d={poly([at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)])} fill={c[2]} /><path d={poly([at(x, y, z), at(x + w, y, z), at(x + w, y, z + h), at(x, y, z + h)])} fill={c[0]} /></g>
);
const Box = ({ x, y, z, c }: { x: number; y: number; z: number; c: string[] }) => {
  const ribs = range(11).map((i) => poly([at(x + BW, y + 3 + i * 3.2, z + 1.4), at(x + BW, y + 3 + i * 3.2, z + BH - 1.4)], true)).join("");
  const f = (u: number, v: number) => at(x + u, y, z + v);
  return (
    <g><Slab x={x} y={y} z={z} w={BW} d={BL} h={BH} c={c} sw={1.9} /><path d={ribs} stroke={c[0]} strokeWidth="0.9" opacity="0.75" />
      <g fill="none" {...line} strokeWidth="0.9"><path d={poly([f(6.5, 1), f(6.5, 12)], true)} />{[2.6, 4.8, 8.2, 10.4].map((u) => <path key={u} d={`${poly([f(u, 1.6), f(u, 11.4)], true)}${poly([f(u - 0.7, 5.4), f(u + 0.7, 5.4)], true)}`} strokeWidth="0.7" />)}</g>
      {[[0.4, 0.4], [BW - 2, 0.4], [0.4, BH - 2], [BW - 2, BH - 2]].map(([u, v]) => <path key={`${u}${v}`} d={poly([f(u, v), f(u + 1.6, v), f(u + 1.6, v + 1.6), f(u, v + 1.6)])} fill={INK} opacity="0.8" />)}
    </g>
  );
};
/** Portal of the crane at the depth y: two legs, cross beam, mast. */
const Frame = ({ y, isBack }: { y: number; isBack: boolean }) => {
  const c = isBack ? ["#3A6FBE", "#27549B"] : [BLUE[0], BLUE[1]];
  const beam = (a: P2, b: P2, w: number) => <g key={`${a}${b}`}><path d={poly([a, b], true)} stroke={INK} strokeWidth={w + 2.8} strokeLinecap="round" /><path d={poly([a, b], true)} stroke={c[0]} strokeWidth={w} strokeLinecap="round" /></g>;
  return <g fill="none">{beam(at(101, y, 1), at(101, y, BOOM), 4.2)}{beam(at(152, y, 1), at(152, y, BOOM), 4.2)}{beam(at(101, y, 88), at(152, y, 88), 2.4)}{beam(at(103, y, 90), at(126, y, BOOM), 1.8)}{beam(at(150, y, 90), at(126, y, BOOM), 1.8)}{beam(at(101, y, BOOM), at(112, y * 0.6 + 8, 140), 2.8)}{beam(at(126, y, BOOM), at(112, y * 0.6 + 8, 140), 2)}
    {[101, 152].map((x) => <g key={x}><path d={poly([at(x - 6, y, 3), at(x + 6, y, 3)], true)} stroke={INK} strokeWidth="6" strokeLinecap="round" /><path d={poly([at(x - 6, y, 3.4), at(x + 6, y, 3.4)], true)} stroke={c[1]} strokeWidth="2.6" strokeLinecap="round" />{[-5, -1.7, 1.7, 5].map((q) => { const [a, b] = at(x + q, y, 0.8); return <circle key={q} cx={a} cy={b} r="1.4" fill="#C6CFDC" stroke={INK} strokeWidth="0.9" />; })}</g>)}</g>;
};
const Truck = ({ y, sink, turn }: { y: number; sink: number; turn: number }) => {
  const x = LANE;
  const wheel = (d: number, r = 3.4) => { const [a, b] = at(x + BW + 0.4, y + d, r); return <g key={d} transform={`translate(${a.toFixed(2)} ${b.toFixed(2)})`}><ellipse rx={r * 0.62} ry={r} fill="#23262D" {...line} strokeWidth="1.5" transform="skewY(-14)" /><ellipse rx={r * 0.26} ry={r * 0.44} fill="#C6CFDC" transform={`skewY(-14) rotate(${turn})`} /></g>; };
  return (
    <g><Slab x={x + 1} y={y + 1} z={4.4 - sink} w={BW - 2} d={BL} h={BED - 4.6} c={["#5B6472", "#434A56", "#7C8695"]} sw={1.7} />{[28, 21, 6].map((d) => wheel(d))}
      <Slab x={x} y={y - 15} z={3.4 - sink * 0.2} w={BW} d={13} h={17} c={GOLD} sw={2.1} />
      {(() => { const f = (u: number, v: number) => at(x + u, y - 15, 3.4 - sink * 0.2 + v); return <g {...line}><path d={poly([f(1.4, 9), f(BW - 1.4, 9), f(BW - 1.9, 15.4), f(1.9, 15.4)])} fill="#24344F" strokeWidth="1.5" /><path d={poly([f(3, 10), f(5.6, 14.6)], true)} stroke="#7FA5DA" strokeWidth="1.2" /><path d={`${poly([f(3, 3), f(10, 3)], true)}${poly([f(3, 5), f(10, 5)], true)}${poly([f(3, 7), f(10, 7)], true)}`} strokeWidth="1" /><path d={poly([f(0.7, 1), f(3, 1), f(3, 3), f(0.7, 3)])} fill={PAPER} strokeWidth="0.9" /><path d={poly([f(10, 1), f(12.3, 1), f(12.3, 3), f(10, 3)])} fill={PAPER} strokeWidth="0.9" /></g>; })()}
      <path d={poly([at(x + BW, y - 13, 12), at(x + BW, y - 6, 12), at(x + BW, y - 6, 18), at(x + BW, y - 13, 18)])} fill="#24344F" {...line} strokeWidth="1.3" />{wheel(-11, 3.6)}
    </g>
  );
};

const NEAR = -17; // from here on a truck has passed the right leg and comes in front of the left one
export const CraneObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const now = Math.max(0, t) % ROUND;
  const s = phaseAt(now); // the crane loads by the same moves the other way round
  const deck = DECK + BH; // the upper row stands on the lower one
  const from = COLUMNS[PICK];
  const unit = (LANE - from) / WAY; // picture units per metre
  const trolley = from + trolleyAt(s) * unit;
  const sway = swayAt(s) * 1.05;
  const z = heightAt(s, deck, HIGH, BED); // lower edge of the box
  const isLoaded = s >= 56 && s < 350;
  const top = z + BH - sunkAt(now);
  const rope = BOOM - 5 - top - 6;
  const x = trolley + Math.sin(sway) * rope;
  const lift = rope * (1 - Math.cos(sway));
  const locks = lockAt(s);
  const flip = flipAt(s);
  // one lamp glides over into the next: green = free, white = all corners in, red = locked
  const [red, white] = [during(s, LOCKED - 4, FREE + 6, 10), Math.min(1, during(s, 18, LOCKED + 6, 10) + during(s, FREE - 4, 358, 10))];
  const lamp = tint(tint("#2BAA6B", PAPER, white), "#E5342B", red);
  const lamps = [["#2BAA6B", 1 - Math.min(1, red + white)], [PAPER, white], ["#E5342B", red]] as const;
  const wave = (i: number, q: number) => Math.sin((now / ROUND) * Math.PI * 2 * q + i * 1.7);
  const roll = part(s, 56, 84) * 0.5 * (1 - part(s, 120, 200));
  const isLow = isLoaded && z < deck + BH; // still between its neighbours: those on the right stand in front of it
  const neighbours = isLow && COLUMNS.map((cx, i) => i > PICK && <Box key={i} x={cx} y={0} z={DECK + BH + roll * (i - 1.5) * 0.12} c={COATS[(i * 2 + 9) % 6]} />);
  const Bay = ({ j }: { j: number }) => { const isGone = j === 0 && now >= 56 && now < ROUND - 56; return <g>{[0, 1].flatMap((row) => COLUMNS.map((cx, i) => (row === 1 && isGone && (i === PICK || (i > PICK && isLow)) && j === 0 ? null : <Box key={`${row}${i}`} x={cx} y={j * 48} z={DECK + row * BH + roll * (i - 1.5) * 0.12} c={row === 1 && i === PICK ? GOLD : COATS[(i * 2 + row * 3 + j * 6 + 6) % 6]} />)))}</g>; };
  const load = (
    <g>
      {/* eight ropes, spread to the bottom; they hang slack for a moment after the landing */}
      {(() => { const slack = 2.4 * during(s, LANDED - 2, 354, 12); return <g fill="none" stroke={INK} strokeWidth="1">{[8, 30].flatMap((d) => [-3.4, -1.6, 1.6, 3.4].map((q) => { const [a, b] = [at(trolley + BW / 2 + q * 0.7, d + 1, BOOM - 6), at(x + BW / 2 + q * 1.25, d + q * 0.4, top + 6.4 + lift)]; return <path key={`${d}${q}`} d={`M${a[0].toFixed(2)} ${a[1].toFixed(2)} Q${((a[0] + b[0]) / 2 + slack * Math.sign(q)).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`} />; }))}</g>; })()}
      <g transform={`rotate(${((sway * 180) / Math.PI * 0.35).toFixed(3)} ${at(x + BW / 2, 20, top)[0]} ${at(x + BW / 2, 20, top)[1]})`}>
        {isLoaded && s < 350 && <Box x={x} y={0} z={top - BH + lift} c={GOLD} />}
        {/* spreader: telescopic frame, head block, guide plates, lamps */}
        <Slab x={x + 0.6} y={1} z={top + lift + 0.4} w={BW - 1.2} d={BL - 2} h={2.6} c={["#F2A81D", "#C07C10", "#FFD25E"]} sw={1.6} /><Slab x={x + 3.4} y={13} z={top + lift + 3} w={BW - 6.8} d={12} h={3} c={["#5B6472", "#434A56", "#8994A4"]} sw={1.4} />
        {[0, BW].flatMap((u) => [2, BL - 4].map((d) => { const s0 = u ? 1 : -1; const a = at(x + u, d, top + lift + 2.4); const g = (1 - flip) * 2.4; return <path key={`${u}${d}`} d={`M${a[0]} ${a[1]} l${(s0 * (0.8 + g * 0.6)).toFixed(2)} ${(1 - g * 1.9 + flip * 3.2).toFixed(2)}`} {...line} strokeWidth="2.6" />; }))}
        {[2.4, 5, 7.6].map((u, i) => { const [a, b] = at(x + u + 0.8, 1, top + lift + 1.7); return <circle key={u} cx={a} cy={b} r="0.95" fill={tint("#4A3312", lamps[i][0], lamps[i][1])} stroke={INK} strokeWidth="0.5" />; })}
      </g>
    </g>
  );
  const isOverLane = x > 92;
  /** The trucks come out of the haze at the far end of the quay and fade away at the near one. */
  const trucks = trucksAt(now).map((q, i) => { const k = smooth((104 - q.y) / 40) * smooth((q.y + 74) / 36); const [a, b] = at(LANE + BW / 2, q.y + 10, 0); return { near: q.y < NEAR, node: k > 0.004 ? <g key={i} opacity={k.toFixed(3)} transform={`translate(${a.toFixed(2)} ${b.toFixed(2)}) scale(${(0.86 + 0.14 * k).toFixed(4)}) translate(${(-a).toFixed(2)} ${(-b).toFixed(2)})`}><Truck y={q.y} sink={q.sink} turn={q.y * 14} />{q.hasBox && <Box x={LANE} y={q.y} z={BED - q.sink} c={GOLD} />}</g> : null }; });
  const truck = (isNear: boolean) => trucks.filter((q) => q.near === isNear).map((q) => q.node);
  // a round window shows one corner: the mushroom head goes in and turns
  const zoom = [[16, 68], [318, 360], [ROUND - 360, ROUND - 318], [ROUND - 68, ROUND - 16]].reduce((m, [a, b]) => Math.max(m, now < b ? back(now, a - 4, a + 14) - part(now, b - 14, b) : 0), 0);
  const gap = s < 200 ? 9 * (1 - part(s, 16, 26)) : s > 344 ? 9 * part(s, 346, 356) : 0;
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.clipPath id="crane-lens"><circle r="21" /></Own.clipPath><Own.clipPath id="crane-quay"><path d={poly(QUAY)} /></Own.clipPath><Own.clipPath id="crane-water"><path d={poly(WATER)} /></Own.clipPath></defs>
      {[[34, 34, 0.86], [70, 19, 0.6], [172, 22, 0.66]].map(([x0, y, k], i) => <path key={x0} d={CLOUD} fill={PAPER} {...line} strokeWidth={2.4 / k} transform={`translate(${(x0 + wave(i, 1) * 5).toFixed(2)} ${y}) scale(${k})`} />)}
      <g transform="translate(17 17.5) scale(0.86)">
        {/* piece of water, then the quay: concrete with rails, lane and mark */}
        <path d={poly(slabOf(WATER, 7))} fill="#2F6CA8" {...line} strokeWidth="4.6" /><path d={poly(WATER)} fill="#5C9FD8" stroke="#BFE0FA" strokeWidth="1.4" />
        <Own.g clipPath="url(#crane-water)">{range(16).map((i) => { const u = rnd(i, 1) * 96 - 2; const v = -58 + rnd(i, 2) * 236; const [a, b] = at(u + 3 * wave(i, 4), v, -17); return <path key={i} d={`M${a.toFixed(2)} ${b.toFixed(2)} q3 -1.8 6 0 t6 0`} fill="none" stroke="#D6ECFD" strokeWidth="1.5" strokeLinecap="round" opacity={0.6 + 0.3 * wave(i, 6)} />; })}<path d={poly([...bow(1, -17), at(84, 170, -17), at(92, 172, -17), at(92, -40, -17)])} fill="#2F6CA8" opacity="0.5" /></Own.g>
        <path d={poly(slabOf(QUAY, 15))} fill="#8E98A8" {...line} strokeWidth="4.6" /><path d={poly(QUAY)} fill="#C9CED8" {...line} strokeWidth="2.4" />
        <Own.g fill="none" clipPath="url(#crane-quay)"><path d={poly([at(94, 190, 0.2), at(94, -80, 0.2)], true)} stroke="#FFC53D" strokeWidth="2.6" strokeDasharray="6 5" />{[97, 105, 148, 156].map((q) => <path key={q} d={poly([at(q, 190, 0.2), at(q, -80, 0.2)], true)} stroke="#7C8695" strokeWidth="1.3" />)}{[LANE - 4, LANE + BW + 4].map((q) => <path key={q} d={poly([at(q, 190, 0.2), at(q, -80, 0.2)], true)} stroke="#FFF3C4" strokeWidth="2" strokeDasharray="9 7" />)}<path d={poly([at(LANE - 3, -17, 0.2), at(LANE + BW + 3, -17, 0.2)], true)} stroke="#E5484D" strokeWidth="2.4" /></Own.g>
        {/* the ship: bow towards us, red bottom, dark side, white line, deck, ropes to the bollards, wheelhouse at the stern */}
        <g {...line}><path d={poly([...bow(-1, 6), ...bow(-1, -17).reverse()])} fill="#4A5B7C" strokeWidth="2.6" /><path d={poly([...bow(-1, -10), ...bow(-1, -17).reverse()])} fill="#C4513B" stroke="none" /><path d={poly([...hullSide(6), ...hullSide(-17).reverse()])} fill="#33425E" strokeWidth="2.6" /><path d={poly([...hullSide(-10), ...hullSide(-17).reverse()])} fill="#A23E2C" stroke="none" /><path d={`${poly(hullSide(2.6), true)}${poly(bow(-1, 2.6), true)}`} fill="none" stroke={PAPER} strokeWidth="1.3" /><path d={`${poly(hullSide(-17), true)}${poly(bow(-1, -17), true)}`} fill="none" stroke="#D6ECFD" strokeWidth="1.8" /><path d={DECK_LINE} fill="#B06A56" strokeWidth="2.6" />
          <path d={poly([at(49, -49, 6), at(49, -49, 20)], true)} strokeWidth="2.2" /><path d={poly([at(42, -33, 6), at(56, -33, 6), at(56, -33, 11), at(42, -33, 11)])} fill="#8994A4" strokeWidth="1.6" /><path d={poly([at(74, -28, 6), at(93, -44, 1)], true)} fill="none" strokeWidth="1.5" />{[-44, 78, 160].map((q) => { const [a, b] = at(94, q, 0); return <path key={q} d={`M${a - 1.6} ${b} v-4 h3.2 v4 Z`} fill="#33425E" strokeWidth="1.3" />; })}
          {(() => { const [a, b] = at(61, -40, -3); return <path d={`M${a} ${b - 3} v5 m-2.6 -1.4 q2.6 3 5.2 0`} fill="none" stroke={PAPER} strokeWidth="1.5" />; })()}</g>
        <Slab x={18} y={146} z={6} w={62} d={12} h={44} c={["#F6F8FB", "#C5CEDF", "#E9EEF6"]} /><Slab x={9} y={144} z={50} w={80} d={12} h={9} c={["#F6F8FB", "#C5CEDF", "#E9EEF6"]} /><path d={range(8).map((i) => poly([at(12.6 + i * 9.4, 144, 53), at(19.6 + i * 9.4, 144, 53), at(19.6 + i * 9.4, 144, 57), at(12.6 + i * 9.4, 144, 57)])).join("")} fill="#24344F" {...line} strokeWidth="1" /><path d={range(6).map((i) => poly([at(24 + i * 9, 146, 42), at(28 + i * 9, 146, 42), at(28 + i * 9, 146, 46), at(24 + i * 9, 146, 46)])).join("")} fill="#9DC3F2" {...line} strokeWidth="0.9" /><Slab x={40} y={150} z={59} w={16} d={8} h={12} c={["#E5484D", "#B52B33", "#F08085"]} />
        {[2, 1].map((j) => <Bay key={j} j={j} />)}
        <Frame y={42} isBack />
        <Bay j={0} />
        {!isOverLane && load}{neighbours}
        {truck(false)}
        {isOverLane && load}
        {/* boom: two girders, tie bars, trolley with an empty cabin, machine house */}
        <g fill="none" strokeLinecap="round"><path d={`${poly([at(112, 24, 140), at(16, 30, BOOM + 3)], true)}${poly([at(112, 24, 140), at(58, 30, BOOM + 3)], true)}${poly([at(112, 24, 140), at(172, 30, BOOM + 4)], true)}`} stroke={INK} strokeWidth="2.6" /></g>
        <Slab x={4} y={30} z={BOOM - 1} w={176} d={3} h={4.4} c={["#3A6FBE", "#27549B", "#6A97DB"]} sw={1.8} />
        <Slab x={trolley - 2} y={9} z={BOOM - 6} w={BW + 4} d={20} h={5} c={["#8994A4", "#5B6472", "#B8C1CE"]} sw={1.7} />{(() => { const a = (u: number, v: number) => at(trolley - 13 + u, 6, BOOM - 17 + v); return <g {...line} strokeWidth="1.8"><path d={poly([a(2, 11), a(12, 14), a(7, 11)], true)} fill="none" strokeWidth="2.2" /><path d={poly([a(0, 0), a(9, 0), a(9, 11), a(0, 11)])} fill="#F6F8FB" /><path d={poly([a(1.2, 1), a(7.8, 1), a(7.8, 7), a(1.2, 7)])} fill="#24344F" strokeWidth="1.2" /><path d={poly([a(2.2, 2), a(4, 6)], true)} stroke="#7FA5DA" strokeWidth="1.1" /></g>; })()}
        <Slab x={4} y={2} z={BOOM - 1} w={176} d={3} h={4.4} c={BLUE} sw={2.1} /><path d={poly([at(4, 2, BOOM - 1), at(16, 2, BOOM - 1), at(16, 2, BOOM + 3.4), at(4, 2, BOOM + 3.4)])} fill={PAPER} {...line} strokeWidth="1.9" />
        <path d={range(9).map((i) => { const a = trolley + 14 + ((176 - trolley - 12) * i) / 9; const b = trolley + 14 + ((176 - trolley - 12) * (i + 1)) / 9; const [p, q] = [at(a, 6, BOOM - 1), at(b, 6, BOOM - 1)]; return `M${p[0].toFixed(2)} ${p[1].toFixed(2)} Q${((p[0] + q[0]) / 2).toFixed(2)} ${(p[1] + 3 + 46 / (4 + (b - a))).toFixed(2)} ${q[0].toFixed(2)} ${q[1].toFixed(2)}`; }).join("")} fill="none" stroke={INK} strokeWidth="1.3" />
        <Slab x={156} y={8} z={BOOM + 3} w={24} d={20} h={13} c={[PAPER, "#C5CEDF", "#E9EEF6"]} sw={2} /><path d={`${poly([at(160, 8, BOOM + 7), at(166, 8, BOOM + 7), at(166, 8, BOOM + 12), at(160, 8, BOOM + 12)])}${poly([at(170, 8, BOOM + 7), at(176, 8, BOOM + 7), at(176, 8, BOOM + 12), at(170, 8, BOOM + 12)])}`} fill="#9DC3F2" {...line} strokeWidth="1.2" />
        <Frame y={0} isBack={false} />
        {/* the lamp on the mast swells slowly */}
        {(() => { const [a, b] = at(112, 14, 143); return <g><circle cx={a} cy={b} r="4.4" fill="#E5342B" opacity={0.16 + 0.16 * Math.sin((now / 70) * Math.PI * 2)} /><circle cx={a} cy={b} r="1.8" fill="#E5342B" stroke={INK} strokeWidth="1.1" /></g>; })()}
        {truck(true)}
        {/* water drips from the box that stood on deck */}
        {now > 66 && now < 130 && range(4).map((i) => { const k = ((now + i * 7) % 26) / 26; const [a, b] = at(x + 2 + i * 3, 0, top - BH); return <path key={i} d={`M${a.toFixed(2)} ${(b + k * k * 40).toFixed(2)} v2.4`} stroke="#5FA8EE" strokeWidth="1.5" strokeLinecap="round" opacity={(1 - k) * soften(k, 0, 0.3) * part(now, 66, 74) * (1 - part(now, 118, 130))} />; })}
        {/* gulls */}
        {[0, 1, 2].map((i) => { const k = ((now / ROUND) * 2 + i * 0.31) % 1; const a = Math.sin((now / ROUND) * Math.PI * 58 + i * 2) * 2.6; return <path key={i} d={`M-5 ${a} Q-2.4 -2.4 0 0 Q2.4 -2.4 5 ${a}`} fill="none" {...line} strokeWidth="1.7" transform={`translate(${(-4 + k * 200).toFixed(2)} ${(30 + 14 * Math.sin(k * 9 + i * 2)).toFixed(2)}) scale(${((1 - i * 0.14) * smooth(k * 9) * smooth((1 - k) * 9)).toFixed(4)})`} />; })}
        {now > LANDED - 4 && now < LANDED + 20 && (() => { const k = (now - LANDED + 4) / 24; const [a, b] = at(LANE + BW, 0, BED); return <path d={`M${a + 3 + k * 4} ${b - 2} l5 -2 M${a + 3 + k * 4} ${b + 3} h5 M${a - BW - 3 - k * 4} ${b} l-5 -1`} {...line} strokeWidth="1.8" opacity={swell(k)} />; })()}
      </g>
      {/* lens: twistlock in its corner block */}
      {zoom > 0.002 && (
        <g transform={`translate(169 167) scale(${(0.6 + 0.4 * zoom).toFixed(4)})`} opacity={Math.min(1, zoom * 1.3).toFixed(3)}><circle r="23.4" fill={INK} /><circle r="21" fill="#EAF2FC" /><Own.g clipPath="url(#crane-lens)" {...line}>
          <path d="M-30 2 H30 V30 H-30 Z" fill={GOLD[0]} strokeWidth="2.4" /><path d="M-14 2 H14 V22 H-14 Z" fill={GOLD[1]} strokeWidth="2.4" /><path d="M-8 2 H8 V7 H-8 Z M-11 7 H11 V17 H-11 Z" fill="#3A2A10" strokeWidth="1.8" />
          <g transform={`translate(0 ${-gap.toFixed(2)})`}><path d="M-30 -18 H30 V1 H-30 Z" fill="#F2A81D" strokeWidth="2.4" /><path d="M0 0 V9" strokeWidth="7" /><path d="M0 0 V9" stroke="#C6CFDC" strokeWidth="4" /><path d={`M${(-2.6 - 6.6 * locks).toFixed(2)} 13.4 L${(-1.6 - 4 * locks).toFixed(2)} 8 H${(1.6 + 4 * locks).toFixed(2)} L${(2.6 + 6.6 * locks).toFixed(2)} 13.4 Z`} fill="#F08A3C" strokeWidth="2.2" /><circle cx="0" cy="-9" r="4.4" fill={lamp} strokeWidth="2" /></g>
        </Own.g></g>
      )}
    </g>
  );
};
