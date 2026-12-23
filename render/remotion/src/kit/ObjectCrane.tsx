import { FREE, LANDED, LOCKED, LOOP, WAY, bayAt, flipAt, heightAt, lockAt, part, sinkAt, swayAt, trolleyAt, truckAt } from "./craneMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * Container harbour: a crane lifts a box off a ship, rides it over the quay and sets it on a truck. Seen in an oblique
 * view, because a container hangs ACROSS the boom: we see its doors and its long side. The load lags and catches up as
 * craneMotion.ts computes it. Cabins are empty, nothing carries a name.
 */
const [L, T, W, H] = [8, 8, 184, 184];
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

export const CraneObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const deck = DECK + BH; // the upper row stands on the lower one
  const from = COLUMNS[PICK];
  const unit = (LANE - from) / WAY; // picture units per metre
  const trolley = from + trolleyAt(s) * unit;
  const sway = swayAt(s) * 1.05;
  const z = heightAt(s, deck, HIGH, BED); // lower edge of the box
  const isLoaded = s >= 56 && s < 350;
  const isHeld = s >= LOCKED && s < FREE;
  const sink = isLoaded || s >= 350 ? sinkAt(s) : 0;
  const top = z + BH - (s >= LANDED && s < 352 ? sink : 0);
  const rope = BOOM - 5 - top - 6;
  const x = trolley + Math.sin(sway) * rope;
  const lift = rope * (1 - Math.cos(sway));
  const truckY = truckAt(s);
  const bay = bayAt(s);
  const locks = lockAt(s);
  const flip = flipAt(s);
  const lamp = isHeld ? "#E5342B" : (s >= 24 && s < LOCKED) || (s >= FREE && s < 350) ? PAPER : "#2BAA6B";
  const wave = (i: number, q: number) => Math.sin((s / LOOP) * Math.PI * 2 * q + i * 1.7);
  const roll = part(s, 56, 84) * 0.5 * (1 - part(s, 120, 200));
  const ship = (j: number) => (j - bay) * 48;
  const Bay = ({ j }: { j: number }) => { const y = ship(j); const isGone = j < 0 || (j === 0 && s >= 56); return <g>{[0, 1].flatMap((row) => COLUMNS.map((cx, i) => (row === 1 && i === PICK && isGone ? null : <Box key={`${row}${i}`} x={cx} y={y} z={DECK + row * BH + roll * (i - 1.5) * 0.12} c={row === 1 && i === PICK ? GOLD : COATS[(i * 2 + row * 3 + j * 6 + 6) % 6]} />)))}</g>; };
  const load = (
    <g>
      {/* eight ropes, spread to the bottom; they hang slack for a moment after the landing */}
      {(() => { const slack = s > LANDED + 2 && s < 350 ? 2.4 : 0; return <g fill="none" stroke={INK} strokeWidth="1">{[8, 30].flatMap((d) => [-3.4, -1.6, 1.6, 3.4].map((q) => { const [a, b] = [at(trolley + BW / 2 + q * 0.7, d + 1, BOOM - 6), at(x + BW / 2 + q * 1.25, d + q * 0.4, top + 6.4 + lift)]; return <path key={`${d}${q}`} d={`M${a[0].toFixed(2)} ${a[1].toFixed(2)} Q${((a[0] + b[0]) / 2 + slack * Math.sign(q)).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`} />; }))}</g>; })()}
      <g transform={`rotate(${((sway * 180) / Math.PI * 0.35).toFixed(2)} ${at(x + BW / 2, 20, top)[0]} ${at(x + BW / 2, 20, top)[1]})`}>
        {isLoaded && s < 350 && <Box x={x} y={0} z={top - BH + lift} c={GOLD} />}
        {/* spreader: telescopic frame, head block, guide plates, lamps */}
        <Slab x={x + 0.6} y={1} z={top + lift + 0.4} w={BW - 1.2} d={BL - 2} h={2.6} c={["#F2A81D", "#C07C10", "#FFD25E"]} sw={1.6} /><Slab x={x + 3.4} y={13} z={top + lift + 3} w={BW - 6.8} d={12} h={3} c={["#5B6472", "#434A56", "#8994A4"]} sw={1.4} />
        {[0, BW].flatMap((u) => [2, BL - 4].map((d) => { const s0 = u ? 1 : -1; const a = at(x + u, d, top + lift + 2.4); const g = (1 - flip) * 2.4; return <path key={`${u}${d}`} d={`M${a[0]} ${a[1]} l${(s0 * (0.8 + g * 0.6)).toFixed(2)} ${(1 - g * 1.9 + flip * 3.2).toFixed(2)}`} {...line} strokeWidth="2.6" />; }))}
        {[2.4, 5, 7.6].map((u, i) => { const [a, b] = at(x + u + 0.8, 1, top + lift + 1.7); return <circle key={u} cx={a} cy={b} r="0.95" fill={i === (lamp === PAPER ? 1 : lamp === "#2BAA6B" ? 0 : 2) ? lamp : "#4A3312"} stroke={INK} strokeWidth="0.5" />; })}
      </g>
    </g>
  );
  const isOverLane = x > 92;
  const near = truckY !== null && truckY < -4;
  const truck = truckY !== null && <g><Truck y={truckY} sink={sink} turn={truckY * 14} />{s >= 350 && <Box x={LANE} y={truckY} z={BED - sink} c={GOLD} />}</g>;
  // a round window shows one corner: the mushroom head goes in and turns
  const zoom = Math.max(back(s, 16, 26) - part(s, 60, 68), back(s, 318, 328) - part(s, 352, 360));
  const gap = s < 200 ? 9 * (1 - part(s, 16, 26)) : s > 344 ? 9 * part(s, 346, 356) : 0;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><linearGradient id="crane-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8CC0F5" /><stop offset="1" stopColor="#F0F6FE" /></linearGradient><clipPath id="crane-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath><clipPath id="crane-lens"><circle r="21" /></clipPath></defs>
      <g clipPath="url(#crane-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#crane-sky)" />
        {[[34, 26, 0.9], [150, 22, 0.8], [92, 36, 0.6]].map(([x0, y, k], i) => <path key={x0} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} transform={`translate(${(x0 + wave(i, 1) * 7).toFixed(2)} ${y}) scale(${k})`} />)}
        {/* far shore with halls, a church and a bridge */}
        <path d="M0 122 V112 H18 V106 H34 V112 H44 L47 92 L50 112 H62 V108 H84 V114 H120 V107 H138 V112 H150 V102 H168 V110 H200 V122 Z" fill="#A9BAD6" /><path d="M0 121 Q50 116 100 119 T200 117 V126 H0 Z" fill="#86B697" />
        {/* water, then the quay with its edge running away from us */}
        <rect x="0" y="121" width="200" height="80" fill="#5C9FD8" />{range(16).map((i) => { const y = 124 + ((i * 17) % 66); const q = ((rnd(i, 1) * 190 + s * 0.16 * (1 + (i % 3))) % 200) - 6; return <path key={i} d={`M${q.toFixed(1)} ${y} q4 -2 8 0 t8 0`} fill="none" stroke="#BFE0FA" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />; })}
        <path d={poly([at(92, 118, 0), at(300, 118, 0), at(300, -120, 0), at(92, -120, 0)])} fill="#C9CED8" {...line} strokeWidth="2.2" /><path d={poly([at(92, 118, 0), at(92, -120, 0), at(92, -120, -16), at(92, 118, -16)])} fill="#8E98A8" {...line} strokeWidth="2.2" />
        <g fill="none">{[97, 105, 148, 156].map((q) => <path key={q} d={poly([at(q, 118, 0.2), at(q, -120, 0.2)], true)} stroke="#7C8695" strokeWidth="1.3" />)}{[LANE - 4, LANE + BW + 4].map((q) => <path key={q} d={poly([at(q, 118, 0.2), at(q, -120, 0.2)], true)} stroke="#FFF3C4" strokeWidth="2" strokeDasharray="9 7" />)}<path d={poly([at(LANE - 3, -17, 0.2), at(LANE + BW + 3, -17, 0.2)], true)} stroke="#E5484D" strokeWidth="2.4" /></g>
        {/* ship: hull along the quay, bays of containers */}
        <path d={poly([at(12, 200, 6), at(86, 200, 6), at(86, -120, 6), at(12, -120, 6)])} fill="#9A5B4A" {...line} strokeWidth="2" /><path d={poly([at(86, 200, 6), at(86, -120, 6), at(83, -120, -17), at(83, 200, -17)])} fill="#33425E" {...line} strokeWidth="2.4" /><path d={poly([at(84.4, 200, -10), at(84.4, -120, -10), at(83, -120, -17), at(83, 200, -17)])} fill="#C4513B" /><path d={poly([at(86, 200, 3), at(86, -120, 3)], true)} stroke={PAPER} strokeWidth="1.2" />
        {[4, 3, 2, 1].map((j) => <Bay key={j} j={j} />)}
        <Frame y={42} isBack />
        <Bay j={0} />
        {!isOverLane && load}
        {!near && truck}
        {isOverLane && !near && load}
        {/* boom: two girders, tie bars, trolley with an empty cabin, machine house */}
        <g fill="none" strokeLinecap="round"><path d={`${poly([at(112, 24, 140), at(16, 30, BOOM + 3)], true)}${poly([at(112, 24, 140), at(58, 30, BOOM + 3)], true)}${poly([at(112, 24, 140), at(172, 30, BOOM + 4)], true)}`} stroke={INK} strokeWidth="2.6" /></g>
        <Slab x={4} y={30} z={BOOM - 1} w={176} d={3} h={4.4} c={["#3A6FBE", "#27549B", "#6A97DB"]} sw={1.8} />
        <Slab x={trolley - 2} y={9} z={BOOM - 6} w={BW + 4} d={20} h={5} c={["#8994A4", "#5B6472", "#B8C1CE"]} sw={1.7} />{(() => { const a = (u: number, v: number) => at(trolley - 13 + u, 6, BOOM - 17 + v); return <g {...line} strokeWidth="1.8"><path d={poly([a(2, 11), a(12, 14), a(7, 11)], true)} fill="none" strokeWidth="2.2" /><path d={poly([a(0, 0), a(9, 0), a(9, 11), a(0, 11)])} fill="#F6F8FB" /><path d={poly([a(1.2, 1), a(7.8, 1), a(7.8, 7), a(1.2, 7)])} fill="#24344F" strokeWidth="1.2" /><path d={poly([a(2.2, 2), a(4, 6)], true)} stroke="#7FA5DA" strokeWidth="1.1" /></g>; })()}
        <Slab x={4} y={2} z={BOOM - 1} w={176} d={3} h={4.4} c={BLUE} sw={2.1} /><path d={poly([at(4, 2, BOOM - 1), at(16, 2, BOOM - 1), at(16, 2, BOOM + 3.4), at(4, 2, BOOM + 3.4)])} fill={PAPER} {...line} strokeWidth="1.9" />
        <path d={range(9).map((i) => { const a = trolley + 14 + ((176 - trolley - 12) * i) / 9; const b = trolley + 14 + ((176 - trolley - 12) * (i + 1)) / 9; const [p, q] = [at(a, 6, BOOM - 1), at(b, 6, BOOM - 1)]; return `M${p[0].toFixed(1)} ${p[1].toFixed(1)} Q${((p[0] + q[0]) / 2).toFixed(1)} ${(p[1] + 3 + 46 / (4 + (b - a))).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join("")} fill="none" stroke={INK} strokeWidth="1.3" />
        <Slab x={156} y={8} z={BOOM + 3} w={24} d={20} h={13} c={[PAPER, "#C5CEDF", "#E9EEF6"]} sw={2} /><path d={`${poly([at(160, 8, BOOM + 7), at(166, 8, BOOM + 7), at(166, 8, BOOM + 12), at(160, 8, BOOM + 12)])}${poly([at(170, 8, BOOM + 7), at(176, 8, BOOM + 7), at(176, 8, BOOM + 12), at(170, 8, BOOM + 12)])}`} fill="#9DC3F2" {...line} strokeWidth="1.2" />
        <Frame y={0} isBack={false} />
        {/* the lamp on the mast swells slowly */}
        {(() => { const [a, b] = at(112, 14, 143); return <g><circle cx={a} cy={b} r="4.4" fill="#E5342B" opacity={0.16 + 0.16 * Math.sin((s / 70) * Math.PI * 2)} /><circle cx={a} cy={b} r="1.8" fill="#E5342B" stroke={INK} strokeWidth="1.1" /></g>; })()}
        {near && truck}
        <Bay j={-1} />
        {/* water drips from the box that stood on deck */}
        {s > 66 && s < 130 && range(4).map((i) => { const k = ((s + i * 7) % 26) / 26; const [a, b] = at(x + 2 + i * 3, 0, top - BH); return <path key={i} d={`M${a.toFixed(1)} ${(b + k * k * 40).toFixed(1)} v2.4`} stroke="#5FA8EE" strokeWidth="1.5" strokeLinecap="round" opacity={(1 - k) * part(s, 66, 74) * (1 - part(s, 118, 130))} />; })}
        {/* gulls */}
        {[0, 1, 2].map((i) => { const k = (s / LOOP + i * 0.31) % 1; const a = Math.sin(s * 0.42 + i * 2) * 2.6; return <path key={i} d={`M-5 ${a} Q-2.4 -2.4 0 0 Q2.4 -2.4 5 ${a}`} fill="none" {...line} strokeWidth="1.7" transform={`translate(${(-14 + k * 230).toFixed(1)} ${(58 + 14 * Math.sin(k * 9 + i * 2)).toFixed(1)}) scale(${0.9 - i * 0.14})`} />; })}
        {s > LANDED && s < LANDED + 10 && (() => { const k = (s - LANDED) / 10; const [a, b] = at(LANE + BW, 0, BED); return <path d={`M${a + 3 + k * 4} ${b - 2} l5 -2 M${a + 3 + k * 4} ${b + 3} h5 M${a - BW - 3 - k * 4} ${b} l-5 -1`} {...line} strokeWidth="1.8" opacity={1 - k} />; })()}
      </g>
      {/* lens: twistlock in its corner block */}
      {zoom > 0.02 && (
        <g transform={`translate(163 163) scale(${zoom.toFixed(3)})`}><circle r="23.4" fill={INK} /><circle r="21" fill="#EAF2FC" /><g clipPath="url(#crane-lens)" {...line}>
          <path d="M-30 2 H30 V30 H-30 Z" fill={GOLD[0]} strokeWidth="2.4" /><path d="M-14 2 H14 V22 H-14 Z" fill={GOLD[1]} strokeWidth="2.4" /><path d="M-8 2 H8 V7 H-8 Z M-11 7 H11 V17 H-11 Z" fill="#3A2A10" strokeWidth="1.8" />
          <g transform={`translate(0 ${-gap.toFixed(2)})`}><path d="M-30 -18 H30 V1 H-30 Z" fill="#F2A81D" strokeWidth="2.4" /><path d="M0 0 V9" strokeWidth="7" /><path d="M0 0 V9" stroke="#C6CFDC" strokeWidth="4" /><path d={`M${(-2.6 - 6.6 * locks).toFixed(2)} 13.4 L${(-1.6 - 4 * locks).toFixed(2)} 8 H${(1.6 + 4 * locks).toFixed(2)} L${(2.6 + 6.6 * locks).toFixed(2)} 13.4 Z`} fill="#F08A3C" strokeWidth="2.2" /><circle cx="0" cy="-9" r="4.4" fill={lamp} strokeWidth="2" /></g>
        </g></g>
      )}
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
