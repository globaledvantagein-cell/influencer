import React, { useMemo } from "react";
import { BLUE, BLUE_D, BLUE_L, YELLOW } from "../objectStyle";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { Bench, Cart, CART, Dominoes, FarWheels, Form, Frame, Gutter, Links, Marble, MarbleOnWay, Near, Pedal, place, Press, Rail, Stamp, STEEL, Tray } from "./pack33MachineParts";
import { alongWay, curve, n1, n2, open, oval, type P2, pageOf, TAU } from "./pack33Page";
import { worksOf } from "./pack33Works";
import { soft, soften } from "./softMotion";

/** paperMachine: a form goes through a chain reaction and comes out as a finished card. How it works: pack33Works.ts. */
export const MachineScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const works = useMemo(() => worksOf(page), [page]);
  if (!isOn) return null;
  const { isShort, low } = page;
  const { q, floor, times, chute } = works;
  const p = works.formAt(t);
  const at = t >= times.tips + 1 && t < times.enters + 8 ? alongWay(chute, p * chute.long) : null;
  const far: [number, number, number][] = isShort ? [[330, floor - 150 * q, 1.5 * q], [806, floor - 128 * q, 1.12 * q], [1010, low + 130 * q, 1.05 * q]] : [[330, 330, 1.35], [560, 250, 0.9], [1290, 330, 1], [1822, 330, 1.1], [1770, 760, 0.9]];
  return (
    <Full opacity={seen * soft(t, -8, 10)}>
      <FarWheels spots={isShort || page.words.right < 1660 ? far : far.slice(0, 4)} turn={works.wheelAt(t) + t * 0.05} />
      <Bench works={works} W={W} H={H} />
      <Frame works={works} isShort={isShort} />
      <Gutter way={works.slideWay} q={q * 1.12} tone={[BLUE_L, BLUE, BLUE_D]} />
      <Pedal works={works} t={t} />
      <Links works={works} t={t} />
      <MarbleOnWay works={works} t={t} />
      <Stamp works={works} t={t} part="back" />
      <Rail works={works} />
      <Gutter way={chute} q={q} tone={[BLUE_L, BLUE, BLUE_D]} />
      <Cart works={works} t={t} />
      {at && <g transform={`${place(at.x, at.y - 4 * q, at.a * 0.7, q * CART * (1 - 0.42 * soft(p, 0.4, 1)))} matrix(1.05 0 -0.3 0.66 0 0)`} opacity={n2(1 - soft(t, times.enters - 1, times.enters + 7))}><Form done={1} /></g>}
      <Stamp works={works} t={t} part="front" />
      <Dominoes works={works} t={t} />
      <Tray works={works} t={t} />
      <Press works={works} t={t} />
      <Near W={W} H={H} isShort={isShort} />
    </Full>
  );
};

/* ------------------------------------------------ round the object: a marble run without an end */
// A round track: on the right a chain lifts the marbles behind the object, from there they roll down in front of its foot.
const RING = { x: 100, y: 174, r: 116, flat: 0.2, high: 86 };
const [LIFT_FROM, LIFT_TO] = [0.05, 0.27]; // share of the round trip that is the lift
const heightAt = (p: number) => { const u = ((p % 1) + 1) % 1; return RING.high * (u < LIFT_FROM ? 0 : u < LIFT_TO ? soften((u - LIFT_FROM) / (LIFT_TO - LIFT_FROM)) : 1 - soften((u - LIFT_TO) / (1 - LIFT_TO))); };
const angleOf = (p: number) => 0.9 - p * TAU; // starts at the front right and goes behind over the right side
const spotAt = (p: number): [number, number, number] => { const a = angleOf(p); return [RING.x + RING.r * Math.cos(a), RING.y + RING.r * RING.flat * Math.sin(a) - heightAt(p), Math.sin(a)]; };
/** Share of the round trip a marble has made, tick by tick: the chain has its own speed, then its weight takes over. */
const LOOP = (() => {
  const out = [0];
  const whole = TAU * RING.r;
  let [p, v] = [0, 2.4];
  for (let n = 1; n < 6000 && p < 1; n++) {
    const slope = (heightAt(p) - heightAt(p + 0.002)) / 0.002 / whole;
    v += (p > LIFT_FROM && p < LIFT_TO ? (2.2 - v) * 0.2 : 0.34 * slope - 0.045 * v + 0.06) / 4;
    p += Math.max(1.2, v) / whole / 4;
    if (n % 4 === 0) out.push(p);
  }
  return Float32Array.from(out);
})();
const PERIOD = LOOP.length - 1;
const shareAt = (t: number) => { const c = ((t % PERIOD) + PERIOD) % PERIOD; const i = Math.floor(c); return mix(LOOP[i], Math.min(1, LOOP[Math.min(PERIOD, i + 1)]), c - i); };
const isNear = (side: number) => side >= 0;
const RAILS = [true, false].map((isFront) => {
  const [inner, outer]: P2[][][] = [[], []];
  const ties: string[] = [];
  let isGoing = false;
  range(241).forEach((i) => {
    const [x, y, side] = spotAt(i / 240);
    if (isNear(side) !== isFront) { isGoing = false; return; }
    if (!isGoing) { inner.push([]); outer.push([]); isGoing = true; }
    const far: P2 = [RING.x + (x - RING.x) * 1.045, y + RING.r * RING.flat * side * 0.045 + 2.6];
    inner[inner.length - 1].push([x, y]); outer[outer.length - 1].push(far);
    if (i % 6 === 0) ties.push(open([[x, y], far]));
  });
  return { inner: inner.map((s) => curve(s)).join(""), outer: outer.map((s) => curve(s)).join(""), ties: ties.join("") };
});
const POSTS = range(9).map((i) => { const p = 0.1 + i * 0.105; const [x, y, side] = spotAt(p); return { x, side, y, foot: y + heightAt(p) + 4 }; }).filter((q) => q.foot - q.y > 9);
const RingHalf: React.FC<{ t: number; isFront: boolean; from: number }> = ({ t, isFront, from }) => {
  const { inner, outer, ties } = RAILS[isFront ? 0 : 1];
  const come = soft(t, from, from + 20);
  if (come <= 0) return null;
  const posts = POSTS.filter((p) => isNear(p.side) === isFront).map(({ x, y, foot }) => `M${n1(x)} ${n1(y)}V${n1(foot)}`).join("");
  const chain = range(36).flatMap((i) => { const [x, y, side] = spotAt(LIFT_FROM + (((i + (t * 2.2 * 36) / (TAU * RING.r * (LIFT_TO - LIFT_FROM))) % 36) / 36) * (LIFT_TO - LIFT_FROM)); return isNear(side) === isFront ? [oval(x + 2.4, y + 1.4, 1.5)] : []; }).join("");
  return (
    <g opacity={n2(come)}>
      {!isFront && <ellipse cx={RING.x} cy={RING.y + 5} rx={RING.r * 1.06} ry={RING.r * RING.flat * 1.06} fill={INK} opacity="0.07" />}
      <path d={posts} stroke={INK} strokeWidth="4" /><path d={posts} stroke={STEEL.body} strokeWidth="1.8" />
      <g fill="none"><path d={ties} stroke={INK} strokeWidth="2.2" /><path d={inner} stroke={INK} strokeWidth="4" /><path d={inner} stroke={BLUE} strokeWidth="1.9" /><path d={outer} stroke={INK} strokeWidth="4.8" /><path d={outer} stroke={BLUE_L} strokeWidth="2.4" /></g>
      {chain && <path d={chain} fill={YELLOW} stroke={INK} strokeWidth="1" />}
      {range(4).map((i) => { const at = t + (i * PERIOD) / 4 + 30; const p = shareAt(at); const [x, y, side] = spotAt(p); return isNear(side) === isFront ? <Marble key={i} x={x + (x - RING.x) * 0.02} y={y - 4.4} r={6.2 + 0.7 * side} turn={p * 118} tone={i} /> : null; })}
    </g>
  );
};
export const MachineRing: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  if (!isOn) return null;
  return <><OnObject size={props.size} opacity={seen} isBehind><RingHalf t={t} isFront={false} from={0} /></OnObject><OnObject size={props.size} opacity={seen}><RingHalf t={t} isFront from={6} /></OnObject></>;
};
