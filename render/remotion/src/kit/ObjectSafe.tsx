import { type Draw, BLUE, BLUE_D, GREEN, GREEN_D, INK, PAPER, ease } from "./objectStyle";
import { CAM, FALL, FENCE, FENCE_AT, LOCK, MOVES, NOSE_AT, PICKUPS, PIVOT, SPINDLE, STOPS, THROW, WHEEL, boltsAt, dialAt, dialSpeed, doorAt, gateAt, glassAt, handleAt, hazeAt, leverAt, lightAt, part, pinsAt, readingAt, slotAt, viewAt, yawAt } from "./safeMotion";

/**
 * A safe in a cellar, opened by a small dialling machine that holds on to the door with magnets and turns the knob with a
 * belt. The door turns to glass round the dial, so the lock can be watched at work: three wheels, cam, lever, bolt. Later
 * the whole door is glass for a moment: handle, bolt work. Then it swings open and shows the same lock from the inside.
 * Every corner has a place in space and is projected; all motion comes from safeMotion.ts.
 */
type V = [number, number, number];
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const f2 = (v: number) => v.toFixed(2);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const RAD = Math.PI / 180;
const DOOR = { x: 44, y0: 28, y1: 160, w: 112, thick: 16 };
const PAINT = "#35604E";
const PAINT_D = "#24463A";
const PAINT_L = "#5B8C76";
const BRASS = "#D8A83F";
const BRASS_D = "#A97A20";
const STEEL = "#C3CBD6";
const STEEL_D = "#8E96A3";
const WHEELS = [{ fill: BLUE, dark: BLUE_D }, { fill: "#F08A24", dark: "#B85F0E" }, { fill: GREEN, dark: GREEN_D }]; // wheel 3, 2, 1
const FONT = "Arial, sans-serif";

/* ---------------------------------------------------------------- dial */
const Dial = ({ t, sw = 0.8 }: { t: number; sw?: number }) => {
  const speed = dialSpeed(t);
  const blur = Math.min(1, Math.max(0, (speed - 1.8) / 3)); // marks that run faster than half their gap would seem to run back
  return (
    <g>
      <circle r="17" fill={BRASS} {...line} strokeWidth={sw * 1.5} /><circle r="15.4" fill="#1D2430" stroke={INK} strokeWidth={sw * 0.7} />
      <circle r="13.9" fill="none" stroke="#C9D2DE" strokeWidth="2" opacity={f2(blur * 0.42)} /><circle r="10.6" fill="none" stroke="#C9D2DE" strokeWidth="2.4" opacity={f2(blur * 0.2)} />
      <g transform={`rotate(${f2(dialAt(t) - 108)})`}>
        <g opacity={f2(1 - blur * 0.9)}>
          <path d={range(100).map((i) => { const a = i * 3.6 * RAD; const r = i % 10 === 0 ? 12.2 : i % 5 === 0 ? 12.9 : 13.6; return `M${f2(15 * Math.sin(a))} ${f2(-15 * Math.cos(a))} L${f2(r * Math.sin(a))} ${f2(-r * Math.cos(a))}`; }).join(" ")} stroke={PAPER} strokeWidth="0.36" />
          {range(10).map((i) => <text key={i} transform={`rotate(${i * 36}) translate(0 -9.1)`} textAnchor="middle" fontSize="2.9" fontWeight="700" fontFamily={FONT} fill={PAPER} stroke="none">{i * 10}</text>)}
        </g>
        <circle r="7.6" fill={STEEL} {...line} strokeWidth={sw} /><path d={range(24).map((i) => { const a = i * 15 * RAD; return `M${f2(7.4 * Math.sin(a))} ${f2(-7.4 * Math.cos(a))} L${f2(6 * Math.sin(a))} ${f2(-6 * Math.cos(a))}`; }).join(" ")} stroke={INK} strokeWidth="0.55" opacity={f2(1 - blur * 0.6)} /><circle r="4.6" fill="#E6EBF2" stroke={INK} strokeWidth={sw * 0.6} /><path d="M0 -4.2 V-1.6" stroke={INK} strokeWidth="0.8" strokeLinecap="round" />
      </g>
      <path d="M-2.2 -19.6 H2.2 L0 -15.2 Z" fill="#E5484D" {...line} strokeWidth={sw * 0.8} />
    </g>
  );
};

/* ---------------------------------------------------------------- the lock, seen through the door */
const on = (r: number, a: number) => `${f2(r * Math.sin(a * RAD))} ${f2(-r * Math.cos(a * RAD))}`;
const NOTCH = 5.75;
const WHEEL_PATH = `M${on(WHEEL, NOTCH)} A${WHEEL} ${WHEEL} 0 1 1 ${on(WHEEL, -NOTCH)} L-3.4 -25.8 H3.4 Z`;
const NOTCH_PATH = `M${on(WHEEL, -NOTCH)} L-3.4 -25.8 H3.4 L${on(WHEEL, NOTCH)}`;
/** The cam: right side of the slot steep, then a flat floor, on the left the hook that pulls the nose along. */
const CAM_PATH = `M${on(CAM, 9)} A${CAM} ${CAM} 0 1 1 ${on(CAM, -48)} Q${on(CAM - 1.5, -44)} ${on(17.6, -47)} Q${on(14, -54)} ${on(12.6, -42)} L${on(12.4, -10)} Q${on(12.4, 4)} ${on(17, 6)} Z`;
/** The lever is a claw: the upper finger carries the fence, the lower one ends in the nose, so the gates stay in sight. */
const LEVER = "M-9 0 A9 9 0 0 1 -5 -7.5 L35 -44 Q37.4 -46.4 41 -46.4 H58 Q62.8 -46.4 62.8 -42 V-37.4 H50 Q44.6 -37.4 43 -33.6 L42 -30.6 H50 Q58.8 -30.6 58.4 -21.4 Q58.2 -18.4 55.6 -18.4 Q53 -18.4 52.6 -21.6 Q52.2 -24.6 48 -24.6 H41 Q35 -24 31 -14 Q24 4 6 7.5 A9 9 0 0 1 -9 0 Z";
const Lock = ({ t, detail }: { t: number; detail: number }) => {
  const lever = leverAt(t);
  const pins = pinsAt(t);
  const gates = [0, 1, 2].map((k) => gateAt(k, t));
  const speed = dialSpeed(t);
  const lined = part(t, 203, 210) - part(t, 236, 241);
  const tail = lever.lean * 0.55;
  const spin = slotAt(t) + NOSE_AT;
  const shift = (k: number) => k * 2.4;
  return (
    <g>
      <path d="M-98 -46 H38 Q46 -46 46 -38 V40 Q46 48 38 48 H-98 Q-104 48 -104 42 V-40 Q-104 -46 -98 -46 Z" fill={BRASS} {...line} strokeWidth="3" /><path d="M-94 -40 H34 Q40 -40 40 -34 V36 Q40 42 34 42 H-94 Q-98 42 -98 38 V-36 Q-98 -40 -94 -40 Z" fill="#33405A" stroke={INK} strokeWidth="1.4" />
      <path d="M-104 -16 h8 v32 h-8 Z" fill="#33405A" />
      {[[-91, -33], [33, -33], [-91, 35], [33, 35]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${[20, 75, 140, 105][i]})`}><circle r="4" fill={BRASS} stroke={INK} strokeWidth="1.2" /><path d="M-2.6 0 H2.6" stroke={INK} strokeWidth="1.2" /></g>)}
      {/* flat spring under the lever */}
      <path d={`M-14 39 H-30 L-38 32 H-58 Q-76 ${f2(32 - tail)} -79 ${f2(18.6 - tail)}`} fill="none" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" strokeLinecap="round" /><path d={`M-14 39 H-30 L-38 32 H-58 Q-76 ${f2(32 - tail)} -79 ${f2(18.6 - tail)}`} fill="none" stroke="#7DB3FF" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* lock bolt */}
      <g transform={`translate(${f2(lever.shift)} 0)`}><path d="M-92 -14 H-52 V14 H-92 Z" fill="#F5C64A" {...line} strokeWidth="2" /><path d="M-89 -10 H-56" stroke="#FFE9A8" strokeWidth="2" strokeLinecap="round" /><path d="M-91 -13 V13" stroke="#FFF3D0" strokeWidth="1.6" /></g>
      {/* three wheels, the last one behind; each a little lower so that all can be seen */}
      {[2, 1, 0].map((k) => (
        <g key={k} transform={`translate(${shift(k)} ${shift(k)})`}>
          <g transform={`rotate(${f2(gates[k] + FENCE_AT)})`}>
            <path d={WHEEL_PATH} fill={WHEELS[k].fill} {...line} strokeWidth="1.7" /><circle r="28.4" fill="none" stroke={WHEELS[k].dark} strokeWidth="1.2" strokeDasharray={`${f2(2 * Math.PI * 28.4 * 0.9)} ${f2(2 * Math.PI * 28.4 * 0.1)}`} transform="rotate(-72)" />
            {k === 0 && speed < 30 && range(24).map((i) => i > 0 && i < 23 && <path key={i} d={`M${on(33, i * 15)} L${on(31, i * 15)}`} stroke={WHEELS[k].dark} strokeWidth="1" opacity={f2(Math.max(0.15, 1 - speed / 8))} />)}
          </g>
        </g>
      ))}
      {/* gates of the hidden wheels, dashed */}
      {[2, 1].map((k) => <g key={k} transform={`translate(${shift(k)} ${shift(k)}) rotate(${f2(gates[k] + FENCE_AT)})`}><path d={NOTCH_PATH} fill={WHEELS[k].fill} fillOpacity="0.35" stroke={INK} strokeWidth="1.1" strokeDasharray="2 1.3" /></g>)}
      <path d={`M${on(23, FENCE_AT)} L${on(43, FENCE_AT)}`} stroke="#FFE08A" strokeWidth="5.4" strokeLinecap="round" opacity={f2(lined * 0.95)} />
      {/* way each gate still has to go to the line of the fence */}
      {detail > 0.02 && gates.map((g, k) => { const r = 38 + k * 3; const a = Math.max(-178, Math.min(178, g)); const far = Math.abs(a); return far > 2 && t < FALL ? <g key={k} opacity={f2(detail)}><path d={`M${on(r, FENCE_AT)} A${r} ${r} 0 0 ${a > 0 ? 1 : 0} ${on(r, FENCE_AT + a / 2)} A${r} ${r} 0 0 ${a > 0 ? 1 : 0} ${on(r, FENCE_AT + a)}`} fill="none" stroke={WHEELS[k].fill} strokeWidth="1.9" /><circle cx={on(r, FENCE_AT + a).split(" ")[0]} cy={on(r, FENCE_AT + a).split(" ")[1]} r="2.3" fill={WHEELS[k].fill} stroke={INK} strokeWidth="0.8" /></g> : null; })}
      {/* cam and spindle */}
      <g transform={`rotate(${f2(spin)})`}><path d={CAM_PATH} fill={BRASS} {...line} strokeWidth="1.7" /><path d="M-9 9 A12.8 12.8 0 0 0 11 6.4" fill="none" stroke="#FFE9A8" strokeWidth="1.4" strokeLinecap="round" /></g>
      <circle r="7.2" fill={STEEL} {...line} strokeWidth="1.6" /><path d="M0 0 V-6.4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${f2(spin)})`} /><path d="M-4.6 -2.4 A5.2 5.2 0 0 1 -1 -5" fill="none" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" />
      {/* pins (round, on the one that pushes) and stops (square, on the one that is pushed) */}
      {pins.map((p, k) => { const r = [18.4, 25, 30][k]; const push = PICKUPS.filter((q) => q.wheel === k).reduce((v, q) => { const d = t - q.frame; return d >= 0 && d < 9 ? Math.max(v, 1 - d / 9) : v; }, 0); return <g key={k}><g transform={`rotate(${f2(p.stop)}) translate(0 ${-r})`}><rect x="-1.7" y="-2.6" width="3.4" height="5.2" rx="0.8" fill={WHEELS[k].fill} stroke={INK} strokeWidth="1" /></g><g transform={`rotate(${f2(p.pin)}) translate(0 ${-r})`}><circle r="2.1" fill={k ? WHEELS[k - 1].fill : BRASS} stroke={INK} strokeWidth="1" />{push > 0 && <circle r={f2(3 + (1 - push) * 6)} fill="none" stroke="#FFF3D0" strokeWidth={f2(1.6 * push)} />}</g></g>; })}
      {/* lever with nose and fence */}
      <g transform={`translate(${f2(PIVOT + lever.shift)} 0) rotate(${f2(lever.lean)})`}>
        <path d={LEVER} fill="#E5484D" fillOpacity="0.82" {...line} strokeWidth="2" /><path d="M-3 -4 L36 -39.5" stroke="#FFB9BB" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-7 3 L-16 11" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M-7 3 L-16 11" stroke="#E5484D" strokeWidth="2.4" strokeLinecap="round" />
        <g transform={`translate(${f2(FENCE[0] - PIVOT)} ${f2(FENCE[1])}) rotate(${FENCE_AT})`}><rect x="-3" y="-2.6" width="6" height="4.3" rx="0.6" fill="#FFF3D0" {...line} strokeWidth="1.4" /></g>
        <circle r="5" fill={STEEL} {...line} strokeWidth="1.6" /><path d="M-3 -1.6 L3 1.6" stroke={INK} strokeWidth="1.5" />
      </g>
    </g>
  );
};

/* ---------------------------------------------------------------- bolt work on the inner side of the door, in door units */
const SCREWS = [[11, 40], [101, 39], [11, 149], [101, 149], [56, 38], [30, 62], [54, 108]];
const Works = ({ t, detail, sw }: { t: number; detail: number; sw: number }) => {
  const turn = handleAt(t);
  const b = boltsAt(t);
  const slip = (3 * b) / THROW;
  const e = (v: number) => ({ ...line, strokeWidth: v * sw });
  const bolt = (d: string, key: number) => <path key={key} d={d} fill={STEEL} {...e(1.1)} />;
  return (
    <g>
      <path d="M6 34 H106 V154 H6 Z" fill="#DCE4EE" {...e(1.1)} /><path d="M9 37 H103 V151 H9 Z" fill="none" stroke={BRASS} strokeWidth={0.9 * sw} />
      {SCREWS.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i * 47 + 12})`}><circle r="1.8" fill={STEEL_D} {...e(0.7)} /><path d="M-1.1 0 H1.1" stroke={INK} strokeWidth={0.6 * sw} /></g>)}
      {/* time lock: three small clocks, each at its own hour; they are read from the inside */}
      <path d="M8.6 62 H25 V116 H8.6 Z" fill={BRASS} {...e(1)} />
      {[72, 89, 106].map((y, i) => <g key={y} transform={`translate(16.8 ${y})`}><circle r="6.6" fill="#FFF8E6" {...e(0.9)} />{range(12).map((k) => <path key={k} d={`M${on(5.8, k * 30)} L${on(4.9, k * 30)}`} stroke={INK} strokeWidth={0.45 * sw} />)}<path d={`M0 0 L${on(3, -60 - i * 95)}`} stroke={INK} strokeWidth={0.9 * sw} strokeLinecap="round" /><path d={`M0 0 L${on(4.6, 40 + i * 130 - t * 0.2)}`} stroke="#E5484D" strokeWidth={0.6 * sw} strokeLinecap="round" /><circle r="0.8" fill={INK} /></g>)}
      {/* bolts */}
      {[48, 74, 108, 142].map((y, i) => bolt(`M${f2(92 - b)} ${y - 4.5} H${f2(120 - b)} Q${f2(122.4 - b)} ${y - 4.5} ${f2(122.4 - b)} ${y} Q${f2(122.4 - b)} ${y + 4.5} ${f2(120 - b)} ${y + 4.5} H${f2(92 - b)} Z`, i))}
      {[48, 74, 108, 142].map((y) => <path key={y} d={`M${f2(100 - b)} ${y - 2.2} H${f2(118 - b)}`} stroke={PAPER} strokeWidth={1.1 * sw} strokeLinecap="round" />)}
      {[34, 64].map((x, i) => bolt(`M${x - 4} ${f2(56 + b)} V${f2(21 + b)} Q${x - 4} ${f2(18.6 + b)} ${x} ${f2(18.6 + b)} Q${x + 4} ${f2(18.6 + b)} ${x + 4} ${f2(21 + b)} V${f2(56 + b)} Z`, i))}
      {[30, 56].map((x, i) => bolt(`M${x - 4} ${f2(136 - b)} V${f2(167 - b)} Q${x - 4} ${f2(169.4 - b)} ${x} ${f2(169.4 - b)} Q${x + 4} ${f2(169.4 - b)} ${x + 4} ${f2(167 - b)} V${f2(136 - b)} Z`, i))}
      {/* one frame moves them all: straight for the bolts at the side, through slanting slots for those above and below */}
      <g transform={`translate(${f2(-b)} 0)`}>
        <path d="M26 41 H99 V152 H22 V133 H72 V117 H90 V60 H26 Z" fill="#8FA9CC" {...e(1.3)} /><path d="M28.4 43.4 H96 V149" fill="none" stroke="#C9DAF0" strokeWidth={1.1 * sw} />
        <path d="M34 45 L46 57 M64 45 L76 57 M30 148 L42 136 M56 148 L68 136" stroke={INK} strokeWidth="4.6" strokeLinecap="round" /><path d="M34 45 L46 57 M64 45 L76 57 M30 148 L42 136 M56 148 L68 136" stroke="#DCE4EE" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M78 121 V136" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M78 121 V136" stroke="#DCE4EE" strokeWidth="3.2" strokeLinecap="round" />
        {[48, 74, 108, 142].map((y) => <circle key={y} cx="94.4" cy={y} r="1.6" fill={INK} />)}
      </g>
      {[34, 64].map((x) => <circle key={x} cx={x} cy={f2(45 + b)} r="2.1" fill={BRASS} {...e(0.8)} />)}{[30, 56].map((x) => <circle key={x} cx={x} cy={f2(148 - b)} r="2.1" fill={BRASS} {...e(0.8)} />)}
      {/* guides screwed to the door */}
      {[48, 74, 108, 142].map((y) => <path key={y} d={`M101 ${y - 6.4} h4 v12.8 h-4 Z`} fill={STEEL_D} {...e(0.9)} />)}
      {/* the bar that stands against the lock bolt: the handle cannot turn before the bolt is out of its way */}
      <g transform={`translate(${f2(slip)} 0)`}><path d="M38.4 79 H50 V89 H45.4 V114.6 H82 V121.4 H38.4 Z" fill="#C86FB0" {...e(1.1)} /></g>
      <g transform={`translate(78 ${SPINDLE.y}) scale(${LOCK})`}><Lock t={t} detail={detail} /></g>
      {/* hub of the handle with its two pins */}
      <circle cx="78" cy="122" r="6.6" fill={BRASS} {...e(1)} />
      <g transform={`rotate(${f2(turn)} 78 122)`}><path d="M78 122 V134" stroke={INK} strokeWidth="5.4" strokeLinecap="round" /><path d="M78 122 V134" stroke={BRASS} strokeWidth="3.4" strokeLinecap="round" /><circle cx="78" cy="134" r="1.9" fill={PAPER} {...e(0.8)} /><circle cx="78" cy="119" r="1.3" fill={PAPER} {...e(0.7)} /></g>
    </g>
  );
};

/* ---------------------------------------------------------------- outer side of the door */
const TAGS = [66, 148, 206];
const Robot = ({ t }: { t: number }) => {
  const tight = part(t, 5, 17);
  const speed = dialSpeed(t);
  const [ax, ay, ar, bx, by, br] = [44, 63, 5, 78, SPINDLE.y, 8.2];
  const len = Math.hypot(bx - ax, by - ay); const [nx, ny] = [-(by - ay) / len, (bx - ax) / len];
  const hum = speed > 0.3 ? 0.1 * Math.sin(t * 2.6) : 0;
  const sag = 2.6 * (1 - tight) + (speed > 1 ? 0.4 * Math.sin(t * 1.9) : 0);
  const belt = `M${f2(ax + nx * ar)} ${f2(ay + ny * ar)} Q${f2((ax + bx) / 2 + nx * 6.6 - nx * sag)} ${f2((ay + by) / 2 + ny * 6.6 + sag * 1.4)} ${f2(bx + nx * br)} ${f2(by + ny * br)} A${br} ${br} 0 0 0 ${f2(bx - nx * br)} ${f2(by - ny * br)} Q${f2((ax + bx) / 2 - nx * 6.6)} ${f2((ay + by) / 2 - ny * 6.6 + sag)} ${f2(ax - nx * ar)} ${f2(ay - ny * ar)} A${ar} ${ar} 0 0 0 ${f2(ax + nx * ar)} ${f2(ay + ny * ar)} Z`;
  return (
    <g>
      <path d={belt} fill="none" stroke={INK} strokeWidth="3" /><path d={belt} fill="none" stroke="#F5B921" strokeWidth="1.3" /><path d={belt} fill="none" stroke={INK} strokeWidth="1.3" strokeDasharray="0.7 1.3" strokeDashoffset={f2(dialAt(t) * RAD * br)} opacity={f2(Math.max(0, 0.7 - speed / 6))} />
      <g transform={`translate(${f2(hum)} 0)`}>
        <path d="M14 78 h8 v6 h-8 Z M34 78 h8 v6 h-8 Z" fill="#E5484D" {...line} strokeWidth="1.1" /><path d="M14 82 h8 v2 h-8 Z M34 82 h8 v2 h-8 Z" fill={PAPER} />
        <rect x="11" y="42" width="30" height="37" rx="3" fill="#F3F6FA" {...line} strokeWidth="1.5" /><path d="M41 58 H47 V68 H41 Z" fill={STEEL_D} {...line} strokeWidth="1.1" />
        <rect x="14" y="45.4" width="24" height="12" rx="1.4" fill="#1B2338" {...line} strokeWidth="0.9" /><text x="26" y="54.4" textAnchor="middle" fontSize="8" fontWeight="900" fontFamily="Consolas, monospace" fill="#8CF0B0" stroke="none">{String(Math.round(readingAt(t)) % 100).padStart(2, "0")}</text>
        {[0, 1, 2].map((i) => <g key={i}><rect x={14 + i * 8.3} y="61" width="7.4" height="7" rx="1" fill={t > TAGS[i] ? WHEELS[2 - i].fill : "#DDE3EE"} {...line} strokeWidth="0.7" />{t > TAGS[i] && <text x={17.7 + i * 8.3} y="66.2" textAnchor="middle" fontSize="4.8" fontWeight="900" fontFamily={FONT} fill={PAPER} stroke="none">{STOPS[i]}</text>}</g>)}
        <path d="M15 72 h10 M15 75 h6" stroke={STEEL_D} strokeWidth="1.1" strokeLinecap="round" /><circle cx="35" cy="73.4" r="2" fill="#38C172" stroke={INK} strokeWidth="0.7" />
      </g>
      <g transform={`translate(${ax} ${ay}) rotate(${f2(dialAt(t) * 1.6)})`}><circle r={ar} fill={STEEL} {...line} strokeWidth="1.1" />{speed < 5 && <path d="M0 -3.6 V3.6 M-3.6 0 H3.6" stroke={INK} strokeWidth="0.8" />}<circle r="1.2" fill={INK} /></g>
    </g>
  );
};
const Handle = ({ t }: { t: number }) => (
  <g transform={`translate(78 122) rotate(${f2(handleAt(t))})`}><path d="M0 0 H12 Q18 0 21 3 L23 4" fill="none" {...line} strokeWidth="6" /><path d="M0 0 H12 Q18 0 21 3 L23 4" fill="none" stroke={STEEL} strokeWidth="3.4" strokeLinecap="round" /><circle cx="25" cy="5" r="5" fill={BRASS} {...line} strokeWidth="1.4" /><path d="M22.4 3.4 A3 3 0 0 1 25 1.8" fill="none" stroke="#FFE9A8" strokeWidth="1.2" strokeLinecap="round" /><circle r="5.2" fill={BRASS} {...line} strokeWidth="1.4" /><circle r="1.8" fill={INK} /></g>
);
const Face = ({ t }: { t: number }) => (
  <g>
    <path d="M6 35 H106 V153 H6 Z" fill="none" stroke={BRASS} strokeWidth="1.1" /><path d="M9 45 Q15 44 16 38 H96 Q97 44 103 45 V143 Q97 144 96 150 H16 Q15 144 9 143 Z" fill="none" stroke={BRASS} strokeWidth="0.7" />
    <path d="M4 32 H60" stroke={PAINT_L} strokeWidth="1.4" strokeLinecap="round" />
    {/* a painted branch, as old safes have it */}
    <path d="M18 132 Q34 118 52 128 M28 124.6 Q27 118 32 115 M38 122 Q42 116 48 117 M24 128 Q20 122 14 122" fill="none" stroke={BRASS} strokeWidth="1" strokeLinecap="round" />{[[32, 113.6, 20], [49, 116.4, 70], [13, 121.6, -60], [54, 128.4, 100], [36, 128, 130]].map(([x, y, a]) => <path key={x} d="M0 2.6 C-2.4 1 -1.8 -2 0 -3.4 C1.8 -2 2.4 1 0 2.6 Z" fill={BRASS} transform={`translate(${x} ${y}) rotate(${a})`} />)}
    <g transform={`translate(78 ${SPINDLE.y})`}><circle r="19.4" fill={PAINT_D} opacity="0.7" /><Dial t={t} /></g>
    <Robot t={t} />
  </g>
);

/* ---------------------------------------------------------------- what lies in the safe */
const Letters = (
  <g><path d="M-15 0 H15 V-3 H-15 Z" fill="#F3E3C0" {...line} strokeWidth="1" /><path d="M-14 -3 H14.6 V-5.6 H-14 Z" fill="#CFE0FB" {...line} strokeWidth="1" /><path d="M-15 -5.6 H14 V-8.6 H-15 Z" fill={PAPER} {...line} strokeWidth="1" /><path d="M-13.4 -8.6 H15 V-11.4 H-13.4 Z" fill="#F3E3C0" {...line} strokeWidth="1" /><path d="M-15 -11.4 H14.4 V-14.4 H-15 Z" fill="#F7D3D8" {...line} strokeWidth="1" /><path d="M-1.8 0 V-14.4 H2 V0 Z" fill="#E5484D" {...line} strokeWidth="0.8" /><path d="M0 -14.6 C-7 -21 -10 -15 0 -14.6 C7 -21 10 -15 0 -14.6 M-0.6 -14 l-4 4 M0.8 -14 l4.4 3.4" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><path d="M0 -14.6 C-7 -21 -10 -15 0 -14.6 C7 -21 10 -15 0 -14.6 M-0.6 -14 l-4 4 M0.8 -14 l4.4 3.4" fill="none" stroke="#E5484D" strokeWidth="1.3" strokeLinecap="round" /></g>
);
const Cactus = (
  <g><path d="M-9 -11 H9 L7 0 H-7 Z" fill="#C8693C" {...line} strokeWidth="1.2" /><path d="M-10 -13.4 H10 V-10 H-10 Z" fill="#E58A5A" {...line} strokeWidth="1.2" /><path d="M-7 -13.4 C-10 -20 -8 -29 0 -29 C8 -29 10 -20 7 -13.4 Z" fill="#3FA35E" {...line} strokeWidth="1.3" /><path d="M7 -20 q7 1 6 -7 q-0.4 -3 -3 -2.4 q-1.6 1 -1 4 q-0.6 1.4 -2.6 1.2" fill="#3FA35E" {...line} strokeWidth="1.1" /><path d="M-4 -14.6 Q-5.4 -21 -3 -27 M0 -14.6 V-28 M4 -14.6 Q5.4 -21 3 -27" fill="none" stroke="#2A7A45" strokeWidth="1" /><path d={range(12).map((i) => `M${f2(-6 + (i % 4) * 4)} ${-17 - Math.floor(i / 4) * 4} l-1.1 -1 m1.1 1 l1.1 -1`).join(" ")} stroke={PAPER} strokeWidth="0.55" strokeLinecap="round" /><g transform="translate(0 -30.4)">{range(7).map((i) => <path key={i} d="M0 0 C-2.6 -2.4 -1.6 -5.6 0 -6.4 C1.6 -5.6 2.6 -2.4 0 0 Z" fill={i % 2 ? "#FF8FB1" : "#F0648F"} stroke={INK} strokeWidth="0.7" transform={`rotate(${-78 + i * 26})`} />)}<circle r="1.6" fill="#FFD23F" stroke={INK} strokeWidth="0.6" /></g></g>
);
const TinBox = (
  <g><path d="M-22 -18 H22 V0 H-22 Z" fill="#4C78B8" {...line} strokeWidth="1.3" /><path d="M-23.4 -24 H23.4 V-17 H-23.4 Z" fill="#6C97D4" {...line} strokeWidth="1.3" /><path d="M-19 -12 H-6 M6 -12 H19 M-19 -4 H19" stroke="#2F5488" strokeWidth="1.2" strokeLinecap="round" /><path d="M-3.6 -19 H3.6 V-10 H-3.6 Z" fill={BRASS} {...line} strokeWidth="1" /><path d="M0 -15.6 v3" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><path d="M-7 -24 q0 -5 7 -5 q7 0 7 5" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /><path d="M-20 -21.6 H-6" stroke="#B5D0F2" strokeWidth="1.2" strokeLinecap="round" /></g>
);

export const SafeObject: Draw = ({ t }) => {
  const view = viewAt(t);
  const yaw = yawAt(t) * RAD;
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const theta = doorAt(t) * RAD;
  const [ct, st] = [Math.cos(theta), Math.sin(theta)];
  const light = lightAt(t);
  const glass = glassAt(t);
  const FAR = 1400;
  const P = ([x, y, z]: V): [number, number] => { const X = (x - 100) * cy - (z + 50) * sy; const Z = (x - 100) * sy + (z + 50) * cy - 50; const p = FAR / (FAR - Z); return [100 + X * p, 100 + (y - 100) * p]; };
  const poly = (list: V[]) => `M${list.map((v) => { const [a, b] = P(v); return `${f2(a)} ${f2(b)}`; }).join(" L")} Z`;
  const open = (list: V[]) => poly(list).slice(0, -2);
  /** Drawing plane through `at`, spanned by one step in each direction. */
  const plane = (at: (u: number, v: number) => V, u: number, v: number) => { const [x, y] = P(at(u, v)); const [xu, yu] = P(at(u + 1, v)); const [xv, yv] = P(at(u, v + 1)); return `matrix(${(xu - x).toFixed(4)} ${(yu - y).toFixed(4)} ${(xv - x).toFixed(4)} ${(yv - y).toFixed(4)} ${f2(x)} ${f2(y)}) translate(${-u} ${-v})`; };
  const D = (u: number, y: number, k: number): V => [DOOR.x + u * ct + k * st, y - (handleAt(t) > 80 ? 0 : 0.3), u * st - k * ct];
  const sheet = (inset: number, k: number) => poly([D(inset, DOOR.y0 + inset, k), D(DOOR.w - inset, DOOR.y0 + inset, k), D(DOOR.w - inset, DOOR.y1 - inset, k), D(inset, DOOR.y1 - inset, k)]);
  const rim = (inset: number, k0: number, k1: number) => poly([D(DOOR.w - inset, DOOR.y0 + inset, k0), D(DOOR.w - inset, DOOR.y0 + inset, k1), D(DOOR.w - inset, DOOR.y1 - inset, k1), D(DOOR.w - inset, DOOR.y1 - inset, k0)]);
  const isOut = P(D(112, 94, 0))[0] > P(D(0, 94, 0))[0]; // we see the outer side
  const wall = (x: number, z: number, y: number): V => [x, y, z];
  const STEPS: [number, number, number, string][] = [[0, 0, 5, "#4D7A66"], [3, 5, 10, STEEL_D], [6, 10, 16, STEEL]];

  const lens = glass <= 1 ? 48 * glass : 48 + (glass - 1) * 84;
  const lensX = 78 - 8 * Math.min(1, glass * glass);
  const outside = (
    <g transform={plane((u, y) => D(u, y, 0), 56, 94)}>
      <Face t={t} />
      {lens > 0.5 && <g><clipPath id="safe-lens"><circle cx={f2(lensX)} cy="86" r={f2(lens)} /></clipPath><g clipPath="url(#safe-lens)"><path d="M-13 14 H125 Q131 14 131 20 V166 Q131 172 125 172 H-13 Q-19 172 -19 166 V20 Q-19 14 -13 14 Z" fill="#A9BFB4" {...line} strokeWidth="2.6" /><path d="M0 28 H112 V160 H0 Z M112 42 h13 v12 h-13 Z M112 68 h13 v12 h-13 Z M112 102 h13 v12 h-13 Z M112 136 h13 v12 h-13 Z M29 15.6 h10 V28 h-10 Z M59 15.6 h10 V28 h-10 Z M25 160 h10 v11 h-10 Z M51 160 h10 v11 h-10 Z" fill="#F6F8FB" stroke={INK} strokeWidth="1.2" /><Works t={t} detail={part(t, 58, 70) - part(t, 236, 242)} sw={Math.min(1, 1.6 / view.zoom + 0.1)} /><circle cx="78" cy={SPINDLE.y} r="17" fill="none" stroke={PAINT_D} strokeWidth="0.7" strokeDasharray="2.4 1.6" opacity={f2(1 - part(t, 48, 64) + part(t, 262, 272))} /></g><circle cx={f2(lensX)} cy="86" r={f2(lens)} fill="none" stroke={INK} strokeWidth="2.2" /><circle cx={f2(lensX)} cy="86" r={f2(Math.max(0, lens - 1.7))} fill="none" stroke={PAPER} strokeWidth="1.2" opacity="0.8" /></g>}
      <g opacity={view.zoom > 3 ? 0 : f2(1 - part(view.zoom, 2.2, 3))}><Handle t={t} /></g>
    </g>
  );

  const hinges = view.zoom < 3.9 && [46, 142].map((y) => { const [x, yy] = P([43, y, 3]); return <g key={y} transform={`translate(${f2(x)} ${f2(yy)})`}><path d="M-6 -12 H6 V12 H-6 Z" fill={BRASS} {...line} strokeWidth="1.8" /><path d="M-6 -4 H6 M-6 4 H6" stroke={INK} strokeWidth="1.3" /><path d="M-3 -9.4 V-6.6 M-3 -1.6 V1.6 M-3 6.4 V9.4" stroke="#FFE9A8" strokeWidth="1.5" strokeLinecap="round" /><circle cy="-14" r="3" fill={BRASS_D} {...line} strokeWidth="1.3" /></g>; });

  const S: V = [100, 60, -50]; // the light in the safe
  const E = D(112, 184, 0);
  const ray = (p: V, far: number): V => { const k = (far - S[2]) / (p[2] - S[2]); return [S[0] + (p[0] - S[0]) * k, 184, far]; };
  const reachZ = 230;
  const strip = theta > 0.004 ? [[156, 184, 0] as V, ray([156, 184, 0], reachZ), E[2] - S[2] > 20 && ray(E, reachZ)[0] > -400 ? ray(E, reachZ) : ([-400, 184, reachZ] as V), E, [44, 184, 0] as V] : null;
  const hole: V[] = [[44, 28, 0], [156, 28, 0], [156, 160, 0], [44, 160, 0]];
  const dir = MOVES.reduce((v, [a, b, way]) => (t > a + 1 && t < b - 1 ? Math.sign(way) : v), 0);
  const panel = part(t, 58, 70) - part(t, 248, 257);
  const shelf = (y: number, node: React.ReactNode, x: number, z = -46) => { const [a, b] = P([x, y, z]); return <g transform={`translate(${f2(a)} ${f2(b)})`}>{node}</g>; };
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="safe-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <clipPath id="safe-hole"><path d={poly(hole)} /></clipPath>
        <radialGradient id="safe-lamp"><stop offset="0" stopColor="#FFE9B0" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient>
        <linearGradient id="safe-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE08A" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0.35" /></linearGradient>
      </defs>
      <g clipPath="url(#safe-frame)">
        <rect x="8" y="8" width="184" height="184" fill="#59627A" />
        <g transform={`translate(${f2(100 - view.x * view.zoom)} ${f2(100 - view.y * view.zoom)}) scale(${view.zoom.toFixed(4)})`}>
          {view.zoom < 3.9 && (
            <g>
              {/* cellar: brick wall, floor of stone, lamp, barrel */}
              <g transform={plane((x, y) => wall(x, -130, y), 100, 100)}>
                <path d="M-260 -90 H460 V184 H-260 Z" fill="#7A6A6E" /><path d={range(20).map((i) => `M-260 ${-84 + i * 14} H460`).join(" ")} stroke="#64565B" strokeWidth="1.8" /><path d={range(20).flatMap((r) => range(26).map((c) => `M${-256 + c * 28 + (r % 2) * 14} ${-84 + r * 14} v14`)).join(" ")} stroke="#64565B" strokeWidth="1.5" />
                {range(26).map((i) => <path key={i} d={`M${-228 + Math.floor(rnd(i, 1) * 22) * 28 + (Math.floor(rnd(i, 2) * 19) % 2) * 14} ${-84 + Math.floor(rnd(i, 2) * 19) * 14} h28 v14 h-28 Z`} fill={i % 2 ? "#87767A" : "#6E5F64"} />)}
                <circle cx="196" cy="52" r="70" fill="url(#safe-lamp)" />
                <path d="M196 -90 V30" stroke={INK} strokeWidth="3.6" /><path d="M196 -90 V30" stroke={STEEL_D} strokeWidth="1.4" /><path d="M186 30 H206 V38 H186 Z" fill="#3A4256" {...line} strokeWidth="1.8" /><path d="M187.6 38 V54 Q187.6 64 196 64 Q204.4 64 204.4 54 V38 Z" fill="#FFE9B0" {...line} strokeWidth="1.8" /><path d="M192 38 V62 M200 38 V62 M187.6 48 H204.4" stroke={INK} strokeWidth="1.1" />
                <path d="M-260 172 H460 V184 H-260 Z" fill="#54474C" />
              </g>
              <path d={poly([[-500, 184, -130], [600, 184, -130], [600, 184, 700], [-500, 184, 700]])} fill="#8A8F9E" {...line} strokeWidth="1.6" />
              <path d={`${[-90, -40, 30, 130, 260].map((z) => open([[-500, 184, z], [600, 184, z]])).join(" ")} ${range(16).map((i) => open([[-300 + i * 50, 184, -130], [-300 + i * 50, 184, 400]])).join(" ")}`} stroke="#717688" strokeWidth="1.1" fill="none" />
              {(() => { const [x, y] = P([-34, 184, -92]); return <g transform={`translate(${f2(x)} ${f2(y)})`}><path d="M-24 0 Q-31 -34 -24 -68 H24 Q31 -34 24 0 Z" fill="#A56C42" {...line} strokeWidth="1.8" /><path d="M-14 0 Q-18 -34 -14 -68 M0 0 V-68 M14 0 Q18 -34 14 -68" fill="none" stroke="#7C4C28" strokeWidth="1.3" /><path d="M-26.4 -14 H26.4 M-26.4 -54 H26.4" stroke={INK} strokeWidth="6" /><path d="M-26.4 -14 H26.4 M-26.4 -54 H26.4" stroke={STEEL_D} strokeWidth="3.4" /></g>; })()}
              {/* shadow under the safe, strip of light on the floor */}
              <path d={poly([[14, 184, 14], [180, 184, 14], [196, 184, -110], [14, 184, -110]])} fill={INK} opacity="0.32" />
              {strip && <path d={poly(strip)} fill="url(#safe-floor)" opacity={f2(0.25 + 0.6 * light)} />}

              {/* body: right side, feet, inside, front frame */}
              <path d={[[34, -8], [166, -8], [166, -100]].map(([x, z]) => { const [a, b] = P([x, 184, z]); return `M${f2(a - 8)} ${f2(b - 13)} h16 l-2.4 13 h-11.2 Z`; }).join(" ")} fill={BRASS_D} {...line} strokeWidth="1.8" />
              {sy > 0.01 && <g><path d={poly([[175, 14, 0], [175, 14, -110], [175, 172, -110], [175, 172, 0]])} fill={PAINT_D} {...line} strokeWidth="2.2" /><path d={poly([[175, 24, -10], [175, 24, -100], [175, 162, -100], [175, 162, -10]])} fill="none" stroke={BRASS} strokeWidth="0.9" /></g>}
              <g clipPath="url(#safe-hole)">
                <path d={poly(hole)} fill="#24463A" />
                {theta > 0.004 && <g>
                  <path d={poly([[50, 34, -95], [150, 34, -95], [150, 154, -95], [50, 154, -95]])} fill="#A9C9B4" /><path d={poly([[50, 34, -10], [50, 34, -95], [50, 154, -95], [50, 154, -10]])} fill="#86AC95" stroke={INK} strokeWidth="1" /><path d={poly([[50, 154, -10], [50, 154, -95], [150, 154, -95], [150, 154, -10]])} fill="#6E937D" stroke={INK} strokeWidth="1" />
                  <path d={poly([[50, 34, -95], [150, 34, -95], [150, 154, -95], [50, 154, -95]])} fill="none" stroke={INK} strokeWidth="1" />
                  {(() => { const [x, y] = P([100, 38, -60]); return <g><circle cx={f2(x)} cy={f2(y)} r="86" fill="url(#safe-lamp)" opacity={f2(light)} /><path d={`M${f2(x - 9)} ${f2(y - 3)} h18 v3 h-18 Z`} fill={STEEL_D} {...line} strokeWidth="1" /><path d={`M${f2(x - 7)} ${f2(y)} q7 5 14 0 Z`} fill="#FFF3C4" stroke={INK} strokeWidth="0.9" /></g>; })()}
                  {[[74, 0], [114, 1], [154, 2]].map(([y, i]) => (
                    <g key={y}>
                      {i < 2 && <path d={poly([[50, y, -95], [150, y, -95], [150, y, -20], [50, y, -20]])} fill="#8FB59F" stroke={INK} strokeWidth="1" />}
                      <ellipse cx={f2(P([[92, 104, 98][i], y, -46])[0])} cy={f2(P([100, y, -46])[1])} rx={[17, 12, 25][i]} ry="1.6" fill={INK} opacity="0.3" />
                      {i === 0 && shelf(y, Letters, 92)}{i === 1 && shelf(y, Cactus, 104)}{i === 2 && shelf(y, TinBox, 98)}
                      {i < 2 && <path d={poly([[50, y, -20], [150, y, -20], [150, y + 3, -20], [50, y + 3, -20]])} fill={STEEL} {...line} strokeWidth="1.1" />}
                    </g>
                  ))}
                  <path d={poly(hole)} fill="#14241E" opacity={f2(0.62 * (1 - light))} />
                </g>}
                {/* two steps of the frame, with the holes for the bolts */}
                {[1, 2].map((n) => <path key={n} d={`${poly(hole.map(([x, y]): V => [x + (x < 100 ? 3 : -3) * (n - 1), y + (y < 100 ? 3 : -3) * (n - 1), -5 * (n - 1)]))} ${poly(hole.map(([x, y]): V => [x + (x < 100 ? 3 : -3) * n, y + (y < 100 ? 3 : -3) * n, -5 * n]))}`} fillRule="evenodd" fill={n === 1 ? STEEL_D : "#6E7785"} stroke={INK} strokeWidth="0.9" />)}
              </g>
              <g transform={plane((x, y) => wall(x, 0, y), 100, 100)}>
                <path d="M31 14 H169 Q175 14 175 20 V166 Q175 172 169 172 H31 Q25 172 25 166 V20 Q25 14 31 14 Z M44 28 V160 H156 V28 Z" fillRule="evenodd" fill={PAINT} {...line} strokeWidth="2.6" />
                <path d="M34 18.6 H160" stroke={PAINT_L} strokeWidth="2" strokeLinecap="round" /><path d="M29 22 Q34 22 34 18 M171 22 Q166 22 166 18 M29 164 Q34 164 34 168 M171 164 Q166 164 166 168" fill="none" stroke={BRASS} strokeWidth="1.1" />
                <path d="M44 28 H156 V31 H47 V160 H44 Z" fill={INK} opacity="0.45" />
              </g>

              {/* dust in the light */}
              {light > 0.3 && range(16).map((i) => { const y = 40 + ((rnd(i, 4) * 130 + t * (0.08 + rnd(i, 5) * 0.1)) % 130); const [x, yy] = P([64 + rnd(i, 6) * 88 + Math.sin(t * 0.03 + i) * 4, y, 6 + rnd(i, 7) * 40]); return <circle key={i} cx={f2(x)} cy={f2(yy)} r={f2(0.5 + rnd(i, 8) * 0.5)} fill="#FFF3C4" opacity={f2((light - 0.3) * 1.1 * Math.sin((Math.PI * (y - 40)) / 130))} />; })}
            </g>
          )}

          {/* the door; its hinges hide behind it once it stands open */}
          {!isOut && hinges}
          {isOut ? (
            <g>
              {st > 0.004 && [2, 1, 0].map((n) => { const [inset, k0, k1, fill] = STEPS[n]; return <path key={n} d={rim(inset, k0, k1)} fill={fill} {...line} strokeWidth="1.2" />; })}
              {st > 0.05 && <g transform={plane((k, y) => D(DOOR.w - 6, y, k), 13, 94)}>{[48, 74, 108, 142].map((y) => <g key={y}><circle cx="13" cy={y} r="2.8" fill={INK} /><circle cx="13" cy={y} r="2.2" fill="#F2F5F9" /></g>)}</g>}
              <path d={sheet(0, 0)} fill={PAINT} {...line} strokeWidth="2.2" />
              {outside}
            </g>
          ) : (
            <g>
              <path d={sheet(0, 5)} fill="#4D7A66" {...line} strokeWidth="1.6" /><path d={rim(0, 0, 5)} fill={PAINT_L} {...line} strokeWidth="1.3" />
              <path d={rim(3, 5, 10)} fill={STEEL} {...line} strokeWidth="1.1" /><path d={sheet(3, 10)} fill={STEEL_D} {...line} strokeWidth="1.2" />
              <path d={rim(6, 10, 16)} fill="#E1E7EF" {...line} strokeWidth="1.1" /><g transform={plane((k, y) => D(DOOR.w - 6, y, k), 13, 94)}>{[48, 74, 108, 142].map((y) => <g key={y}><circle cx="13" cy={y} r="2.9" fill={INK} /><circle cx="13" cy={y} r="2.2" fill="#F2F5F9" /></g>)}</g>
              <path d={sheet(6, 16)} fill="#DCE4EE" {...line} strokeWidth="1.4" />
              <clipPath id="safe-inner"><path d={sheet(5, 16)} /></clipPath>
              <g clipPath="url(#safe-inner)"><g transform={plane((u, y) => D(u, y, 16), 56, 94)}><Works t={t} detail={0} sw={1} /><path d="M20 34 L44 34 L16 154 H6 V96 Z M56 34 H64 L38 154 H28 Z" fill={PAPER} opacity="0.2" /></g></g>
            </g>
          )}
          {isOut && hinges}
        </g>

        {hazeAt(t) > 0.01 && <rect x="8" y="8" width="184" height="184" fill={t < 150 ? PAINT : "#B4C1D0"} opacity={f2(hazeAt(t))} />}

        {/* what the dial shows meanwhile, and the numbers that are set: blue, orange, green = the wheel each one moved */}
        {panel > 0.01 && (
          <g opacity={f2(panel)}>
            <g transform="translate(38 40) scale(1.36)"><circle r="19.4" fill="#F3F6FA" {...line} strokeWidth="1.5" /><Dial t={t} sw={0.7} /></g>
            {dir !== 0 && <g transform={`translate(74 ${40}) scale(${dir} 1)`}><path d="M-6 6 A8.4 8.4 0 0 1 5.6 -5.4" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" /><path d="M-6 6 A8.4 8.4 0 0 1 5.6 -5.4" fill="none" stroke="#FFD23F" strokeWidth="2.2" strokeLinecap="round" /><path d="M1.6 -9.4 L10.4 -4.4 L2.4 0.8 Z" fill="#FFD23F" {...line} strokeWidth="1.6" /></g>}
            {[0, 1, 2].map((i) => { const set = part(t, TAGS[i] - 2, TAGS[i] + 8); return <g key={i} transform={`translate(${104 + i * 31} 38)`}><rect x="-13" y="-12" width="26" height="24" rx="4" fill="#F3F6FA" {...line} strokeWidth="2" /><rect x="-13" y="-12" width="26" height="24" rx="4" fill={WHEELS[2 - i].fill} opacity={f2(set)} {...line} strokeWidth="2" /><circle r="3" fill="#C3CBD6" opacity={f2(1 - set)} /><text y="5.6" textAnchor="middle" fontSize="15.5" fontWeight="900" fontFamily={FONT} fill={PAPER} opacity={f2(set)} stroke="none">{STOPS[i]}</text></g>; })}
          </g>
        )}
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
