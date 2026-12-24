/**
 * A ship-to-shore crane puts a container on a truck, three times faster than life (1 frame = 0.1 s). The load is a
 * pendulum of 25 t on 16 m of rope: it swings to and fro in 8 seconds. A simple ride of 45 m would leave it swinging by
 * more than 5 m. So the trolley drives in two steps, half a swing apart: it starts, waits until the load has caught up,
 * then goes to full speed, and it stops the same way. After that only 5 cm are left. The empty way back runs four times
 * faster. x = metres from the ship, heights in metres over the quay. Afterwards the crane loads a box from a second truck
 * into the same gap: a pendulum obeys the same law when time runs backwards, so the ride that stops the load unloading
 * also stops it loading. The picture repeats after both trips.
 */
export const LOOP = 420;
export const ROUND = 2 * LOOP; // one box out, one box in
export const RIDE = 104; // the ride begins
export const WAY = 45;
export const ROPE = 16;
export const LOCKED = 48;
export const LANDED = 330;
export const FREE = 344;
export const BACK = 374;
const G = 9.81;
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const SWING = 2 * Math.PI * Math.sqrt(ROPE / G);
const [FAST, PULSE] = [4, 2];
const BRAKE = WAY / FAST;
const PULSES: [number, number][] = [[0, 1], [SWING / 2, 1], [BRAKE, -1], [BRAKE + SWING / 2, -1]];
export const TIME = Math.round((BRAKE + SWING / 2 + PULSE) * 10); // frames of the ride
const ride = (() => {
  const x: number[] = [];
  const a: number[] = [];
  let [q, v, th, w] = [0, 0, 0, 0];
  const n = 200;
  for (let f = 0; f <= TIME + 60; f++) {
    x.push(q); a.push(th);
    for (let s = 0; s < n; s++) {
      const t = (f + s / n) / 10;
      const acc = PULSES.reduce((m, [at, sign]) => m + (t >= at && t < at + PULSE ? (sign * FAST) / 2 / PULSE : 0), 0);
      const dt = 0.1 / n;
      w += (-(G * Math.sin(th) + acc * Math.cos(th)) / ROPE - 0.008 * Math.sqrt(G / ROPE) * w) * dt; th += w * dt; v += acc * dt; q += v * dt;
    }
  }
  return { x, a };
})();
const read = (list: number[], f: number) => { const c = Math.min(list.length - 1.001, Math.max(0, f)); const i = Math.floor(c); return list[i] + (list[i + 1] - list[i]) * (c - i); };
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;
/** Trolley, metres from its place over the ship. */
export const trolleyAt = (time: number) => { const t = wrap(time); return t < BACK ? read(ride.x, Math.min(TIME, t - RIDE)) : WAY - read(ride.x, Math.min(TIME, (t - BACK) * 4)); };
/** Angle of the ropes in radians, positive = the load is ahead to the right. */
export const swayAt = (time: number) => { const t = wrap(time); if (t < RIDE) return 0.012 * Math.sin((t / 80) * Math.PI * 2) * (1 - part(t, 4, 24)); if (t < BACK) return read(ride.a, t - RIDE) * (t > RIDE + TIME ? Math.exp(-(t - RIDE - TIME) / 40) : 1); return -read(ride.a, (t - BACK) * 4) * 0.8; };
/** Height of the lower edge of the hanging load (or of the empty spreader, less the box) in picture units. */
export const heightAt = (time: number, deck: number, high: number, bed: number) => {
  const t = wrap(time);
  if (t < 24) return deck + (high - deck) * 0.62 * (1 - part(t, 0, 24)) + 0;
  if (t < 56) return deck;
  if (t < RIDE) { const q = t - 56; return deck + (high - deck) * part(t, 58, RIDE) + (q < 14 ? 0.5 * Math.sin(q * 0.9) * Math.exp(-q / 5) : 0); }
  if (t < 280) return high;
  if (t < LANDED) return bed + (high - bed) * (1 - 0.93 * part(t, 280, 316) - 0.07 * part(t, 314, LANDED));
  if (t < 350) return bed;
  if (t < 372) return bed + (high - bed) * part(t, 350, 372);
  return high - (high - deck) * 0.38 * part(t, 384, LOOP);
};
/** Springs of the truck when 25 t come down, and when it drives. */
export const sinkAt = (time: number) => { const t = wrap(time); const q = t - LANDED; return q < 0 ? 0 : 1.5 * (1 - Math.exp(-q * 0.09) * (Math.cos(q * 0.34) + 0.25 * Math.sin(q * 0.34))); };
/** Time of the crane's moves: forwards while it unloads, backwards while it loads. */
export const phaseAt = (time: number) => { const t = ((time % ROUND) + ROUND) % ROUND; return t < LOOP ? t : ROUND - t; };
/** Springs of the second truck: they push the bed up under the box while it is lifted, then swing out. */
const LIFTED = ROUND - LANDED;
const springUp = (t: number) => { const q = t - LIFTED - 13; return 1.5 * (1 - part(t, LIFTED, LIFTED + 16)) - (q > 0 ? 0.4 * Math.exp(-q * 0.12) * Math.sin(q * 0.34) : 0); };
/** How far the box is lower than on an empty truck, because the springs give way under it. */
export const sunkAt = (time: number) => { const t = ((time % ROUND) + ROUND) % ROUND; return t < LANDED ? 0 : t < LOOP ? sinkAt(t) * (1 - part(t, 350, 366)) : 1.5 * part(t, ROUND - 366, ROUND - 350) * (1 - part(t, LIFTED, LIFTED + 16)); };
const arrive = (q: number) => 150 * (1 - Math.min(1, q / 82)) ** 2;
const leave = (q: number) => -0.036 * Math.max(0, q) ** 2;
/** Both trucks on the lane, in picture units of depth: each comes from far, stops on the mark and drives off towards us. */
export const trucksAt = (time: number) => { const t = ((time % ROUND) + ROUND) % ROUND; const list: { y: number; sink: number; hasBox: boolean }[] = []; if (t > 180 && t < 420) list.push({ y: t < 262 ? arrive(t - 180) : leave(t - 356), sink: sinkAt(Math.min(t, LOOP - 1)), hasBox: t >= 350 }); if (t > 400 && t < 640) list.push({ y: t < 484 ? arrive(t - 402) : leave(t - 566), sink: springUp(t), hasBox: t < ROUND - 350 }); return list; };
/** Twistlock: a quarter turn, only when all four corners are in. */
export const lockAt = (time: number) => { const t = wrap(time); return part(t, LOCKED - 9, LOCKED) - part(t, FREE - 9, FREE); };
/** Guide plates at the corners fold down before the spreader comes near. */
export const flipAt = (time: number) => { const t = wrap(time); return t < 40 ? part(t, 0, 12) : t < 310 ? 1 - part(t, 40, 54) : part(t, 310, 322) - part(t, 352, 364); };
