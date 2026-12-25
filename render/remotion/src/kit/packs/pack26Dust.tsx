import React, { useId } from "react";
import { random } from "remotion";
import { FONT } from "../theme";
import { minJerk } from "../objectStyle";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { box, type Dot, n1, onWay, open, oval, plain, poly, type Sheet, sheetOf, smooth, type Way, wayOf } from "./pack26Page";
import { soft } from "./packTiming";

/**
 * `goldDust`: money turns into dust, and the dust into what money is for. Two swarms, both in closed form (no steps, exact between
 * two frames):
 *  - the grains of the pictures: they leave from the top down, are carried round in a slow whirl and come down like sand, the
 *    lowest first; behind the falling sand the finished thing stands as solid gold;
 *  - the stream: grains on one closed way: up the edge of the page, one and a half times round the object, down the other edge
 *    and back. Smoke rises in a tube that turns in itself, so every grain circles round the middle of the stream.
 * Times are ticks, places are pixels; the way round the object is in units of its board, so both parts of the effect meet there.
 */
const GOLD = { deep: "#9A5B08", dark: "#C47C0C", body: "#EFA91D", light: "#FFD152", pale: "#FFF0B4" };
const LEAVES = 34; // the first grain leaves
const SPREAD = 30; // the last one leaves so much later
const FLIGHT = 62;
const STANDS = 50; // so long a picture stands before the next one
const CYCLE = SPREAD + FLIGHT + STANDS;

/* ------------------------------------------------------------------ the things, drawn round 0/0 = middle of their foot */
type Thing = { solids: Dot[][]; lines: { dots: Dot[]; wide: number }[]; top: number; draw: (id: string) => React.ReactNode };
const ring = (x: number, y: number, r: number, ry = r, n = 40): Dot[] => range(n + 1).map((i) => [x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * ry]);
const rect = (x: number, y: number, w: number, h: number): Dot[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const LINE = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" as const };
const coinStack = (x: number, y: number, count: number, r: number) => range(count).map((i) => { const at = y - i * 21; const off = (pick(i + x, "dcs") - 0.5) * 8; return <g key={i} transform={`translate(${n1(x + off)} ${n1(at)})`}><path d={`M${-r} -15V0A${r} ${n1(r * 0.3)} 0 0 0 ${r} 0V-15Z`} fill={GOLD.dark} {...LINE} strokeWidth={4.5} /><path d={range(7).map((j) => { const a = Math.PI * (0.12 + j * 0.127); return `M${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r * 0.3 - 13)}v11`; }).join("")} stroke={INK} strokeWidth="2.200" opacity="0.6" /><path d={oval(0, -15, r, r * 0.3)} fill={GOLD.light} {...LINE} strokeWidth={4.5} /><path d={oval(0, -15, r * 0.72, r * 0.2)} fill={GOLD.pale} stroke={GOLD.dark} strokeWidth="3" /></g>; });
const EURO_SIGN = "M26 -30A36 36 0 1 0 26 30L18 18A21 21 0 1 1 18 -18ZM-52 -14H8L4 -4H-52ZM-52 5H5L1 15H-52Z";
const Note: React.FC<{ x: number; y: number; turn: number; tones: [string, string, string] }> = ({ x, y, turn, tones }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x="-118" y="-60" width="236" height="120" rx="8" fill={tones[0]} {...LINE} strokeWidth={5} /><rect x="-106" y="-48" width="212" height="96" rx="5" fill="none" stroke={tones[1]} strokeWidth="4" />
    <path d="M-92 40V-6A30 30 0 0 1 -32 -6V40M-80 40V-4A18 18 0 0 1 -44 -4V40" fill="none" stroke={tones[1]} strokeWidth="5" /><path d="M20 -44Q52 0 20 44M34 -44Q66 0 34 44" fill="none" stroke={tones[1]} strokeWidth="3.600" /><g transform="translate(74 0) scale(0.62)"><path d={EURO_SIGN} fill={tones[2]} /></g>
  </g>
);
const MONEY: Thing = {
  top: -300, lines: [], solids: [rect(-190, -98, 104, 98), rect(-72, -164, 104, 164), rect(54, -122, 104, 122), [[-196, -190], [20, -292], [72, -184], [-146, -84]], [[-24, -288], [198, -204], [156, -92], [-66, -178]], ring(166, -46, 46)],
  draw: () => (
    <>
      <Note x={-60} y={-190} turn={-25} tones={["#9CCBF6", "#3F7FD0", "#1F5FB4"]} /><Note x={66} y={-192} turn={20} tones={["#A6DDB0", "#3E9A5C", "#22784A"]} />
      {coinStack(-138, 0, 4, 52)}{coinStack(-20, 4, 7, 52)}{coinStack(104, 0, 5, 52)}
      <circle cx="172" cy="-48" r="48" fill={GOLD.body} {...LINE} /><circle cx="172" cy="-48" r="36" fill={GOLD.light} stroke={GOLD.dark} strokeWidth="4" /><g transform="translate(174 -48) scale(0.62)"><path d={EURO_SIGN} fill={GOLD.deep} /></g><path d="M136 -74A46 46 0 0 1 160 -90" fill="none" stroke="#FFFFFF" strokeWidth="5" />
    </>
  ),
};
const HOUSE: Thing = {
  top: -368, lines: [], solids: [rect(-142, -196, 284, 196), [[-188, -186], [0, -352], [188, -186]], rect(74, -340, 42, 80)],
  draw: () => (
    <>
      <path d={box(74, -346, 44, 90)} fill={GOLD.dark} {...LINE} /><path d={box(67, -358, 58, 15)} fill={GOLD.light} {...LINE} strokeWidth={5} />
      <path d={box(-142, -200, 284, 200)} fill={GOLD.light} {...LINE} /><path d="M96 -200H142V0H96Z" fill={GOLD.body} opacity="0.75" />
      {/* half-timbering, as on so many old German houses */}
      <path d="M-142 -100H142M-66 -200V0M66 -200V0M-142 -196L-66 -104M66 -104L142 -196M-142 -4L-66 -96M142 -4L66 -96" fill="none" stroke={GOLD.deep} strokeWidth="10" /><path d="M-142 -200H142V0H-142Z" fill="none" {...LINE} />
      <path d={poly([[-196, -182], [0, -356], [196, -182], [176, -162], [0, -316], [-176, -162]])} fill={GOLD.body} {...LINE} /><path d="M-176 -184L0 -340L60 -287" fill="none" stroke={GOLD.pale} strokeWidth="7" /><path d={poly([[-150, -200], [0, -314], [150, -200]])} fill={GOLD.light} {...LINE} strokeWidth={5} /><path d="M-60 -204V-262M60 -204V-262M0 -206V-226" stroke={GOLD.deep} strokeWidth="9" />
      <circle cy="-250" r="21" fill={GOLD.pale} {...LINE} strokeWidth={5} /><path d="M-21 -250H21M0 -271V-229" stroke={INK} strokeWidth="3.600" />
      <path d="M-30 0V-78A30 24 0 0 1 30 -78V0Z" fill={GOLD.dark} {...LINE} /><circle cx="17" cy="-42" r="5" fill={GOLD.pale} stroke={INK} strokeWidth="3" /><path d="M-18 -4V-74M-6 -4V-84" stroke={GOLD.deep} strokeWidth="4" />
      {[-104, 104].map((x) => <g key={x}><path d={box(x - 21, -80, 42, 48)} fill={GOLD.pale} {...LINE} strokeWidth={5} /><path d={`M${x} -80V-32M${x - 21} -57H${x + 21}`} stroke={INK} strokeWidth="3.600" /><path d={box(x - 26, -32, 52, 9)} fill={GOLD.body} stroke={INK} strokeWidth="4" /></g>)}
      <path d={[-34, 34].map((x) => box(x - 20, -182, 40, 56)).join("")} fill={GOLD.pale} {...LINE} strokeWidth={5} /><path d={[-34, 34].map((x) => `M${x} -182V-126M${x - 20} -156H${x + 20}`).join("")} stroke={INK} strokeWidth="3.600" />
    </>
  ),
};
const [REAR, FRONT, CRANK, SEAT, HEAD, FORK]: Dot[] = [[-132, -80], [132, -80], [-20, -78], [-62, -206], [84, -214], [92, -186]];
const FRAME: Dot[][] = [[REAR, CRANK, FORK, HEAD, SEAT, REAR], [SEAT, CRANK], [HEAD, FRONT]];
const BIKE: Thing = {
  top: -290, solids: [[[-104, -232], [-28, -236], [-26, -218], [-96, -212]]],
  lines: [...[REAR, FRONT].map(([x, y]) => ({ dots: ring(x, y, 74), wide: 14 })), ...FRAME.map((dots) => ({ dots, wide: 16 })), { dots: [HEAD, [74, -262], [40, -272]] as Dot[], wide: 14 }, { dots: ring(CRANK[0], CRANK[1], 20), wide: 12 }],
  draw: () => (
    <>
      {[REAR, FRONT].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`} fill="none"><circle r="74" stroke={INK} strokeWidth="21" /><circle r="74" stroke={GOLD.dark} strokeWidth="11" /><circle r="63" stroke={GOLD.pale} strokeWidth="4" /><path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M0 0L${n1(Math.cos(a) * 62)} ${n1(Math.sin(a) * 62)}`; }).join("")} stroke={GOLD.deep} strokeWidth="2.600" /><circle r="10" fill={GOLD.light} stroke={INK} strokeWidth="4.500" /></g>
      ))}
      <path d={`M${REAR[0]} ${REAR[1] - 14}L${CRANK[0]} ${CRANK[1] - 20}M${REAR[0]} ${REAR[1] + 14}L${CRANK[0]} ${CRANK[1] + 20}`} stroke={INK} strokeWidth="4" strokeDasharray="7 4" />
      <path d={`M${SEAT.join(" ")}L-68 -224M${HEAD.join(" ")}L74 -262L40 -272M${HEAD.join(" ")}L74 -262L92 -282`} fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" />
      <path d={FRAME.map(open).join("")} fill="none" stroke={INK} strokeWidth="22" strokeLinejoin="round" strokeLinecap="round" /><path d={FRAME.map(open).join("")} fill="none" stroke={GOLD.body} strokeWidth="12" strokeLinejoin="round" strokeLinecap="round" /><path d={open([SEAT, HEAD].map(([x, y]): Dot => [x, y - 3])) + open([CRANK, FORK].map(([x, y]): Dot => [x - 2, y - 3]))} stroke={GOLD.pale} strokeWidth="4" />
      <path d="M-68 -224L74 -262L40 -272M74 -262L92 -282" fill="none" stroke="none" /><path d={`M${HEAD.join(" ")}L74 -262L40 -272`} fill="none" stroke={GOLD.light} strokeWidth="8" strokeLinecap="round" />
      <path d="M-112 -226Q-108 -244 -84 -240L-34 -240Q-22 -238 -28 -228Q-50 -226 -66 -216Q-104 -210 -112 -226Z" fill={GOLD.dark} {...LINE} strokeWidth={5} /><path d="M-100 -232Q-70 -236 -40 -234" stroke={GOLD.light} strokeWidth="4" fill="none" />
      <circle cx={CRANK[0]} cy={CRANK[1]} r="22" fill={GOLD.light} {...LINE} strokeWidth={5} /><path d={`M${CRANK[0]} ${CRANK[1]}L6 -36M-6 -34H22`} stroke={INK} strokeWidth="9" /><circle cx={CRANK[0]} cy={CRANK[1]} r="6" fill={INK} />
      {/* basket with a parcel, lamp, bell */}
      <path d="M98 -250H190L178 -186H108Z" fill={GOLD.light} {...LINE} strokeWidth={5} /><path d="M102 -232H186M105 -214H183M108 -199H180M122 -250L128 -186M144 -250V-186M168 -250L160 -186" stroke={GOLD.deep} strokeWidth="3.600" /><path d="M112 -250V-284H164V-250Z" fill={GOLD.body} {...LINE} strokeWidth={5} /><path d="M138 -284V-250" stroke={GOLD.pale} strokeWidth="7" /><circle cx="60" cy="-278" r="9" fill={GOLD.pale} stroke={INK} strokeWidth="4" />
    </>
  ),
};
const SUITCASE: Thing = {
  top: -372, lines: [{ dots: [[-52, -300], [-52, -362], [52, -362], [52, -300]], wide: 18 }], solids: [rect(-128, -300, 256, 278), ring(-88, -14, 16), ring(88, -14, 16)],
  draw: () => (
    <>
      <path d="M-52 -296V-352Q-52 -364 -40 -364H40Q52 -364 52 -352V-296" fill="none" stroke={INK} strokeWidth="24" /><path d="M-52 -296V-352Q-52 -364 -40 -364H40Q52 -364 52 -352V-296" fill="none" stroke={GOLD.body} strokeWidth="13" /><path d="M-30 -367H30" stroke={GOLD.pale} strokeWidth="5" />
      {[-88, 88].map((x) => <g key={x}><path d={box(x - 14, -34, 28, 16)} fill={GOLD.dark} {...LINE} strokeWidth={5} /><circle cx={x} cy="-14" r="15" fill={GOLD.deep} {...LINE} strokeWidth={5} /><circle cx={x} cy="-14" r="5" fill={GOLD.pale} /></g>)}
      <rect x="-132" y="-304" width="264" height="276" rx="30" fill={GOLD.body} {...LINE} /><path d="M92 -300Q128 -298 128 -272V-60Q128 -34 92 -32Z" fill={GOLD.dark} opacity="0.75" />
      <path d={[-84, -42, 0, 42, 84].map((x) => `M${x} -296V-36`).join("")} stroke={GOLD.deep} strokeWidth="6" /><path d={[-76, -34, 8, 50].map((x) => `M${x} -292V-40`).join("")} stroke={GOLD.light} strokeWidth="6" /><path d="M-118 -270Q-118 -290 -100 -292" fill="none" stroke="#FFFFFF" strokeWidth="7" />
      <path d="M-132 -168H132" stroke={INK} strokeWidth="5" /><path d={box(-22, -186, 44, 34)} fill={GOLD.pale} {...LINE} strokeWidth={5} /><path d="M-8 -169H8" stroke={INK} strokeWidth="5" />
      <circle cx="-68" cy="-232" r="32" fill={GOLD.pale} {...LINE} strokeWidth={4.5} /><path d="M-90 -220L-76 -242L-66 -230L-58 -246L-45 -220Z" fill={GOLD.dark} />
      <g transform="translate(66 -92) rotate(-9)"><rect x="-46" y="-26" width="92" height="50" rx="7" fill={GOLD.pale} {...LINE} strokeWidth={4.5} /><text y="12" fontFamily={FONT.display} fontWeight="700" fontSize="34" textAnchor="middle" fill={INK}>BERLIN</text></g>
      <path d="M52 -300Q84 -306 92 -276" fill="none" stroke={INK} strokeWidth="5" /><path d="M78 -278L108 -284L118 -232L92 -226Z" fill={GOLD.light} {...LINE} strokeWidth={4.5} /><circle cx="95" cy="-272" r="4.500" fill={INK} />
    </>
  ),
};
const TICKET_EDGE: Dot[] = [[-210, -128], [210, -128], [210, -32], [186, 0], [210, 32], [210, 128], [-210, 128], [-210, 32], [-186, 0], [-210, -32]];
const lean = ([x, y]: Dot): Dot => { const a = (-8 * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) - 178]; };
const TICKET: Thing = {
  top: -340, lines: [], solids: [TICKET_EDGE.map(lean)],
  draw: () => (
    <g transform="translate(0 -178) rotate(-8)">
      <path d="M-210 -120Q-210 -132 -198 -132H198Q210 -132 210 -120V-30A30 30 0 0 0 210 30V120Q210 132 198 132H-198Q-210 132 -210 120V30A30 30 0 0 0 -210 -30Z" fill={GOLD.light} {...LINE} /><path d="M-204 -118Q-204 -126 -196 -126H196Q204 -126 204 -118V-86H-204Z" fill={GOLD.body} /><path d="M-206 -86H206" stroke={INK} strokeWidth="4" />
      <path d="M-190 -118H60" stroke={GOLD.pale} strokeWidth="5" /><text x="-190" y="-94" fontFamily={FONT.display} fontWeight="700" fontSize="35" letterSpacing="3" fill={INK}>FAHRKARTE</text>
      <path d="M118 -80V126" stroke={INK} strokeWidth="4.500" strokeDasharray="3 13" strokeLinecap="round" />
      {/* a train from the side, and the way it goes */}
      <path d="M-184 34V-26Q-184 -46 -164 -46H10Q52 -46 74 -6Q84 14 80 34Z" fill={GOLD.pale} {...LINE} strokeWidth={5} /><path d="M-184 12H82" stroke={GOLD.dark} strokeWidth="11" /><path d={range(4).map((i) => box(-170 + i * 42, -34, 30, 26)).join("") + "M6 -34H20Q42 -30 54 -8H6Z"} fill={GOLD.body} stroke={INK} strokeWidth="4" /><path d="M-196 36H100" stroke={INK} strokeWidth="7" /><path d={[-150, -104, -10, 40].map((x) => oval(x, 38, 11)).join("")} fill={GOLD.dark} stroke={INK} strokeWidth="4.500" />
      <circle cx="-176" cy="92" r="10" fill={GOLD.pale} stroke={INK} strokeWidth="5" /><path d="M-160 92H66M52 80L68 92L52 104" fill="none" stroke={INK} strokeWidth="6" /><path d={range(3).map((i) => oval(-100 + i * 58, 92, 5.5)).join("")} fill={INK} />
      <path d={range(9).map((i) => box(140, -66 + i * 20, 50, [5, 10, 7, 12, 5, 9, 6, 11, 5][i])).join("")} fill={INK} />
    </g>
  ),
};

/* ------------------------------------------------------------------ grains of the pictures */
const isInside = ([x, y]: Dot, shape: Dot[]) => { let inside = false; for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) { const [[a, b], [c, d]] = [shape[i], shape[j]]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside; } return inside; };
const areaOf = (shape: Dot[]) => Math.abs(shape.reduce((sum, [x, y], i) => { const [u, v] = shape[(i + 1) % shape.length]; return sum + x * v - u * y; }, 0)) / 2;
/** `count` places spread evenly over a thing, by the size of its parts. */
const spotsOf = (thing: Thing, count: number, key: string): Dot[] => {
  const ways = thing.lines.map(({ dots, wide }) => ({ way: wayOf(dots, 1), wide }));
  const parts = [...thing.solids.map(areaOf), ...ways.map(({ way, wide }) => way.long * wide)];
  const all = parts.reduce((a, b) => a + b, 0);
  const out: Dot[] = [];
  parts.forEach((part, n) => {
    const want = n === parts.length - 1 ? count - out.length : Math.round((count * part) / all);
    for (let i = 0; i < want; i++) {
      if (n >= thing.solids.length) { const { way, wide } = ways[n - thing.solids.length]; const q = onWay(way, ((i + random(`${key}${n}w${i}`)) / want) * way.long); const off = (random(`${key}${n}o${i}`) - 0.5) * wide; out.push([q.x - q.dy * off, q.y + q.dx * off]); continue; }
      const shape = thing.solids[n];
      const [xs, ys] = [shape.map((q) => q[0]), shape.map((q) => q[1])];
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      let spot: Dot = [0, 0];
      for (let k = 0; k < 30; k++) { spot = [mix(x0, x1, random(`${key}${n}x${i}.${k}`)), mix(y0, y1, random(`${key}${n}y${i}.${k}`))]; if (isInside(spot, shape)) break; }
      out.push(spot);
    }
  });
  return out.slice(0, count);
};
/** `spots` of each thing in the order in which they are filled (bottom first), `leaves` = when the grain on that spot goes again (top first). */
type Swarm = { things: Thing[]; spots: Dot[][]; leaves: number[][]; count: number; seats: number[][] };
const swarmOf = (things: Thing[], count: number, key: string): Swarm => {
  // a little disorder: sand does not fall line by line
  const spots = things.map((thing, n) => spotsOf(thing, count, `${key}${n}`).map((q, i) => ({ q, at: -q[1] + (random(`${key}t${n}.${i}`) - 0.5) * 70 })).sort((a, b) => a.at - b.at).map(({ q }) => q));
  const leaves = spots.map((list, n) => { const rank: number[] = []; list.map((q, i) => ({ i, at: q[1] + (random(`${key}f${n}.${i}`) - 0.5) * 70 })).sort((a, b) => a.at - b.at).forEach(({ i }, at) => { rank[i] = at; }); return rank; });
  return { things, count, spots, leaves, seats: [range(count)] };
};
/** Which picture is number `n`: the money only once, then the others in turn. */
const thingNo = (n: number, all: number) => (n === 0 ? 0 : 1 + ((n - 1) % (all - 1)));
/** On which spot of picture `n` each grain lies: who leaves first arrives first. Every grain keeps its size and colour for ever. */
const seatsOf = (swarm: Swarm, n: number) => { for (let k = swarm.seats.length; k <= n; k++) { const leaves = swarm.leaves[thingNo(k - 1, swarm.things.length)]; swarm.seats.push(swarm.seats[k - 1].map((seat) => leaves[seat])); } return swarm.seats[n]; };
const cached = <T,>(make: () => T) => { let value: T | undefined; return () => (value ??= make()); };
const ALL = cached(() => swarmOf([MONEY, HOUSE, BIKE, SUITCASE, TICKET], 780, "da"));
const LEFT = cached(() => swarmOf([MONEY, HOUSE, SUITCASE], 400, "dl"));
const RIGHT = cached(() => swarmOf([MONEY, BIKE, TICKET], 400, "dr"));
const TONES = [GOLD.deep, GOLD.body, GOLD.light];
const grain = (x: number, y: number, r: number) => `M${n1(x - r)} ${n1(y)}l${n1(r)} ${n1(-r)} ${n1(r)} ${n1(r)} ${n1(-r)} ${n1(r)}Z`;
type Stage = { x: number; y: number; q: number; swarm: Swarm; late: number; ceiling: number; turns: 1 | -1 };

/** Edge between solid and dust: a line that is never straight. */
const edgeOf = (y: number, t: number, seed: number) => range(27).map((i): Dot => { const x = -260 + i * 20; return [x, y + Math.sin(x * 0.05 + seed) * 9 + Math.sin(x * 0.021 - t * 0.05 + seed * 2) * 12]; });
const Picture: React.FC<{ id: string; stage: Stage; t: number }> = ({ id, stage: { x, y, q, swarm, late, ceiling, turns }, t: time }) => {
  const t = time - late;
  const n = Math.max(0, Math.floor((t - LEAVES) / CYCLE)); // the change that runs now: picture n turns into n + 1
  const age = t - LEAVES - n * CYCLE;
  const [a, b] = [thingNo(n, swarm.things.length), thingNo(n + 1, swarm.things.length)];
  const [from, to] = [swarm.spots[a], swarm.spots[b]];
  const [seats, leaves] = [seatsOf(swarm, n), swarm.leaves[a]];
  const parts = ["", "", ""];
  const small = 3.7 * (n === 0 ? soft(age, -14, 2) : 1); // before the first change there is only money, no dust
  for (let i = 0; i < swarm.count; i++) {
    const [seat, order] = [seats[i], leaves[seats[i]]];
    const start = (order / swarm.count) * SPREAD;
    const long = FLIGHT - 8 + 8 * pick(i, "dgl");
    const u = Math.min(1, Math.max(0, (age - start) / long));
    // resting grains are seen only as the texture of the gold
    const size = small * mix(0.7, 1.5, pick(i, "dgs")) * mix(0.62, 1.12, soft(u, 0, 0.16) * (1 - soft(u, 0.84, 1)));
    const e = minJerk(u);
    let [gx, gy] = [mix(from[seat][0], to[order][0], e), mix(from[seat][1], to[order][1], e)];
    if (u > 0 && u < 1) {
      const up = Math.sin(Math.PI * u) ** 2;
      const [vx, vy] = [gx, gy + 190];
      const turn = turns * up * mix(1.5, 3.1, pick(i, "dgw"));
      const wide = 1 + up * mix(-0.1, 0.62, pick(i, "dgr"));
      const [c, s] = [Math.cos(turn) * wide, Math.sin(turn) * wide];
      gx = vx * c - vy * s * 1.12 + up * Math.sin(vy * 0.019 + t * 0.045 + i * 0.02) * 40;
      gy = vx * s * 0.72 + vy * c - 190 - up * 40 + up * Math.cos(vx * 0.017 - t * 0.04 + i * 0.013) * 30;
    }
    const top = ceiling + 22; // the words above stay free: the whirl gets flat below them
    if (gy < top + 40) gy = top + 40 - 40 * Math.tanh((top + 40 - gy) / 40);
    parts[i % 3] += grain(gx, gy, size);
  }
  // how much of the old picture is still solid, and how much of the new one already
  const gone = age <= 0 ? -430 : mix(swarm.things[a].top - 30, 60, Math.min(1, age / (SPREAD + 4)));
  const come = mix(50, swarm.things[b].top - 40, soft(age, FLIGHT - 6, FLIGHT + SPREAD + 2));
  const solid = (thing: Thing, level: number, key: string) => (
    <g key={key}><clipPath id={`${id}${key}`}><path d={`${open(edgeOf(level, t, n))}V80H-260Z`} /></clipPath><g clipPath={level < thing.top - 14 ? undefined : `url(#${id}${key})`}>{thing.draw(id)}</g></g>
  );
  const shine = (age - FLIGHT - SPREAD - 4) / 34; // light runs over the finished thing
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(q)})`}>
      <path d={oval(8, 2, 210, 16)} fill={INK} opacity="0.16" />
      {gone < 40 && solid(swarm.things[a], gone, `a${n % 2}`)}
      {come < 40 && solid(swarm.things[b], come, `b${n % 2}`)}
      {TONES.map((tone, i) => <path key={tone} d={parts[i]} fill={tone} opacity={i === 0 ? 0.85 : 1} />)}
      {shine > 0 && shine < 1 && <path d={range(6).map((i) => { const spot = to[Math.floor(pick(i + n * 7, "dsh") * swarm.count)]; const r = 26 * Math.sin(Math.PI * Math.min(1, Math.max(0, shine * 1.7 - i * 0.12))) ** 2; return r < 0.5 ? "" : `M${n1(spot[0])} ${n1(spot[1] - r)}Q${n1(spot[0])} ${n1(spot[1])} ${n1(spot[0] + r)} ${n1(spot[1])}Q${n1(spot[0])} ${n1(spot[1])} ${n1(spot[0])} ${n1(spot[1] + r)}Q${n1(spot[0])} ${n1(spot[1])} ${n1(spot[0] - r)} ${n1(spot[1])}Q${n1(spot[0])} ${n1(spot[1])} ${n1(spot[0])} ${n1(spot[1] - r)}Z`; }).join("")} fill="#FFFFFF" stroke={GOLD.dark} strokeWidth="2" />}
    </g>
  );
};

/* ------------------------------------------------------------------ the stream */
const COUNT = 860;
const FROM = 42; // the first grain of the stream sets off
const UP = 64, ROUND = 124, DOWN = 64;
const roundOf = (isShort: boolean) => { const back = isShort ? 36 : 84; return { back, whole: UP + ROUND + DOWN + back }; };
/** Clock of grain `j` on its way: below 0 it has not left yet. */
const clockOf = (j: number, t: number, whole: number) => { const age = t - FROM - ((j + 0.8 * pick(j, "dst")) / COUNT) * whole; return age < 0 ? -1 : age % whole; };
const ORBIT = { x: 100, y: 112, rx: 121, ry: 31, tilt: -0.1 };
/** Place on the way round the object: 0 = right end; the first half of each turn is behind it. */
const orbitAt = (a: number, out = 0): Dot => { const [u, v] = [Math.cos(a) * (ORBIT.rx + out), -Math.sin(a) * (ORBIT.ry + out * 0.5)]; return [ORBIT.x + u * Math.cos(ORBIT.tilt) - v * Math.sin(ORBIT.tilt), ORBIT.y + u * Math.sin(ORBIT.tilt) + v * Math.cos(ORBIT.tilt)]; };
/** Where a grain is across the stream: smoke turns in itself. */
const swirl = (j: number, c: number) => { const r = Math.sqrt(pick(j, "dsr")); const a = pick(j, "dsa") * Math.PI * 2 + c * 0.075; return { across: r * Math.cos(a), depth: r * Math.sin(a) }; };
const sizeOf = (j: number, c: number, whole: number) => mix(2.8, 7.2, pick(j, "dsz") ** 1.7) * soft(c, 0, 12) * (1 - soft(c, whole - 14, whole));

const waysOf = (sheet: Sheet, left: Stage, right: Stage) => {
  const [r, l] = [orbitAt(0), orbitAt(Math.PI)].map(([x, y]): Dot => [sheet.x(x), sheet.y(y)]);
  const { W, words, isShort, near } = sheet;
  if (!isShort) {
    return {
      up: wayOf([[right.x - 60, right.y - 120], [right.x - 250, right.y - 60], [mix(right.x, r[0], 0.72), r[1] + 120], [r[0] + 26, r[1] + 60], r], 12),
      down: wayOf([l, [l[0] - 26, l[1] + 60], [mix(left.x, l[0], 0.72), l[1] + 120], [left.x + 250, left.y - 60], [left.x + 60, left.y - 120]], 12),
    };
  }
  const [er, el] = [Math.min(W - 20, Math.max(words.right + 14, W - 74)), Math.max(20, Math.min(words.left - 14, 74))];
  const side = (edge: number, end: Dot, s: number): Dot[] => [[left.x + s * 120, left.y - 150], [left.x + s * 290, left.y - 210], [edge - s * 20, near + 110], [edge, words.bottom - 40], [edge, (words.top + words.bottom) / 2], [edge - s * 4, words.top], [mix(edge, end[0], 0.3), mix(words.top, end[1], 0.5)], [mix(edge, end[0], 0.8), end[1] + 70], end];
  return { up: wayOf(side(er, r, 1), 10), down: wayOf(side(el, l, -1).reverse(), 10) };
};
/** The stream outside the object's board: free, it opens like smoke; beside the words it is narrow. */
const Stream: React.FC<{ sheet: Sheet; left: Stage; right: Stage; t: number }> = ({ sheet, left, right, t }) => {
  if (t < FROM) return null;
  const { isShort, words, W, k } = sheet;
  const { whole } = roundOf(isShort);
  const ways = waysOf(sheet, left, right);
  const parts = ["", "", ""];
  const tight = isShort ? Math.max(9, Math.min(34, (W / 2 - (words.right - words.left) / 2) * 0.42)) : 30;
  const place = (way: Way, u: number, isUp: boolean, across: number): Dot => {
    const q = onWay(way, u * way.long);
    const free = isShort ? (isUp ? 1 - soft(u, 0.12, 0.34) : soft(u, 0.66, 0.88)) : Math.sin(Math.PI * u);
    const last = isUp ? soft(u, 0.72, 1) : 1 - soft(u, 0, 0.28);
    const wide = mix(mix(tight, 78, free), 11 * k, last);
    const bend = Math.sin(u * 9 - t * 0.05) * 16 * free * (1 - last);
    return [q.x - q.dy * (across * wide + bend), q.y + q.dx * (across * wide + bend)];
  };
  for (let j = 0; j < COUNT; j++) {
    const c = clockOf(j, t, whole);
    if (c < 0 || (c >= UP && c < UP + ROUND)) continue;
    const { across, depth } = swirl(j, c);
    let spot: Dot;
    if (c < UP) spot = place(ways.up, c / UP, true, across);
    else if (c < UP + ROUND + DOWN) spot = place(ways.down, (c - UP - ROUND) / DOWN, false, across);
    else {
      // back along the ground behind the things
      const u = (c - UP - ROUND - DOWN) / (whole - UP - ROUND - DOWN);
      const [a, b] = [ways.down.dots[ways.down.dots.length - 1], ways.up.dots[0]];
      const e = u * u * (3 - 2 * u);
      const [p, q] = [place(ways.down, 1, false, across), place(ways.up, 0, true, across)]; // so it leaves the one way and joins the other without a step
      spot = [mix(p[0] - a[0], q[0] - b[0], e) + mix(a[0], b[0], e), mix(p[1] - a[1], q[1] - b[1], e) + mix(a[1], b[1], e) + Math.sin(Math.PI * u) ** 2 * (isShort ? 46 : 60)];
    }
    parts[depth > 0.35 ? 2 : j % 3 === 0 ? 0 : 1] += grain(spot[0], spot[1], sizeOf(j, c, whole) * (1 + depth * 0.22));
  }
  // a thin veil between the grains, never of one width
  const veil = (way: Way, from: number, to: number) => (to - from < 0.03 ? "" : [0, 1].map((n) => {
    const edge = (s: 1 | -1) => range(33).map((i): Dot => { const u = mix(from, to, i / 32); const ends = Math.sin(Math.PI * Math.min(1, (i / 32) * 6) / 2) * Math.sin(Math.PI * Math.min(1, ((32 - i) / 32) * 6) / 2); return place(way, u, way === ways.up, 0.5 * Math.sin(u * 11 - t * 0.05 + n * 2.4) + s * ends * (0.22 + 0.3 * Math.sin(u * 17 - t * 0.07 + n) ** 2)); });
    return smooth([...edge(1), ...edge(-1).reverse()], true);
  }).join(""));
  const wisps = veil(ways.up, 0, Math.min(1, (t - FROM) / UP)) + veil(ways.down, 0, Math.min(1, Math.max(0, (t - FROM - UP - ROUND) / DOWN)));
  return <g><path d={wisps} fill="#FFC53D" opacity="0.18" />{TONES.map((tone, i) => <path key={tone} d={parts[i]} fill={tone} />)}</g>;
};

/** Dunes of gold dust along the lower edge of a Short; on 16:9 a flat heap under each picture. */
const Ground: React.FC<{ id: string; sheet: Sheet; stages: Stage[]; t: number }> = ({ id, sheet: { W, H, isShort }, stages, t }) => {
  const come = soft(t, -6, 18);
  const spark = (x: number, y: number, i: number) => { const r = 9 * Math.max(0, Math.sin(t * 0.05 + i * 2.1)) ** 4; return r < 0.4 ? "" : `M${n1(x)} ${n1(y - r)}L${n1(x + r * 0.3)} ${n1(y - r * 0.3)}L${n1(x + r)} ${n1(y)}L${n1(x + r * 0.3)} ${n1(y + r * 0.3)}L${n1(x)} ${n1(y + r)}L${n1(x - r * 0.3)} ${n1(y + r * 0.3)}L${n1(x - r)} ${n1(y)}L${n1(x - r * 0.3)} ${n1(y - r * 0.3)}Z`; };
  if (!isShort) return <g opacity={n1(come)}>{stages.map(({ x, y, q }) => <g key={x} transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(q)})`}><path d="M-330 16Q-250 12 -190 -2Q-90 -16 10 -10Q110 -18 200 -2Q260 12 330 16Q200 34 0 34Q-200 34 -330 16Z" fill={`url(#${id}dune)`} /><path d="M-290 15Q-160 -10 10 -5Q150 -12 290 15" fill="none" stroke={GOLD.pale} strokeWidth="4" /><path d={range(8).map((i) => spark(-230 + i * 64, 10 + (i % 3) * 6, i)).join("")} fill="#FFFFFF" /></g>)}</g>;
  const y = H - 62;
  return (
    <g opacity={n1(come)} transform={`translate(0 ${n1((1 - come) * 60)})`}>
      <path d={`${smooth([[-60, y - 8], [140, y - 34], [330, y + 2], [560, y - 10], [800, y + 4], [980, y - 30], [W + 60, y - 6]])}V${H + 60}H-60Z`} fill={`url(#${id}dune)`} stroke={INK} strokeWidth="5" />
      <path d={smooth([[-60, y + 2], [140, y - 24], [330, y + 12], [560, y], [800, y + 14], [980, y - 20], [W + 60, y + 4]])} fill="none" stroke={GOLD.pale} strokeWidth="6" />
      <path d={range(4).map((i) => smooth([[60 + i * 260, y + 34 + (i % 2) * 14], [130 + i * 260, y + 26 + (i % 2) * 14], [210 + i * 260, y + 36 + (i % 2) * 14], [290 + i * 260, y + 28 + (i % 2) * 14]])).join("")} fill="none" stroke={GOLD.dark} strokeWidth="4" opacity="0.55" />
      <path d={range(60).map((i) => grain(mix(0, W, pick(i, "dgx")), mix(y + 14, H - 4, pick(i, "dgy")), mix(2, 4, pick(i, "dgz")))).join("")} fill={GOLD.deep} opacity="0.5" /><path d={range(12).map((i) => spark(mix(20, W - 20, (i * 0.618) % 1), mix(y + 16, H - 14, pick(i, "dgk")), i)).join("")} fill="#FFFFFF" />
    </g>
  );
};

export const GoldDust: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plain(useId());
  if (!isOn) return null;
  const sheet = sheetOf(props.zone, W, H);
  const { isShort, near, words, object } = sheet;
  let stages: Stage[];
  if (isShort) {
    const ground = H - 66;
    const q = Math.min(1.28, (ground - near - 40) / 372);
    stages = [{ x: W / 2, y: ground, q, swarm: ALL(), late: 0, ceiling: (near - ground) / q, turns: 1 }];
  } else {
    const ground = words.top - 40;
    const q = Math.min(1.2, (ground - 120) / 372, (object.x - 60) / 520);
    const at = Math.max(290, object.x * 0.45);
    stages = [{ x: at, y: ground, q, swarm: LEFT(), late: 66, ceiling: (40 - ground) / q, turns: 1 }, { x: W - at, y: ground, q, swarm: RIGHT(), late: 0, ceiling: (110 - ground) / q, turns: -1 }];
  }
  const come = soft(t, -4, 16);
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}dune`} x2="0" y2="1"><stop offset="0" stopColor={GOLD.light} /><stop offset="1" stopColor={GOLD.body} /></linearGradient></defs>
      <Ground id={id} sheet={sheet} stages={stages} t={t} />
      <g opacity={n1(come)} transform={`translate(0 ${n1((1 - come) * 50)})`}>
        <Stream sheet={sheet} left={stages[0]} right={stages[stages.length - 1]} t={t} />
        {stages.map((stage, i) => <Picture key={i} id={`${id}p${i}`} stage={stage} t={t} />)}
      </g>
    </Full>
  );
};

/** The part of the stream that goes round the object, behind it and in front of it. Units of its board. */
export const GoldDustOrbit: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  if (!isOn || t < FROM + UP) return null;
  const { whole } = roundOf(H > W);
  const px = 200 / props.size;
  const layers = { behind: ["", "", ""], front: ["", "", ""] };
  for (let j = 0; j < COUNT; j++) {
    const c = clockOf(j, t, whole) - UP;
    if (c < 0 || c >= ROUND) continue;
    const a = (c / ROUND) * Math.PI * 3;
    const { across, depth } = swirl(j, c + UP);
    const [x, y] = orbitAt(a, across * 11);
    const near = -Math.sin(a);
    // beside the object the stream swells up and down as well: it is a tube, not a disc
    layers[near < 0 ? "behind" : "front"][depth > 0.35 ? 2 : j % 3 === 0 ? 0 : 1] += grain(x, y + depth * 7 * Math.abs(near), Math.max(0.1, sizeOf(j, c + UP, whole) * px * (1 + depth * 0.22) * (1 + near * 0.25)));
  }
  const reach = Math.min(3, ((t - FROM - UP) / ROUND) * 3) * Math.PI;
  const veil = (from: number, to: number) => {
    const end = Math.min(to, reach);
    if (end - from < 0.05) return "";
    const edge = (s: 1 | -1) => range(25).map((i) => { const a = mix(from, end, i / 24); return orbitAt(a, 5 * Math.sin(a * 3 - t * 0.05) + s * (2.5 + 3.5 * Math.sin(a * 4 - t * 0.07) ** 2) * Math.min(1, (reach - a) * 2)); });
    return smooth([...edge(1), ...edge(-1).reverse()], true);
  };
  const layer = (side: "behind" | "front") => (
    <>
      <path d={side === "front" ? veil(Math.PI, 2 * Math.PI) : veil(0, Math.PI)} fill="#FFC53D" opacity="0.24" />
      {TONES.map((tone, i) => <path key={tone} d={layers[side][i]} fill={tone} />)}
    </>
  );
  return (
    <>
      <OnObject size={props.size} opacity={seen} isBehind>{layer("behind")}</OnObject>
      <OnObject size={props.size} opacity={seen}>{layer("front")}</OnObject>
    </>
  );
};
