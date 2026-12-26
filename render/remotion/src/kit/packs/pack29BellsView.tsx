import React, { useId, useMemo } from "react";
import { useKitConfig } from "../clock";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { LayerFloor } from "./layerTools";
import { type Bell, COUNT, enterOf, FLIGHT, type Garland, garlandOf, lightsOf, type State, stateOf } from "./pack29Bells";
import { CARD, JobCard, LETTERS } from "./pack29Card";
import { ellipse, hump, n1, n2, nudge, open, type P, type Page, pageOf, plate, poly, rnd, soft } from "./pack29Page";

const LIGHTS = ["#FFC46B", "#FFE3A1", "#FF9A6B", "#FFD07A", "#FFB3C4"] as const;
const RIBBONS = [["#DD1F26", "#A8141A"], ["#1F6FEB", "#1554C0"], ["#22A05A", "#17804A"], ["#7A5AE0", "#5638B0"], ["#E8484A", "#A01C22"]] as const;
const FLAGS = ["#1F6FEB", "#DD1F26", "#FFC53D", "#22A05A"] as const;

/* ------------------------------------------------------------------ one bell */
/** Outline of a cast bell with mouth radius 1: crown, shoulder, waist, sound bow, lip. Its height is 1.6 times that radius. */
const BODY = "M-1 0C-0.930 -0.060 -0.840 -0.200 -0.770 -0.420C-0.700 -0.660 -0.660 -0.900 -0.620 -1.130C-0.580 -1.360 -0.420 -1.500 0 -1.540C0.420 -1.500 0.580 -1.360 0.620 -1.130C0.660 -0.900 0.700 -0.660 0.770 -0.420C0.840 -0.200 0.930 -0.060 1 0C0.820 0.170 0.420 0.210 0 0.210C-0.420 0.210 -0.820 0.170 -1 0Z";
const band = (y: number, wide: number, sag: number) => `M${-wide} ${y}C${-wide * 0.6} ${y + sag} ${wide * 0.6} ${y + sag} ${wide} ${y}`;
const SHINE = "M-0.800 -0.090C-0.690 -0.300 -0.630 -0.600 -0.560 -1.050C-0.530 -1.240 -0.460 -1.330 -0.340 -1.400C-0.420 -1.200 -0.440 -0.700 -0.560 -0.100Z";
const SHADE = "M1 0C0.930 -0.060 0.840 -0.200 0.770 -0.420C0.700 -0.660 0.660 -0.900 0.620 -1.130C0.580 -1.360 0.420 -1.500 0.160 -1.530C0.420 -1.300 0.420 -0.600 0.560 0.150C0.800 0.120 0.930 0.070 1 0Z";

const BellView: React.FC<{ bell: Bell; hang: P; turn: number; clap: number; id: string; rung: number; isBig: boolean }> = ({ bell: { r, cord, tone }, hang: [x, y], turn, clap, id, rung, isBig }) => {
  const glow = nudge(rung, 9);
  const line = 4.4 / r;
  const [main, dark] = RIBBONS[tone];
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n2((-turn * 180) / Math.PI)})`}>
      <path d={`M0 0V${n1(cord)}`} stroke={INK} strokeWidth={n1(4 + r * 0.05)} /><path d={`M0 0V${n1(cord)}`} stroke="#E9C58D" strokeWidth={n1(1.6 + r * 0.03)} />
      <g transform={`translate(0 ${n1(cord + r * 1.72)}) scale(${n2(r)})`} strokeLinejoin="round">
        {/* the loop, the clapper that hangs inside, the dark mouth, the bell over it */}
        <path d="M-0.150 -1.500V-1.660A0.150 0.150 0 0 1 0.150 -1.660V-1.500" fill="none" stroke={INK} strokeWidth={0.2} /><path d="M-0.150 -1.500V-1.660A0.150 0.150 0 0 1 0.150 -1.660V-1.500" fill="none" stroke="#F2B632" strokeWidth={0.09} />
        <path d={ellipse(0, 0.02, 0.96, 0.2)} fill="#5A3606" stroke={INK} strokeWidth={line} />
        <g transform={`rotate(${n2((-(clap - turn) * 180) / Math.PI)} 0 -1.150)`}><path d="M0 -0.300V0.120" stroke={INK} strokeWidth="0.12" /><circle cy="0.2" r="0.17" fill="#B7C3D8" stroke={INK} strokeWidth={line} /><circle cx="-0.05" cy="0.15" r="0.05" fill="#FFFFFF" /></g>
        <path d={BODY} fill={`url(#${id}brass)`} stroke={INK} strokeWidth={line * 1.15} />
        <path d={SHADE} fill="#7A4A06" fillOpacity="0.28" /><path d={SHINE} fill="#FFF7D6" fillOpacity="0.8" />
        <path d={band(-0.33, 0.8, 0.2) + band(-0.24, 0.84, 0.2) + band(-1.12, 0.62, 0.14)} fill="none" stroke="#8D5A0C" strokeWidth={0.036} />
        {isBig ? <text y="-0.440" fontSize="0.46" textAnchor="middle" fill="#7A4A06" letterSpacing="0.03" {...LETTERS}>JOBS</text> : <path d="M0 -0.930L0.080 -0.720L0.300 -0.710L0.130 -0.570L0.190 -0.350L0 -0.480L-0.190 -0.350L-0.130 -0.570L-0.300 -0.710L-0.080 -0.720Z" fill="#A86F0E" fillOpacity="0.75" />}
        <path d={band(0.01, 0.97, 0.26)} fill="none" stroke="#FFE9A8" strokeWidth={0.06} strokeOpacity="0.9" />
        {glow > 0.01 && <path d={BODY} fill="#FFF3BF" fillOpacity={n2(0.5 * glow)} />}
        {/* the bow at the crown */}
        <g stroke={INK} strokeWidth={line} fill={main}><path d="M0 -1.600C-0.200 -1.900 -0.560 -1.880 -0.520 -1.640C-0.500 -1.440 -0.180 -1.460 0 -1.600Z" /><path d="M0 -1.600C0.200 -1.900 0.560 -1.880 0.520 -1.640C0.500 -1.440 0.180 -1.460 0 -1.600Z" fill={dark} /><circle cy="-1.600" r="0.120" /></g>
      </g>
    </g>
  );
};

/** A band of cloth along a row of points, `wide` at the start and at the end. */
const cloth = (points: P[], from: number, to: number, isNotched = false) => {
  const sides = points.map(([x, y], i) => { const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]]; const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const w = mix(from, to, i / (points.length - 1)) / 2; const [nx, ny] = [(-(b[1] - a[1]) / long) * w, ((b[0] - a[0]) / long) * w]; return [[x + nx, y + ny], [x - nx, y - ny]] as [P, P]; });
  const [end, before] = [points[points.length - 1], points[points.length - 2]];
  const notch: P[] = isNotched ? [[mix(end[0], before[0], 0.7), mix(end[1], before[1], 0.7)]] : [];
  return poly([...sides.map(([a]) => a), ...notch, ...sides.map(([, b]) => b).reverse()]);
};
/** A pennant: its upper edge lies along the rope, its tip follows the cloth. */
const pennant = (leaf: P[], [ax, ay]: P, [bx, by]: P, k: number) => {
  const long = Math.hypot(bx - ax, by - ay) || 1;
  const [ux, uy] = [((bx - ax) / long) * 17 * k, ((by - ay) / long) * 17 * k];
  const [p0, p1, p2, p3] = leaf;
  return `M${n1(p0[0] - ux)} ${n1(p0[1] - uy)}Q${n1(p1[0] - ux * 0.72)} ${n1(p1[1] - uy * 0.72)} ${n1(p3[0])} ${n1(p3[1])}Q${n1(p2[0] + ux * 0.4)} ${n1(p2[1] + uy * 0.4)} ${n1(p0[0] + ux)} ${n1(p0[1] + uy)}Z`;
};

/* ------------------------------------------------------------------ dusk over a town */
const skyline = (W: number, floor: number, high: number, seed: string, wide: number) => {
  let d = `M-40 ${floor + 400}`;
  const panes: P[] = [];
  let x = -40;
  let i = 0;
  while (x < W + 40) {
    const w = wide * (0.8 + 0.7 * rnd(i, `${seed}w`));
    const wall = floor - high * (0.42 + 0.4 * rnd(i, `${seed}h`));
    const roof = high * (0.24 + 0.16 * rnd(i, `${seed}r`));
    const kind = Math.floor(rnd(i, `${seed}k`) * 5);
    if (kind === 4 && w > wide) d += `L${n1(x)} ${n1(wall)}H${n1(x + w * 0.3)}V${n1(wall - high * 0.42)}L${n1(x + w * 0.5)} ${n1(wall - high * 1.08)}L${n1(x + w * 0.7)} ${n1(wall - high * 0.42)}V${n1(wall)}H${n1(x + w)}`; // a church tower
    else if (kind === 3) d += `L${n1(x)} ${n1(wall)}h${n1(w * 0.18)}v${n1(-roof * 0.4)}h${n1(w * 0.16)}v${n1(-roof * 0.4)}h${n1(w * 0.32)}v${n1(roof * 0.4)}h${n1(w * 0.16)}v${n1(roof * 0.4)}h${n1(w * 0.18)}`; // a stepped gable
    else d += `L${n1(x)} ${n1(wall)}L${n1(x + w / 2)} ${n1(wall - roof)}L${n1(x + w * 0.66)} ${n1(wall - roof * 0.68)}v${n1(-roof * 0.36)}h${n1(w * 0.1)}v${n1(roof * 0.56)}L${n1(x + w)} ${n1(wall)}`;
    const columns = Math.max(2, Math.round(w / (wide * 0.32)));
    range(3).forEach((row) => range(columns).forEach((c) => { if (rnd(i * 31 + row * 7 + c, `${seed}p`) > 0.4) panes.push([x + ((c + 0.5) * w) / columns, wall + high * (0.12 + row * 0.2)]); }));
    x += w;
    i++;
  }
  return { d: `${d}L${W + 60} ${floor + 400}Z`, panes };
};

const Dusk: React.FC<{ page: Page; t: number; id: string; isLite: boolean }> = ({ page, t, id, isLite }) => {
  const { W, H, isShort, near } = page;
  const k = isShort ? 1 : 0.62;
  // the highest tower is 1.9 times as high as `high`: it stays under the words, however far down they reach
  const high = Math.max(34, Math.min((isShort ? 176 : 150) * k, (H - 26 * k - near) / 1.9));
  const [far, front] = useMemo(() => [skyline(W, H - 26 * k, high, "f", 104 * k), skyline(W, H + 12, Math.min(120 * k, high), "n", 150 * k)], [W, H, k, high]);
  const lights = lightsOf(page, t, isLite ? 14 : isShort ? 40 : 34);
  const top = isShort ? near - 8 : Math.max(near - 4, H - 210);
  const come = soft(t, 0, 40);
  const pane = (panes: P[], w: number, h: number, part: number) => panes.filter((_, i) => i % 3 === part).map(([x, y]) => `M${n1(x - w / 2)} ${n1(y)}h${w}v${h}h${-w}Z`).join("");
  return (
    <g opacity={n2(come)}>
      <rect x="-10" y={n1(top)} width={W + 20} height={n1(H - top + 10)} fill={`url(#${id}dusk)`} />
      <path d={far.d} fill="#6A5591" fillOpacity="0.85" />
      {range(3).map((part) => <path key={part} d={pane(far.panes, 9 * k, 13 * k, part)} fill="#FFC46B" fillOpacity={n2(0.5 + 0.25 * Math.sin(t * 0.021 + part * 2))} />)}
      {/* bokeh: every far lamp is a disc with a brighter edge, as a wide open lens draws it */}
      {lights.map(({ x, y, r, tone, o }, i) => <g key={i} opacity={n2(o)}><circle cx={n1(x)} cy={n1(y)} r={n1(r)} fill={LIGHTS[tone]} fillOpacity="0.72" /><circle cx={n1(x)} cy={n1(y)} r={n1(r - 1.5)} fill="none" stroke="#FFF1CF" strokeWidth={n1(1.5 + r * 0.05)} strokeOpacity="0.9" /></g>)}
      <path d={front.d} fill="#231B45" />
      {range(3).map((part) => <path key={part} d={pane(front.panes, 13 * k, 18 * k, part)} fill="#FFD58A" fillOpacity={n2(0.7 + 0.25 * Math.sin(t * 0.027 + part * 2.1))} />)}
    </g>
  );
};

/* ------------------------------------------------------------------ rings that become cards */
const SMALL = 0.62; // size of a card on its way, times 176 units
const exitOf = (page: Page, from: P, side: number): { goal: P; bend: P } => {
  const { W, isShort, sides } = page;
  if (isShort) return { goal: [side < 0 ? -150 : W + 150, 940], bend: [side < 0 ? 24 : W - 24, from[1] - 40] };
  const x = side < 0 ? sides[0].right - 90 : sides[1].left + 90; // up over the upper edge, clear of the site name
  return { goal: [x, -120], bend: [x, from[1] - 60] };
};

const Rings: React.FC<{ g: Garland; state: State; t: number; page: Page }> = ({ g, state: { strikes, hang, turn }, t, page }) => {
  const { isShort, near, wordsTop } = page;
  const [main, soft2] = isShort ? ["#FFE9A8", "#FFC46B"] : ["#F0A21C", "#FFD98A"];
  const mouth = (b: number): P => { const bell = g.bells[b]; const long = bell.cord + bell.r * 1.72; return [hang[b][0] + Math.sin(turn[b]) * long, hang[b][1] + Math.cos(turn[b]) * long]; };
  const floor = isShort ? near + 26 : 128;
  return (
    <g fill="none">
      {strikes.filter((s) => t - s.at < 58).map((s) => {
        const age = t - s.at;
        const bell = g.bells[s.bell];
        const [x, y] = mouth(s.bell);
        const rx = bell.r * 0.9 + age * g.speed * 0.62;
        const o = soft(age, 0, 8) * (1 - soft(age, 14, 58)) * (0.25 + 0.75 * s.hard);
        // flat rings in space: they never rise to the words, nor sink into them on 16:9
        const ry = Math.min(rx * 0.3, y - floor, isShort ? 999 : page.isWide ? 200 : Math.max(20, wordsTop - 22 - y));
        return <g key={`${s.bell}-${s.at}`} opacity={n2(o)}><ellipse cx={n1(x)} cy={n1(y)} rx={n1(rx)} ry={n1(ry)} stroke={soft2} strokeWidth={n1(20 * (1 - age / 66))} strokeOpacity="0.32" /><ellipse cx={n1(x)} cy={n1(y)} rx={n1(rx)} ry={n1(ry)} stroke={main} strokeWidth={n1(6.5 * (1 - age / 66))} /><ellipse cx={n1(x)} cy={n1(y)} rx={n1(rx * 0.76)} ry={n1(ry * 0.76)} stroke="#FFFFFF" strokeWidth={n1(2.6 * (1 - age / 66))} strokeOpacity="0.8" /></g>;
      })}
      {range(COUNT).map((b) => {
        const first = strikes.find((s) => s.bell === b);
        if (!first) return null;
        const born = first.at + 2;
        const end = enterOf(b) + 10;
        const age = t - born;
        if (age <= 0 || t >= end) return null;
        const morph = soft(age, 4, 30);
        const start = mouth(b);
        const from: P = [start[0], start[1] + (isShort ? 34 : 24) * g.k * soft(age, 0, 26)];
        const p = soft(t, born + 14, end);
        const { goal, bend } = exitOf(page, from, g.bells[b].slot < 3 ? -1 : 1);
        const v = 1 - p;
        const [x, y] = [v * v * from[0] + 2 * v * p * bend[0] + p * p * goal[0], v * v * from[1] + 2 * v * p * bend[1] + p * p * goal[1]];
        const r = g.bells[b].r * 0.8;
        const size = SMALL * (isShort ? 1 : 0.8);
        // the ring stands up, gets corners and fills with a card
        const [w, h] = [mix(r * 2, CARD.w * size, morph), mix(r * 2 * mix(0.3, 1, soft(age, 0, 16)), CARD.h * size, morph)];
        const fill = soft(age, 18, 36);
        return (
          <g key={b} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1((g.bells[b].slot < 3 ? -1 : 1) * 16 * hump(p, 1))})`} opacity={n2(soft(age, 0, 7))}>
            <path d={plate(0, 0, w + 14, h + 14, mix(r * 1.2, 26 * size, morph))} stroke="#FFD98A" strokeWidth="9" strokeOpacity={n2(0.55 * (1 - 0.6 * fill))} />
            {fill > 0 && <g transform={`scale(${n2(w / CARD.w)} ${n2(h / CARD.h)})`} opacity={n2(fill)}><JobCard n={g.bells[b].slot} tick={0} tone={[0, 1, 2, 3, 4, 0, 1][g.bells[b].slot]} /></g>}
            <path d={plate(0, 0, w, h, mix(r, 18 * size, morph))} stroke={isShort ? "#FFF3C9" : "#F0A21C"} strokeWidth="5" strokeOpacity={n2(1 - fill)} />
          </g>
        );
      })}
    </g>
  );
};

export const BellRope: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/:/g, "");
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const g = useMemo(() => garlandOf(page), [page]);
  if (!isOn) return null;
  const state = stateOf(g, t);
  const come = soft(t, 0, 24);
  const { strikes } = state;
  const rung = (b: number) => { let last = -999; for (const s of strikes) if (s.bell === b) last = s.at; return t - last; };
  const ropes = state.rope.map((points, r) => { const { up, to, from } = g.ropes[r]; if (up === undefined) return open(points); return r ? `M${n1(from[0])} ${up}L${open(points).slice(1)}` : `${open(points)}L${n1(to[0])} ${up}`; }).join("");
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}dusk`} x2="0" y2="1"><stop offset="0" stopColor="#FFC9A0" stopOpacity="0" /><stop offset="0.2" stopColor="#FFBE93" stopOpacity="0.55" /><stop offset="0.45" stopColor="#E88F97" stopOpacity="0.86" /><stop offset="0.72" stopColor="#8A5FA5" stopOpacity="0.96" /><stop offset="1" stopColor="#3D2F6E" /></linearGradient>
        <linearGradient id={`${id}brass`}><stop offset="0" stopColor="#B9770E" /><stop offset="0.18" stopColor="#F2B632" /><stop offset="0.36" stopColor="#FFF0B0" /><stop offset="0.55" stopColor="#F5BC38" /><stop offset="0.82" stopColor="#C98715" /><stop offset="1" stopColor="#8D5A0C" /></linearGradient>
      </defs>
      <Dusk page={page} t={t} id={id} isLite={isLite} />
      <g opacity={n2(come)} transform={`translate(0 ${n1(-26 * (1 - come))})`}>
        {FLAGS.map((main, tone) => <path key={tone} d={g.pennants.map((p, i) => (p.tone === tone ? pennant(state.leaves[i], state.rope[p.rope][p.node - 1], state.rope[p.rope][p.node + 1], p.k) : "")).join("")} fill={main} stroke={INK} strokeWidth={n1(4 * g.k)} />)}
        <path d={ropes} fill="none" stroke={INK} strokeWidth={n1(13 * g.k)} /><path d={ropes} fill="none" stroke="#E9C58D" strokeWidth={n1(7.5 * g.k)} /><path d={ropes} fill="none" stroke="#A9763A" strokeWidth={n1(7.5 * g.k)} strokeDasharray={`${n1(3 * g.k)} ${n1(9 * g.k)}`} strokeLinecap="butt" />
        {g.ropes.map(({ up, to, from }, r) => up === undefined ? null : <g key={r}><circle cx={r ? from[0] : to[0]} cy={to[1] < from[1] ? to[1] : from[1]} r="13" fill="#FFC53D" stroke={INK} strokeWidth="5" /><circle cx={r ? from[0] : to[0]} cy={to[1] < from[1] ? to[1] : from[1]} r="4" fill={INK} /></g>)}
        <Rings g={g} state={state} t={t} page={page} />
        {g.bells.map((bell, b) => {
          const [main, dark] = RIBBONS[bell.tone];
          return (
            <React.Fragment key={b}>
              <path d={ellipse(state.hang[b][0], state.hang[b][1], 7 + bell.r * 0.06, 8 + bell.r * 0.07)} fill="#D9A55E" stroke={INK} strokeWidth={n1(3.6 * g.k)} />
              <BellView bell={bell} hang={state.hang[b]} turn={state.turn[b]} clap={state.clap[b]} id={id} rung={rung(b)} isBig={!b} />
              {state.tails[b].map((tail, s) => <path key={s} d={cloth(tail, bell.r * 0.2, bell.r * 0.27, true)} fill={s ? dark : main} stroke={INK} strokeWidth={n1(3.6 * g.k)} />)}
            </React.Fragment>
          );
        })}
      </g>
    </Full>
  );
};

/** The cards arrive over the edge of the page and dock round the object like the petals of a flower. */
export const BellPetals: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const { width: W, height: H } = useKitConfig();
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const isShort = H > W;
  const unit = 200 / size;
  const [rx, ry] = [118, Math.min(100, 74 + room)];
  const scale = 0.36;
  const edge = (W / 2) * unit; // of the page, from the middle of the object
  const half = Math.min(edge + 90, 230);
  const petals = range(COUNT).map((b) => {
    const slot = isShort ? [1, 5, 2, 4, 0, 6, 3][b] : b;
    const deg = -210 + slot * 40;
    const a = (deg * Math.PI) / 180;
    const from = enterOf(b);
    const p = soft(t, from, from + FLIGHT);
    const side = slot < 3 ? -1 : 1;
    const sway = Math.sin(t * 0.027 + slot * 0.9) * 1.6;
    const pulse = nudge(((t - 20 - b * 17) % 172 + 172) % 172, 12) * soft(t, 200, 240);
    const goal: P = [100 + Math.cos(a) * (rx + 6 * pulse), 102 + Math.sin(a) * (ry + 5 * pulse) + sway * 0.6];
    const start: P = isShort ? [100 + side * (W / 2 + 160) * unit, 150] : [100 + side * 150, -260];
    const bend: P = isShort ? [100 + side * 190, goal[1] - 30] : [goal[0] + side * 24, goal[1] - 110];
    const v = 1 - p;
    return { b, slot, p, pulse, x: v * v * start[0] + 2 * v * p * bend[0] + p * p * goal[0], y: Math.max(isShort ? 26 - room : -999, v * v * start[1] + 2 * v * p * bend[1] + p * p * goal[1]), turn: (deg + 90) * 0.42 * soft(p, 0.35, 1) + sway - side * 22 * hump(p, 1), landed: t - from - FLIGHT };
  }).filter(({ p, x }) => p > 0 && Math.abs(x - 100) < edge + 46);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <LayerFloor box={[100 - half, 10 - room, 2 * half, 190 + room]} />
      {petals.map(({ slot, x, y, turn, landed, pulse }) => (
        <g key={slot} transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(turn)}) scale(${n2(scale * (1 + 0.05 * pulse))})`}>
          {landed > -8 && landed < 50 && <path d={plate(0, 0, CARD.w + 14 + landed * 1.1, CARD.h + 14 + landed * 1.1, 26)} fill="none" stroke="#FFC53D" strokeWidth={n1(9 * (1 - (landed + 8) / 58))} strokeOpacity={n2(soft(landed, -8, 4) * (1 - soft(landed, 10, 50)))} />}
          {pulse > 0.01 && <path d={plate(0, 0, CARD.w + 16, CARD.h + 16, 26)} fill="none" stroke="#FFC53D" strokeWidth="9" strokeOpacity={n2(pulse * 0.8)} />}
          <JobCard n={slot} tick={soft(landed, 0, 20)} tone={[0, 1, 2, 3, 4, 0, 1][slot]} />
        </g>
      ))}
    </OnObject>
  );
};
