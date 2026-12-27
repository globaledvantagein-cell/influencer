import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * A bundle of keys at a lock that is cut open. The house key comes in level, the rest of the bundle hangs from it: the ring in its hole, four
 * things on the ring, each a pendulum of its own length, driven by every start and stop of the key. The key goes in, its notches push the
 * pins down against their springs; when all of them part exactly at the rim of the core, the core can turn and its nose throws the bolt.
 * After that the lock is opened and shut again for ever, once in LOOP ticks.
 */
const ARRIVE = [0, 32] as const;
export const ENTER = [44, 88] as const;
export const FREE = [88, 96] as const; // all pins part at the rim
const [TURN, BACK, LOOP, LONG] = [102, 222, 240, 54];
export const OUT = -61; // way of the key when its point is just outside the lock

const inLoop = (t: number) => (t < TURN ? t : TURN + ((t - TURN) % LOOP));
export const keyWay = (t: number) => OUT - 17 * (1 - soften(t, ...ARRIVE)) - OUT * soften(t, ...ENTER);
export const keyTurn = (t: number) => { const c = inLoop(t); return 360 * (soften(c, TURN, TURN + LONG) - soften(c, BACK, BACK + LONG)); };

/** Pendulums: length in artboard units, angle at rest (what hangs behind and before a key holds it a little aslant), first angle. */
export const HANGERS = [
  { length: 58, rest: -25, first: -34 },
  { length: 54, rest: -6, first: -25 },
  { length: 34, rest: 30, first: -9 },
  { length: 26, rest: 12, first: -16 },
] as const;
const RING = 15;
const PULL = 2.1; // gravity: a key of 58 units swings once in 1.4 s
const DRAG = 0.085;
const [RING_AT, TWIST_AT] = [HANGERS.length * 2, HANGERS.length * 2 + 2];
const END = TURN + LOOP * 2;

const start = [...HANGERS.flatMap((h) => [h.first, 0]), -12, 0, 0, 0];
const run = simulate(END, start, (s, time, dt) => {
  const push = keyWay(time + 1) - 2 * keyWay(time) + keyWay(time - 1);
  const degrees = 180 / Math.PI;
  const tilt = s[RING_AT] / degrees;
  const ringPull = (-(PULL / (RING * 2.4)) * Math.sin(tilt) - (push / (RING * 2.4)) * Math.cos(tilt)) * degrees - 0.17 * s[RING_AT + 1];
  s[RING_AT + 1] += ringPull * dt;
  s[RING_AT] += s[RING_AT + 1] * dt;
  // while the key lies level the ring can only hang over the end of its bow: it is turned that way in the first and third quarter
  const turned = (keyTurn(time) * Math.PI) / 180;
  s[TWIST_AT + 1] += (0.11 * (-64 * Math.sin(turned) ** 2 - s[TWIST_AT]) - 0.5 * s[TWIST_AT + 1]) * dt;
  s[TWIST_AT] += s[TWIST_AT + 1] * dt;
  const footPush = push + (2 * RING * ringPull) / degrees; // the lower edge of the ring, where the keys hang
  HANGERS.forEach(({ length, rest }, i) => {
    const angle = (s[i * 2] - rest) / degrees;
    const neighbour = i > 0 ? s[i * 2 - 1] : s[3]; // things that lie on each other take each other along
    s[i * 2 + 1] += ((-(PULL / length) * Math.sin(angle) - (footPush / length) * Math.cos(angle)) * degrees - DRAG * s[i * 2 + 1] + 0.03 * (neighbour - s[i * 2 + 1])) * dt;
    s[i * 2] += s[i * 2 + 1] * dt;
  });
});
const later = (t: number) => (t < END - 1 ? t : END - 1 - LOOP + ((t - END + 1) % LOOP));
export const hangerAngle = (t: number, i: number) => stateAt(run, i * 2, later(t));
export const ringTilt = (t: number) => stateAt(run, RING_AT, later(t));
export const ringTwist = (t: number) => stateAt(run, TWIST_AT, later(t));
