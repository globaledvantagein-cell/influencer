/**
 * Thick liquids as one body: round beads that lie close flow into each other, as surface tension does it. A grid holds how
 * deep each point lies inside the body; lines of equal value are traced as smooth outlines (marching squares). The same
 * grid gives the slope of the surface, and with it what a shining liquid mirrors at every point.
 */
export type Bead = readonly [x: number, y: number, r: number];
export type Grid = { x: number; y: number; step: number; cols: number; rows: number; v: Float32Array };
const NOTHING = -99;

/** An empty grid over a box; its outermost nodes stay outside every body, so that each outline closes. */
export const gridOver = (left: number, top: number, right: number, bottom: number, step: number): Grid => {
  const [cols, rows] = [Math.ceil((right - left) / step) + 1, Math.ceil((bottom - top) / step) + 1];
  return { x: left, y: top, step, cols, rows, v: new Float32Array(cols * rows).fill(NOTHING) };
};
/**
 * Depth inside the body made of all `strings`: a string is a row of beads joined to one smooth stroke (often a single bead).
 * `soft` = how far two strings reach out to each other before they flow together.
 */
export const fillBody = (grid: Grid, strings: readonly (readonly Bead[])[], soft: number): Grid => {
  const { cols, rows, step, v } = grid;
  const sum = new Float32Array(cols * rows);
  for (const beads of strings) {
    const reach = Math.max(...beads.map(([, , r]) => r));
    if (reach <= 0.3) continue;
    const [xs, ys] = [beads.map(([x]) => x), beads.map(([, y]) => y)];
    const far = reach + soft * 6;
    const [c0, c1] = [Math.max(1, Math.ceil((Math.min(...xs) - far - grid.x) / step)), Math.min(cols - 2, Math.floor((Math.max(...xs) + far - grid.x) / step))];
    const [r0, r1] = [Math.max(1, Math.ceil((Math.min(...ys) - far - grid.y) / step)), Math.min(rows - 2, Math.floor((Math.max(...ys) + far - grid.y) / step))];
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const [px, py] = [grid.x + i * step, grid.y + j * step];
      let depth = NOTHING;
      for (let n = 0; n < beads.length; n++) {
        const [ax, ay, ar] = beads[n];
        const [bx, by, br] = beads[Math.min(n + 1, beads.length - 1)];
        const [ex, ey] = [bx - ax, by - ay];
        const long = ex * ex + ey * ey;
        const k = long > 0 ? Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / long)) : 0;
        const [dx, dy] = [px - ax - ex * k, py - ay - ey * k];
        const here = ar + (br - ar) * k - Math.sqrt(dx * dx + dy * dy);
        if (here > depth) depth = here;
      }
      if (depth > -soft * 6) sum[j * cols + i] += Math.exp(depth / soft);
    }
  }
  for (let n = 0; n < v.length; n++) v[n] = sum[n] > 0 ? Math.max(NOTHING, soft * Math.log(sum[n])) : NOTHING;
  return grid;
};

// for each corner pattern (1 top left, 2 top right, 4 bottom right, 8 bottom left inside): from side to side, inside on the left
const [T, R, B, L] = [0, 1, 2, 3];
const TURNS: readonly (readonly (readonly [number, number])[])[] = [[], [[L, T]], [[T, R]], [[L, R]], [[R, B]], [[L, T], [R, B]], [[T, B]], [[L, B]], [[B, L]], [[B, T]], [[T, R], [B, L]], [[B, R]], [[R, L]], [[R, T]], [[T, L]], []];
/** The outline of everything at or above `level`, as closed smooth curves. */
export const outlineOf = ({ x, y, step, cols, rows, v }: Grid, level = 0): string => {
  const next = new Map<number, number>();
  for (let j = 0; j < rows - 1; j++) {
    let left = (v[j * cols] >= level ? 1 : 0) | (v[(j + 1) * cols] >= level ? 8 : 0);
    for (let i = 0; i < cols - 1; i++) {
      const n = j * cols + i;
      const right = (v[n + 1] >= level ? 2 : 0) | (v[n + cols + 1] >= level ? 4 : 0);
      const turns = TURNS[left | right];
      if (turns.length) {
        const side = [n * 2, (n + 1) * 2 + 1, (n + cols) * 2, n * 2 + 1];
        for (const [from, to] of turns) next.set(side[from], side[to]);
      }
      left = (right & 2 ? 1 : 0) | (right & 4 ? 8 : 0);
    }
  }
  const at = (edge: number): [number, number] => {
    const n = edge >> 1;
    const isDown = (edge & 1) === 1;
    const [a, b] = [v[n], v[n + (isDown ? cols : 1)]];
    const k = Math.min(1, Math.max(0, (level - a) / (b - a)));
    const [i, j] = [n % cols, Math.floor(n / cols)];
    return [x + (i + (isDown ? 0 : k)) * step, y + (j + (isDown ? k : 0)) * step];
  };
  const mid = (a: readonly number[], b: readonly number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = "";
  for (const start of next.keys()) {
    if (!next.has(start)) continue;
    const ring: [number, number][] = [];
    let edge: number | undefined = start;
    while (edge !== undefined && next.has(edge)) {
      ring.push(at(edge));
      const to: number = next.get(edge)!;
      next.delete(edge);
      edge = to;
    }
    if (ring.length < 4) continue;
    d += `M${mid(ring[ring.length - 1], ring[0])}${ring.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, ring[(i + 1) % ring.length])}`).join("")}Z`;
  }
  return d;
};

/** Slope of the surface at each node: 0 = flat, 1 = upright at the rim; `round` = how far in from the rim it bends. */
export const slopesOf = ({ step, cols, rows, v }: Grid, round: number) => {
  const [sx, sy] = [new Float32Array(v.length), new Float32Array(v.length)];
  for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
    const n = j * cols + i;
    if (v[n] < -step * 2) continue;
    const [gx, gy] = [v[n - 1] - v[n + 1], v[n - cols] - v[n + cols]];
    const long = Math.sqrt(gx * gx + gy * gy) || 1;
    const steep = Math.min(1, Math.max(0, 1 - v[n] / round)) * Math.min(1, long / step);
    sx[n] = (gx / long) * steep;
    sy[n] = (gy / long) * steep;
  }
  return { sx, sy };
};
/** What the body mirrors, as outlines: every level is the part of the body where `seen` is higher than it. */
export const mirrored = (grid: Grid, levels: readonly number[], seen: (n: number, x: number, y: number) => number): string[] => {
  const values = new Float32Array(grid.v.length).fill(NOTHING);
  for (let n = 0; n < values.length; n++) if (grid.v[n] > -grid.step * 2) values[n] = seen(n, grid.x + (n % grid.cols) * grid.step, grid.y + Math.floor(n / grid.cols) * grid.step);
  return levels.map((level) => outlineOf({ ...grid, v: values.map((value, n) => Math.min((value - level) * 12, grid.v[n])) }));
};
