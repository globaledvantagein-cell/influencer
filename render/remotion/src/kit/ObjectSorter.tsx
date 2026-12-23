import { Magnifier } from "./Magnifier";
import { type Draw, INK, PAPER, ease, minJerk, reach } from "./objectStyle";
import { BELTS, CAGE_AWAY, CHUTES, FEED_Y, FLOOR, FOOT, GATE_X, HALF, HERO, LOOP, MOUTH, type Pose, R0, RAIL, SCAN, SLOTS, SPEED, TRAYS, TRAY_Z, cageAt, chuteZ, handTime, lowerOf, mod, poseOf, rideFrames, trackAt, trayTilt, trayWay } from "./sorterMotion";

/**
 * A parcel sorter from above, on its own piece of floor. Parcels leave a tunnel, belts pull the parcels apart, a gate reads the label, a 45 degree belt hands each one
 * to a free tray; the tray tilts before its chute and the parcel slides off, flies on and lands in the cage with its
 * number. A magnifying glass follows the yellow parcel. Everything is placed in space and projected; motion in sorterMotion.ts.
 */
type V = [number, number, number];
const U = 1.06;
const P = (v: V): [number, number] => [109 + (v[0] - v[1]) * 0.866 * U, 114 + ((v[0] + v[1]) * 0.5 - v[2]) * U];
const f2 = (v: number) => v.toFixed(2);
const pts = (list: V[]) => list.map((v) => { const [a, b] = P(v); return `${f2(a)} ${f2(b)}`; }).join(" L");
const poly = (list: V[]) => `M${pts(list)} Z`;
const open = (list: V[]) => `M${pts(list)}`;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const VIEW: V = [1, 1, 1.2];
const RAD = Math.PI / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const DIGIT = ["#1F6FEB", "#2E9E5B", "#E5484D", "#F5B921"];
const STEEL = "#C3CBD6";
const STEEL_D = "#8E96A3";

/** Axes of a surface that runs along heading `h`, leans outward by `alpha` degrees, turned by `psi` on it. */
const axes = (h: number, alpha: number, psi = 0) => {
  const a = alpha * RAD;
  const along: V = [Math.cos(h), Math.sin(h), 0];
  const out: V = [Math.sin(h) * Math.cos(a), -Math.cos(h) * Math.cos(a), -Math.sin(a)];
  const up: V = [Math.sin(h) * Math.sin(a), -Math.cos(h) * Math.sin(a), Math.cos(a)];
  const [c, s] = [Math.cos(psi * RAD), Math.sin(psi * RAD)];
  return { e1: add([along[0] * c, along[1] * c, along[2] * c], out, s), e2: add([-along[0] * s, -along[1] * s, -along[2] * s], out, c), e3: up };
};
type Axes = ReturnType<typeof axes>;

/** A box standing on `base`: the top and the two sides that face us. */
const Box = ({ base, ax, w, d, h, top, a, b, sw = 1.1 }: { base: V; ax: Axes; w: number; d: number; h: number; top: string; a: string; b: string; sw?: number }) => {
  const c = (i: number, j: number, k: number): V => add(add(add(base, ax.e1, (i * w) / 2), ax.e2, (j * d) / 2), ax.e3, k * h);
  const s1 = dot(ax.e1, VIEW) >= 0 ? 1 : -1;
  const s2 = dot(ax.e2, VIEW) >= 0 ? 1 : -1;
  return <g stroke={INK} strokeWidth={sw} strokeLinejoin="round"><path d={poly([c(s1, -1, 0), c(s1, 1, 0), c(s1, 1, 1), c(s1, -1, 1)])} fill={a} /><path d={poly([c(-1, s2, 0), c(1, s2, 0), c(1, s2, 1), c(-1, s2, 1)])} fill={b} /><path d={poly([c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)])} fill={top} /></g>;
};

/** What a parcel looks like: size, three tones, and what is on it. */
const KINDS = [
  { w: 8, d: 6.6, h: 5, top: "#D9A066", a: "#B67D45", b: "#96622F", mark: "tape" },
  { w: 8.4, d: 6, h: 1.3, top: "#FFFFFF", a: "#DDE3EE", b: "#B9C2D2", mark: "flap" },
  { w: 10.6, d: 3.8, h: 3.4, top: "#9BD0B0", a: "#6FB08B", b: "#4E8C69", mark: "none" },
  { w: 7.2, d: 7.2, h: 6, top: "#FFD23F", a: "#F0AE12", b: "#C98A06", mark: "tape" },
  { w: 8.4, d: 6.4, h: 2.8, top: "#A8B8DA", a: "#8598C0", b: "#6679A3", mark: "bag" },
  { w: 6.6, d: 6.6, h: 4.6, top: "#FFF3DC", a: "#EAD6B0", b: "#CDB58A", mark: "bow" },
  { w: 7, d: 5.6, h: 3.8, top: "#E9B9A0", a: "#CF9478", b: "#AE7357", mark: "tape" },
];

const Parcel = ({ pose, kind, chute, lit }: { pose: Pose; kind: number; chute: number; lit?: boolean }) => {
  const k = KINDS[kind];
  const ax = axes(pose.h, pose.alpha, pose.psi);
  const base: V = [pose.x, pose.y, pose.z + pose.hop];
  const on = (i: number, j: number): V => add(add(add(base, ax.e1, i * k.w * 0.5), ax.e2, j * k.d * 0.5), ax.e3, k.h);
  const [lx, ly] = P(on(0.3, 0.26));
  return (
    <g>
      <Box base={base} ax={ax} w={k.w} d={k.d} h={k.h} top={k.top} a={k.a} b={k.b} />
      {k.mark === "tape" && <path d={open([on(-1, -0.08), on(1, -0.08)])} stroke="#F4E3C3" strokeWidth="1.5" opacity="0.9" />}
      {k.mark === "flap" && <path d={open([on(-1, -1), on(0, 0), on(1, -1)])} fill="none" stroke={INK} strokeWidth="0.6" />}
      {k.mark === "bag" && <path d={`${open([on(-0.7, -0.5), on(-0.2, 0.1), on(-0.6, 0.6)])} ${open([on(-1, 0.9), on(1, 0.9)])}`} fill="none" stroke="#5D6F99" strokeWidth="0.8" strokeLinejoin="round" />}
      {k.mark === "bow" && <path d={`${open([on(-1, 0), on(1, 0)])} ${open([on(0, -1), on(0, 1)])}`} stroke="#E5484D" strokeWidth="1.5" />}
      {/* label with bars and the colour of its chute */}
      <path d={poly([on(-0.1, -0.2), on(0.72, -0.2), on(0.72, 0.74), on(-0.1, 0.74)])} fill={PAPER} stroke={INK} strokeWidth="0.5" />
      <path d={`${open([on(0, 0), on(0, 0.56)])} ${open([on(0.08, 0), on(0.08, 0.56)])} ${open([on(0.18, 0), on(0.18, 0.56)])}`} stroke={INK} strokeWidth="0.45" />
      <circle cx={f2(lx)} cy={f2(ly)} r="1.5" fill={DIGIT[chute - 1]} stroke={INK} strokeWidth="0.45" />
      {lit && <path d={`${open([on(-1, -0.5), on(1, -0.5)])} ${open([on(-1, 0.1), on(1, 0.1)])} ${open([on(-1, 0.7), on(1, 0.7)])}`} stroke="#FF5A5F" strokeWidth="0.7" opacity="0.9" />}
    </g>
  );
};

/* ---------------------------------------------------------------- things that never move */
const ring = (off: number, z: number) => range(97).map((i): V => { const p = trackAt((i / 96) * RAIL); return [p.x + Math.sin(p.h) * off, p.y - Math.cos(p.h) * off, z]; });
const RAIL_TOP = `${poly(ring(3.2, 7))} ${poly(ring(-3.2, 7))}`;
const RAIL_LOW = `${poly(ring(3.2, 4.6))} ${poly(ring(-3.2, 4.6))}`;
const CHAIN = poly(ring(0, 7.1));
const GUARD = poly(ring(13.5, FLOOR));
const LEGS = range(12).map((i) => { const p = trackAt(i * 24 + 6); return open([[p.x, p.y, 5], [p.x, p.y, FLOOR]]); }).join(" ");
/** The floor: the smallest shape round feed line, rail and cages; a thick round line gives it soft corners. */
const ISLAND = (() => {
  const spots: V[] = [[-128, FEED_Y - 6, FLOOR], [-128, FEED_Y + 10, FLOOR], [-43, FOOT + R0 + 21, FLOOR], [43, FOOT + R0 + 21, FLOOR], ...ring(15, FLOOR).filter((_, i) => i % 6 === 0)];
  const list = spots.map(P).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (all: [number, number][]) => all.reduce<[number, number][]>((h, c) => { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; h.pop(); } return [...h, c]; }, []);
  const hull = [...side(list).slice(0, -1), ...side([...list].reverse()).slice(0, -1)];
  const cut = (a: [number, number], b: [number, number]) => { const k = Math.min(0.5, 17 / Math.hypot(b[0] - a[0], b[1] - a[1])); return `${f2(a[0] + (b[0] - a[0]) * k)} ${f2(a[1] + (b[1] - a[1]) * k)}`; }; // the curve begins this far from a corner
  return `${hull.map((c, i) => { const [a, b] = [hull[(i + hull.length - 1) % hull.length], hull[(i + 1) % hull.length]]; return `${i ? "L" : "M"}${cut(c, a)} Q${f2(c[0])} ${f2(c[1])} ${cut(c, b)}`; }).join(" ")} Z`;
})();
const TILES = `${range(10).map((i) => open([[-190 + i * 40, -170, FLOOR], [-190 + i * 40, 190, FLOOR]])).join(" ")} ${range(10).map((i) => open([[-190, -170 + i * 40, FLOOR], [190, -170 + i * 40, FLOOR]])).join(" ")}`;
const MERGE: V[] = [[-10 - 4.4, FEED_Y + 4.4, TRAY_Z], [-10 + 4.4, FEED_Y - 4.4, TRAY_Z], [11 + 4.4, -R0 - 4.4, TRAY_Z], [11 - 4.4, -R0 + 4.4, TRAY_Z]];
const down = (list: V[], by: number) => list.map((v): V => [v[0], v[1], v[2] - by]);

const Static = (
  <g>
    <g strokeLinejoin="round"><path d={ISLAND} transform="translate(0 4.5)" fill="#8E9AAE" stroke={INK} strokeWidth="13" /><path d={ISLAND} transform="translate(0 4.5)" fill="#8E9AAE" stroke="#8E9AAE" strokeWidth="8" /><path d={ISLAND} stroke={INK} strokeWidth="13" /><path d={ISLAND} fill="#E3E9F2" stroke="#E3E9F2" strokeWidth="8" /></g>
    <clipPath id="sorter-floor"><path d={ISLAND} /></clipPath><path d={TILES} stroke="#C9D3E2" strokeWidth="1" clipPath="url(#sorter-floor)" />
    <path d={GUARD} fill="none" stroke="#F5B921" strokeWidth="2" strokeDasharray="7 3" />
    {/* legs of the feed line and of the rail */}
    <path d={`${[-118, -96, -70, -42, -16].map((x) => `${open([[x, FEED_Y + 5, 8], [x, FEED_Y + 5, FLOOR]])} ${open([[x, FEED_Y - 5, 8], [x, FEED_Y - 5, FLOOR]])}`).join(" ")} ${LEGS}`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><path d={LEGS} stroke={STEEL_D} strokeWidth="1.1" />
  </g>
);

/** The tunnel the parcels come out of, at the start of the feed line; its open end looks to us. */
const [IN0, IN1] = [-129, -108];
const exit = (y0: number, y1: number, z0: number, z1: number, x = IN1): V[] => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];
const [Y0, Y1, Z1] = [FEED_Y - 10, FEED_Y + 10, TRAY_Z + 15];
const EXIT_CLIP = (() => { const [a, b] = [exit(FEED_Y - 7.6, FEED_Y + 7.6, TRAY_Z - 3, TRAY_Z + 11.6), exit(FEED_Y - 7.6, FEED_Y + 7.6, TRAY_Z - 3, TRAY_Z + 11.6, IN1 + 40)]; return poly([a[1], b[1], b[0], b[3], a[3], a[2]]); })(); // only what has come through the opening
const Tunnel = (
  <g {...line} strokeWidth="1.5">
    <path d={poly([[IN0, Y1, TRAY_Z - 4], [IN1, Y1, TRAY_Z - 4], [IN1, Y1, Z1], [IN0, Y1, Z1]])} fill="#1F6FEB" /><path d={poly([[IN0, Y0, Z1], [IN1, Y0, Z1], [IN1, Y1, Z1], [IN0, Y1, Z1]])} fill="#6FA3F7" /><path d={poly(exit(Y0, Y1, TRAY_Z - 4, Z1))} fill="#1554C0" />
    <path d={poly(exit(FEED_Y - 7.6, FEED_Y + 7.6, TRAY_Z, TRAY_Z + 11.6))} fill="#14181F" /><path d={open([[IN0 + 3, Y1, TRAY_Z + 5], [IN1 - 3, Y1, TRAY_Z + 5]])} stroke="#F5B921" strokeWidth="2.4" /><path d={open([[IN1 - 9, FEED_Y - 4, Z1], [IN1 - 4, FEED_Y, Z1], [IN1 - 9, FEED_Y + 4, Z1]])} stroke={PAPER} strokeWidth="2" fill="none" /><path d={open([[IN0 + 5, FEED_Y, Z1], [IN1 - 5, FEED_Y, Z1]])} stroke={PAPER} strokeWidth="2" />
  </g>
);
const STRIPS = range(5).map((i) => open([[IN1, FEED_Y - 6 + i * 3, TRAY_Z + 11.2], [IN1, FEED_Y - 6 + i * 3, TRAY_Z + 7.6]])).join(" ");

const Chute = ({ c, lit, flap }: { c: number; lit: number; flap: number }) => {
  const x = CHUTES[c];
  const at = (dx: number, eta: number, up = 0): V => [x + dx, R0 + eta, chuteZ(eta) + up];
  return (
    <g>
      <path d={open([[x - 8.6, R0 + FOOT - 3, chuteZ(FOOT - 3)], [x - 8.6, R0 + FOOT - 3, FLOOR]])} stroke={INK} strokeWidth="2.4" />
      <path d={poly([at(-8.6, MOUTH), at(8.6, MOUTH), at(8.6, FOOT), at(-8.6, FOOT)])} fill={STEEL} {...line} strokeWidth="1.5" />
      <path d={`${open([at(-4, MOUTH + 2), at(-4, FOOT - 2)])} ${open([at(2, MOUTH + 2), at(2, FOOT - 2)])}`} stroke={PAPER} strokeWidth="1.1" opacity="0.75" />
      <path d={poly([at(-8.6, MOUTH), at(-8.6, FOOT), at(-8.6, FOOT, 3.6), at(-8.6, MOUTH, 3.6)])} fill={STEEL_D} {...line} strokeWidth="1.3" />
      {/* post with the number and its lamp */}
      <path d={open([at(-8.6, MOUTH, 3.6), at(-8.6, MOUTH, 15)])} stroke={INK} strokeWidth="2.2" />
      {(() => { const [sx, sy] = P(at(-8.6, MOUTH, 19)); return <g><circle cx={f2(sx)} cy={f2(sy)} r={f2(5 + lit * 1.6)} fill={DIGIT[c]} opacity={f2(lit * 0.4)} /><circle cx={f2(sx)} cy={f2(sy)} r="4.4" fill={DIGIT[c]} {...line} strokeWidth="1.4" /><text x={f2(sx)} y={f2(sy + 2.2)} textAnchor="middle" fontSize="6.4" fontWeight="900" fontFamily="Arial, sans-serif" fill={c === 3 ? INK : PAPER} stroke="none">{c + 1}</text></g>; })()}
      {/* rubber flaps at the mouth */}
      <path d={open([at(-8.6, MOUTH, 9), at(8.6, MOUTH, 9)])} stroke={INK} strokeWidth="1.8" />
      {range(5).map((i) => { const dx = -7 + i * 3.5; const sway = flap * Math.sin(i * 1.3 + flap * 9) * 2.4; return <path key={i} d={open([at(dx, MOUTH, 9), [x + dx, R0 + MOUTH + 1.2 + sway, chuteZ(MOUTH) + 5.2 + Math.abs(sway) * 0.3]])} stroke="#3A4152" strokeWidth="2.3" strokeLinecap="butt" />; })}
    </g>
  );
};
const ChuteFront = ({ c }: { c: number }) => { const x = CHUTES[c]; const at = (eta: number, up = 0): V => [x + 8.6, R0 + eta, chuteZ(eta) + up]; return <g><path d={poly([at(MOUTH), at(FOOT), at(FOOT, 3.6), at(MOUTH, 3.6)])} fill={STEEL} fillOpacity="0.78" {...line} strokeWidth="1.3" /><path d={open([at(FOOT - 3), [x + 8.6, R0 + FOOT - 3, FLOOR]])} stroke={INK} strokeWidth="2.4" /></g>; };

const Cage = ({ c, off, isFront }: { c: number; off: number; isFront: boolean }) => {
  const x = CHUTES[c];
  const at = (dx: number, eta: number, z: number): V => [x + dx, R0 + eta + off, z];
  const [x0, x1, y0, y1, top] = [-7.8, 7.8, 30.4, 45.6, 5];
  if (!isFront) return (
    <g>
      <path d={poly([at(x0, y0, FLOOR), at(x1, y0, FLOOR), at(x1, y1, FLOOR), at(x0, y1, FLOOR)])} fill="#AEB6C2" {...line} strokeWidth="1.3" />
      <path d={`${range(5).map((i) => open([at(x0, y0 + i * 3.8, FLOOR), at(x0, y0 + i * 3.8, top)])).join(" ")} ${range(4).map((i) => open([at(x0, y0, FLOOR + 3 + i * 4), at(x0, y1, FLOOR + 3 + i * 4)])).join(" ")}`} stroke="#59627A" strokeWidth="0.8" />
    </g>
  );
  return (
    <g fill="none">
      <path d={`${range(5).map((i) => open([at(x0 + i * 3.9, y1, FLOOR), at(x0 + i * 3.9, y1, top)])).join(" ")} ${range(4).map((i) => open([at(x0, y1, FLOOR + 3 + i * 4), at(x1, y1, FLOOR + 3 + i * 4)])).join(" ")} ${range(5).map((i) => open([at(x1, y0 + i * 3.8, FLOOR), at(x1, y0 + i * 3.8, top)])).join(" ")} ${range(4).map((i) => open([at(x1, y0, FLOOR + 3 + i * 4), at(x1, y1, FLOOR + 3 + i * 4)])).join(" ")}`} stroke="#59627A" strokeWidth="0.75" opacity="0.8" />
      <path d={`${open([at(x0, y0, top), at(x0, y1, top), at(x1, y1, top), at(x1, y0, top)])} ${open([at(x0, y1, top), at(x0, y1, FLOOR)])} ${open([at(x1, y1, top), at(x1, y1, FLOOR)])} ${open([at(x1, y0, top), at(x1, y0, FLOOR)])} ${open([at(x0, y1, FLOOR), at(x1, y1, FLOOR), at(x1, y0, FLOOR)])}`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {[[x0 + 1.5, y1], [x1, y1 - 1], [x1, y0 + 1.5]].map(([dx, eta], i) => { const [sx, sy] = P(at(dx, eta, FLOOR - 1.2)); return <circle key={i} cx={f2(sx)} cy={f2(sy)} r="1.6" fill={INK} />; })}
    </g>
  );
};

const SIZE = 0.93;
const GLASS = 2.1; // the glass shows the parcel this much larger than the hall

export const SorterObject: Draw = ({ t }) => {
  const s = mod(Math.max(0, t), LOOP);
  // --- every parcel that is somewhere in the hall
  const parcels = SLOTS.flatMap((slot, j) => range(5).map((n) => { const under = lowerOf(j); const pose = poseOf(j, s - handTime(j) - LOOP * (n - 1), s, under < 0 ? 0 : KINDS[SLOTS[under].kind].h); return pose ? { j, n, pose, slot } : null; })).filter((p) => p !== null);
  const hero = poseOf(HERO, s - handTime(HERO), s, 0) ?? poseOf(HERO, s - handTime(HERO) + LOOP, s, 0)!;
  const follow = reach(s, [6, 44, 322, 352], [0, 1, 1, 0]);
  const [hx, hy] = P([hero.x, hero.y, hero.z + 3]);
  const [lx, ly] = [Math.min(157, Math.max(42, 100 + (hx - 103) * SIZE)), Math.min(138, Math.max(42, 100 + (hy - 95.5) * SIZE))];
  const depth = (p: { x: number; y: number }) => p.x + p.y;

  // --- trays and what rides on them, back to front
  const trays = range(TRAYS).map((i) => { const way = trayWay(i, s); const p = trackAt(way); const near = CHUTES.map((x, c) => ({ c, f: (way - (144 + HALF - x - 12.8)) / SPEED })).find((q) => q.f >= 0 && q.f < 42); const tips = near ? parcels.some((q) => q.slot.chute === near.c + 1 && (q.pose.stage === "tilt" || q.pose.stage === "chute" || q.pose.stage === "cage") && Math.abs(mod(s - handTime(q.j) - rideFrames(q.slot.chute) - near.f + 180, LOOP) - 180) < 0.01) : false; return { i, p, alpha: tips && near ? trayTilt(near.f) : 0 }; });
  const layer: { key: number; node: React.ReactNode }[] = [];
  trays.forEach(({ i, p, alpha }) => {
    const ax = axes(p.h, alpha);
    const pivot: V = [p.x, p.y, TRAY_Z];
    const walls = [-1, 1].map((k) => add(add(pivot, ax.e1, k * 6), ax.e3, 1.3)).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    const wall = (base: V, key: string) => <Box key={key} base={base} ax={ax} w={1} d={16} h={2.3} top="#7FA6F2" a="#1B4FB8" b="#2A62D0" sw={0.9} />;
    layer.push({ key: depth(p), node: <g key={`t${i}`}><Box base={[p.x, p.y, 7.2]} ax={axes(p.h, 0)} w={6} d={5} h={2.6} top="#59627A" a="#3A4152" b="#23262C" sw={0.9} /><Box base={pivot} ax={ax} w={13} d={16} h={1.3} top="#3D7BEA" a="#1B4FB8" b="#2A62D0" />{wall(walls[0], "far")}</g> });
    layer.push({ key: depth(p) + 0.02, node: <g key={`w${i}`}>{wall(walls[1], "near")}</g> });
  });
  parcels.filter((q) => q.pose.stage === "ride" || q.pose.stage === "tilt").forEach((q) => layer.push({ key: depth(q.pose) + 0.01, node: <Parcel key={`p${q.j}${q.n}`} pose={q.pose} kind={q.slot.kind} chute={q.slot.chute} /> }));
  layer.sort((a, b) => a.key - b.key);

  const scanned = SLOTS.map((slot, j) => ({ slot, age: mod(s - handTime(j) + SCAN, LOOP) })).filter((q) => q.slot.chute).sort((a, b) => a.age - b.age)[0];
  const feedParcels = parcels.filter((q) => q.pose.stage === "feed").sort((a, b) => depth(a.pose) - depth(b.pose));
  const [gx, gy] = P([GATE_X, FEED_Y, 31]);
  const hall = (
        <g>
          <clipPath id="sorter-exit"><path d={EXIT_CLIP} /></clipPath>
          {Static}
          {/* feed line: three belts, each faster, then the belt that hands over at 45 degrees */}
          {BELTS.map((b, i) => { const [x0, x1] = [b.from + 0.6, b.to - 0.6]; const top: V[] = [[x0, FEED_Y - 7, TRAY_Z], [x1, FEED_Y - 7, TRAY_Z], [x1, FEED_Y + 7, TRAY_Z], [x0, FEED_Y + 7, TRAY_Z]]; return <g key={i}><path d={poly([top[3], top[2], ...down([top[2], top[3]], 2.6)])} fill="#59627A" {...line} strokeWidth="1.2" /><path d={poly([top[1], top[2], ...down([top[2], top[1]], 2.6)])} fill="#3A4152" {...line} strokeWidth="1.2" /><path d={poly(top)} fill={["#4A5266", "#525B70", "#5B647A"][i]} {...line} strokeWidth="1.3" /><path d={range(Math.ceil((x1 - x0) / 7)).map((k) => { const x = x0 + mod(k * 7 + s * b.speed, x1 - x0); return open([[x, FEED_Y - 6.4, TRAY_Z], [x, FEED_Y + 6.4, TRAY_Z]]); }).join(" ")} stroke="#7C879C" strokeWidth="0.8" /><path d={`${open([[x0, FEED_Y - 7, TRAY_Z + 1.6], [x1, FEED_Y - 7, TRAY_Z + 1.6]])}`} stroke={INK} strokeWidth="2.2" /><path d={`${open([[x0, FEED_Y - 7, TRAY_Z + 1.6], [x1, FEED_Y - 7, TRAY_Z + 1.6]])}`} stroke="#2FA3A3" strokeWidth="1" /></g>; })}
          <path d={poly([MERGE[3], MERGE[2], ...down([MERGE[2], MERGE[3]], 2.6)])} fill="#3A4152" {...line} strokeWidth="1.2" /><path d={poly(MERGE)} fill="#5B647A" {...line} strokeWidth="1.3" /><path d={range(5).map((k) => { const q = mod(k * 6 + s * SPEED * Math.SQRT2, 29.7) / Math.SQRT2; return open([[-10 + q - 4, FEED_Y + q + 4, TRAY_Z], [-10 + q + 4, FEED_Y + q - 4, TRAY_Z]]); }).join(" ")} stroke="#7C879C" strokeWidth="0.8" />
          {/* gate: far post, parcels, near post with the beam and its screen */}
          <path d={open([[GATE_X, FEED_Y - 9, TRAY_Z - 2], [GATE_X, FEED_Y - 9, 28]])} stroke={INK} strokeWidth="3.2" /><path d={open([[GATE_X, FEED_Y - 9, TRAY_Z - 2], [GATE_X, FEED_Y - 9, 28]])} stroke="#F5B921" strokeWidth="1.5" />
          <path d={open([[GATE_X, FEED_Y - 7, TRAY_Z + 0.1], [GATE_X, FEED_Y + 7, TRAY_Z + 0.1]])} stroke="#FF5A5F" strokeWidth="0.9" opacity="0.85" />
          {Tunnel}{feedParcels.filter((q) => q.pose.x > IN1 - 6).map((q) => { const isNew = q.pose.x < IN1 + 14; return <g key={`f${q.j}${q.n}`} clipPath={isNew ? "url(#sorter-exit)" : undefined}><Parcel pose={q.pose} kind={q.slot.kind} chute={q.slot.chute} lit={Math.abs(q.pose.x - GATE_X) < 4.6} /></g>; })}<path d={STRIPS} stroke="#3A4152" strokeWidth="2.2" />
          <path d={open([[GATE_X, FEED_Y + 9, TRAY_Z - 2], [GATE_X, FEED_Y + 9, 28], [GATE_X, FEED_Y - 9, 28]])} fill="none" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" /><path d={open([[GATE_X, FEED_Y + 9, TRAY_Z - 2], [GATE_X, FEED_Y + 9, 28], [GATE_X, FEED_Y - 9, 28]])} fill="none" stroke="#F5B921" strokeWidth="1.5" strokeLinejoin="round" />
          {[-5, 0, 5].map((dy) => { const [x, y] = P([GATE_X, FEED_Y + dy, 27]); return <path key={dy} d={`M${f2(x - 1.4)} ${f2(y)} h2.8 l-0.8 2 h-1.2 Z`} fill="#23262C" stroke={INK} strokeWidth="0.5" />; })}
          <g transform={`translate(${f2(gx)} ${f2(gy)})`}><rect x="-8.6" y="-6.4" width="17.2" height="10.4" rx="1.6" fill="#1B2338" {...line} strokeWidth="1.3" /><path d="M-6.6 -4 v5.6 M-5.4 -4 v5.6 M-3.6 -4 v5.6 M-2.6 -4 v5.6 M-0.8 -4 v5.6" stroke="#DDE3EE" strokeWidth="0.75" /><circle cx="4.2" cy="-1.2" r={f2(2.9 * ease(scanned.age, 0, 6))} fill={DIGIT[scanned.slot.chute - 1]} /><path d="M2.8 -1.2 l1 1.2 l2 -2.4" fill="none" stroke={scanned.slot.chute === 4 ? INK : PAPER} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" opacity={f2(ease(scanned.age, 4, 9))} /></g>

          {/* the oval rail with its chain */}
          <path d={RAIL_LOW} fillRule="evenodd" fill="#59627A" {...line} strokeWidth="1.3" /><path d={RAIL_TOP} fillRule="evenodd" fill={STEEL_D} {...line} strokeWidth="1.3" /><path d={CHAIN} fill="none" stroke="#23262C" strokeWidth="1.5" strokeDasharray="2.2 1.6" strokeDashoffset={f2(-mod(s * SPEED * U * 0.87, 3.8))} />
          {/* light barrier where the parcels arrive */}
          {[[11, -R0 - 11], [11, -R0 + 10]].map(([x, y], i) => { const [sx, sy] = P([x, y, 14]); return <g key={i}><path d={open([[x, y, FLOOR], [x, y, 14]])} stroke={INK} strokeWidth="2" /><circle cx={f2(sx)} cy={f2(sy)} r="1.5" fill="#2E9E5B" stroke={INK} strokeWidth="0.7" /></g>; })}
          {layer.map((q) => q.node)}

          {/* chutes and cages */}
          {CHUTES.map((_, c) => { const active = parcels.filter((q) => q.slot.chute === c + 1 && (q.pose.stage === "tilt" || q.pose.stage === "chute")); const inChute = parcels.filter((q) => q.slot.chute === c + 1 && q.pose.stage === "chute"); const stored = parcels.filter((q) => q.slot.chute === c + 1 && q.pose.stage === "cage").sort((a, b) => a.pose.z - b.pose.z || depth(a.pose) - depth(b.pose)); const off = cageAt(c + 1, s); const passed = inChute.length ? 1 : Math.max(0, 1 - Math.min(...stored.map((q) => mod(s - handTime(q.j) - rideFrames(c + 1), LOOP) - 36).filter((v) => v >= 0).concat(99)) / 22); return (
            <g key={c}>
              <Chute c={c} lit={active.length ? 1 : 0} flap={passed} />
              {inChute.map((q) => <Parcel key={`c${q.j}${q.n}`} pose={q.pose} kind={q.slot.kind} chute={q.slot.chute} />)}
              <ChuteFront c={c} />
              <g opacity={f2(1 - Math.max(0, off / CAGE_AWAY - 0.3) / 0.7)}><Cage c={c} off={off} isFront={false} />{stored.map((q) => <Parcel key={`s${q.j}${q.n}`} pose={q.pose} kind={q.slot.kind} chute={q.slot.chute} />)}<Cage c={c} off={off} isFront /></g>
            </g>
          ); })}
        </g>
  );
  return (
    <g opacity={ease(t, 0, 5)}>
      <g transform={`translate(${f2(100 - 103 * SIZE)} ${f2(100 - 95.5 * SIZE)}) scale(${SIZE})`}>{hall}</g>
      <Magnifier id="sorter-lens" x={lx} y={ly} r={29} shown={follow} handle={60 + 60 * minJerk(Math.min(1, Math.max(0, (hx - 128) / 40)))} fill="#E3E9F2"><g transform={`translate(${f2(lx - hx * GLASS)} ${f2(ly - hy * GLASS)}) scale(${GLASS})`}>{hall}</g></Magnifier>
    </g>
  );
};
