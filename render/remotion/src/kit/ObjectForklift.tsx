import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Board, Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, type View, Wire, createView, range, ringOf, unit } from "./officeSpace";
import { LOADED, WAY, beaconAt, driveAt, liftAt, steerAt, tiltAt } from "./forkliftMotion";

/**
 * Forklift that lifts a pallet: truck, mast of rails that run in each other, forks between the blocks of the pallet. All of the mast goes through
 * one tilt, so rails, chains, forks and load stay together. Sources: briefs/forklift.md. x forwards, y away from us, z up from the floor.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const YELLOW: Tones = { fill: "#F6B72C", shade: "#C08411", light: "#FFD771" };
const DARK: Tones = { fill: "#454E5E", shade: "#292F3B", light: "#707C92" };
const TYRE: Tones = { fill: "#343B47", shade: "#1F242D", light: "#566072" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const WOOD: Tones = { fill: "#D8A262", shade: "#A5713A", light: "#EDC38E" };
const CARTON: Tones = { fill: "#D9A66C", shade: "#AC7A42", light: "#EBC796" };
const BLUE: Tones = { fill: "#3F7FE0", shade: "#2858A8", light: "#84B2F6" };
const FLOOR: Tones = { fill: "#A9B5C6", shade: "#7E8CA1", light: "#DDE4ED" };
const [LEFT, RIGHT, NEAR, FAR] = [-80, 88, -34, 34];
const PIVOT = 33; // of the mast, measured from the middle of the truck
const START = -30;
const PALLET = 47; // its left end
const LONG = 36; // the pallet, shortened

const Wheel = ({ view, at: [x, y, r], turn }: { view: View; at: V; turn: number }) => {
  const face = (q: number, far: number): V => [x + Math.cos(q) * far, y - 8.1, r + Math.sin(q) * far];
  return (
    <>
      <Turned3 view={view} foot={[x, y, r]} axis={[0, -1, 0]} shape={[[0, r], [8, r]]} tones={TYRE} n={64} outer={3.6} inner={1.2} />
      <path d={view.d(range(48).map((i) => face((i / 48) * 2 * Math.PI, r * 0.6)))} fill={STEEL.fill} {...line(1.3)} />
      <path d={view.d(range(40).map((i) => face((i / 40) * 2 * Math.PI, r * 0.24)))} fill={DARK.light} {...line(1)} />
      <path d={range(5).map((i) => view.d(range(16).map((k) => { const c = face(turn + (i / 5) * 2 * Math.PI, r * 0.43); const q = (k / 16) * 2 * Math.PI; return [c[0] + Math.cos(q) * 0.75, c[1], c[2] + Math.sin(q) * 0.75] as V; }))).join(" ")} fill={INK} />
    </>
  );
};

/** Truck without its mast; `x` = its middle. */
const Truck = ({ view, x, t, part }: { view: View; x: number; t: number; part: "far" | "near" }) => {
  const at = (a: number, y: number, z: number): V => [x + a, y, z];
  const roll = driveAt(t);
  const post = (y: number) => (
    <>
      <Rod view={view} from={at(-36, y, 40)} to={at(-30, y, 92)} r={1.7} tones={DARK} outer={2.8} inner={0} />
      <Rod view={view} from={at(25, y, 42)} to={at(15, y, 92)} r={1.7} tones={DARK} outer={2.8} inner={0} />
    </>
  );
  if (part === "far") return <Wheel view={view} at={[x + 15, 23, 12]} turn={-roll / 12} />;
  const shape = ([[-44, 12], [-41, 8], [28, 8], [28, 42], [20, 44], [16, 20], [0, 20], [-3, 40], [-38, 40], [-44, 33]] as Pt[]).map(([a, z]): Pt => [x + a, z]);
  const steer = (steerAt(t) * Math.PI) / 180;
  const axis = unit([-0.62, 0, 0.78]);
  const hub = at(9, 0, 55);
  const rim = ringOf(hub, axis, 6.6, 40, [0, Math.cos(steer), 0]);
  const beacon = beaconAt(t);
  const lit = 0.5 + 0.5 * Math.cos(beacon);
  return (
    <>
      {post(17)}
      <Board view={view} shape={shape} y={[-20, 20]} tones={YELLOW} outer={4.4} inner={1.5} />
      {/* counterweight: the dark end, with its slots */}
      <path d={view.d(([[-43.4, 12.4], [-40.6, 8.8], [-22, 8.8], [-26, 39.4], [-37.6, 39.4], [-43.4, 32.7]] as Pt[]).map(([a, z]) => at(a, -20.05, z)))} fill={DARK.fill} {...line(1.2)} />
      <path d={[31, 27, 23].map((z) => view.d([at(-39, -20.1, z), at(-30, -20.1, z)], true)).join(" ")} fill="none" {...line(1.5, DARK.shade)} />
      <path d={view.d([at(-21, -20.05, 25), at(-4, -20.05, 25)], true)} fill="none" {...line(1.4, YELLOW.shade)} />
      {/* seat, levers, steering wheel */}
      <Box view={view} from={at(-27, -10, 40)} to={at(-7, 10, 45.4)} tones={DARK} outer={3} inner={1} />
      <Cuboid view={view} at={(a, b, c) => at(-29 + a - c * 0.16, -9.4 + b, 45 + c)} size={[5, 18.8, 23]} tones={DARK} outer={3} inner={1} />
      <Rod view={view} from={at(22, 0, 41)} to={hub} r={1.5} tones={DARK} outer={2.4} inner={0} />
      <path d={view.d(rim)} fill="none" {...line(4)} />
      <path d={view.d(rim)} fill="none" {...line(1.7, DARK.light)} />
      <path d={[0, 13, 27].map((i) => view.d([hub, rim[i]], true)).join(" ")} fill="none" {...line(1.6)} />
      {[-9, -13].map((y) => <Rod key={y} view={view} from={at(21, y, 42)} to={at(17.4, y, 50)} r={0.8} tones={STEEL} outer={1.9} inner={0} />)}
      {[-9, -13].map((y) => <path key={y} d={view.d(ringOf(at(17.4, y, 50.6), view.ahead, 1.7, 28))} fill={y < -10 ? "#E5484D" : INK} {...line(1.1)} />)}
      {/* head lamp and step */}
      <Turned3 view={view} foot={at(28, -14.6, 35)} axis={[1, 0, 0]} shape={[[0, 3.4], [2.4, 3.4]]} tones={STEEL} caps={{ to: "#FFF4B8" }} n={44} outer={2.2} inner={0.9} />
      <Wheel view={view} at={[x - 31, -14.5, 9]} turn={-roll / 9} />
      <Wheel view={view} at={[x + 15, -14.5, 12]} turn={-roll / 12} />
      {/* roof of bars with the lamp */}
      {post(-17)}
      <Box view={view} from={at(-33, -20, 92)} to={at(18, 20, 95.4)} tones={DARK} outer={3.4} inner={1} />
      <path d={range(7).map((i) => view.d([at(-26.5 + i * 6.3, -17, 95.5), at(-26.5 + i * 6.3, 17, 95.5)], true)).join(" ")} fill="none" {...line(1.6, DARK.shade)} />
      {/* its light runs over the roof: a fan of rays, each one ends at the edge */}
      <path d={view.d([at(-26, -13, 95.55), ...range(13).map((i) => {
        const q = beacon + (i - 6) * 0.06;
        const [dx, dy] = [Math.cos(q), Math.sin(q)];
        const far = Math.min((dx > 0 ? 42.6 : -5.6) / (dx || 1e-6), (dy > 0 ? 31.6 : -5.6) / (dy || 1e-6));
        return at(-26 + dx * far, -13 + dy * far, 95.55);
      })])} fill="#FFC46B" opacity={0.5} />
      <Turned3 view={view} foot={at(-26, -13, 95.4)} shape={[[0, 4], [1.6, 4]]} tones={STEEL} n={40} outer={2.2} inner={0.7} />
      <Turned3 view={view} foot={at(-26, -13, 97)} shape={[[0, 3.2], ...range(9).map((i): [number, number] => [3.4 + 3.4 * Math.sin((i / 8) * 1.5), 3.2 * Math.cos((i / 8) * 1.5)])]} tones={{ fill: blend(lit, "#E8792B", "#FFB054"), shade: "#B4530F", light: blend(lit, "#F7A463", "#FFF0C8") }} n={44} outer={2.2} inner={0} crease={80} />
    </>
  );
};

export const ForkliftObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 28, pitch: 15, far: 900, look: [0, 0, 46], at: [97.5, 100], zoom: 1.06 });
  const ground = 189 - view.p([RIGHT, NEAR, -10])[1];
  const x = START + driveAt(t);
  const lift = liftAt(t);
  const tilt = (tiltAt(t) * Math.PI) / 180;
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  /** A place on the mast: `a` forwards from its foot, z up along it. */
  const mastOf = (foot: number) => (a: number, y: number, z: number): V => [foot + PIVOT + a * c - (z - 8) * s, y, 8 + a * s + (z - 8) * c];
  const mast = mastOf(x);
  const bar = (from: V, size: V, tones: Tones, outer = 2.2, inner = 0.7) => <Cuboid view={view} at={(a, b, d) => mast(from[0] + a, from[1] + b, from[2] + d)} size={size} tones={tones} outer={outer} inner={inner} />;
  const low = 2.7; // forks above the floor while they drive in
  const forks = low + lift;
  const blade = (y: number) => <Cuboid key={y} view={view} at={(a, b, d) => mast(9 + a, y - 3.2 + b, forks + (d > 0.5 ? d : (a / 34) * 0.6))} size={[34, 6.4, 4.6]} tones={STEEL} outer={1.2} inner={0.5} />;

  /* the load: on the floor, then on the forks (the same place at the moment it is taken over) */
  const isLoaded = t >= LOADED;
  const taken = mastOf(START + WAY);
  const restA = PALLET - (START + WAY + PIVOT);
  const load = (a: number, y: number, z: number): V => (isLoaded ? taken(restA + a, y, Math.max(z, z + forks - (low + 1.1))) : [PALLET + a, y, z]);
  const wood = (from: V, size: V, inner = 0.6) => <Cuboid key={from.join()} view={view} at={(a, b, d) => load(from[0] + a, from[1] + b, from[2] + d)} size={size} tones={WOOD} outer={1.5} inner={inner} />;
  const row = (y: number) => <g key={y}>{wood([0, y - 2.3, 0], [LONG, 4.6, 1.4], 0)}{[0, 15.5, 31].map((a) => wood([a, y - 2.3, 1.4], [5, 4.6, 7]))}</g>;
  const carton = (from: V, size: V, tones: Tones) => <Cuboid view={view} at={(a, b, d) => load(from[0] + a, from[1] + b, from[2] + d)} size={size} tones={tones} outer={2} inner={1} />;
  const flat = (points: V[]) => view.d(points.map((q) => load(...q)));
  const shadow: V[] = [[0, -18, 0], [LONG, -18, 0], [LONG, 18, 0], [0, 18, 0]].map(([a, y]) => load(a, y, 0));
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[LEFT, NEAR, -10]} to={[RIGHT, FAR, 0]} tones={FLOOR} outer={5} inner={1.7} />
      {/* lane marks, place of the pallet */}
      <path d={[NEAR + 5, FAR - 5].map((y) => view.d([[LEFT + 5, y, 0], [RIGHT - 5, y, 0]], true)).join(" ")} fill="none" {...line(2.2, YELLOW.fill)} />
      <Cast view={view} points={[[x - 42, -20, 0], [x + 30, -20, 0], [x + 30, 18, 0], [x - 42, 18, 0], [x + 20, -20, 30]]} opacity={0.22} />
      <path d={view.d(shadow.map((q): V => [Math.min(RIGHT - 1.5, q[0] + (isLoaded ? lift * 0.04 : 0)), q[1], 0]))} fill={INK} opacity={0.2} />

      <Truck view={view} x={x} t={t} part="far" />
      <Truck view={view} x={x} t={t} part="near" />

      {/* mast: outer rails, inner rails that rise half as far, cylinders, chains */}
      <Rod view={view} from={[x + 24, -15, 24]} to={mast(-1, -15, 30)} r={1.5} tones={STEEL} outer={2.4} inner={0} />
      {bar([0, 13, 4], [5, 4, 74], DARK)}
      {bar([1, 9.4, 6 + lift * 0.5], [4, 3.4, 74], STEEL, 1.7, 0)}
      {bar([0, -17, 74], [4, 34, 4], DARK)}
      {bar([1.4, 1, 8], [3.4, 4.4, 60 + lift * 0.5], STEEL, 1.7, 0.6)}
      {bar([1, -12.8, 76 + lift * 0.5], [4.4, 25.6, 4.4], DARK)}
      <Wire view={view} points={range(5).map((i) => mast(4.4, -4.6, forks + 12 + ((72 + lift * 0.5 - forks - 12) * i) / 4))} r={0.8} tones={STEEL} outer={1.7} />
      {bar([1, -12.8, 6 + lift * 0.5], [4, 3.4, 74], STEEL, 1.7, 0)}
      {bar([0, -17, 4], [5, 4, 74], DARK)}

      {/* carriage with load backrest; it runs between the outer rails */}
      {[10.6, -12.6].map((y) => <g key={y}>{bar([5.4, y, forks + 16], [2, 2, 26], DARK, 1.8, 0)}</g>)}
      {bar([5.4, -12.6, forks + 41], [2, 25.2, 2.6], DARK, 2, 0.6)}
      {bar([5, -12.6, forks + 13], [2.6, 25.2, 4], DARK, 2, 0.6)}
      {bar([5, -12.6, forks + 3], [2.6, 25.2, 4], DARK, 2, 0.6)}
      {[9.6, -9.6].map((y) => <g key={y}>{bar([7.6, y - 3, forks], [2, 6, 19], STEEL, 2, 0.6)}</g>)}

      {/* pallet: rows of blocks, forks between them, boards, load */}
      {row(15.7)}
      {blade(9.8)}
      {row(0)}
      {blade(-9.8)}
      {row(-15.7)}
      {wood([0, -18, 8.4], [LONG, 36, 2.2])}
      <path d={[-11.2, -3.8, 3.8, 11.2].map((y) => view.d([load(LONG + 0.05, y, 8.9), load(LONG + 0.05, y, 10.2)], true)).join(" ")} fill="none" {...line(0.8, "#7A4E20")} />
      {carton([0.8, -16, 10.6], [16.8, 32, 21], CARTON)}
      {carton([18.2, -16, 10.6], [16.8, 32, 21], CARTON)}
      {/* tape, label and arrows on the cartons */}
      {[0.8, 18.2].map((a) => <path key={a} d={flat([[a + 6.6, -16.05, 31.1], [a + 10.2, -16.05, 31.1], [a + 10.2, -16.05, 25], [a + 6.6, -16.05, 25]])} fill={CARTON.light} {...line(0.6, CARTON.shade)} />)}
      <path d={flat([[35.05, -12.6, 14.4], [35.05, -2.6, 14.4], [35.05, -2.6, 23.4], [35.05, -12.6, 23.4]])} fill="#FFFFFF" {...line(0.9)} />
      <path d={[[16.6, 0], [18.9, 2.4], [21.2, 0]].map(([z, less]) => view.d([load(35.1, -10.6, z), load(35.1, -4.6 - less, z)], true)).join(" ")} fill="none" {...line(0.9, "#8B98AB")} />
      <path d={[3.4, 10.8].map((y) => `${view.d([load(35.1, y, 16.8), load(35.1, y, 23.4)], true)} ${view.d([load(35.1, y - 2.2, 21), load(35.1, y, 23.8), load(35.1, y + 2.2, 21)], true)}`).concat(view.d([load(35.1, 1, 14.6), load(35.1, 13.2, 14.6)], true)).join(" ")} fill="none" {...line(0.9, "#6B431A")} />
      {carton([6, -12, 31.6], [24, 24, 16], BLUE)}
      <path d={flat([[15.8, -12.05, 47.4], [20.2, -12.05, 47.4], [20.2, -12.05, 32], [15.8, -12.05, 32]])} fill={BLUE.light} {...line(0.6, BLUE.shade)} />
      <path d={flat([[15.8, -11.8, 47.65], [20.2, -11.8, 47.65], [20.2, 11.8, 47.65], [15.8, 11.8, 47.65]])} fill="#CFE0FC" {...line(0.6, BLUE.shade)} />
    </g>
  );
};
