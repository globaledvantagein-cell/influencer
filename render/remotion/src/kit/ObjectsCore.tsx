import { puff, soft } from "./calm";
import { swell } from "./motion";
import { CheckObject } from "./ObjectCheck";
export { CHECK_TOUCH } from "./ObjectCheck";
import { BLUE, type Draw, GREEN_D, GREY, INK, PAPER, PAPER_D, SKY, YELLOW, YELLOW_D, YELLOW_L, beat, d, ease, none, o, reach } from "./objectStyle";
import { Own } from "./ownIds";
import { ChatObject } from "./ObjectChat";
import { BriefcaseObject } from "./ObjectBriefcase";
import { ShieldObject } from "./ObjectShield";
import { CrossObject } from "./ObjectCross";

/**
 * The six objects our videos use most: check, euro, shield, chat, cross, briefcase. Each one plays a small story
 * in four beats: it assembles, winds up, does the thing it means, then stays alive with quiet secondary motion.
 */

/**
 * Euro: two banknotes fan up, two coin stacks grow coin by coin, then a big two-metal coin sinks in, turning on
 * its edge (ribbed rim, both faces), and slows until the € faces us. It keeps swaying a little so the rim always
 * shows, a glint crosses it and small sparks twinkle.
 */
const COPPER = "#D07F4A";
const COPPER_D = "#A0562A";
const EuroObject: Draw = ({ t }) => {
  const LAND = 46;
  const stack = (cx: number, count: number, start: number, seed: number) =>
    Array.from({ length: count }, (_, i) => {
      const p = soft(t, start + i * 3.4, start + 20 + i * 3.4);
      const x = cx + Math.sin(i * 2.3 + seed) * 2.5;
      const y = 169 - i * 11 - (1 - p) * 54;
      const isCopper = (i + seed) % 3 === 1;
      return (
        <g key={i} opacity={soft(p, 0, 0.5)}>
          <path d={`M${x - 29} ${y} v11 a29 9 0 0 0 58 0 v-11 Z`} fill={isCopper ? COPPER_D : YELLOW_D} {...o} strokeWidth={4} />
          {[-24, -18, -11, -4, 4, 11, 18, 24].map((k) => (
            <path key={k} d={`M${x + k} ${y + 2 + Math.sqrt(1 - (k / 29) ** 2) * 9} v6.5`} stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
          ))}
          <ellipse cx={x} cy={y} rx="29" ry="9" fill={isCopper ? COPPER : YELLOW} {...o} strokeWidth={4} />
          <ellipse cx={x} cy={y} rx="20" ry="5.6" fill={isCopper ? COPPER : PAPER_D} stroke={isCopper ? COPPER_D : YELLOW_D} strokeWidth="2" />
          <path d={`M${x - 22} ${y - 2} q6 -4 16 -4.6`} fill="none" stroke={isCopper ? "#F0B48C" : YELLOW_L} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    });
  const note = (start: number, angle: number, dx: number, fill: string, shade: string, light: string) => {
    const p = soft(t, start, start + 30);
    return (
      <g transform={`translate(${100 + dx * p} ${120 - 58 * p}) rotate(${angle * p + Math.sin(t / 24 + dx) * 1.4})`} opacity={soft(t, start, start + 14)}>
        <rect x="-58" y="-31" width="116" height="62" rx="5" fill={fill} {...o} strokeWidth={4} />
        <path d="M34 -29 H52 Q56 -29 56 -25 V25 Q56 29 52 29 H34 Z" fill={shade} {...none} />
        <rect x="-52" y="-25" width="104" height="50" rx="2" fill="none" stroke={light} strokeWidth="1.8" />
        {/* arch, the window every euro note carries, and fine wave lines */}
        <path d="M-10 21 V-3 Q-10 -17 4 -17 Q18 -17 18 -3 V21 M-4 21 V-2 Q-4 -11 4 -11 Q12 -11 12 -2 V21" fill="none" stroke={shade} strokeWidth="3" />
        <path d="M-14 21 H22" stroke={shade} strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M-48 ${2 + i * 5} q8 -5 16 0 t16 0`} fill="none" stroke={light} strokeWidth="1.5" />
        ))}
        <rect x="38" y="-29" width="8" height="58" fill={YELLOW_L} stroke={INK} strokeWidth="1.6" />
        {[-20, -8, 4, 16].map((k) => (
          <path key={k} d={`M42 ${k - 3} l2.6 3 l-2.6 3 l-2.6 -3 Z`} fill={YELLOW_D} />
        ))}
        <path d="M-30 -19 a6.5 6.5 0 1 0 0 11 M-45 -15.4 h11 M-45 -11.6 h10" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  };
  const R = 53;
  const drop = reach(t, [16, LAND], [-84, 0]);
  const turn = (1 - soft(t, 10, 92)) * Math.PI * 3 + Math.sin((t - 80) / 30) * 0.3 * soft(t, 80, 120);
  const wide = Math.cos(turn);
  const isFront = wide >= 0;
  const sx = Math.max(0.03, Math.abs(wide));
  const rim = 7.5 * Math.abs(Math.sin(turn)) + 1.5; // half of the coin's thickness as we see it
  const facing = Math.sin(turn) * wide;
  // which side of the edge we see; when the coin looks straight at us it passes over from one to the other
  const side = Math.abs(wide) > 0.5 ? Math.min(1, Math.max(-1, facing / 0.3)) : facing >= 0 ? 1 : -1;
  const glint = beat(t, 90, 110, 40);
  const star = (r: number) => Array.from({ length: 10 }, (_, i) => `${(Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r)).toFixed(2)},${(-Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r)).toFixed(2)}`).join(" ");
  return (
    <>
      {note(0, -17, -24, "#8DB7F5", BLUE, SKY)}
      {note(5, 13, 27, "#8FD3A8", GREEN_D, "#D5F0DF")}
      <path d="M4 186 H196" {...o} />
      {stack(37, 6, 4, 0)}
      {stack(165, 4, 10, 1)}
      {/* dust breathed out where the coin lands */}
      {[-1, 1].map((s) =>
        [0, 1, 2].map((i) => {
          const life = (t - LAND + 6) / 48;
          const p = ease(life, 0, 1);
          return life > 0 && life < 1 ? <circle key={`${s}${i}`} cx={101 + s * (26 + p * (18 + i * 13))} cy={180 - p * i * 6} r={(8 - i * 1.6) * (1 - p * 0.4)} fill={PAPER} {...d} opacity={puff(life, 0.3)} /> : null;
        }),
      )}
      <g transform={`translate(101 ${184 - R + drop})`} opacity={soft(t, 16, 30)}>
        {/* rim: far face, the ribbed edge between the faces, near face */}
        <ellipse cx={-side * rim} rx={R * sx} ry={R} fill={YELLOW_D} {...o} />
        <rect x={-rim} y={-R} width={rim * 2} height={R * 2} fill={YELLOW_D} {...none} />
        <path d={`M${-rim} ${-R} H${rim} M${-rim} ${R} H${rim}`} {...o} />
        {sx < 0.75 &&
          Array.from({ length: 19 }, (_, i) => {
            const a = -Math.PI / 2 + ((i + 0.5) / 19) * Math.PI;
            const ex = -side * Math.cos(a) * R * sx;
            const ey = Math.sin(a) * R;
            return Math.floor(i / 3) % 2 === 0 ? <path key={i} d={`M${ex - rim * 0.8} ${ey} h${rim * 1.6}`} stroke={INK} strokeWidth="1.8" opacity="0.6" /> : null;
          })}
        <g transform={`translate(${side * rim} 0) scale(${sx} 1)`}>
          <circle r={R} fill={YELLOW} {...o} vectorEffect="non-scaling-stroke" />
          <path d={`M0 ${-R + 3} A${R - 3} ${R - 3} 0 0 1 0 ${R - 3} A${R + 8} ${R + 8} 0 0 0 0 ${-R + 3} Z`} fill={YELLOW_D} {...none} opacity="0.55" />
          <circle r={R - 5} fill="none" stroke={YELLOW_D} strokeWidth="2" />
          {/* twelve stars round the gold ring */}
          {Array.from({ length: 12 }, (_, i) => (
            <polygon key={i} points={star(4.4)} fill={INK} transform={`translate(${Math.sin((i / 12) * Math.PI * 2) * 42.5} ${-Math.cos((i / 12) * Math.PI * 2) * 42.5})`} />
          ))}
          <circle r="35" fill={PAPER_D} {...o} strokeWidth={3.5} />
          <path d="M8 -32 A33 33 0 0 1 8 32 A44 44 0 0 0 8 -32 Z" fill="#B9C2D2" {...none} />
          <path d="M-27 -10 Q-22 -25 -7 -29" fill="none" stroke={PAPER} strokeWidth="4.5" strokeLinecap="round" />
          {isFront ? (
            <path d="M17 -15 A20 20 0 1 0 17 15 M-24 -5.5 H7 M-24 5.5 H4" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <>
              {[-15, -9, -3, 3, 9, 15].map((k) => (
                <path key={k} d={`M${k} -24 V24`} stroke={GREY} strokeWidth="2.4" strokeLinecap="round" />
              ))}
              <polygon points={star(17)} fill={YELLOW} {...d} />
            </>
          )}
          <Own.clipPath id="core-coin">
            <circle r={R - 3} />
          </Own.clipPath>
          {glint > 0 && <Own.path d={`M${-90 + glint * 190} -60 h15 l-32 120 h-15 Z`} fill={PAPER} opacity="0.6" clipPath="url(#core-coin)" />}
        </g>
      </g>
      {/* twinkles, one after another */}
      {[
        [146, 84, 0],
        [28, 88, 24],
        [168, 122, 48],
      ].map(([x, y, at]) => {
        const p = swell(beat(t, 84 + at, 90, 42));
        return p > 0.02 ? <path key={x} d="M0 -11 Q1.6 -1.6 11 0 Q1.6 1.6 0 11 Q-1.6 1.6 -11 0 Q-1.6 -1.6 0 -11 Z" fill={PAPER} {...d} strokeWidth={2.4} transform={`translate(${x} ${y}) rotate(${p * 40}) scale(${p})`} /> : null;
      })}
    </>
  );
};

export const CORE_OBJECTS: Record<string, Draw> = {
  check: CheckObject,
  euro: EuroObject,
  shield: ShieldObject,
  chat: ChatObject,
  cross: CrossObject,
  briefcase: BriefcaseObject,
};
