import { KETTLE, MUGS, bulbAt, coverAt, flapAt, fullAt, glowAt, heartSwing, insideAt, kettleSteam, ladleAt, starTurn, steamAt, streamAt, tiltAt } from "./christmasmarketMotion";
import { Body, Rod, Solid, Words, edge, line } from "./homeDrawing";
import { chance } from "./homeGarden";
import { type Profile, type Spot, look, trace } from "./homeSpace";
import { Steam } from "./homeSteam";
import { type Draw, BLUE, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/** A stall on the Christmas market: hut of boards with a flap, mulled wine, gingerbread hearts, lights, snow. 40 units = 1 m. Movement: christmasmarketMotion.ts. */
const cam = look({ yaw: -17, pitch: 11, distance: 640, zoom: 1.04, target: [0, 60, -6], place: [100, 98] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const [WOOD, WOOD_D, WOOD_DD, WOOD_L] = ["#B9763F", "#8A5228", "#5E3518", "#D9A068"];
const [SNOW, SNOW_D, SNOW_DD] = ["#FFFFFF", "#D7E6F6", "#B3CCE6"];
const [COPPER, COPPER_D, COPPER_L] = ["#D9774A", "#A34E2B", "#FFC09B"];
const HALF = 58;
const BACK = -50;
const ground = flat(0);

/* ---------------------------------------------------------------- square with snow */
const stage = cam.box([-76, -9, -56], [76, 0, 44]);
const lipOf = (from: number, till: number, n: number, seed: number) => {
  const step = (till - from) / n;
  return `M${from} 0 V-3 ${range(n).map((i) => `Q${from + (i + 0.5) * step} ${-4.6 - 2.6 * chance(i + seed)} ${from + (i + 1) * step} ${i === n - 1 ? -3 : -2.6}`).join(" ")} V0 Z`;
};
const Square = () => (
  <>
    <Solid outer={4.8} inner={1.5} sides={[{ d: stage.left, fill: "#A9A295" }, { d: stage.front, fill: "#8C8579" }, { d: stage.top, fill: "#F1F6FC" }]} />
    {range(11).map((i) => <path key={i} d={upright(44).line([[-66 + i * 13.4, -6.4], [-66 + i * 13.4, -7.6]])} {...line(1, "#6F695F")} />)}
    <path d={cam.sheet([-76, 0, 0], [0, 0, 1], [0, 1, 0]).draw(lipOf(-56, 44, 7, 3))} fill={SNOW_D} {...edge(1.2)} />
    <path d={upright(44).draw(lipOf(-76, 76, 11, 9))} fill="#E6EFF9" {...edge(1.2)} />
    {/* paving that looks out of the snow where many people stood */}
    {[[-34, 26], [-22, 30], [-10, 25], [2, 31], [14, 26], [26, 30], [-28, 36], [-4, 37], [20, 37]].map(([x, z], i) => <path key={i} d={ground.round(x, z, x + 9, z + 5, 1.6)} fill={i % 2 ? "#B9B2A5" : "#C9C3B7"} stroke="#A39C90" strokeWidth="0.8" />)}
    <path d={ground.disc(4, 14, 66, 14, 48)} fill="#BFD3E9" opacity="0.6" />
  </>
);

/* ---------------------------------------------------------------- the hut */
const [COUNTER, HEAD] = [38, 80]; // lower and upper edge of the opening
const [OPEN0, OPEN1] = [-50, 50];
const front = upright(0);
const side = cam.sheet([-HALF, 0, 0], [0, 0, 1], [0, 1, 0]);
const OPENING = front.rect(OPEN0, COUNTER, OPEN1, HEAD);
const Planks = ({ y0, y1 }: { y0: number; y1: number }) => <>{range(Math.round((y1 - y0) / 7) - 1).map((i) => <path key={i} d={front.line([[-HALF + 1.4, y0 + (i + 1) * 7], [HALF - 1.4, y0 + (i + 1) * 7]])} {...line(0.9, WOOD_D)} />)}</>;
const Walls = () => (
  <>
    <path d={cam.path([[-HALF, 0, BACK], [-HALF, 84, BACK], [-HALF, 84, 0], [0, 117, 0], [HALF, 84, 0], [HALF, 0, 0], [-HALF, 0, 0]])} fill={INK} {...edge(4.6)} />
    <path d={side.rect(BACK, 0, 0, 84)} fill={WOOD_D} {...edge(1.4)} />
    {range(7).map((i) => <path key={i} d={side.line([[BACK + 7 + i * 6.4, 1], [BACK + 7 + i * 6.4, 83]])} {...line(0.9, WOOD_DD)} />)}
    <path d={side.rect(-38, 44, -14, 66)} fill="#F6C56B" {...edge(1.8)} /><path d={side.line([[-37, 55], [-15, 55]])} {...line(1.2)} />
  </>
);
const inside = upright(BACK + 6);
/** What one sees through the opening: back wall with a shelf of mugs, a lamp, warm light. */
const mugAt = (x: number, y: number, fill: string, key: string) => <g key={key}><path d={inside.arc(x + 4, y + 4, 2.4, -90, 90)} {...line(2)} /><path d={inside.round(x - 4, y, x + 4, y + 8, 1.2)} fill={fill} {...edge(1.3)} /></g>;
const Interior = ({ t }: { t: number }) => {
  const glow = glowAt(t);
  return (
    <>
      <Own.clipPath id="opening"><path d={OPENING} /></Own.clipPath>
      <Own.g clipPath="url(#opening)">
        <path d={OPENING} fill={tint("#3A2412", "#E8A24C", glow)} />
        {range(12).map((i) => <path key={i} d={inside.line([[-70 + i * 11, 0], [-70 + i * 11, 100]])} {...line(1, tint("#24150A", "#C27E35", glow))} />)}
        <path d={cam.path([[OPEN1, 0, 0], [OPEN1, 100, 0], [HALF - 2, 100, BACK + 6], [HALF - 2, 0, BACK + 6]])} fill={tint("#2C1A0C", "#C27E35", glow)} {...edge(1.2)} />
        {/* lamp under the ridge */}
        <Own.radialGradient id="lamp"><stop offset="0" stopColor="#FFF3C4" stopOpacity="0.95" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></Own.radialGradient>
        <Own.path d={upright(-24).disc(2, 72, 40, 26, 44)} fill="url(#lamp)" opacity={glow} />
        <path d={inside.rect(-62, 58, 50, 60.4)} fill={tint("#5E3518", WOOD_L, glow)} {...edge(1.2)} />
        {[RED, BLUE, GREEN, RED, YELLOW, BLUE, GREEN, RED].map((fill, i) => mugAt(-50 + i * 12.4, 60.6, tint(INK, fill, 0.3 + 0.7 * glow), `m${i}`))}
      </Own.g>
      <path d={OPENING} {...line(1.6)} />
    </>
  );
};
const HEART = "M0 -4.2 C-2.6 -10 -11 -8.6 -10.4 -1.4 C-9.8 4.6 -3.4 7.8 0 11.4 C3.4 7.8 9.8 4.6 10.4 -1.4 C11 -8.6 2.6 -10 0 -4.2 Z";
const HEARTS = [{ x: -40, long: 11, size: 0.84, rim: "#7FD0F0" }, { x: -19, long: 8.6, size: 1, rim: PAPER }, { x: 2, long: 11, size: 0.8, rim: "#FF9EB8" }, { x: 43, long: 10, size: 0.74, rim: "#FFE08A" }];
const Hearts = ({ t }: { t: number }) => (
  <>
    {HEARTS.map(({ x, long, size, rim }, i) => (
      <g key={x} transform={words(x, HEAD - 1, -4)}>
        <g transform={`rotate(${heartSwing(t, i).toFixed(2)})`}>
          <path d={`M0 0 L-2.4 ${long} M0 0 L2.4 ${long}`} {...line(1.9)} /><path d={`M0 0 L-2.4 ${long} M0 0 L2.4 ${long}`} {...line(0.9, PAPER)} />
          <g transform={`translate(0 ${long + 7 * size}) scale(${size})`}>
            <path d={HEART} fill={INK} {...edge(2.8 / size)} /><path d={HEART} fill="#8A4B22" />
            <path d={HEART} transform="translate(0 -0.1) scale(0.84)" {...line(2.5, rim)} strokeDasharray="0.1 2.95" />
            {i === 1 ? <><g transform="translate(0 1.3)"><Words size={4.2} fill={PAPER} spacing={0.1}>Frohes</Words></g><g transform="translate(0 5.5)"><Words size={4.2} fill={PAPER} spacing={0.1}>Fest</Words></g></>
              : <>{range(5).map((k) => <circle key={k} cx={2 * sin((k * 2 * PI) / 5)} cy={0.4 - 2 * cos((k * 2 * PI) / 5)} r="1.5" fill={rim} />)}<circle cy="0.4" r="1.1" fill={YELLOW} /></>}
          </g>
        </g>
      </g>
    ))}
  </>
);
const Front = () => (
  <>
    <path d={`${front.rect(-HALF, 0, HALF, COUNTER)} ${front.rect(-HALF, COUNTER, OPEN0, 84)} ${front.rect(OPEN1, COUNTER, HALF, 84)} ${front.rect(OPEN0, HEAD, OPEN1, 84)}`} fill={WOOD} />
    <Planks y0={0} y1={35} />
    {[-HALF, OPEN1].map((x) => <path key={x} d={front.rect(x, 0, x + HALF - OPEN1, 84)} fill={WOOD_D} {...edge(1.4)} />)}
    <path d={front.draw(`M${-HALF} 84 L0 117 L${HALF} 84 Z`)} fill={WOOD_L} {...edge(1.4)} />
    {range(9).map((i) => { const x = -40 + i * 10; return <path key={i} d={front.line([[x, 85], [x, 113 - Math.abs(x) * 0.57]])} {...line(0.9, WOOD)} />; })}
    <path d={front.rect(-HALF, 79.6, HALF, 85)} fill={WOOD_D} {...edge(1.4)} />
    {/* board with the word, no price */}
    <path d={upright(1.4).round(-28, 8, 28, 29, 2)} fill={WOOD_DD} {...edge(2.4)} /><path d={upright(1.4).round(-25.6, 10.4, 25.6, 26.6, 1)} fill="#2B4A3C" {...edge(0.9)} />
    <g transform={words(0, 14.4, 1.4)}><Words size={12} fill="#FFF3D6" spacing={0.6}>Glühwein</Words></g>
  </>
);

/* ---------------------------------------------------------------- counter and what stands on it */
const board = cam.box([-60, COUNTER - 4, -12], [60, COUNTER, 13]);
const top = flat(COUNTER);
const CONE = ["#E2372F", PAPER, "#E2372F"];
const Counter = ({ t }: { t: number }) => {
  const shift = insideAt(t);
  const pot: Profile = [[0, 10.4], [2, 12.4], [13, 13], [14, 14], [15.6, 14]];
  const kettle = cam.turned(pot, KETTLE[0], KETTLE[2] + shift, COUNTER);
  const [kx, ky] = cam.at([KETTLE[0] - 3, 57, KETTLE[2] + shift]);
  const [bx, by, bz] = ladleAt(t);
  const [lx, ly] = cam.at([bx, by, bz + shift]);
  const tilt = -62 * tiltAt(t);
  const isDipped = by < 58 && Math.abs(bx - KETTLE[0]) < 4;
  const ladle = (
    <g transform={`translate(${lx.toFixed(2)} ${ly.toFixed(2)}) rotate(${tilt.toFixed(2)})`}>
      <Rod d="M4.4 -0.4 L8.6 -14.6 C9 -17 12 -16.6 11.4 -14" w={1.7} fill="#C3CBD7" shine={PAPER} o={1} />
      <path d="M-5 0 C-5 6.4 5 6.4 5 0 Z" fill="#C3CBD7" {...edge(2)} /><ellipse rx="5" ry="1.5" fill="#8E1F3C" {...edge(1)} /><path d="M-3.4 2 C-3 3.4 -2 4 -1 4.2" {...line(1, PAPER)} />
    </g>
  );
  return (
    <>
      <path d={front.rect(-56, COUNTER - 9, 56, COUNTER - 4)} fill={INK} opacity="0.2" />
      <Solid outer={3.8} inner={1.3} sides={[{ d: board.left, fill: WOOD_DD }, { d: board.front, fill: WOOD }, { d: board.top, fill: WOOD_L }]} />
      <path d={top.line([[-56, 9.6], [-20, 9.6]])} {...line(0.9, WOOD)} /><path d={top.line([[-10, -6], [56, -6]])} {...line(0.9, WOOD)} />
      {/* cones of paper with almonds, in a rack; as long as they stand inside the post hides them */}
      <Own.clipPath id="behind-post"><path d={front.rect(OPEN0 + 0.8, COUNTER - 12, 80, HEAD + 10)} /></Own.clipPath>
      <Own.g clipPath="url(#behind-post)">
      {CONE.map((fill, i) => {
        const [x, y] = cam.at([-41 + i * 9.4, COUNTER, 3 + shift]);
        return (
          <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
            {[[-2.4, -13.4], [0.4, -14.6], [2.8, -13.2], [-0.8, -12.4], [1.6, -12.2]].map(([a, b]) => <ellipse key={a} cx={a} cy={b} rx="1.9" ry="1.5" fill="#9A5A2B" {...edge(0.9)} />)}
            <path d="M-4.6 -12.4 L0 1.4 L4.6 -12.4 C2 -10.8 -2 -10.8 -4.6 -12.4 Z" fill={fill} {...edge(1.9)} /><path d="M-1.6 -6 L2.4 -9.6 M-0.6 -2.4 L1.4 -4.4" {...line(1.3, i === 1 ? RED : PAPER)} />
          </g>
        );
      })}
      <Solid outer={2.4} inner={0.9} sides={(() => { const b = cam.box([-47, COUNTER, -1 + shift], [-17, COUNTER + 5, 9 + shift]); return [{ d: b.left, fill: WOOD_DD }, { d: b.front, fill: WOOD_D }, { d: b.top, fill: WOOD }]; })()} />
      </Own.g>
      {/* kettle */}
      <path d={top.disc(KETTLE[0] + 4, KETTLE[2] + 2 + shift, 17, 9, 40)} fill={INK} opacity="0.2" />
      {[0, 180].map((a) => { const [x, y] = kettle.spot(10, a); return <circle key={a} cx={x + (a ? -1.6 : 1.6)} cy={y} r="2.6" {...line(3)} />; })}
      {[0, 180].map((a) => { const [x, y] = kettle.spot(10, a); return <circle key={a} cx={x + (a ? -1.6 : 1.6)} cy={y} r="2.6" {...line(1.1, YELLOW)} />; })}
      <Body d={kettle.outline} fill={COPPER} w={3.6} />
      <path d={kettle.skin(2, 44, 0, 13)} fill={COPPER_D} /><path d={kettle.skin(128, 146, 1.6, 12)} fill={COPPER_L} />
      <path d={kettle.hoop(13)} {...line(1.1)} />
      <path d={kettle.ring(15.6, 0.9)} fill="#5E2A18" {...edge(1)} /><path d={kettle.ring(14.8, 0.82)} fill="#8E1F3C" />
      <path d={kettle.hoop(5)} {...line(0.8, COPPER_D)} />
      {isDipped && ladle}
      {isDipped && <><path d={`M${trace(range(21).map((i) => kettle.spot(15.6, i * 9, 0.95)), true).slice(1)} L${trace(range(21).map((i) => kettle.spot(12, 180 - i * 9, 0.95)), true).slice(1)} Z`} fill={COPPER} /><path d={kettle.skin(-6, 44, 10, 13)} fill={COPPER_D} /><path d={kettle.skin(128, 146, 10, 12)} fill={COPPER_L} /><path d={kettle.hoop(15.6)} {...line(1.6)} /><path d={kettle.hoop(13)} {...line(1.1)} /></>}
      <Steam id="kettle-a" from={[kx, ky - 1]} high={24} power={kettleSteam(t)} t={t} wide={2.6} />
      <Steam id="kettle-b" from={[kx + 8, ky]} high={20} power={0.8 * kettleSteam(t)} t={t + 50} wide={2.2} />
      {/* mugs */}
      {MUGS.map(([x, , z], i) => <Mug key={x} t={t} i={i} x={x} z={z + shift} fill={i ? BLUE : RED} shade={i ? "#1554C0" : RED_D} />)}
      {!isDipped && ladle}
    </>
  );
};
const MUG: Profile = [[0, 5], [1, 5.6], [11, 5.8]];
const Mug = ({ t, i, x, z, fill, shade }: { t: number; i: number; x: number; z: number; fill: string; shade: string }) => {
  const mug = cam.turned(MUG, x, z, COUNTER);
  const [a, b] = [mug.spot(9, 0), mug.spot(3, 0)];
  const ear = `M${a[0] - 0.4} ${a[1]} C${a[0] + 5.6} ${a[1] - 0.6} ${b[0] + 5.8} ${b[1] + 0.8} ${b[0] - 0.4} ${b[1]}`;
  const full = fullAt(t, i);
  const slice = soften(steamAt(t, i), 0.12, 0.7); // the slice of orange comes up when the stream has stopped
  const [sx, sy] = mug.spot(11, 90, 0);
  const stream = streamAt(t, i);
  // the stream starts at the lip of the tilted ladle
  const [ox, oy] = cam.at(ladleAt(t));
  const lean = (62 * tiltAt(t) * PI) / 180;
  const [px, py] = [ox - 4.6 * cos(lean), oy + 4.6 * sin(lean)];
  const bright = kettleSteam(t);
  return (
    <>
      <path d={top.disc(x + 2.4, z + 1, 7.4, 4, 36)} fill={INK} opacity="0.2" />
      <path d={ear} {...line(4.2)} /><path d={ear} {...line(1.7, shade)} />
      <Body d={mug.outline} fill={fill} w={3} /><path d={mug.skin(-6, 42)} fill={shade} /><path d={mug.down(142, 2, 9, 0.9)} {...line(1.2, PAPER)} opacity="0.75" />
      {/* a white fir tree on it */}
      <g transform={words(x - 0.6, COUNTER + 2.2, z + 5.8)}><path d="M0 -6.4 L2 -3.6 H1 L2.8 -1 H-2.8 L-1 -3.6 H-2 Z" fill={PAPER} /></g>
      <path d={mug.ring(11, 0.86)} fill={tint(i ? "#0F3F92" : "#7A1016", "#8E1F3C", full)} stroke={INK} strokeWidth="1" />
      {slice > 0.05 && <ellipse cx={sx + 1} cy={sy} rx={2.6 * slice} ry={0.72 * slice} fill="#FFA53C" stroke="#D9742A" strokeWidth="0.5" />}
      {stream > 0.02 && <path d={`M${px.toFixed(2)} ${py.toFixed(2)} Q${(px - 0.6).toFixed(2)} ${((py + sy) / 2).toFixed(2)} ${(sx - 0.4).toFixed(2)} ${(sy - 0.4).toFixed(2)}`} {...line(1.9 * stream, "#8E1F3C")} />}
      <Steam id={`mug-${i}`} from={[sx, sy - 1]} high={18} power={steamAt(t, i) * bright} t={t + i * 33} wide={1.9} />
    </>
  );
};

/* ---------------------------------------------------------------- flap, roof, lights */
const LONG = 41;
const Flap = ({ t }: { t: number }) => {
  const a = (flapAt(t) * PI) / 180;
  const put = (x: number, down: number, out = 0): Vec3 => [x, HEAD + 0.6 - cos(a) * down + sin(a) * out, 1 + sin(a) * down + cos(a) * out];
  const quad = (out: number) => cam.path([put(OPEN0 - 1, 0, out), put(OPEN1 + 1, 0, out), put(OPEN1 + 1, LONG, out), put(OPEN0 - 1, LONG, out)]);
  const rim = cam.path([put(OPEN0 - 1, LONG, 0), put(OPEN1 + 1, LONG, 0), put(OPEN1 + 1, LONG, 2.6), put(OPEN0 - 1, LONG, 2.6)]);
  const end = cam.path([put(OPEN0 - 1, 0, 0), put(OPEN0 - 1, LONG, 0), put(OPEN0 - 1, LONG, 2.6), put(OPEN0 - 1, 0, 2.6)]);
  return (
    <>
      {[OPEN0 + 2, OPEN1 - 2].map((x) => <Rod key={x} d={cam.path([[x, 56, 1], put(x, 26)], true)} w={1.5} fill="#A9B4C4" o={0.9} />)}
      <path d={`${end} ${rim} ${quad(2.6)}`} fill={INK} {...edge(3.8)} />
      <path d={end} fill={WOOD_DD} {...edge(1)} /><path d={quad(2.6)} fill={tint(WOOD_L, SNOW, coverAt(t))} {...edge(1.2)} />
      {[1, 2, 3, 4, 5].map((i) => <path key={i} d={cam.path([put(OPEN0 + 2, (i * LONG) / 6, 2.6), put(OPEN1 - 2, (i * LONG) / 6, 2.6)], true)} {...line(1.1, tint(WOOD, "#E3EEF9", coverAt(t)))} opacity={soften(flapAt(t), 84, 50)} />)}
      <path d={rim} fill={WOOD} {...edge(1.2)} />
      {flapAt(t) < 50 && <path d={cam.path([put(-8, LONG - 5, 3), put(8, LONG - 5, 3)], true)} {...line(2.2)} />}
    </>
  );
};
/** Bulbs along a line, on a thin sagging cable. */
const [F, G] = [10, -58]; // front and back edge of the roof
const roofLine = (x: number) => 121 - Math.abs(x) * 0.57;
const Bulbs = ({ t }: { t: number }) => {
  const n = 19;
  const spots = range(n).map((i): Spot => { const x = -68 + (i * 136) / (n - 1); return cam.at([x, roofLine(x) - 6.6, F + 1]); });
  const cable = spots.slice(1).map(([x, y], i) => `M${spots[i][0].toFixed(2)} ${spots[i][1].toFixed(2)} Q${((spots[i][0] + x) / 2).toFixed(2)} ${((spots[i][1] + y) / 2 + 2.4).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  return (
    <>
      <path d={cable} {...line(1, GREEN_D)} />
      {spots.map(([x, y], i) => {
        const on = bulbAt(t, i, n);
        return (
          <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
            <path d="M-1.6 1 C-2.6 4.6 2.6 4.6 1.6 1 Z" fill={tint("#C9B98F", "#FFD24A", on)} {...edge(0.9)} /><path d="M-1.2 0.6 H1.2" {...line(1.7, GREEN_D)} />
          </g>
        );
      })}
    </>
  );
};
const eaves = upright(F);
const snowFront = (() => {
  const low = (x: number) => roofLine(x) - 0.6 - 2.6 * chance(Math.round(x) + 90);
  const marks = range(15).map((i) => -72 + (i * 144) / 14);
  return `M-72 80 V85 C-72 86.6 -71.4 87.2 -70 88 L-4 125.4 C-2 126.8 2 126.8 4 125.4 L70 88 C71.4 87.2 72 86.6 72 85 V80 ${[...marks].reverse().slice(1).map((x, i) => { const before = marks[marks.length - 1 - i]; return `Q${(before + x) / 2} ${Math.min(low(before), low(x)) - 1.6} ${x} ${low(x)}`; }).join(" ")} Z`;
})();
const Roof = ({ t }: { t: number }) => {
  const slope = cam.path([[-72.4, 86, F], [0, 126.6, F], [0, 126.6, G], [-72.4, 86, G]]);
  const wood = cam.path([[-72, 75, F], [-72, 80, F], [-72, 80, G], [-72, 75, G]]);
  const lipSide = cam.sheet([-73, 80, 0], [0, 0, 1], [0, 1, 0]);
  const drip = lipSide.draw(`M${G} 6.4 V0 ${range(4).map((i) => `Q${G + (i + 0.5) * ((F - G) / 4)} ${-3 - 2 * chance(i + 20)} ${G + (i + 1) * ((F - G) / 4)} ${i === 3 ? 0 : -0.6}`).join(" ")} V6.4 Z`);
  const barge = eaves.draw("M-72 80 L0 121 L72 80 V74 L0 115 L-72 74 Z");
  const [sx, sy] = cam.at([0, 101, 3]);
  return (
    <>
      <path d={front.draw("M-58 84 L0 117 L58 84 L58 79 L0 111 L-58 79 Z")} fill={INK} opacity="0.2" />
      <path d={`${slope} ${wood} ${barge} ${eaves.draw(snowFront)}`} fill={INK} {...edge(4.8)} />
      <path d={slope} fill="#F4F9FF" {...edge(1.2)} /><path d={wood} fill={WOOD_DD} {...edge(1.2)} /><path d={drip} fill={SNOW_D} {...edge(1.3)} />
      {[[-54, -10, 16], [-30, -34, 14], [-20, -4, 10]].map(([x, z, long]) => <path key={x} d={cam.path([[x, 126.8 + x * 0.561, z], [x + long * 0.8, 126.8 + (x + long * 0.8) * 0.561, z]], true)} {...line(1.3, SNOW_DD)} />)}
      {/* warm light on the boards of the gable: under the red board, the star and all outlines, so that black stays black */}
      <Own.clipPath id="gable"><path d={front.draw("M-56 85.6 L0 116 L56 85.6 Z")} /></Own.clipPath>
      <Own.g clipPath="url(#gable)"><Own.circle cx={sx} cy={sy} r="24" fill="url(#shine)" opacity={0.6 * bulbAt(t, 9, 19)} />{range(19).map((i) => { const x = -68 + (i * 136) / 18; const [a, b] = cam.at([x, roofLine(x) - 6.6, F + 1]); return <Own.circle key={i} cx={a} cy={b + 2} r="8" fill="url(#shine)" opacity={0.6 * bulbAt(t, i, 19)} />; })}</Own.g>
      <path d={barge} fill={RED} /><path d={eaves.draw("M0 115 L72 74 V80 L0 121 Z")} fill={RED_D} /><path d={barge} {...line(1.4)} />
      <path d={eaves.draw(snowFront)} fill={SNOW} {...edge(1.5)} />
      <path d={eaves.draw("M4 122.6 L68 86 C69.4 85.2 69.8 84.4 69.8 83.4 L69.4 82 L4 118.8 Z")} fill={SNOW_D} />
      {/* star in the gable */}
      <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) rotate(${starTurn(t).toFixed(2)})`}>
        {range(8).map((i) => { const long = i % 2 ? 7 : 11.4; return <g key={i} transform={`rotate(${i * 45})`}><path d={`M-2.7 -2.6 L0 ${-long} L2.7 -2.6 Z`} fill={tint("#D9C38A", i % 2 ? "#FFB52E" : YELLOW, bulbAt(t, 9, 19))} {...edge(1.3)} /><path d={`M0 ${-long + 1.4} L2 -2.6 H0 Z`} fill={YELLOW_D} opacity="0.55" /></g>; })}
        <circle r="3.2" fill="#FFF3C4" {...edge(1.1)} />
      </g>
      <Bulbs t={t} />
    </>
  );
};

/* ---------------------------------------------------------------- tree, lantern, snow */
const Tree = ({ t }: { t: number }) => {
  const [x, y] = cam.at([62, 0, 31]);
  const tiers = [[13, -8, -26], [10.6, -19, -37], [7.6, -30, -47]];
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      <ellipse cx="1" cy="0" rx="10.6" ry="3.2" fill={INK} opacity="0.18" />
      <path d="M-6 -8 L-4.6 1 C-2 2.4 2 2.4 4.6 1 L6 -8 Z" fill={WOOD} {...edge(2.4)} /><path d="M2 -8 L1.6 1.8 L4.4 0.9 L5.8 -8 Z" fill={WOOD_D} />
      {tiers.map(([half, low, high], i) => (
        <g key={half}>
          <path d={`M0 ${high} L${half} ${low} Q${half * 0.75} ${low + 2.6} ${half * 0.5} ${low} Q${half * 0.25} ${low + 2.8} 0 ${low} Q${-half * 0.25} ${low + 2.8} ${-half * 0.5} ${low} Q${-half * 0.75} ${low + 2.6} ${-half} ${low} Z`} fill={GREEN} {...edge(2.6)} />
          <path d={`M0 ${high + 2} L${half - 1.8} ${low - 0.4} Q${half * 0.72} ${low + 1.4} ${half * 0.5} ${low - 0.6} L${half * 0.3} ${low + 0.6} Z`} fill={GREEN_D} />
          <path d={`M0 ${high + 0.6} L${-half * 0.62} ${low - (low - high) * 0.32} Q${-half * 0.4} ${low - (low - high) * 0.28} ${-half * 0.26} ${low - (low - high) * 0.44} Q0 ${low - (low - high) * 0.44} ${half * 0.2} ${low - (low - high) * 0.66} Z`} fill={SNOW} {...edge(0.9)} />
          {[-0.4, 0.36].map((k, j) => { const on = bulbAt(t, 12 + i * 2 + j, 19); return <g key={k}><circle cx={half * k} cy={low - 3.4} r="1.4" fill={tint("#C9B98F", "#FFD24A", on)} {...edge(0.7)} /></g>; })}
        </g>
      ))}
    </g>
  );
};
const Barrel = ({ t }: { t: number }) => {
  const [x, z] = [-60, 26];
  const barrel = cam.turned([[0, 7.4], [7, 9], [14, 9.4], [21, 9], [27, 7.6]], x, z);
  const plate = cam.turned([[0, 11.6], [2, 11.6]], x, z, 27);
  const [lx, ly] = cam.at([x, 29, z]);
  const glow = glowAt(t);
  return (
    <>
      <path d={ground.disc(x + 5, z + 2, 14, 7, 40)} fill={INK} opacity="0.18" />
      <Body d={barrel.outline} fill={WOOD} w={3.6} /><path d={barrel.skin(-8, 46)} fill={WOOD_D} />
      {[70, 98, 126, 152].map((a) => <path key={a} d={barrel.down(a, 0.6, 26, 0.99)} {...line(0.9, WOOD_D)} />)}
      {[6, 20].map((h) => <g key={h}><path d={barrel.hoop(h)} {...line(3.6)} strokeLinecap="butt" /><path d={barrel.hoop(h, 5, 175)} {...line(1.7, "#8D97A7")} strokeLinecap="butt" /></g>)}
      <Body d={plate.outline} fill={WOOD_L} w={3.2} /><path d={plate.hoop(2)} {...line(1)} /><path d={plate.skin(0, 180, 0, 2)} fill={WOOD_D} />
      {/* lantern */}
      <g transform={`translate(${lx.toFixed(2)} ${ly.toFixed(2)})`}>
        <path d="M-3.4 -15.4 C-3.4 -20 3.4 -20 3.4 -15.4" {...line(1.4)} />
        <path d="M-4.6 -13.4 H4.6 V0.4 H-4.6 Z" fill={tint("#6C5A3A", "#FFE9A6", glow)} {...edge(1.9)} />
        <path d="M-1.5 0 V-4.4 H1.5 V0 Z" fill={PAPER} {...edge(0.8)} /><path d={`M0 -4.6 C-2 -6.6 ${0.4 * sin(t / 8)} -8.4 ${0.5 * sin(t / 11)} -10 C1.4 -8 1.8 -6.4 0 -4.6 Z`} fill="#FF8A3C" {...edge(0.7)} />
        <path d="M-5.8 -13 L-3 -16 H3 L5.8 -13 Z M-5.4 0 H5.4" fill="#4A5363" {...edge(1.6)} />
      </g>
    </>
  );
};
/** Spread evenly over the picture. Flakes in front of the hut (odd ones) pass beside the words "Glühwein" and "Frohes Fest". */
const flakeAt = (i: number) => { const share = ((i >> 1) * 0.618 + (i % 2) * 0.27) % 1; return i % 2 === 0 ? 11 + share * 178 : share < 0.48 ? 11 + share * 115 : 138 + (share - 0.48) * 98; };
const FLAKES = range(30).map((i) => ({ x: flakeAt(i), start: (((i >> 1) * 0.3819 * 1.3247 + (i % 2) * 0.41) % 1) * 176, speed: 0.54 + 0.1 * chance(i + 40), r: 1.1 + 1.1 * chance(i + 70), wave: 9 + 6 * chance(i + 100) }));
const Snowfall = ({ t, part }: { t: number; part: 0 | 1 }) => (
  <>
    {FLAKES.map(({ x, start, speed, r, wave }, i) => {
      if (i % 2 !== part) return null;
      const y = 8 + ((start + t * speed) % 176);
      const near = Math.min(1, (y - 8) / 8, (184 - y) / 8);
      const arms = [0, 60, 120].map((a) => { const w = ((a + t * 0.5 + i * 20) * PI) / 180; return `M${(cos(w) * r).toFixed(2)} ${(sin(w) * r).toFixed(2)} L${(-cos(w) * r).toFixed(2)} ${(-sin(w) * r).toFixed(2)}`; }).join(" ");
      return <g key={i} transform={`translate(${(x + 3.4 * sin(t / (wave * 2.4) + i)).toFixed(2)} ${y.toFixed(2)}) scale(${(near * 1.25).toFixed(3)})`}><path d={arms} {...line(1.9, SNOW)} /><path d={arms} {...line(0.75, "#7FB0E3")} /></g>;
    })}
  </>
);

/* ---------------------------------------------------------------- all together */
export const ChristmasmarketObject: Draw = ({ t }) => (
  <g opacity={ease(t, 0, 4)}>
    <Own.radialGradient id="shine"><stop offset="0" stopColor="#FFE08A" stopOpacity="0.9" /><stop offset="0.45" stopColor="#FFDB7A" stopOpacity="0.42" /><stop offset="1" stopColor="#FFDB7A" stopOpacity="0" /></Own.radialGradient>
    <Snowfall t={t} part={0} />
    <Square />
    <Walls />
    <Interior t={t} />
    <Hearts t={t} />
    <Front />
    <Counter t={t} />
    <Roof t={t} />
    <Flap t={t} />
    <Tree t={t} />
    <Barrel t={t} />
    <Snowfall t={t} part={1} />
  </g>
);
