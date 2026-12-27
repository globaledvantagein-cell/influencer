import { BAG, TAKEN, fallAt, foldAt, fullAt, gapAt, isHeld, isInBag, landAt, lightAt, steamAt, tongsAt, uprightAt } from "./bakerycounterMotion";
import { Solid, Words, edge, line } from "./homeDrawing";
import { look } from "./homeSpace";
import { Steam } from "./homeSteam";
import { type Draw, INK, PAPER, RED, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { tint } from "./softSteps";

/** Inside a German bakery: bread shelf, glass counter, tongs that fill a paper bag. Movement: bakerycounterMotion.ts. */
const cam = look({ yaw: 15, pitch: 13, distance: 640, zoom: 1.13, target: [0, 50, 0], place: [98, 108.5] });
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const [WOOD, WOOD_D, WOOD_DD, WOOD_L] = ["#C98F4C", "#9A6530", "#6E441D", "#E9BC7F"];
const [CRUST, CRUST_D, CRUST_L] = ["#D98F3E", "#A9621F", "#F6C67E"];
const [TEAL, TEAL_D, TEAL_L] = ["#2F7F86", "#1F5A60", "#6FB9BE"];
const STEEL = "#C5CEDA";

/* ---------------------------------------------------------------- things to eat, each stands on (0, 0) */
const Roll = ({ kind = 0 }: { kind?: number }) => (
  <>
    <path d="M-6.4 -1.6 C-6.8 -7.6 6.8 -7.6 6.4 -1.6 C5.6 0.5 -5.6 0.5 -6.4 -1.6 Z" fill={CRUST} {...edge(1.9)} />
    <path d="M5.4 -3.6 C5 -1.4 1 -0.8 -5.4 -1.4 C-3 0 4.6 0 5.6 -1.8 Z" fill={CRUST_D} />
    {kind === 1 ? <>{[[-3.4, -4], [-1.4, -5], [0.8, -4.2], [2.6, -5], [-0.4, -3], [3.6, -3.4], [-2.4, -2.6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.5" fill="#3A2412" />)}</>
      : <><path d="M-3.8 -4.4 C-1.6 -5.6 1.6 -5.6 3.8 -4.4 C1.6 -3.6 -1.6 -3.6 -3.8 -4.4 Z" fill={CRUST_L} stroke={CRUST_D} strokeWidth="0.6" /></>}
  </>
);
const PRETZEL = "M-4.6 5.4 C-2 3 1.2 0.6 1.6 -2.4 C2.4 -6.6 9 -6.4 9 -0.8 C9 4.2 4 6.6 0 6.6 C-4 6.6 -9 4.2 -9 -0.8 C-9 -6.4 -2.4 -6.6 -1.6 -2.4 C-1.2 0.6 2 3 4.6 5.4";
const Pretzel = () => (
  <g transform="translate(0 -5.6) scale(0.72)">
    <path d={PRETZEL} {...line(5.8)} /><path d={PRETZEL} {...line(3.2, "#9A4F1C")} />
    <path d="M-8.8 -1.8 C-8.4 -5 -4.4 -5.8 -2.8 -3.6 M3 -4 C4.6 -5.6 7.4 -5 8.2 -2.8" {...line(1, "#D98F3E")} />
    {[[-6.6, 3.4], [-2.4, 6], [2.6, 6], [6.6, 3.2]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.75" fill={PAPER} />)}
  </g>
);
const Croissant = () => (
  <>
    <path d="M-7.2 0 C-8.2 -2.6 -5.4 -4.6 -3.8 -4.6 C-2.6 -7.4 2.6 -7.4 3.8 -4.6 C5.4 -4.6 8.2 -2.6 7.2 0 C5.6 0.6 4.2 -0.8 3 -1.6 C1 -2.2 -1 -2.2 -3 -1.6 C-4.2 -0.8 -5.6 0.6 -7.2 0 Z" fill="#E7A549" {...edge(1.8)} />
    <path d="M-3.8 -4.4 L-2.8 -1.8 M-0.9 -6.4 L-0.7 -2.2 M2.2 -6 L1.8 -2 M4.4 -4.2 L3.8 -1.4" {...line(0.9, CRUST_D)} />
  </>
);
const Berliner = () => (
  <>
    <path d="M-5.4 -2.4 C-5.6 -7.4 5.6 -7.4 5.4 -2.4 C5 0.6 -5 0.6 -5.4 -2.4 Z" fill="#C67A33" {...edge(1.8)} />
    <path d="M-4.9 -3.6 C-4.4 -7 4.4 -7 4.9 -3.6 C3.4 -2.8 2.4 -3.9 1 -3.2 C-0.6 -2.6 -1.8 -3.8 -3 -3.2 C-3.8 -2.9 -4.4 -3 -4.9 -3.6 Z" fill={PAPER} />
    <circle cx="1.8" cy="-4.9" r="1" fill={RED} />
  </>
);
/** Loaves for the shelf: 0 = round rye bread with flour, 1 = long loaf with cuts, 2 = tin loaf with seeds. */
const Loaf = ({ kind }: { kind: number }) => {
  if (kind === 0) return (
    <>
      <path d="M-10.4 -4.6 C-10.8 -16.6 10.8 -16.6 10.4 -4.6 C9.6 0.8 -9.6 0.8 -10.4 -4.6 Z" fill="#8A4B22" {...edge(2.2)} />
      <path d="M9 -7 C8.6 -2.8 2 -1.6 -8.8 -3 C-6 -0.4 8.4 -0.2 9.2 -4.4 Z" fill="#6B3614" />
      <path d="M-7.6 -7.4 C-5 -12.8 5 -12.8 7.6 -7.4 M-4 -6.6 C-2.4 -9.6 2.4 -9.6 4 -6.6" {...line(1.2, "#F3E2C6")} />
    </>
  );
  if (kind === 1) return (
    <>
      <path d="M-15 -4 C-15.6 -13.4 15.6 -13.4 15 -4 C14 0.6 -14 0.6 -15 -4 Z" fill={CRUST} {...edge(2.2)} />
      <path d="M13.6 -5.6 C13 -2.4 4 -1.6 -13 -2.8 C-9 -0.2 12.6 0 13.8 -3.6 Z" fill={CRUST_D} />
      {[-8, -1.4, 5.2].map((x) => <path key={x} d={`M${x} -5 C${x + 0.4} -7.4 ${x + 2.4} -9.2 ${x + 4} -9.6 C${x + 3.6} -7.2 ${x + 2} -5.4 ${x} -5 Z`} fill={CRUST_L} stroke={CRUST_D} strokeWidth="0.7" />)}
    </>
  );
  return (
    <>
      <path d="M-11.6 -0.4 L-12 -8 C-13.4 -12.8 13.4 -12.8 12 -8 L11.6 -0.4 C8 0.4 -8 0.4 -11.6 -0.4 Z" fill="#7A4420" {...edge(2.2)} />
      <path d="M8 -8 L7.8 -0.8 L10.6 -1.2 L11 -8 Z" fill="#5A2E12" />
      {[[-8, -8.6], [-5, -9.6], [-2, -8.8], [1, -9.8], [4, -9], [7, -8.6], [-6.4, -6.8], [-0.4, -7], [5.4, -6.8]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="0.95" ry="0.55" fill="#F3DCA8" />)}
    </>
  );
};
const At = ({ place, size = 1, children }: { place: Vec3; size?: number; children: React.ReactNode }) => {
  const [x, y] = cam.at(place);
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(size * cam.scaleAt(place)).toFixed(3)}) rotate(4)`}>{children}</g>;
};

/* ---------------------------------------------------------------- floor and wall shelf */
const [X0, X1, Z0, Z1] = [-68.4, 70, -38, 47];
const slab = cam.box([X0, -7, Z0], [X1, 0, Z1]);
const Floor = () => (
  <>
    <Solid outer={4.8} inner={1.5} sides={[{ d: slab.right, fill: "#8D8577" }, { d: slab.front, fill: "#A39C90" }, { d: slab.top, fill: "#EDE6DA" }]} />
    {range(4).flatMap((row) => range(7).map((i) => ((i + row) % 2 ? <path key={`${row}-${i}`} d={flat(0).rect(X0 + (i * (X1 - X0)) / 7, Z0 + row * 21.25, X0 + ((i + 1) * (X1 - X0)) / 7, Z0 + (row + 1) * 21.25)} fill="#D2C7B4" /> : null)))}
    <path d={slab.top} {...line(1.5)} />
  </>
);
const [R0, R1, RB, RF] = [-62, 62, -36, -20];
const BOARDS = [45.4, 69, 90];
const LOAVES: { x: number; row: number; kind: number }[] = [
  { x: -45, row: 0, kind: 2 }, { x: -17, row: 0, kind: 0 }, { x: 13, row: 0, kind: 1 },
  { x: -46, row: 1, kind: 0 }, { x: -20, row: 1, kind: 0 }, { x: 9, row: 1, kind: 2 }, { x: 40, row: 1, kind: 0 },
  { x: -42, row: 2, kind: 1 }, { x: -10.6, row: 2, kind: 1 }, { x: 18, row: 2, kind: 2 }, { x: 44.6, row: 2, kind: 0 },
];
const Shelf = ({ t }: { t: number }) => {
  const light = lightAt(t);
  const body = cam.box([R0, 0, RB], [R1, 112, RF]);
  const back = upright(RB + 2);
  const face = upright(RF);
  return (
    <>
      <Solid outer={4.6} inner={1.4} sides={[{ d: body.right, fill: WOOD_DD }, { d: body.front, fill: WOOD_D }]} />
      <Own.clipPath id="shelf"><path d={face.rect(R0 + 4, 2, R1 - 4, 110)} /></Own.clipPath>
      <Own.linearGradient id="warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF0C2" stopOpacity="0.95" /><stop offset="1" stopColor="#FFE2A0" stopOpacity="0" /></Own.linearGradient>
      <Own.g clipPath="url(#shelf)">
        <path d={face.rect(R0 + 4, 2, R1 - 4, 110)} fill={tint("#8F6A40", "#E6BE84", light)} />
        <path d={cam.path([[R0 + 4, 0, RF], [R0 + 4, 112, RF], [R0 + 4, 112, RB + 2], [R0 + 4, 0, RB + 2]])} fill={tint("#6E441D", "#B47E42", light)} {...edge(1.2)} />
        {range(11).map((i) => <path key={i} d={back.line([[R0 + 14 + i * 11, 2], [R0 + 14 + i * 11, 112]])} {...line(0.9, tint("#7A5730", "#CFA268", light))} />)}
        {[...BOARDS, 109].map((y, i) => i > 0 && <Own.path key={y} d={back.rect(R0 + 4, y - 14, R1 + 8, y - 1.4)} fill="url(#warm)" opacity={light} />)}
      </Own.g>
      <path d={face.rect(R0 + 4, 2, R1 - 4, 110)} {...line(1.4)} />
      {BOARDS.map((y, row) => {
        const top = cam.path([[R0 + 4, y + 3.4, RB + 2], [R1 - 4, y + 3.4, RB + 2], [R1 - 4, y, RF], [R0 + 4, y, RF]]);
        return (
          <g key={y}>
            <Own.g clipPath="url(#shelf)">
              <path d={top} fill={WOOD_L} {...edge(1.2)} />
              {LOAVES.filter((loaf) => loaf.row === row).map(({ x, kind }) => <At key={x} place={[x, y + 1.4, RF - 5]} size={0.89}><ellipse cx="1.4" cy="0.2" rx="11" ry="1.8" fill={INK} opacity="0.22" /><Loaf kind={kind} /></At>)}
            </Own.g>
            <path d={face.rect(R0 + 4, y - 3.4, R1 - 4, y + 0.6)} fill={WOOD} {...edge(1.4)} />
          </g>
        );
      })}
      {/* name cards on the edges of the boards, no prices */}
      {([[-42, 90, "Dinkel"], [-46, 69, "Roggen"], [9, 69, "Vollkorn"]] as const).map(([x, y, word]) => <g key={word}><path d={upright(RF + 0.4).round(x - 9.6, y - 5.4, x + 9.6, y + 2, 0.8)} fill={PAPER} {...edge(1.3)} /><g transform={words(x, y - 3.1, RF + 0.4)}><Words size={4.8} spacing={0}>{word}</Words></g></g>)}
      <Solid outer={3.6} inner={1.1} sides={(() => { const b = cam.box([-34, 106, RF - 2], [34, 120, RF + 1.4]); return [{ d: b.right, fill: TEAL_D }, { d: b.front, fill: TEAL }]; })()} />
      <g transform={words(0, 109.2, RF + 1.4)}><Words size={10.4} fill="#FFF3D6" spacing={0.3}>Frisches Brot</Words></g>
    </>
  );
};

/* ---------------------------------------------------------------- glass counter */
const [C0, C1, CB, CF] = [-60, 60, 0, 30];
const [CASE, PLATE] = [21, 44];
const SLANT = 8;
const base = cam.box([C0, 0, CB], [C1, CASE, CF]);
const plate = cam.box([C0 - 1, PLATE, CB - 2], [C1 + 1, PLATE + 2.4, CF - SLANT + 2]);
const pane = cam.sheet([0, CASE, CF], [1, 0, 0], [0, (PLATE - CASE) / 24, -SLANT / 24]);
const PANE = pane.rect(C0 + 1, 0, C1 - 1, 24);
const SIDE = cam.path([[C1, CASE, CF], [C1, PLATE, CF - SLANT], [C1, PLATE, CB], [C1, CASE, CB]]);
const Counter = ({ t }: { t: number }) => (
  <>
    <path d={flat(0).draw("M-60 33 H64 L70 26 V0 H60 V30 H-60 Z")} fill={INK} opacity="0.16" />
    <path d={`${base.right} ${base.front} ${PANE} ${SIDE}`} fill={INK} {...edge(4.4)} />
    <path d={base.right} fill={TEAL_D} {...edge(1.3)} /><path d={base.front} fill={TEAL} {...edge(1.3)} />
    {range(4).map((i) => <path key={i} d={upright(CF).round(C0 + 4 + i * 28.4, 5, C0 + 4 + i * 28.4 + 26.6, CASE - 4, 1.4)} fill="none" stroke={TEAL_D} strokeWidth="1.3" />)}
    {range(4).map((i) => <path key={i} d={upright(CF).line([[C0 + 7 + i * 28.4, CASE - 5.6], [C0 + 20 + i * 28.4, CASE - 5.6]])} {...line(1, TEAL_L)} />)}
    <path d={upright(CF).rect(C0, 0, C1, 3)} fill="#4A5363" {...edge(1.2)} />
    {/* inside of the glass case */}
    <path d={SIDE} fill="#D6E7F0" {...edge(1.3)} />
    <path d={PANE} fill={tint("#A9BCC8", "#E4F0F5", lightAt(t))} />
    <Own.clipPath id="case"><path d={PANE} /></Own.clipPath>
    <Own.g clipPath="url(#case)">
      {/* light on the glass, behind everything that has a black line */}
      <path d={pane.draw("M-20 4 L-6 22 H4 L-10 4 Z M2 4 L16 22 H19 L5 4 Z")} fill={PAPER} opacity="0.7" />
      <path d={cam.path([[C0, CASE + 0.4, CB + 2], [C1, CASE + 0.4, CB + 2], [C1, CASE + 0.4, CF], [C0, CASE + 0.4, CF]])} fill={STEEL} {...edge(1)} />
      <path d={cam.path([[C0, 33, CB + 2], [C1, 33, CB + 2], [C1, 33, 17], [C0, 33, 17]])} fill="#F4F9FC" {...edge(1)} />
      {[-50, -35, -20].map((x) => <At key={x} place={[x, 33.4, 12]} size={0.74}><Croissant /></At>)}
      {[-5, 7.6, 20.2].map((x) => <At key={x} place={[x, 33.4, 12]} size={0.78}><Berliner /></At>)}
      {[35, 48.6].map((x) => <At key={x} place={[x, 33.4, 12]} size={0.78}><Roll kind={1} /></At>)}
      <path d={upright(17).line([[C0, 32.4], [C1, 32.4]])} {...line(2.6)} /><path d={upright(17).line([[C0, 32.4], [C1, 32.4]])} {...line(1, "#A9D3E6")} />
      {[-50.4, -34, -17.6, -1.2].map((x) => <At key={x} place={[x, CASE + 1.4, 21]} size={0.92}><Pretzel /></At>)}
      {[14.4, 26.6, 38.8, 51].map((x, i) => <At key={x} place={[x, CASE + 1.4, 21]} size={0.86}><Roll kind={i % 2} /></At>)}
    </Own.g>
    <path d={PANE} {...line(1.5)} />
    <Solid outer={3.8} inner={1.2} sides={[{ d: plate.right, fill: WOOD_DD }, { d: plate.front, fill: WOOD_D }, { d: plate.top, fill: WOOD_L }]} />
  </>
);

/* ---------------------------------------------------------------- basket, bag, tongs */
const TOP = PLATE + 2.4;
const STAY: Vec3[] = [[-41.5, 55, 9], [-15.5, 55, 9], [-28.5, 54, 8]];
/** `children` are in the basket: behind its front wall. */
const Basket = ({ t, children }: { t: number; children?: React.ReactNode }) => {
  const rolls = [...STAY.map((place, i) => ({ place, kind: i === 1 ? 1 : 0, isHere: true })), ...TAKEN.map((place, i) => ({ place, kind: i === 1 ? 1 : 0, isHere: !isHeld(t, i) && !isInBag(t, i) && fallAt(t, i) === 0 }))].sort((a, b) => a.place[2] - b.place[2]);
  const front = upright(18);
  const box = cam.box([-48, TOP, 4], [-9, TOP + 9, 18]);
  const [sx, sy] = cam.at([-29, 62, 10]);
  return (
    <>
      <path d={flat(TOP).rect(-46, 6, -4, 21)} fill={INK} opacity="0.18" />
      <path d={box.top} fill={INK} {...edge(3.4)} /><path d={box.top} fill="#6E441D" />
      {[...rolls].filter(({ place }) => place[1] < 57).map(({ place, kind, isHere }, i) => isHere && <At key={i} place={[place[0], place[1] - 4, place[2]]}><Roll kind={kind} /></At>)}
      {[...rolls].filter(({ place }) => place[1] >= 57).map(({ place, kind, isHere }, i) => isHere && <At key={i} place={[place[0], place[1] - 4, place[2]]}><Roll kind={kind} /></At>)}
      {children}
      <Solid outer={3.2} inner={1} sides={[{ d: box.right, fill: WOOD_DD }, { d: box.front, fill: WOOD }]} />
      {/* wicker */}
      {[2.6, 5.6].map((y, row) => range(9).map((i) => { const x = -45.4 + i * 4.1 + (row ? 2 : 0); return x < -13 && <path key={`${y}${i}`} d={front.line([[x, TOP + y], [x + 2, TOP + y]])} {...line(1.3, WOOD_D)} />; }))}
      <path d={front.line([[-46.4, TOP + 7.8], [-10.6, TOP + 7.8]])} {...line(1.1, WOOD_L)} />
      <Steam id="rolls-a" from={[sx - 6, sy - 1]} high={17} power={0.8 * steamAt(t)} t={t} wide={2.2} tone="#FFFFFF" /><Steam id="rolls-b" from={[sx + 8, sy]} high={15} power={0.7 * steamAt(t)} t={t + 40} wide={2} tone="#FFFFFF" />
    </>
  );
};
const [BAG_X, BAG_Y] = cam.at(BAG);
const [KRAFT, KRAFT_D, KRAFT_L] = ["#D9AE78", "#B0824C", "#F0CF9F"];
const HIGH = 27;
/** The bag from the front with its right side; `Inside` is drawn before a falling roll, the front after it. */
const bagShape = (t: number) => {
  const round = 1.5 * fullAt(t) + 0.9 * landAt(t);
  const top = -HIGH + 6 * foldAt(t);
  return { round, top, half: 9.6 };
};
const BagInside = ({ t }: { t: number }) => {
  const { top, half } = bagShape(t);
  if (foldAt(t) > 0.5) return null;
  return <path d={`M${-half} ${top} L${-half + 4.4} ${top - 5} H${half + 4.4} L${half} ${top} Z`} transform={`translate(${BAG_X} ${BAG_Y})`} fill="#8A6234" {...edge(3)} />;
};
const Bag = ({ t }: { t: number }) => {
  const { round, top, half } = bagShape(t);
  const fold = foldAt(t);
  const teeth = range(8).map((i) => `L${(-half + ((i + 0.5) * half * 2) / 8).toFixed(2)} ${(top + 2.2 * (1 - fold)).toFixed(2)} L${(-half + ((i + 1) * half * 2) / 8).toFixed(2)} ${top.toFixed(2)}`).join(" ");
  const front = `M${-half} 0 C${-half - round} -7 ${-half - round} -15 ${-half} ${top} ${teeth} C${half + round * 0.4} -15 ${half + round * 0.4} -7 ${half} 0 Z`;
  const side = `M${half} 0 C${half + round * 0.4} -7 ${half + round * 0.4} -15 ${half} ${top} L${half + 4.4} ${top - 5 * (1 - fold)} C${half + 4 + round} -15 ${half + 4 + round} -8 ${half + 3.6} -2 Z`;
  // the strong outline ends below the teeth: they have a thin line of their own
  const strong = `M${-half} 0 C${-half - round} -7 ${-half - round} -15 ${-half} ${top + 2.4} H${half} C${half + round * 0.4} -15 ${half + round * 0.4} -7 ${half} 0 Z`;
  const flap = 5 * fold;
  return (
    <g transform={`translate(${BAG_X.toFixed(2)} ${BAG_Y.toFixed(2)}) rotate(2)`}>
      <path d="M-8 1 H16 L20 -3 H8 Z" fill={INK} opacity="0.18" />
      <path d={`${strong} ${side}`} fill={INK} {...edge(3.4)} />
      <path d={side} fill={KRAFT_D} {...edge(1)} /><path d={front} fill={KRAFT} {...edge(1.4)} />
      <path d={`M${-half + 1.8} -2 V${top + 4}`} {...line(1.2, KRAFT_L)} />
      <g transform="translate(0 -10.6) scale(0.54)"><path d={PRETZEL} {...line(2.6, "#8A4B22")} /></g>
      <g transform="translate(0 -2.4)"><Words size={4.3} fill="#6B3614" spacing={0}>Brötchen</Words></g>
      {fold > 0.02 && <path d={`M${-half} ${top} H${half} L${half + 0.3} ${top + flap} H${-half - 0.3} Z`} fill={KRAFT_L} {...edge(1.4)} />}
      {fold > 0.7 && <path d={`M${-half + 2} ${top + 2.6} H${half - 2}`} {...line(0.8, KRAFT_D)} />}
    </g>
  );
};
const Tongs = ({ t }: { t: number }) => {
  const [x, y] = cam.at(tongsAt(t));
  const up = uprightAt(t);
  const gap = 1.8 + 4.6 * up + 2.4 * gapAt(t);
  const arm = (side: number) => `M0 -25 C${side * (gap + 0.6)} -20 ${side * (gap + 1)} -12 ${side * gap} -2.4`;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-82 * (1 - up)).toFixed(2)}) translate(0 ${(-2 * up).toFixed(2)})`}>
      {[-1, 1].map((side) => <path key={side} d={arm(side)} {...line(4.2)} />)}
      {[-1, 1].map((side) => <g key={side}><path d={`M${side * (gap - 0.4)} -4.6 C${side * (gap + 2.4)} -2 ${side * (gap + 1.4)} 2.6 ${side * (gap - 2.8)} 3.8 C${side * (gap - 1.8)} 1 ${side * (gap - 1.8)} -2 ${side * (gap - 0.4)} -4.6 Z`} fill={STEEL} {...edge(1.7)} /></g>)}
      {[-1, 1].map((side) => <path key={side} d={arm(side)} {...line(1.8, side < 0 ? "#E9EEF4" : STEEL)} />)}
      <circle cy="-25" r="2.4" fill={RED} {...edge(1.6)} />
    </g>
  );
};
const Held = ({ t }: { t: number }) => (
  <>
    {TAKEN.map((_, i) => {
      if (!isHeld(t, i) && !(fallAt(t, i) > 0 && !isInBag(t, i))) return null;
      const place: Vec3 = isHeld(t, i) ? tongsAt(t) : [BAG[0], 71 - 20 * fallAt(t, i), BAG[2]];
      return <At key={i} place={[place[0], place[1] - 4, place[2]]}><Roll kind={i === 1 ? 1 : 0} /></At>;
    })}
  </>
);

export const BakerycounterObject: Draw = ({ t }) => {
  const isOverBasket = uprightAt(t) > 0.98 && tongsAt(t)[0] < -7;
  return (
    <g opacity={ease(t, 0, 4)}>
      <Floor />
      <Shelf t={t} />
      <Counter t={t} />
      <Basket t={t}>{isOverBasket && <><Held t={t} /><Tongs t={t} /></>}</Basket>
      <BagInside t={t} />
      {!isOverBasket && <Held t={t} />}
      <Bag t={t} />
      {!isOverBasket && <Tongs t={t} />}
    </g>
  );
};
