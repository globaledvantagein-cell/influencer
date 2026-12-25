import { range } from "../vfxTools";
import { n1 } from "./pack14Board";
import { soft } from "./packTiming";

/**
 * Coins of pack 19. Own design, no real currency face: a raised rim, a ring of ribs on the edge, a plain Euro sign on one side and
 * a star on the other. A coin is a flat cylinder seen at an angle, so every pose is worked out from three numbers:
 * `face` = cosine of the angle between its normal and the eye (1 = seen from the front, 0 = on its edge, below 0 = the back),
 * `turn` = direction of its long axis on the page in degrees, `spin` = how far it has rolled round its own middle.
 */
export type Coin = { x: number; y: number; r: number; face: number; turn: number; spin?: number };
export type CoinTone = { face: string; side: string; ring: string; mark: string; light: string };
export const TONES = {
  gold: { face: "#FFD04A", side: "#B9770F", ring: "#E9A91F", mark: "#8F5A06", light: "#FFF3B8" },
  copper: { face: "#F2A273", side: "#94431F", ring: "#D97F4C", mark: "#7E3413", light: "#FFD9C2" },
  silver: { face: "#E3E9F4", side: "#7888A8", ring: "#B3BFD6", mark: "#51618A", light: "#FFFFFF" },
  drowned: { face: "#C9B765", side: "#5C7F86", ring: "#B09B52", mark: "#6F7C5E", light: "#E4E2B4" }, // lying under water
} satisfies Record<string, CoinTone>;
export const THICK = 0.26; // thickness of a coin in radii: a little thicker than a real one, so that the edge can be seen

/** The Euro sign and the star in a circle of radius 1. */
const EURO = [range(13).map((i) => { const a = ((-48 - (i / 12) * 264) * Math.PI) / 180; return [0.06 + 0.4 * Math.cos(a), 0.42 * Math.sin(a)] as const; }), [[-0.52, -0.11], [0.12, -0.11]] as const, [[-0.52, 0.11], [0.08, 0.11]] as const];
const STAR = [range(11).map((i) => { const a = (i * 36 - 90) * (Math.PI / 180); const r = i % 2 ? 0.2 : 0.48; return [r * Math.cos(a), r * Math.sin(a)] as const; })];

/** One coin as pieces of path: the whole body with its edge, ribs, the face, the ring on it, the sign, and the light on the upper left. */
const drawCoin = ({ x, y, r, face, turn, spin = 0 }: Coin) => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const flat = Math.max(0.05, Math.abs(face));
  const deep = (r * THICK + (r < 9 ? 1.4 : 0)) * Math.sqrt(1 - Math.min(1, face * face));
  // u along the long axis, v along the short one, `down` = how far behind the front face
  const at = (u: number, v: number, down = 0) => { const [a, b] = [u * r, v * r * flat + down]; return `${n1(x + a * c - b * s)} ${n1(y + a * s + b * c)}`; };
  const arc = (k: number, to: string) => `A${(r * k).toFixed(2)} ${(r * k * flat).toFixed(2)} ${n1(turn)} 0 1 ${to}`;
  const oval = (k: number) => `M${at(-k, 0)}${arc(k, at(k, 0))}${arc(k, at(-k, 0))}Z`;
  const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
  const shown = soft(flat, 0.07, 0.3); // the sign shrinks to nothing before the coin is seen on its edge
  const mark = shown > 0.05 ? (face > 0 ? EURO : STAR).map((points) => `M${points.map(([u, v]) => at((u * cs - v * ss) * shown, (u * ss + v * cs) * shown)).join("L")}`).join("") : "";
  const light = flat > 0.1 ? (() => { const from = ((205 - turn) * Math.PI) / 180; return `M${at(Math.cos(from) * 0.87, Math.sin(from) * 0.87)}${arc(0.87, at(Math.cos(from + 1.15) * 0.87, Math.sin(from + 1.15) * 0.87))}`; })() : "";
  return {
    body: `M${at(-1, 0)}${arc(1, at(1, 0))}L${at(1, 0, deep)}${arc(1, at(-1, 0, deep))}Z`,
    ribs: r >= 9 && deep > 1.3 ? range(5).map((i) => { const a = ((i + 1) / 6) * Math.PI; return `M${at(Math.cos(a), Math.sin(a), 0.6)}L${at(Math.cos(a), Math.sin(a), deep - 0.3)}`; }).join("") : "",
    face: oval(1), ring: flat > 0.08 ? oval(0.74) : "", mark, light,
  };
};
type CoinPaths = ReturnType<typeof drawCoin>;
/** Coins that do not lie on each other share their paths. */
export const drawCoins = (coins: readonly Coin[]): CoinPaths => {
  const all = coins.map(drawCoin);
  const join = (part: keyof CoinPaths) => all.map((q) => q[part]).join("");
  return { body: join("body"), ribs: join("ribs"), face: join("face"), ring: join("ring"), mark: join("mark"), light: join("light") };
};
