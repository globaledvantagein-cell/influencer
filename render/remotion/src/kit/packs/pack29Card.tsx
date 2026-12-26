import React from "react";
import { FONT } from "../theme";
import { INK } from "../vfxTools";
import { n2, plate } from "./pack29Page";

/** The small job card of pack 29: a header with a briefcase, lines, a pin with a city, a tick. Neutral words only. */
export const CITIES = ["BERLIN", "HAMBURG", "MÜNCHEN", "KÖLN", "LEIPZIG", "FRANKFURT", "STUTTGART", "DRESDEN"] as const;
export const TONES = [["#22A05A", "#17804A"], ["#1F6FEB", "#1554C0"], ["#FFC53D", "#E0A211"], ["#DD1F26", "#A8141A"], ["#7A5AE0", "#5638B0"]] as const;
export const LETTERS = { fontFamily: FONT.display, fontWeight: 700, stroke: "none" } as const;
export const CARD = { w: 176, h: 122 } as const;

export const BRIEFCASE = "M-13 -7h26a3 3 0 0 1 3 3v15a3 3 0 0 1 -3 3h-26a3 3 0 0 1 -3 -3v-15a3 3 0 0 1 3 -3ZM-5 -7v-4a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v4M-16 2h32M0 0v5";
export const PIN = "M0 13C-9 2 -10 -1 -10 -5A10 10 0 0 1 10 -5C10 -1 9 2 0 13Z";

/** `shown` = how much of its writing can be read. Drawn round its own middle, 176 x 122. */
export const JobCard: React.FC<{ n: number; shown?: number; tick?: number; tone?: number }> = ({ n, shown = 1, tick = 1, tone = 0 }) => {
  const [main, dark] = TONES[tone];
  const { w, h } = CARD;
  return (
    <g stroke={INK}>
      <path d={plate(5, 8, w, h, 18)} fill={INK} stroke="none" fillOpacity="0.2" />
      <path d={plate(0, 0, w, h, 18)} fill="#FFFFFF" strokeWidth="5" />
      <path d={`M${-w / 2 + 2.5} ${-h / 2 + 36}v-18a15.5 15.5 0 0 1 15.5 -15.5h${w - 36}a15.5 15.5 0 0 1 15.5 15.5v18Z`} fill={main} stroke="none" />
      <path d={`M${-w / 2 + 2.5} ${-h / 2 + 36}h${w - 5}`} stroke={dark} strokeWidth="4" />
      {shown > 0.01 && (
        <g opacity={n2(shown)}>
          <path d={BRIEFCASE} transform={`translate(${-w / 2 + 28} ${-h / 2 + 19}) scale(0.8)`} fill="#FFE08A" strokeWidth="3" strokeLinejoin="round" />
          <text x={-w / 2 + 50} y={-h / 2 + 30} fontSize="28" fill={tone === 2 ? INK : "#FFFFFF"} letterSpacing="2" {...LETTERS}>JOB</text>
          <path d={`M${-w / 2 + 18} -12h${64 + ((n * 23) % 40)}M${-w / 2 + 18} 2h${46 + ((n * 37) % 44)}`} stroke="#B9C2D3" strokeWidth="7" strokeLinecap="round" />
          <path d={PIN} transform={`translate(${-w / 2 + 26} 36) scale(0.95)`} fill="#DD1F26" strokeWidth="3" />
          <circle cx={-w / 2 + 26} cy="31" r="3.4" fill="#FFFFFF" stroke="none" />
          <text x={-w / 2 + 43} y="46" fontSize="27" fill={INK} {...LETTERS}>{CITIES[n % CITIES.length]}</text>
        </g>
      )}
      {tick > 0.01 && (
        <g transform={`translate(${w / 2 - 12} ${-h / 2 + 12}) scale(${n2(tick)})`}>
          <circle r="17" fill="#22A05A" strokeWidth="4.5" /><path d="M-7.500 0.500l5 5.500l10 -11" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
};
