import { EASE } from "../motion";
import { mix, ramp, range } from "../vfxTools";

/**
 * A satin ribbon leaves its spool, winds twice round the object, is cut and tied. Units: the object's 200 × 200 board, frames at 30 fps.
 *
 *  - The spool rolls in without slipping (turn = way / radius of its rim) and is braked by rolling resistance: speed falls evenly, way = v²/2a.
 *  - The wound ribbon gets less by the area that has left: π(R² − r²) = length × thickness. The spool turns by ∫ds / R, so ever faster
 *    for the same speed of the ribbon.
 *  - Two loose turns of radius 112 pulled down to 91 give free 2 × 2π × 21 ≈ 264 units, about what a bow needs (two loops of 2 × 44 and
 *    two tails of 45 = 266): that is why the bow opens exactly while the ring closes.
 *  - The ring closes like a spring with little damping (damping ratio 0.38), and so do the loops of the bow and the hanging tag.
 */
export const RIBBON = { roll: 0, run: 20, tie: 92, cut: 130, tag: 112, half: 6.6 };
export const RIM = 35; // radius of the spool's cardboard discs
const FULL = 29; // radius of the wound ribbon at the start
const THICK = 1.35;
const LOOSE = 112;
const TIGHT = 91;
const MID = { x: 100, y: 152, tilt: 15, deep: 11 };

/** 0 → 1 of a weakly damped spring let go at 0; `every` = frames per swing. */
export const springTo = (age: number, every: number, damping: number) => {
  if (age <= 0) return 0;
  const w = (2 * Math.PI) / every;
  const free = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * age) * (Math.cos(free * age) + ((damping * w) / free) * Math.sin(free * age));
};

/** One cut across the ribbon: middle, half its width as a vector, how much light it gets (−1 … 1), which face we see, how far on the way. */
export type Slice = { x: number; y: number; wx: number; wy: number; lit: number; isBack: boolean; isFront: boolean; s: number };

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Height of the ring over its middle, after `turn` half turns: high, high, low, low, high. Its two front passes cross. */
const heightAt = (turn: number) => {
  const at = [-1, -1, 1, 1, -1];
  const i = Math.min(3, Math.floor(turn));
  return MID.tilt * mix(at[i], at[i + 1], smooth(turn - i));
};
const RING_STEPS = 104;
const LEAD_STEPS = 60;

/** Where the ribbon goes: off the spool at `start`, up along x = `side` to `turnY`, from there in a bow of height `rise` to the ring. */
export type Way = { start: readonly [number, number]; side: number; turnY: number; rise: number };
/** The whole ribbon from the spool to the end of the second turn, as it lies at frame `t`. */
export const ribbonAt = (t: number, { start, side, turnY, rise }: Way): Slice[] => {
  const wide = mix(LOOSE, TIGHT, springTo(t - RIBBON.tie, 26, 0.38));
  const loose = 1 - ramp(t, RIBBON.tie, RIBBON.tie + 34);
  const slices: Slice[] = [];
  const joinX = MID.x - wide;
  const joinY = MID.y - MID.tilt;
  // up from the spool along the side of the page, then across to the ring, which it meets from below
  const points = range(LEAD_STEPS + 1).map((i) => {
    const k = i / LEAD_STEPS;
    if (k < 0.45) {
      const up = k / 0.45;
      return [mix(start[0], side, smooth(Math.min(1, up * 1.6))) + Math.sin(up * 7 - t * 0.09) * 1.7 * Math.sin(Math.PI * up), mix(start[1], turnY, up)] as const;
    }
    const b = (k - 0.45) / 0.55;
    const [p, q, r, s] = [(1 - b) ** 3, 3 * b * (1 - b) ** 2, 3 * b * b * (1 - b), b ** 3];
    const sway = Math.sin(b * Math.PI) * Math.sin(t * 0.08 + 1) * 2;
    return [p * side + q * side + r * joinX + s * joinX + sway, p * turnY + q * (turnY - rise) + r * (joinY + 46) + s * joinY] as const;
  });
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(LEAD_STEPS, i + 1)];
    const far = Math.hypot(bx - ax, by - ay) || 1;
    const k = i / LEAD_STEPS;
    // it turns over once on its way up, and shows its edge where it meets the ring
    const twist = mix(0.35, Math.PI * 2.5, smooth(ramp(k, 0.04, 1))) + Math.sin(t * 0.07 + k * 5) * 0.14 * Math.sin(Math.PI * k);
    const flat = Math.cos(twist);
    slices.push({ x, y, wx: (-(by - ay) / far) * RIBBON.half * flat, wy: ((bx - ax) / far) * RIBBON.half * flat, lit: Math.cos(twist - 0.6) * (flat < 0 ? -1 : 1), isBack: flat < 0, isFront: false, s: 0 });
  });
  for (let i = 1; i <= RING_STEPS; i++) {
    const turn = (i / RING_STEPS) * 4;
    const angle = turn * Math.PI;
    const near = -Math.sin(angle); // 1 = nearest to us
    const flutter = Math.sin(turn * 5.2 - t * 0.21) * 3.4 * loose;
    slices.push({
      x: MID.x - wide * Math.cos(angle),
      y: MID.y + heightAt(turn) + near * MID.deep + flutter,
      wx: Math.sin(turn * 3 - t * 0.17) * 1.6 * loose,
      wy: RIBBON.half * (0.97 - 0.05 * Math.abs(near)),
      // light from the upper left in front; behind the object we look at the inner face
      lit: near >= 0 ? near * 0.62 + Math.cos(angle) * 0.55 : -near * 0.5 - Math.cos(angle) * 0.55 - 0.3,
      isBack: near < 0,
      isFront: near >= 0,
      s: 0,
    });
  }
  for (let i = 1; i < slices.length; i++) slices[i].s = slices[i - 1].s + Math.hypot(slices[i].x - slices[i - 1].x, slices[i].y - slices[i - 1].y);
  return slices;
};

/** How far the ribbon's first end has run, 0 … 1 of the whole way: pulled off quickly, slower round the object. */
export const headAt = (t: number) => {
  const k = ramp(t, RIBBON.run, RIBBON.tie + 2);
  return k * 0.45 + 0.55 * EASE.inOut(k);
};
/** After the cut the loose end is let go and is drawn up to the ring, faster and faster (constant pull). `lead` = share of the way before the ring. */
export const tailAt = (t: number, lead: number) => lead * 1.02 * ramp(t, RIBBON.cut + 3, RIBBON.cut + 19) ** 2;

/** Spool at frame `t`: way still to roll, its turn in degrees, radius of the ribbon left on it. */
export const spoolAt = (t: number, length: number) => {
  const left = 1 - ramp(t, RIBBON.roll, RIBBON.run + 4);
  const away = 150 * left * left;
  const off = headAt(t) * length;
  const radius = Math.sqrt(Math.max(144, FULL * FULL - (off * THICK) / Math.PI));
  // ∫ds / R with R² = FULL² − s·THICK/π
  const unwound = ((2 * Math.PI) / THICK) * (FULL - radius);
  const rock = springTo(t - RIBBON.run - 4, 20, 0.2) - (t > RIBBON.run + 4 ? 1 : 0); // it tips back and forth once it stands
  return { away, radius, turn: (((-away / RIM) - unwound) * 180) / Math.PI + rock * 3 };
};
/** The scissors: how far they are from the ribbon (0 = at it) and how far open (degrees each blade). */
export const scissorsAt = (t: number) => {
  const come = 1 - EASE.inOut(ramp(t, RIBBON.cut - 34, RIBBON.cut - 6));
  const go = EASE.inOut(ramp(t, RIBBON.cut + 12, RIBBON.cut + 42));
  const shut = ramp(t, RIBBON.cut - 4, RIBBON.cut) ** 2;
  const again = Math.sin(Math.PI * ramp(t, RIBBON.cut + 4, RIBBON.cut + 12)) * 0.4;
  return { away: Math.max(come, go), open: mix(3, 21, 1 - shut + again) };
};
/** The bow opens with the ribbon the ring gives back; `wag` = what is left of the swing, for the loops and tails. */
export const bowAt = (t: number) => {
  const age = t - RIBBON.tie - 4;
  return { open: Math.max(0, springTo(age, 24, 0.42)), wag: age <= 0 ? 0 : Math.exp(-age / 26) * Math.sin(age * 0.42) + 0.16 * Math.sin(t * 0.07) };
};
/** The tag falls on its thread and swings out: pendulum of 40 units, one swing in 38 frames, 7 % less energy each frame at first. */
export const tagAt = (t: number) => {
  const age = t - RIBBON.tag;
  return age <= 0 ? null : { fall: Math.min(1, (age / 9) ** 2) , angle: 46 * Math.exp(-age / 34) * Math.cos((age * 2 * Math.PI) / 38) - 4 + 1.8 * Math.sin(t * 0.06) };
};

/** What stays on the spool after the cut: let go, it curls up to its own curvature (it was wound), springing a few times. */
export const stubAt = (t: number, long: number, { start }: Pick<Way, "start">): Slice[] => {
  const curl = springTo(t - RIBBON.cut, 22, 0.25) * 0.03;
  let [x, y] = start;
  return range(25).map((i) => {
    const s = (i / 24) * long;
    const heading = -Math.PI / 2 + curl * s * (0.4 + 0.6 * (i / 24));
    if (i) { x += Math.cos(heading) * (long / 24); y += Math.sin(heading) * (long / 24); }
    const flat = 0.82;
    return { x, y, wx: -Math.sin(heading) * RIBBON.half * flat * 0.8 + 1.5, wy: Math.cos(heading) * RIBBON.half * flat * 0.8 - 1.5, lit: Math.cos(heading + 2.2), isBack: Math.cos(heading) > 0.25, isFront: false, s };
  });
};
