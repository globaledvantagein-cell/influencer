import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { loop, soft } from "./calm";
import { swell } from "./motion";
import { Shape } from "./PaperParts";
import { type Dot, type Place, lightStripe, linePath, ring } from "./paperShapes";

/**
 * Star: a gold medal on a ribbon, hanging from a bar with a pin; it swings slowly to rest while the star in its middle
 * turns once. Ribbon of two woven bands that cross and run through a wire ring, medal with a milled edge, a raised rim,
 * a wreath of small leaves and a cut star with a light and a dark half to every point.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const plain: Place = (u, v) => [u, v];
const [CX, CY, R] = [100, 132, 50];
const point = (i: number): Dot => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 === 0 ? 27 : 11.4; return [Math.cos(a) * r, Math.sin(a) * r]; };
const STAR = Array.from({ length: 10 }, (_, i) => point(i));
const MILLED = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return `M${(CX + Math.cos(a) * 45).toFixed(2)} ${(CY + Math.sin(a) * 45).toFixed(2)} L${(CX + Math.cos(a) * 47.6).toFixed(2)} ${(CY + Math.sin(a) * 47.6).toFixed(2)}`; }).join(" ");
const FACE = ring(CX, CY, 40, 48);
/** A leaf of the wreath: root, two bulging sides, tip. */
const LEAVES = [-1, 1].flatMap((side) => Array.from({ length: 6 }, (_, i) => { const angle = 158 - i * 25; return { angle: side * angle, lean: side * -62, key: `${side}${i}` }; }));
/** A band of the ribbon: from the bar (x at the top) down to the ring, with two woven stripes. */
const Band = ({ from, to, fill, shade, light }: { from: number; to: number; fill: string; shade: string; light: string }) => {
  const [y0, y1, wide] = [17, 73, 25];
  const edge = (k: number): [Dot, Dot] => [[from + wide * k, y0], [to + 20 * k, y1]];
  const strip = (a: number, b: number): Dot[] => [edge(a)[0], edge(b)[0], edge(b)[1], edge(a)[1]];
  return (
    <>
      <path d={linePath(strip(0, 1))} fill={fill} {...line} strokeWidth="4.6" />
      <path d={linePath(strip(0.8, 0.96))} fill={shade} />
      <path d={linePath(strip(0.4, 0.6))} fill={PAPER} />
      <path d={linePath(strip(0.33, 0.37))} fill={light} /><path d={linePath(strip(0.63, 0.67))} fill={light} />
      <path d={linePath(strip(0, 1))} fill="none" {...line} strokeWidth="4.6" />
    </>
  );
};

export const StarObject: Draw = ({ t }) => {
  const swing = Math.sin(t / 13) * (1.2 + 6 * (1 - soft(t, 0, 130)));
  const spin = (1 - soft(t, 4, 56)) * 216;
  const way = loop(t, 70, 150);
  const gleam = Math.min(1, way * 3);
  return (
    <g transform={`rotate(${swing.toFixed(3)} 100 12)`}>
      <Band from={106} to={85} fill={RED} shade={RED_D} light="#FF8A8F" />
      <Band from={69} to={95} fill={BLUE} shade={BLUE_D} light={BLUE_L} />
      <path d="M86 66 L114 66 L112 73 L88 73 Z" fill={INK} opacity="0.2" />
      {/* bar with a rolled edge and its pin */}
      <g {...line}>
        <path d="M60 9 Q56 9 56 13 Q56 17 60 17" fill="none" strokeWidth="2.6" />
        <rect x="62" y="6" width="76" height="13" rx="3.4" fill={YELLOW} strokeWidth="4.4" />
        <path d="M64.4 14 H135.6 V15 Q135.6 16.8 133.8 16.8 H66.2 Q64.4 16.8 64.4 15 Z" fill={YELLOW_D} stroke="none" />
        <path d="M68 9.8 H112" stroke={YELLOW_L} strokeWidth="2" />
      </g>
      {/* wire ring and the eye of the medal */}
      <path d="M81 78 Q81 71 88 71 H112 Q119 71 119 78 Q119 85 100 85 Q81 85 81 78 Z" fill="none" {...line} strokeWidth="7" /><path d="M81 78 Q81 71 88 71 H112 Q119 71 119 78 Q119 85 100 85 Q81 85 81 78 Z" fill="none" stroke={YELLOW_D} strokeWidth="2.6" />
      <circle cx="100" cy="82" r="6" fill={YELLOW} {...line} strokeWidth="3" />
      {/* medal: thickness, milled edge, rim, field */}
      <circle cx={CX + 1.6} cy={CY + 2.2} r={R} fill={YELLOW_D} {...line} strokeWidth="5" />
      <circle cx={CX} cy={CY} r={R - 0.6} fill={YELLOW} />
      <path d={MILLED} stroke="#A97C10" strokeWidth="1.3" />
      <circle cx={CX} cy={CY} r="43" fill={YELLOW_D} stroke={INK} strokeWidth="2" />
      <circle cx={CX} cy={CY} r="40" fill={YELLOW} />
      <Shape on={plain} dots={[[113, 90], [150, 90], [150, 174], [106, 174], [120, 150], [123, 128]]} within={FACE} fill="#F2B52E" />
      <path d="M66 119 A36.4 36.4 0 0 1 82.6 100" fill="none" stroke={YELLOW_L} strokeWidth="3.4" strokeLinecap="round" />
      {LEAVES.map(({ angle, lean, key }) => <path key={key} d="M0 5 Q-3.6 0 0 -5.4 Q3.6 0 0 5 Z" fill={YELLOW_L} stroke="#A97C10" strokeWidth="1" transform={`translate(${CX} ${CY}) rotate(${angle}) translate(0 -32.6) rotate(${lean})`} />)}
      {/* cut star */}
      <g transform={`translate(${CX} ${CY}) rotate(${spin.toFixed(3)})`}>
        <path d={linePath(STAR)} fill={PAPER} {...line} strokeWidth="4" />
        {STAR.map((_, i) => (i % 2 ? null : <path key={i} d={linePath([[0, 0], STAR[i], STAR[i + 1]])} fill={PAPER_D} />))}
        <path d={STAR.map(([x, y], i) => `M0 0 L${(x * (i % 2 ? 0.98 : 0.96)).toFixed(2)} ${(y * (i % 2 ? 0.98 : 0.96)).toFixed(2)}`).join(" ")} stroke="#B9C2D2" strokeWidth="0.8" />
        <path d={linePath(STAR)} fill="none" {...line} strokeWidth="2.6" />
      </g>
      {gleam > 0 && gleam < 1 && <path d={linePath(lightStripe(FACE, gleam, 13, 24))} fill={PAPER} opacity={0.42 * swell(gleam)} />}
    </g>
  );
};
