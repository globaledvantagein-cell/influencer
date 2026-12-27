import { puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, o, reach } from "./objectStyle";
import { P, type Point, SIN, Turned, type Turning, lying, path, sizeAt } from "./desk";
import { CITIES, LAND, type MapPoint, NEIGHBOURS, RIVERS } from "./germanyMap";
import { LANDED, NEEDLE, PANELS, PINS, THREAD, foldAngle, pinHeight, pinTilt, threadSag } from "./pinMotion";
import { Own } from "./ownIds";

/**
 * Pin (place, city, "where"): a folding road map of Germany opens on the table and push pins go into five cities, the
 * first one big. Outline, rivers and the places of the cities are real map data (germanyMap.ts). A red thread is then
 * drawn from pin to pin and pulled tight. Folds, pins and thread are simulated (pinMotion.ts).
 */
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const FIELD = "#F4EDDC";
const LANDS = "#CFE6B4";
const LANDS_D = "#A9CF8B";
const NEEDLE_C = "#C3CBD8";

const [SW, SH] = [174, 172]; // the sheet
const SCALE = 1.72;
const MID: Point = [SW / 2 - 1, 84]; // where the middle of Germany lies on it
const FRONT = 4;

/** A push pin as Moore patented it: flange, slim waist, wide grip. */
const HEAD: Turning = [[0, 5.6], [1.5, 5.6], [1.6, 3.3], [4, 2.7], [8.6, 2.7], [11.8, 4.6], [11.9, 5.3], [14, 5.3]];
const PIN_LOOKS: { city: MapPoint; size: number; fill: string; shade: string; light: string }[] = [
  { city: CITIES.berlin as MapPoint, size: 1.75, fill: RED, shade: RED_D, light: "#FF9A9E" },
  { city: CITIES.hamburg as MapPoint, size: 1.15, fill: BLUE, shade: BLUE_D, light: BLUE_L },
  { city: CITIES.cologne as MapPoint, size: 1.15, fill: YELLOW, shade: YELLOW_D, light: YELLOW_L },
  { city: CITIES.frankfurt as MapPoint, size: 1.15, fill: GREEN, shade: GREEN_D, light: "#7ED6A3" },
  { city: CITIES.munich as MapPoint, size: 1.15, fill: BLUE, shade: BLUE_D, light: BLUE_L },
];
const ROUTE = [1, 0, 4, 3, 2]; // the thread: Hamburg, Berlin, Munich, Frankfurt, Cologne

export const PinObject: Draw = ({ t }) => {
  const angles = Array.from({ length: PANELS }, (_, i) => (foldAngle(i, t) * Math.PI) / 180);
  const wide = SW / PANELS;
  // corner points of the zigzag: panels go up and down in turn
  const xs = [0];
  const zs = [0];
  angles.forEach((a, i) => { xs.push(xs[i] + Math.cos(a) * wide); zs.push(zs[i] + (i % 2 ? -1 : 1) * Math.sin(a) * wide); });
  const low = Math.min(...zs);
  const shift = -xs[PANELS] / 2 - 1;
  /** Point of the sheet (u across, v down) in the picture; `up` above the paper. */
  const at = (u: number, v: number, up = 0): Point => {
    const k = Math.min(PANELS - 1, Math.max(0, Math.floor(u / wide)));
    const p = u / wide - k;
    return P(xs[k] + (xs[k + 1] - xs[k]) * p + shift, FRONT + SH - v, zs[k] + (zs[k + 1] - zs[k]) * p - low + 0.4 + up);
  };
  const spot = (u: number, v: number): [number, number, number] => {
    const k = Math.min(PANELS - 1, Math.max(0, Math.floor(u / wide)));
    const p = u / wide - k;
    return [xs[k] + (xs[k + 1] - xs[k]) * p + shift, FRONT + SH - v, zs[k] + (zs[k + 1] - zs[k]) * p - low + 0.4];
  };
  const onMap = ([x, y]: MapPoint): [number, number] => [MID[0] + x * SCALE, MID[1] + y * SCALE];
  const shape = (points: MapPoint[], isOpen = false, dx = 0, dy = 0) => path(points.map((p) => { const [u, v] = onMap(p); return at(u + dx, v + dy); }), isOpen);
  const long = (u0: number, v0: number, u1: number, v1: number) => path(Array.from({ length: 13 }, (_, i) => at(u0 + ((u1 - u0) * i) / 12, v0 + ((v1 - v0) * i) / 12)), true);
  const area = (u0: number, v0: number, u1: number, v1: number) => path([...Array.from({ length: 13 }, (_, i) => at(u0 + ((u1 - u0) * i) / 12, v0)), ...Array.from({ length: 13 }, (_, i) => at(u1 - ((u1 - u0) * i) / 12, v1))]);
  const isOpen = soft(t, 8, 32);
  const label = (u: number, v: number, text: string, size: number, fill = INK) => {
    const [x, y, z] = spot(u, v);
    return <g key={text + u} transform={lying(x, y, z)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={fill}>{text}</text></g>;
  };
  const pinAt = (i: number) => { const [u, v] = onMap(PIN_LOOKS[i].city); return spot(u, v); };
  const drawn = reach(t, [THREAD, THREAD + 50], [0, 1]) * (ROUTE.length - 1);
  const sag = threadSag(t);

  const pin = (i: number) => {
    const look = PIN_LOOKS[i];
    const h = pinHeight(i, t);
    if (h >= 64) return null;
    const [x, y, z] = pinAt(i);
    const s = look.size;
    const lift = h * 0.9;
    const base = P(x, y, z + lift);
    const tip = P(x, y, z + Math.max(0, lift - NEEDLE * 0.9) + 0.2);
    const k = sizeAt(y, z);
    const [sx, sy] = P(x + 4 + lift * 0.45, y - 2 - lift * 0.2, z);
    return (
      <g key={i} opacity={soft(64 - h, 0, 12)}>
        <ellipse cx={sx} cy={sy} rx={5.6 * s * k} ry={5.6 * s * k * SIN} fill={INK} opacity={0.3 / (1 + lift * 0.05)} />
        <g transform={`rotate(${pinTilt(i, t)} ${tip[0]} ${tip[1]})`}>
          {lift > 0.4 && (
            <>
              <path d={path([base, tip], true)} stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
              <path d={path([base, tip], true)} stroke={NEEDLE_C} strokeWidth="1.8" strokeLinecap="round" />
            </>
          )}
          <Turned shape={HEAD.map(([a, r]): [number, number] => [a * s, r * s])} x={x} y={y} z={z + lift} fill={look.fill} shade={look.shade} light={look.light} />
          {/* the flat top, and the edge of the flange */}
          {(() => {
            const [cx, cy] = P(x, y, z + lift + 14 * s);
            const r = 5.3 * s * sizeAt(y, z + 14 * s);
            const [fx, fy] = P(x, y, z + lift + 1.5 * s);
            const f = 5.6 * s * sizeAt(y, z);
            return (
              <>
                <path d={`M${fx - f * 0.92} ${fy + f * SIN * 0.36} A${f} ${f * SIN} 0 0 0 ${fx + f * 0.92} ${fy + f * SIN * 0.36}`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
                <ellipse cx={cx} cy={cy} rx={r} ry={r * SIN} fill={look.fill} stroke={INK} strokeWidth="1.7" />
                <ellipse cx={cx} cy={cy} rx={r * 0.7} ry={r * SIN * 0.7} fill="none" stroke={look.shade} strokeWidth="1.2" />
                <path d={`M${cx - r * 0.62} ${cy - r * SIN * 0.1} A${r * 0.66} ${r * SIN * 0.66} 0 0 1 ${cx - r * 0.02} ${cy - r * SIN * 0.62}`} fill="none" stroke={look.light} strokeWidth="2.2" strokeLinecap="round" />
              </>
            );
          })()}
        </g>
      </g>
    );
  };
  return (
    <g opacity={soft(t, 0, 14)}>
      {/* table */}
      <path d={path([P(-96, -7), P(96, -7), P(96, 186), P(-96, 186)])} fill={WOOD} {...o} />
      {[[-93, 2, 20], [40, 1, 50], [-60, 181, 70], [66, 181, 24]].map(([x, y, w]) => <path key={`${x}${y}`} d={path([P(x, y), P(x + w * 0.5, y + 1), P(x + w, y)], true)} fill="none" stroke={WOOD_D} strokeWidth="1.6" strokeLinecap="round" />)}
      <path d={path([P(-92, 183), P(92, 183)], true)} stroke={WOOD_L} strokeWidth="2.2" strokeLinecap="round" />
      <path d={path([P(-96, -7), P(96, -7), [P(96, -7)[0] - 1, 194], [P(-96, -7)[0] + 1, 194]])} fill={WOOD_D} {...o} />

      {/* shadow under the sheet, then the paper panel by panel */}
      <path d={path([P(shift + 4, FRONT - 3), P(shift + xs[PANELS] + 5, FRONT - 3), P(shift + xs[PANELS] + 5, FRONT + SH - 3), P(shift + 4, FRONT + SH - 3)])} fill={INK} opacity="0.25" />
      <path d={area(0, 0, SW, SH)} fill={PAPER} {...o} strokeWidth={4} />
      <path d={area(5, 5, SW - 5, SH - 5)} fill={isOpen > 0 ? SKY : FIELD} stroke={GREY} strokeWidth="1.2" />
      <g opacity={isOpen}>
        {/* neighbours; between them it is sea */}
        <Own.clipPath id="pin-field"><path d={area(5, 5, SW - 5, SH - 5)} /></Own.clipPath>
        <Own.g clipPath="url(#pin-field)">
          {NEIGHBOURS.map((l, i) => <path key={i} d={shape(l)} fill={FIELD} stroke="#C9BC9C" strokeWidth="1.5" strokeLinejoin="round" />)}
        </Own.g>
        {[1, 2, 3, 4].map((i) => <path key={i} d={long(5, 5 + i * 32.4, SW - 5, 5 + i * 32.4)} fill="none" stroke={BLUE_L} strokeWidth="0.7" opacity="0.6" />)}
        {[1, 2, 3, 4].map((i) => <path key={i} d={path([at(5 + i * 32.8, 5), at(5 + i * 32.8, SH - 5)], true)} stroke={BLUE_L} strokeWidth="0.7" opacity="0.6" />)}
        {/* the country: soft inner edge, land, border as maps print it */}
        {LAND.map((l, i) => <path key={i} d={shape(l, false, 1.4, 1.8)} fill={INK} opacity="0.14" />)}
        {LAND.map((l, i) => <path key={i} d={shape(l)} fill={LANDS} stroke={INK} strokeWidth={i ? 1.4 : 2.8} strokeLinejoin="round" />)}
        <Own.clipPath id="pin-land"><path d={shape(LAND[0])} /></Own.clipPath>
        <Own.g clipPath="url(#pin-land)" strokeLinejoin="round" strokeLinecap="round">
          <path d={shape(LAND[0])} fill="none" stroke={LANDS_D} strokeWidth="6" />
          {/* hills towards the Alps, woods */}
          {([[-2, 42], [6, 43.4], [13, 41], [20, 38], [-11, 42]] as MapPoint[]).map((p) => { const [u, v] = onMap(p); return <path key={u} d={path([at(u - 4, v), at(u, v - 5), at(u + 4, v)], true)} fill={PAPER} stroke={GREY} strokeWidth="1.5" />; })}
          {([[-17, 30], [-15, 34], [9, -4], [22, 22], [-6, 8], [6, -24], [25, -14]] as MapPoint[]).map((p) => { const [u, v] = onMap(p); const q = at(u, v); return <circle key={u} cx={q[0]} cy={q[1]} r="2.3" fill={GREEN} stroke={GREEN_D} strokeWidth="1" />; })}
          {RIVERS.map((r, i) => <path key={i} d={shape(r, true)} fill="none" stroke={BLUE_L} strokeWidth="2.4" />)}
        </Own.g>
        <path d={shape(LAND[0])} fill="none" stroke={RED} strokeWidth="1.1" strokeDasharray="3 2" strokeLinejoin="round" />
        {PIN_LOOKS.map(({ city }, i) => { const [u, v] = onMap(city); const q = at(u, v); return <circle key={i} cx={q[0]} cy={q[1]} r="2.4" fill={PAPER} stroke={INK} strokeWidth="1.5" />; })}
        {/* title, scale bar, compass */}
        <path d={area(9, SH - 25, 52, SH - 9)} fill={PAPER} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {label(30.5, SH - 15.6, "DEUTSCHLAND", 7.6)}
        {[0, 1, 2, 3].map((i) => <path key={i} d={long(13 + i * 8.8, SH - 12, 13 + i * 8.8 + 8.8, SH - 12)} stroke={i % 2 ? GREY : INK} strokeWidth="2.2" />)}
        {(() => { const [x, y, z] = spot(SW - 18, SH - 20); return <g transform={lying(x, y, z)}><circle r="8.6" fill={PAPER} stroke={INK} strokeWidth="1.6" /><path d="M0 -7 L2.6 0 H-2.6 Z" fill={RED} stroke={INK} strokeWidth="0.9" /><path d="M0 7 L2.6 0 H-2.6 Z" fill={PAPER_D} stroke={INK} strokeWidth="0.9" /></g>; })()}
      </g>
      {/* light on the folds: panels that lean away are in shade; the creases, one of them across */}
      {angles.map((a, i) => <path key={i} d={path([at(i * wide + 0.01, 0), at((i + 1) * wide - 0.01, 0), at((i + 1) * wide - 0.01, SH), at(i * wide + 0.01, SH)])} fill={i % 2 ? INK : PAPER} opacity={Math.min(0.4, Math.sin(a) * (i % 2 ? 0.62 : 0.7))} />)}
      {Array.from({ length: PANELS - 1 }, (_, i) => <path key={i} d={path([at((i + 1) * wide, 0), at((i + 1) * wide, SH)], true)} stroke={i % 2 ? PAPER : GREY} strokeWidth="1.3" opacity="0.8" />)}
      <path d={long(0, SH / 2, SW, SH / 2)} fill="none" stroke={GREY} strokeWidth="1.1" opacity="0.6" />
      <path d={area(0, 0, SW, SH)} fill="none" {...o} strokeWidth={4} />

      {/* rings on the paper where the big pin went in */}
      {t > LANDED[0] && [0, 16].map((lag) => {
        const k = ((t - LANDED[0] - lag) % 64) / 40;
        if (k <= 0 || k >= 1) return null;
        const [x, y, z] = pinAt(0);
        const [cx, cy] = P(x, y, z);
        return <ellipse key={lag} cx={cx} cy={cy} rx={10 + k * 20} ry={(10 + k * 20) * SIN} fill="none" stroke={RED} strokeWidth={3 * (1 - k) + 0.5} opacity={puff(k) * 0.85} />;
      })}
      {/* thread: hangs in a curve, is drawn round the pins and pulled tight */}
      {drawn > 0 && ROUTE.slice(1).map((to, i) => {
        const part = Math.min(1, Math.max(0, drawn - i));
        if (part <= 0) return null;
        const [a, b] = [pinAt(ROUTE[i]), pinAt(to)];
        const h = (k: number) => 3.4 * PIN_LOOKS[k].size;
        const points = Array.from({ length: 15 }, (_, j): Point => {
          const k = (j / 14) * part;
          const bow = Math.sin(k * Math.PI) * 9 * sag * (i % 2 ? 1 : -1);
          return P(a[0] + (b[0] - a[0]) * k + bow, a[1] + (b[1] - a[1]) * k + bow * 0.4, a[2] + h(ROUTE[i]) + (b[2] + h(to) - a[2] - h(ROUTE[i])) * k - Math.sin(k * Math.PI) * 2.6 * Math.max(0, sag));
        });
        return (
          <g key={to} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={path(points.map(([x, y]): Point => [x + 1.6, y + 3.4]), true)} stroke={INK} strokeWidth="1.8" opacity="0.2" />
            <path d={path(points, true)} stroke={INK} strokeWidth="3.8" />
            <path d={path(points, true)} stroke={RED} strokeWidth="1.8" />
          </g>
        );
      })}
      {/* far pins first */}
      {Array.from({ length: PINS }, (_, i) => i).sort((a, b) => PIN_LOOKS[a].city[1] - PIN_LOOKS[b].city[1]).map(pin)}
    </g>
  );
};
