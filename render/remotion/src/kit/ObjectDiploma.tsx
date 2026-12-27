import { BLUE_D, type Draw, GREY, INK, PAPER, RED, RED_D, back, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Cast, type Pt, type Tones, Turned3, type V, add, createView, flatPath, hull, mixV, range, ringOf, roundedRect, sub, toneAt } from "./officeSpace";
import { PAGE, PLACE, ROLL_R, UNROLLED, edgeAt, gleamAt, pageAt, placeAt, pullAt, reliefAt, ribbonAt, stampAt, waferAt } from "./diplomaMotion";

/**
 * A German degree certificate (Urkunde) on a leather desk pad: the roll slides out of its cardboard tube, unrolls, springs flat, a ribbon is laid, a gold
 * wafer comes on it and the seal stamp presses its star. Sources: briefs/diploma.md. x to the right, y away from us, z up; the pad is z = 0.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const PAD: Tones = { fill: "#2F6B57", shade: "#245746", light: "#3B7F68" };
const TUBE: Tones = { fill: "#C99B63", shade: "#99703F", light: "#E4BF8D" };
const CAP: Tones = { fill: "#3C414B", shade: "#23262D", light: "#5F6775" };
const GOLD = "#E8B93E";
const GOLD_D = "#B27F1A";
const GOLD_L = "#FBE7A6";
const WOOD: Tones = { fill: "#8E4F27", shade: "#66351A", light: "#C07A46" };
const BRASS: Tones = { fill: "#E3B341", shade: "#B07C1B", light: "#F8E09A" };
const CREAM = "#FFFBF0";
const [X0, HEAD_Y] = [-66, 146]; // left edge of the page, and its upper edge
const [TUBE_L, TUBE_R] = [108, 9.4];
const ASKEW = (23 * Math.PI) / 180; // tube and roll lie slanting first: one sees into the open end
const SEAL: Pt = [50, 106]; // on the page: from its left edge, from its upper edge
const STAND: V = [52, 40, 0]; // where the seal stamp has its place

/** Outline of a turned thing with soft curves through the given [height, radius] points. */
const curved = (points: Pt[], steps = 5): Pt[] => points.flatMap((p, i) => {
  if (i === points.length - 1) return [p];
  const [a, q, b] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  return range(steps).map((k): Pt => { const s = k / steps; const mix = (j: 0 | 1) => 0.5 * (2 * p[j] + (q[j] - a[j]) * s + (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * s * s + (3 * p[j] - a[j] - 3 * q[j] + b[j]) * s ** 3); return [mix(0), mix(1)]; });
});
const HANDLE = curved([[0, 5.4], [2, 6], [4, 5], [10, 4], [18, 5.2], [26, 7.8], [32, 8.4], [37, 6.8], [39, 4.8], [39.8, 2.4]]);

/** Things come in solid: they grow about their own middle. */
const grownFrom = ([x, y]: Pt, k: number) => (k > 0.999 ? undefined : `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`);
/** A slanting band of light across a disc, cut by its rim. */
const gleamBand = (from: number, half: number, r: number): Pt[] => {
  const cut = (o: number) => Math.min(r, Math.max(-r, o));
  const side = (s: number) => range(6).map((i): Pt => { const o = cut(from - half * s + (2 * half * s * i) / 5); return [o, -s * Math.sqrt(r * r - o * o)]; });
  const [c, d] = [Math.cos(0.42), Math.sin(0.42)];
  return [...side(1), ...side(-1)].map(([x, y]) => [x * c - y * d, x * d + y * c]);
};

/** Writing by a pen: loops of changing height. */
const script = (x: number, y: number, length: number, seed: number, size = 1): Pt[] => range(Math.ceil(length * 3)).map((i) => { const p = i / (length * 3 - 1); const f = p * length * 0.95; const tall = 1.5 + 0.9 * Math.sin(f * 0.6 + seed * 2) + 0.6 * Math.sin(f * 1.4 + seed); return [x + p * length + Math.sin(f * 2) * 0.8 * size, y - (1 + Math.cos(f * 2 + 0.6)) * tall * size * 0.72]; });

export const DiplomaObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const near = soft(t, PLACE - 6, UNROLLED - 24);
  const view = createView({ turn: -5.5, pitch: 52, far: 900, look: [0, 82, 0], at: [100, 100], zoom: 0.87 + near * 0.2 });
  const ground = 188 - Math.max(view.p([-74, -8, -8])[1], view.p([74, -8, -8])[1]);
  const pull = pullAt(t);
  const place = placeAt(t);

  /* ---- the page: s = way from its upper edge, x = from its left edge */
  const bend = pageAt(t);
  const n = bend.length - 1;
  // along the roll, and away from us across it, while it still lies slanting
  const [turnRoll, turnTube] = [(1 - place) * ASKEW, (1 - place * 0.72) * ASKEW];
  const [along, across]: V[] = [[Math.cos(turnRoll), Math.sin(turnRoll), 0], [-Math.sin(turnRoll), Math.cos(turnRoll), 0]];
  const [way, aside]: V[] = [[Math.cos(turnTube), Math.sin(turnTube), 0], [-Math.sin(turnTube), Math.cos(turnTube), 0]];
  const middle: V = [0, HEAD_Y - 34, 0];
  const rollStart = add(middle, way, -52 - 50 * pull);
  const base: V = [X0 * place + (1 - place) * rollStart[0], HEAD_Y * place + (1 - place) * rollStart[1], 0.4 + (1 - place) * (TUBE_R - ROLL_R)];
  const put = (x: number, y: number, z: number): V => [base[0] + along[0] * x + across[0] * y, base[1] + along[1] * x + across[1] * y, base[2] + z];
  const point = (i: number, x: number): V => put(x, bend[i].y, bend[i].z);
  const on = (x: number, s: number, high = 0): V => {
    const k = Math.min(n - 0.001, Math.max(0, (s / PAGE.h) * n));
    const i = Math.floor(k);
    const [a, b] = [bend[i], bend[i + 1]];
    const q = a.angle + (b.angle - a.angle) * (k - i);
    return put(x, a.y + (b.y - a.y) * (k - i) + Math.sin(q) * high, a.z + (b.z - a.z) * (k - i) + Math.cos(q) * high);
  };
  const wide = Math.max(0.1, Math.min(PAGE.w, place > 0 ? PAGE.w : 106 * pull + 2)); // the rest is still in the tube
  const slope = (s: number) => bend[Math.round((Math.min(PAGE.h, Math.max(0, s)) / PAGE.h) * n)].angle;
  const isOpen = (s: number) => slope(s) < 0.74;
  const firstBack = bend.findIndex((q) => q.angle > 0.86);
  const flatEnd = firstBack < 0 ? n : firstBack;
  const marks = range(flatEnd + 1).filter((i) => i % 4 === 0 || i === flatEnd || i > flatEnd - 8);
  const sheet = view.d([...marks.map((i) => point(i, 0)), ...[...marks].reverse().map((i) => point(i, wide))]);
  // from where it turns up steeply on: strip by strip, the ones further away first
  const strips = range(n - flatEnd).map((k) => {
    const i = flatEnd + k;
    const q = (bend[i].angle + bend[i + 1].angle) / 2;
    const normal: V = [0, Math.sin(q), Math.cos(q)]; // of the written side
    const isFront = view.sees(point(i, 50), normal);
    const facing = isFront ? normal : ([0, -normal[1], -normal[2]] as V);
    const lit = Math.max(0, facing[2] * 0.8 - facing[1] * 0.35);
    return { i, d: view.d([point(i, 0), point(i, wide), point(i + 1, wide), point(i + 1, 0)]), depth: view.depth(point(i, 50)), fill: blend(Math.min(1, 1.1 - lit), isFront ? CREAM : "#FFFDF6", isFront ? "#C9BE9F" : "#D3C8AE") };
  }).sort((a, b) => b.depth - a.depth);
  const isRolled = bend[n].angle > 7;
  // the roll seen from its end: its middle and radius
  const lastTurn = bend.slice(Math.max(flatEnd, 1));
  const [lows, highs] = [Math.min(...lastTurn.map((q) => q.y)), Math.max(...lastTurn.map((q) => q.y))];
  const reach = Math.max(...lastTurn.map((q) => q.z)) / 2;
  const core = [Math.min(highs - reach, lows + reach), reach];
  const rim = range(40).map((i) => { const q = (i / 40) * 2 * Math.PI; return put(0, core[0] + Math.cos(q) * reach, core[1] + Math.sin(q) * reach); });

  /* ---- what is written on it */
  const bar = (x: number, s: number, len: number) => (isOpen(s) ? view.d([on(x, s), on(x + len, s)], true) : "");
  const run = (points: Pt[]) => (isOpen(Math.max(...points.map((q) => q[1]))) ? view.d(points.map(([x, s]) => on(x, s)), true) : "");
  const words = (x: number, s: number, size: number, text: string, weight: number, fill: string = INK, font = "Barlow Condensed") => {
    if (!isOpen(s)) return null;
    const o = on(x, s);
    const [u, v] = [on(x + 1, s), on(x, s - 1)];
    return <g key={text} transform={view.lay(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]], [o[0] - v[0], o[1] - v[1], o[2] - v[2]])}><text textAnchor="middle" fontFamily={font} fontWeight={weight} fontSize={size} fill={fill}>{text}</text></g>;
  };
  // frame: two lines; the inner one steps back at the corners; it grows with the open part of the page
  const openTo = (() => { let s = 0; while (s < PAGE.h && isOpen(s + 1)) s++; return s; })();
  const edge = (k: number) => { const [l, r, top, low] = [k, PAGE.w - k, k, PAGE.h - k]; const end = Math.min(low, openTo); if (end <= top) return ""; const side = (x: number): Pt[] => range(13).map((i) => [x, top + ((end - top) * i) / 12]); const sides = [...side(l)].reverse(); const all = [...sides, ...side(r)].map(([x, s]) => on(x, s)); return view.d(all, end < low); };
  const corner = (x: number, s: number, dx: number, ds: number) => { if (!isOpen(s + 8 * ds) || !isOpen(s)) return ""; return `${view.d([on(x, s + 9 * ds), on(x + 3.4 * dx, s + 9 * ds), on(x + 3.4 * dx, s + 3.4 * ds), on(x + 9 * dx, s + 3.4 * ds), on(x + 9 * dx, s)], true)}`; };

  /* ---- ribbon, wafer, stamp */
  const ribbon = ribbonAt(t);
  const wafer = waferAt(t);
  const stamp = stampAt(t);
  const relief = reliefAt(t);
  const tail = (side: number) => {
    const dir = side < 0 ? 2.06 : 1.08;
    const down: Pt = [Math.cos(dir), Math.sin(dir)];
    const flat: Pt = [-down[1], down[0]];
    const LONG = 31;
    const at = (l: number, w: number): V => { const air = Math.min(1, ribbon.high / 9); return on(SEAL[0] + down[0] * l + flat[0] * w, SEAL[1] + down[1] * l + flat[1] * w, 0.5 + (side < 0 ? 0 : 0.3) + ribbon.high + air * 1.7 * Math.sin(l * 0.26 + ribbon.high * 0.35 + side) + 0.5 * Math.sin(l * 0.2)); };
    const shadow = (v: V): V => [v[0] + 0.8 + ribbon.high * 0.34, v[1] - 0.8, 0.5];
    const k = 8;
    const left = range(k + 1).map((i) => at(-3 + ((LONG + 3) * i) / k, -4.6));
    const right = range(k + 1).map((i) => at(-3 + ((LONG + 3) * i) / k, 4.6));
    const outline = view.d([...left, at(LONG - 5, 0), ...[...right].reverse()]);
    const band = (a: number, b: number) => view.d([at(a, -4.6), at(b, -4.6), at(b, 4.6), at(a, 4.6)]);
    return (
      <g key={side}>
        <path d={view.d([...left, at(LONG - 5, 0), ...[...right].reverse()].map(shadow))} fill={INK} opacity="0.2" />
        <path d={outline} fill={RED} {...line(2.2)} />
        <path d={band(10, 14)} fill={RED_D} opacity={0.8} />
        <path d={`${view.d(range(7).map((i) => at(4 + i * 3.4, -3)), true)} ${view.d(range(7).map((i) => at(4 + i * 3.4, 3)), true)}`} fill="none" {...line(0.7, "#F0888B")} />
      </g>
    );
  };
  const disc = (r: number, high = 0, teeth = 0): V[] => range(teeth ? teeth * 4 : 48).map((i) => { const q = (i / (teeth ? teeth * 4 : 48)) * 2 * Math.PI; const k = teeth ? (i % 4 < 2 ? r : r - 1) : r; return on(SEAL[0] + Math.cos(q) * k, SEAL[1] + Math.sin(q) * k, 0.9 + wafer.high + high); });
  const star = (r: number, dx = 0, ds = 0) => view.d(range(10).map((i) => { const q = (i / 10) * 2 * Math.PI - Math.PI / 2; const k = i % 2 ? r * 0.42 : r; return on(SEAL[0] + Math.cos(q) * k + dx, SEAL[1] + Math.sin(q) * k + ds, 0.9 + wafer.high); }));
  const arc = (r: number, a: number, b: number) => view.d(range(16).map((i) => { const q = a + ((b - a) * i) / 15; return on(SEAL[0] + Math.cos(q) * r, SEAL[1] + Math.sin(q) * r, 0.9 + wafer.high); }), true);
  const sealAt = on(SEAL[0], SEAL[1], 1);
  const foot = mixV(STAND, [sealAt[0], sealAt[1], sealAt[2]], stamp.over);
  foot[2] += Math.max(0, stamp.high) + Math.min(0, stamp.high);
  const gleam = gleamAt(t);

  /* ---- tube */
  const mouth = add(middle, way, -54 + 56 * pull);
  const tubeAt: V = [(1 - place) * mouth[0] - 58 * place, (1 - place) * mouth[1] + (HEAD_Y + 13) * place, TUBE_R];
  const inTube = (a: number, q: number, r = TUBE_R): V => add(add([tubeAt[0], tubeAt[1], tubeAt[2] + Math.sin(q) * r], way, a), aside, -Math.cos(q) * r); // `q` = 0 on our side, 90 degrees on top
  const facing = range(60).map((i) => [((i - 24) / 60) * 2 * Math.PI, ((i - 23) / 60) * 2 * Math.PI]).filter(([a, b]) => view.sees(inTube(30, (a + b) / 2), sub(inTube(30, (a + b) / 2), inTube(30, 0, 0))));
  const ringIn = (r: number) => range(48).map((i) => inTube(0, (i / 48) * 2 * Math.PI, r));
  const tube = (
    <>
      <path d={flatPath(hull([...ringIn(TUBE_R), ...range(24).map((i) => inTube(TUBE_L, (i / 24) * 2 * Math.PI))].map(view.p)))} fill={INK} {...line(4.6)} />
      <path d={view.d(ringIn(TUBE_R))} fill={TUBE.light} {...line(0.6)} />
      <path d={view.d(ringIn(TUBE_R - 1.7))} fill="#4A3520" {...line(0.6)} />
    </>
  );
  // the side of the tube that looks at us lies over what comes out of it
  const tubeSide = (
    <>
      {facing.map(([a, b], i) => { const tone = toneAt(sub(inTube(0, (a + b) / 2), inTube(0, 0, 0)).map((k) => k / TUBE_R) as V, TUBE); return <path key={i} d={view.d([inTube(0, a), inTube(TUBE_L - 4, a), inTube(TUBE_L - 4, b), inTube(0, b)])} fill={tone} {...line(0.5, tone)} />; })}
      <path d={view.d([...facing.map(([a]) => inTube(0, a)), inTube(0, facing[facing.length - 1][1])], true)} fill="none" {...line(1.2)} />
      <path d={range(7).map((i) => view.d(facing.filter((_, k) => k > 0 && k < facing.length - 1).map(([a]) => inTube(9 + i * 14 + a * 4, a)), true)).join(" ")} fill="none" {...line(0.9, TUBE.shade)} />
      <Turned3 view={view} foot={add(tubeAt, way, TUBE_L - 5)} axis={way} shape={[[0, TUBE_R + 0.9], [6.4, TUBE_R + 0.9]]} tones={CAP} outer={3.6} inner={1.2} />
    </>
  );
  const pad = roundedRect(148, 184, 7, 14).map(([x, y]): V => [-74 + x, 176 - y, 0]);
  const seam = roundedRect(142, 178, 5, 6).map(([x, y]): V => [-71 + x, 173 - y, 0]);
  const page = (
    <>
      {place > 0 && <path d={flatPath(hull([point(0, 0), point(0, PAGE.w), ...range(9).flatMap((k) => { const i = Math.round((n * (k + 1)) / 9); return [point(i, 0), point(i, PAGE.w)]; })].map((v) => view.p([v[0] + 2.4 + v[2] * 0.34, v[1] - 1.6, 0]))))} fill={INK} opacity="0.24" />}
      <path d={sheet} fill={CREAM} {...line(3)} />
      <path d={edge(5)} fill="none" {...line(1.7, GOLD_D)} />
      <path d={edge(7.4)} fill="none" {...line(0.7, GOLD_D)} />
      <path d={[corner(7.4, 7.4, 1, 1), corner(92.6, 7.4, -1, 1), corner(7.4, 133.6, 1, -1), corner(92.6, 133.6, -1, -1)].join(" ")} fill="none" {...line(1.1, GOLD_D)} />
      {isOpen(16) && <path d={view.d(range(36).map((i) => { const q = (i / 36) * 2 * Math.PI; return on(50 + Math.cos(q) * 4.6, 16.4 + Math.sin(q) * 4.6); }))} fill="none" {...line(1, BLUE_D)} />}
      {isOpen(16) && <path d={`${view.d([on(47, 14.6), on(50, 15.6), on(53, 14.6), on(53, 18), on(50, 19), on(47, 18)])} ${view.d([on(50, 15.6), on(50, 19)], true)}`} fill={PAPER} {...line(0.8, BLUE_D)} />}
      {words(50, 39, 19, "Urkunde", 700)}
      <path d={`${bar(30, 44, 14)} ${bar(56, 44, 14)}`} fill="none" {...line(0.9, GOLD_D)} />
      {isOpen(44) && <path d={view.d([on(50, 42.4), on(52, 44), on(50, 45.6), on(48, 44)])} fill={GOLD} {...line(0.6, GOLD_D)} />}
      <path d={[bar(24, 51, 52), bar(33, 55, 34)].join(" ")} fill="none" {...line(1, GREY)} />
      <path d={run(script(28, 66, 44, 2, 1.15))} fill="none" {...line(1.3, BLUE_D)} />
      <path d={bar(22, 69.4, 56)} fill="none" {...line(0.7)} />
      {words(50, 81.6, 9.6, "Bachelor of Science", 700, BLUE_D)}
      <path d={[bar(26, 87, 48), bar(35, 91, 30)].join(" ")} fill="none" {...line(1, GREY)} />
      <path d={`${bar(13, 122, 22)} ${bar(65, 122, 22)}`} fill="none" {...line(0.8)} />
      <path d={`${run(script(14, 119.6, 17, 5, 1.1))} ${run(script(67, 119.6, 18, 9, 1.1))}`} fill="none" {...line(1.2, BLUE_D)} />
      <path d={`${bar(16, 125.6, 14)} ${bar(68, 125.6, 14)}`} fill="none" {...line(0.8, GREY)} />
      {strips.map((q) => <path key={q.i} d={q.d} fill={INK} {...line(3)} />)}
      {strips.map((q) => <path key={q.i} d={q.d} fill={q.fill} {...line(0.7, q.fill)} />)}
      {isRolled && (
        <>
          {/* its end: dark inside, one and a half turns to be seen; the free edge of the paper along it */}
          <path d={view.d(rim)} fill="#EFE6CF" {...line(0.7)} />
          <path d={view.d(range(24).map((i) => { const [q, r] = [1.2 + i * 0.36, reach * (0.74 - i * 0.022)]; return put(0, core[0] + Math.cos(q) * r, core[1] + Math.sin(q) * r); }), true)} fill="none" {...line(0.55, "#7A6A45")} />
          {edgeAt(t) > 0 && <path d={view.d([put(0.6, core[0] - reach * 0.76, core[1] + reach * 0.66), put(wide - 0.6, core[0] - reach * 0.76, core[1] + reach * 0.66)], true)} fill="none" {...line(1.1, "#B9AB86")} opacity={edgeAt(t)} />}
        </>
      )}
      {strips.length > 0 && !isRolled && <path d={view.d([point(n, 0), point(n, wide)], true)} fill="none" {...line(1.4)} />}
    </>
  );
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* desk pad: leather with a seam, a little thick */}
      <path d={flatPath(hull([...pad, ...pad.map(([x, y]): V => [x, y, -8])].map(view.p)))} fill={PAD.shade} {...line(3.6)} />
      <path d={view.d(pad)} fill={PAD.fill} {...line(1.2)} />
      <path d={view.d(seam)} fill="none" {...line(1.1, "#6FB39B")} strokeDasharray="3.4 2.8" />

      <Cast view={view} points={[0, TUBE_L].flatMap((a) => range(12).map((i) => inTube(a, (i / 12) * 2 * Math.PI)))} opacity={0.28} />
      {tube}
      {place <= 0 && pull > 0.01 && page}
      {tubeSide}
      {place > 0 && page}

      {ribbon.grown > 0.02 && <g transform={grownFrom(view.p(on(SEAL[0], SEAL[1], 0.5 + ribbon.high)), ribbon.grown)}>{[-1, 1].map(tail)}</g>}
      {wafer.grown > 0.02 && (
        <g transform={grownFrom(view.p(on(SEAL[0], SEAL[1], 0.9 + wafer.high)), wafer.grown)}>
          <path d={view.d(disc(14.2, -wafer.high * 0.94, 30).map((v): V => [v[0] + 1 + wafer.high * 0.34, v[1] - 1, v[2]]))} fill={INK} opacity="0.26" />
          <path d={view.d(disc(14.2, 0, 30))} fill={GOLD} {...line(1.5)} />
          <path d={view.d(disc(11.6))} fill={GOLD} {...line(0.9, GOLD_D)} />
          <g opacity={relief}>
            <path d={arc(9.2, 2.4, 5.4)} fill="none" {...line(1.1, GOLD_L)} />
            <path d={arc(9.2, -0.75, 2.3)} fill="none" {...line(1.1, GOLD_D)} />
            <path d={star(6.6, 0.5, 0.6)} fill={GOLD_D} {...line(0.8, GOLD_D)} />
            <path d={star(6.6)} fill={GOLD_L} {...line(0.7, GOLD_D)} />
          </g>
          {gleam > -1 && gleam < 1 && <path d={view.d(gleamBand(gleam * 9.4, 2.4, 11.2).map(([x, s]) => on(SEAL[0] + x, SEAL[1] + s, 1)))} fill={PAPER} opacity={0.32 * (1 - gleam * gleam)} />}
        </g>
      )}

      {/* seal stamp: brass foot, turned handle */}
      <path d={view.d(ringOf([foot[0] + 2 + Math.max(0, stamp.high) * 0.34, foot[1] - 1, 0.1 + stamp.over * 1.2], [0, 0, 1], 11.4, 32))} fill={INK} opacity={0.3 / (1 + Math.max(0, stamp.high) * 0.04)} />
      <Turned3 view={view} foot={foot} shape={[[0, 10.4], [1, 11.2], [4.6, 11.2], [6.4, 8.6], [10, 5.6]]} tones={BRASS} outer={4.4} inner={1.3} crease={30} />
      <Turned3 view={view} foot={[foot[0], foot[1], foot[2] + 10]} shape={HANDLE} tones={WOOD} outer={4.4} inner={1} crease={60} />
      <Turned3 view={view} foot={[foot[0], foot[1], foot[2] + 10]} shape={[[0, 5.8], [1.8, 6.6]]} tones={BRASS} outer={0} inner={0.9} />
    </g>
  );
};
