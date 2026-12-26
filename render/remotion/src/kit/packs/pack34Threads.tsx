import React, { useId, useMemo } from "react";
import { INK, type SceneFx, useFx } from "../vfxTools";
import { JobCard } from "./pack29Card";
import { landDots, type Look, viewOf } from "./pack29World";
import { freeAt, hump, line, mix, n1, n2, oval, type P, type Page, pageOf, plate, range, rect, rnd, soft, TAU } from "./pack34Page";

/**
 * threadsHome: threads of light run in from all edges, each with something on it (a job card, a house, a train, a globe), and come together
 * at the address bar. When they have arrived, finer threads tie them to one web that breathes slowly, while pearls of light go on
 * running home. Nothing crosses the words: every thread ends beside or below them.
 */
type Kind = "card" | "house" | "train" | "globe";
type Hung = { kind: Kind; n: number; k: number };
type Thread = { from: P; via: P; to: P; tone: number; late: number; wide: number; hung?: Hung };
const TONES = [["#1F6FEB", "#6FA3F7"], ["#E9A200", "#FFD35C"], ["#DD1F26", "#FF8B85"], ["#1C9A55", "#6FD39A"], ["#5B4BD6", "#A99CFF"]] as const;

/* ------------------------------------------------------------------ where the threads go */
type Goal = { u: number; v: number; kind: Kind; k: number };
/** Places in the free room below the words (Short), the quiet ones near the button, the large ones at the page's edge. */
const BELOW: Goal[] = [
  { u: 0.12, v: 0.1, kind: "house", k: 0.74 }, { u: 0.89, v: 0.08, kind: "globe", k: 0.76 }, { u: 0.33, v: 0.36, kind: "train", k: 0.86 }, { u: 0.68, v: 0.33, kind: "card", k: 0.84 },
  { u: 0.12, v: 0.62, kind: "card", k: 1 }, { u: 0.51, v: 0.63, kind: "globe", k: 1.08 }, { u: 0.9, v: 0.6, kind: "house", k: 1.04 }, { u: 0.3, v: 0.9, kind: "house", k: 1.2 }, { u: 0.72, v: 0.91, kind: "card", k: 1.22 },
];
/** Places in one of the two free rooms beside the words (16:9), counted from the edge of the page. */
const BESIDE: Goal[] = [{ u: 0.66, v: 0.08, kind: "card", k: 0.72 }, { u: 0.24, v: 0.3, kind: "house", k: 0.9 }, { u: 0.68, v: 0.55, kind: "globe", k: 0.8 }, { u: 0.3, v: 0.8, kind: "train", k: 0.98 }];
const OTHER: Goal[] = [{ u: 0.68, v: 0.04, kind: "house", k: 0.72 }, { u: 0.26, v: 0.28, kind: "card", k: 0.92 }, { u: 0.7, v: 0.56, kind: "train", k: 0.74 }, { u: 0.28, v: 0.8, kind: "globe", k: 0.98 }];

const threadsOf = (page: Page): Thread[] => {
  const { W, H, isShort, text, top, left, right } = page;
  const bar = Math.max(top + 40, text.bottom - 118);
  const list: Thread[] = [];
  const add = (from: P, via: P, to: P, i: number, hung?: Hung) => list.push({ from, via, to, tone: i % TONES.length, late: rnd(`late${i}`, 0, 22), wide: hung ? 1 : rnd(`wide${i}`, 0.5, 0.75), hung });
  /** The thread through `via` that comes from the edge of the page: straight on from the goal, out over the rim. */
  const edgeFrom = (via: P, to: P, spread: number): P => { const [dx, dy] = [via[0] - to[0], (via[1] - to[1]) * 1.1 + spread]; const k = Math.min(dx > 0 ? (W + 60 - via[0]) / dx : dx < 0 ? (-60 - via[0]) / dx : 9, dy > 0 ? (H + 60 - via[1]) / dy : dy < 0 ? (-60 - via[1]) / dy : 9); return [via[0] + dx * k, via[1] + dy * k]; };
  const knot = (x: number): P => [W / 2 + (x - W / 2) * 0.34, text.bottom + 12];
  if (isShort) {
    const [y0, y1] = [text.bottom + 130, H - 178];
    const size = Math.min(1, (y1 - y0) / 420);
    BELOW.forEach(({ u, v, kind, k }, i) => { const via: P = [mix(20, W - 20, u), mix(y0, y1, v)]; const to = knot(via[0]); add(edgeFrom(via, to, 40), via, to, i, { kind, n: i, k: k * size }); });
    for (const i of range(10)) { const x = mix(-60, W + 60, (i + 0.5) / 10); const y = H - 40 - 90 * rnd(`fy${i}`); const to = knot(mix(W / 2, x, 0.9)); add([x + (x - W / 2) * 0.2, H + 60], [mix(W / 2, x, 0.72), mix(y0, y, 0.5)], to, i + 9); }
    // down the narrow margins beside the words to both ends of the bar
    for (const side of [-1, 1]) for (const i of range(3)) { const x = side < 0 ? left : right; const margin = side < 0 ? left : W - right; add([W / 2 + side * (150 + i * 190), -60], [x + side * margin * (0.42 + i * 0.16), mix(top, 330, 0.5) + i * 60], [x + side * 7, bar + (i - 1) * 22], i + 20 + side * 3); }
    return list;
  }
  const free = left - 40;
  const size = Math.min(1, free / 330);
  for (const side of [-1, 1]) {
    const [near, out] = side < 0 ? [left, 0] : [right, W];
    (side < 0 ? BESIDE : OTHER).forEach(({ u, v, kind, k }, i) => { const via: P = [mix(out - side * 60, near + side * 60, u), mix(side < 0 ? 130 : 190, H - 70, v)]; const to: P = [near + side * 10, bar + (i - 1.5) * 20]; add(edgeFrom(via, to, 0), via, to, i + (side + 1) * 2, { kind, n: i + side + 1, k: k * size }); });
    for (const i of range(5)) { const y = mix(-40, H + 40, (i + 0.5) / 5); const to: P = [near + side * 10, bar + (i - 2) * 24]; add([out + side * 60, y + (y - bar) * 0.3], [mix(out, near, 0.45), mix(bar, y, 0.72)], to, i + 12 + side); }
    for (const i of range(3)) { const x = W / 2 + side * (120 + i * 210); add([x + side * 160, H + 60], [x + side * 40, H - 20 - i * 8], [W / 2 + side * (60 + i * 60), text.bottom + 12], i + 17 + side); }
  }
  return list;
};

/** A thread at the time `t`: it sags and breathes a little; `at(p)` = point from the edge (0) to the bar (1), `d` = the whole line. */
type Drawn = { at: (p: number) => P; d: string; middle: number };
const drawnAt = ({ from, via, to }: Thread, t: number, calm: number, i: number): Drawn => {
  // it swings in wide and comes to rest; then only the slow breath of the web is left
  const [bx, by] = [Math.sin(t * 0.026 + i * 1.3) * (5 + 26 * (1 - calm)), Math.sin(t * 0.021 + i * 0.9) * (6 + 14 * (1 - calm)) + 5 * Math.sin(t * 0.0262)];
  const v: P = [via[0] + bx, via[1] + by];
  const [a, b] = [Math.hypot(v[0] - from[0], v[1] - from[1]), Math.hypot(to[0] - v[0], to[1] - v[1])];
  const long = a + b;
  // the direction in which it passes through its middle point, a bit downwards for the sag
  const [dx, dy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const [c1, c2, c3, c4]: P[] = [[from[0] + (v[0] - from[0]) * 0.4, from[1] + (v[1] - from[1]) * 0.4 + 16], [v[0] - dx * a * 0.36, v[1] - dy * a * 0.36], [v[0] + dx * b * 0.36, v[1] + dy * b * 0.36], [mix(to[0], v[0], 0.34), mix(to[1], v[1], 0.34) + Math.min(26, b * 0.08)]];
  const bezier = (p: number, q0: P, q1: P, q2: P, q3: P): P => { const o = 1 - p; const w = [o * o * o, 3 * o * o * p, 3 * o * p * p, p * p * p]; return [q0[0] * w[0] + q1[0] * w[1] + q2[0] * w[2] + q3[0] * w[3], q0[1] * w[0] + q1[1] * w[1] + q2[1] * w[2] + q3[1] * w[3]]; };
  const middle = a / long;
  const f = ([x, y]: P) => `${n2(x)} ${n2(y)}`;
  return { middle, d: `M${f(from)}C${f(c1)} ${f(c2)} ${f(v)}C${f(c3)} ${f(c4)} ${f(to)}`, at: (p) => (p < middle ? bezier(p / middle, from, c1, c2, v) : bezier((p - middle) / (1 - middle), v, c3, c4, to)) };
};

/* ------------------------------------------------------------------ what hangs on them, about 150 wide, hung up at 0 0 */
const House: React.FC<{ glow: number }> = ({ glow }) => (
  <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round" strokeLinecap="round">
    <path d="M24 -8V-34H40V6" fill="#C24E32" /><path d="M21 -36H43" strokeWidth="7" />
    <path d="M0 -46L52 -36L82 14H62V62H34Z" fill="#B5432C" /><path d="M44 18H76V60L44 66Z" fill="#E6D3B4" />
    <path d="M12 -30L62 -20M22 -14L70 -5M32 1L76 9" strokeWidth="2" opacity="0.500" fill="none" />
    <path d="M-46 14L0 -46L46 14V66H-46Z" fill="#FFF6E6" />
    <path d="M-46 14H46M-46 40H46M-23 14V40M0 14V40M23 14V40M-46 14L-23 40M46 14L23 40M-18 -22H18M0 -46V-22M-26 14L-14 -22M26 14L14 -22" fill="none" stroke="#8A4B2C" strokeWidth="5.500" />
    <path d="M-52 20L0 -48L52 20" fill="none" strokeWidth="13" /><path d="M-52 20L0 -48L52 20" fill="none" stroke="#E56B45" strokeWidth="6.500" />
    <path d={rect(-17, 19, 11, 15) + rect(6, 19, 11, 15) + rect(-7, -12, 14, 15) + rect(-35, 45, 24, 13)} fill="#FFE59A" strokeWidth="3" /><path d={rect(-17, 19, 11, 15) + rect(6, 19, 11, 15) + rect(-7, -12, 14, 15) + rect(-35, 45, 24, 13)} fill="#FFC53D" stroke="none" opacity={n2(glow)} />
    <path d="M10 66V50a9 9 0 0 1 18 0V66Z" fill="#1F6FEB" strokeWidth="3.500" /><path d="M-60 66H80" strokeWidth="5" />
    <path d="M-62 66q-6 -20 10 -20q14 2 9 20Z" fill="#22A05A" strokeWidth="3.500" />
  </g>
);
const Train: React.FC<{ glow: number; side: number }> = ({ glow, side }) => (
  <g stroke={INK} strokeWidth="4.500" strokeLinejoin="round" strokeLinecap="round" transform={side < 0 ? "scale(-1 1)" : undefined}>
    <path d="M-20 -30L-6 -44H16" fill="none" /><path d="M8 -44H30" strokeWidth="6" />
    <path d="M-86 -28H40Q66 -28 80 2Q86 16 84 28H-86Z" fill="#DD1F26" /><path d="M-86 14H86Q86 22 84 28H-86Z" fill="#A8141A" stroke="none" /><path d="M-86 -28H40Q66 -28 80 2Q86 16 84 28H-86Z" fill="none" />
    <path d="M48 -18Q62 -14 71 4H50Q46 4 46 0V-15Q46 -18 48 -18Z" fill="#CFE0FB" strokeWidth="3.500" />
    <path d={range(4).map((i) => plate(-69 + i * 32, -6, 23, 19, 4)).join("")} fill="#CFE0FB" strokeWidth="3.500" /><path d={range(4).map((i) => plate(-69 + i * 32, -6, 23, 19, 4)).join("")} fill="#FFE59A" stroke="none" opacity={n2(0.4 + 0.6 * glow)} />
    <path d="M-53 -20V26M-21 -20V26" strokeWidth="2.600" /><path d="M-84 9H78" stroke="#FFFFFF" strokeWidth="4" />
    <path d="M-88 28H88" strokeWidth="6" /><path d={oval(-62, 36, 9) + oval(-38, 36, 9) + oval(30, 36, 9) + oval(54, 36, 9)} fill="#D5DCE8" strokeWidth="4" />
    <circle cx="77" cy="16" r="4.500" fill="#FFF1BE" strokeWidth="2.500" />
  </g>
);
const Globe: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const look: Look = viewOf(0, 6, 46, -8 - t * 0.42, 22);
  let land = "";
  landDots().forEach(({ at }, i) => { if (i % 2) return; const [x, y, z] = look(at); if (z > 0.08) land += oval(x, y, 1.1 + 1.25 * z); });
  return (
    <g stroke={INK} strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-22 74Q0 62 22 74Z" fill="#8A5F33" /><path d="M0 68V58" strokeWidth="7" />
      <path d="M-14 -48A56 56 0 1 0 45 40" fill="none" strokeWidth="9" /><path d="M-14 -48A56 56 0 1 0 45 40" fill="none" stroke="#FFC53D" strokeWidth="4" />
      <circle cy="6" r="46" fill={`url(#${id}sea)`} /><path d={land} fill="#E9F4FF" stroke="none" />
      <path d="M-28 -18Q-18 -34 0 -36" fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.700" />
    </g>
  );
};
const Hanging: React.FC<{ hung: Hung; at: P; t: number; i: number; seen: number; glow: number; lean: number; id: string }> = ({ hung: { kind, n, k }, at: [x, y], t, i, seen, glow, lean, id }) => {
  const swing = lean + 2.6 * Math.sin(t * 0.034 + i * 1.9);
  const drop = kind === "card" ? 86 : kind === "house" ? 72 : kind === "train" ? 62 : 74;
  const tops: P[] = kind === "card" ? [[-52, -60], [52, -60]] : kind === "train" ? [[-52, -28], [30, -28]] : [[0, -46]];
  return (
    <g transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(swing)}) scale(${n2(k)})`} opacity={seen < 1 ? n2(seen) : undefined}>
      <path d={tops.map(([a, b]) => line([0, 0], [a, b + drop])).join("")} stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g transform={`translate(0 ${drop}) rotate(${n2(-swing * 0.35 + 1.4 * Math.sin(t * 0.041 + i))})`}>
        <ellipse cx="12" cy={kind === "card" ? 72 : 76} rx="76" ry="12" fill="#0B2358" opacity="0.130" />
        {kind === "card" ? <g transform="scale(0.940)"><JobCard n={n} tone={n % 5} tick={0} /></g> : kind === "house" ? <House glow={glow} /> : kind === "train" ? <Train glow={glow} side={n % 2 ? 1 : -1} /> : <Globe t={t + n * 90} id={id} />}
      </g>
      <circle r="8" fill="#FFF6CF" stroke={INK} strokeWidth="3.500" /><circle r={n2(3 + 1.4 * glow)} fill="#FFB52E" />
    </g>
  );
};

/* ------------------------------------------------------------------ the picture */
const COME = 58; // ticks a thread takes from the edge to the bar
const Air: React.FC<{ page: Page; t: number; id: string }> = ({ page: { W, H, isShort, text, left, right }, t, id }) => {
  const here = soft(t, 12, 70);
  const [ex, ey] = isShort ? [W * 0.95, H - text.bottom - 70] : [Math.max(260, left + 40), H * 0.78];
  return (
    <g opacity={n2(here)}>
      <defs><radialGradient id={`${id}air`}><stop offset="0" stopColor="#1F6FEB" stopOpacity="0.620" /><stop offset="0.450" stopColor="#4C8DF2" stopOpacity="0.360" /><stop offset="1" stopColor="#8FB9FF" stopOpacity="0" /></radialGradient></defs>
      {(isShort ? [[W / 2, H + 40]] : [[-30, H * 0.8], [W + 30, H * 0.8]]).map(([x, y], i) => <ellipse key={i} cx={x} cy={n1(y)} rx={n1(ex)} ry={n1(ey)} fill={`url(#${id}air)`} />)}
      <path d={range(isShort ? 46 : 60).map((i) => { const [x, y] = isShort ? [rnd(`bx${i}`) * W, H - rnd(`by${i}`) ** 1.6 * (H - text.bottom - 60)] : [i % 2 ? rnd(`bx${i}`) * left : right + rnd(`bx${i}`) * (W - right), H * (0.2 + 0.8 * rnd(`by${i}`) ** 0.7)]; return oval(x + 9 * Math.sin(t * 0.012 + i), y + 7 * Math.sin(t * 0.015 + i * 2), rnd(`br${i}`, 2, 5.5) * (0.75 + 0.25 * Math.sin(t * 0.03 + i))); }).join("")} fill="#FFFFFF" opacity="0.750" />
    </g>
  );
};

export const ThreadsHome: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { zone } = props;
  const { page, threads, ties } = useMemo(() => {
    const page = pageOf(zone, W, H);
    const threads = threadsOf(page);
    // the web: every thread is tied to its two neighbours, counted round the bar, at even distances from it
    const [cx, cy] = [W / 2, page.text.bottom - 100];
    const order = range(threads.length).sort((a, b) => Math.atan2(threads[a].via[0] - cx, threads[a].via[1] - cy) - Math.atan2(threads[b].via[0] - cx, threads[b].via[1] - cy));
    const ties = order.slice(1).flatMap((b, i) => range(4).map((q) => ({ a: order[i], b, p: 0.3 + q * 0.17 + (i % 2) * 0.02, late: 62 + q * 9 + i * 1.5 })));
    return { page, threads, ties };
  }, [zone, W, H]);
  if (!isOn) return null;
  const calm = soft(t, 20, 130);
  const lines = threads.map((thread, i) => drawnAt(thread, t, calm, i));
  const come = threads.map(({ late }) => soft(t, 4 + late, 4 + late + COME));
  const arrived = hump(t - 62, 90); // all light is home: the ends glow once and calm down
  return (
    <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", pointerEvents: "none", opacity: seen < 1 ? seen : undefined }} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={`${id}pearl`}><stop offset="0" stopColor="#FFF3C4" /><stop offset="0.300" stopColor="#FFD35C" stopOpacity="0.850" /><stop offset="1" stopColor="#FFB52E" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}sea`} cx="0.360" cy="0.300"><stop offset="0" stopColor="#5C9BFA" /><stop offset="1" stopColor="#1554C0" /></radialGradient>
      </defs>
      <Air page={page} t={t} id={id} />
      <g fill="none">
        {ties.map(({ a, b, p, late }, i) => {
          const here = soft(t, late, late + 40);
          if (here <= 0) return null;
          const [[ax, ay], [bx, by]] = [lines[a].at(p), lines[b].at(p)];
          const far = Math.hypot(bx - ax, by - ay);
          const [mx, my] = [(ax + bx) / 2, (ay + by) / 2 + far * 0.1 + 3 * Math.sin(t * 0.0262 + i)];
          const free = Math.min(freeAt(page, ax, ay, 40), freeAt(page, bx, by, 40), freeAt(page, mx, my, 40));
          // it grows from both ends to the middle
          return free < 0.02 || far > 520 ? null : <path key={i} d={`M${n2(ax)} ${n2(ay)}Q${n2(mx)} ${n2(my)} ${n2(bx)} ${n2(by)}`} pathLength={2} strokeDasharray={`${n2(here)} ${(2 - 2 * here).toFixed(2)} 1`} stroke="#3F7DE8" strokeWidth="2.800" strokeOpacity={n2(0.72 * free)} />;
        })}
        {threads.map(({ tone, wide }, i) => {
          const { d } = lines[i];
          const [dark, light] = TONES[tone];
          const dash = come[i] < 1 ? { pathLength: 1, strokeDasharray: `${come[i].toFixed(4)} 1.1` } : {};
          return come[i] <= 0 ? null : <React.Fragment key={i}><path d={d} {...dash} stroke={light} strokeWidth={n1(17 * wide)} strokeOpacity="0.280" /><path d={d} {...dash} stroke={dark} strokeWidth={n1(5.8 * wide)} />{!isLite && <path d={d} {...dash} stroke="#FFFFFF" strokeWidth={n1(1.9 * wide)} strokeOpacity="0.850" />}</React.Fragment>;
        })}
      </g>
      {threads.map((thread, i) => {
        // pearls of light: the first runs ahead of the thread, later ones follow all the time, slower and slower
        const { at } = lines[i];
        const age = t - 4 - thread.late - COME * 0.8;
        const life = 170 + 40 * rnd(`pl${i}`);
        const pearls = [{ p: come[i], s: 1.25 * (1 - soft(come[i], 0.9, 1)) * soft(come[i], 0, 0.06) }, ...(age > 0 ? range(2).map((q) => { const p = ((age + (q * life) / 2) % life) / life; return { p, s: soft(age, 0, 40) * soft(p, 0, 0.12) * (1 - soft(p, 0.86, 1)) * 0.85 }; }) : [])];
        return pearls.map(({ p, s }, q) => { if (s < 0.03) return null; const [x, y] = at(p); return <g key={`${i}${q}`}><circle cx={n2(x)} cy={n2(y)} r={n2(20 * s * thread.wide)} fill={`url(#${id}pearl)`} /><circle cx={n2(x)} cy={n2(y)} r={n2(5 * s * thread.wide)} fill="#FFFFFF" stroke="#E9A200" strokeWidth="1.500" /></g>; });
      })}
      {threads.map(({ to: [x, y] }, i) => { const r = (4 + 11 * arrived + 1.2 * Math.sin(t * 0.03 + i)) * soft(come[i], 0.92, 1); return r < 0.3 ? null : <circle key={i} cx={n1(x)} cy={n1(y)} r={n2(Math.min(r, 11))} fill={`url(#${id}pearl)`} />; })}
      {threads.map((thread, i) => {
        if (!thread.hung) return null;
        // it rides in behind the head of its thread and slows down to its place
        const { at, middle } = lines[i];
        const ride = soft(t, 10 + thread.late, 24 + thread.late + COME * 1.35);
        const p = middle * mix(0.02, 1, ride);
        const speed = hump(t - 10 - thread.late, 14 + COME * 1.35);
        return <Hanging key={i} hung={thread.hung} at={at(p)} t={t} i={i} id={id} seen={soft(t, 10 + thread.late, 24 + thread.late)} glow={0.5 + 0.5 * Math.sin(t * 0.03 + i * TAU * 0.13)} lean={-9 * speed * Math.sign(thread.to[0] - thread.from[0] || 1)} />;
      })}
    </svg>
  );
};
