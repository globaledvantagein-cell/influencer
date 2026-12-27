import { soft } from "./calm";
import { Magnifier } from "./Magnifier";
import { AXLE_A, AXLE_B, type GearAt, PLANETS, START, SUN_Z, angleOf, gearsAt, moonAt, yearAt } from "./orreryMotion";
import { type Draw, INK, PAPER, reach } from "./objectStyle";
import { Own, OwnIds } from "./ownIds";

/**
 * A brass planet model on its table: a falling weight turns it, gears with counted teeth under glass give every arm its
 * true speed. It stands on a round blue table and nothing else. A magnifying glass glides over the wheels, then follows
 * earth and moon; at the end we look straight down on the table, where a thread between Venus and earth and the bead in
 * its middle draw a flower with five petals in eight years. Everything is projected from space (orreryMotion.ts).
 */
const BRASS = "#D6A544";
const BRASS_D = "#8F6A22";
const BRASS_L = "#F6DC96";
const FLOWER = 213;
const NIGHT = "#17213F";
const TABLE = 92; // radius of the table: Mars (85) stays over it
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const TAU = Math.PI * 2;
const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const f = (v: number) => v.toFixed(2);
type P3 = [number, number, number];

/** One look at the model: tilt in radians, the point of space `look` lands on the picture point `mid`. */
type View = { tilt: number; zoom: number; look: P3; mid: [number, number]; top: number };

export const OrreryObject: Draw = ({ t }) => {
  const e = angleOf("earth", yearAt(Math.min(t, 286))); // the glass does not chase the earth when time speeds up
  const dive = reach(t, [138, 172, 210, 236], [0, 1, 1, 0]); // leans over to look into the drum
  const top = reach(t, [292, 334], [0, 1]);
  const tilt = ((25 + dive * 9 + top * 65) * Math.PI) / 180;
  const [S, C] = [Math.sin(tilt), Math.cos(tilt)];
  const zoom = Math.min(0.98, 91 / (57 * C + TABLE * S)); // sun, planets and table always fit
  const mid: [number, number] = [100, 100];
  const look: P3 = [0, 0, 10];
  const spot = (x: number, y: number, z: number): [number, number] => [100 + x * zoom, 100 + (y * S - (z - look[2]) * C) * zoom];
  // --- the magnifying glass: in from the right, over the left and the right wheels, up to earth and moon, away
  const shown = reach(t, [142, 168, 274, 294], [0, 1, 1, 0]);
  const toEarth = reach(t, [212, 238], [0, 1]);
  const wheel = reach(t, [170, 208], [-13, 13]);
  const p: P3 = [Math.cos(e) * 56 * toEarth + wheel * (1 - toEarth), Math.sin(e) * 56 * toEarth + 9 * (1 - toEarth), 10 + 50 * toEarth];
  const [px, py] = spot(...p);
  const [lx, ly] = [Math.min(148, Math.max(52, px)), Math.min(150, Math.max(54, py))];
  return (
    <g opacity={soft(t, 0, 14)}>
      <Model t={t} tilt={tilt} zoom={zoom} look={look} mid={mid} top={top} />
      <Magnifier id="orrery-lens" x={lx} y={ly} r={42} shown={shown} handle={48 + toEarth * 52} fill="#3A4A80"><OwnIds><Model t={t} tilt={tilt} zoom={zoom * (2 + toEarth * 1.05)} look={p} mid={[lx, ly]} top={top} /></OwnIds></Magnifier>
    </g>
  );
};

const Model = ({ t, tilt, zoom, look, mid, top }: View & { t: number }) => {
  const year = yearAt(t);
  const lamp = soft(t, 2, 43);
  const earthAngle = angleOf("earth", year);
  const S = Math.sin(tilt);
  const C = Math.cos(tilt);
  const flat = (x: number, y: number, z: number) => [x, y * S - z * C];
  const [ox, oy] = flat(...look);
  const at = (x: number, y: number, z: number): [number, number] => { const [u, v] = flat(x, y, z); return [mid[0] + (u - ox) * zoom, mid[1] + (v - oy) * zoom]; };
  const pt = (x: number, y: number, z: number) => { const [u, v] = at(x, y, z); return `${f(u)} ${f(v)}`; };
  const disc = (x: number, y: number, z: number, r: number) => { const [u, v] = at(x, y, z); return { cx: f(u), cy: f(v), rx: f(r * zoom), ry: f(r * zoom * S) }; };
  const w = (v: number) => v * (0.62 + 0.38 * zoom); // line width grows less than the picture
  const tube = (r: number, z0: number, z1: number, fill: string, key?: string) => { const [x, a] = at(0, 0, z1); const [, b] = at(0, 0, z0); const q = r * zoom; return <g key={key} {...line} strokeWidth={w(1.2)}><path d={`M${f(x - q)} ${f(a)} V${f(b)} A${f(q)} ${f(q * S)} 0 0 0 ${f(x + q)} ${f(b)} V${f(a)} Z`} fill={fill} /><ellipse cx={f(x)} cy={f(a)} rx={f(q)} ry={f(q * S)} fill={BRASS_L} /></g>; };

  /** A ball lit from the sun side only; `lx, ly` = direction to the sun in the plane of the orbits. */
  const Ball = ({ x, y, z, r, day, dark, children }: { x: number; y: number; z: number; r: number; day: string; dark: string; children?: React.ReactNode }) => {
    const [u, v] = at(x, y, z);
    const len = Math.hypot(x, y) || 1;
    const lx = -x / len;
    const ly = -y / len;
    const q = r * zoom;
    const face = ly * C; // light that falls on the side we see: 1 = full, -1 = new
    const turn = (Math.atan2(ly * S, lx) * 180) / Math.PI;
    return <g transform={`translate(${f(u)} ${f(v)})`}><circle r={f(q)} fill={day} />{children}<g transform={`rotate(${f(turn)})`}><path d={`M0 ${f(-q)} A${f(q)} ${f(q)} 0 0 0 0 ${f(q)} A${f(Math.abs(face) * q)} ${f(q)} 0 0 ${face > 0 ? 1 : 0} 0 ${f(-q)} Z`} fill={dark} opacity="0.93" /></g><circle r={f(q)} fill="none" {...line} strokeWidth={w(1.4)} /></g>;
  };

  // --- wheels under glass
  const gearPath = (g: GearAt) => {
    const p = (a: number, r: number) => pt(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r, g.z);
    const s = TAU / g.n;
    const h = Math.min(1.5, (g.r / g.n) * 5.2);
    const rim = range(g.n).map((i) => { const a = g.turn + i * s; return `${i ? "L" : "M"}${p(a - s * 0.3, g.r - h / 2)} L${p(a - s * 0.14, g.r + h / 2)} L${p(a + s * 0.14, g.r + h / 2)} L${p(a + s * 0.3, g.r - h / 2)}`; }).join(" ");
    const holes = g.r < 6.5 ? "" : range(g.spokes).map((i) => { const a = g.turn + (i / g.spokes) * TAU; const e = TAU / g.spokes; const out = g.r * 0.76; const mid = g.r * 0.3; return `M${range(6).map((j) => p(a + e * (0.09 + 0.82 * (j / 5)), out)).join(" L")} L${p(a + e * 0.74, mid)} L${p(a + e * 0.26, mid)} Z`; }).join(" ");
    return `${rim} Z ${holes}`;
  };
  const gearsShown = top < 0.98;
  const wheels = gearsAt(year);
  const steel = ["b34", "mercury", "a42"];

  const arms = PLANETS.map((p) => { const a = angleOf(p.key, year); return { ...p, a, x: Math.cos(a) * p.orbit, y: Math.sin(a) * p.orbit, before: angleOf(p.key, yearAt(t - 1.1)) }; });
  const [mercury, venus, earth] = arms;
  const moonTurn = moonAt(year);
  const moon = { x: earth.x + Math.cos(moonTurn) * 9.6, y: earth.y + Math.sin(moonTurn) * 9.6 };
  const meet = soft(Math.cos(venus.a - earth.a), 0.94, 1); // Venus overtakes the earth
  const swift = soft(t, 288, 322); // the years fly past: the quick little moon steps back
  const orbit = (r: number, z: number) => disc(0, 0, z, r);
  const drop = Math.min(33, year * 4 * 1.02);

  const drawArm = (p: (typeof arms)[number]) => {

    const ux = Math.cos(p.a);
    const uy = Math.sin(p.a);
    const rod = `M${pt(-ux * 7, -uy * 7, p.arm)} L${pt(p.x, p.y, p.arm)} L${pt(p.x, p.y, SUN_Z - p.r)}`;
    const smear = Math.abs(p.a - p.before);
    const n = 8;
    const trail = smear > 0.1 ? `M${range(n + 1).map((i) => { const a = p.a - (p.a - p.before) * (i / n); return pt(Math.cos(a) * p.orbit, Math.sin(a) * p.orbit, SUN_Z); }).join(" L")}` : "";
    const day = { mercury: "#C9CDD6", venus: "#FFE9B8", earth: "#3D8BF2", mars: "#E0683C" }[p.key]!;
    return (
      <g key={p.key} opacity={p.key === "mercury" ? 1 - 0.7 * swift : 1}>
        <circle cx={at(-ux * 7, -uy * 7, p.arm)[0]} cy={at(-ux * 7, -uy * 7, p.arm)[1]} r={1.9 * zoom} fill={BRASS} {...line} strokeWidth={w(1.1)} />
        <path d={rod} fill="none" {...line} strokeWidth={w(3.5)} /><path d={rod} fill="none" stroke={BRASS} strokeWidth={w(1.7)} strokeLinejoin="round" strokeLinecap="round" />
        {trail && <path d={trail} fill="none" stroke={day} strokeWidth={p.r * 1.6 * zoom} strokeLinecap="round" opacity={f(0.38 * soft(smear, 0.1, 0.3))} />}
        {p.key === "earth" && moon.y < earth.y && moonDrawn}
        <Ball x={p.x} y={p.y} z={SUN_Z} r={p.r} day={day} dark="#141B33">
          {p.key === "earth" && <g transform={`scale(${(p.r * zoom).toFixed(4)}) rotate(23)`}>{(() => { const go = ((t * 0.016) % 1) * 2.6; return <><Own.clipPath id="orrery-earth"><circle r="0.98" /></Own.clipPath><Own.g clipPath="url(#orrery-earth)" fill="#FFF3D6" stroke="#FFF3D6" strokeWidth="0.14" strokeLinejoin="round">{[-2.6, 0].map((k) => <g key={k} transform={`translate(${f(k + go)} 0)`}><path d="M-0.6 -0.7 L0 -0.8 L0.25 -0.45 L0 -0.2 L0.05 0.1 L0.3 0.25 L0.1 0.75 L-0.1 0.8 L-0.15 0.3 L-0.4 0 Z" /><path d="M0.75 -0.75 L1.5 -0.8 L1.75 -0.3 L1.35 -0.1 L1.2 0.2 L1 -0.15 L0.85 0 L1.05 0.5 L0.85 0.6 L0.65 0 Z" /></g>)}<path d="M-1 -0.86 Q0 -0.72 1 -0.86 V-1 H-1 Z M-1 0.88 Q0 0.78 1 0.88 V1 H-1 Z" fill={PAPER} /></Own.g></>; })()}</g>}
          {p.key === "venus" && <path d={`M${f(-p.r * zoom * 0.8)} ${f(-p.r * zoom * 0.2)} q${f(p.r * zoom * 0.8)} ${f(p.r * zoom * 0.34)} ${f(p.r * zoom * 1.6)} 0`} fill="none" stroke="#E7BE74" strokeWidth={w(1.2)} />}
          {p.key === "mars" && <ellipse cy={f(-p.r * zoom * 0.82)} rx={f(p.r * zoom * 0.4)} ry={f(p.r * zoom * 0.16)} fill={PAPER} />}
          {p.key === "mercury" && <circle cx={f(p.r * zoom * 0.2)} cy={f(p.r * zoom * 0.2)} r={f(p.r * zoom * 0.22)} fill="#9AA0AE" />}
        </Ball>
        {p.key === "earth" && moon.y >= earth.y && moonDrawn}
      </g>
    );
  };
  const moonArm = `M${pt(earth.x, earth.y, SUN_Z - 11)} L${pt(moon.x, moon.y, SUN_Z - 11)} L${pt(moon.x, moon.y, SUN_Z - 2)}`;
  const moonPace = Math.abs(moonAt(yearAt(t)) - moonAt(yearAt(t - 1)));
  const moonDrawn = swift < 1 && <g opacity={1 - swift}>{moonPace > 0.2 && <ellipse {...disc(earth.x, earth.y, SUN_Z, 9.6)} fill="none" stroke="#F4EFDC" strokeWidth={2.4 * zoom} opacity={f(0.28 * soft(moonPace, 0.2, 0.8))} />}<path d={moonArm} fill="none" {...line} strokeWidth={w(1.9)} /><path d={moonArm} fill="none" stroke={BRASS_L} strokeWidth={w(0.8)} strokeLinejoin="round" /><Ball x={moon.x} y={moon.y} z={SUN_Z} r={2} day="#FFF8E4" dark="#141B33" /></g>;

  // --- the thread between Venus and earth, drawn 213 times in eight years: an odd number, so that no two threads fall together
  const threads = top > 0.84 ? range(Math.min(FLOWER, Math.floor((year * FLOWER) / 8) + 1)).map((i) => { const a = angleOf("venus", (i * 8) / FLOWER); const b = angleOf("earth", (i * 8) / FLOWER); return `M${pt(Math.cos(a) * 40, Math.sin(a) * 40, SUN_Z)} L${pt(Math.cos(b) * 56, Math.sin(b) * 56, SUN_Z)}`; }) : [];
  // a bead in the middle of the thread draws the flower: 13 turns of Venus against 8 of the earth leave 5 petals
  const petals = top > 0.84 ? `M${range(Math.min(480, Math.floor(year * 60)) + 2).map((i) => { const y = Math.min(year, i / 60); const a = angleOf("venus", y); const b = angleOf("earth", y); return pt(Math.cos(a) * 20 + Math.cos(b) * 28, Math.sin(a) * 20 + Math.sin(b) * 28, SUN_Z); }).join(" L")}` : "";
  const behind = arms.filter((p) => p.y < 0).sort((p, q) => p.y - q.y);
  const front = arms.filter((p) => p.y >= 0).sort((p, q) => p.y - q.y);
  const [sx, sy] = at(0, 0, SUN_Z);
  const [tx, ty] = at(0, 0, -40);
  const glass = (z: number, r: number) => disc(0, 0, z, r);
  const drumBand = (r: number, z0: number, z1: number, fill: string, opacity = 1) => { const [x, a] = at(0, 0, z1); const [, b] = at(0, 0, z0); const q = r * zoom; return <path d={`M${f(x - q)} ${f(a)} V${f(b)} A${f(q)} ${f(q * S)} 0 0 0 ${f(x + q)} ${f(b)} V${f(a)} A${f(q)} ${f(q * S)} 0 0 1 ${f(x - q)} ${f(a)} Z`} fill={fill} opacity={opacity} {...line} strokeWidth={w(1.8)} />; };
  const crank = year * 4 * TAU;
  return (
    <g>
      <defs>
        <Own.radialGradient id="orrery-lamp"><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.95" /><stop offset="0.3" stopColor="#FFC95C" stopOpacity="0.42" /><stop offset="1" stopColor="#FFB13C" stopOpacity="0" /></Own.radialGradient>
        <Own.radialGradient id="orrery-table"><stop offset="0" stopColor="#5A5A86" /><stop offset="0.45" stopColor="#34406F" /><stop offset="1" stopColor="#1E2A50" /></Own.radialGradient>
        <Own.radialGradient id="orrery-sun" cx="0.38" cy="0.32"><stop offset="0" stopColor="#FFFDF0" /><stop offset="0.35" stopColor="#FFE07A" /><stop offset="1" stopColor="#EFA31F" /></Own.radialGradient>
      </defs>
      <g>
        {/* the lamp's light in the air, behind everything */}
        <Own.circle cx={f(sx)} cy={f(sy)} r={f((60 + Math.sin(t * 0.05) * 1.5) * zoom ** 0.6)} fill="url(#orrery-lamp)" opacity={f(lamp * (0.8 - top * 0.5))} />
        {/* round table: wooden edge, blue cloth, brass ring */}
        <path d={(() => { const [x, a] = at(0, 0, -40); const [, b] = at(0, 0, -47); const q = TABLE * zoom; return `M${f(x - q)} ${f(a)} V${f(b)} A${f(q)} ${f(q * S)} 0 0 0 ${f(x + q)} ${f(b)} V${f(a)} Z`; })()} fill="#7A4A2C" {...line} strokeWidth={w(3.6)} /><ellipse {...disc(0, 0, -43.2, TABLE)} fill="none" stroke="#B0713F" strokeWidth={w(1.4)} />
        <Own.ellipse {...disc(0, 0, -40, TABLE)} fill="url(#orrery-table)" {...line} strokeWidth={w(3)} /><ellipse {...disc(0, 0, -40, TABLE - 4)} fill="none" stroke={BRASS} strokeWidth={w(1.6)} /><ellipse {...disc(0, 0, -40, TABLE - 6.4)} fill="none" stroke={BRASS_D} strokeWidth={w(0.7)} />
        <Own.ellipse cx={f(tx)} cy={f(ty)} rx={f(84 * zoom)} ry={f(84 * zoom * S)} fill="url(#orrery-lamp)" opacity={0.34 * lamp} /><ellipse {...disc(0, 0, -40, 38)} fill="#0C1329" opacity="0.5" />
        {/* tripod */}
        {[-90, 30, 150].map((d) => { const a = (d * Math.PI) / 180; const p = (r: number, z: number) => pt(Math.cos(a) * r, Math.sin(a) * r, z); const leg = `M${p(3, -15)} C${p(20, -14)} ${p(22, -33)} ${p(32, -39)}`; return <g key={d}><path d={leg} fill="none" {...line} strokeWidth={w(7)} /><path d={leg} fill="none" stroke="#8A5530" strokeWidth={w(3.8)} strokeLinecap="round" /></g>; })}
        {tube(5.4, -20, -1, "#8A5530")}{tube(7.4, -9, -6, BRASS)}
        {/* drum: bottom plate, wheels, glass wall, ring with the months */}
        {drumBand(42, -2, 1, BRASS_D)}<ellipse {...glass(1, 42)} fill="#3B2C1A" {...line} strokeWidth={w(1.4)} /><ellipse {...glass(1, 39)} fill="none" stroke={BRASS_D} strokeWidth={w(0.8)} />
        {gearsShown && <g opacity={1 - soft(top, 0.7, 0.98)}>{wheels.map((g) => { const isSteel = steel.includes(g.key); const d = gearPath(g); return <g key={g.key}><path d={d} fillRule="evenodd" fill={INK} opacity="0.35" transform={`translate(${f(1 * zoom)} ${f(2.4 * zoom * C)})`} /><path d={d} fillRule="evenodd" fill={isSteel ? "#7C8796" : BRASS_D} stroke={INK} strokeWidth={w(0.5)} transform={`translate(0 ${f(1.1 * zoom * C)})`} /><path d={d} fillRule="evenodd" fill={isSteel ? "#C3CBD6" : g.key === "mars" ? "#E9BF63" : BRASS} stroke={INK} strokeWidth={w(0.55)} strokeLinejoin="round" /><ellipse {...disc(g.x, g.y, g.z + 0.4, 1.9)} fill="#3E67C9" stroke={INK} strokeWidth={w(0.6)} /></g>; })}</g>}
        {gearsShown && [AXLE_A, AXLE_B].map((a, i) => <g key={i}><path d={`M${pt(a.x, a.y, 18)} L${pt(a.x, a.y, 23)}`} stroke={INK} strokeWidth={w(2.6)} /><path d={`M${pt(a.x, a.y, 18)} L${pt(a.x, a.y, 23)}`} stroke="#C3CBD6" strokeWidth={w(1.2)} /></g>)}
        {drumBand(42, 1, 22, "#BFE0F5", 0.16)}{[62, 118].map((d) => { const a = (d * Math.PI) / 180; return <path key={d} d={`M${pt(Math.cos(a) * 42, Math.sin(a) * 42, 3)} L${pt(Math.cos(a) * 42, Math.sin(a) * 42, 20)}`} stroke={PAPER} strokeWidth={w(2.4)} opacity="0.3" />; })}{range(6).map((i) => { const a = ((i * 60 + 30) * Math.PI) / 180; return Math.sin(a) > -0.2 ? <g key={i}><path d={`M${pt(Math.cos(a) * 42, Math.sin(a) * 42, 1)} L${pt(Math.cos(a) * 42, Math.sin(a) * 42, 22)}`} {...line} strokeWidth={w(3.6)} /><path d={`M${pt(Math.cos(a) * 42, Math.sin(a) * 42, 1)} L${pt(Math.cos(a) * 42, Math.sin(a) * 42, 22)}`} stroke={BRASS} strokeWidth={w(1.7)} /></g> : null; })}
        {(() => { const o1 = disc(0, 0, 22, 45); const i1 = disc(0, 0, 22, 34); const ring = (e: typeof o1) => `M${f(+e.cx - +e.rx)} ${e.cy} a${e.rx} ${e.ry} 0 1 0 ${f(2 * +e.rx)} 0 a${e.rx} ${e.ry} 0 1 0 ${f(-2 * +e.rx)} 0 Z`; return <g><path d={`${ring(o1)} ${ring(i1)}`} fillRule="evenodd" fill={BRASS_D} {...line} strokeWidth={w(1.6)} transform={`translate(0 ${f(2 * zoom * C)})`} /><path d={`${ring(o1)} ${ring(i1)}`} fillRule="evenodd" fill="#E3E6EB" {...line} strokeWidth={w(1.6)} /></g>; })()}
        <g stroke={INK}>{range(72).map((i) => { const a = -(i / 72) * TAU; return <path key={i} d={`M${pt(Math.cos(a) * 45, Math.sin(a) * 45, 22)} L${pt(Math.cos(a) * (i % 6 ? 43.6 : 34), Math.sin(a) * (i % 6 ? 43.6 : 34), 22)}`} strokeWidth={w(i % 6 ? 0.45 : 0.8)} />; })}</g>
        {MONTHS.map((m, i) => { const a = -((i + 0.5) / 12) * TAU; const [x, y] = at(Math.cos(a) * 39.6, Math.sin(a) * 39.6, 22); const k = zoom; return <text key={m} transform={`matrix(${(Math.sin(a) * k).toFixed(4)} ${(-Math.cos(a) * S * k).toFixed(4)} ${(Math.cos(a) * k).toFixed(4)} ${(Math.sin(a) * S * k).toFixed(4)} ${f(x)} ${f(y)})`} y="2" textAnchor="middle" fontSize="6" fontWeight="800" fontFamily="Georgia, serif" fill={INK}>{m}</text>; })}
        {/* date hand, turns with the earth */}
        <path d={`M${pt(Math.cos(earthAngle) * 28, Math.sin(earthAngle) * 28, 23)} L${pt(Math.cos(earthAngle) * 43, Math.sin(earthAngle) * 43, 23)}`} {...line} strokeWidth={w(2.6)} /><path d={`M${pt(Math.cos(earthAngle) * 28, Math.sin(earthAngle) * 28, 23)} L${pt(Math.cos(earthAngle) * 43, Math.sin(earthAngle) * 43, 23)}`} stroke="#E5484D" strokeWidth={w(1.3)} strokeLinecap="round" />
        {/* the drive: reel on the crank axle, cord and falling weight */}
        <g><path d={`M${pt(42, 0, 8)} L${pt(56, 0, 8)}`} {...line} strokeWidth={w(3.6)} /><path d={`M${pt(42, 0, 8)} L${pt(56, 0, 8)}`} stroke="#C3CBD6" strokeWidth={w(1.7)} />{(() => { const [x, y] = at(55, 0, 8); const q = 5 * zoom; const rod = `M0 0 L${f(Math.sin(crank) * q * 0.3)} ${f(-Math.cos(crank) * q)}`; return <g transform={`translate(${f(x)} ${f(y)})`}><rect x={f(-2.2 * zoom)} y={f(-3.6 * zoom)} width={f(4.4 * zoom)} height={f(7.2 * zoom)} rx={zoom} fill={BRASS} {...line} strokeWidth={w(1.3)} /><path d={rod} {...line} strokeWidth={w(2.2)} transform={`translate(${f(4 * zoom)} 0)`} /><circle cx={f(4 * zoom + Math.sin(crank) * q * 0.3)} cy={f(-Math.cos(crank) * q)} r={1.5 * zoom} fill="#E5484D" {...line} strokeWidth={w(0.9)} /></g>; })()}<path d={`M${pt(55, 0, 5)} L${pt(55, 0, 1 - drop)}`} stroke="#EFE6D0" strokeWidth={w(0.9)} />{(() => { const [x, y] = at(55, 0, 1 - drop); return top < 0.8 ? <g transform={`translate(${f(x)} ${f(y)}) scale(${f(zoom)})`} opacity={1 - top}><path d="M-3 1 H3 L3.8 9 Q0 10.6 -3.8 9 Z" fill="#7C8796" {...line} strokeWidth="1.4" /><path d="M-1.6 2.6 L-2 8" stroke="#D7DDE6" strokeWidth="1" /></g> : null; })()}{t < START + 26 && (() => { const [x, y] = at(55, 0, -9); const q = soft(t, START - 8, START + 16); return <path opacity={1 - soft(t, START + 8, START + 26)} d={`M${f(x + 13)} ${f(y)} h${f(-13 + q * 9)}`} {...line} strokeWidth="2.4" />; })()}</g>

        {/* darker underneath while the flower grows */}
        {top > 0.02 && <ellipse {...disc(0, 0, -40, TABLE - 7)} fill={NIGHT} opacity={f(top * 0.78)} />}
        {top > 0.84 && <g opacity={f((top - 0.84) / 0.16)} fill="none">{PLANETS.map((p) => <ellipse key={p.key} {...orbit(p.orbit, SUN_Z)} stroke="#8FA6E8" strokeWidth="0.9" opacity="0.75" />)}<g stroke="#FFD879" strokeWidth="0.45" opacity="0.34">{threads.map((d, i) => <path key={i} d={d} />)}</g><path d={petals} stroke="#7A4B0E" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" opacity="0.8" /><path d={petals} stroke="#FFDD85" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /><path d={petals} stroke={PAPER} strokeWidth="0.7" strokeLinejoin="round" /></g>}
        {meet > 0 && top < 1 && <path d={`M${pt(venus.x, venus.y, SUN_Z)} L${pt(earth.x, earth.y, SUN_Z)}`} stroke="#FFE9A8" strokeWidth={w(1.4)} opacity={f(meet * lamp * (1 - soft(top, 0, 0.6)))} strokeLinecap="round" />}
        {behind.map(drawArm)}
        {/* nested tubes: each one carries one arm */}
        {tube(5.2, 22, 33, BRASS_D)}{tube(4.3, 33, 40, BRASS)}{tube(3.4, 40, 46, BRASS_D)}{tube(2.6, 46, 52, BRASS)}{tube(1.5, 52, 56, "#C3CBD6")}
        <g transform={`translate(${f(sx)} ${f(sy)}) scale(${zoom.toFixed(4)})`}><Own.circle r="9" fill="url(#orrery-sun)" {...line} strokeWidth={w(2) / zoom} /><circle r="9" fill={BRASS_D} opacity={f(0.6 * (1 - lamp))} />{(() => { const a = Math.atan2(mercury.y * S, mercury.x); return <ellipse cx={f(Math.cos(a) * 5.4)} cy={f(Math.sin(a) * 5.4)} rx="1.5" ry="1" fill="#A97A20" opacity="0.6" />; })()}<path d="M-5.6 -3.4 Q-3.6 -6.6 0 -7" fill="none" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" /></g>
        {front.map(drawArm)}
      </g>
    </g>
  );
};
