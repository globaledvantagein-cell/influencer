import React, { useId } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { bandOf, beats, dripsOf, fillOf, type Glass, glassOf, type Jet, jetPath, splashOf } from "./pack26Flow";
import { box, type Dot, n1, onWay, open, oval, plain, poly, type Sheet, sheetOf, turnsOf, wayOf } from "./pack26Page";
import { hump, slide, soft, softStart } from "./packTiming";

/**
 * `bruttoNetto`: the pay as liquid gold in a glass laboratory. It runs out of the big separating funnel BRUTTO into a tube with
 * five taps, each fills the glass of one contribution; the rest runs through a glass coil into NETTO, and from there it
 * climbs up the edge of the page and closes to a ring round the object. The glasses all have other shapes on purpose:
 * nobody can read a share off them. Times are ticks after the start, y = 0 is the bench.
 */
const GOLD = { deep: "#B26A08", dark: "#D98C0C", body: "#F5B21F", light: "#FFD65C", pale: "#FFF1B0" };
const GLASS = { edge: "#24375E", fill: "#E4F0FB", light: "#FFFFFF" };
const OPENS = 9; // the big tap turns
const PIPE = -192; // middle of the tube
const TAPS = ["Steuer", "Rente", "Kranken", "Pflege", "Arbeitslos."];
export const CLIMB = { from: 90, until: 148, ring: 121, round: 40 }; // the gold leaves NETTO, reaches the object, closes the ring

const BRUTTO = glassOf([[20, -486], [21, -470], [38, -458], [92, -446], [126, -412], [124, -376], [88, -344], [44, -322], [17, -304], [13, -290]]);
const NETTO = glassOf([[146, -214], [140, -206], [139, -150], [141, -70], [138, -22], [120, -5], [100, 0]]);
const SMALL: Glass[] = [
  glassOf([[19, -122], [16, -114], [16, -88], [30, -58], [50, -14], [46, -2], [38, 0]]), // Erlenmeyer flask
  glassOf([[42, -112], [39, -106], [39, -50], [39, -10], [34, 0], [30, 0]]), // beaker
  glassOf([[18, -124], [15, -116], [15, -96], [36, -76], [47, -46], [37, -14], [22, -3], [20, 0]]), // round flask
  glassOf([[26, -120], [23, -114], [24, -92], [40, -78], [42, -40], [42, -8], [36, 0]]), // bottle
  glassOf([[40, -110], [38, -104], [30, -76], [40, -46], [46, -20], [36, -3], [30, 0]]), // tulip
];
const FULL = [-50, -58, -44, -62, -48]; // how high they stand in the end

const plan = (sheet: Sheet) => {
  const { isShort, W, H, words, near } = sheet;
  const bench = isShort ? H - 44 : words.top - 22;
  const s = Math.min(isShort ? 1 : 1.04, (bench - (isShort ? near : 26)) / 492);
  const wide = W / s;
  const taps = range(5).map((i) => (isShort ? 84 + i * 121 : 92 + i * 128));
  const netto = isShort ? wide - 176 : wide - 330;
  const brutto = isShort ? 146 : 156;
  const coil = netto - (isShort ? 188 : 214);
  const r = 46;
  const base = -258;
  const rise = coil - 62; // here the tube goes up to the coil
  const spiral = range(49).map((i): Dot => { const a = (i / 24) * Math.PI * 2; return [coil + (i / 48) * 66 + Math.sin(a) * r, base - r + Math.cos(a) * r]; });
  const way = wayOf([[brutto, PIPE], [rise - 90, PIPE], [rise - 34, PIPE - 3], [rise, PIPE - 30], [rise + 32, base - 2], ...spiral, [netto - 40, base], [netto - 14, base + 5], [netto - 2, base + 24], [netto, base + 34]], 4);
  const back = wayOf([[brutto, PIPE], [40, PIPE]], 6);
  // the front of the liquid: how far it is at `t`
  const [starts, arrives] = [24, 60];
  const gone = (t: number) => softStart(t - starts, 14) * (way.long / (arrives - starts - 7));
  const whenAt = (d: number) => { let [low, high] = [starts, arrives + 30]; for (let i = 0; i < 24; i++) { const m = (low + high) / 2; if (gone(m) < d) low = m; else high = m; } return high; };
  const jets = taps.map((x, i): Jet => ({ x: 0, from: PIPE + 34, to: FULL[i], v0: 2.6, wide: 13, start: whenAt(Math.abs(x - brutto)) + 1, end: 128 + i * 9, seed: i * 2.1 }));
  const main: Jet = { x: 0, from: base + 36, to: -110, v0: 3, wide: 21, start: whenAt(way.long), end: 170, seed: 5 };
  const inlet: Jet = { x: 0, from: -276, to: -236, v0: 3, wide: 20, start: OPENS + 7, end: 166, seed: 3 };
  return { bench, s, wide, taps, netto, brutto, way, back, gone, jets, main, inlet, rise, coil, base };
};
type Plan = ReturnType<typeof plan>;
const cache = new Map<string, Plan>();
/** Worked out once for a page: all pictures of a scene share it. */
const planOf = (sheet: Sheet) => { const key = JSON.stringify([sheet.W, sheet.H, sheet.words, sheet.object]); const old = cache.get(key); if (old) return old; const now = plan(sheet); cache.set(key, now); return now; };

const GoldDefs: React.FC<{ id: string }> = ({ id }) => (
  <>
    <linearGradient id={`${id}liquid`} x2="0" y2="1"><stop offset="0" stopColor={GOLD.light} /><stop offset="0.35" stopColor={GOLD.body} /><stop offset="1" stopColor={GOLD.dark} /></linearGradient>
    <linearGradient id={`${id}face`}><stop offset="0" stopColor={GOLD.light} /><stop offset="0.3" stopColor={GOLD.pale} /><stop offset="0.7" stopColor={GOLD.light} /><stop offset="1" stopColor={GOLD.body} /></linearGradient>
  </>
);

/** One glass with its liquid: back of the mouth, liquid, light that the glass bends, front. */
const Vessel: React.FC<{ id: string; glass: Glass; x: number; level: number; t: number; power: number; seed: number; rings?: number[]; filled: number; isBig?: boolean; extra?: React.ReactNode; children?: React.ReactNode }> = ({ id, glass, x, level, t, power, seed, rings, filled, isBig, extra, children }) => {
  const { body, face, line, w, deep } = fillOf(glass, level, t, power, 0, seed, rings);
  const rim = glass.mouth;
  const floor = glass.side[glass.side.length - 1][1];
  const [a, b] = [glass.half(level + (floor - level) * 0.3), glass.half(level + (floor - level) * 0.75)];
  return (
    <g transform={`translate(${n1(x)} 0)`}>
      <clipPath id={id}><path d={glass.path} /></clipPath>
      <path d={glass.path} fill={GLASS.fill} opacity="0.62" />
      <path d={oval(0, glass.top, rim, rim * 0.15)} fill="#F7FBFF" opacity="0.9" />
      {filled > 0.01 && (
        <g clipPath={`url(#${id})`} opacity={filled.toFixed(3)}>
          <path d={body} fill={`url(#${id.slice(0, id.indexOf("-"))}liquid)`} />
          {/* a glass full of liquid is a lens: the light comes out on the far side of where it went in */}
          <path d={`M${n1(b * 0.92)} ${n1(floor - 8)}Q${n1(a * 0.98)} ${n1((level + floor) / 2)} ${n1(a * 0.9)} ${n1(level + deep + 10)}Q${n1(a * 0.62)} ${n1((level + floor) / 2)} ${n1(b * 0.3)} ${n1(floor - 7)}Z`} fill={GOLD.light} opacity="0.75" />
          <path d={`M${n1(-b)} ${n1(floor + 4)}L${n1(-a - 4)} ${n1(level + deep)}Q${n1(-a * 0.8)} ${n1((level + floor) / 2)} ${n1(-b * 0.55)} ${n1(floor + 4)}Z`} fill={GOLD.deep} opacity="0.4" />
          {extra}
          <path d={face} fill={`url(#${id.slice(0, id.indexOf("-"))}face)`} stroke={GOLD.deep} strokeWidth={isBig ? 2.6 : 2} />
          <path d={line} fill="none" stroke={GOLD.pale} strokeWidth={isBig ? 3 : 2} transform="translate(0 3)" opacity="0.8" />
          <path d={oval(-w * 0.35, level - deep * 0.25, w * 0.26, deep * 0.3)} fill="#FFFFFF" opacity="0.55" />
        </g>
      )}
      {children}
      <path d={glass.path} fill="none" stroke={INK} strokeWidth={isBig ? 6 : 5} />
      <path d={oval(0, glass.top, rim, rim * 0.15)} fill="none" stroke={INK} strokeWidth={isBig ? 4.5 : 3.6} />
      <path d={open(glass.side.filter(([, y]) => y > glass.top + 12 && y < floor - 10).map(([hx, y]): Dot => [-hx + (isBig ? 11 : 8), y]))} fill="none" stroke={GLASS.light} strokeWidth={isBig ? 7 : 4.5} opacity="0.9" />
      <path d={open(glass.side.filter(([, y]) => y > mix(glass.top, floor, 0.35) && y < mix(glass.top, floor, 0.62)).map(([hx, y]): Dot => [hx - (isBig ? 11 : 8), y]))} fill="none" stroke={GLASS.light} strokeWidth={isBig ? 5 : 3.4} opacity="0.7" />
    </g>
  );
};

/** The heap of foam where a jet goes in: it hides the end of the jet. */
const boil = (x: number, y: number, r: number) => (r < 0.5 ? "" : oval(x, y + r * 0.08, r, r * 0.3) + oval(x - r * 0.5, y - r * 0.08, r * 0.36, r * 0.24) + oval(x + r * 0.46, y - r * 0.1, r * 0.4, r * 0.26));
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none", fill: INK } as const;
/** Enamel plate with a word, a screw on each side. */
const Plate: React.FC<{ x: number; y: number; wide: number; high: number; size: number; text: string; fill?: string }> = ({ x, y, wide, high, size, text, fill = "#FFFFFF" }) => (
  <g transform={`translate(${n1(x)} ${n1(y)})`}>
    <rect x={-wide / 2} y={-high / 2 + 4} width={wide} height={high} rx={high * 0.24} fill={INK} opacity="0.35" />
    <rect x={-wide / 2} y={-high / 2} width={wide} height={high} rx={high * 0.24} fill={fill} stroke={INK} strokeWidth={size > 30 ? 4.5 : 3.4} />
    <text y={size * 0.345} fontSize={size} letterSpacing={size > 30 ? 2 : 0} {...LETTERS}>{text}</text>
  </g>
);

/** The tube: ink, glass, liquid up to its front, light on the glass, air bubbles that run along with the flow. */
const Tube: React.FC<{ dots: readonly Dot[]; from: number; front: number; t: number; run: number; thin: number }> = ({ dots, from, front, t, run, thin }) => {
  const d = open(dots);
  const seen = Math.max(0, front - from);
  return (
    <g fill="none" strokeLinecap="butt">
      <path d={d} stroke={INK} strokeWidth="35" /><path d={d} stroke={GLASS.fill} strokeWidth="26" />
      {seen > 0 && <><path d={d} stroke={GOLD.dark} strokeWidth={n1(23 * thin)} strokeDasharray={`${n1(seen)} 9999`} /><path d={d} stroke={GOLD.body} strokeWidth={n1(16 * thin)} strokeDasharray={`${n1(Math.max(0, seen - 3))} 9999`} />
        <path d={d} stroke={GOLD.light} strokeWidth={n1(9 * thin)} strokeLinecap="round" strokeDasharray="34 58 12 70" strokeDashoffset={n1(from - run)} opacity={n1(soft(seen, 60, 300) * 0.9)} /></>}
      <path d={d} stroke="#FFFFFF" strokeWidth="4.500" opacity="0.85" transform="translate(-2 -7)" strokeDasharray="150 26 40 34" strokeDashoffset={n1(from + t * 0)} />
    </g>
  );
};

const Tap: React.FC<{ x: number; y: number; open: number; size?: number }> = ({ x, y, open: turned, size = 1 }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${size})`} stroke={INK}>
    <path d="M-9 -20H9V24L5 32H-5L-9 24Z" fill="#E4F0FB" strokeWidth="4" /><path d="M-13 -11H13V11H-13Z" fill="#E9B23B" strokeWidth="4" /><path d="M-10 -7H10" stroke="#FFF1B0" strokeWidth="3" />
    {/* the handle: across = closed, along = open; seen from the side it gets short while it turns */}
    <g transform={`rotate(${n1(turned * 90)})`}><path d="M-24 -5.500H24Q29 0 24 5.500H-24Q-29 0 -24 -5.500Z" fill="#D93025" strokeWidth="3.600" /><path d="M-19 -1.800H12" stroke="#FFA79E" strokeWidth="2.600" /></g>
    <circle r="4.500" fill="#FFF1B0" strokeWidth="2.600" />
  </g>
);

/** Iron stand of a laboratory: foot, rod, clamp to the glass. */
const Stand: React.FC<{ x: number; high: number; arm: number; at: number; ring?: number }> = ({ x, high, arm, at, ring }) => (
  <g stroke={INK} strokeLinejoin="round">
    <path d={box(x - 5, -high, 10, high)} fill="#8E9BB5" strokeWidth="3.600" /><path d={`M${n1(x - 1.6)} ${-high + 6}V-14`} stroke="#DDE5F2" strokeWidth="2.400" />
    <path d={`M${x - 46} 0L${x - 38} -13H${x + 38}L${x + 46} 0Z`} fill="#4D5B7C" strokeWidth="4" />
    <path d={`M${n1(x)} ${at}H${n1(x + arm)}`} strokeWidth="13" /><path d={`M${n1(x)} ${at}H${n1(x + arm)}`} stroke="#A9B6CE" strokeWidth="6" />
    {ring && <path d={oval(x + arm + Math.sign(arm) * ring, at, ring, ring * 0.2)} fill="none" strokeWidth="9" />}
    <path d={box(x - 12, at - 12, 24, 24)} fill="#5E6E92" strokeWidth="3.600" /><circle cx={x} cy={at} r="4" fill="#E9B23B" strokeWidth="2.400" />
  </g>
);

/** The far wall of the laboratory: a rack with glassware, only as pale shapes. */
const FarWall: React.FC<{ wide: number; top: number; from: number; to: number }> = ({ from, to, top }) => {
  const count = Math.max(1, Math.round((to - from) / 86));
  const step = (to - from) / count;
  const shelf = top + 118;
  return (
    <g fill="#CFCBEA" opacity="0.62">
      <path d={box(from - 24, shelf, to - from + 48, 9) + range(2).map((i) => box(mix(from, to, i) - 6, shelf + 9, 12, 26)).join("")} />
      <path d={range(count).map((i) => {
        const [x, h] = [from + (i + 0.5) * step, mix(58, 98, pick(i, "nwh"))];
        const y = shelf;
        return [`M${n1(x - 9)} ${n1(y - h)}h18v${n1(h * 0.4)}l22 ${n1(h * 0.6)}h-62l22 ${n1(-h * 0.6)}Z`, `${oval(x, y - 28, 27)}${box(x - 8, y - h, 16, h - 46)}${box(x - 14, y - 6, 28, 6)}`, box(x - 24, y - h * 0.8, 48, h * 0.8), `${box(x - 20, y - h * 0.62, 40, h * 0.62)}${box(x - 8, y - h * 0.86, 16, h * 0.3)}`][i % 4];
      }).join("")} />
    </g>
  );
};

/** Way of the gold from NETTO past the words to the right end of the ring, in pixels of the page. */
const climbOf = (sheet: Sheet, { bench, s, netto }: Plan, level: number) => {
  const [x0, y0] = [(netto + 74) * s, bench + (level + 10) * s];
  const [rx, ry] = [sheet.x(RING.x + RING.rx * RING.cos), sheet.y(RING.y + RING.rx * RING.sin)];
  const peak = Math.min(428 * s, bench - 158); // below the name of the site
  if (!sheet.isShort) return wayOf([[x0, y0], [x0 + 10, bench - 262 * s], [x0 - 30, bench - peak * 0.89], [mix(x0, rx, 0.4), bench - peak], [mix(x0, rx, 0.72), bench - peak * 0.9], [rx + 92, ry - 70], [rx + 74, ry + 18], [rx + 34, ry + 48], [rx + 6, ry + 26], [rx, ry]], 10);
  const edge = Math.min(sheet.W - 24, Math.max(sheet.words.right + 26, sheet.W - 70));
  return wayOf([[x0, y0], [x0 + 6, y0 - 60], [mix(x0, edge, 0.5), y0 - 130], [edge - 6, sheet.near + 40], [edge, sheet.words.bottom - 60], [edge - 2, (sheet.words.top + sheet.words.bottom) / 2], [edge, sheet.words.top + 10], [mix(edge, rx, 0.12), mix(sheet.words.top, ry, 0.42)], [mix(edge, rx, 0.5), mix(sheet.words.top, ry, 0.68)], [mix(edge, rx, 0.86), mix(sheet.words.top, ry, 0.82)], [rx, ry]], 10);
};
/** The gold that flies free from NETTO to the object: it gets thinner where it is fast. */
const Climb: React.FC<{ id: string; sheet: Sheet; lab: Plan; t: number; level: number }> = ({ id, sheet, lab, t, level }) => {
  if (t < CLIMB.from || t > CLIMB.until + 44) return null;
  const way = climbOf(sheet, lab, level);
  const pace = (from: number) => (softStart(t - from, 12) * way.long) / (CLIMB.ring - CLIMB.from - 6);
  const [head, tail] = [Math.min(way.long, pace(CLIMB.from)), pace(CLIMB.until)];
  if (head - tail < 4 || tail >= way.long) return null;
  const n = 46;
  const lastHalf = RING_HALF(0, t) * sheet.k;
  const points = range(n + 1).map((i) => {
    const d = mix(tail, head, i / n);
    const ends = Math.sqrt(Math.min(1, (d - tail) / 70 + (1 - soft(tail, 0, 90)))) * Math.sqrt(Math.min(1, (head - d) / 50 + Math.max(0, pace(CLIMB.from) - way.long) / 60));
    const wide = sheet.isShort ? 12 : 13;
    const thick = mix(wide + 34 * Math.exp(-d / 42), lastHalf, soft(d, way.long - 160, way.long)) * (1 + 0.2 * Math.sin(d * 0.021 - t * 0.33) * soft(d, 40, 160) * (1 - soft(d, way.long - 140, way.long)));
    return { ...onWay(way, d), h: Math.max(0.2, thick * ends) };
  });
  const { body, edges, light, shade } = bandOf(points);
  const drops = range(9).map((i) => { const d = head - 40 - i * 96 - pick(i, "ncd") * 40; if (d < tail + 30 || d < 60 || d > way.long - 60) return ""; const q = onWay(way, d); const out = Math.sin(t * 0.06 + i * 2) * 5 + (i % 2 ? 22 : -20); return oval(q.x - q.dy * out, q.y + q.dx * out, mix(3, 6, pick(i, "ncr")) * soft(d, 60, 160) * (1 - soft(d, way.long - 160, way.long - 60)) * soft(d - tail, 30, 120)); }).join("");
  return (
    <g>
      <path d={body} fill={GOLD.body} stroke={INK} strokeWidth="9" /><path d={body} fill={GOLD.body} />
      <path d={shade} fill="none" stroke={GOLD.dark} strokeWidth="7" /><path d={light} fill="none" stroke={GOLD.pale} strokeWidth="4.500" /><path d={edges} fill="none" stroke={INK} strokeWidth="1" opacity="0" />
      <path d={drops} fill={GOLD.light} stroke={INK} strokeWidth="3.400" id={`${id}drops`} />
    </g>
  );
};

export const BruttoNetto: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plain(useId());
  if (!isOn) return null;
  const sheet = sheetOf(props.zone, W, H);
  const lab = planOf(sheet);
  const { bench, s, wide, taps, netto, brutto, way, back, gone, jets, main, inlet, rise, coil } = lab;
  const come = (from: number) => 1 - soft(t, from, from + 20);
  const front = gone(t);
  const run = softStart(t - 24, 14) * 9 - softStart(t - 168, 30) * 8.4; // the flow gets slow when BRUTTO is nearly empty
  const thin = 1 - 0.42 * soft(t, 172, 240);
  const nettoLevel = slide(t, main.start + 6, main.start + 86, -8, -152) + 8 * soft(t, CLIMB.from + 6, CLIMB.until + 10);
  const nettoPower = beats(main, t);
  const bruttoLevel = slide(t, OPENS + 4, 176, -438, -334);
  const tapOpen = soft(t, OPENS - 4, OPENS + 12) * (1 - soft(t, 160, 176));
  const pour = splashOf(0, nettoLevel, 134, -nettoLevel, t, main.start + 16, 176, 1);
  const mainJet = { ...main, to: nettoLevel + 3 };
  const last = dripsOf(0, main.from, nettoLevel + 4, t, 196, 74, 9);
  const climbing = hump(t - CLIMB.from + 4, CLIMB.until - CLIMB.from + 30);
  const cut = way.dots.findIndex(([x]) => x >= coil - 6);
  const half = way.dots.findIndex(([x], i) => i > cut + 20 && x >= coil + 28 && way.dots[i][1] > -300);
  const parts = [[0, cut + 1], [cut, half + 1], [half, way.dots.length]].map(([a, b]) => ({ dots: way.dots.slice(a, b), from: way.at[a] }));
  const lightOn = soft(t, 60, 120);
  return (
    <Full opacity={seen}>
      <defs><GoldDefs id={id} /><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFD75E" stopOpacity="0.6" /><stop offset="1" stopColor="#FFD75E" stopOpacity="0" /></radialGradient></defs>
      <g transform={`translate(0 ${n1(bench)}) scale(${n1(s)})`}>
        <g transform={`translate(0 ${n1(come(0) * 60)})`} opacity={(1 - come(0)).toFixed(3)}><FarWall wide={wide} top={-452} from={brutto + 196} to={sheet.isShort ? coil - 40 : sheet.object.x / s - 40} />{!sheet.isShort && <FarWall wide={wide} top={-404} from={(sheet.object.x + sheet.object.size) / s + 200} to={wide - 200} />}</g>
        {/* bench with a tiled front, light of the gold on its top */}
        <g transform={`translate(0 ${n1(come(-6) * 60)})`}>
          <path d={box(-60, -13, wide + 120, 30)} fill="#EADFD0" /><path d={box(-60, 17, wide + 120, sheet.isShort ? 90 : 9)} fill="#8C7A68" />
          <path d={range(16).map((i) => { const x = mix(-40, wide, pick(i, "nbx")); return `M${n1(x)} ${n1(mix(-8, 12, pick(i, "nby")))}h${n1(mix(20, 90, pick(i, "nbw")))}`; }).join("")} stroke="#CDBBA5" strokeWidth="2.600" />
          <path d={`M-60 -13H${n1(wide + 60)}M-60 17H${n1(wide + 60)}`} stroke={INK} strokeWidth="4" /><path d={`M-60 -9.500H${n1(wide + 60)}`} stroke="#FFFFFF" strokeWidth="3" />
          <path d={taps.map((x) => oval(x + 14, 2, 54, 7)).join("") + oval(netto + 24, 3, 158, 10)} fill={INK} opacity="0.2" />
          <path d={taps.map((x) => oval(x + 34, 4, 30, 4)).join("") + oval(netto + 74, 6, 76, 5)} fill="#FFD75E" opacity={n1(lightOn * 0.85)} />
        </g>
        <g transform={`translate(0 ${n1(come(2) * 70)})`} opacity={(1 - come(2)).toFixed(3)}>
          <Stand x={26} high={476} arm={brutto - 26 - 70} at={-352} ring={66} />
          <Stand x={rise - 12} high={330} arm={14} at={-222} />
          {!sheet.isShort && <Stand x={brutto + 620} high={250} arm={12} at={PIPE} />}
        </g>
        <path d={oval(netto, nettoLevel / 2 - 10, 230, 170)} fill={`url(#${id}glow)`} opacity={n1(lightOn * (0.85 + 0.15 * Math.sin(t * 0.05)))} />
        <g transform={`translate(0 ${n1(come(4) * 70)})`} opacity={(1 - come(4)).toFixed(3)}>
          <Tube dots={back.dots} from={0} front={front} t={t} run={run} thin={thin} />
          {parts.map((part) => <Tube key={part.from} {...part} front={front} t={t} run={run} thin={thin} />)}
          <path d={box(34, PIPE - 20, 14, 40)} fill="#E0745F" stroke={INK} strokeWidth="4" />
          {/* the small funnel that takes what comes out of BRUTTO */}
          <path d={`M${brutto - 44} -246L${brutto - 13} ${PIPE - 26}V${PIPE - 12}H${brutto + 13}V${PIPE - 26}L${brutto + 44} -246Z`} fill={GLASS.fill} stroke={INK} strokeWidth="5" />
          {t > 24 && <path d={poly([[brutto - 34 * thin, -240 + (1 - thin) * 24], [brutto - 9, PIPE - 26], [brutto - 9, PIPE - 8], [brutto + 9, PIPE - 8], [brutto + 9, PIPE - 26], [brutto + 34 * thin, -240 + (1 - thin) * 24]])} fill={GOLD.body} opacity={n1(soft(t, 24, 34))} />}
          <path d={oval(brutto, -246, 44, 7)} fill={t > 27 ? GOLD.light : "#F7FBFF"} stroke={INK} strokeWidth="3.600" />
        </g>
        <path d={jetPath({ ...inlet, x: brutto }, t)} fill={GOLD.body} stroke={INK} strokeWidth="3.600" />
        <g transform={`translate(0 ${n1(come(6) * 80)})`} opacity={(1 - come(6)).toFixed(3)}>
          <Tap x={brutto} y={-300} open={tapOpen} size={1.05} />
          <Vessel id={`${id}-b`} glass={BRUTTO} x={brutto} level={bruttoLevel} t={t} power={0.35 * tapOpen + 0.3 * (1 - soft(t, 10, 50))} seed={1} filled={1} isBig
            extra={<path d={turnsOf(t, OPENS, 7, 60, 170).map(({ i, age }) => { const k = age / 60; const y = mix(-318, bruttoLevel + 8, k * k * (3 - 2 * k)); const x = mix(-1, 1, pick(i, "nbb")) * 60 * k; return oval(x, y, mix(3, 8, pick(i, "nbr")) * soft(age, 0, 10) * (1 - soft(age, 50, 60))); }).join("")} fill={GOLD.pale} stroke={GOLD.dark} strokeWidth="2" opacity="0.9" />}>
            <path d="M-17 -500H17L14 -478H-14Z" fill="#C98B52" stroke={INK} strokeWidth="4" /><path d="M-9 -495H4" stroke="#F0C595" strokeWidth="3.600" />
          </Vessel>
          <Plate x={brutto} y={-402} wide={158} high={56} size={49} text="BRUTTO" />
        </g>
        {taps.map((x, i) => {
          const jet = jets[i];
          const level = slide(t, jet.start + 5, jet.start + 74, -5, FULL[i]);
          const drip = dripsOf(0, jet.from, level + 2, t, jet.end + 26, 88 + i * 7, 6);
          const splash = splashOf(0, level, SMALL[i].half(level), -level, t, jet.start + 14, jet.end + 6, 0.55);
          return (
            <g key={x}>
              <g transform={`translate(0 ${n1(come(6 + i * 2) * 70)})`} opacity={(1 - come(6 + i * 2)).toFixed(3)}>
                <Tap x={x} y={PIPE + 10} open={soft(t, jet.start - 14, jet.start) * (1 - soft(t, jet.end - 8, jet.end + 8))} size={0.76} />
                <Vessel id={`${id}-s${i}`} glass={SMALL[i]} x={x} level={level} t={t} power={beats(jet, t)} seed={i + 2} rings={drip.rings} filled={soft(t, jet.start + 5, jet.start + 14)}
                  extra={<path d={splash.air} fill={GOLD.pale} opacity="0.8" />}>
                  <path d={jetPath({ ...jet, to: level + 2 }, t) + drip.drops} fill={GOLD.body} stroke={INK} strokeWidth="2.600" /><path d={jetPath({ ...jet, wide: 4, x: -2, to: level + 1 }, t)} fill={GOLD.pale} />
                  <g clipPath={`url(#${id}-s${i})`}><path d={boil(0, level, 13 * beats(jet, t))} fill={GOLD.light} /><path d={splash.drops + splash.foam} fill={GOLD.pale} stroke={GOLD.deep} strokeWidth="1.800" /></g>
                </Vessel>
              </g>
              <g opacity={(1 - come(8 + i * 2)).toFixed(3)}><Plate x={x} y={-24} wide={i === 4 ? 117 : 102} high={36} size={i === 4 ? 28 : 30} text={TAPS[i]} /></g>
            </g>
          );
        })}
        <g transform={`scale(${n1(1 / s)}) translate(0 ${n1(-bench)})`}><Climb id={id} sheet={sheet} lab={lab} t={t} level={nettoLevel} /></g>
        <g transform={`translate(0 ${n1(come(8) * 70)})`} opacity={(1 - come(8)).toFixed(3)}>
          <Vessel id={`${id}-n`} glass={NETTO} x={netto} level={nettoLevel} t={t} power={nettoPower + climbing * 0.35} seed={7} rings={last.rings} filled={soft(t, main.start + 6, main.start + 18)} isBig
            extra={<path d={pour.air} fill={GOLD.pale} stroke={GOLD.dark} strokeWidth="1.600" opacity="0.85" />}>
            <path d={jetPath(mainJet, t) + last.drops} fill={GOLD.body} stroke={INK} strokeWidth="3.600" /><path d={jetPath({ ...mainJet, wide: 6, x: -3 }, t)} fill={GOLD.pale} />
            <path d={boil(0, nettoLevel, 30 * beats(mainJet, t))} fill={GOLD.light} /><path d={boil(0, nettoLevel - 3, 19 * beats(mainJet, t))} fill={GOLD.pale} />
            <path d={pour.foam + pour.drops} fill={GOLD.pale} stroke={GOLD.deep} strokeWidth="2.200" />
          </Vessel>
          <Plate x={netto} y={-62} wide={176} high={66} size={60} text="NETTO" fill="#FFC53D" />
        </g>
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ the ring round the object, in units of its board */
const TILT = -7 * (Math.PI / 180);
const RING = { x: 100, y: 124, rx: 117, ry: 27, cos: Math.cos(TILT), sin: Math.sin(TILT) };
/** Half the thickness of the ring at the angle `a` (0 = right end, a quarter = behind the object). */
const RING_HALF = (a: number, t: number) => 5 * (1 - 0.3 * Math.sin(a)) * (1 + 0.17 * Math.sin(3 * a - t * 0.1) + 0.11 * Math.sin(5 * a - t * 0.067 + 1));
const onRing = (a: number, out = 1, up = 0) => { const [u, v] = [Math.cos(a) * RING.rx * out, -Math.sin(a) * RING.ry * out - up]; return { x: RING.x + u * RING.cos - v * RING.sin, y: RING.y + u * RING.sin + v * RING.cos }; };
const ringPiece = (from: number, to: number, head: number, tail: number, t: number) => {
  const [a, b] = [Math.max(from, tail), Math.min(to, head)];
  if (b - a < 0.02) return null;
  const n = Math.max(6, Math.round((b - a) * 11));
  return bandOf(range(n + 1).map((i) => {
    const q = mix(a, b, i / n);
    const [p0, p1] = [onRing(q - 0.02), onRing(q + 0.02)];
    const l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    const ends = Math.sqrt(Math.min(1, (head - q) / 0.22));
    return { ...onRing(q), dx: (p1.x - p0.x) / l, dy: (p1.y - p0.y) / l, h: Math.max(0.05, RING_HALF(q, t) * ends) };
  }));
};
export const BruttoNettoRing: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  if (!isOn || t < CLIMB.ring) return null;
  const whole = Math.PI * 2;
  const head = Math.min(whole + 0.4, ((t - CLIMB.ring) / CLIMB.round) * whole);
  const isClosed = head >= whole + 0.4;
  const layer = (isFront: boolean) => {
    const [from, to] = isFront ? [Math.PI, whole] : [0, Math.PI];
    const band = ringPiece(from, to, isClosed ? 99 : head, -1, t);
    const inside = (a: number) => (Math.sin(a) < 0) === isFront;
    const turn = t * 0.021;
    const lights = range(7).map((i) => { const a0 = (i * 0.9 + turn * 1.4 + pick(i, "nrl") * 0.5) % whole; if (!inside(a0) || a0 > head) return ""; const near = Math.abs(Math.sin(a0)); const long = 0.16 * near; return open(range(6).map((j): Dot => { const a = a0 + (j / 5 - 0.5) * 2 * long; const q = onRing(a, 1, RING_HALF(a, t) * 0.42); return [q.x, q.y]; })); }).join("");
    const drops = range(12).map((i) => { const a = (i * 0.5236 * 1.04 + turn * mix(0.8, 1.5, pick(i, "nrs"))) % whole; if (!inside(a)) return ""; const q = onRing(a, mix(1.07, 1.2, pick(i, "nro")), Math.sin(t * 0.05 + i * 2) * 5 + mix(-6, 9, pick(i, "nru"))); return oval(q.x, q.y, mix(1.3, 2.9, pick(i, "nrr")) * (1 - 0.3 * Math.sin(a)) * soft(t, CLIMB.ring + 26 + i * 2, CLIMB.ring + 50 + i * 2)); }).join("");
    return (
      <>
        {band && <><path d={band.body} fill={GOLD.body} /><path d={band.shade} fill="none" stroke={GOLD.dark} strokeWidth={isFront ? 3.4 : 2.4} /><path d={band.light} fill="none" stroke={GOLD.light} strokeWidth={isFront ? 3 : 2} /><path d={band.edges} fill="none" stroke={INK} strokeWidth={isFront ? 2.6 : 2} strokeLinecap="butt" /></>}
        <path d={lights} fill="none" stroke="#FFFFFF" strokeWidth={isFront ? 2.4 : 1.7} />
        <path d={drops} fill={GOLD.light} stroke={INK} strokeWidth="1.300" />
      </>
    );
  };
  const glow = soft(t, CLIMB.ring + 20, CLIMB.ring + 70);
  return (
    <>
      <OnObject size={props.size} opacity={seen} isBehind>{layer(false)}</OnObject>
      <OnObject size={props.size} opacity={seen}><path d={oval(100, 181, 78 * glow, 7 * glow)} fill="#FFC53D" opacity="0.22" />{layer(true)}</OnObject>
    </>
  );
};
