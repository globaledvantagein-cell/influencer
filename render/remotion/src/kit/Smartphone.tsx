import React from "react";
import { INK, PAPER } from "./objectStyle";
import { Own } from "./ownIds";
import { linePath, roundRect } from "./paperShapes";
import { Disc, Line, Mark, Patch, Slab } from "./SolidParts";
import { type Space, hullOf } from "./solidShapes";

/** Half of the phone's width and height, and its thickness; the screen reaches SCREEN from the middle. */
export const PHONE: [number, number, number] = [41, 80, 9];
export const SCREEN: [number, number] = [37, 76];
const [GLASS, FRAME, FRAME_D, FRAME_L] = ["#15171C", "#A3ADBE", "#6B7484", "#E9EDF4"];

/**
 * A smartphone turned in space by `on` (0, 0, 0 is the middle of its glass; its right side should look at us): metal frame
 * with aerial gaps, keys on the side, black edge, camera hole and speaker slit. `children` are cut to the screen.
 */
export const Smartphone: React.FC<{ on: Space; id: string; line?: number; shine?: number; children: React.ReactNode }> = ({ on, id, line = 5, shine = 0.1, children }) => {
  const [w, h, thick] = PHONE;
  const [sw, sh] = SCREEN;
  const outline = roundRect(-w, -h, w, h, 13, 9);
  const screen = roundRect(-sw, -sh, sw, sh, 9.4, 8).map(([x, y]) => on(x, y));
  const key = (from: number, to: number) => (
    <>
      <Line dots={hullOf([[w - 1, from], [w - 1, to], [w + 1.6, from + 0.8], [w + 1.6, to - 0.8]].flatMap(([x, y]) => [on(x, y, -6.6), on(x, y, -2.6)]))} fill={FRAME_L} stroke={INK} width={1.7} />
      <Line dots={[on(w + 1.6, from + 0.8, -6.6), on(w + 1.6, to - 0.8, -6.6), on(w + 1.6, to - 0.8, -2.6), on(w + 1.6, from + 0.8, -2.6)]} fill={FRAME} stroke={INK} width={0.8} />
    </>
  );
  return (
    <>
      <Slab on={on} dots={outline} back={-thick} front={0} fill={FRAME} dark={FRAME_D} light={FRAME_L} face={GLASS} line={line * 0.62}>
        {/* metal edge round the glass */}
        <Line dots={roundRect(-w + 0.9, -h + 0.9, w - 0.9, h - 0.9, 12.2, 9).map(([x, y]) => on(x, y))} stroke={FRAME_L} width={1.1} />
      </Slab>
      {[-h + 17, h - 17].map((y) => <Line key={y} dots={[on(w, y, 0), on(w, y, -thick)]} isOpen stroke={INK} width={1.1} cap="butt" />)}
      {key(-38, -16)}{key(-10, 2)}
      <Own.clipPath id={id}><path d={linePath(screen)} /></Own.clipPath>
      <Own.g clipPath={`url(#${id})`}>
        {children}
        {/* light lying over the glass */}
        <Mark on={on} dots={[[-12, -sh], [8, -sh], [-sw + 6, 20], [-sw, 20], [-sw, -8]]} isClosed fill={PAPER} opacity={shine} />
      </Own.g>
      <Line dots={screen} stroke={INK} width={1.8} />
      <Patch on={on} box={[-7, -h + 1.9, 7, -h + 3.1]} round={0.6} fill="#5B6577" />
      <Disc on={on} cx={0} cy={-69.6} r={3} fill={GLASS} /><Disc on={on} cx={-0.8} cy={-70.4} r={1} fill="#4C6FA8" />
    </>
  );
};

/** Signs at the top of the screen: signal, wireless net, battery (`charge` from 0 to 1). */
export const StatusBar: React.FC<{ on: Space; colour: string; charge?: number }> = ({ on, colour, charge = 0.8 }) => (
  <>
    {[0, 1, 2, 3].map((i) => <Mark key={i} on={on} dots={[[-30 + i * 2.6, -67.4], [-30 + i * 2.6, -69.2 - i * 1.2]]} stroke={colour} width={1.6} />)}
    <Mark on={on} dots={[[13.6, -71], [16, -72.4], [18.4, -71]]} stroke={colour} width={1.2} /><Mark on={on} dots={[[14.8, -69.2], [16, -69.9], [17.2, -69.2]]} stroke={colour} width={1.2} /><Disc on={on} cx={16} cy={-67.6} r={0.8} fill={colour} />
    <Patch on={on} box={[21.4, -72.4, 30.4, -67]} round={1.4} stroke={colour} width={1} /><Patch on={on} box={[22.6, -71.2, 22.6 + 6.6 * charge, -68.2]} round={0.6} fill={colour} /><Mark on={on} dots={[[31.6, -70.6], [31.6, -68.8]]} stroke={colour} width={1.1} />
  </>
);
