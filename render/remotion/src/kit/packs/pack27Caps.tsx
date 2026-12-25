import React, { useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { hump, soft } from "./packTiming";
import { crowdOf, driftAt, type Flying, LIES, overEdge, placerOf, ringFar, ringOf, storyOf, sweepAt, tasselAt } from "./pack27Flight";
import { clamp01, ellipse, n1, open, type P, pageOf, poly, type V } from "./pack27Tools";
import { blend } from "./softMotion";

/**
 * capsInTheAir: a crowd of graduation caps is thrown up, time nearly stops at the top and the camera walks round them. The
 * lower page is a round square in front of a university, drawn in true perspective, so it turns too. Flight: pack27Flight.ts.
 */
type Eye = { x: number; horizon: number; far: number; yaw: number };
/** Screen place of a point, how large things are there, and its depth. */
const lensOf = ({ x, horizon, far, yaw }: Eye) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return ([px, py, pz]: V): [number, number, number, number] => {
    const [qx, qz] = [px * c + pz * s, -px * s + pz * c];
    const k = far / Math.max(far * 0.12, far - qz);
    return [x + qx * k, horizon + (py - horizon) * k, k, qz];
  };
};
const see = (eye: Eye, v: V) => lensOf(eye)(v);
const NAVY = ["#2B3A60", "#182340", "#5267A0"] as const;
const BLUE = ["#1F6FEB", "#154FAF", "#6FA3F7"] as const;
const TONES = [NAVY, BLUE, NAVY, BLUE, ["#C8323A", "#8E1C24", "#EE7F80"]] as const;
const CORDS = [["#FFC53D", "#C98A12"], ["#FFC53D", "#C98A12"], ["#FFF3D6", "#CDB98A"]] as const;

/** The outline round a set of points. */
const hull = (points: P[]): P[] => {
  const list = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: P[]) => {
    const out: P[] = [];
    for (const p of from) {
      while (out.length > 1) { const [a, b] = [out[out.length - 2], out[out.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; out.pop(); }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(list), ...half(list.reverse())];
};
const RING = range(20).map((i): P => [Math.cos((i / 20) * Math.PI * 2), Math.sin((i / 20) * Math.PI * 2)]);
const BOARD = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const;

type ViewProps = Flying & { i: number; t: number; story: number; eye: Eye };
/** One cap in space: board with its button and cord, the head part below it, the tassel. */
const CapView: React.FC<ViewProps> = ({ cap, i, t, story, eye, tassel }) => {
  const pose = cap.pose(story);
  const [lens, placed] = [lensOf(eye), placerOf(pose, cap.size)];
  const spot = (v: V) => lens(placed(v));
  const flat = (v: V): P => { const [x, y] = spot(v); return [x, y]; };
  const [cx, cy, k, depth] = spot([0, 0.1, 0]);
  const s = cap.size * k;
  if (cx < -s || cx > eye.x * 2 + s || cy > 2300) return null;
  const [main, dark, light] = TONES[cap.tone];
  const [gold, shade] = CORDS[cap.cord];
  const corners = BOARD.map(([x, z]) => flat([x, 0, z]));
  const under = BOARD.map(([x, z]) => flat([x, 0.045, z]));
  const area = corners.reduce((sum, [x, y], j) => { const [u, v] = corners[(j + 1) % 4]; return sum + x * v - u * y; }, 0);
  const isTop = area > 0; // we look at the upper side
  const tilt = clamp01(Math.abs(area) / (2 * s * s)); // 1 = flat towards us
  const w = Math.max(1.6, 4.6 * Math.min(1.15, s / 130));
  const circleOf = (r: number, y: number) => RING.map(([c, q]) => flat([c * r, y, q * r]));
  const lower = circleOf(0.365, 0.27);
  const knots = tasselAt(tassel, story, t, i, cap.size).map(lens);
  const cord = open([flat([0, -0.03, 0]), flat([0.25, -0.02, 0.08 * cap.side]), flat(overEdge(cap.side)), ...knots.slice(1, 4).map(([x, y]): P => [x, y])]);
  // the tuft: a knot of the cord, then a skirt of threads
  const [a, b] = [knots[3], knots[5]];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy) || 1;
  const [ux, uy, f] = [dx / long, dy / long, s * 0.055];
  const end = Math.max(long, s * 0.12);
  const at = (along: number, side: number): P => [a[0] + ux * along - uy * side, a[1] + uy * along + ux * side];
  const tuft = poly([at(0, f * 0.7), at(end, f * 1.6), at(end + f * 0.5, 0), at(end, -f * 1.6), at(0, -f * 0.7)]);
  const hairs = [-0.7, 0, 0.7].map((q) => open([at(0, f * q * 0.6), at(end, f * q * 1.3)])).join("");
  const [bx, by] = flat([0, -0.03, 0]);
  const Head = (
    <g>
      <path d={poly(hull([...circleOf(0.345, 0.045), ...lower]))} fill={dark} stroke={INK} strokeWidth={n1(w)} />
      {isTop ? <path d={open(circleOf(0.36, 0.215).slice(0, 11))} fill="none" stroke={light} strokeWidth={n1(w * 0.6)} opacity="0.55" /> : <><path d={poly(lower)} fill={blend(main, light, 0.35)} stroke={INK} strokeWidth={n1(w * 0.7)} /><path d={poly(circleOf(0.315, 0.262))} fill="#0F172B" stroke={INK} strokeWidth={n1(w * 0.5)} /></>}
    </g>
  );
  const Board = (
    <g>
      <path d={poly(hull([...corners, ...under]))} fill={dark} stroke={INK} strokeWidth={n1(w)} />
      <path d={poly(isTop ? corners : under)} fill={isTop ? blend(main, light, 0.05 + 0.4 * tilt) : blend(main, dark, 0.7)} stroke={INK} strokeWidth={n1(w * 0.5)} />
      {isTop && <><path d={poly([flat([-0.42, 0, -0.42]), flat([-0.06, 0, -0.42]), flat([-0.42, 0, -0.06])])} fill={light} opacity="0.75" /><path d={poly([flat([0.5, 0, -0.1]), flat([0.5, 0, 0.5]), flat([-0.1, 0, 0.5])])} fill={dark} opacity="0.4" /></>}
    </g>
  );
  const Tassel = (
    <g>
      <path d={cord} fill="none" stroke={INK} strokeWidth={n1(w * 1.55)} /><path d={cord} fill="none" stroke={gold} strokeWidth={n1(w * 0.75)} />
      <path d={tuft} fill={gold} stroke={INK} strokeWidth={n1(w * 0.8)} /><path d={hairs} stroke={shade} strokeWidth={n1(w * 0.4)} fill="none" />
      <path d={ellipse(a[0], a[1], f * 1.05)} fill={gold} stroke={INK} strokeWidth={n1(w * 0.7)} />
      {isTop && <path d={ellipse(bx, by, s * 0.045, s * 0.045 * mix(0.55, 1, tilt))} fill={gold} stroke={INK} strokeWidth={n1(w * 0.7)} />}
    </g>
  );
  const isTasselFront = isTop || knots[4][3] > depth;
  return <g>{!isTasselFront && Tassel}{isTop ? Head : Board}{isTop ? Board : Head}{isTasselFront && Tassel}</g>;
};

/* ------------------------------------------------------------------ the square */
const TREES = range(26).map((i) => ({ what: "tree" as const, i, a: (i / 26) * Math.PI * 2 + 0.05 * pick(i, "ta"), r: mix(2300, 2700, pick(i, "tr")), size: mix(0.8, 1.25, pick(i, "ts")), kind: i % 3 }));
const HOUSES = [-1.55, 0.1, 1.65, 3.2].map((a, i) => ({ what: "house" as const, i, a, r: 2900, size: 1, kind: i % 2 }));
const LAMPS = range(9).map((i) => ({ what: "lamp" as const, i, a: (i / 9) * Math.PI * 2 + 0.34, r: 1180, size: 1, kind: 0 }));
const crownOf = (n: number) => [[0, 0, 60], [-44, 26, 42], [44, 26, 44], [-22, -28, 40], [26, -24, 42], [0, 34, 46]].map(([x, y, q]) => ellipse(x * (1 + n * 0.08), y - 172 + n * 8, q)).join("");
const CROWNS = [crownOf(0), crownOf(1), "M0 -268C34 -220 46 -150 40 -108C30 -84 -30 -84 -40 -108C-46 -150 -34 -220 0 -268Z"];
const TUFTS = range(34).map((i): P => [pick(i, "ga") * 6.28, mix(1080, 1900, pick(i, "gr"))]);
const LEAVES = ["#A9D8B6", "#B9DFAF", "#9BCFB2"];

/** An old university front with columns and gable, or a new one of glass, both pale because they are far away. */
const University: React.FC<{ kind: number }> = ({ kind }) => (kind ? (
  <g><path d="M-330 0V-210H-60V-290H210V-170H350V0Z" fill="#CDD6EE" stroke="#8E9CC4" strokeWidth="6" /><path d={`${range(9).map((i) => `M${-310 + i * 29} -190v170M${-40 + i * 29} -270v250`).join("")}M-330 -140H-60M-330 -70H-60M-60 -220H210M-60 -150H210M-60 -80H210M210 -110H350M210 -56H350`} stroke="#A9B6DA" strokeWidth="5" fill="none" /><path d="M20 0v-70h80v70Z" fill="#8E9CC4" /><path d="M60 0v-70" stroke="#CDD6EE" strokeWidth="5" /></g>
) : (
  <g>
    <path d="M-420 0V-190H420V0Z" fill="#E3DDF0" stroke="#9C98C8" strokeWidth="6" /><path d="M-436 -190H436V-208H-436Z" fill="#D3CBE8" stroke="#9C98C8" strokeWidth="5" />
    <path d={range(12).filter((i) => i < 4 || i > 7).map((i) => { const x = -384 + i * 70; return `M${x - 16} -30v-50q16 -18 32 0v50ZM${x - 14} -112v-48h28v48Z`; }).join("")} fill="#B3B3DA" stroke="#9C98C8" strokeWidth="4" />
    <path d="M-150 0V-206H150V0Z" fill="#EEE9F7" stroke="#9C98C8" strokeWidth="6" /><path d="M-170 -206L0 -286L170 -206Z" fill="#E3DDF0" stroke="#9C98C8" strokeWidth="6" /><path d="M-112 -216L0 -268L112 -216Z" fill="#CFC7E6" /><path d={ellipse(0, -236, 13)} fill="#FFF7DE" stroke="#9C98C8" strokeWidth="4" />
    <path d="M-36 -14v-92q36 -30 72 0v92Z" fill="#A6A5D2" stroke="#9C98C8" strokeWidth="4" /><path d={range(6).map((i) => `M${-139 + i * 52} -14V-196h18v182Z`).join("")} fill="#FAF8FD" stroke="#9C98C8" strokeWidth="4" /><path d="M-172 0h344v-14h-344Z" fill="#D3CBE8" stroke="#9C98C8" strokeWidth="4" />
    <path d="M0 -286V-342" stroke="#9C98C8" strokeWidth="6" /><path d="M2 -342C20 -350 34 -332 54 -340V-312C34 -304 20 -322 2 -314Z" fill="#BFD3FB" stroke="#9C98C8" strokeWidth="4" />
  </g>
));

const Square: React.FC<{ eye: Eye; W: number; H: number; ground: number; isLite: boolean; u: number }> = ({ eye, W, H, ground, isLite, u }) => {
  const on = (a: number, r: number): V => [Math.cos(a) * r, ground, Math.sin(a) * r];
  /** The same as `see`, but what lies behind the camera stays just in front of it. */
  const flat = (list: V[]): P[] => list.map(([px, , pz]): P => {
    const [c, s] = [Math.cos(eye.yaw), Math.sin(eye.yaw)];
    const k = eye.far / (eye.far - Math.min(eye.far * 0.8, -px * s + pz * c));
    return [eye.x + (px * c + pz * s) * k, eye.horizon + (ground - eye.horizon) * k];
  });
  const round = (r: number, n = 72) => flat(range(n).map((i) => on((i / n) * Math.PI * 2, r)));
  const rim = flat(range(49).map((i) => on(eye.yaw - Math.PI + (i / 48) * Math.PI, 2300))).filter(([x]) => x > -500 && x < W + 500);
  const spokes = range(24).map((i) => { const a = (i / 24) * Math.PI * 2; return open(flat([on(a, 250), on(a, 900)])); }).join("");
  const star = range(8).map((i) => { const a = (i / 8) * Math.PI * 2; return poly(flat([on(a, 230), on(a + 0.39, 130), on(a, 60), on(a - 0.39, 130)])); }).join("");
  const far = [...TREES, ...HOUSES, ...LAMPS].map((q) => ({ ...q, p: see(eye, on(q.a, q.r)) })).filter(({ p, what }) => { const free = what === "house" ? 420 : 170; return p[3] < 200 && p[0] > -free && p[0] < W + free; }).sort((a, b) => a.p[3] - b.p[3]);
  const place = (q: (typeof far)[number], size: number, down: number) => ({ key: `${q.what}${q.i}`, transform: `translate(${n1(q.p[0])} ${n1(q.p[1] + down)}) scale(${(q.p[2] * size * u).toFixed(4)})` });
  const lens = lensOf(eye);
  const tufts = isLite ? "" : TUFTS.map(([a, r]) => { const [x, y, k] = lens(on(a, r)); return k < 2 ? `M${n1(x - 7 * k)} ${n1(y - 15 * k)}L${n1(x)} ${n1(y)}L${n1(x + k)} ${n1(y - 19 * k)}M${n1(x)} ${n1(y)}L${n1(x + 8 * k)} ${n1(y - 13 * k)}` : ""; }).join("");
  return (
    <g>
      {far.filter((q) => q.what === "house").map((q) => { const { key, transform } = place(q, 1.32, 4); return <g key={key} transform={transform}><University kind={q.kind} /></g>; })}
      <path d={poly([[W + 60, H + 40], [-60, H + 40], [-60, rim[0]?.[1] ?? ground], ...rim, [W + 60, rim[rim.length - 1]?.[1] ?? ground]])} fill="#CFE8CF" /><path d={open(rim)} fill="none" stroke="#8FBF9B" strokeWidth="5" />
      <path d={tufts} stroke="#8FBF9B" strokeWidth="4" fill="none" />
      {far.filter((q) => q.what === "tree").map((q) => { const { key, transform } = place(q, 1.5 * q.size, 2); return (
        <g key={key} transform={transform}>
          <path d={ellipse(0, 0, 54, 9)} fill="#8FBF9B" opacity="0.6" /><path d="M-8 0L-5 -120H5L8 0Z" fill="#B69C8C" stroke="#7E8FB0" strokeWidth="5" />
          <path d={CROWNS[q.kind]} fill="#7E8FB0" stroke="#7E8FB0" strokeWidth="11" /><path d={CROWNS[q.kind]} fill={LEAVES[q.kind]} /><path d={ellipse(-20, -208, 17, 12) + ellipse(20, -176, 13, 8)} fill="#D5F0D6" />
        </g>
      ); })}
      {/* the round square: rings of stone, spokes, a star in the middle */}
      <path d={poly(round(1010))} fill="#E9E2D6" stroke="#A9A08E" strokeWidth="5" /><path d={poly(round(900))} fill="#F6F1E7" stroke="#CFC5B2" strokeWidth="4" />
      <path d={spokes + poly(round(620, 56)) + poly(round(420, 48))} stroke="#DCD3C2" strokeWidth="5" fill="none" />
      <path d={poly(round(250, 40))} fill="#FBE3A4" stroke="#CDB57B" strokeWidth="4" /><path d={star} fill="#8FB4F2" stroke="#6B8DCB" strokeWidth="3" />
      {far.filter((q) => q.what === "lamp").map((q) => { const { key, transform } = place(q, 1.15, 0); return (
        <g key={key} transform={transform}><path d={ellipse(0, 0, 26, 7)} fill="#8E98AE" opacity="0.5" /><path d="M0 0V-214M-9 0h18" stroke="#6B789A" strokeWidth="12" /><path d="M-17 -252H17L12 -214H-12Z" fill="#FFF0C2" stroke="#6B789A" strokeWidth="6" /><path d="M-24 -252H24L0 -276Z" fill="#8E9CC4" stroke="#6B789A" strokeWidth="6" /></g>
      ); })}
    </g>
  );
};

/** Petals that sail over the square for ever, in three colours; each one turns its edge to us now and then. */
const PETALS = range(3).map((c) => range(8).map((j) => { const i = c * 40 + j; return { i, life: mix(190, 300, pick(i, "pl")), first: 700 * pick(i, "pt"), x: pick(i, "px"), from: 30 + 40 * pick(i, "ps"), size: mix(6, 11, pick(i, "pr")) }; }));
const petals = (t: number, W: number, top: number, H: number, count: number) => PETALS.map((list) => list.slice(0, count).map(({ i, life, first, x: across, from, size }) => {
  const age = (t + first) % life;
  const p = age / life;
  const x = across * (W + 200) - 100 + 60 * Math.sin(age * 0.03 + i) + 46 * p;
  const y = mix(top + 30, H + 20, p);
  const r = size * hump(Math.min(p * 2, 0.5), 1) * soft(t, from, from + 60);
  const [ux, uy] = [Math.cos(age * 0.045 + i) * r, Math.sin(age * 0.045 + i) * r];
  const thin = 1.6 * (0.28 + 0.55 * Math.sin(age * 0.06 + i * 2) ** 2);
  return `M${n1(x - ux)} ${n1(y - uy)}Q${n1(x - uy * thin)} ${n1(y + ux * thin)} ${n1(x + ux)} ${n1(y + uy)}Q${n1(x + uy * thin)} ${n1(y - ux * thin)} ${n1(x - ux)} ${n1(y - uy)}Z`;
}).join(""));

const LANDED = 0; // the cap of the ring that comes to lie beside the object
const upperEye = (W: number, isShort: boolean, t: number): Eye => ({ x: W / 2, horizon: 0, far: ringFar(isShort), yaw: sweepAt(t) });

const CapCrowd: React.FC<SceneFx> = (props) => {
  const { t, W, H, isLite, isOn, seen } = useFx(props);
  const page = useMemo(() => pageOf(props.zone, W, H), [props.zone, W, H]);
  const { isShort, near, object } = page;
  const [horizon, ground] = isShort ? [near - 6, near + (H - near) * 0.6] : [near - 6, near + (H - near) * 0.62];
  const crowd = useMemo(() => crowdOf({ H, isShort, near, ground, horizon }), [H, isShort, near, ground, horizon]);
  const ring = useMemo(() => ringOf(W, isShort, object.size), [W, isShort, object.size]);
  if (!isOn) return null;
  const story = storyOf(t);
  const come = Math.max(soft(t, -34, -6), soft(t, 0, 20));
  const eye: Eye = { x: W / 2, horizon, far: isShort ? 1750 : 2400, yaw: driftAt(t) };
  const eyeUp = upperEye(W, isShort, t);
  const caps = crowd.map(({ cap, tassel }, i) => { const { at } = cap.pose(story); return { cap, tassel, i, depth: see(eye, at)[3], shadow: see(eye, [at[0], ground, at[2]]), high: cap.ground - at[1] }; }).sort((a, b) => a.depth - b.depth);
  const back = ring.map((q, i) => ({ ...q, i, depth: see(eyeUp, q.cap.pose(story).at)[3] })).filter((q) => q.depth <= 0 && q.i !== LANDED).sort((a, b) => a.depth - b.depth);
  return (
    <Full opacity={seen}>
      <g opacity={come.toFixed(3)} transform={`translate(0 ${n1((1 - come) * 90)})`}><Square eye={eye} W={W} H={H} ground={ground} isLite={isLite} u={isShort ? 0.6 : 0.24} /></g>
      {/* shadows: wide and pale while a cap is high, small and dark when it lies */}
      {caps.map(({ i, cap, shadow: [x, y, k], high }) => { const far = clamp01(high / 420); const r = cap.size * k * mix(0.46, 0.62, far); return <path key={i} d={ellipse(x, y, r, r * 0.3)} fill="#3A4260" opacity={(mix(0.34, 0.08, far) * come * (1 - soft(high, 500, 900))).toFixed(3)} />; })}
      {petals(t, W, near, H, isLite ? 3 : 8).map((d, c) => <path key={c} d={d} fill={["#FFB9C6", "#FFD766", "#9CC2FF"][c]} stroke={["#D9788C", "#D09A1C", "#5E88CF"][c]} strokeWidth="2.500" />)}
      {caps.map(({ cap, tassel, i }) => <CapView key={i} cap={cap} i={i} t={t} story={story} eye={eye} tassel={tassel} />)}
      {/* behind the object: the far half of its ring */}
      <g transform={`translate(0 ${n1(object.y + object.size / 2)})`}>{back.map(({ cap, tassel, i }) => <CapView key={i} cap={cap} i={i + 30} t={t} story={story} eye={eyeUp} tassel={tassel} />)}</g>
    </Full>
  );
};

/** The near half of the ring passes in front of the object, and one cap comes to lie beside it. */
const CapRing: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props);
  const isShort = H > W;
  const ring = useMemo(() => ringOf(W, isShort, props.size), [W, isShort, props.size]);
  if (!isOn) return null;
  const story = storyOf(t);
  const eye = upperEye(W, isShort, t);
  const list = ring.map((q, i) => ({ ...q, i, depth: see(eye, q.cap.pose(story).at)[3] })).sort((a, b) => a.depth - b.depth);
  const k = 200 / props.size;
  const place = `translate(${n1(100 - (W / 2) * k)} 100) scale(${k.toFixed(4)})`;
  const { cap: one } = ring[LANDED];
  const [x, , z] = one.pose(story).at;
  const [sx, sy, sk] = see(eye, [x, one.ground + one.size * LIES, z]);
  const viewOf = ({ cap, tassel, i }: (typeof list)[number]) => <CapView key={i} cap={cap} i={i + 30} t={t} story={story} eye={eye} tassel={tassel} />;
  return (
    <>
      <OnObject size={props.size} opacity={seen} isBehind><g transform={place}><path d={ellipse(sx, sy, one.size * sk * 0.5, one.size * sk * 0.11)} fill={INK} opacity={(0.2 * soft(t, 118, 200)).toFixed(3)} />{list.filter((q) => q.depth <= 0 && q.i === LANDED).map(viewOf)}</g></OnObject>
      <OnObject size={props.size} opacity={seen}><g transform={place}>{list.filter((q) => q.depth > 0).map(viewOf)}</g></OnObject>
    </>
  );
};
export const capsInTheAir = { scene: CapCrowd, object: [CapRing, 6] as const };
