import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Loft, type Pt, type Tones, Turned3, type V, add, createView, cross, range, ringOf, roundedRect } from "./officeSpace";
import { Label, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { COINS, barAt, buzzAt, coinAt, messageAt, onAt, tickAt } from "./paycheckphoneMotion";

/**
 * Salary comes: phone on its stand, the message "Gehalt" sinks into the list, the bar of the account grows, coins drop on a pile.
 * Sources: briefs/paycheckphone.md. x to the right, y away from us, z up from the table. No bank, no sums.
 */
const WOOD: Tones = { fill: "#D49A5E", shade: "#94602F", light: "#EDBF8D" };
const PHONE: Tones = { fill: "#39424F", shade: "#222933", light: "#6D7B90" };
const TABLE: Tones = { fill: "#8FB4DB", shade: "#577DA8", light: "#BAD4EE" };
const GOLD: Tones = { fill: "#F2C230", shade: "#B98A10", light: "#FFE58A" };
const [BLUE, GREEN, GREY] = ["#2F6FD6", "#2EB868", "#A7B5C8"];
const [WIDE, HIGH, THICK] = [58, 112, 6];
const PILE = { x: 30, y: -17 };

export const PaycheckphoneObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 22, pitch: 21, far: 900, look: [0, 0, 50], at: [99, 100], zoom: 1.12 });
  const [on, bar, done] = [onAt(t), barAt(t), tickAt(t)];
  const { come, sink } = messageAt(t);

  /* phone: leans back on the stand; a across, b up along the screen, c out of the screen */
  const lean = (17 * Math.PI) / 180;
  const buzz = (buzzAt(t) * Math.PI) / 180;
  const u: V = [Math.cos(buzz), 0, Math.sin(buzz)];
  const v: V = [-Math.sin(buzz), Math.sin(lean), Math.cos(lean)];
  const out = cross(u, v);
  const foot: V = [-20, -6, 9];
  const at = (a: number, b: number, c = 0): V => add(add(add(foot, u, a), v, b), out, c);
  const screen = createPlane(view, at(0, 0, 0.05), u, v);
  const body = [-THICK, -THICK + 0.9, -0.9, 0].map((c, i) => roundedRect(WIDE - (i % 3 ? 0 : 1.4), HIGH - (i % 3 ? 0 : 1.4), 8, 10).map(([x, y]) => at(x - WIDE / 2 + (i % 3 ? 0 : 0.7), y + (i % 3 ? 0 : 0.7), c)));
  const [half, top] = [WIDE / 2 - 3.4, HIGH - 3.4];
  const rowTop = (i: number) => 58 - i * 15.4; // upper edge of booking i in the list
  const push = sink; // the old bookings make room for the new one
  const signs: [string, Pt[][]][] = [
    ["#F2994A", [[[-2.4, 0.2], [0, 2.4], [2.4, 0.2]], [[-1.7, 0.2], [-1.7, -2.2], [1.7, -2.2], [1.7, 0.2]]]], // house
    ["#8E6FD8", [[[-2.8, 1.8], [-1.9, 1.8], [-1.2, -1], [1.8, -1], [2.4, 1], [-1.6, 1]]]], // trolley
    ["#3FA7D6", [[[0.5, 2.6], [-1.4, 0], [1.2, 0], [-0.6, -2.6]]]], // power
  ];
  const booking = (z: number, colour: string, share: number, key: number, much = 1) => (
    <g key={key} opacity={much}>
      <path d={screen.round(-half + 3.2, z - 13.4, half - 3.2, z, 2.4)} fill="#FFFFFF" {...line(1, "#CBD6E4")} />
      <path d={screen.circle(-half + 9, z - 6.7, 4.2)} fill={colour} {...line(0.9)} />
      <path d={signs[key][1].map((q) => screen.path(q.map(([x, y]): Pt => [-half + 9 + x, z - 6.7 + y]), true)).join(" ")} fill="none" {...line(0.95, "#FFFFFF")} />
      <path d={screen.lines([[-half + 17, z - 4.8, -half + 17 + 12 * share + 4, z - 4.8]])} fill="none" {...line(1.9, "#7D8DA3")} />
      <path d={screen.lines([[-half + 17, z - 9, -half + 27, z - 9]])} fill="none" {...line(1.3, GREY)} />
      <path d={screen.lines([[half - 6 - 8 * share, z - 6.7, half - 6, z - 6.7]])} fill="none" {...line(2, "#7D8DA3")} />
    </g>
  );
  // message: from above the screen to its place below the status bar, then down to the top of the list
  const messageTop = top + 18 - (18 + 5) * come + (rowTop(0) - (top - 5)) * sink;

  const coin = (x: number, y: number, z: number, tilt = 0) => <Turned3 view={view} foot={[x, y, z]} axis={[Math.sin(tilt), 0, Math.cos(tilt)]} shape={[[0, 9.4], [4, 9.4]]} tones={GOLD} outer={2.4} inner={0.9} n={52} />;

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -32, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 62]} y={[-32, 42]} tones={TABLE} />

      {/* pay slip on the table */}
      <path d={view.d([[23, 3.4, 0.06], [60.4, 9.6, 0.06], [56.4, 34.6, 0.06], [19, 28.4, 0.06]])} fill={INK} opacity={0.14} />
      {(() => {
        const slip = createPlane(view, [21.5, 4.6, 0.2], [0.985, 0.17, 0], [-0.17, 0.985, 0]);
        return (
          <>
            <path d={slip.rect(0, 0, 38, 26)} fill="#FFFFFF" {...line(2.4)} />
            <path d={slip.rect(2.4, 19, 35.6, 23.8)} fill={BLUE} />
            <path d={slip.lines(range(3).map((i) => [3.4, 15.6 - i * 4.6, 17 - i * 2, 15.6 - i * 4.6]))} fill="none" {...line(1.3, GREY)} />
            <path d={slip.lines(range(3).map((i) => [27 - i, 15.6 - i * 4.6, 34.4, 15.6 - i * 4.6]))} fill="none" {...line(1.6, "#7D8DA3")} />
          </>
        );
      })()}

      {/* stand: foot plate, back, lip */}
      <Cast view={view} points={[[-50, -22, 0], [10, -22, 0], [10, 30, 0], [-50, 30, 0], [6, 24, 60]]} opacity={0.2} />
      <Loft view={view} rings={[-42, -12].map((x): V[] => [[x, 14, 0], [x, 14, 3], [x, 34, 66], [x, 38, 64.6], [x, 19, 0]])} tones={WOOD} outer={3} inner={1.1} />
      <Box view={view} from={[-46, -20, 0]} to={[6, 26, 4]} tones={WOOD} outer={3.2} inner={1.2} />

      {/* phone */}
      <Loft view={view} rings={body} tones={PHONE} caps={{ to: PHONE.fill }} outer={3.6} inner={1.2} crease={50} />
      <Own.clipPath id="screen"><path d={screen.round(-half, 3.4, half, top, 5.4)} /></Own.clipPath>
      <path d={screen.round(-half, 3.4, half, top, 5.4)} fill={blend(on, "#141B26", "#EAF1FA")} {...line(1.4)} />
      <Own.g clipPath="url(#screen)">
        <g opacity={on}>
          {/* account card with its bar */}
          <path d={screen.rect(-half - 1, 66, half + 1, top + 1)} fill={BLUE} />
          <Label on={screen} x={-half + 5} y={top - 11} size={7.4} fill="#FFFFFF" weight={800} anchor="start">Mein Konto</Label>
          <path d={screen.round(-half + 4, 71, half - 4, 87, 3)} fill="#FFFFFF" {...line(1.2)} />
          <path d={screen.lines([[-half + 8, 83, -half + 22, 83]])} fill="none" {...line(1.7, GREY)} />
          <path d={screen.round(-half + 7.4, 74, half - 7.4, 79.4, 2.6)} fill="#DDE6F1" {...line(0.9)} />
          <path d={screen.round(-half + 7.4, 74, -half + 7.4 + (2 * half - 14.8) * (0.2 + 0.66 * bar), 79.4, 2.6)} fill={blend(Math.min(1, bar * 2), "#F2B84B", GREEN)} {...line(0.9)} />
          {/* older bookings */}
          {range(3).map((i) => booking(rowTop(i + push), signs[i][0], [0.9, 0.5, 0.7][i], i))}
        </g>
        {/* the salary */}
        {come > 0.01 && (
          <>
            <path d={screen.round(-half + 4, messageTop - 14.4, half - 2.4, messageTop - 0.8, 2.8)} fill={INK} opacity={0.22 * (1 - sink)} />
            <path d={screen.round(-half + 3.2, messageTop - 13.6, half - 3.2, messageTop, 2.6)} fill={blend(sink, "#FFFFFF", "#DDF6E6")} {...line(1.3, blend(sink, INK, GREEN))} />
            <path d={screen.circle(-half + 9, messageTop - 6.8, 4.4)} fill={GREEN} {...line(0.9)} />
            <path d={screen.lines([[-half + 6.8, messageTop - 6.8, -half + 11.2, messageTop - 6.8], [-half + 9, messageTop - 9, -half + 9, messageTop - 4.6]])} fill="none" {...line(1.4, "#FFFFFF")} />
            <Label on={screen} x={-half + 15.6} y={messageTop - 6.8} size={7.2} fill={INK} weight={800} anchor="start">Gehalt</Label>
            <path d={screen.lines([[half - 13, messageTop - 6.8, half - 6, messageTop - 6.8]])} fill="none" {...line(2.6, GREEN)} />
          </>
        )}
        {/* a soft light over the glass */}
        <path d={screen.path([[-half - 2, 60], [-half + 26, top + 2], [-half + 36, top + 2], [-half - 2, 36]])} fill="#FFFFFF" opacity={0.12} />
      </Own.g>
      <path d={screen.lines([[-4.4, top - 2.6, 4.4, top - 2.6]])} fill="none" {...line(1.6)} />

      {/* lip of the stand before the phone */}
      <Box view={view} from={[-46, -20, 4]} to={[6, -15, 11.4]} tones={WOOD} outer={3} inner={1.1} />

      {/* tick on a coin beside the phone */}
      {done > 0.02 && (() => {
        const [x, y] = view.p([36, -8, 80]);
        const r = 13 * done;
        return (
          <g>
            <circle cx={x} cy={y} r={r} fill={GREEN} {...line(3 * Math.min(1, done * 2))} />
            <path d={`M${TICK.map(([a, b]) => `${(x + a * r * 0.88).toFixed(2)} ${(y - b * r * 0.88).toFixed(2)}`).join(" L")}`} fill="none" {...line(3 * done, "#FFFFFF")} />
          </g>
        );
      })()}

      {/* coins drop on their pile */}
      <Cast view={view} points={ringOf([PILE.x + 2, PILE.y, 0], [0, 0, 1], 10, 32)} opacity={0.2} />
      {range(3).map((i) => <g key={i}>{coin(PILE.x + [0, 1, -0.8][i], PILE.y + [0, 0.5, -0.4][i], i * 4)}</g>)}
      {range(COINS).map((i) => {
        const p = coinAt(t, i);
        const [x, z, big] = [PILE.x + [0.9, -0.7, 0.8, 0][i], 12 + i * 4 + 30 * (1 - soft(p, 0, 1)), soft(p, 0, 0.35)]; // it grows in the air, then falls
        const [cx, cy] = view.p([x, PILE.y, z + 2]);
        return p > 0 && <g key={i} transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${big.toFixed(3)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`}>{coin(x, PILE.y, z, 0.4 * Math.sin(p * 5) * (1 - p))}</g>;
      })}
    </g>
  );
};
