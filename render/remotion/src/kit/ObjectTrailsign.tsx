import { Body, Solid, Words, edge, line } from "./homeDrawing";
import { Cloud, MEADOW, Sun, chance, gardenFor } from "./homeGarden";
import { type Put, plateFor } from "./homePlate";
import { type Spot, add, look } from "./homeSpace";
import { type Draw, INK, PAPER, RED, RED_D, YELLOW_D, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { tint } from "./softSteps";
import { BOARDS, boardTurn, cabinWay, screwTurn, sunny, wind } from "./trailsignMotion";

/**
 * Hiking signpost on a piece of alpine meadow: three yellow boards with one tip each, clamped to a wooden post; behind them a path, a hut,
 * firs, snow peaks and a cable car. The words are general ones, no real place. The movement is in trailsignMotion.ts.
 */
const cam = look({ yaw: -13, pitch: 13, distance: 800, zoom: 1.12, target: [0, 40, 0], place: [100, 113] });
const Plate = plateFor(cam);
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const ROCK = { middle: "#AEBBD0", dark: "#8A9AB5", light: "#C9D3E2" };
const STEEL = "#B9C2CF";
const WOOD = "#C78D52";
const WOOD_D = "#96632F";
const [LEFT, RIGHT, BACK, NEAR] = [-76, 76, -40, 42];
const { Turf, Tuft, Flower } = gardenFor(cam, { left: LEFT, right: RIGHT, back: BACK, near: NEAR, deep: 14 }, wind);
const floor = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
/** An upright sheet at the depth z: x to the right, y up. */
const wall = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);

/* ---------------------------------------------------------------- sky */
const SUN = cam.at([-44, 105, BACK - 2]);
const cloudAt = (x: number, y: number) => cam.at([x, y, BACK - 1]);

/* ---------------------------------------------------------------- mountains, alp, hut, firs */
const far = wall(-38);
const alp = wall(-29);
const hillAt = (x: number) => 21 + 7 * sin((x + 74) / 23) + 0.05 * x; // height of the green hill
const HILL = alp.line([[LEFT + 0.2, 0], ...range(61).map((i): Spot => { const x = LEFT + 0.2 + (i * (RIGHT - LEFT - 1.2)) / 60; return [x, hillAt(x)]; }), [RIGHT - 1, 0]]);
const LEDGE = wall(-33).draw("M34 12 C38 20 42 26.6 48 27 H60 C66 27 69 22 74 12 Z");
const CLIMB = "M-12.2 0 C-10 7 -24 7.6 -34 9.4 C-44 11 -51 13 -52.2 20 L-50 20 C-49 14.8 -42 12.8 -33 11.2 C-20 9 -4.6 9 -7.2 0 Z";
const Mountains = () => (
  <>
    <Body d={far.draw("M-75 0 V28 L-64 44 L-58 41 L-46 66 L-38 55 L-30 58 L-18 42 L-4 50 L6 44 L20 38 L32 52 L38 50 L54 84 L62 67 L67 69 L75 48 V0 Z")} fill={ROCK.middle} w={5} />
    <path d={far.draw("M54 84 L62 67 L67 69 L75 48 V0 H48 L57 28 L51 42 L57 56 L53 66 Z")} fill={ROCK.dark} />
    <path d={far.draw("M-46 66 L-38 55 L-30 58 L-18 42 L-4 50 L2 46.4 L-3 30 L4 16 L-2 0 H-38 L-41 22 L-47 34 L-42 46 Z")} fill={ROCK.dark} />
    <path d={far.draw("M-30 58 L-25 40 L-28 30 L-20 18 H-40 L-38 40 Z")} fill={ROCK.middle} />
    {["M-46 66 L-52.6 51.6 L-49.4 53.4 L-47 47.6 L-43.8 52.6 L-41.4 48.4 L-39 56 Z", "M54 84 L45.4 65.2 L49 67 L51.4 60.6 L54.6 66 L57.2 60 L61 68.6 Z"].map((d) => <path key={d} d={far.draw(d)} fill={PAPER} />)}
    {["M-46 66 L-45 58 L-43.8 52.6 L-41.4 48.4 L-39 56 Z", "M54 84 L54 74 L54.6 66 L57.2 60 L61 68.6 Z"].map((d) => <path key={d} d={far.draw(d)} fill="#D3DEEC" />)}
    {["M-66 39 L-61 30 L-63 22", "M34 49 L38 38 L35 30", "M44 58 L47 46 L43 36", "M-54 45 L-52 36", "M12 40 L15 32"].map((d) => <path key={d} d={far.draw(d)} {...line(1.2, "#7C8CA8")} />)}
  </>
);
const Fir = ({ x, y, z, size }: { x: number; y: number; z: number; size: number }) => {
  const [a, b] = cam.at([x, y, z]);
  const k = size * cam.scaleAt([x, y, z]);
  const tier = (low: number, half: number, high: number) => `M0 ${-high} L${half} ${-low} Q0 ${-low + 1.6} ${-half} ${-low} Z`;
  const tiers = [tier(2.4, 5.6, 10), tier(6.4, 4.6, 13.6), tier(10.4, 3.4, 17.6)];
  return (
    <g transform={`translate(${a.toFixed(2)} ${b.toFixed(2)}) scale(${k.toFixed(3)})`}>
      <path d="M0 0.4 V-4" {...line(3.6 / k)} />
      <path d={tiers.join(" ")} fill={INK} {...edge(2.2 / k)} />
      <path d="M0 0.4 V-3" {...line(1.4 / k, WOOD_D)} />
      {tiers.map((d, i) => <path key={d} d={d} fill={[MEADOW.deep, "#318950", MEADOW.dark][i]} />)}
      {[[2.4, 5.6, 10], [6.4, 4.6, 13.6], [10.4, 3.4, 17.6]].map(([low, half, high]) => <path key={low} d={`M0 ${-high} L${half} ${-low} Q${half * 0.6} ${-low + 0.9} ${half * 0.3} ${-low + 0.8} Z`} fill="#1F6439" />)}
    </g>
  );
};
const HUT: Vec3 = [-52, hillAt(-52) - 4, -27];
const Hut = () => {
  const at = (x: number, y: number, z: number): Vec3 => add(HUT, [x, y, z]);
  const [half, deep, high, ridge] = [8, 4, 6.4, 11.6];
  const front = cam.sheet(at(0, 0, deep), [1, 0, 0], [0, 1, 0]);
  return (
    <>
      <Solid outer={2.2} inner={0.8} sides={[
        { d: cam.path([at(-half, 0, -deep), at(-half, 0, deep), at(-half, high, deep), at(-half, ridge, 0), at(-half, high, -deep)]), fill: "#B87B45" },
        { d: front.rect(-half, 0, half, high), fill: "#9A6236" },
        { d: cam.path([at(-half - 1.4, high - 1, deep + 1.2), at(half + 1.4, high - 1, deep + 1.2), at(half + 1.4, ridge + 0.4, 0), at(-half - 1.4, ridge + 0.4, 0)]), fill: "#C8463E" },
      ]} />
      <path d={front.rect(-1.4, 0.4, 1.6, 4.4)} fill="#5B3A22" />
      {[-5.4, 4.4].map((x) => <path key={x} d={front.rect(x - 1.2, 2, x + 1.2, 4.4)} fill="#FFE08A" {...edge(0.5)} />)}
    </>
  );
};
const [ROPE_LOW, ROPE_HIGH]: [Vec3, Vec3] = [[-68, 41, -28], [48.6, 34.4, -33]];
const ropeAt = (s: number): Vec3 => [ROPE_LOW[0] + (ROPE_HIGH[0] - ROPE_LOW[0]) * s, ROPE_LOW[1] + (ROPE_HIGH[1] - ROPE_LOW[1]) * s - 20 * s * (1 - s), ROPE_LOW[2] + (ROPE_HIGH[2] - ROPE_LOW[2]) * s];
const ROPE = cam.path(range(41).map((i) => ropeAt(i / 40)), true);
const CableCar = ({ t }: { t: number }) => {
  const [x, y] = cam.at(ropeAt(cabinWay(t)));
  const station = cam.box([48, 27, -36], [60, 36, -32]);
  const [mx, my] = cam.at(ROPE_LOW);
  const [, foot] = cam.at([ROPE_LOW[0], hillAt(ROPE_LOW[0]) - 3, -28]);
  return (
    <>
      <Solid outer={2.2} inner={0.8} sides={[{ d: station.left, fill: WOOD }, { d: station.front, fill: "#96632F" }, { d: wall(-32).rect(46.6, 35.6, 61.4, 38.6), fill: "#C8463E" }]} />
      <path d={wall(-32).rect(48.4, 28, 52.6, 34.8)} fill="#3D2817" />
      {[54, 57.2].map((u) => <path key={u} d={wall(-32).rect(u, 30.4, u + 2, 33)} fill="#FFE08A" {...edge(0.5)} />)}
      <path d={ROPE} {...line(1.2)} />
      <path d={`M${mx - 2.4} ${foot} L${mx} ${my} L${mx + 2.4} ${foot} M${mx - 4} ${my} H${mx + 4}`} {...line(2.8)} />
      <path d={`M${mx - 2.4} ${foot} L${mx} ${my} L${mx + 2.4} ${foot} M${mx - 4} ${my} H${mx + 4}`} {...line(1.3, STEEL)} />
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(wind(t) * 2).toFixed(2)})`}>
        <path d="M-2.2 0 H2.2 M0 0 V5" {...line(1.4)} />
        <rect x="-5.4" y="4.6" width="10.8" height="8" rx="2" fill={RED} {...edge(1.7)} />
        <path d="M-4.3 10.2 H4.3 V10.6 Q4.3 11.5 3.2 11.5 H-3.2 Q-4.3 11.5 -4.3 10.6 Z" fill={RED_D} />
        {[-3.9, -1.2, 1.5].map((u) => <rect key={u} x={u} y="6.2" width="2.4" height="3" rx="0.5" fill="#CFE6FF" />)}
      </g>
    </>
  );
};

/* ---------------------------------------------------------------- the piece of land */
const PATH = "M10 41.8 C5 26 -30 22 -27 4 C-24 -8 -8 -12 -12 -28 L-7.6 -28 C-2 -12 -16 -8 -17 4 C-18 17 24 21 30 41.8 Z";
const Land = () => (
  <Turf>
    {/* lighter and darker grass, then the path */}
    <path d={floor.draw("M-74 -28 C-50 -20 -40 -8 -56 6 C-64 14 -70 12 -74 10 Z")} fill={MEADOW.light} />
    <path d={floor.draw("M74 40 C50 38 38 28 48 18 C56 10 68 14 74 12 Z")} fill={MEADOW.light} />
    <path d={floor.draw("M-74 40 C-64 30 -40 30 -26 40 Z")} fill={MEADOW.dark} opacity="0.45" />
    <path d={floor.draw("M74 -28 C60 -18 30 -20 16 -28 Z")} fill={MEADOW.dark} opacity="0.45" />
    <path d={floor.draw(PATH)} fill="#EBD3A2" stroke="#C9A568" strokeWidth="1.5" strokeLinejoin="round" />
    {[[8, 34, 2], [18, 30, 1.6], [-6, 21, 1.6], [-22, 8, 1.4], [-20, 1, 1.2], [21, 37.4, 1.4]].map(([x, z, r]) => <path key={x} d={floor.disc(x, z, r, r * 0.8, 32)} fill="#CDAA70" />)}
  </Turf>
);
const Fence = () => {
  const rod = (a: Vec3, b: Vec3, w: number) => <g key={`${a}${b}`}><path d={cam.path([a, b], true)} {...line(w + 2.4)} /><path d={cam.path([a, b], true)} {...line(w, WOOD)} /><path d={cam.path([a, b], true)} {...line(w * 0.3, "#E8BE88")} transform="translate(-0.3 -0.5)" /></g>;
  return (
    <>
      <path d={floor.line([[-70, 27], [-34, 27], [-32, 30], [-68, 30]], false)} fill={INK} opacity="0.16" />
      {[-70, -53, -36].map((x) => rod([x, 0.6, 26], [x, 15, 26], 3))}
      {[6, 11.4].map((y) => rod([-73, y, 27.6], [-32, y + 0.4, 27.6], 2.2))}
    </>
  );
};
const Bench = () => {
  const seat = cam.box([38, 9, 0], [68, 10.8, 9]);
  const rest = cam.box([38, 14, -2.4], [68, 19.6, -1]);
  return (
    <>
      <path d={floor.line([[36, 0], [68, 0], [72, 13], [40, 13]], false)} fill={INK} opacity="0.18" />
      {[42, 64].map((x) => { const post = cam.box([x - 1.4, 0, -3.6], [x + 1.4, 18, -2.4]); return <Solid key={x} outer={2.6} inner={0.8} sides={[{ d: post.left, fill: WOOD }, { d: post.front, fill: WOOD_D }]} />; })}
      <Solid outer={2.8} inner={1} sides={[{ d: rest.left, fill: "#E8BE88" }, { d: rest.front, fill: WOOD }, { d: rest.top, fill: "#E8BE88" }]} />
      <path d={cam.path([[40, 16.8, -1], [66, 16.8, -1]], true)} {...line(0.9, WOOD_D)} />
      {[42, 64].map((x) => { const leg = cam.box([x - 1.6, 0, 1], [x + 1.6, 9, 7.6]); return <Solid key={x} outer={2.6} inner={0.8} sides={[{ d: leg.left, fill: WOOD }, { d: leg.front, fill: WOOD_D }]} />; })}
      <Solid outer={2.8} inner={1} sides={[{ d: seat.left, fill: WOOD }, { d: seat.front, fill: WOOD_D }, { d: seat.top, fill: "#E8BE88" }]} />
      <path d={cam.path([[39.6, 10.8, 4.6], [66.4, 10.8, 4.6]], true)} {...line(0.9, WOOD_D)} />
    </>
  );
};
/* ---------------------------------------------------------------- the post */
const [PX, PZ] = [3, 9];
const [THICK, TALL] = [3.7, 111];
const post = cam.turned([[0, THICK + 0.3], [TALL, THICK - 0.2]], PX, PZ, 0);
const cap = cam.turned([[0, THICK + 1.5], [1.4, THICK + 1.5], [4.4, 0.7]], PX, PZ, TALL - 0.6);
const Post = () => (
  <>
    <path d={floor.draw(`M${PX - 2} ${PZ + 3} L${PX + 46} ${PZ + 18} L${PX + 48} ${PZ + 12} L${PX + 3} ${PZ - 3} Z`)} fill={INK} opacity="0.16" />
    <path d={post.outline} fill={INK} {...edge(4.4)} />
    <path d={post.outline} fill={WOOD} />
    <path d={post.skin(-10, 58, 0, TALL)} fill={WOOD_D} />
    <path d={post.down(138, 1, TALL - 3, 0.8)} {...line(1.1, "#EBC189")} />
    {[[96, 6, 30], [78, 24, 52], [108, 38, 57], [84, 2, 18], [100, 88, 92]].map(([angle, low, high]) => <path key={`${angle}${low}`} d={post.down(angle, low, high, 0.92)} {...line(0.8, WOOD_D)} />)}
    {/* mark of the trail painted round the post: white, red, white */}
    {[[43, PAPER], [46.6, RED], [50.2, PAPER]].map(([h, fill]) => <path key={h} d={post.skin(-20, 200, Number(h), Number(h) + 3.6)} fill={String(fill)} />)}
    <path d={post.skin(-10, 58, 43, 53.8)} fill={INK} opacity="0.2" />
    {[43, 53.8].map((h) => <path key={h} d={post.hoop(h)} {...line(1)} />)}
    <path d={cap.outline} fill={INK} {...edge(3.4)} />
    <path d={cap.outline} fill={STEEL} />
    <path d={cap.skin(-10, 60, 0.2, 4)} fill="#7C8797" />
  </>
);
const Stones = () => (
  <>
    <path d={floor.disc(PX + 1.6, PZ + 1.4, 13, 8, 48)} fill={INK} opacity="0.2" />
    {[[-7, 1, 4, 3], [6.6, 1.4, 4.4, 3.2], [-2.6, 5, 4.6, 3.4], [3.6, 6.4, 3.6, 2.6], [10.6, 5, 2.6, 2], [-9.4, 5.6, 2.8, 2.2]].map(([x, z, wide, high], i) => {
      const [a, b] = cam.at([PX + x, high * 0.4, PZ + z]);
      const d = `M${a - wide * 1.1} ${b + high * 0.5} C${a - wide * 1.3} ${b - high * 0.6} ${a - wide * 0.4} ${b - high * 1.1} ${a + wide * 0.2} ${b - high} C${a + wide} ${b - high * 0.9} ${a + wide * 1.3} ${b} ${a + wide * 1.1} ${b + high * 0.5} C${a + wide * 0.6} ${b + high} ${a - wide * 0.6} ${b + high} ${a - wide * 1.1} ${b + high * 0.5} Z`;
      return (
        <g key={x}>
          <Body d={d} fill={i % 2 ? "#C3CBD8" : "#AEB8C8"} />
          <path d={`M${a + wide * 0.5} ${b - high * 0.8} C${a + wide * 1.1} ${b - high * 0.4} ${a + wide * 1.1} ${b + high * 0.3} ${a + wide * 0.7} ${b + high * 0.66} C${a + wide * 0.8} ${b} ${a + wide * 0.7} ${b - high * 0.4} ${a + wide * 0.5} ${b - high * 0.8} Z`} fill="#8793A6" />
          <path d={`M${a - wide * 0.7} ${b - high * 0.3} Q${a - wide * 0.4} ${b - high * 0.7} ${a} ${b - high * 0.72}`} {...line(0.9, "#E9EEF4")} />
        </g>
      );
    })}
  </>
);

/* ---------------------------------------------------------------- the boards */
const [SHORT, LONG, HALF, TIP] = [20, 46, 6.2, 8];
const WORDS = ["Berghütte", "Bergsee", "Aussicht"];
const outlineOf = (isLeft: boolean): Spot[] => { const spots: Spot[] = [[-SHORT, -HALF], [LONG - TIP, -HALF], [LONG, 0], [LONG - TIP, HALF], [-SHORT, HALF]]; return isLeft ? spots.map(([u, v]): Spot => [-u, v]).reverse() : spots; };
const OUTLINES = [outlineOf(false), outlineOf(true)];
/** Small signs for the goal of the way: a hut, water, a view over peaks. */
const ICONS = ["M-4.4 0.2 L0 -3.8 L4.4 0.2 M-3 -0.6 V3.6 H3 V-0.6 M-0.8 3.6 V1 H0.8 V3.6", "M-4.4 -2.4 Q-3.3 -3.8 -2.2 -2.4 Q-1.1 -1 0 -2.4 Q1.1 -3.8 2.2 -2.4 Q3.3 -1 4.4 -2.4 M-4.4 0.4 Q-3.3 -1 -2.2 0.4 Q-1.1 1.8 0 0.4 Q1.1 -1 2.2 0.4 Q3.3 1.8 4.4 0.4 M-4.4 3.2 Q-3.3 1.8 -2.2 3.2 Q-1.1 4.6 0 3.2 Q1.1 1.8 2.2 3.2 Q3.3 4.6 4.4 3.2", "M-4.6 3.4 L-1.4 -2.6 L0.8 1 L2.2 -1 L4.6 3.4 Z M2.4 -3.4 L2.5 -3.4"];
const boardSpace = (k: number, t: number) => {
  const turn = rad(boardTurn(k, t));
  const [along, out]: [Vec3, Vec3] = [[cos(turn), 0, -sin(turn)], [sin(turn), 0, cos(turn)]];
  const put: Put = (u, v, w) => add(add([PX, BOARDS[k].high - v, PZ], along, u), out, THICK + 0.6 + w);
  return { put, along, out, face: cam.sheet(put(0, 0, 1.7), along, [0, -1, 0]), isFront: cam.sheet(put(0, 0, 1.7), along, [0, -1, 0]).isSeen() };
};
const Board = ({ k, t }: { k: number; t: number }) => {
  const { put, face, out, isFront } = boardSpace(k, t);
  const { isLeft } = BOARDS[k];
  // seen from the side everything on the face gets narrower, so its lines get thinner too and never run into a black lump
  const [[ax], [bx]] = [face.on(-10, 0), face.on(10, 0)];
  const narrow = Math.min(1, 0.12 + Math.abs(bx - ax) / (20 * cam.scaleAt(put(0, 0, 0))));
  const way = isLeft ? -1 : 1;
  // the light comes from the upper left in front: the more a face looks there, the brighter it is
  const bright = Math.max(0, Math.min(1, 0.72 - 0.7 * out[0] * (isFront ? 1 : -1)));
  const fill = tint(YELLOW_D, "#FFD050", isFront ? bright : bright * 0.5);
  const back = cam.sheet(put(0, 0, 0), [-(put(1, 0, 0)[0] - put(0, 0, 0)[0]), 0, -(put(1, 0, 0)[2] - put(0, 0, 0)[2])], [0, -1, 0]);
  return (
    <>
      <Plate put={put} outline={OUTLINES[isLeft ? 1 : 0]} thick={[0, 1.7]} fill={fill} side="#B98412" outer={4.4} inner={1.3} />
      {isFront ? (
        <>
          <path d={face.line(isLeft ? [[LONG * -1 + TIP + 1, -4.6], [SHORT - 1.8, -4.6]] : [[-SHORT + 1.8, -4.6], [LONG - TIP - 1, -4.6]])} {...line(0.9, "#FFEBAA")} />
          <g transform={face.lay(way * 19, 2.9)}><Words size={8} spacing={0.1}>{WORDS[k]}</Words></g>
          <g transform={face.lay(-way * 11.4, 0)}><path d={ICONS[k]} {...line(1.25)} strokeWidth={0.5 + 0.75 * narrow} /></g>
          <path d={face.line([[way * 39.4, -2.5], [way * 42, 0], [way * 39.4, 2.5], [way * 36.8, 0]].map(([u, v]): Spot => [u, v]), false)} fill={RED} {...edge(0.9 * narrow * narrow)} />
          {[-3.8, 3.8].map((v, i) => { const a = rad(screwTurn(k, t) + i * 70); return <g key={v}><path d={face.disc(0, v, 1.5, 1.5, 32)} fill={STEEL} {...edge(narrow * narrow)} /><path d={face.line([[-cos(a) * 1, v - sin(a) * 1], [cos(a) * 1, v + sin(a) * 1]])} {...line(0.7 * narrow * narrow)} /></g>; })}
        </>
      ) : [-3.6, 3.6].map((v) => <path key={v} d={back.line([[-SHORT * 0.7, v], [SHORT * 0.7, v]])} {...line(1.1, "#A87611")} />)}
    </>
  );
};
/** Clamp round the post: two bands on the far side of a board, and its shadow under it. */
const Clamp = ({ k }: { k: number }) => (
  <>
    {[-3.6, 3.6].map((v) => <g key={v}><path d={post.hoop(BOARDS[k].high - v, 0, 180, 1.06)} {...line(3)} /><path d={post.hoop(BOARDS[k].high - v, 6, 174, 1.06)} {...line(1.3, STEEL)} /></g>)}
    <path d={post.skin(-20, 200, BOARDS[k].high - HALF - 2.6, BOARDS[k].high - HALF)} fill={INK} opacity="0.22" />
  </>
);

const TUFTS = [[-71, 39], [-55, 40], [-40, 38.6], [-24, 40.4], [-8, 39.4], [38, 40], [52, 38.8], [70, 39.6], [-18, -14], [24, 12], [31, 26], [70, 22], [22, -14], [-4, 22]].sort((a, b) => a[1] - b[1]);
const FLOWERS: [number, number, "gentian" | "daisy"][] = [[-62, 36, "gentian"], [-47, 37, "daisy"], [-32, 36, "gentian"], [-14, 34, "daisy"], [45, 35, "gentian"], [59, 36, "daisy"], [66, 30, "gentian"], [31, -8, "daisy"]];

export const TrailsignObject: Draw = ({ t }) => {
  const order = [2, 1, 0]; // from below, because we look a little from above
  const spaces = BOARDS.map((_, k) => boardSpace(k, t));
  return (
    <g opacity={ease(t, 0, 5)}>
      <Sun place={SUN} size={0.5 + 0.5 * sunny(t)} t={t} />
      <Cloud place={cloudAt(-41 - 19 * sunny(t) + 3 * sin(t / 90), 102 - 13 * sunny(t))} size={0.86} />
      <Cloud place={cloudAt(64 + 3 * sin(t / 80 + 1), 112)} size={0.8} />
      <Land />
      <Mountains />
      <Body d={LEDGE} fill={MEADOW.dark} w={2.2} />
      <path d={HILL} fill={MEADOW.light} {...edge(1.8)} />
      <path d={alp.line([...range(41).map((i): Spot => { const x = -6 + (i * (RIGHT - 1.8 + 6)) / 40; return [x, Math.min(hillAt(x) - 1.6, -0.2 + i * 0.52)]; }), [RIGHT - 1.8, -0.2], [-6, -0.2]], false)} fill={MEADOW.middle} />
      <path d={alp.draw(CLIMB)} fill="#EBD3A2" stroke="#C9A568" strokeWidth="1" strokeLinejoin="round" />
      <Hut />
      {[[-36, 16], [-28, 13.6], [22, 12], [30, 13.4], [38, 10.6], [69, 12]].map(([x, y]) => <Fir key={x} x={x} y={Math.min(y, hillAt(x) - 3)} z={-27.6} size={0.86 + 0.24 * chance(x)} />)}
      <CableCar t={t} />
      {TUFTS.filter(([, z]) => z < 0).map(([x, z]) => <Tuft key={x} x={x} z={z} t={t} />)}
      <Bench />
      {FLOWERS.filter(([, z]) => z < 26).map(([x, z, kind]) => <Flower key={x} x={x} z={z} t={t} kind={kind} />)}
      {TUFTS.filter(([, z]) => z >= 0 && z < 20).map(([x, z]) => <Tuft key={x} x={x} z={z} t={t} />)}
      {spaces.map(({ isFront }, k) => !isFront && <Board key={k} k={k} t={t} />)}
      <Post />
      {order.map((k) => <Clamp key={k} k={k} />)}
      <Stones />
      {order.map((k) => spaces[k].isFront && <Board key={k} k={k} t={t} />)}
      <Fence />
      {TUFTS.filter(([, z]) => z >= 20).map(([x, z]) => <Tuft key={x} x={x} z={z} t={t} />)}
      {FLOWERS.filter(([, z]) => z >= 26).map(([x, z, kind]) => <Flower key={x} x={x} z={z} t={t} kind={kind} />)}
    </g>
  );
};
