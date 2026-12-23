/**
 * A smoke ring flies from far behind up to the object and stays round it. Units: the object's 200 x 200 artboard, x right, y down,
 * z towards us, frames.
 *  - A ring carries itself: U = G / (4 pi R) x (ln(8R / a) - 1/4), G = circulation, R = radius, a = radius of its core.
 *  - It drags still air along, so it widens with the way it has gone (R = R0 + GROWS x way) and the impulse R^2 G stays:
 *    G falls with 1/R^2 and it slows down. Measured growth is 0.011 per length (Maxworthy 1974); here it is eight
 *    times that, so that the whole life fits into four seconds.
 *  - The air in the core rolls: outside backwards, through the hole forwards. Shown a sixth as fast as it is.
 *  - Waves grow on it (Widnall 1973), standing still, tilted 45 degrees: 2.5 waves per core radius round the ring, that
 *    makes 8. They grow with G / (4 pi R^2) until the ring falls apart.
 */
export const LIFE = 130;
export const EVERY = 120; // the next ring starts then, from the other side
export const WAVES = 8;
/** Where the ring is born: under the words of a Short, on the left of a wide picture, where it can be seen whole. */
const BIRTH = { short: [-23, 558, -470], wide: [-357, 216, -470] };
export type Flight = keyof typeof BIRTH;
const TO = [100, 98, 0] as const;
const R0 = 66;
const GROWS = 0.066;
const EYE = 620; // distance of the eye from the object
const START = 17; // units per frame

export type Ring = { way: number; radius: number; core: number; speed: number; roll: number; wave: number };
let life: Ring[] | null = null;
export const ringAt = (age: number): Ring => {
  if (!life) {
    const speedOf = (r: number, core: number, g: number) => (g / (4 * Math.PI * r)) * (Math.log((8 * r) / core) - 0.25);
    const core0 = R0 * 0.25;
    const g0 = START / speedOf(R0, core0, 1);
    life = [];
    let [way, roll, grown] = [0, 0, 0];
    for (let t = 0; t <= LIFE; t++) {
      const radius = R0 + GROWS * way;
      const core = Math.sqrt(core0 * core0 + 3.6 * t); // smoke spreads slowly out of the core
      const g = g0 * (R0 / radius) ** 2;
      const speed = speedOf(radius, core, g);
      life.push({ way, radius, core, speed, roll, wave: Math.min(5, 0.1 * Math.exp(grown)) });
      way += speed;
      roll += g / (2 * Math.PI * core * core) / 6;
      grown += g / (4 * Math.PI * radius * radius) * 1.9;
    }
  }
  const c = Math.min(LIFE, Math.max(0, age));
  const i = Math.min(LIFE - 1, Math.floor(c));
  const [p, q, k] = [life[i], life[i + 1], c - i];
  const of = (name: keyof Ring) => p[name] + (q[name] - p[name]) * k;
  return { way: of("way"), radius: of("radius"), core: of("core"), speed: of("speed"), roll: of("roll"), wave: of("wave") };
};

const unit = (v: number[]) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const axesOf = (from: number[]) => {
  const ahead = unit(TO.map((v, i) => v - from[i]));
  const right = unit([ahead[2], 0, -ahead[0]]);
  const up = [ahead[1] * right[2] - ahead[2] * right[1], ahead[2] * right[0] - ahead[0] * right[2], ahead[0] * right[1] - ahead[1] * right[0]];
  return { from, ahead, right, up };
};
const FLIGHTS = { short: axesOf(BIRTH.short), wide: axesOf(BIRTH.wide) };
/** A place in the ring's own space (forward, and across as an angle and a distance) on the artboard; k = how big things look there. */
export const seenAt = (flight: Flight, forward: number, angle: number, out: number) => {
  const { from, ahead, right, up } = FLIGHTS[flight];
  const [c, s] = [Math.cos(angle) * out, Math.sin(angle) * out];
  const [x, y, z] = [0, 1, 2].map((i) => from[i] + ahead[i] * forward + right[i] * c + up[i] * s);
  const k = EYE / (EYE - z);
  return [TO[0] + (x - TO[0]) * k, TO[1] + (y - TO[1]) * k, k] as const;
};
const LIGHT = unit([-0.55, -0.75, 0.55]); // the light comes from the upper left, a little from our side
const along = (v: number[], w: number[]) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
/** Where round the core (as `turn` in smokeAt) the tube faces the light. */
export const litTurn = (flight: Flight, angle: number) => {
  const { ahead, right, up } = FLIGHTS[flight];
  const outwards = right.map((v, i) => v * Math.cos(angle) + up[i] * Math.sin(angle));
  return Math.atan2(-along(LIGHT, ahead), along(LIGHT, outwards));
};
/** Does the tube face us there? */
export const isSeen = (flight: Flight, angle: number, turn: number) => {
  const { ahead, right, up } = FLIGHTS[flight];
  return (right[2] * Math.cos(angle) + up[2] * Math.sin(angle)) * Math.cos(turn) - ahead[2] * Math.sin(turn) > 0.12;
};
/** A point of the smoke: `angle` round the ring, `deep` (0 middle of the core, 1 its rim), `turn` round the core. */
export const smokeAt = (flight: Flight, ring: Ring, angle: number, deep: number, turn: number) => {
  // every wave a little different, as nothing is quite even
  const wave = ring.wave * (Math.cos(WAVES * angle) + 0.3 * Math.cos((WAVES - 3) * angle + 1.3));
  const r = deep * ring.core;
  return seenAt(flight, ring.way + wave * 0.71 - Math.sin(turn) * r, angle, ring.radius + wave * 0.71 + Math.cos(turn) * r);
};
