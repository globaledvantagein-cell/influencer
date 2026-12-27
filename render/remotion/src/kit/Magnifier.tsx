import React from "react";
import { INK, PAPER } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * A magnifying glass that shows an inner detail while the whole object stays in sight. The children are drawn a second
 * time by the caller, larger, in artboard coordinates; the round glass cuts them. `shown` 0→1: it comes in from the lower
 * right and grows; `handle` = direction of the handle in degrees (0 = right, 90 = down). `id` must be unique on the page.
 */
type MagnifierProps = { id: string; x: number; y: number; r: number; shown: number; handle?: number; fill?: string; children: React.ReactNode };
const RIM = "#D6A544";
const RIM_L = "#F6DC96";
const f2 = (v: number) => v.toFixed(2);

export const Magnifier = ({ id, x, y, r, shown, handle = 48, fill = "#F3EEEA", children }: MagnifierProps) => {
  if (shown < 0.02) return null;
  const arc = 2 * Math.PI * (r + 0.8);
  const round = { strokeLinecap: "round" as const };
  return (
    <g opacity={f2(Math.min(1, shown * 7))} transform={`translate(${f2(x + (1 - shown) * 46)} ${f2(y + (1 - shown) * 34)}) scale(${f2(0.25 + 0.75 * shown)}) translate(${f2(-x)} ${f2(-y)})`}>
      <g transform={`translate(${f2(x)} ${f2(y)}) rotate(${f2(handle)}) translate(${f2(r - 42)} 0)`}><path d="M45 0 H52" stroke={INK} strokeWidth="7" {...round} /><path d="M45 0 H52" stroke={RIM} strokeWidth="3.4" /><path d="M54 0 H70" stroke={INK} strokeWidth="10" {...round} /><path d="M54 0 H70" stroke="#8A5530" strokeWidth="6" {...round} /><path d="M55 -1.4 H68" stroke="#C98A56" strokeWidth="1.2" {...round} /></g>
      <Own.clipPath id={id}><circle cx={f2(x)} cy={f2(y)} r={r} /></Own.clipPath>
      <circle cx={f2(x)} cy={f2(y)} r={r} fill={fill} />
      <Own.g clipPath={`url(#${id})`}>{children}</Own.g>
      <path d={`M${f2(x - r * 0.78)} ${f2(y - r * 0.34)} A${f2(r * 0.86)} ${f2(r * 0.86)} 0 0 1 ${f2(x - r * 0.28)} ${f2(y - r * 0.8)}`} fill="none" stroke={PAPER} strokeWidth="3" opacity="0.45" {...round} />
      <circle cx={f2(x)} cy={f2(y)} r={r + 2} fill="none" stroke={INK} strokeWidth="8" /><circle cx={f2(x)} cy={f2(y)} r={r + 2} fill="none" stroke={RIM} strokeWidth="4" /><circle cx={f2(x)} cy={f2(y)} r={r + 2.8} fill="none" stroke={RIM_L} strokeWidth="1" strokeDasharray={`${f2(arc * 0.22)} ${f2(arc)}`} strokeDashoffset={f2(-arc * 0.54)} />
    </g>
  );
};
