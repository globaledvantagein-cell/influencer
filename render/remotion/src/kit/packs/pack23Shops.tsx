import React from "react";
import { FONT } from "../theme";
import { INK, mix, range } from "../vfxTools";
import { box, ellipse, fine, poly, type Spot } from "./pack23Stage";
import { blend, bump, soft } from "./softMotion";

/** Five places of work for `hiringStreet`, each 470 wide with its foot at 0 and its own small working life. */
export const Ink: React.FC<{ d: string; fill?: string; w?: number }> = ({ d, fill = "none", w = 4 }) => <path d={d} fill={fill} stroke={INK} strokeWidth={w} />;
export const Lines: React.FC<{ d: string; color?: string; w?: number; o?: number }> = ({ d, color = INK, w = 2.4, o }) => <path d={d} fill="none" stroke={color} strokeWidth={w} opacity={o} />;
export const Word: React.FC<{ x: number; y: number; size: number; color?: string; children: string; spacing?: number }> = ({ x, y, size, color = INK, children, spacing = 3 }) => <text x={x} y={y} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={size} letterSpacing={spacing} fill={color}>{children}</text>;

const Windows: React.FC<{ at: Spot[]; w: number; h: number; pane?: string }> = ({ at, w, h, pane = "#BFDDF8" }) => (
  <>
    <Ink d={at.map(([x, y]) => box(x - 5, y - 5, w + 10, h + 10)).join("")} fill="#fff" w={3} /><Ink d={at.map(([x, y]) => box(x, y, w, h)).join("")} fill={pane} w={2.4} />
    <Lines d={at.map(([x, y]) => `M${fine(x + w / 2)} ${fine(y)}v${fine(h)}M${fine(x)} ${fine(y + h * 0.36)}h${fine(w)}`).join("")} />
    <Lines d={at.map(([x, y]) => `M${fine(x + 6)} ${fine(y + h * 0.3)}L${fine(x + w * 0.4)} ${fine(y + 5)}`).join("")} color="#fff" w={4} />
    <Ink d={at.map(([x, y]) => box(x - 9, y + h + 4, w + 18, 7)).join("")} fill="#D8CAB2" w={2.6} />
  </>
);
const Flowers: React.FC<{ at: Spot[]; w: number }> = ({ at, w }) => (
  <>
    <Ink d={at.map(([x, y]) => `M${x} ${y}${range(5).map(() => `q${fine(w / 10)} -15 ${fine(w / 5)} 0`).join("")}v7h${-w}Z`).join("")} fill="#2FA866" w={2.4} />
    <path d={at.map(([x, y]) => range(6).map((i) => ellipse(x + (w * (i + 0.5)) / 6, y - 6 - (i % 2) * 4, 4)).join("")).join("")} fill="#DD1F26" />
  </>
);
/** Striped awning whose hem moves in the wind. */
const Awning: React.FC<{ x: number; y: number; w: number; tone: string; t: number }> = ({ x, y, w, tone, t }) => {
  const [n, deep] = [8, 40];
  const s = w / n;
  const strip = (i: number) => `M${fine(x + i * s)} ${y}h${fine(s)}L${fine(x + (i + 1) * s + mix(-9, 9, (i + 1) / n))} ${y + deep}q${fine(-s / 2 - 1)} ${fine(17 + Math.sin(t / 16 + i * 0.8) * 1.6)} ${fine(-s - 18 / n)} 0Z`;
  const all = range(n).map(strip);
  return <><Ink d={all.join("")} fill="#fff" w={5} /><path d={all.filter((_, i) => i % 2 === 0).join("")} fill={tone} /><Lines d={`${all.join("")}M${x - 9} ${y + deep}h${w + 18}`} w={2.6} /></>;
};
const pretzel = "M494 -188C478 -204 486 -232 504 -230C520 -228 520 -204 494 -184M530 -188C546 -204 538 -232 520 -230C504 -228 504 -204 530 -184M494 -188Q512 -178 530 -188";

type Shop = React.FC<{ t: number }>;
const Bakery: Shop = ({ t }) => {
  // the baker's peel pushes a tray into the oven and takes it out again, baked
  const push = bump(t % 170, 10, 160);
  const glow = 0.5 + 0.5 * Math.sin(t / 11);
  return (
    <>
      <Ink d={poly([[-12, -304], [30, -392], [440, -392], [482, -304]])} fill="#D9523A" /><Lines d={range(4).map((r) => `M${4 + r * 9} ${-320 - r * 19}${range(28 - r).map(() => "q4 6 8 0t8 0").join("")}`).join("")} color="#A83A2A" w={2.2} />
      <Ink d={poly([[196, -330], [196, -366], [235, -396], [274, -366], [274, -330]])} fill="#FFF1CF" /><Ink d={poly([[184, -360], [235, -404], [286, -360], [278, -352], [235, -388], [192, -352]])} fill="#B5453A" /><Windows at={[[219, -364]]} w={32} h={28} />
      <Ink d={box(0, -306, 470, 306)} fill="#FFE9BE" /><Ink d={box(-8, -314, 486, 14)} fill="#fff" />
      <Windows at={[[44, -276], [150, -276], [256, -276], [362, -276]]} w={56} h={56} /><Flowers at={[[38, -210], [144, -210], [250, -210], [356, -210]]} w={68} />
      <Ink d={box(-3, -192, 476, 40)} fill="#7A4A26" /><Word x={170} y={-161} size={33} color="#FFE08A" spacing={7}>BÄCKEREI</Word>
      {/* shop window: shelves with bread, the oven with its fire */}
      <Ink d={box(26, -128, 292, 104)} fill="#FFD98A" /><Ink d={box(222, -110, 86, 86)} fill="#8B94A8" w={3} /><Ink d="M234 -38V-76Q265 -100 296 -76V-38Z" fill={blend("#D9480F", "#FF9A2E", glow)} w={3} />
      <path d={range(3).map((i) => { const x = 246 + i * 18; return `M${x} -40Q${fine(x - 7)} ${fine(-54 - Math.sin(t / 7 + i * 2) * 5)} ${x} ${fine(-70 - Math.sin(t / 9 + i) * 5)}Q${fine(x + 7)} ${fine(-54 - Math.cos(t / 8 + i) * 4)} ${x} -40Z`; }).join("")} fill="#FFE08A" />
      <g transform={`translate(${fine(-46 * (1 - push))} 0)`}><Lines d="M150 -46H266" w={8} /><Lines d="M150 -46H266" color="#C08A4E" w={3.4} /><Ink d={[238, 256, 274].map((x) => ellipse(x, -52, 9, 6)).join("")} fill={blend("#F4D9A2", "#C97B2E", push)} w={2.2} /></g>
      <Lines d="M34 -92H210M34 -60H140M34 -34H140" color="#7A4A26" w={5} />
      <Ink d={[[52, -99], [80, -99], [108, -99], [136, -99], [50, -67], [76, -67], [102, -67]].map(([x, y]) => ellipse(x, y, 11, 7)).join("")} fill="#D9903F" w={2.4} /><Ink d={[166, 192].map((x) => `M${x - 9} -92V-112Q${x} -124 ${x + 9} -112V-92Z`).join("")} fill="#B96E2A" w={2.4} />
      <Ink d={[54, 88, 122].map((x) => `M${x - 15} -36Q${x - 15} -54 ${x} -54T${x + 15} -36Z`).join("")} fill="#F3B45C" w={2.4} /><Lines d={[54, 88, 122].map((x) => `M${x - 6} -50l4 9M${x + 2} -52l4 10`).join("")} color="#FFF1CF" />
      <Ink d={box(26, -128, 292, 104)} w={5} />
      <Ink d={box(352, -132, 84, 132)} fill="#2FA866" /><Ink d={box(364, -120, 60, 62)} fill="#FFE9BE" w={3} /><Lines d="M364 -44H424M364 -28H424" /><Ink d={ellipse(428, -54, 4)} fill="#FFC53D" w={2} /><Ink d={box(340, -7, 108, 9)} fill="#C9BBA6" />
      <Awning x={14} y={-152} w={316} tone="#DD1F26" t={t} />
      {/* golden pretzel on its bracket */}
      <Lines d="M470 -246H532M470 -218Q500 -220 522 -246" w={5} />
      <g transform={`rotate(${fine(Math.sin(t / 26) * 4)} 512 -246)`}><Lines d="M512 -246v12" w={3} /><Lines d={pretzel} w={14} /><Lines d={pretzel} color="#F0B02F" w={7} /></g>
    </>
  );
};

const Workshop: Shop = ({ t }) => {
  // the car goes up on the lift, waits, comes down
  const lift = 34 * soft(t % 260, 10, 80) * (1 - soft(t % 260, 170, 240));
  const spokes = [178, 276].map((x) => range(3).map((i) => { const a = t * 0.05 + i * 2.09; return `M${x} -34L${fine(x + Math.cos(a) * 12)} ${fine(-34 + Math.sin(a) * 12)}`; }).join("")).join("");
  const tooth = (i: number) => { const a = (i * Math.PI) / 4; const p = (r: number, b: number): Spot => [Math.cos(a + b) * r, Math.sin(a + b) * r]; return poly([p(20, -0.24), p(32, -0.17), p(32, 0.17), p(20, 0.24)]); };
  return (
    <>
      {/* saw-tooth roof with north lights */}
      <Ink d={range(3).map((i) => poly([[i * 157, -268], [i * 157, -356], [i * 157 + 156, -268]])).join("")} fill="#4B5670" /><Ink d={range(3).map((i) => poly([[i * 157 + 8, -274], [i * 157 + 8, -336], [i * 157 + 36, -320], [i * 157 + 36, -274]])).join("")} fill="#CFE6FA" w={3} />
      <Ink d={box(0, -270, 470, 270)} fill="#C4624B" /><Lines d={range(12).map((r) => range(8).map((i) => `M${12 + i * 58 + (r % 2) * 29} ${-250 + r * 21}h20`).join("")).join("")} color="#93402F" /><Ink d={box(-6, -276, 482, 12)} fill="#D8CAB2" />
      <Ink d={box(24, -252, 300, 40)} fill="#26324E" /><Word x={174} y={-220} size={34} color="#FFC53D" spacing={7}>WERKSTATT</Word>
      <Ink d={box(24, -192, 300, 192)} fill="#FFE6A8" w={5} /><path d={box(28, -188, 292, 22)} fill="#8B94A8" /><Lines d="M28 -180H320M28 -172H320M28 -166H320" />
      {/* tool wall, cabinet */}
      <Ink d={box(36, -152, 84, 62)} fill="#6FA3F7" w={3} /><Lines d="M50 -142v26l-5 8M50 -116l5 8M70 -142v34M66 -142h8M90 -140v18M84 -122h12v12h-12ZM106 -142v36" w={4} />
      <Ink d={box(36, -74, 78, 74)} fill="#DD1F26" w={3} /><Lines d="M36 -56H114M36 -38H114M36 -20H114M66 -65h18M66 -47h18M66 -29h18" w={2.6} />
      <Ink d={box(142, -150, 14, 150) + box(296, -150, 14, 150)} fill="#1F6FEB" w={3} />
      <g transform={`translate(0 ${fine(-lift)})`}>
        <Ink d={box(142, -26, 168, 9)} fill="#FFC53D" w={3} /><Ink d="M150 -38Q150 -58 172 -60L190 -82Q194 -88 204 -88H246Q256 -88 262 -80L276 -62Q302 -60 302 -44V-36H150Z" fill="#2FA866" /><Ink d="M194 -62L206 -79H222V-62ZM230 -62V-79H246Q252 -79 256 -74L264 -62Z" fill="#CFE6FA" w={3} /><Lines d="M226 -58v18M232 -52h8" w={2.6} />
        <Ink d={ellipse(178, -34, 15) + ellipse(276, -34, 15)} fill="#26324E" w={3.4} /><Ink d={ellipse(178, -34, 6) + ellipse(276, -34, 6)} fill="#DCE5F2" w={2} /><Lines d={spokes} color="#9AA3B2" w={2} /><Ink d={box(150, -50, 10, 7)} fill="#FFE08A" w={2} />
      </g>
      <g transform={`rotate(${fine(Math.sin(t / 24) * 3)} 228 -166)`}><Lines d="M228 -166v20" /><path d="M206 -132L170 -20H286L250 -132Z" fill="#FFF6D2" opacity="0.5" /><Ink d="M206 -132Q208 -146 228 -146T250 -132Z" fill="#F08A24" w={3} /></g>
      <Ink d={box(24, -192, 300, 192)} w={5} />
      <Ink d={box(356, -124, 80, 124)} fill="#33507E" /><Ink d={box(370, -110, 52, 36)} fill="#CFE6FA" w={3} /><Ink d={ellipse(426, -58, 4)} fill="#FFC53D" w={2} /><Windows at={[[362, -218]]} w={68} h={48} />
      {/* a gear as the shop sign */}
      <Lines d="M470 -206H504" w={6} /><g transform={`translate(512 -206) rotate(${fine(t * 0.8)})`}><Ink d={range(8).map(tooth).join("")} fill="#8B94A8" /><Ink d={ellipse(0, 0, 23)} fill="#A9B5CA" /><Ink d={ellipse(0, 0, 8)} fill="#EAE4F2" /></g>
    </>
  );
};

const Office: Shop = ({ t }) => {
  // the lift rides from floor to floor and waits there
  const ride = 2 * (soft(t % 400, 20, 90) - soft(t % 400, 120, 190)) + soft(t % 400, 220, 280) - soft(t % 400, 310, 370);
  const blind = (f: number) => (f === 2 ? 8 : 26 * bump((t + f * 130) % 380, 40, 340) + 1);
  return (
    <>
      <Ink d={box(0, -386, 470, 386)} fill="#3E6FD0" /><Ink d={box(-6, -396, 482, 14)} fill="#DCE5F2" /><Ink d={box(60, -418, 92, 24) + box(330, -412, 50, 18)} fill="#9AA7C0" w={3} /><Lines d="M72 -406H140M72 -412H140" w={2} />
      {[-364, -274, -184].map((y, f) => (
        <g key={y}>
          <Ink d={box(18, y, 338, 74)} fill={f === 1 ? "#FFF0C4" : "#E3F0FD"} w={3} /><path d={box(20, y + 52, 334, 20)} fill="#C9B79C" /><Lines d={`M18 ${y + 52}H356`} w={2} />
          <Ink d={[52, 160, 268].map((x) => box(x - 26, y + 46, 70, 6)).join("")} fill="#C08A4E" w={2.2} /><Lines d={[52, 160, 268].map((x) => `M${x - 20} ${y + 52}v18M${x + 38} ${y + 52}v18M${x + 4} ${y + 42}v5`).join("")} w={2.6} />
          {[52, 160, 268].map((x, i) => { const on = 0.5 + 0.5 * Math.sin(t / 30 + i * 2 + f); return <g key={x}><Ink d={box(x - 14, y + 20, 36, 22)} fill={(i + f) % 2 ? blend("#6FA3F7", "#2FA866", on) : "#24406F"} w={2.6} /><Lines d={`M${x - 9} ${y + 28}h${fine(10 + on * 14)}M${x - 9} ${y + 35}h${fine(24 - on * 12)}`} color="#fff" /></g>; })}
          <Ink d={`M${120 + f * 104} ${y + 52}l-4 -16h20l-4 16Z`} fill="#F08A24" w={2} /><Ink d={`M${126 + f * 104} ${y + 38}q-16 -8 -12 -24q12 4 12 24q0 -22 12 -26q6 18 -12 26`} fill="#2FA866" w={2} />
          <path d={box(20, y + 2, 334, blind(f))} fill="#F6F7FA" opacity="0.94" /><Lines d={`M20 ${fine(y + 2 + blind(f))}H354M20 ${fine(y + 2 + blind(f) * 0.5)}H354`} color="#A8B1C2" w={2} />
          <Lines d={`M131 ${y}v74M244 ${y}v74`} w={3.4} />
        </g>
      ))}
      <Ink d={box(378, -364, 72, 346)} fill="#BFD9F5" w={3.4} /><Lines d="M392 -364V-18M436 -364V-18M378 -274H450M378 -184H450M378 -94H450" color="#7E9CC8" w={2} />
      <Lines d={`M414 -364V${fine(-92 - ride * 90)}`} w={2} /><g transform={`translate(0 ${fine(-ride * 90)})`}><Ink d={box(386, -92, 56, 72)} fill="#FFE08A" w={3.4} /><Lines d="M414 -92V-20M398 -30h32" /></g>
      <Ink d={box(18, -92, 338, 92)} fill="#24406F" w={3.4} /><Word x={104} y={-32} size={48} color="#fff" spacing={6}>BÜRO</Word>
      {/* revolving door */}
      <Ink d={box(196, -88, 122, 88)} fill="#CFE6FA" w={3.4} /><Lines d={range(4).map((i) => `M257 -84L${fine(257 + Math.cos(t * 0.02 + (i * Math.PI) / 2) * 54)} -84V-4L257 -4Z`).join("")} w={3} /><Lines d="M257 -88V0" w={4.6} /><Ink d={box(186, -98, 142, 12)} fill="#FFC53D" w={3.4} />
    </>
  );
};

const Clinic: Shop = ({ t }) => {
  const open = 22 * bump(t % 230, 30, 210); // sliding doors
  const beat = (x: number) => { const p = (((x - t * 1.1) % 60) + 60) % 60 / 60; const q = (p - 0.4) / 0.3; return q > 0 && q < 1 ? Math.sin(q * Math.PI * 2) * 15 * Math.sin(q * Math.PI) : 0; };
  const sock = (x: number, amp: number) => Math.sin(t / 13 - x / 30) * amp;
  return (
    <>
      <Lines d="M404 -352V-410" w={5} /><Ink d={`M404 -408Q424 ${fine(-412 + sock(20, 3))} 452 ${fine(-398 + sock(48, 5))}V${fine(-388 + sock(48, 5))}Q424 ${fine(-392 + sock(20, 3))} 404 -386Z`} fill="#F08A24" w={3.4} /><Lines d={`M419 ${fine(-407 + sock(16, 2))}v18M436 ${fine(-403 + sock(32, 4))}v13`} color="#fff" w={6} />
      <Ink d={box(0, -352, 470, 352)} fill="#F4F8FD" /><Ink d={box(-6, -362, 482, 14)} fill="#6FC3B2" /><path d={box(3, -226, 464, 12) + box(3, -120, 464, 8)} fill="#6FC3B2" />
      {[-336, -210].map((y, f) => [22, 100, 296, 374].map((x, i) => ((i + f) % 3 === 0
        ? <g key={`${x}${y}`}><Ink d={box(x, y, 66, 74)} fill="#FFF0C4" w={3.4} /><Ink d={box(x + 14, y + 14, 38, 26)} fill="#24406F" w={2.2} /><Lines d={`M${x + 16} ${fine(y + 27 - beat(x) * 0.55)}${range(17).map((k) => `L${x + 18 + k * 2} ${fine(y + 27 - beat(x + (k + 1) * 3.6) * 0.55)}`).join("")}`} color="#7DF0B0" w={2.2} /><Ink d={`M${x + 8} ${y + 58}h50v10h-50Z`} fill="#fff" w={2.2} /></g>
        : <g key={`${x}${y}`}><Ink d={box(x, y, 66, 74)} fill="#CFE6FA" w={3.4} /><path d={`M${x + 3} ${y + 3}h18q-2 34 -18 56ZM${x + 63} ${y + 3}h-18q2 34 18 56Z`} fill="#fff" /><Lines d={`M${x + 33} ${y}v74`} /></g>)))}
      {/* a heart with its line */}
      <Ink d={box(184, -340, 96, 112)} fill="#1F6FEB" /><g transform={`translate(232 -282) scale(${(1 + 0.04 * bump(t % 46, 0, 40)).toFixed(3)})`}><Ink d="M0 34C-38 8 -34 -32 -14 -32C-4 -32 0 -22 0 -18C0 -22 4 -32 14 -32C34 -32 38 8 0 34Z" fill="#fff" w={3} /><Lines d="M-28 -2H-12L-6 -14L2 12L8 -2H28" color="#DD1F26" w={4} /></g>
      <Ink d={box(150, -210, 134, 42)} fill="#fff" w={3.4} /><Word x={219} y={-176} size={36} color="#1554C0" spacing={5}>KLINIK</Word>
      <Ink d={box(136, -124, 198, 14)} fill="#DD1F26" /><Lines d="M146 -110V0M324 -110V0" w={6} />
      <Ink d={box(176, -104, 118, 104)} fill="#FFF0C4" w={3.4} /><Ink d="M214 -30h42v-12h-42ZM222 -42v-22h26v22" fill="#6FC3B2" /><Ink d={box(178 - open, -102, 57, 102) + box(235 + open, -102, 57, 102)} fill="#BFDDF8" w={3.4} /><Lines d={`M${fine(190 - open)} -90l24 -8M${fine(248 + open)} -90l24 -8`} color="#fff" w={4} />
      <Windows at={[[30, -92], [384, -92]]} w={62} h={48} /><Ink d={[52, 408].map((x) => `M${x - 30} 0Q${x - 38} -30 ${x - 14} -32Q${x} -48 ${x + 14} -32Q${x + 38} -30 ${x + 30} 0Z`).join("")} fill="#2FA866" w={3.4} />
    </>
  );
};

const Lab: Shop = ({ t }) => {
  const helix = range(11).map((i) => { const a = i * 0.62 + t * 0.05; return { y: -324 + i * 11, a: Math.cos(a) * 24, near: Math.sin(a) }; });
  const bubbles = (x: number, y: number, w: number, high: number, seed: number) => range(5).map((i) => { const p = (t * 0.012 + i / 5 + seed * 0.13) % 1; return ellipse(x + Math.sin(p * 9 + i) * w, y - p * high, 0.4 + 3 * Math.sin(Math.PI * p)); }).join("");
  return (
    <>
      <Lines d="M88 -344V-392M388 -344V-380" w={14} /><Lines d="M88 -344V-390M388 -344V-378" color="#A9B5CA" w={6} /><path d={range(4).map((i) => { const p = (t * 0.009 + i / 4) % 1; return ellipse(88 + p * 26, -398 - p * 22, 1 + 9 * Math.sin(Math.PI * p)); }).join("")} fill="#D9D2F2" opacity="0.7" />
      <Ink d="M0 0V-318Q0 -348 30 -348H440Q470 -348 470 -318V0Z" fill="#E7DCF7" /><path d="M2 -196H468V-184H2Z" fill="#9A7FD1" /><Lines d="M2 -196H468M2 -184H468" />
      <Windows at={[[36, -308], [104, -308], [320, -308], [388, -308]]} w={46} h={74} pane="#CFE6FA" />
      {/* round window with the double helix */}
      <Ink d={ellipse(235, -270, 64)} fill="#fff" /><Ink d={ellipse(235, -270, 57)} fill="#24406F" w={3} />
      <g transform="translate(235 -270) scale(0.82) translate(-235 270)"><Lines d={helix.map(({ y, a }) => `M${fine(235 + a)} ${y}L${fine(235 - a)} ${y}`).join("")} color="#8FB8E8" w={3} /><Ink d={helix.map(({ y, a, near }) => ellipse(235 + a, y, 5.4 + near * 1.6)).join("")} fill="#FFC53D" w={1.6} /><Ink d={helix.map(({ y, a, near }) => ellipse(235 - a, y, 5.4 - near * 1.6)).join("")} fill="#FF7A6B" w={1.6} /></g>
      <Ink d={box(24, -178, 170, 42)} fill="#24406F" w={3.4} /><Word x={112} y={-145} size={34} color="#fff" spacing={9}>LABOR</Word>
      {/* bench: flasks that bubble, test tubes, a microscope */}
      <Ink d={box(24, -124, 300, 100)} fill="#F4F8FD" w={5} /><path d={box(26, -46, 296, 20)} fill="#C9B3EC" /><Lines d="M24 -46H324" w={3} />
      <Ink d="M52 -112V-86L34 -54Q32 -46 42 -46H82Q92 -46 90 -54L72 -86V-112Z" fill="#fff" w={3} /><path d="M44 -68H80L87 -54Q88 -49 82 -49H42Q36 -49 37 -54Z" fill="#2FA866" /><path d={bubbles(62, -52, 9, 34, 1)} fill="#BFF3D4" /><Lines d="M48 -112H76" w={5} />
      <Ink d="M124 -110V-86A22 22 0 1 0 140 -86V-110Z" fill="#fff" w={3} /><path d="M112 -64A20 20 0 0 0 152 -64Z" fill="#F0509A" /><path d={bubbles(132, -50, 8, 40, 2)} fill="#FFD0E6" /><Lines d="M119 -110H145M140 -100Q176 -112 176 -84" w={3.4} />
      <Ink d={[176, 194, 212].map((x) => `M${x - 6} -86V-52Q${x} -44 ${x + 6} -52V-86Z`).join("")} fill="#fff" /><path d={[176, 194, 212].map((x, i) => { const y = -64 - 5 * Math.sin(t / 24 + i); return box(x - 4, y, 8, -51 - y); }).join("")} fill="#FFC53D" /><Lines d="M164 -76H224" color="#C08A4E" w={6} />
      <Ink d="M250 -46H304V-54H282Q302 -66 296 -86L288 -84Q290 -68 272 -62H250Z" fill="#33507E" w={3} /><Ink d="M262 -72L280 -108L292 -102L274 -66Z" fill="#DCE5F2" w={3} />
      <Ink d={box(24, -124, 300, 100)} w={5} /><Ink d={box(352, -128, 86, 128)} fill="#9A7FD1" /><Ink d={ellipse(395, -88, 22)} fill="#CFE6FA" w={3.4} /><Ink d={ellipse(428, -48, 4)} fill="#FFC53D" w={2} />
    </>
  );
};

/** In the order in which they pass; `high` = eaves, `side` = colour of the side wall. */
export const SHOPS: { Shop: Shop; high: number; side: string }[] = [
  { Shop: Bakery, high: 306, side: "#D9B983" },
  { Shop: Office, high: 386, side: "#2A519F" },
  { Shop: Workshop, high: 270, side: "#97432F" },
  { Shop: Clinic, high: 352, side: "#C5D3E6" },
  { Shop: Lab, high: 340, side: "#B9A5DB" },
];
