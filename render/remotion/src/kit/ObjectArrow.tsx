import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, YELLOW, YELLOW_L } from "./objectStyle";
import { loop, soft } from "./calm";
import { swell } from "./motion";
import { Shape } from "./PaperParts";
import { type Place, lightStripe, roundRect } from "./paperShapes";

/**
 * Arrow: a road sign that points the way, with three chevrons whose light runs in its direction. Sheet of aluminium with a
 * folded rim and a reflecting film, held by two rails and pipe clamps on a galvanised post with a cap, footing in the
 * grass. A light passes over the film now and then.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const plain: Place = (u, v) => [u, v];
const PLATE = roundRect(13, 28, 187, 120, 12, 8);
const FILM = roundRect(17.6, 32.6, 182.4, 115.4, 8.6, 8);
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const CELLS = Array.from({ length: 15 }, (_, i) => `M${31 + i * 10} 33.4 L${22 + i * 10} 114.6`).join(" ");

export const ArrowObject: Draw = ({ t }) => {
  const p = soft(t, 0, 28);
  const way = Math.min(1, loop(t, 70, 160) * 3);
  const stir = Math.sin(t / 18);
  const isHeld = soft(t, 16, 28);
  return (
    <>
      {/* post: cap, light side, dark side, footing */}
      <g {...line}>
        <path d="M91 19 Q91 14 100 14 Q109 14 109 19 V184 H91 Z" fill={STEEL} strokeWidth="5" />
        <path d="M103 16.8 Q106.6 17.4 106.6 19.6 V184 H103 Z" fill={STEEL_D} stroke="none" /><path d="M95.6 124 V176" stroke={PAPER} strokeWidth="2" /><path d="M93.4 20.6 H106.6" strokeWidth="1.6" />
        <path d="M80 187 L85 176 H115 L120 187 Z" fill="#B9BEC8" strokeWidth="4" /><path d="M108 178 H113.8 L117 185 H111 Z" fill={STEEL_D} stroke="none" /><path d="M89 180.4 h9" stroke={PAPER} strokeWidth="1.8" />
        <path d="M18 188 H182" strokeWidth="5" />
        {[[36, 0.9], [62, 1.1], [138, 1], [160, 0.8]].map(([x, size], i) => (
          <path key={x} d={`M${x - 5} 185.6 l${(-2 + stir * 0.6).toFixed(2)} ${(-6 * size).toFixed(2)} M${x} 185.6 l${(stir * 0.9).toFixed(2)} ${(-10 * size).toFixed(2)} M${x + 5} 185.6 l${(2 + stir * 0.6).toFixed(2)} ${(-6 * size).toFixed(2)}`} stroke={i % 2 ? GREEN : GREEN_D} strokeWidth="2.6" />
        ))}
      </g>
      <g transform={`translate(${((1 - p) * -50).toFixed(3)} 0)`} opacity={soft(t, 0, 16)}>
        {/* plate and its folded rim */}
        <Shape on={plain} dots={PLATE} fill={STEEL} stroke={INK} width={5} />
        <Shape on={plain} dots={roundRect(13, 112, 187, 120)} within={PLATE} fill={STEEL_D} />
        <Shape on={plain} dots={FILM} fill={BLUE} />
        <path d={CELLS} stroke={BLUE_L} strokeWidth="0.8" opacity="0.28" />
        <Shape on={plain} dots={[[168, 32], [183, 32], [183, 116], [152, 116]]} within={FILM} fill={BLUE_D} />
        <Shape on={plain} dots={roundRect(22.4, 37.4, 177.6, 110.6, 5.6, 6)} stroke={PAPER} width={2.8} />
        <path d="M30 42.6 H74" stroke={BLUE_L} strokeWidth="2" strokeLinecap="round" />
        {/* arrow: ink edge under the white, so it stands on the film */}
        {[["16.4", INK], ["11.4", PAPER]].map(([width, colour]) => <path key={width} d="M38 74 H121 M99 51 L123 74 L99 97" fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />)}
        {/* three chevrons, their light runs to the right and never goes off altogether */}
        {[0, 1, 2].map((i) => {
          const on = swell(loop(t, 14 + i * 9, 60) * 1.5);
          return (
            <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${136 + i * 12} 60 l9.4 14 l-9.4 14`} stroke={INK} strokeWidth="7.4" />
              <path d={`M${136 + i * 12} 60 l9.4 14 l-9.4 14`} stroke="#B08A2C" strokeWidth="4.2" />
              <path d={`M${136 + i * 12} 60 l9.4 14 l-9.4 14`} stroke={YELLOW} strokeWidth="4.2" opacity={0.35 + 0.65 * on} />
              <path d={`M${136 + i * 12} 60 l3 4.5`} stroke={YELLOW_L} strokeWidth="1.6" opacity={on} />
            </g>
          );
        })}
        {way > 0 && way < 1 && <Shape on={plain} dots={lightStripe(FILM, way, 18, 30)} fill={PAPER} opacity={0.3 * swell(way)} />}
        <Shape on={plain} dots={FILM} stroke={INK} width={1.6} />
        {/* screws of the two rails behind */}
        {[[84, 34.8], [116, 34.8], [84, 113.2], [116, 113.2]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill={STEEL} stroke={INK} strokeWidth="1.2" />)}
      </g>
      {/* clamp under the plate that holds it to the post */}
      <g opacity={isHeld} {...line}>
        <rect x="86" y="122.6" width="28" height="8.4" rx="2" fill={STEEL} strokeWidth="2.8" /><path d="M104 124 H112.4 V129.6 H104 Z" fill={STEEL_D} stroke="none" />
        {[90.4, 109.6].map((x) => <circle key={x} cx={x} cy="126.8" r="1.8" fill={PAPER} strokeWidth="1.2" />)}
      </g>
    </>
  );
};
