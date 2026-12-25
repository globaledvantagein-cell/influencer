import { COLS, LOOP, ROWS, SIZE, clothAt, nodeAt, windAt } from "./flagMotion";
import { type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, YELLOW, YELLOW_D, YELLOW_L, back, d, ease, minJerk, o } from "./objectStyle";
import { swell } from "./motion";

/**
 * The black, red and gold flag on its pole. It is hoisted while there is no wind and hangs in folds; then a breeze lifts
 * it, a gust makes it crack, and it sinks again. The cloth is simulated point by point (flagMotion.ts): light and shade
 * follow the true angle of every patch, and the far side of a fold lies behind the near one.
 * Parts of a real flag: white heading band with brass eyelets, two clips, halyard round the pulley and down to the cleat,
 * a double seam along the free edge, which wears out first.
 */
const BANDS: [string, string, string][] = [["#26262A", "#0C0C0E", "#54545C"], ["#DD1F26", "#9C1218", "#FF6F68"], ["#FFCE00", "#D09A00", "#FFEFA0"]];
const POLE = 34;
const LIGHT: [number, number, number] = [-0.7, -0.34, 0.628]; // low from the left, so every wave has a bright and a dark side
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
type P2 = [number, number];
/** Colour between two hex colours. */
const blend = (a: string, b: string, k: number) => {
  const part = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k).toString(16).padStart(2, "0")).join("")}`;
};
const poly = (points: P2[]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}Z`;

export const FlagObject: Draw = ({ t }) => {
  const up = back(t, 0, 14);
  const hoisted = minJerk(Math.min(1, Math.max(0, (t - 6) / 54)));
  const top = 112 - 92 * hoisted;
  const cloth = clothAt(t);
  const wind = windAt(t);
  const pull = (wind - 1) / 10; // 0 calm, 1 in the gust
  const bend = pull * 2.3 + Math.sin(t / 13) * 0.35 * pull; // the pole gives way, most at its top
  const lean = (y: number) => bend * ((184 - y) / 172) ** 2;
  const X0 = POLE + 7.4;
  const depth = (z: number) => 520 / (520 - z);
  const place = (c: number, r: number): P2 => {
    const i = nodeAt(c, r);
    const k = depth(cloth[i + 2]);
    // while it is still low the end of the cloth lies on the lawn in a heap
    const y = top + cloth[i + 1];
    const down = Math.max(0, 60 + (y - 60) * k - 180);
    return [X0 + cloth[i] * k + lean(top + 20) + down * 0.34 * (r % 2 ? 1 : 0.7), Math.min(60 + (y - 60) * k, 180 + 3 * Math.sin(c + r))];
  };
  const grid = range(ROWS + 1).map((r) => range(COLS + 1).map((c) => place(c, r)));
  const patches = range(ROWS).flatMap((r) => range(COLS).map((c) => {
    const [a, b, e] = [nodeAt(c, r), nodeAt(c + 1, r), nodeAt(c, r + 1)];
    const u = [cloth[b] - cloth[a], cloth[b + 1] - cloth[a + 1], cloth[b + 2] - cloth[a + 2]];
    const v = [cloth[e] - cloth[a], cloth[e + 1] - cloth[a + 1], cloth[e + 2] - cloth[a + 2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(n[0], n[1], n[2]) || 1;
    const isBack = n[2] < 0; // we see its other side
    const s = isBack ? -1 : 1;
    const light = ((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / long) * s;
    return { r, c, isBack, light, z: (cloth[a + 2] + cloth[b + 2] + cloth[e + 2]) / 3, shape: [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]] as P2[] };
  }));
  /** Light of the patch and its neighbours together: the cloth is smooth, only our net is square. */
  const soft = patches.map((p) => {
    let [sum, n] = [0, 0];
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const [r, c] = [p.r + y, p.c + x];
      if (r < 0 || c < 0 || r >= ROWS || c >= COLS) continue;
      const q = patches[r * COLS + c];
      if (q.isBack !== p.isBack) continue;
      const w = x || y ? 1 : 2;
      sum += q.light * w; n += w;
    }
    return { ...p, light: sum / n };
  });
  const far = [...soft].sort((p, q) => p.z - q.z);
  const turned = (r: number, c: number) => patches[r * COLS + c].isBack;
  /** Edges of folds: where the cloth turns its other side to us. */
  const folds = range(ROWS).flatMap((r) => range(COLS - 1).filter((c) => turned(r, c) !== turned(r, c + 1)).map((c) => `M${grid[r][c + 1].map((v) => v.toFixed(2)).join(" ")}L${grid[r + 1][c + 1].map((v) => v.toFixed(2)).join(" ")}`)).join("");
  const seam = (points: P2[]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}`;
  const hem = (k: number) => range(ROWS + 1).map((r): P2 => { const [a, b] = [grid[r][COLS], grid[r][COLS - 1]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; });
  const reach = Math.max(...grid.map((row) => row[COLS][0])) - X0;
  const shown = ease(t, 6, 12);
  const px = (y: number) => POLE + lean(y);
  const slack = Math.sin(t / 15) * (0.6 + pull * 2.6) + pull * 5;
  return (
    <>
      {/* lawn, and the shadow of the flag wandering over it */}
      <path d="M6 184 Q50 180 100 183 T194 182" {...o} opacity={ease(t, 0, 6)} />
      <ellipse cx={POLE + 26 + reach * 0.6} cy="189" rx={Math.max(8, reach * 0.42)} ry="3.6" fill={INK} opacity={0.15 * shown * hoisted} />
      {[[70, 9], [92, 6], [128, 8], [158, 10], [178, 6]].map(([x, h], i) => { const w = pull * 5 + Math.sin(t / 11 + i * 1.7) * (0.8 + pull * 1.6); return <path key={x} d={`M${x} 183 q${w * 0.3} ${-h * 0.6} ${w} ${-h} M${x + 4} 183 q${w * 0.3} ${-h * 0.4} ${w * 0.8} ${-h * 0.7}`} fill="none" stroke={GREEN_D} strokeWidth="2.4" strokeLinecap="round" />; })}
      {/* pole, tapering, with joint rings */}
      <g opacity={Math.min(1, up * 3)} transform={`translate(0 184) scale(1 ${up}) translate(0 -184)`}>
        {(() => {
          const ys = range(13).map((i) => 12 + i * 14.33);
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
        <circle cx={px(8)} cy="7.4" r="5.8" fill={YELLOW} {...d} strokeWidth={3.2} />
        <path d={`M${px(8) + 2} 2.6 A5 5 0 0 1 ${px(8) + 2} 12.2 A7.4 7.4 0 0 0 ${px(8) + 2} 2.6 Z`} fill={YELLOW_D} /><circle cx={px(8) - 2} cy="5.2" r="1.3" fill={PAPER} />
        {/* pulley and cleat */}
        <path d={`M${px(17)} 16 h7`} stroke={INK} strokeWidth="3" strokeLinecap="round" /><circle cx={px(17) + 8} cy="17" r="3.3" fill={GREY} stroke={INK} strokeWidth="1.8" /><circle cx={px(17) + 8} cy="17" r="0.9" fill={INK} />
        <path d={`M${POLE + 6} 142 v14 M${POLE + 3} 145 h3 M${POLE + 3} 153 h3`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" /><path d={`M${POLE + 6} 143 v12`} stroke={GREY} strokeWidth="1.2" />
      </g>
      {/* halyard: over the pulley, down the far side, round the cleat; it hums in the wind */}
      <g fill="none" stroke={INK} strokeWidth="1.5" opacity={up}>
        <path d={`M${px(17) + 10.4} 18 L${X0 + lean(top) - 1} ${top + 1}`} />
        <path d={`M${X0 + lean(top + 78) - 1} ${top + SIZE[1] + 1} Q${POLE + 11 + slack} ${(top + SIZE[1] + 150) / 2} ${POLE + 7} 148`} />
        <path d={`M${POLE + 4} 145 q5 3 0 6 q-4 3 2 4 M${POLE + 7} 155 q5 6 -1 12 q-4 3 -2 -5`} />
      </g>
      {/* base plate with bolts on its stone */}
      <g transform={`translate(0 ${(1 - back(t, 2, 14)) * 16})`} opacity={ease(t, 0, 5)}>
        <path d="M15 186 L19 174 H49 L53 186 Z" fill={GREY} {...o} strokeWidth={4} /><path d="M40 176 H47 L50 184 H43 Z" fill={INK} opacity="0.18" />
        <path d="M22 174 V168 H46 V174" fill={PAPER_D} {...d} strokeWidth={3} />{[26, 42].map((x) => <path key={x} d={`M${x - 2.6} 168 v-3.4 h5.2 v3.4 Z`} fill={GREY} stroke={INK} strokeWidth="1.8" />)}
      </g>
      {/* the cloth: one dark outline round everything, then the patches from far to near */}
      <g opacity={shown} strokeLinejoin="round">
        <path d={patches.map((p) => poly(p.shape)).join("")} fill={INK} stroke={INK} strokeWidth="5" />
        {far.map((p) => {
          const [fill, dark, bright] = BANDS[Math.floor((p.r * 3) / ROWS)];
          const shade = Math.max(0, 0.6 - p.light) * 1.25 + (p.isBack ? 0.1 : 0);
          const glow = Math.max(0, p.light - 0.7) * 2;
          // one solid colour per patch: see-through layers would show the net where they overlap
          const lit = blend(blend(fill, dark, Math.min(0.9, shade)), bright, Math.min(0.55, glow));
          return <path key={`${p.r}-${p.c}`} d={poly(p.shape)} fill={lit} stroke={lit} strokeWidth="1.1" />;
        })}
        <path d={folds} fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.75" />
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
