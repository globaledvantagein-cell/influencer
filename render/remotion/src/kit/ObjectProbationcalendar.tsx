import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { Box, Cast, type Pt, Rod, Sheet3, type Tones, Turned3, type V, createView, range, ringOf } from "./officeSpace";
import { Label, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { MONTHS, leafAt, sheetAt, swayAt, tickAt } from "./probationcalendarMotion";

/**
 * Probation (Probezeit): a tear-off calendar of six months; sheet after sheet falls, under the last one is a tick.
 * Sources: briefs/probationcalendar.md. x to the right, y away from us, z up from the floor.
 */
const WALL: Tones = { fill: "#CFE0F2", shade: "#93AECB", light: "#EAF3FC" };
const BOARD: Tones = { fill: "#2F4C7C", shade: "#1D3155", light: "#5B7CB3" };
const PAPER: Tones = { fill: "#FFFFFF", shade: "#C6CFDC", light: "#FFFFFF" };
const METAL: Tones = { fill: "#C4CDD9", shade: "#7F8CA0", light: "#F2F5F9" };
const POT: Tones = { fill: "#E9854F", shade: "#AD5627", light: "#FFB68C" };
const FLOOR: Tones = { fill: "#DDBE95", shade: "#A9855A", light: "#EFD9B8" };
const BASE: Tones = { fill: "#FFFFFF", shade: "#C3CDDA", light: "#FFFFFF" };
const [RED, GREEN] = ["#E8573F", "#2EB868"];
const [WIDE, HIGH] = [52, 54];
const BLOCK = { x: -39, top: 95, y: 24 }; // left edge, upper edge, front of the backing board
const THICK = 1.05; // of the pack for each month
const STEPS = 18;

export const ProbationcalendarObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 21, far: 900, look: [0, 0, 54], at: [99, 100], zoom: 1.08 });
  const wall = createPlane(view, [0, 27.95, 0], [1, 0, 0], [0, 0, 1]);
  const board = createPlane(view, [0, BLOCK.y - 0.05, 0], [1, 0, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const done = tickAt(t);
  const sheets = range(MONTHS).map((k) => sheetAt(t, k));
  const left = sheets.filter((q) => !q.isMoving).length; // sheets that still hang flat
  const front = (n: number) => BLOCK.y - 1 - n * THICK; // y of the front when `n` sheets hang there

  /** Sheet `k` as a surface: (0, 0) its upper left corner, (1, 1) the lower right one. */
  const surface = (k: number) => {
    const { curl, fall, swing } = sheets[k];
    const [lie, yaw] = [0.3 + k * 0.28, fall * ([0.05, -0.09, 0.12, -0.04, 0.08, -0.06][k])];
    const angle = (v: number) => (Math.PI / 2) * fall + curl * 1.35 * v ** 1.4 + swing * 0.42;
    const way: Pt[] = [[0, 0]]; // (towards us, down) for every step
    range(STEPS).forEach((i) => { const q = angle((i + 0.5) / STEPS); way.push([way[i][0] + (Math.sin(q) * HIGH) / STEPS, way[i][1] + (Math.cos(q) * HIGH) / STEPS]); });
    const deepest = Math.max(...way.map((q) => q[1]));
    const [px, py, pz] = [BLOCK.x + WIDE / 2 + swing * 5 + fall * [2, -2, 4, 0, 3, 1][k], front(MONTHS - k) + (17 - front(MONTHS - k)) * fall - 9 * Math.sin(Math.PI * fall), BLOCK.top * (1 - fall) + (lie + deepest) * fall];
    const at = (u: number, v: number): V => {
      const i = Math.min(STEPS - 1, Math.floor(v * STEPS));
      const rest = v * STEPS - i;
      const [out, down] = [way[i][0] + (way[i + 1][0] - way[i][0]) * rest, way[i][1] + (way[i + 1][1] - way[i][1]) * rest];
      const [x, y] = [(u - 0.5) * WIDE, HIGH / 2 - out];
      return [px + x * Math.cos(yaw) - y * Math.sin(yaw), py - HIGH / 2 + x * Math.sin(yaw) + y * Math.cos(yaw), pz - down];
    };
    /** Flat picture of the place round `v`: x across from the middle, y upwards. */
    const plane = (v: number) => { const q = angle(v); return createPlane(view, at(0.5, v), [Math.cos(yaw), Math.sin(yaw), 0], [-Math.sin(yaw) * Math.sin(q), Math.cos(yaw) * Math.sin(q), Math.cos(q)]); };
    return { at, plane };
  };
  const print = (k: number) => {
    const { at, plane } = surface(k);
    const strip = (v0: number, v1: number, u0 = 0.03, u1 = 0.97) => view.d([...range(6).map((i) => at(u0, v0 + ((v1 - v0) * i) / 5)), ...range(6).map((i) => at(u1, v1 - ((v1 - v0) * i) / 5))]);
    return (
      <>
        <path d={strip(0.09, 0.27)} fill={RED} />
        <Label on={plane(0.18)} x={0} y={0} size={7.4} fill="#FFFFFF" weight={800} spacing={0.8}>MONAT</Label>
        <Label on={plane(0.53)} x={0} y={0} size={27} fill={INK} weight={800}>{String(k + 1)}</Label>
        {range(MONTHS).map((i) => <path key={i} d={view.d(range(24).map((s) => { const q = (s / 24) * 2 * Math.PI; return at(0.5 + (i - 2.5) * 0.13 + (Math.cos(q) * 2.2) / WIDE, 0.87 + (Math.sin(q) * 2.2) / HIGH); }))} fill={i <= k ? RED : "#E6EBF2"} {...line(0.9)} />)}
      </>
    );
  };
  const sheet = (k: number) => <g key={k}><Sheet3 view={view} at={surface(k).at} n={STEPS} front="#FFFFFF" back="#FFFFFF" shade={0.16 * Math.max(sheets[k].curl, sheets[k].fall)} outer={2.8} />{print(k)}</g>;
  /** A sheet stays behind the metal strip until its upper edge has slid out below it. */
  const isOut = (k: number) => sheets[k].isMoving && surface(k).at(0.5, 0)[2] < BLOCK.top - 6;
  const card = createPlane(view, [BLOCK.x + WIDE / 2, front(0) - 0.05, BLOCK.top - HIGH / 2], [1, 0, 0], [0, 0, 1]);

  /* badge on its hook */
  const sway = swayAt(t);
  const hung = (x: number, down: number): V => [40 + x * Math.cos(sway) + down * Math.sin(sway), 26.4, 99 - down * Math.cos(sway) + x * Math.sin(sway)];
  const badge = (points: Pt[], isOpen = false) => view.d(points.map(([x, down]) => hung(x, down)), isOpen);

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -46, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 62]} y={[-46, 36]} tones={FLOOR} />
      <path d={floor.lines([...[-30, -14, 2, 18].map((y): [number, number, number, number] => [-59, y, 59, y]), ...[[-30, -43, -30], [22, -43, -30], [-8, -30, -14], [46, -30, -14], [-44, -14, 2], [30, -14, 2], [-20, 2, 18], [50, 2, 18]].map(([x, a, b]): [number, number, number, number] => [x, a, x, b])])} fill="none" {...line(0.8, "#C09A6C")} />
      <Cast view={view} points={[[-57, 28, 0], [57, 28, 0], [57, 32, 0], [-57, 32, 0]]} opacity={0.16} />
      <Box view={view} from={[-57, 28, 0]} to={[57, 32, 116]} tones={WALL} outer={4.4} inner={1.5} />
      <Box view={view} from={[-57, 26.4, 0]} to={[57, 28, 7]} tones={BASE} outer={2.4} inner={1} />

      {/* backing board with the pack */}
      <path d={wall.rect(BLOCK.x - 2, 32, BLOCK.x + WIDE + 7.6, 107)} fill={INK} opacity={0.16} />
      <Box view={view} from={[BLOCK.x - 4, BLOCK.y, 36]} to={[BLOCK.x + WIDE + 4, 28, 111]} tones={BOARD} faces={{ c1: INK, a1: INK }} outer={3.4} inner={1.3} />
      <Label on={board} x={BLOCK.x + WIDE / 2} y={103.4} size={9} fill="#FFFFFF" weight={800} spacing={0.8}>PROBEZEIT</Label>
      <Box view={view} from={[BLOCK.x, front(left), BLOCK.top - HIGH]} to={[BLOCK.x + WIDE, BLOCK.y, BLOCK.top]} tones={PAPER} faces={{ b0: left ? "#FFFFFF" : "#E4F8EB" }} outer={2.8} inner={1} />
      {left > 0 && print(MONTHS - left)}
      {left === 0 && (
        <>
          <path d={card.rect(-WIDE / 2 + 1.6, 8.6, WIDE / 2 - 1.6, HIGH / 2 - 6.4)} fill={GREEN} />
          <Label on={card} x={0} y={13.8} size={7.2} fill="#FFFFFF" weight={800} spacing={0.4}>GESCHAFFT</Label>
          <path d={card.circle(0, -9, 14.4, 0, 60)} fill="#FFFFFF" {...line(1.3, GREEN)} />
          {done > 0.02 && <path d={card.path(TICK.map(([a, b]): Pt => [a * 15 * done, -9.6 + b * 15 * done]), true)} fill="none" {...line(5.4 * done, GREEN)} />}
        </>
      )}
      {range(MONTHS).reverse().map((k) => sheets[k].isMoving && !isOut(k) && sheet(k))}
      {/* metal strip that holds the pack */}
      <Box view={view} from={[BLOCK.x - 1.4, front(MONTHS) - 1, BLOCK.top - 3]} to={[BLOCK.x + WIDE + 1.4, BLOCK.y, BLOCK.top + 1.6]} tones={METAL} outer={2.6} inner={1} />
      {[0.14, 0.86].map((u) => <path key={u} d={createPlane(view, [0, front(MONTHS) - 1.05, 0], [1, 0, 0], [0, 0, 1]).circle(BLOCK.x + WIDE * u, BLOCK.top - 0.7, 1.1, 0, 20)} fill={METAL.shade} {...line(0.7)} />)}

      {/* badge of the new job */}
      <path d={badge([[0, 0], [-5.4, 26], [0, 31], [5.4, 26]])} fill="none" {...line(3.4)} />
      <path d={badge([[0, 0], [-5.4, 26], [0, 31], [5.4, 26]])} fill="none" {...line(1.7, RED)} />
      <path d={badge([[-1.6, 30], [1.6, 30], [1.6, 35], [-1.6, 35]])} fill={METAL.fill} {...line(1.2)} />
      <path d={badge([[-8, 35], [8, 35], [8, 57], [-8, 57]])} fill="#FFFFFF" {...line(2.4)} />
      <path d={badge([[-7.2, 35.8], [7.2, 35.8], [7.2, 41], [-7.2, 41]])} fill="#4C8DEB" />
      <path d={`${badge([[-4.6, 46], [4.6, 46]], true)} ${badge([[-4.6, 49.6], [2.4, 49.6]], true)} ${badge([[-4.6, 53.2], [3.6, 53.2]], true)}`} fill="none" {...line(1.3, "#9FB0C6")} />
      <Rod view={view} from={[40, 28, 99.4]} to={[40, 24.6, 99.4]} r={1.5} tones={METAL} outer={2.2} inner={0.7} />

      {/* plant */}
      <Cast view={view} points={ringOf([42, 10, 0], [0, 0, 1], 8, 28)} opacity={0.2} />
      {[[-11, 26, 2], [10, 27, 3], [-6, 34, 0], [7, 35, 1], [0, 39, 2]].map(([dx, high, dy], i) => {
        const [[x0, y0], [x1, y1]] = [view.p([41, 10, 13]), view.p([41 + dx + leafAt(t, i), 10 + dy, high])];
        const [nx, ny] = [(y1 - y0) * 0.24, (x0 - x1) * 0.24];
        const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
        const at = (p: number) => `${(x0 + (x1 - x0) * p).toFixed(2)} ${(y0 + (y1 - y0) * p).toFixed(2)}`;
        return (
          <g key={i}>
            <path d={`M${at(0)} Q${(mx + nx).toFixed(2)} ${(my + ny).toFixed(2)} ${at(1)} Q${(mx - nx).toFixed(2)} ${(my - ny).toFixed(2)} ${at(0)} Z`} fill={i % 2 ? "#3F9B57" : "#5DB970"} {...line(1.8)} />
            <path d={`M${at(0.25)} L${at(0.78)}`} fill="none" {...line(0.8, "#24693A")} />
          </g>
        );
      })}
      <Turned3 view={view} foot={[41, 10, 0]} shape={[[0, 5.4], [14, 8]]} tones={POT} caps={{ to: "#6B4A30" }} outer={2.8} inner={1} n={60} />

      {/* sheets on their way and on the floor */}
      {sheets.map((q, k) => q.fall > 0 && (
        <g key={k}>
          <Cast view={view} floor={0.1} points={[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]): V => { const [x, y] = surface(k).at(u, v); return [x, y, 0.1]; })} opacity={0.14 * q.fall} />
          {isOut(k) && sheet(k)}
        </g>
      ))}
    </g>
  );
};
