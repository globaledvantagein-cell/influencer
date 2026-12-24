import React from "react";
import { interpolate } from "remotion";
import { clamp } from "./motion";
import { BLUE, BLUE_D, BLUE_L, GREEN, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, back, d, ease, none, o, type Draw } from "./objectStyle";

/** Object library, part: moving and living objects (suitcase, train, keys, flat …). Same drawing style as Objects.tsx (see objectStyle.tsx). */
const TYRE = "#2B2F38";

/** Suitcase: an upright ribbed hard-shell trolley lands, its stickers pop on, the telescopic handle extends, then it rolls (wheels spin, tag swings). */
const SuitcaseObject: Draw = ({ t }) => {
  const land = back(t, 0, 14);
  const wheelsIn = back(t, 6, 20);
  const guards = ease(t, 10, 22);
  const handle = back(t, 26, 44);
  const live = ease(t, 42, 54);
  const spin = Math.max(0, t - 42) * 13;
  const rise = 36 * handle;
  const bob = Math.sin(t / 5) * 0.8 * live;
  const swing = Math.sin(t / 7) * (5 + 8 * live);
  const pop = (delay: number) => back(t, delay, delay + 12);
  const wheel = (x: number) => (
    <g transform={`translate(${x} 176) scale(${wheelsIn})`}>
      <path d="M-8 -16 h16 v11 h-16 Z" fill={INK} {...none} />
      <circle r="9" fill={TYRE} {...o} strokeWidth={3} />
      <circle r="4.6" fill={GREY} {...none} />
      <path d="M-4.6 0 H4.6 M0 -4.6 V4.6" stroke={INK} strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${-spin})`} />
      <circle r="1.4" fill={PAPER} />
    </g>
  );
  const corners: [number, number][] = [
    [58, 62],
    [142, 62],
    [58, 166],
    [142, 166],
  ];
  return (
    <>
      <defs>
        <clipPath id="life-suitcase-shell">
          <rect x="58" y="62" width="84" height="104" rx="12" />
        </clipPath>
      </defs>
      {/* ground and motion marks */}
      <path d="M22 187 H178" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity={Math.min(1, land)} />
      <path d="M30 191.5 H170" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="10 14" strokeDashoffset={-spin * 0.25} opacity={0.45 * live} />
      <g transform={`translate(0 ${(1 - land) * -40})`} opacity={Math.min(1, land * 2.5)}>
        {wheel(72)}
        {wheel(128)}
        <g transform={`translate(0 ${bob})`}>
          {/* telescopic handle: two tubes with a collar and a grip */}
          <path d={`M84 ${58 - rise} V70 M116 ${58 - rise} V70`} stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <path d={`M84 ${58 - rise} V70 M116 ${58 - rise} V70`} stroke={GREY} strokeWidth="3.5" strokeLinecap="round" />
          <path d={`M80 ${61 - rise * 0.45} h8 M112 ${61 - rise * 0.45} h8`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <rect x="78" y={50 - rise} width="44" height="11" rx="5.5" fill={TYRE} {...o} strokeWidth={4} />
          <path d={`M85 ${53.5 - rise} H108`} stroke={GREY} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          {/* shell: fill, shade right and underside, ribs, highlight */}
          <rect x="58" y="62" width="84" height="104" rx="12" fill={BLUE} {...o} />
          <g clipPath="url(#life-suitcase-shell)">
            <rect x="126" y="62" width="16" height="104" fill={BLUE_D} />
            <rect x="58" y="155" width="84" height="11" fill={BLUE_D} />
            {[72, 86, 100, 114].map((x) => (
              <React.Fragment key={x}>
                <path d={`M${x} 76 V152`} stroke={BLUE_D} strokeWidth="3.5" strokeLinecap="round" />
                <path d={`M${x - 3} 78 V150`} stroke={BLUE_L} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
              </React.Fragment>
            ))}
            <path d="M58 114 H142" stroke={INK} strokeWidth="1.4" opacity="0.5" />
            {corners.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="17" fill={GREY} {...d} opacity={guards} />
            ))}
          </g>
          <rect x="58" y="62" width="84" height="104" rx="12" fill="none" {...o} />
          <path d="M65 84 V96 M82 68 H88" stroke={BLUE_L} strokeWidth="3" strokeLinecap="round" />
          {corners.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x + (x < 100 ? 7 : -7)} cy={y + (y < 100 ? 7 : -7)} r="1.5" fill={INK} opacity={guards} />
          ))}
          {/* lock plate */}
          <rect x="92" y="66" width="16" height="9" rx="2" fill={GREY} {...d} strokeWidth={2} />
          <circle cx="100" cy="70.5" r="1.4" fill={INK} />
          {/* travel stickers */}
          <g transform={`translate(81 100) scale(${pop(16)}) rotate(-12)`}>
            <circle r="11" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <circle r="7.5" fill="none" stroke={YELLOW_D} strokeWidth="1.5" />
            <path d="M-5 3 L-1 -4 L1.5 -0.5 L3 -2.5 L6 3 Z" fill={RED} {...none} />
            <path d="M-6 5 H6" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <g transform={`translate(108 136) scale(${pop(20)}) rotate(9)`}>
            <rect x="-14" y="-10" width="28" height="20" rx="2.5" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M-12.7 -8.7 H12.7 V-3 H-12.7 Z" fill={RED} {...none} />
            <path d="M-12.7 -3 H12.7" stroke={RED_D} strokeWidth="1.4" />
            <path d="M-9 2 H4 M-9 6 H0" stroke={INK} strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
            <circle cx="8.5" cy="4" r="2.6" fill={GREEN} />
          </g>
          {/* luggage tag on a cord */}
          <g transform={`rotate(${swing} 132 64)`} opacity={guards}>
            <path d="M132 64 V79" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M125 81 L132 75 L139 81 V100 H125 Z" fill={PAPER} {...d} strokeWidth={2.5} />
            <path d="M135.3 79.5 L137.7 81.6 V98.7 H135.3 Z" fill={PAPER_D} {...none} />
            <circle cx="132" cy="80.5" r="1.5" fill={INK} />
            <path d="M128 87 H135 M128 91 H135 M128 95 H132" stroke={INK} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
          </g>
        </g>
      </g>
    </>
  );
};

const TRAIN_BODY = "M14 72 H128 Q160 73 182 106 Q190 119 184 126 L178 132 H14 Z";

/** Train: a white high-speed train with a red stripe lowers onto its bogies, windows light up, the pantograph raises to the wire, then it runs (wheels turn, sleepers scroll). */
const TrainObject: Draw = ({ t }) => {
  const bogiesIn = back(t, 0, 12);
  const land = back(t, 6, 20);
  const raise = ease(t, 26, 42);
  const live = ease(t, 40, 52);
  const run = Math.max(0, t - 40);
  const bob = Math.sin(t / 6) * 0.7 * live;
  const headY = 65 - 36 * raise;
  const elbowY = 66 - 18 * raise;
  const isSparking = t > 44 && t % 9 < 3;
  const wheel = (x: number) => (
    <g transform={`translate(${x} 144)`}>
      <circle r="7.5" fill={TYRE} {...d} />
      <circle r="3.6" fill={GREY} {...none} />
      <path d="M-3.6 0 H3.6 M0 -3.6 V3.6" stroke={INK} strokeWidth="1.3" strokeLinecap="round" transform={`rotate(${run * 16})`} />
    </g>
  );
  const bogie = (x: number) => (
    <g transform={`translate(0 ${(1 - bogiesIn) * 10})`} opacity={Math.min(1, bogiesIn * 2.5)}>
      <path d={`M${x - 21} 133 H${x + 21} L${x + 16} 145 H${x - 16} Z`} fill={INK} {...none} />
      {wheel(x - 11)}
      {wheel(x + 11)}
      <path d={`M${x - 11} 144 H${x + 11}`} stroke={GREY} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
  return (
    <g transform="translate(0 20)">
      <defs>
        <clipPath id="life-train-body">
          <path d={TRAIN_BODY} />
        </clipPath>
      </defs>
      {/* overhead line: messenger wire, droppers, contact wire */}
      <g opacity={ease(t, 16, 26)}>
        <path d="M8 14 Q100 24 192 14" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M40 17 V26 M100 19 V26 M160 17 V26" stroke={INK} strokeWidth="1.2" />
        <path d="M8 26 H192" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* track: rail, scrolling sleepers, ballast line */}
      <g opacity={ease(t, 0, 8)}>
        <path d="M14 160 H186" stroke="#8A5A3A" strokeWidth="5" strokeDasharray="7 9" strokeDashoffset={run * 4} />
        <path d="M8 154.5 H192" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M8 166 H192" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      </g>
      {bogie(44)}
      {bogie(138)}
      <g transform={`translate(0 ${(1 - land) * -18 + bob})`} opacity={Math.min(1, land * 2.5)}>
        {/* roof equipment and pantograph */}
        <rect x="92" y="65" width="28" height="9" rx="2" fill={GREY} {...d} strokeWidth={2.5} />
        <rect x="38" y="67" width="34" height="7" rx="2" fill={GREY} {...d} strokeWidth={2.5} />
        <path d={`M46 67 L68 ${elbowY} L54 ${headY}`} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M43 ${headY + 2.5} l3 -2.5 H62 l3 2.5`} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="68" cy={elbowY} r="2.2" fill={GREY} stroke={INK} strokeWidth="1.2" />
        {isSparking ? <path d="M54 20 l1.6 4.4 l4.4 1.6 l-4.4 1.6 l-1.6 4.4 l-1.6 -4.4 l-4.4 -1.6 l4.4 -1.6 Z" fill={YELLOW} stroke={INK} strokeWidth="1" strokeLinejoin="round" /> : null}
        {/* gangway, underfloor box */}
        <rect x="8" y="80" width="8" height="48" fill={GREY} {...d} strokeWidth={2.5} />
        <rect x="72" y="130" width="38" height="9" rx="2" fill={GREY} {...d} strokeWidth={2.5} />
        {/* body: white shell, shaded skirt, roof tone, dark window band, red stripe */}
        <path d={TRAIN_BODY} fill={PAPER} {...o} />
        <g clipPath="url(#life-train-body)">
          <rect x="0" y="120" width="200" height="14" fill={PAPER_D} />
          <rect x="0" y="70" width="200" height="7" fill={PAPER_D} />
          <rect x="0" y="104" width="200" height="8" fill={RED} />
          <rect x="0" y="110" width="200" height="2" fill={RED_D} />
          <rect x="14" y="82" width="118" height="16" fill={TYRE} />
          <path d="M30 120 V132 M60 120 V132 M112 120 V132 M150 120 V132" stroke={INK} strokeWidth="1" opacity="0.35" />
          <path d="M164 102 Q176 112 178 132" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.45" />
        </g>
        {[20, 38, 56, 98, 116].map((x, i) => (
          <React.Fragment key={x}>
            <rect x={x} y="84.5" width="13" height="11" rx="1.5" fill={BLUE_D} {...none} />
            <rect x={x} y="84.5" width="13" height="11" rx="1.5" fill={YELLOW} {...none} opacity={ease(t, 16 + i * 3, 21 + i * 3)} />
            <path d={`M${x + 2} 93 l4 -6`} stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          </React.Fragment>
        ))}
        {/* door with window, seam, handle and step */}
        <rect x="75" y="80" width="18" height="46" rx="2" fill={PAPER} {...d} strokeWidth={2.5} />
        <rect x="75" y="104" width="18" height="8" fill={RED} stroke={INK} strokeWidth="1" />
        <rect x="79" y="84" width="10" height="13" rx="1.5" fill={BLUE_L} stroke={INK} strokeWidth="1.5" />
        <path d="M84 99 V125" stroke={INK} strokeWidth="1" opacity="0.5" />
        <path d="M88.5 115 v5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M73 132 H95" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
        {/* cab windscreen, headlight */}
        <path d="M138 82 H150 Q164 86 172 100 H138 Z" fill={TYRE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M146 86 Q156 88 163 96" fill="none" stroke={BLUE_L} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="178" cy="117" r="2.8" fill={live > 0.5 ? YELLOW : YELLOW_D} stroke={INK} strokeWidth="1.5" />
        <path d={TRAIN_BODY} fill="none" {...o} />
      </g>
    </g>
  );
};

const STUCCO = "#F6E3B4";
const STUCCO_D = "#E3C98C";
const STONE = "#D9C39A";
const WOOD = "#8A5A3A";

/**
 * Flat: a Berlin tenement house, built floor by floor the way these houses are laid out: a rusticated ground
 * floor with a corner shop, a street door and cellar lights, an ornate first floor (pediments, an iron balcony),
 * a plainer second floor, a dentil cornice and a slate mansard with dormers. Lamps come on room by room, then the
 * empty flat's hanging sign turns over to a green tick. A cat's tail swings on a sill and the street tree sways.
 */
const FlatObject: Draw = ({ t }) => {
  const floor = (delay: number) => {
    const p = back(t, delay, delay + 13);
    return { transform: `translate(0 ${(1 - p) * -34})`, opacity: Math.min(1, p * 3) };
  };
  const live = ease(t, 50, 62);
  const sway = Math.sin(t / 13) * 2.4;
  const turn = Math.cos(ease(t, 48, 60) * Math.PI); // 1 = blank side, -1 = tick side
  const lamp = (delay: number) => ease(t, delay, delay + 5);
  // a double casement window with its lamp, curtain, glazing bars, frame and sill
  const casement = (x: number, y: number, h: number, delay: number, hasCurtain = true) => (
    <g>
      <rect x={x - 2} y={y - 2} width="20" height={h + 4} fill={PAPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <rect x={x} y={y} width="16" height={h} fill={BLUE_D} />
      <path d={`M${x + 1.5} ${y + h * 0.55} L${x + 9} ${y + 1.5} H${x + 13} L${x + 1.5} ${y + h * 0.82} Z`} fill={BLUE_L} opacity="0.75" />
      <g opacity={lamp(delay)}>
        <rect x={x} y={y} width="16" height={h} fill={YELLOW} />
        <path d={`M${x + 16} ${y} V${y + h} H${x + 12} Z`} fill={YELLOW_D} opacity="0.6" />
        {hasCurtain && <path d={`M${x} ${y} H${x + 6} Q${x + 5} ${y + h * 0.6} ${x} ${y + h * 0.85} Z M${x + 16} ${y} H${x + 10} Q${x + 11} ${y + h * 0.6} ${x + 16} ${y + h * 0.85} Z`} fill={PAPER} opacity="0.92" />}
      </g>
      <path d={`M${x + 8} ${y} V${y + h} M${x} ${y + h * 0.32} H${x + 16}`} stroke={INK} strokeWidth="1.8" />
      <rect x={x - 4} y={y + h + 1} width="24" height="3.6" rx="1" fill={PAPER} stroke={INK} strokeWidth="1.6" />
    </g>
  );
  // geraniums in a sill box
  const flowers = (x: number, y: number) => (
    <g>
      {[0, 5, 10, 15].map((dx, i) => (
        <g key={dx}>
          <circle cx={x + dx + 1.5} cy={y - 1.5} r="3.2" fill={GREEN} />
          <circle cx={x + dx + 1.5 + Math.sin(t / 9 + i) * 0.4} cy={y - 4} r="2" fill={i % 2 ? RED : YELLOW} stroke={INK} strokeWidth="0.8" />
        </g>
      ))}
      <rect x={x - 2} y={y - 0.5} width="22" height="5.5" rx="1.2" fill={WOOD} stroke={INK} strokeWidth="1.6" />
    </g>
  );
  return (
    <>
      <defs>
        <clipPath id="life-flat-shop">
          <rect x="39" y="142" width="45" height="29" />
        </clipPath>
      </defs>
      {/* pavement and kerb */}
      <g opacity={ease(t, 0, 6)}>
        <path d="M10 180 H192" {...o} />
        <path d="M22 186 H46 M62 186 H98 M116 186 H152 M168 186 H182" stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
      </g>

      {/* ---- roof: slate mansard, dormers, chimneys, aerial ---- */}
      <g {...floor(20)}>
        <path d="M52 24 V9 H64 V24 M120 24 V12 H130 V24" fill={RED} {...d} strokeWidth={2.6} />
        <path d="M60 10 V23 M126.5 13 V23" stroke={RED_D} strokeWidth="3.4" />
        <path d="M50 9 H66 M118 12 H132" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M96 22 V6 M90 9 H102 M92 13 H100" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        {[0, 1].map((i) => {
          const p = ((t + i * 24) % 48) / 48;
          return <circle key={i} cx={58 + Math.sin(p * 5) * 3} cy={6 - p * 12} r={2 + p * 3.4} fill={PAPER} stroke={INK} strokeWidth="1.2" opacity={(1 - p) * live} />;
        })}
        <path d="M42 20 H140 L149 47 H33 Z" fill="#46526B" {...o} />
        <path d="M128 22.5 H138.5 L146 44.5 H131 Z" fill="#333D52" />
        {[27, 33, 39].map((y, r) => (
          <path key={y} d={`M${40 - r * 2} ${y} H${142 + r * 2}`} stroke="#6B7893" strokeWidth="1.3" strokeDasharray="6 2" strokeDashoffset={r * 4} />
        ))}
        {[56, 108].map((x, i) => (
          <g key={x}>
            <path d={`M${x - 2} 45 V31 Q${x + 9} 20 ${x + 20} 31 V45 Z`} fill={PAPER} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <rect x={x + 3} y="32" width="12" height="11" fill={BLUE_D} />
            <rect x={x + 3} y="32" width="12" height="11" fill={YELLOW} opacity={lamp(44 + i * 3)} />
            <path d={`M${x + 9} 32 V43 M${x + 3} 37 H${x + 15}`} stroke={INK} strokeWidth="1.5" />
          </g>
        ))}
      </g>

      {/* ---- second floor: plain casements ---- */}
      <g {...floor(14)}>
        <rect x="37" y="52" width="108" height="36" fill={STUCCO} {...o} />
        <rect x="132" y="54.5" width="10.5" height="31" fill={STUCCO_D} />
        {casement(46, 60, 20, 38)}
        {casement(83, 60, 20, 35)}
        {casement(120, 60, 20, 41)}
        {/* the cat on the middle sill */}
        <g>
          <path d="M86 81 Q85.5 74 90 73.5 L90 70.5 L92 72 H94.5 L96.5 70.5 V74 Q97.5 78 96.5 81 Z" fill={INK} />
          <circle cx="92" cy="74.4" r="0.7" fill={YELLOW} />
          <circle cx="94.8" cy="74.4" r="0.7" fill={YELLOW} />
          <path d={`M88 81 Q${84 + Math.sin(t / 10) * 2.5} 87 ${87 + Math.sin(t / 10) * 3} 92`} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
        {/* main cornice with dentils */}
        <rect x="30" y="45" width="122" height="7.5" fill={PAPER} {...d} />
        <path d="M34 55 H148" stroke={INK} strokeWidth="3.6" strokeDasharray="3 3.6" />
      </g>

      {/* ---- first floor: pediments, pilasters, iron balcony ---- */}
      <g {...floor(8)}>
        <rect x="37" y="90" width="108" height="42" fill={STUCCO} {...o} />
        <rect x="132" y="92.5" width="10.5" height="37" fill={STUCCO_D} />
        {[40, 72.5, 104.5, 139].map((x) => (
          <g key={x}>
            <rect x={x - 1} y="93" width="5" height="37" fill={PAPER} stroke={INK} strokeWidth="1.2" />
            <path d={`M${x - 2.5} 94 H${x + 5.5}`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ))}
        {casement(50, 102, 22, 28)}
        {casement(116, 102, 22, 32)}
        {/* balcony door behind the railing */}
        <rect x="80" y="100" width="22" height="31" fill={PAPER} stroke={INK} strokeWidth="2.2" />
        <rect x="82.5" y="102" width="17" height="29" fill={BLUE_D} />
        <rect x="82.5" y="102" width="17" height="29" fill={YELLOW} opacity={lamp(30)} />
        <path d="M91 102 V131 M82.5 109 H99.5" stroke={INK} strokeWidth="1.8" />
        {[
          [46, 74],
          [77, 105],
          [112, 140],
        ].map(([a, b]) => (
          <path key={a} d={`M${a} 99 L${(a + b) / 2} 92.5 L${b} 99 Z`} fill={PAPER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        ))}
        {flowers(49, 126)}
        {/* balcony: slab on scroll brackets, scrollwork railing, a box of greenery */}
        <path d="M76 134 q0 6 6 6 V134 Z M106 134 q0 6 -6 6 V134 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="71" y="130" width="40" height="4.6" rx="1" fill={PAPER} {...d} strokeWidth={2.4} />
        {[76, 81, 86, 91, 96, 101, 106].map((x, i) => (
          <path key={x} d={i % 2 ? `M${x} 119 q3 2.6 0 5.4 q-3 2.6 0 5.4` : `M${x} 118 V130`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        ))}
        <path d="M72.5 117.5 H109.5 M73 117.5 V130 M109 117.5 V130" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        {[77, 82, 100, 105].map((x, i) => (
          <circle key={x} cx={x} cy={115.6 + (i % 2)} r="3.4" fill={i % 2 ? "#17804A" : GREEN} stroke={INK} strokeWidth="1" />
        ))}
      </g>

      {/* ---- ground floor: rusticated stone, shop, street door, cellar lights ---- */}
      <g {...floor(0)}>
        <rect x="33" y="136" width="116" height="42" fill={STONE} {...o} />
        <rect x="136" y="138.5" width="10.5" height="37" fill="#BFA675" />
        <path d="M36 146 H146 M36 156 H146 M36 166 H146" stroke="#B79C6B" strokeWidth="1.4" />
        <path d="M90 137 V146 M94 146 V156 M90 156 V166 M94 166 V176 M133 137 V146 M138 146 V156 M133 156 V166" stroke="#B79C6B" strokeWidth="1.4" />
        <rect x="31" y="132.5" width="120" height="5.4" fill={PAPER} {...d} strokeWidth={2.6} />
        {/* shop window with loaves on a shelf, a lamp and a scalloped awning */}
        <rect x="38" y="141" width="47" height="31" fill={SKY} {...d} />
        <g clipPath="url(#life-flat-shop)">
          <rect x="39" y="142" width="45" height="29" fill={YELLOW_L} opacity={lamp(24)} />
          <path d="M39 165 H84" stroke={WOOD} strokeWidth="2.6" />
          {[46, 57, 68].map((x) => (
            <g key={x}>
              <path d={`M${x - 4.5} 163.6 Q${x - 4.5} 157 ${x} 157 Q${x + 4.5} 157 ${x + 4.5} 163.6 Z`} fill="#C98B4A" stroke={INK} strokeWidth="1.3" />
              <path d={`M${x - 2} 160.6 l1.6 -2 M${x + 0.8} 160.6 l1.6 -2`} stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
            </g>
          ))}
          <path d="M42 171 L54 142 H60 L48 171 Z" fill={PAPER} opacity="0.4" />
        </g>
        <path d="M75 142 V172" stroke={INK} strokeWidth="2.2" />
        <circle cx="79" cy="159" r="1.1" fill={INK} />
        <path d="M39 140 H84 L89 151 H34 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${39 + i * 9.6} 140.8 h4.6 l0.6 9.4 h-5.6 Z`} fill={BLUE} transform={`translate(${(i - 2) * 0.7} 0)`} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M${34 + i * 7.86} 151 a3.93 ${3.4 + Math.sin(t / 8 + i) * 0.5} 0 0 0 7.86 0 Z`} fill={i % 2 ? PAPER : BLUE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        ))}
        {/* street door: stone arch with keystone, fanlight, panels, steps */}
        <path d="M99 178 V152 A13.5 13.5 0 0 1 126 152 V178 Z" fill={PAPER} {...d} />
        <path d="M102.5 178 V153 A10 10 0 0 1 122.5 153 V178 Z" fill={GREEN} stroke={INK} strokeWidth="2" />
        <path d="M103.5 153 A9 9 0 0 1 121.5 153 Z" fill={BLUE_D} />
        <path d="M103.5 153 A9 9 0 0 1 121.5 153 Z" fill={YELLOW} opacity={lamp(26)} />
        <path d="M112.5 153 V144 M112.5 153 L106 146.6 M112.5 153 L119 146.6 M102.5 153 H122.5 M112.5 153 V178" stroke={INK} strokeWidth="1.5" />
        <path d="M105 157 h5 v7 h-5 Z M115 157 h5 v7 h-5 Z M105 167.5 h5 v7 h-5 Z M115 167.5 h5 v7 h-5 Z" fill="#17804A" stroke={INK} strokeWidth="1" />
        <circle cx="114.8" cy="166" r="1.3" fill={YELLOW} stroke={INK} strokeWidth="0.8" />
        <path d="M110.4 135.4 h4.2 l1.2 6.6 h-6.6 Z" fill={PAPER} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="96" y="175.5" width="33" height="4.5" rx="1" fill={PAPER_D} {...d} strokeWidth={2.2} />
        {/* bell panel with name strips; one button glows when the flat is taken */}
        <rect x="129" y="151" width="8.5" height="14" rx="1" fill={GREY} stroke={INK} strokeWidth="1.6" />
        {[153.6, 156.4, 159.2, 162].map((y, i) => (
          <g key={y}>
            <path d={`M130.6 ${y} h3.4`} stroke={PAPER} strokeWidth="1.3" />
            <circle cx="135.6" cy={y} r="0.8" fill={i === 1 && live > 0.5 ? YELLOW : INK} />
          </g>
        ))}
        <path d="M44 175.5 h9 M66 175.5 h9" stroke={INK} strokeWidth="3.4" />
      </g>

      {/* ---- hanging sign: blank card turns over to a tick ---- */}
      <g opacity={ease(t, 30, 36)} transform={`rotate(${Math.sin(t / 8) * 3} 24 96)`}>
        <path d="M37 96 H14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M37 104 Q30 103 28 96" fill="none" stroke={INK} strokeWidth="1.8" />
        <path d="M17 97 V102 M31 97 V102" stroke={INK} strokeWidth="1.6" />
        <g transform={`translate(24 0) scale(${Math.max(0.06, Math.abs(turn))} 1) translate(-24 0)`}>
          <rect x="11" y="102" width="26" height="24" rx="3" fill={turn > 0 ? PAPER : GREEN} {...d} />
          {turn > 0 ? (
            <path d="M16 110 H32 M16 115.5 H32 M16 121 H26" stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
          ) : (
            <path d="M17 114 L22 119.5 L31 108.5" fill="none" stroke={PAPER} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      </g>

      {/* ---- street tree with its guard ---- */}
      <g opacity={Math.min(1, back(t, 24, 38) * 2)} transform={`translate(172 180) scale(${back(t, 24, 38)}) translate(-172 -180)`}>
        <path d="M172 180 V132 M172 150 L163 140 M172 146 L180 136" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <path d="M172 180 V132 M172 150 L163 140 M172 146 L180 136" stroke={WOOD} strokeWidth="3.6" strokeLinecap="round" />
        <g transform={`rotate(${sway} 172 146)`}>
          <path d="M160 142 Q150 140 154 129 Q148 117 160 113 Q163 101 175 105 Q187 104 187 116 Q195 125 187 133 Q185 144 173 141 Q166 146 160 142 Z" fill={GREEN} {...o} strokeWidth={4} />
          <path d="M173 139 Q183 141 185 132 Q192 125 185 117 Q184 129 173 139 Z" fill="#17804A" />
          <path d="M159 122 Q160 114 167 111 M165 131 q4 -5 8 -1 M172 121 q4 -4 7 0" fill="none" stroke="#7FD3A2" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path d="M165 180 V166 M179 180 V166 M164 168 H180" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      {/* one leaf comes down now and then */}
      {live > 0.5 && (
        <path d="M0 0 q3 -4 6 0 q-3 3 -6 0 Z" fill={YELLOW} stroke={INK} strokeWidth="1" transform={`translate(${160 + Math.sin(t / 7) * 5} ${144 + ((t * 0.5) % 32)}) rotate(${Math.sin(t / 6) * 50})`} />
      )}
    </>
  );
};

/**
 * Bike: a Dutch-style city bike put together part by part (wheels, step-through frame, saddle and bars, basket
 * with bread and flowers), then ridden: the kickstand folds up, the crank and spokes turn, the chain runs in
 * its guard, the lamp comes on, the road slides by and the bell gives one ring.
 */
const BikeObject: Draw = ({ t }) => {
  const wheelsIn = back(t, 0, 13);
  const frameIn = back(t, 8, 22);
  const cockpitIn = back(t, 17, 30);
  const basketIn = back(t, 25, 38);
  const stand = ease(t, 40, 48);
  const live = ease(t, 44, 56);
  const run = Math.max(0, t - 44);
  const wheelTurn = run * 11;
  const crankTurn = 35 + run * 5;
  const bob = Math.sin(t / 5) * 0.6 * live;
  const ring = Math.max(0, 1 - Math.abs(t - 62) / 9);
  // a painted steel tube: ink edge, colour, a light line along its upper side
  const tube = (path: string, width = 5, color: string = BLUE) => (
    <>
      <path d={path} fill="none" stroke={INK} strokeWidth={width + 4.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" transform="translate(-0.9 -0.9)" />
    </>
  );
  const wheel = (cx: number, from: number) => (
    <g transform={`translate(${cx + (1 - wheelsIn) * from} 142) rotate(${wheelTurn + (1 - wheelsIn) * from * 2})`} opacity={Math.min(1, wheelsIn * 3)}>
      <circle r="33" fill="none" stroke={INK} strokeWidth="8" />
      <circle r="33" fill="none" stroke={TYRE} strokeWidth="4" />
      <circle r="33" fill="none" stroke={PAPER} strokeWidth="1.1" strokeDasharray="16 88" opacity="0.7" />
      <circle r="28" fill="none" stroke={GREY} strokeWidth="2.6" />
      <circle r="26.4" fill="none" stroke={INK} strokeWidth="0.9" />
      {/* tangential spokes: each leaves the hub flange at an angle, as on a real wheel */}
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const b = a + (i % 2 ? 0.75 : -0.75);
        return <path key={i} d={`M${Math.cos(b) * 4.4} ${Math.sin(b) * 4.4} L${Math.cos(a) * 26.6} ${Math.sin(a) * 26.6}`} stroke={INK} strokeWidth="0.95" />;
      })}
      <rect x="-3" y="-20" width="6" height="7" rx="1.6" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="-3" y="13" width="6" height="7" rx="1.6" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <path d="M0 -26 V-31" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <circle r="5.2" fill={GREY} stroke={INK} strokeWidth="2.2" />
      <circle r="1.7" fill={INK} />
    </g>
  );
  const pedal = (turn: number) => {
    const a = (turn * Math.PI) / 180;
    const x = 94 + Math.cos(a) * 15;
    const y = 146 + Math.sin(a) * 15;
    return (
      <g opacity={Math.min(1, frameIn * 2)}>
        <path d={`M94 146 L${x} ${y}`} stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
        <path d={`M94 146 L${x} ${y}`} stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
        <rect x={x - 6.5} y={y - 2.8} width="13" height="5.6" rx="1.8" fill={TYRE} stroke={INK} strokeWidth="2" />
        <path d={`M${x - 3.6} ${y} h7.2`} stroke={YELLOW} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <>
      {/* road */}
      <path d="M8 181 H192" {...o} opacity={ease(t, 0, 6)} />
      <path d="M12 188 H188" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeDasharray="18 13" strokeDashoffset={run * 5} opacity={0.42 * ease(t, 0, 6)} />
      {[64, 96, 118].map((y, i) => (
        <path key={y} d={`M${20 - ((run * 3 + i * 14) % 22)} ${y} h${13 - i * 2}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity={live * 0.35} />
      ))}
      {wheel(48, -46)}
      {wheel(154, 46)}
      {pedal(crankTurn + 180)}
      <g transform={`translate(0 ${(1 - frameIn) * -46 + bob})`} opacity={Math.min(1, frameIn * 2.5)}>
        {/* kickstand, folding back */}
        <g transform={`rotate(${stand * 74} 78 148)`}>
          <path d="M78 148 L70 178" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M78 148 L70 177" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* mudguards with stays, coat guard, rear lamp */}
        <path d="M48 104 L83 118 L78 140 L54 141 Z" fill={INK} opacity="0.14" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M50 141 L${54 + i * 6} ${107 + i * 2.6}`} stroke={INK} strokeWidth="0.9" opacity="0.7" />
        ))}
        {tube("M9.5 146 A38.5 38.5 0 0 1 79 119", 3.4)}
        {tube("M129 113 A38.5 38.5 0 0 1 192 134", 3.4)}
        <path d="M48 142 L13 130 M154 142 L186 121" stroke={INK} strokeWidth="1.6" />
        <rect x="6" y="136" width="7" height="9" rx="2" fill={RED} stroke={INK} strokeWidth="2" />
        <path d="M8 138.5 v3.6" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity={0.4 + 0.6 * live} />
        {/* luggage rack with a rolled blanket strapped on */}
        <path d="M22 101 H81 M27 101 L48 142 M66 101 L48 142" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <rect x="26" y="87" width="40" height="13" rx="6.5" fill={RED} {...d} />
        <path d="M30 97 H62" stroke={RED_D} strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="32.5" cy="93.5" r="3.4" fill="none" stroke={INK} strokeWidth="1.4" />
        <path d="M44 87.5 V100 M56 87.5 V100" stroke={WOOD} strokeWidth="3" />
        <path d="M42.4 91.5 h3.2 v3.4 h-3.2 Z M54.4 91.5 h3.2 v3.4 h-3.2 Z" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
        {/* frame: stays, seat tube, two swept step-through tubes, fork */}
        {tube("M48 142 L86 108", 3)}
        {tube("M48 142 L94 146", 3)}
        {tube("M134 98 Q118 128 94 146", 5.4)}
        {tube("M132 86 Q114 118 89 124", 4)}
        {tube("M94 146 L84 96", 5.4)}
        {tube("M136 100 Q142 120 154 142", 4.4)}
        {tube("M129 78 L136.5 102", 6.4)}
        <rect x="128.6" y="86" width="8.6" height="8" rx="2" fill={YELLOW} stroke={INK} strokeWidth="1.4" transform="rotate(-17 133 90)" />
        <circle cx="154" cy="142" r="3.6" fill={GREY} stroke={INK} strokeWidth="2" />
        {/* chain guard with the chain running in its window */}
        <path d="M46 135 L92 134 A12.5 12.5 0 0 1 94 158.6 L47 149 A7 7 0 0 1 46 135 Z" fill={PAPER} {...d} />
        <path d="M50 146.5 L92 155.6 A10 10 0 0 0 103 148 A12 12 0 0 1 94 157 L48 147.6 Z" fill={PAPER_D} />
        <path d="M56 138.6 H88" stroke={INK} strokeWidth="1.7" strokeDasharray="2.4 1.7" strokeDashoffset={-run * 1.6} />
        <circle cx="94" cy="146" r="7.6" fill={GREY} stroke={INK} strokeWidth="2.2" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={94 + Math.cos(((a + crankTurn) * Math.PI) / 180) * 4.6} cy={146 + Math.sin(((a + crankTurn) * Math.PI) / 180) * 4.6} r="1.1" fill={INK} />
        ))}
      </g>
      {pedal(crankTurn)}
      <circle cx="94" cy="146" r="2.6" fill={PAPER} stroke={INK} strokeWidth="1.6" opacity={Math.min(1, frameIn * 2)} />
      {/* sprung leather saddle on its post, stem, swept bars, grips, bell */}
      <g transform={`translate(0 ${(1 - cockpitIn) * -40 + bob})`} opacity={Math.min(1, cockpitIn * 2.5)}>
        <path d="M84 98 L81.6 84" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M84 97 L81.8 85" stroke={GREY} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M70 84 q3 -1.6 0 -3.2 q-3 -1.6 0 -3.2 M76 84 q3 -1.6 0 -3.2 q-3 -1.6 0 -3.2 M69 85 H86" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        <path d="M61 73 Q63 67 73 69 Q88 72 103 71 Q106 74 102 76.4 Q90 77 84 81 Q74 84 65 81 Q60 78 61 73 Z" fill={WOOD} {...d} />
        <path d="M66 72.6 Q76 72 90 74" fill="none" stroke="#C48A5C" strokeWidth="2" strokeLinecap="round" />
        <circle cx="66" cy="77.6" r="1" fill={YELLOW} />
        <circle cx="72" cy="79" r="1" fill={YELLOW} />
        <path d="M130 82 L126.5 66" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M130 81 L126.7 67" stroke={GREY} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M137 62 Q128 58 122 66 Q117 73 106 70" fill="none" stroke={INK} strokeWidth="6.6" strokeLinecap="round" />
        <path d="M137 62 Q128 58 122 66 Q117 73 108 70.6" fill="none" stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M114 71.6 L104 69.6" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M113.6 71.4 L104.4 69.6" stroke={WOOD} strokeWidth="4.6" strokeLinecap="round" />
        <path d="M118 74 Q112 79 105 77" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M128 64 Q140 76 136 98" fill="none" stroke={INK} strokeWidth="1.3" />
        <g transform={`rotate(${Math.sin(t * 1.8) * 12 * ring} 121 60)`}>
          <path d="M115.6 61 A5.6 5.6 0 0 1 126.8 61 Z" fill={YELLOW} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="121.2" cy="54.6" r="1.3" fill={INK} />
        </g>
        {ring > 0.15 && <path d="M111 53 l-5 -4 M121 48 v-6 M131 53 l4 -5" {...d} strokeWidth={2.4} opacity={ring} />}
      </g>
      {/* wicker basket with a baguette, flowers and a paper bag; head lamp under it */}
      <g transform={`translate(0 ${(1 - basketIn) * -38 + bob})`} opacity={Math.min(1, basketIn * 2.5)}>
        <g transform={`rotate(${Math.sin(t / 6) * 1.6 * live} 160 74)`}>
          <path d="M168 76 L182 44" stroke={INK} strokeWidth="12" strokeLinecap="round" />
          <path d="M168 76 L182 44" stroke="#D99A52" strokeWidth="7.4" strokeLinecap="round" />
          <path d="M172.6 63 l5 1 M175.6 56 l5 1 M178.6 49.4 l4.6 1" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" />
          {[
            [148, 52, RED],
            [156, 46, YELLOW],
            [163, 53, PAPER],
          ].map(([x, y, color], i) => (
            <g key={x} transform={`rotate(${Math.sin(t / 7 + i) * 4} 156 76)`}>
              <path d={`M156 76 Q${(Number(x) + 156) / 2 - 2} 64 ${x} ${y}`} fill="none" stroke="#17804A" strokeWidth="2.2" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Number(x) + Math.cos((a * Math.PI) / 180) * 3.6} cy={Number(y) + Math.sin((a * Math.PI) / 180) * 3.6} r="2.9" fill={String(color)} stroke={INK} strokeWidth="1" />
              ))}
              <circle cx={x} cy={y} r="2.2" fill={color === YELLOW ? RED : YELLOW} stroke={INK} strokeWidth="1" />
            </g>
          ))}
          <path d="M144 72 q-5 -5 1 -9 q5 3 3 9 Z M167 73 q6 -3 3 -9 q-6 2 -5 8 Z" fill={GREEN} stroke={INK} strokeWidth="1.3" />
        </g>
        <path d="M141 72 H183 L178 98 H147 Z" fill="#C48A5C" {...o} strokeWidth={4} />
        <path d="M171 74 H181 L176.5 96 H168 Z" fill="#A56C3F" />
        {[79, 85, 91].map((y, i) => (
          <path key={y} d={`M${143 + i * 1.3} ${y} H${181 - i * 1.3}`} stroke={WOOD} strokeWidth="2.4" strokeDasharray="4 2.4" strokeDashoffset={i * 3.2} />
        ))}
        <path d="M150 74 L152 97 M158 74 V97 M166 74 V97 M174 74 L172 97" stroke={INK} strokeWidth="0.9" opacity="0.55" />
        <path d="M139 72 H185" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M140 72 H184" stroke="#D9A574" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 2" />
        <path d="M160 102 L190 96 V116 Z" fill={YELLOW_L} opacity={live * 0.85} />
        <path d="M148 100 h8 a5 5 0 0 1 0 10 h-8 q-4 -5 0 -10 Z" fill={GREY} {...d} strokeWidth={2.4} />
        <path d="M157.4 101.6 v6.8" stroke={live > 0.4 ? YELLOW : PAPER} strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  );
};

const CANOPY_RIBS = [-84, -62, -24, 24, 62, 84]; // where the ribs meet the rim, measured from the shaft

/**
 * Umbrella (insurance): the canopy is pushed up the shaft and springs open, then the rain sets in. Drops burst on
 * the fabric, run down to the rib tips and drip off, and ring the puddles either side, while the house and the
 * insurance card underneath stay dry. Fabric panels follow the ribs; the stretchers and the runner are visible
 * inside, with a ferrule on top, ball tips on the rim and a turned crook handle.
 */
const UmbrellaObject: Draw = ({ t }) => {
  const rise = back(t, 0, 14);
  const open = back(t, 10, 28);
  const rain = ease(t, 26, 38);
  const homeIn = back(t, 22, 36);
  const cardIn = back(t, 30, 44);
  const gust = Math.sin(t / 15) * 1.8 * ease(t, 34, 50);
  const spread = 0.1 + 0.9 * open;
  // height of the fabric above x (the canopy is half an ellipse)
  const fabricY = (x: number) => 94 - 64 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 84) ** 2));
  const panel = (a: number, b: number) =>
    `M100 30 A${Math.abs(a)} 64 0 0 ${a < 0 ? 0 : 1} ${100 + a} 94 Q${100 + (a + b) / 2} ${94 - Math.abs(b - a) * 0.24} ${100 + b} 94 A${Math.abs(b)} 64 0 0 ${b < 0 ? 1 : 0} 100 30 Z`;
  const fills = [BLUE, BLUE, YELLOW, BLUE, BLUE_D];
  const drop = (x: number, y: number, size = 1) => (
    <path d={`M${x} ${y - 6 * size} Q${x + 4 * size} ${y} ${x} ${y + 2.6 * size} Q${x - 4 * size} ${y} ${x} ${y - 6 * size} Z`} fill={BLUE_L} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
  );
  return (
    <>
      {/* wet ground, two puddles with rings */}
      <g opacity={ease(t, 4, 14)}>
        <path d="M12 184 H188" {...o} />
        {[24, 176].map((x, i) => {
          const p = ((t + i * 11) % 22) / 22;
          return (
            <g key={x}>
              <ellipse cx={x} cy="180" rx="15" ry="4.4" fill={BLUE_L} stroke={INK} strokeWidth="2" opacity={rain} />
              <ellipse cx={x} cy="180" rx={2 + p * 10} ry={0.8 + p * 2.6} fill="none" stroke={PAPER} strokeWidth="1.4" opacity={rain * (1 - p)} />
            </g>
          );
        })}
      </g>
      {/* rain falling clear of the canopy */}
      <g opacity={rain}>
        {[9, 191, 5, 194].map((x, i) => (
          <g key={x}>{drop(x, 12 + ((t * 5.4 + i * 47) % 164), 0.95)}</g>
        ))}
      </g>
      {/* the house kept dry */}
      <g transform={`translate(62 184) scale(${homeIn}) translate(-62 -184)`} opacity={Math.min(1, homeIn * 2)}>
        <rect x="74" y="132" width="7" height="14" fill={RED} stroke={INK} strokeWidth="2.2" />
        <rect x="42" y="148" width="42" height="34" fill={PAPER} {...d} />
        <rect x="75" y="150" width="7.6" height="30.4" fill={PAPER_D} />
        <path d="M36 150 L63 128 L90 150 Z" fill={RED} {...d} />
        <path d="M63 130.6 L86.6 149 H63 Z" fill={RED_D} />
        <path d="M46 145 H80 M53 139.4 H73" stroke={INK} strokeWidth="1" opacity="0.45" />
        <circle cx="63" cy="141.6" r="3.4" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
        <rect x="47" y="156" width="11" height="11" fill={YELLOW} stroke={INK} strokeWidth="1.9" />
        <path d="M52.5 156 V167 M47 161.4 H58" stroke={INK} strokeWidth="1.3" />
        <path d="M45.4 168.6 H59.6" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="64" y="158" width="11" height="24" fill={BLUE} stroke={INK} strokeWidth="1.9" />
        <circle cx="72" cy="170.6" r="1" fill={YELLOW} />
      </g>
      {/* the insurance card, propped up, with chip, lines and a shield */}
      <g transform={`translate(148 184) rotate(${5 + (1 - cardIn) * 40}) scale(${cardIn}) translate(-140 -184)`} opacity={Math.min(1, cardIn * 2)}>
        <rect x="116" y="148" width="50" height="34" rx="4.4" fill={GREEN} {...d} />
        <path d="M154 149.6 H161 Q164.4 149.6 164.4 153 V177 Q164.4 180.4 161 180.4 H154 Z" fill="#17804A" />
        <path d="M121 153.4 H138" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="121" y="159" width="10" height="7.6" rx="1.4" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <path d="M121 162.8 H131 M126 159 V166.6" stroke={YELLOW_D} strokeWidth="0.9" />
        <path d="M121 171.4 H140 M121 175.8 H134" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
        <path d="M151.4 154.4 L161 157.4 V165 Q161 173 151.4 177 Q141.8 173 141.8 165 V157.4 Z" fill={RED} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M151.4 160 V171 M145.9 165.4 H156.9" stroke={PAPER} strokeWidth="3.6" />
      </g>
      <g transform={`translate(0 ${(1 - rise) * 60}) rotate(${gust} 100 176)`} opacity={Math.min(1, rise * 3)}>
        {/* shaft and crook handle */}
        <path d="M100 34 V150" stroke={INK} strokeWidth="7" />
        <path d="M100 34 V150" stroke={GREY} strokeWidth="2.8" />
        <path d="M100 142 V165 A9.6 9.6 0 0 0 119 165 V161" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
        <path d="M100 142 V165 A9.6 9.6 0 0 0 119 165 V161" fill="none" stroke={WOOD} strokeWidth="6" strokeLinecap="round" />
        <path d="M98.8 146 V164 A10 10 0 0 0 104 172.6" fill="none" stroke="#C48A5C" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M95 143.4 H105" stroke={YELLOW} strokeWidth="4" />
        <path d="M95 141 H105 M95 145.8 H105" stroke={INK} strokeWidth="1.4" />
        {/* inside of the canopy, stretchers and runner */}
        <g transform={`translate(100 0) scale(${spread} 1) translate(-100 0)`}>
          <path d="M16 94 Q100 74 184 94 Q100 112 16 94 Z" fill="#12306E" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        </g>
        {CANOPY_RIBS.map((dx) => (
          <path key={dx} d={`M100 ${132 - open * 24} L${100 + dx * 0.62 * spread} ${92 - Math.abs(dx) * 0.05}`} stroke={GREY} strokeWidth="1.9" strokeLinecap="round" />
        ))}
        <rect x="95" y={128 - open * 24} width="10" height="9" rx="2" fill={TYRE} stroke={INK} strokeWidth="1.8" />
        {/* fabric panels between the ribs */}
        <g transform={`translate(100 30) scale(${spread} ${1.25 - 0.25 * open}) translate(-100 -30)`}>
          {fills.map((fill, i) => (
            <path key={i} d={panel(CANOPY_RIBS[i], CANOPY_RIBS[i + 1])} fill={fill} {...d} strokeWidth={3.4} />
          ))}
          <path d="M100 30 A62 64 0 0 1 162 94 Q150 88 143 86 A48 60 0 0 0 100 30 Z" fill={BLUE_D} opacity="0.75" />
          <path d="M100 30 A24 64 0 0 1 124 94 Q117 88.6 112 86.6 A14 58 0 0 0 100 30 Z" fill={YELLOW_D} opacity="0.7" />
          <path d="M34 70 Q44 48 66 39" fill="none" stroke={BLUE_L} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M86 52 Q84 62 83 74" fill="none" stroke={YELLOW_L} strokeWidth="3.4" strokeLinecap="round" />
          {/* hem stitching */}
          {CANOPY_RIBS.slice(0, -1).map((a, i) => (
            <path key={a} d={`M${100 + a} 90 Q${100 + (a + CANOPY_RIBS[i + 1]) / 2} ${90 - (CANOPY_RIBS[i + 1] - a) * 0.24} ${100 + CANOPY_RIBS[i + 1]} 90`} fill="none" stroke={PAPER} strokeWidth="1.1" strokeDasharray="2.6 2.4" opacity="0.75" />
          ))}
          <path d="M16 94 A84 64 0 0 1 184 94" fill="none" {...o} />
          {CANOPY_RIBS.map((dx) => (
            <circle key={dx} cx={100 + dx} cy="95.4" r="3" fill={YELLOW} stroke={INK} strokeWidth="1.7" />
          ))}
        </g>
        {/* cap and ferrule */}
        <path d="M91 33 Q100 24 109 33 Z" fill={INK} />
        <path d="M100 28 V13" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
        <path d="M100 26 V15" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {/* rain meeting the fabric: a drop falls, then bursts where it lands */}
      <g opacity={rain}>
        {[30, 56, 84, 122, 146, 170].map((x, i) => {
          const land = fabricY(x) - 3;
          const p = ((t + i * 7) % 20) / 20;
          const fall = Math.min(1, p / 0.62);
          const burst = Math.max(0, (p - 0.62) / 0.38);
          return burst === 0 ? (
            <g key={x} opacity={Math.min(1, fall * 4)}>{drop(x, land - 34 + fall * 34, 0.8)}</g>
          ) : (
            <path key={x} d={`M${x - 3 - burst * 5} ${land - 2 - burst * 4} l-3 -2.6 M${x} ${land - 5 - burst * 6} v-3.6 M${x + 3 + burst * 5} ${land - 2 - burst * 4} l3 -2.6`} stroke={BLUE} strokeWidth="2.2" strokeLinecap="round" opacity={1 - burst} />
          );
        })}
        {/* drips off the two outer rib tips, clear of what stands underneath */}
        {[16, 184].map((x, i) => {
          const p = ((t + i * 13) % 28) / 28;
          return p > 0.3 ? <g key={x}>{drop(x, 100 + ((p - 0.3) / 0.7) ** 2 * 76, 0.75)}</g> : <circle key={x} cx={x} cy={99 + p * 6} r={1 + p * 6} fill={BLUE_L} stroke={INK} strokeWidth="1.2" />;
        })}
      </g>
    </>
  );
};

/**
 * University: a classicist main building goes up from the middle outwards (steps, arcade and pediment, then the
 * two wings, then the clock tower with its copper dome). The clock hands sweep to their time, lights come on along
 * the lecture rooms, the banners unroll and stir, and graduates' caps are thrown up from the steps.
 */
const UniversityObject: Draw = ({ t }) => {
  const steps = back(t, 0, 10);
  const middle = back(t, 5, 18);
  const wings = back(t, 13, 27);
  const tower = back(t, 20, 34);
  const banners = ease(t, 32, 44);
  const clock = ease(t, 30, 52);
  const lamp = (i: number) => ease(t, 34 + i * 2, 39 + i * 2);
  const COPPER = "#5DB7A3";
  const COPPER_D = "#3C8E7C";
  const roomWindow = (x: number, y: number, i: number, isArched: boolean) => {
    const shape = isArched ? `M${x} ${y + 17} V${y + 5} A4.5 4.5 0 0 1 ${x + 9} ${y + 5} V${y + 17} Z` : `M${x} ${y} H${x + 9} V${y + 13} H${x} Z`;
    return (
      <g key={`${x}-${y}`}>
        <path d={shape} fill={BLUE_D} stroke={PAPER} strokeWidth="5" />
        <path d={shape} fill={BLUE_D} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <path d={shape} fill={YELLOW} opacity={lamp(i)} />
        <path d={`M${x + 4.5} ${isArched ? y + 1 : y} V${y + (isArched ? 17 : 13)} M${x} ${y + (isArched ? 8 : 5)} H${x + 9}`} stroke={INK} strokeWidth="1.2" />
        <path d={`M${x - 2.4} ${y + (isArched ? 18.6 : 14.6)} H${x + 11.4}`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  };
  // both wings are drawn left-handed; the right one is placed by an offset so the light stays on the same side
  const wing = (x: number, side: 1 | -1, first: number) => (
    <g transform={`translate(${(1 - wings) * side * 34} 0)`} opacity={Math.min(1, wings * 2.5)}>
      <rect x={x} y="106" width="60" height="66" fill={STUCCO} {...o} />
      <rect x={x + 51} y="108.5" width="6.6" height="61" fill={STUCCO_D} />
      <path d={`M${x + 3} 90 H${x + 57} L${x + 63} 104 H${x - 3} Z`} fill="#46526B" {...o} strokeWidth={4} />
      <path d={`M${x + 1} 95 H${x + 59} M${x - 1} 99.6 H${x + 61}`} stroke="#6B7893" strokeWidth="1.2" strokeDasharray="5 2" />
      {[16, 38].map((dx) => (
        <path key={dx} d={`M${x + dx} 101 V95.4 L${x + dx + 4} 91.6 L${x + dx + 8} 95.4 V101 Z`} fill={YELLOW} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      ))}
      <rect x={x - 4} y="103" width="68" height="6" fill={PAPER} {...d} strokeWidth={2.4} />
      <path d={`M${x} 111 H${x + 60}`} stroke={INK} strokeWidth="2.4" strokeDasharray="2.4 2.8" />
      <path d={`M${x + 2} 140.4 H${x + 58}`} stroke={PAPER} strokeWidth="3.4" />
      <path d={`M${x + 2} 142.8 H${x + 58}`} stroke={INK} strokeWidth="1.2" />
      {[7, 25.5, 44].map((dx, i) => roomWindow(x + dx, 118, first + i, true))}
      {[7, 25.5, 44].map((dx, i) => roomWindow(x + dx, 149, first + 3 + i, false))}
      <path d={`M${x + 2} 168.6 H${x + 58}`} stroke={STONE} strokeWidth="5" />
    </g>
  );
  const banner = (x: number, fill: string, shade: string, phase: number) => {
    const sway = Math.sin(t / 9 + phase) * 1.8;
    const bottom = 116 + 40 * banners;
    return (
      <g opacity={Math.min(1, banners * 4)}>
        <path d={`M${x} 114 H${x + 10} L${x + 10 + sway} ${bottom} L${x + 5 + sway} ${bottom - 4} L${x + sway} ${bottom} Z`} fill={fill} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={`M${x + 7} 115 H${x + 9} L${x + 9 + sway} ${bottom - 2} L${x + 7 + sway} ${bottom - 4} Z`} fill={shade} />
        <path d={`M${x - 2} 114 H${x + 12}`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  };
  const thrownCap = (x: number, delay: number, drift: number) => {
    const p = ((t - 50 - delay) % 46) / 30;
    if (t < 50 + delay || p > 1) return null;
    const height = Math.sin(p * Math.PI) * 96;
    return (
      <g key={x} transform={`translate(${x + drift * p} ${168 - height}) rotate(${p * 330 * Math.sign(drift)}) scale(1.25)`}>
        {/* paper-white edge, so a black cap reads against the building */}
        <path d="M-10 -1 L0 -6 L10 -1 L5 2 V5 Q0 8 -5 5 V2 Z" fill={PAPER} stroke={PAPER} strokeWidth="5" strokeLinejoin="round" />
        <path d="M-5 0 V4 Q0 7 5 4 V0" fill={INK} stroke={INK} strokeWidth="1.4" />
        <path d="M-10 -1 L0 -6 L10 -1 L0 4 Z" fill={TYRE} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M0 -1 L7.5 1 V6" fill="none" stroke={YELLOW} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <>
      <path d="M6 184 H194" {...o} opacity={ease(t, 0, 6)} />
      {wing(10, 1, 0)}
      {wing(130, -1, 6)}
      {/* ---- clock tower: belfry, dial, copper dome, lantern, weather cock ---- */}
      <g transform={`translate(0 ${(1 - tower) * -38})`} opacity={Math.min(1, tower * 2.5)}>
        <path d="M100 18 V5 M95 9 H105" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <g transform={`translate(100 5) scale(${Math.cos(t / 16)} 1)`}>
          <path d="M-8 0 L6 -3.4 L3.4 0 L6 3.4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        </g>
        <rect x="95" y="16" width="10" height="9" fill={PAPER} stroke={INK} strokeWidth="2.2" />
        <path d="M98.4 18 V24 M101.6 18 V24" stroke={INK} strokeWidth="1.3" />
        <path d="M81 43 Q82 25 100 23 Q118 25 119 43 Z" fill={COPPER} {...o} strokeWidth={4} />
        <path d="M103 25.6 Q115 28 116.6 41 H109 Q109 31 103 25.6 Z" fill={COPPER_D} />
        <path d="M93 41 Q92 31 99 25.6 M86 40 Q87 32 92 28.6" fill="none" stroke="#A9E2D5" strokeWidth="1.7" strokeLinecap="round" />
        <rect x="82" y="46" width="36" height="44" fill={STUCCO} {...o} strokeWidth={4} />
        <rect x="110" y="48" width="6" height="40" fill={STUCCO_D} />
        <rect x="78" y="42" width="44" height="5.4" fill={PAPER} {...d} strokeWidth={2.4} />
        <path d="M85 50 V88 M115 50 V88" stroke={PAPER} strokeWidth="2.6" />
        <circle cx="100" cy="64" r="13" fill={PAPER} {...d} />
        <circle cx="100" cy="64" r="9.8" fill="none" stroke={YELLOW_D} strokeWidth="1.2" />
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d="M100 53 V55" stroke={INK} strokeWidth={i % 3 ? 1 : 2} transform={`rotate(${i * 30} 100 64)`} />
        ))}
        <path d="M100 64 V57.6" stroke={INK} strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${clock * 300} 100 64)`} />
        <path d="M100 64 V55" stroke={RED} strokeWidth="1.7" strokeLinecap="round" transform={`rotate(${clock * 1440 + Math.max(0, t - 52) * 0.6} 100 64)`} />
        <circle cx="100" cy="64" r="1.7" fill={INK} />
      </g>
      {/* ---- middle block: pediment with an open book, columns, arcade ---- */}
      <g transform={`translate(0 ${(1 - middle) * -30})`} opacity={Math.min(1, middle * 2.5)}>
        <rect x="68" y="108" width="64" height="66" fill={STUCCO} {...o} />
        <path d="M62 107 L100 82 L138 107 Z" fill={PAPER} {...o} />
        <path d="M102 87 L131 105 H102 Z" fill={PAPER_D} />
        <path d="M100 103 Q94 98.6 87 100.4 V92.4 Q95 91 100 95.4 Q105 91 113 92.4 V100.4 Q106 98.6 100 103 Z" fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M100 95.4 V103" stroke={INK} strokeWidth="1.4" />
        <rect x="64" y="107" width="72" height="8" fill={PAPER} {...d} strokeWidth={2.6} />
        <path d="M74 111 H126" stroke={GREY} strokeWidth="2.2" strokeDasharray="7 2.6" />
        {/* first-floor hall windows */}
        {[78.4, 95.5, 112.6].map((x, i) => roomWindow(x, 121, 12 + i, false))}
        {/* arcade: three arches, the middle one with the doors */}
        <path d="M70 141.4 H130" stroke={PAPER} strokeWidth="3.6" />
        <path d="M70 143.6 H130" stroke={INK} strokeWidth="1.2" />
        {[75, 93, 111].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 174 V155 A7 7 0 0 1 ${x + 14} 155 V174 Z`} fill={i === 1 ? WOOD : "#12306E"} stroke={INK} strokeWidth="2.2" />
            {i === 1 ? (
              <>
                <path d="M94 155 A6 6 0 0 1 106 155 Z" fill={YELLOW} opacity={lamp(0)} />
                <path d="M93 155.6 H107 M100 155.6 V174" stroke={INK} strokeWidth="1.5" />
                <circle cx="98" cy="165" r="0.9" fill={YELLOW} />
                <circle cx="102" cy="165" r="0.9" fill={YELLOW} />
              </>
            ) : (
              <path d={`M${x + 7} 149 v4`} stroke={YELLOW} strokeWidth="2.4" strokeLinecap="round" opacity={lamp(2)} />
            )}
          </g>
        ))}
        {[70.6, 88.6, 106.6, 124.6].map((x) => (
          <g key={x}>
            <rect x={x} y="116.4" width="4.8" height="57" fill={PAPER} stroke={INK} strokeWidth="1.4" />
            <path d={`M${x + 3.6} 118 V172`} stroke={PAPER_D} strokeWidth="1.5" />
            <path d={`M${x - 1.2} 117.6 h7.2 M${x - 1.2} 172 h7.2`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {banner(59, BLUE, BLUE_D, 0)}
      {banner(131, RED, RED_D, 1.6)}
      {/* steps */}
      <g transform={`translate(100 184) scale(${steps} 1) translate(-100 -184)`}>
        <rect x="67" y="172" width="66" height="4.6" fill={PAPER} {...d} strokeWidth={2.2} />
        <rect x="62" y="176" width="76" height="4.6" fill={PAPER} {...d} strokeWidth={2.2} />
        <rect x="57" y="180" width="86" height="4.6" fill={PAPER} {...d} strokeWidth={2.2} />
        <path d="M118 174.4 H131 M122 178.4 H136 M126 182.4 H141" stroke={PAPER_D} strokeWidth="2.4" />
      </g>
      {/* clipped bay trees */}
      {[46, 154].map((x) => (
        <g key={x} transform={`translate(${x} 184) scale(${wings}) translate(${-x} -184)`}>
          <path d={`M${x} 176 V166`} stroke={INK} strokeWidth="3" />
          <circle cx={x} cy="161" r="7.4" fill={GREEN} {...d} strokeWidth={2.6} />
          <path d={`M${x + 1.6} 154.8 A6.2 6.2 0 0 1 ${x + 1.6} 167.2 A9 9 0 0 0 ${x + 1.6} 154.8 Z`} fill="#17804A" />
          <path d={`M${x - 5} 175 H${x + 5} L${x + 3.6} 183 H${x - 3.6} Z`} fill={RED} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        </g>
      ))}
      {thrownCap(84, 0, -26)}
      {thrownCap(100, 5, 8)}
      {thrownCap(116, 10, 28)}
    </>
  );
};

/**
 * Books: three cloth-bound volumes drop onto a pile, a fourth opens on top and its pages turn over one by one,
 * letters of the German alphabet lifting off as they pass. A ribbon hangs from the open book and a pencil leans
 * against the pile.
 */
const BooksObject: Draw = ({ t }) => {
  const drop = (delay: number) => {
    const p = back(t, delay, delay + 12);
    return { transform: `translate(0 ${(1 - p) * -52}) rotate(${(1 - p) * -7} 100 150)`, opacity: Math.min(1, p * 3) };
  };
  const open = ease(t, 26, 40);
  const live = ease(t, 40, 52);
  const breath = Math.sin(t / 14) * 0.8 * live;
  // a closed book lying flat, spine towards us
  const volume = (x: number, y: number, width: number, height: number, cover: string, shade: string, light: string, bands: number[]) => (
    <g>
      <path d={`M${x + 6} ${y + 3} H${x + width} V${y + height - 3} H${x + 6} Z`} fill={PAPER} stroke={INK} strokeWidth="2.4" />
      {[0.34, 0.5, 0.66].map((k) => (
        <path key={k} d={`M${x + width - 26} ${y + height * k} H${x + width - 1.4}`} stroke={GREY} strokeWidth="1" />
      ))}
      <path d={`M${x + width + 3} ${y} H${x + 9} Q${x} ${y} ${x} ${y + height / 2} Q${x} ${y + height} ${x + 9} ${y + height} H${x + width + 3}`} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${x + width + 2} ${y} H${x + 9} Q${x} ${y} ${x} ${y + height / 2} Q${x} ${y + height} ${x + 9} ${y + height} H${x + width + 2}`} fill="none" stroke={cover} strokeWidth="2.8" strokeLinecap="round" />
      <path d={`M${x + 9} ${y} H${x + width - 28} V${y + height} H${x + 9} Q${x} ${y + height} ${x} ${y + height / 2} Q${x} ${y} ${x + 9} ${y} Z`} fill={cover} />
      <path d={`M${x + 2.4} ${y + height * 0.62} H${x + width - 28} V${y + height} H${x + 9} Q${x + 3.4} ${y + height} ${x + 2.4} ${y + height * 0.62} Z`} fill={shade} />
      <path d={`M${x + 10} ${y + 3.2} H${x + width - 34}`} stroke={light} strokeWidth="2" strokeLinecap="round" />
      <path d={`M${x + width - 28} ${y} V${y + height}`} stroke={INK} strokeWidth="2.2" />
      {bands.map((dx) => (
        <g key={dx}>
          <path d={`M${x + dx} ${y + 1} V${y + height - 1} M${x + dx + 4} ${y + 1} V${y + height - 1}`} stroke={YELLOW} strokeWidth="1.8" />
        </g>
      ))}
      <rect x={x + width * 0.34} y={y + height * 0.28} width={width * 0.24} height={height * 0.44} rx="1.6" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <path d={`M${x + width * 0.38} ${y + height / 2} h${width * 0.16}`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
  const pageLines = (from: number, to: number, y: number) =>
    [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${from} ${y + i * 6.4} Q${(from + to) / 2} ${y - 3.4 + i * 6.4} ${i === 4 ? (from + to) / 2 : to} ${y - 0.6 + i * 6.4}`} fill="none" stroke={GREY} strokeWidth="1.9" strokeLinecap="round" />);
  // the page in the air: 0 = lying on the right, 1 = lying on the left
  const flip = t < 46 ? 0 : ((t - 46) % 34) / 34;
  const angle = Math.cos(EASE_FLIP(flip) * Math.PI);
  const lift = Math.sin(EASE_FLIP(flip) * Math.PI) * 26;
  const tipX = 100 + angle * 72;
  return (
    <>
      <path d="M12 184 H188" {...o} opacity={ease(t, 0, 6)} />
      <g {...drop(0)}>{volume(26, 162, 142, 19, RED, RED_D, "#FF8A8F", [14, 98])}</g>
      <g {...drop(7)}>{volume(36, 142, 126, 17, GREEN, "#17804A", "#7FD3A2", [12, 84])}</g>
      <g {...drop(14)}>{volume(30, 122, 134, 17, BLUE, BLUE_D, BLUE_L, [13, 92])}</g>
      {/* pencil */}
      <g opacity={ease(t, 30, 36)}>
        <path d="M170 180 L186 146" stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
        <path d="M171.4 177 L184 150" stroke={YELLOW} strokeWidth="4.6" />
        <path d="M172.4 177.4 L185 150.4" stroke={YELLOW_D} strokeWidth="1.6" />
        <path d="M184 150 L186 146" stroke={RED} strokeWidth="4.6" strokeLinecap="round" />
      </g>
      <g {...drop(21)}>
        <g transform={`translate(0 ${breath})`}>
          {/* cover boards, page blocks, pages */}
          <path d={`M100 116 Q${64} ${108 - open * 2} ${24 + (1 - open) * 60} 114 V${58 + (1 - open) * 6} Q64 50 100 60 Q136 50 ${176 - (1 - open) * 60} ${58 + (1 - open) * 6} V114 Q136 ${108 - open * 2} 100 116 Z`} fill={YELLOW} {...o} />
          <g opacity={ease(t, 34, 39)}>
            <path d="M100 113 Q64 102 29 108 V54 Q64 45 100 58 Z" fill={PAPER} {...d} strokeWidth={2.4} />
            <path d="M100 113 Q136 102 171 108 V54 Q136 45 100 58 Z" fill={PAPER} {...d} strokeWidth={2.4} />
            <path d="M100 112 Q136 101 171 107 M100 110 Q136 98.6 171 104.4 M100 112 Q64 101 29 107 M100 110 Q64 98.6 29 104.4" fill="none" stroke={GREY} strokeWidth="1.1" />
            <path d="M100 58 Q92 54.4 86 53 V104 Q94 107 100 111 Z" fill={PAPER_D} />
            <path d="M100 58 Q103 56.6 106 55.4 V108 Q103 109.6 100 111 Z" fill={PAPER_D} />
            {/* left page: drawn initial and text; right page: a small picture and text */}
            <rect x="37" y="57" width="15" height="16" rx="1.6" fill={RED} stroke={INK} strokeWidth="1.6" />
            <text x="44.5" y="70" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="14" fill={PAPER}>
              Ä
            </text>
            <path d="M57 60 Q70 57 82 59 M57 66.6 Q70 63.6 78 65" fill="none" stroke={GREY} strokeWidth="1.9" strokeLinecap="round" />
            {pageLines(37, 81, 80)}
            <rect x="133" y="56" width="29" height="20" rx="1.6" fill={SKY} stroke={INK} strokeWidth="1.6" />
            <path d="M134 75 L142 65 L148 71 L153 66 L161 75 Z" fill={GREEN} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
            <circle cx="156" cy="61" r="2.4" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
            <path d="M112 61 Q120 57.6 127 57.4 M112 67.4 Q120 64 127 63.8 M112 73.8 Q118 71.4 124 70.8" fill="none" stroke={GREY} strokeWidth="1.9" strokeLinecap="round" />
            {pageLines(112, 163, 82)}
            {/* the turning page */}
            {flip > 0 && flip < 1 && (
              // once it has landed it becomes the left page: it dissolves into it instead of snapping back
              <g opacity={interpolate(flip, [0.62, 0.86], [1, 0], clamp)}>
                <path d={`M100 111 Q${(100 + tipX) / 2} ${104 - lift} ${tipX} ${107 - lift} V${53 - lift} Q${(100 + tipX) / 2} ${50 - lift} 100 58 Z`} fill={angle > 0 ? PAPER : "#F1F4F9"} {...d} strokeWidth={2.2} />
                {Math.abs(angle) > 0.25 &&
                  [0, 1, 2, 3].map((i) => (
                    <path key={i} d={`M${100 + (tipX - 100) * 0.2} ${70 + i * 9 - lift * 0.4} L${100 + (tipX - 100) * 0.82} ${66 + i * 9 - lift * 0.9}`} stroke={GREY} strokeWidth="1.8" strokeLinecap="round" />
                  ))}
              </g>
            )}
            <path d="M100 58 V113" stroke={INK} strokeWidth="2.6" />
          </g>
          {/* ribbon */}
          <path d={`M104 112 Q${108 + Math.sin(t / 8) * 2} 124 ${105 + Math.sin(t / 8) * 3} 140 L${109 + Math.sin(t / 8) * 3} 136 L${113 + Math.sin(t / 8) * 3} 140 Q${115 + Math.sin(t / 8) * 2} 124 110 110.6 Z`} fill={RED} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" opacity={open} />
        </g>
      </g>
      {/* letters lifting off the page */}
      {["ä", "ß", "ö", "ü"].map((letter, i) => {
        const p = ((t - 48 + i * 17) % 68) / 68;
        if (t < 48 || p < 0) return null;
        return (
          <text key={letter} x={62 + i * 26 + Math.sin(p * 6 + i) * 7} y={52 - p * 38} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={15 + i} fill={[BLUE, RED, "#17804A", INK][i]} opacity={Math.sin(p * Math.PI) * live} transform={`rotate(${Math.sin(p * 5 + i) * 14} ${62 + i * 26} ${52 - p * 38})`}>
            {letter}
          </text>
        );
      })}
    </>
  );
};
/** A page is slow to lift, falls quickly, then rests before the next one. */
const EASE_FLIP = (p: number) => {
  const k = Math.min(1, p / 0.62);
  return k * k * (3 - 2 * k);
};

const CLOTH_STEPS = 22;

/**
 * Flag: the German flag is hoisted on a white pole and fills with wind. The cloth is computed as a surface: a
 * wave runs from the hoist to the fly and grows on the way, and each strip is lit by its slope, so the folds
 * travel. Gilded finial, pulley and halyard, clips, a cleat with a coiled rope, a bolted base and trimmed hedges.
 */
const FlagObject: Draw = ({ t }) => {
  const pole = back(t, 0, 14);
  const base = back(t, 4, 16);
  const hoist = ease(t, 16, 44);
  const wind = 0.35 + 0.65 * ease(t, 34, 56);
  const top = 92 - 64 * hoist; // upper edge of the cloth
  const gust = Math.sin(t / 23) * 0.18;
  const at = (k: number) => {
    const reach = k ** 1.15;
    const phase = k * 7.4 - t / 5.2;
    return {
      x: 50 + k * (134 - reach * 7 * wind),
      y: Math.sin(phase) * (1 + reach * 8.4) * wind * (1 + gust) + reach * (1 - wind) * 34 + reach * 3,
      slope: Math.cos(phase) * reach,
    };
  };
  const points = Array.from({ length: CLOTH_STEPS + 1 }, (_, i) => at(i / CLOTH_STEPS));
  const edge = (dy: number) => points.map((p) => `${p.x.toFixed(1)} ${(top + p.y + dy).toFixed(1)}`);
  const band = (from: number, to: number) => `M${edge(from).join(" L")} L${edge(to).reverse().join(" L")} Z`;
  const BAND = 25;
  return (
    <>
      <path d="M14 184 H186" {...o} opacity={ease(t, 0, 6)} />
      {/* pole: shaded cylinder with joint rings, finial and pulley */}
      <g transform={`translate(40 180) scale(1 ${pole}) translate(-40 -180)`} opacity={Math.min(1, pole * 3)}>
        <path d="M40 178 V18" stroke={INK} strokeWidth="11" strokeLinecap="round" />
        <path d="M40 178 V18" stroke={PAPER} strokeWidth="6" />
        <path d="M42 178 V18" stroke={PAPER_D} strokeWidth="2" />
        <path d="M35.4 70 H44.6 M35.4 122 H44.6" stroke={INK} strokeWidth="2" />
        <circle cx="40" cy="12" r="6.6" fill={YELLOW} {...d} />
        <path d="M41.6 6.6 A5.4 5.4 0 0 1 41.6 17.4 A8 8 0 0 0 41.6 6.6 Z" fill={YELLOW_D} />
        <circle cx="38" cy="9.8" r="1.4" fill={PAPER} />
        <path d="M34 19.6 H46" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="48.4" cy="22" r="3" fill={GREY} stroke={INK} strokeWidth="1.6" />
      </g>
      {/* halyard */}
      <path d={`M50 23 Q${52 + Math.sin(t / 9) * 1.6} 90 47 148`} fill="none" stroke={INK} strokeWidth="1.7" opacity={pole} />
      {/* cloth */}
      <g opacity={ease(t, 14, 18)}>
        <path d={band(0, BAND)} fill="#1A1A1A" />
        <path d={band(BAND, BAND * 2)} fill={RED} />
        <path d={band(BAND * 2, BAND * 3)} fill="#FFCE00" />
        {/* light and shade by slope: folds that face up catch light, folds that face down go dark */}
        {points.slice(0, -1).map((p, i) => {
          const q = points[i + 1];
          const slope = (p.slope + q.slope) / 2;
          return (
            <path
              key={i}
              d={`M${p.x} ${top + p.y} L${q.x + 0.3} ${top + q.y} V${top + q.y + BAND * 3} L${p.x} ${top + p.y + BAND * 3} Z`}
              fill={slope > 0 ? INK : PAPER}
              opacity={Math.abs(slope) * (slope > 0 ? 0.3 : 0.26) * wind}
            />
          );
        })}
        {/* hems and stitching */}
        <path d={`M${edge(BAND).join(" L")}`} fill="none" stroke={INK} strokeWidth="1" opacity="0.5" />
        <path d={`M${edge(BAND * 2).join(" L")}`} fill="none" stroke={INK} strokeWidth="1" opacity="0.5" />
        <path d={`M54.6 ${top + 1.5} V${top + BAND * 3 - 1}`} stroke={PAPER} strokeWidth="1.3" strokeDasharray="2.6 2.4" opacity="0.8" />
        <path d={band(0, BAND * 3)} fill="none" {...o} strokeWidth={4.4} />
        {/* clips on the halyard */}
        {[4, BAND * 3 - 4].map((dy) => (
          <g key={dy}>
            <path d={`M45 ${top + dy} H51`} stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
            <path d={`M46 ${top + dy} H50`} stroke={GREY} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {/* cleat with the coiled rope */}
      <g opacity={base}>
        <path d="M45 146 q9 2 6 10 q-4 7 -7 0 q-1 -7 6 -8 q7 2 3 12 q-4 6 -7 1" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M45 146 q9 2 6 10 q-4 7 -7 0 q-1 -7 6 -8 q7 2 3 12 q-4 6 -7 1" fill="none" stroke="#E6D3A8" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M46 143.6 h6 M46 152 h6" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* bolted base on a stone plinth */}
      <g transform={`translate(0 ${(1 - base) * 24})`} opacity={Math.min(1, base * 2)}>
        <path d="M32 172 L35 160 H45 L48 172 Z" fill={GREY} {...d} />
        <path d="M42 162 H44 L46.6 171 H42 Z" fill="#7C8594" />
        <rect x="18" y="171" width="44" height="11" rx="2" fill={STONE} {...d} />
        <rect x="52" y="172.6" width="8.6" height="8" fill="#BFA675" />
        <path d="M22 175 H40" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
        {[26, 54].map((x) => (
          <path key={x} d={`M${x - 3} 171 h6 v-3 h-6 Z`} fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        ))}
      </g>
      {/* hedge and flowers along the bed */}
      <g transform={`translate(124 184) scale(${back(t, 12, 26)}) translate(-124 -184)`}>
        <path d="M76 183 Q71 168 84 168 Q88 157 101 163 Q112 153 124 162 Q137 154 146 164 Q160 159 164 170 Q176 171 171 183 Z" fill={GREEN} {...o} strokeWidth={4} />
        <path d="M80 181 Q106 171 128 176 Q150 170 170 181 Z" fill="#17804A" />
        <path d="M92 168 q5 -4 10 -1 M118 167 q5 -4 10 0 M145 170 q5 -4 9 -1" fill="none" stroke="#7FD3A2" strokeWidth="2.2" strokeLinecap="round" />
        {[90, 107, 125, 142, 158].map((x, i) => (
          <g key={x} transform={`rotate(${Math.sin(t / 8 + i) * 3} ${x} 184)`}>
            <circle cx={x} cy={175 - (i % 2) * 3} r="3.4" fill={[YELLOW, RED, PAPER, YELLOW, RED][i]} stroke={INK} strokeWidth="1.4" />
            <circle cx={x} cy={175 - (i % 2) * 3} r="1.2" fill={INK} />
          </g>
        ))}
      </g>
    </>
  );
};

/** Rocket: a small launcher stands up on its pad (stage, fins, nose cone assemble), the engine lights with a flickering
 *  flame and smoke puffs, then it lifts a little and hovers. Drawn generic: no company markings. */
const RocketObject: Draw = ({ t }) => {
  const stand = back(t, 0, 16);
  const fins = back(t, 8, 22);
  const nose = back(t, 12, 26);
  const window_ = back(t, 18, 30);
  const ignite = ease(t, 30, 40);
  const lift = ease(t, 40, 70);
  const live = ease(t, 52, 64);
  const y = -14 * lift + Math.sin(t / 6) * 1.4 * live;
  const flick = 1 + Math.sin(t * 1.7) * 0.12 + Math.sin(t * 2.9) * 0.07;
  const flameLen = 30 * ignite * flick;
  const puff = (i: number) => {
    const p = ((t - 34 + i * 9) % 27) / 27;
    const on = t > 34 + i * 3 ? 1 : 0;
    const dir = i % 2 === 0 ? -1 : 1;
    return (
      <circle key={i} cx={100 + dir * (14 + p * 46)} cy={182 - p * 10} r={Math.max(0, 6 + p * 9)} fill={PAPER} stroke={INK} strokeWidth="2.5" opacity={on * (1 - p) * ignite} />
    );
  };
  return (
    <>
      {/* launch pad */}
      <path d="M30 188 H170" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity={Math.min(1, stand * 2)} />
      <rect x="70" y="176" width="60" height="10" rx="2" fill={GREY} {...d} opacity={Math.min(1, stand * 2)} />
      {[0, 1, 2, 3].map((i) => puff(i))}
      <g transform={`translate(0 ${y})`}>
        {/* flame */}
        <g opacity={ignite}>
          <path d={`M88 160 Q100 ${160 + flameLen * 1.25} 112 160 Z`} fill={RED} {...o} strokeWidth={3} />
          <path d={`M93 160 Q100 ${160 + flameLen * 0.85} 107 160 Z`} fill={YELLOW} {...none} />
          <path d={`M97 160 Q100 ${160 + flameLen * 0.45} 103 160 Z`} fill={PAPER} {...none} />
        </g>
        <g transform={`translate(100 160) scale(1 ${stand}) translate(-100 -160)`}>
          {/* nozzle */}
          <path d="M90 150 H110 L114 162 H86 Z" fill={GREY} {...o} strokeWidth={4} />
          <path d="M106 150 L110 162 H114 L110 150 Z" fill={INK} opacity="0.25" {...none} />
          {/* fins */}
          <g opacity={Math.min(1, fins * 2)}>
            <path d={`M82 ${120 + (1 - fins) * 20} L62 152 L62 160 L82 150 Z`} fill={RED} {...o} />
            <path d={`M118 ${120 + (1 - fins) * 20} L138 152 L138 160 L118 150 Z`} fill={RED_D} {...o} />
          </g>
          {/* body */}
          <rect x="80" y="62" width="40" height="92" rx="4" fill={PAPER} {...o} />
          <rect x="108" y="64" width="10" height="88" fill={PAPER_D} {...none} />
          <path d="M86 70 V146" stroke={PAPER} strokeWidth="3" strokeLinecap="round" opacity="0.9" />
          {/* stage band and flag-colour stripe */}
          <path d="M80 118 H120" stroke={INK} strokeWidth="3" />
          <rect x="80" y="128" width="40" height="5" fill={INK} {...none} />
          <rect x="80" y="133" width="40" height="5" fill={RED} {...none} />
          <rect x="80" y="138" width="40" height="5" fill={YELLOW} {...none} />
          <rect x="80" y="62" width="40" height="92" rx="4" fill="none" {...o} />
          {/* window */}
          <g transform={`translate(100 92) scale(${window_})`}>
            <circle r="10" fill={BLUE} {...o} strokeWidth={4} />
            <circle r="6" fill={BLUE_D} {...none} />
            <path d="M-4 -4 Q-1 -7 3 -6" stroke={BLUE_L} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        </g>
        {/* nose cone drops on */}
        <g transform={`translate(0 ${(1 - nose) * -30})`} opacity={Math.min(1, nose * 2)}>
          <path d="M80 64 Q82 34 100 16 Q118 34 120 64 Z" fill={BLUE} {...o} />
          <path d="M104 22 Q114 36 116 62 H120 Q118 34 104 22 Z" fill={BLUE_D} {...none} />
          <path d="M80 64 Q82 34 100 16 Q118 34 120 64 Z" fill="none" {...o} />
          <path d="M91 52 Q92 40 98 30" stroke={BLUE_L} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </>
  );
};

export const LIFE_OBJECTS: Record<string, Draw> = {
  suitcase: SuitcaseObject,
  train: TrainObject,
  flat: FlatObject,
  bike: BikeObject,
  umbrella: UmbrellaObject,
  university: UniversityObject,
  books: BooksObject,
  flag: FlagObject,
  rocket: RocketObject,
};
