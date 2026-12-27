import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { soft } from "./calm";
import { ContactChip, MachineLines, PhotoField, PrintedLines, SecurityWaves, Shape, Stroke, Words } from "./PaperParts";
import { type Dot, type Place, createTurn, depths, drawOn, ring, roundRect } from "./paperShapes";

/**
 * Blue Card: a residence card of the size of a bank card (ID-1, 85.6 x 54 mm, corner radius 3.2 mm). It turns round once,
 * back first, faces us, and what is lasered into it appears: photo field, lines, the ring of twelve dots. Then it is tilted
 * slowly in the light, as one does with a card to see the foil: the bright band follows the angle, and the edge of the
 * plastic shows, layer upon layer. An invented layout: no emblem, no name, no photo.
 */
const [W, H, R] = [166, 104.6, 7.4];
const THICK = 3.6;
const front = roundRect(0, 0, W, H, R, 8);
const HEADER = 21;
const NIGHT = "#0F3E94";
const HAZE = "#3F83F2"; // printed pattern on the blue
const RING: Dot = [137, 62];

/** The band of light that wanders over the card while it is tilted; `at` 0 to 1 = from the left edge to the right one. */
const band = (at: number, wide: number, lean = 26): Dot[] => { const u = -30 + at * (W + 60); return [[u + lean, -1], [u + lean + wide, -1], [u + wide - lean, H + 1], [u - lean, H + 1]]; };

const Front = ({ on, t, light }: { on: Place; t: number; light: number }) => (
  <>
    <Shape on={on} dots={front} fill={BLUE} />
    <SecurityWaves on={on} from={[1.5, HEADER + 4]} to={[W - 1.5, H - 3]} count={12} stroke={HAZE} waves={4} swing={3} width={0.9} />
    <Shape on={on} dots={roundRect(W - 13, 0, W, H)} within={front} fill={BLUE_D} opacity={0.75} />
    <Shape on={on} dots={roundRect(0, 0, W, HEADER)} within={front} fill={NIGHT} />
    <Shape on={on} dots={roundRect(0, HEADER - 2, W, HEADER)} within={front} fill={YELLOW} />
    <Words on={on} u={9} v={14.4} size={12.6} fill={PAPER} spacing={1.1}>BLUE CARD</Words>
    <PrintedLines on={on} lines={[[70, 7.6, 30], [70, 12.8, 21]]} stroke={BLUE_L} width={1.6} />
    {/* the sign of a chip card read without contact */}
    {[2.6, 5, 7.4].map((r) => <Stroke key={r} on={on} dots={Array.from({ length: 9 }, (_, i): Dot => { const a = ((-48 + i * 12) * Math.PI) / 180; return [146 + Math.cos(a) * r, 9.6 + Math.sin(a) * r]; })} stroke={PAPER} width={1.5} />)}
    <g opacity={ease(t, 14, 30)}><PhotoField on={on} u={9} v={29} width={36} height={46} t={t} radius={2.4} line={2.4} /></g>
    <g opacity={ease(t, 20, 36)}><ContactChip on={on} u={54} v={30} width={27} height={21.4} /></g>
    {/* fields: small label, the value under it */}
    {[0, 1, 2].map((i) => {
      const p = soft(t, 26 + i * 5, 46 + i * 5);
      return (
        <g key={i}>
          <PrintedLines on={on} lines={[[54, 58 + i * 11.4, [12, 17, 10][i]]]} stroke={BLUE_L} width={1.4} share={p} />
          <PrintedLines on={on} lines={[[54, 63 + i * 11.4, [42, 31, 37][i]]]} stroke={PAPER} width={3} share={p} />
        </g>
      );
    })}
    <Shape on={on} dots={ring(...RING, 25, 40)} stroke={HAZE} width={1} />
    <Shape on={on} dots={ring(...RING, 14, 32)} stroke={HAZE} width={1} />
    {ring(...RING, 19.6, 12).map((_, i) => {
      const a = ((i / 12) * 360 - 90) * (Math.PI / 180);
      const p = soft(t, 20 + i * 1.8, 34 + i * 1.8);
      return p < 0.05 ? null : <Shape key={i} on={on} dots={ring(RING[0] + Math.cos(a) * 19.6, RING[1] + Math.sin(a) * 19.6, 3.1 * p, 14)} fill={YELLOW} stroke={YELLOW_D} width={0.9} />;
    })}
    {/* signature strip under the photo, number of the card at the foot */}
    <Stroke on={on} dots={[[9, 88], [45, 88]]} stroke={BLUE_L} width={1.2} />
    <Stroke on={on} dots={Array.from({ length: 24 }, (_, i): Dot => [12 + i * 1.25, 84.4 - Math.sin(i * 1.3) * (3.4 - i * 0.1)])} stroke={PAPER} width={1.4} />
    <PrintedLines on={on} lines={[[54, 95.6, 7], [64, 95.6, 7], [74, 95.6, 7], [84, 95.6, 7]]} stroke={BLUE_L} width={2} />
    <Shape on={on} dots={band(light, 24)} within={front} fill={PAPER} opacity={0.2} />
    <Shape on={on} dots={band(light + 0.17, 7)} within={front} fill={PAPER} opacity={0.2} />
    <Shape on={on} dots={front} stroke={INK} width={4.6} />
  </>
);
const Back = ({ on }: { on: Place }) => (
  <>
    <Shape on={on} dots={front} fill="#DCE8FC" />
    <SecurityWaves on={on} from={[2, 6]} to={[W - 2, 60]} count={7} stroke="#BDD3F8" waves={4} swing={3} width={0.9} />
    <Shape on={on} dots={roundRect(0, 0, W, 11)} within={front} fill={BLUE} />
    <PrintedLines on={on} lines={[[10, 21, 30], [10, 29, 58], [10, 41, 24], [10, 49, 46]]} stroke={BLUE_D} width={2.2} />
    <Shape on={on} dots={roundRect(122, 20, 152, 50, 2)} fill={BLUE_L} stroke={INK} width={1.8} />
    <Shape on={on} dots={roundRect(0, 64, W, H)} within={front} fill={PAPER} />
    <MachineLines on={on} u={9} v={73} width={W - 18} rows={3} gap={10} signs={30} size={5} line={1.3} />
    <Shape on={on} dots={front} stroke={INK} width={4.6} />
  </>
);

export const CardObject: Draw = ({ t }) => {
  const round = soft(t, 0, 34);
  const live = soft(t, 44, 96);
  const swing = Math.sin((t - 44) / 36) * live;
  const yaw = -205 * (1 - round) + swing * 15;
  const pitch = -7 + Math.sin((t - 44) / 51) * 5 * live;
  const turned = createTurn({ at: [100, 104], yaw, pitch, roll: -8 + (1 - round) * 10, far: 560 });
  const at = (z: number): Place => (u, v) => turned(u - W / 2, v - H / 2, z);
  const isFront = Math.cos((yaw * Math.PI) / 180) > 0;
  const light = 0.5 + swing * 0.62;
  const layers = depths(-THICK / 2, THICK / 2);
  // the light also shows on the edge of the plastic
  return (
    <g opacity={soft(t, 0, 10)}>
      {layers.map((z) => <path key={z} d={drawOn(at(z), front)} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />)}
      {layers.map((z, i) => <path key={z} d={drawOn(at(z), front)} fill={i % 2 ? "#BFD4F7" : BLUE_D} stroke={i % 2 ? "#BFD4F7" : BLUE_D} strokeWidth="0.7" strokeLinejoin="round" />)}
      {isFront ? <Front on={at(THICK / 2)} t={t} light={light} /> : <Back on={(u, v) => at(-THICK / 2)(W - u, v)} />}
    </g>
  );
};
