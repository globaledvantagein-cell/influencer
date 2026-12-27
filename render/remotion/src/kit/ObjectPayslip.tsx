import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, beat } from "./objectStyle";
import { blend, soft } from "./calm";
import { swell } from "./motion";
import { PrintedLines, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createTurn, cutTo, drawOn, layOn, refine, ring, roundRect, straight } from "./paperShapes";

/**
 * Payslip: the monthly sheet as it comes out of the printer, with punched feed strips that are torn off (one hole every
 * half inch). Three parts as the trade regulation asks for: head, earnings and deductions, payout. The gross bar gets shorter by a
 * piece for each deduction; the piece travels down into its row, inside the table, and what is left of the bar drops into
 * the box for the net pay. No amounts: the lengths tell the story.
 */
const [W, H] = [124, 164];
const EDGE = 11; // feed strip with holes
const [LEFT, RIGHT] = [EDGE + 6, W - EDGE - 6];
const sheet = refine(roundRect(0, 0, W, H, 2, 3), 8);
const HOLES = Array.from({ length: 12 }, (_, i) => 9 + i * ((H - 18) / 11));
/* the bars: what each piece takes from the gross */
const BAR: Dot = [58, RIGHT - 1.5];
const FULL = BAR[1] - BAR[0];
const CUTS = [{ name: "Steuern", share: 0.19 }, { name: "Krankenkasse", share: 0.14 }, { name: "Rente", share: 0.11 }];
const ROW = { gross: 63, cut: [79, 93, 107], net: 127 };
const THICK = 8.4;
const NET = 1 - CUTS.reduce((sum, { share }) => sum + share, 0);

export const PayslipObject: Draw = ({ t }) => {
  const come = soft(t, 0, 24);
  const live = soft(t, 60, 110);
  const slides = CUTS.map((_, i) => soft(t, 22 + i * 10, 50 + i * 10));
  const drop = soft(t, 62, 86);
  const glow = swell((t - 84) / 40);
  const air = swell(beat(t, 120, 150, 100));
  const turned = createTurn({ at: [100, 101 - (1 - come) * 54], yaw: Math.sin(t / 43) * 6 * live, pitch: -5, roll: -2.4 - (1 - come) * 4, far: 640 });
  const on: Place = (u, v) => { const low = Math.max(0, (v - 70) / 94) ** 2; return turned(u - W / 2, v - H / 2, low * (3 + 11 * air + (1 - come) * 26)); };
  const bar = (u: number, v: number, long: number, fill: string, shade: string, key: string) => {
    const shape = roundRect(u, v, u + long, v + THICK, 2, 4);
    return (
      <g key={key}>
        <Shape on={on} dots={shape} fill={fill} />
        <Shape on={on} dots={roundRect(u, v + THICK * 0.62, u + long, v + THICK)} within={shape} fill={shade} />
        <Shape on={on} dots={shape} stroke={INK} width={1.5} />
      </g>
    );
  };
  // how much of the gross bar is still there, and where each piece begins on it
  const starts = CUTS.map((_, i) => 1 - CUTS.slice(0, i + 1).reduce((sum, { share }) => sum + share, 0));
  const left = 1 - CUTS.reduce((sum, { share }, i) => sum + share * soft(slides[i], 0, 0.16), 0);
  return (
    <g opacity={soft(t, 0, 12)}>
      <g transform="translate(5 6)" opacity="0.13"><path d={drawOn(on, sheet)} fill={INK} /></g>
      <Shape on={on} dots={sheet} fill={PAPER} />
      {/* feed strips: slightly darker, holes, the line where they tear off */}
      {[0, W - EDGE].map((u) => (
        <g key={u}>
          <Shape on={on} dots={refine(roundRect(u, 0, u + EDGE, H), 9)} within={sheet} fill="#EEF1F7" />
          {HOLES.map((v) => <Shape key={v} on={on} dots={ring(u ? W - 6.7 : 6.7, v, 1.7, 14)} fill="#C9D1DF" stroke={INK} width={1.2} />)}
        </g>
      ))}
      {[EDGE, W - EDGE].map((u) => <Stroke key={u} on={on} dots={straight([u, 1], [u, H - 1], 14)} stroke={GREY} width={1.1} dash="2.4 2.2" cap="butt" />)}

      {/* head: name of the sheet, a small chart as mark, who and which month as lines */}
      <Shape on={on} dots={roundRect(EDGE + 1, 2, W - EDGE - 1, 24)} within={cutTo(sheet, roundRect(0, 0, W, H))} fill={BLUE} />
      <Shape on={on} dots={roundRect(W - EDGE - 8, 2, W - EDGE - 1, 24)} fill={BLUE_D} />
      <Shape on={on} dots={roundRect(LEFT, 7, LEFT + 13, 20, 2, 3)} fill={PAPER} stroke={INK} width={1.8} />
      <Stroke on={on} dots={[[LEFT + 3.6, 17], [LEFT + 3.6, 14]]} stroke={BLUE} width={2.2} cap="butt" />
      <Stroke on={on} dots={[[LEFT + 6.6, 17], [LEFT + 6.6, 10]]} stroke={BLUE} width={2.2} cap="butt" />
      <Stroke on={on} dots={[[LEFT + 9.6, 17], [LEFT + 9.6, 12.4]]} stroke={GREEN} width={2.2} cap="butt" />
      <Words on={on} u={LEFT + 18} v={14.8} size={9.6} fill={PAPER} length={58}>GEHALTSABRECHNUNG</Words>
      <PrintedLines on={on} lines={[[LEFT + 18.6, 19.2, 30]]} stroke={BLUE_L} width={1.6} />
      <PrintedLines on={on} lines={[[LEFT, 31, 34], [LEFT, 36.6, 26], [LEFT, 42.2, 30], [78, 31, 28], [78, 36.6, 20], [78, 42.2, 25]]} stroke={GREY} width={1.8} share={soft(t, 4, 20)} />

      {/* the table: ruled, every second row tinted */}
      <Shape on={on} dots={refine(roundRect(LEFT - 3, 50, RIGHT + 3, 119, 1.6, 3), 9)} fill={PAPER} stroke={INK} width={2} />
      {[ROW.cut[0], ROW.cut[2]].map((v) => <Shape key={v} on={on} dots={roundRect(LEFT - 2, v - 3.2, RIGHT + 2, v + THICK + 2.6)} fill="#F1F4F9" />)}
      <Shape on={on} dots={roundRect(LEFT - 2, 51, RIGHT + 2, 57.4)} fill={PAPER_D} />
      <PrintedLines on={on} lines={[[LEFT + 1, 54.2, 18], [BAR[0], 54.2, 14], [88, 54.2, 16]]} stroke={GREY} width={1.5} />
      <Stroke on={on} dots={straight([LEFT - 3, 57.6], [RIGHT + 3, 57.6])} width={1.4} cap="butt" />
      <Stroke on={on} dots={straight([LEFT - 3, 75], [RIGHT + 3, 75])} width={1.4} cap="butt" />
      <Stroke on={on} dots={straight([BAR[0] - 4, 50.6], [BAR[0] - 4, 118.4])} stroke={GREY} width={1.1} cap="butt" />
      <Words on={on} u={LEFT} v={ROW.gross + 7} size={8.8}>Brutto</Words>
      {CUTS.map(({ name }, i) => <Words key={name} on={on} u={LEFT} v={ROW.cut[i] + 6.6} size={7.4} weight={600} fill={blend(soft(slides[i], 0.3, 1), "#5E6878", RED_D)} length={name.length > 8 ? 33 : undefined}>{name}</Words>)}

      {/* gross bar: the outline stays as long as it was */}
      <Shape on={on} dots={roundRect(BAR[0], ROW.gross, BAR[1], ROW.gross + THICK, 2, 4)} stroke={GREY} width={1.2} />
      {bar(BAR[0], ROW.gross, FULL * left, "#39404F", INK, "gross")}
      {/* the pieces on their way into their rows */}
      {CUTS.map(({ share, name }, i) => {
        const p = slides[i];
        if (p <= 0) return null;
        const u = BAR[0] + FULL * starts[i] * (1 - soft(p, 0.12, 0.95));
        return bar(u, ROW.gross + (ROW.cut[i] - ROW.gross) * soft(p, 0.05, 1), FULL * share, blend(p * 1.6, "#39404F", RED), blend(p * 1.6, INK, RED_D), name);
      })}
      {CUTS.map(({ share, name }, i) => <Stroke key={name} on={on} dots={[[BAR[0] + FULL * share + 5, ROW.cut[i] + THICK / 2], [BAR[0] + FULL * share + 10, ROW.cut[i] + THICK / 2]]} stroke={RED} width={2} opacity={soft(slides[i], 0.75, 1)} />)}

      {/* payout: what is left drops into the yellow box */}
      <Shape on={on} dots={roundRect(LEFT - 3, ROW.net - 4, RIGHT + 3, ROW.net + 17, 2.4, 4)} fill={YELLOW} />
      <Shape on={on} dots={roundRect(LEFT - 3, ROW.net + 13.4, RIGHT + 3, ROW.net + 17)} within={roundRect(LEFT - 3, ROW.net - 4, RIGHT + 3, ROW.net + 17, 2.4, 4)} fill={YELLOW_D} />
      <Shape on={on} dots={roundRect(LEFT - 3, ROW.net - 4, RIGHT + 3, ROW.net + 17, 2.4, 4)} stroke={INK} width={2.8} />
      <Words on={on} u={LEFT + 1} v={ROW.net + 9.4} size={11.4}>Netto</Words>
      {drop > 0 && (
        <g>
          {glow > 0 && <Shape on={on} dots={roundRect(BAR[0] - 1.6 - glow, ROW.net + 0.2 - glow, BAR[0] + FULL * NET + 1.6 + glow, ROW.net + THICK + 3.8 + glow, 3, 4)} fill={PAPER} opacity={glow * 0.75} />}
          {bar(BAR[0], ROW.gross + (ROW.net + 2 - ROW.gross) * drop, FULL * NET, blend(drop, "#39404F", GREEN), blend(drop, INK, GREEN_D), "net")}
          <g transform={layOn(on, BAR[1] - 5, ROW.net + 6.4)} opacity={soft(drop, 0.8, 1)}><path d="M-4.6 0.2 L-1.4 3.4 L4.8 -3.8" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></g>
        </g>
      )}
      <PrintedLines on={on} lines={[[LEFT, 150, 52], [LEFT, 155.4, 40], [84, 150, 23]]} stroke={GREY} width={1.5} />
      <Shape on={on} dots={sheet} stroke={INK} width={5} />
    </g>
  );
};
