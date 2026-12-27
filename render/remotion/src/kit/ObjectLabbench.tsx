import React from "react";
import { type Draw, GREEN, INK, PAPER, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, Rod, type Tones, Turned3, type V, type View, Wire, createView, flatPath, hull, range, ringOf, smooth } from "./officeSpace";
import { barAt, cloudAt, dropAt, knobAt, pinkAt, rippleAt, spinAt, streamAt, tapAt, usedAt } from "./labbenchMotion";

/**
 * Place in a study laboratory: stand with burette over a flask on a magnetic stirrer, rack with test tubes, wash bottle, notebook. 0 is at the top of
 * the burette, the colour is a pale pink, the levels stay flat. Sources: briefs/labbench.md. x to the right, y away from us, z up from the bench.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const TOP: Tones = { fill: "#CBD6E2", shade: "#93A2B6", light: "#E6EDF5" };
const WOOD: Tones = { fill: "#D9A05F", shade: "#A8713A", light: "#EBC08A" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F4F7FB" };
const DARK: Tones = { fill: "#434B59", shade: "#272C36", light: "#69748A" };
const WHITE: Tones = { fill: "#F1F4F8", shade: "#BAC5D3", light: "#FFFFFF" };
const BLUE: Tones = { fill: "#2F6FDB", shade: "#1E4A9C", light: "#5C93F0" };
const CORAL: Tones = { fill: "#E4572E", shade: "#A83A1B", light: "#F58A68" };
const GLASS = "#EAF4FB";
const WATER = "#CFE6F4";
const PINK = "#FBC6DA";
const BENCH = { half: 88, front: -46, back: 38 };

/* ---------------------------------------------------------------- glass: turned bodies one can look through */
type Profile = [number, number][]; // [height, radius]
const ringAt = (o: V, z: number, r: number) => ringOf([o[0], o[1], o[2] + z], [0, 0, 1], r, 48);
const partsOf = (view: View, o: V, profile: Profile) => profile.slice(1).map((q, i) => flatPath(hull([...ringAt(o, ...profile[i]), ...ringAt(o, ...q)].map(view.p)))).join(" ");
const radiusAt = (profile: Profile, z: number) => { const i = Math.max(1, profile.findIndex((q) => q[0] >= z)); const [a, b] = [profile[i - 1], profile[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0] || 1); };
/** The room inside up to `level`, `wall` thick glass round it. */
const insideOf = (profile: Profile, level: number, wall: number, floor: number): Profile => [[floor, radiusAt(profile, floor) - wall], ...profile.filter(([z]) => z > floor && z < level).map(([z, r]): [number, number] => [z, r - wall]), [level, radiusAt(profile, level) - wall]];
const Glass = ({ view, at, profile, level, colour, wall = 2, floor = 1.6, outer = 3, children }: { view: View; at: V; profile: Profile; level?: number; colour?: string; wall?: number; floor?: number; outer?: number; children?: React.ReactNode }) => {
  const body = partsOf(view, at, profile);
  const [height, mouth] = profile[profile.length - 1];
  const surface = level === undefined ? "" : view.d(ringAt(at, level, radiusAt(profile, level) - wall));
  return (
    <>
      <path d={body} fill={INK} {...line(outer)} />
      <path d={body} fill={GLASS} />
      {level !== undefined && colour && (
        <>
          <path d={partsOf(view, at, insideOf(profile, level, wall, floor))} fill={colour} />
          <path d={surface} fill={blend(0.55, colour, "#FFFFFF")} {...line(0.8, blend(0.3, colour, "#29435E"))} />
        </>
      )}
      {children}
      <path d={view.d(ringAt(at, height, mouth))} fill="#FFFFFF" fillOpacity={0.55} {...line(outer * 0.42)} />
    </>
  );
};

const FLASK: Profile = [[0, 16], [1.4, 18], [4, 18.4], [31, 6.6], [42, 6.2], [43, 7.4], [45, 7.4]];
const PLATE = 15; // upper side of the stirrer
const MIDDLE: V = [6, -8, 0];
const TIP = PLATE + 39;

const Flask = ({ view, t }: { view: View; t: number }) => {
  const id = React.useId();
  const at: V = [MIDDLE[0], MIDDLE[1], PLATE];
  const level = 15 + 3 * usedAt(t);
  const pink = pinkAt(t);
  const colour = blend(pink, WATER, PINK);
  const spin = spinAt(t);
  const turn = (barAt(t) * Math.PI) / 180;
  const on = (x: number, y: number, z: number): V => [at[0] + x, at[1] + y, at[2] + z];
  const inner = radiusAt(FLASK, level) - 2;
  const cloud = cloudAt(t);
  const ripple = rippleAt(t);
  const swirl = (r: number, from: number, wide: number, z: number) => view.d(range(13).map((i) => { const q = turn * 0.6 + from + (i / 12) * wide; return on(Math.cos(q) * r, Math.sin(q) * r, z); }), true);
  const funnel = level - 2.6 * spin; // the stirring pulls the surface down in the middle
  const bar = [-1, 1].map((s) => on(Math.cos(turn) * 6 * s, Math.sin(turn) * 6 * s, 3.4));
  return (
    <Glass view={view} at={at} profile={FLASK} level={level} colour={colour}>
      <clipPath id={id}><path d={partsOf(view, at, insideOf(FLASK, level, 2, 1.6))} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {/* clouds of colour where it runs in, drawn round by the stirring */}
        {cloud > 0 && range(4).map((i) => { const q = turn * 0.5 + i * 1.7; const [x, y] = view.p(on(Math.cos(q) * 3.6, Math.sin(q) * 3.6, level - 3 - i * 1.8)); return <ellipse key={i} cx={x} cy={y} rx={5.6 - i * 0.7} ry={2.7 - i * 0.2} fill="#F58FB8" opacity={cloud * (0.75 - i * 0.12)} />; })}
        {pink > 0 && pink < 1 && <ellipse cx={view.p(on(0, 0, level))[0]} cy={view.p(on(0, 0, level - 5))[1]} rx={3 + 22 * pink} ry={2 + 14 * pink} fill={PINK} opacity={0.8 * (1 - pink)} />}
      </g>
      <path d={view.d(bar, true)} fill="none" {...line(4.6)} />
      <path d={view.d(bar, true)} fill="none" {...line(2.7, PAPER)} />
      {/* surface: funnel, lines of the turning water, rings of a drop */}
      {spin > 0.02 && <path d={view.d(ringAt(at, funnel, inner * 0.36))} fill={blend(0.16, colour, "#29435E")} opacity={spin} />}
      <path d={[swirl(inner * 0.78, 0, 1.5, level), swirl(inner * 0.72, 3.1, 1.3, level), swirl(inner * 0.54, 1.6, 1.4, level - 0.8 * spin)].join(" ")} fill="none" {...line(0.9, "#FFFFFF")} opacity={0.25 + 0.75 * spin} />
      {ripple >= 0 && <path d={view.d(ringAt(at, level, 1.4 + ripple * (inner - 2.4)))} fill="none" {...line(1.1 * (1 - ripple) + 0.2, "#7FA8C4")} />}
      {/* scale of the flask, light on the glass */}
      <path d={[14, 19, 24].map((z, i) => view.d(range(5).map((k) => { const q = -1.1 + k * (i % 2 ? 0.07 : 0.11); const r = radiusAt(FLASK, z); return on(Math.cos(q) * r, Math.sin(q) * r, z); }), true)).join(" ")} fill="none" {...line(1, "#6E8BA5")} />
      <path d={view.d([on(-14.4, -5.4, 6), on(-6.4, -3, 25), on(-4.6, -3, 31)], true)} fill="none" {...line(1.9, "#FFFFFF")} />
    </Glass>
  );
};

const Stirrer = ({ view, t }: { view: View; t: number }) => {
  const [x, y] = MIDDLE;
  const on = knobAt(t);
  const front = y - 25;
  const knob: V = [x - 11, front, 6.4];
  const mark = (-130 + 190 * on) * (Math.PI / 180);
  const dot = (cx: number, cz: number, r: number, near: number) => view.d(ringOf([cx, front - near, cz], [0, 1, 0], r, 32));
  return (
    <>
      <Cast view={view} points={[[x - 24, front, 0], [x + 24, front, 0], [x + 24, y + 20, 12], [x + 24, front, 12], [x - 24, y + 20, 12]]} opacity={0.2} />
      <Box view={view} from={[x - 24, front, 0]} to={[x + 24, y + 20, 12.4]} tones={WHITE} outer={4.2} inner={1.5} />
      <path d={view.d([[x - 21, front - 0.05, 2], [x + 21, front - 0.05, 2], [x + 21, front - 0.05, 10.6], [x - 21, front - 0.05, 10.6]])} fill={BLUE.fill} {...line(1)} />
      <path d={range(7).map((i) => { const q = ((-130 + i * 43.3) * Math.PI) / 180; return view.d([[knob[0] + Math.sin(q) * 4.6, front - 0.1, knob[2] + Math.cos(q) * 4.6], [knob[0] + Math.sin(q) * 5.6, front - 0.1, knob[2] + Math.cos(q) * 5.6]], true); }).join(" ")} fill="none" {...line(0.7, PAPER)} />
      <Turned3 view={view} foot={knob} axis={[0, -1, 0]} shape={[[0, 3.6], [3, 3.4]]} tones={DARK} n={44} outer={2} inner={0.8} />
      <path d={view.d([[knob[0], front - 3.2, knob[2]], [knob[0] + Math.sin(mark) * 2.7, front - 3.2, knob[2] + Math.cos(mark) * 2.7]], true)} fill="none" {...line(1.2, PAPER)} />
      <path d={dot(x + 3, 6.4, 1.6, 0.1)} fill={blend(on, "#1E3F78", "#5CF09A")} {...line(0.8)} />
      <path d={[8.6, 6.4, 4.2].map((z, i) => view.d([[x + 9, front - 0.1, z], [x + 17 - i * 2, front - 0.1, z]], true)).join(" ")} fill="none" {...line(1, "#BFD3F7")} />
      <Turned3 view={view} foot={[x, y, 12.4]} shape={[[0, 20], [PLATE - 12.4, 20]]} n={64} tones={STEEL} outer={3} inner={1} />
    </>
  );
};

/* ---------------------------------------------------------------- burette on its stand */
const ROD: V = [47, 13, 0];
const [TUBE_LOW, TUBE_HIGH] = [TIP + 24, TIP + 104];
const Burette = ({ view, t }: { view: View; t: number }) => {
  const at = (z: number, x = 0, y = 0): V => [MIDDLE[0] + x, MIDDLE[1] + y, z];
  const [zero, fifty] = [TUBE_HIGH - 8, TUBE_LOW + 7];
  const scale = (ml: number) => zero + ((fifty - zero) * ml) / 50;
  const level = scale(2 + 22 * usedAt(t));
  const r = 4.2;
  const tap = tapAt(t);
  const tapZ = TIP + 15;
  const drop = dropAt(t);
  const surface = PLATE + 15 + 3 * usedAt(t);
  const [from, to] = streamAt(t).map((k) => TIP - (TIP - surface) * k);
  const tube: Profile = [[TUBE_LOW - 4, 1.8], [TUBE_LOW, r], [TUBE_HIGH, r], [TUBE_HIGH + 1.4, r + 0.9]];
  const foot = at(0);
  const angle = (1 - tap) * (Math.PI / 2); // handle: along the tube = open
  const handle = (a: number, b: number, c: number): V => { const [u, w] = [a - 1.8, c - 7.5]; return at(tapZ + w * Math.cos(angle) - u * Math.sin(angle), u * Math.cos(angle) + w * Math.sin(angle), -6 + b); };
  const arc = (z: number, a: number, b: number) => view.d(range(5).map((i) => { const q = -Math.PI / 2 + 0.17 + a + ((b - a) * i) / 4; return at(z, Math.cos(q) * r, Math.sin(q) * r); }), true);
  return (
    <>
      {/* tip, stream and drop: they are in the neck of the flask */}
      {from > to && <path d={view.d([at(from), at(to)], true)} fill="none" {...line(1.5, "#7FA8C4")} strokeLinecap="butt" />}
      {drop && (() => { const [x, y] = view.p(at(TIP - 1.6 * drop.size - (TIP - 1.6 - surface) * drop.fall)); const s = 1.9 * drop.size; return <path d={`M${x} ${y - s * 1.7} C${x + s * 0.5} ${y - s * 0.8} ${x + s} ${y - s * 0.4} ${x + s} ${y + s * 0.2} A${s} ${s} 0 0 1 ${x - s} ${y + s * 0.2} C${x - s} ${y - s * 0.4} ${x - s * 0.5} ${y - s * 0.8} ${x} ${y - s * 1.7} Z`} fill="#A9D3EA" {...line(0.7, "#3E6C8C")} />; })()}
      <path d={partsOf(view, foot, [[TIP, 0.9], [TIP + 11, 1.9]])} fill={INK} {...line(2.4)} />
      <path d={partsOf(view, foot, [[TIP, 0.9], [TIP + 11, 1.9]])} fill={WATER} />
      {/* tube with its scale */}
      <Glass view={view} at={foot} profile={tube} level={level} colour={WATER} wall={1.3} floor={TUBE_LOW - 2} outer={2.8}>
        <path d={view.d([at(TUBE_LOW + 3, -3.1, -3), at(TUBE_HIGH - 3, -3.1, -3)], true)} fill="none" {...line(0.8, "#FFFFFF")} />
        <path d={range(26).map((i) => arc(scale(i * 2), 0.32, i % 5 === 0 ? 1.15 : 0.8)).join(" ")} fill="none" {...line(0.6, "#35516B")} />
        {[0, 10, 20, 30, 40, 50].map((ml) => <g key={ml} transform={view.lay(at(scale(ml), -0.7, -r), [1, 0, 0], [0, 0, -1])}><text textAnchor="middle" y={1.35} fontFamily="Barlow Condensed" fontWeight="700" fontSize={4} fill="#24405A">{ml}</text></g>)}
      </Glass>
      {/* tap */}
      <Turned3 view={view} foot={at(TIP + 9)} shape={[[0, 3], [12, 3]]} tones={WHITE} n={48} outer={2.4} inner={0} />
      <Turned3 view={view} foot={at(tapZ, 0, -3)} axis={[0, -1, 0]} shape={[[0, 4.2], [2.6, 4.2]]} tones={WHITE} n={56} outer={1.8} inner={0} />
      <Cuboid view={view} at={handle} size={[3.6, 1.6, 15]} tones={BLUE} outer={1.5} inner={0} />
      <path d={view.d(ringOf(at(tapZ, 0, -6.3), [0, 1, 0], 0.9, 32))} fill={PAPER} {...line(0.6)} />
    </>
  );
};
const Clamp = ({ view, z }: { view: View; z: number }) => {
  const [x, y] = MIDDLE;
  return (
    <>
      <Rod view={view} from={[ROD[0] + 6, ROD[1] - 3.6 + 0.8, z]} to={[x + 5, y + 1, z]} r={1.5} tones={STEEL} outer={2.8} inner={0} />
      <Box view={view} from={[ROD[0] - 4, ROD[1] - 6.4, z - 4]} to={[ROD[0] + 4, ROD[1] + 3, z + 4]} tones={DARK} outer={3} inner={1} />
      <Turned3 view={view} foot={[ROD[0] + 4, ROD[1] - 1, z]} axis={[1, 0, 0]} shape={[[0, 1], [3.6, 1], [3.7, 2.4], [6.4, 2.4]]} tones={STEEL} n={48} outer={2.2} inner={0} />
    </>
  );
};
/** Front jaw of a clamp with its cork, in front of the tube. */
const Jaw = ({ view, z }: { view: View; z: number }) => {
  const [x, y] = MIDDLE;
  return (
    <>
      <Box view={view} from={[x - 6, y - 6.4, z - 2.6]} to={[x + 7, y - 4.4, z + 2.6]} tones={WOOD} outer={2.6} inner={0} />
      <Box view={view} from={[x - 7, y - 8.2, z - 2]} to={[x + 9, y - 6.4, z + 2]} tones={DARK} outer={2.6} inner={0.8} />
      <Turned3 view={view} foot={[x + 6.4, y - 8.2, z]} axis={[0, -1, 0]} shape={[[0, 1.5], [1.4, 1.5]]} tones={STEEL} n={40} outer={1.6} inner={0} />
    </>
  );
};

/* ---------------------------------------------------------------- things round about */
const Rack = ({ view }: { view: View }) => {
  const [x0, x1, y] = [-81, -29, 14];
  const tube: Profile = [...range(9).map((i): [number, number] => { const q = 0.12 + (i / 8) * (Math.PI / 2 - 0.12); return [3.8 * (1 - Math.cos(q)), 3.8 * Math.sin(q)]; }), [40, 3.8], [41, 4.7], [42.4, 4.7]];
  const box = (from: V, to: V) => <Box view={view} from={from} to={to} tones={WOOD} outer={3.2} inner={1.1} />;
  return (
    <>
      <Cast view={view} points={[[x0, y - 8, 0], [x1, y - 8, 0], [x1, y + 8, 26], [x1, y - 8, 26]]} opacity={0.18} />
      {box([x0, y - 8, 0], [x1, y + 8, 3])}
      {box([x0, y - 7, 3], [x0 + 3.4, y + 7, 26])}
      {box([x0, y, 23], [x1, y + 7, 26])}
      {[["#4C8DF0", 26], ["#F2C23D", 14], ["#4FBF7E", 20], ["#B07BE0", 10]].map(([colour, level], i) => (
        <Glass key={i} view={view} at={[x0 + 9 + i * 11.7, y, 3]} profile={tube} level={level as number} colour={colour as string} wall={1.1} floor={0.9} outer={2.6}>
          <path d={view.d([[x0 + 6.8 + i * 11.7, y - 3, 8], [x0 + 6.8 + i * 11.7, y - 3, 41]], true)} fill="none" {...line(1, "#FFFFFF")} />
        </Glass>
      ))}
      {box([x1 - 3.4, y - 7, 3], [x1, y + 7, 26])}
      {box([x0, y - 7, 23], [x1, y - 4.4, 26])}
    </>
  );
};
const bow = (from: [number, number], to: [number, number], isFoot: boolean): Profile => range(9).map((i) => { const q = (i / 8) * (Math.PI / 2); const k = isFoot ? [1 - Math.cos(q), Math.sin(q)] : [Math.sin(q), 1 - Math.cos(q)]; return [from[0] + (to[0] - from[0]) * k[0], from[1] + (to[1] - from[1]) * k[1]]; });
const BOTTLE: Profile = [...bow([0, 9], [2.6, 11.4], true), ...bow([24, 11.4], [32, 5.6], false)];
const CAP: Profile = [[0, 6.4], [5, 6.4], ...bow([5, 6.4], [8, 2], false)];
const WashBottle = ({ view }: { view: View }) => {
  const at: V = [70, -18, 0];
  const cap: V = [at[0], at[1], 32.6];
  const on = (x: number, z: number): V => [at[0] + x, at[1], z];
  // light and shade run between two lines from foot to neck, so that their edges are smooth
  const side = (o: V, profile: Profile, q: number, less = 0) => profile.map(([z, r]): V => [o[0] + Math.cos(q) * (r - less), o[1] + Math.sin(q) * (r - less), o[2] + z]);
  const rightmost = range(72).map((i) => (i / 72) * 2 * Math.PI).reduce((best, q) => (view.p([at[0] + 11 * Math.cos(q), at[1] + 11 * Math.sin(q), 10])[0] > view.p([at[0] + 11 * Math.cos(best), at[1] + 11 * Math.sin(best), 10])[0] ? q : best), 0);
  const strip = (o: V, profile: Profile, from: number, to: number) => view.d([...side(o, profile, rightmost - from), ...side(o, profile, rightmost - to).reverse()]);
  const body = (o: V, profile: Profile, tones: Tones, w: number) => (
    <>
      <path d={partsOf(view, o, profile)} fill={INK} {...line(w)} />
      <path d={partsOf(view, o, profile)} fill={tones.fill} />
      <path d={strip(o, profile, 0, 0.95)} fill={tones.shade} />
      <path d={strip(o, profile, 2.1, 2.55)} fill={tones.light} />
    </>
  );
  const label = (z: number, from: number, to: number) => range(17).map((i): V => { const q = -Math.PI / 2 + from + ((to - from) * i) / 16; return [at[0] + Math.cos(q) * 11.4, at[1] + Math.sin(q) * 11.4, z]; });
  return (
    <>
      <Cast view={view} points={[...ringAt(at, 0, 11), ...ringAt(at, 30, 9)]} opacity={0.18} />
      {body(at, BOTTLE, { fill: "#E3EDF6", shade: "#BACBDC", light: "#FFFFFF" }, 3.4)}
      <Wire view={view} points={smooth([on(0, 38), on(1, 49), on(6, 53), on(12, 51), on(16, 45)], 10)} r={1} tones={WHITE} outer={2.6} />
      {body(cap, CAP, CORAL, 3)}
      <path d={view.d([...label(20, -0.62, 0.88), ...label(8, 0.88, -0.62)])} fill={PAPER} {...line(1.2)} />
      <g transform={view.lay([at[0] + 1.6, at[1] - 11.3, 14], [1, 0.12, 0], [0, 0, -1])}>
        <text textAnchor="middle" y={2.2} fontFamily="Barlow Condensed" fontWeight="700" fontSize={7} fill={BLUE.shade}>H<tspan fontSize={4.6} dy={1.4}>2</tspan><tspan dy={-1.4}>O</tspan></text>
      </g>
    </>
  );
};
const Notebook = ({ view, t }: { view: View; t: number }) => {
  const q = 0.1;
  const on = (a: number, b: number, z = 3.6): V => [-79 + a * Math.cos(q) - b * Math.sin(q), -37 + a * Math.sin(q) + b * Math.cos(q), z];
  const sheet = (z: number) => [on(0, 0, z), on(42, 0, z), on(42, 30, z), on(0, 30, z)];
  const done = pinkAt(t);
  const curve = range(21).map((i) => { const k = (i / 20) * (0.5 + 0.5 * done); return on(26.4 + k * 11.4, 11.6 + 12 / (1 + Math.exp(-(k - 0.62) * 16))); });
  return (
    <>
      <Cast view={view} points={sheet(3.6)} opacity={0.18} />
      <path d={flatPath(hull([...sheet(0), ...sheet(3.6)].map(view.p)))} fill={CORAL.fill} {...line(2.6)} />
      <path d={view.d(sheet(3.6))} fill={PAPER} {...line(1)} />
      <path d={view.d([on(20.6, 0.6), on(20.6, 29.4)], true)} fill="none" {...line(1, "#B9C5D4")} />
      <g transform={view.lay(on(10.4, 23.4), [Math.cos(q), Math.sin(q), 0], [Math.sin(q), -Math.cos(q), 0])}><text textAnchor="middle" y={1.6} fontFamily="Barlow Condensed" fontWeight="700" fontSize={5.6} fill={INK}>Titration</text></g>
      <path d={[[2.6, 17.4, 15], [2.6, 13.4, 12], [2.6, 9.4, 14.6], [2.6, 5.4, 9]].map(([a, b, len]) => view.d([on(a, b), on(a + len, b)], true)).join(" ")} fill="none" {...line(1, "#8FA2BA")} />
      {/* curve of the titration: its last piece is there when the colour has turned */}
      <path d={view.d([on(24, 26), on(24, 4), on(38.6, 4)], true)} fill="none" {...line(1.1)} />
      <path d={view.d(curve, true)} fill="none" {...line(1.4, GREEN)} />
    </>
  );
};

export const LabbenchObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 10, pitch: 17, far: 850, look: [0, 0, 74], at: [98, 104], zoom: 0.98 });
  const { half, front, back } = BENCH;
  const ground = 189 - Math.max(view.p([-half, front, -9])[1], view.p([half, front, -9])[1]);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[-half, front, -9]} to={[half, back, 0]} tones={TOP} outer={5} inner={1.7} />
      <path d={[-52, 0, 52].map((x) => view.d([[x, front + 2.6, 0], [x, back - 1, 0]], true)).concat([-14, 12].map((y) => view.d([[-half + 1, y, 0], [half - 1, y, 0]], true))).join(" ")} fill="none" {...line(0.8, "#B3C1D1")} />
      <path d={view.d([[-half + 2, front - 0.05, -5], [half - 2, front - 0.05, -5]], true)} fill="none" {...line(1, TOP.shade)} />
      <Rack view={view} />
      {/* stand: plate, rod, clamps */}
      <Cast view={view} points={[[30, -2, 0], [64, -2, 0], [64, 28, 3], [30, 28, 3]]} opacity={0.18} />
      <Box view={view} from={[31, -2, 0]} to={[63, 28, 3.6]} tones={DARK} outer={3.4} inner={1.1} />
      <Turned3 view={view} foot={[ROD[0], ROD[1], 3.6]} shape={[[0, 3.6], [2.6, 3.6]]} tones={STEEL} n={40} outer={2.4} inner={0.8} />
      <Rod view={view} from={[ROD[0], ROD[1], 6]} to={[ROD[0], ROD[1], 158]} r={1.9} tones={STEEL} outer={3} inner={0.7} />
      <Clamp view={view} z={143.5} />
      <Clamp view={view} z={91.5} />

      <Stirrer view={view} t={t} />
      <Flask view={view} t={t} />
      <Burette view={view} t={t} />
      <Jaw view={view} z={143.5} />
      <Jaw view={view} z={91.5} />
      <WashBottle view={view} />
      <Notebook view={view} t={t} />
    </g>
  );
};
