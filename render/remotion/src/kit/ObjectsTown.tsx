import { AnmeldungObject } from "./ObjectAnmeldung";
import { AtmObject } from "./ObjectAtm";
import { PostboxObject } from "./ObjectPostbox";
import { FridgeObject } from "./ObjectFridge";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, back, d, ease, none, o, reach, settle } from "./objectStyle";

/**
 * Around town and at home in Germany. Tram, döner grill and heating are drawn here; the four objects built from photos
 * and simulated physics have a file each (Object<Name>.tsx, with their movement in <name>Motion.ts).
 */
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const ORANGE = "#F08A3C";
const MINT = "#7ED6A3";

const Ground = () => <path d="M4 186 H196" {...o} />;
const part = (c: number, at: number, len: number) => Math.min(1, Math.max(0, (c - at) / len));
const bell = (p: number) => Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
/**
 * Tram: glides into the stop under its wire, brakes with a little nod, the doors slide open and the light falls out,
 * the button blinks, the doors close and it leaves for the next one to come. The green-on-yellow H marks the stop.
 */
const TramObject: Draw = ({ t }) => {
  const LOOP = 180;
  const c = t % LOOP;
  const x = c < 120 ? (1 - reach(c, [0, 34], [0, 1])) * -210 : reach(c, [132, 180], [0, 1]) * 210;
  const isStill = c > 34 && c < 132;
  const open = reach(c, [42, 54, 108, 120], [0, 1, 1, 0]);
  const nod = settle(c, 31, 22, 1.4, 0.5);
  const ride = isStill ? 0 : Math.sin(t * 0.9) * 0.5;
  const wheel = (x / 5.4) * 57.3;
  const spark = !isStill && t % 13 < 4;
  return (
    <>
      {/* houses behind */}
      <g opacity={ease(t, 0, 10)}>
        {[[6, 58, "#F6E3C4"], [46, 74, SKY], [92, 62, "#F4CDBE"], [136, 80, "#D5F0DF"]].map(([hx, h, fill], i) => (
          <g key={i}>
            <path d={`M${hx} 160 V${(150 - (h as number))} L${(hx as number) + 20} ${132 - (h as number)} L${(hx as number) + 40} ${150 - (h as number)} V160 Z`} fill={fill as string} stroke={GREY} strokeWidth="2.6" strokeLinejoin="round" />
            {[0, 1, 2, 3].map((k) => <rect key={k} x={(hx as number) + 8 + (k % 2) * 15} y={156 - (h as number) + Math.floor(k / 2) * 18} width="9" height="11" rx="1" fill={(k + i + Math.floor(t / 50)) % 3 ? PAPER : YELLOW_L} stroke={GREY} strokeWidth="1.8" />)}
          </g>
        ))}
      </g>
      {/* wire and masts */}
      <path d="M4 52 Q100 58 196 52" fill="none" {...d} strokeWidth={2.4} />
      <path d="M190 160 V44 M190 48 L170 53" fill="none" {...o} strokeWidth={5} />
      {/* rails and pavement */}
      <rect x="4" y="172" width="192" height="13" fill={STEEL} {...d} />
      <path d="M4 172 H196" {...o} strokeWidth={6} />
      <path d="M6 171 H194" stroke={STEEL} strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${12 + i * 16} 178 h8`} stroke={STEEL_D} strokeWidth="2.6" strokeLinecap="round" />)}
      <clipPath id="town-track"><rect x="4" y="20" width="180" height="156" /></clipPath>
      <g clipPath="url(#town-track)">
        <g transform={`translate(${x} ${ride}) rotate(${nod} 96 170)`}>
          {/* pantograph */}
          <path d="M84 80 L98 66 L84 57 M70 56 H100" fill="none" {...o} strokeWidth={4} />
          <path d="M70 56 H100" stroke={GREY} strokeWidth="1.6" />
          {spark && [-50, -15, 20].map((a) => <path key={a} d="M0 -4 V-11" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" transform={`translate(84 55) rotate(${a})`} />)}
          <rect x="52" y="78" width="46" height="8" rx="3" fill={GREY} {...d} />
          <rect x="116" y="80" width="26" height="6" rx="3" fill={GREY} {...d} />
          {/* body */}
          <path d="M14 98 Q16 85 30 85 H158 Q172 85 176 100 L180 130 V154 Q180 162 172 162 H20 Q12 162 12 154 V108 Z" fill={YELLOW} {...o} />
          <path d="M14.6 144 H177.6 V154 Q177.6 159.6 172 159.6 H20 Q14.6 159.6 14.6 154 Z" fill={YELLOW_D} {...none} />
          <path d="M24 90 H120" stroke={YELLOW_L} strokeWidth="3" strokeLinecap="round" />
          {/* destination display, running text */}
          <rect x="82" y="89" width="50" height="11" rx="2" fill={INK} />
          <clipPath id="town-display"><rect x="84" y="90" width="46" height="9" /></clipPath>
          <g clipPath="url(#town-display)">
            {[0, 1].map((k) => <text key={k} x={84 + (((k * 54 - t * 0.55) % 108) + 108) % 108 - 54} y="98" fontFamily="Barlow Condensed" fontWeight="700" fontSize="10" letterSpacing="1" fill={ORANGE}>ZENTRUM</text>)}
          </g>
          {/* windows with seats, poles and a sheen that moves with the ride */}
          <clipPath id="town-windows"><path d="M20 104 H50 V130 H20 Z M100 104 H130 V130 H100 Z M156 104 H168 Q172 104 172.6 108 L176 130 H156 Z" /></clipPath>
          <path d="M20 104 H50 V130 H20 Z M100 104 H130 V130 H100 Z M156 104 H168 Q172 104 172.6 108 L176 130 H156 Z" fill={SKY} />
          <g clipPath="url(#town-windows)">
            {[24, 37, 104, 117].map((sx) => <path key={sx} d={`M${sx} 131 V120 Q${sx} 116 ${sx + 4} 116 Q${sx + 8} 116 ${sx + 8} 120 V131 Z`} fill={BLUE} stroke={INK} strokeWidth="1.8" />)}
            <path d="M35 104 V131 M115 104 V131" stroke={YELLOW} strokeWidth="2" />
            {[0, 1, 2].map((k) => <path key={k} d={`M${((((k * 70 - x * 0.5) % 210) + 210) % 210) - 10} 100 l-14 34 h10 l14 -34 Z`} fill={PAPER} opacity="0.6" />)}
          </g>
          <path d="M20 104 H50 V130 H20 Z M100 104 H130 V130 H100 Z M156 104 H168 Q172 104 172.6 108 L176 130 H156 Z" fill="none" {...d} />
          <path d="M22 137 H52 M98 137 H130" stroke={RED} strokeWidth="4" strokeLinecap="round" />
          {/* doors: dark opening with warm light, two leaves with glass sliding aside */}
          {[56, 134].map((dx, k) => {
            const w = k ? 18 : 38;
            const leaf = w / 2;
            return (
              <g key={dx}>
                <rect x={dx} y="102" width={w} height="56" rx="2" fill={INK} />
                <rect x={dx + 2} y="104" width={w - 4} height="52" fill={YELLOW_L} />
                <path d={`M${dx + 2} 150 H${dx + w - 2} V156 H${dx + 2} Z`} fill={GREY} />
                <path d={`M${dx + w / 2} 104 V150`} stroke={RED} strokeWidth="2.4" />
                <clipPath id={`town-door-${k}`}><rect x={dx - leaf * 0.8} y="100" width={w + leaf * 1.6} height="60" /></clipPath>
                <g clipPath={`url(#town-door-${k})`}>
                  {[-1, 1].map((s) => (
                    <g key={s} transform={`translate(${s * open * leaf * 0.86} 0)`}>
                      <rect x={s < 0 ? dx : dx + leaf} y="102" width={leaf} height="56" rx="1.6" fill={PAPER} {...d} strokeWidth={2.6} />
                      <rect x={(s < 0 ? dx : dx + leaf) + 3} y="107" width={leaf - 6} height="32" rx="1.6" fill={SKY} stroke={INK} strokeWidth="1.6" />
                    </g>
                  ))}
                </g>
                <circle cx={dx + w / 2} cy="98" r="2" fill={open > 0.1 && open < 0.95 && t % 8 < 4 ? RED : "#5C1216"} stroke={INK} strokeWidth="1" />
              </g>
            );
          })}
          {/* lamps, stripe, bogies */}
          <path d="M172 140 Q178 140 178 146 Q178 150 172 150 Q168 150 168 145 Q168 140 172 140 Z" fill={YELLOW_L} {...d} strokeWidth={2.4} />
          <path d="M14 142 h7 v7 h-7 Z" fill={RED} {...d} strokeWidth={2.4} />
          <path d="M24 160 H78 L74 168 H28 Z M112 160 H166 L162 168 H116 Z" fill="#3A3F4B" {...d} />
          {[36, 66, 124, 154].map((wx) => (
            <g key={wx} transform={`translate(${wx} 165) rotate(${wheel})`}>
              <circle r="6.4" fill={STEEL} {...d} />
              <path d="M-4 0 H4 M0 -4 V4" stroke={INK} strokeWidth="1.6" />
            </g>
          ))}
        </g>
      </g>
      {/* stop sign */}
      <g transform={`rotate(${settle(t, 12, 40, 6, 0.4) + Math.sin(t / 19) * 0.6} 20 184)`} opacity={ease(t, 3, 8)}>
        <path d="M20 184 V40" {...o} strokeWidth={8} />
        <path d="M20 182 V41" stroke={STEEL} strokeWidth="3" />
        <circle cx="20" cy="26" r="19" fill={YELLOW} {...o} strokeWidth={4} />
        <circle cx="20" cy="26" r="14" fill="none" stroke={GREEN} strokeWidth="4" />
        <path d="M14.6 18.6 V33.4 M25.4 18.6 V33.4 M14.6 26 H25.4" stroke={GREEN} strokeWidth="4.2" strokeLinecap="round" />
        <rect x="9" y="62" width="22" height="30" rx="2" fill={PAPER} {...d} />
        <path d="M13 68 h14 M13 74 h10 M13 80 h14 M13 86 h7" stroke={BLUE} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <path d="M8 184 H32" {...o} strokeWidth={7} />
    </>
  );
};

/**
 * Döner: the spit turns in front of glowing heaters, the long knife runs down it, thin slices curl off and tumble into
 * the open bread, which fills with salad, tomato and onion, and gets its sauce.
 */
const DonerObject: Draw = ({ t }) => {
  const LOOP = 52;
  const c = t < 20 ? 0 : (t - 20) % LOOP;
  const n = Math.floor(Math.max(0, t - 20) / LOOP);
  const cut = t < 20 ? 0 : reach(c, [4, 30], [0, 1]);
  const lift = reach(c, [32, 50], [0, 1]);
  const kx = 118 + (t < 20 ? 14 : reach(c, [0, 5, 30, 36], [12, 0, 0, 12]));
  const ky = 48 + (cut - lift) * 48;
  const full = Math.min(1, n * 0.34 + (t < 20 ? 0 : cut * 0.34));
  const spin = (t * 1.1) % 24;
  const glow = 0.7 + Math.sin(t / 5) * 0.3;
  const SPIT = "M50 38 Q46 32 54 30 H112 Q120 32 116 38 L104 128 Q102 134 96 134 H70 Q64 134 62 128 Z";
  const sauce = reach(t, [20 + LOOP * 2, 20 + LOOP * 2 + 30], [0, 1]);
  return (
    <>
      <Ground />
      {/* stand, heaters behind */}
      <g opacity={ease(t, 0, 6)}>
        <rect x="20" y="16" width="20" height="134" rx="4" fill={STEEL} {...o} strokeWidth={4} />
        <path d="M34 19 H37.6 V147 H34 Z" fill={STEEL_D} {...none} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x="25" y={26 + i * 30} width="12" height="24" rx="3" fill="#4A1C0E" {...d} strokeWidth={2.4} />
            {[0, 1, 2, 3].map((r) => <path key={r} d={`M27.6 ${31 + i * 30 + r * 4.8} h7`} stroke={(r + Math.floor(t / 4)) % 3 ? ORANGE : YELLOW} strokeWidth="2.4" strokeLinecap="round" opacity={glow} />)}
          </g>
        ))}
        {[0, 1, 2].map((i) => <path key={i} d={`M43 ${48 + i * 30} q4 -4 7 0 t7 0`} fill="none" stroke={ORANGE} strokeWidth="2.6" strokeLinecap="round" opacity={0.3 + 0.5 * Math.max(0, Math.sin(t / 5 + i * 1.4))} transform={`translate(${Math.sin(t / 6 + i) * 2} 0)`} />)}
        <path d="M30 14 H92" {...o} strokeWidth={8} />
        <path d="M31 14 H91" stroke={STEEL} strokeWidth="3" />
      </g>
      {/* the spit: rounded cone with layers that travel round */}
      <g transform={`translate(0 ${(1 - back(t, 2, 15)) * -40})`} opacity={ease(t, 2, 7)}>
        <path d="M83 8 V150" {...o} strokeWidth={7} />
        <path d="M83 9 V150" stroke={STEEL} strokeWidth="2.4" />
        <path d={SPIT} fill="#A65E33" {...o} />
        <clipPath id="town-spit"><path d={SPIT} /></clipPath>
        <g clipPath="url(#town-spit)">
          <path d="M100 28 H122 V136 H92 Q104 90 100 28 Z" fill="#7E421F" />
          <path d="M46 28 H60 Q62 90 72 136 H58 Z" fill="#D07F4A" />
          {Array.from({ length: 11 }, (_, r) => (
            <g key={r}>
              <path d={`M44 ${40 + r * 9.4} Q83 ${48 + r * 9.4} 122 ${40 + r * 9.4}`} fill="none" stroke="#6B3417" strokeWidth="2.6" />
              {Array.from({ length: 6 }, (_, k) => {
                const q = ((k * 24 + spin + (r % 2) * 12) % 144) / 144;
                const a = q * Math.PI;
                const half = 34 - r * 1.35;
                return <path key={k} d={`M${83 - Math.cos(a) * half - 3 * Math.sin(a)} ${36 + r * 9.4 + Math.sin(a) * 4} q${4 * Math.sin(a) + 0.4} 3 ${8 * Math.sin(a) + 0.4} 0`} fill="none" stroke={(k + r) % 3 ? "#D99158" : "#F0B987"} strokeWidth="2.8" strokeLinecap="round" />;
              })}
            </g>
          ))}
        </g>
        <path d={SPIT} fill="none" {...o} />
        {/* tomato and pepper on top */}
        <path d="M66 30 Q66 14 83 14 Q100 14 100 30 Z" fill={RED} {...d} />
        <path d="M91 16.6 Q97.6 20 97.4 28.4 H91 Q94 22 91 16.6 Z" fill={RED_D} {...none} />
        <path d="M76 15 L83 7 L90 15 Q83 19 76 15 Z" fill={GREEN} {...d} strokeWidth={2.4} />
        {/* fat dripping */}
        {[0, 1].map((i) => {
          const q = ((t + i * 23) % 46) / 46;
          return <path key={i} d={`M${72 + i * 20} ${134 + q * q * 11} q2.4 4 0 5.4 q-2.4 -1.4 0 -5.4 Z`} fill={ORANGE} stroke={INK} strokeWidth="1" opacity={q < 0.95 ? 1 : 0} />;
        })}
      </g>
      <path d="M46 146 H122 L116 156 H52 Z" fill={STEEL} {...o} strokeWidth={4} />
      <path d="M54 150 H96" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      {/* counter */}
      <rect x="6" y="156" width="188" height="29" rx="3" fill={RED} {...o} />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${9 + i * 31} 170 h15.5 v12.6 h-15.5 Z`} fill={PAPER} />)}
      <path d="M8.6 170 H191.6" {...d} strokeWidth={2.4} />
      <path d="M8.6 158.6 H191.4 V167 H8.6 Z" fill={RED_D} {...none} opacity="0.5" />
      {/* slices curling off, following the knife down into the bread */}
      {t > 20 && [0, 1, 2, 3].map((i) => {
        const q = part(c, 8 + i * 6, 19);
        if (q <= 0 || q >= 1) return null;
        const y0 = 58 + i * 14;
        return <path key={i} d="M-9 -3 Q-3 -8 3 -3 T12 -2 L10 3 Q5 1 1 4 T-9 3 Z" fill={i % 2 ? "#A65E33" : "#C47A45"} {...d} strokeWidth={2.4} transform={`translate(${112 + q * (40 + i * 3)} ${y0 + q * q * (134 - y0) - Math.sin(q * Math.PI) * 9}) rotate(${q * 260 + i * 40})`} />;
      })}
      {/* bread: back half, filling that grows, front half */}
      <g transform={`translate(0 ${(1 - back(t, 8, 20)) * 26 + settle(c, 28, 12, 1.4, 0.9)})`} opacity={ease(t, 8, 13)}>
        <path d="M120 152 Q118 116 154 114 Q190 116 188 152 Z" fill={WOOD_L} {...o} strokeWidth={4} />
        <clipPath id="town-bread"><rect x="110" y="84" width="90" height="62" /></clipPath>
        <g clipPath="url(#town-bread)">
          <g transform={`translate(0 ${(1 - full) * 26})`}>
          <path d="M124 146 Q120 132 130 130 Q132 120 142 125 Q150 116 158 124 Q168 118 172 128 Q184 128 183 146 Z" fill={GREEN} {...d} />
          <path d="M132 134 q5 -5 9 0 M160 131 q5 -5 9 0" fill="none" stroke={MINT} strokeWidth="2.6" strokeLinecap="round" />
          {[[134, 137, -14], [153, 132, 6], [172, 138, 18]].map(([x, y, a]) => <path key={x} d="M-10 -3 Q-3 -8 3 -3 T12 -2 L10 4 Q5 2 1 5 T-10 4 Z" fill="#A65E33" {...d} strokeWidth={2.4} transform={`translate(${x} ${y}) rotate(${a})`} />)}
          <circle cx="145" cy="135" r="7.4" fill={RED} {...d} strokeWidth={2.4} />
          <path d="M141 133 h2 M146 131 h2 M145 137 h2" stroke={YELLOW_L} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M160 139 a7 7 0 0 1 14 0 M163 139 a4 4 0 0 1 8 0" fill="none" stroke="#B57BC8" strokeWidth="2.6" />
        </g>
        </g>
        <path d="M118 153 Q117 139 126 138 Q154 146 182 138 Q191 139 190 153 Q188 158 180 158 H128 Q120 158 118 153 Z" fill={WOOD} {...o} strokeWidth={4} />
        <path d="M172 141.6 Q188 138 187.4 152 Q186 155.6 180 155.6 H168 Q176 150 172 141.6 Z" fill={WOOD_D} {...none} />
        <path d="M126 147 q8 3 18 3" fill="none" stroke={WOOD_L} strokeWidth="3" strokeLinecap="round" />
        {[[136, 153], [150, 151], [163, 153], [156, 155]].map(([x, y]) => <path key={x} d={`M${x} ${y} l2 -1`} stroke={YELLOW_L} strokeWidth="2" strokeLinecap="round" />)}
        <path d="M130 131 q6 -7 12 0 t12 0 t12 0 t12 0" fill="none" stroke={INK} strokeWidth="6.6" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sauce} opacity={sauce > 0 ? 1 : 0} />
        <path d="M130 131 q6 -7 12 0 t12 0 t12 0 t12 0" fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sauce} opacity={sauce > 0 ? 1 : 0} />
      </g>
      {/* knife */}
      <g transform={`translate(${kx} ${ky + Math.sin(t * 1.1) * 2 * bell(cut)}) rotate(${-7 + bell(lift) * 9})`} opacity={ease(t, 10, 16)}>
        <path d="M-3 -34 Q6 -38 7 -26 L6 30 H-3 Z" fill={PAPER_D} {...o} strokeWidth={3.6} />
        <path d="M0 -30 V26" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-5 30 H9" {...o} strokeWidth={5} />
        <rect x="-3.4" y="31" width="11" height="25" rx="4" fill="#5B3420" {...o} strokeWidth={3.6} />
        <circle cx="2" cy="38" r="1.5" fill={STEEL} />
        <circle cx="2" cy="48" r="1.5" fill={STEEL} />
      </g>
    </>
  );
};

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
