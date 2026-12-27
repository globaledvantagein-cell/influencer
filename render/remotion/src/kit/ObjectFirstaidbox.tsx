import { BANDAGE_FROM, BANDAGE_WAY, bandageAt, bandagePlace, barAt, beamAt, feetAt, fieldAt, lidAt, riseAt, sideAt, snapAt, unrollAt, windAt } from "./firstaidboxMotion";
import { Body, Rod, Solid, Words, edge, line } from "./homeDrawing";
import { type Spot, hull, look, trace } from "./homeSpace";
import { type Draw, BLUE, GREEN, INK, PAPER, RED, RED_D, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/** What every car in Germany must carry: first-aid case, warning triangle, vest; on the hard shoulder. Movement: firstaidboxMotion.ts. */
const cam = look({ yaw: 13, pitch: 23, distance: 620, zoom: 1.27, target: [0, 28, 0], place: [100, 114.5] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const BLUE_S = "#1554C0";
const BLUE_L = "#7DB0FF";
const SILVER = "#C5CEDA";

/* ---------------------------------------------------------------- road, crash barrier, marker post */
const [X0, X1, Z0, Z1] = [-62, 62, -52, 38];
const slab = cam.box([X0, -8, Z0], [X1, 0, Z1]);
const RAIL = -28; // z of the front of the barrier
const TOP = 68;
const Road = () => (
  <>
    <Solid outer={4.8} inner={1.5} sides={[{ d: slab.right, fill: "#3A424F" }, { d: slab.front, fill: "#4A5363" }, { d: slab.top, fill: "#717C8C" }]} />
    <path d={ground.rect(X0, Z0, X1, -18)} fill={GREEN} /><path d={slab.top} {...line(1.5)} />
    <path d={ground.line([[X0, -18], [X1, -18]])} {...line(1.3)} strokeLinecap="butt" />
    <path d={ground.rect(X0 + 1, -11.6, X1 - 1, -7.6)} fill={PAPER} />
    {[[-52, 6], [-55, 26], [-30, 34.6], [6, 4], [22, 35], [54, 6], [56, 26], [-8, 35], [44, 34.6]].map(([x, z], i) => <path key={i} d={ground.line([[x, z], [x + 2.4 + (i % 3), z]])} {...line(1, i % 2 ? "#8E99A9" : "#5C6675")} />)}
    {[-50, -9, 2, 20, 44].map((x, i) => { const [a, b] = cam.at([x, 0, -25 - (i % 2) * 4]); return <path key={x} d={`M${a - 1.7} ${b} L${a - 2.6} ${b - 2.8} M${a} ${b} L${a + 0.2} ${b - 4} M${a + 1.7} ${b} L${a + 2.8} ${b - 2.6}`} {...line(1.1, "#0F6A3B")} />; })}
  </>
);
const [MARKER, MARKER_Z] = [53.5, -42];
const Barrier = () => {
  const face = upright(RAIL);
  const bands: [number, number, string][] = [[TOP - 3, TOP, "#E3E9F1"], [TOP - 7, TOP - 3, "#B9C3D0"], [TOP - 11, TOP - 7, "#8C98A9"], [TOP - 15, TOP - 11, "#D3DBE5"], [TOP - 18, TOP - 15, "#A2AEBD"]];
  const marker = cam.box([MARKER - 4.4, 0, MARKER_Z - 3], [MARKER + 4.4, 88, MARKER_Z]);
  const post = upright(MARKER_Z);
  return (
    <>
      {/* marker post: white with a black slanting band and a reflector */}
      <Solid outer={3.8} inner={1.2} sides={[{ d: marker.front, fill: PAPER }]} />
      <path d={post.line([[MARKER - 4, 72], [MARKER + 4, 75], [MARKER + 4, 84.6], [MARKER - 4, 81.6]], false)} fill={INK} />
      <path d={post.round(MARKER - 1.7, 75.4, MARKER + 1.7, 81.4, 0.8)} fill="#FFF3C4" />
      {[-44, 8].map((x) => { const b = cam.box([x, 0, RAIL - 5], [x + 6, TOP - 3, RAIL - 1]); return <Solid key={x} outer={3.6} inner={1.2} sides={[{ d: b.front, fill: "#A2AEBD" }]} />; })}
      <path d={face.rect(X0, TOP - 18, X1, TOP)} fill={INK} {...edge(4.4)} />
      {bands.map(([a, b, fill]) => <path key={a} d={face.rect(X0, a, X1, b)} fill={fill} stroke={fill} strokeWidth="0.3" />)}
      {[-14, 36].map((x) => <path key={x} d={face.disc(x, TOP - 9, 1.7)} fill="#E3E9F1" {...edge(1)} />)}
    </>
  );
};

/* ---------------------------------------------------------------- vest */
const [NEON, NEON_D, NEON_L] = ["#DDF02B", "#B3C716", "#F4FF9A"];
const [FOLD, WIDE, DEEP] = [8, 21, 47];
const VEST_X = -33;
/** Right side of the vest from the fold outwards: neck, shoulder, arm hole, side seam. */
const RIGHT: Spot[] = [[FOLD, 1.4], [8.6, 0], [15.4, 0], [15, 5], [15.2, 10], [16.6, 14.4], [WIDE, 18], [WIDE, 28], [WIDE, 38], [WIDE, DEEP], [FOLD, DEEP]];
const MIDDLE: Spot[] = [[-FOLD, 1.4], [-6.4, 5.6], [-3.4, 11.4], [0, 16.6], [3.4, 11.4], [6.4, 5.6], [FOLD, 1.4], [FOLD, DEEP], [-FOLD, DEEP]];
const BANDS = [[20.4, 25.6], [31, 36.2]];
const VestAt = ({ t }: { t: number }) => {
  const long = 12 + (DEEP - 12) * unrollAt(t);
  const put = (side: number) => ([u, v]: Spot): Vec3 => {
    const down = Math.min(v, long);
    const a = (sideAt(t, side < 0 ? 0 : 1) * PI) / 180;
    const over = Math.abs(u) - FOLD;
    const across = side === 0 || over <= 0 ? u : side * (FOLD + over * cos(a));
    const out = side === 0 || over <= 0 ? 0 : over * sin(a);
    const wind = windAt(t, down / DEEP);
    return [VEST_X + across + wind * 0.8, TOP + 1.2 - down, RAIL + 2.4 + out + wind * 1.4 + (side === 0 ? 0 : 0.2)];
  };
  const part = (side: number, spots: Spot[]) => cam.path(spots.map((spot) => put(side)(spot)));
  const outlineOf = (side: number) => part(side, side === 0 ? MIDDLE : RIGHT.map(([u, v]): Spot => [u * side, v]));
  /** we see the inside of a side as long as its outer edge lies, on the picture, on the wrong side of its fold */
  const isFolded = (side: number) => side !== 0 && (cam.at(put(side)([side * WIDE, 30]))[0] - cam.at(put(side)([side * FOLD, 30]))[0]) * side < 0.4;
  const sides = [0, -1, 1];
  const zip = long > 18 && <path d={cam.path([16.2, (16.2 + long) / 2, long - 1].map((v) => put(0)([0, v])), true)} {...line(1.3)} />;
const isFront = (side: number) => side === 0 || !isFolded(side);
  /** a band as one shape across all parts that show their front */
  const across: [number, number][] = [...(isFront(-1) ? [[-1, -WIDE + 0.6], [-1, -FOLD]] : [[0, -FOLD]]), ...(isFront(1) ? [[1, FOLD], [1, WIDE - 0.6]] : [[0, FOLD - 0.6]])] as [number, number][];
  const row = (v: number) => across.map(([side, u]) => put(side)([u, v]));
  const bands = BANDS.filter(([top]) => long > top + 1).map(([top, low]) => ({ d: cam.path([...row(top), ...row(low).reverse()]), rims: [top, low].map((v) => cam.path(row(v), true)) }));
  const shine = bands.map(({ d }) => d).join(" ");
  const roll = 2.6 * (1 - unrollAt(t));
  return (
    <>
      <path d={sides.map(outlineOf).join(" ")} fill={INK} {...edge(4)} />
      {/* the front of the vest: cloth, bands in one piece, zip; a side that is still folded over it shows its plain inside on top */}
      {sides.filter(isFront).map((side) => {
        const seam = side === 0 ? [[-7.4, 6.4], [-4.2, 12.6], [0, 19.4], [4.2, 12.6], [7.4, 6.4]] : [[9.4 * side, 2.4], [8 * side, 5]];
        return (
          <g key={side}>
            <path d={outlineOf(side)} fill={NEON} stroke={NEON} strokeWidth="0.5" />
            {side === 1 && <path d={part(1, [[WIDE - 4, 18.4], [WIDE, 18.4], [WIDE, DEEP], [WIDE - 4, DEEP]])} fill={NEON_D} />}
            <path d={part(side, seam as Spot[]).replace(" Z", "")} {...line(0.9, NEON_D)} />
          </g>
        );
      })}
      {bands.map(({ d, rims }, i) => <g key={i}><path d={d} fill={SILVER} />{rims.map((rim) => <path key={rim} d={rim} {...line(0.9, "#77839A")} />)}</g>)}
      {[-1, 1].filter(isFront).map((side) => <path key={side} d={part(side, [[WIDE * side, 18], [WIDE * side, 32], [WIDE * side, DEEP]]).replace(" Z", "")} {...line(1.6)} />)}
      {zip}
      {[-1, 1].filter((side) => !isFront(side)).map((side) => <path key={side} d={outlineOf(side)} fill={NEON_D} {...edge(1.1)} />)}
      {roll > 0.15 && <Rod d={cam.path([put(0)([-FOLD, long]), put(0)([FOLD, long])], true)} w={roll * 1.6} fill={NEON} shine={NEON_L} o={1.6} />}
      <Beam t={t} id="vest" d={shine} />
      {beamAt(t).power > 0.01 && zip}
    </>
  );
};
/** Light of a passing car on reflecting bands: bright only inside `d`. */
const Beam = ({ t, id, d }: { t: number; id: string; d: string }) => {
  const { x, power } = beamAt(t);
  if (power < 0.01 || !d) return null;
  return (
    <>
      <Own.clipPath id={`beam-${id}`}><path d={d} /></Own.clipPath>
      <Own.g clipPath={`url(#beam-${id})`}><Own.ellipse cx={x} cy="100" rx="34" ry="110" fill="url(#beam)" opacity={power} /></Own.g>
    </>
  );
};

/* ---------------------------------------------------------------- warning triangle */
const [TX, TY, TZ, SIDE] = [30, 12, -8, 42];
const [CORNER_A, CORNER_B] = [TX - SIDE / 2, TX + SIDE / 2];
const Triangle = ({ t }: { t: number }) => {
  const open = feetAt(t) * 31 * (PI / 180);
  const [left, right] = [(barAt(t, 0) * PI) / 180, (barAt(t, 1) * PI) / 180];
  const low = (a: number) => 1 - soften((a * 180) / PI, 0, 14); // folded bars lie on top of the lower one, not inside it
  const barL = (z: number, k = 1): Vec3[] => [[CORNER_A, TY + 3.4 * low(left), z], [CORNER_A + cos(left) * SIDE * k, TY + 3.4 * low(left) + sin(left) * SIDE * k, z]];
  const barR = (z: number, k = 1): Vec3[] => [[CORNER_B, TY + 6.8 * low(right), z], [CORNER_B - cos(right) * SIDE * k, TY + 6.8 * low(right) + sin(right) * SIDE * k, z]];
  const bars = (z: number) => [cam.path([[CORNER_A, TY, z], [CORNER_B, TY, z]], true), cam.path(barL(z), true), cam.path(barR(z), true)].join(" ");
  const field = fieldAt(t);
  const high = SIDE * sin(PI / 3);
  /** a triangle inside the bars, `inset` units further in */
  const inner = (inset: number) => cam.path([[CORNER_A + inset * 1.732, TY + inset, TZ + 1], [CORNER_B - inset * 1.732, TY + inset, TZ + 1], [TX, TY + high - inset * 2, TZ + 1]]);
  const foot = (k: number): string => cam.path([[TX - 17 * cos(open), 1, TZ - 17 * k * sin(open)], [TX, 5, TZ], [TX + 17 * cos(open), 1, TZ + 17 * k * sin(open)]], true);
  return (
    <>
      <path d={ground.disc(TX + 2, TZ + 1, 24, 6 + 4 * feetAt(t), 44)} fill={INK} opacity="0.18" />
      <Rod d={foot(-1)} w={1.9} fill="#A9B4C4" o={1.2} /><Rod d={foot(1)} w={1.9} fill={SILVER} o={1.2} />
      <path d={cam.path([[TX, 3, TZ], [TX, TY, TZ]], true)} {...line(6)} /><path d={cam.path([[TX, 3.4, TZ + 1], [TX, TY, TZ + 1]], true)} {...line(3, "#4A5363")} />
      {/* the inner field opens together with the bars */}
      {field > 0.02 && <><path d={inner(4.6)} {...line(6.4 * field)} /><path d={inner(4.6)} {...line(4 * field, "#FF7A2E")} /></>}
      <path d={`${bars(TZ - 2)} ${bars(TZ)}`} {...line(9)} />
      <path d={bars(TZ - 2)} {...line(5.6, RED_D)} />
      <path d={bars(TZ)} {...line(5.6, RED)} />
      {barAt(t, 1) < 59 && <path d={bars(TZ)} {...line(0.9, RED_D)} />}
      {barAt(t, 1) >= 59 && <><path d={cam.path([barL(TZ, 0.1)[1], barL(TZ, 0.9)[1]], true)} {...line(1.3, "#FF9C95")} transform="translate(-0.7 -0.5)" /><path d={cam.path([[CORNER_A + 5, TY, TZ], [CORNER_B - 5, TY, TZ]], true)} {...line(1.3, "#FF9C95")} transform="translate(0 -0.9)" /></>}
    </>
  );
};
/** Light on the triangle: a clip cannot hold strokes, so the lit part is a ring between two triangles. */
const TriangleBeam = ({ t }: { t: number }) => {
  if (barAt(t, 1) < 59.9) return null;
  const high = SIDE * sin(PI / 3);
  const at = (inset: number) => cam.path([[CORNER_A + inset * 1.732, TY + inset, TZ], [CORNER_B - inset * 1.732, TY + inset, TZ], [TX, TY + high - inset * 2, TZ]]);
  const { x, power } = beamAt(t);
  return (
    <>
      <Own.clipPath id="beam-triangle"><path d={`${at(-1.7)} ${at(1.7)}`} clipRule="evenodd" /></Own.clipPath>
      <Own.g clipPath="url(#beam-triangle)"><Own.ellipse cx={x} cy="100" rx="26" ry="110" fill="url(#beam)" opacity={0.75 * power} /></Own.g>
    </>
  );
};

/* ---------------------------------------------------------------- case */
const [C0, C1, B0, B1] = [-46, -2, 3, 27];
const [LOW, LID] = [14, 5.4];
const WALL = 1.8;
const base = cam.box([C0, 0, B0], [C1, LOW, B1]);
const caseFront = upright(B1);
const [CROSS_FILL, CROSS] = ["#00935A", "M-1.4 -4.2 H1.4 V-1.4 H4.2 V1.4 H1.4 V4.2 H-1.4 V1.4 H-4.2 V-1.4 H-1.4 Z"];
type Pack = { x: number; z: number; wide: number; high: number; deep: number; fill: string; side: string; top: string; draw?: (sheet: ReturnType<typeof upright>) => React.ReactNode };
const paperLines = (x: number, tone: string) => (sheet: ReturnType<typeof upright>) => <><path d={sheet.rect(x + 0.4, 10.6, x + 9.2, 12.8)} fill={tone} /><path d={sheet.line([[x + 2, 15.4], [x + 7, 15.4]])} {...line(0.8, "#8D9BB0")} /></>;
const PACKS: Pack[] = [
  { x: -46, z: 6, wide: 13, high: 25, deep: 4, fill: "#F2B632", side: "#B87D14", top: "#FFE08A", draw: (sheet) => <><path d={sheet.draw("M-45 21 L-41.4 24 M-45 15 L-35 23.4 M-41 13 L-34 19")} {...line(1.2, "#FFE9A6")} /><path d={sheet.line([[-39.4, 9], [-39.4, 24.4]])} {...line(0.8, "#B87D14")} /></> },
  { x: -31, z: 6, wide: 12, high: 22.4, deep: 5, fill: "#E9F4FF", side: "#A9C2DE", top: PAPER, draw: (sheet) => <><path d={sheet.round(-29.4, 13.4, -20.6, 20, 1.4)} fill="#7FC1F2" {...edge(0.9)} /><path d={sheet.draw("M-28 15.6 H-22 M-28 17.8 H-22")} {...line(0.7, "#3C7FBE")} /></> },
  { x: -17, z: 6, wide: 11.6, high: 24, deep: 4.4, fill: PAPER, side: "#BFC9D6", top: "#F4F7FB", draw: (sheet) => <><path d={sheet.rect(-16.6, 18, -5.8, 21)} fill={CROSS_FILL} /><path d={sheet.line([[-14.6, 14.6], [-8, 14.6]])} {...line(0.8, "#8D9BB0")} /></> },
  { x: -45.6, z: 17, wide: 9.6, high: 17, deep: 7, fill: PAPER, side: "#BFC9D6", top: "#F4F7FB", draw: paperLines(-45.6, "#3C83F0") },
  { x: -34.4, z: 17, wide: 9.6, high: 18, deep: 7, fill: PAPER, side: "#BFC9D6", top: "#F4F7FB", draw: paperLines(-34.4, "#3C83F0") },
];
const SHIFT = 2.4;
const Contents = ({ t }: { t: number }) => {
  const down = -9 * (1 - riseAt(t));
  const spool = cam.turned([[0, 5.2], [9, 5.2]], -8.6, B0 + 15, 11 + down);
  return (
    <>
      {PACKS.map((pack) => {
        const { x, z, wide, high, deep, fill, side, top, draw } = pack;
        const b = cam.box([x + SHIFT, LOW - 4, z + B0 - 3], [x + wide + SHIFT, Math.max(LOW - 3, high + 4 + down), z + deep + B0 - 3]);
        return (
          <g key={x}>
            <Solid outer={2.8} inner={0.9} sides={[{ d: b.right, fill: side }, { d: b.top, fill: top }, { d: b.front, fill }]} />
            {draw?.(cam.sheet([SHIFT, 4 + down, z + deep + B0 - 3], [1, 0, 0], [0, 1, 0]))}
          </g>
        );
      })}
      {/* scissors, handles up */}
      <g transform={`translate(${cam.at([-19, 19 + down, B0 + 16]).map((v) => v.toFixed(2)).join(" ")}) rotate(8)`}>
        <path d="M0 9 V1 M0 1 L-2.6 -3 M0 1 L2.6 -3" {...line(3.6)} /><path d="M0 9 V1" {...line(1.5, SILVER)} />
        {[-3, 3].map((x) => <g key={x}><ellipse cx={x} cy="-5.4" rx="2.4" ry="3.2" transform={`rotate(${x * 5} ${x} -5.4)`} {...line(3.8)} /><ellipse cx={x} cy="-5.4" rx="2.4" ry="3.2" transform={`rotate(${x * 5} ${x} -5.4)`} {...line(1.7, "#FF7A2E")} /></g>)}
      </g>
      {/* plaster on its spool */}
      <Body d={spool.outline} fill="#F0C9A0" w={2.8} /><path d={spool.skin(0, 40)} fill="#CF9F72" /><path d={spool.ring(9, 0.96)} fill={PAPER} {...edge(0.9)} /><path d={spool.ring(9, 0.46)} fill="#4A5363" {...edge(0.9)} />
    </>
  );
};
const Case = ({ t }: { t: number }) => {
  const a = (lidAt(t) * PI) / 180;
  /** a point of the lid: across, from the hinge forward, height above its lower edge */
  const lid = (x: number, d: number, h: number): Vec3 => [x, LOW + d * sin(a) + h * cos(a), B0 + d * cos(a) - h * sin(a)];
  const D = B1 - B0;
  const quads: [string, Vec3[]][] = [
    ["#2B6BE0", [lid(C0, 0, LID), lid(C1, 0, LID), lid(C1, D, LID), lid(C0, D, LID)]],
    [BLUE_S, [lid(C1, 0, 0), lid(C1, D, 0), lid(C1, D, LID), lid(C1, 0, LID)]],
    [BLUE, [lid(C0, D, 0), lid(C0, D, LID), lid(C1, D, LID), lid(C1, D, 0)]],
    [BLUE_S, [lid(C0, 0, 0), lid(C0, 0, LID), lid(C0, D, LID), lid(C0, D, 0)]],
  ];
  const isSeen = (spots: Vec3[]) => { const [p, q, r] = spots.map(cam.at); return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; };
  const body = trace(hull([C0, C1].flatMap((x) => [0, D].flatMap((d) => [0, LID].map((h) => cam.at(lid(x, d, h)))))));
  const within = (x: number, d: number, h = 0) => lid(x, d, h);
  const isInside = isSeen([lid(C0, D, 0), lid(C1, D, 0), lid(C1, 0, 0)]);
  const cover = cam.sheet(lid((C0 + C1) / 2, D / 2, LID), [1, 0, 0], [0, sin(a), cos(a)]);
  const inner = cam.sheet(lid((C0 + C1) / 2, D / 2, 0), [1, 0, 0], [0, -sin(a), -cos(a)]);
  const shutLid = (
    <>
      <path d={body} fill={INK} {...edge(4.4)} />
      {quads.map(([fill, spots], i) => isSeen(spots) && !(isInside && fill !== BLUE) && <path key={i} d={cam.path(spots)} fill={fill} {...edge(1.3)} />)}
      {isSeen(quads[0][1]) && <><path d={cover.round(-7.4, -7.4, 7.4, 7.4, 2)} fill={CROSS_FILL} {...edge(1)} /><g transform={cover.lay(0, 0)}><path d={CROSS} transform="scale(1.25)" fill={PAPER} /></g>{[-15, 15].map((x) => <path key={x} d={cover.line([[x, -9], [x, 9]])} {...line(1.2, BLUE_S)} />)}</>}
      {isInside && (
        <>
          <path d={cam.path([within(C0, 0), within(C1, 0), within(C1, D), within(C0, D)])} fill={BLUE} {...edge(1.3)} />
          <path d={cam.path([within(C0 + 2.4, 2.4), within(C1 - 2.4, 2.4), within(C1 - 2.4, D - 2.4), within(C0 + 2.4, D - 2.4)])} fill="#0F3F92" {...edge(1)} />
          {/* leaflet behind a net */}
          <path d={inner.rect(-14, -10, 3, 9)} fill={PAPER} {...edge(1)} /><path d={inner.rect(-14, -10, 3, -4.6)} fill={CROSS_FILL} {...edge(1)} />
          <path d={inner.draw("M-11 -1.6 H0 M-11 1.4 H-1.6")} {...line(0.9, "#8D9BB0")} />
          <path d={inner.rect(6.4, -8, 16.4, 9)} fill="#CDE6FA" {...edge(1)} /><path d={inner.draw("M8.6 -4 H14.2 M8.6 -1.4 H14.2")} {...line(0.8, "#6FA3CF")} />
          <path d={inner.line([[-19.6, 4], [19.6, 4]])} {...line(2.8)} /><path d={inner.line([[-19.6, 4], [19.6, 4]])} {...line(1.2, "#FF7A2E")} />
        </>
      )}
    </>
  );
  const isOpen = lidAt(t) > 60;
  const frontOf = (
    <>
      <Solid outer={4.4} inner={1.3} sides={[{ d: base.right, fill: BLUE_S }, { d: base.front, fill: BLUE }]} />
      <path d={caseFront.line([[C0 + 2.6, LOW - 1.8], [C1 - 2.6, LOW - 1.8]])} {...line(1, BLUE_L)} />
      <g transform={cam.sheet([(C0 + C1) / 2, 1.9, B1], [1, 0, 0], [0, -1, 0]).lay(0, 0)}><Words size={5.1} fill={PAPER} spacing={0.2}>VERBANDKASTEN</Words></g>
    </>
  );
  return (
    <>
      <path d={ground.rect(C0 - 1, B0 + 2, C1 + 7, B1 + 3.6)} fill={INK} opacity="0.2" />
      {isOpen && shutLid}
      {/* rim and hollow of the lower part, then the packs, then its front over them */}
      <path d={base.top} fill={INK} {...edge(4.4)} /><path d={base.top} fill={BLUE_L} {...edge(1.2)} />
      <path d={cam.path([[C0 + WALL, LOW, B0 + WALL], [C1 - WALL, LOW, B0 + WALL], [C1 - WALL, LOW, B1 - WALL], [C0 + WALL, LOW, B1 - WALL]])} fill="#0B2E6B" {...edge(1)} />
      <Contents t={t} />
      <path d={cam.path([[C0, LOW, B1 - WALL], [C1, LOW, B1 - WALL], [C1, LOW, B1], [C0, LOW, B1]])} fill={BLUE_L} {...edge(1)} />
      <path d={cam.path([[C1 - WALL, LOW, B0], [C1, LOW, B0], [C1, LOW, B1], [C1 - WALL, LOW, B1 - WALL]])} fill={BLUE_L} {...edge(1)} />
      {frontOf}
      {!isOpen && shutLid}
      {[C0 + 13, C1 - 13].map((x, i) => {
        const b = (snapAt(t, i) * PI) / 180;
        const at = (u: number, v: number): Vec3 => [x + u, LOW - 1.4 + v * cos(b), B1 + 0.6 + v * sin(b)];
        const d = cam.path([at(-3, 0), at(-3, 3.6), at(3, 3.6), at(3, 0)]);
        return <g key={x}><path d={d} fill="#FFFFFF" {...edge(1.8)} /></g>;
      })}
    </>
  );
};

/* ---------------------------------------------------------------- bandage that rolls out */
const Bandage = ({ t }: { t: number }) => {
  if (t < 60) return null;
  const run = bandageAt(t);
  const place = bandagePlace(t);
  const r = 6 - 1.7 * run;
  const x = run > 0 ? BANDAGE_FROM + BANDAGE_WAY * run : place[0];
  const y = run > 0 ? r + 0.3 : place[1];
  const z = place[2];
  const half = 5;
  const [far, near] = [z - half, z + half];
  const circle = (depth: number, k = 1) => range(40).map((i) => cam.at([x + r * k * cos((i / 40) * 2 * PI), y + r * k * sin((i / 40) * 2 * PI), depth]));
  const turn = -(run * BANDAGE_WAY) / 5.2 - (t < 90 ? 0 : 0);
  const spiral = range(56).map((i): Spot => { const w = turn + i * 0.3; const k = 0.18 + (0.62 * i) / 55; return cam.at([x + r * k * cos(w), y + r * k * sin(w), near]); });
  const from = BANDAGE_FROM - 3;
  return (
    <>
      <path d={ground.disc(x + 2, z + 1, 9, 6, 36)} fill={INK} opacity={0.2 * soften(t, 76, 90)} />
      {run > 0.01 && (
        <>
          <path d={cam.path([[from, 0.4, far], [x, 0.4, far], [x, 0.4, near], [from, 0.4, near]])} fill={PAPER} {...edge(2.2)} />
          {range(9).map((i) => from + 3 + i * 4.6).filter((u) => u < x - 5).map((u) => <path key={u} d={cam.path([[u, 0.4, far + 1.4], [u, 0.4, near - 1.4]], true)} {...line(0.8, "#C3D0E0")} />)}
        </>
      )}
      <path d={trace(hull([...circle(far), ...circle(near)]))} fill={INK} {...edge(3.2)} />
      <path d={trace(hull([...circle(far), ...circle(near)]))} fill="#DCE5F0" />
      <path d={trace(circle(near))} fill={PAPER} {...edge(1)} />
      <path d={trace(spiral, true)} {...line(0.9, "#8D9BB0")} />
      <path d={trace(circle(near, 0.14))} fill={INK} />
    </>
  );
};

export const FirstaidboxObject: Draw = ({ t }) => (
  <g opacity={ease(t, 0, 4)}>
    <Own.radialGradient id="beam"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.4" stopColor="#FFFDE8" stopOpacity="0.85" /><stop offset="1" stopColor="#FFF6C0" stopOpacity="0" /></Own.radialGradient>
    <Road />
    <Barrier />
    <Beam t={t} id="marker" d={upright(MARKER_Z).round(MARKER - 1.7, 75.4, MARKER + 1.7, 81.4, 0.8)} />
    <VestAt t={t} />
    <Triangle t={t} />
    <TriangleBeam t={t} />
    <Case t={t} />
    <Bandage t={t} />
  </g>
);
