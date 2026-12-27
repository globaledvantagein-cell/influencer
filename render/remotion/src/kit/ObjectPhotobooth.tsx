import { useId } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Rod, type Tones, Turned3, type V, createView, flatPath, range, ringOf } from "./officeSpace";
import { Label, Slab, TICK, createPlane, cutTo, groundShift, line } from "./officeParts";
import { arrowAt, curtainAt, doneAt, dropAt, flashAt, hemAt, sheenAt, workAt } from "./photoboothMotion";

/**
 * Photo booth for passport pictures: the machine on the left, seat and curtain on the right. All picture fields stay empty.
 * Sources: briefs/photobooth.md. x to the right, y away from us (0 = front), z up.
 */
const BODY: Tones = { fill: "#1F8E8C", shade: "#14686B", light: "#5CC0B8" };
const CREAM: Tones = { fill: "#FFF3D6", shade: "#E0C896", light: "#FFFBEF" };
const METAL: Tones = { fill: "#C6CFDB", shade: "#8E9AAC", light: "#EFF3F8" };
const DARK: Tones = { fill: "#2C3441", shade: "#1D232D", light: "#4B576A" };
const SEAT: Tones = { fill: "#F2B33D", shade: "#C98418", light: "#FFD980" };
const FLOOR: Tones = { fill: "#D5DAE3", shade: "#A3ADBC", light: "#ECEFF4" };
const [PAPER, RED, FIELD, GREEN, GLOW] = ["#FFFFFF", "#D8342F", "#BBD3EA", "#4FE08A", "#FFF7DC"];
const [W, D, H] = [50, 46, 102];
const DOOR = { x0: 2, x1: 45, z0: 5, z1: 96 };
const SLOT = { x0: -37, x1: -15, z0: 9, z1: 41 }; // the outlet

export const PhotoboothObject: Draw = ({ t }) => {
  const id = useId();
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 29, pitch: 17, far: 760, look: [0, 12, 58], at: [99, 99], zoom: 1.14 });
  const front = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const side = createPlane(view, [W, 0, 0], [0, 1, 0], [0, 0, 1]);
  const sign = createPlane(view, [0, -4, 0], [1, 0, 0], [0, 0, 1]);
  const [closed, flash, hem] = [curtainAt(t), Math.min(1, flashAt(t)), hemAt(t)];
  const drop = dropAt(t);
  const work = workAt(t);
  const done = doneAt(t);
  const lit = (colour: string, much = 0.75) => blend(flash * much, colour, GLOW);

  /* curtain: hangs on its rail, seven folds that get flat when it is drawn */
  const wide = 12 + 30.4 * closed;
  const deep = 2.7 - 1.3 * closed;
  const cloth = (up: number, along: number): V => [DOOR.x1 - 0.4 - wide * (1 - along) - hem * (1 - up) ** 2 * (1 - along * 0.8), 5 + deep * Math.cos(14 * Math.PI * along) * (0.65 + 0.5 * (1 - up)), 37 + 50.6 * up];
  /** Part of ring number `i`, which goes round the rail and through the hem; `from` 0 to 0.5 is its near half. */
  const ringPath = (i: number, from: number, to: number) => {
    const [x] = cloth(1, i / 7);
    return view.d(range(15).map((k): V => { const q = (from + ((to - from) * k) / 14) * 2 * Math.PI - Math.PI / 2; return [x, 5 - Math.cos(q) * 2.3, 89 + Math.sin(q) * 3]; }), true);
  };
  /* strip of four empty pictures: slides down out of its slot */
  const foot = SLOT.z1 - 1 - drop * (SLOT.z1 - 1 - 14.8);
  const strip = { x0: -32.6, x1: -19.4, high: 24.4 };
  const cut = (z: number) => Math.min(z, SLOT.z1 - 1.5); // it lies a little behind the frame
  const outlet = createPlane(view, [0, 1.6, 0], [1, 0, 0], [0, 0, 1]);
  const sheen = sheenAt(t);
  const signFace = [[-W - 1, H + 1], [W + 1, H + 1], [W + 1, H + 17], [-W - 1, H + 17]].map(([x, z]) => view.p(sign.at(x, z, 0.1)));
  const beam = [[-8, H], [6, H], [12, H + 18], [-2, H + 18]].map(([x, z]) => view.p(sign.at(-W - 14 + sheen * (2 * W + 26) + x, z, 0.1)));
  const shine = sheen < 1 ? cutTo(beam, signFace) : [];

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -30, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-60, 62]} y={[-30, 58]} tones={FLOOR} />
      <path d={[-1, 27].map((y) => view.d([[-57, y, 0], [59, y, 0]], true)).concat([-20, 22].map((x) => view.d([[x, -27, 0], [x, 55, 0]], true))).join(" ")} fill="none" {...line(0.9, "#BAC3D0")} />
      <Cast view={view} points={[[-W, 0, 0], [W, 0, 0], [W, D, 0], [-W, D, 0], [W, D, 26], [W, 0, 26]]} opacity={0.2} />
      {/* light that falls out below the curtain */}
      {flash > 0.01 && range(7).map((i) => <path key={i} d={view.d([[DOOR.x0 + 7 - i, 0, 0], [DOOR.x1 - 7 + i, 0, 0], [DOOR.x1 - 4 + i * 1.7, -6 - i * 2, 0], [DOOR.x0 + 4 - i * 1.7, -6 - i * 2, 0]])} fill="#FFE9A0" opacity={0.17 * flash} />)}

      <Box view={view} from={[-W, 0, 0]} to={[W, D, H + 1]} tones={BODY} outer={5} inner={1.7} />
      <path d={front.rect(-W, 0, W, 4.6)} fill={DARK.fill} {...line(1.3)} />
      <path d={side.rect(0, 0, D, 4.6)} fill={DARK.shade} {...line(1.3)} />

      {/* side: camera and a sheet of empty pictures on a lit poster */}
      <path d={side.round(6.5, 13, 39.5, 92, 2.6)} fill={CREAM.shade} {...line(1.7)} />
      <path d={side.round(8.3, 15, 37.7, 90, 1.6)} fill={CREAM.fill} />
      <path d={side.path([[16.4, 79.4], [18.4, 84], [27.6, 84], [29.6, 79.4]])} fill={DARK.fill} {...line(1.4)} />
      <path d={side.round(11.4, 60, 34.6, 79.6, 2.6)} fill={RED} {...line(1.6)} />
      <path d={side.circle(23, 69.6, 7.4)} fill={PAPER} {...line(1.5)} />
      <path d={side.circle(23, 69.6, 4.9)} fill="#25527A" {...line(1.2)} />
      <path d={side.circle(21.4, 71.6, 1.5)} fill="#A9D8F7" />
      <path d={side.circle(31.6, 76.4, 1.1)} fill="#FFD980" />
      <path d={side.round(11.4, 19, 34.6, 54, 1.2)} fill={PAPER} {...line(1.4)} />
      <path d={[0, 1].flatMap((i) => [0, 1, 2].map((k) => side.rect(13.8 + i * 10.6, 21.6 + k * 10.8, 21.6 + i * 10.6, 29.8 + k * 10.8))).join(" ")} fill={FIELD} />
      {/* broken lines for the scissors */}
      <path d={side.lines([...range(8).map((i): [number, number, number, number] => [23, 21.6 + i * 4.1, 23, 23.6 + i * 4.1]), ...[31.1, 41.9].flatMap((z) => range(5).map((i): [number, number, number, number] => [13.8 + i * 4, z, 15.8 + i * 4, z]))])} fill="none" {...line(0.55, "#8C97A8")} />

      {/* cabin: everything inside is cut at the door frame */}
      <clipPath id={id}><path d={front.rect(DOOR.x0, DOOR.z0, DOOR.x1, DOOR.z1)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={view.d([[2, 43, 3], [48, 43, 3], [48, 43, 99], [2, 43, 99]])} fill={lit("#E8703A", 0.55)} />
        <path d={range(7).map((i) => view.d([[8 + i * 6, 43, 4], [8 + i * 6, 43, 99]], true)).join(" ")} fill="none" {...line(1, lit("#C4541F", 0.4))} />
        <path d={view.d([[2, 0, 5], [48, 0, 5], [48, 43, 5], [2, 43, 5]])} fill={lit("#6B4331", 0.5)} {...line(1.2)} />
        <path d={view.d([[2, 0, 3], [2, 43, 3], [2, 43, 99], [2, 0, 99]])} fill={lit("#C9D3DF", 0.6)} {...line(1.4)} />
        {/* wall of the machine: light panels, camera behind dark glass, screen */}
        {[[5, 13], [30, 38]].map(([a, b]) => <path key={a} d={view.d([[2, a, 44], [2, b, 44], [2, b, 88], [2, a, 88]])} fill={blend(0.35 + 0.65 * flash, "#EFE2BC", "#FFFFFF")} {...line(1.1)} />)}
        <path d={view.d([[2, 16, 60], [2, 27, 60], [2, 27, 84], [2, 16, 84]])} fill="#1D2A3A" {...line(1.1)} />
        <path d={view.d(ringOf([2, 21.5, 74], [1, 0, 0], 3.6, 32))} fill="#3C5C7D" {...line(0.9)} />
        <path d={view.d([[2, 16, 45], [2, 27, 45], [2, 27, 56], [2, 16, 56]])} fill="#6CC8FF" {...line(1)} />
        {/* stool */}
        <path d={view.d(ringOf([27, 21, 5], [0, 0, 1], 9.6, 40))} fill={INK} opacity={0.22} />
        <Turned3 view={view} foot={[26, 21, 5]} shape={[[0, 8], [1.4, 8], [2.4, 3], [3.6, 1.7]]} tones={METAL} outer={2.4} inner={0.8} />
        <Rod view={view} from={[26, 21, 8.8]} to={[26, 21, 25]} r={1.7} tones={METAL} outer={2.2} inner={0} />
        <path d={range(6).map((i) => view.d([[25, 19.4, 15 + i * 1.6], [26.6, 19.4, 15.4 + i * 1.6]], true)).join(" ")} fill="none" {...line(0.6, METAL.shade)} />
        <Turned3 view={view} foot={[26, 21, 24.6]} shape={[[0, 8.6], [0.8, 9.6], [3.6, 9.6], [4.6, 8.4]]} tones={SEAT} crease={60} outer={2.6} inner={0.9} />
        {/* rail, curtain */}
        {range(8).map((i) => <path key={i} d={ringPath(i, 0.5, 1)} fill="none" {...line(1.9)} />)}
        <Rod view={view} from={[1, 5, 90.6]} to={[47, 5, 90.6]} r={0.95} tones={METAL} outer={1.8} inner={0.5} />
        <path d={view.d([...range(85).map((i) => cloth(1, i / 84)), ...range(85).map((i) => cloth(0, 1 - i / 84))])} fill={INK} {...line(2.2)} />
        {range(84).map((i) => {
          const bright = 0.5 - 0.5 * Math.cos(14 * Math.PI * ((i + 0.5) / 84) + 0.9); // the sides of the folds that look to the left are in the light
          const colour = lit(blend(bright, "#6B3FAE", "#A678E6"), 0.75 * Math.exp(-(((i - 40) / 24) ** 2)));
          return <path key={i} d={view.d([cloth(1, i / 84), cloth(1, (i + 1) / 84), ...range(5).map((k) => cloth(0.8 - k * 0.2, (i + 1) / 84)), ...range(5).map((k) => cloth(k * 0.2, i / 84))])} fill={colour} {...line(0.6, colour)} />;
        })}
        {range(8).map((i) => <g key={i} fill="none"><path d={ringPath(i, 0, 0.5)} {...line(1.9)} /><path d={ringPath(i, 0, 0.5)} {...line(0.9, METAL.light)} /></g>)}
      </g>
      <path d={front.rect(DOOR.x0, DOOR.z0, DOOR.x1, DOOR.z1)} fill="none" {...line(2.6)} />

      {/* machine half: lit panel with camera and strip, screen, coins, outlet */}
      <path d={front.round(-45, 67, -7, 96, 2)} fill={CREAM.fill} {...line(1.8)} />
      <path d={front.path([[-37.6, 85], [-36, 88.6], [-29.6, 88.6], [-28, 85]])} fill={DARK.fill} {...line(1.1)} />
      <path d={front.round(-42, 72.4, -23.6, 85.4, 2)} fill={RED} {...line(1.4)} />
      <path d={front.circle(-32.8, 78.7, 4.9)} fill={PAPER} {...line(1.2)} />
      <path d={front.circle(-32.8, 78.7, 3)} fill="#25527A" />
      <path d={front.rect(-19.6, 69.6, -10.6, 93.4)} fill={PAPER} {...line(1.2)} />
      <path d={range(4).map((i) => front.rect(-18.2, 70.9 + i * 5.65, -12, 75.2 + i * 5.65)).join(" ")} fill={FIELD} />
      {/* screen: the bar runs while the machine works, then a tick */}
      <path d={front.round(-45, 47.4, -25.4, 62.4, 1.4)} fill="#12324A" {...line(1.6)} />
      {done < 0.5 && <path d={front.lines([[-41, 54.9, -29.4, 54.9]])} fill="none" {...line(2.4, "#2F587A")} opacity={1 - 2 * done} />}
      {done < 0.5 && work > 0.01 && <path d={front.lines([[-41, 54.9, -41 + 11.6 * work, 54.9]])} fill="none" {...line(2.4, "#6CC8FF")} opacity={1 - 2 * done} />}
      {done > 0.5 && <path d={front.path(TICK.map(([x, y]) => [-35.2 + x * 7, 54.6 + y * 7]), true)} fill="none" {...line(2.6, GREEN)} opacity={2 * done - 1} />}
      <path d={front.round(-21.6, 47.4, -7, 62.4, 1.4)} fill={METAL.fill} {...line(1.6)} />
      <path d={front.lines([[-17.6, 52, -17.6, 58]])} fill="none" {...line(2)} />
      <path d={front.circle(-11.6, 57.4, 1.9)} fill={GREEN} {...line(1)} />
      <path d={front.circle(-11.6, 52, 1.9)} fill={RED} {...line(1)} />
      {/* outlet */}
      <path d={front.round(SLOT.x0 - 2.6, SLOT.z0 - 2.6, SLOT.x1 + 2.6, SLOT.z1 + 2.4, 2.4)} fill={METAL.fill} {...line(1.8)} />
      <path d={front.rect(SLOT.x0, SLOT.z0, SLOT.x1, SLOT.z1)} fill={DARK.shade} {...line(1.3)} />
      <path d={front.path([[SLOT.x0, SLOT.z0], [SLOT.x0 + 3, SLOT.z0 + 3], [SLOT.x0 + 3, SLOT.z1], [SLOT.x0, SLOT.z1]])} fill={DARK.light} />
      {foot < SLOT.z1 - 2 && (
        <>
          <path d={outlet.rect(strip.x0 + 1.4, foot - 0.6, strip.x1 + 1.6, cut(foot + strip.high))} fill="#0E1218" />
          <path d={outlet.rect(strip.x0, foot, strip.x1, cut(foot + strip.high))} fill={PAPER} {...line(1.1)} />
          <path d={range(4).filter((i) => foot + 1.4 + i * 5.7 < SLOT.z1 - 1.7).map((i) => outlet.rect(strip.x0 + 1.7, foot + 1.4 + i * 5.7, strip.x1 - 1.7, cut(foot + 6 + i * 5.7))).join(" ")} fill={FIELD} />
        </>
      )}
      <path d={front.lines([[SLOT.x0, SLOT.z1, SLOT.x1, SLOT.z1]])} fill="none" {...line(1.3)} />
      <Box view={view} from={[SLOT.x0 - 2.6, -5, SLOT.z0 - 2.6]} to={[SLOT.x1 + 2.6, 0, SLOT.z0 + 5.6]} tones={METAL} outer={2.4} inner={0.9} />
      <path d={createPlane(view, [0, -5, 0], [1, 0, 0], [0, 0, 1]).path([[-28.6, 12.2], [-26, 9.4], [-23.4, 12.2]], true)} fill="none" {...line(1.7, blend(done * (0.35 + 0.65 * arrowAt(t)), "#8E9AAC", "#1F9D55"))} />

      {/* sign */}
      <Box view={view} from={[-W - 2, -4, H]} to={[W + 2, D + 2, H + 18]} tones={CREAM} outer={5} inner={1.8} />
      {shine.length > 2 && <path d={flatPath(shine)} fill="#FFFFFF" opacity={0.75} />}
      <path d={sign.rect(-W + 1, H + 2.6, W - 1, H + 15.4)} fill="none" {...line(1.3, RED)} />
      <Label on={sign} x={2.4} y={H + 9} size={13.4} fill={RED} weight={800} spacing={1.4}>FOTOAUTOMAT</Label>
    </g>
  );
};
