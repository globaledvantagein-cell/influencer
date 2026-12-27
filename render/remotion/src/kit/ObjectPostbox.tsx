import { puff, soft } from "./calm";
import { BLUE, BLUE_D, type Draw, GREY, INK, PAPER, PAPER_D, RED, SKY, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";
import { flapAngle, flight, letterAt, poleSway, pushed } from "./postboxMotion";
import { type Vec3, camera } from "./physics";
import { Own } from "./ownIds";

/**
 * Post box, as it stands on German pavements: a yellow box with a soft-cornered cover over a narrower skirt, on a
 * galvanised steel pole. The slot with its flap is on the narrow side with the horn below it; the wide side carries the
 * black-framed plate with the collection times and the lock. Seen from the corner, in perspective.
 * Letters sail in, line up with the slot and slide through; flap and pole are simulated (postboxMotion.ts).
 * The horn is our own drawing of the old postal sign, not the company's logo.
 */
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const STEEL_L = "#E6EBF3";
const SIDE = "#F3B32C"; // the narrow side, a little in shade
const STONES = ["#B9B3AC", "#A9A39C", "#C6C0B8", "#B1AAA4"];

const cam = camera(100, 74, 540);
const YAW = (33 * Math.PI) / 180;
const [CO, SI] = [Math.cos(YAW), Math.sin(YAW)];
const CORNER: [number, number] = [79, 34]; // x, z of the edge that points at us
/** Point on the box: a along the wide side, b along the narrow side (both from the near edge), y down. */
const B = (a: number, b: number, y: number): Vec3 => [CORNER[0] + a * CO - b * SI, y, CORNER[1] - a * SI - b * CO];
const [WIDE, NARROW] = [112, 92];
const [TOP, LOW] = [20, 122];
/** On the wide side: u from its near edge, n standing out from it. The same for the narrow side, u from its far edge. */
const onWide = (u: number, y: number, n = 0): Vec3 => B(u, -n, y);
const onNarrow = (u: number, y: number, n = 0): Vec3 => B(-n, NARROW - u, y);
const quad = (at: (u: number, y: number, n?: number) => Vec3, u0: number, y0: number, u1: number, y1: number, n = 0) => cam.path([at(u0, y0, n), at(u1, y0, n), at(u1, y1, n), at(u0, y1, n)]);
/** Lays a flat drawing (its own units = box units) on a side, origin at (u, y). */
const lay = (at: (u: number, y: number, n?: number) => Vec3, u: number, y: number, n = 0) => {
  const p = cam.point(at(u, y, n));
  const px = cam.point(at(u + 1, y, n));
  const py = cam.point(at(u, y + 1, n));
  return `matrix(${px[0] - p[0]} ${px[1] - p[1]} ${py[0] - p[0]} ${py[1] - p[1]} ${p[0]} ${p[1]})`;
};
/** The visible outline of the cover from the far left edge round the near corner to the right end, at height y. */
const footprint = (inset: number, r: number) => {
  const points: [number, number][] = [];
  const arc = (ca: number, cb: number, from: number, to: number) => { for (let k = 0; k <= 7; k++) { const g = ((from + ((to - from) * k) / 7) * Math.PI) / 180; points.push([ca + Math.cos(g) * r, cb + Math.sin(g) * r]); } };
  arc(inset + r, NARROW - inset - r, 90, 180);
  arc(inset + r, inset + r, 180, 270);
  arc(WIDE - inset - r, inset + r, 270, 360);
  return points;
};
const COVER = footprint(0, 9);
const SKIRT = footprint(6, 6);
const band = (shape: [number, number][], y0: number, y1: number, from = 0, to = shape.length) => {
  const part = shape.slice(from, to);
  return cam.path([...part.map(([a, b]) => B(a, b, y0)), ...[...part].reverse().map(([a, b]) => B(a, b, y1))]);
};
const thin = { ...d, strokeWidth: 2.3 };

/* ---------------------------------------------------------------- letters */
type LetterKind = { paper: string; shade: string; stamp: string; air?: boolean };
const KINDS: LetterKind[] = [
  { paper: PAPER, shade: PAPER_D, stamp: RED },
  { paper: "#F1DDB8", shade: "#D9BE8C", stamp: BLUE, air: true },
  { paper: SKY, shade: "#A9C4F5", stamp: "#22A05A" },
];
const [LW, LH] = [58, 41];
const mixVec = (a: Vec3, b: Vec3, p: number): Vec3 => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
const unit = (v: Vec3): Vec3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

const Letter = ({ kind, clock }: { kind: LetterKind; clock: number }) => {
  const p = flight(clock);
  const inside = pushed(clock);
  // flat sheets do not fly straight: they rock from side to side, less and less as they are brought into line
  const rock = Math.sin(clock / 3.2) * (1 - p) ** 1.3;
  const far: Vec3 = [-14, 0, 70];
  const slot = onNarrow(NARROW / 2, 45, 0);
  const middle: Vec3 = mixVec(far, slot, p);
  const lead: Vec3 = [middle[0], middle[1] - Math.sin(p * Math.PI) * 5 + rock * 9, middle[2] + Math.sin(p * Math.PI) * 10];
  // its two directions: first it shows its face, then it lies in the plane of the slot with the far edge first
  const across = unit(mixVec([0.96, -0.12 + rock * 0.5, 0.2], [SI, 0, CO], p));
  const down = unit(mixVec([0.12 - rock * 0.4, 0.95, 0.25], [-CO * 0.86, 0.5, SI * 0.86], p));
  const at = (u: number, v: number): Vec3 => {
    const w = (u - 0.5) * LW;
    const h = v * LH - inside * LH;
    const bend = Math.sin(v * Math.PI) * (1.6 + rock * 3) * (1 - inside);
    return [lead[0] + across[0] * w + down[0] * h, lead[1] + across[1] * w + down[1] * h + bend, lead[2] + across[2] * w + down[2] * h];
  };
  const v0 = inside; // what is through the slot is out of sight
  if (v0 > 0.985) return null;
  const edge = (f: (k: number) => Vec3) => Array.from({ length: 7 }, (_, i) => f(i / 6));
  const area = (u0: number, a: number, u1: number, b: number) => {
    const s = Math.max(a, v0);
    return s >= b ? "" : cam.path([...edge((k) => at(u0 + (u1 - u0) * k, s)), ...edge((k) => at(u1, s + (b - s) * k)), ...edge((k) => at(u1 - (u1 - u0) * k, b)), ...edge((k) => at(u0, b - (b - s) * k))]);
  };
  const line = (u0: number, u1: number, v: number) => (v < v0 ? "" : cam.path(edge((k) => at(u0 + (u1 - u0) * k, v)), true));
  return (
    <g strokeLinejoin="round" strokeLinecap="round" opacity={soft(clock, 0, 14)}>
      <path d={area(0, 0, 1, 1)} fill={kind.paper} {...o} strokeWidth={4} />
      <path d={area(0.94, 0.02, 0.99, 0.98)} fill={kind.shade} />
      {kind.air && Array.from({ length: 9 }, (_, i) => <path key={i} d={area(0.02 + i * 0.108, 0.93, 0.07 + i * 0.108, 0.985)} fill={i % 2 ? RED : BLUE} />)}
      {kind.air && Array.from({ length: 9 }, (_, i) => <path key={i} d={area(0.02 + i * 0.108, 0.015, 0.07 + i * 0.108, 0.07)} fill={i % 2 ? BLUE : RED} />)}
      {/* stamp with its toothed edge, postmark waves over it, address */}
      <path d={area(0.74, 0.12, 0.92, 0.44)} fill={PAPER} stroke={INK} strokeWidth="1.5" strokeDasharray="1.7 1.1" />
      <path d={area(0.77, 0.17, 0.89, 0.39)} fill={kind.stamp} />
      {[0.18, 0.26, 0.34].map((v) => <path key={v} d={line(0.5, 0.82, v)} fill="none" stroke={INK} strokeWidth="1.3" opacity="0.7" />)}
      {[[0.4, 0.8, 0.58], [0.4, 0.72, 0.7], [0.4, 0.86, 0.82]].map(([a, b, v]) => <path key={v} d={line(a, b, v)} fill="none" stroke={BLUE_D} strokeWidth="2" />)}
      {[[0.07, 0.3, 0.16], [0.07, 0.24, 0.25]].map(([a, b, v]) => <path key={v} d={line(a, b, v)} fill="none" stroke={GREY} strokeWidth="1.5" />)}
      <path d={area(0, 0, 1, 1)} fill="none" {...o} strokeWidth={4} />
    </g>
  );
};

/** The old postal horn: a coiled tube, mouthpiece, wide bell, and its cord with two tassels. Drawn flat, 40 wide. */
const Horn = () => (
  <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-17 -8 C-16 6 -8 12 1 12 C11 12 15 4 12 -3 C9 -9 -1 -9 -2 -2 C-3 4 5 6 8 1" strokeWidth="4.2" />
    <path d="M9 8 C14 4 16 -4 16.4 -13 L23.6 -10.4 C22 0 18 8 10.6 12.6 Z" fill={INK} strokeWidth="1.6" />
    <path d="M-19.4 -8.4 H-14.4" strokeWidth="4.6" />
    <path d="M-5 13 C-7 17 -10 18 -11 22 M3 14 C2 18 5 19 4 23" strokeWidth="2" />
    <path d="M-12.6 22 l3.4 0.6 l-1.4 5 l-3.6 -0.8 Z M2.2 23 h3.8 l0.6 5 h-4 Z" fill={INK} strokeWidth="1" />
  </g>
);

export const PostboxObject: Draw = ({ t }) => {
  const { n, clock } = letterAt(t);
  const f = (flapAngle(t) * Math.PI) / 180;
  const sway = poleSway(t);
  const appear = soft(t, 0, 24);
  const [px, py] = cam.point(B(52, 42, LOW + 8)); // where the pole meets the box
  const [slotL, slotR, slotT] = [13, NARROW - 13, 39];
  const FLAP = 12;
  const flapAt = (u: number, k: number): Vec3 => onNarrow(u, slotT + Math.cos(f) * FLAP * k, 1.6 - Math.sin(f) * FLAP * k);
  const letter = clock >= 0 && clock < 52 ? <Letter kind={KINDS[n]} clock={clock} /> : null;
  const roof = [B(9, 0, TOP), ...COVER.slice(8, 16).map(([a, b]) => B(a, b, TOP)), ...COVER.slice(16, 24).map(([a, b]) => B(a, b, TOP)), B(WIDE - 6, 52, TOP - 10), B(12, 56, TOP - 10), ...COVER.slice(0, 8).map(([a, b]) => B(a, b, TOP))];
  return (
    <g opacity={soft(t, 0, 14)}>
      {/* low natural-stone wall and cobbles, quiet, behind everything */}
      <g transform={`translate(0 ${(1 - soft(t, 0, 20)) * 14})`} strokeLinejoin="round">
        <path d="M8 136 H192 V178 H8 Z" fill="#8E8882" stroke="#77716B" strokeWidth="2.4" />
        {([[10, 138, 30, 13], [42, 138, 22, 17], [66, 138, 34, 12], [102, 138, 26, 16], [130, 138, 32, 13], [164, 138, 26, 17], [10, 153, 24, 23], [36, 157, 34, 19], [72, 152, 24, 24], [98, 156, 34, 20], [134, 153, 27, 23], [163, 157, 27, 19]] as const).map(([x, y, w, h], i) => (
          <g key={i}>
            <path d={`M${x + 2} ${y + 1} L${x + w - 1.6} ${y} L${x + w} ${y + h - 2} L${x + w * 0.5} ${y + h} L${x} ${y + h - 1.4} Z`} fill={STONES[i % 4]} stroke="#77716B" strokeWidth="1.6" />
            <path d={`M${x + 5} ${y + 4} h${w * 0.36}`} stroke="#DAD5CE" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        ))}
        <path d="M4 128 H196 L194 137 H6 Z" fill="#C9A08E" stroke="#8D6A5B" strokeWidth="2.6" />
        <path d="M10 131 H120" stroke="#E2C4B6" strokeWidth="2" strokeLinecap="round" />
        <path d="M52 129 V136 M104 129 V136 M150 129 V136" stroke="#8D6A5B" strokeWidth="1.8" />
      </g>
      <path d="M4 184 H196" {...o} />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${10 + i * 17} 190 q4 -3.6 8 0`} fill="none" stroke={GREY} strokeWidth="2.4" strokeLinecap="round" />)}

      {/* everything that sways hangs on the foot of the pole */}
      <g transform={`translate(0 ${(1 - appear) * 40}) rotate(${sway} ${px} 184)`}>
        <path d={`M${px} ${py - 4} V183`} {...o} strokeWidth={14} />
        <path d={`M${px} ${py - 4} V182`} stroke={STEEL} strokeWidth="8.6" />
        <path d={`M${px + 2.6} ${py - 4} V182`} stroke={STEEL_D} strokeWidth="3.4" />
        <path d={`M${px - 2.6} ${py} V181`} stroke={STEEL_L} strokeWidth="1.8" />
        <path d={`M${px - 10} 183 H${px + 10}`} {...o} strokeWidth={6} />

        {/* skirt and its lock flap below */}
        <path d={band(SKIRT, LOW - 3, LOW + 10)} fill={YELLOW_D} {...o} strokeWidth={4} />
        <path d={band(SKIRT, LOW, LOW + 8.4, 12, 18)} fill="#C98F0E" {...none} />
        <path d={quad((u, y, m) => B(u, 6 - (m ?? 0), y), 24, LOW + 3, 60, LOW + 9, 0)} fill="none" stroke="#B07C08" strokeWidth="1.6" strokeLinejoin="round" />

        {/* cover: roof, then the wall round the near corner in facets */}
        <path d={cam.path(roof)} fill={YELLOW_L} {...o} strokeWidth={4} />
        <path d={band(COVER, TOP, LOW)} fill={YELLOW} {...o} strokeWidth={4} />
        <path d={band(COVER, TOP + 1, LOW - 1, 0, 10)} fill={SIDE} {...none} />
        <path d={band(COVER, TOP + 1, LOW - 1, 0, 5)} fill={YELLOW_D} {...none} />
        <path d={band(COVER, TOP + 2, LOW - 2, 10, 14)} fill={YELLOW_L} {...none} />
        <path d={band(COVER, TOP + 4, LOW - 12, 11, 13)} fill="#FFF3CF" {...none} />
        <path d={band(COVER, TOP + 1, LOW - 1, 18, 24)} fill={YELLOW_D} {...none} />
        <path d={band(COVER, LOW - 5, LOW - 1, 0, 24)} fill={YELLOW_D} opacity="0.55" {...none} />
        <path d={cam.path(COVER.slice(3, 21).map(([a, b]) => B(a, b, TOP + 2.6)), true)} fill="none" stroke={YELLOW_L} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

        {/* ---- narrow side: slot, flap, horn ---- */}
        <path d={quad(onNarrow, slotL - 3, slotT - 5, slotR + 3, slotT + 15, 0.6)} fill={YELLOW_D} {...thin} />
        <path d={quad(onNarrow, slotL, slotT, slotR, slotT + 12, 0.8)} fill={INK} />
        <Own.clipPath id="post-opening"><path d={quad(onNarrow, slotL - 1.4, slotT - 2, slotR + 1.4, slotT + 13.4, 0.8)} /></Own.clipPath>
        <Own.g clipPath="url(#post-opening)">
        <path d={cam.path([flapAt(slotL, 0), flapAt(slotR, 0), flapAt(slotR, 1), flapAt(slotL, 1)])} fill={f > 0.5 ? YELLOW_D : YELLOW} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        {f < 0.9 && <path d={cam.path([flapAt(slotL + 4, 0.3), flapAt(slotL + 30, 0.3)], true)} stroke={YELLOW_L} strokeWidth="2" strokeLinecap="round" />}
        {f < 1.2 && <path d={cam.path([flapAt(slotL + 1, 0.94), flapAt(slotR - 1, 0.94)], true)} stroke={INK} strokeWidth="3.4" strokeLinecap="round" />}
        </Own.g>
        {/* rain hood over the slot */}
        <path d={cam.path([onNarrow(slotL - 4, slotT - 6, 0.6), onNarrow(slotR + 4, slotT - 6, 0.6), onNarrow(slotR + 4, slotT - 0.6, 5.4), onNarrow(slotL - 4, slotT - 0.6, 5.4)])} fill={SIDE} {...thin} />
        <g transform={`${lay(onNarrow, NARROW / 2 - 2, 82, 0.6)} scale(1.34)`}><Horn /></g>
        {letter}

        {/* ---- wide side: framed plate, lock ---- */}
        {(() => {
          const [u0, y0, u1, y1] = [36, 36, 92, 97];
          return (
            <g strokeLinejoin="round">
              <path d={cam.path([onWide(u0, y0, 0), onWide(u0, y0, 4), onWide(u0, y1, 4), onWide(u1, y1, 4), onWide(u1, y1, 0), onWide(u0, y1, 0)])} fill={INK} {...o} strokeWidth={3} />
              <path d={quad(onWide, u0, y0, u1, y1, 4)} fill="#2A2D35" {...o} strokeWidth={3} />
              <path d={quad(onWide, u0 + 4, y0 + 4, u1 - 4, y1 - 4, 4)} fill={PAPER} stroke={INK} strokeWidth="1.4" />
              <g transform={lay(onWide, u0 + 7, y0 + 13, 4)}><text fontFamily="Inter" fontWeight="700" fontSize="6" textLength="36" lengthAdjust="spacingAndGlyphs" fill={INK}>Leerungszeiten</text></g>
              {["Mo–Fr", "Sa", "So"].map((day, i) => (
                <g key={day}>
                  <path d={cam.path([onWide(u0 + 7, y0 + 18 + i * 9.4, 4), onWide(u1 - 7, y0 + 18 + i * 9.4, 4)], true)} stroke={STEEL} strokeWidth="1.2" />
                  <g transform={lay(onWide, u0 + 8, y0 + 25 + i * 9.4, 4)}><text fontFamily="Inter" fontWeight="600" fontSize="5.4" fill={INK}>{day}</text></g>
                  <path d={cam.path([onWide(u0 + 28, y0 + 23.2 + i * 9.4, 4), onWide(u0 + [44, 38, 33][i], y0 + 23.2 + i * 9.4, 4)], true)} stroke={i === 2 ? GREY : BLUE} strokeWidth="2.4" strokeLinecap="round" />
                </g>
              ))}
              <path d={cam.path([onWide(u0 + 7, y0 + 46.4, 4), onWide(u1 - 7, y0 + 46.4, 4)], true)} stroke={STEEL} strokeWidth="1.2" />
              <path d={cam.path([onWide(u0 + 8, y0 + 51.4, 4), onWide(u1 - 14, y0 + 51.4, 4)], true)} stroke={GREY} strokeWidth="1.8" strokeLinecap="round" />
              {/* glass over it */}
              <path d={cam.path([onWide(u1 - 17, y0 + 4, 4.3), onWide(u1 - 8, y0 + 4, 4.3), onWide(u1 - 24, y1 - 4, 4.3), onWide(u1 - 33, y1 - 4, 4.3)])} fill={SKY} opacity="0.4" />
            </g>
          );
        })()}
        <path d={quad(onWide, 57, 101, 67, 113, 0.8)} fill={STEEL} {...thin} />
        <g transform={lay(onWide, 62, 105.6, 0.8)}><circle r="2" fill={INK} /><path d="M-0.9 0 L-1.6 5 H1.6 L0.9 0 Z" fill={INK} /></g>
        <path d={cam.path([onWide(16, 28, 0.4), onWide(60, 28, 0.4)], true)} stroke={YELLOW_L} strokeWidth="3" strokeLinecap="round" />
        {/* what the clap sounds like */}
        {(() => {
          const k = (clock - 42) / 16;
          if (k <= 0 || k >= 1) return null;
          const [hx, hy] = cam.point(onNarrow(0, 46, 2));
          return [-30, 0, 30].map((g) => <path key={g} d={`M${-8 - k * 6} 0 H${-14 - k * 9}`} {...d} strokeWidth={3} opacity={puff(k)} transform={`translate(${hx} ${hy}) rotate(${g})`} />);
        })()}
      </g>
    </g>
  );
};
