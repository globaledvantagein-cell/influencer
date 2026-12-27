import { type Draw, back as appearing, ease } from "./objectStyle";
import { blend, puff, soft } from "./calm";
import { Own } from "./ownIds";
import { Board, Box, Cast, Cuboid, Loft, type Pt, Rod, type Tones, Turned3, type V, Wire, createView, flatPath, hull, range, ringOf, roundedRect, smooth } from "./officeSpace";
import { Label, Slab, createPlane, groundShift, line } from "./officeParts";
import { awayAt, dayAt, lampAt, steamAt } from "./careroomMotion";

/**
 * Elderly care, told by its things: wing chair, rollator, pill box with seven days, tea.
 * Sources: briefs/careroom.md. x to the right, y away from us, z up from the floor.
 */
const CLOTH: Tones = { fill: "#3F8F86", shade: "#28635D", light: "#6FBBB0" };
const SEAT: Tones = { fill: "#57A79C", shade: "#357B72", light: "#86CCC0" };
const CUSHION: Tones = { fill: "#F2B84B", shade: "#C4861B", light: "#FFDB8E" };
const WOOD: Tones = { fill: "#C98B4F", shade: "#8E5728", light: "#E6B47F" };
const TUBE: Tones = { fill: "#D9453C", shade: "#982820", light: "#FF8C80" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8390A3", light: "#F0F4F8" };
const DARK: Tones = { fill: "#3A4350", shade: "#232A35", light: "#66738A" };
const BOX: Tones = { fill: "#D8E8FB", shade: "#9DB8DA", light: "#F3F9FF" };
const LID: Tones = { fill: "#4C8DEB", shade: "#2C62B4", light: "#8DBBFA" };
const CHINA: Tones = { fill: "#FFFFFF", shade: "#C9D3E0", light: "#FFFFFF" };
const SHADE: Tones = { fill: "#FBE7BE", shade: "#DDBB7B", light: "#FFF7E0" };
const FLOOR: Tones = { fill: "#DDBE95", shade: "#A9855A", light: "#EFD9B8" };
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const PILLS = ["#F2684E", "#FFFFFF", "#F2C94C", "#7CC7A5", "#F2684E", "#F2C94C", "#FFFFFF"];
const [NEAR, FAR] = [-29, -9]; // the two sides of the rollator
const TABLE = 34;
const CELL = { x: 15, wide: 6.6, y: 25, deep: 10.4, high: 5 };
const CUP = { x: 24, y: 15.6 };

export const CareroomObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 25, pitch: 25, far: 900, look: [0, 8, 46], at: [99, 101], zoom: 1.13 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const away = awayAt(t);
  const { day, open, pill, cup, isTaken } = dayAt(t);
  const warm = lampAt(t);

  /* ---- chair: parts that go along x or stand on their side */
  const slab = (x0: number, x1: number, outline: Pt[], tones: Tones, outer = 3.4) => <Loft view={view} rings={[x0, x0 + 0.8, x1 - 0.8, x1].map((x, i) => outline.map(([y, z]): V => { const less = i === 0 || i === 3 ? 0.985 : 1; const [cy, cz] = [22, 50]; return [x, cy + (y - cy) * less, cz + (z - cz) * less]; }))} tones={tones} outer={outer} inner={0} crease={62} isSoft />;
  const wing: Pt[] = [...range(20).map((i): Pt => [13 - 4 * Math.sin((i / 20) * (Math.PI / 2)), 34 + i]), ...range(45).map((i): Pt => { const q = (i / 44) * (Math.PI / 2); return [36 - 27 * Math.cos(q), 54 + 24 * Math.sin(q)]; }), [36, 34]];
  const arm = (x0: number) => <Loft view={view} rings={[-3, 34].map((y) => [...range(19).map((i): Pt => { const q = (i / 18) * Math.PI; return [4.7 - 4.7 * Math.cos(q), 37.3 + 4.7 * Math.sin(q)]; }), [9.4, 12] as Pt, [0, 12] as Pt].map(([x, z]): V => [x0 + x, y, z]))} tones={CLOTH} outer={3.4} inner={1.2} crease={50} />;
  const cushion = ([x0, y0, x1, y1]: number[], [z0, z1]: Pt, r: number, tones: Tones, outer = 3) => {
    const rings = [[z0, 1.4], [z0 + 0.8, 0.3], [z0 + 1.8, 0], [z1 - 1.8, 0], [z1 - 0.7, 0.5], [z1, 1.8]].map(([z, less]) => roundedRect(x1 - x0 - 2 * less, y1 - y0 - 2 * less, r, 10).map(([x, y]): V => [x0 + less + x, y0 + less + y, z]));
    return (
      <>
        <Loft view={view} rings={rings} tones={tones} outer={outer} inner={0} crease={80} isSoft />
        <path d={flatPath(hull(rings.flat().map(view.p)))} fill="none" {...line(1.3)} />
      </>
    );
  };
  const leg = (x: number, y: number) => <Turned3 key={`${x} ${y}`} view={view} foot={[x, y, 0]} shape={[[0, 1.6], [12, 2.7]]} tones={WOOD} outer={2.6} inner={0.8} n={32} />;

  /* ---- rollator: its place along x; local x forwards (to the right) */
  const rx = -3 + away;
  const spin = -away / 5.6;
  const at = (x: number, y: number, z: number): V => [rx + x, y, z];
  const wheel = (x: number, y: number) => {
    const face = createPlane(view, at(x, y - 1.65, 5.6), [1, 0, 0], [0, 0, 1]);
    return (
      <g key={`${x} ${y}`}>
        <Turned3 view={view} foot={at(x, y + 1.6, 5.6)} axis={[0, -1, 0]} shape={[[0, 5.6], [3.2, 5.6]]} tones={DARK} outer={2.6} inner={0.8} n={56} />
        <path d={face.circle(0, 0, 3.7)} fill={STEEL.light} {...line(0.9)} />
        <path d={face.lines(range(5).map((i) => { const q = spin + (i / 5) * 2 * Math.PI; return [0, 0, Math.cos(q) * 3.2, Math.sin(q) * 3.2]; }))} fill="none" {...line(0.8, STEEL.shade)} />
        <path d={face.circle(0, 0, 1.1, 0, 20)} fill={DARK.fill} />
      </g>
    );
  };
  const tube = (points: V[], r = 1.25, tones = TUBE, outer = 2.4) => <Wire view={view} points={smooth(points, 8)} r={r} tones={tones} outer={outer} />;
  const frame = (y: number) => (
    <g key={y}>
      {wheel(17, y)}
      {wheel(-11, y)}
      {tube([at(17, y, 5.6), at(17, y, 11.6), at(13, y, 17), at(5, y, 25), at(0, y, 31), at(-2.4, y, 36)])}
      {tube([at(-11, y, 5.6), at(-10, y, 10), at(-4, y, 20), at(2, y, 28)])}
      {tube([at(-2.4, y, 35), at(-4, y, 40), at(-5.4, y, 45), at(-8, y, 47.4), at(-10.6, y, 47.8)], 1, STEEL, 2)}
      <Rod view={view} from={at(-8.8, y, 47.7)} to={at(-18, y, 48.2)} r={1.7} tones={DARK} outer={2.2} inner={0.7} />
      {/* brake lever and its cable */}
      <path d={view.d(smooth([at(-7, y, 44.4), at(-11, y, 43.6), at(-16, y, 44.8)], 6), true)} fill="none" {...line(2.5)} />
      <path d={view.d(smooth([at(-7, y, 44.4), at(-11, y, 43.6), at(-16, y, 44.8)], 6), true)} fill="none" {...line(1, STEEL.light)} />
      <path d={view.d(smooth([at(-7, y, 44.4), at(-12, y, 34), at(-13, y, 22), at(-10.4, y, 12)], 8), true)} fill="none" {...line(0.9)} />
    </g>
  );

  /* ---- pill box */
  const lid = (i: number) => {
    const q = (i === day ? open : 0) * 1.92;
    const x0 = CELL.x + i * CELL.wide;
    const hinge = CELL.y + CELL.deep;
    const [c, s] = [Math.cos(q), Math.sin(q)];
    const place = (a: number, b: number, h: number): V => [x0 + 0.35 + a, hinge - b * c + h * s, TABLE + CELL.high + b * s + h * c];
    const top = createPlane(view, place(CELL.wide / 2 - 0.35, CELL.deep / 2, 1.25), [1, 0, 0], [0, c, -s]);
    const isSeen = view.sees(place(3, 5, 1.2), [0, s, c]);
    return (
      <g key={i}>
        <Cuboid view={view} at={place} size={[CELL.wide - 0.7, CELL.deep, 1.2]} tones={LID} outer={1.8} inner={0.7} />
        {isSeen && <Label on={top} x={0} y={0.4} size={4.3} fill="#FFFFFF" weight={800}>{DAYS[i]}</Label>}
      </g>
    );
  };
  const inside = (i: number, x: number): V => [CELL.x + (i + 0.5) * CELL.wide + x, CELL.y + 5, TABLE + 2.6];
  const capsule = ([x, y]: Pt, r: number, turn: number, colour: string) => (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)}) scale(${r.toFixed(3)})`}>
      <rect x={-2.2} y={-1.15} width={4.4} height={2.3} rx={1.15} fill="#FFFFFF" {...line(0.9)} />
      <path d="M0 -1.15 H1.05 A1.15 1.15 0 0 1 1.05 1.15 H0 Z" fill={colour === "#FFFFFF" ? "#A9C6EE" : colour} {...line(0.6)} />
    </g>
  );
  const p = soft(pill, 0, 1);
  const start = inside(day, 0);
  const fly: V = [start[0] + (CUP.x - start[0]) * p, start[1] + (CUP.y - start[1]) * p, start[2] + (TABLE + 6.4 - start[2]) * p + 34 * p * (1 - p) - (pill > 0.8 ? 5 * ((pill - 0.8) / 0.2) ** 2 : 0)];
  const rim = ringOf([CUP.x, CUP.y, TABLE + 7.4], [0, 0, 1], 3.7, 40).map(view.p);
  const front = rim.filter(([, y]) => y >= view.p([CUP.x, CUP.y, TABLE + 7.4])[1] - 0.02).sort((a, b) => a[0] - b[0]);
  const mouth: Pt[] = [[front[0][0], front[0][1] - 60], ...front, [front[front.length - 1][0], front[0][1] - 60]];
  const wide: Pt[] = [[-50, -50], [250, -50], [250, front[front.length - 1][1]], ...[...mouth.slice(1, -1)].reverse(), [-50, front[0][1]]];

  return (
    <g transform={`translate(0 ${(groundShift(view, [64, -42, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-64, 64]} y={[-42, 44]} tones={FLOOR} />
      <path d={floor.lines([...[-22, -6, 10, 26].map((y): [number, number, number, number] => [-61, y, 61, y]), ...[[44, -39, -22], [-48, -22, -6], [-4, -22, -6], [37, -22, -6], [36, -6, 10], [-10, 10, 26], [8, 26, 41]].map(([x, a, b]): [number, number, number, number] => [x, a, x, b])])} fill="none" {...line(0.8, "#C09A6C")} />
      {/* rug */}
      <path d={floor.round(-57, -33, 30, 3, 4)} fill="#E8EEF6" {...line(1.8)} />
      <path d={floor.round(-53, -28.4, 26, -1.6, 2)} fill="#F7C9A8" {...line(1, "#D98E5F")} />
      <path d={floor.lines([[-48, -24.6, 21, -24.6], [-48, -5.4, 21, -5.4]])} fill="none" {...line(1.4, "#FFFFFF")} />

      {/* floor lamp */}
      <Cast view={view} points={ringOf([6, 36, 0], [0, 0, 1], 8, 28)} />
      <Turned3 view={view} foot={[4, 37, 0]} shape={[[0, 7], [2.2, 7]]} tones={DARK} outer={2.8} inner={0.9} />
      <Rod view={view} from={[4, 37, 2]} to={[4, 37, 84]} r={1.2} tones={STEEL} outer={2.2} inner={0} />
      <Turned3 view={view} foot={[4, 37, 80]} shape={[[0, 14], [19, 9]]} tones={{ fill: blend(warm, "#EFE3CB", SHADE.fill), shade: blend(warm, "#C9B48C", "#F2C873"), light: blend(warm, "#F7F1E2", "#FFF3C9") }} caps={{ to: blend(warm, "#D8C7A4", "#FFF9E2") }} outer={3.2} inner={1.2} n={56} />

      {/* wing chair */}
      <Cast view={view} points={[[-60, 0, 0], [-14, 0, 0], [-14, 38, 0], [-60, 38, 0], [-14, 36, 40]]} opacity={0.2} />
      {[[-54, 33], [-19, 33], [-55.3, 1], [-18.7, 1]].map(([x, y]) => leg(x, y))}
      <Board view={view} shape={[[-52, 14], [-22, 14], ...range(49).map((i): Pt => { const q = (i / 48) * Math.PI; return [-37 + 15 * Math.cos(q), 73 + 10 * Math.sin(q)]; })]} y={[27, 36]} tones={CLOTH} outer={3.4} inner={1.2} />
      {/* buttons of the back */}
      <path d={range(3).flatMap((r) => range(r === 1 ? 2 : 3).map((k) => createPlane(view, [0, 26.95, 0], [1, 0, 0], [0, 0, 1]).circle(-46.6 + (r === 1 ? 4.8 : 0) + k * 9.6, 72 - r * 9, 0.95, 0, 18))).join(" ")} fill={CLOTH.shade} {...line(0.6)} />
      {slab(-57, -51.4, wing, CLOTH)}
      {arm(-60)}
      <Box view={view} from={[-51, 0, 12]} to={[-23, 27, 21]} tones={CLOTH} outer={2.6} inner={1.1} />
      {cushion([-51, -3, -23, 26], [21, 28.6], 3.4, SEAT)}
      {cushion([-47, 17, -29, 24.6], [29, 45], 3, CUSHION, 2.6)}
      <path d={createPlane(view, [0, 16.95, 0], [1, 0, 0], [0, 0, 1]).lines([[-44, 33.4, -32, 33.4], [-44, 37, -32, 37], [-44, 40.6, -32, 40.6]])} fill="none" {...line(1.1, "#FFF0C8")} />
      {slab(-22.6, -17, wing, CLOTH)}
      {arm(-23.4)}

      {/* table with a book on its shelf */}
      <Cast view={view} points={[[12, 10, 0], [62, 10, 0], [62, 40, 0], [12, 40, 0]]} opacity={0.18} />
      {[[13, 36], [58, 36]].map(([x, y]) => <Box key={x} view={view} from={[x, y, 0]} to={[x + 3, y + 3, 31]} tones={WOOD} outer={2.4} inner={0.8} />)}
      <Box view={view} from={[14, 12, 9]} to={[60, 38, 11]} tones={WOOD} outer={2.4} inner={0.9} />
      <Box view={view} from={[21, 14.6, 11]} to={[43, 32, 14.4]} tones={CHINA} faces={{ c1: "#E2604B" }} outer={2.2} inner={0.8} />
      <Box view={view} from={[25.4, 17.6, 14.4]} to={[41, 30, 17]} tones={CHINA} faces={{ c1: "#4C8DEB" }} outer={2.2} inner={0.8} />
      {[[13, 10], [58, 10]].map(([x, y]) => <Box key={x} view={view} from={[x, y, 0]} to={[x + 3, y + 3, 31]} tones={WOOD} outer={2.4} inner={0.8} />)}
      <Box view={view} from={[11.4, 8.6, 31]} to={[63, 40.4, TABLE]} tones={WOOD} outer={3.4} inner={1.2} />

      {/* pill box: compartments, pills, lids */}
      <Cast view={view} floor={TABLE} points={[[CELL.x, CELL.y, TABLE], [CELL.x + 7 * CELL.wide, CELL.y, TABLE], [CELL.x + 7 * CELL.wide, CELL.y + CELL.deep, TABLE], [CELL.x, CELL.y + CELL.deep, TABLE]]} />
      <Box view={view} from={[CELL.x, CELL.y, TABLE]} to={[CELL.x + 7 * CELL.wide, CELL.y + CELL.deep, TABLE + CELL.high]} tones={BOX} outer={2.4} inner={0.8} />
      <path d={range(6).map((i) => view.d([[CELL.x + (i + 1) * CELL.wide, CELL.y - 0.05, TABLE + 0.6], [CELL.x + (i + 1) * CELL.wide, CELL.y - 0.05, TABLE + CELL.high]], true)).join(" ")} fill="none" {...line(0.8)} />
      {open > 0.01 && (() => {
        const x0 = CELL.x + day * CELL.wide;
        const hole: V[] = [[x0 + 0.9, CELL.y + 0.9, TABLE + CELL.high + 0.02], [x0 + CELL.wide - 0.9, CELL.y + 0.9, TABLE + CELL.high + 0.02], [x0 + CELL.wide - 0.9, CELL.y + CELL.deep - 0.9, TABLE + CELL.high + 0.02], [x0 + 0.9, CELL.y + CELL.deep - 0.9, TABLE + CELL.high + 0.02]];
        return <path d={view.d(hole)} fill="#6F8FBC" {...line(0.8)} />;
      })()}
      {range(7).filter((i) => i !== day).map(lid)}
      {open > 0.01 && pill <= 0 && capsule(view.p([start[0], start[1], TABLE + CELL.high]), 0.72, 14, PILLS[day])}
      {lid(day)}

      {/* small cup for the pills, tea with steam, spectacles */}
      <Cast view={view} floor={TABLE} points={ringOf([CUP.x + 1, CUP.y, TABLE], [0, 0, 1], 3.2, 24)} />
      {(() => {
        const tip = 1.15 * cup; // it tips away from us, so that nobody sees the pill go
        const axis: V = [-Math.sin(tip) * 0.45, Math.sin(tip) * 0.893, Math.cos(tip)];
        const foot: V = [CUP.x, CUP.y - 1.5 * cup, TABLE + 11 * cup];
        const on = (h: number): V => [foot[0] + axis[0] * h, foot[1] + axis[1] * h, foot[2] + axis[2] * h];
        return (
          <>
            <Turned3 view={view} foot={foot} axis={axis} shape={[[0, 2.8], [7.4, 3.7]]} tones={CHINA} caps={{ to: "#AFC0D6" }} outer={2} inner={0.8} n={44} />
            {pill >= 1 && !isTaken && view.sees(on(7.4), axis) && (
              <>
                <Own.clipPath id="cup"><path d={view.d(ringOf(on(7.4), axis, 3.3, 40))} /></Own.clipPath>
                <Own.g clipPath="url(#cup)">{capsule(view.p(on(6.7)), 0.72, 344, PILLS[day])}</Own.g>
              </>
            )}
          </>
        );
      })()}
      {pill > 0 && pill < 1 && (
        <>
          <Own.clipPath id="mouth"><path d={flatPath(wide)} /></Own.clipPath>
          <Own.g clipPath="url(#mouth)">{capsule(view.p(fly), 0.72 + 0.34 * Math.sin(Math.PI * p), 14 + 330 * p, PILLS[day])}</Own.g>
        </>
      )}
      <Cast view={view} floor={TABLE} points={ringOf([52, 16, TABLE], [0, 0, 1], 6.6, 28)} />
      <Turned3 view={view} foot={[52, 16.6, TABLE]} shape={[[0, 4], [1.3, 6.8]]} tones={CHINA} caps={{ to: "#EAF0F7" }} outer={2.2} inner={0.8} n={52} />
      <Wire view={view} points={smooth([[56, 16.6, TABLE + 7.6], [60.2, 16.6, TABLE + 7.3], [60, 16.6, TABLE + 3.2], [55.4, 16.6, TABLE + 2.8]], 7)} r={0.72} tones={{ ...CUSHION, light: "#F8C96A" }} outer={1.6} />
      <Turned3 view={view} foot={[52, 16.6, TABLE + 1.3]} shape={[[0, 3.3], [7.6, 4.6]]} tones={CUSHION} caps={{ to: "#FFF6E6" }} outer={2.2} inner={0.8} n={72} />
      <path d={view.d(ringOf([52, 16.6, TABLE + 8.92], [0, 0, 1], 3.6, 44))} fill="#A85A22" {...line(0.7)} />
      {range(2).map((i) => {
        const up = steamAt(t, i);
        const [x, y] = view.p([51 + i * 2.6, 16.6, TABLE + 11 + up * 10]);
        return <path key={i} d={`M${x.toFixed(2)} ${y.toFixed(2)} q-2 -2.4 0 -4.8 t0 -4.8`} fill="none" {...line(1.4, "#B9C4D2")} opacity={0.85 * puff(up, 0.35)} />;
      })}
      {(() => {
        const top = createPlane(view, [38, 14.6, TABLE + 0.2], [1, 0, 0], [0, 1, 0]);
        return (
          <>
            <path d={`${top.lines([[-5.6, 0.8, -4.6, 6], [5.6, 0.8, 4.6, 6]])} ${top.path([[-1.2, 0.8], [0, 1.4], [1.2, 0.8]], true)}`} fill="none" {...line(1.1)} />
            {[-3.4, 3.4].map((x) => <path key={x} d={top.circle(x, 0, 2.3, 0, 32)} fill="#D5ECFA" {...line(1.2)} />)}
          </>
        );
      })()}

      {/* rollator: far side, seat and bag, near side */}
      <Cast view={view} points={[at(-13, NEAR, 0), at(20, NEAR, 0), at(20, FAR, 0), at(-13, FAR, 0)]} opacity={0.18} />
      {frame(FAR)}
      <Rod view={view} from={at(13.4, NEAR, 16.6)} to={at(13.4, FAR, 16.6)} r={1} tones={TUBE} outer={2.2} inner={0} />
      <Box view={view} from={at(5, NEAR + 3, 13)} to={at(14, FAR - 3, 26)} tones={DARK} outer={2.6} inner={1} />
      <path d={createPlane(view, at(14.05, NEAR + 3, 13), [0, 1, 0], [0, 0, 1]).round(3, 2, 11, 8, 1)} fill={DARK.fill} {...line(1, DARK.light)} />
      <Box view={view} from={at(-8, NEAR + 1, 28)} to={at(6, FAR - 1, 30.4)} tones={DARK} outer={2.6} inner={1} />
      {frame(NEAR)}
    </g>
  );
};
