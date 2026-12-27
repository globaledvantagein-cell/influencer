import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, type View, Wire, add, createView, cross, range, ringOf, roundedRect, smooth, softTone, unit } from "./officeSpace";
import { Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { chairAt, checkAt, fillAt, lampAt, lightAt, rinseAt, scanAt, trayAt } from "./dentistchairMotion";

/**
 * Dentist's treatment place: chair, unit with bowl and cup, lamp and tray on arms of one post, screen. Sources: briefs/dentistchair.md.
 * x from the feet to the head, y away from us, z up from the floor; 1 cm = 0.55.
 */
const FLOOR: Tones = { fill: "#CFE3E4", shade: "#93AEB2", light: "#E3F0F0" };
const WHITE: Tones = { fill: "#F1F4F8", shade: "#B9C3D1", light: "#FFFFFF" };
const TEAL: Tones = { fill: "#25A79B", shade: "#15736B", light: "#7FDCD2" };
const DARK: Tones = { fill: "#4A5468", shade: "#2D3443", light: "#75829A" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const GLAZE: Tones = { fill: "#DDE9F2", shade: "#A3B6C6", light: "#FFFFFF" };
const WATER = "#6CC4F0";
const POST = { x: -20, y: 38 };
const REACH = 47; // of the arm of the tray
const RAD = Math.PI / 180;

/**
 * A cushion or shell: a side outline with round corners, given its width; `place` turns (along, up from its underside) into x and z.
 * Few clean areas: flat sides, one strip for every round corner, one narrow strip along the near edge, the near side.
 */
const Pad = ({ view, place, long, thick, y, tones, outer = 3.4, r = 2.6 }: { view: View; place: (u: number, w: number) => Pt; long: number; thick: number; y: [number, number]; tones: Tones; outer?: number; r?: number }) => {
  const [edge, less, steps] = [1.6, 1.1, 8];
  const at = ([u, w]: Pt, depth: number): V => { const [x, z] = place(u, w); return [x, depth, z]; };
  const round = Math.min(r, thick / 2 - 0.05);
  const [full, inset] = [roundedRect(long, thick, round, steps), roundedRect(long - 2 * less, thick - 2 * less, Math.max(0.3, round - less), steps).map(([u, w]): Pt => [u + less, w + less])];
  const n = full.length;
  const normalOf = (i: number): V => { const [p, q] = [at(full[i], 0), at(full[(i + 1) % n], 0)]; const raw = unit([q[2] - p[2], 0, p[0] - q[0]]); const middle = at([long / 2, thick / 2], 0); return raw[0] * (p[0] - middle[0]) + raw[2] * (p[2] - middle[2]) < 0 ? [-raw[0], 0, -raw[2]] : raw; };
  // corner k = `steps` pieces, then one flat side
  const flatTone = (k: number) => softTone(normalOf(((k + 4) % 4) * (steps + 1) + steps), tones);
  const near = softTone([0, -1, 0], tones);
  const parts = range(n).map((i) => { const k = Math.floor(i / (steps + 1)); const tone = i % (steps + 1) === steps ? flatTone(k) : blend(0.5, flatTone(k - 1), flatTone(k)); const j = (i + 1) % n; return { normal: normalOf(i), tone, strip: [at(full[i], y[0] + edge), at(full[j], y[0] + edge), at(full[j], y[1]), at(full[i], y[1])], rim: [at(inset[i], y[0]), at(inset[j], y[0]), at(full[j], y[0] + edge), at(full[i], y[0] + edge)] }; });
  const seen = parts.filter((q) => view.sees(q.strip[0], q.normal));
  const face = view.d(inset.map((q) => at(q, y[0])));
  return (
    <>
      <path d={[...seen.map((q) => view.d(q.strip)), ...parts.map((q) => view.d(q.rim)), face].join(" ")} fill={INK} {...line(outer)} />
      {seen.map((q, i) => <path key={i} d={view.d(q.strip)} fill={q.tone} {...line(0.6, q.tone)} />)}
      {parts.map((q, i) => { const tone = blend(0.5, q.tone, near); return <path key={i} d={view.d(q.rim)} fill={tone} {...line(0.6, tone)} />; })}
      <path d={face} fill={near} />
    </>
  );
};

/** One smooth strip over the round side of a turned thing, `from`..`to` degrees to the right of the middle that faces us. */
const Shine = ({ view, foot, shape, from, to, fill }: { view: View; foot: V; shape: [number, number][]; from: number; to: number; fill: string }) => {
  const place = (h: number, r: number, q: number): V => [foot[0] + Math.cos(q) * r, foot[1] + Math.sin(q) * r, foot[2] + h];
  // the angle whose edge lies furthest to the right on the picture; we look at the side 90 degrees before it
  const right = range(180).map((i) => i * 2 * RAD).reduce((best, q) => (view.p(place(0, 5, q))[0] > view.p(place(0, 5, best))[0] ? q : best), 0);
  const middle = right - 90 * RAD;
  return <path d={view.d([...shape.map(([h, r]) => place(h, r, middle + from * RAD)), ...[...shape].reverse().map(([h, r]) => place(h, r, middle + to * RAD))])} fill={fill} />;
};
const BOWL_SHAPE = range(15).map((k): [number, number] => { const p = k / 14; return [8.6 * p, 3.4 + 4.2 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, p * 1.05)))]; });
/** Place on the side of the stool's seat, `h` above its underside; -90 degrees points to the front. */
const stoolSpot = (degrees: number, h: number): V => { const r = 7 + 2.4 * Math.sin((h / 5.6) * Math.PI) ** 0.7; return [55 + Math.cos(degrees * RAD) * r, 14 + Math.sin(degrees * RAD) * r, 17 + h]; };
const STOOL_SHAPE = range(13).map((k): [number, number] => [(5.6 * k) / 12, 7 + 2.4 * Math.sin((k / 12) * Math.PI) ** 0.7]);
/** Arm of two links that reaches from the post to a place on the floor plan. */
const elbowOf = (to: [number, number], l1: number, l2: number): [number, number] => {
  const [dx, dy] = [to[0] - POST.x, to[1] - POST.y];
  const far = Math.min(l1 + l2 - 0.1, Math.hypot(dx, dy));
  const q = Math.atan2(dy, dx) - Math.acos((far * far + l1 * l1 - l2 * l2) / (2 * far * l1));
  return [POST.x + Math.cos(q) * l1, POST.y + Math.sin(q) * l1];
};

const Chair = ({ view, t }: { view: View; t: number }) => {
  const { back, legs, seat, tilt } = chairAt(t);
  /** A place on a part that turns round (x, z). */
  const turned = (x: number, z: number, degrees: number) => (u: number, w: number): Pt => { const [c, s] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]; return [x + u * c - w * s, z + u * s + w * c]; };
  const on = turned(-14, seat, tilt);
  const hip = on(25, 0);
  const knee = on(1, 0);
  const upper = turned(hip[0], hip[1], back);
  const lower = (u: number, w: number): Pt => { const f = turned(knee[0], knee[1], 180 + legs); return f(u, -w); };
  const isRearSeen = view.sees([hip[0], 0, hip[1]], [Math.sin(back * RAD), 0, -Math.cos(back * RAD)]);
  const shell = <Pad view={view} place={(u, w) => upper(u, w - 3)} long={41} thick={4} y={[-10.5, 10.5]} tones={WHITE} outer={3} />;
  const pad = <Pad view={view} place={(u, w) => upper(u + 1, w + 0.6)} long={41} thick={6} y={[-12, 12]} tones={TEAL} />;
  const headrod = <Rod view={view} from={[upper(40, 1.4)[0], 0, upper(40, 1.4)[1]]} to={[upper(48, 1.4)[0], 0, upper(48, 1.4)[1]]} r={1.4} tones={STEEL} outer={2.4} inner={0} />;
  const head = <Pad view={view} place={(u, w) => upper(u + 44.4, w + 0.2)} long={13} thick={5.6} y={[-8, 8]} tones={TEAL} outer={3.2} />;
  const lit = lightAt(t);
  const arm = (y: number) => {
    const [ax, az] = on(20, 15);
    const [bx, bz] = on(19, 0);
    return (
      <>
        <Rod view={view} from={[bx, y, bz]} to={[ax, y, az]} r={1.3} tones={STEEL} outer={2.4} inner={0} />
        <Pad view={view} place={(u, w) => on(u + 3, w + 14)} long={20} thick={3.4} y={[y - 2.2, y + 2.2]} tones={WHITE} outer={2.6} r={1.6} />
      </>
    );
  };
  return (
    <>
      <Cast view={view} points={[[-30, -11, 0], [24 + 34 * Math.cos(back * RAD), -11, 0], [24 + 34 * Math.cos(back * RAD), 11, 0], [-30, 11, 0]]} opacity={0.2} />
      <Box view={view} from={[-20, -9, 0]} to={[18, 9, 3.6]} tones={WHITE} outer={3.2} inner={1.2} />
      {/* bellows round the lifting column: its folds open while the chair rises */}
      {range(6).map((i) => { const h = (seat - 7.4) / 6; const less = i % 2; return <Box key={i} view={view} from={[-9 + less, -6.4 + less, 3.6 + i * h]} to={[11 - less, 6.4 - less, 3.6 + (i + 1) * h]} tones={DARK} outer={2} inner={0.7} />; })}
      <Pad view={view} place={(u, w) => on(u + 1, w - 5)} long={24} thick={5} y={[-10, 10]} tones={WHITE} outer={3} />
      {arm(14.4)}
      <Pad view={view} place={(u, w) => lower(u, w - 3)} long={32} thick={3.4} y={[-9, 9]} tones={WHITE} outer={2.8} r={1.6} />
      <Pad view={view} place={(u, w) => lower(u, w)} long={33} thick={5} y={[-10, 10]} tones={TEAL} />
      {!isRearSeen && <>{shell}{headrod}</>}
      <Pad view={view} place={(u, w) => on(u, w)} long={27} thick={6} y={[-12, 12]} tones={TEAL} />
      {pad}
      {isRearSeen && <>{shell}{headrod}</>}
      {head}
      {/* seams of the cushions, clean cover at the feet, light on the head rest */}
      <path d={[[13, upper, 6.65], [27, upper, 6.65]].map(([u, f, w]) => { const g = f as (a: number, b: number) => Pt; const [x, z] = g(u as number, w as number); return view.d([[x, -10.6, z], [x, 10.6, z]], true); }).join(" ")} fill="none" {...line(1.1, TEAL.shade)} opacity={view.sees([hip[0], 0, hip[1]], [-Math.sin(back * RAD), 0, Math.cos(back * RAD)]) ? 1 : 0} />
      <path d={view.d(([[20, -9], [31.4, -9], [31.4, 9], [20, 9]] as Pt[]).map(([u, y]): V => { const [x, z] = lower(u, 5.1); return [x, y, z]; }))} fill="#DDF3F6" {...line(1)} />
      {lit > 0.02 && <path d={view.d(range(40).map((i): V => { const q = (i / 40) * 2 * Math.PI; const [x, z] = upper(50.8 + Math.cos(q) * 4.6 * lit, 5.9); return [x, Math.sin(q) * 5.4 * lit, z]; }))} fill="#D9FBF4" />}
      {arm(-14.4)}
    </>
  );
};

/** The unit at the far side: cabinet, bowl with a spout, cup under its tap. */
const Unit = ({ view, t }: { view: View; t: number }) => {
  const front = createPlane(view, [-44, 25.95, 0], [1, 0, 0], [0, 0, 1]);
  const bowl: V = [-27, 31, 47];
  const cup: V = [-39.6, 30.4, 44];
  const fill = fillAt(t);
  const rinse = rinseAt(t);
  const inside = ringOf([bowl[0], bowl[1], bowl[2] + 5.6], [0, 0, 1], 5.9, 48);
  return (
    <>
      <Cast view={view} points={[[-44, 26, 0], [-16, 26, 0], [-16, 45, 0], [-44, 45, 0], [-16, 45, 20]]} opacity={0.18} />
      <Box view={view} from={[-42, 28, 0]} to={[-18, 44, 4]} tones={DARK} outer={2.6} inner={0.9} />
      <Box view={view} from={[-44, 26, 4]} to={[-16, 45, 42]} tones={WHITE} outer={3.6} inner={1.4} />
      <path d={front.round(3, 8, 25, 28, 1.6)} fill={WHITE.shade} {...line(1.1)} />
      <path d={front.round(4.4, 9.4, 23.6, 26.6, 1)} fill={WHITE.fill} {...line(0.8)} />
      <path d={front.lines([[20.6, 14, 20.6, 22]])} fill="none" {...line(1.4, STEEL.shade)} />
      <path d={range(3).map((i) => front.circle(6 + i * 4, 33.4, 1.2, 0, 24)).join(" ")} fill={TEAL.fill} {...line(0.8)} />
      <path d={front.circle(21, 33.4, 1.7, 0, 24)} fill={STEEL.fill} {...line(0.8)} />
      <Box view={view} from={[-45, 25, 42]} to={[-15, 46, 44]} tones={GLAZE} outer={3} inner={1} />
      {/* bowl: water runs round its inside */}
      <Turned3 view={view} foot={[bowl[0], bowl[1], 44]} shape={BOWL_SHAPE} tones={{ fill: GLAZE.fill, shade: GLAZE.fill, light: GLAZE.fill }} caps={{ to: "#FFFFFF" }} n={56} outer={2.6} inner={0} crease={60} />
      <Shine view={view} foot={[bowl[0], bowl[1], 44]} shape={BOWL_SHAPE.slice(1, 13)} from={26} to={80} fill={GLAZE.shade} />
      <path d={view.d(ringOf([bowl[0], bowl[1], 52.65], [0, 0, 1], 6.3, 48))} fill={GLAZE.shade} {...line(0.9)} />
      <Own.clipPath id="bowl"><path d={view.d(ringOf([bowl[0], bowl[1], 52.65], [0, 0, 1], 6, 48))} /></Own.clipPath>
      <Own.g clipPath="url(#bowl)">
        <path d={view.d(inside.map((q): V => [q[0], q[1], q[2] - 2]))} fill={GLAZE.light} />
        <path d={view.d(ringOf([bowl[0], bowl[1], 48.6], [0, 0, 1], 1.5, 24))} fill={DARK.fill} {...line(0.7)} />
        {rinse.share > 0.02 && <path d={view.d(range(30).map((i): V => { const q = 0.9 + (i / 29) * 5.2 * rinse.share; const r = 5.4 - (i / 29) * 3.4 * rinse.share; return [bowl[0] + Math.cos(q) * r, bowl[1] + Math.sin(q) * r, 51.4 - (i / 29) * 2.4 * rinse.share]; }), true)} fill="none" {...line(1.5, WATER)} />}
        {rinse.share > 0.98 && <path d={view.d(range(30).map((i): V => { const q = 0.9 + (i / 29) * 5.2; const r = 5.4 - (i / 29) * 3.4; return [bowl[0] + Math.cos(q) * r, bowl[1] + Math.sin(q) * r, 51.4 - (i / 29) * 2.4]; }), true)} fill="none" {...line(0.7, "#FFFFFF")} strokeDasharray="3 5" strokeDashoffset={(-rinse.turn * 32).toFixed(2)} />}
      </Own.g>
      {/* spouts: one for the bowl, one for the cup */}
      <Wire view={view} points={smooth([[-20.4, 41, 44], [-20.4, 41, 54], [-20.4, 37.6, 57], [-21.6, 35.4, 54.6]], 7)} r={0.8} tones={STEEL} outer={1.7} />
      {fill.runs > 0.02 && <path d={view.d([[cup[0], cup[1], 57], [cup[0], cup[1], 45.4 + 5.6 * fill.share]], true)} fill="none" {...line(1.7 * fill.runs, WATER)} />}
      <Cast view={view} floor={44} points={ringOf([cup[0] + 1, cup[1], 44], [0, 0, 1], 3, 24)} />
      <Turned3 view={view} foot={cup} shape={[[0, 2.5], [8, 3.3]]} tones={WHITE} caps={{ to: "#D5E1EC" }} n={44} outer={2} inner={0.8} />
      {fill.share > 0.02 && <path d={view.d(ringOf([cup[0], cup[1], 51.95], [0, 0, 1], 1.5 + 1.2 * fill.share, 36))} fill={WATER} {...line(0.5, "#3D9CCB")} />}
      <Wire view={view} points={smooth([[-39.6, 41, 44], [-39.6, 41, 56], [-39.6, 37, 60], [-39.6, 31, 60], [-39.6, 30, 57.4]], 7)} r={0.8} tones={STEEL} outer={1.7} />
    </>
  );
};

/** Screen on the post: outline of a tooth, a line that goes over it, a tick. */
const TOOTH: Pt[] = [[-5, 5.4], [-2.6, 6.8], [0, 5.8], [2.6, 6.8], [5, 5.4], [5.4, 2], [4.2, -1.4], [3.4, -6.4], [2, -7.2], [1, -3.6], [0, -2.4], [-1, -3.6], [-2, -7.2], [-3.4, -6.4], [-4.2, -1.4], [-5.4, 2]];
const roundTooth = (): Pt[] => smooth([...TOOTH, TOOTH[0]].map(([x, y]): V => [x, y, 0]), 5).map(([x, y]) => [x, y]);
const SMOOTH_TOOTH = roundTooth();
const Screen = ({ view, t }: { view: View; t: number }) => {
  const at = createPlane(view, [-56, 33.95, 73], [1, 0, 0], [0, 0, 1]);
  const scan = scanAt(t);
  const check = checkAt(t);
  return (
    <>
      <Rod view={view} from={[POST.x, POST.y, 83]} to={[-40, 37.6, 83]} r={1.4} tones={STEEL} outer={2.6} inner={0} />
      <Box view={view} from={[-56, 34, 73]} to={[-28, 37, 94]} tones={DARK} outer={3.4} inner={1.2} />
      <path d={at.round(1.6, 1.8, 26.4, 19.4, 0.9)} fill="#12283E" {...line(0.9)} />
      <path d={at.path(SMOOTH_TOOTH.map(([x, y]): Pt => [9.6 + x, 10.7 + y]))} fill="#E8F4FF" {...line(0.9, "#6FA9DC")} />
      <path d={at.path(([[-3.2, 4.6], [-1.6, 5.4], [-1.9, 2.4], [-3.4, 1.4]] as Pt[]).map(([x, y]): Pt => [9.6 + x, 10.7 + y]))} fill="#FFFFFF" />
      <path d={at.lines([[3.2, 3.4 + 14.6 * scan, 16, 3.4 + 14.6 * scan]])} fill="none" {...line(0.9, "#57D7C8")} />
      <path d={at.lines([[18, 16, 24.6, 16], [18, 13.4, 22.6, 13.4]])} fill="none" {...line(0.9, "#5C7FA3")} />
      <path d={at.circle(21.4, 7.4, 3.2, 0, 32)} fill={blend(check, "#23425F", "#2EC46F")} {...line(0.8)} />
      {check > 0.02 && <path d={at.path(TICK.map(([a, b]): Pt => [21.4 + a * 3 * check, 7.4 + b * 3 * check]), true)} fill="none" {...line(1.2, "#FFFFFF")} />}
    </>
  );
};

/** Lamp: flat round head with six lenses, held by a fork at the end of the arm. */
const Lamp = ({ view, t }: { view: View; t: number }) => {
  const [x, y, z] = lampAt(t);
  const [ex, ey] = elbowOf([x, y], 37, 32);
  const lit = lightAt(t);
  const n = unit([0.12, -0.72, -0.69]); // it looks down at the head rest and a little towards us
  const u = unit(cross([0, 0, 1], n));
  const v = cross(n, u);
  const ellipse = (at: V, ru: number, rv: number, m = 56): V[] => range(m).map((i) => { const q = (i / m) * 2 * Math.PI; return add(add(at, u, Math.cos(q) * ru), v, Math.sin(q) * rv); });
  const c: V = [x, y, z];
  const HIGH = 106;
  const neck = add(add(c, n, -4), v, 0);
  return (
    <>
      <Rod view={view} from={[POST.x, POST.y, HIGH]} to={[ex, ey, HIGH]} r={2} tones={WHITE} outer={3} inner={1} />
      <Turned3 view={view} foot={[ex, ey, HIGH - 4]} shape={[[0, 3], [8, 3]]} tones={STEEL} n={36} outer={2.8} inner={1} />
      <Rod view={view} from={[ex, ey, HIGH - 2]} to={[neck[0], neck[1], neck[2] + 9]} r={1.7} tones={WHITE} outer={2.8} inner={0.9} />
      <Rod view={view} from={[neck[0], neck[1], neck[2] + 10.4]} to={neck} r={1.5} tones={STEEL} outer={2.6} inner={0} />
      <Loft view={view} rings={[ellipse(add(c, n, -4.4), 6.4, 4), ellipse(add(c, n, -2.6), 11, 7), ellipse(c, 12, 8)]} tones={WHITE} caps={{ to: WHITE.fill }} outer={3} inner={1} crease={50} />
      <path d={view.d(ellipse(add(c, n, 0.1), 11.6, 7.5))} fill={blend(lit, "#8FA3BC", "#FFE48A")} />
      {[[-5.8, 2], [0, 2.9], [5.8, 2], [-5.8, -2.2], [0, -2.9], [5.8, -2.2]].map(([a, b]) => <path key={`${a}${b}`} d={view.d(ellipse(add(add(add(c, n, 0.2), u, a), v, b), 2.1, 2.1, 24))} fill={blend(lit, "#D7E2EF", "#FFFFFF")} {...line(0.7, blend(lit, "#4A5468", "#C98F1A"))} />)}
      {/* handles left and right */}
      {[-1, 1].map((k) => <Rod key={k} view={view} from={add(c, u, k * 12.4)} to={add(c, u, k * 17)} r={1} tones={TEAL} outer={2} inner={0.6} n={16} />)}
    </>
  );
};

/** Tray on its arm: mirror, probe and tweezers on it, three hand pieces in the holder before it, their hoses below. */
const Tray = ({ view, t }: { view: View; t: number }) => {
  const q = trayAt(t) * RAD;
  const [cx, cy] = [POST.x + Math.cos(q) * REACH, POST.y + Math.sin(q) * REACH];
  const Z = 58;
  const at = (a: number, b: number, c = 0): V => [cx + a, cy + b, Z + c];
  const top = createPlane(view, at(0, 0, 0.9), [1, 0, 0], [0, 1, 0]);
  return (
    <>
      <Rod view={view} from={[POST.x, POST.y, Z - 4]} to={at(0, 2, -4)} r={1.9} tones={WHITE} outer={3} inner={1} />
      <Turned3 view={view} foot={at(0, 2, -5.6)} shape={[[0, 3], [4, 3]]} tones={STEEL} n={32} outer={2.4} inner={0.8} />
      {/* hoses hang from the holder and go back under the tray */}
      {[-8, -2, 4].map((a, i) => <Wire key={a} view={view} points={smooth([at(a, -13.4, -1), at(a - 0.4, -14, -8 - i), at(a + 2, -10, -12 - i), at(a + 3, -4, -5)], 7)} r={0.6} tones={DARK} outer={1.2} />)}
      <Box view={view} from={at(-14, -10, -1.6)} to={at(14, 10, 0.8)} tones={STEEL} outer={3} inner={1} />
      <path d={top.round(-12.2, -8.2, 12.2, 8.2, 1.6)} fill="#E9F6F6" {...line(1)} />
      {/* mirror, probe, tweezers, two rolls of cotton */}
      <path d={top.lines([[-9, -5.4, -6, 2.4]])} fill="none" {...line(2)} /><path d={top.lines([[-9, -5.4, -6, 2.4]])} fill="none" {...line(0.9, STEEL.fill)} />
      <path d={top.circle(-5.1, 4.6, 2, 0, 28)} fill="#BFE0FA" {...line(1)} />
      <path d={top.path([[-4.4, -5.6], [-1.4, 3.4], [-0.2, 5.4], [1.2, 4.6]], true)} fill="none" {...line(1.9)} /><path d={top.path([[-4.4, -5.6], [-1.4, 3.4], [-0.2, 5.4], [1.2, 4.6]], true)} fill="none" {...line(0.8, STEEL.fill)} />
      <path d={top.path([[2.6, 5.4], [0.8, -5.4], [4.4, 5.2]], true)} fill="none" {...line(1.9)} /><path d={top.path([[2.6, 5.4], [0.8, -5.4], [4.4, 5.2]], true)} fill="none" {...line(0.8, STEEL.fill)} />
      {[-3.6, 0.6].map((b) => <Rod key={b} view={view} from={at(6.4, b, 2)} to={at(10.6, b, 2)} r={1.2} tones={WHITE} outer={1.5} inner={0.5} n={18} />)}
      {/* holder with the hand pieces */}
      <Box view={view} from={at(-12, -15, -1)} to={at(8, -10.4, 1.6)} tones={WHITE} outer={2.6} inner={0.9} />
      {[-8, -2, 4].map((a, i) => (
        <g key={a}>
          <Turned3 view={view} foot={at(a, -13, 1.6)} axis={[0, -0.1, 1]} shape={[[0, 1.1], [6, 1.3], [9, 0.9], [9.6, 1.2]]} tones={[TEAL, STEEL, WHITE][i]} n={24} outer={1.8} inner={0.4} crease={50} />
          <Rod view={view} from={at(a, -13.8, 11)} to={at(a + 2.6, -14, 12.2)} r={0.8} tones={STEEL} outer={1.5} inner={0} n={14} />
        </g>
      ))}
    </>
  );
};

export const DentistchairObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 26, pitch: 21, far: 900, look: [2, 8, 46], at: [98, 100], zoom: 1.14 });
  const floor = createPlane(view, [0, 0, 0.02], [1, 0, 0], [0, 1, 0]);
  return (
    <g transform={`translate(0 ${(groundShift(view, [66, -30, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 66]} y={[-30, 50]} tones={FLOOR} />
      <path d={floor.lines([...range(7).map((i): [number, number, number, number] => [-46 + i * 16, -25.4, -46 + i * 16, 45.4]), ...range(4).map((i): [number, number, number, number] => [-57.4, -14 + i * 16, 61.4, -14 + i * 16])])} fill="none" {...line(0.9, "#B5D0D2")} />
      <Unit view={view} t={t} />
      <Rod view={view} from={[POST.x, POST.y, 44]} to={[POST.x, POST.y, 112]} r={2.4} tones={WHITE} outer={3.2} inner={1.1} />
      <Screen view={view} t={t} />
      {/* stool of the dentist */}
      <Cast view={view} points={ringOf([55, 14, 0], [0, 0, 1], 9, 28)} opacity={0.2} />
      {range(5).map((i) => { const q = i * 72 * RAD + 0.4; return <Rod key={i} view={view} from={[55, 14, 3.4]} to={[55 + Math.cos(q) * 9, 14 + Math.sin(q) * 9, 2.2]} r={1} tones={DARK} outer={2.2} inner={0} n={14} />; })}
      <Rod view={view} from={[55, 14, 3]} to={[55, 14, 18]} r={1.6} tones={STEEL} outer={2.4} inner={0} />
      <Turned3 view={view} foot={[55, 14, 17]} shape={STOOL_SHAPE} tones={{ fill: TEAL.fill, shade: TEAL.fill, light: TEAL.fill }} n={64} outer={2.8} inner={0} crease={60} />
      {/* shade along the lower right side, thin at both ends */}
      <path d={view.d([...range(25).map((k) => stoolSpot(-106 + k * 4.6, 1.2)), ...range(25).map((k) => stoolSpot(4.4 - k * 4.6, 1.2 + 1.7 * Math.sin((k / 24) * Math.PI)))])} fill={TEAL.shade} />
      <path d={view.d(ringOf([55, 13.4, 22.7], [0, 0, 1], 5.8, 56))} fill={TEAL.light} />
      <Chair view={view} t={t} />
      <Tray view={view} t={t} />
      <Lamp view={view} t={t} />
      {/* foot switch with its cable */}
      <Wire view={view} points={smooth([[4, -9, 0.8], [8, -16, 0.6], [18, -14, 0.6], [23, -18.6, 1]], 8)} r={0.6} tones={DARK} outer={1.3} />
      <Turned3 view={view} foot={[27, -20, 0]} shape={[[0, 5], [1.6, 4.8], [1.61, 3], [3.2, 2.7]]} tones={DARK} n={40} outer={2.2} inner={0.7} />
      <path d={view.d(ringOf([27, -20, 3.25], [0, 0, 1], 1.8, 28))} fill={INK} opacity={0.25} />
    </g>
  );
};
