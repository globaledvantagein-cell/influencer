import type { ReactNode } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Loft, Rod, type Pt, type Tones, Turned3, type V, createView, mul, range, roundedRect } from "./officeSpace";
import { Label, type Plane, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { barAt, cardAt, pressAt, rightAt, tickAt, wordAt } from "./languageappMotion";

/**
 * Tablet on a stand with a vocabulary exercise: der, die or das? The right answer turns green, then comes the next card.
 * Sources: briefs/languageapp.md. x to the right, y away from us, z up from the desk; the glass leans back.
 */
const DARK: Tones = { fill: "#2A313C", shade: "#171B22", light: "#4B5667" };
const METAL: Tones = { fill: "#C6CFDB", shade: "#8C98AB", light: "#F1F5FA" };
const DESK: Tones = { fill: "#D79A5B", shade: "#9C6431", light: "#EDBE88" };
const CUP: Tones = { fill: "#F3694A", shade: "#B43F26", light: "#FF9D82" };
const PAPER: Tones = { fill: "#F2EEE4", shade: "#C9C2B2", light: "#FFFFFF" };
const COVER: Tones = { fill: "#3F6FE0", shade: "#2747A0", light: "#86A8F5" };
const [GREEN, BLUE, SCREEN] = ["#2EBB6A", "#3F6FE0", "#E6EEFB"];
const [WIDE, TALL, THICK, LEAN] = [142, 104, 5, 17];
const Q = (LEAN * Math.PI) / 180;
const UP: V = [0, Math.sin(Q), Math.cos(Q)];
const FOOT: V = [0, -6, 9]; // lower edge of the glass
const CARD = { x: -28, y: 47, wide: 68, high: 66 };
const [BUTTON_X, BUTTON_WIDE, BUTTON_HIGH] = [36.5, 47, 16.4];
const ARTICLES = ["der", "die", "das"];

type Draws = (on: Plane) => ReactNode;
/** Pictures round (0, 0), about 40 wide and 34 high. */
const Train: Draws = (on) => (
  <>
    <path d={on.lines([[-13, -17, 13, -17]])} fill="none" {...line(2.2, "#6B7688")} />
    <path d={on.round(-14, -14, 14, 16, 7)} fill="#E5483C" {...line(2)} />
    <path d={on.round(-10.6, -1, -1, 9.6, 2)} fill="#BFE4FA" {...line(1.4)} />
    <path d={on.round(1, -1, 10.6, 9.6, 2)} fill="#BFE4FA" {...line(1.4)} />
    <path d={on.path([[-13.2, -4], [13.2, -4], [13.2, -7], [-13.2, -7]])} fill="#FFFFFF" />
    <path d={[-8.4, 8.4].map((x) => on.circle(x, -10, 1.9, 0, 28)).join(" ")} fill="#FFD23F" {...line(1.1)} />
    <path d={on.lines([[-4, 12.8, 4, 12.8]])} fill="none" {...line(1.7, "#FFD23F")} />
  </>
);
const Door: Draws = (on) => (
  <>
    <path d={on.rect(-14, -17, 14, 17)} fill="#F6E3C4" {...line(2)} />
    <path d={on.rect(-10, -17, 10, 13.4)} fill="#3E9C8F" {...line(1.7)} />
    <path d={on.rect(-6.4, 1, 6.4, 9.6)} fill="#BFE4FA" {...line(1.2)} />
    <path d={on.rect(-6.4, -13, 6.4, -4.6)} fill="#2F7E73" {...line(1.2)} />
    <path d={on.lines([[4.4, -1.8, 7.6, -1.8]])} fill="none" {...line(1.9, "#FFD23F")} />
    <path d={on.lines([[-19, -17, 19, -17]])} fill="none" {...line(2)} />
  </>
);
const House: Draws = (on) => (
  <>
    <path d={on.rect(7, 6, 11.4, 16)} fill="#B9583C" {...line(1.6)} />
    <path d={on.rect(-13, -17, 13, 2)} fill="#FFE9C2" {...line(2)} />
    <path d={on.path([[-18, 1], [18, 1], [0, 17]])} fill="#E5483C" {...line(2)} />
    <path d={on.rect(-3.6, -17, 3.6, -5)} fill="#B8733A" {...line(1.5)} />
    <path d={[-8.6, 8.6].map((x) => on.rect(x - 2.6, -9.4, x + 2.6, -3.4)).join(" ")} fill="#BFE4FA" {...line(1.2)} />
    <path d={on.lines([[-19, -17, 19, -17]])} fill="none" {...line(2)} />
  </>
);
const WORDS: { noun: string; article: number; picture: Draws }[] = [
  { noun: "Zug", article: 0, picture: Train },
  { noun: "Tür", article: 1, picture: Door },
  { noun: "Haus", article: 2, picture: House },
];

export const LanguageappObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 17, pitch: 20, far: 900, look: [0, 0, 46], at: [101, 99], zoom: 1.1 });
  const desk = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const glass = createPlane(view, FOOT, [1, 0, 0], UP);
  const body = roundedRect(WIDE, TALL, 8, 20);
  const { noun, article, picture } = WORDS[wordAt(t)];
  const [flat, press, right, tick, bar] = [cardAt(t), pressAt(t), rightAt(t), tickAt(t), barAt(t)];
  const card = createPlane(view, glass.at(CARD.x, CARD.y, 0.02), [flat, 0, 0], UP); // turns about its upright middle
  const [w, h] = [CARD.wide / 2, CARD.high / 2];
  const end = -46 + 86 * Math.max(0.05, bar);

  return (
    <g transform={`translate(0 ${(groundShift(view, [76, -38, -7]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-76, 76]} y={[-38, 34]} tones={DESK} high={7} />
      <path d={desk.lines([[-72, -6, -54, -6], [-20, -31, 28, -31], [60, 2, 72, 2], [-72, 14, -40, 14], [50, 22, 72, 22], [36, -20, 46, -20]])} fill="none" {...line(1, "#C98B4C")} />

      {/* stand: foot, arm, lip */}
      <Cast view={view} points={[[-64, 0, 0], [70, 0, 0], [70, 24, 0], [-64, 24, 0]]} opacity={0.2} />
      <Loft view={view} rings={[0, 3].map((z) => roundedRect(76, 42, 9, 8).map(([x, y]): V => [x - 40, y - 19, z]))} tones={METAL} outer={3.4} inner={1.1} />
      <Rod view={view} from={[0, 20, 3]} to={[0, 22, 52]} r={5} tones={METAL} outer={3.4} inner={0} />
      <Box view={view} from={[-27, -9, 3]} to={[27, 0, 8]} tones={METAL} outer={2.8} inner={1} />
      {/* tablet */}
      <Loft view={view} rings={[-THICK, 0].map((out) => body.map(([x, y]) => glass.at(x - WIDE / 2, y, out)))} tones={DARK} caps={{ to: "#171B22" }} outer={5} inner={1.6} />
      <path d={glass.round(-WIDE / 2 + 5, 5, WIDE / 2 - 5, TALL - 5, 4.4)} fill={SCREEN} />
      <path d={glass.circle(0, TALL - 2.5, 0.8, 0, 20)} fill="#5B6880" />

      {/* head: cross to leave, bar, star */}
      <path d={glass.lines([[-60.5, 87.2, -55.5, 92.2], [-60.5, 92.2, -55.5, 87.2]])} fill="none" {...line(1.9, "#8492A8")} />
      <path d={glass.round(-48, 86.6, 42, 92.8, 3)} fill="#C5D2E6" {...line(1.2)} />
      <path d={glass.round(-47.2, 87.4, Math.max(-41, end + 1.4), 92, 2.3)} fill={GREEN} />
      <path d={glass.path(range(10).map((i): Pt => { const q = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 2.5 : 5.4; return [54.4 + Math.cos(q) * r, 89.6 + Math.sin(q) * r]; }))} fill="#FFC53D" {...line(1.4)} />

      {/* card */}
      <path d={card.round(-w + 1.6, -h - 1.8, w + 1.6, h - 1.8, 5)} fill="#B9C8DF" />
      <path d={card.round(-w, -h, w, h, 5)} fill="#FFFFFF" {...line(0.8 + 0.9 * Math.min(1, flat * 3))} />
      {flat > 0.16 && <>
      {picture(createPlane(view, card.at(0, 11), mul(card.u, 0.86), mul(card.v, 0.86)))}
      <path d={card.lines([[-w + 5, -11.4, w - 5, -11.4]])} fill="none" {...line(0.9, "#D3DCEA")} />
      <path d={card.round(-30, -28, -7.4, -15.6, 2.4)} fill={blend(right, "#EDF2FA", "#CFF3DE")} {...line(1.3, blend(right, "#93A2B8", "#1E8F4E"))} />
      {right > 0.01 ? <Label on={card} x={-18.7} y={-21.8} size={12.4} fill="#14713C" opacity={right}>{ARTICLES[article]}</Label> : <path d={card.lines([[-23.6, -24.6, -13.8, -24.6]])} fill="none" {...line(1.3, "#93A2B8")} />}
      <Label on={card} x={13.4} y={-21.8} size={14} fill={INK}>{noun}</Label>
      </>}

      {/* answers */}
      {ARTICLES.map((word, i) => {
        const isRight = i === article;
        const [y, down] = [70.4 - i * 23.2, isRight ? press * 1.7 : 0];
        const green = isRight ? right : 0;
        return (
          <g key={word}>
            <path d={glass.round(BUTTON_X - BUTTON_WIDE / 2, y - BUTTON_HIGH / 2 - 2.6, BUTTON_X + BUTTON_WIDE / 2, y + BUTTON_HIGH / 2 - 2.6, 5)} fill={blend(green, "#9FB2CE", "#1A7A42")} {...line(1.7)} />
            <path d={glass.round(BUTTON_X - BUTTON_WIDE / 2, y - BUTTON_HIGH / 2 - down, BUTTON_X + BUTTON_WIDE / 2, y + BUTTON_HIGH / 2 - down, 5)} fill={blend(green, "#FFFFFF", GREEN)} {...line(1.7)} />
            <Label on={glass} x={BUTTON_X - 5 * (isRight ? tick : 0)} y={y - down} size={13.6} fill={blend(green, INK, "#0B3A1F")}>{word}</Label>
            {isRight && tick > 0.02 && <path d={glass.path(TICK.map(([a, b]) => [BUTTON_X + 13.4 + a * 5.4 * tick, y - down + b * 5.4 * tick]), true)} fill="none" {...line(2.4 * tick, "#FFFFFF")} />}
          </g>
        );
      })}
      {/* two hooks of the stand hold the lower rim */}
      {[-17, 17].map((x) => <Box key={x} view={view} from={[x - 5.4, -12, 3]} to={[x + 5.4, -8.4, 12.4]} tones={METAL} outer={2.8} inner={0} />)}

      {/* exercise book with pencil, cup */}
      <Cast view={view} points={[[-68, -30, 0], [-33, -30, 0], [-33, -9, 0], [-68, -9, 0]]} />
      <Box view={view} from={[-69, -31, 0]} to={[-37, -11, 2.8]} tones={PAPER} faces={{ c1: COVER.fill }} outer={2.8} inner={1} />
      <path d={createPlane(view, [-53, -21, 2.85], [1, 0, 0], [0, 1, 0]).round(-9, -4.4, 9, 5.6, 1.4)} fill="#FFFFFF" {...line(1)} />
      <path d={createPlane(view, [-53, -21, 2.85], [1, 0, 0], [0, 1, 0]).lines([[-5.4, 2.4, 5.4, 2.4], [-5.4, -1.2, 2, -1.2]])} fill="none" {...line(0.9, BLUE)} />
      <Cast view={view} points={ringPoints(67, -25, 7.6)} />
      <Turned3 view={view} foot={[64.6, -28, 0]} shape={[[0, 6.4], [9.4, 7]]} tones={CUP} caps={{ to: "#FFF4E2" }} outer={3} inner={1.2} n={52} />
      <path d={createPlane(view, [64.6, -28, 9.45], [1, 0, 0], [0, 1, 0]).circle(0, 0, 5.3, 0, 48)} fill="#6B3A1C" {...line(0.9)} />
    </g>
  );
};
const ringPoints = (x: number, y: number, r: number): V[] => range(28).map((i) => [x + Math.cos((i / 28) * 2 * Math.PI) * r, y + Math.sin((i / 28) * 2 * Math.PI) * r, 0]);
