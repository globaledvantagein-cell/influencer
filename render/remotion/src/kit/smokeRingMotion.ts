/**
 * A smoke ring rises round the object, from its foot to its shoulders, lying nearly flat in the air. Units: the object's 200 x 200 artboard, x right, y down,
 * z towards us, frames.
 *  - A ring carries itself: U = G / (4 pi R) x (ln(8R / a) - 1/4), G = circulation, R = radius, a = radius of its core.
 *  - It drags still air along, so it widens with the way it has gone (R = R0 + GROWS x way) and the impulse R^2 G stays:
 *    G falls with 1/R^2 and it slows down. Measured growth is 0.011 per length (Maxworthy 1974); here it is far
 *    more, because the whole life has to fit into the height of one object.
 *  - The air in the core rolls: outside backwards, through the hole forwards. Shown a sixth as fast as it is.
 *  - Waves grow on it (Widnall 1973), standing still, tilted 45 degrees: 2.5 waves per core radius round the ring, that
 *    makes 8. They grow with G / (4 pi R^2) until the ring falls apart.
 */
export const LIFE = 130;
export const EVERY = 78; // the next ring starts then
export const WAVES = 8;
/** Where the ring is born: at the foot of the object, just above the words. */
const BIRTH = [100, 158, 0];
const TILT = (14 * Math.PI) / 180; // seen from a little above
const TO = [100, 98, 0] as const;
const R0 = 103;
const GROWS = 0.3;
const EYE = 620; // distance of the eye from the object
const START = 1.75; // units per frame

export type Ring = { way: number; radius: number; core: number; speed: number; roll: number; wave: number };
let life: Ring[] | null = null;
export const ringAt = (age: number): Ring => {
  if (!life) {
    const speedOf = (r: number, core: number, g: number) => (g / (4 * Math.PI * r)) * (Math.log((8 * r) / core) - 0.25);
    const core0 = R0 * 0.145;
    const g0 = START / speedOf(R0, core0, 1);
    life = [];
    let [way, roll, grown] = [0, 0, 0];
    for (let t = 0; t <= LIFE; t++) {
      const radius = R0 + GROWS * way;
      const core = Math.sqrt(core0 * core0 + 2 * t); // smoke spreads slowly out of the core
      const g = g0 * (R0 / radius) ** 2;
      const speed = speedOf(radius, core, g);
      life.push({ way, radius, core, speed, roll, wave: Math.min(5, 0.1 * Math.exp(grown)) });
      way += speed;
      roll += g / (2 * Math.PI * core * core) / 3;
      grown += g / (4 * Math.PI * radius * radius) * 13;
    }
  }
  const c = Math.min(LIFE, Math.max(0, age));
  const i = Math.min(LIFE - 1, Math.floor(c));
  const [p, q, k] = [life[i], life[i + 1], c - i];
  const of = (name: keyof Ring) => p[name] + (q[name] - p[name]) * k;
  return { way: of("way"), radius: of("radius"), core: of("core"), speed: of("speed"), roll: of("roll"), wave: of("wave") };
};

/** The ring's own axes: ahead = upwards and a little towards us, the ring lies across it. */
const AXES = { ahead: [0, -Math.cos(TILT), Math.sin(TILT)], right: [1, 0, 0], up: [0, Math.sin(TILT), Math.cos(TILT)] };
/** A place in the ring's own space (forward, and across as an angle and a distance) on the artboard; k = how big things look there. */
export const seenAt = (forward: number, angle: number, out: number) => {
  const { ahead, right, up } = AXES;
  const [c, s] = [Math.cos(angle) * out, Math.sin(angle) * out];
  const [x, y, z] = [0, 1, 2].map((i) => BIRTH[i] + ahead[i] * forward + right[i] * c + up[i] * s);
  const k = EYE / (EYE - z);
  return [TO[0] + (x - TO[0]) * k, TO[1] + (y - TO[1]) * k, k] as const;
};
/** Does the tube face us there? */
export const isSeen = (angle: number, turn: number) => {
  const { ahead, right, up } = AXES;
  return (right[2] * Math.cos(angle) + up[2] * Math.sin(angle)) * Math.cos(turn) - ahead[2] * Math.sin(turn) > 0.12;
};
/** A point of the smoke: `angle` round the ring, `deep` (0 middle of the core, 1 its rim), `turn` round the core. */
export const smokeAt = (ring: Ring, angle: number, deep: number, turn: number) => {
  // every wave a little different, as nothing is quite even
  const wave = ring.wave * (Math.cos(WAVES * angle) + 0.3 * Math.cos((WAVES - 3) * angle + 1.3));
  const r = deep * ring.core;
  return seenAt(ring.way + wave * 0.71 - Math.sin(turn) * r, angle, ring.radius + wave * 0.71 + Math.cos(turn) * r);
};
