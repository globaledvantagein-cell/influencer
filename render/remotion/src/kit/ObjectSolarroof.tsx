import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, type V, Wire, createView, flatPath, range, smooth, unit } from "./officeSpace";
import { Slab, TICK, createPlane, cutTo, groundShift, line } from "./officeParts";
import { batteryAt, cloudAt, discAt, floatAt, fullAt, raysAt, sparkAt, sunAt } from "./solarroofMotion";

/**
 * House with solar panels: the sun climbs, current runs down to the inverter, through the meter into the battery.
 * Sources: briefs/solarroof.md. x to the right, y away from us (0 = front wall), z up from the lawn.
 */
const WALL: Tones = { fill: "#FBEFD9", shade: "#D9C3A0", light: "#FFFAF0" };
const ROOF: Tones = { fill: "#D2603F", shade: "#97391F", light: "#EE8A69" };
const LAWN: Tones = { fill: "#9CC96A", shade: "#6B9640", light: "#B9DD8B" };
const FRAME: Tones = { fill: "#C9D2DE", shade: "#8E9AAC", light: "#F1F5FA" };
const WHITE: Tones = { fill: "#F4F6FA", shade: "#BCC6D5", light: "#FFFFFF" };
const BRICK: Tones = { fill: "#C2694C", shade: "#8C3F27", light: "#DE8E73" };
const WOOD: Tones = { fill: "#B8733A", shade: "#80481B", light: "#DB9C63" };
const [GREEN, SPARK] = ["#35C46F", "#FFD23F"];
const [X, D, WALLS, RIDGE] = [46, 56, 46, 84];
const EAVES: V = [0, -6, 41.5];
const UP = unit([0, D / 2 + 6, RIDGE - EAVES[2]]);
const LONG = Math.hypot(D / 2 + 6, RIDGE - EAVES[2]);
const PANEL = { wide: 21, high: 20.4, x: -43.5, y: 4.6, stepX: 22, stepY: 21.4 };

/** Round outline of leaves: `n` small arcs round (0, 0). */
const leafy = (r: number, n: number, turn: number) => {
  const at = (i: number) => { const q = ((turn + (i * 360) / n) * Math.PI) / 180; return `${(Math.cos(q) * r).toFixed(2)} ${(Math.sin(q) * r).toFixed(2)}`; };
  const bow = (r * Math.sin(Math.PI / n) * 1.12).toFixed(2);
  return `M${at(0)} ${range(n).map((i) => `A${bow} ${bow} 0 0 1 ${at(i + 1)}`).join(" ")} Z`;
};

export const SolarroofObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 26, pitch: 19, far: 820, look: [2, 12, 58], at: [99, 99], zoom: 1.06 });
  const front = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const gable = createPlane(view, [X, 0, 0], [0, 1, 0], [0, 0, 1]);
  const lawn = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const slope = createPlane(view, EAVES, [1, 0, 0], UP);
  const skin = createPlane(view, slope.at(0, 0, 3), [1, 0, 0], UP); // top of the tiles
  const glass = createPlane(view, slope.at(0, 0, 5), [1, 0, 0], UP); // top of the panels
  const [sun, cells, full, drift] = [sunAt(t), batteryAt(t), fullAt(t), cloudAt(t)];

  /* sun: an arc behind the house, from low on the left to high above the roof */
  const way = Math.PI * (0.94 - 0.52 * sun);
  const [sx, sy] = view.p([8 + 78 * Math.cos(way), 66, 52 + 66 * Math.sin(way) + floatAt(t) * 0.8]);
  const rays = range(10).map((i): Pt[] => {
    const q = ((i * 36 + raysAt(t)) * Math.PI) / 180;
    const [far, wide] = [i % 2 ? 18 : 20.4, 0.18];
    return [[sx + Math.cos(q - wide) * 13.6, sy + Math.sin(q - wide) * 13.6], [sx + Math.cos(q) * far, sy + Math.sin(q) * far], [sx + Math.cos(q + wide) * 13.6, sy + Math.sin(q + wide) * 13.6]];
  });
  const [cx, cy] = view.p([51 - 14 * drift, 70, 110]);

  /* light on the glass: a slanting band that wanders with the sun */
  const band = -50 + 66 * sun + floatAt(t) * 7;
  const gleam: Pt[] = [[band, 0], [band + 15, 0], [band + 33, LONG], [band + 18, LONG]].map(([x, y]) => view.p(glass.at(x, y)));
  const second: Pt[] = [[band + 19, 0], [band + 23, 0], [band + 41, LONG], [band + 37, LONG]].map(([x, y]) => view.p(glass.at(x, y)));

  /* cable from the roof to the battery */
  const cable = smooth([[-9.5, -1.8, 45], [-9.5, -1.8, 37], [-9.5, -1.8, 30]], 8);
  const lead = smooth([[-9.5, -1.8, 22], [-9.5, -1.8, 18], [-9.5, -1.8, 14]], 8);
  const last = smooth([[-16, -2, 9], [-18.4, -3, 8.6], [-21, -6, 9], [-23.4, -7, 9.4]], 8);
  const spots = [...cable, ...lead, ...last].map(view.p);

  return (
    <g transform={`translate(0 ${(groundShift(view, [60, -34, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* sun, cloud */}
      <path d={rays.map((q) => flatPath(q)).join(" ")} fill="#FFB52E" {...line(1.5)} />
      <circle cx={sx.toFixed(2)} cy={sy.toFixed(2)} r={10} fill="#FFD23F" {...line(2)} />
      <path d={`M${(sx - 5.6).toFixed(2)} ${(sy - 0.6).toFixed(2)} A5.8 5.8 0 0 1 ${(sx - 0.4).toFixed(2)} ${(sy - 5.8).toFixed(2)}`} fill="none" {...line(1.9, "#FFF1B0")} />
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`}>
        <path d="M-13 5.4 A5.4 5.4 0 0 1 -12 -5 A7.6 7.6 0 0 1 2.2 -7.4 A6.4 6.4 0 0 1 12.6 -3 A4.6 4.6 0 0 1 12.4 5.4 Z" fill="#FFFFFF" {...line(3)} />
        <path d="M-12.4 3.9 H11.8 A3.4 3.4 0 0 0 14.6 1.4 A9 9 0 0 1 5 1 A9 9 0 0 1 -7 1.4 A7 7 0 0 1 -15.2 1 A4 4 0 0 0 -12.4 3.9 Z" fill="#D5E2F0" />
      </g>

      {/* lawn, path to the door, shadow */}
      <Slab view={view} x={[-58, 60]} y={[-34, 64]} tones={LAWN} />
      <path d={range(22).map((i) => { const [x, y] = [-52 + ((i * 37) % 106), -31 + ((i * 23) % 27)]; return x > 6 && x < 42 ? "" : lawn.path([[x - 1, y + 1.6], [x, y], [x + 1, y + 1.8]], true); }).join(" ")} fill="none" {...line(0.8, "#73A347")} />
      <path d={lawn.path([[23, 0], [39, 0], [39, -33.2], [23, -33.2]])} fill="#D9D2C6" {...line(1.2)} />
      <path d={lawn.lines([[23.6, -8, 38.4, -8], [23.6, -16.4, 38.4, -16.4], [23.6, -25, 38.4, -25], [31, -0.6, 31, -8], [28, -8, 28, -16.4], [34, -16.4, 34, -25], [29, -25, 29, -32.6]])} fill="none" {...line(0.8, "#A79E8F")} />
      <Cast view={view} points={[[-X, 0, 0], [X, 0, 0], [X, D, 0], [-X, D, 0], [X, D, 26], [X, 0, 26]]} opacity={0.2} />

      {/* chimney behind the ridge, walls */}
      <Box view={view} from={[-32, 32, 60]} to={[-20, 43, 101]} tones={BRICK} outer={4} inner={1.4} />
      <path d={range(4).map((i) => view.d([[-30.4, 32, 96.4 - i * 3.6], [-21.6, 32, 96.4 - i * 3.6]], true)).join(" ")} fill="none" {...line(0.8, BRICK.shade)} />
      <Box view={view} from={[-33.6, 30.4, 100]} to={[-18.4, 44.6, 103.6]} tones={FRAME} outer={3.4} inner={1.1} />
      <path d={gable.path([[0, 0], [D, 0], [D, WALLS], [D / 2, RIDGE], [0, WALLS]])} fill={INK} {...line(5)} />
      <Box view={view} from={[-X, 0, 0]} to={[X, D, WALLS]} tones={WALL} outer={5} inner={1.7} />
      <path d={gable.path([[0, 0], [D, 0], [D, WALLS], [D / 2, RIDGE], [0, WALLS]])} fill={WALL.shade} {...line(1.7)} />
      <path d={front.rect(-X, 0, X, 4)} fill="#B9BFC9" {...line(1.2)} />
      <path d={gable.rect(0, 0, D, 4)} fill="#8E97A6" {...line(1.2)} />
      {/* window in the side wall */}
      <path d={gable.rect(17, 14, 39, 34)} fill="#8CC7EA" {...line(2)} />
      <path d={gable.path([[19, 26], [19, 18], [27, 33], [23, 33]])} fill="#CDE9F8" />
      <path d={gable.lines([[28, 14.6, 28, 33.4]])} fill="none" {...line(1.4)} />
      <path d={gable.rect(15.4, 11.4, 40.6, 14)} fill="#FFFFFF" {...line(1.3)} />

      {/* front: window, door */}
      <path d={front.rect(3, 15, 17, 33)} fill="#A9DBF7" {...line(2)} />
      <path d={front.path([[4.2, 25], [4.2, 18], [9.4, 32], [6.6, 32]])} fill="#DDF2FD" />
      <path d={front.lines([[10, 15.6, 10, 32.4], [3.6, 26, 16.4, 26]])} fill="none" {...line(1.3)} />
      <Box view={view} from={[1.6, -2, 12.6]} to={[18.4, 0, 15]} tones={WHITE} outer={2} inner={0.8} />
      <path d={front.rect(23, 0, 39, 32)} fill={WOOD.fill} {...line(2.1)} />
      <path d={front.rect(26, 17.6, 36, 28.8)} fill="#A9DBF7" {...line(1.3)} />
      <path d={front.lines([[26, 5, 26, 13], [31, 5, 31, 13], [36, 5, 36, 13]])} fill="none" {...line(1.1, WOOD.shade)} />
      <path d={front.lines([[25.6, 14.4, 27.6, 14.4]])} fill="none" {...line(2.2)} />
      <Box view={view} from={[21.6, -4, 0]} to={[40.4, 0, 1.8]} tones={FRAME} outer={2} inner={0.8} />

      {/* battery */}
      <Cast view={view} points={[[-39, -15, 0], [-20, -15, 0], [-20, -2, 0], [-39, -2, 0]]} />
      <Box view={view} from={[-40, -13, 1]} to={[-23.4, -2, 27]} tones={WHITE} outer={3} inner={1.2} />
      {(() => {
        const face = createPlane(view, [0, -13, 0], [1, 0, 0], [0, 0, 1]);
        const tick = TICK.map(([x, y]): Pt => [-31.7 + x * 7, 13 + y * 7]);
        return (
          <>
            <path d={face.rect(-34, 23.4, -29.4, 24.8)} fill={INK} {...line(0.8)} />
            <path d={face.round(-37.6, 3.6, -25.8, 23.2, 1.6)} fill="#22304A" {...line(1.3)} />
            {range(5).map((i) => {
              const much = Math.min(1, Math.max(0, cells - i));
              const low = 5.2 + i * 3.46;
              return much > 0.02 && <path key={i} d={face.rect(-36, low, -27.4, low + 2.5 * much)} fill={blend(Math.min(1, (cells - 1) / 2.2), "#F2B33D", GREEN)} />;
            })}
            {full > 0.01 && <path d={face.path(tick, true)} fill="none" {...line(3.2)} opacity={full} />}
            {full > 0.01 && <path d={face.path(tick, true)} fill="none" {...line(1.6, "#FFFFFF")} opacity={full} />}
          </>
        );
      })()}
      {/* inverter, meter */}
      {[cable, lead, last].map((q, i) => <Wire key={i} view={view} points={q} r={0.9} tones={{ fill: "#3A4454", shade: "#262E3A", light: "#5C6A80" }} outer={1.4} />)}
      {/* current on the cable */}
      {range(5).map((i) => {
        const { place, bright } = sparkAt(t, i, 5);
        const at = place * (spots.length - 1);
        const k = Math.min(spots.length - 2, Math.floor(at));
        const [x, y] = [spots[k][0] + (spots[k + 1][0] - spots[k][0]) * (at - k), spots[k][1] + (spots[k + 1][1] - spots[k][1]) * (at - k)];
        const isHidden = [cable.length, cable.length + lead.length].some((n) => k === n - 1); // inside a box
        return bright > 0.02 && !isHidden && <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={1.5 * bright} fill={SPARK} {...line(0.8)} />;
      })}
      <Rod view={view} from={[-23.4, -7, 9.4]} to={[-22.2, -6.8, 9.2]} r={2} tones={FRAME} outer={1.6} inner={0.6} />
      <Box view={view} from={[-16.6, -4, 20.6]} to={[-2.4, 0, 31]} tones={{ fill: "#F0694A", shade: "#B9442B", light: "#FF9C80" }} outer={2.6} inner={1} />
      <path d={createPlane(view, [0, -4, 0], [1, 0, 0], [0, 0, 1]).path([[-8.6, 29.7], [-13, 25.1], [-10, 25.1], [-11, 21.9], [-6.2, 26.5], [-9.4, 26.5]])} fill="#FFFFFF" {...line(0.9)} />
      <Box view={view} from={[-16.6, -4, 3]} to={[-2.4, 0, 15]} tones={WHITE} outer={2.6} inner={1} />
      {(() => {
        const face = createPlane(view, [0, -4, 0], [1, 0, 0], [0, 0, 1]);
        const turn = discAt(t);
        return (
          <>
            <path d={face.round(-15, 4.2, -4, 13.8, 1.4)} fill="#DDEAF5" {...line(1.1)} />
            <path d={face.rect(-13.4, 10.2, -5.6, 12.4)} fill="#22304A" {...line(0.7)} />
            {/* the disc, seen from its edge: marks run from left to right, slower near the rim */}
            <path d={face.rect(-14, 5.8, -5, 8.4)} fill={FRAME.fill} {...line(0.9)} />
            {range(7).map((i) => { const q = ((turn + i / 7) % 1) * 2 * Math.PI; return Math.cos(q) > 0.12 && <path key={i} d={face.lines([[-9.5 + Math.sin(q) * 3.9, 6.5, -9.5 + Math.sin(q) * 3.9, 7.7]])} fill="none" {...line((i ? 0.7 : 1.6) * Math.cos(q), i ? "#5B6880" : "#D8342F")} />; })}
          </>
        );
      })()}

      {/* roof: slab with its edges, tiles, panels, gutter, ridge */}
      <Cuboid view={view} at={(a, b, c): V => slope.at(-X - 4 + a, b, c)} size={[2 * X + 8, LONG, 3]} tones={ROOF} outer={5} inner={1.7} />
      <path d={range(10).map((i) => skin.lines([[-X - 1.7, 5.4 + i * 5.1, X + 1.7, 5.4 + i * 5.1]])).join(" ")} fill="none" {...line(0.9, ROOF.shade)} />
      <path d={range(10).flatMap((i) => range(18).map((k) => { const x = -X - 0.6 + k * 5.4 + (i % 2) * 2.7; return x < X + 1.7 ? skin.lines([[x, 0.8 + i * 5.1, x, 4.6 + i * 5.1]]) : ""; })).join(" ")} fill="none" {...line(0.8, ROOF.shade)} />
      {[0, 1].flatMap((row) => range(4).map((k) => {
        const [x0, y0] = [PANEL.x + k * PANEL.stepX, PANEL.y + row * PANEL.stepY];
        const [x1, y1] = [x0 + PANEL.wide, y0 + PANEL.high];
        const pane: Pt[] = [[x0 + 1.7, y0 + 1.7], [x1 - 1.7, y0 + 1.7], [x1 - 1.7, y1 - 1.7], [x0 + 1.7, y1 - 1.7]].map(([x, y]) => view.p(glass.at(x, y)));
        const lights = [cutTo(gleam, pane), cutTo(second, pane)].filter((q) => q.length > 2);
        return (
          <g key={`${row} ${k}`}>
            <Cuboid view={view} at={(a, b, c): V => slope.at(x0 + a, y0 + b, 3 + c)} size={[PANEL.wide, PANEL.high, 2]} tones={FRAME} outer={2} inner={0.8} />
            <path d={flatPath(pane)} fill="#1F4A93" {...line(0.6)} />
            {lights.map((q, i) => <path key={i} d={flatPath(q)} fill="#7FB4F2" opacity={(0.45 + 0.4 * sun) * (1 - 0.3 * drift)} />)}
            <path d={glass.lines([...range(3).map((i): [number, number, number, number] => [x0 + 1.7 + (i + 1) * 4.4, y0 + 3.1, x0 + 1.7 + (i + 1) * 4.4, y1 - 3.1]), ...range(3).map((i): [number, number, number, number] => [x0 + 3.1, y0 + 1.7 + (i + 1) * 4.25, x1 - 3.1, y0 + 1.7 + (i + 1) * 4.25])])} fill="none" {...line(0.6, "#A9C8F0")} opacity={0.8} />
          </g>
        );
      }))}
      <Rod view={view} from={[-X - 4.4, D / 2, RIDGE + 3.6]} to={[X + 4.4, D / 2, RIDGE + 3.6]} r={2.2} tones={ROOF} outer={3.4} inner={1} />
      <Rod view={view} from={[-X - 4.4, -8.4, 41.6]} to={[X + 4.4, -8.4, 41.6]} r={1.9} tones={FRAME} outer={2.8} inner={0.8} />

      {/* bush on the lawn before the house */}
      <Cast view={view} points={range(28).map((i): V => [13.6 + Math.cos((i / 28) * 2 * Math.PI) * 4, -25 + Math.sin((i / 28) * 2 * Math.PI) * 4.4, 0])} />
      <g transform={`translate(${view.p([13, -25.4, 3.4]).map((q) => q.toFixed(2)).join(" ")}) scale(0.8)`}>
        <path d={leafy(5.2, 9, 10)} fill="#4F9E45" {...line(2)} />
        <path d={leafy(3.1, 7, 40)} transform="translate(-1.2 -1.4)" fill="#7DC36B" />
        <path d="M-3 -1.4 q1.1 -0.3 1.4 0.9 M0.8 -3 q1.1 -0.2 1.3 1.1 M2 1.2 q1.2 -0.2 1.4 1.1 M-2 2.6 q1.1 -0.3 1.4 0.9" fill="none" {...line(0.8, "#2F6E2C")} />
      </g>
    </g>
  );
};
