import { BEGIN, CALLS, LOOP, NOTE, SHUT, anchorAt, armAt, bellowsAt, bowAt, doorAt, escapeAt, fanAt, minuteAt, notesAt, openAt, part, pendulumAt, rackAt, strikeAt, weightAt } from "./cuckooMotion";
import { swell } from "./motion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { during, giveWay, soften, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * Cuckoo clock in the shape of a railway keeper's house: carved vine leaves, dial, leaf pendulum, two pine cone weights.
 * Before the hour the front opens like a cut drawing: escapement, strike wheel, fan, rack, and at the sides two pipes
 * with a bellows on each. The bird calls three times; every part moves because another one moves it (cuckooMotion.ts).
 */
const OAK = "#8A552F";
const OAK_D = "#5F381D";
const OAK_L = "#BB8049";
const BRASS = "#E8B94F";
const BRASS_D = "#A97A20";
const LEAF = "#6E8F3F";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const RAD = Math.PI / 180;

const gear = (n: number, r: number, tooth: number, hook = 0) => range(n).map((i) => { const a = (i / n) * Math.PI * 2; const s = (Math.PI * 2) / n; const p = (g: number, q: number) => `${(Math.cos(g) * q).toFixed(2)} ${(Math.sin(g) * q).toFixed(2)}`; return hook ? `${i ? "L" : "M"}${p(a, r)} L${p(a + s * 0.12, r + tooth)} L${p(a + s * 0.95, r)}` : `${i ? "L" : "M"}${p(a, r)} L${p(a + s * 0.18, r + tooth)} L${p(a + s * 0.42, r + tooth)} L${p(a + s * 0.6, r)}`; }).join(" ") + " Z";
const Wheel = ({ x, y, turn, n, r, hook, children }: { x: number; y: number; turn: number; n: number; r: number; hook?: number; children?: React.ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${turn.toFixed(3)})`}><path d={gear(n, r, 1.9, hook)} fill={BRASS} {...line} strokeWidth="1.3" /><circle r={r * 0.68} fill="#3A2415" stroke={INK} strokeWidth="1" /><path d={`M${-r * 0.7} 0 H${r * 0.7} M0 ${-r * 0.7} V${r * 0.7}`} stroke={BRASS} strokeWidth="2.2" /><circle r={r * 0.24} fill={BRASS_D} stroke={INK} strokeWidth="1" />{children}</g>;

/** One carved vine leaf with three lobes. */
const Vine = ({ x, y, turn, k = 1 }: { x: number; y: number; turn: number; k?: number }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}><path d="M0 1 C-3 1.6 -7 0 -9 -4 C-6.6 -4 -6 -5 -6.4 -8 C-4 -7 -2.8 -8 0 -13.5 C2.8 -8 4 -7 6.4 -8 C6 -5 6.6 -4 9 -4 C7 0 3 1.6 0 1 Z" fill={LEAF} {...line} strokeWidth={1.8 / k} /><path d="M0 0 V-9.6 M0 -2.6 L-5 -4.6 M0 -2.6 L5 -4.6" fill="none" stroke="#A7C06B" strokeWidth="1" strokeLinecap="round" /></g>;

/** Pine cone weight on its chain, turning a little. */
const Cone = ({ x, y, from, sway, t }: { x: number; y: number; from: number; sway: number; t: number }) => (
  <g transform={`rotate(${sway.toFixed(3)} ${x} ${from})`}>
    <g fill="none" stroke={INK} strokeWidth="1.3">{range(Math.ceil((y - from) / 3.1)).map((i) => <ellipse key={i} cx={x} cy={y - 1.6 - i * 3.1} rx={i % 2 ? 0.5 : 1.5} ry="2" />)}</g>
    <path d={`M${x - 1.4} ${y} h2.8 M${x} ${y - 1} v4`} {...line} strokeWidth="2" />
    <path d={`M${x} ${y + 2} C${x + 5} ${y + 3} ${x + 7} ${y + 9} ${x + 6} ${y + 17} C${x + 5.4} ${y + 23} ${x + 2.6} ${y + 27} ${x} ${y + 28} C${x - 2.6} ${y + 27} ${x - 5.4} ${y + 23} ${x - 6} ${y + 17} C${x - 7} ${y + 9} ${x - 5} ${y + 3} ${x} ${y + 2} Z`} fill="#6E4630" {...line} strokeWidth="2.4" />
    <g fill="none" stroke="#B07A50" strokeWidth="1.1" strokeLinecap="round">{range(5).flatMap((r) => range(3).map((c) => { const w = [4.4, 5.6, 5.4, 4.2, 2.6][r]; const q = ((c + (r % 2) * 0.5 + (t * 3) / 360) % 3) / 3; const px = x + Math.cos(q * Math.PI) * w; return <path key={`${r}${c}`} opacity={Math.min(1, 5 * Math.sin(q * Math.PI)).toFixed(3)} d={`M${(px - 1.5).toFixed(2)} ${y + 6.4 + r * 4.4} q1.5 2.4 3 0`} />; }))}</g>
  </g>
);

const Bird = ({ bow }: { bow: number }) => (
  <g transform={`rotate(${(14 * bow).toFixed(3)} -4 7)`} {...line}>
    <path d="M-9 4 L-19 1.5 L-18.4 6 L-10 8 Z" fill="#6B3F24" strokeWidth="1.8" /><path d="M-11 5 C-11 -3 -5 -7 2 -8 C3 -13 12 -13.4 13 -7 C13.6 -3.4 11 -1 10 2 C8 9 -6 13 -11 5 Z" fill="#C46A38" strokeWidth="2.3" /><path d="M-2 9.6 C4 9 8.4 6 9.6 0 C6 3 1 4 -4 9.6 Z" fill="#F0D9B4" />
    <g transform={`rotate(${(-34 * bow).toFixed(3)} 1 -2)`}><path d="M2 -3 C-4 -4 -10 -1 -13 4 C-7 7 0 6 3 0 Z" fill="#6B3F24" strokeWidth="1.9" /><path d="M-9 3.4 C-6 4 -3 3.4 -1 1.6 M-7 1 C-4 1.4 -2 0.8 0 -0.6" fill="none" stroke="#D09A62" strokeWidth="1" /></g>
    <path d="M12.4 -9 L20 -7.6 L13 -6 Z" fill="#FFC53D" strokeWidth="1.5" transform={`rotate(${(-12 * bow).toFixed(3)} 12.6 -7.4)`} /><path d="M12.6 -7 L19 -5.6 L12.4 -4.4 Z" fill="#F09A12" strokeWidth="1.5" transform={`rotate(${(15 * bow).toFixed(3)} 12.6 -6.4)`} />
    <circle cx="8.6" cy="-8.4" r="1.5" fill={INK} stroke="none" /><circle cx="9.1" cy="-8.9" r="0.5" fill={PAPER} stroke="none" />
  </g>
);

export const CuckooObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const swing = pendulumAt(s);
  const lids = bellowsAt(s);
  const strike = strikeAt(s);
  const rack = rackAt(s);
  const out = armAt(s);
  const door = doorAt(s);
  const open = openAt(s);
  const low = weightAt(s);
  const shiver = CALLS.reduce((v, c) => { return v + 0.7 * giveWay(s - c - 9, 30); }, 0);
  const minute = minuteAt(s);
  const glint = part(s, 322, 352);
  const pipe = (x: number, k: number) => { const lift = lids[k] * 25; const side = k ? 1 : -1; return (
    <g key={k}>
      <path d={`M${x + side * 3} ${88 - lids[k] * 5.4} L${k ? 117 : 109} ${76 + (k ? 3 : -2)}`} stroke={INK} strokeWidth="1.1" />
      <rect x={x - 7} y="93" width="14" height="36" rx="1" fill={OAK_L} {...line} strokeWidth="1.9" /><path d={`M${x + 2} 95 V127`} stroke={OAK} strokeWidth="2.4" /><path d={`M${x - 4.5} 104 h7 l-1.4 3.4 h-4.2 Z`} fill="#24140B" /><path d={`M${x - 3.5} 120 h7`} stroke={OAK_D} strokeWidth="1" />
      {/* bellows: folded leather wedge, lid with a piece of lead */}
      <g transform={`translate(${x - side * 7} 92.4)`}>{range(5).map((i) => <path key={i} d={`M0 0 L${side * 14} 0`} stroke={i % 2 ? "#D9C9A6" : "#F6EDD8"} strokeWidth="1.9" transform={`rotate(${(-side * lift * i) / 4})`} />)}<path d={`M0 0 L${side * 14} 0 L${side * 14 * Math.cos(lift * RAD)} ${-14 * Math.sin(lift * RAD)} Z`} fill="#F6EDD8" stroke={INK} strokeWidth="1" opacity="0.55" /><g transform={`rotate(${-side * lift})`}><path d={`M0 -1.4 L${side * 14.6} -1.4`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d={`M0 -1.4 L${side * 14.6} -1.4`} stroke={OAK_L} strokeWidth="1.9" strokeLinecap="round" /><rect x={side > 0 ? 7 : -12} y="-5.4" width="5" height="3" rx="1" fill="#9AA3B2" stroke={INK} strokeWidth="1" /></g></g>
    </g>
  ); };
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(0 ${((1 - up) * -44).toFixed(2)})`}>
      {/* free chain ends, weights, pendulum: behind the house */}
      <g fill="none" stroke={INK} strokeWidth="1.2">{[[75, 17], [125, 15 + low]].map(([x, l]) => <g key={x} transform={`rotate(${(0.9 * Math.sin((s / LOOP) * Math.PI * 16 + x)).toFixed(3)} ${x} 130)`}>{range(Math.floor(l / 3) + 4).map((i) => <ellipse key={i} cx={x} cy={142 + l - i * 3} rx={i % 2 ? 0.5 : 1.4} ry="1.9" />)}<circle cx={x} cy={144 + l} r="2.6" strokeWidth="1.6" /></g>)}</g>
      <g transform={`rotate(${swing.toFixed(3)} 100 58)`}><path d="M100 60 V170" stroke={INK} strokeWidth="4.6" /><path d="M100 60 V170" stroke={OAK_L} strokeWidth="1.8" /><path d="M100 191 C94 189.5 87 186 85 179 C88 179.4 89.4 178 88.6 172.6 C92 174 95 172 100 163 C105 172 108 174 111.4 172.6 C110.6 178 112 179.4 115 179 C113 186 106 189.5 100 191 Z" fill={OAK} {...line} strokeWidth="2.6" /><path d="M100 187 V170 M100 182 L91 178.6 M100 182 L109 178.6 M100 177 L95 174.6 M100 177 L105 174.6" stroke={OAK_L} strokeWidth="1.5" strokeLinecap="round" /></g>
      <Cone x={60} from={128} y={151} sway={0.5 * Math.cos((s / LOOP) * Math.PI * 28 - 1)} t={s} /><Cone x={140} from={128} y={146 + low} sway={0.6 * Math.cos((s / LOOP) * Math.PI * 28 - 2)} t={s + 200} />
      {/* house body */}
      <path d="M48 60 H152 V131 H48 Z" fill={OAK} {...line} strokeWidth="4.4" /><path d="M48 131 H152 L156 137 H44 Z" fill={OAK_L} {...line} strokeWidth="3.4" />
      <Own.clipPath id="cuckoo-body"><path d="M50 62 H150 V129 H50 Z" /></Own.clipPath>
      <Own.g clipPath="url(#cuckoo-body)">
        <path d="M50 74 H150 M50 88 H150 M50 102 H150 M50 116 H150" stroke={OAK_D} strokeWidth="1.3" /><path d="M58 80 q9 -2 17 0 M122 94 q10 -2 20 0 M56 109 q8 2 15 0 M127 122 q8 -2 16 0" fill="none" stroke={OAK_D} strokeWidth="1" />
        {/* cut-open front: what is behind it */}
        {open > 0.01 && (
          <>
            <Own.clipPath id="cuckoo-cut"><path d={`M${100 - 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 + 32 * open} L${100 - 47 * open} ${98 + 32 * open} Z`} /></Own.clipPath>
            <Own.g clipPath="url(#cuckoo-cut)">
              <rect x="50" y="60" width="100" height="72" fill="#3A2415" /><path d="M50 78 H150 M50 104 H150" stroke="#53361F" strokeWidth="1.4" />
              {/* wire gong on the back wall, with its hammer */}
              <g transform={`translate(${shiver.toFixed(2)} 0)`}><path d="M74 118 a5 5 0 1 1 -5 -5 a8 8 0 1 1 -8 8" fill="none" stroke="#C6CFDC" strokeWidth="1.5" transform="translate(10 1)" /></g>
              {pipe(60.5, 0)}{pipe(139.5, 1)}
              {/* brass plate with the two trains */}
              <path d="M76 66 H126 V128 H76 Z" fill="#D9A93F" {...line} strokeWidth="1.9" /><path d="M78.6 68.6 H92 M78.6 71 V96" stroke="#F9E2A0" strokeWidth="1.4" strokeLinecap="round" />{[[79, 69], [123, 69], [79, 125], [123, 125]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill={BRASS_D} stroke={INK} strokeWidth="0.9" />)}
              <Wheel x={89} y={77} turn={escapeAt(s)} n={30} r={7.6} hook={1} />
              <g transform={`translate(89 67.4) rotate(${(-anchorAt(s) * 1.6).toFixed(3)})`}><path d="M-7.4 5.6 Q-6.4 -0.6 0 -1 Q6.4 -0.6 7.4 5.6" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" /><path d="M-7.4 5.6 Q-6.4 -0.6 0 -1 Q6.4 -0.6 7.4 5.6" fill="none" stroke="#C6CFDC" strokeWidth="1.5" strokeLinecap="round" /><circle r="1.5" fill={BRASS_D} stroke={INK} strokeWidth="0.9" /></g>
              <Wheel x={112} y={79} turn={strike} n={24} r={9}>{range(9).map((i) => <circle key={i} cx={Math.cos((i / 9) * Math.PI * 2) * 7.4} cy={Math.sin((i / 9) * Math.PI * 2) * 7.4} r="1" fill={PAPER} stroke={INK} strokeWidth="0.7" />)}</Wheel>
              {/* fan that brakes the strike train */}
              <g transform="translate(123.6 69.6)"><ellipse rx={Math.abs(6 * Math.cos(fanAt(s) * RAD)) + 0.7} ry="2.6" fill="#C6CFDC" stroke={INK} strokeWidth="1.1" /><path d="M0 -4 V4" stroke={INK} strokeWidth="1.3" /></g>
              {/* snail and rack: three teeth to gather */}
              <path d="M121 108 q4.4 -1 4.4 -5 q0 -5.4 -6 -5.4" fill="none" stroke={BRASS_D} strokeWidth="3" /><g transform={`rotate(${(rack * 8).toFixed(3)} 121 124)`}><path d="M121 124 V106 M114.6 107.4 Q121 103.4 127.4 107.4" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" /><path d="M121 124 V106 M114.6 107.4 Q121 103.4 127.4 107.4" fill="none" stroke="#C6CFDC" strokeWidth="1.3" strokeLinecap="round" />{range(4).map((i) => <path key={i} d={`M${115.6 + i * 3} ${105.4 - (i === 1 || i === 2 ? 1 : 0)} l1 -2.6 l1.2 2.2`} fill="#C6CFDC" stroke={INK} strokeWidth="0.8" />)}</g>
            </Own.g>
            <path d={`M${100 - 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 + 32 * open} L${100 - 47 * open} ${98 + 32 * open} Z`} fill="none" stroke={INK} strokeWidth="4" /><path d={`M${100 - 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 - 33 * open} L${100 + 47 * open} ${98 + 32 * open} L${100 - 47 * open} ${98 + 32 * open} Z`} fill="none" stroke="#F0CC94" strokeWidth="1.6" />
          </>
        )}
      </Own.g>
      {/* gable with the bird's door */}
      <path d="M58 63 L100 21 L142 63 Z" fill={OAK} {...line} strokeWidth="3.6" /><path d="M72 58 H128 M82 47 H88 M112 47 H118" stroke={OAK_D} strokeWidth="1.3" />
      <path d="M88 62 V44 Q88 34 100 34 Q112 34 112 44 V62 Z" fill="#24140B" {...line} strokeWidth="3" /><path d="M91 61 V45 Q91 37 100 37 Q109 37 109 45 V61" fill="none" stroke="#53361F" strokeWidth="1.4" />
      {/* roof with rows of shingles */}
      <path d="M100 3 L170 67 L160 77 L100 22 L40 77 L30 67 Z" fill={OAK_D} {...line} strokeWidth="4.4" />{range(7).map((i) => <g key={i} fill="none" stroke={OAK_L} strokeWidth="1.3" strokeLinecap="round">{[-1, 1].map((k) => <path key={k} d={`M${100 + k * (8 + i * 8.6)} ${11.6 + i * 7.9} L${100 + k * (0.6 + i * 8.6)} ${19.4 + i * 7.9}`} />)}</g>)}
      <Vine x={100} y={24} turn={0} k={0.95} /><Vine x={88} y={27.5} turn={-52} k={0.72} /><Vine x={112} y={27.5} turn={52} k={0.72} />
      {/* bird on its arm: comes forward out of the dark */}
      {out > 0.02 && <g transform={`translate(${(97 + out * 3).toFixed(2)} ${(51 + out * 4).toFixed(2)}) scale(${(0.5 + 0.72 * out).toFixed(4)})`} opacity={Math.min(1, out * 2.4)}><path d="M-3 8 V16 H-14" fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" /><path d="M-3 8 V16 H-14" fill="none" stroke="#C6CFDC" strokeWidth="1" /><Bird bow={bowAt(s)} /></g>}
      {/* door leaf, hinged on the left */}
      {(() => { const w = 24 * Math.cos(Math.min(1.08, door) * 112 * RAD); const x = 88 + w; const slant = Math.sin(Math.min(1, door) * 112 * RAD) * 3.4; const y = 34; return <g {...line}><path d={`M88 62 V44 Q88 ${y} ${88 + w / 2} ${y - slant} Q${x} ${y - slant} ${x} ${44 - slant} V${62 + slant} Z`} fill={tint(OAK_L, OAK, door * 1.2)} strokeWidth="2.6" />{door < 0.35 && <path opacity={1 - soften(door, 0.08, 0.35)} d={`M${88 + w / 2} 43 l3 4.4 l-3 4.4 l-3 -4.4 Z`} fill={LEAF} strokeWidth="1.5" />}</g>; })()}
      {/* leaves round the front */}
      <Vine x={53} y={85} turn={-14} k={0.95} /><Vine x={147} y={85} turn={14} k={0.95} /><Vine x={51} y={101} turn={-160} k={0.7} /><Vine x={149} y={101} turn={160} k={0.7} /><Vine x={60} y={133} turn={-38} k={0.92} /><Vine x={140} y={133} turn={38} k={0.92} /><Vine x={77} y={135} turn={-12} k={0.7} /><Vine x={123} y={135} turn={12} k={0.7} />
      {/* dial */}
      <circle cx="100" cy="103" r="21.5" fill={OAK_D} {...line} strokeWidth="3" /><circle cx="100" cy="103" r="18.4" fill={OAK} stroke={OAK_L} strokeWidth="1.2" />
      {["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].map((n, i) => { const a = i * 30 * RAD; return <text key={n} x={100 + Math.sin(a) * 15.2} y={103 - Math.cos(a) * 15.2 + 1.5} textAnchor="middle" fontSize="4.3" fontWeight="800" fontFamily="Georgia, serif" fill="#FFF3DC">{n}</text>; })}
      <g fill="#FFF8EA" {...line} strokeWidth="1"><path d="M-1 1 L-0.8 -5 Q-2.4 -7.4 0 -10.4 Q2.4 -7.4 0.8 -5 L1 1 Z" transform={`translate(100 103) rotate(${90 + minute / 12})`} /><path d="M-0.9 2 L-0.7 -9 Q-2 -11 0 -15.6 Q2 -11 0.7 -9 L0.9 2 Z" transform={`translate(100 103) rotate(${minute.toFixed(3)})`} /></g><circle cx="100" cy="103" r="1.8" fill={BRASS} stroke={INK} strokeWidth="1" />
      <Own.clipPath id="cuckoo-dial"><circle cx="100" cy="103" r="18.4" /></Own.clipPath>{glint > 0 && glint < 1 && <Own.path d={`M${60 + glint * 80} 80 h18 l-16 46 h-18 Z`} fill={PAPER} opacity="0.78" clipPath="url(#cuckoo-dial)" />}
      {/* the call: high note on the left, low note on the right */}
      {notesAt(s).map(({ side, age }) => { const k = age / NOTE; const rise = 1 - (1 - k) ** 2; const q = side ? 1 : -1; const x = 100 + q * (59 + rise * 14); const y = (side ? 106 : 96) - rise * 22; return <g key={side} opacity={during(age, 0, NOTE, 10)} {...line}>{[0, 1, 2].map((i) => age > i * 3 && age < 20 + i * 3 ? <path key={i} opacity={swell((age - i * 3) / 20)} d={`M${100 + q * (54 + i * 4.4)} ${100 - i * 2} q${q * (3 + i)} ${5 + i * 2} 0 ${10 + i * 4}`} fill="none" strokeWidth="1.9" /> : null)}<g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(q * 7 * Math.sin(age * 0.17)).toFixed(3)}) scale(1.3)`}><path d="M2.6 0 V-13 q5 1.4 5 6" fill="none" strokeWidth="2.2" /><ellipse rx="3.6" ry="2.7" fill={side ? "#1F6FEB" : "#E5484D"} strokeWidth="1.8" transform="rotate(-18)" /></g></g>; })}
      {s > SHUT - 6 && s < SHUT + 16 && <path d={`M${116 + (s - SHUT) * 0.3} 40 l5 -2.4 M${117 + (s - SHUT) * 0.3} 48 h5 M${116 + (s - SHUT) * 0.3} 56 l5 2.4`} {...line} strokeWidth="1.9" opacity={swell((s - SHUT + 6) / 22)} />}
    </g>
  );
};
