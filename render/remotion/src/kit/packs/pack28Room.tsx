import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { Balcony, Books, DAY, FloorLamp, HexKey, MovingBox, Plant, Radiator, Shelf, Sofa, Table, TONE, WallThings } from "./pack28Furniture";
import { LayerFloor } from "./layerTools";
import { box, fine, hold, keptFree, oval, poly, type Spot } from "./pack28Tools";
import { blend, settleIn, soft } from "./softMotion";

/**
 * `roomUnpacks`: a day in a new flat, seen in one take as a time-lapse. The furniture and its order are in pack28Furniture.tsx.
 * Places are given on the wall; things nearer to us are `s` times as big and move `s` times as far when the camera drifts.
 */
export const RoomUnpacks: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const free = keptFree(zone, W, H);
  const { isShort } = free;
  const d = soft(t, DAY.dusk[0], DAY.dusk[1]);
  const pan = (mix(-40, 30, soft(t, 0, 230)) + Math.sin(t / 110) * 6 * soft(t, 0, 60)) * (isShort ? 1 : 0.4);
  const under = free.text[3] + (isShort ? 24 : 12);
  const line = isShort ? Math.max(1660, under + 330) : hold(under + 122, 1000, 1024); // where wall and floor meet
  const eye = line - (isShort ? 250 : 330);
  const cx = W / 2;
  const spot = (x: number, s: number): Spot => [cx + (x - cx - pan) * s, eye + (line - eye) * s];
  const put = (x: number, s: number, node: React.ReactNode, k = 1) => { const [px, py] = spot(x, s); return <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${(s * k).toFixed(4)})`}>{node}</g>; };
  // the wallpaper ends in free steps: under the words it stays low, beside them it climbs
  const wallTop = (x: number) => (isShort ? under + 6 : mix(under + 6, line - 385, soft(Math.abs(x - cx), cx - free.text[0] + 6, cx - free.text[0] + 90)));
  const sw = 104;
  const many = isShort ? 14 : 24;
  const strips = range(many).map((i) => {
    const x0 = cx - (many * sw) / 2 + i * sw;
    const top = Math.max(wallTop(x0), wallTop(x0 + sw), wallTop(x0 + sw / 2)) + pick(i, "wt") * (isShort ? 40 : 22);
    const late = DAY.paper + i * (isShort ? 3 : 2);
    const k = soft(t, late, late + 40);
    return { x0, top, k, foot: mix(top, line, k), i };
  });
  const paper = [blend("#E6EDFB", "#D8CDE4", d), blend("#DCE6F9", "#CFC3DF", d)];
  const print = blend("#B7CBF0", "#B39CC9", d);
  const deep = isShort ? 1 : 0.42;
  const s = (v: number) => 1 + (v - 1) * deep;
  const yOf = (v: number) => eye + (line - eye) * s(v);
  const side = free.text[0]; // on 16:9 the high pieces stand beside the words, partly outside the picture if they are long
  const L = isShort
    ? { shelf: 150, lamp: 288, sofa: 472, door: 800, heat: 1006, plant: 655, tall: Math.min(322, line - under - 26), k: 1, doorW: 196, doorH: Math.min(300, line - under - 48), boxes: [[275, 1.5], [825, 1.42]] as const, rug: [540, 1.46] as const, ribs: 98 }
    : { shelf: Math.min(128, side - 112), lamp: 262, sofa: 700, door: W - Math.min(170, side - 122), heat: 1310, plant: W - (side > 440 ? 330 : side + 90), tall: 330, k: hold((line - under - 8) / 128, 0.55, 1), doorW: 190, doorH: 318, boxes: [[Math.min(200, side - 60), 1.5], [1500, 1.5]] as const, rug: [980, 1.6] as const, ribs: 126 };
  /** Where the parts come from: the mouth of a box, in the coordinates of a piece that stands at `x` on the wall. */
  const fromBox = (n: number, x: number, k = 1): Spot => { const [bx, by] = spot(L.boxes[n][0], s(L.boxes[n][1])); const [px] = spot(x, 1); return [(bx - px) / k, (by - 60 * s(L.boxes[n][1]) - line) / k]; };
  const [fl, fr] = [-60, W + 60];
  const light = soft(t, DAY.door + 24, DAY.door + 60) * (1 - soft(d, 0.62, 1));
  const slant = mix(-150, 230, soft(t, 10, DAY.dusk[1]));
  const patch = (a: number, b: number) => { const w = L.doorW * 0.44; const top = (u: number) => spot(L.door - w + u * w * 2, 1); const low = (u: number) => spot(L.door - w * 1.05 + u * w * 2.1 - slant * 0.8, s(1.85)); return poly([top(a), top(b), low(b), low(a)]); };
  const rug = soft(t, DAY.rug, DAY.rug + 46);
  const skirting = soft(t, DAY.paper + 34, DAY.paper + 78);
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
      <defs><radialGradient id={`${id}l`}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.75" /><stop offset="0.45" stopColor="#FFD66B" stopOpacity="0.24" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient></defs>
      {/* wallpaper: every strip is unrolled from the top, the roll gets thinner on its way */}
      {strips.map(({ x0, top, k, foot, i }) => {
        if (k <= 0) return null;
        const [a] = spot(x0, 1);
        const w = sw + 0.6;
        const r = mix(17, 6, k);
        return (
          <g key={i} opacity={soft(k, 0, 0.12).toFixed(3)}>
            <path d={`M${fine(a)} ${fine(foot)}V${fine(top)}q${fine(w * 0.25)} ${-7 + (i % 3) * 4} ${fine(w * 0.5)} 0t${fine(w * 0.5)} 0V${fine(foot)}Z`} fill={paper[i % 2]} stroke={blend("#A9B8D3", "#9A86B8", d)} strokeWidth="2" />
            <path d={range(isShort ? 8 : 9).map((n) => { const y = line - 26 - n * 44; const x = a + w * (n % 2 ? 0.28 : 0.72); const g = soft(foot, y, y + 26) * (y > top + 18 ? 1 : 0); return `M${fine(x)} ${fine(y + 11 * g)}V${fine(y - 9 * g)}M${fine(x)} ${fine(y + 5 * g)}q${fine(-9 * g)} ${fine(-g)} ${fine(-10 * g)} ${fine(-9 * g)}q${fine(9 * g)} 0 ${fine(10 * g)} ${fine(9 * g)}q${fine(g)} ${fine(-9 * g)} ${fine(10 * g)} ${fine(-9 * g)}q${fine(-g)} ${fine(8 * g)} ${fine(-10 * g)} ${fine(9 * g)}`; }).join("")} stroke={print} strokeWidth="2.4" fill={print} />
            {k < 1 && <path d={`M${fine(a - 3)} ${fine(foot - r)}h${fine(w + 6)}v${fine(r * 2)}h${fine(-w - 6)}Z`} fill="#FFFDF6" stroke={INK} strokeWidth="3" opacity={(1 - soft(k, 0.8, 1)).toFixed(3)} />}
          </g>
        );
      })}
      {/* bare screed first, then the boards run in row by row from both sides */}
      <path d={poly([[fl, line], [fr, line], [fr, H + 40], [fl, H + 40]])} fill="#D5D3D0" /><path d={range(26).map((i) => oval(pick(i, "scx") * W, line + 12 + pick(i, "scy") * (H - line), 2 + pick(i, "scr") * 3, 1.6)).join("")} fill="#B4B4B8" />
      {range(8).map((j) => {
        const [a, b] = [1 + j * 0.15, 1 + (j + 1) * 0.15];
        const k = soft(t, DAY.floor + j * 5, DAY.floor + j * 5 + 42);
        if (k <= 0 || yOf(a) > H) return null;
        const [y0, y1] = [yOf(a), yOf(b)];
        const joints = range(isShort ? 5 : 8).map((i) => { const x = (i + (j % 2 ? 0.2 : 0.65) + pick(i + j * 9, "jn") * 0.2) * (isShort ? 300 : 330) - 60; return `M${fine(cx + (x - cx - pan) * s(a))} ${fine(y0)}L${fine(cx + (x - cx - pan) * s(b))} ${fine(y1)}`; }).join("");
        const grain = range(7).map((i) => `M${fine(pick(i + j * 13, "gx") * W)} ${fine(mix(y0, y1, 0.3 + pick(i + j * 13, "gy") * 0.5))}h${fine(50 + pick(i, "gl") * 90)}`).join("");
        return (
          <g key={j} transform={`translate(${((1 - k) * (W + 130) * (j % 2 ? 1 : -1)).toFixed(2)} 0)`}>
            <path d={poly([[fl, y0], [fr, y0], [fr, y1], [fl, y1]])} fill={blend(["#E3B57A", "#D9A566", "#E9C08A"][j % 3], "#A8735C", d * 0.75)} stroke={INK} strokeWidth="2.4" />
            <path d={joints} stroke={INK} strokeWidth="2" /><path d={grain} stroke={blend(TONE.woodD, "#7E4F44", d)} strokeWidth="2" />
          </g>
        );
      })}
      {/* sunlight through the door wanders over the floor */}
      {light > 0 && <path d={patch(0.02, 0.47) + patch(0.53, 0.98)} fill={blend("#FFF3C4", "#FF9E55", d * 1.4)} fillOpacity={(light * 0.55).toFixed(3)} />}
      {skirting > 0 && <path d={box(fl, line - 13, (fr - fl) * skirting, 14)} fill="#FFFDF6" stroke={INK} strokeWidth="2.8" />}
      {put(L.door, 1, <Balcony t={t} id={id} wide={L.doorW} high={L.doorH} />)}
      {put(L.heat, 1, <Radiator t={t} wide={L.ribs} />, L.k)}
      {isShort && put(472, 1, <WallThings t={t} high={line - under} />)}
      {put(L.shelf, 1, <Shelf t={t} from={fromBox(0, L.shelf)} high={L.tall} swing={isShort ? 1 : 0.12} />)}
      {(isShort || side > 350) && put(L.lamp, 1.04, <FloorLamp t={t} id={id} high={isShort ? Math.min(282, line - under - 30) : 270} />)}
      {put(L.sofa, 1.06, <Sofa t={t} from={fromBox(0, L.sofa, L.k)} />, L.k)}
      {put(L.plant, 1.1, <Plant t={t} at={DAY.plants} k={isShort ? 1.25 : side > 440 ? 1.5 : 0.72} kind="monstera" />)}
      {rug > 0 && (() => {
        const [rx, rs] = L.rug;
        const [a, b] = [rs - 0.3, rs + (isShort ? 0.18 : 0.3)];
        const [x0, x1] = [rx - 215, rx + 215];
        const at = mix(x0, x1, rug);
        const p = (x: number, v: number) => spot(x, s(v));
        const roll = 15 * (1 - rug) + 1;
        const on = (u: number) => Math.min(mix(x0, x1, u), at);
        return (
          <g stroke={INK} strokeWidth="3" opacity={soft(rug, 0, 0.08).toFixed(3)}>
            <path d={poly([p(x0, a), p(at, a), p(at, b), p(x0, b)])} fill="#DD1F26" />
            <path d={[0.12, 0.2, 0.8, 0.88].map((u) => poly([p(on(u), a), p(on(u), b)], true)).join("")} stroke="#FFFDF6" strokeWidth="5" />
            <path d={[0.35, 0.5, 0.65].map((u) => { const g = soft(rug, u + 0.05, u + 0.2); const [m, n] = [mix(x0, x1, u), (a + b) / 2]; const v = ((b - a) / 2 - 0.05) * g; return poly([p(m - 24 * g, n), p(m, n - v), p(m + 24 * g, n), p(m, n + v)]); }).join("")} fill="#FFC53D" strokeWidth="2" />
            {rug < 1 && <path d={poly([p(at - roll, a), p(at + roll, a), p(at + roll, b), p(at - roll, b)])} fill="#A8141A" opacity={(1 - soft(rug, 0.86, 1)).toFixed(3)} />}
          </g>
        );
      })()}
      {put(isShort ? 560 : 1010, s(1.34), <Table t={t} from={fromBox(1, isShort ? 560 : 1010)} />, isShort ? 1 : 0.8 * L.k)}
      {L.boxes.map(([x, v], n) => <React.Fragment key={x}>{put(x, s(v), <MovingBox t={t} word={n ? "BAD" : "BÜCHER"} late={n * 7} k={isShort ? 1 : 0.8} icon={n ? "glass" : "up"} />)}</React.Fragment>)}
      {!isShort && put(1230, s(1.72), <MovingBox t={t} word="KÜCHE" late={12} k={0.8} icon="up" />)}
    </Full>
  );
};

/** Shelves climb up beside the object like stairs, on its left higher than on its right: its place in the new home. */
export const RoomShelf: React.FC<ObjectFx> = ({ size, duration, room = 60, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration }, 24);
  if (!isOn) return null;
  const on = soft(t, DAY.lit, DAY.lit + 26);
  const at = 20;
  const high = Math.min(34, room - 14);
  const boards: [number, number, number][] = [[100, 203, 324], [-31, 138, 62], [-31, 74, 62], [231, 138, 62], [-31, 12, 62], [231, 80, 62]]; // middle, height, how wide
  const posts: [number, number, number][] = [[-60, 200, 9], [-3, 200, 9], [203, 200, 77], [260, 200, 77]]; // where, foot, top
  const e = { stroke: INK, strokeWidth: 3 };
  const lamp = settleIn(t - 116, 30);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs><radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.8" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient></defs>
      <LayerFloor box={[-90, -10, 380, 224]} />
      {on > 0 && <circle cx="238" cy="48" r="92" fill={`url(#${id}g)`} fillOpacity={on.toFixed(3)} />}
      {posts.map(([x, foot, top], i) => { const k = soft(t, at + i * 7, at + i * 7 + 34); const out = x < 100 ? -1 : 1; return k <= 0 ? null : <g key={x} transform={`translate(${fine(x + out * (1 - k) * 70)} ${foot}) rotate(${fine(out * (1 - k) * 24)})`} opacity={soft(k, 0, 0.5).toFixed(3)}><path d={box(-4, top - foot, 8, foot - top)} fill={i % 2 ? TONE.woodD : TONE.wood} {...e} /><path d={`M-1 ${top - foot + 12}V-10`} stroke={TONE.woodL} strokeWidth="1.6" /></g>; })}
      {boards.map(([x, y, w], i) => { const from = at - 14 + i * 10; const k = soft(t, from, from + 34); const out = x < 100 ? -1 : 1; return k <= 0 ? null : <g key={`${x}${y}`} transform={`translate(${fine(x + (i ? out * (1 - k) * 90 : 0))} ${y}) scale(${i ? 1 : k.toFixed(3)} 1)`} opacity={soft(k, 0, 0.5).toFixed(3)}><path d={box(-w / 2, -4, w, 8)} fill={TONE.wood} {...e} /><path d={box(-w / 2 + 2, 1.4, w - 4, 1.8)} fill={TONE.woodD} /></g>; })}
      {([[-60, 138], [203, 138], [-60, 74], [260, 138], [-3, 12]] as const).map(([x, y], i) => <HexKey key={i} t={t} at={at + 48 + i * 9} x={x} y={y} k={0.7} />)}
      <Books t={t} at={78} x={-54} y={134} wide={46} high={50} seed={5} />
      <Books t={t} at={88} x={208} y={198} wide={46} high={48} seed={31} />
      <Books t={t} at={98} x={-54} y={70} wide={46} high={48} seed={52} />
      <g transform="translate(-33 198)"><Plant t={t} at={92} k={0.68} kind="cactus" /></g>
      <g transform="translate(231 134)"><Plant t={t} at={100} k={0.46} kind="ivy" /></g>
      {high > 20 && <g transform="translate(-34 8)"><Plant t={t} at={108} k={Math.min(0.55, high / 56)} kind="ivy" /></g>}
      {lamp > 0 && <g transform={`translate(238 ${fine(76 - (1 - lamp) * 16)})`} opacity={soft(lamp, 0, 0.6).toFixed(3)} {...e}><path d="M-9 0H9M0 0V-18" strokeWidth="4" /><path d="M-9 -36H9L16 -16H-16Z" fill={blend("#F7EBD3", "#FFD66B", on)} /></g>}
    </OnObject>
  );
};
