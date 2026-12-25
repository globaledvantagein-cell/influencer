import React, { useId } from "react";
import { blownAt, BUILT, FLOWN, flyingAt, FRONT, GROUND, grainsOf, GUST, OVER } from "./grainMotion";
import { TONES } from "./objectShape";
import { CENTRE, prismAt, SIDE, SWEEP } from "./prismMotion";
import { ballAt, type Cell, CLAMPS, cells, cracks, FRAMES as GLASS_FRAMES, HIT, PANE, paneSeen, type Piece, piecesAt, RIM, splintersAt, T_FALL, T_HIT } from "./shatterMotion";
import { COLORS } from "./theme";
import { cordAt, COVERED, FRAMES as SILK_FRAMES, PULL, type SilkHalf, silkHalves, silkOf, TILT } from "./silkMotion";
import { interpolateColors } from "remotion";
import { soft, stateAt, swellAt, useSlowFx } from "./slowMotion";
import { floatAt, type Fleck, foamAt, FOOT, FRAMES as WAVE_FRAMES, sandAt, waterAt } from "./waveMotion";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range } from "./vfxTools";
import { softBlur } from "./softBlur";

/**
 * Effects that play WITH the hero object: it is covered, revealed, built, coloured or lifted by them. The laws and numbers
 * are in the motion file of each one; here they are only drawn. Unlike the other object effects these get the object as
 * their child, because they decide when and how it is seen.
 *   SilkReveal, GlassShatter, ParticleForm, Prism, WaveBreak
 */
export type PlayFx = ObjectFx & { name: string; children: React.ReactNode };

/** A star of light on something that shines: it opens and closes once, softly, `at` that frame. */
const Glint: React.FC<{ t: number; at: number; x: number; y: number; r: number; color?: string }> = ({ t, at, x, y, r, color = "#FFC53D" }) => {
  const k = swellAt(t, at, 34);
  if (k <= 0) return null;
  const s = r * k;
  return <path transform={`translate(${x} ${y}) rotate(${((t - at) * 1.1).toFixed(2)})`} d={`M0 ${-s}Q0 0 ${s} 0Q0 0 0 ${s}Q0 0 ${-s} 0Q0 0 0 ${-s}Z`} fill="#fff" stroke={color} strokeWidth="1.3" />;
};

/* ------------------------------------------------------------------ SilkReveal */
const SILK = ["#5E0B18", "#8C1122", "#B4182B", "#D3263A", "#E54A59", "#F27C84", "#FCC0C2"];
const GOLD = ["#8A5A0C", "#E0A211", "#FFE08A"];
/** A silk cloth lies over the object; a cord gets tight, pulls it off, it slides over the top, billows and is gone. */
export const SilkReveal: React.FC<PlayFx> = ({ size, name, children, ...fx }) => {
  const { t, isOn, isLite } = useSlowFx(fx, 0.8);
  const id = useId().replace(/:/g, "");
  if (fx.intensity === 0) return children;
  const now = isOn ? t : 0; // it lies there from the start: nothing may be seen before the cloth is off
  if (now >= SILK_FRAMES) return children;
  const { at, knot } = silkOf(name);
  const p = stateAt(at, now);
  const { back, front } = silkHalves(p, now < COVERED);
  const [kx, ky, kz] = cordAt(now, knot);
  const end = [kx, ky + TILT * kz];
  // slack at first, straight once it pulls; it runs up to the right, out of the picture
  const slack = 58 * (1 - ramp(now, 6, PULL - 2)) ** 1.5;
  const cord = `M${end[0].toFixed(2)} ${end[1].toFixed(2)}Q${(end[0] + 130).toFixed(2)} ${(end[1] - 39 + slack).toFixed(2)} ${(end[0] + 420).toFixed(2)} ${(end[1] - 126).toFixed(2)}`;
  // the tassel on the ring hangs down and is left behind while the cord speeds up
  const trail = now < PULL ? 3 * Math.sin(now / 14) * (1 - soft(now, PULL - 12, 12)) : 62 * soft(now, PULL, 20);
  let [left, right] = [1e3, -1e3];
  for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 170) { left = Math.min(left, p[i]); right = Math.max(right, p[i]); }
  const cloth = ({ layers, edge, hem, fringe }: SilkHalf) => (
    <g fill="none">
      {!isLite && <path d={fringe} stroke="#BD8213" strokeWidth="1.6" strokeLinecap="butt" />}
      {layers.map(({ tones, woven }, i) => (
        <g key={i}>
          {/* without smoothing neighbours meet without a seam; the rim gets its smooth line afterwards */}
          <g transform="scale(0.1)" shapeRendering="crispEdges">{tones.map((d, k) => d && <path key={k} d={d} fill={SILK[k]} />)}</g>
          {!isLite && <><path d={woven[0]} fill="#C98A1B" opacity="0.8" /><path d={woven[1]} fill="#FFD978" /></>}
        </g>
      ))}
      <path d={edge} stroke={INK} strokeWidth="2.6" />
      <path d={hem} stroke="#FFC53D" strokeWidth="1.4" />
    </g>
  );
  return (
    <>
      <OnObject size={size} isBehind>
        {right > left && <ellipse cx={(left + right) / 2} cy="195" rx={(right - left) / 2 + 6} ry="9" fill={`url(#${id})`} />}
        <defs><radialGradient id={id}><stop offset="0.6" stopColor={INK} stopOpacity="0.2" /><stop offset="1" stopColor={INK} stopOpacity="0" /></radialGradient></defs>
        {cloth(back)}
      </OnObject>
      {/* the last pull takes the object along a little, then it leans back */}
      <div style={{ rotate: `${(1.5 * swellAt(now, 54, 44)).toFixed(2)}deg`, transformOrigin: "50% 95%" }}>{children}</div>
      <OnObject size={size}>
        {cloth(front)}
        {[[7, INK], [4, GOLD[1]]].map(([w, c]) => <path key={c} d={cord} stroke={String(c)} strokeWidth={w} fill="none" />)}
        <path d={cord} stroke={GOLD[0]} strokeWidth="4" strokeDasharray="1.6 3.4" strokeLinecap="butt" fill="none" />
        <g transform={`translate(${end[0].toFixed(2)} ${end[1].toFixed(2)}) rotate(${trail.toFixed(2)})`} stroke={INK}>
          <path d="M-5 13L-7.5 33Q0 36 7.5 33L5 13Z" fill={GOLD[1]} strokeWidth="2.4" />
          <path d="M-2.6 15L-4 32M0 15V33M2.6 15L4 32" stroke={GOLD[0]} strokeWidth="1.1" />
          <path d="M-5.6 7h11.2v7h-11.2Z" fill={GOLD[2]} strokeWidth="2.2" />
        </g>
        <circle cx={end[0]} cy={end[1]} r="7.5" fill={GOLD[1]} stroke={INK} strokeWidth="2.8" />
        <circle cx={end[0] - 2} cy={end[1] - 2.4} r="2.4" fill={GOLD[2]} />
        {/* and there it is, as new */}
        {[[78, 40, 46, 13], [88, 158, 66, 10], [99, 82, 142, 8]].map(([at, x, y, r]) => <Glint key={at} t={now} at={at} x={x} y={y} r={r} />)}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ GlassShatter */
const GLASS = { dark: "#2C6157", edge: "#4E9A86", bright: "#9BE0CB", pale: "#EAF6F4" };
/** Six tones of frosted glass from turned away to mirroring the light. */
const FROST = ["#8FB2AE", "#A9C8C4", "#C0DAD6", "#D5E8E5", "#E8F4F2", "#FFFFFF"];
type Corner = readonly [number, number];
const outline = (points: readonly Corner[]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`;
const RIM_SEEN = RIM.map(paneSeen);
/** A crack as far as it has run in frame t. */
const runOf = ({ line, from, to }: (typeof cracks)[number], t: number) => {
  const way = ramp(t, from, to) * (line.length - 1);
  const whole = Math.floor(way);
  const points = line.slice(0, whole + 1);
  if (way > whole) points.push([mix(line[whole][0], line[whole + 1][0], way - whole), mix(line[whole][1], line[whole + 1][1], way - whole)]);
  return points.length > 1 ? outline(points.map(paneSeen)) : "";
};
/** Between the cracks every cell is turned a hair's breadth, so the shine on the pane falls apart into facets. */
const SHADES_IN = 6;
const facetOf = (c: Cell) => ((c.id * 7919) % 97) / 97;
const GlassPiece: React.FC<{ piece: Piece; loose: number }> = ({ piece: { points, light, edge, age, id }, loose }) => {
  const tone = Math.min(5, Math.max(0, light * 4.2 + 1.2 + ((id * 31) % 1.3) - 0.6));
  // seen on its edge a plate is one bright green line
  const thin = 1 - ramp(edge, 0.06, 0.2);
  return <path d={`${outline(points)}Z`} fill={interpolateColors(tone, [0, 1, 2, 3, 4, 5], FROST)} fillOpacity={mix(0.32 * loose, 0.88, ramp(age, 0, 7)).toFixed(2)} stroke={interpolateColors(thin, [0, 1], [GLASS.dark, GLASS.edge])} strokeWidth={mix(1.15, 1.9, thin).toFixed(2)} strokeOpacity={Math.max(loose, ramp(age, 0, 5)).toFixed(3)} />;
};
/** A frosted pane hides the object. A steel ball hits it, cracks run, the pane falls to pieces, and there stands the object. */
export const GlassShatter: React.FC<PlayFx> = ({ size, children, ...fx }) => {
  const { t, isOn, isLite } = useSlowFx(fx, 0.85);
  const id = useId().replace(/:/g, "");
  if (fx.intensity === 0) return children;
  const now = isOn ? Math.min(GLASS_FRAMES, t) : 0;
  const isBroken = now >= T_FALL;
  const pieces = isBroken ? piecesAt(now).filter((q) => !isLite || q.edge > 0.02) : [];
  const standing = isBroken ? pieces.filter((q) => q.age < 0) : [];
  const behind = isBroken ? standing.map((q) => `${outline(q.points)}Z`).join("") : `${outline(RIM_SEEN)}Z`;
  // the same shape in screen pixels, for the page
  const px = behind.replace(/-?[\d.]+/g, (v) => ((Number(v) * size) / 200).toFixed(2));
  const all = size * 4;
  const ball = ballAt(now);
  const loose = ramp(now, T_FALL, T_FALL + 14); // the pane gives way, softly: its rim and facets become those of the pieces
  const facets = Array.from({ length: 3 * SHADES_IN }, () => ""); // three kinds, each fading in through a few steps
  if (loose < 1) for (const c of cells) if (now > c.born + 4) { const f = facetOf(c); if (f < 0.6) facets[Math.floor(f * 5) * SHADES_IN + Math.min(SHADES_IN - 1, Math.floor(((now - c.born - 4) / 14) * SHADES_IN))] += `${outline(c.shape.map(paneSeen))}Z`; }
  const [hx, hy] = paneSeen(HIT);
  const splinters = now > T_HIT ? splintersAt(now) : [];
  const onFloor = pieces.filter((q) => q.age > 0 && q.high < 70).map((q) => `${outline(q.shadow)}Z`).join("");
  const crushed = ramp(now, T_HIT, T_HIT + 5);
  const slide = mix(-60, 90, ramp(now, 0, T_HIT + 40)); // the shine wanders slowly over the pane
  const Ball = ball.isSeen && (
    <g>
      <ellipse cx={ball.ground[0]} cy={ball.ground[1]} rx={ball.r * (1 + ball.high / 260)} ry={ball.r * 0.24} fill={INK} opacity={(0.26 * Math.max(0.15, 1 - ball.high / 160)).toFixed(3)} />
      <circle cx={ball.x} cy={ball.y} r={ball.r} fill={`url(#${id}b)`} stroke={INK} strokeWidth="2.6" />
      <path d={`M${ball.x - ball.r * 0.52} ${ball.y - ball.r * 0.3}a${ball.r * 0.62} ${ball.r * 0.62} 0 0 1 ${ball.r * 0.42} ${-ball.r * 0.36}`} stroke="#fff" strokeWidth={ball.r * 0.2} fill="none" />
    </g>
  );
  const place = pieces.findIndex((q) => q.depth > ball.depth);
  const cut = place < 0 ? pieces.length : place;
  return (
    <>
      <div style={{ rotate: `${(0.8 * swellAt(now, T_FALL + 4, 44)).toFixed(2)}deg`, transformOrigin: "50% 95%", clipPath: px ? `path(evenodd, "M${-all} ${-all}H${all}V${all}H${-all}Z${px}")` : undefined }}>{children}</div>
      {px && <div style={{ position: "absolute", left: 0, top: 0, clipPath: `path("${px}")` }}><div style={{ filter: softBlur(size * 0.021), opacity: 0.86 }}>{children}</div></div>}
      <OnObject size={size}>
        <defs>
          <radialGradient id={`${id}b`} cx="0.36" cy="0.3" r="0.75"><stop offset="0" stopColor="#F4F7FC" /><stop offset="0.45" stopColor="#9AA3B2" /><stop offset="1" stopColor="#4A566E" /></radialGradient>
          <clipPath id={`${id}c`}><path d={behind || "M0 0"} /></clipPath>
        </defs>
        <path d={onFloor} fill={INK} opacity="0.1" />
        <ellipse cx="100" cy="193" rx="112" ry="5" fill={INK} opacity={(0.13 * (1 - ramp(now, T_FALL + 10, T_FALL + 50))).toFixed(3)} />
        {behind && (
          <g clipPath={`url(#${id}c)`}>
            <path d={behind} fill={GLASS.pale} opacity="0.5" />
            {facets.map((d, i) => <path key={i} d={d} fill={["#fff", "#7FB3AA", "#fff"][Math.floor(i / SHADES_IN)]} opacity={([0.4, 0.2, 0.2][Math.floor(i / SHADES_IN)] * (1 - loose) * ((i % SHADES_IN) + 1) / SHADES_IN).toFixed(3)} />)}
            {[[0, 34], [48, 12]].map(([at, wide]) => <path key={at} d={`M${slide + at + 90} -40h${wide}l-120 250h${-wide}Z`} fill="#fff" opacity="0.42" />)}
            {now < T_HIT && ball.isSeen && <circle cx={ball.mirror.at[0]} cy={ball.mirror.at[1]} r={ball.mirror.r} fill="#5C6A84" opacity="0.4" />}
          </g>
        )}
        {loose < 1 && (
          <g fill="none" opacity={1 - loose}>
            {/* the cut edge of thick glass is green */}
            <path d={`${outline(RIM_SEEN)}Z`} stroke={INK} strokeWidth="5.6" transform="translate(-0.9 -0.7)" />
            <path d={`${outline(RIM_SEEN)}Z`} stroke={GLASS.edge} strokeWidth="2.9" transform="translate(-0.9 -0.7)" />
            <path d={`${outline(RIM_SEEN)}Z`} stroke={GLASS.bright} strokeWidth="1.2" transform="translate(-1.3 -1.1)" />
            {/* a crack is a slit: dark on one side, bright on the other */}
            {[["#fff", 0.8], [GLASS.dark, 0]].map(([c, off]) => <path key={c} d={cracks.map((k) => runOf(k, now)).join("")} transform={`translate(${off} ${off})`} stroke={String(c)} strokeWidth={off ? 1.3 : 1.1} strokeLinecap="butt" />)}
            <circle cx={hx} cy={hy} r={4.2 * crushed} fill="#fff" stroke={GLASS.dark} strokeWidth="0.8" />
          </g>
        )}
        {pieces.slice(0, cut).map((q) => <GlassPiece key={q.id} piece={q} loose={loose} />)}
        {splinters.map(({ at, turn, long, isDown }, i) => <path key={i} d={`M${-long} 0L0 ${-long * 0.4}L${long} 0L0 ${long * 0.35}Z`} transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${(isDown ? (i % 5) * 9 - 18 : turn).toFixed(2)}) scale(1 ${isDown ? 0.5 : 1})`} fill={i % 3 ? "#fff" : GLASS.bright} stroke={GLASS.dark} strokeWidth="0.55" />)}
        {Ball}
        {pieces.slice(cut).map((q) => <GlassPiece key={q.id} piece={q} loose={loose} />)}
        {[[146, 40, 196, 9], [154, 171, 194, 11], [166, 96, 199, 8], [174, 214, 196, 7]].map(([at, x, y, r]) => <Glint key={at} t={now} at={at} x={x} y={y} r={r} color={GLASS.edge} />)}
        {CLAMPS.map((x) => {
          const [cx, cy] = paneSeen([x, PANE.y + PANE.h]);
          return (
            <g key={x} stroke={INK} strokeWidth="2.6">
              <path d={`M${cx - 15} ${cy + 5}h30l3 5h-36Z`} fill="#6E7A90" />
              <path d={`M${cx - 8} ${cy + 5}v-15q0 -3 3 -3h10q3 0 3 3v15Z`} fill="#C9D1DE" />
              <circle cx={cx} cy={cy - 4} r="2.2" fill="#6E7A90" strokeWidth="1.4" />
            </g>
          );
        })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ ParticleForm */
/** Three shades of every colour: grains lie at all angles to the light. */
const SHADES = TONES.map((c) => (c === "none" ? [] : [-26, 0, 22].map((by) => `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.max(0, parseInt(c.slice(i, i + 2), 16) + by))).join(" ")})`)));
/** In the air they are paler: a swarm of black grains would flicker. */
const PALE = SHADES.map((three) => three.map((c) => `rgb(${(c.match(/\d+/g) ?? []).map((v) => Math.round(mix(Number(v), 236, 0.56))).join(" ")})`));
const GRAIN = [1.65, 1.85, 1.45]; // half widths of the three shades
/** A grain has corners: a hexagon, drawn long in the direction it flies (dx, dy = its way while the shutter is open). In tenths of a unit. */
const grainPath = (x: number, y: number, dx: number, dy: number, r: number, turn: number) => {
  const long = Math.hypot(dx, dy);
  const [ux, uy] = long > 0.3 ? [dx / long, dy / long] : [Math.cos(turn), Math.sin(turn)];
  const [a, b] = [r + long / 2, r * 0.9];
  const spots = [[a, 0], [a - r * 0.6, b], [-a + r * 0.6, b], [-a, 0], [-a + r * 0.6, -b], [a - r * 0.6, -b]].map(([p, q]) => [Math.round((x + ux * p - uy * q) * 10), Math.round((y + uy * p + ux * q) * 10)]);
  return `M${spots[0][0]} ${spots[0][1]}l${spots.slice(1).map(([p, q], i) => `${p - spots[i][0]} ${q - spots[i][1]}`).join(" ")}z`;
};
/** 1 = free, 0 = here are the words below the object or the line at the top. */
const clearOfWords = (x: number, y: number, isWide: boolean) => (1 - ramp(y, 206, 218)) * (isWide ? Math.max(ramp(y, -46, -30), 1 - ramp(x, 300, 330)) : ramp(y, -62, -46));
/** Thousands of coloured grains swirl in and build a sand picture of the object; a gust strips them off, and it stands there. */
export const ParticleForm: React.FC<PlayFx> = ({ size, name, children, ...fx }) => {
  const { t, W, H, isOn, isLite } = useSlowFx(fx, 0.8);
  if (fx.intensity === 0) return children;
  if (isOn && t > OVER) return children;
  const now = isOn ? t : 0;
  const grains = grainsOf(name);
  const paths = TONES.map(() => ["", "", ""]);
  const flying = TONES.map(() => ["", "", ""]);
  const shades = ["", ""]; // of grains high in the air on the ground, of grains on the picture
  for (const g of grains) {
    if (isLite && g.seed % 2) continue;
    const left = g.lands - now;
    if (left > FLOWN) continue;
    const at = (f: number) => (f < g.lands ? flyingAt(g, g.lands - f) : f < g.goes ? ([g.x, g.y] as const) : blownAt(g, f - g.goes));
    const [x, y] = at(now);
    if (x > 700) continue;
    const isFlying = left > 0 || now > g.goes;
    const see = isFlying ? clearOfWords(x, y, W > H) : 1;
    if (see < 0.5) continue;
    if (isFlying) {
      const [bx, by] = at(now - 0.9); // a long shutter: streaks that join up do not flicker
      const near = left > 0 ? 1 - 0.6 * ramp(left, 1, 18) : 1 - 0.55 * ramp(now - g.goes, 2, 14);
      flying[g.tone][g.shade] += grainPath((x + bx) / 2, (y + by) / 2, x - bx, y - by, GRAIN[g.shade] * near, 0);
      if (g.seed % 5 === 0 && y < 190 && x > -60 && x < 260) shades[0] += `M${x.toFixed(2)} ${(GROUND + 2 + (g.seed % 7) * 0.7).toFixed(2)}h1.5`;
    } else {
      paths[g.tone][g.shade] += grainPath(g.x, g.y, 0, 0, GRAIN[g.shade], g.seed);
      if (g.shade === 0) shades[1] += grainPath(g.x + 1.1, g.y + 1.3, 0, 0, 1.8, g.seed);
    }
  }
  // under the sand the object is there as soon as the grains lie close
  const grown = soft(now, BUILT - 14, 20);
  const gust = (now - GUST) * FRONT;
  const lean = 2.4 * swellAt(now, GUST - 4, 62);
  return (
    <>
      <div style={{ rotate: `${lean.toFixed(2)}deg`, transformOrigin: "50% 95%", opacity: grown }}>{children}</div>
      <OnObject size={size} isBehind>
        <path d={shades[0]} stroke={INK} strokeWidth="2.4" opacity="0.16" fill="none" />
        {/* the air itself: a gust is seen by the lines it draws */}
        {now > GUST - 14 && range(isLite ? 4 : 9).map((i) => {
          const y = mix(-14, 186, (i + 0.5) / 9);
          const from = gust - 40 - 120 * pick(i, "gust");
          const long = mix(90, 170, pick(i, "long"));
          const wave = (x: number) => y + 5 * Math.sin(x / 26 + i * 1.9);
          const curl = i % 3 === 0 ? `q22 -4 21 -15q-2 -10 -11 -8q-7 3 -3 9` : "";
          return <path key={i} d={`M${range(13).map((q) => { const x = from + (long * q) / 12; return `${x.toFixed(2)} ${wave(x).toFixed(2)}`; }).join("L")}${curl}`} stroke="#8CA3CC" strokeWidth={mix(1.6, 3.6, pick(i, "wide"))} fill="none" opacity={(0.75 * Math.sin(Math.PI * ramp(now, GUST - 14, GUST + 52)) ** 0.7).toFixed(3)} />;
        })}
      </OnObject>
      <OnObject size={size}>
        <g transform={`rotate(${lean.toFixed(2)} 100 194) scale(0.1)`}>
          {!isLite && <path d={shades[1]} fill={INK} fillOpacity="0.28" />}
          {paths.map((three, tone) => three.map((d, k) => d && <path key={`${tone}${k}`} d={d} fill={SHADES[tone][k]} />))}
          {flying.map((three, tone) => three.map((d, k) => d && <path key={`f${tone}${k}`} d={d} fill={PALE[tone][k]} />))}
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Prism */
const BRASS = { dark: "#9A6A12", mid: "#E0A211", light: "#FFE08A" };
const BEAM = 7; // width of the ray of white light
const far = ([x, y]: Corner, a: number, r: number): Corner => [x + Math.cos(a) * r, y + Math.sin(a) * r];
/** White light meets a prism and opens into its colours; the fan wanders over the grey object and gives it its colours. */
export const Prism: React.FC<PlayFx> = ({ size, children, ...fx }) => {
  const { t, W, H, isOn, isLite } = useSlowFx(fx, 0.8);
  const id = useId().replace(/:/g, "");
  if (fx.intensity === 0) return children;
  const now = isOn ? t : 0;
  const { corners, enter, lamp, face, rays } = prismAt(now);
  const comes = soft(now, 0, 14); // the prism is put there
  const lit = soft(now, 6, 16); // the lamp goes on: the ray runs in, then the fan opens
  const open = soft(now, 12, 24);
  const mid = rays[Math.floor(rays.length / 2)];
  // the fan fades out before it comes near the words below the object or the line above it
  const [upper, lower] = [rays[rays.length - 1].way, rays[0].way];
  const reach = Math.min(W > H ? 560 : 400, lower > 0 ? (212 - mid.to[1]) / Math.sin(lower) : 1e3, upper < 0 ? (mid.to[1] + 58) / Math.sin(-upper) : 1e3);
  // every colour leaves across the whole width of the ray: near the glass they still lie on each other and are white
  const start = (i: number): Corner => { const off = (i / (rays.length - 1) - 0.5) * BEAM; return [mid.to[0] + Math.sin(mid.way) * off, mid.to[1] - Math.cos(mid.way) * off]; };
  const wedges = rays.slice(0, -1).map((ray, i) => ({ color: ray.color, d: `${outline([start(i), far(start(i), ray.way, reach * open), far(start(i + 1), rays[i + 1].way, reach * open), start(i + 1)])}Z` }));
  const apart = BEAM / (rays[0].way - rays[rays.length - 1].way);
  const white = `${outline([start(0), far(mid.to, mid.way, apart), start(rays.length - 1)])}Z`;
  // what the fan has passed keeps its colour: a sector from the foot of the object up to the middle of the fan
  const passed = ramp(now, SWEEP[1], SWEEP[1] + 16);
  const top = passed > 0 ? mix(prismAt(SWEEP[1]).rays[Math.floor(rays.length / 2)].way, -1.7, passed ** 1.5) : mid.way;
  const sector = [mid.to, far(mid.to, 1.5, 900), far(mid.to, 0.9, 900), ...range(9).map((i) => far(mid.to, mix(0.9, top, i / 8), 900))];
  const px = `polygon(${sector.map(([x, y]) => `${((x * size) / 200).toFixed(2)}px ${((y * size) / 200).toFixed(2)}px`).join(",")})`;
  const back = far(enter, lamp + Math.PI, 900);
  const [bx, by] = [Math.sin(lamp) * (BEAM / 2), -Math.cos(lamp) * (BEAM / 2)];
  const beam = (k: number) => `${outline([[back[0] + bx * k, back[1] + by * k], [enter[0] + bx * k, enter[1] + by * k], [enter[0] - bx * k, enter[1] - by * k], [back[0] - bx * k, back[1] - by * k]])}Z`;
  const mirrored = 2 * face - lamp - Math.PI; // a few per cent of the light bounce off the first face
  const inner = corners.map(([x, y]): Corner => [mix(CENTRE[0], x, 0.72), mix(CENTRE[1], y, 0.72)]);
  const turn = (face * 180) / Math.PI;
  // no smoothing between the colours: half covered pixels would show as lines
  const fan = (strong: number) => <g shapeRendering="crispEdges">{wedges.map(({ color, d }, i) => <path key={color} d={d} fill={`url(#${id}${i})`} fillOpacity={(strong * open).toFixed(3)} />)}</g>;
  return (
    <>
      {/* no light, no colour */}
      {passed < 1 && <div style={{ filter: "grayscale(1) contrast(0.82) brightness(1.12)" }}>{children}</div>}
      <div style={passed < 1 ? { position: "absolute", left: 0, top: 0, clipPath: px, opacity: open } : { rotate: `${(0.8 * swellAt(now, SWEEP[1] + 16, 50)).toFixed(2)}deg`, transformOrigin: "50% 95%" }}>{children}</div>
      <OnObject size={size} isBehind>
        <defs>
          {wedges.map(({ color }, i) => <radialGradient key={color} id={`${id}${i}`} gradientUnits="userSpaceOnUse" cx={mid.to[0]} cy={mid.to[1]} r={reach}><stop offset="0" stopColor={color} /><stop offset="0.5" stopColor={color} stopOpacity="0.88" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>)}
        </defs>
        {fan(0.86)}
        <path d={white} fill="#FFFBEF" opacity={open} />
      </OnObject>
      <OnObject size={size}>
        {fan(0.4)}
        <g opacity={comes}>
          {/* the turntable of a spectroscope carries the prism */}
          <ellipse cx={CENTRE[0] + 3} cy={CENTRE[1] + 5} rx={SIDE * 0.72} ry={SIDE * 0.72} fill={INK} opacity="0.12" />
          <circle cx={CENTRE[0]} cy={CENTRE[1]} r={SIDE * 0.7} fill={BRASS.mid} stroke={INK} strokeWidth="2.8" />
          <path d={`M${CENTRE[0] - SIDE * 0.6} ${CENTRE[1] - 6}a${SIDE * 0.61} ${SIDE * 0.61} 0 0 1 ${SIDE * 0.5} ${-SIDE * 0.53}`} stroke={BRASS.light} strokeWidth="3" fill="none" />
          <circle cx={CENTRE[0]} cy={CENTRE[1]} r={SIDE * 0.53} fill="#F3F6FB" stroke={BRASS.dark} strokeWidth="1.4" />
          <g transform={`translate(${CENTRE[0]} ${CENTRE[1]}) rotate(${turn.toFixed(2)})`} stroke={INK} strokeLinecap="butt">
            <path d={range(72).filter((i) => i % 6).map((i) => { const a = (i * Math.PI) / 36; return `M${(Math.cos(a) * SIDE * 0.55).toFixed(2)} ${(Math.sin(a) * SIDE * 0.55).toFixed(2)}L${(Math.cos(a) * SIDE * 0.59).toFixed(2)} ${(Math.sin(a) * SIDE * 0.59).toFixed(2)}`; }).join("")} strokeWidth="0.7" />
            <path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M${(Math.cos(a) * SIDE * 0.55).toFixed(2)} ${(Math.sin(a) * SIDE * 0.55).toFixed(2)}L${(Math.cos(a) * SIDE * 0.63).toFixed(2)} ${(Math.sin(a) * SIDE * 0.63).toFixed(2)}`; }).join("")} strokeWidth="1.5" />
          </g>
          <path d={`M${CENTRE[0]} ${CENTRE[1] + SIDE * 0.58}l-3.4 7h6.8Z`} fill={COLORS.red} stroke={INK} strokeWidth="1.2" />
        </g>
        <g opacity={lit}>
          <path d={beam(1.9)} fill="#FFE08A" opacity="0.35" /><path d={beam(1.25)} fill="#FFD257" opacity="0.7" /><path d={beam(0.62)} fill="#FFFDF4" />
          {/* dust is seen only where light falls on it */}
          {!isLite && range(16).map((i) => {
            const way = 30 + ((pick(i, "dust") * 300 + now * (0.25 + 0.3 * pick(i, "slow"))) % 300);
            const [x, y] = far(enter, lamp + Math.PI, way);
            const off = Math.sin(now / 30 + i * 2.3) * 1.15;
            return <circle key={i} cx={(x + bx * off).toFixed(2)} cy={(y + by * off).toFixed(2)} r={mix(0.5, 1.2, pick(i, "size")).toFixed(2)} fill="#C48A1C" opacity={(0.4 + 0.4 * Math.sin(now / 22 + i)).toFixed(2)} />;
          })}
          <path d={`${outline([[enter[0] - bx, enter[1] - by], far(enter, mirrored, 58), [enter[0] + bx, enter[1] + by]])}Z`} fill="#FFD257" opacity="0.32" />
        </g>
        <g opacity={comes}>
          <path d={`${outline(corners)}Z`} fill="#DCEBFA" fillOpacity="0.86" stroke={INK} strokeWidth="3.2" />
          {corners.map((c, i) => { const n = (i + 1) % 3; const light = Math.sin((face + (i + 2) * 2.094)); return <path key={i} d={`${outline([c, corners[n], inner[n], inner[i]])}Z`} fill={light < 0 ? "#FFFFFF" : "#9DBBDF"} opacity={(0.35 + 0.45 * Math.abs(light)).toFixed(2)} />; })}
          <path d={`${outline(inner)}Z`} fill="none" stroke="#6D8FBC" strokeWidth="0.9" />
        </g>
        <g fill="none" opacity={open}>
          {rays.filter((_, i) => i % 5 === 0).map((r) => <path key={r.nm} d={outline([r.from, r.to])} stroke={r.color} strokeWidth="1.5" opacity="0.8" />)}
          <path d={outline([mid.from, [mix(mid.from[0], mid.to[0], 0.6), mix(mid.from[1], mid.to[1], 0.6)]])} stroke="#fff" strokeWidth="4" opacity="0.8" />
        </g>
        {/* dust in the fan lights up in the colour that meets it */}
        {!isLite && range(34).map((i) => {
          const across = pick(i, "hue");
          const ray = rays[Math.floor(across * rays.length)];
          const way = 50 + ((pick(i, "way") * 330 + now * mix(0.2, 0.6, pick(i, "drift"))) % (reach * 0.7));
          const [x, y] = far(start(Math.floor(across * rays.length)), ray.way + 0.01 * Math.sin(now / 23 + i), way);
          const see = Math.min(1 - ramp(y, 196, 208), ramp(y, -48, -34)) * open * (0.35 + 0.65 * Math.sin(now / 30 + i * 1.7) ** 2);
          return see > 0.05 && <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={mix(0.8, 2, pick(i, "mote")).toFixed(2)} fill={ray.color} stroke="#fff" strokeWidth="0.5" opacity={see.toFixed(2)} />;
        })}
        {[enter, mid.to].map(([x, y], i) => <path key={i} d={`M${x} ${y - 7}Q${x} ${y} ${x + 7} ${y}Q${x} ${y} ${x} ${y + 7}Q${x} ${y} ${x - 7} ${y}Q${x} ${y} ${x} ${y - 7}Z`} fill="#fff" stroke="#E0A211" strokeWidth="0.8" opacity={lit} transform={`rotate(${now * 0.7} ${x} ${y}) `} />)}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ WaveBreak */
const SEA = { light: "#A9DCF8", top: "#5AAFF0", deep: "#1F6FD6", far: "#2C6FC4", farTop: "#6FAFE8" };
const SAND = { light: "#F6DFA9", mid: "#EBC67F", dark: "#C99A4E", wet: "#B98A4A" };
/** A closed smooth line through the middles between the points. */
const smooth = (points: readonly Corner[]) => {
  const n = points.length;
  const half = (i: number) => { const [a, b] = [points[i % n], points[(i + 1) % n]]; return `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`; };
  return `M${half(n - 1)}${points.map((p, i) => `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${half(i)}`).join("")}Z`;
};
/** Foam as clumps of bubbles: all dark rims first, then all white, so that neighbours grow together. */
const Foam: React.FC<{ flecks: Fleck[]; dx?: number; dy?: number; rim: string; share?: number }> = ({ flecks, dx = 0, dy = 0, rim, share = 1 }) => {
  const sizes = [3.2, 5, 7.4, 10.4];
  const paths = sizes.map(() => "");
  const gloss = sizes.map(() => "");
  for (const f of flecks) {
    if (pick(f.id, "foam") > share) continue;
    const life = 70 + 90 * pick(f.id, "life");
    const left = 1 - f.age / life;
    if (left <= 0) continue;
    // it is made small, gets fluffy, then bursts bubble by bubble
    const big = Math.min(1, f.age / 7) * Math.min(1, left * 2.2) * Math.min(1, f.ends / 9) * (1.1 + 2.6 * pick(f.id, "big") ** 2);
    const k = Math.min(3, Math.floor(big));
    if (big < 0.35) continue;
    const spot = `M${(f.x + dx).toFixed(2)} ${(f.y + dy).toFixed(2)}h.05`;
    paths[k] += spot;
    if (k > 1) gloss[k] += `M${(f.x + dx + sizes[k] * 0.12).toFixed(2)} ${(f.y + dy + sizes[k] * 0.2).toFixed(2)}h.05`;
  }
  return (
    <g fill="none">
      {sizes.map((w, i) => <path key={i} d={paths[i]} stroke={rim} strokeWidth={w + 3} />)}
      {sizes.map((w, i) => <path key={i} d={paths[i]} stroke="#fff" strokeWidth={w} />)}
      {sizes.map((w, i) => gloss[i] && <path key={i} d={gloss[i]} stroke="#D5E8FA" strokeWidth={w * 0.55} />)}
    </g>
  );
};
const BEACH = range(97).map((i): Corner => { const x = -720 + i * 17; return [x, sandAt(x)]; });
const SPLASH = 33; // the jet hits the shallow water in front of the object
/** Drops of the splash fly in arcs, from where the second jet jumps up; later the object drips. Big and small ones. */
const drops = (t: number) => {
  const d = ["", ""];
  for (let i = 0; i < 52; i++) {
    const wait = 20 * pick(i, "when");
    const age = t - SPLASH - wait;
    const vx = 0.6 + 4.2 * pick(i, "far") ** 1.4;
    const vy = 3 + 6.4 * pick(i, "high") ** 1.3;
    const x = 34 + 5.6 * wait + 22 * (pick(i, "from") - 0.5) + vx * age;
    const y = 170 - vy * age + (0.45 * age * age) / 2;
    if (age > 0 && y < 184) d[i % 3 ? 1 : 0] += `M${x.toFixed(2)} ${y.toFixed(2)}l${(vx * 0.6).toFixed(2)} ${((0.45 * age - vy) * 0.6).toFixed(2)}`;
  }
  for (let i = 0; i < 16; i++) {
    const age = t - 76 - 74 * pick(i, "drip") ** 1.4;
    const y = 158 + 12 * pick(i, "edge") + (0.45 * Math.max(0, age - 6) ** 2) / 2;
    if (age > 0 && y < 186) d[1] += `M${mix(40, 160, pick(i, "side")).toFixed(2)} ${y.toFixed(2)}v${(1 + Math.max(0, age - 6) * 0.5).toFixed(2)}`;
  }
  return d;
};
/** A sea wave rolls in, curls, breaks over the foot of the object, lifts it, runs up the sand and pours back as foam. */
export const WaveBreak: React.FC<PlayFx> = ({ size, children, ...fx }) => {
  const { t, isOn, isLite } = useSlowFx(fx, 0.8);
  const id = useId().replace(/:/g, "");
  if (fx.intensity === 0) return children;
  const now = isOn ? t : 0;
  const water = waterAt(now).map(smooth).join("");
  const back = waterAt(Math.max(0, now - 5)).map(smooth).join(""); // farther away along the beach the same wave is a little later
  const flecks = foamAt(now);
  const spray = drops(now);
  const { lift, tilt } = floatAt(now);
  const calm = Math.max(0, now - WAVE_FRAMES); // when it is over the water still breathes
  const breath = 0.8 * Math.sin(calm / 16) * Math.min(1, calm / 20);
  const ground = `M${BEACH.map(([x, y]) => `${x} ${y.toFixed(2)}`).join("L")}`;
  return (
    <>
      <OnObject size={size} isBehind>
        <defs>
          <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="215"><stop offset="0" stopColor={SEA.farTop} /><stop offset="1" stopColor={SEA.far} /></linearGradient>
          <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="440"><stop offset="0" stopColor={SAND.light} /><stop offset="0.3" stopColor={SAND.mid} /><stop offset="0.55" stopColor={SAND.mid} stopOpacity="0.8" /><stop offset="0.8" stopColor={SAND.mid} stopOpacity="0.28" /><stop offset="1" stopColor={SAND.mid} stopOpacity="0" /></linearGradient>
        </defs>
        {/* the beach behind, then the wave farther away */}
        <g transform="translate(-10 -9)">
          <path d={`${ground}V440H-720Z`} fill={`url(#${id}s)`} /><path d={ground} stroke={INK} strokeWidth="2.6" fill="none" />
          <g transform={`translate(0 ${breath.toFixed(2)})`}>
            <path d={back} fillRule="evenodd" fill={`url(#${id}f)`} stroke={INK} strokeWidth="2.6" />
            {!isLite && <Foam flecks={foamAt(Math.max(0, now - 5))} rim="#2C5F9E" share={0.55} />}
          </g>
        </g>
      </OnObject>
      <div style={{ translate: `0px ${((-lift * size) / 200).toFixed(2)}px`, rotate: `${tilt.toFixed(2)}deg`, transformOrigin: "50% 92%" }}>{children}</div>
      <OnObject size={size}>
        <defs>
          <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="222"><stop offset="0" stopColor={SEA.light} /><stop offset="0.45" stopColor={SEA.top} /><stop offset="1" stopColor={SEA.deep} /></linearGradient>
          <clipPath id={`${id}c`}><path d={water || "M0 0"} clipRule="evenodd" /></clipPath>
        </defs>
        <g transform={`translate(0 ${breath.toFixed(2)})`}>
          <path d={water} fillRule="evenodd" fill={`url(#${id}w)`} fillOpacity="0.84" />
          <g clipPath={`url(#${id}c)`} fill="none">
            {/* light falls through the thin crest; below, bands that follow the surface */}
            <path d={water} stroke="#DDF3FF" strokeWidth="9" opacity="0.75" />
            {!isLite && [11, 21, 33].map((y, i) => <path key={y} d={water} transform={`translate(${i * 3} ${y})`} stroke={["#C5E8FC", "#8CCBF6", "#5EA9EE"][i]} strokeWidth={2.6 - i * 0.4} strokeDasharray={["46 14 18 30", "30 26 64 20", "22 40 40 34"][i]} strokeDashoffset={-now * (1.6 - i * 0.4)} opacity="0.8" />)}
          </g>
          <path d={water} fill="none" stroke={INK} strokeWidth="3.2" />
          <Foam flecks={flecks} rim={INK} share={isLite ? 0.5 : 1} />
        </g>
        {spray.flatMap((d, i) => [[INK, 6.4 - i * 2.2], [SEA.light, 3.8 - i * 1.8]].map(([c, w]) => <path key={`${c}${i}`} d={d} stroke={String(c)} strokeWidth={w} fill="none" />))}
        <path d={`${ground}V440H-720Z`} fill={`url(#${id}s)`} />
        <path d={ground} transform="translate(0 4.5)" stroke={SAND.wet} strokeWidth="7" opacity="0.5" fill="none" />
        <path d={ground} stroke={INK} strokeWidth="3.2" fill="none" />
        {/* old layers of sand, one tide on the other */}
        {[34, 62, 96].map((y, i) => <path key={y} d={`M${BEACH.map(([x, h]) => `${x} ${(h * 0.45 + FOOT * 0.55 + y + 5 * Math.sin(x / 47 + i * 2) + 3 * Math.sin(x / 19 + i)).toFixed(2)}`).join("L")}`} stroke={SAND.dark} strokeWidth={3 - i * 0.5} strokeDasharray={["90 16 40 22", "60 30 120 26", "44 40 70 30"][i]} opacity={0.5 - i * 0.13} fill="none" />)}
        {/* marram grass holds the dune; the wind and the gust before the wave bend it */}
        {[196, 214, 262, 318, 372, 430].map((x, i) => {
          const bend = 5 * Math.sin(now / 13 + i * 1.3) + 9 * Math.sin(Math.PI * ramp(now, 20, 74));
          return <g key={x} fill="none" strokeLinecap="round">{[[INK, 5], ["#5E9B4A", 2.4]].map(([c, w]) => <path key={c} d={range(5).map((q) => `M${x + q * 3 - 6} ${(sandAt(x + q * 3 - 6) + 1).toFixed(2)}q${((q - 2) * 2.5).toFixed(2)} -14 ${((q - 2) * 6 + bend).toFixed(2)} ${-22 - ((q * 7 + i * 5) % 9)}`).join("")} stroke={String(c)} strokeWidth={w} />)}</g>;
        })}
        {/* grains, pebbles, a starfish and shells, half buried */}
        <path d={range(isLite ? 60 : 170).map((i) => { const x = mix(-430, 560, pick(i, "grain")); return `M${x.toFixed(2)} ${(sandAt(x) + 9 + 62 * pick(i, "deep") ** 1.6).toFixed(2)}h.05`; }).join("")} stroke={SAND.dark} strokeWidth="2.4" opacity="0.75" fill="none" />
        {range(11).map((i) => { const x = -400 + i * 92 + 40 * pick(i, "pebble"); const r = mix(2.6, 6, pick(i, "stone")); return <ellipse key={i} cx={x} cy={sandAt(x) + 13 + 22 * pick(i, "low")} rx={r * 1.5} ry={r} fill={["#C9D1DE", "#9AA3B2", "#E7D3B1"][i % 3]} stroke={INK} strokeWidth="2" />; })}
        <g transform={`translate(28 ${FOOT + 22}) rotate(14)`} stroke={INK} strokeLinejoin="round">
          <path d={`${outline(range(10).map((i): Corner => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 5.4 : 12.5; return [Math.cos(a) * r, Math.sin(a) * r]; }))}Z`} fill="#F08A4B" strokeWidth="2.6" />
          <path d={range(5).map((i) => { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; return [3, 6, 9].map((r) => `M${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}h.05`).join(""); }).join("")} stroke="#FFE0C2" strokeWidth="1.8" />
        </g>
        <g transform={`translate(172 ${FOOT + 19}) rotate(-18)`} stroke={INK} strokeWidth="2.4"><path d="M-11 6Q-13 -9 0 -11Q13 -9 11 6L3 9H-3Z" fill="#FBD3CF" /><path d="M0 8V-10M-3 8L-7 -8M3 8L7 -8" stroke="#D98A86" strokeWidth="1.5" /></g>
        <g transform={`translate(108 ${FOOT + 58}) rotate(-24)`} opacity="0.75">
          <path d="M15 4A15 15 0 1 1 -2 -14Q6 -12 6 -5" fill="#D9B98A" stroke={INK} strokeWidth="2.4" />
          <path d="M9 3A9 9 0 1 1 -2 -8A5 5 0 1 1 -4 3" fill="none" stroke="#8D6A3A" strokeWidth="1.8" />
          <path d={range(9).map((i) => { const a = 0.5 + i * 0.56; return `M${(Math.cos(a) * 10).toFixed(2)} ${(Math.sin(a) * 10).toFixed(2)}L${(Math.cos(a) * 14).toFixed(2)} ${(Math.sin(a) * 14).toFixed(2)}`; }).join("")} stroke="#8D6A3A" strokeWidth="1.3" />
        </g>
      </OnObject>
    </>
  );
};
