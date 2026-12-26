import React, { useId, useMemo } from "react";
import { FONT } from "../theme";
import { INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { type Spot, type StationKey, STATIONS } from "./pack32Map";
import { FIRST_ROUTE, glowOf, LIT, REACHED, runOf, spotAt, TRACKS, TRAIN_START, type Train, TRAINS } from "./pack32Rail";
import { landAt, Relief, type Sheet } from "./pack32Relief";
import { type Camera, fitCamera, hump, inside, lookOf, n1, n2, n3, open, type Page, pageOf, soft, TAU, tint } from "./pack32Tools";

const LETTERS = { fontFamily: FONT.display, fontWeight: 700, stroke: "none" } as const;
/** Name, side of the dot, how far down. */
const NAMES: Partial<Record<StationKey, [string, number, number]>> = { hamburg: ["HAMBURG", -1, -10], berlin: ["BERLIN", 1, -14], koeln: ["KÖLN", -1, 6], frankfurt: ["FRANKFURT", -1, 16], muenchen: ["MÜNCHEN", 1, 24], leipzig: ["LEIPZIG", 1, -12], stuttgart: ["STUTTGART", -1, 22], hannover: ["HANNOVER", -1, -12], dresden: ["DRESDEN", 1, 24], nuernberg: ["NÜRNBERG", 1, -8] };
const LARGE: StationKey[] = ["hamburg", "berlin", "koeln", "muenchen", "frankfurt"];
const SPELLED: Partial<Record<StationKey, string>> = { goettingen: "GÖTTINGEN", kassel: "KASSEL", fulda: "FULDA", mannheim: "MANNHEIM", ulm: "ULM", augsburg: "AUGSBURG" };
const KEYS = Object.keys(STATIONS) as StationKey[];

type Plan = { camera: Camera; sheet: Sheet; wall: number; line: { x: number; top: number; bottom: number } | null };
const planOf = ({ W, H, isShort, near, sides, isWide }: Page): Plan => {
  const make = (camera: Camera, wall: number, line: Plan["line"]): Plan => {
    const look = lookOf(camera);
    const [left, right] = [look(-36, 0)[0] - 30, look(36, 0)[0] + 30];
    const [top, bottom] = [look(0, -46, 3)[1] - 10, look(0, 47)[1] + wall + 14];
    return { camera, wall, line, sheet: { left: Math.floor(left), top: Math.floor(top), wide: Math.ceil(right - left), high: Math.ceil(bottom - top) } };
  };
  if (isShort) return make(fitCamera({ x: W / 2, y: near + 300, s: 9, turn: 0, tilt: 0.92, far: 340 }, near + 26, H - 46, W - 150, { thick: 26 }), 26, null);
  const [left, right] = sides;
  const wide = left.right - left.left - 20;
  const tilt = 0.5;
  const middle = left.left + 14 + wide / 2;
  return make(fitCamera({ x: middle, y: 540, s: 6, turn: 0, tilt, far: 420 }, 130, Math.min(left.bottom - 20, 960), wide, { thick: 16 }), 16, { x: right.left + (right.right - right.left) * (isWide ? 0.36 : 0.3), top: 176, bottom: right.bottom - (isWide ? 80 : 30) });
};

/** One train: a string of light on the track, the head brighter than its cars. */
const TrainView: React.FC<{ train: Train; t: number; put: (p: Spot) => Spot; k: number }> = ({ train, t, put, k }) => {
  const late = (train.n % 9) * 3;
  const on = soft(t, TRAIN_START + late, TRAIN_START + 22 + late);
  if (on <= 0) return null;
  const { at, way } = runOf(train, t);
  const part = (to: number, n: number) => open(range(n + 1).map((i) => put(spotAt(train, at - way * mix(0, to, i / n)))));
  const [x, y] = put(spotAt(train, at));
  return (
    <g opacity={on < 1 ? n2(on) : undefined} fill="none">
      <path d={part(4.4, 8)} stroke={train.tone} strokeWidth={n1(12 * k)} opacity="0.28" />
      <path d={part(3.7, 7)} stroke={train.tone} strokeWidth={n1(5.4 * k)} />
      <circle cx={n1(x)} cy={n1(y)} r={n1(11 * k)} fill={train.tone} opacity="0.35" /><circle cx={n1(x)} cy={n1(y)} r={n1(5 * k)} fill="#FFFFFF" />
    </g>
  );
};

type Track = { key: string; points: Spot[]; d: string; size: number; start: number; end: number };
/** The end of the light on a line of straight pieces. */
const tipOf = (points: Spot[], far: number): Spot => {
  let left = far;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= long) return [mix(a[0], b[0], left / long), mix(a[1], b[1], left / long)];
    left -= long;
  }
  return points[points.length - 1];
};
/** A line while the light runs along it. */
const Growing: React.FC<{ track: Track; t: number; k: number }> = ({ track: { points, d, size, start, end }, t, k }) => {
  const p = inside((t - start) / (end - start));
  if (p <= 0) return null;
  const dash = p < 1 ? { strokeDasharray: `${n1(size * p)} ${n1(size + 40)}` } : {};
  const [x, y] = tipOf(points, size * p);
  return (
    <g>
      <path d={d} stroke="#4F9BFF" strokeWidth={n1(6.4 * k)} opacity="0.3" {...dash} /><path d={d} stroke="#BFE0FF" strokeWidth={n1(1.9 * k)} opacity="0.92" {...dash} />
      {p < 1 && <><circle cx={n1(x)} cy={n1(y)} r={n1(12 * k)} fill="#8CC4FF" opacity="0.4" /><circle cx={n1(x)} cy={n1(y)} r={n1(4.6 * k)} fill="#FFFFFF" /></>}
    </g>
  );
};

export const RailNight: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 24);
  const id = `r${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  const isShort = page.isShort;
  const { camera, sheet, wall } = plan;
  const put = useMemo(() => { const look = lookOf(camera); return ([x, y]: Spot): Spot => { const [a, b] = look(x, y, landAt(x, y) + 0.25); return [a, b]; }; }, [camera]);
  const tracks = useMemo(() => TRACKS.map((track): Track => { const points = track.points.map(put); return { ...track, points, d: open(points), size: points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0) }; }), [put]);
  const all = useMemo(() => tracks.map((q) => q.d).join(""), [tracks]);
  const places = useMemo(() => Object.fromEntries(KEYS.map((key) => [key, put(STATIONS[key])])) as Record<StationKey, Spot>, [put]);
  if (!isOn) return null;
  const k = isShort ? 1 : 0.78;
  const come = soft(t, 4, 40);
  // the camera is close over the north at first and draws back while the lines run out over the country
  const back = soft(t, 0, 104);
  const zoom = mix(isShort ? 1.32 : 1.08, 1, back) * (1 + 0.006 * (1 - Math.cos(Math.max(0, t - 104) * 0.02)));
  const [ox, oy] = [camera.x + (isShort ? 40 : 0), isShort ? sheet.top : camera.y];
  const arrivals = TRAINS.flatMap((train) => glowOf(train, t).map((q) => ({ ...q, n: train.n })));
  const shines = new Map<StationKey, number>();
  for (const { station, glow } of arrivals) shines.set(station, Math.max(glow, shines.get(station) ?? 0));
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: seen < 1 ? seen : undefined }}>
      <div style={{ position: "absolute", inset: 0, opacity: come < 1 ? Number(n3(come)) : undefined, transform: `translate(0px, ${n2((1 - come) * 60)}px) scale(${zoom.toFixed(5)})`, transformOrigin: `${n1(ox)}px ${n1(oy)}px` }}>
        <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }}>
          <defs><radialGradient id={`${id}air`}><stop offset="0" stopColor="#3D7CF0" stopOpacity="0.55" /><stop offset="0.6" stopColor="#6FA3F7" stopOpacity="0.26" /><stop offset="1" stopColor="#A9C8FB" stopOpacity="0" /></radialGradient></defs>
          <ellipse cx={n1(camera.x)} cy={n1(sheet.top + sheet.high * 0.52)} rx={n1(sheet.wide * 0.74)} ry={n1(sheet.high * 0.64)} fill={`url(#${id}air)`} />
        </svg>
        <Relief camera={camera} sheet={sheet} wall={wall} />
        <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">
          <defs><radialGradient id={`${id}lamp`}><stop offset="0" stopColor="#FFF6D2" stopOpacity="1" /><stop offset="0.25" stopColor="#FFDC82" stopOpacity="0.75" /><stop offset="0.6" stopColor="#FFB53D" stopOpacity="0.25" /><stop offset="1" stopColor="#FFB53D" stopOpacity="0" /></radialGradient></defs>
          {/* threads of light: a wide soft one, a bright one */}
          <g fill="none">
            {t > LIT + 2 ? <><path d={all} stroke="#4F9BFF" strokeWidth={n1(6.4 * k)} opacity="0.3" /><path d={all} stroke="#BFE0FF" strokeWidth={n1(1.9 * k)} opacity="0.92" /></> : tracks.map((track) => <Growing key={track.key} track={track} t={t} k={k} />)}
          </g>
          {KEYS.map((key) => {
            const [x, y] = places[key];
            const glow = Math.max(shines.get(key) ?? 0, 0.8 * hump(t - REACHED[key] + 4, 44));
            const isBig = key in NAMES;
            const on = soft(t, REACHED[key] - 4, REACHED[key] + 12);
            return (
              <g key={key}>
                {glow > 0.02 && <circle cx={n1(x)} cy={n1(y)} r={n1((isBig ? 40 : 28) * k * (0.6 + 0.4 * glow))} fill={`url(#${id}lamp)`} opacity={n2(glow)} />}
                <circle cx={n1(x)} cy={n1(y)} r={n1((isBig ? 5.6 : 3.4) * k * on)} fill={tint("#DCEBFF", "#FFF1C2", inside(glow * 1.6))} stroke="#0D1F4A" strokeWidth={n1((isBig ? 2.2 : 1.4) * k * on)} />
              </g>
            );
          })}
          {arrivals.map(({ n, station, age }) => {
            const [[x, y], ring] = [places[station], age / 62];
            return <ellipse key={`${n}${station}`} data-station={station} cx={n1(x)} cy={n1(y)} rx={n1((8 + 30 * ring) * k)} ry={n1((8 + 30 * ring) * k * 0.66)} fill="none" stroke="#FFE3A0" strokeWidth={n1(2.6 * k * (1 - ring))} opacity={n2((1 - ring) * soft(ring, 0, 0.2) * soft(t, TRAIN_START, TRAIN_START + 16))} />;
          })}
          {TRAINS.map((train) => <TrainView key={train.n} train={train} t={t} put={put} k={k} />)}
          {(Object.entries(NAMES) as [StationKey, [string, number, number]][]).map(([key, [name, onSide, down]]) => {
            const side = key === "koeln" && !isShort ? 1 : onSide; // there the edge of the page is near
            const [x, y] = places[key];
            const size = (isShort ? 23 : 18) * (LARGE.includes(key) ? 1.14 : 0.9);
            return <text key={key} x={n1(x + side * 12 * k)} y={n1(y + down * k * 0.86 + size * 0.3)} fontSize={n1(size)} textAnchor={side < 0 ? "end" : "start"} opacity={n2(soft(t, REACHED[key] + 14, REACHED[key] + 36))} {...LETTERS} fill="#FFFFFF" stroke="#0D1F4A" strokeWidth="5" paintOrder="stroke" letterSpacing="0.8">{name}</text>;
          })}
        </svg>
      </div>
      {plan.line && <LineOfStations at={plan.line} t={t} W={W} H={H} id={id} />}
    </div>
  );
};

/** On 16:9 the other side shows the first train again: its line as a string of stations, as the railway draws it. */
const LineOfStations: React.FC<{ at: { x: number; top: number; bottom: number }; t: number; W: number; H: number; id: string }> = ({ at: { x, top, bottom }, t, W, H, id }) => {
  const train = TRAINS[0];
  const long = train.far[train.far.length - 1];
  const stops = useMemo(() => [0, ...train.hops.slice(0, train.stops.length - 1).map((hop) => hop.to)], [train]);
  const each = (bottom - top) / (stops.length - 1);
  // stations stand evenly; between two of them the bead goes as far as the train on the map
  const yOf = (at: number) => { const i = Math.max(0, stops.findIndex((q, n) => n > 0 && at <= q + 1e-6) - 1); return top + each * (i + (at - stops[i]) / (stops[i + 1] - stops[i])); };
  const bend = (y: number) => x + 13 * Math.sin((y - top) * 0.011 + 0.6);
  const line = (from: number, to: number, n: number) => open(range(n + 1).map((i): Spot => { const q = mix(from, to, i / n); return [bend(q), q]; }));
  const run = runOf(train, t);
  const y = yOf(inside(run.at, 0, long));
  const drawn = line(top, mix(top, bottom, Math.max(0.001, soft(t, 12, 74))), 40);
  const glows = new Map(glowOf(train, t).map((q) => [q.station, q.glow]));
  const on = soft(t, TRAIN_START, TRAIN_START + 20);
  const size = Math.min(40, each * 0.52);
  const cars = line(Math.min(bottom, Math.max(top, y - run.way * Math.min(46, each * 0.8))), y, 8);
  return (
    <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">
      <g fill="none" opacity={n2(soft(t, 8, 22))}><path d={drawn} stroke="#9CC4FA" strokeWidth="26" opacity="0.4" /><path d={drawn} stroke={INK} strokeWidth="15" /><path d={drawn} stroke="#3D7CF0" strokeWidth="7" /></g>
      {FIRST_ROUTE.map((key, i) => {
        const q = top + each * i;
        const here = glows.get(key) ?? 0;
        const up = soft(t, 12 + i * 5, 34 + i * 5);
        return (
          <g key={key} opacity={n2(up)}>
            {here > 0.02 && <circle cx={n1(bend(q))} cy={n1(q)} r={n1(36 + 14 * here)} fill={`url(#${id}lamp)`} opacity={n2(here)} />}
            <circle cx={n1(bend(q))} cy={n1(q)} r={n1(11 * (0.5 + 0.5 * up) + 3 * here)} fill={tint("#FFFFFF", "#FFDF8A", here)} stroke={INK} strokeWidth="5" />
            <text x={n1(bend(q) + 34 + 14 * (1 - up))} y={n1(q + size * 0.35)} fontSize={n1(size * (1 + 0.08 * here))} fill={INK} letterSpacing="0.8" {...LETTERS}>{NAMES[key]?.[0] ?? SPELLED[key]}</text>
          </g>
        );
      })}
      {on > 0 && <g opacity={n2(on)} fill="none"><path d={cars} stroke="#FFD777" strokeWidth="24" opacity="0.4" /><path d={cars} stroke={INK} strokeWidth="19" /><path d={cars} stroke="#FFFFFF" strokeWidth="11" /><path d={cars} stroke="#DD1F26" strokeWidth="2.6" /><circle cx={n1(bend(y))} cy={n1(y)} r="5" fill="#FFD05A" /></g>}
    </svg>
  );
};

/** Round the object: a ring line with six stations; two trains stop at each. */
const STATIONS_ROUND = 6;
const [HOP, STAY] = [48, 24];
export const RailRing: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 24);
  const id = `o${useId().replace(/\W/g, "")}`;
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const [rx, up, down, cy] = [112, Math.min(98, 94 + room - 8), 74, 106];
  const on = (a: number): Spot => [100 + rx * Math.cos(a), cy + (Math.sin(a) < 0 ? up : down) * Math.sin(a)];
  const angle = (i: number) => (i / STATIONS_ROUND) * TAU + 0.26;
  const start = angle(0) - TAU / 2;
  const ring = (from: number, to: number, n: number) => open(range(n + 1).map((i) => on(mix(from, to, i / n))));
  const track = ring(start, start + TAU * Math.max(0.001, soft(t, 4, 62)), 72);
  const now = Math.max(0, t - 50);
  const trains = [0, 3].map((first) => { const i = Math.floor(now / (HOP + STAY)); const own = now - i * (HOP + STAY); return { a: angle(first + i + soft(own, STAY * 0.6, STAY * 0.6 + HOP)), at: first + i, own }; });
  const glowAt = (n: number) => Math.max(0, ...trains.map(({ at, own }) => (at % STATIONS_ROUND === n ? 1 - soft(own, 8, 36) : (at + 1) % STATIONS_ROUND === n ? soft(own, STAY * 0.6 + HOP - 14, STAY + HOP) : 0))) * soft(t, 50, 66);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs><radialGradient id={`${id}lamp`}><stop offset="0" stopColor="#FFE9A8" /><stop offset="0.4" stopColor="#FFCB55" stopOpacity="0.55" /><stop offset="1" stopColor="#FFB53D" stopOpacity="0" /></radialGradient></defs>
      <g fill="none" opacity={n2(soft(t, 2, 14))}><path d={track} stroke="#8FBBFA" strokeWidth="8" opacity="0.35" /><path d={track} stroke={INK} strokeWidth="4.2" /><path d={track} stroke="#4F8FF5" strokeWidth="1.8" /></g>
      {range(STATIONS_ROUND).map((i) => {
        const [x, y] = on(angle(i));
        const late = ((i + 3) % STATIONS_ROUND) * 8;
        const grown = soft(t, 10 + late, 30 + late);
        const g = glowAt(i);
        return <g key={i}>{g > 0.02 && <circle cx={n1(x)} cy={n1(y)} r={n1(15 + 5 * g)} fill={`url(#${id}lamp)`} opacity={n2(g)} />}<circle cx={n2(x)} cy={n2(y)} r={n2(4.6 * grown)} fill={tint("#FFFFFF", "#FFDF8A", g)} stroke={INK} strokeWidth={n2(2.2 * grown)} /></g>;
      })}
      {t > 44 && trains.map(({ a }, i) => <g key={i} fill="none" opacity={n2(soft(t, 44, 62))}><path d={ring(a - 0.3, a, 10)} stroke={INK} strokeWidth="7" /><path d={ring(a - 0.3, a, 10)} stroke={i ? "#FFC53D" : "#FFFFFF"} strokeWidth="4" /><path d={ring(a - 0.26, a - 0.03, 8)} stroke={INK} strokeWidth="1.4" strokeDasharray="1.6 3.4" strokeLinecap="butt" /></g>)}
    </OnObject>
  );
};
