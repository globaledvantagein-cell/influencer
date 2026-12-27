import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_L } from "./objectStyle";
import { lamp, loop, puff, soft } from "./calm";

/**
 * Rocket: it stands on its pad beside the service tower, the arms swing away, the engine lights, and it lifts a little and
 * hovers on its flame. Drawn generic, without any marking of a maker: nose with a tip, body of two stages with panel seams
 * and rivets, a porthole with a bolted ring, two side fins and one towards us, a bell-shaped nozzle, a pad with a flame
 * trench, a lattice tower with a lamp.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const NOSE = "M79 62 Q81 34 100 12 Q119 34 121 62 Z";
const TOWER = Array.from({ length: 7 }, (_, i) => `M29 ${68 + i * 15} L43 ${83 + i * 15} M43 ${68 + i * 15} L29 ${83 + i * 15} M29 ${68 + i * 15} H43`).join(" ");
const RIVETS = [66.6, 108.6, 120.6].flatMap((y) => [84, 91, 98, 105, 112].map((x) => [x, y]));
/** Cloud of one puff: three bulges on a flat foot. */
const CLOUD = "M-12 5 Q-16 -3 -8 -5 Q-6 -13 2 -10 Q9 -13 11 -4 Q17 0 12 5 Z";

export const RocketObject: Draw = ({ t }) => {
  const stand = soft(t, 0, 24);
  const arms = soft(t, 18, 42);
  const ignite = soft(t, 30, 46);
  const lift = soft(t, 40, 88);
  const live = soft(t, 52, 71);
  const y = 12 + (1 - stand) * 8 - 26 * lift + Math.sin(t / 14) * 1.4 * live;
  const length = 24 * ignite * (1 + Math.sin(t / 7) * 0.07 + Math.sin(t / 4.3) * 0.04);
  const flame = (wide: number, far: number) => `M${100 - wide} 161 Q${100 - wide * 1.25} ${161 + length * far * 0.5} 100 ${161 + length * far} Q${100 + wide * 1.25} ${161 + length * far * 0.5} ${100 + wide} 161 Z`;
  return (
    <>
      {/* service tower */}
      <g opacity={soft(t, 0, 14)} {...line}>
        <path d="M27 186 V64 H45 V186" fill="none" strokeWidth="6.4" /><path d="M27 186 V64 H45 V186" fill="none" stroke={STEEL} strokeWidth="2.4" />
        <path d={TOWER} strokeWidth="1.8" />
        <path d="M36 62 V48" strokeWidth="2.6" /><circle cx="36" cy="46" r="7.6" fill={RED} stroke="none" opacity={0.28 * lamp(t, 60)} /><circle cx="36" cy="46" r="3.6" fill={RED} strokeWidth="2" />
        {[84, 120].map((v, i) => (
          <g key={v} transform={`translate(45 ${v}) scale(${(1 - arms * 0.62).toFixed(4)} 1)`}>
            <path d="M0 0 H32 M0 7 H32" strokeWidth="2.4" /><path d="M2 7 L9 0 L16 7 L23 0 L30 7" fill="none" strokeWidth="1.5" />
            <rect x="30" y="-3" width="4.6" height="13" rx="1.6" fill={i ? YELLOW : RED} strokeWidth="1.8" />
          </g>
        ))}
      </g>
      {/* pad with its flame trench and hazard edge */}
      <g opacity={soft(t, 0, 14)} {...line}>
        <path d="M62 187 L68 176 H132 L138 187 Z" fill={STEEL} strokeWidth="4.4" /><path d="M121 178.2 H130.6 L134.2 184.8 H124.6 Z" fill={STEEL_D} stroke="none" />
        <path d="M84 176 H116 L112 184 H88 Z" fill="#39404F" strokeWidth="2" />
        <path d="M70.6 178.4 l-3 6 M76.6 178.4 l-3 6" stroke={YELLOW} strokeWidth="2.6" />
        <path d="M14 188 H186" strokeWidth="5" />
      </g>
      {/* clouds: roll outwards along the ground, never over the rocket */}
      {[0, 1, 2, 3].map((i) => {
        const p = loop(t, 34 + i * 18, 72);
        const side = i % 2 ? 1 : -1;
        const there = puff(p, 0.28);
        return there > 0.004 && <path key={i} d={CLOUD} fill={PAPER} {...line} strokeWidth={2.6} transform={`translate(${(100 + side * (24 + p * 40)).toFixed(3)} ${(184 - p * 3).toFixed(3)}) scale(${(side * (0.7 + p * 0.55) * there).toFixed(4)} ${((0.7 + p * 0.55) * there).toFixed(4)}) translate(0 -3)`} />;
      })}
      <g transform={`translate(0 ${y.toFixed(3)})`} opacity={soft(t, 0, 12)}>
        {ignite > 0 && (
          <g opacity={Math.min(1, ignite * 6)}>
            <path d={flame(11.4, 1)} fill={RED} {...line} strokeWidth="3" /><path d={flame(7.4, 0.72)} fill={YELLOW} /><path d={flame(3.6, 0.42)} fill={PAPER} />
          </g>
        )}
        {/* bell nozzle with its cooling rings */}
        <path d="M91 148 H109 Q110 156 115 163 H85 Q90 156 91 148 Z" fill={STEEL_D} {...line} strokeWidth="4" /><path d="M92.4 150 H98 Q97 157 93 161 H88.6 Q92 156 92.4 150 Z" fill={STEEL} /><path d="M90 153.6 H110 M88 158.4 H112" stroke={INK} strokeWidth="1.3" />
        {/* side fins with a light edge and their fold */}
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(100 0) scale(${side} 1)`} {...line}>
            <path d="M20 108 Q40 122 43 158 L36 164 Q32 151 20 149 Z" fill={side < 0 ? RED : RED_D} strokeWidth="4.6" />
            <path d="M24.4 115.6 Q36.6 127 39 152" fill="none" stroke={side < 0 ? "#FF8A8F" : RED} strokeWidth="2.4" /><path d="M22 140.6 Q32 142.6 38.4 150" fill="none" strokeWidth="1.4" />
          </g>
        ))}
        {/* body: two stages, seams, rivets */}
        <path d="M79 62 H121 V146 Q121 152 115 152 H85 Q79 152 79 146 Z" fill={PAPER} {...line} strokeWidth="5" />
        <path d="M109 64.4 H118.6 V146 Q118.6 149.6 115 149.6 H104 Q109.6 140 109 64.4 Z" fill={PAPER_D} />
        <path d="M81.4 112 H118.6 V124 H81.4 Z" fill="#39404F" /><path d="M79 112 H121 M79 124 H121" stroke={INK} strokeWidth="2.6" />
        <path d="M84 118 H96" stroke="#8D97A8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M81.4 130 H118.6 M100 124 V130" stroke={GREY} strokeWidth="1.4" />
        <path d="M81.4 137 H118.6 V143.4 H81.4 Z" fill={BLUE} /><path d="M109.4 137 H118.6 V143.4 H109 Z" fill={BLUE_D} />
        <path d="M85 70 V104" stroke="#EEF1F7" strokeWidth="3" strokeLinecap="round" />
        {RIVETS.map(([u, v]) => <circle key={`${u}${v}`} cx={u} cy={v} r="0.9" fill={v > 115 ? "#8D97A8" : GREY} />)}
        <path d="M79 62 H121 V146 Q121 152 115 152 H85 Q79 152 79 146 Z" fill="none" {...line} strokeWidth="5" />
        {/* fin towards us */}
        <path d="M97 120 Q100 116 103 120 L104.6 160 Q100 165 95.4 160 Z" fill={RED} {...line} strokeWidth="3.4" /><path d="M101 121 L102.4 160" stroke={RED_D} strokeWidth="2" strokeLinecap="round" />
        {/* nose with its tip */}
        <path d={NOSE} fill={BLUE} {...line} strokeWidth="5" />
        <path d="M107 24.6 Q117 41 118.4 59.6 H109.4 Q111 40 104.6 21.6 Z" fill={BLUE_D} /><path d="M87 52 Q89 39 95.6 28.6" fill="none" stroke={BLUE_L} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M92.4 22.6 Q96 16.4 100 12 Q104 16.4 107.6 22.6 Q100 25.6 92.4 22.6 Z" fill={YELLOW} {...line} strokeWidth="2.8" /><path d="M97.4 20 l2.4 -3.6" stroke={YELLOW_L} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M80.4 55.4 Q100 60.4 119.6 55.4" fill="none" stroke={INK} strokeWidth="1.6" />
        {/* porthole: bolted ring, glass */}
        <circle cx="100" cy="87" r="13.6" fill={STEEL} {...line} strokeWidth="3.4" /><circle cx="100" cy="87" r="8.8" fill={BLUE_D} {...line} strokeWidth="2.2" />
        <path d="M92.4 87.6 A7.6 7.6 0 0 1 104 81 Q97 83 95.4 92.8 A7.6 7.6 0 0 1 92.4 87.6 Z" fill={SKY} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} cx={100 + Math.cos((i * Math.PI) / 4) * 11.3} cy={87 + Math.sin((i * Math.PI) / 4) * 11.3} r="0.95" fill={INK} />)}
      </g>
    </>
  );
};
