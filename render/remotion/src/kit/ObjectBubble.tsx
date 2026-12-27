import { APART, BANDS, BIG, BLOW, BURST, HEAD, LET_GO, LOOP, MEET, RING, SEAT, SMALL, SNAP, SPRAY, WALL, bandLines, bulgeAt, centreAt, knockAt, part, radiusAt, ringAt, seedAt, smallAt, sprayAt, tearAt } from "./bubbleMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { cruise, during } from "./softSteps";
import { Own } from "./ownIds";

/**
 * A soap bubble on a small patch of lawn: a ring rises out of a jar, a small fan blows the film out of it, the bubble
 * wobbles free, shimmers, meets a small one, gets black on top and bursts when a seed of the dandelion behind the jar
 * touches it. The film shows the page through it: coloured glass with the window mirrored twice (upright on the front,
 * upside down on the back wall) and a rim that is stronger than the middle. Colours and shape: bubbleMotion.ts.
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const TABLE = 176;

/** Everything one sees on a film that has the outline `path` and lies about a ball at (x, y). */
const Film = ({ id, path, x, y, r, t, knock, swing = 0 }: { id: string; path: string; x: number; y: number; r: number; t: number; knock: number; swing?: number }) => {
  const lines = bandLines(x, y, r, t, knock);
  return (
    <g>
      <defs><Own.clipPath id={`${id}-c`}><path d={path} /></Own.clipPath><Own.radialGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r * 1.03}><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.62" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.86" stopColor="#fff" stopOpacity="0.88" /><stop offset="1" stopColor="#fff" stopOpacity="1" /></Own.radialGradient><Own.mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><Own.rect width="200" height="200" fill={`url(#${id}-g)`} /></Own.mask></defs>
      <Own.g clipPath={`url(#${id}-c)`}>
        <path d={path} fill="#D6EEF6" opacity="0.55" />
        <Own.g mask={`url(#${id}-m)`}>{lines.map((l, i) => (l[13][1] > y + r * 1.06 && l[0][1] > y + r * 1.06 && l[26][1] > y + r * 1.06 ? null : <path key={i} d={poly([...l, [x + r * 1.2, y + r * 1.2], [x - r * 1.2, y + r * 1.2]])} fill={BANDS[i].colour} opacity={i === 0 ? 0.35 : 1} />))}</Own.g>
        {/* the garden once more, small and upside down on the back wall */}
        <path d={`M${x - r} ${y - r * 0.2} Q${x - r * 0.4} ${y - r * 0.52} ${x} ${y - r * 0.4} T${x + r} ${y - r * 0.3} V${y - r} H${x - r} Z`} fill="#2E6B57" opacity="0.16" />
        {/* the window: upright and curved on the front, smaller and upside down on the back */}
        <g transform={`translate(${(x - r * 0.42 - swing).toFixed(2)} ${(y - r * 0.4 + swing * 0.5).toFixed(2)}) scale(${(r / 47).toFixed(4)}) rotate(-34)`} fill={PAPER}><path d="M-12 -5 Q-6.4 -8 -1 -8.6 V1.4 Q-6 2 -10.6 4 Z M1 -8.8 Q7 -8.8 12.6 -6.6 L11 3.4 Q6 1.4 1 1.3 Z" opacity="0.92" /><path d="M-10.2 6 Q-5.6 3.8 -1 3.4 V9.8 Q-4.8 10.2 -8.6 12 Z M1 3.3 Q6 3.4 10.6 5.3 L9.2 11.4 Q5 9.8 1 9.7 Z" opacity="0.74" /></g>
        <g transform={`translate(${(x + r * 0.44 + swing).toFixed(2)} ${(y + r * 0.46 - swing * 0.5).toFixed(2)}) scale(${(r / 47 * 0.62).toFixed(4)}) rotate(146)`} fill="#FFF3CF"><path d="M-12 -5 Q-6.4 -8 -1 -8.6 V1.4 Q-6 2 -10.6 4 Z M1 -8.8 Q7 -8.8 12.6 -6.6 L11 3.4 Q6 1.4 1 1.3 Z M-10.2 6 Q-5.6 3.8 -1 3.4 V9.8 Q-4.8 10.2 -8.6 12 Z M1 3.3 Q6 3.4 10.6 5.3 L9.2 11.4 Q5 9.8 1 9.7 Z" opacity="0.6" /></g>
        <path d={path} fill="none" stroke={PAPER} strokeWidth={r > 25 ? 8 : 5} opacity="0.5" />
      </Own.g>
      <path d={path} fill="none" stroke={INK} strokeWidth={r > 25 ? 2.6 : 2} strokeLinejoin="round" />
    </g>
  );
};

export const BubbleObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const ringY = ringAt(s);
  const [cx, cy] = centreAt(s);
  const isFree = s >= SNAP;
  const isBlown = s > BLOW && s < SNAP;
  const { h, R } = bulgeAt(s);
  const breath = part(s, 20, 34) * (1 - part(s, SNAP + 6, SNAP + 24));
  const spin = 1680 * cruise(s, 16, SNAP + 66, 30); // whole thirds of a turn: it stands as it stood
  const tear = tearAt(s);
  const [sx, sy] = smallAt(s);
  const joined = s >= MEET && s < BURST + 10;
  const film = s > 14 && s < 346;
  const wobble = isFree ? (radiusAt(0, s) - BIG) * 0.6 : 0;
  // outline of the free bubble; the hole has eaten what lies above its edge
  const edge = cy - BIG * Math.cos(tear);
  const outline = range(72).map((i): P2 => { const a = (i / 72) * Math.PI * 2; const r = radiusAt(a, s); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const held = s > BURST ? BURST : s;
  const seed = s > LET_GO && s < 336 ? seedAt(s) : null;
  const regrown = part(s, 350, LOOP); // the head is whole again when the loop begins
  const bulge = (() => { const a = Math.asin(Math.min(1, RING.r / R)); const isMore = h > RING.r; const o_ = RING.x + h - R; const from = isMore ? Math.PI - a : a; return range(41).map((i): P2 => { const b = -from + (2 * from * i) / 40; return [o_ + R * Math.cos(b), RING.y + R * Math.sin(b)]; }); })();
  const shaftX = 17;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.clipPath id="bubble-rest"><path d={`M0 ${edge.toFixed(2)} H200 V200 H0 Z`} /></Own.clipPath></defs>
      <g>
        {/* dandelion in seed, behind the jar */}
        {(() => { const sway = 1.6 * Math.sin((s / LOOP) * Math.PI * 6) + 1.8 * breath * Math.sin(s * 0.16); const [hx, hy] = [HEAD[0] + sway, HEAD[1]]; return <g><path d={`M72 ${TABLE} Q73 150 ${hx} ${hy}`} fill="none" {...line} strokeWidth="3.8" /><path d={`M72 ${TABLE} Q73 150 ${hx} ${hy}`} fill="none" stroke="#7DB56A" strokeWidth="1.6" />{range(17).map((i) => { const a = (i / 17) * Math.PI * 2 - Math.PI / 2; const long = i === 2 && s > LET_GO ? Math.max(0.02, regrown) : 1; const there = i === 2 && s > LET_GO ? Math.max(1 - part(s, LET_GO, LET_GO + 14), part(regrown, 0, 0.3)) : 1; const len = there > 0 && s < LET_GO + 14 ? 1 : long; const [ex, ey] = [hx + Math.cos(a) * 8.6 * len, hy + Math.sin(a) * 8.6 * len]; return <g key={i} opacity={there} stroke="#6B7488" strokeLinecap="round"><path d={`M${hx} ${hy} L${ex.toFixed(2)} ${ey.toFixed(2)}`} strokeWidth="0.8" />{[-0.7, 0, 0.7].map((d) => <path key={d} d={`M${ex.toFixed(2)} ${ey.toFixed(2)} l${(Math.cos(a + d) * 3).toFixed(2)} ${(Math.sin(a + d) * 3).toFixed(2)}`} strokeWidth="0.7" />)}</g>; })}<circle cx={hx} cy={hy} r="2.6" fill="#B98A4E" {...line} strokeWidth="1.3" /></g>; })()}
        {/* patch of lawn */}
        <path d={`M10 ${TABLE + 2} ${range(30).map((i) => `L${(11 + i * 6).toFixed(2)} ${(TABLE - 3 - rnd(i, 1) * 4).toFixed(2)} L${(14 + i * 6).toFixed(2)} ${(TABLE + 0.6 - rnd(i, 2) * 1.4).toFixed(2)}`).join(" ")} L190 ${TABLE + 2} Q196 185 184 189 Q150 195 100 194 Q46 195 16 189 Q4 185 10 ${TABLE + 2} Z`} fill="#58A95C" {...line} strokeWidth="3.2" /><path d={range(26).map((i) => `M${(14 + rnd(i, 3) * 170).toFixed(2)} ${(TABLE + 5 + rnd(i, 4) * 10).toFixed(2)} l1 -3.4 l1 3.4`).join(" ")} fill="none" stroke="#367F45" strokeWidth="1.1" strokeLinejoin="round" />{[[104, 181], [184, 180], [94, 189], [18, 184]].map(([x, y]) => <g key={x}>{range(5).map((i) => <circle key={i} cx={x + Math.cos(i * 1.257) * 1.9} cy={y + Math.sin(i * 1.257) * 1.5} r="1.2" fill={PAPER} stroke={INK} strokeWidth="0.4" />)}<circle cx={x} cy={y} r="1.2" fill="#FFC53D" /></g>)}
        {isFree && s < BURST + 4 && <g fill="none" opacity={part(s, SNAP, SNAP + 20)}><ellipse cx={cx + 6} cy={TABLE + 7} rx={BIG * 0.86} ry="5" stroke={INK} strokeWidth="2.4" opacity="0.32" /><ellipse cx={cx + 6} cy={TABLE + 7} rx={BIG * 0.86 - 2.6} ry="3.9" stroke="#FFF3C4" strokeWidth="1" opacity="0.8" /></g>}
        {/* fan on its stand */}
        <g {...line}><path d={`M${shaftX - 6} ${TABLE + 3} h20`} strokeWidth="6" stroke="#23262D" /><path d={`M${shaftX + 4} ${TABLE} V${RING.y + 8}`} strokeWidth="5.4" /><path d={`M${shaftX + 4} ${TABLE} V${RING.y + 8}`} stroke="#8E99AB" strokeWidth="2.2" /><path d={`M${shaftX - 5} ${RING.y - 6} h10 v12 h-10 Z`} fill="#E5484D" strokeWidth="2.4" /><ellipse cx={shaftX + 9} cy={RING.y} rx="4.6" ry="15" fill="#D9E6F2" opacity="0.32" strokeWidth="0" />{range(3).map((i) => { const a = ((spin + i * 120) * Math.PI) / 180; return <path key={i} d={`M${shaftX + 9} ${RING.y} L${(shaftX + 9 + Math.sin(a) * 4).toFixed(2)} ${(RING.y - Math.cos(a) * 13.6).toFixed(2)}`} stroke="#F4F7FC" strokeWidth="3.6" />; })}<ellipse cx={shaftX + 9} cy={RING.y} rx="4.6" ry="15" fill="none" strokeWidth="2.2" /><circle cx={shaftX + 9} cy={RING.y} r="2.4" fill="#FFC53D" strokeWidth="1.5" /></g>
        {breath > 0.02 && range(4).map((i) => { const k = (s * 0.075 + i / 4) % 1; return <path key={i} d={`M${29 + k * 13} ${RING.y - 11 + i * 7.4} q3 ${i % 2 ? 2 : -2} 6 0`} fill="none" stroke="#7FA6D8" strokeWidth="1.6" strokeLinecap="round" opacity={breath * Math.sin(k * Math.PI) * 0.9} />; })}
        {/* jar with soap water and foam; the ring goes in from above */}
        <path d="M27 143 H75 V170 Q75 176 69 176 H33 Q27 176 27 170 Z" fill="#8FC7E8" opacity="0.28" /><path d="M28.6 152 H73.4 V170 Q73.4 174.4 69 174.4 H33 Q28.6 174.4 28.6 170 Z" fill="#7FC4E6" opacity="0.62" />
        {/* arm that lifts the ring, ring with ribs */}
        {(() => { const y = ringY; return <g><g {...line}><path d={`M84 ${y - 27} H${RING.x} V${y - RING.r}`} fill="none" strokeWidth="4.8" /><path d={`M84 ${y - 27} H${RING.x} V${y - RING.r}`} fill="none" stroke="#FFC53D" strokeWidth="2" /><path d={`M84 ${TABLE} V52`} strokeWidth="5.4" /><path d={`M84 ${TABLE} V52`} stroke="#8E99AB" strokeWidth="2.2" /><rect x="80" y={y - 31} width="8" height="8" rx="2" fill="#E5484D" strokeWidth="2" /></g>
          {film && <g opacity={part(s, 14, 28) * (1 - part(s, BLOW, BLOW + 16) + part(s, SNAP, SNAP + 18)) * (1 - part(s, 328, 346))}><ellipse cx={RING.x} cy={y} rx="5" ry={RING.r - 1} fill="#CFE6F2" opacity="0.3" />{range(5).map((i) => { const k = ((s * 0.006 + i / 5) % 1) * 2 - 1; const w = Math.sqrt(Math.max(0, 1 - k * k)); return <path key={i} d={`M${RING.x - 5 * w} ${y + k * (RING.r - 1)} h${10 * w}`} stroke={["#FF8FC4", "#FFD25A", "#7DE3C4", "#6FB4FF", "#D98CFF"][i]} strokeWidth="3" opacity="0.6" />; })}</g>}
          <ellipse cx={RING.x} cy={y} rx="6" ry={RING.r} fill="none" stroke={INK} strokeWidth="5.4" /><ellipse cx={RING.x} cy={y} rx="6" ry={RING.r} fill="none" stroke="#FFC53D" strokeWidth="2.6" />{range(14).map((i) => { const a = (i / 14) * Math.PI * 2; return <path key={i} d={`M${(RING.x + Math.cos(a) * 6).toFixed(2)} ${(y + Math.sin(a) * RING.r).toFixed(2)} l${(Math.cos(a) * 1.8).toFixed(2)} ${(Math.sin(a) * 2.4).toFixed(2)}`} stroke={INK} strokeWidth="1.2" />; })}
          {s > 26 && s < 66 && <path opacity={during(s, 26, 66, 14)} d={`M${RING.x} ${y + RING.r + 4 + ((s - 26) / 40) ** 2 * 48} q2 3 0 4.6 q-2 -1.6 0 -4.6 Z`} fill="#CFEFFF" stroke={INK} strokeWidth="0.9" />}</g>; })()}
        {/* front of the jar over the ring that is inside */}
        <path d="M27 143 V170 Q27 176 33 176 H69 Q75 176 75 170 V143" fill="none" {...line} strokeWidth="3" /><path d="M24.6 143 H77.4" {...line} strokeWidth="4.4" /><path d="M24.6 143 H77.4" stroke="#BFDFF0" strokeWidth="1.6" strokeLinecap="round" /><path d="M31.4 148 V168" stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        {range(11).map((i) => <circle key={i} cx={31.6 + i * 3.9} cy={151.4 - (i % 3) * 1.2 + Math.sin((s / LOOP) * Math.PI * 6 + i) * 0.3} r={1.8 + (i % 4) * 0.5} fill="#E9F7FF" stroke="#5E93B0" strokeWidth="0.7" />)}
        <path d="M43 158 h16 v9 h-16 Z" fill="#F4F7FC" {...line} strokeWidth="1.5" /><circle cx="51" cy="162.5" r="2.8" fill="#BFE8F5" stroke={INK} strokeWidth="1" />
        {/* film that bulges out of the ring */}
        {isBlown && h > 0.05 && <g><g opacity={part(s, BLOW, BLOW + 16)}><Film id="bubble-b" path={`${poly(bulge, true)}Z`} x={RING.x + h - R} y={RING.y} r={Math.min(R, 60)} t={s} knock={1} /></g></g>}
        {/* the free bubble */}
        {isFree && tear < Math.PI && (
          <Own.g clipPath={tear > 0 ? "url(#bubble-rest)" : undefined}><Film id="bubble-a" path={poly(outline)} x={cx} y={cy} r={BIG} t={held} knock={knockAt(held)} swing={wobble} />
            <path d={`M${cx - 3.4} ${cy + radiusAt(Math.PI / 2, s) - 1} q3.4 5.6 6.8 0 Z`} fill="#CFEFFF" stroke={INK} strokeWidth="1" />
          </Own.g>
        )}
        {/* the ring stands in front of what it blows, until the bubble has drifted clear */}
        {s > BLOW && s < SNAP + 46 && <g><ellipse cx={RING.x} cy={RING.y} rx="6" ry={RING.r} fill="none" stroke={INK} strokeWidth="5.4" /><ellipse cx={RING.x} cy={RING.y} rx="6" ry={RING.r} fill="none" stroke="#FFC53D" strokeWidth="2.6" /></g>}
        {tear > 0 && tear < Math.PI && <g fill="none" opacity={part(s, BURST, BURST + 9)}><ellipse cx={cx} cy={edge} rx={BIG * Math.sin(tear)} ry={BIG * Math.sin(tear) * 0.17} stroke={INK} strokeWidth="2.8" /><ellipse cx={cx} cy={edge} rx={BIG * Math.sin(tear)} ry={BIG * Math.sin(tear) * 0.17} stroke="#9FE0F5" strokeWidth="0.9" /></g>}
        {/* a small bubble comes, sits on it, and flies on alone */}
        {s > 126 && s < 356 && (() => { const far = part(s, 126, 140) * (1 - part(s, 344, 356)); const pop = 0.03 * Math.sin(s * 0.17) * (1 - part(s, MEET - 24, MEET) + part(s, BURST + 10, BURST + 34)); const path = `M${sx - SMALL * (1 + pop)} ${sy} a${SMALL * (1 + pop)} ${SMALL * (1 - pop)} 0 1 0 ${2 * SMALL * (1 + pop)} 0 a${SMALL * (1 + pop)} ${SMALL * (1 - pop)} 0 1 0 ${-2 * SMALL * (1 + pop)} 0 Z`; return <g opacity={far}><Film id="bubble-s" path={path} x={sx} y={sy} r={SMALL} t={Math.min(s * 0.62 + 40, 230)} knock={0.1 + 0.3 * during(s, MEET, BURST + 30, 20)} />{joined && s < BURST && (() => { const u: P2 = [Math.sin(SEAT), -Math.cos(SEAT)]; const d = (APART * APART + BIG * BIG - SMALL * SMALL) / (2 * APART); const w = Math.sqrt(Math.max(0, BIG * BIG - d * d)); const [mx, my] = [cx + u[0] * d, cy + u[1] * d]; return <path d={`M${(mx - u[1] * w).toFixed(2)} ${(my + u[0] * w).toFixed(2)} A${WALL.toFixed(2)} ${WALL.toFixed(2)} 0 0 1 ${(mx + u[1] * w).toFixed(2)} ${(my - u[0] * w).toFixed(2)}`} fill="none" stroke={INK} strokeWidth="1.3" opacity={part(s, MEET, MEET + 14)} />; })()}</g>; })()}
        {/* mist after the burst */}
        {s > BURST && SPRAY.map((_, i) => { const p = sprayAt(i, s); return p && <circle key={i} cx={p.x} cy={p.y} r={p.size} fill={["#5FA8D8", "#8CC7E8", "#D98CC4"][i % 3]} opacity={p.fade} />; })}
        {/* dandelion seed: a touch is enough */}
        {seed && <g transform={`translate(${seed.x.toFixed(2)} ${seed.y.toFixed(2)}) rotate(${seed.turn.toFixed(3)})`} strokeLinecap="round" opacity={part(s, LET_GO, LET_GO + 14) * (1 - part(s, 314, 336))}><path d="M0 -2 V9" stroke="#59627A" strokeWidth="1.1" />{range(11).map((i) => { const a = ((i / 10) * 156 - 78) * (Math.PI / 180); return <path key={i} d={`M0 -2 l${(Math.sin(a) * 9).toFixed(2)} ${(-Math.cos(a) * 7).toFixed(2)}`} stroke="#59627A" strokeWidth="0.8" />; })}<path d="M0 8 V13" stroke="#B98A4E" strokeWidth="2.2" /></g>}
      </g>
    </g>
  );
};
