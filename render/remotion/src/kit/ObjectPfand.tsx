import { blend, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, SKY, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";
import { BOTTLES, type BottleKind, LENGTH, LIE, LOOP, NEXT_CRATE, READ, STOP, accepted, beltRun, crateHeight, crateIn, crateLift, euro, fall, flight, insert, lifted, slip, total, turn, working } from "./pfandMotion";
import { Own } from "./ownIds";

/**
 * Bottle deposit machine (Pfandautomat), standing free, its side cut open. Bottles rise out of the crate and go into the
 * round opening foot first; under the cameras rollers turn each one until its code is found, the amount on the screen
 * runs up, the belt tips it into the bin, and at the end the slip comes out. Last the empty crate goes in below.
 * Drawn in oblique projection: the front is seen straight on, so screen and slip can be read; depth runs right and up.
 * Proportions of the case follow a real single-feed machine (813 × 1040 × 1690 mm); bottles, opening and crate are
 * drawn one and a half times as large, so they can be seen on a phone. Timing and the fall: pfandMotion.ts.
 */
const NAVY = "#16264A";
const NAVY_L = "#2A4175";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const STEEL_L = "#E6EBF3";
const MINT = "#7ED6A3";
const FONT = "Barlow Condensed";

const [LEFT, RIGHT, TOP, BASE] = [34, 108, 40, 182]; // the front
const DEPTH: [number, number] = [80, -20]; // from the front to the back
const HOLE: [number, number] = [88, 98];
const FLOOR_PATCH = "M12 180 Q30 168 78 166 Q130 157 178 160 Q196 163 193 172 Q188 183 150 189 Q110 196.6 56 196.4 Q8 196.6 6.6 189 Q6 184 12 180 Z";
const thin = { ...d, strokeWidth: 2.2 };
const fine = { ...d, strokeWidth: 1.4 };
/** On the cut side: u backwards from the front edge, v down from the top edge. */
const SIDE = `matrix(1 ${DEPTH[1] / DEPTH[0]} 0 1 ${RIGHT} ${TOP})`;
const sideToPage = (u: number, v: number): [number, number] => [RIGHT + u, TOP + v + (u * DEPTH[1]) / DEPTH[0]];
/** Turns an upright bottle so that it lies along the depth of the machine, foot first. */
const LYING = -90 - (Math.atan2(-DEPTH[1], DEPTH[0]) * 180) / Math.PI;

/* ---------------------------------------------------------------- bottles, upright, middle at 0 0 */
const LOOK: Record<BottleKind, { glass: string; shade: string; light: string; label: string; cap: string; body: string }> = {
  single: { glass: "#BFE3F5", shade: "#8CC3E0", light: PAPER, label: BLUE, cap: BLUE, body: "M-2.1 -13 V-11 C-2.1 -7.6 -4.4 -7 -4.4 -3.6 V12.4 Q-4.4 14.2 -2.8 14.2 L-1.6 13.3 L0 14.2 L1.6 13.3 L2.8 14.2 Q4.4 14.2 4.4 12.4 V-3.6 C4.4 -7 2.1 -7.6 2.1 -11 V-13 Z" },
  beer: { glass: "#A8683A", shade: "#7A4824", light: "#E8B47E", label: YELLOW, cap: YELLOW, body: "M-1.8 -16 V-8 C-1.8 -4.6 -4.4 -4.4 -4.4 -0.6 V15.4 Q-4.4 17 -2.8 17 H2.8 Q4.4 17 4.4 15.4 V-0.6 C4.4 -4.4 1.8 -4.6 1.8 -8 V-16 Z" },
  water: { glass: "#8FD3B0", shade: "#4FA67C", light: "#DDF5E8", label: GREEN, cap: GREEN, body: "M-1.9 -15.4 V-10.4 C-1.9 -6.6 -4.4 -6 -4.4 -2.4 V3 Q-3.7 4.4 -4.4 5.8 V14.9 Q-4.4 16.5 -2.8 16.5 H2.8 Q4.4 16.5 4.4 14.9 V5.8 Q3.7 4.4 4.4 3 V-2.4 C4.4 -6 1.9 -6.6 1.9 -10.4 V-15.4 Z" },
};
/** `spin` = degrees until the code faces us; the label runs round the bottle, narrow at its edges as on a real cylinder. */
const PfandBottle = ({ kind, spin }: { kind: BottleKind; spin: number }) => {
  const look = LOOK[kind];
  const half = LENGTH[kind] / 2;
  const [y0, y1] = kind === "water" ? [6, 14] : [0.4, 10.4];
  const strip = (at: number, wide: number) => {
    const [a, b] = [at - wide / 2, at + wide / 2].map((deg) => Math.sin((Math.max(-90, Math.min(90, ((((deg + spin + 180) % 360) + 360) % 360) - 180)) * Math.PI) / 180) * 4.4);
    return b - a > 0.15 ? { x: a, width: b - a } : null;
  };
  const code = strip(0, 104);
  const mark = strip(180, 70);
  return (
    <>
      <path d={look.body} fill={look.glass} {...thin} strokeWidth={3.4} />
      <path d={look.body} fill={look.glass} {...none} />
      <path d="M1.6 -5 C2.6 -4 3 -3 3 -1 V13 Q3 14 2 14.2 H3 Q4.2 14 4.2 12 V-1 C4.2 -3.4 3 -4.6 1.6 -5 Z" fill={look.shade} {...none} />
      <rect x="-4.4" y={y0} width="8.8" height={y1 - y0} fill={look.label} {...none} />
      {mark && <rect x={mark.x} y={y0 + 2} width={mark.width} height={y1 - y0 - 4} rx={Math.min(1.6, mark.width / 2)} fill={PAPER} {...none} />}
      {code && (
        <>
          <rect x={code.x} y={y0 + 0.8} width={code.width} height={y1 - y0 - 1.6} fill={PAPER} {...none} />
          {[0, 1.5, 2.5, 4.2, 5.3, 6.6].map((k, i) => <rect key={k} x={code.x + code.width * 0.14} y={y0 + 1.5 + k * ((y1 - y0 - 3) / 7.4)} width={code.width * 0.72} height={i % 2 ? 0.6 : 0.95} fill={INK} {...none} />)}
        </>
      )}
      <path d={`M-4.4 ${y0} H4.4 M-4.4 ${y1} H4.4`} stroke={INK} strokeWidth="0.8" />
      <path d={`M-2.9 ${y0 - 1.2} V-1.6 Q-2.9 -3.4 -2 -4.6`} fill="none" stroke={look.light} strokeWidth="1.2" strokeLinecap="round" />
      <rect x="-2.7" y={-half - 0.4} width="5.4" height="3.4" rx="0.9" fill={look.cap} {...thin} strokeWidth={1.5} />
    </>
  );
};

/* ---------------------------------------------------------------- the crate */
const CRATE_SIZE = { w: 38, h: 23, dp: 13 };
const slot = (i: number, x: number, y: number): [number, number] => [x + 9 + i * 8.9, y - 3.6 - LENGTH[BOTTLES[i].kind] / 2];
/** Crate with its near bottom left corner at x y; `dp` = how much of its depth to draw. The back part is drawn before the bottles. */
const CrateBack = ({ x, y }: { x: number; y: number }) => {
  const { w, h, dp } = CRATE_SIZE;
  return <path d={`M${x} ${y - h} l${dp} ${-dp / 4} h${w} v${h} l${-dp} ${dp / 4} h${-w} Z`} fill={YELLOW_D} {...o} strokeWidth={3.6} />;
};
const CrateInside = ({ x, y }: { x: number; y: number }) => {
  const { w, h, dp } = CRATE_SIZE;
  return <path d={`M${x + 3} ${y - h} l${dp - 3} ${-dp / 4 + 0.8} h${w - 3} l${-dp + 3} ${dp / 4 - 0.8} Z`} fill="#8A5F0A" {...none} />;
};
const CrateFront = ({ x, y }: { x: number; y: number }) => {
  const { w, h, dp } = CRATE_SIZE;
  return (
    <>
      <path d={`M${x + w} ${y - h} l${dp} ${-dp / 4} v${h} l${-dp} ${dp / 4} Z`} fill={YELLOW_D} {...thin} />
      <path d={`M${x + w + 3.4} ${y - h + 5} l6.4 -1.6 v4 l-6.4 1.6 Z`} fill={INK} {...none} />
      <rect x={x} y={y - h} width={w} height={h} rx="1.6" fill={YELLOW} {...o} strokeWidth={3.6} />
      <path d={`M${x + 2.4} ${y - h + 2.6} h${w - 4.8}`} stroke={YELLOW_L} strokeWidth="1.8" strokeLinecap="round" />
      <rect x={x + 11.5} y={y - h + 5.4} width="15" height="4.4" rx="2.2" fill={INK} />
      {[4, 11.9, 19.8, 27.7].map((k) => <rect key={k} x={x + k} y={y - 9.6} width="6.2" height="6" rx="1" fill={YELLOW_D} />)}
    </>
  );
};

/* ---------------------------------------------------------------- the machine */
const OPENING = "M42 178 V149 Q42 146 45 146 H83 Q86 146 86 149 V178 Z";
const CUT = "M8 13 L20 11.5 L33 13.5 L47 11 L60 13 L71 11.5 Q74 12 73.6 16 L75 34 L73 52 L74.6 70 L73 88 L74.4 101 Q74 105 70 104.6 L56 106.4 L42 104 L28 106 L14 104.4 L8 105 Q5 104.6 5.6 101 L7 84 L5 66 L6.8 48 L5 30 L6 16 Q6 13 8 13 Z";
const PILE: [number, number, number, BottleKind][] = [[22, 88, 6, "water"], [57, 87, -5, "beer"], [38, 85.5, 175, "single"], [68, 90, 60, "single"], [15, 90, -50, "beer"]];

const Inside = ({ c }: { c: number }) => {
  const run = beltRun(c);
  const busy = Math.max(0, ...BOTTLES.map((b) => lifted(c - b.start)));
  const wheel = BOTTLES.reduce((sum, b) => sum + turn(c - b.start), 0) * -2.2;
  return (
    <>
      <path d={CUT} fill={NAVY} {...none} />
      {/* the bright shaft with its ring of cameras */}
      <path d="M0 24 H56 V68 H0 Z" fill="#EAF2FF" {...none} />
      <path d="M0 24 H56 V29 H0 Z" fill={STEEL} {...none} />
      <path d="M56 24 V46 M0 29 H56 M0 68 H50" {...thin} strokeWidth={1.8} />
      {[14, 28, 42].map((u, i) => (
        <g key={u}>
          <path d={`M${u - 2} 36 L${u - 7} 52 H${u + 7} L${u + 2} 36 Z`} fill={YELLOW_L} opacity={0.25 + busy * 0.6} {...none} />
          <rect x={u - 4} y="27" width="8" height="6.4" rx="1.4" fill={NAVY_L} {...fine} />
          <rect x={u - 2.4} y="33" width="4.8" height="3" fill={INK} {...none} />
          <circle cx={u} cy="30.2" r="1.3" fill={blend(busy, i === 1 ? BLUE_L : STEEL_D, MINT)} {...none} />
        </g>
      ))}
      {/* belt: it runs only while a bottle travels */}
      <rect x="2" y="59" width="46" height="8" rx="4" fill={INK} {...thin} strokeWidth={1.6} />
      <rect x="3.6" y="60.4" width="42.8" height="5.2" rx="2.6" fill={STEEL_D} {...none} />
      {[6.4, 43.6].map((u) => (
        <g key={u} transform={`translate(${u} 63) rotate(${(run / 3) * 57.3})`}>
          <circle r="3" fill={STEEL_L} {...fine} />
          <path d="M-2 0 H2" stroke={INK} strokeWidth="1.2" />
        </g>
      ))}
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${5 + (((i * 7 + run) % 42) + 42) % 42} 58.2 v1.8`} stroke={YELLOW} strokeWidth="1.6" opacity={puff(((((i * 7 + run) % 42) + 42) % 42) / 42, 0.12)} />)}
      {/* bin */}
      <path d="M9 82 V101 H72 V82" fill="#0D1830" {...thin} stroke={STEEL_D} strokeWidth={1.6} />
      {/* the two rollers come up through the belt and turn the bottle */}
      {[18, 38].map((u) => (
        <g key={u} transform={`translate(${u} ${61 - busy * 2.2})`}>
          <rect x="-2.6" y="-2.6" width="5.2" height="5.2" rx="1.2" fill={BLUE_L} {...fine} />
          <path d={`M-2.2 ${(((wheel / 30) % 4) + 4) % 4 - 2} h4.4`} stroke={INK} strokeWidth="0.9" />
        </g>
      ))}
    </>
  );
};

const Front = ({ c, t }: { c: number; t: number }) => {
  const { cents, pieces } = total(c);
  const on = working(c);
  return (
    <>
      <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BASE - TOP} rx="3" fill={STEEL_L} {...o} strokeWidth={4.4} />
      <path d={`M36.2 62 V44 Q36.2 42.2 38 42.2 H104 Q105.8 42.2 105.8 44 V62 Z`} fill={BLUE} {...none} />
      <path d="M38.6 45 H98" stroke={BLUE_L} strokeWidth="1.8" strokeLinecap="round" />
      <text x="71" y="59.4" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="17" letterSpacing="2.6" fill={PAPER}>PFAND</text>
      {/* control band: screen, opening, slot */}
      <rect x="36.2" y="62" width="69.6" height="58" fill={NAVY} {...none} />
      <path d="M36 62 H106 M36 120 H106" {...thin} />
      <rect x="39" y="66" width="35" height="26" rx="2.4" fill={blend(on, SKY, "#E4F8EC")} {...thin} />
      {on > 0 && (
        <g opacity={on}>
          <text x="56.5" y="80.4" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="12.6" fill={INK}>{euro(cents)}</text>
          <text x="56.5" y="89" textAnchor="middle" fontFamily={FONT} fontWeight="600" fontSize="7.4" fill={GREEN_D}>{pieces} Stück</text>
        </g>
      )}
      {on < 1 && (
        <g opacity={1 - on} transform={`translate(${Math.sin(t / 16) * 1.4} 0)`}>
          <path d={LOOK.beer.body} fill={BLUE} {...none} transform="translate(54 79) rotate(-90) scale(0.72)" />
          <path d="M68.4 74.6 L71 79 L68.4 83.4" fill="none" stroke={BLUE} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" transform="translate(-0.8 0)" />
        </g>
      )}
      <circle cx={HOLE[0]} cy={HOLE[1]} r="15.4" fill={STEEL} {...thin} />
      <circle cx={HOLE[0]} cy={HOLE[1]} r="13.6" fill="none" stroke={MINT} strokeWidth="1.8" />
      <circle cx={HOLE[0]} cy={HOLE[1]} r="11.8" fill="#0D1830" {...thin} strokeWidth={1.8} />
      <path d={`M${HOLE[0] - 9} ${HOLE[1] + 4} A10 10 0 0 0 ${HOLE[0] + 9} ${HOLE[1] + 4}`} fill="none" stroke={NAVY_L} strokeWidth="2.4" strokeLinecap="round" />
      {/* door with the opening for whole crates */}
      <path d="M97 123 V179.6 H103 Q105.8 179.6 105.8 177 V123 Z" fill={PAPER_D} {...none} />
      <path d={OPENING} fill={NAVY} {...thin} strokeWidth={3} />
      <path d="M43.6 176.6 L52 172 H86 V176.6 Z" fill={STEEL_D} {...none} />
      <path d="M52 147.6 V172 H84.6" fill="none" stroke={NAVY_L} strokeWidth="1.6" />
      <circle cx="98" cy="133" r="2.4" fill={STEEL_D} {...fine} />
    </>
  );
};

const Slip = ({ c }: { c: number }) => {
  const s = slip(c);
  const long = 37;
  return (
    <>
      <rect x="39" y="112.4" width="31" height="4.6" rx="2.3" fill={INK} stroke={STEEL} strokeWidth="1.4" />
      {s && (
        <g opacity={s.fade} transform={`translate(${s.x} ${s.y}) rotate(${s.tilt} 54.5 130)`}>
          <Own.clipPath id="pfand-slip"><rect x="36" y="114.8" width="37" height="60" /></Own.clipPath>
          <Own.g clipPath={s.y > 0 ? undefined : "url(#pfand-slip)"}>
            <g transform={`translate(0 ${114.6 - long * (1 - s.out)})`}>
              <path d={`M42 0 H67 V${long - 2} l-2.5 2 l-2.5 -2 l-2.5 2 l-2.5 -2 l-2.5 2 l-2.5 -2 l-2.5 2 l-2.5 -2 l-2.5 2 l-2.5 -2 Z`} fill={PAPER} {...thin} strokeWidth={2.4} />
              <text x="54.5" y="8.6" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="5.5" fill={INK}>PFANDBON</text>
              {[0, 1.6, 2.4, 4, 5.4, 6.2, 8, 9.2, 10.6, 11.6, 13.2, 14.8, 15.6, 17].map((k, i) => <rect key={k} x={46 + k} y="11.4" width={i % 3 ? 0.7 : 1.1} height="6.6" fill={INK} />)}
              <path d="M45 21.4 H64" stroke={STEEL_D} strokeWidth="1" strokeDasharray="2 1.4" />
              <text x="54.5" y="32" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="8.8" fill={GREEN_D}>{euro(s.cents)}</text>
            </g>
          </Own.g>
        </g>
      )}
    </>
  );
};

export const PfandObject: Draw = ({ t }) => {
  const c = (t * 0.8) % LOOP;
  const rise = 1 - soft(t, 0, 24);
  const land = 1 - soft(t, 3, 27);
  const tag = accepted(c);
  const tagSize = tag ? soft(tag.age, 0, 15) * (1 - soft(tag.age, 24, 40)) : 0;
  const read = BOTTLES.find((b) => c > b.start + STOP - 2 && c < b.start + READ + 13);
  const readAge = read ? c - read.start : 0;
  /* the crate: on the floor in front; lifted and pushed through its opening; then the next full one is set down */
  const isNext = c >= NEXT_CRATE;
  const push = isNext ? 0 : crateIn(c);
  const cx = 8 + push * 78;
  const cy = 189 - (isNext ? crateHeight(c) : crateLift(c) * 4) - push * 19.5;
  const planeAt = 45 - cx; // how much of the crate still stands before the front
  const crate = <><CrateBack x={cx} y={cy} /><CrateInside x={cx} y={cy} /><CrateFront x={cx} y={cy} /></>;

  const flying = BOTTLES.map((b, i) => {
    const age = c - b.start;
    const [sx, sy] = slot(i, 8, 189);
    if (age < 0 || isNext) return { ...b, age, x: slot(i, cx, cy)[0], y: slot(i, cx, cy)[1], angle: 0, isWaiting: true };
    // a curve that leaves the crate straight up and ends in line with the opening
    const p = flight(age);
    const q = 1 - p;
    const [hx, hy] = [HOLE[0] - 23, HOLE[1] + 5.75];
    const curve = (a: number, b1: number, b2: number, e: number) => q * q * q * a + 3 * q * q * p * b1 + 3 * q * p * p * b2 + p * p * p * e;
    const go = insert(age);
    const f = fall(age);
    const [ex, ey] = sideToPage(f.u, f.v - lifted(age) * 2);
    const isIn = age >= 25;
    return { ...b, age, x: isIn ? ex : curve(sx, sx, hx - 26, hx) + go * (sideToPage(LIE.u, LIE.v)[0] - hx), y: isIn ? ey : curve(sy, sy - 52, hy + 6.5, hy) + go * (sideToPage(LIE.u, LIE.v)[1] - hy), angle: LYING * Math.min(1, Math.max(0, p * 1.5 - 0.5)) + f.tilt, isWaiting: false };
  });
  const bottle = (b: (typeof flying)[number]) => <g key={b.start} transform={`translate(${b.x} ${b.y}) rotate(${b.angle})`}><PfandBottle kind={b.kind} spin={b.age < 0 || isNext ? -255 : turn(b.age)} /></g>;
  const inAir = flying.filter((b) => !b.isWaiting && b.age < 26);

  return (
    <>
      {/* a patch of shop floor */}
      <g transform={`translate(100 180) scale(${0.6 + 0.4 * soft(t, 0, 15)}) translate(-100 -180)`} opacity={soft(t, 0, 14)}>
        <path d={FLOOR_PATCH} fill="#CBD3E1" />
        <Own.clipPath id="pfand-floor"><path d={FLOOR_PATCH} /></Own.clipPath>
        <Own.g clipPath="url(#pfand-floor)"><path d="M0 186.5 H200 M0 176 H200 M-14 200 L66 180 M34 200 L114 180 M82 200 L190 173 M130 200 L210 180" stroke="#AEB8CA" strokeWidth="1.4" /></Own.g>
        <path d={FLOOR_PATCH} fill="none" {...o} strokeWidth={4} />
      </g>
      <g transform={`translate(0 ${rise * 46})`} opacity={soft(t, 0, 14)}>
        {/* case: top, side, cut-open window */}
        <path d={`M${LEFT} ${TOP} l${DEPTH[0]} ${DEPTH[1]} H${RIGHT + DEPTH[0]} V${BASE + DEPTH[1]} L${RIGHT} ${BASE} H${LEFT} Z`} fill={STEEL} {...o} />
        <path d={`M${LEFT + 3} ${TOP - 0.6} L${LEFT + DEPTH[0]} ${TOP + DEPTH[1] + 1.4} H${RIGHT + DEPTH[0] - 4} L${RIGHT} ${TOP - 0.6} Z`} fill={PAPER} {...none} />
        <g transform={SIDE}>
          <path d="M0 0 H80" {...thin} />
          <path d="M2 110 H78 V139 H2 Z" fill={STEEL_D} opacity="0.35" {...none} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M50 ${117 + i * 5} H70`} stroke={INK} strokeWidth="2" strokeLinecap="round" />)}
          <Own.clipPath id="pfand-cut"><path d={CUT} /></Own.clipPath>
          <Own.g clipPath="url(#pfand-cut)">
            <Inside c={c} />
          </Own.g>
        </g>
        <Own.clipPath id="pfand-cut-page"><path d={CUT} transform={SIDE} /></Own.clipPath>
        <Own.g clipPath="url(#pfand-cut-page)">
          {flying.filter((b) => !b.isWaiting && b.age > 14 && !fall(b.age).isDown).map(bottle)}
          {/* a red line looks for the code while the bottle turns; four corners close round it when it is found */}
          {read && (
            <g transform={SIDE}>
              <path d={`M${LIE.u - 15} ${LIE.v - 2 + Math.sin((readAge - STOP) / 6) * 5.4} h30`} stroke={RED} strokeWidth="1.7" strokeLinecap="round" opacity={lifted(readAge)} />
              {readAge > READ - 4 && (
                <g transform={`translate(${LIE.u + (read.kind === "water" ? 10 : 5.4) + Math.max(0, fall(readAge).u - LIE.u)} ${LIE.v - 2 * lifted(readAge) - 1}) scale(${1.7 - 0.7 * soft(readAge, READ - 4, READ + 5)})`} opacity={soft(readAge, READ - 4, READ + 3) * (1 - soft(readAge, READ + 4, READ + 12))}>
                  <path d="M-8 -4.6 V-8 H-4.6 M4.6 -8 H8 V-4.6 M8 4.6 V8 H4.6 M-4.6 8 H-8 V4.6" fill="none" stroke={GREEN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
            </g>
          )}
          <g transform={SIDE}>
            {PILE.map(([u, v, a, kind]) => <g key={u} transform={`translate(${u} ${v}) rotate(${a - 90})`}><PfandBottle kind={kind} spin={a * 2} /></g>)}
            <path d="M9 91 H72 V102 H9 Z" fill={BLUE_D} {...thin} />
            <path d="M12 94 H69" stroke={BLUE_L} strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </Own.g>
        <path d={CUT} transform={SIDE} fill="none" stroke={PAPER} strokeWidth="5.6" strokeLinejoin="round" />
        <path d={CUT} transform={SIDE} fill="none" {...thin} strokeWidth={2.4} />
        <Front c={c} t={t} />
        {/* what goes through the front: whole before it, behind it only as far as the opening shows it */}
        <Own.clipPath id="pfand-hole"><circle cx={HOLE[0]} cy={HOLE[1]} r="11" /></Own.clipPath>
        <Own.g clipPath="url(#pfand-hole)">{inAir.filter((b) => b.age > 14).map(bottle)}</Own.g>
        <Slip c={c} />
      </g>
      {/* the crate and its bottles */}
      {push > 0 && push < 1 && (
        <>
          <Own.clipPath id="pfand-gate"><path d={OPENING} /></Own.clipPath>
          <Own.g clipPath="url(#pfand-gate)">{crate}</Own.g>
        </>
      )}
      {planeAt > 0 && (
        <g transform={`translate(0 ${-land * 40})`} opacity={soft(t, 3, 17) * (isNext ? soft(c, NEXT_CRATE, NEXT_CRATE + 14) : 1)}>
          {push === 0 ? <><CrateBack x={cx} y={cy} /><CrateInside x={cx} y={cy} /></> : null}
          {flying.filter((b) => b.isWaiting || b.age < 7).map(bottle)}
          {push === 0 ? <CrateFront x={cx} y={cy} /> : <Own.g clipPath="url(#pfand-before)">{crate}</Own.g>}
        </g>
      )}
      <Own.clipPath id="pfand-before"><path d={`M0 0 H${Math.max(cx + CRATE_SIZE.w + 2, 0)} V200 H0 Z`} /></Own.clipPath>
      <Own.clipPath id="pfand-out"><path d={`M${HOLE[0] + 3} ${HOLE[1] + 12} L${HOLE[0] - 3} ${HOLE[1] - 12} L-20 60 V200 H60 Z`} /></Own.clipPath>
      {inAir.filter((b) => b.age >= 7).map((b) => (b.age > 14 ? <Own.g key={b.start} clipPath="url(#pfand-out)">{bottle(b)}</Own.g> : bottle(b)))}
      {/* what the last piece was worth */}
      {tagSize > 0.04 && tag && (
        <g transform={`translate(148 ${27 - soft(tag.age, 0, 18) * 5}) scale(${tagSize})`}>
          <rect x="-32" y="-10.5" width="64" height="21" rx="10.5" fill={GREEN} {...o} strokeWidth={3.6} />
          <path d="M-24 0.4 L-20.4 4 L-14 -4" fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="8.6" y="4.9" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="14" fill={PAPER}>+{euro(tag.cents)}</text>
        </g>
      )}
    </>
  );
};
