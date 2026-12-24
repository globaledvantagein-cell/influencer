import { AnmeldungObject } from "./ObjectAnmeldung";
import { AtmObject } from "./ObjectAtm";
import { DonerObject } from "./ObjectDoner";
import { TramObject } from "./ObjectTram";
import { PostboxObject } from "./ObjectPostbox";
import { FridgeObject } from "./ObjectFridge";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L, back, d, ease, o, reach } from "./objectStyle";

/**
 * Around town and at home in Germany. Döner grill and heating are drawn here; the objects built from photos
 * and simulated physics have a file each (Object<Name>.tsx, with their movement in <name>Motion.ts).
 */
const WOOD = "#C98B52";
const STEEL = "#C3CBD8";
const ORANGE = "#F08A3C";

const Ground = () => <path d="M4 186 H196" {...o} />;
const bell = (p: number) => Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
/**
 * Heating (energy bill, winter): the valve turns up, the radiator glows rib by rib, warm air rises in waves and moves the
 * curtain, the thermometer climbs, socks dry on top, and outside the window it keeps snowing.
 */
const HeatingObject: Draw = ({ t }) => {
  const turn = reach(t, [14, 34], [0, 1]);
  const warm = (i: number) => ease(t, 28 + i * 4, 48 + i * 4);
  const heat = ease(t, 36, 70);
  const mercury = 8 + heat * 40 + Math.sin(t / 21) * 1.4 * heat;
  const mix = (p: number) => `rgb(${Math.round(255 - p * 9)} ${Math.round(255 - p * 105)} ${Math.round(255 - p * 142)})`;
  const sway = Math.sin(t / 15) * 2.6 * (0.3 + heat);
  return (
    <>
      <Ground />
      {/* window with falling snow */}
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * -30})`} opacity={ease(t, 0, 5)}>
        <rect x="52" y="6" width="104" height="82" rx="3" fill={PAPER} {...o} />
        <rect x="59" y="13" width="90" height="68" fill="#3E66B0" {...d} />
        <clipPath id="town-window"><rect x="61" y="15" width="86" height="64" /></clipPath>
        <g clipPath="url(#town-window)">
          <circle cx="128" cy="30" r="9" fill={YELLOW_L} />
          <path d="M60 66 L74 52 L86 64 V80 H60 Z M92 68 L110 48 L128 68 V80 H92 Z" fill="#24386A" />
          <path d="M72 54 L74 52 L86 64 L84 66 Z M94 66 L110 48 L126 66 L122 66 L110 53 L98 66 Z" fill={PAPER} />
          <rect x="104" y="66" width="7" height="8" fill={YELLOW} />
          <path d="M60 80 V74 Q80 68 104 74 T148 72 V80 Z" fill={PAPER} />
          {Array.from({ length: 16 }, (_, i) => {
            const q = ((t * (0.7 + (i % 3) * 0.2) + i * 17) % 90) / 90;
            return <circle key={i} cx={62 + ((i * 29) % 86) + Math.sin(t / 12 + i) * 3} cy={14 + q * 66} r={1.3 + (i % 3) * 0.6} fill={PAPER} />;
          })}
        </g>
        <path d="M104 13 V81 M59 46 H149" {...o} strokeWidth={6} />
        <path d="M104 15 V79 M61 46 H147" stroke={PAPER} strokeWidth="2.4" />
        <path d="M46 88 H162" {...o} strokeWidth={9} />
        <path d="M48 88 H160" stroke={PAPER} strokeWidth="3.6" strokeLinecap="round" />
        {/* curtain, moved by the warm air */}
        <path d="M36 4 H172" {...o} strokeWidth={7} />
        <path d="M38 4 H170" stroke={WOOD} strokeWidth="2.6" strokeLinecap="round" />
        <path d={`M42 6 H70 Q${64 + sway} 40 ${54 + sway * 1.6} 82 H${40 + sway * 1.4} Q${44 + sway * 0.6} 40 42 6 Z`} fill={RED} {...d} />
        <path d={`M56 8 Q${54 + sway * 0.7} 40 ${48 + sway * 1.4} 78 M64 8 Q${60 + sway * 0.8} 36 ${54 + sway * 1.2} 60`} fill="none" stroke={RED_D} strokeWidth="2.6" strokeLinecap="round" />
        <path d={`M138 6 H166 Q166 40 ${168 + sway * 1.4} 82 H${154 + sway * 1.6} Q${144 + sway} 40 138 6 Z`} fill={RED} {...d} />
        <path d={`M152 8 Q${154 + sway * 0.7} 40 ${160 + sway * 1.4} 78 M145 8 Q${148 + sway * 0.8} 36 ${154 + sway * 1.2} 60`} fill="none" stroke={RED_D} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {/* warm air */}
      {[0, 1, 2, 3, 4].map((i) => {
        const q = ((t + i * 14) % 56) / 56;
        return <path key={i} d={`M${62 + i * 20} ${104 - q * 40} q${6 + Math.sin(t / 8 + i) * 2} -7 0 -14 t0 -14`} fill="none" stroke={i % 2 ? ORANGE : RED} strokeWidth={4 - q * 1.6} strokeLinecap="round" opacity={bell(q) * heat * 0.85} />;
      })}
      {/* radiator */}
      <g transform={`translate(0 ${(1 - back(t, 4, 17)) * 60})`} opacity={ease(t, 4, 9)}>
        <path d="M162 170 H176 V184 M46 120 H34" fill="none" {...o} strokeWidth={9} />
        <path d="M162 170 H176 V183 M46 120 H35" fill="none" stroke={STEEL} strokeWidth="3.6" />
        <path d="M54 176 v9 M152 176 v9" {...o} strokeWidth={8} />
        <path d="M48 116 H160 M48 170 H160" {...o} strokeWidth={13} />
        <path d="M48 116 H160 M48 170 H160" stroke={PAPER_D} strokeWidth="6.4" />
        {Array.from({ length: 8 }, (_, i) => {
          const x = 46 + i * 14.4;
          const p = warm(i) * (0.86 + Math.sin(t / 9 - i * 0.6) * 0.14);
          return (
            <g key={i}>
              <rect x={x} y="106" width="12.6" height="74" rx="6.3" fill={mix(p)} {...d} strokeWidth={3.4} />
              <path d={`M${x + 9.4} 113 V173`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.13" />
              <path d={`M${x + 3.8} 113 V150`} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity={0.9 - p * 0.3} />
            </g>
          );
        })}
        {/* socks drying */}
        {[[70, BLUE, BLUE_D, YELLOW], [96, GREEN, GREEN_D, PAPER]].map(([x, fill, shade, stripe], i) => (
          <g key={i} transform={`rotate(${Math.sin(t / 10 + i * 1.3) * 3 * (0.4 + heat)} ${x} 104)`}>
            <path d={`M${(x as number) - 8} 101 H${(x as number) + 7} V126 L${(x as number) + 14} 133 Q${(x as number) + 16} 142 ${(x as number) + 7} 142 Q${(x as number) - 3} 141 ${(x as number) - 8} 132 Z`} fill={fill as string} {...d} />
            <path d={`M${(x as number) - 8} 109 h15 M${(x as number) - 8} 115 h15`} stroke={stripe as string} strokeWidth="3" />
            <path d={`M${(x as number) + 9} 131 Q${(x as number) + 13} 135 ${(x as number) + 11} 139`} fill="none" stroke={shade as string} strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
        {/* valve */}
        <g transform="translate(30 120)">
          <rect x="-15" y="-11" width="24" height="22" rx="5" fill={PAPER} {...o} strokeWidth={4} />
          {[-6, -1, 4].map((k) => {
            const y = ((k + turn * 26 + 88) % 20) - 10;
            return <path key={k} d={`M-12 ${y} H5`} stroke={GREY} strokeWidth="1.8" opacity={Math.abs(y) < 8 ? 1 : 0} />;
          })}
          <circle cx="-3" cy="0" r="4.4" fill={turn > 0.5 ? RED : BLUE_L} stroke={INK} strokeWidth="1.6" />
          {turn > 0 && turn < 1 && <path d="M-3 -17 a17 17 0 0 1 14 8 m0 -7 v7 h-7" fill="none" {...d} strokeWidth={2.6} />}
        </g>
      </g>
      {/* thermometer */}
      <g transform={`translate(182 ${(1 - back(t, 10, 22)) * 40})`} opacity={ease(t, 10, 14)}>
        <path d="M-7 82 Q-7 75 0 75 Q7 75 7 82 V136 A12 12 0 1 1 -7 136 Z" fill={PAPER} {...o} strokeWidth={4} />
        <circle cy="145" r="7.4" fill={RED} />
        <path d={`M0 146 V${134 - mercury}`} stroke={RED} strokeWidth="5" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M3 ${88 + i * 10} h4`} stroke={INK} strokeWidth="1.8" />)}
        <path d="M-3.6 143 Q-3 140.6 -1 140" fill="none" stroke="#FF8A8F" strokeWidth="2" strokeLinecap="round" />
      </g>
    </>
  );
};

export const TOWN_OBJECTS: Record<string, Draw> = {
  tram: TramObject,
  atm: AtmObject,
  postbox: PostboxObject,
  doner: DonerObject,
  anmeldung: AnmeldungObject,
  fridge: FridgeObject,
  heating: HeatingObject,
};
