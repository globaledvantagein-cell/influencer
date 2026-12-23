import React, { useId } from "react";
import { FRAMES as SAND_FRAMES, GRAINS, sandOf, toneAt } from "./chladniMotion";
import { BAR, barAt, filingsOf, FILINGS, FRAMES } from "./filingsMotion";
import { EASE } from "./motion";
import { COLORS, FONT } from "./theme";
import { Full, INK, type ObjectFx, OnObject, ramp, range, type SceneFx, useFx } from "./vfxTools";

/**
 * Effects taken from physics. The laws and numbers are in the motion file of each one; here they are only drawn.
 *   behind one object    IronFilings
 *   behind a whole scene  Chladni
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
          <radialGradient key={c} id={`${id}f${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(100 88) scale(262 146)">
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

/* ------------------------------------------------------------------ Chladni */
const SAND = ["#7A4E12", "#A9741F", "#C8963C"];
/** One plate on its driver. The plate is 2 wide and 2 deep; `wide` px from its middle to the front corners, `tall` px from front to back edge. */
const SandPlate: React.FC<{ t: number; x: number; y: number; wide: number; tall: number; u: number; share: number; isFalling?: boolean }> = ({ t, x, y, wide, tall, u, share, isFalling }) => {
  const id = useId().replace(/:/g, "");
  const { loud, hz } = toneAt(t, isFalling);
  const { at, born } = sandOf(isFalling);
  const f = at[Math.min(SAND_FRAMES - 1, Math.round(t))];
  // seen by an eye in front of and above it: what lies deeper is smaller and higher
  const BACK = 0.7;
  const near = (py: number) => 1 / (1 + ((1 - py) / 2) * (1 / BACK - 1));
  const place = (px: number, py: number) => { const k = near(py); return [px * wide * k, ((k - 1) / (1 - BACK)) * tall, k] as const; };
  const marks = ["", "", ""];
  for (let i = 0; i < GRAINS * share; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const [gx, gy, k] = place(f[i * 3], f[i * 3 + 1]);
    const high = age < 6 ? (1 - (age / 6) ** 2) * (50 + ((i * 37) % 101) * 1.6) : f[i * 3 + 2] * 26;
    marks[i % 3] += `M${gx.toFixed(1)} ${(gy - high * k * u).toFixed(1)}h.01`;
  }
  const edge = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => place(a, b).slice(0, 2).map((v) => v.toFixed(1)).join(" "));
  const sheet = `M${edge.join(" L")} Z`;
  const thick = 11 * u;
  const buzz = Math.sin(t * 2.2) * 2.6 * u * loud;
  const box = 168 * u;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F4F7FC" /><stop offset="0.42" stopColor="#DCE4F0" /><stop offset="0.5" stopColor="#F1F5FB" /><stop offset="0.62" stopColor="#D3DCEB" /><stop offset="1" stopColor="#C3CEE1" /></linearGradient></defs>
      {/* the driver under the plate: a loudspeaker without its cone, and the generator that feeds it */}
      <ellipse cy={130 * u} rx={wide * 0.62} ry={17 * u} fill={INK} opacity="0.1" />
      <g stroke={INK} strokeWidth={6 * u}>
        <rect x={-box} y={-30 * u} width={box * 2} height={158 * u} rx={16 * u} fill={COLORS.blue} />
        <rect x={-box + 18 * u} y={32 * u} width={206 * u} height={76 * u} rx={9 * u} fill="#12203B" />
        <circle cx={box - 62 * u} cy={70 * u} r={34 * u} fill="#EEF2F9" />
        <path d={`M0 ${-8 * u} V${-28 * u}`} transform={`translate(${box - 62 * u} ${70 * u}) rotate(${(-130 + (hz / 5000) * 260).toFixed(1)})`} strokeWidth={8 * u} />
      </g>
      <text x={-box + 121 * u} y={88 * u} fontFamily={FONT.display} fontWeight="700" fontSize={52 * u} fill={COLORS.yellow} textAnchor="middle" style={{ fontVariantNumeric: "tabular-nums" }}>{`${hz} Hz`}</text>
      <g stroke={INK} strokeWidth={5.5 * u}>
        <path d={`M${edge[3]} L${edge[2]} v${thick} L${edge[3].split(" ")[0]} ${thick} Z`} fill="#8796B4" />
        <path d={sheet} fill={`url(#${id}m)`} />
      </g>
      {loud > 0.05 && (
        <g fill="none" stroke={INK} strokeWidth={3 * u} opacity={(0.55 * loud).toFixed(2)}>
          {[-1, 1].map((s) => range(3).map((i) => <path key={`${s}${i}`} d={`M${s * (wide + (20 + i * 17) * u)} ${(-26 - i * 7) * u} q${s * (10 + i * 3) * u} ${(26 + i * 7) * u} 0 ${(52 + i * 14) * u}`} transform={`translate(0 ${(buzz * (i % 2 ? 1 : -1)).toFixed(1)})`} />))}
        </g>
      )}
      {marks.map((d, i) => <path key={i} d={d} fill="none" stroke={SAND[i]} strokeWidth={(5.6 - i * 0.5) * (wide / 430)} strokeLinecap="round" />)}
    </g>
  );
};
/** Sand on a singing plate: it runs to the lines that stand still, and to new ones with every new tone. */
export const Chladni: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const share = Math.min(1, power) * (isLite ? 0.5 : 1);
  const rise = (1 - EASE.out(ramp(t, 0, 16))) * 620 * u;
  // a Short has room under the text; on a wide picture two plates stand beside it, one going up the scale, one down
  return (
    <Full opacity={seen}>
      <g transform={`translate(0 ${rise.toFixed(1)})`}>
        {H > W
          ? <SandPlate t={t} x={W / 2} y={H * 0.913} wide={440 * u} tall={345 * u} u={u} share={share} />
          : [0.15, 0.85].map((k) => <SandPlate key={k} t={t} x={W * k} y={H * 0.875} wide={250 * u} tall={188 * u} u={u * 0.72} share={share * 0.75} isFalling={k > 0.5} />)}
      </g>
    </Full>
  );
};
