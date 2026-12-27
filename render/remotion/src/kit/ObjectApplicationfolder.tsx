import type { ReactNode } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { Box, Cast, Cuboid, type Tones, Turned3, type V, type View, add, createView, mixV, range, ringOf, unit } from "./officeSpace";
import { type Uv, gleamAt, leftAt, penAt, rightAt, signedAt } from "./applicationfolderMotion";

/**
 * Application folder in three parts that stands open on a desk: letter, CV, certificates. The sides turn on real hinges, what is on a side is laid on
 * it in millimetres of its own plane. Sources: briefs/applicationfolder.md. x to the right, y away from us, z up from the desk.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const CARD: Tones = { fill: "#2B5FB8", shade: "#1C4184", light: "#4B82DC" };
const LINING: Tones = { fill: "#A9C8F2", shade: "#7E9FCE", light: "#C9DEF9" };
const WOOD: Tones = { fill: "#D9A05F", shade: "#A8713A", light: "#EFC793" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F4F7FB" };
const GOLD: Tones = { fill: "#E5B13A", shade: "#A97A17", light: "#FFE08A" };
const NAVY: Tones = { fill: "#26314A", shade: "#161D2E", light: "#50607F" };
const KRAFT: Tones = { fill: "#E3BC86", shade: "#B98F58", light: "#F1D3A6" };
const PAPER = "#FCFDFF";
const GREY = "#B4BFCE";
const BLUE_INK = "#1F57D6";
const FONT = "Barlow Condensed";
const [W, H, DEEP] = [58, 84, 1.3];
const HINGE_Y = 13;
const MARGIN = 3.4;
const FOOT = -24; // lower edge of the desk

/** A place on a side: `u` to the right and `v` down as one reads it, `near` in front of it. */
type Plane = (u: number, v: number, near?: number) => V;
/** The inside of a side: `from` = its left edge at the foot when one reads it, `u` = its direction. */
const planeOf = (from: V, u: V, out: V): Plane => (a, b, near = 0) => add(add([from[0], from[1], H - b], u, a), out, near);
const Text = ({ view, on, u, v, size, children, colour = INK, anchor = "start" }: { view: View; on: Plane; u: number; v: number; size: number; children: string; colour?: string; anchor?: "start" | "middle" }) => {
  const o = on(u, v, 0.4);
  const along = on(u + 1, v, 0.4);
  return <g transform={view.lay(o, [along[0] - o[0], along[1] - o[1], along[2] - o[2]], [0, 0, -1])}><text textAnchor={anchor} y={size * 0.36} fontFamily={FONT} fontWeight="700" fontSize={size} fill={colour}>{children}</text></g>;
};
const Lines = ({ view, on, rows, w = 1.3, colour = GREY }: { view: View; on: Plane; rows: [number, number, number][]; w?: number; colour?: string }) => <path d={rows.map(([u, v, long]) => view.d([on(u, v, 0.4), on(u + long, v, 0.4)], true)).join(" ")} fill="none" {...line(w, colour)} />;
const rect = (on: Plane, u0: number, v0: number, u1: number, v1: number, near: number) => [on(u0, v0, near), on(u1, v0, near), on(u1, v1, near), on(u0, v1, near)];
const Sheet = ({ view, on, at: [u, v], children }: { view: View; on: Plane; at: Uv; children: (own: Plane) => ReactNode }) => {
  const own: Plane = (a, b, near = 0) => on(u + a, v + b, near + 0.3);
  return (
    <>
      <path d={view.d(rect(on, u + 0.8, v + 1.2, u + 50.4, v + 74.6, 0.1))} fill={INK} opacity={0.16} />
      <path d={view.d(rect(own, 0, 0, 49.4, 72, 0))} fill={PAPER} {...line(1.1)} />
      {children(own)}
    </>
  );
};

/** Slanted slots in the card that hold two corners of a loose sheet. */
const Corners = ({ view, on, at: [u, v] }: { view: View; on: Plane; at: Uv }) => (
  <path d={[[[u - 1.4, v + 73.4], [u + 8.4, v + 73.4], [u + 8.4, v + 71.8], [u + 0.2, v + 63], [u - 1.4, v + 63]], [[u + 50.8, v - 1.4], [u + 41, v - 1.4], [u + 41, v + 0.2], [u + 49.2, v + 9], [u + 50.8, v + 9]]].map((q) => view.d((q as Uv[]).map(([a, b]) => on(a, b, 0.6)))).join(" ")} fill={LINING.light} {...line(1)} />
);

const Letter = ({ view, on, signed }: { view: View; on: Plane; signed: Uv[] }) => (
  <>
    <Lines view={view} on={on} rows={[[5, 6, 15], [5, 9, 11], [34, 6, 10], [5, 16, 14], [5, 19, 17], [5, 22, 10]]} w={1.1} />
    <Text view={view} on={on} u={5} v={30} size={6.6}>Bewerbung</Text>
    <Lines view={view} on={on} rows={[[5, 37, 12], [5, 41, 39], [5, 44.4, 36], [5, 47.8, 38], [5, 51.2, 24], [5, 56, 15]]} />
    {signed.length > 1 && <path d={view.d(signed.map(([a, b]) => on(6 + a, 65 + b, 0.4)), true)} fill="none" {...line(1.2, BLUE_INK)} />}
  </>
);
const Resume = ({ view, on }: { view: View; on: Plane }) => (
  <>
    <path d={view.d(rect(on, 0.7, 0.7, 48.7, 12.6, 0.1))} fill="#DCE8FA" />
    <Text view={view} on={on} u={25} v={6.8} size={8.4} anchor="middle">Lebenslauf</Text>
    {([["Berufserfahrung", 19], ["Ausbildung", 38], ["Sprachen", 55.6]] as [string, number][]).map(([word, v]) => <Text key={word} view={view} on={on} u={8} v={v} size={5} colour={CARD.fill}>{word}</Text>)}
    <path d={[24, 28, 32, 43, 47].map((v) => view.d(ringOf(on(9.4, v, 0.4), [0, 1, 0], 0.8, 32))).join(" ")} fill={CARD.fill} />
    <Lines view={view} on={on} rows={[[13, 24, 31], [13, 28, 26], [13, 32, 29], [13, 43, 30], [13, 47, 22]]} />
    {/* languages: how well, in dots */}
    <Lines view={view} on={on} rows={[[9, 61, 13], [9, 66, 10]]} />
    {[[61, 5], [66, 4]].map(([v, many]) => range(5).map((i) => <path key={`${v}${i}`} d={view.d(ringOf(on(28 + i * 4, v, 0.4), [0, 1, 0], 1.25, 32))} fill={i < many ? "#1FA971" : "#D5DDE8"} />))}
  </>
);
const Certificate = ({ view, on }: { view: View; on: Plane }) => (
  <>
    <path d={view.d(rect(on, 3, 3, 46.4, 69, 0.2))} fill="none" {...line(0.9, GOLD.fill)} />
    <Text view={view} on={on} u={24.7} v={14} size={9} anchor="middle">Zeugnis</Text>
    <Lines view={view} on={on} rows={[[14, 21, 21.4]]} colour={GOLD.fill} />
    <Lines view={view} on={on} rows={[[8, 28, 33], [8, 32, 30], [8, 36, 33], [8, 40, 22], [8, 60, 14]]} />
    {/* seal with ribbon, without any emblem */}
    <path d={[[-3.4, 0], [0.4, 3.8]].map(([a, b]) => view.d([on(35 + a, 54, 0.4), on(35 + b, 54, 0.4), on(35 + b * 1.5, 65.6, 0.4), on(35 + (a + b) * 0.75, 63, 0.4), on(35 + a * 1.5, 65.6, 0.4)])).join(" ")} fill="#D8433B" {...line(0.9)} />
    <path d={view.d(range(48).map((i) => { const q = (i / 48) * 2 * Math.PI; const r = 5.4 + 0.45 * Math.cos(q * 12); return on(35 + Math.cos(q) * r, 53 + Math.sin(q) * r, 0.5); }))} fill={GOLD.fill} {...line(1.1)} />
    <path d={view.d(range(36).map((i) => { const q = (i / 36) * 2 * Math.PI; return on(35 + Math.cos(q) * 3.2, 53 + Math.sin(q) * 3.2, 0.5); }))} fill={GOLD.light} {...line(0.6, GOLD.shade)} />
  </>
);

const Pen = ({ view, tip, to }: { view: View; tip: V; to: V }) => {
  const part = (from: number, shape: [number, number][], tones: Tones) => <Turned3 view={view} foot={add(tip, to, from)} axis={to} shape={shape} tones={tones} n={40} outer={2.4} inner={0.8} />;
  const parts = [
    <g key="tip">{part(0, [[0, 0.4], [4, 1.5]], GOLD)}</g>,
    <g key="grip">{part(4, [[0, 1.9], [9, 2.3]], NAVY)}</g>,
    <g key="ring">{part(13, [[0, 2.5], [1.4, 2.5]], GOLD)}</g>,
    <g key="body">{part(14.4, [[0, 2.4], [18, 2.2], [20.4, 1.5]], CARD)}</g>,
  ];
  return <>{view.depth(add(tip, to, 20)) > view.depth(tip) ? [...parts].reverse() : parts}</>;
};

export const ApplicationfolderObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 5, pitch: 21, far: 820, look: [0, 0, 40], at: [96, 104], zoom: 1.04 });
  const [x0, x1, front, back] = [-79, 86, -62, 27];
  const ground = 189 - Math.max(view.p([x0, front, FOOT])[1], view.p([x1, front, FOOT])[1]);
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const [a, b] = [radians(leftAt(t)), radians(rightAt(t))];
  const [toLeft, toRight]: V[] = [[Math.cos(a), Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0]];
  // a side, from its hinge along `to`; `inside` looks at the middle part when the folder is closed
  const [hingeLeft, hingeRight]: V[] = [[-W / 2, HINGE_Y - 2 * DEEP - 0.4, 0], [W / 2, HINGE_Y - DEEP - 0.2, 0]];
  const insideLeft: V = [-toLeft[1], toLeft[0], 0];
  const insideRight: V = [toRight[1], -toRight[0], 0];
  const side = (hinge: V, to: V, inside: V) => {
    const isInside = view.sees(add(add(hinge, to, W / 2), [0, 0, H / 2]), inside);
    return { isInside, draw: <Cuboid view={view} at={(q, r, s) => add(add([hinge[0], hinge[1], 1 + (s * (H - 1)) / H], to, q), inside, -r)} size={[W, DEEP, H]} tones={isInside ? LINING : CARD} faces={{ c1: CARD.light, a0: CARD.shade, a1: CARD.fill }} outer={3.8} inner={0} /> };
  };
  const [left, right] = [side(hingeLeft, toLeft, insideLeft), side(hingeRight, toRight, insideRight)];
  // as one reads them: the left part from its free edge to the hinge, the others from the hinge
  const onLeft = planeOf(add(hingeLeft, toLeft, W), [-toLeft[0], -toLeft[1], 0], insideLeft);
  const onMiddle = planeOf([-W / 2, HINGE_Y, 0], [1, 0, 0], [0, -1, 0]);
  const onRight = planeOf(hingeRight, toRight, insideRight);
  const onCover = planeOf(add(hingeLeft, insideLeft, -DEEP), toLeft, [-insideLeft[0], -insideLeft[1], 0]);
  const signed = signedAt(t);
  const [signU, signV] = signed[signed.length - 1];
  const spot: Uv = [MARGIN + 1, 7];

  const gleam = gleamAt(t);
  const work = penAt(t);
  const lying = { tip: [16, -57, 2.2] as V, to: unit([1, 0.12, 0]) };
  const writing = { tip: onLeft(spot[0] + 6 + signU, spot[1] + 65 + signV, 0.8), to: unit([0.66, -0.5, 0.56]) };
  const way = mixV(lying.tip, writing.tip, work);
  const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, work)));
  const pen = <Pen view={view} tip={[way[0], way[1] - arc * 5, way[2] + arc * 10]} to={unit(mixV(lying.to, writing.to, work))} />;

  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, front, FOOT]} to={[x1, back, 0]} tones={WOOD} outer={5} inner={1.7} />
      {/* two drawers in the front of the desk */}
      {[[x0 + 5, 1], [6, x1 - 5]].map(([a, b]) => (
        <g key={a}>
          <path d={view.d([[a, front, -5], [b, front, -5], [b, front, FOOT + 4.6], [a, front, FOOT + 4.6]])} fill={WOOD.light} {...line(1.4)} />
          <path d={view.d([[a + 3, front, -7.4], [b - 3, front, -7.4]], true)} fill="none" {...line(1, "#FBE3BF")} />
          <Turned3 view={view} foot={[(a + b) / 2, front, (FOOT - 0.4) / 2]} axis={[0, -1, 0]} shape={[[0, 1.6], [2.4, 3], [4, 2.6]]} tones={GOLD} n={40} outer={1.8} inner={0} />
        </g>
      ))}
      <path d={[[-68, -40, 20], [40, 70, 22], [-14, 10, -38], [30, 70, -42]].map(([x0, x1, y]) => view.d([[x0, y, 0], [x1, y, 0]], true)).join(" ")} fill="none" {...line(1.1, WOOD.fill)} />
      <Cast view={view} points={[[-W / 2, HINGE_Y, 0], [W / 2, HINGE_Y, 0], [W / 2, HINGE_Y, 34], add(hingeRight, toRight, W), add(hingeLeft, toLeft, W)]} opacity={0.16} />

      {/* envelope for it, with its flap; two paper clips */}
      <Box view={view} from={[-69, -54, 0]} to={[-20, -29, 0.8]} tones={KRAFT} outer={3} inner={0.9} />
      <path d={view.d([[-67.6, -30.4, 0.8], [-44.5, -43, 0.8], [-21.4, -30.4, 0.8]], true)} fill="none" {...line(1.1, KRAFT.shade)} />

      {/* middle part with the CV in its clamp */}
      <Box view={view} from={[-W / 2, HINGE_Y, 0.2]} to={[W / 2, HINGE_Y + DEEP, H]} tones={LINING} faces={{ c1: CARD.light, a1: CARD.fill }} outer={3.8} inner={0} />
      <Sheet view={view} on={onMiddle} at={[4.6, 6.4]}>{(on) => <Resume view={view} on={on} />}</Sheet>
      <Box view={view} from={[-W / 2 + 2, HINGE_Y - 1.7, 3.4]} to={[-W / 2 + 6.4, HINGE_Y, H - 4]} tones={STEEL} outer={1.7} inner={0} />
      {gleam > 0 && gleam < 1 && <path d={view.d([[-W / 2 + 4.2, HINGE_Y - 1.8, H - 8 - 60 * gleam], [-W / 2 + 4.2, HINGE_Y - 1.8, H - 22 - 60 * gleam + 6]], true)} fill="none" {...line(2, "#FFFFFF")} opacity={Math.sin(gleam * Math.PI)} />}

      {right.draw}
      {right.isInside && (
        <>
          <Sheet view={view} on={onRight} at={[6.7, 3]}>{() => null}</Sheet>
          <Sheet view={view} on={onRight} at={[spot[0], spot[1]]}>{(on) => <Certificate view={view} on={on} />}</Sheet>
          <Corners view={view} on={onRight} at={spot} />
        </>
      )}
      {left.draw}
      {left.isInside ? (
        <>
          <Sheet view={view} on={onLeft} at={spot}>{(on) => <Letter view={view} on={on} signed={signed} />}</Sheet>
          <Corners view={view} on={onLeft} at={spot} />
        </>
      ) : (
        <>
          <path d={view.d(rect(onCover, 4.4, 4.4, W - 4.4, H - 4.4, 0.1))} fill="none" {...line(1, "#9FC0F5")} />
          <Text view={view} on={onCover} u={W / 2} v={33} size={10.4} colour="#FFFFFF" anchor="middle">Bewerbung</Text>
          <Lines view={view} on={onCover} rows={[[W / 2 - 14, 43, 28], [W / 2 - 9, 48, 18]]} colour="#9FC0F5" />
        </>
      )}
      {pen}
    </g>
  );
};
