import { random } from "remotion";
import { COLS, LOOP, ROWS, SIZE, clothAt, nodeAt, windAt } from "./flagMotion";
import { type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, YELLOW, YELLOW_D, YELLOW_L, back, d, ease, minJerk, o } from "./objectStyle";
import { swell } from "./motion";
import { Box, Floor, Turned } from "./SolidParts";
import { floorView } from "./solidShapes";

/**
 * The black, red and gold flag on its pole. It is hoisted while there is no wind and hangs in folds; then a breeze lifts
 * it, a gust makes it crack, and it sinks again. The cloth is simulated point by point (flagMotion.ts): light and shade
 * follow the true angle of every patch, and the far side of a fold lies behind the near one.
 * Parts of a real flag: white heading band with brass eyelets, two clips, halyard round the pulley and down to the cleat,
 * a double seam along the free edge, which wears out first.
 */
const BANDS: [string, string, string][] = [["#26262A", "#0C0C0E", "#54545C"], ["#DD1F26", "#9C1218", "#FF6F68"], ["#FFCE00", "#D09A00", "#FFEFA0"]];
const POLE = 34;
const STONE_X = -67; // the slab of concrete, on the floor
const FINE = 2; // pieces per column and per row of the net
const ROPES: [string, number][] = [[INK, 2.6], ["#E9EDF4", 1.1]];
const TUFTS = Array.from({ length: 30 }, (_, i) => [-88 + random(`tuft-x${i}`) * 176, 4 + random(`tuft-y${i}`) * 44, 2.4 + random(`tuft-h${i}`) * 2.4]).filter(([x, y]) => Math.abs(x - STONE_X) > 27 || y < 6);
const LIGHT: [number, number, number] = [-0.7, -0.34, 0.628]; // low from the left, so every wave has a bright and a dark side
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
type P2 = [number, number];
type Piece = { z: number; shape: string; colour?: string };
/** Colour between two hex colours. */
const blend = (a: string, b: string, k: number) => {
  const part = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k).toString(16).padStart(2, "0")).join("")}`;
};
/** Point on a row of the net, x in columns: a curve through the four nearest knots (Catmull-Rom). */
const mix = (row: P2[], x: number): P2 => {
  const i = Math.min(COLS - 1, Math.floor(x));
  const k = x - i;
  const [a, b, c, e] = [row[Math.max(0, i - 1)], row[i], row[i + 1], row[Math.min(COLS, i + 2)]];
  const one = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * k ** 3);
  return [one(0), one(1)];
};
const seam = (points: P2[]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}`;
const poly = (points: P2[]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}Z`;

export const FlagObject: Draw = ({ t }) => {
  const up = back(t, 0, 14);
  const hoisted = minJerk(Math.min(1, Math.max(0, (t - 6) / 54)));
  const top = 90 - 70 * hoisted;
  const cloth = clothAt(t);
  const wind = windAt(t);
  const pull = (wind - 1) / 10; // 0 calm, 1 in the gust
  const bend = pull * 2.3 + Math.sin(t / 13) * 0.35 * pull; // the pole gives way, most at its top
  const lean = (y: number) => bend * (Math.max(0, 160 - y) / 148) ** 2;
  const X0 = POLE + 7.4;
  const depth = (z: number) => 520 / (520 - z);
  const place = (c: number, r: number): P2 => {
    const i = nodeAt(c, r);
    const k = depth(cloth[i + 2]);
    // while it is still low the end of the cloth lies on the lawn in a heap
    const y = top + cloth[i + 1];
    const down = Math.max(0, 60 + (y - 60) * k - 172);
    return [X0 + cloth[i] * k + lean(top + 20) + down * 0.34 * (r % 2 ? 1 : 0.7), Math.min(60 + (y - 60) * k, 172 + 3 * Math.sin(c + r))];
  };
  const grid = range(ROWS + 1).map((r) => range(COLS + 1).map((c) => place(c, r)));
  /** Which way the cloth looks at each knot of the net; between the knots it is mixed, so light runs smoothly along a wave. */
  const looks = range(ROWS + 1).map((r) => range(COLS + 1).map((c) => {
    const [a, b] = [nodeAt(Math.max(0, c - 1), r), nodeAt(Math.min(COLS, c + 1), r)];
    const [e, g] = [nodeAt(c, Math.max(0, r - 1)), nodeAt(c, Math.min(ROWS, r + 1))];
    const u = [cloth[b] - cloth[a], cloth[b + 1] - cloth[a + 1], cloth[b + 2] - cloth[a + 2]];
    const v = [cloth[g] - cloth[e], cloth[g + 1] - cloth[e + 1], cloth[g + 2] - cloth[e + 2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / long, n[1] / long, n[2] / long, cloth[nodeAt(c, r) + 2]];
  }));
  const lookAt = (c: number, r: number) => {
    const [i, j] = [Math.min(COLS - 1, Math.floor(c)), Math.min(ROWS - 1, Math.floor(r))];
    const [p, q] = [c - i, r - j];
    return [0, 1, 2, 3].map((k) => (looks[j][i][k] * (1 - p) + looks[j][i + 1][k] * p) * (1 - q) + (looks[j + 1][i][k] * (1 - p) + looks[j + 1][i + 1][k] * p) * q);
  };
  /** Small pieces of cloth, and the lines where it turns its other side to us, all from far to near. */
  const pieces: Piece[] = range(ROWS * FINE).flatMap((down) => range(COLS * FINE).map((at): Piece => {
    const [c, line] = [at / FINE, down / FINE];
    const [r, part] = [Math.floor(line), line % 1];
    const [x, y, z, deep] = lookAt(c + 0.5 / FINE, line + 0.5 / FINE);
    const isBack = z < 0;
    const knot = (u: number, k: number): P2 => { const [a, b] = [mix(grid[r], u), mix(grid[r + 1], u)]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const light = ((x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]) / (Math.hypot(x, y, z) || 1)) * (isBack ? -1 : 1);
    const [fill, dark, bright] = BANDS[Math.floor((r * 3) / ROWS)];
    const shade = Math.max(0, 0.6 - light) * 1.25 + (isBack ? 0.1 : 0);
    // one solid colour per piece: see-through layers would show the net where they overlap
    const colour = blend(blend(fill, dark, Math.min(0.9, shade)), bright, Math.min(0.55, Math.max(0, light - 0.7) * 2));
    return { z: deep, colour, shape: poly([knot(c, part), knot(c + 1 / FINE, part), knot(c + 1 / FINE, part + 1 / FINE), knot(c, part + 1 / FINE)]) };
  }));
  const folds: Piece[] = range(ROWS).flatMap((r) => range(COLS).flatMap((c): Piece[] => {
    const corners: [number, number][] = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
    const crossings = corners.flatMap(([x0, y0], i) => {
      const [x1, y1] = corners[(i + 1) % 4];
      const [a, b] = [looks[y0][x0][2], looks[y1][x1][2]];
      if (a < 0 === b < 0) return [];
      const k = a / (a - b);
      const [p, q] = [grid[y0][x0], grid[y1][x1]];
      return [{ dot: [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] as P2, z: looks[y0][x0][3] * (1 - k) + looks[y1][x1][3] * k }];
    });
    return crossings.length < 2 ? [] : [{ z: (crossings[0].z + crossings[1].z) / 2 + 2.5, shape: seam([crossings[0].dot, crossings[1].dot]) }];
  }));
  const layers = [...pieces, ...folds].sort((p, q) => p.z - q.z);
  const hem = (k: number) => range(ROWS + 1).map((r): P2 => { const [a, b] = [grid[r][COLS], grid[r][COLS - 1]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; });
  const reach = Math.max(...grid.map((row) => row[COLS][0])) - X0;
  const shown = ease(t, 7, 10);
  const px = (y: number) => POLE + lean(y);
  const slack = Math.sin(t / 15) * (0.6 + pull * 2.6) + pull * 5;
  return (
    <>
      {/* lawn with a slab of concrete in it, and the shadow of the flag wandering over it */}
      <g opacity={ease(t, 0, 6)}>
        <Floor fill="#6DBE7F" edge="#8A5A33">
          {TUFTS.map(([x, y, h], i) => { const [gx, gy] = floorView(x, y); return <path key={i} d={`M${gx.toFixed(1)} ${gy.toFixed(1)} l${(-1.6 + pull * 1.4).toFixed(2)} ${-h} M${(gx + 1.6).toFixed(1)} ${gy.toFixed(1)} l${(0.8 + pull * 2).toFixed(2)} ${-h * 1.2}`} stroke={GREEN_D} strokeWidth="1.1" strokeLinecap="round" fill="none" />; })}
          {[[12, 8], [66, 30], [-22, 5], [40, 34], [80, 10]].map(([x, y], i) => { const [gx, gy] = floorView(x, y); return <g key={x} transform={`translate(${gx.toFixed(1)} ${gy.toFixed(1)}) rotate(${(pull * 9 + Math.sin(t / 17 + i) * 3).toFixed(2)})`}><path d="M0 0 V-5" stroke={GREEN_D} strokeWidth="1.1" /><circle cy="-6" r="2.3" fill={PAPER} stroke={INK} strokeWidth="0.9" /><circle cy="-6" r="0.9" fill={YELLOW} /></g>; })}
          <ellipse cx={POLE + 26 + reach * 0.6} cy="178" rx={Math.max(8, reach * 0.42)} ry="6" fill={INK} opacity={0.2 * shown * hoisted} />
          <path d="M8 187.6 L9 189.4 M40 187 L41 189 M77 187.4 L79 189.2 M120 187 L121 189 M160 187.4 L161 189" stroke="#5E3A1E" strokeWidth="1.5" strokeLinecap="round" />
        </Floor>
        <Box on={floorView} at={[STONE_X - 21, 8, 0]} size={[42, 34, 4]} fill="#B9C2D0" dark="#7F899A" light="#DCE2EB" line={3.4} inner={1.3} />
      </g>
      {/* pole, tapering, with joint rings */}
      <g opacity={ease(t, 0, 3)} transform={`translate(0 168) scale(1 ${up}) translate(0 -168)`}>
        {(() => {
          const ys = range(13).map((i) => 12 + i * 12.4);
          const side = (w: number) => ys.map((y): P2 => [px(y) + w * (0.72 + 0.28 * ((y - 12) / 172)), y]);
          return (
            <>
              <path d={poly([...side(-4.2), ...side(4.2).reverse()])} fill={PAPER} {...o} strokeWidth={4} />
              <path d={poly([...side(1), ...side(3.4).reverse()])} fill={PAPER_D} />
              <path d={seam(side(-1.9))} fill="none" stroke={PAPER} strokeWidth="1.2" />
              {[70, 126].map((y) => <path key={y} d={`M${px(y) - 4.6} ${y} H${px(y) + 4.6} M${px(y) - 4.6} ${y + 3} H${px(y) + 4.6}`} stroke={INK} strokeWidth="1.5" />)}
            </>
          );
        })()}
        <circle cx={px(8)} cy="9.2" r="5.2" fill={YELLOW} {...d} strokeWidth={3.2} />
        <path d={`M${px(8) + 2} 4.8 A4.5 4.5 0 0 1 ${px(8) + 2} 13.6 A7 7 0 0 0 ${px(8) + 2} 4.8 Z`} fill={YELLOW_D} /><circle cx={px(8) - 2} cy="7.2" r="1.3" fill={PAPER} />
        {/* pulley and cleat */}
        <path d={`M${px(17)} 16 h7`} stroke={INK} strokeWidth="3" strokeLinecap="round" /><circle cx={px(17) + 8} cy="17" r="3.3" fill={GREY} stroke={INK} strokeWidth="1.8" /><circle cx={px(17) + 8} cy="17" r="0.9" fill={INK} />
        <path d={`M${POLE - 1.5} 131 V143 M${POLE + 2.1} 131 V143`} stroke={INK} strokeWidth="0.9" /><path d={`M${POLE + 0.3} 128 V146`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d={`M${POLE + 0.3} 128 V146`} stroke={GREY} strokeWidth="1.9" strokeLinecap="round" />
      </g>
      {/* halyard: over the pulley, down the far side, round the cleat; it hums in the wind */}
      {ROPES.map(([colour, width]) => (
        <g key={colour} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" opacity={ease(t, 9, 14)}>
          <path d={`M${px(17) + 11} 18 L${X0 + lean(top) - 1} ${top + 1}`} />
          <path d={`M${X0 + lean(top + 78) - 1} ${top + SIZE[1] + 1} Q${POLE + 10 + slack} ${(top + SIZE[1] + 140) / 2} ${POLE + 2.6} 140`} />
          <path d={`M${POLE - 2.4} 139.6 L${POLE + 3} 134.4 M${POLE - 2.4} 134.4 L${POLE + 3} 139.6 M${POLE - 2.4} 137 H${POLE + 3}`} />
        </g>
      ))}
      {/* foot: plate on four bolts, sleeve with ribs, and the joint that lets the pole be laid down */}
      <g opacity={ease(t, 0, 5)}>
        <Box on={floorView} at={[STONE_X - 16, 11, 4]} size={[32, 27, 1.8]} fill={GREY} dark="#6B7484" light="#D5DBE5" line={2.6} inner={0.9} />
        {[[-12.6, 14], [12.6, 14]].map(([x, y]) => { const [bx, by] = floorView(STONE_X + x, y, 5.8); return <g key={`${x}${y}`} transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)})`}><path d="M-2.3 0.6 L-2 -2 L0 -2.8 L2 -2 L2.3 0.6 L0 1.5 Z" fill={PAPER_D} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" /></g>; })}
        <Turned cx={POLE} profile={[[5.6, 154], [5.6, 156.4], [5, 156.6], [5, 169.6]]} flat={0.36} fill="#A9B2C2" dark="#6B7484" light={PAPER} line={2.8} />
        <path d={`M${POLE - 5.4} 160 L${POLE - 10.4} 170.4 H${POLE - 5} Z M${POLE + 5.4} 160 L${POLE + 10.4} 170.4 H${POLE + 5} Z`} fill={GREY} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx={POLE} cy="163" r="2.2" fill={PAPER} stroke={INK} strokeWidth="1.2" /><path d={`M${POLE - 1.2} 162.4 L${POLE + 1.2} 163.6`} stroke={INK} strokeWidth="0.9" />
      </g>
      {/* the cloth: one dark outline round everything, then the patches from far to near */}
      <g opacity={shown} strokeLinejoin="round">
        <path d={pieces.map((p) => p.shape).join("")} fill={INK} stroke={INK} strokeWidth="5" />
        {layers.map(({ shape, colour }, i) => colour ? <path key={i} d={shape} fill={colour} stroke={colour} strokeWidth="0.7" /> : <path key={i} d={shape} fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />)}
        {/* double seam at the free edge and the sewn joints of the three bands */}
        {[0.35, 0.7].map((k) => <path key={k} d={seam(hem(k))} fill="none" stroke={PAPER} strokeWidth="0.8" strokeDasharray="2.2 1.8" opacity="0.65" />)}
        {[1, 2].map((b) => <path key={b} d={seam(grid[(ROWS / 3) * b])} fill="none" stroke={INK} strokeWidth="0.9" opacity="0.45" />)}
        {/* heading band with eyelets, clips */}
        <path d={poly([[X0 + lean(top) - 2.6, top - 1], [X0 + lean(top) + 2.4, top - 1], [X0 + lean(top + 76) + 2.4, top + SIZE[1] + 1], [X0 + lean(top + 76) - 2.6, top + SIZE[1] + 1]])} fill={PAPER} stroke={INK} strokeWidth="1.8" />
        {[3.4, SIZE[1] - 3.4].map((y) => <g key={y} transform={`translate(${X0 + lean(top + y)} ${top + y})`}><circle r="2" fill={YELLOW_L} stroke={INK} strokeWidth="1.1" /><path d="M-1 0 h-4.4" stroke={INK} strokeWidth="3.2" strokeLinecap="round" /><path d="M-1.4 0 h-3.6" stroke={GREY} strokeWidth="1.3" strokeLinecap="round" /></g>)}
      </g>
      {/* a leaf and some dust ride on the gust */}
      {(() => {
        const c = t % LOOP;
        const k = (c - 262) / 128;
        if (k <= 0 || k >= 1) return null;
        const [x, y] = [-10 + k * 220, 150 - Math.sin(k * 5) * 24 - k * 34];
        return (
          <g opacity={swell(k) ** 0.5}>
            <g transform={`translate(${x} ${y}) rotate(${(c * 5).toFixed(3)}) scale(1 ${(0.67 + 0.33 * Math.cos(c / 9)).toFixed(4)})`}><path d="M0 7 C-6 3 -5 -5 0 -8 C5 -5 6 3 0 7 Z" fill={GREEN} stroke={INK} strokeWidth="1.8" /><path d="M0 6 V-5" stroke={INK} strokeWidth="1" /></g>
            {[0, 1, 2].map((i) => <path key={i} d={`M${x - 34 - i * 21} ${y + 14 - i * 19} q14 -4 ${24 - i * 4} 0`} fill="none" stroke="#9FB4DA" strokeWidth="2.2" strokeLinecap="round" />)}
          </g>
        );
      })()}
    </>
  );
};
