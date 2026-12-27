import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { loop, soft } from "./calm";
import { swell } from "./motion";
import { FoldShade, PrintedLines, Shape, Words } from "./PaperParts";
import { type Dot, type Place, backOf, createLeaf, createView, cutTo, linePath, refine, ring, roundRect } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Books (learning German): three cloth-bound volumes come to rest on one another, a fourth is laid on top, opens in the
 * middle and is leafed through, page by page, while the letters that German has and English has not rise from it. Built like a real case binding: boards that
 * stand out beyond the pages (squares), a round back with raised bands, a groove at the hinge, head band, page edges as
 * fine lines, a ribbon out of the gutter. A pencil leans at the pile.
 */
type Volume = { x: number; y: number; w: number; h: number; cover: string; shade: string; light: string; bands: number[]; label: number };
const PILE: Volume[] = [
  { x: 24, y: 162, w: 146, h: 20, cover: RED, shade: RED_D, light: "#FF8A8F", bands: [12, 96], label: 44 },
  { x: 35, y: 142.5, w: 128, h: 17.5, cover: GREEN, shade: GREEN_D, light: "#7ED6A3", bands: [11, 82], label: 36 },
  { x: 29, y: 123, w: 136, h: 17.5, cover: BLUE, shade: BLUE_D, light: BLUE_L, bands: [12, 90], label: 40 },
];
const BOARD = 3.2; // thickness of a cover board
/** A closed volume lying flat with its back to the left: two boards, the cloth of the back round the left end, the block between. */
const Closed = ({ x, y, w, h, cover, shade, light, bands, label }: Volume) => {
  const joint = x + w - 34; // here the cloth ends for our eye and the pages show
  const back = `M${joint} ${y} H${x + 8} Q${x} ${y} ${x} ${y + h / 2} Q${x} ${y + h} ${x + 8} ${y + h} H${joint} Z`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`${back} M${joint - 2} ${y} H${x + w} V${y + h} H${joint - 2} Z`} fill={INK} stroke={INK} strokeWidth="5" />
      {/* block of pages, set back from the boards, its sheets as even lines */}
      <path d={`M${joint} ${y + BOARD} H${x + w - 1.6} V${y + h - BOARD} H${joint} Z`} fill={PAPER} />
      {Array.from({ length: Math.round((h - 2 * BOARD) / 2.6) - 1 }, (_, i) => <path key={i} d={`M${joint} ${y + BOARD + 2.6 * (i + 1)} H${x + w - 1.6}`} stroke="#C9D1DF" strokeWidth="0.9" />)}
      <path d={`M${joint} ${y + BOARD} H${x + w - 1.6} v1.8 H${joint} Z`} fill={INK} opacity="0.18" />
      <path d={`M${x + w - 1.6} ${y + BOARD} V${y + h - BOARD} M${joint} ${y + BOARD} H${x + w} M${joint} ${y + h - BOARD} H${x + w}`} fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="butt" />
      {/* boards */}
      <path d={`M${joint} ${y} H${x + w} V${y + BOARD - 0.9} H${joint} Z`} fill={cover} />
      <path d={`M${joint} ${y + h - BOARD + 0.9} H${x + w} V${y + h} H${joint} Z`} fill={shade} />
      {/* back with bands, light above, shade below, label */}
      <path d={back} fill={cover} />
      <path d={`M${x + 0.6} ${y + h * 0.64} H${joint} V${y + h} H${x + 8} Q${x + 1.6} ${y + h} ${x + 0.6} ${y + h * 0.64} Z`} fill={shade} />
      <path d={`M${x + 9} ${y + 3} H${joint - 8}`} stroke={light} strokeWidth="1.9" />
      {bands.flatMap((dx) => [dx, dx + 5]).map((dx) => <path key={dx} d={`M${x + dx} ${y} V${y + h}`} stroke={YELLOW} strokeWidth="1.9" strokeLinecap="butt" />)}
      <path d={`M${joint - 4.6} ${y} V${y + h}`} stroke={shade} strokeWidth="2.2" strokeLinecap="butt" />
      <path d={`M${joint} ${y} V${y + h}`} stroke={INK} strokeWidth="2" strokeLinecap="butt" />
      <rect x={x + label} y={y + h * 0.24} width="36" height={h * 0.52} rx="1.6" fill={PAPER} stroke={INK} strokeWidth="1.7" />
      <path d={`M${x + label + 6} ${y + h / 2} h24`} stroke={INK} strokeWidth="1.8" />
    </g>
  );
};

/* the open book, seen from above at an angle; it lies on the blue volume */
const view = createView({ tilt: 47, far: 460, at: [98, 120] });
const [W, H] = [68, 84]; // page
const [CW, CH] = [77, 91]; // board
const IN = (CH - H) / 2;
const page = refine(roundRect(0, 0, W, H, [0, 1.2, 1.2, 0], 2), 6);
const pageBack = refine(roundRect(0, 0, W, H, [1.2, 0, 0, 1.2], 2), 6);
const board = refine(roundRect(0, 0, CW, CH, [0, 2.4, 2.4, 0], 3), 8);
const boardBack = refine(roundRect(0, 0, CW, CH, [2.4, 0, 0, 2.4], 3), 8);
/** Arch of the pages: they come steeply out of the gutter and fall to the edge. */
const arch = (u: number) => 8.6 * Math.sin(Math.PI * Math.min(1, (u / W) ** 0.55)) ** 1.1;
const lines = (from: number, top: number, count: number, long: number, short: number) => Array.from({ length: count }, (_, i): [number, number, number] => [from, top + i * 7, i === count - 1 ? short : long]);

const LeftPage = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={pageBack} fill={PAPER} />
    <Shape on={on} dots={refine(roundRect(8, 9, 25, 27, 1.6, 3), 5)} fill={RED} stroke={INK} width={1.7} />
    <Words on={on} u={16.5} v={22.8} size={12.6} anchor="middle" fill={PAPER}>Ä</Words>
    <PrintedLines on={on} lines={lines(30, 11.6, 3, 31, 22)} stroke={GREY} width={1.9} />
    <PrintedLines on={on} lines={lines(8, 35.6, 6, 53, 30)} stroke={GREY} width={1.9} />
    <PrintedLines on={on} lines={[[8, 78, 8]]} stroke="#C9D1DF" width={1.5} />
    <FoldShade on={on} u={W} height={H} side={-1} reach={9} opacity={0.06} />
    <Shape on={on} dots={pageBack} stroke={INK} width={2.4} />
  </>
);
const HILLS: Dot[] = [[31, 34], [41, 21], [47, 28], [52, 22], [61, 34]];
const RightPage = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={page} fill={PAPER} />
    <PrintedLines on={on} lines={lines(9, 11.6, 4, 16, 12)} stroke={GREY} width={1.9} />
    <Shape on={on} dots={refine(roundRect(31, 9, 61, 34, 1.6, 3), 5)} fill={SKY} />
    <Shape on={on} dots={ring(53.6, 15.4, 3, 16)} fill={YELLOW} stroke={INK} width={1} />
    <Shape on={on} dots={cutTo(HILLS, roundRect(31, 9, 61, 34, 1.6, 3))} fill={GREEN} stroke={INK} width={1.2} />
    <Shape on={on} dots={refine(roundRect(31, 9, 61, 34, 1.6, 3), 5)} stroke={INK} width={1.7} />
    <PrintedLines on={on} lines={lines(9, 42.6, 5, 52, 34)} stroke={GREY} width={1.9} />
    <PrintedLines on={on} lines={[[54, 78, 8]]} stroke="#C9D1DF" width={1.5} />
    <FoldShade on={on} u={0} height={H} side={1} reach={8} opacity={0.06} />
    <Shape on={on} dots={page} stroke={INK} width={2.4} />
  </>
);
const SHEETS = [0, 1, 2, 3];
const EVERY = 96; // ticks from one turned page to the next

export const BooksObject: Draw = ({ t }) => {
  const settle = (delay: number) => { const p = soft(t, delay, delay + 20); return { transform: `translate(100 ${(150 - (1 - p) * 46).toFixed(2)}) rotate(${((1 - p) * -5).toFixed(2)}) scale(${(0.2 + 0.8 * soft(p, 0, 0.7)).toFixed(4)}) translate(-100 -150)`, opacity: Math.min(1, p * 90) }; };
  const lay = soft(t, 16, 36);
  const open = soft(t, 26, 52);
  const breath = Math.sin(t / 23) * 0.5 * soft(t, 50, 90);
  const flip = loop(t, 58, EVERY);
  const going = soft(flip, 0.02, 0.62);
  const place = (side: 1 | -1, wide: number, height: number, inset: number, lift: number, isArched: boolean) => {
    const from = createLeaf(view, { angle: side > 0 ? 0 : 180 * open, lift, bend: 0, bottom: inset, wide, height, rise: isArched ? (u) => arch(u) * open + (side < 0 ? (1 - open) * 2 : 0) : undefined });
    return side > 0 ? from : backOf(from, wide);
  };
  const isUp = open > 0.5;
  const coverLift = 1.4 + 8.2 * (1 - open); // closed it rests on the pages, open on the volume below: one way down, no hop at the turning point
  const cover = place(-1, CW, CH, 0, coverLift, false);
  const spread = open > 0.02;
  const turning = createLeaf(view, { angle: 180 * going, lift: 7, bend: 34 * swell(flip / 0.62) * (going < 0.5 ? 1 : 0.6), bottom: IN, wide: W, height: H, rise: (u) => arch(u) * (1 - Math.sin(Math.PI * going)) });
  const [rx, ry] = view(2, 0, 1);
  const wave = Math.sin(t / 21) * 1.6;
  return (
    <>
      <path d="M12 184.5 H188" stroke={INK} strokeWidth="5" strokeLinecap="round" opacity={soft(t, 0, 12)} />
      {/* pencil: six-sided, sharpened end up, leaning against the pile */}
      <g {...growFrom(soft(t, 28, 48), 176.5, 184)}><g transform="translate(176.5 181.5) rotate(17)">
        <path d="M-4.4 0 V-44 L0 -56 L4.4 -44 V0 Q4.4 2 2.4 2 H-2.4 Q-4.4 2 -4.4 0 Z" fill={INK} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
        <path d="M-4.4 -44 L0 -56 L4.4 -44 Q3 -46.4 1.5 -44 Q0 -46.4 -1.5 -44 Q-3 -46.4 -4.4 -44 Z" fill="#F4D6AE" />
        <path d="M-1.5 -52 L0 -56 L1.5 -52 Z" fill={INK} />
        <path d="M-4.4 -44 Q-3 -46.4 -1.5 -44 V-10 H-4.4 Z" fill={YELLOW_L} /><path d="M-1.5 -44 Q0 -46.4 1.5 -44 V-10 H-1.5 Z" fill={YELLOW} /><path d="M1.5 -44 Q3 -46.4 4.4 -44 V-10 H1.5 Z" fill={YELLOW_D} />
        <path d="M-4.4 -10 H4.4 V-4.6 H-4.4 Z" fill="#C3CBD8" /><path d="M-4.4 -8.2 H4.4 M-4.4 -6.2 H4.4" stroke="#8D97A8" strokeWidth="0.9" />
        <path d="M-4.4 -4.6 H4.4 V0 Q4.4 2 2.4 2 H-2.4 Q-4.4 2 -4.4 0 Z" fill="#FF8A8F" />
      </g></g>
      {PILE.map((volume, i) => <g key={i} {...settle(i * 6)}><Closed {...volume} /></g>)}

      {/* the open book */}
      <g transform={`translate(${(100 - (1 - open) * 34).toFixed(2)} ${(110 - (1 - lay) * 40 + breath).toFixed(2)}) scale(${(0.2 + 0.8 * soft(lay, 0, 0.7)).toFixed(4)}) translate(-100 -110)`} opacity={Math.min(1, lay * 90)}>
        <path d={linePath([view(-CW * open + 6, -2), view(CW - 3, -2), view(CW - 3, 6), view(-CW * open + 6, 6)])} fill={INK} opacity="0.2" transform="translate(1 3)" />
        {/* boards and the round back between them */}
        <Shape on={place(1, CW, CH, 0, 0, false)} dots={board} fill={YELLOW} stroke={INK} width={4.6} />
        <Shape on={place(1, CW, CH, 0, 0, false)} dots={roundRect(CW - 5, 0, CW, CH)} within={board} fill={YELLOW_D} />
        {spread && isUp && <><Shape on={cover} dots={boardBack} fill={YELLOW} stroke={INK} width={4.6} /></>}
        {/* block: sheets under the top page on both sides, stepping out evenly */}
        {[1, -1].map((side) => (side < 0 && !isUp ? null : SHEETS.map((i) => {
          const at = place(side as 1 | -1, W, H, IN, 1.4 + i * 1.35, true);
          const step = (SHEETS.length - i) * 0.55;
          return <Shape key={`${side}${i}`} on={(u, v) => at(side > 0 ? u + step : u - step, v + step * 0.3)} dots={side > 0 ? page : pageBack} fill={i % 2 ? "#E9EDF4" : PAPER} stroke={INK} width={i === 0 ? 2.4 : 0.55} />;
        })))}
        {spread && <RightPage on={place(1, W, H, IN, 6.8, true)} />}
        {spread && isUp && <LeftPage on={place(-1, W, H, IN, 6.8, true)} />}
        {/* the cover while it still stands on the right: front with title and corners */}
        {!isUp && (() => {
          const front = createLeaf(view, { angle: 180 * open, lift: coverLift, bend: 8 * swell(open), bottom: 0, wide: CW, height: CH });
          return (
            <>
              <Shape on={front} dots={board} fill={YELLOW} />
              <Shape on={front} dots={roundRect(0, 0, 7, CH)} within={board} fill={YELLOW_D} />
              <Shape on={front} dots={roundRect(18, 16, 62, 44, 2)} fill={PAPER} stroke={INK} width={2} />
              <Words on={front} u={40} v={36.4} size={18} anchor="middle" length={34}>Ä Ö Ü</Words>
              <PrintedLines on={front} lines={[[26, 58, 28], [31, 66, 18]]} stroke={INK} width={2.4} />
              <Shape on={front} dots={board} stroke={INK} width={4.6} />
            </>
          );
        })()}
        {/* the page on its way over */}
        {flip > 0 && going > 0 && going < 1 && (
          going < 0.5
            ? <RightPage on={turning} />
            : <LeftPage on={backOf(turning, W)} />
        )}
        {/* ribbon: out of the gutter, over the edge of the board, down in front of the pile */}
        <g transform={`translate(0 ${ry - 4}) scale(1 ${soft(open, 0.75, 1).toFixed(4)}) translate(0 ${4 - ry})`}>
          <path d={`M${rx - 2.6} ${ry - 4} H${rx + 3.4} Q${rx + 5 + wave * 0.5} ${ry + 9} ${rx + 4 + wave} ${ry + 25} L${rx + 0.6 + wave} ${ry + 21} L${rx - 2.8 + wave} ${ry + 25} Q${rx - 1 + wave * 0.5} ${ry + 9} ${rx - 2.6} ${ry - 4} Z`} fill={RED} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d={`M${rx + 1.8} ${ry - 1} Q${rx + 3.2 + wave * 0.5} ${ry + 9} ${rx + 2.4 + wave} ${ry + 20}`} fill="none" stroke={RED_D} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </g>
      {/* letters that rise from the pages */}
      {["ä", "ß", "ö", "ü"].map((letter, i) => {
        const p = loop(t, 52 + i * 15, 120);
        if (p <= 0) return null;
        const [x, y] = [58 + i * 27 + Math.sin(p * 5 + i) * 5, 44 - p * 30];
        return <text key={letter} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={18} fill={[BLUE, RED, GREEN_D, INK][i]} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(Math.sin(p * 4 + i) * 9).toFixed(2)}) scale(${Math.min(1, swell(p) * 1.8).toFixed(4)})`}>{letter}</text>;
      })}
    </>
  );
};
