import { blend, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREY, INK, PAPER, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, o } from "./objectStyle";
import { M, doorApart, doorLamp, doorOut, pitchOf, toGo, wireSwing } from "./tramMotion";
import { type Vec3, camera } from "./physics";
import { Own } from "./ownIds";

/**
 * Tram: a modern low-floor tram rolls into its stop, seen from the platform in front of its nose. Real proportions
 * (2.5 m wide, 3.6 m high, one car of about 8 m): leaning windscreen in a black face with small lamp
 * clusters, amber line display, black window band, hidden bogies, sliding plug doors that stand outside the wall when
 * they are open, one-armed pantograph under a single wire, rails flush in the street, a kerb as high as the floor. One
 * complete car on its own piece of street and platform: nothing is cut off at the edge of the artboard.
 * Stop sign: the official green H. Braking, nod, doors and wire are simulated (tramMotion.ts).
 */
const BODY = "#E4E8EE";
const BODY_D = "#C2CAD6";
const BLACK = "#22262E";
const BLACK_L = "#3C4350";
const SILVER = "#C9CED6";
const AMBER = "#FFB02E";

const cam = camera(100, 128, 330);
const GROUND = 178;
const ANGLE = (43 * Math.PI) / 180;
const [CA, SA] = [Math.cos(ANGLE), Math.sin(ANGLE)];
const NOSE: [number, number] = [139, 26]; // x, z of the near corner of the nose when it stands
const [W, H] = [2.5 * M, 3.62 * M];
/** Street coordinates: s along the track backwards from where the nose stops, w across from the platform side, h up. */
const G = (s: number, w: number, h = 0): Vec3 => [NOSE[0] - s * CA + w * SA, GROUND - h, NOSE[1] - s * SA - w * CA];
const smooth = (a: number, b: number, v: number) => { const p = Math.min(1, Math.max(0, (v - a) / (b - a))); return p * p * (3 - 2 * p); };
const line = (points: Vec3[]) => cam.path(points, true);
const thin = { ...d, strokeWidth: 2.2 };
const FIRST = 8.2 * M; // length of the first section

export const TramObject: Draw = ({ t }) => {
  const off = toGo(t);
  const appear = soft(t, 0, 14);
  const lamp = doorLamp(t);
  const out = doorOut(t);
  const apart = doorApart(t);
  const swing = wireSwing(t);

  /** On the tram: s from its nose, h above the rail; the body tips about its first bogie. */
  const body = (section: number, about: number) => {
    const a = (pitchOf(t, section) * Math.PI) / 180;
    return (s: number, w: number, h: number): Vec3 => G(s + off - (h - 10) * Math.sin(a) * 0.6, w, h - (about - s) * Math.sin(a));
  };
  const A = body(0, 78);
  /** The nose: rounded in plan, the screen leaning back. */
  const lean = (h: number) => 2 + smooth(0.26 * H, H, h) * 17 + (h < 0.12 * H ? 1.5 : 0);
  const nose = (w: number, h: number) => A(lean(h) + 7.5 * Math.abs((2 * w) / W - 1) ** 2.6, w, h);
  const span = (n: number, f: (k: number) => Vec3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const face = (w0: number, h0: number, w1: number, h1: number) =>
    cam.path([...span(8, (k) => nose((w0 + (w1 - w0) * k) * W, h0 * H)), ...span(6, (k) => nose(w1 * W, (h0 + (h1 - h0) * k) * H)), ...span(8, (k) => nose((w1 - (w1 - w0) * k) * W, h1 * H)), ...span(6, (k) => nose(w0 * W, (h1 - (h1 - h0) * k) * H))]);
  const front = (h: number) => lean(h * H) + 7.5;
  const wall = (F: typeof A, s0: number, h0: number, s1: number, h1: number, n = 0) => cam.path([F(s0, -n, h0 * H), F(s1, -n, h0 * H), F(s1, -n, h1 * H), F(s0, -n, h1 * H)]);
  /** A band along the first section, starting at the slanted edge of the nose. */
  const band = (h0: number, h1: number, s1 = FIRST) => cam.path([...span(5, (k) => { const h = h0 + (h1 - h0) * k; return A(front(h), 0, h * H); }), A(s1, 0, h1 * H), A(s1, 0, h0 * H)]);
  const place = (F: (a: number, b: number) => Vec3, a: number, b: number) => {
    const p = cam.point(F(a, b));
    const px = cam.point(F(a + 1, b));
    const py = cam.point(F(a, b - 1));
    return `matrix(${px[0] - p[0]} ${px[1] - p[1]} ${py[0] - p[0]} ${py[1] - p[1]} ${p[0]} ${p[1]})`;
  };

  /* wire above the middle of the track, lower between its hangers, lifted where the pantograph presses */
  const HEAD_S = 192;
  const wireAt = (s: number) => {
    const between = 1.5 * H - 3 * Math.sin((((s + 400) % 230) / 230) * Math.PI);
    return between + 2.4 * Math.exp(-(((s - HEAD_S - off) / 34) ** 2)) + Math.sin(s / 40 + t / 12) * swing * 0.8;
  };
  const wire = (s: number): Vec3 => G(s, W / 2, wireAt(s));
  /* pantograph: two bars solved between its foot and the wire */
  const foot: [number, number] = [HEAD_S - 16, H + 5];
  const head: [number, number] = [HEAD_S, wireAt(HEAD_S + off) - 1];
  const [l1, l2] = [36, 40];
  const dist = Math.min(l1 + l2 - 1, Math.hypot(head[0] - foot[0], head[1] - foot[1]));
  const bend = Math.acos((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist));
  const g = Math.atan2(head[1] - foot[1], head[0] - foot[0]) - bend;
  const knee: [number, number] = [foot[0] + Math.cos(g) * l1, foot[1] + Math.sin(g) * l1];

  const [D0, D1] = [2.55 * M, 3.95 * M]; // door opening
  const [DB, DT] = [0.105, 0.83];
  const half = (D1 - D0) / 2;
  const leaf = (k: -1 | 1) => {
    const shift = k * apart * half * 0.97;
    const [a, b] = k < 0 ? [D0 + shift, D0 + half + shift] : [D0 + half + shift, D1 + shift];
    const n = out * 0.08 * M;
    return (
      <g key={k} strokeLinejoin="round">
        {out > 0.05 && <path d={wall(A, a + 1, DB, b + 1.6, DT, 0.2)} fill={INK} opacity="0.4" />}
        <path d={wall(A, a, DB, b, DT, n)} fill={BLACK} stroke={INK} strokeWidth="2.4" />
        <path d={wall(A, a + 2.4, 0.3, b - 2.4, DT - 0.05, n + 0.1)} fill={SKY} stroke={INK} strokeWidth="1.4" />
        <path d={cam.path([A(a + 4, -n, 0.72 * H), A(a + 8, -n, 0.72 * H), A(a + 11, -n, 0.4 * H), A(a + 7, -n, 0.4 * H)])} fill={PAPER} opacity="0.7" />
        <path d={line([A(k < 0 ? b - 0.6 : a + 0.6, -n, DB * H + 1), A(k < 0 ? b - 0.6 : a + 0.6, -n, DT * H - 1)])} stroke={GREY} strokeWidth="1.5" />
        {k > 0 && (() => { const [x, y] = cam.point(A(a + 1.6, -n - 0.4, 0.27 * H)); return <g transform={`translate(${x} ${y})`}><circle r="2.5" fill={BODY_D} /><circle r="2.5" fill="#46D07C" opacity={lamp.green} /><circle r="2.5" fill={blend(lamp.beat, RED_D, RED)} opacity={lamp.red} /><circle r="2.5" fill="none" stroke={INK} strokeWidth="1.2" /></g>; })()}
      </g>
    );
  };
  const reflect = (F: typeof A, s0: number, s1: number, seed: number) => {
    const s = s0 + ((((seed - off * 1.2) % (s1 - s0)) + (s1 - s0)) % (s1 - s0));
    return <path d={cam.path([F(s, 0, 0.64 * H), F(Math.min(s1, s + 9), 0, 0.64 * H), F(Math.min(s1, s + 15), 0, 0.37 * H), F(Math.min(s1, s + 6), 0, 0.37 * H)])} fill={PAPER} opacity="0.38" />;
  };
  const windows = (F: typeof A, s0: number, s1: number, seats: number[]) => (
    <g strokeLinejoin="round">
      <path d={wall(F, s0, 0.36, s1, 0.8)} fill="#AFC8EA" stroke={INK} strokeWidth="1.6" />
      {seats.map((s) => <path key={s} d={cam.path([F(s, 0, 0.36 * H), F(s, 0, 0.5 * H), F(s + 2, 0, 0.53 * H), F(s + 9, 0, 0.53 * H), F(s + 11, 0, 0.5 * H), F(s + 11, 0, 0.36 * H)])} fill={BLUE} stroke={INK} strokeWidth="1.3" />)}
      {seats.map((s) => <path key={s} d={line([F(s + 15, 0, 0.36 * H), F(s + 15, 0, 0.8 * H)])} stroke={YELLOW} strokeWidth="1.7" />)}
      {reflect(F, s0, s1, 40)}
      <path d={wall(F, s0, 0.36, s1, 0.8)} fill="none" stroke={INK} strokeWidth="1.6" />
    </g>
  );
  const bogie = (F: typeof A, s0: number) => (
    <g strokeLinejoin="round">
      {[12, 42].map((s) => { const [x, y] = cam.point(F(s0 + s, 3, 5)); const r = 6 * cam.scaleAt(F(s0 + s, 3, 5)[2]); return <g key={s}><ellipse cx={x} cy={y} rx={r * 0.8} ry={r} fill={GREY} stroke={INK} strokeWidth="2" /><path d={`M${x} ${y - r * 0.7} V${y + r * 0.7}`} stroke={INK} strokeWidth="1.6" transform={`rotate(${(-off / 8.1) * 57.3} ${x} ${y})`} /></g>; })}
      <path d={cam.path([F(s0, -0.6, 0.055 * H), F(s0 + 4, -0.6, 0.2 * H), F(s0 + 8, -0.6, 0.235 * H), F(s0 + 46, -0.6, 0.235 * H), F(s0 + 50, -0.6, 0.2 * H), F(s0 + 54, -0.6, 0.055 * H)])} fill={BODY} stroke={INK} strokeWidth="2" />
      <path d={line([F(s0 + 9, -0.7, 0.19 * H), F(s0 + 30, -0.7, 0.19 * H)])} stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  );
  const KERB = 0.3 * M;
  const EDGE = -4; // the platform starts this far from the wall
  const mast = (s: number) => {
    const at = (w: number, h: number) => G(s, w, h);
    return (
      <g key={s}>
        <path d={line([at(W + 26, 0), at(W + 26, 1.72 * H)])} stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d={line([at(W + 26, 1), at(W + 26, 1.71 * H)])} stroke={GREY} strokeWidth="2" strokeLinecap="round" />
        <path d={line([at(W + 26, 1.62 * H), at(W / 2, 1.52 * H)])} stroke={INK} strokeWidth="2.4" />
      </g>
    );
  };
  return (
    <g opacity={appear}>
      <g>
        {/* houses across the street */}
        {[[48, 60, "#F4CDBE", 162], [82, 76, "#F6E3C4", 165], [152, 66, "#D5F0DF", 172]].map(([x, h, fill, foot], i) => (
          <g key={i}>
            <path d={`M${x} ${foot} V${142 - (h as number)} L${(x as number) + 17} ${128 - (h as number)} L${(x as number) + 34} ${142 - (h as number)} V${foot} Z`} fill={fill as string} stroke="#B6AFA8" strokeWidth="2.2" strokeLinejoin="round" />
            {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={(x as number) + 6 + (k % 2) * 13} y={148 - (h as number) + Math.floor(k / 2) * 17} width="8" height="10" rx="1" fill={(k + i) % 4 ? PAPER : YELLOW_L} stroke="#B6AFA8" strokeWidth="1.5" />)}
          </g>
        ))}
        {/* street with the rails lying flush in it */}
        <path d={cam.path([G(-30, -6), G(-30, W / 2 + 36), G(226, W / 2 + 36), G(226, -6)])} fill="#9BA3AF" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d={cam.path([G(-30, W / 2 - 34), G(-30, W / 2 + 34), G(226, W / 2 + 34), G(226, W / 2 - 34)])} fill="#ABB2BD" />
        {[W / 2 - 0.717 * M, W / 2 + 0.717 * M].map((w) => (
          <g key={w}>
            <path d={cam.path([G(-30, w - 1.8), G(-30, w + 1.8), G(226, w + 1.8), G(226, w - 1.8)])} fill={INK} />
            <path d={cam.path([G(-30, w - 1.2), G(-30, w + 0.2), G(226, w + 0.2), G(226, w - 1.2)])} fill={PAPER} />
          </g>
        ))}
        {[-24, -8].map((s) => <path key={s} d={line([G(s, W / 2 - 30), G(s, W / 2 + 30)])} stroke="#8D95A2" strokeWidth="1.4" />)}
        {mast(212)}
        {mast(-18)}

        <g strokeLinecap="round" strokeLinejoin="round">
          <path d={line([A(foot[0] - 12, W / 2, H + 3), A(foot[0] + 14, W / 2, H + 3)])} stroke={INK} strokeWidth="5" />
          {[[foot, knee, 5], [knee, head, 3.4]].map(([a, b, w], i) => <path key={i} d={line([A((a as number[])[0], W / 2, (a as number[])[1]), A((b as number[])[0], W / 2, (b as number[])[1])])} stroke={i ? RED_D : INK} strokeWidth={w as number} />)}
          <path d={line([A(head[0], W / 2 - 24, head[1] - 5), A(head[0], W / 2 - 18, head[1]), A(head[0], W / 2 + 18, head[1]), A(head[0], W / 2 + 24, head[1] - 5)])} fill="none" stroke={INK} strokeWidth="3.4" />
        </g>
        {/* ---- first section ---- */}
        <g strokeLinejoin="round">
          {/* roof with its boxes */}
          <path d={cam.path([...span(8, (k) => nose(k * W, H)), A(FIRST, W, H), A(FIRST, 0, H)])} fill={BODY_D} {...o} strokeWidth={3.4} />
          {[[46, 96], [104, 150]].map(([a, b]) => (
            <g key={a}>
              <path d={cam.path([A(a, 9, H + 9), A(b, 9, H + 9), A(b, W - 9, H + 9), A(a, W - 9, H + 9)])} fill={PAPER} stroke={INK} strokeWidth="1.8" />
              <path d={cam.path([A(a, 9, H), A(b, 9, H), A(b, 9, H + 9), A(a, 9, H + 9)])} fill={BODY} stroke={INK} strokeWidth="2" />
              <path d={cam.path([A(a, 9, H), A(a, W - 9, H), A(a, W - 9, H + 9), A(a, 9, H + 9)])} fill={BODY_D} stroke={INK} strokeWidth="2" />
              {[0.3, 0.5, 0.7].map((k) => <path key={k} d={line([A(a + (b - a) * k, 8.6, H + 2.4), A(a + (b - a) * k, 8.6, H + 6.6)])} stroke={GREY} strokeWidth="1.5" />)}
            </g>
          ))}
          {/* wall: light grey with a red cab, black window band between silver lines */}
          <path d={band(0.03, 1)} fill={BODY} {...o} strokeWidth={4} />
          <path d={band(0.03, 1, 2.3 * M)} fill={RED} />
          <path d={band(0.31, 0.895)} fill={BLACK} />
          <path d={line([A(front(0.9), 0, 0.905 * H), A(FIRST, 0, 0.905 * H)])} stroke={SILVER} strokeWidth="1.8" />
          <path d={line([A(front(0.3), 0, 0.3 * H), A(FIRST, 0, 0.3 * H)])} stroke={SILVER} strokeWidth="1.8" />
          <path d={line([A(2.4 * M, 0, 0.955 * H), A(FIRST - 20, 0, 0.955 * H)])} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
          {/* window of the cab, with the slanted front edge */}
          <path d={cam.path([A(16, 0, 0.36 * H), A(19, 0, 0.62 * H), A(26, 0, 0.8 * H), A(54, 0, 0.8 * H), A(56, 0, 0.78 * H), A(56, 0, 0.42 * H), A(48, 0, 0.36 * H)])} fill="#8FB0DE" stroke={INK} strokeWidth="1.8" />
          <path d={cam.path([A(26, 0, 0.74 * H), A(33, 0, 0.74 * H), A(41, 0, 0.42 * H), A(33, 0, 0.42 * H)])} fill={PAPER} opacity="0.45" />
          {windows(A, D1 + 0.75 * M, FIRST - 8, [D1 + 34, D1 + 66])}
          {bogie(A, D1 + 40)}
          {/* the doorway: warm light, floor level with the kerb, yellow poles, a seat */}
          <path d={wall(A, D0, DB, D1, DT)} fill={INK} {...thin} />
          <path d={wall(A, D0 + 1, DB, D1 - 1, DT - 0.01)} fill="#FFE9B0" />
          <Own.clipPath id="tram-doorway"><path d={wall(A, D0, DB, D1, DT)} /></Own.clipPath>
          <Own.g clipPath="url(#tram-doorway)">
          <path d={cam.path([A(D0 + 1, 0, DB * H), A(D1 - 1, 0, DB * H), A(D1 - 1, 22, DB * H), A(D0 + 1, 22, DB * H)])} fill={BLACK_L} />
          <path d={cam.path([A(D1 - 13, 20, DB * H + 2), A(D1 - 13, 20, 0.42 * H), A(D1 - 2, 20, 0.42 * H), A(D1 - 2, 20, DB * H + 2)])} fill={BLUE} stroke={INK} strokeWidth="1.4" />
          {[D0 + 9, D1 - 7].map((s) => <path key={s} d={line([A(s, 8, DB * H + 1), A(s, 8, (DT - 0.02) * H)])} stroke={YELLOW} strokeWidth="2.4" />)}
          </Own.g>
          <path d={wall(A, D0, DB, D1, DT)} fill="none" {...thin} />
          {leaf(1)}
          {leaf(-1)}
        </g>

        {/* ---- nose ---- */}
        <g strokeLinejoin="round">
          <path d={face(0, 0.03, 1, 1)} fill={RED} {...o} strokeWidth={4} />
          <path d={face(0.02, 0.055, 0.98, 0.1)} fill={RED_D} />
          <path d={cam.path([...span(6, (k) => nose((0.06 + k * 0.4) * W, 0.23 * H))].concat(span(6, (k) => nose((0.46 - k * 0.4) * W, 0.2 * H))))} fill="#FF7A80" />
          {/* black mask with the lamps, screen, display */}
          <path d={face(0.05, 0.27, 0.95, 0.965)} fill={BLACK} stroke={INK} strokeWidth="2" />
          <path d={face(0.11, 0.425, 0.89, 0.835)} fill="#7E9FCF" stroke={INK} strokeWidth="1.8" />
          <path d={cam.path([nose(0.2 * W, 0.82 * H), nose(0.36 * W, 0.82 * H), nose(0.24 * W, 0.44 * H), nose(0.12 * W, 0.44 * H), nose(0.12 * W, 0.56 * H)])} fill={PAPER} opacity="0.4" />
          <path d={cam.path([nose(0.42 * W, 0.82 * H), nose(0.47 * W, 0.82 * H), nose(0.35 * W, 0.44 * H), nose(0.3 * W, 0.44 * H)])} fill={PAPER} opacity="0.3" />
          {/* dashboard and headrest behind the glass */}
          <path d={cam.path([nose(0.13 * W, 0.432 * H), nose(0.87 * W, 0.432 * H), nose(0.84 * W, 0.49 * H), nose(0.6 * W, 0.515 * H), nose(0.3 * W, 0.5 * H)])} fill={BLACK_L} />
          <path d={cam.path([nose(0.52 * W, 0.5 * H), nose(0.53 * W, 0.62 * H), nose(0.66 * W, 0.62 * H), nose(0.67 * W, 0.5 * H)])} fill={BLUE_D} stroke={INK} strokeWidth="1.2" />
          <path d={line([nose(0.8 * W, 0.4 * H), nose(0.6 * W, 0.6 * H)])} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d={line([nose(0.7 * W, 0.46 * H), nose(0.52 * W, 0.72 * H)])} stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d={face(0.16, 0.855, 0.84, 0.945)} fill="#14161B" stroke={SILVER} strokeWidth="0.9" />
          <g transform={place((a, b) => nose(a, b), 0.21 * W, 0.873 * H)}>
            <text fontFamily="Barlow Condensed" fontWeight="700" fontSize="7.4" fill={AMBER} textLength={0.43 * W} lengthAdjust="spacingAndGlyphs">5 ZENTRUM</text>
          </g>
          {[0.17, 0.83].map((k) => (
            <g key={k}>
              {[[0, 0.345, 3.3, "#FFF6D8"], [k < 0.5 ? 0.09 : -0.09, 0.325, 2.1, "#FFF6D8"], [k < 0.5 ? -0.04 : 0.04, 0.4, 1.7, AMBER]].map(([dk, h, r, fill], i) => { const p = nose((k + (dk as number)) * W, (h as number) * H); const [x, y] = cam.point(p); return <circle key={i} cx={x} cy={y} r={(r as number) * cam.scaleAt(p[2])} fill={fill as string} stroke={INK} strokeWidth="1.3" />; })}
            </g>
          ))}
          <path d={face(0.2, 0.115, 0.8, 0.165)} fill={BLACK_L} stroke={INK} strokeWidth="1.6" />
          {(() => { const [x, y] = cam.point(nose(0.5 * W, 0.98 * H)); return <circle cx={x} cy={y} r="2.4" fill="#FFF6D8" stroke={INK} strokeWidth="1.3" />; })()}
          {/* mirror arm */}
          <path d={line([A(18, 0, 0.84 * H), A(9, -7, 0.83 * H)])} stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d={cam.path([A(10, -8, 0.83 * H), A(10, -4, 0.83 * H), A(10, -4, 0.66 * H), A(10, -8, 0.66 * H)])} fill={BLACK} stroke={INK} strokeWidth="2" />
        </g>

        {/* ---- contact wire ---- */}
        <path d={line(Array.from({ length: 24 }, (_, i) => wire(-18 + i * 10)))} fill="none" stroke={INK} strokeWidth="2.2" />

        {/* ---- platform: as high as the floor, white edge, ribbed strip for the blind ---- */}
        <path d={cam.path([G(-46, EDGE, KERB), G(222, EDGE, KERB), G(222, -36, KERB), G(-46, -36, KERB)])} fill="#D9D3CA" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d={cam.path([G(-46, EDGE, KERB), G(222, EDGE, KERB), G(222, EDGE - 4, KERB), G(-46, EDGE - 4, KERB)])} fill={PAPER} stroke={INK} strokeWidth="1.2" />
        <path d={cam.path([G(-46, EDGE - 15, KERB), G(222, EDGE - 15, KERB), G(222, EDGE - 25, KERB), G(-46, EDGE - 25, KERB)])} fill="#F3EFE8" stroke="#B9B0A3" strokeWidth="1.2" />
        {[-17.6, -20, -22.4].map((w) => <path key={w} d={line([G(-46, EDGE + w, KERB), G(222, EDGE + w, KERB)])} stroke="#B9B0A3" strokeWidth="1.1" />)}
        {[-20, 10, 40, 70, 100, 130, 160, 190].map((s) => <path key={s} d={line([G(s, EDGE - 27, KERB), G(s, -36, KERB)])} stroke="#BDB5A8" strokeWidth="1.2" />)}
        <path d={cam.path([G(-46, -36, KERB), G(222, -36, KERB), G(222, -36, 0), G(-46, -36, 0)])} fill="#B9B0A3" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        {/* light falling out of the open door */}
        {apart > 0.02 && <path d={cam.path([G(D0 + half - apart * half, EDGE - 4, KERB), G(D0 + half + apart * half, EDGE - 4, KERB), G(D0 + half + apart * (half + 10), EDGE - 36, KERB), G(D0 + half - apart * (half + 10), EDGE - 36, KERB)])} fill="#FFE08A" opacity={0.55 * apart} />}
        {/* a leaf, carried along by the air of the passing nose */}
        {(() => { const k = soft(t, 6, 66); const [x, y] = cam.point(G(6 - k * 26, EDGE - 22 - k * 16, KERB + Math.sin(k * Math.PI) * 13 + 0.5)); return <path d="M-4 0 Q0 -4 5 0 Q0 3.4 -4 0 Z" fill={YELLOW} stroke={INK} strokeWidth="1.2" transform={`translate(${x} ${y}) rotate(${k * 200})`} />; })()}
      </g>

      {/* ---- stop sign ---- */}
      <g transform={`translate(149 ${(1 - soft(t, 3, 27)) * 30 - 3})`} opacity={soft(t, 3, 17)}>
        <path d="M26 184 V58" {...o} strokeWidth={7} />
        <path d="M26 182 V58" stroke={SILVER} strokeWidth="2.6" />
        <rect x="6" y="14" width="40" height="58" rx="7" fill={PAPER} {...o} strokeWidth={4} />
        <circle cx="26" cy="34" r="16" fill={YELLOW} />
        <circle cx="26" cy="34" r="13.2" fill="none" stroke="#008351" strokeWidth="4.6" />
        <circle cx="26" cy="34" r="16" fill="none" stroke={YELLOW_D} strokeWidth="1" />
        <path d="M21 25.8 V42.2 M31 25.8 V42.2 M21 34 H31" stroke="#008351" strokeWidth="3.4" />
        <text x="26" y="62" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="8" fill={INK}>Zentrum</text>
        <rect x="14" y="92" width="24" height="33" rx="2" fill={PAPER} {...d} />
        <rect x="16.6" y="95" width="18.8" height="6" fill={GREEN} opacity="0.9" />
        <path d="M18 106 h15 M18 111 h11 M18 116 h15 M18 121 h8" stroke={BLUE_L} strokeWidth="2" strokeLinecap="round" />
        <path d="M14 184 H38" {...o} strokeWidth={6} />
      </g>
    </g>
  );
};
