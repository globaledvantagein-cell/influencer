import { BLUE, BLUE_D, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { soft } from "./calm";
import { swell } from "./motion";
import { PrintedLines, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createTurn, cutTo, drawOn, layOn, ring, roundRect, straight } from "./paperShapes";

/**
 * Ticket: a boarding pass on card stock, 187 x 83 mm, with a stub of 51 mm behind a row of holes; half-round notches show
 * where it tears. It slides in, the plane flies its route on it and stops short of the airport's dot, a red reading light
 * passes over the code once, the lamp field turns green, and the stub bends at its holes as if a hand tried it. The two
 * halves share the line of holes, so nothing opens between them.
 */
const [W, H, R] = [174, 90, 8];
const TEAR = 121; // where the holes are
const NOTCH = 5.6;
const HEADER = 20;
/** Quarter of a notch, bitten out of a corner at (u, v): from one edge round to the other. */
const bite = (u: number, v: number, from: number, to: number): Dot[] => Array.from({ length: 7 }, (_, i) => { const a = ((from + ((to - from) * i) / 6) * Math.PI) / 180; return [u + Math.cos(a) * NOTCH, v + Math.sin(a) * NOTCH]; });
const round = roundRect(0, 0, W, H, R, 7);
const half = round.length / 4;
const main: Dot[] = [...round.slice(0, half), ...bite(TEAR, 0, 180, 90), ...bite(TEAR, H, 270, 180), ...round.slice(half * 3)];
const stub: Dot[] = [...bite(TEAR, 0, 90, 0), ...round.slice(half, half * 3), ...bite(TEAR, H, 360, 270)];

/* the route: an arc between two dots */
const [FROM, TO]: Dot[] = [[20, 52], [103, 52]];
const RISE = 19;
const routeAt = (p: number): Dot => [FROM[0] + (TO[0] - FROM[0]) * p, FROM[1] - 4 * RISE * p * (1 - p)];
const [START, STOP] = [0.15, 0.84];
const BARS = [2.4, 1, 1.6, 1, 3, 1.2, 1, 2.2, 1, 1.6, 2.6, 1];

export const TicketObject: Draw = ({ t }) => {
  const come = soft(t, 0, 28);
  const route = soft(t, 20, 60);
  const scan = soft(t, 56, 96);
  const isRead = soft(t, 92, 108);
  const live = soft(t, 60, 110);
  // the stub is bent up at the holes and springs back; later a small draught moves it
  const bend = -swell((t - 104) / 56) * 26 - live * (1 + Math.sin(t / 24)) * 2.4;
  const turned = createTurn({ at: [100 - (1 - come) * 46, 101], yaw: (1 - come) * 24 + Math.sin(t / 37) * 5 * live, pitch: -10 + Math.sin(t / 45) * 3 * live, roll: -10 + (1 - come) * -5, far: 620 });
  const flatAt = (depth: number): Place => (u, v) => turned(u - W / 2, v - H / 2, -depth);
  const [bs, bc] = [Math.sin((bend * Math.PI) / 180), Math.cos((bend * Math.PI) / 180)];
  const stubAt = (depth: number): Place => (u, v) => turned(TEAR + (u - TEAR) * bc - W / 2, v - H / 2, -(u - TEAR) * bs - depth);
  const [on, over] = [flatAt(0), stubAt(0)];
  const p = START + (STOP - START) * route;
  const [px, py] = routeAt(p);
  const [qx, qy] = routeAt(p + 0.01);
  const heading = (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
  const way = (a: number, b: number) => Array.from({ length: 31 }, (_, i) => routeAt(a + ((b - a) * i) / 30));
  let barAt = 131;
  const bars = [...BARS, ...BARS.slice(2, 8)].map((width) => { const u = barAt; barAt += width + 0.9; return [u, width]; }).filter(([u, width]) => u + width < W - 9);
  const scanV = 14 + 44 * scan;
  return (
    <g opacity={soft(t, 0, 14)}>
      {/* the thin shadow it throws while it hovers over the table */}
      <g transform="translate(6 9)" opacity="0.15"><path d={drawOn(flatAt(4), main)} fill={INK} /><path d={drawOn(stubAt(4), stub)} fill={INK} /></g>
      {/* card stock: the grey middle layer shows below */}
      {[1.6, 0.8].map((depth) => <g key={depth} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round"><path d={drawOn(flatAt(depth), main)} /><path d={drawOn(stubAt(depth), stub)} /></g>)}
      <Shape on={on} dots={main} fill={PAPER} stroke={INK} width={5} />
      <Shape on={over} dots={stub} fill={YELLOW} stroke={INK} width={5} />
      <Shape on={on} dots={main} fill={PAPER} />
      <Shape on={over} dots={stub} fill={YELLOW} />

      {/* main part */}
      <Shape on={on} dots={cutTo(main, roundRect(-1, -1, W, HEADER))} fill={BLUE} />
      <Shape on={on} dots={cutTo(main, roundRect(TEAR - 15, -1, TEAR, HEADER))} fill={BLUE_D} />
      <Stroke on={on} dots={straight([0, HEADER], [TEAR, HEADER])} width={2.4} cap="butt" />
      <Words on={on} u={8} v={14.6} size={12.4} fill={PAPER} spacing={0.8}>BOARDING PASS</Words>
      <g transform={layOn(on, 109.6, 11)}><path d="M-7 0 Q-7 -1.4 -5 -1.4 H-1.6 L-3.6 -6 H-1.6 L2.4 -1.4 H4.6 L5.8 -3.6 H7.2 L6.8 0 L7.2 3.6 H5.8 L4.6 1.4 H2.4 L-1.6 6 H-3.6 L-1.6 1.4 H-5 Q-7 1.4 -7 0 Z" fill={YELLOW} transform="scale(-0.92 0.92)" /></g>
      <Shape on={on} dots={cutTo(main, roundRect(TEAR - 5, HEADER + 1.2, TEAR, H))} fill={PAPER_D} />
      {/* route */}
      <Stroke on={on} dots={way(0.08, 0.92)} stroke={GREY} width={1.8} dash="0.1 4" />
      <Stroke on={on} dots={way(0.08, p)} stroke={BLUE} width={2.8} />
      <Shape on={on} dots={ring(...FROM, 4)} fill={INK} />
      <Shape on={on} dots={ring(...FROM, 1.5, 12)} fill={PAPER} />
      <Shape on={on} dots={ring(...TO, 4.4 + swell((t - 56) / 40) * 1.6)} fill={RED} stroke={INK} width={2.2} />
      <Shape on={on} dots={ring(...TO, 1.5, 12)} fill={PAPER} />
      <g transform={`${layOn(on, px, py)} rotate(${heading})`}>
        <path d="M9 0 Q9 -1.8 6.4 -1.8 H2.4 L-2.4 -8.4 H-4.8 L-2.6 -1.8 H-6.4 L-8 -4.6 H-9.8 L-9 0 L-9.8 4.6 H-8 L-6.4 1.8 H-2.6 L-4.8 8.4 H-2.4 L2.4 1.8 H6.4 Q9 1.8 9 0 Z" fill={INK} stroke={PAPER} strokeWidth="1.6" paintOrder="stroke" strokeLinejoin="round" />
      </g>
      {/* fields: label and value */}
      <PrintedLines on={on} lines={[[10, 61.4, 12], [43, 61.4, 10], [70, 61.4, 9], [94, 61.4, 11], [10, 74.4, 15], [70, 74.4, 10]]} stroke={GREY} width={1.4} />
      <PrintedLines on={on} lines={[[10, 66.6, 24], [43, 66.6, 17], [70, 66.6, 14], [94, 66.6, 14], [10, 79.6, 46], [70, 79.6, 20]]} stroke={INK} width={3} />
      {/* lamp field: green once it has been read */}
      <Shape on={on} dots={roundRect(97, 73, 109, 82, 2)} fill={PAPER} stroke={INK} width={1.8} />
      <g opacity={isRead}><Shape on={on} dots={roundRect(97, 73, 109, 82, 2)} fill={GREEN} stroke={INK} width={1.8} /><Stroke on={on} dots={[[100, 77.6], [102.2, 79.8], [106, 75.4]]} stroke={PAPER} width={1.8} /></g>

      {/* stub: code with quiet space round it, lines; darker where it bends away from the light */}
      <Shape on={over} dots={cutTo(stub, roundRect(W - 7, 0, W, H))} fill={YELLOW_D} />
      <Stroke on={over} dots={[[TEAR + 9, 4.4], [W - 14, 4.4]]} stroke={YELLOW_L} width={2} />
      <Shape on={over} dots={roundRect(128.6, 10, W - 6.6, 60, 2)} fill={PAPER} stroke={INK} width={1.6} />
      <path d={bars.map(([u, width]) => drawOn(over, [[u, 14], [u + width, 14], [u + width, 56], [u, 56]])).join(" ")} fill={INK} />
      <PrintedLines on={over} lines={[[129.6, 68.4, 15], [150, 68.4, 12]]} stroke="#A97C10" width={1.4} />
      <PrintedLines on={over} lines={[[129.6, 74, 13], [150, 74, 15], [129.6, 81, 34]]} stroke={INK} width={2.8} />
      <Shape on={over} dots={stub} fill={INK} opacity={Math.min(0.16, Math.abs(bend) * 0.007)} />
      {/* reading light */}
      {scan > 0 && scan < 1 && (
        <g opacity={swell(scan) ** 0.5}>
          <Shape on={over} dots={roundRect(129.6, Math.max(11, scanV - 5), W - 7.6, scanV, 0)} fill={RED} opacity={0.22} />
          <Stroke on={over} dots={[[126.4, scanV], [W - 4.4, scanV]]} stroke={RED} width={2.4} />
        </g>
      )}
      {/* holes along the tear */}
      <Stroke on={on} dots={straight([TEAR, NOTCH + 1.6], [TEAR, H - NOTCH - 1], 2)} stroke={INK} width={1.8} dash="3 3.4" cap="butt" />
    </g>
  );
};
