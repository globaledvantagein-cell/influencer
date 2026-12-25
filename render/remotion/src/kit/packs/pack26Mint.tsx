import React, { useId } from "react";
import { EASE } from "../motion";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { box, type Dot, n1, open, oval, plain, poly, sheetOf } from "./pack26Page";
import { hump, soft, softStart } from "./packTiming";

/**
 * `mintStrike`: a coin press seen from very near, in slow motion. It is a knuckle-joint press, as mints have used them since
 * Uhlhorn built his in 1817: a flywheel pushes the knee of two links straight, and just before they are straight they press
 * hardest. A finger pushes a blank into the collar and the finished coin out of it. Pictures only, no amount on the coin.
 * Lengths are pixels, y = 0 is the table, minus is up. Times are ticks; the first strike is at STRIKE, then one every EVERY.
 */
export const STRIKE = 46;
export const EVERY = 72;
const GOLD = { side: "#A9670B", edge: "#D08E14", face: "#F7BE38", field: "#FFD766", light: "#FFF3BC", mark: "#8A5606" };
const BLUE = { face: "#2F78E6", light: "#7FB0FA", dark: "#174FA8", deep: "#0E3576" };
const STEEL = { face: "#C3CDDF", light: "#F4F7FC", dark: "#8693AE", deep: "#56637F" };
const R = 72; // a coin in the press and in the row
const FLAT = 0.27; // how open a lying disc is seen
const DIE = -152; // height of the lower die's face
const LINK = 82;
const TOP = -450;

/* ------------------------------------------------------------------ a coin */
const spot = (a: number, r: number): Dot => [Math.cos(a) * r, Math.sin(a) * r];
const EURO = (() => {
  const arc = (r: number, back = false) => { const list = range(19).map((i) => spot(((-46 - (i / 18) * 268) * Math.PI) / 180, r)); return (back ? list.reverse() : list).map(([x, y]): Dot => [x + 5, y]); };
  return `${poly([...arc(34), ...arc(22, true)])}M-38 -12H16L13 -3H-38ZM-38 4H11L8 13H-38Z`;
})();
const BEADS = range(40).map((i) => { const [x, y] = spot((i / 40) * Math.PI * 2, 59); return oval(x, y, 2.2); }).join("");
const RAYS = range(48).map((i) => { const a = (i / 48) * Math.PI * 2; return `M${spot(a, 44).map(n1).join(" ")}L${spot(a, 53).map(n1).join(" ")}`; }).join("");
type CoinAt = { x: number; y: number; face: number; spin: number; ex: number; ey: number; struck: number; hot?: number; r?: number };
/** One coin: `struck` = 0 a blank, 1 with its relief; `ex`, `ey` = where its edge is seen; `hot` = glow of the metal. */
const Coin: React.FC<CoinAt> = ({ x, y, face, spin, ex, ey, struck, hot = 0, r = R }) => {
  const k = r / 72;
  const n = 44;
  const rim = range(n).map((i) => { const a = (i / n) * Math.PI * 2; const [u, v] = [Math.cos(a), Math.sin(a)]; return { p: [u * r, v * r * face] as Dot, isSide: u * ex * face + v * ey > 0 }; });
  const ribs = Math.hypot(ex, ey) > 4 ? range(26).map((i) => { const a = (i / 26) * Math.PI * 2 + spin; const [u, v] = [Math.cos(a), Math.sin(a)]; const lit = u * ex * face + v * ey; return lit > 2 ? `M${n1(u * r)} ${n1(v * r * face)}l${n1(ex)} ${n1(ey)}` : ""; }).join("") : "";
  const deg = (spin * 180) / Math.PI;
  const [lx, ly] = [-1.8 * Math.cos(spin) - 2.4 * Math.sin(spin), 1.8 * Math.sin(spin) - 2.4 * Math.cos(spin)]; // the light stays upper left while the coin turns
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <path d={poly(rim.map(({ p, isSide }): Dot => (isSide ? [p[0] + ex, p[1] + ey] : p)))} fill={GOLD.side} stroke={INK} strokeWidth="4.500" />
      <path d={ribs} stroke={INK} strokeWidth="2" opacity="0.6" />
      <path d={oval(0, 0, r, r * face)} fill={GOLD.face} stroke={INK} strokeWidth="3.600" />
      <g transform={`scale(${n1(k)} ${(k * face).toFixed(4)})`}>
        <path d={oval(0, 0, 64)} fill={GOLD.field} stroke={GOLD.edge} strokeWidth="4" />
        <path d="M-60 -22A64 64 0 0 1 10 -63L30 -56A64 64 0 0 0 -50 40Z" fill={GOLD.light} opacity="0.55" />
        {struck > 0.01 && (
          <g transform={`rotate(${n1(deg)})`} opacity={struck.toFixed(3)}>
            <path d={BEADS} fill={GOLD.face} stroke={GOLD.mark} strokeWidth="1.500" /><path d={RAYS} stroke={GOLD.edge} strokeWidth="2.600" />
            <path d={EURO} fill={GOLD.mark} transform={`translate(${n1(-lx)} ${n1(-ly)})`} /><path d={EURO} fill={GOLD.light} transform={`translate(${n1(lx)} ${n1(ly)})`} /><path d={EURO} fill={GOLD.face} stroke={INK} strokeWidth="2.200" />
          </g>
        )}
      </g>
      {hot > 0.01 && <path d={oval(0, 0, r, r * face)} fill="#FF6A1F" opacity={n1(hot * 0.62)} />}
      <path d={open(range(9).map((i) => { const a = Math.PI * (1.08 + (i / 8) * 0.36); return [Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93 * face]; }))} fill="none" stroke="#FFFFFF" strokeWidth="3.600" opacity="0.85" />
    </g>
  );
};

/* ------------------------------------------------------------------ the machine in time */
const near = (t: number) => Math.max(0, Math.round((t - STRIKE) / EVERY));
/** How far the knee is pushed straight: 1 at the strike, 0 while the coin is changed. */
const pressedAt = (t: number) => { const age = t - STRIKE - near(t) * EVERY; const p = age < 0 ? soft(age, -30, 0) : age < 9 ? 1 : 1 - soft(age, 9, 32); return age < -30 ? 0 : p; };
/** Pushing finger: 0 = back, 1 = the blank lies in the collar. The one for strike `i` works before it. */
const fingerAt = (t: number) => { const i = Math.ceil((t - STRIKE + 10) / EVERY); const age = t - STRIKE - i * EVERY; return soft(age, -58, -36) * (1 - soft(age, -34, -14)); };

const makePlan = (wide: number, isShort: boolean) => {
  const press = isShort ? 336 : 372;
  const chute = press + 176; // here a coin leaves the plate and gets up on its edge
  const pitch = 60;
  const last = wide - (isShort ? 76 : 110);
  const most = Math.floor((last - chute - (isShort ? 150 : 660)) / pitch); // so many stand in the row, then it moves on
  const start = isShort ? 2 : 3; // coins of earlier strikes
  return { press, chute, pitch, last, most, start, wide };
};
type Plan = ReturnType<typeof makePlan>;
/** When coin `i` reaches the row, and how the row makes room for it. */
const rollTime = (plan: Plan, i: number) => { const slot = plan.last - plan.pitch * Math.min(plan.most, i + plan.start); return 26 + (slot - plan.chute) / 8.5; };
const readyAt = (i: number) => STRIKE + i * EVERY;
const rowShift = (plan: Plan, t: number) => { let s = 0; for (let i = plan.most - plan.start + 1; i * EVERY + STRIKE < t; i++) { if (i < 0) continue; const at = readyAt(i) + 40 + rollTime(plan, i); s += soft(t, at - 16, at + 14); } return s * plan.pitch; };
/** Place of the coin of strike `i` (i below 0: it stood there before). */
const coinAt = (plan: Plan, i: number, t: number): CoinAt | null => {
  const age = t - readyAt(i);
  const slot = plan.last - plan.pitch * (i + plan.start) + rowShift(plan, t);
  const standing: CoinAt = { x: slot, y: -R - 1, face: 0.98, spin: (slot - plan.last) / R, ex: 9, ey: 0, struck: 1 };
  if (i < 0) return standing;
  if (age < -60) return null;
  const hot = soft(age, -3, 4) * (1 - soft(age, 14, 74));
  const [lying, struck] = [{ face: FLAT, ex: 0, ey: 15 }, soft(age, -2, 1)];
  const feed = soft(age, -58, -36);
  if (age < 12) return { x: mix(plan.press - 252, plan.press, feed), y: DIE - 8, spin: 0, ...lying, struck, hot };
  const push = soft(age, 14, 40); // the next blank pushes it out
  if (age < 40) return { x: mix(plan.press, plan.chute, push), y: DIE - 8 - 7 * hump(age - 10, 24), spin: 0, ...lying, struck: 1, hot };
  // down the chute it gets up on its edge and rolls
  const a = age - 40;
  const long = rollTime(plan, i);
  const goal = plan.last - plan.pitch * Math.min(plan.most, i + plan.start) - (i + plan.start > plan.most ? plan.pitch : 0);
  const p = Math.min(1, a / long);
  const way = p * p * (3 - 2 * p) * 0.35 + (1 - (1 - p) ** 2.2) * 0.65; // it starts from rest and rolls out
  const free = plan.chute + (goal - plan.chute) * way * soft(a, 0, 10);
  const x = Math.max(free, 0) + (i + plan.start > plan.most ? plan.pitch * soft(t, readyAt(i) + 40 + long - 16, readyAt(i) + 40 + long + 14) : 0);
  const settled = i + plan.start > plan.most ? Math.max(0, rowShift(plan, t) - plan.pitch * (i + plan.start - plan.most)) : 0;
  const down = EASE.inOut(Math.min(1, a / 26));
  return { x: x + settled + rowBefore(plan, i, t), y: mix(DIE - 8, -R - 1, down), face: mix(FLAT, 0.98, soft(a, 2, 27)), spin: (x + settled + rowBefore(plan, i, t) - plan.chute) / R, ex: 9 * soft(a, 4, 27), ey: 15 * (1 - soft(a, 2, 27)), struck: 1, hot };
};
/** A coin of the first ones already stands when the row starts to move. */
const rowBefore = (plan: Plan, i: number, t: number) => (i + plan.start > plan.most ? 0 : rowShift(plan, t));

/* ------------------------------------------------------------------ light and sparks */
const Sparks: React.FC<{ x: number; y: number; age: number; seed: number }> = ({ x, y, age, seed }) => {
  if (age <= 0 || age > 62) return null;
  const [bright, dim]: string[] = ["", ""].map((_, tone) => range(26).map((j) => {
    const i = j * 2 + tone + seed * 60;
    const a = mix(-0.42, 0.34, pick(i, "ska")) * Math.PI * (pick(i, "skw") < 0.5 ? 1 : -1);
    const v = mix(5, 13, pick(i, "skv"));
    const [vx, vy] = [Math.cos(a) * v * (pick(i, "skw") < 0.5 ? 1 : -1), -Math.abs(Math.sin(a)) * v - 1.6];
    const life = mix(30, 60, pick(i, "skl"));
    if (age > life) return "";
    const at = (s: number): Dot => { const q = (1 - Math.exp(-0.045 * s)) / 0.045; return [x + Math.sign(vx) * R * 0.98 + vx * q, y + vy * q + 0.085 * s * s]; };
    const tail = 4.2 * (1 - soft(age, life * 0.5, life)) * soft(age, 0, 5);
    const [p, q] = [at(age), at(Math.max(0, age - tail))];
    return p[1] > -4 || tail < 0.1 ? "" : `M${n1(q[0])} ${n1(q[1])}L${n1(p[0])} ${n1(p[1])}`;
  }).join(""));
  return <g fill="none" strokeLinecap="round"><path d={bright + dim} stroke="#B4550A" strokeWidth="8" /><path d={dim} stroke="#FF9A2E" strokeWidth="4.600" /><path d={bright} stroke="#FFE58A" strokeWidth="4.600" /></g>;
};
/** The ring of light that runs out over plate and table after a strike. */
const LightRing: React.FC<{ x: number; y: number; age: number; wide: number }> = ({ x, y, age, wide }) => {
  if (age <= 0 || age > 60) return null;
  const go = 1 - (1 - age / 60) ** 2.4;
  const r = mix(R, wide, go);
  const seen = soft(age, 0, 7) * (1 - soft(age, 18, 60));
  return (
    <g fill="none">
      <path d={oval(x, y, r, r * FLAT)} stroke="#FFC53D" strokeWidth={n1(30 * (1 - go) + 8)} opacity={n1(seen * 0.5)} />
      <path d={oval(x, y, r, r * FLAT)} stroke="#FFFFFF" strokeWidth={n1(9 * (1 - go) + 3)} opacity={n1(seen * 0.95)} />
      <path d={oval(x, y, r * 0.8, r * 0.8 * FLAT)} stroke="#FFFFFF" strokeWidth="3" opacity={n1(seen * 0.5)} />
    </g>
  );
};
const gear = (x: number, y: number, r: number, teeth: number, turn: number) => poly(range(teeth * 4).map((i): Dot => { const a = (i / (teeth * 4)) * Math.PI * 2 + turn; const q = i % 4 < 2 ? r : r * 0.86; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; })) + oval(x, y, r * 0.55);

const Machine: React.FC<{ id: string; plan: Plan; t: number; part: "back" | "front" }> = ({ id, plan: { press: x, chute }, t, part }) => {
  const p = pressedAt(t);
  const d = 62 * (1 - p); // the knee stands out so far
  const knee = [x - d, TOP + 26 + Math.sqrt(LINK * LINK - d * d)] as const;
  const pin = TOP + 26 + 2 * Math.sqrt(LINK * LINK - d * d);
  if (part === "back") return (
    <g stroke={INK}>
      {/* two columns with the yoke, cast iron, painted */}
      <path d={`M${x - 178} 0V${TOP + 40}Q${x - 178} ${TOP - 8} ${x - 130} ${TOP - 8}H${x + 130}Q${x + 178} ${TOP - 8} ${x + 178} ${TOP + 40}V0H${x + 126}V${TOP + 74}Q${x + 126} ${TOP + 50} ${x + 102} ${TOP + 50}H${x - 102}Q${x - 126} ${TOP + 50} ${x - 126} ${TOP + 74}V0Z`} fill={BLUE.face} strokeWidth="6" />
      <path d={`M${x - 168} -160V${TOP + 42}Q${x - 168} ${TOP + 4} ${x - 128} ${TOP + 4}H${x + 100}`} fill="none" stroke={BLUE.light} strokeWidth="7" /><path d={`M${x + 134} -160V${TOP + 72}M${x - 134} -160V${TOP + 78}`} fill="none" stroke={BLUE.dark} strokeWidth="9" />
      <path d={range(4).map((i) => oval(x - 152, -190 - i * 62, 6) + oval(x + 152, -230 - i * 62, 6)).join("")} fill={BLUE.light} strokeWidth="2.600" />
      {/* the two links and their pins */}
      <path d={`M${x} ${TOP + 26}L${n1(knee[0])} ${n1(knee[1])}L${x} ${n1(pin)}`} fill="none" strokeWidth="38" /><path d={`M${x} ${TOP + 26}L${n1(knee[0])} ${n1(knee[1])}L${x} ${n1(pin)}`} fill="none" stroke={STEEL.face} strokeWidth="27" /><path d={`M${x - 6} ${TOP + 26}L${n1(knee[0] - 6)} ${n1(knee[1])}L${x - 6} ${n1(pin)}`} fill="none" stroke={STEEL.light} strokeWidth="6" />
      <path d={`M${n1(knee[0])} ${n1(knee[1])}L${x - 200} ${n1(knee[1] + 8)}`} fill="none" strokeWidth="24" /><path d={`M${n1(knee[0])} ${n1(knee[1])}L${x - 200} ${n1(knee[1] + 8)}`} fill="none" stroke="#E0A211" strokeWidth="14" />
      <path d={oval(x, TOP + 26, 13) + oval(knee[0], knee[1], 14) + oval(x, pin, 13)} fill={STEEL.dark} strokeWidth="4.500" /><path d={oval(x - 3, TOP + 23, 4) + oval(knee[0] - 3, knee[1] - 3, 4) + oval(x - 3, pin - 3, 4)} fill={STEEL.light} stroke="none" />
      {/* ram with its warning stripes, die holder, upper die */}
      <g transform={`translate(${x} ${n1(pin)})`}>
        <path d="M-108 12H108V62H-108Z" fill={BLUE.face} strokeWidth="5" /><path d="M-104 17H104" stroke={BLUE.light} strokeWidth="5" />
        <clipPath id={`${id}stripes`}><path d="M-106 40H106V60H-106Z" /></clipPath><g clipPath={`url(#${id}stripes)`} stroke="none"><path d="M-106 40H106V60H-106Z" fill="#FFC53D" /><path d={range(9).map((i) => `M${-116 + i * 28} 62l22 -24h14l-22 24Z`).join("")} fill={INK} /></g><path d="M-108 40H108" strokeWidth="3" />
        <path d={`M-84 62H84V88A84 ${n1(84 * FLAT * 0.6)} 0 0 1 -84 88Z`} fill={STEEL.dark} strokeWidth="5" /><path d="M-74 68V92" stroke={STEEL.light} strokeWidth="6" />
        <path d={`M-70 96V122A70 ${n1(70 * FLAT)} 0 0 0 70 122V96A84 12 0 0 1 -70 96Z`} fill={STEEL.face} strokeWidth="5" /><path d="M-56 106V130M-44 108V133" stroke={STEEL.light} strokeWidth="6" /><path d="M54 106V130" stroke={STEEL.deep} strokeWidth="9" opacity="0.6" />
      </g>
      {/* anvil block and lower die, the plate the coins slide over */}
      <path d={`M${x - 126} ${DIE + 66}H${x + 126}V0H${x - 126}Z`} fill={BLUE.dark} strokeWidth="6" /><path d={`M${x - 118} ${DIE + 74}H${x + 118}`} stroke={BLUE.face} strokeWidth="7" />
      <path d={`M-60 ${DIE - 14}L${x - 118} ${DIE - 14}V${DIE + 26}H-60Z`} fill={STEEL.dark} strokeWidth="5" />
      <path d={`M${x - 126} ${DIE - 16}H${chute + 14}Q${chute + 40} ${DIE - 14} ${chute + 56} ${DIE + 28}L${chute + 82} ${DIE + 104}L${chute + 60} ${DIE + 112}L${chute + 30} ${DIE + 44}Q${chute + 20} ${DIE + 26} ${chute} ${DIE + 26}H${x - 126}Z`} fill={STEEL.face} strokeWidth="5" />
      <path d={`M-60 ${DIE - 9}H${chute + 12}Q${chute + 34} ${DIE - 8} ${chute + 50} ${DIE + 30}`} fill="none" stroke={STEEL.light} strokeWidth="6" />
      <path d={oval(x, DIE + 6, 92, 92 * FLAT)} fill={STEEL.deep} strokeWidth="5" /><path d={oval(x, DIE + 3, 82, 82 * FLAT)} fill={STEEL.face} strokeWidth="3.600" />
      <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return oval(x + Math.cos(a) * 87, DIE + 5 + Math.sin(a) * 87 * FLAT, 3.2, 1.8); }).join("")} fill={INK} stroke="none" />
    </g>
  );
  const press = hump(t - STRIKE - near(t) * EVERY + 14, 50);
  return (
    <g stroke={INK}>
      {/* front of the anvil with an oil gauge (no figures) and lamps */}
      <g transform={`translate(${x} ${DIE + 111}) scale(0.88 0.84)`}>
        <path d={box(-104, -36, 208, 84)} fill={BLUE.face} strokeWidth="4.500" /><path d={oval(-94, -26, 3.4) + oval(94, -26, 3.4) + oval(-94, 38, 3.4) + oval(94, 38, 3.4)} fill={STEEL.light} strokeWidth="2.200" />
        <circle cx="-52" cy="6" r="29" fill="#FFFFFF" strokeWidth="5" /><path d={range(9).map((i) => { const a = Math.PI * (0.8 + i * 0.175); return `M${n1(-52 + Math.cos(a) * 24)} ${n1(6 + Math.sin(a) * 24)}L${n1(-52 + Math.cos(a) * 19)} ${n1(6 + Math.sin(a) * 19)}`; }).join("")} strokeWidth="2.600" />
        <path d="M-66 24A23 23 0 0 1 -75 3" transform="rotate(170 -52 6)" fill="none" stroke="#D93025" strokeWidth="5" />
        <path d="M-52 6L-70 13" strokeWidth="4.500" transform={`rotate(${n1(press * 190)} -52 6)`} /><circle cx="-52" cy="6" r="4.500" fill={INK} stroke="none" />
        <circle cx="14" cy="-8" r="11" fill={press > 0.5 ? "#FFE08A" : "#E0A211"} strokeWidth="4" /><circle cx="14" cy="22" r="11" fill="#46C66F" strokeWidth="4" /><path d="M9 -13L14 -14M9 17L14 16" stroke="#FFFFFF" strokeWidth="3.600" />
        <path d="M44 -16H88M44 -2H88M44 12H88M44 26H88" stroke={BLUE.deep} strokeWidth="6" />
      </g>
    </g>
  );
};

const makeFlakes = range(42).map((i) => {
  const a = i * 2.39996 + pick(i, "fka") * 0.5;
  const far = mix(0.9, 1.42, pick(i, "fkr"));
  return { a, far, isFront: pick(i, "fkf") < 0.42, size: mix(4.2, 11, pick(i, "fks") ** 1.5), roll: mix(0.03, 0.075, pick(i, "fkt")) * (i % 2 ? 1 : -1), lean: pick(i, "fkl") * 6.28, bend: mix(0.2, 0.8, pick(i, "fkb")), late: pick(i, "fkd") * 10 };
});

export const MintStrike: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plain(useId());
  if (!isOn) return null;
  const sheet = sheetOf(props.zone, W, H);
  const bench = sheet.isShort ? H - 46 : sheet.words.top - 22;
  const s = Math.min(1.16, (bench - (sheet.isShort ? sheet.near : 34)) / 460);
  const plan = makePlan(W / s, sheet.isShort);
  const { press, wide } = plan;
  const come = (from: number) => 1 - soft(t, from, from + 22);
  const i = near(t);
  const age = t - readyAt(i);
  const finger = fingerAt(t);
  const wheel = softStart(t, 16) * 0.05;
  const from = -plan.start;
  const newest = Math.floor((t - STRIKE + 60) / EVERY);
  const coins = range(newest - from + 1).map((j) => ({ i: from + j, at: coinAt(plan, from + j, t) })).filter((c) => c.at && c.at.x < wide + 160) as { i: number; at: CoinAt }[];
  const [lying, standing] = [coins.filter((c) => t - readyAt(c.i) < 40 && c.i >= 0), coins.filter((c) => c.i < 0 || t - readyAt(c.i) >= 40)];
  const glow = hump(age + 6, 56);
  const stack = 6; // blanks waiting in the tube
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFF3BC" stopOpacity="0.95" /><stop offset="0.35" stopColor="#FFC53D" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0" /></radialGradient></defs>
      <g transform={`translate(0 ${n1(bench)}) scale(${n1(s)})`}>
        {/* far away: the hall with its wheels */}
        <g fill="#CFCBEA" fillRule="evenodd" opacity={n1(0.55 * (1 - come(-4)))}>
          <path d={gear(press + 330, -330, 92, 14, wheel * 0.7) + gear(press + 330 + 150, -258, 64, 10, -wheel * 1.0 + 0.2) + (sheet.isShort ? "" : gear(wide - 320, -262, 92, 14, wheel * 0.7) + gear(wide - 168, -196, 64, 10, -wheel + 0.2))} />
        </g>
        <g transform={`translate(0 ${n1(come(-6) * 60)})`}>
          <path d={box(-60, -14, wide + 120, 34)} fill="#D7DCE8" /><path d={box(-60, 20, wide + 120, sheet.isShort ? 90 : 9)} fill="#5F6C8A" /><path d={`M-60 -10H${n1(wide + 60)}`} stroke="#FFFFFF" strokeWidth="4" />
          <path d={range(14).map((j) => { const x = mix(-40, wide, pick(j, "mbx")); return `M${n1(x)} ${n1(mix(-4, 14, pick(j, "mby")))}h${n1(mix(20, 90, pick(j, "mbw")))}`; }).join("")} stroke="#B9C2D5" strokeWidth="3" /><path d={`M-60 -14H${n1(wide + 60)}M-60 20H${n1(wide + 60)}`} stroke={INK} strokeWidth="4" />
        </g>
        {/* the flywheel stands behind the press, half out of the picture */}
        <g transform={`translate(0 ${n1(come(0) * 90)})`} opacity={(1 - come(0)).toFixed(3)}>
          <g transform={`translate(${press - 252} -352)`} stroke={INK}><circle r="112" fill="none" strokeWidth="36" /><circle r="112" fill="none" stroke="#D93025" strokeWidth="25" /><path d={range(9).map((j) => { const a = Math.PI * (1.05 + j * 0.055); return `${j ? "L" : "M"}${spot(a, 117).map(n1).join(" ")}`; }).join("")} fill="none" stroke="#FF9A92" strokeWidth="7" />
            <g transform={`rotate(${n1((wheel * 180) / Math.PI)})`}><path d={range(6).map((j) => `M0 0L${spot((j * Math.PI) / 3, 100).map(n1).join(" ")}`).join("")} strokeWidth="19" /><path d={range(6).map((j) => `M0 0L${spot((j * Math.PI) / 3, 100).map(n1).join(" ")}`).join("")} stroke="#B7282B" strokeWidth="10" /></g><circle r="22" fill={STEEL.face} strokeWidth="5" /><circle r="8" fill={STEEL.deep} strokeWidth="3.600" /></g>
          <Machine id={id} plan={plan} t={t} part="back" />
        </g>
        <path d={oval(press, DIE - 6, 250, 170)} fill={`url(#${id}glow)`} opacity={n1(glow * 0.62)} />
        <LightRing x={press} y={DIE} age={age + 1} wide={sheet.isShort ? 760 : 900} />
        <g opacity={(1 - come(2)).toFixed(3)} transform={`translate(0 ${n1(come(2) * 80)})`}>
          <path d={standing.map(({ at }) => oval(at.x + 14, 2, 62 * at.face, 8)).join("")} fill={INK} opacity="0.22" />
          {standing.map(({ i: n, at }) => <Coin key={n} {...at} />)}
          {lying.map(({ i: n, at }) => <Coin key={n} {...at} />)}
        </g>
        <g transform={`translate(0 ${n1(come(0) * 90)})`} opacity={(1 - come(0)).toFixed(3)}>
          {/* the tube with blanks and the finger that pushes the lowest one */}
          <g transform={`translate(${press - 252} 0)`}>
            {range(stack).map((j) => <g key={j} transform={`translate(0 ${n1(DIE - 26 - j * 19)})`}><path d={`M-72 0V13A72 ${n1(72 * FLAT)} 0 0 0 72 13V0Z`} fill={GOLD.side} stroke={INK} strokeWidth="3.600" /><path d={oval(0, 0, 72, 72 * FLAT)} fill={GOLD.field} stroke={INK} strokeWidth="3.600" /></g>)}
            <path d={`M-84 ${DIE - 10}V${DIE - 176}H-74V${DIE - 10}ZM74 ${DIE - 36}V${DIE - 176}H84V${DIE - 36}Z`} fill={STEEL.face} stroke={INK} strokeWidth="4" /><path d={`M-60 ${DIE - 44}V${DIE - 160}`} stroke="#FFFFFF" strokeWidth="8" opacity="0.7" />
          </g>
          <g transform={`translate(${n1(press - 252 - 116 + finger * 252)} ${DIE - 6})`} stroke={INK}><path d="M-300 -9H30L44 -3V9L30 13H-300Z" fill="#E0A211" strokeWidth="4.500" /><path d="M-290 -4H26" stroke="#FFE08A" strokeWidth="4" /></g>
          <Machine id={id} plan={plan} t={t} part="front" />
        </g>
        <Sparks x={press} y={DIE - 8} age={age} seed={i % 5} />
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object, in units of its board */
export const MintStrikeFlakes: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  if (!isOn || t < STRIKE) return null;
  const ceiling = H > W ? -(props.room ?? 30) + 6 : -40;
  // every strike sends a soft push through the cloud
  const pushAt = (late: number) => { const i = Math.floor((t - STRIKE - late) / EVERY); const age = t - STRIKE - late - i * EVERY; return i < 0 ? 0 : Math.min(1, age / 9) ** 2 * Math.exp(-Math.max(0, age - 4) / 20); };
  const tones: Record<string, string> = {};
  const add = (key: string, d: string) => { tones[key] = (tones[key] ?? "") + d; };
  makeFlakes.forEach(({ a, far, isFront, size, roll, lean, bend, late }, i) => {
    const age = t - STRIKE - late;
    if (age <= 0) return;
    const out = 1 - Math.exp(-(age * age) / (age + 10) / 13);
    const turn = a + 0.0042 * age + 0.5 * (1 - out);
    const [rx, ry] = [104 * far + 12 * pushAt(late), 92 * far + 9 * pushAt(late)];
    const x = 100 + Math.cos(turn) * rx * (0.62 + 0.38 * out);
    let y = 96 + (1 - out) * 34 + Math.sin(turn) * ry * (0.62 + 0.38 * out) + Math.sin(age * 0.03 + i) * 3;
    // it stays between the site's name and the words: near the border it is pushed back softly
    const low = 184; y = y > low - 24 ? low - 24 + 24 * Math.tanh((y - low + 24) / 24) : y < ceiling + 20 ? ceiling + 20 - 20 * Math.tanh((ceiling + 20 - y) / 20) : y;
    const [tip, side] = [age * roll + lean, age * roll * 0.7 + lean * 2];
    const [open1, c, s1] = [Math.cos(tip), Math.cos(side), Math.sin(side)];
    const grown = size * soft(age, 0, 16);
    // a curled shaving: four corners and a bend, seen from the side it is thin
    const p = (u: number, v: number): string => { const [q, w] = [u * grown * 1.5, v * grown * (Math.abs(open1) * 0.74 + 0.28)]; return `${n1(x + q * c - w * s1)} ${n1(y + q * s1 + w * c)}`; };
    add(`${isFront ? "f" : "b"}${open1 * Math.sin(side + 0.8) > 0.42 ? 2 : open1 > -0.2 ? 1 : 0}`, `M${p(-1, -0.5)}Q${p(0, -0.8 - bend)} ${p(1, -0.35)}L${p(0.8, 0.5)}Q${p(0, 0.55 - bend * 0.6)} ${p(-0.85, 0.6)}Z`);
  });
  const i = near(t);
  const age = t - readyAt(i) - 6;
  const go = age > 0 ? 1 - (1 - Math.min(1, age / 56)) ** 2.4 : 0;
  const shown = age > 0 ? soft(age, 0, 8) * (1 - soft(age, 20, 56)) : 0;
  const layer = (side: "f" | "b") => <>{[["#C27A0C", 0], ["#FFC53D", 1], ["#FFF1B0", 2]].map(([color, n]) => tones[`${side}${n}`] && <path key={n} d={tones[`${side}${n}`]} fill={color as string} stroke={INK} strokeWidth="1.500" />)}</>;
  return (
    <>
      <OnObject size={props.size} opacity={seen} isBehind>
        {shown > 0.01 && <g fill="none"><path d={oval(100, 184, mix(60, 165, go), mix(9, 24, go))} stroke="#FFC53D" strokeWidth={n1(mix(8, 2.5, go))} opacity={n1(shown * 0.55)} /><path d={oval(100, 184, mix(60, 165, go), mix(9, 24, go))} stroke="#FFFFFF" strokeWidth="2" opacity={n1(shown)} /></g>}
        {layer("b")}
      </OnObject>
      <OnObject size={props.size} opacity={seen}>{layer("f")}</OnObject>
    </>
  );
};
