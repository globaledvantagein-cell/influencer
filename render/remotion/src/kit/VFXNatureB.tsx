import React, { useId } from "react";
import { FRAMES as SAND_FRAMES, GRAINS, sandOf, toneAt } from "./chladniMotion";
import { BAR, barAt, filingsOf, FILINGS, FRAMES } from "./filingsMotion";
import { LEAF_COLORS, LEAVES } from "./leafShapes";
import { EASE } from "./motion";
import { dropsAt, type Fallen, outlinesOf, ringHeight } from "./ripplesMotion";
import { EVERY, type Flight, isSeen, LIFE, litTurn, type Ring, ringAt, seenAt, smokeAt } from "./smokeRingMotion";
import { COLORS, FONT } from "./theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "./vfxTools";
import { axisAt, coreAt, FRAMES as WHIRL_FRAMES, LEAF_COUNT, LEAF_FIELDS, leavesOf, type Room, whirlAt } from "./whirlwindMotion";

/**
 * Effects taken from physics. The laws and numbers are in the motion file of each one; here they are only drawn.
 *   behind one object    IronFilings, SmokeRing
 *   behind a whole scene  Chladni, Whirlwind, Ripples
 */
const FILING_SHADES = ["#28334A", "#47536D", "#69758F"];
/** Iron filings are strewn round the object, a bar magnet slides in behind it: they turn, are tapped into lines, follow. */
export const IronFilings: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { at, born } = filingsOf();
  const f = at[Math.min(FRAMES - 1, Math.round(t))];
  const bar = barAt(t);
  const n = Math.round(FILINGS * Math.min(1, power) * (isLite ? 0.5 : 1));
  const marks = ["", "", ""];
  for (let i = 0; i < n; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const [dx, dy] = [f[i * 4 + 2], f[i * 4 + 3]];
    const fall = age < 5 ? (1 - age / 5) ** 2 * 30 : 0;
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
const SMOKE = { deep: "#6F82A6", mid: "#A3B1CB", pale: "#FFFFFF" };
const ROUND = 72; // points round the ring
/** One line of smoke all the way round: `turnAt` = where on the core it lies, `loose` = how far it has come off. */
const thread = (flight: Flight, ring: Ring, deep: number, turnAt: (angle: number) => number, loose = 0, seed = 0, isFrontOnly = false) => {
  let d = "";
  let isDown = false;
  for (let i = 0; i <= ROUND; i++) {
    const a = (i / ROUND) * Math.PI * 2;
    const turn = turnAt(a);
    if (isFrontOnly && !isSeen(flight, a, turn)) { isDown = false; continue; }
    const [x, y] = smokeAt(flight, ring, a, deep + loose * (Math.sin(3 * a + seed * 2.1) + 0.7 * Math.sin(5 * a - seed * 1.3)), turn);
    d += `${isDown ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    isDown = true;
  }
  return d;
};
const OneRing: React.FC<{ flight: Flight; age: number; seed: number; isLite: boolean; id: string }> = ({ flight, age, seed, isLite, id }) => {
  const ring = ringAt(age);
  const comes = ramp(age, 0, 9);
  const goes = ramp(age, 84, LIFE); // it gets thin, wide and pale
  const [, , k] = seenAt(flight, ring.way, 0, 0);
  const thick = ring.core * 2 * k * (1 + goes * 0.8);
  const dense = comes * (1 - goes) ** 1.25;
  const [px, py, pk] = seenAt(flight, 6, 0, 0);
  const middle = thread(flight, ring, 0, () => 0);
  const dark = thread(flight, ring, 0.46, (a) => litTurn(flight, a) + Math.PI);
  const lit = thread(flight, ring, 0.5, (a) => litTurn(flight, a));
  // the tail: smoke the ring could not carry along
  const tail = `M${range(16).map((i) => { const b = i / 15; const [x, y] = seenAt(flight, mix(ring.way + 6, Math.max(0, ring.way - 230), b), 0, 0); return `${x.toFixed(1)} ${(y + Math.sin(b * 7 - age / 9 + seed) * b * 13).toFixed(1)}`; }).join("L")}`;
  const soft = (d: string, color: keyof typeof SMOKE, widths: number[], each: number) => widths.map((w) => <path key={`${color}${w}`} d={d} stroke={`url(#${id}${color})`} strokeWidth={(thick * w).toFixed(1)} strokeOpacity={(dense * each).toFixed(3)} />);
  return (
    <g>
      {age < 40 && range(9).map((i) => {
        const grown = Math.sqrt(age + 1) * mix(4, 8, pick(i + seed * 9, "ps")) * pk;
        const w = pick(i + seed * 9, "pa") * 6.28;
        const out = Math.sqrt(age) * mix(2, 9, pick(i + seed * 9, "po"));
        return <circle key={i} cx={px + Math.cos(w) * out} cy={py + Math.sin(w) * out - age * 0.3} r={grown} fill={`url(#${id}p)`} opacity={(0.75 * (1 - age / 40) * Math.min(1, (age + 2) / 4)).toFixed(3)} />;
      })}
      <g fill="none" strokeLinejoin="bevel">
        {[10, 5].map((w) => <path key={w} d={tail} stroke={SMOKE.mid} strokeWidth={w * k} strokeLinecap="round" strokeOpacity={(0.13 * comes * (1 - ramp(age, 36, 84))).toFixed(3)} />)}
        {/* a soft tube: smoke wide and thin outside, dense in the core; then its side away from the light, then the lit one */}
        {soft(middle, "mid", isLite ? [1.6, 1.15, 0.8] : [1.9, 1.72, 1.55, 1.39, 1.23, 1.07, 0.9], isLite ? 0.3 : 0.15)}
        {soft(dark, "deep", isLite ? [0.62, 0.3] : [0.9, 0.62, 0.34], isLite ? 0.24 : 0.17)}
        {soft(lit, "pale", isLite ? [0.55, 0.26] : [0.78, 0.5, 0.24], isLite ? 0.36 : 0.26)}
        {/* three broad folds wind round the tube: they show how it rolls, out at the front and back at the rim */}
        {!isLite && range(3).map((i) => <path key={i} d={thread(flight, ring, 0.72, (a) => (i / 3) * Math.PI * 2 + ring.roll + 3 * a, goes * 0.5, i + seed, true)} stroke={`url(#${id}${i === 1 ? "pale" : "deep"})`} strokeWidth={((i === 1 ? 5 : 4) * k * (1 + goes)).toFixed(1)} strokeLinecap="round" strokeOpacity={(dense * (i === 1 ? 0.3 : 0.16)).toFixed(3)} />)}
      </g>
    </g>
  );
};
/** Smoke rings fly up from behind and pass round the object: they widen, get wavy and dissolve. One from each side in turn. */
export const SmokeRing: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const last = Math.floor(t / EVERY);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        {/* fades above the object, so that the line at the top of the picture stays easy to read */}
        {(Object.keys(SMOKE) as (keyof typeof SMOKE)[]).map((name) => <linearGradient key={name} id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1="0" y1="-54" x2="0" y2="-22"><stop offset="0" stopColor={SMOKE[name]} stopOpacity="0.06" /><stop offset="1" stopColor={SMOKE[name]} /></linearGradient>)}
        <radialGradient id={`${id}p`}><stop offset="0" stopColor={SMOKE.mid} stopOpacity="0.75" /><stop offset="0.6" stopColor={SMOKE.mid} stopOpacity="0.35" /><stop offset="1" stopColor={SMOKE.mid} stopOpacity="0" /></radialGradient>
      </defs>
      {[last - 1, last].filter((n) => n >= 0 && t - n * EVERY <= LIFE).map((n) => <g key={n} transform={n % 2 ? "translate(200 0) scale(-1 1)" : undefined}><OneRing flight={H > W ? "short" : "wide"} age={t - n * EVERY} seed={n + 1} isLite={isLite} id={id} /></g>)}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Chladni */
const SAND = ["#7A4E12", "#A9741F", "#C8963C"];
/** One plate on its driver. The plate is 2 wide and 2 deep; `wide` px from its middle to the front corners, `tall` px from front to back edge. */
const SandPlate: React.FC<{ t: number; x: number; y: number; wide: number; tall: number; u: number; share: number; isFalling?: boolean }> = ({ t, x, y, wide, tall, u, share, isFalling }) => {
  const id = useId().replace(/:/g, "");
  const { loud, hz } = toneAt(t, isFalling);
  const { at, born } = sandOf(isFalling);
  const f = at[Math.min(SAND_FRAMES - 1, Math.round(t))];
  // seen by an eye in front of and above it: what lies deeper is smaller and higher
  const BACK = 0.7;
  const near = (py: number) => 1 / (1 + ((1 - py) / 2) * (1 / BACK - 1));
  const place = (px: number, py: number) => { const k = near(py); return [px * wide * k, ((k - 1) / (1 - BACK)) * tall, k] as const; };
  const marks = ["", "", ""];
  for (let i = 0; i < GRAINS * share; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const [gx, gy, k] = place(f[i * 3], f[i * 3 + 1]);
    const high = age < 6 ? (1 - (age / 6) ** 2) * (50 + ((i * 37) % 101) * 1.6) : f[i * 3 + 2] * 26;
    marks[i % 3] += `M${gx.toFixed(1)} ${(gy - high * k * u).toFixed(1)}h.01`;
  }
  const edge = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => place(a, b).slice(0, 2).map((v) => v.toFixed(1)).join(" "));
  const sheet = `M${edge.join(" L")} Z`;
  const thick = 11 * u;
  const buzz = Math.sin(t * 2.2) * 2.6 * u * loud;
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
  const { t, W, H, u, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const share = Math.min(1, power) * (isLite ? 0.5 : 1);
  const rise = (1 - EASE.out(ramp(t, 0, 16))) * 620 * u;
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
export const Whirlwind: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const { t, W, H, u, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const room: Room = { half: W / 2 / u, tall: H > W ? 1250 : 860 };
  const f = leavesOf(room)[Math.min(WHIRL_FRAMES - 1, Math.round(t))];
  const whirl = whirlAt(t, room);
  const TILT = 0.24; // the ground is seen from a little above
  const at = (x: number, d: number, z: number) => [x, d * TILT - z] as const;
  const ROWS = isLite ? 11 : 24;
  // threads of dust climb round the axis; each half is drawn behind or in front of the leaves
  const threads = range(ROWS).flatMap((i) => {
    const high = (i / ROWS + t * 0.0045) % 1;
    const axis = axisAt(t, high * room.tall, room);
    const r = coreAt(high * room.tall, room.tall) * mix(0.85, 1.25, pick(i, "wr"));
    const from = i * 2.4 + t * 0.27;
    const see = whirl.power * Math.sin(Math.PI * high) ** 0.6;
    return [0, 1].map((half) => {
      const runs: (readonly [number, number])[][] = [];
      range(23).forEach((q) => {
        const a = from + (q / 22) * mix(2.2, 3.6, pick(i, "wl"));
        if (Math.sin(a) >= 0 !== (half === 1)) { runs.push([]); return; }
        if (!runs.length) runs.push([]);
        runs[runs.length - 1].push(at(axis.x + Math.cos(a) * r, axis.d + Math.sin(a) * r, high * room.tall + q * 2.4));
      });
      return { half, key: `${i}-${half}`, d: runs.filter((p) => p.length > 1).map(arc).join(""), see, wide: mix(3, 9, pick(i, "ww") ** 1.5) };
    });
  });
  const leaves = range(Math.round(LEAF_COUNT * Math.min(1, power) * (isLite ? 0.55 : 1))).map((i) => { const o = i * LEAF_FIELDS; return { i, x: f[o], d: f[o + 1], z: f[o + 2], turn: f[o + 3], face: f[o + 4] }; }).sort((a, b) => a.d - b.d);
  const isBack = (l: { d: number; z: number }) => l.d < axisAt(t, l.z, room).d;
  const leaf = ({ i, x, d, z, turn, face }: (typeof leaves)[number]) => {
    const [px, py] = at(x, d, z);
    const air = Math.min(1, z / 45); // on the ground it lies flat, in the air it tumbles
    const seenFace = mix(1, Math.abs(face) < 0.09 ? 0.09 : face, air);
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
    <Full opacity={seen * ramp(t, 0, 12)}>
      <g transform={`translate(${W / 2} ${H * 0.945}) scale(${u})`}>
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
    return <ellipse cy={-(8 * n - 0.545 * n * n) * cm} rx={8.5 * size * k} ry={(8.5 * size + speed * 2.2) * k} fill="#8DB9F5" stroke={INK} strokeWidth={3.4 * k} opacity={ramp(age, -8, -5)} />;
  }
  if (age > 11) return null;
  // the crater closes and throws a thin column up, with a ball on top
  const jet = age > 3 && age < 11 ? Math.sin((Math.PI * (age - 3)) / 8) * 3.8 * size * cm : 0;
  return (
    <g fill="#8DB9F5" stroke={INK} strokeWidth={3 * k}>
      {age < 9 && range(7).map((i) => { const side = Math.cos(i * 0.9 + id) * (1.2 + 0.62 * age); const up = (1.5 - 0.17 * age) * age * mix(0.45, 0.8, pick(i + id * 7, "rc")); return up > 0 ? <circle key={i} cx={side * cm * size} cy={(-up * size + Math.sin(i * 0.9 + id) * (0.8 + 0.4 * age) * 0.6) * cm * 0.8} r={3.8 * k * mix(0.7, 1.2, pick(i, "rr"))} strokeWidth={2 * k} /> : null; })}
      {jet > 0 && <path d={`M${-19 * k} 0 Q${-6 * k} ${-4 * k} ${-5 * k} ${-jet * 0.8} A${8.5 * k} ${8.5 * k} 0 1 1 ${5 * k} ${-jet * 0.8} Q${6 * k} ${-4 * k} ${19 * k} 0 Z`} />}
    </g>
  );
};
/** Drops fall into a puddle: their rings run apart as real water waves do, cross and add up. A paper boat rides them. */
export const Ripples: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx({ ...fx, duration });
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
  const come = EASE.out(ramp(t, 0, 18));
  const boat = { x: half * 0.64, y: tall * 0.66 };
  const bk = (1 - boat.y / horizon) * 1.3;
  const [bx, bz] = [boat.x / (bk * PX_PER_CM), depthAt(boat.y)];
  const [lift, lean] = [heightAt(bx, bz) * 150, (heightAt(bx + 1.6, bz) - heightAt(bx - 1.6, bz)) * -170];
  return (
    <Full opacity={seen * ramp(t, 0, 8)}>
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
        <g transform={`translate(${boat.x} ${(-boat.y - lift + 60 * (1 - come)).toFixed(1)}) rotate(${Math.max(-14, Math.min(14, lean)).toFixed(2)}) scale(${bk.toFixed(3)})`} opacity={ramp(t, 8, 16)}>
          <ellipse cy="14" rx="58" ry="9" fill="#3E74CC" opacity="0.4" />
          <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round"><path d="M-27 -18 L0 -66 L27 -18 Z" fill="#fff" /><path d="M0 -66 L27 -18 H0 Z" fill="#DCE5F4" /><path d="M-66 -28 L0 -14 L66 -28 L40 14 H-40 Z" fill="#fff" /><path d="M0 -14 L66 -28 L40 14 H8 Z" fill="#DCE5F4" /></g>
        </g>
        {places.map((p) => <g key={p.id} transform={`translate(${p.x.toFixed(1)} ${(-p.y).toFixed(1)})`}><Splash drop={p} k={p.k} /></g>)}
      </g>
    </Full>
  );
};
