import { type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, RED_D } from "./objectStyle";
import { loop, puff, soft } from "./calm";
import { IsoBox, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createIso, linePath, refine, roundRect } from "./paperShapes";

/**
 * Calendar: a pad of month sheets on a stand of cardboard, held by a row of wire loops, seen isometrically. A ruled sheet
 * with the letters of the German weekdays; day after day gets its green tick, and the day that counts grows out of the
 * sheet as a red block. The pad shows its sheets as thin even edges; the last corner of the sheet lifts a little.
 */
const world = createIso([98, 98], 12.5);
const [X0, Y0, W, D] = [-4.6, -4.1, 9.2, 7.6]; // pad: left end, upper end, width, depth
const HEAD = 1.35;
const [CELL_W, CELL_D] = [(W - 0.5) / 7, (D - HEAD - 0.75) / 5];
const [GRID_X, GRID_Y] = [X0 + 0.25, Y0 + HEAD + 0.5];
const DAYS = ["M", "D", "M", "D", "F", "S", "S"];
const DEADLINE = 18;
const LAST = 30;
const FIRST = 2; // empty cells before the first day
const top = (z: number): Place => (u, v) => world(X0 + u, Y0 + v, z);
const sheet = refine(roundRect(0, 0, W, D, 0.16, 3), 0.8);
const LOOPS = Array.from({ length: 9 }, (_, i) => X0 + 0.62 + i * ((W - 1.24) / 8));

/** A wire loop: up out of its hole, over the upper edge of the pad and down behind it. */
const wire = (x: number) => {
  const [a, b, c, e] = [world(x, Y0 + 0.42, 0.62), world(x, Y0 + 0.5, 1.75), world(x, Y0 - 0.62, 1.75), world(x, Y0 - 0.5, 0.1)];
  return `M${a.join(" ")} C${b.join(" ")} ${c.join(" ")} ${e.join(" ")}`;
};

export const CalendarObject: Draw = ({ t }) => {
  const page = top(0.6);
  const grow = soft(t, 50, 76);
  const spread = soft(t, 42, 58); // a red field grows from the middle of the day, then the block rises out of it
  const inset = (length: number) => (length / 2 - 0.05) * (1 - spread) + 0.05;
  const [dc, dr] = [(DEADLINE - 1 + FIRST) % 7, Math.floor((DEADLINE - 1 + FIRST) / 7)];
  const [bx, by] = [GRID_X + dc * CELL_W, GRID_Y + dr * CELL_D];
  const pulse = loop(t, 80, 72);
  const cell = (i: number): [number, number] => [0.25 + ((i - 1 + FIRST) % 7) * CELL_W, HEAD + 0.5 + Math.floor((i - 1 + FIRST) / 7) * CELL_D];
  const height = 0.06 + 1.05 * grow;
  return (
    <>
      {/* stand of cardboard, then the pad: three sheets, each a thin even edge */}
      <path d={linePath([world(X0 + 0.1, Y0 + D + 0.4, -0.8), world(X0 + W + 0.5, Y0 + D + 0.4, -0.8), world(X0 + W + 0.5, Y0 + 0.4, -0.8)])} fill={INK} opacity="0.14" />
      <path d={linePath([world(X0 - 0.12, Y0 - 0.12), world(X0 + W + 0.12, Y0 - 0.12), world(X0 + W + 0.12, Y0 - 0.12, -0.8), world(X0 + W + 0.12, Y0 + D + 0.12, -0.8), world(X0 - 0.12, Y0 + D + 0.12, -0.8), world(X0 - 0.12, Y0 + D + 0.12)])} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <IsoBox world={world} x={X0 - 0.12} y={Y0 - 0.12} w={W + 0.24} dp={D + 0.24} z={-0.8} h={0.8} fill="#C98B52" left="#9C6334" right="#B4743F" line={3.4} />
      {[0, 0.2, 0.4].map((z) => <IsoBox world={world} key={z} x={X0} y={Y0} w={W} dp={D} z={z} h={0.2} fill={PAPER} left={PAPER_D} right="#C9D1DF" line={1.3} />)}
      {/* loops behind the sheet come first */}
      <Shape on={page} dots={sheet} fill={PAPER} stroke={INK} width={2.6} />
      {/* red head with its darker lower edge and a light */}
      <Shape on={page} dots={roundRect(0, 0, W, HEAD)} within={sheet} fill={RED} />
      <Shape on={page} dots={roundRect(0, HEAD - 0.2, W, HEAD)} within={sheet} fill={RED_D} />
      <Stroke on={page} dots={[[1.5, 0.82], [5.1, 0.82]]} stroke={PAPER} width={3.6} />
      <Stroke on={page} dots={[[6.3, 0.82], [8, 0.82]]} stroke="#FF8A8F" width={2.4} />
      <Stroke on={page} dots={[[0, HEAD], [W, HEAD]]} width={2} cap="butt" />
      {/* weekdays */}
      {DAYS.map((day, i) => <Words key={i} on={page} u={0.25 + (i + 0.5) * CELL_W} v={HEAD + 0.42} size={0.44} anchor="middle" fill={i > 4 ? RED : "#5E6878"}>{day}</Words>)}
      {/* ruled days with their numbers; the past is tinted and ticked */}
      {Array.from({ length: LAST }, (_, k) => k + 1).map((i) => {
        const [u, v] = cell(i);
        const done = i < DEADLINE ? soft(t, 22 + i * 1.7, 36 + i * 1.7) : 0;
        const frame = roundRect(u + 0.05, v + 0.05, u + CELL_W - 0.05, v + CELL_D - 0.05, 0.12, 3);
        return (
          <g key={i}>
            <Shape on={page} dots={frame} fill="#F4F6FA" stroke={GREY} width={1.1} />
            {done > 0 && <g opacity={done}><Shape on={page} dots={frame} fill="#DDF3E5" stroke="#5FBF87" width={1.1} /></g>}
            <Words on={page} u={u + 0.17} v={v + 0.5} size={0.42} weight={600} fill={done > 0.5 ? "#17804A" : "#5E6878"}>{String(i)}</Words>
            {done > 0 && (
              <Stroke on={page} dots={cutTick(u, v, done)} stroke={GREEN} width={2.4} />
            )}
          </g>
        );
      })}
      {/* the wire: dark holes in the paper, loops over the edge */}
      {LOOPS.map((x) => (
        <g key={x} fill="none" strokeLinecap="round">
          <path d={wire(x)} stroke={INK} strokeWidth="4" />
          <path d={wire(x)} stroke="#C3CBD8" strokeWidth="1.7" />
        </g>
      ))}
      {/* the day that counts: its shadow on the sheet, then the block */}
      {spread > 0 && (
        <>
          <path d={linePath([world(bx + 0.05, by + CELL_D, 0.6), world(bx + CELL_W + 0.45 * grow, by + CELL_D + 0.35 * grow, 0.6), world(bx + CELL_W + 0.45 * grow, by + 0.3, 0.6), world(bx + CELL_W, by + 0.05, 0.6)])} fill={INK} opacity={0.2 * soft(grow, 0, 0.3)} />
          <IsoBox world={world} x={bx + inset(CELL_W)} y={by + inset(CELL_D)} w={CELL_W - 2 * inset(CELL_W)} dp={CELL_D - 2 * inset(CELL_D)} z={0.6} h={height} fill={RED} left={RED_D} right="#C4161D" line={2.4} />
          <g opacity={soft(grow, 0.3, 1)}><Words on={(u, v) => world(bx + u, by + v, 0.6 + height)} u={CELL_W / 2} v={CELL_D * 0.8} size={0.92} anchor="middle" fill={PAPER}>!</Words></g>
        </>
      )}
      {pulse > 0 && (
        <path d={linePath(roundRect(bx - 0.25 - pulse * 0.55, by - 0.25 - pulse * 0.55, bx + CELL_W + 0.25 + pulse * 0.55, by + CELL_D + 0.25 + pulse * 0.55, 0.3).map(([x, y]) => world(x, y, 0.62)))} fill="none" stroke={RED} strokeWidth="2" opacity={puff(pulse, 0.3) * 0.8} />
      )}
    </>
  );
};
/** The tick, drawn stroke by stroke. */
const cutTick = (u: number, v: number, share: number): Dot[] => {
  const [a, b, c]: Dot[] = [[u + 0.5, v + 0.74], [u + 0.76, v + 0.8], [u + 0.92, v + 0.16]];
  const first = Math.min(1, share / 0.35);
  const second = Math.max(0, (share - 0.35) / 0.65);
  const mid: Dot = [a[0] + (b[0] - a[0]) * first, a[1] + (b[1] - a[1]) * first];
  return second > 0 ? [a, b, [b[0] + (c[0] - b[0]) * second, b[1] + (c[1] - b[1]) * second]] : [a, mid];
};
