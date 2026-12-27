import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { blend, soft, toAndFro } from "./calm";
import { swell } from "./motion";
import { PrintedLines, Shape, Words } from "./PaperParts";
import { type Place, ring, roundRect } from "./paperShapes";
import { Own } from "./ownIds";

/**
 * Search: a page of job listings, a magnifying glass moves down over it and stops on the one that fits, which lights up
 * yellow and gets its tick. What is seen through the lens really is larger. Lens in a steel ring with a bevel, brass
 * collar, turned red handle with grooves.
 */
const plain: Place = (u, v) => [u, v];
const page = roundRect(20, 24, 150, 178, 9, 6);
const LINE_GREY = "#C2C9D6";
const ROW = { u: 28, wide: 114, high: 26, gap: 30.4, top: 52 };
const FOUND = 2; // the third row is the one that fits
const TITLES = [[52, 34], [40, 48], [56, 38], [36, 44]];
const SIGNS = [
  "M-3.4 -3 L-6 0 L-3.4 3 M3.4 -3 L6 0 L3.4 3 M1.2 -4.4 L-1.2 4.4", // code
  "M0 -4.6 V4.6 M-4.6 0 H4.6", // care
  "M-5 -1.6 H5 V4.4 H-5 Z M-2 -1.8 V-4.2 H2 V-1.8 M-5 1 H5", // briefcase
  "M-4.4 4.4 L1.4 -1.4 M0 -4.6 A3.6 3.6 0 0 0 4.6 0 L1.8 1 L-1 -1.8 Z", // wrench
];
const TILES = [SKY, "#FBD5D7", INK, "#D5F0E0"];
const SIGN_INK = [BLUE_D, RED, YELLOW, GREEN];

/** The page as it is printed; the lens shows it a second time, larger. */
const Listings: React.FC<{ hit: number; ticked: number }> = ({ hit, ticked }) => (
  <>
    <Shape on={plain} dots={page} fill={PAPER} />
    <Shape on={plain} dots={roundRect(20, 24, 150, 46)} within={page} fill={BLUE} />
    <Shape on={plain} dots={roundRect(20, 43, 150, 46)} within={page} fill={BLUE_D} />
    <rect x="28" y="29" width="92" height="11" rx="5.5" fill={PAPER} stroke={INK} strokeWidth="1.7" />
    <circle cx="34.6" cy="34" r="2.4" fill="none" stroke={INK} strokeWidth="1.4" /><path d="M36.4 35.9 l2 2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    <Words on={plain} u={41.6} v={37.9} size={8.6}>Jobs in Germany</Words>
    {[0, 1, 2].map((i) => <path key={i} d={`M129 ${31 + i * 3.6} h13`} stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" />)}
    {TITLES.map(([title, detail], i) => {
      const v = ROW.top + i * ROW.gap;
      const on = i === FOUND ? hit : 0;
      return (
        <g key={i}>
          <rect x={ROW.u} y={v} width={ROW.wide} height={ROW.high} rx="4.6" fill={blend(on, PAPER, YELLOW)} stroke={blend(on, LINE_GREY, INK)} strokeWidth={1.5 + on * 0.9} />
          {on > 0 && <path d={`M${ROW.u + 9} ${v + 2.8} H${ROW.u + 80}`} stroke={YELLOW_L} strokeWidth="1.8" strokeLinecap="round" opacity={on} />}
          <rect x={ROW.u + 5} y={v + 5} width="16" height="16" rx="3.6" fill={i === FOUND ? blend(on, "#FFE9B5", INK) : TILES[i]} stroke={INK} strokeWidth="1.5" />
          <path d={SIGNS[i]} transform={`translate(${ROW.u + 13} ${v + 13})`} fill="none" stroke={i === FOUND ? blend(on, YELLOW_D, YELLOW) : SIGN_INK[i]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <PrintedLines on={plain} lines={[[ROW.u + 27, v + 7.6, title]]} stroke={blend(on, "#7F899B", INK)} width={3.4} />
          <PrintedLines on={plain} lines={[[ROW.u + 33, v + 14, detail - 6]]} stroke={blend(on, LINE_GREY, "#6B4B00")} width={2} />
          <path d={`M${ROW.u + 28} ${v + 12.4} a1.8 1.8 0 0 1 3.2 1.4 q-0.4 1.2 -1.6 2.6 q-1.2 -1.4 -1.6 -2.6 a1.8 1.8 0 0 1 0 -1.4 Z`} fill={blend(on, GREY, RED)} />
          {[0, 1].map((k) => <rect key={k} x={ROW.u + 27 + k * 18} y={v + 18.2} width={14.4} height="4" rx="2" fill={blend(on, "#E6EAF1", PAPER)} />)}
          <path d={`M${ROW.u + 100} ${v + 5} h7.6 v10.4 l-3.8 -3 l-3.8 3 Z`} fill={i === FOUND ? blend(on, PAPER, RED) : PAPER} stroke={i === FOUND ? blend(on, GREY, INK) : GREY} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      );
    })}
    {ticked > 0 && (
      <g transform={`translate(${ROW.u + 2} ${ROW.top + FOUND * ROW.gap + 1}) scale(${(0.15 + 0.85 * ticked).toFixed(4)})`} opacity={Math.min(1, ticked * 90)}>
        <circle r="7.4" fill={GREEN} stroke={INK} strokeWidth="2.2" />
        <path d="M-3.2 0.2 L-0.9 2.6 L3.5 -2.6" fill="none" stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    )}
  </>
);

const LENS = 36;
const ZOOM = 1.32;
export const SearchObject: Draw = ({ t }) => {
  const p = soft(t, 4, 50);
  const drift = soft(t, 90, 120) * (toAndFro(t - 90, 90) - 0.5) * 5;
  const x = 72 + p * 46 + Math.sin(p * Math.PI * 2) * 10 + drift;
  const y = 78 + p * 48 + drift * 0.4;
  const hit = soft(t, 42, 60);
  const ticked = soft(t, 62, 80);
  const gleam = t > 70 ? swell(((t - 70) % 130) / 50) : 0;
  return (
    <>
      {/* two more pages below */}
      {[8, 4].map((step) => <Shape key={step} on={plain} dots={roundRect(20 + step, 24 + step, 150 + step, 178 + step, 9, 6)} fill={step > 4 ? PAPER_D : PAPER} stroke={INK} width={step > 4 ? 5 : 2.4} />)}
      <Shape on={plain} dots={page} fill={PAPER} stroke={INK} width={5} />
      <Listings hit={hit} ticked={ticked} />
      <Shape on={plain} dots={page} stroke={INK} width={5} />
      <g transform={`translate(${x.toFixed(3)} ${y.toFixed(3)})`}>
        <ellipse cx="5" cy="8" rx="41" ry="40" fill={INK} opacity="0.13" />
        {/* handle: neck, brass collar, grip with grooves */}
        <g transform="rotate(45)">
          <path d="M40 -4.6 H50 V-8 Q50 -9.6 52 -9.6 H82 Q89 -9.6 89 0 Q89 9.6 82 9.6 H52 Q50 9.6 50 8 V4.6 H40 Z" fill={INK} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M40 -4.6 H46 V4.6 H40 Z" fill="#C3CBD8" />
          <path d="M45.4 -6.4 H51.4 V6.4 H45.4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.6" /><path d="M46.4 2.4 H50.6 V5.6 H46.4 Z" fill={YELLOW_D} />
          <path d="M53.4 -8.4 H82 Q87.6 -8.4 87.6 0 Q87.6 8.4 82 8.4 H53.4 Z" fill={RED} />
          <path d="M53.4 3 H87 Q86 8.4 82 8.4 H53.4 Z" fill={RED_D} />
          {[61, 67, 73].map((u) => <path key={u} d={`M${u} -8.4 Q${u + 2.4} 0 ${u} 8.4`} fill="none" stroke={INK} strokeWidth="1.6" />)}
          <path d="M56 -5 H58 M64.4 -5 H65 M77 -5 H82" stroke="#FF8A8F" strokeWidth="2" strokeLinecap="round" />
        </g>
        <Own.clipPath id="search-lens"><circle r={LENS} /></Own.clipPath>
        <circle r={LENS + 4} fill={PAPER} stroke={INK} strokeWidth="9.6" />
        <Own.g clipPath="url(#search-lens)">
          <rect x={-LENS} y={-LENS} width={LENS * 2} height={LENS * 2} fill="#F3EEE9" />
          <g transform={`scale(${ZOOM}) translate(${(-x).toFixed(3)} ${(-y).toFixed(3)})`}>
            <Shape on={plain} dots={roundRect(28, 32, 158, 186, 9, 5)} fill={PAPER_D} stroke={INK} width={3.6} />
            <Listings hit={hit} ticked={ticked} />
            <Shape on={plain} dots={page} stroke={INK} width={3.8} />
          </g>
          <circle r={LENS} fill={BLUE_L} opacity="0.13" />
          <path d={`M${-52 + gleam * 30} 40 L${-12 + gleam * 30} -44 H${2 + gleam * 30} L${-38 + gleam * 30} 40 Z`} fill={PAPER} opacity={0.14 + 0.22 * gleam} />
        </Own.g>
        <Shape on={plain} dots={ring(0, 0, LENS + 2.6, 48)} stroke="#C3CBD8" width={3.4} />
        <path d="M27.4 27.4 A38.7 38.7 0 0 1 -14 36.1" fill="none" stroke={GREY} strokeWidth="3.4" />
        <circle r={LENS} fill="none" stroke={INK} strokeWidth="1.8" />
        <path d="M-27 -13 A30 30 0 0 1 -10 -28.4" fill="none" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" /><path d="M-3.6 -29.9 h0.1" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" />
      </g>
    </>
  );
};
