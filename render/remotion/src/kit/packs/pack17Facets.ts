import { mix, pick, range } from "../vfxTools";

/** Cut stone: every face gets one of five flat tones, by the way it looks. The light comes from the upper left. */
export type Spot = readonly [number, number];
export type Face = { points: Spot[]; tone: number; light?: number };
export const TONES = 5; // 0 = in the shade, 4 = full light
const LIGHT = [-0.52, -0.62, 0.58] as const;

export const pathOf = (points: readonly Spot[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
/** Light on a face with the normal (x, y, z), z towards the eye: 0 ... TONES - 1, also between two tones. */
const lightOf = (x: number, y: number, z: number, lift = 0) => {
  const long = Math.hypot(x, y, z) || 1;
  const light = (x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]) / long;
  return Math.max(0, Math.min(TONES - 1, (light * 0.5 + 0.5 + lift) * TONES - 0.6));
};
export const toneOf = (x: number, y: number, z: number, lift = 0) => Math.round(lightOf(x, y, z, lift));
/** Both: the flat tone, and the light for faces that turn. */
const litBy = (...normal: Parameters<typeof lightOf>) => ({ tone: toneOf(...normal), light: lightOf(...normal) });
/** One path per tone. */
export const byTone = (faces: readonly Face[]) => range(TONES).map((tone) => faces.filter((face) => face.tone === tone).map((face) => pathOf(face.points)).join(""));

export type Prism = { x: number; y: number; angle: number; long: number; wide: number; tip: number; turn: number; sides?: number };
/**
 * A crystal with sides (six in quartz, four in the phosphate of crystal kits) and a pointed end. `angle` = where it points,
 * `wide` = half its width, `tip` = length of the point, `turn` = how it is turned round its own axis. It leans a little
 * towards the eye, so the shoulder is not straight. `isDouble` = a point at the other end too, x y is then its middle.
 */
export const prismFaces = ({ x, y, angle, long, wide, tip, turn, sides = 6 }: Prism, isDouble = false): { faces: Face[]; outline: Spot[] } => {
  const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
  const at = (along: number, across: number): Spot => [x + ax * along - ay * across, y + ay * along + ax * across];
  const point = Math.min(tip, long * 0.8);
  const step = (Math.PI * 2) / sides;
  const corners = range(sides).map((i) => ({ across: Math.cos(turn + i * step) * wide, deep: Math.sin(turn + i * step) * wide }));
  const lean = (deep: number) => -deep * 0.3;
  const [apex, root] = [at(long, 0), at(-long, 0)];
  const faces = range(sides).flatMap((i) => {
    const [p, q] = [corners[i], corners[(i + 1) % sides]];
    const middle = turn + (i + 0.5) * step;
    const [side, front] = [Math.cos(middle), Math.sin(middle)];
    if (front <= 0.02) return [];
    const [p1, q1] = [at(long - point + lean(p.deep), p.across), at(long - point + lean(q.deep), q.across)];
    const [p0, q0] = isDouble ? [at(point - long + lean(p.deep), p.across), at(point - long + lean(q.deep), q.across)] : [at(0, p.across), at(0, q.across)];
    const [nx, ny] = [-ay * side, ax * side];
    return [
      { points: [p0, p1, q1, q0], ...litBy(nx, ny, front, -0.17) },
      { points: [p1, apex, q1], ...litBy(nx + ax * 0.55, ny + ay * 0.55, front, 0.05) },
      ...(isDouble ? [{ points: [p0, root, q0], ...litBy(nx - ax * 0.55, ny - ay * 0.55, front, -0.2) }] : []),
    ];
  });
  const byAcross = [...corners].sort((p, q) => p.across - q.across);
  const [l, r] = [byAcross[0], byAcross[sides - 1]];
  const shoulder = (c: typeof l) => at(long - point + lean(c.deep), c.across);
  const outline = [shoulder(l), apex, shoulder(r), ...(isDouble ? [at(point - long + lean(r.deep), r.across), root, at(point - long + lean(l.deep), l.across)] : [at(0, r.across), at(0, l.across)])];
  return { faces, outline };
};

/** A field of crystal points seen from above: six-sided cells without gaps, each a low pyramid. */
export const druse = (isInside: (x: number, y: number) => boolean, box: { x: number; y: number; wide: number; tall: number }, pitch: number, seed: string, lift = 0) => {
  const [cols, rows] = [Math.ceil(box.wide / pitch) + 2, Math.ceil(box.tall / (pitch * 0.866)) + 2];
  const centre = (c: number, r: number): Spot => {
    const i = (r + 5) * 97 + c + 5;
    return [box.x + (c + (r & 1) * 0.5 - 0.5) * pitch + (pick(i, `${seed}x`) - 0.5) * pitch * 0.55, box.y + (r - 0.5) * pitch * 0.866 + (pick(i, `${seed}y`) - 0.5) * pitch * 0.55];
  };
  const faces: Face[] = [];
  const tips: Spot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x, y] = centre(c, r);
    if (!isInside(x, y)) continue;
    const odd = r & 1;
    const round = [centre(c + 1, r), centre(c + odd, r + 1), centre(c - 1 + odd, r + 1), centre(c - 1, r), centre(c - 1 + odd, r - 1), centre(c + odd, r - 1)];
    const corners = round.map((p, i): Spot => { const q = round[(i + 1) % 6]; return [(x + p[0] + q[0]) / 3, (y + p[1] + q[1]) / 3]; });
    const i = r * 97 + c;
    const tip: Spot = [x + (pick(i, `${seed}tx`) - 0.5) * pitch * 0.45, y + (pick(i, `${seed}ty`) - 0.5) * pitch * 0.45];
    tips.push(tip);
    corners.forEach((p, j) => {
      const q = corners[(j + 1) % 6];
      const [mx, my] = [(p[0] + q[0]) / 2 - tip[0], (p[1] + q[1]) / 2 - tip[1]];
      faces.push({ points: [tip, p, q], tone: toneOf(mx, my, pitch * 0.42, lift + (pick(i * 7 + j, `${seed}n`) - 0.5) * 0.16) });
    });
  }
  return { faces, tips };
};

/** Radius of a stone that rolled in a river: never quite round. */
export const lump = (angle: number, seed: number, rough = 1) =>
  1 + rough * (0.03 * Math.cos(2 * angle + seed) + 0.022 * Math.cos(3 * angle + seed * 2.3) + 0.013 * Math.cos(5 * angle + seed * 3.1) + 0.008 * Math.cos(11 * angle + seed * 1.7));
/** Points between two spots that wander off the straight way, as a crack does. */
export const jagged = (from: Spot, to: Spot, steps: number, wild: number, seed: string): Spot[] => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return range(steps + 1).map((i) => {
    const s = i / steps;
    const off = i === 0 || i === steps ? 0 : (pick(i, seed) - 0.5) * wild;
    return [mix(from[0], to[0], s) - dy * off, mix(from[1], to[1], s) + dx * off];
  });
};
