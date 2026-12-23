import React, { useId } from "react";
import { BAR, barAt, filingsOf, FILINGS, FRAMES } from "./filingsMotion";
import { FONT } from "./theme";
import { INK, type ObjectFx, OnObject, useFx } from "./vfxTools";

/**
 * Effects taken from physics. The laws and numbers are in the motion file of each one; here they are only drawn.
 *   behind one object   IronFilings
 */
const FILING_SHADES = ["#28334A", "#47536D", "#69758F"];
/** Iron filings are strewn round the object, a bar magnet slides in behind it: they turn, are tapped into lines, follow. */
export const IronFilings: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { at, born } = filingsOf();
  const f = at[Math.min(FRAMES - 1, Math.round(t))];
  const bar = barAt(t);
  const n = Math.round(FILINGS * Math.min(1, power) * (isLite ? 0.5 : 1));
  const marks = ["", "", ""];
  for (let i = 0; i < n; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const [dx, dy] = [f[i * 4 + 2], f[i * 4 + 3]];
    const fall = age < 5 ? (1 - age / 5) ** 2 * 30 : 0;
    marks[i % 3] += `M${(f[i * 4] - dx).toFixed(1)} ${(f[i * 4 + 1] - dy - fall).toFixed(1)}l${(2 * dx).toFixed(1)} ${(2 * dy).toFixed(1)}`;
  }
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        {/* strongest beside the object, faint under the words and at the rim of the sheet */}
        {FILING_SHADES.map((c, i) => (
          <radialGradient key={c} id={`${id}f${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(100 88) scale(262 156)">
            <stop offset="0.55" stopColor={c} /><stop offset="0.78" stopColor={c} stopOpacity="0.45" /><stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g transform={`translate(${bar.x.toFixed(2)} ${bar.y.toFixed(2)}) rotate(${bar.a.toFixed(2)})`} stroke={INK} strokeWidth="4">
        <path d={`M0 ${-BAR.wide / 2} H${-BAR.long / 2 + 5} q-5 0 -5 5 v${BAR.wide - 10} q0 5 5 5 H0 Z`} fill="#EE8078" />
        <path d={`M0 ${-BAR.wide / 2} H${BAR.long / 2 - 5} q5 0 5 5 v${BAR.wide - 10} q0 5 -5 5 H0 Z`} fill="#7CCB9C" />
        <path d={`M${-BAR.long / 2 + 9} ${-BAR.wide / 2 + 8} H-6 M6 ${-BAR.wide / 2 + 8} H${BAR.long / 2 - 9}`} stroke="#fff" strokeWidth="4" opacity="0.6" />
        <g fill={INK} stroke="none" fontFamily={FONT.display} fontWeight="700" fontSize="29" textAnchor="middle"><text x={-BAR.long / 2 + 20} y="13">N</text><text x={BAR.long / 2 - 20} y="13">S</text></g>
      </g>
      {marks.map((d, i) => <path key={i} d={d} fill="none" stroke={`url(#${id}f${i})`} strokeWidth={1.75 - i * 0.2} strokeLinecap="butt" />)}
    </OnObject>
  );
};
