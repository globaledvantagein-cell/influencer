import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { soft } from "./calm";
import { Cast, Cuboid, Loft, type Pt, Rod, type Tones, Turned3, type V, Wire, createView, range, roundedRect, smooth } from "./officeSpace";
import { Label, Slab, createPlane, groundShift, line } from "./officeParts";
import { bladeAt, driftAt, liftAt, speedAt } from "./droneMotion";

/**
 * Delivery drone with a parcel: rotors start, it rises, hovers and lands on its pad again.
 * Sources: briefs/drone.md. Drone in its own space: x to the right, y away from us (nose towards us), z up from its skids.
 */
const SHELL: Tones = { fill: "#F2F4F8", shade: "#AEBACB", light: "#FFFFFF" };
const DARK: Tones = { fill: "#3A4351", shade: "#222832", light: "#667386" };
const ACCENT: Tones = { fill: "#F2872F", shade: "#B35A12", light: "#FFB878" };
const CARTON: Tones = { fill: "#D9A566", shade: "#A5733A", light: "#EFC792" };
const GRASS: Tones = { fill: "#9CC96A", shade: "#6B9640", light: "#B9DD8B" };
const [REACH_X, REACH_Y, HUB, BLADE] = [36, 32, 29, 17]; // place of the motors, height of the arms, length of a blade
const HIGH = 56;
const GRASS_MARKS: Pt[] = [[-51, -45], [-40, -37], [-52, -27], [-28, -46], [32, -44], [45, -46], [52, -31], [40, -33], [53, 26], [44, 40], [52, 45], [30, 45], [-34, 41], [-46, 46], [-52, 28], [-51, 4]];
const ARMS = [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const; // the far ones first

export const DroneObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 27, far: 860, look: [0, 0, 44], at: [100, 99], zoom: 1.16 });
  const [speed, blade, lift, drift] = [speedAt(t), bladeAt(t), liftAt(t), driftAt(t)];
  const [cos, sin] = [Math.cos((drift.lean * Math.PI) / 180), Math.sin((drift.lean * Math.PI) / 180)];
  const lean = ([x, y, z]: V): V => [x * cos + z * sin, y, z * cos - x * sin];
  const put = (q: V): V => { const [x, y, z] = lean([q[0], q[1], q[2] - HUB]); return [x + drift.x, y + drift.y, z + HUB + HIGH * lift]; };
  const ground = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const pad = createPlane(view, [0, 0, 2.4], [1, 0, 0], [0, 1, 0]);
  const [still, disc] = [1 - soft(speed, 0.16, 0.42), soft(speed, 0.14, 0.5)];

  const arm = ([sx, sy]: readonly [number, number]) => {
    const [x, y] = [sx * REACH_X, sy * REACH_Y];
    const top = createPlane(view, put([x, y, HUB + 8.4]), lean([1, 0, 0]), [0, 1, 0]);
    const turn = ((sx * sy * blade + 28 * sx) * Math.PI) / 180;
    const wing = (side: 1 | -1): Pt[] => ([[1.4, -1.1], [6, -2.4], [BLADE - 1.4, -1.5], [BLADE, 0], [BLADE - 1, 1.1], [5, 1.5], [1.4, 1.1]] as Pt[]).map(([a, b]) => [side * (a * Math.cos(turn) - b * Math.sin(turn)), side * (a * Math.sin(turn) + b * Math.cos(turn))]);
    return (
      <g key={`${sx} ${sy}`}>
        {/* pale disc of the turning blades: below arm and motor in the picture, so that their lines stay black */}
        {disc > 0.01 && <path d={`${top.circle(0, 0, BLADE, 0, 64)} ${top.circle(0, 0, BLADE * 0.7, 0, 56)}`} fill="#BFD6EC" fillRule="evenodd" opacity={0.42 * disc} />}
        {disc > 0.01 && <path d={top.circle(0, 0, BLADE * 0.7, 0, 56)} fill="#D7E6F5" opacity={0.3 * disc} />}
        <Rod view={view} from={put([sx * 12, sy * 11, HUB])} to={put([x, y, HUB])} r={2.3} tones={DARK} outer={3.2} inner={0} />
        {sy < 0 && <Rod view={view} from={put([sx * 11, sy * 10.4, HUB])} to={put([sx * 15.4, sy * 14.3, HUB])} r={3.5} tones={ACCENT} outer={2.4} inner={0.8} />}
        {sy < 0 && <Rod view={view} from={put([sx * 15.4, sy * 14.3, HUB])} to={put([sx * 23, sy * 20.4, HUB])} r={2.3} tones={DARK} outer={1.6} inner={0} />}
        <Rod view={view} from={put([sx * 23, sy * 20.4, HUB])} to={put([sx * 29, sy * 25.8, HUB])} r={2.9} tones={ACCENT} outer={2.4} inner={0.8} />
        {/* the arm goes on through the sleeve, on the side from which we look into it */}
        {sy < 0
          ? <Rod view={view} from={put([sx * 29, sy * 25.8, HUB])} to={put([x, y, HUB])} r={2.3} tones={DARK} outer={1.6} inner={0} />
          : <Rod view={view} from={put([sx * 23, sy * 20.4, HUB])} to={put([sx * 12, sy * 11, HUB])} r={2.3} tones={DARK} outer={1.6} inner={0} />}
        <Turned3 view={view} foot={put([x, y, HUB - 3.4])} axis={lean([0, 0, 1])} shape={[[0, 4.4], [8, 4.4], [9.4, 3.2]]} tones={SHELL} outer={3} inner={1} n={40} />
        <Rod view={view} from={put([x, y, HUB + 6])} to={put([x, y, HUB + 8.4])} r={1.1} tones={DARK} outer={1.6} inner={0} />
        {disc > 0.01 && <path d={top.circle(0, 0, BLADE, 0, 64)} fill="none" {...line(1.5, "#5D6B80")} opacity={disc} />}
        {still > 0.01 && <g opacity={still}>{([1, -1] as const).map((side) => <path key={side} d={top.path(wing(side))} fill="#566273" {...line(1.5)} />)}</g>}
        <path d={top.circle(0, 0, 2, 0.1, 32)} fill={ACCENT.fill} {...line(1.2)} />
      </g>
    );
  };
  /** One skid: two legs and the runner on the ground, bent out of one tube. */
  const skid = (side: 1 | -1) => (
    <g key={side}>
      <Wire view={view} points={smooth([[side * 8, 9, 24], [side * 13.6, 11, 12], [side * 16, 12, 3], [side * 16, 9, 1.4], [side * 16, 0, 1.4], [side * 16, -9, 1.4], [side * 16, -12, 3], [side * 13.6, -11, 12], [side * 8, -9, 24]], 7).map(put)} r={1.5} tones={DARK} outer={2.6} />
    </g>
  );
  const shadow = 1 + 0.06 * lift;
  const shade = (points: Pt[]) => pad.path(points.map(([x, y]) => [x * shadow + drift.x + 4 + 3 * lift, y * shadow + drift.y - 1]));
  const nose = createPlane(view, put([0, -15.3, HUB - 5]), lean([1, 0, 0]), lean([0, 0, 1]));

  return (
    <g transform={`translate(0 ${(groundShift(view, [58, -52, -7]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-58, 58]} y={[-52, 52]} tones={GRASS} high={7} />
      <path d={GRASS_MARKS.map(([x, y]) => ground.path([[x - 1.1, y + 1.8], [x, y], [x + 1.1, y + 2]], true)).join(" ")} fill="none" {...line(0.9, "#73A347")} />
      {/* pad */}
      <Cast view={view} points={range(48).map((i): V => [3 + Math.cos((i / 48) * 2 * Math.PI) * 43, -1 + Math.sin((i / 48) * 2 * Math.PI) * 43, 0])} opacity={0.18} />
      <Turned3 view={view} foot={[0, 0, 0]} shape={[[0, 41.6], [2.4, 41.6]]} tones={{ fill: "#3F6FE0", shade: "#2747A0", light: "#4F7DEA" }} caps={{ to: "#4676E6" }} outer={3.6} inner={1.4} n={80} />
      <path d={`${pad.circle(0, 0, 36, 0, 72)} ${pad.circle(0, 0, 31.4, 0, 72)}`} fill="#FFFFFF" fillRule="evenodd" />
      <Label on={pad} x={0} y={0} size={40} weight={800} fill="#FFFFFF">H</Label>
      {/* shadow: body, arms, rotors; paler and larger when the drone is high */}
      <g opacity={0.26 - 0.12 * lift}>
        <path d={[shade(roundedRect(32, 30, 8, 6).map(([x, y]) => [x - 16, y - 15])), ...ARMS.map(([sx, sy]) => shade(range(28).map((i) => [sx * REACH_X * 0.8 + Math.cos((i / 28) * 2 * Math.PI) * 8, sy * REACH_Y * 0.8 + Math.sin((i / 28) * 2 * Math.PI) * 8])))].join(" ")} fill={INK} />
      </g>

      {ARMS.slice(0, 2).map(arm)}
      {skid(-1)}
      {/* parcel in its clamp */}
      <Cuboid view={view} at={(a, b, c) => put([-10 + a, -10 + b, 5 + c])} size={[20, 20, 14]} tones={CARTON} outer={3} inner={1.1} />
      <path d={view.d([[-2.4, -10.05, 19], [2.4, -10.05, 19], [2.4, -10.05, 12.6], [-2.4, -10.05, 12.6]].map((q) => put(q as V)))} fill="#F4DDB4" {...line(0.9)} />
      <path d={view.d([[5, -10.05, 8], [8, -10.05, 8]].map((q) => put(q as V)), true)} fill="none" {...line(1.1, "#8A5A24")} />
      <Cuboid view={view} at={(a, b, c) => put([-11.6 + a, -4 + b, 17 + c])} size={[23.2, 8, 5]} tones={DARK} outer={2.4} inner={0.8} />
      {skid(1)}
      {/* shell */}
      <Loft view={view} rings={range(15).map((i) => { const a = ((-66 + i * 9) * Math.PI) / 180; const inset = 13.6 * (1 - Math.cos(a)); return roundedRect(32 - 2 * inset, 31 - 2 * inset, 11 - inset * 0.55, 16).map(([x, y]): V => put([x - 16 + inset, y - 15.5 + inset, 28.6 + 8 * Math.sin(a)])); })} tones={SHELL} outer={3.8} inner={0} crease={60} isSoft />
      <Loft view={view} rings={([[35.3, 0], [37.2, 1.4]] as [number, number][]).map(([z, inset]) => roundedRect(14 - 2 * inset, 14 - 2 * inset, 4, 14).map(([x, y]) => put([x - 7 + inset, y - 7 + inset, z])))} tones={ACCENT} outer={1.8} inner={0.8} />
      {/* nose: camera behind dark glass */}
      <path d={nose.round(-7, -0.4, 7, 7.8, 3.6)} fill="#22304A" {...line(1.4)} />
      <path d={nose.circle(0, 3.7, 2.7, 0.05, 36)} fill="#5C6C84" {...line(1.1)} />
      <path d={nose.circle(0, 3.7, 1.2, 0.1, 24)} fill="#141C2A" />
      {ARMS.slice(2).map(arm)}
      {/* lights at the front arms: red and green, always on */}
      {([[-1, "#FF4B3E"], [1, "#3BD671"]] as const).map(([sx, colour]) => { const [x, y] = view.p(put([sx * REACH_X, -REACH_Y - 4.4, HUB + 1.4])); return <circle key={sx} cx={x.toFixed(2)} cy={y.toFixed(2)} r={1.9} fill={colour} {...line(1)} />; })}
    </g>
  );
};
