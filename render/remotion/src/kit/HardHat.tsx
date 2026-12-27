import React from "react";
import { INK, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";

/** A safety helmet from the side, its front to the right; (0, 0) is the middle of its foot, 58 wide and 33 high. */
export const HardHat: React.FC<{ fill?: string; dark?: string; light?: string }> = ({ fill = YELLOW, dark = YELLOW_D, light = YELLOW_L }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="2" cy="0.6" rx="29" ry="3.4" fill={INK} opacity="0.24" />
    {/* band and lining under the shell */}
    <path d="M-20 -7 H17 L14 -1.6 Q0 1.4 -17 -1.6 Z" fill="#3B414E" stroke={INK} strokeWidth="2.2" /><path d="M-15 -4 H10" stroke="#7D8798" strokeWidth="1.3" />
    <path d="M-23.6 -7 Q-25 -30 -2 -32.4 Q21 -31.4 21.4 -7.6 Q0 -3.4 -23.6 -7 Z" fill={fill} stroke={INK} strokeWidth="3.6" />
    <path d="M7 -30 Q19.8 -25 19.7 -8.8 Q14 -7.6 9 -7.2 Q14 -20 7 -30 Z" fill={dark} />
    {/* ridge over the middle and one on each side */}
    <path d="M-6.6 -30.4 Q-1.6 -36.6 3.6 -30.6 Q9.4 -20 7.4 -7.2 Q1 -6 -4.4 -6.4 Q-9.8 -19 -6.6 -30.4 Z" fill={fill} stroke={INK} strokeWidth="2" /><path d="M2.4 -29.6 Q7.4 -19 5.8 -8.2 Q3.6 -7.8 1.6 -7.8 Q4.4 -20 0 -31.6 Q1.4 -31.4 2.4 -29.6 Z" fill={dark} />
    <path d="M-4.4 -28 Q-7 -19 -4 -9" fill="none" stroke={light} strokeWidth="2" /><path d="M-15.6 -24 Q-19.6 -18 -19.6 -11.6" fill="none" stroke={light} strokeWidth="2.6" /><path d="M-12.4 -9.4 Q-14 -18 -11.6 -26" fill="none" stroke={dark} strokeWidth="1.4" />
    {/* rim with its peak, slot for ear muffs, air holes */}
    <path d="M-25.6 -9.4 Q0 -3.6 21 -10.4 Q31.4 -10 33.4 -5.2 Q33 -3 29.4 -3.4 Q18 -5 1 -2 Q-14 -1.2 -26 -4.4 Q-28.4 -7.4 -25.6 -9.4 Z" fill={fill} stroke={INK} strokeWidth="2.8" />
    <path d="M22 -8.6 Q29.4 -8.4 31.4 -5.4 Q22 -6.4 9 -4.6 Q17 -6.4 22 -8.6 Z" fill={dark} /><path d="M-23.4 -7.4 Q-10 -4 1 -5" fill="none" stroke={light} strokeWidth="1.5" />
    <path d="M-17 -11.6 H-13.4" stroke={INK} strokeWidth="2" /><circle cx="12.6" cy="-20" r="1" fill={INK} /><circle cx="14" cy="-16.4" r="1" fill={INK} />
  </g>
);
