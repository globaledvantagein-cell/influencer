import { random } from "remotion";
import type { SceneZone } from "./textZone";

/**
 * Frost flowers on a window. Ice is a six-sided crystal: whatever a branch does, its side branches leave it at 60°, and
 * theirs again at 60°, so all lines of one crystal have only three directions. Tips grow at a steady speed (they push
 * into fresh cold water film), a side branch starts a little behind the tip and is slower, and every tip stops where
 * another crystal has already taken the water. The film of water is used up on the way, so all of them get slower
 * together (`waterUsed`). Here: a race of all tips on one map of the window, solved once.
 */
export type Twig = { x: number; y: number; ux: number; uy: number; long: number; born: number; speed: number; level: number; crystal: number };
const CELL = 7;
const FILM = 72;
/** The clock of the frost: runs like ours at first and stands still when the water is gone. */
export const waterUsed = (t: number) => FILM * (1 - Math.exp(-Math.max(0, t) / FILM));
const DEG = Math.PI / 180;

const solve = (W: number, H: number, u: number, name: string, words?: SceneZone["text"]) => {
  const cell = CELL * u;
  const [nx, ny] = [Math.ceil(W / cell) + 4, Math.ceil(H / cell) + 4];
  const owner = new Int32Array(nx * ny).fill(-1);
  const at = (x: number, y: number) => { const [i, j] = [Math.floor(x / cell) + 2, Math.floor(y / cell) + 2]; return i < 0 || j < 0 || i >= nx || j >= ny ? -2 : j * nx + i; };
  const isWide = W > H;
  // how far the frost may come in: the middle, with the object and the text, stays clear glass
  const free = (x: number, y: number, crystal: number) => {
    // the brand mark keeps clear glass too
    if (isWide ? x > W - 500 * u && x < W - 48 * u && y > 26 * u && y < 170 * u : Math.abs(x - W / 2) < 340 * u && y > 128 * u && y < 330 * u) return true;
    if (words && Math.abs(x - W / 2) < words.half + 14 * u && y > words.top - 20 * u && y < words.bottom + 20 * u) return true;
    const wide = 0.93 + random(`${name}-w${crystal}`) * 0.2;
    const [a, b] = isWide ? [0.31, 0.45] : [0.44, 0.375];
    const [dx, dy] = [(x / W - 0.5) / (a * wide), (y / H - 0.46) / (b * wide)];
    return Math.abs(dx) ** 3 + Math.abs(dy) ** 3 < 1;
  };
  type Tip = Twig & { id: number; turn: number; reach: number; next: number; side: number; isAlive: boolean };
  const tips: Tip[] = [];
  let ids = 0;
  const add = (x: number, y: number, turn: number, crystal: number, level: number, born: number, speed: number, reach: number) => {
    tips.push({ x, y, ux: Math.cos(turn), uy: Math.sin(turn), long: 0, born, speed, level, id: ids++, crystal, turn, reach, next: (level ? 13 : 20) * u, side: 1, isAlive: true });
  };
  // seeds: scratches and dust along the frame, the corners are coldest and start first
  const round = 2 * (W + H);
  const n = Math.round(round / (205 * u));
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5 + (random(`${name}-s${i}`) - 0.5) * 0.7) / n) * round;
    const [x, y, inward] = s < W ? [s, 0, 90] : s < W + H ? [W, s - W, 180] : s < 2 * W + H ? [2 * W + H - s, H, 270] : [0, round - s, 0];
    const corner = Math.min(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) / Math.min(W, H);
    const to = Math.atan2(H * 0.47 - y, W * 0.5 - x) / DEG;
    const lean = ((((to - inward + 540) % 360) - 180) * 0.45) + (random(`${name}-t${i}`) - 0.5) * 50;
    const born = 1 + corner * 17 + random(`${name}-b${i}`) * 9;
    const speed = (4.7 + random(`${name}-v${i}`) * 2.8) * u;
    const first = (inward + lean) * DEG;
    add(x, y, first, i, 0, born, speed, 9999);
    // a flower: the neighbours at 60° start from the same seed
    for (const side of [-1, 1]) if (random(`${name}-f${i}${side}`) > 0.3) add(x, y, first + side * 60 * DEG, i, 0, born + 5, speed * 0.72, 9999);
  }
  for (let k = 0; k < FILM * 0.97; k++) {
    for (let j = 0; j < tips.length; j++) {
      const q = tips[j];
      if (!q.isAlive || k < q.born) continue;
      const far = q.long + q.speed;
      const [x, y] = [q.x + q.ux * far, q.y + q.uy * far];
      const mine = at(x + q.ux * cell * 0.9, y + q.uy * cell * 0.9);
      const isBlocked = mine === -2 || (owner[mine] >= 0 && owner[mine] !== q.id && far > cell * 1.6);
      if (isBlocked || far > q.reach || free(x, y, q.crystal)) { q.isAlive = false; continue; }
      q.long = far;
      const here = at(x, y);
      if (here >= 0 && owner[here] < 0) owner[here] = q.id;
      if (q.level < 2 && tips.length < 6000) while (q.long > q.next) {
        const gap = (q.level ? 13 : 21) * u;
        const [px, py] = [q.x + q.ux * q.next, q.y + q.uy * q.next];
        for (const side of [-1, 1]) {
          const luck = random(`${name}-${q.id}-${Math.round(q.next / gap)}${side}`);
          if (luck > 0.06) add(px, py, q.turn + side * 60 * DEG, q.crystal, q.level + 1, k + 2 + luck * 3, q.speed * (q.level ? 0.42 : 0.55 + luck * 0.12), (q.level ? 13 + luck * 12 : 60 + luck * 120) * u);
        }
        q.next += gap;
      }
    }
  }
  return tips.filter((q) => q.long > 3 * u).map(({ x, y, ux, uy, long, born, speed, level, crystal }) => ({ x, y, ux, uy, long, born, speed, level, crystal }));
};
const panes = new Map<string, Twig[]>();
export const frostOn = (W: number, H: number, words?: SceneZone["text"], name = "frost") => {
  const key = `${W}x${H}-${name}-${words ? [words.half, words.top, words.bottom].map(Math.round).join("-") : ""}`;
  let found = panes.get(key);
  if (!found) { found = solve(W, H, Math.min(W, H) / 1080, name, words); panes.set(key, found); }
  return found;
};
/** Length of a branch at a time: the same speed law as in the race. */
export const lengthAt = (q: Twig, t: number) => {
  return Math.min(q.long, Math.max(0, waterUsed(t) - q.born) * q.speed);
};
