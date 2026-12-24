import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Noodles. Fresh pasta does not stretch: a noodle that is wound up is as long as the way the plate or the fork has turned.
 * - Object: it stands on a turning plate. A press lets three noodles down at one fixed place, the turning lays them round it, ring
 *   on ring; every ring lies a little higher and further in, as on a spool. Length laid = angle x radius.
 * - Fork: a motor turns it in the heap. Noodles that stick to it go round with it, so the ball grows with the root of the turns.
 * - Letters in the soup go with a vortex: inside it turns like a plate, outside the speed falls with 1 / distance.
 */
const TAU = Math.PI * 2;
export const PRESS = { from: 30, to: 188 };
const SPEED = (TAU * 7) / (PRESS.to - PRESS.from); // seven rings
/** Angle of the plate: starts and stops softly, the press waits for it. */
export const plateAngleAt = (t: number) => {
  const soft = 14;
  const a = t - PRESS.from + soft / 2;
  if (a <= 0) return 0;
  if (a < soft) return (SPEED * a * a) / (2 * soft);
  const end = PRESS.to - PRESS.from + soft / 2;
  if (a < end) return SPEED * (a - soft / 2);
  return SPEED * (end - soft / 2 + 10 * (1 - Math.exp(-(a - end) / 10)));
};
export const STRANDS = 3;
export const NEST = { rx: 95, flat: 0.135, step: 4.6, entry: Math.PI };
/** Rings of the nest from the lowest to the highest, each cut into the part behind and in front of the object. */
export const nestAt = (t: number) => {
  const now = plateAngleAt(t);
  const laid = Math.min(now, SPEED * (PRESS.to - PRESS.from));
  const per = 26; // points for a ring
  const rings = Math.ceil(laid / TAU);
  return range(rings).map((ring) => {
    const parts: Record<"back" | "front", [number, number][][]> = { back: [], front: [] };
    for (const strand of range(STRANDS)) {
      let last: "back" | "front" | null = null;
      const until = Math.min(1, laid / TAU - ring);
      for (let n = 0; n <= Math.ceil(per * until); n++) {
        const s = (ring + Math.min(until, n / per)) * TAU; // angle at which this bit was laid
        const a = NEST.entry + (now - s);
        const w = strand * 1.7;
        const r = NEST.rx - ring * 3.4 - strand * 4.2 + Math.sin(s * 2.3 + w) * 2.4 + Math.sin(s * 5.1 + w * 2) * 1.3;
        const high = ring * NEST.step + strand * 1.5 + Math.sin(s * 3.1 + w) * 1.5;
        // seen from the front the turn goes to the right
        const [x, y] = [Math.cos(a) * r, -Math.sin(a) * r * NEST.flat - high];
        const side = Math.sin(a) >= 0 ? "back" : "front";
        if (side !== last) { const list = parts[side]; const before = last && parts[last][parts[last].length - 1]; list.push(before && last ? [before[before.length - 1]] : []); last = side; }
        parts[side][parts[side].length - 1].push([x, y]);
      }
    }
    return { ring, back: parts.back, front: parts.front };
  });
};
export const nestTopAt = (t: number) => (Math.min(plateAngleAt(t), SPEED * (PRESS.to - PRESS.from)) / TAU) * NEST.step;

/** The fork: down, turning, up with its ball; it stays there and turns out slowly. */
export const FORK = { down: 34, on: 52, off: 158, lift: 170 };
export const forkAt = (t: number) => {
  const a = Math.max(0, t - FORK.on);
  const w = 0.36;
  const run = FORK.off - FORK.on;
  const angle = a < 12 ? (w * a * a) / 24 : a < run ? w * (a - 6) : w * (run - 6 + 16 * (1 - Math.exp(-(a - run) / 16)));
  const wound = Math.sqrt(Math.min(1, angle / (w * (run - 6))));
  const low = EASE.inOut(ramp(t, FORK.down, FORK.on));
  const lift = EASE.inOut(ramp(t, FORK.lift, FORK.lift + 34));
  return { angle, wound, y: mix(0, 58, low) - lift * 50, lift, sway: lift * Math.sin((t - FORK.lift) * 0.16) * 3.4 * Math.exp(-Math.max(0, t - FORK.lift - 20) / 46) };
};

/** Letters: single lines in a box of 10 x 14, middle at 0 0. */
export const LETTERS: Record<string, string> = {
  H: "M-5 -7V7M5 -7V7M-5 0H5", A: "M-6 7L0 -7L6 7M-3.500 2H3.500", L: "M-4 -7V7H5", O: "M0 -7A6 7 0 1 0 .01 -7", Ä: "M-6 7L0 -5L6 7M-3.500 3H3.500M-3 -9h.01M3 -9h.01", Ü: "M-5 -5V2Q-5 7 0 7T5 2V-5M-3 -9h.01M3 -9h.01",
  ß: "M-4 7V-3Q-4 -7 0 -7T4 -3Q4 -1 0 0Q5 1 5 4T0 7", D: "M-4 -7V7H-1Q6 6 6 0T-1 -7Z", E: "M5 -7H-4V7H5M-4 0H3", S: "M5 -5Q3 -7 0 -7Q-5 -7 -5 -3.500T0 0T5 3.500T0 7Q-3 7 -5 5", G: "M5 -4Q3 -7 0 -7Q-6 -7 -6 0T0 7Q5 7 5 1H1",
};
export const WORD = "HALLO";
const SOUP = [...WORD, "Ä", "S", "ß", "D", "Ü", "G", "E"];
export const MEET = { from: 132, to: 186 };
const FALL = 15;
/** Every letter on a soup of radius 1: it falls in, goes round, and the five of the word find their places. */
export const lettersAt = (t: number) => SOUP.flatMap((letter, i) => {
  const order = (i * 5) % SOUP.length; // they do not come in the right order
  const start = 30 + order * 7;
  const a = t - start;
  if (a < 0) return [];
  const isWord = i < WORD.length;
  const far = isWord ? mix(0.2, 0.5, pick(i, "ltr")) : mix(0.72, 0.8, pick(i, "ltr"));
  const swim = Math.max(0, a - FALL);
  const slow = 34 * (1 - Math.exp(-swim / 90)) + swim * 0.12;
  const angle = (i / SOUP.length) * TAU * 3 + pick(i, "lta") + (0.075 / Math.max(0.55, far) ** 2) * slow * 0.55;
  const aside = isWord ? 0 : EASE.inOut(ramp(t, MEET.from, MEET.to)); // the others make room at the rim
  const float = { x: Math.cos(angle) * mix(far, 0.9, aside), y: Math.sin(angle) * mix(far, 0.86, aside), turn: Math.sin(angle * 1.3 + i) * 34 };
  const k = isWord ? EASE.inOut(ramp(t, MEET.from + i * 5, MEET.to + i * 5 - 14)) : 0;
  const home = { x: (i - 2) * 0.255, y: 0.05 - 0.1 * Math.cos((i - 2) * 0.7), turn: (i - 2) * 5 };
  const bob = Math.sin(t * 0.11 + i) * 0.012;
  return [{ letter, i, x: mix(float.x, home.x, k), y: mix(float.y, home.y, k) + bob, turn: mix(float.turn, home.turn, k), drop: 1 - Math.min(1, a / FALL) ** 2, ring: a - FALL, isWord, k: isWord ? k : -aside * 0.7 }];
});
/** Turn of the letter drum, one step for each letter. */
export const drumAt = (t: number) => { const k = Math.max(0, Math.min(SOUP.length, (t - 23) / 7)); const n = Math.floor(k); return (n + EASE.inOut(Math.min(1, (k - n) * 1.8))) * 30; };
