import React from "react";
import { BLUE, BLUE_D, BLUE_L, GREEN, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, back, d, ease, none, o, type Draw } from "./objectStyle";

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
    <>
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
      <circle key={i} cx={100 + dir * (14 + p * 46)} cy={182 - p * 10} r={6 + p * 9} fill={PAPER} stroke={INK} strokeWidth="2.5" opacity={on * (1 - p) * ignite} />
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

export const LIFE_OBJECTS: Record<string, Draw> = { suitcase: SuitcaseObject, train: TrainObject, rocket: RocketObject };
