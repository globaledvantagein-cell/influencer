import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Box, Cast, Cuboid, Rod, type Tones, Turned3, type V, add, createView, mixV, range, smooth } from "./officeSpace";
import { Label, createPlane, groundShift, line } from "./officeParts";
import { beamAt, blindsAt, darkAt, dustAt, slideAgeAt, slideAt } from "./lecturehallMotion";

/**
 * Empty lecture hall, two walls and the front cut away: four rising rows, desk, projector, screen.
 * Sources: briefs/lecturehall.md. x to the right, y towards the screen, z up; the flat floor is at z = 0.
 */
const NIGHT = "#33499A";
const WALL: Tones = { fill: "#F1E7D3", shade: "#CDBD9E", light: "#FBF5E8" };
const FLOOR: Tones = { fill: "#D3B48A", shade: "#9C7A4C", light: "#EBD3AF" };
const WOOD: Tones = { fill: "#D9954F", shade: "#A4642B", light: "#F2BD82" };
const SEAT: Tones = { fill: "#2F8FA8", shade: "#1D6478", light: "#66BCD0" };
const DARK: Tones = { fill: "#38424F", shade: "#232B35", light: "#647184" };
const STEEL: Tones = { fill: "#B9C3D1", shade: "#7F8B9D", light: "#EEF2F7" };
const [X, BACK, FRONT, HIGH] = [57, 44, -54, 66];
const ROW = { count: 4, deep: 15.4, rise: 3.6, first: 7.6 };
const SCREEN = { x0: -35, x1: 43, z0: 17, z1: 60 };
const BLOCKS = [-52, 8]; // left ends of the two blocks of seats, with the aisle between them
const LENS: V = [-0.4, -37, 29];

/** The three slides, drawn on the screen: no numbers, no names. */
const Slides = ({ on, t }: { on: ReturnType<typeof createPlane>; t: number }) => {
  const [middle, foot] = [(SCREEN.x0 + SCREEN.x1) / 2, SCREEN.z0];
  const bars = [9, 15, 12, 21, 26];
  const grow = (i: number, from: number) => soft(slideAgeAt(t, i), from, from + 26);
  const curve = range(41).map((i): [number, number] => [SCREEN.x0 + 13 + i * 1.3, foot + 20 + 11 * Math.sin((i / 40) * 2.6 * Math.PI)]);
  const drawn = curve.slice(0, Math.max(2, Math.round(41 * grow(2, 26))));
  return (
    <>
      {slideAt(t, 0) > 0 && (
        <g opacity={slideAt(t, 0)}>
          {/* cap of a graduate over the word */}
          <path d={on.path([[middle - 9, foot + 31.5], [middle - 9, foot + 26.5], [middle - 4, foot + 24.4], [middle + 4, foot + 24.4], [middle + 9, foot + 26.5], [middle + 9, foot + 31.5]])} fill="#2A4DA8" {...line(1.3)} />
          <path d={on.path([[middle, foot + 38.6], [middle + 16, foot + 33], [middle, foot + 27.4], [middle - 16, foot + 33]])} fill="#3F6FE0" {...line(1.3)} />
          <path d={on.path([[middle, foot + 33], [middle + 12.4, foot + 31], [middle + 12.4, foot + 25]], true)} fill="none" {...line(1.3, "#F2B33D")} />
          <Label on={on} x={middle} y={foot + 13.4} size={12.6} fill={INK} weight={800} spacing={0.6}>WILLKOMMEN</Label>
          <path d={on.lines([[middle - 20, foot + 4.4, middle + 20, foot + 4.4]])} fill="none" {...line(1.6, "#F2B33D")} />
        </g>
      )}
      {slideAt(t, 1) > 0 && (
        <g opacity={slideAt(t, 1)}>
          <path d={on.path([[SCREEN.x0 + 10, foot + 37], [SCREEN.x0 + 10, foot + 6], [SCREEN.x1 - 10, foot + 6]], true)} fill="none" {...line(1.6)} />
          {bars.map((high, i) => { const top = high * grow(1, 24 + i * 5); return top > 0.7 && <path key={i} d={on.rect(SCREEN.x0 + 15 + i * 11, foot + 6.8, SCREEN.x0 + 22.6 + i * 11, foot + 6.8 + top)} fill={["#7FB2F5", "#3F6FE0", "#7FB2F5", "#3F6FE0", "#22A565"][i]} {...line(1.2)} />; })}
        </g>
      )}
      {slideAt(t, 2) > 0 && (
        <g opacity={slideAt(t, 2)}>
          <path d={on.lines([...range(4).map((i): [number, number, number, number] => [SCREEN.x0 + 10, foot + 6 + i * 9.4, SCREEN.x1 - 10, foot + 6 + i * 9.4]), ...range(6).map((i): [number, number, number, number] => [SCREEN.x0 + 13 + i * 10.4, foot + 5, SCREEN.x0 + 13 + i * 10.4, foot + 36])])} fill="none" {...line(0.6, "#B9C6DC")} />
          <path d={on.lines([[SCREEN.x0 + 10, foot + 20, SCREEN.x1 - 10, foot + 20]])} fill="none" {...line(1.2)} />
          <path d={on.path(drawn, true)} fill="none" {...line(2.4, "#D8342F")} />
          <path d={on.circle(...drawn[drawn.length - 1], 1.7)} fill="#F2B33D" {...line(1)} />
        </g>
      )}
    </>
  );
};

export const LecturehallObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 30, pitch: 35, far: 900, look: [0, -4, 24], at: [101, 100], zoom: 1.11 });
  const [blinds, dark, beam] = [blindsAt(t), darkAt(t), beamAt(t)];
  const dim = (tones: Tones, much = 0.3): Tones => ({ fill: blend(dark * much, tones.fill, NIGHT), shade: blend(dark * much, tones.shade, NIGHT), light: blend(dark * much, tones.light, NIGHT) });
  const [wall, floor, wood, seat] = [dim(WALL), dim(FLOOR, 0.26), dim(WOOD, 0.2), dim(SEAT, 0.16)];
  const end = createPlane(view, [0, BACK, 0], [1, 0, 0], [0, 0, 1]);
  const left = createPlane(view, [-X, 0, 0], [0, 1, 0], [0, 0, 1]);
  const front = createPlane(view, [0, FRONT, 0], [1, 0, 0], [0, 0, 1]);
  const screen = createPlane(view, [0, BACK - 1.6, 0], [1, 0, 0], [0, 0, 1]);
  const corners: V[] = [[SCREEN.x0, BACK - 2, SCREEN.z0], [SCREEN.x1, BACK - 2, SCREEN.z0], [SCREEN.x1, BACK - 2, SCREEN.z1], [SCREEN.x0, BACK - 2, SCREEN.z1]];
  const rows = range(ROW.count).map((i) => ({ i, near: ROW.first - ROW.deep * (i + 1), far: ROW.first - ROW.deep * i, top: ROW.rise * (i + 1) }));
  const steps = rows.map((row) => ({ from: [-X, row.i === ROW.count - 1 ? FRONT : row.near, -7] as V, to: [X, row.far, row.top] as V }));
  const middle = mixV(corners[0], corners[2], 0.5);

  return (
    <g transform={`translate(0 ${(groundShift(view, [X, FRONT, -7]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* outline of the whole room first, so that its parts share their lines */}
      <Box view={view} from={[-X - 6, BACK, -7]} to={[X, BACK + 6, HIGH]} tones={wall} outer={5} inner={1.7} />
      <Box view={view} from={[-X - 6, FRONT, -7]} to={[-X, BACK + 6, HIGH]} tones={wall} outer={5} inner={1.7} />
      <Box view={view} from={[-X, ROW.first, -7]} to={[X, BACK, 0]} tones={floor} outer={5} inner={1.7} />
      {steps.map((q, i) => <Box key={i} view={view} {...q} tones={floor} outer={5} inner={1.7} />)}
      <Box view={view} from={[-X - 6, BACK, -7]} to={[X, BACK + 6, HIGH]} tones={wall} outer={0} inner={1.7} />
      <Box view={view} from={[-X - 6, FRONT, -7]} to={[-X, BACK + 6, HIGH]} tones={wall} outer={0} inner={1.7} />

      <Box view={view} from={[-X, ROW.first, -7]} to={[X, BACK, 0]} tones={floor} outer={0} inner={1.7} />

      {/* side wall: panelling and three windows with blinds */}
      <path d={left.path([[FRONT, 0], [BACK, 0], [BACK, 12], [ROW.first, 12], [FRONT, 22]])} fill={wood.shade} {...line(1.3)} />
      <path d={range(8).map((i) => left.lines([[FRONT + 12 + i * 11.6, 1, FRONT + 12 + i * 11.6, 11 + Math.max(0, ROW.first - FRONT - 12 - i * 11.6) * 0.162]])).join(" ")} fill="none" {...line(0.9, blend(0.35, wood.shade, INK))} />
      {[-46, -15, 16].map((y) => {
        const hem = 58 - 32 * blinds;
        return (
          <g key={y}>
            <path d={left.rect(y, 25, y + 22, 59)} fill={blend(blinds * 0.4, "#A9DBF7", "#5C7FA8")} {...line(2)} />
            <path d={left.path([[y + 2, 34], [y + 2, 27], [y + 16, 51], [y + 11, 51]])} fill="#D9F1FD" />
            <path d={left.lines([[y + 11, 25.6, y + 11, 58.4]])} fill="none" {...line(1.5)} />
            {blinds > 0.02 && <path d={left.rect(y + 0.8, hem, y + 21.2, 58.6)} fill="#41578F" />}
            {blinds > 0.02 && <path d={range(9).map((i) => 55 - i * 3.4).filter((z) => z > hem + 0.8).map((z) => left.lines([[y + 1.6, z, y + 20.4, z]])).join(" ")} fill="none" {...line(0.7, "#2B3D6D")} />}
            <path d={left.lines([[y + 1, hem, y + 21, hem]])} fill="none" {...line(1.7)} />
            <path d={left.rect(y, 25, y + 22, 59)} fill="none" {...line(2)} />
          </g>
        );
      })}

      {/* end wall: panelling, screen */}
      <path d={end.rect(-X, 0, X, 12)} fill={wood.fill} {...line(1.3)} />
      <path d={range(9).map((i) => end.lines([[-X + 11.4 + i * 11.4, 1, -X + 11.4 + i * 11.4, 11]])).join(" ")} fill="none" {...line(0.9, wood.shade)} />
      <path d={end.rect(SCREEN.x0 + 2, SCREEN.z0 - 3.4, SCREEN.x1 + 4, SCREEN.z1)} fill={INK} opacity={0.16} />
      <path d={screen.rect(SCREEN.x0 - 1.6, SCREEN.z0 - 1.6, SCREEN.x1 + 1.6, SCREEN.z1 + 1.6)} fill="#2A313D" {...line(2.2)} />
      <path d={screen.rect(SCREEN.x0, SCREEN.z0, SCREEN.x1, SCREEN.z1)} fill={blend(beam, blend(dark * 0.3, "#E6EAF1", NIGHT), "#FFFFFF")} />
      <g opacity={beam}><Slides on={screen} t={t} /></g>

      {/* light on its way to the screen: soft towards its edges, only on floor and wall, behind all that stands in the room */}
      {beam > 0.01 && range(4).map((i) => <path key={i} d={view.d([LENS, screen.at(SCREEN.x0 + i * 6, SCREEN.z0 - 4), screen.at(SCREEN.x1 - i * 6, SCREEN.z0 - 4)])} fill="#FFF3C4" opacity={0.06 * beam} />)}
      <path d={range(9).map((i) => end.lines([[-X + 11.4 + i * 11.4, 1, -X + 11.4 + i * 11.4, 11]])).join(" ")} fill="none" {...line(0.9, wood.shade)} />
      <path d={end.lines([[-X, 12, X, 12], [-X, 0, X, 0]])} fill="none" {...line(1.3)} />

      {/* lectern, desk with microphone and glass */}
      <Cast view={view} points={[[-48, 22, 0], [-36, 22, 0], [-36, 33, 0], [-48, 33, 0], [-36, 22, 12], [-36, 33, 12]]} />
      <Box view={view} from={[-47, 23, 0]} to={[-37, 31, 14]} tones={wood} outer={2.8} inner={1.1} />
      <Cuboid view={view} at={(a, b, c): V => [-49 + a, 20.4 + b, 14 + c + b * 0.24]} size={[14, 12, 1.6]} tones={wood} outer={2.8} inner={1.1} />
      <Cast view={view} points={[[-14, 21, 0], [36, 21, 0], [36, 32, 0], [-14, 32, 0], [36, 21, 10], [36, 32, 10]]} />
      <Box view={view} from={[-13, 22.4, 0]} to={[35, 31, 11]} tones={wood} outer={3} inner={1.1} />
      <Box view={view} from={[-15, 20.6, 11]} to={[37, 32.4, 12.8]} tones={wood} outer={3} inner={1.1} />
      <path d={createPlane(view, [0, 22.4, 0], [1, 0, 0], [0, 0, 1]).lines([[3, 1.4, 3, 9.6], [19, 1.4, 19, 9.6]])} fill="none" {...line(1, wood.shade)} />
      <Turned3 view={view} foot={[-3, 26, 12.8]} shape={[[0, 2.6], [0.9, 2.2]]} tones={DARK} outer={1.8} inner={0.6} n={32} />
      <path d={view.d(smooth([[-3, 26, 13.6], [-3.4, 26, 17], [-2.4, 25, 20], [0.4, 23.4, 21.4]], 8), true)} fill="none" {...line(1.5)} />
      <Rod view={view} from={[-0.6, 24, 20.8]} to={[2.2, 22.6, 22]} r={1.1} tones={DARK} outer={1.6} inner={0} />
      <Turned3 view={view} foot={[25, 27, 12.8]} shape={[[0, 1.6], [4.6, 2]]} tones={{ fill: "#BFE3F7", shade: "#8FC2E0", light: "#EAF7FE" }} caps={{ to: "#EAF7FE" }} outer={1.8} inner={0.6} n={32} />

      {/* rows, the furthest first */}
      {rows.map((row) => (
        <g key={row.i}>
          <Box view={view} {...steps[row.i]} tones={floor} outer={0} inner={1.7} />
          <path d={view.d([[-7, row.near + 0.4, row.top + 0.02], [7, row.near + 0.4, row.top + 0.02], [7, row.far - 0.6, row.top + 0.02], [-7, row.far - 0.6, row.top + 0.02]])} fill={blend(dark * 0.26, "#C4574A", NIGHT)} />
          {BLOCKS.map((x) => (
            <g key={x}>
              <path d={view.d([[x + 1, row.far - 13, row.top + 0.02], [x + 46, row.far - 13, row.top + 0.02], [x + 46, row.far - 5, row.top + 0.02], [x + 1, row.far - 5, row.top + 0.02]])} fill={INK} opacity={0.16} />
              <Box view={view} from={[x, row.far - 5.6, row.top]} to={[x + 44.4, row.far - 0.8, row.top + 5]} tones={wood} outer={2} inner={0.8} />
              {range(4).map((k) => <Cuboid key={k} view={view} at={(a, b, c): V => [x + 0.8 + k * 11.2 + a, row.far - 11.6 + b - c * 0.12, row.top + 2 + c]} size={[9.2, 1.8, 7.6]} tones={seat} outer={1.7} inner={0.6} />)}
            </g>
          ))}
        </g>
      ))}
      <path d={front.rect(-X, -7, X, ROW.rise * ROW.count)} fill="none" {...line(1.7)} />
      <Label on={front} x={0} y={3.8} size={12} fill={blend(dark * 0.1, "#8A5A24", NIGHT)} weight={800} spacing={2}>HÖRSAAL</Label>

      {/* dust in the light between lens and screen */}
      {beam > 0.01 && range(8).map((i) => {
        const { way, across, up } = dustAt(t, i);
        const spot = mixV(LENS, add(middle, [across * 34, 0, up * 18]), way * 0.8);
        const [x, y] = view.p(spot);
        return <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={0.34 + (i % 3) * 0.08} fill="#FFF6D6" opacity={(0.32 + 0.22 * Math.sin(t / (17 + i) + i * 1.7)) * beam} />;
      })}

      {/* projector on its stand in the aisle */}
      <Turned3 view={view} foot={[-0.4, -46, ROW.rise * ROW.count]} shape={[[0, 3.1], [1, 3.1], [1.6, 1.4]]} tones={STEEL} outer={2.2} inner={0.7} n={36} />
      <Rod view={view} from={[-0.4, -46, ROW.rise * ROW.count + 1.6]} to={[-0.4, -46, 25]} r={1} tones={STEEL} outer={2} inner={0} />
      <Turned3 view={view} foot={[-0.4, -42.6, 29]} axis={[0, 1, 0]} shape={[[0, 2.5], [5.4, 2.5]]} tones={STEEL} outer={2} inner={0.7} n={32} />
      <Box view={view} from={[-7.8, -52, 25]} to={[7, -42.4, 31.4]} tones={{ fill: "#F4F6FA", shade: "#C3CCDA", light: "#FFFFFF" }} outer={2.8} inner={1} />
      <path d={createPlane(view, [0, -52, 0], [1, 0, 0], [0, 0, 1]).lines(range(4).map((i) => [-5.2, 26.8 + i * 1.1, 0.2, 26.8 + i * 1.1]))} fill="none" {...line(0.6, "#8E9AAC")} />
      <path d={createPlane(view, [0, -52, 0], [1, 0, 0], [0, 0, 1]).circle(4, 28.2, 0.9)} fill={blend(beam, "#8E9AAC", "#4FE08A")} {...line(0.6)} />
    </g>
  );
};
