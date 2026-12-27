import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend, loop, puff } from "./calm";
import { Box, Cast, Cuboid, Rod, type Tones, Turned3, type V, Wire, add, createView, cross, flatPath, hull, mixV, range, ringOf, smooth, unit, type Pt } from "./officeSpace";
import { cutTo, line, scatter } from "./officeParts";
import { bucketAt, bucketTipAt, drumAt, levelAt, sandAt, sandFallAt, sandyAt, shovelAt, shovelTipAt, waterAt, waterFallAt, wetAt } from "./cementmixerMotion";

/**
 * Concrete mixer on a building site: the drum turns in its yoke, a shovel of sand and a bucket of water go in, the mix gets wet. Marks, teeth
 * and blades turn with the drum, the mix stays level. Sources: briefs/cementmixer.md. x to the right, y away from us, z up from the ground.
 */
const DRUM: Tones = { fill: "#F07B35", shade: "#C95C1D", light: "#FFAC74" };
const FRAME: Tones = { fill: "#3F7FE0", shade: "#2858A8", light: "#84B2F6" };
const DARK: Tones = { fill: "#434D5D", shade: "#2A313D", light: "#6E7B90" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const WOOD: Tones = { fill: "#D69F5E", shade: "#A5713A", light: "#EDC38E" };
const SAND: Tones = { fill: "#E3C07E", shade: "#BC9550", light: "#F5DDA9" };
const GROUND: Tones = { fill: "#B9A88C", shade: "#8E7D62", light: "#D9CBB2" };
const WATER = "#6CC4F2";

/* drum: C = middle of the yoke, AXIS = where the mouth looks, ALONG and NEAR = level directions under the axis and across it */
const C: V = [4, 9, 57];
const AXIS = unit([-0.55, -0.5, 0.67]);
const ALONG = unit([-0.55, -0.5, 0]);
const NEAR = unit([0.5, -0.55, 0]);
const BACK = 20; // from C to the bottom of the drum
const LONG = 46;
const RADIUS = 22;
const MOUTH = 13.5;
const onAxis = (h: number): V => add(C, AXIS, h - BACK);
const ACROSS = unit(cross(AXIS, NEAR));
const around = (h: number, r: number, q: number): V => add(add(onAxis(h), NEAR, Math.cos(q) * r), ACROSS, Math.sin(q) * r);
const frame = (along: number, near: number, z: number): V => { const p = add(add([C[0], C[1], 0], ALONG, along), NEAR, near); return [p[0], p[1], z]; };
/** A stream that gets thinner on its way. */
const ribbon = (points: Pt[], from: number, to: number) => {
  const edge = (s: number) => points.map((p, i): Pt => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (s * (from + ((to - from) * i) / (points.length - 1))) / 2;
    return [p[0] - ((b[1] - a[1]) / long) * w, p[1] + ((b[0] - a[0]) / long) * w];
  });
  return flatPath([...edge(1), ...edge(-1).reverse()]);
};
const HEAP: V = [-47, -15, 0];
const BUCKET_REST: V = [-22, -35, 0];

export const CementmixerObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 19, far: 760, look: [-3, 0, 48], at: [99, 100], zoom: 1.21 });
  const [x0, x1, y0, y1] = [-67, 58, -47, 46];
  const ground = 189 - view.p([x1, y0, -6])[1];
  const turn = drumAt(t);
  const mouth = onAxis(LONG);
  const mix = blend(wetAt(t), blend(sandyAt(t), "#B7AFA3", "#CDB68B"), "#7F8893");

  /** A patch on the drum at height h and angle q; it is only there while its side looks at us. */
  const patch = (h: number, r: number, q: number, along: number, wide: number, slope = 0) => {
    const middle = around(h, r, q);
    const outward = add(add([0, 0, 0], NEAR, Math.cos(q)), ACROSS, Math.sin(q));
    if (!view.sees(middle, outward)) return "";
    return view.d(range(36).map((i) => { const k = (i / 36) * 2 * Math.PI; const up = Math.sin(k) * along; return around(h + up, r - up * slope + 0.05, q + (Math.cos(k) * wide) / r); }));
  };
  /* what is in the mouth: blades that turn, mix that stays level */
  const inside = (r: number, q: number) => around(LONG - 1.4, r, q);
  const edge = MOUTH - 1.9;
  const lipHeight = mouth[2] - edge * 0.743;
  const level = lipHeight - 3 + 2 * levelAt(t) + 0.25 * Math.sin(t / 11);
  const heart = add(mouth, AXIS, (level - mouth[2]) / AXIS[2]); // where the axis goes through the surface
  const pool = (k: number, n = 64) => range(n).map((i) => { const q = (i / n) * 2 * Math.PI; return view.p(add(add(heart, NEAR, Math.cos(q) * 19 * k), ALONG, Math.sin(q) * 20 * k)); });
  const opening = range(60).map((i) => view.p(inside(edge, (i / 60) * 2 * Math.PI)));
  const mixShape = cutTo(pool(1), opening);
  /** Middle of the mix that one sees: there everything falls. */
  const goal: Pt = [mixShape.reduce((s, p) => s + p[0], 0) / mixShape.length, mixShape.reduce((s, p) => s + p[1], 0) / mixShape.length];
  /** The part of a ring on the mix that one sees, as one open line that ends before the lip. */
  const well = cutTo(pool(0.97), range(60).map((i) => view.p(inside(edge - 1.7, (i / 60) * 2 * Math.PI))));
  const isIn = (p: Pt) => well.every((a, i) => { const b = well[(i + 1) % well.length]; const m = goal; const s = (q: Pt) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); return s(p) * s(m) >= -1e-9; });
  const shownPart = (ring: Pt[]) => {
    const start = ring.findIndex((p, i) => isIn(p) && !isIn(ring[(i + ring.length - 1) % ring.length]));
    const turned = start < 0 ? ring : [...ring.slice(start), ...ring.slice(0, start)];
    const end = turned.findIndex((p) => !isIn(p));
    return end < 0 ? turned : turned.slice(0, end);
  };
  const waves = range(3).map((i) => ((t / 96 + i / 3) % 1));

  /** One tube, bent round both front corners; `from` and `to` in parts of its way. Straight ends, so that two parts of it join without a line. */
  const bent = smooth([frame(-22, -28, 9), frame(-8, -28, 6.6), frame(14, -28, 3.6), frame(20.4, -26.6, 3), frame(22, -21, 3), frame(22, 0, 3), frame(22, 21, 3), frame(20.4, 26.6, 3), frame(14, 28, 3.6), frame(-8, 28, 6.6), frame(-22, 28, 9)], 8);
  const tube = (from: number, to: number) => {
    const d = view.d(bent.slice(Math.round(from * (bent.length - 1)), Math.round(to * (bent.length - 1)) + 1), true);
    return (
      <g fill="none" strokeLinejoin="round">
        <path d={d} stroke={INK} strokeWidth={7.8} />
        <path d={d} stroke={FRAME.shade} strokeWidth={4.9} />
        <path d={d} stroke={FRAME.fill} strokeWidth={3.2} transform="translate(-0.3 -0.8)" />
        <path d={d} stroke={FRAME.light} strokeWidth={1.3} transform="translate(-0.5 -1.5)" />
      </g>
    );
  };
  const side = (s: number) => (
    <>
      <Rod view={view} from={frame(-17, s * 28, 8.6)} to={frame(0, s * 28, C[2])} r={2} tones={FRAME} outer={3} inner={0} />
      <Rod view={view} from={frame(13, s * 28, 4)} to={frame(0, s * 28, C[2])} r={2} tones={FRAME} outer={3} inner={0} />
    </>
  );
  const wheel = (near: number) => {
    const foot = frame(-23, near, 9);
    const face = add(foot, NEAR, 5.05);
    return (
      <>
        <Turned3 view={view} foot={foot} axis={NEAR} shape={[[0, 9], [5, 9]]} tones={DARK} n={56} outer={3.4} inner={1.2} />
        <path d={view.d(ringOf(face, NEAR, 5.2, 40))} fill={STEEL.fill} {...line(1.3)} />
        <path d={view.d(ringOf(face, NEAR, 1.8, 28))} fill={DARK.fill} {...line(1)} />
      </>
    );
  };

  /* shovel: `tip` of the blade, handle direction by its angle over the ground */
  const [way, dip] = [shovelAt(t), shovelTipAt(t)];
  const angle = ((66 - 56 * way + 34 * dip) * Math.PI) / 180;
  const handle: V = unit([-Math.cos(angle) * 0.97, -Math.cos(angle) * 0.24, Math.sin(angle)]);
  const level0 = unit(cross([0, 0, 1], handle));
  const up0 = unit(cross(handle, level0));
  const roll = -0.75; // turned a little to us, so that one sees what lies on it
  const wide = unit(add(add([0, 0, 0], level0, Math.cos(roll)), up0, Math.sin(roll)));
  const up = unit(cross(handle, wide));
  const tip = add(mixV([HEAP[0] + 4, HEAP[1] + 2, 3], add(mouth, [-0.3, -0.05, 0.75], 10), way), [0, 0, 1], 14 * Math.sin(Math.PI * way));
  const blade = (a: number, b: number, lift = 0): V => add(add(add(tip, handle, a), wide, b), up, lift);
  /** Half width of the blade: a pointed round front, straight sides, round shoulders at the handle. */
  const widthAt = (a: number) => 6.5 * Math.min(1, (a / 9) ** 0.62) * (a < 14.6 ? 1 : Math.sqrt(Math.max(0, 1 - ((a - 14.6) / 4) ** 2)) * 0.8 + 0.2 * Math.max(0, 1 - (a - 14.6) / 4));
  const edgeOf = (from: number, to: number, less: number, lift: number) => { const all = range(41).map((i) => from + ((to - from) * (1 - Math.cos((Math.PI * i) / 40))) / 2); return [...all.map((a) => blade(a, Math.max(0, widthAt(a) - less), lift)), ...all.reverse().map((a) => blade(a, -Math.max(0, widthAt(a) - less), lift))]; };
  const sheet = edgeOf(0, 18.6, 0, 1);
  const load = sandAt(t);
  const far = 2.4 + 13.4 * load; // the sand slides to the front: it gets shorter from the side of the handle
  const pile = [...edgeOf(1.4, far, 1.5, 1.2), ...range(9).map((i) => blade(1.8 + ((far - 2.4) * i) / 8, 0, 1.4 + 5 * load * Math.sin((Math.PI * (i + 1)) / 10)))];

  /* bucket: leans over the lip on its right side */
  const [go, lean] = [bucketAt(t), (bucketTipAt(t) * 104 * Math.PI) / 180];
  const straight: V = [Math.sin(lean), 0, Math.cos(lean)];
  const right: V = [Math.cos(lean), 0, -Math.sin(lean)];
  const lipGoal = add(mouth, [-2, -0.6, 13]);
  const pourFoot = add(add(lipGoal, straight, -17), right, -9.4);
  const foot = add(mixV(BUCKET_REST, pourFoot, go), [0, -1, 0.8], 12 * Math.sin(Math.PI * go));
  const lip = add(add(foot, straight, 17), right, 9);
  const brim = add(foot, straight, 17.05);
  const wet = waterAt(t);
  const bail = range(15).map((i): V => { const k = (i / 14) * Math.PI; return add(add(add(brim, [0, 1, 0], Math.cos(k) * 9.2), straight, Math.sin(k) * (2 + 7 * Math.min(1, go * 3))), right, -Math.sin(k) * (8 - 7 * Math.min(1, go * 3))); });
  /** Way of something that falls from a lip onto the mix. */
  const fallOf = (from: V) => { const a = view.p(from); return range(20).map((i): Pt => { const k = i / 19; return [a[0] + (goal[0] - a[0]) * (1 - (1 - k) ** 1.6), a[1] + (goal[1] - a[1]) * k ** 1.5]; }); };
  const [sandy, watery] = [sandFallAt(t), waterFallAt(t)];
  const sandWay = fallOf(tip);
  const sandStream = sandy > 0.02 && (
    <g opacity={Math.min(1, sandy * 2)}>
      <path d={flatPath(cutTo(range(24).map((i): Pt => { const q = (i / 23) * Math.PI; return [goal[0] - Math.cos(q) * 3.4 * sandy, goal[1] + 0.5 - Math.sin(q) ** 1.6 * 3 * sandy]; }), opening))} fill={SAND.fill} {...line(0.9, SAND.shade)} />
      <path d={ribbon(sandWay, 3.4 * sandy, 1.6 * sandy)} fill={SAND.fill} />
      <path d={range(34).map((i) => {
        const k = (t * 0.075 + scatter(i)) % 1;
        const p = sandWay[Math.min(sandWay.length - 1, Math.round(k * (sandWay.length - 1)))];
        const [x, y, r] = [p[0] + (scatter(i + 50) - 0.5) * (2.4 + 6 * k), p[1] + (scatter(i + 90) - 0.5) * 2.4, (0.45 + 0.4 * scatter(i + 20)) * Math.min(1, puff(k, 0.3) * 3)];
        return flatPath(range(10).map((q): Pt => [x + Math.cos(q * 0.628) * r, y + Math.sin(q * 0.628) * r]));
      }).join(" ")} fill={SAND.shade} />
    </g>
  );
  const waterWay = fallOf(lip);
  const waterStream = watery > 0.02 && (
    <g opacity={Math.min(1, watery * 2)}>
      {[0, 0.5].map((shift) => { const k = (t / 22 + shift) % 1; return <path key={shift} d={flatPath(range(32).map((i): Pt => [goal[0] + Math.cos(i * 0.19635) * (0.8 + 3.2 * k), goal[1] + Math.sin(i * 0.19635) * (0.3 + 1.2 * k)]))} fill="none" {...line(1.1, "#D4F0FD")} opacity={puff(k, 0.3)} />; })}
      <path d={ribbon(waterWay, 5 * watery + 1.6, 2.2 * watery + 0.9)} fill={WATER} />
      <path d={ribbon(waterWay, 3.2 * watery, 1 * watery)} fill="#B9E7FC" />
    </g>
  );
  const cloud = hull([[-26, -24, 0], [30, -24, 0], [44, 2, 0], [36, 34, 0], [-6, 34, 0], [-26, 6, 0]].map((p) => view.p(p as V)));
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, y0, -6]} to={[x1, y1, 0]} tones={GROUND} outer={5} inner={1.7} />
      <path d={[[44, -37], [44, 38], [-20, 40], [-58, 30], [-56, -40], [22, -40], [2, -42], [46, 24], [-46, 16]].map(([x, y], i) => view.d(ringOf([x, y, 0.05], [0, 0, 1], 1.4 + (i % 3) * 0.6, 14))).join(" ")} fill="#A08F72" />
      <path d={flatPath(cloud)} fill={INK} opacity={0.17} />

      {/* far stand, axle, yoke with the motor behind the drum */}
      {wheel(-34)}
      {side(-1)}
      {tube(0, 1)}
      <path d={view.d(ringOf(frame(-22, -27.6, 9), NEAR, 3, 32))} fill={DARK.fill} {...line(1.3)} />
      <Rod view={view} from={add(onAxis(-5), NEAR, -26)} to={add(C, NEAR, -28)} r={1.8} tones={DARK} outer={2.8} inner={0} />
      <Rod view={view} from={add(onAxis(-5), NEAR, -26)} to={add(onAxis(-5), NEAR, 26)} r={2} tones={DARK} outer={2.8} inner={0} />
      <Cuboid view={view} at={(a, b, c) => add(add(add(onAxis(-19), AXIS, a), NEAR, b - 10), ACROSS, c - 9)} size={[16, 20, 18]} tones={DARK} outer={3.4} inner={1.2} />
      <path d={range(4).map((i) => view.d([add(add(add(onAxis(-16), AXIS, i * 3), NEAR, 10.05), ACROSS, -5), add(add(add(onAxis(-16), AXIS, i * 3), NEAR, 10.05), ACROSS, 5)], true)).join(" ")} fill="none" {...line(1.4, "#1D232D")} />

      {/* drum */}
      <Turned3 view={view} foot={onAxis(0)} axis={AXIS} shape={[...range(14).map((i): [number, number] => { const k = (i / 13) * (Math.PI / 2); return [15 * (1 - Math.cos(k)), 9 + (RADIUS - 9) * Math.sin(k)]; }), [25, RADIUS]]} tones={DRUM} n={84} outer={4.4} inner={0} crease={80} />
      <path d={range(7).map((i) => patch(19.5, RADIUS, turn + (i / 7) * 2 * Math.PI, 1.3, 1.3)).join(" ")} fill={DRUM.shade} />
      {/* ring with teeth */}
      <Turned3 view={view} foot={onAxis(24.6)} axis={AXIS} shape={[[0, RADIUS + 1.8], [3.4, RADIUS + 1.8]]} tones={DARK} n={84} outer={2.6} inner={0.8} />
      <path d={range(36).map((i) => {
        const q = turn + (i / 36) * 2 * Math.PI;
        const outward = add(add([0, 0, 0], NEAR, Math.cos(q)), ACROSS, Math.sin(q));
        return view.sees(around(26, RADIUS + 1.8, q), outward) ? view.d([around(25.4, RADIUS + 1.85, q), around(27.2, RADIUS + 1.85, q)], true) : "";
      }).join(" ")} fill="none" {...line(1.3, DARK.light)} />
      <Turned3 view={view} foot={onAxis(28)} axis={AXIS} shape={[[0, RADIUS], [16, MOUTH], [LONG - 28, MOUTH]]} tones={DRUM} caps={{ to: DRUM.light }} n={84} outer={3} inner={1.2} crease={24} />
      <path d={[[35, 0.4, 3, 2.2], [38, 1.5, 2, 1.7], [34, 2.9, 3, 2.6], [37, 4.1, 2.6, 1.8], [34, 5.3, 3, 2.4]].map(([h, q, a, b]) => patch(h, RADIUS - (h - 28) * 0.53, turn + q, a, b, 0.53)).join(" ")} fill="#C9C2B6" />
      {/* mouth: dark inside, blades, mix */}
      <path d={view.d(range(60).map((i) => around(LONG + 0.05, edge + 0.3, (i / 60) * 2 * Math.PI)))} fill="#3A2417" {...line(1.4)} />
      <path d={range(3).map((i) => {
        const q = turn + (i / 3) * 2 * Math.PI;
        return view.d([inside(edge - 0.4, q - 0.16), inside(edge - 0.4, q + 0.16), inside(3.6, q + 0.34), inside(3.6, q - 0.1)]);
      }).join(" ")} fill="#A7572A" {...line(0.9)} />
      {mixShape.length > 2 && <path d={flatPath(mixShape)} fill={mix} {...line(1)} />}
      {waves.map((k, i) => { const shape = shownPart(pool(0.25 + 0.68 * k)); return shape.length > 2 && <path key={i} d={`M${shape.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L")}`} fill="none" {...line(1.1, "#FFFFFF")} opacity={0.5 * puff(k, 0.5)} />; })}
      {sandStream}
      {waterStream}

      {/* near stand with the hand wheel */}
      <Rod view={view} from={add(onAxis(-5), NEAR, 26)} to={add(C, NEAR, 28)} r={1.8} tones={DARK} outer={2.8} inner={0} />
      {side(1)}
      {tube(0.5, 1)}
      {wheel(30)}
      <Turned3 view={view} foot={add(C, NEAR, 26)} axis={NEAR} shape={[[0, 4.6], [6, 4.6]]} tones={STEEL} n={40} outer={2.6} inner={0.9} />
      {(() => {
        const hub = add(C, NEAR, 33);
        const rim = ringOf(hub, NEAR, 12, 60);
        return (
          <>
            <path d={[4, 24, 44].map((i) => view.d([hub, rim[i]], true)).join(" ")} fill="none" {...line(4)} />
            <path d={[4, 24, 44].map((i) => view.d([hub, rim[i]], true)).join(" ")} fill="none" {...line(1.9, DARK.light)} />
            <path d={view.d(rim)} fill="none" {...line(5)} />
            <path d={view.d(rim)} fill="none" {...line(2.6, DARK.light)} />
            <path d={view.d(ringOf(hub, NEAR, 3, 32))} fill={STEEL.fill} {...line(1.3)} />
          </>
        );
      })()}

      {/* shovel, heap in front of it, bucket */}
      <Rod view={view} from={blade(17, 0, 1.4)} to={blade(44, 0, 1.4)} r={0.95} tones={WOOD} outer={2.4} inner={0} />
      <Rod view={view} from={blade(44, -4.4, 1.4)} to={blade(44, 4.4, 1.4)} r={1.15} tones={WOOD} outer={2.4} inner={0} />
      <path d={view.d(sheet)} fill={STEEL.fill} {...line(1.7)} />
      <path d={view.d([blade(17, 0, 1.5), blade(11, 0, 1.3)], true)} fill="none" {...line(1.4, STEEL.shade)} />
      {load > 0.06 && <path d={flatPath(hull(pile.map(view.p)))} fill={SAND.fill} {...line(1)} />}
      <Cast view={view} points={ringOf([HEAP[0] + 3, HEAP[1], 0], [0, 0, 1], 17, 40)} opacity={0.18} />
      <Turned3 view={view} foot={HEAP} shape={range(13).map((i): [number, number] => { const k = (i / 12) * (Math.PI / 2); return [13 * Math.sin(k) ** 1.25, 17 * Math.cos(k) ** 1.4]; })} tones={SAND} n={56} outer={3.6} inner={0} crease={90} />
      <path d={[[-6, -10, 4.6], [2, -12.4, 3.4], [8, -8, 5], [-1, -7, 8.4], [5, -4, 8.8], [-10, -7, 4.4], [11, -11, 1.8], [-3, -13.6, 2.2]].map(([x, y, z]) => view.d(ringOf([HEAP[0] + x, HEAP[1] + y, z], view.ahead, 0.7, 12))).join(" ")} fill={SAND.shade} />

      {(() => {
        const k = loop(t, 150, 84);
        const q = (k * Math.PI) / 2;
        const roll = Math.PI / 2 - Math.min(q * 1.15, Math.PI / 2); // from the top to the foot of the heap
        const out = 17 * Math.cos(roll) ** 1.4 + 1;
        return <path d={view.d(ringOf([HEAP[0] + out * 0.35, HEAP[1] - out * 0.94, 13 * Math.sin(roll) ** 1.25 + 1], view.ahead, 1, 20))} fill={SAND.shade} opacity={Math.min(1, puff(k, 0.5) * 4)} />;
      })()}

      <Cast view={view} points={ringOf([BUCKET_REST[0] + 1.6 + go * 6, BUCKET_REST[1] + go * 8, 0], [0, 0, 1], 9, 36)} opacity={0.2 * (1 - 0.6 * go)} />
      <Turned3 view={view} foot={foot} axis={straight} shape={[[0, 7], [16, 9], [17, 9.4]]} tones={DARK} caps={{ from: DARK.shade, to: DARK.light }} n={56} outer={3.2} inner={1} />
      {straight[2] > -0.1 && <path d={view.d(ringOf(brim, straight, 8.2, 48))} fill={blend(wet, "#2A313D", WATER)} {...line(1)} />}
      <Wire view={view} points={bail} r={0.6} tones={STEEL} outer={1.5} />
    </g>
  );
};
