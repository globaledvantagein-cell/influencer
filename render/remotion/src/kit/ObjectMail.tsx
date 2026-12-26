import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, PAPER_D, RED, RED_D } from "./objectStyle";
import { soft } from "./calm";
import { PrintedLines, RoundSeal, Shape, Stroke } from "./PaperParts";
import { type Dot, type Place, createTurn, cutTo, drawOn, layOn, ring, roundRect, straight } from "./paperShapes";

/**
 * Mail: a letter in a C6 envelope, seen from its back. Built like the real one: the bottom flap is glued over the two side
 * flaps, the top flap turns on its fold towards us and over to the back, where its lining and the strip of gum show. The
 * letter, folded twice, comes up between the back and the pocket, and a red dot says that it is new.
 */
const [W, H, R] = [160, 104, 3.4];
const DIP = 60; // how deep the top flap reaches, and the opening under it
const body = roundRect(0, 0, W, H, R, 4);
/** Triangle over the whole width with a round tip; `inset` moves its sides inwards. */
const flapShape = (inset = 0): Dot[] => {
  const [half, deep] = [W / 2 - inset * 1.9, DIP - inset * 1.25];
  const slope = deep / half;
  const soften = 7;
  const tip = Array.from({ length: 7 }, (_, i): Dot => { const x = soften * (1 - i / 3); return [W / 2 + x, deep - (slope * (soften * soften + x * x)) / (2 * soften)]; });
  return [[W / 2 - half, 0], [W / 2 + half, 0], ...tip];
};
const flap = flapShape();
const pocketEdge = [...flap.slice(2)].reverse(); // the opening: left to right along the round tip
const pocket: Dot[] = [[0, 0], ...pocketEdge, [W, 0], ...body.slice(10, 20)];
/** The bottom flap: from the two lower corners up to a round tip that ends below the opening. */
const TOP = 58;
const bottomFlap: Dot[] = [[3, H], [W / 2 - 9, TOP + 6], [W / 2 - 4, TOP + 3.4], [W / 2, TOP + 2.4], [W / 2 + 4, TOP + 3.4], [W / 2 + 9, TOP + 6], [W - 3, H]];
const LW = 136;
const HATCH = Array.from({ length: 17 }, (_, i) => i * 10 + 2);

export const MailObject: Draw = ({ t }) => {
  const land = soft(t, 0, 22);
  const open = soft(t, 14, 38);
  const rise = soft(t, 28, 54);
  const live = soft(t, 46, 90);
  const badge = soft(t, 46, 62);
  const turned = createTurn({ at: [100, 127 - (1 - land) * 60], yaw: Math.sin(t / 44) * 6 * live, pitch: -6, roll: (1 - land) * -7, far: 620 });
  const at = (depth: number): Place => (u, v) => turned(u - W / 2, v - H / 2, -depth);
  const [front, back] = [at(0), at(3)];
  const angle = (open * 176 * Math.PI) / 180;
  const flapAt: Place = (u, v) => turned(u - W / 2, -H / 2 + v * Math.cos(angle), v * Math.sin(angle) - 1.5 * open);
  const isOver = open > 0.5; // past the upright: we see its inside, and the letter passes in front of it
  const up = 5 - rise * 71 + Math.sin(t / 22) * 1.4 * live;
  const sheet: Place = (u, v) => at(1.6)(u + (W - LW) / 2, v + up);
  const LH = 98 + rise * 38; // inside, the lowest third folds down while the letter comes up, so its end stays in the pocket
  const letter = roundRect(0, 0, LW, LH, 1.4, 2);
  const show = (from: number) => soft(t, from, from + 16);
  return (
    <g opacity={soft(t, 0, 10)}>
      <g transform="translate(4 5)" opacity="0.13"><path d={drawOn(front, body)} fill={INK} /></g>
      {/* the back wall with the printed lining that keeps the letter from showing through */}
      <Shape on={back} dots={body} fill={BLUE_D} stroke={INK} width={5} />
      {isOver && (
        <>
          <Shape on={flapAt} dots={flap} fill={PAPER} stroke={INK} width={5} />
          <Shape on={flapAt} dots={flapShape(4)} fill={BLUE} stroke={BLUE_D} width={1.2} />
          {HATCH.map((u) => <Shape key={u} on={flapAt} dots={[[u, 0], [u + 3, 0], [u + 33, DIP], [u + 30, DIP]]} within={flapShape(4)} fill={BLUE_L} opacity={0.55} />)}
          <Shape on={flapAt} dots={cutTo(flap, roundRect(0, 0, W, 5))} fill={INK} opacity={0.14} />
          <Shape on={flapAt} dots={flap} stroke={INK} width={5} />
        </>
      )}
      <Shape on={back} dots={roundRect(0, 0, W, 60)} within={body} fill={BLUE_D} />
      {HATCH.map((u) => <Shape key={u} on={back} dots={[[u, 0], [u + 3, 0], [u + 33, DIP], [u + 30, DIP]]} within={body} fill={BLUE} opacity={0.7} />)}
      <Stroke on={back} dots={[[R, 0], [W - R, 0]]} width={5} />

      {/* the letter: folded in three, so two creases run across it */}
      <Shape on={sheet} dots={letter} fill={PAPER} stroke={INK} width={4.4} />
      <Shape on={sheet} dots={roundRect(0, 36, LW, 76)} within={letter} fill="#F1F4F9" />
      <Shape on={sheet} dots={roundRect(LW - 6, 0, LW, LH)} within={letter} fill={PAPER_D} />
      {[36, 76].map((v) => <Stroke key={v} on={sheet} dots={[[1.6, v], [LW - 1.6, v]]} stroke="#C9D1DF" width={1.3} cap="butt" />)}
      <PrintedLines on={sheet} lines={[[12, 12, 42]]} stroke={INK} width={4.8} share={show(32)} />
      <PrintedLines on={sheet} lines={[[12, 20.4, 30]]} stroke={GREY} width={2.4} share={show(35)} />
      <PrintedLines on={sheet} lines={[[12, 29, 76], [12, 43.4, 84], [12, 50.6, 78], [12, 57.8, 50]]} stroke={GREY} width={2.8} share={show(38)} />
      <g opacity={soft(t, 40, 50)}>
        <RoundSeal on={sheet} u={110} v={17} r={12.4} size={0.7 + 0.3 * soft(t, 40, 56)} fill={BLUE} shade={BLUE_D} light={BLUE_L} teeth={18} line={2.6}>
          <path d="M-4.8 0.4 L-1.4 4 L5.2 -3.8" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </RoundSeal>
      </g>
      <Shape on={sheet} dots={letter} stroke={INK} width={4.4} />

      {/* the pocket: two side flaps, the bottom flap glued over them, its edge throws a thin shadow */}
      <Shape on={front} dots={pocket} fill={PAPER} stroke={INK} width={5} />
      <Shape on={front} dots={pocket} fill="#F6F8FB" />
      <Shape on={front} dots={cutTo(pocket, [[W / 2, 0], [W, 0], [W, H], [W / 2, H]])} fill={PAPER_D} />
      <path d={drawOn(front, bottomFlap.map(([u, v]): Dot => [u, v - 3.4]).concat([[W - 3, H - 2.6], [3, H - 2.6]]))} fill={INK} opacity="0.1" />
      <Shape on={front} dots={bottomFlap} fill={PAPER} />
      <Shape on={front} dots={[[W * 0.72, H], [W - 3, H], [W / 2 + 9, TOP + 6], [W / 2 + 5, TOP + 4]]} fill="#EEF1F7" />
      <Stroke on={front} dots={bottomFlap} width={2.6} />
      <Stroke on={front} dots={straight([12, 17], [32, 32], 2)} stroke={PAPER} width={2.4} />
      <Shape on={front} dots={pocket} stroke={INK} width={5} />

      {/* the closed flap lies on top until it has turned past the upright */}
      {!isOver && (
        <>
          <g transform="translate(0 2.6)" opacity={0.14 * (1 - open)}><path d={drawOn(flapAt, flap)} fill={INK} /></g>
          <Shape on={flapAt} dots={flap} fill={PAPER} stroke={INK} width={5} />
          <Shape on={flapAt} dots={cutTo(flap, [[W / 2, 0], [W, 0], [W, H], [W / 2, H]])} fill="#EEF1F7" />
          <Shape on={flapAt} dots={flap} stroke={INK} width={5} />
          <Stroke on={flapAt} dots={[[17, 5.6], [54, 5.6]]} stroke={PAPER_D} width={2} opacity={Math.max(0, 1 - open * 2.6)} />
        </>
      )}
      {/* new: a red dot on the corner, its shadow on the envelope */}
      {badge > 0 && (
        <g transform={`${layOn(front, W - 9, 7)} scale(${badge * (1 + Math.sin(t / 15) * 0.03)})`}>
          <circle cx="1.4" cy="2.2" r="13.6" fill={INK} opacity="0.2" />
          <circle r="12" fill={RED} stroke={INK} strokeWidth="4" />
          <path d={`M4.4 -8.9 A10 10 0 0 1 4.4 8.9 A13 13 0 0 0 4.4 -8.9 Z`} fill={RED_D} />
          <path d="M-7 -3.4 A7.8 7.8 0 0 1 -2.4 -7.4" fill="none" stroke="#FF8A8F" strokeWidth="2" strokeLinecap="round" />
          <path d={`${ring(0, 0, 3.8, 18).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ")} Z`} fill={PAPER} />
        </g>
      )}
    </g>
  );
};
