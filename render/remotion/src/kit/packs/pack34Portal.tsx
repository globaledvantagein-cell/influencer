import React, { useId, useMemo } from "react";
import { INK, type ObjectFx, type SceneFx, useFx } from "../vfxTools";
import { type Kind, paintCastle, paintChurch, paintHouse, paintTree, type Tone } from "./pack34Houses";
import { Baked, type Box, boxOf, type C, cloud, curve, down, freeAt, hump, LEAVES, mix, n1, n2, oval, type P, type Page, pageOf, type Paint, Paper, poly, put, range, rnd, round, soft, TAU, wipe } from "./pack34Page";
import { rush, type Shell, shellOf, UpperRing } from "./pack34Shell";

/**
 * portalOpen: a tunnel of paper rings opens in depth round the object. Behind it, far away and in full sun, an old German town under its
 * castle; the inner rings turn slowly against each other, the outer ones frame the whole page and carry a town cut out of paper
 * (pack34Shell). Light and small papers stream out towards us and part before the words. One vanishing point for everything.
 */
type Portal = { page: Page; x: number; y: number; R: number; r0: number; fade: readonly [number, number]; band: number };
const RINGS = 6;
/** Colours of the turning rings, from the far one to the near one. */
const RING_TONES = ["#FFF6DC", "#FFE08A", "#FFC53D", "#8DB6FA", "#1F6FEB", "#1554C0"];

const portalOf = (page: Page): Portal => {
  const { isShort, object, text, W, hasObject } = page;
  const [top, foot] = [isShort ? 274 : 14, hasObject ? text.top : text.top + 60];
  const R = Math.max(150, Math.min(W / 2 - 22, isShort ? 505 : 470, (foot - top) * 0.76));
  const band = R * 0.036;
  return { page, x: W / 2, y: Math.max(top + R, object.y + object.size * 0.42), R, r0: R - band * RINGS, fade: [foot - Math.min(150, R * 0.42), foot - 14], band };
};
/** How far the portal is open: it stands open at once and widens to its full size in the seconds after it. */
const openAt = (t: number) => 0.62 * soft(t, -8, 34) + 0.38 * soft(t, 34, 118);

/* ------------------------------------------------------------------ the far town */
const RED_ROOF = { beam: "#8A5236", line: "#5B3B34", glass: "#7FA6D9", frame: "#FFFFFF" };
const FAR: Tone[] = [
  { wall: "#FFF3DC", shade: "#EBD3AE", roof: "#EE7F4F", roofDark: "#D4603A", ...RED_ROOF },
  { wall: "#FFFFFF", shade: "#D9DEEA", roof: "#E56B45", roofDark: "#C24E32", ...RED_ROOF },
  { wall: "#FBD9C6", shade: "#E3B49C", roof: "#D9593B", roofDark: "#B5432C", ...RED_ROOF },
  { wall: "#FFE3A0", shade: "#EBC26C", roof: "#E9764A", roofDark: "#C95A38", ...RED_ROOF },
  { wall: "#FFF8EA", shade: "#DDD6CC", roof: "#6C86B4", roofDark: "#4F6A99", beam: "#6A4A3A", line: "#46506B", glass: "#7FA6D9", frame: "#FFFFFF" },
];
const CASTLE: Tone = { wall: "#F6EAD8", shade: "#D9C6AE", roof: "#7C97C2", roofDark: "#6480AD", beam: "#9A7A66", line: "#7C7F98", glass: "#8FAAD0", frame: "#FFFFFF" };
const TREES = ["#7CC08A", "#5DA872", "#A5DBA9", "#4C8A62"] as const;
const KINDS: Kind[] = ["timber", "eaves", "step", "timber", "plain"];

const paintSky = (c: C, { x, y, r0 }: Portal, box: Box) => {
  c.fillStyle = down(c, y - r0, y + r0 * 0.5, [0, "#5FA8F5"], [0.45, "#A9D4FC"], [0.75, "#FFF0C9"], [1, "#FFE2A0"]);
  c.fillRect(box.x, box.y, box.w, box.h);
  const [sx, sy] = [x + r0 * 0.42, y - r0 * 0.34];
  c.fillStyle = round(c, sx, sy, 0, r0 * 0.95, [0, "rgba(255,250,225,1)"], [0.16, "rgba(255,244,200,.9)"], [0.45, "rgba(255,236,170,.38)"], [1, "rgba(255,236,170,0)"]);
  c.fillRect(box.x, box.y, box.w, box.h);
  put(c, oval(sx, sy, r0 * 0.085), { fill: "#FFFDF2" });
  for (const [cx, cy, w, a] of [[-0.62, -0.5, 0.5, 0.95], [0.1, -0.74, 0.42, 0.85], [0.78, -0.02, 0.5, 0.9], [-0.92, -0.12, 0.44, 0.8], [-0.2, -0.3, 0.3, 0.6]]) put(c, cloud(x + cx * r0, y + cy * r0, w * r0, `pc${cx}`), { fill: "#FFFFFF", a });
};
const paintHills = (c: C, { x, y, r0 }: Portal, box: Box) => {
  const at = (u: number, v: number): P => [x + u * r0, y + v * r0];
  const foot = `V${box.y + box.h}H${box.x}Z`;
  put(c, `${curve(range(15).map((i) => { const u = -1.25 + i * 0.18; return at(u, 0.07 * Math.sin(u * 2.3 + 0.7) + 0.04 * Math.sin(u * 5.1)); }))}${foot}`, { fill: "#B8D9EC", line: "#8FB9D6", width: 2 });
  // the castle hill to the left of the object, lower hills to the right
  put(c, `${curve([at(-1.3, 0.3), at(-1, 0.02), at(-0.82, -0.16), at(-0.6, -0.17), at(-0.4, -0.03), at(-0.1, 0.2), at(0.3, 0.26), at(0.62, 0.08), at(0.95, 0.02), at(1.3, 0.12)])}${foot}`, { fill: down(c, y - r0 * 0.2, y + r0 * 0.4, [0, "#9AD0A0"], [1, "#CDEBC2"]), line: "#5E9A78", width: 2.2 });
  for (const i of range(26)) { const u = -1.05 + rnd(`ph${i}`) * 0.95; const [tx, ty] = at(u, -0.1 + Math.abs(u + 0.7) * 0.42 + rnd(`pj${i}`) * 0.08); paintTree(c, tx, ty, r0 * rnd(`pk${i}`, 0.07, 0.12), `ph${i}`, TREES, 1.4); }
  for (const i of range(14)) { const [tx, ty] = at(0.45 + rnd(`pr${i}`) * 0.7, 0.14 + rnd(`ps${i}`) * 0.1); paintTree(c, tx, ty, r0 * rnd(`pt${i}`, 0.07, 0.11), `pr${i}`, TREES, 1.4); }
  const [cx, cy] = at(-0.7, -0.15);
  paintCastle(c, cx, cy, r0 * 0.36, CASTLE, Math.max(1.2, r0 * 0.0052));
};
/** Four rows of houses, each nearer, lower and larger than the one behind it, with trees and two churches between them. */
const paintTown = (c: C, { x, y, r0 }: Portal) => {
  const pen = Math.max(1.1, r0 * 0.0052);
  for (const row of range(4)) {
    const [size, foot] = [r0 * (0.155 + row * 0.045), y + r0 * (0.2 + row * 0.15)];
    const n = Math.ceil((r0 * 2.3) / (size * 1.12));
    for (const i of range(n)) {
      const [some, hx] = [(what: string, a = 0, b = 1) => rnd(`p${what}${row}-${i}`, a, b), x + (i - (n - 1) / 2) * size * 1.12];
      const lift = (some("y", -0.12, 0.12) + Math.sin(i * 1.3 + row) * 0.12) * size;
      if (some("w") < 0.2) { paintTree(c, hx, foot + lift, size * 0.9, `pw${row}${i}`, TREES, pen); continue; }
      paintHouse(c, { kind: KINDS[Math.floor(some("z") * 5)], x: hx + some("x", -0.1, 0.1) * size, y: foot + lift + size * 0.3, w: size * some("v", 0.8, 1), h: size * some("u", 0.75, 1.1), r: size * some("q", 0.6, 0.8), tone: FAR[Math.floor(some("o") * FAR.length)], pen, side: hx > x ? -1 : 1, seed: `p${row}${i}` });
    }
    if (row === 1) { paintChurch(c, x + r0 * 0.68, foot + size * 0.2, r0 * 0.12, r0 * 0.68, FAR[4], pen, -1); paintChurch(c, x - r0 * 0.36, foot + size * 0.2, r0 * 0.095, r0 * 0.46, FAR[0], pen, 0); }
  }
};
/** Everything behind the rings is cut to the round opening and ends softly above the words. */
const cutRound = (paint: (c: C, portal: Portal, box: Box) => void, portal: Portal, box: Box): Paint => (c) => {
  c.save();
  c.beginPath();
  c.arc(portal.x, portal.y, portal.r0 + portal.band * 2.4, 0, TAU);
  c.clip();
  paint(c, portal, box);
  c.restore();
  wipe(c, box, portal.fade[0], portal.fade[1]);
};

/* ------------------------------------------------------------------ what flies */
/** Papers and dots of light on their way out: straight at us from the far end of the tunnel, a little in a spiral. */
const flightAt = (i: number, seed: string, time: number, life: number) => {
  const long = life * rnd(`${seed}l${i}`, 0.85, 1.25);
  const age = time + (rnd(`${seed}s${i}`) + 4) * long;
  const p = (age % long) / long;
  return { p, a: rnd(`${seed}a${i}`) * TAU + 0.55 * p + Math.floor(age / long) * 2.4, far: 34 * Math.exp(3.75 * p), age };
};
const Papers: React.FC<{ portal: Portal; t: number; count: number; from: number; to: number; seed: string }> = ({ portal: { page, x, y }, t, count, from, to, seed }) => {
  const time = rush(t);
  const k = page.isShort ? 1 : 0.8;
  return <>{range(count).map((i) => {
    const { p, a, far, age } = flightAt(i, seed, time, 190);
    const [px, py] = [x + Math.cos(a) * far * k, y + Math.sin(a) * far * k];
    const seen = soft(far * k, from, from * 1.25 + 20) * (1 - soft(far * k, to * 0.86, to)) * (1 - soft(p, 0.93, 1)) * freeAt(page, px, py, 60, 26 + far * 0.03) * soft(t, 0, 26);
    if (seen < 0.02 || px < -80 || px > page.W + 80 || py > page.H + 80 || py < -80) return null;
    return <Paper key={i} leaf={LEAVES[i % LEAVES.length]} x={px} y={py} k={(9 + far * 0.105) * k * rnd(`${seed}k${i}`, 0.75, 1.15)} turn={[age * rnd(`${seed}u${i}`, 0.012, 0.03) + i, age * rnd(`${seed}v${i}`, 0.01, 0.026) + i * 2, a + age * 0.006]} seen={seen} />;
  })}</>;
};
const Sparks: React.FC<{ portal: Portal; t: number; count: number }> = ({ portal: { page, x, y }, t, count }) => {
  const time = rush(t);
  const paths = ["", "", ""];
  for (const i of range(count)) {
    const { p, a, far } = flightAt(i, "sp", time, 150);
    const [px, py] = [x + Math.cos(a) * far, y + Math.sin(a) * far];
    const r = (1.2 + far * 0.0085) * soft(p, 0.05, 0.25) * (1 - soft(p, 0.9, 1)) * freeAt(page, px, py, 50, 12) * soft(t, 0, 26);
    if (r > 0.3) paths[i % 3] += `M${n2(px - r)} ${n2(py)}a${n2(r)} ${n2(r)} 0 1 1 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 1 ${n2(-2 * r)} 0Z`;
  }
  return <>{["#FFC53D", "#FFFFFF", "#FFE08A"].map((fill, i) => <path key={fill} d={paths[i]} fill={fill} stroke={i === 1 ? "#6FA3F7" : "#E0A211"} strokeWidth="1.400" />)}</>;
};

/** The six rings that turn: the far ones have the smaller opening, and while the portal opens they all draw back to its rim. */
const Rings: React.FC<{ portal: Portal; t: number; id: string }> = ({ portal: { x, y, R, r0, band, fade, page }, t, id }) => {
  const [open, turn, come] = [openAt(t), rush(t), soft(t, 0, 24)];
  const corners = page.isShort ? 168 : 132;
  const paint = (i: number) => `url(#${id}r${i})`;
  return (
    <>
      <defs>
        {[...RING_TONES, INK, "#FFFFFF", "#08163C"].map((color, i) => <linearGradient key={i} id={`${id}r${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={n1(fade[0])} y2={n1(fade[1])}><stop offset="0" stopColor={color} /><stop offset="0.500" stopColor={color} stopOpacity="0.550" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>)}
      </defs>
      {range(RINGS).map((i) => {
        const r = (r0 + band * i) * mix(0.42 + i * 0.075, 1, soft(open * 1.25 - (RINGS - 1 - i) * 0.05, 0, 1));
        const teeth = 20 + i * 4;
        const phase = (i % 2 ? -1 : 1) * turn * (0.0062 - i * 0.0005);
        const depth = band * (i === RINGS - 1 ? 0.12 : 0.34);
        const around = (a: number, m: number): P => [x + Math.cos(a) * m, y + Math.sin(a) * m];
        const edge = poly(...range(corners).map((q) => { const a = (q / corners) * TAU; return around(a, r + depth * Math.cos(teeth * (a - phase))); }));
        const holes = range(teeth).map((q) => { const [hx, hy] = around((q / teeth) * TAU + phase, r + band * mix(1.5, 0.62, open)); return oval(hx, hy, band * (q % 2 ? 0.13 : 0.2)); }).join("");
        return (
          <g key={i} opacity={come < 1 ? n2(come) : undefined}>
            <path d={edge} fill="none" stroke={paint(8)} strokeWidth={n1(band * 1.5)} strokeOpacity="0.100" /><path d={edge} fill="none" stroke={paint(8)} strokeWidth={n1(band * 0.8)} strokeOpacity="0.140" />
            <path d={`${edge}${oval(x, y, R - (i === RINGS - 1 ? 0 : band * 0.2))}`} fill={paint(i)} fillRule="evenodd" stroke={paint(6)} strokeWidth={n1(Math.max(2.2, band * 0.19))} />
            <path d={holes} fill={paint(i === 0 ? 2 : i > 3 ? 7 : i - 1)} stroke={paint(6)} strokeWidth="1.400" />
          </g>
        );
      })}
    </>
  );
};

type Plan = { portal: Portal; box: Box; shell: Shell; sky: Paint; hills: Paint; town: Paint };
export const PortalScene: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, isLite, seen } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { zone } = props;
  const plan = useMemo<Plan>(() => {
    const page = pageOf(zone, W, H);
    const portal = portalOf(page);
    const wide = portal.r0 + portal.band * 3;
    const box = boxOf(portal.x - wide, portal.y - wide, portal.x + wide, portal.fade[1] + 6);
    return { portal, box, shell: shellOf(page, portal.y, portal.R), sky: cutRound(paintSky, portal, box), hills: cutRound(paintHills, portal, box), town: cutRound(paintTown, portal, box) };
  }, [zone, W, H]);
  if (!isOn) return null;
  const { portal, box, shell, sky, hills, town } = plan;
  const { x, y, R, r0, fade, page } = portal;
  const [open, come] = [openAt(t), soft(t, 0, 24)];
  const drift = Math.sin(t * 0.011);
  // the far planes come a little nearer all the time and pass each other: the town is far away, the rings are near
  const plane = (side: number, near: number): React.CSSProperties => ({ transformOrigin: `${n1(x - box.x)}px ${n1(y - box.y)}px`, transform: `translate(${n2(drift * side)}px, ${n2((1 - open) * near)}px) scale(${(0.965 + 0.045 * (1 - Math.exp(-t / 260)) * (1 + near / 40)).toFixed(4)})` });
  const glow = 0.75 + 0.25 * hump(t - 30, 110) + 0.05 * Math.sin(t * 0.05);
  const low = Math.min(r0, fade[0] - y + r0 * 0.2);
  const layer = { width: W, height: H, style: { position: "absolute", overflow: "visible" } as const, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: seen < 1 ? seen : undefined }}>
      <svg {...layer}>
        <defs><radialGradient id={`${id}g`}><stop offset="0.300" stopColor="#FFE39A" stopOpacity="0.950" /><stop offset="0.620" stopColor="#FFE9B4" stopOpacity="0.420" /><stop offset="1" stopColor="#FFF3D6" stopOpacity="0" /></radialGradient></defs>
        <circle cx={n1(x)} cy={n1(y)} r={n1(R * 1.62 * mix(0.7, 1, open))} fill={`url(#${id}g)`} opacity={n2(come * glow)} />
      </svg>
      <div style={{ position: "absolute", inset: 0, opacity: come < 1 ? come : undefined }}>
        <Baked box={box} paint={sky} style={plane(3, 0)} />
        <Baked box={box} paint={hills} style={plane(-4, 8)} />
        <Baked box={box} paint={town} style={plane(-9, 20)} />
      </div>
      <svg {...layer}>
        <defs><radialGradient id={`${id}b`} gradientUnits="userSpaceOnUse" cx={n1(x)} cy={n1(y)} r={n1(R)}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.550" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient></defs>
        <path d={range(9).map((i) => { const a = (i / 9) * TAU + t * 0.0022; const b = rnd(`beam${i}`, 0.05, 0.1); return poly([x, y], [x + Math.cos(a - b) * r0, y + Math.sin(a - b) * (Math.sin(a) > 0 ? low : r0)], [x + Math.cos(a + b) * r0, y + Math.sin(a + b) * (Math.sin(a) > 0 ? low : r0)]); }).join("")} fill={`url(#${id}b)`} opacity={n2(0.7 * come)} />
        <Rings portal={portal} t={t} id={id} />
        <Sparks portal={portal} t={t} count={isLite ? 50 : 120} />
        <Papers portal={portal} t={t} count={isLite ? 24 : 54} from={70} to={page.isShort ? 700 : 620} seed="near" />
        {[0, 1].map((i) => <UpperRing key={i} shell={shell} i={i} t={t} />)}
      </svg>
      {shell.layers.map((cut, i) => {
        const here = soft(t, 8, 30);
        const up = (1 - soft(t, 6 + i * 5, 38 + i * 5)) * (70 + i * 34) * shell.k + 2.5 * Math.sin(t * 0.017 + i);
        const sway = Math.sin(rush(t) * 0.0085 + i * 1.7) * cut.turn * 11 * shell.k;
        return (
          <React.Fragment key={i}>
            <Baked box={cut.box} paint={cut.paint} style={{ opacity: here, transform: `translate(${n2(sway)}px, ${n2(up)}px)` }} />
            {i === 1 && <svg {...layer}><Papers portal={portal} t={t} count={isLite ? 14 : 30} from={page.isShort ? 520 : 470} to={1500} seed="low" />{[2, 3].map((q) => <UpperRing key={q} shell={shell} i={q} t={t} />)}</svg>}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Round the object: a few papers circle it, in front and behind, and light lies at its back. */
export const PortalPapers: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const time = rush(t);
  const all = range(9).map((i) => {
    const a = (i / 9) * TAU + time * 0.0125;
    const y = 96 + Math.sin(a) * 26 - 52 * Math.sin(a * 2 + i * 1.7);
    return { i, isFront: Math.sin(a) > 0, x: 100 + Math.cos(a) * (104 + 12 * Math.sin(i * 2.1)), y: Math.max(26 - room, y), k: 15 + 5 * Math.sin(a), here: soft(t, 8 + i * 5, 34 + i * 5) };
  });
  const draw = (isFront: boolean) => all.filter((q) => q.isFront === isFront).map(({ i, x, y, k, here }) => <Paper key={i} leaf={LEAVES[(i * 2 + 1) % LEAVES.length]} x={x} y={y} k={k} turn={[time * 0.02 + i, time * 0.016 + i * 2.2, i]} seen={here * (isFront ? soft(Math.abs(x - 100), 58, 78) : 1)} />);
  const board = { width: size, height: size, viewBox: "0 0 200 200" };
  return (
    <>
      <svg {...board} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: seen, zIndex: -1 }}>
        <defs><radialGradient id={`${id}f`}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.900" /><stop offset="0.500" stopColor="#FFFFFF" stopOpacity="0.520" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="100" cy="112" rx={n1(92 + 3 * Math.sin(t * 0.03))} ry="88" fill={`url(#${id}f)`} opacity={n2(soft(t, 0, 26) * 0.5)} />
        {draw(false)}
      </svg>
      <svg {...board} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: seen }}>{draw(true)}</svg>
    </>
  );
};
