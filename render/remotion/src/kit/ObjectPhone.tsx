import { blend, during, lamp, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn } from "./paperShapes";
import { SCREEN, Smartphone, StatusBar } from "./Smartphone";
import { Box, Disc, Floor, Line, Mark, Patch, Tube } from "./SolidParts";
import { curveDots, floorView, growFrom } from "./solidShapes";

/**
 * Phone: it comes down into its wooden charging stand with a job app open. The cards of the jobs slide in one by one, a
 * notice with a bell comes down from the top edge and the phone hums. Later one job after the other is marked and unmarked.
 */
const [OAK, OAK_D, OAK_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const [SW] = SCREEN;
const COLOURS = [BLUE, YELLOW, GREEN];
const f = (n: number) => n.toFixed(2);
/** Signs of the three jobs, about 10 wide: gear, building, laptop. */
const SIGNS: Dot[][][] = [
  [Array.from({ length: 24 }, (_, i): Dot => { const a = (i * Math.PI) / 12; const r = i % 3 === 0 ? 5.4 : i % 3 === 1 ? 5.4 : 3.8; return [Math.cos(a) * r, Math.sin(a) * r]; })],
  [[[-4, 5], [-4, -5], [1.4, -5], [1.4, 5]], [[1.4, 5], [1.4, -1.4], [5, -1.4], [5, 5]]],
  [[[-4, 1.6], [-4, -4.4], [4, -4.4], [4, 1.6]], [[-6, 3.8], [-5, 1.8], [5, 1.8], [6, 3.8]]],
];
const CABLE = curveDots([floorView(34, 22, 3), floorView(50, 20, 2), floorView(58, 34, 1.4), floorView(72, 40, 1.4), floorView(78, 30, 3), floorView(78, 21, 4)], 8);

export const PhoneObject: Draw = ({ t }) => {
  const rise = soft(t, 0, 20);
  const banner = soft(t, 30, 49);
  const buzz = swell((t - 40) / 64);
  const on = createTurn({ at: [96 + Math.sin((t - 40) / 9) * 0.5 * buzz, 89 - (1 - rise) * 2], yaw: -17, pitch: 4, far: 620 });
  const down = -40 * (1 - banner); // the notice waits above the upper edge
  const bell = (Math.sin(t / 12) * (2 + 10 * buzz) * Math.PI) / 180;
  const swing = (x: number, y: number): Dot => [-24 + Math.cos(bell) * x - Math.sin(bell) * y, -51 + down + Math.sin(bell) * x + Math.cos(bell) * y];
  return (
    <>
      <Floor fill="#EFE3D0" edge="#BFA57E">
        {[14, 29, 44].map((y) => <Line key={y} dots={[floorView(-96.6 + y * 0.155, y), floorView(96.6 - y * 0.155, y)]} isOpen stroke="#D8C6A8" width={1.2} />)}
        <Line dots={[floorView(-36, 6), floorView(42, 6), floorView(64, 24), floorView(56, 42), floorView(-30, 42)]} fill={INK} opacity={0.18} />
      </Floor>
      {/* cable with its plug */}
      <Tube dots={CABLE} fill={PAPER} light="#FFFFFF" width={2.6} line={1.7} /><Tube dots={[floorView(33, 22, 3), floorView(39, 21.6, 3)]} fill={GREY} width={4} line={1.6} />
      {/* charger with its two round pins */}
      <Box on={floorView} at={[69, 7, 0]} size={[17, 15, 10]} fill={PAPER} dark={GREY} light="#FFFFFF" line={3.4} inner={1.3} />
      {[73.6, 81.4].map((x) => { const [px, py] = floorView(x, 7, 5); return <g key={x}><path d={`M${f(px)} ${f(py)} l-1.4 4.4`} stroke={INK} strokeWidth="4.2" strokeLinecap="round" /><path d={`M${f(px)} ${f(py)} l-1.4 4.4`} stroke="#C6CDD9" strokeWidth="1.9" strokeLinecap="round" /></g>; })}
      <Box on={floorView} at={[-38, 8, 0]} size={[74, 32, 8]} fill={OAK} dark={OAK_D} light={OAK_L} line={4.6} inner={1.6} />
      {/* back rest of the stand */}
      <Line dots={[floorView(-20, 32, 8), floorView(20, 32, 8), floorView(18, 38, 66), floorView(-18, 38, 66)]} fill={OAK_D} stroke={INK} width={4} />
      <Line dots={[floorView(-33, 25, 8), floorView(31, 25, 8), floorView(31, 19, 8), floorView(-33, 19, 8)]} fill="#5E3A1E" stroke={INK} width={1.2} />

      <g {...growFrom(rise, 96, 172)}>
        {/* hum in the air on both sides */}
        {buzz > 0.01 && [-1, 1].map((s) => [0, 1].map((k) => { const p = soft(buzz, k * 0.2, 0.6 + k * 0.4); const x = 96 + s * (54 + k * 12 + p * 2); const h = (15 + k * 8) * p; return <path key={`${s}${k}`} d={`M${f(x)} ${f(84 - h)} Q${f(x + s * (5 + k * 2) * p)} 84 ${f(x)} ${f(84 + h)}`} fill="none" stroke={k ? BLUE_L : BLUE} strokeWidth={f(4.4 * p)} strokeLinecap="round" />; }))}
        <Smartphone on={on} id="phone-screen">
          <Patch on={on} box={[-SW, -76, SW, 76]} fill={PAPER} />
          {/* app: head with its name, search field, list, bar at the foot */}
          <Patch on={on} box={[-SW, -76, SW, -46]} fill={BLUE} /><Patch on={on} box={[SW - 9, -76, SW, -46]} fill={BLUE_D} /><StatusBar on={on} colour={PAPER} />
          <Patch on={on} box={[-31, -59.4, -21, -52]} round={1.6} fill={PAPER} stroke={INK} width={1.2} /><Mark on={on} dots={[[-28.4, -59.6], [-28.4, -61.6], [-23.6, -61.6], [-23.6, -59.6]]} stroke={INK} width={1.4} /><Mark on={on} dots={[[-31, -56], [-21, -56]]} stroke={INK} width={1} />
          <Mark on={on} dots={[[-14, -58], [10, -58]]} stroke={PAPER} width={3.4} /><Mark on={on} dots={[[-14, -52.4], [2, -52.4]]} stroke={BLUE_L} width={2.2} />
          {[-59, -55.6, -52.2].map((y) => <Mark key={y} on={on} dots={[[23, y], [30, y]]} stroke={PAPER} width={1.7} />)}
          <Mark on={on} dots={[[-SW, -46], [SW, -46]]} stroke={INK} width={1.6} />
          <Patch on={on} box={[-32, -42, 32, -30.6]} round={5.6} fill={PAPER_D} stroke={INK} width={1.3} /><Disc on={on} cx={-25.4} cy={-36.8} r={2.5} fill={PAPER} stroke={INK} width={1.3} /><Mark on={on} dots={[[-23.6, -34.8], [-21.6, -32.8]]} stroke={INK} width={1.5} />
          <Mark on={on} dots={[[-16, -36.3], [6, -36.3]]} stroke={GREY} width={2.2} /><Mark on={on} dots={[[9.6, -39], [9.6, -33.6]]} stroke={BLUE} width={1.3} opacity={soft(lamp(t, 60), 0.3, 0.7)} />
          {COLOURS.map((colour, i) => {
            const x = (1 - soft(t, 10 + i * 5, 26 + i * 5)) * 84;
            const y = -26.6 + i * 28.6;
            const marked = Math.max(during(((t - 110) % 360 + 360) % 360, 10 + i * 110, 130 + i * 110, 14, 14) * (t > 110 ? 1 : 0), 0);
            return (
              <g key={colour}>
                <Patch on={on} box={[-31.4 + x, y + 1.4, 33 + x, y + 25.6]} round={4} fill={GREY} opacity={0.5} />
                <Patch on={on} box={[-32.4 + x, y, 32.4 + x, y + 24.4]} round={4} fill={PAPER} stroke={INK} width={1.7} />
                <Patch on={on} box={[-29 + x, y + 4, -12.6 + x, y + 20.4]} round={3.4} fill={colour} stroke={INK} width={1.4} />
                {SIGNS[i].map((dots, k) => <Mark key={k} on={on} dots={dots.map(([u, v]): Dot => [-20.8 + x + u, y + 12.2 + v])} isClosed fill={PAPER} stroke={INK} width={1.1} />)}
                {i === 0 && <Disc on={on} cx={-20.8 + x} cy={y + 12.2} r={1.7} fill={colour} stroke={INK} width={0.9} />}
                {i === 1 && [-3, 0].map((v) => <Mark key={v} on={on} dots={[[-23.4 + x, y + 12.2 + v], [-20.8 + x, y + 12.2 + v]]} stroke={BLUE} width={1.2} />)}
                <Mark on={on} dots={[[-7 + x, y + 6.4], [[13, 9, 15][i] + x, y + 6.4]]} stroke={INK} width={2.8} /><Mark on={on} dots={[[-7 + x, y + 12.4], [[4, 11, 1][i] + x, y + 12.4]]} stroke={GREY} width={2.1} />
                <Patch on={on} box={[-8 + x, y + 16, 3 + x, y + 20.6]} round={2} fill={[BLUE_L, YELLOW_L, "#A9E8C4"][i]} /><Patch on={on} box={[5 + x, y + 16, 13 + x, y + 20.6]} round={2} fill={PAPER_D} />
                <Mark on={on} dots={[[22 + x, y + 4.6], [28 + x, y + 4.6], [28 + x, y + 14], [25 + x, y + 11.4], [22 + x, y + 14]]} isClosed fill={PAPER} stroke={INK} width={1.2} />{marked > 0.02 && <Mark on={on} dots={[[22 + x, y + 4.6], [28 + x, y + 4.6], [28 + x, y + 4.6 + 9.4 * marked], [25 + x, y + 4.6 + 6.8 * marked], [22 + x, y + 4.6 + 9.4 * marked]]} isClosed fill={RED} stroke={INK} width={1.2} />}
              </g>
            );
          })}
          <Patch on={on} box={[-SW, 60, SW, 77]} fill={PAPER_D} /><Mark on={on} dots={[[-SW, 60], [SW, 60]]} stroke={INK} width={1.4} />
          <Mark on={on} dots={[[-25, 65.6], [-21, 62.6], [-17, 65.6], [-17, 69.6], [-25, 69.6]]} isClosed fill={BLUE} stroke={INK} width={1.1} /><Mark on={on} dots={[[-2.6, 63], [2.6, 63], [2.6, 69.6], [0, 67.6], [-2.6, 69.6]]} isClosed fill={PAPER} stroke={INK} width={1.1} /><Patch on={on} box={[17, 63, 25, 69.6]} round={1.4} fill={PAPER} stroke={INK} width={1.1} /><Mark on={on} dots={[[17.6, 63.8], [21, 66.6], [24.4, 63.8]]} stroke={INK} width={1.1} />
          <Mark on={on} dots={[[-10, 73.4], [10, 73.4]]} stroke={INK} width={1.8} />
          {/* the notice */}
          {banner > 0 && (
            <>
              <Patch on={on} box={[-33, -61 + down, 35, -32 + down]} round={6} fill={INK} opacity={0.22} />
              <Patch on={on} box={[-34.4, -64 + down, 34.4, -35 + down]} round={6} fill={PAPER} stroke={INK} width={2.4} />
              <Disc on={on} cx={-24} cy={-49.4 + down} r={8} fill={YELLOW} stroke={INK} width={1.6} />
              <Mark on={on} dots={([[-4.6, 5], [-3.6, 2.8], [-3.4, -1], [-2, -3.6], [0, -4.4], [2, -3.6], [3.4, -1], [3.6, 2.8], [4.6, 5]] as Dot[]).map(([x, y]) => swing(x, y))} isClosed fill={INK} stroke={INK} width={0.8} /><Mark on={on} dots={[swing(-1, 6.6), swing(1, 6.6)]} stroke={INK} width={2} />
              <Disc on={on} cx={-17.6} cy={-56 + down} r={3.2} fill={RED} stroke={INK} width={1.2} />
              <Mark on={on} dots={[[-11, -56 + down], [20, -56 + down]]} stroke={INK} width={2.8} /><Mark on={on} dots={[[-11, -49.6 + down], [27, -49.6 + down]]} stroke={GREY} width={2.1} /><Mark on={on} dots={[[-11, -43.4 + down], [12, -43.4 + down]]} stroke={GREY} width={2.1} />
              <Mark on={on} dots={[[24, -57.4 + down], [28, -57.4 + down]]} stroke={BLUE} width={2.4} />
            </>
          )}
        </Smartphone>
      </g>
      {/* front rail of the stand holds it */}
      <Box on={floorView} at={[-38, 8, 0]} size={[74, 11, 13]} fill={OAK} dark={OAK_D} light={OAK_L} line={4.6} inner={1.6} />
      {[[-34, 9.6, 12], [-30, 6.6, 26], [-34, 3.6, 40]].map(([x, z, long]) => <Line key={z} dots={[floorView(x, 8, z), floorView(x + long, 8, z - 0.4)]} isOpen stroke={OAK_D} width={1.2} />)}
      <circle cx={floorView(26, 8, 6)[0]} cy={floorView(26, 8, 6)[1]} r="3" fill={blend(0.25 + 0.75 * lamp(t, 90), "#1C6B42", "#7CF0AE")} stroke={INK} strokeWidth="1.3" />
    </>
  );
};
