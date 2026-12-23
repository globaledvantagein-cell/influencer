import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";
import { BANDS, GRID, GUST, HUB, type P2, type P3, type Section, SUN, TEETH, add, bladeAt, brakeAt, cameraAt, clipNear, cross, dot, filmAt, gearsAt, gustAt, headAt, hullOf, shadowOf, toEye, unit, vaneAt, windFromAt, yawAt } from "./turbineMotion";

/**
 * A wind turbine in a rape field: the vane feels a new wind, motors turn the head, the blades turn their flat side to the
 * wind and the rotor gets going slowly; then a look inside at shaft, gears and generator; at last a gust runs through the
 * field, bends blades and tower and hardly makes the rotor faster. All motion is calculated (turbineMotion.ts); everything
 * stands in one space in metres and is projected, so shadows, light and foreshortening follow by themselves.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const f = (v: number) => v.toFixed(2);
const mixHex = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pathOf = (p: P2[]) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
const wayOf = (p: P2[]) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}`;
const TAU = Math.PI * 2;
const SHADE = "#A3ADB8";
const LIGHT = "#F7F9FA";
const RED = "#C8372D";
const STEEL = "#C3CAD3";
const RAPE = "#F0CB2E";
const text = { fontFamily: "Barlow Condensed", fontWeight: "700", fill: INK, stroke: "none" };
const tone = (light: number) => mixHex(SHADE, LIGHT, clamp01(0.12 + light));

/** Slices through the head: place along it, half width, roof and floor above and below the shaft; the belly rises at the back. */
const SHELL: [number, number, number, number][] = [[2.75, 1.7, 1.9, -1.9], [2, 2.2, 2.5, -2.3], [-1, 2.4, 2.8, -2.5], [-9.5, 2.4, 2.9, -2.5], [-13.2, 2.25, 2.8, -1.9], [-15.3, 1.9, 2.6, -0.7], [-15.9, 1.5, 2.2, -0.1]];
const ringOf = ([, w, top, low]: (typeof SHELL)[number]): P2[] => { const c = 0.75; return [[w - c, top], [w, top - c], [w, low + c], [w - c, low], [c - w, low], [-w, low + c], [-w, top - c], [c - w, top]]; };
const NOSE: P2[] = [[-2.1, 2], [-1.2, 2.3], [0.4, 2.28], [1.5, 1.85], [2.3, 1.15], [2.75, 0.35]]; // spinner: place, radius

/** One blade: body, darker rear edge, red and white bands, outline. */
const Blade = ({ s, w, from = 0 }: { s: Section[]; w: number; from?: number }) => {
  const cut = (a: number, b: number, l: "lead" | "lead2" | "trail2", r: "trail" | "trail2" | "lead2") => pathOf([...s.slice(a, b + 1).map((q) => q[l]), ...s.slice(a, b + 1).reverse().map((q) => q[r])]);
  const end = s.length - 1;
  const light = s[6].face;
  return (
    <g>
      <path d={cut(from, end, "lead", "trail")} fill={tone(light * 0.95)} {...line} strokeWidth={w} />
      <path d={cut(from, end, "trail2", "trail")} fill={tone(light * 0.55)} />
      {BANDS.map(([a, b], i) => <path key={i} d={cut(a, b, "lead", "trail")} fill={i === 1 ? PAPER : mixHex("#8E2620", "#DB4437", clamp01(0.25 + light))} />)}
      <path d={cut(from, end, "lead", "trail")} fill="none" {...line} strokeWidth={w} />
    </g>
  );
};

/** Round window that shows a detail, with a thin line to the place it belongs to. */
const Lens = ({ id, open, to, children }: { id: string; open: number; to: P2; children: React.ReactNode }) => {
  if (open < 0.01) return null;
  const [x, y, r] = [162, 41, 26];
  const len = Math.hypot(to[0] - x, to[1] - y);
  const [ux, uy] = [(to[0] - x) / len, (to[1] - y) / len];
  return (
    <g>
      <path d={`M${f(x + ux * r * open)} ${f(y + uy * r * open)} L${f(x + ux * (r + (len - r) * open))} ${f(y + uy * (r + (len - r) * open))}`} {...line} strokeWidth="1.3" strokeDasharray="0.1 3" /><circle cx={f(to[0])} cy={f(to[1])} r={2.1 * open} fill="none" {...line} strokeWidth="1.2" />
      <g transform={`translate(${x} ${y}) scale(${f(open)})`}><clipPath id={id}><circle r={r} /></clipPath><circle r={r} fill="#EAF4FB" /><g clipPath={`url(#${id})`}>{children}</g><circle r={r} fill="none" {...line} strokeWidth="3.4" /><path d="M-21.6 -7.4 A22.8 22.8 0 0 1 -9 -21" fill="none" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" /></g>
    </g>
  );
};
const Tag = ({ x, y, children }: { x: number; y: number; children: string }) => <g><path d={`M${x - 10} ${y - 5} h20 v7.4 h-20 Z`} fill={PAPER} {...line} strokeWidth="1.3" /><text x={x} y={y + 0.9} textAnchor="middle" fontSize="7" {...text}>{children}</text></g>;
const Arrow = ({ x, y, len, deg, fill }: { x: number; y: number; len: number; deg: number; fill: string }) => <path d={`M0 -1 H${f(len - 3.4)} V-2.8 L${f(len)} 0 L${f(len - 3.4)} 2.8 V1 H0 Z`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(deg)})`} fill={fill} {...line} strokeWidth="1" />;

const gearRing = (n: number, r: number, h: number, turn: number) => { const s = TAU / n; return `M${range(n).map((i) => [[-0.3, -h], [-0.14, h], [0.14, h], [0.3, -h]].map(([a, k]) => `${f(Math.cos(turn + (i + a) * s) * (r + k))} ${f(Math.sin(turn + (i + a) * s) * (r + k))}`).join("L")).join("L")}Z`; };

/** The ring on the tower from above: motors roll round it and take the head along; the red wedge is what is still missing. */
const YawView = ({ t }: { t: number }) => {
  const psi = yawAt(t);
  const wind = windFromAt(t);
  const open = 1 - brakeAt(t);
  const dir = (deg: number, r: number): P2 => [-Math.sin((deg * Math.PI) / 180) * r, Math.cos((deg * Math.PI) / 180) * r];
  const [a, b] = [dir(psi, 30), dir(wind, 30)];
  const turned = ((62 - psi) * Math.PI) / 180;
  return (
    <g>
      <rect x="-27" y="-27" width="54" height="54" fill="#BFD98A" />
      {Math.abs(psi - wind) > 0.6 && <path d={`M0 0 L${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])} Z`} fill="#E5484D" opacity="0.55" />}
      <g transform={`rotate(${f(psi)})`}><path d="M-6.4 9 Q-7.4 -10 -5 -30 H5 Q7.4 -10 6.4 9 Q0 12 -6.4 9 Z" fill="#DDE3E9" {...line} strokeWidth="1.6" /><path d="M-3.4 10 Q-3.2 17 0 18 Q3.2 17 3.4 10" fill={LIGHT} {...line} strokeWidth="1.4" /><path d="M-30 13.4 H30" {...line} strokeWidth="2.6" /><path d="M-30 13.4 H30" stroke={LIGHT} strokeWidth="1" /></g>
      <circle r="9.6" fill="#7F8A98" {...line} strokeWidth="0.8" /><path d={gearRing(48, 9.6, 0.65, 0)} fill="#59657A" stroke={INK} strokeWidth="0.7" /><circle r="6.6" fill="#2B3344" {...line} strokeWidth="1" />
      {[-1, 0, 1].map((i) => <circle key={i} cx={i * 1.7} cy={i === 0 ? -1 : 0.8} r="1.3" fill={["#E5684A", "#3D8BF2", "#F2C230"][i + 1]} stroke={INK} strokeWidth="0.6" />)}
      {/* callipers let go of the ring */}
      {[20, 92, 164, 236, 308].map((d) => <path key={d} d="M-2 -2.2 H2 V1.2 H-2 Z" transform={`rotate(${d + 62 - psi}) translate(0 ${f(-7.4 + open * 1.5)})`} fill={open > 0.5 ? "#4CB36B" : "#E5484D"} stroke={INK} strokeWidth="0.8" />)}
      {[56, 128, 200, 272].map((d, i) => { const at = ((d + (psi - 62)) * Math.PI) / 180; const n = 11; return <g key={d} transform={`translate(${f(Math.cos(at) * 11.8)} ${f(Math.sin(at) * 11.8)})`}><circle r="3.6" fill="#2F6FB0" {...line} strokeWidth="1.1" /><path d={gearRing(n, 2, 0.55, i - turned * (1 + 48 / n))} fill="#F2C230" stroke={INK} strokeWidth="0.6" /><circle r="0.6" fill={INK} /></g>; })}
      {[-6.5, 0, 6.5].map((k, i) => { const go = (t * 0.7 + i * 5) % 9; const [x, y] = dir(wind, 24 - go); const s = (wind * Math.PI) / 180; return <Arrow key={k} x={x + Math.cos(s) * k * 1.3} y={y + Math.sin(s) * k * 1.3} len={7} deg={wind - 90} fill="#3D8BF2" />; })}
      <Tag x={0} y={-17.5}>{`${Math.round(Math.abs(psi - wind))}°`}</Tag>
    </g>
  );
};

/** Along one blade: its bolted ring with a motor, and a slice of the blade with the wind from above. `gain` enlarges small angles. */
const PitchView = ({ t, pitch, rpm, gain }: { t: number; pitch: number; rpm: number; gain: number }) => {
  const shown = Math.min(90, pitch * gain);
  const pull = clamp01((40 - shown) / 40) * clamp01(rpm / 8);
  const dots = (r: number, n: number) => ({ r, fill: "none", stroke: INK, strokeWidth: 1.1, strokeDasharray: `0.01 ${f((TAU * r) / n - 0.01)}`, strokeLinecap: "round" as const });
  return (
    <g>
      <rect x="-27" y="-27" width="54" height="54" fill="#CFE4F2" />
      {[-15, -5, 5, 15].map((x, i) => <Arrow key={x} x={x} y={-25 + ((t * 0.55 + i * 3.7) % 9)} len={6.4} deg={90} fill="#8EC5F4" />)}
      <circle r="15" fill="#DDE3E9" {...line} strokeWidth="1.6" />
      <g transform={`rotate(${f(-shown)})`}><path d={gearRing(60, 13.1, 0.5, 0)} fill="#8C97A6" stroke={INK} strokeWidth="0.5" /><circle r="11.4" fill="#F4F6F8" stroke={INK} strokeWidth="0.8" /><circle {...dots(10.2, 40)} />
        <path d="M13.6 0 C13.6 -3.4 7 -4.6 1 -4 C-6 -3.2 -13 -0.6 -17.6 1.7 C-12 2.2 -6 3.1 2 3.3 C8 3.4 13.6 2.8 13.6 0 Z" fill={PAPER} {...line} strokeWidth="1.5" /><path d="M10.8 -1.6 C8 -3 3 -3 -2 -2.2" fill="none" stroke="#B4BCC4" strokeWidth="1" strokeLinecap="round" /><path d="M4.5 -3.4 V3 M-3 -2.7 V2.8" stroke="#8C97A6" strokeWidth="1" /><circle cx="1" cy="-0.2" r="0.9" fill={INK} />
      </g>
      <g transform="translate(11 11)"><circle r="4.4" fill="#2F6FB0" {...line} strokeWidth="1.2" /><path d={gearRing(10, 2.5, 0.6, (shown * 6 * Math.PI) / 180)} fill="#F2C230" stroke={INK} strokeWidth="0.6" /></g>
      {pull > 0.05 && <Arrow x={13} y={-9.5} len={3.5 + pull * 6} deg={0} fill="#E5484D" />}
      {gain > 1 && <g><path d="M-19.6 0 A19.6 19.6 0 0 0 -13.9 13.9" fill="none" stroke={INK} strokeWidth="1" />{range(6).map((i) => <path key={i} d="M-19.6 0 H-17.4" stroke={INK} strokeWidth="0.9" transform={`rotate(${-i * 9})`} />)}</g>}
      <Tag x={0} y={20}>{`${pitch.toFixed(gain > 1 ? 1 : 0)}°`}</Tag>
    </g>
  );
};

/** First stage of the gearbox from the front, at its real speed: three planets roll in the fixed ring and drive the sun. */
const GearView = ({ carrier }: { carrier: number }) => {
  const { planet, sun } = gearsAt(carrier);
  const m = 19.4 / TEETH.ring; // half a tooth pitch in units of the radius
  const [rs, rp] = [TEETH.sun * m, TEETH.planet * m];
  return (
    <g>
      <circle r="25" fill="#2F6FB0" /><path d={gearRing(TEETH.ring, 19.4, -0.75, Math.PI / TEETH.ring)} fill="#2B3344" stroke={INK} strokeWidth="0.8" />
      <circle r="22.2" fill="none" stroke={INK} strokeWidth="1.2" strokeDasharray="0.01 5.8" strokeLinecap="round" />
      <path d={`M${range(3).map((i) => { const a = ((carrier + i * 120) * Math.PI) / 180; return `${f(Math.cos(a) * 15.4)} ${f(Math.sin(a) * 15.4)}`; }).join("L")}Z`} fill="#59657A" {...line} strokeWidth="5" /><path d={`M${range(3).map((i) => { const a = ((carrier + i * 120) * Math.PI) / 180; return `${f(Math.cos(a) * 15.4)} ${f(Math.sin(a) * 15.4)}`; }).join("L")}Z`} fill="#59657A" stroke="#59657A" strokeWidth="3" strokeLinejoin="round" />
      {range(3).map((i) => { const a = ((carrier + i * 120) * Math.PI) / 180; const spin = (((carrier + i * 120) * (1 - TEETH.ring / TEETH.planet)) * Math.PI) / 180; return <g key={i} transform={`translate(${f(Math.cos(a) * (rs + rp))} ${f(Math.sin(a) * (rs + rp))})`}><path d={gearRing(TEETH.planet, rp, 0.75, spin)} fill="#E9B949" {...line} strokeWidth="0.9" /><circle r="4.6" fill="none" stroke="#B98A22" strokeWidth="1.2" /><circle r="2.2" fill={STEEL} stroke={INK} strokeWidth="0.9" /><path d={`M0 0 L${f(Math.cos((planet * Math.PI) / 180) * 5)} ${f(Math.sin((planet * Math.PI) / 180) * 5)}`} stroke={INK} strokeWidth="0.9" /></g>; })}
      <path d={gearRing(TEETH.sun, rs, 0.75, (sun * Math.PI) / 180 + Math.PI / TEETH.sun)} fill="#E5684A" {...line} strokeWidth="0.9" /><circle r="1.5" fill={STEEL} stroke={INK} strokeWidth="0.8" />
    </g>
  );
};

const CLOUDS = [[22, 78, 1], [88, 30, 0.8], [140, 98, 0.9], [205, 62, 1.1]];
const LEAVES = range(16).map((i) => ({ side: -46 + rnd(i, 1) * 92, high: 6 + rnd(i, 2) * 60, start: rnd(i, 3) * 260, size: 0.55 + rnd(i, 4) * 0.5 }));
// rape plants in rows from the hedge to the camera; none on the gravel
const ROWS = [50, 38, 27, 17, 8, -4, -16, -28, -40, -52, -64, -76, -88, -100, -112, -124, -134].map((y, r) => ({ y, plants: range(46).map((i) => ({ x: (i - 23) * 5.6 + (r % 2) * 2.8 + (rnd(i, r) - 0.5) * 3, y: y + (rnd(r, i) - 0.5) * 6, h: 2.6 + rnd(i + r, 5) * 1.3, i })).filter(({ x, y: v }) => Math.hypot(x - 5, v * 0.9) > 21 && Math.abs(x - 4 - (-v - 8) * 0.24) > 5.5) }));

export const TurbineObject: Draw = ({ t }) => {
  const m = filmAt(t);
  const near = reach(t, [236, 266, 318, 346], [0, 1, 1, 0]);
  const k = 0.93 * Math.exp(Math.log(7.4 / 0.93) * near);
  const orbit = 78 * Math.min(1, Math.max(0, (near - 0.35) / 0.65)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (near - 0.35) / 0.65))); // we fly to the side, a little behind the rotor, only when the ground is out of sight
  const cam = cameraAt(k, [0, 0, HUB], 96 - near * 24, 87.2 + near * 20);
  const wide = cameraAt(0.93, [0, 0, HUB], 96, 87.2); // the land is drawn for this view and scaled as one picture
  const land = `translate(${f(96 - near * 24 - (96 * k) / 0.93)} ${f(87.2 + near * 20 - (87.2 * k) / 0.93)}) scale(${(k / 0.93).toFixed(4)})`;
  const w = (v: number) => v * (0.45 + 0.55 * near);
  const psi = yawAt(t) + orbit;
  const head = headAt(psi);
  const field = near < 0.55;
  const behind = psi > 90;

  // --- where the wind goes: the head gives way three times as far as in reality
  const from = (windFromAt(t) * Math.PI) / 180;
  const down: P3 = [Math.sin(from), Math.cos(from), 0];
  const give = m.sway * 3 * (1 - near);
  const sway = (z: number): P3 => [down[0] * give * (z / HUB) ** 2, down[1] * give * (z / HUB) ** 2, z];
  const top = sway(HUB);
  // the machine room leans back a little, like the shaft
  const inHead = (s: number, v: number, z: number): P3 => add(add([top[0], top[1], HUB + z + (s - 5) * 0.045], head.front, s), head.side, v);
  const hub = inHead(5, 0, 0);
  const onShaft = (s: number, r = 0, a = 0): P3 => add(add(add(hub, head.shaft, s - 5), head.up, Math.cos(a) * r), head.side, Math.sin(a) * r);
  const real = ((t - GUST) * 2) / 30;
  const windThere = (x: number, y: number) => (t < GUST ? m.wind : gustAt(real - (x * down[0] + y * down[1]) / 12));

  // --- the three blades: the far ones first, then the hub, then the ones that come towards us
  const bend = (5.4 * m.push) / 800;
  const blades = range(3).map((i) => { const angle = m.seen + i * 120; const a = (angle * Math.PI) / 180; const out = add([head.up[0] * Math.cos(a), head.up[1] * Math.cos(a), head.up[2] * Math.cos(a)], head.side, Math.sin(a)); return { angle, out, s: bladeAt(hub, head, angle, m.pitch, bend, cam), close: dot(out, toEye(hub)) > 0.12 }; });

  // --- shapes of the head
  const rings = SHELL.map((r) => ringOf(r).map(([v, z]) => inHead(r[0], v, z)));
  const shell = pathOf(hullOf(rings.flat().map(cam)));
  const faces = rings.slice(1).flatMap((b, i) => range(8).map((j) => { const [p, q, r, s] = [rings[i][j], rings[i][(j + 1) % 8], b[(j + 1) % 8], b[j]]; const n = unit(cross(add(q, p, -1), add(s, p, -1))); return { p: [p, q, r, s], n, seen: dot(n, toEye(p)) > 0 }; }));
  const band = (a: number, b: number) => pathOf([...SHELL.map(([s, v]) => cam(inHead(s, v, b))), ...[...SHELL].reverse().map(([s, v]) => cam(inHead(s, v, a)))]);
  const circle = (s: number, r: number, n = 26) => range(n).map((i) => cam(onShaft(s, r, (i / n) * TAU)));
  const nose = hullOf(NOSE.flatMap(([s, r]) => circle(5 + s, r)));
  const arc = (s: number, r: number, a: number, b: number) => range(9).map((i) => cam(onShaft(s, r, a + ((b - a) * i) / 8)));

  /** A round part on the shaft from s0 (back) to s1 (front): outline, shadow below, light above, the face at the back that we see. */
  const round = (s0: number, s1: number, r0: number, r1: number, fill: string, key?: string | number) => (
    <g key={key}><path d={pathOf(hullOf([...circle(s0, r0), ...circle(s1, r1)]))} fill={fill} {...line} strokeWidth="1.5" /><path d={pathOf([...arc(s0, r0 * 0.97, 1.95, 2.95), ...arc(s1, r1 * 0.97, 1.95, 2.95).reverse()])} fill={INK} opacity="0.24" /><path d={pathOf([...arc(s0, r0 * 0.97, 0.75, 1.05), ...arc(s1, r1 * 0.97, 0.75, 1.05).reverse()])} fill={PAPER} opacity="0.5" /><path d={pathOf(circle(s0, r0))} fill={mixHex(fill, "#FFFFFF", 0.22)} {...line} strokeWidth="1.1" /></g>
  );
  const box = (s0: number, s1: number, v0: number, v1: number, z0: number, z1: number, fill: string, key?: string | number) => { const c = (s: number, v: number, z: number) => cam(inHead(s, v, z)); return <g key={key}><path d={pathOf(hullOf([s0, s1].flatMap((s) => [v0, v1].flatMap((v) => [z0, z1].map((z) => c(s, v, z))))))} fill={mixHex(fill, INK, 0.35)} {...line} strokeWidth="1.5" /><path d={pathOf([c(s0, v1, z0), c(s1, v1, z0), c(s1, v1, z1), c(s0, v1, z1)])} fill={fill} {...line} strokeWidth="1" /><path d={pathOf([c(s0, v0, z0), c(s0, v1, z0), c(s0, v1, z1), c(s0, v0, z1)])} fill={mixHex(fill, "#FFFFFF", 0.3)} {...line} strokeWidth="1" /></g>; };
  /** A painted mark on a turning shaft; hidden while it is on the far side. */
  const mark = (s0: number, s1: number, r: number, deg: number, fill: string, wide = 0.16, opacity = 1, key?: string | number) => { const a = (deg * Math.PI) / 180; return Math.sin(a) > 0.05 ? <path key={key} d={pathOf([cam(onShaft(s0, r, a - wide)), cam(onShaft(s1, r, a - wide)), cam(onShaft(s1, r, a + wide)), cam(onShaft(s0, r, a + wide))])} fill={fill} opacity={opacity} /> : null; };

  // --- the look inside: the wall runs back like a shutter
  const cut = near > 0.5 ? reach(t, [256, 275, 304, 319], [0, 1, 1, 0]) : 0;
  const edge = cam(inHead(9 - cut * 22.6, 2.4, 0))[0];
  const inside = cut > 0.01;

  // --- tower: rings from the foot to the top
  const wideAt = (z: number) => 3 - (1.05 * z) / 87.5;
  const towerSide = (z: number, share: number) => { const p = sway(z); return cam([p[0] + wideAt(z) * share, p[1], z]); };
  const tower = (a: number, b: number, l = -1, r = 1): P2[] => { const zs = range(7).map((i) => a + ((b - a) * i) / 6); return [...zs.map((z) => towerSide(z, l)), ...zs.reverse().map((z) => towerSide(z, r))]; };
  const seam = (z: number) => { const [x, y] = towerSide(z, -1); const [x2] = towerSide(z, 1); return `M${f(x)} ${f(y)} Q${f((x + x2) / 2)} ${f(y - ((x2 - x) / 2) * ((z - 45) / 420) * 1.4)} ${f(x2)} ${f(y)}`; };

  // --- the field
  const ground = (shape: P2[], far = -150) => pathOf(clipNear(shape, far).map(([x, y]) => wide([x, y, 0])));
  const strips = field && t > GUST - 40 ? range(64).map((i) => { const at = -200 + i * 8; const v = gustAt(((t - GUST) * 2) / 30 - (at + 4) / 12); const side: P2 = [down[1], -down[0]]; const edgeOf = (q: number): P2[] => range(17).map((j) => { const n = -400 + j * 50; const wave = 7 * Math.sin(n * 0.045 + 1) + 4 * Math.sin(n * 0.11); return [down[0] * (q + wave) + side[0] * n, down[1] * (q + wave) + side[1] * n]; }); return { i, v, d: ground([...edgeOf(at - 0.5), ...edgeOf(at + 8.5).reverse()]) }; }).filter((s) => Math.abs(s.v - 12) > 0.15) : [];
  const fast = Math.max(1, m.factor);
  const plants = (front: boolean) => ROWS.filter((r) => r.y < 0 === front).map(({ y, plants: list }) => {
    let stems = "";
    const heads = ["", "", "", "", ""]; // pale in the lull; bent down by the gust they show their green
    for (const p of list) {
      const along = p.x * down[0] + p.y * down[1];
      const v = windThere(p.x, p.y);
      const lean = p.h * Math.min(0.95, 0.1 + 0.055 * Math.max(0, v - 5) + (0.1 / fast) * Math.sin(m.second * 3.4 - along * 0.16 + p.i));
      const [x, y0] = wide([p.x, p.y, 0]);
      if (x < 2 || x > 198) continue;
      const [x2, y2] = wide([p.x + down[0] * lean, p.y + down[1] * lean, Math.sqrt(p.h * p.h - lean * lean)]);
      stems += `M${f(x)} ${f(y0)}Q${f(x)} ${f((y0 + y2) / 2)} ${f(x2)} ${f(y2)}`;
      heads[t < GUST - 20 ? 1 : v < 11.2 ? 0 : v < 12.5 ? 1 : v < 13.6 ? 2 : v < 15 ? 3 : 4] += `M${f(x2)} ${f(y2)}h.01`;
    }
    const s = (420 / (420 + y)) * 0.93;
    return <g key={y} fill="none" strokeLinecap="round"><path d={stems} stroke="#5E8A2C" strokeWidth={f(0.8 * s)} />{heads.map((d, i) => d && <g key={i}><path d={d} stroke={["#E8BF2B", "#D9A514", "#9A9C22", "#6F8420", "#4F6D1C"][i]} strokeWidth={f([2.9, 2.9, 2.6, 2.2, 1.9][i] * s)} /><path d={d} stroke={["#FFF3A6", "#FFE76B", "#D3CB40", "#A5B136", "#85A03A"][i]} strokeWidth={f([1.7, 1.7, 1.5, 1.2, 1][i] * s)} transform="translate(-0.2 -0.4)" /></g>)}</g>;
  });
  const shade = (p: P3) => wide(shadowOf(p));
  const spin = clamp01(1.25 - Math.abs(m.rpm * 0.2 * m.factor) / 16); // the shadow of fast blades gets softer
  const hut: P3 = [21, -6, 0];

  const mast = (look: (p: P3) => P2, size: number) => {
    const at = (s: number, v: number, z: number) => inHead(-13.6 + s, v, 2.7 + z);
    const a = (vaneAt(t) * Math.PI) / 180;
    const nosey: P3 = [-Math.sin(a), -Math.cos(a), 0];
    const pivot = at(0, 1.1, 2.6);
    const cups = at(0, -1.1, 2.6);
    const fin = (r: number, z: number): P2 => look(add([pivot[0], pivot[1], pivot[2] + z], nosey, r));
    const spinCup = (t * (4 + m.wind * 0.8) * Math.PI) / 180 + (t > GUST ? (m.wind - 12) * 0.1 : 0);
    const pole = `${wayOf([look(at(0, 0, 0)), look(at(0, 0, 1.7))])} ${wayOf([look(at(0, -1.1, 2.4)), look(at(0, -1.1, 1.7)), look(at(0, 1.1, 1.7)), look(at(0, 1.1, 2.4))])}`;
    return (
      <g>
        <path d={pole} fill="none" {...line} strokeWidth={2.6 * size} /><path d={pole} fill="none" stroke={STEEL} strokeWidth={1.1 * size} strokeLinejoin="round" />
        {range(3).map((i) => { const b = spinCup + (i * TAU) / 3; const c = look([cups[0] + Math.cos(b) * 0.6, cups[1] + Math.sin(b) * 0.6, cups[2] + 0.1]); const m0 = look([cups[0], cups[1], cups[2] + 0.1]); return <g key={i}><path d={wayOf([m0, c])} {...line} strokeWidth={1.1 * size} /><circle cx={f(c[0])} cy={f(c[1])} r={1.9 * size} fill="#3A4152" {...line} strokeWidth={0.8 * size} /></g>; })}
        <path d={wayOf([fin(1, 0.1), fin(-0.9, 0.1)])} {...line} strokeWidth={2.2 * size} /><path d={pathOf([fin(-0.4, 0.15), fin(-0.9, 0.75), fin(-1.45, 0.75), fin(-1.35, -0.4), fin(-0.9, -0.4)])} fill="#E5484D" {...line} strokeWidth={1.3 * size} /><circle cx={f(fin(1, 0.1)[0])} cy={f(fin(1, 0.1)[1])} r={1.7 * size} fill="#F2C230" {...line} strokeWidth={0.9 * size} />
      </g>
    );
  };

  const disc = (z: number, r: number) => range(26).map((i): P2 => cam([Math.cos((i / 26) * TAU) * r, Math.sin((i / 26) * TAU) * r, z]));
  const bolts = (at: number, r: number, n: number, size: number, turn = 0) => range(n).map((i) => { const [x, y] = cam(onShaft(at, r, (i / n) * TAU + (turn * Math.PI) / 180)); return <circle key={i} cx={f(x)} cy={f(y)} r={size} fill={INK} />; });
  const hose = (points: P3[], thick: number, fill: string) => { const d = wayOf(points.map(([a, v, z]) => cam(inHead(a, v, z)))); return <><path d={d} fill="none" {...line} strokeWidth={thick} /><path d={d} fill="none" stroke={fill} strokeWidth={thick * 0.46} strokeLinejoin="round" /></>; };

  /** A blade with the bolted ring at its root. */
  const drawBlade = (b: (typeof blades)[number]) => {
    const a = (b.angle * Math.PI) / 180;
    const along = add([-head.up[0] * Math.sin(a), -head.up[1] * Math.sin(a), -head.up[2] * Math.sin(a)], head.side, Math.cos(a));
    const ring = (h: number, r = 1.95) => range(28).map((i) => add(add(add(hub, b.out, h), along, Math.cos((i / 28) * TAU) * r), head.shaft, Math.sin((i / 28) * TAU) * r));
    const middle = add(hub, b.out, 2.45);
    return (
      <g key={b.angle}>
        <Blade s={b.s} w={0.95 + near * 2} />
        {near > 0.4 && <><path d={pathOf(hullOf([...ring(2.2), ...ring(2.7)].map(cam)))} fill="#AEB6C2" {...line} strokeWidth="1.8" />{ring(2.45).filter((q) => dot(add(q, middle, -1), toEye(hub)) > 0.15).map((q, i) => { const [x, y] = cam(q); return <circle key={i} cx={f(x)} cy={f(y)} r="0.75" fill={INK} />; })}</>}
      </g>
    );
  };

  // --- hub: the cap, or without it the cast body with one blue motor for each blade
  const hubDrawn = (
    <g>
      {inside && (
        <g clipPath="url(#turbine-open)">
          <path d={pathOf(hullOf([[-1.9, 1.35], [-0.8, 2], [0.7, 2], [1.7, 1.45]].flatMap(([a, r]) => circle(5 + a, r))))} fill="#A3ADB8" {...line} strokeWidth="2.6" /><path d={pathOf([...arc(3.3, 1.4, 1.9, 2.9), ...arc(6.3, 1.6, 1.9, 2.9).reverse()])} fill={INK} opacity="0.2" />
          <path d={pathOf(circle(3.1, 1.35))} fill="#C3CAD3" {...line} strokeWidth="1.6" />
          {range(3).map((i) => { const a = ((m.seen + i * 120) * Math.PI) / 180; if (Math.sin(a) < -0.45) return null; const at = (r: number, back: number) => cam(onShaft(4 - back, r, a)); const [q0, q1, q2] = [at(0.9, 0.5), at(1.75, 0.35), at(2.2, 0.2)]; return <g key={i} strokeLinecap="round"><path d={wayOf([q0, q1])} stroke={INK} strokeWidth="9" /><path d={wayOf([q1, q2])} stroke={INK} strokeWidth="6" /><path d={wayOf([q0, q1])} stroke="#2F6FB0" strokeWidth="6.2" /><path d={wayOf([q0, q1])} stroke="#6FA3F7" strokeWidth="1.4" strokeDasharray="0.1 2.6" /><path d={wayOf([q1, q2])} stroke="#F2C230" strokeWidth="3.4" /></g>; })}
        </g>
      )}
      <g clipPath={inside ? "url(#turbine-wall)" : undefined}><path d={pathOf(nose)} fill={tone(0.62)} {...line} strokeWidth={0.95 + near * 2.2} /><path d={pathOf([...arc(3, 2, 1.9, 2.9), ...NOSE.slice(1).map(([a, r]) => cam(onShaft(5 + a, r, 2.9))), ...NOSE.slice(1).reverse().map(([a, r]) => cam(onShaft(5 + a, r * 0.98, 1.9)))])} fill={INK} opacity="0.13" /><path d={wayOf(arc(5.4, 2.29, 0.1, 3))} fill="none" stroke="#8C97A6" strokeWidth={w(1.4)} /></g>
    </g>
  );

  // --- the head: machine room with everything in it, seen from a little behind, so the front parts are drawn first
  const headDrawn = (
    <g>
      {near > 0.5 && <path d={pathOf(hullOf([...disc(87.5, 2.15), ...disc(86.8, 2.15)]))} fill="#8C97A6" {...line} strokeWidth="1.8" />}
      {inside && (
        <g clipPath="url(#turbine-open)">
          <path d={shell} fill="#4A566B" {...line} strokeWidth="3.4" />
          {faces.filter((q) => !q.seen && Math.abs(q.n[2]) < 0.4).map((q, i) => <path key={i} d={pathOf(q.p.map(cam))} fill="#5A6880" stroke="#46526A" strokeWidth="0.8" />)}
          {range(9).map((i) => <path key={i} d={wayOf([[-2.2, -2], [-2.2, 2.3], [1.2, 2.75]].map(([v, z]) => cam(inHead(1.2 - i * 1.65, v, z))))} fill="none" stroke="#7484A0" strokeWidth="1.6" />)}
          {box(-7.9, -4.4, -2.2, -1.5, -1.7, 2.3, "#D9DEE5")}{[-7.3, -6.5, -5.7].map((a, i) => { const [x, y] = cam(inHead(a, -1.5, 1.85)); return <circle key={i} cx={f(x)} cy={f(y)} r="1" fill={i < 2 || t > 290 ? "#3FC26B" : "#F2C230"} stroke={INK} strokeWidth="0.5" />; })}
          {box(-13.2, 2.4, -1.7, 1.7, -2.15, -1.7, "#3E67C9")}
          {/* flange, slow shaft and its bearing: they turn with the rotor */}
          {round(2.4, 2.9, 1.3, 1.3, "#AEB6C2")}{bolts(2.4, 1.08, 14, 0.8, m.seen)}{round(1.7, 2.4, 0.66, 0.95, STEEL)}
          {box(0.7, 1.7, -1.3, 1.3, -1.7, -0.7, "#D79A2B")}{round(0.8, 1.7, 1.08, 1.08, "#E9B949")}{bolts(0.8, 0.88, 10, 0.65)}
          {round(-2.6, 0.8, 0.62, 0.62, STEEL)}{range(3).map((i) => mark(-2.5, 0.75, 0.62, m.seen + i * 120, i ? "#7F8A98" : "#E5484D", 0.15, 1, i))}
          {/* gearbox */}
          {box(-5.4, -3.2, -1.5, 1.5, -1.8, -1.1, "#59657A")}{round(-2.9, -2.6, 1.62, 1.62, "#3672C4")}{round(-5, -2.9, 1.45, 1.45, "#3E7FD6")}{range(4).map((i) => <path key={i} d={wayOf(arc(-4.7 + i * 0.5, 1.45, 0.35, 2.75))} fill="none" stroke="#1F4F92" strokeWidth="1.1" />)}{bolts(-5, 1.3, 18, 0.6)}{round(-6, -5, 0.9, 1.08, "#3672C4")}{bolts(-6, 0.72, 10, 0.55)}
          {hose([[-3.4, 1.1, 1.3], [-3.6, 1.7, 0.6], [-4.4, 1.8, -0.6], [-6.4, 1.5, -1.2]], 2.4, "#E9803A")}
          {/* fast shaft, brake disc, coupling: a blur with a slow ghost of itself */}
          {round(-7.1, -6, 0.24, 0.24, STEEL)}{round(-7.25, -7.1, 1.15, 1.15, "#C3CAD3")}<path d={pathOf(circle(-7.25, 0.86))} fill="none" stroke="#7F8A98" strokeWidth="3" opacity="0.6" />{range(8).map((i) => { const [x, y] = cam(onShaft(-7.25, 0.86, (t * 5 * Math.PI) / 180 + (i / 8) * TAU)); return <ellipse key={i} cx={f(x)} cy={f(y)} rx="0.6" ry="1.2" fill={INK} opacity="0.34" />; })}
          {box(-7.55, -6.85, 0.1, 0.9, 0.8, 1.6, "#E5484D")}
          {round(-9.2, -7.25, 0.24, 0.24, STEEL)}{range(3).map((i) => mark(-9.1, -7.3, 0.24, t * 5 + i * 120, INK, 0.3, 0.3, i))}{round(-8.6, -7.9, 0.5, 0.5, "#E9803A")}{range(4).map((i) => mark(-8.55, -7.95, 0.5, t * 5 + i * 90, INK, 0.12, 0.3, i))}
          {/* generator, its fan at the back, the cooler on top */}
          {box(-12.4, -9.4, -1, 1, -1.9, -1.3, "#59657A")}{round(-9.4, -9.1, 0.7, 0.6, STEEL)}{round(-12.7, -9.4, 1.22, 1.22, "#2E9E8F")}{range(6).map((i) => <path key={i} d={wayOf(arc(-12.3 + i * 0.5, 1.22, 0.25, 2.85))} fill="none" stroke="#1C6B61" strokeWidth="1" />)}
          {box(-12.5, -9.7, -0.9, 0.9, 1.2, 2.4, "#D9DEE5")}{(() => { const c = (a: number, r: number) => cam(inHead(-11.1 + Math.cos(a) * r, 0.95, 1.8 + Math.sin(a) * r)); const ring = (r: number) => pathOf(range(20).map((i) => c((i / 20) * TAU, r))); return <g><path d={ring(0.52)} fill="#2B3344" {...line} strokeWidth="1" />{range(5).map((i) => { const a = (t * 7 * Math.PI) / 180 + (i / 5) * TAU; return <path key={i} d={pathOf([c(a, 0.08), c(a - 0.25, 0.46), c(a + 0.35, 0.46)])} fill={STEEL} opacity="0.6" />; })}<path d={ring(0.42)} fill="#8C97A6" opacity="0.3" /></g>; })()}
          {hose([[-9.9, 1.2, -0.9], [-7.6, 1.7, -1.6], [-4, 1.7, -1.5], [-0.8, 1, -2.3]], 3, "#F2C230")}
          {/* the motors that turn the head stand on the ring of the tower */}
          {[-1.75, 1.35].map((a) => { const [x, y] = cam(inHead(a, 1.65, -2.35)); return <g key={a} transform={`translate(${f(x)} ${f(y)})`} {...line} strokeWidth="1.3"><path d="M-2.4 0 V-6 H2.4 V0 Z" fill="#59657A" /><path d="M-3 -6 V-13 Q0 -15 3 -13 V-6 Z" fill="#2F6FB0" /><path d="M-1 -7.4 V-12.4 M1 -7.4 V-12.4" stroke="#1C4A7C" strokeWidth="0.9" /></g>; })}
          <path d={shell} fill="none" stroke={INK} strokeWidth="6.4" strokeLinejoin="round" /><path d={shell} fill="none" stroke={LIGHT} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
      <g clipPath={inside ? "url(#turbine-wall)" : undefined}>
        <path d={shell} fill={tone(0.3)} {...line} strokeWidth={0.95 + near * 2.4} />
        {faces.filter((q) => q.seen).map((q, i) => { const c = tone(0.72 * dot(q.n, SUN) + 0.16); return <path key={i} d={pathOf(q.p.map(cam))} fill={c} stroke={c} strokeWidth="0.4" />; })}
        <path d={band(-1, 1)} fill={RED} />
        {near > 0.4 && <g fill="none" stroke="#8C97A6" strokeWidth="1.1">{[-1, -5, -9].map((a) => <path key={a} d={wayOf([cam(inHead(a, 2.4, 2)), cam(inHead(a, 2.4, -1.7))])} />)}{range(4).map((i) => <path key={i} d={wayOf([cam(inHead(-10 - i * 0.5, 2.42, 1.9)), cam(inHead(-10.3 - i * 0.5, 2.42, 1.3))])} stroke={INK} strokeWidth="1.3" />)}</g>}
        <path d={shell} fill="none" {...line} strokeWidth={0.95 + near * 2.4} />
        {t >= GRID && (() => { const [x, y] = cam(inHead(-10.5, 1.4, 3.1)); return <g><circle cx={f(x)} cy={f(y)} r={f(w(5.4))} fill="#7BE39A" opacity="0.45" /><circle cx={f(x)} cy={f(y)} r={f(w(2.8))} fill="#2FB463" {...line} strokeWidth={w(1.4)} /></g>; })()}
      </g>
      {/* rail on the roof, wind sensors at the back */}
      {near > 0.4 && <><path d={wayOf(range(9).map((i) => cam(inHead(0.6 - i * 1.4, 1.3, i % 8 ? 3.65 : 2.8))))} fill="none" {...line} strokeWidth="1.6" />{range(7).map((i) => <path key={i} d={wayOf([cam(inHead(-0.8 - i * 1.4, 1.3, 2.8)), cam(inHead(-0.8 - i * 1.4, 1.3, 3.65))])} {...line} strokeWidth="1.4" />)}</>}
      {mast(cam, near > 0.2 ? 0.45 + near * 0.55 : 0.4)}
    </g>
  );

  const lensOpen = Math.max(reach(t, [1, 7, 170, 178], [0, 1, 1, 0]), reach(t, [350, 360], [0, 1]));
  const gearOpen = reach(t, [269, 277, 306, 314], [0, 1, 1, 0]);
  const showYaw = reach(t, [22, 27, 118, 122], [0, 1, 1, 0]);
  const showPitch = t > 118 ? reach(t, [118, 122], [0, 1]) : 0;
  const vaneCam = cameraAt(7.6, inHead(-13.6, 0, 5.1), 0, -1);
  const lensTo = t < 24.5 ? cam(inHead(-13.6, 0, 4.4)) : t < 120 ? cam(inHead(0, 0, -2.8)) : cam(hub);
  const power = clamp01(m.power / 5.6);

  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="turbine-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <linearGradient id="turbine-sky" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2={f(134 + near * 70)}><stop offset="0" stopColor="#7DB9EC" /><stop offset="0.7" stopColor="#D3E9F6" /><stop offset="1" stopColor="#FFEFCB" /></linearGradient>
        {field && <clipPath id="turbine-field"><path d={ground([[-400, -150], [400, -150], [400, 56], [-400, 56]])} /></clipPath>}
        {inside && <><clipPath id="turbine-wall"><rect x={f(edge)} y="0" width="300" height="200" /></clipPath><clipPath id="turbine-open"><rect x="-100" y="0" width={f(edge + 100)} height="200" /></clipPath></>}
      </defs>
      <g clipPath="url(#turbine-frame)">
        <rect x="8" y="8" width="184" height="184" fill="url(#turbine-sky)" />
        <g transform={`translate(${f(-near * 60)} ${f(-near * 30)}) scale(${f(1 + near * 0.6)})`} stroke="none">{CLOUDS.map(([x, y, s], i) => { const u = ((x + m.second * 0.42 + 40) % 270) - 40; return <g key={i} transform={`translate(${f(u)} ${y}) scale(${s})`}><path d="M-19 5 a5.4 5.4 0 0 1 1.6 -10.4 a8.4 8.4 0 0 1 14.6 -4.6 a7 7 0 0 1 12 3.6 a5.8 5.8 0 0 1 7.6 11.4 Z" fill={PAPER} opacity="0.92" /><path d="M-19 5 a5.4 5.4 0 0 1 -3 -4.4 q12 3 21 1.6 t21 -1.4 a5.6 5.6 0 0 1 -3.2 4.2 Z" fill="#C9DFF0" /></g>; })}</g>

        {field && (
          <g transform={land}>
            {/* hills, forest, a village, two more turbines far away */}
            <path d={`M0 ${f(wide([0, 9000, 0])[1])} ${range(21).map((i) => `L${i * 10} ${f(129 + (wide([0, 9000, 0])[1] - 130.9) - 6 - 4 * Math.sin(i * 0.55 + 1) - 2 * Math.sin(i * 1.3))}`).join(" ")} V150 H0 Z`} fill="#A9CBB8" />
            {[[62, 5200, 0.2], [30, 6800, 0.6]].map(([x, y, phase], i) => { const [bx, by] = wide([(x - 96) * (y / 420 + 1) * 1.07, y, 0]); const s = (0.93 * 420) / (420 + y); const q = 150 * s * 2.3; return <g key={i} transform={`translate(${f(bx)} ${f(by - 5)})`} {...line} strokeWidth="0.7"><path d={`M-0.6 5 L-0.35 ${f(-q)} H0.35 L0.6 5 Z`} fill={PAPER} />{range(3).map((j) => <path key={j} d={`M0 0 Q1.2 ${f(-q * 0.25)} 0 ${f(-q * 0.68)} Q-0.3 ${f(-q * 0.3)} 0 0 Z`} fill={PAPER} transform={`translate(0 ${f(-q)}) scale(0.87 1) rotate(${f(m.seen * (0.93 + i * 0.05) + phase * 360 + j * 120)})`} />)}</g>; })}
            <path d={ground([[-9000, 700], [9000, 700], [9000, 9000], [-9000, 9000]])} fill="#8FB86B" />
            {([[-1400, -240, 900, 2200, "#E9CC4E"], [-200, 500, 1000, 1900, "#7FA85A"], [600, 2000, 900, 2100, "#C8B273"], [-600, 60, 520, 860, "#A8C66C"], [100, 700, 540, 880, "#EBD057"], [-900, -330, 330, 700, "#6FA254"], [-320, 700, 250, 520, "#B98F5E"], [340, 900, 250, 700, "#93BE62"], [-600, 600, 62, 250, "#7DB356"]] as [number, number, number, number, string][]).map(([x0, x1, y0, y1, fill], i) => <path key={i} d={ground([[x0, y0], [x1, y0], [x1 * 1.05, y1], [x0 * 1.05, y1]])} fill={fill} stroke="#5E8A4A" strokeWidth="0.6" />)}
            <path d={`M8 137 ${range(26).map((i) => `q${f(1.9)} ${f(-2.6 - rnd(i, 9) * 1.8)} 3.8 0`).join(" ")} V139.4 H8 Z`} fill="#4E8157" transform="translate(74 -2.6)" />
            <g {...line} strokeWidth="0.8" transform="translate(25 141)">{[[0, 0], [7, -1.4], [13, 0.4], [-7, 0.8], [20, -0.8]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path d="M-2.6 0 V-3 H2.6 V0 Z" fill={["#F6EAD2", "#FFFFFF", "#EFD9C0"][i % 3]} /><path d="M-3.3 -3 L0 -5.8 L3.3 -3 Z" fill="#C8553D" /></g>)}<path d="M2.4 -1 V-9 L4.2 -14 L6 -9 V-1 Z" fill="#F6EAD2" /><path d="M2 -8.6 L4.2 -14.6 L6.4 -8.6 Z" fill="#59657A" /></g>
            {/* a tractor ploughs far behind: its speed shows how much the time is squeezed */}
            {(() => { const x = 26 + m.second * 0.62; return <g><path d={`M12 151.6 H${f(x - 6)} L${f(x - 4)} 153.6 H12 Z`} fill="#8A6238" /><g transform={`translate(${f(x)} 152.8)`} {...line} strokeWidth="0.8"><path d="M-6 0 l1.6 -2.2 h2" fill="none" /><path d="M-3 -1 V-3.4 H-2.6 V-6 H0.4 V-3.6 H3.6 V-1 Z" fill="#E5484D" /><path d="M-1.9 -5.2 h1.6 v1.7 h-1.6 Z" fill="#CFE4F2" strokeWidth="0.5" /><circle cx="-1.6" cy="-1.2" r="1.9" fill="#3A4152" /><circle cx="2.8" cy="-0.6" r="1.2" fill="#3A4152" /></g></g>; })()}
            {/* hedge */}
            {range(30).map((i) => { const x = -205 + i * 14 + rnd(i, 11) * 8; const y = 66 + rnd(i, 12) * 10; const r = 3 + rnd(i, 13) * 2.6 + (i < 6 || i > 24 ? 2.4 : 0); const [sx, sy] = wide([x + Math.sin(m.second * 1.6 + i) * 0.25 + (m.wind - 9) * 0.07, y, r * 1.15]); const s = r * 0.8; const [, g0] = wide([x, y, 0]); return sx > 0 && sx < 200 ? <g key={i} {...line} strokeWidth="0.9"><path d={`M${f(sx)} ${f(g0)} V${f(sy)}`} strokeWidth="1.3" /><circle cx={f(sx)} cy={f(sy)} r={f(s)} fill={i % 3 ? "#4E9A57" : "#3E8449"} /><path d={`M${f(sx - s * 0.5)} ${f(sy - s * 0.2)} q${f(s * 0.2)} ${f(-s * 0.4)} ${f(s * 0.6)} ${f(-s * 0.4)}`} stroke="#9CD08C" fill="none" strokeWidth="0.8" /></g> : null; })}
            {/* the rape field; the gust runs through it as a dark wave */}
            <path d={ground([[-400, -150], [400, -150], [400, 56], [-400, 56]])} fill={RAPE} stroke="#5E8A2C" strokeWidth="1" />
            <g clipPath="url(#turbine-field)">
              {strips.map(({ i, v, d }) => { const a = (v - 12) / 5.5; return <path key={i} d={d} fill={a > 0 ? mixHex(RAPE, "#5F8526", Math.min(1, a * 1.3)) : mixHex(RAPE, "#FFF0A0", Math.min(1, -a * 2))} />; })}
              {[-150, -112, -74, -36, 40, 78, 116, 154].map((x) => <path key={x} d={`${ground([[x, -150], [x + 1, -150], [x + 1, 56], [x, 56]])} ${ground([[x + 3.4, -150], [x + 4.4, -150], [x + 4.4, 56], [x + 3.4, 56]])}`} fill="#8FA32E" opacity="0.8" />)}
            </g>
            {plants(false)}
            <g>
              {/* shadow of the whole machine: it turns with the head and sweeps with the blades */}
              <g fill="#26320F" opacity="0.5"><path d={pathOf([shade([-3, 0, 0]), shade([3, 0, 0]), shade(add(top, [1.95, 0, 0])), shade(add(top, [-1.95, 0, 0]))])} /><path d={pathOf(hullOf(rings.flat().map(shade)))} /></g>
              <g fill="#26320F" opacity={f(0.2 + 0.28 * spin)}>{range(3).map((i) => { const s = bladeAt(hub, head, m.seen + i * 120, m.pitch, bend, shade); return <path key={i} d={pathOf([...s.map((q) => q.lead), ...[...s].reverse().map((q) => q.trail)])} />; })}</g>
            </g>
            <path d={ground([[-2, -8], [9, -8], [47, -150], [35, -150]])} fill="#DCCFB2" stroke="#A8966E" strokeWidth="1" /><path d={pathOf(range(28).map((i) => wide([5 + Math.cos((i / 28) * TAU) * 20, -2 + Math.sin((i / 28) * TAU) * 17, 0])))} fill="#DCCFB2" stroke="#A8966E" strokeWidth="1" /><path d={ground([[-2, -8], [9, -8], [47, -150], [35, -150]])} fill="#DCCFB2" /><path d={wayOf([[3, -12], [12, -50], [40, -148]].map(([x, y]) => wide([x, y, 0])))} fill="none" stroke="#C4B48F" strokeWidth="1.2" />
            {/* the shadow goes over the gravel too */}
            <clipPath id="turbine-pad"><path d={pathOf(range(28).map((i) => wide([5 + Math.cos((i / 28) * TAU) * 20, -2 + Math.sin((i / 28) * TAU) * 17, 0])))} /></clipPath><path clipPath="url(#turbine-pad)" d={pathOf([shade([-3, 0, 0]), shade([3, 0, 0]), shade(add(top, [1.95, 0, 0])), shade(add(top, [-1.95, 0, 0]))])} fill="#5B5238" opacity="0.36" />
          </g>
        )}

        {/* tower; from behind, the blades that point away pass on its far side */}
        {behind && blades.filter((b) => !b.close).map(drawBlade)}
        <path d={pathOf(tower(0, 87.5))} fill="#E6E9EC" {...line} strokeWidth={w(3.4)} /><path d={pathOf(tower(0, 87.5, 0.25, 0.94))} fill="#B9C2CC" /><path d={pathOf(tower(0, 87.5, -0.72, -0.35))} fill={PAPER} />
        {field && range(4).map((i) => <path key={i} d={pathOf(tower(i * 3.4, i * 3.4 + 3.4))} fill={["#3F8F4E", "#64AC63", "#93C886", "#C4E2B8"][i]} />)}{field && <path d={pathOf(tower(0, 13.6, 0.25, 0.94))} fill={INK} opacity="0.14" />}
        {[22, 44, 66].map((z) => <path key={z} d={seam(z)} fill="none" stroke="#8C97A6" strokeWidth={w(1.4)} />)}<path d={pathOf(tower(0, 87.5))} fill="none" {...line} strokeWidth={w(3.4)} />
        {field && (() => { const [x, y] = cam([0, -3, 0]); return <g {...line}><path d={`M${f(x - 1.1)} ${f(y - 1.4)} v-2.6 q1.1 -1 2.2 0 v2.6 Z`} fill="#59657A" strokeWidth="0.7" /><path d={`M${f(x - 1.5)} ${f(y - 1.2)} h3 l2.6 1.8 M${f(x + 1.5)} ${f(y - 3)} l2.6 1.8`} fill="none" strokeWidth="0.7" /></g>; })()}
        {near > 0.5 && (() => { const [x, y] = cam([0, 0, 87.5]); const h = 58; const open = f(cut * 1); return inside ? <g opacity={open}><path d={`M${f(x - 9)} ${f(y + 9)} h18 v${h} h-18 Z`} fill="#3B4457" {...line} strokeWidth="1.8" /><path d={`M${f(x - 7)} ${f(y + 9)} v${h} M${f(x - 2.6)} ${f(y + 9)} v${h}`} stroke="#8C97A6" strokeWidth="1" />{range(12).map((i) => <path key={i} d={`M${f(x - 7)} ${f(y + 13 + i * 5)} h4.4`} stroke="#8C97A6" strokeWidth="1" />)}{range(3).map((i) => { const p = range(24).map((j): P2 => [x + 4 + Math.sin(j * 0.36 + (i * TAU) / 3) * (2.4 - j * 0.02), y + 9 + j * 2.6]); return <g key={i}><path d={wayOf(p)} fill="none" {...line} strokeWidth="3" /><path d={wayOf(p)} fill="none" stroke={["#E5684A", "#F2C230", "#3D8BF2"][i]} strokeWidth="1.5" /></g>; })}</g> : null; })()}

        {/* from the front the rotor covers the head, from behind the head covers the rotor */}
        {!behind && blades.filter((b) => !b.close).map(drawBlade)}
        {behind ? <>{hubDrawn}{blades.filter((b) => b.close).map(drawBlade)}{headDrawn}</> : <>{headDrawn}{hubDrawn}{blades.filter((b) => b.close).map(drawBlade)}</>}

        {field && <g transform={land}>{(() => { const c = (x: number, y: number, z: number) => wide([hut[0] + x, hut[1] + y, z]); return <g {...line} strokeWidth="1"><path d={pathOf([c(-3.4, 0, 0), c(3.4, 0, 0), c(3.4, 0, 4.4), c(-3.4, 0, 4.4)])} fill="#5E9E68" /><path d={pathOf([c(-4, 0, 4.3), c(4, 0, 4.3), c(3.4, 3, 5.6), c(-3.4, 3, 5.6)])} fill="#3A4152" /><path d={pathOf([c(-2.6, 0, 0), c(-0.2, 0, 0), c(-0.2, 0, 3.4), c(-2.6, 0, 3.4)])} fill="#437A4E" strokeWidth="0.6" /><path d={pathOf([c(0.8, 0, 1.4), c(3, 0, 1.4), c(1.9, 0, 3.6)])} fill="#F2C230" strokeWidth="0.6" /></g>; })()}{plants(true)}</g>}
        {/* loose leaves fly as fast as the air; in the time lapse they would only flicker */}
        {field && LEAVES.map((l, i) => { const show = t < 24 ? 1 - ease(t, 18, 24) : t > 326 ? ease(t, 332, 344) : 0; if (show < 0.02) return null; const go = ((l.start + (t < 60 ? m.second * 9 : m.second * 12 + Math.max(0, m.wind - 12) * 2)) % 260) - 130; const gusty = clamp01((windThere(go * down[0], go * down[1]) - 9) / 6); const [x, y] = cam([go * down[0] + l.side * down[1], go * down[1] - l.side * down[0] - 30, l.high * (0.5 + gusty * 0.6) + Math.sin(t * 0.12 + i) * 3]); return <path key={i} d="M-1.8 0 Q0 -1.7 1.8 0 Q0 1.7 -1.8 0 Z" transform={`translate(${f(x)} ${f(y)}) rotate(${f(t * (4 + l.size * 4) + i * 50)}) scale(${f(l.size)})`} fill={i % 3 ? "#7DB356" : "#E9803A"} stroke={INK} strokeWidth="0.7" opacity={f(show)} />; })}

        {/* detail windows */}
        <Lens id="turbine-lens" open={lensOpen} to={lensTo}>
          {t < 28 && <g><rect x="-27" y="-27" width="54" height="54" fill="#BFDDF2" /><g><path d={pathOf(hullOf(rings.flat().map(vaneCam)))} fill="#E6E9EC" {...line} strokeWidth="2" />{mast(vaneCam, 0.95)}</g></g>}
          {showYaw > 0 && <g opacity={showYaw}><YawView t={t} /></g>}
          {showPitch > 0 && <g opacity={showPitch}><PitchView t={t} pitch={m.pitch} rpm={m.rpm} gain={t > 300 ? 5 : 1} /></g>}
        </Lens>
        <Lens id="turbine-gears" open={gearOpen} to={cam(onShaft(-3.8, 1.5, 0.5))}><GearView carrier={m.seen} /></Lens>
        {gearOpen > 0.01 && ([[-1, 0.62, 116, `${m.rpm.toFixed(1)} rpm`, "#E5484D"], [-6.4, 0.24, 160, `${Math.round((m.rpm * 97) / 10) * 10} rpm`, "#E9803A"]] as [number, number, number, string, string][]).map(([s, r, x, label, dotFill]) => { const [px, py] = cam(onShaft(s, r, 1.9)); return <g key={x} opacity={gearOpen}><path d={`M${f(px)} ${f(py)} L${x} 146`} {...line} strokeWidth="1.4" /><circle cx={f(px)} cy={f(py)} r="1.8" fill={dotFill} {...line} strokeWidth="1.1" /><rect x={x - 20} y="146" width="40" height="13" rx="3" fill={PAPER} {...line} strokeWidth="2" /><text x={x} y="155.6" textAnchor="middle" fontSize="9.4" {...text}>{label}</text></g>; })}

        {/* instruments */}
        <g transform="translate(14.5 14.5)">
          <rect width="41" height="36" rx="4" fill={PAPER} {...line} strokeWidth="2.2" />
          <path d="M3.4 5 h5.4 a1.6 1.6 0 1 0 -1.4 -2.2 M3.4 7.2 h7 a1.4 1.4 0 1 1 -1.2 2" transform="translate(0 0.6)" fill="none" stroke="#3D8BF2" strokeWidth="1.2" strokeLinecap="round" /><text x="38" y="9.6" textAnchor="end" fontSize="7.4" {...text}>{`${m.wind.toFixed(0)} m/s`}</text>
          <g transform={`translate(7 16) rotate(${f(m.seen)})`}>{range(3).map((i) => <path key={i} d="M0 0 Q1.3 -1.6 0 -4.4" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" transform={`rotate(${i * 120})`} />)}</g><text x="38" y="18.4" textAnchor="end" fontSize="7.4" {...text}>{`${m.rpm.toFixed(1)} rpm`}</text>
          <path d="M7.8 20.8 L4.8 24.6 H6.8 L6 27.4 L9.2 23.4 H7.2 Z" fill={m.power > 0.05 ? "#F2C230" : "#D3D9E2"} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" /><rect x="12" y="21.6" width="26" height="5" rx="1.6" fill="#E4E9F0" stroke={INK} strokeWidth="1" />{power > 0.01 && <rect x="12.6" y="22.2" width={f(24.8 * power)} height="3.8" rx="1.1" fill="#2FB463" />}
          <circle cx="7" cy="31.6" r="2.8" fill="#EEF3FA" stroke={INK} strokeWidth="1" /><path d="M0 0 V-2" transform={`translate(7 31.6) rotate(${f(m.second * 14)})`} stroke="#E5484D" strokeWidth="1" strokeLinecap="round" /><text x="38" y="34" textAnchor="end" fontSize="6.8" {...text}>{`time ×${Math.round(m.factor)}`}</text>
        </g>
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
