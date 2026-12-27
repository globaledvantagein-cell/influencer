import React from "react";
import { BLUE, BLUE_D, type Draw, GREY, INK, PAPER, back, ease } from "./objectStyle";
import { Box, Cast, Cuboid, type Pt, type Tones, Turned3, type V, type View, Wire, add, createView, cross, mul, range, ringOf, roundedRect, sub, toneAt, unit } from "./officeSpace";
import { TRAVEL, airAt, asideAt, heightAt, inkAt, pressAt, signsAt, turnOf, wordsAt } from "./datestampMotion";

/**
 * A self-inking stamp with bands (Bandstempel), its front cut away: pad in the frame, two springs, the turning plate with a band of signs and a band of
 * words. It shows words instead of dates, so nothing on it can be wrong. Sources: briefs/datestamp.md. x to the right, y away from us, z up; the
 * sheet is z = 0. Parts of the stamp are given from the middle of its foot.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const SHELL: Tones = { fill: "#D8352F", shade: "#A01D1F", light: "#EE6A5E" };
const CUT: Tones = { fill: "#FFC9A8", shade: "#E79F78", light: "#FFDCC6" }; // where the front is cut away
const FRAME: Tones = { fill: "#4A5362", shade: "#2E343F", light: "#6C7789" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F1F4F9" };
const BAND: Tones = { fill: "#F1DFB4", shade: "#CDB583", light: "#FFF1CF" };
const MAT: Tones = { fill: "#3D6FA8", shade: "#294E7A", light: "#4D82BE" };

const HALF = 38; // half the width of the cap
const PAD_Z = 78; // lower side of the pad
const R = 18; // from the axis to the face of the bands
const UP = PAD_Z - R; // height of the axis at rest
const DEEP = 17;

/* ---------------------------------------------------------------- bands: a loop round the axis, its flat face prints */
const WORDS = ["GEBUCHT", "GEPRÜFT", "BEZAHLT", "ERLEDIGT", "KOPIE", "EILT", "ENTWURF"];
/** Outline of the loop, across the axis: [y, z] with the printing face down, going round over the front. */
const LOOP: Pt[] = (() => {
  const face = 6.6;
  const corner = range(7).map((i): Pt => { const q = (i / 6) * (Math.PI / 2); return [-face - Math.sin(q) * 2.6, -R + 2.6 - Math.cos(q) * 2.6]; });
  const round = range(19).map((i): Pt => { const q = Math.PI + (i / 18) * Math.PI; return [Math.cos(q) * (face + 2.6), 3 - Math.sin(q) * (face + 2.6)]; });
  return [[0, -R], ...corner, ...round, ...corner.map(([y, z]): Pt => [-y, z]).reverse()];
})();
const WAYS = LOOP.reduce<number[]>((sum, p, i) => { const q = LOOP[(i + 1) % LOOP.length]; return [...sum, sum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])]; }, [0]);
const ROUND = WAYS[LOOP.length];
/** Place on the loop, `s` = share of its length from the middle of the printing face. */
const onLoop = (s: number): Pt => {
  const way = (((s % 1) + 1) % 1) * ROUND;
  const i = Math.max(0, WAYS.findIndex((w) => w > way) - 1);
  const k = (way - WAYS[i]) / (WAYS[i + 1] - WAYS[i]);
  const [p, q] = [LOOP[i], LOOP[(i + 1) % LOOP.length]];
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
};
/** The other places of a band: raised lines, so that only the word that is set can be read. */
const bars = (half: number) => <path d={`M${-half} -2 H${half} M${-half} 2 H${half}`} fill="none" {...line(1.3, "#C9A968")} />;
type Place = (a: number, y: number, z: number) => V;
const Belt = ({ view, on, from, to, steps, sign }: { view: View; on: Place; from: number; to: number; steps: number; sign: (item: number) => React.ReactNode }) => {
  const n = 56;
  const pieces = range(n).map((i) => {
    const [p, q] = [onLoop(i / n), onLoop((i + 1) / n)];
    const points = [on(from, ...p), on(to, ...p), on(to, ...q), on(from, ...q)];
    const middle = mul(add(points[0], points[2]), 0.5);
    const raw = unit(cross(sub(points[1], points[0]), sub(points[3], points[0])));
    const out = sub(middle, on((from + to) / 2, 0, -2));
    const normal = raw[0] * out[0] + raw[1] * out[1] + raw[2] * out[2] < 0 ? mul(raw, -1) : raw;
    return { i, points, normal, isSeen: view.sees(middle, normal), depth: view.depth(middle) };
  }).filter((q) => q.isSeen).sort((a, b) => b.depth - a.depth);
  const items = range(WORDS.length).flatMap((item) => {
    const s = (3 - steps - item) / WORDS.length; // word 3 prints after three steps
    const [a, p, b] = [onLoop(s - 0.02), onLoop(s), onLoop(s + 0.02)];
    const o = on((from + to) / 2, ...p);
    const upwards = unit(sub(on(0, ...a), on(0, ...b))); // upper side of the letters: against the way round
    const normal = cross([1, 0, 0], upwards);
    const out = sub(o, on((from + to) / 2, 0, -2));
    const face = normal[1] * out[1] + normal[2] * out[2] < 0 ? mul(normal, -1) : normal;
    return view.sees(o, face) && -view.ahead[1] * face[1] - view.ahead[2] * face[2] > 0.12 ? [{ item, o, upwards }] : [];
  });
  return (
    <>
      {pieces.map((q) => <path key={q.i} d={view.d(q.points)} fill={INK} {...line(2.6)} />)}
      {pieces.map((q) => { const tone = toneAt(q.normal, BAND); return <path key={q.i} d={view.d(q.points)} fill={tone} {...line(0.5, tone)} />; })}
      {items.map(({ item, o, upwards }) => <g key={item} transform={view.lay(o, [1, 0, 0], mul(upwards, -1))}>{sign(item)}</g>)}
    </>
  );
};
const Tick = ({ fill }: { fill: string }) => <path d="M-3.4 0.2 L-1 3 L3.8 -3.2" fill="none" {...line(2.1, fill)} />;
const SIGNS = [
  <path key="0" d="M-3 -3 L3 3 M3 -3 L-3 3" fill="none" {...line(2, BLUE_D)} />, <circle key="1" r={3} fill="none" {...line(1.9, BLUE_D)} />,
  <Tick key="2" fill={BLUE_D} />, <Tick key="3" fill={BLUE_D} />, <path key="4" d="M0 -3.6 V0.8 M0 3.4 V3.5" fill="none" {...line(2.1, BLUE_D)} />, <path key="5" d="M-3.2 0 H3.2" fill="none" {...line(2.1, BLUE_D)} />, <path key="6" d="M-3 -1.6 H3 M-3 1.6 H3" fill="none" {...line(1.7, BLUE_D)} />,
];

const Stamp = ({ view, t, at }: { view: View; t: number; at: V }) => {
  const id = React.useId();
  const press = pressAt(t);
  const axis = UP - TRAVEL * press + (R - (UP - TRAVEL)) * press; // comes to stand R above the paper
  const cap = axis + 90; // upper side of the cap
  const block = cap - 16;
  const turn = (turnOf(press) * Math.PI) / 180;
  const own = (x: number, y: number, z: number): V => [at[0] + x, at[1] + y, at[2] + z];
  const on: Place = (a, y, z) => own(a, y * Math.cos(turn) - z * Math.sin(turn), axis + y * Math.sin(turn) + z * Math.cos(turn));
  const box = (from: V, to: V, tones: Tones, outer = 3.2, inner = 1.2, faces?: Partial<Record<"a0" | "a1" | "b0" | "b1" | "c0" | "c1", string>>) => <Box view={view} from={own(...from)} to={own(...to)} tones={tones} outer={outer} inner={inner} faces={faces} />;
  const coil = (x: number) => { const [z0, z1] = [88, block]; return range(97).map((i) => { const q = (i / 96) * 6 * 2 * Math.PI; const k = Math.min(1, Math.max(0, (i / 96 - 0.06) / 0.88)); return own(x + Math.cos(q) * 5, 4 + Math.sin(q) * 5, z0 + 1 + (z1 - z0 - 2) * k); }); };
  const plate = (y: number, z: number) => <Cuboid view={view} at={(a, b, c) => on(-27.5 + a, y + b, z + c)} size={[55, 2.4, 5]} tones={FRAME} outer={2.4} inner={0.9} />;
  const isUp = Math.cos(turn) < 0;
  const near = isUp ? 10.4 : -12.8; // the bar of the plate on our side
  return (
    <>
      {/* back of the frame and of the cap */}
      {box([-HALF, DEEP, axis - 9], [HALF, DEEP + 2, cap], SHELL, 4.4, 1.6, { b0: "#7E1517" })}
      {box([-31, DEEP - 3, 0], [31, DEEP, 88], FRAME, 3, 1.2, { b0: "#343B47" })}
      <path d={[24, 40, 56].map((z) => view.d([own(-25, DEEP - 3.1, z), own(25, DEEP - 3.1, z)], true)).join(" ")} fill="none" {...line(1, "#4A5362")} />
      {/* left walls: the cap outside, the frame with its groove inside */}
      {box([-HALF, -DEEP, axis - 9], [-HALF + 3.4, DEEP, cap], SHELL, 4.4, 1.4, { b0: CUT.fill })}
      {box([-33, -DEEP + 2, 0], [-30, DEEP, 88], FRAME, 3, 1.2)}
      <path d={view.d(roundedRect(5, 62, 2.4).map(([y, z]) => own(-29.9, -2.5 + y, 74 - z)))} fill={INK} />
      {/* axis, wheels, bands, plate */}
      <path d={view.d([on(-30, 0, 0), on(-26, 0, 0)], true)} fill="none" {...line(4.6)} />
      <path d={view.d([on(-30, 0, 0), on(-26, 0, 0)], true)} fill="none" {...line(2.2, STEEL.fill)} />
      {plate(-near - 2.4, -R + 1.4)}
      <Belt view={view} on={on} from={-24.5} to={-13.5} steps={signsAt(t) + 2} sign={(item) => (item === 3 ? SIGNS[3] : bars(3.4))} />
      <Belt view={view} on={on} from={-11.5} to={24.5} steps={wordsAt(t)} sign={(item) => (item === 3 ? <text textAnchor="middle" y={3.6} fontFamily="Barlow Condensed" fontWeight="700" fontSize={10.4} fill={BLUE_D}>ERLEDIGT</text> : bars(13))} />
      {plate(near, -R + 1.4)}
      <Turned3 view={view} foot={on(25.4, 0, 1)} axis={[1, 0, 0]} shape={[[0, 9.4], [2.4, 9.4]]} tones={STEEL} outer={2.4} inner={0.9} />
      <path d={view.d([on(28, 0, 0), on(33, 0, 0)], true)} fill="none" {...line(4.2)} />
      <path d={view.d([on(28, 0, 0), on(33, 0, 0)], true)} fill="none" {...line(2, STEEL.fill)} />

      {/* pad in its drawer */}
      {box([-28, -DEEP + 3.4, PAD_Z], [28, DEEP - 4, PAD_Z + 3.4], { fill: BLUE, shade: BLUE_D, light: BLUE }, 2, 0.8)}
      {box([-30, -DEEP + 3, PAD_Z + 3.4], [30, DEEP - 3, 88], FRAME, 3, 1.3)}
      {box([-9, -DEEP + 0.8, PAD_Z + 4], [9, -DEEP + 3, 86], { fill: BLUE, shade: BLUE_D, light: "#6C9BF5" }, 2.2, 0.9)}

      {/* springs between frame and cap */}
      {[-17, 17].map((x) => <Wire key={x} view={view} points={coil(x)} r={0.8} tones={STEEL} outer={1.8} />)}
      {/* right walls, foot with the cut front, upper block of the cap */}
      {box([30, 1, 0], [33, DEEP, 88], FRAME, 3, 1.2, { b0: "#8A95A6" })}
      {box([30, -DEEP + 3, 0], [36, DEEP, 5], FRAME, 3, 1.2)}
      {box([-36, -DEEP, 0], [36, -DEEP + 4, 5], FRAME, 3.4, 1.3)}
      <path d={view.d([own(-4, -DEEP - 0.1, 4.2), own(4, -DEEP - 0.1, 4.2), own(0, -DEEP - 0.1, 0.8)])} fill={PAPER} {...line(0.7)} />
      {box([HALF - 3.4, 1, axis - 9], [HALF, DEEP + 2, block + 3], SHELL, 4.4, 1.4, { b0: CUT.fill })}
      {box([-HALF, -DEEP, block], [HALF, DEEP + 2, cap], SHELL, 4.6, 1.8)}
      {/* window in the cap: what is set now, the way it will read */}
      <g transform={view.lay(own(0, -DEEP - 0.1, block + 8), [1, 0, 0], [0, 0, -1])}>
        <clipPath id={id}><rect x={-31} y={-5.4} width={62} height={10.8} rx={1.6} /></clipPath>
        <rect x={-31} y={-5.4} width={62} height={10.8} rx={1.6} fill={PAPER} />
        <g clipPath={`url(#${id})`}>
          {range(4).map((i) => <text key={i} x={5} y={3.7 + (wordsAt(t) - i) * 12} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={10.6} fill={BLUE_D}>{WORDS[i]}</text>)}
          {[1, 3].map((i, k) => <g key={i} transform={`translate(-21 ${((signsAt(t) - k) * 12).toFixed(2)}) scale(0.95)`}>{SIGNS[i]}</g>)}
        </g>
        <rect x={-31} y={-5.4} width={62} height={10.8} rx={1.6} fill="none" {...line(1.6)} />
      </g>
      {/* rubber on the top, with a dent for the hand */}
      {box([-HALF + 5, -DEEP + 4, cap], [HALF - 5, DEEP - 3, cap + 3.4], FRAME, 3, 1.2)}
      <path d={range(8).map((i) => view.d([own(-24 + i * 7, -DEEP + 8, cap + 3.5), own(-24 + i * 7, DEEP - 7, cap + 3.5)], true)).join(" ")} fill="none" {...line(1.4, FRAME.shade)} />
    </>
  );
};

/* ---------------------------------------------------------------- the letter and its print */
const SHEET = { x: -84, y: -50, w: 92, d: 98 };
const PRINT: Pt = [-38, -20];
const Letter = ({ view, t }: { view: View; t: number }) => {
  const air = airAt(t);
  /** The corner at the lower left lifts a little. */
  const on = (x: number, y: number): V => { const k = Math.max(0, 1 - Math.hypot((x - SHEET.x) / 20, (y - SHEET.y) / 15)); return [x + k * k * 1.6 * air, y + k * k * 1.6 * air, 0.5 + k * k * 3.4 * air]; };
  const rim = [...range(19).map((i) => on(SHEET.x + (SHEET.w * i) / 18, SHEET.y)), on(SHEET.x + SHEET.w, SHEET.y + SHEET.d), ...range(19).map((i) => on(SHEET.x, SHEET.y + SHEET.d * (1 - i / 18)))];
  const bar = (x: number, y: number, len: number) => view.d([on(x, y), on(x + len, y)], true);
  const ink = inkAt(t);
  const tilt = 0.05;
  const mark = (a: number, b: number): V => on(PRINT[0] + a * Math.cos(tilt) - b * Math.sin(tilt), PRINT[1] + a * Math.sin(tilt) + b * Math.cos(tilt));
  const o = mark(0, 0);
  const [u, v] = [sub(mark(1, 0), o), sub(mark(0, -1), o)];
  const edge = (k: number) => view.d([[-30, -11.4], [30, -11.4], [30, 11.4], [-30, 11.4]].map(([a, b]) => mark(a - Math.sign(a) * k, b - Math.sign(b) * k)));
  return (
    <>
      <Cast view={view} points={[[SHEET.x, SHEET.y, 1.4], [SHEET.x + SHEET.w, SHEET.y, 1.4], [SHEET.x + SHEET.w, SHEET.y + SHEET.d, 1.4], [SHEET.x, SHEET.y + SHEET.d, 1.4]]} opacity={0.24} />
      <path d={view.d(rim)} fill={PAPER} {...line(2.6)} />
      <path d={view.d(rim)} fill="none" {...line(1.2)} />
      <g transform={view.lay(on(-38, 32.6), [1, 0, 0], [0, -1, 0])}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={13} fill={INK}>ANTRAG</text></g>
      <path d={[bar(-74, 24, 50), bar(-74, 17.6, 66), bar(-74, 11.2, 58), bar(-74, 4.8, 40), bar(-60, -41, 30)].join(" ")} fill="none" {...line(1.5, GREY)} />
      {ink > 0 && (
        <g opacity={ink}>
          <path d={edge(0)} fill="none" {...line(2, BLUE_D)} />
          <g transform={view.lay(o, u, v)}>
            <g transform="translate(-22 0.2) scale(1.05)"><Tick fill={BLUE_D} /></g>
            <text x={6.6} y={4.3} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={12.2} fill={BLUE_D}>ERLEDIGT</text>
            {/* the ink is not everywhere the same */}
            {[[-9, 1.6], [2.4, -2.6], [13, 2.2], [20.4, -0.6], [-21.4, 1.2]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.55} fill="#8FB0EE" />)}
          </g>
        </g>
      )}
    </>
  );
};

export const DatestampObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const view = createView({ turn: 14, pitch: 31, far: 800, look: [0, 0, 44], at: [100, 104], zoom: 0.92 });
  const [front, thick] = [-58, 6];
  const ground = 188 - Math.max(view.p([-92, front, -thick])[1], view.p([92, front, -thick])[1]);
  const aside = asideAt(t);
  const at: V = [PRINT[0] + aside * 88, PRINT[1] + aside * 22, 0.7 + heightAt(t) * 22];
  const mat = roundedRect(184, 116, 6, 8).map(([x, y]): V => [-92 + x, 58 - y, 0]);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* desk pad */}
      <Box view={view} from={[-92, front, -thick]} to={[92, 58, 0]} tones={MAT} outer={4.4} inner={1.4} />
      <path d={view.d(mat.map(([x, y]): V => [x * 0.955, y * 0.93, 0]))} fill="none" {...line(1, "#8DB4DE")} strokeDasharray="3.4 2.8" />
      <Letter view={view} t={t} />
      <path d={view.d(ringOf([at[0] + 3 + heightAt(t) * 9, at[1] - 1, 0.7], [0, 0, 1], [42, 20], 40))} fill={INK} opacity={0.24 - 0.1 * heightAt(t)} />
      <Stamp view={view} t={t} at={at} />
    </g>
  );
};
