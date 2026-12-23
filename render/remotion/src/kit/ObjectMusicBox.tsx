import { LANES, PINS, PLAY, TURN, notesAt, pinAngle, toothAt, tuneAt } from "./musicBoxMotion";
import { type Draw, INK, PAPER, ease, minJerk, reach } from "./objectStyle";

/**
 * A music box: the lid opens, the wire frees the fan and the pinned cylinder plays "Alle meine Entchen" on a steel comb.
 * The pins are the real tune: each one lifts its tooth slowly and lets it go (musicBoxMotion.ts). In front of the mirror
 * a tin fir tree turns with three paper boats. The view goes close to the comb, back, then close to the fan.
 */
const BRASS = "#DDAE48";
const BRASS_D = "#A87A22";
const BRASS_L = "#F7DD98";
const STEEL = "#C3CBD6";
const STEEL_D = "#7C8796";
const WOOD = "#7A4A2C";
const WOOD_D = "#4F2D1A";
const WOOD_L = "#A56C42";
const TUNE = ["#1F6FEB", "#2E9E5B", "#F5B921", "#EF7A2B", "#E5484D", "#8B5CF6"];
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const RAD = Math.PI / 180;

const CY = 108; // cylinder: middle, radius, left end, right end
const CR = 20;
const X0 = 67;
const X1 = 167;
const laneX = (lane: number) => X0 + 6 + lane * 5.2;
const TIP = CY + 13; // the tips touch here: level with the axle, seen from 40 degrees above
/** Screen height of a point on the cylinder: angle a after the tips, seen from 40 degrees above. */
const roll = (a: number, r: number) => CY - r * Math.sin((a - 40) * RAD);

/** The turning plate: tin tree in the middle, three paper boats round it. `back` = as the mirror sees it. */
const Figure = ({ turn, back, bird }: { turn: number; back?: boolean; bird: number }) => {
  const m = back ? -1 : 1;
  const boats = range(3).map((i) => { const a = (turn + i * 120) * RAD; return { i, x: Math.cos(a) * 25, z: Math.sin(a) * m, side: -Math.sin(a) }; }).sort((p, q) => p.z - q.z);
  const boat = ({ i, x, z, side }: (typeof boats)[number]) => (
    <g key={i} transform={`translate(${x.toFixed(2)} ${(z * 8 - 3).toFixed(2)}) scale(${(1 + z * 0.12).toFixed(3)}) rotate(${(side * 4 + Math.sin((turn * 2 + i * 120) * RAD) * 3).toFixed(2)})`}>
      <g transform={`scale(${(0.35 + 0.65 * Math.abs(side)).toFixed(3)} 1)`}><path d="M-10 -8 H10 L6 0 H-6 Z" fill={["#E5484D", "#FFFFFF", "#1F6FEB"][i]} {...line} strokeWidth="1.8" /><path d="M0 -18 L6 -8 H-6 Z" fill={["#FFFFFF", "#F5B921", "#FFFFFF"][i]} {...line} strokeWidth="1.8" /><path d="M0 -18 V-8" stroke={INK} strokeWidth="0.8" /></g>
    </g>
  );
  const star = Math.cos(turn * RAD);
  return (
    <g>
      <ellipse cy="3" rx="32" ry="10.5" fill={BRASS_D} {...line} strokeWidth="2.2" /><ellipse rx="32" ry="10.5" fill={BRASS} {...line} strokeWidth="2.2" /><ellipse rx="27" ry="8.4" fill="none" stroke={BRASS_L} strokeWidth="1.2" />
      {range(12).map((i) => { const a = (turn + i * 30) * RAD; return <circle key={i} cx={Math.cos(a) * 29.5} cy={Math.sin(a) * 9.5 * m} r="0.9" fill={PAPER} />; })}
      {boats.filter((b) => b.z <= 0).map(boat)}
      <path d="M-2 0 V-10 H2 V0 Z" fill={WOOD} {...line} strokeWidth="1.4" />
      {[[13, -7, -21], [10.5, -16, -29], [7.6, -25, -38]].map(([w, y, top], i) => <g key={i}><path d={`M${-w} ${y} Q0 ${y + 4.6} ${w} ${y} L0 ${top} Z`} fill="#2E8B57" {...line} strokeWidth="1.8" /><path d={`M${-w * 0.2} ${y + 1.4} L0 ${top + 3} L${w * 0.86} ${y + 0.2} Q${w * 0.5} ${y + 1.6} ${-w * 0.2} ${y + 1.4} Z`} fill="#1F6A41" transform={`translate(${(star * 0.8).toFixed(2)} 0)`} />{range(5).map((j) => { const a = (turn + j * 72 + i * 31) * RAD; return Math.sin(a) * m > -0.1 ? <circle key={j} cx={Math.cos(a) * w * 0.74} cy={y - 1.6 + Math.sin(a) * m * 2.6} r="1.3" fill={["#F5B921", "#E5484D", "#FFFFFF"][j % 3]} /> : null; })}</g>)}
      <g transform={`translate(0 -39) scale(${((star < 0 ? -1 : 1) * m * Math.max(0.35, Math.abs(star))).toFixed(3)} 1)`}><path d="M-5 0 L-10 -1.6 L-6 -4 C-5 -8 0 -9 3 -7 L7 -5.6 L3 -4 C3 1 -3 2 -5 0 Z" fill="#E5484D" {...line} strokeWidth="1.5" /><circle cx="2" cy="-5.6" r="0.7" fill={INK} /><path d={`M-1 -2.6 L-7 ${(-5 - bird * 3).toFixed(2)} L-4.4 -0.8 Z`} fill="#A8141A" {...line} strokeWidth="1" /></g>
      {boats.filter((b) => b.z > 0).map(boat)}
    </g>
  );
};

export const MusicBoxObject: Draw = ({ t }) => {
  const s = tuneAt(t);
  const c = s % TURN;
  const open = reach(t, [6, 32], [0, 1]);
  const rise = reach(t, [18, 36], [0, 1], minJerk);
  const turn = s * (720 / TURN);
  // where the view is: whole box, comb, fan, whole box
  // the view never slides sideways over the comb (moving stripes would flicker): it goes out and comes in again
  const atComb = reach(c, [78, 122, 182, 212], [0, 1, 1, 0]);
  const atFan = reach(c, [218, 250, 296, 342], [0, 1, 1, 0]);
  const zoom = 1 + atComb * 0.95 + atFan * 1.3;
  const fx = 100 + atComb * 34 - atFan * 42;
  const fy = 100 + atComb * 26 + atFan * 29;
  const hold = (v: number) => 100 - Math.min(Math.max(v, 8 + 92 / zoom), 192 - 92 / zoom) * zoom;
  // lid: its free edge swings from the front over to the back
  const swing = open * 144 * RAD;
  const edge = 82 + 84 * Math.cos(swing);
  const half = 86 - 6 * open + 7 * Math.sin(swing);
  const lid = (k: number) => { const y = 82 + (edge - 82) * k; const w = 74 + (half - 74) * k; return { y, w }; };
  const frame = (a: number, b: number, inset: number) => { const p = lid(a); const q = lid(b); return `M${(100 - p.w + inset).toFixed(2)} ${p.y.toFixed(2)} L${(100 + p.w - inset).toFixed(2)} ${p.y.toFixed(2)} L${(100 + q.w - inset).toFixed(2)} ${q.y.toFixed(2)} L${(100 - q.w + inset).toFixed(2)} ${q.y.toFixed(2)} Z`; };
  const inside = open > 0.62; // its lower face shows once it stands
  const glow = c > 296 ? Math.sin(Math.min(1, (c - 296) / 122) * Math.PI) : 0;
  const spin = t < PLAY ? 0 : 1 - Math.exp(-(t - PLAY) / 7);
  const drum = -s * (360 / TURN / 5) + 20;
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="mbox-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <clipPath id="mbox-lid"><path d={frame(0.12, 0.86, 11)} /></clipPath>
        <clipPath id="mbox-cyl"><rect x={X0} y={CY - CR - 5} width={X1 - X0} height={TIP - CY + CR + 5} /></clipPath>
        <linearGradient id="mbox-roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BRASS_D} /><stop offset="0.32" stopColor={BRASS_L} /><stop offset="0.55" stopColor={BRASS} /><stop offset="1" stopColor="#7E5A18" /></linearGradient>
        <linearGradient id="mbox-tooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F1F4F8" /><stop offset="0.5" stopColor={STEEL} /><stop offset="1" stopColor="#A5AFBD" /></linearGradient>
        <linearGradient id="mbox-sun" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFD27A" stopOpacity="0" /><stop offset="0.5" stopColor="#FFD27A" stopOpacity="0.75" /><stop offset="1" stopColor="#FFD27A" stopOpacity="0" /></linearGradient>
      </defs>
      <g clipPath="url(#mbox-frame)">
        <rect x="8" y="8" width="184" height="184" fill="#2B5563" />
        <g transform={`translate(${hold(fx).toFixed(3)} ${hold(fy).toFixed(3)}) scale(${zoom.toFixed(4)})`}>
          <path d="M8 8 H192 V150 H8 Z" fill="#2B5563" />{range(10).map((i) => <path key={i} d={`M${17 + i * 19} 8 V150`} stroke="#356675" strokeWidth="7" />)}
          <path d="M8 146 H192 V192 H8 Z" fill="#C98D55" /><path d="M8 146 H192" stroke={INK} strokeWidth="2.4" /><path d="M8 156 q40 -3 90 1 t94 -1 M8 170 h12 M180 176 h12 M8 184 q8 2 12 0" fill="none" stroke="#A56C42" strokeWidth="1.2" />
          <path d="M10 190 L16 180 H190 L192 192 H10 Z" fill="#7F5130" opacity="0.55" />

          {/* lid behind, once it stands */}
          {inside && (
            <g>
              <path d={frame(0, 1, 0)} fill={WOOD} {...line} strokeWidth="3.6" /><path d={frame(0.05, 0.94, 5)} fill="none" stroke={BRASS} strokeWidth="1.3" /><path d={frame(0.12, 0.86, 11)} fill="#BFD9E6" {...line} strokeWidth="2" />
              <g clipPath="url(#mbox-lid)">
                <path d="M20 10 H180 V46 H20 Z" fill="#DCEBF3" /><path d="M20 60 H180 V84 H20 Z" fill="#8FB1C2" />
                <g opacity="0.62" transform={`translate(100 ${(96 - rise * 26).toFixed(2)}) scale(0.86)`}><Figure turn={turn} back bird={Math.max(0, Math.sin(s * 0.3))} /></g>
                {range(2).map((i) => <path key={i} d={`M${44 + i * 92} 8 h${12 - i * 5} l-22 78 h${-12 + i * 5} Z`} fill={PAPER} opacity="0.4" />)}
                {glow > 0 && <rect x={-10 + ((c - 296) / 122) * 150} y="8" width="64" height="80" fill="url(#mbox-sun)" opacity={glow} />}
              </g>
              {/* folding stay */}
              <path d="M171 90 L181 70 L172 50" fill="none" {...line} strokeWidth="4" /><path d="M171 90 L181 70 L172 50" fill="none" stroke={BRASS} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /><circle cx="181" cy="70" r="2" fill={BRASS_L} stroke={INK} strokeWidth="1" />
            </g>
          )}

          {/* inside of the box: green felt, bed plate */}
          <path d="M24 82 H176 L188 166 H12 Z" fill={WOOD_D} {...line} strokeWidth="3.6" /><path d="M29 86 H171 L181 162 H19 Z" fill="#2F6B4F" /><path d="M29 86 H171 L172.4 96 H27.6 Z" fill="#1E4A36" />
          <path d="M31 97 H172 L178 160 H24 Z" fill="#9AA3B2" {...line} strokeWidth="1.8" /><path d="M33 99 H170" stroke="#D7DDE6" strokeWidth="1.3" />{[[37, 102], [168, 101], [29, 155], [173, 155]].map(([x, y]) => <g key={`${x}${y}`}><ellipse cx={x} cy={y} rx="3" ry="2.3" fill={BRASS} stroke={INK} strokeWidth="1" /><path d={`M${x - 1.8} ${y - 0.7} L${x + 1.8} ${y + 0.7}`} stroke={INK} strokeWidth="0.9" /></g>)}

          {/* cylinder: shadow, bearings, wheel, pins */}
          <path d={`M${X0 - 4} ${CY + 6} H${X1 + 4} V${CY + 26} H${X0 - 4} Z`} fill={INK} opacity="0.35" />
          <path d={`M${X1} ${CY - 5} h7 v-4 h6 v18 h-6 v-4 h-7 Z`} fill={STEEL} {...line} strokeWidth="1.6" />
          <rect x={X0} y={CY - CR} width={X1 - X0} height={CR * 2} fill="url(#mbox-roll)" {...line} strokeWidth="2.2" />
          <g clipPath="url(#mbox-cyl)">
            {/* the seam of the brass sheet and faint lane rings */}
            {range(LANES).map((i) => <path key={i} d={`M${laneX(i)} ${CY - CR + 1} V${CY + CR}`} stroke="#8D6A22" strokeWidth="0.35" opacity="0.7" />)}
            {(() => { const a = pinAngle({ lane: 0, at: 402, tune: false }, s); return a > -48 && a < 128 ? <path d={`M${X0} ${roll(a, CR).toFixed(2)} H${X1}`} stroke="#8D6A22" strokeWidth="0.9" /> : null; })()}
            {PINS.map((pin, i) => { const a = pinAngle(pin, s); if (a < -48 || a > 129) return null; const x = laneX(pin.lane); const y0 = roll(a, CR); const y1 = roll(a, CR + 2.5); const lean = pin.tune && i === 8 ? 0.8 : 0; return <g key={i}><path d={`M${x} ${y0.toFixed(2)} l2.3 1.5`} stroke="#6B4C12" strokeWidth="0.9" opacity="0.6" /><path d={`M${x} ${y0.toFixed(2)} L${x + lean} ${y1.toFixed(2)}`} stroke={INK} strokeWidth="2.1" strokeLinecap="round" /><path d={`M${x} ${y0.toFixed(2)} L${x + lean} ${y1.toFixed(2)}`} stroke={pin.tune ? "#FFFFFF" : "#D5DCE6"} strokeWidth="0.9" strokeLinecap="round" /></g>; })}
          </g>
          <g><rect x={X0 - 6} y={CY - CR - 2.5} width="6" height={CR * 2 + 5} rx="1" fill={BRASS} {...line} strokeWidth="1.8" />{range(40).map((i) => { const a = ((i * 9 + s * (360 / TURN)) % 360) - 50; return a < 130 ? <path key={i} d={`M${X0 - 5.4} ${roll(a, CR + 2.2).toFixed(2)} h4.8`} stroke={BRASS_D} strokeWidth="0.9" /> : null; })}</g>

          {/* spring drum on an upright axle; the hole shows the coils opening */}
          <g>
            <path d="M22 107 V121 A19.5 13 0 0 0 61 121 V107 Z" fill={BRASS_D} {...line} strokeWidth="2.2" />{range(34).map((i) => { const a = (((i * 360) / 34 + drum) % 360 + 360) % 360; return a > 4 && a < 176 ? <path key={i} d={`M${(41.5 + Math.cos(a * RAD) * 19.5).toFixed(2)} ${(116 + Math.sin(a * RAD) * 13).toFixed(2)} v4.6`} stroke={INK} strokeWidth="0.8" /> : null; })}
            <ellipse cx="41.5" cy="107" rx="19.5" ry="13" fill={BRASS} {...line} strokeWidth="2.2" /><ellipse cx="41.5" cy="106.6" rx="16.6" ry="10.8" fill="none" stroke={BRASS_L} strokeWidth="1.1" />
            {(() => { const a = drum * RAD; const at = (r: number, b = 0) => [41.5 + Math.cos(a + b) * r, 107 + Math.sin(a + b) * r * 0.66]; const [x, y] = at(9.4); const gap = 0.55 + (c / TURN) * 0.75; return <g><ellipse cx={x} cy={y} rx="6" ry="4.2" fill="#3A2A12" stroke={INK} strokeWidth="1.2" />{range(5).map((i) => { const [p, q] = at(9.4 + (i - 2) * gap * 1.6); return <ellipse key={i} cx={p} cy={q} rx={0.45 + Math.abs(Math.sin(a)) * 3 * (1 - Math.abs(i - 2) * 0.26)} ry={0.45 + Math.abs(Math.cos(a)) * 2.2 * (1 - Math.abs(i - 2) * 0.26)} fill="none" stroke={STEEL} strokeWidth="0.7" />; })}{[2.2, 4].map((b) => { const [p, q] = at(12, b); return <g key={b}><ellipse cx={p} cy={q} rx="2.2" ry="1.6" fill={STEEL} stroke={INK} strokeWidth="0.9" /><path d={`M${p - 1.4} ${q - 0.5} L${p + 1.4} ${q + 0.5}`} stroke={INK} strokeWidth="0.7" /></g>; })}</g>; })()}
            <ellipse cx="41.5" cy="106" rx="3.4" ry="2.4" fill={STEEL} stroke={INK} strokeWidth="1.2" />
          </g>

          {/* fan brake: worm, two wings in a blur, the wire that holds it */}
          <g>
            <path d="M25 133 H59 V156 H25 Z" fill={BRASS} {...line} strokeWidth="1.8" /><path d="M27 135 H57" stroke={BRASS_L} strokeWidth="1.2" />
            <path d="M60 128 L49 128 V144" fill="none" stroke={INK} strokeWidth="3.4" /><path d="M60 128 L49 128 V144" fill="none" stroke={STEEL} strokeWidth="1.5" />{range(6).map((i) => <path key={i} d={`M47.4 ${(129.4 + ((i * 2.4 + s * 0.8) % 14)).toFixed(2)} l3.2 -1.1`} stroke={INK} strokeWidth="0.8" />)}
            <ellipse cx="49" cy="146" rx="9.4" ry="6.2" fill="#E8EDF4" opacity={(spin * 0.62).toFixed(3)} />
            {range(2).map((i) => { const a = (s * 5 + 30) * RAD + i * Math.PI; const wide = 0.42; const p = (b: number, r: number) => `${(49 + Math.cos(a + b) * r).toFixed(2)} ${(146 + Math.sin(a + b) * r * 0.66).toFixed(2)}`; return <path key={i} d={`M49 146 L${p(-wide, 9)} L${p(wide, 9)} Z`} fill={STEEL_D} {...line} strokeWidth="1" opacity={1 - spin * 0.55} />; })}
            <circle cx="49" cy="146" r="1.8" fill={BRASS_L} stroke={INK} strokeWidth="1" /><path d="M36 141 h7 M36 150 h5" stroke={BRASS_D} strokeWidth="1.2" /><circle cx="31" cy="140" r="2.2" fill={STEEL} stroke={INK} strokeWidth="1" /><path d="M29.6 139.4 l2.8 1.2" stroke={INK} strokeWidth="0.8" />
            <g transform={`rotate(${(-26 * ease(t, PLAY - 5, PLAY + 3) + Math.sin(s * 0.5) * 0.8 * spin).toFixed(2)} 28 153)`}><path d="M28 153 L40 150.6 L41 146" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M28 153 L40 150.6 L41 146" fill="none" stroke="#E8EDF4" strokeWidth="0.9" strokeLinecap="round" /></g>
          </g>

          {/* comb: long teeth = low notes; the cylinder is mirrored in the polished steel */}
          <path d={`M${laneX(0) - 3} 153 L${laneX(17) + 3} 145 V161 H${laneX(0) - 3} Z`} fill={INK} opacity="0.3" transform="translate(1.6 2)" />
          {range(LANES).map((lane) => {
            const { lift, ring } = toothAt(lane, s);
            const x = laneX(lane);
            const root = 151 - lane * 0.44;
            const shake = ring * 1.3;
            const body = (dy: number) => `M${x - 2.1} ${root} Q${x - 2} ${(TIP + 12 + dy * 0.3).toFixed(2)} ${x - 1.5} ${(TIP + dy).toFixed(2)} H${x + 1.5} Q${x + 2} ${(TIP + 12 + dy * 0.3).toFixed(2)} ${x + 2.1} ${root} Z`;
            return (
              <g key={lane}>
                {shake > 0.12 && <><path d={body(-shake)} fill="#FFFFFF" stroke={INK} strokeWidth="0.6" opacity="0.6" /><path d={body(shake)} fill="#FFFFFF" stroke={INK} strokeWidth="0.6" opacity="0.6" /></>}
                <path d={body(-lift)} fill="url(#mbox-tooth)" stroke={INK} strokeWidth="0.85" strokeLinejoin="round" />
                <path d={`M${x - 0.7} ${(TIP + 3 - lift).toFixed(2)} V${TIP + 15}`} stroke={BRASS} strokeWidth="0.7" opacity="0.65" />
                {lift > 0.2 && <path d={`M${x - 1.4} ${(TIP + 0.5 - lift).toFixed(2)} h2.8`} stroke="#FFFFFF" strokeWidth="0.9" />}
              </g>
            );
          })}
          <path d={`M${laneX(0) - 3.4} 150.4 L${laneX(17) + 3.4} 142.6 V157 L${laneX(17) - 3} 160.6 H${laneX(0) - 3.4} Z`} fill={STEEL} {...line} strokeWidth="1.7" /><path d={`M${laneX(0) - 1} 152 L${laneX(17) + 1.6} 144.6`} stroke="#F4F7FB" strokeWidth="1.1" />
          {[96, 140].map((x) => <g key={x}><ellipse cx={x} cy="154" rx="5" ry="3.7" fill={BRASS} {...line} strokeWidth="1.4" /><path d={`M${x - 3.6} 155.6 L${x + 3.6} 152.4`} stroke={INK} strokeWidth="1.5" /><path d={`M${x - 3} 152 q2 -1.8 4 -1.4`} fill="none" stroke={BRASS_L} strokeWidth="0.9" /></g>)}

          {/* notes rise when a tooth lets go */}
          {notesAt(s, 26).map(({ lane, age, key }) => { const k = age / 26; return <g key={key} transform={`translate(${(laneX(lane) + Math.sin(age * 0.2) * 1.6).toFixed(2)} ${(TIP - 4 - k * 25).toFixed(2)}) scale(${(0.5 + Math.min(1, age / 5) * 0.4).toFixed(3)})`} opacity={1 - Math.max(0, k - 0.55) / 0.45} {...line}><path d="M2.8 0 V-13 q5 1.4 5 6" fill="none" strokeWidth="2.2" /><ellipse rx="3.7" ry="2.8" fill={TUNE[lane - 10]} strokeWidth="1.7" transform="rotate(-18)" /></g>; })}

          {/* the figure comes up through the back of the box */}
          {rise > 0.02 && <g><path d={`M96 90 V${(90 - rise * 12).toFixed(2)} H104 V90 Z`} fill={BRASS_D} {...line} strokeWidth="1.4" /><g transform={`translate(100 ${(98 - rise * 22).toFixed(2)}) scale(${(0.4 + rise * 0.6).toFixed(3)})`} opacity={Math.min(1, rise * 3)}><Figure turn={turn} bird={Math.max(0, Math.sin(s * 0.3))} /></g></g>}

          {/* lid still in front while it is closed or half open */}
          {!inside && <g><path d={frame(0, 1, 0)} fill={edge > 82 ? WOOD_L : WOOD} {...line} strokeWidth="3.6" /><path d={frame(0.08, 0.92, 7)} fill="none" stroke={BRASS} strokeWidth="1.6" /><path d={frame(0.3, 0.7, 40)} fill={edge > 82 ? WOOD : "#BFD9E6"} stroke={BRASS} strokeWidth="1.3" /></g>}

          {/* front of the box */}
          <path d="M11 164 H189 L187 189 H13 Z" fill={WOOD} {...line} strokeWidth="3.6" /><path d="M11 164 H189 V168.6 H11 Z" fill={WOOD_L} {...line} strokeWidth="2" />
          <path d="M20 173 H180 V184.4 H20 Z" fill="none" stroke={BRASS} strokeWidth="1.2" /><path d="M26 177 q30 -2 52 0 M124 181 q24 2 50 0 M30 181 q16 1.6 34 0" fill="none" stroke={WOOD_D} strokeWidth="1" />
          <path d="M100 170.6 q8 1.6 7 8 q-2 6.6 -7 8 q-5 -1.4 -7 -8 q-1 -6.4 7 -8 Z" fill={BRASS} {...line} strokeWidth="1.5" /><path d="M100 175.4 a1.9 1.9 0 0 1 1 3.4 l0.8 3.6 h-3.6 l0.8 -3.6 a1.9 1.9 0 0 1 1 -3.4 Z" fill={INK} />
        </g>
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
