import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { addTree, Drawn, land, n1, oval, Plane, poly, range, rect, rnd, Scenery, seg, Sheet, Spot, StillPlane, TONE, TREE, useCalm, type View, waves, windAt } from "./pack30Page";

/**
 * calmRiver: an old stone bridge with flat arches, the widest in the middle, sharp cutwaters in front of its piers and a gate tower at
 * its end, over a broad river. A cargo barge (after the "Europa" type, 85 m: long row of hatch covers, wheelhouse and flat at the
 * stern, the skipper's car on deck) drifts by. Everything is mirrored in the water.
 */
const stoneLine = "#C3BDBE";

const addBridge = (inner: Sheet, sheet: Sheet, w: number, water: number, deck: number) => {
  const deckAt = (x: number) => water - deck + deck * 0.3 * (1 - 1 / (1 + (x / 900) ** 2));
  // arches from the middle to both sides, each a little narrower
  const spans = [96, 88, 80, 74, 70, 66, 64, 64, 64, 64, 64, 64, 64, 64].map((half) => (half * deck) / 118);
  const pier = (17 * deck) / 118;
  const arches: { x: number; half: number }[] = [{ x: 0, half: spans[0] }];
  for (let x = spans[0], i = 1; x < w / 2 + 160 && i < spans.length; i++) { x += 2 * pier + spans[i]; arches.push({ x, half: spans[i] }, { x: -x, half: spans[i] }); x += spans[i]; }
  const hole = (x: number, half: number, down = 0, k = 1) => `M${n1(x - half * k)} ${n1(water)}V${n1(water - deck * 0.2)}A${n1(half * k)} ${n1((deckAt(x) + deck * 0.2 + deck * 0.19 + down - water) * -1)} 0 0 1 ${n1(x + half * k)} ${n1(water - deck * 0.2)}V${n1(water)}Z`;
  const edge = w / 2 + 170;
  const xs = range(41).map((i) => -edge + (i * edge) / 20);
  const top = (up: number) => xs.map((x) => `${n1(x)} ${n1(deckAt(x) - up)}`).join("L");
  const body = (up: number) => `M${n1(-edge)} ${n1(water)}L${top(up)}L${n1(edge)} ${n1(water)}Z`;
  inner.add(body(-6) + arches.map(({ x, half }) => hole(x - 15 * Math.tanh(x / 340), half, 5, 0.97)).join(""), { fill: "#CFCDD4", line: stoneLine, width: 1, hasHoles: true });
  sheet.add(body(0) + arches.map(({ x, half }) => hole(x, half)).join(""), { fill: "#F1EAE4", line: "#B4AFB6", width: 1.5, hasHoles: true });
  // wedge stones, courses
  sheet.add(arches.map(({ x, half }) => { const high = water - deck * 0.2 - (deckAt(x) + deck * 0.19); return range(17).map((i) => { const a = (Math.PI * (i + 0.5)) / 17; const [c, s] = [Math.cos(a), Math.sin(a)]; const foot = water - deck * 0.2; return seg(x - c * (half + 1), foot - s * (high + 1), x - c * (half + 9), foot - s * (high + 8)); }).join(""); }).join(""), { line: stoneLine, width: 1 });
  sheet.add(range(w / 9).map((i) => { const x = rnd(`rx${i}`, -w / 2 - 40, w / 2 + 40); const y = deckAt(x) + 9 + rnd(`ry${i}`) * deck * 0.62; const isFree = arches.every((arch) => { const k = Math.abs(x + 4 - arch.x) / (arch.half + 10); return k > 1 || y < water - deck * 0.2 - Math.sqrt(1 - k * k) * (water - deck * 0.39 - deckAt(arch.x)) - 10; }); return isFree ? `M${n1(x)} ${n1(y)}h${n1(rnd(`rl${i}`, 7, 13))}` : ""; }).join(""), { line: "#DACFC8", width: 1.1 });
  // cutwaters: a bright and a shaded side, a pointed cap, foot in the water
  for (const { x, half } of arches) for (const q of x === 0 ? [-1, 1] : [Math.sign(x)]) {
    const [cx, high] = [x + q * (half + pier), deck * 0.5];
    const nose = cx - 5 * Math.tanh(x / 400);
    sheet.add(poly([cx - pier, water], [cx - pier, water - high], [nose, water - high + 5], [nose, water + 5]), { fill: "#F8F3EE", line: stoneLine, width: 1.2 });
    sheet.add(poly([nose, water + 5], [nose, water - high + 5], [cx + pier, water - high], [cx + pier, water]), { fill: "#DCD5D5", line: stoneLine, width: 1.2 });
    sheet.add(poly([cx - pier - 1.5, water - high], [cx, water - high - deck * 0.17], [cx + pier + 1.5, water - high], [nose, water - high + 5.5]), { fill: "#EDE4DE", line: stoneLine, width: 1.2 });
    sheet.add(range(4).map((i) => { const y = water - high + 14 + i * high * 0.21; return seg(cx - pier, y - 3, nose, y) + seg(nose, y, cx + pier, y - 3); }).join(""), { line: "#CFC6C4", width: 0.8 });
  }
  // parapet with its coping
  sheet.add(`M${top(-5)}`, { line: "#D8CDC7", width: 1.6 }).add(`M${top(1)}`, { line: "#B4AFB6", width: 5 }).add(`M${top(1)}`, { line: "#FBF6F1", width: 3 });
  return deckAt;
};

/** The gate tower at the end of the bridge, about 150 high. */
const addTower = (sheet: Sheet, x: number, y: number) => {
  sheet.add(poly([x + 30, y], [x + 30, y - 92], [x + 44, y - 89], [x + 44, y]), { fill: "#DDD3D0", line: stoneLine, width: 1.3 });
  sheet.add(rect(x - 30, y - 94, 60, 96), { fill: "#F4EBE3", line: "#B4AFB6", width: 1.5 });
  sheet.add(`M${n1(x - 15)} ${n1(y)}V${n1(y - 24)}Q${n1(x - 14)} ${n1(y - 39)} ${n1(x)} ${n1(y - 44)}Q${n1(x + 14)} ${n1(y - 39)} ${n1(x + 15)} ${n1(y - 24)}V${n1(y)}Z`, { fill: "#D5D9E3", line: stoneLine, width: 1.3 });
  sheet.add(range(8).map((i) => { const b = i % 2 ? 9 : 6; return rect(x - 30, y - 92 + i * 11.5, b, 6) + rect(x + 30 - b, y - 92 + i * 11.5, b, 6); }).join(""), { fill: "#E2D5CD" });
  sheet.add([-13, 13].map((dx) => rect(x + dx - 4, y - 64, 8, 12)).join("") + rect(x - 3, y - 86, 6, 8), { fill: "#C9D3E3", line: "#FFFFFF", width: 1.4 });
  sheet.add(oval(x, y - 71, 8.5), { fill: "#FFFFFF", line: TONE.yellowDark, width: 1.4 }).add(seg(x, y - 71, x + 3.6, y - 74) + seg(x, y - 71, x - 1, y - 77), { line: "#8292AD", width: 1.2 });
  sheet.add(poly([x - 35, y - 92], [x - 13, y - 132], [x + 17, y - 132], [x + 46, y - 90]), { fill: TONE.roof, line: "#CFA797", width: 1.4 }).add(poly([x + 17, y - 132], [x + 46, y - 90], [x + 32, y - 92]), { fill: TONE.roofDark });
  sheet.add(range(4).map((i) => { const k = (i + 0.9) / 4.8; return seg(x - 13 - 22 * k, y - 132 + 40 * k, x + 17 + 17 * k, y - 132 + 40 * k); }).join(""), { line: "#D6B2A4", width: 0.9 }).add(seg(x - 13, y - 132, x - 13, y - 143) + seg(x + 17, y - 132, x + 17, y - 143), { line: TONE.yellowDark, width: 1.4 });
};
/** Small houses along the far bank, foot at y. */
const addBank = (sheet: Sheet, w: number, y: number, most: number) => {
  range(w / 47 + 1).forEach((i) => {
    const x = (i - w / 94) * 47 + rnd(`hx${i}`, -9, 9);
    if (i % 4 === 3) { addTree(sheet, x, y, most * rnd(`hy${i}`, 0.6, 0.8), `bank${i % 5}`); return; }
    const [b, high, roof] = [rnd(`hb${i}`, 15, 21), most * rnd(`hh${i}`, 0.42, 0.6), most * 0.3];
    sheet.add(rect(x - b, y - high, 2 * b, high), { fill: ["#FAF5EE", "#F3F6FB", "#F8EDE4", "#F1F6F1"][i % 4], line: TONE.mid, width: 1.1 });
    sheet.add(i % 2 ? poly([x - b - 3, y - high], [x, y - high - roof * 1.3], [x + b + 3, y - high]) : poly([x - b - 4, y - high], [x - b + 5, y - high - roof], [x + b - 5, y - high - roof], [x + b + 4, y - high]), { fill: i % 3 ? "#F0DCD3" : "#DEE5F0", line: "#D3BFB7", width: 1.1 });
    sheet.add([0.34, 0.68].map((k) => [-0.5, 0, 0.5].map((q) => rect(x + q * b * 1.1 - 2.4, y - high * (1 - k) - 6, 4.8, 7)).join("")).join(""), { fill: "#D3DEED" });
  });
};

/** The barge, waterline at y = 0, middle at x = 0, 430 long; it goes to the right. */
const BARGE = (() => {
  const s = new Sheet();
  // hull: deep loaded, flat, the bow rises; a band along its upper edge
  s.add("M-214 3Q-216 -10 -210 -21L-150 -18H138Q176 -19 208 -31Q210 -12 188 3Z", { fill: "#C7D3E6", line: "#92A3BF", width: 1.6 });
  s.add("M-215 3Q-215.500 -2 -214.500 -6H199Q195 -1 188 3Z", { fill: "#DDB5AC" });
  s.add("M-211 -19L-150 -16H138Q176 -17 207 -29", { line: "#FFFFFF", width: 2 });
  s.add(range(12).map((i) => `M${-186 + i * 29} -14V-7`).join(""), { line: "#B3C1D8", width: 1 });
  s.add([-130, -52, 26, 104].map((x) => oval(x, -10, 4.4, 4.8)).join(""), { fill: "#AEBBD0", line: "#92A3BF", width: 1.2 }); // tyres along the side
  s.add("M176 -20l7 -2l2 7l-6 3Z", { fill: "#AEBBD0", line: "#92A3BF", width: 1 }); // anchor
  // hold: coaming and curved hatch covers
  s.add("M-118 -17V-25H134V-18Z", { fill: "#E6EBF4", line: "#A3B2CB", width: 1.2 });
  s.add(range(9).map((i) => `M${-116 + i * 27.7} -25Q${-116 + i * 27.7 + 13.8} -34 ${-116 + (i + 1) * 27.7} -25Z`).join(""), { fill: "#EFE6D8", line: "#CBB99F", width: 1.2 });
  s.add(range(9).map((i) => `M${-110 + i * 27.7} -26.600Q${-102 + i * 27.7} -30.500 ${-96 + i * 27.7} -29.500`).join(""), { line: "#FFFFFF", width: 1.4 });
  // flat and wheelhouse at the stern, curtains, a tub of flowers, the car
  s.add("M-204 -20V-37H-140V-18Z", { fill: "#FBFCFE", line: "#A3B2CB", width: 1.4 }).add(range(4).map((i) => rect(-198 + i * 14.5, -33.5, 9.5, 8)).join(""), { fill: TONE.glass, line: "#A9B9D0", width: 0.9 }).add(range(4).map((i) => `M${-198 + i * 14.5} -33.500h3l-3 6ZM${-188.5 + i * 14.5} -33.500h-3l3 6Z`).join(""), { fill: "#FFFFFF" });
  s.add("M-208 -37H-136V-40H-208Z", { fill: "#C7D3E6", line: "#92A3BF", width: 1 });
  s.add("M-184 -40L-187 -62H-151L-148 -40Z", { fill: "#FBFCFE", line: "#A3B2CB", width: 1.4 }).add("M-183.500 -47L-185.300 -59H-176V-47ZM-173 -47V-59H-164V-47ZM-161 -47V-59H-153L-151.400 -47Z", { fill: "#CDDBEE", line: "#A9B9D0", width: 0.9 }).add("M-191 -62H-146V-65.500H-191Z", { fill: TONE.red, line: "#C58B85", width: 1 });
  s.add("M-168 -65V-82M-174 -72H-162M-204 -40V-58", { line: "#92A3BF", width: 1.7 }).add("M-134 -20L-133 -26Q-131 -31 -126 -31H-119", { line: "#92A3BF", width: 1 });
  s.add("M148 -20V-27Q149 -29 152 -29L156 -35Q157 -36.500 159 -36.500H167Q169 -36.500 170.500 -35L175 -29.500Q178 -29 178 -26V-23Z", { fill: "#C3DBCB", line: "#93B3A0", width: 1.1 }).add("M155 -29L158 -34H162V-29ZM164 -34H167.500L171.500 -29H164Z", { fill: "#EDF3FB" }).add(oval(154, -21.5, 3.2) + oval(172, -22.5, 3.2), { fill: "#A9B6CB", line: "#8494AF", width: 1 });
  s.add("M184 -23V-33M193 -26V-36M202 -29V-39M184 -32L202 -38M184 -28L202 -34M-212 -21V-31H-206", { line: "#92A3BF", width: 1.2 }).add("M190 -27V-52", { line: "#92A3BF", width: 1.6 }).add(oval(190, -53, 1.8), { fill: "#FFF0C2", line: "#92A3BF", width: 0.8 });
  s.add(range(4).map((i) => oval(-143 + i * 3.4, -42, 2)).join(""), { fill: TONE.red }).add(rect(-146, -41.5, 16, 3), { fill: TONE.wood });
  return s;
})();
const WAKE = range(4).map((i) => `M${-222 - i * 34} ${n1(3 + i * 2.4)}q-14 -3 -30 0`).join("") + "M196 2q12 1 22 5M200 -1q16 1 32 6";

const planRiver = (view: View) => {
  const { w, R, isShort } = view;
  const water = -(isShort ? R * 0.5 : 58 + (R - 180) * 0.42);
  const deck = isShort ? 118 : Math.min(112, 68 + (R - 180) * 0.2);
  const [bank, inner, bridge, near] = range(4).map(() => new Sheet());
  const free = R + water; // height above the water
  const deckAt = addBridge(inner, bridge, w, water, deck);
  addBank(bank, w, water - deck * 0.5, Math.min(free - deck * 0.5 - 8, isShort ? 112 : 92));
  if (free > deck + 150) addTower(bridge, -w * 0.31, deckAt(-w * 0.31));
  // lamps on the parapet
  const lamps = range(w / 118 + 1).map((i) => (i - w / 236) * 118 + 59).filter((x) => Math.abs(x + w * 0.31) > 60 || free <= deck + 150);
  if (free > deck + 40) bridge.add(lamps.map((x) => `M${n1(x)} ${n1(deckAt(x) - 2)}v-24`).join(""), { line: "#9FAEC6", width: 1.8 }).add(lamps.map((x) => `M${n1(x - 3)} ${n1(deckAt(x) - 26)}h6l1.500 -8h-9Z`).join(""), { fill: "#FFF1CC", line: "#9FAEC6", width: 1.1 });
  const hills = [
    { d: land(view, (x) => -water + free * 0.8 + free * 0.17 * waves(x, 3.4, 270), 40), from: "#DFE8F4", to: "#F5F8FC" },
    { d: land(view, (x) => -water + free * 0.6 + free * 0.13 * waves(x, 0.9, 200), 40), from: "#DCEAE4", to: "#F2F8F4" },
  ];
  const woods = new Sheet();
  range(w / 15).forEach((i) => { const x = -w / 2 + i * 15 + rnd(`k${i}`, -7, 7); addTree(woods, x, water - free * (0.52 + 0.13 * waves(x, 0.9, 200)), 24 + rnd(`kh${i}`) * 18, `k${i % 5}`); });
  // the near bank with reeds on both sides: only the corners, the middle stays open
  const reeds: { x: number; y: number; high: number; seed: number }[] = [];
  if (isShort) {
    near.add(`M${n1(w / 2 + 60)} -92Q${n1(w / 2 - 60)} -84 ${n1(w / 2 - 130)} -52T${n1(w / 2 - 330)} 14V80H${n1(w / 2 + 60)}Z`, { fill: "#DDEBDF", line: "#BCD3C2", width: 1.4 }).add(`M${n1(-w / 2 - 60)} -66Q${n1(-w / 2 + 40)} -62 ${n1(-w / 2 + 110)} -30T${n1(-w / 2 + 250)} 18V80H${n1(-w / 2 - 60)}Z`, { fill: "#DDEBDF", line: "#BCD3C2", width: 1.4 });
    range(17).forEach((i) => { const k = rnd(`q${i}`); reeds.push({ x: w / 2 - 20 - k * 250, y: -62 + k * 66 + rnd(`qy${i}`) * 14, high: rnd(`qh${i}`, 66, 118) * (1 - k * 0.3), seed: i }); });
    range(9).forEach((i) => { const k = rnd(`p${i}`); reeds.push({ x: -w / 2 + 14 + k * 170, y: -40 + k * 46, high: rnd(`ph${i}`, 54, 88), seed: 40 + i }); });
    // a wooden post with a rope, stones at the edge
    near.add([[w / 2 - 176, -30, 13], [w / 2 - 208, -16, 16], [w / 2 - 146, -46, 9], [-w / 2 + 128, -20, 12], [-w / 2 + 160, -5, 15]].map(([x, y, r]) => `M${n1(x - r)} ${n1(y)}q${n1(r * 0.2)} ${n1(-r * 0.9)} ${n1(r)} ${n1(-r * 0.9)}t${n1(r)} ${n1(r * 0.9)}Z`).join(""), { fill: "#E7E7EC", line: "#BCC5D3", width: 1.2 });
  } else if (-water > 95) {
    range(24).forEach((i) => { const q = i % 2 ? 1 : -1; const k = rnd(`q${i}`); reeds.push({ x: q * (w / 2 - k * 210), y: 6, high: rnd(`qh${i}`, 40, 74) * (1 - k * 0.4), seed: i }); });
  }
  return { water, deck, bank, inner, bridge, near, hills, woods, reeds, barge: isShort ? { y: water * 0.5, k: 1.02 } : { y: water * (-water > 95 ? 0.42 : 0.3), k: 0.86 } };
};

export const CalmRiver: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, id, opacity } = useCalm(props);
  const plan = useMemo(() => planRiver(view), [view]);
  const still = useMemo(() => {
    const [far, mid] = plan.hills;
    const { water, deck } = plan;
    const [left, wide] = [-view.w / 2 - 150, view.w + 300];
    const town = new Sheet().fade(far.d, far.from, far.to, { end: 0.6 }).fade(mid.d, mid.from, mid.to, { end: 0.6 }).put(plan.woods).add(rect(left, water - deck * 0.5 - 2, wide, deck * 0.5 + 2), { fill: "#E4EEE6" }).put(plan.bank).put(plan.inner).put(plan.bridge);
    const river = rect(left, water, wide, -water + 160);
    // the water, the town upside down in it, and more water over it the nearer it is
    return new Sheet().put(town).fade(river, "#D3E1F3", "#EEF4FC").mirror(town, water, 0.42).fade(river, "#D9E6F6", "#E9F1FB", { a: 0.12, end: 0.72 }).add(seg(left, water, left + wide, water), { line: "#B4C6E0", width: 1.4 });
  }, [plan, view]);
  if (!isOn) return null;
  const { water, barge, reeds } = plan;
  const around = view.w + 620;
  const x = -view.w / 2 - 310 + ((t * 0.62 + (view.isShort ? 590 : view.w * 0.42)) % around);
  const bob = Math.sin(t / 41) * 0.7;
  const place = `translate(${x.toFixed(2)} ${(barge.y + bob).toFixed(2)}) rotate(${(Math.sin(t / 63) * 0.12).toFixed(3)}) scale(${barge.k})`;
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={16} sheet={still} />
      <Plane t={t} view={view} from={16}>
        <defs><Spot id={`${id}l`} colour="#FFFFFF" a={0.55} /></defs>
        <ellipse cx={(view.w * 0.18 + Math.sin(t / 160) * 40).toFixed(2)} cy={n1(water * 0.62)} rx={n1(view.w * 0.3)} ry={n1(-water * 0.34)} fill={`url(#${id}l)`} />
        {/* long flat waves that come and go; nearer ones are longer */}
        {range(view.isShort ? 26 : 34).map((i) => {
          const life = 170 + rnd(`l${i}`) * 90;
          const p = ((t + rnd(`p${i}`) * life) % life) / life;
          const deep = (i + 0.6) / (view.isShort ? 26 : 34);
          const y = water * (1 - deep ** 1.25 * 1.04) + 5;
          const long = 22 + deep * 54;
          const cx = (rnd(`x${i}`) - 0.5) * view.w * 1.04 + p * 16;
          return <path key={i} d={`M${(cx - long).toFixed(2)} ${n1(y)}q${n1(long / 2)} ${n1(-1.4 - deep * 1.8)} ${n1(long)} 0t${n1(long)} 0`} fill="none" stroke={i % 3 ? "#FFFFFF" : "#B9CBE5"} strokeWidth={n1(1.1 + deep * 1.1)} opacity={(0.85 * Math.sin(Math.PI * p) ** 2).toFixed(3)} />;
        })}
        <g transform={`translate(${x.toFixed(2)} ${(barge.y - bob).toFixed(2)}) scale(${barge.k} ${-barge.k * 0.86})`} opacity="0.27"><Drawn sheet={BARGE} /></g>
        <g transform={place}><Drawn sheet={BARGE} /><path d={`M-168 -80${`L${n1(-168 + Math.cos(t / 26) * 8)} -80M-168 -80L${n1(-168 - Math.cos(t / 26) * 8)} -80`}`} stroke="#8494AF" strokeWidth="2.400" /></g>
        <path d={WAKE} transform={`translate(${x.toFixed(2)} ${n1(barge.y)}) scale(${barge.k})`} fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
      </Plane>
      {view.isShort && <StillPlane t={t} view={view} from={44} sheet={plan.near} />}
      <Plane t={t} view={view} from={44}>
        <g fill="none" strokeLinecap="round">
          {reeds.map((reed) => {
            const lean = windAt(t, reed.x, reed.seed * 0.05) * 5 + (reed.seed % 5) - 2;
            const [tx, ty] = [reed.x + lean, reed.y - reed.high];
            return (
              <g key={reed.seed}>
                <path d={`M${n1(reed.x)} ${n1(reed.y)}Q${n1(reed.x)} ${n1(reed.y - reed.high * 0.6)} ${tx.toFixed(2)} ${ty.toFixed(1)}M${n1(reed.x + 2)} ${n1(reed.y)}q-3 ${n1(-reed.high * 0.4)} ${(-13 + lean).toFixed(2)} ${n1(-reed.high * 0.66)}M${n1(reed.x + 1)} ${n1(reed.y)}q4 ${n1(-reed.high * 0.35)} ${(14 + lean).toFixed(2)} ${n1(-reed.high * 0.56)}`} stroke={reed.seed % 2 ? TREE.dark : "#C9DDCF"} strokeWidth="2.400" />
                {reed.seed % 3 !== 1 && <path d={`M${tx.toFixed(2)} ${ty.toFixed(1)}l${(-lean * 0.16).toFixed(2)} 17`} stroke="#CDB39F" strokeWidth="5.400" />}
              </g>
            );
          })}
        </g>
      </Plane>
    </Scenery>
  );
};
