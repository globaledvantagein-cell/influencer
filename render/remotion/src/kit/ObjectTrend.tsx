import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { loop, puff, soft } from "./calm";
import { IsoBox, Shape, Stroke } from "./PaperParts";
import { type Dot, type Place, createIso, linePath, roundRect } from "./paperShapes";
import { growFrom } from "./solidShapes";

/**
 * Trend, a model on a plate: four towers grow, each taller than the last, the tallest in brand blue with a flag on its
 * roof; a red line climbs over the roofs. Every tower has storeys with rows of windows on both faces and a rim
 * round its roof; the plate is ruled like squared paper and carries a scale with ticks.
 */
const world = createIso([101.6, 115], 13.2);
const HEIGHTS = [1.7, 2.8, 4, 5.6];
const [SIDE, STEP, X0] = [1.45, 1.98, -3.75];
const STOREY = 0.55;
const TOWER_Y = -0.1;
const RIM = 0.16;
type TowerProps = { x: number; h: number; full: number; isTop: boolean; glow: number };
const Tower = ({ x, h, full, isTop, glow }: TowerProps) => {
  const [y, right] = [TOWER_Y, x + SIDE];
  const front = y + SIDE;
  const tones = isTop ? { top: BLUE_L, left: BLUE, side: BLUE_D } : { top: "#8791A3", left: "#4B5568", side: "#333B4B" };
  const pane = isTop ? "#CFE0FB" : "#A9B4C6";
  const storeys = Array.from({ length: Math.floor((full - 0.3) / STOREY) }, (_, i) => 0.24 + i * STOREY);
  return (
    <>
      <path d={linePath([world(right, front), world(right + 0.45 * Math.min(1, h), front - 0.1), world(right + 0.45 * Math.min(1, h), y + 0.35), world(right, y)])} fill={INK} opacity="0.16" />
      <IsoBox world={world} x={x} y={y} w={SIDE} dp={SIDE} z={0} h={Math.max(0.03, h)} fill={tones.top} left={tones.left} right={tones.side} line={2.6} />
      {storeys.filter((z) => z + 0.4 < h).map((z, i) => {
        const lit = (k: number) => ((i * 3 + k * 5) % 4 === 0 && glow > 0.5 ? YELLOW_L : pane);
        return (
          <g key={i} opacity={soft(h, z + 0.4, z + 0.62)}>
            {[0, 1, 2].map((k) => {
              const a = x + 0.17 + k * 0.4;
              const b = front - 0.17 - k * 0.4;
              return (
                <g key={k}>
                  <path d={linePath([world(a, front, z), world(a + 0.29, front, z), world(a + 0.29, front, z + 0.3), world(a, front, z + 0.3)])} fill={lit(k)} />
                  <path d={linePath([world(right, b, z), world(right, b - 0.29, z), world(right, b - 0.29, z + 0.3), world(right, b, z + 0.3)])} fill={lit(k + 1)} opacity="0.72" />
                </g>
              );
            })}
          </g>
        );
      })}
      {/* the rim round the roof: the sunken field inside it, a light along the front edge */}
      {h > 0.4 && <path d={linePath([world(x + RIM, y + RIM, h), world(right - RIM, y + RIM, h), world(right - RIM, front - RIM, h), world(x + RIM, front - RIM, h)])} fill={isTop ? BLUE : "#5E6878"} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />}
      <path d={linePath([world(x + 0.08, front, h), world(right, front, h), world(right, y + 0.08, h)], true)} fill="none" stroke={isTop ? "#CFE0FB" : "#B9C2D2"} strokeWidth="1" strokeLinejoin="round" transform="translate(0 2)" opacity={soft(h, 0.3, 0.6)} />
    </>
  );
};

const plate: Place = (u, v) => world(u, v);
export const TrendObject: Draw = ({ t }) => {
  const grown = HEIGHTS.map((h, i) => h * soft(t, 3 + i * 6, 31 + i * 6));
  const line = soft(t, 36, 64);
  const flag = soft(t, 54, 74);
  const tops = grown.map((h, i) => world(X0 + i * STEP + SIDE / 2, TOWER_Y + SIDE / 2, h + 0.12));
  // the line climbs along its own length
  const lengths = tops.slice(1).map((p, i) => Math.hypot(p[0] - tops[i][0], p[1] - tops[i][1]));
  let rest = line * lengths.reduce((sum, length) => sum + length, 0);
  const run: Dot[] = [tops[0]];
  lengths.forEach((length, i) => {
    if (rest <= 0) return;
    const k = Math.min(1, rest / length);
    run.push([tops[i][0] + (tops[i + 1][0] - tops[i][0]) * k, tops[i][1] + (tops[i + 1][1] - tops[i][1]) * k]);
    rest -= length;
  });
  const [poleX, poleY] = [X0 + 3 * STEP + SIDE - 0.3, TOWER_Y + 0.3];
  const wave = (k: number) => Math.sin(t / 11 - k * 1.5) * 0.12 * k;
  const pulse = loop(t, 84, 84);
  const foot = world(poleX, poleY, grown[3]);
  const cloth = (from: number): Dot[] => Array.from({ length: 7 }, (_, k): Dot => { const p = k / 6; return world(poleX + p * 1.75, poleY, grown[3] + from + wave(p * 1.6) + p * 0.5); });
  return (
    <>
      <path d={linePath([world(-4.7, 3.6, -0.7), world(5.2, 3.6, -0.7), world(5.2, -2, -0.7)])} fill={INK} opacity="0.13" />
      <path d={linePath([world(-4.8, -2.5), world(4.8, -2.5), world(4.8, -2.5, -0.62), world(4.8, 3, -0.62), world(-4.8, 3, -0.62), world(-4.8, 3)])} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <IsoBox world={world} x={-4.8} y={-2.5} w={9.6} dp={5.5} z={-0.62} h={0.62} fill={PAPER} left={PAPER_D} right="#C3CBD8" line={2.4} />
      <Shape on={plate} dots={roundRect(-4.45, -2.15, 4.45, 2.65, 0.2, 3)} fill="#F4F6FA" stroke={GREY} width={1.1} />
      {[-3.56, -2.67, -1.78, -0.89, 0, 0.89, 1.78, 2.67, 3.56].map((x) => <Stroke key={x} on={plate} dots={[[x, -2.15], [x, 2.65]]} stroke="#D3DAE6" width={0.9} cap="butt" />)}
      {[-1.35, -0.55, 0.25, 1.05, 1.85].map((y) => <Stroke key={y} on={plate} dots={[[-4.45, y], [4.45, y]]} stroke="#D3DAE6" width={0.9} cap="butt" />)}
      {/* scale along the front edge */}
      <Stroke on={plate} dots={[[-4.1, 2.2], [3.9, 2.2]]} stroke={INK} width={1.8} />
      <Stroke on={plate} dots={[[3.5, 1.98], [3.95, 2.2], [3.5, 2.42]]} stroke={INK} width={1.8} />
      {HEIGHTS.map((_, i) => <Stroke key={i} on={plate} dots={[[X0 + i * STEP + SIDE / 2, 2.02], [X0 + i * STEP + SIDE / 2, 2.38]]} stroke={INK} width={1.6} />)}
      {grown.map((h, i) => <Tower key={i} x={X0 + i * STEP} h={h} full={HEIGHTS[i]} isTop={i === 3} glow={line} />)}
      {/* flag on the tallest roof: pole with a ball, cloth in soft folds */}
      <g {...growFrom(flag, foot[0], foot[1])}>
        <path d={`M${foot[0].toFixed(2)} ${foot[1].toFixed(2)} v-39`} stroke={INK} strokeWidth="4.2" strokeLinecap="round" /><path d={`M${foot[0].toFixed(2)} ${foot[1].toFixed(2)} v-38`} stroke="#C3CBD8" strokeWidth="1.4" />
        <path d={linePath([...cloth(2.62), ...cloth(1.42).reverse()])} fill={YELLOW} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d={linePath([...cloth(1.8), ...cloth(1.5).reverse()])} fill={YELLOW_D} />
        <path d={linePath(cloth(2.4).slice(1, 5), true)} fill="none" stroke={YELLOW_L} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx={foot[0]} cy={foot[1] - 40.4} r="2.9" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
      </g>
      {/* the climbing line with its points */}
      {line > 0.01 && <><path d={linePath(run, true)} fill="none" stroke={INK} strokeWidth="6.6" strokeLinecap="round" strokeLinejoin="round" /><path d={linePath(run, true)} fill="none" stroke={RED} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></>}
      {pulse > 0 && <circle cx={tops[3][0]} cy={tops[3][1]} r={4 + pulse * 11} fill="none" stroke={RED} strokeWidth="1.8" opacity={puff(pulse, 0.3) * 0.8} />}
      {tops.map(([x, y], i) => {
        const on = soft(line, i / 3 - 0.14, i / 3 + 0.0001);
        return on > 0 && <g key={i} {...growFrom(on, x, y)}><circle cx={x} cy={y} r="5" fill={PAPER} stroke={INK} strokeWidth="2" /><circle cx={x} cy={y} r="2.3" fill={RED} /></g>;
      })}
    </>
  );
};
