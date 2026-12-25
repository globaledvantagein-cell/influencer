import React, { useId, useMemo } from "react";
import { CITIES, LAND, type MapPoint, RIVERS } from "../germanyMap";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { LETTERS } from "./pack29Card";
import { ellipse, hump, n1, n2, open, type P, type Page, pageOf, plate, poly, rnd, soft, TAU } from "./pack29Page";
import { GERMANY, landDots, type Look, STARTS, toBall, type V3, viewOf, wayAt } from "./pack29World";

/* ------------------------------------------------------------------ the plan */
const SPIN = [0, 128] as const; // the ball turns from Asia to Europe
const FLIGHT = 66; // ticks from anywhere to Germany
const launchOf = (n: number) => 4 + n * 4.5;
const RISE = [84, 136] as const; // the map comes up out of the light
const TRAILS = ["#FFC53D", "#5FD4FF", "#FF7A6B", "#7CF0A6", "#C9A6FF", "#FFE9B0"] as const;
const NAMES = [["hamburg", "HAMBURG", -1, -16], ["berlin", "BERLIN", 1, -8], ["cologne", "KÖLN", -1, -8], ["frankfurt", "FRANKFURT", 1, 0], ["munich", "MÜNCHEN", 1, 6]] as const;

type Plan = { cx: number; cy: number; r: number; lon: number; lat: number; map: { x: number; y: number; s: number }; top: number; isFar: boolean };
const planOf = ({ W, H, isShort, isWide, near, wordsTop, wordsLeft, sides }: Page): Plan => {
  if (isShort) {
    const s = (H - near) / 640;
    const r = 640;
    return { cx: W / 2, cy: near + 62 + r, r, lon: 13, lat: 8 + 6 * s, map: { x: W / 2, y: near + 350 * s, s: 3.75 * s }, top: near + 12, isFar: false };
  }
  const [box] = sides;
  if (isWide) { const r = Math.min(400, wordsLeft * 0.82); return { cx: wordsLeft - 34 - r, cy: H - 300, r, lon: -14, lat: 20, map: { x: W - wordsLeft / 2 + 6, y: H * 0.56, s: Math.min(4.6, wordsLeft / 88) }, top: 30, isFar: true }; }
  const r = Math.min(box.right * 0.42, wordsTop * 0.44);
  return { cx: box.right * 0.46, cy: wordsTop * 0.51, r, lon: 0, lat: 22, map: { x: W - box.right * 0.44, y: wordsTop * 0.57, s: Math.min(4.2, wordsTop / 146) }, top: 16, isFar: true };
};

/* ------------------------------------------------------------------ Germany as a thick plate */
const shape = (list: readonly (readonly MapPoint[])[], isOpen = false) => list.map((part) => (isOpen ? open(part) : poly(part))).join("");
const [COAST, WATER] = [shape(LAND), shape(RIVERS, true)];
const LAYERS = ["#1A1A1A", "#1A1A1A", "#DD1F26", "#DD1F26", "#FFCE00", "#FFCE00"] as const; // seen from the side the plate has the three colours of the flag

/** Where a point of the map is on the page: it starts tiny and flat on the ground at `from` and comes up to its place. */
const plateAt = (plan: Plan, from: P, k: number, t: number) => {
  const { map } = plan;
  const float = Math.sin(t * 0.032) * 4 * k;
  const s = map.s * mix(0.12, 1, k);
  const [x, y] = [mix(from[0], map.x, k), mix(from[1], map.y, k) + float];
  const flat = mix(0.5, 0.93, k);
  const lean = 0.05 * Math.sin(t * 0.021) * k;
  return { x, y, s, flat, lean, on: ([a, b]: MapPoint): P => [x + (a + b * lean) * s, y + b * s * flat] };
};
type Plate = ReturnType<typeof plateAt>;
const PlateView: React.FC<{ at: Plate; k: number; t: number; id: string }> = ({ at: { x, y, s, flat, lean }, k, t, id }) => {
  const pulse = (i: number) => (t - RISE[1] - i * 9) % 96;
  const m = `matrix(${n2(s)} 0 ${n2(lean * s)} ${n2(s * flat)}`;
  const thick = 1.05 * s * k;
  return (
    <g opacity={n2(soft(k, 0, 0.16))}>
      <g transform={`${m} ${n1(x + 5 * k)} ${n1(y + 40 * k)})`}><path d={COAST} fill="#020814" opacity={n2(0.42 * k)} /></g>
      <g transform={`${m} ${n1(x)} ${n1(y + thick * 5)})`} stroke={INK} strokeWidth="2.6"><path d={COAST} fill={INK} /></g>
      {LAYERS.map((color, i) => <path key={i} d={COAST} transform={`${m} ${n1(x)} ${n1(y + thick * (5 - i))})`} fill={color} stroke={color} strokeWidth="0.7" />)}
      <g transform={`${m} ${n1(x)} ${n1(y - 1)})`}>
        <path d={COAST} fill={`url(#${id}land)`} stroke={INK} strokeWidth="1.5" />
        <path d={WATER} fill="none" stroke="#7FB4F5" strokeWidth="1.2" />
      </g>
      {NAMES.map(([key, name, side, down], i) => {
        const [a, b] = CITIES[key];
        const [px, py] = [x + (a + b * lean) * s, y + b * s * flat];
        const on = soft(t, RISE[1] - 14 + i * 8, RISE[1] + 14 + i * 8);
        const ring = pulse(i);
        const wave = ring > 0 ? ring / 96 : 0;
        const long = name.length * 12.4 + 24;
        return (
          <g key={key} transform={`translate(${n1(px)} ${n1(py)}) scale(${n2(s / 3.4)})`} opacity={n2(on)}>
            {wave > 0 && <ellipse rx={n1(8 + wave * 30)} ry={n1((8 + wave * 30) * 0.8)} fill="none" stroke="#F08A00" strokeWidth={n1(5 * (1 - wave))} opacity={n2(soft(wave, 0, 0.15) * (1 - wave))} />}
            <path d={`M0 0C-10 -12 -11 -17 -11 -21A11 11 0 0 1 11 -21C11 -17 10 -12 0 0Z`} transform={`scale(${n2(0.4 + 0.6 * on)})`} fill="#DD1F26" stroke={INK} strokeWidth="3.4" /><circle cy={n1(-21 * (0.4 + 0.6 * on))} r="4" fill="#FFFFFF" />
            <g transform={`translate(${side * (20 + long / 2)} ${down})`}><path d={plate(3, 5, long, 32, 16)} fill={INK} opacity="0.35" /><path d={plate(0, 0, long, 32, 16)} fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><text y="9" fontSize="25" fill={INK} textAnchor="middle" letterSpacing="0.5" {...LETTERS}>{name}</text></g>
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ the ways of light */
type Way = { pointAt: (u: number) => readonly [number, number, boolean]; color: string; launch: number; n: number };
const lineOf = (way: Way, from: number, to: number, parts: number) => {
  let [d, isOn] = ["", false];
  for (let i = 0; i <= parts; i++) { const [x, y, seen] = way.pointAt(mix(from, to, i / parts)); if (seen) d += `${isOn ? "L" : "M"}${n1(x)} ${n1(y)}`; isOn = seen; }
  return d;
};
/** A trip along a way: `u` = where the light is, `drawn` = how much of the line can be seen, `big` = it comes and goes softly. */
const tripAt = (way: Way, t: number, again = 128) => {
  const age = t - way.launch;
  const long = FLIGHT + (way.n % 4) * 5;
  const each = again + (way.n % 5) * 17;
  const own = age < 0 ? -1 : age % each;
  const go = (a: number) => { const p = Math.min(1, Math.max(0, a / long)); return p * p * (3 - 2 * p); };
  return { u: go(own), drawn: go(age), big: soft(own, 0, 12) * (1 - soft(own, long - 9, long + 7)) };
};
const Ways: React.FC<{ ways: Way[]; t: number; k: number; isLite: boolean }> = ({ ways, t, k, isLite }) => (
  <g fill="none">
    {ways.map((way) => {
      const { u, drawn, big } = tripAt(way, t);
      if (drawn <= 0.002) return null;
      const all = lineOf(way, 0, drawn, 30);
      const [x, y, seen] = way.pointAt(u);
      const [bx, by] = way.pointAt(Math.max(0, u - 0.02));
      const [sx, sy, isStart] = way.pointAt(0);
      const turn = (Math.atan2(y - by, x - bx) * 180) / Math.PI;
      return (
        <g key={way.n} stroke={way.color}>
          <path d={all} strokeWidth={n1(6 * k)} opacity="0.16" /><path d={all} strokeWidth={n1(1.9 * k)} opacity="0.62" />
          {isStart && <circle cx={n1(sx)} cy={n1(sy)} r={n1(4.6 * k)} fill={way.color} stroke={INK} strokeWidth={n1(1.6 * k)} opacity={n2(soft(t, way.launch - 4, way.launch + 12))} />}
          {big > 0.01 && (
            <g opacity={n2(big)}>
              {(isLite ? [0.16] : [0.34, 0.24, 0.15, 0.075]).map((back, i) => <path key={i} d={lineOf(way, Math.max(0, u - back), u, 10)} strokeWidth={n1((2.6 + i * 1.5) * k)} opacity={n2(0.24 + i * 0.13)} />)}
              <path d={lineOf(way, Math.max(0, u - 0.05), u, 5)} stroke="#FFFFFF" strokeWidth={n1(4 * k)} />
              {seen && (
                <g transform={`translate(${n1(x)} ${n1(y)})`} stroke="none">
                  <circle r={n1(17 * k)} fill={way.color} opacity="0.2" /><circle r={n1(11 * k)} fill={way.color} opacity="0.3" />
                  <g transform={`rotate(${n1(turn)}) scale(${n2(k)})`}><path d="M17 0L-12 -10L-6 0L-12 10Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d="M17 0L-6 0L-12 10Z" fill={way.color} opacity="0.7" /></g>
                </g>
              )}
            </g>
          )}
        </g>
      );
    })}
  </g>
);

const BANDS = 14;
const reliefOf = (look: Look, r: number, W: number, H: number) => {
  const wide = r * 0.0135;
  const flat = range(BANDS).map(() => ""); // in bands: many small paths are painted faster than a very big one
  let [stems, tops] = ["", ""];
  const dots = landDots();
  for (const [i, { at, high }] of dots.entries()) {
    const [x, y, z] = look(at);
    if (z < 0.09 || y > H + wide || x < -wide || x > W + wide) continue; // behind the ball or off the page: a lot of it on 9:16
    if (!high) { flat[Math.floor((i / dots.length) * BANDS)] += `M${n1(x)} ${n1(y)}h.01`; continue; }
    const [a, b] = look(at, 1 + high * 0.046);
    stems += `M${n1(x)} ${n1(y)}L${n1(a)} ${n1(b)}`; tops += `M${n1(a)} ${n1(b)}h.01`;
  }
  return { flat, stems, tops, wide };
};

const Ball: React.FC<{ look: Look; plan: Plan; id: string; W: number; H: number }> = ({ look, plan: { cx, cy, r }, id, W, H }) => {
  const { flat, stems, tops, wide } = reliefOf(look, r, W, H);
  const net = [-30, 0, 30, 60].map((lat) => range(49).map((i) => look(toBall([i * 7.5 - 180, lat])))).concat(range(12).map((m) => range(17).map((i) => look(toBall([m * 30, i * 10 - 80])))))
    .map((points) => points.map(([x, y, z], i) => (z < 0 ? "" : `${i && points[i - 1][2] >= 0 ? "L" : "M"}${n1(x)} ${n1(y)}`)).join("")).join("");
  return (
    <g>
      <circle cx={cx} cy={cy} r={n1(r * 1.17)} fill={`url(#${id}air)`} />
      <circle cx={cx} cy={cy} r={n1(r * 1.004)} fill={`url(#${id}sea)`} />
      <path d={net} fill="none" stroke="#9CC4FF" strokeWidth="1.3" opacity="0.2" />
      {flat.map((d, i) => d && <path key={i} d={d} stroke={`url(#${id}day)`} strokeWidth={n1(wide)} fill="none" />)}
      <path d={stems} stroke="#0A2A66" strokeWidth={n1(wide * 0.9)} fill="none" /><path d={tops} stroke={`url(#${id}peak)`} strokeWidth={n1(wide * 1.08)} fill="none" />
      <circle cx={cx} cy={cy} r={n1(r * 1.004)} fill={`url(#${id}edge)`} stroke={INK} strokeWidth="5" />
    </g>
  );
};

export const WorldMeets: React.FC<SceneFx> = (props) => {
  const { t, W, H, u: unit, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/:/g, "");
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  if (!isOn) return null;
  const { cx, cy, r, isFar, map } = plan;
  const come = soft(t, 0, 28);
  const lon = plan.lon + 78 * (1 - soft(t, SPIN[0] - 30, SPIN[1])) + 3.2 * Math.sin(Math.max(0, t - 60) * 0.018) * soft(t, 60, 150);
  const lat = plan.lat + 5 * (1 - soft(t, 0, SPIN[1])) + 1.2 * Math.sin(t * 0.013);
  const look = viewOf(cx, cy, r, lon, lat);
  const home = toBall(GERMANY);
  const [gx, gy, gz] = look(home);
  const rise = soft(t, RISE[0], RISE[1]);
  const map3 = plateAt(plan, [gx, gy], isFar ? 1 : rise, t);
  const k = isFar ? Math.min(1, r / 330) * unit : unit;
  // nothing may come up to the words: high ways bend under them
  const under = (y: number) => { const line = plan.top + 60; return y > line ? y : plan.top + 60 * Math.exp((y - line) / 60); };
  const cityOf = (n: number): P => map3.on(CITIES[NAMES[n % NAMES.length][0]]);
  const starts = isFar ? STARTS.slice(0, 13) : STARTS;
  const ways = starts.map((from, n): Way => {
    const a = toBall(from);
    const angle = Math.acos(a[0] * home[0] + a[1] * home[1] + a[2] * home[2]);
    const high = Math.min(0.24, angle * 0.17) * (angle > 1.15 ? 0.42 : 1);
    const [tx, ty] = isFar ? [gx, gy] : cityOf(n);
    return { n, color: TRAILS[n % TRAILS.length], launch: launchOf(n), pointAt: (u) => { const [at, lift] = wayAt(a, home, u, high); const [x, y, z] = look(at as V3, lift); const pull = u ** 4 * rise; const isSeen = z > 0.02 || Math.hypot(x - cx, y - cy) > r * 1.003; return [x + (tx - gx) * pull, under(y + (ty - gy) * pull), isSeen]; } };
  });
  // on 16:9 the light goes on from the ball to the map on the other side, behind the object
  const links = isFar ? NAMES.map((_, n): Way => {
    const [tx, ty] = cityOf(n);
    const middle = page.object.y + page.object.size * (0.32 + n * 0.1);
    const c = (8 * middle - gy - ty) / 6;
    return { n: 20 + n, color: TRAILS[n], launch: 54 + n * 7, pointAt: (u) => { const v = 1 - u; return [v * v * v * gx + 3 * v * v * u * mix(gx, tx, 0.24) + 3 * v * u * u * mix(gx, tx, 0.76) + u * u * u * tx, (v * v * v * gy) + 3 * v * v * u * c + 3 * v * u * u * c + u * u * u * ty, true]; } };
  }) : [];
  // and more of it passes under the words, over the whole width
  const lanes = isFar ? range(4).map((n): Way => {
    const low = mix(page.near + 38, H - 24, n / 3);
    return { n: 30 + n, color: ["#1F6FEB", "#E08A12", "#22A05A", "#DD1F26"][n], launch: 6 + n * 13, pointAt: (u) => { const x = mix(-90, W + 90, u); return [x, low + 9 * Math.sin(x * 0.0052 + n * 1.3) - 5, true]; } };
  }) : [];
  const light = soft(t, 62, 108) * (0.8 + 0.2 * Math.sin(t * 0.05));
  const flare = hump(t - 70, 96) + 0.22 * soft(t, 130, 170) * (0.75 + 0.25 * Math.sin(t * 0.04));
  const rings = range(3).map((i) => { const age = t - 66 - i * 40; const p = age < 0 ? 0 : (age % 120) / 120; return { p, o: age < 0 ? 0 : soft(p, 0, 0.12) * (1 - p) ** 1.4 }; });
  const [mx, my] = isFar ? [map.x, map.y] : [gx, gy];
  const wideFlare = isFar ? page.sides[0].right * 0.95 : W * 0.86;
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}sea`} cx="0.4" cy="0.2" r="0.85"><stop offset="0" stopColor="#3B7BEB" /><stop offset="0.35" stopColor="#1B4FB4" /><stop offset="0.75" stopColor="#0E2C6B" /><stop offset="1" stopColor="#081738" /></radialGradient>
        <radialGradient id={`${id}edge`}><stop offset="0.7" stopColor="#081738" stopOpacity="0" /><stop offset="0.9" stopColor="#0B2358" stopOpacity="0.4" /><stop offset="0.975" stopColor="#3F86F5" stopOpacity="0.55" /><stop offset="1" stopColor="#BFE0FF" stopOpacity="0.95" /></radialGradient>
        <radialGradient id={`${id}air`}><stop offset="0.84" stopColor="#4E97FF" stopOpacity="0.62" /><stop offset="0.9" stopColor="#7FB6FF" stopOpacity="0.28" /><stop offset="1" stopColor="#A9CCFF" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}day`} gradientUnits="userSpaceOnUse" x1={n1(cx - r * 0.75)} y1={n1(cy - r)} x2={n1(cx + r * 0.85)} y2={n1(cy + r * 0.3)}><stop offset="0" stopColor="#E9FBEF" /><stop offset="0.42" stopColor="#8FE3B0" /><stop offset="0.62" stopColor="#6FA8E8" /><stop offset="0.8" stopColor="#FFC764" /><stop offset="1" stopColor="#FFB13D" /></linearGradient>
        <linearGradient id={`${id}peak`} gradientUnits="userSpaceOnUse" x1={n1(cx - r * 0.75)} y1={n1(cy - r)} x2={n1(cx + r * 0.85)} y2={n1(cy + r * 0.3)}><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.6" stopColor="#DDF3FF" /><stop offset="1" stopColor="#FFE3A6" /></linearGradient>
        <linearGradient id={`${id}land`} x2="0.4" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#E6EEFB" /></linearGradient>
        <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFFDF0" stopOpacity="1" /><stop offset="0.12" stopColor="#FFEBA8" stopOpacity="0.92" /><stop offset="0.35" stopColor="#FFC23D" stopOpacity="0.42" /><stop offset="0.7" stopColor="#FF9A3D" stopOpacity="0.1" /><stop offset="1" stopColor="#FF9A3D" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}flare`}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" /><stop offset="0.25" stopColor="#8FD0FF" stopOpacity="0.7" /><stop offset="0.65" stopColor="#5AA6FF" stopOpacity="0.22" /><stop offset="1" stopColor="#5AA6FF" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}beam`} x2="0" y2="1"><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.05" /><stop offset="0.5" stopColor="#FFDD80" stopOpacity="0.38" /><stop offset="1" stopColor="#FFF3C9" stopOpacity="0.85" /></linearGradient>
      </defs>
      <g opacity={n2(come)} transform={`translate(0 ${n1((isFar ? 40 : 90) * (1 - come))})`}>
        <Ball look={look} plan={plan} id={id} W={W} H={H} />
        {/* the light where all ways meet, and its rings on the ground */}
        {gz > 0 && (
          <g>
            {rings.map(({ p, o }, i) => <ellipse key={i} cx={n1(gx)} cy={n1(gy)} rx={n1(r * (0.03 + 0.36 * p))} ry={n1(r * (0.03 + 0.36 * p) * (0.35 + 0.5 * gz))} fill="none" stroke="#FFD877" strokeWidth={n1((7 - 5 * p) * k)} opacity={n2(o * 0.9)} />)}
            <circle cx={n1(gx)} cy={n1(gy)} r={n1(r * 0.34 * (0.5 + 0.5 * light))} fill={`url(#${id}glow)`} opacity={n2(light)} />
          </g>
        )}
        <Ways ways={ways} t={t} k={k} isLite={isLite} />
        {isFar && <Ways ways={[...links, ...lanes]} t={t} k={unit} isLite={isLite} />}
        {!isFar && rise > 0 && rise < 1 && <path d={poly([[gx - 14, gy], [gx + 14, gy], [map3.x + (120 * map3.s) / 3.6, map3.y], [map3.x - (120 * map3.s) / 3.6, map3.y]])} fill={`url(#${id}beam)`} opacity={n2(hump(rise, 1))} />}
        {isFar && <circle cx={n1(mx)} cy={n1(my)} r={n1(map.s * 62)} fill={`url(#${id}glow)`} opacity={n2(0.75 * light)} />}
        {/* anamorphic light: a lens that squeezes the picture draws every bright point out to a line */}
        <g opacity={n2(Math.min(1, flare))}>
          <ellipse cx={n1(mx)} cy={n1(my)} rx={n1(wideFlare * (0.45 + 0.4 * flare))} ry={n1(9 * unit)} fill={`url(#${id}flare)`} /><ellipse cx={n1(mx)} cy={n1(my)} rx={n1(wideFlare * 0.4)} ry={n1(26 * unit)} fill={`url(#${id}flare)`} opacity="0.45" />
          {range(4).map((i) => { const at = [-0.62, -0.34, 0.3, 0.56][i]; return <ellipse key={i} cx={n1(mx + at * wideFlare)} cy={n1(my + at * 26)} rx={n1((16 + i * 7) * unit)} ry={n1((20 + i * 8) * unit)} fill={["#7CF0A6", "#8FD0FF", "#FFC53D", "#C9A6FF"][i]} opacity="0.16" />; })}
        </g>
        {(isFar ? soft(t, 96, 140) : rise) > 0 && <PlateView at={isFar ? { ...map3, s: map3.s * mix(0.5, 1, soft(t, 96, 140)) } : map3} k={isFar ? soft(t, 96, 140) : rise} t={t} id={id} />}
      </g>
    </Full>
  );
};

/** The far ends of the ways: lights come in from both sides, run round the object and land on its ring. */
export const RoutesArrive: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen, isLite } = useFx(props, 22);
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const [rx, ry, cy] = [122, Math.min(102, 80 + room * 0.9), 100];
  const ends = [200, 340, 172, 8, 226, 314, 146, 34, 252, 288];
  const ways = ends.map((deg, n): Way => {
    const a = (deg / 360) * TAU;
    const side = Math.cos(a) < 0 ? -1 : 1;
    const start = a - side * 0.5 * Math.sign(Math.sin(a) || 1);
    const [x1, y1] = [100 + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    const [x0, y0] = [100 + side * (Math.max(H > W ? ((W / 2 + 70) * 200) / size : 0, 236) + rnd(n, "rx") * 26), Math.max(18 - room, cy + Math.sin(start) * 118 + (rnd(n, "ry") - 0.5) * 34)];
    const bend = [100 + side * 168, Math.max(16 - room, y1 - 34 - rnd(n, "rb") * 26)];
    return { n, color: ["#1F6FEB", "#E08A12", "#DD1F26", "#22A05A", "#7A5AE0"][n % 5], launch: 2 + n * 7, pointAt: (u) => { const v = 1 - u; return [v * v * x0 + 2 * v * u * bend[0] + u * u * x1, v * v * y0 + 2 * v * u * bend[1] + u * u * y1, true]; } };
  });
  const ringed = soft(t, 40, 110);
  const around = range(120).map((i): P => { const a = (i / 119) * TAU * ringed - TAU / 4; return [100 + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }).filter(([, y]) => y > 12 - room);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g transform={`rotate(0 100 ${cy})`} fill="none">
        <path d={open(around)} stroke="#1F6FEB" strokeWidth="1.6" strokeDasharray="0.1 5.200" opacity={n2(0.7 * soft(t, 40, 60))} />
        {ways.map((way) => {
          const { u, drawn, big } = tripAt(way, t, 104);
          if (drawn <= 0.002) return null;
          const [x, y] = way.pointAt(u);
          const [bx, by] = way.pointAt(Math.max(0, u - 0.03));
          const [ex, ey] = way.pointAt(1);
          const since = t - way.launch - FLIGHT;
          const p = since < 0 ? 0 : (since % 104) / 104;
          return (
            <g key={way.n} stroke={way.color}>
              {[0.06, 0.16, 0.26, 0.38, 0.52].map((from) => <path key={from} d={lineOf(way, Math.min(from, drawn), drawn, 14)} strokeWidth="1.6" opacity="0.14" />)}
              {!isLite && [0.4, 0.26, 0.14].map((back, i) => <path key={back} d={lineOf(way, Math.max(0, u - back), u, 9)} strokeWidth={n2(1.8 + i * 1.1)} opacity={n2(big * (0.3 + i * 0.2))} />)}
              {since > 0 && <><circle cx={n1(ex)} cy={n1(ey)} r={n2(4 + 15 * p)} strokeWidth={n2(2.6 * (1 - p))} opacity={n2(soft(p, 0, 0.12) * (1 - p))} /><path d={ellipse(ex, ey, 4.4 * soft(since, 0, 14) + 0.1)} fill="#FFFFFF" strokeWidth="2.6" /></>}
              <g transform={`translate(${n2(x)} ${n2(y)}) rotate(${n1((Math.atan2(y - by, x - bx) * 180) / Math.PI)}) scale(${n2(0.5 * big + 0.001)})`}><path d="M17 0L-12 -10L-6 0L-12 10Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><path d="M17 0L-6 0L-12 10Z" fill={way.color} stroke="none" opacity="0.8" /></g>
            </g>
          );
        })}
      </g>
    </OnObject>
  );
};
