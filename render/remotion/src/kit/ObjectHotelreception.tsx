import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, Wire, createView, flatPath, hull, range, ringOf, roundedRect, smooth, unit } from "./officeSpace";
import { Label, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { awayAt, cardAt, gleamAt, glowAt, readyAt, ringAt, swingAt, tapAt } from "./hotelreceptionMotion";

/**
 * Front desk of a hotel: a luggage trolley rolls in, the bell rings, a key card slides out of its writer.
 * Sources: briefs/hotelreception.md. x to the right, y away from us (the guest stands before the desk), z up from the floor.
 */
const WALNUT: Tones = { fill: "#9A5B34", shade: "#66371A", light: "#C08456" };
const PANEL: Tones = { fill: "#2D6A72", shade: "#1B454B", light: "#5798A1" };
const STONE: Tones = { fill: "#E9E4DA", shade: "#B4AC9D", light: "#FBF9F4" };
const BRASS: Tones = { fill: "#E0AE3C", shade: "#A07318", light: "#FFE398" };
const DARK: Tones = { fill: "#37404D", shade: "#212832", light: "#67758B" };
const RED: Tones = { fill: "#C93A35", shade: "#8B211D", light: "#EE7A70" };
const CASE: Tones = { fill: "#E8833A", shade: "#AB5615", light: "#FFB47C" };
const BLUE: Tones = { fill: "#3F78DC", shade: "#28519E", light: "#84ABF2" };
const BAG: Tones = { fill: "#6C7A94", shade: "#485369", light: "#98A6BF" };
const DEVICE: Tones = { fill: "#3C4C66", shade: "#253044", light: "#6F84A6" };
const POT: Tones = { fill: "#FFFFFF", shade: "#C9D2DE", light: "#FFFFFF" };
const FLOOR: Tones = { fill: "#D9D3C8", shade: "#A29A8B", light: "#EDE9E1" };
const [TOP, GREEN] = [46, "#2EBB6A"];
const DESK = { x0: -14, x1: 55, y0: 7, y1: 28 };
const RACK = { x: -11, z: 56, wide: 10.5, high: 9.4, columns: 6, rows: 3 };
const TROLLEY = { x: -41, y: -16, half: [19, 11] as Pt, deck: 12, post: 58, crown: 78 };
const BELL = { x: 3, y: 15 };
const CARD = { x: 22, wide: 12, long: 15 };

export const HotelreceptionObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 25, pitch: 21, far: 900, look: [0, 6, 50], at: [99, 99], zoom: 1.1 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const wall = createPlane(view, [0, 39.95, 0], [1, 0, 0], [0, 0, 1]);
  const front = createPlane(view, [0, DESK.y0 - 0.05, 0], [1, 0, 0], [0, 0, 1]);
  const top = createPlane(view, [0, 0, TOP + 0.04], [1, 0, 0], [0, 1, 0]);
  const [tap, card, ready, glow] = [tapAt(t), cardAt(t), readyAt(t), glowAt(t)];

  /* ---- trolley: place along x, wheels, tubes, luggage */
  const [hx, hy] = TROLLEY.half;
  const away = awayAt(t);
  const at = (x: number, y: number, z: number): V => [TROLLEY.x + away + x, TROLLEY.y + y, z];
  const wheel = (x: number, y: number) => {
    const face = createPlane(view, at(x, y - 1.35, 4.4), [1, 0, 0], [0, 0, 1]);
    const spin = -away / 4.4;
    return (
      <g key={`${x} ${y}`}>
        <Box view={view} from={at(x - 1.4, y - 1, 5)} to={at(x + 1.4, y + 1, 9)} tones={BRASS} outer={2} inner={0.6} />
        <Turned3 view={view} foot={at(x, y + 1.3, 4.4)} axis={[0, -1, 0]} shape={[[0, 4.4], [2.6, 4.4]]} tones={DARK} outer={2.4} inner={0.7} n={48} />
        <path d={face.circle(0, 0, 2.5, 0, 32)} fill={BRASS.light} {...line(0.8)} />
        <path d={face.lines([0, 1].map((i) => { const q = spin + (i * Math.PI) / 2; return [-Math.cos(q) * 1.8, -Math.sin(q) * 1.8, Math.cos(q) * 1.8, Math.sin(q) * 1.8]; }))} fill="none" {...line(0.7, BRASS.shade)} />
      </g>
    );
  };
  /** One tube from the deck up and over to the crown in the middle. */
  const tube = (sx: number, sy: number) => {
    const [x, y] = [sx * (hx - 2), sy * (hy - 2)];
    const bow = range(15).map((i): V => { const q = (i / 14) * (Math.PI / 2); return at(x * Math.cos(q), y * Math.cos(q), TROLLEY.post + (TROLLEY.crown - TROLLEY.post) * Math.sin(q)); });
    return <Wire key={`${sx} ${sy}`} view={view} points={[at(x, y, TROLLEY.deck), at(x, y, TROLLEY.post - 14), ...bow]} r={1.05} tones={BRASS} outer={2.2} />;
  };
  /** A case with round corners, standing on the deck; (x0, y0, z0) to (x1, y1, z1), its broad side towards us. */
  const trunk = ([x0, y0, z0]: V, [x1, y1, z1]: V, tones: Tones, r = 3) => {
    const rings = [[y1, 0.7], [y1 - 1.2, 0], [y0 + 1.2, 0], [y0, 0.7]].map(([y, less]) => roundedRect(x1 - x0 - 2 * less, z1 - z0 - 2 * less, r, 8).map(([x, z]): V => at(x0 + less + x, y, z0 + less + z)));
    return <Loft view={view} rings={rings} tones={tones} caps={{ to: tones.fill }} outer={2.8} inner={0.9} crease={50} />;
  };
  const caseFace = (y: number) => createPlane(view, at(0, y - 0.05, 0), [1, 0, 0], [0, 0, 1]);
  const swing = (swingAt(t) * Math.PI) / 180;
  const hook = TROLLEY.post + 1.6;
  /** A place on the bag that hangs from the bar; `down` from the bar. */
  const hung = (x: number, y: number, down: number): V => at(3.2 + x * Math.cos(swing) + down * Math.sin(swing), hy - 2 + y, hook - down * Math.cos(swing) + x * Math.sin(swing));

  /* ---- bell */
  const ball = (r: number): [number, number][] => range(13).map((i) => { const q = (i / 12) * (Math.PI / 2); return [r * 0.92 * Math.sin(q), r * Math.cos(q)]; });
  const dome = view.p([BELL.x, BELL.y, TOP + 8]);
  const rings = range(3).flatMap((i) => { const p = ringAt(t, i); return p > 0 && p < 1 ? [{ i, r: 11 + 13 * p, much: Math.min(1, p * 6) * (1 - p) }] : []; });
  const bow = (r: number, from: number, to: number) => flatPath(range(13).map((k): Pt => { const q = ((from + ((to - from) * k) / 12) * Math.PI) / 180; return [dome[0] + Math.cos(q) * r, dome[1] - Math.sin(q) * r]; }), true);

  /* ---- card and its writer: the card comes up out of its slot, its face towards the guest */
  const high = TOP + 10;
  const plate = createPlane(view, [CARD.x, 23, high - CARD.long + 1 + (CARD.long - 2.4) * card], [1, 0, 0], [0, 0, 1]);
  const low = 1.2 + (CARD.long - 2.4) * (1 - card); // the part below stays in the writer
  const cardShape: Pt[] = [[0, low - 0.1], [CARD.wide, low - 0.1], ...range(7).map((i): Pt => { const q = (i / 6) * (Math.PI / 2); return [CARD.wide - 1.6 + 1.6 * Math.cos(q), CARD.long - 1.6 + 1.6 * Math.sin(q)]; }), ...range(7).map((i): Pt => { const q = (i / 6) * (Math.PI / 2); return [1.6 - 1.6 * Math.sin(q), CARD.long - 1.6 + 1.6 * Math.cos(q)]; })];
  const screen = createPlane(view, [CARD.x - 4, 13, TOP + 2.45], [1, 0, 0], unit([0, 7.4, 7.6]));
  const [done, busy] = [Math.max(0, ready * 1.6 - 0.6), Math.max(0, 1 - ready * 2.6)]; // the bar is gone before the tick comes
  const gleam = gleamAt(t) < 0.45 ? gleamAt(t) / 0.45 : 0;

  return (
    <g transform={`translate(0 ${(groundShift(view, [66, -34, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-66, 66]} y={[-34, 46]} tones={FLOOR} />
      <path d={range(9).flatMap((i) => range(5).map((k) => ((i + k) % 2 ? "" : floor.rect(-63 + i * 14, -31 + k * 14.8, -49 + i * 14, -16.2 + k * 14.8)))).join(" ")} fill="#CFC5B4" />

      {/* wall with sign and key rack */}
      <Cast view={view} points={[[-18, 40, 0], [58, 40, 0], [58, 43, 0], [-18, 43, 0]]} opacity={0.16} />
      <Box view={view} from={[-18, 40, 0]} to={[59, 43.4, 102]} tones={PANEL} outer={4.4} inner={1.5} />
      <path d={wall.lines(range(6).map((i) => [-14 + i * 14, 3, -14 + i * 14, 50]))} fill="none" {...line(1, PANEL.shade)} />
      <Label on={wall} x={20.5} y={93.4} size={9.4} fill="#FFE9B0" weight={800} spacing={0.9}>REZEPTION</Label>
      <path d={wall.rect(RACK.x - 2, RACK.z - 2, RACK.x + RACK.columns * RACK.wide + 2, RACK.z + RACK.rows * RACK.high + 2)} fill={WALNUT.light} {...line(2)} />
      {range(RACK.rows).flatMap((r) => range(RACK.columns).map((c) => {
        const [x0, z0] = [RACK.x + c * RACK.wide + 0.8, RACK.z + r * RACK.high + 0.8];
        const [x1, z1] = [x0 + RACK.wide - 1.6, z0 + RACK.high - 1.6];
        const kind = (c * 2 + r * 3) % 5; // key, letter or empty
        return (
          <g key={`${r} ${c}`}>
            <path d={wall.rect(x0, z0, x1, z1)} fill="#4A2712" {...line(1)} />
            <path d={wall.path([[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x1 - 0.5, z0 + 1.6], [x0 + 1.6, z0 + 1.6]])} fill={WALNUT.fill} />
            {kind < 3 && <>
              <path d={wall.lines([[(x0 + x1) / 2, z1 - 1, (x0 + x1) / 2, z1 - 2.6]])} fill="none" {...line(0.8, STONE.light)} />
              <path d={wall.path([[(x0 + x1) / 2, z1 - 2.2], [(x0 + x1) / 2 + 1.5, z1 - 3.8], [(x0 + x1) / 2 + 1.5, z1 - 6], [(x0 + x1) / 2 - 1.5, z1 - 6], [(x0 + x1) / 2 - 1.5, z1 - 3.8]])} fill={BRASS.fill} {...line(0.8)} />
            </>}
            {kind === 3 && <path d={wall.path([[x0 + 1.8, z0 + 1.6], [x0 + 6.8, z0 + 1.6], [x0 + 7.4, z0 + 5.6], [x0 + 2.4, z0 + 5.6]])} fill="#FFFFFF" {...line(0.8)} />}
          </g>
        );
      }))}

      {/* desk: panelled front, light below the stone top */}
      <Own.clipPath id="floor"><path d={floor.rect(-65, -33, 65, 45)} /></Own.clipPath>
      <Own.g clipPath="url(#floor)"><Cast view={view} points={[[DESK.x0, DESK.y0, 0], [DESK.x1, DESK.y0, 0], [DESK.x1, DESK.y1, 0], [DESK.x0, DESK.y1, 0], [DESK.x1, DESK.y0, 30]]} opacity={0.2} /></Own.g>
      <Box view={view} from={[DESK.x0, DESK.y0, 0]} to={[DESK.x1, DESK.y1, 42]} tones={WALNUT} outer={4} inner={1.5} />
      <path d={front.rect(DESK.x0, 0, DESK.x1, 4)} fill={DARK.fill} {...line(1.1)} />
      <path d={createPlane(view, [DESK.x1 + 0.05, 0, 0], [0, 1, 0], [0, 0, 1]).rect(DESK.y0, 0, DESK.y1, 4)} fill={DARK.shade} {...line(1.1)} />
      {range(4).map((i) => {
        const x0 = DESK.x0 + 3.4 + i * 16;
        return (
          <g key={i}>
            <path d={front.rect(x0, 8, x0 + 13.4, 34.6)} fill={WALNUT.light} {...line(1.3)} />
            <path d={front.rect(x0 + 2.4, 10.4, x0 + 11, 32.2)} fill={WALNUT.fill} {...line(0.9, WALNUT.shade)} />
          </g>
        );
      })}
      <path d={createPlane(view, [DESK.x1 + 0.05, 0, 0], [0, 1, 0], [0, 0, 1]).rect(DESK.y0 + 3.4, 8, DESK.y1 - 3.4, 34.6)} fill={WALNUT.shade} {...line(1.2)} />
      <path d={front.rect(DESK.x0 + 1, 37.4, DESK.x1 - 1, 40.6)} fill={blend(glow, "#B4824F", "#FFE7A3")} {...line(0.8, blend(glow, WALNUT.shade, "#F2B94A"))} />
      <Box view={view} from={[DESK.x0 - 3, DESK.y0 - 4, 42]} to={[DESK.x1 + 3, DESK.y1 + 2, TOP]} tones={STONE} outer={3.6} inner={1.3} />
      <path d={[[[-8, 26], [2, 24], [9, 26.6], [14, 25.4]], [[38, 6], [44, 7.6], [48, 6.6]]].map((q) => top.path(q as Pt[], true)).join(" ")} fill="none" {...line(0.8, "#CFC7B8")} />

      {/* plant in a pot */}
      <Cast view={view} floor={TOP} points={ringOf([49, 20, TOP], [0, 0, 1], 4.4, 24)} opacity={0.2} />
      {[[-9, 17, -4], [8, 18, 3], [-5, 23, 2], [4.6, 22.6, -3], [0, 26, 0]].map(([dx, high, dy], i) => {
        const [root, tip] = [[49, 20, TOP + 8] as V, [49 + dx, 20 + dy, TOP + high] as V];
        const [[x0, y0], [x1, y1]] = [view.p(root), view.p(tip)];
        const [nx, ny] = [(y1 - y0) * 0.24, (x0 - x1) * 0.24];
        const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
        return (
          <g key={i}>
            <path d={`M${x0.toFixed(2)} ${y0.toFixed(2)} Q${(mx + nx).toFixed(2)} ${(my + ny).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)} Q${(mx - nx).toFixed(2)} ${(my - ny).toFixed(2)} ${x0.toFixed(2)} ${y0.toFixed(2)} Z`} fill={i % 2 ? "#3F9B57" : "#5DB970"} {...line(1.5)} />
            <path d={`M${(x0 + (x1 - x0) * 0.25).toFixed(2)} ${(y0 + (y1 - y0) * 0.25).toFixed(2)} L${(x0 + (x1 - x0) * 0.78).toFixed(2)} ${(y0 + (y1 - y0) * 0.78).toFixed(2)}`} fill="none" {...line(0.7, "#24693A")} />
          </g>
        );
      })}
      <Turned3 view={view} foot={[49, 20, TOP]} shape={[[0, 3], [9, 4.6]]} tones={POT} caps={{ to: "#6B4A30" }} outer={2.4} inner={0.9} />

      {/* card writer */}
      <Cast view={view} floor={TOP} points={[[CARD.x - 4, 17, TOP], [CARD.x + 16, 15, TOP], [CARD.x + 16, 28, TOP], [CARD.x - 4, 28, TOP], [CARD.x + 16, 17, high]]} opacity={0.2} />
      <Loft view={view} rings={[CARD.x - 4, CARD.x + 16].map((x): V[] => [[x, 13, TOP], [x, 13, TOP + 2.4], [x, 20.4, high], [x, 28, high], [x, 28, TOP]])} tones={DEVICE} outer={2.8} inner={1} />
      <path d={createPlane(view, [0, 0, high + 0.03], [1, 0, 0], [0, 1, 0]).rect(CARD.x - 1, 21.6, CARD.x + CARD.wide + 1, 24.4)} fill={INK} />
      {card > 0.01 && (
        <>
          <path d={plate.path(cardShape)} fill="#F4B63A" {...line(1.4)} />
          {low < 3.4 && <path d={plate.rect(1, Math.max(low, 1.6), CARD.wide - 1, 4)} fill="#FFF1C9" />}
          {/* sign for touchless reading */}
          <path d={[1.3, 2.9, 4.5].map((r) => plate.path(range(9).map((k): Pt => { const q = ((-42 + (k * 84) / 8) * Math.PI) / 180; return [3 + Math.cos(q) * r, CARD.long - 5.2 + Math.sin(q) * r]; }).filter(([, y]) => y > low + 0.8), true)).join(" ")} fill="none" {...line(1.1)} />
        </>
      )}
      {/* lip of the slot, whole in front of the card */}
      <path d={view.d([[CARD.x - 2.6, 20.9, high + 0.04], [CARD.x + 14.6, 20.9, high + 0.04], [CARD.x + 14.6, 22.6, high + 0.04], [CARD.x - 2.6, 22.6, high + 0.04]])} fill={DEVICE.light} />
      <path d={view.d([[CARD.x - 1, 22.7, high + 0.04], [CARD.x + CARD.wide + 1, 22.7, high + 0.04]], true)} fill="none" {...line(1.4)} />
      <path d={screen.round(1.6, 1.4, 14, 9.4, 1)} fill={blend(ready, "#A9CDEB", "#DDF4E6")} {...line(1.2)} />
      {done > 0.02 && <path d={screen.path(TICK.map(([a, b]): Pt => [7.8 + a * 4.4 * done, 5.4 + b * 4.4 * done]), true)} fill="none" {...line(1.9 * Math.min(1, done * 3), GREEN)} />}
      {busy > 0.02 && <path d={screen.lines([[4.4, 5.4, 4.4 + 7 * Math.max(0.01, card), 5.4]])} fill="none" {...line(1.7, "#2F6FC0")} opacity={busy} />}
      <path d={screen.circle(17, 8, 1.1, 0, 24)} fill={blend(ready, "#C3CCD8", GREEN)} {...line(0.8)} />
      <path d={screen.lines([[16, 4.8, 18, 4.8], [16, 2.8, 18, 2.8]])} fill="none" {...line(0.9, DEVICE.light)} />

      {/* bell and its sound */}
      <Cast view={view} floor={TOP} points={ringOf([BELL.x + 1, BELL.y, TOP], [0, 0, 1], 7.4, 32)} opacity={0.24} />
      <Turned3 view={view} foot={[BELL.x, BELL.y, TOP]} shape={[[0, 7.4], [1.8, 7.4], [1.81, 6.2], [3, 5.4], [4.4, 4.2]]} tones={DARK} outer={2.6} inner={0.9} crease={40} />
      <Turned3 view={view} foot={[BELL.x, BELL.y, TOP + 4.6]} shape={ball(6.6)} tones={BRASS} outer={2.6} inner={0} crease={80} />
      <Rod view={view} from={[BELL.x, BELL.y, TOP + 10]} to={[BELL.x, BELL.y, TOP + 13.4 - 1.5 * tap]} r={0.8} tones={BRASS} outer={1.8} inner={0} />
      <Turned3 view={view} foot={[BELL.x, BELL.y, TOP + 12.6 - 1.5 * tap]} shape={range(13).map((i): [number, number] => [1.5 - 1.5 * Math.cos((i / 12) * Math.PI), 2.1 * Math.sin((i / 12) * Math.PI)])} tones={BRASS} outer={1.9} inner={0} n={32} crease={80} />
      {rings.map(({ i, r, much }) => <path key={i} d={`${bow(r, 20, 62)} ${bow(r, 118, 160)}`} fill="none" {...line(1.7, "#F2B233")} opacity={much} />)}

      {/* trolley: deck, luggage between its tubes */}
      <Cast view={view} points={[at(-hx, -hy, 0), at(hx, -hy, 0), at(hx, hy, 0), at(-hx, hy, 0), at(hx, -hy, 14)]} opacity={0.22} />
      {[[-hx + 4, hy - 2], [hx - 4, hy - 2], [-hx + 4, -hy + 2], [hx - 4, -hy + 2]].map(([x, y]) => wheel(x, y))}
      <Box view={view} from={at(-hx, -hy, 8.4)} to={at(hx, hy, TROLLEY.deck)} tones={DARK} faces={{ c1: RED.fill }} outer={3.2} inner={1.2} />
      <path d={createPlane(view, at(0, 0, TROLLEY.deck + 0.05), [1, 0, 0], [0, 1, 0]).rect(-hx + 2, -hy + 1.6, hx - 2, hy - 1.6)} fill="none" {...line(0.9, RED.light)} />
      <path d={createPlane(view, at(0, -hy - 0.05, 0), [1, 0, 0], [0, 0, 1]).lines([[-hx + 1.4, 10.2, hx - 1.4, 10.2]])} fill="none" {...line(1.1, BRASS.fill)} />
      <Rod view={view} from={at(-hx + 2, hy - 2, hook)} to={at(hx - 2, hy - 2, hook)} r={0.9} tones={BRASS} outer={2} inner={0} />
      {[[-1, 1], [1, 1]].map(([x, y]) => tube(x, y))}

      {/* garment bag on its hanger, behind the cases */}
      {[line(2.5), line(1.1, BRASS.light)].map((pen, i) => <path key={i} d={view.d(smooth([hung(1.5, 0, 0.6), hung(1.2, 0, -1.5), hung(-0.6, 0, -1.9), hung(-1.3, 0, -0.2), hung(0, 0, 1.6), hung(0, 0, 3.4)], 6), true)} fill="none" {...pen} />)}
      {(() => {
        const shape: Pt[] = [[0, 2.6], [2.6, 3.4], [5.2, 6.4], [5.4, 31], [4.6, 32], [-4.6, 32], [-5.4, 31], [-5.2, 6.4], [-2.6, 3.4]];
        const flat = shape.map(([x, d]) => view.p(hung(x, -3.2, d)));
        const rear = shape.map(([x, d]) => view.p(hung(x, 3.2, d)));
        return (
          <>
            <path d={flatPath(hull([...flat, ...rear]))} fill={BAG.shade} {...line(2)} />
            <path d={flatPath(flat)} fill={BAG.fill} {...line(1.1)} />
            <path d={view.d([hung(0, -3.25, 4.2), hung(0, -3.25, 30.6)], true)} fill="none" {...line(0.9, BAG.light)} />
            <path d={view.d([hung(1.6, -3.25, 24), hung(4.2, -3.25, 24), hung(4.2, -3.25, 28.6), hung(1.6, -3.25, 28.6)])} fill="none" {...line(0.9, BAG.shade)} />
          </>
        );
      })()}
      {/* big case with ribs, telescopic handle and lock */}
      {trunk([-15.5, -5, TROLLEY.deck + 2], [1.5, 5, 42], CASE)}
      <path d={caseFace(-5).lines(range(4).map((i) => [-12.6 + i * 3.7, 18, -12.6 + i * 3.7, 38]))} fill="none" {...line(1.2, CASE.shade)} />
      <path d={caseFace(-5).round(-9.6, 26, -4.4, 30.4, 1)} fill={CASE.light} {...line(1)} />
      <path d={view.d(smooth([at(-10.6, 0, 42.4), at(-10.4, 0, 45.4), at(-7, 0, 46.2), at(-3.6, 0, 45.4), at(-3.4, 0, 42.4)], 6), true)} fill="none" {...line(3)} />
      <path d={view.d(smooth([at(-10.6, 0, 42.4), at(-10.4, 0, 45.4), at(-7, 0, 46.2), at(-3.6, 0, 45.4), at(-3.4, 0, 42.4)], 6), true)} fill="none" {...line(1.3, DARK.light)} />
      {[-12, -2].map((x) => <path key={x} d={caseFace(-4).round(x - 1.4, TROLLEY.deck, x + 1.4, TROLLEY.deck + 2.8, 1)} fill={DARK.fill} {...line(1)} />)}
      {/* small case */}
      {trunk([3.6, -6, TROLLEY.deck], [16.6, 5, 24], BLUE, 2.4)}
      <path d={`${caseFace(-6).lines([[4.6, 19.4, 15.6, 19.4]])}`} fill="none" {...line(1)} />
      <path d={caseFace(-6).round(8.4, 17.6, 11.8, 21.2, 0.8)} fill={BRASS.light} {...line(0.9)} />
      {[[-1, -1], [1, -1]].map(([x, y]) => tube(x, y))}
      <Turned3 view={view} foot={at(0, 0, TROLLEY.crown - 0.6)} shape={range(13).map((i): [number, number] => [2.6 - 2.6 * Math.cos((i / 12) * Math.PI), 2.6 * Math.sin((i / 12) * Math.PI)])} tones={BRASS} outer={2.2} inner={0} n={36} crease={80} />
      {/* light on the front tube */}
      {gleam > 0 && <path d={view.d([at(hx - 2.4, -hy + 2, 16 + 38 * gleam), at(hx - 2.4, -hy + 2, 21 + 38 * gleam)], true)} fill="none" {...line(1, "#FFFFFF")} opacity={Math.sin(gleam * Math.PI)} />}
    </g>
  );
};
