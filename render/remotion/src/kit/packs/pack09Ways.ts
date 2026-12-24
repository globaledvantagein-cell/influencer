/** Smooth ways through a few points, shared by the effects of pack 09. */
export type Spot = readonly [number, number];
/** Point between stop `i` and the next one, on a smooth line through all stops (Catmull and Rom). */
const between = (stops: readonly Spot[], i: number, k: number): Spot => {
  const [a, b, c, d] = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)]];
  const glide = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3);
  return [glide(0), glide(1)];
};
/** Point at the share `k` (0 ... 1) of all stops. */
export const pointAt = (stops: readonly Spot[], k: number): Spot => {
  const at = Math.min(0.99999, Math.max(0, k)) * (stops.length - 1);
  return between(stops, Math.floor(at), at % 1);
};
/** The whole line as points, `per` between two stops. */
export const lineThrough = (stops: readonly Spot[], per = 20): Spot[] => stops.slice(1).flatMap((_, i) => Array.from({ length: per }, (__, n) => between(stops, i, n / per)));
/** Point after `far` units of way, null behind the end. */
export const pointAfter = (stops: readonly Spot[], far: number): Spot | null => {
  let left = far;
  for (let i = 0; i < stops.length - 1; i++) {
    const long = Math.hypot(stops[i + 1][0] - stops[i][0], stops[i + 1][1] - stops[i][1]);
    if (left <= long) return between(stops, i, left / long);
    left -= long;
  }
  return null;
};
export const lengthOf = (stops: readonly Spot[]) => stops.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - stops[i][0], y - stops[i][1]), 0);
