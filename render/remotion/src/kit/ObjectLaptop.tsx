import { BLUE, BLUE_D, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, SKY, YELLOW, YELLOW_L } from "./objectStyle";
import { blend, lamp, soft } from "./calm";
import { swell } from "./motion";
import { PrintedLines, Shape } from "./PaperParts";
import { type Dot, type Place, createView, linePath, roundRect } from "./paperShapes";

/**
 * Laptop: the lid opens, the screen lights up, a list of job rows glides in, a pointer moves to one row and presses it;
 * the row turns yellow and gets its tick. The base lies in true perspective: four rows of keys with a long space bar, a
 * trackpad, a hinge, the notch to open it, rubber feet; the lid has a thin bezel with a camera.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const plain: Place = (u, v) => [u, v];
const view = createView({ tilt: 34, far: 420, at: [100, 181] });
const [HALF, DEEP] = [82, 62]; // half the width and the depth of the base
const base: Place = (u, v) => view(u, v);
const METAL = "#DDE3EE";
const METAL_D = "#B4BECE";
const RIM = roundRect(-HALF, 0, HALF, DEEP, 5, 5);
/** Keys row by row, from the back: how wide each is, in parts of a normal key. */
const KEY_ROWS = [Array(13).fill(1), [1.5, ...Array(10).fill(1), 1.5], [1.8, ...Array(9).fill(1), 2.2], [1.4, 1, 1, 6.2, 1, 1, 1.4]].map((row: number[]) => {
  const unit = 138 / row.reduce((sum, w) => sum + w, 0);
  let u = -69;
  return row.map((w) => { const from = u; u += w * unit; return [from + 0.8, u - 0.8]; });
});
const SCREEN = { x: 32, y: 22, wide: 136, high: 91 };
const BAR = 13;
const TILES = [SKY, INK, "#D5F0E0", "#FBD5D7"];
const TILE_INK = [BLUE_D, YELLOW, GREEN, RED];

export const LaptopObject: Draw = ({ t }) => {
  const lid = soft(t, 0, 30);
  const press = swell((t - 58) / 16);
  const chosen = soft(t, 64, 80);
  const way = soft(t, 34, 60);
  const idle = soft(t, 100, 130) * Math.sin(t / 25) * 1.4;
  const [px, py] = [142 - 40 * way + idle, 87 - 15 * way - Math.sin(Math.PI * way) * 6 + idle * 0.5];
  const typed = t > 22 && t < 60 ? Math.floor((t - 22) / 6) : -1;
  const hinge = 126;
  const drop = view(0, DEEP)[1] - hinge - 0.6; // the lid stands on the hinge of the base
  const { x, y, wide, high } = SCREEN;
  return (
    <>
      {/* lid, opening about its lower edge */}
      <g transform={`translate(0 ${(hinge + drop).toFixed(2)}) scale(1 ${(0.05 + 0.95 * lid).toFixed(4)}) translate(0 ${-hinge})`}>
        <rect x="26" y="14" width="148" height="112" rx="8" fill="#39404F" {...line} strokeWidth="5" />
        <path d="M36 17.6 H120" stroke="#6C7795" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="100" cy="18.4" r="1.7" fill="#6C7795" stroke={INK} strokeWidth="0.8" />
        <rect x={x} y={y} width={wide} height={high} rx="2.4" fill={blend(soft(t, 15, 33), "#2B3350", PAPER)} />
        <g opacity={soft(t, 20, 36)}>
          {/* window: head with address field, side column, rows */}
          <path d={`M${x} ${y + BAR} V${y + 2.4} Q${x} ${y} ${x + 2.4} ${y} H${x + wide - 2.4} Q${x + wide} ${y} ${x + wide} ${y + 2.4} V${y + BAR} Z`} fill={BLUE} />
          {[RED, YELLOW, GREEN].map((colour, i) => <circle key={colour} cx={x + 6 + i * 5.4} cy={y + 6.5} r="1.8" fill={colour} stroke={INK} strokeWidth="0.7" />)}
          <rect x={x + 24} y={y + 3} width="76" height="7" rx="3.5" fill={PAPER} /><path d={`M${x + 29} ${y + 6.5} h${(30 * soft(t, 24, 50)).toFixed(2)}`} stroke={GREY} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx={x + 126} cy={y + 6.5} r="3.4" fill={SKY} />
          <path d={`M${x} ${y + BAR} H${x + 26} V${y + high} H${x + 2.4} Q${x} ${y + high} ${x} ${y + high - 2.4} Z`} fill="#EEF1F7" />
          {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={x + 4.4} y={y + 20 + i * 11} width="5" height="5" rx="1.2" fill={i === 1 ? BLUE : "#C2C9D6"} /><path d={`M${x + 12.6} ${y + 22.5 + i * 11} h${[9, 7, 10, 6, 8][i]}`} stroke={i === 1 ? BLUE : "#C2C9D6"} strokeWidth="1.8" strokeLinecap="round" /></g>)}
          {[0, 1, 2, 3].map((i) => {
            const row = soft(t, 20 + i * 4, 40 + i * 4);
            const hit = i === 1 ? chosen : 0;
            const top = y + 17.6 + i * 18;
            return (
              <g key={i} opacity={row} transform={`translate(0 ${((1 - row) * 7).toFixed(3)})`}>
                <rect x={x + 31} y={top} width="100" height="15.4" rx="2.8" fill={blend(hit, PAPER, YELLOW)} stroke={blend(hit, "#C2C9D6", INK)} strokeWidth={1.1 + hit * 0.8} />
                {hit > 0 && <path d={`M${x + 34} ${top + 2.2} h70`} stroke={YELLOW_L} strokeWidth="1.3" strokeLinecap="round" opacity={hit} />}
                <rect x={x + 34.4} y={top + 3.2} width="9" height="9" rx="2" fill={TILES[i]} stroke={INK} strokeWidth="1" />
                <path d={["M-1.6 -1.6 L-3 0 L-1.6 1.6 M1.6 -1.6 L3 0 L1.6 1.6", "M-2.6 -0.6 H2.6 V2.4 H-2.6 Z M-1 -0.8 V-2.2 H1 V-0.8", "M-2.4 0.4 L-0.6 2 L2.6 -2", "M0 -2.6 V2.6 M-2.6 0 H2.6"][i]} transform={`translate(${x + 38.9} ${top + 7.7})`} fill="none" stroke={TILE_INK[i]} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                <PrintedLines on={plain} lines={[[x + 48, top + 5.2, [44, 36, 50, 30][i]]]} stroke={blend(hit, "#7F899B", INK)} width={2.5} />
                <PrintedLines on={plain} lines={[[x + 48, top + 10.4, [26, 40, 22, 34][i]]]} stroke={blend(hit, "#C2C9D6", "#6B4B00")} width={1.7} />
                {i !== 1 && <rect x={x + 113} y={top + 5} width="14" height="5.4" rx="2.7" fill="#E6EAF1" />}
              </g>
            );
          })}
          {chosen > 0 && (
            <g transform={`translate(${x + 122} ${y + 43.3}) scale(${(0.15 + 0.85 * chosen).toFixed(4)})`}>
              <circle r="5.4" fill={GREEN} stroke={INK} strokeWidth="1.6" />
              <path d="M-2.4 0.2 L-0.6 2 L2.6 -2" fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - soft(t, 68, 88)} />
            </g>
          )}
        </g>
        <path d={`M${x + 100} ${y + 1} H${x + 118} L${x + 78} ${y + high - 1} H${x + 60} Z`} fill={PAPER} opacity={0.1 + 0.08 * lamp(t, 170)} />
        <rect x={x} y={y} width={wide} height={high} rx="2.4" fill="none" stroke={INK} strokeWidth="2" />
      </g>
      {/* base: front edge, top, hinge */}
      <path d={linePath([view(-HALF + 4, 0, -7), view(HALF - 4, 0, -7), view(HALF, 4), view(HALF, DEEP - 4), view(HALF - 5, DEEP), view(-HALF + 5, DEEP), view(-HALF, DEEP - 4), view(-HALF, 4)])} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d={linePath([view(-HALF + 0.6, 3), view(HALF - 0.6, 3), view(HALF - 4, 0, -6.4), view(-HALF + 4, 0, -6.4)])} fill={METAL_D} />
      <Shape on={base} dots={RIM} fill={METAL} />
      <Shape on={base} dots={roundRect(HALF - 9, 0, HALF, DEEP)} within={RIM} fill="#CBD3E0" />
      <path d={linePath([view(-HALF + 5, 0.4), view(HALF - 5, 0.4)], true)} stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" />
      <Shape on={base} dots={roundRect(-64, DEEP - 4.4, 64, DEEP + 1.4, 1)} fill="#39404F" stroke={INK} width={1.6} />
      {/* well with the keys; the row nearest to us holds the space bar */}
      <Shape on={base} dots={roundRect(-71.5, 23, 71.5, 55.4, 2, 3)} fill="#39404F" stroke={INK} width={1.8} />
      {KEY_ROWS.map((row, r) => row.map(([a, b], k) => {
        const isDown = typed >= 0 && (typed * 5 + 3) % row.length === k && typed % 4 === r;
        const [v0, v1] = [54 - r * 7.6 - 6, 54 - r * 7.6];
        const key: Dot[] = [[a, v1], [b, v1], [b, v0], [a, v0]];
        return <Shape key={`${r}${k}`} on={base} dots={key} fill={isDown ? "#8D97A8" : r === 0 || k === 0 || k === row.length - 1 ? "#A9B4C6" : PAPER_D} />;
      }))}
      <Shape on={base} dots={roundRect(-22, 3.6, 22, 19.6, 2, 3)} fill="#CBD3E0" stroke="#8D97A8" width={1.4} />
      <Shape on={base} dots={RIM} stroke={INK} width={2.6} />
      {/* the notch at the front, where a thumb opens it */}
      <path d={linePath([view(-13, 0, -0.4), view(13, 0, -0.4), view(10, 0, -3.4), view(-10, 0, -3.4)])} fill="#8D97A8" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      {/* pointer */}
      <g transform={`translate(${px.toFixed(3)} ${(py + drop).toFixed(3)}) scale(${((1 - 0.12 * press) * (0.2 + 0.8 * soft(t, 30, 46))).toFixed(4)})`} opacity={t < 30 ? 0 : 1}>
        {press > 0 && <circle r={4 + press * 6} fill="none" stroke={BLUE} strokeWidth="1.8" opacity={press} />}
        <path d="M0 0 V20 L5.4 14.8 L9.2 23.4 L13 21.8 L9.4 13.4 H16.4 Z" fill={INK} stroke={PAPER} strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    </>
  );
};
