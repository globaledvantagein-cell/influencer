import { Rod, Solid, Words, edge, line } from "./homeDrawing";
import { type Spot, add, hull, look, trace } from "./homeSpace";
import { type Draw, BLUE, GREEN, INK, PAPER, RED, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";
import { DOOR, bubbleAt, clothAt, dialAt, doorAt, flightAt, freeAt, lampAt, leavesAt, powerAt, tokenAt, tokenUpright, turnOfCloth, turnsAt, waterAt } from "./washingmachineMotion";

/** The common laundry cellar of a block of flats: token box, tap, washing machine, basket. Movement: washingmachineMotion.ts. */
const cam = look({ yaw: 20, pitch: 13, distance: 680, zoom: 1.13, target: [0, 46, 0], place: [98, 104.5] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const [STEEL, STEEL_D, STEEL_L] = ["#C5CEDA", "#8C98A9", "#EEF2F7"];
const [X0, X1, Z0, Z1, HIGH] = [-68, 70, -30, 44, 100];

/* ---------------------------------------------------------------- cellar */
const TILES = 44;
const Cellar = () => {
  const slab = cam.box([X0, -8, Z0 - 4], [X1, 0, Z1]);
  const wall = cam.box([X0, 0, Z0 - 4], [X1, HIGH, Z0]);
  const back = upright(Z0);
  const floor = flat(0.1);
  return (
    <>
      <path d={[slab.right, slab.front, slab.top, wall.right, wall.front, wall.top].join(" ")} fill={INK} {...edge(4.6)} />
      <path d={slab.right} fill="#8D95A3" {...edge(1.3)} /><path d={slab.front} fill="#AEB6C2" {...edge(1.3)} />
      <path d={slab.top} fill="#DCE1E8" {...edge(1.3)} />
      {range(6).map((i) => <path key={i} d={floor.line([[X0 + 20 * (i + 1), Z0 + 1.6], [X0 + 20 * (i + 1), Z1 - 1.6]])} {...line(1, "#BEC6D1")} />)}
      {range(3).map((i) => <path key={i} d={floor.line([[X0 + 1.6, Z0 + 18.5 * (i + 1)], [X1 - 1.6, Z0 + 18.5 * (i + 1)]])} {...line(1, "#BEC6D1")} />)}
      <path d={wall.right} fill="#C9B98F" {...edge(1.2)} />
      <path d={wall.front} fill="#FBEFD2" {...edge(1.3)} />
      <path d={back.rect(X0, 0, X1, TILES)} fill="#A9DDD6" />
      {range(3).map((i) => <path key={i} d={back.line([[X0 + 1.6, 11 * (i + 1)], [X1 - 1.6, 11 * (i + 1)]])} {...line(0.9, "#7FC2B9")} />)}
      {range(9).map((i) => <path key={i} d={back.line([[X0 + 14 * (i + 1), 1.6], [X0 + 14 * (i + 1), TILES - 1.6]])} {...line(0.9, "#7FC2B9")} />)}
      <path d={back.line([[X0, TILES], [X1, TILES]])} {...line(1.4)} strokeLinecap="butt" />
      <path d={wall.front} {...line(1.3)} />
    </>
  );
};
const Sign = () => {
  const z = Z0 + 1.6;
  const front = upright(z);
  return (
    <>
      <path d={front.round(-62, 79, -2, 96, 1.6)} fill={RED} {...edge(3)} />
      <path d={front.round(-59.1, 81.9, -4.9, 93.1, 0.8)} {...line(0.9, "#FF9C95")} />
      <g transform={words(-32, 84.6, z)}><Words size={8.2} fill={PAPER} spacing={0.5}>WASCHKÜCHE</Words></g>
    </>
  );
};
/** A cellar window lies just above the ground: one sees grass and sky. */
const CellarWindow = ({ t }: { t: number }) => {
  const back = upright(Z0 + 0.4);
  const pane = back.rect(10, 77, 60, 92);
  return (
    <>
      <Own.clipPath id="pane"><path d={pane} /></Own.clipPath>
      <path d={pane} fill="#8FD0F5" />
      <Own.g clipPath="url(#pane)">
        <path d={back.draw("M14 77 L22 92 H28 L20 77 Z")} fill={PAPER} opacity="0.45" />
        {range(13).map((i) => { const x = 11 + i * 4; const sway = 0.7 * sin(t / 22 + i * 0.7); return <path key={i} d={back.draw(`M${x - 1.9} 76 L${x + sway} ${83 + 1.8 * sin(i * 2.4)} L${x + 1.9} 76 Z`)} fill={GREEN} stroke="#1E8A49" strokeWidth="0.8" />; })}
      </Own.g>
      <path d={pane} {...line(4.8)} /><path d={pane} {...line(2.2, STEEL_L)} />
      <path d={back.line([[35, 78], [35, 91]])} {...line(4.2)} strokeLinecap="butt" /><path d={back.line([[35, 77], [35, 92]])} {...line(1.8, STEEL_L)} strokeLinecap="butt" />
    </>
  );
};
const Shelf = () => {
  const board = cam.box([-58.6, 59, Z0], [-39.6, 61.6, Z0 + 11]);
  const pack = cam.box([-57.4, 61.6, Z0 + 2], [-50, 73.6, Z0 + 8]);
  const front = upright(Z0 + 8);
  return (
    <>
      <Solid outer={3} inner={1} sides={[{ d: pack.right, fill: "#1F55BC" }, { d: pack.top, fill: "#7FAEFF" }, { d: pack.front, fill: BLUE }]} />
      <path d={front.disc(-53.7, 67.6, 2.7, 3.4, 36)} fill={PAPER} /><path d={front.disc(-54.3, 66.9, 1.3, 1.5, 32)} fill="#8FD0F5" /><path d={front.disc(-52.6, 69, 0.9, 1.1, 32)} fill="#8FD0F5" />
      <path d={front.draw("M-48 61.6 V67 Q-48 69.6 -45.8 70.2 V71.4 H-42.8 V70.2 Q-40.6 69.6 -40.6 67 V61.6 Z")} fill="#F59AC0" {...edge(2.2)} />
      <path d={front.round(-46.2, 71.2, -42.4, 74, 0.6)} fill={PAPER} {...edge(1.8)} /><path d={front.rect(-47.2, 63, -41.4, 66.8)} fill={PAPER} /><path d={front.line([[-45.6, 64.9], [-43, 64.9]])} {...line(1.2, "#D9558C")} />
      <Solid outer={3.2} inner={1} sides={[{ d: board.right, fill: "#A96428" }, { d: board.front, fill: "#D98F4C" }, { d: board.top, fill: "#F2BD86" }]} />
    </>
  );
};
const Tap = () => {
  const back = upright(Z0 + 3);
  return (
    <>
      <Rod d={back.draw("M-52 34 C-52 20 -48 13 -40 14 C-32 15 -26 20 -16 20")} w={2.6} fill="#5A6577" shine="#9AA6B8" o={1.3} />
      <path d={back.disc(-52, 41, 4.2, 4.2, 36)} fill={STEEL} {...edge(2)} />
      <path d={back.round(-54, 32.6, -50, 41.6, 1)} fill={STEEL_L} {...edge(2)} />
      <Rod d={back.line([[-56, 46.6], [-48, 46.6]])} w={2.2} fill={RED} o={1.3} />
    </>
  );
};

/* ---------------------------------------------------------------- token box */
const Token = ({ t }: { t: number }) => {
  if (t > 50) return null;
  const [x, y] = cam.at(tokenAt(t));
  const k = 0.32 + 0.68 * tokenUpright(t);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(1 ${k.toFixed(3)})`}>
      <ellipse rx="4.6" ry="4.6" fill={YELLOW} {...edge(2)} /><ellipse rx="2.4" ry="2.4" {...line(1, YELLOW_D)} />
    </g>
  );
};
const TokenBox = ({ t }: { t: number }) => {
  const box = cam.box([36, 48, Z0], [66, 68, Z0 + 12]);
  const z = Z0 + 12.2;
  const front = upright(z);
  const free = freeAt(t);
  return (
    <>
      <Solid outer={3.4} inner={1.1} sides={[{ d: box.right, fill: STEEL_D }, { d: box.top, fill: STEEL_L }, { d: box.front, fill: STEEL }]} />
      <path d={flat(68.1).round(46, Z0 + 5.4, 58, Z0 + 8.6, 1)} fill={INK} />
      <path d={front.round(38.6, 58.4, 63.4, 65.4, 0.8)} fill={PAPER} {...edge(1)} />
      <g transform={words(51, 60.4, z)}><Words size={4.2}>Waschmarke</Words></g>
      <path d={front.disc(44, 53.4, 2.5, 2.5, 32)} fill={tint("#F0525A", "#3DDC75", free)} {...edge(1.3)} />
      <path d={front.round(50, 51.2, 62, 55.4, 0.8)} fill="#5A6577" {...edge(1)} />
    </>
  );
};

/* ---------------------------------------------------------------- clothes */
const CLOTHES: { d: string; fill: string; more: string; tone: string }[] = [
  { d: "M-2.6 -6 H2.4 V0.4 C2.4 2 6.2 1.8 6.2 4.2 C6.2 6 4.8 6 3.4 6 H-1 C-2.6 6 -2.6 4.6 -2.6 3 Z", fill: RED, more: "M-1.4 -3.8 H1.2", tone: PAPER },
  { d: "M-5.4 -5 H5.4 V5 H-5.4 Z", fill: "#4F8DF0", more: "M-4 -2.4 H4 M-4 2.4 H4", tone: PAPER },
  { d: "M-3 -5 L-7.4 -2.8 L-6 0.6 L-4 -0.4 V5.6 H4 V-0.4 L6 0.6 L7.4 -2.8 L3 -5 Q0 -2.8 -3 -5 Z", fill: YELLOW, more: "M-2.2 2.8 H2.2", tone: YELLOW_D },
];
const Cloth = ({ i, at: [x, y], turn }: { i: number; at: Spot; turn: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)})`}>
    <path d={CLOTHES[i].d} fill={CLOTHES[i].fill} {...edge(1.8)} /><path d={CLOTHES[i].more} {...line(1.2, CLOTHES[i].tone)} />
  </g>
);

/* ---------------------------------------------------------------- machine */
const [M0, M1, MB, TOP] = [-24, 27, -18, 62];
const face = upright(DOOR.z);
const onFace = ([u, v]: Spot): Spot => face.on(DOOR.x + u, DOOR.y + v);
const DRUM = 12.7;
const Drum = ({ t }: { t: number }) => {
  const water = waterAt(t);
  const power = powerAt(t);
  const level = -DRUM - 1 + 10.4 * water;
  const wave = (u: number) => level + power * (0.7 * sin(u / 3 + t / 9) + 0.4 * sin(u / 1.9 - t / 12));
  const surface = range(19).map((i): Spot => { const u = -DRUM - 1 + ((2 * DRUM + 2) * i) / 18; return onFace([u, wave(u)]); });
  const foam = range(10).map((i) => { const u = -11.6 + i * 2.6; const [x, y] = onFace([u, wave(u) + 0.6 + 0.5 * sin(t / 13 + i * 1.9)]); return { x, y, r: water * (1.9 + 0.8 * sin(i * 2.7 + 1)) }; });
  const turned = -turnsAt(t) * 2 * PI;
  return (
    <>
      <Own.clipPath id="drum"><path d={face.disc(DOOR.x, DOOR.y, DRUM, DRUM, 48)} /></Own.clipPath>
      <path d={face.disc(DOOR.x, DOOR.y, 15.8, 15.8, 48)} fill="#5F6B80" {...edge(1.6)} />
      <path d={face.disc(DOOR.x, DOOR.y, DRUM, DRUM, 48)} fill="#77839A" />
      <Own.g clipPath="url(#drum)">
        {range(24).map((i) => { const r = i < 8 ? 5 : 10; const a = -turned + (i < 8 ? (i * PI) / 4 : (i * PI) / 8); const [x, y] = onFace([r * cos(a), r * sin(a)]); return <circle key={i} cx={x} cy={y} r="0.8" fill="#4A5363" />; })}
        {range(3).map((i) => <Cloth key={i} i={i} at={onFace(clothAt(i, t))} turn={turnOfCloth(i, t)} />).filter((_, i) => t < leavesAt(i))}
        {water > 0.01 && (
          <>
            <path d={trace([...surface, onFace([DRUM + 1, -DRUM - 2]), onFace([-DRUM - 1, -DRUM - 2])])} fill="#5CB8F2" opacity="0.5" />
            {foam.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r + 0.8} fill={INK} opacity={water} />)}
            {foam.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r} fill={PAPER} />)}
          </>
        )}
      </Own.g>
      <path d={face.disc(DOOR.x, DOOR.y, DRUM, DRUM, 48)} {...line(1.3)} />
    </>
  );
};
const Door = ({ t }: { t: number }) => {
  const degrees = doorAt(t);
  const a = (degrees * PI) / 180;
  const hinge: Vec3 = [DOOR.x - DOOR.r, DOOR.y, DOOR.z + 0.8];
  const out: Vec3 = [-sin(a), 0, cos(a)];
  const leaf = (h: number) => cam.sheet(add(hinge, out, h), [cos(a), 0, sin(a)], [0, 1, 0]);
  const rim = (h: number) => range(48).map((i) => leaf(h).on(DOOR.r + DOOR.r * cos((i * PI) / 24), DOOR.r * sin((i * PI) / 24)));
  // closed one sees its outer face, wide open its inner one
  const isInside = leaf(0).on(1, 0)[0] < leaf(0).on(0, 0)[0];
  const front = leaf(isInside ? 0 : 3);
  const glass = front.disc(DOOR.r, 0, 11.8, 11.8, 48);
  const opened = degrees / 118;
  return (
    <>
      <path d={`${trace(hull([...rim(0), ...rim(3)]))} ${glass}`} fillRule="evenodd" fill={INK} {...edge(3.2)} />
      <path d={`${front.disc(DOOR.r, 0, 16.4, 16.4, 48)} ${glass}`} fillRule="evenodd" fill={isInside ? STEEL : STEEL_L} />
      <path d={glass} fill="#BFE6FB" opacity={0.94 * opened} />
      <path d={front.arc(DOOR.r, 0, 9, 110, 160)} {...line(1.8, PAPER)} opacity="0.75" />
      <path d={glass} {...line(1.8)} />
      <path d={front.round(DOOR.r * 2 - 4, -3.4, DOOR.r * 2 - 1.6, 3.4, 1)} fill={STEEL_D} {...edge(0.9)} />
    </>
  );
};
/** The tick on the display as far as it is written; its corner sits at the third of its way. */
const tickUpTo = (p: number): Spot[] => {
  const [from, corner, to]: Spot[] = [[12.2, 55.6], [14.2, 53.6], [17.2, 57.6]];
  const mix = (a: Spot, b: Spot, q: number): Spot => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  return p < 0.36 ? [from, mix(from, corner, p / 0.36)] : [from, corner, mix(corner, to, (p - 0.36) / 0.64)];
};
const Machine = ({ t }: { t: number }) => {
  const body = cam.box([M0, 3, MB], [M1, TOP, DOOR.z]);
  const [dx, dy] = face.on(0.6, 55.4);
  return (
    <>
      <path d={flat(0.2).draw(`M${M0} ${DOOR.z + 3} H${M1 + 1} L${M1 + 9} ${MB + 6} H${M1 - 6} Z`)} fill={INK} opacity="0.2" />
      {[[M0 + 5, DOOR.z - 2], [M1 - 5, DOOR.z - 2], [M1 - 2, MB + 5]].map(([x, z]) => <path key={`${x}${z}`} d={cam.path([[x - 2.4, 0, z], [x + 2.4, 0, z], [x + 2.4, 4, z], [x - 2.4, 4, z]])} fill="#4A5363" {...edge(1.8)} />)}
      <g transform={`translate(0 ${(0.35 * powerAt(t) * sin(t / 7)).toFixed(3)})`}>
        <Solid outer={4} inner={1.2} sides={[{ d: body.right, fill: "#A9B4C3" }, { d: body.top, fill: PAPER }, { d: body.front, fill: "#F4F7FB" }]} />
        <path d={face.line([[M0, 49.4], [M1, 49.4]])} {...line(1.2)} strokeLinecap="butt" />
        <path d={face.round(M0 + 2.6, 51.6, -7.6, 59.6, 1)} fill={STEEL} {...edge(1.3)} /><path d={face.line([[M0 + 6, 54], [-11, 54]])} {...line(1.6, STEEL_D)} />
        <path d={face.disc(0.6, 55.4, 4.6, 4.6, 40)} fill={STEEL_D} {...edge(1.8)} /><g transform={`translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${(dialAt(t) - 60).toFixed(2)})`}><path d="M0 -0.4 V-3.4" {...line(1.6, PAPER)} /></g>
        <path d={face.round(9.4, 51.6, 25.4, 59.6, 1)} fill="#141C2B" {...edge(1.2)} />
        <g transform={words(14.4, 53.4, DOOR.z)} opacity={freeAt(t) * soften(t, 198, 188)}><Words size={5.4} fill="#7CF0FF">40°</Words></g>
        {/* washed: the display writes a tick before the door opens */}
        {t > 197 && <path d={face.line(tickUpTo(soften(t, 197, 211)))} {...line(1.5, "#7CF0FF")} />}
        {range(3).map((i) => <path key={i} d={face.disc(19.6, 53.4 + i * 2.2, 0.7, 0.7, 32)} fill={tint("#3A4760", "#3DDC75", lampAt(t, i))} />)}
        {range(3).map((i) => <path key={i} d={face.line([[21.4, 53.4 + i * 2.2], [23.8, 53.4 + i * 2.2]])} {...line(0.8, "#5F6E8C")} />)}
        <path d={face.round(16, 5.4, 25, 11, 0.8)} fill={STEEL} {...edge(1)} />
        <Drum t={t} />
        <Door t={t} />
      </g>
    </>
  );
};
/** They rise from behind the machine. */
const Bubbles = ({ t }: { t: number }) => (
  <>
    {range(4).map((i) => {
      const { up, size, sway } = bubbleAt(i, t);
      if (size < 0.14) return null;
      const [x, y] = cam.at([-2 + (i % 2) * 5 + sway * 1.4, 55 + up * 18, -23]);
      return <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(size * (1 + 0.2 * (i % 3))).toFixed(3)})`}><circle r="2.2" fill="#DDF4FF" {...edge(1)} /><circle cx="-0.7" cy="-0.8" r="0.6" fill={PAPER} /></g>;
    })}
  </>
);

/* ---------------------------------------------------------------- basket */
const RIM = "#8BE6DE";
const Basket = ({ t }: { t: number }) => {
  const [x0, x1, z0, z1, h] = [43, 66, 8, 33, 17];
  const box = cam.box([x0, 0, z0], [x1, h, z1]);
  const front = upright(z1);
  const right = cam.sheet([x1, 0, 0], [0, 0, 1], [0, 1, 0]);
  const opening = flat(h).rect(x0 + 2.4, z0 + 2.4, x1 - 2.4, z1 - 2.4);
  const flying = range(3).filter((i) => t >= leavesAt(i)).sort((p, q) => leavesAt(p) - leavesAt(q));
  return (
    <>
      <path d={flat(0.2).draw(`M${x0} ${z1 + 2} H${x1 + 1} L${X1 - 0.6} ${z0 + 8} H${x0 + 6} Z`)} fill={INK} opacity="0.2" />
      <path d={[box.front, box.right, box.top].join(" ")} fill={INK} {...edge(3.6)} />
      {/* rim, and behind it the inside: one looks at the rear and the left wall */}
      <path d={box.top} fill={RIM} {...edge(1.2)} />
      <Own.clipPath id="opening"><path d={opening} /></Own.clipPath>
      <Own.g clipPath="url(#opening)">
        <path d={opening} fill="#0F4F4A" />
        <path d={cam.path([[x0 + 2.4, h, z0 + 2.4], [x1, h, z0 + 2.4], [x1, 0, z0 + 2.4], [x0 + 2.4, 0, z0 + 2.4]])} fill="#1E7F78" />
        <path d={cam.path([[x0 + 2.4, h, z0 + 2.4], [x0 + 2.4, h, z1], [x0 + 2.4, 0, z1], [x0 + 2.4, 0, z0 + 2.4]])} fill="#176A64" />
        <path d={cam.path([[x0 + 2.4, h, z0 + 2.4], [x0 + 2.4, 0, z0 + 2.4]], true)} {...line(1)} />
      </Own.g>
      <path d={opening} {...line(1.2)} />
      {flying.map((i) => { const { place, turn } = flightAt(i, t); return <Cloth key={i} i={i} at={cam.at(place)} turn={turn} />; })}
      {/* front and right side stand before everything that lies in the basket */}
      <path d={[box.front, box.right].join(" ")} fill={INK} {...edge(1.4)} />
      <path d={box.right} fill="#218F87" {...edge(1.2)} /><path d={box.front} fill="#34B8AE" {...edge(1.2)} />
      <path d={right.rect(z0, h - 2.6, z1, h)} fill="#5CC9BF" {...edge(1.1)} /><path d={front.rect(x0, h - 2.6, x1, h)} fill={RIM} {...edge(1.1)} />
      <path d={cam.path([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x1 - 2.4, h, z0 + 2.4], [x1 - 2.4, h, z1 - 2.4], [x0 + 2.4, h, z1 - 2.4]])} fill={RIM} {...edge(1.2)} />
      {range(4).map((i) => <path key={i} d={front.line([[x0 + 3.4 + i * 5.4, 4.6], [x0 + 3.4 + i * 5.4, 11]])} {...line(1.9, "#1E7F78")} />)}
      {range(4).map((i) => <path key={i} d={right.line([[z0 + 4.4 + i * 5.8, 4.6], [z0 + 4.4 + i * 5.8, 11]])} {...line(1.7, "#145F59")} />)}
    </>
  );
};

export const WashingmachineObject: Draw = ({ t }) => (
  <g opacity={ease(t, 0, 4)}>
    <Cellar />
    <Sign />
    <CellarWindow t={t} />
    <Shelf />
    <Tap />
    {t > 26 && <Token t={t} />}
    <TokenBox t={t} />
    <Bubbles t={t} />
    <Machine t={t} />
    {t <= 26 && <Token t={t} />}
    <Basket t={t} />
  </g>
);
