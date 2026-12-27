import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, Rod, type Tones, Turned3, type V, Wire, createView, range, ringOf, smooth } from "./officeSpace";
import { FULL, HOUSE, depthAt, doneAt, fanAt, glowAt, heightAt, parkSideAt, parkUpAt, showAt, sideAt, spoolAt } from "./printer3dMotion";

/**
 * 3D printer that builds a small house: beam climbs, head runs along it, bed moves to the front and back; the nozzle is always on the edge of
 * the layer that is being drawn. Sources: briefs/printer3d.md. x to the right, y away from us, z up from the desk.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const BODY: Tones = { fill: "#3E4858", shade: "#28303C", light: "#66738A" };
const STEEL: Tones = { fill: "#C6CFDB", shade: "#8E9AAC", light: "#F1F5F9" };
const BLUE: Tones = { fill: "#3F7FE0", shade: "#2858A8", light: "#84B2F6" };
const PART: Tones = { fill: "#F58A3C", shade: "#C9601B", light: "#FFB37A" };
const WOOD: Tones = { fill: "#D9A566", shade: "#A9763D", light: "#EDC890" };
const SHEET: Tones = { fill: "#5A6679", shade: "#323B49", light: "#7D8AA0" };
const GREEN = "#4FE08A";
const BASE = { x: 50, y: 36, z: 15 };
const BED = 20.4; // height of the sheet on which it prints
const POST = { x: 46, y0: 5, y1: 13, top: 108 };
const SPOOL = { z: 127.5, r: 15.5 };

export const Printer3dObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 27, pitch: 17, far: 760, look: [0, 0, 66], at: [98, 98], zoom: 1.06 });
  const [x0, x1, y0, y1] = [-62, 62, -52, 44];
  const ground = 189 - view.p([x1, y0, -7])[1];
  const tall = heightAt(t);
  /** Half width and half depth of the layer at height h: the walls go straight up, the roof gets narrow. */
  const halfAt = (h: number) => (HOUSE.wide / 2) * (h <= HOUSE.wall ? 1 : Math.max(0, 1 - (h - HOUSE.wall) / HOUSE.roof));
  const half = halfAt(tall);
  const deep = HOUSE.deep / 2;
  const bed = -depthAt(t) * (deep - 0.8) - showAt(t) * 15; // place of the bed; the nozzle stays at y = 0
  const side = sideAt(t) * Math.max(0, half - 0.8);
  const nozzle: V = [side - 21 * parkSideAt(t), 0, BED + tall + 7 * parkUpAt(t)];
  const beam = nozzle[2] + 18;
  const done = doneAt(t);
  const spin = spoolAt(t);
  const fan = fanAt(t);

  const on = (x: number, y: number, z: number): V => [x, bed + y, BED + z];
  /** Outline of the gable up to height h, at depth y. */
  const gable = (h: number, y: number): V[] => (h <= HOUSE.wall
    ? [on(-half, y, 0), on(half, y, 0), on(half, y, h), on(-half, y, h)]
    : [on(-HOUSE.wide / 2, y, 0), on(HOUSE.wide / 2, y, 0), on(HOUSE.wide / 2, y, HOUSE.wall), on(half, y, h), on(-half, y, h), on(-HOUSE.wide / 2, y, HOUSE.wall)]);
  const wallTop = Math.min(tall, HOUSE.wall);
  const w = HOUSE.wide / 2;
  /** A dark opening in the gable, only as high as it is printed. */
  const hole = (a: number, b: number, low: number, high: number) => (tall > low + 0.4 ? view.d([on(a, -deep - 0.05, low), on(b, -deep - 0.05, low), on(b, -deep - 0.05, Math.min(high, tall)), on(a, -deep - 0.05, Math.min(high, tall))]) : "");
  const layers = range(Math.floor(FULL / 2.4)).map((i) => (i + 1) * 2.4).filter((h) => h < tall - 0.8);
  const post = (s: number) => (
    <>
      <Box view={view} from={[s * POST.x - 4, POST.y0, BASE.z]} to={[s * POST.x + 4, POST.y1, POST.top]} tones={BODY} outer={3.6} inner={1.2} />
      <path d={view.d([[s * POST.x, POST.y0 - 0.05, BASE.z + 5], [s * POST.x, POST.y0 - 0.05, POST.top - 11]], true)} fill="none" {...line(1.6, BODY.shade)} />
    </>
  );
  const facing = (r: number, z: number, y: number, x = 0) => ringOf([x, y, z], [0, 1, 0], r, 56);
  const headAt = (a: number, b: number, c: number): V => [nozzle[0] + a, b, beam + c];
  const from: V = [SPOOL.r - 2.4, 10, SPOOL.z];
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, y0, -7]} to={[x1, y1, 0]} tones={WOOD} outer={5} inner={1.7} />
      <path d={[[-46, -8, -47], [10, 38, -47], [34, 54, -44], [-56, -30, -44]].map(([a, b, y]) => view.d([[a, y, 0], [b, y, 0]], true)).join(" ")} fill="none" {...line(0.9, "#C08A4B")} />
      <Cast view={view} points={[[-BASE.x, -BASE.y, 0], [BASE.x, -BASE.y, 0], [BASE.x, BASE.y, 0], [-BASE.x, BASE.y, 0], [BASE.x, BASE.y, 16], [BASE.x, -BASE.y, 16]]} opacity={0.2} />

      {/* base with display, knob and the rails of the bed */}
      <Box view={view} from={[-BASE.x, -BASE.y, 0]} to={[BASE.x, BASE.y, BASE.z]} tones={BODY} outer={4.6} inner={1.6} />
      <path d={view.d([[-40, -BASE.y - 0.05, 3], [2, -BASE.y - 0.05, 3], [2, -BASE.y - 0.05, 12], [-40, -BASE.y - 0.05, 12]])} fill="#12324A" {...line(1.4)} />
      <path d={view.d([[-36.6, -BASE.y - 0.1, 5.6], [-9, -BASE.y - 0.1, 5.6]], true)} fill="none" {...line(2, "#2F5876")} />
      <path d={view.d([[-36.6, -BASE.y - 0.1, 5.6], [-36.6 + (27.6 * tall) / FULL, -BASE.y - 0.1, 5.6]], true)} fill="none" {...line(2, blend(done, "#7FD0F2", GREEN))} />
      <path d={range(6).map((i) => view.d([[-36 + i * 5, -BASE.y - 0.1, 8.4], [-36 + i * 5, -BASE.y - 0.1, 8.9 + 1.4 * (0.5 + 0.5 * Math.sin(t / 11 + i * 1.7))]], true)).join(" ")} fill="none" {...line(1.7, "#7FD0F2")} />
      <path d={view.d([[-5.4, -BASE.y - 0.1, 7.4], [-3.4, -BASE.y - 0.1, 5.2], [-0.4, -BASE.y - 0.1, 9.6]], true)} fill="none" {...line(1.6, GREEN)} opacity={done} />
      <Turned3 view={view} foot={[16, -BASE.y, 7.5]} axis={[0, -1, 0]} shape={[[0, 4.4], [3, 4.1]]} tones={STEEL} n={48} outer={2.4} inner={0.9} />
      <path d={view.d([[16, -BASE.y - 3.1, 8.4], [16, -BASE.y - 3.1, 10.6]], true)} fill="none" {...line(1.2)} />
      <path d={view.d(facing(1.5, 7.5, -BASE.y - 0.1, 32))} fill={blend(glowAt(t), "#2B8A56", GREEN)} {...line(1)} />
      <path d={range(5).map((i) => view.d([[BASE.x + 0.1, -16 + i * 7, 4.6], [BASE.x + 0.1, -16 + i * 7, 10.6]], true)).join(" ")} fill="none" {...line(1.5, "#1D232D")} />
      {[-14, 14].map((x) => <Box key={x} view={view} from={[x - 2, -BASE.y + 2, BASE.z]} to={[x + 2, BASE.y - 2, BASE.z + 1.8]} tones={STEEL} outer={1.8} inner={0} />)}

      {post(-1)}
      {/* bed with its sheet, house */}
      <Box view={view} from={[-31, bed - 24, BASE.z + 2]} to={[31, bed + 24, BED]} tones={SHEET} outer={3.2} inner={1} />
      <path d={view.d([on(-28.4, -21.4, 0.05), on(28.4, -21.4, 0.05), on(28.4, 21.4, 0.05), on(-28.4, 21.4, 0.05)])} fill="none" {...line(0.8, "#98A5BA")} />
      <path d={view.d([on(-w - 1, -deep - 1, 0.1), on(w + 4, -deep - 1, 0.1), on(w + 4, deep + 1, 0.1), on(-w - 1, deep + 1, 0.1)])} fill={INK} opacity={0.24} />
      {/* far slope of the roof is hidden; what one sees: gable, right wall, right slope, top of the layer */}
      <path d={view.d([on(w, -deep, 0), on(w, deep, 0), on(w, deep, wallTop), on(w, -deep, wallTop)])} fill={PART.shade} />
      {tall > HOUSE.wall && <path d={view.d([on(w, -deep, HOUSE.wall), on(w, deep, HOUSE.wall), on(half, deep, tall), on(half, -deep, tall)])} fill={PART.light} />}
      {tall < FULL - 0.1 && <path d={view.d([on(-half, -deep, tall), on(half, -deep, tall), on(half, deep, tall), on(-half, deep, tall)])} fill="#FFC797" />}
      <path d={view.d(gable(tall, -deep))} fill={PART.fill} />
      <path d={layers.map((h) => { const a = halfAt(h); return view.d([on(-a, -deep, h), on(a, -deep, h), on(a, deep, h)], true); }).join(" ")} fill="none" {...line(0.45, "#A94C12")} opacity={0.55} />
      <path d={`${hole(-4.6, 4.6, 0, 11.6)} ${hole(-14, -8, 6, 12.6)} ${hole(8, 14, 6, 12.6)}`} fill="#7A3208" {...line(1)} />
      <path d={view.d([on(-14, -deep - 0.1, 9.3), on(-8, -deep - 0.1, 9.3)], true)} fill="none" {...line(0.9)} opacity={tall > 9.8 ? 1 : 0} />
      <path d={view.d([on(8, -deep - 0.1, 9.3), on(14, -deep - 0.1, 9.3)], true)} fill="none" {...line(0.9)} opacity={tall > 9.8 ? 1 : 0} />
      <path d={tall > HOUSE.wall + 3.2 ? view.d(range(29).map((i) => { const q = (i / 28) * 2 * Math.PI; return on(Math.cos(q) * 2.6, -deep - 0.05, Math.min(tall, HOUSE.wall + 4.6 + Math.sin(q) * 2.6)); })) : ""} fill="#7A3208" {...line(0.9)} />
      {/* its lines: edges between the faces, then the outline */}
      <path d={[
        view.d([on(w, -deep, 0), on(w, -deep, wallTop), ...(tall > HOUSE.wall ? [on(half, -deep, tall)] : [])], true),
        view.d([on(-half, -deep, tall), on(half, -deep, tall), on(half, deep, tall)], true),
        tall > HOUSE.wall ? view.d([on(w, -deep, HOUSE.wall), on(w, deep, HOUSE.wall)], true) : "",
      ].join(" ")} fill="none" {...line(1.2)} />
      <path d={view.d([on(-w, -deep, 0), on(w, -deep, 0), on(w, deep, 0), on(w, deep, wallTop), on(half, deep, tall), on(-half, deep, tall), on(-half, -deep, tall), on(-w, -deep, wallTop)])} fill="none" {...line(2.8)} />

      {post(1)}
      {/* top bar and spool */}
      <Box view={view} from={[-POST.x - 4, POST.y0, POST.top - 6]} to={[POST.x + 4, POST.y1, POST.top + 1]} tones={BODY} outer={3.6} inner={1.2} />
      <Turned3 view={view} foot={[0, 15.6, SPOOL.z]} axis={[0, -1, 0]} shape={[[0, SPOOL.r], [1.2, SPOOL.r]]} tones={BLUE} n={72} outer={2.8} inner={0} />
      <Turned3 view={view} foot={[0, 14.4, SPOOL.z]} axis={[0, -1, 0]} shape={[[0, SPOOL.r - 1.8], [9.2, SPOOL.r - 1.8]]} tones={PART} n={64} outer={1.4} inner={0} />
      {/* beam: rods between two sliders on the posts */}
      {[5, -5].map((up) => <Rod key={up} view={view} from={[-POST.x, 1.6, beam + up]} to={[POST.x, 1.6, beam + up]} r={1.3} tones={STEEL} outer={2.2} inner={0} />)}
      {[-1, 1].map((s) => <Box key={s} view={view} from={[s * POST.x - 5.6, -1, beam - 8.6]} to={[s * POST.x + 5.6, 4.8, beam + 8.6]} tones={BLUE} outer={3} inner={1} />)}
      {/* filament from the spool into the head */}
      <Wire view={view} points={smooth([from, [from[0] + 0.6, 5, from[2] - 12], [from[0] * 0.6 + nozzle[0] * 0.4, -1, (from[2] + beam) / 2 + 4], [nozzle[0] * 0.95 + 0.6, -4.4, beam + 22], headAt(0, -5, 13)], 12)} r={0.75} tones={PART} outer={1.3} />
      <Turned3 view={view} foot={[0, 5.2, SPOOL.z]} axis={[0, -1, 0]} shape={[[0, SPOOL.r], [1.2, SPOOL.r]]} tones={BLUE} caps={{ to: BLUE.fill }} n={72} outer={2.8} inner={0.9} />
      <path d={range(5).map((i) => {
        const q = -spin + (i / 5) * 2 * Math.PI;
        const spot = (r: number, more: number): V => [Math.cos(q + more) * r, 3.9, SPOOL.z + Math.sin(q + more) * r];
        return view.d([...range(9).map((k) => spot(11.8, -0.4 + k * 0.1)), ...range(9).map((k) => spot(6.8, 0.3 - k * 0.075))]);
      }).join(" ")} fill={PART.fill} {...line(1.2)} />
      <Box view={view} from={[-2.4, 1.4, POST.top + 1]} to={[2.4, 3.4, SPOOL.z + 1]} tones={STEEL} outer={2.2} inner={0} />
      <path d={view.d(facing(3.4, SPOOL.z, 1.2))} fill={STEEL.light} {...line(1.5)} />

      {/* head: hot end below, fan in front */}
      <Turned3 view={view} foot={nozzle} shape={[[0, 0.8], [2.8, 2.8], [5.4, 2.8]]} tones={{ fill: "#E3B04B", shade: "#A97A22", light: "#FBDD92" }} n={36} outer={1.8} inner={0.6} />
      <Cuboid view={view} at={(a, b, c) => headAt(-5 + a, -5 + b, -12.8 + c)} size={[10, 9, 6]} tones={STEEL} outer={2} inner={0.7} />
      <Cuboid view={view} at={(a, b, c) => headAt(-9 + a, -9 + b, -7 + c)} size={[18, 12, 18]} tones={BODY} outer={3.2} inner={1.1} />
      <path d={view.d(ringOf(headAt(0, -9.05, 1.6), [0, 1, 0], 7, 48))} fill="#1D232D" {...line(1.3)} />
      <path d={range(5).map((i) => {
        const q = fan + (i / 5) * 2 * Math.PI;
        const spot = (r: number, more: number) => headAt(Math.cos(q + more) * r, -9.1, 1.6 + Math.sin(q + more) * r);
        return view.d([spot(1.6, 0), spot(3.8, 0.1), spot(6, 0.3), spot(6.2, 0.6), spot(6, 0.9), spot(3.8, 0.8), spot(1.6, 0.9)]);
      }).join(" ")} fill="#8E9BB1" />
      <path d={view.d(ringOf(headAt(0, -9.1, 1.6), [0, 1, 0], 2, 28))} fill={BLUE.fill} {...line(0.9)} />
      <Turned3 view={view} foot={headAt(0, -4, 11)} shape={[[0, 2.6], [2.4, 2]]} tones={STEEL} n={32} outer={1.8} inner={0.6} />
    </g>
  );
};
