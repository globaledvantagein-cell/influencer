import React from "react";
import { blend, lamp, soft, toAndFro } from "./calm";
import { frontWall, rect, sideWall, tonesOf } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, type Place, createTurn, createView, layOn, ring, roundRect } from "./paperShapes";
import { Block, Line, Plate } from "./SolidParts";
import { growFrom, growUp } from "./solidShapes";

/**
 * Language: over a thick dictionary two speech bubbles, "Hello" and "Hallo", take turns in front. On the way one passes
 * above and one below, so that neither shows through the other. Each bubble is a solid plate with a tab for its language
 * and a loudspeaker whose waves come and go while it is in front; the two arrows on the book turn with every change.
 */
const at = createView({ tilt: 24, far: 700, at: [93, 179], turn: 24 });
const BOOK = { x0: -66, x1: 60, y0: 0, y1: 54, high: 22 };
const f = (n: number) => n.toFixed(2);

/** Speech bubble round (0, 0): round corners, the tail at the bottom left. */
const BUBBLE: Dot[] = (() => {
  const box = roundRect(-64, -26, 64, 26, 11, 6);
  const lowerRight = box.slice(0, 21); // from the left of the top round to the end of the lower right corner
  return [...lowerRight, [-20, 26], [-34, 25.9], [-45, 40], [-41, 26], ...box.slice(21)];
})();

/** The other one speaks from the other side: tail and tab on the right. */
const MIRRORED: Dot[] = BUBBLE.map(([u, v]): Dot => [-u, v]).reverse();

type BubbleProps = { side: 1 | -1; label: string; tag: string; fill: string; dark: string; light: string; ink: string; front: number; spot: [x: number, y: number, z: number]; yaw: number; t: number };
const Bubble: React.FC<BubbleProps> = ({ side, label, tag, fill, dark, light, ink, front, spot: [x, y, z], yaw, t }) => {
  const turn = createTurn({ at: [100, 78], yaw, pitch: -4, far: 560 });
  const on = (u: number, v: number, w = 0): Dot => turn(u + x, v + y, w + z);
  const face: Place = (u, v) => on(u, v, 5);
  const wave = (r: number) => Array.from({ length: 9 }, (_, i): Dot => { const a = ((-46 + (i * 92) / 8) * Math.PI) / 180; return face(43 + Math.cos(a) * r, 1 + Math.sin(a) * r); });
  return (
    <>
      <Plate on={on} dots={side > 0 ? BUBBLE : MIRRORED} back={-5} front={5} fill={fill} dark={dark} line={5} slices={7}>
        <Line dots={[[52, -24.6], ...roundRect(-62.6, -24.6, 62.6, 24.6, 10, 6).slice(7, 21), [52, 24.6]].map(([u, v]) => face(u, v))} fill={dark} opacity={0.55} />
        <Line dots={[[-20, -21], [14, -21]].map(([u, v]) => face(u, v))} isOpen stroke={light} width={2.6} /><Line dots={[[20, -21], [22, -21]].map(([u, v]) => face(u, v))} isOpen stroke={light} width={2.6} />
      </Plate>
      <g transform={layOn(face, -12, 14.6)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="42" fill={ink}>{label}</text></g>
      {/* loudspeaker */}
      <Line dots={[[33, -3], [37, -3], [43, -8.6], [43, 10.6], [37, 5], [33, 5]].map(([u, v]) => face(u, v))} fill={ink} stroke={ink} width={2} />
      {[5, 9.4].map((r, i) => <Line key={r} dots={wave(r)} isOpen stroke={ink} width={2.4} opacity={0.3 + 0.7 * front * lamp(t - i * 9, 48)} />)}
      {/* tab with the language, a small plate of its own */}
      <Plate on={on} dots={roundRect(-side * 44 - 16, -37, -side * 44 + 16, -18, 4, 4)} back={4} front={9} fill={INK} dark={INK} line={2} slices={3} />
      <Line dots={roundRect(-side * 44 - 14.4, -35.4, -side * 44 + 14.4, -19.6, 3, 4).map(([u, v]) => on(u, v, 9))} stroke="#7F8AA2" width={1.1} />
      <g transform={layOn((u, v) => on(u, v, 9), -side * 44, -22.6)}><text textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="13.4" fill={PAPER}>{tag}</text></g>
    </>
  );
};

/** The dictionary lies with its spine to us; ribbon, bands on the spine, two arrows on the cover. */
const Book = ({ swap, t }: { swap: number; t: number }) => {
  const { x0, x1, y0, y1, high } = BOOK;
  const [spine, head] = [frontWall(at, y0), sideWall(at, x1)];
  const cover = tonesOf(RED, RED_D, "#F4767B");
  const lid = (u: number, v: number): Dot => at((x0 + x1) / 2 + u, (y0 + y1) / 2 + v, high);
  const angle = swap * Math.PI;
  const arrow = (from: number) => {
    const spot = (a: number, r: number) => lid(Math.cos(a) * r, Math.sin(a) * r);
    const arc = Array.from({ length: 17 }, (_, i) => from + angle + (i / 16) * 2.05);
    const end = arc[16];
    return <React.Fragment key={from}><Line dots={arc.map((a) => spot(a, 11.6))} isOpen stroke={INK} width={2} cap="butt" /><Line dots={[spot(end - 0.04, 6.6), spot(end + 0.74, 11.6), spot(end - 0.04, 16.6)]} fill={INK} /></React.Fragment>;
  };
  const sway = Math.sin(t / 25) * 1.2;
  return (
    <>
      <Line dots={[at(x0 - 3, y0 - 3), at(x1 + 6, y0 - 3), at(x1 + 9, y1 - 6), at(x0 + 2, y1)]} fill={INK} opacity={0.18} />
      {/* the closed book: cover, spine, and at the head the pages between the two boards */}
      <Block on={at} at={[x0, y0, 0]} size={[x1 - x0, y1 - y0, high]} tones={cover} line={4.4} inner={2} />
      <Line dots={rect(head, y0 + 5, 3.4, y1 - 2.6, high - 3.4)} fill="#F4EFE4" stroke={INK} width={1.6} /><Line dots={rect(head, y0 + 5.6, high - 6.4, y1 - 3.2, high - 4)} fill="#CFC3A6" />
      {[5.6, 7.8, 10, 12.2, 14.4].map((z) => <Line key={z} dots={[head(y0 + 6.4, z), head(y1 - 4, z)]} isOpen stroke="#BFB295" width={0.8} />)}
      <Line dots={rect(spine, x0 + 1, 1, x1 - 1, 5)} fill={RED_D} /><Line dots={[spine(x0 + 11, high - 2.6), spine(x1 - 26, high - 2.6)]} isOpen stroke="#F4767B" width={1.4} />
      {[x0 + 4, x0 + 7.4, x1 - 7.4, x1 - 4].map((x) => <Line key={x} dots={[spine(x, 0.8), spine(x, high - 0.8)]} isOpen stroke={YELLOW} width={1.9} cap="butt" />)}<Line dots={rect(spine, x0, 0, x1, high)} stroke={INK} width={2} />
      <g transform={layOn((u, v) => spine(u, -v), (x0 + x1) / 2, -6.4)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="13" letterSpacing="0.2" fill={PAPER}>Deutsch – Englisch</text></g>
      {/* cover: a gold line round it, the two arrows on a round label */}
      <Line dots={[at(x0 + 5, y0 + 5, high), at(x1 - 5, y0 + 5, high), at(x1 - 5, y1 - 5, high), at(x0 + 5, y1 - 5, high)]} stroke={YELLOW} width={1.3} />
      <Line dots={ring(0, 0, 20.4).map(([u, v]) => lid(u, v))} fill={PAPER} stroke={INK} width={2.4} />{arrow(0.15)}{arrow(0.15 + Math.PI)}
      {/* ribbon that hangs out of the pages, with a cut end */}
      <Line dots={[head(24, 12), head(33.6, 12), head(34 + sway, -4), head(29.2 + sway, -1), head(24.4 + sway, -4)]} fill={BLUE} stroke={INK} width={1.2} />
    </>
  );
};

export const LanguageObject: Draw = ({ t }) => {
  const swap = toAndFro(t - 26, 74); // 0 = Hello in front, 1 = Hallo in front
  const angle = swap * Math.PI;
  const [book, first, second] = [soft(t, 0, 18), soft(t, 8, 26), soft(t, 22, 39)];
  const yaw = Math.sin(t / 53) * 5;
  /* they go round one another: in front low, behind high; side by side they pass above and below */
  const place = (side: 1 | -1): [number, number, number] => {
    const near = side * Math.cos(angle); // 1 in front, -1 behind
    const apart = Math.sin(angle);
    return [-near * 7 + side * -2, near * 9 - side * apart * 31 - 4, near * 26];
  };
  const [hello, hallo] = [place(1), place(-1)];
  const cards = [
    <g key="hello" {...growFrom(first, 60, 128)}><Bubble side={1} label="Hello" tag="EN" fill={BLUE} dark={BLUE_D} light={BLUE_L} ink={PAPER} front={1 - swap} spot={hello} yaw={yaw} t={t} /></g>,
    <g key="hallo" {...growFrom(second, 104, 78)}><Bubble side={-1} label="Hallo" tag="DE" fill={YELLOW} dark={blend(0.2, YELLOW_D, INK)} light={YELLOW_L} ink={INK} front={swap} spot={hallo} yaw={yaw} t={t} /></g>,
  ];
  return (
    <>
      <g {...growUp(book, Number(f(at(0, 0)[1])))}><Book swap={swap} t={t} /></g>
      {swap < 0.5 ? [cards[1], cards[0]] : cards}
    </>
  );
};
