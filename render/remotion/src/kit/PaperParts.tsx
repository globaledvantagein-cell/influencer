import React from "react";
import { loop } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, INK, PAPER, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, type Place, type createIso, cutTo, drawOn, layOn, linePath, ring, roundRect, straight } from "./paperShapes";

/** Parts that papers and cards share: outlines, printed lines, lettering, photo field, contact chip, machine-readable lines. */
type Look = { fill?: string; stroke?: string; width?: number; opacity?: number };

/** A closed outline on a sheet; `within` cuts it to the outline it lies on. */
export const Shape: React.FC<Look & { on: Place; dots: Dot[]; within?: Dot[] }> = ({ on, dots, within, fill = "none", stroke = "none", width = 3, opacity }) => {
  const kept = within ? cutTo(dots, within) : dots;
  return kept.length < 3 ? null : <path d={drawOn(on, kept)} fill={fill} stroke={stroke} strokeWidth={width} strokeLinejoin="round" opacity={opacity} />;
};
/** An open line on a sheet. */
export const Stroke: React.FC<{ on: Place; dots: Dot[]; stroke?: string; width?: number; opacity?: number; dash?: string; cap?: "round" | "butt" }> = ({ on, dots, stroke = INK, width = 1.6, opacity, dash, cap = "round" }) => (
  dots.length < 2 ? null : <path d={drawOn(on, dots, true)} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap={cap} strokeLinejoin="round" opacity={opacity} strokeDasharray={dash} />
);
/** Printed lines of text seen from afar: [u, v, length]. `share` 0 to 1 = how much of each is there. */
export const PrintedLines: React.FC<{ on: Place; lines: [u: number, v: number, length: number][]; stroke: string; width: number; share?: number }> = ({ on, lines, stroke, width, share = 1 }) => (
  <>{lines.map(([u, v, length]) => (share <= 0.02 ? null : <Stroke key={`${u} ${v}`} on={on} dots={straight([u, v], [u + length * share, v], 8)} stroke={stroke} width={width} opacity={Math.min(1, share * 5)} />))}</>
);
export const Words: React.FC<{ on: Place; u: number; v: number; size: number; children: string; fill?: string; font?: string; weight?: number; anchor?: "start" | "middle" | "end"; length?: number; spacing?: number; opacity?: number }> = ({ on, u, v, size, children, fill = INK, font = "Barlow Condensed", weight = 700, anchor = "start", length, spacing, opacity }) => (
  <g transform={layOn(on, u, v)} opacity={opacity}>
    <text textAnchor={anchor} fontFamily={font} fontWeight={weight} fontSize={size} fill={fill} letterSpacing={spacing} textLength={length} lengthAdjust="spacingAndGlyphs">{children}</text>
  </g>
);

/** Where the photo goes: an empty field that a soft light passes over. No portrait. */
export const PhotoField: React.FC<{ on: Place; u: number; v: number; width: number; height: number; t: number; radius?: number; line?: number; fill?: string; light?: string }> = ({ on, u, v, width, height, t, radius = 1.6, line = 2, fill = SKY, light = "#E6EFFD" }) => {
  const frame = roundRect(u, v, u + width, v + height, radius, 4);
  const lean = width * 0.55;
  const stripe = (from: number, wide: number): Dot[] => [[u + from + lean, v - 1], [u + from + lean + wide, v - 1], [u + from + wide - lean, v + height + 1], [u + from - lean, v + height + 1]];
  const way = loop(t, 60, 170);
  const run = -width * 0.9 + width * 2.6 * Math.min(1, way * 2.6);
  return (
    <>
      <Shape on={on} dots={frame} fill={fill} />
      <Shape on={on} dots={stripe(width * 0.3, width * 0.26)} within={frame} fill={light} />
      <Shape on={on} dots={stripe(width * 0.68, width * 0.09)} within={frame} fill={light} />
      {way > 0 && way < 0.39 && <Shape on={on} dots={stripe(run, width * 0.34)} within={frame} fill={PAPER} opacity={0.7 * swell(way / 0.39)} />}
      <Shape on={on} dots={frame} stroke={INK} width={line} />
    </>
  );
};

/** The gold contact plate of a chip card with its eight fields (ISO 7816), corners rounded, a light along the top. */
export const ContactChip: React.FC<{ on: Place; u: number; v: number; width?: number; height?: number; line?: number }> = ({ on, u, v, width = 26, height = 21, line = 2.4 }) => {
  const plate = roundRect(u, v, u + width, v + height, 3.4, 5);
  const at = (a: number, b: number): Dot => [u + a * width, v + b * height];
  const seams: Dot[][] = [
    [at(0, 0.33), at(0.3, 0.33)], [at(0, 0.66), at(0.3, 0.66)], [at(0.7, 0.33), at(1, 0.33)], [at(0.7, 0.66), at(1, 0.66)],
    [at(0.36, 0), at(0.36, 0.18), at(0.3, 0.3), at(0.3, 0.7), at(0.36, 0.82), at(0.36, 1)],
    [at(0.64, 0), at(0.64, 0.18), at(0.7, 0.3), at(0.7, 0.7), at(0.64, 0.82), at(0.64, 1)],
  ];
  return (
    <>
      <Shape on={on} dots={plate} fill={YELLOW} />
      <Shape on={on} dots={roundRect(u + width * 0.7, v, u + width, v + height, 0)} within={plate} fill={YELLOW_D} opacity={0.55} />
      <Shape on={on} dots={roundRect(u, v + height * 0.05, u + width, v + height * 0.17, 0)} within={plate} fill={YELLOW_L} />
      {seams.map((dots, i) => <Stroke key={i} on={on} dots={dots} stroke="#8A6108" width={line * 0.46} cap="butt" />)}
      <Shape on={on} dots={plate} stroke={INK} width={line} />
    </>
  );
};

/** Lines a machine reads: letters of one width and rows of "<", too small to be read as anything. */
export const MachineLines: React.FC<{ on: Place; u: number; v: number; width: number; rows?: number; gap?: number; signs?: number; size?: number; line?: number; stroke?: string }> = ({ on, u, v, width, rows = 2, gap = 6, signs = 26, size = 2.6, line = 0.9, stroke = INK }) => (
  <path
    fill="none" stroke={stroke} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round"
    d={Array.from({ length: rows * signs }, (_, i) => {
      const [row, n] = [Math.floor(i / signs), i % signs];
      const [cu, cv] = [u + ((n + 0.5) * width) / signs, v + row * gap];
      const r = size / 2;
      const w = Math.min(r * 0.6, (width / signs) * 0.32);
      const isFiller = (row * 5 + n * 7) % 11 > 6 || n > signs * (row === 0 ? 0.66 : 0.78);
      const kind = (n * 3 + row * 2) % 4;
      const dots: Dot[] = isFiller ? [[cu + w, cv - r * 0.8], [cu - w, cv], [cu + w, cv + r * 0.8]]
        : kind === 0 ? [[cu - w, cv + r], [cu - w, cv - r], [cu + w, cv - r], [cu + w, cv + r]]
          : kind === 1 ? [[cu + w, cv - r], [cu - w, cv - r], [cu - w, cv + r], [cu + w, cv + r]]
            : kind === 2 ? [[cu - w, cv - r], [cu, cv], [cu, cv + r]]
              : [[cu - w, cv + r], [cu, cv - r], [cu + w, cv + r]];
      return drawOn(on, dots, true);
    }).join(" ")}
  />
);

/** The fine wavy lines of security paper: `count` lines that swing against each other, cut to the sheet by staying inside it. */
export const SecurityWaves: React.FC<{ on: Place; from: Dot; to: Dot; count: number; stroke: string; width?: number; swing?: number; waves?: number; opacity?: number }> = ({ on, from, to, count, stroke, width = 0.7, swing = 2, waves = 3, opacity }) => (
  <path
    fill="none" stroke={stroke} strokeWidth={width} opacity={opacity}
    d={Array.from({ length: count }, (_, i) => {
      const v = from[1] + ((to[1] - from[1]) * (i + 0.5)) / count;
      return drawOn(on, Array.from({ length: 49 }, (_, k): Dot => [from[0] + ((to[0] - from[0]) * k) / 48, v + Math.sin((k / 48) * waves * 2 * Math.PI + i * 0.9) * swing]), true);
    }).join(" ")}
  />
);
/** A guilloche rosette: one line that runs round and round and closes. */
export const Rosette: React.FC<{ on: Place; u: number; v: number; r: number; petals?: number; stroke: string; width?: number }> = ({ on, u, v, r, petals = 9, stroke, width = 0.7 }) => (
  <>
    {[0, 0.5].map((phase) => (
      <path key={phase} fill="none" stroke={stroke} strokeWidth={width} d={drawOn(on, Array.from({ length: 145 }, (_, i): Dot => { const a = (i / 144) * 2 * Math.PI; const way = r * (0.72 + 0.26 * Math.cos(petals * a + phase * 2 * Math.PI)); return [u + Math.cos(a) * way, v + Math.sin(a) * way]; }), true)} />
    ))}
    <Shape on={on} dots={ring(u, v, r * 0.34, 24)} stroke={stroke} width={width} />
  </>
);
/** Soft dark stripes where a sheet goes down into a fold: `side` = to which side of `u` they spread. */
export const FoldShade: React.FC<{ on: Place; u: number; height: number; side: 1 | -1; reach: number; within?: Dot[]; opacity?: number }> = ({ on, u, height, side, reach, within, opacity = 0.1 }) => (
  <>{[1, 0.62, 0.3].map((k) => <Shape key={k} on={on} dots={side > 0 ? roundRect(u, 0, u + reach * k, height) : roundRect(u - reach * k, 0, u, height)} within={within} fill={INK} opacity={opacity} />)}</>
);

/** A fountain pen from the tip of its nib to its end cap; the two points give direction and length (76 = as it is drawn). */
export const FountainPen: React.FC<{ tip: Dot; end: Dot; width?: number }> = ({ tip, end, width = 1 }) => {
  const length = Math.hypot(end[0] - tip[0], end[1] - tip[1]) / 76;
  const angle = (Math.atan2(end[0] - tip[0], tip[1] - end[1]) * 180) / Math.PI;
  const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <g transform={`translate(${tip[0].toFixed(2)} ${tip[1].toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${width} ${length.toFixed(4)})`}>
      <path d="M0 0 L-4.6 -12 Q-5 -15 -4.6 -17 H4.6 Q5 -15 4.6 -12 Z M-6 -17 L-7 -32 V-66 Q-7 -76 0 -76 Q7 -76 7 -66 V-32 L6 -17 Z" fill={INK} {...line} strokeWidth="4.4" />
      <path d="M0 0 L-4.6 -12 Q-5 -15 -4.6 -17 H4.6 Q5 -15 4.6 -12 Z" fill={YELLOW} />
      <path d="M0 0 L4.6 -12 Q5 -15 4.6 -17 H1.4 V-11 Z" fill={YELLOW_D} />
      <path d="M0 -1 V-10.6" {...line} strokeWidth="1" /><circle cy="-11.6" r="1.4" fill={INK} />
      <path d="M-5.4 -18 L-6.4 -31 H6.4 L5.4 -18 Z" fill="#2B3350" />
      <path d="M-3.4 -20 L-4 -29" stroke="#6C7795" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="-7" y="-36" width="14" height="4.6" fill={YELLOW} /><path d="M3 -36 H7 V-31.4 H3 Z" fill={YELLOW_D} />
      <path d="M-7 -37.4 H7 V-66 Q7 -76 0 -76 Q-7 -76 -7 -66 Z" fill={BLUE} />
      <path d="M2.6 -37.4 H7 V-66 Q7 -74.6 1.4 -76 Q3 -72 2.6 -66 Z" fill={BLUE_D} />
      <path d="M-4 -41 V-66" stroke={BLUE_L} strokeWidth="1.9" strokeLinecap="round" />
      <path d="M-7 -53 H7" {...line} strokeWidth="1.8" /><path d="M-7 -55.4 H7" stroke={YELLOW} strokeWidth="1.6" />
      <path d="M1 -73 Q8.6 -73.6 8.6 -67 V-50" fill="none" {...line} strokeWidth="4.6" />
      <path d="M1 -73 Q8.6 -73.6 8.6 -67 V-50" fill="none" stroke={YELLOW} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
};

/** A round seal with a scalloped rim, lying flat on the sheet; what is on it comes as children (drawn round 0, 0). */
export const RoundSeal: React.FC<{ on: Place; u: number; v: number; r: number; fill: string; shade: string; light: string; turn?: number; size?: number; line?: number; teeth?: number; children?: React.ReactNode }> = ({ on, u, v, r, fill, shade, light, turn = 0, size = 1, line = 2.6, teeth = 24, children }) => {
  const rim = `M${Array.from({ length: teeth * 2 }, (_, i) => { const a = (i / (teeth * 2)) * 2 * Math.PI; const way = i % 2 ? r * 0.93 : r; return `${(Math.cos(a) * way).toFixed(2)} ${(Math.sin(a) * way).toFixed(2)}`; }).join(" L")} Z`;
  const inner = r * 0.8;
  return (
    <g transform={`${layOn(on, u, v)} rotate(${turn}) scale(${size})`}>
      <path d={rim} fill={fill} stroke={INK} strokeWidth={line} strokeLinejoin="round" />
      <g transform={`rotate(${-turn})`}>
        <path d={`M${inner * 0.38} ${-inner * 0.925} A${inner} ${inner} 0 0 1 ${inner * 0.38} ${inner * 0.925} A${inner * 1.3} ${inner * 1.3} 0 0 0 ${inner * 0.38} ${-inner * 0.925} Z`} fill={shade} />
        <path d={`M${-inner * 0.72} ${-inner * 0.32} A${inner * 0.79} ${inner * 0.79} 0 0 1 ${-inner * 0.1} ${-inner * 0.78}`} fill="none" stroke={light} strokeWidth={r * 0.09} strokeLinecap="round" />
      </g>
      <circle r={inner} fill="none" stroke={PAPER} strokeWidth={r * 0.06} />
      {children}
    </g>
  );
};

/** An upright box in an isometric world: left side, right side, top; all of them share their corners. */
export const IsoBox: React.FC<{ world: ReturnType<typeof createIso>; x: number; y: number; w: number; dp: number; z: number; h: number; fill: string; left: string; right: string; line: number }> = ({ world, x, y, w, dp, z, h, fill, left, right, line }) => {
  const sides: [Dot[], string][] = [
    [[world(x, y + dp, z), world(x + w, y + dp, z), world(x + w, y + dp, z + h), world(x, y + dp, z + h)], left],
    [[world(x + w, y + dp, z), world(x + w, y, z), world(x + w, y, z + h), world(x + w, y + dp, z + h)], right],
    [[world(x, y, z + h), world(x + w, y, z + h), world(x + w, y + dp, z + h), world(x, y + dp, z + h)], fill],
  ];
  return <>{sides.map(([dots, colour], i) => <path key={i} d={linePath(dots)} fill={colour} stroke={INK} strokeWidth={line} strokeLinejoin="round" />)}</>;
};
