import React, { useId, useMemo } from "react";
import { BLUE, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "../objectStyle";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { ACROSS, bitAt, bitsOf, crestsOf, CRUMBLES, DEEP, drawBits, heightAt, type Land, landOf, quadOn, type Row, seen, spotOn, sprayAt, TONES } from "./pack33Dunes";
import { box, clamp01, curve, n1, n2, n4, open, oval, type P2, pageOf, poly } from "./pack33Page";
import { blend, bump, settleIn, soft, soften } from "./softMotion";

/** deadlineSand: the wind carries the days away, one of them stands firm under its flag, and a path of light leads there. Land: pack33Dunes.ts. */
const [LIGHTS, STEP_LONG] = [74, 62]; // ticks: the path lights up, from us to the flag
const FLAG_UP = 20;

/* ------------------------------------------------ the land */
const HAZE = "#FBEFE2";
const SandRow = React.memo(({ row }: { row: Row }) => (
  <>
    {row.sand.map((d, i) => d && <path key={i} d={d} fill={blend(TONES[i], HAZE, row.far * 0.72)} />)}
    <path d={row.ripples} fill="none" stroke={blend("#CF9A58", HAZE, row.far * 0.8)} strokeWidth={n1(3.2 - 1.8 * row.far)} />
    {row.crest && <path d={row.crest} fill="none" stroke={blend("#A8703A", HAZE, row.far * 0.75)} strokeWidth={n1(4.6 - 2.8 * row.far)} />}
  </>
));
SandRow.displayName = "SandRow";
/** The sheets of one row at the moment `t`; before the wind and after it nothing here changes. */
const SheetRow = React.memo(({ land, row, t }: { land: Land; row: Row; t: number }) => {
  const paper = ["", "", ""];
  let [heads, marks] = ["", ""];
  for (const cell of row.cells) {
    if (cell.isWay || t >= cell.leaves + CRUMBLES) continue;
    if (t <= cell.leaves) {
      paper[cell.shade] += quadOn(land, cell, 0, 0, 1, 1);
      heads += quadOn(land, cell, 0, 0.76, 1, 1);
      if (row.z < 2.7) marks += open([spotOn(land, cell, 0.18, 0.5), spotOn(land, cell, 0.82, 0.5)]) + open([spotOn(land, cell, 0.18, 0.26), spotOn(land, cell, 0.6, 0.26)]);
      continue;
    }
    for (let a = 0; a < ACROSS; a++) for (let b = 0; b < DEEP; b++) {
      const late = t - cell.leaves - bitAt(cell.id, a, b);
      if (late > 0) continue;
      const lifts = 0.1 * (1 - clamp01(-late / 4)); // it gets loose before it goes
      const d = quadOn(land, cell, (a + lifts) / ACROSS, (b + lifts) / DEEP, (a + 1 - lifts) / ACROSS, (b + 1 - lifts) / DEEP);
      if (b === DEEP - 1) heads += d; else paper[cell.shade] += d;
    }
  }
  const line = blend("#5C6275", "#EBDDD6", soften(row.far * 1.7));
  const wide = n1(mix(3.4, 0.8, row.far));
  return (
    <>
      {paper.map((d, i) => d && <path key={i} d={d} fill={blend(["#FFFFFF", "#F4F1F0", "#D9D3DC"][i], HAZE, row.far * 0.5)} stroke={line} strokeWidth={wide} />)}
      {heads && <path d={heads} fill={blend(RED, "#F3CFC5", soften(row.far * 1.2))} stroke={line} strokeWidth={wide} />}
      {marks && <path d={marks} fill="none" stroke={blend("#A9B4C8", HAZE, row.far)} strokeWidth={n1(mix(6, 2, row.far))} />}
    </>
  );
});
SheetRow.displayName = "SheetRow";
/** The days that stay: a row of steps that lead to the flag, and the light on them. */
const WayRow: React.FC<{ land: Land; row: Row; lit: number; t: number }> = ({ land, row, lit, t }) => {
  const cell = row.cells.find((c) => c.isWay);
  if (!cell) return null;
  const glow = lit * (0.86 + 0.14 * Math.sin(t / 17 - row.share * 7));
  return (
    <>
      <path d={quadOn(land, cell, -0.08, -0.08, 1.08, 1.08)} fill={YELLOW} opacity={n2(0.55 * glow)} />
      <path d={quadOn(land, cell, 0, 0, 1, 1)} fill={blend(cell.shade === 2 ? "#E4DEE4" : "#FFFFFF", "#FFE08A", lit)} stroke={INK} strokeWidth={n1(mix(4.4, 2.6, row.share))} />
      <path d={quadOn(land, cell, 0, 0.76, 1, 1)} fill={blend(RED, YELLOW, lit)} stroke={INK} strokeWidth={n1(mix(3, 1.8, row.share))} />
      {row.way && lit > 0 && <><path d={row.way} fill={YELLOW} stroke={YELLOW} strokeWidth={n1(mix(20, 9, row.share))} opacity={n2(0.45 * glow)} /><path d={row.way} fill="#FFFFFF" stroke={YELLOW_D} strokeWidth={n1(mix(4, 2, row.share))} opacity={n2(glow)} /></>}
    </>
  );
};

/* ------------------------------------------------ the flag */
const WORD = ([["D", 0.47], ["E", 0.42], ["A", 0.47], ["D", 0.48], ["L", 0.41], ["I", 0.25], ["N", 0.5], ["E", 0.42]] as const).reduce<{ list: [string, number][]; at: number }>(({ list, at }, [c, w]) => ({ list: [...list, [c, at + w / 2]], at: at + w }), { list: [], at: 0 }).list;
/** Cloth held at the pole: waves run off to the free end and grow on the way. Unit: 100 = length of the pole; `up` 0 to 1 = hoisted. */
const Flag: React.FC<{ t: number; up: number; word?: boolean; line: number }> = ({ t, up, word = true, line }) => {
  const long = 104;
  const at = (u: number, v: number): P2 => [u * long * (0.93 + 0.02 * Math.sin(t / 19)), -99 + 43 * (1 - up) + v * 46 + (u ** 1.15) * (7.5 * Math.sin(u * 6.4 - t / 5.4) + 3 * Math.sin(u * 11 - t / 3.9 + 1)) + 5 * u * (1 - up)];
  const cols = range(17).map((i) => i / 16);
  const cloth = poly([...cols.map((u) => at(u, 0.0)), at(0.9, 0.5), ...[...cols].reverse().map((u) => at(u, 1))]);
  const slope = (u: number) => { const [a, b] = [at(u - 0.04, 0.5), at(u + 0.04, 0.5)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const folds = cols.slice(1, -2).map((u) => { const half = 0.033 * soften((slope(u) - 0.04) / 0.16); return poly([at(u - half, 0), at(u + half, 0), at(u + half, 1), at(u - half, 1)]); }).join("");
  return (
    <g strokeLinejoin="round">
      <path d="M0 0V-104" stroke={INK} strokeWidth={n1(5 + line * 2)} /><path d="M0 0V-104" stroke="#EEF2F8" strokeWidth="5" /><path d="M1.500 0V-104" stroke="#9AA3B2" strokeWidth="1.800" />
      <path d={cloth} fill={RED} stroke={INK} strokeWidth={n1(line * 1.9)} /><path d={folds} fill={RED_D} opacity="0.55" /><path d={cloth} fill="none" stroke={INK} strokeWidth={n1(line)} />
      {word && WORD.map(([c, place], i) => { const u = 0.065 + place * 0.235; const [x, y] = at(u, 0.5); return <text key={i} transform={`translate(${n2(x)} ${n2(y + 8.4)}) rotate(${n2((slope(u) * 180) / Math.PI)})`} fontFamily={FONT.display} fontWeight="700" fontSize="24" textAnchor="middle" fill="#FFFFFF">{c}</text>; })}
      <circle cy="-107" r="5.500" fill={YELLOW} stroke={INK} strokeWidth={n1(line)} />
    </g>
  );
};

/** Half sunk and a little askew; its hands run fast. Unit: 60 = radius of the case. */
const Clock: React.FC<{ x: number; y: number; k: number; t: number; see: number }> = ({ x, y, k, t, see }) => (see <= 0 ? null : (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(-13) scale(${n4(k)})`} opacity={n2(see)} strokeLinejoin="round">
    <path d="M-20 -62Q0 -84 20 -62" fill="none" stroke={INK} strokeWidth="9" />
    {[-1, 1].map((side) => <g key={side} transform={`rotate(${side * 36})`}><path d="M-19 -60A19 17 0 0 1 19 -60Z" fill={YELLOW} stroke={INK} strokeWidth="4.600" /><path d="M-11 -65Q-8 -71 0 -72" fill="none" stroke={YELLOW_L} strokeWidth="3.600" /></g>)}
    <circle r="60" fill={BLUE} stroke={INK} strokeWidth="5" /><path d="M31 -46A55.500 55.500 0 0 1 -31 46A62 62 0 0 0 31 -46Z" fill="#1554C0" /><circle r="46" fill="#FFFDF5" stroke={INK} strokeWidth="4" />
    <path d={range(12).map((i) => { const a = (i / 12) * 6.2832; const r = i % 3 ? 37 : 33; return open([[r * Math.sin(a), -r * Math.cos(a)], [41 * Math.sin(a), -41 * Math.cos(a)]]); }).join("")} stroke={INK} strokeWidth="4" />
    <path d="M0 6V-21" transform={`rotate(${n2(t * 0.16 + 140)})`} stroke={INK} strokeWidth="7" /><path d="M0 8V-33" transform={`rotate(${n2(t * 1.9)})`} stroke={RED} strokeWidth="4.600" /><circle r="5" fill={INK} />
  </g>
));

/* ------------------------------------------------ the page */
const farDunes = (W: number, y: number, high: number, seed: number) => curve(range(15).map((i): P2 => [-80 + (i / 14) * (W + 160), y - high * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.27 + seed))) * (0.7 + 0.3 * pick(i, `far${seed}`))])).concat(`L${W + 80} ${n1(y + 60)}L-80 ${n1(y + 60)}Z`);
export const SandScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen: strength, W, H } = useFx(props, 22);
  const id = `s${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const land = useMemo(() => landOf(page), [page]);
  const crests = useMemo(() => crestsOf(land), [land]);
  const { isShort, words } = page;
  const { view, flag, rows } = land;
  const back = useMemo(() => [farDunes(W, view.horizon + view.eye / 5.6, 74, 1), farDunes(W, view.horizon + view.eye / 5.4, 46, 4)], [W, view]);
  if (!isOn) return null;
  const come = soft(t, -8, 12);
  const [fx, fy] = seen(view, [flag.x, flag.y + 0.01, flag.z]);
  const long = isShort ? 200 : 176;
  const k = Math.min(long, fy - (isShort ? page.low + 8 : 128)) / 112;
  const up = settleIn(t - FLAG_UP, 44);
  const bits = bitsOf(land, t, isShort ? H + 80 : words.top - 58);
  const shine = soft(t, LIGHTS + STEP_LONG - 14, LIGHTS + STEP_LONG + 30);
  const wind = soft(t, 8, 40);
  const spray = range(isShort ? 130 : 170).map((i) => sprayAt(land, crests, t, i));
  const lines = range(isShort ? 6 : 8).map((i) => { // long threads of air
    const life = 88 + 30 * pick(i, "air");
    const p = (((t + life * pick(i, "airfrom")) % life) + life) % life / life;
    const y = mix(view.horizon + 6, isShort ? H - 90 : words.top - 46, (i + 0.5) / (isShort ? 6 : 8));
    const x = mix(-420, W + 120, p);
    return { d: open(range(13).map((j): P2 => [x + j * 27, y + 9 * Math.sin((x + j * 27) / 74 + i * 2) + 4 * Math.sin(x / 31 + j / 3)])), see: Math.sin(Math.PI * p) * 0.75 * wind };
  });
  const beads = range(5).map((i) => { // light that runs along the path for ever
    const p = ((t / 96 + i / 5) % 1);
    const z = mix(land.near + 0.1, flag.z, p);
    const x = land.wayX(z);
    const [sx, sy] = seen(view, [x, heightAt(x, z) + 0.05, z]);
    return { x: sx, y: sy, r: (isShort ? 10 : 8) / Math.sqrt(z), see: bump(p, 0, 1) * soft(t, LIGHTS + STEP_LONG * p, LIGHTS + STEP_LONG * p + 24) };
  });
  const fade = words.top - 118;
  // an old alarm clock comes out of the sand where the days have been
  const clockZ = isShort ? 1.35 : 2.75;
  const clock = isShort ? 74 : 40;
  const clockX = ((W * (isShort ? 0.86 : 0.2) - view.cx) * clockZ) / view.f;
  const [cx, cy] = seen(view, [clockX, heightAt(clockX, clockZ), clockZ]);
  const dig = isShort ? 122 : 82;
  const dug = settleIn(t - dig, 80);
  return (
    <Full opacity={strength * come}>
      <defs>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FBE5D2" stopOpacity="0" /><stop offset="1" stopColor="#FBE0C4" stopOpacity="0.95" /></linearGradient>
        <radialGradient id={`${id}l`}><stop offset="0" stopColor="#FFD766" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFE59A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient>
      </defs>
      <path d={box(-10, view.horizon - 70, W + 20, 150)} fill={`url(#${id}h)`} />
      <circle cx={n1(fx - (isShort ? 330 : 1010))} cy={n1(view.horizon + 12)} r={isShort ? 54 : 58} fill="#FFE3A0" stroke="#F4C56A" strokeWidth="4" />
      <path d={back[0]} fill="#F7E3D8" stroke="#E5C6B4" strokeWidth="3" /><path d={back[1]} fill="#F7DFC4" stroke="#E0BE97" strokeWidth="3" />
      {isShort && <path d={box(-10, view.horizon + 110, W + 20, H)} fill={TONES[0]} />}
      {rows.map((row, i) => {
        // on a wide page the land runs out softly above the words
        const fades = isShort ? 1 : 1 - soft(seen(view, [0, 0, row.z - land.size / 2])[1], fade, fade + 116);
        if (fades <= 0.01) return null;
        const lit = soft(t, LIGHTS + STEP_LONG * row.share, LIGHTS + STEP_LONG * row.share + 20);
        const moment = Math.min(row.last, Math.max(row.first - 1, t));
        return <g key={i} opacity={fades < 1 ? n2(fades) : undefined}><SandRow row={row} />{moment < row.last && <SheetRow land={land} row={row} t={moment} />}<WayRow land={land} row={row} lit={lit} t={t} />
          {Math.abs(row.z - clockZ) < land.size * 0.5 && <Clock x={cx} y={cy + mix(1.1, 0.4, dug) * clock} k={clock / 60} t={t} see={soft(t, dig - 4, dig + 10)} />}
          {Math.abs(row.z - flag.z) < land.size * 0.4 && (
            <>
              {shine > 0 && <circle cx={n1(fx)} cy={n1(fy - 40 * k)} r={n1((isShort ? 200 : 170) * mix(0.7, 1, shine))} fill={`url(#${id}l)`} opacity={n2(shine * (0.8 + 0.1 * Math.sin(t / 23)))} />}
              <ellipse cx={n1(fx + 20 * k)} cy={n1(fy + 2)} rx={n1(34 * k)} ry={n1(5 * k)} fill={INK} opacity="0.18" />
              <g transform={`translate(${n2(fx)} ${n2(fy + 2)}) scale(${n4(k)}) rotate(${n2(0.9 * Math.sin(t / 26))})`}><Flag t={t} up={up} line={3} /><path d="M-17 3Q-12 -9 0 -9Q12 -9 17 3Z" fill={TONES[1]} stroke={INK} strokeWidth="3" /></g>
            </>
          )}
        </g>;
      })}
      {beads.map(({ x, y, r, see }, i) => see > 0.02 && <circle key={i} cx={n1(x)} cy={n1(y)} r={n1(r)} fill="#FFFFFF" stroke={YELLOW_D} strokeWidth="2.600" opacity={n2(see)} />)}
      <path d={spray.map(({ x, y, s }) => (s > 0.4 && (isShort || y < fade + 40) ? oval(x, y, s * 0.72) : "")).join("")} fill="#D59E57" opacity={n2(0.85 * wind)} />
      {lines.map(({ d, see }, i) => <path key={i} d={d} fill="none" stroke="#FFFFFF" strokeWidth="4.500" opacity={n2(see)} />)}
      <path d={drawBits(bits, true)} fill="#C98F4A" /><path d={drawBits(bits, false, true)} fill="#FFFFFF" stroke="#C9B79F" strokeWidth="1" /><path d={drawBits(bits, false, false)} fill="#FFFFFF" stroke="#3A4358" strokeWidth="2" />
      {!isShort && <LowSand W={W} H={H} t={t} top={page.low} />}
    </Full>
  );
};
/** On a wide page a last low dune lies along the lower edge, in front of everything. */
const LowSand: React.FC<{ W: number; H: number; t: number; top: number }> = ({ W, H, t, top }) => {
  const high = Math.min(120, H - top - 16);
  const at = (x: number, k: number) => H - high * k * (0.42 + 0.4 * Math.abs(x / W - 0.5) * 2 + 0.16 * Math.sin(x / 210 + 1) + 0.05 * Math.sin(x / 77));
  const edge = range(41).map((i): P2 => { const x = -20 + (i / 40) * (W + 40); return [x, at(x, 1)]; });
  return (
    <>
      <path d={`${open(edge)}L${W + 20} ${H + 20}L-20 ${H + 20}Z`} fill={TONES[1]} stroke="#B97F45" strokeWidth="5" />
      <path d={`${open(edge.map(([x, y]) => [x, y + 16]))}L${W + 20} ${H + 20}L-20 ${H + 20}Z`} fill={TONES[0]} opacity="0.7" />
      <path d={range(26).map((i) => { const x = i * 78 + 40 * pick(i, "low"); const k = 0.25 + 0.5 * pick(i, "lowk"); return open(range(6).map((j): P2 => [x + j * 14, at(x + j * 14, k) + 2 * Math.sin(j * 1.4 + i)])); }).join("")} fill="none" stroke="#CF9A58" strokeWidth="3.400" />
      {range(9).map((i) => { // the days that landed here sink into the sand
        const life = 210;
        const p = (((t + life * pick(i, "lost")) % life) + life) % life / life;
        const x = mix(-60, W + 60, (i + 0.5) / 9) + 90 * p;
        return <path key={i} d={oval(x, at(x, 1) - 9 * Math.sin(Math.PI * p), 4.500)} fill="#C98F4A" opacity={n2(Math.sin(Math.PI * p))} />;
      })}
    </>
  );
};

/* ------------------------------------------------ round the object: a year of days in a half circle, one stays */
const LEAVES = 11;
const KEPT = 8;
const [R, LEAF_W, LEAF_H] = [116, 25, 28];
/** `tall` = height of the arc: it stays under the site name. */
const tallOf = (room = 30) => Math.min(R * 0.98, Math.max(80, 83 + room));
const leafAt = (i: number, t: number, tall: number) => { const a = Math.PI * (1.09 - (i / (LEAVES - 1)) * 1.18); return { x: 100 + R * Math.cos(a), y: 104 - tall * Math.sin(a) + 1.3 * Math.sin(t / 17 + i * 1.9), turn: 90 - (a * 180) / Math.PI + 2.4 * Math.sin(t / 23 + i) }; };
const goesAt = (i: number) => 30 + i * 9.5 + (i > KEPT ? -9.5 : 0);
const Leaf: React.FC<{ i: number; t: number; tall: number }> = ({ i, t, tall }) => {
  const { x, y, turn } = leafAt(i, t, tall);
  const come = settleIn(t + 6 - i * 1.6, 26);
  const isKept = i === KEPT;
  const gone = isKept ? -1 : t - goesAt(i);
  if (gone > 26) return null;
  const lit = isKept ? soft(t, LIGHTS + 34, LIGHTS + 64) : 0;
  const [w, h] = [LEAF_W, LEAF_H];
  const bits = gone > 0 ? range(20).filter((n) => gone < ((n % 4) / 4) * 13 + 9 * pick(n + i * 20, "leaf")) : [];
  const bit = (n: number) => box(-w / 2 + ((n % 4) * w) / 4, -h / 2 + (Math.floor(n / 4) * h) / 5, w / 4 + 0.2, h / 5 + 0.2);
  return (
    <g transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(turn)}) scale(${n4(mix(0.4, 1, come) * (1 + 0.24 * lit))})`} opacity={n2(soft(t, i * 1.6 - 8, i * 1.6 + 8))}>
      {gone <= 0 ? (
        <>
          <rect x={-w / 2 + 1.8} y={-h / 2 + 2.4} width={w} height={h} rx="3" fill={INK} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="3" fill={blend("#FFFFFF", "#FFF3C9", lit)} stroke={INK} strokeWidth="2.600" />
          <path d={`M${-w / 2} -5.500V${-h / 2 + 3}Q${-w / 2} ${-h / 2} ${-w / 2 + 3} ${-h / 2}H${w / 2 - 3}Q${w / 2} ${-h / 2} ${w / 2} ${-h / 2 + 3}V-5.500Z`} fill={isKept ? blend(RED, YELLOW, lit) : i % 3 ? RED : BLUE} stroke={INK} strokeWidth="2.200" /><path d="M-6 -16.500V-11M6 -16.500V-11" stroke={INK} strokeWidth="2.600" /><path d="M-7.500 1H7.500M-7.500 7H3" stroke="#A9B4C8" strokeWidth="2.600" />
        </>
      ) : <><path d={bits.map(bit).join("")} fill="#FFFFFF" stroke={INK} strokeWidth="1.300" /><path d={bits.filter((n) => n < 4).map(bit).join("")} fill={i % 3 ? RED : BLUE} /></>}
    </g>
  );
};
const LeafBits: React.FC<{ t: number; tall: number }> = ({ t, tall }) => {

  let [a, b] = ["", ""];
  range(LEAVES).forEach((i) => {
    if (i === KEPT) return;
    const from = goesAt(i);
    if (t < from || t > from + 82) return;
    const { x, y } = leafAt(i, from, tall);
    range(40).forEach((m) => {
      const n = m % 20;
      const age = t - from - ((n % 4) / 4) * 13 - 9 * pick(n + i * 20, "leaf") - (m > 19 ? 1.5 : 0);
      const life = 32 + 26 * pick(m + i * 40, "lifeo");
      if (age <= 0 || age >= life) return;
      const p = age / life;
      const [r1, r2] = [pick(m + i * 40, "o1"), pick(m + i * 40, "o2")];
      const run = age - 13 * (1 - Math.exp(-age / 13));
      const s = 3.1 * (1 - soften((p - 0.15) / 0.85) * 0.92);
      const [px, py] = [x - 9 + (n % 4) * 6 + run * (0.95 + 0.7 * r1), y - 11 + Math.floor(n / 4) * 5.5 - 9 * r2 * Math.sin(Math.PI * p) + 12 * p * p * r1 + 1.6 * Math.sin(age / 6 + r1 * 8)];
      const turn = r1 * 6 + age * 0.12;
      const [c, d] = [Math.cos(turn) * s * 0.75, Math.sin(turn) * s * 0.75];
      const q = `M${n2(px + c)} ${n2(py + d)}L${n2(px - d)} ${n2(py + c)}L${n2(px - c)} ${n2(py - d)}L${n2(px + d)} ${n2(py - c)}Z`;
      if (p > 0.42) b += q; else a += q;
    });
  });
  return <><path d={b} fill="#D59E57" /><path d={a} fill="#FFFFFF" stroke="#3A4358" strokeWidth="0.800" /></>;
};
export const SandLeaves: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen: strength } = useFx(props, 22);
  const id = `o${useId().replace(/\W/g, "")}`;
  if (!isOn) return null;
  const tall = tallOf(props.room);
  const kept = leafAt(KEPT, t, tall);
  const lit = soft(t, LIGHTS + 34, LIGHTS + 70);
  // the arc of light runs from the left foot of the object along the empty places to the day that stays
  const arc = clamp01((t - LIGHTS + 6) / 58);
  const arcLine = range(41).map((j): P2 => { const a = Math.PI * (1.09 - (j / 40) * soften(arc) * ((KEPT - 0.7) / (LEAVES - 1)) * 1.18); return [100 + R * Math.cos(a), 104 - tall * Math.sin(a)]; });
  return (
    <>
      <OnObject size={props.size} opacity={strength} isBehind>
        <defs><radialGradient id={id}><stop offset="0" stopColor="#FFD766" stopOpacity="0.95" /><stop offset="0.5" stopColor="#FFE59A" stopOpacity="0.45" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient></defs>
        {arc > 0 && <g fill="none"><path d={open(arcLine)} stroke={YELLOW} strokeWidth="9" opacity="0.3" /><path d={open(arcLine)} stroke={YELLOW} strokeWidth="3.600" strokeDasharray="0.1 9" strokeDashoffset={n2(-t * 0.12)} /></g>}
        {lit > 0 && <circle cx={n1(kept.x)} cy={n1(kept.y)} r="44" fill={`url(#${id})`} opacity={n2(lit * (0.85 + 0.1 * Math.sin(t / 21)))} />}
        {range(LEAVES).map((i) => <Leaf key={i} i={i} t={t} tall={tall} />)}
        <LeafBits t={t} tall={tall} />
      </OnObject>
      {lit > 0 && <OnObject size={props.size} opacity={strength}><g transform={`translate(${n2(kept.x + 7)} ${n2(kept.y - 8)}) rotate(14) scale(${n4(0.27 * settleIn(t - LIGHTS - 34, 40))})`}><Flag t={t} up={1} word={false} line={7} /></g></OnObject>}
    </>
  );
};
