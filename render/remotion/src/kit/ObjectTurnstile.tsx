import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, type View, add, createView, cross, mixV, range, ringOf, roundedRect, smooth, unit } from "./officeSpace";
import { cardAt, flashAt, greenAt, lightsAt, openAt, runAt, swayAt } from "./turnstileMotion";

/**
 * Gate at the entrance of a company: staff card, reader, two wings of glass that open away from us, a mat that says welcome. Sources:
 * briefs/turnstile.md. x to the right, y in the direction of walking, z up from the floor.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const STEEL: Tones = { fill: "#C9D2DE", shade: "#8F9BAD", light: "#EEF2F7" };
const DARK: Tones = { fill: "#3B4454", shade: "#252B36", light: "#667389" };
const FLOOR: Tones = { fill: "#B9C4D2", shade: "#8896AA", light: "#E4E9F0" };
const MAT: Tones = { fill: "#2B5FB8", shade: "#1C4184", light: "#3E78D6" };
const [RED, GREEN] = ["#E5484D", "#3FCB78"];
const FONT = "Barlow Condensed";
const PASSAGE = 21; // half its width
const HOUSING = { wide: 12, front: -32, back: 32, high: 60 };
const WING = { low: 15, high: 56 };
/** From the middle of the card to the top of its band; the loop is shorter while the card is held. */
const bandOf = (loop: number) => 17.1 + 15.3 * loop;
const HOOK: V = [48.5, -31, 66]; // the band hangs here before and after
const READER: V = [PASSAGE + HOUSING.wide / 2, -20, HOUSING.high + 1.2];

const Housing = ({ view, left, green, hasReader = false }: { view: View; left: number; green: number; hasReader?: boolean }) => {
  const { wide, front, back, high } = HOUSING;
  const plan = (z: number, less = 0) => roundedRect(wide - 2 * less, back - front - 2 * less, 5 - less, 9).map(([a, b]): V => [left + less + a, front + less + b, z]);
  const light = blend(green, RED, GREEN);
  const middle = left + wide / 2;
  const on = (x: number, z: number): V => [x, front - 0.1, z];
  const disc = (r: number) => view.d(ringOf(on(middle, 44), [0, 1, 0], r, 44));
  const cross1 = 1 - Math.min(1, green * 2);
  const arrow = Math.max(0, green * 2 - 1);
  return (
    <>
      <Cast view={view} points={[...plan(0), ...plan(20)]} opacity={0.18} />
      <Loft view={view} rings={[plan(0, 1), plan(4, 1)]} tones={DARK} outer={3} inner={0} />
      <Loft view={view} rings={[plan(3), plan(high)]} tones={STEEL} outer={4} inner={1.2} />
      <Loft view={view} rings={[plan(high), plan(high + 1.6)]} tones={DARK} outer={3.4} inner={1} />
      {/* light along the top */}
      <path d={view.d([[middle, front + (hasReader ? 25 : 8), high + 1.7], [middle, back - 7, high + 1.7]], true)} fill="none" {...line(3.4)} />
      <path d={view.d([[middle, front + (hasReader ? 25 : 8), high + 1.7], [middle, back - 7, high + 1.7]], true)} fill="none" {...line(1.9, light)} />
      {/* sign on the round front */}
      <path d={disc(3.7)} fill="#1C222C" {...line(1.2)} />
      <path d={[[-1, -1, 1, 1], [-1, 1, 1, -1]].map(([a, b, c, d]) => view.d([on(middle + a * 1.5, 44 + b * 1.5), on(middle + c * 1.5, 44 + d * 1.5)], true)).join(" ")} fill="none" {...line(1.5, RED)} opacity={cross1} />
      <path d={`${view.d([on(middle, 41.9), on(middle, 46)], true)} ${view.d([on(middle - 1.8, 44.3), on(middle, 46.3), on(middle + 1.8, 44.3)], true)}`} fill="none" {...line(1.5, GREEN)} opacity={arrow} />
      {[36, 33.4].map((z) => <path key={z} d={view.d([on(middle - 2.4, z - 2), on(middle + 2.4, z - 2)], true)} fill="none" {...line(1, STEEL.shade)} />)}
    </>
  );
};
/** Sensors and the shaft of the wing on the inner side of the right housing. */
const InnerSide = ({ view }: { view: View }) => {
  const x = PASSAGE - 0.1;
  return (
    <>
      <path d={view.d([[x, -27, 29], [x, -13, 29]], true)} fill="none" {...line(6)} />
      <path d={view.d([[x, -27, 29], [x, -13, 29]], true)} fill="none" {...line(3.8, DARK.fill)} />
      <path d={range(4).map((i) => view.d(ringOf([x - 0.05, -27 + i * 4.66, 29], [1, 0, 0], 1.1, 24))).join(" ")} fill="#7FD0F2" />
      <path d={view.d([[x, HOUSING.front + 6, 9], [x, HOUSING.back - 6, 9]], true)} fill="none" {...line(1.1, STEEL.shade)} />
    </>
  );
};

/** Wing of glass on its shaft: `s` = side, -1 left, 1 right. */
const Wing = ({ view, s, open }: { view: View; s: number; open: number }) => {
  const q = (open * 77 * Math.PI) / 180;
  const to: V = [-s * Math.cos(q), Math.sin(q), 0];
  const shaft: V = [s * (PASSAGE - 2.2), 0, 0];
  const far = PASSAGE - 2.2 - 1.2;
  const on = ([a, b]: Pt): V => add([shaft[0], shaft[1], WING.low + b], to, a);
  const h = WING.high - WING.low;
  const shape: Pt[] = [[1.2, 0], [far - 4, 0], ...range(7).map((i): Pt => { const k = (-90 + i * 15) * (Math.PI / 180); return [far - 4 + Math.cos(k) * 4, 4 + Math.sin(k) * 4]; }), ...range(9).map((i): Pt => { const k = (i * 11.25 * Math.PI) / 180; return [far - 9 + Math.cos(k) * 9, h - 9 + Math.sin(k) * 9]; }), [1.2, h]];
  const wide = Math.abs(view.p(on([far, 10]))[0] - view.p(on([1.2, 10]))[0]);
  return (
    <>
      <path d={view.d(shape.map(on))} fill="#BFE3F5" fillOpacity={0.62} {...line(2)} />
      {wide > 8 && <path d={[[5.4, 9, 11, 24], [9.4, 9, 13.6, 20]].map(([a, b, c, d]) => view.d([on([a, b + 8]), on([c, d + 8])], true)).join(" ")} fill="none" {...line(1.6, "#FFFFFF")} opacity={Math.min(1, (wide - 8) / 8)} />}
      <Turned3 view={view} foot={[shaft[0], shaft[1], WING.low - 2]} shape={[[0, 1.9], [h + 4, 1.9]]} tones={STEEL} n={32} outer={2.4} inner={0.7} />
      {[WING.low - 3, WING.high].map((z) => <Box key={z} view={view} from={[Math.min(s * 16.2, s * PASSAGE), -2.7, z]} to={[Math.max(s * 16.2, s * PASSAGE), 2.7, z + 3]} tones={DARK} outer={2} inner={0.7} />)}
    </>
  );
};

/** Staff card that hangs on its band: `top` = highest point of the band, it swings round this point; `normal` = where its front looks. */
const Card = ({ view, top, normal, sway, loop }: { view: View; top: V; normal: V; sway: number; loop: number }) => {
  const u0 = unit(cross([0, 0, 1], normal));
  const q = (sway * Math.PI) / 180;
  const v0 = cross(normal, u0);
  const u: V = add([u0[0] * Math.cos(q), u0[1] * Math.cos(q), u0[2] * Math.cos(q)], v0, Math.sin(q));
  const v = cross(normal, u); // up on the card
  const middle = add(top, v, -bandOf(loop));
  const on = (a: number, b: number, near = 0): V => add(add(add(middle, u, a), v, b), normal, near);
  const [w, h] = [17, 23];
  const plate = (near: number, less = 0) => roundedRect(w - 2 * less, h - 2 * less, 2.4 - less * 0.5, 6).map(([a, b]) => on(a + less - w / 2, h / 2 - less - b, near));
  const text = (word: string, b: number, size: number, colour: string) => <g transform={view.lay(on(0, b, 0.1), u, [-v[0], -v[1], -v[2]])}><text textAnchor="middle" y={size * 0.36} fontFamily={FONT} fontWeight="700" fontSize={size} fill={colour}>{word}</text></g>;
  const half = (s: number) => [on(s * 0.7, h / 2 + 3), on(s * 1.5, h / 2 + 6), on(s * 5, h / 2 + 5.6 + 5.4 * loop), on(s * 5.4, h / 2 + 5.6 + 10.4 * loop), on(s * 3, h / 2 + 5.6 + 14 * loop)];
  const band = smooth([...half(-1), on(0, bandOf(loop)), ...half(1).reverse()], 9);
  const strap = (points: V[]) => { const d = view.d(points, true); return <g fill="none"><path d={d} {...line(4.4)} /><path d={d} {...line(2.3, MAT.light)} /></g>; };
  return (
    <>
      {strap(band)}
      <path d={view.d([on(-2.4, h / 2 + 5.6), on(2.4, h / 2 + 5.6), on(1.8, h / 2 - 2.4), on(-1.8, h / 2 - 2.4)])} fill={STEEL.fill} {...line(1.5)} />
      <path d={`${view.d(plate(-1))} ${view.d(plate(0))}`} fill={INK} {...line(3)} />
      <path d={view.d(plate(0))} fill="#FCFDFF" />
      <path d={view.d([on(-w / 2 + 0.2, 4.4), on(w / 2 - 0.2, 4.4), ...plate(0, 0.2).slice(0, 7).reverse(), ...plate(0, 0.2).slice(21, 28).reverse()])} fill={MAT.fill} />
      <path d={view.d([on(-2.2, h / 2 - 1.6, 0.1), on(2.2, h / 2 - 1.6, 0.1)], true)} fill="none" {...line(1.4)} />
      {text("AUSWEIS", 6.6, 4.4, "#FFFFFF")}
      {/* briefcase instead of a portrait */}
      <path d={view.d([on(-6.4, -5.4, 0.1), on(0.4, -5.4, 0.1), on(0.4, 0.6, 0.1), on(-6.4, 0.6, 0.1)])} fill="#F2B33D" {...line(1)} />
      <path d={`${view.d([on(-4.5, 0.8, 0.1), on(-4.5, 2.4, 0.1), on(-1.5, 2.4, 0.1), on(-1.5, 0.8, 0.1)], true)} ${view.d([on(-6.2, -2, 0.1), on(0.2, -2, 0.1)], true)}`} fill="none" {...line(0.9)} />
      <path d={[[2.4, 1.4, 4.2], [2.4, -1, 3], [2.4, -3.4, 4.2], [-6.2, -8.4, 12.8]].map(([a, b, long]) => view.d([on(a, b, 0.1), on(a + long, b, 0.1)], true)).join(" ")} fill="none" {...line(1, "#A9B6C7")} />
    </>
  );
};

export const TurnstileObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: -11, pitch: 24, far: 620, look: [4, 0, 34], at: [98, 96], zoom: 1.5 });
  const [x0, x1, y0, y1] = [-43, 56, -58, 38];
  const ground = 189 - Math.max(view.p([x0, y0, -5])[1], view.p([x1, y0, -5])[1]);
  const [green, open, near] = [greenAt(t), openAt(t), cardAt(t)];
    const loop = 1 - 0.45 * near;
  const top = mixV(add(HOOK, [0, 0.4, 1.8]), add(READER, [14, -7, 8 + bandOf(loop)]), near);
  const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, near)));
  const normal = unit(mixV([-0.16, -0.98, 0], [-0.1, -0.96, -0.18], near));
  /* the band goes over the rod and stays behind its knob */
  const knob = <path d={view.d(ringOf(add(HOOK, [0, -2.8, 0.2]), view.ahead, 1.7, 32))} fill={STEEL.light} {...line(1.1)} />;
  const flash = flashAt(t);
  const lights = lightsAt(t);
  const run = runAt(t);
  const light = blend(green, "#7FC4F5", GREEN);
  const ring = (r: number) => view.d(ringOf(READER, [0, 0, 1], r, 40));
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, y0, -5]} to={[x1, y1, 0]} tones={FLOOR} outer={5} inner={1.7} />
      <path d={[-33, -8, 17].map((y) => view.d([[x0 + 3, y, 0], [x1 - 3, y, 0]], true)).concat([-30, 30].map((x) => view.d([[x, y0 + 3, 0], [x, y1 - 3, 0]], true))).join(" ")} fill="none" {...line(0.8, "#C6D0DC")} />
      {/* mat */}
      {[0, 0.5].map((z) => <path key={z} d={view.d([[-25, -54.5, z], [25, -54.5, z], [25, -36.5, z], [-25, -36.5, z]])} fill={z > 0 ? MAT.fill : INK} {...line(2.2)} />)}
      <path d={view.d([[-22.8, -52.6, 0.6], [22.8, -52.6, 0.6], [22.8, -38.7, 0.6], [-22.8, -38.7, 0.6]])} fill="none" {...line(0.8, "#8FB4F0")} />
      <g transform={view.lay([0, -45.5, 1], [1, 0, 0], [0, -1, 0])}><text textAnchor="middle" y={3.4} fontFamily={FONT} fontWeight="700" fontSize={10} fill="#FFFFFF">Willkommen</text></g>
      {/* lights in the floor: they run in the direction of walking */}
      {range(4).map((i) => { const y = -5 + i * 11; const bright = 0.35 + 0.65 * Math.max(0, Math.cos((run - i / 4) * 2 * Math.PI)) ** 2; return <path key={i} d={view.d([[-6, y, 0], [0, y + 6, 0], [6, y, 0]], true)} fill="none" {...line(2.4, blend(lights * bright, "#A6B2C2", GREEN))} />; })}

      <Housing view={view} left={PASSAGE} green={green} hasReader />
      <InnerSide view={view} />
      {/* reader: pad with a ring of light */}
      {([[5, "#8794A8"], [4.5, "#1C222C"], [3.7, light], [2.6, "#1C222C"], [1.2, light]] as [number, string][]).map(([r, colour]) => <path key={r} d={ring(r)} fill={colour} />)}
      <path d={ring(5 + 4.4 * flash)} fill="none" {...line(1.3, GREEN)} opacity={Math.sin(Math.PI * flash) * 0.9} />
      <Wing view={view} s={1} open={open} />
      <Wing view={view} s={-1} open={open} />
      <Housing view={view} left={-PASSAGE - HOUSING.wide} green={green} />

      {/* stand with a hook for the card */}
      <Turned3 view={view} foot={[HOOK[0], -26, 0]} shape={[[0, 5], [1.6, 5]]} tones={DARK} n={48} outer={2.8} inner={0.8} />
      <Turned3 view={view} foot={[HOOK[0], -26, 1.6]} shape={[[0, 1.5], [68, 1.5]]} tones={STEEL} n={32} outer={2.4} inner={0} />
      <Rod view={view} from={[HOOK[0], -26, 65]} to={add(HOOK, [0, -2.6, 0])} r={1} tones={STEEL} outer={2} inner={0} />
      {near >= 0.03 && knob}
      <Card view={view} top={[top[0], top[1] - arc * 7, top[2] + arc * 3]} normal={normal} sway={swayAt(t) - 13 * near} loop={loop} />
      {near < 0.03 && knob}
    </g>
  );
};
