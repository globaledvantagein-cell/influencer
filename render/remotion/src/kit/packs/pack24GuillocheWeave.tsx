import React, { useId, useMemo } from "react";
import { useKitConfig } from "../clock";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { CutOut, LayerFloor } from "./layerTools";
import { boxOf, f1, f2, f4, ovalOf, type P2, type Page, pageOf, shapeOf, wireOf } from "./pack24Page";
import { type Curve, headOf, PRINT, ribbonOf, rosetteAt } from "./pack24Weave";
import { blend, blendAlong, bump, rollOn, settleIn, soft, soften } from "./softMotion";

/** Fine security lines weave themselves round the object while a press below prints them. Laws: pack24Weave.ts. */
const INKS = [
  ["#1554C0", "#1F6FEB", "#1AA5B8"],
  ["#1F6FEB", "#6B4FD8", "#C2468F"],
  ["#128C7E", "#2FA45E", "#D9A016"],
  ["#D99A12", "#DE5B2C", "#8A3FC0"],
] as const;
const STEEL = { body: "#B9C4D6", lit: "#EEF3FA", dark: "#7E8CA5", deep: "#56637C" };
const COPPER = { body: "#E08A4C", lit: "#FFC79A", dark: "#B45F28", deep: "#83401A" };
const BLUEINK = { body: "#1F6FEB", lit: "#8DB8FA", dark: "#1554C0", deep: "#0D3A8C" };
const PAPER = { body: "#FFFDF5", dark: "#E4DDCB" };
const LINE_TIME = 58; // ticks the graver needs for one line
const tiltAt = (t: number) => 0.9 * Math.sin(Math.max(0, t - 30) / 52);

/** Rosette, ribbons and side rosettes in units of the object's board, (0, 0) = middle of the object. */
const planOf = ({ W, H, k, y, words, isShort }: Page) => {
  const [side, up] = [W / 2 / k, (y + 100 * k) / k];
  const rx = Math.min(152, side - 22);
  const small = { rx: Math.min(80, (side - rx) * 0.34), ry: Math.min(74, (side - rx) * 0.31) };
  const far = rx + (side - rx) * 0.52;
  const hasSides = side - rx > 90;
  const big = rosetteAt(0, 0, rx, 104);
  const sides = hasSides ? [-1, 1].map((s) => rosetteAt(s * far, 0, small.rx, small.ry, 46, 0.45)) : [];
  const ribbons = [-1, 1].flatMap((s) => [
    ribbonOf([s * (rx - 26), 0], [s * (side + 14), 0], { half: hasSides ? 25 : 19, wave: 31, breath: 62, count: 14 }),
    ribbonOf([s * (rx - 40), 0], [s * (side + 14), 0], { half: hasSides ? 11 : 9, wave: 17, breath: 31, count: 8 }),
  ]);
  // two narrow ribbons run from the press past the words up to the others
  const edge = Math.max((W / 2 - words.left + W / 2) / 2, W / 2 - 46) / k;
  const foot = ((H - words.bottom) * 0.25 + words.bottom - y) / k - 100;
  const rails = [-1, 1].map((s) => ribbonOf([s * edge, foot], [s * edge, 0], { half: isShort ? 26 / k : 15, wave: isShort ? 92 / k : 40, breath: isShort ? 184 / k : 80, count: 8 }));
  return { rx, up, big, sides, ribbons, rails };
};
const Line: React.FC<{ d: string; p: number }> = ({ d, p }) => (p <= 0 ? null : <path d={d} pathLength={1} strokeDasharray={p < 1 ? `${p.toFixed(4)} 1.2` : undefined} />);
const lineShare = (t: number, from: number, wait: number, long = LINE_TIME) => soften((t - from - wait) / long);

/* ---------------------------------------------------------------- the press below the words */
type Press = ReturnType<typeof pressOf>;
const pressOf = ({ W, H, low: under, isShort }: Page) => {
  const low = under + (isShort ? 34 : 18); // clear of descenders and of the small line below an opening headline
  const high = H - low;
  const R = high * (isShort ? 0.185 : 0.2);
  const yc = low + high * (isShort ? 0.3 : 0.33);
  const nip = yc + R;
  const down = H + 24 - nip;
  const half = W * 0.31;
  const columns = isShort ? 3 : 6;
  const pitch = (half * 2 - 36) / columns;
  const row = isShort ? 206 : 96;
  return { W, H, low, high, isShort, R, yc, nip, down, half, columns, pitch, row, sheet: row * 2 + 26, every: row * 2 + 26 + (isShort ? 64 : 34), long: down * 1.23, ink: { r: R * 0.42, y: yc - R * 1.38 } };
};
/** From the paper (x from the middle, s = way from the rollers) to the picture. */
const onTable = ({ W, nip, down, long }: Press, x: number, s: number): P2 => {
  const m = 1 / (1 - 0.3846 * (s / long));
  return [W / 2 + x * m, nip - 1.6 * down + 1.6 * down * m];
};
const Roller: React.FC<{ x0: number; x1: number; y: number; r: number; tone: typeof STEEL; children?: React.ReactNode }> = ({ x0, x1, y, r, tone, children }) => (
  <>
    <path d={boxOf(x0 - 34, y - r * 0.44, x1 - x0 + 68, r * 0.88)} fill={STEEL.dark} stroke={INK} strokeWidth="5" />
    <rect x={f1(x0)} y={f1(y - r)} width={f1(x1 - x0)} height={f1(r * 2)} rx={f1(Math.min(12, r * 0.2))} fill={tone.body} />
    <path d={boxOf(x0 + 3, y - r * 0.74, x1 - x0 - 6, r * 0.34)} fill={tone.lit} />
    <path d={boxOf(x0 + 3, y + r * 0.3, x1 - x0 - 6, r * 0.36)} fill={tone.dark} />
    <path d={boxOf(x0 + 3, y + r * 0.66, x1 - x0 - 6, r * 0.3)} fill={tone.deep} />
    {children}
    <rect x={f1(x0)} y={f1(y - r)} width={f1(x1 - x0)} height={f1(r * 2)} rx={f1(Math.min(12, r * 0.2))} fill="none" stroke={INK} strokeWidth="5" />
  </>
);
/** A gear seen from its edge: only its teeth tell that it turns. */
const Gear: React.FC<{ x: number; w: number; y: number; r: number; turn: number }> = ({ x, w, y, r, turn }) => {
  const count = Math.max(10, Math.round(r / 5));
  const teeth = range(count).map((i) => { const a = ((((i / count) * Math.PI * 2 + turn / r) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return Math.cos(a) > 0.05 ? `M${f1(x + 3)} ${f1(y - r * Math.sin(a))}h${f1(w - 6)}` : ""; }).join("");
  return <><rect x={x} y={f1(y - r)} width={w} height={f1(r * 2)} rx="5" fill="#F0B93A" stroke={INK} strokeWidth="5" /><path d={boxOf(x + 2.5, y + r * 0.35, w - 5, r * 0.6)} fill="#C48A1C" /><path d={teeth} stroke={INK} strokeWidth={f1(Math.min(4, r * 0.05))} /></>;
};
const PressScene: React.FC<{ page: Page; t: number }> = ({ page, t }) => {
  const id = useId();
  const p = useMemo(() => pressOf(page), [page]);
  const { W, H, R, yc, nip, half, columns, pitch, row, every, sheet, long, ink, isShort, low } = p;
  const come = settleIn(t + 6, 46);
  const travel = 0.9 * rollOn(t - 4, 26) + (isShort ? 330 : 170) * settleIn(t - 4, 130);
  const [x0, x1] = [W / 2 - half - 26, W / 2 + half + 26];
  const first = Math.floor((travel - long) / every) - 1;
  const sheets = range(Math.ceil(long / every) + 3).map((i) => first + i).filter((i) => i >= 0);
  const table = (x: number, s: number) => onTable(p, x, s);
  const lens = { x: isShort ? W * 0.745 : table(pitch * 1.5, long * 0.55)[0], y: H - (isShort ? 176 : 70), r: isShort ? 112 : 60, zoom: isShort ? 2.05 : 2.6 };
  const [sx, sy] = isShort ? [lens.x, lens.y] : table(pitch * 1.5, long * 0.5); // what it looks at
  const see = soft(t, 52, 86);
  const through = ([x, y]: P2): P2 => [lens.x + (x - sx) * lens.zoom, lens.y + (y - sy) * lens.zoom];
  const inkOf = (c: number, r: number) => blendAlong(["#1554C0", "#6B4FD8", "#C2468F", "#D99A12", "#128C7E", "#1554C0"], (((c * 0.17 + r * 0.31 + t * 0.0016) % 1) + 1) % 1);
  const [prints, zoomed, engraved]: [React.ReactNode[], React.ReactNode[], React.ReactNode[]] = [[], [], []];
  const papers: P2[][] = [];
  const marks: string[] = [];
  const bars: [string, string][] = [];
  for (const n of sheets) {
    const [a, b] = [travel - n * every - sheet, travel - n * every]; // from the rollers: end and front of the sheet
    const [c0, c1] = [Math.max(0, a), Math.min(long * 1.06, b)];
    if (c1 > c0 + 0.5) {
      papers.push([table(-half, c0), table(half, c0), table(half, c1), table(-half, c1)]);
      const flat = (x: number, s: number) => (s >= 0 && s <= long * 1.1 ? table(x, s) : undefined);
      for (const x of [-half + 11, half - 11]) for (const s of [b - 9, a + 9]) { const q = flat(x, s); if (q) marks.push(`M${f1(q[0] - 7)} ${f1(q[1])}h14M${f1(q[0])} ${f1(q[1] - 5)}v10`); }
      ["#1F6FEB", "#C2468F", "#FFC53D", "#128C7E", "#DE5B2C", "#141414"].forEach((tone, i) => { if (b - 14 > 0 && b - 5 < long * 1.1) bars.push([shapeOf([[i * 17 - 51, b - 14], [i * 17 - 37, b - 14], [i * 17 - 37, b - 5], [i * 17 - 51, b - 5]].map(([x, s]) => table(x, Math.max(0, s)))), tone]); });
    }
    for (const r of [0, 1]) for (let c = 0; c < columns; c++) {
      const [mx, mid] = [(c - (columns - 1) / 2) * pitch, b - 20 - row * (r + 0.5)];
      const [rx, rs] = [pitch * 0.455, row * 0.44];
      const tone = inkOf(c, n * 2 + r);
      if (mid + rs > 0 && mid - rs < long) {
        const at = PRINT.map((line) => { const out: P2[][] = [[]]; for (const [u, v] of line) { const s = mid + v * rs; if (s < 0 || s > long * 1.05) { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push(table(mx + u * rx, s)); } if (out.length === 1 && out[0].length) out[0].push(out[0][0]); return out; }).flat();
        prints.push(<path key={`${n}-${r}-${c}`} d={at.map(wireOf).join("")} stroke={tone} />);
        const [qx, qy] = table(mx, Math.min(long, Math.max(0, mid)));
        if (see > 0 && Math.abs(qx - sx) < lens.r / lens.zoom + rx * 1.4 && Math.abs(qy - sy) < lens.r / lens.zoom + rs) zoomed.push(<path key={`${n}-${r}-${c}`} d={at.map((line) => wireOf(line.map(through))).join("")} stroke={tone} />);
      }
      // the same drawing on the plate, before (and after) it was printed
      const turn = Math.PI * R;
      const up = mid;
      if (up + rs > 0 && up - rs < turn) engraved.push(<path key={`${n}-${r}-${c}`} d={PRINT.map((line) => { const out: P2[][] = [[]]; for (const [u, v] of line) { const w = up + v * rs; if (w < 0 || w > turn) { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push([W / 2 + mx + u * rx, yc + R * Math.cos(w / R)]); } if (out.length === 1 && out[0].length) out[0].push(out[0][0]); return out.map(wireOf).join(""); }).join("")} />);
    }
  }
  const clamps = sheets.concat(sheets.length ? Math.max(...sheets) + 1 : 0).map((n) => { const w = travel - n * every + (every - sheet) / 2; return w > 0 && w < Math.PI * R ? wireOf([[x0 + 6, yc + R * Math.cos(w / R)], [x1 - 6, yc + R * Math.cos(w / R)]]) : ""; }).join("");
  const frameTop = low + p.high * 0.02;
  const bolt = (x: number, y: number) => ovalOf(x, y, 8);
  return (
    <g transform={`translate(0 ${f1((1 - come) * (p.high + 40))})`} opacity={f2(soft(t, -8, 10))}>
      {/* the table with its rails, running out of the picture */}
      <path d={shapeOf([table(-half * 1.9, 0), table(half * 1.9, 0), table(half * 1.9, long * 1.06), table(-half * 1.9, long * 1.06)])} fill="#8F9DB6" />
      <path d={shapeOf([table(-half * 1.9, 0), table(half * 1.9, 0), table(half * 1.9, long * 0.16), table(-half * 1.9, long * 0.16)])} fill="#5F6D88" />
      <path d={[-0.9, -0.62, -0.34, -0.06, 0.22, 0.5, 0.78].map((u) => shapeOf([table(half * u, 0), table(half * (u + 0.12), 0), table(half * (u + 0.12), long * 1.06), table(half * u, long * 1.06)])).join("")} fill="#C9D3E3" stroke={INK} strokeWidth="2.5" />
      {[-1, 1].map((s) => <path key={s} d={shapeOf([table(s * half * 1.05, 0), table(s * half * 1.13, 0), table(s * half * 1.13, long * 1.06), table(s * half * 1.05, long * 1.06)])} fill="#F0B93A" stroke={INK} strokeWidth="4" />)}
      <path d={papers.map((q) => shapeOf(q.map(([x, y]) => [x + 9, y + 9]))).join("")} fill={INK} fillOpacity="0.28" />
      <path d={papers.map(shapeOf).join("")} fill={PAPER.body} stroke={INK} strokeWidth="4" />
      <g fill="none" strokeWidth={isShort ? 1.7 : 1.3}>{prints}</g>
      {bars.map(([d, tone], i) => <path key={i} d={d} fill={tone} />)}
      <path d={marks.join("")} stroke={INK} strokeWidth="1.8" fill="none" />
      <path d={shapeOf([table(-half * 1.9, 0), table(half * 1.9, 0), table(half * 1.9, long * 0.13), table(-half * 1.9, long * 0.13)])} fill={INK} fillOpacity="0.2" />
      {/* side frames */}
      {[0, 1].map((s) => (
        <g key={s} transform={s ? `translate(${W} 0) scale(-1 1)` : undefined}>
          <path d={`M-20 ${f1(frameTop)}H${f1(x0 * 0.52)}Q${f1(x0 - 44)} ${f1(frameTop)} ${f1(x0 - 44)} ${f1(frameTop + R * 0.7)}V${f1(nip + R * 0.5)}Q${f1(x0 - 50)} ${f1(nip + R)} ${f1(x0 * 0.4)} ${f1(nip + R * 1.1)}L-20 ${f1(nip + R * 1.5)}Z`} fill="#2C3D63" stroke={INK} strokeWidth="5" />
          <path d={`M-20 ${f1(frameTop + 10)}H${f1(x0 * 0.5)}Q${f1(x0 - 62)} ${f1(frameTop + 10)} ${f1(x0 - 58)} ${f1(frameTop + R * 0.66)}`} fill="none" stroke="#6F86B8" strokeWidth="6" />
          <path d={bolt(26, frameTop + 34) + bolt(26, nip + R * 0.7) + (isShort ? "" : bolt(x0 * 0.4, frameTop + 30) + bolt(x0 * 0.4, nip + R * 0.4))} fill={STEEL.body} stroke={INK} strokeWidth="3" />
        </g>
      ))}
      {/* ink trough, ink roller, the engraved copper plate on its cylinder */}
      <path d={shapeOf([[x0 + 22, ink.y - ink.r * 2.05], [x1 - 22, ink.y - ink.r * 2.05], [x1 - 40, ink.y - ink.r * 0.5], [x0 + 40, ink.y - ink.r * 0.5]])} fill="#2C3D63" stroke={INK} strokeWidth="5" />
      <path d={`M${f1(x0 + 32)} ${f1(ink.y - ink.r * 1.75)}${range(isShort ? 8 : 16).map((i) => { const w = (x1 - x0 - 64) / (isShort ? 8 : 16); return `q${f1(w / 4)} ${f1(-3 * Math.sin(t / 26 + i))} ${f1(w / 2)} 0t${f1(w / 2)} 0`; }).join("")}V${f1(ink.y - ink.r * 1.1)}H${f1(x0 + 36)}Z`} fill={BLUEINK.body} stroke={INK} strokeWidth="3" />
      <Roller x0={x0 + 12} x1={x1 - 12} y={ink.y} r={ink.r} tone={BLUEINK}>
        <path d={range(isShort ? 9 : 18).map((i) => { const w = (((i * 0.618 + travel / (ink.r * 5.2)) % 1) + 1) % 1; const y = ink.y - ink.r * Math.cos(w * Math.PI); const x = x0 + 40 + ((i * 0.381) % 1) * (x1 - x0 - 170); return `M${f1(x)} ${f1(y)}h${f1((46 + ((i * 37) % 50)) * Math.sin(w * Math.PI))}`; }).join("")} stroke="#CFE0FB" strokeWidth="4" fill="none" />
      </Roller>
      <Roller x0={x0} x1={x1} y={yc} r={R} tone={COPPER}>
        <g fill="none" stroke="#4A1F0C" strokeWidth={isShort ? 1.6 : 1.2}>{engraved}</g>
        <path d={clamps} stroke={INK} strokeWidth="9" /><path d={clamps} stroke={STEEL.lit} strokeWidth="4" strokeDasharray="22 14" />
        <path d={boxOf(x0 + 3, yc - R * 0.62, x1 - x0 - 6, R * 0.1)} fill="#FFF1E2" fillOpacity="0.75" />
      </Roller>
      <Gear x={x0 - 32} w={24} y={yc} r={R * 1.06} turn={travel} /><Gear x={x1 + 8} w={24} y={yc} r={R * 1.06} turn={travel} />
      <Gear x={x0 - 26} w={18} y={ink.y} r={ink.r * 1.1} turn={-travel} /><Gear x={x1 + 8} w={18} y={ink.y} r={ink.r * 1.1} turn={-travel} />
      {/* a magnifier on its arm: macro view of the wet lines */}
      <g opacity={f2(see)} transform={`translate(${f1((1 - see) * 60)} 0)`}>
        <path d={wireOf([[lens.x + lens.r * 0.86, lens.y - lens.r * 0.5], [W + 20, lens.y - lens.r * 1.02]])} stroke={INK} strokeWidth="21" /><path d={wireOf([[lens.x + lens.r * 0.86, lens.y - lens.r * 0.5], [W + 20, lens.y - lens.r * 1.02]])} stroke={STEEL.body} strokeWidth="11" />
        <circle cx={f1(lens.x + 8)} cy={f1(lens.y + 12)} r={lens.r} fill={INK} fillOpacity="0.22" />
        <circle cx={f1(lens.x)} cy={f1(lens.y)} r={lens.r} fill={PAPER.body} stroke={INK} strokeWidth="5" />
        <CutOut id={`${id}l`} d={ovalOf(lens.x, lens.y, lens.r - 8)} box={[lens.x - lens.r, lens.y - lens.r, 2 * lens.r, 2 * lens.r]}><g fill="none" strokeWidth={isShort ? 4.2 : 1.9}>{zoomed}</g></CutOut>
        <circle cx={f1(lens.x)} cy={f1(lens.y)} r={lens.r - 6} fill="none" stroke="#F0B93A" strokeWidth="12" /><circle cx={f1(lens.x)} cy={f1(lens.y)} r={lens.r} fill="none" stroke={INK} strokeWidth="5" /><circle cx={f1(lens.x)} cy={f1(lens.y)} r={lens.r - 13} fill="none" stroke={INK} strokeWidth="3" />
        <path d={`M${f1(lens.x - lens.r * 0.7)} ${f1(lens.y - lens.r * 0.1)}A${f1(lens.r * 0.7)} ${f1(lens.r * 0.7)} 0 0 1 ${f1(lens.x - lens.r * 0.1)} ${f1(lens.y - lens.r * 0.7)}`} fill="none" stroke="#FFFFFF" strokeWidth={f1(lens.r * 0.09)} strokeOpacity="0.85" />
      </g>
    </g>
  );
};

/* ---------------------------------------------------------------- the page */
export const WeaveScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = useId();
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  if (!isOn) return null;
  const { k, x, y } = page;
  const tilt = tiltAt(t);
  const heads: [P2, number][] = [];
  const look = (c: Curve, from: number, i: number, every: number) => { if (i % every) return; const p = lineShare(t, from, c.wait); if (p > 0 && p < 1) heads.push([headOf(c, p), bump(p, 0, 1)]); };
  plan.big.bands.forEach(({ band, curves }) => curves.forEach((c, i) => look(c, band.from, i, Math.ceil(curves.length / 5))));
  return (
    <Full opacity={seen}>
      <defs>
        {INKS.map((tones, i) => (
          <linearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1="-70" y1="-26" x2="70" y2="26" spreadMethod="reflect" gradientTransform={`translate(${f1(tilt * 95 + i * 31)} 0)`}>
            {tones.map((tone, j) => <stop key={j} offset={j / (tones.length - 1)} stopColor={tone} />)}
          </linearGradient>
        ))}
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" /><stop offset="0.62" stopColor="#FFF9E8" stopOpacity="0.65" /><stop offset="1" stopColor="#FFF9E8" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform={`translate(${f1(x + 100 * k)} ${f1(y + 100 * k)}) scale(${f4(k)})`} fill="none">
        <ellipse rx={f1(plan.rx * 1.12)} ry="112" fill={`url(#${id}g)`} fillOpacity={f2(soft(t, 0, 50))} />
        <g stroke={`url(#${id}1)`} strokeWidth={f2(Math.max(0.5, 1.5 / k))} opacity="0.62">{plan.rails.flatMap((r, i) => r.map((c, j) => <Line key={`${i}-${j}`} d={c.d} p={lineShare(t, 10, c.wait, 74)} />))}</g>
        {plan.ribbons.map((r, i) => <g key={i} stroke={`url(#${id}${i % 2 ? 2 : 0})`} strokeWidth={f2(Math.max(0.55, 1.5 / k))} opacity="0.8">{r.map((c, j) => <Line key={j} d={c.d} p={lineShare(t, 40, c.wait, 66)} />)}</g>)}
        {plan.sides.map((r, i) => <g key={i} transform={`translate(${f1(r.x)} ${f1(r.y)}) rotate(${f2((i ? 1 : -1) * t * 0.05)})`}><ellipse rx="52" ry="48" fill={`url(#${id}g)`} fillOpacity={f2(soft(t, 50, 90))} />{r.bands.map(({ band, curves }) => <g key={band.ink} stroke={`url(#${id}${(band.ink + 1) % 4})`} strokeWidth="0.7">{curves.map((c, j) => <Line key={j} d={c.d} p={lineShare(t, band.from * 0.6 + r.late, c.wait)} />)}</g>)}</g>)}
        {plan.big.bands.map(({ band, curves }) => <g key={band.ink} transform={`scale(${f4(1 - 0.012 * tilt * (band.ink + 1))} 1)`} stroke={`url(#${id}${band.ink})`} strokeWidth={f2(Math.max(band.weight, 1.55 / k))}>{curves.map((c, j) => <Line key={j} d={c.d} p={lineShare(t, band.from, c.wait)} />)}</g>)}
        {heads.length > 0 && <path d={heads.map(([[a, b], s]) => ovalOf(a, b, 1.9 * s)).join("")} fill="#FFC53D" stroke={INK} strokeWidth="0.7" />}
      </g>
      <PressScene page={page} t={t} />
    </Full>
  );
};

/* ---------------------------------------------------------------- the foil in front */
const FOIL = ["#8DE3D2", "#8DB8FA", "#C7A4F5", "#F7A9C4", "#FFD98A", "#B9ECA0", "#8DE3D2"] as const;
const STAR = range(8).map((i): P2 => { const a = (i * Math.PI) / 4 - Math.PI / 2; const r = i % 2 ? 4.4 : 13; return [r * Math.cos(a), r * Math.sin(a)]; });
export const WeaveFoil: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const { width: W, height: H } = useKitConfig();
  if (!isOn) return null;
  const { size, room = 30 } = props;
  const side = W / 2 / (size / 200);
  const come = settleIn(t - 62, 40);
  if (come <= 0) return null;
  const tilt = tiltAt(t);
  const at: P2 = [100 + Math.min(112, side - 34), H > W ? Math.max(8, 20 - Math.max(0, room - 40) * 0.2) : 22];
  const R = 25;
  const wedge = (i: number, a: number, b: number, count: number) => { const [p, q] = [(i / count) * Math.PI * 2, ((i + 1) / count) * Math.PI * 2]; return shapeOf([[a * Math.cos(p), a * Math.sin(p)], [b * Math.cos(p), b * Math.sin(p)], [b * Math.cos(q), b * Math.sin(q)], [a * Math.cos(q), a * Math.sin(q)]]); };
  const tone = (i: number, count: number, ring: number) => {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    const facing = 0.5 + 0.5 * Math.cos(a * 2 - tilt * 3.4 - ring * 1.1); // a grating shines where its lines lie across the light
    return blend(blendAlong(FOIL, (((i / count) * 2 + tilt * 0.45 + ring * 0.23) % 1 + 1) % 1), "#FFFFFF", 0.75 * facing ** 5);
  };
  const edge = `${range(48).map((i) => { const a = (i / 48) * Math.PI * 2; const r = R + (i % 2 ? 1.6 : 3.4); return `${i ? "L" : "M"}${f2(r * Math.cos(a))} ${f2(r * Math.sin(a))}`; }).join("")}Z`;
  return (
    <OnObject size={size} opacity={seen}>
      <LayerFloor box={[-14, Math.min(-14, at[1] - 44), at[0] + 58, 236]} />
      <g transform={`translate(${f1(at[0])} ${f1(at[1])}) rotate(${f2(-10 + tilt * 3)}) scale(${f4(mix(1.35, 1, come) * (1 - 0.05 * Math.abs(tilt)))} ${f4(mix(1.35, 1, come))})`} opacity={f2(soft(t, 62, 78))}>
        <path d={edge} transform="translate(1.6 2.4)" fill={INK} fillOpacity="0.22" />
        <path d={edge} fill="#F0B93A" stroke={INK} strokeWidth="1.8" />
        {range(24).map((i) => <path key={i} d={wedge(i, 13.4, 24.4, 24)} fill={tone(i, 24, 0)} />)}
        {range(16).map((i) => <path key={i} d={wedge(i, 0, 13.6, 16)} fill={tone(i, 16, 1)} />)}
        <path d={range(4).map((i) => ovalOf(0, 0, 13.6 + i * 3.5)).join("")} fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.8" />
        <circle r="13.6" fill="none" stroke={INK} strokeWidth="0.9" /><circle r="24.4" fill="none" stroke={INK} strokeWidth="1.2" />
        <path d={shapeOf(STAR)} fill={blendAlong(FOIL, 0.5 + 0.45 * tilt)} stroke={INK} strokeWidth="1.2" /><path d={range(4).map((i) => shapeOf([[0, 0], STAR[i * 2], STAR[i * 2 + 1]])).join("")} fill="#FFFFFF" fillOpacity="0.65" />
      </g>
    </OnObject>
  );
};
