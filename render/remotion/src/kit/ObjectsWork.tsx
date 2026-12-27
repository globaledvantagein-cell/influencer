import { interpolate } from "remotion";
import { ContractObject } from "./ObjectContract";
import { CvObject } from "./ObjectCv";
import { MailObject } from "./ObjectMail";
import { PayslipObject } from "./ObjectPayslip";
import { soft } from "./calm";
import { clamp, swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";
import { CoffeeObject } from "./ObjectCoffee";
import { MedicalObject } from "./ObjectMedical";
import { KeyObject } from "./ObjectKey";
import { ToolsObject } from "./ObjectTools";
import { PhoneObject } from "./ObjectPhone";
import { BankObject } from "./ObjectBank";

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
