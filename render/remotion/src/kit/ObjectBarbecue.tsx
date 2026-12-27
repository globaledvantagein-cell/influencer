import { useId } from "react";
import { FAT, GRATE, LAID, MIDDLE, PLACES, dripAt, gapAt, glowAt, heldAt, lickAt, sausageAt, tongsAt, tongsWay } from "./barbecueMotion";
import { Solid, Words, edge, line } from "./homeDrawing";
import { Flame } from "./homeFlame";
import { type Spot, add, hull, look, trace } from "./homeSpace";
import { BLUE, BLUE_D, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/**
 * Kettle grill on a balcony with a wooden floor and a railing: enamel bowl on three legs, lid hung at its side, coals under real bars,
 * sausages, a corn cob, courgette slices; beside it a folding table with a roll and a cup of mustard. The movement is in barbecueMotion.ts.
 */
const cam = look({ yaw: -16, pitch: 30, distance: 760, zoom: 1.1, target: [0, 30, 0], place: [99, 119] });
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const [CX, CZ] = MIDDLE;
const STEEL = "#B9C2CF";
const STEEL_D = "#7C8797";
const STEEL_L = "#E9EEF4";
const WOOD = "#D9A45F";
const WOOD_D = "#A8713A";
/** A number between 0 and 1 that is always the same for the same i. */
const chance = (i: number) => { const v = sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const Body = ({ d, fill, w = 2.8 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} fill={INK} {...edge(w)} />
    <path d={d} fill={fill} />
  </>
);
const Rod = ({ d, w, fill = STEEL, shine = STEEL_L }: { d: string; w: number; fill?: string; shine?: string }) => (
  <>
    <path d={d} {...line(w + 2.6)} />
    <path d={d} {...line(w, fill)} />
    <path d={d} {...line(w * 0.3, shine)} transform="translate(-0.4 -0.5)" />
  </>
);
const floor = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const polar = (angle: number, r: number, y: number): Vec3 => [CX + cos(rad(angle)) * r, y, CZ + sin(rad(angle)) * r];

/* ---------------------------------------------------------------- balcony */
const [LEFT, RIGHT, BACK, NEAR] = [-78, 78, -44, 40];
const RAIL = 60;
const Balcony = () => {
  const slab = cam.box([LEFT, -6, BACK], [RIGHT, 0, NEAR]);
  const seams = [-30, -16, -2, 12, 26];
  const post = (x: number) => cam.path([[x, 0, BACK + 3], [x, RAIL, BACK + 3]], true);
  return (
    <>
      <Solid outer={5} inner={1.6} sides={[{ d: slab.left, fill: "#C08A4C" }, { d: slab.front, fill: WOOD_D }, { d: slab.top, fill: WOOD }]} />
      {seams.map((z) => <path key={z} d={floor.line([[LEFT + 1.6, z], [RIGHT - 1.6, z]])} {...line(1.1, WOOD_D)} />)}
      {[[-40, 0], [30, 0], [-58, 1], [12, 1], [-26, 2], [50, 2], [-50, 3], [22, 3], [-8, 4], [60, 4], [-34, 5], [36, 5]].map(([x, row]) => <path key={`${x}${row}`} d={floor.line([[x, BACK + 1.6 + row * 14], [x, Math.min(NEAR - 1.6, BACK + 13 + row * 14)]])} {...line(1.1, WOOD_D)} />)}
      {[[-66, 19, 20], [-20, 33, 26], [30, 32, 18], [-6, 19, 14], [44, 19, 20]].map(([x, z, long]) => <path key={`${x}${z}`} d={floor.draw(`M${x} ${z} C${x + long * 0.3} ${z - 1.6} ${x + long * 0.6} ${z + 1.4} ${x + long} ${z - 0.4}`)} {...line(0.9, "#C08A4C")} />)}
      <path d={floor.line([[LEFT + 2, BACK + 3], [RIGHT - 2, BACK + 3], [RIGHT - 2, BACK + 7], [LEFT + 2, BACK + 7]], false)} fill={INK} opacity="0.14" />
      {range(15).map((i) => LEFT + 12 + i * 9.45).map((x) => <path key={x} d={cam.path([[x, 10, BACK + 3], [x, RAIL - 3, BACK + 3]], true)} {...line(1.9, "#6B7686")} />)}
      <Rod d={cam.path([[LEFT + 3, 10, BACK + 3], [RIGHT - 3, 10, BACK + 3]], true)} w={2} fill={STEEL_D} shine={STEEL} />
      {[LEFT + 3, 0, RIGHT - 3].map((x) => <Rod key={x} d={post(x)} w={3} fill={STEEL_D} shine={STEEL} />)}
      <Rod d={cam.path([[LEFT + 2, RAIL, BACK + 3], [RIGHT - 2, RAIL, BACK + 3]], true)} w={4} fill={STEEL} />
    </>
  );
};
/** A box with geraniums on the railing; the flowers nod a little in the wind. */
const Flowers = ({ t }: { t: number }) => {
  const box = cam.box([30, 47, BACK + 5], [70, 59, BACK + 15]);
  const heads = [[34, 69], [42, 74], [50, 68.5], [58, 74.5], [66, 69]];
  return (
    <>
      {range(17).map((i) => { const x = 31 + i * 2.35; const [a, b] = cam.at([x, 60 + 3.4 * chance(i), BACK + 8 + 4 * chance(i + 30)]); return <path key={i} d={`M${a} ${b + 3} C${a - 4.6} ${b} ${a - 3.4} ${b - 5} ${a} ${b - 4.4} C${a + 3.4} ${b - 5} ${a + 4.6} ${b} ${a} ${b + 3} Z`} fill={i % 3 ? GREEN : GREEN_D} {...edge(1.3)} />; })}
      {heads.map(([x, y], i) => {
        const [a, b] = cam.at([x + 0.9 * sin(t / 24 + i * 1.3), y, BACK + 9]);
        const [c, d] = cam.at([x, 60, BACK + 9]);
        const petals = range(6).map((k): Spot => [a + cos(rad(k * 60 + 20)) * 2.8, b + sin(rad(k * 60 + 20)) * 2.4]);
        return (
          <g key={x}>
            <path d={`M${c} ${d} L${a} ${b}`} {...line(1.6, GREEN_D)} />
            {petals.map(([u, v], k) => <circle key={k} cx={u} cy={v} r="2.7" fill={INK} />)}
            {petals.map(([u, v], k) => <circle key={k} cx={u} cy={v} r="1.9" fill={k > 2 ? "#FF6E8E" : "#E23C66"} />)}
            <circle cx={a} cy={b} r="2" fill="#FF6E8E" />
          </g>
        );
      })}
      <Solid outer={3.4} inner={1.2} sides={[{ d: box.left, fill: "#D98350" }, { d: box.front, fill: "#C4683A" }, { d: box.top, fill: "#5B3A22" }]} />
      <path d={cam.path([[31.4, 56, BACK + 15], [68.6, 56, BACK + 15]], true)} {...line(1, "#EBA479")} />
    </>
  );
};

/* ---------------------------------------------------------------- the kettle */
const [WIDE, RIM, LOW] = [36, GRATE + 1.6, 43];
const bowlRadius = (h: number) => WIDE * Math.sqrt(Math.max(0, 1 - ((RIM - LOW - h) / 34.4) ** 2));
const bowl = cam.turned(range(17).map((i): [number, number] => { const h = ((RIM - LOW) * i) / 16; return [h, bowlRadius(h)]; }), CX, CZ, LOW);
const TOP = RIM - LOW;
const rimSheet = cam.sheet([CX, RIM, CZ], [1, 0, 0], [0, 0, 1]);
const grateSheet = cam.sheet([CX, GRATE, CZ], [1, 0, 0], [0, 0, 1]);
const coalSheet = cam.sheet([CX, 61, CZ], [1, 0, 0], [0, 0, 1]);
const OPENING = rimSheet.disc(0, 0, WIDE - 1.4, WIDE - 1.4, 96);
/** Pieces of charcoal in rings, from the back to the front; each is a small uneven block. */
const COALS = [[0, 1], [9, 6], [18, 12], [27, 17]].flatMap(([r, n]) => range(n).map((i) => { const a = (i * 360) / n + r * 3; return { u: cos(rad(a)) * r + 1.4 * (chance(i + r) - 0.5), v: sin(rad(a)) * r + 1.4 * (chance(i + r + 40) - 0.5), seed: i + r * 7 }; })).sort((a, b) => a.v - b.v)
  .map(({ u, v, seed }) => {
    const [x, y] = coalSheet.on(u, v);
    const shape = (k: number, lift: number) => trace(range(7).map((i): Spot => { const a = rad(i * 51.4 + seed * 33); const r = k * (4.6 + 1.3 * chance(seed * 5 + i)); return [x + cos(a) * r, y - lift + sin(a) * r * 0.72]; }));
    return { block: shape(1, 0), ash: shape(0.62, 1.1), crack: shape(0.94, -0.7), seed };
  });
const BARS = range(13).map((i) => (i - 6) * 5.1).map((u) => { const half = Math.sqrt(33 ** 2 - u * u); return grateSheet.line([[u, -half], [u, half]]); }).join(" ");
const CROSS = [-15, 15].map((v) => { const half = Math.sqrt(33 ** 2 - v * v); return grateSheet.line([[-half, v], [half, v]]); }).join(" ");
const RING = grateSheet.disc(0, 0, 33.2, 33.2, 96);
const LEGS = [247, 130, 38];
const legLine = (angle: number) => cam.path([polar(angle, 21, LOW + 8), polar(angle, 34, angle === 130 ? 1.4 : 6)], true);
const Wheel = ({ angle }: { angle: number }) => {
  const place = polar(angle, 35, 6);
  const [ux, uz] = [0.86, -0.5]; // the wheels run across the axle that joins the two legs
  const disc = (out: number, r: number) => cam.sheet(add(place, [-uz * out, 0, ux * out]), [ux, 0, uz], [0, 1, 0]).disc(0, 0, r, r, 48);
  return (
    <>
      <path d={`${disc(-1.4, 6)} ${disc(1.6, 6)}`} fill={INK} {...edge(2.6)} />
      <path d={disc(1.6, 5.2)} fill="#3B4554" />
      <path d={disc(1.6, 3.4)} fill={STEEL} />
      <path d={disc(1.6, 1.1)} fill={INK} />
    </>
  );
};
const pot = cam.turned([[0, 9], [0.8, 10], [6.4, 11]], CX, CZ, 33);
/** Rack for tools between the legs: a triangle of wire with cross wires. */
const [RACK_A, RACK_B, RACK_C] = LEGS.map((angle) => polar(angle, 30, 16));
const between = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1], a[2] + (b[2] - a[2]) * k];
const Stand = () => (
  <>
    <path d={floor.disc(CX + 6, CZ + 4, 38, 31, 64)} fill={INK} opacity="0.16" />
    <Wheel angle={247} />
    <Rod d={legLine(247)} w={3.2} />
    {[0.3, 0.55, 0.8].map((k) => <path key={k} d={cam.path([between(RACK_A, RACK_B, k), between(RACK_A, RACK_C, k)], true)} {...line(1.5, STEEL_D)} />)}
    <Rod d={cam.path([RACK_A, RACK_B, RACK_C])} w={1.8} />
    <Rod d={cam.path([[CX, 33, CZ], [CX, LOW + 2, CZ]], true)} w={3} />
    <Body d={pot.outline} fill={STEEL} w={3.4} />
    <path d={pot.skin(-10, 52, 0.4, 6.2)} fill={STEEL_D} />
    <path d={pot.ring(6.4)} fill="#5B6573" {...edge(1.2)} />
    <path d={pot.down(140, 1.4, 5.2)} {...line(1.4, STEEL_L)} />
  </>
);
const FOOT = cam.at(polar(130, 34, 1.4));
const FrontLegs = () => (
  <>
    {[130, 38].map((angle) => <Rod key={angle} d={legLine(angle)} w={3.2} />)}
    <Wheel angle={38} />
    <ellipse cx={FOOT[0]} cy={FOOT[1]} rx="3.2" ry="2.6" fill="#3B4554" {...edge(1.6)} />
  </>
);
const Bowl = () => (
  <>
    <path d={bowl.outline} fill={INK} {...edge(5)} />
    <path d={bowl.outline} fill={RED} />
    <path d={bowl.skin(-20, 42, 0.6, TOP)} fill={RED_D} />
    <path d={bowl.skin(150, 172, 6, TOP - 4)} fill="#F0474A" />
    {/* long soft shine of the enamel */}
    <path d={bowl.hoop(TOP - 7, 104, 146)} {...line(2.4, "#FF9C98")} />
    <path d={bowl.hoop(TOP - 7, 94, 98)} {...line(2.4, "#FF9C98")} />
    {/* vent low in the wall */}
    <path d={bowl.hoop(6.6, 66, 92)} {...line(4.6)} />
    <path d={bowl.hoop(6.6, 67, 91)} {...line(2.4, STEEL)} />
    {/* wooden handle in front */}
    <Rod d={bowl.hoop(TOP - 5.6, 72, 102, 1.12)} w={3.6} fill={WOOD} shine="#F3CE97" />
  </>
);
const Fire = ({ t, id }: { t: number; id: string }) => {
  const mean = glowAt(1, t) * 0.5 + glowAt(4, t) * 0.5;
  return (
    <>
      <path d={rimSheet.disc(0, 0, WIDE, WIDE, 96)} fill={STEEL_D} {...edge(2)} />
      <path d={OPENING} fill="#3A2A2C" />
      <clipPath id={id}><path d={OPENING} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {/* warm light on the inner wall, then the bed */}
        <path d={cam.sheet([CX, 67, CZ], [1, 0, 0], [0, 0, 1]).disc(0, 0, 34, 34, 72)} fill={tint("#5E2A22", "#7C3222", mean)} />
        <path d={coalSheet.disc(0, 0, 32.5, 32.5, 72)} fill={tint("#E2481C", "#FF7A22", mean)} />
        {COALS.map(({ block, ash, crack, seed }) => {
          const glow = glowAt(seed, t);
          return (
            <g key={seed}>
              <path d={crack} fill={tint("#F0561E", "#FFC24A", glow)} />
              <path d={block} fill={tint("#4A2A28", "#8E3320", glow)} stroke={tint("#C43E1A", "#FF9A2E", glow)} strokeWidth="1" strokeLinejoin="round" />
              <path d={ash} fill={tint("#A79C98", "#D79A7C", glow)} />
            </g>
          );
        })}
      </g>
    </>
  );
};
const Grate = () => (
  <>
    <path d={CROSS} {...line(2.8)} />
    <path d={CROSS} {...line(1.2, STEEL_D)} />
    <path d={BARS} {...line(3)} />
    <path d={BARS} {...line(1.5, STEEL)} />
    <path d={BARS} {...line(0.5, STEEL_L)} transform="translate(-0.4 0)" />
    <path d={RING} {...line(3.6)} />
    <path d={RING} {...line(1.7, STEEL)} />
  </>
);
/** The rim that hides the feet of the bars in front. */
const Rim = () => (
  <>
    <path d={rimSheet.arc(0, 0, WIDE - 0.4, 180, 360)} {...line(4.2)} />
    <path d={rimSheet.arc(0, 0, WIDE - 0.4, 180, 360)} {...line(1.8, RED_D)} />
    <path d={rimSheet.arc(0, 0, WIDE - 0.4, 0, 180)} {...line(4.6)} />
    <path d={rimSheet.arc(0, 0, WIDE - 0.4, 0, 180)} {...line(2.2, "#F0474A")} />
    <path d={rimSheet.arc(0, 0, WIDE - 0.4, 112, 150)} {...line(1, "#FFB0A8")} />
  </>
);

/* ---------------------------------------------------------------- the lid: half a ball that hangs with its rim on the bowl */
const [LID_X, LID_Y, LID_Z, DEEP] = [CX - WIDE - 5, 49, 3, 23];
const lidRadius = (out: number) => 34 * Math.sqrt(Math.max(0, 1 - (out / DEEP) ** 2));
/** A point on the dome: `turn` round its axis (0 = up, 90 = towards us), out = from its rim to its top. */
const lidSpot = (out: number, turn: number): Spot => { const r = lidRadius(out); return cam.at([LID_X - out, LID_Y + cos(rad(turn)) * r, LID_Z + sin(rad(turn)) * r]); };
const LID = trace(hull(range(30).flatMap((i) => range(120).map((k) => lidSpot((22.9 * i) / 29, k * 3)))));
const lidArc = (out: number, from: number, till: number) => trace(range(33).map((i) => lidSpot(out, from + ((till - from) * i) / 32)), true);
/** From which turn to which we see the dome at this place: beyond it the skin looks away from us. */
const lidView = (out: number): [number, number] => {
  const steep = (lidRadius(out + 0.05) - lidRadius(out - 0.05)) / 0.1;
  const [x, y, z] = [sin(rad(-16)) * cos(rad(30)), sin(rad(30)), cos(rad(-16)) * cos(rad(30))]; // towards the camera
  const open = (Math.acos(Math.max(-1, Math.min(1, (-steep * x) / Math.hypot(y, z)))) * 180) / PI;
  const middle = (Math.atan2(z, y) * 180) / PI;
  return [middle - open, middle + open];
};
/** Part of the dome from the turn `a` down to its outline. */
const lidPatch = (from: number, till: number, a: number) => {
  const outs = range(25).map((i) => from + ((till - from) * i) / 24);
  return trace([...outs.map((out) => lidSpot(out, Math.min(a, lidView(out)[1]))), ...[...outs].reverse().map((out) => lidSpot(out, lidView(out)[1]))]);
};
/** A sheet that touches the dome, for the parts that are screwed on it. */
const lidSheet = (out: number, turn: number) => {
  const steep = (lidRadius(out + 0.2) - lidRadius(out - 0.2)) / 0.4;
  const long = Math.hypot(1, steep);
  const [c, s] = [cos(rad(turn)), sin(rad(turn))];
  const r = lidRadius(out);
  return cam.sheet([LID_X - out, LID_Y + c * r, LID_Z + s * r], [0, -s, c], [-1 / long, (steep / long) * c, (steep / long) * s]);
};
const HANDLE = ([[21, 7], [29, 6], [29, -6], [21, -7]] as Spot[]).map(([out, y]) => cam.at([LID_X - out, LID_Y + y, LID_Z]));
const Lid = () => {
  const vent = lidSheet(13, 62);
  const dial = lidSheet(14, 104);
  return (
    <>
      <path d={trace(HANDLE, true)} {...line(6.2)} />
      <path d={LID} fill={INK} {...edge(5)} />
      <path d={LID} fill={RED} />
      <path d={lidPatch(2.4, 21, 122)} fill={RED_D} />
      <path d={lidArc(2.4, ...lidView(2.4))} {...line(1.2)} />
      <path d={lidArc(8.6, 8, 36)} {...line(2.6, "#FF9C98")} />
      <path d={lidArc(8.6, 43, 46)} {...line(2.6, "#FF9C98")} />
      {/* handle on the top of the dome, vent with four holes, thermometer */}
      <Rod d={trace(HANDLE, true)} w={3.6} fill={WOOD} shine="#F3CE97" />
      <Body d={vent.disc(0, 0, 5.6, 5.6, 48)} fill={STEEL} w={2.4} />
      {range(4).map((i) => <path key={i} d={vent.disc(3 * cos(rad(i * 90 + 45)), 3 * sin(rad(i * 90 + 45)), 1.1, 1.1, 32)} fill={INK} />)}
      <Body d={dial.disc(0, 0, 4.8, 4.8, 48)} fill={PAPER} w={2.4} />
      <path d={dial.arc(0, 0, 3.4, 200, 340)} {...line(1, RED)} />
      <path d={dial.line([[0, 0.6], [2, -2.2]])} {...line(1)} />
    </>
  );
};

/* ---------------------------------------------------------------- what lies on the grate */
const HALF = 15.4;
const STEP = 5.1 / HALF; // the marks have the distance of the bars
const bent = (at: Vec3, u: number): Vec3 => [at[0] + u * HALF, at[1], at[2] + 2.6 * (u * u - 0.4)];
/** Long round body along the x axis; `lo` and `hi` are shares of its radius on the screen, -1 = upper edge, 1 = lower edge. */
const tube = (at: Vec3, lo: number, hi: number, from = -1, till = 1) => {
  const row = (k: number) => range(33).map((i): Spot => {
    const u = from + ((till - from) * (1 - cos((i * PI) / 32))) / 2; // close together at the round ends
    const p = bent(at, u);
    const [x, y] = cam.at(p);
    const taper = Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(u) - 0.7) / 0.3) ** 2));
    return [x, y + k * FAT * cam.scaleAt(p) * taper];
  });
  return trace([...row(lo), ...row(hi).reverse()]);
};
const clampSin = (a: number) => sin(rad(Math.max(-90, Math.min(90, a))));
/** Part of the girth (0 = towards us) as shares on the screen, or nothing when it is on the far side. */
const girth = (middle: number, half: number): [number, number] | null => {
  const a = ((((middle + 180) % 360) + 360) % 360) - 180;
  const [lo, hi] = [clampSin(a - half), clampSin(a + half)];
  return hi - lo > 0.04 ? [lo, hi] : null;
};
const VIEW = -28; // the upper side of a sausage lies a little above its middle line
const Sausage = ({ at, turn, isDone }: { at: Vec3; turn: number; isDone: boolean }) => {
  const top: [number, number] | null = isDone ? [-1, 1] : girth(VIEW - turn, 84);
  const mark = girth(VIEW - turn, 52);
  const tall = 0.86 * FAT * cam.scaleAt(at);
  return (
    <>
      <path d={tube(at, -1, 1)} fill={INK} {...edge(3)} />
      <path d={tube(at, -1, 1)} fill="#F0C6A6" />
      {top && <path d={tube(at, top[0], top[1])} fill="#C06C33" />}
      <path d={tube(at, 0.42, 1)} fill="#5E2A14" opacity="0.28" />
      {mark && range(5).map((i) => (i - 2) * STEP).map((u) => { const [x, y] = cam.at(bent(at, u)); return <path key={u} d={`M${x - 1.1 * mark[0]} ${y + mark[0] * tall} L${x - 1.1 * mark[1]} ${y + mark[1] * tall}`} {...line(1.5, "#5E2A14")} />; })}
      <path d={tube(at, -0.6, -0.5, -0.7, 0.1)} {...line(0.5, "#FFE8D2")} opacity="0.8" />
    </>
  );
};
const Corn = () => {
  const o: Vec3 = [CX + 17.6, GRATE + 5, -12];
  const way: Vec3 = [0.5, 0, 0.87];
  const [from, till] = [-12, 15];
  const spot = (s: number, k: number): Spot => { const [x, y] = cam.at(add(o, way, s)); const r = 4.7 * cam.scaleAt(o) * Math.sqrt(Math.max(0, 1 - (Math.max(0, s - 6, -8 - s) / (s > 0 ? 9.6 : 5)) ** 2)); return [x + k * r * 0.93, y - k * r * 0.42]; };
  const rows = range(28).map((i) => from + ((till - from) * i) / 27);
  const part = (lo: number, hi: number) => trace([...rows.map((s) => spot(s, lo)), ...rows.map((s) => spot(s, hi)).reverse()]);
  const leaf = (k: number) => { const [a, b, c, d] = [spot(-13, 0), spot(-10, 1.7 * k), spot(-3, 1.5 * k), spot(-9, 0.2 * k)]; return `M${a[0]} ${a[1]} Q${b[0]} ${b[1]} ${c[0]} ${c[1]} Q${d[0]} ${d[1]} ${a[0]} ${a[1]} Z`; };
  return (
    <>
      <path d={trace([spot(-10, 0), spot(-17, 0)], true)} {...line(4.8)} />
      <path d={trace([spot(-10, 0), spot(-17, 0)], true)} {...line(2.3, "#B9D48A")} />
      <Body d={part(-1, 1)} fill="#E9A81E" w={3} />
      {/* kernels in straight rows along the cob; one group of them is roasted */}
      {[-0.74, -0.38, 0, 0.38, 0.74].map((k, row) => range(11).map((i) => { const s = -9.4 + i * 2.15; const [x, y] = spot(s, k); const isRoasted = row > 0 && row < 4 && (i === 3 || i === 4 || (i === 7 && row === 2) || (i === 8 && row === 2)); return <ellipse key={`${k}${i}`} cx={x} cy={y} rx="0.98" ry="0.9" fill={isRoasted ? "#B8742A" : row < 3 ? "#FFE07C" : "#FFD04A"} />; }))}
      {[-1, 1].map((k) => <Body key={k} d={leaf(k)} fill={k > 0 ? GREEN_D : GREEN} w={2.2} />)}
    </>
  );
};
const Slices = () => (
  <>
    {[[27, 9.6], [19, 17], [12, 25.4]].map(([u, v]) => {
      const on = (y: number) => cam.sheet([CX + u, GRATE + y, v], [1, 0, 0], [0, 0, 1]);
      const [low, high] = [on(1).disc(0, 0, 4.2, 4.2, 40), on(3).disc(0, 0, 4.2, 4.2, 40)];
      return (
        <g key={u}>
          <path d={`${low} ${high}`} fill={INK} {...edge(2.6)} />
          <path d={`${low} ${high}`} fill={GREEN_D} />
          <path d={on(3).disc(0, 0, 3.7, 3.7, 40)} fill="#DDEBB0" />
          {[-1.6, 1.6].map((x) => <path key={x} d={on(3).line([[x, -2.6], [x, 2.6]])} {...line(1.1, "#8A5A2A")} />)}
        </g>
      );
    })}
  </>
);

/* ---------------------------------------------------------------- the table */
const TABLE = 46;
const tableTop = cam.sheet([54, TABLE, 0], [1, 0, 0], [0, 0, 1]);
const Table = () => {
  const box = cam.box([31, TABLE - 4.6, -17], [77, TABLE, 26]);
  const leg = (x0: number, x1: number, z: number) => cam.path([[x0, TABLE - 4.6, z], [x1, 1, z]], true);
  return (
    <>
      <path d={floor.disc(55, 4, 21, 19, 56)} fill={INK} opacity="0.16" />
      {[-13, 22].map((z) => <g key={z}><Rod d={leg(71, 39, z)} w={3} fill={WOOD_D} shine={WOOD} /><Rod d={leg(38, 70, z)} w={3} fill="#C08A4C" shine="#EBC189" /></g>)}
      <Solid outer={4.2} inner={1.4} sides={[{ d: box.left, fill: "#D08E4E" }, { d: box.front, fill: WOOD_D }, { d: box.top, fill: "#EBC189" }]} />
      {[-8.4, 0.2, 8.8, 17.4].map((v) => <path key={v} d={tableTop.line([[-22, v], [22, v]])} {...line(1.1, "#B98650")} />)}
      <path d={tableTop.disc(-7, -1.6, 13.6, 11, 64)} fill={INK} opacity="0.18" />
      <Body d={tableTop.disc(-8, -3, 13.6, 11, 64)} fill={PAPER} w={3} />
      <path d={tableTop.disc(-8, -3, 10.4, 8.2, 64)} {...line(1, "#BFC8D6")} />
    </>
  );
};
const cup = cam.turned([[0, 4.2], [0.6, 4.6], [8, 5]], 70.6, -6, TABLE);
const CUP_WORD = cup.spot(3, 88);
const Mustard = () => (
  <>
    <path d={tableTop.disc(17.4, -6, 5.4, 4.6, 40)} fill={INK} opacity="0.2" />
    <Body d={cup.outline} fill={BLUE} w={2.8} />
    <path d={cup.skin(-10, 40, 0.4, 7.8)} fill={BLUE_D} />
    <path d={cup.ring(8)} fill={PAPER} {...edge(1.3)} />
    <path d={cup.ring(8, 0.76)} fill={YELLOW} />
    <Rod d={trace([cam.at([70.6, TABLE + 8, -7]), cam.at([75, TABLE + 18, -9])], true)} w={1.4} fill={WOOD} shine="#F3CE97" />
    <g transform={`translate(${CUP_WORD[0]} ${CUP_WORD[1] + 1.4})`}><Words size={4.6} fill={PAPER} spacing={0.1}>Senf</Words></g>
  </>
);
/** The cut roll: its far half stands behind the sausage, its near half before it. */
const Roll = ({ part }: { part: "far" | "near" }) => {
  const isFar = part === "far";
  const [x, y] = cam.at([46, TABLE + 4, isFar ? -6.4 : 0.6]);
  return (
    <g transform={`translate(${x} ${y}) rotate(-3)`}>
      <Body d={isFar ? "M-13 3 C-14 -4 -8 -7.4 0 -7.4 C8 -7.4 14 -4 13 3 C9 6 -9 6 -13 3 Z" : "M-13 -1.4 C-9 1.4 9 1.4 13 -1.4 C14.4 4.4 8 7.4 0 7.4 C-8 7.4 -14.4 4.4 -13 -1.4 Z"} fill={isFar ? "#E2A252" : "#D28E3E"} />
      {isFar ? <path d="M-11 2 C-7 -1.4 7 -1.4 11 2 C7 4.6 -7 4.6 -11 2 Z" fill="#FBE6BC" /> : <path d="M-12 0.2 C-8 2.6 8 2.6 12 0.2" {...line(1.6, "#FBE6BC")} />}
      <path d={isFar ? "M-9 -3.4 C-6 -5.4 -2 -5.8 2 -5.6" : "M-9.4 3.6 C-6 5.4 0 5.6 4 5.2"} {...line(1.3, isFar ? "#F6CE8E" : "#B87430")} />
    </g>
  );
};

/* ---------------------------------------------------------------- tongs */
const LONG = 39;
/** One arm: it leaves the hinge, bows outwards and ends in a small scoop at the sausage. */
const Arm = ({ t, side }: { t: number; side: 1 | -1 }) => {
  const [tip, way, gap] = [tongsAt(t), tongsWay(t), gapAt(t)];
  const across: Vec3 = [0, -0.25 * (1 - soften(t, LAID - 28, LAID)), 1];
  const at = (s: number, out: number) => cam.at(add(add(tip, way, s), across, side * out));
  const bow = (s: number) => { const p = 1 - s / LONG; return at(s - 1.4, 1 + gap * p ** 0.7 + 1.6 * sin(p * PI)); };
  const d = trace(range(19).map((i) => bow((LONG * i) / 18)), true);
  const grip = trace(range(7).map((i) => bow(LONG * (0.6 + 0.05 * i))), true);
  const scoop = trace([at(-3, gap - 0.6), at(-1, gap + 1), at(3, gap + 0.9)], true);
  return (
    <>
      <path d={d} {...line(4.6)} />
      <path d={scoop} {...line(5.6)} />
      <path d={d} {...line(2.2, side > 0 ? STEEL : STEEL_D)} />
      <path d={scoop} {...line(3, side > 0 ? STEEL_L : STEEL)} />
      <path d={grip} {...line(5.2)} />
      <path d={grip} {...line(3, side > 0 ? BLUE : BLUE_D)} />
    </>
  );
};
const Hinge = ({ t }: { t: number }) => { const [x, y] = cam.at(add(tongsAt(t), tongsWay(t), LONG - 1.4)); return <circle cx={x} cy={y} r="2.7" fill={STEEL_L} {...edge(1.8)} />; };

/* ---------------------------------------------------------------- smoke and sparks */
const Smoke = ({ t, id }: { t: number; id: string }) => {
  const puff = 1 + 0.5 * lickAt(t);
  const steps = range(25).map((i) => i / 24);
  return (
    <>
      {[[-26, -12, 50], [-6, -4, 60], [8, -16, 44]].map(([u, v, high], k) => {
        const [x, y] = cam.at([CX + u, GRATE + 3, v]);
        const middle = (s: number) => x + sin(s * 4.6 - t / 13 + k * 2.1) * (0.6 + 6 * s) + s * (5 + 3 * sin(t / 37 + k));
        const wide = (s: number) => (1.5 + 4.6 * s) * puff * (0.85 + 0.15 * sin(t / 17 + k + s * 5));
        return (
          <g key={k}>
            <linearGradient id={`${id}${k}`} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y - high}>
              <stop offset="0" stopColor="#8E98A8" stopOpacity="0" />
              <stop offset="0.18" stopColor="#8E98A8" stopOpacity="0.5" />
              <stop offset="1" stopColor="#A9B2BF" stopOpacity="0" />
            </linearGradient>
            <path d={trace([...steps.map((s): Spot => [middle(s) - wide(s), y - s * high]), ...steps.map((s): Spot => [middle(s) + wide(s), y - s * high]).reverse()])} fill={`url(#${id}${k})`} />
          </g>
        );
      })}
    </>
  );
};
const Sparks = ({ t }: { t: number }) => (
  <>
    {range(6).map((k) => {
      const way = t / 74 + k / 6 + chance(k);
      const p = way - Math.floor(way);
      const [x, y] = cam.at([CX + (chance(k + 11) - 0.6) * 40, GRATE + 1 + p * 26, (chance(k + 23) - 0.5) * 30]);
      return <circle key={k} cx={x + sin(p * 6 + k) * 2.4} cy={y} r={0.85 * sin(p * PI)} fill={tint("#FFC24A", "#E2481C", p)} />;
    })}
  </>
);

export const BarbecueObject: Draw = ({ t }) => {
  const id = useId();
  const held = heldAt(t);
  const isAway = sausageAt(3, t).at[0] > 30; // the fourth sausage has left the grate
  const drip = dripAt(t);
  const [fx, fy] = cam.at([CX + 9, GRATE - 1, -1]);
  const draw = (k: number) => {
    const { at, turn } = sausageAt(k, t);
    return (
      <g key={k}>
        {held === k && <Arm t={t} side={-1} />}
        <Sausage at={at} turn={turn} isDone={k === 3} />
        {held === k && <Arm t={t} side={1} />}
        {held === k && <Hinge t={t} />}
      </g>
    );
  };
  return (
    <g opacity={ease(t, 0, 5)}>
      <Balcony />
      <Flowers t={t} />
      <Stand />
      <Bowl />
      <Fire t={t} id={`${id}bowl`} />
      <Grate />
      <Rim />
      <FrontLegs />
      <Lid />
      <Table />
      <Mustard />
      <Roll part="far" />
      {!isAway && <Roll part="near" />}
      {PLACES.map((place, k) => <path key={k} d={tube([place[0] + 0.8, GRATE + FAT * 0.6, place[2] + 0.8], -0.8, 0.9)} fill={INK} opacity={0.35 * soften(sausageAt(k, t).at[1], place[1] + 12, place[1]) * (isAway && k === 3 ? 0 : 1)} />)}
      <Corn />
      {drip > 0 && drip < 1 && <circle cx={fx + 1} cy={fy - 6 + 9 * drip * drip} r={1.4 * Math.min(1, 4 * drip, 5 * (1 - drip))} fill="#FFD75A" {...edge(0.8)} />}
      {[0, 1].map(draw)}
      {draw(2)}
      {lickAt(t) > 0.02 && <Flame x={fx} y={fy + 2} size={0.86 * lickAt(t)} lean={sin(t / 9) * 0.6} stretch={1 + 0.08 * sin(t / 4.6)} />}
      <Slices />
      <Sparks t={t} />
      <Smoke t={t} id={`${id}smoke`} />
      {draw(3)}
      {isAway && <Roll part="near" />}
      {held < 0 && <><Arm t={t} side={-1} /><Arm t={t} side={1} /><Hinge t={t} /></>}
    </g>
  );
};
