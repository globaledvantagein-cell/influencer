import { BLUE, BLUE_D, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, YELLOW, beat } from "./objectStyle";
import { soft, blend } from "./calm";
import { swell } from "./motion";
import { PhotoField, PrintedLines, RoundSeal, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createTurn, drawOn, layOn, refine, ring, roundRect, straight } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * CV: the German "Lebenslauf" in two columns, photo field and skills in the blue side column, the stations of a career on a time line
 * at the right. A wire clip is pushed over the edge and holds the pages: one loop in front of the paper, one behind it. The skill bars fill, the
 * stations light up from the first to the last, and a tick is set on the lower corner, inside the sheet.
 */
const [W, H] = [120, 160];
const SIDE = 42; // blue column
const sheet = refine(roundRect(0, 0, W, H, 3, 4), 9);
const SKILLS: [string, number][] = [[YELLOW, 0.9], [PAPER, 0.66], [YELLOW, 0.8], [PAPER, 0.5]];
const STATIONS = [58, 82, 106];
const [CLIP_U, CLIP_V] = [66, 0];

/** The clip's wire, seen from the front: the outer loop goes down behind the paper, the inner one lies on it. */
const FRONT_LOOP = "M-5.6 -2 V19 A5.6 5.6 0 0 0 5.6 19 V-6";
const BACK_LOOP = "M5.6 -6 A5 5 0 0 0 -4.4 -6 V14";

export const CvObject: Draw = ({ t }) => {
  const come = soft(t, 0, 24);
  const clip = soft(t, 12, 34);
  const tick = soft(t, 48, 66);
  const live = soft(t, 40, 90);
  const air = swell(beat(t, 110, 150, 100));
  const turned = createTurn({ at: [96, 104 + (1 - come) * 42], yaw: Math.sin(t / 42) * 7 * live, pitch: -5, roll: -3, far: 640 });
  const sheetAt = (shift: number, depth: number): Place => (u, v) => { const low = Math.max(0, (v - 90) / 74) ** 2; return turned(u + shift - W / 2, v + shift - H / 2, -depth + low * (4 + 10 * air) * (0.3 + 0.7 * (u / W))); };
  const on = sheetAt(0, 0);
  const behind = [sheetAt(9, 4), sheetAt(4.5, 2)];
  const push = (1 - clip) * -26;
  const wire = (d: string, isBack: boolean) => (
    <g transform={`${layOn(on, CLIP_U, CLIP_V + 4 + push)} scale(${(0.2 + 0.8 * soft(t, 8, 24)).toFixed(3)})`} opacity={soft(t, 8, 10)}>
      <path d={d} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={isBack ? "#8D97A8" : "#C3CBD8"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  const tag: Dot[] = [[88, 0], [110, 0], [110, 22], [99, 16.6], [88, 22]];
  return (
    <g opacity={soft(t, 0, 10)}>
      <g transform="translate(4 5)" opacity="0.13"><path d={drawOn(behind[0], sheet)} fill={INK} /></g>
      {behind.map((place, i) => <Shape key={i} on={place} dots={sheet} fill={i ? PAPER : PAPER_D} stroke={INK} width={1.8} />)}
      {wire(BACK_LOOP, true)}
      <Shape on={on} dots={sheet} fill={PAPER} stroke={INK} width={5} />
      <Shape on={on} dots={sheet} fill={PAPER} />

      {/* side column: photo field, contact lines with their signs, skills */}
      <Shape on={on} dots={refine(roundRect(0, 0, SIDE, H), 9)} within={sheet} fill={BLUE} />
      <Shape on={on} dots={refine(roundRect(SIDE - 4, 0, SIDE, H), 9)} within={sheet} fill={BLUE_D} />
      <PhotoField on={on} u={7} v={10} width={27} height={34} t={t} line={2.4} />
      {[53, 60, 67].map((v, i) => (
        <g key={v}>
          <Shape on={on} dots={ring(9.4, v, 1.9, 12)} fill={YELLOW} />
          <PrintedLines on={on} lines={[[14.4, v, [18, 14, 17][i]]]} stroke="#BFD4F7" width={1.8} share={soft(t, 6 + i * 3, 20 + i * 3)} />
        </g>
      ))}
      <PrintedLines on={on} lines={[[7.6, 80, 17]]} stroke={PAPER} width={2.8} />
      {SKILLS.map(([colour, share], i) => {
        const v = 88 + i * 13;
        const fill = soft(t, 18 + i * 6, 40 + i * 6);
        const track = roundRect(7, v + 3.6, 34, v + 8.4, 2.4, 5);
        return (
          <g key={v}>
            <PrintedLines on={on} lines={[[8.2, v, [15, 11, 17, 9][i]]]} stroke="#BFD4F7" width={1.6} />
            <Shape on={on} dots={track} fill={BLUE_D} />
            {fill > 0.02 && <Shape on={on} dots={roundRect(7, v + 3, 7 + 27 * share * fill, v + 9)} within={track} fill={colour} />}
            <Shape on={on} dots={track} stroke={INK} width={1.7} />
          </g>
        );
      })}
      <PrintedLines on={on} lines={[[7.6, 146, 22], [7.6, 151, 15]]} stroke="#BFD4F7" width={1.6} />

      {/* main column: name, title, stations on a line */}
      <PrintedLines on={on} lines={[[SIDE + 8, 37, 48]]} stroke={INK} width={5.4} share={soft(t, 6, 22)} />
      <PrintedLines on={on} lines={[[SIDE + 8, 44.4, 34]]} stroke={BLUE} width={2.6} share={soft(t, 10, 26)} />
      <Stroke on={on} dots={straight([SIDE + 8, 50], [W - 10, 50], 6)} stroke={PAPER_D} width={2} />
      <Stroke on={on} dots={straight([SIDE + 10.6, STATIONS[0]], [SIDE + 10.6, 124], 6)} stroke={GREY} width={1.6} />
      {STATIONS.map((v, i) => {
        const on2 = soft(t, 16 + i * 7, 32 + i * 7);
        return (
          <g key={v}>
            <Shape on={on} dots={ring(SIDE + 10.6, v, 2.9 + swell((t - 16 - i * 7) / 24), 18)} fill={blend(soft(on2, 0.2, 0.8), PAPER, BLUE)} stroke={INK} width={1.8} />
            <PrintedLines on={on} lines={[[SIDE + 18, v, [32, 38, 28][i]]]} stroke={INK} width={3} share={on2} />
            <PrintedLines on={on} lines={[[SIDE + 18, v + 6, [44, 47, 42][i]], [SIDE + 18, v + 11.4, [36, 30, 22][i]]]} stroke={GREY} width={1.9} share={on2} />
          </g>
        );
      })}
      <PrintedLines on={on} lines={[[SIDE + 8, 135, 20], [SIDE + 8, 141, 26], [SIDE + 8, 147, 16]]} stroke={GREY} width={1.9} share={soft(t, 30, 46)} />
      <Shape on={on} dots={sheet} stroke={INK} width={5} />
      {/* register flag: hangs from the edge, its lower end cut like a ribbon */}
      <Shape on={on} dots={tag} fill={BLUE} />
      <Shape on={on} dots={[[104.6, 0], [110, 0], [110, 22], [104.6, 19.4]]} fill={BLUE_D} />
      <Shape on={on} dots={tag} stroke={INK} width={2.6} />
      <Words on={on} u={97.4} v={13.4} size={12} anchor="middle" fill={PAPER}>CV</Words>
      {wire(FRONT_LOOP, false)}

      {tick > 0 && (
        <g {...growFrom(soft(t, 48, 64), ...on(100, 139))}>
          <ellipse cx={on(100, 139)[0] + 1.2 + (1 - tick) * 8} cy={on(100, 139)[1] + 1.8 + (1 - tick) * 8} rx="13.4" ry="13.4" fill={INK} opacity={0.2 * tick} />
          <RoundSeal on={on} u={100} v={139} r={13} size={1 + (1 - tick) * 0.3} turn={-10} fill={GREEN} shade={GREEN_D} light="#7ED6A3" line={3} teeth={20}>
            <path d="M-6 0.4 L-1.8 4.8 L6.4 -4.8" fill="none" stroke={PAPER} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </RoundSeal>
        </g>
      )}
    </g>
  );
};
