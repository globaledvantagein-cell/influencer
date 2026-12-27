import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, createView, range } from "./officeSpace";
import { type Plane, Slab, createPlane, groundShift, line } from "./officeParts";
import { drawerAt, liftAt } from "./toolboxcartMotion";

/**
 * Workshop cart with five drawers: spanners, screwdrivers and sockets lie in their foam.
 * Sources: briefs/toolboxcart.md. x to the right, y away from us (0 = front of the cart), z up from the floor.
 */
const RED: Tones = { fill: "#DC3B32", shade: "#9E211C", light: "#F67A6E" };
const DARK: Tones = { fill: "#333B47", shade: "#212730", light: "#566273" };
const CHROME: Tones = { fill: "#CDD5E0", shade: "#8E9AAC", light: "#F6F9FC" };
const FLOOR: Tones = { fill: "#C3CAD4", shade: "#8C97A6", light: "#DDE2E9" };
const RUBBER: Tones = { fill: "#3C434E", shade: "#22272F", light: "#626C7A" };
const YELLOW: Tones = { fill: "#F7C52F", shade: "#C08E12", light: "#FFE38A" };
const FOAM = "#39424F";
const [W, D, LOW, HIGH] = [40, 44, 14, 92];
const OUT = 36; // way of a drawer
/** Foot and height of the drawers, from above. */
const DRAWERS = [11, 11, 12, 16, 19].reduce<{ z: number; high: number }[]>((all, high) => [...all, { z: (all.length ? all[all.length - 1].z : HIGH - 2.4) - high - 1.1, high }], []);

const circle = (x: number, y: number, r: number, n = 28): Pt[] => range(n).map((i) => [x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r]);
/** Outline of a combination spanner from its ring at (x, y) up to its jaw, `long` units away. */
const spanner = (x: number, y: number, long: number, size: number): Pt[] => {
  const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 16): Pt[] => range(n + 1).map((i) => { const q = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });
  const [shaft, jaw] = [size * 0.36, y + long];
  const turn = 15; // the jaw stands a little askew
  const tooth = (side: 1 | -1, deep: number): Pt => { const q = ((90 + turn) * Math.PI) / 180; return [x + Math.cos(q) * deep - Math.sin(q) * side * size * 0.5, jaw + Math.sin(q) * deep + Math.cos(q) * side * size * 0.5]; };
  return [
    ...arc(x, y, size, 90 - 22, 90 - 338, 26),
    [x - shaft, y + size], [x - shaft, jaw - size],
    ...arc(x, jaw, size * 1.18, 250, 90 + turn + 26, 10),
    tooth(1, size * 0.95), tooth(1, -size * 0.1), tooth(-1, -size * 0.1), tooth(-1, size * 0.95),
    ...arc(x, jaw, size * 1.18, 90 + turn - 26, -70, 10),
    [x + shaft, jaw - size], [x + shaft, y + size],
  ];
};
const SPANNERS = range(6).map((i) => { const size = 2.9 + i * 0.22; return { x: -29.6 + i * 11 + i * 0.3, y: 8.6, long: 15.6 + i * 1.3, size }; });
const NEEDED = 3;

const Spanner = ({ on, at, out = 0 }: { on: Plane; at: (typeof SPANNERS)[number]; out?: number }) => (
  <>
    <path d={`${on.path(spanner(at.x, at.y, at.long, at.size), false, out)} ${on.path(circle(at.x, at.y, at.size * 0.55), false, out)}`} fill={CHROME.fill} fillRule="evenodd" {...line(0.9)} />
    <path d={on.lines([[at.x - at.size * 0.12, at.y + at.size + 0.8, at.x - at.size * 0.12, at.y + at.long - at.size - 0.8]], out)} fill="none" {...line(0.6, "#FFFFFF")} />
  </>
);
/** What lies in drawer `i`; y is measured from the inner side of its front. */
const Tools = ({ i, on, lift }: { i: number; on: Plane; lift: number }) => {
  if (i === 0) {
    return (
      <>
        {SPANNERS.map((q, k) => (
          <g key={k}>
            <path d={on.path(spanner(q.x, q.y, q.long, q.size))} fill={YELLOW.fill} {...line(2, YELLOW.fill)} />
            {(k !== NEEDED || lift < 0.01) && <Spanner on={on} at={q} />}
          </g>
        ))}
      </>
    );
  }
  if (i === 1) {
    return (
      <>
        {["#3F6FE0", "#3F6FE0", "#F2872F", "#F2872F", "#22A565", "#22A565"].map((colour, k) => {
          const [x, r, end] = [-29.5 + k * 11.8, 3.3 - (k % 2) * 0.5, 32.4 - (k % 2) * 4];
          const y = 5.4;
          const isCross = k % 2 === 1;
          const shaft: Pt[] = isCross
            ? [[x - 0.95, y + 11], [x + 0.95, y + 11], [x + 0.95, end - 2.4], [x + 0.35, end], [x - 0.35, end], [x - 0.95, end - 2.4]]
            : [[x - 0.95, y + 11], [x + 0.95, y + 11], [x + 0.95, end - 3.4], [x + 1.5, end - 2.6], [x + 1.5, end], [x - 1.5, end], [x - 1.5, end - 2.6], [x - 0.95, end - 3.4]];
          // handle: round end, slim neck, round collar
          const side = (s: 1 | -1): Pt[] => [...range(9).map((q): Pt => [x + s * r * Math.sin((q / 8) * (Math.PI / 2)), y + 2.6 * (1 - Math.cos((q / 8) * (Math.PI / 2)))]), [x + s * r, y + 8], [x + s * r * 0.86, y + 9.2], [x + s * r * 0.62, y + 10], [x + s * r * 0.62, y + 11.6]];
          const handle: Pt[] = [...side(1), ...side(-1).reverse()];
          return (
            <g key={k}>
              <path d={`${on.path(shaft)} ${on.path(handle)}`} fill={YELLOW.fill} {...line(2.2, YELLOW.fill)} />
              <path d={on.path(shaft)} fill={CHROME.fill} {...line(0.9)} />
              <path d={on.path(handle)} fill={colour} {...line(1.1)} />
              <path d={on.lines([[x - r * 0.36, y + 2.6, x - r * 0.36, y + 7], [x + r * 0.36, y + 2.6, x + r * 0.36, y + 7]])} fill="none" {...line(0.7, "#1B2230")} opacity={0.5} />
            </g>
          );
        })}
      </>
    );
  }
  return (
    <>
      {/* ratchet, then the sockets: the further row first */}
      <path d={on.path([[-27, 26.2], [22, 26.2], [22, 31.4], [-27, 31.4]])} fill={YELLOW.fill} {...line(2, YELLOW.fill)} />
      <path d={on.path([[-8, 27.6], [17, 27.6], [17, 30], [-8, 30]])} fill={CHROME.fill} {...line(1)} />
      <path d={on.round(-26.4, 26.4, -7, 31.2, 2.2)} fill="#3F6FE0" {...line(1.1)} />
      <path d={on.lines([[-22, 27.6, -22, 30], [-18.6, 27.6, -18.6, 30], [-15.2, 27.6, -15.2, 30], [-11.8, 27.6, -11.8, 30]])} fill="none" {...line(0.8, "#1D3C8C")} />
      <path d={on.path(circle(20, 28.8, 4))} fill={CHROME.fill} {...line(1.1)} />
      <path d={on.path(circle(20, 28.8, 1.7))} fill={CHROME.shade} {...line(0.7)} />
      {[1, 0].flatMap((row) => range(8).map((k) => {
        const [x, y, r] = [-31 + k * 8.8, 6 + row * 8.4, 2.2 + k * 0.13 + row * 0.2];
        return (
          <g key={`${row} ${k}`}>
            <path d={on.path(circle(x, y, r + 0.7))} fill={YELLOW.fill} />
            <Turned3 view={on.view} foot={on.at(x, y, 0)} shape={[[0, r], [2.8, r]]} tones={CHROME} outer={1.7} inner={0.6} n={28} />
            <path d={on.path(range(6).map((q): Pt => [x + Math.cos(q * 1.0472) * r * 0.58, y + Math.sin(q * 1.0472) * r * 0.58]), false, 2.85)} fill={DARK.shade} />
          </g>
        );
      }))}
    </>
  );
};

export const ToolboxcartObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 27, pitch: 30, far: 840, look: [3, 4, 46], at: [99, 99], zoom: 1.13 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const side = createPlane(view, [W, 0, 0], [0, 1, 0], [0, 0, 1]);
  const top = createPlane(view, [0, 0, HIGH + 2.4], [1, 0, 0], [0, 1, 0]);
  const lift = liftAt(t);
  const castor = (x: number, y: number) => (
    <g key={`${x} ${y}`}>
      <Box view={view} from={[x - 3, y - 2.6, 9.4]} to={[x + 3, y + 2.6, LOW]} tones={CHROME} outer={2.4} inner={0.8} />
      <Turned3 view={view} foot={[x - 1.9, y, 5.2]} axis={[1, 0, 0]} shape={[[0, 4.6], [0.6, 5.2], [3.2, 5.2], [3.8, 4.6]]} tones={RUBBER} outer={2.8} inner={0.9} n={40} />
      <path d={createPlane(view, [x + 1.95, 0, 0], [0, 1, 0], [0, 0, 1]).circle(y, 5.2, 2.2, 0, 32)} fill={CHROME.fill} {...line(0.9)} />
    </g>
  );
  const drawer = (i: number) => {
    const { z, high } = DRAWERS[i];
    const pull = i < 3 ? OUT * drawerAt(t, i) : 0;
    const face = -1.6 - pull;
    const plate = createPlane(view, [0, face, z], [1, 0, 0], [0, 0, 1]);
    const inside = createPlane(view, [0, -pull, z + high - 3.4], [1, 0, 0], [0, 1, 0]);
    return (
      <g key={i}>
        {pull > 0.05 && (
          <>
            <Cast view={view} points={[[-W, face, 0], [W, face, 0], [W, 0, 0], [-W, 0, 0]]} opacity={0.12} />
            {/* hollow behind the drawer, telescopic rail, side of the drawer */}
            <path d={view.d([[-W + 1.4, -0.05, z], [W - 1.4, -0.05, z], [W - 1.4, -0.05, z + high], [-W + 1.4, -0.05, z + high]])} fill={INK} />
            <Box view={view} from={[-W + 2.4, -pull - 0.2, z + 1]} to={[W - 2.4, 0, z + high - 1.2]} tones={DARK} outer={2.4} inner={0.9} />
            {pull > 3 && <path d={createPlane(view, [W - 2.35, 0, z], [0, 1, 0], [0, 0, 1]).rect(-pull * 0.8, 3, 0, 6)} fill={CHROME.fill} {...line(1)} />}
            <path d={view.d([[-W + 2.4, -pull, z + high - 1.18], [W - 2.4, -pull, z + high - 1.18], [W - 2.4, 0, z + high - 1.18], [-W + 2.4, 0, z + high - 1.18]])} fill={FOAM} {...line(0.9)} />
            <Tools i={i} on={createPlane(view, inside.at(0, 0, 2.25), [1, 0, 0], [0, 1, 0])} lift={lift} />
          </>
        )}
        <Box view={view} from={[-W + 1.2, face, z]} to={[W - 1.2, -pull, z + high]} tones={RED} outer={i < 3 && pull > 0.05 ? 3 : 2} inner={1.3} />
        <path d={plate.round(-W + 7, high - 5.8, W - 7, high - 2.8, 1)} fill={CHROME.fill} {...line(1.2)} />
        <path d={plate.lines([[-W + 8.4, high - 5, W - 8.4, high - 5]])} fill="none" {...line(0.8, CHROME.shade)} />
        {high > 13 && <path d={plate.round(-9, 3, 9, high - 8, 1)} fill="#FFFFFF" {...line(1)} />}
        {high > 13 && <path d={plate.lines([[-6, (high - 5) / 2, 6, (high - 5) / 2]])} fill="none" {...line(1.1, "#A9B3C1")} />}
      </g>
    );
  };
  /** Folding rule: along its length, across, up. */
  const rule = (a: number, b: number, c: number): V => [-32 + a * 0.978 - b * 0.208, 24 + a * 0.208 + b * 0.978, HIGH + 2.4 + c];
  const needed = SPANNERS[NEEDED];
  const pulled = OUT * drawerAt(t, 0);
  const above = createPlane(view, [0, -pulled, DRAWERS[0].z + DRAWERS[0].high - 1.15], [1, 0, 0], [0, 1, 0]);

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -46, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-56, 62]} y={[-46, 54]} tones={FLOOR} />
      {/* marked place for the cart */}
      <path d={floor.path([[-50, -5], [54, -5], [54, 49], [-50, 49]])} fill="none" {...line(3, "#F7C52F")} />
      <path d={floor.lines([[-53, -26, 59, -26], [-18, -43, -18, -28], [24, -43, 24, -28]])} fill="none" {...line(0.9, "#AAB3C0")} />
      <Cast view={view} points={[[-W, 0, 0], [W, 0, 0], [W, D, 0], [-W, D, 0], [W, D, 26], [W, 0, 26]]} opacity={0.22} />
      {[[-32, 38], [32, 38], [-32, 6], [32, 6]].map(([x, y]) => castor(x, y))}

      <Box view={view} from={[-W, 0, LOW]} to={[W, D, HIGH]} tones={RED} outer={5} inner={1.7} />
      <path d={view.d([[-W + 0.8, -0.02, LOW + 1], [W - 0.8, -0.02, LOW + 1], [W - 0.8, -0.02, HIGH - 1.4], [-W + 0.8, -0.02, HIGH - 1.4]])} fill={DARK.shade} />
      {/* side: panel with holes */}
      <path d={side.round(5, 22, D - 5, 72, 2)} fill={RED.fill} {...line(1.3)} />
      <path d={range(6).flatMap((i) => range(9).map((k) => side.circle(9.5 + i * 5, 26.5 + k * 5.1, 0.9, 0, 14))).join(" ")} fill="#5E1512" />
      {/* from below to above: whatever is inside is hidden by the front over it */}
      {range(5).map((i) => drawer(4 - i))}

      {/* top: rim, rubber mat, folding rule, tin with screws */}
      <Box view={view} from={[-W - 1.6, -2.6, HIGH - 1.6]} to={[W + 1.6, D + 1.6, HIGH + 2.4]} tones={DARK} outer={4.4} inner={1.5} />
      <path d={top.round(-W + 1.4, 0.4, W - 1.4, D - 1.4, 2)} fill="#4A5464" {...line(1.2)} />
      <path d={range(7).map((i) => top.lines([[-W + 5, 4.6 + i * 5.4, W - 5, 4.6 + i * 5.4]])).join(" ")} fill="none" {...line(0.8, "#3B4451")} />
      <Cast view={view} floor={HIGH + 2.4} points={[[-32, 24, HIGH + 2.4], [-1, 30, HIGH + 2.4], [-3, 37, HIGH + 2.4], [-33, 31, HIGH + 2.4]]} />
      <Cuboid view={view} at={rule} size={[29, 7, 4.4]} tones={YELLOW} outer={2.4} inner={1} />
      <path d={[1.75, 3.5, 5.25].map((b) => view.d([rule(1, b, 4.42), rule(28, b, 4.42)], true)).join(" ")} fill="none" {...line(0.6, "#A87A0C")} />
      <path d={range(9).map((k) => view.d([rule(2.5 + k * 3, -0.02, 0.6), rule(2.5 + k * 3, -0.02, k % 3 === 1 ? 2.8 : 1.9)], true)).join(" ")} fill="none" {...line(0.6)} />
      <Cast view={view} floor={HIGH + 2.4} points={[[13, 18, HIGH + 2.4], [27, 18, HIGH + 2.4], [27, 32, HIGH + 2.4], [13, 32, HIGH + 2.4]]} />
      <Turned3 view={view} foot={[20, 25, HIGH + 2.4]} shape={[[0, 7], [6.4, 7]]} tones={{ fill: "#3F6FE0", shade: "#2549A8", light: "#83A8F5" }} caps={{ to: "#22304F" }} outer={2.6} inner={1} n={44} />
      {range(7).map((k) => { const q = k * 2.4; const [x, y] = [20 + Math.cos(q) * (k ? 3.4 : 0), 25 + Math.sin(q) * (k ? 3.4 : 0)]; return <g key={k}><path d={view.d([[x, y, HIGH + 8.2], [x + Math.cos(q + 1) * 3, y + Math.sin(q + 1) * 2.4, HIGH + 9.6]], true)} fill="none" {...line(2)} /><path d={view.d([[x, y, HIGH + 8.2], [x + Math.cos(q + 1) * 3, y + Math.sin(q + 1) * 2.4, HIGH + 9.6]], true)} fill="none" {...line(1, CHROME.fill)} /></g>; })}

      {/* handle */}
      {[8, D - 8].map((y) => <Rod key={y} view={view} from={[W, y, 80]} to={[W + 7.4, y, 80]} r={1.5} tones={CHROME} outer={2.4} inner={0} />)}
      <Rod view={view} from={[W + 7.4, 3, 80]} to={[W + 7.4, D - 3, 80]} r={2} tones={DARK} outer={2.8} inner={0.8} />

      {lift >= 0.01 && <path d={above.path(spanner(needed.x + 1.5 + 2.5 * lift, needed.y - 1 - 2 * lift, needed.long, needed.size))} fill="#0E1218" opacity={0.42 - 0.12 * lift} />}
      {lift >= 0.01 && <Spanner on={above} at={needed} out={22 * lift} />}
    </g>
  );
};
