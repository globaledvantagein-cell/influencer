import { useId } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, Loft, type Pt, Rod, type Tones, type V, createView, flatPath, hull, range, unit } from "./officeSpace";
import { Label, type Plane, Slab, createPlane, groundShift, line } from "./officeParts";
import { COUNTERS, NUMBERS, boardAt, breatheAt, calledAt, paperAt, pressAt, wanderAt } from "./ticketnumberMotion";

/**
 * Waiting room of an office: machine for the waiting number, board that calls the numbers, two chairs.
 * Sources: briefs/ticketnumber.md. x to the right, y away from us, z up; the wall stands at y = WALL.
 */
const SHELL: Tones = { fill: "#F4F6FA", shade: "#C3CCDA", light: "#FFFFFF" };
const CORAL: Tones = { fill: "#F0694A", shade: "#B9442B", light: "#FF9C80" };
const ROOM: Tones = { fill: "#CFE6DF", shade: "#94B9AE", light: "#EAF6F2" };
const FLOOR: Tones = { fill: "#D9C7A8", shade: "#AE9468", light: "#EFE2C9" };
const METAL: Tones = { fill: "#B9C3D1", shade: "#7F8B9D", light: "#EEF2F7" };
const DARK: Tones = { fill: "#262D39", shade: "#1A2029", light: "#465164" };
const CHAIR: Tones = { fill: "#3E7BE0", shade: "#2756AC", light: "#7FA9F3" };
const [DOT_OFF, DOT_ON, GREEN] = ["#2C3A35", "#7BF25A", "#22A565"];
const WALL = 32;
/** Figures of 5 x 7 dots, row by row from above. */
const FIGURES: Record<string, string> = {
  1: "00100 01100 00100 00100 00100 00100 01110",
  2: "01110 10001 00001 00010 00100 01000 11111",
  3: "01110 10001 00001 00110 00001 10001 01110",
  4: "00010 00110 01010 10010 11111 00010 00010",
  5: "11111 10000 11110 00001 00001 10001 01110",
};
const isLit = (figure: string, row: number, column: number) => (FIGURES[figure].split(" ")[row][column] === "1" ? 1 : 0);

/** A row of figures; `words` are what it shows one after the other, `at` counts them. */
const Matrix = ({ on, x, y, words, at }: { on: Plane; x: number; y: number; words: string[]; at: number }) => {
  const now = Math.min(words.length - 1, Math.floor(at));
  const next = Math.min(words.length - 1, now + 1);
  const dots = [...words[0]].flatMap((_, k) => range(7).flatMap((row) => range(5).map((column) => {
    const [a, b] = [isLit(words[now][k], row, column), isLit(words[next][k], row, column)];
    return { x: x + k * 10.4 + column * 1.66, y: y - row * 1.66, glow: a + (b - a) * (at - now) };
  })));
  const groups = [...new Set(dots.map((q) => q.glow))];
  return <>{groups.map((glow) => <path key={glow} d={dots.filter((q) => q.glow === glow).map((q) => on.circle(q.x, q.y, 0.77, 0, 12)).join(" ")} fill={blend(glow, DOT_OFF, DOT_ON)} />)}</>;
};

/** Machine, seen from its side: straight front, sloped screen, back. */
const [LEFT, RIGHT, FACE] = [-47, -14, -8];
const PROFILE: Pt[] = [[FACE, 0], [FACE, 57], [3, 86], [14, 86], [14, 0]];
const SLOPE = unit([0, 11, 29]);

export const TicketnumberObject: Draw = ({ t }) => {
  const id = useId();
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 27, pitch: 18, far: 780, look: [2, 8, 58], at: [99, 99], zoom: 1.13 });
  const wall = createPlane(view, [0, WALL, 0], [1, 0, 0], [0, 0, 1]);
  const board = createPlane(view, [0, WALL - 9, 0], [1, 0, 0], [0, 0, 1]);
  const front = createPlane(view, [0, FACE, 0], [1, 0, 0], [0, 0, 1]);
  const screen = createPlane(view, [(LEFT + RIGHT) / 2, FACE, 57], [1, 0, 0], SLOPE);
  const [press, paper, shown, called] = [pressAt(t), paperAt(t), boardAt(t), calledAt(t)];

  /* paper: comes out of the slot, its lower edge first, and bends outwards */
  const long = 30 * paper;
  const [px0, px1, slot] = [-40, -18, 47.6];
  const leaf = (x: number, way: number): V => [x, FACE - 0.6 - (0.0062 + 0.0016 * breatheAt(t) * paper) * way * way, slot - way + 0.0016 * way * way];
  const teeth = range(13).map((i) => leaf(px0 + ((px1 - px0) * i) / 12, long - (i % 2) * Math.min(1.6, long * 0.16)));
  const sheet = [leaf(px0, 0), leaf(px1, 0), ...range(9).map((i) => leaf(px1, (long * (i + 1)) / 10)), ...[...teeth].reverse(), ...range(9).map((i) => leaf(px0, (long * (9 - i)) / 10))];
  /** Something printed `up` units above the lower edge of the paper. */
  const printed = (up: number) => { const way = long - up; const slope = unit([0, 2 * 0.0062 * way, 1 - 0.0032 * way]); return createPlane(view, leaf((px0 + px1) / 2, way), [1, 0, 0], slope); };

  return (
    <g transform={`translate(0 ${(groundShift(view, [58, -30, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-56, 58]} y={[-30, WALL + 12]} tones={FLOOR} />
      <path d={[-14, 6].map((y) => view.d([[-53, y, 0], [55, y, 0]], true)).join(" ")} fill="none" {...line(0.9, "#CDB88F")} />
      <path d={[[-20, -30, -14], [18, -30, -14], [-34, -14, 6], [4, -14, 6], [40, -14, 6]].map(([x, a, b]) => view.d([[x, a + (a < -29 ? 4 : 1), 0], [x, b - 1, 0]], true)).join(" ")} fill="none" {...line(0.9, "#CDB88F")} />
      <Box view={view} from={[-56, WALL, 0]} to={[58, WALL + 12, 122]} tones={ROOM} outer={5} inner={1.7} />
      <path d={wall.rect(-56, 0, 58, 40)} fill="#8CC3B2" />
      <path d={wall.lines([[-56, 40, 58, 40]])} fill="none" {...line(1.4)} />
      <path d={wall.rect(-56, 0, 58, 5)} fill="#F4F6FA" {...line(1.3)} />
      <path d={range(6).map((i) => wall.lines([[-37 + i * 18, 6.4, -37 + i * 18, 38.6]])).join(" ")} fill="none" {...line(0.9, "#74AC9B")} />

      {/* board */}
      <path d={flatPath(hull([[-10, 73], [56, 73], [56, 112], [-10, 112]].map(([x, z]) => view.p(wall.at(x + 2, z - 4)))))} fill={INK} opacity={0.16} />
      <Box view={view} from={[-12, WALL - 9, 76]} to={[53, WALL, 116]} tones={DARK} outer={4.6} inner={1.5} />
      <path d={board.round(-9.4, 78.6, 50.4, 113.8, 1.6)} fill="#11161D" {...line(1.4, "#4C586C")} />
      <path d={board.lines([[-6.4, 95, 47.4, 95]])} fill="none" {...line(1, "#4C586C")} />
      <path d={board.round(23.9, 98, 45.7, 112.4, 1.2)} fill="none" {...line(1.3, blend(called, "#11161D", DOT_ON))} />
      <Label on={board} x={-6} y={105} size={8.2} fill="#FFFFFF" anchor="start">NUMMER</Label>
      <Label on={board} x={-6} y={87.2} size={8.2} fill="#FFFFFF" anchor="start">SCHALTER</Label>
      <Matrix on={board} x={26.4} y={110.2} words={NUMBERS} at={shown} />
      <Matrix on={board} x={36.8} y={91.4} words={COUNTERS} at={shown} />

      {/* chairs on one beam */}
      <Cast view={view} points={[[6, 6, 0], [54, 6, 0], [54, 24, 0], [6, 24, 0]]} opacity={0.2} />
      {[14, 46].map((x) => (
        <g key={x}>
          <Rod view={view} from={[x, 5, 1.4]} to={[x, 25, 1.4]} r={1.2} tones={METAL} outer={2.4} inner={0} />
          <Rod view={view} from={[x, 16, 1.4]} to={[x, 16, 17]} r={1.4} tones={METAL} outer={2.4} inner={0} />
        </g>
      ))}
      <Rod view={view} from={[4.4, 16, 18.6]} to={[52.6, 16, 18.6]} r={1.7} tones={METAL} outer={2.6} inner={0.8} />
      {[6, 31].map((x) => (
        <g key={x}>
          <Cuboid view={view} at={(a, b, c) => [x + a, 24.5 + b + c * 0.16, 25 + c]} size={[20, 2.4, 22]} tones={CHAIR} outer={3.4} inner={1.2} />
          <path d={range(3).map((i) => { const at = (a: number, c: number): V => [x + a, 24.4 + c * 0.16, 25 + c]; return view.d([at(6, 9 + i * 3.2), at(14, 9 + i * 3.4)], true); }).join(" ")} fill="none" {...line(1.2, CHAIR.shade)} />
          <Cuboid view={view} at={(a, b, c) => [x + a, 5 + b, 21.4 + c - b * 0.05]} size={[20, 21, 2.8]} tones={CHAIR} outer={3.4} inner={1.2} />
        </g>
      ))}

      {/* machine */}
      <Cast view={view} points={[[LEFT, FACE, 0], [RIGHT, FACE, 0], [RIGHT, 14, 0], [LEFT, 14, 0], [RIGHT, FACE, 30], [RIGHT, 14, 30]]} opacity={0.2} />
      <Box view={view} from={[LEFT - 4, FACE - 10, 0]} to={[RIGHT + 6, 16, 2.6]} tones={DARK} outer={3} inner={1.1} />
      <Loft view={view} rings={[LEFT, RIGHT].map((x) => PROFILE.map(([y, z]): V => [x, y, z + (z < 1 ? 2.6 : 0)]))} tones={SHELL} caps={{ to: CORAL.shade }} crease={12} outer={4.6} inner={1.6} />
      <path d={front.rect(LEFT, 2.6, RIGHT, 12)} fill={CORAL.fill} {...line(1.2)} />
      {/* screen with one large field */}
      <path d={screen.round(-14, 1.8, 14, 28.2, 2)} fill="#173A5C" {...line(1.8)} />
      <path d={screen.round(-11.8, 4, 11.8, 26, 2.2)} fill={blend(press, "#3E8FE8", "#A9D6FF")} {...line(1.1, "#0E2740")} />
      <path d={screen.path([[-6.4, 24.4], [6.4, 24.4], [6.4, 15.6], [4.3, 14.4], [2.1, 15.6], [0, 14.4], [-2.1, 15.6], [-4.3, 14.4], [-6.4, 15.6]])} fill="#FFFFFF" {...line(1)} />
      <path d={screen.lines([[-3, 21.8, 3, 21.8], [-3, 18.8, 3, 18.8]])} fill="none" {...line(1.1, "#8FA3BC")} />
      <Label on={screen} x={0} y={8.8} size={6.4} fill="#FFFFFF" weight={800}>NUMMER</Label>
      {/* slot and paper */}
      <path d={front.round(-45, 42.6, -16.6, 53.4, 2)} fill={METAL.fill} {...line(1.7)} />
      <path d={front.round(-43, 46.6, -18, 48.6, 0.9)} fill="#12161C" {...line(1)} />
      {long > 0.8 && (
        <>
          <path d={view.d(sheet.map((v) => [v[0] + 2.4, FACE - 0.05, v[2] - 1.6]))} fill={INK} opacity={0.16} />
          <clipPath id={id}><path d={view.d(sheet)} /></clipPath>
          <path d={view.d(sheet)} fill="#FFFDF6" {...line(1.1)} />
          <g clipPath={`url(#${id})`}>
            <Label on={printed(24.4)} x={0} y={0} size={3.8} fill="#5C6675">Ihre Nummer</Label>
            <Label on={printed(13.4)} x={0} y={0} size={18} fill={INK} weight={800}>{NUMBERS[3]}</Label>
            <path d={printed(4).lines([[-8.6, 0, 8.6, 0]])} fill="none" {...line(1.3, blend(called, "#C9D0DB", GREEN))} />
          </g>
        </>
      )}
      {/* way to the counter: three arrows that light up one after the other when the number is called */}
      {range(3).map((i) => <path key={i} d={wall.path([[-6 + i * 10, 66], [-1 + i * 10, 61], [-6 + i * 10, 56]], true)} fill="none" {...line(3, blend(called * (0.4 + 0.6 * wanderAt(t, i)), "#A9CDC2", GREEN))} />)}
    </g>
  );
};
