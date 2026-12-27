import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, createView, mixV, range, roundedRect } from "./officeSpace";
import { Label, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { LINES, clockAt, lineAt, paperAt, penAt, secondAt, tickAt } from "./examhallMotion";

/**
 * Exam hall: single desks in rows, papers come down on them, a pen writes, the clock goes round.
 * Sources: briefs/examhall.md. x to the right, y away from us, z up from the floor. The chairs stand behind the desks and look at us.
 */
const WALL: Tones = { fill: "#DCE6F1", shade: "#9DB0C6", light: "#F1F6FB" };
const TOP: Tones = { fill: "#D9974F", shade: "#99602A", light: "#F2BD80" };
const LEGS: Tones = { fill: "#AEB9C8", shade: "#74839A", light: "#DFE6EE" };
const SEAT: Tones = { fill: "#2F8F72", shade: "#1D5F4B", light: "#5FBD9F" };
const PEN: Tones = { fill: "#2F6FD6", shade: "#1D4893", light: "#7FAAF2" };
const FLOOR: Tones = { fill: "#C9B79A", shade: "#8F7D60", light: "#E2D5BE" };
const WOOD: Tones = { fill: "#8A5630", shade: "#5D371B", light: "#B47B4E" };
const [RED, GREEN, GREY] = ["#E8573F", "#2EB868", "#A7B5C8"];
const [WIDE, DEEP, HIGH] = [27, 19, 24];
const COLUMNS = [-51.5, -13.5, 24.5]; // left edges of the desks
const ROWS = [3, -40]; // front edges, the far row first
const PAPER = { x: 6, y: 3.2, wide: 13.6, deep: 14 };
const HERO = 4; // the desk with the pen that writes
const CLOCK = { x: 34, z: 74, r: 15 };

export const ExamhallObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 22, pitch: 31, far: 900, look: [0, 0, 36], at: [99, 104], zoom: 1.12 });
  const wall = createPlane(view, [0, 42.95, 0], [1, 0, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const done = tickAt(t);
  const gone = clockAt(t);
  const hand = (turn: number, long: number, width: number, colour: string) => { const q = Math.PI / 2 - turn * 2 * Math.PI; return <path d={wall.lines([[CLOCK.x, CLOCK.z, CLOCK.x + Math.cos(q) * long, CLOCK.z + Math.sin(q) * long]])} fill="none" {...line(width, colour)} />; };

  const leg = (x: number, y: number) => <Box key={`${x} ${y}`} view={view} from={[x, y, 0]} to={[x + 1.8, y + 1.8, HIGH - 1]} tones={LEGS} faces={{ a1: INK }} outer={2.2} inner={0.7} />;
  const chair = (x: number, y: number) => {
    const [x0, y0] = [x + 6, y + DEEP - 1];
    const back = [0, 1.8].map((d) => roundedRect(15, 11, 2.6, 8).map(([a, b]): V => [x0 + a, y0 + 13.6 + d + (b / 11) * 1.4, 24 + b]));
    return (
      <>
        <Cast view={view} points={[[x0, y0, 0], [x0 + 15, y0, 0], [x0 + 15, y0 + 14, 0], [x0, y0 + 14, 0]]} opacity={0.16} />
        {[0.6, 12.6].map((a) => <Box key={a} view={view} from={[x0 + a, y0 + 13, 0]} to={[x0 + a + 1.8, y0 + 14.6, 27]} tones={LEGS} faces={{ a1: INK }} outer={2} inner={0.6} />)}
        <Loft view={view} rings={[back[1], back[0]]} tones={SEAT} caps={{ to: SEAT.fill }} outer={2.6} inner={1} crease={50} />
        <Box view={view} from={[x0, y0, 14]} to={[x0 + 15, y0 + 13, 16.4]} tones={SEAT} outer={2.6} inner={1} />
        {[0.6, 12.6].map((a) => <Box key={a} view={view} from={[x0 + a, y0 + 0.6, 0]} to={[x0 + a + 1.8, y0 + 2.4, 14]} tones={LEGS} faces={{ a1: INK }} outer={2} inner={0.6} />)}
      </>
    );
  };
  const pen = (tip: V, end: V) => (
    <>
      <Rod view={view} from={mixV(tip, end, 0.16)} to={end} r={0.95} tones={PEN} outer={2} inner={0} />
      <Turned3 view={view} foot={mixV(tip, end, 0.17)} axis={[tip[0] - end[0], tip[1] - end[1], tip[2] - end[2]]} shape={[[0, 0.95], [Math.hypot(tip[0] - end[0], tip[1] - end[1], tip[2] - end[2]) * 0.17, 0.12]]} tones={{ fill: "#F3D6A8", shade: "#C79F66", light: "#FFF0D6" }} outer={1.6} inner={0} n={20} />
    </>
  );
  const desk = (i: number) => {
    const [x, y] = [COLUMNS[i % 3], ROWS[Math.floor(i / 3)]];
    const down = paperAt(t, i);
    const z = HIGH + 0.1 + 26 * (1 - down);
    const sheet = createPlane(view, [x + PAPER.x, y + PAPER.y, z], [1, 0, 0], [0, 1, 0]);
    const isHero = i === HERO;
    const big = Math.min(1, down * 4) ** 0.5; // the paper grows in the air, then comes down
    const [cx, cy] = view.p(sheet.at(PAPER.wide / 2, PAPER.deep / 2));
    const lineY = (k: number) => PAPER.deep - 5.2 - k * 2.2;
    const { up, row, along, shake } = penAt(t);
    const ends = (k: number) => 10.6 - (k % 2) * 1.6;
    const tipAt: V = [x + PAPER.x + 1.8 + (ends(Math.round(row)) - 1.8) * along, y + PAPER.y + lineY(row) + 0.3 * shake, HIGH + 0.4];
    const [layTip, layEnd]: [V, V] = [[x + 22, y + 4, HIGH + 1.1], [x + 23.4, y + 15.4, HIGH + 1.1]];
    return (
      <g key={i}>
        {chair(x, y)}
        <Cast view={view} points={[[x, y, 0], [x + WIDE, y, 0], [x + WIDE, y + DEEP, 0], [x, y + DEEP, 0]]} opacity={0.18} />
        {[[x + 1, y + DEEP - 3], [x + WIDE - 2.8, y + DEEP - 3], [x + 1, y + 1.2], [x + WIDE - 2.8, y + 1.2]].map(([a, b]) => leg(a, b))}
        <Box view={view} from={[x, y, HIGH - 2.4]} to={[x + WIDE, y + DEEP, HIGH]} tones={TOP} outer={3} inner={1.1} />
        {!isHero && pen(layTip, layEnd)}
        {down > 0.01 && (
          <>
            <path d={createPlane(view, [x + PAPER.x, y + PAPER.y, HIGH + 0.05], [1, 0, 0], [0, 1, 0]).rect(0.6, -0.5, PAPER.wide + 0.8, PAPER.deep - 0.4)} fill={INK} opacity={0.18 * down} />
            <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${big.toFixed(3)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`}>
            <path d={sheet.rect(0, 0, PAPER.wide, PAPER.deep)} fill="#FFFFFF" {...line(1.8)} />
            <path d={sheet.rect(0.8, PAPER.deep - 3.2, PAPER.wide - 0.8, PAPER.deep - 0.8)} fill={RED} />
            {range(LINES).map((k) => (
              <g key={k}>
                <path d={sheet.lines([[1.6, lineY(k), isHero ? 11.6 : ends(k), lineY(k)]])} fill="none" {...line(0.8, isHero ? "#D5DEE9" : GREY)} />
                {isHero && lineAt(t, k) > 0.01 && <path d={sheet.lines([[1.8, lineY(k), 1.8 + (ends(k) - 1.8) * lineAt(t, k), lineY(k)]])} fill="none" {...line(1.3, "#2F6FD6")} />}
              </g>
            ))}
            </g>
          </>
        )}
        {isHero && pen(mixV(tipAt, layTip, up), mixV([tipAt[0] + 6.4, tipAt[1] - 1.4, tipAt[2] + 10], layEnd, up))}
      </g>
    );
  };
  const [bx, by] = view.p([COLUMNS[1] + PAPER.x + PAPER.wide + 5.5, ROWS[1] + PAPER.y + PAPER.deep, HIGH + 11.5]);
  const r = 6.6 * done;

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -48, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 62]} y={[-48, 53]} tones={FLOOR} />
      <path d={floor.lines([...[-24, 0, 24].map((y): [number, number, number, number] => [-59, y, 59, y]), ...[-31, 0, 31].map((x): [number, number, number, number] => [x, -45, x, 42])])} fill="none" {...line(0.8, "#AE9B7B")} />
      <Box view={view} from={[-58, 43, 0]} to={[58, 49.6, 97]} tones={WALL} faces={{ a1: INK }} outer={4.4} inner={1.5} />
      <Box view={view} from={[-58, 41.6, 0]} to={[58, 43, 6]} tones={WOOD} outer={2.2} inner={0.9} />

      {/* board with the word */}
      <path d={wall.rect(-48, 52.4, 12.6, 89)} fill={INK} opacity={0.15} />
      <path d={wall.round(-50, 55, 10, 92, 2)} fill={WOOD.fill} {...line(2.8)} />
      <path d={wall.rect(-45.4, 59.6, 5.4, 87.4)} fill="#25604F" {...line(1.2)} />
      <Label on={wall} x={-20} y={77} size={10.6} fill="#FFFFFF" weight={800} spacing={0.9}>PRÜFUNG</Label>
      <Label on={wall} x={-20} y={65.6} size={6.4} fill="#BFE6D6" weight={700} spacing={0.4}>Bitte Ruhe!</Label>

      {/* clock: the time that is over is coloured */}
      <path d={wall.circle(CLOCK.x + 1.6, CLOCK.z - 1.8, CLOCK.r)} fill={INK} opacity={0.15} />
      <path d={wall.circle(CLOCK.x, CLOCK.z, CLOCK.r, 0, 72)} fill="#FFFFFF" {...line(3)} />
      {gone > 0.004 && <path d={wall.path([[CLOCK.x, CLOCK.z], ...range(61).map((i): Pt => { const q = Math.PI / 2 - (i / 60) * gone * 2 * Math.PI; return [CLOCK.x + Math.cos(q) * 10.8, CLOCK.z + Math.sin(q) * 10.8]; })])} fill="#FFC9BE" />}
      <path d={wall.lines(range(12).map((i) => { const q = (i / 12) * 2 * Math.PI; const from = i % 3 ? 12.2 : 11; return [CLOCK.x + Math.cos(q) * from, CLOCK.z + Math.sin(q) * from, CLOCK.x + Math.cos(q) * 13, CLOCK.z + Math.sin(q) * 13]; }))} fill="none" {...line(1.2)} />
      {hand(0.25 + gone / 12, 7, 2.4, INK)}
      {hand(gone, 10.4, 1.9, INK)}
      {hand(secondAt(t), 10.8, 0.9, RED)}
      <path d={wall.circle(CLOCK.x, CLOCK.z, 1.5, 0, 24)} fill={RED} {...line(0.9)} />

      {range(6).map(desk)}

      {done > 0.02 && (
        <g>
          <circle cx={bx} cy={by} r={r} fill={GREEN} {...line(2.2 * Math.min(1, done * 2))} />
          <path d={`M${TICK.map(([a, b]) => `${(bx + a * r * 0.88).toFixed(2)} ${(by - b * r * 0.88).toFixed(2)}`).join(" L")}`} fill="none" {...line(1.8 * done, "#FFFFFF")} />
        </g>
      )}
    </g>
  );
};
