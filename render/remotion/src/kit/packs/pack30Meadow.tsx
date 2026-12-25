import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { addFir, addTree, curve, land, n1, oval, Plane, poly, range, rect, rnd, Scenery, seg, Sheet, Spot, StillPlane, TONE, TreeInWind, useCalm, type View, waves, windAt } from "./pack30Page";
import { addBench, addBicycle, tufts } from "./pack30Things";

/**
 * calmMeadow: a meadow in summer. A lime tree with a bench and a bicycle, a sandy path that winds away to a village, hedges and
 * fields; far off wind turbines turn (three slender blades, slowly: one turn in about ten seconds, all the same way round but
 * never in step). Grass and flowers in front lean with the same gusts that go through the trees.
 */
type Turbine = { x: number; y: number; high: number; speed: number; phase: number };
/** One blade, 100 long, pointing up from the hub: thick near the root, slightly bent. */
const BLADE = "M-1.800 -3Q-5.500 -16 -3.800 -34Q-1.800 -72 0.400 -100Q2 -70 2.200 -34Q2.400 -14 1.800 -3Z";
const Rotor: React.FC<Turbine & { t: number }> = ({ x, y, high, speed, phase, t }) => {
  const k = (high * 0.62) / 100;
  return (
    <g transform={`translate(${n1(x)} ${n1(y - high)}) scale(${k.toFixed(3)})`}>
      <g transform={`scale(.93 1) rotate(${(phase + t * speed).toFixed(3)})`}><path d={BLADE} fill="#FDFEFF" stroke="#AFBDD3" strokeWidth={n1(1.1 / k)} /><path d={BLADE} transform="rotate(120)" fill="#FDFEFF" stroke="#AFBDD3" strokeWidth={n1(1.1 / k)} /><path d={BLADE} transform="rotate(240)" fill="#FDFEFF" stroke="#AFBDD3" strokeWidth={n1(1.1 / k)} /></g>
      <circle r="4.600" fill="#F4F7FB" stroke="#AFBDD3" strokeWidth={n1(1.1 / k)} />
    </g>
  );
};
const addTower = (sheet: Sheet, { x, y, high }: Turbine) => {
  const [b, a] = [high * 0.026, high * 0.013];
  sheet.add(poly([x - b, y + 4], [x - a, y - high], [x + a, y - high], [x + b, y + 4]), { fill: "#F8FAFD", line: "#B7C4D9", width: 1.1 }).add(poly([x + b * 0.2, y + 4], [x + a * 0.2, y - high], [x + a, y - high], [x + b, y + 4]), { fill: "#DEE6F1" });
  sheet.add(rect(x - high * 0.028, y - high - high * 0.02, high * 0.07, high * 0.04), { fill: "#EDF2F8", line: "#B7C4D9", width: 1 });
};

type Blade = { x: number; y: number; high: number; kind: number };
const planMeadow = (view: View) => {
  const { w, R, isShort } = view;
  const horizon = -(isShort ? R * 0.5 : 46 + (R - 180) * 0.45);
  const free = R + horizon;
  const [far, mid, near] = range(3).map(() => new Sheet());
  const hills = [
    { top: (x: number) => -horizon + free * (isShort ? 0.34 : 0.44) + free * 0.13 * waves(x, 5.2, 290), from: "#E2EAF5", to: "#F6F9FC" },
    { top: (x: number) => -horizon + free * (isShort ? 0.17 : 0.24) + free * 0.09 * waves(x, 2.2, 210), from: "#DDEAE6", to: "#F2F8F5" },
    { top: (x: number) => -horizon + 8 * waves(x, 0.6, 240), from: "#E0EDDF", to: "#F2F8F1" },
  ];
  const spots: [number, number, number][] = isShort ? [[0.21, 0.72, 0.21], [0.36, 0.48, 0.27], [0.06, 0.4, 0.33]] : [[0.17, 0.66, 0.24], [0.23, 0.5, 0.29], [0.115, 0.46, 0.34], [-0.4, 0.55, 0.27], [-0.445, 0.42, 0.33]];
  const turbines: Turbine[] = spots.map(([f, high, speed], i) => { const x = f * w; const y = -hills[1].top(x) + 3; return { x, y, high: Math.min(free * high, (R + y - 5) / 1.63), speed: speed * 4.4, phase: i * 47 + 12 }; });
  turbines.forEach((q) => addTower(far, q));
  // woods and hedges
  range(w / 13).forEach((i) => { const x = -w / 2 + i * 13 + rnd(`w${i}`, -5, 5); if (waves(x, 3.1, 100) > 0.12) addFir(far, x, -hills[1].top(x) + 5, 15 + rnd(`wh${i}`) * 13, "#D1E1DE", "#BDD0CD"); });
  range(w / 21).forEach((i) => { const x = -w / 2 + i * 21 + rnd(`h${i}`, -8, 8); if (waves(x, 8.4, 130) > -0.05) addTree(mid, x, -hills[2].top(x) + 5, 22 + rnd(`hh${i}`) * 22, `hedge${i % 5}`); });
  // the village at the end of the path
  const vx = isShort ? 40 : -w * 0.06;
  [-78, -48, -14, 26, 58].forEach((dx, i) => { const [x, b, high] = [vx + dx, 13 + rnd(`vb${i}`) * 5, 15 + rnd(`vh${i}`) * 5]; const y = -hills[2].top(x) + 4; mid.add(rect(x - b, y - high, 2 * b, high), { fill: "#FBF7F2", line: TONE.mid, width: 1 }).add(poly([x - b - 3, y - high], [x - b + 5, y - high - 12], [x + b - 5, y - high - 12], [x + b + 3, y - high]), { fill: i % 2 ? "#DEE5F0" : "#F0D9CF", line: "#D3BFB7", width: 1 }).add(rect(x - b + 4, y - high + 5, 4, 5) + rect(x + b - 8, y - high + 5, 4, 5), { fill: "#CFDBEA" }); });
  const cy = -hills[2].top(vx + 6) + 3;
  mid.add(rect(vx - 2, cy - 40, 15, 40), { fill: "#FBF7F2", line: TONE.mid, width: 1.1 }).add(poly([vx - 4, cy - 40], [vx + 5.5, cy - 72], [vx + 15, cy - 40]), { fill: "#D3DBE8", line: TONE.mid, width: 1.1 }).add(oval(vx + 5.5, cy - 31, 3), { fill: "#FFFFFF", line: TONE.yellowDark, width: 0.9 });
  const ground = land(view, hills[2].top, 50);
  const trees: { x: number; y: number; high: number; seed: string }[] = [];
  const blades: Blade[] = [];
  let path = "";
  if (isShort) {
    const g = (deep: number) => horizon * (1 - deep); // 0 = horizon, 1 = lower edge
    // the path: from the lower edge, past the bench, to the village
    const way: [number, number, number][] = [[118, 1.2, 104], [96, 0.9, 74], [172, 0.62, 44], [150, 0.4, 25], [66, 0.24, 14], [82, 0.12, 8], [44, 0.02, 4]];
    path = `${curve(way.map(([x, deep, b]) => [x - b, g(deep)] as const))}L${curve(way.map(([x, deep, b]) => [x + b, g(deep)] as const).reverse()).slice(1)}Z`;
    near.add(curve(way.map(([x, deep, b]) => [x - b * 0.34, g(deep)] as const)) + curve(way.map(([x, deep, b]) => [x + b * 0.36, g(deep)] as const)), { line: "#E3D9CC", width: 2.2 });
    near.add(range(34).map((i) => { const j = rnd(`st${i}`, 0, 2.6); const n = Math.floor(j); const p = j - n; const at = (q: 0 | 1 | 2) => way[n][q] + (way[n + 1][q] - way[n][q]) * p; return oval(at(0) + rnd(`sx${i}`, -0.85, 0.85) * at(2), g(at(1)), 1.4 + at(2) * 0.028, 0.9 + at(2) * 0.014); }).join(""), { fill: "#DDD3C8" });
    // mown stripes far off, a fence, round bales
    for (const [x, deep, k] of [[-196, 0.17, 0.5], [-152, 0.13, 0.42], [300, 0.2, 0.55], [246, 0.15, 0.44]] as const) { const by = g(deep); near.add(oval(x + 6 * k, by + 1, 26 * k, 4 * k), { fill: "#B9CDBF", opacity: 0.55 }).add(`M${n1(x - 6 * k)} ${n1(by - 32 * k)}H${n1(x + 14 * k)}A${n1(8 * k)} ${n1(16 * k)} 0 0 1 ${n1(x + 14 * k)} ${n1(by)}H${n1(x - 6 * k)}Z`, { fill: "#EADFB9", line: "#CDBF94", width: 1 }).add(oval(x - 6 * k, by - 16 * k, 11 * k, 16 * k), { fill: "#F5EDCF", line: "#CDBF94", width: 1 }).add(oval(x - 6 * k, by - 16 * k, 5 * k, 8 * k), { line: "#DCCFA4", width: 0.8 }); }
    const post = range(9).map((i) => { const p = i / 8; const deep = 0.16 + 0.5 * p ** 1.5; return { x: 232 + 330 * p ** 1.3, y: g(deep), k: 0.3 + p * 0.95 }; });
    near.add(post.map(({ x, y, k }) => rect(x - 2.4 * k, y - 34 * k, 4.8 * k, 36 * k)).join(""), { fill: "#E3D6CB", line: TONE.woodDark, width: 0.9 }).add(post.slice(1).map((q, i) => [28, 16].map((h) => seg(post[i].x, post[i].y - h * post[i].k, q.x, q.y - h * q.k)).join("")).join(""), { line: TONE.wood, width: 2 });
    near.add(tufts(-w / 2, w / 2, 110, (x) => g(0.16 + rnd(`u${Math.round(x * 3)}`) * 0.6), "me", 9), { line: "#BAD3BF", width: 1.1 });
    range(70).forEach((i) => { const [x, deep] = [rnd(`fx${i}`, -w / 2, w / 2), rnd(`fd${i}`, 0.14, 0.75)]; near.add(oval(x, g(deep), 1 + deep * 1.8, 0.9 + deep * 1.5), { fill: ["#FFFFFF", "#F2DFA6", "#EAC4BE", "#FFFFFF", "#CBD8F0"][i % 5] }); });
    addBench(near, -118, g(0.6), 1.3);
    addBicycle(near, 42, g(0.645), 1.36, TONE.blueDark);
    trees.push({ x: 432, y: g(0.36), high: 172, seed: "birch" }, { x: -318, y: g(0.57), high: Math.min(560, (R + g(0.57) - 6) / 1.04), seed: "linden" });
    range(96).forEach((i) => { const x = -w / 2 - 20 + ((w + 40) * (i + rnd(`bx${i}`, -0.4, 0.4))) / 96; const open = Math.min(1, Math.abs(x - 118) / 190); blades.push({ x, y: 14, high: rnd(`bh${i}`, 34, 78) * (0.36 + 0.64 * open), kind: i % 7 }); });
  } else {
    const y = horizon * 0.34;
    addBench(near, -w * 0.205, y, 0.82);
    addBicycle(near, -w * 0.205 + 108, y + 3, 0.86, TONE.blueDark);
    addBench(near, w * 0.33, y, 0.82);
    near.add(tufts(-w / 2, w / 2, 120, (x) => horizon * (0.8 - rnd(`u${Math.round(x * 3)}`) * 0.7), "me", 8), { line: "#BAD3BF", width: 1.1 });
    range(5).forEach((i) => { const f = [-0.29, 0.055, 0.265, 0.405, -0.475][i]; const ty = horizon * [0.36, 0.7, 0.4, 0.62, 0.5][i]; trees.push({ x: f * w, y: ty, high: Math.min([300, 96, 280, 130, 170][i], (R + ty - 4) / 1.04), seed: `row${i}` }); });
    range(170).forEach((i) => blades.push({ x: -w / 2 - 20 + ((w + 40) * (i + rnd(`bx${i}`, -0.4, 0.4))) / 170, y: 12, high: rnd(`bh${i}`, 18, 42), kind: i % 7 }));
  }
  return { horizon, far, mid, near, turbines, trees, path, ground, blades, hills: hills.map(({ top, from, to }) => ({ d: land(view, top, 40), from, to })) };
};
const FLOWERS = ["", "#EDB9B1", "", "#FFFFFF", "", "#B9CBEE", ""];
/** The blades of one gust: they lean together, so a whole bunch is one path. */
const bunch = (blades: Blade[], t: number) => {
  let [grass, light, heads, hearts] = ["", "", "", ""];
  const petals: Record<string, string> = {};
  blades.forEach(({ x, y, high, kind }, i) => {
    const lean = (windAt(t, x) * 0.16 + ((i * 7) % 5) * 0.05 - 0.1) * high;
    const [tx, ty] = [x + lean, y - high];
    const stem = `M${n1(x)} ${y}Q${n1(x)} ${n1(y - high * 0.6)} ${tx.toFixed(2)} ${ty.toFixed(1)}`;
    if (kind % 2) light += stem; else grass += `${stem}M${n1(x + 3)} ${y}Q${n1(x + 4)} ${n1(y - high * 0.4)} ${(x + 11 + lean * 0.8).toFixed(2)} ${n1(y - high * 0.66)}`;
    const flower = FLOWERS[kind];
    if (flower) {
      const r = 3 + high * 0.03;
      petals[flower] = (petals[flower] ?? "") + range(5).map((k) => { const a = k * 1.2566 + i; return `M${(tx + Math.cos(a) * r - r * 0.62).toFixed(2)} ${(ty + Math.sin(a) * r * 0.8).toFixed(2)}a${n1(r * 0.62)} ${n1(r * 0.62)} 0 1 1 ${n1(r * 1.24)} 0a${n1(r * 0.62)} ${n1(r * 0.62)} 0 1 1 ${n1(-r * 1.24)} 0Z`; }).join("");
      hearts += `M${(tx - r * 0.4).toFixed(2)} ${ty.toFixed(2)}a${n1(r * 0.4)} ${n1(r * 0.4)} 0 1 1 ${n1(r * 0.8)} 0a${n1(r * 0.4)} ${n1(r * 0.4)} 0 1 1 ${n1(-r * 0.8)} 0Z`;
    } else if (kind === 2) heads += `M${tx.toFixed(2)} ${ty.toFixed(2)}l${(-lean * 0.2).toFixed(2)} ${n1(high * 0.2)}`;
  });
  return { grass, light, heads, petals: Object.entries(petals), hearts };
};

export const CalmMeadow: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, id, opacity } = useCalm(props);
  const plan = useMemo(() => planMeadow(view), [view]);
  const still = useMemo(() => {
    const [far, mid, low] = plan.hills;
    const near = new Sheet().fade(low.d, low.from, low.to, { end: 0.6 }).put(plan.mid).fade(plan.ground, "#DCEBDD", "#EFF6EE", { end: 0.8 });
    if (plan.path) near.fade(plan.path, "#F1E9DF", "#F7F1E9", { line: "#DDD0C2", width: 1.3 });
    for (const { x, y, high } of plan.trees) near.add(oval(x + high * 0.06, y + 1, high * 0.36, high * 0.035), { fill: "#A3BEAC", opacity: 0.4 });
    return { far: new Sheet().fade(far.d, far.from, far.to, { end: 0.6 }).fade(mid.d, mid.from, mid.to, { end: 0.6 }).put(plan.far), near: near.put(plan.near) };
  }, [plan]);
  if (!isOn) return null;
  const { horizon, turbines, trees, blades } = plan;
  const { grass, light, heads, petals, hearts } = bunch(blades, t);
  const around = view.w + 900;
  const cloud = -view.w / 2 - 400 + ((t * 1.05 + 330) % around);
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={12} sheet={still.far} />
      <Plane t={t} view={view} from={12}>{turbines.map((q) => <Rotor key={q.phase} {...q} t={t} />)}</Plane>
      <StillPlane t={t} view={view} from={26} sheet={still.near} />
      <Plane t={t} view={view} from={26}>
        <defs><Spot id={`${id}c`} colour="#8FB0A6" a={0.3} /></defs>
        <ellipse cx={cloud.toFixed(2)} cy={n1(horizon * 0.42)} rx="300" ry={n1(-horizon * 0.5)} fill={`url(#${id}c)`} />
        {trees.map((tree) => <TreeInWind key={tree.seed} {...tree} t={t} />)}
      </Plane>
      <Plane t={t} view={view} from={50}>
        <g fill="none" strokeLinecap="round"><path d={light} stroke="#CDE2D1" strokeWidth="2.400" /><path d={grass} stroke="#B3D0BB" strokeWidth="2.200" /><path d={heads} stroke="#E0CFA8" strokeWidth="4.600" /></g>
        {petals.map(([colour, d]) => <path key={colour} d={d} fill={colour} stroke={colour === "#FFFFFF" ? "#D5DEE9" : undefined} strokeWidth="0.800" />)}<path d={hearts} fill="#F3DA9B" />
        {/* seeds of dandelions on the wind */}
        {range(view.isShort ? 6 : 9).map((i) => {
          const life = 420 + i * 37;
          const p = ((t + i * 131) % life) / life;
          const sx = -view.w / 2 + rnd(`sd${i}`) * view.w * 0.7 + p * 330;
          const sy = -30 - p * Math.min(230, view.R - 60) * (0.6 + rnd(`se${i}`) * 0.4) + Math.sin(t / 31 + i * 2) * 7;
          return <path key={i} d="M0 9V0M0 0L-5.500 -5M0 0L-3 -7.500M0 0V-8.500M0 0L3 -7.500M0 0L5.500 -5" transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) rotate(${(12 + Math.sin(t / 27 + i) * 9).toFixed(2)})`} fill="none" stroke="#AFC0D2" strokeWidth="1.100" opacity={(0.9 * Math.sin(Math.PI * p) ** 0.8).toFixed(3)} />;
        })}
      </Plane>
    </Scenery>
  );
};
