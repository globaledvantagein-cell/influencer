import React, { useId } from "react";
import { GRAINS, sandOf, toneAt } from "./chladniMotion";
import { BAR, barAt, filingsOf, FILINGS } from "./filingsMotion";
import { LEAF_COLORS, LEAVES } from "./leafShapes";
import { dropsAt, type Fallen, outlinesOf, ringHeight } from "./ripplesMotion";
import { EVERY, goneAt, LIFE, type Lump, lumpsOf, ringAt, smokeAt, wispAt } from "./smokeRingMotion";
import { grow, soft, stateAt, useSlowFx } from "./slowMotion";
import { COLORS, FONT } from "./theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx } from "./vfxTools";
import { axisAt, coreAt, LEAF_COUNT, LEAF_FIELDS, leavesOf, type Room, whirlAt } from "./whirlwindMotion";

/**
 * Effects taken from physics. The laws and numbers are in the motion file of each one; here they are only drawn.
 *   behind one object    IronFilings, SmokeRing
 *   behind a whole scene  Chladni, Whirlwind, Ripples
 */
const FILING_SHADES = ["#28334A", "#47536D", "#69758F"];
/** Iron filings are strewn round the object, a bar magnet slides in behind it: they turn, are tapped into lines, follow. */
export const IronFilings: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.75);
  if (!isOn) return null;
  const { at, born } = filingsOf();
  const f = stateAt(at, t);
  const bar = barAt(t);
  const n = Math.round(FILINGS * Math.min(1, power) * (isLite ? 0.5 : 1));
  const marks = ["", "", ""];
  for (let i = 0; i < n; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const come = Math.min(1, age / 8);
    const [dx, dy] = [f[i * 4 + 2] * come, f[i * 4 + 3] * come];
    const fall = age < 12 ? (1 - age / 12) ** 2 * 26 : 0;
    marks[i % 3] += `M${(f[i * 4] - dx).toFixed(1)} ${(f[i * 4 + 1] - dy - fall).toFixed(1)}l${(2 * dx).toFixed(1)} ${(2 * dy).toFixed(1)}`;
  }
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        {/* strongest beside the object, faint under the words and at the rim of the sheet */}
        {FILING_SHADES.map((c, i) => (
          <radialGradient key={c} id={`${id}f${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(100 88) scale(262 146)">
            <stop offset="0.55" stopColor={c} /><stop offset="0.78" stopColor={c} stopOpacity="0.45" /><stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g transform={`translate(${bar.x.toFixed(2)} ${bar.y.toFixed(2)}) rotate(${bar.a.toFixed(2)})`} stroke={INK} strokeWidth="4">
        <path d={`M0 ${-BAR.wide / 2} H${-BAR.long / 2 + 5} q-5 0 -5 5 v${BAR.wide - 10} q0 5 5 5 H0 Z`} fill="#EE8078" />
        <path d={`M0 ${-BAR.wide / 2} H${BAR.long / 2 - 5} q5 0 5 5 v${BAR.wide - 10} q0 5 -5 5 H0 Z`} fill="#7CCB9C" />
        <path d={`M${-BAR.long / 2 + 9} ${-BAR.wide / 2 + 8} H-6 M6 ${-BAR.wide / 2 + 8} H${BAR.long / 2 - 9}`} stroke="#fff" strokeWidth="4" opacity="0.6" />
        <g fill={INK} stroke="none" fontFamily={FONT.display} fontWeight="700" fontSize="29" textAnchor="middle"><text x={-BAR.long / 2 + 20} y="13">N</text><text x={BAR.long / 2 - 20} y="13">S</text></g>
      </g>
      {marks.map((d, i) => <path key={i} d={d} fill="none" stroke={`url(#${id}f${i})`} strokeWidth={1.75 - i * 0.2} strokeLinecap="butt" />)}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ SmokeRing */
/** Firm greys: the page is almost white, so the smoke has a dark rim and only its lit side is pale. */
const SMOKE = { rim: "#53648A", body: "#8C9BBD", mid: "#B3BFD8", light: "#D5DDEC", shine: "#F6F9FF" };
/** All lumps as one path: `grow` = size, `edge` = wider by so much, `dx`, `dy` = moved towards the light, in radii. */
const cloudOf = (lumps: readonly Lump[], { grow = 1, edge = 0, dx = 0, dy = 0 }) => lumps.map(({ x, y, r, flat }) => {
  const [wide, high] = [r * grow * (1 + flat) + edge, r * grow * (1 - 0.35 * flat) + edge];
  const arc = `a${wide.toFixed(1)} ${high.toFixed(1)} 0 1 1`;
  return `M${(x + dx * r - wide).toFixed(1)} ${(y + dy * r).toFixed(1)}${arc} ${(2 * wide).toFixed(1)} 0${arc} ${(-2 * wide).toFixed(1)} 0Z`;
}).join("");
/** The eddy inside a puff: a line that winds inwards, turned by `turn`. */
const curlOf = (x: number, y: number, r: number, turn: number, winds: number) => `M${range(22).map((i) => { const s = i / 21; const a = turn + s * winds * Math.PI * 2; const q = r * (1 - 0.78 * s); return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q * 0.88).toFixed(1)}`; }).join("L")}`;
/** A wisp as a surface that runs out to a point. */
const wispOf = (points: readonly (readonly [number, number])[], wide: number) => {
  const sides = points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const half = wide * (1 - i / (points.length - 1)) ** 0.8;
    return [[x - ((b[1] - a[1]) / long) * half, y + ((b[0] - a[0]) / long) * half], [x + ((b[1] - a[1]) / long) * half, y - ((b[0] - a[0]) / long) * half]];
  });
  return `M${[...sides.map((q) => q[0]), ...sides.map((q) => q[1]).reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
};
const WISPS = 5;
/** Half a ring. The far half lies behind the object, the near one in front of it and lets it shine through. */
const HalfRing: React.FC<{ age: number; seed: number; isNear: boolean; isLite: boolean }> = ({ age, seed, isNear, isLite }) => {
  const ring = ringAt(age);
  const gone = goneAt(age);
  const lumps = lumpsOf(age, isNear, seed, isLite ? 11 : 17);
  // the lumps that have rolled round to us lie on the others as a bank of their own; they swell and shrink, nothing pops up
  const front = lumps.map((q) => ({ ...q, r: q.r * q.faces ** 0.5 * 0.9 })).filter((q) => q.r > 1.2);
  const from = isNear ? 0 : Math.PI;
  // at both ends of the ring we look into the wound-up core; on the near side every puff has its own small fold
  const curls = (isNear ? [0, Math.PI] : []).map((a) => smokeAt(ring, a, 0, 0)).map(([x, y, k], i) => curlOf(x, y, ring.core * 0.62 * (1 - gone) * k, (i ? -1 : 1) * ring.roll * 0.8, i ? -1.6 : 1.6)).join("")
    + front.filter((q, i) => i % 5 === 0 && q.r > 5).map((q, i) => curlOf(q.x, q.y, q.r * 0.7 * (1 - gone), ring.roll * 0.4 + i * 2.2, i % 2 ? 0.8 : -0.8)).join("");
  const wisps = range(WISPS).map((i) => wispOf(wispAt(age, from + ((i + 0.3 + 0.4 * pick(i + seed * 9, "wisp-at")) / WISPS) * Math.PI, i + seed * 9 + (isNear ? 0 : 5)), ring.core * 0.4 * ramp(age, 6, 30) * (1 - gone * 0.6))).join("");
  const seen = soft(age, 0, 16) * (1 - ramp(age, 92, LIFE) ** 1.3) * (isNear ? 0.72 : 0.92);
  return (
    <g opacity={seen.toFixed(3)}>
      {!isLite && <path d={cloudOf(lumps, { grow: 1.5 })} fill={SMOKE.body} opacity="0.16" />}
      {!isLite && <path d={wisps} fill={SMOKE.body} opacity="0.75" />}
      <path d={cloudOf(lumps, { edge: 1.4 * (1 - gone) })} fill={SMOKE.rim} />
      <path d={cloudOf(lumps, {})} fill={SMOKE.body} />
      <path d={cloudOf(lumps, { grow: 0.78, dx: -0.12, dy: -0.18 })} fill={SMOKE.mid} />
      <path d={cloudOf(front, { edge: 0.9 * (1 - gone) })} fill={SMOKE.body} />
      <path d={cloudOf(front, {})} fill={SMOKE.mid} />
      <path d={cloudOf(front, { grow: 0.8, dx: -0.12, dy: -0.18 })} fill={SMOKE.light} />
      {!isLite && <path d={cloudOf(front, { grow: 0.5, dx: -0.24, dy: -0.36 })} fill={SMOKE.shine} opacity="0.7" />}
      {!isLite && <path d={curls} fill="none" stroke={SMOKE.rim} strokeWidth="1.5" strokeOpacity="0.6" />}
    </g>
  );
};
/** Smoke rings rise round the object, one after the other: they roll, widen, get wavy and dissolve above it. */
export const SmokeRing: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const { t, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.72);
  if (!isOn) return null;
  const last = Math.floor(t / EVERY);
  const rings = [last - 1, last].filter((n) => n >= 0 && t - n * EVERY <= LIFE);
  const half = (isNear: boolean) => rings.map((n) => <HalfRing key={n} age={t - n * EVERY} seed={n + 1} isNear={isNear} isLite={isLite} />);
  // the rings end 14 above the object: less where the brand mark is closer
  const fit = `translate(100 190) scale(${Math.min(1, (190 + (room ?? 99)) / 204).toFixed(4)}) translate(-100 -190)`;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        {/* the puff that throws the first ring out at the foot of the object */}
        {rings.map((n) => { const age = t - n * EVERY; return age < 26 && range(10).map((i) => { const side = i % 2 ? 1 : -1; const way = Math.sqrt(age + 1) * mix(7, 20, pick(i + n * 10, "po")); return <circle key={`${n}-${i}`} cx={100 + side * (52 + way)} cy={172 - pick(i, "ph") * 16 - age * 0.5} r={mix(7, 13, pick(i + n * 10, "ps")) * (0.5 + age / 30)} fill={SMOKE.body} opacity={0.4 * soft(age, 0, 6) * (1 - soft(age, 4, 22))} />; }); })}
        <g transform={fit}>{half(false)}</g>
      </OnObject>
      <OnObject size={size} opacity={seen}><g transform={fit}>{half(true)}</g></OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Chladni */
const SAND = ["#7A4E12", "#A9741F", "#C8963C"];
/** One plate on its driver. The plate is 2 wide and 2 deep; `wide` px from its middle to the front corners, `tall` px from front to back edge. */
const SandPlate: React.FC<{ t: number; x: number; y: number; wide: number; tall: number; u: number; share: number; isFalling?: boolean }> = ({ t, x, y, wide, tall, u, share, isFalling }) => {
  const id = useId().replace(/:/g, "");
  const { loud, hz } = toneAt(t, isFalling);
  const { at, born } = sandOf(isFalling);
  const f = stateAt(at, t);
  // seen by an eye in front of and above it: what lies deeper is smaller and higher
  const BACK = 0.7;
  const near = (py: number) => 1 / (1 + ((1 - py) / 2) * (1 / BACK - 1));
  const place = (px: number, py: number) => { const k = near(py); return [px * wide * k, ((k - 1) / (1 - BACK)) * tall, k] as const; };
  const marks = ["", "", ""];
  for (let i = 0; i < GRAINS * share; i++) {
    const age = t - born[i];
    if (age < 0) continue; // it comes out of the hand far above
    const [gx, gy, k] = place(f[i * 3], f[i * 3 + 1]);
    const high = age < 9 ? (1 - (age / 9) ** 2) * (50 + ((i * 37) % 101) * 1.6) : f[i * 3 + 2] * 26;
    marks[i % 3] += `M${gx.toFixed(1)} ${(gy - high * k * u).toFixed(1)}h.01`;
  }
  const edge = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => place(a, b).slice(0, 2).map((v) => v.toFixed(1)).join(" "));
  const sheet = `M${edge.join(" L")} Z`;
  const thick = 11 * u;
  const buzz = Math.sin(t / 5) * 2.6 * u * loud; // the hum, as waves that swell
  const box = 168 * u;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F4F7FC" /><stop offset="0.42" stopColor="#DCE4F0" /><stop offset="0.5" stopColor="#F1F5FB" /><stop offset="0.62" stopColor="#D3DCEB" /><stop offset="1" stopColor="#C3CEE1" /></linearGradient></defs>
      {/* the driver under the plate: a loudspeaker without its cone, and the generator that feeds it */}
      <ellipse cy={130 * u} rx={wide * 0.62} ry={17 * u} fill={INK} opacity="0.1" />
      <g stroke={INK} strokeWidth={6 * u}>
        <rect x={-box} y={-30 * u} width={box * 2} height={158 * u} rx={16 * u} fill={COLORS.blue} />
        <rect x={-box + 18 * u} y={32 * u} width={206 * u} height={76 * u} rx={9 * u} fill="#12203B" />
        <circle cx={box - 62 * u} cy={70 * u} r={34 * u} fill="#EEF2F9" />
        <path d={`M0 ${-8 * u} V${-28 * u}`} transform={`translate(${box - 62 * u} ${70 * u}) rotate(${(-130 + (hz / 5000) * 260).toFixed(1)})`} strokeWidth={8 * u} />
      </g>
      <text x={-box + 121 * u} y={88 * u} fontFamily={FONT.display} fontWeight="700" fontSize={52 * u} fill={COLORS.yellow} textAnchor="middle" style={{ fontVariantNumeric: "tabular-nums" }}>{`${hz} Hz`}</text>
      <g stroke={INK} strokeWidth={5.5 * u}>
        <path d={`M${edge[3]} L${edge[2]} v${thick} L${edge[3].split(" ")[0]} ${thick} Z`} fill="#8796B4" />
        <path d={sheet} fill={`url(#${id}m)`} />
      </g>
      {loud > 0.05 && (
        <g fill="none" stroke={INK} strokeWidth={3 * u} opacity={(0.55 * loud).toFixed(2)}>
          {[-1, 1].map((s) => range(3).map((i) => <path key={`${s}${i}`} d={`M${s * (wide + (20 + i * 17) * u)} ${(-26 - i * 7) * u} q${s * (10 + i * 3) * u} ${(26 + i * 7) * u} 0 ${(52 + i * 14) * u}`} transform={`translate(0 ${(buzz * (i % 2 ? 1 : -1)).toFixed(1)})`} />))}
        </g>
      )}
      {marks.map((d, i) => <path key={i} d={d} fill="none" stroke={SAND[i]} strokeWidth={(5.6 - i * 0.5) * (wide / 430)} strokeLinecap="round" />)}
    </g>
  );
};
/** Sand on a singing plate: it runs to the lines that stand still, and to new ones with every new tone. */
export const Chladni: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const { t, real, W, H, u, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.8);
  if (!isOn) return null;
  const share = Math.min(1, power) * (isLite ? 0.5 : 1);
  const rise = (1 - grow(real, 0, 34)) * 620 * u;
  // a Short has room under the text; on a wide picture two plates stand beside it, one going up the scale, one down
  return (
    <Full opacity={seen}>
      <g transform={`translate(0 ${rise.toFixed(1)})`}>
        {H > W
          ? <SandPlate t={t} x={W / 2} y={H * 0.913} wide={440 * u} tall={345 * u} u={u} share={share} />
          : [0.15, 0.85].map((k) => <SandPlate key={k} t={t} x={W * k} y={H * 0.875} wide={250 * u} tall={188 * u} u={u * 0.72} share={share * 0.75} isFalling={k > 0.5} />)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ Whirlwind */
const AIR = "#8CA3CC";
const arc = (points: (readonly [number, number])[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
/** Leaves lie on the ground, a small whirlwind wanders past behind the object, lifts them, dies, and they flutter down. */
export const Whirlwind: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t, real, W, H, u, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.64);
  if (!isOn) return null;
  const ground = H * 0.945;
  // the words in the measures of the whirl: from its ground upwards
  const words = zone?.text ?? { half: 480 * u, top: H * 0.4, bottom: H * 0.71 };
  const room: Room = { half: W / 2 / u, tall: H > W ? 1250 : 860, words: { half: words.half / u, low: (ground - words.bottom) / u, high: (ground - words.top) / u } };
  const f = stateAt(leavesOf(room), t);
  const whirl = whirlAt(t, room);
  const { words: board } = room;
  // the threads of air go out before they come to the words, and on 16:9 before the brand mark in the upper right corner
  const clear = (x: number, z: number) => W > H && x > room.half - 560 && z > 780 ? 0 : Math.min(1, Math.max(ramp(Math.abs(x), board.half - 6, board.half + 46), ramp(z, board.high - 10, board.high + 60), 1 - ramp(z, board.low - 130, board.low - 50)));
  const TILT = 0.24; // the ground is seen from a little above
  const at = (x: number, d: number, z: number) => [x, d * TILT - z] as const;
  const ROWS = isLite ? 11 : 24;
  // threads of dust climb round the axis; each half is drawn behind or in front of the leaves
  const threads = range(ROWS).flatMap((i) => {
    const high = (i / ROWS + t * 0.0045) % 1;
    const axis = axisAt(t, high * room.tall, room);
    const r = coreAt(high * room.tall, room.tall) * mix(0.85, 1.25, pick(i, "wr"));
    const from = i * 2.4 + t * 0.27;
    const see = whirl.power * Math.sin(Math.PI * high) ** 0.6 * clear(axis.x + Math.sign(axis.x) * r * 0.75, high * room.tall);
    return [0, 1].map((half) => {
      const runs: (readonly [number, number])[][] = [];
      range(23).forEach((q) => {
        const a = from + (q / 22) * mix(2.2, 3.6, pick(i, "wl"));
        const z = high * room.tall + q * 2.4;
        if (Math.sin(a) >= 0 !== (half === 1) || clear(axis.x + Math.cos(a) * r, z) < 0.5) { runs.push([]); return; }
        if (!runs.length) runs.push([]);
        runs[runs.length - 1].push(at(axis.x + Math.cos(a) * r, axis.d + Math.sin(a) * r, z));
      });
      return { half, key: `${i}-${half}`, d: runs.filter((p) => p.length > 1).map(arc).join(""), see, wide: mix(3, 9, pick(i, "ww") ** 1.5) };
    });
  });
  const leaves = range(Math.round(LEAF_COUNT * Math.min(1, power) * (isLite ? 0.55 : 1))).map((i) => { const o = i * LEAF_FIELDS; return { i, x: f[o], d: f[o + 1], z: f[o + 2], turn: f[o + 3], face: f[o + 4] }; }).sort((a, b) => a.d - b.d);
  const isBack = (l: { d: number; z: number }) => l.d < axisAt(t, l.z, room).d;
  const leaf = ({ i, x, d, z, turn, face }: (typeof leaves)[number]) => {
    const [px, py] = at(x, d, z);
    const air = Math.min(1, z / 45); // on the ground it lies flat, in the air it tumbles
    const seenFace = mix(1, Math.abs(face) < 0.09 ? (face < 0 ? -0.09 : 0.09) : face, air);
    const shape = LEAVES[i % LEAVES.length];
    const [fill, dark] = LEAF_COLORS[(i * 7) % LEAF_COLORS.length];
    const k = mix(0.27, 0.42, pick(i, "ws")) * (1 + d / 900);
    return (
      <g key={i} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(1 ${mix(0.42, 1, air).toFixed(3)}) rotate(${((turn * 180) / Math.PI).toFixed(1)}) scale(${(k * seenFace).toFixed(3)} ${k.toFixed(3)})`}>
        <path d={shape.d} fill={seenFace < 0 ? dark : fill} stroke={INK} strokeWidth="11" />
        <path d={shape.veins} fill="none" stroke={seenFace < 0 ? fill : dark} strokeWidth="7" />
      </g>
    );
  };
  const foot = at(whirl.x, whirl.d, 0);
  return (
    <Full opacity={seen * soft(real, 0, 20)}>
      <g transform={`translate(${W / 2} ${ground}) scale(${u})`}>
        <g fill="#E9DCC0" stroke="#C5AF82" strokeWidth="4" opacity={whirl.power.toFixed(3)}>
          <ellipse cx={foot[0]} cy={foot[1]} rx="132" ry="26" stroke="none" opacity="0.55" />
          {range(9).map((i) => { const a = i * 0.7 + t * 0.21; const r = 92 + 38 * pick(i, "wd"); const [x, y] = at(whirl.x + Math.cos(a) * r, whirl.d + Math.sin(a) * r, 8 + 16 * pick(i, "wz")); return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={(13 + 13 * pick(i, "wq") * (1 + 0.2 * Math.sin(t / 5 + i))).toFixed(1)} />; })}
        </g>
        <g fill="none" stroke={AIR}>{threads.filter((p) => p.half === 0 && p.d).map((p) => <path key={p.key} d={p.d} strokeWidth={p.wide * 0.9} opacity={(p.see * 0.42).toFixed(3)} />)}</g>
        {leaves.filter(isBack).map(leaf)}
        <g fill="none" stroke={AIR}>{threads.filter((p) => p.half === 1 && p.d).map((p) => <path key={p.key} d={p.d} strokeWidth={p.wide} opacity={(p.see * 0.9).toFixed(3)} />)}</g>
        {leaves.filter((l) => !isBack(l)).map(leaf)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ Ripples */
const PX_PER_CM = 18; // at the front edge of the puddle
/** Slope of the water against the light: from which value on, colour, strength. */
const TONES: [number, string, number][] = [[0.0042, "#E4EFFF", 0.75], [0.016, "#FFFFFF", 0.95], [-0.0042, "#6D9DE6", 0.55], [-0.016, "#2F68C8", 0.6]];
const PUDDLE = range(72).map((i) => { const a = (i / 72) * Math.PI * 2; const r = 0.95 + 0.03 * Math.sin(3 * a + 1.1) + 0.016 * Math.sin(5 * a - 0.6); const full = (v: number) => Math.sign(v) * Math.abs(v) ** 0.82; return [full(Math.cos(a)) * r, full(Math.sin(a)) * r] as const; });
const Splash: React.FC<{ drop: Fallen; k: number }> = ({ drop: { id, age, size }, k }) => {
  const cm = PX_PER_CM * k;
  if (age < 0) {
    // it fell from 29 cm: from rest to 2.4 m/s. A drop this small is a ball, only the eye draws it long
    const n = -age;
    const speed = 8 - 1.09 * n;
    return <ellipse cy={-(8 * n - 0.545 * n * n) * cm} rx={8.5 * size * k} ry={(8.5 * size + speed * 2.2) * k} fill="#8DB9F5" stroke={INK} strokeWidth={3.4 * k} opacity={soft(age, -8, 4)} />;
  }
  if (age > 12) return null;
  // the crater closes and throws a thin column up, with a ball on top
  const jet = age > 3 && age < 12 ? Math.sin((Math.PI * (age - 3)) / 9) ** 1.5 * 3.8 * size * cm : 0;
  const thin = Math.min(1, jet / (1.2 * cm)); // it swells out of the water and sinks back into it
  return (
    <g fill="#8DB9F5" stroke={INK} strokeWidth={3 * k} opacity={soft(age, 0, 1.4) * (1 - soft(age, 9, 3))}>
      {age < 9 && range(7).map((i) => { const side = Math.cos(i * 0.9 + id) * (1.2 + 0.62 * age); const up = (1.5 - 0.17 * age) * age * mix(0.45, 0.8, pick(i + id * 7, "rc")); return up > 0 ? <circle key={i} cx={side * cm * size} cy={(-up * size + Math.sin(i * 0.9 + id) * (0.8 + 0.4 * age) * 0.6) * cm * 0.8} r={3.8 * k * mix(0.7, 1.2, pick(i, "rr")) * (1 - soft(age, 5, 4))} strokeWidth={2 * k * (1 - soft(age, 5, 4))} /> : null; })}
      {jet > 0 && <path d={`M${-19 * k} 0 Q${-6 * k} ${-4 * k} ${-5 * k * thin} ${-jet * 0.8} A${8.5 * k * thin} ${8.5 * k * thin} 0 1 1 ${5 * k * thin} ${-jet * 0.8} Q${6 * k} ${-4 * k} ${19 * k} 0 Z`} />}
    </g>
  );
};
/** Drops fall into a puddle: their rings run apart as real water waves do, cross and add up. A paper boat rides them. */
export const Ripples: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, real, W, H, u, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.55);
  if (!isOn) return null;
  const isShort = H > W;
  // half the width and the height of the puddle in px; cm along the water from the eye to its front edge; px from there
  // up to where the water would end. A wide puddle needs an eye further away, or rings at its ends would look skewed
  const [half, tall, eye, horizon] = isShort ? [505, 415, 110, 1300] : [800, 190, 190, 1710];
  const drops = dropsAt(t).slice(isLite ? -3 : 0);
  // from the picture to the water: y px above the front edge
  const depthAt = (y: number) => eye * (1 / (1 - y / horizon) - 1);
  const places = drops.map((d) => { const y = (1 - d.deep) * tall; const k = 1 - y / horizon; const x = (d.across * 2 - 1) * half * 0.9; return { ...d, x, y, k, wx: x / (k * PX_PER_CM), wz: depthAt(y) }; });
  const heightAt = (wx: number, wz: number) => { let sum = 0; for (const p of places) if (p.age >= 0) sum += p.size * ringHeight(Math.hypot(wx - p.wx, wz - p.wz), p.age); return sum; };
  const [cx, cy] = isLite ? [14, 8] : [7, 5];
  const [w, h] = [Math.ceil((half * 2) / cx) + 1, Math.ceil(tall / cy) + 1];
  const water = new Float32Array(w * h);
  const slope = new Float32Array(w * h);
  const rows = range(h).map((j) => { const y = tall - j * cy; return { z: depthAt(y), cm: (1 - y / horizon) * PX_PER_CM }; });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) water[j * w + i] = heightAt((i * cx - half) / rows[j].cm, rows[j].z);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const at = j * w + i;
    slope[at] = (water[at + w] - water[at - w]) / (rows[j - 1].z - rows[j + 1].z) + (0.45 * (water[at + 1] - water[at - 1]) * rows[j].cm) / (2 * cx);
  }
  const minus = slope.map((v) => -v);
  const shine = TONES.map(([level]) => outlinesOf(level > 0 ? slope : minus, w, h, Math.abs(level)).map((l) => { let d = ""; for (let i = 0; i < l.length; i += 2) d += `${i ? "L" : "M"}${(l[i] * cx - half).toFixed(1)} ${(l[i + 1] * cy - tall).toFixed(1)}`; return `${d}Z`; }).join(""));
  const shore = `M${PUDDLE.map(([x, y]) => `${(x * half).toFixed(1)} ${((y * tall) / 2 - tall / 2).toFixed(1)}`).join("L")}Z`;
  const come = grow(real, 0, 36);
  const boat = { x: half * 0.64, y: tall * 0.66 };
  const bk = (1 - boat.y / horizon) * 1.3;
  const [bx, bz] = [boat.x / (bk * PX_PER_CM), depthAt(boat.y)];
  const [lift, lean] = [heightAt(bx, bz) * 150, (heightAt(bx + 1.6, bz) - heightAt(bx - 1.6, bz)) * -170];
  return (
    <Full opacity={seen * soft(real, 0, 18)}>
      <defs>
        <clipPath id={`${id}c`}><path d={shore} /></clipPath>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D3E4FD" /><stop offset="1" stopColor="#94BCF4" /></linearGradient>
      </defs>
      <g transform={`translate(${W / 2} ${H * (isShort ? 0.945 : 0.988)}) scale(${u})`}>
        <g transform={`translate(0 ${-tall / 2}) scale(${(0.35 + 0.65 * come).toFixed(3)}) translate(0 ${tall / 2})`}>
          <path d={shore} fill={`url(#${id}w)`} />
          <g clipPath={`url(#${id}c)`}>
            {shine.map((d, i) => <path key={i} d={d} fill={TONES[i][1]} fillRule="evenodd" opacity={TONES[i][2]} />)}
            <path d={shore} fill="none" stroke="#5E8FDD" strokeWidth="24" opacity="0.35" />
          </g>
          <path d={shore} fill="none" stroke={INK} strokeWidth="5.5" />
        </g>
        <g transform={`translate(${boat.x} ${(-boat.y - lift + 60 * (1 - come)).toFixed(1)}) rotate(${Math.max(-14, Math.min(14, lean)).toFixed(2)}) scale(${bk.toFixed(3)})`} opacity={soft(real, 14, 22)}>
          <ellipse cy="14" rx="58" ry="9" fill="#3E74CC" opacity="0.4" />
          <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round"><path d="M-27 -18 L0 -66 L27 -18 Z" fill="#fff" /><path d="M0 -66 L27 -18 H0 Z" fill="#DCE5F4" /><path d="M-66 -28 L0 -14 L66 -28 L40 14 H-40 Z" fill="#fff" /><path d="M0 -14 L66 -28 L40 14 H8 Z" fill="#DCE5F4" /></g>
        </g>
        {places.map((p) => <g key={p.id} transform={`translate(${p.x.toFixed(1)} ${(-p.y).toFixed(1)})`}><Splash drop={p} k={p.k} /></g>)}
      </g>
    </Full>
  );
};
