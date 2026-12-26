import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { hump, settle, soft, standUp } from "./packTiming";
import { BELT, beltAt, curtainAt, DEPTH, rockAt, rollers, runAt, stripAt, wayOf } from "./pack21Belt";
import { errorAt, GOAL, headingAt, metAt, PER_DEGREE, TURN } from "./pack21Compass";
import { balloonAt, BORDERS, CITIES, GERMANY, ISLANDS, LANDED, type LonLat, MAP, panelsAt, placeOf, RIVERS, ROADS, SEA, SHOW, throughAt } from "./pack21Map";
import { cabinAt, GROUNDS, liftOf, passedAt, plateOf, PLATES, reliefOf, TRIP, walkedAt } from "./pack21Route";
import { bellAt, carouselAt, DESK, DONE, hangAt, LARGE, largeAt, PACE as DESK_PACE, printedAt, stampAt, STAMPS, wetAt } from "./pack21Stamps";

/**
 * Travel. Laws and numbers are in the motion file of each effect; here they are only drawn. Every effect has a scene in the
 * free part under the words and a part at the object that belongs to the same story.
 */
const n1 = (v: number) => v.toFixed(2);
const n3 = (v: number) => v.toFixed(3);
const turnOf = (degrees: number) => (degrees * Math.PI) / 180;
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
const blend = (k: number, from: string, to: string) => interpolateColors(k, [0, 1], [from, to]);

/**
 * The page in units of the object's board: its edges, `ceiling` just under the line at the top (on 16:9 that line is at the
 * right, beside the object), the box of the words, and `near` where the free part under the words begins. `foot` lies a little
 * above the edge, as the camera moves in slowly: grounds go on below it, nothing important does.
 */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const unit = object.size / 200;
  const x = (px: number) => (px - object.x) / unit;
  const y = (px: number) => (px - object.y) / unit;
  return { isShort, left: x(0), right: x(W), top: y(0), foot: y(H) - (isShort ? 11 : 7), ceiling: y(isShort ? 266 : 20), wordsTop: y(text.top), wordsLeft: x(W / 2 - text.half), wordsRight: x(W / 2 + text.half), near: y(text.bottom + 16), place: `translate(${object.x} ${object.y}) scale(${unit})` };
};

/* ------------------------------------------------------------------ CompassNeedle */
/** A strip of land from `from` to `to`: `edge(x)` = height of its upper side; only that side has a line. `over` = how far it reaches
 * over the seam at north: every layer a little further than the one below, so that no edge shows there. */
const Ridge: React.FC<{ from?: number; to?: number; edge: (x: number) => number; fill: string; line?: number; over?: number }> = ({ from = 0, to = ROUND, edge, fill, line = 0, over = 0 }) => {
  const top = range(Math.round((to - from) / 20) + 1).map((i) => { const x = from + i * 20 + (i === 0 ? -over : i * 20 === to - from ? 1 : 0); return `${n1(x)} ${n1(edge(x))}`; }).join("L");
  return <><path d={`M${top}V40H${from - over}Z`} fill={fill} />{line > 0 && <path d={`M${top}`} fill="none" stroke={INK} strokeWidth={line} />}</>;
};
const ROUND = 360 * PER_DEGREE; // the whole horizon, 0 = north
const wave = (x: number, times: number, shift = 0) => Math.sin((x / ROUND) * 2 * Math.PI * times + shift); // fits together at the seam
const HILL = { far: (x: number) => -92 - 7 * wave(x, 5) - 5 * wave(x, 11, 1), middle: (x: number) => -30 - (42 + 5 * wave(x, 7, 2) + 3 * wave(x, 17)) * Math.sqrt(ramp(x, 100, 200) * ramp(ROUND - x, 40, 160)), near: (x: number) => -46 - 5 * wave(x, 6, 4) - 2.5 * wave(x, 19, 1) };
const House: React.FC<{ x: number; y: number; w: number; h: number; wall: string; roof: string; lit: number }> = ({ x, y, w, h, wall, roof, lit }) => (
  <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.3">
    <path d={`M0 0V${-h}L${n1(w / 2)} ${n1(-h - w * 0.5)}L${w} ${-h}V0Z`} fill={wall} />
    <path d={`M${n1(w * 0.72)} 0V${n1(-h - w * 0.2)}L${w} ${-h}V0Z`} fill={INK} fillOpacity="0.13" stroke="none" />
    <path d={`M-2 ${n1(-h + 1.5)}L${n1(w / 2)} ${n1(-h - w * 0.56)}L${n1(w + 2)} ${n1(-h + 1.5)}L${n1(w - 1)} ${n1(-h + 2.6)}L${n1(w / 2)} ${n1(-h - w * 0.32)}L1 ${n1(-h + 2.6)}Z`} fill={roof} strokeWidth="1.1" />
    <path d={`${box(w * 0.18, -h * 0.8, w * 0.22, h * 0.26)}${box(w * 0.6, -h * 0.8, w * 0.22, h * 0.26)}`} fill={blend(lit, "#CFE0FB", "#FFD75E")} strokeWidth=".8" />
    <path d={box(w * 0.38, -h * 0.38, w * 0.26, h * 0.38)} fill="#8A4B2A" strokeWidth=".8" />
  </g>
);
/** A cow that grazes: now and then it lifts its head, the tail swings at the flies. */
const Cow: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const up = EASE.camera(ramp((t % 170) / 170, 0.1, 0.22) * (1 - ramp((t % 170) / 170, 0.6, 0.75)));
  return (
    <g transform={`translate(${x} ${y}) scale(${k} ${Math.abs(k)})`} stroke={INK} strokeWidth="1.2">
      <path d="M-9 7H12" stroke="#2F6E3B" strokeWidth="2.600" /><path d="M-8 -2V7H-5.500V0H4.500V7H7V-3Z" fill="#FFFFFF" /><path d="M-10 -9H7Q9 -6 7.500 -1.500Q0 2 -9 -.5Q-11 -4 -10 -9Z" fill="#FFFFFF" /><path d="M-7 -9Q-3 -9 -3.500 -5T-8 -4ZM1 -9H5Q6 -5 3 -3.500T0 -6Z" fill="#35425F" stroke="none" />
      <path d={`M-10 -8Q-13 -6 ${n1(-12.5 + 1.6 * Math.sin(t * 0.14))} 1`} fill="none" />
      <g transform={`translate(7 -7) rotate(${n1(58 - 62 * up)})`}><path d="M-2 -3L5 -4.500Q10 -4 10.500 -1.500T7 1.5L-1 3Z" fill="#FFFFFF" /><path d="M8 -4Q10.500 -3.500 10.500 -1.500T8 1.200Z" fill="#F3A9A0" /><path d="M2 -4L.5 -7M3.500 -4.300L4.500 -7" /></g>
    </g>
  );
};
const firs = (spots: readonly (readonly [number, number, number])[], grow = 1) => spots.map(([x, y, h]) => { const w = h * 0.3 * grow; const q = h * grow; return `M${n1(x)} ${n1(y - q)}L${n1(x + w * 0.6)} ${n1(y - q * 0.62)}H${n1(x + w * 0.3)}L${n1(x + w * 0.85)} ${n1(y - q * 0.34)}H${n1(x + w * 0.45)}L${n1(x + w)} ${n1(y - q * 0.06)}H${n1(x - w)}L${n1(x - w * 0.45)} ${n1(y - q * 0.34)}H${n1(x - w * 0.85)}L${n1(x - w * 0.3)} ${n1(y - q * 0.62)}H${n1(x - w * 0.6)}Z`; }).join("");
/** Rotors of the wind farm: three blades each, slower the bigger they are. */
const Turbine: React.FC<{ x: number; y: number; h: number; t: number }> = ({ x, y, h, t }) => (
  <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.1" fill="#FFFFFF">
    <path d={`M-1.6 0L-.8 ${-h}H.8L1.6 0Z`} />
    <path d="M0 0Q2.200 -8 .4 -24Q-1.4 -10 0 0ZM0 0Q5.800 5.900 20.600 12.300Q9.400 3.800 0 0ZM0 0Q-8 2.100 -21 11.700Q-8 6.200 0 0Z" transform={`translate(0 ${-h}) rotate(${n1(t * (90 / h) + x)}) scale(${n1(h / 40)})`} />
    <circle cy={-h} r="1.7" fill="#C9D5EA" />
  </g>
);
const SKY_TAPE = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"];
/** The land all round, 360 degrees = 1800 units, foot of the page at y = 0: sea, wind farm, capital, home town, Alps, forest, river, harbour. */
const Horizon: React.FC<{ t: number; met: number; isLite: boolean; from: number; to: number }> = ({ t, met, isLite, from, to }) => {
  /** Is a detail at `x` that reaches `wide` to both sides in the picture? What nobody sees would become a layer of its own beside the page. */
  const isIn = (x: number, wide: number) => x + wide > from && x - wide < to;
  const flight = (i: number) => { const flap = Math.sin(t * 0.21 + i * 1.9) * 2.6; return `m-5 ${n1(-flap)}q2.500 ${n1(-1 + flap * 0.4)} 5 ${n1(flap)}q2.500 ${n1(-flap * 0.6 - 1)} 5 ${n1(-flap)}`; };
  const shine = (x: number, y: number, i: number) => `M${n1(x + 3 * Math.sin(t * 0.05 + i))} ${n1(y)}h${n1(8 + 3 * Math.sin(t * 0.07 + i * 2))}`;
  const beam = 0.5 + 0.5 * Math.sin(t * 0.07);
  const smoke = (x: number, y: number) => range(4).map((i) => { const age = ((t * 0.011 + i / 4) % 1); return ellipse(x + age * 9 + 1.5 * Math.sin(age * 7), y - age * 24, 1.2 + age * 3.6); }).join("");
  return (
    <g>
      {/* furthest away: pale ridges, the Alps in the south with snow and shaded sides */}
      <Ridge edge={(x) => HILL.far(x) - 12} fill="#C5D4F1" />
      <path d="M640 -80L668 -112L684 -101L712 -139L736 -112L752 -122L786 -166L812 -130L826 -141L862 -183L896 -138L910 -146L944 -172L978 -128L992 -136L1022 -154L1052 -118L1066 -124L1092 -104L1124 -80Z" fill="#8FA9DC" stroke={INK} strokeWidth="1.4" />
      <path d="M712 -139L736 -112L752 -122L726 -92L716 -108ZM786 -166L812 -130L826 -141L800 -96L792 -128ZM862 -183L896 -138L910 -146L884 -92L870 -140ZM944 -172L978 -128L992 -136L962 -92L950 -134ZM1022 -154L1052 -118L1066 -124L1034 -92L1028 -128Z" fill="#6684C4" />
      <path d="M712 -139L700 -123.500L707 -126L711 -119L717 -125L723 -126.500ZM786 -166L771 -147L778 -149L784 -139L791 -148L798 -149.500ZM862 -183L844 -161L852 -163L859 -151L867 -162L878 -162ZM944 -172L927 -151L935 -153L942 -142L949 -152L960 -151ZM1022 -154L1008 -141L1015 -142L1021 -134L1027 -141L1034 -140Z" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
      <Ridge edge={HILL.far} fill="#A9C6B9" line={1.2} over={1} />
      {/* north: the sea, it comes in from both sides of the seam */}
      <path d={`M0 -88H146Q172 -86 200 -66V-30H-2V-88ZM${ROUND + 1} -88H${ROUND - 196}Q${ROUND - 222} -86 ${ROUND - 250} -66V-30H${ROUND + 1}Z`} fill="#4F9BEA" /><path d={`M0 -88H146Q172 -86 200 -66M${ROUND} -88H${ROUND - 196}Q${ROUND - 222} -86 ${ROUND - 250} -66`} fill="none" stroke={INK} strokeWidth="1.2" />
      <path d={`M0 -87.500H146Q160 -86.500 172 -80.500H-3V-87.500ZM${ROUND + 1} -87.500H${ROUND - 196}Q${ROUND - 210} -86.500 ${ROUND - 222} -80.500H${ROUND + 1}Z`} fill="#2F7BD3" />
      <path d={range(isLite ? 8 : 16).map((i) => shine(i % 2 ? ROUND - 12 - pick(i, "csx") * 130 : 8 + pick(i, "csx") * 100, mix(-78, -48, pick(i, "csy")), i)).join("")} stroke="#CFE6FF" strokeWidth="1.3" fill="none" />
      {[[18, -74, "#DD1F26", 1], [92, -78, "#FFC53D", 0.8], [1738, -73, "#FFFFFF", 1.05]].map(([x, y, color, k], i) => isIn(Number(x) + t * 0.05, 16) && <g key={i} transform={`translate(${n1(Number(x) + t * 0.05)} ${n1(Number(y) + Math.sin(t * 0.09 + i) * 0.7)}) rotate(${n1(2.5 * Math.sin(t * 0.07 + i * 2))}) scale(${k})`} stroke={INK} strokeWidth="1.1"><path d="M0 0V-19" /><path d="M1 -19Q9 -11 8.500 -3H1Z" fill={String(color)} /><path d="M-1 -16Q-6 -9 -7 -3H-1Z" fill="#FFFFFF" /><path d="M-8 -1H9.500L6.500 3H-6Z" fill="#8A4B2A" /></g>)}
      {/* lighthouse on its dune, the light goes round every three seconds */}
      <path d="M22 -30Q46 -52 74 -54T132 -30Z" fill="#F1D9A0" stroke={INK} strokeWidth="1.3" />
      <path d="M71 -114L132 -124V-101L71 -110Z" fill="#FFE27A" fillOpacity={(0.75 * beam).toFixed(2)} /><path d="M69 -114L8 -124V-101L69 -110Z" fill="#FFE27A" fillOpacity={(0.75 * (1 - beam)).toFixed(2)} />
      <g stroke={INK} strokeWidth="1.3"><path d="M63 -52L66 -104H74L77 -52Z" fill="#FFFFFF" /><path d="M63.700 -64L64.500 -77H75.500L76.300 -64ZM65.200 -89L65.900 -101H74.100L74.800 -89Z" fill="#DD1F26" /><path d="M73 -52L71.500 -104H74L77 -52Z" fill={INK} fillOpacity="0.16" stroke="none" /><path d="M66 -107H74V-117H66Z" fill="#FFE27A" /><path d="M64 -104H76V-107H64ZM65 -117L70 -123L75 -117Z" fill="#35425F" /></g>
      <path d="M36 -39q-1 -8 -5 -10M36 -39q0 -8 1 -12M36 -39q1 -7 5 -9M104 -40q-1 -8 -5 -10M104 -40q0 -8 1 -12M104 -40q1 -7 5 -9" stroke="#6E8F3A" strokeWidth="1.3" fill="none" />
      <Ridge from={100} to={ROUND - 40} edge={HILL.middle} fill="#86BE82" line={1.3} />
      {/* fields and the wind farm in the north-east */}
      <path d="M210 -66Q250 -78 292 -72L276 -56L214 -52Z" fill="#F4CF5B" /><path d="M300 -71Q340 -70 372 -64L364 -52L286 -56Z" fill="#B7D86A" /><path d="M222 -64L268 -57M238 -69L282 -62M256 -72L288 -67" stroke="#D3A62E" strokeWidth="1.1" />
      {[[222, -70, 44], [262, -74, 54], [312, -70, 48], [352, -66, 38]].map(([x, y, h]) => isIn(x, 36) && <Turbine key={x} x={x} y={y} h={h} t={t} />)}
      {/* east: the big city with its television tower, at a lake */}
      <g stroke={INK} strokeWidth="1.2">
        <path d={`${box(398, -106, 14, 42)}${box(434, -112, 12, 48)}${box(474, -104, 16, 40)}${box(516, -100, 14, 36)}`} fill="#9FB7E6" />
        <path d={`${box(410, -94, 15, 32)}${box(484, -92, 17, 30)}${box(503, -112, 13, 50)}`} fill="#6E8FD6" />
        <path d="M453.500 -64L455.300 -132H458.700L460.500 -64Z" fill="#E6ECF7" /><circle cx="457" cy="-133" r="6.4" fill="#C9D5EA" /><path d="M451 -131.500H463" stroke="#6E8FD6" strokeWidth="1.6" /><path d="M456 -139L457 -156L458 -139Z" fill="#DD1F26" />
        <path d="M425 -64V-86Q433 -100 441 -86V-64Z" fill="#6CB7A0" /><path d="M433 -93V-101" />
        <path d={`${range(5).map((i) => box(400.5, -102 + i * 7, 9, 2.4)).join("")}${range(6).map((i) => box(505.5, -108 + i * 7, 8, 2.4)).join("")}${range(3).map((i) => box(487, -87 + i * 7, 11, 2.4) + box(413, -89 + i * 7, 9, 2.4)).join("")}`} fill="#FFE9A0" stroke="none" />
      </g>
      <path d="M392 -64Q450 -71 532 -63Q548 -54 500 -50Q430 -46 396 -54Q384 -59 392 -64Z" fill="#5FA8EE" stroke={INK} strokeWidth="1.2" /><path d={range(7).map((i) => shine(406 + i * 17, -61 + (i % 3) * 3.6, i)).join("")} stroke="#DDF0FF" strokeWidth="1.2" />
      {/* south: a castle on its rock before the Alps; south-west: the dark forest; west: river, bridge, cathedral; north-west: harbour */}
      <g stroke={INK} strokeWidth="1.2"><path d="M868 -66Q880 -92 898 -94H922Q940 -88 952 -66Z" fill="#7F8FA8" /><path d="M888 -94V-112H932V-94Z" fill="#FFFFFF" /><path d="M884 -94V-122H892V-94ZM904 -94V-130H914V-94ZM928 -94V-120H937V-94Z" fill="#F1F4FA" /><path d="M882.500 -122L888 -135L893.500 -122ZM902.500 -130L909 -147L915.500 -130ZM926.500 -120L932.500 -133L938.500 -120Z" fill="#3E63B5" /><path d="M895 -106h3v5h-3zM901 -106h-1M919 -106h3v5h-3zM907.500 -122h3v5h-3z" fill="#35425F" strokeWidth=".7" /></g>
      <path d={firs(range(22).map((i) => [1010 + i * 11.5 + pick(i, "cfx") * 5, -66 + pick(i, "cfy") * 14, mix(26, 42, pick(i, "cfh"))] as const))} fill="#2E7D4F" stroke={INK} strokeWidth="1.1" />
      <path d="M1296 -72Q1340 -66 1384 -72T1470 -70L1500 -30Q1400 -20 1280 -34Z" fill="#5FA8EE" stroke={INK} strokeWidth="1.2" />
      <g stroke={INK} strokeWidth="1.2"><path d="M1330 -74V-104H1366V-74Z" fill="#8E97AB" /><path d="M1326 -74V-116L1333 -146L1340 -116V-74ZM1344 -74V-116L1351 -146L1358 -116V-74Z" fill="#A9B2C6" /><path d="M1330 -110h5v10h-5zM1348 -110h5v10h-5zM1339 -90h6v16h-6z" fill="#35425F" strokeWidth=".8" /><path d="M1384 -62V-72Q1404 -98 1424 -72Q1444 -98 1464 -72V-62Z" fill="none" strokeWidth="2.6" /><path d="M1376 -68H1472V-63H1376Z" fill="#35A06B" /></g>
      <g stroke={INK} strokeWidth="1.2"><path d={`${box(1560, -78, 18, 9)}${box(1598, -78, 18, 9)}`} fill="#DD1F26" /><path d={`${box(1579, -78, 18, 9)}${box(1569, -87, 18, 9)}`} fill="#1F6FEB" /><path d="M1548 -69L1552 -118H1558L1562 -69M1550 -96H1560M1530 -118H1586L1558 -132ZM1632 -69L1636 -112H1642L1646 -69M1634 -92H1644M1612 -112H1668L1642 -126Z" fill="#FFC53D" /></g>
      <path d={`M190 -128${flight(0)}M206 -120${flight(1)}M178 -118${flight(2)}M560 -138${flight(3)}M574 -131${flight(4)}M1220 -120${flight(5)}M1236 -127${flight(6)}`} fill="none" stroke={INK} strokeWidth="1.5" />
      {/* the goal in the south-east: a small town with its church, the way leads there */}
      <Ridge edge={HILL.near} fill="#5DA861" line={1.4} over={4} />
      <path d={range(26).map((i) => `M${n1(pick(i, "cgx") * ROUND)} ${n1(-mix(8, 34, pick(i, "cgy")))}q2 -5 5 -5M${n1(pick(i, "cgx") * ROUND + 5)} ${n1(-mix(8, 34, pick(i, "cgy")))}q0 -5 2 -7`).join("")} stroke="#3B8447" strokeWidth="1.2" fill="none" />
      <path d={range(16).map((i) => { const x = 236 + i * 17; const y = HILL.near(x) + 11; return `M${x} ${n1(y + 5)}v-13h3v13ZM${x + 1.5} ${n1(y - 5)}L${x + 18.500} ${n1(HILL.near(x + 17) + 6)}M${x + 1.5} ${n1(y)}L${x + 18.500} ${n1(HILL.near(x + 17) + 11)}`; }).join("")} fill="#C98F5A" stroke={INK} strokeWidth="1.1" />
      {[[52, -20, 1, 1], [262, -16, 1.15, 2], [338, -24, 0.95, 3], [446, -14, 1.2, 4], [1130, -18, 1.1, 5], [1210, -24, 0.9, 6], [1480, -14, 1.1, 7]].map(([x, y, q, i]) => isIn(x, 24) && <Cow key={i} x={x} y={y} k={i % 2 ? q : -q} t={t + i * 37} />)}
      <path d={`${ellipse(386, -20, 9)}${ellipse(404, -16, 9)}${ellipse(1040, -16, 9)}`} fill="#F4CF5B" stroke={INK} strokeWidth="1.3" /><path d={[[386, -20], [404, -16], [1040, -16]].map(([x, y]) => `${ellipse(x, y, 5.5)}${ellipse(x, y, 2)}`).join("")} fill="none" stroke="#B98A1F" strokeWidth="1.1" />
      {/* north: a picnic on its cloth, flowers in the dunes */}
      <path d={range(20).map((i) => ellipse((1650 + pick(i, "cnx") * 290) % ROUND, -4 - pick(i, "cny") * 22, 1.800)).join("")} fill="#FFC53D" stroke={INK} strokeWidth=".8" />
      {isIn(1732, 30) && <g transform="translate(1732 -17)" stroke={INK} strokeWidth="1.200"><path d="M-20 -5H16L22 6H-24Z" fill="#FFFFFF" /><path d="M-12 -5L-14 6H-5L-4 -5ZM4 -5L4 6H13L10 -5Z" fill="#DD1F26" stroke="none" /><path d="M-22 1.500H19" stroke="#DD1F26" strokeWidth="1.600" /><path d="M-6 -4V-12H9V-4Z" fill="#C98F5A" /><path d="M-6 -8H9M-1 -12V-4M4 -12V-4" stroke="#7D4E28" strokeWidth=".9" /><path d="M-4 -12Q1.500 -22 7 -12" fill="none" strokeWidth="1.600" /><path d="M-14 0V-9H-13V-12H-11V-9H-10V0Z" fill="#35A06B" /></g>}
      {/* a hooded beach chair looks at the sea */}
      {isIn(-4, 18) && <g transform="translate(-4 -24)" stroke={INK} strokeWidth="1.3"><path d="M-12 8V-12Q-11 -22 0 -22T12 -12V8Z" fill="#E8C98A" /><path d="M-9 0V-11Q-8 -18 0 -18T9 -11V0Z" fill="#1F6FEB" /><path d="M-5.500 0V-16.500M-1 0V-18M3.500 0V-17.500" stroke="#FFFFFF" strokeWidth="2" /><path d="M-10 0H10V5H-10Z" fill="#FFFFFF" /><path d="M-12 8H12M-9 11H9" /></g>}
      <path d="M650 40Q656 -2 690 -14T676 -29T668 -42L682 -42Q686 -34 701 -29T712 -11Q726 12 724 40Z" fill={blend(met, "#EBD9AE", "#FFD75E")} stroke={INK} strokeWidth="1.3" />
      <path d={smoke(630, -84)} fill="#FFFFFF" stroke="#9DB2DA" strokeWidth=".9" />
      {isIn(604, 18) && <House x={592} y={-46} w={22} h={18} wall="#FFE3B0" roof="#D8553F" lit={met} />}{isIn(732, 18) && <House x={720} y={-48} w={24} h={17} wall="#FFFFFF" roof="#B8432F" lit={met} />}
      <path d="M628 -72V-83H633V-72Z" fill="#B8432F" stroke={INK} strokeWidth="1.1" />{isIn(626, 18) && <House x={614} y={-42} w={25} h={21} wall="#FFFFFF" roof="#D8553F" lit={met} />}
      <g stroke={INK} strokeWidth="1.3"><path d="M656 -44V-66H690V-44Z" fill="#FFF4D6" /><path d="M653 -65L660 -77H686L693 -65Z" fill="#D8553F" /><path d="M668 -44V-92H682V-44Z" fill="#FFFFFF" /><path d="M677.500 -44V-92H682V-44Z" fill={INK} fillOpacity="0.14" stroke="none" /><path d="M666 -92Q667 -99 672 -102Q669 -107 675 -114Q681 -107 678 -102Q683 -99 684 -92Z" fill="#4FA08A" /><path d="M675 -114V-121M672.500 -118.500H677.500" /><circle cx="675" cy="-83" r="4" fill="#FFFFFF" strokeWidth="1" /><path d="M675 -83V-86M675 -83L677 -82" strokeWidth=".9" /><path d="M672 -44V-52Q675 -56 678 -52V-44Z" fill="#8A4B2A" /></g>
      {isIn(706, 18) && <House x={694} y={-42} w={25} h={20} wall="#CFE7D6" roof="#C24A33" lit={met} />}{isIn(752, 16) && <House x={742} y={-44} w={20} h={15} wall="#FFD9C2" roof="#D8553F" lit={met} />}
      <path d={firs([[580, -40, 26], [588, -36, 20], [770, -38, 28], [782, -36, 22], [520, -40, 24], [540, -34, 30], [820, -36, 30], [838, -32, 24]])} fill="#2E7D4F" stroke={INK} strokeWidth="1.2" />
      <path d={range(14).map((i) => { const x = 560 + i * 17 + pick(i, "cbx") * 8; const y = -4 - pick(i, "cby") * 20; return x > 640 && x < 725 ? "" : ellipse(x, y, 1.7); }).join("")} fill="#FFFFFF" stroke={INK} strokeWidth=".8" />
      <path d={range(12).map((i) => { const x = 545 + i * 21 + pick(i, "cbz") * 8; const y = -3 - pick(i, "cbw") * 18; return x > 640 && x < 725 ? "" : ellipse(x, y, 1.9); }).join("")} fill="#DD1F26" stroke={INK} strokeWidth=".8" />
      {/* the signpost: its arms come loose in the wind and swing home when the goal is met */}
      {isIn(748, 44) && <g transform="translate(748 6)" stroke={INK} strokeWidth="1.5">
        <path d="M-10 0Q-4 -7 0 -6T12 0Z" fill="#8E97AB" /><path d="M-2.500 -4V-62H2.500V-4Z" fill="#A9713F" /><path d="M1 -4V-62H2.500V-4Z" fill="#7D4E28" stroke="none" /><path d="M-3.500 -62L0 -66L3.500 -62Z" fill="#7D4E28" />
        {[["JOB", -55, -1, "#FFC53D"], ["HAUS", -41, -1, "#FFFFFF"], ["MEER", -27, 1, "#CFE0FB"]].map(([word, y, side, color], i) => <g key={i} transform={`translate(0 ${y}) rotate(${n1(3.5 * Math.sin(t * 0.09 + i * 2) * (1 - 0.7 * met))}) scale(${side} 1)`}><path d="M-5 -5.500H29L36 0L29 5.500H-5Z" fill={String(color)} /><path d="M-5 3.200H31L29 5.500H-5Z" fill={INK} fillOpacity="0.16" stroke="none" /><circle r="1.1" fill={INK} stroke="none" /><text transform={`scale(${side} 1)`} x={Number(side) * 16} y="3.500" fontFamily={FONT.display} fontWeight="700" fontSize="10" textAnchor="middle" fill={INK} stroke="none">{word}</text></g>)}
      </g>}
    </g>
  );
};
/** Turn round on the spot: the land goes by, a tape above it tells the direction, and you stop when home lies ahead. */
const CompassHorizon: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = Math.min(1.12, (foot - near) / (isShort ? 192 : 206));
  const heading = headingAt(t);
  const met = metAt(t);
  const come = soft(t, 0, 36);
  const shift = -heading * PER_DEGREE;
  const [from, to] = [(left - 100) / k - shift, (right - 100) / k - shift];
  const copies = range(3).map((i) => (i - 1) * ROUND).filter((x) => x + ROUND > from && x < to);
  const tapeY = -(foot - near) / k + (isShort ? 13 : 9);
  const ticks = range(Math.ceil((to - from) / 50) + 1).map((i) => (Math.floor(from / 50) + i) * 50).filter((x) => x > from && x < to);
  const shine = hump(t - TURN.arrived, 48);
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#BFDCFB" stopOpacity="0" /><stop offset="0.3" stopColor="#BFDCFB" stopOpacity="0.85" /><stop offset="1" stopColor="#FFE9C9" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <rect x={left - 4} y={near - 6} width={right - left + 8} height={foot - near + 10} fill={`url(#${id}s)`} fillOpacity={come} />
        <g transform={`translate(100 ${n1(foot + (1 - come) * 150)}) scale(${k.toFixed(3)})`}>
          {/* the sun stands over the goal and comes up when it is met */}
          <g transform={`translate(${n1(shift + GOAL * PER_DEGREE)} ${n1(mix(-96, -128, met))})`}><path d={range(12).map((i) => { const a = (i / 12) * 6.283 + t * 0.006; const r = 21 + shine * 5; return `M${n1(Math.cos(a) * 18)} ${n1(Math.sin(a) * 18)}L${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`; }).join("")} stroke="#F2A51F" strokeWidth="2.4" opacity={met.toFixed(2)} /><circle r="14" fill="#FFC53D" stroke={INK} strokeWidth="1.4" /><path d="M-9 -6A11 11 0 0 1 -1 -11" stroke="#FFF1B8" strokeWidth="2.200" fill="none" /></g>
          {copies.map((x) => <g key={x} transform={`translate(${n1(x + shift)} 0)`}><Horizon t={t} met={met} isLite={isLite} from={from - x} to={to - x} /></g>)}
          {/* the tape with the directions, and the mark that never moves */}
          <g strokeOpacity={come} fillOpacity={come}>
          <path d={`M${n1((left - 100) / k - 4)} ${n1(tapeY)}H${n1((right - 100) / k + 4)}`} stroke={INK} strokeWidth="1.8" />
          <path d={ticks.map((x) => `M${n1(x + shift)} ${n1(tapeY)}v${x % 225 === 0 ? 9 : 5}`).join("")} stroke={INK} strokeWidth="1.5" />
          {ticks.length > 0 && range(Math.ceil((to - from) / 225) + 1).map((i) => Math.floor(from / 225) + i).filter((q) => q * 225 > from - 20 && q * 225 < to + 20).map((q) => <text key={q} x={n1(q * 225 + shift)} y={n1(tapeY + 20)} fontFamily={FONT.display} fontWeight="700" fontSize="13" textAnchor="middle" fill={((q % 8) + 8) % 8 === 0 ? "#C4161D" : INK}>{SKY_TAPE[((q % 8) + 8) % 8]}</text>)}
          <path d={`M-6 ${n1(tapeY - 9)}H6L0 ${n1(tapeY + 1)}Z`} fill={blend(met, "#DD1F26", "#22A05A")} stroke={INK} strokeWidth="1.4" />
          </g>
        </g>
      </g>
    </Full>
  );
};
const roseOf = (count: number, long: number, short: number, turn: number, side: 1 | -1) => range(count).map((i) => { const a = (i / count) * 2 * Math.PI + turn; const b = a + (side * Math.PI) / count; return `M0 0L${n1(Math.sin(a) * long)} ${n1(-Math.cos(a) * long)}L${n1(Math.sin(b) * short)} ${n1(-Math.cos(b) * short)}Z`; }).join("");
const dial = (r: number, long: number, step: number, skip = 0) => range(360 / step).filter((i) => !skip || i % skip).map((i) => { const a = turnOf(i * step); return `M${n1(Math.sin(a) * r)} ${n1(-Math.cos(a) * r)}L${n1(Math.sin(a) * (r - long))} ${n1(-Math.cos(a) * (r - long))}`; }).join("");
const arc = (r: number, from: number, to: number) => { const [a, b] = [turnOf(from), turnOf(to)]; return `M${n1(Math.sin(a) * r)} ${n1(-Math.cos(a) * r)}A${r} ${r} 0 0 1 ${n1(Math.sin(b) * r)} ${n1(-Math.cos(b) * r)}`; };
/** The brass compass behind the object: its card swings to north; when the viewer turns, the green flag comes up under the mark. */
const Compass: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const come = soft(t, 0, 34);
  const card = errorAt(t) - headingAt(t);
  const met = metAt(t);
  const knock = hump(t - TURN.arrived + 8, 34);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g transform={`translate(100 96) scale(${(come * (1 + 0.015 * knock)).toFixed(4)})`}>
        <circle cx="5" cy="7" r="116" fill="#8D93B8" fillOpacity="0.3" />
        {/* the ring to hang it up, the brass case: dark edge, lit and shaded side */}
        <path d="M-7 -115V-122H7V-115Z" fill="#C98F1D" stroke={INK} strokeWidth="1.7" /><circle cy="-123" r="6" fill="none" stroke={INK} strokeWidth="4.6" /><circle cy="-123" r="6" fill="none" stroke="#FFD75E" strokeWidth="1.8" />
        <circle r="116" fill="#E0A211" stroke={INK} strokeWidth="2.2" /><path d={arc(111.5, 100, 200)} stroke="#A8700C" strokeWidth="7" fill="none" strokeLinecap="butt" /><path d={arc(112, 285, 350)} stroke="#FFF1B8" strokeWidth="3" fill="none" />
        <path d={dial(115, 3.6, 4)} stroke="#8A5A0A" strokeWidth="1.2" /><path d={range(4).map((i) => { const a = turnOf(45 + i * 90); return ellipse(Math.sin(a) * 110.5, -Math.cos(a) * 110.5, 2.4); }).join("")} fill="#FFE08A" stroke={INK} strokeWidth="1" />
        <circle r="105.5" fill="#FFFDF4" stroke={INK} strokeWidth="1.9" />
        {/* the card, all in one piece with the needle */}
        <g transform={`rotate(${card.toFixed(2)})`}>
          <circle r="103" fill="none" stroke="#1F4FA8" strokeWidth="1" /><path d={dial(103, 4, 5, 6)} stroke="#1F4FA8" strokeWidth="1" /><path d={dial(103, 7.5, 30)} stroke={INK} strokeWidth="2" />
          <circle r="80" fill="#E4EDFC" stroke="#1F4FA8" strokeWidth="1.1" />
          <path d={roseOf(8, 86, 36, Math.PI / 8, 1)} fill="#9DB9EE" /><path d={roseOf(8, 86, 36, Math.PI / 8, -1)} fill="#FFFFFF" stroke="#1F4FA8" strokeWidth=".8" />
          <path d={roseOf(4, 80, 30, Math.PI / 4, 1)} fill="#1F4FA8" stroke={INK} strokeWidth="1" /><path d={roseOf(4, 80, 30, Math.PI / 4, -1)} fill="#BFD3F8" stroke={INK} strokeWidth="1" />
          <path d={roseOf(4, 88, 26, 0, 1)} fill="#C98F1D" stroke={INK} strokeWidth="1.1" /><path d={roseOf(4, 88, 26, 0, -1)} fill="#FFD75E" stroke={INK} strokeWidth="1.1" />
          <path d="M0 -102L10 -78L0 -60Z" fill="#A8141A" stroke={INK} strokeWidth="1.3" /><path d="M0 -102L-10 -78L0 -60Z" fill="#F0343B" stroke={INK} strokeWidth="1.3" />
          {["N", "O", "S", "W"].map((q, i) => <g key={q} transform={`rotate(${i * 90 + (i === 0 ? 14 : 11)}) translate(0 -85)`}><circle r="8" fill="#FFFDF4" fillOpacity="0.9" /><text y="5.600" fontFamily={FONT.display} fontWeight="700" fontSize="17" textAnchor="middle" fill={i ? INK : "#C4161D"}>{q}</text></g>)}
          {/* the goal, marked with a flag on the edge of the card */}
          <g transform={`rotate(${GOAL}) translate(0 -96)`}><circle r="8.500" fill={blend(met, "#8FD3AC", "#22A05A")} stroke={INK} strokeWidth="1.5" /><path d="M-4.500 1L0 -4L4.500 1M-3 .4V4.500H3V.4" fill="none" stroke="#FFFFFF" strokeWidth="1.7" /></g>
        </g>
        <circle cx="4" cy="8" r="58" fill="#35425F" fillOpacity="0.14" />
        {/* the mark on the glass, the shine of the glass, both stay where they are */}
        <path d="M-6.500 -116H6.500L0 -103Z" fill={blend(met, "#DD1F26", "#22A05A")} stroke={INK} strokeWidth="1.5" />
        <path d={arc(99, 296, 338)} stroke="#FFFFFF" strokeWidth="4.500" fill="none" strokeOpacity="0.85" /><path d={arc(99, 343, 349)} stroke="#FFFFFF" strokeWidth="4.500" fill="none" strokeOpacity="0.85" /><path d={arc(98, 118, 150)} stroke="#FFFFFF" strokeWidth="2.200" fill="none" strokeOpacity="0.6" />
        {met > 0 && met < 1 && <path d={range(9).map((i) => { const a = turnOf(-48 + i * 12); const [p, q] = [119 + met * 5, 122 + met * 12]; return Math.abs(i - 4) < 1 ? "" : `M${n1(Math.sin(a) * p)} ${n1(-Math.cos(a) * p)}L${n1(Math.sin(a) * q)} ${n1(-Math.cos(a) * q)}`; }).join("")} stroke="#22A05A" strokeWidth="2.600" opacity={hump(met, 1).toFixed(2)} />}
      </g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ LuggageBelt */
const HEART = "M0 3.500C-6 -1 -4 -5.500 -1.500 -5Q-.3 -4.700 0 -3.200Q.3 -4.700 1.500 -5C4 -5.500 6 -1 0 3.500Z";
type BagKind = { w: number; h: number; side: string; draw: React.ReactNode };
/** What comes along: each piece stands on 0, 0. Hand drawn once, then only moved, turned and leaned. */
const BAGS: BagKind[] = [
  { w: 32, h: 46, side: "#1554C0", draw: <><path d="M-7 -45V-54H7V-45M-7 -54H7" fill="none" strokeWidth="2.600" /><path d="M-13 1a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0 -5 0M8 1a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0 -5 0" fill="#35425F" /><path d="M-16 -41Q-16 -46 -11 -46H11Q16 -46 16 -41V-4Q16 0 11 0H-11Q-16 0 -16 -4Z" fill="#2B78F0" /><path d="M10 -45.500Q15.500 -45.500 15.500 -41V-4Q15.500 -.5 10 -.5Z" fill="#1554C0" stroke="none" /><path d="M-9 -41V-5M-3 -41V-5M9 -41V-5" stroke="#1554C0" strokeWidth="1.5" /><path d="M-13.500 -38V-10" stroke="#9CC3FF" strokeWidth="1.700" /><circle cx="3" cy="-24" r="8" fill="#FFFFFF" /><path d={HEART} transform="translate(3 -23) scale(1.250)" fill="#DD1F26" stroke="none" /></> },
  { w: 46, h: 25, side: "#A8141A", draw: <><path d="M-10 -20Q-9 -33 0 -33T10 -20" fill="none" strokeWidth="2.600" /><path d="M-23 -18Q-23 -25 -16 -25H16Q23 -25 23 -18V-5Q23 0 17 0H-17Q-23 0 -23 -5Z" fill="#E33B3F" /><path d="M-22.500 -7H22.500V-5Q22.500 -.5 17 -.5H-17Q-22.500 -.5 -22.500 -5Z" fill="#A8141A" stroke="none" /><path d="M-11 -25V0M11 -25V0" stroke="#FFFFFF" strokeWidth="3" /><path d="M-17 -21H17" strokeWidth="1" strokeDasharray="1.500 1.500" /><path d="M-5 -16H5V-9H-5Z" fill="#FFC53D" /></> },
  { w: 30, h: 42, side: "#17804A", draw: <><path d="M-5 -42Q-5 -47 0 -47T5 -42" fill="none" strokeWidth="2.400" /><path d="M-15 -30Q-15 -43 0 -43T15 -30V-4Q15 0 11 0H-11Q-15 0 -15 -4Z" fill="#2FA765" /><path d="M9 -40Q14.500 -37 14.500 -30V-4Q14.500 -.5 11 -.5H8Z" fill="#17804A" stroke="none" /><path d="M-10 -19H10V-5Q10 -3 8 -3H-8Q-10 -3 -10 -5Z" fill="#46C07F" /><path d="M-10 -15Q0 -10 10 -15M-13 -30Q0 -24 13 -30" fill="none" /><path d="M0 -12V-8" stroke="#FFC53D" strokeWidth="2.400" /><path d="M-15 -26H-19V-10H-15" fill="#FFC53D" /></> },
  { w: 26, h: 62, side: "", draw: <><path d="M-5 -62H5L4 -40Q11 -39 11 -31Q11 -26 8.500 -23Q13 -20 13 -11Q13 0 0 0T-13 -11Q-13 -20 -8.500 -23Q-11 -26 -11 -31Q-11 -39 -4 -40Z" fill="#35425F" /><path d="M3 -61L2 -39Q9 -38 9 -31Q9 -26 6.500 -23Q11 -20 11 -11Q11 -2 2 -.5Q12.500 -1 12.500 -11Q12.500 -19 8 -23Q10.500 -26 10.500 -31Q10.500 -39 4 -39.500L5 -61Z" fill="#1C2642" stroke="none" /><path d="M-10 -31Q0 -28 10.500 -31M-12.500 -13Q0 -9 12.500 -13" stroke="#FFC53D" strokeWidth="1.400" fill="none" /><path d="M-9 -20h5v5h-5z" fill="#DD1F26" strokeWidth="1" /><path d="M-2.500 -57L-2.200 -44" stroke="#7F8FB8" strokeWidth="1.600" /></> },
  { w: 44, h: 32, side: "#7D4E28", draw: <><path d="M-7 -32V-37H7V-32" fill="none" strokeWidth="2.800" /><path d="M-22 -29Q-22 -32 -19 -32H19Q22 -32 22 -29V-3Q22 0 19 0H-19Q-22 0 -22 -3Z" fill="#C07A43" /><path d="M-21.500 -8H21.500V-3Q21.500 -.5 19 -.5H-19Q-21.500 -.5 -21.500 -3Z" fill="#8F5429" stroke="none" /><path d="M-15 -32V0M15 -32V0" stroke="#6B3D1B" strokeWidth="3.600" /><path d="M-17 -19H-13V-14H-17ZM13 -19H17V-14H13Z" fill="#FFD75E" strokeWidth="1" /><path d="M-22 -32H-17L-22 -27ZM22 -32H17L22 -27ZM-22 0H-17L-22 -5ZM22 0H17L22 -5Z" fill="#6B3D1B" strokeWidth="1" /><path d="M-8 -25L0 -28L2 -21L-6 -18Z" fill="#CFE0FB" strokeWidth="1" /><circle cx="6" cy="-12" r="4.500" fill="#22A05A" strokeWidth="1" /></> },
  { w: 38, h: 34, side: "#B08048", draw: <><path d="M-19 -34H19V0H-19Z" fill="#E0B077" /><path d="M11 -33.500H18.500V-.5H11Z" fill="#C08F55" stroke="none" /><path d="M-3.500 -34H3.500V0H-3.500Z" fill="#F4DDB4" strokeWidth="1" /><path d="M-19 -20H19" stroke="#B8432F" strokeWidth="1.700" /><path d="M0 -34Q-9 -42 -8 -36T0 -34Q9 -42 8 -36T0 -34" fill="none" stroke="#B8432F" strokeWidth="1.700" /><path d="M-15 -4V-13M-17.500 -10.500L-15 -13.500L-12.500 -10.500M-9 -4V-13M-11.500 -10.500L-9 -13.500L-6.500 -10.500" fill="none" strokeWidth="1.400" /><path d="M7 -16H15V-10H7Z" fill="#FFFFFF" strokeWidth="1" /></> },
  { w: 28, h: 38, side: "#D99A12", draw: <><path d="M-6 -37V-45H6V-37" fill="none" strokeWidth="2.400" /><path d="M-11 1a2.200 2.200 0 1 0 4.400 0a2.200 2.200 0 1 0 -4.400 0M7 1a2.200 2.200 0 1 0 4.400 0a2.200 2.200 0 1 0 -4.400 0" fill="#35425F" /><path d="M-14 -30Q-14 -38 -6 -38H6Q14 -38 14 -30V-5Q14 0 9 0H-9Q-14 0 -14 -5Z" fill="#FFC53D" /><path d="M9 -37Q13.500 -36 13.500 -30V-5Q13.500 -.5 8 -.5Z" fill="#D99A12" stroke="none" /><path d="M-14 -20H14" /><path d="M-3 -23H3V-17H-3Z" fill="#FFFFFF" strokeWidth="1" /><path d="M-10.500 -31Q-10 -34.500 -6 -34.500" stroke="#FFF1B8" strokeWidth="1.800" fill="none" /></> },
  { w: 30, h: 40, side: "", draw: <><path d="M0 -20Q-14 -30 -17 -46Q-3 -40 0 -22Q-4 -46 4 -58Q11 -42 2 -22Q6 -38 18 -43Q16 -27 2 -19Z" fill="#35A06B" /><path d="M0 -21Q-7 -32 -14 -42M1 -21Q1 -40 4 -53M2 -20Q9 -31 15 -39" stroke="#1F6E45" strokeWidth="1.200" fill="none" /><path d="M-13 -20H13L10 0H-10Z" fill="#D9774A" /><path d="M5 -20H13L10 0H4Z" fill="#B4562F" stroke="none" /><path d="M-15 -24H15V-18H-15Z" fill="#E98C5F" /><path d="M-11 -12Q0 -8 11.500 -12" stroke="#FFFFFF" strokeWidth="2" fill="none" /></> },
];
/** One piece: turned with the belt its front gets narrow and its side comes into sight. The tag on it swings later than the case. */
const Bag: React.FC<{ kind: number; x: number; y: number; turn?: number; lean: number; tag: number; k?: number }> = ({ kind, x, y, turn = 0, lean, tag, k = 1 }) => {
  const { w, h, side, draw } = BAGS[kind];
  const a = turnOf(turn * 0.6);
  const [front, flank] = [Math.cos(a), side ? Math.sin(a) * 17 : 0];
  const [edge, high] = [(w / 2) * front, h * 0.93];
  const from = flank > 0 ? edge - flank * 0.5 : -edge - flank * 0.5;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} stroke={INK} strokeWidth="1.500">
      <path d={ellipse(4, 1.500, w * 0.62, 5)} fill={INK} opacity="0.25" stroke="none" />
      <g transform={`rotate(${n1(lean)})`}>
        {Math.abs(flank) > 1.5 && <path d={`M${n1(from)} -1.500V${n1(-high)}L${n1(from + flank)} ${n1(-high - Math.abs(flank) * 0.22)}V${n1(-1.500 - Math.abs(flank) * 0.22)}Z`} fill={side} />}
        <g transform={`translate(${n1(-flank * 0.5)} 0) scale(${front.toFixed(3)} 1)`}>{draw}</g>
        {kind !== 3 && kind !== 7 && <path d="M0 0L2.500 9H-2.500Z" transform={`translate(${n1(edge * 0.55 - flank * 0.5)} ${n1(-h * 0.86)}) rotate(${n1(tag)})`} fill="#FFFFFF" strokeWidth=".9" />}
      </g>
    </g>
  );
};
/** A hatch in the wall: steel edge, dark inside, rubber strips, a yellow lamp that turns before the belt starts. */
const Hatch: React.FC<{ x: number; y: number; w: number; h: number; past: number[]; isOut: boolean; t: number }> = ({ x, y, w, h, past, isOut, t }) => {
  const count = 9;
  const wide = (w - 6) / count;
  const strips = range(count).map((i) => { const a = turnOf(Math.min(64, past.reduce((sum, p) => sum + stripAt(p, pick(i, "lhs")), 0)) * Math.exp(-(((i - 4) / 3.4) ** 2))); const long = (h - 5) * (Math.cos(a) + (isOut ? 1 : -1) * DEPTH * Math.sin(a)); const wide2 = wide * (1 + (isOut ? 0.12 : -0.12) * Math.sin(a)); const mid = -w / 2 + 3 + wide * (i + 0.5); return `M${n1(mid - wide / 2 + 0.4)} ${n1(-h + 3)}H${n1(mid + wide / 2 - 0.4)}L${n1(mid + wide2 / 2)} ${n1(-h + 3 + long)}H${n1(mid - wide2 / 2)}Z`; });
  const lamp = soft(t, 8, 28) * (1 - soft(t, 90, 116));
  const ray = Math.cos((t / 66) * 2 * Math.PI + (isOut ? 0 : 2));
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`} stroke={INK} strokeWidth="1.500">
      <path d={strips.filter((_, i) => i % 2 === 0).join("")} fill="#4B5A80" strokeWidth="1" /><path d={strips.filter((_, i) => i % 2).join("")} fill="#5F709B" strokeWidth="1" />
      <path d={`M${-w / 2 - 5} 0V${-h - 5}H${w / 2 + 5}V0H${w / 2}V${-h}H${-w / 2}V0Z`} fill="#C9D5EA" /><path d={`M${-w / 2 - 3} -2V${-h - 3}H${w / 2}`} stroke="#FFFFFF" strokeWidth="1.500" fill="none" />
      {lamp > 0 && <path d={`M0 ${-h - 10}L${n1(ray * 46)} ${n1(-h - 20)}V${n1(-h + 2)}Z`} fill="#FFC53D" opacity={(0.55 * lamp * ray * ray).toFixed(2)} stroke="none" />}
      <path d={`M-5 ${-h - 5}V${-h - 10}Q-5 ${-h - 15} 0 ${-h - 15}T5 ${-h - 10}V${-h - 5}Z`} fill={blend(lamp, "#E0A211", "#FFD75E")} /><path d={`M-7 ${-h - 5}H7`} strokeWidth="2.400" />
    </g>
  );
};
/** Behind the glass: a parked plane, its cases ride down the loader to the train of carts. */
const Apron: React.FC<{ id: string; left: number; right: number; top: number; foot: number; k: number; t: number }> = ({ id, left, right, top, foot, k, t }) => {
  const cart = 150 - 210 * EASE.camera(ramp(t, 20, 210));
  const middle = (left + right) / 2;
  return (
    <g>
      <clipPath id={`${id}w`}><path d={box(left, top, right - left, foot - top)} /></clipPath>
      <g clipPath={`url(#${id}w)`} stroke={INK} strokeWidth="1.200">
        <path d={box(left, top, right - left, foot - top)} fill="#CFE6FF" stroke="none" /><path d={`${ellipse(left + 34 + t * 0.06, top + 12, 15, 5)}${ellipse(left + 45 + t * 0.06, top + 8, 11, 6)}${ellipse(right - 40 + t * 0.04, top + 17, 13, 4)}`} fill="#FFFFFF" stroke="none" />
        <path d={box(left, foot - 13, right - left, 14)} fill="#A9B2C6" /><path d={`M${left} ${foot - 6}H${right}`} stroke="#FFC53D" strokeWidth="1.300" strokeDasharray="9 6" />
        {k < 1 && [-1, 1].map((q) => <use key={q} href={`#${id}l`} x={n1(q * (right - left) * 0.31)} />)}
        <g id={`${id}l`}><g transform={`translate(${n1(middle)} ${n1(foot - 12)}) scale(${k})`}>
          <path d="M-78 -45L-104 -78H-91L-62 -46Z" fill="#1F6FEB" /><path d="M-96 -78H-91L-62 -46H-67Z" fill="#1554C0" stroke="none" />
          <path d="M-92 -38Q-80 -46 -60 -46H52Q76 -44 84 -31Q86 -20 60 -18H-46Q-74 -20 -92 -38Z" fill="#FFFFFF" /><path d="M-86 -34Q-70 -20 -46 -18.500H60Q84 -20 84 -29Q70 -25 50 -25H-46Q-70 -26 -86 -34Z" fill="#C9D5EA" stroke="none" /><path d="M-80 -31Q-60 -25 -40 -25H60L83 -29" stroke="#1F6FEB" strokeWidth="2.400" fill="none" />
          <path d={range(13).map((i) => box(-54 + i * 8, -38, 3.400, 5)).join("")} fill="#35425F" stroke="none" /><path d="M64 -40Q74 -39 78 -34H66Z" fill="#35425F" /><path d="M-24 -22L-62 -8H-48L8 -22Z" fill="#9FB1D4" /><path d="M-34 -14H-14Q-10 -10 -14 -6H-34Q-37 -10 -34 -14Z" fill="#1F6FEB" /><path d="M-8 -18V-5M64 -18V-5" strokeWidth="2" /><path d={`${ellipse(-8, -2, 4)}${ellipse(64, -2, 3.400)}`} fill="#35425F" />
          <path d="M27 -33H40V-20H27Z" fill="#35425F" /><path d="M36 -23L60 -5L57 -1L33 -19Z" fill="#FFC53D" /><path d="M42 1H64V-4H42Z" fill="#DD1F26" /><path d={`${ellipse(47, 2, 3)}${ellipse(60, 2, 3)}`} fill="#35425F" />
          {range(3).map((i) => { const go = (t * 0.012 + i / 3) % 1; return <path key={i} d="M-4 -7H4V0H-4Z" transform={`translate(${n1(mix(35, 58, go))} ${n1(mix(-22, -5, go))}) rotate(37) scale(${n3(soft(go, 0, 0.14) * (1 - soft(go, 0.86, 1)))})`} fill={["#22A05A", "#DD1F26", "#6FA3F7"][i]} strokeWidth="1" />; })}
        </g></g>
        <g transform={`translate(${n1(middle + cart)} ${n1(foot - 2)}) scale(${k})`}><path d="M-44 -3H28M-44 -3" strokeWidth="1.800" /><path d="M-62 -4V-13H-54L-51 -18H-44V-4Z" fill="#FFC53D" /><path d="M-36 -4H-14V-7H-36ZM-8 -4H14V-7H-8Z" fill="#6E7F9F" /><path d="M-34 -7V-14H-26V-7ZM-24 -7V-12H-16V-7ZM4 -7V-15H12V-7Z" fill="#1F6FEB" /><path d="M-6 -7V-13H2V-7Z" fill="#C07A43" /><path d={[-58, -48, -32, -18, -4, 10].map((x) => ellipse(x, -2, 2.600)).join("")} fill="#35425F" /></g>
      </g>
      <path d={box(left, top, right - left, foot - top)} fill="none" stroke={INK} strokeWidth="4.600" /><path d={`${box(left, top, right - left, foot - top)}${range(3).map((i) => `M${n1(mix(left, right, (i + 1) / 4))} ${top}V${foot}`).join("")}`} fill="none" stroke="#E4EAF6" strokeWidth="2" />
      <path d={range(4).map((i) => { const x = mix(left, right, i / 4) + 8; return `M${n1(x)} ${n1(foot - 22)}L${n1(x + 14)} ${n1(top + 8)}M${n1(x + 6)} ${n1(foot - 22)}L${n1(x + 15)} ${n1(foot - 42)}`; }).join("")} stroke="#FFFFFF" strokeWidth="2" opacity="0.6" />
    </g>
  );
};
/** The baggage hall: a lamp turns, the belt starts, all sorts of cases come through the strips, and yours stops in the middle. */
const BaggageHall: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = isShort ? Math.min(1.1, (foot - near) / 214) : (foot - near) / 176;
  const [high, half] = [(foot - near) / k, (right - left) / 2 / k];
  const loop = { reach: isShort ? 124 : half - 172, wall: 104 };
  const front = isShort ? -50 : -40;
  const wallFoot = front - loop.wall * DEPTH;
  const way = wayOf(loop);
  const run = runAt(t);
  const come = soft(t, 0, 34);
  const gap = isShort ? 61 : 104;
  const all = Math.ceil((way + 60) / gap); // so many places on the ring, the back part of it is behind the wall
  const ring = all * gap;
  const middle = way / 2 - runAt(BELT.stop + 4); // the blue case has the place that ends in the middle
  const bags = range(all).map((i) => { const s = (((middle + run - i * gap) % ring) + ring) % ring - 30; return { i, s, kind: i === 0 ? 0 : 1 + ((i * 3) % 7) }; }).filter((b) => b.s > -14 && b.s < way + 12);
  // also the cases that are gone behind the wall count: their strips still swing out
  const passing = (at: number) => range(all).map((i) => ((((middle + run - i * gap - 14 - at) % ring) + ring) % ring) - 16).filter((past) => past < 260);
  const bits = Math.ceil(way / 8);
  const edge = (side: number) => range(bits + 1).map((i) => { const q = beltAt(loop, mix(-16, way + 16, i / bits), side); return `${n1(q.x)} ${n1(q.y)}`; });
  const belt = `M${edge(-BELT.half).join("L")}L${edge(BELT.half).reverse().join("L")}Z`;
  const plates = range(Math.ceil((way + 30) / 11)).map((i) => { const s = ((run + i * 11) % (Math.ceil((way + 30) / 11) * 11)) - 14; const [a, b, c] = [beltAt(loop, s, -BELT.half), beltAt(loop, s + 7, 0), beltAt(loop, s, BELT.half)]; return `M${n1(a.x)} ${n1(a.y)}Q${n1(b.x)} ${n1(b.y)} ${n1(c.x)} ${n1(c.y)}`; }).join("");
  const lean = (i: number) => rockAt(t, i);
  const pop = soft(t, BELT.stop + 4, BELT.stop + 32);
  const draw = (list: typeof bags, shown: (s: number) => number) => [...list].sort((a, b) => beltAt(loop, a.s).y - beltAt(loop, b.s).y).map((b) => { const q = beltAt(loop, b.s); return <g key={b.i} opacity={shown(b.s) < 1 ? shown(b.s).toFixed(3) : undefined}><Bag kind={b.kind} x={q.x} y={q.y} turn={q.turn} lean={lean(b.i)} tag={-lean(b.i) * 3 + 6 * Math.sin(t * 0.13 + b.i)} /></g>; });
  // a case is drawn behind the strips and before them; the second one gets clear while the strips slide off it
  const outside = (s: number) => soft(s, 2, 26) * (1 - soft(s, way - 24, way));
  const inside = (s: number) => soft(s, -14, -4) * (1 - soft(s, way + 2, way + 12));
  const windowSpan = isShort ? [-72, 72] : [-loop.reach + 62, loop.reach - 62];
  const signY = -high + (isShort ? 8 : 5);
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}a`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#DDE6F6" stopOpacity="0" /><stop offset="0.22" stopColor="#DDE6F6" stopOpacity="0.95" /><stop offset="1" stopColor="#C8D5EE" /></linearGradient></defs>
      <g transform={page.place}>
        <g transform={`translate(100 ${n1(foot + (1 - come) * 170)}) scale(${k.toFixed(3)})`}>
          <path d={box(-half - 4, -high - 4, half * 2 + 8, high + wallFoot + 4)} fill={`url(#${id}a)`} />
          {/* floor of big stone tiles with the shine of the windows, skirting, the yellow line to wait behind */}
          <path d={box(-half - 4, wallFoot, half * 2 + 8, 200)} fill="#EDE6DA" stroke={INK} strokeWidth="1.500" /><path d={`${range(Math.ceil(half / 24) + 2).map((i) => { const x = (i - Math.ceil(half / 48)) * 48 - 24; return `M${n1(x * 0.86)} ${n1(wallFoot)}L${n1(x * 1.18)} 6`; }).join("")}${[0.16, 0.42, 0.76].map((q) => `M${n1(-half)} ${n1(wallFoot * (1 - q))}H${n1(half)}`).join("")}`} stroke="#CFC4B0" strokeWidth="1.200" />
          <path d={box(-half - 4, wallFoot - 4, half * 2 + 8, 4)} fill="#8FA3C8" stroke={INK} strokeWidth="1.100" />
          <Apron id={id} left={windowSpan[0]} right={windowSpan[1]} top={-high + (isShort ? 34 : 9)} k={isShort ? 1 : 0.66} foot={wallFoot - 13} t={t} />
          {/* the sign that hangs from the ceiling */}
          <g transform={`translate(${isShort ? 0 : n1(-half + 82)} ${n1(signY)}) scale(${isShort ? 1 : 0.84}) rotate(${n1(1.2 * Math.exp(-t / 60) * Math.sin(t * 0.12))})`} stroke={INK} strokeWidth="1.500"><path d="M-62 0H62V19H-62Z" fill="#FFC53D" /><path d="M-62 15.500H62V19H-62Z" fill="#E0A211" stroke="none" /><path d="M-57 3H-43V15H-57Z" fill="#141414" stroke="none" /><path d="M-54 7H-46V13H-54ZM-51.500 7V5H-48.500V7" fill="none" stroke="#FFC53D" strokeWidth="1.300" /><text x="2" y="13.500" fontFamily={FONT.display} fontWeight="700" fontSize="13" textAnchor="middle" fill={INK} stroke="none">GEPÄCKAUSGABE</text><circle cx="52" cy="9.500" r="6.500" fill="#1F6FEB" strokeWidth="1.200" /><text x="52" y="13.300" fontFamily={FONT.display} fontWeight="700" fontSize="10.500" textAnchor="middle" fill="#FFFFFF" stroke="none">3</text></g>
          {/* belt: shadow on the floor, steel side, rubber plates that lie over each other */}
          <g transform={`translate(0 ${front})`}>
            <path d={`${box(-loop.reach - 25, -loop.wall * DEPTH - 60, 50, 62)}${box(loop.reach - 25, -loop.wall * DEPTH - 60, 50, 62)}`} fill="#17213F" />
            <path d={belt} transform="translate(5 17)" fill="#8C8068" opacity="0.45" />
            <path d={belt} transform="translate(0 12)" fill="#8FA0C0" stroke={INK} strokeWidth="1.600" /><path d={belt} transform="translate(0 7)" fill="#C9D5EA" /><path d={belt} transform="translate(0 2.500)" fill="#EEF3FB" />
            <path d={belt} fill="#3A4664" stroke={INK} strokeWidth="1.700" /><path d={plates} fill="none" stroke="#1B2542" strokeWidth="1.900" /><path d={plates} transform="translate(1.200 .6)" fill="none" stroke="#667599" strokeWidth=".9" />
            {draw(bags.filter(({ s }) => outside(s) < 1), inside)}
            <Hatch x={-loop.reach} y={-loop.wall * DEPTH + 2} w={50} h={62} past={passing(4)} isOut t={t} /><Hatch x={loop.reach} y={-loop.wall * DEPTH + 2} w={50} h={62} past={passing(way - 6)} isOut={false} t={t} />
            {draw(bags.filter(({ s }) => outside(s) > 0), outside)}
            {/* yours has come: a heart jumps up */}
            {pop > 0 && <g transform={`translate(0 ${n1(-68 - 5 * pop + 1.500 * Math.sin(t * 0.09))}) scale(${n1(pop * 2)})`}><path d={HEART} fill="#DD1F26" stroke={INK} strokeWidth=".9" /><path d="M-2.600 -2.500Q-2.300 -3.800 -1.300 -3.700" stroke="#FFB3AE" strokeWidth=".9" fill="none" /></g>}
          </g>
          {/* in front: the yellow line and a trolley that rolls up to take the case */}
          <path d={`M${n1(-half)} -10H${n1(half)}`} stroke="#E0A211" strokeWidth="3.400" strokeLinecap="butt" />
          <g transform={`translate(${n1(mix(-half - 60, isShort ? -78 : -120, EASE.inOut(ramp(t, 150, 236))))} -8)`} stroke={INK} strokeWidth="1.500"><path d={ellipse(4, 3, 34, 3.500)} fill={INK} opacity="0.2" stroke="none" /><path d="M-24 -4L-30 -47H-37" fill="none" strokeWidth="4.600" /><path d="M-24 -4L-30 -47H-37" fill="none" stroke="#C9D5EA" strokeWidth="2" /><path d="M-38 -47H-31" stroke="#DD1F26" strokeWidth="4.200" /><path d="M-29 -36H-10V-26H-27.500Z" fill="#C9D5EA" /><path d="M-26 -6H32V-1.500H-26Z" fill="#9FB1D4" /><path d="M30 -6V-15" strokeWidth="2.600" /><path d={`${ellipse(-20, 2, 4)}${ellipse(26, 2, 4)}`} fill="#35425F" /><path d={`${ellipse(-20, 2, 1.300)}${ellipse(26, 2, 1.300)}`} fill="#C9D5EA" stroke="none" /></g>
        </g>
      </g>
    </Full>
  );
};
/** The object has come in on a belt too: soft strips slide off it, and behind it the next cases roll by. */
const ArrivalBelt: React.FC<ObjectFx & { isFront: boolean }> = ({ size, duration, isFront, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isShort = H > W;
  const half = isShort ? 184 : 446;
  const count = isShort ? 5 : 10;
  const come = soft(t, 0, 20);
  const run = runAt(t + 34) * 0.9;
  const strips = range(9).map((i) => { const a = turnOf(curtainAt(t, i)); const mid = 100 + (i - 4) * 19.500; const long = 192 * (Math.cos(a) + 0.35 * Math.sin(a)); const wide = 10 * (1 + 0.1 * Math.sin(a)); const drift = 2.200 * Math.sin(t * 0.05 + i * 0.8) * (0.4 + Math.exp(-t / 50)); return { i, d: `M${n1(mid - 9.700)} -20H${n1(mid + 9.700)}L${n1(mid + wide + drift)} ${n1(-20 + long)}H${n1(mid - wide + drift)}Z`, shine: `M${n1(mid - 5.500)} -14L${n1(mid - 5.500 + drift * 0.9)} ${n1(-24 + long)}` }; });
  // a strip in front of the object fades over to its place behind it while it slides off
  const shown = strips.map((s) => { const front = t > 60 ? 0 : soft(curtainAt(t, s.i), 10, 50); return { ...s, seen: isFront ? front : 1 - front }; }).filter((s) => s.seen > 0);
  const curtain = shown.map((s) => <g key={s.i} opacity={n3(s.seen)}><path d={s.d} fill="#BFDCFB" fillOpacity={isFront ? 0.45 : 0.75} stroke="#5B7DB8" strokeWidth="1.300" /><path d={s.shine} stroke="#FFFFFF" strokeWidth="2" opacity="0.9" /></g>);
  if (isFront) return shown.length ? <OnObject size={size} opacity={seen * come}>{curtain}</OnObject> : null;
  const ring = count * 98;
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g opacity={come}>
        {curtain}
        <path d="M6 -26H194Q198 -26 198 -22T194 -18H6Q2 -18 2 -22T6 -26Z" fill="#C9D5EA" stroke={INK} strokeWidth="1.700" /><path d="M8 -23.500H192" stroke="#FFFFFF" strokeWidth="1.500" /><path d={range(9).map((i) => ellipse(100 + (i - 4) * 19.500, -20.500, 1.400)).join("")} fill="#35425F" />
      </g>
      <g transform={`translate(0 ${n1((1 - come) * 24)})`} opacity={come}>
        {/* the moving belt behind, the cases on it */}
        <path d={box(100 - half, 171, half * 2, 11)} fill="#3A4664" stroke={INK} strokeWidth="1.600" /><path d={rollers(100 - half + (run % 14), 97 + half, 14).map((x) => `M${n1(x)} 171.500q4 5 0 10`).join("")} stroke="#667599" strokeWidth="1.300" fill="none" />
        {range(count).map((i) => { const x = 100 - ring / 2 + ((run + i * 98 + 40) % ring); return Math.abs(x - 100) > half + 30 ? null : <Bag key={i} kind={[5, 1, 6, 4, 2][i % 5]} x={x} y={177} lean={rockAt(t + 34, i + 3)} tag={8 * Math.sin(t * 0.12 + i * 2)} />; })}
        {/* the roller table in front, on which the object stands */}
        <path d={box(100 - half, 182, half * 2, 15)} fill="#DCE5F5" stroke={INK} strokeWidth="1.700" /><path d={rollers(100 - half + 8, 100 + half, 13).map((x) => ellipse(x, 187.500, 4.200)).join("")} fill="#9FB1D4" stroke={INK} strokeWidth="1.200" /><path d={rollers(100 - half + 8, 100 + half, 13).map((x) => { const a = run / 4.2; return `M${n1(x)} 187.500l${n1(Math.cos(a) * 3.400)} ${n1(Math.sin(a) * 3.400)}`; }).join("")} stroke={INK} strokeWidth="1" />
        <path d={box(100 - half, 193, half * 2, 5)} fill="#FFC53D" stroke={INK} strokeWidth="1.200" /><path d={rollers(100 - half, 90 + half, 12).map((x) => `M${n1(x)} 198l5 -5h5l-5 5Z`).join("")} fill="#141414" />
      </g>
    </OnObject>
  );
};
const Arrival: React.FC<ObjectFx> = (props) => <><ArrivalBelt {...props} isFront={false} /><ArrivalBelt {...props} isFront /></>;

/* ------------------------------------------------------------------ MapUnfold */
const PAPER = { edge: "#FFFDF4", land: "#FBF3DD", home: "#FFE593", sea: "#A6D0FF" };
const dots = (list: readonly LonLat[], r: number) => list.map((q) => { const [x, y] = placeOf(q); return ellipse(x, y, r); }).join("");
/** The printed side: land, sea, borders, rivers, motorways, towns, wind rose, scale, and the ring of a coffee cup. */
const PrintedMap: React.FC<{ route: number }> = ({ route }) => {
  const [wide, high] = [MAP.columns * MAP.wide, MAP.high * 2];
  const label = (word: string, lon: number, lat: number, size: number, color: string, spacing = 0) => { const [x, y] = placeOf([lon, lat]); return <text key={word} x={n1(x)} y={n1(y)} fontFamily={FONT.display} fontWeight="600" fontSize={size} letterSpacing={spacing} textAnchor="middle" fill={color} stroke="none">{word}</text>; };
  return (
    <g stroke={INK} strokeWidth="1">
      <path d={box(0, 0, wide, high)} fill={PAPER.land} stroke="none" />
      <path d={range(26).map((i) => ellipse(pick(i, "mwx") * wide, 40 + pick(i, "mwy") * 130, 5 + pick(i, "mwr") * 9, 3 + pick(i, "mwq") * 4)).join("")} fill="#D5E3B5" stroke="none" />
      <path d={SEA} fill={PAPER.sea} stroke="#3E7CC4" strokeWidth="1.200" /><path d={ISLANDS} fill={PAPER.land} stroke="#3E7CC4" strokeWidth="1" />
      <path d={GERMANY} fill={PAPER.home} stroke="none" /><path d={[[10.6, 51.7, 9, 5], [8.2, 48.2, 4, 10], [13.2, 49, 6, 8], [9.9, 53, 10, 4], [10.6, 50.6, 12, 3.5]].map(([lon, lat, a, b]) => { const [x, y] = placeOf([lon, lat]); return ellipse(x, y, a, b); }).join("")} fill="#CFDB7E" stroke="none" />
      {/* the mountains in the south, shaded on the right */}
      <path d={range(17).map((i) => { const [x, y] = placeOf([6.6 + i * 0.52, 46.98 + 0.3 * pick(i, "max")]); return `M${n1(x - 5)} ${n1(y)}L${n1(x)} ${n1(y - 8)}L${n1(x + 5)} ${n1(y)}Z`; }).join("")} fill="#C9B79A" strokeWidth=".6" />
      <path d={BORDERS} fill="none" stroke="#9A7F9E" strokeWidth="1.300" strokeDasharray="4 2 1 2" /><path d={GERMANY} fill="none" stroke="#D93025" strokeWidth="4" opacity="0.28" /><path d={GERMANY} fill="none" stroke="#B8231A" strokeWidth="1.400" />
      <path d={RIVERS} fill="none" stroke="#4F95E0" strokeWidth="1.700" /><path d={ROADS} fill="none" stroke="#E0701F" strokeWidth="2.200" /><path d={ROADS} fill="none" stroke="#FFD75E" strokeWidth=".8" />
      <path d={range(5).map((i) => `M${(i + 1) * 52 - 26} 0V${high}`).join("") + range(4).map((i) => `M0 ${(i + 1) * 35.2}H${wide}`).join("")} stroke="#5B7DB8" strokeWidth=".6" opacity="0.45" />
      <path d={dots(Object.values(CITIES), 2.300)} fill="#FFFFFF" strokeWidth="1.200" /><path d={dots([[4.9, 52.35], [2.35, 48.85], [21, 52.2], [14.4, 50.1], [16.4, 48.2], [4.35, 50.85], [12.55, 55.4], [8.55, 47.38]], 1.900)} fill="#DD1F26" strokeWidth=".9" />
      {label("DEUTSCHLAND", 11.35, 51.8, 8.500, "#8A2A1A", 1.200)}{label("FRANKREICH", 3.4, 48.9, 8, "#7A6B8E", 1)}{label("POLEN", 18.4, 52, 8, "#7A6B8E", 1)}{label("TSCHECHIEN", 15.6, 49.55, 6, "#7A6B8E", 0.6)}{label("ÖSTERREICH", 15, 47.35, 6, "#7A6B8E", 0.6)}{label("NORDSEE", 4.2, 54.3, 8, "#2F66B0", 1)}{label("OSTSEE", 16.8, 55, 7, "#2F66B0", 1)}
      {/* the way through the country, drawn with a red pen */}
      <path d={`M${placeOf(CITIES.muenchen).join(" ")}Q170 128 ${placeOf(CITIES.frankfurt).join(" ")}Q112 84 ${placeOf(CITIES.koeln).join(" ")}Q128 60 ${placeOf(CITIES.hamburg).join(" ")}Q176 34 ${placeOf(CITIES.berlin).join(" ")}`} pathLength="1" fill="none" stroke="#DD1F26" strokeWidth="2.600" strokeDasharray="1" strokeDashoffset={n3(1 - route)} opacity={route > 0 ? 1 : 0} />
      <g transform="translate(26 148)"><circle r="13" fill="#FFFDF4" /><path d="M0 -12L3 0L0 12L-3 0Z" fill="#DD1F26" strokeWidth=".8" /><path d="M-12 0L0 -3L12 0L0 3Z" fill="#FFFFFF" strokeWidth=".8" /><path d="M0 0L3 0L0 12L-3 0Z" fill="#35425F" strokeWidth=".6" /></g>
      <path d="M252 160H300V163H252ZM264 160H276V163H264ZM288 160H300V163H288Z" fill={INK} fillRule="evenodd" strokeWidth=".7" />
      <circle cx="270" cy="112" r="19" fill="none" stroke="#9A6A3C" strokeWidth="2.600" opacity="0.4" strokeDasharray="88 9 14 5" /><circle cx="268" cy="146" r="1.700" fill="#9A6A3C" opacity="0.4" stroke="none" />
    </g>
  );
};
/** The other side: the blue cover with its title, and the list of places. */
const MapCover: React.FC = () => (
  <g stroke="none">
    <path d={box(0, 0, 312, 88)} fill="#1F6FEB" /><path d={range(3).map((i) => box(i * 104 + 52, 0, 52, 88)).join("")} fill="#FFFDF4" />
    <path d={range(3).map((q) => range(12).map((i) => `M${q * 104 + 58} ${12 + i * 6}h${n1(12 + pick(q * 12 + i, "mcl") * 24)}`).join("")).join("")} stroke="#9AA9C6" strokeWidth="1.700" />
    {range(3).map((i) => <g key={i} transform={`translate(${i * 104 + 26} 0)`}><path d="M-22 14H22V38H-22Z" fill="#FFC53D" /><text y="31" fontFamily={FONT.display} fontWeight="700" fontSize="15" textAnchor="middle" fill={INK}>KARTE</text><path d="M-14 72Q-6 50 2 60T16 46" stroke="#FFFFFF" strokeWidth="2.400" fill="none" strokeDasharray="5 4" /><circle cx="16" cy="46" r="3.500" fill="#DD1F26" /></g>)}
  </g>
);
/** Paper buildings that stand up on the map, on 0, 0; `stand` = 1 upright. While they rise they are darker, as the light grazes them. */
const PopUp: React.FC<{ at: readonly [number, number]; stand: number; k?: number; children: React.ReactNode }> = ({ at, stand, k = 1, children }) => stand <= 0.02 ? null : (
  <g transform={`translate(${n1(at[0])} ${n1(at[1])})`} stroke={INK} strokeWidth="1.300">
    <path d={`M-13 1L13 1L${n1(13 + 15 * stand)} ${n1(-7 * stand)}H${n1(-6 + 15 * stand)}Z`} transform={`scale(${k})`} fill={INK} opacity="0.2" stroke="none" />
    <g transform={`scale(${k} ${n3(stand * k)})`}>{children}</g>
  </g>
);
const LANDMARKS: { at: LonLat; from: number; k: number; draw: React.ReactNode }[] = [
  { at: [6.6, 54.5], from: 8, k: 1, draw: <><path d="M-9 -4H10L6 1H-6Z" fill="#DD1F26" /><path d="M0 -4V-24" /><path d="M1.500 -23Q12 -15 11 -6H1.500Z" fill="#FFFFFF" /><path d="M-1.500 -20Q-9 -12 -9 -6H-1.500Z" fill="#CFE0FB" /></> },
  { at: [10, 53.6], from: 0, k: 1, draw: <><path d="M-13 0L-10 -25H-6L-3 0M-11.500 -12H-4.500M-20 -25H8L-6 -33Z" fill="#FFC53D" /><path d="M4 -25V-14M1 -14H7V-9H1Z" fill="#1F6FEB" /><path d="M0 0V-6H8V0ZM8 0V-6H16V0Z" fill="#DD1F26" /></> },
  { at: [13.4, 52.55], from: 6, k: 1.050, draw: <><path d="M8.500 0L10 -36H12L13.500 0Z" fill="#E6ECF7" /><circle cx="11" cy="-36" r="4.500" fill="#C9D5EA" /><path d="M10.500 -40L11 -51L11.500 -40Z" fill="#DD1F26" /><path d="M-18 0V-13H-15V0ZM-12 0V-13H-9V0ZM-6 0V-13H-3V0ZM0 0V-13H3V0ZM-19 -18H4V-13H-19Z" fill="#E8D3A4" /><path d="M-13 -18V-22H-2V-18Z" fill="#6CB7A0" /></> },
  { at: [6.96, 50.98], from: 12, k: 1, draw: <><path d="M-9 0V-22L-5 -38L-1 -22V0ZM1 0V-22L5 -38L9 -22V0Z" fill="#A9B2C6" /><path d="M5 -37L8.500 -22V-.5H5Z" fill="#7F8CA8" stroke="none" /><path d="M-2 0V-15L0 -18L2 -15V0Z" fill="#8E97AB" /><path d="M-6.500 -19h3v7h-3zM3.500 -19h3v7h-3zM-6.500 -8h3v6h-3zM3.500 -8h3v6h-3z" fill="#35425F" strokeWidth=".6" /></> },
  { at: [8.75, 50.1], from: 18, k: 0.950, draw: <><path d="M-12 0V-22H-5V0Z" fill="#6FA3F7" /><path d="M-4 0V-34L0 -39L4 -34V0Z" fill="#1F6FEB" /><path d="M5 0V-27H12V0Z" fill="#CFE0FB" /><path d={`${range(4).map((i) => box(-10.500, -19 + i * 4.600, 4, 1.800) + box(6.500, -24 + i * 5, 4, 1.800)).join("")}${range(6).map((i) => box(-2.200, -32 + i * 5, 4.400, 1.800)).join("")}`} fill="#FFE08A" stroke="none" /></> },
  { at: [8.3, 48.3], from: 26, k: 1, draw: <path d={firs([[-8, 0, 15], [7, 0, 16], [0, 1, 21]])} fill="#2E7D4F" /> },
  { at: [11.6, 48.2], from: 24, k: 0.950, draw: <><path d="M-4 0V-13L3 -18L12 -13V0Z" fill="#D8674A" /><path d="M-11 0V-25H-5V0ZM-1 0V-25H5V0Z" fill="#E98C5F" /><path d="M-12 -25Q-12.500 -31 -8 -34Q-3.500 -31 -4 -25ZM-2 -25Q-2.500 -31 2 -34Q6.500 -31 6 -25Z" fill="#4FA08A" /><path d="M-8 -34V-37M2 -34V-37M-9.500 -20h3v5h-3zM.5 -20h3v5h-3z" fill="#35425F" strokeWidth=".8" /></> },
  { at: [11.2, 47.1], from: 32, k: 1, draw: <><path d="M-34 1L-22 -14L-15 -8L-3 -21L8 -7L17 -16L33 1Z" fill="#8FA9DC" /><path d="M-22 -14L-15 -8L-19 1H-24ZM-3 -21L8 -7L2 1L-4 -8ZM17 -16L33 1H20Z" fill="#6684C4" stroke="none" /><path d="M-22 -14L-26 -9L-22 -10L-18.500 -10.500ZM-3 -21L-9.500 -14L-5 -15L-2 -12L2 -14.500ZM17 -16L12 -11L17 -12L21 -11.500Z" fill="#FFFFFF" strokeWidth=".9" /></> },
];
const GORES = ["#DD1F26", "#FFFFFF", "#FFC53D", "#FFFFFF", "#DD1F26"];
/** A paper balloon: gores that are narrower at the side, ropes, basket with a small case in it. */
const PaperBalloon: React.FC<{ x: number; y: number; k: number; sway: number; flame: number }> = ({ x, y, k, sway, flame }) => {
  const at = (i: number, r: number) => Math.sin(((i / 5 - 0.5) * Math.PI * 0.98)) * r;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n3(k)}) rotate(${n1(sway)})`} stroke={INK} strokeWidth="1.500">
      {GORES.map((color, i) => <path key={i} d={`M0 -34C${n1(at(i, 24))} -34 ${n1(at(i, 25))} -4 ${n1(at(i, 7))} 11H${n1(at(i + 1, 7))}C${n1(at(i + 1, 25))} -4 ${n1(at(i + 1, 24))} -34 0 -34Z`} fill={color} strokeWidth="1.100" />)}
      <path d="M0 -34C24 -34 25 -4 7 11H3C16 -4 18 -28 0 -34Z" fill={INK} opacity="0.14" stroke="none" /><path d="M-12 -21Q-9 -28 -4 -30" stroke="#FFFFFF" strokeWidth="2" fill="none" />
      <path d="M-6.500 11L-5 23M6.500 11L5 23M0 11V20" strokeWidth="1" /><path d={`M-1.800 18Q0 ${n1(12 - flame * 4)} 1.800 18Z`} fill="#FF9A1F" strokeWidth=".7" />
      <path d="M-2 23V19H4V23Z" fill="#1F6FEB" strokeWidth="1" /><path d="M-6 23H6L5 32H-5Z" fill="#C98F5A" /><path d="M-5.500 26H5.500M-5.200 29H5.200" stroke="#7D4E28" strokeWidth=".9" />
    </g>
  );
};
/** A road map comes sliding over a wooden table, opens crease by crease, towns stand up from it, a balloon rises to the object. */
const RoadMap: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = isShort ? Math.min(1.08, (foot - near) / 214) : (foot - near) / 142;
  const [high, half] = [(foot - near) / k, (right - left) / 2 / k];
  const view = isShort ? { depth: 0.76, rise: 0.65 } : { depth: 0.38, rise: 0.92 };
  const large = isShort ? 1.08 : 1.32; // size of the map on the table
  const crease = -(MAP.high * view.depth * large + (isShort ? 15 : 9));
  const tableTop = -high + (isShort ? 22 : 16);
  const come = soft(t, 0, 32);
  const slid = ramp(t, 4, 4 + SHOW.slide);
  const slide = (half + 130) * (1 - slid) ** 2; // friction stops it with an even pull
  const panels = panelsAt(t, view);
  const onMap = (q: LonLat): readonly [number, number] => { const [x, y] = placeOf(q); return [(x - 156) * large, crease + (y - MAP.high) * view.depth * large]; };
  const route = EASE.inOut(ramp(t, SHOW.fly[0] + 4, SHOW.fly[0] + 72));
  const dust = ramp(t, LANDED - 4, LANDED + 42);
  const start = onMap(CITIES.leipzig);
  const spotOf = ([x, y]: readonly [number, number]): readonly [number, number] => [100 + x * k, foot + y * k];
  const s = spotOf(start);
  const side = isShort ? right - 21 : Math.min(right - 34, page.wordsRight + 14);
  const way: readonly (readonly [number, number])[] = [s, [side, near + (isShort ? 6 : 12)], [side + 2, page.wordsTop], isShort ? [right - 27, 34] : [right - 215, 92]];
  const balloon = balloonAt(t, way);
  const trail = range(27).map((i) => i / 26).filter((q) => q < balloon.k - 0.09).map((q) => { const [x, y] = throughAt(way, q); return ellipse(x, y, (1.700 + q * 0.8) * soft(balloon.k - 0.09 - q, 0, 0.07)); }).join("");
  const steam = range(3).map((i) => { const go = (t * 0.009 + i / 3) % 1; return { go, d: `M${n1(i * 4 - 4)} ${n1(-24 - go * 16)}q${n1(3 * Math.sin(t * 0.05 + i))} -4 0 -7t0 -7` }; });
  const planks = range(4).map((i) => tableTop * (1 - ((i + 1) / 4.300) ** 1.25));
  return (
    <Full opacity={seen}>
      <defs>
        <clipPath id={`${id}c`}><path d={box(-0.3, 0, MAP.wide + 0.6, MAP.high + 0.4)} /></clipPath>
        <g id={`${id}m`}><PrintedMap route={route} /></g><g id={`${id}b`}><MapCover /></g>
        <linearGradient id={`${id}t`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#EBC592" /><stop offset="1" stopColor="#CF9558" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <g transform={`translate(100 ${n1(foot + (1 - come) * 190)}) scale(${n3(k)})`}>
          {/* the table: thick edge at the back, planks, grain, knots */}
          <path d={box(-half - 4, tableTop, half * 2 + 8, 240)} fill={`url(#${id}t)`} stroke={INK} strokeWidth="1.700" /><path d={box(-half - 4, tableTop, half * 2 + 8, 3)} fill="#F8DDB0" />
          <path d={planks.map((y) => `M${n1(-half - 4)} ${n1(y)}H${n1(half + 4)}`).join("")} stroke="#8A5A2E" strokeWidth="1.500" /><path d={range(isShort ? 22 : 40).map((i) => { const [x, y] = [mix(-half, half, pick(i, "mgx")), mix(tableTop + 8, 4, pick(i, "mgy"))]; return `M${n1(x)} ${n1(y)}q12 -2.500 24 0t26 0`; }).join("")} fill="none" stroke="#B27A41" strokeWidth="1" />
          <path d={[[-0.7, 0.93], [0.86, 0.5], [-0.93, 0.35], [0.4, 0.97]].map(([x, y]) => ellipse(x * half, tableTop * y, 4, 1.900) + ellipse(x * half, tableTop * y, 1.800, 0.8)).join("")} fill="none" stroke="#8A5A2E" strokeWidth="1.100" />
          {/* on it: coffee, a camera, a pencil; on 16:9 there is room for cases and a globe */}
          <g transform={`translate(${n1(isShort ? -half + 32 : -half + 76)} ${n1(tableTop + (isShort ? 20 : 40))})`} stroke={INK} strokeWidth="1.500"><path d={ellipse(6, 1, 19, 5)} fill={INK} opacity="0.2" stroke="none" /><path d={ellipse(0, 0, 18, 5)} fill="#FFFFFF" /><path d="M10 -18Q20 -20 18 -12T8 -5" fill="none" strokeWidth="4.400" /><path d="M10 -18Q20 -20 18 -12T8 -5" fill="none" stroke="#2B78F0" strokeWidth="1.800" /><path d="M-11 -21H11L8 0Q0 3 -8 0Z" fill="#2B78F0" /><path d="M4 -21H11L8 0L3 1Z" fill="#1554C0" stroke="none" /><path d={ellipse(0, -21, 11, 3)} fill="#6B3D1B" /><path d="M-4 -21Q0 -23 4 -21Q0 -19 -4 -21" fill="#C98F5A" stroke="none" />{steam.map((q, i) => <path key={i} d={q.d} fill="none" stroke="#FFFFFF" strokeWidth="2.200" opacity={n1(Math.sin(q.go * Math.PI) * 0.9)} />)}</g>
          <g transform={`translate(${n1(isShort ? half - 34 : half - 90)} ${n1(tableTop + (isShort ? 19 : 38))})`} stroke={INK} strokeWidth="1.500"><path d={ellipse(4, 1, 24, 4)} fill={INK} opacity="0.2" stroke="none" /><path d="M-18 -18H-9L-6 -23H6L9 -18H18V0H-18Z" fill="#35425F" /><path d="M-18 -13H18V-5H-18Z" fill="#C07A43" /><circle cy="-9" r="8" fill="#C9D5EA" /><circle cy="-9" r="5.500" fill="#17213F" /><path d="M-3 -11A4 4 0 0 1 0 -13" stroke="#9CC3FF" strokeWidth="1.500" fill="none" /><path d="M10 -17H15V-14.500H10Z" fill="#FFE27A" strokeWidth=".9" /><path d="M-15 -18V-20.500H-10V-18Z" fill="#DD1F26" strokeWidth="1" /></g>
          {!isShort && <><Bag kind={4} x={-half + 150} y={tableTop + 38} lean={0} tag={4} k={0.9} /><Bag kind={6} x={-half + 188} y={tableTop + 44} lean={0} tag={-4} k={0.8} /><Bag kind={5} x={half - 168} y={tableTop + 42} lean={0} tag={3} k={0.9} /><Bag kind={7} x={half - 214} y={tableTop + 36} lean={0} tag={0} k={0.8} /></>}
          {/* the map: its shadow, the panels, the edges of the paper */}
          <g transform={`translate(${n1(slide)} ${n1(crease)}) rotate(${n1(slide * 0.05)}) scale(${large})`}>
            <path d={panels.map((q) => q.edge).join("")} transform="translate(4 5)" fill={INK} opacity="0.2" />
            {panels.map((q) => <g key={q.key} transform={q.matrix}><g clipPath={`url(#${id}c)`}><use href={`#${id}${q.isBack ? "b" : "m"}`} x={-q.c * MAP.wide} y={q.isBack ? 0 : -q.row * MAP.high} /></g><path d={box(-0.3, 0, MAP.wide + 0.6, MAP.high)} fill={INK} opacity={n3(Math.max(0, q.shade))} /></g>)}
            <path d={panels.map((q) => q.edge).join("")} fill="none" stroke="#6E6248" strokeWidth=".8" opacity="0.7" />
          </g>
          {/* the half falls down: air and dust fly out at the back */}
          {dust > 0 && dust < 1 && <path d={range(16).map((i) => { const x = (i / 15 - 0.5) * 310 * large; const out = 1 - Math.exp(-dust * 4); return ellipse(x * (1 + out * 0.08), crease - MAP.high * view.depth * large - 2 - out * mix(4, 14, pick(i, "mdy")), mix(2, 4.500, pick(i, "mdr")) * soft(dust, 0, 0.3) * (1 - dust * 0.4)); }).join("")} fill="#FFF6E2" stroke="#B27A41" strokeWidth=".8" opacity={n3(1 - soft(dust, 0.2, 1))} />}
          {LANDMARKS.map((q) => <PopUp key={q.from} at={onMap(q.at)} stand={standUp(t - SHOW.pops - q.from)} k={q.k * 1.16}>{q.draw}</PopUp>)}
          {/* a pencil in front */}
          <g transform={`translate(${n1(isShort ? 120 : 260)} -7) rotate(${n1(-6 + settle(t - LANDED, 2.500, 42))})`} stroke={INK} strokeWidth="1.300"><path d="M-30 4H28" stroke={INK} strokeWidth="3" opacity="0.18" /><path d="M-32 -3H18L30 0L18 3H-32Z" fill="#F4DDB4" /><path d="M-26 -3H18V3H-26Z" fill="#DD1F26" /><path d="M-26 1H18V3H-26Z" fill="#A8141A" stroke="none" /><path d="M26 -1L30 0L26 1Z" fill={INK} /><path d="M-32 -3H-26V3H-32Z" fill="#FFB3AE" /></g>
        </g>
        {/* the balloon, larger the nearer it comes */}
        <path d={trail} fill="#1F6FEB" />
        {t > SHOW.pops + 22 && <PaperBalloon x={balloon.x} y={balloon.y - 32 * balloon.grow} k={balloon.grow * soft(t, SHOW.pops + 22, SHOW.pops + 52) * (isShort ? 0.86 : 1)} sway={3 * Math.sin(t * 0.045 + 1.5)} flame={0.5 + 0.5 * Math.sin(t * 0.13)} />}
      </g>
    </Full>
  );
};
/** The object is the middle of a pop-up book: hills, trees, sun and clouds of card stand up behind it, one after the other. */
const PopUpHills: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const layer = (from: number, y: number, children: React.ReactNode, sway = 0) => { const stand = standUp(t - from, 42); return stand <= 0.02 ? null : <g transform={`translate(0 ${y}) scale(1 ${n3(stand)}) skewX(${n1(sway * Math.sin(t * 0.04))}) translate(0 ${-y})`}>{children}</g>; };
  const base = soft(t, 0, 24);
  const card = (d: string, fill: string, shade: string, from: number) => <><path d={d} transform="translate(3.500 0)" fill={INK} opacity="0.16" /><path d={d} fill={fill} stroke={INK} strokeWidth="1.700" /><path d={d} fill="none" stroke="#FFFFFF" strokeWidth="1.200" transform="translate(100 190) scale(.965 .955) translate(-100 -190)" opacity="0.75" /><path d={d} fill={shade} opacity={n3(0.5 * (1 - Math.min(1, standUp(t - from, 42))))} /></>;
  const nod = 1.600 * Math.sin(t * 0.055);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g transform={`translate(100 0) scale(${n3(base)} 1) translate(-100 0)`}>
        <path d="M-44 208L-26 184H226L244 208Q172 200 100 207Q28 200 -44 208Z" transform="translate(3 4)" fill={INK} opacity="0.18" />
        <path d="M-46 208L-28 180Q40 174 100 181Q160 174 228 180L246 208Q172 200 100 207Q28 200 -46 208Z" fill={PAPER.edge} stroke={INK} strokeWidth="1.700" /><path d="M-46 208Q28 200 100 207Q172 200 246 208L245 211Q172 203 100 210Q28 203 -45 211Z" fill="#DDD3BC" stroke={INK} strokeWidth="1.200" />
        <path d="M100 181V207" stroke="#A99E86" strokeWidth="1.600" /><path d="M-32 196Q40 189 92 195M108 195Q168 189 232 196" stroke="#1F6FEB" strokeWidth="1.600" strokeDasharray="6 5" fill="none" />
      </g>
      {/* the sun on its strut, the clouds on theirs: they nod after they have stood up */}
      {layer(34, 184, <g transform={`rotate(${n1(nod)} 24 184)`}><path d="M22.500 184V44H27.500V184Z" fill="#E8DFC9" stroke={INK} strokeWidth="1.200" /><g transform={`translate(25 24) rotate(${n1(t * 0.25)})`}><path d={`${range(14).map((i) => { const a = (i / 14) * 2 * Math.PI; const b = a + Math.PI / 14; return `${i ? "L" : "M"}${n1(Math.cos(a) * 27)} ${n1(Math.sin(a) * 27)}L${n1(Math.cos(b) * 20)} ${n1(Math.sin(b) * 20)}`; }).join("")}Z`} fill="#FF9A1F" stroke={INK} strokeWidth="1.500" /></g><circle cx="25" cy="24" r="16" fill="#FFC53D" stroke={INK} strokeWidth="1.600" /><path d="M25 8A16 16 0 0 1 25 40Z" fill="#E0A211" opacity="0.55" /><path d="M25 8V40" stroke="#A8700C" strokeWidth="1" /><path d="M13.500 20A12 12 0 0 1 20 13" stroke="#FFF1B8" strokeWidth="2.200" fill="none" /></g>)}
      {layer(28, 184, card("M-50 186L-34 132L-20 146L4 92L22 116L40 74L62 108L84 62L112 104L134 58L160 102L180 84L206 126L222 112L250 186Z", "#A9BFEA", "#35425F", 28))}
      {layer(28, 184, <path d="M4 92L-3 108L4 105L10 110L15 107ZM40 74L30 97L37 94L43 100L48 93L53 94ZM84 62L73 87L81 84L87 91L93 83L98 84ZM134 58L122 83L131 80L137 88L143 80L149 82ZM180 84L171 101L178 98L184 104L190 98Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.200" />)}
      {[[-34, 66, 0.95, 40], [178, 6, 0.72, 46]].map(([x, y, k, from], i) => <React.Fragment key={from}>{layer(from, 184, <g transform={`rotate(${n1(nod * (i ? -0.8 : 0.9))} ${x} 184)`}><path d={`M${x - 2} 184V${y}H${x + 2}V184Z`} fill="#E8DFC9" stroke={INK} strokeWidth="1.200" /><g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-26 9Q-37 9 -36 0Q-35 -8 -26 -7Q-22 -19 -9 -17Q3 -25 13 -14Q25 -16 27 -5Q37 -4 35 4Q34 10 26 9Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.800" /><path d="M-33 4Q-20 6 0 5T34 3Q33 9 26 8.300H-26Q-32 8.300 -33 4Z" fill="#CFDDF6" /></g></g>)}</React.Fragment>)}
      {layer(20, 188, <>{card("M-56 190Q-46 146 -14 140Q14 134 34 152Q60 128 96 130Q138 126 164 148Q186 128 216 138Q246 146 256 190Z", "#86BE82", "#17402A", 20)}<path d={firs([[-38, 158, 26], [-26, 150, 32], [212, 146, 34], [226, 152, 26], [198, 146, 24]])} fill="#2E7D4F" stroke={INK} strokeWidth="1.300" /></>)}
      {layer(12, 194, <>{card("M-62 196Q-40 166 -8 170Q30 172 52 180Q100 172 150 180Q184 164 212 168Q244 168 262 196Z", "#5DA861", "#17402A", 12)}<path d={`${firs([[-46, 184, 30], [-12, 178, 26], [240, 182, 30], [222, 178, 22]])}`} fill="#3F9A5F" stroke={INK} strokeWidth="1.400" /><path d={[[-28, 184], [6, 184], [196, 184], [210, 187], [-34, 188], [250, 190]].map(([x, y]) => ellipse(x, y, 2.200)).join("")} fill="#FFC53D" stroke={INK} strokeWidth=".9" /></>)}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ RouteDraw */
const TINTS = [["#5FA8EE", "#2F7BD3"], ["#6DB56F", "#3F8A4B"], ["#8CC77C", "#559A50"], ["#B4D88A", "#7FAE58"], ["#DCE59A", "#AEB95F"], ["#F5DC8E", "#CFAE52"], ["#EDBE73", "#BE8B3F"], ["#DDA05F", "#A86E34"], ["#C98655", "#93582E"], ["#FFFFFF", "#B9C6E0"]] as const;
/** A small sign on a pole at a station; `up` = how far it stands. */
const Sign: React.FC<{ x: number; y: number; word: string; color: string; up: number; isDark?: boolean }> = ({ x, y, word, color, up, isDark }) => {
  const wide = word.length * 5.100 + 9;
  return up <= 0.02 ? null : (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n3(up)})`} stroke={INK} strokeWidth="1.300">
      <path d={ellipse(3, 1, 7, 2.200)} fill={INK} opacity="0.25" stroke="none" /><path d="M0 0V-20" strokeWidth="2.200" />
      <path d={`M${n1(-wide / 2)} -32H${n1(wide / 2)}V-19H3.500L0 -15.500L-3.500 -19H${n1(-wide / 2)}Z`} fill={color} /><path d={`M${n1(-wide / 2 + 0.7)} -21.500H${n1(wide / 2 - 0.7)}V-19.600H${n1(-wide / 2 + 0.7)}Z`} fill={INK} opacity="0.16" stroke="none" />
      <text y="-22" fontFamily={FONT.display} fontWeight="700" fontSize="11" textAnchor="middle" fill={isDark ? "#FFFFFF" : INK} stroke="none">{word}</text>
    </g>
  );
};
const CABIN = "M-8 5H8Q9 5 9 7V17Q9 20 6 20H-6Q-9 20 -9 17V7Q-9 5 -8 5Z";
/** A flat map grows into a relief of card plates; the best way up draws itself, and a cabin rides from the summit to the object. */
const ReliefRoute: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, foot } = page;
  const format = isShort ? "short" : "long";
  const [depth, step] = isShort ? [0.64, 7.400] : [0.3, 5.200];
  const { deep, half: reach } = GROUNDS[format];
  const relief = reliefOf(format, depth);
  const k = isShort ? (right - left) / 2 / 180 : (right - left) / 2 / 540;
  const come = soft(t, 0, 36);
  const lifts = range(PLATES).map((i) => liftOf(t, i));
  const levelY = lifts.map((lift, i) => -i * step * lift);
  const spotOf = ({ x, z, high }: { x: number; z: number; high: number }): readonly [number, number] => [x, -z * depth + levelY[plateOf(high)]];
  // the way lies over the steps like a thread: it climbs evenly between the plates
  const threadOf = ({ x, z, high }: { x: number; z: number; high: number }): readonly [number, number] => { const q = Math.max(0, Math.min(PLATES - 1.01, high * PLATES - 0.5)); const i = Math.floor(q); return [x, -z * depth + mix(levelY[i], levelY[i + 1], q - i)]; };
  const along = walkedAt(relief, t);
  const { way, stops } = relief;
  const last = Math.floor(along);
  const next = way[Math.min(way.length - 1, last + 1)];
  const head = threadOf({ x: mix(way[last].x, next.x, along - last), z: mix(way[last].z, next.z, along - last), high: mix(way[last].high, next.high, along - last) });
  const drawn = t < TRIP.walk[0] ? "" : `M${way.slice(0, last + 1).map((q) => threadOf(q).map(n1).join(" ")).join("L")}L${n1(head[0])} ${n1(head[1])}`;
  const ahead = `M${way.filter((_, i) => i % 2 === 0).map((q) => threadOf(q).map(n1).join(" ")).join("L")}`;
  const flat = soft(t, 56, 92); // when the plates stand, trees and houses come
  const trees = range(isShort ? (isLite ? 26 : 58) : isLite ? 50 : 104).flatMap((i) => {
    const [x, z] = [mix(-reach + 8, reach - 8, pick(i, "rtx")), mix(6, deep - 8, pick(i, "rtz"))];
    const high = relief.heightAt(x, z);
    const plate = plateOf(high);
    if (plate < 1 || plate > 5 || plateOf(relief.heightAt(x + 5, z)) !== plate || plateOf(relief.heightAt(x - 5, z)) !== plate || way.some((q) => Math.abs(q.x - x) < 7 && q.z - z < 4 && q.z - z > -20)) return [];
    const [px, py] = spotOf({ x, z, high });
    return [[px, py, mix(8, 13, pick(i, "rth")) * soft(t, 58 + pick(i, "rtt") * 26, 86 + pick(i, "rtt") * 26)] as const];
  }).sort((a, b) => a[1] - b[1]);
  const summit = spotOf(way[way.length - 1]);
  const words = [["START", "#FFFFFF"], ["CV", "#FFC53D"], ["INTERVIEW", "#FFC53D"], ["VERTRAG", "#FFC53D"]] as const;
  const signs = words.map(([word, color], i) => { const at = Math.max(0, stops[i]); const passed = i === 0 ? TRIP.walk[0] - 24 : passedAt(relief.clock[at]); return { word, color, spot: threadOf(way[at]), up: standUp(t - passed), met: soft(t, passed, passed + 16) }; });
  // the rope, in units of the board: slack at the summit, steep at the top; on 16:9 a mast holds it clear of the words
  const from = [100 + (summit[0] - 9) * k, foot + (summit[1] - 27) * k] as const;
  const to = isShort ? [Math.max(left + 9, -64), 178] as const : [-68, 178] as const;
  const mast = isShort ? null : [Math.min(-104, page.wordsLeft - 16), 190] as const;
  const bend = (a: readonly [number, number], b: readonly [number, number], q: number, sag: number) => [mix(a[0], b[0], q), mix(a[1], b[1], q) + 4 * sag * q * (1 - q)];
  const ropeAt = (q: number) => {
    if (mast) return q < 0.7 ? bend(from, mast, q / 0.7, 12) : bend(mast, to, (q - 0.7) / 0.3, 3);
    return [0, 1].map((i) => (1 - q) ** 2 * from[i] + 2 * (1 - q) * q * [to[0] + 1, mix(from[1], to[1], 0.35)][i] + q * q * to[i]);
  };
  const cabin = cabinAt(t);
  const [cx, cy] = ropeAt(mix(0.03, 0.97, cabin.k));
  const [bx, by] = ropeAt(1 - mix(0.03, 0.97, cabin.k));
  const rope = soft(t, 74, 104);
  const small = (isShort ? Math.min(1, (page.wordsLeft - left) / 24) * 0.85 : 0.95) * soft(t, 100, 124);
  const car = (x: number, y: number, color: string, shade: string, swing: number) => <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(swing)}) scale(${n3(small)})`} stroke={INK} strokeWidth="1.500"><path d="M-4 0H4M0 0V5" strokeWidth="2.400" /><path d={CABIN} fill={color} /><path d="M4 5.500H8L8.500 17Q8 19.500 6 19.500H4Z" fill={shade} stroke="none" /><path d="M-6.500 8H-1V13H-6.500ZM1 8H6.500V13H1Z" fill="#DDF0FF" strokeWidth="1" /><path d="M-8.500 15.500H8.500" stroke="#FFFFFF" strokeWidth="1.400" /></g>;
  const cloud = (i: number) => { const wide = reach * 2 + 90; const x = ((pick(i, "rcx") * wide + t * mix(0.18, 0.32, pick(i, "rcv"))) % wide) - wide / 2; return { x, z: mix(60, 150, pick(i, "rcz")) }; };
  return (
    <Full opacity={seen}>
      <defs>
        {relief.plates.map((d, i) => i > 0 && <path key={i} id={`${id}p${i}`} d={d} />)}
        <clipPath id={`${id}c`}><path d={box(-reach + 5, -400, reach * 2 - 10, 402)} /></clipPath>
      </defs>
      <g transform={page.place}>
        <g transform={`translate(100 ${n1(foot - 9 * k + (1 - come) * 200)}) scale(${n3(k)})`}>
          {/* the board under the model, its shadow on the page */}
          <path d={`M${-reach - 6} 2V${n1(-deep * depth)}H${reach + 6}V2Z`} fill="#2F7BD3" stroke={INK} strokeWidth="1.700" /><path d={`M${-reach} 0V${n1(-deep * depth + 1)}H${reach}V0Z`} fill={TINTS[0][0]} />
          <path d={range(isShort ? 14 : 30).map((i) => { const x = mix(-0.4, 0.4, pick(i, "rwx")) * (isShort ? 160 : 420) + (isShort ? 16 : -20); const z = mix(32, 68, pick(i, "rwz")); return relief.heightAt(x, z) > 0.08 ? "" : `M${n1(x + 2 * Math.sin(t * 0.05 + i))} ${n1(-z * depth)}h${n1(8 + 3 * Math.sin(t * 0.07 + i * 2))}`; }).join("")} stroke="#DDF0FF" strokeWidth="1.400" />
          <g clipPath={`url(#${id}c)`}>
            {range(PLATES - 1).map((q) => q + 1).map((i) => {
              const [top, side] = TINTS[i];
              const thick = step * Math.max(0, lifts[i] - (lifts[i - 1] * (i - 1)) / i);
              return (
                <g key={i} transform={`translate(0 ${n1(levelY[i])})`}>
                  {thick > 0.4 && <>{isShort && <use href={`#${id}p${i}`} transform={`translate(4 ${n1(thick + 2)})`} fill={INK} opacity="0.2" />}<use href={`#${id}p${i}`} transform={`translate(0 ${n1(thick)})`} fill={side} stroke={INK} strokeWidth="1.300" /></>}
                  <use href={`#${id}p${i}`} fill={top} stroke={blend(ramp(thick, 0.4, 2.2), "#8A5A2E", INK)} strokeWidth={n1(0.7 + 0.2 * ramp(thick, 0.4, 2.2))} />
                </g>
              );
            })}
          </g>
          {/* a sailing boat on the lake, a landing stage */}
          <g transform={`translate(${n1((isShort ? 8 : -40) + 12 * Math.sin(t * 0.016))} ${n1(-46 * depth + Math.sin(t * 0.08) * 0.6)}) rotate(${n1(3 * Math.sin(t * 0.06))}) scale(${n3(soft(t, 36, 62) * 0.9)})`} stroke={INK} strokeWidth="1.200"><path d="M0 -2V-20" /><path d="M1.200 -19Q9 -11 8.500 -4H1.200Z" fill="#DD1F26" /><path d="M-1.200 -16Q-6 -9 -7 -4H-1.200Z" fill="#FFFFFF" /><path d="M-8 -2H9.500L6.500 2.500H-6Z" fill="#8A4B2A" /></g>
          {/* the way: planned as a dashed line, then walked */}
          <path d={ahead} fill="none" stroke="#FFFFFF" strokeWidth="3.600" opacity={n3(0.8 * flat)} /><path d={ahead} fill="none" stroke="#35425F" strokeWidth="1.400" strokeDasharray="3 4" opacity={flat.toFixed(2)} />
          <path d={firs(trees.map(([x, y, h]) => [x + 1.600, y + 0.6, Math.max(0.1, h)] as const))} fill={INK} opacity="0.22" /><path d={firs(trees.map(([x, y, h]) => [x, y, Math.max(0.1, h)] as const), 1.150)} fill="#2E7D4F" stroke={INK} strokeWidth=".9" />
          {drawn && <><path d={drawn} fill="none" stroke={INK} strokeWidth="6.400" /><path d={drawn} fill="none" stroke="#FFFFFF" strokeWidth="4.600" /><path d={drawn} fill="none" stroke="#DD1F26" strokeWidth="3" /></>}
          {/* the village at the start, a hut under the summit, the station of the cable car */}
          <g transform={`translate(${isShort ? 158 : 500} ${n1(-26 * depth + levelY[1])}) scale(${n3(flat * 0.62)})`}><House x={-24} y={0} w={22} h={17} wall="#FFFFFF" roof="#D8553F" lit={0} /><House x={2} y={5} w={24} h={18} wall="#FFE3B0" roof="#B8432F" lit={0} /></g>
          {signs.map((q) => <React.Fragment key={q.word}><g transform={`translate(${n1(q.spot[0])} ${n1(q.spot[1])})`}><circle r={n1(3.600 * flat)} fill={blend(q.met, "#FFFFFF", "#22A05A")} stroke={INK} strokeWidth="1.500" /></g><Sign x={q.spot[0]} y={q.spot[1]} word={q.word} color={q.color} up={q.up} /></React.Fragment>)}
          <g transform={`translate(${n1(summit[0])} ${n1(summit[1])}) scale(${n3(flat)})`} stroke={INK} strokeWidth="1.300"><path d="M-14 0V-10H4V0Z" fill="#C98F5A" /><path d="M-17 -9L-14 -17H4L7 -9Z" fill="#DD1F26" /><path d="M-10 -7H-5V0H-10Z" fill="#35425F" /><path d="M-3 -7H1.500V-3H-3Z" fill="#FFE27A" strokeWidth=".9" /><path d="M-9 -17V-27" strokeWidth="2.800" /><circle cx="-9" cy="-27" r="4" fill="#C9D5EA" /><path d={`M-9 -27l${n1(3.200 * Math.cos(cabin.k * 40))} ${n1(3.200 * Math.sin(cabin.k * 40))}M-9 -27l${n1(-3.200 * Math.cos(cabin.k * 40))} ${n1(-3.200 * Math.sin(cabin.k * 40))}`} strokeWidth="1" /></g>
          {/* the point that walks, with rings that go out from it */}
          {t > TRIP.walk[0] - 16 && t < TRIP.ride[0] + 22 && <g transform={`translate(${n1(head[0])} ${n1(head[1])}) scale(${n3(soft(t, TRIP.walk[0] - 16, TRIP.walk[0] + 2) * (1 - soft(t, TRIP.ride[0], TRIP.ride[0] + 22)))})`}><circle r={n1(5 + ((t % 45) / 45) * 11)} fill="none" stroke="#1F6FEB" strokeWidth="1.800" opacity={n3(0.8 * (1 - (t % 45) / 45))} /><circle r="5.800" fill="#FFFFFF" stroke={INK} strokeWidth="1.400" /><circle r="3.700" fill="#1F6FEB" /></g>}
          {/* clouds of card hang over the hills, their shadows go with them */}
          {range(isShort ? 2 : 4).map(cloud).map((q, i) => { const y = -q.z * depth - step * 7; return <g key={i} opacity={n3(flat * 0.96)}><path d={ellipse(q.x + 10, y + 34, 17, 4)} fill={INK} opacity="0.13" /><path d={`M${n1(q.x - 15)} ${n1(y)}q-7 0 -6 -5q1 -5 6 -4q3 -7 10 -5q7 -5 12 2q7 0 7 6q0 6 -7 6Z`} fill="#FFFFFF" stroke={INK} strokeWidth="1.200" /></g>; })}
          <path d={box(-reach - 6, 0, reach * 2 + 12, 34)} fill="#C98F5A" stroke={INK} strokeWidth="1.700" /><path d={`M${-reach} 3H${reach}`} stroke="#F4DDB4" strokeWidth="1.500" /><path d={range(isShort ? 11 : 30).map((i) => { const x = mix(-reach, reach, pick(i, "rbx")); return `M${n1(x)} ${n1(6 + pick(i, "rby") * 3)}h${n1(12 + pick(i, "rbw") * 20)}`; }).join("")} stroke="#93582E" strokeWidth="1" />
        </g>
        {/* rope and cabins: one goes up when the other comes down */}
        {mast && <g transform={`translate(${n1(mast[0])} ${n1(mast[1])}) scale(1 ${n3(rope)})`} stroke={INK}><path d={`M-7 ${n1(foot - 62 - mast[1])}L-2 0H2L7 ${n1(foot - 62 - mast[1])}Z`} fill="#DD1F26" strokeWidth="1.400" /><path d={range(6).map((i) => { const [y, y2] = [i * 22 + 3, i * 22 + 25]; const [w, w2] = [mix(2, 7, y / 150), mix(2, 7, y2 / 150)]; return `M${n1(-w)} ${y}L${n1(w2)} ${y2}M${n1(w)} ${y}L${n1(-w2)} ${y2}`; }).join("")} stroke="#FFFFFF" strokeWidth="1.300" /><path d="M-8 0H8" strokeWidth="3" /></g>}
        {rope > 0 && <><path d={`M${range(25).map((i) => ropeAt(i / 24).map(n1).join(" ")).join("L")}`} pathLength="1" strokeDasharray="1" strokeDashoffset={n3(1 - rope)} fill="none" stroke={INK} strokeWidth="1.700" />{small > 0 && <>{car(bx, by, "#FFC53D", "#E0A211", -cabin.swing)}{car(cx, cy, "#2B78F0", "#1554C0", cabin.swing)}</>}</>}
      </g>
    </Full>
  );
};
/** A closed soft line round the given points. */
const smoothLoop = (spots: readonly (readonly [number, number])[]) => { const between = (i: number) => { const [a, b] = [spots[i % spots.length], spots[(i + 1) % spots.length]]; return `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`; }; return `M${between(0)}${spots.map((_, i) => { const q = spots[(i + 1) % spots.length]; return `Q${n1(q[0])} ${n1(q[1])} ${between(i + 1)}`; }).join("")}Z`; };
const PLATEAU = [[146, 13, 200, 0.4], [126, 11.500, 194.500, 1.7], [108, 10, 189, 3.1], [92, 8.500, 183.500, 4.6]] as const;
/** The object stands on the highest plates; the lines of its height go out round it, and the goal flag is raised when the cabin arrives. */
const Summit: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isShort = H > W;
  const plate = (rx: number, ry: number, y: number, seed: number) => smoothLoop(range(26).map((i) => { const a = (i / 26) * 2 * Math.PI; const r = 1 + 0.035 * Math.sin(a * 3 + seed) + 0.025 * Math.sin(a * 5 + seed * 2); return [100 + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r] as const; }));
  const flag = soft(t, TRIP.ride[1] - 8, TRIP.ride[1] + 34);
  const cloth = (i: number) => { const x = i * 4.200; return [x, 2.600 * Math.sin(x * 0.17 - t * 0.14) * (i / 7)] as const; };
  const [upper, lower] = [range(8).map((i) => { const [x, y] = cloth(i); return `${n1(x)} ${n1(y)}`; }), range(8).map((i) => { const [x, y] = cloth(7 - i); return `${n1(x)} ${n1(y + 18)}`; })];
  const rings = range(5).map((i) => { const open = soft(t, 12 + i * 6, 56 + i * 6); return { i, open, d: smoothLoop(range(36).map((q) => { const a = (q / 36) * 2 * Math.PI; const r = (76 + i * 9.500) * (0.7 + 0.3 * open) * (1 + 0.045 * Math.sin(a * 3 + 1 + i * 0.25 + t * 0.006) + 0.03 * Math.sin(a * 5 + i * 0.4)); return [100 + Math.cos(a) * r * (1.150 + i * 0.03), 94 + Math.sin(a) * r * 0.98] as const; })) }; });
  const [high, arrive] = [isShort ? -64 : -68, settle(t - TRIP.ride[1] + 6, 1, 42)];
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <clipPath id={`${id}k`}><path d={box(-200, -26, 600, 214)} /></clipPath>
      <g clipPath={`url(#${id}k)`}>
        {[...rings].reverse().map((q) => <path key={q.i} d={q.d} fill={["#F9DDA6", "#F6E3A9", "#EEEBB4", "#DDEBB8", "#CBE6C0"][q.i]} stroke="#A86E34" strokeWidth={q.i === 1 ? 2.200 : 1.100} opacity={n3(q.open)} />)}
        {rings.filter((q) => q.i === 1 || q.i === 3).map((q) => <g key={q.i} opacity={n3(ramp(t, 40, 60))} transform={q.i === 1 ? "translate(2 48) rotate(-72)" : `translate(${n1(100 + (76 + q.i * 9.500) * 1.050 * 0.8)} ${n1(94 - (76 + q.i * 9.500) * 0.63)}) rotate(52)`}><path d={box(-8.500, -4.500, 17, 9)} fill={q.i === 1 ? "#F6E3A9" : "#DDEBB8"} /><text y="3.400" fontFamily={FONT.display} fontWeight="700" fontSize="9.500" textAnchor="middle" fill="#8A5A2E">{q.i === 1 ? 900 : 700}</text></g>)}
      </g>
      {/* the plates, each comes down on the one below */}
      {PLATEAU.map(([rx, ry, y, seed], i) => { const age = t - i * 5; if (age < 0) return null; const drop = 26 * (1 - soft(age, 0, 28)); const [top, side] = TINTS[i + 5]; return <g key={i} transform={`translate(0 ${n1(-drop + arrive * 0.6)})`} opacity={n3(soft(age, 0, 14))}><path d={plate(rx, ry, y, seed)} transform="translate(5 8)" fill={INK} opacity="0.18" /><path d={plate(rx, ry, y, seed)} transform="translate(0 5.500)" fill={side} stroke={INK} strokeWidth="1.600" /><path d={plate(rx, ry, y, seed)} fill={top} stroke={INK} strokeWidth="1.200" /></g>; })}
      {/* station of the cable car on the left */}
      <g transform={`translate(${high} 178) scale(${n3(soft(t, 22, 50))})`} stroke={INK} strokeWidth="1.500"><path d="M12 14L4 -1M30 14L22 -3" strokeWidth="2.600" /><path d="M-9 -4L34 -9V-4L-9 1Z" fill="#DD1F26" /><circle r="4.600" fill="#C9D5EA" /><circle r="1.300" fill={INK} /></g>
      {/* the goal: pole, chequered flag, its rope */}
      <g transform={`translate(214 188) scale(${n3(soft(t, 28, 58))}) rotate(${n1(arrive * 1.500)})`} stroke={INK} strokeWidth="1.500"><path d={ellipse(4, 1, 9, 2.600)} fill={INK} opacity="0.22" stroke="none" /><path d="M-1.800 0V-104H1.800V0Z" fill="#FFFFFF" /><path d="M.4 0V-104H1.800V0Z" fill="#9FB1D4" stroke="none" /><circle cy="-107" r="3.400" fill="#FFC53D" /><path d={ellipse(0, 0, 5, 2)} fill="#8E97AB" />
        <g transform={`translate(2 ${n1(mix(-24, -102, flag))})`}><path d={`M${upper.join("L")}L${lower.join("L")}Z`} fill="#FFFFFF" /><path d={range(14).filter((i) => (i + Math.floor(i / 7)) % 2 === 0).map((i) => { const [c, r] = [i % 7, Math.floor(i / 7)]; const [[x, y], [x2, y2]] = [cloth(c), cloth(c + 1)]; return `M${n1(x)} ${n1(y + r * 9)}L${n1(x2)} ${n1(y2 + r * 9)}V${n1(y2 + r * 9 + 9)}L${n1(x)} ${n1(y + r * 9 + 9)}Z`; }).join("")} fill={INK} stroke="none" /></g>
      </g>
      <path d={firs([[-22, 199, 21], [-8, 203, 26], [180, 200, 20], [240, 199, 24]].map(([x, y, h], i) => [x, y, Math.max(0.1, h * soft(t, 24 + i * 4, 52 + i * 4))] as const))} fill="#2E7D4F" stroke={INK} strokeWidth="1.300" />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ PassportStamps */
type Mark = { word: string; sub: string; wet: string; dry: string; wood: string; shape: "box" | "round" | "oval" };
const MARKS: Mark[] = [
  { word: "ANMELDUNG", sub: "ERLEDIGT", wet: "#0E2F86", dry: "#3E6BD0", wood: "#1F6FEB", shape: "box" },
  { word: "STEUER-ID", sub: "ERHALTEN", wet: "#8E0D14", dry: "#D8474A", wood: "#DD1F26", shape: "round" },
  { word: "KONTO", sub: "ERÖFFNET", wet: "#0C5A35", dry: "#35A06B", wood: "#22A05A", shape: "oval" },
  { word: "NEUER JOB", sub: "BEGONNEN", wet: "#45157E", dry: "#8A5AD0", wood: "#7C5CD6", shape: "round" },
];
/** The print of a stamp round 0, 0, 56 wide: rims, words, small signs; specks of paper show where the rubber did not touch. */
const Print: React.FC<{ mark: Mark; seed: number; wet: number; paper: string }> = ({ mark, seed, wet, paper }) => {
  const color = blend(wet, mark.dry, mark.wet);
  const text = (word: string, y: number, size: number) => <text y={y} fontFamily={FONT.display} fontWeight="700" fontSize={size} letterSpacing=".5" textAnchor="middle" fill={color} stroke="none">{word}</text>;
  const [rx, ry] = mark.shape === "box" ? [30, 15] : mark.shape === "oval" ? [30, 18] : [27, 24];
  const rim = (k: number) => (mark.shape === "box" ? box(-rx * k, -ry * k, rx * 2 * k, ry * 2 * k) : ellipse(0, 0, rx * k, ry * k));
  return (
    <g>
      <path d={`${rim(1)}`} fill={color} opacity={n3(0.07 + 0.1 * wet)} />
      <path d={rim(1)} fill="none" stroke={color} strokeWidth="2.300" strokeDasharray="46 0.700 21 1.300 60 0.500" /><path d={rim(0.86)} fill="none" stroke={color} strokeWidth=".9" strokeDasharray="30 1.500 52 0.800" />
      {text(mark.word, mark.shape === "box" ? 1.500 : 3, mark.shape === "box" ? 12 : 11)}{text(mark.sub, mark.shape === "box" ? 10 : 11, 6.500)}
      {mark.shape !== "box" && <><path d={`M${-rx * 0.72} -6.500H${rx * 0.72}M${-rx * 0.66} 5H${rx * 0.66}`} stroke={color} strokeWidth=".9" />{range(3).map((i) => <path key={i} d={`M${(i - 1) * 9} ${mark.shape === "oval" ? -13.500 : -16.500}l1 2.300 2.500 .200 -1.900 1.600 .600 2.400 -2.200 -1.300 -2.200 1.300 .600 -2.400 -1.900 -1.600 2.500 -.200Z`} fill={color} />)}{mark.shape === "round" && <path d="M-6 16.500H6M-3.500 19H3.500" stroke={color} strokeWidth="1.300" />}</>}
      {mark.shape === "box" && <path d="M-25 -8.500H-14M14 -8.500H25" stroke={color} strokeWidth="1.300" />}
      <path d={range(26).map((i) => ellipse(mix(-rx, rx, pick(seed * 40 + i, "psx")), mix(-ry, ry, pick(seed * 40 + i, "psy")), mix(0.35, 1.100, pick(seed * 40 + i, "psr") ** 2))).join("")} fill={paper} /><path d={range(5).map((i) => ellipse(mix(-rx - 6, rx + 6, pick(seed * 9 + i, "pdx")), (i % 2 ? 1 : -1) * (ry + 2 + 3 * pick(seed * 9 + i, "pdy")), 0.700)).join("")} fill={color} />
      {wet > 0.25 && <path d={mark.shape === "box" ? "M-28 -13H-6" : `M${-rx * 0.7} ${-ry * 0.7}Q${-rx * 0.4} ${-ry * 0.95} 0 ${-ry}`} stroke="#FFFFFF" strokeWidth="1.100" opacity={n3((wet - 0.25) * 0.9)} fill="none" />}
    </g>
  );
};
/** A wooden stamp that stands on 0, 0: turned handle, brass ring, block with its label, rubber. `down` presses the handle in. */
const Stamp: React.FC<{ mark: Mark; down?: number; k?: number }> = ({ mark, down = 0, k = 1 }) => (
  <g transform={`scale(${k})`} stroke={INK} strokeWidth="1.500">
    <g transform={`translate(0 ${n1(down * 5)})`}>
      <path d="M-4 -18Q-3 -26 -6 -31Q-13 -35 -11 -44Q-8 -53 0 -53T11 -44Q13 -35 6 -31Q3 -26 4 -18Z" fill="#C97F42" /><path d="M3 -52Q9.500 -51 10.500 -44Q12 -35.500 5.500 -31.500Q2.500 -26 3.500 -18.500H.5Q0 -27 3 -33Q7 -42 3 -52Z" fill="#94562A" stroke="none" /><path d="M-7.500 -45Q-6.500 -49.500 -2.500 -50.500" stroke="#F4CDA0" strokeWidth="2" fill="none" /><path d="M-6 -31Q0 -29 6 -31" fill="none" strokeWidth="1" />
      <path d="M-6 -20H6V-16H-6Z" fill="#FFD75E" strokeWidth="1.200" />
    </g>
    <path d="M-30 -14Q-30 -17 -27 -17H27Q30 -17 30 -14V-4H-30Z" fill="#E0A262" /><path d="M-29.500 -7H29.500V-4.500H-29.500Z" fill="#B0733A" stroke="none" /><path d="M-24 -14.500H24V-7H-24Z" fill={mark.wood} strokeWidth="1" /><text y="-8.300" fontFamily={FONT.display} fontWeight="700" fontSize="7" textAnchor="middle" fill="#FFFFFF" stroke="none">{mark.word}</text>
    <path d="M-28 -4H28V0H-28Z" fill={mark.wet} strokeWidth="1.200" />
  </g>
);
const PACKED = 0.47; // size of a stamp while it hangs on the carousel
/** An office at work by itself: stamps leap from their carousel to the pad and to the open pages, then the bell rings. */
const StampOffice: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * DESK_PACE;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = isShort ? Math.min(1.08, (foot - near) / 214) : (foot - near) / 168;
  const [high, half] = [(foot - near) / k, (right - left) / 2 / k];
  const flat = isShort ? 0.74 : 0.52; // how much of the depth of the desk is seen
  const desk = -high + (isShort ? 58 : 54);
  const come = soft(t, 0, 26);
  const book = { x: isShort ? -14 : 0, y: isShort ? -67 : -46, wide: 116, deep: 78 };
  const wheel: readonly [number, number] = isShort ? [-126, desk + 34] : [-240, desk + 30];
  const pad: readonly [number, number] = isShort ? [132, desk + 30] : [214, desk + 40];
  const spots = [[-62, -30, -7], [-54, 32, 5], [54, -31, 6], [62, 30, -8]].map(([x, z, turn]) => ({ x: book.x + x, y: book.y + z * flat, turn }));
  const turn = carouselAt(t);
  const hooks = range(6).map((i) => { const a = turnOf(turn + i * 60); return { i, x: wheel[0] + Math.cos(a) * 28, y: wheel[1] - 19 + Math.sin(a) * 7.500, front: Math.sin(a) }; });
  const homeOf = (i: number): readonly [number, number] => [hooks[i].x, hooks[i].y];
  const busy = range(STAMPS).map((i) => stampAt(t, i, homeOf(i), pad, [spots[i].x, spots[i].y + 11]));
  const paper = "#FFFBEF";
  const count = range(STAMPS).filter((i) => t >= printedAt(i)).length;
  const isDone = t >= DONE;
  const bell = bellAt(t);
  const bellSpot = isShort ? [138, -34] : [330, desk + 62];
  const knock = range(STAMPS).reduce((sum, i) => sum + settle(t - printedAt(i), 0.9, 30), 0);
  const leaf = (side: 1 | -1, grow: number, dy: number) => { const [w, d] = [book.wide * grow, book.deep * flat * grow]; return `M0 ${n1(-d + 4 + dy)}Q${n1(side * w * 0.3)} ${n1(-d - 5 + dy)} ${n1(side * w * 0.97)} ${n1(-d + dy)}L${n1(side * w * 1.040)} ${n1(d + dy)}Q${n1(side * w * 0.3)} ${n1(d - 6 + dy)} 0 ${n1(d + 4 + dy)}Z`; };
  const web = (side: 1 | -1) => range(isLite ? 6 : 11).map((q) => `M${range(19).map((i) => { const x = side * mix(6, book.wide * 0.96, i / 18); const y = mix(-book.deep, book.deep, (q + 1) / (isLite ? 7 : 12)) * flat + 5 * Math.sin(i * 0.7 + q * 1.300) * (q % 2 ? 1 : -1); return `${n1(x)} ${n1(Math.max(-book.deep * flat + 5, Math.min(book.deep * flat - 4, y)))}`; }).join("L")}`).join("");
  const shelf = desk - 13;
  const files = range(isShort ? 13 : Math.floor((half * 2 - 40) / 12)).map((i) => ({ x: (isShort ? -78 : -half + 26) + i * 12, high: 34 + pick(i, "pbh") * 5, color: Math.floor(pick(i, "pbc") * 6), lean: pick(i, "pbl") > 0.86 ? 4.5 : 0 }));
  /** A part of the back of a file, `x` and `y` from its lower left corner; a file that leans is moved over at the top. */
  const partOf = (f: (typeof files)[number], x: number, y: number, w: number, h: number) => { const at = (px: number, py: number) => `${n1(f.x + px + (f.lean * py) / f.high)} ${n1(shelf - 0.5 - py)}`; return `M${at(x, y)}L${at(x + w, y)}L${at(x + w, y + h)}L${at(x, y + h)}Z`; };
  const hanging = (list: typeof hooks) => list.map((q) => { const isAway = q.i < STAMPS && busy[q.i]; const [hx, hy] = [wheel[0] + (q.x - wheel[0]) * 0.92, wheel[1] - 50 + (q.y - wheel[1] + 19)]; return <g key={q.i}><path d={`M${n1(hx)} ${n1(hy)}v6`} stroke={INK} strokeWidth="2" />{!isAway && <g transform={`translate(${n1(q.x)} ${n1(q.y)}) rotate(${n1(hangAt(t) * (q.i % 2 ? 1 : 0.75))})`}><Stamp mark={MARKS[q.i % 4]} k={PACKED} /></g>}</g>; });
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}w`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#D9E6DD" stopOpacity="0" /><stop offset="0.3" stopColor="#D9E6DD" stopOpacity="0.95" /><stop offset="1" stopColor="#C3D8CB" /></linearGradient></defs>
      <g transform={page.place}>
        <g transform={`translate(100 ${n1(foot + (1 - come) * 190)}) scale(${n3(k)})`}>
          {/* wall, shelf with files, the number display */}
          <path d={box(-half - 4, -high - 4, half * 2 + 8, high + desk + 4)} fill={`url(#${id}w)`} />
          <path d={box(isShort ? -88 : -half - 4, shelf, isShort ? 176 : half * 2 + 8, 4)} fill="#E0A262" stroke={INK} strokeWidth="1.300" /><path d={box(isShort ? -84 : -half, shelf + 4, isShort ? 168 : half * 2, 3)} fill={INK} opacity="0.16" />
          {["#1F6FEB", "#DD1F26", "#22A05A", "#FFC53D", "#35425F", "#7C5CD6"].map((color, i) => <path key={color} d={files.filter((f) => f.color === i).map((f) => partOf(f, 0, 0, 11, f.high)).join("")} fill={color} stroke={INK} strokeWidth="1.200" />)}
          <path d={files.map((f) => partOf(f, 2.300, f.high - 17, 6.400, 12)).join("")} fill="#FFFFFF" /><path d={files.map((f) => `${partOf(f, 3.500, f.high - 9, 4, 0.6)}${partOf(f, 3.500, f.high - 12, 3, 0.6)}${ellipse(f.x + 5.500 + f.lean * 0.2, shelf - 7.500, 2)}`).join("")} fill={INK} stroke={INK} strokeWidth=".5" />
          <g transform={`translate(${isShort ? 134 : 214} ${n1(-high + 10)})`} stroke={INK} strokeWidth="1.500"><path d="M-20 -14V0M20 -14V0" /><path d="M-32 0H32V27H-32Z" fill="#17213F" /><path d="M-30 25H30" stroke="#4B5A80" strokeWidth="1.200" /><text y="9" fontFamily={FONT.display} fontWeight="600" fontSize="7.500" letterSpacing="1" textAnchor="middle" fill="#AAB8E4" stroke="none">{isDone ? "ALLES" : "SCHRITT"}</text><text y="22.500" fontFamily={FONT.display} fontWeight="700" fontSize="15" textAnchor="middle" fill={isDone ? "#5DE39A" : "#FFB52E"} stroke="none">{isDone ? "FERTIG" : `${Math.min(STAMPS, count + 1)} / ${STAMPS}`}</text></g>
          {/* the desk with its edge and a green blotter under the book */}
          <path d={box(-half - 4, desk, half * 2 + 8, 240)} fill="#DDA766" stroke={INK} strokeWidth="1.700" /><path d={box(-half - 4, desk, half * 2 + 8, 3.500)} fill="#F6D3A0" /><path d={range(isShort ? 14 : 40).map((i) => `M${n1(mix(-half, half, pick(i, "pgx")))} ${n1(mix(desk + 10, 0, pick(i, "pgy")))}q14 -2.500 28 0t30 0`).join("")} fill="none" stroke="#B9803F" strokeWidth="1" />
          <path d={`M${book.x - 134} ${n1(book.y - book.deep * flat - 9)}H${book.x + 134}L${book.x + 146} ${n1(book.y + book.deep * flat + 12)}H${book.x - 146}Z`} fill="#2F7D5B" stroke={INK} strokeWidth="1.600" /><path d={`M${book.x - 129} ${n1(book.y - book.deep * flat - 5)}H${book.x + 129}L${book.x + 140} ${n1(book.y + book.deep * flat + 8)}H${book.x - 140}Z`} fill="none" stroke="#7CC7A2" strokeWidth="1.100" strokeDasharray="4 3" />
          {/* the ink pad in its tin, a field of each colour */}
          <g transform={`translate(${pad[0]} ${n1(pad[1])})`} stroke={INK} strokeWidth="1.500"><path d="M-33 6L-29 -16H29L33 6Z" transform="translate(4 5)" fill={INK} opacity="0.2" stroke="none" /><path d="M-30 -13L-27 -38H27L30 -13Z" fill="#C9D5EA" /><path d="M-24 -18L-22 -34H22L24 -18Z" fill="#EEF3FB" strokeWidth="1" /><path d="M-14 -24H14M-10 -29H10" stroke="#9FB1D4" strokeWidth="1.800" /><path d="M-34 5L-30 -14H30L34 5V10H-34Z" fill="#9FB1D4" />{MARKS.map((mark, i) => { const [a, b] = [i / 2 - 1, (i + 1) / 2 - 1]; return <path key={mark.word} d={`M${a * 30} 3L${a * 27} -11H${b * 27}L${b * 30} 3Z`} fill={mark.wet} strokeWidth="1" />; })}<path d="M-25 -8H-17M-11 -8H-4M3 -8H9M16 -8H22" stroke="#FFFFFF" strokeWidth="1.300" opacity="0.45" /></g>
          {/* the open booklet: thickness, two curved pages with fine printed waves, numbered places for the stamps */}
          <g transform={`translate(${book.x} ${n1(book.y + knock * 0.8)})`} stroke={INK}>
            <path d={`${leaf(-1, 1.050, 6)}${leaf(1, 1.050, 6)}`} fill={INK} opacity="0.25" stroke="none" /><path d={`${leaf(-1, 1.040, 3.500)}${leaf(1, 1.040, 3.500)}`} fill="#8E1F3A" strokeWidth="1.500" /><path d={`${leaf(-1, 1.010, 1.800)}${leaf(1, 1.010, 1.800)}`} fill="#E4D9BE" strokeWidth="1" />
            <path d={`${leaf(-1, 1, 0)}${leaf(1, 1, 0)}`} fill={paper} strokeWidth="1.300" />
            <path d={web(-1)} fill="none" stroke="#B9D2F5" strokeWidth="1" /><path d={web(1)} fill="none" stroke="#F3C6BE" strokeWidth="1" />
            <path d={`M0 ${n1(-book.deep * flat + 4)}Q14 ${n1(-book.deep * flat)} 17 ${n1(-book.deep * flat - 1)}V${n1(book.deep * flat)}Q8 ${n1(book.deep * flat + 1)} 0 ${n1(book.deep * flat + 4)}Z`} fill={INK} opacity="0.1" stroke="none" /><path d={`M0 ${n1(-book.deep * flat + 4)}V${n1(book.deep * flat + 4)}`} stroke="#A99E86" strokeWidth="1.300" /><path d={`M0 ${n1(-book.deep * flat + 9)}V${n1(book.deep * flat)}`} stroke="#DD1F26" strokeWidth="1" strokeDasharray="5 5" />
            {spots.map((q, i) => <g key={i} transform={`translate(${n1(q.x - book.x)} ${n1(q.y - book.y)})`} stroke="none"><path d={`M-34 ${n1(-28 * flat)}H34V${n1(28 * flat)}H-34Z`} fill="none" stroke="#A9B4CC" strokeWidth="1" strokeDasharray="3 3" /><text x="-31" y={n1(-28 * flat + 8)} fontFamily={FONT.display} fontWeight="600" fontSize="8" fill="#8A97B5">{i + 1}</text></g>)}
          </g>
          {spots.map((q, i) => t >= printedAt(i) + 1 && <g key={i} opacity={n3(soft(t, printedAt(i) + 1, printedAt(i) + 9))} transform={`translate(${n1(q.x)} ${n1(q.y)}) scale(1.12 ${n3(1.12 * flat)}) rotate(${q.turn})`}><Print mark={MARKS[i]} seed={i} wet={wetAt(t - printedAt(i) - 8)} paper={paper} /></g>)}
          {/* the carousel: foot, pole, stamps behind and in front of it */}
          <g stroke={INK} strokeWidth="1.500"><path d={ellipse(wheel[0] + 5, wheel[1] + 3, 27, 7)} fill={INK} opacity="0.2" stroke="none" /><path d={ellipse(wheel[0], wheel[1], 24, 6.500)} fill="#35425F" /><path d={ellipse(wheel[0], wheel[1] - 2, 21, 5)} fill="#5F709B" strokeWidth="1" />{hanging(hooks.filter((q) => q.front < 0))}<path d={box(wheel[0] - 2, wheel[1] - 56, 4, 55)} fill="#C9D5EA" /><path d={ellipse(wheel[0], wheel[1] - 51, 27, 7)} fill="#35425F" /><path d={ellipse(wheel[0], wheel[1] - 53, 25, 5.600)} fill="#7C8DB8" strokeWidth="1" /><path d={range(3).map((i) => { const a = turnOf(turn + i * 120); return `M${wheel[0]} ${n1(wheel[1] - 53)}l${n1(Math.cos(a) * 22)} ${n1(Math.sin(a) * 4.800)}`; }).join("")} strokeWidth="1" /><circle cx={wheel[0]} cy={wheel[1] - 58} r="4" fill="#DD1F26" />{hanging(hooks.filter((q) => q.front >= 0).sort((a, b) => a.front - b.front))}</g>
          {/* the bell that says: done */}
          <g transform={`translate(${bellSpot[0]} ${n1(bellSpot[1])})`} stroke={INK} strokeWidth="1.500"><path d={ellipse(4, 2, 21, 5)} fill={INK} opacity="0.22" stroke="none" /><path d={ellipse(0, 0, 19, 5)} fill="#35425F" /><g transform={`rotate(${n1(bell.shake * 5)})`}><path d={`M-2 -17V${n1(-22 + bell.button * 3)}H2V-17Z`} fill="#C9D5EA" /><path d={ellipse(0, -23 + bell.button * 3, 5, 2.200)} fill="#C9D5EA" /><path d="M-16 -2Q-16 -18 0 -18T16 -2Q0 3 -16 -2Z" fill="#FFC53D" /><path d="M5 -17.300Q15.500 -15 15.500 -2.500Q10 -.8 4 -.5Q10 -8 5 -17.300Z" fill="#D99A12" stroke="none" /><path d="M-11.500 -7Q-10 -13.500 -4 -15" stroke="#FFF1B8" strokeWidth="2.200" fill="none" /></g>
            {bell.age > 0 && bell.age < 54 && range(3).map((i) => { const r = 14 + ((bell.age * 0.7 + i * 11) % 33); return <path key={i} d={`M${n1(-r * 0.8)} ${n1(-14 - r * 0.6)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(r * 0.8)} ${n1(-14 - r * 0.6)}`} fill="none" stroke="#E0A211" strokeWidth="2.200" opacity={n3((1 - r / 47) * 1.3 * soft(r, 14, 25) * (1 - soft(bell.age, 34, 54)) * soft(bell.age, 4, 18))} />; })}</g>
          {!isShort && <><Bag kind={7} x={-half + 70} y={desk + 38} lean={0} tag={0} k={1.1} /><Bag kind={5} x={-half + 130} y={desk + 50} lean={0} tag={3} /><Bag kind={4} x={half - 90} y={desk + 46} lean={0} tag={3} /></>}
          {/* the stamps at work, each with its shadow on the desk below */}
          {busy.map((q, i) => { if (!q) return null; const age = t - DESK.first - i * DESK.every; const ground = age < DESK.press ? mix(wheel[1] + 4, pad[1] + 6, soft(age, 0, DESK.ink)) : age < DESK.lift ? mix(pad[1] + 6, spots[i].y + 12, soft(age, DESK.press, DESK.page)) : mix(spots[i].y + 12, wheel[1] + 4, soft(age, DESK.lift, DESK.home)); const grow = mix(PACKED, 1, soft(age, 0, DESK.ink) * (1 - soft(age, DESK.lift, DESK.home))); return <g key={i}><path d={ellipse(q.at[0] + 5, ground, 28 * grow, 6 * grow)} fill={INK} opacity={n3((0.26 - 0.13 * q.high) * soft(age, 0, 7) * (1 - soft(age, DESK.home - 7, DESK.home)))} /><g transform={`translate(${n1(q.at[0])} ${n1(q.at[1])}) rotate(${n1(q.tilt)})`}><Stamp mark={MARKS[i]} down={q.down} k={grow} /></g></g>; })}
        </g>
      </g>
    </Full>
  );
};
/** The largest stamp of all comes down on the object itself, and leaves it standing in a round print: welcome. */
const WelcomeStamp: React.FC<ObjectFx & { isStamp: boolean }> = ({ size, duration, isStamp, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const [cx, cy, r] = [100, 95, 113];
  // the stamp comes down on the page behind the object, so the object is in sight all the time
  if (isStamp) {
    const { x, high, isGone } = largeAt(t, H > W ? 305 : 570);
    if (isGone) return null;
    return (
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={`translate(${n1(cx + x)} ${cy})`}>
          <circle cx={n1(3 + high * 13)} cy={n1(3 + high * 9)} r={r - 2} fill={INK} opacity={n3(0.32 - high * 0.14)} />
          <g transform={`scale(${n3(0.965 + 0.035 * high)}) rotate(${n1(x * 0.06)})`} stroke={INK}>
            {/* seen from above: turned wood, its rings, the brass band, the knob with its light */}
            <circle r={r} fill="#D99653" strokeWidth="2.600" /><path d={arc(r - 6, 95, 205)} stroke="#A8682F" strokeWidth="9" fill="none" strokeLinecap="butt" /><path d={arc(r - 5, 285, 352)} stroke="#F4CDA0" strokeWidth="4" fill="none" />
            <path d={range(7).map((i) => { const q = 96 - i * 7.500; return `${arc(q, 12 + i * 31, 150 + i * 43)}${arc(q - 2.500, 200 + i * 23, 330 + i * 27)}`; }).join("")} fill="none" stroke="#B0733A" strokeWidth="1.300" />
            <circle r="52" fill="#FFD75E" strokeWidth="2" /><circle r="46" fill="#C97F42" strokeWidth="1.800" /><path d={arc(40, 100, 200)} stroke="#94562A" strokeWidth="9" fill="none" /><circle cx="-3" cy="-4" r="29" fill="#DB9558" stroke="none" /><path d="M-20 -8A21 21 0 0 1 -5 -24" stroke="#FBE3C4" strokeWidth="6" fill="none" />
            <path d="M-40 -92H40V-72H-40Z" fill="#FFFDF4" strokeWidth="1.500" /><text y="-76.500" fontFamily={FONT.display} fontWeight="700" fontSize="15" textAnchor="middle" fill={INK} stroke="none">WILLKOMMEN</text>
          </g>
        </g>
      </OnObject>
    );
  }
  const age = t - LARGE.press + 2;
  if (age < 0) return null;
  const ink = soft(age, 0, 16); // the ink comes out from under the rubber softly
  const color = blend(wetAt(age), "#5B63D6", "#1E1F86");
  const give = mix(0.972, 1, ink);
  const words = "WILLKOMMEN IN DEUTSCHLAND ★ GUT ANGEKOMMEN ★ ";
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs><path id={`${id}r`} d={`M${cx} ${cy + 90}A90 90 0 1 1 ${cx + 0.1} ${cy + 90}`} /></defs>
      <g opacity={n3(ink)} transform={`rotate(44 ${cx} ${cy}) translate(${cx} ${cy}) scale(${n3(give)}) translate(${-cx} ${-cy})`}>
        <circle cx={cx} cy={cy} r="112" fill={color} opacity="0.09" />
        <circle cx={cx} cy={cy} r="110" fill="none" stroke={color} strokeWidth="4.600" strokeDasharray="190 1.500 74 2.500 210 1 120 3" /><circle cx={cx} cy={cy} r="104.5" fill="none" stroke={color} strokeWidth="1.200" strokeDasharray="120 2 260 4" />
        <circle cx={cx} cy={cy} r="83" fill="none" stroke={color} strokeWidth="2.200" strokeDasharray="90 1.500 160 3" />
        <text fontFamily={FONT.display} fontWeight="700" fontSize="18" fill={color} textLength="560" lengthAdjust="spacing"><textPath href={`#${id}r`}>{words}</textPath></text>
        {/* waves of a postmark at both sides, a sheaf of rays, drops that sprang from the rubber */}
        <path d={range(7).map((i) => { const y = cy - 45 + i * 15; const w = Math.sqrt(80 ** 2 - (y - cy) ** 2); return `M${n1(cx - w)} ${y}q8 -5 16 0t16 0t16 0M${n1(cx + w)} ${y}q-8 5 -16 0t-16 0t-16 0`; }).join("")} fill="none" stroke={color} strokeWidth="2" opacity="0.75" />
        <path d={range(22).map((i) => { const a = pick(i, "pwa") * 6.283; const far = 115 + 9 * pick(i, "pwr") * (1 - Math.exp(-age / 10)); return ellipse(cx + Math.cos(a) * far, cy + Math.sin(a) * far, mix(0.6, 1.900, pick(i, "pws") ** 2)); }).join("")} fill={color} />
        {wetAt(age) > 0.2 && <path d={`${range(3).map((i) => `M${n1(cx + Math.sin(turnOf(-64 + i * 22)) * 110)} ${n1(cy - Math.cos(turnOf(-64 + i * 22)) * 110)}A110 110 0 0 1 ${n1(cx + Math.sin(turnOf(-50 + i * 22)) * 110)} ${n1(cy - Math.cos(turnOf(-50 + i * 22)) * 110)}`).join("")}`} stroke="#C9CCFF" strokeWidth="1.500" fill="none" opacity={n3(wetAt(age))} />}
      </g>
    </OnObject>
  );
};
const Welcome: React.FC<ObjectFx> = (props) => <><WelcomeStamp {...props} isStamp={false} /><WelcomeStamp {...props} isStamp /></>;

/** Effects of pack 21: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack21 = {
  scene: { mapUnfold: RoadMap, passportStamps: StampOffice, routeDraw: ReliefRoute, compassNeedle: CompassHorizon, luggageBelt: BaggageHall },
  object: { mapUnfold: [PopUpHills, 6], passportStamps: [Welcome, 4], routeDraw: [Summit, 6], compassNeedle: [Compass, 6], luggageBelt: [Arrival, 2] },
} satisfies Pack;
