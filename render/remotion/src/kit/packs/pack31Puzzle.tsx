import React, { useId, useMemo } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { type Bridge, bridgeOf, type Piece, piecesOf, ringPieces } from "./pack31Jigsaw";
import { box, type Dot, hold, n1, open, oval, plainId, poly, sheetOf } from "./pack31Page";
import { blend, bump, settleIn, soft } from "./softMotion";

/**
 * `answerPuzzle`: loose jigsaw pieces hang in the air over a river. One after the other they turn, come down and lock into each
 * other, in the order a stone bridge is built: from both banks to the middle, carried by a timber frame, the keystone last.
 * When it clicks in, a soft ring of light runs along the bridge, the frame sinks away, a road is rolled out, and suitcases roll over
 * it from SKILLS to JOB. The shapes of the pieces: pack31Jigsaw.ts. Lengths are pixels, times are ticks.
 */
const FIRST = 8;
const LAST = 120; // the keystone clicks in
const FLIGHT = 42;
const CASE_EVERY = 236;
const TONES = ["#1554C0", "#1F6FEB", "#4B8DF2", "#7FB0FA"];
const BACK = "#D9C3A0"; // cardboard
const YELLOW = "#FFC53D";

type Flyer = Piece & { land: number; tone: number; from: Dot; turn: number; spin: number; tip: number; still: string; key: number };
const flyersOf = (b: Bridge, area: { left: number; right: number; top: number; bottom: number }): Flyer[] => {
  const pieces = piecesOf(b);
  const mid = (b.left + b.right) / 2;
  const half = (b.right - b.left) / 2;
  const deepest = Math.max(...pieces.map((q) => q.row)) + 1;
  // the later a piece is needed the nearer it is to the middle and to the deck
  const late = pieces.map((q, i) => ({ i, v: (1 - Math.abs(q.mid[0] - mid) / half) * 0.86 + (1 - q.row / deepest) * 0.14 + pick(i, "jgo") * 0.07 })).sort((x, y) => x.v - y.v);
  const order = new Map(late.map(({ i }, n) => [i, n / late.length]));
  return pieces.map((q, i): Flyer => {
    const land = q.last ? LAST : FIRST + FLIGHT + (LAST - 12 - FIRST - FLIGHT) * (order.get(i) ?? 0);
    // loose pieces lie on a spiral grid, so that no two hide each other
    const [u, v] = [(i * 0.61803 + 0.21) % 1, (i * 0.7549 + 0.4) % 1];
    return { ...q, land, key: i, tone: q.low ? 0 : 1 + (Math.floor(pick(i, "jto") * 9) % 3), from: q.last ? [mid, area.top + b.cell * 1.3] : [mix(area.left, area.right, u), mix(area.top, area.bottom, v)], turn: (pick(i, "jtu") - 0.5) * 300, spin: (pick(i, "jsp") - 0.5) * 0.9, tip: pick(i, "jti") * 6.28, still: poly(q.shape.map(([x, y]): Dot => [x + q.mid[0], y + q.mid[1]])) };
  });
};
/** A piece on its way: turned, tipped (so it looks narrow), a little bigger while it is nearer to us. */
const flown = (q: Flyer, t: number, W: number, big: number) => {
  const p = soft(t, q.land - FLIGHT, q.land);
  const come = soft(t, -14 + pick(q.key, "jco") * 16, 22 + pick(q.key, "jco") * 14);
  const side = q.from[0] < W / 2 ? -1 : 1;
  const sway: Dot = [Math.sin(t / 41 + q.key) * 9, Math.cos(t / 47 + q.key * 1.7) * 6];
  const [hx, hy] = [q.from[0] + sway[0] + (1 - come) * side * W * 0.55, q.from[1] + sway[1]];
  // first over its place, then down
  const [px, py] = [soft(p, 0, 0.86), p * p * (1.6 - 0.6 * p)];
  const [x, y] = [mix(hx, q.mid[0], px), mix(hy, q.mid[1], py)];
  const a = ((q.turn + q.spin * t) * (1 - soft(p, 0, 0.94)) * Math.PI) / 180;
  const tip = (q.last ? 0.5 * Math.sin(t / 26) : q.tip + t * 0.022) * (1 - soft(p, 0, 0.9));
  const flat = Math.cos(tip);
  const k = mix(big, 1, p);
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  const thin = Math.sign(flat || 1) * Math.max(0.16, Math.abs(flat));
  return { d: poly(q.shape.map(([u, v]): Dot => { const w = v * thin; return [x + u * c - w * s, y + u * s + w * c]; })), isBack: flat < 0, p, x, y };
};

/** One suitcase on four wheels, upright; `x`, `y` = the ground under it. */
const Case: React.FC<{ x: number; y: number; k: number; tone: string; dark: string; way: number }> = ({ x, y, k, tone, dark, way }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path d={oval(4, 1, 30, 5)} fill={INK} opacity="0.2" stroke="none" />
    <path d="M-11 -66V-88H11V-66" fill="none" strokeWidth="8" /><path d="M-11 -66V-88H11V-66" fill="none" stroke="#C3CDDF" strokeWidth="3" />
    <path d="M-24 -62Q-24 -68 -18 -68H18Q24 -68 24 -62V-14Q24 -8 18 -8H-18Q-24 -8 -24 -14Z" fill={tone} /><path d="M-10 -62V-14M4 -62V-14" stroke={dark} /><path d="M-18 -60V-20" stroke="#FFFFFF" opacity="0.6" strokeWidth="3" /><path d={box(11, -58, 9, 12)} fill={YELLOW} strokeWidth="2.600" />
    {[-15, 15].map((u) => <g key={u} transform={`translate(${u} -5) rotate(${n1(way * 9)})`}><circle r="5.500" fill="#33415E" strokeWidth="3" /><path d="M-3 0H3" stroke="#FFFFFF" strokeWidth="2" /></g>)}
  </g>
);
const CASES = [["#DD1F26", "#A8141A"], ["#FFC53D", "#E0A211"], ["#22A05A", "#17804A"]] as const;

const Sign: React.FC<{ x: number; y: number; k: number; word: string; tone: string; high: number }> = ({ x, y, k, word, tone, high }) => {
  const w = word.length * 19 + 22;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(k)})`} stroke={INK} strokeLinejoin="round">
      <path d={`M0 0V${-high}`} strokeWidth="11" /><path d={`M0 -2V${-high}`} stroke="#C3CDDF" strokeWidth="4.500" />
      <path d={box(-w / 2 + 4, -high - 38, w, 42)} fill={INK} strokeWidth="4" /><path d={box(-w / 2, -high - 42, w, 42)} fill={tone} strokeWidth="4" />
      <text y={-high - 10} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="35" fill="#FFFFFF" stroke="none">{word}</text>
    </g>
  );
};

export const AnswerPuzzle: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plainId(useId());
  const { isShort, near } = sheetOf(props.zone, W, H);
  const plan = useMemo(() => {
    const free = H - near;
    const top = near + (isShort ? hold(free * 0.36, 110, 235) : hold(free * 0.31, 40, 100));
    const water = isShort ? H - Math.min(118, free * 0.2) : H - hold(free * 0.13, 16, 34);
    const b = bridgeOf(isShort
      ? { left: 112, right: W - 128, top, foot: water + 14, camber: hold(free * 0.075, 18, 44), thin: 66, spans: 1, pier: 50, cell: 33 }
      : { left: 236, right: W - 250, top, foot: water + 8, camber: hold(free * 0.08, 8, 20), thin: hold(free * 0.14, 18, 36), spans: free < 200 ? 5 : 3, pier: hold(free * 0.16, 22, 40), cell: hold(free * 0.1, 17, 25) });
    const flyers = flyersOf(b, { left: 40, right: W - 40, top: near + (isShort ? 34 : 24), bottom: isShort ? water - 60 : H - 40 });
    return { b, flyers, water, bank: b.deck(b.left) };
  }, [W, H, near, isShort]);
  if (!isOn) return null;
  const { b, flyers, water, bank } = plan;
  const mid = (b.left + b.right) / 2;
  const come = soft(t, -6, 20);
  const k = isShort ? 1 : 0.62;
  const key = flyers.find((q) => q.last) as Flyer;
  // light that runs along the bridge from the keystone
  const run = (t - LAST) * (isShort ? 8.5 : 15);
  const bins = isShort ? 9 : 14;
  const half = (b.right - b.left) / 2;
  const settled = TONES.map(() => "");
  const lights = range(bins).map(() => "");
  const flying: { d: string; fill: string; p: number }[] = [];
  flyers.forEach((q) => {
    if (q.last) return;
    if (t >= q.land) { settled[q.tone] += q.still; if (run > 0) lights[Math.min(bins - 1, Math.floor((Math.abs(q.mid[0] - mid) / half) * bins))] += q.still; return; }
    const f = flown(q, t, W, isShort ? 1.12 : 1);
    flying.push({ d: f.d, fill: f.isBack ? BACK : TONES[q.tone], p: f.p });
  });
  flying.sort((x, y) => y.p - x.p);
  const airborne: { d: string; fill: string }[] = [];
  flying.forEach(({ d, fill }) => { const l = airborne[airborne.length - 1]; if (l && l.fill === fill) l.d += d; else airborne.push({ d, fill }); });
  const last = flown(key, t, W, isShort ? 2.1 : 1.6);
  const waits = soft(t, 20, 60) * (1 - soft(t, LAST - 6, LAST + 30));
  const clicked = soft(t, LAST - 2, LAST + 10) * (1 - soft(t, LAST + 22, LAST + 74));
  const go = 1 - (1 - hold((t - LAST) / 74, 0, 1)) ** 2.2;
  const down = soft(t, LAST + 16, LAST + 84); // the timber frame
  const road = soft(t, LAST + 12, LAST + 72);
  const reach = mix(b.left - 30, b.right + 30, road);
  const deckLine = (dy: number, until = b.right + 30) => range(33).map((i): Dot => { const x = mix(b.left - 30, until, i / 32); return [x, b.deck(x) + dy]; });
  const thick = isShort ? 17 : 10;
  const line = isShort ? 2.6 : 2.2;
  const spanAt = range(b.spans).map((n) => { const one = (b.right - b.left - b.pier * (b.spans + 1)) / b.spans; const l = b.left + b.pier + n * (one + b.pier); return [l, l + one] as const; });
  const lit = soft(t, LAST + 40, LAST + 100);
  const home = W - (isShort ? 66 : 116);
  const cases = [0, 1].map((n) => { const from = LAST + 54 + (Math.floor(Math.max(0, t - LAST - 54) / CASE_EVERY) - n) * CASE_EVERY; return { from, n: Math.round((from - LAST - 54) / CASE_EVERY) }; }).filter(({ from }) => from >= LAST + 54 && t > from && t - from < 330);
  const groundAt = (x: number) => (x < b.left || x > b.right ? bank : b.deck(x));
  const boat = ((t * 0.55 + W * 0.3) % (W + 160)) - 80;
  return (
    <Full opacity={seen * soft(t, -6, 14)}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BFE0FF" /><stop offset="1" stopColor="#6FA9F2" /></linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFF3BC" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFD66B" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform={`translate(0 ${n1((1 - come) * 90)})`}>
        {/* far away: hills with a pale town */}
        <path d={`M-40 ${n1(water)}V${n1(bank + 26)}Q${n1(W * 0.12)} ${n1(bank - 26 * k)} ${n1(W * 0.3)} ${n1(bank + 40 * k)}T${n1(W * 0.62)} ${n1(bank + 34 * k)}T${W + 40} ${n1(bank + 10)}V${n1(water)}Z`} fill="#D5DDF3" opacity="0.9" />
        <path d={range(isShort ? 9 : 20).map((i) => { const x = W * 0.16 + i * (W * 0.68) / (isShort ? 9 : 20); const w = (34 + pick(i, "tw") * 20) * k; const h = (46 + pick(i, "th") * 62) * k; const y = water - 4; return `M${n1(x)} ${n1(y)}v${n1(-h)}l${n1(w / 2)} ${n1(-20 * k)}l${n1(w / 2)} ${n1(20 * k)}v${n1(h)}Z`; }).join("")} fill="#C3CDEB" />
        <path d={box(-40, water, W + 80, H - water + 60)} fill={`url(#${id}w)`} /><path d={`M-40 ${n1(water)}H${W + 40}`} stroke={INK} strokeWidth="3.600" />
        {/* the bridge in the water, wavering */}
        <path d={range(isShort ? 5 : 3).map((j) => { const y = water + 14 + j * (isShort ? 20 : 9); return range(isShort ? 7 : 16).map((i) => { const x = ((i + (j % 2) * 0.5) * W) / (isShort ? 7 : 16) + Math.sin(t / 34 + j * 1.4 + i) * 12; const w = (isShort ? 62 : 54) * (0.7 + 0.3 * Math.sin(t / 27 + i * 2 + j)); return `M${n1(x)} ${n1(y)}q${n1(w / 4)} -4 ${n1(w / 2)} 0t${n1(w / 2)} 0`; }).join(""); }).join("")} fill="none" stroke="#FFFFFF" strokeWidth={isShort ? 4 : 3} strokeLinecap="round" opacity="0.8" />
        {/* a paper boat goes under the arch */}
        <g transform={`translate(${n1(boat)} ${n1(water + (isShort ? 34 : 14) + Math.sin(t / 24) * 2)}) rotate(${n1(Math.sin(t / 31) * 2.5)}) scale(${isShort ? 0.95 : 0.5})`} stroke={INK} strokeWidth="3.600" strokeLinejoin="round"><path d="M-22 -8L0 -40L22 -8Z" fill="#FFFFFF" /><path d="M0 -40V-8" /><path d="M-40 -14L-24 8H24L40 -14L18 -8H-18Z" fill="#F1F5FC" /></g>
        {/* the timber frame that carries the arch until the keystone is in */}
        {down < 1 && (
          <g transform={`translate(0 ${n1(down * (isShort ? 150 : 70) + (1 - come) * 40)})`} opacity={(1 - soft(down, 0.45, 1)).toFixed(3)} strokeLinejoin="round" strokeLinecap="round" fill="none">
            {spanAt.map(([l, r], n) => {
              const under = range(23).map((i): Dot => { const x = mix(l + 5, r - 5, i / 22); return [x, Math.min(water + 6, b.arch(x) + (isShort ? 9 : 6))]; });
              const posts = range(isShort ? 7 : 5).map((i, _, all) => { const x = mix(l, r, (i + 1) / (all.length + 1)); return [x, b.arch(x) + 8] as const; });
              const d = open(under) + posts.map(([x, y]) => `M${n1(x)} ${n1(y)}V${n1(water + 8)}`).join("") + posts.slice(1).map(([x, y], i) => `M${n1(posts[i][0])} ${n1(water - 4)}L${n1(x)} ${n1(Math.max(y, posts[i][1]) + 10)}`).join("");
              return <g key={n}><path d={d} stroke={INK} strokeWidth={isShort ? 13 : 8} /><path d={d} stroke="#D79A55" strokeWidth={isShort ? 7.5 : 4} /></g>;
            })}
          </g>
        )}
        {/* the banks */}
        {[-1, 1].map((e) => {
          const [edge, out] = e < 0 ? [b.left + 34 * k, -60] : [b.right - 34 * k, W + 60];
          const x = (v: number) => n1(edge + e * v * k);
          return (
            <g key={e} stroke={INK} strokeLinejoin="round">
              <path d={`M${out} ${n1(bank + 1)}H${x(6)}L${x(0)} ${n1(bank + 34 * k)}L${x(14)} ${n1(mix(bank, water, 0.42))}L${x(-4)} ${n1(mix(bank, water, 0.7))}L${x(-14)} ${n1(water + 10)}L${x(-4)} ${n1(water + 24 * k)}H${out}Z`} fill="#A9B5CC" strokeWidth="4.500" />
              <path d={`M${out} ${n1(bank + 40 * k)}L${x(30)} ${n1(bank + 52 * k)}L${x(44)} ${n1(mix(bank, water, 0.5))}L${x(22)} ${n1(mix(bank, water, 0.8))}L${x(30)} ${n1(water + 6)}M${x(30)} ${n1(bank + 52 * k)}L${x(0)} ${n1(bank + 34 * k)}M${x(44)} ${n1(mix(bank, water, 0.5))}L${out} ${n1(mix(bank, water, 0.62))}`} fill="none" stroke="#7F8CAA" strokeWidth="3" />
              <path d={`M${out} ${n1(bank - 7)}H${x(-12)}Q${x(-22)} ${n1(bank + 4)} ${x(-10)} ${n1(bank + 14 * k)}q${n1(e * 9 * k)} ${n1(10 * k)} ${n1(e * 20 * k)} 0q${n1(e * 10 * k)} ${n1(14 * k)} ${n1(e * 24 * k)} 0q${n1(e * 12 * k)} ${n1(10 * k)} ${n1(e * 26 * k)} -2H${out}Z`} fill="#3DBB74" strokeWidth="4" />
            </g>
          );
        })}
        <Sign x={isShort ? 72 : 118} y={bank - 4} k={isShort ? 0.92 : 0.62} word="SKILLS" tone="#1F6FEB" high={isShort ? 62 : 30} />
        {/* road and far railing, rolled out when the bridge holds */}
        {road > 0 && (
          <g strokeLinejoin="round">
            <path d={range(isShort ? 15 : 32).map((i) => { const x = mix(b.left - 10, b.right + 10, i / (isShort ? 14 : 31)); const up = soft(reach, x + 10, x + 120) * (isShort ? 30 : 17); return up > 0.5 ? `M${n1(x)} ${n1(groundAt(x) - thick)}v${n1(-up)}` : ""; }).join("")} stroke={INK} strokeWidth={isShort ? 5 : 3.4} />
            {road > 0.12 && (() => { const top = range(33).map((i): Dot => { const x = mix(b.left - 10, Math.max(b.left, reach - 60), i / 32); return [x, groundAt(x) - thick - soft(reach, x + 10, x + 120) * (isShort ? 30 : 17)]; }); return <><path d={open(top)} fill="none" stroke={INK} strokeWidth={isShort ? 9 : 6} strokeLinecap="round" /><path d={open(top)} fill="none" stroke="#FFFFFF" strokeWidth={isShort ? 4 : 2.6} strokeLinecap="round" /></>; })()}
            <path d={poly([...deckLine(-thick, reach), ...deckLine(1, reach).reverse()])} fill="#C9D3E6" stroke={INK} strokeWidth="3.600" /><path d={open(deckLine(-thick * 0.5, reach))} stroke="#FFFFFF" fill="none" strokeWidth={isShort ? 3.6 : 2.4} strokeDasharray={isShort ? "26 18" : "18 13"} />
          </g>
        )}
        {cases.map(({ from, n }) => { const x = mix(-70, home, soft(t, from, from + 220) * 0.4 + 0.6 * hold((t - from) / 220, 0, 1) ** 1.12); const [tone, dark] = CASES[n % 3]; return <Case key={from} x={x} y={groundAt(x) - thick * 0.35} k={isShort ? 1.12 : 0.52} tone={tone} dark={dark} way={(x * Math.PI) / 9} />; })}
        {/* the building at the other end: its windows light up, a suitcase goes in */}
        <g transform={`translate(${n1(W - (isShort ? 62 : 108))} ${n1(bank - 4)}) scale(${isShort ? 1 : 0.52})`} stroke={INK} strokeLinejoin="round">
          <path d="M-44 0V-122H70V0Z" fill="#F7EBD3" strokeWidth="4.500" /><path d="M-52 -122H78V-134H-52Z" fill="#C3CDDF" strokeWidth="4" />
          <path d={range(6).map((i) => box(-32 + (i % 3) * 32, -110 + Math.floor(i / 3) * 34, 20, 24)).join("")} fill={blend("#8FA6CF", "#FFE08A", lit)} strokeWidth="3" />
          <path d={box(-32, -40, 30, 40)} fill={blend("#4C6FAE", "#FFE08A", lit)} strokeWidth="3.600" /><path d="M-40 -42H6L0 -54H-34Z" fill="#DD1F26" strokeWidth="3.600" /><path d={box(12, -40, 40, 26)} fill={blend("#8FA6CF", "#FFE08A", lit)} strokeWidth="3" />
        </g>
        <Sign x={W - (isShort ? 52 : 101)} y={bank - (isShort ? 134 : 74)} k={isShort ? 0.92 : 0.6} word="JOB" tone={blend("#1F6FEB", "#22A05A", lit)} high={isShort ? 8 : 4} />
        {/* the bridge as far as it stands */}
        <g stroke={INK} strokeWidth={line} strokeLinejoin="round">{settled.map((d, i) => d && <path key={i} d={d} fill={TONES[i]} />)}</g>
        {run > 0 && t < LAST + 130 && lights.map((d, i) => { const k1 = bump(run - (i / bins) * half, -60, 230); return d && k1 > 0.01 ? <path key={i} d={d} fill="#EAF3FF" stroke={INK} strokeWidth={line} strokeLinejoin="round" opacity={(k1 * 0.72).toFixed(3)} /> : null; })}
        {/* what is still in the air */}
        <g stroke={INK} strokeWidth={line} strokeLinejoin="round">{airborne.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}</g>
        <path d={oval(last.x, last.y, isShort ? 92 : 58, isShort ? 78 : 46)} fill={`url(#${id}g)`} opacity={(waits * 0.8 + clicked * 0.4).toFixed(3)} />
        <path d={t < LAST ? last.d : key.still} fill={YELLOW} stroke={INK} strokeWidth={line * 1.25} strokeLinejoin="round" />
        {clicked > 0 && <g fill="none"><path d={oval(key.mid[0], key.mid[1], mix(20, isShort ? 470 : 760, go), mix(16, isShort ? 150 : 90, go))} stroke={YELLOW} strokeWidth={n1(mix(20, 6, go))} opacity={(clicked * 0.55).toFixed(3)} /><path d={oval(key.mid[0], key.mid[1], mix(20, isShort ? 470 : 760, go), mix(16, isShort ? 150 : 90, go))} stroke="#FFFFFF" strokeWidth={n1(mix(8, 3, go))} opacity={clicked.toFixed(3)} /></g>}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object, in units of its board */
/** A frame of larger pieces closes round the object; its last piece, at the top, clicks in together with the keystone. */
export const PuzzleRing: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const { object, k: unit } = sheetOf(props.zone, W, H);
  const beside = Math.min(object.x, W - object.x - object.size) / unit;
  const top = -Math.min(18, (props.room ?? 30) - 8);
  const rx = Math.min(beside + 92, 142);
  const ry = (203 - top) / 2;
  const pieces = useMemo(() => ringPieces(rx, ry, 0.79, 26, 1, 100, 203 - ry), [rx, ry]);
  if (!isOn) return null;
  const line = 2.6;
  const at = pieces.map((q, i) => {
    const near = Math.min(q.col, 26 - q.col) / 13; // 1 = at the bottom, where it starts
    const land = q.last ? LAST : 46 + (1 - near) * 56 + pick(i, "rla") * 6;
    const p = soft(t, land - 40, land);
    const come = settleIn(t - 4 - pick(i, "rco") * 14, 24);
    const side = q.mid[0] < 100 ? -1 : 1;
    const out = 1 - soft(p, 0, 0.9);
    const x = mix(q.mid[0] + side * Math.min(26, beside - 20) + Math.sin(t / 40 + i) * 4 * out, q.mid[0], soft(p, 0, 1));
    const y = q.mid[1] + out * ((pick(i, "ry") - 0.5) * 26 + Math.cos(t / 44 + i * 2) * 3);
    const a = ((pick(i, "ra") - 0.5) * 240 + t * (pick(i, "rs") - 0.5) * 0.8) * out * (Math.PI / 180);
    const k = (q.last ? mix(1.25, 1, p) : 1) * mix(0.4, 1, come);
    const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
    const yy = hold(y, top + 12, 192);
    return { q, come, p, d: poly(q.shape.map(([u, v]): Dot => [x + u * c - v * s, mix(yy, q.mid[1], soft(p, 0.6, 1)) + u * s + v * c])), tone: q.last ? YELLOW : TONES[1 + (q.col % 3)], mid: Math.abs(q.mid[0] - 100) };
  });
  const run = (t - LAST) * 3.2;
  const clicked = soft(t, LAST - 2, LAST + 10) * (1 - soft(t, LAST + 20, LAST + 70));
  const go = 1 - (1 - hold((t - LAST) / 70, 0, 1)) ** 2.2;
  const key = pieces[0].mid;
  return (
    <OnObject size={props.size} opacity={seen} isBehind>
      <g stroke={INK} strokeWidth={line} strokeLinejoin="round">{at.map(({ q, d, tone, come }) => <path key={q.col} d={d} fill={tone} opacity={come < 1 ? soft(come, 0, 0.5).toFixed(3) : undefined} />)}</g>
      {run > 0 && t < LAST + 120 && at.map(({ q, d }) => { const far = (Math.min(q.col, 26 - q.col) / 13) * 190; const k = bump(run - far, -40, 110); return k > 0.01 ? <path key={q.col} d={d} fill="#EAF3FF" stroke={INK} strokeWidth={line} strokeLinejoin="round" opacity={(k * 0.72).toFixed(3)} /> : null; })}
      {clicked > 0 && <path d={oval(key[0], key[1] + 4, mix(14, 74, go), mix(9, 24, go))} fill="none" stroke="#FFFFFF" strokeWidth={n1(mix(6, 2, go))} opacity={clicked.toFixed(3)} />}
    </OnObject>
  );
};
