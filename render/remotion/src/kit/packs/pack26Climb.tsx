import React, { useId } from "react";
import { useKitConfig } from "../clock";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { box, type Dot, n1, open, oval, plain, poly, type Sheet, sheetOf, smooth } from "./pack26Page";
import { running, soft } from "./packTiming";

/**
 * `payClimb`: a rack railway climbs from the valley to the summit, and the camera rises with it like a crane. The way is one long
 * hillside in world pixels (x to the right, y up is minus): meadow, forest, rock, snow, with a station for each step of a career.
 * What is far away sinks slower than what is near (parallax); the clouds start above the picture and end below the object, which
 * stood on the shoulder of the summit all the time. Times are ticks.
 */
const STEEP = Math.tan((19 * Math.PI) / 180); // a mountain railway may climb like this
const LONG = 2560; // way of the car, to the right
const STEP = 20;
const [SETS_OFF, BRAKES, SOFTLY] = [2, 126, 44]; // it runs up to speed and comes to rest within SOFTLY ticks
const [MEADOW_ENDS, TREES_END, SNOW_STARTS] = [760, 1720, 2150];
/** Height of the hillside, summed up from its slope: it has no corner anywhere and gets flat at the summit station. */
const HEIGHTS = (() => {
  const out = [0];
  for (let x = -1600; x < LONG + 1800; x += STEP) {
    const flat = 1 - soft(x, LONG - 200, LONG + 60);
    out.push(out[out.length - 1] - STEP * (STEEP + 0.05 * Math.sin(x / 190) + 0.03 * Math.sin(x / 83 + 1)) * flat + STEP * 0.5 * soft(x, LONG + 760, LONG + 1100));
  }
  const zero = out[80];
  return out.map((v) => v - zero);
})();
const slopeY = (x: number) => {
  const at = Math.min(HEIGHTS.length - 1.001, Math.max(0, (x + 1600) / STEP));
  const i = Math.floor(at);
  const k = at - i;
  const [a, b, c, d] = [HEIGHTS[Math.max(0, i - 1)], HEIGHTS[i], HEIGHTS[i + 1], HEIGHTS[Math.min(HEIGHTS.length - 1, i + 2)]];
  return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
};
const wayAt = (t: number) => (LONG * running(t, SETS_OFF, BRAKES, SOFTLY)) / (BRAKES - SETS_OFF);
/** How high the camera is: 0 in the valley, 1 at the summit. */
const riseAt = (t: number) => Math.min(1, slopeY(wayAt(t)) / slopeY(LONG));
const STATIONS = [["EINSTIEG", 96], ["ERFAHRUNG", 880], ["EXPERTE", 1700], ["LEITUNG", LONG + 40]] as const;

/* ------------------------------------------------------------------ what grows and lies on the hillside, worked out once */
type Plant = { x: number; y: number; h: number; kind: "fir" | "bush" | "rock" | "tuft" };
const grown = (isNear: boolean): Plant[] => range(isNear ? 120 : 150).flatMap((i): Plant[] => {
  const key = isNear ? "cln" : "clf";
  const x = -900 + (i + pick(i, `${key}x`) * 0.9) * (isNear ? 40 : 31);
  if (x > LONG + 1400) return [];
  const forest = soft(x, MEADOW_ENDS - 380, MEADOW_ENDS + 60) * (1 - soft(x, TREES_END - 260, TREES_END + 180));
  const luck = pick(i, `${key}l`);
  const y = isNear ? mix(58, 128, pick(i, `${key}y`)) : mix(-2, -10, pick(i, `${key}y`));
  if (STATIONS.some(([, at]) => Math.abs(x - at) < (isNear ? 60 : 185))) return isNear && luck < 0.5 ? [{ x, y, h: 16, kind: "tuft" }] : [];
  if (luck < 0.1 + forest * 0.86) return [{ x, y, h: mix(isNear ? 92 : 66, isNear ? 138 : 122, pick(i, `${key}h`)) * (x > TREES_END - 200 ? 0.66 : 1), kind: "fir" }];
  if (x > TREES_END - 100) return luck < 0.62 ? [{ x, y, h: mix(16, 46, pick(i, `${key}h`)), kind: "rock" }] : [];
  return [luck < 0.5 ? { x, y, h: mix(14, 34, pick(i, `${key}h`)), kind: "bush" } : { x, y, h: 16, kind: "tuft" }];
}).sort((a, b) => a.y - b.y);
const [FAR_PLANTS, NEAR_PLANTS] = [grown(false), grown(true)];
/** A fir: outline, its light side, its trunk. */
const fir = (x: number, y: number, h: number): [string, string, string] => {
  const w = h * 0.3;
  const right: Dot[] = [[0, 1], [0.5, 0.66], [0.24, 0.69], [0.78, 0.4], [0.4, 0.44], [1, 0.12]];
  const at = ([u, v]: Dot, side: number): Dot => [x + side * u * w, y - v * h];
  return [
    `${open(right.map((q) => at(q, 1)))}Q${n1(x)} ${n1(y - h * 0.03)} ${n1(x - w)} ${n1(y - h * 0.12)}L${open([...right].reverse().slice(1, -1).map((q) => at(q, -1))).slice(1)}Z`,
    poly([[0, 0.93], [0.34, 0.69], [0.14, 0.7], [0.6, 0.42], [0.28, 0.45], [0.8, 0.15], [0.2, 0.11]].map(([u, v]) => at([u, v], -1))),
    box(x - w * 0.13, y - h * 0.1, w * 0.26, h * 0.12),
  ];
};

/* ------------------------------------------------------------------ clouds */
type Puff = { x: number; y: number; r: number };
/** Clouds as balls on a flat foot; all clouds of a layer share three paths: shade, body, light. */
const Clouds: React.FC<{ puffs: readonly Puff[]; opacity?: number; seed?: number }> = ({ puffs, opacity = 1, seed = 0 }) => {
  const { width, height } = useKitConfig();
  // balls outside the picture are left out before they are drawn
  const balls = puffs.flatMap(({ x, y, r }, i) => range(6).map((j) => { const u = (j / 5) * 2 - 1; const q = r * (1 - 0.5 * u * u) * mix(0.72, 1.06, pick((i + seed) * 9 + j, "pfr")); return { x: x + u * r * 1.75, y: y - q * 0.36, rx: q * 0.92, ry: q * 0.72 }; })).filter((c) => c.x > -c.rx && c.x < width + c.rx + 12 && c.y > -c.ry && c.y < height + c.ry + 20);
  if (!balls.length) return null;
  const draw = (dx: number, dy: number, k: number) => balls.map((c) => oval(c.x + dx, c.y + dy, c.rx * k, c.ry * k)).join("");
  // thin mist needs no shade, and a group with its own opacity would cost a layer of the whole page
  if (opacity < 1) return <><path d={draw(0, 0, 1)} fill="#E4EBF9" opacity={n1(opacity * 0.62)} /><path d={draw(-9, -17, 0.84)} fill="#FFFFFF" opacity={n1(opacity * 0.8)} /></>;
  return <g><path d={draw(0, 0, 1)} fill="#C9D3EC" /><path d={draw(-4, -9, 0.95)} fill="#EAF0FB" /><path d={draw(-9, -17, 0.84)} fill="#FFFFFF" /></g>;
};

/* ------------------------------------------------------------------ far away */
type Ridge = { u: number; h: number }[];
const ridgeOf = (seed: number, n: number, low: number, high: number): Ridge => range(n + 1).map((i) => ({ u: (i + (i % 2 ? mix(-0.2, 0.2, pick(i, `rg${seed}`)) : 0)) / n, h: i % 2 ? mix(low + (high - low) * 0.45, high, pick(i, `rh${seed}`)) : mix(low, low + (high - low) * 0.35, pick(i, `rh${seed}`)) }));
const [RIDGE_FAR, RIDGE_NEAR] = [ridgeOf(3, 14, 60, 210), ridgeOf(8, 10, 50, 170)];
const Mountains: React.FC<{ ridge: Ridge; x: number; wide: number; y: number; fill: string; shade: string; snow: string; cap: number; deep: number }> = ({ ridge, x, wide, y, fill, shade, snow, cap, deep }) => {
  const dots = ridge.map(({ u, h }): Dot => [x + u * wide, y - h]);
  const tops = range(ridge.length).filter((i) => i % 2 && i < ridge.length - 1);
  return (
    <g>
      <path d={`${open(dots)}V${n1(y + deep)}H${n1(x)}Z`} fill={fill} />
      {/* the side away from the sun, and snow on the tops */}
      <path d={tops.map((i) => { const [p, q] = [dots[i], dots[i + 1]]; return poly([p, q, [q[0] - 6, q[1] + 70], [p[0] + 12, p[1] + ridge[i].h * 0.72], [p[0] - 9, p[1] + ridge[i].h * 0.4]]); }).join("")} fill={shade} opacity="0.7" />
      <path d={tops.filter((i) => ridge[i].h > cap).map((i) => { const p = dots[i]; const at = (a: Dot, k: number): Dot => [mix(p[0], a[0], k), mix(p[1], a[1], k)]; const [l, r] = [at(dots[i - 1], 0.4), at(dots[i + 1], 0.4)]; return poly([p, r, [mix(p[0], r[0], 0.5), r[1] - 5], [p[0] + 3, r[1] + 12], [mix(p[0], l[0], 0.55), l[1] - 6], l]); }).join("")} fill={snow} />
    </g>
  );
};
/** The village in the valley: roofs, a church with an onion dome as in the Alps, a lake. */
const Valley: React.FC<{ id: string; x: number; y: number; wide: number; t: number; deep: number }> = ({ id, x, y, wide, t, deep }) => {
  const houses = range(9).map((i) => ({ x: x + 60 + i * 47 + pick(i, "vhx") * 14, y: y + 34 + pick(i, "vhy") * 26, w: mix(26, 38, pick(i, "vhw")) }));
  const [far, down] = [x - 700 - wide * 0.8, `V${n1(y + deep)}H${n1(x - 700 - wide * 0.8)}Z`];
  return (
    <g>
      <path d={smooth([[far, y + 40], [x - 700, y + 60], [x - 380, y + 14], [x - 60, y + 40], [x + 260, y - 12], [x + 620, y + 26], [x + wide, y - 30], [x + wide + 500, y + 30]]) + down} fill={`url(#${id}green)`} />
      <path d={smooth([[far, y + 100], [x - 700, y + 130], [x - 200, y + 96], [x + 240, y + 118], [x + 700, y + 84], [x + wide + 500, y + 128]]) + down} fill={`url(#${id}green)`} />
      <path d={`M${n1(x - 210)} ${n1(y + 104)}Q${n1(x - 60)} ${n1(y + 76)} ${n1(x + 90)} ${n1(y + 100)}Q${n1(x + 150)} ${n1(y + 128)} ${n1(x + 10)} ${n1(y + 138)}Q${n1(x - 190)} ${n1(y + 144)} ${n1(x - 210)} ${n1(y + 104)}Z`} fill="#8CC4F2" />
      <path d={range(5).map((i) => `M${n1(x - 150 + i * 44 + Math.sin(t * 0.03 + i) * 6)} ${n1(y + 100 + (i % 3) * 11)}h${26 + i * 4}`).join("")} stroke="#E3F3FF" strokeWidth="3.600" />
      <path d={houses.map((h) => box(h.x, h.y - h.w * 0.6, h.w, h.w * 0.62)).join("") + box(x + 262, y - 24, 22, 58)} fill="#FFF7EA" /><path d={houses.map((h) => poly([[h.x - 5, h.y - h.w * 0.56], [h.x + h.w / 2, h.y - h.w * 1.08], [h.x + h.w + 5, h.y - h.w * 0.56]])).join("")} fill="#D9765C" />
      <path d={`M${n1(x + 258)} ${n1(y - 24)}Q${n1(x + 256)} ${n1(y - 40)} ${n1(x + 269)} ${n1(y - 48)}L${n1(x + 273)} ${n1(y - 66)}L${n1(x + 277)} ${n1(y - 48)}Q${n1(x + 290)} ${n1(y - 40)} ${n1(x + 288)} ${n1(y - 24)}Z`} fill="#4F8F7A" />
    </g>
  );
};

/* ------------------------------------------------------------------ the hillside with track, stations and car */
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
const Station: React.FC<{ x: number; name: string; isTop: boolean }> = ({ x, name, isTop }) => {
  const wide = name.length * 25 + 46;
  return (
    <g transform={`translate(${n1(x)} ${n1(slopeY(x))})`} stroke={INK}>
      <path d={`M${-wide / 2 - 8} -16H${wide / 2 + 8}V-3L${-wide / 2 - 8} ${n1(wide * STEEP * (isTop ? 0.15 : 0.9))}Z`} fill="#D8CDBD" strokeWidth="4" /><path d={`M${-wide / 2 - 4} -12H${wide / 2 + 4}`} stroke="#FFFFFF" strokeWidth="3.600" />
      <path d={box(-wide / 2 + 18, -150, 9, 136) + box(wide / 2 - 27, -150, 9, 136)} fill="#8E9BB5" strokeWidth="3.600" />
      <rect x={-wide / 2} y={-188} width={wide} height={68} rx="9" fill="#1F6FEB" strokeWidth="5" /><rect x={-wide / 2 + 7} y={-181} width={wide - 14} height={54} rx="5" fill="none" stroke="#FFFFFF" strokeWidth="3" />
      <text y={-136} fontSize="50" letterSpacing="2.500" fill="#FFFFFF" {...LETTERS}>{name}</text>
      {isTop && <path d={`M${-wide / 2 - 2} -189Q${-wide / 4} -204 0 -198Q${wide / 4} -206 ${wide / 2 + 2} -189Z`} fill="#FFFFFF" strokeWidth="4" />}
    </g>
  );
};
/** The rack car: red and cream, big windows for the view, its floor parallel to the track. Its rails are at y = 6. */
const Car: React.FC<{ way: number }> = ({ way }) => (
  <g stroke={INK}>
    <path d="M-112 -20H112L106 -6H-106Z" fill="#3B4763" strokeWidth="4.500" />
    <path d="M-122 -26Q-124 -96 -108 -110Q-100 -118 -84 -118H92Q112 -118 120 -92L126 -44Q127 -26 114 -22H-116Q-122 -22 -122 -26Z" fill="#DD3B36" strokeWidth="5.500" />
    <path d="M-118 -52H124L121 -74L117 -92Q112 -112 94 -114H-84Q-100 -114 -106 -106Q-117 -92 -118 -52Z" fill="#FFF3DD" stroke="none" />
    <path d="M-120 -50H125" strokeWidth="4" /><path d="M-114 -34H116" stroke="#FF8F86" strokeWidth="5" />
    <path d="M-107 -60Q-106 -90 -98 -98H-66V-60ZM-56 -98H-20V-60H-56ZM26 -98H60V-60H26ZM70 -98H94Q104 -96 109 -80L112 -60H70Z" fill="#B4DBFA" strokeWidth="4" /><path d="M-10 -100H16V-26H-10ZM3 -100V-26" fill="#CFE8FB" strokeWidth="4" />
    <path d="M-98 -66L-82 -94M-48 -66L-32 -94M34 -66L50 -94M78 -66L92 -92" stroke="#FFFFFF" strokeWidth="5" />
    <path d="M-90 -118H84L78 -128H-84Z" fill="#B9C3D6" strokeWidth="4" /><path d="M-30 -128L-10 -150H18" fill="none" strokeWidth="4.500" /><circle cx="117" cy="-40" r="6" fill="#FFF1B0" strokeWidth="3.600" />
    {[-72, 72].map((x) => <g key={x} transform={`translate(${x} -9) rotate(${n1((way / 15) * (180 / Math.PI))})`}><circle r="15" fill="#8E9BB5" strokeWidth="4.500" /><path d="M-10 0H10M0 -10V10" stroke="#E6ECF6" strokeWidth="3.600" /><circle r="4" fill={INK} stroke="none" /></g>)}
  </g>
);
/** The hillside is long and only a part of it is in the picture: it is drawn in pieces that never change, those outside are left out. */
const PIECE = 480;
const [EDGE_LEFT, PIECES] = [-960, 11];
type PieceNo = { no: number };
const pieceOf = (no: number) => [EDGE_LEFT + no * PIECE, EDGE_LEFT + (no + 1) * PIECE];
const Plants = React.memo<{ list: readonly Plant[] } & PieceNo>(({ list, no }) => {
  const [from, to] = pieceOf(no);
  const seen = list.filter(({ x }) => x >= from && x < to).map((p) => ({ ...p, y: slopeY(p.x) + p.y }));
  const of = (kind: Plant["kind"]) => seen.filter((p) => p.kind === kind);
  const firs = of("fir").map((p) => fir(p.x, p.y, p.h));
  const tufts = of("tuft");
  return (
    <g>
      <path d={of("bush").map(({ x, y, h }) => `M${n1(x - h)} ${n1(y)}q${n1(-h * 0.1)} ${n1(-h * 0.7)} ${n1(h * 0.5)} ${n1(-h * 0.7)}q${n1(h * 0.4)} ${n1(-h * 0.6)} ${n1(h * 0.9)} 0q${n1(h * 0.7)} 0 ${n1(h * 0.6)} ${n1(h * 0.7)}Z`).join("")} fill="#4FAE62" stroke={INK} strokeWidth="3.600" />
      <path d={tufts.map(({ x, y }) => `M${n1(x - 8)} ${n1(y)}l-5 -13M${n1(x)} ${n1(y)}v-17M${n1(x + 8)} ${n1(y)}l5 -12`).join("")} stroke="#2C7F4B" strokeWidth="3.600" fill="none" /><path d={tufts.filter((p) => p.x < TREES_END).map((p) => oval(p.x, p.y - 21, 5.5)).join("")} fill="#FFD84D" stroke={INK} strokeWidth="2.200" />
      <path d={of("rock").map(({ x, y, h }) => poly([[x - h, y + 4], [x - h * 0.7, y + 4 - h * 0.7], [x - h * 0.1, y + 4 - h], [x + h * 0.6, y + 4 - h * 0.6], [x + h, y + 4]])).join("")} fill="#C9CFDC" stroke={INK} strokeWidth="3.600" /><path d={of("rock").map(({ x, y, h }) => poly([[x - h * 0.1, y + 5 - h], [x + h * 0.6, y + 4 - h * 0.6], [x + h, y + 2], [x + h * 0.2, y + 2]])).join("")} fill="#8F9AB0" />
      <path d={firs.map((f) => f[2]).join("")} fill="#7A4E2B" stroke={INK} strokeWidth="3" /><path d={firs.map((f) => f[0]).join("")} fill="#1F7A50" stroke={INK} strokeWidth="3.800" /><path d={firs.map((f) => f[1]).join("")} fill="#49B072" />
    </g>
  );
});
Plants.displayName = "Plants";
/** A pennant in the wind of the summit: waves run from the pole to its tip. */
const pennant = (x: number, y: number, t: number) => {
  const at = (i: number, s: number): Dot => { const u = i / 12; return [x + u * 92, y + s * 17 * (1 - u * 0.75) + Math.sin(u * 5.2 - t * 0.16) * 8 * u + u * 6]; };
  return poly([...range(13).map((i) => at(i, -1)), ...range(13).map((i) => at(12 - i, 1))]);
};
const FLAG = LONG + 420;
/** Ground, track bed, sleepers, two rails and the rack with its teeth between them. */
const Ground = React.memo<{ id: string } & PieceNo>(({ id, no }) => {
  const [from] = pieceOf(no);
  const line = (down: number, over = 0) => range(PIECE / 20 + 1).map((i): Dot => { const x = from + i * 20 + (i ? 0 : -over); return [x, slopeY(x) + down]; });
  const ground = line(0, 3); // a little under the piece before it, so that no seam shows
  const ties = range(PIECE / 24).map((i) => { const x = from + i * 24; const y = slopeY(x); return `M${n1(x - 4)} ${n1(y - 5)}L${n1(x + 5)} ${n1(y + 21)}`; }).join("");
  const teeth = range(PIECE / 24).map((i) => { const x = from + 12 + i * 24; return `M${n1(x)} ${n1(slopeY(x) + 10)}h11`; }).join("");
  return (
    <g>
      <path d={`${open(ground)}V${n1(ground[ground.length - 1][1] + 900)}L${from - 3} ${n1(ground[0][1] + 900)}Z`} fill={`url(#${id}hill)`} /><path d={open(ground)} stroke={INK} strokeWidth="5" fill="none" />
      <path d={range(3).map((i) => { const [x, down] = [from + 40 + i * 150 + pick(no * 3 + i, "grx") * 60, i % 2 ? 96 : 44]; return open(range(5).map((n): Dot => [x + n * 20, slopeY(x + n * 20) + down])); }).join("")} fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.28" />
      <path d={`${open(line(1, 3))}L${open([...line(27, 3)].reverse()).slice(1)}Z`} fill="#A79E98" /><path d={open(line(27))} stroke={INK} strokeWidth="3.600" fill="none" />
      <path d={ties} stroke="#5B3D27" strokeWidth="8" strokeLinecap="butt" /><path d={open(line(10))} stroke={INK} strokeWidth="4.500" fill="none" /><path d={teeth} stroke={INK} strokeWidth="4" />
      <path d={open(line(1)) + open(line(20))} stroke={INK} strokeWidth="9" fill="none" /><path d={open(line(0)) + open(line(19))} stroke="#DCE4F0" strokeWidth="4" fill="none" />
    </g>
  );
});
Ground.displayName = "Ground";
const Cairn = () => <g transform={`translate(${FLAG} ${n1(slopeY(FLAG))})`} stroke={INK}><path d="M-74 4L-46 -34L-20 -46L8 -78L36 -44L70 -30L92 4Z" fill="#C9CFDC" strokeWidth="4.500" /><path d="M8 -76L36 -44L70 -30L90 2H30L22 -36Z" fill="#8F9AB0" stroke="none" /><path d="M-30 -42L8 -80L36 -46L20 -50L8 -40L-8 -48Z" fill="#FFFFFF" strokeWidth="3.600" /></g>;
const Railway: React.FC<{ id: string; way: number; t: number; left: number; right: number }> = ({ id, way, t, left, right }) => {
  const seen = range(PIECES).filter((no) => pieceOf(no)[1] > left - 90 && pieceOf(no)[0] < right + 90);
  const tilt = (Math.atan((slopeY(way + 70) - slopeY(way - 70)) / 140) * 180) / Math.PI;
  return (
    <g>
      {way > LONG * 0.6 && <g transform={`translate(${FLAG} ${n1(slopeY(FLAG))})`} stroke={INK}><path d="M8 -70V-168" strokeWidth="8" /><path d="M8 -70V-168" stroke="#E6ECF6" strokeWidth="3" /><path d={pennant(12, -148, t)} fill="#1F6FEB" strokeWidth="4.500" /></g>}
      {seen.map((no) => <Plants key={no} no={no} list={FAR_PLANTS} />)}
      {STATIONS.filter(([, x]) => x > left - 200 && x < right + 200).map(([name, x]) => <Station key={name} x={x} name={name} isTop={x > LONG} />)}
      {seen.map((no) => <Ground key={no} no={no} id={id} />)}
      {FLAG < right + 120 && <Cairn />}
      <g transform={`translate(${n1(way)} ${n1(slopeY(way) + 13)}) rotate(${tilt.toFixed(3)})`}><ellipse cx="6" cy="4" rx="116" ry="8" fill={INK} opacity="0.25" /><Car way={way} /></g>
      {seen.map((no) => <Plants key={no} no={no} list={NEAR_PLANTS} />)}
    </g>
  );
};

/* ------------------------------------------------------------------ the summit behind the object */
const Summit: React.FC<{ id: string; sheet: Sheet }> = ({ id, sheet: { words, middle: x, foot, object: { size: s, y: top }, isShort } }) => {
  const h = foot - Math.max(isShort ? 306 : 40, top - s * 0.1);
  const p = (u: number, v: number): Dot => [x + u * s, foot - v * h];
  const end = words.top + (isShort ? 34 : 20);
  // its foot goes over into the clouds: every colour fades by itself, which costs far less than a mask
  const TINTS = { rock: "#C9D2E6", shade: "#AEB9D3", line: "#7C88A8", snow: "#FFFFFF" };
  const tint = (name: keyof typeof TINTS) => `url(#${id}s${name})`;
  const ridge = [p(-1.5, -0.42), p(-1.12, -0.02), p(-0.8, 0.16), p(-0.66, 0.36), p(-0.42, 0.5), p(-0.2, 0.82), p(0.06, 0.92), p(0.24, 1), p(0.4, 0.84), p(0.52, 0.62), p(0.7, 0.5), p(0.86, 0.26), p(1.14, 0.06), p(1.5, -0.42)];
  return (
    <g>
      {(Object.keys(TINTS) as (keyof typeof TINTS)[]).map((name) => <linearGradient key={name} id={`${id}s${name}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={n1(foot - s * 0.02)} y2={n1(end)}><stop offset="0" stopColor={TINTS[name]} /><stop offset="1" stopColor={TINTS[name]} stopOpacity="0" /></linearGradient>)}
      <path d={`${open(ridge)}V${n1(foot + s * 0.5)}H${n1(x - 1.5 * s)}Z`} fill={tint("rock")} stroke={tint("line")} strokeWidth="5" />
      <path d={poly([p(0.24, 1), p(0.4, 0.84), p(0.52, 0.62), p(0.7, 0.5), p(0.86, 0.26), p(1.14, 0.06), p(1.5, -0.42), p(0.62, -0.42), p(0.44, 0.02), p(0.36, 0.34), p(0.24, 0.6)])} fill={tint("shade")} />
      <path d={poly([p(-0.42, 0.5), p(-0.2, 0.82), p(0.06, 0.92), p(0.24, 1), p(0.4, 0.84), p(0.52, 0.62), p(0.45, 0.6), p(0.38, 0.68), p(0.3, 0.56), p(0.2, 0.7), p(0.08, 0.58), p(-0.04, 0.7), p(-0.18, 0.54), p(-0.28, 0.58)])} fill={tint("snow")} stroke={tint("line")} strokeWidth="3" />
      <path d={poly([p(-1.12, -0.02), p(-0.8, 0.16), p(-0.72, 0.28), p(-0.64, 0.1), p(-0.8, 0.02)]) + poly([p(0.7, 0.5), p(0.86, 0.26), p(1.04, 0.12), p(0.86, 0.12), p(0.74, 0.28)])} fill={tint("snow")} opacity="0.95" />
      <path d={open([p(-0.6, 0.3), p(-0.5, 0.1), p(-0.56, -0.1)]) + open([p(-0.9, 0.02), p(-0.84, -0.14)]) + open([p(0.6, 0.36), p(0.66, 0.14), p(0.6, -0.04)]) + open([p(0.94, 0.06), p(0.98, -0.12)])} fill="none" stroke={tint("line")} strokeWidth="4" />
      {/* the shoulder it stands on, with a rim of snow */}
      <path d={poly([p(-0.86, -0.2), p(-0.66, -0.015), p(-0.4, 0.02), p(0, 0.008), p(0.42, 0.02), p(0.68, -0.015), p(0.88, -0.2)])} fill={tint("snow")} /><path d={open([p(-0.8, -0.12), p(-0.66, -0.015), p(-0.4, 0.02), p(0, 0.008), p(0.42, 0.02), p(0.68, -0.015), p(0.8, -0.12)])} fill="none" stroke={tint("line")} strokeWidth="4" />
    </g>
  );
};

export const PayClimb: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plain(useId());
  if (!isOn) return null;
  const sheet = sheetOf(props.zone, W, H);
  const { isShort, words, near, middle, foot, object } = sheet;
  const come = soft(t, -8, 20);
  const way = wayAt(t);
  const p = riseAt(t);
  // the car stays about here in the picture, the world goes by
  const z = isShort ? Math.min(1, (H - near) / 560) : 0.9;
  const [px, py] = isShort ? [W * 0.36, H - 172 * z] : [Math.min(330, words.left + 90), words.top - 74];
  const high = -slopeY(LONG) * z;
  // on 16:9 the ranges and the valley end above the words, so that these stand on calm ground
  const [far, sinks] = isShort ? [near + 250, high] : [words.top - 130, 40];
  const spread = W + 500;
  const sink = (d: number) => -d * (1 - p); // clouds: they come from so much higher than where they end
  const row = (n: number, key: string, y: (i: number) => number, small: number, big: number): Puff[] => range(n).map((i) => ({ x: ((i + 0.5) / n) * (W + 280) - 140 + Math.sin(t * 0.011 + i * 2) * 16, y: y(i), r: mix(small, big, pick(i, key)) }));
  const below = row(isShort ? 7 : 11, "c1r", (i) => words.top + (isShort ? 34 : 26) + (i % 2) * 30 + sink(isShort ? 420 : 300), 84, 128);
  const under = row(isShort ? 5 : 8, "c2r", (i) => (isShort ? near + 230 : words.top - 60) + (i % 2) * 44 + sink(isShort ? 1050 : 520), 92, 142);
  // on 16:9 the hillside is on the left: there the clouds end behind it, so that the car is seen all the way
  const isBehind = ({ x }: Puff) => !isShort && x < middle - object.size * 0.6;
  const front = row(isShort ? 3 : 5, "c4r", (i) => H - 10 + (i % 2) * 22 + sink(isShort ? 1500 : 900), 70, 110);
  const lone: Puff[] = range(4).map((i) => ({ x: ((((i + pick(i, "c3x") * 0.5) / 4) * spread + t * 0.22 * mix(0.8, 1.6, pick(i, "c3v"))) % spread) - 250, y: mix(object.y + 10, foot - 90, pick(i, "c3y")) + sink(150), r: mix(34, 60, pick(i, "c3r")) }));
  const mist: Puff[] = range(isShort ? 5 : 4).map((i) => ({ x: ((i * 0.27 + 0.1) % 1) * (isShort ? W : middle) + Math.sin(i * 5) * 40 - (p - 0.5) * 260, y: mix(isShort ? near + 110 : 200, isShort ? H - 60 : words.top - 40, (i * 0.618) % 1) + (p - 0.5) * 620, r: mix(76, 120, pick(i, "c5r")) }));
  const inCloud = soft(p, 0.3, 0.5) * (1 - soft(p, 0.62, 0.84));
  const sun = soft(p, 0.5, 0.86);
  const [sx, sy] = isShort ? [W * 0.17, Math.max(400, object.y + 40)] : [W * 0.3, 150];
  // mask for 16:9, no larger than needed: a mask costs by its area
  const hillArea = { x: 0, y: 0, width: n1(middle - object.size * 0.4), height: n1(words.top + 46) };
  return (
    <Full opacity={seen * come}>
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1"><stop offset="0" stopColor="#7DB9F7" stopOpacity="0.5" /><stop offset="0.5" stopColor="#A9D3FB" stopOpacity="0.42" /><stop offset="1" stopColor="#D5EAFE" stopOpacity="0.5" /></linearGradient>
        <radialGradient id={`${id}sun`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="640"><stop offset="0.1" stopColor="#FFE59A" stopOpacity="0.85" /><stop offset="0.5" stopColor="#FFEFBF" stopOpacity="0.4" /><stop offset="1" stopColor="#FFF6DA" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}far`} x2="0" y2="1"><stop offset="0" stopColor="#AFC1E8" /><stop offset="0.6" stopColor="#D3DFF6" stopOpacity="0.8" /><stop offset="1" stopColor="#E9F0FC" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}mid`} x2="0" y2="1"><stop offset="0" stopColor="#8FAFD8" /><stop offset="0.7" stopColor="#B9D6D9" /><stop offset="1" stopColor="#CFE6D6" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}green`} x2="0" y2="1"><stop offset="0" stopColor="#A2D59C" /><stop offset="0.5" stopColor="#8CCB8B" stopOpacity="0.85" /><stop offset="1" stopColor="#8CCB8B" stopOpacity={isShort ? 0.7 : 0} /></linearGradient>
        <linearGradient id={`${id}hill`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={LONG} y2="0"><stop offset="0" stopColor="#7ED37F" /><stop offset={MEADOW_ENDS / LONG} stopColor="#4DAF67" /><stop offset={(TREES_END - 200) / LONG} stopColor="#5FA477" /><stop offset={(TREES_END + 160) / LONG} stopColor="#AEB6C6" /><stop offset={SNOW_STARTS / LONG} stopColor="#D5DCEA" /><stop offset="1" stopColor="#F6F9FE" /></linearGradient>
        {!isShort && (
          <>
            {/* on 16:9 the hillside runs out into the clouds before the object and above the words */}
            <linearGradient id={`${id}side`} gradientUnits="userSpaceOnUse" x1={n1(middle - object.size * 1.2)} x2={n1(middle - object.size * 0.4)}><stop offset="0" stopColor="#FFF" /><stop offset="1" stopColor="#000" /></linearGradient>
            <linearGradient id={`${id}foot`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={n1(words.top - 40)} y2={n1(words.top + 46)}><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" /></linearGradient>
            <mask id={`${id}out`} maskUnits="userSpaceOnUse" {...hillArea}><rect {...hillArea} fill={`url(#${id}side)`} /><rect {...hillArea} fill={`url(#${id}foot)`} /></mask>
          </>
        )}
      </defs>
      <rect x="-40" y="-40" width={W + 80} height={H + 80} fill={`url(#${id}sky)`} opacity={n1(mix(0.25, 1, p))} />
      <g transform={`translate(${n1(sx)} ${n1(sy)})`} opacity={n1(sun)}>
        <path d={range(9).map((i) => { const a = (i / 9) * Math.PI * 2 + t * 0.0022; const w = i % 2 ? 0.1 : 0.17; return poly([[0, 0], [Math.cos(a - w) * 900, Math.sin(a - w) * 900], [Math.cos(a + w) * 900, Math.sin(a + w) * 900]]); }).join("")} fill={`url(#${id}sun)`} opacity="0.75" />
        <circle r={n1(mix(60, 78, sun))} fill="#FFE59A" /><circle r={n1(mix(50, 62, sun))} fill="#FFF6D2" />
      </g>
      {/* far ranges sink slowly, the valley faster */}
      <Mountains ridge={RIDGE_FAR} x={-80 - p * 40} wide={W + 220} y={far + p * sinks * 0.09} fill={`url(#${id}far)`} shade="#94A9D6" snow="#FFFFFF" cap={120} deep={isShort ? 420 : 120} />
      <Mountains ridge={RIDGE_NEAR} x={-160 - p * 90} wide={W + 420} y={far + 50 + p * sinks * 0.2} fill={`url(#${id}mid)`} shade="#7596C6" snow="#F4F8FF" cap={130} deep={isShort ? 420 : 74} />
      {p < 0.75 && <g opacity={n1(1 - soft(p, 0.4, 0.7))}><Valley id={id} deep={isShort ? 640 : 150} x={(isShort ? 60 : 1200) - p * 160} y={(isShort ? far : words.top - 140) + p * sinks * 0.5} wide={W} t={t} /></g>}
      {/* the summit comes out of the clouds */}
      <g opacity={n1(soft(p, 0.34, 0.6))}><Summit id={id} sheet={sheet} /></g>
      <Clouds puffs={lone} seed={40} />
      <Clouds puffs={under} seed={20} />
      {!isShort && <><Clouds puffs={below.filter(isBehind)} /><Clouds puffs={front} seed={80} /></>}
      <g mask={isShort ? undefined : `url(#${id}out)`}>
        <g transform={`translate(${n1(px)} ${n1(py + (1 - come) * 60)}) scale(${n1(z)}) translate(${n1(-way)} ${n1(-slopeY(way))})`}><Railway id={id} way={way} t={t} left={way - px / z} right={way + ((isShort ? W : middle - object.size * 0.4) - px) / z} /></g>
      </g>
      {/* mist while the car goes through the cloud; then the clouds that end under the object */}
      {inCloud > 0.01 && <Clouds puffs={mist} opacity={inCloud * (isShort ? 0.72 : 0.45)} seed={60} />}
      <Clouds puffs={below.filter((c) => !isBehind(c))} seed={isShort ? 0 : 11} />
      {isShort && <Clouds puffs={front} seed={80} />}
      {/* choughs, the black birds that live round every summit station */}
      <path d={range(4).map((i) => {
        const a = t * 0.014 + i * 1.7;
        const [x, y] = [middle + Math.cos(a) * object.size * mix(0.8, 1.1, i / 4) * (isShort ? 0.72 : 1), mix(object.y + 20, object.y + object.size * 0.3, i / 4) + Math.sin(a * 1.3 + i) * 26];
        const flap = Math.sin(t * 0.22 + i * 2) * 6;
        return `M${n1(x - 17)} ${n1(y - 3 - flap)}Q${n1(x - 7)} ${n1(y - 7 - flap * 0.4)} ${n1(x)} ${n1(y)}Q${n1(x + 7)} ${n1(y - 7 - flap * 0.4)} ${n1(x + 17)} ${n1(y - 3 - flap)}`;
      }).join("")} fill="none" stroke="#2B3757" strokeWidth="5" opacity={n1(soft(p, 0.7, 0.95))} />
    </Full>
  );
};

/** In front of the object: snow at its foot, wisps that drift by, glints of the snow. Units of its board. */
export const PayClimbShoulder: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const shown = soft(riseAt(t), 0.44, 0.7);
  if (!isOn || shown <= 0) return null;
  const glint = (i: number) => Math.sin(Math.PI * ((t * 0.011 + i * 0.37) % 1)) ** 2;
  return (
    <OnObject size={props.size} opacity={seen * shown}>
      <path d={`${smooth([[34, 190], [48, 184], [66, 187.5], [86, 183.5], [104, 187], [124, 183.5], [146, 187], [160, 185], [170, 190]])}Q102 200 34 190Z`} fill="#FFFFFF" stroke="#7C88A8" strokeWidth="1.500" />
      <path d={smooth([[44, 190.5], [80, 189.5], [120, 191], [156, 189.5]])} fill="none" stroke="#C9D3EC" strokeWidth="1.700" />
      <path d={range(5).map((i) => { const [x, y, r] = [42 + i * 29, 184.5 + (i % 2) * 2, 4.6 * glint(i)]; return r < 0.2 ? "" : `M${x} ${n1(y - r)}Q${x} ${y} ${n1(x + r)} ${y}Q${x} ${y} ${x} ${n1(y + r)}Q${x} ${y} ${n1(x - r)} ${y}Q${x} ${y} ${x} ${n1(y - r)}Z`; }).join("")} fill="#FFC53D" />
      {[0, 1].map((i) => { const u = (t * 0.0032 + i * 0.5) % 1; return <path key={i} d={range(5).map((j) => oval(-60 + u * 320 + (j - 2) * 15, 183 + i * 3 - (2 - Math.abs(j - 2)) * 2.6, 12 - Math.abs(j - 2) * 2.4, 5.4 - Math.abs(j - 2))).join("")} fill="#FFFFFF" opacity={n1(0.8 * Math.sin(Math.PI * u) ** 1.2)} />; })}
    </OnObject>
  );
};
