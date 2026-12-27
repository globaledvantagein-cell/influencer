import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, beat, reach } from "./objectStyle";
import type { Dot } from "./paperShapes";
import { Line, Turned } from "./SolidParts";
import { type Ring, arcDots, createProfile, turnedDots } from "./solidShapes";

/**
 * Waiter: a round table laid for one. The silver cover lifts off the plate and the roast under it steams, the bottle fills
 * the glass and goes back to its place, the candle burns and the small bell rings now and then.
 */
const [SILVER, SILVER_D, SILVER_L] = ["#CBD3DF", "#8993A5", "#FFFFFF"];
const [MEAT, MEAT_D, MEAT_L] = ["#B5713A", "#7E4720", "#E3A86C"];
const [WINE, WINE_L] = ["#8E1F3A", "#C24B68"];
const [CLOTH, CLOTH_D] = ["#FBFAF7", "#D5D9E2"];
const FLAT = 0.29;
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- table: a round cloth that falls in twelve folds */
const [CX, CY, R, DROP, FOLDS] = [100, 123, 91, 29, 12];
const RAD = Math.PI / 180;
/** A point of the hanging cloth: `a` round the table (0 = towards us), `k` from the edge of the table (0) to the hem (1); `sway` moves the folds a little. */
const clothAt = (a: number, k: number, sway: number): Dot => {
  const out = R + k * (1 + 4.4 * Math.cos((a * FOLDS + sway) * RAD));
  return [CX + Math.sin(a * RAD) * out, CY + k * DROP + Math.cos(a * RAD) * out * FLAT];
};
const along = (from: number, to: number, k: number, sway: number): Dot[] => { const parts = Math.max(1, Math.ceil(Math.abs(to - from) / 3)); return Array.from({ length: parts + 1 }, (_, i) => clothAt(from + ((to - from) * i) / parts, k, sway)); };
const Table = ({ t }: { t: number }) => {
  const sway = Math.sin(t / 31) * 5;
  const band = (k0: number, k1: number, from = -90, to = 90) => [...along(from, to, k0, sway), ...along(to, from, k1, sway)];
  const crests = Array.from({ length: 7 }, (_, i) => -90 + i * 30 - sway / FOLDS);
  return (
    <>
      {/* foot */}
      <Turned cx={CX} profile={[[6, 150], [6, 178], [9, 181], [28, 184.6], [30, 186.6]]} flat={0.16} fill="#5B6577" dark="#3B414E" light="#A3ADBE" line={3.6} />
      <Line dots={band(0, 1)} fill={CLOTH} />
      {crests.map((a) => <React.Fragment key={a}>
        <Line dots={[clothAt(Math.max(-90, a + 3), 0.06, sway), ...along(Math.max(-90, a + 3), Math.min(90, a + 14), 1, sway)]} fill={CLOTH_D} />
        <Line dots={[clothAt(Math.min(90, a + 3), 0.14, sway), clothAt(Math.min(90, a + 3), 0.98, sway)]} isOpen stroke="#9AA4B6" width={0.9} />
      </React.Fragment>)}
      <Line dots={band(0, 1, 52, 90)} fill={CLOTH_D} opacity={0.55} />
      <Line dots={band(0.72, 0.86)} fill={RED} /><Line dots={band(0.91, 0.94)} fill={RED} />
      {crests.map((a) => <Line key={a} dots={[...along(Math.max(-90, a + 3), Math.min(90, a + 14), 0.72, sway), ...along(Math.min(90, a + 14), Math.max(-90, a + 3), 0.86, sway)]} fill={RED_D} />)}
      <Line dots={band(0, 1)} stroke={INK} width={4.6} />
      <Line dots={arcDots(CX, [R, CY], FLAT, -180, 180, 72)} fill={CLOTH} /><Line dots={arcDots(CX, [R - 5, CY], FLAT, -180, 180, 72)} stroke={CLOTH_D} width={1.4} />
      <Line dots={arcDots(CX, [R, CY], FLAT, -90, 90, 60)} isOpen stroke={INK} width={1.8} /><Line dots={arcDots(CX, [R, CY], FLAT, 90, 270, 60)} isOpen stroke={INK} width={4.6} />
    </>
  );
};

/* ---------------------------------------------------------------- what stands on it, each round (0, 0) */
const Plate = () => (
  <>
    <Line dots={arcDots(4, [45, 3.6], FLAT)} fill={INK} opacity={0.16} />
    <Line dots={arcDots(0, [44, 1.6], FLAT)} fill="#C79A3A" stroke={INK} width={3.4} /><Line dots={arcDots(0, [44, 0], FLAT)} fill="#E9C46A" stroke={INK} width={1.4} /><Line dots={arcDots(0, [41.4, 0], FLAT, 110, 170, 14)} isOpen stroke="#FFF3CC" width={1.3} />
    <Line dots={arcDots(0, [37, -1.4], FLAT)} fill={PAPER} stroke={INK} width={2.2} /><Line dots={arcDots(0, [34, -1.6], FLAT, 20, 100, 20)} isOpen stroke={PAPER_D} width={1.8} /><Line dots={arcDots(0, [27, -0.6], FLAT)} fill="#EEF1F6" stroke={PAPER_D} width={1.4} />
  </>
);
const Roast = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-25 2.6 Q-6 9 19 4.4 Q10 -1 -8 -1 Q-22 -1 -25 2.6 Z" fill="#7A3E1C" opacity="0.85" />
    {/* salad behind, roast with its cut slices, carrots and peas in front */}
    <path d="M12 -3 Q9 -13 16 -13.4 Q19 -19 24 -14.6 Q31 -14.4 28.6 -7.4 Q30 -1 22 0 Z" fill={GREEN} stroke={INK} strokeWidth="2.2" /><path d="M16 -3 Q19 -8 23 -11 M20 -5.6 L25.4 -6" fill="none" stroke={GREEN_D} strokeWidth="1.3" />
    <path d="M-24 -1 Q-26 -18 -8 -20 Q12 -21 15 -6 Q15.6 2 7 3.6 H-16 Q-23 3 -24 -1 Z" fill={MEAT} stroke={INK} strokeWidth="3" /><path d="M3 -18 Q12.6 -14.6 13.4 -5 Q13.6 0.6 7 2.2 H0 Q8 -6 3 -18 Z" fill={MEAT_D} />
    <path d="M-19.6 -9 Q-17 -15.8 -8.6 -16.8" fill="none" stroke={MEAT_L} strokeWidth="2.4" /><path d="M-14 -12.6 L-9.4 -8 M-7.4 -14 L-2.4 -9 M-0.6 -14 L3 -10.4" stroke={MEAT_D} strokeWidth="1.7" />
    {[-19, -12].map((x) => <React.Fragment key={x}><path d={`M${x - 5} 4 Q${x - 6} -6.4 ${x + 1} -7 Q${x + 8} -6.4 ${x + 7} 4 Q${x + 1} 6.6 ${x - 5} 4 Z`} fill="#E9B99A" stroke={INK} strokeWidth="2" /><path d={`M${x - 2.6} 2.6 Q${x - 3} -4 ${x + 1} -4.4`} fill="none" stroke="#C98663" strokeWidth="1.2" /></React.Fragment>)}
    {[[8, 5, -14], [15, 3, 10]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-6 -2.4 H4 Q7 -2.2 7 0 Q7 2.2 4 2.4 H-6 Q-7.6 0 -6 -2.4 Z" fill="#F08A2C" stroke={INK} strokeWidth="1.7" /><path d="M-4 -0.8 H2" stroke="#FFC48A" strokeWidth="1" /></g>)}
    {[[23, 3], [27, 0.4], [20.4, 5.4]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.5" fill="#6FBF5B" stroke={INK} strokeWidth="1.3" /><circle cx={x - 0.7} cy={y - 0.8} r="0.7" fill="#D2F0C4" /></g>)}
  </g>
);
const COVER: Ring[] = [...createProfile(-34, -3.4, (p) => 2 + 32.6 * Math.sqrt(1 - (1 - p) ** 2.2), 18), [37, -2.6], [37, 0]];
const Cover = () => (
  <>
    <Turned cx={0} profile={COVER} flat={FLAT} fill={SILVER} dark={SILVER_D} light={SILVER_L} line={4.2}>
      {/* the room in the silver: a window high on the left, the table as a dark band at the foot */}
      <Line dots={turnedDots(0, COVER.slice(5, 11), FLAT, -30, -8)} fill={PAPER} /><Line dots={[...turnedDots(0, COVER.slice(5, 11), FLAT, -20, -18)]} fill={SILVER} />
      <Line dots={turnedDots(0, COVER.slice(16, 19), FLAT)} fill={SILVER_D} opacity={0.55} />
      <Line dots={turnedDots(0, COVER.slice(-2), FLAT)} fill="#E5EAF1" stroke={INK} width={1.4} /><Line dots={turnedDots(0, COVER.slice(-2), FLAT, 45, 90)} fill={SILVER_D} />
    </Turned>
    <Turned cx={0} profile={[[4, -36.6], [3, -34.4], [6.4, -33]]} flat={FLAT} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={2.4} /><circle cy="-41" r="5" fill={YELLOW} stroke={INK} strokeWidth="2.8" /><path d="M1.4 -45 A4.2 4.2 0 0 1 1.4 -37 Q3.4 -41 1.4 -45 Z" fill={YELLOW_D} /><circle cx="-1.8" cy="-42.6" r="1.2" fill={PAPER} />
  </>
);
const BOWL = createProfile(-45, -21, (p) => 9.4 + 3.4 * Math.sin(Math.min(1, p * 1.25) * 1.5) - 12 * Math.max(0, p - 0.34) ** 2 * 2.3, 16);
/** Radius of the bowl at a height. */
const bowlAt = (y: number) => { const i = Math.min(15, Math.max(0, Math.floor(((y + 45) / 24) * 16))); const k = ((y + 45) / 24) * 16 - i; return BOWL[i][0] * (1 - k) + BOWL[i + 1][0] * k; };
const Glass = ({ wine, wave }: { wine: number; wave: number }) => {
  const level = -23 - wine * 12;
  const body: Ring[] = [[bowlAt(level) - 1.3, level], ...BOWL.filter(([, y]) => y > level + 0.4).map(([r, y]): Ring => [Math.max(0.4, r - 1.3), y - 0.8])];
  return (
    <>
      <Line dots={arcDots(3, [13, 1.6], FLAT)} fill={INK} opacity={0.18} /><Line dots={arcDots(0, [11.4, 0], FLAT)} fill="#E3EDF8" stroke={INK} width={2.4} /><path d="M-1.7 -22 V-4 Q-2 -1.8 -5.4 -0.6 H5.4 Q2 -1.8 1.7 -4 V-22 Z" fill="#E3EDF8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M-7 1.4 Q-4 2.4 0 2.4" fill="none" stroke={PAPER} strokeWidth="1" />
      <Line dots={turnedDots(0, BOWL, FLAT)} fill="#DCE9F7" opacity={0.75} /><Line dots={arcDots(0, BOWL[0], FLAT)} fill="#EEF5FC" />
      {wine > 0.02 && <><Line dots={turnedDots(0, body, FLAT)} fill={WINE} /><g transform={`rotate(${f(wave)} 0 ${f(level)})`}><Line dots={arcDots(0, body[0], FLAT)} fill={WINE_L} stroke={INK} width={0.9} /></g></>}
      <Line dots={turnedDots(0, BOWL.slice(2, 13), FLAT, -56, -38)} fill={PAPER} opacity={0.75} /><Line dots={turnedDots(0, BOWL.slice(3, 9), FLAT, 48, 56)} fill={PAPER} opacity={0.6} />
      <Line dots={turnedDots(0, BOWL, FLAT, -90, 90)} stroke={INK} width={2.6} /><Line dots={arcDots(0, BOWL[0], FLAT)} stroke={INK} width={1.8} />
    </>
  );
};
const BOTTLE: Ring[] = [[3.7, -55], [3.7, -51], [3.3, -50.6], [3.3, -38], [4.6, -34.6], [7.8, -31], [8.9, -27], [8.9, 0]];
const Bottle = () => (
  <>
    <Turned cx={0} profile={BOTTLE} flat={0.22} fill="#2F6B4A" dark="#1B432E" light="#8CC7A4" line={3.4}>
      <Line dots={turnedDots(0, [[8.9, -23], [8.9, -6]], 0.22)} fill="#F7EBD2" stroke={INK} width={1.3} /><Line dots={turnedDots(0, [[8.9, -22.4], [8.9, -6.6]], 0.22, 48, 90)} fill="#D9C499" /><Line dots={turnedDots(0, [[8.9, -20.6], [8.9, -18.4]], 0.22, -70, 90)} fill={WINE} />
      <path d="M-3.4 -10.8 Q-5 -13 -2.6 -14 Q0 -15 1.6 -13 Q3.8 -12.4 2.4 -10.2 Q0.6 -8.4 -3.4 -10.8 Z" fill={WINE} stroke={INK} strokeWidth="0.8" />
      <Line dots={turnedDots(0, [[3.7, -55], [3.7, -51], [3.3, -50.6], [3.3, -44]], 0.22)} fill={WINE} stroke={INK} width={1.1} /><Line dots={turnedDots(0, [[3.3, -50], [3.3, -44.6]], 0.22, -50, -22)} fill={WINE_L} />
    </Turned>
    <Line dots={arcDots(0, [2.3, -55], 0.22)} fill="#12241A" stroke={INK} width={1.3} />
  </>
);
const Candle = ({ t }: { t: number }) => {
  const [dx, tall] = [Math.sin(t / 17) * 1.1, 1 + Math.sin(t / 11) * 0.06];
  return (
    <>
      <Line dots={arcDots(2, [13, 1.4], FLAT)} fill={INK} opacity={0.18} />
      <Turned cx={0} profile={[[3.4, -11], [2.4, -8], [2.6, -4], [10.6, -0.8], [11, 0.4]]} flat={FLAT} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={2.6} />
      <Turned cx={0} profile={[[4.4, -37], [4.4, -10.4]]} flat={FLAT} fill="#FFF3D6" dark="#E0C48E" light={PAPER} line={2.6} top="#FFE9B0" />
      <path d="M-3.8 -36 Q-4.6 -30 -3 -27.6 Q-1.2 -27.6 -1.6 -35.6 Z" fill={PAPER} stroke={INK} strokeWidth="0.9" /><path d="M0 -37 V-40.6" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx={f(dx * 0.5)} cy="-46" r={f(11 + Math.sin(t / 19) * 0.7)} fill={YELLOW_L} opacity="0.4" />
      <path d={`M0 -38 Q-5 -42 ${f(-3 + dx * 0.4)} ${f(-47 * tall)} Q${f(dx * 0.6)} ${f(-51 * tall)} ${f(dx * 1.3)} ${f(-56 * tall)} Q${f(4.6 + dx * 0.6)} ${f(-48 * tall)} 3.8 -42 Q2.6 -38.4 0 -38 Z`} fill="#FF9A2E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d={`M0 -39 Q-2.4 -42 ${f(dx * 0.4)} ${f(-48 * tall)} Q2.8 -42 0 -39 Z`} fill={YELLOW_L} />
    </>
  );
};
const Bell = ({ ring }: { ring: number }) => (
  <>
    <Line dots={arcDots(2, [14, 1.6], FLAT)} fill={INK} opacity={0.18} />
    <Turned cx={0} profile={[[12, -2], [12.4, 0.8]]} flat={FLAT} fill="#3B414E" dark="#1F232C" light="#77808F" line={2.4} />
    <g transform={`translate(0 ${f(-ring * 0.6)})`}><Turned cx={0} profile={createProfile(-12.6, -2.6, (p) => 1.6 + 9 * Math.sqrt(1 - (1 - p) ** 2.2), 12)} flat={FLAT} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={2.6} /></g>
    <path d={`M-1.4 -12.6 V${f(-15.4 + ring * 1.6)} H1.4 V-12.6 Z`} fill={SILVER} stroke={INK} strokeWidth="1.3" /><path d={`M-3 ${f(-15 + ring * 1.6)} Q-3 ${f(-17.4 + ring * 1.6)} 0 ${f(-17.4 + ring * 1.6)} Q3 ${f(-17.4 + ring * 1.6)} 3 ${f(-15 + ring * 1.6)} Z`} fill={SILVER} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
  </>
);
/** Fork and knife lie on the cloth, seen from above at a slant. */
const Fork = () => (
  <>{[[INK, 3.4], [SILVER, 1.5]].map(([colour, width]) => <g key={colour} stroke={colour as string} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M-3.2 12 L0 0 M-3.4 -8 L-3 -3.4 Q-2.6 0 0.2 0 Q3 0 3.4 -3.4 L3.6 -8 M0 -8 V0" /></g>)}</>
);
const Knife = () => (
  <g strokeLinejoin="round"><path d="M-1.8 -10 Q3.6 -9 3 1 H-0.8 Z" fill={SILVER_L} stroke={INK} strokeWidth="1.8" /><path d="M-0.8 1 H3 L5 12.6 Q3.6 14.4 1.6 13.4 Z" fill={SILVER} stroke={INK} strokeWidth="1.8" /><path d="M1.4 -6 Q2 -3 1.8 0" stroke={SILVER_D} strokeWidth="0.9" fill="none" /></g>
);

const [GLASS_X, GLASS_Y] = [134, 126];
export const WaiterObject: Draw = ({ t }) => {
  const lift = reach(t, [20, 50], [0, 1]);
  const hover = lift * Math.sin(t / 22) * 1.6;
  const tip = reach(t, [48, 76, 104, 134], [0, 1, 1, 0]);
  const wine = soft(t, 72, 110);
  const stream = soft(t, 69, 79) * (1 - soft(t, 103, 112));
  const bell = beat(t, 6, 140, 44);
  const shake = bell > 0 && bell < 1 ? puff(bell) : 0;
  const level = GLASS_Y - 23 - wine * 12;
  return (
    <>
      <ellipse cx="102" cy="188" rx="80" ry="4" fill={INK} opacity="0.2" />
      <g opacity={soft(t, -6, 3)}>
        <g transform={`translate(0 ${f((1 - soft(t, 0, 18)) * 14)})`}>
          <Table t={t} />
          <g transform="translate(25 117)"><Candle t={t} /></g>
          <g transform="translate(75 123)">
            <Plate /><Roast />
            {[0, 1, 2].map((i) => { const p = lift > 0.3 ? loop(t, 34 + i * 26, 78) : 0; const x = -12 + i * 9; return p > 0 && <path key={i} d={`M${x} ${f(-24 - p * 20)} q-4 -4.6 0 -9 t0 -8`} fill="none" stroke="#B7C0CE" strokeWidth={f(3.2 - p * 1.5)} strokeLinecap="round" opacity={f(puff(p, 0.35) * 0.8)} />; })}
            <g transform={`translate(${f(lift * 7)} ${f(-lift * 50 + hover)}) rotate(${f(-lift * 11)})`}><Cover /></g>
          </g>
          <g transform="translate(24 134)"><Fork /></g><g transform="translate(121 135)"><Knife /></g>
          <g transform={`translate(${GLASS_X} ${GLASS_Y})`}><Glass wine={wine} wave={Math.sin(t / 8) * 2.4 * stream} /></g>
          {stream > 0.02 && <><path d={`M${GLASS_X + 0.4} 70.6 Q${GLASS_X - 1} 74 ${GLASS_X - 1} 80 V${f(level)}`} fill="none" stroke={INK} strokeWidth={f(4 * stream)} strokeLinecap="round" /><path d={`M${GLASS_X + 0.4} 70.6 Q${GLASS_X - 1} 74 ${GLASS_X - 1} 80 V${f(level)}`} fill="none" stroke={WINE} strokeWidth={f(2.4 * stream)} strokeLinecap="round" /></>}
          <g transform="translate(161 139)"><Bell ring={shake * (0.5 + 0.5 * Math.sin(t / 3.4))} />{shake > 0.02 && [-1, 1].map((s) => <path key={s} d={`M${s * 15} -10 q${s * 4} -4 ${s * 2} -9`} fill="none" stroke={blend(shake, YELLOW, INK)} strokeWidth={f(2.6 * shake)} strokeLinecap="round" />)}</g>
          {/* the bottle stands at the back; it tips round its middle and its mouth comes over the glass */}
          <Line dots={arcDots(176, [10, 118], FLAT)} fill={INK} opacity={0.2 * (1 - tip)} />
          <g transform={`translate(${f(174 + tip * 11)} ${f(117 - tip * 62)}) rotate(${f(-tip * 107)})`}><Bottle /></g>
        </g>
      </g>
    </>
  );
};
