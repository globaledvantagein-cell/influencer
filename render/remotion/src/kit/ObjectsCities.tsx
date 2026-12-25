import { blend, lamp, roundOf, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, ease, none, o, reach } from "./objectStyle";

/**
 * German cities, each known by its landmark: the buildings go up piece by piece, then the city moves (a train on
 * its viaduct, a crane loading a ship, a plane over the towers). Named after the city, lower case, in English.
 */
const NAVY = "#16264A";
const STONE = "#EAD9B8";
const STONE_D = "#CDB588";
const STONE_L = "#FBF1DC";
const BRICK = "#C8553D";
const BRICK_D = "#9E3C28";
const COPPER_GREEN = "#6FB59A";
const COPPER_GREEN_D = "#4A8F76";
const STEEL = "#C3CBD8";

const Cloud = ({ t, x, y, s, speed = 0.1 }: { t: number; x: number; y: number; s: number; speed?: number }) => (
  <g transform={`translate(${x + Math.sin((t * speed) / 6) * 9} ${y}) scale(${s * soft(t, 0, 26)})`}>
    <path d="M-20 8 Q-28 8 -27 0 Q-26 -7 -18 -6 Q-15 -16 -4 -14 Q6 -20 12 -9 Q22 -11 24 -2 Q25 8 16 8 Z" fill={PAPER} {...d} strokeWidth={3 / s} />
    <path d="M-15 4 H12" stroke={PAPER_D} strokeWidth="3.4" strokeLinecap="round" />
  </g>
);
const Bird = ({ t, x, y, s = 1 }: { t: number; x: number; y: number; s?: number }) => {
  const f = Math.sin(t / 6 + x) * 3;
  return <path d={`M${x - 7 * s} ${y - f * s} Q${x - 3 * s} ${y - 3 * s} ${x} ${y} Q${x + 3 * s} ${y - 3 * s} ${x + 7 * s} ${y - f * s}`} fill="none" {...d} strokeWidth={2.4} />;
};
/** A river strip along the bottom with two rows of running waves. */
const River = ({ t, y = 160, h = 26 }: { t: number; y?: number; h?: number }) => (
  <>
    <rect x="4" y={y} width="192" height={h} rx="4" fill={BLUE} {...o} strokeWidth={4} />
    <clipPath id={`city-river-${y}`}>
      <rect x="6" y={y + 2} width="188" height={h - 4} rx="3" />
    </clipPath>
    <g clipPath={`url(#city-river-${y})`} fill="none" strokeLinecap="round">
      {[0, 1].map((r) => (
        <path key={r} d={`M${-30 + ((t * (r ? -0.35 : 0.5)) % 26)} ${y + 9 + r * 9} ${"q6.5 -5 13 0 t13 0 ".repeat(9)}`} stroke={r ? BLUE_D : BLUE_L} strokeWidth="2.6" />
      ))}
    </g>
  </>
);

/**
 * Berlin: the Brandenburg Gate. Six columns rise one by one, the attic sinks onto them, the chariot with its four horses
 * lands softly on top; the television tower grows behind with its beacon glowing and a red-and-yellow S-Bahn passes.
 */
const BerlinObject: Draw = ({ t }) => {
  const tower = soft(t, 0, 34);
  const roof = soft(t, 24, 48);
  const horses = soft(t, 36, 60);
  const rail = ((Math.max(0, t - 30) * 1.4) % 330) - 150;
  return (
    <>
      <Cloud t={t} x={36} y={38} s={0.9} />
      <Cloud t={t + 40} x={128} y={24} s={0.65} />
      <Bird t={t} x={62 + Math.sin(t / 30) * 6} y={20} />
      <Bird t={t + 5} x={78 + Math.sin(t / 30) * 6} y={28} s={0.8} />
      {/* television tower */}
      {/* it comes out of the ground: below it stand the words of the scene */}
      <clipPath id="city-ground">
        <rect x="140" y="-10" width="56" height="197" />
      </clipPath>
      <g clipPath="url(#city-ground)">
        <g transform={`translate(0 ${(1 - tower) * 120})`} opacity={Math.min(1, tower * 3)}>
          <path d="M167 34 V6" {...o} strokeWidth={6} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M167 ${31 - i * 8} v-4`} stroke={i % 2 ? PAPER : RED} strokeWidth="2.6" />
          ))}
          <path d="M163 60 H171 L177 185 H157 Z" fill={PAPER} {...o} strokeWidth={4} />
          <path d="M168.6 62 H169.6 L175 183 H168 Z" fill={PAPER_D} {...none} />
          <circle cx="167" cy="47" r="15" fill={STEEL} {...o} strokeWidth={4} />
          <path d="M172 34.5 A13.4 13.4 0 0 1 172 59.5 Q178 47 172 34.5 Z" fill={GREY} {...none} />
          <path d="M153.5 44 H180.5 M153.5 51 H180.5" stroke={INK} strokeWidth="1.8" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={157.5 + i * 4.8} cy="47.5" r="1.4" fill={blend(lamp(t + i * 18, 54), NAVY, YELLOW)} />
          ))}
          <path d="M157 40 Q160 36 164 35.4" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="167" cy="5" r="3.6" fill={RED} stroke={INK} strokeWidth="1.6" opacity={lamp(t, 52)} />
        </g>
      </g>
      {/* S-Bahn on the line behind the gate */}
      <path d="M4 150 H196" {...o} strokeWidth={6} />
      <clipPath id="city-rail">
        <rect x="6" y="116" width="188" height="36" />
      </clipPath>
      <g clipPath="url(#city-rail)">
        <g transform={`translate(${rail} 0)`}>
          {[0, 1].map((c) => (
            <g key={c} transform={`translate(${c * 66} 0)`}>
              <rect x="0" y="122" width="63" height="25" rx="4" fill={YELLOW} {...d} />
              <rect x="1.5" y="138" width="60" height="7.5" fill={RED} />
              {[5, 19, 33, 47].map((x) => (
                <rect key={x} x={x} y="126.5" width="10.5" height="9" rx="1.4" fill={NAVY} stroke={INK} strokeWidth="1.2" />
              ))}
              <path d="M17.2 124 V146 M45.2 124 V146" stroke={INK} strokeWidth="1.2" />
            </g>
          ))}
        </g>
      </g>
      {/* the gate; the clip keeps its parts from showing below the ground while they rise */}
      <clipPath id="city-gate">
        <rect x="0" y="-40" width="200" height="213" />
      </clipPath>
      <g opacity={ease(t, 2, 14)} clipPath="url(#city-gate)">
        {/* side lodges */}
        {[8, 128].map((x, i) => (
          <g key={x} transform={`translate(0 ${(1 - soft(t, 4 + i * 4, 30 + i * 4)) * 50})`}>
            <path d={`M${x} 126 L${x + 13} 117 L${x + 26} 126 Z`} fill={STONE_L} {...d} />
            <rect x={x + 1} y="126" width="24" height="46" fill={STONE} {...d} />
            {[5, 11, 17].map((k) => (
              <path key={k} d={`M${x + 1 + k} 129 V170`} stroke={STONE_D} strokeWidth="2.6" />
            ))}
          </g>
        ))}
        {/* passages in shade, six columns with flutes, base and capital */}
        <rect x="32" y="92" width="98" height="80" fill="#8E7850" {...none} opacity={ease(t, 20, 38) * 0.55} />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const p = soft(t, 4 + i * 2.6, 27 + i * 2.6);
          const x = 32 + i * 17;
          return (
            <g key={i} transform={`translate(0 172) scale(1 ${Math.max(0.01, p)}) translate(0 -172)`}>
              <rect x={x} y="93" width="11.5" height="76" fill={STONE} {...d} />
              <path d={`M${x + 9} 95 V168`} stroke={STONE_D} strokeWidth="3" />
              <path d={`M${x + 3.4} 97 V166`} stroke={STONE_L} strokeWidth="1.8" />
              <path d={`M${x + 6} 97 V166`} stroke={STONE_D} strokeWidth="1" />
              <path d={`M${x - 2} 169 H${x + 13.5} M${x - 1.6} 94 H${x + 13}`} stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
              <path d={`M${x - 1.6} 169 H${x + 13} M${x - 1} 94 H${x + 12.6}`} stroke={STONE_L} strokeWidth="1.8" strokeLinecap="round" />
            </g>
          );
        })}
        {/* entablature, frieze, attic steps */}
        <g transform={`translate(0 ${(1 - roof) * -50})`} opacity={Math.min(1, roof * 3)}>
          <rect x="27" y="78" width="108" height="14" rx="1" fill={STONE} {...o} strokeWidth={4} />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={`M${33 + i * 8.7} 81.5 v7`} stroke={STONE_D} strokeWidth="3" />
          ))}
          <path d="M23 78 H139" {...o} strokeWidth={7} />
          <path d="M24 77.4 H138" stroke={STONE_L} strokeWidth="2.4" />
          <path d="M42 75 V66 H51 V59 H111 V66 H120 V75 Z" fill={STONE} {...d} />
          <path d="M108 61 V73.5 H118.5 V67.5 H110 V61 Z" fill={STONE_D} {...none} />
          <path d="M57 67.5 H105" stroke={STONE_D} strokeWidth="3.4" strokeLinecap="round" />
        </g>
        {/* quadriga */}
        <g transform={`translate(81 57) translate(0 ${(1 - horses) * -36})`} opacity={Math.min(1, horses * 3)}>
          {[-19, -10, 5, 14].map((x, i) => (
            <g key={x} transform={`translate(${x} ${Math.sin(t / 10 + i * 0.8) * 0.7 - 0.7})`}>
              <path d="M0 0 V-9 Q-1 -14 2 -16 L3 -20 L6 -16.5 L5.5 -11 Q8 -7 7 0 Z" fill={COPPER_GREEN} {...d} strokeWidth={2.2} />
              <path d="M5 -9 Q6.4 -6 6 -1" stroke={COPPER_GREEN_D} strokeWidth="1.8" fill="none" />
            </g>
          ))}
          <path d="M-7 -7 H7 L5 0 H-5 Z" fill={COPPER_GREEN_D} {...d} strokeWidth={2.2} />
          <path d="M-3.6 -7 Q-4.6 -17 0 -19 Q4.6 -17 3.6 -7 Z" fill={COPPER_GREEN} {...d} strokeWidth={2.2} />
          <circle cx="0" cy="-21.5" r="2.8" fill={COPPER_GREEN} {...d} strokeWidth={2} />
          <path d="M-3 -15 Q-11 -22 -12 -13 M3 -15 Q9 -19 10 -13" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M8 -4 V-29" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="8" cy="-30" r="3.4" fill="none" stroke={YELLOW} strokeWidth="2" />
        </g>
      </g>
      {/* square: steps and paving */}
      <path d="M12 172 H150 L156 179 H6 Z" fill={STONE_L} {...d} />
      <path d="M4 186 H196" {...o} />
      {[20, 58, 100, 138, 172].map((x) => (
        <path key={x} d={`M${x} 182.4 h12`} stroke={GREY} strokeWidth="2" strokeLinecap="round" />
      ))}
      {/* trees at the edge */}
      {[180, 191].map((x, i) => (
        <g key={x} transform={`rotate(${Math.sin(t / 13 + i) * 2} ${x} 184)`}>
          <path d={`M${x} 184 V170`} {...d} strokeWidth={4} />
          <path d={`M${x} ${150 + i * 5} Q${x + 10} ${156 + i * 5} ${x + 7} 171 Q${x} 175 ${x - 7} 171 Q${x - 10} ${156 + i * 5} ${x} ${150 + i * 5} Z`} fill={i ? GREEN_D : GREEN} {...d} />
        </g>
      ))}
    </>
  );
};

/**
 * Munich: the Frauenkirche. Two brick towers climb side by side and their green onion domes swell into place, the
 * clock hands turn, the Alps stand behind in clear air, and a blue tram glides past.
 */
const MunichObject: Draw = ({ t }) => {
  const alps = soft(t, 0, 30);
  const ride = Math.max(0, t - 28);
  const tram = 214 - ((ride * 1.15) % 300);
  const tower = (x: number, at: number) => {
    const p = soft(t, at, at + 34);
    const dome = soft(t, at + 22, at + 46);
    return (
      <g key={x}>
        <g transform={`translate(0 ${(1 - p) * 120})`}>
          <rect x={x} y="64" width="32" height="102" fill={BRICK} {...o} strokeWidth={4} />
          <rect x={x + 23} y="66" width="7" height="98" fill={BRICK_D} {...none} />
          {/* brick courses, string courses, tall windows */}
          {[74, 90, 118, 134, 150].map((y, i) => (
            <path key={y} d={`M${x + 4 + (i % 2) * 5} ${y} h5 M${x + 15 - (i % 2) * 3} ${y + 5} h5`} stroke={BRICK_D} strokeWidth="1.8" strokeLinecap="round" />
          ))}
          {[82, 128].map((y) => (
            <g key={y}>
              <path d={`M${x} ${y + 26} H${x + 32}`} stroke={INK} strokeWidth="5" />
              <path d={`M${x + 1} ${y + 26} H${x + 31}`} stroke={STONE_L} strokeWidth="1.8" />
            </g>
          ))}
          {[8, 18].map((k) => (
            <g key={k}>
              <path d={`M${x + k} 149 V120 Q${x + k + 3} 114 ${x + k + 6} 120 V149 Z`} fill={NAVY} {...d} strokeWidth={2} />
              <path d={`M${x + k + 3} 118 V149`} stroke={YELLOW} strokeWidth="1.6" opacity={soft(t, at + 34, at + 52)} />
            </g>
          ))}
          {/* clock */}
          <circle cx={x + 16} cy="90" r="10.5" fill={PAPER} {...d} />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d={`M${x + 16} 82 v2.4`} stroke={INK} strokeWidth="1.8" transform={`rotate(${a} ${x + 16} 90)`} />
          ))}
          <path d={`M${x + 16} 90 V83.6`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${t * 2.4} ${x + 16} 90)`} />
          <path d={`M${x + 16} 90 H${x + 20.4}`} stroke={RED} strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${t * 0.2} ${x + 16} 90)`} />
        </g>
        {/* drum, onion dome with its ribs, lantern and ball */}
        <g transform={`translate(${x + 16} 64) scale(${dome})`} opacity={Math.min(1, dome * 10)}>
          <path d="M-13 0 V-8 H13 V0 Z" fill={BRICK} {...d} />
          <path d="M-15 -8 Q-21 -22 -10 -31 Q-4 -36 0 -42 Q4 -36 10 -31 Q21 -22 15 -8 Z" fill={COPPER_GREEN} {...o} strokeWidth={4} />
          <path d="M6 -33 Q18.6 -24 13.6 -10 H6 Q12 -22 6 -33 Z" fill={COPPER_GREEN_D} {...none} />
          <path d="M-6 -10 Q-10 -22 -3 -34 M3 -10 Q5 -24 1 -36" fill="none" stroke={COPPER_GREEN_D} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-13 -14 Q-14 -22 -9 -26" fill="none" stroke="#A9DBC8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M0 -42 V-51" {...d} />
          <circle cx="0" cy="-48" r="3" fill={YELLOW} {...d} strokeWidth={2} />
        </g>
      </g>
    );
  };
  return (
    <>
      {/* the Alps */}
      <g transform={`translate(0 ${(1 - alps) * 40})`} opacity={alps}>
        <path d="M4 150 L30 96 L46 116 L76 72 L104 108 L128 98 L152 114 L170 92 L196 150 Z" fill="#A9C4F5" {...d} />
        <path d="M30 96 L46 116 L52 107 L58 150 H40 Z M76 72 L104 108 L98 150 L84 112 Z M128 98 L152 114 L148 150 L134 112 Z M170 92 L196 150 H178 Z" fill="#7FA3E4" {...none} />
        <path d="M30 96 L21 114 L28 110 L33 116 L38 106 Z M76 72 L63 91 L71 88 L78 96 L83 87 L89 89 Z M170 92 L163 101 L170 100 L175 105 Z" fill={PAPER} {...d} strokeWidth={2} />
      </g>
      <Cloud t={t} x={24} y={52} s={0.75} />
      <Cloud t={t + 60} x={172} y={42} s={0.85} />
      <Bird t={t} x={96 + Math.sin(t / 26) * 8} y={22} />
      {/* nave with its steep roof */}
      <g transform={`translate(0 ${(1 - soft(t, 4, 34)) * 70})`} opacity={ease(t, 4, 18)}>
        <path d="M92 118 L104 88 H176 L186 118 Z" fill="#D9694F" {...o} strokeWidth={4} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${103 - i * 3} ${96 + i * 8} H${179 + i * 2.4}`} stroke={BRICK_D} strokeWidth="2.2" strokeDasharray="6 4" />
        ))}
        <rect x="94" y="118" width="90" height="48" fill={BRICK} {...o} strokeWidth={4} />
        <path d="M170 120 H182 V164 H170 Z" fill={BRICK_D} {...none} />
        {[104, 124, 144, 164].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 158 V134 Q${x + 5} 124 ${x + 10} 134 V158 Z`} fill={blend(soft(t, 34 + i * 6, 52 + i * 6), NAVY, YELLOW)} {...d} strokeWidth={2.4} />
            <path d={`M${x + 5} 130 V158 M${x} 145 h10`} stroke={INK} strokeWidth="1.6" />
          </g>
        ))}
      </g>
      <clipPath id="city-munich">
        <rect x="0" y="-40" width="200" height="206" />
      </clipPath>
      <g clipPath="url(#city-munich)">
        {tower(18, 2)}
        {tower(56, 9)}
      </g>
      {/* portal between the towers */}
      <g opacity={ease(t, 24, 42)}>
        <path d="M44 166 V146 Q53 134 62 146 V166 Z" fill={STONE_L} {...d} />
        <path d="M48 166 V149 Q53 141 58 149 V166 Z" fill="#6B4127" {...d} strokeWidth={2.4} />
        <path d="M53 146 V166" stroke={INK} strokeWidth="1.6" />
      </g>
      {/* street, overhead wire, tram */}
      <rect x="4" y="166" width="192" height="20" fill="#7C8594" {...none} />
      <path d="M8 174 H192" stroke={STEEL} strokeWidth="2" />
      <path d="M4 166 H196" {...o} />
      <path d="M4 143 H196" stroke={INK} strokeWidth="1.6" />
      <clipPath id="city-tram">
        <rect x="4" y="138" width="192" height="50" />
      </clipPath>
      <g clipPath="url(#city-tram)">
        <g transform={`translate(${tram} 0)`}>
          <path d="M34 156 L42 149.5 L34 143" fill="none" {...d} strokeWidth={2.4} />
          <rect x="0" y="154" width="82" height="26" rx="7" fill={BLUE} {...o} strokeWidth={4} />
          <path d="M3 172 H79" stroke={PAPER} strokeWidth="4" />
          <path d="M6 158.6 H60" stroke={BLUE_L} strokeWidth="2" strokeLinecap="round" />
          <path d="M3 168 V163 Q3 160 8 160 H16 V168 Z" fill={SKY} {...d} strokeWidth={2.2} />
          {[20, 34, 48, 62].map((x) => (
            <rect key={x} x={x} y="160" width="11" height="8" rx="1.4" fill={SKY} {...d} strokeWidth={2.2} />
          ))}
          <circle cx="3.5" cy="175.5" r="2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
          {[16, 30, 54, 68].map((x) => (
            <g key={x} transform={`translate(${x} 181) rotate(${-t * 16})`}>
              <circle r="4.4" fill={GREY} {...d} strokeWidth={2.4} />
              <path d="M-2.6 0 H2.6" stroke={INK} strokeWidth="1.4" />
            </g>
          ))}
        </g>
      </g>
      <path d="M4 186.5 H196" {...o} />
    </>
  );
};

/**
 * Hamburg: the harbour. The Elbphilharmonie's glass wave settles on its brick warehouse and catches the light pane by
 * pane; a gantry crane picks a container off the quay and sets it on a ship that rides the swell, gulls overhead.
 */
const HamburgObject: Draw = ({ t }) => {
  const base = soft(t, 0, 26);
  const glass = soft(t, 12, 40);
  // the crane's round, in ticks: 8 to grip, up, across, down onto the deck cargo, 8 to let go, and back
  const LOOP = 210;
  const START = 36;
  const c = Math.max(0, t - START) % LOOP;
  const trolley = reach(c, [0, 30, 84, 130, 182], [0, 0, 1, 1, 0]);
  const drop = reach(c, [0, 8, 40, 72, 106, 114, 146, 172, 206], [1, 1, 0, 0, 1, 1, 0, 0, 1]);
  const [isLifted, isLoaded] = [c > 8 && c < 110, c >= 110];
  const waiting = t < START + 8 ? soft(t, 14, 32) : soft(c, 0, 8);
  const swell = Math.sin(t / 14) * 1.8;
  const roll = Math.sin(t / 17) * 0.8;
  const hx = 122 + trolley * 40;
  const hy = 82 + drop * (trolley > 0.5 ? 41 + swell : 55);
  const boxes = [RED, YELLOW, BLUE_L, GREEN];
  return (
    <>
      <Cloud t={t} x={128} y={26} s={0.85} />
      <Bird t={t} x={108 + Math.sin(t / 24) * 10} y={48 + Math.sin(t / 15) * 3} />
      <Bird t={t + 7} x={90 + Math.sin(t / 20 + 1) * 9} y={34} s={0.8} />
      {/* concert hall: brick warehouse */}
      {/* it comes up from behind the water */}
      <clipPath id="city-hall">
        <rect x="-30" y="-60" width="260" height="236" />
      </clipPath>
      <g clipPath="url(#city-hall)">
        <g transform={`translate(0 ${(1 - base) * 60})`} opacity={Math.min(1, base * 3)}>
          <path d="M8 98 H92 V160 H8 Z" fill={BRICK} {...o} strokeWidth={4} />
          <path d="M78 100 H90 V158 H78 Z" fill={BRICK_D} {...none} />
          {Array.from({ length: 4 }, (_, r) =>
            Array.from({ length: 7 }, (_, k) => <rect key={`${r}${k}`} x={14 + k * 10.6} y={105 + r * 13} width="4.4" height="6" fill={blend(soft(Math.cos(Math.PI * 2 * (t / 150 - ((r * 3 + k) % 5) / 5)), 0.2, 1), NAVY, YELLOW)} />),
          )}
          <path d="M12 118 h12 M30 131 h14 M52 118 h10 M56 144 h14" stroke={BRICK_D} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 97 H92" {...o} strokeWidth={6} />
          <path d="M10 97 H90" stroke={PAPER} strokeWidth="2.2" />
        </g>
      </g>
      {/* its glass wave */}
      <g transform={`translate(0 ${(1 - glass) * -50})`} opacity={Math.min(1, glass * 3)}>
        <path d="M8 93 V40 Q20 58 33 45 Q46 30 57 46 Q72 62 92 30 V93 Z" fill={SKY} {...o} strokeWidth={4} />
        <path d="M78 47 Q86 42 90 35 V91 H78 Z" fill="#A9C4F5" {...none} />
        <clipPath id="city-glass">
          <path d="M10 91 V46 Q21 61 34 48 Q46 34 56 49 Q72 65 90 36 V91 Z" />
        </clipPath>
        <g clipPath="url(#city-glass)">
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 10 }, (_, k) => {
              const shine = Math.sin(t / 15 - k * 0.7 - r * 0.4);
              return <rect key={`${r}${k}`} x={10 + k * 8.2} y={42 + r * 10} width="6" height="7.6" rx="1.2" fill={blend(soft(shine, 0.3, 1), (k * 7 + r * 3) % 6 === 0 ? YELLOW : BLUE_L, PAPER)} opacity={0.75 + 0.25 * soft(shine, 0.3, 1)} />;
            }),
          )}
        </g>
        <path d="M8 40 Q20 58 33 45 Q46 30 57 46 Q72 62 92 30" fill="none" {...o} strokeWidth={5.4} />
        <path d="M10 43 Q21 58 33 46 Q46 32 56 46 Q72 62 90 34" fill="none" stroke={PAPER} strokeWidth="1.8" />
      </g>
      {/* gantry crane */}
      {/* it comes up from behind the water */}
      <clipPath id="city-dock">
        <rect x="-30" y="-60" width="260" height="236" />
      </clipPath>
      <g clipPath="url(#city-dock)">
        <g transform={`translate(0 ${(1 - soft(t, 4, 34)) * 90})`} opacity={ease(t, 6, 22)}>
          <path d="M112 160 L118 74 M142 160 L136 74 M114.6 122 H139.4 M116 104 L139 122 M138 104 L115 122" fill="none" {...o} strokeWidth={6.4} />
          <path d="M112 160 L118 74 M142 160 L136 74 M114.6 122 H139.4" fill="none" stroke={RED} strokeWidth="2.6" />
          <path d="M127 56 L108 74 M127 56 L192 73 M127 56 V74" fill="none" {...d} strokeWidth={2.4} />
          <path d="M102 74 H194" {...o} strokeWidth={10} />
          <path d="M103 74 H193" stroke={RED} strokeWidth="5" />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${106 + i * 9} 71.6 l4 4.8`} stroke={RED_D} strokeWidth="1.8" />
          ))}
          <rect x="100" y="65" width="13" height="12" rx="2" fill={GREY} {...d} strokeWidth={2.4} />
          <circle cx="127" cy="55" r="3" fill={blend(lamp(t, 50), YELLOW_D, YELLOW)} stroke={INK} strokeWidth="1.8" />
          {/* trolley, cab, cables, spreader, container */}
          <rect x={hx - 9} y="77" width="18" height="6" rx="2" fill={YELLOW} {...d} strokeWidth={2.4} />
          <path d={`M${hx - 6} 83 L${hx - 7} ${hy} M${hx + 6} 83 L${hx + 7} ${hy}`} stroke={INK} strokeWidth="1.8" />
          <rect x={hx - 13} y={hy - 1} width="26" height="4" rx="1.5" fill={YELLOW_D} {...d} strokeWidth={2} />
          {isLifted && (
            <g transform={`translate(${hx} ${hy + 3})`}>
              <rect x="-14" y="0" width="28" height="13" rx="1" fill={GREEN} {...d} strokeWidth={2.6} />
              {[-9, -4, 1, 6, 10].map((x) => (
                <path key={x} d={`M${x} 2 V11`} stroke={GREEN_D} strokeWidth="1.8" />
              ))}
            </g>
          )}
        </g>
      </g>
      {/* quay */}
      <path d="M4 158 H146 V170 H4 Z" fill={STEEL} {...o} strokeWidth={4} />
      <path d="M8 165.6 H143" stroke={GREY} strokeWidth="4" />
      {!isLifted && !isLoaded && (
        <g transform="translate(122 140)" opacity={waiting}>
          <rect x="-14" y="0" width="28" height="13" rx="1" fill={GREEN} {...d} strokeWidth={2.6} />
          {[-9, -4, 1, 6, 10].map((x) => (
            <path key={x} d={`M${x} 2 V11`} stroke={GREEN_D} strokeWidth="1.8" />
          ))}
        </g>
      )}
      <River t={t} y={166} h={21} />
      {/* ship */}
      <g transform={`translate(${(1 - soft(t, 4, 42)) * 60} ${swell}) rotate(${roll} 166 170)`} opacity={ease(t, 4, 20)}>
        {/* the container the crane has set down on the deck cargo */}
        {isLoaded && (
          <g transform="translate(162 126)" opacity={1 - soft(c, LOOP - 34, LOOP - 4)}>
            <rect x="-14" y="0" width="28" height="13" rx="1" fill={GREEN} {...d} strokeWidth={2.6} />
            {[-9, -4, 1, 6, 10].map((x) => (
              <path key={x} d={`M${x} 2 V11`} stroke={GREEN_D} strokeWidth="1.8" />
            ))}
          </g>
        )}
        {[0, 1].map((r) =>
          [0, 1].map((k) => (
            <g key={`${r}${k}`}>
              <rect x={147 + k * 15 + r * 0} y={149 - r * 10} width="14" height="9.4" fill={boxes[r * 2 + k]} {...d} strokeWidth={2.2} />
              <path d={`M${151 + k * 15} ${151 - r * 10} v5.6 M${156 + k * 15} ${151 - r * 10} v5.6`} stroke={INK} strokeWidth="1" opacity="0.5" />
            </g>
          )),
        )}
        <path d="M179 159 V136 H192 V159 Z" fill={PAPER} {...d} />
        <path d="M181.4 141 H190" stroke={NAVY} strokeWidth="4" />
        <path d="M183 136 V127 H189 V136" fill={RED} {...d} strokeWidth={2.4} />
        <path d="M138 158 H197 L193 176 H148 Z" fill={NAVY} {...o} strokeWidth={4} />
        <path d="M145 171 H194" stroke={RED} strokeWidth="4.6" />
        <circle cx="149" cy="163.6" r="1.8" fill={PAPER} />
      </g>
      <path d={`M134 ${178 + swell * 0.4} q6 -6 12 0 t12 0 t12 0 t12 0 t12 0`} fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
    </>
  );
};

/**
 * Cologne: the cathedral. Its two spires climb in stages with pinnacles and crockets, the rose window lights up pane
 * by pane, a red train crosses the three-arched Rhine bridge and a white river boat passes below.
 */
const CologneObject: Draw = ({ t }) => {
  const STONE_G = "#A7AFBD";
  const STONE_GD = "#7C8594";
  const STONE_GL = "#D5DAE3";
  const boat = ((Math.max(0, t - 20) * 0.55) % 260) - 40;
  const train = 220 - ((Math.max(0, t - 30) * 1.25) % 360);
  const spire = (cx: number, at: number) => {
    const p1 = soft(t, at, at + 28);
    const p2 = soft(t, at + 14, at + 40);
    return (
      <g key={cx}>
        <g transform={`translate(0 ${(1 - p2) * 60})`} opacity={Math.min(1, p2 * 4)}>
          <path d={`M${cx - 12} 66 L${cx - 1.4} 12 H${cx + 1.4} L${cx + 12} 66 Z`} fill={STONE_G} {...o} strokeWidth={4} />
          <path d={`M${cx + 1} 16 L${cx + 10} 64 H${cx + 4} Z`} fill={STONE_GD} {...none} />
          {[0, 1, 2, 3].map((i) => {
            const y = 58 - i * 11;
            const w = (y - 12) / 54;
            return (
              <g key={i}>
                <path d={`M${cx - 7 * w} ${y} L${cx} ${y - 9 * w - 1} L${cx + 7 * w} ${y}`} fill="none" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
                {[-1, 1].map((s) => (
                  <circle key={s} cx={cx + s * (12.4 * w + 0.6)} cy={y} r="1.8" fill={STONE_GL} stroke={INK} strokeWidth="1.3" />
                ))}
              </g>
            );
          })}
          <path d={`M${cx} 13 V4 M${cx - 3.4} 8 H${cx + 3.4}`} {...d} strokeWidth={2.4} />
          {[-14, 14].map((k) => (
            <path key={k} d={`M${cx + k - 3} 68 L${cx + k} 50 L${cx + k + 3} 68 Z`} fill={STONE_GL} {...d} strokeWidth={2.2} />
          ))}
        </g>
        <g transform={`translate(0 ${(1 - p1) * 90})`} opacity={Math.min(1, p1 * 4)}>
          <rect x={cx - 16} y="66" width="32" height="82" fill={STONE_G} {...o} strokeWidth={4} />
          <path d={`M${cx + 8} 68 H${cx + 14} V146 H${cx + 8} Z`} fill={STONE_GD} {...none} />
          <path d={`M${cx - 12} 70 V146`} stroke={STONE_GL} strokeWidth="2.4" />
          {[74, 106].map((y) => (
            <g key={y}>
              <path d={`M${cx - 9} ${y + 27} V${y + 9} L${cx} ${y} L${cx + 9} ${y + 9} V${y + 27} Z`} fill={NAVY} {...d} strokeWidth={2.4} />
              <path d={`M${cx - 3} ${y + 7} V${y + 27} M${cx + 3} ${y + 7} V${y + 27}`} stroke={STONE_GL} strokeWidth="1.7" />
              <path d={`M${cx - 6} ${y + 24} V${y + 12}`} stroke={YELLOW} strokeWidth="2" opacity={0.9 * soft(t, 48, 70)} />
            </g>
          ))}
          <path d={`M${cx - 17} 103.5 H${cx + 17}`} {...d} strokeWidth={3.4} />
        </g>
      </g>
    );
  };
  return (
    <>
      <Cloud t={t} x={24} y={36} s={0.7} />
      <Cloud t={t + 50} x={164} y={30} s={0.9} />
      <Bird t={t} x={134 + Math.sin(t / 22) * 8} y={56} />
      <Bird t={t + 9} x={148 + Math.sin(t / 22) * 8} y={64} s={0.8} />
      {/* choir and flying buttresses behind */}
      {/* the cathedral comes up from behind the bank */}
      <clipPath id="city-bank">
        <rect x="-30" y="-60" width="260" height="234" />
      </clipPath>
      <g clipPath="url(#city-bank)">
        <g transform={`translate(0 ${(1 - soft(t, 0, 28)) * 60})`} opacity={ease(t, 0, 14)}>
          <path d="M92 148 V104 L98 90 H124 L130 104 V148 Z" fill={STONE_GD} {...o} strokeWidth={4} />
          <path d="M111 90 V70" {...d} />
          <path d="M106 90 L111 72 L116 90 Z" fill={COPPER_GREEN} {...d} strokeWidth={2.4} />
          {[98, 110, 122].map((x) => (
            <path key={x} d={`M${x - 3} 142 V116 L${x} 110 L${x + 3} 116 V142 Z`} fill={blend(soft(t, 54, 76), NAVY, YELLOW)} {...d} strokeWidth={2} />
          ))}
        </g>
        {/* front between the towers: gable, rose window, portal */}
        <g transform={`translate(0 ${(1 - soft(t, 6, 34)) * 70})`} opacity={ease(t, 6, 20)}>
          <path d="M42 148 V92 L55 68 L68 92 V148 Z" fill={STONE_GL} {...o} strokeWidth={4} />
          <circle cx="55" cy="98" r="9.6" fill={NAVY} {...d} />
          {Array.from({ length: 8 }, (_, i) => (
            <circle key={i} cx={55 + Math.cos((i / 8) * Math.PI * 2) * 5.6} cy={98 + Math.sin((i / 8) * Math.PI * 2) * 5.6} r={2.1 * soft(t, 32 + i * 2.4, 46 + i * 2.4)} fill={roundOf([RED, YELLOW, BLUE_L, GREEN], i + t / 44)} />
          ))}
          <circle cx="55" cy="98" r="1.9" fill={YELLOW} />
          <path d="M46 148 V128 L55 114 L64 128 V148 Z" fill={STONE_G} {...d} strokeWidth={2.6} />
          <path d="M49.5 148 V131 L55 122 L60.5 131 V148 Z" fill="#6B4127" {...d} strokeWidth={2.2} />
          <path d="M55 124 V148" stroke={INK} strokeWidth="1.5" />
        </g>
        {spire(30, 4)}
        {spire(80, 10)}
      </g>
      {/* Rhine and bridge */}
      <path d="M4 146 H104 V162 H4 Z" fill={STONE_GL} {...d} />
      <River t={t} y={160} h={27} />
      {/* the bridge grows out of the river */}
      <clipPath id="city-pier">
        <rect x="-30" y="-60" width="260" height="247" />
      </clipPath>
      <g clipPath="url(#city-pier)">
        <g transform={`translate(0 ${(1 - soft(t, 10, 38)) * 50})`} opacity={ease(t, 10, 24)}>
          <clipPath id="city-bridge">
            <rect x="100" y="112" width="96" height="40" />
          </clipPath>
          {/* arches behind the train */}
          {[0, 1, 2].map((i) => {
            const x = 100 + i * 32;
            return (
              <g key={i}>
                <path d={`M${x} 146 Q${x + 16} 104 ${x + 32} 146`} fill="none" {...o} strokeWidth={6.4} />
                {[8, 16, 24].map((k) => (
                  <path key={k} d={`M${x + k} 146 V${146 - 21 * (1 - ((k - 16) / 16) ** 2)}`} stroke={INK} strokeWidth="1.7" />
                ))}
                <path d={`M${x} 146 Q${x + 16} 104 ${x + 32} 146`} fill="none" stroke={COPPER_GREEN} strokeWidth="2.6" />
              </g>
            );
          })}
          <g clipPath="url(#city-bridge)">
            <g transform={`translate(${train} 0)`}>
              <path d="M0 146 V141 Q3 133 12 133 H94 V146 Z" fill={RED} {...d} strokeWidth={2.6} />
              <path d="M5 138.4 Q8 135.6 13 135.6 V139 H5 Z" fill={SKY} stroke={INK} strokeWidth="1.2" />
              {Array.from({ length: 7 }, (_, i) => (
                <rect key={i} x={18 + i * 10.6} y="135.6" width="7.4" height="4.4" rx="1" fill={NAVY} />
              ))}
              <path d="M3 143 H93" stroke={PAPER} strokeWidth="1.8" />
            </g>
          </g>
          <path d="M98 149 H196" {...o} strokeWidth={8} />
          <path d="M99 149 H195" stroke={STONE_GL} strokeWidth="3" />
          {[100, 132, 164, 194].map((x) => (
            <g key={x}>
              <path d={`M${x - 4} 152 H${x + 4} L${x + 5} 174 H${x - 5} Z`} fill={STONE_G} {...d} strokeWidth={2.6} />
            </g>
          ))}
        </g>
      </g>
      {/* river boat, in front of the bridge piers */}
      <clipPath id="city-boat">
        <rect x="6" y="150" width="188" height="35" />
      </clipPath>
      <g clipPath="url(#city-boat)">
        <g transform={`translate(${boat} ${Math.sin(t / 15) * 0.9})`}>
          <path d="M8 170 V163 H42 L46 170 Z" fill={PAPER} {...d} strokeWidth={2.6} />
          {[12, 20, 28, 36].map((x) => (
            <rect key={x} x={x} y="165" width="5" height="3.4" fill={NAVY} />
          ))}
          <path d="M14 163 V156" {...d} strokeWidth={2} />
          <path d={`M14 156 q5 ${-2 + Math.sin(t / 10)} 9 0 v5 q-4 ${2 - Math.sin(t / 10)} -9 0 Z`} fill={RED} stroke={INK} strokeWidth="1.4" />
          <path d="M0 170 H54 L47 179 H7 Z" fill={BLUE_D} {...d} />
          <path d="M5 172.6 H50" stroke={PAPER} strokeWidth="1.8" />
          <path d="M-2 180 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0" fill="none" stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
};

/**
 * Frankfurt: the bank towers. They shoot up one after another, each with its own crown, windows switch on in waves,
 * lift lights run up the shafts, a plane crosses above and the old stone bridge stands in the Main.
 */
const FrankfurtObject: Draw = ({ t }) => {
  const fly = ((Math.max(0, t - 24) * 1.05) % 270) - 34;
  const windows = (x: number, y: number, cols: number, rows: number, gx: number, gy: number, w: number, h: number, seed: number, from: number) =>
    Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const at = from + (rows - r) * 1.8 + c;
        const turns = (t + r * 23 + c * 41 + seed * 7) / 96;
        const isLit = (n: number) => ((r * 5 + c * 3 + seed + n) % 4 ? 1 : 0);
        const [now, next, pass] = [isLit(Math.floor(turns)), isLit(Math.floor(turns) + 1), soft(turns % 1, 0.75, 1)];
        const light = soft(t, at, at + 16) * (now + (next - now) * pass);
        return <rect key={`${r}-${c}`} x={x + c * gx} y={y + r * gy} width={w} height={h} rx="0.6" fill={blend(light, NAVY, YELLOW)} opacity={0.85 + 0.15 * light} />;
      }),
    );
  const up = (at: number) => `translate(0 ${(1 - soft(t, at, at + 34)) * 150})`;
  const lift = (x: number, y0: number, y1: number, seed: number) => {
    const p = (Math.sin(t / 21 + seed) + 1) / 2;
    return <rect x={x} y={y0 + (y1 - y0) * p} width="3" height="6" rx="1" fill={PAPER} stroke={INK} strokeWidth="0.9" />;
  };
  return (
    <>
      <Cloud t={t} x={30} y={40} s={0.8} />
      <Cloud t={t + 70} x={176} y={56} s={0.6} />
      <clipPath id="city-towers">
        <rect x="0" y="-20" width="200" height="180" />
      </clipPath>
      <g clipPath="url(#city-towers)">
        {/* low blocks at the back */}
        <g transform={up(0)}>
          <rect x="8" y="112" width="30" height="50" fill="#A9C4F5" {...d} />
          <rect x="162" y="104" width="30" height="58" fill="#A9C4F5" {...d} />
          {windows(12, 117, 4, 5, 6.4, 8, 3.6, 4.4, 1, 18)}
          {windows(166, 109, 4, 6, 6.4, 8, 3.6, 4.4, 2, 18)}
        </g>
        {/* pencil tower with a pyramid */}
        <g transform={up(7)}>
          <path d="M129 58 L142 30 L155 58 Z" fill={RED_D} {...o} strokeWidth={4} />
          <path d="M142 33 L153 57 H142 Z" fill="#7E0F14" {...none} />
          <rect x="128" y="58" width="28" height="104" fill="#D98A74" {...o} strokeWidth={4} />
          <rect x="147" y="60" width="7" height="100" fill={BRICK} {...none} />
          <path d="M126 80 H158 V162 H126 Z" fill="#D98A74" {...d} />
          <path d="M149 82 H156 V160 H149 Z" fill={BRICK} {...none} />
          {windows(131.5, 63, 3, 2, 6.4, 8, 3.6, 4.6, 3, 28)}
          {windows(130, 85, 4, 9, 6.2, 8.2, 3.6, 4.6, 4, 26)}
        </g>
        {/* round glass tower */}
        <g transform={up(3)}>
          <path d="M44 74 Q58 66 72 74 V162 H44 Z" fill={BLUE_L} {...o} strokeWidth={4} />
          <path d="M62 71.6 Q67 72 70 75.4 V160 H62 Z" fill={BLUE} {...none} />
          {[82, 91, 100, 109, 118, 127, 136, 145, 154].map((y) => (
            <path key={y} d={`M45 ${y} Q58 ${y - 5} 71 ${y}`} fill="none" stroke={PAPER} strokeWidth="1.7" />
          ))}
          <path d="M53 72 V162 M62 71.5 V162" stroke={BLUE_D} strokeWidth="1.4" />
          <path d="M58 70 V52" {...d} />
          <circle cx="58" cy="51" r="2.6" fill={blend(lamp(t, 60), RED_D, RED)} stroke={INK} strokeWidth="1.3" />
          {lift(48, 84, 150, 0)}
        </g>
        {/* the tall one with its mast */}
        <g transform={up(11)}>
          <path d="M106 34 V8" {...o} strokeWidth={5.6} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M106 ${31 - i * 8} v-4`} stroke={i % 2 ? PAPER : RED} strokeWidth="2.4" />
          ))}
          <circle cx="106" cy="7" r="3.4" fill={RED} stroke={INK} strokeWidth="1.5" opacity={lamp(t + 20, 54)} />
          <path d="M80 60 V46 H94 V34 H118 V52 H126 V162 H80 Z" fill={PAPER} {...o} strokeWidth={4} />
          <path d="M117 54 H124 V160 H113 V36 H116 Z" fill={PAPER_D} {...none} />
          <path d="M80 60 H94 M94 46 V162 M118 52 V162" stroke={INK} strokeWidth="2" />
          <path d="M82.5 49 H92 M96.5 37 H112" stroke={YELLOW} strokeWidth="3.6" />
          {windows(83, 65, 2, 11, 5, 8.6, 3.2, 4.6, 5, 30)}
          {windows(97, 44, 4, 13, 5, 8.6, 3.2, 4.6, 6, 28)}
          {lift(120.4, 58, 150, 2)}
        </g>
        {/* half-timbered house of the old town in front */}
        <g transform={up(15)}>
          <path d="M14 134 L29 116 L44 134 Z" fill={BRICK} {...d} />
          <rect x="16" y="134" width="26" height="28" fill={STONE_L} {...d} />
          <path d="M16 147 H42 M24 134 V162 M34 134 V162 M16 147 L24 134 M42 147 L34 134" stroke="#8A5A3A" strokeWidth="2.4" />
          <rect x="26" y="138" width="6" height="7" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
          <path d="M26 162 V152 H32 V162" fill={GREEN_D} stroke={INK} strokeWidth="1.6" />
          <circle cx="29" cy="126.6" r="2.6" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
        </g>
      </g>
      {/* plane with its vapour trail */}
      <g transform={`translate(${fly} ${24 - fly * 0.05}) rotate(-5)`} opacity={soft(fly, -34, 4) * (1 - soft(fly, 190, 232))}>
        <path d={`M-14 1 H-46`} stroke={PAPER} strokeWidth="4" strokeLinecap="round" strokeDasharray="10 5" strokeDashoffset={t * 1.4} />
        <path d="M-12 1 L-17 -8 H-12 L-6 -2 H12 Q18 -1 18 1.4 Q17 4 12 4 H-10 Z" fill={PAPER} {...d} strokeWidth={2.4} />
        <path d="M0 2 L-7 11 H-2 L8 2 Z" fill={BLUE} {...d} strokeWidth={2} />
        <path d="M-3 0.6 h9" stroke={BLUE_D} strokeWidth="1.8" strokeDasharray="1.6 1.4" />
      </g>
      <River t={t} y={160} h={27} />
      {/* old stone bridge */}
      <g transform={`translate(0 ${(1 - soft(t, 10, 38)) * 40})`} opacity={ease(t, 10, 24)}>
        <path d="M2 158 Q100 146 198 158 V164 H190 Q176 160 176 178 H166 Q166 158 143 157 Q120 158 120 178 H108 Q108 156 86 156 Q62 157 62 178 H50 Q50 159 28 160 Q12 161 10 178 H2 Z" fill={BRICK} {...o} strokeWidth={4} />
        <path d="M4 159.6 Q100 148 196 159.6" fill="none" stroke="#E2826C" strokeWidth="2.6" />
        {[56, 114, 171].map((x) => (
          <path key={x} d={`M${x - 3} 166 h6 M${x - 1} 171 h5`} stroke={BRICK_D} strokeWidth="1.8" strokeLinecap="round" />
        ))}
        {[34, 80, 126, 172].map((x, i) => (
          <g key={x}>
            <path d={`M${x} ${154.6 - (i % 3 ? 3 : 0)} v-11`} {...d} strokeWidth={2.4} />
            <circle cx={x} cy={142 - (i % 3 ? 3 : 0)} r="3" fill={blend(soft(t, 34 + i * 6, 52 + i * 6), PAPER, YELLOW_L)} stroke={INK} strokeWidth="1.8" />
          </g>
        ))}
      </g>
      <g opacity={ease(t, 26, 46)}>
        {[86, 143, 30].map((x, i) => (
          <path key={x} d={`M${x - 9} ${179 + i * 1.5} h${16 + Math.sin(t / 9 + i) * 4}`} stroke={YELLOW} strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        ))}
      </g>
    </>
  );
};

export const CITY_OBJECTS: Record<string, Draw> = {
  berlin: BerlinObject,
  munich: MunichObject,
  hamburg: HamburgObject,
  cologne: CologneObject,
  frankfurt: FrankfurtObject,
};
