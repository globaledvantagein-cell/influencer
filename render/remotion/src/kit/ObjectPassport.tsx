import { beat, BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, RED, YELLOW, YELLOW_D } from "./objectStyle";
import { soft } from "./calm";
import { swell } from "./motion";
import { FoldShade, MachineLines, PhotoField, PrintedLines, Rosette, SecurityWaves, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, backOf, createLeaf, createView, drawOn, layOn, linePath, refine, ring, roundRect, straight } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Passport: a booklet of 125 x 88 mm lies there closed. The cover turns on its spine, the stiff data page follows it, and
 * a visa page lies open. An office stamp comes down on it and leaves the entry mark; a boarding pass slides out from under
 * the booklet. Built as one is bound: cover with two endpapers, a data page sewn in, a block of visa pages, round corners
 * outside only. Everything on it is invented (no emblem of a state, no name, no photo).
 */
const COVER = "#7A1420";
const COVER_D = "#5C0E18";
const COVER_L = "#A93A47";
const CREAM = "#FBF6EA";
const PRINT = "#DCCFB2";
const PRINT_D = "#B9A982";
const [CW, CH] = [85.5, 121]; // cover
const [W, H] = [77, 110]; // page
const EDGE = (CH - H) / 2; // how far the cover stands out beyond the pages
const BLOCK = 8; // height of the block of pages
const view = createView({ tilt: 67, far: 800, at: [100, 178] });

const leaf = (angle: number, lift: number, bend: number, bottom: number, wide: number, height: number) => createLeaf(view, { angle, lift, bend, bottom, wide, height });

const coverShape = refine(roundRect(0, 0, CW, CH, [0.8, 6, 6, 0.8]), 9);
const coverBack = refine(roundRect(0, 0, CW, CH, [6, 0.8, 0.8, 6]), 9);
const pageShape = refine(roundRect(0, 0, W, H, [0, 5, 5, 0]), 8);
const pageBack = refine(roundRect(0, 0, W, H, [5, 0, 0, 5]), 8);

const Cover = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={coverShape} fill={COVER} />
    <Shape on={on} dots={roundRect(CW - 15, -1, CW + 1, CH + 1)} within={coverShape} fill={COVER_D} />
    <Shape on={on} dots={roundRect(0, 0, 5, CH)} within={coverShape} fill={COVER_D} />
    <Stroke on={on} dots={[[9, 4.6], [44, 4.6]]} stroke={COVER_L} width={2.2} />
    <Shape on={on} dots={roundRect(10, 9, CW - 6, CH - 9, 3)} stroke={YELLOW_D} width={1.3} />
    <Words on={on} u={44} v={27} size={13} anchor="middle" fill={YELLOW} length={52}>PASSPORT</Words>
    {/* a globe: rim, meridians, parallels, a wreath of dots round it */}
    <g transform={layOn(on, 44, 59)} fill="none" stroke={YELLOW} strokeWidth="1.5">
      <circle r="17" strokeWidth="2.2" />
      <ellipse rx="7.6" ry="17" />
      <path d="M0 -17 V17 M-17 0 H17 M-14.6 -8.6 H14.6 M-14.6 8.6 H14.6" />
      {ring(0, 0, 22, 24).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.95" fill={YELLOW} stroke="none" />)}
    </g>
    <PrintedLines on={on} lines={[[26, 89, 36], [32, 95, 24]]} stroke={YELLOW} width={2} />
    {/* the sign that a chip is inside: a ring between two bars */}
    <g transform={layOn(on, 44, 103.4)} fill="none" stroke={YELLOW} strokeWidth="1.3">
      <path d="M-6 -3.4 H6 V-1 H3 M-3 -1 H-6 V-3.4 M-6 3.4 H6 V1 H3 M-3 1 H-6 V3.4" strokeLinejoin="round" />
      <circle r="2" />
    </g>
    <Shape on={on} dots={coverShape} stroke={INK} width={4.6} />
  </>
);
/** Inside of the cover: the endpaper glued onto it, the cloth turned in at its edges. */
const Endpaper = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={coverBack} fill={COVER} stroke={INK} width={4.6} />
    <Shape on={on} dots={roundRect(EDGE, EDGE, CW, CH - EDGE, [4, 0, 0, 4])} fill="#D9C6C2" stroke={COVER_D} width={1.2} />
    <SecurityWaves on={on} from={[7, 8]} to={[CW - 3, CH - 8]} count={13} stroke="#C4A6A2" waves={4} />
  </>
);
const DataPage = ({ on, t }: { on: Place; t: number }) => (
  <>
    <Shape on={on} dots={pageBack} fill={CREAM} />
    <SecurityWaves on={on} from={[4, 14]} to={[W - 3, 84]} count={11} stroke="#EBDCC4" waves={3} width={0.9} />
    <Shape on={on} dots={roundRect(0, 0, W, 10)} within={pageBack} fill="#EFD9D3" />
    <Words on={on} u={5} v={7.6} size={6.4} fill={COVER} spacing={0.7}>PASSPORT</Words>
    <PrintedLines on={on} lines={[[56, 5.4, 18]]} stroke={COVER_L} width={1.4} />
    <PhotoField on={on} u={5} v={16} width={29} height={37} t={t} />
    {/* the foil that crosses the corner of the photo */}
    <g transform={layOn(on, 34, 50)} fill="none" stroke={BLUE_L} strokeWidth="0.9" opacity="0.9">
      <circle r="7.4" fill={PAPER} fillOpacity="0.35" /><circle r="4.8" /><path d="M-7.4 0 H7.4 M0 -7.4 V7.4 M-5.2 -5.2 L5.2 5.2 M5.2 -5.2 L-5.2 5.2" strokeWidth="0.6" />
    </g>
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <PrintedLines on={on} lines={[[45, 18.4 + i * 10.4, [10, 14, 8, 12][i]]]} stroke={PRINT_D} width={1.1} />
        <PrintedLines on={on} lines={[[45, 23 + i * 10.4, [26, 20, 28, 15][i]]]} stroke={INK} width={2.4} />
      </g>
    ))}
    <PrintedLines on={on} lines={[[5, 60, 12], [30, 60, 9], [5, 71, 15], [30, 71, 11]]} stroke={PRINT_D} width={1.1} />
    <PrintedLines on={on} lines={[[5, 64.6, 19], [30, 64.6, 17], [5, 75.6, 21], [30, 75.6, 14]]} stroke={INK} width={2.2} />
    {/* the small second photo in its window */}
    <Shape on={on} dots={roundRect(60, 61, 72, 77, 1.4)} fill={PAPER} stroke={BLUE_L} width={1.1} />
    <Shape on={on} dots={[[65, 61], [69, 61], [64, 77], [60, 77]]} fill="#E6EFFD" />
    <Shape on={on} dots={roundRect(0, 86, W, H)} within={pageBack} fill={PAPER} />
    <Stroke on={on} dots={[[0.8, 86], [W, 86]]} stroke={PRINT} width={1} cap="butt" />
    <MachineLines on={on} u={5} v={93.4} width={W - 10} gap={8.4} signs={24} size={3.6} line={0.95} />
    <FoldShade on={on} u={W} height={H} side={-1} reach={8} opacity={0.07} />
    <Shape on={on} dots={pageBack} stroke={INK} width={2.4} />
  </>
);
const VisaPage = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={pageShape} fill={CREAM} />
    <SecurityWaves on={on} from={[3, 15]} to={[W - 4, H - 9]} count={15} stroke="#EDE3CD" waves={3} width={0.9} />
    <Rosette on={on} u={41} v={49} r={27} petals={12} stroke={PRINT} width={0.9} />
    <Words on={on} u={8} v={11.4} size={7.4} fill={PRINT_D} spacing={1}>VISA</Words>
    <PrintedLines on={on} lines={[[26, 9, 20]]} stroke={PRINT} width={1.4} />
    <PrintedLines on={on} lines={[[10, 82, 26], [10, 89, 46], [10, 96, 38]]} stroke={PRINT_D} width={1.7} />
    {/* number punched through all pages, page number */}
    <g transform={layOn(on, 30, 104)}>{[0, 1, 2, 3, 4].flatMap((n) => [[0, 0], [1.7, 0], [0, 1.8], [1.7, 1.8], [n % 2 ? 0 : 1.7, 3.6]].map(([x, y]) => <circle key={`${n}${x}${y}`} cx={n * 4.6 + x} cy={y - 2} r="0.6" fill={PRINT_D} />))}</g>
    <Words on={on} u={W - 8} v={H - 5} size={6.6} anchor="middle" fill={PRINT_D}>7</Words>
  </>
);

/** The entry mark: which way, by what, and the word; the line for the date is left as strokes. */
const EntryMark = ({ on, wet }: { on: Place; wet: number }) => (
  <g transform={`${layOn(on, 41, 50)} rotate(-9)`} opacity={0.86 + 0.14 * wet}>
    <rect x="-29" y="-19" width="58" height="38" rx="4.6" fill="none" stroke={RED} strokeWidth="2.6" />
    <text y="4.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="15.4" textLength="45" lengthAdjust="spacingAndGlyphs" fill={RED}>EINREISE</text>
    <path d="M-22 -11.6 H-12.4 M-15.4 -14.4 L-12.4 -11.6 L-15.4 -8.8" fill="none" stroke={RED} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-7 -11.6 H7" stroke={RED} strokeWidth="1.6" strokeDasharray="2.6 1.8" />
    {/* came by plane */}
    <path d="M10.6 -11.6 Q10.6 -12.6 12.2 -12.6 H15 L13.4 -16 H15 L18.2 -12.6 H20.4 L21.4 -14.4 H22.6 L22.2 -11.6 L22.6 -8.8 H21.4 L20.4 -10.6 H18.2 L15 -7.2 H13.4 L15 -10.6 H12.2 Q10.6 -10.6 10.6 -11.6 Z" fill={RED} transform="rotate(180 16.6 -11.6)" />
    <path d="M-19 11.6 H-8 M-4.6 11.6 H4.6 M8 11.6 H19" stroke={RED} strokeWidth="2.2" strokeLinecap="butt" />
    {/* where the rubber did not quite touch */}
    <path d="M-29.6 8 l2 3 M9 -19.6 l3 1 M24 18 l2.4 -0.8" stroke={CREAM} strokeWidth="1" strokeLinecap="round" opacity="0.8" />
  </g>
);

/** A box standing over the page: its inner side, its front, its top. Drawn back to front, so hidden sides stay hidden. */
const Block3 = ({ x, y, z, w, dp, h, front, side, top, line = 3 }: { x: number; y: number; z: number; w: number; dp: number; h: number; front: string; side: string; top: string; line?: number }) => {
  const [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y - dp / 2, y + dp / 2];
  const face = (dots: Dot[], fill: string) => <path d={linePath(dots)} fill={fill} stroke={INK} strokeWidth={line} strokeLinejoin="round" />;
  return (
    <>
      {face([view(x0, y0, z), view(x0, y1, z), view(x0, y1, z + h), view(x0, y0, z + h)], side)}
      {face([view(x0, y0, z), view(x1, y0, z), view(x1, y0, z + h), view(x0, y0, z + h)], front)}
      {face([view(x0, y0, z + h), view(x1, y0, z + h), view(x1, y1, z + h), view(x0, y1, z + h)], top)}
    </>
  );
};
const [MARK_X, MARK_Y] = [41, EDGE + H - 50];
/** The self-inking office stamp: a frame that stands on the paper, the body that is pushed down into it, a grip. */
const OfficeStamp = ({ x, y, z, push }: { x: number; y: number; z: number; push: number }) => {
  const down = push * 9;
  const top = z + 42 - down;
  const heavy = (w: number, dp: number, from: number, to: number) => linePath([view(x - w / 2, y - dp / 2, from), view(x + w / 2, y - dp / 2, from), view(x + w / 2, y - dp / 2, to), view(x + w / 2, y + dp / 2, to), view(x - w / 2, y + dp / 2, to), view(x - w / 2, y + dp / 2, from)]);
  return (
    <>
      <path d={`${heavy(64, 30, z, z + 22)} ${heavy(58, 28, top, top + 14)}`} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <Block3 x={x} y={y} z={z} w={64} dp={30} h={22} front="#34405F" side="#1C2438" top="#4A587E" line={2.6} />
      <path d={linePath([view(x - 25, y - 15, z + 5), view(x + 25, y - 15, z + 5), view(x + 25, y - 15, z + 17), view(x - 25, y - 15, z + 17)])} fill={PAPER} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={linePath([view(x - 20, y - 15, z + 11), view(x + 12, y - 15, z + 11)], true)} stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
      <Block3 x={x} y={y} z={z + 22} w={50} dp={22} h={top - z - 22} front={BLUE_D} side={BLUE_D} top={BLUE_L} line={2.2} />
      <Block3 x={x} y={y} z={top} w={58} dp={28} h={14} front={BLUE_D} side={BLUE_D} top={BLUE} line={2.6} />
      <path d={linePath([view(x - 25, y + 9, top + 14), view(x + 14, y + 9, top + 14)], true)} stroke={BLUE_L} strokeWidth="2.6" strokeLinecap="round" />
      <path d={linePath([view(x - 14, y - 9, top + 14), view(x + 14, y - 9, top + 14), view(x + 14, y + 1, top + 14), view(x - 14, y + 1, top + 14)])} fill={BLUE_D} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    </>
  );
};

const [PW, PH] = [64, 104];
const passShape = roundRect(0, 0, PW, PH, 5);
/** Boarding pass, upright: airline bar, route, seat fields, code, and the stub at the far end behind a row of holes. */
const BoardingPass = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={passShape} fill={PAPER} />
    <Shape on={on} dots={roundRect(0, 0, PW, 15)} within={passShape} fill={BLUE} />
    <Shape on={on} dots={roundRect(PW - 7, 0, PW, 15)} within={passShape} fill={BLUE_D} />
    <Words on={on} u={6} v={10.6} size={8.6} fill={PAPER} length={47}>BOARDING PASS</Words>
    <PrintedLines on={on} lines={[[6, 22.4, 14], [40, 22.4, 12]]} stroke={GREY} width={1.4} />
    <PrintedLines on={on} lines={[[6, 29, 17], [40, 29, 15]]} stroke={INK} width={3.4} />
    <Stroke on={on} dots={[[27, 28], [36, 28]]} stroke={BLUE} width={1.8} />
    <Stroke on={on} dots={[[33.4, 25.4], [36, 28], [33.4, 30.6]]} stroke={BLUE} width={1.8} />
    <PrintedLines on={on} lines={[[6, 38, 9], [24, 38, 8], [42, 38, 10]]} stroke={GREY} width={1.4} />
    <Shape on={on} dots={passShape} stroke={INK} width={4} />
  </>
);

export const PassportObject: Draw = ({ t }) => {
  const open = soft(t, 12, 46);
  const coverAngle = 180 * soft(t, 12, 44);
  const dataAngle = 180 * soft(t, 17, 50);
  // stiff board and plastic page: they hang behind only while they move
  const drag = (from: number, to: number) => swell((t - from) / (to - from));
  const cover = leaf(coverAngle, BLOCK + 1.2 - open * (BLOCK + 1.2), 9 * drag(12, 44), 0, CW, CH);
  const coverRear = backOf(cover, CW);
  const data = leaf(dataAngle, BLOCK + 0.6 - soft(t, 17, 50) * (BLOCK - 1.8), 13 * drag(17, 50), EDGE, W, H);
  const dataRear = backOf(data, W);
  // the visa page never lies quite still: a breath of air lifts its free edge now and then
  const breath = swell(beat(t, 104, 150, 84));
  const push = soft(t, 49, 56) * (1 - soft(t, 60, 67));
  const visa = leaf(1.2 + 1.5 * breath - push * 1.2, BLOCK, -3 * breath, EDGE, W, H);
  const isRight = coverAngle < 90;
  const inked = soft(t, 53, 60); // the ink soaks in while the stamp still stands on it
  const isMarked = inked > 0;
  const wet = 1 - soft(t, 56, 110);
  const reachIn = soft(t, 34, 50);
  const leave = soft(t, 65, 90);
  const stampZ = BLOCK + 0.8 + (1 - reachIn) * 62 + leave * 66;
  const [stampX, stampY] = [MARK_X + (1 - reachIn) * 26 + leave * 30, MARK_Y + (1 - reachIn) * 34 + leave * 40];
  const stampThere = soft(t, 32, 48) * (1 - soft(t, 74, 90)); // it comes and goes solid, growing out of a point
  const slide = soft(t, 56, 90);
  const drift = Math.sin(t / 31) * 0.8 * soft(t, 90, 130);
  const passView = createView({ tilt: 67, far: 800, at: view(47, 60), turn: 6 });
  const pass: Place = (u, v) => passView(u - PW / 2, 50 - v + slide * 41 + drift, 0.6);
  const base: Place = (u, v) => view(u, CH - v, 0);
  const isShut = open < 0.001;
  return (
    <g transform={`translate(${(1 - open) * -42} 0)`}>
      {/* shadows on the table */}
      <path d={linePath(roundRect(coverAngle > 90 ? 4 - CW * soft(coverAngle, 90, 180) : 4, -4, CW + 5, CH - 4, 6).map(([x, y]) => view(x, y)))} fill={INK} opacity="0.18" />
      {slide > 0.001 && (
        <>
          <g transform="translate(3 2.4)"><path d={drawOn(pass, passShape)} fill={INK} opacity="0.18" /></g>
          <BoardingPass on={pass} />
        </>
      )}
      {/* back cover, spine, block of pages with even edges */}
      <Shape on={base} dots={coverShape} fill={COVER} stroke={INK} width={4.6} />
      {[0, 1, 2, 3, 4].map((i) => {
        const z = (BLOCK * i) / 5;
        const layer: Place = (u, v) => view(u + (4 - i) * 0.4, EDGE + H - v - (4 - i) * 0.34, z);
        return <Shape key={i} on={layer} dots={pageShape} fill={i % 2 ? "#D3C6A8" : CREAM} stroke={INK} width={i === 0 ? 2.4 : 0.45} />;
      })}
      {!isShut && (
        <>
          <VisaPage on={visa} />
          {isMarked && <g opacity={inked}><EntryMark on={visa} wet={wet} /></g>}
          <FoldShade on={visa} u={0} height={H} side={1} reach={9} opacity={0.08} />
          {/* shadow the turning leaves throw on the page */}
          {isRight && <Shape on={visa} dots={roundRect(0, 0, W * Math.max(0.02, Math.cos((dataAngle * Math.PI) / 180) * 0.94), H)} within={pageShape} fill={INK} opacity={0.16} />}
          <Shape on={visa} dots={pageShape} stroke={INK} width={2.4} />
        </>
      )}
      {/* the two leaves that turn; the one that lies lower is drawn first */}
      {!isRight && <Endpaper on={coverRear} />}
      {!isShut && dataAngle <= 90 && (
        <>
          <Shape on={data} dots={pageShape} fill={CREAM} />
          <Rosette on={data} u={41} v={54} r={24} petals={8} stroke={PRINT} width={1} />
          <PrintedLines on={data} lines={[[20, 20, 42], [28, 27, 26], [20, 92, 42]]} stroke={PRINT_D} width={2} />
          <Shape on={data} dots={pageShape} stroke={INK} width={2.4} />
        </>
      )}
      {!isShut && dataAngle > 90 && <DataPage on={dataRear} t={t} />}
      {isRight && <Cover on={cover} />}
      {/* the seam: six stitches of thread in the fold */}
      {open > 0.5 && (
        <g opacity={soft(t, 40, 52)}>
          <path d={linePath([view(0, EDGE, 3), view(0, EDGE + H, 3)], true)} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={linePath(straight([0, 0], [0, 1], 1).map(([, k]) => view(0, EDGE + 7 + i * 17.8 + k * 6, 3.2)), true)} stroke={YELLOW_D} strokeWidth="1" strokeLinecap="round" />)}
        </g>
      )}
      {/* the office stamp and its shadow */}
      {stampThere > 0 && (
        <g {...growFrom(stampThere, ...view(stampX, stampY, stampZ))}>
          <path d={linePath(roundRect(stampX - 32 + stampZ * 0.3, stampY - 15 - stampZ * 0.12, stampX + 32 + stampZ * 0.3, stampY + 15 - stampZ * 0.12, 3).map(([x, y]) => view(x, y, BLOCK)))} fill={INK} opacity={0.24 / (1 + stampZ * 0.03)} />
          <OfficeStamp x={stampX} y={stampY} z={stampZ} push={push} />
        </g>
      )}
    </g>
  );
};
