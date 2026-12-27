import { puff, soft } from "./calm";
import React from "react";
import { type Draw, INK, PAPER, o } from "./objectStyle";
import { WOUND, balanceAt, balanceSpeed, closeUp, forkAt, playAt, tickAge, watchTime, wheelAt, windAt } from "./watchMotion";
import { Own } from "./ownIds";

/**
 * The open movement of a mechanical watch. It is wound, the play runs through the train, the balance starts, and then we
 * go close to the fork, where one beat is stretched over three seconds: the tooth is pressed back, let go, pushes the
 * ruby stone, drops, and is caught by the other stone. Wheel sizes, tooth counts and distances fit together:
 * 80 : 10, 75 : 10, 80 : 10 and an escape wheel of 15 club teeth. The two pallet stones are not mirror images.
 * All angles come from watchMotion.ts. Coordinates of the movement: a plate of radius 94 round (100, 100).
 */
const BRASS = "#EBC25E";
const BRASS_D = "#B98A2E";
const BRASS_L = "#FBE3A2";
const STEEL = "#C6CEDA";
const STEEL_D = "#7E899C";
const STEEL_L = "#F1F4F9";
const RUBY = "#E2336B";
const RUBY_L = "#FF9DB9";
const BLUE_S = "#2F5FD0";
const PLATE = "#D9DEE6";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rad = Math.PI / 180;
type P2 = [number, number];
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const at = (deg: number, r: number): P2 => [Math.cos(deg * rad) * r, Math.sin(deg * rad) * r];

/** Where things sit on the plate. */
const BARREL: P2 = [118, 68.8];
const CENTRE: P2 = [100, 100];
const THIRD: P2 = [122, 115.6];
const FOURTH: P2 = [110.6, 135.2];
const ESCAPE: P2 = [88.9, 131.6];
const FORK: P2 = [72.26, 119.12];
const BALANCE: P2 = [49.8, 102.3];

const teethPath = (r: number, n: number, high: number) => poly(range(n).flatMap((i) => { const a = (i * 360) / n; const w = 360 / n; return [at(a - w * 0.27, r - high), at(a - w * 0.14, r + high), at(a + w * 0.14, r + high), at(a + w * 0.27, r - high)]; }));
const Wheel: React.FC<{ c: P2; r: number; n: number; turn: number; spokes?: number; pinion?: number }> = ({ c, r, n, turn, spokes = 5, pinion = 3 }) => (
  <g transform={`translate(${c[0]} ${c[1]})`}>
    <circle r={r + 1.4} fill={INK} opacity="0.2" transform="translate(1.2 1.8)" />
    <g transform={`rotate(${turn.toFixed(3)})`} strokeLinejoin="round">
      <path fillRule="evenodd" d={`${teethPath(r, n, 1)}${range(spokes).map((i) => { const [a, b] = [(i * 360) / spokes + 9, ((i + 1) * 360) / spokes - 9]; const ri = r * 0.24; const ro = r * 0.78; return `M${at(a + 6, ri).join(" ")}L${at(a, ro).join(" ")}A${ro} ${ro} 0 0 1 ${at(b, ro).join(" ")}L${at(b - 6, ri).join(" ")}A${ri} ${ri} 0 0 0 ${at(a + 6, ri).join(" ")}Z`; }).join("")}`} fill={BRASS} stroke={INK} strokeWidth="1.1" />
      <circle r={r * 0.88} fill="none" stroke={BRASS_D} strokeWidth="0.8" />
      {/* dark steel pinion under the hub */}
      <path d={teethPath(pinion, 10, 0.6)} fill={STEEL_D} stroke={INK} strokeWidth="0.8" />
    </g>
    <path d={`M${at(200, r * 0.89).join(" ")}A${r * 0.89} ${r * 0.89} 0 0 1 ${at(262, r * 0.89).join(" ")}`} fill="none" stroke={BRASS_L} strokeWidth="1.3" strokeLinecap="round" />
  </g>
);
/** A hole jewel in its gold ring: pink, a dark hole with the pivot, a ring of oil. */
const Jewel: React.FC<{ c: P2; k?: number }> = ({ c, k = 1 }) => (
  <g transform={`translate(${c[0]} ${c[1]}) scale(${k})`}><circle r="3.9" fill={BRASS_L} stroke={INK} strokeWidth="1" /><circle r="2.7" fill={RUBY} stroke={INK} strokeWidth="0.6" /><circle r="1.35" fill="#8E1440" /><circle r="0.75" fill={STEEL_L} stroke={INK} strokeWidth="0.4" /><path d="M-1.9 -0.7 A2 2 0 0 1 -0.5 -1.9" fill="none" stroke={RUBY_L} strokeWidth="0.7" strokeLinecap="round" /></g>
);
const Screw: React.FC<{ c: P2; turn: number; r?: number }> = ({ c, turn, r = 3 }) => <g transform={`translate(${c[0]} ${c[1]}) rotate(${turn})`}><circle r={r + 0.9} fill={STEEL_L} stroke={INK} strokeWidth="0.6" /><circle r={r} fill={BLUE_S} stroke={INK} strokeWidth="1" /><path d={`M${-r} 0 H${r}`} stroke={INK} strokeWidth={r * 0.36} /><path d={`M${-r * 0.5} ${-r * 0.6} A${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.4} ${-r * 0.68}`} fill="none" stroke="#8FB4FF" strokeWidth={r * 0.2} strokeLinecap="round" /></g>;
/** A finger of polished steel from the edge of the plate to a jewel, with the stripes running on across it. */
const Finger: React.FC<{ from: P2; to: P2; w: number; id: string; children?: React.ReactNode }> = ({ from, to, w, id, children }) => {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]) / rad;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const d = `M-8 ${-w * 0.95} C${long * 0.3} ${-w} ${long * 0.6} ${-w * 0.55} ${long - w * 0.4} ${-w * 0.62} A${w * 0.74} ${w * 0.74} 0 0 1 ${long - w * 0.4} ${w * 0.62} C${long * 0.6} ${w * 0.55} ${long * 0.3} ${w} -8 ${w * 0.95} Z`;
  return (
    <g transform={`translate(${from[0]} ${from[1]}) rotate(${a})`}>
      <path d={d} fill={INK} opacity="0.22" transform={`rotate(${-a}) translate(1.4 2.4) rotate(${a})`} />
      <path d={d} fill={STEEL} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <Own.clipPath id={id}><path d={d} /></Own.clipPath>
      <Own.g clipPath={`url(#${id})`}><g transform={`rotate(${-a}) translate(${-from[0]} ${-from[1]})`}>{range(30).map((i) => <path key={i} d={`M${-40 + i * 10} -10 l-60 220`} stroke={STEEL_L} strokeWidth="4.4" opacity="0.8" />)}</g></Own.g>
      <path d={d} fill="none" stroke={PAPER} strokeWidth="0.9" transform={`translate(${long * 0.012} 0) scale(0.965 0.86)`} opacity="0.95" />
      {children}
    </g>
  );
};

/* the escapement in its own units: fork axle at (0, 0), balance above, wheel of radius 30 below at (0, 34.64) */
const CLUB = (a: number) => { const [x, y] = [at(a, 30), at(a - 4.5, 30.91)]; const root = at(a - 9.5, 22.4); const under = at(a - 2.2, 23.4); return `L${under.map((v) => v.toFixed(2)).join(" ")}L${x.map((v) => v.toFixed(2)).join(" ")}L${y.map((v) => v.toFixed(2)).join(" ")}Q${at(a - 6.4, 26).map((v) => v.toFixed(2)).join(" ")} ${root.map((v) => v.toFixed(2)).join(" ")}`; };
const ESCAPE_PATH = (() => { const teeth = range(15).slice().reverse().map((i) => CLUB(i * 24)).join(""); return `M${at(14 * 24 + 3, 22.6).join(" ")}${teeth}Z${range(4).map((i) => { const [a, b] = [i * 90 + 8, i * 90 + 82]; return `M${at(a + 14, 7).join(" ")}L${at(a, 18.6).join(" ")}A18.6 18.6 0 0 1 ${at(b, 18.6).join(" ")}L${at(b - 14, 7).join(" ")}A7 7 0 0 0 ${at(a + 14, 7).join(" ")}Z`; }).join("")}`; })();
const FORK_PATH = "M-2.6 -29 L-5.6 -36.4 Q-7.6 -38.6 -6.2 -39.6 Q-3.4 -38.4 -2 -36.6 L-1.5 -31.6 H1.5 L2 -36.6 Q3.4 -38.4 6.2 -39.6 Q7.6 -38.6 5.6 -36.4 L2.6 -29 L2 -8 Q3 -3.6 9 -2.4 L16.6 -4.6 L22.6 -0.6 L19.4 6.6 L14.4 4.2 Q8 2.4 4.4 3.8 A5.6 5.6 0 0 1 -4.4 3.8 Q-8 2 -11.6 3 L-12.4 6 L-17.4 5.4 L-19.6 -2.4 L-13 -4.6 L-9 -2.6 Q-3 -3.6 -2 -8 Z";

export const WatchObject: Draw = ({ t }) => {
  const c = Math.max(0, t);
  const time = watchTime(c);
  const up = soft(t, 0, 24);
  const theta = balanceAt(time);
  const fork = forkAt(time);
  const escape = wheelAt(time);
  const near = closeUp(c);
  const tick = near > 0.3 ? tickAge(c) : 99;
  const wound = windAt(c);
  const play = (i: number) => playAt(c, i) * 0.6;
  // the train: every wheel turns the other way than its neighbour, ten times slower each
  const fourth = -(escape * 8) / 80 - play(3);
  const third = (escape * 0.1 * 10) / 75 + play(2);
  const centre = -(escape * 0.1 * 0.1334 * 10) / 80 - play(1);
  const speed = Math.abs(balanceSpeed(time)) * (1 - soft(near, 0.1, 0.6));
  const smear = Math.min(1, Math.max(0, (speed - 5) / 14));
  const cut = 1 - near * 0.86; // close up the balance turns to glass, so the fork can be seen under it

  /* camera: the case stays, inside it we go up to the fork */
  const zoom = 1 + near * 2.9;
  const target: P2 = [mixN(100, 75.4, near), mixN(100, 121.6, near)];
  const view = `translate(94 100) scale(${(0.89 * zoom).toFixed(4)}) translate(${-target[0]} ${-target[1]})`;

  const spring = (() => {
    const [r0, r1, turns] = [3, 17, 13];
    const n = 300;
    return poly(range(n + 1).map((i): P2 => {
      const s = i / n;
      const r = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * s);
      const a = (turns * 360 * (r - r0)) / (r1 - r0);
      const free = s > 0.92 ? (1 - s) / 0.08 : 1; // the outer end is held in its stud
      return at(a - theta * (1 - s) + 40, r * (1 + (theta / (turns * 360)) * free));
    }), true);
  })();
  const arms = (a: number, opacity: number) => (
    <g transform={`rotate(${(-theta + a).toFixed(2)})`} opacity={opacity}>
      <path d="M-31.4 -2.2 L-6 -3.2 A6.6 6.6 0 0 1 6 -3.2 L31.4 -2.2 V2.2 L6 3.2 A6.6 6.6 0 0 1 -6 3.2 L-31.4 2.2 Z" fill={BRASS} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      {range(14).map((i) => { const g = i * 25.7 + 13; return <g key={i} transform={`rotate(${g})`}><rect x="33.6" y="-1.5" width={i % 7 === 0 ? 4.4 : 3} height="3" rx="0.7" fill={i % 7 === 0 ? BLUE_S : BRASS_L} stroke={INK} strokeWidth="0.8" /></g>; })}
    </g>
  );
  const springs = 9;
  const mainspring = poly(range(181).map((i): P2 => {
    const s = i / 180;
    // empty: the coils press against the wall; wound: they lie round the hub
    const tight = 0.12 + wound * 0.76;
    const r = mixN(mixN(18, 28.5, s), mixN(8, 21, s), tight);
    return at(s * springs * 360 + wound * WOUND, r + (s > 0.97 ? (s - 0.97) * 200 * (1 - tight * 0.4) : 0));
  }), true);

  return (
    <>
      <g opacity={soft(t, 0, 14)}><ellipse cx="98" cy="193" rx="80" ry="4.4" fill={INK} opacity="0.16" /></g>
      <g transform={`translate(0 ${(1 - up) * 46})`} opacity={soft(t, 0, 14)}>
        {/* crown with its fluting; it turns in three strokes */}
        <g transform="translate(184 100)">
          <rect x="-4" y="-5" width="10" height="10" fill={STEEL_D} stroke={INK} strokeWidth="2.6" />
          <rect x="4" y="-12" width="12" height="24" rx="3.6" fill={BRASS} {...o} strokeWidth={3.6} />
          <Own.clipPath id="watch-crown"><rect x="4" y="-12" width="12" height="24" rx="3.6" /></Own.clipPath>
          <Own.g clipPath="url(#watch-crown)">{range(9).map((i) => { const k = ((i / 9 + wound) % 1) * Math.PI; return <path key={i} d={`M4 ${-Math.cos(k) * 12} H16`} stroke={BRASS_D} strokeWidth={0.6 + Math.sin(k) * 1.9} />; })}</Own.g>
        </g>
        <circle cx="94" cy="100" r="90" fill={BRASS} {...o} />
        <circle cx="94" cy="100" r="85.6" fill={BRASS_L} stroke={BRASS_D} strokeWidth="1.4" />
        <Own.clipPath id="watch-case"><circle cx="94" cy="100" r="83.4" /></Own.clipPath>
        <Own.g clipPath="url(#watch-case)">
          <g transform={view}>
            {/* plate with Geneva stripes; light wanders over them */}
            <circle cx="100" cy="100" r="96" fill={PLATE} />
            {range(34).map((i) => <path key={i} d={`M${-50 + i * 10} -10 l-60 220`} stroke={i % 2 ? "#E9EDF3" : "#CBD2DD"} strokeWidth="5" />)}
            <path d={`M${-60 + ((c * 1.1) % 330)} -10 l-60 220`} stroke={PAPER} strokeWidth="17" opacity="0.4" />
            {([[31, 48], [168, 128], [70, 178], [150, 40]] as P2[]).map((q, i) => <Screw key={i} c={q} turn={24 + i * 47} />)}
            {/* open barrel with its mainspring */}
            <g transform={`translate(${BARREL[0]} ${BARREL[1]})`}>
              <circle r="34" fill={INK} opacity="0.2" transform="translate(1.4 2.2)" />
              <path d={teethPath(32, 80, 1.1)} fill={BRASS} stroke={INK} strokeWidth="1.2" /><circle r="29.6" fill={BRASS_D} stroke={INK} strokeWidth="1.3" />
              <path d={mainspring} fill="none" stroke={INK} strokeWidth="2.1" /><path d={mainspring} fill="none" stroke={STEEL_L} strokeWidth="1" />
              {/* ratchet wheel on top, held by its click */}
              <g transform={`rotate(${wound * WOUND})`}><path d={poly(range(24).flatMap((i) => [at(i * 15, 13.2), at(i * 15 + 3, 11)]))} fill={STEEL} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" /><circle r="8.4" fill="none" stroke={STEEL_D} strokeWidth="0.8" /><rect x="-3" y="-3" width="6" height="6" fill={STEEL_D} stroke={INK} strokeWidth="0.9" /></g>
            </g>
            {(() => {
              // the click rides softly over each tooth
              const lift = 7 * Math.sin((wound * WOUND * Math.PI) / 15) ** 2;
              return <g transform={`translate(${BARREL[0] + 21} ${BARREL[1] - 14})`}><path d={`M10 -13 Q${2 - lift * 0.3} -11 -1 -4`} fill="none" stroke={INK} strokeWidth="2.6" /><path d={`M10 -13 Q${2 - lift * 0.3} -11 -1 -4`} fill="none" stroke={STEEL_L} strokeWidth="1.1" /><g transform={`rotate(${lift})`}><path d="M3.6 3.4 L-7.2 6 L-8 3.4 L1.6 -3.4 A4.4 4.4 0 0 1 3.6 3.4 Z" fill={STEEL} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" /></g><Screw c={[1.4, 0]} turn={70} r={1.9} /></g>;
            })()}
            <g opacity={1 - near * 0.72}><Wheel c={CENTRE} r={24} n={80} turn={centre} pinion={4} /></g>
            <Wheel c={THIRD} r={20} n={75} turn={third + 4} />
            <Wheel c={FOURTH} r={20} n={80} turn={fourth} spokes={4} pinion={2.7} />

            {/* escapement: turned so that the line wheel - fork - balance lies as in the watch */}
            <g transform={`translate(${FORK[0]} ${FORK[1]}) rotate(-53.13) scale(0.6)`} strokeLinejoin="round">
              {/* bankings */}
              {[-1, 1].map((s) => <circle key={s} cx={s * 5.6} cy="-21" r="2.6" fill={STEEL_L} stroke={INK} strokeWidth="1.3" />)}
              <g transform="translate(0 34.64)">
                <g transform={`rotate(${240 + escape + play(4) - 0.6})`}><path d={ESCAPE_PATH} fillRule="evenodd" fill={INK} opacity="0.2" transform="translate(1.6 2.4)" /><path d={ESCAPE_PATH} fillRule="evenodd" fill={STEEL} stroke={INK} strokeWidth="1.5" /><circle r="20.4" fill="none" stroke={STEEL_L} strokeWidth="1.2" /><path d={teethPath(4, 8, 0.9)} fill={STEEL_D} stroke={INK} strokeWidth="0.9" /></g>
              </g>
              <g transform={`rotate(${fork.toFixed(3)})`}>
                <path d={FORK_PATH} fill={INK} opacity="0.2" transform="translate(1.8 2.6)" />
                <path d={FORK_PATH} fill={STEEL} stroke={INK} strokeWidth="1.5" /><path d="M-1 -27 V-9 M-8 -1.8 L-13 -3 M8 -1 L16 -3" fill="none" stroke={STEEL_L} strokeWidth="1.2" strokeLinecap="round" />
                {/* the two stones: entry on the left, exit on the right and lower */}
                <path d="M-15.48 7.76 L-11.98 7.45 L-13.85 -1.35 L-17.35 -1.04 Z" fill={RUBY} stroke={INK} strokeWidth="1.1" /><path d="M-15.4 6 L-16.7 0" stroke={RUBY_L} strokeWidth="0.9" strokeLinecap="round" />
                <path d="M15.48 7.76 L17.28 11.15 L22.4 3.75 L20.6 0.36 Z" fill={RUBY} stroke={INK} strokeWidth="1.1" /><path d="M16.8 7.4 L20.4 2.2" stroke={RUBY_L} strokeWidth="0.9" strokeLinecap="round" />
                <path d="M0 -31 V-36.8" stroke={INK} strokeWidth="1.5" /><circle r="3.6" fill={BRASS_L} stroke={INK} strokeWidth="1" /><circle r="1.6" fill={STEEL_D} stroke={INK} strokeWidth="0.7" />
              </g>
              {/* where the tooth touches: a line of light while it pushes, a tick when it drops */}
              {near > 0.6 && Math.abs(fork) < 3.4 && (() => { const s = fork * (balanceSpeed(time) > 0 ? 1 : -1); const k = (s + 3.4) / 6.8; const isEntry = balanceSpeed(time) > 0; const [x, y] = isEntry ? [mixN(-15.4, -12, k), 8] : [mixN(15.6, 17.4, k), mixN(8.2, 11.4, k)]; return <g transform={`translate(${x} ${y})`} opacity={soft(near, 0.6, 1) * soft(3.4 - Math.abs(fork), 0, 0.8)}><circle r="2.6" fill={PAPER} opacity="0.5" /><circle r="1.1" fill={PAPER} /></g>; })()}
              {near > 0.6 && tick < 18 && range(5).map((i) => <path key={i} d={`M0 ${-3.4 - tick * 0.4} v-2.6`} opacity={puff(tick / 18, 0.2) * soft(near, 0.6, 1)} stroke={INK} strokeWidth="1.2" strokeLinecap="round" transform={`translate(${fork > 0 ? 14.7 : -14.7} 9.1) rotate(${(i - 2) * 40})`} />)}
            </g>

            <Finger from={[128, 193]} to={FOURTH} w={8} id="watch-f1"><Screw c={[14, 0]} turn={-30} r={2.6} /></Finger>
            <Finger from={[186, 140]} to={THIRD} w={8} id="watch-f2"><Screw c={[17, 0]} turn={64} r={2.6} /></Finger>
            <g opacity={1 - near * 0.8}><Finger from={[80, 192]} to={ESCAPE} w={7} id="watch-f3"><Screw c={[13, 0]} turn={12} r={2.4} /></Finger></g>
            <Jewel c={CENTRE} k={1.15} /><Jewel c={THIRD} /><Jewel c={FOURTH} /><Jewel c={ESCAPE} k={0.85} /><Jewel c={FORK} k={0.6} />

            {/* balance: roller with its ruby pin, hairspring, ring with screws */}
            <g transform={`translate(${BALANCE[0]} ${BALANCE[1]})`}>
              <circle r="35" fill="none" stroke={INK} strokeWidth="3" opacity={0.18 * cut} transform="translate(1.8 2.8)" />
              <g transform={`rotate(${36.87 - theta})`}>
                <circle r="8.6" fill={STEEL} stroke={INK} strokeWidth="1" opacity={0.5 + cut * 0.5} /><circle cx={12.7 * 0.6} r="1.35" fill={RUBY} stroke={INK} strokeWidth="0.7" />
              </g>
              <path d={spring} fill="none" stroke={BLUE_S} strokeWidth={0.75} opacity={cut} />
              {(() => { const [x, y] = at(40 + 13 * 360, 17); return <g transform={`translate(${x} ${y})`} opacity={cut}><rect x="-2" y="-2.2" width="6" height="4.4" rx="1" fill={BRASS_L} stroke={INK} strokeWidth="0.8" transform="rotate(40)" /></g>; })()}
              <g opacity={cut}>
                <circle r="33" fill="none" stroke={INK} strokeWidth="4.6" /><circle r="33" fill="none" stroke={BRASS} strokeWidth="2.6" />
                <path d={`M${at(205, 33).join(" ")}A33 33 0 0 1 ${at(258, 33).join(" ")}`} fill="none" stroke={BRASS_L} strokeWidth="1.5" strokeLinecap="round" />
                {smear > 0.05 ? [-0.5, 0, 0.5].map((k) => <React.Fragment key={k}>{arms(k * speed * 0.5, mixN(k ? 0 : 1, 0.42, smear))}</React.Fragment>) : arms(0, 1)}
              </g>
            </g>
            {/* balance bridge from the edge, with the shock-proof jewel */}
            <g opacity={cut}>
              <Finger from={[4, 78]} to={BALANCE} w={8.6} id="watch-f4"><Screw c={[12, 0]} turn={100} r={2.8} /></Finger>
              <g transform={`translate(${BALANCE[0]} ${BALANCE[1]})`}><circle r="5.4" fill={BRASS_L} stroke={INK} strokeWidth="1.1" /><circle r="3.6" fill={RUBY} stroke={INK} strokeWidth="0.7" /><path d="M-3.4 0 Q0 -2.6 3.4 0 Q0 2.6 -3.4 0 M0 -3.4 V-1.3 M0 3.4 V1.3" fill="none" stroke={BRASS} strokeWidth="0.9" /></g>
            </g>
          </g>
          {/* crystal */}
          <path d="M26 66 Q40 32 74 22" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" opacity="0.6" /><path d="M20 82 Q21 78 22 75" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        </Own.g>
        <circle cx="94" cy="100" r="83.4" fill="none" stroke={INK} strokeWidth="2.6" />
        <path d="M12.6 72 A86 86 0 0 1 62 20" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </>
  );
};
function mixN(a: number, b: number, k: number) { return a + (b - a) * k; }
