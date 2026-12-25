import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { addFir, addTree, Drawn, land, n1, oval, Plane, poly, Puffs, range, rect, rnd, Scenery, seg, Sheet, Spot, StillPlane, TONE, TreeInWind, useCalm, type View, waves } from "./pack30Page";
import { tufts } from "./pack30Things";

/**
 * calmTrain: a regional train of two cars (after the LINT 41: 41.9 m long, 4.3 m high, one bogie shared in the middle) goes slowly
 * over a stone viaduct between wooded hills. The viaduct has round arches with wedge stones, imposts, stronger piers after every
 * fourth arch and a cornice on small brackets; looked at from the middle of the valley, so each arch shows its inner side.
 */
const [PITCH, SPAN] = [104, 39]; // from arch to arch, half an opening
const stoneLine = "#C4C1C6";

/** The opening of the arch in the middle of 0; `low` = foot of the piers. */
const opening = (cx: number, spring: number, low: number, r: number) => `M${n1(cx - r + 6)} ${n1(low)}L${n1(cx - r)} ${n1(spring)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(cx + r)} ${n1(spring)}L${n1(cx + r - 6)} ${n1(low)}Z`;
const addViaduct = (far: Sheet, sheet: Sheet, rail: number, low: number, w: number) => {
  const n = Math.ceil(w / PITCH / 2) + 1;
  const at = range(2 * n + 1).map((i) => (i - n) * PITCH);
  const [spring, half] = [rail + 16 + SPAN, w / 2 + 160];
  // looking through the front opening one sees the inner side of the arch, moved towards the middle by its depth
  const plate = (openings: string, top: number) => `M${n1(-half)} ${n1(top)}H${n1(half)}V${n1(low)}H${n1(-half)}Z${openings}`;
  far.add(plate(at.map((x) => opening(x - 13 * Math.tanh(x / 330), spring + 5, low, SPAN - 1.5)).join(""), rail + 9), { fill: "#D3D3DB", line: stoneLine, width: 1, hasHoles: true });
  sheet.add(plate(at.map((x) => opening(x, spring, low, SPAN)).join(""), rail), { fill: "#F1ECE7", line: "#B9B9C4", width: 1.5, hasHoles: true });
  // wedge stones round the arches
  sheet.add(at.map((x) => range(13).map((i) => { const a = (Math.PI * (i + 0.5)) / 13; return seg(x - Math.cos(a) * (SPAN + 1), spring - Math.sin(a) * (SPAN + 1), x - Math.cos(a) * (SPAN + 9), spring - Math.sin(a) * (SPAN + 9)); }).join("") + `M${n1(x - SPAN - 9)} ${n1(spring)}A${SPAN + 9} ${SPAN + 9} 0 0 1 ${n1(x + SPAN + 9)} ${n1(spring)}`).join(""), { line: stoneLine, width: 1 });
  // courses and joints of the piers
  sheet.add(at.map((x, k) => range((low - spring) / 11).map((i) => { const y = spring + 12 + i * 11; const b = 11 + (i * 11 * 6) / (low - spring); const cut = rnd(`v${k}${i}`, -6, 6); return `${seg(x + PITCH / 2 - b, y, x + PITCH / 2 + b, y)}${seg(x + PITCH / 2 + cut, y, x + PITCH / 2 + cut, y + 11)}`; }).join("")).join(""), { line: "#DAD5D3", width: 0.9 });
  // the shaded side of each pier, away from the light on the left
  sheet.add(at.map((x) => poly([x + PITCH / 2 + 6, spring + 6], [x + PITCH - SPAN, spring + 6], [x + PITCH - SPAN + 6, low], [x + PITCH / 2 + 11, low])).join(""), { fill: "#D8D5DA", opacity: 0.55 });
  sheet.add(at.map((x) => rect(x + SPAN - 3, spring - 2, PITCH - 2 * SPAN + 6, 5)).join(""), { fill: "#FBF8F5", line: stoneLine, width: 1 });
  // stronger piers
  sheet.add(at.filter((_, i) => (i - n + 40) % 4 === 1).map((x) => poly([x + PITCH / 2 - 8, rail + 8], [x + PITCH / 2 + 8, rail + 8], [x + PITCH / 2 + 12, low], [x + PITCH / 2 - 12, low])).join(""), { fill: "#F6F2EE", line: stoneLine, width: 1.2 });
  // cornice on its brackets, track bed
  sheet.add(range((2 * half) / 13).map((i) => rect(-half + i * 13, rail + 7, 5, 5)).join(""), { fill: "#DCD7D6", line: stoneLine, width: 0.7 });
  sheet.add(rect(-half, rail, 2 * half, 7), { fill: "#FBF8F5", line: "#B9B9C4", width: 1.3 });
};

/** The train, wheels on y = 0, middle at x = 0, 402 long; it goes to the right. */
const TRAIN = (() => {
  const s = new Sheet();
  const car = (q: 1 | -1) => {
    const x = (v: number) => n1(q * v);
    const box = (from: number, to: number, y: number, h: number) => rect(q > 0 ? from : -to, y, to - from, h);
    // body with its sloping nose, low floor, darker skirt
    s.add(`M${x(5)} -7V-39H${x(168)}Q${x(182)} -38 ${x(190)} -26L${x(199)} -14Q${x(201)} -8 ${x(197)} -6H${x(5)}Z`, { fill: TONE.red, line: "#C58B85", width: 1.5 });
    s.add(`M${x(5)} -7V-12H${x(200)}Q${x(200)} -7 ${x(197)} -6H${x(5)}Z`, { fill: "#C9CFDB" });
    s.add(`M${x(5)} -13H${x(199)}`, { line: "#FFFFFF", width: 1.6 });
    // windows: one long band, the front window, the doors
    s.add(box(14, 78, -34, 15) + box(104, 158, -34, 15), { fill: "#B4C3DA" });
    s.add(range(4).map((i) => box(15.5 + i * 15.8, 29 + i * 15.8, -32.5, 12)).join("") + range(3).map((i) => box(106 + i * 17.5, 121 + i * 17.5, -32.5, 12)).join(""), { fill: "#E4ECF7" });
    s.add(range(4).map((i) => box(15.5 + i * 15.8, 29 + i * 15.8, -25, 4.5)).join("") + range(3).map((i) => box(106 + i * 17.5, 121 + i * 17.5, -25, 4.5)).join(""), { fill: "#FBEBC4" });
    s.add(`M${x(166)} -34.500H${x(170)}Q${x(180)} -33 ${x(186)} -23.500L${x(188.5)} -19.500H${x(166)}Z`, { fill: "#B4C3DA", line: "#C58B85", width: 0.8 }).add(`M${x(169)} -33Q${x(178)} -31.500 ${x(183)} -24H${x(169)}Z`, { fill: "#E4ECF7" });
    s.add(box(81, 101, -36, 29), { fill: "#F5F6FA", line: "#B7A3A8", width: 1 }).add(box(83.5, 89.5, -33, 17) + box(92.5, 98.5, -33, 17), { fill: "#C6D4E8" }).add(`M${x(91)} -36V-7`, { line: "#A9B4C8", width: 0.9 });
    // roof: air conditioning, cooler, exhaust, aerial
    s.add(box(24, 62, -43.5, 5) + box(112, 146, -43, 4.5), { fill: "#DFE4ED", line: "#B7C0D0", width: 1 }).add(range(6).map((i) => `M${x(28 + i * 6)} -42.500V-40`).join("") + `M${x(160)} -39V-45M${x(80)} -39V-42.500H${x(90)}V-39`, { line: "#A9B4C8", width: 1 });
    s.add(`M${x(5)} -39H${x(168)}`, { line: "#F3D2CD", width: 2 });
    // lamp, buffer beam, wheels of the outer bogie
    s.add(oval(q * 194.5, -13.5, 1.9), { fill: "#FFF0C2", line: "#C58B85", width: 0.7 }).add(box(196, 203, -8, 3), { fill: "#A9B4C8" });
    s.add(box(142, 176, -7, 4), { fill: "#AEB9CC" }).add([149, 169].map((v) => oval(q * v, -4.4, 4.6)).join(""), { fill: "#C3CCDB", line: "#8E9DB6", width: 1.2 }).add([149, 169].map((v) => oval(q * v, -4.4, 1.3)).join(""), { fill: "#8E9DB6" });
    s.add(box(48, 74, -6.5, 4) + box(108, 132, -6.5, 3.5), { fill: "#BAC4D5" });
  };
  car(-1);
  car(1);
  // the bellows and the bogie both cars share
  s.add(rect(-5.5, -38, 11, 32), { fill: "#C5CDDB", line: "#9FACC2", width: 1 }).add("M-2.500 -37V-7M0 -37V-7M2.500 -37V-7", { line: "#9FACC2", width: 0.8 });
  s.add(rect(-15, -7, 30, 4), { fill: "#AEB9CC" }).add(oval(-9, -4.4, 4.6) + oval(9, -4.4, 4.6), { fill: "#C3CCDB", line: "#8E9DB6", width: 1.2 }).add(oval(-9, -4.4, 1.3) + oval(9, -4.4, 1.3), { fill: "#8E9DB6" });
  return s;
})();

/** A Black Forest farmhouse under its deep roof, 130 wide. */
const addFarm = (sheet: Sheet, x: number, y: number) => {
  sheet.add(oval(x + 6, y + 2, 84, 7), { fill: "#B9CDBF", opacity: 0.5 });
  sheet.add(rect(x - 52, y - 18, 104, 18), { fill: "#F6F2EC", line: TONE.line, width: 1.2 }).add(rect(x - 50, y - 44, 100, 27), { fill: "#E3D3C6", line: TONE.woodDark, width: 1.1 });
  sheet.add(range(13).map((i) => `M${n1(x - 46 + i * 7.6)} ${n1(y - 44)}v26`).join(""), { line: "#D2BEB0", width: 0.7 });
  sheet.add(range(6).map((i) => rect(x - 43 + i * 15.6, y - 38, 8, 10)).join("") + range(4).map((i) => rect(x - 45 + i * 13, y - 13, 7, 8)).join(""), { fill: TONE.glass, line: "#FFFFFF", width: 1.4 });
  sheet.add(rect(x - 50, y - 24, 100, 3.5), { fill: TONE.wood }).add(range(12).map((i) => oval(x - 45 + i * 8.2, y - 25, 2.6)).join(""), { fill: TONE.red, opacity: 0.8 }).add(rect(x + 18, y - 15, 13, 15), { fill: TONE.wood, line: TONE.woodDark, width: 0.9 });
  sheet.add(rect(x + 14, y - 92, 9, 18), { fill: "#EFE4DE", line: TONE.line, width: 1.1 });
  sheet.add(poly([x - 70, y - 34], [x - 34, y - 84], [x + 34, y - 84], [x + 70, y - 34], [x + 50, y - 40], [x - 50, y - 40]), { fill: "#DCCFC9", line: "#BFAEA7", width: 1.3 }).add(range(5).map((i) => { const k = (i + 0.8) / 5.6; return seg(x - 34 - 34 * k, y - 84 + 46 * k, x + 34 + 34 * k, y - 84 + 46 * k); }).join(""), { line: "#CDBDB6", width: 0.8 });
  return { x: x + 18, y: y - 94 };
};

const planTrain = (view: View) => {
  const { w, R, isShort } = view;
  const rail = -(R - (isShort ? 186 : 66 + (R - 180) * 0.32));
  const low = rail + 232;
  const floor = (x: number) => -low + 14 + 9 * waves(x, 2.1, 190); // height of the valley floor
  const [far, plate, bridge, near] = range(4).map(() => new Sheet());
  const up = (k: number) => -rail + (R + rail) * k; // 0 = the track, 1 = the highest a hill may be
  const ridge = [
    { top: (x: number) => up(0.8) + (R + rail) * 0.17 * waves(x, 0.4, 260), from: "#E3EBF5", to: "#F6F9FC" },
    { top: (x: number) => up(0.44) + (R + rail) * 0.24 * waves(x, 2.6, 210), from: "#DBE8EA", to: "#F4F9F8" },
    { top: (x: number) => up(-0.12) + 32 * waves(x, 4.4, 300), from: "#DDEBE1", to: "#EFF6F1" },
  ];
  // woods on the crests, fields and a village below them
  range(w / 11).forEach((i) => { const x = -w / 2 + i * 11 + rnd(`w${i}`, -4, 4); if (waves(x, 7.7, 120) > -0.15) addFir(far, x, -ridge[1].top(x) + 5, 17 + rnd(`wh${i}`) * 13, "#D0E0DE", "#BCD0CE"); });
  const mid = new Sheet();
  range(w / 230 + 1).forEach((i) => {
    const x = (i - w / 460) * 230 + rnd(`f${i}`, -30, 30);
    const y = (dx: number) => -ridge[2].top(x + dx) + 7;
    mid.add(`M${n1(x - 60)} ${n1(y(-60))}Q${n1(x)} ${n1(y(0) - 3)} ${n1(x + 62)} ${n1(y(62))}L${n1(x + 84)} ${n1(y(84) + 30)}Q${n1(x)} ${n1(y(0) + 27)} ${n1(x - 74)} ${n1(y(-74) + 32)}Z`, { fill: i % 2 ? "#F3EED9" : "#E9F0D9" });
    mid.add(range(8).map((k) => seg(x - 50 + k * 15, y(-50 + k * 15) + 2, x - 62 + k * 19, y(-62 + k * 19) + 29)).join(""), { line: i % 2 ? "#E6DDBD" : "#D5E2BF", width: 1 });
  });
  range(w / 60).forEach((i) => { const x = -w / 2 + i * 60 + rnd(`m${i}`, -26, 26); addTree(mid, x, -ridge[2].top(x) + 6, 30 + rnd(`mh${i}`) * 20, `mid${i % 4}`); });
  addViaduct(plate, bridge, rail, low + 20, w);
  bridge.add(range((w + 200) / 9).map((i) => `M${n1(-w / 2 - 100 + i * 9)} ${n1(rail - 2.4)}h4`).join(""), { line: "#C9BEB8", width: 1.8 }); // sleepers
  // the railing stands in front of the train
  const rails = `M${n1(-w / 2 - 100)} ${n1(rail - 11)}H${n1(w / 2 + 100)}M${n1(-w / 2 - 100)} ${n1(rail - 6)}H${n1(w / 2 + 100)}${range((w + 200) / 17).map((i) => `M${n1(-w / 2 - 100 + i * 17)} ${n1(rail)}v-12`).join("")}`;
  const ground = land(view, floor);
  const trees: { x: number; y: number; high: number; seed: string }[] = [];
  let smoke: { x: number; y: number } | undefined;
  let brook = "";
  if (isShort) {
    const y = (x: number, down: number) => -floor(x) + down;
    smoke = addFarm(near, -318, y(-318, 62));
    // the brook comes through an arch and gets wider towards us
    const mitte = [[-52, -4], [-34, 18], [22, 44], [42, 78], [-24, 124], [-96, 178], [-70, 262]] as const;
    const wide = [5, 7, 11, 17, 27, 42, 64];
    const side = (q: 1 | -1) => mitte.map(([x, down], i) => [x + q * wide[i], low + down] as const);
    const smooth = (points: (readonly [number, number])[], start: string) => points.slice(1).reduce((d, [x, py], i) => { const [ax, ay] = points[i]; return `${d}C${n1(ax)} ${n1((ay + py) / 2)} ${n1(x)} ${n1((ay + py) / 2)} ${n1(x)} ${n1(py)}`; }, `${start}${n1(points[0][0])} ${n1(points[0][1])}`);
    brook = `${smooth(side(-1), "M")}${smooth(side(1).reverse(), "L")}Z`;
    range(26).forEach((i) => { const k = 1 + rnd(`s${i}`) * 4.6; const j = Math.floor(k); const q = i % 2 ? 1 : -1; const mix = (a: number, b: number) => a + (b - a) * (k - j); near.add(oval(mix(mitte[j][0], mitte[j + 1][0]) + q * (mix(wide[j], wide[j + 1]) + 1), low + mix(mitte[j][1], mitte[j + 1][1]), 2 + k * 0.9, 1.2 + k * 0.5), { fill: "#E9EAEE", line: "#BFC7D3", width: 0.9 }); });
    // hay bales, a fence, tufts of grass
    for (const [x, down, k] of [[208, 84, 1], [262, 72, 0.9], [306, 104, 1.12]] as const) {
      const by = y(x, down);
      near.add(oval(x + 8 * k, by + 1, 26 * k, 4 * k), { fill: "#B9CDBF", opacity: 0.6 }).add(`M${n1(x - 6 * k)} ${n1(by - 32 * k)}H${n1(x + 14 * k)}A8 ${n1(16 * k)} 0 0 1 ${n1(x + 14 * k)} ${n1(by)}H${n1(x - 6 * k)}Z`, { fill: "#EADFB9", line: "#CDBF94", width: 1.2 }).add(oval(x - 6 * k, by - 16 * k, 11 * k, 16 * k), { fill: "#F5EDCF", line: "#CDBF94", width: 1.2 }).add(oval(x - 6 * k, by - 16 * k, 7 * k, 10.5 * k) + oval(x - 6 * k, by - 16 * k, 3.4 * k, 5.4 * k), { line: "#DCCFA4", width: 1 });
    }
    near.add(range(15).map((i) => { const x = 96 + i * 34; const fy = y(x, 142 + i * 3); return `${rect(x - 2.2, fy - 25, 4.4, 27)}`; }).join(""), { fill: "#DECFC3", line: TONE.woodDark, width: 0.9 });
    near.add([19, 10].map((h) => range(14).map((i) => { const x = 96 + i * 34; return seg(x, y(x, 142 + i * 3) - h, x + 34, y(x + 34, 145 + i * 3) - h); }).join("")).join(""), { line: TONE.wood, width: 2.6 });
    near.add(tufts(-w / 2, w / 2, 90, (x) => y(x, 28 + rnd(`d${Math.round(x)}`) * 190), "tr", 9), { line: "#B9D2BF", width: 1.1 });
    range(60).forEach((i) => { const x = rnd(`fl${i}`, -w / 2, w / 2); const down = 60 + rnd(`fd${i}`) * 170; if (Math.abs(x + 40) > 120) near.add(oval(x, y(x, down), 1.9), { fill: i % 3 ? "#FFFFFF" : "#F2DFA6" }); });
    trees.push({ x: -462, y: y(-462, 118), high: 208, seed: "oak" }, { x: -196, y: y(-196, 22), high: 92, seed: "elm" }, { x: 402, y: y(402, 44), high: 128, seed: "ash" }, { x: 146, y: y(146, 16), high: 74, seed: "beech" });
  }
  return { rail, far, mid, plate, bridge, near, ridge: ridge.map(({ top, from, to }) => ({ d: land(view, top, 40), from, to })), ground, brook, rails, trees, smoke };
};

const SPEED = 1.75; // units a tick: about a quarter of the picture in 5 s on a Short
export const CalmTrain: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, id, opacity } = useCalm(props);
  const plan = useMemo(() => planTrain(view), [view]);
  const still = useMemo(() => {
    const [far, mid, low] = plan.ridge;
    const bridge = new Sheet().fade(low.d, low.from, low.to, { end: 0.55 }).put(plan.mid).put(plan.plate).put(plan.bridge).fade(plan.ground, "#DFECE1", "#F3F8F3", { end: 0.8, line: "#C5D9CA", width: 1.2 });
    if (plan.brook) bridge.fade(plan.brook, "#E6EEF9", "#D8E6F6", { line: "#BBCDE4", width: 1.4 });
    bridge.put(plan.near);
    for (const { x, y, high } of plan.trees) bridge.add(oval(x - 4, y + 1, high * 0.32, high * 0.04), { fill: "#A9C2B1", opacity: 0.45 });
    return { hills: new Sheet().fade(far.d, far.from, far.to, { end: 0.55 }).fade(mid.d, mid.from, mid.to, { end: 0.55 }).put(plan.far), bridge };
  }, [plan]);
  if (!isOn) return null;
  const { rail, trees, smoke, brook } = plan;
  // over the viaduct, then the other way
  const way = view.w + 620;
  const gone = t * SPEED + 540 + (view.isShort ? 0 : view.w * 0.16);
  const isBack = Math.floor(gone / way) % 2 === 1;
  const x = -view.w / 2 - 310 + (gone % way);
  const mist = (i: number) => -view.w / 2 - 300 + ((t * (0.34 + i * 0.13) + 330 + i * 640) % (view.w + 600));
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={12} sheet={still.hills} />
      <Plane t={t} view={view} from={12}>
        <defs><Spot id={`${id}m`} colour="#FFFFFF" a={0.85} /></defs>
        {range(view.isShort ? 2 : 3).map((i) => <ellipse key={i} cx={mist(i).toFixed(2)} cy={n1(rail - 16 - i * 14)} rx="250" ry="34" fill={`url(#${id}m)`} />)}
      </Plane>
      <StillPlane t={t} view={view} from={24} sheet={still.bridge} />
      <Plane t={t} view={view} from={24}>
        <defs><Spot id={`${id}s`} colour="#D3DCEA" a={0.8} /></defs>
        <g transform={`translate(${(isBack ? -x : x).toFixed(2)} ${n1(rail - 1.5)}) scale(${isBack ? -1 : 1} 1)`}><Drawn sheet={TRAIN} /></g>
        <path d={plan.rails} fill="none" stroke="#A9B6CB" strokeWidth="1.300" />
        {smoke && <Puffs t={t} x={smoke.x} y={smoke.y} spot={`${id}s`} high={66} size={9} count={5} seed="farm" />}
        {brook && (
          <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
            {range(9).map((i) => { const p = ((t + i * 47) % 210) / 210; const down = 58 + i * 21; const mid = -20 + 58 * Math.sin(1.9 - i * 0.42); return <path key={i} d={`M${(mid - 9 - i * 1.6 + 14 * p).toFixed(2)} ${n1(rail + 232 + down)}q${n1(7 + i)} -2.600 ${n1(14 + i * 2.6)} 0`} strokeWidth={n1(1.2 + i * 0.12)} opacity={(0.95 * Math.sin(Math.PI * p) ** 2).toFixed(3)} />; })}
          </g>
        )}
        {trees.map((tree) => <TreeInWind key={tree.seed} {...tree} t={t} />)}
      </Plane>
    </Scenery>
  );
};
