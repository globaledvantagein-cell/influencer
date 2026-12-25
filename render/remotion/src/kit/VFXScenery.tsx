import { useKitConfig } from "./clock";
import React, { useId } from "react";
import { AbsoluteFill, interpolateColors, random } from "remotion";
import { EASE } from "./motion";
import { grow, slowly, soft } from "./slowMotion";
import { COLORS } from "./theme";
import { Full, INK, mix, pick, ramp, range, type SceneFx, useFx } from "./vfxTools";

/**
 * Moving scenery for the lower edge of a scene, where Shorts have empty room: `Skyline`, `TrainView`, `Autobahn`,
 * `Harbour`, `Alps`, `ChristmasMarket`, `Forest`. For the top: `Bunting`, `FairyLights`; in the air: `Sky`.
 * Everything is drawn on a strip 300 units high that ends at the lower edge; far layers move slower and are paler, as
 * the air between makes them. It never stops, so a scene can be as long as it likes.
 */
const FAR = "#D5DFF1";
const FAR_D = "#C2CFE8";
const GLASS = "#CFE0FB";
const CREAM = "#FFF4D6";
const WALLS = ["#F6D9A8", "#F2B8A2", "#CFE3D4", "#FFF4D6", "#C9D9F3", "#EBC7CF"];
const ROOFS = ["#B4513B", "#8C4A3A", "#5B6B8C", "#A8443A"];
const ROAD = "#4A556E";
const line = { stroke: INK, strokeWidth: 3.6 } as const;

/** The strip at the lower edge. `children` get its width in units; it comes up softly in the first second and a half. */
const Strip: React.FC<{ fx: ReturnType<typeof useFx>; children: (wide: number) => React.ReactNode }> = ({ fx, children }) => {
  const { width, height } = useKitConfig();
  const isWide = width > height;
  const tall = height * (isWide ? 0.21 : 0.27); // ends below the text on both formats
  const come = grow(fx.t, 0, 46);
  const wide = (width / tall) * 300;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", opacity: fx.seen * soft(fx.t, 0, 20) }}>
      <svg width={width} height={tall} viewBox={`0 0 ${wide} 300`} style={{ position: "absolute", left: 0, bottom: 0, overflow: "visible", translate: `0px ${((1 - come) * tall * 1.1).toFixed(2)}px` }} strokeLinejoin="round" strokeLinecap="round">{children(wide)}</svg>
    </AbsoluteFill>
  );
};
/** Endless row: things `step` apart moving `speed` units per frame to the left. `id` stays with a thing while it moves. */
const Row: React.FC<{ wide: number; step: number; t: number; speed: number; pad?: number; children: (id: number) => React.ReactNode }> = ({ wide, step, t, speed, pad = 1, children }) => {
  const shift = t * speed;
  const first = Math.floor(shift / step) - pad;
  return <>{range(Math.ceil(wide / step) + pad * 2 + 1).map((i) => <g key={first + i} transform={`translate(${((first + i) * step - shift).toFixed(2)} 0)`}>{children(first + i)}</g>)}</>;
};
const of = <T,>(list: readonly T[], id: number, what: string) => list[Math.floor(random(`sc-${what}-${id}`) * list.length)];
const num = (id: number, what: string, from: number, to: number) => mix(from, to, random(`sc-${what}-${id}`));

const Hills: React.FC<{ wide: number; t: number; speed: number; y: number; high: number; fill: string; step?: number; name: string }> = ({ wide, t, speed, y, high, fill, step = 170, name }) => {
  const shift = t * speed;
  const first = Math.floor(shift / step) - 1;
  const at = range(Math.ceil(wide / step) + 4).map((i) => [(first + i) * step - shift, y - num(first + i, name, 0.2, 1) * high] as const);
  return <path d={`M${at[0][0]} 320 L${at[0][0]} ${at[0][1]} ${at.slice(1).map((q, i) => `C${at[i][0] + step / 2} ${at[i][1]} ${q[0] - step / 2} ${q[1]} ${q[0]} ${q[1]}`).join(" ")} V320 Z`} fill={fill} />;
};
const Fir: React.FC<{ h: number; dark?: boolean; hasSnow?: boolean }> = ({ h, dark, hasSnow }) => (
  <g transform={`scale(${h / 100})`}>
    <rect x="-5" y="-14" width="10" height="16" fill="#8A5A33" {...line} />
    {[[0, 34], [-26, 28], [-50, 21]].map(([y, w]) => <path key={y} d={`M0 ${y - 52} L${w} ${y - 12} Q0 ${y - 3} ${-w} ${y - 12} Z`} fill={dark ? "#2F7A52" : "#3F9A68"} {...line} />)}
    {hasSnow && [[0, 34], [-26, 28], [-50, 21]].map(([y, w]) => <path key={y} d={`M0 ${y - 50} L${w * 0.5} ${y - 32} Q${w * 0.2} ${y - 26} 0 ${y - 32} Q${-w * 0.25} ${y - 26} ${-w * 0.5} ${y - 32} Z`} fill="#fff" />)}
  </g>
);
const Tree: React.FC<{ h: number; fill?: string }> = ({ h, fill = "#6DBB7E" }) => (
  <g transform={`scale(${h / 100})`}>
    <path d="M-4 2 V-42 M-4 -26 L-16 -40 M-4 -32 L10 -46" fill="none" stroke={INK} strokeWidth="11" /><path d="M-4 2 V-42 M-4 -26 L-16 -40 M-4 -32 L10 -46" fill="none" stroke="#8A5A33" strokeWidth="5" />
    <path d="M-34 -48 C-46 -66 -28 -84 -18 -80 C-14 -102 18 -102 20 -82 C40 -82 42 -54 26 -48 C14 -38 -18 -38 -34 -48 Z" fill={fill} {...line} />
    <path d="M-20 -62 q6 -9 14 -8 M2 -76 q8 -4 13 3" fill="none" stroke="#fff" strokeWidth="4" opacity="0.6" />
  </g>
);
const House: React.FC<{ id: number; k?: number }> = ({ id, k = 1 }) => {
  const [w, h] = [num(id, "hw", 62, 92), num(id, "hh", 40, 64)];
  const wall = of(WALLS, id, "wall");
  return (
    <g transform={`scale(${k})`}>
      <rect x={-w / 2 + w * 0.2} y={-h - 44} width="12" height="26" fill="#B4513B" {...line} />
      <rect x={-w / 2} y={-h} width={w} height={h + 2} fill={wall} {...line} />
      <path d={`M${-w / 2 - 8} ${-h} L0 ${-h - 40} L${w / 2 + 8} ${-h} Z`} fill={of(ROOFS, id, "roof")} {...line} />
      <circle cy={-h - 14} r="6" fill={GLASS} {...line} strokeWidth={2.6} />
      {[-0.28, 0.28].map((x) => <g key={x}><rect x={w * x - 8} y={-h + 11} width="16" height="16" fill={random(`lit${id}${x}`) > 0.5 ? "#FFE08A" : GLASS} {...line} strokeWidth={2.6} /><path d={`M${w * x} ${-h + 11} v16`} {...line} strokeWidth={2} /></g>)}
      <path d="M-7 1 V-20 Q0 -27 7 -20 V1 Z" fill="#8A5A33" {...line} strokeWidth={2.6} />
    </g>
  );
};
const CloudBit: React.FC<{ k: number }> = ({ k }) => (
  <g transform={`scale(${k})`}>
    <path d="M-52 14 C-70 14 -70 -10 -50 -10 C-50 -32 -18 -38 -10 -22 C2 -40 36 -30 34 -10 C58 -12 60 14 42 14 Z" fill="#fff" stroke="#9FB4DA" strokeWidth="4" />
    <path d="M-38 4 q8 -8 18 -2 M2 -12 q10 -8 18 0" fill="none" stroke="#C9D7EF" strokeWidth="4" />
  </g>
);
const Bird: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  // calm beats, one a second; between them the wings are held out and the bird glides
  const beats = ramp(Math.sin(t / 34), -0.5, 0.3);
  const up = mix(3, Math.sin(t / 5.2) * 13, EASE.camera(beats));
  return <path d={`M${-26} ${-up} Q-12 ${-up * 0.9 - 7} 0 0 Q12 ${-up * 0.9 - 7} 26 ${-up}`} fill="none" stroke={INK} strokeWidth="5" transform={`scale(${k})`} />;
};

/* ------------------------------------------------------------------ Skyline */
/** The order of the houses: one tower and one church in ten, never two alike next to each other. */
const STREET = [4, 3, 0, 5, 1, 4, 3, 2, 5, 3, 0, 4];
const Building: React.FC<{ id: number; t: number }> = ({ id, t }) => {
  const kind = STREET[((id % STREET.length) + STREET.length) % STREET.length];
  const h = num(id, "bh", 92, 176);
  const wall = of(WALLS, id, "bw");
  /** Lights go on one after another; a window that is lit stays lit. */
  const lit = (n: number) => interpolateColors(soft(t, random(`on${id}-${n}`) * 170, 26), [0, 1], [GLASS, "#FFE08A"]);
  const windows = (w: number, y0: number, y1: number, cols: number, dx = 0) => range(Math.floor((y1 - y0) / 25)).flatMap((r) => range(cols).map((c) => <rect key={`${r}-${c}`} x={dx - w / 2 + ((c + 0.5) * w) / cols - 5.5} y={y0 + r * 25} width="11" height="15" fill={lit(r * 7 + c)} {...line} strokeWidth={2.2} />));
  if (kind === 0) return ( // glass tower
    <>
      <path d={`M-30 302 V${300 - h - 34} L30 ${300 - h - 52} V302 Z`} fill="#8FB8F4" {...line} />
      <path d={`M8 302 V${300 - h - 45} L30 ${300 - h - 52} V302 Z`} fill="#5E8FDB" opacity="0.6" />
      {range(Math.floor((h + 24) / 15)).map((r) => <path key={r} d={`M-27 ${294 - r * 15} H27`} stroke={r % 4 === 1 ? interpolateColors(soft(t, r * 9, 26), [0, 1], ["#EAF2FF", "#FFE08A"]) : "#EAF2FF"} strokeWidth="4.4" />)}
      <path d={`M14 ${300 - h - 48} V${300 - h - 82}`} {...line} /><circle cx="14" cy={300 - h - 84} r="3.6" fill={COLORS.flagRed} {...line} strokeWidth={2} />
    </>
  );
  if (kind === 1) return ( // church
    <>
      <path d="M-34 302 V226 H44 V302 Z" fill="#EFE3CC" {...line} /><path d="M-40 228 L4 196 L50 228 Z" fill="#5B6B8C" {...line} />
      <path d={`M-42 302 V${300 - h} H-8 V302 Z`} fill="#F6EBD6" {...line} />
      <path d={`M-46 ${300 - h} L-25 ${300 - h - 66} L-4 ${300 - h} Z`} fill="#4FA88A" {...line} /><path d={`M-25 ${300 - h - 66} v-15 M-30 ${300 - h - 76} h10`} {...line} />
      <circle cx="-25" cy={300 - h + 22} r="11" fill="#fff" {...line} /><path d={`M-25 ${300 - h + 22} v-7 M-25 ${300 - h + 22} l${Math.cos(t / 40) * 6} ${Math.sin(t / 40) * 6}`} {...line} strokeWidth={2.4} />
      {[8, 28].map((x) => <path key={x} d={`M${x - 5} 276 v-18 q5 -9 10 0 v18 Z`} fill={lit(x)} {...line} strokeWidth={2.4} />)}
    </>
  );
  if (kind === 2) return ( // television tower
    <>
      <path d={`M-9 302 L-4 ${200 - h * 0.62} H4 L9 302 Z`} fill="#DCE3F0" {...line} />
      <path d={`M0 ${196 - h * 0.62} V${130 - h * 0.62}`} {...line} strokeWidth={5} /><path d={`M0 ${172 - h * 0.62} V${152 - h * 0.62}`} stroke={COLORS.flagRed} strokeWidth="4" />
      <circle cy={212 - h * 0.62} r="22" fill="#C3CBD8" {...line} /><path d={`M-20 ${216 - h * 0.62} H20`} stroke="#5E8FDB" strokeWidth="6" /><path d={`M-12 ${200 - h * 0.62} q7 -8 14 -6`} fill="none" stroke="#fff" strokeWidth="4" />
      <path d="M-26 302 L-14 286 H14 L26 302 Z" fill="#9AA8C2" {...line} />
    </>
  );
  if (kind === 3) return ( // gabled house of an old town
    <>
      <path d={`M-32 302 V${318 - h} h8 v-13 h8 v-13 h8 v-13 h16 v13 h8 v13 h8 v13 h8 V302 Z`} fill={wall} {...line} />
      {windows(56, 330 - h, 286, 3)}
      <path d="M-8 302 V280 q8 -9 16 0 V302 Z" fill="#8A5A33" {...line} strokeWidth={2.6} />
    </>
  );
  return ( // block of flats with a shop
    <>
      <rect x="-38" y={300 - h} width="76" height={h + 4} fill={wall} {...line} />
      <path d={`M-44 ${300 - h} L-32 ${278 - h} H32 L44 ${300 - h} Z`} fill={of(ROOFS, id, "br")} {...line} />
      {[-15, 15].map((x) => <path key={x} d={`M${x - 8} ${297 - h} v-11 l8 -7 l8 7 v11 Z`} fill={lit(x + 60)} {...line} strokeWidth={2.4} />)}
      {windows(72, 312 - h, 262, 4)}
      <rect x="-32" y="276" width="64" height="26" fill={GLASS} {...line} strokeWidth={2.6} />
      <path d="M-38 266 H38 L43 279 H-43 Z" fill={kind === 4 ? COLORS.flagRed : COLORS.green} {...line} />{[-24, -4, 16].map((x) => <path key={x} d={`M${x} 267 h10 l1.6 11 h-11 Z`} fill="#fff" />)}
    </>
  );
};
/** A German town slides by: towers, church, old gables, flats; the lights go on. City jobs, living, evening. */
export const Skyline: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => (
        <>
          <Row wide={wide} step={58} t={fx.t} speed={0.18}>{(id) => { const h = num(id, "far", 90, 215); return <path d={`M-31 320 V${300 - h} ${id % 3 ? `H31` : `L0 ${274 - h} L31 ${300 - h}`} V320 Z`} fill={id % 2 ? FAR : FAR_D} />; }}</Row>
          {!fx.isLite && <Row wide={wide} step={330} t={fx.t} speed={0.3}>{(id) => <g transform={`translate(${num(id, "cx", -60, 60)} ${num(id, "cy", 26, 74)})`}><CloudBit k={num(id, "ck", 0.6, 0.95)} /></g>}</Row>}
          <Row wide={wide} step={86} t={fx.t} speed={0.5}>{(id) => <Building id={id} t={fx.t} />}</Row>
          <Row wide={wide} step={129} t={fx.t} speed={0.5}>{(id) => <g transform="translate(43 300)"><Tree h={num(id, "tr", 44, 62)} /></g>}</Row>
          <path d={`M-10 297 H${wide + 10}`} {...line} strokeWidth={7} />
        </>
      )}
    </Strip>
  );
};

/* ------------------------------------------------------------------ TrainView */
const Turbine: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <g transform={`scale(${k})`}>
    <path d="M-4 0 L-2 -120 H2 L4 0 Z" fill="#fff" stroke="#8D9DBC" strokeWidth="3" />
    <g transform={`translate(0 -121) rotate(${t * 2.1})`}>{[0, 120, 240].map((a) => <path key={a} d="M-3 0 L0 -62 L5 -8 Z" fill="#fff" stroke="#8D9DBC" strokeWidth="3" transform={`rotate(${a})`} />)}</g>
    <circle cy="-121" r="5.4" fill={COLORS.flagRed} stroke={INK} strokeWidth="2.6" />
  </g>
);
/** Looking out of a train: far hills, wind turbines and villages, poles that pass. Travelling, moving, commuting. */
export const TrainView: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const t = slowly(fx.t, 0.72, 60); // the train leaves softly
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => (
        <>
          <Hills wide={wide} t={t} speed={0.25} y={170} high={74} fill={FAR} name="h1" />
          <Hills wide={wide} t={t} speed={0.7} y={204} high={52} fill="#C5DDCB" name="h2" />
          <Row wide={wide} step={150} t={t} speed={0.9} pad={2}>{(id) => (id % 3 ? <g transform={`translate(${num(id, "tx", -30, 30)} 200)`}><Turbine t={t + id * 20} k={num(id, "tk", 0.6, 0.95)} /></g> : null)}</Row>
          <Hills wide={wide} t={t} speed={1.7} y={238} high={30} fill="#9FCFA8" name="h3" step={210} />
          <Row wide={wide} step={106} t={t} speed={2.3} pad={2}>{(id) => <g transform={`translate(0 ${num(id, "vy", 250, 262)})`}>{id % 4 === 0 ? <Tree h={num(id, "vt", 56, 84)} /> : id % 4 === 2 ? <Fir h={num(id, "vf", 60, 88)} /> : <House id={id} k={num(id, "vk", 0.7, 0.92)} />}</g>}</Row>
          <path d={`M-10 258 H${wide + 10} V320 H-10 Z`} fill="#7FBF8C" /><path d={`M-10 258 H${wide + 10}`} {...line} />
          <Row wide={wide} step={44} t={t} speed={6}>{(id) => <path d={`M0 272 l${-num(id, "gr", 10, 22)} 0`} stroke="#5FA873" strokeWidth="4" />}</Row>
          {/* overhead line: poles pass fast, the wire hangs between them */}
          <Row wide={wide} step={360} t={t} speed={9} pad={2}>{() => (
            <>
              <path d="M0 300 V52 M0 74 H62 M0 104 L62 74" fill="none" stroke={INK} strokeWidth="9" /><path d="M0 300 V52 M0 74 H62 M0 104 L62 74" fill="none" stroke="#8D9DBC" strokeWidth="4" />
              <path d="M62 78 Q242 112 422 78" fill="none" stroke={INK} strokeWidth="3" />
            </>
          )}</Row>
          <path d={`M-10 286 H${wide + 10} V322 H-10 Z`} fill="#A79A8A" {...line} />
          <Row wide={wide} step={36} t={t} speed={14}>{() => <rect x="0" y="290" width="15" height="14" fill="#7A6A5A" {...line} strokeWidth={2} />}</Row>
          <path d={`M-10 289 H${wide + 10}`} stroke={INK} strokeWidth="9" /><path d={`M-10 288 H${wide + 10}`} stroke="#DCE3F0" strokeWidth="3.6" />
        </>
      )}
    </Strip>
  );
};

/* ------------------------------------------------------------------ Autobahn */
const Wheel: React.FC<{ x: number; r: number; turn: number }> = ({ x, r, turn }) => <g transform={`translate(${x} 0)`}><circle r={r} fill="#22283A" {...line} /><circle r={r * 0.52} fill="#C3CBD8" {...line} strokeWidth={2.2} /><path d={`M${-r * 0.44} 0 H${r * 0.44} M0 ${-r * 0.44} V${r * 0.44}`} {...line} strokeWidth={2.2} transform={`rotate(${turn})`} /></g>;
const CARS = [COLORS.flagRed, COLORS.yellow, COLORS.blueLight, "#7ED6A3", "#F4F6FA", "#B79BE0"];
/** A vehicle 100 to 190 long, standing on y = 0, driving to the left. */
const Vehicle: React.FC<{ id: number; way: number }> = ({ id, way }) => {
  const kind = Math.floor(num(id, "vkind", 0, 4));
  const fill = of(CARS, id, "vfill");
  if (kind === 3) return (
    <>
      <rect x="-38" y="-78" width="138" height="66" rx="4" fill="#F4F6FA" {...line} /><path d="M-36 -40 H98 V-28 H-36 Z" fill={fill} /><path d="M-10 -76 V-14 M24 -76 V-14 M60 -76 V-14" stroke="#C5CEDF" strokeWidth="3" />
      <path d="M-46 -12 V-58 H-68 Q-78 -58 -82 -44 L-86 -12 Z" fill={fill} {...line} /><path d="M-54 -34 V-50 H-66 Q-72 -50 -75 -34 Z" fill={GLASS} {...line} strokeWidth={2.6} />
      <path d="M-88 -14 H102" {...line} strokeWidth={6} />{[-66, -16, 60, 84].map((x) => <g key={x} transform="translate(0 -3)"><Wheel x={x} r={12} turn={-way * 4.8} /></g>)}
    </>
  );
  const top = kind === 1 ? -52 : -46;
  return (
    <>
      <path d={kind === 2 ? `M-52 -10 V-30 Q-50 -38 -34 -40 L-14 -58 H40 Q50 -58 50 -44 V-10 Z` : `M-54 -10 V-26 Q-52 -34 -32 -36 L-14 ${top} H20 L38 -35 Q54 -33 54 -22 V-10 Z`} fill={fill} {...line} />
      <path d={kind === 2 ? "M-24 -39 L-10 -52 H10 V-39 Z M16 -39 V-52 H40 V-39 Z" : `M-22 -36 L-10 ${top + 6} H2 V-36 Z M8 -36 V${top + 6} H17 L28 -36 Z`} fill={GLASS} {...line} strokeWidth={2.6} />
      <path d="M-50 -24 h7 M46 -24 h7" stroke={COLORS.yellow} strokeWidth="5" /><path d="M2 -28 h8" {...line} strokeWidth={2.6} />
      {[-30, 32].map((x) => <g key={x} transform="translate(0 -4)"><Wheel x={x} r={11} turn={-way * 5.2} /></g>)}
    </>
  );
};
/** Traffic on the motorway in both directions with the blue signs. Driving, licence, commuting by car. */
export const Autobahn: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const t = fx.t * 0.72;
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => (
        <>
          <Hills wide={wide} t={t} speed={0.12} y={150} high={60} fill={FAR} name="a1" />
          <Hills wide={wide} t={t} speed={0.3} y={186} high={36} fill="#BFE0C6" name="a2" />
          <Row wide={wide} step={92} t={t} speed={0.5}>{(id) => <g transform="translate(0 200)">{id % 3 ? <Fir h={num(id, "af", 46, 76)} dark={id % 2 === 0} /> : <Tree h={num(id, "at", 50, 70)} />}</g>}</Row>
          <path d={`M-10 198 H${wide + 10} V322 H-10 Z`} fill={ROAD} {...line} />
          {/* signs stand still beside the road; the camera drifts past them */}
          <Row wide={wide} step={620} t={t} speed={0.5} pad={2}>{() => (
            <g transform="translate(180 0)">
              <path d="M-52 200 V84 M52 200 V84" stroke={INK} strokeWidth="10" /><path d="M-52 200 V84 M52 200 V84" stroke="#C3CBD8" strokeWidth="5" />
              <rect x="-88" y="36" width="176" height="84" rx="9" fill={COLORS.blue} {...line} /><rect x="-82" y="42" width="164" height="72" rx="6" fill="none" stroke="#fff" strokeWidth="3" />
              <path d="M-58 104 L-51 54 M-34 104 L-41 54 M-66 80 H-26 M-66 68 H-26" fill="none" stroke="#fff" strokeWidth="5" />
              <path d="M-6 62 H66 M-6 80 H46 M-6 98 H58" stroke="#fff" strokeWidth="7" />
            </g>
          )}</Row>
          <path d={`M-10 206 H${wide + 10}`} stroke="#fff" strokeWidth="3" />
          <g transform="translate(0 226) scale(0.72)"><g transform={`translate(${wide / 0.72} 0) scale(-1 1)`}><Row wide={wide / 0.72} step={310} t={t} speed={4.6} pad={2}>{(id) => <g transform={`translate(${num(id, "r1", -60, 60)} 0)`}><Vehicle id={id + 500} way={t * 4.6} /></g>}</Row></g></g>
          {/* guard rail between the directions */}
          <path d={`M-10 236 H${wide + 10}`} stroke={INK} strokeWidth="13" /><path d={`M-10 236 H${wide + 10}`} stroke="#C3CBD8" strokeWidth="7" /><path d={`M-10 236 H${wide + 10}`} stroke="#8D9DBC" strokeWidth="2" />
          <Row wide={wide} step={58} t={t} speed={0.5}>{() => <path d="M0 242 V252" {...line} strokeWidth={6} />}</Row>
          <Row wide={wide} step={74} t={t} speed={0.5}>{() => <path d="M0 272 h34" stroke="#fff" strokeWidth="4.6" />}</Row>
          <g transform="translate(0 292)"><Row wide={wide} step={360} t={t} speed={6.4} pad={2}>{(id) => <g transform={`translate(${num(id, "r2", -70, 70)} 0)`}><Vehicle id={id} way={t * 6.4} /></g>}</Row></g>
        </>
      )}
    </Strip>
  );
};

/* ------------------------------------------------------------------ Harbour */
const BOXES = [COLORS.flagRed, COLORS.blue, COLORS.yellow, COLORS.green, "#F08A3C", "#8FB8F4"];
const Waves: React.FC<{ wide: number; t: number; y: number; speed: number; fill: string; edge: string }> = ({ wide, t, y, speed, fill, edge }) => {
  const step = 46;
  const shift = ((t * speed) % step + step) % step;
  const d = range(Math.ceil(wide / step) + 3).map(() => `q${step / 4} ${-8} ${step / 2} 0 t${step / 2} 0`).join(" ");
  return <path d={`M${-step - shift} ${y + Math.sin(t / 26 + y) * 2.4} ${d} V330 H${-step * 2} Z`} fill={fill} stroke={edge} strokeWidth="3.4" />;
};
/** Port of a northern city: cranes, a container ship, seagulls. Logistics, export, Hamburg, Bremerhaven. */
export const Harbour: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const { t } = fx;
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => {
        const ship = wide * 0.86 - ((t * 0.75) % (wide + 460));
        return (
          <>
            <Row wide={wide} step={64} t={t} speed={0.1}>{(id) => <path d={`M-34 320 V${230 - num(id, "hf", 0, 60)} H34 V320 Z`} fill={id % 2 ? FAR : FAR_D} />}</Row>
            {/* gantry cranes: the trolley runs, the box goes down and up */}
            <Row wide={wide} step={260} t={t} speed={0.16} pad={2}>{(id) => {
              const run = Math.sin(t / 52 + id * 2);
              const deep = 34 + 50 * (0.5 + 0.5 * Math.sin(t / 34 + id));
              const x = 44 + run * 40;
              return (
                <g transform="translate(60 252)" fill="none">
                  <path d="M-44 0 V-150 M14 0 V-150 M-44 -46 H14 M-44 -92 L14 -46 M14 -92 L-44 -46 M-15 -200 L-70 -150 M-15 -200 L104 -150 M-15 -200 V-150" stroke={INK} strokeWidth="9" />
                  <path d="M-44 0 V-150 M14 0 V-150 M-44 -46 H14 M-44 -92 L14 -46 M14 -92 L-44 -46 M-15 -200 L-70 -150 M-15 -200 L104 -150 M-15 -200 V-150" stroke={id % 2 ? COLORS.blue : COLORS.flagRed} strokeWidth="4.4" />
                  <path d="M-80 -150 H112" stroke={INK} strokeWidth="15" /><path d="M-80 -150 H112" stroke={id % 2 ? COLORS.blueLight : "#F48A8F"} strokeWidth="8" />
                  <rect x={x - 11} y="-150" width="22" height="13" fill="#33405C" {...line} />
                  <path d={`M${x - 7} -138 V${-138 + deep} M${x + 7} -138 V${-138 + deep}`} stroke={INK} strokeWidth="2.6" />
                  <rect x={x - 25} y={-138 + deep} width="50" height="22" fill={of(BOXES, id, "load")} {...line} /><path d={`M${x - 13} ${-135 + deep} v16 M${x} ${-135 + deep} v16 M${x + 13} ${-135 + deep} v16`} stroke={INK} strokeWidth="1.8" opacity="0.5" />
                </g>
              );
            }}</Row>
            <path d={`M-10 250 H${wide + 10} V330 H-10 Z`} fill="#9AA8C2" {...line} />
            <Waves wide={wide} t={t} y={262} speed={0.4} fill="#A9CBF7" edge="#6FA3F7" />
            <g transform={`translate(${ship} ${270 + Math.sin(t / 30) * 2.4}) rotate(${Math.sin(t / 41) * 0.6})`}>
              {range(9).flatMap((c) => range(2 + Math.floor(random(`stack${c}`) * 3)).map((r) => <g key={`${c}-${r}`}><rect x={-108 + c * 31} y={-40 - r * 19} width="31" height="19" fill={BOXES[(c * 5 + r * 3) % 6]} {...line} strokeWidth={2.8} /><path d={`M${-100 + c * 31} ${-37 - r * 19} v13 M${-92 + c * 31} ${-37 - r * 19} v13 M${-84 + c * 31} ${-37 - r * 19} v13`} stroke={INK} strokeWidth="1.4" opacity="0.45" /></g>))}
              <path d="M176 -22 V-104 H214 V-22 Z" fill="#fff" {...line} /><path d="M170 -104 H220 V-90 H170 Z" fill="#fff" {...line} />{[-98, -76, -58, -40].map((y) => <path key={y} d={`M180 ${y} H210`} stroke={GLASS} strokeWidth="6" />)}
              <path d="M192 -104 V-128 H208 V-104" fill={COLORS.flagRed} {...line} />
              <path d="M-158 -22 H232 L222 26 H-128 Z" fill="#2B3D66" {...line} /><path d="M-140 4 H227 L222 26 H-128 Z" fill={COLORS.flagRed} /><path d="M-158 -22 H232 L222 26 H-128 Z" fill="none" {...line} /><circle cx="-128" cy="-8" r="5" fill="#C3CBD8" {...line} strokeWidth={2.4} />
              <path d="M-166 26 q-18 -10 -34 0" fill="none" stroke="#fff" strokeWidth="6" />
            </g>
            <Waves wide={wide} t={t} y={284} speed={1.1} fill="#7FB0F2" edge="#3F7FE0" />
            <Waves wide={wide} t={t} y={302} speed={-0.8} fill="#5E97EC" edge="#2C68CF" />
            {!fx.isLite && range(4).map((i) => <g key={i} transform={`translate(${((pick(i, "gx") * wide + t * (1.1 + pick(i, "gv") * 0.7)) % (wide + 80)) - 40} ${40 + pick(i, "gy") * 90 + Math.sin(t / 31 + i) * 9})`}><Bird t={t + i * 9} k={0.6 + pick(i, "gk") * 0.4} /></g>)}
          </>
        );
      }}
    </Strip>
  );
};

/* ------------------------------------------------------------------ Alps */
const Mountain: React.FC<{ id: number; fill: string; shade: string; h: number }> = ({ id, fill, shade, h }) => {
  const w = h * num(id, "mw", 0.78, 0.98);
  const s = h * 0.3;
  return (
    <g transform={`translate(0 300)`}>
      <path d={`M${-w} 10 L0 ${-h} L${w} 10 Z`} fill={fill} {...line} />
      <path d={`M0 ${-h} L${w} 10 H${w * 0.24} L${w * 0.1} ${-h * 0.42} L${w * 0.2} ${-h * 0.62} Z`} fill={shade} />
      <path d={`M0 ${-h} L${(w * s) / h} ${-h + s} L${w * 0.14} ${-h + s * 0.72} L${w * 0.04} ${-h + s * 1.24} L${-w * 0.08} ${-h + s * 0.78} L${-w * 0.2} ${-h + s * 1.1} L${-(w * s) / h} ${-h + s} Z`} fill="#fff" {...line} strokeWidth={2.8} />
      <path d={`M${-w * 0.5} ${-h * 0.32} l${w * 0.12} ${-h * 0.1} M${-w * 0.36} ${-h * 0.14} l${w * 0.14} ${-h * 0.12}`} stroke={shade} strokeWidth="5" />
    </g>
  );
};
/** Mountains with snow, a cable car on its rope, firs and a hut. Bavaria, weekends, winter jobs. */
export const Alps: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const { t } = fx;
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => {
        const rope = (x: number) => 78 + (x / wide) * 74 + Math.sin((x / wide) * Math.PI) * 26;
        const cabins = [0, 1].map((i) => ({ i, x: i ? wide + 60 - ((t * 1.1 + wide * 0.35) % (wide + 160)) : ((t * 1.1 + wide * 0.2) % (wide + 160)) - 60 }));
        return (
          <>
            <Row wide={wide} step={128} t={t} speed={0.08}>{(id) => <path d={`M-104 320 L0 ${300 - num(id, "mf", 150, 246)} L104 320 Z`} fill={id % 2 ? FAR : FAR_D} />}</Row>
            <Row wide={wide} step={196} t={t} speed={0.2} pad={2}>{(id) => <Mountain id={id} h={num(id, "mh", 150, 232)} fill="#B9C9E8" shade="#93A9D3" />}</Row>
            <Row wide={wide} step={150} t={t} speed={0.34} pad={2}>{(id) => <Mountain id={id + 90} h={num(id, "mn", 84, 128)} fill="#A9C6B4" shade="#7FA98F" />}</Row>
            <path d={`M-20 ${rope(-20)} ${range(13).map((i) => { const x = -20 + ((wide + 40) * i) / 12; return `L${x} ${rope(x)}`; }).join(" ")}`} fill="none" {...line} />
            {cabins.map(({ i, x }) => (
              <g key={i} transform={`translate(${x} ${rope(x) + (i ? 0 : 4)}) rotate(${Math.sin(t / 27 + i) * 2.4})`}>
                <path d="M-11 0 H11 M0 0 V20" {...line} strokeWidth={5} /><rect x="-25" y="20" width="50" height="38" rx="8" fill={i ? COLORS.yellow : COLORS.flagRed} {...line} /><path d="M-19 27 h16 v14 h-16 Z M3 27 h16 v14 h-16 Z" fill={GLASS} {...line} strokeWidth={2.4} />
              </g>
            ))}
            <Hills wide={wide} t={t} speed={0.6} y={262} high={22} fill="#EFF5FF" name="s1" />
            <Row wide={wide} step={70} t={t} speed={0.8}>{(id) => <g transform={`translate(${num(id, "sx", -14, 14)} ${num(id, "sy", 280, 294)})`}>{id % 6 === 2 ? <g><path d="M-34 2 V-30 H34 V2 Z" fill="#B07A45" {...line} /><path d="M-32 -20 H32 M-32 -9 H32" stroke="#7E522A" strokeWidth="2.6" /><path d="M-46 -26 L0 -62 L46 -26 Z" fill="#fff" {...line} /><rect x="-20" y="-22" width="13" height="12" fill="#FFE08A" {...line} strokeWidth={2.4} /><path d="M6 2 V-20 H19 V2 Z" fill="#7E522A" {...line} strokeWidth={2.4} /></g> : <Fir h={num(id, "sf", 62, 104)} hasSnow />}</g>}</Row>
            <path d={`M-10 298 H${wide + 10}`} stroke="#C5D3EC" strokeWidth="9" />
          </>
        );
      }}
    </Strip>
  );
};

/* ------------------------------------------------------------------ ChristmasMarket */
const Bulbs: React.FC<{ from: [number, number]; to: [number, number]; sag: number; n: number; t: number; size?: number }> = ({ from, to, sag, n, t, size = 5.5 }) => (
  <>
    <path d={`M${from[0]} ${from[1]} Q${(from[0] + to[0]) / 2} ${(from[1] + to[1]) / 2 + sag * 2} ${to[0]} ${to[1]}`} fill="none" stroke={INK} strokeWidth="2.8" />
    {range(n).map((i) => {
      const k = (i + 0.5) / n;
      const [x, y] = [mix(from[0], to[0], k), mix(from[1], to[1], k) + sag * 4 * k * (1 - k)];
      const glow = 0.5 + 0.5 * Math.sin(t / 28 + i * 2.1); // slow swelling, no blinking
      const color = [COLORS.yellow, COLORS.flagRed, "#7ED6A3", COLORS.blueLight][i % 4];
      return <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}><circle cy={size * 1.4} r={size * (1.7 + glow * 0.9)} fill={color} opacity={0.16 + glow * 0.18} /><path d={`M0 0 V${size * 0.6}`} stroke={INK} strokeWidth="3" /><circle cy={size * 1.5} r={size} fill={color} stroke={INK} strokeWidth="2.4" /></g>;
    })}
  </>
);
/** Wooden stalls with striped roofs, stars, a tree and light snow. December, Glühwein, seasonal jobs. */
export const ChristmasMarket: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const { t } = fx;
  if (!fx.isOn) return null;
  const goods = (id: number) => id % 3 === 0
    ? [-34, -12, 10, 32].map((x, i) => <g key={x} transform={`translate(${x} 262)`}><path d="M0 0 C-12 -9 -10 -19 0 -13 C10 -19 12 -9 0 0 Z" fill={i % 2 ? "#B4704A" : COLORS.flagRed} {...line} strokeWidth={2.4} /></g>)
    : id % 3 === 1
      ? [-32, -11, 11, 32].map((x) => <g key={x} transform={`translate(${x} 262)`}><path d="M-7 0 L-6 -16 H6 L7 0 Z" fill={COLORS.flagRed} {...line} strokeWidth={2.4} /><path d={`M0 -20 q${Math.sin(t / 22 + x) * 4} -6 0 -12`} fill="none" stroke="#9FB4DA" strokeWidth="3" /></g>)
      : [-32, -11, 11, 32].map((x, i) => <g key={x} transform={`translate(${x} 253)`}><circle r="9" fill={[COLORS.yellow, COLORS.blueLight, COLORS.flagRed, "#7ED6A3"][i]} {...line} strokeWidth={2.4} /><path d="M-3 -10 h6" {...line} strokeWidth={4} /></g>);
  return (
    <Strip fx={fx}>
      {(wide) => (
        <>
          <Row wide={wide} step={70} t={t} speed={0.08}>{(id) => { const h = num(id, "xf", 90, 170); return <path d={`M-37 320 V${300 - h} L0 ${266 - h} L37 ${300 - h} V320 Z`} fill={id % 2 ? FAR : FAR_D} />; }}</Row>
          <Row wide={wide} step={186} t={t} speed={0.3} pad={2}>{(id) => (
            <g>
              {id % 4 === 3 ? (
                <g transform="translate(0 298)">
                  <Fir h={214} hasSnow />
                  <path d="M0 -236 l6 13 14 1 -10 9 3 14 -13 -7 -13 7 3 -14 -10 -9 14 -1 Z" fill={COLORS.yellow} {...line} />
                  {range(9).map((i) => <circle key={i} cx={(pick(i, "bx") - 0.5) * (30 + (i % 3) * 34)} cy={-172 + (i % 3) * 52 + pick(i, "by") * 12} r="7" fill={[COLORS.flagRed, COLORS.yellow, COLORS.blueLight][i % 3]} {...line} strokeWidth={2.4} />)}
                </g>
              ) : (
                <>
                  <path d="M-66 302 V206 M66 302 V206" stroke={INK} strokeWidth="13" /><path d="M-66 302 V206 M66 302 V206" stroke="#B07A45" strokeWidth="6" />
                  <rect x="-60" y="196" width="120" height="70" fill="#FFE9B0" {...line} />
                  {goods(id)}
                  <rect x="-72" y="264" width="144" height="38" fill="#B07A45" {...line} /><path d="M-70 277 H70 M-70 289 H70 M-34 265 V277 M8 277 V289 M44 265 V277" stroke="#7E522A" strokeWidth="2.8" />
                  <path d="M-88 206 L-62 156 H62 L88 206 Z" fill="#fff" {...line} />
                  {range(4).map((i) => <path key={i} d={`M${-62 + i * 31} 156 h15.5 l${(-46 + i * 31) * 0.21 + 4} 50 h-22 Z`} fill={[COLORS.flagRed, COLORS.green, COLORS.blue][((id % 3) + 3) % 3]} />)}
                  <path d="M-88 206 L-62 156 H62 L88 206 Z" fill="none" {...line} />
                  <path d="M-64 156 q12 -13 24 -3 q14 -13 28 -1 q16 -12 30 1 q14 -10 24 2 l22 1 Z" fill="#fff" {...line} />
                  <Bulbs from={[-86, 207]} to={[86, 207]} sag={7} n={9} t={t + id * 7} />
                </>
              )}
            </g>
          )}</Row>
          <Bulbs from={[-20, 70]} to={[wide * 0.5, 62]} sag={26} n={11} t={t} size={7} /><Bulbs from={[wide * 0.5, 62]} to={[wide + 20, 74]} sag={26} n={11} t={t + 20} size={7} />
          <path d={`M-10 302 q${wide / 8} -14 ${wide / 4} -5 t${wide / 4} 0 t${wide / 4} 0 t${wide / 4 + 20} 0 V330 H-10 Z`} fill="#fff" {...line} />
          {!fx.isLite && range(34).map((i) => { const v = 0.55 + pick(i, "nv") * 0.95; const y = ((pick(i, "ny") * 320 + t * v) % 330) - 14; return <circle key={i} cx={pick(i, "nx") * wide + Math.sin(t / 34 + i) * 11} cy={y} r={2.6 + v * 1.7} fill="#fff" stroke="#9FB4DA" strokeWidth="1.8" />; })}
        </>
      )}
    </Strip>
  );
};

/* ------------------------------------------------------------------ Forest */
/** A walk through the woods: rows of trees pass at different speeds, light falls in, a signpost. Free time, nature. */
export const Forest: React.FC<SceneFx> = (props) => {
  const fx = useFx(props);
  const id0 = `beam-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { t } = fx;
  if (!fx.isOn) return null;
  return (
    <Strip fx={fx}>
      {(wide) => (
        <>
          <Row wide={wide} step={44} t={t} speed={0.2}>{(id) => { const h = num(id, "f1", 130, 230); return <path d={`M0 ${300 - h} L${h * 0.21} 320 H${-h * 0.21} Z`} fill={id % 2 ? "#D3E6DA" : "#C3DCCD"} />; }}</Row>
          <Row wide={wide} step={66} t={t} speed={0.5}>{(id) => { const h = num(id, "f2", 110, 176); return <g fill={id % 2 ? "#A6D0B4" : "#94C4A5"}><path d={`M0 ${300 - h} L${h * 0.2} ${300 - h * 0.5} H${-h * 0.2} Z M0 ${300 - h * 0.76} L${h * 0.27} ${300 - h * 0.18} H${-h * 0.27} Z`} /><rect x="-4" y={300 - h * 0.2} width="8" height={h * 0.3} /></g>; }}</Row>
          {/* light between the trees; it has no upper edge */}
          <linearGradient id={id0} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC53D" stopOpacity="0" /><stop offset="0.45" stopColor="#FFC53D" stopOpacity="1" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0.5" /></linearGradient>
          {!fx.isLite && [0.2, 0.52, 0.8].map((x, i) => <path key={x} d={`M${wide * x} 10 h${54 + i * 14} L${wide * x - 70} 320 h${-90 - i * 10} Z`} fill={`url(#${id0})`} opacity={0.2 + 0.07 * Math.sin(t / 44 + i * 2)} />)}
          <Row wide={wide} step={94} t={t} speed={1.1} pad={2}>{(id) => <g transform={`translate(${num(id, "f3x", -16, 16)} 292)`}>{id % 3 === 1 ? <Tree h={num(id, "f3", 112, 154)} fill={["#6DBB7E", "#8CCB74", "#F0B34C"][((id % 3) + 3 + (id % 2)) % 3]} /> : <Fir h={num(id, "f3b", 116, 170)} dark={id % 2 === 0} />}</g>}</Row>
          <path d={`M-10 288 H${wide + 10} V330 H-10 Z`} fill="#7FBF8C" /><path d={`M-10 288 H${wide + 10}`} {...line} />
          <Row wide={wide} step={118} t={t} speed={2} pad={2}>{(id) => (
            <g transform="translate(0 302)">
              {id % 5 === 0 ? <g><path d="M0 4 V-88" stroke={INK} strokeWidth="13" /><path d="M0 4 V-88" stroke="#B07A45" strokeWidth="6" /><path d="M-6 -82 H48 L62 -70 L48 -58 H-6 Z" fill={COLORS.yellow} {...line} /><path d="M6 -48 H-42 L-56 -37 L-42 -26 H6 Z" fill="#fff" {...line} /><path d="M6 -70 H40 M-38 -37 H-4" {...line} strokeWidth={4.6} /></g>
                : id % 5 === 2 ? <g transform="translate(0 -8)">{[[-10, 1], [12, 0.72]].map(([x, k]) => <g key={x} transform={`translate(${x} 0) scale(${k})`}><path d="M-6 4 V-14 H6 V4 Z" fill={CREAM} {...line} /><path d="M-20 -12 Q-18 -36 0 -36 Q18 -36 20 -12 Z" fill={COLORS.flagRed} {...line} /><circle cx="-7" cy="-22" r="3.4" fill="#fff" /><circle cx="7" cy="-26" r="3" fill="#fff" /></g>)}</g>
                : <path d="M-22 -4 q2 -18 8 -22 q0 14 4 20 q2 -22 10 -30 q0 18 2 28 q6 -14 14 -18 q-4 12 -4 22 Z" fill="#4FA873" {...line} strokeWidth={3} />}
            </g>
          )}</Row>
        </>
      )}
    </Strip>
  );
};

/* ------------------------------------------------------------------ Sky */
/** Clouds, a flock of birds and an airliner with its trail, over the whole height. Flying in, freedom, a new start. */
export const Sky: React.FC<SceneFx> = (props) => {
  const { t, W, H, u, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const come = soft(t, 0, 36);
  const fly = ramp(t, 0, 190);
  // on a Short it flies above the words and behind the object: it is slow now and would stand behind the words for seconds
  const [px, py] = [mix(-0.2, 1.25, fly) * W, (W > H ? mix(0.8, 0.1, fly) : mix(0.66, -0.04, fly)) * H];
  const [dx, dy] = [1.45 * W, -0.7 * H];
  const turn = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <Full opacity={seen * come}>
      {range(isLite ? 4 : 8).map((i) => { const near = pick(i, "sn"); const room = W + 420 * u; return <g key={i} transform={`translate(${room - ((pick(i, "sx") * room + t * mix(0.4, 1.3, near) * u) % room) - 200 * u} ${(((i * 0.37 + 0.06) % 1) * 0.94 + 0.02) * H})`}><CloudBit k={mix(1, 2.5, near) * u} /></g>; })}
      {/* contrail: two lines that widen and fade behind the plane */}
      <g transform={`translate(${px} ${py}) rotate(${turn})`}>
        {[-1, 1].map((s) => <path key={s} d={`M${-70 * u} ${s * 12 * u} L${-920 * u} ${s * 34 * u} L${-920 * u} ${s * 12 * u} L${-70 * u} ${s * 6 * u} Z`} fill="#B9CFF2" opacity="0.55" />)}
        <g transform={`scale(${u * 1.35})`} {...line}>
          <path d="M-6 -8 L-38 -62 H-20 L26 -8 Z" fill={COLORS.blueLight} /><path d="M-62 -6 L-78 -34 H-64 L-42 -6 Z" fill={COLORS.blue} />
          <path d="M-72 -4 Q-66 -12 -48 -12 H46 Q70 -10 76 0 Q70 10 46 11 H-46 Q-66 9 -72 -4 Z" fill="#fff" /><path d="M-60 5 H70" stroke={COLORS.flagRed} strokeWidth="4" />
          {range(8).map((i) => <circle key={i} cx={-36 + i * 11} cy="-3" r="2.4" fill={INK} stroke="none" />)}<path d="M56 -7 q9 1 13 5 h-13 Z" fill={GLASS} strokeWidth={2.2} />
          <path d="M-4 8 L-34 60 H-16 L30 8 Z" fill={COLORS.blue} />
        </g>
      </g>
      {/* birds in the order that saves them strength: a wedge */}
      {range(isLite ? 5 : 9).map((i) => { const row = Math.ceil(i / 2); const s = i % 2 ? 1 : -1; const x = W * 1.1 - ((t * 2.5 * u) % (W * 1.5)) + row * 62 * u; return <g key={i} transform={`translate(${x} ${H * 0.72 + s * row * 34 * u + Math.sin(t / 28 + i) * 7 * u})`}><Bird t={t + i * 3} k={u * 1.05} /></g>; })}
    </Full>
  );
};

/* ------------------------------------------------------------------ hung from the top */
/** Strings of pennants across the top swing in a light wind. Festival, opening day, celebration. */
export const Bunting: React.FC<SceneFx> = (props) => {
  const { t, W, H, u, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const isWide = W > H;
  const drop = grow(t, 0, 48);
  const colors = [COLORS.flagRed, COLORS.yellow, COLORS.blue, COLORS.green, "#F08A3C"];
  const string = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number, key: number) => {
    const at = (k: number) => [mix(x0, x1, k), mix(y0, y1, k) + 4 * k * (1 - k) * (sag + Math.sin(t / 36 + key) * 9 * u)] as const;
    return (
      <g key={key}>
        <path d={`M${range(25).map((i) => at(i / 24).map((v) => v.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke={INK} strokeWidth={6 * u} />
        {range(n).map((i) => {
          const [x, y] = at((i + 0.5) / n);
          const wind = Math.sin(t / 19 - i * 0.7 + key * 2) * 9 + Math.sin(t / 43 + i) * 7;
          const s = 36 * u;
          return <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${wind.toFixed(2)}) skewX(${(wind * 0.6).toFixed(2)})`}><path d={`M${-s} 0 H${s} L0 ${s * 2.3} Z`} fill={colors[(i + key * 2) % 5]} stroke={INK} strokeWidth={5 * u} /><path d={`M${s * 0.28} ${4 * u} H${s * 0.9} L${s * 0.06} ${s * 2} Z`} fill={INK} opacity="0.14" /></g>;
        })}
      </g>
    );
  };
  return (
    <Full opacity={seen}>
      <g transform={`translate(0 ${(drop - 1) * 300 * u})`}>
        {isWide ? (
          <>{string(-20, -10 * u, W * 0.4, -10 * u, 96 * u, 10, 0)}{string(W * 0.4, -10 * u, W * 0.79, -10 * u, 96 * u, 10, 1)}</>
        ) : string(-20, -14 * u, W + 20, -14 * u, 76 * u, 11, 0)}
      </g>
      {/* the brand mark keeps its place: one string above it, one below, which comes up to its place and never crosses the name */}
      {!isWide && <g transform={`translate(0 ${(1 - grow(t, 8, 46)) * 70 * u})`} opacity={soft(t, 8, 30)}>{string(-20, 236 * u, W + 20, 250 * u, 62 * u, 11, 1)}</g>}
    </Full>
  );
};

/** Strings of warm lamps across the top swell slowly. Evening, comfort, summer party, winter. */
export const FairyLights: React.FC<SceneFx> = (props) => {
  const { t, W, H, u, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const isWide = W > H;
  const lines: [number, number, number, number, number][] = isWide ? [[-20, -10, 0.42, -10, 80], [0.42, -10, 0.78, -10, 70]] : [[-20, -20, 1.02, -30, 70], [-20, 262, 1.02, 276, 66]];
  return (
    <Full opacity={seen * soft(t, 0, 30)}>
      {lines.map(([x0, y0, x1, y1, sag], l) => {
        const [ax, bx] = [x0 < 0 ? x0 : W * x0, W * x1];
        const n = Math.round((bx - ax) / (86 * u));
        const swing = Math.sin(t / 42 + l) * 8;
        const at = (k: number) => [mix(ax, bx, k), (mix(y0, y1, k) + 4 * k * (1 - k) * (sag + swing)) * u] as const;
        return (
          <g key={l}>
            <path d={`M${range(21).map((i) => at(i / 20).map((v) => v.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke={INK} strokeWidth={5 * u} />
            {range(n).map((i) => {
              const [x, y] = at((i + 0.5) / n);
              const on = soft(t, 12 + i * 3, 30); // one after the other they go on
              const glow = on * (0.72 + 0.28 * Math.sin(t / 34 + i * 1.7 + l));
              return (
                <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(Math.sin(t / 32 + i) * 6).toFixed(2)}) scale(${u})`}>
                  {!isLite && <circle cy="40" r="58" fill={COLORS.yellow} opacity={0.12 * glow} />}<circle cy="40" r="38" fill={COLORS.yellow} opacity={0.26 * glow} />
                  <rect x="-9" y="2" width="18" height="17" rx="3" fill="#33405C" stroke={INK} strokeWidth="4" />
                  <path d="M-9 19 C-24 30 -20 58 0 60 C20 58 24 30 9 19 Z" fill={interpolateColors(on, [0, 1], ["#E6EBF2", "#FFE08A"])} stroke={INK} strokeWidth="5" /><path d="M-5 42 L0 30 L5 42" fill="none" stroke="#E0A211" strokeWidth="3.4" /><path d="M-12 38 q1 -8 6 -11" fill="none" stroke="#fff" strokeWidth="4" />
                </g>
              );
            })}
          </g>
        );
      })}
    </Full>
  );
};
