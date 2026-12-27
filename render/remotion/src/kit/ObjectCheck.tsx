import { type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, beat, reach } from "./objectStyle";
import { blend, puff, soft } from "./calm";
import { swell } from "./motion";
import { PrintedLines, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, cutTo, lightStripe, linePath, ring, roundRect, straight } from "./paperShapes";

/**
 * Check: a form on a clipboard gets approved. Its rows tick themselves off, a wooden hand stamp glides in, is pressed down
 * (the wood gives a little, the board nods, ink spreads), lifts off the green seal and is set down beside the board. After
 * that the lower corner of the form lifts now and then and a light passes over the seal. Board of pressed wood with
 * round corners, spring clip riveted on, three sheets whose edges show evenly, stamp of beech with a brass ring.
 */
/** The moment of its story when the stamp touches the paper. */
export const CHECK_TOUCH = 38;
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const plain: Place = (u, v) => [u, v];
const [BX, BY, BW, BH] = [12, 21, 135, 163];
const board = roundRect(BX, BY, BX + BW, BY + BH, 11, 8);
const [L, T, R, B] = [24, 36, 134, 172]; // the form
const SEAL: Dot = [79, 126];
const rim = Array.from({ length: 24 }, (_, i) => {
  const at = (k: number, r: number) => `${(Math.cos((k / 24) * Math.PI * 2) * r).toFixed(2)} ${(Math.sin((k / 24) * Math.PI * 2) * r).toFixed(2)}`;
  return `${i === 0 ? `M${at(0, 38.4)}` : ""} Q${at(i + 0.5, 44)} ${at(i + 1, 38.4)}`;
}).join(" ") + " Z";
const face = ring(0, 0, 37, 48);
const TICK = "M-14.6 1.6 L-4.6 12 L16 -12.6";

const Clip = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* shadow of the clip on the paper */}
    <path d="M50 36 H109 V40.4 H50 Z" fill={INK} opacity="0.14" />
    <path d="M50 35 V25.6 Q50 19 56.6 19 H64.4 Q66.6 8.4 79.5 8.4 Q92.4 8.4 94.6 19 H102.4 Q109 19 109 25.6 V35 Z" fill={STEEL} stroke={INK} strokeWidth="4.4" />
    <path d="M94.6 21.2 H101.6 Q106.8 21.2 106.8 26.4 V32.8 H94 Q97 26 94.6 21.2 Z" fill={STEEL_D} />
    <path d="M68.2 19.4 Q70 11.8 78 11.2" fill="none" stroke={PAPER} strokeWidth="2.2" />
    {/* the jaw that presses on the paper, the two rivets, the hole to hang it up */}
    <path d="M50 28.4 H109" stroke={INK} strokeWidth="1.8" strokeLinecap="butt" />
    <path d="M54 31.8 H92" stroke={PAPER} strokeWidth="2" />
    {[57.4, 101.6].map((x) => <g key={x}><circle cx={x} cy="24" r="2.1" fill={STEEL_D} stroke={INK} strokeWidth="1.3" /></g>)}
    <circle cx="79.5" cy="18.6" r="4.1" fill={WOOD} stroke={INK} strokeWidth="2.4" />
    <path d="M76.4 17.4 A3.2 3.2 0 0 1 82.6 17.4" fill="none" stroke={WOOD_D} strokeWidth="1.6" />
  </g>
);
/** The hand stamp, standing at its lower middle: rubber, block of wood, brass ring, turned neck, ball. */
const HandStamp = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-24 0 V-7 H24 V0 Z" fill={GREEN_D} stroke={INK} strokeWidth="4" />
    <path d="M-22 -4.6 H12" stroke={GREEN} strokeWidth="1.8" />
    <path d="M-28 -9 V-24 Q-28 -29 -23 -29 H23 Q28 -29 28 -24 V-9 Z" fill={WOOD} stroke={INK} strokeWidth="4" />
    <path d="M15 -27 H22.6 Q26 -27 26 -23.6 V-11 H15 Q18 -19 15 -27 Z" fill={WOOD_D} />
    <path d="M-23 -26 H6" stroke={WOOD_L} strokeWidth="1.8" />
    <path d="M-24 -13.4 q8 -3.4 15 -0.4 t12 -0.4 M-22 -18 q5 -2 9 0" fill="none" stroke={WOOD_D} strokeWidth="1.4" />
    <rect x="-4.6" y="-22" width="14" height="8.4" rx="1.2" fill={PAPER} stroke={INK} strokeWidth="1.5" />
    <path d="M-0.4 -18 l2 2.2 l3.8 -4.4" fill="none" stroke={GREEN} strokeWidth="1.7" />
    <path d="M-9.4 -34 Q-4.4 -43 -7.6 -52 H7.6 Q4.4 -43 9.4 -34 Z" fill={WOOD} stroke={INK} strokeWidth="4" />
    <path d="M1.4 -34 Q2.6 -43 2 -52 H5.8 Q2.8 -43 7.2 -34 Z" fill={WOOD_D} />
    <rect x="-12" y="-35.6" width="24" height="6.6" rx="1.8" fill={YELLOW} stroke={INK} strokeWidth="2.8" />
    <path d="M5 -34.2 H9.4 Q10.6 -34.2 10.6 -33 V-31.6 Q10.6 -30.4 9.4 -30.4 H5 Z" fill={YELLOW_D} /><path d="M-9 -33.6 H0" stroke={YELLOW_L} strokeWidth="1.3" />
    <ellipse cx="0" cy="-64" rx="17" ry="15.4" fill={RED} stroke={INK} strokeWidth="4" />
    <path d="M6.4 -76 A15 13.4 0 0 1 6.4 -52 A19 17 0 0 0 6.4 -76 Z" fill={RED_D} />
    <path d="M-10.6 -66.4 Q-9.4 -72.4 -3.4 -74.4" fill="none" stroke="#FF8A8F" strokeWidth="3.2" />
    <path d="M-8 -49.6 H8" stroke={INK} strokeWidth="2.4" />
  </g>
);

export const CheckObject: Draw = ({ t }) => {
  const HIT = CHECK_TOUCH;
  const x = reach(t, [4, 28, 48, 82], [168, SEAL[0], SEAL[0], 168.4]);
  const y = reach(t, [4, 24, HIT, 45, 60, 84], [52, 102, 148, 148, 94, 184]);
  const size = reach(t, [50, 84], [1.26, 0.86]);
  const tilt = reach(t, [4, 26, HIT, 48, 64, 84], [26, -4, 0, 0, -8, 0]);
  const squash = 1 - 0.06 * swell((t - HIT + 5) / 18);
  const nod = 2 * swell((t - HIT + 3) / 24);
  const spread = soft(t, HIT, HIT + 20); // the ink runs out from under the rubber to the edge of the seal
  const tick = soft(t, 50, 70);
  const gleam = beat(t, 84, 110, 44);
  const fold = 12 + 5 * swell(beat(t, 96, 130, 90));
  const form: Dot[] = [[L, T], [R, T], [R, B - fold], [R - fold, B], [L, B]];
  const flap: Dot[] = [[R, B - fold], [R - fold, B], [R - fold, B - fold + 1.4], [R - fold + 0.4, B - fold + 0.4], [R - fold + 1.4, B - fold]];
  const over = soft(t, 70, 86); // set down: from then on it throws its shadow on the floor
  return (
    <>
      <path d="M5 186.4 H195" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <g transform={`translate(0 ${nod.toFixed(3)}) rotate(${(-nod * 0.35).toFixed(3)} 80 186)`}>
        {/* the board: its thickness on the right, light along the left edge, grain that stays inside */}
        <path d={linePath(board.map(([u, v]) => [u + 2.6, v]))} fill={WOOD_D} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <Shape on={plain} dots={board} fill={WOOD} stroke={INK} width={5} />
        <Shape on={plain} dots={board} fill={WOOD} />
        <Shape on={plain} dots={roundRect(BX + BW - 7, BY, BX + BW, BY + BH)} within={board} fill={WOOD_D} />
        <path d="M18.4 36 V166" stroke={WOOD_L} strokeWidth="3" strokeLinecap="round" />
        <path d="M32 178.4 q18 -2.6 34 0 t30 -0.4 M108 179.4 h16 M24 29.4 h14 M116 28.4 q8 -1.4 14 0" fill="none" stroke={WOOD_D} strokeWidth="1.5" strokeLinecap="round" />
        {/* sheets below, then the form */}
        {[4.4, 2.2].map((step) => <Shape key={step} on={plain} dots={roundRect(L + step, T + step, R + step, B + step, 1, 2)} fill={step > 3 ? PAPER_D : PAPER} stroke={INK} width={1.7} />)}
        <path d={linePath(form)} fill={PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <Shape on={plain} dots={cutTo(form, [[R - 5, T], [R, T], [R, B], [R - 5, B]])} fill="#EEF1F7" />
        <Words on={plain} u={33} v={52} size={11}>ANTRAG</Words>
        <PrintedLines on={plain} lines={[[75, 48.4, 46]]} stroke={GREY} width={2.4} />
        {/* three rows, ticked off one after another */}
        {[0, 1, 2].map((i) => {
          const row = soft(t, i * 4, 20 + i * 4);
          const done = soft(t, 10 + i * 5, 26 + i * 5);
          const v = 58.6 + i * 9;
          return (
            <g key={i}>
              <rect x="33.4" y={v - 2.8} width="6" height="6" rx="1.2" fill={blend(done * 1.5, PAPER, GREEN)} stroke={INK} strokeWidth="1.7" />
              <path d={`M34.6 ${v + 0.2} l1.5 1.7 l2.4 -3.2`} fill="none" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - done} opacity={Math.min(1, done * 5)} />
              <PrintedLines on={plain} lines={[[45, v + 0.2, [74, 58, 67][i]]]} stroke={GREY} width={2.8} share={row} />
            </g>
          );
        })}
        <Stroke on={plain} dots={straight([33, 168], [58, 168], 2)} stroke={GREY} width={1.6} opacity={0.8} />
        {/* the seal the stamp leaves behind */}
        {t >= HIT && (
          <g transform={`translate(${SEAL[0]} ${SEAL[1]}) rotate(-9) scale(${(0.5 + 0.5 * spread + 0.02 * swell((t - 56) / 34)).toFixed(4)})`} opacity={soft(t, HIT, HIT + 6)}>
            <path d={rim} fill={GREEN} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <circle r="33" fill={GREEN_D} stroke={PAPER} strokeWidth="1.7" />
            <circle r="28.6" fill="none" stroke={PAPER} strokeWidth="2" pathLength={36} strokeDasharray="0.02 0.98" strokeLinecap="round" />
            <circle r="24.4" fill={GREEN} />
            <path d="M-20.4 -8.4 A22 22 0 0 1 -6 -21.2" fill="none" stroke="#7ED6A3" strokeWidth="3" strokeLinecap="round" />
            {[["14.6", INK], ["8.2", PAPER]].map(([width, colour]) => <path key={width} d={TICK} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={Math.min(1, tick * 6)} />)}
            {gleam > 0 && <Shape on={plain} dots={lightStripe(face, gleam, 12, 26)} fill={PAPER} opacity={0.4} />}
          </g>
        )}
        {/* the corner of the form: its back, the fold line shared with the sheet */}
        <path d={linePath(flap)} fill={PAPER_D} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <Clip />
      </g>
      {/* ink flecks and fine lines that float out from under the stamp */}
      {t >= HIT && t < HIT + 46 && Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + 0.2;
        const p = soft(t, HIT, HIT + 46);
        const r = 42 + p * (12 + (i % 3) * 4);
        return <circle key={i} cx={SEAL[0] + Math.cos(a) * r} cy={SEAL[1] + Math.sin(a) * r * 0.86} r={(2.6 - (i % 3) * 0.6) * (1 - p * 0.6)} fill={GREEN_D} opacity={puff((t - HIT) / 46, 0.35)} />;
      })}
      <ellipse cx="172" cy="184.6" rx="24" ry="2.6" fill={INK} opacity={0.2 * over} />
      <g transform={`translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${tilt.toFixed(3)}) scale(${(size * (2 - squash)).toFixed(4)} ${(size * squash).toFixed(4)})`} opacity={soft(t, 2, 16)}><HandStamp /></g>
    </>
  );
};
