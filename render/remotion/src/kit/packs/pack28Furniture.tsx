import React from "react";
import { INK, mix, pick, range } from "../vfxTools";
import { FONT } from "../theme";
import { CutOut } from "./layerTools";
import { box, fine, oval, poly, type Spot } from "./pack28Tools";
import { blend, settleIn, soft } from "./softMotion";

/**
 * What the flat of `roomUnpacks` is made of, and the order it is built in, the order a removal really has: floor, wallpaper,
 * balcony door and radiator, furniture (sides, boards, back, screws), then books, plants, pictures, at last the lamp. One pixel
 * of the wall is 6.4 mm: a door leaf of 2.1 m is 330 high. All pieces stand with their foot on 0, up is negative.
 */
export const DAY = { floor: 4, paper: 14, door: 30, opens: 6, shelf: 28, sofa: 44, radiator: 48, rug: 74, lamp: 84, books: 84, pictures: 96, plants: 88, folds: 110, dusk: [84, 202], lit: 182 } as const;
export const TONE = { wood: "#E8BD80", woodD: "#CF9A5B", woodL: "#F6D9AC", card: "#D9A566", cardD: "#B9854C", cardL: "#EBC38C" } as const;
type Way = { x: number; y: number; turn: number; seen: number };
/** A part leaves its box, rises in a bow and lies down in its place. */
export const fly = (t: number, at: number, from: Spot, to: Spot, turn = -30, lasts = 32, high = 56): Way => {
  const k = soft(t, at, at + lasts);
  return { x: mix(from[0], to[0], k), y: mix(from[1], to[1], k) - high * Math.sin(Math.PI * k) * (1 - k * 0.4), turn: turn * (1 - k), seen: soft(t, at, at + 12) };
};
export const Part: React.FC<{ way: Way; children: React.ReactNode }> = ({ way, children }) => (way.seen <= 0 ? null : <g transform={`translate(${way.x.toFixed(2)} ${way.y.toFixed(2)}) rotate(${way.turn.toFixed(2)})`} opacity={way.seen < 1 ? way.seen.toFixed(3) : undefined}>{children}</g>);

/** A screw with a hexagon hole and the key that turns it tight, then goes. */
export const HexKey: React.FC<{ t: number; at: number; x: number; y: number; k?: number }> = ({ t, at, x, y, k = 1 }) => {
  const seen = soft(t, at - 8, at + 4) * (1 - soft(t, at + 20, at + 38));
  const turn = soft(t, at, at + 26) * 300;
  const screw = soft(t, at - 6, at + 6);
  return screw <= 0 ? null : (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`}>
      <g opacity={screw.toFixed(3)}><circle r="3.4" fill="#DCE5F2" stroke={INK} strokeWidth="1.4" /><path d="M-1.6 0H1.6M0 -1.6V1.6" stroke={INK} strokeWidth="1" transform={`rotate(${fine(turn)})`} /></g>
      {seen > 0 && <g opacity={seen.toFixed(3)} transform={`rotate(${fine(turn - 60)})`} fill="none"><path d="M0 0V-7H34" stroke={INK} strokeWidth="6.5" /><path d="M0 0V-7H34" stroke="#A9B8D3" strokeWidth="3" /></g>}
    </g>
  );
};

const BOOKS = ["#1F6FEB", "#DD1F26", "#22A05A", "#FFC53D", "#2C3D63", "#6FA3F7", "#E07A3A", "#FFFDF6"];
/** Books come down onto a board one after another; the last one leans. */
export const Books: React.FC<{ t: number; at: number; x: number; y: number; wide: number; high: number; seed: number }> = ({ t, at, x, y, wide, high, seed }) => {
  let u = 0;
  const list: React.ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const w = 8 + pick(i + seed, "bw") * 7;
    const h = high * (0.68 + pick(i + seed, "bh") * 0.3);
    const isLast = u + w + 16 > wide - 8;
    if (u + w + (isLast ? 8 : 0) > wide) break;
    const k = settleIn(t - at - i * 3.4, 24);
    const tone = (i * 3 + seed) % 8;
    if (k > 0.004) list.push(
      <g key={i} transform={`translate(${fine(x + u + (isLast ? 8 : 0))} ${fine(y - 26 * (1 - k))}) rotate(${fine((isLast ? -9 : 0) * k + (1 - k) * 14)})`} opacity={Math.min(1, k * 1.6).toFixed(3)}>
        <path d={box(0, -h, w, h)} fill={BOOKS[tone]} stroke={INK} strokeWidth="2" /><path d={`M1.5 ${fine(-h * 0.8)}h${fine(w - 3)}M1.5 ${fine(-h * 0.72)}h${fine(w - 3)}M${fine(w / 2)} ${fine(-h * 0.5)}v${fine(h * 0.28)}`} stroke={tone === 7 ? INK : "#FFFDF6"} strokeWidth="1.3" opacity="0.8" />
      </g>,
    );
    u += w + 0.6;
    if (isLast) break;
  }
  return <>{list}</>;
};

export const Plant: React.FC<{ t: number; at: number; k?: number; kind: "monstera" | "cactus" | "ivy" }> = ({ t, at, k = 1, kind }) => {
  const g = settleIn(t - at, 50);
  if (g <= 0) return null;
  const sway = Math.sin(t / 34 + at) * 1.6;
  return (
    <g transform={`scale(${(k * Math.min(1, soft(g, 0, 0.6))).toFixed(4)})`} stroke={INK} strokeWidth="2.6">
      {kind === "monstera" && range(7).map((i) => {
        const l = (52 + pick(i, "ml") * 26) * soft(g, i * 0.05, 0.6 + i * 0.05);
        return (
          <g key={i} transform={`translate(0 -26) rotate(${fine((-78 + i * 26) * 0.9 + sway * (0.6 + i * 0.1))})`}>
            <path d={`M0 0Q4 ${fine(-l * 0.5)} 0 ${fine(-l)}`} fill="none" stroke="#17804A" strokeWidth="3" />
            <path d={`M0 ${fine(-l + 14)}Q-19 ${fine(-l + 8)} -14 ${fine(-l - 10)}Q-8 ${fine(-l - 25)} 0 ${fine(-l - 28)}Q8 ${fine(-l - 25)} 14 ${fine(-l - 10)}Q19 ${fine(-l + 8)} 0 ${fine(-l + 14)}Z`} fill={i % 2 ? "#22A05A" : "#3DBB74"} strokeWidth="2.2" />
            <path d={`M0 ${fine(-l + 12)}V${fine(-l - 22)}M0 ${fine(-l)}l-9 -6M0 ${fine(-l)}l9 -6M0 ${fine(-l - 9)}l-7 -6M0 ${fine(-l - 9)}l7 -6`} stroke="#17804A" strokeWidth="1.6" fill="none" />
          </g>
        );
      })}
      {kind === "cactus" && <><path d={`M-9 -24V${fine(-24 - 34 * g)}q9 -12 18 0V-24Z`} fill="#3DBB74" /><path d={`M-4 -28V${fine(-24 - 34 * g)}M4 -28V${fine(-24 - 34 * g)}`} stroke="#17804A" strokeWidth="1.8" fill="none" /><path d={oval(0, -30 - 38 * g, 5 * g)} fill="#F06A9A" /></>}
      <path d="M-13 0L-16 -22H16L13 0Z" fill={kind === "cactus" ? "#1F6FEB" : "#D9772E"} /><path d="M-18 -28H18V-20H-18Z" fill={kind === "cactus" ? "#6FA3F7" : "#F0A15E"} />
      {kind === "ivy" && [-1, 0, 1].map((d) => { const n = 5 + d; return <g key={d}><path d={`M${d * 8} -26Q${d * 22} -30 ${fine(d * 20 + sway)} ${fine(-10 + n * 7 * g)}`} fill="none" stroke="#17804A" strokeWidth="2" /><path d={range(n).map((i) => { const q = (i + 1) / n; const r = soft(g, q * 0.7, q * 0.7 + 0.3); return oval(d * 20 * Math.min(1, q * 1.6) + sway * q + (i % 2 ? 5 : -5), -26 + q * (16 + n * 7) * g, 5.4 * r, 4.2 * r); }).join("")} fill="#3DBB74" strokeWidth="1.8" /></g>; })}
    </g>
  );
};

/** A flat-pack shelf: two sides, five boards between them, the back slides down behind, four screws. Then it is filled. */
export const Shelf: React.FC<{ t: number; from: Spot; high: number; swing?: number }> = ({ t, from, high, swing = 1 }) => {
  const at = DAY.shelf;
  const [w, h, b] = [186, high, 9];
  const boards = 4;
  const gap = (h - 26) / boards;
  const wood = (d: string, f: string = TONE.wood) => <path d={d} fill={f} stroke={INK} strokeWidth="3" />;
  const back = soft(t, at + 44, at + 70);
  return (
    <g>
      <path d={box(-w / 2, -4, w + 26, 8)} fill={INK} fillOpacity={fine(0.14 * soft(t, at + 20, at + 40))} />
      {back > 0 && <path d={box(-w / 2 + 4, -h + 4, w - 8, (h - 14) * back)} fill="#F6E3C2" stroke={INK} strokeWidth="2" />}
      {range(boards + 1).map((i) => <Part key={i} way={fly(t, at + 14 + i * 7, from, [0, -14 - i * gap], (i % 2 ? 26 : -22) * swing)}>{wood(box(-w / 2 + b, -b / 2, w - b * 2, b))}<path d={box(-w / 2 + b + 2, b / 2 - 3, w - b * 2 - 4, 2.4)} fill={TONE.woodD} /></Part>)}
      <Part way={fly(t, at, from, [-w / 2 + b / 2, 0], -70 * swing)}>{wood(box(-b / 2, -h, b, h))}<path d={`M0 ${fine(-h + 24)}V-24`} stroke={TONE.woodL} strokeWidth="2" /></Part>
      <Part way={fly(t, at + 6, from, [w / 2 - b / 2, 0], 64 * swing)}>{wood(box(-b / 2, -h, b, h), TONE.woodD)}</Part>
      {[[-1, 0], [1, 1], [-1, 3], [1, 4]].map(([s, i], n) => <HexKey key={n} t={t} at={at + 46 + n * 7} x={s * (w / 2 - b / 2)} y={-14 - i * gap} />)}
      <Books t={t} at={DAY.books} x={-w / 2 + 14} y={-19} wide={100} high={gap - 16} seed={3} />
      <Books t={t} at={DAY.books + 12} x={-w / 2 + 62} y={-19 - gap} wide={106} high={gap - 16} seed={21} />
      <Books t={t} at={DAY.books + 24} x={-w / 2 + 14} y={-19 - gap * 2} wide={82} high={gap - 16} seed={40} />
      <g transform={`translate(${w / 2 - 36} -19)`}><Plant t={t} at={DAY.plants + 16} k={0.62} kind="cactus" /></g>
      <g transform={`translate(${-w / 2 + 38} ${fine(-19 - gap)})`} opacity={soft(t, DAY.books + 20, DAY.books + 38).toFixed(3)}><path d="M-15 0V-34H15V0Z" fill="#6FA3F7" stroke={INK} strokeWidth="2.6" /><circle cy="-18" r="9" fill="#FFFDF6" stroke={INK} strokeWidth="2.4" /><path d="M0 -18V-24M0 -18L4 -16" stroke={INK} strokeWidth="2" /></g>
      <g transform={`translate(${w / 2 - 44} ${fine(-19 - gap * 2)})`} opacity={soft(t, DAY.books + 34, DAY.books + 52).toFixed(3)}><circle cy="-26" r="19" fill="#6FA3F7" stroke={INK} strokeWidth="2.6" /><path d="M-12 -34q8 -8 14 0t-4 10q-8 -2 -10 -10ZM4 -20q8 -4 10 2t-6 6Z" fill="#3DBB74" stroke={INK} strokeWidth="1.4" /><path d="M-13 -46A24 24 0 0 0 10 -5M-12 0H12M0 -6V0" fill="none" stroke={INK} strokeWidth="3" /></g>
      <g transform={`translate(${-w / 2 + 48} ${fine(-19 - gap * 3)})`}><Plant t={t} at={DAY.plants + 26} k={0.72} kind="ivy" /></g>
      <Books t={t} at={DAY.books + 34} x={-6} y={-19 - gap * 3} wide={74} high={gap - 18} seed={66} />
      <g transform={`translate(${w / 2 - 40} ${fine(-h)})`} opacity={soft(t, DAY.folds, DAY.folds + 20).toFixed(3)}><path d="M-26 0V-22H26V0Z" fill="#E07A3A" stroke={INK} strokeWidth="2.6" /><path d="M-9 -15V-8H9V-15" stroke={INK} strokeWidth="2.2" fill="#FFC53D" /></g>
    </g>
  );
};

export const Sofa: React.FC<{ t: number; from: Spot }> = ({ t, from }) => {
  const at = DAY.sofa;
  const e = { stroke: INK, strokeWidth: 3.2 };
  return (
    <g>
      <path d={box(-140, -3, 300, 7)} fill={INK} fillOpacity={(0.14 * soft(t, at + 20, at + 40)).toFixed(3)} />
      {[-118, 118].map((x, i) => <Part key={x} way={fly(t, at + i * 4, from, [x, 0], 80)}><path d="M-5 -16H5L3 0H-3Z" fill={TONE.woodD} {...e} /></Part>)}
      <Part way={fly(t, at + 10, from, [0, -14], -24)}><path d="M-128 0V-26H128V0Z" fill="#1554C0" {...e} /></Part>
      <Part way={fly(t, at + 18, from, [0, -36], 20)}><path d="M-112 0V-66Q-112 -80 -98 -80H98Q112 -80 112 -66V0Z" fill="#1F6FEB" {...e} /><path d="M0 -76V-2M-98 -72H-10M10 -72H98" stroke="#1554C0" strokeWidth="2.6" fill="none" /></Part>
      {[-1, 1].map((s) => <Part key={s} way={fly(t, at + 28 + s * 2, from, [s * 128, -10], s * 46)}><path d="M-16 0V-56Q-16 -68 0 -68T16 -56V0Z" fill="#1F6FEB" {...e} /><path d="M-9 -52Q-9 -61 0 -61" fill="none" stroke="#6FA3F7" strokeWidth="3" /></Part>)}
      {[-1, 1].map((s) => <Part key={s} way={fly(t, at + 38 + s * 3, from, [s * 55, -38], s * 16)}><path d="M-55 0V-14Q-55 -22 -46 -22H46Q55 -22 55 -14V0Z" fill="#6FA3F7" {...e} /></Part>)}
      <Part way={fly(t, at + 52, from, [-78, -60], -60)}><path d="M-22 18Q-26 -20 -18 -22T20 -18Q26 16 20 20T-22 18Z" fill="#FFC53D" {...e} /><path d="M-8 -10L8 8M8 -10L-8 8" stroke="#E0A211" strokeWidth="2.6" /></Part>
      <Part way={fly(t, at + 60, from, [84, -60], 40)}><path d="M-20 18Q-24 -18 -17 -20T18 -16Q24 14 18 18T-20 18Z" fill="#FFFDF6" {...e} /><path d="M-14 -8H14M-15 0H15M-15 8H15" stroke="#DD1F26" strokeWidth="2.6" /></Part>
    </g>
  );
};

export const FloorLamp: React.FC<{ t: number; id: string; high: number }> = ({ t, id, high }) => {
  const k = settleIn(t - DAY.lamp, 36);
  if (k <= 0) return null;
  const on = soft(t, DAY.lit, DAY.lit + 26);
  const top = -high * k;
  return (
    <g stroke={INK} strokeWidth="3" opacity={soft(k, 0, 0.3).toFixed(3)}>
      {on > 0 && <><circle cy={fine(-high + 30)} r="190" fill={`url(#${id}l)`} fillOpacity={(on * (0.94 + 0.06 * Math.sin(t / 17))).toFixed(3)} stroke="none" /><path d={poly([[-30, -high + 40], [30, -high + 40], [92, 0], [-92, 0]])} fill="#FFE08A" fillOpacity={(on * 0.28).toFixed(3)} stroke="none" /></>}
      <path d="M-24 0Q-24 -8 0 -8T24 0Z" fill="#2C3D63" /><path d={`M0 -7V${fine(Math.min(-8, top + 40))}`} strokeWidth="7" /><path d={`M0 -7V${fine(Math.min(-8, top + 40))}`} stroke="#9AA3B2" strokeWidth="2.6" />
      <g transform={`translate(0 ${fine(Math.min(-54, top))})`}><path d="M-20 0H20L36 46H-36Z" fill={blend("#F7EBD3", "#FFD66B", on)} /><path d="M-31 34H31" stroke="#E0A211" strokeWidth="2.6" /><path d="M14 46v14" strokeWidth="1.8" /><circle cx="14" cy="62" r="3" fill="#FFC53D" strokeWidth="1.8" /></g>
    </g>
  );
};

/** Ribbed radiator with its valve, as under nearly every German window. */
export const Radiator: React.FC<{ t: number; wide: number }> = ({ t, wide }) => {
  const k = settleIn(t - DAY.radiator, 36);
  if (k <= 0) return null;
  const n = Math.floor(wide / 14);
  const a = -wide / 2;
  return (
    <g transform={`translate(0 ${fine((1 - k) * 40)})`} opacity={soft(k, 0, 0.7).toFixed(3)} stroke={INK} strokeWidth="2.6">
      <path d={`M${a - 6} -22H${a - 16}V4M${a - 6} -84H${-a}`} fill="none" strokeWidth="6" /><path d={`M${a - 6} -22H${a - 16}V4`} fill="none" stroke="#DCE5F2" strokeWidth="2.4" />
      <path d={range(n).map((i) => `M${a + i * 14} -20V-88Q${a + i * 14 + 6} -96 ${a + i * 14 + 12} -88V-20Q${a + i * 14 + 6} -12 ${a + i * 14} -20Z`).join("")} fill="#FFFDF6" /><path d={range(n).map((i) => `M${a + i * 14 + 9} -84V-24`).join("")} stroke="#C3CFE3" strokeWidth="2.4" />
      <path d={`M${a - 6} -92v16h-14v-16Z`} fill="#FFFDF6" /><path d={`M${a - 16} -92v16M${a - 11} -92v16`} strokeWidth="1.5" />
    </g>
  );
};

/** The balcony door: behind its glass the day runs by, then the houses across the yard light up. */
export const Balcony: React.FC<{ t: number; id: string; wide: number; high: number }> = ({ t, id, wide, high }) => {
  const k = settleIn(t - DAY.door, 38);
  if (k <= 0) return null;
  const d = soft(t, DAY.dusk[0], DAY.dusk[1]);
  const [w, h] = [wide / 2, high];
  const sun = soft(t, 10, DAY.dusk[1] + 14);
  const up = d < 0.55 ? blend("#9CC7F7", "#F7B267", d / 0.55) : blend("#F7B267", "#3A4C86", (d - 0.55) / 0.45);
  const down = d < 0.55 ? blend("#DDEEFF", "#FFE3B0", d / 0.55) : blend("#FFE3B0", "#F08A5A", (d - 0.55) / 0.45);
  const cloth = soft(t, DAY.lamp + 6, DAY.lamp + 42);
  const blow = Math.sin(t / 30) * 4;
  const leaves = box(-w + 8, -h + 8, w - 8, h - 10) + box(0, -h + 8, w - 8, h - 10);
  return (
    <g transform={`translate(0 ${fine((1 - k) * 26)})`} opacity={soft(k, 0, 0.7).toFixed(3)}>
      <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={up} /><stop offset="1" stopColor={down} /></linearGradient></defs>
      <path d={box(-w - 8, -h - 8, wide + 16, h + 8)} fill="#FFFDF6" stroke={INK} strokeWidth="3.6" />
      <CutOut id={`${id}d`} d={box(-w + 9, -h + 9, wide - 18, h - 12)} box={[-w, -h, wide, h]}>
        <path d={box(-w, -h, wide, h)} fill={`url(#${id}s)`} />
        <path d={range(9).map((i) => oval(-w + 14 + pick(i, "stx") * (wide - 28), -h + 14 + pick(i, "sty") * h * 0.3, 1.8)).join("")} fill="#FFF6D8" fillOpacity={(soft(d, 0.6, 1) * (0.86 + 0.14 * Math.sin(t / 21))).toFixed(3)} />
        <circle cx={fine(mix(-w * 0.2, w * 0.86, sun))} cy={fine(-h * 0.5 - Math.sin(Math.PI * mix(0.32, 1.02, sun)) * h * 0.4)} r="19" fill={blend("#FFF1B8", "#F0703A", d)} stroke={blend("#FFC53D", "#C8492F", d)} strokeWidth="2.6" />
        <path d={`M${fine(-w - 60 + sun * 90)} ${fine(-h * 0.82)}q10 -16 26 -8q14 -14 28 2q18 0 14 14h-72q-8 -4 4 -8Z`} fill={blend("#FFFFFF", "#F7C6B0", d)} fillOpacity="0.9" />
        <path d={poly([[-w, -40], [-w, -h * 0.4], [-w * 0.62, -h * 0.52], [-w * 0.24, -h * 0.4], [-w * 0.24, -h * 0.34], [w * 0.2, -h * 0.34], [w * 0.2, -h * 0.46], [w, -h * 0.46], [w, -40]])} fill={blend("#B9C6E6", "#4B5688", d)} stroke={blend("#8E9BC4", "#2C3D63", d)} strokeWidth="2.4" />
        <path d={[[-0.78, 0.36], [-0.5, 0.36], [-0.78, 0.26], [-0.5, 0.26], [0.32, 0.38], [0.56, 0.38], [0.8, 0.38], [0.32, 0.28], [0.56, 0.28], [0.8, 0.28], [-0.1, 0.27]].map(([x, y]) => box(w * x - 5, -h * y - 6, 10, 13)).join("")} fill={blend("#DDEBFF", "#FFD66B", soft(d, 0.55, 0.9))} />
        <path d={oval(w * 0.02, -h * 0.27, 25) + oval(-w * 0.18, -h * 0.22, 20)} fill={blend("#3DBB74", "#1E5B4A", d)} stroke={blend("#17804A", "#163C3A", d)} strokeWidth="2.6" />
        {/* railing with a flower box */}
        <path d={`M${-w} -62H${w}M${-w} -10H${w}` + range(9).map((i) => `M${fine(-w + 6 + (i * (wide - 12)) / 8)} -62V-6`).join("")} stroke={INK} strokeWidth="3" fill="none" />
        <path d={box(-w * 0.62, -70, w * 1.1, 17)} fill="#8A5A2B" stroke={INK} strokeWidth="2.6" /><path d={range(9).map((i) => oval(-w * 0.56 + i * w * 0.122, -74 - (i % 2) * 5, 6.5)).join("")} fill="#DD1F26" stroke={INK} strokeWidth="1.6" />
      </CutOut>
      <path d={leaves} fill="none" stroke={INK} strokeWidth="11" /><path d={leaves} fill="none" stroke="#FFFDF6" strokeWidth="6" />
      <path d={poly([[-w + 22, -h * 0.62], [-w + 48, -h * 0.88]], true) + poly([[-w + 22, -h * 0.5], [-w + 64, -h * 0.9]], true) + poly([[18, -h * 0.62], [44, -h * 0.88]], true)} stroke="#FFFFFF" strokeWidth="5" opacity="0.5" />
      <path d="M8 -132v-16M8 -140h12" stroke={INK} strokeWidth="5" fill="none" />
      {cloth > 0 && (
        <g stroke={INK} strokeWidth="2.8" opacity={soft(cloth, 0, 0.4).toFixed(3)}>
          <path d={`M${-w - 26} ${-h - 18}H${w + 26}`} strokeWidth="6" /><path d={oval(-w - 28, -h - 18, 5) + oval(w + 28, -h - 18, 5)} fill="#FFC53D" />
          {[-1, 1].map((s) => {
            const x = (u: number) => fine(s * (w + 22 - u));
            const c = 46 * cloth;
            return (
              <g key={s}>
                <path d={`M${x(0)} ${-h - 16}H${x(c)}Q${x(c * 0.7 - blow * 0.4)} ${fine(-h * 0.5)} ${x(c * 1.12 - blow)} -4H${x(-2)}Z`} fill={blend("#FFF1CC", "#F2C58A", d)} />
                <path d={[0.3, 0.62].map((u) => `M${x(c * u)} ${-h - 14}Q${x(c * u * 0.8 - blow * 0.3)} ${fine(-h * 0.5)} ${x(c * u * 1.1 - blow * 0.8)} -6`).join("")} fill="none" stroke="#E0A25E" strokeWidth="2.2" />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

/** A moving box: its four flaps swing open; at last it is folded flat and slides away under the picture. */
export const MovingBox: React.FC<{ t: number; word: string; late: number; k: number; icon: "glass" | "up" }> = ({ t, word, late, k, icon }) => {
  const a = soft(t, DAY.opens + late, DAY.opens + late + 32) * 2.2; // how far the flaps have swung, in radians from closed
  const flat = soft(t, DAY.folds + late * 1.6, DAY.folds + late * 1.6 + 40);
  if (flat >= 1) return null;
  const [w, h, dx, dy] = [70, 84 * (1 - flat * 0.86), 26, 22 * (1 - flat * 0.5)];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  // the flaps in space: up = height over the rim, out = how far away from the middle, in the slanting view of the box
  const front: Spot[] = [[-w, -h], [w, -h], [w + c * 13, -h - s * 40 - c * 11], [-w + c * 13, -h - s * 40 - c * 11]];
  const behind: Spot[] = [[-w + dx, -h - dy], [w + dx, -h - dy], [w + dx - c * 13, -h - dy - s * 40 + c * 11], [-w + dx - c * 13, -h - dy - s * 40 + c * 11]];
  const left: Spot[] = [[-w, -h], [-w + dx, -h - dy], [-w + dx + c * 66, -h - dy - s * 48], [-w + c * 66, -h - s * 48]];
  const right: Spot[] = [[w, -h], [w + dx, -h - dy], [w + dx - c * 66, -h - dy - s * 18], [w - c * 66, -h - s * 18]];
  return (
    <g transform={`translate(0 ${fine(flat * 40)}) scale(${k})`} opacity={(1 - soft(flat, 0.45, 1)).toFixed(3)} stroke={INK} strokeWidth="3.4">
      <path d={poly([[-w, 4], [w + 30, 4], [w + dx + 30, -dy + 4], [w, -dy]])} fill={INK} fillOpacity="0.16" stroke="none" />
      <path d={poly(behind)} fill={TONE.cardD} />
      <path d={poly([[-w, -h], [-w + dx, -h - dy], [w + dx, -h - dy], [w, -h]])} fill="#8A5A2B" />
      <path d={poly([[w, 0], [w + dx, -dy], [w + dx, -h - dy], [w, -h]])} fill={TONE.cardD} />
      <path d={poly([[-w, 0], [w, 0], [w, -h], [-w, -h]])} fill={TONE.card} />
      <path d={poly([[-10, 0], [10, 0], [10, -h], [-10, -h]])} fill={TONE.cardL} stroke="none" fillOpacity="0.9" />
      <g opacity={(1 - soft(flat, 0.05, 0.4)).toFixed(3)}>
        <path d="M-17 -66h34v13h-34Z" fill="#8A5A2B" /><text x="-8" y="-18" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="30" fill={INK} stroke="none">{word}</text>
        <path d={icon === "up" ? "M42 -52V-72M42 -74l-7 9M42 -74l7 9M58 -52V-72M58 -74l-7 9M58 -74l7 9" : "M42 -76H58Q58 -62 50 -61V-51M43 -50H57M42 -76Q42 -62 50 -61"} fill="none" strokeWidth="2.8" />
      </g>
      <path d={poly(left)} fill={TONE.cardL} /><path d={poly(right)} fill={TONE.cardL} /><path d={poly(front)} fill={TONE.cardL} />
    </g>
  );
};

/** A clock whose hands run through the day, two pictures, a string of lights over the sofa. */
export const WallThings: React.FC<{ t: number; high: number }> = ({ t, high }) => {
  const at = DAY.pictures;
  const top = -high + 74;
  const hour = 9 + soft(t, 10, DAY.dusk[1]) * 10.5;
  const lights = soft(t, DAY.lit + 6, DAY.lit + 34);
  const hung = (i: number) => settleIn(t - at - i * 9, 30);
  const sag = range(17).map((i): Spot => [mix(-150, 150, i / 16), top - 34 + Math.sin((i / 16) * Math.PI * 3) ** 2 * 15]);
  const bulbs = sag.filter((_, i) => i % 2 === 1);
  const string = soft(t, at + 20, at + 50);
  const picture = (i: number, x: number, w: number, h: number, art: React.ReactNode) => { const k = hung(i); return k <= 0 ? null : <g transform={`translate(${x} ${fine(top + 42 - (1 - k) * 20)}) rotate(${fine((1 - k) * (x < 0 ? -12 : 12))})`} opacity={soft(k, 0, 0.6).toFixed(3)}><path d={box(-w / 2, -h / 2, w, h)} fill={TONE.woodD} /><path d={box(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12)} fill="#FFFDF6" strokeWidth="2" />{art}</g>; };
  return (
    <g stroke={INK} strokeWidth="3">
      {picture(1, -104, 56, 64, <><path d="M0 20V-4" stroke="#17804A" /><path d={oval(-6, 4, 7, 4) + oval(6, 0, 7, 4) + oval(0, -12, 6, 8)} fill="#3DBB74" strokeWidth="1.8" /></>)}
      {picture(2, 96, 62, 52, <path d="M-22 14L-7 -9L3 3L11 -5L22 14Z" fill="#6FA3F7" strokeWidth="2" />)}
      {hung(0) > 0 && (
        <g transform={`translate(0 ${fine(top + 38 - (1 - hung(0)) * 20)})`} opacity={soft(hung(0), 0, 0.6).toFixed(3)}>
          <circle r="33" fill="#FFFDF6" strokeWidth="5" /><path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M${fine(Math.sin(a) * 26)} ${fine(-Math.cos(a) * 26)}L${fine(Math.sin(a) * 22)} ${fine(-Math.cos(a) * 22)}`; }).join("")} strokeWidth="2.6" />
          <path d="M0 4V-14" strokeWidth="5" transform={`rotate(${fine(hour * 30)})`} /><path d="M0 5V-21" strokeWidth="3" stroke="#DD1F26" transform={`rotate(${fine(hour * 90)})`} /><circle r="3" fill={INK} />
        </g>
      )}
      {string > 0 && <g opacity={string.toFixed(3)}><path d={poly(sag, true)} fill="none" strokeWidth="2.4" />{lights > 0 && <path d={bulbs.map(([x, y]) => oval(x, y + 8, 15)).join("")} fill="#FFD66B" fillOpacity={(0.34 * lights).toFixed(3)} stroke="none" />}<path d={bulbs.map(([x, y]) => oval(x, y + 8, 5, 6.4)).join("")} fill={blend("#F7EBD3", "#FFD66B", lights)} strokeWidth="2" /></g>}
    </g>
  );
};

/** A small round table with a mug that steams. */
export const Table: React.FC<{ t: number; from: Spot }> = ({ t, from }) => {
  const at = DAY.rug + 14;
  const mug = settleIn(t - at - 42, 28);
  return (
    <g stroke={INK} strokeWidth="2.8">
      {[-26, 26, 2].map((x, i) => <Part key={x} way={fly(t, at + i * 3, from, [x, 0], 60)}><path d={`M-3 -42H3L${fine(x / 8 + 2)} 0H${fine(x / 8 - 2)}Z`} fill={TONE.woodD} /></Part>)}
      <Part way={fly(t, at + 14, from, [0, -44], -40)}><path d={oval(0, 3, 50, 13)} fill={TONE.woodD} /><path d={oval(0, 0, 50, 13)} fill={TONE.woodL} /><path d="M-26 -3H6M-8 4H30" stroke={TONE.woodD} strokeWidth="2" /></Part>
      {mug > 0 && (
        <g transform={`translate(-12 ${fine(-46 - (1 - mug) * 18)})`} opacity={soft(mug, 0, 0.6).toFixed(3)}>
          <path d="M9 -16q12 0 10 8t-12 6" fill="none" strokeWidth="3.4" /><path d="M-10 -20H10V-2Q0 3 -10 -2Z" fill="#1F6FEB" /><path d={oval(0, -20, 10, 3)} fill="#7A4A2A" strokeWidth="2" />
          <path d={[-4, 4].map((x, i) => `M${x} -27q${fine(5 * Math.sin(t / 15 + i))} -7 0 -13t0 -11`).join("")} fill="none" stroke="#FFFFFF" strokeWidth="3" strokeOpacity={(0.7 * soft(t, at + 60, at + 84) * (0.8 + 0.2 * Math.sin(t / 19))).toFixed(3)} />
        </g>
      )}
    </g>
  );
};
