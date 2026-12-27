import { BEGIN, AXLE, BOAT_X, LEAF, LOOP, LOWER, RAISE, VEHICLES, WEIGHT_ARM, angleAt, barrierAt, boatAt, boatSpeed, driveAt, dropsAt, mod, onLeaf, pinAt, project, roadLight, shipLight, sizeAt, soft } from "./drawbridgeMotion";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { during, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * A drawbridge with one leaf, seen from the river. Lamp, barrier, lock pins, leaf: always in this order. The whole bridge
 * stands free on the page with its own piece of river. While it moves, a magnifying glass lies on the pier and looks into
 * the pit: the counterweight sinks as the leaf rises. A sailing boat comes towards us in true depth and passes the bridge
 * plane when the leaf stands.
 */
const GIRDER = "#3E6C94";
const GIRDER_D = "#2B4E6E";
const GIRDER_L = "#7FA6C6";
const CONCRETE = "#B9BDBF";
const CONCRETE_D = "#8D9499";
const ASPHALT = "#4A4F55";
const ROOF = "#2F8F7A";
const IRON = "#46505F";
const STEEL = "#C3CBD6";
const STEEL_D = "#7C8796";
const RED = "#D8343C";
const GREEN = "#2FC46F";
const HAZARD = "#FFC53D";
const DARK_LAMP = "#3A434E";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const hash = (n: number) => { const v = Math.sin(n * 91.7 + 12.3) * 43758.5453; return v - Math.floor(v); };
const poly = (pts: number[][]) => `M${pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L")} Z`;
const path = (pts: number[][]) => `M${pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L")}`;
const DEEP = 10; // width of the bridge in metres
const ROAD_UP = 32; // road over the water
const AXLE_UP = 28;
const AXLE_X = AXLE.x - 70;

/* ------------------------------------------------------------------ the boat: a small hull in real depth */
const RIBS = [[0, 0.3, 6.4, 0], [1, 2.6, 6.1, 1.2], [2.4, 5, 5.7, 3.4], [4.2, 6.7, 5.3, 5.4], [6.4, 7.2, 5, 6.2], [8.8, 6.6, 4.9, 5.4], [11, 5.2, 5, 3.6]]; // metres from the bow, half width and height of the deck, half width at the water
const MAST_AT = 4.4;
const Boat = ({ dist, f }: { dist: number; f: number }) => {
  const k = sizeAt(dist);
  const roll = 3 * Math.sin((f / LOOP) * 2 * Math.PI * 8) * (Math.PI / 180);
  const lift = 0.5 * Math.sin((f / LOOP) * 2 * Math.PI * 11);
  /** x from the middle of the boat, height over the water, metres behind the bow. The mast stands in the middle of `dist`. */
  const at = (x: number, h: number, back: number) => project(BOAT_X + x * Math.cos(roll) + h * Math.sin(roll), h * Math.cos(roll) - x * Math.sin(roll) + lift, dist + back - MAST_AT);
  const w = (v: number) => f2(v * Math.max(0.22, k));
  const deck = (s: number) => RIBS.map(([b, half, h]) => at(half * s, h, b));
  const water = (s: number) => RIBS.map(([b, , , half]) => at(half * s, 0, b));
  const hull = (s: number) => poly([...deck(s), ...water(s).reverse()]);
  const stripe = (s: number, share: number) => path(RIBS.map(([b, half, h, low]) => at((low + (half - low) * share) * s, h * share, b)));
  const box = (half: number, from: number, to: number, low: number, high: number) => ({ top: poly([at(-half, high, from), at(half, high, from), at(half, high, to), at(-half, high, to)]), front: poly([at(-half, high, from), at(half, high, from), at(half + 0.7, low, from - 0.5), at(-half - 0.7, low, from - 0.5)]), side: poly([at(-half, high, from), at(-half, high, to), at(-half - 0.5, low, to), at(-half - 0.7, low, from - 0.5)]) });
  const cabin = box(3.4, 3.5, 7.6, 5, 7.6);
  const well = box(3, 8, 10.4, 5, 5.2);
  const top = at(0, 68, MAST_AT);
  const bow = at(0, 6.4, 0);
  const wave = Math.max(0, boatSpeed(f));
  const foam = 0.7 + 0.12 * Math.sin((f / LOOP) * 2 * Math.PI * 23);
  const [bx, by] = at(0, 0, 0.2);
  return (
    <g>
      {/* mirror image and bow wave */}
      <path d={poly([at(-6, 0, 3), at(6, 0, 3), project(BOAT_X + 4, -9, dist - 4), project(BOAT_X - 4, -9, dist - 4)])} fill="#1F4F68" opacity="0.28" />
      {wave > 0.02 && [-1, 1].map((s) => <g key={s} opacity={f2(wave)}><path d={poly([at(0.4 * s, 0.4, -0.2), at(5.4 * s, 2.4 * foam, 1.6), at(13.5 * s, 0.9, 6), at(13 * s, 0, 8), at(5 * s, 0, 3.6)])} fill={PAPER} stroke="#8CC3DC" strokeWidth={w(0.5)} strokeLinejoin="round" /><path d={path([at(7 * s, 0, 2), at(14 * s, 0, 5.4), at(19 * s, 0, 9)])} fill="none" stroke={PAPER} strokeWidth={w(0.7)} strokeLinecap="round" opacity="0.6" /></g>)}
      <path d={hull(1)} fill="#DCE4EA" {...line} strokeWidth={w(1.3)} /><path d={hull(-1)} fill={PAPER} {...line} strokeWidth={w(1.3)} />
      {[-1, 1].map((s) => <path key={s} d={stripe(s, 0.72)} fill="none" stroke="#1F6FEB" strokeWidth={w(1)} />)}{[-1, 1].map((s) => <path key={s} d={stripe(s, 0.12)} fill="none" stroke="#B3372F" strokeWidth={w(1.1)} />)}
      <path d={poly([...deck(-1), ...deck(1).reverse()])} fill="#D9A86C" {...line} strokeWidth={w(1.2)} /><path d={range(5).map((i) => path([at((i - 2) * 1.1, 6, 1 + Math.abs(i - 2) * 0.5), at((i - 2) * 1.3, 5.4, 3.4)])).join(" ")} stroke="#A97A42" strokeWidth={w(0.3)} />
      {/* cockpit with wheel, nobody aboard */}
      <path d={well.top} fill="#8A5A34" {...line} strokeWidth={w(0.8)} />{(() => { const [x, y] = at(0, 9, 9.6); const r = 2.5 * sizeAt(dist + 5.2); return <g><circle cx={f2(x)} cy={f2(y)} r={f2(r)} fill="none" {...line} strokeWidth={w(0.9)} /><path d={`M${f2(x - r)} ${f2(y)} h${f2(2 * r)} M${f2(x)} ${f2(y - r)} v${f2(2 * r)}`} stroke={INK} strokeWidth={w(0.4)} /></g>; })()}
      {/* railing */}
      {[-1, 1].map((s) => <g key={s}><path d={path(RIBS.map(([b, half, h]) => at(half * s * 0.94, h + 2.7, b + 0.2)))} fill="none" stroke={INK} strokeWidth={w(0.4)} strokeLinejoin="round" /><path d={RIBS.map(([b, half, h]) => path([at(half * s * 0.96, h, b + 0.2), at(half * s * 0.94, h + 2.7, b + 0.2)])).join(" ")} stroke={INK} strokeWidth={w(0.32)} /></g>)}
      {[2, 4].map((i) => { const [x, y] = at(-RIBS[i][1] - 0.4, 2.6 + 0.4 * Math.sin(f * 0.1 + i), RIBS[i][0] + 0.8); const s = sizeAt(dist + RIBS[i][0] - MAST_AT); return <ellipse key={i} cx={f2(x)} cy={f2(y)} rx={f2(0.75 * s)} ry={f2(1.4 * s)} fill="#1F6FEB" {...line} strokeWidth={w(0.5)} />; })}
      {/* cabin */}
      <path d={cabin.side} fill="#C9D3DA" {...line} strokeWidth={w(0.9)} /><path d={cabin.top} fill={PAPER} {...line} strokeWidth={w(0.9)} /><path d={cabin.front} fill="#E8EEF2" {...line} strokeWidth={w(0.9)} /><path d={poly([at(-2.9, 7, 3.4), at(-0.5, 7, 3.4), at(-0.5, 5.7, 3.1), at(-3.2, 5.7, 3.1)])} fill="#274B63" /><path d={poly([at(2.9, 7, 3.4), at(0.5, 7, 3.4), at(0.5, 5.7, 3.1), at(3.2, 5.7, 3.1)])} fill="#274B63" />
      {/* boom with the sail packed in its blue cover, mast, spreaders, stays, rolled fore sail */}
      <path d={path([at(0, 12.2, 9.4), at(0, 12.6, MAST_AT)])} stroke={INK} strokeWidth={w(4)} strokeLinecap="round" /><path d={path([at(0, 12.2, 9.4), at(0, 12.6, MAST_AT)])} stroke="#2A62B8" strokeWidth={w(2.8)} strokeLinecap="round" />
      <path d={[-1, 1].map((s) => `${path([at(6.6 * s, 5.4, 4.8), at(3.8 * s, 28, MAST_AT), at(2.8 * s, 48, MAST_AT), at(0, 66, MAST_AT)])} ${path([at(6.2 * s, 5.4, 4), at(0, 28, MAST_AT)])}`).join(" ") + path([at(0, 5, 11), top])} fill="none" stroke={INK} strokeWidth={w(0.42)} />
      <path d={path([at(0, 7.6, MAST_AT), top])} {...line} strokeWidth={w(2.2)} /><path d={path([at(0, 7.6, MAST_AT), top])} stroke={STEEL} strokeWidth={w(1.1)} strokeLinecap="round" />
      <path d={`${path([at(-3.8, 28, MAST_AT), at(3.8, 28, MAST_AT)])} ${path([at(-2.8, 48, MAST_AT), at(2.8, 48, MAST_AT)])}`} {...line} strokeWidth={w(1)} />
      <path d={path([bow, at(0, 60, 4)])} {...line} strokeWidth={w(1.9)} /><path d={path([at(0, 9, 0.2), at(0, 58, 3.9)])} stroke={PAPER} strokeWidth={w(1)} strokeLinecap="round" strokeDasharray={`${w(2.6)} ${w(0.5)}`} />
      <path d={poly([top, [top[0] + 4.6 * k, top[1] + (1 + 0.5 * Math.sin(f * 0.27)) * k], [top[0] + 0.2 * k, top[1] + 2 * k]])} fill={RED} {...line} strokeWidth={w(0.5)} /><circle cx={f2(at(0, 52, MAST_AT)[0])} cy={f2(at(0, 52, MAST_AT)[1])} r={w(1.3)} fill={HAZARD} {...line} strokeWidth={w(0.5)} />
      <path d={`M${f2(bx - 0.9 * k)} ${f2(by - 3.6 * k)} h${f2(1.8 * k)} l${f2(-0.9 * k)} ${f2(1.8 * k)} Z`} fill={IRON} {...line} strokeWidth={w(0.5)} />
    </g>
  );
};

/* ------------------------------------------------------------------ road traffic; front bumper at x 0, driving to +x */
const wheel = (x: number, r: number, turn: number) => <g key={x} transform={`translate(${x} ${-r})`}><circle r={r} fill="#23262C" stroke={INK} strokeWidth="0.8" /><circle r={r * 0.5} fill={STEEL} stroke={INK} strokeWidth="0.4" /><path d={`M0 ${-r * 0.45} V${r * 0.45}`} stroke={INK} strokeWidth="0.5" transform={`rotate(${f3(turn)})`} /></g>;
const Vehicle = ({ kind, way, brake, nod }: { kind: string; way: number; brake: number; nod: number }) => {
  const turn = (r: number) => (way / r) * 57.3;
  if (kind === "van") return <g><g transform={`rotate(${f3(nod)} -10 -2)`}><path d="M-20 -1.6 V-10 Q-20 -11 -19 -11 H-6.4 Q-5 -11 -4 -9.6 L-2 -6.6 L-0.6 -5.6 Q0 -5.2 0 -4.2 V-1.6 Z" fill="#F3F5F7" {...line} strokeWidth="1.2" /><path d="M-20 -4.6 H-0.2 V-3.2 H-20 Z" fill="#1F6FEB" /><path d="M-7.8 -9.6 H-6 L-3.2 -6 H-7.8 Z M-12.6 -9.6 H-9 V-6 H-12.6 Z" fill="#25303D" stroke={INK} strokeWidth="0.5" /><path d="M-13.4 -10.6 V-1.8 M-8.4 -10.6 V-1.8" stroke="#9FB0BC" strokeWidth="0.5" /><rect x="-20.4" y="-6.6" width="1.2" height="2" fill={tint("#8E1B1F", "#FF4238", brake)} stroke={INK} strokeWidth="0.3" /><circle cx="-0.8" cy="-4.4" r="0.7" fill="#FFF1B8" stroke={INK} strokeWidth="0.3" /></g>{wheel(-16, 2, turn(2))}{wheel(-4, 2, turn(2))}</g>;
  if (kind === "car") return <g><g transform={`rotate(${f3(nod)} -8 -2)`}><path d="M-17 -1.6 V-4.8 Q-16.6 -5.8 -15 -5.8 L-12.6 -8.6 H-6.6 L-3.8 -5.6 Q-0.4 -5.2 0 -3.6 V-1.6 Z" fill="#E2A21A" {...line} strokeWidth="1.1" /><path d="M-12 -7.8 H-9.8 V-5.6 H-13.8 Z M-9 -7.8 H-7 L-5 -5.6 H-9 Z" fill="#25303D" stroke={INK} strokeWidth="0.4" /><rect x="-17.3" y="-4.8" width="1.1" height="1.3" fill={tint("#8E1B1F", "#FF4238", brake)} /></g>{wheel(-13.4, 1.7, turn(1.7))}{wheel(-3.6, 1.7, turn(1.7))}</g>;
  return (
    <g>
      <g transform={`rotate(${f3(nod * 0.7)} -7 -2)`}><path d="M-12.4 -3 V-7 H-6.4 V-6.6 L-0.8 -6 Q0 -5.8 0 -5 V-2.6 H-12.4 Z" fill="#2E8B4A" {...line} strokeWidth="1.1" /><path d="M-12 -7 L-11.4 -12 H-6.8 L-6 -7 Z" fill="#25303D" {...line} strokeWidth="0.9" /><path d="M-12.4 -12.4 H-6" stroke="#2E8B4A" strokeWidth="1.4" strokeLinecap="round" /><path d="M-3.4 -6.4 V-10" stroke={INK} strokeWidth="1" /><rect x="-12.9" y="-5.8" width="0.9" height="1.4" fill={tint("#8E1B1F", "#FF4238", brake)} /></g>
      {wheel(-9.4, 3.3, turn(3.3))}{wheel(-2.2, 2, turn(2))}
    </g>
  );
};

const LONG: Record<string, number> = { van: 20, car: 17, tractor: 13 };
const LampPost = () => <g><path d="M0 0 V-19 Q0 -21 2 -21 H6" fill="none" {...line} strokeWidth="1.8" /><path d="M0 0 V-19 Q0 -21 2 -21 H6" fill="none" stroke={STEEL} strokeWidth="0.8" strokeLinecap="round" /><path d="M4.4 -21.8 H9.4 L8.8 -20 H5 Z" fill={IRON} {...line} strokeWidth="0.7" /></g>;
const RIVER = "M40 106 H164 Q172 107 177 114 L209 146 Q215 160 206 174 Q190 191 150 194 Q100 199 50 194 Q6 190 -8 174 Q-17 160 -11 146 L27 114 Q32 107 40 106 Z";
const CLOUD = "M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z";
const BUSH = "M-9 0 C-15 -2 -14 -11 -7 -11 C-6 -18 6 -18 7 -11 C14 -11 14 -1 8 0 Z";
const [ROAD_FROM, ROAD_TO] = [-7, 205]; // ends of the road
const SEEN = 0.84; // drawing units to picture units
const LAND = range(15).map((i) => { const x = 50 + i * 8.6; return { x, r: 2.4 + hash(i) * 2.8, dark: hash(i + 9) > 0.5 }; });
const RIPPLES = range(120).map((i) => ({ x: (hash(i) - 0.5) * 330, k: 0.12 + 2.3 * hash(i + 200) ** 1.3, long: 5 + 7 * hash(i + 400), phase: hash(i + 600) * 6.28 }));

export const DrawbridgeObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const f = mod(Math.max(0, t), LOOP);
  const deg = angleAt(f);
  const wave = (n: number, shift = 0) => Math.sin((f / LOOP) * 2 * Math.PI * n + shift);
  /** A point of the leaf: d along it, h over the axle line, m metres into the picture. */
  const leaf = (d: number, h: number, m = 0): [number, number] => { const p = onLeaf(deg, d, h); return project(AXLE_X + p.x, AXLE_UP + p.up, m); };
  const cut = soft((f - 84) / 14) * (1 - soft((f - 216) / 14)) + soft((f - 328) / 12) * (1 - soft((f - 440) / 12)); // magnifying glass on the pier
  const light = roadLight(f);
  const ship = shipLight(f);
  const boats = [f, f - LOOP].map((a) => ({ a, dist: boatAt(a) })).filter((b) => b.a > -128 && b.dist > -26).map((b) => ({ ...b, seen: Math.min(soft((b.a + 128) / 24), 1 - soft((-9 - b.dist) / 16)) })); // it fades in on the horizon and out when it has passed us
  const moving = f > RAISE[0] && f < LOWER[1] && deg > 0.01;
  const oilHose = leaf(9, -5);
  const wind = wave(5);
  const quad = (x0: number, x1: number, up: number, m0 = 0, m1 = DEEP) => poly([project(x0 - 70, up, m0), project(x1 - 70, up, m0), project(x1 - 70, up, m1), project(x0 - 70, up, m1)]);

  const cars = VEHICLES.flatMap((v) => driveAt(v, f).map((c) => { const back = c.front - v.dir * LONG[v.key]; return { ...c, kind: v.key, dir: v.dir, id: v.key + c.key, grown: soft((Math.min(c.front, back) + 16) / 12) * soft((214 - Math.max(c.front, back)) / 12) }; })); // they grow at the ends of the road
  const carAt = (far: boolean) => cars.filter((c) => (c.dir < 0) === far && c.grown > 0.02).map((c) => { const [x, y] = project(c.front - 70, ROAD_UP, far ? 6.4 : 2); const s = (far ? 0.9 : 0.97) * c.grown; const puff = c.dir > 0 ? c.motor : 0; return <g key={c.id} transform={`translate(${f2(x)} ${f2(y)}) scale(${(s * c.dir).toFixed(4)} ${s.toFixed(4)})`}><ellipse cx={-LONG[c.kind] / 2} cy="-0.2" rx={LONG[c.kind] / 2} ry="0.9" fill={INK} opacity="0.35" /><Vehicle kind={c.kind} way={c.front * c.dir} brake={c.brake} nod={c.nod} />{puff > 0.05 && [0, 1, 2].map((i) => { const p = mod(f / 23 + i / 3, 1); const x0 = c.kind === "tractor" ? -3.4 : -20.6; const y0 = c.kind === "tractor" ? -10.4 : -2; return <circle key={i} cx={f2(x0 - p * 5)} cy={f2(y0 - p * 4)} r={f2(0.5 + p * 1.5)} fill="#E4E9EE" stroke="#8D97A5" strokeWidth="0.3" opacity={f2((1 - p) * 0.8 * puff)} />; })}</g>; });

  const railing = (at: (d: number, h: number) => [number, number], from: number, to: number, key: string, far = false) => { const n = Math.round((to - from) / 8); const posts = range(n + 1).map((i) => from + ((to - from) * i) / n); const bars = `${posts.map((d) => path([at(d, 4), at(d, 9)])).join(" ")} ${path([at(from, 9), at(to, 9)])}`; const wires = `${path([at(from, 7.4), at(to, 7.4)])} ${path([at(from, 5.8), at(to, 5.8)])}`; return far ? <path key={key} d={bars} fill="none" stroke="#7C8796" strokeWidth="0.6" strokeLinecap="round" /> : <g key={key}><path d={wires} stroke={INK} strokeWidth="0.35" opacity="0.7" /><path d={bars} {...line} strokeWidth="1.25" /><path d={bars} stroke={PAPER} strokeWidth="0.6" strokeLinecap="round" /></g>; };
  const roadAt = (m: number) => (d: number, h: number): [number, number] => project(AXLE_X + d, AXLE_UP + h, m);
  const barrier = (x: number, dir: number, m: number) => { const a = (barrierAt(f) * Math.PI) / 180; const [bx, by] = project(x - 70, ROAD_UP + 5, m); const len = 16 * (m ? 0.86 : 1); const tip = [bx - dir * Math.sin(a) * 2.6, by - Math.cos(a) * len + Math.sin(a) * 4.2]; const part = (p: number) => [bx + (tip[0] - bx) * p, by + (tip[1] - by) * p]; return <g><path d={`M${f2(bx - 1.6)} ${f2(by + 5)} V${f2(by - 1.6)} H${f2(bx + 1.6)} V${f2(by + 5)} Z`} fill={HAZARD} {...line} strokeWidth="1" /><path d={path([[bx, by], tip])} {...line} strokeWidth="2.8" /><path d={path([[bx, by], tip])} stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" />{range(3).map((i) => <path key={i} d={path([part(0.1 + i * 0.32), part(0.25 + i * 0.32)])} stroke={RED} strokeWidth="1.5" />)}<circle cx={f2(tip[0])} cy={f2(tip[1])} r="1.3" fill={tint("#7E2226", "#FF4238", light.red)} stroke={INK} strokeWidth="0.6" /></g>; };
  const roadSignal = (x: number) => <g transform={`translate(${x} 114)`}><path d="M0 0 V-14" {...line} strokeWidth="1.8" /><path d="M-3 -24 H3 V-12.6 H-3 Z" fill={IRON} {...line} strokeWidth="1.2" /><circle cy="-21" r="1.9" fill={tint(DARK_LAMP, "#FF4238", light.red)} stroke={INK} strokeWidth="0.5" /><circle cy="-15.8" r="1.9" fill={tint(DARK_LAMP, HAZARD, light.yellow)} stroke={INK} strokeWidth="0.5" />{light.red > 0 && <circle cy="-21" r="4" fill="#FF4238" opacity={0.25 * light.red} />}<g transform={`rotate(${f3(9 * Math.sin((f - 48) * 0.32) * during(f, 48, 100, 16))} 0 -24)`}><path d="M-2 -24.4 Q-2 -27.6 0 -27.6 Q2 -27.6 2 -24.4 Z" fill={HAZARD} {...line} strokeWidth="0.8" /></g></g>;
  const mass = (x: number, y: number, r: number) => <g transform={`translate(${f2(x)} ${f2(y)})`}><circle r={r} fill={PAPER} stroke={INK} strokeWidth="1.1" /><path d={`M0 0 V${-r} A${r} ${r} 0 0 1 ${r} 0 Z M0 0 V${r} A${r} ${r} 0 0 1 ${-r} 0 Z`} fill={INK} /></g>;

  /* gulls sit on the railing, leave when it starts to move and come back when the road lies still again */
  const gulls = [14, 33, 57, 74].map((d, i) => { const away = soft((f - 104 - i * 3) / 40) * (1 - soft((f - 404 - i * 4) / 40)); const [px, py] = leaf(d, 9); const g = (f / LOOP) * 2 * Math.PI * (2 + (i % 2)) + i * 1.7; const x = px + (104 + 58 * Math.cos(g) - px) * away; const y = py - 1 + (50 + i * 7 + 13 * Math.sin(2 * g) - py) * away; return { x, y, away, flap: Math.sin(f * (0.36 + i * 0.03) + i), dir: 1 + (Math.max(-1, Math.min(1, -Math.sin(g) * 3)) - 1) * Math.min(1, away * 4) }; });
  /** Shadow of the leaf on the water: the higher the leaf, the farther to the right. */
  const shade = (d: number, m: number) => { const p = onLeaf(deg, d, 0); const up = AXLE_UP + p.up; return project(AXLE_X + p.x + up * 0.3, 0, m - 8 - up * 0.05); };

  const girder = <><path d={poly([leaf(-2, 3), leaf(LEAF, 3), leaf(LEAF, -1), leaf(4, -6), leaf(-4, -6)])} fill={GIRDER} {...line} strokeWidth="1.7" /><path d={range(11).map((i) => { const d = 5 + i * 8; return path([leaf(d, 2.4), leaf(d, -5.4 + (d / LEAF) * 5)]); }).join(" ")} stroke={GIRDER_D} strokeWidth="0.9" /><path d={path([leaf(1, 2), leaf(LEAF - 1.4, 2)])} stroke={GIRDER_L} strokeWidth="0.8" strokeLinecap="round" /></>;
  const bearing = <><path d="M46 128 L49 120 H55 L58 128 Z" fill={STEEL_D} {...line} strokeWidth="1.2" /><circle cx={AXLE.x} cy={AXLE.y} r="3.4" fill={STEEL} {...line} strokeWidth="1.4" /><g transform={`rotate(${f3(-deg)} ${AXLE.x} ${AXLE.y})`}><path d={`M${AXLE.x - 2} ${AXLE.y} h4`} stroke={INK} strokeWidth="1" /></g></>;
  /** What the glass shows: pit with tail, counterweight, cylinder and pump. */
  const pit = (
      <g>
            <path d="M23 117 H50 L51 126 H66 V146 H23 Z" fill="#8D6F57" stroke={INK} strokeWidth="1.2" /><path d={range(13).map((i) => `M${23 + i * 3.6} 146 l3 -3`).join(" ")} stroke="#5E4634" strokeWidth="0.8" />
          <Own.g clipPath="url(#drawbridge-pit)">
            <path d="M26 117 H64 V143 H26 Z" fill="#DCE6EC" /><path d="M26 124 H64 M26 131 H64 M26 138 H64" stroke="#B9C8D1" strokeWidth="0.7" /><path d="M33 119 L27 143 H45 L39 119 Z" fill="#FFF3C4" opacity="0.7" /><path d="M33 117 h6 v2 h-6 Z" fill={HAZARD} stroke={INK} strokeWidth="0.6" />
            <path d={`M27.6 119 V143 M30.4 119 V143 ${range(8).map((i) => `M27.6 ${121 + i * 3} h2.8`).join(" ")}`} stroke={IRON} strokeWidth="0.8" />
            <path d="M26 142 H64 V143.4 H26 Z" fill="#7FB4CC" /><path d="M30 142.6 V138.6 H35.6 V142.6 Z" fill="#1F6FEB" {...line} strokeWidth="0.8" /><path d="M35.6 140.2 H38 V124 H26" fill="none" stroke={INK} strokeWidth="1.5" /><path d="M35.6 140.2 H38 V124 H26" fill="none" stroke={STEEL_D} strokeWidth="0.7" />{(() => { const p = mod(f / 46, 1); return <ellipse cx="44" cy={f2(p < 0.4 ? 119 + 23 * (p / 0.4) ** 2 : 142.2)} rx={f2(p < 0.4 ? 0.5 : 0.5 + 5 * (p - 0.4))} ry={f2(p < 0.4 ? 0.8 : 0.4)} fill={p < 0.4 ? "#7FC4E8" : "none"} stroke="#5AA3C8" strokeWidth="0.5" opacity={f2(p < 0.4 ? 1 : 1.6 - 1.6 * p)} />; })()}
            {/* tail and counterweight, one stiff piece with the leaf */}
            <path d={poly([leaf(4, 2.6), leaf(-20, 2.6), leaf(-20, -3), leaf(4, -5.6)])} fill={GIRDER} {...line} strokeWidth="1.2" /><path d={poly([leaf(-22, 2.8), leaf(-3.4, 2.8), leaf(-3.4, -7.2), leaf(-22, -7.2)])} fill="#5B4A44" {...line} strokeWidth="1.8" /><path d={poly([leaf(-21, 1.8), leaf(-4.4, 1.8), leaf(-4.4, -0.4), leaf(-21, -0.4)])} fill="#7D6A62" />{range(4).map((i) => <path key={i} d={poly([leaf(-21.4 + i * 4.6, -7), leaf(-19.4 + i * 4.6, -7), leaf(-17.4 + i * 4.6, -4.4), leaf(-19.4 + i * 4.6, -4.4)])} fill={HAZARD} />)}
          </Own.g>
          <path d="M26 118 V143 H62.6 V127 H51.4" fill="none" stroke={INK} strokeWidth="1.2" />
          {/* hydraulic cylinder: only its length changes */}
          {(() => { const [bx, by] = [58, 141]; const [ex, ey] = oilHose; const long = Math.hypot(ex - bx, ey - by); const u = [(ex - bx) / long, (ey - by) / long]; const mid = [bx + u[0] * 13, by + u[1] * 13]; return <g><path d={`M36 141.6 Q50 ${f2(144 - deg * 0.03)} ${f2(bx + u[0] * 4)} ${f2(by + u[1] * 4)}`} fill="none" stroke={INK} strokeWidth="1.3" /><path d={path([[bx, by], [ex, ey]])} {...line} strokeWidth="2.6" /><path d={path([[bx, by], [ex, ey]])} stroke={PAPER} strokeWidth="1.2" /><path d={path([[bx, by], mid])} {...line} strokeWidth="5" /><path d={path([[bx, by], mid])} stroke={RED} strokeWidth="3" strokeLinecap="round" /><circle cx={bx} cy={by} r="1.4" fill={STEEL} stroke={INK} strokeWidth="0.7" /><circle cx={f2(ex)} cy={f2(ey)} r="1.4" fill={STEEL} stroke={INK} strokeWidth="0.7" /></g>; })()}
          {/* the two centres of mass on one line through the axle */}
          <path d={path([leaf(-WEIGHT_ARM, 0), leaf(40, 0)])} stroke={HAZARD} strokeWidth="1" strokeDasharray="2.4 1.8" />{mass(...leaf(-WEIGHT_ARM, 0), 2.8)}{mass(...leaf(40, 0), 2.2)}
      </g>
  );

  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="drawbridge-river"><path d={RIVER} /></Own.clipPath>
        <Own.clipPath id="drawbridge-lens"><circle r="27" /></Own.clipPath>
        <Own.clipPath id="drawbridge-pit"><path d="M26 117 H50 L51.4 127 H62.6 V143 H26 Z" /></Own.clipPath>
        <Own.linearGradient id="drawbridge-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8CC4DA" /><stop offset="0.3" stopColor="#4F93B1" /><stop offset="1" stopColor="#2F6A88" /></Own.linearGradient>
      </defs>
      {[[30, 22, 0.9], [120, 16, 0.7], [172, 34, 0.86]].map(([x, y, s], i) => <path key={i} d={CLOUD} transform={`translate(${f2(x + 5 * wave(1, i * 1.8))} ${y}) scale(${s})`} fill={PAPER} {...line} strokeWidth={2.4 / s} />)}
      <g transform={`translate(${f2(100 - 98 * SEEN)} ${f2(191 - 203 * SEEN)}) scale(${SEEN})`}>
          {/* far shore: low land, trees, church, wind turbines; then the river that comes towards us */}
          {[[138, 1], [156, 0.8]].map(([x, s], i) => <g key={i} transform={`translate(${x} 100) scale(${s})`}><path d="M0 0 V-22" stroke={INK} strokeWidth="2.2" strokeLinecap="round" /><path d="M0 0 V-22" stroke="#EEF3F6" strokeWidth="1" />{[0, 120, 240].map((g) => <path key={g} d="M0 0 L1.5 -4 L0 -13 L-1 -4 Z" transform={`translate(0 -22) rotate(${f3(g + (f / LOOP) * 720 + i * 40)})`} fill={PAPER} {...line} strokeWidth="0.9" />)}</g>)}
          {LAND.map((b, i) => <circle key={i} stroke={INK} strokeWidth="0.9" cx={f2(b.x)} cy={f2(103 - b.r * 0.6)} r={f2(b.r)} fill={b.dark ? "#4F8F62" : "#6BA873"} />)}
          <path d="M36 108 Q38 102 54 101.4 Q100 97.6 148 101 Q166 101.6 170 108 Z" fill="#A9CB9C" {...line} strokeWidth="1.6" />
          <g transform="translate(116 105)"><path d="M-3 0 V-12 H3 V0 Z M3 0 V-6 H14 V0 Z" fill="#B4684C" stroke={INK} strokeWidth="0.7" /><path d="M-3.8 -12 L0 -25 L3.8 -12 Z M2.6 -6 L4.6 -10 H12.6 L14.8 -6 Z" fill="#4F6B73" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" /><path d="M0 -9.6 v2.6 M6 -4 v2 M9 -4 v2 M12 -4 v2" stroke={INK} strokeWidth="0.9" /></g>
          {[[86, 1, "#D98C5F"], [96, 0.8, "#F0E3C8"], [144, 0.9, "#D98C5F"], [62, 0.9, "#F0E3C8"], [158, 0.8, "#F0E3C8"], [48, 0.8, "#D98C5F"]].map(([x, s, c], i) => <g key={i} transform={`translate(${x} 106) scale(${s})`}><path d="M-4 0 V-4.4 H4 V0 Z" fill={c as string} stroke={INK} strokeWidth="0.6" /><path d="M-5 -4 L-3 -8 H3 L5 -4 Z" fill="#8C3F33" stroke={INK} strokeWidth="0.6" strokeLinejoin="round" /><path d="M-2.2 -2.6 h1.2 M1 -2.6 h1.2" stroke={INK} strokeWidth="1" /></g>)}
          <path d={RIVER} transform="translate(0 9)" fill="#285C78" {...line} strokeWidth="4.6" /><Own.path d={RIVER} fill="url(#drawbridge-water)" {...line} strokeWidth="4" />
          <Own.g clipPath="url(#drawbridge-river)">
          <path d={poly([project(260, 0, 900), project(96, 0, 900), project(98, 0, 60), project(90, 0, 24), project(104, 0, 4), project(260, 0, 0)])} fill="#8DBB6B" stroke="#5E9A49" strokeWidth="0.9" /><path d={poly([project(-300, 0, 900), project(-60, 0, 900), project(-52, 0, 60), project(-56, 0, 10), project(-300, 0, 0)])} fill="#8DBB6B" stroke="#5E9A49" strokeWidth="0.9" />
          {range(22).map((i) => { const [x, y] = project(92 + hash(i) * 8, 0, 10 + i * 5); const s = sizeAt(10 + i * 5) * (5 + 4 * hash(i + 3)); return <path key={i} d={`M${f2(x)} ${f2(y)} q${f2(0.3 * s + 0.3 * wind)} ${f2(-s * 0.7)} ${f2(0.5 * s * hash(i + 7) + 0.6 * wind)} ${f2(-s * 1.4)}`} fill="none" stroke={i % 2 ? "#5B7E35" : "#A9A24E"} strokeWidth="0.8" strokeLinecap="round" />; })}
          {[[8, 70], [8, 140], [52, 70], [52, 140]].map(([X, m], i) => { const s = sizeAt(m); const [x, y] = project(X, 0, m); return <path key={i} d={`M${f2(x)} ${f2(y)} v${f2(-12 * s)}`} stroke={i < 2 ? RED : "#2E8B4A"} strokeWidth={f2(2.2 * s)} />; })}
          {RIPPLES.map((r, i) => { const shift = 3 * wave(6, r.phase); return <path key={i} d={`M${f2(70 + r.x * r.k + shift)} ${f2(106 + 40 * r.k)} h${f2(r.long * r.k)}`} stroke={i % 3 ? "#A9D6E6" : PAPER} strokeWidth={f2(0.5 + 0.5 * r.k)} strokeLinecap="round" opacity={f2(0.36 + 0.22 * wave(9, r.phase))} />; })}
          </Own.g>
          <path d={RIVER} fill="none" {...line} strokeWidth="2.6" />
          {boats.filter((b) => b.dist > 0).map((b) => <g key={b.a === f ? "now" : "next"} opacity={f2(b.seen)}><Boat dist={b.dist} f={b.a} /></g>)}

          {/* bridge house on the far side of the road */}
          <g>
            <path d="M12 114 V80 H36 V114 Z" fill="#EFE7D6" {...line} strokeWidth="2" /><path d="M29 81 H35 V113 H29 Z" fill="#CFC3AA" /><path d="M8.6 66 H39.4 V81 H8.6 Z" fill={PAPER} {...line} strokeWidth="1.8" /><path d="M10.6 68.2 H37.4 V77 H10.6 Z" fill="#FFE39A" stroke={INK} strokeWidth="1" /><path d="M16 68.2 V77 M21.4 68.2 V77 M26.8 68.2 V77 M32.2 68.2 V77" stroke={INK} strokeWidth="1" /><path d="M12.4 77 V74.6 H26 V77 Z" fill={IRON} stroke={INK} strokeWidth="0.5" /><path d="M14 75.8 h2 M18 75.8 h2 M22 75.8 h2" stroke={tint("#6FD3E8", GREEN, ship.moving)} strokeWidth="1" />
            <path d="M5 66.4 L24 44 L43 66.4 Z" fill={ROOF} {...line} strokeWidth="2" /><path d="M24 44 L43 66.4 H31 Z" fill="#23705F" /><path d="M24 45 L18 66 M24 45 L31 66 M12.6 58.4 H36" fill="none" stroke="#1C5A4D" strokeWidth="0.8" /><path d="M24 44 V37" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><circle cx="24" cy="36.4" r="1.2" fill={HAZARD} stroke={INK} strokeWidth="0.6" />
            <circle cx="20.6" cy="90" r="5" fill={PAPER} {...line} strokeWidth="1.3" />{range(12).map((i) => <path key={i} d="M20.6 86 v0.9" stroke={INK} strokeWidth="0.5" transform={`rotate(${i * 30} 20.6 90)`} />)}<path d="M20.6 90 V87.4 M20.6 90 L23.6 91.4" stroke={INK} strokeWidth="0.9" strokeLinecap="round" /><path d="M20.6 90.8 V86.2" stroke={RED} strokeWidth="0.4" transform={`rotate(${f3((f / LOOP) * 360)} 20.6 90)`} /><path d="M17 100 H24 V114 H17 Z" fill="#7A4A2C" {...line} strokeWidth="1.1" />
          </g>

          {/* road on land, far railing, far traffic */}
          <path d={quad(ROAD_FROM, 50, ROAD_UP)} fill={ASPHALT} stroke={INK} strokeWidth="0.8" /><path d={quad(141, ROAD_TO, ROAD_UP)} fill={ASPHALT} stroke={INK} strokeWidth="0.8" />
          {railing(roadAt(DEEP), ROAD_FROM - AXLE.x, -4, "fl", true)}{railing(roadAt(DEEP), 92, ROAD_TO - AXLE.x, "fr", true)}
          {/* the leaf: road on top, dark underside, two girders */}
          <path d={poly([leaf(-2, 4), leaf(LEAF, 4), leaf(LEAF, 4, DEEP), leaf(-2, 4, DEEP)])} fill={ASPHALT} {...line} strokeWidth="0.9" /><path d={range(8).map((i) => path([leaf(4 + i * 11, 4, 5), leaf(9 + i * 11, 4, 5)])).join(" ")} stroke={PAPER} strokeWidth="0.6" />
          {railing((d, h) => leaf(d, h, DEEP), 3, 86, "lf", true)}
          {carAt(true)}
          <path d={poly([leaf(-2, 3, DEEP), leaf(LEAF, 3, DEEP), leaf(LEAF, -1, DEEP), leaf(4, -6, DEEP), leaf(-3, -6, DEEP)])} fill={GIRDER_D} {...line} strokeWidth="1" /><path d={poly([leaf(2, -6), leaf(LEAF, -1), leaf(LEAF, -1, DEEP), leaf(2, -6, DEEP)])} fill="#24425E" {...line} strokeWidth="0.9" /><path d={range(11).map((i) => { const d = 6 + i * 8; const h = -6 + (d / LEAF) * 5; return path([leaf(d, h), leaf(d, h, DEEP)]); }).join(" ")} stroke={GIRDER_L} strokeWidth="0.9" />
          {carAt(false)}

          {/* right pier: inner side, bearing shelf, front */}
          <path d={poly([project(68, 26, 0), project(68, 0, 0), project(68, 0, DEEP), project(68, 26, DEEP)])} fill={CONCRETE_D} {...line} strokeWidth="1.2" />
          <path d="M138 120 H141.4 V114 H201 Q206 114 206 119 L207 148 H138 Z" fill={CONCRETE} {...line} strokeWidth="1.8" /><path d="M186 118 V148 M200 118 V148 M186 126 H205 M186 134 H205 M186 142 H205" stroke={CONCRETE_D} strokeWidth="0.9" /><path d="M141.4 114 H201 Q205.4 114 205.8 117.6 H141.4 Z" fill={IRON} stroke={INK} strokeWidth="0.9" />
          <path d="M138.6 140 H206.4 V147.6 H138.6 Z" fill="#5C7A5E" opacity="0.75" />{range(10).map((i) => <ellipse key={i} cx={f2(141 + i * 6.4 + hash(i) * 3)} cy={f2(141.6 + hash(i + 5) * 4)} rx="0.9" ry="0.6" fill="#2A2F45" />)}
          {/* height scale and lights to the ships */}
          <path d="M143 122 H148 V147 H143 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" />{range(6).map((i) => <path key={i} d={`M${i % 2 ? 145.5 : 143} ${122.4 + i * 4} h2.5 v4 h-2.5 Z`} fill={INK} />)}
          <path d="M153 121.4 H176 V137.6 H153 Z" fill="#20262E" {...line} strokeWidth="1.5" />{[0, 1].flatMap((r) => [0, 1].map((c) => { const on = r ? ship.free : c ? ship.second * ship.first : ship.first; const [x, y] = [159 + c * 11, 125.4 + r * 8.2]; return <g key={`${r}${c}`}>{on > 0 && <circle cx={x} cy={y} r="4.6" fill={r ? GREEN : "#FF4238"} opacity={0.35 * on} />}<circle cx={x} cy={y} r="2.9" fill={tint(DARK_LAMP, r ? GREEN : "#FF4238", on)} stroke={INK} strokeWidth="0.7" />{on > 0 && <circle cx={x - 0.8} cy={y - 0.9} r="0.8" fill={PAPER} opacity={0.8 * on} />}</g>; }))}

          {/* near girder with stiffeners, lamp, railing; lock pins at the tip */}
          <path d={path([leaf(LEAF - 4 - 3 * pinAt(f), 0.6), leaf(LEAF + 3.4 - 3.4 * pinAt(f), 0.6)])} {...line} strokeWidth="2.6" /><path d={path([leaf(LEAF - 4 - 3 * pinAt(f), 0.6), leaf(LEAF + 3.2 - 3.4 * pinAt(f), 0.6)])} stroke={HAZARD} strokeWidth="1.3" strokeLinecap="round" />
          {girder}
          <path d={path([leaf(-2, 3.6), leaf(LEAF, 3.6)])} stroke={INK} strokeWidth="1.8" /><path d={path([leaf(-2, 3.7), leaf(LEAF, 3.7)])} stroke={ASPHALT} strokeWidth="0.9" />
          {(() => { const [x, y] = leaf(44, 4); return <g transform={`translate(${f2(x)} ${f2(y)}) rotate(${f3(-deg)})`}><LampPost /></g>; })()}{railing((d, h) => leaf(d, h), 3, 86, "ln")}
          {dropsAt(f).map((r, i) => <path key={i} d={path([leaf(r.d, 4.9), leaf(r.d + 1 + r.v * 1.3, 4.9)])} stroke="#BFE6F7" strokeWidth="1.3" strokeLinecap="round" />)}
          {moving && deg > 8 && range(4).map((i) => { const p = mod(f / 26 + i * 0.27, 1); const [x, y] = leaf(LEAF - i * 9, -1); return <circle key={i} cx={f2(x)} cy={f2(y + p * p * 26)} r="0.6" fill="#BFE6F7" opacity={f2(swell(p) * soft((deg - 8) / 14))} />; })}

          {/* left abutment and pier with the pit */}
          <path d="M-3 114 H49 L50.4 121 H46 V127 H70 V148 H-9 L-8 119 Q-8 114 -3 114 Z" fill={CONCRETE} {...line} strokeWidth="1.8" /><path d="M8 118 V148 M-7 126 H22 M-7 134 H22 M-7 142 H22 M22 118 V148" stroke={CONCRETE_D} strokeWidth="0.9" /><path d="M-8.4 140 H69.4 V147.6 H-8.4 Z" fill="#5C7A5E" opacity="0.75" />{range(12).map((i) => <ellipse key={i} cx={f2(-5 + i * 6.1 + hash(i + 50) * 3)} cy={f2(141.6 + hash(i + 55) * 4)} rx="0.9" ry="0.6" fill="#2A2F45" />)}
          <path d="M-3 114 H48.6 V117.2 H-7.8 Q-7.6 114 -3 114 Z" fill={IRON} stroke={INK} strokeWidth="0.9" /><path d={range(3).map((i) => `M${48.4} ${114.3 + i * 1.1} h${f2(1.8)}`).join(" ")} stroke={STEEL} strokeWidth="0.6" />
          {bearing}

          {/* near side of the road on land: railing, lamps, signals, barriers, wind bag */}
          {railing(roadAt(0), ROAD_FROM - AXLE.x, -18, "nl")}{railing(roadAt(0), 104, ROAD_TO - AXLE.x, "nr")}
          <g transform="translate(1 114)"><LampPost /></g><g transform="translate(182 114)"><LampPost /></g>
          {roadSignal(35)}{roadSignal(157)}{barrier(41, 1, 0)}{barrier(150, -1, 0)}
          <path d="M191 114 V78" stroke={INK} strokeWidth="1.5" /><g transform={`translate(191 79) rotate(${f3(18 + 6 * wind)})`}>{range(4).map((i) => <path key={i} d={`M${i * 4} ${-2.2 + i * 0.3} L${i * 4 + 4} ${-1.9 + i * 0.3} V${1.9 - i * 0.3} L${i * 4} ${2.2 - i * 0.3} Z`} fill={i % 2 ? PAPER : RED} {...line} strokeWidth="0.8" />)}</g>

          {/* dust when the tip touches down */}
          {f > 420 && f < 452 && range(5).map((i) => { const p = (f - 420) / 32; return <circle key={i} cx={f2(138 - 4 + i * 2 + (i - 2) * p * 5)} cy={f2(121 + p * 4)} r={f2(0.5 + p * 1.8)} fill="#E6DFD0" opacity={f2(0.7 * swell(p))} />; })}

          {/* bushes at both ends of the bridge */}
          {[[-3, 149, 0.8], [203, 149, 0.8]].map(([x, y, s]) => <path key={x} d={BUSH} fill="#5FA96B" {...line} strokeWidth={2 / s} transform={`translate(${x} ${y}) scale(${s})`} />)}
          {/* water in front: mirror of piers and leaf, shadow, laps */}
          <Own.g clipPath="url(#drawbridge-river)">
          <path d={`M-60 147 H70 ${range(6).map((i) => `L${f2(70 - (i % 2) * 5 + 1.5 * wave(9, i))} ${150 + i * 4}`).join(" ")} H-60 Z M138 147 H270 V171 ${range(6).map((i) => `L${f2(138 + (i % 2) * 5 + 1.5 * wave(9, i + 2))} ${170 - i * 4}`).join(" ")} Z`} fill="#2A5A73" opacity="0.4" />
          <path d={poly([shade(0, 0), shade(LEAF, 0), shade(LEAF, DEEP), shade(0, DEEP)])} fill="#123446" opacity="0.2" />
          {deg < 3 ? range(3).map((i) => <path key={i} d={`M${f2(66 + 3 * wave(9, i + 8))} ${f2(175.6 + i * 3.2)} ${range(6).map(() => "q3 1.2 6 0 t6 0").join(" ")}`} fill="none" stroke={GIRDER_D} strokeWidth="1.5" strokeLinecap="round" opacity="0.35" />) : (() => { const [s, c] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)]; const rows = range(12).map((i) => { const y = Math.min(174 + i * 3.6, 174 + LEAF * s); const d = (y - 174) / s; const wide = Math.min(20, (7 - d * 0.05) / s) / 2; return { y, x: AXLE.x + d * c + (i % 2 ? 1.6 : -1.6) + 1.4 * wave(9, i), wide }; }); return <path d={poly([...rows.map((r) => [r.x - r.wide, r.y]), ...rows.map((r) => [r.x + r.wide, r.y]).reverse()])} fill={GIRDER_D} opacity={f2(0.3 * soft((deg - 3) / 6))} />; })()}
          <path d={[0, 1, 2].map((i) => `M${f2(-58 + i * 44 + 2 * wave(7, i))} ${f2(148 + 0.5 * wave(9, i))} q6 1.6 12 0 t12 0 t12 0`).join(" ") + [0, 1].map((i) => `M${f2(140 + i * 40 + 2 * wave(7, i + 3))} ${f2(148 + 0.5 * wave(9, i + 1))} q6 1.6 12 0 t12 0`).join(" ")} fill="none" stroke="#D5EDF6" strokeWidth="1" strokeLinecap="round" />
          </Own.g>
          {(() => { const p = (f - 302) / 34; return p > 0 && p < 1 ? <g fill="none" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" opacity={f2(Math.sin(p * Math.PI) * 0.9)}><path d={`M${f2(71 + p * 4)} ${f2(146 - 4 * Math.sin(p * Math.PI))} q-3 -3 -6 0 q-3 3 -7 0`} /><path d={`M${f2(137 - p * 4)} ${f2(146 - 4 * Math.sin(p * Math.PI))} q3 -3 6 0 q3 3 7 0`} /></g> : null; })()}

          {/* piles with white and red heads, dolphin, reeds */}
          {[[-52, -13], [-44, -20], [92, -13], [88, -21]].map(([X, m], i) => { const s = sizeAt(m); const [x, y] = project(X, 0, m); return <g key={i} transform={`translate(${f2(x)} ${f2(y)}) scale(${f4(s)})`}><path d="M-3 0 V-17 H3 V0 Z" fill="#8A6242" {...line} strokeWidth="1.2" /><path d="M-3 -17 V-20 Q0 -21.6 3 -20 V-17 Z" fill={RED} {...line} strokeWidth="1" /><path d="M-3 -17 H3 V-14 H-3 Z" fill={PAPER} {...line} strokeWidth="1" /><path d="M-1.4 -13 V-1 M1 -12 V-3" stroke="#5E3F28" strokeWidth="0.6" /><path d="M-4 0.4 q2 -1.4 4 0 t4 0" fill="none" stroke="#D5EDF6" strokeWidth="1" strokeLinecap="round" /></g>; })}
          {/* moored rowing boat, duck with her young */}
          <g transform={`translate(${f2(34 + 1.2 * wave(3))} ${f2(172 + 0.5 * wave(8))}) rotate(${f3(1.6 * wave(8, 1))})`}><path d="M-17 -5 Q-26 -13 -33 -19" fill="none" stroke={INK} strokeWidth="0.9" /><ellipse cy="1.4" rx="17" ry="2" fill="#1F4F68" opacity="0.4" /><path d="M-18 -6 Q0 -1.6 18 -6.6 Q16 2 9 2.4 H-10 Q-16 2 -18 -6 Z" fill="#C98D55" {...line} strokeWidth="1.4" /><path d="M-18 -6 Q0 -9.4 18 -6.6 Q0 -1.6 -18 -6 Z" fill="#7E5029" {...line} strokeWidth="1.1" /><path d="M-5 -7.4 L-4 -4.4 M6 -7.6 L6.6 -4.6" stroke="#E0B27C" strokeWidth="2.4" /><path d="M-9 -7.6 L15 -10" stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><path d="M-9 -7.6 L15 -10" stroke="#E8C48F" strokeWidth="0.8" strokeLinecap="round" /><path d="M-14 -1.4 Q0 1.6 14 -1.8" fill="none" stroke="#9A6432" strokeWidth="0.8" /></g>
          {[0, 9, 15, 21].map((back, i) => { const x = 158 + 5 * wave(2, -back * 0.06) + back; const y = 176 + 0.5 * wave(13, i); const s = i ? 0.5 : 1; return <g key={i} transform={`translate(${f2(x)} ${f2(y)}) scale(${-s} ${s})`}><path d="M-9 0.8 q9 2 18 0" fill="none" stroke="#D5EDF6" strokeWidth="0.9" /><path d="M-6.4 -2.6 Q-4 -4.6 0 -4 Q1.6 -4.4 1.8 -7 Q2 -9.6 4.4 -9.4 Q6.6 -9 6 -6.4 Q5.6 -5 5.4 -3.4 Q5 0.4 0 0.6 Q-5 0.6 -6.4 -2.6 Z" fill={i ? "#F0D36A" : "#9A7552"} {...line} strokeWidth={i ? 1.5 : 1} /><path d="M6 -7.8 l3 0.6 l-3 0.8 Z" fill="#E58A2B" stroke={INK} strokeWidth="0.6" />{!i && <path d="M-4 -2 Q-1 -4 2 -2.2 Q-0.6 0 -4 -2 Z" fill="#7A5638" />}<circle cx="4.6" cy="-7.8" r="0.55" fill={INK} /></g>; })}
          {boats.filter((b) => b.dist <= 0).map((b) => <g key="now" opacity={f2(b.seen)}><Boat dist={b.dist} f={b.a} /></g>)}
          {range(26).map((i) => { const x = i < 13 ? -3 + i * 2.1 : 182 + (i - 13) * 1.9; const y = (i < 13 ? 178 + i * 0.9 : 190 - (i - 13) * 1.1) - 2 * hash(i); const s = 20 + 14 * hash(i + 4); const lean = 3 * wave(5, i * 0.4) + (hash(i + 8) - 0.4) * 10; return <g key={i}><path d={`M${f2(x)} ${f2(y)} q${f2(lean * 0.2)} ${f2(-s * 0.6)} ${f2(lean)} ${f2(-s)}`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /><path d={`M${f2(x)} ${f2(y)} q${f2(lean * 0.2)} ${f2(-s * 0.6)} ${f2(lean)} ${f2(-s)}`} fill="none" stroke={i % 3 ? "#6E9A3C" : "#9DB54A"} strokeWidth="1.3" strokeLinecap="round" />{i % 3 === 0 && <ellipse cx={f2(x + lean)} cy={f2(y - s - 2)} rx="1.4" ry="4" fill="#7A4A2C" stroke={INK} strokeWidth="0.7" transform={`rotate(${f3(lean * 2)} ${f3(x + lean)} ${f3(y - s)})`} />}</g>; })}

          {/* gulls */}
          {gulls.map((g, i) => <g key={i} transform={`translate(${f2(g.x)} ${f2(g.y)}) scale(${f4(g.dir)} 1)`}>{g.away < 0.1 && <g opacity={1 - soft(g.away / 0.1)}><path d="M-3 -1.4 Q-0.6 -4 1.4 -3.4 Q1.4 -5 2.8 -4.8 L4 -4.2 L2.8 -3.8 Q2.8 -1 0 -0.6 Z" fill={PAPER} {...line} strokeWidth="0.8" /><path d="M-3.4 -1.6 L0 -2.4" stroke="#7C8796" strokeWidth="1" /></g>}{g.away > 0 && <g opacity={soft(g.away / 0.05)}><path d={`M0 0 Q-3 ${f2(-3 - 3 * g.flap)} -7 ${f2(-1 - 4 * g.flap)} Q-3.4 ${f2(-0.6 - 2 * g.flap)} 0 1.6 Q3.4 ${f2(-0.6 - 2 * g.flap)} 7 ${f2(-1 - 4 * g.flap)} Q3 ${f2(-3 - 3 * g.flap)} 0 0 Z`} fill={PAPER} {...line} strokeWidth="0.8" /><path d="M-1.6 0.4 Q0 -1 3 0.4 L4 0.8 L2.8 1.4 Q0 2.4 -1.6 1 Z" fill={PAPER} stroke={INK} strokeWidth="0.7" /></g>}</g>)}
      </g>
      {/* magnifying glass: the pit twice as large */}
      {cut > 0.01 && <g transform={`translate(46 153) scale(${f4(cut)})`}>
        <path d="M-19 19 L-33 33" {...line} strokeWidth="9" /><path d="M-22 22 L-33 33" stroke="#C98D55" strokeWidth="4.6" strokeLinecap="round" />
        <circle r="27" fill="#DDE9F1" /><Own.g clipPath="url(#drawbridge-lens)"><g transform="scale(1.62) translate(-45.5 -131)"><path d="M10 114 H49 L50.4 121 H46 V127 H70 V152 H10 Z" fill={CONCRETE} {...line} strokeWidth="1.8" />{girder}{pit}<path d="M10 113 H48.6 V117.2 H10 Z" fill={IRON} stroke={INK} strokeWidth="0.9" />{bearing}</g><path d="M-20 -10 Q-15 -20 -5 -22.6" fill="none" stroke={PAPER} strokeWidth="2.8" strokeLinecap="round" opacity="0.6" /></Own.g>
        <circle r="27" fill="none" {...line} strokeWidth="5.4" /><circle r="27" fill="none" stroke={HAZARD} strokeWidth="2.2" />
      </g>}
    </g>
  );
};
