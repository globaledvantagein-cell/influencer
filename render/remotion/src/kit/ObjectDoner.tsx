import { type Draw, INK, PAPER, PAPER_D, RED, RED_D, YELLOW_L, back, d, ease, none, o } from "./objectStyle";
import { BEGIN, CUTS, CUT_ANGLE, FILM, LOOP, MEAT, MOUTH, POINTS, RAIL, SALAD, SAUCES, SPIT_X, STRIPS, type Bit, bedded, breadAt, coneAt, cutAt, drizzle, knife, ladle, loose, saladAt, shovel, spin, strip, tongs } from "./donerMotion";
import { soften } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Döner: the grill of a Berlin snack shop. Two steel wings open like a book behind the meat, each with four glowing
 * ceramic burners behind wire mesh; the spit hangs from its motor and turns; below it the pan with holes. In front the
 * counter with three sauces, tomato, white and red cabbage, and the bread in its paper pocket.
 * The cone is a real surface: cracks between the layers, crust and juice runs sit at an angle on it, travel sideways and
 * get narrow at the edges, while the light stays with the burners. A cut leaves a pale facet that turns away and browns.
 * All movement comes from donerMotion.ts.
 */
const STEEL = "#C3CBD8";
const STEEL_L = "#E6EBF2";
const STEEL_D = "#8D97A8";
const STEEL_DD = "#5F6878";
const BRASS = "#D8A63C";
const MEAT_M = "#C06A2E";
const MEAT_D = "#8A4A1C";
const MEAT_L = "#F0AE5C";
const CRACK = "#EBCB95";
const FRESH = "#E9BB8A";
const CRUST = "#C98B45";
const CRUST_L = "#E5B26C";
const CRUST_D = "#94602B";
const CRUMB = "#F6E3BE";
const HERB = "#FFF3CF";
const CHILLI = "#C4311B";
const thin = { ...d, strokeWidth: 2.4 };
const rad = Math.PI / 180;
type Point = [number, number];
const line = (points: Point[]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L")}`;
const area = (points: Point[]) => `${line(points)} Z`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A steady pick from 0 to 1 for thing number `i`. */
const pick = (i: number, salt = 0) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };

/* ------------------------------------------------------------------ the cone of meat */
/** Uneven skin at height y; `a` is an angle fixed to the meat, and everything repeats after half a turn. */
const uneven = (y: number, a: number) => Math.sin(2 * a * rad + y * 0.23) * 0.5 + Math.sin(4 * a * rad - y * 0.41 + 1) * 0.35 + Math.sin(6 * a * rad + y * 0.6) * 0.25;
const dipAt = (y: number) => 1.2 + ((y - MEAT[0]) / (MEAT[1] - MEAT[0])) * 3.4;
/** A place on the surface: `p` = angle from the front, to the right. We look very slightly from above. */
const onMeat = (p: number, y: number, turn: number): Point => [SPIT_X + coneAt(y) * (1 + uneven(y, p + turn) * 0.02) * Math.sin(p * rad), y + dipAt(y) * Math.cos(p * rad)];
const LAYERS = range(13).map((i) => 32.5 + i * 6 + (pick(i) - 0.5) * 1.4);

const Cone = ({ t }: { t: number }) => {
  const turn = spin(t);
  const c = t % LOOP;
  const ys = range(35).map((i) => MEAT[0] + ((MEAT[1] - MEAT[0]) * i) / 34);
  const outline = area([...ys.map((y) => onMeat(90, y, turn)), ...range(11).map((i) => onMeat(90 - (i + 1) * 15, MEAT[1], turn)), ...ys.slice().reverse().map((y) => onMeat(-90, y, turn))]);
  /** All angles of the front half that something fixed at `a` on the meat is seen under. */
  const front = (a: number) => [0, 180].map((s) => ((((a + s - turn + 90) % 360) + 360) % 360) - 90).filter((p) => p > -90 && p < 90);
  const band = (p: number, wide: number, y: number) => range(5).map((i) => onMeat(Math.max(-90, Math.min(90, p - wide + (wide * i) / 2)), y + uneven(y * 3 + i, p + turn) * 0.8, turn));
  const edge = (from: number, to: number) => area([...ys.map((y) => onMeat(from, y, turn)), ...ys.slice().reverse().map((y) => onMeat(to, y, turn))]);
  return (
    <>
      <path d={outline} fill={MEAT_M} {...none} />
      <Own.clipPath id="doner-cone"><path d={outline} /></Own.clipPath>
      <Own.g clipPath="url(#doner-cone)" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* the light belongs to the burners left and right behind, not to the meat */}
        <path d={edge(-34, 38)} fill={MEAT_D} opacity="0.24" />
        <path d={edge(-90, -50)} fill={MEAT_L} opacity="0.6" />
        <path d={edge(56, 90)} fill={MEAT_L} opacity="0.6" />
        <path d={edge(-90, -70)} fill={YELLOW_L} opacity="0.5" />
        <path d={edge(74, 90)} fill={YELLOW_L} opacity="0.5" />
        {/* roasted crust: dark and golden patches along the layers */}
        {LAYERS.map((y, i) => range(5).map((k) => front(k * 36 + pick(i * 5 + k) * 24).map((p) => (
          <path key={`${i}${k}${p}`} d={line(band(p, 8 + pick(i * 5 + k, 1) * 9, y + 3.2))} stroke={(i * 5 + k) % 3 === 0 ? MEAT_L : MEAT_D} strokeWidth={(i * 5 + k) % 3 === 0 ? 1.8 : 2.2 + pick(i * 5 + k, 2) * 1.6} opacity={(i * 5 + k) % 3 === 0 ? 0.85 : 0.75} />
        ))))}
        {/* cracks between the layers: pale, broken, a dark line of shadow under them */}
        {LAYERS.map((y, i) => {
          const runs: Point[][] = [[]];
          for (let p = -90; p <= 90; p += 6) {
            if (uneven(y * 7, p + turn) > -0.3) runs[runs.length - 1].push(onMeat(p, y + uneven(y * 5, p + turn) * 1.5, turn));
            else if (runs[runs.length - 1].length) runs.push([]);
          }
          return runs.filter((r) => r.length > 1).map((r, k) => (
            <g key={`${i}${k}`}>
              <path d={line(r)} stroke="#6E3714" strokeWidth="1.8" transform="translate(0 1.1)" />
              <path d={line(r)} stroke={CRACK} strokeWidth="1.2" />
            </g>
          ));
        })}
        {/* juice that ran down from a crack: few, short, thin at the top, with a drop at the end */}
        {range(4).map((k) => front(k * 45 + pick(k, 5) * 26).map((p) => {
          const [from, long, wide] = [LAYERS[2 + ((k * 5) % 8)] + 1, 7 + pick(k, 7) * 8, 0.9 + pick(k, 8) * 0.5];
          const side = (w: number) => range(6).map((i) => { const [x, y] = onMeat(p + Math.sin(i * 1.1 + k) * 1.2, from + (long * i) / 5, turn); return [x + w * wide * (0.25 + 0.75 * (i / 5) ** 1.5) * Math.cos(p * rad), y] as Point; });
          return <path key={`${k}${p}`} d={`${line(side(-1))} q${wide * Math.cos(p * rad)} 2.2 ${2 * wide * Math.cos(p * rad)} 0 ${line(side(1).reverse()).replace("M", "L")} Z`} fill="#F6CF8C" {...none} opacity={0.8 * Math.cos(p * rad)} />;
        }))}
        {/* what the knife uncovered: straight edges, pale, slowly roasting again */}
        {CUTS.map(([a, b], i) => {
          if (c <= a + 1 || c > b + 220) return null;
          const n = 16;
          const seen = range(n + 1).map((k) => a + ((Math.min(c, b) - a) * k) / n).map((when) => ({ y: cutAt(i, when), p: CUT_ANGLE - spin(c - when) }));
          const cut = (dp: number) => seen.map(({ y, p }) => onMeat(Math.max(-90, Math.min(90, p + dp)), y - 2, turn));
          const pale = 1 - ease(c, b + 10, b + 220) ** 2;
          return (
            <g key={a} opacity={pale}>
              <path d={area([...cut(-11), ...cut(9).reverse()])} fill={FRESH} stroke={MEAT_D} strokeWidth="1.3" />
              {seen.filter((_, k) => k % 2 === 1).map(({ y, p }) => <path key={y} d={line(range(4).map((k) => onMeat(Math.min(90, p - 9 + k * 5.4), y - 2 + pick(Math.round(y), k) * 1.2, turn)))} stroke="#C98A56" strokeWidth="1.2" />)}
              <path d={line(cut(-7))} stroke={PAPER} strokeWidth="1.1" opacity="0.6" />
            </g>
          );
        })}
      </Own.g>
      <path d={outline} fill="none" {...o} strokeWidth={4.4} />
      {/* a drop of fat runs down, hangs at the lower rim and falls into the pan */}
      {(() => {
        const k = t % 72;
        const run = soften(k, 0, 46);
        const y = 78 + (MEAT[1] - 78) * run;
        const [x, sy] = onMeat(-30, y, turn);
        const fall = k > 50 ? 1.09 * (k - 50) ** 2 : 0;
        if (sy + fall > 127) return k < 70 ? <path d={`M${x - 3} 125 q-2 -4 1 -7 M${x + 3} 125 q2 -3 0 -6`} fill="none" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" opacity={swell((k - 54) / 16)} /> : null;
        return <path d={`M${x} ${sy + fall - 3.4} q2.6 3.8 0 5.6 q-2.6 -1.8 0 -5.6 Z`} fill={YELLOW_L} stroke={INK} strokeWidth="1.1" opacity={soften(k, 0, 12)} />;
      })()}
    </>
  );
};

/** One wing with its four burners; `s` = 1 for the left one, -1 for the right one. */
const Wing = ({ s, t }: { s: 1 | -1; t: number }) => {
  const at = (u: number, v: number): Point => [SPIT_X - s * (58 - 28 * u), 13 + 8 * u + (117 - 15 * u) * v];
  const plate = (u0: number, v0: number, u1: number, v1: number) => area([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
  return (
    <g strokeLinejoin="round">
      <path d={plate(0, 0, 1, 1)} fill={STEEL} {...o} strokeWidth={4} />
      <path d={plate(0.02, 0.01, 0.17, 0.99)} fill={s > 0 ? STEEL_L : STEEL_D} {...none} />
      <path d={line([at(0.19, 0.01), at(0.19, 0.99)])} stroke={INK} strokeWidth="1.6" />
      {range(4).map((i) => {
        const [v0, v1] = [0.035 + i * 0.24, 0.235 + i * 0.24];
        const glow = 0.94 + Math.sin(t / 7 + i * 1.7 + s) * 0.06; // ceramic glows steadily, it only shimmers a little
        return (
          <g key={i}>
            <path d={plate(0.27, v0, 0.95, v1)} fill="#4A1510" {...thin} />
            <path d={plate(0.34, v0 + 0.016, 0.89, v1 - 0.016)} fill={i < 1 ? "#C93A1C" : "#EE4E1F"} opacity={glow} />
            <path d={plate(0.44, v0 + 0.045, 0.8, v1 - 0.045)} fill={i < 1 ? "#F2803A" : "#FBC05A"} opacity={glow} />
            {range(5).map((k) => <path key={k} d={line([at(0.34, v0 + 0.03 + k * 0.035), at(0.89, v0 + 0.03 + k * 0.035)])} stroke="#7A1D12" strokeWidth="0.9" />)}
            {[0.45, 0.56, 0.67, 0.78].map((u) => <path key={u} d={line([at(u, v0 + 0.016), at(u, v1 - 0.016)])} stroke="#7A1D12" strokeWidth="0.9" />)}
            {(() => { const [x, y] = at(0.09, (v0 + v1) / 2); return <g transform={`translate(${x} ${y})`}><circle r="2.7" fill={BRASS} stroke={INK} strokeWidth="1.6" /><path d={i < 1 ? "M0 0 L2.4 -2.4" : "M0 -3.4 V1"} stroke={INK} strokeWidth="1.5" strokeLinecap="round" /></g>; })()}
          </g>
        );
      })}
    </g>
  );
};

/** A strip of döner: a thin torn ribbon with ragged edges, roasted on one long side, pale where the knife went. */
const Meat = ({ points, i }: { points: Point[]; i: number }) => {
  const last = points.length - 1;
  const n = last * 3;
  const middle = range(n + 1).map((j): Point => { // a smooth curve through all the points (Catmull-Rom)
    const a = Math.min(last - 1, Math.floor(j / 3));
    const f = j / 3 - a;
    const [p0, p1, p2, p3] = [points[Math.max(0, a - 1)], points[a], points[a + 1], points[Math.min(last, a + 2)]];
    const at = (m: 0 | 1) => 0.5 * (2 * p1[m] + (p2[m] - p0[m]) * f + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * f * f + (3 * p1[m] - p0[m] - 3 * p2[m] + p3[m]) * f ** 3);
    return [at(0), at(1)];
  });
  const side = (s: number, share: number) => middle.map(([x, y], j): Point => {
    const [a, b] = [middle[Math.max(0, j - 1)], middle[Math.min(n, j + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = s * share * (j === 0 || j === n ? 1.3 : 2.3 + pick(i * 20 + j, s + 3) * 1.7);
    return [x - ((b[1] - a[1]) / long) * w, y + ((b[0] - a[0]) / long) * w];
  });
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={area([...side(1, 1), ...side(-1, 1).reverse()])} fill={["#C4773C", "#D08A54", "#B2652F"][i % 3]} stroke={INK} strokeWidth="1.9" />
      <path d={area([...side(1, 0.8), ...side(1, 0.15).reverse()])} fill={MEAT_D} {...none} />
      <path d={line(side(-1, 0.5))} stroke={FRESH} strokeWidth="1.1" strokeDasharray="5 2.4" />
    </g>
  );
};

const Salad = ({ bit, i }: { bit: Bit; i: number }) => {
  if (bit.kind === "tomato") return (
    <g>
      <path d="M-6.4 2.4 A6.6 6.6 0 0 1 6.4 2.4 Q0 4.6 -6.4 2.4 Z" fill="#E2401F" {...thin} strokeWidth={2} />
      <path d="M-4 1.4 A4.4 4.4 0 0 1 -0.8 -1.8 V1.9 Z M4 1.4 A4.4 4.4 0 0 0 0.9 -1.8 V1.9 Z" fill="#F6A07E" />
      <path d="M-2.4 0.6 v0.1 M2.4 0.6 v0.1" stroke={YELLOW_L} strokeWidth="1.3" strokeLinecap="round" />
    </g>
  );
  if (bit.kind === "cucumber") return (
    <g>
      <circle r="5" fill="#CFE8A6" stroke={INK} strokeWidth="2" />
      <circle r="3.9" fill="none" stroke="#3C8A4A" strokeWidth="1.3" />
      {[0, 1, 2, 3, 4].map((k) => <path key={k} d="M0 -0.8 V-2" stroke="#7FB063" strokeWidth="1" strokeLinecap="round" transform={`rotate(${k * 72})`} />)}
    </g>
  );
  const shape = i % 2 ? "M-7.4 1 Q-3.6 -4 0.4 0 T7.6 -1.4" : "M-7 -1.6 Q-3 3.4 1 0 Q4 -2.6 7 0.8";
  return (
    <g fill="none" strokeLinecap="round">
      <path d={shape} stroke={INK} strokeWidth="4.8" />
      <path d={shape} stroke={bit.kind === "white" ? "#EEF0BE" : "#A03070"} strokeWidth="2.7" />
      {bit.kind === "red" && <path d={shape} stroke="#E3A3C6" strokeWidth="0.9" transform="translate(0 -0.6)" />}
    </g>
  );
};
const Sauce = ({ points, fill }: { points: Point[]; fill: string }) => points.length < 2 ? null : (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={line(points)} stroke={INK} strokeWidth="5.4" />
    <path d={line(points)} stroke={fill} strokeWidth="3.2" />
  </g>
);

/* ------------------------------------------------------------------ boxes of the counter: middle x of each */
const BOXES = [14, 34.5, 55, 75.5, 96, 116.5];
const Boxes = () => (
  <>
    <path d="M7 141.6 H125 L128 159 H2.6 Z" fill={STEEL} {...thin} />
    {BOXES.map((x, i) => {
      const lean = (100 - x) * 0.012;
      return (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d={`M${-8.4 + lean} 143.6 H${8.4 + lean} L9.2 157 H-9.2 Z`} fill="#3B4250" {...thin} strokeWidth={2} />
          {i < 3 && (
            <>
              <path d={`M${-7.4 + lean} 146.6 H${7.4 + lean} L8.2 156 H-8.2 Z`} fill={[CHILLI, HERB, "#EC8B2E"][i]} />
              <path d={`M${-7.4 + lean} 146.6 H${7.4 + lean}`} stroke={[RED_D, "#D9C48A", "#B9621A"][i]} strokeWidth="1.4" />
              <path d="M-5 153.4 q2.4 -2.6 4.8 0 t4.6 0" fill="none" stroke={["#EE7A60", PAPER, "#FFC98A"][i]} strokeWidth="1.5" strokeLinecap="round" />
              {range(4).map((k) => <circle key={k} cx={-5 + k * 3.4} cy={149.4 + pick(k, i) * 2.4} r="0.7" fill={[YELLOW_L, "#6FA052", RED_D][i]} />)}
            </>
          )}
          {i === 3 && [[-4.6, 148], [4.2, 147.6], [0, 150.4], [-5, 153.4], [4.8, 153.2]].map(([dx, y]) => (
            <g key={`${dx}${y}`} transform={`translate(${dx} ${y}) scale(1 0.72)`}>
              <circle r="4.6" fill="#E2401F" stroke={INK} strokeWidth="1.8" />
              <path d="M0 -2.8 V2.8 M-2.6 -1.4 L2.6 1.4 M2.6 -1.4 L-2.6 1.4" stroke="#F6A07E" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          ))}
          {i > 3 && (
            <>
              <path d="M-8 156 Q-8.8 147 -4 145 Q0 141.6 4.4 145 Q8.8 147 8 156 Z" fill={i === 4 ? "#D9DA9A" : "#7A1F52"} {...none} />
              {range(9).map((k) => <path key={k} d="M-3.4 0.6 Q-1.4 -2.2 0.4 0 T3.6 -0.6" fill="none" stroke={i === 4 ? (k % 3 ? "#F6F7D2" : "#A9B765") : k % 3 ? "#B04A82" : "#EAB4D0"} strokeWidth="1.5" strokeLinecap="round" transform={`translate(${-4.4 + (k % 3) * 4.4} ${146 + Math.floor(k / 3) * 3.8}) rotate(${(pick(k, i) - 0.5) * 90})`} />)}
              <path d="M-8 150 Q-8 146.4 -4 145 Q0 141.6 4.4 145 Q8 146.4 8 150" fill="none" stroke={INK} strokeWidth="1.8" />
            </>
          )}
          <path d="M-9.2 157 H9.2" stroke={STEEL_L} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    })}
  </>
);
const Stick = () => (
  <>
    <path d="M0 -1 V-29" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
    <path d="M0 -1 V-29" stroke="#F3E7CF" strokeWidth="2.6" strokeLinecap="round" />
  </>
);

/** The part of a strip that hangs free: `n` links from its upper end, the last one only as far as the blade has come. */
const hanging = (points: Point[], n: number): Point[] => { const last = Math.min(POINTS - 1, Math.ceil(n)); const k = Math.min(1, n - last + 1); return points.slice(0, last + 1).map((q, p) => (p < last ? q : [points[p - 1][0] + (q[0] - points[p - 1][0]) * k, points[p - 1][1] + (q[1] - points[p - 1][1]) * k])); };

export const DonerObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) * FILM + BEGIN;
  const c = t % LOOP;
  const appear = back(time, 0, 13);
  const blade = knife(t);
  const pan = shovel(t);
  const grip = tongs(t);
  const bread = breadAt(t);
  const isFull = !bread.isNew;
  const chunks = range(STRIPS).map((k) => ({ k, ...strip(k, t) }));
  const open = Math.max(0, bread.open);
  const squash = 0.84 + 0.16 * Math.min(1, open);
  const tip = 25 + 4 * open; // height of the back flap; it leans over the filling when the pocket closes
  const rim = 0.8 + 2.4 * open;
  const place = `translate(${MOUTH[0]} ${MOUTH[1] + bread.y}) translate(0 36) scale(${bread.size}) translate(0 -36)`; // grows from the foot of the holder
  return (
    <g opacity={ease(time, 0, 5)}>
      <g transform={`translate(4 ${4 + (1 - appear) * 50}) scale(0.96)`}>
        {/* ---- grill: back wall, wings, hood with the motor ---- */}
        <path d="M34 122 H134 V142 H34 Z" fill={STEEL_D} {...o} strokeWidth={4} />
        <path d="M52 16 H116 V126 H52 Z" fill="#747E8F" {...thin} />
        {[60, 70, 98, 108].map((x) => <path key={x} d={`M${x} 18 V124`} stroke={x === 70 || x === 98 ? "#97A1B1" : STEEL_DD} strokeWidth="2.4" />)}
        <Wing s={1} t={t} />
        <Wing s={-1} t={t} />
        <path d="M20 5 H148 L144 15 H24 Z" fill={STEEL} {...o} strokeWidth={4} />
        <path d="M27 9 H62 M106 9 H140" stroke={STEEL_DD} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M24 7 H50" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" />
        <rect x="69" y="4" width="30" height="15" rx="2.6" fill={STEEL_L} {...thin} />
        <path d="M94 5.4 H97.8 V17.6 H94 Z" fill={STEEL_D} {...none} />
        {[74, 78, 82].map((x) => <path key={x} d={`M${x} 8 V15`} stroke={STEEL_DD} strokeWidth="1.6" strokeLinecap="round" />)}
        <circle cx="89.6" cy="11.4" r="2.4" fill={RED} stroke={INK} strokeWidth="1.4" />
        {/* spit and its plate; the clamp shows that it turns */}
        <path d={`M${SPIT_X} 19 V130`} stroke={INK} strokeWidth="7" />
        <path d={`M${SPIT_X} 19 V130`} stroke={STEEL} strokeWidth="3" />
        <path d={`M${SPIT_X - 6} 21.4 H${SPIT_X + 6}`} stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path d={`M${SPIT_X - 6} 21.4 H${SPIT_X + 6}`} stroke={STEEL_L} strokeWidth="2.4" strokeLinecap="round" />
        {/* pan with holes */}
        <path d="M38 126.4 L52 121 H116 L130 126.4 V133 L116 140.6 H52 L38 133 Z" fill={STEEL_D} {...o} strokeWidth={4} />
        <path d="M42 127 L54 122.8 H114 L126 127 V131.4 L114 136 H54 L42 131.4 Z" fill={STEEL} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {range(3).map((r) => range(12).map((k) => <ellipse key={`${r}${k}`} cx={52 + k * 5.8 + (r % 2) * 2.9} cy={125.6 + r * 3.4} rx="1.1" ry="0.6" fill={STEEL_DD} />))}
        <path d="M58 133.4 Q70 130 80 133 T104 132.4 Q100 135.4 84 135 T58 133.4 Z" fill="#B9753A" opacity="0.55" />
        <path d="M53 139 H114" stroke={STEEL_L} strokeWidth="1.6" strokeLinecap="round" />
        <path d={`M${SPIT_X} 112 V129`} stroke={INK} strokeWidth="7" />
        <path d={`M${SPIT_X} 112 V129`} stroke={STEEL} strokeWidth="3" />
        <ellipse cx={SPIT_X} cy="115.6" rx="15.6" ry="3.6" fill={STEEL_D} {...thin} />
        <Cone t={t} />

        {/* knife rail on its own post behind the counter; hook for the tongs on the left wing */}
        <g>
          <path d="M171.5 20 V142" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <path d="M171.5 20 V142" stroke={STEEL} strokeWidth="3" strokeLinecap="round" />
          <path d="M27 55 H15 V60" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M27 55 H15 V60" fill="none" stroke={STEEL} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M156 22 H195" stroke={INK} strokeWidth="9" strokeLinecap="round" />
          <path d="M156 22 H195" stroke={STEEL_D} strokeWidth="4.4" strokeLinecap="round" />
          {/* a second, shorter knife that stays */}
          <g transform="translate(161 31)">
            <path d="M-2 -20 Q3 -21 3.4 -15 V7 H-2 Z" fill={STEEL_L} {...thin} />
            <path d="M-2.4 7 H4 V20 Q1 22 -2.4 20 Z" fill={INK} {...thin} />
            <circle cx="0.8" cy="11" r="0.9" fill={STEEL} /><circle cx="0.8" cy="16" r="0.9" fill={STEEL} />
          </g>
          <circle cx={RAIL[0] - 9} cy="22" r="1.1" fill={STEEL_L} />
        </g>

        {/* the back half of the bread stands behind the shovel and the filling: a quarter of a flat loaf, its tip up, cut face to us */}
        <g transform={place} strokeLinejoin="round">
          <path d="M-27 9 L-30.5 -8 L-10 4 H10 L30 -5 L27 11 Z" fill={PAPER} {...o} strokeWidth={3.4} />
          <path d={`M-25.6 10 C-28 4 -26 0 -22 -3 L-5.4 ${3 - tip} Q0 ${-tip - 1.4} 5.4 ${3 - tip} L22 -3 C26 0 28 4 25.6 10 L16 20 H-16 Z`} fill={CRUST} {...o} strokeWidth={4} />
          <path d={`M-21.8 11 C-23.4 5.4 -22 2 -18.6 -0.6 L-3.8 ${6.6 - tip} Q0 ${3.6 - tip} 3.8 ${6.6 - tip} L18.6 -0.6 C22 2 23.4 5.4 21.8 11 L14 18 H-14 Z`} fill={CRUMB} stroke={CRUST_L} strokeWidth="1.8" />
          {/* toast marks of the contact grill, then the open pores of the crumb */}
          {range(4).map((k) => { const y = -tip + 11 + k * 5.6; const w = 3.4 + k * 3.6; return <path key={k} d={`M${-w} ${y + 1} Q${-w * 0.3} ${y - 1} ${w * 0.1} ${y + 0.4} M${w * 0.45} ${y - 0.2} Q${w * 0.7} ${y - 0.8} ${w} ${y + 0.8}`} stroke={CRUST_L} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.75" />; })}
          {range(20).map((k) => { const v = ((k * 7) % 20) / 20; const y = 5 - v * (tip - 5); return <ellipse key={k} cx={(pick(k, 10) - 0.5) * 34 * (1 - v * 0.8)} cy={y} rx={0.8 + pick(k, 8) * 1.3} ry={0.6 + pick(k, 7) * 0.7} fill="#CFA469" />; })}
        </g>

        {/* shovel: under the meat, over to the bread, tipping */}
        <g transform={`translate(${pan.x} ${pan.y}) rotate(${-pan.tilt})`} strokeLinejoin="round">
          <path d="M26 -0.6 H40" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
          <path d="M34 -0.6 H40" stroke="#3B4250" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 -0.6 H32" stroke={STEEL} strokeWidth="2.6" />
          <path d="M0 1.8 L4 -4 H27 V1.8 Z" fill={STEEL_D} {...thin} />
          <path d="M-1 1.8 H27" stroke={STEEL_L} strokeWidth="1.6" />
        </g>
        {/* the long knife */}
        <g transform={`translate(${blade.x} ${blade.y}) rotate(${blade.turn}) translate(0 ${blade.saw})`} strokeLinejoin="round">
          <path d="M0 -31 Q1 -36 6 -34.4 L6.6 -30 V13 H0 Z" fill={STEEL_L} {...thin} />
          <path d="M4 -32 V12" stroke={STEEL_D} strokeWidth="2" />
          <path d="M1.5 -26 V-8" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M-0.8 13 H7.4 V16 H-0.8 Z" fill={BRASS} {...thin} strokeWidth={1.8} />
          <path d="M-0.6 16 H7 L6.4 31 Q3.4 34 0 31 Z" fill={INK} {...thin} />
          {[19.6, 24, 28.4].map((y) => <circle key={y} cx="3.2" cy={y} r="1" fill={STEEL} />)}
        </g>

        {/* strips slide over the blade, hang from the uncut end, fall into the pan and are lifted on the shovel */}
        {chunks.map(({ k, place: where, points }) => {
          if (where === "tray" || where === "shovel") return <Meat key={k} points={points} i={k} />;
          const n = where === "meat" ? loose(k, c) : 0;
          return n > 0 ? <Meat key={k} points={hanging(points, n)} i={k} /> : null;
        })}

        {/* ---- counter: granite, boxes, front ---- */}
        <path d="M6 140 H194 L198 162 H2 Z" fill="#B7AEA8" {...o} strokeWidth={4} />
        {range(46).map((k) => <circle key={k} cx={130 + pick(k) * 62} cy={143 + pick(k, 1) * 16} r={0.5 + pick(k, 2) * 0.6} fill={k % 3 ? "#7C726D" : PAPER} />)}
        <Boxes />
        <path d="M2 161 H198 V186 H2 Z" fill={RED} {...o} strokeWidth={4} />
        <path d="M4 163 H196 V166.4 H4 Z" fill={STEEL_L} {...none} />
        <path d="M4 167.4 H196" stroke={INK} strokeWidth="1.8" />
        <path d="M186 168.4 H196 V184 H186 Z" fill={RED_D} {...none} />
        <text x="100" y="182.4" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="16" letterSpacing="3.4" fill={PAPER}>DÖNER KEBAP</text>
        <path d="M12 177 H36 M164 177 H184" stroke={YELLOW_L} strokeWidth="2.4" strokeLinecap="round" />

        {/* ---- bread in its stand ---- */}
        <ellipse cx={MOUTH[0]} cy="157" rx="15" ry="3.4" fill={STEEL_D} {...thin} />
        {[-1, 1].map((s) => <g key={s} strokeLinecap="round"><path d={`M${MOUTH[0] + s * 11} 156.6 L${MOUTH[0] + s * 20} 143`} stroke={INK} strokeWidth="5" /><path d={`M${MOUTH[0] + s * 11} 156.6 L${MOUTH[0] + s * 20} 143`} stroke={STEEL} strokeWidth="2.2" /></g>)}
        <g>
          <g transform={place}>
            <g transform={`translate(0 4) scale(1 ${squash}) translate(0 -4)`}>
              {chunks.map(({ k, place: where }) => (isFull || where === "bread" ? <Meat key={k} points={bedded(k)} i={k} /> : null))}
              <Sauce points={drizzle(SAUCES[0], isFull ? LOOP : c)} fill={HERB} />
              {SALAD.map((bit, i) => { const p = saladAt(bit, isFull ? LOOP : c); return p && <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}><Salad bit={bit} i={i} /></g>; })}
              <Sauce points={drizzle(SAUCES[1], isFull ? LOOP : c)} fill={CHILLI} />
            </g>
          </g>
          {chunks.map(({ k, place: where, points }) => (where === "air" ? <Meat key={k} points={points} i={k} /> : null))}
          <g transform={place}>
            {/* front half: thin cut edge, crust with sesame and black cumin */}
            <path d={`M-25.6 ${rim} Q0 ${rim + 8} 25.6 ${rim} C25 13 14 28 0 31 C-14 28 -25 13 -25.6 ${rim} Z`} fill={CRUST} {...o} strokeWidth={4} />
            <path d={`M-23 ${rim + 2.9} Q0 ${rim + 9.8} 23 ${rim + 2.9}`} fill="none" stroke={CRUMB} strokeWidth="2.4" strokeLinecap="round" />
            <path d={`M-14 ${rim + 8.6} Q-6 ${rim + 10.6} 2 ${rim + 10.6}`} fill="none" stroke={CRUST_L} strokeWidth="2.6" strokeLinecap="round" />
            <path d={`M-19 ${rim + 6.4} q2.4 1 4.4 1.4 M8 ${rim + 8.6} q3.4 -0.4 6 -1.4`} fill="none" stroke={CRUST_D} strokeWidth="2.2" strokeLinecap="round" />
            {range(15).map((k) => { const x = -17 + k * 2.45; const y = rim + 9 + pick(k, 3) * 8 - Math.abs(x) * 0.12; return <ellipse key={k} cx={x} cy={y} rx="1.4" ry="0.8" fill={k % 3 === 2 ? INK : "#FFF6DF"} transform={`rotate(${pick(k, 4) * 120} ${x} ${y})`} />; })}
            {/* paper bag: two flat sheets folded over each other to a point, so the crust shows in the notch */}
            <path d="M-28.6 4 L7 23 L4 35 Q0 36.4 -4 35 Q-23 23.4 -28.6 4 Z" fill={PAPER} {...o} strokeWidth={3.4} />
            <path d="M-24.6 12.2 L4.4 27.8 M-19.6 19.4 L2.6 31.2" fill="none" stroke={RED} strokeWidth="2.3" />
            <path d="M28.6 6 L-7 25 L-4 35 Q0 36.4 4 35 Q23 24.4 28.6 6 Z" fill={PAPER} {...o} strokeWidth={3.4} />
            <path d="M25.4 12 Q19 26 3.6 33.6 L-1 33.4 Q14 27 21 14.2 Z" fill={PAPER_D} {...none} />
            <path d="M24.6 14 L-4.4 29.6 M19.4 20.8 L-2.6 32.4" fill="none" stroke={RED} strokeWidth="2.3" />
          </g>
          {/* steam from the fresh one */}
          {(isFull || c > 312) && range(3).map((k) => { const p = ((t + k * 15) % 45) / 45; return <path key={k} d="M0 0 q-3.4 -4 0 -8 t0 -8" fill="none" stroke={PAPER_D} strokeWidth="2.8" strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.8 * (isFull ? bread.size : ease(c, 312, 324))} transform={`translate(${MOUTH[0] - 13 + k * 13} ${103 - p * 15 + bread.y})`} />; })}
        </g>
        <path d={`M${MOUTH[0] - 20} 143 Q${MOUTH[0]} 154 ${MOUTH[0] + 20} 143`} fill="none" stroke={INK} strokeWidth="5.6" strokeLinecap="round" />
        <path d={`M${MOUTH[0] - 20} 143 Q${MOUTH[0]} 154 ${MOUTH[0] + 20} 143`} fill="none" stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />

        {/* ladles; the orange one stays in its box */}
        <g transform="translate(55 151) rotate(14)"><Stick /></g>
        {SAUCES.map((sauce, i) => {
          const s = ladle(sauce, t);
          const up = Math.min(1, Math.max(0, (sauce.bowl[1] - s.y) / 10));
          const fill = i ? CHILLI : HERB;
          const lies = drizzle(sauce, c);
          return (
            <g key={i}>
              {s.isPouring && <path d={`M${s.x - 5} ${s.y + 2} Q${s.x - 5.4} ${s.y + 12} ${lies.length ? MOUTH[0] + lies[lies.length - 1][0] : s.x - 5} ${lies.length ? MOUTH[1] + lies[lies.length - 1][1] : s.y + 14}`} fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />}
              {s.isPouring && <path d={`M${s.x - 5} ${s.y + 2} Q${s.x - 5.4} ${s.y + 12} ${lies.length ? MOUTH[0] + lies[lies.length - 1][0] : s.x - 5} ${lies.length ? MOUTH[1] + lies[lies.length - 1][1] : s.y + 14}`} fill="none" stroke={fill} strokeWidth="2.4" strokeLinecap="round" />}
              <g transform={`translate(${s.x} ${s.y}) rotate(${14 * (1 - up) - s.tip})`}>
                <Stick />
                <g opacity={up}>
                  <path d="M-6.6 -1 H6.6 Q6.4 6.6 0 6.6 Q-6.4 6.6 -6.6 -1 Z" fill={STEEL} {...thin} />
                  <path d="M-5 -1.4 Q0 -4 5 -1.4 Z" fill={fill} stroke={INK} strokeWidth="1.6" />
                  <path d="M-3.4 2 Q-2.6 4 -0.6 4.4" fill="none" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" />
                </g>
              </g>
            </g>
          );
        })}

        {/* tongs with a bunch of salad */}
        <g transform={`translate(${grip.x} ${grip.y})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {grip.load && range(4).map((k) => <g key={k} transform={`translate(${(k - 1.5) * 2.4} ${2 + (k % 2) * 2.4}) rotate(${k * 47 - 60})`}><Salad bit={{ kind: grip.load === "tomato" ? (k === 2 ? "cucumber" : "tomato") : k % 2 ? "red" : "white", x: 0, y: 0, a: 0, at: 0 }} i={k} /></g>)}
          {[-1, 1].map((s) => {
            const w = 2.4 + grip.open * 6.4;
            const arm = `M0 -34 C${s * 3} -26 ${s * (w + 2)} -16 ${s * w} -4 L${s * (w - 1.8)} 2`;
            return <g key={s}><path d={arm} stroke={INK} strokeWidth="5.4" /><path d={arm} stroke={s < 0 ? STEEL_L : STEEL} strokeWidth="2.6" /></g>;
          })}
          <circle cx="0" cy="-34" r="3" fill={STEEL_D} stroke={INK} strokeWidth="2" />
        </g>
      </g>
    </g>
  );
};
