import { HOLDER, SOCKET, breath, cablePoints, chargeAt, flapAt, linkAt, plugAt, pulseAt, shineAt, sunSway } from "./evchargerMotion";
import { Body, Rod, Solid, Words, edge, line } from "./homeDrawing";
import { Sun } from "./homeGarden";
import { type Spot, hull, look, softened, trace } from "./homeSpace";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/** Electric car at a charging post, under a carport with solar modules. 30 units = 1 m. The car is a side outline that gets its width: sides lean in above the belt line, its nose is round seen from above. No brand. Movement: evchargerMotion.ts. */
const cam = look({ yaw: -24, pitch: 15, distance: 760, zoom: 0.94, target: [0, 40, 0], place: [103, 121] });
const { sin, cos, PI, max, min } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const level = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const ground = level(0);
const PAINT = { side: "#1FA79B", top: "#8FE3D8", front: "#4CC7BA", dark: "#137A71", line: "#0E5E57" };
const [GLASS, GLASS_D, GLASS_L] = ["#3E5B80", "#2B4263", "#A9CBEE"];
const [DARK, DARK_L] = ["#2A2F3A", "#4A5160"];
const LIT = "#3BE08A";

/* ---------------------------------------------------------------- parking space */
const [LEFT, RIGHT, BACK, NEAR] = [-82, 82, -44, 46];
const slab = cam.box([LEFT, -8, BACK], [RIGHT, 0, NEAR]);
const BAY = "#3F7FD9";
const Ground = () => (
  <>
    <Solid outer={4.8} inner={1.5} sides={[{ d: slab.left, fill: "#A9B2C0" }, { d: slab.front, fill: "#7C8697" }, { d: slab.top, fill: "#C5CCD8" }]} />
    {/* paving stones before and behind the bay */}
    {range(12).map((i) => <path key={i} d={ground.line([[-74 + i * 13.4, 39.4], [-74 + i * 13.4, 43.6]])} {...line(0.8, "#9AA4B4")} />)}
    <path d={ground.line([[LEFT + 3, 38.4], [RIGHT - 3, 38.4]])} {...line(0.8, "#9AA4B4")} />
    <path d={ground.rect(-77, -38, 44, 34)} fill={BAY} /><path d={ground.line([[-77, -38], [-77, 34], [44, 34], [44, -38]])} {...line(2.2, PAPER)} strokeLinecap="butt" strokeLinejoin="miter" />
    {range(9).map((i) => <path key={i} d={ground.line([[52 + (i % 3) * 9, -36 + i * 7.4], [56 + (i % 3) * 9, -36 + i * 7.4]])} {...line(0.8, "#9AA4B4")} />)}
    {range(5).map((i) => <path key={i} d={upright(NEAR).line([[-52 + i * 28, -2.4], [-52 + i * 28, -5.8]])} {...line(0.9, "#5F697B")} />)}
    <path d={upright(NEAR).line([[LEFT + 2.4, -2], [RIGHT - 2.4, -2]])} {...line(0.9, "#9AA4B4")} />
  </>
);

/* ---------------------------------------------------------------- posts and roof of the carport */
const [FRONT_Y, BACK_Y, ROOF_FRONT, ROOF_BACK] = [106, 122, 22, -44];
const roofY = (z: number) => BACK_Y + ((FRONT_Y - BACK_Y) * (z - ROOF_BACK)) / (ROOF_FRONT - ROOF_BACK);
const SLOPE = (ROOF_FRONT - ROOF_BACK);
/** The roof as a sheet: u to the right, v from its back edge to its front edge. */
const roof = cam.sheet([0, BACK_Y, ROOF_BACK], [1, 0, 0], [0, (FRONT_Y - BACK_Y) / SLOPE, 1]);
const [COLUMNS, ROWS, R0, R1] = [6, 3, -78, 78];
const Posts = () => (
  <>
    {[-60, 58].map((x) => {
      const post = cam.box([x - 2.6, 0, -38], [x + 2.6, roofY(-34) - 4, -33]);
      return (
        <g key={x}>
          <path d={ground.rect(x - 5, -41, x + 7, -30)} fill={INK} opacity="0.2" />
          <Solid outer={3.4} inner={1.1} sides={[{ d: post.left, fill: "#C9D2DF" }, { d: post.front, fill: "#98A3B4" }]} />
          <Rod d={cam.path([[x, 74, -34], [x, roofY(8) - 4, 8]], true)} w={3.2} fill="#98A3B4" shine="#DDE3EC" o={1.5} />
        </g>
      );
    })}
    {/* sign on the left post */}
    {(() => { const sign = cam.sheet([-60, 71, -31.5], [1, 0, 0], [0, -1, 0]); return (
      <>
        <path d={sign.round(-9, -10.4, 9, 10.4, 2)} fill={INK} {...edge(3.2)} /><path d={sign.round(-9, -10.4, 9, 10.4, 2)} fill={PAPER} /><path d={sign.round(-8, -9.4, 8, 9.4, 1.4)} fill="#1D5FC4" />
        <g transform={sign.lay(-2.6, 1.6)}><Words size={13} fill={PAPER} spacing={0}>P</Words></g>
        <path d={sign.draw("M4.4 -6.4 L1.8 -1.8 H4.2 L3 2.2 L6.6 -3 H4.2 L5.4 -6.4 Z")} fill="#FFD23F" />
        <path d={sign.draw("M-4.6 7 V5.2 C-4.6 4.6 -4 4.4 -3.4 4.4 L-1.8 3 H1.6 L3.4 4.4 C4.2 4.5 4.6 4.9 4.6 5.6 V7 Z")} fill={PAPER} />
      </>
    ); })()}
  </>
);
const Roof = ({ t }: { t: number }) => {
  const [y0, z0] = [FRONT_Y, ROOF_FRONT];
  const frontFace = cam.path([[R0 - 2, y0, z0], [R1 + 2, y0, z0], [R1 + 2, y0 - 4.4, z0], [R0 - 2, y0 - 4.4, z0]]);
  const leftFace = cam.path([[R0 - 2, BACK_Y, ROOF_BACK], [R0 - 2, y0, z0], [R0 - 2, y0 - 4.4, z0], [R0 - 2, BACK_Y - 4.4, ROOF_BACK]]);
  const top = roof.rect(R0 - 2, 0, R1 + 2, SLOPE);
  const [w, h] = [(R1 - R0) / COLUMNS, (SLOPE - 3) / ROWS];
  const u = R0 + shineAt(t) * (R1 - R0);
  // the shine is a slanted stripe; it is cut to every single module, so that the frames stay dark
  const shine = (x0: number, v0: number, x1: number, v1: number) => {
    const spots: Spot[] = [];
    const at = (v: number, k: number) => min(x1, max(x0, u + k - v * 0.5));
    for (const v of [v0, (v0 + v1) / 2, v1]) spots.push([at(v, 0), v]);
    for (const v of [v1, (v0 + v1) / 2, v0]) spots.push([at(v, 16), v]);
    return spots[0][0] === spots[5][0] && spots[2][0] === spots[3][0] ? "" : roof.line(spots, false);
  };
  return (
    <>
      <Solid outer={4.6} inner={1.4} sides={[{ d: leftFace, fill: "#DDE3EC" }, { d: frontFace, fill: "#98A3B4" }, { d: top, fill: "#C9D2DF" }]} />
      {range(ROWS).flatMap((r) => range(COLUMNS).map((c) => {
        const [x0, v0] = [R0 + c * w + 1, 1.5 + r * h + 1];
        const [x1, v1] = [x0 + w - 2, v0 + h - 2];
        const glint = shine(x0 + 0.8, v0 + 0.8, x1 - 0.8, v1 - 0.8);
        return (
          <g key={`${r}${c}`}>
            <path d={roof.rect(x0, v0, x1, v1)} fill="#22498F" {...edge(1.2)} />
            <path d={roof.line([[x0 + 1.2, v0 + 1.2], [x0 + 9, v0 + 1.2], [x0 + 3, v1 - 1.2], [x0 + 1.2, v1 - 1.2]], false)} fill="#3568BE" />
            {glint && <path d={glint} fill="#9CC3FF" />}
            {[1, 2, 3].map((k) => <path key={k} d={roof.line([[x0 + (k * (w - 2)) / 4, v0 + 1], [x0 + (k * (w - 2)) / 4, v1 - 1]])} {...line(0.5, "#6C97DA")} />)}
            {[1, 2].map((k) => <path key={k} d={roof.line([[x0 + 1, v0 + (k * (h - 2)) / 3], [x1 - 1, v0 + (k * (h - 2)) / 3]])} {...line(0.5, "#6C97DA")} />)}
          </g>
        );
      }))}
    </>
  );
};

/* ---------------------------------------------------------------- the car: its nose looks to the left */
const [CX, CZ, HALF, BELT] = [-17, -8, 22, 30];
const RAW: Spot[] = [[-54, 7], [-59.4, 7.6], [-61.6, 13], [-61.6, 20], [-58, 25.4], [-50, 28.8], [-39.6, 31.4], [-28, 40.4], [-17, 46], [-2, 48.2], [16, 48], [36, 45.4], [48.6, 42], [53.6, 32], [57.4, 27.6], [58.4, 18], [57, 9.4], [52, 7]];
const OUTLINE = softened(RAW, 2);
const halfAt = (y: number) => (y > BELT ? HALF - (y - BELT) * 0.34 : HALF);
/** A spot on the skin: `u` 1 = near side, -1 = far side. */
const skin = (x: number, y: number, u: number): Spot => {
  const round = Math.abs(u) ** 2.6;
  const pull = x < 0 ? max(0, min(1, (-x - 30) / 28)) * 8 : -max(0, min(1, (x - 38) / 18)) * 4;
  return cam.at([CX + x + pull * round, y, CZ + halfAt(y) * u]);
};
const ACROSS = range(27).map((i) => -1 + i / 13);
const strip = (a: Spot, b: Spot, from = -1, to = 1) => { const us = ACROSS.map((u) => from + ((u + 1) / 2) * (to - from)); return trace([...us.map((u) => skin(a[0], a[1], u)), ...[...us].reverse().map((u) => skin(b[0], b[1], u))]); };
const side = (spots: Spot[], isOpen = false) => trace(spots.map(([x, y]) => skin(x, y, 1)), isOpen);
const SIDE = side(OUTLINE);
/** Strips of the skin that look forward and up, with their tone. */
const STRIPS = OUTLINE.slice(1).flatMap((b, i) => { const a = OUTLINE[i]; if (a[0] > 52) return []; const steep = Math.atan2(b[1] - a[1], b[0] - a[0]) / (PI / 2); return [{ d: strip(a, b), isNose: a[0] < -40, fill: a[1] < 9 ? PAINT.dark : tint(PAINT.top, PAINT.front, soften(steep, 0.1, 0.75)) }]; });
const noseAt = (y: number) => { const front = RAW.slice(1, 6); for (let i = 1; i < front.length; i++) if (y <= front[i][1]) { const [[x0, y0], [x1, y1]] = [front[i - 1], front[i]]; return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); } return -52; };
const nosePatch = (u0: number, y0: number, u1: number, y1: number) => { const us = range(9).map((i) => u0 + ((u1 - u0) * i) / 8); return trace([...us.map((u) => skin(noseAt(y1) - 0.2, y1, u)), ...[...us].reverse().map((u) => skin(noseAt(y0) - 0.2, y0, u))]); };
/** A closed shape on the near side with soft corners. */
const soft = (spots: Spot[]) => { const middle = spots.map((a, i): Spot => { const b = spots[(i + 1) % spots.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }); return spots.flatMap((p, i): Spot[] => { const [a, b] = [middle[(i + spots.length - 1) % spots.length], middle[i]]; return [[p[0] * 0.8 + a[0] * 0.2, p[1] * 0.8 + a[1] * 0.2], [p[0] * 0.94 + (a[0] + b[0]) * 0.03, p[1] * 0.94 + (a[1] + b[1]) * 0.03], [p[0] * 0.8 + b[0] * 0.2, p[1] * 0.8 + b[1] * 0.2]]; }); };
const WINDOWS: Spot[][] = [[[-30.6, 32.4], [-15.4, 43.8], [-2.4, 45.2], [-2.4, 32.8]], [[0.6, 32.9], [0.6, 45.3], [16, 44.9], [18.6, 33.2]], [[21.4, 33.3], [19.4, 44.6], [31, 43.2], [39.4, 39.6], [37, 33.6]]];
const AXLES = [-38, 36];
const WHEEL = 10.4;
const wheelSheet = upright(CZ + HALF + 0.6);
const Wheel = ({ x }: { x: number }) => (
  <>
    <path d={wheelSheet.disc(CX + x, WHEEL, WHEEL, WHEEL, 48)} fill={DARK} {...edge(2.4)} />
    <path d={wheelSheet.arc(CX + x, WHEEL, WHEEL - 1.9, 100, 190)} {...line(0.9, "#6A7487")} />
    <path d={wheelSheet.disc(CX + x, WHEEL, 7, 7, 40)} fill="#8D97A8" {...edge(1.2)} />
    {range(5).map((i) => { const a = (i * 2 * PI) / 5 + 0.3; const p = (r: number, w: number): Spot => [CX + x + cos(a + w) * r, WHEEL + sin(a + w) * r]; return <path key={i} d={wheelSheet.line([p(1.6, -0.9), p(6.4, -0.32), p(6.4, 0.32), p(1.6, 0.9)], false)} fill="#E9EEF5" {...edge(0.7)} />; })}
    <path d={wheelSheet.disc(CX + x, WHEEL, 1.9, 1.9, 24)} fill={PAINT.front} {...edge(0.8)} />
  </>
);
const arch = (x: number) => side([...range(25).map((i): Spot => { const a = (i / 24) * PI; return [x - cos(a) * 12.4, WHEEL + sin(a) * 12.4]; }), [x + 12.4, 6.8], [x - 12.4, 6.8]]);
const PORT: Spot = [SOCKET[0] - CX, SOCKET[1]];
const portDisc = (r: number, n = 36) => side(range(n).map((i): Spot => [PORT[0] + cos((i / n) * PI * 2) * r, PORT[1] + sin((i / n) * PI * 2) * r]));
/** The nose as one body: the outline round it stays smooth. */
const NOSE = trace(hull(OUTLINE.filter(([x]) => x < -38).flatMap(([x, y]) => ACROSS.map((u) => skin(x, y, u)))));
const TAIL = trace(hull(OUTLINE.filter(([x]) => x > 34).flatMap(([x, y]) => ACROSS.map((u) => skin(x, y, u)))));
/** All of the car that stays as it is. */
const CAR = (
  <>
    <path d={ground.round(CX - 60, CZ - 19, CX + 62, CZ + 29, 12)} fill={INK} opacity="0.26" />
    {/* wheels of the far side, seen under the car */}
    {AXLES.map((x) => <path key={x} d={upright(CZ - HALF + 5).disc(CX + x, WHEEL - 1, WHEEL - 1, WHEEL - 1, 32)} fill={INK} />)}
    <path d={`${SIDE} ${STRIPS.filter((s) => !s.isNose).map((s) => s.d).join(" ")}`} fill={INK} {...edge(4.4)} /><path d={`${NOSE} ${TAIL}`} fill={INK} {...edge(4.4)} /><path d={NOSE} fill={PAINT.front} />
    {STRIPS.map((s, i) => <path key={i} d={s.d} fill={s.fill} stroke={s.fill} strokeWidth="0.4" />)}
    {/* windscreen, bonnet, lamps, plate */}
    <path d={trace([...ACROSS.map((u) => skin(-19.4, 44.4, u * 0.84)), ...[...ACROSS].reverse().map((u) => skin(-37.4, 32.9, u * 0.9))])} fill={GLASS} {...edge(1.5)} />
    <path d={trace([skin(-22, 42.8, -0.7), skin(-20.4, 43.8, -0.3), skin(-35, 34.4, -0.02), skin(-36, 33.8, -0.4)])} fill={GLASS_L} opacity="0.75" />
    <path d={trace([skin(-41, 30.9, -0.72), skin(-48, 29.1, -0.66), skin(-55.6, 26.4, -0.5)], true)} {...line(1, PAINT.dark)} /><path d={trace([skin(-41, 30.9, 0.72), skin(-48, 29.1, 0.66), skin(-55.6, 26.4, 0.5)], true)} {...line(1, PAINT.dark)} />
    <path d={nosePatch(-0.3, 8.8, 0.62, 12.4)} fill={DARK} {...edge(1)} />
    <path d={nosePatch(-0.12, 13.8, 0.32, 17.2)} fill={PAPER} {...edge(1)} /><path d={nosePatch(-0.1, 14.2, -0.02, 16.8)} fill="#1D5FC4" />
    {/* the side */}
    <path d={SIDE} fill={PAINT.side} {...edge(1.5)} />
    <path d={side([[-58, 11], [-24, 11], [22, 11], [56, 12.6], [56, 9.6], [51.6, 7.4], [-53.8, 7.4], [-58, 8.2]])} fill={PAINT.dark} />
    <path d={side([[-26, 13.2], [-12, 14.6], [8, 15], [22, 14.2], [22, 7.6], [-26, 7.6]])} fill={DARK} />
    {AXLES.map((x) => <path key={x} d={arch(x)} fill={DARK} {...edge(1.4)} />)}
    {/* roof line in black, windows */}
    {WINDOWS.map((spots, i) => <g key={i}><path d={side(soft(spots))} fill={i ? GLASS_D : GLASS} {...edge(1.7)} /></g>)}
    {[[-13, 34.4, -7, 43.4], [5, 34.6, 9.6, 43.6], [26, 34.8, 29.4, 42]].map(([a, b, c, d]) => <path key={a} d={side([[a, b], [c, d]], true)} {...line(2, GLASS_L)} />)}
    {/* doors, handles, a crease of light under the windows */}
    <path d={side([[-27.4, 30.6], [-25.4, 22], [-25.6, 15.4]], true)} {...line(1.1, PAINT.line)} /><path d={side([[-0.9, 31.4], [-0.6, 16.6]], true)} {...line(1.1, PAINT.line)} /><path d={side([[20, 31.8], [21.6, 27], [21, 22.4]], true)} {...line(1.1, PAINT.line)} />
    <path d={side([[-49, 26.6], [-26, 28.6], [-4, 29], [18, 28.8]], true)} {...line(1.2, "#7FDDD2")} />
    {[-10.4, 10.6].map((x) => <path key={x} d={side([[x, 26], [x + 6, 26.2]], true)} {...line(1.7, PAINT.line)} />)}
    {/* tail lamp that runs round the corner */}
    <path d={side([[44, 38.8], [48.6, 37.8], [51, 33.8], [45.4, 34.2]])} fill="#E5393F" {...edge(1.1)} />
    {AXLES.map((x) => <Wheel key={x} x={x} />)}
  </>
);
const Mirror = () => { const [x, y] = skin(-23.6, 33.4, 1.06); return <Body d={`M${x + 1.6} ${y + 1.4} C${x - 5} ${y + 2.4} ${x - 7.2} ${y - 0.4} ${x - 6.4} ${y - 3.4} C${x - 5.4} ${y - 5.6} ${x - 0.6} ${y - 5.2} ${x + 1.4} ${y - 3} Z`} fill={PAINT.front} w={2.4} />; };
const Lamps = ({ t }: { t: number }) => {
  const on = linkAt(t) * (0.75 + 0.25 * breath(t));
  return (
    <>
      <path d={nosePatch(0.5, 20.6, 0.95, 24.2)} fill={tint("#DDE6F0", "#FFF3B8", on)} {...edge(1.2)} />
      <path d={nosePatch(-0.24, 22.2, 0.46, 23.1)} fill={tint(PAINT.dark, "#D9FFF6", on)} />
    </>
  );
};
/** Socket with its round flap: hinge on the left, it swings out towards us. */
const Port = ({ t }: { t: number }) => {
  const open = (flapAt(t) * PI) / 180;
  const glow = linkAt(t);
  const R = 5;
  const flap = cam.sheet([SOCKET[0] - R, SOCKET[1], SOCKET[2] + 0.3], [cos(open), 0, sin(open)], [0, 1, 0]);
  const isInside = open > PI / 2 - 0.42;
  return (
    <>
      <path d={portDisc(R)} fill={DARK} {...edge(1.4)} />
      <path d={portDisc(R - 1)} {...line(1.3, tint("#5F697B", LIT, glow * breath(t)))} />
      <path d={portDisc(2.9)} fill="#E9EEF5" {...edge(0.9)} />
      {[[-1.2, 0.9], [1.2, 0.9], [-1.7, -0.5], [0, -0.3], [1.7, -0.5], [-0.8, -1.7], [0.8, -1.7]].map(([a, b], i) => <circle key={i} cx={skin(PORT[0] + a, PORT[1] + b, 1)[0]} cy={skin(PORT[0] + a, PORT[1] + b, 1)[1]} r="0.42" fill={INK} />)}
      <path d={flap.disc(R, 0, R, R, 36)} fill={isInside ? PAINT.dark : PAINT.side} {...edge(1.5)} />
    </>
  );
};

/* ---------------------------------------------------------------- charging post */
const [P0, P1, PH, PZ] = [51, 77, 72, 8];
const post = cam.box([P0, 3, -8], [P1, PH, PZ]);
const plinth = cam.box([P0 - 2.4, 0, -10], [P1 + 2.4, 3, PZ + 2.4]);
const face = upright(PZ);
const BARS = 5;
const Post = ({ t }: { t: number }) => {
  const [charge, glow] = [chargeAt(t), linkAt(t) * breath(t)];
  const lamp = tint("#4A90F2", LIT, linkAt(t));
  const [bx, by, bw, bh] = [58.4, 38.6, 11.2, 19];
  return (
    <>
      <path d={ground.rect(P0 + 2, -6, P1 + 5, PZ + 6)} fill={INK} opacity="0.2" />
      <Solid outer={3.2} inner={1.1} sides={[{ d: plinth.left, fill: "#A9B2C0" }, { d: plinth.front, fill: "#8791A1" }, { d: plinth.top, fill: "#C5CCD8" }]} />
      <Solid outer={4} inner={1.3} sides={[{ d: post.left, fill: "#F8FAFD" }, { d: post.front, fill: "#DDE4EE" }, { d: post.top, fill: PAPER }]} />
      {/* green side stripe and lamp round the top */}
      <path d={face.rect(P0 + 0.7, 3.8, P0 + 3.4, 64)} fill="#2FA866" />
      <path d={cam.path([[P0, 69.4, -7.3], [P0, 69.4, PZ], [P0, 66, PZ], [P0, 66, -7.3]])} fill={tint(lamp, PAPER, 0.25)} {...edge(0.8)} /><path d={face.rect(P0, 66, P1 - 0.6, 69.4)} fill={tint(tint(DARK_L, LIT, 0.4), lamp, 0.5 + 0.5 * breath(t))} {...edge(0.8)} />
      {/* display: a battery that fills */}
      <path d={face.round(P0 + 5, 33.4, P1 - 2.6, 63, 2)} fill="#141B28" {...edge(1.4)} />
      <path d={face.round(bx, by, bx + bw, by + bh, 1.6)} {...line(1.5, PAPER)} /><path d={face.round(bx + 3.4, by + bh + 0.9, bx + bw - 3.4, by + bh + 2.4, 0.5)} fill={PAPER} />
      {range(BARS).map((i) => { const h = (bh - 2.4) / BARS; const full = min(1, max(0, charge * BARS - i)); const y0 = by + 1.4 + i * h; return full > 0.02 && <path key={i} d={face.rect(bx + 1.5, y0, bx + bw - 1.5, y0 + (h - 0.7) * full)} fill={tint("#FFB52E", LIT, soften(charge, 0.3, 0.75))} />; })}
      <path d={face.draw("M67.2 55.4 L60.8 47.4 H64 L61.4 41 L67.8 49 H64.6 Z")} fill={PAPER} stroke="#141B28" strokeWidth="0.8" opacity={linkAt(t)} strokeLinejoin="round" />
      <path d={face.rect(P0 + 6.8, 35, P0 + 6.8 + 14.6 * charge, 36)} fill={LIT} />
      {/* reader for the card, vents, holder of the plug */}
      <path d={face.round(P0 + 15.2, 21, P1 - 2.6, 30.4, 1.2)} fill="#C9D2DF" {...edge(1)} />{range(3).map((i) => <path key={i} d={face.arc(P0 + 16.6, 25.7, 1.6 + i * 1.7, -48, 48, 12)} {...line(0.9, "#4A5160")} />)}
      {range(4).map((i) => <path key={i} d={face.line([[P0 + 7, 7 + i * 2.4], [P1 - 4, 7 + i * 2.4]])} {...line(0.9, "#A9B4C4")} />)}
      <path d={face.disc(HOLDER[0], HOLDER[1], 4.8, 4.8, 36)} fill={DARK} {...edge(1.4)} /><path d={face.disc(HOLDER[0], HOLDER[1], 3.6, 3.6, 36)} {...line(0.9, tint(DARK_L, LIT, 0.5 * glow))} />
      <path d={cam.sheet([P0, 0, 0], [0, 0, 1], [0, 1, 0]).line([[-4, 10], [-4, 60]])} {...line(1.1, "#D3DAE5")} />
    </>
  );
};

/* ---------------------------------------------------------------- plug and cable */
const ANCHOR: Vec3 = [70, 15.4, 9];
const Plug = ({ t }: { t: number }) => {
  const [x, y, z] = plugAt(t);
  const tail: Vec3 = [x + 1.4, y - 5.4, z + 14];
  const points = cablePoints(ANCHOR, tail);
  const cable = cam.path(points, true);
  const shade = cam.path(points.map(([a, , c]): Vec3 => [a + 2, 0.1, c + 2]), true);
  const glow = linkAt(t);
  const n = 5;
  return (
    <>
      <path d={shade} {...line(3.6)} opacity="0.16" />
      <path d={cable} {...line(5)} /><path d={cable} {...line(2.8, "#3A4250")} />
      <path d={cable} {...line(0.8, "#7C879A")} transform="translate(-0.5 -0.7)" />
      {glow > 0.02 && range(n).map((i) => { const p = pulseAt(t, i, n); const at = p * (points.length - 1); const near = (q: number): Vec3 => { const k = min(points.length - 1, max(0, q)); const j = min(points.length - 2, Math.floor(k)); const [a, b] = [points[j], points[j + 1]]; const s = k - j; return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; }; const wide = 1.9 * glow * soften(p, 0, 0.1) * soften(p, 1, 0.9); return wide > 0.5 && <path key={i} d={cam.path([-1.1, -0.4, 0.4, 1.1].map((d) => near(at + d)), true)} {...line(wide, LIT)} />; })}
      {/* socket for the cable on the post */}
      <path d={face.disc(ANCHOR[0], ANCHOR[1], 2.6, 2.6, 28)} fill={DARK_L} {...edge(1.2)} />
      {/* handle, grip, collar and the round front that goes into the socket */}
      <Rod d={cam.path([[x, y, z + 7], [x + 0.6, y - 1.6, z + 11], tail], true)} w={5} fill={DARK} shine="#6A7487" o={1.3} />
      <Rod d={cam.path([[x, y, z + 1.4], [x, y, z + 8]], true)} w={7} fill={DARK_L} shine="#8D97A8" o={1.4} />
      <path d={cam.path([[x, y + 0.4, z + 4.4], [x, y + 0.4, z + 7.2]], true)} {...line(5.4, tint("#4A90F2", LIT, glow))} strokeLinecap="butt" />
    </>
  );
};

export const EvchargerObject: Draw = ({ t }) => {
  return (
    <g opacity={ease(t, 0, 4)}>
      <Sun place={[27, 28]} size={0.9 + 0.1 * sunSway(t)} t={t} />
      <Ground />
      <Posts />
      {CAR}
      <Lamps t={t} />
      <Mirror />
      <Port t={t} />
      <Post t={t} />
      <Plug t={t} />
      <Roof t={t} />
    </g>
  );
};
