import { BALLS, D, STRING, UP, angleAt, armAt, isMagnetOn, lastHit } from "./cradleMotion";
import { type Draw, INK, PAPER, RED, RED_D, YELLOW, back, d, ease, o } from "./objectStyle";

/**
 * Newton's cradle on a desk, seen a little from the front left and above. Chrome frame of two bent rods on a beech base
 * with rubber feet; every ball hangs on a V of two strings, one from each rod, so it can only swing along the row.
 * The balls are polished steel: they mirror the light window above, the dark desk below, and each other. The movement is
 * simulated in cradleMotion.ts; a click sends short lines and a tremble through the frame.
 */
const CHROME = "#C9D1DE";
const CHROME_D = "#7E899C";
const CHROME_L = "#F2F5FA";
const WOOD = "#D9A066";
const WOOD_D = "#A9733D";
const WOOD_L = "#F0C592";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** x along the row, y up from the base, z towards us; 1 unit = 1 mm. Small enough that the ball stays in the picture when it swings out. */
const P = (x: number, y: number, z: number): [number, number] => [104 + x * 0.83 - z * 0.26, 167 - y * 0.87 + z * 0.21];
const at = (x: number, y: number, z: number) => P(x, y, z).map((v) => v.toFixed(2)).join(" ");
const DEEP = 40; // half the distance between the two rods
const RAIL = 128;
const HANG = RAIL - STRING * 0.93; // height of the balls' middles at rest

const Ball = ({ x, y, tilt, near }: { x: number; y: number; tilt: number; near: [boolean, boolean] }) => {
  const [cx, cy] = P(x, y, 0);
  const r = (D / 2) * 0.84;
  return (
    <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`}>
      <circle r={r} fill={CHROME} stroke={INK} strokeWidth="2.6" />
      {/* the desk mirrored in the lower half, with the horizon bent round the ball */}
      <path d={`M${-r * 0.9} ${r * 0.12} Q0 ${r * 0.62} ${r * 0.9} ${r * 0.12} A${r * 0.92} ${r * 0.92} 0 0 1 ${-r * 0.9} ${r * 0.12} Z`} fill={CHROME_D} />
      <path d={`M${-r * 0.62} ${r * 0.62} Q0 ${r * 0.98} ${r * 0.62} ${r * 0.62} Q0 ${r * 0.74} ${-r * 0.62} ${r * 0.62} Z`} fill={WOOD_L} />
      {/* the window, always at the same place: it stays where the light is */}
      <path d={`M${-r * 0.6} ${-r * 0.3} Q${-r * 0.48} ${-r * 0.72} ${-r * 0.06} ${-r * 0.78} L${-r * 0.02} ${-r * 0.36} Q${-r * 0.3} ${-r * 0.32} ${-r * 0.42} ${-r * 0.08} Z`} fill={PAPER} />
      <path d={`M${-r * 0.36} ${-r * 0.7} L${-r * 0.24} ${-r * 0.2} M${-r * 0.52} ${-r * 0.42} L${-r * 0.04} ${-r * 0.56}`} stroke={CHROME} strokeWidth="0.9" />
      {/* neighbours seen in its sides */}
      {near[0] && <ellipse cx={-r * 0.8} cy={r * 0.02} rx={r * 0.12} ry={r * 0.34} fill={INK} opacity="0.55" />}
      {near[1] && <ellipse cx={r * 0.8} cy={r * 0.02} rx={r * 0.12} ry={r * 0.34} fill={INK} opacity="0.55" />}
      <circle cx={r * 0.44} cy={r * 0.34} r={r * 0.1} fill={PAPER} />
      {/* eyelet screwed in at the top */}
      <g transform={`rotate(${tilt})`}><path d={`M0 ${-r} v-3.4`} stroke={INK} strokeWidth="3.6" strokeLinecap="round" /><circle cy={-r - 3.6} r="1.7" fill={YELLOW} stroke={INK} strokeWidth="1.2" /></g>
    </g>
  );
};

export const CradleObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const c = Math.max(0, t);
  const hit = lastHit(c);
  const shock = hit ? Math.max(0, 1 - hit.age / 7) * Math.min(1, hit.speed / 22) : 0;
  const tremble = Math.sin(c * 2.7) * shock * 0.7;
  const balls = range(BALLS).map((i) => {
    const a = angleAt(i, c);
    return { i, a, x: (i - 2) * D + STRING * Math.sin(a), y: RAIL - STRING * 0.93 * Math.cos(a) };
  });
  const arm = armAt(c);
  const isOn = isMagnetOn(c);
  const held = balls[0];
  // the magnet waits up on the left; while it holds the ball it follows it
  const magnet: [number, number] = [isOn ? held.x - D * 0.5 : -44 + STRING * Math.sin(UP) - D * 0.5 - arm * 14, isOn ? held.y + 3 : RAIL - STRING * 0.93 * Math.cos(UP) + 3 + arm * 46];
  const rod = (z: number) => `M${at(-84, 0, z)} L${at(-84, RAIL - 12, z)} Q${at(-84, RAIL, z)} ${at(-72, RAIL, z)} L${at(72, RAIL, z)} Q${at(84, RAIL, z)} ${at(84, RAIL - 12, z)} L${at(84, 0, z)}`;
  const pipe = (z: number) => (
    <g fill="none" strokeLinejoin="round">
      <path d={rod(z)} stroke={INK} strokeWidth="7.4" />
      <path d={rod(z)} stroke={CHROME} strokeWidth="3.8" />
      <path d={rod(z)} stroke={CHROME_L} strokeWidth="1.3" transform="translate(-0.7 -0.7)" />
      {[-84, 84].map((x) => { const [px, py] = P(x, 0, z); return <ellipse key={x} cx={px} cy={py} rx="6.4" ry="2.8" fill={CHROME_D} stroke={INK} strokeWidth="2" />; })}
    </g>
  );
  const strings = (z: number) => balls.map((b) => {
    const top = P((b.i - 2) * D, RAIL - 1, z);
    const end = P(b.x - Math.sin(b.a) * (D / 2 + 3), b.y + Math.cos(b.a) * (D / 2 + 3), 0);
    // a string hums for a moment after a hit
    const hum = Math.sin(c * 3.1 + b.i) * shock * 1.1;
    return (
      <g key={b.i}>
        <path d={`M${top.map((v) => v.toFixed(2)).join(" ")} Q${((top[0] + end[0]) / 2 + hum).toFixed(2)} ${((top[1] + end[1]) / 2).toFixed(2)} ${end.map((v) => v.toFixed(2)).join(" ")}`} fill="none" stroke={z > 0 ? INK : "#5F6878"} strokeWidth={z > 0 ? 1.3 : 1} />
        <circle cx={top[0]} cy={top[1]} r="2.1" fill={CHROME_D} stroke={INK} strokeWidth="1.1" />
      </g>
    );
  });
  const slab = (y0: number, y1: number) => ({ top: `M${at(-98, y1, -56)} L${at(98, y1, -56)} L${at(98, y1, 56)} L${at(-98, y1, 56)} Z`, front: `M${at(-98, y1, 56)} L${at(98, y1, 56)} L${at(98, y0, 56)} L${at(-98, y0, 56)} Z`, side: `M${at(98, y1, 56)} L${at(98, y1, -56)} L${at(98, y0, -56)} L${at(98, y0, 56)} Z` });
  const base = slab(-14, 0);
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(${tremble.toFixed(2)} ${((1 - up) * 46).toFixed(2)})`}>
      <path d="M4 190 H196" {...o} />
      <ellipse cx="104" cy="189" rx="92" ry="4" fill={INK} opacity="0.16" />
      {/* arm with its magnet, behind the frame */}
      <g strokeLinejoin="round" strokeLinecap="round">
        {(() => {
          const [mx, my] = P(magnet[0], magnet[1], 0);
          const elbow: [number, number] = [12 + arm * 1.5, (my + 168) / 2 - 14];
          const d1 = `M15 186 L${elbow[0].toFixed(1)} ${elbow[1].toFixed(1)} L${(mx - 12).toFixed(1)} ${(my + 5).toFixed(1)}`;
          return (
            <>
              <path d={d1} fill="none" stroke={INK} strokeWidth="9" /><path d={d1} fill="none" stroke="#5B6B8C" strokeWidth="4.6" />
              <path d="M5 189 L8 179 H22 L25 189 Z" fill="#33405C" {...d} strokeWidth={2.6} />
              <circle cx={elbow[0]} cy={elbow[1]} r="4.6" fill={YELLOW} stroke={INK} strokeWidth="2" />
              <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)}) rotate(-14)`}>
                <path d="M0 -8.6 H-9 A8.6 8.6 0 0 0 -9 8.6 H0 V3.4 H-8 A3.4 3.4 0 0 1 -8 -3.4 H0 Z" fill={RED} stroke={INK} strokeWidth="2.4" /><path d="M-9 8.6 H0 V3.4 H-8" fill={RED_D} />
                <path d="M0 -8.6 h-4 v5.2 h4 Z M0 3.4 h-4 v5.2 h4 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" />
                {isOn && [0, 1].map((k) => { const p = ((c / 9 + k / 2) % 1); return <path key={k} d={`M${2 + p * 5} ${-6 + p * 2} q3 6 0 ${12 - p * 4}`} fill="none" stroke="#6FA3F7" strokeWidth="1.5" opacity={Math.sin(Math.PI * p) * (c < 16 && t < 340 ? 1 : 0.8)} />; })}
              </g>
            </>
          );
        })()}
      </g>
      {/* beech base with its grain, mirrored balls in the varnish, rubber feet */}
      <g strokeLinejoin="round">
        {[-84, 84].map((x) => <path key={x} d={`M${at(x - 9, -14, 56)} L${at(x + 9, -14, 56)} L${at(x + 7, -19, 56)} L${at(x - 7, -19, 56)} Z`} fill={INK} />)}
        <path d={base.side} fill={WOOD_D} {...o} strokeWidth={3.6} /><path d={base.front} fill={WOOD} {...o} strokeWidth={3.6} /><path d={base.top} fill={WOOD_L} {...o} strokeWidth={3.6} />
        {[-40, -18, 6, 30].map((z, i) => <path key={z} d={`M${at(-90 + i * 6, 0, z)} Q${at(-20, 0, z + (i % 2 ? 9 : -8))} ${at(30, 0, z)} T${at(90 - i * 5, 0, z + 2)}`} fill="none" stroke={WOOD} strokeWidth="1.7" />)}
        <path d={`M${at(-92, -5, 56)} Q${at(0, -8, 56)} ${at(90, -5, 56)} M${at(-60, -10, 56)} H${P(70, -10, 56)[0]}`} fill="none" stroke={WOOD_D} strokeWidth="1.3" />
        {balls.map((b) => { const [x, y] = P(b.x, 0, 6); const far = b.y - HANG; return <ellipse key={b.i} cx={x} cy={y + 3 + far * 0.1} rx={Math.max(4, 10 - far * 0.06)} ry={Math.max(1.6, 4.2 - far * 0.03)} fill={INK} opacity={Math.max(0.07, 0.24 - far * 0.0032)} />; })}
        {/* small plate with the makers' screw heads */}
        <path d={`M${at(-24, -4, 56)} L${at(24, -4, 56)} L${at(24, -11, 56)} L${at(-24, -11, 56)} Z`} fill={YELLOW} stroke={INK} strokeWidth="1.6" />{[-20, 20].map((x) => { const [px, py] = P(x, -7.5, 56); return <circle key={x} cx={px} cy={py} r="1.1" fill={INK} />; })}<path d={`M${at(-13, -7.5, 56)} L${at(13, -7.5, 56)}`} stroke={INK} strokeWidth="1.3" />
      </g>
      {pipe(-DEEP)}
      {strings(-DEEP)}
      {balls.map((b, i) => <Ball key={i} x={b.x} y={b.y} tilt={(-b.a * 180) / Math.PI} near={[i > 0 && b.x - balls[i - 1].x < D + 3, i < BALLS - 1 && balls[i + 1].x - b.x < D + 3]} />)}
      {strings(DEEP)}
      {pipe(DEEP)}
      {/* the click: short lines at the ends of the row, stronger for a harder hit */}
      {hit && hit.speed > 5 && hit.age < 6 && (() => {
        const k = hit.age / 6;
        const isFirst = hit.gap < 2;
        const b = balls[isFirst ? 0 : BALLS - 1];
        const [x, y] = P((isFirst ? -2 : 2) * D + (isFirst ? 11 : -11), b.y > HANG + 8 ? HANG : b.y, 0);
        return [-1, 1].flatMap((s) => [-34, 0, 34].map((g) => <path key={`${s}${g}`} d={`M${s * (4 + k * 5)} ${-16 - k * 4} l${s * 2.4} ${-5 * (1 - k)}`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity={(1 - k) * Math.min(1, hit.speed / 16)} transform={`translate(${x} ${y}) rotate(${g * 0.6})`} />));
      })()}
    </g>
  );
};
