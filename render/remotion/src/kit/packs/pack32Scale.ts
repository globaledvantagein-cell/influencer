import { mix } from "../vfxTools";
import { inside, type Page, rnd, soft } from "./pack32Tools";

/** The balance as a machine: what is put on it and when, and how beam and pans answer. Worked out once, in fine steps. */
export type Load = { isHouse: boolean; n: number; start: number; land: number; mass: number };
const FLIGHT = 34; // ticks from the edge of the page to the pan
const coinsOf = (first: number, many: number, at: number, every: number): Load[] => Array.from({ length: many }, (_, i) => ({ isHouse: false, n: first + i, start: at + i * every, land: at + i * every + FLIGHT, mass: 0.1 }));
const houseAt = (n: number, start: number): Load => ({ isHouse: true, n, start, land: start + FLIGHT + 6, mass: 1.2 });
/** 3 houses and 36 coins, equally heavy in the end; in between once the one side is ahead, once the other. */
export const LOADS: Load[] = [houseAt(0, 2), ...coinsOf(0, 20, 30, 1.7), houseAt(1, 66), ...coinsOf(20, 8, 92, 1.8), houseAt(2, 98), ...coinsOf(28, 8, 118, 2)];

const [FINE, TICKS] = [8, 700]; // steps per tick; from then on everything rests
export const MOST = 0.235; // radians: the beam's largest tilt
/** Per tick: tilt of the beam (+ = coins down), swing of the left and of the right pan. */
const STATES = (() => {
  const [STIFF, INERTIA, PULL, DRAG] = [5.6, 5, 0.0131, 0.37]; // beam: its own weight below the pivot, inertia, gravity, friction
  const out = new Float32Array((TICKS + 1) * 3);
  let [tilt, speed, left, leftSpeed, right, rightSpeed] = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i <= TICKS * FINE; i++) {
    const t = i / FINE;
    if (i % FINE === 0) out.set([tilt, left, right], t * 3);
    let [houses, coins, pushLeft, pushRight] = [0, 0, 0, 0];
    for (const { isHouse, land, mass } of LOADS) {
      const on = mass * soft(t, land - 7, land + 5);
      const push = mass * inside(1 - Math.abs(t - land) / 6);
      if (isHouse) { houses += on; pushLeft += push; } else { coins += on; pushRight += push; }
    }
    const turn = PULL * ((coins - houses) * Math.cos(tilt) - STIFF * Math.sin(tilt)) - DRAG * speed;
    speed += turn / (INERTIA + houses + coins) / FINE;
    tilt += speed / FINE;
    // the pans are pendulums; what is put down pushes them a little to the inside
    leftSpeed += (-0.0098 * left - 0.034 * leftSpeed + 0.0011 * pushLeft) / FINE; left += leftSpeed / FINE;
    rightSpeed += (-0.0098 * right - 0.034 * rightSpeed - 0.0011 * pushRight) / FINE; right += rightSpeed / FINE;
  }
  return out;
})();
export const poseAt = (t: number) => {
  const at = inside(t, 0, TICKS - 0.001);
  const [i, k] = [Math.floor(at), at - Math.floor(at)];
  const [a, b, c] = [0, 1, 2].map((n) => mix(STATES[i * 3 + n], STATES[i * 3 + 3 + n], k));
  const air = soft(t, 60, 260); // a breath of air keeps it alive
  return { tilt: a + air * 0.013 * Math.sin(t * 0.034), left: b + air * 0.011 * Math.sin(t * 0.041 + 1), right: c + air * 0.011 * Math.sin(t * 0.038 + 2.4) };
};
/** Place of a coin in its pan: three piles. */
export const coinSpot = (n: number): readonly [number, number] => [[-64, 2, 66][n % 3] + (rnd(n, "coin") - 0.5) * 7, [2, 9, 0][n % 3] - Math.floor(n / 3) * 11.5];
/** Place of a house in its pan and how large it is. */
export const HOUSE_SPOTS: readonly (readonly [number, number])[] = [[-6, 2], [-78, 8], [74, 9]];

export type Frame = { x: number; y: number; long: number; hang: number; pan: number; k: number; tiltBy: number; ground: number; isStanding: boolean };
/** Where the balance stands (9:16) or hangs (16:9, behind the object, the pans left and right of the words). */
export const frameOf = ({ W, H, isShort, near, object, hasObject, wordsTop, sides }: Page): Frame => {
  if (isShort) {
    const [ground, y] = [H - 92, near + 92];
    const long = 338;
    const k = inside((ground - y) / 470, 0.62, 1.08);
    const rise = long * Math.sin(MOST);
    const tiltBy = Math.min(1, (0.2 * (ground - y)) / rise);
    return { x: W / 2, y, long, k, pan: 158 * k, hang: ground - y - rise * tiltBy - 62 * k, tiltBy, ground, isStanding: true };
  }
  const { right: inner, bottom } = sides[0];
  const low = Math.min(bottom - 14, H - 66);
  const y = hasObject ? Math.min(object.y + object.size * 0.5, low - 380) : inside(wordsTop - 90, 150, 400);
  const long = W / 2 - inner / 2;
  const pan = Math.min(176, inner * 0.43);
  const rise = Math.min(long * Math.sin(MOST), 0.28 * (low - y), y - 150);
  return { x: W / 2, y, long, pan, k: pan / 158, hang: low - y - rise - 66 * (pan / 158), tiltBy: Math.max(0.1, rise / (long * Math.sin(MOST))), ground: H - 44, isStanding: false };
};
