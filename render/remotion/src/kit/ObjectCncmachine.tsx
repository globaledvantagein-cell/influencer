import { type Draw, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, Wire, createView, range, roundedRect } from "./officeSpace";
import { Slab, TICK, createPlane, groundShift, line, scatter } from "./officeParts";
import { HOLES, chipAt, cncAt, dropAt, pocketAt, spinAt } from "./cncmachineMotion";

/**
 * Milling machine: behind its window a cutter makes a pocket and two holes in a block, chips fly, coolant runs.
 * Sources: briefs/cncmachine.md. x to the right, y away from us (0 = front of the cabinet), z up from the floor.
 */
const BODY: Tones = { fill: "#EEF1F6", shade: "#B3BECD", light: "#FFFFFF" };
const DOOR: Tones = { fill: "#3C78D8", shade: "#28549B", light: "#7FAAF1" };
const FOOT: Tones = { fill: "#46526A", shade: "#2B3445", light: "#6C7A95" };
const STEEL: Tones = { fill: "#B7C2D0", shade: "#77859A", light: "#E9EEF4" };
const IRON: Tones = { fill: "#66748A", shade: "#434F62", light: "#8E9BB0" };
const ALU: Tones = { fill: "#D9E0E9", shade: "#98A5B7", light: "#F6F9FC" };
const HOLDER: Tones = { fill: "#E9B23E", shade: "#A97712", light: "#FFDD88" };
const HOSE: Tones = { fill: "#2F7BE8", shade: "#1C4F9F", light: "#7DB0FA" };
const NOZZLE: Tones = { fill: "#F2872F", shade: "#B0570F", light: "#FFB878" };
const FLOOR: Tones = { fill: "#CBD0D8", shade: "#8E96A3", light: "#E0E4EA" };
const [GREEN, WATER] = ["#2EC46F", "#A9DDF8"];
const [X0, X1, DEEP, HIGH] = [-55, 29, 48, 94];
const WIN = { x0: -48, x1: 13, z0: 37, z1: 85 };
const SPINDLE = { x: -17, y: 22 };
const BLOCK = { x: 15.5, y: 11, z0: 40, z1: 50, deep: 4 };
const CUTTER = 2.3; // its radius
const UP = 14; // how far the spindle goes up
const STEPS = 60;
const CONSOLE = { x0: 35, x1: 59, y: -7, z0: 40, z1: 80 };

/** Ways of the cutter as one shape: a disc at every step and a bridge to the next one. All run the same way round, so they melt together. */
const sweep = (points: Pt[], r: number): Pt[][] => points.flatMap((p, i) => {
  const disc = range(18).map((k): Pt => { const q = (k / 18) * 2 * Math.PI; return [p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r]; });
  if (i === 0) return [disc];
  const o = points[i - 1];
  const long = Math.hypot(p[0] - o[0], p[1] - o[1]);
  if (long < 0.01) return [disc];
  const [nx, ny] = [((p[1] - o[1]) / long) * r, (-(p[0] - o[0]) / long) * r];
  return [disc, [[o[0] + nx, o[1] + ny], [p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], [o[0] - nx, o[1] - ny]]];
});

export const CncmachineObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 25, far: 900, look: [1, 10, 48], at: [99, 100], zoom: 1.08 });
  const front = createPlane(view, [0, -0.05, 0], [1, 0, 0], [0, 0, 1]);
  const side = createPlane(view, [X1 + 0.05, 0, 0], [0, 1, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const now = cncAt(t);
  const tip = BLOCK.z1 - BLOCK.deep + UP * now.up;

  /* table with vice and block: everything on it is counted from the middle of the block */
  const [mx, my] = [SPINDLE.x - now.place[0] + 64 * now.away, SPINDLE.y - now.place[1]];
  const on = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tones: Tones, outer = 2.4, inner = 1) => <Box view={view} from={[mx + x0, my + y0, z0]} to={[mx + x1, my + y1, z1]} tones={tones} outer={outer} inner={inner} />;
  const table = createPlane(view, [mx, my, 34.05], [1, 0, 0], [0, 1, 0]);
  const face = createPlane(view, [mx, my, BLOCK.z1 + 0.04], [1, 0, 0], [0, 1, 0]);
  const ground = createPlane(view, [mx, my, BLOCK.z1 - BLOCK.deep], [1, 0, 0], [0, 1, 0]);
  const steps = Math.floor(now.round * STEPS);
  const way: Pt[] = now.isDug ? [...range(steps + 1).map((i) => pocketAt(i / STEPS)), pocketAt(now.round)] : [];
  const shapes = sweep(way, CUTTER);
  const dug = (plane: typeof face) => shapes.map((q) => plane.path(q)).join(" ");

  /* chips and coolant */
  const at: V = [SPINDLE.x, SPINDLE.y, BLOCK.z1 + 0.6];
  const mouth: V = [SPINDLE.x + 10, SPINDLE.y - 6, tip + 11];
  const stream = range(9).map((i): V => { const p = i / 8; return [mouth[0] + (at[0] + 1.6 - mouth[0]) * p, mouth[1] + (at[1] - 1 - mouth[1]) * p, mouth[2] + (Math.min(BLOCK.z1, tip + 4) - mouth[2]) * p ** 1.5]; });
  const spin = spinAt(t);
  const shank = Math.max(tip, BLOCK.z1); // the part of the cutter above the block
  const glass = [[WIN.x0, WIN.z0], [WIN.x1, WIN.z0], [WIN.x1, WIN.z1], [WIN.x0, WIN.z1]] as Pt[];

  /* control panel */
  const desk = createPlane(view, [CONSOLE.x0, CONSOLE.y - 0.05, CONSOLE.z0], [1, 0, 0], [0, 0, 1]);
  const small = (points: Pt[]) => points.map(([x, y]): Pt => [12 + x * 0.66, 28.4 + y * 1.1]);
  const pocketLine = small(range(61).map((i) => pocketAt(i / 60)));
  const drawn = small([...range(steps + 1).map((i) => pocketAt(i / STEPS)), pocketAt(now.round)]);
  const lamp = (z: number, colour: string, dim: string, much: number) => <Turned3 view={view} foot={[20, 24, HIGH + 6 + z]} shape={[[0, 3], [4, 3]]} tones={{ fill: blend(much, dim, colour), shade: blend(much, dim, colour), light: blend(much, dim, "#FFFFFF") }} outer={2.2} inner={0.9} n={36} />;
  const working = 1 - now.done;

  return (
    <g transform={`translate(0 ${(groundShift(view, [63, -22, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-63, 63]} y={[-22, 54]} tones={FLOOR} />
      <path d={floor.lines([[-59, -17, 59, -17], [-59, -17, -59, 50], [59, -17, 59, 50]])} fill="none" {...line(2, "#F2C230")} />
      <Cast view={view} points={[[X0, 0, 0], [X1, 0, 0], [X1, DEEP, 0], [X0, DEEP, 0], [X1, DEEP, 40], [X1, 0, 40]]} opacity={0.2} />

      {/* cabinet: foot, body, louvres, chip drawer */}
      <Box view={view} from={[X0 + 2, 2, 0]} to={[X1 - 2, DEEP - 2, 7]} tones={FOOT} outer={3.4} inner={1.2} />
      <Box view={view} from={[X0, 0, 6]} to={[X1, DEEP, HIGH]} tones={BODY} outer={4.6} inner={1.6} />
      <path d={side.rect(0, 6, DEEP, 15)} fill={FOOT.shade} {...line(1.2)} />
      <path d={front.rect(X0, 6, X1, 15)} fill={FOOT.fill} {...line(1.2)} />
      <path d={side.round(9, 54, 38, 82, 2)} fill={BODY.light} {...line(1.4)} />
      <path d={side.lines(range(7).map((i) => [13, 58 + i * 3.4, 34, 58 + i * 3.4]))} fill="none" {...line(1.1, IRON.fill)} />
      <path d={side.round(9, 22, 38, 47, 2)} fill={BODY.shade} {...line(1.2)} />
      <path d={side.circle(34, 34.5, 1.5, 0, 24)} fill={FOOT.fill} {...line(0.8)} />
      <path d={front.round(-40, 17.6, 4, 29, 1.6)} fill={FOOT.light} {...line(1.5)} />
      <path d={front.round(-26, 21.4, -10, 25, 1.7)} fill={BODY.light} {...line(1.2)} />
      <path d={front.round(8, 17.6, 25, 29, 1.6)} fill={BODY.fill} {...line(1.2)} />
      <path d={front.lines(range(3).map((i) => [11, 20.4 + i * 2.9, 22, 20.4 + i * 2.9]))} fill="none" {...line(1, IRON.fill)} />

      {/* sliding door, its window: the room behind it is cut at the frame */}
      <path d={front.round(-52, 32.4, 18, 90, 3)} fill={DOOR.fill} {...line(2.2)} />
      <Own.clipPath id="window"><path d={front.path(glass)} /></Own.clipPath>
      <Own.g clipPath="url(#window)">
        <path d={front.path(glass)} fill="#9FB1C8" />
        <path d={view.d([[X0 + 3, DEEP - 3, 28], [X1 - 3, DEEP - 3, 28], [X1 - 3, DEEP - 3, 100], [X0 + 3, DEEP - 3, 100]])} fill="#A9BACF" />
        <path d={view.d([[X0 + 3, 0, 28], [X0 + 3, DEEP - 3, 28], [X0 + 3, DEEP - 3, 100], [X0 + 3, 0, 100]])} fill="#8195B0" {...line(1.2)} />
        <path d={range(3).map((i) => view.d([[-30 + i * 19, DEEP - 3.1, 40], [-30 + i * 19, DEEP - 3.1, 100]], true)).join(" ")} fill="none" {...line(0.8, "#8EA1BA")} />
        <path d={view.d([[X0 + 3, 0, 28], [X1, 0, 28], [X1, DEEP - 3, 28], [X0 + 3, DEEP - 3, 28]])} fill="#6B7C95" {...line(1.2)} />
        <Cast view={view} floor={28} points={[[mx - 27, my - 14, 28], [mx + 27, my - 14, 28], [mx + 27, my + 14, 28], [mx - 27, my + 14, 28]]} opacity={0.2} />
        {on(-27, -15, 21, 27, 15, 34, STEEL, 2.6, 1.1)}
        <path d={[-10.4, 0, 10.4].map((y) => table.rect(-26.4, y - 0.9, 26.4, y + 0.9)).join(" ")} fill={IRON.shade} />
        {/* vice: base, jaw behind, block, jaw before it */}
        {on(-18, -14.4, 34, 18, 14.4, 39, IRON, 2.2, 0.9)}
        {on(-18, BLOCK.y, 39, 18, BLOCK.y + 3.8, 47, IRON, 2.2, 0.9)}
        {on(-BLOCK.x, -BLOCK.y, BLOCK.z0, BLOCK.x, BLOCK.y, BLOCK.z1, ALU, 2.6, 1.1)}
        {on(-18, -BLOCK.y - 3.8, 39, 18, -BLOCK.y, 44.6, IRON, 2.2, 0.9)}

        {/* what the cutter has taken away: walls, then the floor of the pocket inside them */}
        <Own.clipPath id="pocket"><path d={dug(face)} /></Own.clipPath>
        {shapes.length > 0 && (
          <>
            <path d={dug(face)} fill="none" {...line(1.6)} />
            <path d={dug(face)} fill={ALU.shade} />
                        <Own.g clipPath="url(#pocket)">
              <path d={dug(ground)} fill="none" {...line(1)} />
              <path d={dug(ground)} fill="#C2CCD9" />
              {HOLES.map((x, i) => now.holes[i] > 0.5 && <path key={x} d={ground.circle(x, 0, CUTTER)} fill="#5B6980" {...line(1)} />)}
            </Own.g>
          </>
        )}
        {/* wet shine round the cutter */}
        {now.flow > 0.02 && <path d={createPlane(view, [SPINDLE.x, SPINDLE.y, BLOCK.z1 + 0.06], [1, 0, 0], [0, 1, 0]).circle(0.6, -0.6, 4.6 * now.flow)} fill={WATER} opacity={0.6 * (1 - Math.min(1, now.up * 2.4))} />}

        {/* cutter, holder, spindle nose */}
        {tip < BLOCK.z1 - 0.1 && <Own.g clipPath="url(#pocket)"><Turned3 view={view} foot={[SPINDLE.x, SPINDLE.y, tip]} shape={[[0, CUTTER], [BLOCK.z1 - tip, CUTTER]]} tones={STEEL} outer={2} inner={0.8} n={32} /></Own.g>}
        <Turned3 view={view} foot={[SPINDLE.x, SPINDLE.y, shank]} shape={[[0, CUTTER], [tip + 11 - shank, CUTTER]]} tones={STEEL} outer={2} inner={0.8} n={32} />
        <path d={[0, 0.5].map((k) => { const p = (spin + k) % 1; const x = -0.86 + 1.72 * p; const h = Math.sqrt(Math.max(0, 1 - x * x)); return view.d(range(6).map((i): V => [SPINDLE.x + CUTTER * x * 0.8, SPINDLE.y - CUTTER * h, shank + 0.9 + ((tip + 10 - shank) * i) / 5]), true); }).join(" ")} fill="none" {...line(0.8, IRON.fill)} />
        <Turned3 view={view} foot={[SPINDLE.x, SPINDLE.y, tip + 11]} shape={[[0, 3.6], [5, 4.6], [5.01, 6.6], [7.4, 6.6], [7.41, 5.2], [9, 5.2]]} tones={HOLDER} outer={2.4} inner={0.9} n={44} crease={40} />
        <Turned3 view={view} foot={[SPINDLE.x, SPINDLE.y, tip + 20]} shape={[[0, 7], [2, 8.6], [30, 8.6]]} tones={STEEL} outer={2.6} inner={1} n={48} crease={40} />
        <Wire view={view} points={range(9).map((i): V => { const q = i / 8; return [SPINDLE.x + 8 + 7 * Math.sin(q * Math.PI) * 0.7 + 3 * q, SPINDLE.y - 4 - 2 * q, tip + 30 - 17 * q]; })} r={1.5} tones={HOSE} outer={2} />
        <path d={range(6).map((i) => { const q = (i + 1) / 8; const [x, y] = view.p([SPINDLE.x + 8 + 7 * Math.sin(q * Math.PI) * 0.7 + 3 * q, SPINDLE.y - 4 - 2 * q, tip + 30 - 17 * q]); return `M${(x - 1.5).toFixed(2)} ${(y - 0.3).toFixed(2)} L${(x + 1.5).toFixed(2)} ${(y + 0.3).toFixed(2)}`; }).join(" ")} fill="none" {...line(0.8, HOSE.shade)} />
        <Rod view={view} from={[SPINDLE.x + 11, SPINDLE.y - 6, tip + 14]} to={mouth} r={1.4} tones={NOZZLE} outer={2} inner={0.6} />
        {now.flow > 0.02 && (
          <>
            <path d={view.d(stream, true)} fill="none" {...line(2.2, "#5FB4E4")} opacity={now.flow} />
            <path d={view.d(stream, true)} fill="none" {...line(1.2, "#DDF3FF")} opacity={now.flow} strokeDasharray="5 3" strokeDashoffset={(-t * 0.55).toFixed(2)} />
          </>
        )}
        {/* chips */}
        {now.cutting > 0.05 && range(9).map((i) => {
          const p = chipAt(t, i, 9);
          const q = (scatter(i) * 1.3 - 0.15) * Math.PI + Math.PI;
          const [fast, rise] = [16 + 12 * scatter(i + 20), 5 + 5 * scatter(i + 50)];
          const [x, y] = view.p([at[0] + Math.cos(q) * (2 + fast * p), at[1] + Math.sin(q) * (2 + fast * p) * 0.7, at[2] + 4 * rise * p * (1 - p * 1.12)]);
          const size = Math.min(1, p * 5) * Math.min(1, (1 - p) * 5) * now.cutting;
          return size > 0.05 && (
            <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(scatter(i + 7) * 360 + p * 200).toFixed(1)}) scale(${size.toFixed(3)})`} fill="none">
              <path d="M-1.7 0.7 A1.8 1.8 0 0 1 1.7 0.7" {...line(1.7)} />
              <path d="M-1.7 0.7 A1.8 1.8 0 0 1 1.7 0.7" {...line(0.95, i % 3 ? "#F6F9FC" : "#FFD98A")} />
            </g>
          );
        })}
        {/* drops that run down the glass, light on it */}
        {range(3).map((i) => {
          const p = dropAt(t, i);
          const [x, z] = [-42 + i * 23, WIN.z1 - 4 - 42 * p ** 1.4];
          return <path key={i} d={front.lines([[x, z, x, Math.min(WIN.z1, z + 3 + 4 * p)]])} fill="none" {...line(1.2, "#DDF3FF")} opacity={0.75 * Math.min(1, p * 6) * Math.min(1, (1 - p) * 6)} />;
        })}
        <path d={`${front.path([[-46, 60], [-24, 90], [-15, 90], [-46, 48]])} ${front.path([[-46, 43], [-11, 90], [-8, 90], [-46, 39]])}`} fill="#FFFFFF" opacity={0.2} />
      </Own.g>
      <path d={front.path(glass)} fill="none" {...line(2)} />
      {/* handle of the door */}
      <Box view={view} from={[15.4, -3, 48]} to={[17.4, 0, 72]} tones={FOOT} outer={2.2} inner={0.8} />

      {/* signal lamp */}
      <Rod view={view} from={[20, 24, HIGH]} to={[20, 24, HIGH + 9]} r={1.3} tones={STEEL} outer={2.2} inner={0} />
      {lamp(2.4, GREEN, "#2B6A48", working)}
      {lamp(6.4, "#FFC53D", "#8A6A1E", now.done)}
      {lamp(10.4, "#E5483C", "#8E2F28", 0)}

      {/* control panel on its arm */}
      <Cast view={view} points={[[CONSOLE.x0, -7, 0], [CONSOLE.x1, -7, 0], [CONSOLE.x1, 1, 0], [CONSOLE.x0, 1, 0]]} opacity={0.14} />
      <Box view={view} from={[X1, 3, 83]} to={[51, 7, 87.4]} tones={FOOT} outer={2.6} inner={1} />
      <Box view={view} from={[45, -4, 83]} to={[51, 7, 87.4]} tones={FOOT} outer={2.6} inner={1} />
      <Box view={view} from={[46, -4, 78]} to={[50, 0, 83]} tones={FOOT} outer={2.4} inner={0.9} />
      <Cuboid view={view} at={(a, b, c) => [CONSOLE.x0 + a, CONSOLE.y + b, CONSOLE.z0 + c]} size={[24, 8, 40]} tones={BODY} outer={3.4} inner={1.3} />
      <path d={desk.round(1.8, 18.6, 22.2, 38.2, 1.4)} fill={FOOT.shade} {...line(1.3)} />
      <path d={desk.round(3, 19.8, 21, 37, 0.8)} fill="#14263A" />
      <path d={desk.path(pocketLine, true)} fill="none" {...line(1.1, "#3E5D7D")} />
      {!now.done && drawn.length > 1 && <path d={desk.path(drawn, true)} fill="none" {...line(1.5, "#58E08F")} />}
      {now.done > 0 && <path d={desk.path(pocketLine, true)} fill="none" {...line(1.5, "#58E08F")} opacity={now.done} />}
      {HOLES.map((x, i) => now.holes[i] > 0.1 && now.done < 0.5 && <path key={x} d={desk.circle(12 + x * 0.66, 28.4, 1.4 * now.holes[i], 0, 20)} fill="#14263A" {...line(1, "#58E08F")} />)}
      {now.done > 0.02 && <path d={desk.path(TICK.map(([a, b]): Pt => [12 + a * 4 * now.done, 28.4 + b * 4 * now.done]), true)} fill="none" {...line(1.7, "#FFFFFF")} />}
      {/* keys, turning knob, stop button */}
      <path d={range(2).flatMap((r) => range(3).map((c) => desk.path(roundedRect(3, 2.6, 0.6, 3).map(([x, y]): Pt => [2.8 + c * 4, 11 + r * 3.8].map((v, k) => v + (k ? y : x)) as Pt)))).join(" ")} fill={BODY.shade} {...line(0.8)} />
      <path d={desk.path(roundedRect(4.8, 3, 0.8, 4).map(([x, y]): Pt => [2.4 + x, 5 + y]))} fill={blend(working, "#7FAE92", GREEN)} {...line(1)} />
      <path d={desk.path(roundedRect(4.8, 3, 0.8, 4).map(([x, y]): Pt => [8.4 + x, 5 + y]))} fill="#FFC53D" {...line(1)} />
      <Turned3 view={view} foot={[CONSOLE.x0 + 18.4, CONSOLE.y, CONSOLE.z0 + 13.4]} axis={[0, -1, 0]} shape={[[0, 2.5], [2, 2.2]]} tones={FOOT} outer={1.8} inner={0.7} n={36} />
      <Turned3 view={view} foot={[CONSOLE.x0 + 19, CONSOLE.y, CONSOLE.z0 + 6]} axis={[0, -1, 0]} shape={[[0, 1.8], [1.6, 1.8], [1.61, 3], [3, 2.8], [3.8, 1.8]]} tones={{ fill: "#E5382F", shade: "#A01D16", light: "#FF7D73" }} outer={1.9} inner={0.6} n={40} />
    </g>
  );
};
