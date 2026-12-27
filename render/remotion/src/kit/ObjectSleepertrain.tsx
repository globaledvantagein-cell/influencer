import { Rod, Solid, Words, edge, line } from "./homeDrawing";
import { chance } from "./homeGarden";
import { type Spot, look, roundedPoints } from "./homeSpace";
import { Steam } from "./homeSteam";
import { type Draw, BLUE, INK, PAPER, RED, RED_D, YELLOW, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { CITY_FROM, bunkAt, curtainAt, dayAt, ladderAt, ladderOut, lampAt, rockAt, steamAt, trayAt, wayAt, wordAt } from "./sleepertrainMotion";
import { tint } from "./softSteps";

/** A compartment of a night train, cut open: bunks, ladder, window with night and sunrise. Movement: sleepertrainMotion.ts. */
const cam = look({ yaw: 24, pitch: 13, distance: 680, zoom: 1.13, target: [0, 44, 0], place: [100, 81.5] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const [WOOD, WOOD_D, WOOD_L] = ["#D98F4C", "#A96428", "#F2BD86"];
const [STEEL, STEEL_D, STEEL_L] = ["#C5CEDA", "#8C98A9", "#EEF2F7"];
const [X0, X1, Z0, Z1, HIGH] = [-56, 56, -38, 38, 98];

/* ---------------------------------------------------------------- rail, wheels, floor, walls */
const Track = ({ t }: { t: number }) => {
  const rail = cam.box([-64, -28.4, 33], [64, -23.6, 38]);
  const bed = cam.box([-67, -33, 25], [67, -28.6, 47]);
  const way = wayAt(t);
  const wheel = upright(36);
  return (
    <>
      {/* the sleepers pass within the frame of the ballast bed, so none ever ends in the open */}
      <path d={[bed.right, bed.front, bed.top].join(" ")} fill={INK} {...edge(3.4)} />
      <path d={bed.right} fill="#857D74" {...edge(1.1)} /><path d={bed.front} fill="#A49B90" {...edge(1.1)} /><path d={bed.top} fill="#C9C0B4" />
      <Own.clipPath id="track"><path d={bed.top} /></Own.clipPath>
      <Own.g clipPath="url(#track)">{range(10).map((i) => { const x = 76 - ((way + i * 15.6) % 156); return <path key={i} d={cam.path([[x, -28.6, 27], [x + 7, -28.6, 27], [x + 7, -28.6, 45], [x, -28.6, 45]])} fill="#8A6A4A" stroke="#5F452C" strokeWidth="0.9" />; })}</Own.g>
      <path d={bed.top} {...line(1.3)} />
      <Solid outer={3.6} inner={1} sides={[{ d: rail.right, fill: STEEL_D }, { d: rail.front, fill: STEEL_D }, { d: rail.top, fill: STEEL_L }]} />
      {[-36, -12, 14, 38].map((x) => (
        <g key={x}>
          <path d={wheel.disc(x, -14, 9.6, 9.6, 48)} fill="#4A5363" {...edge(3)} />
          <path d={wheel.disc(x, -14, 7, 7, 44)} fill={STEEL_D} {...edge(1)} />
          {range(4).map((i) => { const a = -way / 9.6 + (i * PI) / 2; return <path key={i} d={wheel.disc(x + 4.2 * cos(a), -14 + 4.2 * sin(a), 1.3, 1.3, 32)} fill="#4A5363" />; })}
          <path d={wheel.disc(x, -14, 2, 2, 32)} fill={STEEL_L} {...edge(1)} />
        </g>
      ))}
    </>
  );
};
const slab = cam.box([X0 - 4, -9, Z0 - 4], [X1, 0, Z1]);
const back = upright(Z0);
const side = cam.sheet([X0, 0, 0], [0, 0, 1], [0, 1, 0]);
const Room = ({ t }: { t: number }) => {
  const day = dayAt(t);
  const leftTop = cam.path([[X0 - 4, HIGH, Z0 - 4], [X0, HIGH, Z0], [X0, HIGH, Z1], [X0 - 4, HIGH, Z1]]);
  const backTop = cam.path([[X0 - 4, HIGH, Z0 - 4], [X1, HIGH, Z0 - 4], [X1, HIGH, Z0], [X0, HIGH, Z0]]);
  const leftEnd = cam.path([[X0 - 4, 0, Z1], [X0 - 4, HIGH, Z1], [X0, HIGH, Z1], [X0, 0, Z1]]);
  const backEnd = cam.path([[X1, 0, Z0], [X1, HIGH, Z0], [X1, HIGH, Z0 - 4], [X1, 0, Z0 - 4]]);
  const [wall, wallSide] = [tint("#B9B7C6", "#FBEFD9", day), tint("#A19FB4", "#EBDCC2", day)];
  return (
    <>
      <path d={[slab.right, slab.front, slab.top, leftTop, backTop, leftEnd, backEnd, back.rect(X0, 0, X1, HIGH), side.rect(Z0, 0, Z1, HIGH)].join(" ")} fill={INK} {...edge(4.6)} />
      <path d={slab.right} fill="#B9C3D0" {...edge(1.3)} /><path d={slab.front} fill={PAPER} {...edge(1.3)} />
      <path d={upright(Z1).rect(X0 - 4, -6.6, X1, -3.4)} fill={BLUE} />
      <path d={slab.front} {...line(1.3)} />
      <path d={slab.top} fill={tint("#3A4666", "#5B74A8", day)} {...edge(1.3)} />
      <path d={side.rect(Z0, 0, Z1, HIGH)} fill={wallSide} {...edge(1.3)} /><path d={back.rect(X0, 0, X1, HIGH)} fill={wall} {...edge(1.3)} />
      <path d={back.rect(X0, 0, X1, 26)} fill={tint("#6F7596", "#8FB4DA", day)} /><path d={back.line([[X0, 26], [X1, 26]])} {...line(1.2)} strokeLinecap="butt" />
      <path d={side.rect(Z0, 0, Z1, 26)} fill={tint("#5F6586", "#7C9FC6", day)} /><path d={side.line([[Z0, 26], [Z1, 26]])} {...line(1.2)} strokeLinecap="butt" />
      <path d={back.rect(X0, 0, X1, HIGH)} {...line(1.3)} />
      {/* the other cut edges are so narrow that they stay ink */}
      <path d={leftEnd} fill={STEEL} {...edge(1.2)} />
    </>
  );
};

/* ---------------------------------------------------------------- window and landscape */
const [W0, W1, V0, V1] = [-10, 46, 38, 78];
const GLASS = back.round(W0, V0, W1, V1, 6);
/** What passes outside, in the plane of the window: far hills, then trees or houses. */
const Landscape = ({ t }: { t: number }) => {
  const day = dayAt(t);
  const way = wayAt(t);
  const far = way * 0.3;
  const hill = (x: number) => 47.6 + 3.6 * sin((x + far) / 9) + 2 * sin((x + far) / 4.7 + 1);
  const spots = range(29).map((i): Spot => { const x = W0 - 1 + i * 2.1; return [x, hill(x)]; });
  const [sunX, sunY] = back.on(10, 44 + 20 * dayAt(t));
  const [moonX, moonY] = back.on(32, 69 + 14 * day);
  const things = range(90).map((i) => ({ i, x: W1 + 8 + i * 11.4 - way })).filter(({ x }) => x > W0 - 12 && x < W1 + 12);
  const near = (night: string, morning: string) => tint(night, morning, day);
  return (
    <>
      <Own.clipPath id="glass"><path d={GLASS} /></Own.clipPath>
      <Own.linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tint("#141C3F", "#7CC0F4", day)} /><stop offset="0.75" stopColor={tint("#33407A", "#FFD9A6", day)} /></Own.linearGradient>
      <Own.g clipPath="url(#glass)">
        <Own.path d={GLASS} fill="url(#sky)" />
        <path d={back.draw("M-3 50 L8 74 M2 50 L7 61")} {...line(1.3, PAPER)} opacity="0.35" />
        {range(13).map((i) => { const [x, y] = back.on(W0 + 6 + ((i * 17.3) % 40), 56 + 21 * chance(i + 3)); return <circle key={i} cx={x} cy={y} r={0.5 + 0.4 * chance(i)} fill="#FFF7D6" opacity={(1 - day) * (0.75 + 0.25 * sin(t / 24 + i * 2))} />; })}
        <circle cx={moonX} cy={moonY} r="4.6" fill="#FFF3C4" {...edge(1.3)} /><circle cx={moonX - 1.2} cy={moonY - 0.8} r="0.9" fill="#E3D08C" /><circle cx={moonX + 1.6} cy={moonY + 1.2} r="0.7" fill="#E3D08C" />
        {day > 0.02 && <circle cx={sunX} cy={sunY} r="6" fill={tint("#FF8A3C", YELLOW, day)} {...edge(1.4)} />}
        <path d={back.line([[W0 - 1, V0], ...spots, [W1 + 1, V0]], false)} fill={near("#27356B", "#7FC08A")} {...edge(1.3)} />
        {things.map(({ i, x }) => {
          const isHouse = i * 11.4 + W1 + 8 >= CITY_FROM + W1;
          const kind = Math.floor(chance(i + 40) * 3);
          if (!isHouse) return (
            <g key={i}>
              <path d={back.line([[x, 38], [x, 42]])} {...line(1.8)} />
              {kind === 0 ? <path d={back.disc(x, 45, 3.6, 4.4, 32)} fill={near("#1F4A4A", "#3FA35A")} {...edge(1.4)} /> : <path d={back.draw(`M${x - 3.6} 40.6 L${x} ${50 + 2 * chance(i)} L${x + 3.6} 40.6 Z`)} fill={near("#1B4344", "#2F8A50")} {...edge(1.4)} />}
            </g>
          );
          const isChurch = i % 6 === 2;
          const tall = isChurch ? 58 : 46 + 5 * chance(i + 9);
          const half = isChurch ? 2.6 : 4.2;
          const fill = ["#F3C9A6", "#F6E0A0", "#E9EEF5"][kind];
          const isTall = kind === 2 && !isChurch;
          return (
            <g key={i}>
              <path d={back.rect(x - half, 36, x + half, tall)} fill={near("#4A5080", fill)} {...edge(1.4)} />
              {isChurch ? <path d={back.draw(`M${x - 3.2} ${tall} L${x} ${tall + 12} L${x + 3.2} ${tall} Z`)} fill={near("#2F5A6B", "#5BAF9B")} {...edge(1.4)} />
                : !isTall && <path d={back.draw(`M${x - 4.9} ${tall} L${x} ${tall + 5} L${x + 4.9} ${tall} Z`)} fill={near("#6B4760", "#D9653B")} {...edge(1.4)} />}
              {(isChurch ? [[0, 4]] : isTall ? [[-1.8, 4], [1.8, 4], [-1.8, 8.4], [1.8, 8.4]] : [[-1.8, 4.4], [1.8, 4.4]]).map(([u, v]) => tall - v > 38 && <path key={`${u}${v}`} d={back.rect(x + u - 1.1, tall - v - 1.3, x + u + 1.1, tall - v + 1.3)} fill={near("#FFD66B", "#7FA9D6")} />)}
            </g>
          );
        })}
        {/* embankment */}
        <path d={back.rect(W0 - 1, V0 - 1, W1 + 1, 40.4)} fill={near("#22305A", "#8FD67C")} {...edge(1.2)} />
      </Own.g>
      {/* frame with one common line on either side */}
      <path d={GLASS} {...line(5.4)} /><path d={GLASS} {...line(2.8, STEEL_L)} />
    </>
  );
};
const Curtain = ({ t }: { t: number }) => {
  const sway = curtainAt(t);
  const front = upright(Z0 + 2);
  const low = (u: number) => u + sway * 0.8;
  return (
    <>
      <Rod d={front.line([[-15, 83.4], [52, 83.4]])} w={1.5} fill={STEEL} o={1.1} />
      <path d={front.draw(`M42 84 H51 Q51.6 60 ${low(52)} 34 Q${low(49.4)} 32.6 ${low(47)} 34 Q${low(44.6)} 32.6 ${low(42)} 34 Q41 60 42 84 Z`)} fill="#E2574C" {...edge(2.2)} />
      <path d={front.draw(`M45 81 Q44.8 60 ${low(45)} 37 M48.2 81 Q48.4 60 ${low(48.8)} 37`)} {...line(1.1, "#B23A31")} />
    </>
  );
};
/** Display above the window. */
const Display = ({ t }: { t: number }) => {
  const box = cam.box([0, 87.4, Z0], [38, 95, Z0 + 3]);
  return (
    <>
      <Solid outer={2.8} inner={1} sides={[{ d: box.right, fill: INK }, { d: box.front, fill: "#141C2B" }]} />
      {["Nachtzug", "Berlin Hbf"].map((word, i) => wordAt(t, i) > 0.02 && <g key={word} transform={words(19, 89, Z0 + 3)} opacity={wordAt(t, i)}><Words size={6.2} fill="#FFC24A" spacing={0.3}>{word}</Words></g>)}
    </>
  );
};

/* ---------------------------------------------------------------- bunks */
type Put = (u: number, h: number, z: number) => Vec3;
/** A bed plank turning on a hinge at the left wall: u away from the wall, h out of its upper face. */
const bunkPut = (y: number, degrees: number): Put => { const a = (degrees * PI) / 180; return (u, h, z) => [X0 + 1 + cos(a) * u - sin(a) * h, y + sin(a) * u + cos(a) * h, z]; };
const isSeen = (points: Vec3[]) => { const [p, q, r] = points.map(cam.at); return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; };
type Tones = { top: string; edgeOn: string; end: string; under?: string };
const Block = ({ put, from: [u0, h0, z0], till: [u1, h1, z1], tones, outer = 3, inner = 1 }: { put: Put; from: Vec3; till: Vec3; tones: Tones; outer?: number; inner?: number }) => {
  const faces: [string, Vec3[]][] = [
    [tones.top, [put(u0, h1, z0), put(u1, h1, z0), put(u1, h1, z1), put(u0, h1, z1)]],
    [tones.under ?? tones.edgeOn, [put(u0, h0, z1), put(u1, h0, z1), put(u1, h0, z0), put(u0, h0, z0)]],
    [tones.edgeOn, [put(u1, h1, z1), put(u1, h1, z0), put(u1, h0, z0), put(u1, h0, z1)]],
    [tones.end, [put(u0, h1, z1), put(u1, h1, z1), put(u1, h0, z1), put(u0, h0, z1)]],
  ];
  return <Solid outer={outer} inner={inner} sides={faces.filter(([, points]) => isSeen(points)).map(([fill, points]) => ({ d: cam.path(points), fill }))} />;
};
const DEEP = 34;
const [B0, B1] = [-36, 32];
const Bunk = ({ put, isUpper }: { put: Put; isUpper?: boolean }) => {
  const pillow = (h: number, inset: number) => roundedPoints(6 + inset, B0 + 2 + inset, DEEP - 6 - inset, B0 + 16 - inset, 3.4 - inset * 0.4).map(([u, z]) => put(u, h, z));
  const stripe = (z: number) => cam.path([put(1, 11.1, z), put(DEEP - 0.6, 11.1, z), put(DEEP - 0.6, 5.6, z)], true);
  const isOpen = isSeen([put(0, 11, 0), put(DEEP, 11, 0), put(DEEP, 11, 9)]);
  return (
    <>
      <Block put={put} from={[0, 0, B0]} till={[DEEP, 4, B1]} tones={{ top: WOOD_L, edgeOn: WOOD, end: WOOD_D, under: WOOD }} outer={3.8} inner={1.2} />
      {isOpen && (
        <>
          <Block put={put} from={[1, 4, B0 + 1]} till={[DEEP - 1.6, 8.4, B1 - 1]} tones={{ top: PAPER, edgeOn: "#D5DEE9", end: "#BFCBD9" }} outer={2.4} />
          <path d={cam.silhouette([...pillow(8.4, 0), ...pillow(12.4, 1.6)])} fill="#D5DEE9" {...edge(2.4)} />
          <path d={cam.path(pillow(12.4, 1.8))} fill={PAPER} />
          <Block put={put} from={[0.6, 5, -10]} till={[DEEP - 0.6, 11, B1 - 0.4]} tones={{ top: "#4F8DF0", edgeOn: "#2B6BE0", end: "#1F55BC" }} outer={2.8} inner={1} />
          <path d={cam.path([put(0.8, 11.1, -9.6), put(DEEP - 0.8, 11.1, -9.6), put(DEEP - 0.8, 11.1, -3), put(0.8, 11.1, -3)])} fill={PAPER} {...edge(1)} />
          <path d={cam.path([put(DEEP - 0.5, 11, -9.6), put(DEEP - 0.5, 11, -3), put(DEEP - 0.5, 5.2, -3), put(DEEP - 0.5, 5.2, -9.6)])} fill="#D5DEE9" {...edge(1)} />
          {[8, 20].map((z) => <path key={z} d={stripe(z)} {...line(1.5, "#A9C9FF")} />)}
        </>
      )}
      {isUpper && <><Rod d={cam.path([put(DEEP - 1, 4, -28), put(DEEP - 1, 18, -28), put(DEEP - 1, 18, -4), put(DEEP - 1, 4, -4)], true)} w={1.7} fill={STEEL} shine={PAPER} o={1.1} /><Rod d={cam.path([put(DEEP - 1, 11.4, -27), put(DEEP - 1, 11.4, -5)], true)} w={1.3} fill={STEEL} o={1} /></>}
    </>
  );
};
const [LOW, UP] = [16, 61];
const LAMPS = [39, 88];
const lampSpot = (y: number) => cam.at([X0 + 4, y, -24]);
/** Light of both lamps on the walls only; the corner of the room stays black in it. */
const LampLight = ({ t }: { t: number }) => (
  <>
    <Own.clipPath id="walls"><path d={`${side.rect(Z0, 26, Z1, HIGH)} ${back.rect(X0, 26, X1, HIGH)}`} /></Own.clipPath>
    <Own.g clipPath="url(#walls)">
      {LAMPS.map((y) => <Own.circle key={y} cx={lampSpot(y)[0] + 3} cy={lampSpot(y)[1] + 3} r="22" fill="url(#lamplight)" opacity={lampAt(t)} />)}
    </Own.g>
    {/* the light lies under the lines */}
    <path d={`${side.rect(Z0, 26, Z1, HIGH)} ${back.rect(X0, 26, X1, HIGH)}`} {...line(1.5)} />
  </>
);
const Lamp = ({ y, t }: { y: number; t: number }) => {
  const [x, v] = lampSpot(y);
  return <g transform={`translate(${x.toFixed(2)} ${v.toFixed(2)})`}><path d="M-3 -3 H1" {...line(3.4)} /><path d="M-3 -3 H1" {...line(1.3, STEEL)} /><path d="M0 -6 C5 -6 6.6 -2.4 6.8 1 H-3.4 C-3.4 -3 -2.4 -6 0 -6 Z" fill={tint("#C9B98F", "#FFD24A", lampAt(t))} {...edge(1.9)} /></g>;
};
const Ladder = ({ t }: { t: number }) => {
  const a = bunkAt(t);
  const [ex, ey] = bunkPut(UP, a)(DEEP + 1.4, -2.4, 0);
  // pushed together it lies under the plank; once the bunk is level it swings down and is drawn out to the floor
  const angle = (a + 180 + (101 - a) * ladderAt(t)) * (PI / 180);
  const long = 29 + 30.6 * ladderOut(t);
  const at = (s: number, z: number): Vec3 => [ex + cos(angle) * s * long, ey + sin(angle) * s * long, z];
  const [z0, z1] = [10, 23];
  return (
    <>
      <path d={flat(0.2).disc(-10, 18, 6 * ladderAt(t), 9 * ladderAt(t), 36)} fill={INK} opacity="0.18" />
      {range(5).map((i) => <Rod key={i} d={cam.path([at(0.14 + i * 0.18, z0), at(0.14 + i * 0.18, z1)], true)} w={2} fill={STEEL} shine={PAPER} o={1.1} />)}
      {[z0, z1].map((z) => <Rod key={z} d={cam.path([at(-0.03, z), at(1, z)], true)} w={2.3} fill={STEEL} shine={PAPER} o={1.3} />)}
    </>
  );
};

/* ---------------------------------------------------------------- table with breakfast, suitcase */
const TABLE = 32;
const Table = ({ t }: { t: number }) => {
  const top = cam.box([2, TABLE - 2.4, Z0], [34, TABLE, -14]);
  const shown = trayAt(t);
  const slide = 60 * (1 - shown);
  const [x, y] = cam.at([17 + slide, TABLE + 1 + 4 * sin(shown * PI), -26]);
  return (
    <>
      {/* a folding table: it hangs on the wall and has no leg */}
      <path d={flat(0.2).disc(19, -25, 16, 9, 36)} fill={INK} opacity="0.16" />
      <Solid outer={3.4} inner={1.1} sides={[{ d: top.right, fill: WOOD_D }, { d: top.front, fill: WOOD }, { d: top.top, fill: WOOD_L }]} />
      {/* it glides in from behind the end of the wall */}
      <Own.clipPath id="within"><path d={back.rect(X0 - 20, -10, X1 - 0.4, HIGH + 10)} /></Own.clipPath>
      {shown > 0.01 && (
        <Own.g clipPath="url(#within)"><g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(0.9) rotate(5)`}>
          <path d="M-15.6 -1 C-15.6 -5.6 -14 -6 -11 -6 H11 C14 -6 15.6 -5.6 15.6 -1 C15.6 1.6 14 2 11 2 H-11 C-14 2 -15.6 1.6 -15.6 -1 Z" fill={PAPER} {...edge(2.2)} /><path d="M-12.6 -0.2 H12.6" {...line(1, "#C3D0E0")} />
          <path d="M-3.6 -10.6 C1.4 -11.4 1.4 -5 -4 -5.2" {...line(3.4)} /><path d="M-3.6 -10.6 C1.4 -11.4 1.4 -5 -4 -5.2" {...line(1.3, RED)} />
          <path d="M-11.4 -13 L-10.8 -3.6 C-9 -2.2 -5.4 -2.2 -3.6 -3.6 L-3 -13 Z" fill={RED} {...edge(2)} /><path d="M-9.6 -11 L-9.2 -5" {...line(1.1, "#FF9C95")} /><ellipse cx="-7.2" cy="-13" rx="4.2" ry="1.3" fill="#5E2F14" {...edge(1.2)} />
          <path d="M1.8 -3.4 C1.4 -9.4 13 -9.4 12.6 -3.4 C11.8 -1.6 2.6 -1.6 1.8 -3.4 Z" fill="#D98F3E" {...edge(1.9)} /><path d="M4 -6 C6 -7.2 8.6 -7.2 10.4 -6 C8.6 -5.2 6 -5.2 4 -6 Z" fill="#F6C67E" stroke="#A9621F" strokeWidth="0.6" />
        </g></Own.g>
      )}
      {steamAt(t) > 0.01 && <Steam id="tea" from={[x - 7, y - 14]} high={17} power={0.9 * steamAt(t)} t={t} wide={2.1} tone={PAPER} />}
    </>
  );
};
const Suitcase = ({ t }: { t: number }) => {
  const [x0, x1, z0, z1] = [26, 47, 12, 24];
  const box = cam.box([x0, 3, z0], [x1, 28, z1]);
  const front = upright(z1);
  const rock = 0.5 * rockAt(t);
  const [px, py] = cam.at([36, 2, z1]);
  return (
    <g transform={`rotate(${rock.toFixed(2)} ${px.toFixed(2)} ${py.toFixed(2)})`}>
      <path d={flat(0.2).draw("M25 26 H50 L56 14 H46 Z")} fill={INK} opacity="0.2" />
      {[[x0 + 3, z1 - 1], [x1 - 3, z1 - 1], [x1 - 1.4, z0 + 2]].map(([x, z]) => { const [a, b] = cam.at([x, 1.8, z]); return <circle key={`${x}`} cx={a} cy={b} r="2.1" fill="#4A5363" {...edge(1.7)} />; })}
      <Rod d={cam.path([[x0 + 5, 27, 18], [x0 + 5, 34, 18], [x1 - 5, 34, 18], [x1 - 5, 27, 18]], true)} w={1.8} fill={STEEL} shine={PAPER} o={1.2} />
      <Solid outer={3.8} inner={1.2} sides={[{ d: box.right, fill: "#C98A10" }, { d: box.top, fill: "#FFE08A" }, { d: box.front, fill: YELLOW }]} />
      {[31, 36.4, 41.8].map((x) => <path key={x} d={front.line([[x, 6], [x, 25.4]])} {...line(1.2, "#D99A17")} />)}
      <path d={front.disc(32, 20, 4.4, 4.4, 36)} fill={PAPER} {...edge(1.1)} /><path d={front.draw("M32 17.4 C28.4 20 30 22.8 32 21.2 C34 22.8 35.6 20 32 17.4 Z")} fill={RED} stroke={RED_D} strokeWidth="0.5" />
      <path d={front.round(36.4, 9, 44.6, 14.6, 0.8)} fill="#8FD0F5" {...edge(1)} />
    </g>
  );
};

export const SleepertrainObject: Draw = ({ t }) => {
  const upper = bunkPut(UP, bunkAt(t));
  const isUnderSeen = isSeen([upper(0, 0, B1), upper(DEEP, 0, B1), upper(DEEP, 0, B0)]);
  return (
    <g opacity={ease(t, 0, 4)}>
      <Own.radialGradient id="lamplight"><stop offset="0" stopColor="#FFE9A6" stopOpacity="0.95" /><stop offset="0.5" stopColor="#FFE08A" stopOpacity="0.4" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></Own.radialGradient>
      <Track t={t} />
      <g transform={`translate(0 ${(0.5 * rockAt(t)).toFixed(3)}) rotate(${(0.35 * rockAt(t + 14)).toFixed(3)} 100 170)`}>
        <Room t={t} />
        <LampLight t={t} />
        <Landscape t={t} />
        <Curtain t={t} />
        <Display t={t} />
        <Table t={t} />
        <Lamp y={LAMPS[0]} t={t} />
        <Bunk put={bunkPut(LOW, 0)} />
        <Lamp y={LAMPS[1]} t={t} />
        {!isUnderSeen && <Ladder t={t} />}
        <Bunk put={upper} isUpper />
        {isUnderSeen && <Ladder t={t} />}
        <Suitcase t={t} />
      </g>
    </g>
  );
};
