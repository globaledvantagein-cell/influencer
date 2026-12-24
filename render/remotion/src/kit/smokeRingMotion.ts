import { mix, pick, ramp, range } from "./vfxTools";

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
 *  - The smoke is a cloud wound round the core: puffs of four lumps each, which roll with it. With age the puffs in the
 *    troughs of the waves dry up first, so that the ring opens into 8 banks. What it loses stays where it was lost:
 *    the wisps hang from it as streak lines through its earlier places.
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
/** How much a place on the tube looks at us: 1 straight, below 0 it is on the far side. */
const facingAt = (angle: number, turn: number) => AXES.up[2] * Math.sin(angle) * Math.cos(turn) - AXES.ahead[2] * Math.sin(turn);
/** A point of the smoke: `angle` round the ring, `deep` (0 middle of the core, 1 its rim), `turn` round the core. */
export const smokeAt = (ring: Ring, angle: number, deep: number, turn: number) => {
  // every wave a little different, as nothing is quite even
  const wave = ring.wave * (Math.cos(WAVES * angle) + 0.3 * Math.cos((WAVES - 3) * angle + 1.3));
  const r = deep * ring.core;
  return seenAt(ring.way + wave * 0.71 - Math.sin(turn) * r, angle, ring.radius + wave * 0.71 + Math.cos(turn) * r);
};

/** One ball of smoke on the artboard; `flat` = drawn out sideways by so much, `faces` = 0 at the edge of the tube and behind it, 1 where it looks straight at us. */
export type Lump = { x: number; y: number; r: number; flat: number; faces: number };
/** How far the ring has dissolved, 0 to 1. */
export const goneAt = (age: number) => ramp(age, 58, LIFE);
/** What is left of the smoke at an angle: the crests of the waves last, the troughs between them dry up. */
const leftAt = (angle: number, gone: number, seed: number) => {
  const crest = 0.5 + 0.5 * Math.cos(WAVES * angle + 0.9 * Math.sin(3 * angle + seed));
  const left = Math.max(0, Math.min(1, 1.12 - gone * mix(1.9, 0.62, crest)));
  return left * left * (3 - 2 * left);
};
const LUMPS = 4;
/** The puffs of half a ring (the near or the far one). */
export const lumpsOf = (age: number, isNear: boolean, seed: number, puffs: number): Lump[] => {
  const ring = ringAt(age);
  const gone = goneAt(age);
  const fills = mix(0.35, 1, 1 - (1 - ramp(age, 0, 16)) ** 3);
  return range(puffs + 1).flatMap((i) => {
    const key = i + (isNear ? 0 : 50) + seed * 100;
    const angle = ((i + (pick(key, "ring-angle") - 0.5) * 0.7) / puffs) * Math.PI + (isNear ? 0 : Math.PI);
    const left = leftAt(angle, gone, seed) * mix(0.82, 1.16, pick(key, "ring-size"));
    return range(LUMPS).map((q) => {
      const turn = ring.roll + (q / LUMPS) * Math.PI * 2 + i * 1.9;
      const [x, y, k] = smokeAt(ring, angle, 0.56 * fills * (1 + gone * 0.6), turn);
      const r = ring.core * k * fills * left * mix(0.4, 0.84, pick(key * LUMPS + q, "ring-lump"));
      return { x, y, r, flat: gone * mix(0.15, 0.95, pick(key * LUMPS + q, "ring-flat")), faces: Math.max(0, Math.min(1, facingAt(angle, turn) * 1.6)) };
    });
  }).filter((lump) => lump.r > 1.6);
};
/** A wisp: smoke that came off at one angle hangs along the way the ring has gone. Points from the ring to its loose end. */
export const wispAt = (age: number, angle: number, seed: number) => {
  const long = Math.min(age, 38) * mix(0.55, 1, pick(seed, "wisp-long"));
  return range(15).map((i) => {
    const s = i / 14;
    const [x, y] = smokeAt(ringAt(age - s * long), angle, 0.75, -0.5);
    const sway = s * 11 * Math.sin(s * 5.2 - age * 0.06 + seed * 1.7);
    return [x + sway, y + ringAt(age).core * 0.5 * s] as const;
  });
};
