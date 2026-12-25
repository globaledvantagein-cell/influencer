import React, { useId, useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { SINKS, type Bead, beadsAt, GUTTER_SLOPE, type Mill, millsOf, SQUASH, swayAt, toneOf, winAt } from "./pack29Funnel";
import { CARD, JobCard, LETTERS } from "./pack29Card";
import { between, ellipse, hump, n1, n2, nudge, open, type P, pageOf, poly, rnd, soft, TAU } from "./pack29Page";

/** Light, colour, shade of a glass bead; the first one is the green that gets through. */
const BEADS = [["#B9F5CE", "#22A05A", "#0E6B39"], ["#CFE3FF", "#3F86F5", "#1A4FAE"], ["#FFF1BF", "#FFC53D", "#C78A0B"], ["#FFC9C4", "#E8484A", "#A01C22"], ["#E2D6FF", "#8E6BEA", "#5638B0"], ["#FFFFFF", "#D5DCE9", "#8F9BB3"]] as const;
const BeadPaint: React.FC<{ id: string }> = ({ id }) => (
  <>
    {BEADS.map(([light, main, dark], i) => (
      <radialGradient key={i} id={`${id}b${i}`} cx="0.36" cy="0.32" r="0.74">
        <stop offset="0" stopColor="#FFFFFF" /><stop offset="0.14" stopColor="#FFFFFF" /><stop offset="0.24" stopColor={light} /><stop offset="0.42" stopColor={main} /><stop offset="0.74" stopColor={main} /><stop offset="0.86" stopColor={dark} /><stop offset="1" stopColor={dark} />
      </radialGradient>
    ))}
  </>
);
const WORDS = ["ENGLISH", "VISA", "CITY"] as const;
const BANDS = [["#1F6FEB", "#1554C0"], ["#FFC53D", "#D79A12"], ["#DD1F26", "#A8141A"]] as const;
const HOOP = 54; // height of the hoop in units

/** One sieve, drawn once round the middle of its rim; it only moves afterwards. */
const drumOf = (rx: number, k: number) => {
  const ry = rx * SQUASH;
  const rise = rx * 0.1;
  const h = HOOP * k;
  const on = (u: number, z: number): P => [u, z * SQUASH - rise * (1 - (u * u + z * z) / (rx * rx))];
  const arc = (from: number, to: number, down: number, grow = 0) => range(33).map((i): P => { const a = mix(from, to, i / 32) * Math.PI; return [Math.cos(a) * (rx + grow), Math.sin(a) * (ry + grow * 0.3) + down]; });
  const wires = Math.round(rx / (15 * k));
  const thread = (at: number, isAcross: boolean) => { const c = at * rx; const half = Math.sqrt(rx * rx - c * c); return open(range(13).map((i) => { const m = mix(-half, half, i / 12); return isAcross ? on(m, c) : on(c, m); })); };
  const list = range(wires * 2 - 1).map((i) => (i + 1) / wires - 1);
  return {
    ry, h,
    cloth: poly([...range(33).map((i): P => { const a = mix(1, 2, i / 32) * Math.PI; return [Math.cos(a) * rx, Math.sin(a) * ry - rise * 0.55 * Math.sin((i / 32) * Math.PI)]; }), ...arc(0, 1, 0)]),
    mesh: list.map((c) => thread(c, true) + thread(c, false)).join(""),
    side: poly([...arc(0, 1, 0), ...arc(1, 0, h)]),
    band: poly([...arc(0, 1, h * 0.2), ...arc(1, 0, h * 0.86)]),
    rim: poly([...arc(0, 1, -2 * k, 3 * k), ...arc(1, 0, h * 0.2, 3 * k)]),
    foot: open(arc(0.03, 0.97, h * 0.93)),
    inside: poly([...arc(0, 2, h)]),
    text: open(arc(1, 0, h * 0.76)),
    rivets: [0.07, 0.17, 0.83, 0.93].map((a) => { const [x, y] = [Math.cos(a * Math.PI) * rx, Math.sin(a * Math.PI) * ry + h * 0.53]; return ellipse(x, y, 4.2 * k); }).join(""),
    lamp: [Math.cos(0.255 * Math.PI) * rx, Math.sin(0.255 * Math.PI) * ry + h * 0.53] as P,
  };
};
type DrumShape = ReturnType<typeof drumOf>;

const DrumView: React.FC<{ shape: DrumShape; n: number; id: string; seat: number; k: number; glow: number }> = ({ shape, n, id, seat, k, glow }) => {
  const [main, dark] = BANDS[n];
  const isPale = n === 1;
  return (
    <g>
      <path d={shape.inside} fill="#8A5A26" stroke={INK} strokeWidth={5 * k} />
      <path d={shape.side} fill={`url(#${id}wood)`} stroke={INK} strokeWidth={5 * k} />
      <path d={shape.foot} fill="none" stroke="#7A4A18" strokeWidth={3 * k} opacity="0.6" />
      <path d={shape.band} fill={main} />
      <path d={shape.band} fill={`url(#${id}round)`} />
      <path d={shape.rivets} fill="#FFE9B0" stroke={INK} strokeWidth={2.4 * k} />
      <path id={`${id}t${seat}${n}`} d={shape.text} fill="none" />
      <text fontSize={n1(38 * k)} fill={isPale ? INK : "#FFFFFF"} letterSpacing={n1((n ? 9 : 7) * k)} textAnchor="middle" {...LETTERS}><textPath href={`#${id}t${seat}${n}`} startOffset="50%">{WORDS[n]}</textPath></text>
      <circle cx={shape.lamp[0]} cy={shape.lamp[1]} r={n1((13 + 15 * glow) * k)} fill="#7CF0A6" opacity={n2(0.55 * glow)} />
      <circle cx={shape.lamp[0]} cy={shape.lamp[1]} r={n1(11.5 * k)} fill={dark} stroke={INK} strokeWidth={3 * k} />
      <circle cx={shape.lamp[0]} cy={shape.lamp[1]} r={n1(10 * k)} fill="#3BE07E" opacity={n2(glow)} />
      <path d={`M${n1(shape.lamp[0] - 5 * k)} ${n1(shape.lamp[1])}l${n1(3.6 * k)} ${n1(4 * k)}l${n1(7 * k)} ${n1(-8 * k)}`} fill="none" stroke="#FFFFFF" strokeWidth={3.2 * k} />
      <path d={shape.rim} fill={`url(#${id}steel)`} stroke={INK} strokeWidth={3.4 * k} />
      <path d={shape.cloth} fill="#EEF3FA" fillOpacity="0.86" stroke={INK} strokeWidth={3.4 * k} />
      <path d={shape.mesh} fill="none" stroke="#6D7B97" strokeWidth={1.9 * k} opacity="0.75" />
      <path d={shape.cloth} fill="#8CF0B4" opacity={n2(0.4 * glow)} />
    </g>
  );
};

/** The beads of one layer (`at`); one that has just left it still fades there. */
const Beads: React.FC<{ beads: Bead[]; at: number; mill: Mill; id: string; X: (x: number) => number }> = ({ beads, at, mill, id, X }) => (
  <g stroke={INK} strokeWidth={n1(mill.r * 0.24)}>
    {beads.filter((b) => Math.floor(b.stage) === at || b.was === at).sort((a, b) => a.z - b.z || a.id - b.id).map((b) => {
      const tone = toneOf(mill, b.id);
      return <circle key={b.id} cx={n1(X(b.x))} cy={n1(b.y + b.z * SQUASH)} r={n2(mill.r * (1 + b.z * 0.0007) * (tone ? 1 : 1.12))} fill={`url(#${id}b${tone})`} opacity={Math.floor(b.stage) === at ? undefined : n2(soft(b.fades ?? 0, 0, 1))} />;
    })}
  </g>
);

const MillView: React.FC<{ mill: Mill; t: number; id: string; seat: number; isFlipped: boolean; W: number; isShort: boolean; end: number; isCards?: boolean }> = ({ mill, t, id, seat, isFlipped, W, isShort, end, isCards }) => {
  const { k, r } = mill;
  const X = (x: number) => (isFlipped ? W - x : x);
  const way = isFlipped ? -1 : 1;
  const shapes = useMemo(() => mill.drums.map((d) => drumOf(d.rx, k)), [mill, k]);
  const { beads: all, winners, passes } = beadsAt(mill, t);
  const beads = all.filter((b) => b.x > -2 * r && b.x < W + 2 * r && b.y + b.z * SQUASH < mill.shelf + 2 * r); // the rest is off the page or behind the shelf
  const poses = mill.drums.map((d, i) => { const { x, tilt } = swayAt(mill, i, t); return { x: X(x), y: d.y, tilt: tilt * way, rx: d.rx }; });
  // a green bead on a sieve makes its lamp glow
  const glowOf = (i: number) => Math.min(1, passes.reduce((sum, when) => sum + hump(t - when + (2 - i) * 33 + 14, 56), 0));
  const hang = (p: { x: number; y: number; tilt: number; rx: number }, side: number, down = 0): P => { const [u, v] = [side * p.rx * 0.93, down]; return [p.x + u * Math.cos(p.tilt) - v * Math.sin(p.tilt), p.y + u * Math.sin(p.tilt) + v * Math.cos(p.tilt)]; };
  const ropes = poses.flatMap((p, i) => [-1, 1].map((side): [P, P] => { const to = hang(p, side); if (!i) return [[X(mill.x) + side * p.rx * 0.8, mill.bar + 8 * k], to]; const up = poses[i - 1]; const share = (p.rx * 0.97) / up.rx; return [hang({ ...up, rx: up.rx * share }, side, HOOP * k + Math.sqrt(1 - Math.min(1, share * 0.93) ** 2) * up.rx * SQUASH), to]; }));
  const knots = ropes.map(([, [x, y]]) => ellipse(x, y - 3 * k, 6.5 * k, 8 * k)).join("");
  const rope = ropes.map(([a, b]) => `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`).join("");
  const slots = mill.slots.length;
  const wins = winners.map((w, i) => ({ i, w, slot: i % slots, s: winAt(mill, w, i % slots, t) }));
  const below0 = mill.drums[2].y + shapes[2].h + shapes[2].ry;
  const below = (y: number) => y > below0 + r;
  const inHoop = wins.filter(({ s }) => s.open < 1 && !below(s.y));
  const free = wins.filter(({ s }) => s.open < 1 && below(s.y));
  const cardK = isShort ? Math.min(1.06, Math.max(0.78, (mill.shelf - 2 - below0) / CARD.h)) : 0.94;
  const cardY = mill.shelf - 8 - (CARD.h / 2) * cardK;
  const green = (x: number, y: number, turn: number, size: number, key: number) => (
    <g key={key} transform={`translate(${n1(X(x))} ${n1(y)}) scale(${n2(size)})`}>
      <circle r={n1(r * 2.1)} fill="#4BE08A" opacity="0.25" /><circle r={n1(r * 1.12)} fill={`url(#${id}b0)`} stroke={INK} strokeWidth={r * 0.26} />
      <path d={`M${n1(-r * 0.42)} 0l${n1(r * 0.3)} ${n1(r * 0.34)}l${n1(r * 0.56)} ${n1(-r * 0.66)}`} transform={`rotate(${n1(turn * way)})`} fill="none" stroke="#FFFFFF" strokeWidth={r * 0.28} />
    </g>
  );
  if (!isCards) return (
    <g>
      {/* the rail everything hangs from */}
      <path d={`M${isFlipped ? W + 30 : -30} ${n1(mill.bar)}H${n1(X(end))}`} stroke={INK} strokeWidth={17 * k} fill="none" /><path d={`M${isFlipped ? W + 30 : -30} ${n1(mill.bar)}H${n1(X(end))}`} stroke="#8FA0BE" strokeWidth={9 * k} fill="none" /><path d={`M${isFlipped ? W + 30 : -30} ${n1(mill.bar - 2.4 * k)}H${n1(X(end))}`} stroke="#E9EFF9" strokeWidth={2.6 * k} fill="none" />
      <path d={[-1, 1].map((s) => ellipse(X(mill.x) + s * mill.drums[0].rx * 0.8, mill.bar, 13 * k)).join("")} fill="#FFC53D" stroke={INK} strokeWidth={4 * k} />
      <path d={[-1, 1].map((s) => ellipse(X(mill.x) + s * mill.drums[0].rx * 0.8, mill.bar, 4 * k)).join("")} fill={INK} />
      {mill.apron && <><path d={poly([[X(mill.apron.x0), mill.apron.y0], [X(mill.apron.x1), mill.apron.y1], [X(mill.apron.x1), mill.apron.y1 + 12], [X(mill.apron.x0), mill.apron.y0 + 12]])} fill="#C3CEE2" stroke={INK} strokeWidth={4 * k} /></>}
      {/* through the last sieve, still inside its hoop */}
      {inHoop.map(({ s, i }) => green(s.x, s.y, s.turn, 1, i))}
      <path d={rope} fill="none" stroke={INK} strokeWidth={7 * k} /><path d={rope} fill="none" stroke="#E9C58D" strokeWidth={3.6 * k} /><path d={rope} fill="none" stroke="#A9763A" strokeWidth={3.6 * k} strokeDasharray={`${n1(3 * k)} ${n1(6 * k)}`} strokeLinecap="butt" />
      {[2, 1, 0].map((i) => (
        <React.Fragment key={i}>
          <g transform={`translate(${n2(poses[i].x)} ${n2(poses[i].y)}) rotate(${n2((poses[i].tilt * 180) / Math.PI)})`}><DrumView shape={shapes[i]} n={i} id={id} seat={seat} k={k} glow={glowOf(i)} /></g>
          <Beads beads={beads} at={i} mill={mill} id={id} X={X} />
        </React.Fragment>
      ))}
      {/* a winner sinks through the last cloth too */}
      {inHoop.filter(({ w }) => t - w.at < SINKS).map(({ s, w, i }) => <g key={i} opacity={n2(1 - soft(t - w.at, 0, SINKS))}>{green(s.x, s.y, s.turn, 1, i)}</g>)}
      <path d={knots} fill="#D9A55E" stroke={INK} strokeWidth={3 * k} />
      {/* the gutters: the far side, the beads in it, the near side */}
      {mill.gutters.map((g) => {
        const far = g.side > 0 ? 460 : g.lip + 40;
        const [x0, y0, x1, y1] = [g.lip - g.side * 10, g.y + 4, g.lip + g.side * far, g.y - far * GUTTER_SLOPE];
        const wall = (z: number, high: number): [P, P] => [[X(x0), y0 + z * SQUASH - high], [X(x1), y1 + z * SQUASH - high]];
        const [backTop, frontTop, frontLow] = [wall(-46 * k, 12 * k), wall(46 * k, 14 * k), wall(40 * k, -13 * k)];
        return (
          <g key={g.side} stroke={INK} strokeWidth={4.4 * k}>
            <path d={poly([...backTop, frontLow[1], frontLow[0]])} fill="#7E8DAA" />
            <Beads beads={beads.filter((b) => (b.x - mill.x) * g.side > 0)} at={-1} mill={mill} id={id} X={X} />
            <path d={poly([...frontTop, frontLow[1], frontLow[0]])} fill="#C3CEE2" />
            <path d={`M${frontTop.map(([x, y]) => `${n1(x)} ${n1(y + 6 * k)}`).join("L")}`} stroke="#F4F7FC" strokeWidth={3 * k} />
            <path d={range(9).map((i) => { const q = 0.04 + i * 0.12; return ellipse(mix(frontTop[0][0], frontTop[1][0], q), mix(frontTop[0][1], frontTop[1][1], q) + 14 * k, 3.4 * k); }).join("")} fill="#5B6985" stroke="none" />
          </g>
        );
      })}
    </g>
  );
  return (
    <g>
      {range(slots).map((slot) => {
        const own = wins.filter((w) => w.slot === slot && w.s.open > 0);
        if (!own.length) return null;
        const last = own[own.length - 1];
        const x = X(mill.slots[slot]);
        const isFirst = own.length === 1;
        const o = last.s.open;
        const sits = Math.sin(t * 0.03 + slot * 1.9) * 0.9;
        const press = nudge(last.s.opened - 26, 9);
        if (isFirst) {
          const [w, h] = [mix(r * 2.2, CARD.w, soft(o, 0, 0.75)) / CARD.w, mix(r * 2.2, CARD.h, soft(o, 0.2, 1)) / CARD.h];
          return <g key={slot} transform={`translate(${n1(x)} ${n1(mix(mill.shelf - r, cardY, soft(o, 0.1, 1)))}) rotate(${n2(sits * o)}) scale(${n2(w * cardK)} ${n2(h * cardK)})`} opacity={n2(soft(o, 0, 0.2))}><JobCard n={last.i + (isFlipped ? 4 : 0)} shown={soft(o, 0.55, 1)} tick={soft(last.s.opened, 26, 44) * (1 + 0.1 * press)} /></g>;
        }
        // a later bead turns the card over: a new job on the other side
        const a = o * Math.PI;
        const isNew = o >= 0.5;
        const wide = Math.abs(Math.cos(a));
        return (
          <g key={slot} transform={`translate(${n1(x)} ${n1(cardY - 16 * Math.sin(a))}) rotate(${n2(sits)}) scale(${n2(cardK)})`}>
            <path d={poly([[-(CARD.w / 2) * wide - 5 * Math.sin(a), -CARD.h / 2 + 14], [(CARD.w / 2) * wide + 5 * Math.sin(a), -CARD.h / 2 + 14], [(CARD.w / 2) * wide + 5 * Math.sin(a), CARD.h / 2 - 14], [-(CARD.w / 2) * wide - 5 * Math.sin(a), CARD.h / 2 - 14]])} fill="#17804A" stroke={INK} strokeWidth="5" />
            <g transform={`scale(${n2(Math.max(0.02, wide))} 1)`}><JobCard n={(isNew ? last.i : own[own.length - 2].i) + (isFlipped ? 4 : 0)} tick={isNew ? soft(last.s.opened, 26, 44) : 1 - soft(o, 0, 0.4)} /></g>
          </g>
        );
      })}
      {free.map(({ s, i, slot }) => green(s.x, s.y, s.turn, 1 - 0.75 * soft(s.open, wins.some((w) => w.slot === slot && w.i < i) ? 0 : 0.2, 0.7), i))}
    </g>
  );
};

export const FunnelMill: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/:/g, "");
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const mills = useMemo(() => millsOf(page), [page]);
  if (!isOn) return null;
  const { isShort, near, wordsTop, sides } = page;
  const shelf = mills[0].shelf;
  const come = soft(t, 0, 26);
  // far beads out of focus sink slowly behind everything
  const far = range(isLite ? 0 : 18).map((i) => { const size = between(i, "fr", 18, 46); const high = isShort ? H - near + 140 : H + 120; const y = ((rnd(i, "fy") * high + t * between(i, "fv", 0.5, 1.1)) % high) - 60; const x = isShort ? rnd(i, "fx") * W : (i % 2 ? rnd(i, "fx") * sides[0].right : W - rnd(i, "fx") * sides[0].right); const p = y / high; return { x, y: (isShort ? near : 0) + y, size, tone: i % 6, o: 0.2 * soft(p, 0, 0.18) * (1 - soft(p, 0.75, 0.95)) * (!isShort && !page.isWide ? 1 - soft(y, wordsTop - 160, wordsTop - 60) : 1) }; });
  return (
    <Full opacity={seen}>
      <defs>
        <BeadPaint id={id} />
        <linearGradient id={`${id}wood`}><stop offset="0" stopColor="#A66C30" /><stop offset="0.22" stopColor="#D99F58" /><stop offset="0.4" stopColor="#F2CB8E" /><stop offset="0.7" stopColor="#CF9550" /><stop offset="1" stopColor="#8E5A24" /></linearGradient>
        <linearGradient id={`${id}round`}><stop offset="0" stopColor={INK} stopOpacity="0.38" /><stop offset="0.24" stopColor={INK} stopOpacity="0" /><stop offset="0.36" stopColor="#FFFFFF" stopOpacity="0.28" /><stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="1" stopColor={INK} stopOpacity="0.42" /></linearGradient>
        <linearGradient id={`${id}steel`}><stop offset="0" stopColor="#6D7B97" /><stop offset="0.35" stopColor="#F6F9FE" /><stop offset="0.65" stopColor="#A9B6CE" /><stop offset="1" stopColor="#5B6985" /></linearGradient>
      </defs>
      <g opacity={n2(come)}>
        {far.map((b, i) => <circle key={i} cx={n1(b.x)} cy={n1(b.y)} r={n1(b.size)} fill={BEADS[b.tone][1]} opacity={n2(b.o)} />)}
        <g transform={`translate(0 ${n1(70 * (1 - come))})`}>
          {mills.map((mill, i) => <MillView key={mill.key} mill={mill} t={t} id={id} seat={i} isFlipped={i === 1} W={W} isShort={isShort} end={isShort ? W + 30 : sides[0].right - 6} />)}
          <path d={`M-30 ${n1(shelf)}H${W + 30}V${H + 90}H-30Z`} fill="#D99F58" stroke={INK} strokeWidth="5" />
          <path d={`M-30 ${n1(shelf + 5)}H${W + 30}`} stroke="#F6D7A4" strokeWidth="5" />
          <path d={range(isShort ? 7 : 12).map((i) => `M${n1(rnd(i, "gx") * W - 60)} ${n1(shelf + 15 + (i % 3) * 8)}q60 ${i % 2 ? 5 : -5} ${n1(between(i, "gl", 90, 220))} 0`).join("")} fill="none" stroke="#A66C30" strokeWidth="2.6" opacity="0.7" />
          {mills.map((mill, i) => <MillView key={mill.key} mill={mill} t={t} id={id} seat={i} isFlipped={i === 1} W={W} isShort={isShort} end={isShort ? W + 30 : sides[0].right - 6} isCards />)}
        </g>
      </g>
    </Full>
  );
};

/** Beads on a slow round the object: a flat ring in space, seen from a little above, denser in some places like a swarm. */
export const FunnelSwirl: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/:/g, "");
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const count = isLite ? 30 : 72;
  const all = range(count).map((i) => {
    const wide = between(i, "ow", 116, 140);
    const turn = ((i + rnd(i, "oa") * 0.8) / count) * TAU - (t * 0.0135 * 128) / wide;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const comes = soft(t, rnd(i, "oc") * 34, rnd(i, "oc") * 34 + 34);
    const r = between(i, "or", 2.6, 5.2) * (1 + 0.24 * s);
    const lift = between(i, "oh", -7, 7) + 3 * Math.sin(t * 0.035 + i);
    return { i, x: 100 + c * wide * mix(1.25, 1, comes), y: Math.max(r + 3 - room, 112 + s * 40 - c * 26 + lift), r: r * comes, z: s, tone: i % 7 === 0 ? 0 : 1 + (i % 5) };
  }).sort((a, b) => a.z - b.z);
  const draw = (list: typeof all) => <g stroke={INK}>{list.map((b) => <circle key={b.i} cx={n2(b.x)} cy={n2(b.y)} r={n2(b.r)} strokeWidth={n2((300 / size) * 1.5 * Math.min(1, b.r / 3))} fill={`url(#${id}b${b.tone})`} />)}</g>;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind><defs><BeadPaint id={id} /></defs>{draw(all.filter((b) => b.z < 0))}</OnObject>
      <OnObject size={size} opacity={seen}>{draw(all.filter((b) => b.z >= 0))}</OnObject>
    </>
  );
};
