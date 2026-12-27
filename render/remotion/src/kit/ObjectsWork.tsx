import { interpolate } from "remotion";
import { ContractObject } from "./ObjectContract";
import { CvObject } from "./ObjectCv";
import { MailObject } from "./ObjectMail";
import { PayslipObject } from "./ObjectPayslip";
import { blend, roll, soft } from "./calm";
import { clamp, swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";
import { Own } from "./ownIds";
import { CoffeeObject } from "./ObjectCoffee";
import { MedicalObject } from "./ObjectMedical";
import { KeyObject } from "./ObjectKey";

/** Object library, part: work and career objects (CV, contract, payslip, handshake …). Same drawing style as Objects.tsx (see objectStyle.tsx). */
const SKIN = "#F4C9A0";
const SKIN_D = "#DDA877";
const SKIN_DEEP = "#C68B5E";
const SKIN_DEEP_D = "#A86F45";
const fine = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }; // seams and tiny marks

/** Handshake: a blue-sleeved and a yellow-sleeved arm come in from both sides, the hands clasp, shake twice with motion ticks above, then rest with a gentle bob. */
const HandshakeObject: Draw = ({ t }) => {
  const left = soft(t, 0, 26);
  const right = soft(t, 3, 29);
  const shake = interpolate(t, [26, 86], [0, 1], clamp);
  const shaking = Math.sin(shake * Math.PI * 4) * 6 * Math.sqrt(swell(shake));
  const idle = Math.sin(t / 22) * 1.4 * soft(t, 70, 100);
  const grip = 1 + swell((t - 20) / 26) * 0.04;
  const ticks = soft(t, 24, 40) - soft(t, 72, 96) * 0.45;
  const leftX = (1 - left) * -80;
  const rightX = (1 - right) * 80;
  return (
    <>
      {/* motion ticks */}
      <g opacity={ticks} transform={`translate(0 ${-3 * swell(shake)})`}>
        <path d="M100 56 V38" {...o} />
        <path d="M78 60 L68 46 M122 60 L132 46" {...d} />
        <path d="M58 68 L50 62 M142 68 L150 62" {...fine} />
      </g>
      <g transform={`translate(0 ${shaking + idle}) translate(100 108) scale(${grip}) translate(-100 -108)`}>
        {/* right arm: yellow sleeve, cuff, the far hand */}
        <g transform={`translate(${rightX} 0)`} opacity={Math.min(1, right * 3)}>
          <path d="M146 76 L190 70 V148 L146 142 Z" fill={YELLOW} {...o} />
          <path d="M146 130 L190 134 V148 L146 142 Z" fill={YELLOW_D} {...none} />
          <path d="M154 83 L184 79" stroke={YELLOW_L} strokeWidth="4" strokeLinecap="round" />
          <path d="M146 76 L190 70 V148 L146 142 Z" fill="none" {...o} />
          <circle cx="160" cy="136" r="2.6" fill={INK} />
          <circle cx="170" cy="137" r="2.6" fill={INK} />
          <path d="M138 80 Q98 78 88 96 Q84 110 88 124 Q96 138 138 136 Z" fill={SKIN_DEEP} {...o} />
          <rect x="134" y="74" width="15" height="70" rx="3" fill={PAPER} {...o} />
          <rect x="136.5" y="128" width="10" height="13.5" fill={PAPER_D} {...none} />
          <circle cx="141.5" cy="122" r="3.2" fill={BLUE} {...fine} />
        </g>
        {/* left arm: blue sleeve, cuff, the near hand with its thumb over the top */}
        <g transform={`translate(${leftX} 0)`} opacity={Math.min(1, left * 3)}>
          <path d="M10 70 L54 76 V142 L10 148 Z" fill={BLUE} {...o} />
          <path d="M10 134 L54 130 V142 L10 148 Z" fill={BLUE_D} {...none} />
          <path d="M16 79 L46 83" stroke={BLUE_L} strokeWidth="4" strokeLinecap="round" />
          <path d="M10 70 L54 76 V142 L10 148 Z" fill="none" {...o} />
          <circle cx="30" cy="137" r="2.6" fill={INK} />
          <circle cx="40" cy="136" r="2.6" fill={INK} />
          <path d="M62 82 H98 Q118 82 126 96 Q130 108 126 122 Q118 136 98 136 H62 Z" fill={SKIN} {...o} />
          <path d="M64.5 124 H110 Q120 124 125 118 Q120 133.5 98 133.5 H64.5 Z" fill={SKIN_D} {...none} />
          <path d="M112 92 Q117 97 118 104 M116 110 Q116 116 113 121" fill="none" stroke={SKIN_D} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M80 86 Q88 68 106 70 L126 74 Q136 78 133 86 Q130 93 120 91 L104 90 Q98 98 88 98" fill={SKIN} {...o} strokeWidth={4.5} />
          <path d="M124 78 Q129 80 128 85" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <rect x="51" y="74" width="15" height="70" rx="3" fill={PAPER} {...o} />
          <rect x="53.5" y="128" width="10" height="13.5" fill={PAPER_D} {...none} />
          <circle cx="58.5" cy="122" r="3.2" fill={YELLOW} {...fine} />
        </g>
        {/* the far hand's fingers wrap round the near hand from below */}
        <g transform={`translate(${rightX} 0)`} opacity={Math.min(1, right * 3)}>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <path d={`M${72 + i * 12.5} ${141 - i * 0.6} V${126 - i} Q${72 + i * 12.5} ${119 - i} ${78 + i * 12.5} ${119 - i} Q${84 + i * 12.5} ${119 - i} ${84 + i * 12.5} ${126 - i} V${141 - i * 0.6} Z`} fill={SKIN_DEEP} {...d} />
              <path d={`M${81 + i * 12.5} ${128 - i} V${139 - i * 0.6}`} stroke={SKIN_DEEP_D} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </g>
    </>
  );
};

/** Phone: a smartphone rises with a job-app screen whose cards load one by one, a notification banner with a bell slides down from the top and the phone buzzes. */
const PhoneObject: Draw = ({ t }) => {
  const rise = soft(t, 0, 22);
  const banner = soft(t, 30, 49);
  const buzz = swell((t - 40) / 64);
  const shake = Math.sin((t - 40) / 6) * 1.3 * buzz;
  const bell = Math.sin(t / 12) * (2 + 10 * buzz);
  const bannerY = 28 - (1 - banner) * 44;
  const cardColors = [BLUE, YELLOW, GREEN];
  return (
    <>
      {/* buzz arcs */}
      {buzz > 0 && (
        <g opacity={buzz}>
          <path d="M40 72 Q32 100 40 128 M160 72 Q168 100 160 128" fill="none" {...o} />
          <path d="M27 82 Q21 100 27 118 M173 82 Q179 100 173 118" fill="none" {...d} />
        </g>
      )}
      <g transform={`translate(0 ${(1 - rise) * 70}) rotate(${-4 + shake} 100 100)`} opacity={Math.min(1, rise * 3)}>
        {/* side buttons, body, bezel highlight */}
        <rect x="142" y="58" width="6" height="24" rx="2" fill={INK} {...none} />
        <rect x="52" y="52" width="6" height="14" rx="2" fill={INK} {...none} />
        <rect x="52" y="70" width="6" height="14" rx="2" fill={INK} {...none} />
        <rect x="56" y="12" width="88" height="176" rx="16" fill={INK} {...o} />
        <path d="M61 40 V28 Q61 17 72 17 H96" fill="none" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
        {/* screen */}
        <Own.clipPath id="work-phone-screen">
          <rect x="62" y="22" width="76" height="156" rx="9" />
        </Own.clipPath>
        <Own.g clipPath="url(#work-phone-screen)">
          <rect x="62" y="22" width="76" height="156" fill={PAPER} {...none} />
          <rect x="62" y="22" width="76" height="32" fill={BLUE} {...none} />
          <rect x="126" y="22" width="12" height="32" fill={BLUE_D} {...none} />
          <path d="M70 44 H102" stroke={PAPER} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="126" cy="43" r="5.5" fill={PAPER} {...none} />
          <path d="M62 54 H138" {...fine} />
          {/* search bar */}
          <rect x="68" y="60" width="64" height="12" rx="6" fill={PAPER_D} {...none} />
          <circle cx="76" cy="65.5" r="2.6" fill="none" stroke={INK} strokeWidth="1.6" />
          <path d="M78 67.5 l2.4 2.4 M86 66 h28" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          {/* job cards */}
          {cardColors.map((color, i) => {
            const card = soft(t, 10 + i * 5, i * 5 + 26);
            const y = 78 + i * 29;
            return (
              <g key={i} transform={`translate(${(1 - card) * 40} 0)`} opacity={Math.min(1, card * 2)}>
                <rect x="68" y={y} width="64" height="24" rx="5" fill={PAPER} {...fine} />
                <rect x="72" y={y + 5} width="14" height="14" rx="3.5" fill={color} {...fine} strokeWidth={1.6} />
                <path d={`M92 ${y + 9} h${[28, 22, 30][i]}`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
                <path d={`M92 ${y + 16.5} h${[18, 24, 14][i]}`} stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
                <path d={`M124 ${y + 13} v6.5 l2.5 -2 l2.5 2 v-6.5 Z`} fill={i === 0 ? YELLOW : PAPER_D} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
              </g>
            );
          })}
          {/* tab bar */}
          <rect x="62" y="164" width="76" height="14" fill={PAPER_D} {...none} />
          <path d="M62 164 H138" {...fine} strokeWidth={1.6} />
          <circle cx="80" cy="170" r="2.8" fill={BLUE} />
          <circle cx="100" cy="170" r="2.8" fill={GREY} />
          <circle cx="120" cy="170" r="2.8" fill={GREY} />
          {/* notification banner */}
          <g transform={`translate(0 ${bannerY})`}>
            <rect x="65" y="0" width="70" height="27" rx="8" fill={PAPER} {...d} />
            <rect x="65" y="0" width="70" height="27" rx="8" fill="none" stroke={YELLOW} strokeWidth="1.6" transform="translate(100 13.5) scale(0.9 0.74) translate(-100 -13.5)" />
            <circle cx="79" cy="13.5" r="8.5" fill={YELLOW} {...fine} />
            <g transform={`rotate(${bell} 79 8.5)`}>
              <path d="M75 16 Q75 9 79 9 Q83 9 83 16 L84.5 17.6 H73.5 Z" fill={INK} {...none} />
              <circle cx="79" cy="19.2" r="1.4" fill={INK} />
            </g>
            <circle cx="86" cy="6.5" r="3.2" fill={RED} {...fine} strokeWidth={1.4} />
            <path d="M93 10.5 H126" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M93 18 H116" stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </Own.g>
        <rect x="62" y="22" width="76" height="156" rx="9" fill="none" {...fine} />
        {/* speaker and camera */}
        <rect x="90" y="15" width="18" height="4" rx="2" fill={GREY} {...none} />
        <circle cx="114" cy="17" r="1.8" fill={BLUE_L} />
        <rect x="88" y="181.5" width="24" height="3" rx="1.5" fill={GREY} {...none} />
      </g>
    </>
  );
};

/** Bank: a columned office building in elevation; steps settle, four columns rise one by one, the pediment with its laurel emblem drops on, and a flag unfurls and keeps waving. */
const BankObject: Draw = ({ t }) => {
  const base = soft(t, 0, 19);
  const roof = soft(t, 30, 49);
  const emblem = soft(t, 40, 56);
  const flag = soft(t, 44, 63);
  const door = soft(t, 48, 67);
  const columnXs = [50, 83, 117, 150];
  const band = (index: number, color: string) => {
    const top: string[] = [];
    const bottom: string[] = [];
    for (let j = 0; j <= 8; j++) {
      const x = 101.5 + (j / 8) * 30 * flag;
      const lift = Math.sin(j * 0.85 - t / 9) * 2.6 * (j / 8);
      top.push(`${x.toFixed(2)} ${(9 + index * 5 + lift).toFixed(2)}`);
      bottom.unshift(`${x.toFixed(2)} ${(14 + index * 5 + lift).toFixed(2)}`);
    }
    return <path key={index} d={`M${top.join(" L")} L${bottom.join(" L")} Z`} fill={color} {...none} />;
  };
  const flagEdge = (offset: number) =>
    Array.from({ length: 9 })
      .map((_, j) => `${(101.5 + (j / 8) * 30 * flag).toFixed(2)} ${(offset + Math.sin(j * 0.85 - t / 9) * 2.6 * (j / 8)).toFixed(2)}`)
      .join(" L");
  return (
    <>
      {/* back wall with windows and the door */}
      <g opacity={Math.min(1, base * 3)} transform={`translate(0 ${(1 - base) * 30})`}>
        <rect x="38" y="90" width="124" height="66" fill={PAPER_D} {...o} />
        {[66.5, 133.5].map((x) => (
          <g key={x}>
            <rect x={x - 8} y="104" width="16" height="28" rx="2" fill={blend(soft(t, 36, 58), SKY, YELLOW)} {...d} />
            <path d={`M${x} 104 V132 M${x - 8} 118 H${x + 8}`} {...fine} />
            <rect x={x - 10} y="132" width="20" height="5" rx="1.5" fill={PAPER} {...fine} />
          </g>
        ))}
        <path d="M88 156 V118 Q88 106 100 106 Q112 106 112 118 V156 Z" fill={INK} {...o} strokeWidth={4} />
        <path d={`M90.5 156 V119 Q90.5 110 99 108.6 L${99 - door * 5} ${110 + door * 2} V156 Z`} fill={BLUE} {...fine} />
        <path d={`M109.5 156 V119 Q109.5 110 101 108.6 L${101 + door * 5} ${110 + door * 2} V156 Z`} fill={BLUE_D} {...fine} />
        <circle cx={96 - door * 4} cy="136" r="1.8" fill={YELLOW} />
        <circle cx={104 + door * 4} cy="136" r="1.8" fill={YELLOW} />
        {/* steps */}
        <rect x="30" y="154" width="140" height="10" fill={PAPER} {...o} strokeWidth={4} />
        <rect x="21" y="163" width="158" height="10" fill={PAPER} {...o} strokeWidth={4} />
        <rect x="12" y="172" width="176" height="10" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M150 156 H168 V162 H150 Z M158 165 H177 V171 H158 Z M166 174 H186 V180 H166 Z" fill={PAPER_D} {...none} />
        <path d="M36 159 H80 M27 168 H60 M18 177 H44" stroke={PAPER_D} strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* columns rise one by one */}
      {columnXs.map((x, i) => {
        const grow = soft(t, 10 + i * 5, i * 5 + 29); // no overshoot: a column must never poke above the wall it stands against
        return (
          <g key={x} transform={`translate(0 154) scale(1 ${Math.max(0.001, grow)}) translate(0 -154)`} opacity={Math.min(1, grow * 3)}>
            <rect x={x - 7} y="98" width="14" height="52" fill={PAPER} {...o} strokeWidth={4} />
            <rect x={x + 1.5} y="100" width="3.5" height="48" fill={PAPER_D} {...none} />
            <path d={`M${x - 3} 102 V146 M${x + 1} 102 V146`} stroke={GREY} strokeWidth="1.4" strokeLinecap="round" />
            <rect x={x - 10} y="91" width="20" height="8" rx="2" fill={PAPER} {...o} strokeWidth={4} />
            <rect x={x - 10} y="148" width="20" height="7" rx="2" fill={PAPER} {...o} strokeWidth={4} />
          </g>
        );
      })}
      {/* entablature and pediment drop on */}
      <g transform={`translate(0 ${(1 - roof) * -12})`} opacity={Math.min(1, roof * 3)}>
        <rect x="30" y="78" width="140" height="14" fill={PAPER} {...o} />
        <rect x="150" y="80.5" width="17.5" height="9" fill={PAPER_D} {...none} />
        <path d="M76 85 H124" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
        {Array.from({ length: 6 }).map((_, i) => (
          <path key={i} d={`M${38 + i * 6} 82.5 v5 M${132 + i * 6} 82.5 v5`} stroke={GREY} strokeWidth="1.6" strokeLinecap="round" />
        ))}
        <path d="M22 78 L100 34 L178 78 Z" fill={BLUE} {...o} />
        <path d="M100 34 L178 78 H100 Z" fill={BLUE_D} {...none} />
        <path d="M46 71 L100 41 L154 71 Z" fill={PAPER} {...d} />
        <path d="M100 41 L154 71 H100 Z" fill={PAPER_D} {...none} />
        <path d="M46 71 L100 41 L154 71 Z" fill="none" {...d} />
        <path d="M40 72 L92 43" stroke={BLUE_L} strokeWidth="3" strokeLinecap="round" />
        <path d="M22 78 L100 34 L178 78 Z" fill="none" {...o} />
        {/* laurel emblem */}
        <g transform={`translate(100 59) scale(${emblem})`}>
          <circle r="8" fill={YELLOW} {...fine} />
          <path d="M0 -8 A8 8 0 0 1 0 8 A4.5 8 0 0 0 0 -8 Z" fill={YELLOW_D} {...none} />
          <circle r="3" fill={PAPER} {...fine} strokeWidth={1.4} />
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <path d="M-11 9 Q-19 3 -16 -7" fill="none" stroke={GREEN_D} strokeWidth="1.8" strokeLinecap="round" />
              <path d="M-12.5 8 l-5.5 0.5 M-15.5 4 l-5 -1.5 M-17 -1 l-4 -3.5 M-16.5 -5.5 l-2 -4.5" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          ))}
        </g>
        {/* flagpole and waving flag */}
        <path d="M100 34 V8" {...d} />
        <circle cx="100" cy="7" r="2.6" fill={YELLOW} {...fine} strokeWidth={1.4} />
        {flag > 0.05 && (
          <>
            {band(0, INK)}
            {band(1, RED)}
            {band(2, YELLOW)}
            <path d={`M${flagEdge(9)} L${flagEdge(24).split(" L").reverse().join(" L")} Z`} fill="none" {...fine} />
          </>
        )}
      </g>
      <path d="M6 182 H194" {...o} />
    </>
  );
};

const STEEL_L = "#D5DBE6";
const TIMBER = "#8A5A3A";
const TIMBER_L = "#C48A5C";

/** A cog outline centred on (0, 0): `teeth` square teeth between radius r and r + 5. */
export const cogPath = (teeth: number, r: number) => {
  const step = (Math.PI * 2) / teeth;
  return `${Array.from({ length: teeth }, (_, i) => {
    const a = i * step;
    const point = (angle: number, radius: number) => `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
    return `${i === 0 ? "M" : "L"}${point(a, r)} L${point(a + step * 0.16, r + 5)} L${point(a + step * 0.46, r + 5)} L${point(a + step * 0.62, r)}`;
  }).join(" ")} Z`;
};

/**
 * Tools (Ausbildung, skilled trades): a cantilever toolbox lands, its lid swings back and hammer, spanner,
 * screwdriver and folding rule rise out of it. Two meshed cogs start turning behind and a safety helmet drops on.
 */
const ToolsObject: Draw = ({ t }) => {
  const land = soft(t, 0, 21);
  const lid = soft(t, 14, 33);
  const helmet = soft(t, 38, 57);
  const cogs = soft(t, 26, 45);
  const turn = roll(t, 30, 36) * 0.9;
  const rise = (delay: number) => (1 - soft(t, delay, delay + 21)) * 74;
  const idle = Math.sin(t / 19);
  return (
    <>
      <path d="M12 184 H188" {...o} opacity={soft(t, 0, 14)} />
      {/* meshed cogs: 12 and 8 teeth, so the small one turns half as fast again the other way; both run on a holder that comes up out of the box */}
      <g opacity={Math.min(1, cogs * 6)} transform={`translate(${12 + (1 - cogs) * 24} ${(1 - cogs) * 108})`}>
        <path d={`M72 ${Math.min(150, 170 - (1 - cogs) * 108)} V60 L42 46 M72 60 L82.4 27`} fill="none" stroke={INK} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M72 ${Math.min(150, 170 - (1 - cogs) * 108)} V60 L42 46 M72 60 L82.4 27`} fill="none" stroke={STEEL_L} strokeWidth="4.4" strokeLinejoin="round" strokeLinecap="round" />
        <g transform={`translate(42 46) rotate(${turn})`}>
          <path d={cogPath(12, 24)} fill={YELLOW} {...o} strokeWidth={4} />
          <path d="M0 -23 A23 23 0 0 1 0 23 A15 23 0 0 0 0 -23 Z" fill={YELLOW_D} transform={`rotate(${-turn})`} />
          <circle r="15" fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="2 3" />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} cx="15" cy="0" r="3" fill={PAPER} stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
          ))}
          <circle r="7" fill={GREY} {...d} />
        </g>
        <g transform={`translate(82.4 27) rotate(${-turn * 1.5 + 14})`}>
          <path d={cogPath(8, 15)} fill={BLUE} {...o} strokeWidth={4} />
          <path d="M0 -14 A14 14 0 0 1 0 14 A9 14 0 0 0 0 -14 Z" fill={BLUE_D} transform={`rotate(${turn * 1.5 - 14})`} />
          <circle r="5" fill={PAPER} {...d} strokeWidth={2.6} />
        </g>
      </g>
      <g transform={`translate(0 ${(1 - land) * -46})`} opacity={Math.min(1, land * 3)}>
        {/* open lid, leaning back */}
        <g transform={`translate(0 122) scale(1 ${0.12 + 0.88 * lid}) translate(0 -122)`}>
          <path d="M34 122 L42 92 H158 L166 122 Z" fill={RED_D} {...o} />
          <path d="M44 114 L49 98 H151 L156 114 Z" fill="#7E0F14" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M52 101 H120" stroke="#D9555A" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M86 92 V86 Q86 82 90 82 H110 Q114 82 114 86 V92" fill="none" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
        </g>
        <Own.clipPath id="work-tools-box">
          <path d="M0 -80 H200 V126 H0 Z" />
        </Own.clipPath>
        <Own.g clipPath="url(#work-tools-box)">
          {/* folding rule, zigzag */}
          <g transform={`translate(0 ${rise(26)}) rotate(${idle * 0.7} 146 126)`}>
            <path d="M152 128 L139 98 L155 74" fill="none" stroke={INK} strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M152 128 L139 98 L155 74" fill="none" stroke={YELLOW} strokeWidth="6.4" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M152 128 L139 98 L155 74" fill="none" stroke={INK} strokeWidth="4.4" strokeDasharray="1.1 3.4" transform="translate(1.4 0)" />
            <circle cx="139" cy="98" r="1.9" fill={PAPER} stroke={INK} strokeWidth="1.2" />
          </g>
          {/* hammer: ash shaft, polished head with claw */}
          <g transform={`translate(0 ${rise(18)}) rotate(${-9 + idle * 0.8} 62 126)`}>
            <path d="M62 132 V74" stroke={INK} strokeWidth="11.4" strokeLinecap="round" />
            <path d="M62 132 V74" stroke={TIMBER_L} strokeWidth="6.6" />
            <path d="M64 130 V76" stroke={TIMBER} strokeWidth="2" />
            <path d="M42 62 Q50 58 56 62 H76 V60 H84 V78 H76 V76 H56 Q46 77 38 84 Q38 70 42 62 Z" fill={GREY} {...o} strokeWidth={4} />
            <path d="M56 73.6 H76 V76 H82 V70 H56 Z" fill="#7C8594" />
            <path d="M46 63.6 Q52 61.6 56 64.4 H73" fill="none" stroke={STEEL_L} strokeWidth="2.2" strokeLinecap="round" />
          </g>
          {/* open-ended spanner */}
          <g transform={`translate(0 ${rise(21)}) rotate(${4 - idle * 0.8} 92 126)`}>
            <path d="M88 134 V82 Q79 78 80 67 Q81 60 87 57 V69 L92 72 L97 69 V57 Q103 60 104 67 Q105 78 96 82 V134 Z" fill={GREY} {...o} strokeWidth={4} />
            <path d="M94 132 V81 Q102 77 102 68 Q101 63 99 61 V70 L93 74 V132 Z" fill="#7C8594" />
            <path d="M90 128 V86" stroke={STEEL_L} strokeWidth="1.7" strokeLinecap="round" />
          </g>
          {/* screwdriver */}
          <g transform={`translate(0 ${rise(24)}) rotate(${8 + idle * 0.8} 118 126)`}>
            <path d="M118 134 V92" stroke={INK} strokeWidth="6.6" />
            <path d="M118 134 V92" stroke={STEEL_L} strokeWidth="2.6" />
            <path d="M110 93 V71 Q110 62 118 62 Q126 62 126 71 V93 Q118 97 110 93 Z" fill={BLUE} {...o} strokeWidth={4} />
            <path d="M121.4 64 Q124.4 66 124.4 72 V92 Q122.6 93.4 120.6 93.8 Z" fill={BLUE_D} />
            <path d="M114 68 V90 M118 66 V92" stroke={BLUE_L} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        </Own.g>
        {/* box: pressed-steel body, tray seam, catches, corner rivets, label plate */}
        <path d="M28 122 H172 L168 180 H32 Z" fill={RED} {...o} />
        <path d="M156 124.6 H169.4 L165.8 177.6 H156 Z" fill={RED_D} />
        <path d="M31 172 H156 V177.6 H32.4 Z" fill={RED_D} />
        <path d="M36 128 H120" stroke="#F0797E" strokeWidth="3" strokeLinecap="round" />
        <path d="M30 141 H170" stroke={INK} strokeWidth="3" />
        <path d="M32 144 H155" stroke="#F0797E" strokeWidth="1.3" />
        {[54, 146].map((x) => (
          <g key={x}>
            <rect x={x - 7} y="133" width="14" height="19" rx="2.6" fill={GREY} {...d} strokeWidth={2.6} />
            <path d={`M${x - 3.6} 138 h7.2 M${x - 3.6} 147 h7.2`} stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx={x} cy="142.6" r="1.7" fill={INK} />
          </g>
        ))}
        <rect x="68" y="151" width="44" height="17" rx="2.4" fill={PAPER} {...d} strokeWidth={2.4} />
        <path d="M74 157 H97 M74 162 H90" stroke={GREY} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M100 160 l3 3 l5.4 -6.4" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {[
          [37, 134],
          [163, 134],
          [39, 170],
          [161, 170],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill={YELLOW} stroke={INK} strokeWidth="1.1" />
        ))}
      </g>
      {/* safety helmet dropped over the corner */}
      <g transform={`translate(${152} ${150 - (1 - helmet) * 80}) rotate(${3 + (1 - helmet) * 24}) translate(-152 -151)`} opacity={Math.min(1, helmet * 2.5)}>
        <path d="M126 176 Q124 146 152 144 Q181 146 179 176 Z" fill={YELLOW} {...o} strokeWidth={4} />
        <path d="M160 146 Q177 150 176.6 174 H166 Q168 156 160 146 Z" fill={YELLOW_D} />
        <path d="M145 175 V148 Q152 141 159 148 V175" fill={YELLOW} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M133 168 Q132 156 140 150.6" fill="none" stroke={YELLOW_L} strokeWidth="3" strokeLinecap="round" />
        <path d="M117 176 Q152 168 187 176 Q188 183 182 183 H122 Q116 183 117 176 Z" fill={YELLOW} {...o} strokeWidth={4} />
        <path d="M124 180 H180" stroke={YELLOW_D} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </>
  );
};

export const WORK_OBJECTS: Record<string, Draw> = {
  cv: CvObject,
  contract: ContractObject,
  handshake: HandshakeObject,
  payslip: PayslipObject,
  phone: PhoneObject,
  mail: MailObject,
  bank: BankObject,
  key: KeyObject,
  tools: ToolsObject,
  medical: MedicalObject,
  coffee: CoffeeObject,
};
