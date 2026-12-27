import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, type Pt, Rod, type Tones, Turned3, type V, createView, range, ringOf } from "./officeSpace";
import { Label, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { STEPS, growAt, litAt, markerAt, markerInAt, tickAt, waveAt } from "./salarytableMotion";

/**
 * Collective wage table (Tarif): six steps of a staircase, a marker climbs them; the table on the wall lights up along with it. Bars, no figures.
 * Sources: briefs/salarytable.md. x to the right, y away from us, z up from the floor.
 */
const WALL: Tones = { fill: "#F2E3C9", shade: "#B99F75", light: "#FBF3E3" };
const STONE: Tones = { fill: "#D3DBE6", shade: "#97A5B8", light: "#F1F5FA" };
const LIT: Tones = { fill: "#3FBF77", shade: "#23834D", light: "#8FE3B2" };
const PIN: Tones = { fill: "#F0573F", shade: "#A92F1C", light: "#FF9F8D" };
const POLE: Tones = { fill: "#C3CCD8", shade: "#8390A3", light: "#F0F4F8" };
const FLOOR: Tones = { fill: "#B9CBE2", shade: "#7C93B2", light: "#D6E2F1" };
const [BLUE, GREEN] = ["#2F5FB8", "#2EB868"];
const [X0, WIDE] = [-54, 18];
const [NEAR, FAR] = [-16, 14];
const heightOf = (i: number) => 9 + i * 7.9;
const TABLE = { x0: -47, x1: 34, z0: 62, z1: 110 };
const ROWS = 3;

export const SalarytableObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 22, far: 900, look: [0, 0, 52], at: [99, 100], zoom: 1.08 });
  const front = createPlane(view, [0, NEAR - 0.05, 0], [1, 0, 0], [0, 0, 1]);
  const wall = createPlane(view, [0, 27.95, 0], [1, 0, 0], [0, 0, 1]);
  const lit = range(STEPS).map((i) => litAt(t, i));
  const high = range(STEPS).map((i) => Math.max(0.6, heightOf(i) * growAt(t, i)));
  const mix = (p: number, a: Tones, b: Tones): Tones => ({ fill: blend(p, a.fill, b.fill), shade: blend(p, a.shade, b.shade), light: blend(p, a.light, b.light) });

  /* marker: a pin that stands on its point */
  const { from, go, hop } = markerAt(t);
  const there = markerInAt(t);
  const ground = high[from] + (high[from + 1] - high[from]) * go;
  const px = X0 + (from + go + 0.5) * WIDE;
  const py = (NEAR + FAR) / 2;
  const pz = Math.max(ground, go > 0.12 && go < 1 ? high[from + 1] * Math.min(1, (go - 0.12) * 4) : 0) + 7 * hop;
  const spot: V = [px, py, pz];
  const [cx, cy] = view.p([px, py, pz + 13.6]);
  const [tx, ty] = view.p(spot);
  const r = 7.8;
  const long = ty - cy;
  const q = Math.asin(Math.min(0.95, r / long));
  const drop = `M${tx.toFixed(2)} ${ty.toFixed(2)} L${(cx - r * Math.cos(q)).toFixed(2)} ${(cy + r * Math.sin(q)).toFixed(2)} A${r} ${r} 0 1 1 ${(cx + r * Math.cos(q)).toFixed(2)} ${(cy + r * Math.sin(q)).toFixed(2)} Z`;
  const done = tickAt(t);
  const step = Math.round(from + go);

  /* flag at the top of the stairs */
  const wave = waveAt(t);
  const pole: V = [X0 + STEPS * WIDE - 2.4, FAR - 2.4, high[STEPS - 1]];
  const flagUp = growAt(t, STEPS - 1);
  const cloth = (s: 0 | 1) => range(11).map((i): V => [pole[0] - 0.4 + (i / 10) * 9.6, pole[1], pole[2] + (s ? 27 : 38) * flagUp + Math.sin(wave + i * 0.4) * 0.9 * (i / 10)]);

  const cell = (TABLE.x1 - TABLE.x0 - 4) / STEPS;
  const rowHigh = 9.4;
  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -34, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 62]} y={[-34, 36]} tones={FLOOR} />
      <Cast view={view} points={[[-58, 28, 0], [58, 28, 0], [58, 32, 0], [-58, 32, 0]]} opacity={0.16} />
      <Box view={view} from={[-58, 28, 0]} to={[58, 32, 114]} tones={WALL} outer={4.4} inner={1.5} />

      {/* the table: head, six columns, three rows of bars */}
      <path d={wall.rect(TABLE.x0 + 2, TABLE.z0 - 2.4, TABLE.x1 + 2.4, TABLE.z1 - 2)} fill={INK} opacity={0.15} />
      <path d={wall.round(TABLE.x0, TABLE.z0, TABLE.x1, TABLE.z1, 2)} fill="#FFFFFF" {...line(2.8)} />
      <path d={wall.rect(TABLE.x0 + 1.2, TABLE.z1 - 13, TABLE.x1 - 1.2, TABLE.z1 - 1.2)} fill={BLUE} />
      <Label on={wall} x={(TABLE.x0 + TABLE.x1) / 2} y={TABLE.z1 - 7.2} size={8.4} fill="#FFFFFF" weight={800} spacing={0.8}>TARIFTABELLE</Label>
      {range(STEPS).flatMap((c) => range(ROWS).map((k) => {
        const [x0, z0] = [TABLE.x0 + 2 + c * cell, TABLE.z0 + 3 + k * (rowHigh + 1)];
        const much = k === 1 ? lit[c] : 0;
        const share = 0.34 + c * 0.09 + k * 0.05;
        return (
          <g key={`${c} ${k}`}>
            <path d={wall.rect(x0 + 0.7, z0, x0 + cell - 0.7, z0 + rowHigh)} fill={blend(much, k % 2 ? "#E9EFF7" : "#F4F7FB", "#CFF3DD")} {...line(0.9, blend(much, "#A9B8CC", GREEN))} />
            <path d={wall.lines([[x0 + 3, z0 + rowHigh / 2, x0 + 3 + (cell - 6) * share, z0 + rowHigh / 2]])} fill="none" {...line(2.6, blend(much, "#9FB0C6", GREEN))} />
          </g>
        );
      }))}

      {/* stairs, from the highest to the lowest */}
      <Cast view={view} points={[[X0, NEAR, 0], [X0 + STEPS * WIDE, NEAR, 0], [X0 + STEPS * WIDE, FAR, 0], [X0, FAR, 0], [X0 + STEPS * WIDE, FAR, 18 * growAt(t, STEPS - 1)]]} opacity={0.18} />
      {range(STEPS).map((i) => {
        const x = X0 + i * WIDE;
        return (
          <g key={i}>
            <Box view={view} from={[x, NEAR, 0]} to={[x + WIDE, FAR, high[i]]} tones={mix(lit[i], STONE, LIT)} outer={3} inner={1.2} />
            <g opacity={Math.max(0, growAt(t, i) * 3 - 2)}>
              <Label on={front} x={x + WIDE / 2} y={high[i] - 4.6} size={5} fill={blend(lit[i], "#4A5A72", "#FFFFFF")} weight={800}>{`Stufe ${i + 1}`}</Label>
            </g>
          </g>
        );
      })}

      {/* flag on the last step */}
      {flagUp > 0.4 && (
        <>
          <Rod view={view} from={pole} to={[pole[0], pole[1], pole[2] + 40 * flagUp]} r={0.9} tones={POLE} outer={2.2} inner={0} />
          <path d={view.d([...cloth(1), ...[...cloth(0)].reverse()])} fill={blend(done, "#FFC93D", GREEN)} {...line(2)} />
          <Turned3 view={view} foot={[pole[0], pole[1], pole[2] + 40 * flagUp]} shape={range(9).map((i): [number, number] => [1.6 - 1.6 * Math.cos((i / 8) * Math.PI), 1.6 * Math.sin((i / 8) * Math.PI)])} tones={{ fill: "#FFC93D", shade: "#C08F14", light: "#FFE79A" }} outer={1.8} inner={0} n={28} crease={80} />
        </>
      )}

      {/* marker with its shadow on the step below */}
      {there > 0.01 && (
        <g transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${there.toFixed(3)}) translate(${(-tx).toFixed(2)} ${(-ty).toFixed(2)})`}>
          <path d={view.d(ringOf([px, py, high[step] + 0.05], [0, 0, 1], 5 - 1.4 * hop, 32))} fill={INK} opacity={0.24} />
          <path d={drop} fill={PIN.fill} {...line(3)} />
          <path d={`M${(cx - r * 0.62).toFixed(2)} ${(cy + r * 0.14).toFixed(2)} A${(r * 0.66).toFixed(2)} ${(r * 0.66).toFixed(2)} 0 0 1 ${(cx - r * 0.06).toFixed(2)} ${(cy - r * 0.68).toFixed(2)}`} fill="none" {...line(1.5, PIN.light)} />
          <circle cx={cx} cy={cy} r={r * 0.5} fill="#FFFFFF" {...line(1.3)} />
          {done > 0.02 && <path d={`M${TICK.map(([a, b]: Pt) => `${(cx + a * 4.1 * done).toFixed(2)} ${(cy - b * 4.1 * done).toFixed(2)}`).join(" L")}`} fill="none" {...line(1.5, GREEN)} />}
        </g>
      )}
    </g>
  );
};
