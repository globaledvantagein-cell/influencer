import React, { useMemo } from "react";
import { Full, INK, mix, pick, range, type SceneFx, useFx } from "../vfxTools";
import { FONT } from "../theme";
import { type Bent, bend, CITY, type House, NEAREST, planTown, rollAt, ROW, type Town } from "./pack28Bend";
import { box, fine, hold, keptFree, oval, poly, type Spot } from "./pack28Tools";
import { blend, rollOn, settleIn, soft } from "./softMotion";

/** `cityFolds`: how the street bends and what stands where is in pack28City.ts; here it is drawn. */
const WOOD = ["#7A4A2A", "#5E3A24", "#8A3B2A", "#3F4A5E"];
const PLASTER = ["#FFF6E2", "#FFE3B0", "#F9D5C6", "#DDEBDD", "#D9E6FA"];
const WALLS = ["#F6D9A6", "#F2B7A0", "#BFD8C6", "#C9D8F2", "#F7EBD3", "#E9C6D3"];
const TILES = ["#C8492F", "#B5402C", "#D65F3C", "#8E3A33"];
const BRICK = ["#B5442F", "#A63D34", "#C25A3A"];
const GLASS = "#BFD6F2";
const LAMP = "#FFD66B";
const PAGE = "#E9ECF8";
const of = <T,>(list: readonly T[], seed: number, what: string): T => list[Math.floor(pick(seed, what) * list.length)];
type Look = { w: number; h: number; seed: number; lit: number; haze: number };
/** Colours of things further away are mixed with the light of the page. */
const pale = (haze: number) => (tone: string) => (haze ? blend(tone, PAGE, haze) : tone);

/** The outline of a house from the front, foot on 0, up is negative. */
const contour = ({ kind, w, h }: House): Spot[] => {
  const a = w / 2;
  if (kind === "old") return [[-a, 0], [-a, -h + 46], [-a + 16, -h], [a - 16, -h], [a, -h + 46], [a, 0]];
  if (kind === "tower") return [[-a, 0], [-a, -h * 0.62], [0, -h], [a, -h * 0.62], [a, 0]];
  const eaves = -h + Math.min(h * 0.5, w * 0.62);
  return [[-a, 0], [-a, eaves], [0, -h], [a, eaves], [a, 0]];
};

/** Windows of one floor. Every fourth stays dark: somebody is not at home yet. */
const Windows: React.FC<{ at: Spot[]; ww: number; wh: number; look: Look; frame: string }> = ({ at, ww, wh, look, frame }) => {
  const c = pale(look.haze);
  const on = at.filter((_, i) => pick(i + look.seed * 7, "lit") < 0.72);
  const off = at.filter((_, i) => pick(i + look.seed * 7, "lit") >= 0.72);
  const panes = (list: Spot[]) => list.map(([x, y]) => box(x - ww / 2, y - wh, ww, wh)).join("");
  // the back row stands in the haze: panes without bars, which nobody can see there
  if (look.haze) return <path d={panes(at)} fill={c(blend(GLASS, LAMP, look.lit * 0.8))} stroke={c(INK)} strokeWidth="2.4" />;
  return (
    <>
      <path d={panes(off)} fill={c(blend(GLASS, "#5F7399", look.lit * 0.6))} stroke={c(INK)} strokeWidth="2.4" />
      <path d={panes(on)} fill={c(blend(GLASS, LAMP, look.lit))} stroke={c(INK)} strokeWidth="2.4" />
      <path d={at.map(([x, y]) => `M${fine(x)} ${fine(y - wh)}v${fine(wh)}M${fine(x - ww / 2)} ${fine(y - wh * 0.62)}h${fine(ww)}`).join("")} stroke={c(frame)} strokeWidth="2.2" fill="none" />
    </>
  );
};

/** Half-timbered: posts, sill and head beams, a "Mann" of braces at the corner posts, floors that jut out a little, a steep gable. */
const Timber: React.FC<Look> = (look) => {
  const { w, h, seed, haze } = look;
  const c = pale(haze);
  const wood = c(of(WOOD, seed, "wood"));
  const wall = c(of(PLASTER, seed, "plaster"));
  const gable = Math.min(h * 0.5, w * 0.62);
  const eaves = h - gable;
  const floors = Math.max(1, Math.round(eaves / 74));
  const fh = eaves / floors;
  const bays = w > 190 ? 4 : 3;
  const bay = w / bays;
  const a = w / 2;
  const beams: string[] = [];
  const windows: Spot[] = [];
  const shutters: string[] = [];
  const flowers: Spot[] = [];
  const door = seed % bays;
  for (let f = 0; f < floors; f++) {
    const [low, high] = [-f * fh, -(f + 1) * fh];
    beams.push(box(-a, high, w, 6), box(-a, low - 6, w, 6));
    for (let b = 0; b <= bays; b++) beams.push(box(-a + b * bay - (b === 0 ? 0 : b === bays ? 7 : 3.5), high, 7, fh));
    for (let b = 0; b < bays; b++) {
      const x = -a + (b + 0.5) * bay;
      const isBraced = f > 0 && (b === 0 || b === bays - 1) && pick(seed + f, "br") > 0.35;
      if (isBraced) {
        // foot and head braces that spread from the corner post
        const out = b === 0 ? -1 : 1;
        const [p, q] = [x + out * (bay / 2 - 5), x - out * (bay / 2 - 5)];
        beams.push(poly([[p, high + fh * 0.42], [p, high + fh * 0.42 + 9], [q, low - 4], [q - out * -8, low - 4]]), poly([[p, high + fh * 0.6], [p, high + fh * 0.6 - 9], [q, high + 4], [q + out * 8, high + 4]]));
      } else if (f > 0 || b !== door) {
        windows.push([x, low - fh * 0.3]);
        if (f > 0) { flowers.push([x, low - fh * 0.3]); }
        if (bay > 48) shutters.push(box(x - bay * 0.25 - 7, low - fh * 0.3 - fh * 0.44, 6.5, fh * 0.44), box(x + bay * 0.25 + 0.5, low - fh * 0.3 - fh * 0.44, 6.5, fh * 0.44));
        beams.push(box(x - bay / 2, low - fh * 0.28, bay, 4.5));
      }
    }
  }
  const at = (y: number) => (a * (h + y)) / gable; // half the width of the gable at a height
  const y1 = -eaves - gable * 0.42;
  beams.push(box(-at(y1), y1 - 3, at(y1) * 2, 6), box(-3.5, -h + 14, 7, gable * 0.58 - 14));
  for (const s of [-1, 1]) beams.push(poly([[s * a * 0.62, -eaves], [s * a * 0.62 + s * 7, -eaves], [s * 24, y1], [s * 17, y1]]), box(s * a * 0.4 - 3.5, y1, 7, gable * 0.42));
  const trim = c(["#22A05A", "#1F6FEB", "#DD1F26"][seed % 3]);
  const dx = -a + (door + 0.5) * bay;
  return (
    <g>
      <path d={poly([[-a, 0], [-a, -eaves], [0, -h], [a, -eaves], [a, 0]])} fill={wall} />
      <path d={box(-a, -10, w, 10)} fill={c("#A9ADB8")} />
      <path d={beams.join("")} fill={wood} />
      {!haze && <path d={shutters.join("")} fill={trim} stroke={c(INK)} strokeWidth="1.4" />}
      <Windows at={windows} ww={bay * 0.44} wh={fh * 0.42} look={look} frame="#FFFFFF" />
      <Windows at={[[0, y1 + gable * 0.34]]} ww={bay * 0.4} wh={gable * 0.24} look={{ ...look, seed: seed + 3 }} frame="#FFFFFF" />
      {!haze && <><path d={range(floors - 1).map((f) => `M${fine(-a)} ${fine(-(f + 1) * fh + 8)}h${fine(w)}`).join("")} stroke={INK} strokeWidth="4" strokeOpacity="0.2" fill="none" />
      {/* geraniums under the windows */}
      <path d={flowers.map(([x, y]) => box(x - bay * 0.23, y + 1, bay * 0.46, 5)).join("")} fill={c("#8A5A2B")} />
      <path d={flowers.map(([x, y]) => [-0.16, -0.05, 0.06, 0.17].map((d) => oval(x + bay * d, y - 1, 3.6)).join("")).join("")} fill={c("#DD1F26")} /></>}
      <path d={`M${fine(dx - 13)} 0V-34Q${fine(dx)} -48 ${fine(dx + 13)} -34V0Z`} fill={trim} stroke={c(INK)} strokeWidth="2.6" /><path d={oval(dx + 7, -18, 1.8)} fill={LAMP} />
      <path d={poly([[-a, 0], [-a, -eaves], [0, -h], [a, -eaves], [a, 0]])} fill="none" stroke={c(INK)} strokeWidth="4.5" />
      {/* the bargeboards of the roof */}
      <path d={`M${fine(-a - 9)} ${fine(-eaves + 8)}L0 ${fine(-h - 4)}L${fine(a + 9)} ${fine(-eaves + 8)}`} stroke={c(INK)} strokeWidth="13" fill="none" /><path d={`M${fine(-a - 9)} ${fine(-eaves + 8)}L0 ${fine(-h - 4)}L${fine(a + 9)} ${fine(-eaves + 8)}`} stroke={c(of(TILES, seed, "tile"))} strokeWidth="6.5" fill="none" />
    </g>
  );
};

/** A town house of about 1900: shop, cornices, tall windows with gables above them, a balcony, a mansard roof with dormers. */
const OldHouse: React.FC<Look> = (look) => {
  const { w, h, seed, haze } = look;
  const c = pale(haze);
  const wall = of(WALLS, seed, "wall");
  const a = w / 2;
  const eaves = h - 46;
  const shop = Math.min(64, eaves * 0.36);
  const floors = Math.max(1, Math.round((eaves - shop) / 64));
  const fh = (eaves - shop) / floors;
  const many = w > 200 ? 4 : 3;
  const xs = range(many).map((i) => -a + ((i + 0.5) * w) / many);
  const windows = range(floors).flatMap((f) => xs.map((x): Spot => [x, -shop - f * fh - fh * 0.2]));
  const [ww, wh] = [(w / many) * 0.42, fh * 0.56];
  const roof = c(blend(of(TILES, seed, "roof"), "#4A5672", seed % 2 ? 0.75 : 0.1));
  const balcony = floors > 1 ? xs[seed % many] : null;
  const awning = c(["#1F6FEB", "#22A05A", "#DD1F26", "#E0A211"][seed % 4]);
  const word = ["CAFÉ", "BÄCKEREI", "BLUMEN", "BÜCHER", "MARKT"][seed % 5];
  return (
    <g>
      <path d={poly([[-a, -eaves], [-a + 16, -h], [a - 16, -h], [a, -eaves]])} fill={roof} stroke={c(INK)} strokeWidth="4.5" />
      <path d={range(3).map((i) => `M${fine(-a + 8 + i * 4)} ${fine(-eaves - 12 - i * 11)}H${fine(a - 8 - i * 4)}`).join("")} stroke={INK} strokeWidth="1.6" strokeOpacity="0.35" fill="none" />
      <path d={box(-a, -eaves, w, eaves)} fill={c(wall)} /><path d={box(a - 16, -eaves, 16, eaves) + box(-a, -eaves, w, 9)} fill={INK} fillOpacity={0.12 * (1 - haze)} />
      {/* corner stones, cornices */}
      {!haze && <path d={range(Math.floor((eaves - shop) / 13)).map((i) => box(-a, -shop - 13 * (i + 1) + 2, i % 2 ? 12 : 8, 10) + box(a - (i % 2 ? 12 : 8), -shop - 13 * (i + 1) + 2, i % 2 ? 12 : 8, 10)).join("")} fill={c("#FFFDF6")} fillOpacity="0.75" />}
      {/* a shop below: glass, blind, sign */}
      <path d={box(-a + 10, -shop + 26, w * 0.52, shop - 32)} fill={c(blend(GLASS, LAMP, look.lit))} stroke={c(INK)} strokeWidth="2.6" /><path d={box(a - w * 0.3, -shop + 20, w * 0.18, shop - 20)} fill={c("#7A4A2A")} stroke={c(INK)} strokeWidth="2.6" />
      <path d={`M${fine(-a + 10 + w * 0.26)} ${fine(-shop + 26)}v${fine(shop - 32)}M${fine(-a + 14)} -7h${fine(w * 0.5)}`} stroke={c("#FFFFFF")} strokeWidth="2.4" fill="none" />
      {!haze && shop > 46 && <>
        <path d={poly([[-a + 6, -shop + 14], [-a + 14 + w * 0.52, -shop + 14], [-a + 22 + w * 0.52, -shop + 33], [-a - 2, -shop + 33]])} fill="#FFFDF6" stroke={INK} strokeWidth="2.6" />
        <path d={range(4).map((i) => { const [p, q, r, s] = [i / 4 + 0.02, i / 4 + 0.125, i / 4 + 0.125, i / 4 + 0.02]; const [u, v] = [-a + 6, w * 0.52 + 8]; const [m, n] = [-a - 2, w * 0.52 + 24]; return poly([[u + v * p, -shop + 14], [u + v * q, -shop + 14], [m + n * r, -shop + 32], [m + n * s, -shop + 32]]); }).join("")} fill={awning} />
        <text x={fine(-a + 10 + w * 0.26)} y={fine(-shop + 10)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="17" fill={INK}>{word}</text>
      </>}
      <path d={box(-a - 3, -shop - 7, w + 6, 7) + box(-a - 6, -eaves - 3, w + 12, 9)} fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="2.6" />
      <Windows at={windows} ww={ww} wh={wh} look={look} frame="#FFFFFF" />
      <path d={windows.map(([x, y], i) => (i < many ? poly([[x - ww * 0.72, y - wh - 5], [x, y - wh - 13], [x + ww * 0.72, y - wh - 5]]) : box(x - ww * 0.66, y - wh - 7, ww * 1.32, 4)) + box(x - ww * 0.66, y, ww * 1.32, 4)).join("")} fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="1.5" />
      {balcony !== null && <><path d={box(balcony - ww * 1.05, -shop - fh - fh * 0.2, ww * 2.1, 5)} fill={c("#A9ADB8")} stroke={c(INK)} strokeWidth="2" /><path d={range(7).map((i) => `M${fine(balcony - ww + (i * ww) / 3)} ${fine(-shop - fh * 1.2)}v-15`).join("") + `M${fine(balcony - ww)} ${fine(-shop - fh * 1.2 - 15)}h${fine(ww * 2)}`} stroke={c(INK)} strokeWidth="2" fill="none" /></>}
      {/* dormers and a chimney */}
      <path d={[xs[0] + 6, xs[many - 1] - 6].map((x) => `M${fine(x - 12)} ${fine(-eaves - 6)}v-22q12 -13 24 0v22Z`).join("")} fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="2.6" /><Windows at={[[xs[0] + 6, -eaves - 9], [xs[many - 1] - 6, -eaves - 9]]} ww={12} wh={16} look={{ ...look, seed: seed + 5 }} frame="#FFFFFF" />
      <path d={box(-a, -eaves, w, eaves)} fill="none" stroke={c(INK)} strokeWidth="4.5" />
    </g>
  );
};

/** Brick house of the north with a stepped gable, round windows on top, a hoist beam. */
const StepHouse: React.FC<Look> = (look) => {
  const { w, h, seed, haze } = look;
  const c = pale(haze);
  const a = w / 2;
  const gable = Math.min(h * 0.5, w * 0.62);
  const eaves = h - gable;
  const steps = 5;
  const outline: Spot[] = [[-a, 0], [-a, -eaves - 6]];
  for (let i = 1; i <= steps; i++) outline.push([-a + ((a - 14) * (i - 0.45)) / steps, i === 1 ? -eaves - 6 : -eaves - (gable * (i - 1)) / steps - 6], [-a + ((a - 14) * (i - 0.45)) / steps, -eaves - (gable * i) / steps - 6]);
  const full = [...outline, ...outline.map(([x, y]): Spot => [-x, y]).reverse()];
  const floors = Math.max(1, Math.round(eaves / 68));
  const fh = eaves / floors;
  const xs = [-a * 0.62, 0, a * 0.62];
  const windows = range(floors).flatMap((f) => xs.filter((_, i) => f > 0 || i !== 1).map((x): Spot => [x, -f * fh - fh * 0.24]));
  windows.push([0, -eaves - gable * 0.42], [-a * 0.36, -eaves - gable * 0.08], [a * 0.36, -eaves - gable * 0.08]);
  const joints = range(Math.floor(eaves / 17)).map((i) => `M${fine(-a + 6 + pick(i + seed, "j") * w * 0.6)} ${fine(-10 - i * 17)}h${fine(12 + pick(i + seed, "l") * 22)}`).join("") + range(6).map((i) => `M${fine(-a * 0.4 + pick(i + seed, "jj") * a * 0.7)} ${fine(-eaves - 14 - (i * gable) / 9)}h14`).join("");
  return (
    <g>
      <path d={poly(full)} fill={c(of(BRICK, seed, "brick"))} stroke={c(INK)} strokeWidth="4.5" />
      {!haze && <path d={joints} stroke={c("#F0A585")} strokeWidth="2" fill="none" />}
      <path d={outline.slice(2).map(([x, y], i) => (i % 2 ? box(x - 3, y - 3, (a - 14) / steps + 4, 6) + box(-x - (a - 14) / steps - 1, y - 3, (a - 14) / steps + 4, 6) : "")).join("")} fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="1.8" />
      <path d={range(floors).map((f) => box(-a, -(f + 1) * fh + 3, w, 4)).join("")} fill={c("#FFFDF6")} />
      <path d={windows.map(([x, y]) => `M${fine(x - 13)} ${fine(y - fh * 0.42)}q13 -13 26 0Z`).join("")} fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="1.8" />
      <Windows at={windows} ww={22} wh={fh * 0.42} look={look} frame="#FFFFFF" />
      <path d="M-15 0V-34Q0 -50 15 -34V0Z" fill={c("#17804A")} stroke={c(INK)} strokeWidth="2.6" /><path d="M0 -40V0" stroke={c(INK)} strokeWidth="1.8" />
      <path d={`M0 ${fine(-h + 22)}v-7h13v12`} stroke={c(INK)} strokeWidth="3" fill="none" />
    </g>
  );
};
/** A church tower: clock, bell openings, a pointed copper helmet. */
const Tower: React.FC<Look> = ({ w, h, haze, lit }) => {
  const c = pale(haze);
  const a = w / 2;
  const top = h * 0.62;
  return (
    <g>
      <path d={box(-a, -top, w, top)} fill={c("#E3D3B4")} stroke={c(INK)} strokeWidth="4" /><path d={box(a - 16, -top, 16, top)} fill={c(INK)} fillOpacity="0.12" />
      <path d={poly([[-a - 5, -top], [-a * 0.3, -top - h * 0.12], [0, -h], [a * 0.3, -top - h * 0.12], [a + 5, -top]])} fill={c("#5FA88E")} stroke={c(INK)} strokeWidth="4" />
      <path d={`M0 ${fine(-h)}v-14M-5 ${fine(-h - 9)}h10`} stroke={c(INK)} strokeWidth="3" fill="none" />
      <path d={[-0.45, 0.45].map((x) => `M${fine(a * x - 8)} ${fine(-top + 40)}v-16q8 -12 16 0v16Z`).join("")} fill={c(blend("#4A5672", LAMP, lit))} stroke={c(INK)} strokeWidth="2" />
      <circle cy={-top + 66} r="17" fill={c("#FFFDF6")} stroke={c(INK)} strokeWidth="3" /><path d={`M0 ${fine(-top + 66)}v-11M0 ${fine(-top + 66)}l7 4`} stroke={c(INK)} strokeWidth="2.6" fill="none" />
    </g>
  );
};
/** A lime tree: trunk, a crown of three tones in balls, a bench or a bicycle stand below. */
const Tree: React.FC<Look> = ({ h, seed, haze }) => {
  const c = pale(haze);
  const r = h * 0.3;
  const balls: [number, number, number][] = [[0, -h + r, 1], [-r * 0.75, -h + r * 1.7, 0.86], [r * 0.75, -h + r * 1.65, 0.88], [0, -h + r * 2, 0.95]];
  const crown = (k: number, dx: number, dy: number) => balls.map(([x, y, q]) => oval(x + dx * r, y + dy * r, r * q * k)).join("");
  return (
    <g>
      <path d={`M-5 0L-3 ${fine(-h * 0.5)}H3L5 0ZM0 ${fine(-h * 0.34)}l${fine(r * 0.5)} ${fine(-h * 0.14)}`} fill={c("#8A5A2B")} stroke={c(INK)} strokeWidth="3" />
      <path d={crown(1, 0, 0)} fill={c(INK)} stroke={c(INK)} strokeWidth="7" /><path d={crown(1, 0, 0)} fill={c("#1D8F50")} /><path d={crown(0.8, -0.12, -0.14)} fill={c("#35B26B")} />
      <path d={range(9).map((i) => oval((pick(i + seed, "lx") - 0.62) * r * 1.6, -h + r * (0.5 + pick(i + seed, "ly") * 1.6), 3.4, 2.4)).join("")} fill={c("#8FDCAE")} />
    </g>
  );
};
const KINDS = { timber: Timber, old: OldHouse, steps: StepHouse, tree: Tree, tower: Tower } as const;
export const Drawn = React.memo<Look & { kind: House["kind"] }>(({ kind, ...look }) => { const Kind = KINDS[kind]; return <Kind {...look} />; });
Drawn.displayName = "Drawn";

/** One house on the bent ground: its depth is a true extrusion towards the vanishing point, then the front lies on top. */
const Standing: React.FC<{ house: House; bent: Bent; z: number; deep: number; grown: number; lit: number; haze: number; W: number; H: number }> = ({ house, bent, z, deep, grown, lit, haze, W, H }) => {
  if (grown <= 0.002) return null;
  const p = bent.at(house.s, z);
  const reach = Math.hypot(house.h, house.w) * p.f * 0.55 + 20;
  // the middle of the house, and how far it reaches from there with its back
  const [mx, my] = [p.x + (Math.sin(p.turn) * -house.h * p.f) / 2, p.y - (Math.cos(p.turn) * house.h * p.f) / 2];
  if (mx < -reach || mx > W + reach || my < -reach || my > H + reach) return null;
  const c = pale(haze);
  const [cos, sin] = [Math.cos(p.turn), Math.sin(p.turn)];
  const rises = (y: number) => y * grown;
  const world = ([x, y]: Spot): Spot => { const [u, v] = [x * p.f, rises(y) * p.f]; return [p.x + u * cos + v * sin, p.y - u * sin + v * cos]; };
  const far = (bent.D + z) / (bent.D + z + deep);
  const away = ([x, y]: Spot): Spot => [bent.vp[0] + (x - bent.vp[0]) * far, bent.vp[1] + (y - bent.vp[1]) * far];
  const front = house.kind === "tree" ? [] : contour(house).map(world);
  const wall = house.kind === "steps" ? of(BRICK, house.seed, "brick") : house.kind === "old" ? of(WALLS, house.seed, "wall") : house.kind === "tower" ? "#E3D3B4" : of(PLASTER, house.seed, "plaster");
  const roof = house.kind === "tower" ? "#5FA88E" : house.kind === "old" && house.seed % 2 ? "#4A5672" : of(TILES, house.seed, house.kind === "old" ? "roof" : "tile");
  return (
    <g>
      {front.slice(0, -1).map((q, i) => {
        const r = front[i + 1];
        // seen if the vanishing point is on the outer side of this edge
        if ((r[0] - q[0]) * (bent.vp[1] - q[1]) - (r[1] - q[1]) * (bent.vp[0] - q[0]) >= 0) return null;
        const isWall = i === 0 || i === front.length - 2;
        const [q2, r2] = [away(q), away(r)];
        return (
          <React.Fragment key={i}>
            <path d={poly([q, r, r2, q2])} fill={c(blend(isWall ? wall : roof, INK, isWall ? 0.24 : 0.1))} stroke={c(INK)} strokeWidth={4 * p.f} />
            {!isWall && !haze && <path d={[0.25, 0.5, 0.75].map((k) => poly([[mix(q[0], r[0], k), mix(q[1], r[1], k)], [mix(q2[0], r2[0], k), mix(q2[1], r2[1], k)]], true)).join("") + [0.3, 0.6].map((k) => poly([[mix(q[0], q2[0], k), mix(q[1], q2[1], k)], [mix(r[0], r2[0], k), mix(r[1], r2[1], k)]], true)).join("")} stroke={INK} strokeWidth="1.8" strokeOpacity="0.4" fill="none" />}
          </React.Fragment>
        );
      })}
      <g transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${((-p.turn * 180) / Math.PI).toFixed(3)}) scale(${p.f.toFixed(4)} ${(p.f * grown).toFixed(4)})`}><Drawn kind={house.kind} w={house.w} h={house.h} seed={house.seed} lit={Math.round(lit * 40) / 40} haze={haze} /></g>
    </g>
  );
};

/** One band of the ground between two depths, or a line along it. */
const useGround = (town: Town, bent: Bent) => {
  const step = town.L / 84;
  const all = range(85).map((i) => -town.L / 2 + i * step);
  const depth = (s: number) => town.edge[hold(Math.round(((s + town.L / 2) / town.L) * town.N), 0, town.N)];
  const along = (z: number) => all.map((s): Spot => { const q = bent.at(s, Math.min(z, depth(s))); return [q.x, q.y]; });
  const band = (z1: number, z2: number) => poly([...along(z1), ...along(z2).reverse()]);
  return { all, depth, along, band };
};

/** A tram of three parts; every part follows the street by itself, so it bends where the street bends. */
const TRAM = { z: -58, part: 168, high: 104 } as const;
const Tram: React.FC<{ s: number; bent: Bent; lit: number; tone: string; way: 1 | -1; length: number; wrap: (s: number) => number }> = ({ s, bent, lit, tone, way, length, wrap }) => {
  // the turn counts on over the seam of the loop, so the direction never leaps by a full circle
  const place = (i: number) => { const far = s + i * TRAM.part; const near = wrap(far); const p = bent.at(near, TRAM.z); return { ...p, turn: p.turn + Math.round((far - near) / length) * Math.PI * 2 }; };
  const parts = [-1, 0, 1].map((i) => ({ i, p: place(i) }));
  const corner = (i: number, side: number, y: number): Spot => { const p = place(i); const [c, n] = [Math.cos(p.turn), Math.sin(p.turn)]; const x = side * (TRAM.part / 2 - 7); return [p.x + (x * c + y * n) * p.f, p.y + (-x * n + y * c) * p.f]; };
  return (
    <g>
      {[-1, 0].map((i) => <path key={i} d={poly([corner(i, 1, -12), corner(i, 1, -TRAM.high + 8), corner(i + 1, -1, -TRAM.high + 8), corner(i + 1, -1, -12)])} fill="#4A5672" stroke={INK} strokeWidth="3" />)}
      {parts.map(({ i, p }) => {
        const a = TRAM.part / 2 - 7;
        const isHead = i === way;
        const isTail = i === -way;
        const [l, r] = [i === -1 ? 24 : 4, i === 1 ? 24 : 4];
        return (
          <g key={i} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${((-p.turn * 180) / Math.PI).toFixed(3)}) scale(${p.f.toFixed(4)})`} stroke={INK} strokeWidth="4">
            <path d={box(-a + 18, -12, a * 2 - 36, 10)} fill="#2C3D63" strokeWidth="2.6" />
            <path d={oval(-a + 36, -7, 8) + oval(a - 36, -7, 8)} fill="#9AA3B2" strokeWidth="2.6" />
            <path d={`M${-a} -10V${-TRAM.high + l}Q${-a} ${-TRAM.high} ${-a + l} ${-TRAM.high}H${a - r}Q${a} ${-TRAM.high} ${a} ${-TRAM.high + r}V-10Z`} fill={tone} />
            <path d={box(-a + 2, -40, a * 2 - 4, 8)} fill="#FFFDF6" stroke="none" />
            <path d={[-54, -18, 18, 54].map((x) => (i === 0 && Math.abs(x) === 18 ? "" : `M${x - 14} -84h28v34h-28Z`)).join("")} fill={blend(GLASS, LAMP, lit)} strokeWidth="2.6" />
            {i === 0 && <><path d="M-30 -86H30V-14H-30Z" fill={blend("#DCE8FA", LAMP, lit)} strokeWidth="2.6" /><path d="M0 -86V-14" strokeWidth="2.6" /><path d={`M-22 ${-TRAM.high}h44v-7h-44Z`} fill="#9AA3B2" strokeWidth="3" /><path d={`M-14 ${-TRAM.high - 8}L15 ${-TRAM.high - 24}L-8 ${-TRAM.high - 40}M-22 ${-TRAM.high - 41}h30`} fill="none" strokeWidth="3" /></>}
            {(isHead || isTail) && <path d={oval((isHead ? way : -way) * (a - 9), -24, 5)} fill={isHead ? "#FFF6D8" : "#DD1F26"} strokeWidth="2" />}
            <path d={`M${-a + 26} ${-TRAM.high + 9}H${a - 26}`} stroke="#fff" strokeWidth="4" opacity="0.55" />
          </g>
        );
      })}
    </g>
  );
};

/** Lamp with two arms at the kerb; its light comes on at dusk. */
const Lamp: React.FC<{ s: number; bent: Bent; lit: number }> = ({ s, bent, lit }) => {
  const p = bent.at(s, -118);
  return (
    <g transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${((-p.turn * 180) / Math.PI).toFixed(3)}) scale(${p.f.toFixed(4)})`} stroke={INK} strokeWidth="3">
      {lit > 0 && <circle cy="-128" r="46" fill={LAMP} fillOpacity={fine(lit * 0.34)} stroke="none" />}
      <path d="M-9 0h18l-5 -14h-8Z" fill="#2C3D63" /><path d="M0 -12V-116" strokeWidth="7" /><path d="M0 -12V-116" stroke="#4A5672" strokeWidth="2.4" />
      <path d="M-8 -116h16l5 -24h-26Z" fill={blend("#EAF2FD", LAMP, lit)} /><path d="M-15 -140h30l-10 -11h-10Z" fill="#2C3D63" />
    </g>
  );
};

export const CityFolds: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx(fx, 24);
  const town = useMemo(() => planTown(W, H, zone), [W, H, zone]);
  if (!isOn) return null;
  const isShort = H > W;
  const k = rollAt(t);
  // dolly zoom: the front row keeps its size while the camera comes near and the rows behind draw away
  const D = mix(5200, NEAREST, soft(t, 2, 108)) + 260 * soft(t, 120, 260);
  const sway: Spot = [Math.sin(t / 62) * 24 * soft(t, 60, 150), Math.sin(t / 88) * 8 * soft(t, 60, 150)];
  const bent = bend(town, k, D, sway);
  const lit = (i: number) => soft(t, CITY.dusk[0] + pick(i, "dk") * 80, CITY.dusk[0] + pick(i, "dk") * 80 + 26);
  const grown = (s: number, late: number) => settleIn(t - late - Math.abs(s) * 0.036, 46);
  const ground = <Ground town={town} bent={bent} come={soft(t, 0, 20)} />;
  const order = (list: House[]) => [...list].sort((p, q) => Math.abs(q.s) - Math.abs(p.s));
  const speed = isShort ? 8.6 : 11;
  const trip = rollOn(t - 10, 40) * speed;
  const wrap = (s: number) => ((((s + town.L / 2) % town.L) + town.L) % town.L) - town.L / 2;
  const lamps = range(isShort ? 10 : 14).map((i, _, all) => wrap(((i + 0.5) / all.length) * town.L));
  return (
    <Full opacity={seen * soft(t, 0, 12)}>
      {ground}
      {order(town.back).map((house) => <Standing key={`b${house.s}`} house={house} bent={bent} z={ROW.back} deep={90} grown={grown(house.s, -6)} lit={lit(house.seed + 50)} haze={0.5} W={W} H={H} />)}
      {order(town.houses).map((house) => <Standing key={house.s} house={house} bent={bent} z={ROW.front} deep={120} grown={grown(house.s, -2)} lit={lit(house.seed)} haze={0} W={W} H={H} />)}
      <Swifts t={t} zone={zone} W={W} H={H} />
      <Tram s={-town.L * 0.12 + trip} bent={bent} lit={soft(t, 130, 170)} tone="#FFC53D" way={1} length={town.L} wrap={wrap} />
      <Tram s={town.L * 0.3 + trip} bent={bent} lit={soft(t, 130, 170)} tone="#1F6FEB" way={1} length={town.L} wrap={wrap} />
      {lamps.map((s, i) => <Lamp key={s} s={s} bent={bent} lit={lit(i + 90)} />)}
    </Full>
  );
};

/** Swifts that circle inside the drum, behind the object: near ones are bigger, they glide and beat their wings now and then. */
const Swifts: React.FC<{ t: number; zone: SceneFx["zone"]; W: number; H: number }> = ({ t, zone, W, H }) => {
  const free = keptFree(zone, W, H);
  const [l, o, r, u] = free.object;
  const [cx, cy, a, b] = [(l + r) / 2, (o + u) / 2, (r - l) * (free.isShort ? 0.62 : 0.95), (u - o) * 0.3];
  return (
    <path stroke={INK} strokeWidth="1.5" fill="#2C3D63" opacity={fine(0.9 * soft(t, 78, 120))} d={range(8).map((i) => {
      const w = t * (0.017 + pick(i, "sw") * 0.004) + i * 0.55 + pick(i, "sa") * 0.9;
      const near = 0.8 + 0.34 * Math.sin(w);
      const [x, y] = [cx + a * (0.86 + pick(i, "sr") * 0.2) * Math.cos(w), cy + b * Math.sin(w) * (0.8 + pick(i, "sb") * 0.4) + Math.sin(t / 40 + i) * 14 - b * 0.4];
      const turn = Math.atan2(b * Math.cos(w), -a * Math.sin(w));
      const beat = Math.sin(t * 0.32 + i * 2) * soft(Math.sin(t / 34 + i * 1.3), 0.1, 0.9);
      const [c, n] = [Math.cos(turn), Math.sin(turn)];
      const put = ([px, py]: Spot): Spot => [x + (px * c - py * n) * near, y + (px * n + py * c) * near];
      const span = 17 - 5 * Math.abs(beat);
      return poly([[13, 0], [3, -3], [-7, -span], [-4, -2.5], [-15, -4], [-11, 0], [-15, 4], [-4, 2.5], [-7, span], [3, 3]].map((q) => put(q as unknown as Spot)));
    }).join("")} />
  );
};

const Ground: React.FC<{ town: Town; bent: Bent; come: number }> = ({ town, bent, come }) => {
  const { all, depth, along, band } = useGround(town, bent);
  const line = (z: number) => poly(along(z), true);
  const joint = (z1: number, z2: number, every: number, off: number) => range(Math.floor(town.L / every)).map((i) => { const s = -town.L / 2 + (i + off) * every; const [p, q] = [bent.at(s, Math.min(z1, depth(s))), bent.at(s, Math.min(z2, depth(s)))]; return `M${fine(p.x)} ${fine(p.y)}L${fine(q.x)} ${fine(q.y)}`; }).join("");
  return (
    <g opacity={come} fill="none">
      <path d={band(-20, 1000)} fill="#BFD9A8" />
      <path d={all.map((s, i) => { const q = bent.at(s, depth(s)); return oval(q.x, q.y, (15 + pick(i, "bush") * 11) * q.f); }).join("")} fill="#8CC596" />
      <path d={band(-20, 34)} fill="#E4DFD6" />
      <path d={band(-200, -22)} fill="#AEB7C8" />
      <path d={joint(-22, -108, 30, 0) + [-34, -46, -70, -82, -95].map((z) => line(z)).join("")} stroke="#8F9AB0" strokeWidth="2" />
      <path d={band(-30, -18)} fill="#F4F0E8" stroke={INK} strokeWidth="2.6" />
      <path d={band(-120, -108)} fill="#F4F0E8" stroke={INK} strokeWidth="2.6" /><path d={band(-0.3 * bent.D, -120)} fill="#E4DFD6" />
      <path d={joint(-120, -0.3 * bent.D, 58, 0.4) + joint(-18, 0, 58, 0)} stroke="#B9B2A5" strokeWidth="2.4" />
      <path d={line(-52) + line(-74)} stroke={INK} strokeWidth="7" /><path d={line(-52) + line(-74)} stroke="#DCE5F2" strokeWidth="2.6" />
    </g>
  );
};
