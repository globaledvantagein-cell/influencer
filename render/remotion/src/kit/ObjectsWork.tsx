import { interpolate } from "remotion";
import { blend, during, puff, roll, soft } from "./calm";
import { clamp, swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";

/** Object library, part: work and career objects (CV, contract, payslip, handshake …). Same drawing style as Objects.tsx (see objectStyle.tsx). */
const SKIN = "#F4C9A0";
const SKIN_D = "#DDA877";
const SKIN_DEEP = "#C68B5E";
const SKIN_DEEP_D = "#A86F45";
const fine = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }; // seams and tiny marks

/** Cv: a résumé sheet slides up, a paperclip lands on it, the skill bars fill one by one and a green tick badge is pressed on the corner. */
const CvObject: Draw = ({ t }) => {
  const sheet = soft(t, 0, 22);
  const paperclip = soft(t, 10, 29);
  const tick = soft(t, 44, 60);
  const sway = Math.sin(t / 22) * 1.1;
  const skills: [string, number][] = [
    [BLUE, 52],
    [YELLOW, 38],
    [GREEN, 46],
    [BLUE, 28],
  ];
  return (
    <g transform={`translate(0 ${(1 - sheet) * 60}) rotate(${sway - 3} 100 104)`} opacity={Math.min(1, sheet * 3)}>
      {/* second sheet behind, then the page with its shaded right edge */}
      <rect x="46" y="28" width="118" height="158" rx="5" fill={PAPER_D} {...o} />
      <path d="M58 180 H156" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
      <rect x="34" y="20" width="118" height="158" rx="5" fill={PAPER} {...o} />
      <path d="M141 23 H146 Q149.5 23 149.5 26 V172 Q149.5 175.5 146 175.5 H141 Z" fill={PAPER_D} {...none} />
      {/* photo */}
      <rect x="44" y="36" width="34" height="42" rx="3" fill={SKY} {...d} />
      <path d="M47 76.5 Q49 62 61 62 Q73 62 75 76.5 Z" fill={BLUE} {...fine} />
      <path d="M57 63 L61 69 L65 63" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="61" cy="52" r="8" fill={SKIN} {...fine} />
      <path d="M53 52 Q52 42 61 42.5 Q70 42 69 52 Q64 46 53 52 Z" fill={INK} {...none} />
      {/* "CV" ribbon label */}
      <path d="M106 14 H142 V42 L124 36 L106 42 Z" fill={BLUE} {...d} />
      <path d="M134 15.5 H140.5 V40 L134 38 Z" fill={BLUE_D} {...none} />
      <text x="122" y="33" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="19" fill={PAPER}>
        CV
      </text>
      {/* name and contact lines */}
      <path d={`M88 54 h${46 * soft(t, 8, 22)}`} stroke={INK} strokeWidth="6" strokeLinecap="round" opacity={soft(t, 8, 8 + 12)} />
      <path d={`M88 66 h${38 * soft(t, 11, 25)} M88 75 h${26 * soft(t, 13, 27)}`} stroke={GREY} strokeWidth="4" strokeLinecap="round" opacity={soft(t, 13, 13 + 12)} />
      <path d="M44 88 H138" stroke={PAPER_D} strokeWidth="3" strokeLinecap="round" />
      <path d="M44 98 H72" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      {/* skill bars */}
      {skills.map(([color, width], i) => {
        const fill = soft(t, 18 + i * 6, i * 6 + 37);
        const y = 107 + i * 14;
        return (
          <g key={i}>
            <path d={`M44 ${y + 4} h${[20, 16, 22, 14][i]}`} stroke={GREY} strokeWidth="4" strokeLinecap="round" />
            <rect x="74" y={y} width="56" height="8" rx="4" fill={PAPER_D} {...fine} />
            {fill > 0.02 && <rect x="74" y={y} width={8 + (width - 8) * fill} height="8" rx="4" fill={color} {...fine} opacity={soft(fill, 0.02, 0.25)} />}
            {fill > 0.5 && <path d={`M78 ${y + 2.6} h${width * fill - 12}`} stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />}
          </g>
        );
      })}
      <path d="M44 166 H104 M44 172 H86" stroke={PAPER_D} strokeWidth="3" strokeLinecap="round" />
      {/* paperclip */}
      <g transform={`translate(36 ${(1 - paperclip) * -40}) rotate(-8 56 30) translate(56 20) scale(0.82) translate(-56 -20)`} opacity={Math.min(1, paperclip * 3)}>
        <path d="M49 42 V18 Q49 9 56.5 9 Q64 9 64 18 V48 Q64 53 59.5 53 Q55 53 55 48 V22" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M49 42 V18 Q49 9 56.5 9 Q64 9 64 18 V48 Q64 53 59.5 53 Q55 53 55 48 V22" fill="none" stroke={GREY} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* approval tick */}
      <g transform={`translate(150 164) scale(${tick === 0 ? 0 : (2 - tick) * (1 + Math.sin(t / 15) * 0.02)}) rotate(-10)`} opacity={Math.min(1, tick * 2)}>
        <circle r="21" fill={GREEN} {...o} />
        <path d="M0 -21 A21 21 0 0 1 0 21 A13 21 0 0 0 0 -21 Z" fill={GREEN_D} {...none} />
        <circle r="15.5" fill="none" stroke={PAPER} strokeWidth="1.6" strokeDasharray="2 4" />
        <path d="M-9 0 L-3 7 L10 -7" fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
};

/** Contract: stacked pages fan out, a fountain pen writes the signature along the dotted line, lifts away, and a red seal with ribbons is pressed on. */
const ContractObject: Draw = ({ t }) => {
  const rise = soft(t, 0, 22);
  const fan = soft(t, 4, 26);
  const penIn = soft(t, 6, 28);
  const sign = (soft(t, 24, 62) + interpolate(t, [24, 62], [0, 1], clamp)) / 2;
  const lift = soft(t, 60, 82);
  const seal = soft(t, 62, 84);
  const impact = interpolate(t, [80, 112], [0, 1], clamp);
  const signaturePoint = (u: number): [number, number] => [50 + 46 * u, 150 - Math.sin(u * Math.PI * 4.5) * 7 * (1 - 0.35 * u) - u * 2];
  const inked: string[] = [];
  for (let i = 0; i <= 44; i++) {
    const u = Math.min(sign, i / 44);
    const [x, y] = signaturePoint(u);
    inked.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const [tipX, tipY] = signaturePoint(sign);
  const penX = tipX + (1 - penIn) * 50 + lift * 36;
  const penY = tipY - (1 - penIn) * 50 - lift * 44 + Math.sin(t / 19) * 1.5 * lift;
  const scallop = Array.from({ length: 28 })
    .map((_, i) => {
      const angle = (i / 28) * Math.PI * 2;
      const radius = i % 2 ? 16.5 : 20;
      return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
    })
    .join(" L");
  const page = "M30 18 H112 L140 46 V180 H30 Z";
  return (
    <g transform={`translate(0 ${(1 - rise) * 50})`} opacity={Math.min(1, rise * 3)}>
      {/* pages behind */}
      <path d={page} fill={PAPER_D} {...o} transform={`rotate(${fan * 8} 30 180)`} />
      <path d={page} fill={PAPER} {...o} transform={`rotate(${fan * 4} 30 180)`} />
      {/* front page with folded corner */}
      <path d={page} fill={PAPER} {...o} />
      <path d="M128 60 H137.5 V177.5 H128 Z" fill={PAPER_D} {...none} />
      <path d="M112 18 V46 H140 Z" fill={PAPER_D} {...o} strokeWidth={4} />
      {/* letterhead */}
      <circle cx="48" cy="38" r="8" fill={BLUE} {...d} />
      <path d="M44 38 L47 41 L52 35" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M62 34 H100" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M62 44 H90" stroke={GREY} strokeWidth="3.5" strokeLinecap="round" />
      {/* clauses */}
      {[82, 76, 84, 58].map((width, i) => (
        <path key={i} d={`M42 ${62 + i * 9} h${width * soft(t, 6 + i * 2, i * 2 + 20)}`} stroke={GREY} strokeWidth="3.5" strokeLinecap="round" opacity={soft(t, 6 + i * 2, 6 + i * 2 + 12)} />
      ))}
      <path d="M42 102 H66" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {[80, 64].map((width, i) => (
        <path key={i} d={`M42 ${112 + i * 9} h${width * soft(t, 14 + i * 2, i * 2 + 28)}`} stroke={GREY} strokeWidth="3.5" strokeLinecap="round" opacity={soft(t, 14 + i * 2, 14 + i * 2 + 12)} />
      ))}
      {/* signature line */}
      <path d="M41 150 l5 5 M46 150 l-5 5" {...fine} />
      <path d="M50 157 H102" {...fine} strokeDasharray="1 5" />
      <path d="M50 166 H78" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
      {sign > 0 && <path d={`M${inked.join(" L")}`} fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      {/* wax seal with ribbon tails */}
      <g transform={`translate(122 152) scale(${seal === 0 ? 0 : 2 - seal}) rotate(-12)`} opacity={Math.min(1, seal * 2)}>
        <path d="M-10 10 L-15 36 L-7 30 L-1 38 L2 12 Z" fill={RED_D} {...d} />
        <path d="M10 10 L15 36 L8 30 L3 38 L-1 12 Z" fill={RED_D} {...d} />
        <path d={`M${scallop} Z`} fill={RED} {...d} />
        <path d="M0 -17 A17 17 0 0 1 0 17 A10 17 0 0 0 0 -17 Z" fill={RED_D} {...none} />
        <circle r="11.5" fill="none" stroke={PAPER} strokeWidth="1.6" />
        <path d="M0 -7 L2 -2.4 L7 -2 L3.2 1.2 L4.4 6 L0 3.4 L-4.4 6 L-3.2 1.2 L-7 -2 L-2 -2.4 Z" fill={PAPER} {...none} />
        <path d="M-13 -9 Q-9 -15 -2 -16" fill="none" stroke="#FF8A8F" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {impact > 0 && impact < 1 && (
        <path d="M94 128 l-7 -6 M150 128 l7 -6 M152 160 l9 3 M122 124 v-9" {...d} opacity={puff(impact)} transform={`translate(${0} ${-impact * 2})`} />
      )}
      {/* fountain pen (tip at the origin, pointing up, then leaned over) */}
      <g transform={`translate(${penX} ${penY}) rotate(${40 - lift * 8})`} opacity={Math.min(1, penIn * 3)}>
        <path d="M0 0 L-5.5 -15 H5.5 Z" fill={YELLOW} {...fine} />
        <path d="M0 -2 V-11" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="0" cy="-11.5" r="1.3" fill={INK} />
        <path d="M-5.5 -15 H5.5 L7 -31 H-7 Z" fill={INK} {...fine} />
        <rect x="-7.5" y="-36" width="15" height="6" rx="1.5" fill={YELLOW} {...fine} />
        <path d="M-7.5 -36 H7.5 V-66 Q7.5 -76 0 -76 Q-7.5 -76 -7.5 -66 Z" fill={BLUE} {...d} />
        <path d="M2.5 -36 H6 V-66 Q6 -72 2.5 -74 Z" fill={BLUE_D} {...none} />
        <path d="M-4 -40 V-66" stroke={BLUE_L} strokeWidth="2" strokeLinecap="round" />
        <path d="M-7.5 -58 H7.5" {...fine} />
        <path d="M5 -72 Q11 -70 10 -62 V-46" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M5 -72 Q11 -70 10 -62 V-46" fill="none" stroke={YELLOW} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>
  );
};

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

/** Payslip: a pay sheet drops in, three deduction rows turn red and slide out to the right one after another while the net bar shortens, then the highlighted net row pulses. */
const PayslipObject: Draw = ({ t }) => {
  const sheet = soft(t, 0, 22);
  const slides = [0, 1, 2].map((i) => soft(t, 22 + i * 9, 48 + i * 9));
  const gone = slides.reduce((sum, slide) => sum + Math.min(1, slide), 0);
  const pulse = 1 + swell((t - 62) / 32) * 0.05 + Math.sin(t / 15) * 0.01 * soft(t, 80, 110);
  const teeth = Array.from({ length: 8 })
    .map((_, i) => `L${150 - i * 14.5 - 7.25} 186 L${150 - (i + 1) * 14.5} 179`)
    .join(" ");
  return (
    <g transform={`translate(0 ${(1 - sheet) * -60}) rotate(-2 100 100)`} opacity={Math.min(1, sheet * 3)}>
      {/* sheet with a torn-off bottom edge, shaded right side */}
      <path d={`M34 16 H150 V179 ${teeth} Z`} fill={PAPER} {...o} />
      <path d="M139 42 H147.5 V176 H139 Z" fill={PAPER_D} {...none} />
      {/* header strip */}
      <path d="M34 16 H150 V42 H34 Z" fill={BLUE} {...o} />
      <path d="M136 18.5 H147.5 V39.5 H136 Z" fill={BLUE_D} {...none} />
      <rect x="42" y="22" width="14" height="14" rx="3" fill={PAPER} {...fine} />
      <path d="M46 31 V27 M49 31 V25 M52 31 V28" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M64 26 H104" stroke={PAPER} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M64 34 H90" stroke={BLUE_L} strokeWidth="3" strokeLinecap="round" />
      {/* who and when: plain lines */}
      <path d="M44 52 H86 M44 60 H72" stroke={GREY} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M110 52 H132 M118 60 H132" stroke={PAPER_D} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M42 69 H134" {...fine} strokeDasharray="1 5" />
      {/* gross row */}
      <path d="M44 80 H70" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      <rect x="92" y="75.5" width="42" height="9" rx="4.5" fill={INK} {...none} />
      {/* deduction rows */}
      {slides.map((slide, i) => {
        const y = 92 + i * 16;
        const out = soft(slide, 0, 0.35);
        const barWidth = [22, 16, 12][i];
        return (
          <g key={i}>
            <rect x="42" y={y} width="92" height="12" rx="4" fill="none" stroke={GREY} strokeWidth="1.6" strokeDasharray="3 4" opacity={out} />
            <g transform={`translate(${slide * 40} 0)`}>
              <g opacity={out}>
                <rect x="40" y={y - 1.5} width="98" height="15" rx="5" fill={PAPER} stroke={RED} strokeWidth="3" strokeLinejoin="round" />
                <path d={`M128 ${y} h5 q3.5 0 3.5 3.5 v5 q0 3.5 -3.5 3.5 h-5 Z`} fill={RED} opacity="0.25" />
                <path d={`M46 ${y + 6} h6`} stroke={RED} strokeWidth="3" strokeLinecap="round" />
              </g>
              <path d={`M${44 + 14 * out} ${y + 6} h${[24, 30, 20][i]}`} stroke={blend(out, GREY, RED)} strokeWidth="4" strokeLinecap="round" />
              <rect x={134 - barWidth - out * 4} y={y + 2} width={barWidth} height="8" rx="4" fill={blend(out, GREY, RED)} {...none} />
            </g>
          </g>
        );
      })}
      <path d="M42 142 H134" {...d} />
      {/* net row */}
      <g transform={`translate(89 160) scale(${pulse}) translate(-89 -160)`}>
        <rect x="40" y="149" width="98" height="22" rx="6" fill={YELLOW} {...d} />
        <path d="M128 150.5 H132 Q136.5 150.5 136.5 155 V165 Q136.5 169.5 132 169.5 H128 Z" fill={YELLOW_D} {...none} />
        <path d="M46 154 H70" stroke={YELLOW_L} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M48 162 H72" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <rect x={132 - (42 - gone * 6)} y="155" width={42 - gone * 6} height="10" rx="5" fill={GREEN} {...fine} />
        <path d={`M${136 - (42 - gone * 6)} 158 h${30 - gone * 6}`} stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      </g>
    </g>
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
        <clipPath id="work-phone-screen">
          <rect x="62" y="22" width="76" height="156" rx="9" />
        </clipPath>
        <g clipPath="url(#work-phone-screen)">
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
        </g>
        <rect x="62" y="22" width="76" height="156" rx="9" fill="none" {...fine} />
        {/* speaker and camera */}
        <rect x="90" y="15" width="18" height="4" rx="2" fill={GREY} {...none} />
        <circle cx="114" cy="17" r="1.8" fill={BLUE_L} />
        <rect x="88" y="181.5" width="24" height="3" rx="1.5" fill={GREY} {...none} />
      </g>
    </>
  );
};

/** Mail: an envelope lands, its flap swings open, a letter with lines and a blue seal rises out, and a red badge dot pops on the corner. */
const MailObject: Draw = ({ t }) => {
  const land = soft(t, 0, 22);
  const open = soft(t, 14, 36);
  const rise = soft(t, 26, 52);
  const badge = soft(t, 46, 62);
  const flapApex = 136 - open * 94;
  const isOpen = flapApex < 78;
  const letterTop = 90 - rise * 72 + Math.sin(t / 20) * 1.5 * soft(t, 44, 60);
  const badgePulse = 1 + Math.sin(t / 12) * 0.05;
  return (
    <g transform={`translate(0 ${(1 - land) * -70}) rotate(${(1 - land) * -8} 100 120)`} opacity={Math.min(1, land * 3)}>
      {/* inside of the envelope and the opened flap */}
      <rect x="20" y="78" width="160" height="98" rx="4" fill={BLUE_D} {...o} />
      {isOpen && (
        <>
          <path d={`M20 78 L100 ${flapApex} L180 78 Z`} fill={BLUE} {...o} />
          <path d={`M100 ${flapApex} L180 78 H100 Z`} fill={BLUE_D} {...none} />
          <path d={`M20 78 L100 ${flapApex} L180 78 Z`} fill="none" {...o} />
        </>
      )}
      {/* the letter */}
      <clipPath id="work-mail-letter">
        <path d="M0 -60 H200 V78 H180 L100 136 L20 78 H0 Z" />
      </clipPath>
      <g clipPath="url(#work-mail-letter)">
        <g transform={`translate(0 ${letterTop})`}>
          <rect x="40" y="0" width="120" height="140" rx="4" fill={PAPER} {...o} />
          <rect x="149" y="2.5" width="8.5" height="135" fill={PAPER_D} {...none} />
          <path d={`M52 20 h${40 * soft(t, 34, 48)}`} stroke={INK} strokeWidth="5.5" strokeLinecap="round" opacity={soft(t, 34, 34 + 12)} />
          {[84, 92, 70, 50].map((width, i) => (
            <path key={i} d={`M52 ${40 + i * 11} h${width * soft(t, 37 + i * 3, i * 3 + 51)}`} stroke={GREY} strokeWidth="4" strokeLinecap="round" opacity={soft(t, 37 + i * 3, 37 + i * 3 + 12)} />
          ))}
          {/* blue seal */}
          <g transform={`translate(132 22) scale(${soft(t, 40, 56)})`}>
            <circle r="12" fill={BLUE} {...d} />
            <path d="M0 -12 A12 12 0 0 1 0 12 A7 12 0 0 0 0 -12 Z" fill={BLUE_D} {...none} />
            <circle r="8" fill="none" stroke={PAPER} strokeWidth="1.4" strokeDasharray="1.5 3" />
            <path d="M-4.5 0 L-1.5 3.5 L5 -3.5" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </g>
      {/* front pocket: side folds and bottom fold */}
      <path d="M20 78 L100 136 L180 78 V172 Q180 176 176 176 H24 Q20 176 20 172 Z" fill={PAPER} {...o} />
      <path d="M180 78 L118 123 L177.5 173.5 Z" fill={PAPER_D} {...none} />
      <path d="M22 174 L84 124 M178 174 L116 124" {...d} />
      <path d="M28 90 L52 107" stroke={PAPER_D} strokeWidth="3" strokeLinecap="round" />
      <path d="M20 78 L100 136 L180 78 V172 Q180 176 176 176 H24 Q20 176 20 172 Z" fill="none" {...o} />
      {/* closed flap, in front until it has swung past the fold */}
      {!isOpen && (
        <>
          <path d={`M20 78 L100 ${flapApex} L180 78 Z`} fill={PAPER} {...o} />
          <path d={`M100 ${flapApex} L180 78 H100 Z`} fill={PAPER_D} {...none} />
          <path d={`M20 78 L100 ${flapApex} L180 78 Z`} fill="none" {...o} />
        </>
      )}
      {/* unread badge */}
      <g transform={`translate(172 84) scale(${badge * badgePulse})`}>
        <circle r="14" fill={RED} {...o} strokeWidth={4} />
        <path d="M0 -14 A14 14 0 0 1 0 14 A8 14 0 0 0 0 -14 Z" fill={RED_D} {...none} />
        <circle r="4.5" fill={PAPER} />
      </g>
    </g>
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
      <g transform={`translate(0 ${(1 - roof) * -70})`} opacity={Math.min(1, roof * 3)}>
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

/** Key: a key ring drops in carrying a brass key, a steel key and a house-shaped fob; they swing like pendulums and settle, and a glint crosses the brass key. */
const KeyObject: Draw = ({ t }) => {
  const drop = soft(t, 0, 22);
  const swing = (amplitude: number, phase: number) => amplitude * 0.6 * Math.cos(t / 15 + phase) * Math.exp(-t / 26) + Math.sin(t / 24 + phase) * 1.6;
  const glint = -50 + 134 * soft(t, 44, 92); // starts above the bow and runs off the tip, so it never pops off mid-blade
  const key = (fill: string, shade: string, light: string, length: number, hasGlint: boolean) => (
    <>
      {/* blade with the cuts on one side */}
      <path d={`M-5.5 28 V${length - 6} L0 ${length} L5.5 ${length - 6} V${length - 12} H13 V${length - 20} H8 V${length - 26} H15 V${length - 36} H5.5 V28 Z`} fill={fill} {...o} strokeWidth={4} />
      <path d={`M1.5 30 H5.5 V${length - 36} H13 V${length - 28} H6 V${length - 20} H11 V${length - 14} H3.5 V${length - 6} L1.5 ${length - 3} Z`} fill={shade} {...none} opacity="0.85" />
      <path d={`M-1.5 32 V${length - 10}`} stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      {/* bow with the hole the ring passes through */}
      <path d="M0 -9 Q19 -9 19 12 Q19 30 0 30 Q-19 30 -19 12 Q-19 -9 0 -9 Z M0 -4 A5.5 5.5 0 1 0 0.01 -4 Z" fill={fill} fillRule="evenodd" {...o} strokeWidth={4} />
      <path d="M6 -7 Q17 -3 17 12 Q17 26 4 28 Q12 22 12 11 Q12 0 6 -7 Z" fill={shade} {...none} opacity="0.85" />
      <path d="M-13 6 Q-12 -3 -5 -5" fill="none" stroke={light} strokeWidth="3" strokeLinecap="round" />
      <path d="M-8 20 H8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
      {hasGlint && (
        <>
          <clipPath id="work-key-glint">
            <path d={`M-5.5 28 V${length - 6} L0 ${length} L5.5 ${length - 6} V28 Z M0 -9 Q19 -9 19 12 Q19 30 0 30 Q-19 30 -19 12 Q-19 -9 0 -9 Z`} />
          </clipPath>
          <path d={`M-30 ${44 + glint} L30 ${30 + glint}`} stroke={PAPER} strokeWidth="5" strokeLinecap="round" clipPath="url(#work-key-glint)" opacity={during(t, 44, 92, 12, 12)} />
        </>
      )}
    </>
  );
  return (
    <g transform={`translate(0 ${(1 - drop) * -80})`} opacity={Math.min(1, drop * 3)}>
      {/* back half of the ring */}
      <circle cx="100" cy="42" r="27" fill="none" stroke={INK} strokeWidth="10" />
      <circle cx="100" cy="42" r="27" fill="none" stroke={GREY} strokeWidth="4.5" />
      {/* steel key (behind) */}
      <g transform={`translate(101 69) rotate(${4 + swing(26, 1.1)})`}>{key(PAPER_D, GREY, PAPER, 92, false)}</g>
      {/* house fob on a short chain */}
      <g transform={`translate(118 62) rotate(${-26 + swing(34, 2.2)})`}>
        <path d="M0 0 V26" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M0 0 V26" stroke={GREY} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="5 3" />
        <path d="M-24 50 L0 26 L24 50 L20 54 V84 Q20 88 16 88 H-16 Q-20 88 -20 84 V54 Z" fill={RED} {...o} strokeWidth={4} />
        <path d="M0 26 L24 50 L20 54 V84 Q20 88 16 88 H8 V50 Z" fill={RED_D} {...none} />
        <path d="M-24 50 L0 26 L24 50" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M-14 46 L-2 34" stroke="#FF8A8F" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="0" cy="40" r="3.2" fill={PAPER} {...fine} strokeWidth={1.6} />
        <path d="M-6 88 V70 Q-6 64 0 64 Q6 64 6 70 V88 Z" fill={PAPER} {...fine} />
        <circle cx="2.5" cy="77" r="1.2" fill={INK} />
        <rect x="-15" y="58" width="7" height="8" rx="1" fill={YELLOW} {...fine} strokeWidth={1.6} />
        <rect x="9" y="58" width="7" height="8" rx="1" fill={YELLOW} {...fine} strokeWidth={1.6} />
      </g>
      {/* brass key (in front) */}
      <g transform={`translate(84 64) rotate(${24 + swing(-30, 0)})`}>{key(YELLOW, YELLOW_D, YELLOW_L, 104, true)}</g>
      {/* front arc of the ring passes over the bows */}
      <path d="M76.6 55.5 A27 27 0 0 0 123.4 55.5" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M76.6 55.5 A27 27 0 0 0 123.4 55.5" fill="none" stroke={GREY} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M80 26 Q88 17 100 16" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
    </g>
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
      {/* meshed cogs: 12 and 8 teeth, so the small one turns half as fast again the other way */}
      <g opacity={Math.min(1, cogs * 2)}>
        <g transform={`translate(42 46) scale(${cogs}) rotate(${turn})`}>
          <path d={cogPath(12, 24)} fill={YELLOW} {...o} strokeWidth={4} />
          <path d="M0 -23 A23 23 0 0 1 0 23 A15 23 0 0 0 0 -23 Z" fill={YELLOW_D} transform={`rotate(${-turn})`} />
          <circle r="15" fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="2 3" />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} cx="15" cy="0" r="3" fill={PAPER} stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
          ))}
          <circle r="7" fill={GREY} {...d} />
        </g>
        <g transform={`translate(82.4 27) scale(${cogs}) rotate(${-turn * 1.5 + 14})`}>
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
        <clipPath id="work-tools-box">
          <path d="M0 -80 H200 V126 H0 Z" />
        </clipPath>
        <g clipPath="url(#work-tools-box)">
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
        </g>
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
        <rect x="78" y="151" width="44" height="17" rx="2.4" fill={PAPER} {...d} strokeWidth={2.4} />
        <path d="M84 157 H107 M84 162 H100" stroke={GREY} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M110 160 l3 3 l5.4 -6.4" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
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
      <g transform={`translate(${152} ${150 - (1 - helmet) * 80}) rotate(${9 + (1 - helmet) * 30}) translate(-152 -150)`} opacity={Math.min(1, helmet * 2.5)}>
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

/**
 * Medical (nursing, care, sick leave): a care bag with a white cross on green stands up, a monitor beside it runs a
 * heartbeat trace, and a stethoscope is draped over the bag with its chest piece swinging. A plaster and a
 * thermometer lie in front; the mercury climbs once and settles.
 */
const MedicalObject: Draw = ({ t }) => {
  const bag = soft(t, 0, 21);
  const monitor = soft(t, 9, 30);
  const scope = soft(t, 20, 42);
  const small = soft(t, 30, 49);
  const live = soft(t, 26, 42);
  const BEAT = 62;
  const thump = swell(((t % BEAT) / BEAT) * 3);
  const swing = Math.sin(t / 17) * 5 * live;
  const mercury = 8 + 20 * soft(t, 42, 68);
  const trace = "M0 0 h16 l3 -4 l3 4 h5 l3 5 l5 -24 l5 31 l3 -12 h7 q4 -7 8 0 h16";
  return (
    <>
      <path d="M10 184 H190" {...o} opacity={soft(t, 0, 14)} />
      {/* monitor on its stand */}
      <g transform={`translate(132 ${184 - (1 - monitor) * 26}) scale(${0.7 + 0.3 * monitor}) translate(-132 -184)`} opacity={Math.min(1, monitor * 2.5)}>
        <path d="M137 116 V176 M116 182 H158" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M137 116 V176 M118 182 H156" stroke={GREY} strokeWidth="4" strokeLinecap="round" />
        <rect x="86" y="34" width="102" height="76" rx="9" fill={PAPER} {...o} />
        <path d="M174 36.4 H180 Q185.6 36.4 185.6 42 V102 Q185.6 107.6 180 107.6 H174 Z" fill={PAPER_D} />
        <rect x="93" y="41" width="78" height="52" rx="4" fill="#14264A" {...d} />
        <clipPath id="work-medical-screen">
          <rect x="95" y="43" width="74" height="48" rx="2" />
        </clipPath>
        <g clipPath="url(#work-medical-screen)">
          <path d="M95 55 H169 M95 67 H169 M95 79 H169 M107 43 V91 M119 43 V91 M131 43 V91 M143 43 V91 M155 43 V91" stroke="#2C4577" strokeWidth="1" />
          <g transform={`translate(${95 - (((t % BEAT) / BEAT) * 74)} 70)`} opacity={live}>
            {[0, 74, 148].map((x) => (
              <path key={x} d={trace} transform={`translate(${x} 0)`} fill="none" stroke="#54E39A" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            ))}
          </g>
          <path d="M95 91 L117 43 H128 L106 91 Z" fill={PAPER} opacity="0.07" />
        </g>
        <path d="M156 57.6 Q150 53.4 150 50 Q150 46.8 153 46.8 Q155.2 46.8 156 49 Q156.8 46.8 159 46.8 Q162 46.8 162 50 Q162 53.4 156 57.6 Z" fill="#FF5A62" transform={`translate(105 52) scale(${1 + thump * 0.3}) translate(-156 -52)`} opacity={live} />
        <circle cx="152" cy="101" r="3.2" fill={GREEN} stroke={INK} strokeWidth="1.6" />
        <circle cx="162" cy="101" r="3.2" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
        <path d="M118 101 H142" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
        <circle cx="178.6" cy="52" r="3.4" fill={GREY} stroke={INK} strokeWidth="1.6" />
        <path d="M176 64 h5.4 M176 69 h5.4 M176 74 h5.4" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* care bag */}
      <g transform={`translate(66 184) scale(${2 - bag} ${bag}) translate(-66 -184)`} opacity={Math.min(1, bag * 3)}>
        <path d="M46 104 V94 Q46 84 56 84 H76 Q86 84 86 94 V104" fill="none" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
        <path d="M46 104 V94 Q46 84 56 84 H76 Q86 84 86 94 V104" fill="none" stroke={TIMBER} strokeWidth="4.6" strokeLinejoin="round" />
        <path d="M22 112 Q22 103 32 103 H100 Q110 103 110 112 L114 174 Q114 181 106 181 H26 Q18 181 18 174 Z" fill={GREEN} {...o} />
        <path d="M94 105.4 H100 Q107.6 105.4 107.8 112 L111.6 174 Q111.4 178.6 106 178.6 H96 Z" fill="#17804A" />
        <path d="M21 122 Q66 134 111 122" fill="none" stroke={INK} strokeWidth="2.6" />
        <path d="M23 126 Q66 138 109 126" fill="none" stroke={PAPER} strokeWidth="1.3" strokeDasharray="3 2.6" opacity="0.8" />
        <path d="M30 109 H70" stroke="#7FD3A2" strokeWidth="3" strokeLinecap="round" />
        <circle cx="66" cy="154" r="18" fill={PAPER} {...d} />
        <path d="M61 142 H71 V149 H78 V159 H71 V166 H61 V159 H54 V149 H61 Z" fill={GREEN} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="60" y="123" width="12" height="9" rx="2" fill={YELLOW} stroke={INK} strokeWidth="2" />
        <circle cx="66" cy="127.6" r="1.4" fill={INK} />
      </g>
      {/* stethoscope over the bag */}
      <g transform={`translate(0 ${(1 - scope) * -50})`} opacity={Math.min(1, scope * 2.5)}>
        {["M34 72 Q24 96 34 112 Q42 124 44 138", "M60 70 Q58 96 46 110 Q38 122 44 138"].map((path) => (
          <g key={path}>
            <path d={path} fill="none" stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
            <path d={path} fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
        <path d="M34 72 Q34 64 41 62 M60 70 Q58 62 51 61" fill="none" stroke={INK} strokeWidth="5.6" strokeLinecap="round" />
        <path d="M34 72 Q34 64 41 62 M60 70 Q58 62 51 61" fill="none" stroke={STEEL_L} strokeWidth="2" strokeLinecap="round" />
        <circle cx="42" cy="62" r="3" fill={INK} />
        <circle cx="50.4" cy="61" r="3" fill={INK} />
        <g transform={`rotate(${swing} 44 138)`}>
          <path d="M44 138 V156" stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
          <path d="M44 138 V156" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
          <circle cx="44" cy="165" r="9.6" fill={GREY} {...d} />
          <circle cx="44" cy="165" r="5.8" fill={PAPER} stroke={INK} strokeWidth="1.6" />
          <path d="M40.4 163 Q41.6 160.6 44 160.4" fill="none" stroke={GREY} strokeWidth="1.5" strokeLinecap="round" />
        </g>
        <path d="M40 138 H48" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* thermometer and plaster */}
      <g transform={`translate(158 172) rotate(-14) scale(${small})`} opacity={Math.min(1, small * 2)}>
        <path d="M-19 -5 H15 A5 5 0 0 1 15 5 H-19 A7.4 7.4 0 1 1 -19 -5 Z" fill={PAPER} {...d} />
        <circle cx="-22" cy="0" r="4.4" fill={RED} />
        <path d={`M-22 0 h${mercury}`} stroke={RED} strokeWidth="3" strokeLinecap="round" />
        <path d="M-10 -4 v3 M-4 -4 v3 M2 -4 v3 M8 -4 v3 M14 -4 v3" stroke={INK} strokeWidth="1.2" />
      </g>
      <g transform={`translate(127 176) rotate(12) scale(${small})`} opacity={Math.min(1, small * 2)}>
        <rect x="-15" y="-5.4" width="30" height="10.8" rx="5.4" fill="#F0C49A" {...d} strokeWidth={2.6} />
        <rect x="-5" y="-5.4" width="10" height="10.8" fill={PAPER} stroke={INK} strokeWidth="1.6" />
        {[-10.4, 10.4].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-1.6" r="0.8" fill={INK} />
            <circle cx={x} cy="1.8" r="0.8" fill={INK} />
          </g>
        ))}
      </g>
    </>
  );
};

/**
 * Coffee (breaks, office habits, the birthday cake you bring yourself): coffee pours into a mug until it is full and
 * steams, a slice of layer cake slides in on its plate, its candle is lit and flickers, and crumbs and a fork
 * complete the table.
 */
const CoffeeObject: Draw = ({ t }) => {
  const mug = soft(t, 0, 21);
  const fill = soft(t, 20, 58);
  const isPouring = t > 10 && t < 68;
  const cake = soft(t, 22, 44);
  const lit = soft(t, 40, 54);
  const live = soft(t, 54, 78);
  const flicker = Math.sin(t * 0.11) * 0.06 + Math.sin(t * 0.17) * 0.04;
  const surface = 128 - fill * 30;
  const stream = [8 + soft(t, 50, 68) * (surface - 8), 8 + soft(t, 10, 26) * (surface - 8)]; // upper and lower end
  return (
    <>
      <path d="M8 182 H192" {...o} opacity={soft(t, 0, 14)} />
      <path d="M22 188.6 H60 M78 188.6 H150" stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity={0.35 * soft(t, 0, 14)} />
      {/* steam: three ribbons that rise, widen and thin out */}
      {[42, 60, 78].map((x, i) => {
        const p = ((t + i * 28) % 84) / 84;
        const y = 84 - p * 40;
        return <path key={x} d={`M${x} ${y} q${7 + p * 4} -8 0 -16 q${-7 - p * 4} -8 0 -16`} fill="none" stroke={INK} strokeWidth={4.4 - p * 2.6} strokeLinecap="round" opacity={live * swell(p) * 0.5} />;
      })}
      {/* the pour */}
      {isPouring && (
        <>
          <path d={`M60 ${stream[1]} V${stream[0]}`} stroke={INK} strokeWidth="9" strokeLinecap="round" opacity={during(t, 10, 68, 10, 12)} />
          <path d={`M60 ${stream[1]} V${stream[0]}`} stroke="#6B3F22" strokeWidth="4.6" strokeLinecap="round" opacity={during(t, 10, 68, 10, 12)} />
        </>
      )}
      <g transform={`translate(0 ${(1 - mug) * -50})`} opacity={Math.min(1, mug * 3)}>
        {/* saucer */}
        <ellipse cx="60" cy="175" rx="50" ry="7.4" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M70 179.6 Q98 179 107 175.6" fill="none" stroke={PAPER_D} strokeWidth="3" strokeLinecap="round" />
        {/* handle */}
        <path d="M94 110 Q116 108 114 128 Q112 148 90 148" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" />
        <path d="M94 110 Q116 108 114 128 Q112 148 90 148" fill="none" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />
        <path d="M97 107.6 Q112 107 112.6 121" fill="none" stroke={BLUE_L} strokeWidth="1.8" strokeLinecap="round" />
        {/* mug: rim ellipse with the coffee level inside, body, shade, glaze line */}
        <path d="M22 97 V150 Q22 172 44 172 H76 Q98 172 98 150 V97 Z" fill={BLUE} {...o} />
        <path d="M84 99 H95.6 V150 Q95.6 169.6 76 169.6 H66 Q84 166 84 146 Z" fill={BLUE_D} />
        <path d="M30 112 V146 Q31 156 38 161" fill="none" stroke={BLUE_L} strokeWidth="4.4" strokeLinecap="round" />
        <path d="M60 152 Q46 142 46 133.6 Q46 126 53 126 Q58 126 60 131 Q62 126 67 126 Q74 126 74 133.6 Q74 142 60 152 Z" fill={PAPER} {...d} />
        <path d="M65 128 Q71.6 128 71.6 134 Q71.4 141 61.4 149 Q68 139 65 128 Z" fill={PAPER_D} />
        <ellipse cx="60" cy="97" rx="38" ry="9.4" fill="#17418F" {...o} />
        <clipPath id="work-coffee-rim">
          <ellipse cx="60" cy="97" rx="35.6" ry="7.4" />
        </clipPath>
        <g clipPath="url(#work-coffee-rim)">
          <ellipse cx="60" cy={99 + (1 - fill) * 20} rx="34" ry="7" fill="#6B3F22" />
          <ellipse cx="60" cy={99 + (1 - fill) * 20} rx="22" ry="4" fill="none" stroke="#C48A5C" strokeWidth="2.4" strokeDasharray="22 9" strokeDashoffset={t * 0.3} />
          <ellipse cx="60" cy={99 + (1 - fill) * 20} rx="9" ry="1.8" fill="#C48A5C" />
        </g>
      </g>
      {/* cake on its plate */}
      <g transform={`translate(${(1 - cake) * 50} 0)`} opacity={Math.min(1, cake * 2.5)}>
        <ellipse cx="151" cy="176" rx="37" ry="6.4" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M124 176 Q151 181.6 178 176" fill="none" stroke={RED} strokeWidth="1.6" />
        {/* wedge: side face with two sponge layers, filling, cream; back crust; iced top */}
        <path d="M122 140 L166 122 L182 134 V170 H122 Z" fill="#F3D9A0" {...o} strokeWidth={4} />
        <path d="M166 124.6 L179.8 135 V167.8 H166 Z" fill="#DDB86F" />
        <path d="M124 153 H179.6" stroke={RED} strokeWidth="5.4" />
        <path d="M124 157.4 H179.6" stroke={PAPER} strokeWidth="3" />
        {[
          [131, 147],
          [146, 146],
          [157, 148],
          [135, 164],
          [150, 165],
          [161, 163],
        ].map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.9" ry="1.2" fill="#D3A95C" />
        ))}
        <path d="M120 140 L166 121 L184 133.6 V139 Q180 145 176.6 139.6 Q172 149 167 140.6 Q161 147 156.6 141 Q151 151 146 141.6 Q140 148 136 142 Q131 150 126.6 142.6 Q121 146 120 140 Z" fill="#FFB3BE" {...d} />
        <path d="M130 138 L163 124.6" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        {[
          [143, 137, YELLOW, 20],
          [157, 134, BLUE, -30],
          [170, 131, GREEN, 50],
          [165, 137, RED, 0],
        ].map(([x, y, color, a]) => (
          <path key={`${x}-${y}`} d="M-2.4 0 H2.4" stroke={String(color)} strokeWidth="2" strokeLinecap="round" transform={`translate(${x} ${y}) rotate(${a})`} />
        ))}
        {/* candle and flame */}
        <path d="M156 128 V98" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M156 127 V99" stroke={PAPER} strokeWidth="4.8" />
        <path d="M153.8 122 L158.2 118 M153.8 114 L158.2 110 M153.8 106 L158.2 102" stroke={BLUE} strokeWidth="2" />
        <path d="M156 95 V90" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <g transform={`translate(156 92) scale(${lit * (1 + flicker)} ${lit * (1 - flicker * 1.4)}) rotate(${flicker * 40})`}>
          <path d="M0 2 Q-9 -4 -3.6 -13 Q-2.6 -17 0.6 -22 Q2 -15 5 -11.6 Q9 -4 0 2 Z" fill={YELLOW} {...d} strokeWidth={2.6} />
          <path d="M0 0.6 Q-4 -3 -1 -9 Q3.6 -4.6 0 0.6 Z" fill={RED} />
        </g>
        {live > 0 &&
          [0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d={`M0 -17 v${-3.4 - Math.sin(t / 17 + a) * 1.2}`} stroke={YELLOW_D} strokeWidth="2.4" strokeLinecap="round" transform={`translate(156 83) rotate(${a + 30})`} opacity={live * 0.8} />
          ))}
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
