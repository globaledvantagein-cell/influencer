import { Solid, edge, line } from "./homeDrawing";
import { type Profile, look } from "./homeSpace";
import { BLUE_D, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

import { curtainWind, handleTurn, mist, sashTilt, sashTurn } from "./tiltwindowMotion";

/**
 * The German tilt-and-turn window, seen from the room, as a piece cut out of the wall. The edge of the sash is cut open, so one sees what
 * the handle does: it pushes a flat steel rod with mushroom pins up and down, round the corner to the stay at the top. Up = the top leans
 * into the room on that stay, sideways = the sash swings on its hinges. First a little air through the gap, then the window wide open:
 * the curtain fills, the mist leaves the panes (tiltwindowMotion.ts).
 */
const WALL = "#CBDDF0";
const WALL_D = "#A9C2DD";
const WALL_L = "#E6F0FA";
const PVC = "#FBFCFE";
const PVC_D = "#D3DAE5";
const PVC_DD = "#AEB8C8";
const STEEL = "#B9C2CF";
const STEEL_D = "#7C8797";
const BRICK = "#C8664A";
const SKY_TOP = "#9CC7F5";
const ROOF = "#D2623F";
const ROOF_D = "#A9462A";

const cam = look({ yaw: -20, pitch: 9, distance: 620, zoom: 0.92, target: [0, 86, 0], place: [95, 92] });
const [L, R, T, DEEP] = [-84, 80, 176, -30]; // the piece of wall
const [OL, OR, OB, OT] = [-44, 60, 54, 162]; // the hole for the window
const FRAME = 6.4; // visible width of the fixed frame
const LAP = 1.6; // how far the sash lies over it
const Z0 = -9; // middle of the sash
const HALF = 3.4; // half its thickness
const HINGE = OR - FRAME + LAP;
const [SW, SH] = [OR - OL - 2 * (FRAME - LAP), OT - OB - 2 * (FRAME - LAP)]; // outside of the sash
const SB = OB + FRAME - LAP; // its lower edge
const RAIL = 11.6; // width of its profile
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;

const room = cam.sheet([L, T, 0], [1, 0, 0], [0, -1, 0]);
const U = (x: number) => x - L;
const V = (y: number) => T - y;

/* ---------------------------------------------------------------- outside: sky, clouds, roofs, a flower box */
const view = cam.sheet([OL, OT, -16], [1, 0, 0], [0, -1, 0]); // 104 wide, 108 high
const Cloud = ({ u, v, k }: { u: number; v: number; k: number }) => {
  const at = (a: number, b: number) => [u + a * k, v + b * k].join(" ");
  return <path d={view.draw(`M${at(-15, 5)} C${at(-22, 4)} ${at(-20, -5)} ${at(-12, -4)} C${at(-11, -12)} ${at(1, -13)} ${at(3, -6)} C${at(9, -10)} ${at(16, -5)} ${at(13, 0)} C${at(18, 1)} ${at(17, 5)} ${at(12, 5)} Z`)} fill={PAPER} stroke="#7FA9D8" strokeWidth="1.2" strokeLinejoin="round" />;
};
const House = ({ u, w, eaves, ridge, wall, windows }: { u: number; w: number; eaves: number; ridge: number; wall: string; windows: [number, number][] }) => (
  <g stroke="#4B4350" strokeWidth="1.3" strokeLinejoin="round">
    <path d={view.rect(u, eaves, u + w, 112)} fill={wall} />
    <path d={view.draw(`M${u - 2} ${eaves + 1} L${u + w / 2} ${ridge} L${u + w + 2} ${eaves + 1} Z`)} fill={ROOF} />
    <path d={view.draw(`M${u + w / 2} ${ridge} L${u + w + 2} ${eaves + 1} H${u + w * 0.62} Z`)} fill={ROOF_D} stroke="none" />
    {windows.map(([a, b]) => <g key={`${a}${b}`}><path d={view.rect(u + a, b, u + a + 5, b + 7)} fill="#5E77A8" /><path d={view.draw(`M${u + a + 2.5} ${b} V${b + 7}`)} fill="none" stroke={PAPER} strokeWidth="0.8" /></g>)}
  </g>
);
const flowers = Array.from({ length: 22 }, (_, i) => [6 + ((i * 38.2) % 92), 90 + ((i * 7.3) % 9), i % 3] as const);
const Outside = ({ t }: { t: number }) => {
  const drift = (from: number, speed: number) => ((from + t * speed) % 156) - 26;
  return (
    <>
      <path d={view.rect(-12, -2, 106, 110)} fill={SKY_TOP} />
      <path d={view.rect(-12, 40, 106, 110)} fill="#BBDAF9" />
      <path d={view.disc(78, 20, 9, 9, 48)} fill={YELLOW} stroke={YELLOW_D} strokeWidth="1.2" />
      <Cloud u={drift(40, 0.06)} v={24} k={0.95} />
      <Cloud u={drift(112, 0.045)} v={41} k={0.7} />
      {/* church tower, houses, a tree */}
      <g stroke="#4B4350" strokeWidth="1.3" strokeLinejoin="round">
        <path d={view.rect(43, 52, 54, 112)} fill="#EFE3CC" />
        <path d={view.draw("M41.6 52 C43 44 47 42 48.5 30 C50 42 54 44 55.4 52 Z")} fill="#4F8F86" />
        <path d={view.disc(48.5, 59, 2.8)} fill={PAPER} />
        <path d={view.draw("M48.5 57.4 V59 H49.8")} fill="none" strokeWidth="0.8" />
      </g>
      <House u={14} w={27} eaves={72} ridge={54} wall="#F6DFA8" windows={[[4, 77], [17, 77]]} />
      <House u={58} w={32} eaves={68} ridge={48} wall="#EBC3B1" windows={[[4, 73], [13.5, 73], [22.5, 73]]} />
      <path d={view.draw("M0 112 V88 C-10 86 -10 68 0 66 C2 58 13 60 13 69 C20 73 18 87 9 87 V112 Z")} fill={GREEN} stroke="#4B4350" strokeWidth="1.3" />
      <path d={view.draw("M9 87 C18 87 20 73 13 69 C14 77 11 83 4 85 Z")} fill={GREEN_D} />
      {/* flower box with geraniums, fixed outside on the sill */}
      <path d={view.rect(-6, 98, 102, 110)} fill="#8E5A33" stroke={INK} strokeWidth="1.6" />
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={view.disc(-2 + i * 6.4, 96 + (i % 3), 4.6, 3.6, 32)} fill={i % 2 ? GREEN_D : GREEN} />)}
      {flowers.map(([u, v, k], i) => { const sway = sin(t / 20 + i) * 0.5; return <g key={i}><path d={view.disc(u + sway, v, 2.7, 2.7, 32)} fill={k ? RED : "#F0585C"} stroke={RED_D} strokeWidth="0.8" /><path d={view.disc(u + sway - 0.6, v - 0.7, 0.8, 0.8, 20)} fill="#FFB3B5" /></g>; })}
    </>
  );
};

/* ---------------------------------------------------------------- the wall and what is fixed to it */
const Wall = () => {
  const body = cam.box([L, 0, DEEP], [R, T, 0]);
  const end = cam.sheet([L, T, DEEP], [0, 0, 1], [0, -1, 0]); // from outside (0) to the room (30)
  const joints = Array.from({ length: 18 }, (_, i) => 5 + i * 9.7);
  return (
    <>
      <path d={`${body.left} ${body.top} ${body.front}`} fill={INK} {...edge(4.6)} />
      <path d={end.rect(0, 0, 30, T)} fill={PVC_D} />
      <path d={end.rect(2, 0, 10, T)} fill={YELLOW_L} />
      <path d={end.line(Array.from({ length: 46 }, (_, i): [number, number] => [i % 2 ? 3.6 : 8.4, 1 + i * 3.85]))} {...line(0.9, "#D9A93A")} />
      <path d={end.rect(10, 0, 27, T)} fill={BRICK} />
      {joints.map((v, i) => <path key={v} d={end.draw(`M10 ${v} H27 M${i % 2 ? 15 : 21} ${v} V${Math.min(T, v + 9.7)}`)} {...line(1.1, "#F0C9B4")} strokeLinecap="butt" />)}
      {[2, 10, 27].map((u) => <path key={u} d={end.line([[u, 0], [u, T]])} {...line(1.2)} />)}
      <path d={end.rect(0, 0, 30, T)} {...line(1.6)} />
      <path d={body.top} fill={WALL_L} {...edge(1)} />
    </>
  );
};
const Room = () => (
  <>
    <path d={`${room.rect(0, 0, R - L, T)} ${room.rect(U(OL), V(OT), U(OR), V(OB))}`} fillRule="evenodd" fill={WALL} />
    {/* wallpaper: thin stripes that end at the skirting and at the hole */}
    {Array.from({ length: 15 }, (_, i) => 6 + i * 11).map((u) => {
      const isHole = u > U(OL) && u < U(OR);
      return <g key={u}>{(isHole ? [[2, V(OT) - 3], [V(OB) + 8, V(12)]] : [[2, V(12)]]).map(([a, b]) => <path key={a} d={room.line([[u, a], [u, b]])} {...line(1.1, i(u) ? WALL_D : WALL_L)} strokeLinecap="butt" />)}</g>;
    })}
    <path d={cam.path([[OR, OT, 0], [OR, OT, Z0 - 4], [OR, OB, Z0 - 4], [OR, OB, 0]])} fill={WALL_L} {...edge(1.4)} />
    <path d={room.rect(U(OL), V(OT), U(OR), V(OB))} {...line(2.2)} />
    {/* skirting board */}
    <path d={room.rect(0, V(11), R - L, V(0))} fill={PVC} {...edge(1.8)} />
    <path d={room.line([[2, V(8.4)], [R - L - 2, V(8.4)]])} {...line(1, PVC_DD)} />
    <path d={room.line([[0, T], [0, 0], [R - L, 0]])} {...line(1.4)} />
  </>
);
const i = (u: number) => Math.round(u / 11) % 2 === 0;

/** Ribbed radiator with its valve: under the window, where the cold air falls. */
const Radiator = () => {
  const [x0, x1, y0, y1] = [-34, 50, 13, 43];
  const n = 11;
  const step = (x1 - x0) / n;
  return (
    <>
      <path d={cam.path([[x0 + 5, y1 - 4, 0.2], [x1 + 5, y1 - 4, 0.2], [x1 + 5, y0 - 2, 0.2], [x0 + 5, y0 - 2, 0.2]])} fill={INK} opacity="0.2" />
      {/* pipe and valve on the left, where the thermostat head sits */}
      <path d={cam.path([[x0 - 7, 2, 3], [x0 - 7, 18, 3], [x0 + 2, 18, 3]], true)} {...line(4.6)} />
      <path d={cam.path([[x0 - 7, 2, 3], [x0 - 7, 18, 3], [x0 + 2, 18, 3]], true)} {...line(2, STEEL)} />
      {Array.from({ length: n }, (_, k) => {
        const b = cam.sheet([x0 + k * step, y1, 6], [1, 0, 0], [0, -1, 0]);
        return (
          <g key={k}>
            <path d={b.round(0.4, 0, step - 0.4, y1 - y0, 2.4)} fill={PVC} {...edge(2.2)} />
            <path d={b.round(step - 2.8, 2, step - 1.2, y1 - y0 - 2, 0.7)} fill={PVC_DD} />
            <path d={b.line([[2.4, 5], [2.4, y1 - y0 - 5]])} {...line(1, PVC_D)} />
          </g>
        );
      })}
      <path d={cam.silhouette([4, 13].flatMap((z) => Array.from({ length: 16 }, (_, k): Vec3 => [x0 - 7 + cos((k * PI) / 8) * 4.4, 18 + sin((k * PI) / 8) * 4.4, z])))} fill={PVC_D} {...edge(3.4)} />
      <path d={cam.sheet([x0 - 7, 18, 13], [1, 0, 0], [0, -1, 0]).disc(0, 0, 4.4)} fill={PVC} {...edge(1.4)} />
      <path d={cam.sheet([x0 - 7, 18, 13], [1, 0, 0], [0, -1, 0]).draw("M0 -3 V-0.6")} {...line(1.3, BLUE_D)} />
    </>
  );
};
const Sill = () => {
  const b = cam.box([OL - 5, OB - 4, -5], [OR + 13, OB, 13]);
  return (
    <>
      <path d={cam.path([[OL - 1, OB - 4, 0.2], [OR + 15, OB - 4, 0.2], [OR + 15, OB - 9, 0.2], [OL - 1, OB - 9, 0.2]])} fill={INK} opacity="0.2" />
      <Solid outer={4} inner={1.4} sides={[{ d: b.left, fill: PVC_DD }, { d: b.front, fill: PVC_D }, { d: b.top, fill: PVC }]} />
      <path d={cam.path([[OL - 2, OB, 10.6], [OL + 60, OB, 10.6]], true)} {...line(1.1, PVC_D)} />
    </>
  );
};

const CACTUS_POT: Profile = [[0, 4], [5.4, 5.2]];
const CACTUS_RIM: Profile = [[5.4, 6.2], [8.2, 6.4]];
const CACTUS: Profile = [[8.6, 2.6], [10, 4], [13, 5.1], [17, 5.2], [20.4, 4], [22.4, 2], [23, 0.6]];
const Cactus = ({ t }: { t: number }) => {
  const [x, y, z] = [OR + 7.4, OB, 5];
  const [pot, rim, plant] = [CACTUS_POT, CACTUS_RIM, CACTUS].map((profile) => cam.turned(profile, x, z, y));
  const [fx, fy] = cam.at([x, y + 23.6, z]);
  return (
    <>
      <path d={cam.sheet([x + 3, y + 0.1, z], [1, 0, 0], [0, 0, 1]).disc(0, 0, 6.4, 4.4)} fill={INK} opacity="0.22" />
      <path d={`${pot.outline} ${rim.outline}`} fill={INK} {...edge(3)} />
      <path d={pot.outline} fill="#D9743F" />
      <path d={pot.skin(-8, 48)} fill="#A34E26" />
      <path d={rim.outline} fill="#E98B55" {...edge(1)} />
      <path d={rim.skin(-8, 48)} fill="#B95E31" />
      <path d={rim.ring(8.2, 0.78)} fill="#5B3A22" {...edge(0.8)} />
      <path d={plant.outline} fill={GREEN} {...edge(3)} />
      <path d={plant.outline} fill={GREEN} />
      <path d={plant.skin(-10, 46)} fill={GREEN_D} />
      {[74, 102, 128].map((a) => <path key={a} d={plant.down(a, 11.6, 20.4, 0.84)} {...line(0.9, "#BFEBD0")} strokeDasharray="0.8 2.4" />)}
      <g transform={`translate(${fx} ${fy}) rotate(${sin(t / 24) * 4})`}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-2.6" rx="1.7" ry="2.4" fill="#F07FA6" {...edge(0.9)} transform={`rotate(${a})`} />)}
        <circle r="1.3" fill={YELLOW} />
      </g>
    </>
  );
};

/* ---------------------------------------------------------------- fixed frame with its seal and keeps */
const FrameRing = () => {
  const at = (z: number) => cam.sheet([OL, OT, z], [1, 0, 0], [0, -1, 0]);
  const f = at(Z0 - 1);
  const [w, h] = [OR - OL, OT - OB];
  const inner = [FRAME, FRAME, w - FRAME, h - FRAME] as const;
  return (
    <>
      {/* what the frame is deep inside: the rebate on the right and at the bottom */}
      <path d={cam.path([[OR - FRAME, OT - FRAME, Z0 - 1], [OR - FRAME, OT - FRAME, -16], [OR - FRAME, OB + FRAME, -16], [OR - FRAME, OB + FRAME, Z0 - 1]])} fill={PVC_D} {...edge(1.2)} />
      <path d={cam.path([[OL + FRAME, OB + FRAME, Z0 - 1], [OR - FRAME, OB + FRAME, Z0 - 1], [OR - FRAME, OB + FRAME, -16], [OL + FRAME, OB + FRAME, -16]])} fill={PVC_DD} {...edge(1.2)} />
      <path d={`${f.rect(0, 0, w, h)} ${f.rect(...inner)}`} fillRule="evenodd" fill={PVC} />
      <path d={f.draw(`M0 0 L${FRAME} ${FRAME} M${w} 0 L${w - FRAME} ${FRAME} M0 ${h} L${FRAME} ${h - FRAME} M${w} ${h} L${w - FRAME} ${h - FRAME}`)} {...line(0.9, PVC_DD)} />
      <path d={f.rect(...inner)} {...line(1.8)} />
      <path d={f.rect(FRAME - 1.5, FRAME - 1.5, w - FRAME + 1.5, h - FRAME + 1.5)} {...line(1, "#4A5262")} />
      {/* keeps for the mushroom pins on the handle side */}
      {[24, h - 30].map((v) => <g key={v}><path d={f.rect(1, v, 4.8, v + 9)} fill={STEEL} {...edge(0.9)} /><path d={f.line([[2.9, v + 2.4], [2.9, v + 6.6]])} {...line(1)} /></g>)}
    </>
  );
};

/** The sash as a stiff plate: `turn` about the hinges on the right, `tilt` about its lower edge. */
const makeSash = (turn: number, tilt: number) => {
  const [ct, st, cl, sl] = [cos(rad(turn)), sin(rad(turn)), cos(rad(tilt)), sin(rad(tilt))];
  /** u from the hinges to the free edge, h up from the lower edge, n into the room */
  const at = (u: number, h: number, n: number): Vec3 => {
    const up = h * cl - n * sl;
    const deep = h * sl + n * cl;
    const reach = deep + HALF; // the hinge pin sits at the room side of the edge
    return [HINGE - u * ct + (reach - 2 * HALF) * st, SB + up, Z0 + HALF + u * st + (reach - 2 * HALF) * ct];
  };
  const sheet = (a: Vec3, b: Vec3, c: Vec3, w: number, h: number) => cam.sheet(a, [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (b[2] - a[2]) / w], [(c[0] - a[0]) / h, (c[1] - a[1]) / h, (c[2] - a[2]) / h]);
  return {
    at,
    inside: (n = HALF) => sheet(at(SW, SH, n), at(0, SH, n), at(SW, 0, n), SW, SH), // read from the room: free edge on the left
    outside: () => sheet(at(0, SH, -HALF), at(SW, SH, -HALF), at(0, 0, -HALF), SW, SH), // read from the street
    free: () => sheet(at(SW, SH, -HALF), at(SW, SH, HALF), at(SW, 0, -HALF), 2 * HALF, SH),
    top: () => sheet(at(SW, SH, -HALF), at(0, SH, -HALF), at(SW, SH, HALF), SW, 2 * HALF),
  };
};
type Sash = ReturnType<typeof makeSash>;

const CORNERS = `M0 0 L${RAIL} ${RAIL} M${SW} 0 L${SW - RAIL} ${RAIL} M0 ${SH} L${RAIL} ${SH - RAIL} M${SW} ${SH} L${SW - RAIL} ${SH - RAIL}`;
const PANE = [RAIL, RAIL, SW - RAIL, SH - RAIL] as const;
const HANDLE: [number, number] = [RAIL / 2, SH * 0.52];

const Pane = ({ on, fog, isFromRoom, k }: { on: ReturnType<Sash["inside"]>; fog: number; isFromRoom: boolean; k: number }) => {
  const [u0, v0, u1, v1] = PANE;
  return (
    <>
      <path d={on.rect(...PANE)} fill="#DCEBFC" opacity="0.34" />
      <path d={on.draw(`M${u0} ${v0 + 34} L${u0 + 32} ${v0} H${u0 + 42} L${u0} ${v0 + 45} Z M${u0} ${v0 + 52} L${u0 + 49} ${v0} H${u0 + 52} L${u0} ${v0 + 55.4} Z`)} fill={PAPER} opacity="0.5" />
      <path d={on.draw(`M${u1} ${v1 - 24} L${u1 - 22} ${v1} H${u1 - 29} L${u1} ${v1 - 32} Z`)} fill={PAPER} opacity="0.4" />
      {fog > 0.01 && (
        <g opacity={fog}>
          <path d={on.draw(`M${u0} ${v1} V${v1 - 19} C${u0 + 14} ${v1 - 26} ${u0 + 22} ${v1 - 14} ${u0 + 36} ${v1 - 19} C${u0 + 50} ${v1 - 24} ${u0 + 58} ${v1 - 13} ${u1} ${v1 - 21} V${v1} Z`)} fill={PAPER} opacity="0.55" />
          {[8, 21, 33, 47, 58, 66].map((u, k) => <path key={u} d={on.line([[u0 + u, v1 - 14 + (k % 3) * 2], [u0 + u, v1 - 11 + (k % 3) * 2 + (k % 2) * 2]])} {...line(1.3, "#A5C6EC")} />)}
        </g>
      )}
      {/* spacer of the double glazing, seal, glazing bead */}
      <path d={on.rect(u0 + 2.2, v0 + 2.2, u1 - 2.2, v1 - 2.2)} {...line(0.9 * k, STEEL_D)} />
      <path d={on.rect(...PANE)} {...line(0.9 + 1.1 * k)} />
      {isFromRoom && <path d={on.rect(u0 - 2.2, v0 - 2.2, u1 + 2.2, v1 + 2.2)} {...line(0.9 * k, PVC_DD)} />}
    </>
  );
};

/** The cut in the edge of the sash: rod, pins, pinion and the way round the corner to the stay. `way` = how far the handle has pushed it. */
const Works = ({ on, turn }: { on: ReturnType<Sash["inside"]>; turn: number }) => {
  const way = (turn / 180) * 9;
  const c = RAIL / 2;
  const cut = `M${c - 3} 16 C${c - 3} 8 8 ${c - 3} 16 ${c - 3} H${SW - 22} V${c + 3} H16 C11 ${c + 3} ${c + 3} 11 ${c + 3} 16 V${SH - 14} H${c - 3} Z`;
  const teeth = Array.from({ length: 9 }, (_, k) => `M${c - 1} ${HANDLE[1] - 11 + k * 2.6 - way * 0.3} H${c + 1}`).join(" ");
  return (
    <>
      <path d={on.draw(cut)} fill="#39414F" {...edge(1.7)} />
      <path d={on.draw(`M${c - 2} ${SH - 15.2} V16 C${c - 2} 9 9 ${c - 2} 16 ${c - 2} H${SW - 23}`)} {...line(0.8, "#626D80")} />
      {/* rod with its long holes; it slides, so the holes and pins move with the handle */}
      <path d={on.draw(`M${c} ${SH - 17} V17 C${c} 10 10 ${c} 17 ${c} H${SW - 25}`)} {...line(3)} strokeLinecap="butt" />
      <path d={on.draw(`M${c} ${SH - 17.6} V17 C${c} 10 10 ${c} 17 ${c} H${SW - 25.6}`)} {...line(1.9, STEEL)} strokeLinecap="butt" />
      <path d={on.draw(teeth)} {...line(0.8)} />
      {[27, SH - 26].map((v) => <g key={v}><path d={on.disc(c, v - way + 4, 2.3, 2.3, 32)} fill={YELLOW} {...edge(1)} /><path d={on.disc(c, v - way + 4, 0.8, 0.8, 24)} fill={INK} /></g>)}
      {[34, 56].map((u) => <path key={u} d={on.disc(u + way - 4, c, 1.9, 1.9, 32)} fill={YELLOW} {...edge(1)} />)}
      {/* section edge */}
      <path d={on.draw(cut)} {...line(0.8, RED)} />
    </>
  );
};
const Handle = ({ sash, turn, k }: { sash: Sash; turn: number; k: number }) => {
  const [base, high] = [sash.inside(), sash.inside(HALF + 7)];
  const [u, v] = HANDLE;
  const w = rad(turn);
  const [du, dv] = [sin(w), cos(w)]; // 0 = down, 90 = towards the middle of the pane, 180 = up
  const tipAt: [number, number] = [u + du * 23, v + dv * 23];
  const root: [number, number] = [u + du * 1.5, v + dv * 1.5];
  return (
    <>
      <path d={base.round(u - 4.4, v - 8, u + 5.4, v + 9.4, 3)} fill={INK} opacity="0.25" />
      <path d={base.round(u - 4.2, v - 8.4, u + 4.2, v + 8.4, 3.2)} fill={STEEL} {...edge(0.9 + 0.8 * k)} />
      {[-5.6, 5.6].map((dy) => <path key={dy} d={base.disc(u, v + dy, 1, 1, 24)} fill={STEEL_D} {...edge(0.6 * k)} />)}
      <path d={base.line([[root[0] + 2.4, root[1] + 3], [tipAt[0] + 2.4, tipAt[1] + 3]])} {...line(5, INK)} opacity={0.2 * k} />
      <path d={cam.path([base.to(u, v), high.to(u, v)], true)} {...line(6.4)} />
      <path d={cam.path([base.to(u, v), high.to(u, v)], true)} {...line(4, STEEL_D)} />
      <path d={high.line([[u, v], tipAt])} {...line(7.4)} />
      <path d={high.line([[u, v], tipAt])} {...line(4.4, STEEL)} />
      <path d={high.line([[u - 0.9 + du * 3, v - 0.4 + dv * 3], [u - 0.9 + du * 20, v - 0.4 + dv * 20]])} {...line(1.3, PAPER)} />
    </>
  );
};

const SashDrawing = ({ sash, turn, tilt, handle, fog }: { sash: Sash; turn: number; tilt: number; handle: number; fog: number }) => {
  const [inside, outside, free, top] = [sash.inside(), sash.outside(), sash.free(), sash.top()];
  const ring = (on: typeof inside) => `${on.rect(0, 0, SW, SH)} ${on.rect(...PANE)}`;
  const isInsideSeen = inside.isSeen();
  const face = isInsideSeen ? inside : outside;
  const pins = (handle / 180) * 9;
  // seen from its edge the profile is narrow: thinner lines there, or they run together into one black bar
  const [[ax, ay], [bx, by]] = [face.on(0, SH / 2), face.on(RAIL, SH / 2)];
  const wide = Math.hypot(bx - ax, by - ay);
  const k = soften(wide, 1.5, 7);
  return (
    <>
      <path d={ring(face)} fillRule="evenodd" fill={INK} {...edge(2.4 + 1.2 * k * Math.max(soften(turn, 0, 4), soften(tilt, 0, 1)))} />
      {/* past the right angle one looks at its street side: the handle stands out behind it, into the room */}
      {!isInsideSeen && <Handle sash={sash} turn={handle} k={k} />}
      {turn > 0.5 && free.isSeen() && (
        <>
          <path d={free.rect(0, 0, 2 * HALF, SH)} fill={PVC_D} {...edge(2.4)} />
          <path d={free.line([[HALF, 5], [HALF, SH - 5]])} {...line(2.6)} strokeLinecap="butt" />
          <path d={free.line([[HALF, 5.6], [HALF, SH - 5.6]])} {...line(1.5, STEEL)} strokeLinecap="butt" />
          {[31, SH - 22].map((v) => <path key={v} d={free.disc(HALF, v - pins, 1.7, 2.1, 32)} fill={YELLOW} {...edge(1)} />)}
          <path d={free.line([[1.2, 2], [1.2, SH - 2]])} {...line(0.9, "#4A5262")} />
        </>
      )}
      {tilt > 0.3 && top.isSeen() && <path d={top.rect(0, 0, SW, 2 * HALF)} fill={PVC_D} {...edge(1.8)} />}
      <path d={ring(face)} fillRule="evenodd" fill={PVC} />
      {/* thickness of the profile round the glass */}
      <path d={face.draw(`M${PANE[2]} ${PANE[1]} V${PANE[3]} H${PANE[0]}`)} {...line(3.4 * k, PVC_DD)} />
      <path d={face.draw(`M${SW - 1.6} 2 V${SH - 1.6} H2`)} {...line(1.4 * k, PVC_D)} />
      <path d={face.draw(CORNERS)} {...line(0.9 * k, PVC_DD)} />
      <Pane on={face} fog={fog} isFromRoom={isInsideSeen} k={k} />
      <path d={face.rect(0, 0, SW, SH)} {...line(0.9 + 0.9 * k)} />
      {isInsideSeen ? (
        <>
          <Works on={inside} turn={handle} />
          {/* caps of the two hinges */}
          {[4, SH - 13].map((v) => <g key={v}><path d={inside.round(SW - 3.4, v, SW + 1.6, v + 9, 1.4)} fill={STEEL} {...edge(1.5)} /><path d={inside.line([[SW - 2, v + 2], [SW - 2, v + 7]])} {...line(0.9, PAPER)} /></g>)}
          <Handle sash={sash} turn={handle} k={k} />
        </>
      ) : (
        [18, SW / 2, SW - 18].map((u) => <path key={u} d={outside.round(u - 4, SH - 5.6, u + 4, SH - 3.8, 0.9)} fill={STEEL_D} />)
      )}
    </>
  );
};

/* ---------------------------------------------------------------- curtain: folds that open towards the wind */
const [CX, CW, CT, CB] = [-81, 29, 168, 9];
const FOLDS = 6;
const cloth = (k: number, v: number, wind: number, t: number): Vec3 => {
  const loose = v ** 1.5;
  const wave = sin(v * 5.2 - t / 9 + k * 2) * wind * loose;
  const deep = 11 + 2.6 * cos(k * FOLDS * 2 * PI) * (0.7 + 0.3 * v) + wind * loose * (18 + 34 * k) + wave * 5;
  return [CX + k * CW + (k - 0.5) * v * 3 + wind * loose * (10 + 22 * k) + wave * 3 + sin(t / 26 + k * 3) * 0.6 * v, CT - (CT - CB) * v + wind * loose * (9 + 12 * k), deep];
};
const Curtain = ({ wind, t }: { wind: number; t: number }) => {
  const rows = Array.from({ length: 15 }, (_, k) => k / 14);
  const strip = (k0: number, k1: number) => cam.path([...rows.map((v) => cloth(k0, v, wind, t)), ...Array.from({ length: 5 }, (_, n) => cloth(k0 + ((k1 - k0) * (n + 1)) / 5, 1, wind, t)), ...[...rows].reverse().map((v) => cloth(k1, v, wind, t))]);
  // the folds hide parts of themselves, so the outline is that of all narrow strips together
  const whole = Array.from({ length: FOLDS * 6 }, (_, k) => strip(k / FOLDS / 6, (k + 1) / FOLDS / 6)).join(" ");
  const hem = (v: number) => cam.path(Array.from({ length: 49 }, (_, n) => cloth(n / 48, v, wind, t)), true);
  return (
    <>
      <path d={whole} fill={INK} {...edge(5)} />
      <path d={whole} fill={YELLOW} stroke={YELLOW} strokeWidth="0.4" />
      {Array.from({ length: FOLDS }, (_, k) => <path key={k} d={strip((k + 0.5) / FOLDS, (k + 0.86) / FOLDS)} fill={YELLOW_D} />)}
      {Array.from({ length: FOLDS }, (_, k) => <path key={k} d={cam.path(rows.slice(1, 14).map((v) => cloth((k + 0.16) / FOLDS, v, wind, t)), true)} {...line(1.4, YELLOW_L)} />)}
      {Array.from({ length: FOLDS - 1 }, (_, k) => <path key={k} d={cam.path(rows.slice(1).map((v) => cloth((k + 1) / FOLDS, v, wind, t)), true)} {...line(1.3, "#A8730A")} />)}
      <path d={hem(0.955)} {...line(1, "#A8730A")} strokeDasharray="2.4 1.6" />

      {/* the half of each ring behind the rod, the rod with its knobs, the half before it */}
      {Array.from({ length: FOLDS + 1 }, (_, k) => { const [a, b] = cam.at([CX + (k / FOLDS) * CW, CT + 1.4, 11]); return <path key={k} d={`M${a - 0.5} ${b - 4} C${a - 2.9} ${b - 4} ${a - 2.9} ${b + 4.4} ${a - 0.5} ${b + 4.4}`} {...line(2.2, STEEL_D)} />; })}
      <path d={cam.path([[-86, CT + 2, 11], [78, CT + 2, 11]], true)} {...line(5.4)} />
      <path d={cam.path([[-86, CT + 2, 11], [78, CT + 2, 11]], true)} {...line(2.4, "#A86A3A")} />
      <path d={cam.path([[-84, CT + 2.5, 11], [74, CT + 2.5, 11]], true)} {...line(0.8, "#E3AE7C")} />
      {[-87, 79].map((x) => { const [a, b] = cam.at([x, CT + 2, 11]); return <g key={x}><circle cx={a} cy={b} r="4" fill="#A86A3A" {...edge(2)} /><circle cx={a - 1.1} cy={b - 1.2} r="1" fill="#E3AE7C" /></g>; })}
      {Array.from({ length: FOLDS + 1 }, (_, k) => { const [a, b] = cam.at([CX + (k / FOLDS) * CW, CT + 1.4, 11]); const front = `M${a - 0.5} ${b - 4} C${a + 1.9} ${b - 4} ${a + 1.9} ${b + 4.4} ${a - 0.5} ${b + 4.4}`; return <g key={k}><path d={front} {...line(2.8)} /><path d={front} {...line(1.3, STEEL)} /></g>; })}
    </>
  );
};

export const TiltwindowObject: Draw = ({ t }) => {
  const [turn, tilt, handle, wind] = [sashTurn(t), sashTilt(t), handleTurn(t), curtainWind(t)];
  const sash = makeSash(turn, tilt);
  const floor = cam.box([L - 6, -7, DEEP - 2], [R + 5, 0, 26]);
  return (
    <g opacity={ease(t, 0, 5)}>
      <Solid sides={[{ d: floor.left, fill: "#8A5A30" }, { d: floor.front, fill: "#A66D3B" }, { d: floor.top, fill: "#C98B52" }]} />
      {[-54, -22, 10, 42, 74].map((x) => <path key={x} d={cam.path([[x, 0, 1], [x, 0, 25]], true)} {...line(1.2, "#9C6334")} />)}
      <path d={cam.path([[L + 2, 0, 0.4], [R + 3, 0, 0.4], [R + 3, 0, 5], [L + 2, 0, 5]])} fill={INK} opacity="0.18" />
      <Wall />
      <Outside t={t} />
      <FrameRing />
      <Room />
      <Radiator />
      <Sill />
      <Cactus t={t} />
      {/* stay between the frame and the leaning sash */}
      {tilt > 0.2 && [[4.2, INK], [2.2, STEEL]].map(([w, colour]) => <path key={w} d={cam.path([[OR - 13, OT - FRAME + 1, Z0], sash.at(38, SH - 1.4, 0)], true)} {...line(+w, colour as string)} />)}
      <SashDrawing sash={sash} turn={turn} tilt={tilt} handle={handle} fog={Math.min(1, mist(t))} />
      <Curtain wind={wind} t={t} />
    </g>
  );
};
