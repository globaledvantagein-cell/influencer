import { mix, ramp } from "../vfxTools";
import { springTo } from "./pack04Ribbon";

/**
 * Sealing wax is melted over a candle, poured, pressed with a stamp and left to cool. Units: the object's 200 × 200 board, 30 fps.
 *
 *  - The stream falls faster and faster and so gets thinner: v = √(v0² + 2gh), radius r = r0·√(v0 / v).
 *  - A thick liquid that is fed evenly spreads like r ~ √t; once the feed stops only like r ~ t^(1/8) (Huppert 1982).
 *  - The stamp squeezes the wax to a film: h = h0 / √(1 + c·t) (Stefan). The wax that leaves the middle makes the rim: the volume stays the
 *    same, so π·R² grows by what the die pushes out.
 *  - Cooling after Newton: 1 − e^(−t/τ) with τ = 16 frames under the cold brass; colour and shine follow it.
 */
export const WAX = { melt: 4, go: 40, tilt: 60, pour: 66, stop: 98, leave: 104, stamp: 106, press: 130, peel: 160, off: 166, home: 192 };
export const DIE = 20; // radius of the stamp's face
export const SPOT = { x: 100, y: 138 }; // where the seal sits on the object
const soft = (k: number) => k * k * k * (10 - 15 * k + 6 * k * k);

/** How far the wax in the spoon has melted, 0 = lumps, 1 = liquid. */
export const meltAt = (t: number) => ramp(t, WAX.melt, WAX.go - 4) ** 1.3;
/** How full the spoon is. */
export const fillAt = (t: number) => 1 - 0.85 * ramp(t, WAX.pour - 2, WAX.stop);
/** The spoon: `out` = share of its flight from the stand to the object, `tilt` in degrees. */
export const spoonAt = (t: number) => ({
  out: soft(ramp(t, WAX.go, WAX.tilt)) - soft(ramp(t, WAX.leave, WAX.leave + 26)),
  tilt: 30 * (soft(ramp(t, WAX.tilt - 2, WAX.pour + 6)) - soft(ramp(t, WAX.stop - 6, WAX.stop + 6))),
});
/** Upper and lower end of the stream (0 = lip of the spoon, 1 = seal), and its radius after a fall of share `k`. */
export const streamAt = (t: number) => {
  const fall = (from: number) => Math.min(1, (Math.max(0, t - from) / 7) ** 2 * 0.75 + (Math.max(0, t - from) / 7) * 0.25);
  return { from: fall(WAX.stop), to: fall(WAX.pour) };
};
export const streamRadius = (k: number) => 3.1 * Math.sqrt(1 / Math.sqrt(1 + 9 * k));

/** Radius of the wax, how far it is pressed (0 … 1) and how cold it is (0 … 1). */
export const waxAt = (t: number) => {
  const fed = Math.max(0, Math.min(t, WAX.stop + 6) - WAX.pour - 6);
  const rest = Math.max(0, t - WAX.stop - 6);
  const poured = 20.5 * Math.sqrt(fed / (WAX.stop - WAX.pour)) * (1 + rest / 5) ** (1 / 8) * 0.86;
  const age = Math.max(0, t - WAX.press);
  const film = 1 / Math.sqrt(1 + 0.9 * age); // thickness under the die, as a share of what it was
  const pushed = DIE * DIE * (1 - film) * 0.98;
  return { radius: Math.sqrt(poured * poured + pushed), pressed: age > 0 ? 1 - film : 0, cold: 1 - Math.exp(-Math.max(0, t - WAX.press - 2) / 16), isOn: fed > 0 };
};
/** Edge of the wax: a few long waves and tongues that ran further, stronger the wider it is. */
export const edgeRadius = (angle: number, radius: number, pressed: number) => {
  const waves = 0.035 * Math.sin(3 * angle + 0.7) + 0.03 * Math.sin(5 * angle + 2.4) + 0.018 * Math.sin(8 * angle + 1.1);
  const tongue = (from: number, wide: number) => Math.exp(-(((((angle - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / wide) ** 2));
  return radius * (1 + (0.6 + 0.6 * pressed) * waves) + pressed * (5.4 * tongue(1.15, 0.24) + 3.2 * tongue(3.7, 0.28) + 2.4 * tongue(5.4, 0.2)) + (1 - pressed) * 1.5 * tongue(1.4, 0.4);
};
/** The stamp: `out` = share of its flight, `high` = how far over the object (0 = pressed on), `turn` in degrees, `flat` 0 = seen from the side, 1 = face to the page. */
export const stampAt = (t: number) => {
  const out = soft(ramp(t, WAX.stamp, WAX.press - 5)) - soft(ramp(t, WAX.off + 4, WAX.home));
  const down = ramp(t, WAX.press - 6, WAX.press) ** 2; // it falls the last bit
  // the wax holds it for a moment, then lets go with a jerk
  const stick = 0.1 * ramp(t, WAX.peel, WAX.off) + 0.9 * soft(ramp(t, WAX.off - 1, WAX.off + 9));
  return { out, high: t < WAX.off ? 1 - down + stick * (t >= WAX.peel ? 1 : 0) : stick, turn: 5 * Math.sin(Math.PI * ramp(t, WAX.peel - 8, WAX.peel + 2)), land: t > WAX.home ? 1 - springTo(t - WAX.home, 12, 0.3) : 0 };
};
/** The candle flame leans and stretches: three slow waves that never meet, so it looks alive but never flashes. */
export const flameAt = (t: number) => ({ lean: 5 * Math.sin(t * 0.13) + 3 * Math.sin(t * 0.31 + 1), tall: 1 + 0.07 * Math.sin(t * 0.23) + 0.05 * Math.sin(t * 0.41 + 2) });
/** The ribbon ends fall onto the object (0 → 1) and flutter out. */
export const tailsAt = (t: number, i: number) => ({ fall: springTo(t - 16 - i * 5, 26, 0.6), wag: Math.exp(-Math.max(0, t - 20) / 22) * Math.sin(t * 0.3 + i) });
export const pathTo = (a: readonly [number, number], c: readonly [number, number], b: readonly [number, number], k: number) => [mix(mix(a[0], c[0], k), mix(c[0], b[0], k), k), mix(mix(a[1], c[1], k), mix(c[1], b[1], k), k)] as const;
