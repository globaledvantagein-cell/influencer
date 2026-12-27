import { blend, puff, soft } from "./calm";
import { type Draw, INK, PAPER, o } from "./objectStyle";
import { FEED, LOOP, OUT, PITCH, RETURN, ROWS, carriageAt, keyDownAt, keyOf, leverAt, part, pingAt, ribbonAt, rollerAt, strokeAt, strokes, typedAt } from "./typeMotion";
import { Own } from "./ownIds";

/**
 * A typewriter writes an application by itself, driven by a punched paper strip in the box on its right. German keys,
 * type bars in a half circle that all aim at one point, a black and red ribbon, bell, return lever. Times and angles
 * come from typeMotion.ts.
 */
const SAGE = "#8DBBA6";
const SAGE_D = "#5F927C";
const SAGE_L = "#BADACB";
const CHROME = "#D5DCE7";
const CHROME_D = "#8E99AB";
const [PX, PY] = [100, 77]; // printing point
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const FONT = "'Courier New', Courier, monospace";
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };

/** Type bar n of 40 rests in the basket; `k` = 1: its head is on the paper. */
const BARS = 40;
const barOf = (n: number, k: number) => {
  const a = (((n + 0.5) / BARS) * 2 - 1) * 1.02;
  const foot: P2 = [PX + 19 * Math.sin(a), 100 + 8 * Math.cos(a)];
  const turn = k * (Math.PI / 2);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const lift = Math.sin(k * Math.PI) * 7; // on its way it comes towards us
  return { foot, head: [foot[0] + 25 * Math.sin(a) * c + (PX - foot[0]) * s, foot[1] + 17 * Math.cos(a) * c + (PY + 1.5 - foot[1]) * s + lift * 0.5] as P2 };
};
const barNumber = (char: string) => { const k = keyOf(char); return k ? Math.min(BARS - 1, Math.round(((k.col + k.row * 0.25) / 11) * (BARS - 1))) : -1; };
const keyPlace = (row: number, col: number): P2 => [31 + col * 12.1 + row * 3.6, 137.5 + row * 10.6];

const Letters = ({ sheet, t }: { sheet: number; t: number }) => (
  <g fontFamily={FONT} fontWeight="700" fontSize="6.6" textAnchor="middle" fill={INK}>
    <text x={PX + 6.5 * PITCH} y={-FEED * 4.7} fontSize="8.4">APPLICATION</text><path d={`M${PX - 3} ${-FEED * 4.7 + 2.6} H${PX + 6.5 * PITCH + 29}`} stroke={INK} strokeWidth="1" />
    {strokes.map((s, i) => (sheet === 0 && t >= s.hit && s.char !== " " ? <text key={i} x={PX + s.col * PITCH} y={(s.line ? 0 : -FEED) + 2.4 + (rnd(i, 1) - 0.5) * 0.5} fill={s.isRed ? "#C8202B" : INK} opacity={(0.82 + 0.18 * rnd(i, 2)) * soft(t, s.hit - 0.2, s.hit + 1.6)}>{s.char}</text> : null))}
  </g>
);

export const TypewriterObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const s = (Math.max(0, t) * 0.75) % LOOP;
  const shift = -carriageAt(s) * PITCH; // the carriage goes to the left while the text grows to the right
  const roller = rollerAt(s);
  const lever = leverAt(s);

  const ribbon = ribbonAt(s) * 9;
  const ping = pingAt(s);
  const active = strokes.map((q) => ({ q, k: strokeAt(q, s), key: keyDownAt(q, s) }));
  const flying = active.filter((a) => Math.abs(a.k) > 0.002 && a.q.char !== " ").map((a) => ({ ...a, n: barNumber(a.q.char) }));
  const isRed = active.some((a) => a.q.isRed && a.k > 0.03);
  const down = (row: number, col: number) => active.reduce((m, a) => { const p = keyOf(a.q.char); return p && p.row === row && p.col === col ? Math.max(m, a.key) : m; }, 0);
  const space = active.reduce((m, a) => (a.q.char === " " ? Math.max(m, a.key) : m), 0);
  const typed = typedAt(s);
  const spool = typed * 11;
  const out = part(s, OUT, OUT + 34);
  const turned = roller * 24 + out * 420 + part(s, OUT + 36, OUT + 58) * 300;
  const paperTop = 9;
  // the sheet hangs from the printing line upwards; the first line sits one feed higher after the return
  const Sheet = ({ n, y }: { n: number; y: number }) => {
    const nod = 0.5 * Math.sin(s * 0.06);
    return <g transform={`translate(0 ${y.toFixed(2)})`}><path d={`M${PX - 13} 86 V${paperTop + 4} Q${PX + 26 + nod} ${paperTop - 1} ${PX + 77} ${paperTop + 4 + nod} V86 Z`} fill={PAPER} {...line} strokeWidth="2.4" /><path d={`M${PX - 9} ${paperTop + 9} V80`} stroke="#F3C6C6" strokeWidth="0.9" /><g transform={`translate(0 ${PY + (n ? 0 : -(roller - 1) * FEED)})`}><Letters sheet={n} t={s} /></g></g>;
  };
  const strip = (s * 0.9) % 6;
  return (
    <g opacity={soft(t, 0, 14)} transform={`translate(8.6 ${(14 + (1 - up) * 40).toFixed(2)}) scale(0.93)`}>
      <defs><Own.clipPath id="type-paper"><path d={`M0 -20 H220 V88 H0 Z`} /></Own.clipPath><Own.clipPath id="type-strip"><path d="M181 96 H196 V131 H181 Z" /></Own.clipPath></defs>
      {/* carriage: paper, roller, rail; all of it moves */}
      <g transform={`translate(${shift.toFixed(2)} 0)`}>
        <path d={`M${PX - 24} 56 H${PX + 88} V64 H${PX - 24} Z M${PX - 22} 64 V84 M${PX + 86} 64 V84`} fill={SAGE_D} {...line} strokeWidth="2.6" />
        <Own.g clipPath="url(#type-paper)">
          {out < 1 && <g opacity={1 - part(out, 0.3, 0.75)}><Sheet n={0} y={-out * 60} /></g>}{s > OUT + 34 && <Sheet n={1} y={(1 - part(s, OUT + 36, OUT + 58)) * 84} />}
        </Own.g>
        {/* roller; the paper goes round it, the line that is written lies on its front */}
        <path d={`M${PX - 24} 82 H${PX - 13} V96 H${PX - 24} Z M${PX + 77} 82 H${PX + 88} V96 H${PX + 77} Z`} fill="#33373F" {...line} strokeWidth="2.2" /><path d={`M${PX - 13} 85.6 H${PX + 77} V93 Q${PX + 32} 97 ${PX - 13} 93 Z`} fill="#D9DFEA" {...line} strokeWidth="2.2" /><path d={`M${PX - 22} 84.6 h7 M${PX + 79} 84.6 h7`} stroke="#6B7280" strokeWidth="1.6" strokeLinecap="round" />
        {/* knobs with ribs that show the turning */}
        {[PX - 33, PX + 88].map((x) => <g key={x}><rect x={x} y="78" width="9" height="18" rx="2.4" fill="#23262D" {...line} strokeWidth="2.2" />{range(4).map((i) => { const y = 80 + (((i * 4.5 + turned * 0.2) % 18) + 18) % 18 * 0.8; return <path key={i} d={`M${x + 2} ${y} H${x + 7}`} stroke="#8E99AB" strokeWidth="1.2" />; })}</g>)}
        {/* bail with two rubber wheels, scale */}
        <path d={`M${PX - 20} 60 H${PX + 84}`} stroke={INK} strokeWidth="3.8" strokeLinecap="round" /><path d={`M${PX - 20} 60 H${PX + 84}`} stroke={CHROME} strokeWidth="1.7" strokeLinecap="round" />{[PX - 4, PX + 68].map((x) => <g key={x}><rect x={x - 3} y="56" width="6" height="8" rx="1.6" fill="#33373F" {...line} strokeWidth="1.6" /><path d={`M${x - 1.6} ${58 + ((turned * 0.05) % 4)} h3.2`} stroke="#8E99AB" strokeWidth="1" /></g>)}
        {/* return lever */}
        <g transform={`rotate(${(lever * 34).toFixed(2)} ${PX - 30} 76)`}><path d={`M${PX - 30} 76 L${PX - 42} 59 Q${PX - 45} 54 ${PX - 50} 54`} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d={`M${PX - 30} 76 L${PX - 42} 59 Q${PX - 45} 54 ${PX - 50} 54`} fill="none" stroke={CHROME} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></g>
      </g>
      {/* body: back edge, deck with the basket, sides */}
      <path d="M20 97 H180 L186 128 H14 Z" fill={SAGE} {...o} strokeWidth={4.2} /><path d="M24 101 H176" stroke={SAGE_L} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M58 101 Q58 98 62 98 H138 Q142 98 142 101 Q144 129 100 130 Q56 129 58 101 Z" fill="#2A2D35" {...line} strokeWidth="3" />
      {/* type bars at rest */}
      <g strokeLinecap="round">{range(BARS).filter((n) => !flying.some((f) => f.n === n)).map((n) => { const b = barOf(n, 0); return <g key={n}><path d={`M${b.foot[0].toFixed(2)} ${b.foot[1].toFixed(2)} L${b.head[0].toFixed(2)} ${b.head[1].toFixed(2)}`} stroke={n % 2 ? "#AEB8C8" : CHROME} strokeWidth="1.05" /><circle cx={b.head[0]} cy={b.head[1]} r="1.15" fill={CHROME} stroke={INK} strokeWidth="0.5" /></g>; })}</g>
      <path d="M80 101 Q100 111 120 101" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" /><path d="M80 101 Q100 111 120 101" fill="none" stroke={CHROME_D} strokeWidth="2.2" strokeLinecap="round" />
      {/* spools */}
      {[38, 162].map((x, i) => <g key={x} {...line}><ellipse cx={x} cy="112" rx="14.5" ry="8.6" fill={SAGE_D} strokeWidth="2.6" /><ellipse cx={x} cy="110" rx={(i ? 10 : 12) + (i ? 1 : -1) * typed * 0.035} ry={((i ? 10 : 12) + (i ? 1 : -1) * typed * 0.035) * 0.58} fill="#23262D" strokeWidth="1.8" />{range(3).map((q) => { const a = ((spool + q * 120) * Math.PI) / 180; return <path key={q} d={`M${x} 110 L${x + Math.cos(a) * 7} ${110 + Math.sin(a) * 4}`} stroke="#8E99AB" strokeWidth="1.5" />; })}<ellipse cx={x} cy="110" rx="2.6" ry="1.6" fill={CHROME} strokeWidth="1.2" /></g>)}
      {/* bars in flight, and the ribbon that jumps up in front of the paper */}
      {(() => { const y = 95 - ribbon; const top = `M50 108 L76 ${y + 3} H124 L150 108`; return <g fill="none" strokeLinejoin="round"><path d={top} stroke={INK} strokeWidth="6.4" /><path d={top} stroke="#3A3D46" strokeWidth="2.4" transform="translate(0 -1.3)" /><path d={top} stroke="#C8202B" strokeWidth="2.2" transform="translate(0 1.4)" /><path d={`M93 ${y + 8} V${y - 1} M107 ${y + 8} V${y - 1}`} stroke={INK} strokeWidth="3.2" strokeLinecap="round" /><path d={`M93 ${y + 8} V${y - 1} M107 ${y + 8} V${y - 1}`} stroke={CHROME} strokeWidth="1.3" strokeLinecap="round" /></g>; })()}
      {flying.map(({ n, k, q }) => { const b = barOf(n, Math.max(0, k)); return <g key={`${q.line}${q.col}`} strokeLinecap="round"><path d={`M${b.foot[0]} ${b.foot[1]} L${b.head[0]} ${b.head[1]}`} stroke={INK} strokeWidth="4.2" /><path d={`M${b.foot[0]} ${b.foot[1]} L${b.head[0]} ${b.head[1]}`} stroke={CHROME} strokeWidth="1.9" /><g transform={`translate(${b.head[0].toFixed(2)} ${b.head[1].toFixed(2)})`}><rect x="-3" y="-3.6" width="6" height="7.2" rx="1" fill={CHROME} {...line} strokeWidth="1.6" />{q.rise > 9 && <text transform="scale(-1 1)" y="2" textAnchor="middle" fontSize="5.4" fontWeight="700" fontFamily={FONT} fill={INK} stroke="none">{q.char}</text>}</g></g>; })}
      {active.filter((a) => a.q.rise > 9 && s >= a.q.hit && s < a.q.hit + 16).map((a) => <g key={a.q.hit} {...line} strokeWidth="1.5" opacity={0.75 * puff((s - a.q.hit) / 16)}><path d={`M${PX - 6} ${PY - 5} l-2.6 -2.6 M${PX} ${PY - 7} v-3 M${PX + 6} ${PY - 5} l2.6 -2.6`} stroke={isRed ? "#C8202B" : INK} /></g>)}
      {/* bell */}
      <g transform={`translate(${(176 + (Math.sin(s * 0.42) * ping * 0.7)).toFixed(2)} 92)`} {...line}><path d="M-6 3 C-6 -6 6 -6 6 3 Z" fill="#FFC53D" strokeWidth="2" /><circle cy="-4.6" r="1.4" fill="#FFC53D" strokeWidth="1.2" />{ping > 0 && [0, 1].map((i) => <path key={i} d={`M${9 + i * 3.4} ${-5 - i * 2} q${2 + i} ${4 + i} 0 ${8 + i * 2} M${-9 - i * 3.4} ${-5 - i * 2} q${-2 - i} ${4 + i} 0 ${8 + i * 2}`} fill="none" strokeWidth="1.6" opacity={ping} />)}</g>
      {/* front with the keyboard: four rows on a slope */}
      <path d="M14 128 H186 L194 186 Q194 192 188 192 H12 Q6 192 6 186 Z" fill={SAGE} {...o} strokeWidth={4.4} /><path d="M20 131.6 H180 L186 181 H14 Z" fill="#3A5E50" {...line} strokeWidth="2" /><path d="M12 187 H188" stroke={SAGE_D} strokeWidth="2.6" strokeLinecap="round" />
      {ROWS.map((row, r) => range(11).map((c) => { const [x, y] = keyPlace(r, c); const k = down(r, c); const dy = k * 4.2; return <g key={`${r}${c}`} {...line}><path d={`M${x} ${y + 3} V${y + 8.4}`} stroke={CHROME_D} strokeWidth="1.7" /><ellipse cx={x} cy={y + 2.2 + dy * 0.6} rx="5.3" ry="4.5" fill={INK} strokeWidth="0" /><ellipse cx={x} cy={y + dy} rx="5" ry="4.2" fill={blend(k, "#F8F1DF", "#FFE08A")} strokeWidth="1.6" /><ellipse cx={x} cy={y + dy} rx="4.1" ry="3.3" fill="none" stroke={CHROME_D} strokeWidth="0.7" /><text x={x} y={y + dy + 1.75} textAnchor="middle" fontSize="4.9" fontWeight="700" fontFamily="Arial, sans-serif" fill={INK} stroke="none">{row[c]}</text></g>; }))}
      <rect x="58" y={179.4 + space * 2.4} width="86" height="6.4" rx="3" fill="#F8F1DF" {...line} strokeWidth="1.9" />
      {/* box that reads the punched strip and moves the keys */}
      <g {...line}><path d="M178 131 H199 V101 H178 Z" fill="#FFC53D" strokeWidth="2.6" transform="translate(-1 0)" /><Own.g clipPath="url(#type-strip)"><path d="M182 96 H195 V131 H182 Z" fill={PAPER} strokeWidth="1.4" />{range(8).flatMap((i) => range(4).filter((c) => rnd((i - Math.floor((s * 0.9) / 6) + 400) % 97, c + 3) > 0.45).map((c) => <circle key={`${i}${c}`} cx={184.2 + c * 2.9} cy={94 + i * 6 + strip - 6} r="0.95" fill={INK} stroke="none" />))}</Own.g><path d="M180 106 H197 M180 125 H197" strokeWidth="1.8" /></g>
      {s > RETURN + 24 && s < RETURN + 42 && <path d={`M${(PX + 98 + (s - RETURN - 24) * 0.4).toFixed(2)} 74 l5 -2 M${(PX + 98 + (s - RETURN - 24) * 0.4).toFixed(2)} 82 h5`} {...line} strokeWidth="1.8" opacity={puff((s - RETURN - 24) / 18)} />}
    </g>
  );
};
