import { useId } from "react";
import { Solid, edge, line } from "./homeDrawing";
import { type Put, discSpots, plateFor } from "./homePlate";
import { type Profile, type Spot, look, roundedPoints, softened } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { BLADE, BOX, FACE, LAMP, SOCKET, adapterAt, cableAt, light, outletAt, plugAt } from "./powersocketMotion";
import { soften, tint } from "./softSteps";

/**
 * German wall socket (Schuko): a round recess in a square frame, two round holes side by side, earth clips above and below. A foreign plug with
 * flat blades does not fit, the adapter goes between, and the lamp grows bright. Real measures: frame 80 mm, recess 39 mm across (drawn less
 * deep than its 17.5 mm, so that both holes are seen), holes 19 mm apart, pins 4.8 mm across and 19 mm long; one millimetre is one unit. Movement and cable are in powersocketMotion.ts.
 */
const STEEL = "#B9C2CF";
const STEEL_L = "#E6EBF1";
const STEEL_D = "#7C8797";
const WOOD = "#C98B52";
const WOOD_D = "#A66D3B";
const WOOD_DD = "#8A5A30";
const BRICK = "#C8664A";

const cam = look({ yaw: -35, pitch: 13, distance: 640, zoom: 0.96, target: [0, 70, 20], place: [98, 92] });
const Plate = plateFor(cam);
const { sin } = Math;
const [L, R, T, BACK, FRONT] = [-80, 76, 146, -14, 64];
const wall = cam.sheet([0, 0, 0], [1, 0, 0], [0, -1, 0]);
const floor = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const [RECESS, GROUND] = [19.5, -8];
const PIN = 9.5; // half the distance of the two pins

/* ---------------------------------------------------------------- room */
const Room = ({ lit }: { lit: number }) => {
  const [w, f] = [cam.box([L, 0, BACK], [R, T, 0]), cam.box([L, -7, BACK], [R, 0, FRONT])];
  const side = cam.sheet([L, T, BACK], [0, 0, 1], [0, -1, 0]);
  return (
    <>
      <path d={[f.left, f.front, f.top, w.left, w.front, w.top].join(" ")} fill={INK} {...edge(5)} />
      <path d={f.left} fill={WOOD_DD} {...edge(1.4)} />
      <path d={f.front} fill={WOOD_D} {...edge(1.4)} />
      <path d={f.top} fill={tint("#B57C48", WOOD, lit)} {...edge(1.4)} />
      {/* boards of the floor with their joints */}
      {[18, 33, 48].map((z) => <path key={z} d={floor.line([[L + 1.5, z], [R - 1.5, z]])} {...line(1.2, WOOD_DD)} />)}
      {[[-30, 3, 18], [34, 18, 33], [-52, 33, 48], [8, 48, 64], [60, 48, 64]].map(([x, z0, z1]) => <path key={x} d={floor.line([[x, z0 + 0.8], [x, z1 - 1.4]])} {...line(1.2, WOOD_DD)} />)}
      {[[-66, 26, 22], [-8, 41, 26], [30, 56, 18], [-44, 57, 20], [44, 26, 16]].map(([x, z, long]) => <path key={`${x}-${z}`} d={floor.draw(`M${x} ${z} C${x + long * 0.3} ${z - 1.4} ${x + long * 0.6} ${z + 1.2} ${x + long} ${z - 0.4}`)} {...line(0.9, WOOD_D)} />)}
      {/* the wall in section: plaster, bricks; its front */}
      <path d={w.left} fill="#F2D3C2" {...edge(1.4)} />
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={side.rect(k % 2 ? 1.6 : 1.6, 3 + k * 12, k % 2 ? 10 : 10, 12.6 + k * 12)} fill={BRICK} />)}
      {[3, 7, 11].map((k) => <path key={k} d={side.line([[5.8, 3.4 + k * 12], [5.8, 12.2 + k * 12]])} {...line(1.4, "#F2D3C2")} strokeLinecap="butt" />)}
      <path d={w.top} fill="#F6E3D8" {...edge(1.4)} />
      <path d={w.front} fill={tint("#9DBBCB", "#C6DAD9", lit)} {...edge(1.4)} />
      {Array.from({ length: 34 }, (_, i) => { const [u, v] = [L + 5 + ((i * 53.7) % 146), -(20 + ((i * 31.3) % 120))]; return <path key={i} d={wall.line([[u, v], [u + 1.6, v - 0.5]])} {...line(0.9, i % 2 ? "#8CADBF" : "#DCE9EC")} opacity="0.7" />; })}
      <path d={wall.line([[L + 2.4, -T + 3], [L + 2.4, -17]])} {...line(1.2, "#DCE9EC")} />
    </>
  );
};

/** The skirting stands in front of the lit wall and takes its warm light. */
const Skirting = ({ lit }: { lit: number }) => {
  const s = cam.box([L, 0, 0], [R, 13, 3.4]);
  return (
    <>
      <Solid outer={3} inner={1.2} sides={[{ d: s.left, fill: PAPER }, { d: s.top, fill: tint(PAPER, "#FFF1C9", lit) }, { d: s.front, fill: tint(PAPER_D, "#F1E3BC", lit) }]} />
      <path d={cam.path([[L + 3, 10, 3.4], [R - 3, 10, 3.4]], true)} {...line(1, tint(STEEL, "#CDBB8C", lit))} />
    </>
  );
};

/* ---------------------------------------------------------------- the socket */
const atSocket: Put = (u, v, w) => [SOCKET[0] + u, SOCKET[1] - v, w];
const sheetAt = (w: number) => cam.sheet(atSocket(0, 0, w), [1, 0, 0], [0, -1, 0]);
const [front, ground] = [sheetAt(FACE), sheetAt(GROUND)];
const MOUTH = front.disc(0, 0, RECESS, RECESS, 64); // opening of the recess
const paleSide = (_: number, v: number) => (v < -0.5 ? PAPER : PAPER_D);
/** An earth clip: a springy tongue of metal that bends out of the wall of the recess, bright at its bend. */
const Clip = ({ side }: { side: -1 | 1 }) => {
  const [root, bend, low] = [-1, 1.5, GROUND + 1].map((w) => sheetAt(w));
  return (
    <>
      <path d={low.rect(-3.6, 20 * side, 3.6, 15.6 * side)} fill={STEEL_D} {...edge(1.1)} />
      <path d={[bend.on(-3.6, 15 * side), bend.on(3.6, 15 * side), root.on(3.6, 21 * side), root.on(-3.6, 21 * side)].map((p, i) => `${i ? "L" : "M"}${p}`).join(" ") + " Z"} fill={STEEL} {...edge(1.3)} />
      <path d={bend.line([[-2.4, 16.4 * side], [2.4, 16.4 * side]])} {...line(1.1, PAPER)} />
    </>
  );
};
const Socket = ({ clip }: { clip: string }) => (
  <>
    <path d={wall.round(SOCKET[0] - 36, -SOCKET[1] - 35, SOCKET[0] + 45, -SOCKET[1] + 46, 6)} fill={INK} opacity="0.2" />
    <Plate put={atSocket} outline={roundedPoints(-40, -40, 40, 40, 5)} thick={[0, FACE]} fill="#F4F6FA" side={PAPER_D} sideTone={paleSide} outer={4.4} inner={1.3} />
    <path d={front.line([[-36.6, 32], [-36.6, -36.6], [32, -36.6]])} {...line(1.5, PAPER)} />
    <path d={front.line([[-32, 36.8], [36.8, 36.8], [36.8, -32]])} {...line(1.4, "#C8D0DE")} />
    {/* seam of the middle piece */}
    <path d={front.round(-27.4, -27.4, 27.4, 27.4, 4)} fill="#EDF0F6" {...edge(1.3)} />
    <path d={front.line([[-25, 21], [-25, -25], [21, -25]])} {...line(1.1, PAPER)} />
    <path d={MOUTH} fill="#D3DAE6" {...edge(3)} />
    <clipPath id={clip}><path d={MOUTH} /></clipPath>
    <g clipPath={`url(#${clip})`}>
      <path d={ground.disc(0, 0, RECESS, RECESS, 64)} fill="#E9EDF4" {...edge(1.3)} />
      {/* the frame throws its shade from the upper left into the recess */}
      <path d={`${ground.disc(0, 0, RECESS - 0.6, RECESS - 0.6, 64)} ${ground.disc(5, 5.4, RECESS - 0.6, RECESS - 0.6, 64)}`} fillRule="evenodd" fill={INK} opacity="0.13" />
      {/* guide rib on the side we look at */}
      <path d={cam.path([[4.6, -2.4], [4.6, 2.4], [GROUND, 2.4], [GROUND, -2.4]].map(([w, v]) => atSocket(18.6, v, w)))} fill={PAPER} {...edge(1.1)} />
      {[-PIN, PIN].map((u) => (
        <g key={u}>
          <path d={ground.disc(u, 0, 4.4)} fill={PAPER_D} {...edge(0.9)} />
          <path d={ground.disc(u, 0, 3)} fill={INK} />
        </g>
      ))}
      <path d={ground.disc(0, 0, 3)} fill={STEEL} {...edge(1.1)} />
      <path d={ground.line([[-1.8, 1.4], [1.8, -1.4]])} {...line(1.1)} />
      <Clip side={-1} />
      <Clip side={1} />
    </g>
    <path d={MOUTH} {...line(2)} />
  </>
);

/* ---------------------------------------------------------------- adapter: a round German side, slots in its front */
const [STUB_BACK, PIN_BACK] = [-BOX - 12.6, -BOX - 12.6 - 18];
const STUB: Spot[] = discSpots(0, 0, 19, 19, 64);
const roundTone = (light: string, middle: string, dark: string) => (u: number, v: number) => (v < -0.6 || (u > 0 && v < 0) ? light : v > 0.86 ? dark : middle);
const steelTone = roundTone(STEEL_L, STEEL, STEEL_D);
const stubTone = roundTone(YELLOW_L, YELLOW, YELLOW_D);
/** Pins and round body between two depths; what is behind the frame is drawn a second time inside the opening only. */
const Stub = ({ put, from }: { put: Put; from: number }) => (
  <>
    {from < STUB_BACK && [PIN, -PIN].map((u) => <Plate key={u} put={put} outline={discSpots(u, 0, 2.6, 2.6, 24)} thick={[Math.max(from, PIN_BACK), STUB_BACK]} fill={STEEL} side={STEEL_D} sideTone={steelTone} outer={2.4} inner={0.8} />)}
    {from < -BOX && (
      <>
        <Plate put={put} outline={STUB} thick={[Math.max(from, STUB_BACK), -BOX]} fill={YELLOW} side={YELLOW_D} sideTone={stubTone} outer={2.8} inner={0.9} />
        {/* earth strip on top, notch at the side */}
        <path d={cam.path(([[-3, -19, from], [3, -19, from], [3, -19, -BOX - 1], [-3, -19, -BOX - 1]] as Vec3[]).map(([u, v, w]) => put(u, v, Math.max(w, STUB_BACK + 1))))} fill={STEEL_L} {...edge(0.8)} />
        <path d={cam.path(([[-18.8, -3, from], [-18.8, 3, from], [-18.8, 3, -BOX - 1], [-18.8, -3, -BOX - 1]] as Vec3[]).map(([u, v, w]) => put(u, v, Math.max(w, STUB_BACK + 1))))} fill={YELLOW_D} {...edge(0.8)} />
      </>
    )}
  </>
);
const HULL = roundedPoints(-21.5, -21.5, 21.5, 21.5, 7, 10);
const SLOT = 6; // half the distance of the flat blades
const Adapter = ({ at, clip }: { at: Vec3; clip: string }) => {
  const put: Put = (u, v, w) => [at[0] + u, at[1] - v, at[2] + w];
  const face = cam.sheet(put(0, 0, 0), [1, 0, 0], [0, -1, 0]);
  const opening = FACE - at[2]; // where the front of the frame is on the adapter
  const seam = HULL.filter(([u, v]) => (u < -14 && v < 15) || (v < -14 && u < 15)).sort((a, b) => a[0] - a[1] - (b[0] - b[1])); // from the lower left over the corner to the upper right
  return (
    <>
      {PIN_BACK < opening && <g clipPath={`url(#${clip})`}><Stub put={put} from={PIN_BACK} /></g>}
      <Stub put={put} from={Math.max(PIN_BACK, opening)} />
      <Plate put={put} outline={HULL} thick={[-BOX, 0]} fill="#F7BC32" side={YELLOW} sideTone={roundTone(YELLOW_L, "#FFCF52", YELLOW_D)} outer={5} inner={1.6} />
      <path d={cam.path(seam.map(([u, v]) => put(u, v, -BOX * 0.62)), true)} {...line(1.1, YELLOW_D)} />
      <path d={face.round(-18.4, -18.4, 18.4, 18.4, 5)} {...line(1.1, YELLOW_L)} />
      <path d={face.disc(0, 0, 15, 15, 64)} fill="#EDAF22" {...edge(1.3)} />
      <path d={face.arc(0, 0, 13, 170, 260)} {...line(1.1, YELLOW_L)} />
      {[-SLOT, SLOT].map((u) => <path key={u} d={face.rect(u - 1.7, -5, u + 1.7, 5)} fill={INK} />)}
      {[-SLOT, SLOT].map((u) => <path key={u} d={face.line([[u + 1.1, -4], [u + 1.1, 4]])} {...line(0.7, "#6E5312")} />)}
      <path d={face.disc(0, 9, 2.4)} fill={INK} />
      <path d={face.disc(0, -10, 1.5)} fill={STEEL} {...edge(0.9)} />
    </>
  );
};

/* ---------------------------------------------------------------- the foreign plug: two flat blades */
const plugTone = roundTone(BLUE_L, "#3F82F2", BLUE_D);
const Plug = ({ at, stop, clip }: { at: Vec3; stop: number; clip: string }) => {
  const put: Put = (u, v, w) => [at[0] + u, at[1] - v, at[2] + w];
  const narrower = (from: number, till: number, k0: number, k1: number): Put => (u, v, w) => { const k = k0 + ((k1 - k0) * (w - from)) / (till - from); return put(u * k, v * k, w); };
  const blades = (from: number) => [SLOT, -SLOT].map((u) => (
    <g key={u}>
      <Plate put={put} outline={[[u - 0.9, -4], [u + 0.9, -4], [u + 0.9, 4], [u - 0.9, 4]]} thick={[from, 0.5]} fill={STEEL} side={STEEL} sideTone={(_, v) => (v < -0.5 ? STEEL_L : STEEL)} outer={2.8} inner={0.8} />
      {from < -12 && <path d={cam.path(discSpots(-11.4, 0, 1.4, 1.6, 24).map(([w, v]) => put(u - 0.9, v, w)))} fill={INK} />}
    </g>
  ));
  const behind = stop - at[2]; // front of the frame or of the adapter
  const isIn = -BLADE < behind;
  const [body, relief] = [roundedPoints(-13.6, -11, 13.6, 11, 6, 9), discSpots(0, 0, 4.6, 4.6)];
  const end = cam.sheet(put(0, 0, 18), [1, 0, 0], [0, -1, 0]);
  return (
    <>
      {isIn && stop === FACE && <g clipPath={`url(#${clip})`}>{blades(-BLADE)}</g>}
      {behind < 0 && blades(Math.max(-BLADE, behind))}
      <Plate put={put} outline={body} thick={[0, 18]} fill={BLUE} side={BLUE} sideTone={plugTone} outer={4.6} inner={1.4} />
      {/* ribs for the fingers on the side and on top */}
      {[5, 8.4, 11.8].map((w) => <path key={w} d={cam.path([put(-13.6, 3.4, w), put(-13.6, -3.4, w)], true)} {...line(1.1, BLUE_D)} />)}
      {[5, 8.4, 11.8].map((w) => <path key={w} d={cam.path([put(-6, -11, w), put(6, -11, w)], true)} {...line(1.1, BLUE)} />)}
      <path d={end.round(-11.6, -9, 11.6, 9, 4.6)} {...line(1, BLUE_L)} />
      <Plate put={narrower(18, 25, 0.72, 0.4)} outline={body} thick={[18, 25]} fill={BLUE} side={BLUE_D} sideTone={plugTone} outer={3} inner={1.1} />
      {[25, 28.4].map((w, i) => <Plate key={w} put={put} outline={relief.map(([u, v]): Spot => [u * (1 - i * 0.16), v * (1 - i * 0.16)])} thick={[w, w + 2.4]} fill={BLUE_D} side={BLUE_D} sideTone={plugTone} outer={2.6} inner={0.9} />)}
    </>
  );
};
const Cable = ({ points }: { points: Vec3[] }) => {
  // a curve through the points of the chain
  const spots = points.map(cam.at);
  const curve = (list: Spot[]) => `M${list[0]} ${list.slice(1, -1).map((p, i) => { const q = list[i + 2]; return `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${((p[0] + q[0]) / 2).toFixed(2)} ${((p[1] + q[1]) / 2).toFixed(2)}`; }).join(" ")} L${list[list.length - 1]}`;
  const rope = (list: Spot[]) => (
    <>
      <path d={curve(list)} {...line(5.4)} strokeLinecap="butt" />
      <path d={curve(list)} {...line(3, BLUE_D)} />
      <path d={curve(list.map(([x, y]): Spot => [x - 0.5, y - 0.6]))} {...line(0.9, BLUE_L)} />
    </>
  );
  const lying = points.filter((p) => p[1] < 34).map(([x, y, z]): Spot => cam.at([Math.min(R - 3, x + y * 0.4), 0, Math.min(FRONT - 3, z + 0.5 + y * 0.1)]));
  return (
    <>
      {lying.length > 3 && <path d={curve(lying)} {...line(4)} opacity="0.2" />}
      {rope(spots.slice(0, 6))}
      {/* rubber bush in which it goes into the foot */}
      <path d={cam.path([outletAt(13.5), outletAt(20.5)], true)} {...line(8)} strokeLinecap="butt" />
      <path d={cam.path([outletAt(13.5), outletAt(19.7)], true)} {...line(5.4, RED_D)} strokeLinecap="butt" />
      {rope(spots.slice(3))}
    </>
  );
};

/* ---------------------------------------------------------------- the lamp */
const FOOT: Profile = [[0, 16], ...softened([[1.6, 16.4], [3.6, 15.4], [4.8, 11], [5.6, 4]]) as Profile];
const STEM: Profile = [[5, 3.4], [40, 3.4]];
const COLLAR: Profile = [[39, 6.4], [44, 7.6]];
const SHADE: Profile = softened([[43, 25], [45, 28.4], [53, 29.6], [63, 27], [72, 20.4], [77.6, 11], [79, 0.6]]);
const [foot, stem, collar, shade] = [FOOT, STEM, COLLAR, SHADE].map((profile) => cam.turned(profile, LAMP[0], LAMP[2]));
const Lamp = ({ lit, id }: { lit: number; id: string }) => {
  const [hx, hy] = cam.at([LAMP[0], 56, LAMP[2]]);
  return (
    <>
      <path d={floor.disc(LAMP[0] + 5, LAMP[2] + 2, 20, 14)} fill={INK} opacity="0.2" />
      <path d={foot.outline} fill={INK} {...edge(4.4)} />
      <path d={foot.outline} fill={RED} />
      <path d={foot.skin(-6, 54)} fill={RED_D} />
      <path d={foot.hoop(2.8, 60, 172, 0.94)} {...line(1.2, "#F58A8D")} />
      <path d={`${stem.outline} ${collar.outline}`} fill={INK} {...edge(4)} />
      <path d={stem.outline} fill={RED} />
      <path d={stem.skin(-6, 52)} fill={RED_D} />
      <path d={stem.down(132, 8, 36, 0.8)} {...line(1.1, "#F58A8D")} />
      <path d={collar.outline} fill={RED} />
      <path d={collar.skin(-6, 52)} fill={RED_D} />
      <path d={shade.outline} fill={INK} {...edge(5)} />
      <path d={shade.outline} fill={tint("#DDE2EA", "#FFD873", lit)} />
      <path d={shade.skin(-8, 50)} fill={tint("#B4BECC", "#F9BF45", lit)} />
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={hx - 3} cy={hy + 2} r="24">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.45" stopColor="#FFF6CF" stopOpacity="0.9" />
        <stop offset="1" stopColor="#FFE58F" stopOpacity="0" />
      </radialGradient>
      <path d={shade.outline} fill={`url(#${id})`} opacity={lit} />
      <path d={shade.down(142, 47, 70, 0.84)} {...line(2, PAPER)} />
    </>
  );
};
/** Dust that floats slowly in the light. */
const Motes = ({ t, lit }: { t: number; lit: number }) => (
  <>
    {Array.from({ length: 9 }, (_, i) => {
      const way = (t * 0.0032 + i * 0.37) % 1;
      const [x, y] = cam.at([4 + ((i * 29) % 34) + sin(t / 40 + i * 2) * 4, 66 + way * 66, 34 + ((i * 13) % 20)]);
      return <circle key={i} cx={x} cy={y} r={0.8 + (i % 3) * 0.3} fill="#FFF3C2" opacity={0.9 * lit * soften(way, 0, 0.25) * soften(way, 1, 0.7)} />;
    })}
  </>
);
/** Soft shadow of a thing on the floor and on the wall behind it, the clearer the nearer it is. */
const Shadow = ({ at, half, long }: { at: Vec3; half: number; long: number }) => {
  const [x, y, z] = at;
  const [high, away] = [y - half, z];
  return (
    <>
      <path d={floor.disc(x + 3 + high * 0.2, Math.min(FRONT - 14, Math.max(14, z + long / 2)), half * 1.1, 12)} fill={INK} opacity={0.24 * soften(high, 60, 0)} />
      <path d={wall.round(x - half + away * 0.4, -y - half + away * 0.4, x + half + away * 0.4, -y + half + away * 0.4, 8)} fill={INK} opacity={0.17 * soften(away, 46, 6) * soften(high, 20, 40)} />
    </>
  );
};

export const PowersocketObject: Draw = ({ t }) => {
  const id = useId();
  const [clip, onWall, onFloor] = [`${id}mouth`, `${id}wall`, `${id}floor`];
  const [plug, adapter, lit] = [plugAt(t), adapterAt(t), light(t)];
  const [wx, wy] = cam.at([LAMP[0] - 6, 62, 0]);
  const [fx, fy] = cam.at([LAMP[0], 0, LAMP[2]]);
  const isAdapterIn = adapter[2] < FACE + BOX + 1;
  const glow = (name: string, x: number, y: number, r: number) => (
    <radialGradient id={name} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r}>
      <stop offset="0" stopColor="#FFE49A" stopOpacity="0.95" />
      <stop offset="0.5" stopColor="#FFE49A" stopOpacity="0.5" />
      <stop offset="1" stopColor="#FFE49A" stopOpacity="0" />
    </radialGradient>
  );
  return (
    <g opacity={ease(t, 0, 5)}>
      {/* light round the shade: on the page behind the room; on the wall and the floor it is a glow of its own */}
      {[[26, 0.2], [17, 0.24], [9, 0.3]].map(([w, k]) => <path key={w} d={shade.outline} {...line(w, YELLOW_L)} opacity={k * lit} />)}
      <Room lit={lit} />
      {glow(onWall, wx, wy, 92)}
      {glow(onFloor, fx, fy, 62)}
      <path d={cam.path([[L + 0.8, T - 0.8, 0], [R - 0.8, T - 0.8, 0], [R - 0.8, 6, 0], [L + 0.8, 6, 0]])} fill={`url(#${onWall})`} opacity={lit} />
      <path d={cam.path([[L + 5, 0, 5.4], [R - 1, 0, 5.4], [R - 1, 0, FRONT - 1], [L + 1, 0, FRONT - 1]])} fill={`url(#${onFloor})`} opacity={lit * 0.75} />
      <Skirting lit={lit} />
      <Socket clip={clip} />
      <Shadow at={adapter} half={21} long={-BOX} />
      <Shadow at={plug} half={12} long={20} />
      <Lamp lit={lit} id={`${id}bulb`} />
      <Adapter at={adapter} clip={clip} />
      <Plug at={plug} stop={isAdapterIn ? FACE + BOX : FACE} clip={clip} />
      <Cable points={cableAt(t)} />
      <Motes t={t} lit={lit} />
    </g>
  );
};
