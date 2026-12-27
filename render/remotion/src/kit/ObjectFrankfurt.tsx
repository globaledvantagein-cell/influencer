import React from "react";
import { blend, lamp, soft, toAndFro } from "./calm";
import { Bird, Cloud, PlateBase, Prism, RoundTree, Waves, arch, frontWall, rect, ribOf, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView, cutTo } from "./paperShapes";
import { Block, Line, Turned } from "./SolidParts";
import { type Ring, growFrom, growUp } from "./solidShapes";

/**
 * Frankfurt: the bank towers as a model. They shoot up one after another, each with its own crown, windows switch on
 * floor by floor, a lift runs up its shaft, a plane crosses from cloud to cloud, the old bridge stands in the Main.
 */
const [SAND, SAND_D, SAND_L] = ["#C8553D", "#8F3626", "#E58D77"];
const [ROSE, ROSE_D, ROSE_L] = ["#C9806B", "#96533F", "#E8AD9B"];
const [GLASS, GLASS_D, GLASS_L] = ["#6FA0E8", "#3E6FC4", "#CFE2FF"];
const NAVY = "#23355F";
const LIT = "#FFD970";
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 15, far: 900, at: [101, 167], turn: 19, zoom: 0.98 });
const GROUND = 7;

/** Rows of windows on one face. They go on from below after `from`, later each one follows its own slow rhythm. */
const Windows: React.FC<{ on: Wall; box: [u0: number, z0: number, u1: number, z1: number]; cols: number; rows: number; t: number; from: number; isDark?: boolean; fill?: number; tall?: number; seed?: number; glass?: string }> = ({ on, box: [u0, z0, u1, z1], cols, rows, t, from, isDark, fill = 0.6, tall = 0.62, seed = 0, glass = NAVY }) => {
  const [du, dz] = [(u1 - u0) / cols, (z1 - z0) / rows];
  return (
    <>
      {Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const k = (r * 5 + c * 3 + seed) % 11;
        const glow = soft(t, from + r * 1.4 + c, from + 12 + r * 1.4 + c) * soft(lamp(t + k * 41, 451), 0.22, 0.8);
        const [a, b] = [u0 + du * (c + (1 - fill) / 2), z0 + dz * (r + (1 - tall) / 2)];
        return <Line key={`${r}-${c}`} dots={rect(on, a, b, a + du * fill, b + dz * tall)} fill={blend(glow * (isDark ? 0.75 : 1), glass, LIT)} />;
      }))}
    </>
  );
};
/** Stands on the ground and grows out of it between the ticks `from` and `from` + 26. */
const Rise: React.FC<{ spot: [number, number]; t: number; from: number; children: React.ReactNode }> = ({ spot: [x, y], t, from, children }) => (soft(t, from, from + 26) > 0.01 ? <g {...growUp(soft(t, from, from + 26), at(x, y, GROUND)[1])}>{children}</g> : null);
const Beacon = ({ x, y, z, t }: { x: number; y: number; z: number; t: number }) => { const [u, v] = at(x, y, z); return <circle cx={f(u)} cy={f(v)} r="2.2" fill={blend(lamp(t, 62), RED_D, "#FF5A60")} stroke={INK} strokeWidth="1.3" />; };
const Mast = ({ x, y, z0, z1 }: { x: number; y: number; z0: number; z1: number }) => {
  const step = (z1 - z0) / 5;
  return (
    <>
      <Line dots={[at(x, y, z0), at(x, y, z1)]} isOpen stroke={INK} width={5} cap="butt" /><Line dots={[at(x, y, z0), at(x, y, z1)]} isOpen stroke={PAPER} width={2} cap="butt" />
      {[0, 2, 4].map((i) => <Line key={i} dots={[at(x, y, z0 + i * step), at(x, y, z0 + (i + 1) * step)]} isOpen stroke={RED} width={2} cap="butt" />)}
    </>
  );
};

/** The fair tower: a red stone shaft with a stepped edge, a round drum, a glass pyramid. */
const PencilTower = ({ t }: { t: number }) => {
  const [x, y, w, z1] = [-84, 34, 27, 88];
  const [front, right] = [frontWall(at, y), sideWall(at, x + w)];
  const [cx, cy] = [x + w / 2, y + w / 2];
  const rose = tonesOf(ROSE, ROSE_D, ROSE_L);
  return (
    <>
      <Turned cx={at(cx, cy, 0)[0]} profile={[[12.4, at(cx, cy, z1 + 12)[1]], [12.4, at(cx, cy, z1)[1]]]} flat={0.26} fill={ROSE} dark={ROSE_D} light={ROSE_L} line={3.2} />
      {[-58, -30, -2, 26, 54].map((a) => { const s = Math.sin((a * Math.PI) / 180) * 12.2; const c = Math.cos((a * Math.PI) / 180) * 12.2 * 0.26; const [u, v] = at(cx, cy, z1 + 4); const wide = 1.7 * Math.cos((a * Math.PI) / 180); return <Line key={a} dots={[[u + s - wide, v + c], [u + s + wide, v + c], [u + s + wide, v + c - 5], [u + s - wide, v + c - 5]]} fill={NAVY} />; })}
      <Prism on={at} ground={[[x + 1.6, y + 1.6], [x + w - 1.6, y + 1.6], [x + w - 1.6, y + w - 1.6], [x + 1.6, y + w - 1.6]]} z0={z1 + 10} z1={z1 + 33} narrow={0.03} fill="#D4574B" dark={RED_D} light="#F0968C" line={3.4} inner={1.3}>
        {() => [0.3, 0.6].map((q) => { const s = (w / 2 - 1.6) * (1 - q * 0.97); const z = z1 + 10 + 23 * q; return <Line key={q} dots={[at(cx - s, cy - s, z), at(cx + s, cy - s, z), at(cx + s, cy + s, z)]} isOpen stroke={INK} width={0.9} />; })}
      </Prism>
      <Block on={at} at={[x, y, GROUND]} size={[w, w, z1 - GROUND]} tones={rose} line={3.6} inner={1.3} />
      {[front, right].map((on, i) => { const u = i ? y : x; return <React.Fragment key={i}>{[[u + 0.6, u + 4], [u + w - 4, u + w - 0.6]].map(([a, b]) => <Line key={a} dots={rect(on, a, GROUND + 0.6, b, z1 - 0.7)} fill={i ? "#854835" : "#B86F5A"} />)}<Windows on={on} box={[u + 4.4, 30, u + w - 4.4, z1 - 2]} cols={4} rows={9} t={t} from={26} isDark={i > 0} seed={i * 4} /></React.Fragment>; })}
    </>
  );
};

/** The highest one: three white slabs of different height round a glass core, a mast, a lift that runs at its edge. */
const HighTower = ({ t }: { t: number }) => {
  const [x, y] = [-40, 26];
  const white = tonesOf("#EDF0F6", "#A9B4C8", PAPER);
  const lift = GROUND + 30 + toAndFro(t - 46, 105) * 48;
  const [front, right] = [frontWall(at, y), sideWall(at, x + 38)];
  return (
    <>
      <Mast x={x + 19} y={y + 16} z0={104} z1={128} /><Beacon x={x + 19} y={y + 16} z={129.6} t={t} />
      <Block on={at} at={[x + 10, y + 6, GROUND]} size={[18, 20, 104 - GROUND]} tones={white} line={3.4} inner={1.2} />
      <Line dots={rect(frontWall(at, y + 6), x + 11, 97, x + 27, 101)} fill={YELLOW} stroke={INK} width={0.9} /><Line dots={rect(sideWall(at, x + 28), y + 7, 97, y + 25, 101)} fill="#D29A1E" stroke={INK} width={0.9} />
      <Block on={at} at={[x, y, GROUND]} size={[14, 24, 88 - GROUND]} tones={white} line={3.2} inner={1.2} /><Block on={at} at={[x + 24, y, GROUND]} size={[14, 24, 95 - GROUND]} tones={white} line={3.2} inner={1.2} />
      <Block on={at} at={[x + 13, y + 1.6, GROUND]} size={[12, 8, 92 - GROUND]} tones={tonesOf(GLASS, GLASS_D, GLASS_L)} line={2.2} inner={0.9} />
      <Windows on={front} box={[x + 1.4, 30, x + 12.6, 86]} cols={3} rows={9} t={t} from={30} seed={2} /><Windows on={front} box={[x + 25.4, 11.1, x + 36.6, 93]} cols={3} rows={13} t={t} from={32} seed={7} /><Windows on={right} box={[y + 1.6, 11.1, y + 22.4, 93]} cols={4} rows={13} t={t} from={34} seed={3} isDark />
      {/* lift shaft in the glass core */}
      {Array.from({ length: 9 }, (_, i) => 34 + i * 6.4).map((z) => <Line key={z} dots={[at(x + 14, y + 1.5, z), at(x + 24, y + 1.5, z)]} isOpen stroke={GLASS_D} width={0.8} />)}<Line dots={rect(frontWall(at, y + 1.5), x + 16.4, 30, x + 21.6, 91)} fill={NAVY} opacity={0.55} />
      <Line dots={rect(frontWall(at, y + 1.4), x + 16.8, lift, x + 21.2, lift + 5)} fill={YELLOW_L} stroke={INK} width={1} />
    </>
  );
};

/** The round glass tower with its mast. */
const RoundTower = ({ t }: { t: number }) => {
  const [x, y, r, z1] = [20, 46, 14.4, 82];
  const cx = at(x, y, 0)[0];
  const high = (z: number) => at(x, y, z)[1];
  const wall: Ring[] = [[r, high(z1)], [r, high(GROUND)]];
  const rings = Array.from({ length: 8 }, (_, i) => 28 + i * 6.8);
  const around = (z: number, from = -90, to = 90, grow = 0.995): Dot[] => Array.from({ length: 21 }, (_, i) => { const a = ((from + ((to - from) * i) / 20) * Math.PI) / 180; return [cx + Math.sin(a) * r * grow, high(z) + Math.cos(a) * r * 0.26 * grow]; });
  const run = -80 + (((t * 0.5) % 260) - 40);
  return (
    <>
      <Mast x={x} y={y} z0={z1 + 6} z1={z1 + 27} /><Beacon x={x} y={y} z={z1 + 28.6} t={t + 30} />
      <Turned cx={cx} profile={[[8.4, high(z1 + 8)], [8.4, high(z1)]]} flat={0.26} fill="#C3CBDA" dark="#8894AA" light={PAPER} line={2.8} />
      <Turned cx={cx} profile={wall} flat={0.26} fill={GLASS} dark={GLASS_D} light={GLASS_L} line={3.4} shine={0.9} />
      {[-56, -30, -4, 22, 48, 72].map((a, c) => rings.map((z, i) => { const k = (i * 5 + c * 3) % 7; const glow = soft(t, 28 + i * 1.6 + c, 42 + i * 1.6 + c) * soft(lamp(t + k * 47, 451), 0.3, 0.85); return k < 4 && <Line key={`${a}${z}`} dots={[...around(z + 1, a - 9, a + 9), ...around(z + 5, a + 9, a - 9)]} fill={blend(glow, a > 30 ? "#2F5AAE" : "#4F83D6", LIT)} />; }))}
      {rings.map((z) => <Line key={z} dots={around(z, -74, 74)} isOpen stroke={PAPER} width={1} />)}{[-68, -43, -17, 9, 35, 60].map((a) => <Line key={a} dots={ribOf(cx, [[r, high(z1) + 0.8], [r, high(GROUND) - 1]], 0.26, a, 0.99)} isOpen stroke={BLUE_D} width={0.8} />)}
      {run > -80 && run < 70 && <Line dots={[...around(z1 - 1, run, run + 9), ...around(GROUND + 1, run + 9, run)]} fill={PAPER} opacity={0.4 * soft(run, -80, -45) * (1 - soft(run, 30, 68))} />}
    </>
  );
};
/** Two slim towers of mirror glass, cut off aslant at the top. */
const Twins = ({ t }: { t: number }) => (
  <>
    {[[62, 46, 62], [44, 30, 72]].map(([x, y, h], i) => (
      <React.Fragment key={x}>
        <Block on={at} at={[x, y, GROUND]} size={[15, 17, h - GROUND]} tones={tonesOf("#9BB2D8", "#5F7BAF", "#D3E0F6")} line={3.2} inner={1.2} />
        <Windows on={frontWall(at, y)} box={[x + 0.8, 10, x + 14.2, h - 1.4]} cols={4} rows={8} t={t} from={24 + i * 4} fill={0.8} tall={0.7} seed={i * 5 + 1} glass="#3E66AC" /><Windows on={sideWall(at, x + 15)} box={[y + 0.8, 10, y + 16.2, h - 1.4]} cols={4} rows={8} t={t} from={26 + i * 4} fill={0.8} tall={0.7} isDark seed={i * 5 + 6} />
      </React.Fragment>
    ))}
  </>
);

/** A half-timbered house of the old town with its gable to the square. */
const OldHouse = ({ x, y, tone, glow, tall }: { x: number; y: number; tone: [string, string]; glow: number; tall: number }) => {
  const [w, deep, z1] = [18.6, 20, GROUND + 17 + tall];
  const front = frontWall(at, y);
  const middle = x + w / 2;
  const ridge = z1 + 15;
  const beam = (dots: Dot[]) => <Line dots={dots} isOpen stroke="#7A4A2C" width={1.7} cap="butt" />;
  return (
    <>
      <Block on={at} at={[x, y, GROUND]} size={[w, deep, z1 - GROUND]} tones={{ ...tonesOf(tone[0], tone[1], tone[0]) }} line={3} inner={1} />
      <Line dots={[front(middle, ridge), at(middle, y + deep, ridge), at(x + w + 1.4, y + deep, z1 - 1), at(x + w + 1.4, y, z1 - 1), front(x - 1.4, z1 - 1)]} fill="#5E6B84" stroke={INK} width={3} /><Line dots={[front(middle, ridge), at(middle, y + deep, ridge), at(x + w + 1.4, y + deep, z1 - 1), at(x + w + 1.4, y, z1 - 1)]} fill="#5E6B84" stroke={INK} width={1} />
      {[0.3, 0.6].map((k) => <Line key={k} dots={[at(middle + (w / 2 + 1.4) * k, y + 0.6, ridge - 16 * k), at(middle + (w / 2 + 1.4) * k, y + deep - 0.6, ridge - 16 * k)]} isOpen stroke="#414C63" width={0.9} />)}
      <Line dots={[front(x + 0.2, z1 - 0.6), front(middle, ridge - 2), front(x + w - 0.2, z1 - 0.6)]} fill={tone[0]} stroke={INK} width={1.2} />
      {/* timber: posts, rails, braces */}
      {beam([front(x + 1, z1 - 0.6), front(x + w - 1, z1 - 0.6)])}{beam([front(x + 1, GROUND + 9.4), front(x + w - 1, GROUND + 9.4)])}{[0.9, w - 0.9].map((u) => <React.Fragment key={u}>{beam([front(x + u, GROUND + 9), front(x + u, z1)])}</React.Fragment>)}
      {beam([front(middle, z1), front(middle, ridge - 3)])}{beam([front(middle - 5.4, z1), front(middle, z1 + 8)])}{beam([front(middle + 5.4, z1), front(middle, z1 + 8)])}{beam([front(x + 1.4, GROUND + 10), front(x + 4.4, z1 - 1)])}{beam([front(x + w - 1.4, GROUND + 10), front(x + w - 4.4, z1 - 1)])}
      {[-3.7, 3.7].map((u) => <React.Fragment key={u}><Line dots={rect(front, middle + u - 2.2, GROUND + 11.6, middle + u + 2.2, z1 - 2.4)} fill={blend(glow, NAVY, LIT)} stroke={INK} width={0.9} /><Line dots={[front(middle + u, GROUND + 11.6), front(middle + u, z1 - 2.4)]} isOpen stroke={PAPER} width={0.8} /></React.Fragment>)}
      <Line dots={arch(front, middle - 4, GROUND, GROUND + 8.4, 2.8)} fill="#6B4127" stroke={INK} width={1} /><Line dots={rect(front, middle + 1, GROUND + 2.4, middle + 7, GROUND + 7.4)} fill={blend(glow, "#4C66A0", YELLOW_L)} stroke={INK} width={0.9} />
    </>
  );
};

/** The old bridge of red sandstone; its road rises gently to the middle. */
const BRIDGE = { x0: 12, x1: 79, y0: -22, y1: -9 };
const roadAt = (x: number) => 11 + 6.4 * Math.sin((Math.PI * (x - BRIDGE.x0)) / 90 + 0.12);
const ARCHES = [24.6, 45.4, 66.4].map((x) => ({ x, wide: 7.7, z: 12.6 }));
const Bridge = ({ t }: { t: number }) => {
  const { x0, x1, y0, y1 } = BRIDGE;
  const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24);
  const front = frontWall(at, y0);
  const bow = (on: Wall, { x, wide, z }: (typeof ARCHES)[number]) => arch(on, x, 0, z, wide, 1.05);
  return (
    <>
      <Line dots={[...xs.map((x) => at(x, y1, roadAt(x) + 2.4)), at(x1, y1, 0), at(x0, y1, 0)]} fill={SAND_D} stroke={INK} width={3} />
      <Line dots={[...xs.map((x) => at(x, y0, roadAt(x))), ...[...xs].reverse().map((x) => at(x, y1, roadAt(x)))]} fill="#D9D3CB" stroke={INK} width={1} />
      <Line dots={[...xs.map((x) => front(x, roadAt(x) + 2.4)), front(x1, 0), front(x0, 0)]} fill={SAND} stroke={INK} width={4} />
      <Line dots={[at(x1, y0, 0), at(x1, y1, 0), at(x1, y1, roadAt(x1) + 2.4), at(x1, y1 - 1.6, roadAt(x1) + 2.4), at(x1, y1 - 1.6, roadAt(x1)), at(x1, y0 + 1.6, roadAt(x1)), at(x1, y0 + 1.6, roadAt(x1) + 2.4), at(x1, y0, roadAt(x1) + 2.4)]} fill={SAND_D} stroke={INK} width={2.2} />
      {ARCHES.map((a) => { const open = bow(front, a); const back = cutTo(bow(frontWall(at, y1), a), open); return <React.Fragment key={a.x}><Line dots={bow(front, { ...a, wide: a.wide + 1.6, z: a.z + 1.7 })} fill={SAND_L} stroke={INK} width={0.9} /><Line dots={open} fill="#6A2417" stroke={INK} width={1.3} />{back.length > 2 && <Line dots={back} fill="#4C86F5" stroke={INK} width={0.8} />}</React.Fragment>; })}
      {ARCHES.slice(0, 2).map((a, i) => { const x = (a.x + ARCHES[i + 1].x) / 2; return <Prism key={a.x} on={at} ground={[[x - 2.6, y0], [x, y0 - 4.6], [x + 2.6, y0]]} z0={0} z1={8} fill={SAND} dark={SAND_D} light={SAND_L} top={SAND_L} line={1.9} inner={0.8} />; })}
      <Line dots={xs.map((x) => front(x, roadAt(x) - 0.4))} isOpen stroke={INK} width={0.9} /><Line dots={xs.map((x) => front(x, roadAt(x) + 1.2)).slice(0, -1)} isOpen stroke={SAND_L} width={1.3} />
      {[[16.6, 8.2], [35, 10.4], [56, 11.2], [75.4, 9]].map(([x, z]) => <Line key={x} dots={[front(x - 1.8, z), front(x + 1.8, z)]} isOpen stroke={SAND_D} width={1.1} />)}
      {[18, 35, 56, 74].map((x, i) => { const [u, v] = at(x, y0 + 0.8, roadAt(x) + 2.4); return <g key={x} transform={`translate(${f(u)} ${f(v)})`}><path d="M0 0 V-11" stroke={INK} strokeWidth="2.2" strokeLinecap="round" /><circle cy="-13" r="2.8" fill={blend(soft(t, 40 + i * 6, 58 + i * 6), PAPER_D, YELLOW_L)} stroke={INK} strokeWidth="1.5" /></g>; })}
    </>
  );
};

/** The plane: it comes out of one cloud and flies into the other, both cover it whole. */
const Plane = ({ t }: { t: number }) => {
  const p = ((Math.max(0, t - 30) / 250) % 1) * 1;
  const [from, to] = [31 + Math.sin(t / 90) * 7, 170 + Math.sin((t + 50) / 90) * 7]; // the middles of the two clouds, which drift
  const x = from + (to - from) * soft(p, 0, 0.88);
  const size = 0.46 + 0.34 * soft(p, 0.06, 0.3) * (1 - soft(p, 0.6, 0.82)); // small enough to vanish behind a cloud
  return (
    <g transform={`translate(${f(x)} ${f(20.5 + Math.sin(t / 40) * 0.6)}) rotate(-3) scale(${f(size)})`} strokeLinejoin="round" strokeLinecap="round" opacity={soft(t, 30, 32)}>
      <path d="M2 -2 L-3 -7.4 H0 L7 -2 Z" fill={BLUE_L} stroke={INK} strokeWidth="1.8" /><path d="M-13 -1 L-16.4 -8.6 H-12.4 L-7.6 -2.6 H9 Q15 -1.8 15 0.6 Q14.4 3 9 3 H-9 Q-12.6 2.4 -13 -1 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" />
      <path d="M-12.6 0.6 Q-9 1.8 13.6 1.4 Q12.4 2.4 9 2.4 H-9 Q-11.6 2 -12.6 0.6 Z" fill={PAPER_D} /><path d="M-15.4 -8 H-12.8 L-9.4 -3.6 L-12.4 -2.4 Z" fill={BLUE} /><path d="M10.6 -1.4 H13 L13.8 0 H10.6 Z" fill={NAVY} /><path d="M-6.4 -0.6 H7.4" stroke={NAVY} strokeWidth="1.3" strokeDasharray="0.1 2.4" />
      <path d="M1 1.2 L-7 8.4 H-3.6 L7 1.2 Z" fill={BLUE} stroke={INK} strokeWidth="1.9" /><path d="M-10.4 0 L-14.6 2.8 H-12 L-7.6 0 Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
    </g>
  );
};

export const FrankfurtObject: Draw = ({ t }) => {
  const [old, bridge] = [soft(t, 18, 38), soft(t, 6, 26)];
  return (
    <>
      <Plane t={t} />
      <Cloud t={t} x={30} y={21} size={0.78} pace={90} /><Cloud t={t + 50} x={167} y={22} size={0.78} pace={90} />
      <Bird t={t} x={164} y={58} size={0.9} /><Bird t={t + 14} x={176} y={67} size={0.7} />
      <PlateBase on={at} box={[-90, -36, 80, 72]} top={BLUE} front={BLUE_D} right="#1A3FA0" high={6}>
        <Waves on={at} box={[-14, -36, 80, 20]} t={t} rows={6} tones={[BLUE_L, "#4C86F5"]} />
      </PlateBase>
      {/* the banks: the town at the left and at the back, the river between */}
      <Block on={at} at={[12, 18, 0]} size={[68, 54, GROUND]} tones={tonesOf("#C9C2B7", "#948A7E", "#E8E3DA")} line={3.2} inner={1.2} />
      <Block on={at} at={[-90, -36, 0]} size={[104, 108, GROUND]} tones={tonesOf("#C9C2B7", "#948A7E", "#E8E3DA")} line={3.2} inner={1.2} />
      <Line dots={[at(12, 19, GROUND), at(15.4, 19, GROUND), at(15.4, 71, GROUND), at(12, 71, GROUND)]} fill="#E8E3DA" />
      {[-26, -16].map((y) => <Line key={y} dots={[at(-89, y, GROUND), at(13, y, GROUND)]} isOpen stroke="#CFC8BD" width={0.9} />)}{Array.from({ length: 9 }, (_, i) => -82 + i * 11).map((x) => <React.Fragment key={x}><Line dots={[at(x, -35, GROUND), at(x + 1, 4, GROUND)]} isOpen stroke="#CFC8BD" width={0.9} /><Line dots={[at(x - 3, -36, 1), at(x - 3, -36, 6)]} isOpen stroke="#A79D90" width={0.8} /></React.Fragment>)}
      <Line dots={[at(15.6, 19, GROUND), at(79, 19, GROUND), at(79, 28, GROUND), at(15.6, 28, GROUND)]} fill="#8CCB9C" stroke={INK} width={0.9} />
      <Rise spot={[62, 46]} t={t} from={0}><Twins t={t} /></Rise>
      <Rise spot={[20, 32]} t={t} from={4}><RoundTower t={t} /></Rise>
      <Rise spot={[-84, 34]} t={t} from={8}><PencilTower t={t} /></Rise>
      <Rise spot={[-40, 26]} t={t} from={12}><HighTower t={t} /></Rise>
      {[[24, 0.7], [38, 0.84], [72, 0.8]].map(([x, size], i) => <g key={x} {...growFrom(soft(t, 16 + i * 4, 30 + i * 4), ...at(x, 23, GROUND))}><RoundTree at={at(x, 23, GROUND)} t={t} size={size} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>)}
      {([[-34, ["#F6E3B8", "#C9AE74"], 5], [-57, ["#F3EFE6", "#B9B09E"], 2], [-80, ["#F0C2A8", "#C08A6B"], 6]] as [number, [string, string], number][]).map(([x, tone, tall], i) => <g key={x} {...growUp(soft(old, i * 0.12, 0.76 + i * 0.12), at(x, -12, GROUND)[1])}><OldHouse x={x} y={-12} tone={tone} tall={tall} glow={0.2 + 0.7 * lamp(t + i * 80, 330)} /></g>)}
      <g {...growFrom(soft(t, 20, 34), ...at(0, -24, GROUND))}><RoundTree at={at(0, -24, GROUND)} t={t} size={0.94} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>
      <g {...growUp(bridge, at(40, -22, 0)[1])}><Bridge t={t} /></g>
    </>
  );
};
