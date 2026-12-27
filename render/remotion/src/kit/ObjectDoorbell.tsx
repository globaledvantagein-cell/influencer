import { BUZZ, LOOP, buzzing, doorAngle, hallLight, plantLean, plateWay, pressed, talking } from "./doorbellMotion";
import { Words, edge, line } from "./homeDrawing";
import { look } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/**
 * The entrance of a German apartment house, as a piece cut out of the wall (render, insulation, brick). Beside the door stands the steel
 * side panel that has everything in one plate: speech slots, light switch, bells with lit name strips, letter boxes.
 * A new name slides under its cover, its light comes on; the button goes down, the stairs light up, the house answers, the strike in the
 * frame hums, and the door swings inwards against its closer (doorbellMotion.ts). Words on the plates are no names of people.
 */
const RENDER = "#F3D79C";
const RENDER_D = "#D9B36B";
const RENDER_L = "#FBEBC6";
const STONE = "#B9B2A6";
const STONE_D = "#958D80";
const STONE_L = "#D8D2C7";
const STEEL = "#CDD4DE";
const STEEL_D = "#A3ADBC";
const STEEL_L = "#EEF2F7";
const BRICK = "#C8664A";
const COCO = "#B07A45";
const COCO_D = "#86572C";
const LAMP = "#FFE9B0";

const cam = look({ yaw: -23, pitch: 12, distance: 640, zoom: 0.92, target: [0, 80, 0], place: [104, 88] });

const [WALL_L, WALL_R, WALL_T, WALL_D] = [-84, 80, 164, -36];
const [DOOR_L, DOOR_R, DOOR_T, RECESS] = [6, 71, 148, -8]; // opening in the wall, and how deep the leaf lies in it
const HALL = -92;
const wall = cam.sheet([WALL_L, WALL_T, 0], [1, 0, 0], [0, -1, 0]); // v runs down from the top of the wall
const V = (y: number) => WALL_T - y;
const U = (x: number) => x - WALL_L;
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const steel = cam.sheet([-76, 156, 1.6], [1, 0, 0], [0, -1, 0]); // the side panel, 70 x 144
const [PW, PH] = [70, 144];

/* ---------------------------------------------------------------- what never moves */
const speckles = Array.from({ length: 46 }, (_, i) => {
  const [a, b] = [((i * 61.8) % 100) / 100, ((i * 38.2 + 7) % 100) / 100];
  const [u, v] = [3 + a * 158, 3 + b * 142];
  const isFree = u > U(DOOR_L) - 8 && u < U(DOOR_R) + 6 && v > V(DOOR_T) - 6;
  const isPanel = u < 86;
  return isFree || isPanel ? null : <path key={i} d={wall.line([[u, v], [u + 1.6, v + (i % 3) * 0.4]])} {...line(1, i % 2 ? RENDER_D : RENDER_L)} />;
});
/** The cut end of the wall: what a house is made of. */
const CutWall = () => {
  const body = cam.box([WALL_L, 0, WALL_D], [WALL_R, WALL_T, 0]);
  const end = cam.sheet([WALL_L, WALL_T, WALL_D], [0, 0, 1], [0, -1, 0]); // u from the inside (0) to the street (36)
  return (
    <>
      <path d={`${body.front} ${body.left} ${body.top}`} fill={INK} {...edge(4.4)} />
      <path d={end.rect(0, 0, 36, WALL_T)} fill={RENDER_D} />
      <path d={end.rect(3, 0, 21, WALL_T)} fill={BRICK} />
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={end.line([[3, 4 + i * 9.6], [21, 4 + i * 9.6]])} {...line(1.2, "#F0C9B4")} />)}
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={end.line([[i % 2 ? 9 : 15, 4 + i * 9.6], [i % 2 ? 9 : 15, Math.min(WALL_T, 13.6 + i * 9.6)]])} {...line(1.2, "#F0C9B4")} />)}
      <path d={end.rect(21, 0, 32.5, WALL_T)} fill={YELLOW_L} />
      <path d={end.line(Array.from({ length: 42 }, (_, i): [number, number] => [i % 2 ? 23.4 : 30, 2 + i * 3.9]))} {...line(1, "#D9A93A")} />
      {[3, 21, 32.5].map((u) => <path key={u} d={end.line([[u, 0], [u, WALL_T]])} {...line(1.3)} />)}
      <path d={end.rect(0, 0, 36, WALL_T)} {...line(1.8)} />
      <path d={cam.path([[WALL_L, WALL_T, WALL_D], [WALL_R, WALL_T, WALL_D], [WALL_R, WALL_T, 0], [WALL_L, WALL_T, 0]])} fill={RENDER_L} />

      <path d={cam.path([[WALL_L, WALL_T, WALL_D], [WALL_R, WALL_T, WALL_D], [WALL_R, WALL_T, 0], [WALL_L, WALL_T, 0]])} {...line(0.9)} />
    </>
  );
};
const Pavement = () => (
  <>
    {(() => { const slab = cam.box([-92, -9, -40], [88, 0, 38]); return <><path d={`${slab.front} ${slab.left} ${slab.top}`} fill={INK} {...edge(5)} /><path d={slab.front} fill={STONE_D} {...edge(1.6)} /><path d={slab.left} fill="#7E776C" {...edge(1.6)} /><path d={slab.top} fill={STONE} {...edge(1.6)} /><path d={cam.path([[-88, -3, 38], [30, -3, 38]], true)} {...line(1.5, STONE_L)} /></>; })()}
    {[13, 25.5].map((z) => <path key={z} d={ground.line([[-90, z], [86, z]])} {...line(1.5, STONE_D)} />)}
    {[-70, -46, -22, 2, 26, 50, 74].map((x, i) => <path key={x} d={ground.draw(`M${x} 2 V13 M${x + 12} 13 V25.5 M${x} 25.5 V33.5`)} {...line(1.5, STONE_D)} opacity={i % 2 ? 0.9 : 1} />)}
    {[[-80, 6, 9], [-41, 30, 8], [58, 32, 10], [-54, 18, 7], [80, 7, 4]].map(([x, z, w]) => <path key={x} d={ground.line([[x, z], [x + w, z]])} {...line(1.5, STONE_L)} />)}
    {/* the wall stands on it */}
    <path d={ground.rect(-82, 0.6, 87, 6)} fill={INK} opacity="0.16" />
  </>
);

/** The stairs behind the door: `light` 0 = night, 1 = lit. */
const Stairs = ({ light }: { light: number }) => {
  const [L, R] = [-6, 76];
  const back = cam.sheet([L, DOOR_T, HALL], [1, 0, 0], [0, -1, 0]);
  const right = cam.sheet([R, DOOR_T, WALL_D], [0, 0, -1], [0, -1, 0]);
  const on = (dark: string, lit: string) => tint(dark, lit, light);
  const steps = 7;
  const tread = 8.2, rise = 9.4, x0 = 20;
  return (
    <>
      <path d={back.rect(0, 0, R - L, DOOR_T)} fill={on("#3A4766", "#FFF0C9")} />
      <path d={back.rect(0, 92, R - L, DOOR_T)} fill={on("#2F3B57", "#E9C98A")} />
      <path d={back.line([[0, 92], [R - L, 92]])} {...line(1.6, on("#222C44", "#B98B45"))} />
      <path d={right.rect(0, 0, WALL_D - HALL, DOOR_T)} fill={on("#2C3854", "#F0D597")} />
      <path d={right.rect(0, 92, WALL_D - HALL, DOOR_T)} fill={on("#26314A", "#D7B06C")} />
      <path d={cam.path([[L, 0, 0], [R, 0, 0], [R, 0, HALL], [L, 0, HALL]])} fill={on("#465270", "#F4EBDC")} />
      {/* chequered floor */}
      {Array.from({ length: 30 }, (_, i) => { const [a, b] = [i % 6, Math.floor(i / 6)]; const [x, z] = [L + a * 13.6, HALL + b * 14.6]; return (a + b) % 2 ? <path key={i} d={ground.rect(x, z, x + 13.6, z + 14.6)} fill={on("#2B3653", "#C46A4C")} /> : null; })}
      {/* window over the landing */}
      <path d={back.round(12, 26, 34, 62, [11, 11, 0, 0])} fill={on("#7C92C4", "#9DB6E4")} stroke={on("#1D2740", "#8A6632")} strokeWidth="1.8" />
      <path d={back.draw("M23 26 V62 M12 44 H34")} {...line(1.4, on("#1D2740", "#8A6632"))} />
      {/* steps, from the top one behind to the first one in front */}
      {Array.from({ length: steps }, (_, k) => steps - 1 - k).map((k) => {
        const [x, y] = [x0 + k * tread, k * rise];
        const b = cam.box([x, 0, HALL], [R, y + rise, HALL + 30]);
        return (
          <g key={k} stroke={on("#1D2740", "#6E4A26")} strokeWidth="1.4" strokeLinejoin="round">
            <path d={b.front} fill={on("#35415F", "#E7D3AE")} />
            <path d={b.top} fill={on("#5A678A", "#C88F55")} />
            <path d={b.left} fill={on("#414E6F", "#F6E6C6")} />
          </g>
        );
      })}
      {/* railing in front of the steps */}
      {Array.from({ length: steps }, (_, k) => <path key={k} d={cam.path([[x0 + k * tread + 4, (k + 1) * rise, HALL + 28], [x0 + k * tread + 4, (k + 1) * rise + 27, HALL + 28]], true)} {...line(1.3, on("#141B2D", "#3B2A1A"))} />)}
      <path d={cam.path([[x0 + 1, rise + 24, HALL + 28], [x0 + steps * tread - 2, steps * rise + 30, HALL + 28]], true)} {...line(3.4, on("#141B2D", "#7A4824"))} />
      <path d={cam.path([[x0 + 1, 0, HALL + 29], [x0 + 1, rise + 27, HALL + 29]], true)} {...line(3.6, on("#141B2D", "#7A4824"))} />
      {/* lamp under the ceiling */}
      {(() => { const [x, y] = cam.at([34, 128, HALL + 34]); return <g><path d={`M${x} ${y - 24} V${y - 6}`} {...line(1.6, on("#141B2D", "#6E4A26"))} />{light > 0.02 && <circle cx={x} cy={y} r={15} fill={YELLOW_L} opacity={0.45 * light} />}<circle cx={x} cy={y} r="6.4" fill={on("#8C99B8", "#FFF9E2")} stroke={on("#141B2D", "#6E4A26")} strokeWidth="1.6" /></g>; })()}
    </>
  );
};

/** The leaf: u from its hinge to its free edge, h up, n towards the street. */
const LEAF = DOOR_R - DOOR_L - 3;
const Leaf = ({ angle, light, hum }: { angle: number; light: number; hum: number }) => {
  const a = (angle * Math.PI) / 180;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const p = (u: number, h: number, n: number): Vec3 => [DOOR_R - 1.5 - ca * u - sa * n, h, RECESS - sa * u + ca * n];
  // the outer face, read from its free edge (u = 0 on the left) to the hinge, v down from the top
  const top = DOOR_T - 2;
  const face = (n: number) => cam.sheet(p(LEAF, top, n), [ca, 0, sa], [0, -1, 0]);
  const [front, bar] = [face(0), face(4.6)];
  const free = cam.sheet(p(LEAF, top, -4.4), [-sa, 0, ca], [0, -1, 0]);
  const H = top - 1;
  const glass = [15, 13, LEAF - 9, 92] as const;
  return (
    <>
      <path d={cam.path([p(0, 1, -4.4), p(LEAF, 1, -4.4), p(LEAF, top, -4.4), p(0, top, -4.4)])} fill={BLUE_D} {...edge(3)} />
      {free.isSeen() && <path d={free.rect(0, 0, 4.4, H)} fill="#123F92" {...edge(2.4)} />}
      <path d={front.rect(0, 0, LEAF, H)} fill={BLUE} {...edge(2)} />
      <path d={front.rect(LEAF - 5, 1.4, LEAF - 1.4, H - 1.4)} fill={BLUE_D} />
      <path d={front.line([[2.6, 100], [2.6, 3], [40, 3]])} {...line(1.7, BLUE_L)} />
      {/* glass with a bevel, and what stands behind it */}
      <path d={front.rect(glass[0] - 3.8, glass[1] - 3.6, glass[2] + 3.8, glass[3] + 3.6)} fill={BLUE_D} {...edge(1.4)} />
      <path d={front.rect(...glass)} fill={tint("#53658F", LAMP, light)} />
      <path d={front.draw(`M${glass[0]} 38 L${glass[0] + 22} ${glass[1]} H${glass[0] + 30} L${glass[0]} 47 Z M${glass[0]} 54 L${glass[0] + 36} ${glass[1]} H${glass[0] + 38} V${glass[1] + 1} L${glass[0]} 57 Z`)} fill={PAPER} opacity="0.4" />
      <path d={front.draw(`M${glass[0]} 64 H${glass[2]} M${(glass[0] + glass[2]) / 2} ${glass[1]} V${glass[3]}`)} {...line(2.4, BLUE_D)} />
      <path d={front.rect(...glass)} {...line(1.5)} />
      {/* panel below, kick plate */}
      <path d={front.rect(15, 101, LEAF - 9, 124)} fill={BLUE_D} {...edge(1.4)} />
      <path d={front.rect(18.8, 104.4, LEAF - 12.8, 120.6)} fill={BLUE} {...edge(0.9)} />
      <path d={front.line([[20, 105.6], [LEAF - 18, 105.6]])} {...line(1.2, BLUE_L)} />
      <path d={front.rect(2.4, 130, LEAF - 2.4, H - 2)} fill={STEEL} {...edge(1.8)} />
      <path d={front.line([[6, 133.4], [LEAF - 20, 133.4]])} {...line(1.3, STEEL_L)} />
      {[9, LEAF - 6].map((u) => <path key={u} d={front.disc(u, 137, 0.9)} fill={INK} />)}
      {/* lock rose with its cylinder */}
      <path d={front.disc(7.4, 88, 3.4)} fill={STEEL} {...edge(1.5)} />
      <path d={front.draw("M7.4 86.4 V89.8")} {...line(1.5)} />
      {/* long steel handle on two posts */}
      {[38, 70].map((v) => <path key={v} d={cam.path([front.to(7.4, v), bar.to(7.4, v)], true)} {...line(3.6)} />)}
      <path d={bar.line([[7.4, 31], [7.4, 77]])} {...line(6)} />
      <path d={bar.line([[7.4, 31.4], [7.4, 76.6]])} {...line(3, STEEL)} />
      <path d={bar.line([[6.9, 32], [6.9, 70]])} {...line(1, PAPER)} />
      {/* the latch is free: its place in the frame lights up */}
      {hum > 0 && <path d={front.rect(0.4, 74, 2, 92)} fill="#46D07C" opacity={hum} />}
    </>
  );
};

/** A strip under a clear cover with its round button. Row 1 is ours. */
const ROWS = ["BÜRO", "NEU HIER", "WG", "PRAXIS"];
const ROW = (k: number) => 41 + k * 12.6;
const [PLATE_L, PLATE_R] = [18, 64];
const SidePanel = ({ t }: { t: number }) => {
  const [talk, hum, press] = [talking(t), buzzing(t), pressed(t)];
  const way = plateWay(t);
  const lit = soften(t, 38, 54);
  const rise = cam.sheet([-76, 156, 1.6 - press * 1.5 + 2.2], [1, 0, 0], [0, -1, 0]);
  const cap = cam.sheet([-76, 156, 3.8], [1, 0, 0], [0, -1, 0]);
  const breath = 0.72 + 0.28 * Math.sin(t / 17);
  return (
    <>
      <path d={cam.path([[-73, 156, 0.4], [-3, 156, 0.4], [-3, 9, 0.4], [-73, 9, 0.4]])} fill={INK} opacity="0.24" />
      <path d={cam.sheet([-76, 156, 0], [1, 0, 0], [0, -1, 0]).round(0, 0, PW, PH, 2.4)} fill={INK} {...edge(2.6)} />
      <path d={steel.round(0, 0, PW, PH, 2.4)} fill={STEEL} {...edge(2.6)} />
      <path d={steel.round(PW - 3.4, 2, PW - 1.6, PH - 2, 0.8)} fill={STEEL_D} />
      {/* brushed steel */}
      <path d={steel.draw("M12 2.6 H46 M2.6 12 V34 M2.6 60 V88")} {...line(1.3, STEEL_L)} />
      {[[3.2, 3], [PW - 4.6, 3], [2.6, PH - 2.2], [PW - 3.4, PH - 2.2]].map(([u, v]) => <g key={`${u}${v}`}><path d={steel.disc(u, v, 1.3, 1.3, 14)} fill={STEEL_D} {...edge(0.8)} /><path d={steel.line([[u - 0.7, v + 0.5], [u + 0.7, v - 0.5]])} {...line(0.7)} /></g>)}

      {/* speech: slots for loudspeaker and microphone, its lamp, eye of the camera, light switch */}
      <path d={steel.round(7, 7, 38, 35, 2.4)} fill={STEEL_L} {...edge(1.7)} />
      {[11.6, 15.6, 19.6, 23.6, 27.6].map((v) => <path key={v} d={steel.line([[11, v], [34, v]])} {...line(2)} />)}
      {/* a voice: the slots light up one after another, softly */}
      {talk > 0 && [11.6, 15.6, 19.6, 23.6, 27.6].map((v, k) => { const half = (3 + 8 * (0.5 + 0.5 * Math.sin(t / 5.5 - k * 1.3))) * talk; return <path key={v} d={steel.line([[22.5 - half, v], [22.5 + half, v]])} {...line(1.1, BLUE_L)} opacity={talk} />; })}
      {[14, 18, 22, 26, 30].map((u) => <path key={u} d={steel.disc(u, 31.8, 0.7, 0.7, 10)} fill={INK} />)}
      <path d={steel.round(42, 6.4, 63, 20, 2.4)} fill="#232A38" {...edge(1.7)} />
      <path d={steel.disc(49.4, 13.2, 4.6)} fill="#11151E" stroke={GREY} strokeWidth="1.1" />
      <path d={steel.disc(49.4, 13.2, 2.5)} fill={BLUE_D} />
      <path d={steel.disc(48.2, 11.8, 0.9, 0.9, 12)} fill={PAPER} />
      <path d={steel.disc(58.6, 10.6, 1.5, 1.5, 14)} fill={tint("#5C2A2D", RED, talk)} />
      <path d={steel.disc(58.6, 15.8, 1.5, 1.5, 14)} fill={tint("#1F4A33", "#46D07C", hum)} />
      <path d={steel.disc(52.4, 29.4, 5.4)} fill={STEEL_L} {...edge(1.5)} />
      <path d={steel.disc(52.4, 29.4, 4.2)} fill={tint(YELLOW, "#FFF3C4", breath * 0.4)} {...edge(1)} />
      <path d={steel.draw("M51.4 31.4 H53.4 M51.6 32.4 H53.2 M51.2 30.5 C49.8 28.9 50.7 27 52.4 27 C54.1 27 55 28.9 53.6 30.5 Z")} {...line(0.9)} />

      {/* bells */}
      {ROWS.map((word, k) => {
        const v = ROW(k);
        const isOurs = k === 1;
        const glow = isOurs ? lit : 1;
        const down = isOurs ? press : 0;
        const button = isOurs ? rise : cap;
        const slide = isOurs ? (1 - way) * 62 : 0;
        const strip = (
          <>
            <path d={steel.round(PLATE_L + 1.4 + slide, v + 1.5, PLATE_R - 1.4 + slide, v + 8.7, 0.8)} fill={isOurs ? tint(PAPER, "#FFF1BF", lit) : "#FFF1BF"} {...(isOurs && way < 0.999 ? edge(1.5 * soften(way, 1, 0.9)) : {})} />
            <g transform={steel.lay((PLATE_L + PLATE_R) / 2 + slide, v + 7.45)}><Words size={6.7} spacing={0.5} fill={isOurs ? BLUE_D : INK}>{word}</Words></g>
          </>
        );
        return (
          <g key={word}>
            <path d={steel.round(PLATE_L, v, PLATE_R, v + 10.2, 1.6)} fill={isOurs ? tint("#7D8798", PAPER_D, way) : PAPER_D} {...edge(1.8)} />
            {isOurs && way < 0.98 && <path d={steel.line([[PLATE_L + 2, v + 1.8], [PLATE_R - 2, v + 1.8]])} {...line(1.3, "#5A6374")} />}
            {strip}
            {/* clear cover: a frame and two reflections over the strip */}
            <path d={steel.draw(`M${PLATE_L + 1.6} ${v + 8.6} V${v + 5} L${PLATE_L + 3.8} ${v + 1.6} H${PLATE_L + 6.4} L${PLATE_L + 2.4} ${v + 8.6} Z`)} fill={PAPER} opacity="0.5" />
            <path d={steel.round(PLATE_L, v, PLATE_R, v + 10.2, 1.6)} {...line(1.8)} />
            <path d={steel.disc(10.4, v + 5.1, 4.9)} fill={STEEL_D} {...edge(1.7)} />
            <path d={steel.disc(10.4, v + 5.1, 4.1)} fill={tint(tint("#B9C3D2", BLUE_L, glow * breath), YELLOW, down)} />
            <path d={cam.path([steel.to(10.4, v + 5.1), button.to(10.4, v + 5.1)], true)} {...line(6)} />
            <path d={button.disc(10.4, v + 5.1, 3.1)} fill={tint(STEEL_L, YELLOW_L, down)} {...edge(1.4)} />
            <path d={button.arc(10.4, v + 5.1, 2, 170, 280)} {...line(1, PAPER)} />
          </g>
        );
      })}
      {/* the ring that leaves the pressed button */}
      {[0, 9].map((late) => { const q = ((t % LOOP) - 64 - late) / 26; return q > 0 && q < 1 ? <path key={late} d={cap.disc(10.4, ROW(1) + 5.1, 4.6 + q * 9)} {...line(1.8, BLUE)} opacity={soften(q, 0, 0.2) * soften(q, 1, 0.35)} /> : null; })}

      {/* letter boxes: flap over the slot, name, lock */}
      {[0, 1, 2, 3].map((k) => {
        const [u, v] = [6 + (k % 2) * 30.2, 93.6 + Math.floor(k / 2) * 23.4];
        return (
          <g key={k}>
            <path d={steel.round(u, v, u + 27.4, v + 21, 1.6)} fill={STEEL_L} {...edge(1.4)} />
            <path d={steel.rect(u + 5, v + 2.7, u + 22.4, v + 4.4)} fill={INK} />

            <path d={steel.round(u + 3.4, v + 3.4, u + 24, v + 10.8, 1.1)} fill={STEEL} {...edge(1.2)} />
            <path d={steel.line([[u + 5.6, v + 5.2], [u + 17, v + 5.2]])} {...line(1, PAPER)} />
            <path d={steel.line([[u + 9, v + 9.4], [u + 18.4, v + 9.4]])} {...line(1.3, STEEL_D)} />
            <path d={steel.disc(u + 22.6, v + 16.3, 2, 2, 16)} fill={STEEL_D} {...edge(1.2)} />
            <path d={steel.draw(`M${u + 22.6} ${v + 15.3} V${v + 17.3}`)} {...line(0.9)} />
            {k === 0 || k === 3 ? (
              <g>
                <path d={steel.rect(u + 2.8, v + 13.2, u + 18, v + 19.4)} fill={RED} {...edge(1)} />
                <g transform={steel.lay(u + 10.4, v + 15.9)}><Words size={2.5} spacing={0.1} fill={PAPER}>BITTE KEINE</Words></g>
                <g transform={steel.lay(u + 10.4, v + 18.5)}><Words size={2.7} spacing={0.2} fill={PAPER}>WERBUNG</Words></g>
              </g>
            ) : (
              <g><path d={steel.rect(u + 2.8, v + 13.6, u + 18, v + 18.8)} fill={PAPER} {...edge(1)} /><path d={steel.line([[u + 5, v + 16.2], [u + 14, v + 16.2]])} {...line(1.1, GREY)} /></g>
            )}
          </g>
        );
      })}
    </>
  );
};


/** Box tree in a clay pot: leaves in rows round the ball. */
const pot = cam.turned([[0, 7], [1, 7.6], [12.6, 9.6]], 74, 20);
const rim = cam.turned([[12.6, 11], [17.5, 11.4]], 74, 20);
const leaves = Array.from({ length: 52 }, (_, i) => { const w = i * 2.4; const r = Math.sqrt((i + 0.5) / 52) * 10.4; return [Math.cos(w) * r, Math.sin(w) * r * 0.96, (w * 57.3) % 360, i % 4] as const; });
const PotPlant = ({ lean }: { lean: number }) => {
  const [bx, by] = cam.at([74, 17, 20]);
  return (
    <g>
      <path d={ground.disc(78, 19, 13, 7)} fill={INK} opacity="0.26" />
      <path d={`${pot.outline} ${rim.outline}`} fill={INK} {...edge(4)} />
      <path d={pot.outline} fill="#C8693F" />
      <path d={pot.skin(-10, 52)} fill="#96462A" />
      <path d={pot.down(140, 2, 9, 0.93)} {...line(1.8, "#EE9A6E")} />
      <path d={rim.outline} fill="#C8693F" {...edge(1.5)} />
      <path d={rim.skin(-6, 52)} fill="#96462A" />
      <path d={rim.ring(17.5, 0.98)} fill="#DE8A5E" />
      <path d={rim.ring(17.5, 0.8)} fill="#5B3A22" {...edge(1.4)} />
      <g transform={`rotate(${lean} ${bx} ${by})`}>
        <path d={`M${bx} ${by} V${by - 12}`} {...line(5)} />
        <path d={`M${bx} ${by - 1} V${by - 12}`} {...line(2, "#8A5A30")} />
        <circle cx={bx} cy={by - 22} r="14.4" fill={GREEN_D} {...edge(4)} />
        <circle cx={bx - 2.4} cy={by - 24.2} r="10.8" fill={GREEN} />
        {leaves.map(([x, y, w, k], i) => <ellipse key={i} cx={bx + x} cy={by - 22 + y} rx="1.9" ry="1" fill={x + y > 6 ? "#0F5E36" : k === 0 ? "#7ED6A3" : k === 1 ? "#3DB873" : GREEN_D} transform={`rotate(${w} ${bx + x} ${by - 22 + y})`} />)}
      </g>
    </g>
  );
};

export const DoorbellObject: Draw = ({ t }) => {
  const angle = doorAngle(t);
  const [light, hum] = [hallLight(t), buzzing(t)];
  const c = t % LOOP;
  const open = Math.min(1, angle / 60);
  const hole = wall.rect(U(DOOR_L), V(DOOR_T), U(DOOR_R), V(0));
  const mat = cam.sheet([18, 0.9, 8], [1, 0, 0], [0, 0, 1]);


  return (
    <g opacity={ease(t, 0, 5)}>
      <Pavement />
      <CutWall />
      <Stairs light={light} />
      <Leaf angle={angle} light={light} hum={hum} />
      {/* wall in front of it, with the opening left free */}
      <path d={cam.path([[DOOR_R, DOOR_T, 0], [DOOR_R, DOOR_T, RECESS], [DOOR_R, 0, RECESS], [DOOR_R, 0, 0]])} fill={RENDER_L} {...edge(1.4)} />
      <path d={cam.path([[DOOR_L, 0, RECESS], [DOOR_R, 0, RECESS], [DOOR_R, 0, 0], [DOOR_L, 0, 0]])} fill={STONE_L} {...edge(2)} />
      <path d={`${wall.rect(0, 0, WALL_R - WALL_L, WALL_T)} ${hole}`} fillRule="evenodd" fill={RENDER} stroke="none" />
      {speckles}
      {/* plinth of stone on both sides of the door */}
      {[[0, U(DOOR_L) - 4], [U(DOOR_R) + 4, WALL_R - WALL_L]].map(([a, b]) => <g key={a}><path d={wall.rect(a, V(8), b, V(0))} fill={STONE} {...edge(1.8)} /><path d={wall.line([[a + 2.4, V(6.2)], [b - 2.4, V(6.2)]])} {...line(1.2, STONE_L)} /></g>)}
      {/* stone frame round the door */}
      <path d={`${wall.draw(`M${U(DOOR_L) - 4} ${V(0)} V${V(DOOR_T + 4)} H${U(DOOR_R) + 4} V${V(0)} H${U(DOOR_R)} V${V(DOOR_T)} H${U(DOOR_L)} V${V(0)} Z`)}`} fill={STONE_L} {...edge(1.4)} />
      <path d={wall.draw(`M${U(DOOR_R) + 2.6} ${V(2)} V${V(DOOR_T + 2)}`)} {...line(1.2, STONE_D)} />
      <path d={wall.line([[0, WALL_T], [0, 0], [WALL_R - WALL_L, 0]])} {...line(1.6)} />
      {/* light that falls out on the step */}
      <path d={cam.path([[DOOR_L + 2, 0, 0], [DOOR_R - 1, 0, 0], [DOOR_R + 8, 0, 34], [DOOR_L + 16, 0, 34]])} fill={LAMP} opacity={0.75 * light * open} />
      {/* mat of coconut fibre */}
      <path d={mat.rect(1.6, 1.4, 43, 23)} fill={INK} opacity="0.24" />
      <path d={mat.round(0, 0, 41, 21, 1.6)} fill={COCO} {...edge(2.6)} />
      <path d={mat.round(2.6, 2.4, 38.4, 18.6, 1)} {...line(1.4, COCO_D)} />
      <path d={mat.draw("M5 -0.6 V0.8 M11 -0.6 V0.8 M17 -0.6 V0.8 M23 -0.6 V0.8 M29 -0.6 V0.8 M35 -0.6 V0.8")} {...line(1.2, "#D9A566")} />
      <g transform={mat.lay(20.5, 14.4)}><Words size={12} spacing={1.4} fill="#4A2D14">HALLO</Words></g>
      <SidePanel t={t} />

      {/* the strike in the frame hums: its lamp shines, and two rings run out over the frame */}
      {hum > 0 && [0, 0.5].map((late) => { const q = (((c - BUZZ[0]) / 30 + late) % 1 + 1) % 1; return <path key={late} d={wall.disc(U(DOOR_L) - 2.1, V(58), 2.4 + q * 4)} {...line(1.3, GREEN_D)} opacity={hum * soften(q, 0, 0.25) * soften(q, 1, 0.5)} />; })}
      <path d={wall.round(U(DOOR_L) - 3.6, V(64), U(DOOR_L) - 0.6, V(52), 0.6)} fill={STEEL} {...edge(1.2)} />
      <path d={wall.disc(U(DOOR_L) - 2.1, V(58), 1.1, 1.1, 14)} fill={tint("#1F4A33", "#46D07C", hum)} />
      <PotPlant lean={plantLean(t) * 1.6 + Math.sin(t / 30) * 0.7} />
    </g>
  );
};
