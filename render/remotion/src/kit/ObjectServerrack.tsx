import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, type Tones, type V, type View, Wire, createView, range, ringOf, smooth } from "./officeSpace";
import { PULLED, fanAt, greenAt, latchAt, lightAt, moduleCrossAt, moduleLiftAt, moduleRiseAt, pullAt, waveAt } from "./serverrackMotion";

/**
 * Server cabinet: patch panel and switch with cables, three servers, storage, battery. One server comes out on its rails and gets a memory
 * module. Sources: briefs/serverrack.md. x to the right, y away from us (0 = front of the cabinet), z up from the floor; one unit is 7 high.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const CASE: Tones = { fill: "#59667C", shade: "#465165", light: "#8593AB" };
const PLATE: Tones = { fill: "#5C687C", shade: "#3C4656", light: "#8290A6" };
const METAL: Tones = { fill: "#C6CFDB", shade: "#8E9AAC", light: "#EFF3F8" };
const DARK: Tones = { fill: "#2C3441", shade: "#1D232D", light: "#4B576A" };
const BOARD: Tones = { fill: "#2F9E63", shade: "#1F7146", light: "#5FC78D" };
const FLOOR: Tones = { fill: "#B4C0CF", shade: "#8592A6", light: "#E1E7EF" };
const [GREEN, AMBER, BLUE] = ["#4FE08A", "#FFB02E", "#6CC8FF"];
const CABLES = ["#F2B33D", "#4C8DF0", "#E5555A", "#3FBF7A", "#F2B33D", "#4C8DF0", "#E5555A", "#3FBF7A"];
const TO = [0, 2, 1, 3, 4, 6, 5, 7]; // port of the switch for each cable; some of them cross
const [W, D, H] = [40, 54, 124];
const SLOT = { low: 55, high: 69 };
const IN = -0.2; // front of a plate
const PULLED_FRONT = IN - PULLED;
const TRAY: V = [46.4, -32, 3]; // where the module waits

/** Everything flat on a plate: `d` of a rectangle on the front, y = its place. */
const face = (view: View, y: number, x0: number, x1: number, z0: number, z1: number) => view.d([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
const dot = (view: View, x: number, y: number, z: number, r: number) => view.d(ringOf([x, y, z], [0, 1, 0], r, 20));

/** Front of a server, two units high: four disks in their frames, handles, status light. */
const ServerFront = ({ view, y, z, t, first, status }: { view: View; y: number; z: number; t: number; first: number; status: string }) => (
  <>
    <path d={face(view, y, -35.4, 35.4, z, z + 14)} fill={PLATE.fill} {...line(1.8)} />
    {range(4).map((i) => {
      const x = -29.4 + i * 13.4;
      return (
        <g key={i}>
          <path d={face(view, y - 0.05, x, x + 11.8, z + 2.7, z + 11.3)} fill={DARK.fill} {...line(0.9)} />
          <path d={[4.8, 6.8, 8.8].map((up) => view.d([[x + 3.6, y - 0.1, z + up], [x + 10, y - 0.1, z + up]], true)).join(" ")} fill="none" {...line(0.9, DARK.light)} />
          <path d={dot(view, x + 1.9, y - 0.1, z + 9.4, 0.75)} fill={blend(lightAt(t, first + i), "#2B6E4A", GREEN)} />
          <path d={dot(view, x + 1.9, y - 0.1, z + 4.8, 0.75)} fill={blend(lightAt(t, first + i + 5), "#2C5877", BLUE)} />
        </g>
      );
    })}
    <path d={dot(view, 28.6, y - 0.1, z + 7, 2)} fill={status} {...line(1)} />
    <path d={[-32.6, 32.8].map((x) => view.d([[x, y - 0.1, z + 3.4], [x, y - 0.1, z + 10.6]], true)).join(" ")} fill="none" {...line(3)} />
    <path d={[-32.6, 32.8].map((x) => view.d([[x, y - 0.1, z + 3.4], [x, y - 0.1, z + 10.6]], true)).join(" ")} fill="none" {...line(1.5, METAL.fill)} />
  </>
);

/** Memory module over its slot: `x`, front end `y`, foot `z`; `long` = how much of it is out of the cabinet. */
const Module = ({ view, x, y, z, long = 16 }: { view: View; x: number; y: number; z: number; long?: number }) => {
  if (long < 0.5) return null;
  const on = (a: number, b: number, c: number): V => [x + a, y + b, z + c];
  const side = (b0: number, b1: number, c0: number, c1: number) => view.d([on(0.75, b0, c0), on(0.75, b1, c0), on(0.75, b1, c1), on(0.75, b0, c1)]);
  return (
    <>
      <Cuboid view={view} at={(a, b, c) => on(a - 0.7, b, c)} size={[1.4, long, 8]} tones={BOARD} outer={1.6} inner={0} />
      <path d={range(4).map((i) => side(Math.min(long, 1 + i * 3.7), Math.min(long, 3.8 + i * 3.7), 3.2, 6.8)).join(" ")} fill="#232A35" />
      <path d={side(Math.min(0.6, long), Math.min(long, 15.4), 0.4, 1.7)} fill="#F2C75A" />
    </>
  );
};

export const ServerrackObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 34, pitch: 21, far: 700, look: [0, 8, 60], at: [99, 99], zoom: 1.08 });
  const [x0, x1, y0, y1] = [-54, 56, -42, 64];
  const ground = 189 - view.p([x1, y0, -6])[1];
  const pull = pullAt(t);
  const front = IN - pull;
  const status = blend(greenAt(t), AMBER, GREEN);
  const fan = fanAt(t);
  const plate = (z: number, units: number, tones: Tones = PLATE) => <path d={face(view, IN, -35.4, 35.4, z, z + units * 7)} fill={tones.fill} {...line(1.8)} />;
  const port = (i: number) => -27 + i * 6.6;

  /* inside of the server that is pulled out; places measured from its front */
  const at = (x: number, back: number, z: number): V => [x, front + back, SLOT.low + z];
  const end = pull; // it goes on inside the cabinet
  const isOpen = pull > 0.05;
  const seen = (from: number, long: number) => Math.min(long, end - from);
  const bank = (x: number, n = 3) => range(n).map((i) => x + i * 3.6);
  const missing = bank(17.4)[1];
  const latch = (1 - latchAt(t)) * 1.6;
  const stay = moduleLiftAt(t);
  const over: V = [missing, PULLED_FRONT + 23, SLOT.low + 2.6 + stay];
  const cross = moduleCrossAt(t);
  const place: V = [TRAY[0] + (over[0] - TRAY[0]) * cross, TRAY[1] + (over[1] - TRAY[1]) * cross, TRAY[2] + (over[2] - TRAY[2]) * moduleRiseAt(t)];
  const inside = (x: number, back: number, z: number, size: V, tones: Tones, outer = 1.6, inner = 0.6) => {
    const long = seen(back, size[1]);
    return long > 0.5 && <Cuboid view={view} at={(a, b, c) => at(x + a, back + b, z + c)} size={[size[0], long, size[2]]} tones={tones} outer={outer} inner={inner} />;
  };
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, y0, -6]} to={[x1, y1, 0]} tones={FLOOR} outer={5} inner={1.7} />
      <path d={[-26, 20].map((y) => view.d([[x0 + 3, y, 0], [x1 - 3, y, 0]], true)).concat([-18, 18].map((x) => view.d([[x, y0 + 3, 0], [x, y1 - 3, 0]], true))).join(" ")} fill="none" {...line(0.9, "#BFCAD8")} />
      <Cast view={view} points={[[-W, 0, 0], [W, 0, 0], [W, D, 0], [-W, D, 0], [W, D, 24], [W, 0, 24]]} opacity={0.2} />

      {/* cabinet: body, opening */}
      <Box view={view} from={[-W, 0, 0]} to={[W, D, H]} tones={CASE} outer={4.8} inner={1.6} />
      <path d={range(6).map((i) => view.d([[W + 0.1, 12 + i * 6, 100], [W + 0.1, 12 + i * 6, 114]], true)).join(" ")} fill="none" {...line(1.6, "#252C38")} />
      <path d={view.d([[W + 0.1, 6, 10], [W + 0.1, D - 6, 10], [W + 0.1, D - 6, 92], [W + 0.1, 6, 92]])} fill="none" {...line(1.1, "#252C38")} />
      <path d={view.d([[W + 0.1, 10, 46], [W + 0.1, 10, 58]], true)} fill="none" {...line(5)} />
      <path d={view.d([[W + 0.1, 10, 46], [W + 0.1, 10, 58]], true)} fill="none" {...line(2.8, METAL.fill)} />
      <path d={view.d(ringOf([W + 0.15, 10, 47], [1, 0, 0], 1.1, 20))} fill={INK} />
      <path d={face(view, -0.05, -35.4, 35.4, 13, 118)} fill="#171C24" {...line(1.6)} />
      <path d={range(15).map((i) => [-38, 38].map((x) => face(view, -0.05, x - 0.7, x + 0.7, 15.6 + i * 7, 17.2 + i * 7)).join(" ")).join(" ")} fill="#1D232D" />
      <path d={view.d([[-W + 2, -0.05, 6.4], [W - 2, -0.05, 6.4]], true)} fill="none" {...line(1.3, "#252C38")} />
      {/* fan in the roof */}
      <path d={view.d(ringOf([0, 27, H + 0.1], [0, 0, 1], 18, 60))} fill="#1D232D" {...line(1.6)} />
      <path d={range(6).map((i) => {
        const q = fan + (i / 6) * 2 * Math.PI;
        const spot = (r: number, more: number): V => [Math.cos(q + more) * r, 27 + Math.sin(q + more) * r, H + 0.1];
        return view.d([spot(4, 0), ...range(5).map((k) => spot(5 + k * 2.6, k * 0.09)), ...range(5).map((k) => spot(15.4 - k * 2.6, 0.36 + (4 - k) * 0.09 + 0.12))]);
      }).join(" ")} fill="#8592A8" />
      <path d={view.d(ringOf([0, 27, H + 0.1], [0, 0, 1], 4.4, 32))} fill={METAL.fill} {...line(1.1)} />

      {/* battery */}
      {plate(13, 3)}
      <path d={face(view, IN - 0.05, -12, 12, 18, 29)} fill="#12324A" {...line(1.2)} />
      <path d={face(view, IN - 0.1, -8, 6, 20.4, 26.6)} fill="none" {...line(1.1, "#BFE7FF")} />
      <path d={face(view, IN - 0.1, 6.8, 8.2, 22.2, 24.8)} fill="#BFE7FF" />
      <path d={range(3).map((i) => face(view, IN - 0.1, -6.6 + i * 4.2, -3.4 + i * 4.2, 21.7, 25.3)).join(" ")} fill={GREEN} />
      <path d={[-1, 1].flatMap((s) => range(4).map((i) => view.d([[s * (17 + i * 4), IN - 0.1, 18], [s * (17 + i * 4), IN - 0.1, 29]], true))).join(" ")} fill="none" {...line(1.5, PLATE.shade)} />
      {/* storage: twelve narrow disks */}
      {plate(34, 3)}
      {range(10).map((i) => {
        const x = -32 + i * 6.45;
        return (
          <g key={i}>
            <path d={face(view, IN - 0.05, x, x + 4.9, 37, 52)} fill={DARK.fill} {...line(0.8)} />
            <path d={view.d([[x + 2.45, IN - 0.1, 39], [x + 2.45, IN - 0.1, 46.4]], true)} fill="none" {...line(1.3, DARK.light)} />
            <path d={dot(view, x + 2.45, IN - 0.1, 49.8, 0.8)} fill={blend(waveAt(t, i), "#2B6E4A", GREEN)} />
          </g>
        );
      })}
      <ServerFront view={view} y={IN} z={69} t={t} first={3} status={GREEN} />
      <ServerFront view={view} y={IN} z={83} t={t} first={11} status={GREEN} />
      {/* blank plate with holes, switch, patch panel */}
      {plate(97, 1)}
      <path d={range(17).map((i) => view.d([[-29 + i * 3.6, IN - 0.1, 99.2], [-29 + i * 3.6, IN - 0.1, 101.8]], true)).join(" ")} fill="none" {...line(1.3, "#252C38")} />
      {plate(104, 1)}
      {plate(111, 1, METAL)}
      {[106, 113].flatMap((z) => range(8).map((i) => { const x = port(i) + (z < 110 ? 3.3 : 0); return <path key={`${z} ${i}`} d={face(view, IN - 0.05, x - 1.9, x + 1.9, z - 0.4, z + 3)} fill="#1D232D" />; }))}
      {range(3).map((i) => <path key={i} d={dot(view, 27.6 + i * 2.6, IN - 0.1, 114.5, 0.8)} fill={blend(lightAt(t, 44 + i), "#2B6E4A", GREEN)} />)}
      <path d={dot(view, 30, IN - 0.1, 107.5, 1.2)} fill={GREEN} />
      {CABLES.map((colour, i) => {
        const [from, to] = [port(i), port(TO[i]) + 3.3];
        const low = 103 - ((i * 5) % 4) * 1.2;
        const tones = { fill: colour, shade: colour, light: colour };
        return <Wire key={i} view={view} points={smooth([[from, IN, 113.6], [from, IN - 3.4, 112.4], [from, IN - 4.4, low + 3.6], [from + (to - from) * 0.22, IN - 5, low + 0.5], [(from + to) / 2, IN - 5, low], [to - (to - from) * 0.22, IN - 5, low + 0.5], [to, IN - 4.4, low + 2.6], [to, IN - 1, 106.8]], 7)} r={0.6} tones={tones} outer={0.8} />;
      })}
      {CABLES.map((colour, i) => [[port(i), 113.4], [port(TO[i]) + 3.3, 106.2]].map(([x, z]) => <path key={`${i} ${z}`} d={face(view, IN - 0.4, x - 1.3, x + 1.3, z - 0.2, z + 2.4)} fill={colour} {...line(0.8)} />))}

      {/* server on its rails */}
      {isOpen && (
        <>
          {end > 9 && <Box view={view} from={[-36, front + 8, SLOT.low + 4]} to={[-34.8, IN, SLOT.low + 8]} tones={METAL} outer={1.6} inner={0} />}
          {end > 9.4 && <path d={view.d([at(-34, 9, 1.2), at(34, 9, 1.2), at(34, end, 1.2), at(-34, end, 1.2)])} fill={BOARD.shade} {...line(2.4)} />}
          {inside(-34.6, 9, 0.6, [1.2, PULLED, 13], METAL, 2.2, 0)}
          {/* from the back to the front: memory banks and coolers, then the fans */}
          {[bank(-32, 4), bank(-6.4)].map((all) => all.map((m) => <Module key={m} view={view} x={m} y={front + 23} z={SLOT.low + 2.6} long={seen(23, 16)} />))}
          {[-19, 3.6].map((x) => (
            <g key={x}>
              {inside(x, 24, 1.4, [11, 13, 9], METAL, 1.7, 0.7)}
              {seen(25, 11) > 0.5 && <path d={range(4).map((i) => view.d([at(x + 2.2 + i * 2.2, 25, 10.45), at(x + 2.2 + i * 2.2, 25 + seen(25, 11), 10.45)], true)).join(" ")} fill="none" {...line(0.8, METAL.shade)} />}
            </g>
          ))}
          {seen(23, 16) > 0.5 && bank(17.4).map((m) => (
            <g key={m}>
              {m !== missing && <Module view={view} x={m} y={front + 23} z={SLOT.low + 2.6} long={seen(23, 16)} />}
              {m === missing && (
                <>
                  <path d={view.d([at(m - 0.9, 22.4, 2.6), at(m + 0.9, 22.4, 2.6), at(m + 0.9, 22.4 + seen(22.4, 17.2), 2.6), at(m - 0.9, 22.4 + seen(22.4, 17.2), 2.6)])} fill="#F7E3A1" {...line(0.8)} />
                  {stay < 9 && <Module view={view} x={m} y={front + 23} z={SLOT.low + 2.6 + stay} long={seen(23, 16)} />}
                  <path d={view.d([at(m, 39.6, 3), at(m, 39.6 + latch, 8.6)], true)} fill="none" {...line(1.5, "#FFFFFF")} opacity={Math.max(0, Math.min(1, (end - 37) / 4))} />
                  <path d={view.d([at(m, 22.4, 3), at(m, 22.4 - latch, 8.6)], true)} fill="none" {...line(1.5, "#FFFFFF")} opacity={Math.max(0, Math.min(1, (end - 37) / 4))} />
                </>
              )}
            </g>
          ))}
          {range(5).map((i) => (
            <g key={i}>
              {inside(-33 + i * 13.3, 12, 1.4, [12.4, 7, 11], DARK, 1.7, 0.6)}
              {seen(12, 7) >= 4 && <path d={view.d([at(-29.6 + i * 13.3, 15.5, 12.45), at(-24 + i * 13.3, 15.5, 12.45)], true)} fill="none" {...line(1.4, "#E5555A")} />}
            </g>
          ))}
          {inside(33.6, 9, 0.6, [1.2, PULLED, 13], METAL, 2.2, 0)}
          {end > 9 && <Box view={view} from={[34.8, front + 8, SLOT.low + 4]} to={[36, IN, SLOT.low + 8]} tones={METAL} outer={1.8} inner={0} />}
          <Box view={view} from={at(-35.4, 0.1, 0)} to={at(35.4, Math.min(9.4, end), 14)} tones={PLATE} outer={2.4} inner={0.8} />
        </>
      )}
      <ServerFront view={view} y={front} z={SLOT.low} t={t} first={19} status={status} />
      {/* tray for the spare part */}
      <Cast view={view} points={[[41, -34, 0], [52, -34, 0], [52, -14, 0], [41, -14, 0], [52, -34, 3], [52, -14, 3]]} />
      <Box view={view} from={[41, -34, 0]} to={[52, -14, 3]} tones={{ fill: "#4C8DF0", shade: "#2F62B5", light: "#8DB8F8" }} outer={2} inner={0.9} />
      <path d={view.d([[45.2, -32.4, 3.02], [47.6, -32.4, 3.02], [47.6, -15.6, 3.02], [45.2, -15.6, 3.02]])} fill="#1F447F" />
      {stay >= 9 && <Module view={view} x={place[0]} y={place[1]} z={place[2]} />}
    </g>
  );
};
