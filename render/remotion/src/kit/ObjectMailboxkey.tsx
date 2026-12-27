import { Solid, Words, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { look, roundedPoints, type Spot } from "./homeSpace";
import { bunchSwing, doorAngle, isLetterInside, keyAway, keyTurn, letterAt, letterSize, letterTilt, lightAt } from "./mailboxkeyMotion";
import { type Draw, BLUE, BLUE_D, INK, PAPER, RED, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { Own } from "./ownIds";
import { soften } from "./softSteps";

/**
 * Hallway of a block of flats: nine letter boxes, one is opened with its key, a letter of the Bürgeramt lies in it. The wall stands in the
 * plane z = 0, the boxes hang before it. Movement: mailboxkeyMotion.ts.
 */
const cam = look({ yaw: 21, pitch: 10, distance: 560, zoom: 0.96, target: [0, 74, 10], place: [100, 91.5] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const Plate = plateFor(cam);
const [LEFT, RIGHT, TOP, FLOOR] = [-80, 78, 152, 50];
const wall = upright(0);
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);

/* ---------------------------------------------------------------- the hall */
const stage = cam.box([LEFT, -7, -13], [RIGHT, 0, FLOOR]);
const slab = cam.box([LEFT, 0, -13], [RIGHT, TOP, 0]);
const Hall = () => (
  <>
    <path d={`${stage.right} ${stage.front} ${stage.top} ${slab.right} ${slab.front} ${slab.top}`} fill={INK} {...edge(4.8)} />
    <path d={stage.right} fill="#8D8577" {...edge(1.4)} /><path d={stage.front} fill="#A39C90" {...edge(1.4)} /><path d={stage.top} fill="#D9D3C7" {...edge(1.4)} />
    <path d={slab.right} fill="#B9AC98" {...edge(1.4)} /><path d={slab.top} fill="#E9DFCF" {...edge(1.4)} />
    <path d={slab.front} fill="#FBF3E2" {...edge(1.4)} />
    <path d={wall.rect(LEFT + 0.7, 0, RIGHT - 0.7, 44)} fill="#8FC3B4" />
    <path d={wall.line([[LEFT + 0.8, 44], [RIGHT - 0.8, 44]])} {...line(1.6, "#3F7F70")} strokeLinecap="butt" />
    {range(2).flatMap((row) => range(8).map((i) => ((i + row) % 2 ? <path key={`${row}-${i}`} d={ground.rect(LEFT + (i * (RIGHT - LEFT)) / 8, row * 25, LEFT + ((i + 1) * (RIGHT - LEFT)) / 8, (row + 1) * 25)} fill="#B4AC9D" /> : null)))}
    <path d={stage.top} {...line(1.4)} />
    {/* skirting with the corner points of the wall */}
    <path d={wall.rect(LEFT, 0, RIGHT, 7)} fill="#A8977C" {...edge(1.4)} /><path d={wall.line([[LEFT + 2, 5.4], [RIGHT - 2, 5.4]])} {...line(0.9, "#C9BBA3")} />
  </>
);
/** Round lamp on the wall, the switch with its small light, the notice. */
const Fittings = ({ t }: { t: number }) => {
  const light = lightAt(t);
  return (
    <>
      <Own.radialGradient id="glow"><stop offset="0" stopColor="#FFE9A6" stopOpacity="0.95" /><stop offset="1" stopColor="#FFE9A6" stopOpacity="0" /></Own.radialGradient>
      <Own.path d={wall.disc(48, 131, 27, 19, 48)} fill="url(#glow)" opacity={light} />
      <path d={wall.disc(48, 132, 12.4, 12.4, 48)} fill="#C9BBA3" {...edge(2.4)} />
      <path d={upright(4).disc(48, 132, 9, 9, 48)} fill={light > 0.5 ? "#FFF3C9" : "#E9E2D2"} {...edge(1.5)} />
      <path d={upright(4).arc(48, 132, 6, 112, 165)} {...line(1.6, PAPER)} />
      {/* Hausordnung behind glass */}
      <Solid outer={3} inner={1} sides={(() => { const b = cam.box([36, 66, 0], [70, 112, 2.6]); return [{ d: b.right, fill: "#6E4B2A" }, { d: b.top, fill: "#C99A62" }, { d: b.front, fill: "#A87642" }]; })()} />
      <path d={upright(2.6).rect(38.6, 68.6, 67.4, 109.4)} fill={PAPER} {...edge(0.9)} />
      <g transform={words(53, 101.6, 2.6)}><Words size={4.7} spacing={0.1}>Hausordnung</Words></g>
      <path d={upright(2.6).line([[42, 99], [64, 99]])} {...line(0.8, RED)} />
      {range(6).map((i) => <g key={i}><path d={upright(2.6).disc(43, 94.4 - i * 4.3, 0.8, 0.8, 32)} fill={BLUE_D} /><path d={upright(2.6).line([[46, 94.4 - i * 4.3], [63 - (i % 3) * 3.4, 94.4 - i * 4.3]])} {...line(1, "#8D97A7")} /></g>)}
      {/* switch */}
      <Solid outer={2.2} inner={0.8} sides={(() => { const b = cam.box([43.6, 49, 0], [54.4, 59.8, 1.8]); return [{ d: b.right, fill: "#B9C2CF" }, { d: b.top, fill: PAPER }, { d: b.front, fill: "#F4F7FB" }]; })()} />
      <path d={upright(1.8).rect(45.8, 51.2, 52.2, 57.6)} fill={PAPER} {...edge(0.8)} />
      <path d={upright(1.8).disc(49, 54.4, 1.2, 1.2, 32)} fill="#FF8A3C" {...edge(0.5)} />
    </>
  );
};
/** Bin for advertising below the boxes. */
const Bin = () => {
  const b = cam.box([-58, 0, 8], [-30, 25, 26]);
  const face = upright(26);
  return (
    <>
      <path d={ground.draw("M-58 27 H-26 L-18 8 H-30 Z")} fill={INK} opacity="0.16" />
      <Solid outer={3.4} inner={1.1} sides={[{ d: b.right, fill: "#123F8F" }, { d: b.front, fill: BLUE }, { d: b.top, fill: "#0E2C63" }]} />
      {[[-54, 17, 7, "#FFD36B", -8], [-47, 13, 8, PAPER, 5], [-40, 18, 7, "#FFB3A0", -4]].map(([x, z, w, fill, lean]) => (
        <path key={String(x)} d={cam.path([[+x, 23, +z], [+x + +w, 23, +z], [+x + +w + +lean * 0.3, 34 + +lean * 0.2, +z], [+x + +lean * 0.3, 34, +z]])} fill={String(fill)} {...edge(1.4)} />
      ))}
      <path d={cam.path([[-58, 25, 26], [-30, 25, 26], [-30, 21, 26], [-58, 21, 26]])} fill="#5C98F5" {...edge(1.1)} /><path d={b.front} {...line(1.1)} />
      <g transform={words(-44, 8.4, 26)}><Words size={7} fill={PAPER}>Papier</Words></g>
      <path d={face.line([[-56, 4], [-56, 18]])} {...line(0.9, "#8FBBFF")} />
    </>
  );
};

/* ---------------------------------------------------------------- the block of boxes */
const [BX, BY, W, H, DEEP] = [-61, 47, 30, 26, 17];
const [COLUMNS, ROWS] = [3, 3];
const block = cam.box([BX, BY, 0], [BX + COLUMNS * W, BY + ROWS * H, DEEP]);
const front = upright(DEEP);
/** Corner of the box that is opened, the size of its door and the place of the lock on it. */
const [OX, OY] = [BX + 2 * W, BY + H];
const [DU0, DU1, DV0, DV1] = [2, W - 2, 2, 17.6];
const [LOCK_U, LOCK_V] = [DU1 - DU0 - 3.6, 9.4];
const OPENING = front.rect(OX + DU0, OY + DV0, OX + DU1, OY + DV1);
/** Flap in the slot, hinged at its upper edge and narrower than the slot, also where a newspaper lifts it. */
const Slot = ({ x, y, hasPost }: { x: number; y: number; hasPost: boolean }) => (
  <>
    <path d={front.round(x + 2, y + 20.4, x + W - 2, y + H - 1.6, 0.8)} fill={INK} {...edge(1)} />
    <path d={cam.path([[x + 3.4, y + H - 2.4, DEEP], [x + W - 3.4, y + H - 2.4, DEEP], [x + W - (hasPost ? 2.6 : 3.2), y + 21.4, DEEP + (hasPost ? 3 : 0.6)], [x + (hasPost ? 4.4 : 3.6), y + 21.4, DEEP + (hasPost ? 3 : 0.6)]])} fill="#E1E7EF" {...edge(1.1)} />
  </>
);
/** A newspaper that looks out below the flap of the upper box on the right. */
const Newspaper = () => {
  const [x, y] = [BX + 2 * W + 10, BY + 2 * H];
  const at = (u: number, p: number, w = 0): [number, number, number] => [x + u, y + 21 - p * 7 - w, DEEP + 2.6 + p * 15];
  return (
    <>
      <path d={cam.path([at(0, 0), at(16, 0), at(16, 1), at(16, 1, 2.6), at(0, 1, 2.6), at(0, 1)])} fill={INK} {...edge(2.2)} />
      <path d={cam.path([at(0, 0), at(16, 0), at(16, 1), at(0, 1)])} fill="#FFF7E3" {...edge(0.9)} />
      <path d={cam.path([at(0, 1), at(16, 1), at(16, 1, 2.6), at(0, 1, 2.6)])} fill="#D9CDB0" {...edge(0.9)} />
      <path d={cam.path([at(2, 0.84), at(14, 0.84)], true)} {...line(1.3, "#4A5363")} />
      {[0.6, 0.4].map((p) => <path key={p} d={cam.path([at(2, p), at(p === 0.6 ? 14 : 10, p)], true)} {...line(0.8, "#8D97A7")} />)}
    </>
  );
};
const Boxes = () => (
  <>
    <path d={wall.draw(`M${BX + COLUMNS * W} ${BY + ROWS * H - 2} L${BX + COLUMNS * W + 9} ${BY + ROWS * H - 9} V${BY - 8} H${BX + 8} L${BX + 2} ${BY} H${BX + COLUMNS * W} Z`)} fill={INK} opacity="0.16" />
    <Solid outer={3.8} inner={1.1} sides={[{ d: block.right, fill: "#8D97A7" }, { d: block.front, fill: "#C3CBD7" }]} />
    {range(ROWS).flatMap((row) => range(COLUMNS).map((column) => {
      const [x, y] = [BX + column * W, BY + row * H];
      const isOpened = column === 2 && row === 1;
      return (
        <g key={`${row}-${column}`}>
          <Slot x={x} y={y} hasPost={row === 2 && column === 2} />
          {!isOpened && (
            <>
              <path d={front.rect(x + DU0, y + DV0, x + DU1, y + DV1)} fill="#DCE3EC" {...edge(1.2)} />
              <path d={front.line([[x + DU0 + 1.5, y + 4], [x + DU0 + 1.5, y + DV1 - 1.5], [x + DU1 - 4, y + DV1 - 1.5]])} {...line(0.8, PAPER)} />
              <path d={front.round(x + 5, y + 11.4, x + 17, y + 15, 0.5)} fill={PAPER} {...edge(0.8)} />
              <path d={front.line([[x + 7, y + 13.2], [x + 12 + ((row * 2 + column) % 3) * 1.4, y + 13.2]])} {...line(0.9, "#5B6575")} />
              <path d={front.disc(x + DU0 + LOCK_U, y + DV0 + LOCK_V - 2, 2, 2, 36)} fill={YELLOW} {...edge(0.9)} />
              <path d={front.line([[x + DU0 + LOCK_U, y + DV0 + LOCK_V - 3], [x + DU0 + LOCK_U, y + DV0 + LOCK_V - 1]])} {...line(0.8)} />
              {(row * 3 + column) % 4 === 3 && <><path d={front.round(x + 5, y + 4, x + 18, y + 9.2, 0.6)} fill="#FF7A5C" {...edge(0.7)} /><g transform={words(x + 11.5, y + 6.9, DEEP)}><Words size={2.1} fill={INK} spacing={0}>Bitte keine</Words></g><g transform={words(x + 11.5, y + 4.8, DEEP)}><Words size={2.1} fill={INK} spacing={0}>Werbung!</Words></g></>}
            </>
          )}
        </g>
      );
    }))}
    <Newspaper />
  </>
);
/** Inside of the opened box: floor, left side and back. */
const Inside = ({ children }: { children: React.ReactNode }) => {
  const [x0, x1, y0, y1] = [OX + DU0, OX + DU1, OY + DV0, OY + DV1];
  return (
    <>
      <Own.clipPath id="inside"><path d={OPENING} /></Own.clipPath>
      <Own.g clipPath="url(#inside)">
        <path d={OPENING} fill="#4A5363" />
        <path d={cam.path([[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]])} fill="#6C7686" />
        <path d={cam.path([[x0, y0, 1], [x1, y0, 1], [x1, y0, DEEP], [x0, y0, DEEP]])} fill="#A9B4C4" />
        <path d={cam.path([[x0, y0, 1], [x0, y1, 1], [x0, y1, DEEP], [x0, y0, DEEP]])} fill="#8D97A7" />
        <path d={cam.path([[x0, y1, 1], [x0, y0, 1], [x1, y0, 1]], true)} {...line(0.9)} /><path d={cam.path([[x0, y0, 1], [x0, y0, DEEP]], true)} {...line(0.9)} />
        {children}
      </Own.g>
      <path d={OPENING} {...line(1.4)} />
    </>
  );
};

/* ---------------------------------------------------------------- door and key */
const DOOR = roundedPoints(0, 0, DU1 - DU0, DV1 - DV0, 0.2);
/** A place on the door: u from its hinge, v up, w out of its face. */
const onDoor = (t: number): Put => { const a = (doorAngle(t) * PI) / 180; return (u, v, w) => [OX + DU0 + cos(a) * u - sin(a) * w, OY + DV0 + v, DEEP + sin(a) * u + cos(a) * w]; };
const Door = ({ t }: { t: number }) => {
  const put = onDoor(t);
  const isFront = doorAngle(t) < 90 - 21;
  const face = (spots: Spot[], w: number, isOpen = false) => cam.path(spots.map(([u, v]) => put(u, v, w)), isOpen);
  const width = DU1 - DU0;
  // shut it is as flat and as thinly drawn as its neighbours; its thickness shows while it opens
  const seen = soften(doorAngle(t), 0, 24);
  const thick = 0.05 + 1.35 * seen;
  return (
    <>
      <Plate put={put} outline={DOOR} thick={[0, thick]} fill={isFront ? "#DCE3EC" : "#A9B4C4"} side="#8D97A7" outer={1.2 + 1.2 * seen} inner={0.9 * seen} />
      {isFront && <path d={face(DOOR, thick)} {...line(1.2 - 0.3 * seen)} />}
      {isFront ? (
        <>
          <path d={face([[1.5, 2], [1.5, DV1 - DV0 - 1.5], [width - 2, DV1 - DV0 - 1.5]], thick, true)} {...line(0.8, PAPER)} />
          <path d={face(roundedPoints(3, 9.4, 15, 13, 0.5), thick)} fill={PAPER} {...edge(0.8)} />
          <path d={face([[5, 11.2], [11, 11.2]], thick, true)} {...line(0.9, "#5B6575")} />
        </>
      ) : <path d={face(roundedPoints(2, 2, width - 2, DV1 - DV0 - 2, 0.8), 0)} fill="none" {...edge(0.8)} />}
    </>
  );
};
const Lock = ({ t }: { t: number }) => {
  const put = onDoor(t);
  // like the locks of the neighbours until the key comes; then its ring is seen round the blade
  const r = 2 + 0.9 * soften(keyAway(t)[2], 14, 3);
  const w = 0.1 + 1.4 * soften(doorAngle(t), 0, 24);
  return <><path d={cam.path(discSpots(LOCK_U, LOCK_V - 2, r, r, 36).map(([u, v]) => put(u, v, w)))} fill={YELLOW} {...edge(0.9)} /><path d={cam.path([put(LOCK_U, LOCK_V - 3, w), put(LOCK_U, LOCK_V - 1, w)], true)} {...line(0.8)} /></>;
};
/** Outline of the key: u along its length, 0 at the lock and more to the grip; v across. */
const KEY: Spot[] = [[-7, -0.9], [-7, 0.6], [-6, 1.4], [-5, 0.7], [-4, 1.5], [-3, 0.7], [-2, 1.4], [-1, 1.4], [6, 1.4], ...range(57).map((i): Spot => { const a = PI * 0.92 - (i / 56) * PI * 1.84; return [12 + cos(a) * 6.2, sin(a) * 6.2]; }), [6, -1.4], [-1, -1.4], [-1.6, -0.9]];
const HOLE = discSpots(14.4, 0, 2.2, 2.2, 32);
const Key = ({ t }: { t: number }) => {
  const put = onDoor(t);
  const [ax, ay, az] = keyAway(t);
  const a = (keyTurn(t) * PI) / 180;
  const place: Put = (u, v, w) => { const [x, y, z] = put(LOCK_U + sin(a) * v + cos(a) * w, LOCK_V - 2 + cos(a) * v - sin(a) * w, 1.6 + u); return [x + ax, y + ay, z + az]; };
  // the shank that is already in the lock is not drawn: what lies behind the face of the door ends there
  const depth = Math.min(7, Math.max(0, az));
  const shown = KEY.map(([u, v]): Spot => [Math.max(u, -depth), v]);
  const [rx, ry] = cam.at(place(14.4, 0, 0));
  return (
    <>
      <g transform={`translate(${rx.toFixed(2)} ${ry.toFixed(2)}) rotate(${(-bunchSwing(t)).toFixed(2)})`}>
        <circle cy="4.6" r="4.6" {...line(2.5)} /><circle cy="4.6" r="4.6" {...line(1.1, "#DCE3EC")} />
        <g transform="translate(-1.6 9) rotate(9)">
          <path d="M-1.2 -0.5 C-1.2 -2 1.2 -2 1.2 -0.5 L1.2 1.6 L3.9 4.4 V15 C3.9 16.4 3.2 17 2 17 H-2 C-3.2 17 -3.9 16.4 -3.9 15 V4.4 L-1.2 1.6 Z" fill="#FF8A3C" {...edge(1.9)} />
          <path d="M-2.2 7 H2.2 V14 H-2.2 Z" fill={PAPER} {...edge(0.7)} /><path d="M-1 9 H1 M-1 11.4 H1" {...line(0.7, "#5B6575")} />
        </g>
      </g>
      <Plate put={place} outline={shown} hole={HOLE} thick={[-0.8, 0.8]} fill={YELLOW} side={YELLOW_D} outer={2} inner={0.7} />
      <path d={cam.path([[7.4, 0], [1, 0]].map(([u, v]) => place(u, v, 0.8)), true)} {...line(0.6, "#FFF1BD")} />
    </>
  );
};

/* ---------------------------------------------------------------- the letter */
const [LW, LH] = [11.6, 7.1];
const BIG = letterSize(400);
const Letter = ({ t }: { t: number }) => {
  const [x, y, z] = letterAt(t);
  const a = (letterTilt(t) * PI) / 180;
  const [mx, my] = [OX + W / 2, OY + (DV0 + DV1) / 2 - 0.4];
  const k = letterSize(t);
  /** lines grow with the letter: thin while it lies in the box */
  const pen = (w: number, stroke?: string) => line(w * (k / BIG), stroke);
  const sheet = cam.sheet([mx + x, my + y, DEEP + z], [cos(a) * k, sin(a) * k, 0], [-sin(a) * k, cos(a) * k, 0]);
  const text = cam.sheet([mx + x, my + y, DEEP + z], [cos(a) * k, sin(a) * k, 0], [sin(a) * k, -cos(a) * k, 0]);
  return (
    <>
      <path d={sheet.round(-LW, -LH, LW, LH, 0.5)} fill="#ECE7DA" {...edge(1.2 + 1.8 * soften(k, 1, BIG))} />
      <path d={sheet.line([[-LW + 1.3, LH - 1.4], [LW - 1.3, LH - 1.4]])} {...pen(1.2, PAPER)} />
      <g transform={text.lay(-4.6, -3.3)}><Words size={2.5} fill={BLUE_D} spacing={0.05}>Bürgeramt</Words></g>
      <path d={sheet.round(-9.2, -4.6, 0.6, 1.9, 0.8)} {...pen(1.2)} fill={PAPER} />
      {[0.4, -1.4, -3.2].map((v, i) => <path key={v} d={sheet.line([[-7.7, v], [-1.6 - i * 1.2, v]])} {...pen(1.4, "#5B6575")} />)}
      <path d={sheet.rect(5.2, 1.6, 9.4, 5.1)} {...pen(1.2, "#C0392B")} />
      {[3, 3.9, 4.7].map((v) => <path key={v} d={sheet.line([[1.1, v], [1.8, v + 0.4], [2.5, v - 0.2], [3.2, v + 0.4], [3.9, v]])} {...pen(0.9, "#C0392B")} />)}
      <path d={sheet.line([[6.4, 3.4], [8.2, 3.4]])} {...pen(1.2, "#C0392B")} />
      <path d={sheet.rect(3.4, -4.8, 9.4, -2.2)} {...pen(1)} fill={YELLOW} />
    </>
  );
};

/* ---------------------------------------------------------------- all together */
export const MailboxkeyObject: Draw = ({ t }) => {
  const isDoorOpen = doorAngle(t) > 0.4;
  const isKeyBehind = doorAngle(t) > 90 - 21;
  const isIn = isLetterInside(t);
  return (
    <g opacity={ease(t, 0, 4)}>
      <Hall />
      <Fittings t={t} />
      <path d={slab.front} fill="#1B2440" opacity={0.26 * (1 - lightAt(t))} />
      <Boxes />
      <Bin />
      {isDoorOpen && <Inside>{isIn && <Letter t={t} />}</Inside>}
      {isKeyBehind && <Key t={t} />}
      <Door t={t} />
      {!isKeyBehind && <><Lock t={t} /><Key t={t} /></>}
      {!isIn && <Letter t={t} />}
    </g>
  );
};
