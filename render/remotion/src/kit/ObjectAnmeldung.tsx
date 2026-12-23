import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, back, d, ease, none, o, reach } from "./objectStyle";
import { DESK, LEAVE, LOOP, PAD, SEAL, TOUCH, sheetLift, stampHeight, stampPlace } from "./anmeldungMotion";

/**
 * Anmeldung: registering an address, on the desk of the Bürgeramt. The sheet follows the official form (boxed title,
 * "Neue Wohnung" and "Bisherige Wohnung" side by side, numbered rows for the people, three boxes for date and
 * signatures, the seal at the bottom right). A pen fills it in and signs; the round wooden office stamp goes to its ink
 * pad twice, over to the sheet, is pressed, and leaves the seal. Its movement is simulated (anmeldungMotion.ts).
 * The desk is seen from above at an angle; the crest in the seal is invented (state emblems are protected).
 */
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const POLISH = "#8E4F27";
const POLISH_D = "#66351A";
const POLISH_L = "#D08E58";
const INK_BLUE = "#2B3F9E";

/* ---------------------------------------------------------------- the desk as a plane in space */
const TILT = (59 * Math.PI) / 180;
const [SIN, COS] = [Math.sin(TILT), Math.cos(TILT)];
const FAR = 820;
type Point = [number, number];
const sizeAt = (y: number, z = 0) => FAR / (FAR + y * COS - z * SIN);
/** x to the right, y away from us, z up; in artboard units at the front edge of the desk. */
const P = (x: number, y: number, z = 0): Point => {
  const s = sizeAt(y, z);
  return [100 + x * s, 181 - (y * SIN + z * COS) * s];
};
const path = (points: Point[], isOpen = false) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L")}${isOpen ? "" : " Z"}`;
const flat = (x0: number, y0: number, x1: number, y1: number, z = 0) => path([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]);
/** Transform that lays a flat drawing (origin at its middle) onto the desk at (x, y). */
const lying = (x: number, y: number, z = 0) => {
  const [a, b] = P(x, y, z);
  const [ax, ay] = P(x + 1, y, z);
  const [bx, by] = P(x, y - 1, z);
  return `matrix(${ax - a} ${ay - b} ${bx - a} ${by - b} ${a} ${b})`;
};

/* ---------------------------------------------------------------- the sheet: u to the right, v down, 120 × 168 */
const [SW, SH] = [120, 168];
const LEFT = -71;
const TOP = 171;
const onSheet = (u: number, v: number): Point => [LEFT + u, TOP - v];
const [SEAL_U, SEAL_V] = [SEAL[0] - LEFT, TOP - SEAL[1]];

/** Handwriting as a path one can follow: loops of changing height, like letters in words. Returns (u, v). */
const script = (u: number, v: number, length: number, seed: number, size = 1) => (p: number): Point => {
  const f = p * length * 1.15;
  const tall = 1.5 + 0.8 * Math.sin(f * 0.61 + seed * 2) + 0.55 * Math.sin(f * 1.43 + seed);
  return [u + p * length + Math.sin(f * 2) * 0.75 * size, v - (1 + Math.cos(f * 2 + 0.6)) * tall * size * 0.72];
};
const signature = (u: number, v: number) => (p: number): Point => {
  const big = p < 0.24;
  const f = p * 17;
  return big ? [u + Math.sin(p * 21) * 4 + p * 16, v - 3 - Math.cos(p * 26) * 4.4] : [u + 2 + p * 24 + Math.sin(f * 2) * 0.8, v - (1 + Math.cos(f * 2)) * (2.1 - p * 1.5) + p * 1.2];
};
type Line = { at: number; len: number; draw: (p: number) => Point };
const LINES: Line[] = [
  { at: 12, len: 7, draw: script(9, 51.5, 34, 1) },
  { at: 20, len: 7, draw: script(9, 65.5, 42, 3) },
  { at: 28, len: 6, draw: script(66, 51.5, 30, 5) },
  { at: 36, len: 6, draw: script(19, 87.5, 40, 7) },
  { at: 45, len: 9, draw: signature(46, 158) },
];
const PEN_DOWN = 56;

const sweep = (line: Line, p: number, z: number) => {
  const n = Math.max(2, Math.ceil(p * 60));
  return path(Array.from({ length: n + 1 }, (_, i) => { const [u, v] = line.draw((i / n) * p); return P(...onSheet(u, v), z); }), true);
};

/** The impression, drawn flat: two rings, writing round the edge, a town crest, and the word across the middle. */
const Seal = ({ wet }: { wet: number }) => {
  const tone = wet > 0 ? `rgb(${Math.round(43 - 20 * wet)} ${Math.round(63 - 30 * wet)} ${Math.round(158 - 50 * wet)})` : INK_BLUE;
  return (
    <g fill="none" stroke={tone}>
      <defs>
        <path id="seal-top" d="M-17.6 0 A17.6 17.6 0 0 1 17.6 0" />
        <path id="seal-low" d="M-20.6 0 A20.6 20.6 0 0 0 20.6 0" />
      </defs>
      <circle r="24" strokeWidth="2" />
      <circle r="15.4" strokeWidth="1" />
      <text fontFamily="Barlow Condensed" fontWeight="700" fontSize="7" fill={tone} stroke="none" letterSpacing="0.6">
        <textPath href="#seal-top" startOffset="50%" textAnchor="middle">BÜRGERAMT</textPath>
      </text>
      <text fontFamily="Barlow Condensed" fontWeight="700" fontSize="6" fill={tone} stroke="none" letterSpacing="1.6">
        <textPath href="#seal-low" startOffset="50%" textAnchor="middle">★ ★ ★</textPath>
      </text>
      {/* town wall with a gate, over waves */}
      <path d="M-7 -5.6 V-11 H-4.4 V-9.4 H-1.6 V-13 H1.6 V-9.4 H4.4 V-11 H7 V-5.6 Z" fill={tone} stroke="none" />
      <path d="M-1.2 -5.6 V-7.8 Q0 -9 1.2 -7.8 V-5.6 Z" fill={PAPER} stroke="none" />
      <path d="M-7 9 q1.75 -1.6 3.5 0 t3.5 0 t3.5 0 t3.5 0 M-5 11.8 q1.25 -1.2 2.5 0 t2.5 0 t2.5 0 t2.5 0" strokeWidth="1.1" strokeLinecap="round" />
      {/* the bar */}
      <rect x="-27" y="-5" width="54" height="10.6" rx="1.4" fill={PAPER} strokeWidth="1.7" />
      <text y="3.7" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="10.4" textLength="48" lengthAdjust="spacingAndGlyphs" fill={tone} stroke="none">ANGEMELDET</text>
      {/* where the rubber did not quite touch */}
      <path d="M-23.6 5 l1.4 3 M14 -19.6 l2 1 M20.6 12 l1 -1.6 M-9 22.4 l2.4 0.6" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" />
    </g>
  );
};

/* ---------------------------------------------------------------- turned wood: [height, radius] from bottom to top */
type Turning = [number, number][];
const BASE: Turning = [[2.4, 21], [3, 22.4], [13, 22.4], [15.4, 20.8], [16.2, 17.6]];
const GRIP: Turning = [[16, 9.6], [18.6, 10.4], [21, 8.4], [26, 6.4], [34, 6.2], [42, 8.2], [50, 11.4], [58, 13.6], [65, 13.8], [71, 11.8], [75, 8], [77, 3.6]];
const radiusAt = (shape: Turning, z: number) => {
  for (let i = 1; i < shape.length; i++) if (z <= shape[i][0]) { const p = (z - shape[i - 1][0]) / (shape[i][0] - shape[i - 1][0]); return shape[i - 1][1] + (shape[i][1] - shape[i - 1][1]) * p; }
  return shape[shape.length - 1][1];
};
/** A turned body standing at (x, y): stacked discs seen from above at the desk's angle, shaded on the right. */
const Turned = ({ shape, x, y, z, fill, shade, light }: { shape: Turning; x: number; y: number; z: number; fill: string; shade: string; light: string }) => {
  const [from, to] = [shape[0][0], shape[shape.length - 1][0]];
  const n = Math.max(6, Math.ceil((to - from) / 1.4));
  const discs = Array.from({ length: n + 1 }, (_, i) => {
    const h = from + ((to - from) * i) / n;
    const r = radiusAt(shape, h) * sizeAt(y, z + h);
    const [cx, cy] = P(x, y, z + h);
    return { cx, cy, r };
  });
  // the visible side of the body lies on the front half of every disc
  const side = (deg: number, k = 0.98) => discs.map(({ cx, cy, r }): Point => [cx + r * k * Math.cos((deg * Math.PI) / 180), cy + r * k * SIN * Math.sin((deg * Math.PI) / 180)]);
  return (
    <>
      {discs.map((q, i) => <ellipse key={i} cx={q.cx} cy={q.cy} rx={q.r} ry={q.r * SIN} fill={INK} stroke={INK} strokeWidth="5" />)}
      {discs.map((q, i) => <ellipse key={i} cx={q.cx} cy={q.cy} rx={q.r} ry={q.r * SIN} fill={fill} />)}
      <path d={path([...side(58), ...side(30).reverse(), ...side(30), ...side(-4).reverse()])} fill={shade} stroke={shade} strokeWidth="0.8" strokeLinejoin="round" />
      <path d={path(side(138, 0.86), true)} fill="none" stroke={light} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

const Stamp = ({ x, y, z, tip, inked, squeeze }: { x: number; y: number; z: number; tip: number; inked: number; squeeze: number }) => {
  const [bx, by] = P(x, y, z);
  const s = sizeAt(y, z);
  const [tx, ty] = P(x, y, z + 75.4);
  const rubber = 20.4 + squeeze * 1.1; // the rubber bulges when it is squeezed
  return (
    <g transform={`rotate(${tip} ${bx} ${by})`}>
      {[0, 1.2, 2.4].map((h) => { const [cx, cy] = P(x, y, z + h * (1 - squeeze * 0.3)); return <ellipse key={h} cx={cx} cy={cy} rx={rubber * s} ry={rubber * s * SIN} fill={h < 1 ? INK_BLUE : RED_D} stroke={INK} strokeWidth="4.6" />; })}
      {[0, 1.2, 2.4].map((h) => { const [cx, cy] = P(x, y, z + h * (1 - squeeze * 0.3)); return <ellipse key={h} cx={cx} cy={cy} rx={rubber * s} ry={rubber * s * SIN} fill={h < 1 ? (inked > 0 ? INK_BLUE : RED_D) : RED} />; })}
      <Turned shape={BASE} x={x} y={y} z={z - squeeze * 0.6} fill={WOOD} shade={WOOD_D} light={WOOD_L} />
      {/* grain on the front of the base, and the mark that shows which way is up */}
      {[6, 9.6].map((h, i) => { const [cx, cy] = P(x, y, z + h); const r = 22.4 * s; return <path key={h} d={`M${cx - r * 0.78} ${cy + r * SIN * 0.62} Q${cx - r * 0.2} ${cy + r * SIN * (1.08 - i * 0.06)} ${cx + r * 0.3} ${cy + r * SIN * 0.95}`} fill="none" stroke={WOOD_D} strokeWidth="1.3" strokeLinecap="round" />; })}
      {(() => { const [cx, cy] = P(x, y, z + 8); const r = 22.4 * s; return <circle cx={cx} cy={cy + r * SIN} r="2" fill={RED} stroke={INK} strokeWidth="1.3" />; })()}
      <Turned shape={GRIP} x={x} y={y} z={z - squeeze * 0.6} fill={POLISH} shade={POLISH_D} light={POLISH_L} />
      {/* maker's label on the knob */}
      <g transform={`translate(${tx - 1.4} ${ty + 6.4 * s}) scale(${s} ${s * 0.86})`}>
        <circle r="6.6" fill={PAPER} stroke={INK} strokeWidth="1.8" />
        <circle r="4.6" fill="none" stroke={BLUE_D} strokeWidth="1.1" />
        <path d="M-2.6 -0.8 h5.2 M-1.8 1.4 h3.6" stroke={BLUE_D} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </g>
  );
};
/** Shadow on the desk: light comes from the upper left, so it moves off to the right and pales as the thing rises. */
const Shadow = ({ x, y, z, r, on = 0 }: { x: number; y: number; z: number; r: number; on?: number }) => {
  const [cx, cy] = P(x + z * 0.42 + 3, y - z * 0.2 - 2, on);
  return <ellipse cx={cx} cy={cy} rx={r * (1 + z * 0.004)} ry={r * SIN * (1 + z * 0.004)} fill={INK} opacity={0.3 / (1 + z * 0.045)} />;
};

export const AnmeldungObject: Draw = ({ t }) => {
  const c = t % LOOP;
  const again = t >= LOOP;
  const [x, y] = stampPlace(t);
  const z = stampHeight(t);
  const isOnPad = Math.abs(y - PAD[1]) < 12 && x > 60;
  const lift = sheetLift(t);
  // a finished sheet is drawn off to the left, and the next one lies ready under it
  const leave = reach(c, [206, 232], [0, 1]);
  const slide = -leave * 210;
  const fresh = again || c > 206;
  const pressed = c >= TOUCH && c < LEAVE ? Math.min(1, Math.max(0, 0.45 - z)) : 0;
  const dent = pressed * 0.8;
  const stamped = c >= LEAVE - 1;
  const wet = stamped ? Math.max(0, 1 - (c - LEAVE) / 46) : 0;
  const inked = c > 50 ? 1 : 0;
  const isAbovePaper = x < 52;

  /* pen: writes, moves from line to line in the air, then is put down beside the sheet */
  const now = LINES.findIndex((l) => c < l.at + l.len);
  const cur = now < 0 ? LINES.length - 1 : now;
  const line = LINES[cur];
  const q = Math.min(1, Math.max(0, (c - line.at) / line.len));
  const isWriting = c >= line.at && c < line.at + line.len;
  const nib: Point = (() => {
    if (c < line.at) {
      const before: Point = cur === 0 ? [20, 40] : LINES[cur - 1].draw(1);
      const from = cur === 0 ? 4 : LINES[cur - 1].at + LINES[cur - 1].len;
      const p = reach(c, [from, line.at], [0, 1]);
      const to = line.draw(0);
      return [before[0] + (to[0] - before[0]) * p, before[1] + (to[1] - before[1]) * p];
    }
    return line.draw(q);
  })();
  const away = reach(c, [PEN_DOWN, PEN_DOWN + 18], [0, 1]) * (1 - reach(c, [LOOP - 16, LOOP - 1], [0, 1]));
  const hover = isWriting ? 0 : cur === 0 && c < line.at ? 10 * (1 - reach(c, [4, line.at], [0, 1])) + 1 : 2.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, cur > 0 ? (c - LINES[cur - 1].at - LINES[cur - 1].len) / Math.max(1, line.at - LINES[cur - 1].at - LINES[cur - 1].len) : 0)));
  const [nx, ny] = onSheet(...nib);
  const arcUp = Math.sin(away * Math.PI) * 16;
  const tipAt: [number, number, number] = [nx + (-86 - nx) * away, ny + (150 - ny) * away, 0.6 + hover * (1 - away) + arcUp + away * 2];
  const endAt: [number, number, number] = [tipAt[0] + 24 * (1 - away) + 3 * away, tipAt[1] - 6 - away * 46, tipAt[2] + 42 * (1 - away)];
  const [p0, p1] = [P(...tipAt), P(...endAt)];
  const mid = (k: number): Point => [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];

  const sheet = (isDone: boolean) => {
    const at = (u: number, v: number): Point => {
      const [px, py] = onSheet(u, v);
      // near the stamp the paper gives a little; at the front edge the ink pulls it up
      const near = Math.exp(-((u - SEAL_U) ** 2 + (v - SEAL_V) ** 2) / 1100);
      const curl = lift * Math.max(0, (v - 112) / 56) ** 2 * (0.4 + 0.6 * (u / SW));
      return P(px, py, 0.4 + (isDone ? curl - dent * near : 0));
    };
    const rule = (u0: number, v0: number, u1: number, v1: number, w = 1) => <path key={`${u0}${v0}${u1}${v1}`} d={path([at(u0, v0), at(u1, v1)], true)} stroke={INK} strokeWidth={w} strokeLinecap="round" />;
    const box = (u0: number, v0: number, u1: number, v1: number) => path([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
    const label = (u: number, v: number, text: string, size: number, weight = 700, fill = INK) => (
      <g key={text} transform={lying(...onSheet(u, v), 0.4)}>
        <text fontFamily="Inter" fontWeight={weight} fontSize={size} fill={fill}>{text}</text>
      </g>
    );
    const bar = (u: number, v: number, len: number, w = 1.5) => <path key={`b${u}${v}`} d={path([at(u, v), at(u + len, v)], true)} stroke={GREY} strokeWidth={w} strokeLinecap="round" />;
    const bottom = Array.from({ length: 13 }, (_, i) => at((i / 12) * SW, SH));
    return (
      <>
        <path d={path([at(0, 0), at(SW, 0), at(SW, 60), at(SW, 112), at(SW, 140), ...[...bottom].reverse(), at(0, 112)])} fill={PAPER} {...o} strokeWidth={3.6} />
        {/* title in its grey box, legal small print */}
        <path d={box(32, 6, 88, 18)} fill={PAPER_D} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <g transform={lying(...onSheet(60, 15.2), 0.4)}>
          <text textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="9.2" fill={INK}>Anmeldung</text>
        </g>
        {bar(8, 22, 103, 0.9)}
        {bar(22, 25, 76, 0.9)}
        {/* the two flats side by side */}
        <path d={box(5, 29, 115, 71)} fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {rule(62, 29, 62, 71)}
        {rule(5, 42, 115, 42)}
        {rule(5, 56.5, 115, 56.5)}
        {label(7.4, 35, "Neue Wohnung", 4.9)}
        {label(64.4, 35, "Bisherige Wohnung", 4.9)}
        {bar(8, 39, 20, 1)}
        <path d={box(64.6, 36.8, 67.6, 40)} fill={PAPER} stroke={INK} strokeWidth="1.1" />
        {bar(70, 38.6, 26, 1)}
        {bar(8, 44.6, 14, 0.9)}
        {bar(65, 44.6, 18, 0.9)}
        {bar(8, 59, 22, 0.9)}
        {bar(65, 59, 16, 0.9)}
        {/* people: grey head, numbered rows */}
        <path d={box(5, 71, 115, 80)} fill={PAPER_D} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d={box(5, 80, 15, 124)} fill={PAPER_D} stroke="none" />
        <path d={box(5, 71, 115, 124)} fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {rule(15, 71, 15, 124)}
        {rule(72, 71, 72, 124)}
        {rule(90, 71, 90, 124)}
        {[91, 102, 113].map((v) => rule(5, v, 115, v))}
        {bar(18, 75.6, 42, 1.3)}
        {bar(75, 75.6, 11, 1.3)}
        {bar(93, 75.6, 17, 1.3)}
        {["1", "2", "3", "4"].map((n, i) => label(8.4, 88 + i * 11, n, 5.6))}
        {[[22, 128], [22, 132]].map(([u, v]) => bar(u - 14, v, 44, 1))}
        {/* date, signature, office */}
        {[[5, 40], [43, 80]].map(([a, b]) => <path key={a} d={box(a, 144, b, 162)} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />)}
        {bar(7.6, 147.4, 13, 1)}
        {bar(45.6, 147.4, 20, 1)}
        {rule(84, 160, 115, 160)}
        {bar(86, 163.6, 26, 1)}
        {isDone && (
          <>
            {LINES.map((l, i) => {
              const p = Math.min(1, Math.max(0, (c - l.at) / l.len));
              return p > 0 ? <path key={i} d={sweep(l, p, 0.4)} fill="none" stroke={BLUE_D} strokeWidth={i === 4 ? 1.7 : 1.5} strokeLinecap="round" strokeLinejoin="round" /> : null;
            })}
            {c > 16 && <path d={path([at(9, 38), at(30, 38)], true)} stroke={BLUE_D} strokeWidth="1.6" strokeDasharray="3 1.6" strokeLinecap="round" opacity={ease(c, 16, 20)} />}
            {c > 33 && <path d={path([at(65, 38), at(66.2, 39.6), at(69, 35.4)], true)} fill="none" stroke={BLUE_D} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
            {stamped && (
              <g transform={`${lying(SEAL[0], SEAL[1], 0.4)} rotate(-9) scale(0.88)`}>
                <Seal wet={wet} />
              </g>
            )}
          </>
        )}
      </>
    );
  };
  const appear = back(t, 0, 13);
  const stamp = <Stamp x={x} y={y} z={isOnPad || !isAbovePaper ? z : z + 0.4} tip={(x - DESK[0]) * 0.06 * Math.min(1, z / 14) + Math.sin(c / 7) * Math.min(1, z / 30)} inked={inked} squeeze={isOnPad ? Math.max(0, Math.min(1, (5 - z) / 3)) : pressed + (c < TOUCH && z < 0.3 ? 0 : 0)} />;
  const padLid = 0.24; // the lid leans back a little
  return (
    <g transform={`translate(0 ${(1 - appear) * 34})`} opacity={ease(t, 0, 5)}>
      {/* desk: top, front edge */}
      <path d={path([P(-96, -7), P(97, -7), P(97, 186), P(-96, 186)])} fill={WOOD} {...o} />
      {[[-92, 20, 16], [-20, 179, 70], [56, 12, 34], [56, 154, 34], [-92, 164, 18]].map(([gx, gy, len]) => <path key={`${gx}${gy}`} d={path([P(gx, gy), P(gx + len * 0.5, gy + 1.4), P(gx + len, gy)], true)} fill="none" stroke={WOOD_D} strokeWidth="1.6" strokeLinecap="round" />)}
      <path d={path([P(-92, 182), P(92, 182)], true)} stroke={WOOD_L} strokeWidth="2.4" strokeLinecap="round" />
      <path d={path([P(-96, -7), P(97, -7), [P(97, -7)[0] - 1, 194], [P(-96, -7)[0] + 1, 194]])} fill={WOOD_D} {...o} />
      <clipPath id="desk-top"><path d={path([P(-95, -6), P(96, -6), P(96, 185), P(-95, 185)])} /></clipPath>

      {/* sheets */}
      <g clipPath="url(#desk-top)">
        <path d={flat(LEFT + 5, TOP - SH - 3, LEFT + SW + 5, TOP - 2, 0)} fill={INK} opacity="0.22" />
        <g transform="rotate(1.6 100 120)"><path d={flat(LEFT + 1, TOP - SH - 0.6, LEFT + SW + 1, TOP - 0.6, 0.1)} fill={PAPER_D} {...o} strokeWidth={3} /></g>
        {fresh && sheet(false)}
        {!(c > 232) && (
          <g transform={`translate(${slide} ${leave * 7}) rotate(${-leave * 5} 60 150)`}>
            {lift > 0.3 && <path d={path([P(LEFT + 20, 3), P(LEFT + SW + 3, 3), P(LEFT + SW, 5 + lift), P(LEFT + 24, 5 + lift)])} fill={INK} opacity="0.25" />}
            {sheet(true)}
          </g>
        )}
      </g>

      {/* ink pad: tin box, lid leaning back, soaked felt that sinks under the stamp */}
      <path d={flat(PAD[0] - 24, PAD[1] - 30, PAD[0] + 21, PAD[1] + 28, 0)} fill={INK} opacity="0.22" transform="translate(3 3)" />
      <path d={path([P(PAD[0] - 22.5, PAD[1] + 27, 4), P(PAD[0] + 21, PAD[1] + 27, 4), P(PAD[0] + 21, PAD[1] + 27 + 46 * padLid, 44), P(PAD[0] - 22.5, PAD[1] + 27 + 46 * padLid, 44)])} fill={BLUE} {...o} strokeWidth={4} />
      <path d={path([P(PAD[0] - 18, PAD[1] + 28, 9), P(PAD[0] + 16.6, PAD[1] + 28, 9), P(PAD[0] + 16.6, PAD[1] + 37, 39), P(PAD[0] - 18, PAD[1] + 37, 39)])} fill={BLUE_D} {...none} />
      <path d={path([P(PAD[0] - 14, PAD[1] + 35, 34), P(PAD[0] - 4, PAD[1] + 35, 34)], true)} stroke={BLUE_L} strokeWidth="2.4" strokeLinecap="round" />
      <path d={path([P(PAD[0] - 22.5, PAD[1] - 28, 0), P(PAD[0] + 21, PAD[1] - 28, 0), P(PAD[0] + 21, PAD[1] - 28, 5), P(PAD[0] + 21, PAD[1] + 27, 5), P(PAD[0] - 22.5, PAD[1] + 27, 5), P(PAD[0] - 22.5, PAD[1] - 28, 5)])} fill={BLUE_D} {...o} strokeWidth={4} />
      <path d={flat(PAD[0] - 22.5, PAD[1] - 28, PAD[0] + 21, PAD[1] + 27, 5)} fill={BLUE} {...d} strokeWidth={2.4} />
      <path d={flat(PAD[0] - 18.6, PAD[1] - 23.6, PAD[0] + 16.6, PAD[1] + 22.6, 5)} fill={INK_BLUE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={path([P(PAD[0] - 14, PAD[1] + 17, 5), P(PAD[0] - 2, PAD[1] + 17, 5)], true)} stroke="#5D73D6" strokeWidth="2.2" strokeLinecap="round" />
      {c > 56 && c < 200 && (() => { const [cx, cy] = P(PAD[0] - 0.6, PAD[1], 5); return <ellipse cx={cx} cy={cy} rx={18} ry={18 * SIN} fill="none" stroke="#1D2C78" strokeWidth="1.8" opacity={0.8 * (1 - ease(c, 120, 200))} />; })()}

      {/* key to the new flat */}
      <g transform={lying(-85, 34)} opacity={ease(t, 8, 13)}>
        <g transform={`rotate(${6 + reach(c, [206, 214, 232], [0, -7, 0])})`}>
          <ellipse cx="1.6" cy="2.4" rx="10" ry="10" fill={INK} opacity="0.2" />
          <path d="M-2 7 H3 V34 L0.5 37.4 L-2 34 Z M3 20 h5 v4 h-5 M3 27.4 h4 v4 h-4" fill={YELLOW} {...d} strokeWidth={2.6} />
          <circle r="9.6" fill={YELLOW} {...d} />
          <path d="M3 -8 A8.4 8.4 0 0 1 3 8 A11 11 0 0 0 3 -8 Z" fill={YELLOW_D} {...none} />
          <circle cy="-2" r="3.4" fill={WOOD} {...d} strokeWidth={2.4} />
          <path d="M0 -8 V-16" {...d} strokeWidth={2.4} />
          <rect x="-8" y="-33" width="16" height="17.6" rx="2.6" fill={RED} {...d} strokeWidth={2.6} />
          <path d="M-5 -25 L0 -29.6 L5 -25 M-3.4 -25.6 V-20 H3.4 V-25.6" fill="none" stroke={PAPER} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>

      {/* pen with its shadow */}
      <g opacity={ease(t, 3, 8)}>
        <path d={path([P(tipAt[0] + tipAt[2] * 0.4, tipAt[1] - tipAt[2] * 0.2, 0.4), P(endAt[0] + endAt[2] * 0.4, endAt[1] - endAt[2] * 0.2, 0.4)], true)} stroke={INK} strokeWidth="5" strokeLinecap="round" opacity="0.16" />
        <path d={path([mid(0.2), p1], true)} stroke={INK} strokeWidth="11.4" strokeLinecap="round" />
        <path d={path([p0, mid(0.22)], true)} stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d={path([mid(0.03), mid(0.2)], true)} stroke="#C3CBD8" strokeWidth="2.6" strokeLinecap="round" />
        <path d={path([mid(0.22), p1], true)} stroke={BLUE} strokeWidth="6.4" strokeLinecap="round" />
        <path d={path([mid(0.22), mid(0.42)], true)} stroke={BLUE_D} strokeWidth="6.4" strokeLinecap="butt" />
        <path d={path([mid(0.5), mid(0.94)], true)} stroke={BLUE_L} strokeWidth="1.8" strokeLinecap="round" transform="translate(-1.4 -0.8)" />
        <path d={path([mid(0.66), mid(1.0)], true)} stroke="#C3CBD8" strokeWidth="2" strokeLinecap="round" transform="translate(2.4 1.2)" />
      </g>

      {/* stamp */}
      <Shadow x={x} y={y} z={Math.max(0, isOnPad ? z - 5 : z)} r={22} on={isOnPad ? 5 : 0} />
      {stamp}
      {/* the moment of contact: a short ring on the paper */}
      {c >= TOUCH && c < TOUCH + 9 && (() => { const [cx, cy] = P(SEAL[0], SEAL[1], 0.4); const k = (c - TOUCH) / 9; return <ellipse cx={cx} cy={cy} rx={24 + k * 12} ry={(24 + k * 12) * SIN} fill="none" stroke={SKY} strokeWidth={3 * (1 - k) + 0.4} opacity={1 - k} />; })()}
    </g>
  );
};
