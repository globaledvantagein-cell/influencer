import { BLUE, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, beat } from "./objectStyle";
import { soft } from "./calm";
import { swell } from "./motion";
import { PhotoField, PrintedLines, RoundSeal, Shape, Stroke } from "./PaperParts";
import { type Dot, type Place, createTurn, cutTo, drawOn, foldedSheet, refine, roundRect, signatureDots, straight } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Document: a filled-in form of two sheets with a dog-eared corner. Both sheets are folded at the same place, so the lower one
 * shows an even edge all the way round, along the fold too; the corner lies on the sheet and shows its back. Boxes and lines
 * fill, it is signed, and a green round seal is set on the free place beside the signature.
 */
const [W, H] = [118, 160];
const FOLD = 30;
const sheet = foldedSheet(W, H, FOLD, 2.4);
const outline = refine(sheet.outline, 9);
const [SEAL_U, SEAL_V] = [87, 127];

export const DocObject: Draw = ({ t }) => {
  const sign = soft(t, 26, 50);
  const stamp = soft(t, 44, 64);
  const live = soft(t, 30, 80);
  const air = swell(beat(t, 96, 150, 96));
  const turned = createTurn({ at: [98, 101], yaw: Math.sin(t / 41) * 7 * live, pitch: -5, roll: -2, far: 640 });
  /** The free edge below moves a little in the air; both sheets move together. */
  const sheetAt = (du: number, dv: number, depth: number): Place => (u, v) => { const low = Math.max(0, (v - 90) / 70) ** 2; return turned(u + du - W / 2, v + dv - H / 2, -depth + low * (4 + 10 * air) * (0.35 + 0.65 * (u / W))); };
  const on = sheetAt(0, 0, 0);
  const behind = sheetAt(6.4, 6.4, 3);
  const row = (i: number) => soft(t, 8 + i * 5, 30 + i * 5);
  const lifted = 1 - stamp;
  const flapUp: Place = (u, v) => { const [x, y] = on(u, v); const d = Math.max(0, Math.min(1, (W - u + v) / FOLD / 1 - 1)); return [x - d * 0.6, y - d * 0.9]; };
  return (
    <g opacity={soft(t, 0, 10)}>
      <g transform="translate(5 6)" opacity="0.13"><path d={drawOn(behind, outline)} fill={INK} /></g>
      {/* the second sheet: its own folded corner, thinner line */}
      <Shape on={behind} dots={outline} fill={PAPER_D} stroke={INK} width={3} />
      <Shape on={on} dots={outline} fill={PAPER} />
      <Shape on={on} dots={cutTo(outline, roundRect(W - 7, 0, W, H))} fill="#EEF1F7" />

      {/* head of the form: photo field, two lines, a box with a tick */}
      <PhotoField on={on} u={12} v={14} width={31} height={39} t={t} line={2.4} />
      <PrintedLines on={on} lines={[[51, 21, 27]]} stroke={INK} width={5} share={soft(t, 2, 18)} />
      <PrintedLines on={on} lines={[[51, 32, 33], [51, 39, 38]]} stroke={GREY} width={2.6} share={soft(t, 6, 22)} />
      <Stroke on={on} dots={straight([51, 48], [104, 48], 6)} stroke={GREY} width={1.6} />
      <Stroke on={on} dots={straight([12, 61], [106, 61])} stroke={BLUE} width={2.6} />
      {/* fields: a box for each answer; a tick box in front */}
      {[0, 1, 2].map((i) => {
        const v = 68 + i * 13.4;
        const wide = [92, 92, 50][i];
        return (
          <g key={v}>
            <Shape on={on} dots={roundRect(12, v, 20, v + 8, 1.4, 3)} fill={PAPER} stroke={INK} width={1.8} />
            <Stroke on={on} dots={[[14, v + 4], [15.7, v + 6], [18.6, v + 1.8]]} stroke={GREEN} width={2.2} opacity={soft(row(i), 0.4, 0.9)} />
            <Shape on={on} dots={roundRect(25, v, 12 + wide + 2, v + 8, 1.4, 3)} fill="#F1F4F9" stroke={GREY} width={1.3} />
            <PrintedLines on={on} lines={[[29, v + 4, [62, 48, 22][i]]]} stroke={BLUE} width={2.6} share={row(i)} />
          </g>
        );
      })}
      <PrintedLines on={on} lines={[[12, 113, 38], [12, 119, 46], [12, 125, 30]]} stroke={GREY} width={2} share={row(3)} />
      {/* signature on its line, the seal beside it */}
      <Stroke on={on} dots={straight([12, 147], [58, 147], 6)} width={1.5} cap="butt" />
      <PrintedLines on={on} lines={[[12, 152.4, 20]]} stroke={GREY} width={1.6} />
      {sign > 0.01 && <Stroke on={on} dots={signatureDots(14, 144.6, 38, sign, 1.1)} stroke={BLUE} width={2.3} />}

      {/* the corner: shadow on the sheet, then the back of the paper */}
      <Shape on={on} dots={cutTo(sheet.shade, sheet.outline as Dot[])} fill={INK} opacity={0.12} />
      <Shape on={on} dots={outline} stroke={INK} width={5} />
      <Shape on={flapUp} dots={sheet.flap} fill={PAPER_D} stroke={INK} width={3.6} />
      <Stroke on={flapUp} dots={[[W - FOLD + 3.4, 9], [W - FOLD + 3.4, FOLD - 3.4], [W - 9, FOLD - 3.4]]} stroke={PAPER} width={1.8} />

      {stamp > 0 && (
        <g {...growFrom(soft(t, 44, 62), ...on(SEAL_U, SEAL_V))}>
          <ellipse cx={on(SEAL_U, SEAL_V)[0] + 1.4 + lifted * 10} cy={on(SEAL_U, SEAL_V)[1] + 2 + lifted * 12} rx="21.6" ry="21.6" fill={INK} opacity={0.2 - lifted * 0.1} />
          <RoundSeal on={on} u={SEAL_U} v={SEAL_V} r={21} size={1 + lifted * 0.32} turn={-14 + lifted * 10} fill={GREEN} shade={GREEN_D} light="#7ED6A3" line={4} teeth={26}>
            <circle r="14.6" fill="none" stroke={PAPER} strokeWidth="1.6" strokeDasharray="0.1 3.83" strokeLinecap="round" />
            <path d="M-8.4 0.6 L-2.6 6.8 L9 -6.6" fill="none" stroke={INK} strokeWidth="9.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M-8.4 0.6 L-2.6 6.8 L9 -6.6" fill="none" stroke={PAPER} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
          </RoundSeal>
        </g>
      )}
    </g>
  );
};
