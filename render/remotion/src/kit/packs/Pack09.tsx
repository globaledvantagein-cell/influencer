import React, { useId } from "react";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range, useFx } from "../vfxTools";
import type { SceneZone } from "../textZone";
import { COLORS } from "../theme";
import type { Pack } from "./pack";
import { blend, blendAlong, soft, softWhile, wave } from "./softMotion";
import { burntAt, type Candle, dripsAt, flameAt, flamesOf, layoutOf, type Match, matchAt, matchFlameAt, RING_LIT, smokeAt, STICK, strikeSparksAt, wickOf } from "./pack09Candles";
import { bakedAt, type Ember, embersAt, FALLS, type Fire, firesOf, heatAt, jumpersAt, LANDS, logAt, sparkAt, tonguesAt, tornAt, waysOf } from "./pack09Embers";
import { beadsAt, COAT, DIPS, drawnAt, ENDS, GRIP, headOf, LIGHTS, type Ray, raysAt, stageOf, trailOf, type Wire, wireAt } from "./pack09Sparkler";
import { airWaysOf, CLOUD, cloudAt, coilsAt, type Flyer, flyersAt, isTopSeen, seen as seenFrom, shimmerAt, sinkingAt, strandsAt, strawAt, SUN, type Vector, windAt } from "./pack09Thermal";
import type { Spot } from "./pack09Ways";
import { bedAt, type Bomb, bombsAt, branchesOf, chamberOf, CLIMB, CRACKS_AT, crackOf, frontAt, gasAt, GROUND, grownAt, HIGH, platesAt, puffsAt, RIM, slugsAt, spatterAt, STREAMS, surgeAt, thinAt, underOf, wideAt } from "./pack09Volcano";

/**
 * Heat: fire, embers, lava and warm air. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const FIRE = { edge: "#B9461A", red: "#E8542A", orange: "#F78E1E", yellow: "#FFC93C", pale: "#FFF3B8", blue: "#4C7DF0" };
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry: number) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
const lineOf = (spots: readonly (readonly number[])[]) => spots.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L");
/** A ribbon round a middle line: `spots` = x, y, half width. */
const ribbon = (spots: readonly (readonly [number, number, number])[]) => {
  if (spots.length < 2) return "";
  const sides = spots.map(([x, y, w], i) => {
    const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / long) * w, ((b[0] - a[0]) / long) * w];
    return [[x + nx, y + ny], [x - nx, y - ny]] as const;
  });
  return `M${lineOf(sides.map(([p]) => p))}L${lineOf(sides.map(([, q]) => q).reverse())}Z`;
};

/**
 * Where the page and the words end, in units of the object's board. A scene centres object and words in a box of the page; on a
 * Short a smaller object means a longer text (two lines at 600 px, four at 360 px).
 */
const roomOf = (size: number, W: number, H: number, zone?: SceneZone) => {
  if (zone) { // the scene has measured it
    const [unit, top] = [zone.object.size / 200, zone.object.y];
    return { isShort: H > W, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (zone.text.bottom - top) / unit };
  }
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const tall = size * 1.04 + 36 + mix(572, 286, ramp(size, 360, 600));
  const top = isShort ? 830 - tall / 2 : 195;
  return { isShort, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: ((isShort ? Math.min(1368, 890 + tall / 2) : 915) - top) / unit };
};

/* ------------------------------------------------------------------ CandleRing */
const WAX = [
  { body: "#FFF0D0", shade: "#E3BD84", gloss: "#FFFFFF", pool: "#FFD27A", warm: "#FFB437" },
  { body: "#D8323A", shade: "#98182A", gloss: "#F59A94", pool: "#B21F2C", warm: "#FF8A3C" },
  { body: "#2F72DE", shade: "#1A479F", gloss: "#A6CCFB", pool: "#1C56C4", warm: "#A9D2FF" },
  { body: "#F4B63F", shade: "#C07C14", gloss: "#FFEDB8", pool: "#D9921F", warm: "#FFE27A" },
];
const BRASS = { light: "#FFE08A", body: "#E0A72C", dark: "#9C6A10" };
/** One flame with its real zones: orange mantle, bright body, pale core, blue foot. `lean` in flame heights. */
const flamePath = (w: number, h: number, lean: number) => {
  const tip = lean * h;
  const at = (side: number) => `${fine(side * w * 1.15 + tip * 0.06)} ${fine(-h * 0.04)} ${fine(side * w * 1.2 + tip * 0.22)} ${fine(-h * 0.44)} ${fine(side * w * 0.52 + tip * 0.52)} ${fine(-h * 0.68)}`;
  return `M0 0C${at(-1)}Q${fine(-w * 0.12 + tip * 0.8)} ${fine(-h * 0.87)} ${fine(tip)} ${fine(-h)}Q${fine(w * 0.16 + tip * 0.82)} ${fine(-h * 0.86)} ${fine(w * 0.52 + tip * 0.52)} ${fine(-h * 0.68)}C${fine(w * 1.2 + tip * 0.22)} ${fine(-h * 0.44)} ${fine(w * 1.15 + tip * 0.06)} ${fine(-h * 0.04)} 0 0Z`;
};
const Flame: React.FC<{ x: number; y: number; w: number; h: number; lean: number; halo: string }> = ({ x, y, w, h, lean, halo }) => h < 1 ? null : (
  <g transform={`translate(${fine(x)} ${fine(y)})`}>
    <circle cx={fine(lean * h * 0.4)} cy={fine(-h * 0.45)} r={fine(h * 1.35)} fill={`url(#${halo})`} />
    <path d={flamePath(w, h, lean)} fill={FIRE.orange} stroke={FIRE.edge} strokeWidth={fine(Math.max(0.9, w * 0.2))} />
    <path d={flamePath(w * 0.72, h * 0.8, lean)} transform={`translate(0 ${fine(-h * 0.04)})`} fill={FIRE.yellow} />
    <path d={flamePath(w * 0.42, h * 0.5, lean)} transform={`translate(0 ${fine(-h * 0.13)})`} fill={FIRE.pale} />
    <path d={`M${fine(-w * 0.62)} ${fine(-h * 0.13)}Q0 ${fine(h * 0.1)} ${fine(w * 0.62)} ${fine(-h * 0.13)}Q0 ${fine(-h * 0.02)} ${fine(-w * 0.62)} ${fine(-h * 0.13)}Z`} fill={FIRE.blue} opacity="0.85" />
  </g>
);

/** A candle with its holder, its melted pool, tongues of wax and the wick. Everything warm comes with `lit`. */
const CandleBody: React.FC<{ candle: Candle; i: number; t: number; lit: number; ids: string }> = ({ candle, i, t, lit, ids }) => {
  const { kind, high, wide: w, tone } = candle;
  const wax = WAX[tone];
  const ry = w * 0.27;
  const line = kind === "taper" ? 1.7 : w > 14 ? 2.8 : 2.2;
  const foot = kind === "taper" ? -13 : kind === "pillar" ? -2.4 : 0;
  const wide = kind === "taper" ? w * 1.25 : w;
  const pool = 0.35 + 0.42 * ramp(t, candle.at + 6, candle.at + 110);
  const body = `M${fine(-w)} ${fine(-high)}L${fine(-wide)} ${fine(foot)}A${fine(wide)} ${fine(ry)} 0 0 0 ${fine(wide)} ${fine(foot)}L${fine(w)} ${fine(-high)}A${fine(w)} ${fine(ry)} 0 0 1 ${fine(-w)} ${fine(-high)}Z`;
  const drips = dripsAt(candle, i, t).map(({ place, far, wide: r }) => {
    const [x, top] = [place * w, -high + ry * Math.sqrt(1 - place * place) - 0.6];
    return { x, r, top, end: top + far };
  });
  const tongues = drips.map(({ x, r, top, end }) => `M${fine(x - r * 1.5)} ${fine(top)}Q${fine(x - r * 0.7)} ${fine(top + 1.5)} ${fine(x - r * 0.7)} ${fine(Math.max(top + 1.5, end - r * 2))}Q${fine(x - r * 1.3)} ${fine(end + r)} ${fine(x)} ${fine(end + r)}Q${fine(x + r * 1.3)} ${fine(end + r)} ${fine(x + r * 0.7)} ${fine(Math.max(top + 1.5, end - r * 2))}Q${fine(x + r * 0.7)} ${fine(top + 1.5)} ${fine(x + r * 1.5)} ${fine(top)}Z`).join("");
  const dish = w * 1.62;
  return (
    <>
      {kind === "pillar" && (
        <>
          <path d={`${ellipse(0, 0, dish, dish * 0.27)}M${fine(-dish)} 0v2.4A${fine(dish)} ${fine(dish * 0.27)} 0 0 0 ${fine(dish)} 2.4V0`} fill={BRASS.dark} stroke={INK} strokeWidth={line} />
          <path d={ellipse(0, 0, dish, dish * 0.27)} fill={BRASS.body} stroke={INK} strokeWidth={fine(line * 0.7)} />
          <path d={`M${fine(-dish * 0.84)} ${fine(dish * 0.05)}A${fine(dish * 0.86)} ${fine(dish * 0.2)} 0 0 0 ${fine(-dish * 0.1)} ${fine(dish * 0.2)}`} fill="none" stroke={BRASS.light} strokeWidth={fine(line * 0.8)} />
        </>
      )}
      {kind === "taper" && (
        <>
          <path d="M-9 0Q-8 -3 -2 -4L-1.6 -9H-5.6Q-6 -13 -6.6 -16H6.6Q6 -13 5.6 -9H1.6L2 -4Q8 -3 9 0A9 2.6 0 0 1 -9 0Z" fill={BRASS.body} stroke={INK} strokeWidth="1.8" />
          <path d="M1.4 -14.6H4.8L4 -10.4H1.4ZM2 -2.6Q6 -1.6 7 0.4L1 1.6Z" fill={BRASS.dark} /><path d="M-4.6 -14.4L-3.8 -10.4M-6.4 -0.6Q-4 -2.4 -1.6 -3" fill="none" stroke={BRASS.light} strokeWidth="1.3" />
        </>
      )}
      {kind === "tealight" ? (
        <>
          <path d={body} fill="#C9D2E0" stroke={INK} strokeWidth={line} />
          <path d={`M${fine(w * 0.3)} ${fine(ry - high + 1)}L${fine(w * 0.96)} ${fine(-high + 1)}V0Q${fine(w * 0.8)} ${fine(ry * 0.6)} ${fine(w * 0.3)} ${fine(ry)}Z`} fill="#8E9BB0" />
          <path d={range(7).map((n) => { const k = -0.78 + n * 0.26; return `M${fine(k * w)} ${fine(-high + ry * Math.sqrt(1 - k * k) + 1.4)}v${fine(high - 2.6)}`; }).join("")} stroke="#fff" strokeWidth="1" opacity="0.75" />
        </>
      ) : (
        <>
          <path d={body} fill={wax.body} stroke={INK} strokeWidth={line} />
          <path d={`M${fine(w * 0.36)} ${fine(-high + ry)}L${fine(wide * 0.36)} ${fine(foot + ry * 0.85)}Q${fine(wide * 0.8)} ${fine(foot + ry * 0.6)} ${fine(wide - line * 0.4)} ${fine(foot)}L${fine(w - line * 0.4)} ${fine(-high)}Z`} fill={wax.shade} />
          <path d={body} fill={`url(#${ids}wax${tone})`} opacity={(0.95 * lit).toFixed(2)} />
          <path d={`M${fine(-w * 0.68)} ${fine(-high * 0.8)}V${fine(-high * 0.34)}M${fine(-w * 0.68)} ${fine(-high * 0.24)}v${fine(high * 0.05)}`} stroke={wax.gloss} strokeWidth={fine(w * 0.17)} opacity="0.8" />
        </>
      )}
      <path d={ellipse(0, -high, w, ry)} fill={kind === "tealight" ? "#E9EEF6" : wax.body} stroke={INK} strokeWidth={fine(line * 0.75)} />
      <path d={ellipse(0, -high + 0.3, w * 0.82, ry * 0.76)} fill={wax.shade} opacity="0.55" />
      <path d={ellipse(0, -high + 0.4, w * pool, ry * pool)} fill={blend(wax.body, wax.pool, lit)} />
      {lit > 0 && <path d={`M${fine(-w * pool * 0.7)} ${fine(-high + 0.5)}A${fine(w * pool * 0.7)} ${fine(ry * pool * 0.6)} 0 0 0 ${fine(w * pool * 0.1)} ${fine(-high + ry * pool * 0.62)}`} fill="none" stroke={FIRE.pale} strokeWidth={fine(line * 0.55)} opacity={lit.toFixed(2)} />}
      {tongues && <><path d={tongues} fill={wax.body} stroke={INK} strokeWidth={fine(line * 0.55)} /><path d={drips.map(({ x, r, top, end }) => `M${fine(x - r * 0.25)} ${fine(top + 1)}V${fine(Math.max(top + 1.2, end - r * 0.3))}`).join("")} stroke={wax.gloss} strokeWidth={fine(w * 0.07 + 0.3)} opacity="0.85" /></>}
      <path d={`M0 ${fine(-high + 0.8)}q-0.5 -2.6 0.6 ${kind === "tealight" ? -4 : -7}`} fill="none" stroke={INK} strokeWidth={fine(Math.max(1.4, line * 0.6))} />
      {lit > 0 && <circle cx="0.6" cy={fine(-high - (kind === "tealight" ? 3 : 6))} r={fine(line * 0.42)} fill={FIRE.red} opacity={lit.toFixed(2)} />}
    </>
  );
};
const CandleRow: React.FC<{ candles: { candle: Candle; i: number }[]; flames: ReturnType<typeof flamesOf>; t: number; ids: string }> = ({ candles, flames, t, ids }) => (
  <>
    {candles.map(({ candle, i }) => {
      // they come up out of the floor one after the other
      const up = soft(t, 1 + i * 2, 31 + i * 2);
      if (up <= 0) return null;
      const { lean, high } = flameAt(flames[i], t);
      const [x, y] = wickOf(candle);
      const lit = Math.min(1, high);
      const slim = candle.kind === "taper" ? 0.19 : 0.22;
      return (
        <g key={i}>
          <g transform={`translate(${fine(candle.x)} ${fine(candle.y)}) scale(${up.toFixed(3)})`}>
            <ellipse cx={candle.wide * 0.5} cy="2.5" rx={fine(candle.wide * 2)} ry={fine(candle.wide * 0.46)} fill={INK} opacity="0.2" />
            <CandleBody candle={candle} i={i} t={t} lit={lit} ids={ids} />
          </g>
          <Flame x={x + 0.6} y={y + 1.5} w={candle.flame * slim * Math.min(1.1, 0.35 + 0.65 * high)} h={candle.flame * high} lean={lean} halo={`${ids}halo`} />
        </g>
      );
    })}
  </>
);
/** The match: a stick of poplar, black and bent where it is burnt, and its flame, which stands up whatever the stick does. */
const MatchStick: React.FC<{ match: Match; burnt: number; fire: number; halo: string }> = ({ match, burnt, fire, halo }) => {
  const spots = range(13).map((i): Spot => { const s = i / 12; const bend = burnt * 9 * Math.max(0, 1 - s / Math.max(0.05, burnt)) ** 2; return [s * STICK, bend * Math.sign(Math.cos((match.turn * Math.PI) / 180) || 1) * -0.6]; });
  // the black end creeps along the stick, so the cuts lie between the points of the line
  const cut = burnt * 12;
  const part = (from: number, to: number): Spot[] => { const at = (f: number): Spot => { const i = Math.min(11, Math.floor(f)); return [mix(spots[i][0], spots[i + 1][0], f - i), mix(spots[i][1], spots[i + 1][1], f - i)]; }; return [at(from), ...spots.filter((_, i) => i > from && i < to), at(to)]; };
  const black = soft(burnt, 0, 0.07);
  return (
    <>
      <g transform={`translate(${fine(match.x)} ${fine(match.y)}) rotate(${fine(match.turn)})`} fill="none">
        <path d={`M${lineOf(spots)}`} stroke={INK} strokeWidth="5.4" />
        <path d={`M${lineOf(part(cut, 12))}`} stroke="#F3D49B" strokeWidth="2.9" />
        <path d={`M${lineOf(part(Math.min(11, cut + 1), 12).map(([x, y]) => [x, y + 0.9]))}`} stroke="#C99A55" strokeWidth="1" />
        {burnt > 0 && <path d={`M${lineOf(part(cut, Math.min(12, cut + Math.min(1, cut))))}`} stroke="#8A5324" strokeWidth="2.9" />}
        {cut > 1 && <path d={`M${lineOf(part(1, cut))}`} stroke="#59606E" strokeWidth="1.1" strokeDasharray="1.6 2.4" />}
        <ellipse cx="0" cy={fine(spots[0][1])} rx="4.2" ry="3.4" fill={blend(COLORS.red, "#2A2430", black)} stroke={INK} strokeWidth="1.6" />
        {black < 1 && <ellipse cx="-1.2" cy="-1.1" rx="1.3" ry="0.8" fill="#FBB3AC" opacity={(1 - black).toFixed(2)} />}
      </g>
      {fire > 0.03 && <Flame x={match.x} y={match.y + 2} w={5.4 * Math.sqrt(fire)} h={23 * fire * (1 + Math.max(-0.35, Math.min(0.3, -match.vy * 0.02)))} lean={Math.max(-1, Math.min(1, -match.vx * 0.085))} halo={halo} />}
    </>
  );
};
/** A slice of a tree trunk as a tray, with bark, rings and a crack. */
const WoodDisc: React.FC<{ at: Spot; rx: number }> = ({ at: [x, y], rx }) => {
  const ry = rx * 0.2;
  const edge = (r: number, seed: number) => range(41).map((i): Spot => { const a = (i / 40) * Math.PI * 2; const rough = 1 + 0.014 * Math.sin(a * 5 + seed) + 0.01 * Math.sin(a * 11 + seed * 2); return [rx * r * rough * Math.cos(a), ry * r * rough * Math.sin(a)]; });
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`}>
      <ellipse cx="6" cy="11" rx={fine(rx * 1.09)} ry={fine(ry * 1.05)} fill={INK} opacity="0.18" />
      <path d={`M${lineOf(edge(1, 0).slice(0, 21))}L${lineOf(edge(1, 0).slice(0, 21).reverse().map(([px, py]) => [px, py + 8.5]))}Z`} fill="#7A4B27" stroke={INK} strokeWidth="2.8" />
      <path d={range(19).map((i) => { const a = Math.PI * (0.05 + (i / 18) * 0.9); return `M${fine(rx * Math.cos(a))} ${fine(ry * Math.sin(a) + 1.6)}l${fine(1.6 * (pick(i, "bark") - 0.5))} ${fine(3 + 4 * pick(i, "bark-long"))}`; }).join("")} stroke="#4A2A14" strokeWidth="1.5" />
      <path d={`M${lineOf(edge(1, 0))}Z`} fill="#E9BE82" stroke={INK} strokeWidth="2.6" />
      <path d={[0.86, 0.7, 0.55, 0.4, 0.26, 0.13].map((r, i) => `M${lineOf(edge(r, i * 0.7))}Z`).join("")} fill="none" stroke="#B97F43" strokeWidth="1.2" />
      <path d={`M${fine(rx * 0.05)} 0L${fine(rx * 0.5)} ${fine(ry * 0.34)}L${fine(rx * 0.92)} ${fine(ry * 0.36)}L${fine(rx * 0.5)} ${fine(ry * 0.44)}Z`} fill="#7A4B27" />
    </g>
  );
};
/** A twig of eucalyptus: round leaves in pairs, smaller towards the tip, lit from above. */
const Twig: React.FC<{ at: Spot; turn: number; k: number }> = ({ at: [x, y], turn, k }) => {
  const leaves = range(7).flatMap((i) => [-1, 1].map((side) => { const r = 8.4 - i * 0.75; return { x: 8 + i * 9.5, y: side * r * 0.82 - (i * i) / 7, r, side, tone: (i + (side > 0 ? 1 : 0)) % 3 }; }));
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${turn}) scale(${k} ${Math.abs(k)})`}>
      <path d="M0 0Q36 0 72 -7" fill="none" stroke="#6B4A2E" strokeWidth="2.4" />
      {["#6FA58A", "#4E8A70", "#8FBFA2"].map((tone, n) => <path key={tone} d={leaves.filter((l) => l.tone === n).map((l) => ellipse(l.x, l.y, l.r, l.r * 0.8)).join("")} fill={tone} stroke={INK} strokeWidth="1.6" />)}
      <path d={leaves.map((l) => `M${fine(l.x)} ${fine(l.y - l.side * l.r * 0.7)}L${fine(l.x + 1)} ${fine(l.y + l.side * l.r * 0.5)}`).join("")} stroke="#DDF0E2" strokeWidth="1.1" opacity="0.85" />
    </g>
  );
};
/** A box of matches lying on its side: the strip towards us, the drawer a little open. */
const MatchBox: React.FC<{ at: Spot; open: number }> = ({ at: [x, y], open }) => (
  <g transform={`translate(${fine(x)} ${fine(y)})`}>
    <ellipse cx="2" cy="1.5" rx="37" ry="5" fill={INK} opacity="0.2" />
    <g transform={`translate(${fine(-13 * open)} 0)`}>
      <path d="M-27 -13L-19 -25H20V0H-27Z" fill="#F5E6C8" stroke={INK} strokeWidth="2.2" />
      <path d="M-24 -13.5L-17.5 -23H14L10 -13.500Z" fill="#8E6A3C" />
      <path d={range(5).map((i) => `M${fine(-20 + i * 1.3)} ${fine(-14.8 - i * 1.9)}H8`).join("")} stroke="#F3D49B" strokeWidth="1.5" />
      <path d={range(5).map((i) => ellipse(-20 + i * 1.3, -14.8 - i * 1.9, 1.7, 1.3)).join("")} fill={COLORS.red} stroke={INK} strokeWidth="0.6" />
    </g>
    <path d="M-26 -13L-18 -25H34L26 -13Z" fill={COLORS.blue} stroke={INK} strokeWidth="2.4" />
    <path d="M-14 -15.500L-9.5 -22.500H25L20.5 -15.500Z" fill={COLORS.yellow} /><path d="M3 -16.300C-1 -18.5 3 -20 4.5 -22.300C8.5 -20 9.5 -18 6.5 -16.300Z" fill={COLORS.red} />
    <path d="M26 -13L34 -25V-11L26 0Z" fill="#154FAF" stroke={INK} strokeWidth="2.4" />
    <path d="M-26 -13H26V0H-26Z" fill="#6E3B2C" stroke={INK} strokeWidth="2.4" />
    <path d={range(3).map((row) => `M${-23 + (row % 2) * 1.5} ${-10 + row * 3.5}H24`).join("")} stroke="#B07A62" strokeWidth="1.3" strokeDasharray="0.1 3" />
    <path d="M-20 -5.500L20 -7.500M-15 -4.600L17 -6.400" stroke="#E9C7A8" strokeWidth="1.1" opacity={(0.7 * soft(open, 0.5, 1)).toFixed(2)} />
  </g>
);

/**
 * One match lights everything: struck on its box in the lower page, it climbs past the words, goes round the object from wick
 * to wick, lights the big candles below and is shaken out; then draughts go through the flames for ever. For "one yes changes
 * everything", a home, warmth, patience.
 */
export const CandleRing: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot } = roomOf(size, W, H, fx.zone);
  const layout = layoutOf(isShort, foot, half);
  const flames = flamesOf(layout, `${size}-${isShort}`);
  const all = layout.candles.map((candle, i) => ({ candle, i }));
  const back = all.filter(({ candle }) => candle.isBack);
  const front = all.filter(({ candle, i }) => !candle.isBack && i < 9).sort((a, b) => a.candle.y - b.candle.y);
  const big = all.slice(9).sort((a, b) => a.candle.y - b.candle.y);
  const match = matchAt(layout, t);
  const isBig = t > RING_LIT + 9;
  const stick = t > 2 && <g opacity={soft(t, 2, 18).toFixed(3)}><MatchStick match={match} burnt={burntAt(t, layout.out)} fire={matchFlameAt(t, layout.out)} halo={`${id}halo`} /></g>;
  const glowOf = (list: typeof all) => list.reduce((sum, { i }) => sum + Math.min(1, flameAt(flames[i], t).high), 0) / list.length;
  const [ringGlow, bigGlow] = [glowOf(all.slice(0, 9)), glowOf(big)];
  const appears = soft(t, 0, 30);
  const smokeAge = t - layout.out - 3;
  const smokeFade = softWhile(smokeAge, 0, 160, 20, 90);
  const sparks = strikeSparksAt(t, [layout.box[0] + 12, layout.box[1] - 9]);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}halo`}><stop offset="0" stopColor="#FFC23A" stopOpacity="0.75" /><stop offset="0.45" stopColor="#FFCE5E" stopOpacity="0.34" /><stop offset="1" stopColor="#FFD983" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}pool`}><stop offset="0" stopColor="#FFB62E" stopOpacity="0.8" /><stop offset="0.55" stopColor="#FFC95C" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD983" stopOpacity="0" /></radialGradient>
          {WAX.map(({ warm }, i) => <linearGradient key={warm} id={`${id}wax${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={warm} stopOpacity="0.95" /><stop offset="0.5" stopColor={warm} stopOpacity="0.3" /><stop offset="1" stopColor={warm} stopOpacity="0" /></linearGradient>)}
        </defs>
        <circle cx="100" cy="112" r="150" fill={`url(#${id}halo)`} opacity={(0.8 * ringGlow).toFixed(2)} />
        <ellipse cx="100" cy="184" rx="186" ry="37" fill={`url(#${id}pool)`} opacity={ringGlow.toFixed(2)} />
        <ellipse cx="100" cy="187" rx="92" ry="11" fill="#7A3F10" opacity={(0.32 * ringGlow).toFixed(2)} />
        {layout.stand.map(([x, y]) => <ellipse key={x} cx={fine(x)} cy={fine(y + 6)} rx={isShort ? 176 : 118} ry={isShort ? 44 : 30} fill={`url(#${id}pool)`} opacity={bigGlow.toFixed(2)} />)}
        <CandleRow candles={back} flames={flames} t={t} ids={id} />
        {match.isBack && stick}
        <g opacity={appears.toFixed(2)} transform={`translate(0 ${fine(14 * (1 - appears))})`}>
          {layout.stand.map((at, i) => <g key={at[0]}><WoodDisc at={at} rx={isShort ? 88 : i === 0 ? 58 : 44} /></g>)}
          <MatchBox at={layout.box} open={soft(t, 4, 26)} />
        </g>
        <CandleRow candles={big} flames={flames} t={t} ids={id} />
        <g opacity={appears.toFixed(2)}>{isShort ? <><Twig at={[90, foot - 27]} turn={-4} k={1.05} /><Twig at={[44, foot - 30]} turn={5} k={-0.8} /></> : layout.stand.map(([x, y], i) => <Twig key={x} at={[x + (i ? 26 : -30), y + 9]} turn={i ? 3 : -3} k={i ? 0.8 : -0.8} />)}</g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <CandleRow candles={front} flames={flames} t={t} ids={id} />
        {!match.isBack && stick}
        {!isLite && [["3", FIRE.edge], ["1.6", FIRE.yellow]].map(([wide, tone]) => <g key={wide} stroke={tone}>{sparks.map(({ from, to, fade }, i) => <path key={i} d={`M${lineOf([from, to])}`} strokeWidth={fine(Number(wide) * fade)} opacity={fade.toFixed(2)} />)}</g>)}
        {isBig && smokeAge > 0 && smokeFade > 0 && <path d={ribbon(smokeAt([match.x, match.y - 3], smokeAge, isShort ? 118 : 58))} fill="#8D97AB" opacity={(0.5 * smokeFade).toFixed(2)} />}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Volcano */
const ROCK = { lit: "#93706B", body: "#6A4E54", dark: "#46343F", band: "#A5523C", soil: "#8B5E3C", sand: "#F3E3C8", low: "#D9B587", deep: "#B08259" };
const LAVA = { crust: "#3A2430", red: "#C92A1E", orange: "#F26A1B", yellow: "#FFC22E", pale: "#FFF0A6" };
const flankOf = (across: number, from = 0, to = 1) => range(13).map((i): Spot => { const s = mix(from, to, i / 12); const lift = 5.4 * (1 - across * across) * (0.4 + s); return [100 + across * wideAt(s), GROUND - HIGH * (1 - s) + lift]; });
/** Everything of the grown cone that never changes, drawn once. */
const CONE = {
  outline: `M${lineOf([...flankOf(-1).reverse(), ...range(9).map((i): Spot => { const a = Math.PI * (1 - (i + 0.5) / 9); return [100 + RIM * Math.cos(a), GROUND - HIGH + 5.5 * Math.sin(a) + 1.3 * Math.sin(i * 2.4)]; }), ...flankOf(1)])}Q100 ${GROUND + 17} ${fine(100 - wideAt(1))} ${GROUND}Z`,
  shade: `M${lineOf([...flankOf(0.22), ...flankOf(0.985).reverse()])}Z`,
  light: `M${lineOf([...flankOf(-0.97), ...flankOf(-0.66).reverse()])}Z`,
  bands: [0.16, 0.3, 0.47, 0.66, 0.86].map((s, n) => `M${lineOf(range(25).map((i): Spot => { const a = -0.97 + (i / 24) * 1.94; return [100 + a * wideAt(s), GROUND - HIGH * (1 - s) + 5.4 * (1 - a * a) * (0.4 + s) + 1.1 * Math.sin(i * 1.7 + n * 2)]; }))}`).join(""),
  gullies: [-0.84, -0.6, -0.36, -0.12, 0.12, 0.38, 0.62, 0.88].map((a, i) => `M${lineOf(flankOf(a, 0.07 + 0.05 * (i % 3), 0.55 + 0.4 * pick(i, "gully")).map(([x, y], n) => [x + 1.2 * Math.sin(n * 1.3 + i), y]))}`).join(""),
  stones: range(46).map((i) => { const [a, s] = [(pick(i, "stone-x") - 0.5) * 1.86, 0.15 + 0.82 * pick(i, "stone-y")]; return ellipse(100 + a * wideAt(s), GROUND - HIGH * (1 - s) + 5.4 * (1 - a * a) * (0.4 + s), 0.7 + 1.7 * pick(i, "stone-r"), 0.5 + 1.1 * pick(i, "stone-r")); }).join(""),
};
/** Ash clouds as one body: one outline round all of them, a lit side above left, a dark belly that the fire lights from below. */
const AshCloud: React.FC<{ t: number; top: number; half: number }> = ({ t, top, half }) => {
  const puffs = puffsAt(t, top, half);
  if (!puffs.length) return null;
  const all = (dx: number, dy: number, k: number, list = puffs) => list.map(({ x, y, r }) => ellipse(x + dx * r, y + dy * r, r * k, r * k * 0.94)).join("");
  const young = puffs.filter(({ lit }) => lit > 0).map((puff) => ({ ...puff, y: puff.y + 0.4 * puff.r, r: puff.r * puff.lit }));
  return (
    <>
      <path d={puffs.map(({ x, y, r }) => { const line = Math.min(2.3, r * 0.4); return ellipse(x, y, r + line, r * 0.94 + line); }).join("")} fill={INK} />
      <path d={all(0, 0, 1)} fill="#8D8797" />
      <path d={all(-0.1, -0.16, 0.8)} fill="#B3AEBC" />
      <path d={all(-0.24, -0.34, 0.46)} fill="#D9D5DF" />
      {young.length > 0 && <path d={all(0.04, 0, 0.5, young)} fill={LAVA.orange} opacity="0.55" />}
      <path d={puffs.filter(({ isMarked, r }) => isMarked && r > 2).map(({ x, y, r }) => `M${fine(x - r * 0.1)} ${fine(y + r * 0.62)}A${fine(r * 0.62)} ${fine(r * 0.62)} 0 0 0 ${fine(x + r * 0.6)} ${fine(y - r * 0.05)}`).join("")} fill="none" stroke="#5F596C" strokeWidth="1.5" opacity="0.8" />
    </>
  );
};
/** Glowing bombs: they cool from bright over red to a black crust with a glowing crack. */
const BOMB_FILLS = [LAVA.crust, LAVA.crust, "#93301F", LAVA.orange, "#F8941F", LAVA.yellow, LAVA.yellow];
const BOMB_EDGES = [INK, INK, "#2A1518", "#6B2119", LAVA.red, LAVA.red, LAVA.red];
const Bombs: React.FC<{ bombs: Bomb[] }> = ({ bombs }) => (
  <>
    <path d={bombs.filter(({ glow }) => glow > 0).map(({ x, y, r, tail: [endX, endY], glow }) => { const tail = [x - (x - endX) * glow, y - (y - endY) * glow]; const long = Math.hypot(x - tail[0], y - tail[1]) || 1; const [nx, ny] = [(-(y - tail[1]) / long) * r * 0.8, ((x - tail[0]) / long) * r * 0.8]; return `M${fine(x + nx)} ${fine(y + ny)}L${fine(x - (x - tail[0]) * 1.3)} ${fine(y - (y - tail[1]) * 1.3)}L${fine(x - nx)} ${fine(y - ny)}Z`; }).join("")} fill={LAVA.orange} opacity="0.6" />
    {bombs.map(({ x, y, r, turn, heat }, n) => {
      const a = (turn * Math.PI) / 180;
      const lump = `M${lineOf(range(7).map((i): Spot => { const q = (i / 7) * Math.PI * 2 + a; const k = r * (0.82 + 0.3 * pick(i, "lump")); return [x + k * Math.cos(q), y + k * Math.sin(q)]; }))}Z`;
      return (
        <g key={n}>
          <path d={lump} fill={blendAlong(BOMB_FILLS, heat)} stroke={blendAlong(BOMB_EDGES, heat)} strokeWidth={fine(Math.min(1.5, r))} />
          <path d={`M${fine(x - r * 0.4 * Math.cos(a))} ${fine(y - r * 0.4 * Math.sin(a))}L${fine(x + r * 0.35 * Math.cos(a + 0.6))} ${fine(y + r * 0.35 * Math.sin(a + 0.6))}`} fill="none" stroke={blend(LAVA.orange, LAVA.pale, soft(heat, 0.12, 0.3))} strokeWidth={fine(1.1 * soft(r, 0.8, 2.2))} />
        </g>
      );
    })}
  </>
);
/** A lava stream down the slope: dark banks, red skin, a bright vein that ends where it has cooled, plates of crust. */
const LavaStream: React.FC<{ stream: (typeof STREAMS)[number]; t: number }> = ({ stream, t }) => {
  const front = frontAt(stream, t);
  if (front <= 0.002) return null;
  const bed = (to: number, k: number, isToe = true) => ribbon(range(25).map((i) => { const s = (i / 24) * to; const [x, y, w] = bedAt(stream, s); const toe = isToe ? 1 + 0.12 * Math.exp(-(((s - to * 0.95) / 0.05) ** 2)) : 1; return [x, y, w * k * toe * Math.min(1, isToe ? Math.sqrt(Math.max(0.02, (to - s) * 24)) : 1 - 0.75 * (i / 24))]; }));
  const plates = platesAt(stream, t);
  const [x, y, w] = bedAt(stream, front);
  // the front swells into round toes, a new one where the crust of the old one breaks
  const toes = range(5).map((i) => { const a = i * 1.35 + stream.seed; const swell = 1 + 0.12 * Math.sin(t / 13 + i * 2); return [x + Math.cos(a) * w * 0.72, y - 1 + Math.sin(a) * w * 0.26, w * (0.62 + 0.24 * pick(i + stream.seed * 9, "lobe")) * swell * Math.min(1, front * 5)] as const; });
  const lobes = (k: number) => toes.map(([lx, ly, r]) => ellipse(lx, ly, r * k, r * 0.6 * k)).join("");
  return (
    <>
      <path d={lobes(1.25)} fill={LAVA.crust} stroke={INK} strokeWidth="1.8" />
      <path d={bed(front, 1.32)} fill={LAVA.crust} stroke={INK} strokeWidth="1.8" />
      <path d={bed(front, 0.98) + lobes(0.92)} fill={LAVA.red} />
      <path d={bed(front * 0.97, 0.7) + lobes(0.6)} fill={LAVA.orange} />
      <path d={bed(front * 0.82, 0.42, false)} fill={LAVA.yellow} />
      <path d={plates.map(({ x: px, y: py, r, turn }) => `M${lineOf(range(5).map((i): Spot => { const a = (i / 5) * Math.PI * 2 + turn / 30; return [px + r * 1.25 * Math.cos(a), py + r * 0.62 * Math.sin(a)]; }))}Z`).join("")} fill={LAVA.crust} />
      {/* the toes of the front: bright cracks that open in the crust */}
      <path d={range(4).map((i) => `M${fine(x + (i - 1.5) * w * 0.42)} ${fine(y - 1.5 - 2 * pick(i + stream.seed, "toe"))}q${fine(1.4 * Math.sin(t / 11 + i))} 2 0 ${fine(2.4 + 1.6 * Math.sin(t / 9 + i * 2))}`).join("")} fill="none" stroke={LAVA.yellow} strokeWidth="1.3" />
    </>
  );
};
/** The cut through the ground: soil, sand behind the words, rock below, with stones, roots and an old shell in it. */
const Ground: React.FC<{ half: number; foot: number; top: number; grown: number; isShort: boolean }> = ({ half, foot, top, grown, isShort }) => {
  const [left, right] = [92 - half, 108 + half];
  const wave = (y: number, k: number, seed: number) => range(41).map((i): Spot => { const x = mix(left, right, i / 40); return [x, y + k * (Math.sin(x / 33 + seed) + 0.6 * Math.sin(x / 14 + seed * 2))]; });
  const layer = (y: number, k: number, seed: number) => `M${lineOf(wave(y, k, seed))}V${fine(foot + 20)}H${fine(left)}Z`;
  const stones = range(isShort ? 34 : 46).map((i) => ({ x: mix(left, right, pick(i, "ground-x")), y: mix(top + 8, foot - 6, pick(i, "ground-y")), r: mix(1.6, 5.4, pick(i, "ground-r") ** 2) }));
  return (
    <g transform={`translate(0 ${fine((1 - grown) * (foot + 40 - GROUND))})`}>
      <path d={layer(GROUND + 1, 0.7, 1)} fill={ROCK.sand} />
      <path d={`M${lineOf(wave(GROUND + 1, 0.7, 1))}L${lineOf(wave(GROUND + 14, 1.5, 3).reverse())}Z`} fill={ROCK.soil} />
      <path d={range(isShort ? 26 : 60).map((i) => { const x = mix(left, right, (i + pick(i, "root-x")) / (isShort ? 26 : 60)); return `M${fine(x)} ${GROUND + 5}q${fine(2.4 * (pick(i, "root") - 0.5))} 3 ${fine(3 * (pick(i, "root-b") - 0.5))} ${fine(4 + 4 * pick(i, "root-long"))}`; }).join("")} fill="none" stroke="#5B3A22" strokeWidth="1.3" />
      <path d={`M${lineOf(wave(GROUND + 1, 0.7, 1))}`} fill="none" stroke={INK} strokeWidth="3" />
      <path d={layer(top, 2.6, 2)} fill={ROCK.low} /><path d={`M${lineOf(wave(top, 2.6, 2))}`} fill="none" stroke={ROCK.soil} strokeWidth="2.6" />
      <path d={layer(mix(top, foot, isShort ? 0.2 : 0.3), 3.2, 4)} fill={ROCK.deep} opacity="0.62" /><path d={layer(mix(top, foot, isShort ? 0.7 : 0.75), 2.8, 6)} fill={ROCK.soil} opacity="0.6" />
      <path d={stones.map(({ x, y, r }) => ellipse(x, y, r * 1.3, r * 0.85)).join("")} fill="#A98A74" stroke="#6B4A35" strokeWidth="1.2" />
      <path d={stones.map(({ x, y, r }) => `M${fine(x - r * 0.8)} ${fine(y - r * 0.2)}Q${fine(x - r * 0.3)} ${fine(y - r * 0.65)} ${fine(x + r * 0.4)} ${fine(y - r * 0.5)}`).join("")} fill="none" stroke="#E5CFB8" strokeWidth="1.1" />
      {/* an ammonite: a spiral that grows by the same share with every turn */}
      <g transform={isShort ? `translate(${fine(right - 34)} ${fine(foot - 20)})` : `translate(${fine(left + 74)} ${fine(foot - 26)})`} fill="none">
        <circle r="10.5" fill="#E9D3B0" stroke={ROCK.dark} strokeWidth="1.8" /><path d={`M${lineOf(range(46).map((i): Spot => { const a = i * 0.34; const r = 1.1 * Math.exp(a * 0.146); return [r * Math.cos(a), r * Math.sin(a)]; }))}`} stroke={ROCK.dark} strokeWidth="1.5" />
        <path d={range(14).map((i) => { const a = i * 0.45; return `M${fine(7.4 * Math.cos(a))} ${fine(7.4 * Math.sin(a))}L${fine(9.6 * Math.cos(a + 0.12))} ${fine(9.6 * Math.sin(a + 0.12))}`; }).join("")} stroke={ROCK.dark} strokeWidth="1" />
      </g>
    </g>
  );
};
/** The chamber of molten rock and its two cracks: the glow, its slow rolls, crystals and the gas that feeds the bursts. */
const Chamber: React.FC<{ id: string; t: number; under: ReturnType<typeof underOf>; isLite: boolean }> = ({ id, t, under, isLite }) => {
  const { x, y, wide, deep } = under;
  const opens = soft(t, 0, 34);
  const wall = `M${lineOf(chamberOf(under, t, 0))}Z`;
  const cracks = [-1, 1].map((side) => crackOf(under, side));
  // the tip is always thin and may stand between two points; when it is out above, the last piece fills up too
  const climbed = soft(t, CRACKS_AT, CRACKS_AT + CLIMB) * (cracks[0].length + 4);
  const channel = (k: number) => cracks.map((spots) => {
    const last = Math.min(spots.length - 1.001, climbed);
    const whole = Math.floor(last);
    const wideOf = (i: number) => k * (2.5 + 1.3 * mix(pick(Math.floor(i), "crack-wide"), pick(Math.floor(i) + 1, "crack-wide"), i % 1)) * thinAt(under, i) * Math.min(1, (climbed - i) / 4);
    return ribbon([...spots.slice(0, whole + 1).map(([px, py], i): [number, number, number] => [px, py, wideOf(i)]), [mix(spots[whole][0], spots[whole + 1][0], last - whole), mix(spots[whole][1], spots[whole + 1][1], last - whole), wideOf(last)]]);
  }).join("") + cracks.map((spots, n) => branchesOf(spots, n ? 1 : -1).filter(({ at }) => at < climbed).map(({ at, spots: branch }) => { const out = soft(climbed - at, 0, 6); const [[rootX, rootY]] = branch; return ribbon(branch.map(([px, py, w]) => [mix(rootX, px, out), mix(rootY, py, out), w * k * out])); }).join("")).join("");
  const gas = gasAt(t, under, isLite ? 0.5 : 1);
  const slugs = slugsAt(t).map(({ side, k }) => {
    const spots = cracks[side < 0 ? 0 : 1];
    const at = (far: number) => { const f = Math.max(0, Math.min(spots.length - 1.001, far * (spots.length - 1))); const i = Math.floor(f); return [mix(spots[i][0], spots[i + 1][0], f - i), mix(spots[i][1], spots[i + 1][1], f - i)] as const; };
    // round in front, thin and open behind
    return ribbon(range(8).map((i) => { const [px, py] = at(k * 1.13 - i * 0.014); return [px, py, [0.5, 1.9, 2.4, 2.4, 2.3, 2.1, 1.7, 0.5][i]]; }));
  }).join("");
  const rolls = range(4).map((i) => {
    const [cx, rx, ry] = [x + (i - 1.5) * wide * 0.42, wide * 0.17, deep * 0.46];
    return range(2).map((n) => { const from = (i % 2 ? -1 : 1) * t / 24 + n * 2.9 + i; return ribbon(range(15).map((q) => { const a = from + q * 0.17 * (i % 2 ? -1 : 1); const k = (1 - 0.36 * n) * (1 - 0.012 * q); return [cx + rx * k * Math.cos(a), y + 2 + ry * k * Math.sin(a), (deep > 30 ? 2.3 : 1.4) * Math.sin(Math.PI * (q + 0.5) / 15)]; })); }).join("");
  }).join("");
  return (
    <>
      {climbed > 0 && <path d={channel(2)} fill={ROCK.dark} stroke={INK} strokeWidth="1.8" />}
      <g transform={`translate(${fine(x)} ${fine(y)}) scale(${opens.toFixed(3)}) translate(${fine(-x)} ${fine(-y)})`}>
        <path d={`M${lineOf(chamberOf(under, t, deep > 30 ? 7 : 5))}Z`} fill={ROCK.dark} stroke={INK} strokeWidth="2.6" />
        <path d={`M${lineOf(chamberOf(under, t, deep > 30 ? 2.8 : 2))}Z`} fill={LAVA.red} />
        <path d={wall} fill={`url(#${id}melt)`} />
        <clipPath id={`${id}room`}><path d={wall} /></clipPath>
        <g clipPath={`url(#${id}room)`}>
          <ellipse cx={fine(x)} cy={fine(y - deep * 0.95)} rx={fine(wide * 0.86)} ry={fine(deep * 0.42)} fill={LAVA.pale} opacity="0.55" />
          <path d={rolls} fill={LAVA.pale} opacity="0.7" />
          <path d={range(15).map((i) => { const a = t / 60 + i * 1.3; const [px, py, r] = [x + (pick(i, "crystal-x") - 0.5) * wide * 1.7 + 4 * Math.sin(t / 40 + i), y + deep * mix(0.15, 0.82, pick(i, "crystal-y")) + 2 * Math.sin(t / 33 + i * 2), mix(1.6, 3.8, pick(i, "crystal-r"))]; return `M${lineOf([0, 1.9, 3.14, 5.04].map((q): Spot => [px + r * 1.4 * Math.cos(a + q), py + r * Math.sin(a + q)]))}Z`; }).join("")} fill="#8E1B1C" opacity="0.8" />
        </g>
      </g>
      {climbed > 0 && <><path d={channel(1.25)} fill={LAVA.red} /><path d={channel(0.86)} fill={LAVA.orange} /><path d={channel(0.4)} fill={LAVA.yellow} /></>}
      {gas.length > 0 && <path d={gas.map(({ x: gx, y: gy, r }) => ellipse(gx, gy, r * opens, r * 0.9 * opens)).join("")} fill={LAVA.pale} stroke="#D9481C" strokeWidth="1.1" />}
      {slugs && <path d={slugs} fill={LAVA.pale} stroke="#D9481C" strokeWidth="1.2" />}
    </>
  );
};
/** A fir, for the size of things; it sways a little in the warm wind. */
const Fir: React.FC<{ x: number; k: number; tilt: number }> = ({ x, k, tilt }) => (
  <g transform={`translate(${fine(x)} ${GROUND + 1}) rotate(${fine(tilt)}) scale(${k})`}>
    <path d="M-2 0V-6H2V0Z" fill="#7A4B27" stroke={INK} strokeWidth="1.6" />
    <path d="M0 -46L-9 -30H-5L-13 -17H-7L-16 -5H16L7 -17H13L5 -30H9Z" fill="#2E7D5B" stroke={INK} strokeWidth="2.4" />
    <path d="M1 -40L5 -31H2L9 -18H4L11 -7H2Z" fill="#1D5A41" />
  </g>
);

/**
 * The quiet work below and the big moment above: molten rock climbs through two cracks past the words, piles up a volcano
 * behind the object and erupts for ever; every burst is a bubble that was seen coming. For breakthroughs and big news.
 */
export const Volcano: React.FC<ObjectFx> = ({ size, duration, room: free = 40, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const under = underOf(isShort, half, foot);
  if (isShort) under.top = Math.min(foot - 150, Math.max(under.top, wordsEnd + 5)); // behind the words lies only the pale sand
  const k = grownAt(t);
  const surge = surgeAt(t);
  const glow = soft(k, 0, 0.3) * (0.6 + 0.4 * surge);
  const crater = GROUND - HIGH * k;
  const bombs = bombsAt(t, isLite ? 0.5 : 1);
  const spatter = spatterAt(t);
  const jet = Math.min(1, k * 1.4) * (13 + 30 * surge);
  const fountain = (w: number, h: number) => `M${fine(100 - w)} ${fine(crater + 6)}C${fine(100 - w * 0.8)} ${fine(crater - h * 0.35)} ${fine(100 - w * 1.5 + Math.sin(t / 8))} ${fine(crater - h * 0.7)} ${fine(100 - w * 0.5 + 1.6 * Math.sin(t / 11))} ${fine(crater - h * 0.8)}Q${fine(100 + 1.5 * Math.sin(t / 9.4))} ${fine(crater - h * 1.15)} ${fine(100 + w * 0.6)} ${fine(crater - h * 0.74)}C${fine(100 + w * 1.5)} ${fine(crater - h * 0.62)} ${fine(100 + w * 0.8)} ${fine(crater - h * 0.3)} ${fine(100 + w)} ${fine(crater + 6)}Z`;
  const firs = isShort ? [] : [[-0.94, 1.05], [-0.8, 0.76], [-0.7, 1.2], [-0.56, 0.7], [0.55, 0.8], [0.66, 1.15], [0.79, 0.72], [0.9, 1]];
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FF9A2E" stopOpacity="0.85" /><stop offset="0.5" stopColor="#FFB45A" stopOpacity="0.4" /><stop offset="1" stopColor="#FFC98A" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}melt`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC93C" /><stop offset="0.4" stopColor="#F9862A" /><stop offset="1" stopColor="#D63A20" /></linearGradient>
      </defs>
      <Ground half={half} foot={foot} top={under.top} grown={soft(t, 0, 36)} isShort={isShort} />
      {k > 0 && <circle cx="100" cy={fine(crater)} r={fine(96 * Math.min(1, k + 0.2))} fill={`url(#${id}glow)`} opacity={glow.toFixed(2)} />}
      <AshCloud t={t} top={16 - free} half={Math.min(half, 215)} />
      {firs.map(([at, high]) => <Fir key={at} x={100 + at * half} k={high * soft(t, 18 + 10 * Math.abs(at), 50 + 10 * Math.abs(at))} tilt={0.9 * Math.sin(t / 31 + at * 4)} />)}
      <g>
        {k > 0.002 && (
          <>
            <path d={ellipse(100, crater, RIM * k, 6 * k)} fill={LAVA.red} stroke={INK} strokeWidth="2.4" />
            <path d={fountain(RIM * 0.62 * k, jet)} fill={LAVA.orange} stroke={LAVA.red} strokeWidth="2" /><path d={fountain(RIM * 0.4 * k, jet * 0.82)} fill={LAVA.yellow} /><path d={fountain(RIM * 0.2 * k, jet * 0.58)} fill={LAVA.pale} />
            <path d={spatter.map(({ x, y, r }) => ellipse(100 + x * k, crater + y, r, r)).join("")} fill={LAVA.yellow} stroke={LAVA.red} strokeWidth="1.3" />
            <g transform={`translate(100 ${GROUND}) scale(${k.toFixed(3)}) translate(-100 ${-GROUND})`}>
              <path d={CONE.outline} fill={ROCK.body} />
              <path d={CONE.shade} fill={ROCK.dark} opacity="0.75" /><path d={CONE.light} fill={ROCK.lit} />
              <path d={CONE.bands} fill="none" stroke={ROCK.band} strokeWidth="2.6" opacity="0.8" />
              <path d={CONE.gullies} fill="none" stroke={ROCK.dark} strokeWidth="2.2" /><path d={CONE.gullies} transform="translate(-1.7 0.4)" fill="none" stroke={ROCK.lit} strokeWidth="1.1" />
              <path d={CONE.stones} fill={ROCK.lit} stroke={ROCK.dark} strokeWidth="0.8" />
              <path d={`M${lineOf(range(15).map((i): Spot => { const a = Math.PI * (1 - i / 14); return [100 + (RIM - 0.6) * Math.cos(a), GROUND - HIGH + 5.5 * Math.sin(a) + 1.4]; }))}`} fill="none" stroke={LAVA.yellow} strokeWidth="2.8" opacity={glow.toFixed(2)} />
              {STREAMS.map((stream) => <LavaStream key={stream.seed} stream={stream} t={t} />)}
              <path d={CONE.outline} fill="none" stroke={INK} strokeWidth={fine(3.4 / Math.max(0.35, k))} />
            </g>
          </>
        )}
        <Bombs bombs={bombs} />
      </g>
      <ellipse cx="100" cy={GROUND + 1} rx="88" ry="8" fill={INK} opacity="0.32" />
      <Chamber id={id} t={t} under={under} isLite={isLite} />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ EmberRise */
const WOOD = { bark: "#7A4B27", lit: "#A8713E", cut: "#F0CF97", char: "#2B2028" };
/** Log from its foot to its head: bark with ridges, the cut face with rings, black and glowing where the fire was. */
const Log: React.FC<{ from: Spot; long: number; turn: number; thick: number; burnt: number; t: number; seed: number }> = ({ from: [x, y], long, turn, thick, burnt, t, seed }) => {
  const h = thick / 2;
  const glow = 0.65 + 0.35 * Math.sin(t / 17 + seed * 2);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)})`}>
      <path d={`M0 ${-h}H${long}Q${long + h * 0.7} 0 ${long} ${h}H0Z`} fill={WOOD.bark} stroke={INK} strokeWidth="2.8" />
      <path d={`M2 ${fine(-h * 0.5)}H${fine(long - 3)}`} stroke={WOOD.lit} strokeWidth={fine(h * 0.55)} />
      <path d={range(6).map((i) => `M${fine(4 + long * 0.15 * i + 4 * pick(i + seed, "ridge"))} ${fine((pick(i + seed, "ridge-y") - 0.4) * h * 1.4)}h${fine(long * 0.1)}`).join("")} stroke="#4A2A14" strokeWidth="1.3" />
      {burnt > 0 && (
        <g opacity={soft(burnt, 0, 0.12).toFixed(2)}>
          <path d={`M${fine(long * (1 - burnt))} ${-h}H${long}Q${long + h * 0.7} 0 ${long} ${h}H${fine(long * (1.12 - burnt))}L${fine(long * (1.03 - burnt))} ${fine(h * 0.3)}L${fine(long * (1.1 - burnt))} ${fine(-h * 0.3)}Z`} fill={WOOD.char} />
          <path d={range(5).map((i) => { const at = long * (1 - burnt * (0.1 + 0.19 * i)); return `M${fine(at)} ${fine(-h * 0.7)}l${fine(2 * pick(i + seed, "crack-l"))} ${fine(h * 0.6)}l-2 ${fine(h * 0.7)}M${fine(at)} ${fine(-h * 0.1)}h${fine(-long * 0.07)}`; }).join("")} fill="none" stroke={FIRE.orange} strokeWidth="1.6" opacity={glow.toFixed(2)} />
        </g>
      )}
      <ellipse cx="0" cy="0" rx={fine(h * 0.62)} ry={fine(h)} fill={WOOD.cut} stroke={INK} strokeWidth="2.2" />
      <path d={ellipse(0, 0, h * 0.4, h * 0.66) + ellipse(0, 0, h * 0.18, h * 0.32)} fill="none" stroke="#B97F43" strokeWidth="1.1" />
    </g>
  );
};
const STONES = range(11).map((i) => { const a = Math.PI * (1.03 - (i / 10) * 1.06); return { x: 63 * Math.cos(a), y: 6 + 13 * Math.sin(a), r: mix(8, 11.5, pick(i, "hearth")), tone: i % 3 }; }).sort((a, b) => a.y - b.y);
/** The flames of one layer as one body with one outline. */
const FlameLayer: React.FC<{ d: string; fill: string; edge?: string; line?: number }> = ({ d, fill, edge, line = 0 }) => <>{edge && <path d={d} fill={edge} stroke={edge} strokeWidth={line} />}<path d={d} fill={fill} /></>;
const Campfire: React.FC<{ fire: Fire; t: number; ids: string; isBowl: boolean }> = ({ fire, t, ids, isBowl }) => {
  const heat = heatAt(t);
  const burnt = 0.72 * (1 - Math.exp(-Math.max(0, t - LANDS - 16) / 95));
  const drop = logAt(t);
  const up = (i: number) => soft(t, 1 + i * 1.8, 31 + i * 1.8);
  const layer = (n: number) => tonguesAt(t, n, heat, fire.lean).map((spots) => ribbon(spots)).join("");
  const torn = tornAt(t, heat, fire.lean);
  const jumpers = heat > 0.5 && !isBowl ? jumpersAt(t).filter(({ r }) => r > 0.05) : [];
  return (
    <g transform={`translate(${fine(fire.x)} ${fine(fire.y)}) scale(${fire.k})`}>
      <ellipse cx="0" cy="8" rx="150" ry="34" fill={`url(#${ids}warm)`} opacity={Math.min(1, heat).toFixed(2)} />
      {heat > 0 && <circle cx="0" cy={fine(-54 * heat)} r="112" fill={`url(#${ids}warm)`} opacity={(0.75 * Math.min(1, heat)).toFixed(2)} />}
      {isBowl ? (
        <g transform={`scale(${up(0).toFixed(3)})`}>
          <ellipse cx="6" cy="27" rx="62" ry="6" fill={INK} opacity="0.2" />
          <path d="M-34 10L-46 27M34 10L46 27M0 14V30" stroke={INK} strokeWidth="7" /><path d="M-34 10L-46 27M34 10L46 27M0 14V30" stroke="#59606E" strokeWidth="2.6" />
          <path d="M-62 -6Q-46 20 0 20Q46 20 62 -6Z" fill="#454C5C" stroke={INK} strokeWidth="3.2" /><path d="M14 18Q46 14 57 -4H40Q34 10 14 18Z" fill="#2C3140" />
          <path d="M-50 0Q-40 12 -18 15" fill="none" stroke="#8C95A8" strokeWidth="2.6" />
          <ellipse cx="0" cy="-6" rx="62" ry="10" fill="#2C2530" stroke={INK} strokeWidth="3" />
        </g>
      ) : (
        <>
          <ellipse cx="0" cy="10" rx={fine(80 * up(0))} ry={fine(19 * up(0))} fill="#8A6A4E" stroke="#6B4A35" strokeWidth="2.4" />
          <ellipse cx="0" cy="8" rx={fine(56 * up(0))} ry={fine(12 * up(0))} fill="#3A2B30" />
        </>
      )}
      <ellipse cx="0" cy={isBowl ? -6 : 7} rx={fine(46 * Math.min(1, heat))} ry={fine(7.5 * Math.min(1, heat))} fill={FIRE.red} opacity="0.9" />
      <path d={range(24).map((i) => { const a = pick(i, "bed") * 6.28; const r = Math.sqrt(pick(i, "bed-r")); return ellipse(42 * r * Math.cos(a), (isBowl ? -6 : 7) + 6 * r * Math.sin(a), 2.8 * Math.min(1, heat), 1.8 * Math.min(1, heat)); }).join("")} fill={FIRE.yellow} opacity={(0.6 + 0.3 * Math.sin(t / 19)).toFixed(2)} />
      <g transform={`scale(${up(1).toFixed(3)})`}>
        <Log from={[-40, -1]} long={66} turn={-51} thick={11} burnt={burnt} t={t} seed={1} />
        <Log from={[42, -2]} long={64} turn={-130} thick={10.5} burnt={burnt} t={t} seed={2} />
      </g>
      {heat > 0 && (
        <>
          <FlameLayer d={layer(0) + torn.map((spots) => ribbon(spots)).join("")} fill={FIRE.red} edge="#8F2A12" line={Math.min(3.4, 34 * heat)} />
          <FlameLayer d={layer(1) + torn.map((spots) => ribbon(spots.map(([x, y, w]) => [x, y, w * 0.45]))).join("")} fill={FIRE.orange} />
          <FlameLayer d={layer(2)} fill={FIRE.yellow} />
          <path d={tonguesAt(t, 2, heat, fire.lean).map((spots) => ribbon(spots.map(([x, y, w]) => [x * 0.8, y * 0.62, w * 0.55]))).join("")} fill={FIRE.pale} />
        </>
      )}
      <g transform={`scale(${up(2).toFixed(3)})`}>
        <Log from={[-24, 8]} long={60} turn={-66} thick={11.5} burnt={burnt} t={t} seed={3} />
        <Log from={[27, 9]} long={62} turn={-117 + drop} thick={12} burnt={burnt} t={t} seed={4} />
        <Log from={[-46, 11]} long={56} turn={-7} thick={12.5} burnt={burnt * 0.8} t={t} seed={5} />
      </g>
      {!isBowl && STONES.map(({ x, y, r, tone }, i) => {
        const k = up(i * 0.8);
        return (
          <g key={i} transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`}>
            <path d={`M${fine(-r)} 2Q${fine(-r)} ${fine(-r * 0.8)} ${fine(-r * 0.2)} ${fine(-r * 0.82)}Q${fine(r)} ${fine(-r * 0.8)} ${fine(r)} 2Q${fine(r * 0.8)} ${fine(r * 0.55)} 0 ${fine(r * 0.55)}Q${fine(-r * 0.9)} ${fine(r * 0.5)} ${fine(-r)} 2Z`} fill={["#A7AEBC", "#8D95A6", "#BBB3AC"][tone]} stroke={INK} strokeWidth="2.5" />
            <path d={`M${fine(-r * 0.5)} ${fine(-r * 0.52)}Q0 ${fine(-r * 0.78)} ${fine(r * 0.5)} ${fine(-r * 0.5)}`} fill="none" stroke={FIRE.orange} strokeWidth="2.6" opacity={Math.min(0.95, heat).toFixed(2)} />
            <path d={`M${fine(-r * 0.62)} ${fine(r * 0.28)}Q0 ${fine(r * 0.5)} ${fine(r * 0.7)} ${fine(r * 0.2)}`} fill="none" stroke="#5A6172" strokeWidth="2" />
          </g>
        );
      })}
      {jumpers.map(({ x, y, r, heat: h }, i) => <path key={i} d={ellipse(x, y, r, r * 0.76)} fill={blendAlong(["#8E2A1C", "#8E2A1C", FIRE.orange, FIRE.yellow, FIRE.yellow], h)} stroke={blendAlong([INK, INK, FIRE.red, FIRE.red], h)} strokeWidth={fine(0.65 * r)} />)}
    </g>
  );
};
/** Dough wound round a stick that leans over the fire: it rises a little, turns golden, then brown on the hot side. */
const StickBread: React.FC<{ foot: Spot; side: number; t: number }> = ({ foot: [x, y], side, t }) => {
  const baked = bakedAt(t);
  const up = soft(t, 14 + side * 2, 50 + side * 2);
  const coil = range(7).map((i) => ({ x: 76 + i * 7.6, r: (6.4 + 1.6 * baked) * (i === 0 || i === 6 ? 0.78 : 1) }));
  const tone = (from: string, to: string) => `rgb(${[1, 3, 5].map((q) => Math.round(mix(parseInt(from.slice(q, q + 2), 16), parseInt(to.slice(q, q + 2), 16), baked))).join(",")})`;
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${-side} 1) rotate(${fine(-47 + (1 - up) * 40 + 0.7 * Math.sin(t / 23 + side))}) scale(${up.toFixed(3)})`}>
      <path d="M0 0L78 0L134 -1" stroke={INK} strokeWidth="6.4" /><path d="M0 0L78 0L134 -1" stroke={WOOD.lit} strokeWidth="3.2" /><path d="M52 0l5 -6M30 0l4 5" stroke={INK} strokeWidth="3.4" /><path d="M8 -0.9H70" stroke="#D9A566" strokeWidth="1" />
      <path d={coil.map((c) => `M${fine(c.x - 4.5)} ${fine(c.r * 0.72)}Q${fine(c.x - 6)} ${fine(-c.r * 1.05)} ${fine(c.x + 2)} ${fine(-c.r)}Q${fine(c.x + 8.5)} ${fine(-c.r * 0.8)} ${fine(c.x + 5)} ${fine(c.r * 0.9)}Q${fine(c.x)} ${fine(c.r * 1.25)} ${fine(c.x - 4.5)} ${fine(c.r * 0.72)}Z`).join("")} fill={tone("#FBECCB", "#E3A043")} stroke={INK} strokeWidth="2.3" />
      <path d={coil.map((c) => `M${fine(c.x - 2.6)} ${fine(c.r * 0.62)}Q${fine(c.x + 1)} ${fine(c.r * 0.95)} ${fine(c.x + 4)} ${fine(c.r * 0.5)}`).join("")} fill="none" stroke={tone("#E7CD9C", "#8F4E18")} strokeWidth="3" />
      <path d={coil.map((c) => `M${fine(c.x - 1.6)} ${fine(-c.r * 0.6)}Q${fine(c.x + 1)} ${fine(-c.r * 0.82)} ${fine(c.x + 3.6)} ${fine(-c.r * 0.5)}`).join("")} fill="none" stroke={tone("#FFFFFF", "#FFD892")} strokeWidth="1.8" />
    </g>
  );
};
/** Grass at the edge of the clearing. */
const Tuft: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => (
  <path transform={`translate(${fine(x)} ${fine(y)}) scale(${fine(k)})`} d={range(6).map((i) => { const [at, high] = [(i - 2.5) * 4.4, 11 + 13 * pick(i + x, "tuft")]; const bend = (i - 2.5) * 2.6 + 1.5 * Math.sin(t / 19 + i + x); return `M${fine(at - 2)} 0Q${fine(at + bend * 0.2)} ${fine(-high * 0.6)} ${fine(at + bend)} ${fine(-high)}Q${fine(at + 2 + bend * 0.4)} ${fine(-high * 0.5)} ${fine(at + 2.2)} 0Z`; }).join("")} fill={COLORS.green} stroke={INK} strokeWidth="1.8" />
);
/** Embers cool from yellow over orange and red to grey ash, in steps too small to see; the hot ones have a tail and a soft light round them. */
const EMBER_TONES = 14;
const EMBER_FILLS = ["#8A8794", "#A35A5A", "#C4301D", "#DE5A22", FIRE.orange, "#FBAE2E", FIRE.yellow, FIRE.yellow];
const EMBER_EDGES = ["#4B4857", "#5E2C30", "#6E1710", "#8F260F", "#A8330F", "#B93F14", "#C5491A", "#C5491A"];
const Embers: React.FC<{ embers: Ember[] }> = ({ embers }) => {
  const flake = ({ x, y, r, turn }: Ember, k = 1) => { const a = (turn * Math.PI) / 180; return `M${lineOf([[1.25, 0], [0.2, 0.85], [-1.05, 0.25], [-0.35, -0.8]].map(([px, py]): Spot => [x + r * k * (px * Math.cos(a) - py * Math.sin(a)), y + r * k * (px * Math.sin(a) + py * Math.cos(a))]))}Z`; };
  const hot = embers.map((ember) => ({ ...ember, k: soft(ember.heat, 0.26, 0.46) * soft(ember.r, 0.7, 1.4) })).filter(({ k }) => k > 0);
  return (
    <>
      <path d={hot.map(({ x, y, r, k }) => ellipse(x, y, r * 2.7 * k, r * 2.7 * k)).join("")} fill="#FFB437" opacity="0.26" />
      <path d={hot.map(({ x, y, r, dx, dy, k }) => `M${fine(x - dx * 4.4 * k)} ${fine(y - dy * 4.4 * k)}L${fine(x - dy * 0.12 * r)} ${fine(y + dx * 0.12 * r)}L${fine(x + dy * 0.12 * r)} ${fine(y - dx * 0.12 * r)}Z`).join("")} fill={FIRE.orange} stroke={FIRE.orange} strokeWidth="1" opacity="0.6" />
      {range(EMBER_TONES).map((n) => {
        const mine = embers.filter(({ heat }) => Math.min(EMBER_TONES - 1, Math.floor(heat * EMBER_TONES)) === n);
        return mine.length > 0 && <path key={n} d={mine.map((e) => flake(e)).join("")} fill={blendAlong(EMBER_FILLS, n / (EMBER_TONES - 1))} stroke={blendAlong(EMBER_EDGES, n / (EMBER_TONES - 1))} strokeWidth="0.8" />;
      })}
      <path d={hot.map((e) => flake(e, 0.6 * e.k * soft(e.r, 1.3, 2.1))).join("")} fill={FIRE.pale} />
    </>
  );
};

/**
 * One spark falls from the object and lights a camp fire; it grows, bread on sticks turns brown over it, a log breaks, and
 * hundreds of embers go back up, part before the words and whirl round the object. On 16:9 two fire bowls stand at its
 * sides. Burns for ever. For "one spark is enough", networks, evenings, team spirit.
 */
export const EmberRise: React.FC<ObjectFx> = ({ size, duration, room: free = 40, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot } = roomOf(size, W, H, fx.zone);
  const lane = half - 15;
  const fires = firesOf(isShort, foot);
  const embers = embersAt(t, waysOf(fires, isShort, lane, 18 - free), isLite ? 0.4 : 1, isShort ? 1 : 0.9);
  const sparks = (isShort ? [fires[0]] : fires).map((fire, i) => { const side = isShort || i ? 1 : -1; return { now: sparkAt(t, side, fire, lane, isShort), trail: range(9).flatMap((n) => { const p = sparkAt(t - n * 1.5, side, fire, lane, isShort); return p ? [[p[0], p[1], 2 * (1 - n / 9)] as const] : []; }) }; });
  const smokes = [LANDS, FALLS + 20].map((at) => ({ at, age: t - at, fade: softWhile(t, at, at + 130, 22, 80) })).filter(({ fade }) => fade > 0);
  const sparkSeen = softWhile(t, 6, LANDS + 1, 14, 9).toFixed(3);
  const ground = foot - 18;
  const stands = soft(t, 0, 34);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs><radialGradient id={`${id}warm`}><stop offset="0" stopColor="#FF9F2E" stopOpacity="0.8" /><stop offset="0.5" stopColor="#FFBB55" stopOpacity="0.36" /><stop offset="1" stopColor="#FFD08A" stopOpacity="0" /></radialGradient></defs>
        <circle cx="100" cy="150" r="130" fill={`url(#${id}warm)`} opacity={(0.4 * ramp(t, 110, 180)).toFixed(2)} />
        {isShort && (
          <g transform={`translate(0 ${fine((1 - stands) * 90)})`}>
            <path d={`M${fine(92 - half)} ${fine(foot + 20)}V${fine(ground - 10)}Q${fine(100 - half * 0.5)} ${fine(ground - 25)} 100 ${fine(ground - 23)}T${fine(108 + half)} ${fine(ground - 12)}V${fine(foot + 20)}Z`} fill="#8CC08A" stroke={INK} strokeWidth="3" />
            <path d={`M${fine(92 - half)} ${fine(foot + 20)}V${fine(ground + 8)}Q100 ${fine(ground - 6)} ${fine(108 + half)} ${fine(ground + 6)}V${fine(foot + 20)}Z`} fill="#5FA06C" />
            {[-0.95, -0.78, 0.7, 0.93].map((k, i) => <Tuft key={k} x={100 + k * half} y={ground - 9 + (i % 2) * 4} k={0.9 + 0.3 * (i % 2)} t={t} />)}
          </g>
        )}
        {fires.map((fire) => <Campfire key={fire.x} fire={fire} t={t} ids={id} isBowl={!isShort} />)}
        {isShort && (
          <>
            {[-1, 1].map((side) => <StickBread key={side} foot={[100 + side * 128, ground + 2]} side={side} t={t} />)}
            <g transform={`translate(${fine(100 + half - 32)} ${fine(foot - 12)}) scale(${soft(t, 16, 48).toFixed(3)})`}>
              <Log from={[-14, 0]} long={50} turn={-2} thick={15} burnt={0} t={t} seed={7} /><Log from={[-3, -13]} long={50} turn={1} thick={14} burnt={0} t={t} seed={8} />
            </g>
            <g transform={`translate(${fine(100 - half + 30)} ${fine(foot - 9)}) scale(${soft(t, 21, 53).toFixed(3)})`}>
              <ellipse cx="4" cy="1" rx="19" ry="4" fill={INK} opacity="0.25" />
              <path d="M12 -19Q24 -20 22 -11Q20 -4 11 -5" fill="none" stroke={INK} strokeWidth="6.4" /><path d="M12 -19Q24 -20 22 -11Q20 -4 11 -5" fill="none" stroke={COLORS.blue} strokeWidth="2.6" />
              <path d="M-13 -25L-12 -2Q0 3 12 -2L13 -25Z" fill={COLORS.blue} stroke={INK} strokeWidth="2.6" /><path d="M4 -22L4 0Q9 -0.5 12 -2L13 -25Z" fill="#1554C0" />
              <path d="M-8 -18h0.1M-4 -10h0.1M-9 -6h0.1M0 -16h0.1M-1 -4h0.1M7 -12h0.1" stroke="#fff" strokeWidth="1.9" /><ellipse cx="0" cy="-25" rx="13" ry="3.6" fill="#fff" stroke={INK} strokeWidth="2.4" /><ellipse cx="0" cy="-24.6" rx="9.6" ry="2.2" fill="#7A3F1E" />
            </g>
          </>
        )}
        {smokes.map(({ at, age, fade }) => fires.map((fire) => <path key={`${fire.x}-${at}`} d={ribbon(smokeAt([fire.x + 14 * fire.k, fire.y - 40 * fire.k], age, isShort ? 105 : 90))} fill="#8D97AB" opacity={(0.42 * fade).toFixed(2)} />))}
        <Embers embers={embers.filter(({ isFront }) => !isFront)} />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <Embers embers={embers.filter(({ isFront }) => isFront)} />
        {sparks.map(({ now, trail }, i) => now && (
          <g key={i} opacity={sparkSeen}>
            <circle cx={fine(now[0])} cy={fine(now[1])} r="15" fill={`url(#${id}warm)`} />
            <path d={ribbon(trail)} fill={FIRE.orange} opacity="0.8" />
            <path d={`M${fine(now[0])} ${fine(now[1] - 8)}L${fine(now[0] + 2)} ${fine(now[1] - 2)}L${fine(now[0] + 8)} ${fine(now[1])}L${fine(now[0] + 2)} ${fine(now[1] + 2)}L${fine(now[0])} ${fine(now[1] + 8)}L${fine(now[0] - 2)} ${fine(now[1] + 2)}L${fine(now[0] - 8)} ${fine(now[1])}L${fine(now[0] - 2)} ${fine(now[1] - 2)}Z`} transform={`rotate(${fine(t * 2.4)} ${fine(now[0])} ${fine(now[1])})`} fill={FIRE.yellow} stroke={FIRE.edge} strokeWidth="1.4" />
          </g>
        ))}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ SparklerDraw */
const GOLD = { edge: "#9A5B0E", deep: "#E0921A", body: "#FFBE2E", pale: "#FFF2AE" };
/** The wire: grip, grey coat, the burning zone, and above it the burnt rest, red at first and then dull. */
const SparklerWire: React.FC<{ wire: Wire; glow: number }> = ({ wire: { x, y, turn, burnt }, glow }) => {
  // the burning point stays at x, y: the burnt rest stands above it, coat and grip below
  const rest = -burnt * COAT;
  const coat = (1 - burnt) * COAT;
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine((turn * 180) / Math.PI)})`} fill="none">
      <path d={`M${fine(rest)} 0H${fine(coat + GRIP)}`} stroke={INK} strokeWidth="3.2" /><path d={`M${fine(coat)} 0H${fine(coat + GRIP - 1)}`} stroke="#C9D2E0" strokeWidth="1.4" />
      {burnt > 0.02 && <path d={`M${fine(rest)} 0H0`} stroke="#6D6674" strokeWidth="3.4" strokeDasharray="2.4 1.3" />}
      {coat > 1 && <><path d={`M1 0H${fine(coat)}`} stroke={INK} strokeWidth="7" /><path d={`M1 0H${fine(coat)}`} stroke="#7F8797" strokeWidth="4.2" /><path d={`M2 -1H${fine(coat - 1)}`} stroke="#B9C1CF" strokeWidth="1.3" strokeDasharray="3 2.2" /></>}
      {glow > 0 && <path d={`M${fine(Math.max(rest, -15))} 0H0`} stroke={FIRE.red} strokeWidth="2.6" opacity={glow.toFixed(2)} />}
      {glow > 0 && <path d={`M${fine(Math.max(rest, -7))} 0H0`} stroke={FIRE.yellow} strokeWidth="2.2" opacity={glow.toFixed(2)} />}
    </g>
  );
};
const Rays: React.FC<{ rays: Ray[] }> = ({ rays }) => {
  const long = rays.map(({ from, to }) => `M${lineOf([from, to])}`).join("");
  const stars = rays.map(({ to, stars: arms }) => arms.map((arm) => `M${lineOf([to, arm])}`).join("")).join("");
  // the white core gets shorter as the grain cools
  const hot = rays.map(({ from, to, heat }) => ({ from, to, k: soft(heat, 0.35, 0.75) })).filter(({ k }) => k > 0.02).map(({ from, to, k }) => `M${lineOf([[mix(to[0], from[0], k), mix(to[1], from[1], k)], to])}`).join("");
  return (
    <g fill="none">
      <path d={long + stars} stroke={GOLD.edge} strokeWidth="2.9" />
      <path d={long + stars} stroke={GOLD.body} strokeWidth="1.6" />
      <path d={hot} stroke="#fff" strokeWidth="1" />
    </g>
  );
};
/** A jar with spare sparklers and a ribbon round its neck. */
const SparklerJar: React.FC<{ at: Spot }> = ({ at: [x, y] }) => (
  <g transform={`translate(${fine(x)} ${fine(y)})`}>
    <ellipse cx="4" cy="1" rx="25" ry="5" fill={INK} opacity="0.2" />
    {[[-9, -101, -10], [-3, -96, -3], [4, -108, 3], [10, -98, 11]].map(([dx, top, tilt]) => (
      <g key={dx} fill="none"><path d={`M${dx * 0.4} -6L${dx + tilt * 0.4} ${top}`} stroke={INK} strokeWidth="3" /><path d={`M${fine(dx * 0.8 + tilt * 0.2)} -48L${dx + tilt * 0.4} ${top}`} stroke={INK} strokeWidth="6.4" /><path d={`M${fine(dx * 0.8 + tilt * 0.2)} -48L${dx + tilt * 0.4} ${top}`} stroke="#8D95A6" strokeWidth="3.6" /></g>
    ))}
    <path d="M-15 -40V-34Q-20 -31 -20 -24V-5Q-20 1 -13 1H13Q20 1 20 -5V-24Q20 -31 15 -34V-40Z" fill="#CFE6F5" fillOpacity="0.62" stroke={INK} strokeWidth="2.8" />
    <path d="M9 -28Q15 -26 15 -20V-6Q15 -3 11 -3" fill="none" stroke="#7FA9C8" strokeWidth="2.4" /><path d="M-14 -24V-9M-14 -5V-4" stroke="#fff" strokeWidth="3" />
    <path d="M-16 -40.5H16V-36.5H-16Z" fill="#EAF6FF" stroke={INK} strokeWidth="2" /><path d="M-15.5 -34.5Q0 -31.5 15.5 -34.5" fill="none" stroke={COLORS.red} strokeWidth="4" />
    <path d="M0 -33Q-13 -41 -12 -31Q-11 -25 0 -32.5Q11 -25 12 -31Q13 -41 0 -33M-1 -32L-7 -19L-3 -21M1 -32L7 -20L3 -21" fill={COLORS.red} stroke={INK} strokeWidth="1.8" />
  </g>
);
/** The glass of water for the burnt wire: the wire stands between its back and its front. */
const WaterGlass: React.FC<{ at: Spot; t: number; children: React.ReactNode }> = ({ at: [x, y], t, children }) => {
  const age = Math.max(0, t - DIPS);
  const swash = 2.4 * wave(t - DIPS + 6, 52, 34);
  const surface = `M-16.5 ${fine(-26 + swash)}Q-8 ${fine(-23 - swash)} 0 -24.5T16.5 ${fine(-26 - swash)}`;
  const bubbles = t > DIPS ? range(9).map((i) => { const k = ((age + i * 14) % 64) / 64; const r = 1.4 * (1 - 0.8 * ramp(age, 60, 160)) * soft(age, 0, 16) * Math.min(1, 6 * k, 6 * (1 - k)); return ellipse(-5 + 10 * pick(i, "hiss") + Math.sin(k * 9 + i), -4 - 20 * k, r, r); }).join("") : "";
  return (
    <>
      <g transform={`translate(${fine(x)} ${fine(y)})`}><ellipse cx="4" cy="1" rx="24" ry="5" fill={INK} opacity="0.2" /><path d="M-20 -44L-16 1H16L20 -44Z" fill="#EAF6FF" fillOpacity="0.55" /></g>
      {children}
      <g transform={`translate(${fine(x)} ${fine(y)})`}>
        <path d={`${surface}L15 -1Q0 2.5 -15 -1Z`} fill="#6FB4EE" fillOpacity="0.62" /><path d={surface} fill="none" stroke="#fff" strokeWidth="2" />
        {bubbles && <path d={bubbles} fill="#fff" stroke="#2F72DE" strokeWidth="0.8" />}
        <path d="M-20 -44L-16 1H16L20 -44" fill="none" stroke={INK} strokeWidth="2.8" /><ellipse cx="0" cy="-44" rx="20" ry="4" fill="none" stroke={INK} strokeWidth="2.2" />
        <path d="M-14 -36L-11.5 -8" stroke="#fff" strokeWidth="2.8" /><path d="M14.5 -36L12 -5" stroke="#7FA9C8" strokeWidth="1.8" />
      </g>
    </>
  );
};

/**
 * A sparkler comes out of its jar, catches fire at a tea light and draws one long line of light: past the words, in loops
 * round the object, and a lucky clover in the lower page (16:9: a star and a clover at its sides). Burnt out, it hisses in a
 * glass of water; the line goes on twinkling. For New Year, birthdays, good luck, a contract signed.
 */
export const SparklerDraw: React.FC<ObjectFx> = ({ size, duration, room: free = 40, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot } = roomOf(size, W, H, fx.zone);
  const stage = stageOf(isShort, half, foot);
  const trail = trailOf(stage, half, foot, 12 - free);
  const isFree = ([x, y]: Spot) => y > 16 - free && !(y > 204 && y < (isShort ? 316 : 330) && Math.abs(x - 100) < (isShort ? 153 : 380));
  const shown = drawnAt(trail, t);
  const drawn = trail.slice(0, shown);
  const wire = wireAt(stage, trail, t);
  // the line reaches exactly to the burning point, also between two of its points
  const tip = headOf(trail, t);
  const spots = shown ? [...drawn.map(({ x, y }): Spot => [x, y]), tip] : [];
  const line = spots.length > 1 ? `M${lineOf(spots)}` : "";
  const fresh = [...drawn.filter(({ at }) => t - at < 24).map(({ x, y, at }): [number, number, number] => [x, y, 3.4 * (1 - (t - at) / 24)]), ...(shown && t < ENDS + 24 ? [[tip[0], tip[1], 3.4 * (1 - ramp(t, ENDS, ENDS + 24))] as [number, number, number]] : [])];
  const burns = soft(t, LIGHTS, LIGHTS + 16) * (1 - soft(t, ENDS, ENDS + 22));
  const glow = soft(t, LIGHTS, LIGHTS + 16) * (1 - soft(t, ENDS + 4, DIPS + 6));
  const rays = raysAt(trail, t, isLite ? 0.5 : 1, isFree);
  const beads = beadsAt(trail, t, isLite ? 0.4 : 1, isFree);
  // later a light runs along the line again and again, and single points flash up slowly
  const run = t > ENDS + 20 ? ((t - ENDS - 20) % 270) / 230 : -1;
  const runner = run >= 0 && run < 1 ? range(27).map((i): [number, number, number] => {
    const at = Math.min(trail.length - 1.001, Math.max(0, run * (trail.length + 40) - 40 + i * 1.5));
    const [a, b] = [trail[Math.floor(at)], trail[Math.floor(at) + 1]];
    return [mix(a.x, b.x, at % 1), mix(a.y, b.y, at % 1), 2.5 * Math.sin((Math.PI * i) / 26) * soft(run, 0, 0.08) * (1 - soft(run, 0.92, 1))];
  }) : [];
  const twinkles = range(isLite ? 5 : 13).flatMap((i) => {
    const beat = 84 + 40 * pick(i, "twinkle");
    const n = Math.floor((t + i * 17) / beat);
    const at = trail[Math.floor(pick(n * 13 + i, "twinkle-at") * trail.length)];
    const r = 8.5 * Math.sin((Math.PI * ((t + i * 17) % beat)) / beat) ** 3 * (0.6 + 0.5 * pick(i, "twinkle-r"));
    return at.at < t - beat && r > 0.05 && isFree([at.x, at.y]) ? [`M${fine(at.x)} ${fine(at.y - r)}Q${fine(at.x)} ${fine(at.y)} ${fine(at.x + r)} ${fine(at.y)}Q${fine(at.x)} ${fine(at.y)} ${fine(at.x)} ${fine(at.y + r)}Q${fine(at.x)} ${fine(at.y)} ${fine(at.x - r)} ${fine(at.y)}Q${fine(at.x)} ${fine(at.y)} ${fine(at.x)} ${fine(at.y - r)}Z`] : [];
  }).join("");
  const appears = soft(t, 0, 30);
  const steam = t - DIPS;
  const candle: Candle = { kind: "tealight", x: stage.candle[0], y: stage.candle[1], high: 9, wide: 11, tone: 0, flame: 20, isBack: false, at: -200 };
  const sparkler = t > 4 && <g transform={`translate(0 ${fine((1 - appears) * 70)})`} opacity={soft(t, 4, 20).toFixed(3)}><SparklerWire wire={wire} glow={glow} /></g>;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}halo`}><stop offset="0" stopColor="#FFC23A" stopOpacity="0.85" /><stop offset="0.45" stopColor="#FFCE5E" stopOpacity="0.4" /><stop offset="1" stopColor="#FFD983" stopOpacity="0" /></radialGradient>
          {[1, 3].map((n) => <linearGradient key={n} id={`${id}wax${n - 1}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFB437" /><stop offset="1" stopColor="#FFB437" stopOpacity="0" /></linearGradient>)}
        </defs>
        {line && (
          <g fill="none">
            <path d={line} stroke="#FFC23A" strokeWidth="15" opacity="0.2" />
            <path d={drawn.map(({ x, y, hairs, at }) => { const k = soft(t, at, at + 14); return hairs.map(([dx, dy]) => `M${fine(x)} ${fine(y)}l${fine(dx * k)} ${fine(dy * k)}`).join(""); }).join("")} stroke={GOLD.deep} strokeWidth="1.1" opacity="0.8" />
            <path d={line} stroke={GOLD.edge} strokeWidth="5.6" />
            <path d={line} stroke={GOLD.body} strokeWidth="3.5" />
            <path d={line} stroke={GOLD.pale} strokeWidth="1.2" />
          </g>
        )}
        {fresh.length > 1 && <path d={ribbon(fresh)} fill="#fff" stroke={GOLD.body} strokeWidth="1.6" />}
        {runner.length > 2 && <path d={ribbon(runner)} fill="#fff" />}
        {twinkles && <path d={twinkles} fill="#fff" stroke={GOLD.edge} strokeWidth="1.3" />}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={`translate(0 ${fine((1 - appears) * 70)})`} opacity={soft(t, 0, 16).toFixed(3)}>
          <SparklerJar at={stage.jar} />
          <g transform={`translate(${fine(candle.x)} ${fine(candle.y)})`}><ellipse cx="4" cy="3" rx="18" ry="4" fill={INK} opacity="0.2" /><CandleBody candle={candle} i={0} t={t} lit={1} ids={id} /></g>
          <Flame x={candle.x + 0.6} y={candle.y - 11} w={4.6} h={20 + 1.2 * Math.sin(t / 12)} lean={0.05 * Math.sin(t / 17)} halo={`${id}halo`} />
          <WaterGlass at={stage.glass} t={t}>{wire.isWet && sparkler}</WaterGlass>
        </g>
        {beads.length > 0 && <path d={beads.map(({ x, y, r }) => ellipse(x, y, r, r)).join("")} fill={GOLD.body} stroke={FIRE.edge} strokeWidth="0.9" />}
        {!wire.isWet && sparkler}
        {burns > 0 && (
          <>
            <circle cx={fine(wire.x)} cy={fine(wire.y)} r={fine(40 * burns)} fill={`url(#${id}halo)`} />
            <Rays rays={rays} />
            <circle cx={fine(wire.x)} cy={fine(wire.y)} r={fine((5.4 + 0.5 * Math.sin(t / 4)) * burns)} fill="#fff" stroke={GOLD.body} strokeWidth="2.6" />
          </>
        )}
        {steam > 0 && steam < 150 && <path d={[-5, 4].map((dx, i) => ribbon(smokeAt([stage.glass[0] + dx, stage.glass[1] - 48], steam + i * 9, isShort ? 88 : 56).map(([x, y, w]) => [x, y, w * 1.5]))).join("")} fill="#A9B6CC" opacity={(0.62 * softWhile(steam, 0, 150, 22, 100)).toFixed(3)} />}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ ThermalRise */
const WARM = ["#F9B84A", "#F58A2C", "#E5552A"];
const LAND = { meadow: "#7DBB7A", dark: "#4F9A67", wheat: "#EFC65C", rape: "#FFDD3C", soil: "#8A5A3C", hill: "#9CCBB0", wood: "#3F8060" };
/** Strands sorted by heat into shared paths, in steps of colour too small to see. */
const WARM_STEPS = 12;
const Strands: React.FC<{ strands: { d: string; heat: number }[]; opacity?: number }> = ({ strands, opacity = 1 }) => (
  <g opacity={opacity}>
    {range(WARM_STEPS).map((i) => { const d = strands.filter(({ heat }) => Math.min(WARM_STEPS - 1, Math.floor(heat * WARM_STEPS)) === i).map((s) => s.d).join(""); return d && <path key={i} d={d} fill={blendAlong(WARM, i / (WARM_STEPS - 1))} />; })}
  </g>
);
/** A glider in three dimensions: slim wings with red tips and winglets, canopy, fin and tail plane. */
const Glider: React.FC<{ flyer: Flyer }> = ({ flyer }) => {
  const at = (...p: Vector) => seenFrom(flyer, p, 1);
  const shape = (points: Vector[]) => `M${lineOf(points.map((p) => at(...p)))}Z`;
  const isTop = isTopSeen(flyer);
  const wing = (side: number) => (
    <g key={side}>
      <path d={shape([[3.6, side * 2, 0.6], [2.4, side * 20, 1.5], [0.6, side * 34, 3], [-1.6, side * 34, 3], [-2.2, side * 20, 1.5], [-3.4, side * 2, 0.6]])} fill={isTop ? "#FFFFFF" : "#C3D1E6"} stroke={INK} strokeWidth="1.8" />
      <path d={shape([[1.3, side * 28, 2.4], [0.6, side * 34, 3], [-1.6, side * 34, 3], [-1.9, side * 28, 2.4]])} fill={COLORS.red} />
      <path d={`M${lineOf([at(-1.2, side * 5, 0.8), at(-0.8, side * 27, 2.2)])}`} stroke={isTop ? "#A9B6CC" : "#8E9DB8"} strokeWidth="0.9" />
      <path d={shape([[0.4, side * 34, 3], [-1.8, side * 34.6, 7], [-1.8, side * 34, 3]])} fill={COLORS.red} stroke={INK} strokeWidth="1" />
    </g>
  );
  const sides = flyer.inward[2] > 0 ? [-1, 1] : [1, -1];
  const body: Vector[] = [[15, 0, -0.4], [12, 0, 1.4], [7, 0, 2.6], [2, 0, 1.9], [-6, 0, 0.8], [-20, 0, 0.6], [-20, 0, -0.4], [-6, 0, -1.1], [4, 0, -2.3], [11, 0, -2]];
  return (
    <g>
      {wing(sides[0])}
      <path d={shape([[-16, 0, 0.6], [-19, 0, 8], [-22, 0, 8], [-21, 0, -0.4]])} fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d={shape(body)} fill="#fff" stroke={INK} strokeWidth="2" /><path d={shape([[14, 0, -0.8], [4, 0, -0.6], [-20, 0, 0], [-6, 0, -1.1], [4, 0, -2.3], [11, 0, -2]])} fill={COLORS.red} />
      <path d={shape([[12, 0, 1.2], [7, 0, 2.7], [3, 0, 2], [6, 0, 0.6]])} fill="#6FB4EE" stroke={INK} strokeWidth="1" />
      <path d={shape([[-18.5, -7.5, 8], [-18, 0, 8], [-18.5, 7.5, 8], [-21, 7.5, 8], [-22, 0, 8], [-21, -7.5, 8]])} fill={isTop ? "#fff" : "#C3D1E6"} stroke={INK} strokeWidth="1.3" />
      {wing(sides[1])}
    </g>
  );
};
/** A white stork: black flight feathers spread like fingers, red beak in front, red legs behind. It beats its wings only while it comes in. */
const Stork: React.FC<{ flyer: Flyer; t: number }> = ({ flyer, t }) => {
  const at = (...p: Vector) => seenFrom(flyer, p, 1.12);
  const shape = (points: Vector[]) => `M${lineOf(points.map((p) => at(...p)))}Z`;
  const beat = Math.sin(t * 0.3 + flyer.id) * 6 * (1 - soft(flyer.time, 44, 100));
  const isTop = isTopSeen(flyer);
  const wing = (side: number) => {
    const high = (w: number) => 1 + 0.13 * w + (beat * w * w) / 260;
    const fingers = range(5).flatMap((i): Vector[] => { const w = 17.5 - i * 1.3; const a = 2.6 - i * 2; return [[a, side * w, high(w)], [a - 1, side * (w - 3), high(w - 3)]]; });
    return (
      <g key={side}>
        <path d={shape([[3.4, side * 1.2, 1], [4.6, side * 8, high(8)], [3.4, side * 14, high(14)], ...fingers, [-4.4, side * 9, high(9)], [-4, side * 1.2, 1]])} fill="#22283A" stroke={INK} strokeWidth="1.5" />
        <path d={shape([[3.4, side * 1.2, 1], [4.6, side * 8, high(8)], [3, side * 12.6, high(12.6)], [0.8, side * 9, high(9)], [-0.6, side * 1.2, 1]])} fill={isTop ? "#fff" : "#DDE6F2"} />
      </g>
    );
  };
  const sides = flyer.inward[2] > 0 ? [-1, 1] : [1, -1];
  return (
    <g fill="none">
      <path d={`M${lineOf([at(-5, 0, 0), at(-14.5, 0.5, -0.8)])}`} stroke={INK} strokeWidth="2.6" /><path d={`M${lineOf([at(-5, 0, 0), at(-14.5, 0.5, -0.8)])}`} stroke={COLORS.red} strokeWidth="1.3" />
      {wing(sides[0])}
      <path d={`M${lineOf([at(10.5, 0, 0.4), at(16.5, 0, -0.6)])}`} stroke={INK} strokeWidth="3" /><path d={`M${lineOf([at(10.5, 0, 0.4), at(16.2, 0, -0.6)])}`} stroke={COLORS.red} strokeWidth="1.5" />
      <path d={shape([[11, 0, 1.4], [6, 0, 1], [1, 0, 2.2], [-6.5, 0, 0.8], [-6.5, 0, -0.6], [0, 0, -2], [5, 0, -0.8], [11, 0, -0.5]])} fill="#fff" stroke={INK} strokeWidth="1.5" />
      {wing(sides[1])}
    </g>
  );
};
/** A cumulus: one body of bubbles, cut off flat where the vapour turns to drops, white above and blue-grey below. */
const Cumulus: React.FC<{ t: number; base: number; high: number; wide: number }> = ({ t, base, high, wide }) => {
  const puffs = cloudAt(t, base, high, wide);
  if (!puffs.length) return null;
  const body = (k: number, dx: number, dy: number, floor: number) => puffs.map(({ x, y, r }) => {
    const [cx, cy, q] = [x + dx * r, y + dy * r, r * k];
    const down = floor - cy;
    if (down >= q) return ellipse(cx, cy, q, q);
    if (down <= -q) return "";
    const chord = Math.sqrt(q * q - down * down);
    // the same way round as `ellipse`, or overlapping bubbles would cut holes into each other
    return `M${fine(cx + chord)} ${fine(floor)}A${fine(q)} ${fine(q)} 0 ${down > 0 ? 1 : 0} 0 ${fine(cx - chord)} ${fine(floor)}Z`;
  }).join("");
  return (
    <>
      <path d={body(1, 0, 0, base)} fill={INK} stroke={INK} strokeWidth="5" />
      <path d={body(1, 0, 0, base)} fill="#B4C7E3" />
      <path d={body(0.92, -0.04, -0.12, base - 4)} fill="#DCE7F5" />
      <path d={body(0.74, -0.12, -0.24, base - 7.5)} fill="#fff" />
      <path d={puffs.filter((_, i) => i % 3 !== 1).map(({ x, y, r }) => `M${fine(x + r * 0.1)} ${fine(Math.min(base - 5, y + r * 0.5))}A${fine(r * 0.55)} ${fine(r * 0.55)} 0 0 0 ${fine(x + r * 0.58)} ${fine(Math.min(base - 8, y - r * 0.1))}`).join("")} fill="none" stroke="#8FA8CC" strokeWidth="1.4" />
    </>
  );
};
/** Fields as one sees them from a hill: `u` to the side, `d` = 0 near ... 1 at the horizon. */
const Fields: React.FC<{ half: number; foot: number; horizon: number; t: number; isShort: boolean }> = ({ half, foot, horizon, t, isShort }) => {
  const low = foot + 12;
  const at = (u: number, d: number): Spot => { const far = 1 - (1 - d) ** 1.9; return [100 + u * half * (isShort ? 1.55 : 1.22) * (1 - (isShort ? 0.52 : 0.2) * far), mix(low, horizon, far)]; };
  const patch = (u0: number, u1: number, d0: number, d1: number) => `M${lineOf([...range(5).map((i) => at(mix(u0, u1, i / 4), d0)), ...range(5).map((i) => at(mix(u1, u0, i / 4), d1))])}Z`;
  const rows = (u0: number, u1: number, d0: number, d1: number, count: number) => range(count).map((i) => { const u = mix(u0, u1, (i + 0.5) / count); return `M${lineOf([at(u, d0 + 0.01), at(u, d1 - 0.01)])}`; }).join("");
  const warmth = ramp(t, SUN, SUN + 34) * (1 - 0.45 * ramp(t, CLOUD + 90, CLOUD + 150));
  const soils = isShort ? [[-0.36, 0.34]] : [[-0.95, -0.62], [0.62, 0.95]];
  const trees = range(isShort ? 15 : 26).map((i) => { const [u, d] = [isShort ? [-0.38, 0.36, -0.75, 0.76][i % 4] : [-0.38, 0.36, -0.58, 0.6][i % 4] + 0.03 * (pick(i, "tree-u") - 0.5), 0.16 + 0.78 * pick(i, "tree-d")]; const [x, y] = at(u, d); return { x, y, r: (isShort ? 7.6 : 5) * (1 - 0.68 * d) }; }).sort((a, b) => a.y - b.y);
  const [vx, vy] = isShort ? [100 - half * 0.7, horizon + 3] : [100 - half * 0.52, horizon + 3];
  const vk = isShort ? 1 : 0.62;
  return (
    <>
      <path d={`M${fine(92 - half)} ${fine(horizon + 6)}V${fine(horizon - 7)}Q${fine(100 - half * 0.55)} ${fine(horizon - (isShort ? 24 : 11))} ${fine(100 - half * 0.1)} ${fine(horizon - 5)}Q${fine(100 + half * 0.45)} ${fine(horizon - (isShort ? 28 : 12))} ${fine(108 + half)} ${fine(horizon - 9)}V${fine(horizon + 6)}Z`} fill={LAND.hill} stroke={INK} strokeWidth="2.2" />
      <path d={range(isShort ? 22 : 40).map((i) => { const k = i / (isShort ? 22 : 40); const x = 100 + half * (0.12 + 0.92 * k); const h = (isShort ? 8 : 5) * (0.7 + 0.5 * pick(i, "wood")); return `M${fine(x - 5)} ${fine(horizon + 3)}Q${fine(x - 4)} ${fine(horizon - h)} ${fine(x)} ${fine(horizon - h * 1.15)}Q${fine(x + 5)} ${fine(horizon - h)} ${fine(x + 6)} ${fine(horizon + 3)}Z`; }).join("")} fill={LAND.wood} stroke={INK} strokeWidth="1.3" />
      <path d={`M${lineOf([[92 - half, horizon], [108 + half, horizon]])}V${fine(low)}H${fine(92 - half)}Z`} fill={LAND.meadow} />
      <path d={patch(-1.6, -0.78, 0.45, 0.8) + patch(0.4, 0.74, 0.08, 0.5)} fill={LAND.wheat} /><path d={patch(0.4, 1.7, 0.56, 0.84) + patch(-0.74, -0.4, 0.62, 0.95)} fill={LAND.rape} /><path d={patch(-0.74, -0.4, 0, 0.56) + patch(0.78, 1.7, 0, 0.5) + patch(-0.3, 0.3, 0.78, 0.96)} fill={LAND.dark} />
      <path d={rows(0.4, 0.74, 0.08, 0.5, 7) + rows(-1.6, -0.78, 0.45, 0.8, 9)} stroke="#C99A2E" strokeWidth="1.2" /><path d={rows(-0.74, -0.4, 0, 0.56, 6)} stroke="#3B7F54" strokeWidth="1.3" />
      {soils.map(([u0, u1]) => (
        <g key={u0}>
          <path d={patch(u0, u1, 0.06, 0.72)} fill={LAND.soil} stroke={INK} strokeWidth="2.2" />
          <path d={patch(u0 + 0.01, u1 - 0.01, 0.08, 0.7)} fill="#F2742E" opacity={(0.55 * warmth).toFixed(2)} />
          <path d={rows(u0, u1, 0.06, 0.72, isShort ? 13 : 10)} stroke="#5B3A22" strokeWidth="1.7" /><path d={rows(u0 + 0.014, u1 + 0.008, 0.08, 0.71, isShort ? 13 : 10)} stroke="#FFB45A" strokeWidth="1" opacity={(0.35 + 0.6 * warmth).toFixed(2)} />
        </g>
      ))}
      {/* round bales on the meadow, a farm track */}
      <path d={range(6).map((i) => { const [x, y] = at(-0.98 - 0.1 * (i % 3) + 0.17 * (i > 2 ? 1 : 0), 0.08 + 0.12 * (i % 3)); const r = isShort ? 6.4 - (i % 3) : 4 - 0.5 * (i % 3); return `M${fine(x - r)} ${fine(y)}v${fine(-r * 0.9)}a${fine(r * 0.7)} ${fine(r * 0.8)} 0 0 1 ${fine(r * 0.7)} ${fine(-r * 0.8)}h${fine(r)}v${fine(r * 1.7)}Z`; }).join("")} fill="#F3D27A" stroke={INK} strokeWidth="1.5" />
      <path d={`M${lineOf([at(0.352, 0), at(0.39, 0), at(0.385, 0.98), at(0.37, 0.98)])}Z`} fill="#EBDCB8" stroke="#B59A62" strokeWidth="1" />
      <path d={trees.map(({ x, y, r }) => ellipse(x + r * 0.7, y + r * 0.1, r * 1.3, r * 0.34)).join("")} fill={INK} opacity="0.2" />
      <path d={trees.map(({ x, y, r }) => `M${fine(x)} ${fine(y)}v${fine(-r)}`).join("")} stroke={INK} strokeWidth="2" />
      <path d={trees.map(({ x, y, r }) => ellipse(x, y - r * 1.3, r * 0.92, r)).join("")} fill="#2E7D5B" stroke={INK} strokeWidth="1.8" /><path d={trees.map(({ x, y, r }) => ellipse(x - r * 0.24, y - r * 1.55, r * 0.46, r * 0.42)).join("")} fill="#74BE86" />
      {/* a village: red roofs round the church */}
      <g transform={`translate(${fine(vx)} ${fine(vy)}) scale(${vk})`} stroke={INK} strokeWidth="1.6">
        <path d="M-26 6V-3H-14V6ZM12 7V-2H25V7ZM-9 8V-4H4V8Z" fill="#FFF7E6" /><path d="M-28 -3L-20 -10L-12 -3ZM10 -2L18.5 -9L27 -2ZM-11 -4L-2.5 -11L6 -4Z" fill="#D8493A" />
        <path d="M5 5V-14H11V5Z" fill="#FFF7E6" /><path d="M4 -14Q3 -19 6 -21Q8 -23 8 -28Q8 -23 10 -21Q13 -19 12 -14Z" fill="#3E8F86" /><path d="M8 -10.5v0.1M-20 1v2M-3 1v3M18 2v2" strokeWidth="1.8" />
      </g>
      <ellipse cx={fine(100 + 16 * Math.sin(t / 90))} cy={fine(mix(low, horizon, 0.56))} rx={fine(half * 0.5)} ry={fine((low - horizon) * 0.13)} fill="#1E3B5C" opacity={(0.24 * ramp(t, CLOUD + 40, CLOUD + 130)).toFixed(2)} />
    </>
  );
};
/** The windsock at the edge of the airfield: five rings of cloth that hang when it is calm and fill when air streams in. */
const Windsock: React.FC<{ at: Spot; high: number; t: number }> = ({ at: [x, y], high, t }) => {
  const wind = windAt(t);
  const joints = range(6).reduce<Spot[]>((all, i) => { if (!i) return [[-2, -high + 5]]; const bend = mix(1.42, 0.12, wind) + 0.12 * i * (1 - wind) + 0.11 * Math.sin(t / 10 - i * 0.9) * wind; const [px, py] = all[i - 1]; return [...all, [px - 8.4 * Math.cos(bend), py + 8.4 * Math.sin(bend)]]; }, []);
  const wide = (i: number) => 6.4 - i * 0.75;
  const side = (i: number): readonly [Spot, Spot] => { const [a, b] = [joints[Math.max(0, i - 1)], joints[Math.min(5, i + 1)]]; const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]; const w = wide(i); return [[joints[i][0] + nx * w, joints[i][1] + ny * w], [joints[i][0] - nx * w, joints[i][1] - ny * w]]; };
  const ring = (i: number) => { const [[a, b], [c, d]] = [side(i), side(i + 1)]; return `M${lineOf([a, c, d, b])}Z`; };
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`}>
      <ellipse cx="3" cy="0" rx="11" ry="2.6" fill={INK} opacity="0.25" />
      <path d={`M0 0V${-high}`} stroke={INK} strokeWidth="5" /><path d={`M0 -1V${-high + 1}`} stroke="#E9EEF6" strokeWidth="2" />
      <path d={[0, 2, 4].map(ring).join("")} fill={COLORS.red} stroke={INK} strokeWidth="2" /><path d={[1, 3].map(ring).join("")} fill="#fff" stroke={INK} strokeWidth="2" />
      <path d={`M${lineOf(range(6).map((i) => { const [, b] = side(i); return [mix(joints[i][0], b[0], 0.45), mix(joints[i][1], b[1], 0.45)]; }))}`} fill="none" stroke={INK} strokeWidth="1.2" opacity="0.35" />
      <ellipse cx="-2" cy={-high + 5} rx="2" ry="6.6" fill="#7E1218" stroke={INK} strokeWidth="1.8" />
    </g>
  );
};
/** Ears of wheat close to the eye. */
const Ears: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const stalks = range(7).map((i) => { const high = 44 + 22 * pick(i, "ear"); const sway = (i - 3) * 3.4 + 3 * Math.sin(t / 21 - i * 0.5); return { foot: (i - 3) * 6.4, high, sway }; });
  const grains = stalks.flatMap(({ foot, high, sway }) => range(9).map((n) => { const s = 0.62 + 0.38 * (n / 8); const cx = foot + sway * s * s; const cy = -high * s; const side = n === 8 ? 0 : n % 2 ? 1 : -1; return ellipse(cx + side * 2.3, cy, 2.1, 3.3); })).join("");
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} fill="none">
      <path d={stalks.map(({ foot, high, sway }) => `M${fine(foot)} 4Q${fine(foot)} ${fine(-high * 0.5)} ${fine(foot + sway)} ${fine(-high)}`).join("")} stroke={INK} strokeWidth="3.6" /><path d={stalks.map(({ foot, high, sway }) => `M${fine(foot)} 4Q${fine(foot)} ${fine(-high * 0.5)} ${fine(foot + sway)} ${fine(-high)}`).join("")} stroke="#D9A636" strokeWidth="1.6" />
      <path d={stalks.map(({ foot, high, sway }) => `M${fine(foot + sway)} ${fine(-high)}l-3 -11M${fine(foot + sway)} ${fine(-high)}l1 -13M${fine(foot + sway)} ${fine(-high)}l5 -10`).join("")} stroke="#B8821E" strokeWidth="1" />
      <path d={grains} fill="#FFD25E" stroke={INK} strokeWidth="1.1" />
    </g>
  );
};

/**
 * The sun warms a ploughed field; warm air shimmers over it, comes loose, passes the words and winds up round the object. A
 * glider and three storks find it and are carried up without a wing beat, to the cloud that grows at its top. Goes on for
 * ever. For support that lifts you, further training, a career that takes off, summer.
 */
export const ThermalRise: React.FC<ObjectFx> = ({ size, duration, room: free = 40, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot } = roomOf(size, W, H, fx.zone);
  const horizon = isShort ? foot - 104 : 344;
  const field: Spot = [100, isShort ? foot - 66 : 370];
  const ways = airWaysOf(isShort, half, field[1]);
  const share = isLite ? 0.45 : 1;
  const strands = strandsAt(t, ways, share, isShort ? 1 : 1.5).map(({ spots, heat }) => ({ d: ribbon(spots), heat: 0.35 + 0.65 * heat }));
  const shimmer = (isShort ? [field] : [-1, 1].map((side): Spot => [100 + side * (half - 90), 366])).flatMap((spot) => shimmerAt(t, spot, isShort ? 62 : 44, isShort ? 78 : 34)).map((spots) => ({ d: ribbon(spots), heat: 0.7 }));
  const coils = coilsAt(t, share);
  const coilsOn = (isFront: boolean) => coils.map(({ spots, heat }) => {
    // cut where the line passes from the front to the back
    const parts: [number, number, number][][] = [[]];
    spots.forEach((s, i) => {
      const part = parts[parts.length - 1];
      if (s.isFront === isFront || spots[i - 1]?.isFront === isFront) part.push([s.x, s.y, s.w]);
      if (s.isFront !== isFront && part.length) parts.push([]);
    });
    return { d: parts.map((part) => ribbon(part)).join(""), heat };
  });
  const base = 34;
  const flyers = flyersAt(t, half, 34, isShort ? 1 : 1.35).sort((a, b) => a.at[2] - b.at[2]);
  const draw = (flyer: Flyer) => (flyer.kind === "glider" ? <Glider key={flyer.id} flyer={flyer} /> : <Stork key={flyer.id} flyer={flyer} t={t} />);
  const straw = strawAt(t, ways, share, isShort ? 1 : 1.5).map(({ x, y, dx, dy }) => `M${fine(x - dx)} ${fine(y - dy)}L${fine(x + dx)} ${fine(y + dy)}`).join("");
  const comes = soft(t, 0, 36);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <path d={sinkingAt(t, isShort ? half : 260).map((spots) => ribbon(spots)).join("")} fill="#8DB7EE" />
        <Cumulus t={t} base={base} high={base + free - 18} wide={isShort ? 138 : 190} />
        <Strands strands={coilsOn(false)} />
        {flyers.filter(({ at }) => at[2] <= 0).map(draw)}
        <g transform={`translate(0 ${fine((1 - comes) * (foot - horizon + 60))})`}>
          <Fields half={half} foot={foot} horizon={horizon} t={t} isShort={isShort} />
          <Strands strands={shimmer} />
          <Windsock at={[100 + half - (isShort ? 22 : 26), foot - 7]} high={isShort ? 76 : 50} t={t} />
          <Ears x={100 - half + (isShort ? 24 : 26)} y={foot + 3} k={isShort ? 1 : 0.72} t={t} />
        </g>
        <Strands strands={strands} />
        {straw && <><path d={straw} stroke={INK} strokeWidth="3" /><path d={straw} stroke="#FFD25E" strokeWidth="1.6" /></>}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <Strands strands={coilsOn(true)} opacity={0.92} />
        {flyers.filter(({ at }) => at[2] > 0).map(draw)}
      </OnObject>
    </>
  );
};

/** Effects of pack 09: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack09 = { scene: {}, object: { candleRing: [CandleRing, 12], emberRise: [EmberRise, 12], volcano: [Volcano, 12], sparklerDraw: [SparklerDraw, 12], thermalRise: [ThermalRise, 12] } } satisfies Pack;
