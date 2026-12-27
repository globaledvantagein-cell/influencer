import { type Draw, BLUE, GREY, INK, PAPER, PAPER_D, RED, RED_D, beat } from "./objectStyle";
import { soft } from "./calm";
import { swell } from "./motion";
import { FountainPen, PrintedLines, RoundSeal, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createView, linePath, refine, roundRect, signatureAt, signatureDots, straight } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Contract: three A4 sheets, stapled at the top left as an office does it, so the sheets below show as thin even edges. A fountain pen signs on the line and is laid down beside the paper, and a red seal is pressed on
 * next to the signature, all of it on the sheet. Paragraphs carry the sign § as in every German contract.
 */
const [W, H] = [104, 147];
const view = createView({ tilt: 70, far: 780, at: [91, 184], turn: -3, zoom: 1.1 });
const [LEFT, BOTTOM] = [-W / 2, 1];
const sheetShape = refine(roundRect(0, 0, W, H, 1.2, 2), 9);
const [SIGN_U, SIGN_V, SIGN_W] = [13, 131, 40];
const [SEAL_U, SEAL_V] = [81, 118];
const STAPLE: Dot = [9, 7];

/** A sheet turned by `angle` degrees round the staple; `curl` = how high its lower right corner stands, `slip` = how far it has slid out below. */
const sheetAt = (angle: number, z: number, curl = 0, slip = 0): Place => {
  const [s, c] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
  return (u, v) => {
    const [du, dv] = [u - STAPLE[0], v - STAPLE[1]];
    const far = Math.max(0, (u - W) * 0.7 + (v - H) * 0.7 + 34) / 34;
    return view(LEFT + slip * 0.92 + STAPLE[0] + du * c - dv * s - curl * far * far * 0.25, BOTTOM - slip + H - (STAPLE[1] + dv * c + du * s) + curl * far * far * 0.35, z + curl * far * far);
  };
};
const PARAGRAPHS = [{ v: 37, head: 30, lines: [82, 76, 50] }, { v: 62, head: 24, lines: [80, 84, 62] }, { v: 87, head: 34, lines: [84, 70] }];

export const ContractObject: Draw = ({ t }) => {
  const come = soft(t, 0, 24);
  const fan = soft(t, 6, 30);
  const sign = soft(t, 24, 62);
  const lay = soft(t, 61, 88);
  const seal = soft(t, 62, 84);
  const curl = 3 + 9 * swell(beat(t, 112, 150, 90));
  const under = [sheetAt(-0.5 * fan, 0, 0, 7.6 * fan), sheetAt(-0.3 * fan, 0.6, 0, 3.9 * fan)];
  const on = sheetAt(0, 1.2, curl * soft(t, 20, 60));
  /* the pen in space: the nib follows the line, then the pen is laid down beside the sheet */
  const [u, v] = signatureAt(SIGN_U + 2, SIGN_V - 2, SIGN_W - 6, sign);
  const bring = soft(t, 6, 26);
  const nib = [LEFT + u + (1 - bring) * 40, BOTTOM + H - v + (1 - bring) * 26, 1.4 + (1 - bring) * 26];
  const rest = [LEFT + W + 16, 44, 2.4];
  const at = (from: number, to: number, arc = 0) => from + (to - from) * lay + Math.sin(Math.PI * lay) * arc;
  const tip: [number, number, number] = [at(nib[0], rest[0]), at(nib[1], rest[1], 6), at(nib[2], rest[2], 20)];
  const end: [number, number, number] = [at(nib[0] + 26, rest[0] + 5), at(nib[1] + 20, rest[1] + 66), at(nib[2] + 60, rest[2])];
  const shadowOf = (p: [number, number, number]) => view(p[0] + p[2] * 0.4 + 1.5, p[1] - p[2] * 0.22 - 1, 0);
  const press = 1 - seal; // height of the seal over the paper
  const ribbon = (side: 1 | -1): Dot[] => [[SEAL_U + side * 1.5, SEAL_V + 8], [SEAL_U + side * 9.4, SEAL_V + 7], [SEAL_U + side * 11.4, SEAL_V + 23], [SEAL_U + side * 6.8, SEAL_V + 19.6], [SEAL_U + side * 3, SEAL_V + 24]];
  const lifted: Place = (a, b) => { const [x, y] = on(a, b); return [x, y - press * 30]; };
  return (
    <g transform={`translate(0 ${(1 - come) * 46})`} opacity={soft(t, 0, 12)}>
      <path d={linePath(roundRect(LEFT + 3, BOTTOM - 5, LEFT + W + 6, BOTTOM + H - 6, 2).map(([x, y]) => view(x, y)))} fill={INK} opacity="0.17" />
      {under.map((place, i) => (
        <g key={i}>
          <Shape on={place} dots={sheetShape} fill={i ? PAPER : PAPER_D} stroke={INK} width={2.4} />
        </g>
      ))}
      <Shape on={under[1]} dots={roundRect(W - 5, 1.6, W - 1.2, H - 1.4)} fill={PAPER_D} />
      <Shape on={on} dots={sheetShape} fill={PAPER} />
      <Shape on={on} dots={refine(roundRect(W - 6, 0, W, H), 9)} within={sheetShape} fill="#EEF1F7" />

      {/* head: title, who with whom */}
      <Words on={on} u={13} v={18.4} size={11.4} length={64}>ARBEITSVERTRAG</Words>
      <Stroke on={on} dots={straight([13, 22.4], [91, 22.4])} stroke={BLUE} width={2} />
      <PrintedLines on={on} lines={[[13, 28, 35], [55, 28, 30]]} stroke={GREY} width={2} share={soft(t, 6, 22)} />
      {PARAGRAPHS.map(({ v: top, head, lines }, i) => {
        const p = soft(t, 8 + i * 4, 26 + i * 4);
        return (
          <g key={top}>
            <Words on={on} u={13} v={top + 2} size={8} opacity={p}>{`§ ${i + 1}`}</Words>
            <PrintedLines on={on} lines={[[25, top - 0.6, head]]} stroke={INK} width={2.8} share={p} />
            <PrintedLines on={on} lines={lines.map((length, k): [number, number, number] => [13, top + 6.6 + k * 5.6, length - 6])} stroke={GREY} width={2} share={p} />
          </g>
        );
      })}
      {/* where to sign */}
      <Stroke on={on} dots={[[SIGN_U - 4, SIGN_V - 4.6], [SIGN_U - 0.4, SIGN_V - 1]]} width={1.5} />
      <Stroke on={on} dots={[[SIGN_U - 0.4, SIGN_V - 4.6], [SIGN_U - 4, SIGN_V - 1]]} width={1.5} />
      <Stroke on={on} dots={straight([SIGN_U + 2, SIGN_V], [SIGN_U + SIGN_W, SIGN_V], 6)} width={1.3} cap="butt" />
      <PrintedLines on={on} lines={[[SIGN_U + 2, SIGN_V + 5, 22]]} stroke={GREY} width={1.6} />
      <Stroke on={on} dots={straight([64, SIGN_V], [96, SIGN_V], 6)} width={1.3} cap="butt" />
      {sign > 0.01 && <Stroke on={on} dots={signatureDots(SIGN_U + 2, SIGN_V - 2, SIGN_W - 6, sign)} stroke={BLUE} width={2} />}
      <Shape on={on} dots={sheetShape} stroke={INK} width={4.4} />
      {/* staple: a wire, its light, the two dents */}
      <Stroke on={on} dots={[[6.4, 9.4], [11.8, 5]]} stroke={INK} width={3.4} />
      <Stroke on={on} dots={[[6.6, 9.1], [11.6, 5.1]]} stroke="#C3CBD8" width={1.5} />

      {/* seal with the two short ends of its ribbon */}
      {seal > 0 && (
        <g {...growFrom(soft(t, 62, 80), ...lifted(SEAL_U, SEAL_V))}>
          <ellipse cx={on(SEAL_U, SEAL_V)[0] + 1.6 + press * 9} cy={on(SEAL_U, SEAL_V)[1] + 2.4 + press * 6} rx={15.4} ry={14.4} fill={INK} opacity={0.24 - press * 0.12} />
          {([1, -1] as const).map((side) => (
            <g key={side}>
              <Shape on={lifted} dots={ribbon(side)} fill={side > 0 ? RED_D : RED} stroke={INK} width={2.2} />
              <Stroke on={lifted} dots={[[SEAL_U + side * 6, SEAL_V + 10], [SEAL_U + side * 7, SEAL_V + 18]]} stroke={side > 0 ? RED : "#FF8A8F"} width={1.2} />
            </g>
          ))}
          <RoundSeal on={lifted} u={SEAL_U} v={SEAL_V} r={14.6} size={1 + press * 0.22} fill={RED} shade={RED_D} light="#FF8A8F" turn={-8} teeth={22}>
            <path d="M0 -6.6 L1.9 -2.3 L6.6 -1.9 L3 1.2 L4.1 5.8 L0 3.3 L-4.1 5.8 L-3 1.2 L-6.6 -1.9 L-1.9 -2.3 Z" fill={PAPER} transform="scale(1.12)" />
          </RoundSeal>
        </g>
      )}
      {/* pen, with the shadow that meets it at the nib */}
      <g {...growFrom(soft(t, 2, 18), ...view(...tip))}>
        <path d={linePath([shadowOf(tip), shadowOf(end)], true)} stroke={INK} strokeWidth="9" strokeLinecap="round" opacity="0.16" />
        <FountainPen tip={view(...tip)} end={view(...end)} width={0.96} />
      </g>
    </g>
  );
};
