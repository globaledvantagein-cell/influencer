import { puff, soft } from "./calm";
import { CAM, CAM_FROM, CAM_TEETH, DOTS, GRAIN, HALF, HUB_TEETH, LOOP, OFF, ON, OVER, PIVOT, REST, RIDE, SPINDLE, TIP, TOUCH, TRACK, TRIP, UP, WAY, armAt, camAt, dotsAt, gearPath, grooveAt, hopAt, liftAt, linkOf, turnAt, waveAt, wrap } from "./recordMotion";
import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * An automatic record player from above: a timer pulls the lever, marks on the platter creep back and stand still when
 * the speed is right, the arm sinks slowly on its oil piston (shown from the side in a round glass); a magnifier shows the needle riding on both walls of the
 * groove while the evening goes by; at the end one turn of a cam wheel lifts the arm and brings it home. Exact loop.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const f = (v: number) => v.toFixed(2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const rad = (deg: number) => (deg * Math.PI) / 180;
const METAL = "#C6CBD1";
const METAL_D = "#8E96A3";
const VINYL = "#17191D";
const LEFT = "#4F9BFF"; // left channel, left wall
const RIGHT = "#FF6B5E";
const S = 0.87;
const RIM = 70.7;
const TAU = Math.PI * 2;
const text = { fontFamily: "Barlow Condensed", fontWeight: "700", stroke: "none" };
const sector = (from: number, to: number, r0: number, r1: number) => { const p = (a: number, r: number) => `${f(Math.cos(rad(a)) * r)} ${f(Math.sin(rad(a)) * r)}`; return `M${p(from, r0)} L${p(from, r1)} A${r1} ${r1} 0 0 1 ${p(to, r1)} L${p(to, r0)} A${r0} ${r0} 0 0 0 ${p(from, r0)} Z`; };

/** The arm in its own frame: pivot in the middle, needle at x 100, the head turned in by 22 degrees. */
const TUBE = "M-4 0 H54 C68 0 72 -7 80 -7.6 C86 -8 88 -5.4 91 -3.8";
const Arm = () => (
  <g>
    <path d="M-31 0 H-4" {...line} strokeWidth="5" /><path d="M-31 0 H-4" stroke={METAL} strokeWidth="2.2" strokeDasharray="1 0.7" />
    <path d={TUBE} fill="none" {...line} strokeWidth="6.2" /><path d={TUBE} fill="none" stroke={METAL} strokeWidth="3.3" strokeLinecap="round" /><path d={TUBE} fill="none" stroke={PAPER} strokeWidth="0.9" strokeLinecap="round" transform="translate(0 -0.7)" />
    <rect x="-27" y="-6.4" width="11" height="12.8" rx="1.6" fill="#3A4152" {...line} strokeWidth="1.8" /><path d="M-24.6 -5 V5 M-22.2 -5 V5" stroke="#6B7488" strokeWidth="0.9" /><rect x="-15.4" y="-5.4" width="3.6" height="10.8" rx="0.8" fill={PAPER} {...line} strokeWidth="1.4" /><path d="M-15 -3.4 h1.8 M-15 -1.2 h2.6 M-15 1 h1.8 M-15 3.2 h2.6" stroke={INK} strokeWidth="0.6" />
    <g transform="translate(100 0) rotate(22)">
      <path d="M-1 -4.4 q5 -4.6 9.6 -4.2" fill="none" {...line} strokeWidth="2.8" /><path d="M-1 -4.4 q5 -4.6 9.6 -4.2" fill="none" stroke={METAL} strokeWidth="1" />
      <path d="M-10.6 -2 L-8 -3.9 H2.4 Q3.6 -3.9 3.6 -2.7 V2.7 Q3.6 3.9 2.4 3.9 H-8 L-10.6 2 Z" fill="#2B3344" {...line} strokeWidth="1.8" /><path d="M-7 -2.2 H1.6" stroke="#6B7488" strokeWidth="1" strokeLinecap="round" /><circle cx="-5.4" cy="0.6" r="0.8" fill={METAL} /><circle cx="-1.6" cy="0.6" r="0.8" fill={METAL} /><path d="M1.6 -1.2 h2.4 v2.4 h-2.4 Z" fill="#E5484D" />
    </g>
  </g>
);

/** Seen from the side: a piston in thick oil lets the arm down. Heights are three times as large as from above. */
const SideView = ({ t, h }: { t: number; h: number }) => {
  const turn = rad(turnAt(t));
  const up = h * 3.4;
  const surface = (x: number) => 11 + 0.7 * Math.sin(turn + x * 0.03);
  return (
    <g>
      <rect x="-32" y="-32" width="64" height="64" fill="#F6E3C3" />
      <path d="M-34 19 H34 V34 H-34 Z" fill="#7A4A2B" {...line} strokeWidth="1.6" />
      <path d={`M-34 ${f(surface(-34))} Q-12 ${f(surface(-16))} 6 ${f(surface(4))} L8 ${f(surface(8) + 1.2)} L6 ${f(surface(4) + 2.4)} H-34 Z`} fill={VINYL} {...line} strokeWidth="1" /><path d="M-34 14.4 H9.4 V18.6 H-34 Z" fill={METAL} {...line} strokeWidth="1.4" /><path d="M-33 16.5 H8.4" stroke={INK} strokeWidth="1.6" strokeDasharray="1.2 1.2" strokeDashoffset={f(-dotsAt(t).turn)} opacity={0.35 + dotsAt(t).seen * 0.65} />
      {/* piston and oil */}
      <path d="M15.4 3 V22 H25.6 V3" fill="#FFFDF6" {...line} strokeWidth="1.6" /><path d={`M16.4 ${f(12.4 - (13.6 - up) * 0.18)} V21 H24.6 V${f(12.4 - (13.6 - up) * 0.18)} Z`} fill="#E9A93A" /><path d={`M17 ${f(19.6 - up * 0.72)} H24 v-2.6 h-7 Z`} fill="#59657A" stroke={INK} strokeWidth="1" /><path d={`M20.5 ${f(17 - up * 0.72)} V${f(0.4 - up)}`} {...line} strokeWidth="2.6" /><path d={`M20.5 ${f(16 - up * 0.72)} V${f(0.4 - up)}`} stroke={METAL} strokeWidth="1" />
      {up > 0 && t > 100 && [18.2, 22.8].map((x, i) => <path key={x} opacity={soft(up, 0, 1.4)} d={`M${x} ${f(18.4 - up * 0.72)} q${i ? 1 : -1} -2 0 -3.6`} fill="none" stroke={PAPER} strokeWidth="0.9" strokeLinecap="round" />)}
      <g transform={`translate(0 ${f(-up)})`}>
        <path d="M15 -0.6 H34" {...line} strokeWidth="2.6" /><path d="M-3 -6.4 L34 -8.8 V-4.6 L-3 -1.8 Z" fill={METAL} {...line} strokeWidth="1.6" /><path d="M-1 -5 L34 -7.4" stroke={PAPER} strokeWidth="1" />
        <path d="M-19 -5.8 L-3 -7.6 V-0.6 L-17 1.4 Z" fill="#2B3344" {...line} strokeWidth="1.6" /><path d="M-19 -5 q-5 -1 -7 -4.6" fill="none" {...line} strokeWidth="1.8" /><path d="M-15.6 0.8 h8.4 v5 h-7 Z" fill="#E5484D" {...line} strokeWidth="1.4" /><path d="M-8.6 5.8 L-13.6 9" {...line} strokeWidth="1.4" /><path d="M-14.6 8 L-13 11.2 L-12 8.4 Z" fill="#D9F0FF" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
      </g>
      {t > TOUCH - 6 && t < TOUCH + 18 && range(4).map((i) => { const q = (t - TOUCH + 6) / 24; const a = rad(200 + i * 46); return <path key={i} d={`M${f(-13 + Math.cos(a) * (2.4 + q * 4))} ${f(10.6 + Math.sin(a) * (2.4 + q * 4))} l${f(Math.cos(a) * 2)} ${f(Math.sin(a) * 2)}`} stroke="#E9803A" strokeWidth="1.2" strokeLinecap="round" opacity={puff(q)} />; })}
    </g>
  );
};

/** Through the magnifier: the record cut across, the groove runs towards us, the needle stands in it on both walls. */
const GrooveView = ({ t }: { t: number }) => {
  const [land, sky, deep] = [8, -50, 95]; // y of the surface at the cut, of the far end, length of the view
  const size = (z: number) => 1 / (1 + z / deep);
  const at = (j: number, z: number) => { const g = grooveAt(t + z / 3 + j * 13.7); return j ? { x: g.x * 0.8, y: g.y * 0.8 } : g; };
  const depths = range(41).map((i) => (i * i) / 4); // 0 to 400, close together near us
  const spot = (x: number, y: number, z: number) => { const k = size(z); return `${f(x * k)} ${f(sky + (land - sky + y) * k)}`; };
  const now = grooveAt(t);
  const hop = hopAt(t);
  const [nx, ny] = [now.x, land + HALF - now.y - RIDE - hop];
  const side = (27 * Math.PI) / 180;
  const [tx, ty] = [TIP * Math.cos(side), TIP * Math.sin(side)];
  const tall = 84;
  const wide = tx + (tall + ty) * Math.tan(side);
  const c = TIP * Math.SQRT1_2;
  const trace = (key: "left" | "right", y: number) => `M${range(67).map((i) => { const x = -58 + i; const g = grooveAt(t + (x - 8) / 1.6); const crack = hopAt(t + (x - 8) / 1.6) * 1.5; return `${x} ${f(y - g[key] * 0.75 - crack)}`; }).join("L")}`;
  const hatch = range(26).map((i) => `M${-80 + i * 8} 70 l24 -70`).join(" ");
  const grain = (GRAIN - t) * 3;
  const grainFrom = spot(grooveAt(GRAIN).x, 4, 0).split(" ").map(Number);
  return (
    <g>
      <rect x="-64" y="-64" width="128" height="128" fill="#8FA2BF" /><path d={`M-64 ${sky + 11} H64 V${land + 1} H-64 Z`} fill="#4A5160" />
      {/* light on the flat land between the grooves */}
      {[-2, -1, 0, 1].map((j) => <path key={j} d={`M${[...depths.map((z) => spot(j * 68 + 28, 0, z)), ...[...depths].reverse().map((z) => spot(j * 68 + 36, 0, z))].join("L")}Z`} fill="#6A7386" />)}
      {[-2, 2, -1, 1, 0].map((j) => {
        const row = depths.map((z) => { const g = at(j, z); const half = HALF - g.y; const x = j * 68 + g.x; return { l: spot(x - half, 0, z), r: spot(x + half, 0, z), v: spot(x, half, z) }; });
        const l = row.map((p) => p.l).join("L");
        const r = row.map((p) => p.r).join("L");
        const v = [...row].reverse().map((p) => p.v).join("L");
        return <g key={j} strokeLinejoin="round"><path d={`M${l}L${v}Z`} fill="#23272F" /><path d={`M${r}L${v}Z`} fill="#98A3B8" /><path d={`M${l}`} fill="none" stroke="#E6EEFA" strokeWidth="1.3" /><path d={`M${r}`} fill="none" stroke="#E6EEFA" strokeWidth="1.3" /></g>;
      })}
      {/* dust lies at the bottom and comes along with the groove */}
      {range(9).map((i) => { const z = (((i * 41 - t * 3) % 360) + 360) % 360; const g = at(0, z); const k = size(z); const [x, y] = spot(g.x + (rnd(i, 1) - 0.5) * 5, HALF - g.y - 2, z).split(" "); return <circle key={i} cx={x} cy={y} r={f((1 + rnd(i, 2) * 1.1) * k)} fill="#D9C7A0" stroke={INK} strokeWidth="0.4" />; })}
      {/* the cut through the record */}
      {(() => { const cut = [-2, -1, 0, 1, 2].map((j) => { const g = at(j, 0); const half = HALF - g.y; const x = j * 68 + g.x; return `L${f(x - half)} ${land} L${f(x - 3)} ${f(land + half - 3)} Q${f(x)} ${f(land + half)} ${f(x + 3)} ${f(land + half - 3)} L${f(x + half)} ${land}`; }).join(" "); const d = `M-180 ${land} ${cut} L180 ${land} V80 H-180 Z`; return <g><Own.clipPath id="record-cut"><path d={d} /></Own.clipPath><path d={d} fill={VINYL} {...line} strokeWidth="2.6" /><Own.path d={hatch} clipPath="url(#record-cut)" stroke="#2B3038" strokeWidth="2" /><path d={d} fill="none" stroke="#7C8AA3" strokeWidth="1" /></g>; })()}
      {/* what the two walls tell: one line of sound for each channel */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={trace("left", 34)} stroke={LEFT} strokeWidth="1.7" /><path d={trace("right", 45.5)} stroke={RIGHT} strokeWidth="1.7" /></g><circle cx="8" cy={f(34 - now.left * 0.75 - hop * 1.5)} r="2" fill={LEFT} stroke={PAPER} strokeWidth="0.9" /><circle cx="8" cy={f(45.5 - now.right * 0.75 - hop * 1.5)} r="2" fill={RIGHT} stroke={PAPER} strokeWidth="0.9" />
      <text x="15" y="36.6" fontSize="8" fill={LEFT} {...text}>left</text><text x="15" y="48.2" fontSize="8" fill={RIGHT} {...text}>right</text>
      {/* grain of dust: it comes down the groove, hits the needle and flies off */}
      {t < GRAIN ? grain < 330 && (() => { const g = at(0, grain); const k = size(grain); const [x, y] = spot(g.x, 4, grain).split(" "); return <path d="M-4 -1 L-2 -3.8 L1.6 -4 L4 -0.8 L2.6 3 L-1.6 3.8 Z" transform={`translate(${x} ${y}) rotate(${f(t * 3)}) scale(${k.toFixed(4)})`} opacity={soft(330 - grain, 0, 50)} fill="#E9C98A" {...line} strokeWidth="1.3" />; })() : t < GRAIN + 26 && (() => { const q = t - GRAIN; return <path d="M-4 -1 L-2 -3.8 L1.6 -4 L4 -0.8 L2.6 3 L-1.6 3.8 Z" transform={`translate(${f(grainFrom[0] + q * 1.7)} ${f(grainFrom[1] - q * 1.9 + q * q * 0.05)}) rotate(${f(GRAIN * 3 + q * 6)})`} opacity={1 - soft(q, 10, 26)} fill="#E9C98A" {...line} strokeWidth="1.3" />; })()}
      {/* the needle: a diamond with a ball end */}
      <g transform={`translate(${f(nx)} ${f(ny)})`}>
        <path d={`M${f(-tx)} ${f(ty)} L${f(-wide)} ${-tall} H${f(wide)} L${f(tx)} ${f(ty)} A${TIP} ${TIP} 0 0 1 ${f(-tx)} ${f(ty)} Z`} fill="#CDEBFA" opacity="0.93" />
        <path d={`M${f(-tx)} ${f(ty)} L${f(-wide)} ${-tall} H${f(-wide * 0.45)} L-3 2 Z`} fill="#F3FBFF" /><path d={`M${f(tx)} ${f(ty)} L${f(wide)} ${-tall} H${f(wide * 0.4)} L5 3 Z`} fill="#93C4E0" /><path d={`M-3 2 L${f(-wide * 0.45)} ${-tall} M5 3 L${f(wide * 0.4)} ${-tall}`} stroke="#6FA6C6" strokeWidth="1" />
        <path d={`M${f(-tx)} ${f(ty)} L${f(-wide)} ${-tall} H${f(wide)} L${f(tx)} ${f(ty)} A${TIP} ${TIP} 0 0 1 ${f(-tx)} ${f(ty)} Z`} fill="none" {...line} strokeWidth="2.6" />
        {hop < 0.2 && [[-1, LEFT], [1, RIGHT]].map(([k, fill]) => <g key={k} transform={`translate(${f(+k * c)} ${f(c)})`}><circle r="3.6" fill="#FFE08A" opacity="0.7" /><circle r="2" fill={fill as string} stroke={INK} strokeWidth="0.9" /></g>)}
      </g>
      {/* each wall moves at 45 degrees */}
      {([[-1, LEFT], [1, RIGHT]] as [number, string][]).map(([k, fill]) => <path key={k} d="M-7.6 0 L-3.6 -3 V-1 H3.6 V-3 L7.6 0 L3.6 3 V1 H-3.6 V3 Z" transform={`translate(${k * 34} 22) rotate(${k * 45})`} fill={fill} {...line} strokeWidth="1.2" />)}
    </g>
  );
};

export const RecordObject: Draw = ({ t: time }) => {
  const t = wrap(time);
  const turn = turnAt(t);
  const arm = armAt(t);
  const lift = liftAt(t);
  const wave = waveAt(t);
  const h = lift + wave;
  const dots = dotsAt(t);
  const q = 149.6 - arm;
  const needle = [PIVOT[0] + 100 * Math.cos(rad(q)), PIVOT[1] + 100 * Math.sin(rad(q))];
  const plays = soft(t, TOUCH, TOUCH + 18) * (1 - soft(t, TRIP - 14, TRIP + 4));

  // --- the view: the whole player always stays in sight, it only comes a little nearer
  const close = reach(t, [92, 114, 148, 172], [0, 1, 1, 0]);
  const wheel = reach(t, [322, 344, 434, 456], [0, 1, 1, 0]);
  const zoom = S * (1 + close * 0.03 + wheel * 0.03);
  const base = [100, 119.8]; // this point of the player is in the middle of the picture
  const [ox, oy] = [100 - base[0] * zoom, 100 - base[1] * zoom];
  const onPanel = ([x, y]: number[]) => [ox + x * zoom, oy + y * zoom];

  // --- light: dusk, lamp, night; before the loop ends the lamp goes out and the day passes
  const lamp = reach(t, [2, 14, 434, 450], [0, 1, 1, 0]);
  const night = reach(t, [180, 300, 448, LOOP], [0.42, 0.84, 0.84, 0.42]);
  const pull = reach(t, [4, ON, ON + 6, ON + 26], [0, 1, 1, 0]);
  const lever = reach(t, [4, ON, OFF - 4, OFF + 12], [0, 1, 1, 0]);
  const dial = -5 * (1 - reach(t, [4, ON], [0, 1])) + 5 * reach(t, [180, 300], [0, 1]) + 350 * reach(t, [440, LOOP], [0, 1]);
  const pilot = soft(t, ON - 4, ON + 12) * (1 - soft(t, OFF - 8, OFF + 8));

  const side = reach(t, [92, 112, 146, 166], [0, 1, 1, 0]);
  const magnify = reach(t, [178, 194, 286, 300], [0, 1, 1, 0]);
  const look = reach(t, [326, 342, 436, 450], [0, 1, 1, 0]);
  const cam = camAt(t);
  const link = linkOf(arm);
  const tripped = soft(t, TRIP - 14, TRIP) * (1 - soft(t, TRIP + 2, TRIP + 20));
  const [bigX, bigY] = [(100 - onPanel(needle)[0]) * magnify + onPanel(needle)[0], (91 - onPanel(needle)[1]) * magnify + onPanel(needle)[1]];

  const label = (
    <g>
      <circle r="22.5" fill="#E88B2E" {...line} strokeWidth="1.6" /><path d={sector(100, 260, 0.1, 22)} fill="#F6E3C3" />
      <circle cx="11.5" cy="-2" r="5.6" fill="#F6E3C3" stroke={INK} strokeWidth="1" />{range(8).map((i) => <path key={i} d="M0 -7 V-8.8" transform={`translate(11.5 -2) rotate(${i * 45})`} stroke="#F6E3C3" strokeWidth="1.5" strokeLinecap="round" />)}
      <path d="M-16 -4.6 H-5.4 M-18 0 H-5.4 M-16 4.6 H-5.4" stroke="#C4472C" strokeWidth="2.5" strokeLinecap="round" /><circle r="20.6" fill="none" stroke="#A85A18" strokeWidth="0.7" />
    </g>
  );

  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="record-look"><circle cx="118" cy="79" r={f(55 * look)} /></Own.clipPath>
        <Own.clipPath id="record-side"><circle r="32" /></Own.clipPath><Own.clipPath id="record-big"><circle r="60" /></Own.clipPath>
        <Own.radialGradient id="record-pool" gradientUnits="userSpaceOnUse" cx="146" cy="62" r="150"><stop offset="0" stopColor="#FFD27A" stopOpacity="0.32" /><stop offset="0.5" stopColor="#FFB44A" stopOpacity="0.12" /><stop offset="1" stopColor="#FFB44A" stopOpacity="0" /></Own.radialGradient>
        <Own.radialGradient id="record-night" gradientUnits="userSpaceOnUse" cx="126" cy="86" r="142"><stop offset="0" stopColor="#141B3A" stopOpacity="0" /><stop offset="0.42" stopColor="#141B3A" stopOpacity="0.14" /><stop offset="1" stopColor="#0E1430" stopOpacity="0.94" /></Own.radialGradient>
      </defs>
      <g>
        <g transform={`translate(${f(ox)} ${f(oy)}) scale(${zoom.toFixed(4)})`}>
          {/* record sleeve, half under the player; cable of the loudspeaker */}
          <path d="M56 206 C70 206 60 188 72 176" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <g transform="translate(102 175) rotate(-7)"><path d="M-33 -22 H33 V44 H-33 Z" fill={INK} opacity="0.22" transform="translate(3 3)" /><path d="M-33 -22 H33 V44 H-33 Z" fill="#2E8C8A" {...line} strokeWidth="2.6" /><circle cx="13" cy="26" r="12" fill="#F6E3C3" /><circle cx="13" cy="26" r="7.8" fill="#E88B2E" /><path d="M-27 22 H-6 M-27 29 H-10 M-27 36 H-15" stroke="#F6E3C3" strokeWidth="2.6" strokeLinecap="round" /><path d="M-33 -22 H33" stroke="#7FC4BC" strokeWidth="1.2" /></g>
          {/* loudspeaker: rings of sound rise from the cloth */}
          {(() => { const beat = plays * 0.7 * Math.sin((t * TAU) / 40); return <g transform="translate(34 202)"><rect x="-26" y="-21" width="52" height="38" rx="4" fill={INK} opacity="0.22" transform="translate(3 3)" /><rect x="-26" y="-21" width="52" height="38" rx="4" fill="#8A5530" {...line} strokeWidth="2.8" /><rect x="-22" y="-17" width="44" height="30" rx="3" fill="#E6D3AC" {...line} strokeWidth="1.4" /><path d={range(10).map((i) => `M${-20 + i * 4.4} -16 V12 M-21 ${-15 + i * 3} H21`).join(" ")} stroke="#C9B07E" strokeWidth="0.8" /><circle cy="-2" r={f(11.5 + beat)} fill="none" stroke="#A5895A" strokeWidth="1.6" /><circle cy="-2" r={f(4.6 + beat * 1.4)} fill="#A5895A" opacity="0.7" /></g>; })()}
          {/* the box of walnut, its lid open at the back */}
          <rect x="3" y="21" width="190" height="158" rx="6" fill={INK} opacity="0.25" transform="translate(4 5)" /><rect x="3" y="21" width="190" height="158" rx="6" fill="#7A4A2B" {...line} strokeWidth="3.6" /><path d="M8 25.5 H188" stroke="#A56C42" strokeWidth="1.6" strokeLinecap="round" /><path d={range(9).map((i) => `M8 ${36 + i * 17} q46 ${i % 2 ? 5 : -5} 92 0 t90 0`).join(" ")} fill="none" stroke="#643A20" strokeWidth="1.3" />
          <path d="M6 17.4 H190 V23.4 H6 Z" fill="#BFD8E6" opacity="0.85" {...line} strokeWidth="1.8" /><path d="M14 19.4 H120 M126 19.6 l9 1.6" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" />{[30, 164].map((x) => <rect key={x} x={x} y="18.6" width="10" height="7" rx="1.4" fill={METAL} {...line} strokeWidth="1.4" />)}

          {/* platter with its marks, record, light that stands still, label that turns */}
          <g transform={`translate(${SPINDLE[0]} ${SPINDLE[1]})`}>
            <circle r="73.4" fill={INK} opacity="0.35" transform="translate(1.6 2)" /><circle r="72.8" fill={METAL} {...line} strokeWidth="2" />
            <circle r={RIM} fill="none" stroke="#6B7280" strokeWidth="2.5" opacity={f(0.62 * (1 - dots.seen))} />
            <circle r={RIM} fill="none" stroke={INK} strokeWidth="2.5" pathLength={DOTS * 2} strokeDasharray="0.86 1.14" transform={`rotate(${dots.turn.toFixed(3)})`} opacity={f(dots.seen)} />
            <circle r="68" fill={VINYL} {...line} strokeWidth="1.6" />{range(20).map((i) => <circle key={i} r={27.4 + i * 1.98} fill="none" stroke="#2A2E36" strokeWidth="0.7" />)}{[27, 35.6, 43.4, 51, 58.6].map((r) => <circle key={r} r={r} fill="none" stroke="#0A0B0D" strokeWidth="1.7" />)}<circle r="66.6" fill="none" stroke="#454C59" strokeWidth="0.8" />
            {[-40, 140].map((a) => <g key={a} transform={`rotate(${a})`}><path d={sector(-17, 17, 24.4, 66)} fill="#AFC3E4" opacity="0.13" /><path d={sector(-10, 10, 24.4, 66)} fill="#C7D7F0" opacity="0.18" /><path d={sector(-4, 4, 24.4, 66)} fill={PAPER} opacity="0.3" /><path d={sector(-13, -10, 24.4, 66)} fill="#FF9A6B" opacity="0.22" /><path d={sector(10, 13, 24.4, 66)} fill="#7BE3C4" opacity="0.2" /></g>)}
            <g transform={`rotate(${f(turn)})`}>{label}<path d="M40 22 q5 -4 9 0 t6 4" fill="none" stroke="#E6D9C2" strokeWidth="0.8" strokeLinecap="round" /><circle cx="-34" cy="30" r="0.8" fill="#C9CFDA" /><circle cx="-12" cy="-52" r="0.7" fill="#C9CFDA" /></g>
            <circle r="2.6" fill={METAL} {...line} strokeWidth="1.2" /><circle cx="-0.7" cy="-0.7" r="0.8" fill={PAPER} />
          </g>

          {/* cut open: the wheels that move the arm */}
          {look > 0.01 && (
            <g>
              <Own.g clipPath="url(#record-look)">
                <rect x="55" y="10" width="140" height="140" fill="#304A82" /><path d={range(15).map((i) => `M${56 + i * 9} 10 V150 M55 ${14 + i * 9} H195`).join(" ")} stroke="#3E5A96" strokeWidth="0.7" />
                <circle cx={SPINDLE[0]} cy={SPINDLE[1]} r="68" fill="none" stroke="#86A3DE" strokeWidth="1" strokeDasharray="3 2.4" /><g transform={`translate(${SPINDLE[0]} ${SPINDLE[1]}) rotate(${f(turn)})`}><circle r="22.5" fill="#45659E" stroke="#86A3DE" strokeWidth="1" />
                  <path d={gearPath(HUB_TEETH, 14, 1.35)} fill="#D6A544" {...line} strokeWidth="1.3" /><circle r="9" fill="none" stroke="#8F6A22" strokeWidth="1.4" />{range(4).map((i) => <circle key={i} cx="6" r="2" fill="#304A82" stroke={INK} strokeWidth="0.8" transform={`rotate(${i * 90 + 20})`} />)}<circle cx="11" r="1.2" fill="#E5484D" /></g><circle cx={SPINDLE[0]} cy={SPINDLE[1]} r="2.6" fill={METAL} {...line} strokeWidth="1.2" />
                {/* cam wheel: track for the swing, yellow rise for the lift */}
                <g transform={`translate(${f(CAM[0])} ${f(CAM[1])})`}><g transform={`rotate(${f(-cam)})`}><path d={gearPath(CAM_TEETH, 17, 1.35, CAM_FROM, WAY + 180, 4)} fill="#C6CBD1" {...line} strokeWidth="1.3" /><path d={TRACK} fillRule="evenodd" fill="#3A4660" stroke={INK} strokeWidth="0.9" /><path d={sector(70 + UP / 2, 70 + OVER + 22, 13.9, 15.2)} fill="#F2C230" stroke={INK} strokeWidth="0.7" /></g><circle r="2" fill={INK} /></g>
                {/* pawl that pushes the wheel in; switch of the motor */}
                {(() => { const a = rad(70); const [x, y] = [CAM[0] + Math.cos(a) * 14.6, CAM[1] + Math.sin(a) * 14.6]; const raised = clamp01(lift / 4); return <g><path d={`M${f(x)} ${f(y)} L${f(x + 14)} ${f(y + 15)}`} {...line} strokeWidth="4" /><path d={`M${f(x)} ${f(y)} L${f(x + 14)} ${f(y + 15)}`} stroke={METAL} strokeWidth="1.7" strokeLinecap="round" /><circle cx={f(x)} cy={f(y)} r={f(1.9 + raised * 0.9)} fill="#F2C230" {...line} strokeWidth="1.1" /><g transform={`translate(${f(x + 14)} ${f(y + 15)})`}><circle r="5" fill="#59657A" {...line} strokeWidth="1.5" /><path d={`M0 ${f(3 - raised * 2)} V${f(-0.4 - raised * 3)} m-2 2 l2 -2.4 l2 2.4`} fill="none" stroke={raised > 0.5 ? "#7BE39A" : "#C6CBD1"} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></g></g>; })()}
                <g transform={`rotate(${f(-14 * tripped)} 96 52)`}><path d="M96 52 L99.6 65.6" {...line} strokeWidth="4" /><path d="M96 52 L99.6 65.6" stroke="#E5484D" strokeWidth="1.8" strokeLinecap="round" /></g><path d={`M96 52 L${f(link.crank[0])} ${f(link.crank[1])}`} stroke="#7C93C9" strokeWidth="1" strokeDasharray="1.6 1.8" /><circle cx="96" cy="52" r="2.2" fill={METAL} {...line} strokeWidth="1.2" />
                {/* rod from the pin in the track to the crank of the arm */}
                {(() => { const a = rad(WAY); const [x, y] = [CAM[0] + Math.cos(a) * link.pin, CAM[1] + Math.sin(a) * link.pin]; return <g><path d={`M${f(CAM[0] + Math.cos(a) * 3)} ${f(CAM[1] + Math.sin(a) * 3)} L${f(CAM[0] + Math.cos(a) * 25)} ${f(CAM[1] + Math.sin(a) * 25)}`} stroke="#8FA6DA" strokeWidth="0.9" strokeDasharray="2 1.6" /><path d={`M${f(x)} ${f(y)} L${f(link.crank[0])} ${f(link.crank[1])} L${PIVOT[0]} ${PIVOT[1]}`} fill="none" {...line} strokeWidth="4.8" /><path d={`M${f(x)} ${f(y)} L${f(link.crank[0])} ${f(link.crank[1])} L${PIVOT[0]} ${PIVOT[1]}`} fill="none" stroke="#7FC4BC" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" /><circle cx={f(x)} cy={f(y)} r="1.9" fill="#E5484D" {...line} strokeWidth="1.1" /><circle cx={f(link.crank[0])} cy={f(link.crank[1])} r="1.9" fill="#F2C230" {...line} strokeWidth="1.1" /></g>; })()}
              </Own.g>
              <circle cx="118" cy="79" r={f(55 * look)} fill="none" {...line} strokeWidth="3" /><circle cx="118" cy="79" r={f(55 * look - 2 * look)} fill="none" stroke={METAL} strokeWidth="1" />
            </g>
          )}

          {/* knobs and lever at the right */}
          <g transform="translate(176 118)"><circle r="7" fill={METAL_D} {...line} strokeWidth="1.8" /><circle r="4.6" fill={METAL} stroke={INK} strokeWidth="0.9" /><path d="M0 -1 V-4" stroke={INK} strokeWidth="1.4" strokeLinecap="round" transform="rotate(-38)" /><path d="M-6.6 -7 l1.2 1.4 M6.6 -7 l-1.2 1.4" stroke="#F6E3C3" strokeWidth="1.3" strokeLinecap="round" /></g>
          <circle cx="176" cy="135" r="2.7" fill={pilot > 0.5 ? "#4CD07A" : "#2B5A3C"} {...line} strokeWidth="1.3" /><circle cx="176" cy="135" r="5.6" fill="#7BE39A" opacity={f(0.3 * pilot)} />
          <g transform="translate(176 155)"><rect x="-3" y="-10.5" width="6" height="21" rx="3" fill="#2B2F3A" {...line} strokeWidth="1.5" /><g transform={`translate(0 ${f(-6.6 + lever * 12.4)})`}><path d="M-7 -2.6 H7 V2.6 H-7 Z" fill="#E5484D" {...line} strokeWidth="1.6" /><path d="M-5 -1 H5" stroke="#FF9A8F" strokeWidth="1" /></g></g>
          {/* lamp that shines on the marks */}
          <g transform="translate(150.4 137)"><path d="M-5 -3.4 L-13 -2 L-12 7 L-4 4.6 Z" fill="#FFB04A" opacity={f(0.45 * pilot)} /><rect x="-6" y="-5" width="11" height="10" rx="2" fill="#3A4152" {...line} strokeWidth="1.5" transform="rotate(-22)" /><circle cx="-1.4" cy="0.4" r="2" fill={pilot > 0.5 ? "#FFB04A" : "#7A5A34"} stroke={INK} strokeWidth="0.9" /></g>

          {/* arm: rest, bearing, shadow, then the arm itself; height shows in the shadow */}
          <g transform={`translate(${f(PIVOT[0] + 62 * Math.cos(rad(149.6 - REST)))} ${f(PIVOT[1] + 62 * Math.sin(rad(149.6 - REST)))}) rotate(7)`}><path d="M-6 -4.6 H8 V4.6 H-6 Z" fill="#3A4152" {...line} strokeWidth="1.6" /></g>
          <circle cx={PIVOT[0]} cy={PIVOT[1]} r="14" fill={METAL_D} {...line} strokeWidth="2" /><circle cx={PIVOT[0]} cy={PIVOT[1]} r="11.4" fill={METAL} stroke={INK} strokeWidth="0.9" />{range(12).map((i) => <path key={i} d="M0 -10.6 V-9" stroke={INK} strokeWidth="0.7" transform={`translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${i * 30})`} />)}
          <g transform={`translate(${PIVOT[0]} ${PIVOT[1]})`}><path d={sector(84, 150, 17, 20.4)} fill="#3A4152" {...line} strokeWidth="1.4" /></g>
          <g transform={`translate(${f(PIVOT[0] - 1.4 - h * 1.25)} ${f(PIVOT[1] + 1.8 + h * 1.6)}) rotate(${f(q)})`} opacity="0.36"><path d={`M-31 0 H-4 ${TUBE.slice(5)}`} fill="none" stroke={INK} strokeWidth="5.6" strokeLinecap="round" /><path d="M-27 -6 H-12 V6 H-27 Z" fill={INK} /><path d="M-11 -4 H4 V4 H-11 Z" fill={INK} transform="translate(100 0) rotate(22)" /></g>
          <g transform={`translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${f(q)})`}><g transform={`scale(${(1 + h * 0.004).toFixed(4)})`}><Arm /></g></g>
          <circle cx={PIVOT[0]} cy={PIVOT[1]} r="6.6" fill="#59657A" {...line} strokeWidth="1.8" /><circle cx={PIVOT[0]} cy={PIVOT[1]} r="3" fill={METAL} stroke={INK} strokeWidth="1" /><path d={`M${PIVOT[0] - 1.8} ${PIVOT[1]} h3.6`} stroke={INK} strokeWidth="0.9" transform={`rotate(${f(q)} ${PIVOT[0]} ${PIVOT[1]})`} />
          {/* thread with a small weight pulls the arm outwards */}
          {(() => { const a = rad(q + 150); const [x, y] = [PIVOT[0] + Math.cos(a) * 9, PIVOT[1] + Math.sin(a) * 9]; const slack = (arm - 13.5) * 0.09; return <g><path d={`M${f(x)} ${f(y)} L180 40 L184.4 ${f(47 + slack)}`} fill="none" stroke={PAPER} strokeWidth="0.8" /><circle cx="180" cy="40" r="1.7" fill={METAL} stroke={INK} strokeWidth="0.9" /><circle cx="184.4" cy={f(49 + slack)} r="2.7" fill="#D6A544" {...line} strokeWidth="1.2" /></g>; })()}
          {/* clip of the rest closes over the arm */}
          {(() => { const [x, y] = [PIVOT[0] + 62 * Math.cos(rad(149.6 - REST)), PIVOT[1] + 62 * Math.sin(rad(149.6 - REST))]; const shut = reach(t, [16, 34, 424, 442], [1, 0, 0, 1]); return <g transform={`translate(${f(x + 6)} ${f(y)}) rotate(${f(7 - (1 - shut) * 78)})`}><path d="M0 0 H-12" {...line} strokeWidth="3.8" /><path d="M0 0 H-12" stroke="#E5484D" strokeWidth="1.7" strokeLinecap="round" /><circle r="2" fill={METAL} {...line} strokeWidth="1" /></g>; })()}

          {/* light on the player: a warm pool, towards night darker at the edges */}
          <g><Own.rect x="3" y="21" width="190" height="158" rx="6" fill="url(#record-pool)" opacity={f(lamp)} /><Own.rect x="3" y="21" width="190" height="158" rx="6" fill="url(#record-night)" opacity={f(lamp * night * 0.5)} /><rect x="3" y="21" width="190" height="158" rx="6" fill="#18214A" opacity={f((1 - lamp) * night * 0.4)} /></g>

          {/* 24-hour timer: its yellow pin pulls the lever by a cord */}
          <path d={`M175 189.5 L176 ${f(149 + lever * 12.4)}`} {...line} strokeWidth="2.4" /><path d={`M175 189.5 L176 ${f(149 + lever * 12.4)}`} stroke="#F6E3C3" strokeWidth="1" />
          <g transform="translate(168 202.4) scale(0.86)">
            <circle r="19.5" fill={INK} opacity="0.25" transform="translate(3 3)" /><circle r="19.5" fill="#F4F1EA" {...line} strokeWidth="2.8" />
            <g transform={`rotate(${f(dial)})`}><path d={sector(-90, 90, 0.1, 14.6)} fill="#2F4B8F" /><path d={sector(90, 270, 0.1, 14.6)} fill="#F9D56E" /><circle cx="-7.5" r="2.8" fill="#FFF3C4" stroke="#C98B1D" strokeWidth="1" /><path d="M8.6 -3.2 A3.4 3.4 0 1 0 10.6 2.4 A4 4 0 0 1 8.6 -3.2 Z" fill="#FFF3C4" />{range(24).map((i) => <path key={i} d={`M0 -14.6 V${i % 6 ? -13 : -11.4}`} stroke={INK} strokeWidth={i % 6 ? 0.7 : 1.3} transform={`rotate(${i * 15})`} />)}<path d="M0 -14.4 V-18" {...line} strokeWidth="3.6" /><path d="M0 -14.6 V-17.8" stroke="#F2C230" strokeWidth="1.8" strokeLinecap="round" /></g>
            <circle r="3" fill="#E5484D" {...line} strokeWidth="1.3" /><g transform={`translate(8 -15) rotate(${f(26 * pull)})`}><path d="M-9 -2.4 H0" {...line} strokeWidth="3.4" /><path d="M-9 -2.4 H0" stroke={METAL} strokeWidth="1.4" strokeLinecap="round" /><circle r="2.6" fill={METAL_D} {...line} strokeWidth="1.2" /></g>
          </g>
        </g>

        {/* sound runs out over the page */}
        {plays > 0 && side < 0.9 && range(3).map((i) => { const p = ((t - TOUCH + i * 12) % 36) / 36; const [x, y] = onPanel([34, 200]); return <circle key={i} cx={f(x)} cy={f(y)} r={f(8 + p * 22)} fill="none" stroke="#E88B2E" strokeWidth={f(2.2 - p * 1.4)} opacity={f(plays * (1 - side) * Math.sin(Math.PI * Math.min(1, p * 1.05)) * 0.75)} />; })}

        {/* side view of the slow landing */}
        {side > 0.01 && <g><path d={`M56 128 L${onPanel(needle).map(f).join(" ")}`} {...line} strokeWidth="2" opacity={f(side)} /><g transform={`translate(56 128) scale(${(side * 1.4).toFixed(4)})`}><circle r="32" fill={PAPER} /><Own.g clipPath="url(#record-side)"><SideView t={t} h={h} /></Own.g><circle r="33" fill="none" {...line} strokeWidth="6" /><circle r="33" fill="none" stroke="#D6A544" strokeWidth="3" /><path d="M-26.6 -9 A28 28 0 0 1 -10 -26.2" fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" /></g></g>}
        {/* magnifier over the needle */}
        {magnify > 0.01 && <g><path d={`M${f(bigX)} ${f(bigY)} L${onPanel(needle).map(f).join(" ")}`} {...line} strokeWidth="2" /><g transform={`translate(${f(bigX)} ${f(bigY)}) scale(${magnify.toFixed(4)})`}><circle r="68" fill={INK} opacity="0.25" transform="translate(3 4)" /><Own.g clipPath="url(#record-big)"><GrooveView t={t} /></Own.g><circle r="62.5" fill="none" {...line} strokeWidth="9" /><circle r="62.5" fill="none" stroke="#D6A544" strokeWidth="4.6" /><path d="M-59 -21 A62.6 62.6 0 0 1 -27 -56.4" fill="none" stroke="#FFF0C4" strokeWidth="1.6" strokeLinecap="round" /><rect x="-32" y="70" width="64" height="14" rx="4" fill={PAPER} {...line} strokeWidth="2.2" /><text y="80.4" textAnchor="middle" fontSize="9.6" fill={INK} {...text}>1000 × slower</text></g></g>}
      </g>
    </g>
  );
};
