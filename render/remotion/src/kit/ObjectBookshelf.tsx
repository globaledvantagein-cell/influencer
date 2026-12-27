import React from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cuboid, Loft, Rod, type Tones, Turned3, type V, type View, createView, range, ringOf } from "./officeSpace";
import { chainAt, globeAt, ladderAt, lightAt, slidesAt, swingAt } from "./bookshelfMotion";

/**
 * Library shelf: cupboard below, open boards above, a ladder on a rail, a globe, a reading lamp. Books of no real title or author, writing on the
 * spines from the bottom to the top as in Germany. Sources: briefs/bookshelf.md. x to the right, y away from us (0 = back of the shelf), z up.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const WOOD: Tones = { fill: "#A9673A", shade: "#7A4522", light: "#C98A57" };
const DEEP: Tones = { fill: "#5E3219", shade: "#4A2613", light: "#7A4522" };
const OAK: Tones = { fill: "#E0AC6C", shade: "#B47F41", light: "#F2C88F" };
const FLOOR: Tones = { fill: "#D9C6A5", shade: "#A8916A", light: "#E9DAC0" };
const BRASS: Tones = { fill: "#E2B23C", shade: "#A67A1C", light: "#FBE08A" };
const GRAIN = "#8E5430";
const PAGES = "#F6E9CC";

const HALF = 62; // half width of the shelf
const FRONT = -25; // front edge of the boards
const TABLE = 33; // upper side of the cupboard
const BOARDS = [72, 105, 138]; // upper sides of the boards
const THICK = 3.4;

/* ---------------------------------------------------------------- books */
type Book = { w: number; h: number; colour: string; text?: string; bands?: boolean; ink?: string };
const C = { red: "#D23B34", blue: "#2F6FDB", green: "#2B8F63", yellow: "#F2B33D", teal: "#2FA5A0", navy: "#2B3E73", plum: "#8A4A9E", sand: "#E7D3AE", orange: "#EC7A35" };
const CREAM = "#FFF3D6";
// where the ladder comes to rest (the first four of a row) stand books without words, so that no word is cut
const MIDDLE: Book[] = [
  { w: 11, h: 25.4, colour: C.navy, bands: true }, { w: 6, h: 19, colour: C.sand, bands: true, ink: GRAIN }, { w: 8, h: 22, colour: C.plum, bands: true }, { w: 7.6, h: 24, colour: C.teal, bands: true },
  { w: 8, h: 23, colour: C.red, text: "Deutsch B1" }, { w: 8, h: 23, colour: C.orange, text: "Deutsch B2" }, { w: 12, h: 25.4, colour: C.yellow, text: "Wörterbuch", ink: INK }, { w: 9, h: 24, colour: C.green, text: "Grammatik" },
  { w: 10, h: 25, colour: C.blue, text: "Arbeitsrecht" }, { w: 9, h: 24.6, colour: C.red, text: "Steuern" }, { w: 7, h: 22, colour: C.sand, text: "Kochen", ink: INK },
];
const UPPER: Book[] = [
  { w: 9, h: 24, colour: C.teal, bands: true }, { w: 7, h: 20, colour: C.yellow, bands: true, ink: INK }, { w: 12, h: 25.4, colour: C.green, bands: true }, { w: 7, h: 22, colour: C.red, bands: true },
  { w: 9, h: 25, colour: C.plum, text: "Chemie" }, { w: 8, h: 22, colour: C.blue, text: "Physik" }, { w: 6, h: 19, colour: C.orange, bands: true }, { w: 11, h: 25.4, colour: C.navy, text: "Mathematik" },
  { w: 8, h: 23, colour: C.orange, text: "Statistik" }, { w: 9, h: 24.4, colour: C.sand, text: "Technik", ink: INK }, { w: 7, h: 21, colour: C.green, bands: true },
];
const tonesOf = (colour: string): Tones => ({ fill: colour, shade: blend(0.34, colour, "#101522"), light: colour });
const BookBody = ({ view, book, place }: { view: View; book: Book; place: (a: number, b: number, c: number) => V }) => {
  const { w, h, colour, text, bands, ink = CREAM } = book;
  const deep = 17;
  /** Writing as large as the spine allows, with air at both ends. */
  const size = Math.min(w > 10 ? 6.2 : 5.3, (h - (bands ? 11 : 4.4)) / ((text?.length ?? 1) * 0.45));
  const strip = (z: number) => view.d([place(0.9, -0.05, z), place(w - 0.9, -0.05, z)], true);
  return (
    <>
      <Cuboid view={view} at={place} size={[w, deep, h]} tones={tonesOf(colour)} faces={{ c1: PAGES }} outer={2.8} inner={0.9} />
      {/* cover boards seen from above, the paper lies a little lower between them */}
      <path d={`${view.d([place(1.1, 1.2, h), place(1.1, deep - 1, h)], true)} ${view.d([place(w - 1.1, 1.2, h), place(w - 1.1, deep - 1, h)], true)}`} fill="none" {...line(0.6, "#B99D68")} />
      {bands && <path d={[2.6, 4.4, h - 4.4, h - 2.6].map(strip).join(" ")} fill="none" {...line(0.8, ink === CREAM ? "#F4CF73" : ink)} strokeLinecap="butt" />}
      {text && <g transform={view.lay(place(w / 2, -0.05, h / 2), alongOf(place, 0, 1), alongOf(place, 1, 0))}><text textAnchor="middle" y={size * 0.35} fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={ink}>{text}</text></g>}
      {!text && !bands && <path d={strip(h / 2)} fill="none" {...line(1.4, ink)} />}
    </>
  );
};
/** Direction on the spine of a book that may lean: `a` across it, `c` up. */
const alongOf = (place: (a: number, b: number, c: number) => V, a: number, c: number): V => { const [o, q] = [place(0, 0, 0), place(a, 0, c)]; return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
const Row = ({ view, books, z, moving, out }: { view: View; books: Book[]; z: number; moving: number; out: number }) => {
  const starts = books.reduce<number[]>((sum, b) => [...sum, sum[sum.length - 1] + b.w + 0.5], [-HALF + 4.4]);
  const last = books.length - 1;
  const lean = 0.235; // the last book leans on its neighbour
  return (
    <>
      {books.map((book, i) => {
        const y = FRONT + 3 + (i * 7 % 5) * 0.35 - (i === moving ? out * 15 : 0);
        const place = i === last
          // it stands on its lower left edge and its upper left edge touches the neighbour
          ? (a: number, b: number, c: number): V => [starts[i] + book.h * Math.sin(lean) + a * Math.cos(lean) - c * Math.sin(lean), y + b, z + a * Math.sin(lean) + c * Math.cos(lean)]
          : (a: number, b: number, c: number): V => [starts[i] + a, y + b, z + c];
        return <BookBody key={i} view={view} book={book} place={place} />;
      })}
    </>
  );
};

/* ---------------------------------------------------------------- globe and lamp on the cupboard */
const LANDS = [[10, 20, 26, 15], [48, 40, 20, 12], [-22, 25, 13, 22], [34, 105, 32, 18], [58, 90, 40, 10], [-25, 135, 15, 10], [46, 255, 24, 15], [16, 268, 10, 8], [-14, 300, 14, 22], [70, 320, 14, 8]]; // latitude, longitude, half width, half height
const Globe = ({ view, at, t }: { view: View; at: V; t: number }) => {
  const r = 10.4;
  const o: V = [at[0], at[1], at[2] + 19];
  const tilt = (23.5 * Math.PI) / 180;
  const axis: V = [Math.sin(tilt), 0, Math.cos(tilt)];
  const [x, y] = view.p(o);
  const R = r * view.sizeAt(o);
  const point = (lat: number, lon: number): V => {
    const [a, b] = [(lat * Math.PI) / 180, ((lon + globeAt(t)) * Math.PI) / 180];
    const [u, v, w] = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
    return [o[0] + r * (u * Math.cos(tilt) + w * Math.sin(tilt)), o[1] + r * v, o[2] + r * (w * Math.cos(tilt) - u * Math.sin(tilt))];
  };
  /** A point on the far side is moved to the rim, so that a land disappears round the edge. */
  const seen = (q: V): { p: [number, number]; isNear: boolean } => {
    const p = view.p(q);
    const isNear = view.depth(q) < view.depth(o);
    const d = Math.hypot(p[0] - x, p[1] - y) || 1;
    const rim = R - 0.8;
    return { isNear, p: isNear && d < rim ? p : [x + ((p[0] - x) / d) * rim, y + ((p[1] - y) / d) * rim] };
  };
  const lands = LANDS.map(([lat, lon, wide, high]) => range(28).map((i) => { const q = (i / 28) * 2 * Math.PI; const wave = 1 + 0.16 * Math.sin(q * 3 + lat) + 0.1 * Math.sin(q * 5 + lon); return seen(point(lat + Math.sin(q) * high * wave, lon + Math.cos(q) * wide * wave)); })).filter((list) => list.filter((q) => q.isNear).length > 5);
  const arc = range(25).map((i): V => { const q = tilt + Math.PI / 2 - (i / 24) * Math.PI; return [o[0] + Math.cos(q) * (r + 2.2), o[1], o[2] + Math.sin(q) * (r + 2.2)]; });
  const pole = (s: number): V => [o[0] + axis[0] * s, o[1], o[2] + axis[2] * s];
  return (
    <>
      <Turned3 view={view} foot={at} shape={[[0, 7.4], [1.6, 7], [2.6, 2.4], [6, 1.5]]} tones={OAK} outer={2.8} inner={0.9} />
      <path d={`${view.d([pole(-r - 2.4), pole(-r)], true)} ${view.d([pole(r), pole(r + 2.4)], true)}`} fill="none" {...line(2.6)} />
      <circle cx={x} cy={y} r={R} fill="#4AA3E0" />
      <path d={lands.map((list) => `M${list.map((q) => q.p.map((n) => n.toFixed(2)).join(" ")).join(" L")} Z`).join(" ")} fill="#57B56B" {...line(0.6, "#2C7A45")} />
      <path d={`M${(x + R * 0.42).toFixed(2)} ${(y - R * 0.86).toFixed(2)} A${R.toFixed(2)} ${R.toFixed(2)} 0 0 1 ${(x - R * 0.5).toFixed(2)} ${(y + R * 0.83).toFixed(2)} A${(R * 1.15).toFixed(2)} ${(R * 1.15).toFixed(2)} 0 0 0 ${(x + R * 0.42).toFixed(2)} ${(y - R * 0.86).toFixed(2)} Z`} fill="#0E2A4A" opacity={0.24} />
      <path d={`M${(x - R * 0.62).toFixed(2)} ${(y - R * 0.3).toFixed(2)} A${(R * 0.7).toFixed(2)} ${(R * 0.7).toFixed(2)} 0 0 1 ${(x - R * 0.24).toFixed(2)} ${(y - R * 0.66).toFixed(2)}`} fill="none" {...line(1.3, "#D6EFFF")} />
      <circle cx={x} cy={y} r={R} fill="none" {...line(1.9)} />
      <path d={view.d(arc, true)} fill="none" {...line(3.4)} />
      <path d={view.d(arc, true)} fill="none" {...line(1.4, BRASS.fill)} />
    </>
  );
};
const Lamp = ({ view, at, t }: { view: View; at: V; t: number }) => {
  const light = lightAt(t);
  const top = at[2] + 21;
  const wide = 13;
  const shade = [-wide, -wide + 1.5, wide - 1.5, wide].map((x, i) => range(17).map((k): V => { const q = (k / 16) * Math.PI; const r = i === 0 || i === 3 ? 5.6 : 6.6; return [at[0] + x, at[1] - Math.cos(q) * r, top + Math.sin(q) * r * 1.05]; }));
  const swing = swingAt(t);
  const drop = 8 + 2.6 * chainAt(t);
  const chain = range(7).map((i): V => { const k = i / 6; return [at[0] + 7 + Math.sin(swing * k) * drop * k, at[1] - 3, top - 0.4 - Math.cos(swing * k) * drop * k]; });
  const green: Tones = { fill: blend(light, "#1F8A5B", "#39C489"), shade: blend(light, "#14593B", "#1F9A66"), light: blend(light, "#55B98A", "#A5F2CD") };
  return (
    <>
      <Turned3 view={view} foot={at} shape={[[0, 8], [1.6, 7.8], [2.6, 5], [3.6, 2], [4.4, 1.4]]} tones={BRASS} outer={2.8} inner={0.8} />
      <Rod view={view} from={[at[0], at[1], at[2] + 4]} to={[at[0], at[1], top]} r={1.1} tones={BRASS} outer={2.6} inner={0} />
      {light > 0 && <path d={view.d([[at[0] - wide + 2, at[1] - 4, top - 0.4], [at[0] + wide - 2, at[1] - 4, top - 0.4], [at[0] + wide - 2, at[1] + 4, top - 0.4], [at[0] - wide + 2, at[1] + 4, top - 0.4]])} fill="#FFF6C9" {...line(2.4, "#FFF6C9")} opacity={light} />}
      <path d={view.d(chain, true)} fill="none" {...line(1.5)} />
      <path d={view.d(chain, true)} fill="none" {...line(0.8, BRASS.light)} strokeDasharray="0.1 1.4" />
      <circle cx={view.p(chain[6])[0]} cy={view.p(chain[6])[1]} r={1.2} fill={BRASS.fill} {...line(0.8)} />
      <Loft view={view} rings={shade} tones={green} outer={3} inner={0.8} crease={40} />
      <path d={view.d(range(9).map((i): V => [at[0] - 9 + i * 2.2, at[1] - 4.6, top + 5]), true)} fill="none" {...line(1.1, "#D9FBEA")} />
    </>
  );
};

/* ---------------------------------------------------------------- ladder */
const Ladder = ({ view, x }: { view: View; x: number }) => {
  const [foot, head] = [[-60, 3.4], [-32, 135]]; // y, z
  const side = (k: number) => [foot[0] + (head[0] - foot[0]) * k, foot[1] + (head[1] - foot[1]) * k];
  const stile = (s: number) => <Cuboid view={view} at={(a, b, c) => { const [y, z] = side(c / 100); return [x + s * 10.5 - 1.3 + a, y + b - 2.2, z]; }} size={[2.6, 4.4, 100]} tones={OAK} outer={3} inner={0.9} />;
  const wheel = (s: number) => {
    const turn = -x / 3;
    const o: V = [x + s * 10.5, foot[0] - 2.8, 3];
    return (
      <React.Fragment key={s}>
        <Turned3 view={view} foot={[o[0], o[1] + 3, o[2]]} axis={[0, -1, 0]} shape={[[0, 3], [2.6, 3]]} n={40} tones={{ fill: "#4A5362", shade: "#2E343F", light: "#6C7789" }} outer={2.4} inner={0.8} />
        <path d={[0, 1, 2].map((k) => { const q = turn + (k * Math.PI) / 3; return view.d([[o[0] - Math.cos(q) * 1.9, o[1] + 0.3, o[2] - Math.sin(q) * 1.9], [o[0] + Math.cos(q) * 1.9, o[1] + 0.3, o[2] + Math.sin(q) * 1.9]], true); }).join(" ")} fill="none" {...line(0.7, "#C6CED9")} />
      </React.Fragment>
    );
  };
  return (
    <>
      {stile(-1)}
      {range(8).map((i) => { const [y, z] = side(0.09 + i * 0.112); return <Box key={i} view={view} from={[x - 9.4, y - 3, z]} to={[x + 9.4, y + 2.6, z + 2]} tones={OAK} outer={2.6} inner={0.8} />; })}
      {stile(1)}
      {/* brass hooks: from the stiles up in front of the rail and back over it */}
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Box view={view} from={[x + s * 10.5 - 1.7, -33, 128]} to={[x + s * 10.5 + 1.7, -31, 143]} tones={BRASS} outer={2.6} inner={0.8} />
          <Box view={view} from={[x + s * 10.5 - 1.7, -33, 143]} to={[x + s * 10.5 + 1.7, -27, 145]} tones={BRASS} outer={2.6} inner={0.8} />
          <circle cx={view.p([x + s * 10.5, -33.1, 131])[0]} cy={view.p([x + s * 10.5, -33.1, 131])[1]} r={0.75} fill={INK} />
        </React.Fragment>
      ))}
      {[-1, 1].map(wheel)}
    </>
  );
};

export const BookshelfObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 15, pitch: 13, far: 900, look: [0, -20, 70], at: [99, 104], zoom: 1.1 });
  const floor = [-74, 74].map((x) => view.p([x, -70, -4])[1]);
  const ground = 189 - Math.max(...floor);
  const { first, second } = slidesAt(t);
  const light = lightAt(t);
  const board = (z: number, key: number) => <Box key={key} view={view} from={[-HALF + 2, FRONT, z - THICK]} to={[HALF - 2, 0, z]} tones={WOOD} outer={3} inner={1.2} />;
  const wall = (z0: number, z1: number) => view.d([[-HALF + 3.6, -0.5, z0], [HALF - 3, -0.5, z0], [HALF - 3, -0.5, z1], [-HALF + 3.6, -0.5, z1]]);
  const door = (x: number, w: number, knob: number) => {
    const face = (inset: number) => view.d([[x + inset, -37.2, 7 + inset], [x + w - inset, -37.2, 7 + inset], [x + w - inset, -37.2, 28 - inset], [x + inset, -37.2, 28 - inset]]);
    return (
      <React.Fragment key={x}>
        <path d={face(0)} fill={WOOD.light} {...line(1.5)} />
        <path d={face(4)} fill={WOOD.fill} {...line(1, GRAIN)} />
        <path d={view.d([[x + 8, -37.3, 15], [x + w - 9, -37.3, 15]], true)} fill="none" {...line(0.8, GRAIN)} />
        <path d={view.d([[x + 6, -37.3, 20], [x + w - 12, -37.3, 20]], true)} fill="none" {...line(0.8, GRAIN)} />
        <Turned3 view={view} foot={[x + knob, -37, 18]} axis={[0, -1, 0]} shape={[[0, 1.6], [1.4, 1.9], [2.6, 1.3]]} n={40} tones={BRASS} outer={1.8} inner={0} crease={80} />
      </React.Fragment>
    );
  };
  const ladder = ladderAt(t);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[-74, -70, -4]} to={[74, 5, 0]} tones={FLOOR} outer={4.6} inner={1.6} />
      <path d={[-56, -42].map((y) => view.d([[-73, y, 0], [73, y, 0]], true)).concat([[-30, -70, -56], [38, -70, -56], [2, -56, -42], [60, -56, -42]].map(([x, a, b]) => view.d([[x, a, 0], [x, b, 0]], true))).join(" ")} fill="none" {...line(0.8, "#BDA67C")} />

      {/* carcass: back, left side, right side seen from outside */}
      <Box view={view} from={[-HALF, FRONT, TABLE]} to={[HALF, 0, BOARDS[2]]} tones={DEEP} outer={4.6} inner={1.4} faces={{ a1: WOOD.shade, b0: DEEP.fill }} />
      <path d={wall(TABLE, BOARDS[2])} fill={DEEP.fill} />
      <path d={range(9).map((i) => view.d([[-48 + i * 12, -0.4, TABLE], [-48 + i * 12, -0.4, BOARDS[2]]], true)).join(" ")} fill="none" {...line(0.7, DEEP.shade)} />
      <path d={view.d([[-HALF + 3, FRONT, TABLE], [-HALF + 3, 0, TABLE], [-HALF + 3, 0, BOARDS[2]], [-HALF + 3, FRONT, BOARDS[2]]])} fill={DEEP.light} {...line(1)} />

      {/* cupboard with four doors */}
      <Box view={view} from={[-HALF + 2, -34, 0]} to={[HALF - 2, 0, 5]} tones={DEEP} outer={3.4} inner={1} />
      <Box view={view} from={[-HALF, -37, 5]} to={[HALF, 0, TABLE - 3]} tones={WOOD} outer={4.4} inner={1.5} />
      {[[-59, 28.5, 25], [-29.5, 28.5, 3.5], [1, 28.5, 25], [30.5, 28.5, 3.5]].map(([x, w, knob]) => door(x, w, knob))}
      <Box view={view} from={[-HALF - 1.5, -39, TABLE - 3]} to={[HALF + 1.5, 0, TABLE]} tones={WOOD} outer={3.6} inner={1.3} />
      <path d={view.d([[-HALF + 2, -26, TABLE], [HALF - 2, -26, TABLE], [HALF - 2, -0.5, TABLE], [-HALF + 2, -0.5, TABLE]])} fill={DEEP.shade} opacity={0.35 - 0.2 * light} />

      {/* light of the lamp on wall and table */}
      {light > 0 && (
        <g opacity={light}>
          <path d={view.d([[15, -0.4, TABLE + 21], [47, -0.4, TABLE + 21], [58, -0.4, TABLE], [4, -0.4, TABLE]])} fill="#E9A24E" opacity={0.5} />
          <path d={view.d([[20, -0.4, TABLE + 21], [42, -0.4, TABLE + 21], [50, -0.4, TABLE], [12, -0.4, TABLE]])} fill="#FFD98A" opacity={0.55} />
          <path d={view.d(ringOf([31, -18, TABLE], [0, 0, 1], [28, 14], 48))} fill="#FFE7AE" opacity={0.75} />
        </g>
      )}
      {/* on the table: books that lie, globe, lamp */}
      {[{ z: 0, w: 27, h: 4.6, x: -55, y: -26, colour: C.blue }, { z: 4.6, w: 24, h: 4, x: -53, y: -25, colour: C.sand }, { z: 8.6, w: 25, h: 5, x: -54.6, y: -25.6, colour: C.red }].map((q) => (
        <React.Fragment key={q.z}>
          <Box view={view} from={[q.x, q.y, TABLE + q.z]} to={[q.x + q.w, q.y + 18, TABLE + q.z + q.h]} tones={{ ...tonesOf(q.colour), light: blend(0.2, q.colour, "#FFFFFF") }} faces={{ a1: PAGES }} outer={2.8} inner={0.9} />
          <path d={[3, 5].map((a) => view.d([[q.x + a, q.y - 0.1, TABLE + q.z + 0.8], [q.x + a, q.y - 0.1, TABLE + q.z + q.h - 0.8]], true)).join(" ")} fill="none" {...line(0.9, q.colour === C.sand ? GRAIN : "#F4CF73")} strokeLinecap="butt" />
        </React.Fragment>
      ))}
      <Globe view={view} at={[-8, -18, TABLE]} t={t} />
      <Lamp view={view} at={[31, -17, TABLE]} t={t} />

      {/* rows of books, from the lower board to the upper one, so that a book that comes out hangs in front of what is below */}
      {board(BOARDS[0], 0)}
      <Row view={view} books={MIDDLE} z={BOARDS[0]} moving={7} out={first} />
      {board(BOARDS[1], 1)}
      <Row view={view} books={UPPER} z={BOARDS[1]} moving={7} out={second} />
      {/* front edges of the sides, cornice, rail */}
      {[-HALF, HALF - 3.4].map((x) => <Box key={x} view={view} from={[x, FRONT - 0.6, TABLE]} to={[x + 3.4, x < 0 ? FRONT + 0.2 : 0, BOARDS[2]]} tones={WOOD} outer={3} inner={1.2} />)}
      <Box view={view} from={[-HALF - 2, FRONT - 2, BOARDS[2] - THICK]} to={[HALF + 2, 0, BOARDS[2] + 1.6]} tones={WOOD} outer={4.4} inner={1.4} />
      <Rod view={view} from={[-HALF + 2, -29, 140]} to={[HALF - 2, -29, 140]} r={1} tones={BRASS} outer={2.4} inner={0} />
      {[-56, -19, 19, 56].map((x) => { const d = view.d([[x, -27, 137], [x, -29.6, 140]], true); return <path key={x} d={d} fill="none" {...line(4)} />; })}
      <path d={[-56, -19, 19, 56].map((x) => view.d([[x, -27, 137], [x, -29.6, 140]], true)).join(" ")} fill="none" {...line(1.7, BRASS.fill)} />

      <path d={view.d([[ladder - 10, -61, 0], [ladder + 16, -61, 0], [ladder + 20, -55, 0], [ladder - 6, -55, 0]])} fill={INK} opacity={0.2} />
      <Ladder view={view} x={ladder} />
    </g>
  );
};
