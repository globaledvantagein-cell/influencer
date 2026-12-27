import React from "react";
import { BOARD_Y, CELL, COMB, type Cell, DANCE, FLOWERS, FLYERS, NURSERY, PAIR, type P2, type Pose, beesAt, cellNear, clamp01, courtAt, danceAt, flyerAt, followerAt, honeyAt, landingsAt, minJerk, queenAt, ringAt, rnd, startsAt, wrap } from "./beehiveMotion";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { Own, OwnIds } from "./ownIds";

/**
 * An open bee hive on its patch of grass; one comb with 3000 cells hangs above it in its wooden frame, bees fly freely around.
 * A magnifier glides over the comb: the queen and her court; a bee that dances the way to a lime tree (the angle to "straight
 * up" is the angle between sun and tree); nectar that thickens to honey and gets its lid, a young bee that gnaws its way out.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const TAU = Math.PI * 2;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const rad = (deg: number) => (deg * Math.PI) / 180;
const text = { fontFamily: "Barlow Condensed", fontWeight: "700", stroke: "none" };
const mix = (a: string, b: string, p: number) => `#${[1, 3, 5].map((i) => { const [u, v] = [parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16)]; return Math.round(u + (v - u) * clamp01(p)).toString(16).padStart(2, "0"); }).join("")}`;

// ------------------------------------------------------------------ bees, 2 units for a millimetre, head up, the chest is the middle
type Look = { fur: string; band: string; base: string };
const WORKER: Look = { fur: "#B07A33", band: "#E3AE4C", base: "#6E4218" };
const YOUNG: Look = { fur: "#CFC3A6", band: "#EAD7A6", base: "#93734A" };
/** So many pictures of one stride: enough that the legs glide from one to the next. */
const POSES = 30; // so many that the small bees take a new one in every frame at 60 fps
const Legs = ({ k }: { k: number }) => { // three legs are on the comb while the other three go forward
  const swing = 2 * Math.sin((k / POSES) * TAU);
  return <path d={[-1, 1].map((s) => { const w = swing * s; return `M${s * 3} -2.4L${s * 6.4} ${f(-4.6 + w)}L${s * 7.6} ${f(-8.4 + w)}M${s * 3.8} 0.4L${s * 8.2} ${f(0.8 - w)}L${s * 10} ${f(4 - w)}M${s * 3.2} 3L${s * 7.2} ${f(6.6 + w)}L${s * 7.8} ${f(11.6 + w)}`; }).join("")} fill="none" {...line} strokeWidth="1.25" />;
};
const Abdomen = ({ look, long = 0 }: { look: Look; long?: number }) => (
  <g><path d={`M0 3.2C3.4 3.2 4.7 6 4.6 9.4C4.5 ${12.8 + long * 0.7} 2.4 ${16 + long} 0 ${17 + long}C-2.4 ${16 + long} -4.5 ${12.8 + long * 0.7} -4.6 9.4C-4.7 6 -3.4 3.2 0 3.2Z`} fill={look.base} {...line} strokeWidth="1.1" /><path d={range(long ? 5 : 4).map((i) => { const y = 5.8 + i * (2.65 + long * 0.1); const w = [3.7, 4.1, 3.9, 3, 2.6][i]; return `M${-w} ${f(y)}Q0 ${f(y + 1.5)} ${w} ${f(y)}`; }).join("")} fill="none" stroke={look.band} strokeWidth="1.35" /><path d="M-2.4 6.4Q-3 9.6 -1.8 12.6" fill="none" stroke={PAPER} strokeWidth="0.7" strokeLinecap="round" opacity="0.4" /></g>
);
const Chest = ({ look, feel = 0 }: { look: Look; feel?: number }) => (
  <g>
    <path d={[-1, 1].map((s) => `M${s * 1.3} -10L${s * 2.8} ${-12.6 - feel}L${f(s * (4.6 - feel))} ${-14.6 - feel}`).join("")} fill="none" {...line} strokeWidth="0.95" />
    <path d="M0 -11.4C2.4 -11.4 3.7 -9.8 3.3 -7.8C3 -6 1.6 -5 0 -5C-1.6 -5 -3 -6 -3.3 -7.8C-3.7 -9.8 -2.4 -11.4 0 -11.4Z" fill="#4A3017" {...line} strokeWidth="1" /><path d="M-2.9 -9.4Q-3.5 -7.6 -2.2 -6.4M2.9 -9.4Q3.5 -7.6 2.2 -6.4" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" /><path d="M-2.9 -9Q-3 -8.2 -2.7 -7.7" stroke={PAPER} strokeWidth="0.5" strokeLinecap="round" fill="none" />
    <path d={`M${range(18).map((i) => { const a = (i / 18) * TAU; const r = i % 2 ? 4.7 : 4; return `${f(Math.sin(a) * r)} ${f(-0.8 - Math.cos(a) * r)}`; }).join("L")}Z`} fill={look.fur} {...line} strokeWidth="1" /><circle cy="-0.6" r="1.7" fill={look.base} opacity="0.55" /><path d="M-2.4 -2.6Q-1 -4 1 -3.8" fill="none" stroke="#F3D9A0" strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
  </g>
);
const FoldedWings = ({ short = 1, open = 13 }: { short?: number; open?: number }) => <g fill="#F6F2E2" fillOpacity="0.66" stroke={INK} strokeWidth="0.55" strokeLinejoin="round">{[-1, 1].map((s) => <g key={s} transform={`translate(${s * 2.4} -0.4) rotate(${-s * open}) scale(${s} ${short})`}><path d="M0 0C3 3 3.6 9 1.8 14.4C-0.6 14 -1.8 7 0 0Z" /><path d="M0.2 2C1.4 6 1.6 10 1.4 13" fill="none" strokeWidth="0.35" /></g>)}</g>;
/** Wings that beat 230 times a second: only the fan they paint can be seen. */
const BlurredWings = ({ back = 28 }: { back?: number }) => <g>{[-1, 1].map((s) => <g key={s} transform={`translate(${s * 2.2} -1) rotate(${s * back}) scale(${s} 1)`}><path d="M0 0L13.4 -6.4C16.6 -3 16.6 4 13.2 7.4Z" fill="#FBF8EA" fillOpacity="0.5" stroke={INK} strokeWidth="0.45" strokeOpacity="0.55" strokeLinejoin="round" /><path d="M2 -0.4L13.6 -3M2 0.3L13.6 3.4" stroke={PAPER} strokeWidth="0.8" strokeLinecap="round" opacity="0.8" /></g>)}</g>;
const Baskets = ({ fill }: { fill: string }) => <g fill={fill} {...line} strokeWidth="0.8"><ellipse cx="-7.4" cy="8.6" rx="1.7" ry="2.5" /><ellipse cx="7.4" cy="8.6" rx="1.7" ry="2.5" /></g>;
const POLLEN = ["#F2B632", "#E8743B", "#A9B07A"];
const Defs = (
  <>
    {range(POSES).map((k) => <Own.g key={k} id={`beehive-walk${k}`}><Legs k={k} /><Abdomen look={WORKER} /><Chest look={WORKER} feel={0.35 - 0.35 * Math.cos((k / POSES) * TAU)} /><FoldedWings /></Own.g>)}
    <Own.g id="beehive-fan"><Legs k={0} /><Abdomen look={WORKER} /><Chest look={WORKER} /><BlurredWings /></Own.g><Own.g id="beehive-fly"><Abdomen look={WORKER} /><Chest look={WORKER} /><BlurredWings back={6} /></Own.g>
    <Own.g id="beehive-young"><Legs k={POSES / 4} /><Abdomen look={YOUNG} /><Chest look={YOUNG} /><FoldedWings open={9} /></Own.g>
    {range(POSES).map((k) => <Own.g key={k} id={`beehive-queen${k}`}><Legs k={k} /><Abdomen look={{ fur: "#B5651D", band: "#F0A24A", base: "#B4561A" }} long={8} /><Chest look={{ fur: "#8F5A26", band: "", base: "#5A3414" }} /><FoldedWings short={0.8} open={10} /><circle cy="-0.8" r="2" fill={PAPER} stroke={INK} strokeWidth="0.6" /></Own.g>)}
  </>
);
const STRIDE = 10;
const gait = (steps: number) => Math.floor((wrap(steps, STRIDE) / STRIDE) * POSES); // one step of all legs in STRIDE frames
const Bee = ({ p, id, size = 0.2 }: { p: { x: number; y: number; way: number }; id: string; size?: number }) => <Own.use href={`#beehive-${id}`} transform={`translate(${p.x.toFixed(3)} ${p.y.toFixed(3)}) rotate(${p.way.toFixed(3)}) scale(${size})`} />;

// ------------------------------------------------------------------ comb: every kind of cell is one path
const hex = (x: number, y: number, r: number) => { const w = (r * Math.sqrt(3)) / 2; return `M${f(x)} ${f(y - r)}l${f(w)} ${f(r / 2)}v${f(r)}l${f(-w)} ${f(r / 2)}l${f(-w)} ${f(-r / 2)}v${f(-r)}Z`; };
const R = CELL / Math.sqrt(3);
const IN = R - 0.12; // inside of the wax rim
const CombPicture: React.FC<{ cells: Cell[]; seen?: (cell: Cell) => boolean }> = ({ cells, seen = () => true }) => {
  const shown = cells.filter(seen);
  const of = (kind: string, tone?: (v: number) => boolean) => shown.filter((c) => c.kind === kind && (!tone || tone(c.tone)));
  const all = (list: Cell[], r: number, dx = 0, dy = 0) => list.map((c) => hex(c.x + dx, c.y + dy, r)).join("");
  const old = cells.filter((c) => ringAt(c.x, c.y) < 1.13 && ["eggs", "larva", "lid", "pollen", "empty"].includes(c.kind));
  const holes = shown.filter((c) => c.kind !== "lid" && c.kind !== "wax");
  const dots = (list: Cell[], r: number, dx: number, dy: number) => list.map((c) => `M${f(c.x + dx - r)} ${f(c.y + dy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join("");
  return (
    <g>
      <path d={all(cells, R + 0.3)} fill={INK} /><path d={all(cells, R + 0.03)} fill="#EDBE55" /><path d={all(old, R + 0.03)} fill="#B9813F" />
      <path d={all(holes, IN)} fill="#4A2A12" />
      {/* brood under domed brown lids, larvae rolled up, eggs like small sticks */}
      <path d={all(of("lid"), IN)} fill="#8F5F2E" /><path d={all(of("lid"), IN * 0.86, -0.05, -0.07)} fill="#C08A4C" /><path d={all(of("lid", (v) => v > 0.6), IN * 0.86, -0.05, -0.07)} fill="#CC9A5C" /><path d={of("lid").map((c) => `M${f(c.x - 0.6)} ${f(c.y - 0.2)}q0.3 -0.45 0.8 -0.5`).join("")} fill="none" stroke="#E6C08A" strokeWidth="0.13" strokeLinecap="round" />
      <path d={of("larva").map((c) => { const s = 0.38 + 0.24 * c.tone; const a = c.tone * 20; const [x1, y1, x2, y2] = [Math.cos(a) * s, Math.sin(a) * s, Math.cos(a + 4.6) * s, Math.sin(a + 4.6) * s]; return `M${f(c.x + x1)} ${f(c.y + y1)}A${f(s)} ${f(s)} 0 1 1 ${f(c.x + x2)} ${f(c.y + y2)}`; }).join("")} fill="none" stroke="#F7F1DF" strokeWidth="0.42" strokeLinecap="round" />
      <path d={of("eggs").map((c) => `M${f(c.x - 0.1)} ${f(c.y + 0.35)}l${f(0.1 + c.tone * 0.2)} -0.55`).join("")} stroke="#F7F1DF" strokeWidth="0.2" strokeLinecap="round" fill="none" />
      {POLLEN.map((fill, i) => { const list = of("pollen", (v) => Math.floor(v * 3) === i); return <g key={fill}><path d={all(list, IN * 0.94)} fill={fill} /><path d={dots(list, 0.14, -0.3, 0.1) + dots(list, 0.16, 0.25, -0.3) + dots(list, 0.13, 0.2, 0.42)} fill={mix(fill, "#5A3A10", 0.3)} /></g>; })}
      {/* open honey shines, ripe honey has a white lid */}
      <path d={all(of("honey", (v) => v < 0.5), IN * 0.96)} fill="#D98A1B" /><path d={all(of("honey", (v) => v >= 0.5), IN * 0.96)} fill="#E79F2B" /><path d={of("honey").map((c) => `M${f(c.x - 0.5)} ${f(c.y + 0.32)}q0.42 0.4 0.95 0.12`).join("")} fill="none" stroke="#FFDf8E" strokeWidth="0.2" strokeLinecap="round" />
      <path d={all(of("wax"), IN)} fill="#E2C98C" /><path d={all(of("wax"), IN * 0.88, -0.04, -0.05)} fill="#F6EACB" /><path d={all(of("wax", (v) => v > 0.66), IN * 0.88, -0.04, -0.05)} fill="#EFDDB0" /><path d={of("wax").map((c) => `M${f(c.x - 0.45)} ${f(c.y + 0.1 * c.tone)}q0.3 -0.3 0.5 0t0.45 -0.05`).join("")} fill="none" stroke="#D3B873" strokeWidth="0.1" strokeLinecap="round" />
      {/* the upper walls throw their shade into every open cell */}
      <path d={holes.map((c) => { const w = (IN * Math.sqrt(3)) / 2; return `M${f(c.x - w)} ${f(c.y + 0.25)}V${f(c.y - IN / 2)}L${f(c.x)} ${f(c.y - IN)}L${f(c.x + w)} ${f(c.y - IN / 2)}V${f(c.y - 0.1)}Q${f(c.x + 0.5)} ${f(c.y - 0.55)} ${f(c.x)} ${f(c.y - 0.56)}Q${f(c.x - 0.6)} ${f(c.y - 0.5)} ${f(c.x - w)} ${f(c.y + 0.25)}Z`; }).join("")} fill="#2C1608" opacity="0.42" />
    </g>
  );
};
// cells that live: twelve honey cells, one day in 20 frames, and the lid behind which a young bee waits
const BIRTH = (() => { const near = cellNear([NURSERY[0] - 5, NURSERY[1] + 6]); return COMB.filter((c) => c.kind === "lid").reduce((a, c) => (Math.hypot(c.x - near.x, c.y - near.y) < Math.hypot(a.x - near.x, a.y - near.y) ? c : a)); })();
const VATS = (() => { const mid = cellNear([NURSERY[0] + 6, NURSERY[1] - 8]); return COMB.filter((c) => Math.abs(c.row - mid.row) <= 1 && Math.abs(c.x - mid.x) < CELL * 2.05).slice(0, 13).filter((_, i) => i !== 9); })();
const LIVE = new Set<Cell>([BIRTH, ...VATS]);
const LOWER = <CombPicture cells={COMB} seen={(c) => !LIVE.has(c)} />;
const stageOf = (i: number, t: number) => t + 35 * ((i * 5) % 12) + 6;

const Vat: React.FC<{ cell: Cell; stage: number }> = ({ cell: { x, y }, stage }) => {
  const now = honeyAt(stage);
  const w = (IN * Math.sqrt(3)) / 2;
  const top = IN * 1.0 - 2 * IN * 0.97 * now.level;
  const id = `beehive-vat${Math.round(x * 10)}-${Math.round(y * 10)}`;
  const hole = IN * (1 - now.lid);
  return (
    <g>
      <Own.clipPath id={id}><path d={hex(x, y, IN)} /></Own.clipPath><path d={hex(x, y, IN)} fill="#4A2A12" /><path d={hex(x, y, IN * 0.55)} fill="#5E3818" />
      <Own.g clipPath={`url(#${id})`}>{now.level > 0.02 && <g><path d={`M${f(x - w)} ${f(y + top - 0.1)}Q${f(x)} ${f(y + top + 0.14)} ${f(x + w)} ${f(y + top - 0.1)}V${f(y + IN)}H${f(x - w)}Z`} fill={mix("#F8E08E", "#D98A1B", now.dry)} /><path d={`M${f(x - w)} ${f(y + top - 0.1)}Q${f(x)} ${f(y + top + 0.14)} ${f(x + w)} ${f(y + top - 0.1)}`} fill="none" stroke="#FFF3C4" strokeWidth="0.13" /><path d={`M${f(x - 0.5)} ${f(y + 0.45)}q0.42 0.36 0.95 0.1`} fill="none" stroke="#FFF0B8" strokeWidth="0.18" strokeLinecap="round" /></g>}<path d={`M${f(x - w)} ${f(y + 0.1)}V${f(y - IN / 2)}L${f(x)} ${f(y - IN)}L${f(x + w)} ${f(y - IN / 2)}V${f(y - 0.1)}Q${f(x)} ${f(y - 1.0)} ${f(x - w)} ${f(y + 0.1)}Z`} fill="#2C1608" opacity="0.42" /></Own.g>
      {now.lid > 0.01 && <g><path d={hex(x, y, IN) + (hole > 0.05 ? hex(x, y, hole) : "")} fillRule="evenodd" fill="#F6EACB" /><path d={hole > 0.05 ? hex(x, y, hole) : hex(x, y, IN * 0.9)} fill="none" stroke="#D3B873" strokeWidth="0.12" strokeLinejoin="round" />{now.lid > 0.9 && <path d={`M${f(x - 0.45)} ${f(y)}q0.3 -0.3 0.5 0t0.45 -0.05`} fill="none" stroke="#D3B873" strokeWidth="0.1" />}</g>}
    </g>
  );
};

/** The young bee cuts the lid along its edge, feels the way with its feelers and climbs out. */
const BORN = 292;
const AWAY = 14; // half width of the window she climbs into
/** What of her is seen: the way out upwards, and the cell itself. */
const BIRTH_CLIP = (({ x, y }) => `M${f(x - AWAY)} ${f(y - 14)}H${f(x + AWAY)}V${f(y + 0.2)}L${f(x + IN * 0.87)} ${f(y + IN / 2)}L${f(x)} ${f(y + IN)}L${f(x - IN * 0.87)} ${f(y + IN / 2)}V${f(y + 0.2)}H${f(x - AWAY)}Z`)(BIRTH);
const Birth: React.FC<{ t: number }> = ({ t }) => {
  const { x, y } = BIRTH;
  const cut = clamp01((t - BORN) / 26);
  const out = minJerk((t - BORN - 20) / 40);
  const way = -38;
  const closed = t > 398 || t < BORN;
  const far = -1.6 + 5 * out;
  const [bx, by] = [x + Math.sin(rad(way)) * far, y - Math.cos(rad(way)) * far];
  const r = IN * 0.86;
  const corner = (n: number) => { const a = (n / 6) * TAU; return [x + Math.sin(a) * r, y - Math.cos(a) * r]; };
  const edge = (q: number) => { const n = Math.floor(q * 6); const [a, b] = [corner(n), corner(n + 1)]; const p = q * 6 - n; return `${f(a[0] + (b[0] - a[0]) * p)} ${f(a[1] + (b[1] - a[1]) * p)}`; };
  return (
    <g>
      <path d={hex(x, y, IN)} fill={closed ? "#8F5F2E" : "#2E1709"} />
      {!closed && t > BORN + 16 && <g><Own.g clipPath="url(#beehive-birth)"><Bee p={{ x: bx, y: by, way: way + 3 * Math.sin(t / 8) * (1 - out) }} id="young" /></Own.g></g>}
      {(closed || cut < 1) && <g transform={closed ? undefined : `rotate(${f3(cut * -10)} ${f3(x)} ${f3(y)})`}><path d={hex(x - 0.05, y - 0.07, IN * 0.86)} fill="#CC9A5C" />{!closed && <path d={`M${range(24).map((i) => edge((i / 24) * cut)).join("L")}`} fill="none" stroke="#2E1709" strokeWidth={f(0.12 + 0.5 * cut)} strokeLinejoin="round" />}</g>}
      {!closed && t > BORN + 8 && t < BORN + 24 && [-1, 1].map((s) => <path key={s} d={`M${f(x + s * 0.3)} ${f(y - 0.7)}l${f(s * 0.35)} -0.6l${f(s * 0.5)} ${f(-0.3 + 0.3 * Math.sin(t / 7 + s))}`} fill="none" {...line} strokeWidth="0.19" />)}
      {range(7).map((i) => { const q = t - BORN - 3 - i * 3.4; return q > 0 && q < 26 && <path key={i} d="M-0.2 -0.1L0.15 -0.2L0.2 0.12L-0.1 0.2Z" transform={`translate(${f(x + (rnd(i, 61) - 0.5) * 2.4)} ${f(y + 0.4 + 0.017 * q * q)}) rotate(${f3(q * 8)})`} fill="#CC9A5C" stroke={INK} strokeWidth="0.06" />; })}
    </g>
  );
};

// ------------------------------------------------------------------ what stands on the page (page units)
const WOOD = { fill: "#E3AE5C", dark: "#BE8840", light: "#F6CF8C" };
const flower = (x: number, y: number, k: number, fill: string) => <g transform={`translate(${f(x)} ${f(y)}) scale(${k})`}><path d="M0 0Q0.6 5 0 9" stroke="#3E7029" strokeWidth="1.5" fill="none" />{range(5).map((n) => <circle key={n} cx={f(Math.sin((n / 5) * TAU) * 2.3)} cy={f(-Math.cos((n / 5) * TAU) * 2.3)} r="1.8" fill={fill} stroke={INK} strokeWidth="0.7" />)}<circle r="1.5" fill="#E0A211" stroke={INK} strokeWidth="0.4" /></g>;
/** Patch of grass with a drawn edge. */
const Grass = (
  <g>
    <path d="M9 180Q7 175 14 174L17 169L20 173L25 167L28 172Q100 166 172 172L175 167L180 173L183 169L186 174Q193 175 191 180Q195 185 184 187Q168 193 140 190Q112 194 84 191Q50 194 24 189Q5 188 9 180Z" fill="#7DB552" {...line} strokeWidth="3" /><path d="M16 184Q60 190 100 187T184 183" fill="none" stroke="#5B9438" strokeWidth="2.4" strokeLinecap="round" />
    <path d={range(22).map((i) => { const [x, y] = [15 + i * 7.8, 180 + 6 * rnd(i, 71)]; return `M${f(x)} ${f(y)}q-0.6 -3 -2 -5M${f(x)} ${f(y)}q0.6 -3 2 -5`; }).join("")} fill="none" stroke="#4F8534" strokeWidth="1.2" strokeLinecap="round" />
  </g>
);
/** The box, open at the top: the bars of the other combs lie in it. Two iron hooks on its rim carry the comb that was taken out. */
const BoxBack = <g><path d="M20 119H180L188 130H12Z" fill="#3A2313" {...line} strokeWidth="2.6" /><path d="M22 121.4H178M20 124.4H180M18 127.6H182" stroke={INK} strokeWidth="2.6" /><path d="M22 121.4H178M20 124.4H180M18 127.6H182" stroke="#E9BD7C" strokeWidth="1.3" /></g>;
const Hooks = <g>{[-1, 1].map((k) => { const d = `M${100 + k * 80} 138V34Q${100 + k * 80} 28 ${100 + k * 84.4} 28Q${100 + k * 88.4} 28 ${100 + k * 88.4} 24`; return <g key={k} fill="none"><path d={d} {...line} strokeWidth="5" /><path d={d} stroke="#9AA3B2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></g>; })}</g>;
const BoxFront = (
  <g>
    <path d="M12 130H188V174H12Z" fill={WOOD.fill} {...line} strokeWidth="3" /><path d="M178 131.5H186.5V172.5H178Z" fill={WOOD.dark} opacity="0.7" /><path d="M13.5 131.5H186.5V136H13.5Z" fill={WOOD.light} /><path d="M12 130H188" {...line} strokeWidth="3" />
    <path d="M18 141q30 -4 60 0t60 0t36 0M26 149q22 3 44 0M122 150q22 -3 46 0M18 157q14 -2 26 0M150 158q12 2 24 0" fill="none" stroke={WOOD.dark} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M84 140H116Q116 147.6 110 147.6H90Q84 147.6 84 140Z" fill="#8A5A30" {...line} strokeWidth="1.8" /><path d="M84 140H116" {...line} strokeWidth="2.6" />{[[17, 140], [183, 140], [17, 167], [183, 167]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill="#59657A" stroke={INK} strokeWidth="0.7" />)}
    <path d="M46 156.4H156V163.4H46Z" fill="#1D1008" {...line} strokeWidth="2" />
  </g>
);
const Board = <g><path d={`M20 ${BOARD_Y - 2}H128L136 ${BOARD_Y + 10}H12Z`} fill="#D79B5A" {...line} strokeWidth="2.4" /><path d={`M12 ${BOARD_Y + 10}H136V${BOARD_Y + 13.4}H12Z`} fill="#A8703A" {...line} strokeWidth="2" /><path d={`M24 ${BOARD_Y + 2}H124M20 ${BOARD_Y + 6}H128`} stroke="#B87A3C" strokeWidth="1" /></g>;
/** The metal lid leans at the back with its stone in front; on the other side a smoker, which keeps bees calm. */
const Smoker = ({ t }: { t: number }) => (
  <g>
    {[1.1, 0].map((edge) => <path key={edge} d={range(8).map((i) => { const p = wrap(t + i * 17.5, 140) / 140; const r = (1.4 + 4.4 * p) * minJerk(p * 9) * (1 - p ** 5) ** 0.6 + edge; const [x, y] = [9 + 5 * p + 3.4 * Math.sin(p * 7 + i * 0.4), 151 - 46 * p]; return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`; }).join("")} fill={edge ? INK : "#F3F1EC"} />)}
    <path d="M27 186L36 184V164L27 166Z" fill="#8A5A30" {...line} strokeWidth="1.8" /><path d="M29 182V169M32 181.4V167.6" stroke="#5E3818" strokeWidth="1" /><path d="M15 187V167Q15 162 20.6 162Q26 162 26 167V187Z" fill="#C6CBD1" {...line} strokeWidth="2" /><path d="M17.6 184V168" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" /><path d="M15 176H26" stroke="#8E96A3" strokeWidth="1.2" /><path d="M15 167Q15 156 9 153L7.6 156.4Q9.6 161 15 167Q20 165 26 167Q25 159 9 153" fill="#AEB5BE" {...line} strokeWidth="1.8" />
  </g>
);
const Jar = <g transform="translate(180 187)"><path d="M-8 0Q-9.4 0 -9.4 -2V-13Q-9.4 -16 -6.6 -16.6H6.6Q9.4 -16 9.4 -13V-2Q9.4 0 8 0Z" fill="#F0A52E" {...line} strokeWidth="2" /><path d="M-8 -2.4V-10.6Q0 -9.4 8 -10.6V-2.4Q8 -1.2 6.6 -1.2H-6.6Q-8 -1.2 -8 -2.4Z" fill="#D98A1B" /><path d="M-8.6 -21H8.6V-16.6H-8.6Z" fill="#F2C230" {...line} strokeWidth="1.8" /><path d="M-6 -12.6V-5" stroke="#FFE6A6" strokeWidth="1.7" strokeLinecap="round" /><path d={hex(1.4, -6.6, 3.4)} fill="#FFF3C4" stroke={INK} strokeWidth="0.9" /></g>;

/** The dancer. 13 swings a second are too fast to see, so two pale bodies show how far she swings; the head keeps still. */
const Dancer: React.FC<{ t: number }> = ({ t }) => {
  const dance = danceAt(t);
  const swing = 12 * dance.wag;
  return (
    <g transform={`translate(${dance.x.toFixed(3)} ${dance.y.toFixed(3)}) rotate(${f3(dance.way)}) scale(0.2)`}>
      {dance.wag > 0.02 && [0, 1].map((n) => { const q = wrap(t + n * 10, 20) / 20; return <path key={n} d={[-1, 1].map((s) => `M${f(s * (10 + q * 8))} ${f(-2 - q * 4)}Q${f(s * (13 + q * 9))} 5 ${f(s * (10 + q * 8))} ${f(13 + q * 5)}`).join("")} fill="none" stroke="#FFF6D8" strokeWidth="1.1" strokeLinecap="round" opacity={f(0.75 * dance.wag * Math.sin(q * Math.PI))} />; })}
      <Legs k={(wrap(t, STRIDE) / STRIDE) * POSES} />{dance.wag > 0.02 && [-1, 1].map((s) => <g key={s} transform={`rotate(${f3(s * swing)} 0 -8)`} opacity={f(0.5 * dance.wag)}><Abdomen look={WORKER} /><FoldedWings open={18} /></g>)}
      <g opacity={f(1 - 0.35 * dance.wag)}><Abdomen look={WORKER} /></g><Chest look={WORKER} /><g opacity={f(1 - 0.5 * dance.wag)}><FoldedWings open={18} /></g><Baskets fill="#A9B07A" />
    </g>
  );
};

/** The comb in its wooden frame with all bees; `look` names what the magnifier is held over, there it is darker around. */
const CombFrame: React.FC<{ t: number; look?: "court" | "dance" | "honey" }> = ({ t, look }) => {
  const queen = queenAt(t);
  const [bees, court, followers] = [beesAt(t), range(8).map((i) => courtAt(i, t)), range(5).map((i) => followerAt(i, t))];
  const walks = (p: Pose) => `walk${p.steps ? gait(p.steps + p.x) : 0}`;
  const nurse = (n: number): Pose => { const a = rad(n ? 205 : 118); const come = minJerk((t - 318 - n * 8) / 26) * (1 - minJerk((t - 372) / 20)); const r = 8.4 - 3.4 * come; const goal = [BIRTH.x - 2.1 * come, BIRTH.y - 2.6 * come]; const [x, y] = [goal[0] + Math.sin(a) * r, goal[1] - Math.cos(a) * r]; return { x, y, way: (n ? 205 : 118) + 180 + 4 * Math.sin(t / 5 + n), steps: come > 0 && come < 1 ? t : 0 }; };
  return (
    <g>
      {!look && <g><path d="M-9 -7H157V-1.6H-9Z" fill="#E9BD7C" {...line} strokeWidth="2.6" /><path d="M-5 -4H153V93H-5Z" fill="#DDAA66" {...line} strokeWidth="2.6" /><path d="M-9 -7H157V-1.8H-9Z" fill="#E9BD7C" {...line} strokeWidth="1.6" /><path d="M-6 -5.4H154" stroke="#F9DFB0" strokeWidth="1.2" strokeLinecap="round" /><path d="M-3.4 0V89M-3 91H150" stroke="#F3CE92" strokeWidth="1" strokeLinecap="round" /><path d="M-1 -1H149V89H-1Z" fill="#24130A" {...line} strokeWidth="1.4" />{[[-2.6, 2], [150.6, 2], [-2.6, 86], [150.6, 86]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="0.8" fill="#59657A" />)}</g>}
      {look && <rect x="0" y="0" width="148" height="88" fill="#24130A" />}
      {look ? <Own.use href="#beehive-cells" /> : <Own.g id="beehive-cells">{LOWER}</Own.g>}
      {/* ids of their own: the lens shows the comb a second time */}
      <OwnIds>{VATS.map((cell, i) => <Vat key={i} cell={cell} stage={stageOf(i, t)} />)}</OwnIds>
      <Birth t={t} />
      <Own.ellipse cx="74" cy="50" rx="45" ry="30" fill="url(#beehive-warm)" />
      {bees.map((p, i) => <Bee key={i} p={p} id={walks(p)} />)}
      {/* honey bees: one hangs a drop into a cell, one fans the water out of the nectar */}
      <Bee p={{ x: VATS[1].x - 0.8, y: VATS[1].y - 3.1, way: 166 }} id={`walk${gait(t * 0.25)}`} /><Bee p={{ x: VATS[7].x + 6.4, y: VATS[7].y + 3.4, way: -62 }} id="fan" /><Bee p={nurse(0)} id={walks(nurse(0))} /><Bee p={nurse(1)} id={walks(nurse(1))} />
      {(() => { const q = wrap(t, 70) / 70; const [x, y] = [VATS[1].x, VATS[1].y - 0.55]; return <g><path d={`M${f(x)} ${f(y - 0.35)}V${f(y + 0.1)}`} stroke="#8A3E1C" strokeWidth="0.2" strokeLinecap="round" /><circle cx={f(x)} cy={f(y + 0.35)} r={f(0.12 + 0.36 * minJerk(q * 1.3) * (1 - minJerk((q - 0.84) / 0.12)))} fill="#FBE79A" stroke={INK} strokeWidth="0.09" /></g>; })()}
      {/* two bees hand a drop on, tongue to tongue */}
      {(() => { const [x, y] = PAIR; const nod = 0.12 * Math.sin((TAU * t) / 35); return <g><Bee p={{ x: x - 2.75 + nod, y, way: 90 }} id="walk0" /><Bee p={{ x: x + 2.75 + nod, y: y + 0.2, way: -90 }} id={`walk${POSES / 2}`} /><circle cx={f(x + nod)} cy={f(y + 0.1)} r={f(0.3 + 0.2 * Math.sin((TAU * t) / 70))} fill="#FBE79A" stroke={INK} strokeWidth="0.1" /></g>; })()}
      {/* it is dark in the hive: only the dance floor is lit for us */}
      {look === "dance" && <Own.circle cx={DANCE[0]} cy={DANCE[1]} r="60" fill="url(#beehive-floor)" />}
      {followers.map((p, i) => <Bee key={i} p={p} id={walks(p)} />)}
      {look === "dance" && <path d={`M${range(141).map((i) => { const p = danceAt(i); return `${f(p.x)} ${f(p.y)}`; }).join("L")}Z`} fill="none" stroke="#FFF6D8" strokeWidth="0.32" strokeDasharray="1 0.9" opacity={f(0.75 * minJerk((t - 142) / 16))} />}
      <Dancer t={t} />
      {/* the queen, a white dot on her chest as beekeepers mark the year 2026, and her court */}
      {look === "court" && <Own.circle cx={queen.x} cy={queen.y} r="75" fill="url(#beehive-court)" />}
      {court.map((p, i) => <Bee key={i} p={p} id={walks(p)} />)}<Bee p={queen} id={`queen${gait(t * 0.7)}`} />
    </g>
  );
};

/** Landing board with its traffic, fanners, a guard and a wasp that is sent away (units of the comb, 65 lower). */
const Traffic: React.FC<{ t: number }> = ({ t }) => {
  const q = t - 372; // the wasp comes
  const come = minJerk(q / 20) - 1.5 * minJerk((q - 23) / 18);
  const rise = minJerk((q - 6) / 16) * (1 - minJerk((q - 32) / 18));
  const wasp = [158 - 26 * come, 62 + 37 * Math.min(1, come) + 0.8 * Math.sin(t / 3)];
  return (
    <g>
      {Board}
      {/* air: out over the fanners, in on the other side */}
      {range(16).map((i) => { const out = i % 2 === 0; const age = wrap(t + i * 13.1, 42); const p = age / 42; const x = (out ? 36 : 88) + rnd(i, 95) * 34 + (out ? -1 : 1) * 8 * (out ? p : 1 - p) ** 2; const way = 1.5 * age; const y = out ? BOARD_Y + 2 + way * 0.4 : BOARD_Y + 22 - way * 0.4; return <circle key={i} cx={f(x)} cy={f(y)} r="0.7" fill="#FFF6D8" stroke={INK} strokeWidth="0.2" opacity={f(0.85 * Math.sin(p * Math.PI))} />; })}
      {range(6).map((i) => <Bee key={i} p={{ x: 40 + i * 6.2, y: BOARD_Y + 4.6 + (i % 2) * 1.4, way: 2 * Math.sin((TAU * t) / 70 + i) }} id="fan" size={0.27} />)}
      {startsAt(t).map((b) => b.seen > 0 && <g key={`s${b.key}`} opacity={f(b.seen)}>{b.fly < 1 && <Bee p={b} id={`walk${gait(t)}`} size={0.27} />}{b.fly > 0 && <g opacity={f(b.fly)}><Bee p={b} id="fly" size={0.27} /></g>}</g>)}
      {landingsAt(t).map((b) => <g key={`l${b.key}`} opacity={f(b.seen)}><g transform={`translate(${f(b.x)} ${f(b.y)}) rotate(${f3(b.way)}) scale(0.27)`}>{b.fly > 0 && <path opacity={f(b.fly)} d={`M-3 2L-5 ${f(9 - 9 * (1 - b.up))}M3 2L5 ${f(9 - 9 * (1 - b.up))}M-3 -2L-6 ${f(-1 - 7 * (1 - b.up))}M3 -2L6 ${f(-1 - 7 * (1 - b.up))}`} {...line} strokeWidth="1.3" fill="none" />}{b.fly < 1 && <Own.use href={`#beehive-walk${b.walks ? gait(t) : 0}`} />}{b.fly > 0 && <Own.use href="#beehive-fly" opacity={f(b.fly)} />}{b.pollen >= 0 && <Baskets fill={POLLEN[b.pollen]} />}</g></g>)}
      {/* guard with lifted front legs */}
      <g transform={`translate(121 ${f(BOARD_Y + 3)}) rotate(${f3(64 + 6 * rise)}) scale(0.29)`}>{rise > 0.05 && <path opacity={f(Math.min(1, rise * 3))} d={`M-3 -4L-6 ${f(-8 - 4 * rise)}L-4 ${f(-11 - 7 * rise)}M3 -4L6 ${f(-8 - 4 * rise)}L4 ${f(-11 - 7 * rise)}`} fill="none" {...line} strokeWidth="1.6" />}<Own.use href="#beehive-walk0" /></g>
      {q > 0 && q < 46 && <g opacity={f(minJerk(q / 12) * minJerk((46 - q) / 14))} transform={`translate(${f(wasp[0])} ${f(wasp[1])}) rotate(${f3(-118 + 200 * minJerk((q - 16) / 18))}) scale(0.3)`}><BlurredWings back={4} /><path d="M0 4C4.6 5 4.8 10 0 18C-4.8 10 -4.6 5 0 4Z" fill="#F6CF1E" {...line} strokeWidth="1.3" /><path d="M-3.2 7.6Q0 9.4 3.2 7.6M-3 10.8Q0 12.6 3 10.8M-1.8 14Q0 15 1.8 14" fill="none" stroke={INK} strokeWidth="1.6" /><path d="M0 2V5" {...line} strokeWidth="1.8" /><ellipse cy="-1" rx="3.2" ry="4" fill={INK} /><path d="M-1.6 -2.6V0.6M1.6 -2.6V0.6" stroke="#F6CF1E" strokeWidth="0.9" /><circle cy="-7" r="2.8" fill="#F6CF1E" {...line} strokeWidth="1.1" /><path d="M-1 -9.4L-3.6 -13M1 -9.4L3.6 -13" {...line} strokeWidth="0.9" /></g>}
    </g>
  );
};

// ------------------------------------------------------------------ the two pictures of one angle (panel units)
const ray = (deg: number, r: number) => [Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r];
const Wedge: React.FC<{ long: number; up: number; turn: number; children?: React.ReactNode }> = ({ long, up, turn, children }) => {
  const a = FLOWERS * turn;
  const [ex, ey] = ray(a, long);
  const r = long * 0.5;
  const [ax, ay] = ray(a, r);
  return (
    <g>
      {turn > 0.05 && <path d={`M0 0V${f(-r)}A${f(r)} ${f(r)} 0 0 1 ${f(ax)} ${f(ay)}Z`} fill="#FFD84D" fillOpacity="0.88" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />}
      <path d={`M0 0V${f(-long * up)}`} stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d={`M0 0V${f(-long * up)}`} stroke="#FFD84D" strokeWidth="1.9" strokeLinecap="round" />
      {turn > 0.02 && <g><path d={`M0 0L${f(ex)} ${f(ey)}`} stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d={`M0 0L${f(ex)} ${f(ey)}`} stroke={PAPER} strokeWidth="1.9" strokeLinecap="round" /><path d="M-3.4 3.6L0 -3L3.4 3.6Z" transform={`translate(${f(ex)} ${f(ey)}) rotate(${f3(a)})`} fill={PAPER} {...line} strokeWidth="1.3" /></g>}
      {children}
    </g>
  );
};
/** The angle in figures, just outside of its arc. */
const Degrees = ({ at: [x, y], far }: { at: number[]; far: number }) => <text x={f(x + ray(FLOWERS / 2, far)[0])} y={f(y + ray(FLOWERS / 2, far)[1] + 3)} fontSize="10" textAnchor="middle" fill={INK} {...text} stroke={PAPER} strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">{FLOWERS}°</text>;
const SmallSun = ({ r }: { r: number }) => <g>{range(8).map((i) => <path key={i} d={`M0 ${f(-r * 1.35)}V${f(-r * 1.8)}`} transform={`rotate(${i * 45})`} {...line} strokeWidth="1.6" />)}<circle r={r} fill="#FFD84D" {...line} strokeWidth="1.5" /></g>;
/** The same way seen from above, as a round map: hive, sun, lime tree in flower. */
const FieldMap: React.FC<{ t: number; turn: number }> = ({ t, turn }) => {
  const [hx, hy, long] = [-14, 26, 50];
  const [tx, ty] = ray(FLOWERS, long + 7);
  const q = clamp01((t - 220) / 30);
  const [bx, by] = ray(FLOWERS, 9 + (long - 12) * q);
  return (
    <g>
      <rect x="-46" y="-46" width="92" height="92" fill="#A9CF7E" /><path d="M-46 -46H46V-22Q20 -30 0 -24T-46 -26Z" fill="#CDE6F7" stroke={INK} strokeWidth="1.2" /><path d="M-46 2L46 -16V8L-46 26Z" fill="#E9D36B" /><path d="M-46 8L46 -10M-46 14L46 -4M-46 20L46 2" stroke="#CDB244" strokeWidth="1.1" /><path d="M-46 26L46 8V46H-46Z" fill="#7DB552" /><path d="M46 30Q24 22 16 32T-6 46" fill="none" stroke="#8FC3EE" strokeWidth="5" />
      <g transform={`translate(${hx} ${hy})`}>
        <Wedge long={long} up={1} turn={turn}><g transform={`translate(0 ${-long - 5})`}><SmallSun r={5} /></g></Wedge>{turn > 0.95 && <Degrees at={[0, 0]} far={34} />}
        <g transform={`translate(${f(tx)} ${f(ty)}) scale(0.62)`}><path d="M-2.4 17L-1.4 2H1.4L2.4 17Z" fill="#7A4E2B" {...line} strokeWidth="1.6" /><path d="M0 -20C9 -20 13 -12 11.4 -6.6C15 -1 10 6 4 5C0 8 -7 8 -9 4C-15 3 -15 -5 -11 -8C-11 -15 -6 -20 0 -20Z" fill="#5FAE46" {...line} strokeWidth="2.2" />{range(12).map((i) => <circle key={i} cx={f(-9 + rnd(i, 98) * 18)} cy={f(-15 + rnd(i, 99) * 18)} r="1.4" fill="#FFF3B0" stroke={INK} strokeWidth="0.4" />)}</g>
        {q > 0 && q < 1 && <g transform={`translate(${f(bx)} ${f(by)}) rotate(${FLOWERS}) scale(0.32)`}><Own.use href="#beehive-fly" /></g>}
        <path d="M-6 9H6V-1H-6Z" fill={WOOD.fill} {...line} strokeWidth="1.4" /><path d="M-7.4 -3H7.4V-0.4H-7.4Z" fill="#C6CBD1" {...line} strokeWidth="1.2" /><path d="M-3.4 6.6H3.4" {...line} strokeWidth="1.5" />
      </g>
    </g>
  );
};
/** A cut through six cells, back to back: they rise to the opening, so nothing runs out; ripe honey is closed. */
const Cut: React.FC<{ t: number }> = ({ t }) => {
  const [long, half, tilt] = [22, 5.1, 12];
  const [c, s] = [Math.cos(rad(tilt)), Math.sin(rad(tilt))];
  return (
    <g>
      <rect x="-34" y="-34" width="68" height="68" fill="#24130A" />
      {[-1, 1].map((side) => [-2, -1, 0, 1, 2].map((n) => {
        const stage = stageOf([4, 9, 2, 7, 11][n + 2], t) + (side > 0 ? 0 : 70);
        const now = honeyAt(stage);
        const y0 = n * 10.8 + (side > 0 ? 0 : 5.4);
        const at = ([u, v]: P2): P2 => [side * (0.6 + u * c + v * s), y0 - u * s + v * c]; // u along the cell to its opening, v across it
        // the surface is level: the corners below it, found so that the right area is filled
        const box: P2[] = [[0, -half + 0.6], [long, -half + 0.6], [long, half - 0.6], [0, half - 0.6]];
        const below = (top: number) => { const p = box.map(at); return p.flatMap((a, i): P2[] => { const b = p[(i + 1) % 4]; const inA = a[1] >= top; const cross: P2[] = inA === b[1] >= top ? [] : [[a[0] + ((b[0] - a[0]) * (top - a[1])) / (b[1] - a[1]), top]]; return inA ? [a, ...cross] : cross; }); };
        const area = (p: P2[]) => Math.abs(p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
        let [lo, hi] = [y0 - 20, y0 + 20];
        for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (area(below(m)) > now.level * long * (2 * half - 1.2)) lo = m; else hi = m; }
        const pool = below(lo);
        const p = (list: P2[]) => list.map((q) => { const [x, y] = at(q); return `${f(x)} ${f(y)}`; }).join("L");
        const lid = now.lid * half;
        return (
          <g key={`${side}${n}`}>
            <path d={`M${p(box)}Z`} fill="#5E3818" />{now.level > 0.02 && pool.length > 2 && <path d={`M${pool.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`} fill={mix("#F8E08E", "#D98A1B", now.dry)} stroke="#FFF0B8" strokeWidth="0.7" />}
            <path d={`M${p([[0, -half], [long, -half]])}M${p([[0, half], [long, half]])}`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><path d={`M${p([[0, -half], [long, -half]])}M${p([[0, half], [long, half]])}`} stroke="#F0CD7C" strokeWidth="1.3" strokeLinecap="round" />
            {lid > 0.2 && <path d={`M${p([[long, -half], [long + 0.5, -half + lid]])}M${p([[long, half], [long + 0.5, half - lid]])}`} stroke={INK} strokeWidth="3" strokeLinecap="round" />}{lid > 0.2 && <path d={`M${p([[long, -half], [long + 0.5, -half + lid]])}M${p([[long, half], [long + 0.5, half - lid]])}`} stroke="#F6EACB" strokeWidth="1.6" strokeLinecap="round" />}
          </g>
        );
      }))}
      <path d={`M0.6 -34${range(9).map((i) => `L${i % 2 ? 1.4 : -1.4} ${-29.7 + i * 7.4}`).join("")}`} fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" /><path d={`M0.6 -34${range(9).map((i) => `L${i % 2 ? 1.4 : -1.4} ${-29.7 + i * 7.4}`).join("")}`} fill="none" stroke="#F0CD7C" strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  );
};

// ------------------------------------------------------------------ the magnifier: it glides in, stops over a place on the comb and enlarges it
const ORIGIN: P2 = [26, 29]; // the corner of the comb on the page
const RADIUS = 44;
type Stop = { at: P2; look: "court" | "dance" | "honey"; from: number; to: number; power: number; glass?: P2 };
const HONEY: P2 = [NURSERY[0] + 1.6, NURSERY[1] - 1.8];
const STOPS: Stop[] = [
  { at: [0, 0], look: "court", from: 46, to: 124, power: 2.5 },
  { at: DANCE, look: "dance", from: 130, to: 262, power: 3.7 },
  { at: HONEY, look: "honey", from: 270, to: 362, power: 3.3 },
];
/** The place under the glass; over the queen it goes with her. */
const placeOf = (stop: Stop, t: number): P2 => { if (stop.look !== "court") return stop.at; const { x, y } = queenAt(t); return [x, y]; };
/** Middle of the glass on the page. For the comparison it moves aside, so that the map finds room next to it. */
const glassAt = (stop: Stop, t: number): P2 => {
  const place = placeOf(stop, t);
  const [x, y] = [ORIGIN[0] + place[0], ORIGIN[1] + place[1]];
  const aside = stop.look === "dance" ? minJerk((t - 190) / 18) * (1 - minJerk((t - 248) / 12)) : 0;
  const come = 1 - minJerk((t - stop.from) / 14);
  return [x + (54 - x) * aside + 10 * come + (stop.look === "honey" ? -4 : 0), y + (82 - y) * aside + 12 * come];
};
const Rim: React.FC<{ r: number; handle?: number }> = ({ r, handle }) => (
  <g>
    {handle !== undefined && <g transform={`rotate(${f3(handle)})`}><path d={`M0 ${r}V${r + 24}`} {...line} strokeWidth="9.5" /><path d={`M0 ${r + 5}V${r + 24}`} stroke="#8A5A30" strokeWidth="5.2" strokeLinecap="round" /><path d={`M-1.2 ${r + 8}V${r + 22}`} stroke="#C98C4C" strokeWidth="1.3" strokeLinecap="round" /></g>}
    <circle r={r + 1.8} fill={INK} />
  </g>
);
const Glint = ({ r }: { r: number }) => <g fill="none"><circle r={r} stroke="#D6A544" strokeWidth="2.8" /><circle r={r - 1.8} stroke={INK} strokeWidth="1.1" /><path d={`M${f(-r * 0.8)} ${f(-r * 0.36)}A${f(r * 0.88)} ${f(r * 0.88)} 0 0 1 ${f(-r * 0.36)} ${f(-r * 0.8)}`} stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" opacity="0.5" /></g>;
const Tag = ({ x, y, children, w }: { x: number; y: number; w: number; children: React.ReactNode }) => <g transform={`translate(${x} ${y})`}><rect x={-w / 2} y="-8" width={w} height="16" rx="4" fill={PAPER} {...line} strokeWidth="1.8" />{children}</g>;

const Glass: React.FC<{ t: number; stop: Stop }> = ({ t, stop }) => {
  const [x, y] = glassAt(stop, t);
  const open = minJerk((t - stop.from) / 18) * minJerk((stop.to - t) / 16);
  const { power } = stop;
  const place = placeOf(stop, t);
  const now = danceAt(t);
  const dances = stop.look === "dance";
  const shown = dances ? minJerk((t - 170) / 16) * (1 - minJerk((t - 244) / 14)) : 0;
  const turn = minJerk((t - 182) / 14);
  const map = dances ? minJerk((t - 198) / 14) * (1 - minJerk((t - 244) / 12)) : 0;
  const cut = stop.look === "honey" ? minJerk((t - 288) / 12) * minJerk((354 - t) / 10) : 0;
  const a = rad(FLOWERS);
  const start = [-Math.sin(a) * 2.2 * power, Math.cos(a) * 2.2 * power];
  const lens = `scale(${power}) translate(${place.map((v) => (-v).toFixed(3)).join(" ")})`;
  return (
    <g>
      <g transform={`translate(${f(x)} ${f(y)}) scale(${open.toFixed(4)})`}>
        <Rim r={RADIUS} handle={(dances ? 34 - 34 * map : 28) + 10 * (1 - open)} />
        <Own.g clipPath="url(#beehive-lens)"><rect x="-46" y="-46" width="92" height="92" fill="#24130A" /><g transform={lens}><CombFrame t={t} look={stop.look} /></g>
          {shown > 0.01 && <g opacity={f(shown)}><g transform={`translate(${f(start[0])} ${f(start[1])})`}><Wedge long={38} up={minJerk((t - 174) / 10)} turn={turn}><g transform="translate(0 -40)"><SmallSun r={4.4} /></g></Wedge></g><g transform={lens}><Dancer t={t} /></g>{turn > 0.95 && <Degrees at={start} far={27} />}</g>}
        </Own.g><Glint r={RADIUS} />
      </g>
      {map > 0.01 && <g><g transform={`translate(147 82) scale(${map.toFixed(4)})`}><Rim r={RADIUS} /><Own.g clipPath="url(#beehive-lens)"><FieldMap t={t} turn={turn} /></Own.g><Glint r={RADIUS} /></g>
        {/* one second of dancing is about one kilometre of way */}
        <g opacity={f(clamp01(map * 3 - 2))}><Tag x={54} y={134} w={62}><rect x="-27" y="-3.6" width="37" height="7.2" rx="2" fill={PAPER} stroke={INK} strokeWidth="1.1" /><rect x="-27" y="-3.6" width={f(37 * now.run)} height="7.2" rx="2" fill="#F2A71E" stroke={INK} strokeWidth="1.1" /><text x="20.5" y="3.7" fontSize="11" textAnchor="middle" fill={INK} {...text}>1 s</text></Tag><Tag x={147} y={134} w={34}><text y="3.9" fontSize="11" textAnchor="middle" fill={INK} {...text}>1 km</text></Tag></g></g>}
      {cut > 0.01 && <g transform={`translate(52 100) scale(${f4(cut)})`}><Rim r={30} /><Own.g clipPath="url(#beehive-round)"><Cut t={t} /></Own.g><Glint r={30} /></g>}
    </g>
  );
};

/** Slow motion: so many frames of the film for one frame of the picture. */
const FILM = 0.75;
/** The hive is shown from here on: the dance and the map of the way come within a scene of 5 s. */
const BEGIN = 122;

export const BeehiveObject: Draw = ({ t: time }) => {
  const t = wrap(Math.max(0, time) * FILM + BEGIN);
  const flyers = range(FLYERS).map((i) => ({ i, ...flyerAt(i, t) }));
  const Flyer = (b: (typeof flyers)[number]) => <g key={b.i}><g fill={INK}>{b.trail.map(([x, y], k) => <circle key={k} cx={f(x)} cy={f(y)} r="0.75" opacity={f(0.5 - k * 0.075)} />)}</g><Bee p={b} id="fly" size={0.36} /></g>;
  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="beehive-birth"><path d={BIRTH_CLIP} /></Own.clipPath><Own.clipPath id="beehive-lens"><circle r={RADIUS} /></Own.clipPath><Own.clipPath id="beehive-round"><circle r="30" /></Own.clipPath>
        <Own.radialGradient id="beehive-floor"><stop offset="0.13" stopColor="#1A0C04" stopOpacity="0" /><stop offset="0.24" stopColor="#1A0C04" stopOpacity="0.62" /><stop offset="1" stopColor="#1A0C04" stopOpacity="0.72" /></Own.radialGradient><Own.radialGradient id="beehive-court"><stop offset="0.11" stopColor="#1A0C04" stopOpacity="0" /><stop offset="0.17" stopColor="#1A0C04" stopOpacity="0.55" /><stop offset="1" stopColor="#1A0C04" stopOpacity="0.62" /></Own.radialGradient>
        <Own.radialGradient id="beehive-warm"><stop offset="0" stopColor="#FFB04A" stopOpacity="0.2" /><stop offset="1" stopColor="#FFB04A" stopOpacity="0" /></Own.radialGradient>
        {Defs}
      </defs>
      {Grass}{flyers.filter((b) => !b.near).map(Flyer)}{BoxBack}
      <g transform={`translate(${ORIGIN[0]} ${ORIGIN[1]})`}><CombFrame t={t} /></g>{Hooks}{BoxFront}
      <g transform="translate(26 65)"><Traffic t={t} /></g>
      <Smoker t={t} />{Jar}{[[42, 184, 0.9, "#FFFFFF"], [52, 187, 0.8, "#D9668F"], [153, 184.6, 0.9, "#8F7BD6"], [164, 186.6, 0.8, "#FFFFFF"]].map(([x, y, k, fill]) => <React.Fragment key={x}>{flower(x as number, y as number, k as number, fill as string)}</React.Fragment>)}
      {flyers.filter((b) => b.near).map(Flyer)}
      {STOPS.filter((stop) => t > stop.from && t < stop.to).map((stop) => <Glass key={stop.look} t={t} stop={stop} />)}
    </g>
  );
};
