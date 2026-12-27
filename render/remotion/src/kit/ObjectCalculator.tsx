import { BLUE, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { lamp, soft } from "./calm";
import { swell } from "./motion";
import { Shape } from "./PaperParts";
import { type Dot, type Place, linePath, roundRect } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Calculator with a printer (tax, net pay, costs), as it stands on an office desk: a paper roll between two arms, the strip comes out of
 * the slot behind a saw-toothed tear bar, a sloping hood with solar cell and display, sixteen keys with a travel of their
 * own. Seven times eight is typed key by key, the strip prints it line by line, is torn off, and it starts again.
 */
const NAVY = "#1C2E57";
const NAVY_D = "#111D3A";
const NAVY_L = "#3B5488";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const LCD = "#CFE8D5";
const LOOP = 200;
const plain: Place = (u, v) => [u, v];
const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", "%", "=", "+"];
const PRESSES: [string, number][] = [["7", 14], ["×", 26], ["8", 38], ["=", 52]];
const SHOWN = ["7", "7×", "7×8", "56"];
const [X0, X1, Y0, Y1] = [45, 155, 60, 183];
const body = roundRect(X0, Y0, X1, Y1, [10, 10, 13, 13], 7);
const SLOT = 55; // the strip comes out here
const TEETH = Array.from({ length: 17 }, (_, i): Dot => [76 + i * 3, i % 2 ? SLOT + 0.4 : SLOT - 2]);

/** A coin that turns on its upright axis: far rim, near face, the edge between them. */
const TurningCoin = ({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) => {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const [wide, half] = [Math.max(0.4, Math.abs(c) * r), Math.abs(s) * 1.7];
  const side = s * c >= 0 ? 1 : -1; // on which side the edge shows
  const outline = (grow: number) => <><ellipse cx={-side * half} rx={wide + grow} ry={r + grow} /><ellipse cx={side * half} rx={wide + grow} ry={r + grow} /><rect x={-half} y={-r - grow} width={half * 2} height={(r + grow) * 2} /></>;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g fill={INK}>{outline(1.7)}</g>
      <g fill={YELLOW_D}>{outline(0)}</g>
      <ellipse cx={-side * half} rx={wide} ry={r} fill={YELLOW} />
      <ellipse cx={-side * half} rx={wide * 0.8} ry={r * 0.8} fill="none" stroke={YELLOW_D} strokeWidth="1.2" />
      <g transform={`translate(${-side * half} 0) scale(${(wide / r).toFixed(4)} 1)`}><path d="M4 -4.8 A6.2 6.2 0 1 0 4 4.8 M-7.2 -1.8 H2 M-7.2 1.8 H1" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /></g>
    </g>
  );
};
const StackedCoin = ({ y, dx }: { y: number; dx: number }) => (
  <g transform={`translate(${dx} 0)`}>
    <path d={`M8 ${y} v6.4 a15 4.8 0 0 0 30 0 v-6.4 Z`} fill={YELLOW_D} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    {[11.4, 15.4, 20, 26, 30.6, 34.6].map((x) => { const drop = 4.8 * Math.sqrt(1 - ((x - 23) / 15) ** 2); return <path key={x} d={`M${x} ${y + drop + 1.7} v3.4`} stroke="#A97C10" strokeWidth="1.1" />; })}
    <ellipse cx="23" cy={y} rx="15" ry="4.8" fill={YELLOW} stroke={INK} strokeWidth="2.6" />
    <ellipse cx="23" cy={y} rx="10.6" ry="3" fill="none" stroke={YELLOW_D} strokeWidth="1.2" />
  </g>
);

export const CalculatorObject: Draw = ({ t }) => {
  const c = t < 8 ? -99 : (t - 8) % LOOP;
  const pressed = PRESSES.filter(([, at]) => c >= at).length;
  const change = pressed ? soft(c, PRESSES[pressed - 1][1], PRESSES[pressed - 1][1] + 6) : 1; // liquid crystals need a moment to turn
  const feed = reach(c, [58, 76, 80, 98, 102, 126], [0, 11, 11, 24, 24, 43]);
  const fly = soft(c, 168, 198);
  const curl = Math.sin(t / 21) * 1.8;
  const top = SLOT - feed;
  const printed: { v: number; text?: string; fill?: string; rule?: boolean }[] = [{ v: 13, text: "7 × 8" }, { v: 17, rule: true }, { v: 29.6, text: "= 56", fill: RED }];
  const rolled = feed + Math.max(0, Math.floor((t - 8) / LOOP)) * 43;
  const lit = 1 - soft(c, 182, 198);
  return (
    <>
      <path d="M5 186.4 H195" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* the strip: bends a little, its end is cut by the teeth; the print stays on the paper that has come out */}
      {feed > 1 && (
        <g transform={`translate(${(fly * 24).toFixed(2)} ${(-fly * 16).toFixed(2)}) rotate(${(fly * 20).toFixed(2)} 100 ${SLOT}) translate(100 ${SLOT - 20}) scale(${(1 - fly).toFixed(4)}) translate(-100 ${20 - SLOT})`}>
          <path d={`M77 ${SLOT + 3} Q${77 + curl * 0.6} ${SLOT - feed * 0.5} ${77 + curl} ${top} ${Array.from({ length: 15 }, (_, i) => `L${(77 + curl + (i + 1) * (46 / 15)).toFixed(2)} ${(top + (i % 2 ? 0 : 1.6)).toFixed(2)}`).join(" ")} Q${123 + curl * 0.6} ${SLOT - feed * 0.5} 123 ${SLOT + 3} Z`} fill={PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {feed > 6 && <path d={`M${119.4 + curl} ${top + 3} Q${119.4 + curl * 0.6} ${SLOT - feed * 0.5} 119.4 ${SLOT}`} fill="none" stroke={PAPER_D} strokeWidth="2.6" />}
          {printed.map(({ v, text, fill, rule }) => {
            const there = soft(feed, v - 1, v + 5);
            if (there <= 0) return null;
            const shift = curl * Math.min(1, (feed - v) / 43 + 0.3);
            return rule ? <path key={v} d={`M${84 + shift} ${top + v} H${116 + shift}`} stroke={GREY} strokeWidth="1.5" opacity={there} />
              : <text key={v} x={115 + shift} y={top + v} textAnchor="end" fontFamily="Barlow Condensed" fontWeight="700" fontSize="12.4" fill={fill ?? INK} opacity={there}>{text}</text>;
          })}
          {feed > 38 && <path d={`M${84 + curl * 0.5} ${top + 36} h16`} stroke={GREY} strokeWidth="1.8" strokeLinecap="round" opacity={soft(feed, 38, 43)} />}
        </g>
      )}
      {/* two arms with the roll's knobs, the slot with its tear bar */}
      {[63, 137].map((x) => (
        <g key={x} transform={`translate(${x} 53)`}>
          <circle r="7.4" fill={STEEL_D} stroke={INK} strokeWidth="3" />
          <g transform={`rotate(${(rolled * 6).toFixed(2)})`}><circle r="4.2" fill={STEEL} stroke={INK} strokeWidth="1.6" /><path d="M-2.6 0 H2.6 M0 -2.6 V2.6" stroke={INK} strokeWidth="1.5" strokeLinecap="round" /></g>
        </g>
      ))}
      <path d={linePath([...TEETH, [130, SLOT], [135, 64], [65, 64], [70, SLOT]])} fill={STEEL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M71 59.4 H129" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
      {/* case: sloping hood above, keys below */}
      {[56, 128].map((x) => <path key={x} d={`M${x} 181 h16 v4 h-16 Z`} fill="#39404F" stroke={INK} strokeWidth="3" strokeLinejoin="round" />)}
      <Shape on={plain} dots={body} fill={NAVY} stroke={INK} width={5} />
      <Shape on={plain} dots={roundRect(X0, Y0, X1, 104)} within={body} fill="#24396B" />
      <Shape on={plain} dots={roundRect(X1 - 5, Y0, X1, Y1)} within={body} fill={NAVY_D} />
      <Shape on={plain} dots={roundRect(X0, Y1 - 5, X1, Y1)} within={body} fill={NAVY_D} />
      <path d={`M${X0 + 2.4} 104 H${X1 - 2.4}`} stroke={NAVY_D} strokeWidth="1.6" />
      <path d="M51 74 Q51 65.6 59 65.4 H84" fill="none" stroke={NAVY_L} strokeWidth="2.6" strokeLinecap="round" />
      <Shape on={plain} dots={body} stroke={INK} width={5} />
      {/* solar cell: four fields */}
      <rect x="112" y="64.6" width="34" height="7.4" rx="1" fill="#4A2F2A" stroke={INK} strokeWidth="1.5" />
      <path d="M120.5 65 V71.6 M129 65 V71.6 M137.5 65 V71.6" stroke="#8C5F50" strokeWidth="1" /><path d="M114 66.6 h4" stroke="#B98873" strokeWidth="1" />
      {/* display, sunk into the hood */}
      <rect x="53" y="75" width="94" height="25" rx="4" fill={LCD} stroke={INK} strokeWidth="3" />
      <path d="M54.6 80 V79 Q54.6 76.6 57 76.6 H143 Q145.4 76.6 145.4 79 V80 Z" fill="#A5C9B0" />
      <text x="58.4" y="89.4" fontFamily="Inter" fontWeight="700" fontSize="8.4" fill={GREEN_D}>€</text>
      <path d="M58.6 94.6 h6.4" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity={0.25 + 0.75 * lamp(t, 46)} />
      <text x="142" y="96.6" textAnchor="end" fontFamily="Barlow Condensed" fontWeight="700" fontSize="22" fill={INK} opacity={lit * change}>{SHOWN[pressed - 1] ?? "0"}</text>
      {change < 1 && <text x="142" y="96.6" textAnchor="end" fontFamily="Barlow Condensed" fontWeight="700" fontSize="22" fill={INK} opacity={lit * (1 - change)}>{SHOWN[pressed - 2] ?? "0"}</text>}
      {/* keys, each in a well of its own */}
      {KEYS.map((key, i) => {
        const at = PRESSES.find(([name]) => name === key)?.[1];
        const down = at === undefined || c < 0 ? 0 : swell((c - at + 9) / 18);
        const [x, y] = [54 + (i % 4) * 23.8, 109 + Math.floor(i / 4) * 17.6];
        const isSign = i % 4 === 3;
        const [fill, shade, light] = key === "=" ? [RED, RED_D, "#FF8A8F"] : isSign ? [YELLOW, YELLOW_D, YELLOW_L] : key === "%" ? [BLUE_L, BLUE, "#CFE0FB"] : [PAPER, "#B9C2D2", PAPER];
        return (
          <g key={key}>
            <rect x={x - 1.4} y={y - 0.8} width="23.4" height="16" rx="4" fill={NAVY_D} />
            <rect x={x} y={y + 2.4} width="20.6" height="11.4" rx="2.8" fill={shade} stroke={INK} strokeWidth="1.9" />
            <g transform={`translate(0 ${(down * 2.2).toFixed(3)})`}>
              <rect x={x} y={y} width="20.6" height="11.4" rx="2.8" fill={fill} stroke={INK} strokeWidth="1.9" />
              <path d={`M${x + 3} ${y + 2} h9`} stroke={light} strokeWidth="1.3" strokeLinecap="round" />
              <text x={x + 10.3} y={y + 9.8} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="11.4" fill={key === "=" ? PAPER : INK}>{key}</text>
            </g>
          </g>
        );
      })}
      {/* coins beside it, and one that turns above the pile */}
      {[0, 1, 2, 3].map((i) => { const p = soft(t, 4 + i * 4, 26 + i * 4); return <g key={i} transform={`translate(23 ${(175 - i * 6.9 - (1 - p) * 34).toFixed(2)}) scale(${(0.2 + 0.8 * soft(p, 0, 0.7)).toFixed(4)}) translate(-23 ${i * 6.9 - 175})`} opacity={Math.min(1, p * 90)}><StackedCoin y={175 - i * 6.9} dx={[0, 1.2, -0.8, 0.6][i]} /></g>; })}
      <g {...growFrom(soft(t, 26, 46), 23, 146)}>
        <ellipse cx="23.6" cy="154.3" rx={5 + 5 * Math.abs(Math.cos(t / 30))} ry="2" fill={INK} opacity="0.2" />
        <TurningCoin x={23} y={132 + Math.sin(t / 19) * 2} r={13} turn={t / 30} />
      </g>
      {/* pencil leaning on the other side: six-sided, sharpened, with ferrule and rubber */}
      <g transform="translate(173.6 183.4) rotate(12)">
        <path d="M-5 -1 V-68 L0 -82 L5 -68 V-1 Q5 1 3 1 H-3 Q-5 1 -5 -1 Z" fill={INK} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
        <path d="M-5 -68 L0 -82 L5 -68 Q3.4 -71 1.7 -68 Q0 -71 -1.7 -68 Q-3.4 -71 -5 -68 Z" fill="#F4D6AE" />
        <path d="M-1.7 -77.2 L0 -82 L1.7 -77.2 Z" fill={INK} />
        <path d="M-5 -68 Q-3.4 -71 -1.7 -68 V-12 H-5 Z" fill="#7ED6A3" /><path d="M-1.7 -68 Q0 -71 1.7 -68 V-12 H-1.7 Z" fill={GREEN} /><path d="M1.7 -68 Q3.4 -71 5 -68 V-12 H1.7 Z" fill={GREEN_D} />
        <path d="M-5 -12 H5 V-6 H-5 Z" fill={STEEL} /><path d="M-5 -10 H5 M-5 -7.8 H5" stroke={STEEL_D} strokeWidth="0.9" />
        <path d="M-5 -6 H5 V-1 Q5 1 3 1 H-3 Q-5 1 -5 -1 Z" fill="#FF8A8F" />
      </g>
    </>
  );
};
