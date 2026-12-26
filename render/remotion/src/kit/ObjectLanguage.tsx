import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREY, INK, PAPER, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { lamp, toAndFro } from "./calm";

/**
 * Language: two speech cards, "Hello" and "Hallo", take turns in front. On the way they move clear of one another, one up,
 * one down, so that the order can change without the one showing through the other. Each card has a thickness, a tab with
 * its language, a loudspeaker whose waves come and go while it is in front; the small round sign turns with every change.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const BUBBLE = "M-66 -36 H66 Q77 -36 77 -25 V22 Q77 33 66 33 H-6 L-29 53 L-24 33 H-66 Q-77 33 -77 22 V-25 Q-77 -36 -66 -36 Z";
type CardProps = { label: string; tag: string; fill: string; shade: string; light: string; ink: string; front: number; side: 1 | -1; apart: number; t: number };
const Card: React.FC<CardProps> = ({ label, tag, fill, shade, light, ink, front, side, apart, t }) => {
  const scale = 0.84 + front * 0.16 - apart * 0.1;
  const [x, y] = [100 + side * (15 - front * 9), 92 + side * -(17 - front * 15) * (1 - apart) - side * 37 * apart];
  return (
    <g transform={`translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${scale.toFixed(4)})`} {...line}>
      <path d={BUBBLE} fill={shade} strokeWidth="5" transform="translate(2.4 3.4)" />
      <path d={BUBBLE} fill={fill} strokeWidth="5" />
      <path d="M57 -33.4 H66 Q74.4 -33.4 74.4 -25 V22 Q74.4 30.4 66 30.4 H57 Q62 -2 57 -33.4 Z" fill={shade} stroke="none" />
      <path d="M-24 -29.6 H30 M37 -29.6 h3" stroke={light} strokeWidth="3" />
      <text x="-12" y="15.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="45" fill={ink} stroke="none">{label}</text>
      {/* loudspeaker */}
      <g transform="translate(42 2)" stroke={ink} fill="none">
        <path d="M-9 -4 H-5 L1.6 -10 V10 L-5 4 H-9 Z" fill={ink} strokeWidth="2.4" />
        <path d="M6 -4.6 Q8.6 0 6 4.6" strokeWidth="2.6" opacity={0.35 + 0.65 * front * lamp(t, 40)} />
        <path d="M10 -8.4 Q14.6 0 10 8.4" strokeWidth="2.6" opacity={0.25 + 0.75 * front * lamp(t - 8, 40)} />
      </g>
      {/* tab with the language */}
      <rect x="-70" y="-47" width="38" height="21" rx="4.4" fill={INK} strokeWidth="3" /><rect x="-68.6" y="-45.6" width="35.2" height="18.2" rx="3.2" fill="none" stroke="#5E6878" strokeWidth="1.2" />
      <text x="-51" y="-31.2" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="14.6" fill={PAPER} stroke="none">{tag}</text>
    </g>
  );
};

export const LanguageObject: Draw = ({ t }) => {
  const swap = toAndFro(t, 60); // 0 = Hello in front, 1 = Hallo in front
  const apart = Math.sin(Math.PI * swap) ** 1.4;
  const hello = <Card key="hello" label="Hello" tag="EN" fill={BLUE} shade={BLUE_D} light={BLUE_L} ink={PAPER} front={1 - swap} side={-1} apart={apart} t={t} />;
  const hallo = <Card key="hallo" label="Hallo" tag="DE" fill={YELLOW} shade={YELLOW_D} light={YELLOW_L} ink={INK} front={swap} side={1} apart={apart} t={t} />;
  return (
    <>
      {swap < 0.5 ? [hallo, hello] : [hello, hallo]}
      <g transform="translate(168 170)" {...line}>
        <circle r="17.4" fill={GREY} strokeWidth="4" transform="translate(1.4 2)" /><circle r="17.4" fill={PAPER} strokeWidth="4" />
        <g transform={`rotate(${(swap * 180).toFixed(3)})`} fill="none" strokeWidth="3.2">
          <path d="M-9.4 -2.6 A9.8 9.8 0 0 1 8.4 -5 M9.4 2.6 A9.8 9.8 0 0 1 -8.4 5" />
          <path d="M9.6 -10.4 V-4 H3.4 M-9.6 10.4 V4 H-3.4" />
        </g>
      </g>
    </>
  );
};
