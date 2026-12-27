import { Rod, Solid, Words, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { look, roundedPoints } from "./homeSpace";
import { type Draw, BLUE, BLUE_D, INK, PAPER, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { buttonIn, cloudShift, greenAt, leafApart, leafOut, loopSwing, redAt, rollLeft, stepOut } from "./sbahndoorMotion";
import { tint } from "./softSteps";

/**
 * Door of a city train at the platform. The wall of the train stands in the plane z = 0, its room lies behind it, the platform before it.
 * Everything that belongs to the train is drawn at its place and moved as one group while it rolls in. Movement: sbahndoorMotion.ts.
 */
const cam = look({ yaw: -19, pitch: 14, distance: 620, zoom: 1.12, target: [0, 50, 0], place: [96, 98] });
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const [LEFT, RIGHT, LOW, HIGH, DEEP] = [-64, 64, -3, 103, -56];
const [HALF, SILL, HEAD] = [25, 5, 90];
const [EDGE, NEAR, STAGE] = [7, 44, 3.4];
const Plate = plateFor(cam);
const wall = cam.sheet([0, 0, 0], [1, 0, 0], [0, 1, 0]);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const level = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const DOORWAY = wall.round(-HALF, SILL, HALF, HEAD, 2.5);
/** A coloured band left and right of the doorway, as two pieces: no hairline crosses the open door. */
const band = (y0: number, y1: number) => `${wall.rect(LEFT, y0, -HALF, y1)} ${wall.rect(HALF, y0, RIGHT, y1)}`;
const SIDE_WINDOWS = [-1, 1].map((s) => wall.round(s < 0 ? -61 : 31, 42, s < 0 ? -31 : 61, 82, 5));

/* ---------------------------------------------------------------- the room of the train */
const far = upright(DEEP);
const Seat = ({ x, z, faces }: { x: number; z: number; faces: 1 | -1 }) => {
  const [a, b] = [cam.box([x - 9, SILL + 14, z - 9], [x + 9, SILL + 19, z + 9]), cam.box([x + faces * -7 - 2.2, SILL + 17, z - 9], [x + faces * -7 + 2.2, SILL + 47, z + 9])];
  const foot = cam.box([x - 2, SILL, z - 2], [x + 2, SILL + 14, z + 2]);
  const back = <Solid outer={2.6} inner={0.9} sides={[{ d: b.left, fill: "#3D82F0" }, { d: b.front, fill: BLUE_D }, { d: b.top, fill: "#7FB0FF" }]} />;
  const part = cam.sheet([x + faces * -7 - 2.2, 0, z], [0, 0, 1], [0, 1, 0]);
  return (
    <>
      <Solid outer={2.4} inner={0.8} sides={[{ d: foot.left, fill: "#8D97A7" }, { d: foot.front, fill: "#6C7686" }]} />
      {faces < 0 && <Solid outer={2.6} inner={0.9} sides={[{ d: a.left, fill: "#3D82F0" }, { d: a.front, fill: BLUE_D }, { d: a.top, fill: "#5C98F5" }]} />}
      {back}
      {faces > 0 && <Solid outer={2.6} inner={0.9} sides={[{ d: a.front, fill: BLUE_D }, { d: a.top, fill: "#5C98F5" }]} />}
      <path d={part.round(-6.6, SILL + 39, 6.6, SILL + 45, 1.4)} fill={YELLOW} {...edge(0.8)} />
      {range(4).map((i) => <path key={i} d={part.line([[-6 + (i % 2) * 5, SILL + 23 + i * 3.6], [-1 + (i % 2) * 5, SILL + 25 + i * 3.6]])} {...line(0.9, "#9CC3FF")} />)}
    </>
  );
};
const LOOP = "M0 0 L-2.6 -6 C-3 -8.6 3 -8.6 2.6 -6 Z";
const Room = ({ t }: { t: number }) => {
  const shift = cloudShift(t);
  return (
    <>
      <path d={cam.path([[LEFT, LOW, DEEP], [RIGHT + 30, LOW, DEEP], [RIGHT + 30, HIGH, DEEP], [LEFT - 30, HIGH, DEEP]])} fill="#EEF3F9" />
      <path d={cam.path([[LEFT - 30, SILL, 0], [RIGHT + 30, SILL, 0], [RIGHT + 30, SILL, DEEP], [LEFT - 30, SILL, DEEP]])} fill="#7E899A" />
      {range(8).map((i) => <path key={i} d={level(SILL).line([[-60 + i * 17, DEEP + 1], [-60 + i * 17, -1]])} {...line(0.6, "#6B7687")} />)}
      <path d={far.rect(-90, SILL, 100, SILL + 5)} fill="#5B6575" />
      {/* the far wall: a window on each side and the opposite door, daylight behind them */}
      {[[-78, -38], [-16, -2.5], [7.5, 21], [43, 83]].map(([x0, x1]) => (
        <g key={x0}>
          <path d={far.round(x0, x1 - x0 > 25 ? 44 : 30, x1, 82, 4)} fill="#9FD3FA" {...edge(1.5)} />
          <Own.clipPath id={`far${x0}`}><path d={far.round(x0 + 0.7, (x1 - x0 > 25 ? 44 : 30) + 0.7, x1 - 0.7, 81.3, 3.4)} /></Own.clipPath>
          <Own.g clipPath={`url(#far${x0})`}>
            <path d={far.draw(`M-90 ${40} C-70 54 -56 44 -40 52 C-22 60 0 44 18 50 C40 58 60 46 90 54 V20 H-90 Z`)} fill="#5DB77F" />
            <path d={far.draw("M-24 30 V56 L-16 63 L-8 56 V30 Z M10 30 V50 L16 56 L22 50 V30 Z M50 30 V58 L58 65 L66 58 V30 Z")} fill="#F0C48E" {...edge(0.9)} />
            {[[-60, 72], [0, 74], [56, 71]].map(([x, y]) => <path key={x} d={far.draw(`M${x - 9 + shift} ${y} C${x - 9 + shift} ${y + 4} ${x - 4 + shift} ${y + 5} ${x - 2 + shift} ${y + 3} C${x + shift} ${y + 7} ${x + 7 + shift} ${y + 6} ${x + 8 + shift} ${y} Z`)} fill={PAPER} />)}
          </Own.g>
        </g>
      ))}
      <path d={far.line([[2.5, SILL], [2.5, 88]])} {...line(1.2)} />
      <path d={far.line([[-22, SILL], [-22, 88], [27, 88], [27, SILL]])} {...line(1)} />
      <path d={cam.path([[LEFT - 30, 92, DEEP], [RIGHT + 30, 92, DEEP], [RIGHT + 30, HIGH + 10, 0], [LEFT - 30, HIGH + 10, 0]])} fill="#D5DEE9" />
      <path d={cam.path([[-70, 91.6, -36], [80, 91.6, -36]], true)} {...line(4.6, "#FFF6D8")} />
      <Seat x={-41} z={-42} faces={1} /><Seat x={46} z={-42} faces={-1} />
      {/* rail with loops, two poles from floor to ceiling */}
      <Rod d={cam.path([[-70, 79, -30], [76, 79, -30]], true)} w={1.8} fill={YELLOW} shine="#FFF1BD" o={0.9} />
      {[-12, -3, 6, 15].map((x, i) => {
        const [px, py] = cam.at([x, 78, -30]);
        return (
          <g key={x} transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${loopSwing(t, i).toFixed(2)})`}>
            <path d="M0 0 V8" {...line(2.4)} /><path d="M0 0 V8" {...line(1, "#5B6575")} />
            <path d={LOOP} transform="translate(0 16.4)" {...line(3)} /><path d={LOOP} transform="translate(0 16.4)" {...line(1.3, PAPER)} />
            <circle r="1.7" fill={YELLOW_D} {...edge(0.7)} />
          </g>
        );
      })}
      {[[-17, -20], [19, -14]].map(([x, z]) => (
        <g key={x}>
          <path d={level(SILL).disc(x, z, 3.2, 3.2, 40)} fill="#C3CBD7" {...edge(0.9)} />
          <Rod d={cam.path([[x, SILL + 0.6, z], [x, 100, z]], true)} w={2.4} fill={YELLOW} shine="#FFF1BD" o={1.1} />
        </g>
      ))}
    </>
  );
};

/* ---------------------------------------------------------------- the wall of the train */
const roof = cam.box([LEFT, HIGH, -16], [RIGHT, HIGH + 5, 0]);
const body = cam.box([LEFT, LOW, -16], [RIGHT, HIGH, 0]);
const Skin = () => (
  <>
    <path d={`${wall.rect(LEFT, LOW, RIGHT, HIGH)} ${DOORWAY} ${SIDE_WINDOWS.join(" ")}`} fill="#F4F7FB" fillRule="evenodd" />
    <path d={band(14, 33.2)} fill={BLUE} />
    <path d={band(33, 35.4)} fill="#7FB0FF" />
    <path d={`${band(LOW, 9)} ${wall.rect(-HALF - 0.4, LOW, HALF + 0.4, SILL - 0.3)}`} fill="#4A5363" />
    {[LEFT + 3, -HALF - 3, HALF + 3, RIGHT - 3].map((x) => <path key={x} d={wall.disc(x, 11.6, 0.7, 0.7, 32)} fill="#8D97A7" />)}
    <path d={wall.line([[LEFT + 1, 98.6], [RIGHT - 1, 98.6]])} {...line(0.9, "#C3CCD9")} />
    <path d={wall.rect(LEFT, LOW, RIGHT, HIGH)} {...line(1.6)} />
    <path d={DOORWAY} {...line(2)} />
    {SIDE_WINDOWS.map((d) => <g key={d}><path d={d} fill="#1D2A3C" opacity="0.34" /><path d={d} {...line(2.4)} /></g>)}
    {[-1, 1].map((s) => <path key={s} d={wall.line([[s < 0 ? -58.6 : 33.4, 62], [s < 0 ? -45 : 47, 79]])} {...line(1.6, PAPER)} opacity="0.85" />)}
    {/* signs beside the door: second class and a bicycle */}
    <g transform={cam.sheet([-31.4, 23.6, 0], [1, 0, 0], [0, -1, 0]).lay(0, 0)}><Words size={8} fill={PAPER}>2</Words></g>
    <path d={wall.draw("M-56 19.6 L-53 25.4 H-48 L-51 19.6 Z M-53 25.4 L-51 19.6 M-48 25.4 L-45.4 19.6 M-48 25.4 V27 H-46.4 M-54 26.6 H-51.6")} {...line(0.9, PAPER)} />
    {[-56, -45.4].map((x) => <path key={x} d={wall.disc(x, 19.6, 3, 3, 36)} {...line(0.9, PAPER)} />)}
  </>
);
/** Display over the door, let into the wall. */
const Display = () => (
  <>
    <path d={wall.round(-17, 94, 17, 101.4, 1.4)} fill="#171D28" {...edge(1.5)} />
    <g transform={cam.sheet([0, 95.6, 0], [1, 0, 0], [0, -1, 0]).lay(0, 0)}><Words size={6.6} fill="#FFC23C" spacing={0.5}>Zentrum</Words></g>
  </>
);

/* ---------------------------------------------------------------- leaves, step, platform */
const [W, H] = [HALF + 0.6, HEAD - SILL + 1.4];
const LEAF = roundedPoints(0, 0, W, H, 1.6);
const PANE = roundedPoints(5, 8, W - 6.4, 56, 4.4);
const GLASS = roundedPoints(4.5, 7.5, W - 5.9, 56.5, 4.9);
/** One leaf. `side` -1 = the left one; u runs from its outer edge to the rubber where the two meet. */
const Leaf = ({ side, t }: { side: 1 | -1; t: number }) => {
  const [out, apart] = [leafOut(t), leafApart(t)];
  const z = -1.6 + 4.6 * out;
  const meet = side * apart * (HALF + 1);
  const put: Put = (u, v, w) => [meet + side * (W - u), HEAD + 0.7 - v, z + w];
  const face = (spots: [number, number][]) => cam.path(spots.map(([u, v]) => put(u, v, 1.7)));
  const rect = (u0: number, v0: number, u1: number, v1: number, r: number) => face(roundedPoints(u0, v0, u1, v1, r));
  const [green, red] = [greenAt(t), redAt(t)];
  const glow = red > 0.02 ? tint("#3B4452", "#FF4A40", red) : tint("#3B4452", "#3BE08A", green);
  const press = 0.7 * buttonIn(t);
  const disc = (r: number, w: number) => cam.path(discSpots(W - 6.6, 63, r, r, 40).map(([u, v]) => put(u, v, w)));
  return (
    <>
      <path d={face(GLASS)} fill="#CFE8FB" opacity="0.26" />
      <Plate put={put} outline={side > 0 ? [...LEAF].reverse() : LEAF} hole={side > 0 ? [...PANE].reverse() : PANE} thick={[0, 1.7]} fill={YELLOW} side={YELLOW_D} outer={2.6} inner={1.1} />
      {/* the seal: wide enough to cover the sides of the hole, or a hairline of yellow stays beside the glass */}
      <path d={face(PANE)} {...line(2.2)} />
      <path d={cam.path([[7.4, 36], [13, 22]].map(([u, v]) => put(u, v, 1.7)), true)} {...line(1.5, PAPER)} />
      <path d={cam.path([[8, 46], [16.4, 25]].map(([u, v]) => put(u, v, 1.7)), true)} {...line(1.5, PAPER)} />
      <path d={rect(1.4, H - 12, W - 3.2, H - 3, 1)} fill={YELLOW_D} {...edge(0.8)} />
      {range(3).map((i) => <path key={i} d={cam.path([[3, H - 10 + i * 2.5], [W - 5, H - 10 + i * 2.5]].map(([u, v]) => put(u, v, 1.7)), true)} {...line(0.6, "#A8741A")} />)}
      <path d={rect(W - 1.5, 1.2, W - 0.1, H - 1.2, 0.3)} fill={INK} />
      <path d={rect(W - 4.2, 7, W - 2.5, 56, 0.8)} fill={glow} {...edge(0.7)} />
      {side > 0 && (
        <>
          <path d={disc(4.3, 1.8)} fill="#2B313C" {...edge(1.1)} />
          <path d={disc(3, 2)} {...line(1.3, tint("#566173", "#3BE08A", green))} />
          <path d={disc(1.9 - 0.3 * press, 2.6 - press)} fill={tint("#8D97A7", "#C9F7DD", green)} {...edge(0.7)} />
        </>
      )}
    </>
  );
};
const stage = cam.box([LEFT - 4, STAGE - 13, EDGE], [RIGHT + 4, STAGE, NEAR]);
const top = level(STAGE);
const Platform = () => (
  <>
    <Solid outer={4.6} inner={1.5} sides={[{ d: stage.left, fill: "#A39C90" }, { d: stage.front, fill: "#8C8579" }, { d: stage.top, fill: "#CFC9BD" }]} />
    <path d={top.rect(LEFT - 3.2, EDGE + 1, RIGHT + 3.2, EDGE + 5)} fill={PAPER} />
    {range(16).map((i) => <path key={i} d={top.line([[LEFT + 3 + i * 8, EDGE + 5.8], [LEFT + 3 + i * 8, EDGE + 11.8]])} {...line(0.6, "#A79F92")} />)}
    <path d={top.line([[LEFT - 2, EDGE + 12.4], [RIGHT + 1.6, EDGE + 12.4]])} {...line(0.7, "#A79F92")} />
    {/* slabs with ribs that one feels with a stick */}
    <path d={top.rect(LEFT - 3.1, EDGE + 13.4, RIGHT + 2.4, EDGE + 20.4)} fill="#F2EFE8" />
    {range(4).map((i) => <path key={i} d={top.line([[LEFT - 1.6, EDGE + 14.6 + i * 1.6], [RIGHT + 1.2, EDGE + 14.6 + i * 1.6]])} {...line(0.6, "#B9B2A5")} />)}
    {[EDGE + 28].map((z) => <path key={z} d={top.line([[LEFT - 2, z], [RIGHT + 1.6, z]])} {...line(0.7, "#A79F92")} />)}
    {range(8).map((i) => <path key={i} d={top.line([[LEFT + 4 + i * 16, EDGE + 21], [LEFT + 4 + i * 16, EDGE + 28]])} {...line(0.7, "#A79F92")} />)}
    {range(8).map((i) => <path key={i} d={top.line([[LEFT + 12 + i * 16, EDGE + 28], [LEFT + 12 + i * 16, NEAR - 3.2]])} {...line(0.7, "#A79F92")} />)}
    {range(4).map((i) => <path key={i} d={upright(NEAR).line([[-41 + i * 34, STAGE - 3.6], [-41 + i * 34, STAGE - 10]])} {...line(0.9, "#6F695F")} />)}
    <path d={upright(NEAR).line([[LEFT - 2.4, STAGE - 2.2], [RIGHT + 2.4, STAGE - 2.2]])} {...line(0.9, "#B7B0A3")} />
    {[[-52, 24], [20, 32], [34, 40]].map(([x, z]) => <path key={x} d={top.line([[x, z], [x + 7, z]])} {...line(1.1, "#E6E1D7")} />)}
  </>
);
const Step = ({ t }: { t: number }) => {
  const out = stepOut(t);
  if (out < 0.01) return null;
  const z = 1 + 9.4 * out;
  const tread = cam.box([-HALF + 1, SILL - 1.4, 0], [HALF - 1, SILL + 0.2, z]);
  const sheet = level(SILL + 0.2);
  return (
    <>
      <path d={top.rect(-HALF + 3, EDGE + 1, HALF + 3, z + 1.6)} fill={INK} opacity={out > 0.7 ? 0.2 : 0} />
      <Solid outer={2.6} inner={0.9} sides={[{ d: tread.left, fill: "#8D97A7" }, { d: tread.front, fill: YELLOW_D }, { d: tread.top, fill: "#B9C2CF" }]} />
      <path d={sheet.rect(-HALF + 1.6, Math.max(0.4, z - 2.6), HALF - 1.6, z - 0.5)} fill={YELLOW} />
      {range(11).map((i) => <path key={i} d={sheet.line([[-HALF + 4 + i * 4.3, 0.6], [-HALF + 4 + i * 4.3, Math.max(0.7, z - 3.4)]])} {...line(0.6, "#7E899A")} />)}
    </>
  );
};
/** A rolling case that waits on the platform; it says: somebody arrives or leaves. */
const [CX, CZ] = [50, 34];
const Suitcase = () => {
  const shell = roundedPoints(CX - 8.5, STAGE + 2.4, CX + 8.5, STAGE + 28, 3);
  const face = upright(CZ + 4);
  const solid = cam.silhouette([CZ - 4, CZ + 4].flatMap((z) => shell.map(([x, y]): Vec3 => [x, y, z])));
  const pull = cam.path([[CX - 4, STAGE + 28, CZ - 2], [CX - 4, STAGE + 41, CZ - 2], [CX + 4, STAGE + 41, CZ - 2], [CX + 4, STAGE + 28, CZ - 2]], true);
  return (
    <>
      <path d={top.disc(CX + 3, CZ + 1, 12, 6, 40)} fill={INK} opacity="0.2" />
      <path d={pull} {...line(3.6)} /><path d={pull} {...line(1.5, "#C3CBD7")} />
      {[-6, 6].map((x) => <path key={x} d={face.disc(CX + x, STAGE + 1.8, 1.7, 1.8, 32)} fill="#4A5363" {...edge(1.2)} />)}
      <path d={solid} fill={INK} {...edge(3.4)} /><path d={solid} fill="#FF7A5C" />
      <path d={face.line(shell, false)} fill="#E04A34" {...edge(1.1)} />
      {[-4.4, 0, 4.4].map((x) => <path key={x} d={face.line([[CX + x, STAGE + 6], [CX + x, STAGE + 24.4]])} {...line(1, "#A92E1E")} />)}
      <path d={face.line([[CX - 6.6, STAGE + 7], [CX - 6.6, STAGE + 24]])} {...line(1, "#FFB3A0")} />
      <path d={face.round(CX - 3.4, STAGE + 25.6, CX + 3.4, STAGE + 27.2, 0.6)} fill="#4A5363" {...edge(0.7)} />
    </>
  );
};

/* ---------------------------------------------------------------- all together */
export const SbahndoorObject: Draw = ({ t }) => {
  const [a, b] = [cam.at([0, 50, 0]), cam.at([rollLeft(t), 50, 0])];
  return (
    <g opacity={ease(t, 0, 4)}>
      <g transform={`translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`}>
        <path d={`${body.left} ${body.front} ${roof.left} ${roof.front} ${roof.top}`} fill={INK} {...edge(4.8)} />
        <Own.clipPath id="holes"><path d={`${DOORWAY} ${SIDE_WINDOWS.join(" ")}`} /></Own.clipPath>
        <Own.g clipPath="url(#holes)"><Room t={t} /><path d={cam.path([[HALF, SILL, 0], [HALF, HEAD, 0], [HALF, HEAD, -11], [HALF, SILL, -11]])} fill="#B9C4D3" {...edge(1)} /><path d={level(SILL).rect(-HALF, -11, HALF, 0)} fill={YELLOW} {...edge(0.9)} /></Own.g>
        <path d={body.left} fill="#C9D2DF" {...edge(1.5)} />
        <path d={roof.left} fill="#7E899A" {...edge(1.3)} /><path d={roof.front} fill="#A9B4C4" {...edge(1.3)} /><path d={roof.top} fill="#C9D2DF" {...edge(1.3)} />
        <Skin />
        <Display />
      </g>
      <Platform />
      <g transform={`translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`}>
        <Step t={t} />
        <Leaf side={-1} t={t} /><Leaf side={1} t={t} />
      </g>
      <Suitcase />
    </g>
  );
};
