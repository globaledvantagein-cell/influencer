import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";
import { AXLE, CRANK, DUCT, FLIP, LEN, LOOP, PINION_Y, R, ROLLERS, SHEET, bedAt, crankAt, cylinderAt, flyAt, flyerAt, frontAt, jerkAt, mod, pinionAt, printedAt, swingAt, wayAt } from "./pressMotion";

/**
 * An old flat-bed printing press, seen from the side: the type bed runs to and fro under a cylinder that carries the
 * paper round and stops while the bed runs back. Two frames on the wall show type (mirrored) and page at the same moment.
 * Sheet 1: the whole press; sheet 2: contact line and ink rollers; sheet 3: flyer, pile and the finished front page.
 */
const IRON = "#3A4152";
const IRON_D = "#23262C";
const IRON_L = "#6B7488";
const STEEL = "#C3CBD6";
const STEEL_D = "#7C8796";
const BRASS = "#DDAE48";
const CREAM = "#F4EEDD";
const LEAD = "#9AA3B2";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const DEG = 180 / Math.PI;

/** The front page, 108 wide and 150 high. `ink` = colour of everything that prints. */
const Page = ({ ink, lead }: { ink: string; lead?: boolean }) => (
  <g>
    <text x="54" y="19" textAnchor="middle" fontSize="15.5" fontWeight="900" fontFamily="Georgia, serif" textLength="92" lengthAdjust="spacingAndGlyphs" fill={ink}>TITELSEITE</text>
    <path d="M7 24.5 H101 M7 27 H101" stroke={ink} strokeWidth="1.1" /><text x="54" y="42" textAnchor="middle" fontSize="12" fontWeight="900" fontFamily="Arial, sans-serif" textLength="92" lengthAdjust="spacingAndGlyphs" fill={ink}>GUTEN MORGEN</text><path d="M7 47 H101" stroke={ink} strokeWidth="0.8" />
    {/* woodcut: old town with a church, sun and river */}
    <g stroke={ink} strokeWidth="1.3" strokeLinejoin="round" fill="none"><path d="M31 52 H77 V92 H31 Z" /><path d="M33 80 V68 L38 62 L43 68 V80 M43 80 V66 H50 V80 M46.5 66 V56 L46.5 53.6 M43 66 L46.5 57 L50 66 M50 80 V70 L55.5 64 L61 70 V80 M61 80 V67 H67 L70 71 V80 M70 80 V74 H75 V80" fill={lead ? "none" : "#D9D2BE"} /><path d="M33 80 H75 M34 84 q5 -2 10 0 t10 0 t10 0 t10 0 M36 88 q5 -2 10 0 t10 0 t10 0" strokeWidth="1" /><circle cx="67" cy="59" r="3.6" fill={ink} /><path d="M67 53.6 v-1 M61.8 59 h-1.6 M72.4 59 h1.6 M36.6 71 h2 M45.4 71 h2 M54 73 h2 M64 72 h2" /></g>
    {/* columns of text */}
    <g stroke={ink} strokeWidth="1.5">{[7, 80].flatMap((x) => range(12).map((i) => <path key={`${x}${i}`} d={`M${x} ${53 + i * 3.4} h${i === 11 ? 12 : 21 - ((i * 7) % 3)}`} />))}{range(4).flatMap((c) => range(13).map((i) => <path key={`${c}${i}`} d={`M${7 + c * 24.3} ${99 + i * 3.5} h${(i + c) % 6 === 5 ? 11 : 21 - ((i * 5 + c) % 3)}`} />))}</g>
    <path d="M29.6 98 V142 M53.9 98 V142 M78.2 98 V142 M7 95.4 H101" stroke={ink} strokeWidth="0.6" />
  </g>
);

export const PressObject: Draw = ({ t }) => {
  const s = mod(Math.max(0, t), LOOP);
  const q = mod(s, SHEET);
  const bed = bedAt(q);
  const turn = cylinderAt(q);
  const shake = jerkAt(q);
  // --- view: whole, contact line, ink rollers, flyer, whole
  const near = reach(s, [96, 122, 204, 226, 286, 312], [0, 1, 1, 0.52, 0.52, 0]);
  const zoom = 1 + near * 1.7;
  const vx = reach(s, [96, 122, 160, 178, 204, 226], [100, 104, 104, 142, 142, 62]);
  const vy = reach(s, [96, 122, 160, 178, 204, 226, 286, 312], [100, 118, 118, 112, 112, 108, 108, 100]);
  const hold = (v: number) => 100 - Math.min(Math.max(v, 8 + 92 / zoom), 192 - 92 / zoom) * zoom;
  const show = reach(s, [246, 272, 298, 318], [0, 1, 1, 0]); // the page turns to us
  const day = 0.5 - 0.5 * Math.cos((s / LOOP) * Math.PI * 2);
  const wet = printedAt(q); // how far the cylinder has gone over the type
  const inked = q < 54 ? 1 - wet : ease(q, 56, 74); // shine of the ink on the type

  /** One sheet on board, cylinder and tapes; later on the flyer. */
  const Sheet = ({ f }: { f: number }) => {
    if (f < -28 || f > FLIP + 25) return null;
    const front = frontAt(f);
    const done = printedAt(f) * LEN;
    let pts = range(25).map((i) => { const w = wayAt(front - (i / 24) * LEN); return { ...w, s: (i / 24) * LEN }; });
    if (f >= FLIP) {
      // turning over about its front edge at the left
      const { turn: a, bend } = flyAt(f);
      const flat = ease(f, FLIP + 15, FLIP + 24);
      const [px, py] = pts[0].p;
      pts = pts.map((w) => { const k = w.s / LEN; const g = (6 - a + bend * k * k * 6) / DEG; const x = px + Math.cos(g) * w.s; const y = py + Math.sin(g) * w.s; const drop = 111.6 - Math.sin(k * Math.PI) * 1.4 * (1 - flat); return { s: w.s, p: [x, y + (drop - y) * flat] as [number, number], n: [Math.sin(g), -Math.cos(g)] as [number, number] }; });
    }
    const d = `M${pts.map((w) => `${f2(w.p[0] + w.n[0] * 0.6)} ${f2(w.p[1] + w.n[1] * 0.6)}`).join(" L")}`;
    const inkPts = pts.filter((w) => w.s < done);
    return <g><path d={d} fill="none" {...line} strokeWidth="2.5" /><path d={d} fill="none" stroke={CREAM} strokeWidth="1.4" strokeLinecap="round" />{inkPts.length > 1 && <path d={`M${inkPts.map((w) => `${f2(w.p[0] + w.n[0] * 1.15)} ${f2(w.p[1] + w.n[1] * 1.15)}`).join(" L")}`} fill="none" stroke="#1D3FA8" strokeWidth="0.95" strokeDasharray="2.6 0.6 0.9 0.5 0.9 0.5 0.9 0.5" />}</g>;
  };

  const roller = (x: number, y: number, r: number, a: number, isSoft: boolean, side = 0) => (
    <g transform={`translate(${f2(x)} ${f2(y)})`}><circle r={r} fill={isSoft ? "#5A3A34" : STEEL} {...line} strokeWidth="1.3" /><circle r={r - 0.9} fill="none" stroke="#1D2A5E" strokeWidth="0.8" opacity="0.8" /><g transform={`rotate(${f2(a)})`}><circle r={r * 0.42} fill={isSoft ? STEEL_D : IRON} stroke={INK} strokeWidth="0.8" /><path d={`M0 ${f2(-r * 0.5)} V${f2(-r * 0.86)}`} stroke={isSoft ? "#E8C9A8" : PAPER} strokeWidth="0.9" strokeLinecap="round" /></g><path d={`M${f2(-r * 0.62)} ${f2(-r * 0.36)} A${f2(r * 0.72)} ${f2(r * 0.72)} 0 0 1 ${f2(-r * 0.1)} ${f2(-r * 0.7)}`} fill="none" stroke={PAPER} strokeWidth="0.8" strokeLinecap="round" opacity={0.75 - Math.abs(side) * 0.15} /></g>
  );
  const px = 100 + pinionAt(q);
  const crank = crankAt(q);
  const pin: [number, number] = [CRANK.x - Math.cos(crank) * CRANK.r, CRANK.y + Math.sin(crank) * CRANK.r];
  const axis = (deg: number, r: number) => `${f2(-Math.sin(deg / DEG) * r)} ${f2(-Math.cos(deg / DEG) * r)}`; // degrees left of the top, round the cylinder
  const swing = swingAt(q);
  const tx = 161.2 + (1 - swing) * 1.4;
  const ty = 106.7 - (1 - swing) * 0.4;
  const fork = 6 - flyerAt(q);
  const fly = (q / SHEET) * 3 * 360;
  const typeX = 100 + bed;

  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="press-frame"><rect x="8" y="8" width="184" height="184" rx="15" /></clipPath>
        <clipPath id="press-wet"><rect x="0" y={150 * wet} width="108" height={150 * (1 - wet) + (q > 54 ? 150 : 0)} /></clipPath>
        <clipPath id="press-done"><rect x="0" y="0" width="108" height={f2(150 * (q < SHEET - 14 ? wet : 0))} /></clipPath>
        <linearGradient id="press-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FB6EE" /><stop offset="1" stopColor="#FFD9A0" /></linearGradient>
      </defs>
      <g clipPath="url(#press-frame)">
        <g transform={`translate(${f2(hold(vx) + shake * zoom * 0.5)} ${f2(hold(vy))}) scale(${zoom.toFixed(4)})`}>
          {/* workshop: brick wall, floor */}
          <rect x="0" y="0" width="200" height="200" fill="#D9A583" /><path d={`${range(16).map((i) => `M0 ${6 + i * 12} H200`).join(" ")} ${range(16).flatMap((r) => range(9).map((c) => `M${c * 24 + (r % 2) * 12} ${6 + r * 12} v12`)).join(" ")}`} stroke="#C48C69" strokeWidth="1.2" />
          <path d="M0 184 H200 V200 H0 Z" fill="#8A5A3A" {...line} strokeWidth="2.6" /><path d="M30 184 l-8 8 M80 184 l-3 8 M130 184 l4 8 M172 184 l8 8" stroke="#5F3B24" strokeWidth="1.3" />
          {/* window with the morning, cup on the sill */}
          <path d="M118 16 H160 V58 H118 Z" fill="url(#press-sky)" {...line} strokeWidth="2.8" /><circle cx="131" cy={f2(52 - day * 12)} r="5" fill="#FFF3C4" /><path d="M119.4 56.6 V48 h6 v-5 l4 -4 l4 4 v7 h8 v-9 h5 v9 h6 l3 -3 l4 3 v6 Z" fill="#B4684C" /><path d="M139 16 V58 M118 36 H160" stroke={INK} strokeWidth="3.4" /><path d="M139 16 V58 M118 36 H160" stroke={PAPER} strokeWidth="1.4" /><path d="M115 58 H163 V62 H115 Z" fill={PAPER} {...line} strokeWidth="2" />
          <path d="M147 51 h8 v5 q0 2 -2 2 h-4 q-2 0 -2 -2 Z M155 52.4 q3 0 2.6 2.4 q-0.4 1.6 -2.6 1.4" fill="#1F6FEB" {...line} strokeWidth="1.4" />{[0, 1].map((i) => { const k = mod(s / 54 + i / 2, 1); return <path key={i} d={`M${149.6 + i * 3} ${49 - k * 9} q1.6 -1.6 0 -3.2 t0 -3.2`} fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" opacity={f2(Math.sin(k * Math.PI) * 0.8)} />; })}
          <path d="M118 62 L70 184 H150 L160 62 Z" fill="#FFE7B5" opacity={f2(0.05 + day * 0.16)} />

          {/* the type, seen from above, and the page: same moment */}
          <g transform="translate(17 14)">
            <path d="M0 0 H42 V56 H0 Z" fill={IRON} {...line} strokeWidth="2.4" /><g transform="translate(3.2 3.6) scale(0.328)"><rect width="108" height="150" fill="#59627A" stroke={INK} strokeWidth="3" /><g transform="translate(108 0) scale(-1 1)"><g opacity="0.95"><Page ink={LEAD} lead /></g><g clipPath="url(#press-wet)" opacity={f2(q < 54 ? 1 : inked)}><Page ink="#F2F6FF" lead /></g></g>{q < 54 && wet > 0 && wet < 1 && <path d={`M-6 ${f2(150 * wet)} H114`} stroke="#FFC53D" strokeWidth="5" strokeLinecap="round" />}</g>
          </g>
          <g transform="translate(65 14)">
            <path d="M0 0 H42 V56 H0 Z" fill="#7A4A2C" {...line} strokeWidth="2.4" /><g transform="translate(3.2 3.6) scale(0.328)"><rect width="108" height="150" fill={CREAM} stroke={INK} strokeWidth="3" /><g clipPath="url(#press-done)" opacity={f2(1 - ease(q, SHEET - 22, SHEET - 15))}><Page ink="#1B2134" /></g>{q < 54 && wet > 0 && wet < 1 && <path d={`M-6 ${f2(150 * wet)} H114`} stroke="#FFC53D" strokeWidth="5" strokeLinecap="round" />}</g>
          </g>

          {/* belt from the ceiling and flywheel, behind the press */}
          <path d="M160 0 L152 152 M188 0 L184 152" stroke={INK} strokeWidth="5" /><path d="M160 0 L152 152 M188 0 L184 152" stroke="#A56C42" strokeWidth="2.4" />{[0, 1].map((i) => { const k = mod((q / SHEET) * 3 + i * 0.5, 1); return i ? <path key={i} d={`M${f2(188 - 4 * (1 - k) - 1.6)} ${f2(152 * (1 - k))} h3.4`} stroke="#F0D0A8" strokeWidth="1.3" /> : <path key={i} d={`M${f2(160 - 8 * k - 1.6)} ${f2(152 * k)} h3.4`} stroke="#F0D0A8" strokeWidth="1.3" />; })}
          <g transform="translate(168 156)"><circle r="24" fill="none" {...line} strokeWidth="8" /><circle r="24" fill="none" stroke="#D8383E" strokeWidth="4.4" /><g transform={`rotate(${f2(fly)})`}>{range(6).map((i) => <path key={i} d="M0 0 C3 -8 -3 -14 0 -22" fill="none" {...line} strokeWidth="4.4" transform={`rotate(${i * 60})`} />)}{range(6).map((i) => <path key={i} d="M0 0 C3 -8 -3 -14 0 -22" fill="none" stroke="#D8383E" strokeWidth="1.9" transform={`rotate(${i * 60})`} />)}</g><circle r="16.4" fill="none" stroke={IRON_D} strokeWidth="1" opacity="0.3" /><circle r="4.6" fill={IRON} {...line} strokeWidth="1.8" /></g>

          {/* side frame with cut openings */}
          <path d="M16 184 V160 Q16 146 28 145 H176 Q186 146 186 160 V184 H172 V166 H150 V184 H136 V170 H70 V184 H56 V178 H30 V184 Z" fill={IRON} {...line} strokeWidth="2.8" /><path d="M20 158 Q21 149 30 148.6 H174" fill="none" stroke={IRON_L} strokeWidth="1.3" />
          <path d="M84 144 L88 100 Q90 90 100 90 Q110 90 112 100 L116 144 Z" fill={IRON} {...line} strokeWidth="2.6" /><path d="M118 144 L122 118 L128 104 L150 98 L180 94 L182 110 L160 118 L156 144 Z" fill={IRON} {...line} strokeWidth="2.6" /><path d="M122 141 L125.6 119 L131 106.6 L151 101" fill="none" stroke={IRON_L} strokeWidth="1.2" />

          {/* crank, rod and stepped pinion: the pinion runs on a fixed rack and pushes the bed three times as far */}
          <path d="M72 155.4 H130 V159 H72 Z" fill={STEEL_D} {...line} strokeWidth="1.6" /><path d={range(24).map((i) => `M${73.6 + i * 2.4} 155.4 v-1.4 h1.2 v1.4`).join(" ")} fill={STEEL_D} stroke={INK} strokeWidth="0.7" />
          <g transform={`translate(${CRANK.x} ${CRANK.y}) rotate(${f2(-crank * DEG)})`}><path d={range(36).map((i) => { const a = (i / 36) * Math.PI * 2; const p = (g: number, r: number) => `${f2(Math.cos(a + g) * r)} ${f2(Math.sin(a + g) * r)}`; return `${i ? "L" : "M"}${p(0, 19)} L${p(0.04, 20.6)} L${p(0.1, 20.6)} L${p(0.14, 19)}`; }).join(" ") + " Z"} fill={STEEL_D} {...line} strokeWidth="1.5" /><circle r="13" fill={IRON_D} stroke={INK} strokeWidth="1" />{range(5).map((i) => <path key={i} d="M0 0 V-14" stroke={STEEL_D} strokeWidth="3" transform={`rotate(${i * 72 + 36})`} />)}<circle r="3.6" fill={BRASS} {...line} strokeWidth="1.3" /></g>
          <g transform={`translate(${f2(px)} ${PINION_Y}) rotate(${f2((pinionAt(q) / 4) * DEG)})`}><path d={range(20).map((i) => { const a = (i / 20) * Math.PI * 2; const p = (g: number, r: number) => `${f2(Math.cos(a + g) * r)} ${f2(Math.sin(a + g) * r)}`; return `${i ? "L" : "M"}${p(0, 7.4)} L${p(0.06, 8.8)} L${p(0.17, 8.8)} L${p(0.23, 7.4)}`; }).join(" ") + " Z"} fill={STEEL} {...line} strokeWidth="1.2" /><circle r="4.4" fill={STEEL_D} stroke={INK} strokeWidth="1" />{range(4).map((i) => <circle key={i} cx={Math.cos(i * 1.571) * 6} cy={Math.sin(i * 1.571) * 6} r="0.8" fill={INK} />)}</g>
          <path d={`M${f2(pin[0])} ${f2(pin[1])} L${f2(px)} ${PINION_Y}`} {...line} strokeWidth="5" /><path d={`M${f2(pin[0])} ${f2(pin[1])} L${f2(px)} ${PINION_Y}`} stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />{[pin, [px, PINION_Y]].map(([x, y], i) => <circle key={i} cx={f2(x)} cy={f2(y)} r="2.3" fill={BRASS} {...line} strokeWidth="1.2" />)}

          {/* rails, bed with rack, type and ink table */}
          <path d="M8 141 H192 V144.6 H8 Z" fill={STEEL_D} {...line} strokeWidth="1.8" /><path d="M10 142 H190" stroke={PAPER} strokeWidth="0.8" opacity="0.7" />
          {[40, 78, 122, 160].map((x) => <g key={x} transform={`translate(${x} 138.4) rotate(${f2((bed / 2.6) * DEG)})`}><circle r="2.8" fill={STEEL} {...line} strokeWidth="1.2" /><path d="M0 0 V-2.2" stroke={INK} strokeWidth="0.8" /></g>)}
          <g transform={`translate(${f2(typeX)} 0)`}>
            <path d="M-44 131 H40 V136 H-44 Z" fill={IRON_L} {...line} strokeWidth="1.8" /><path d={range(34).map((i) => `M${-43 + i * 2.44} 136 v1.3 h1.2 v-1.3`).join(" ")} fill={STEEL_D} stroke={INK} strokeWidth="0.6" />
            {/* chase with the type: head of the page at the right */}
            <path d="M-43.4 128.6 H5.8 V131 H-43.4 Z" fill={IRON_D} {...line} strokeWidth="1.1" /><path d="M-41 128 H3.4 V131 H-41 Z" fill={LEAD} stroke={INK} strokeWidth="0.7" /><path d={range(27).map((i) => `M${(2 - i * 1.62).toFixed(2)} 128 V131`).join(" ")} stroke={INK} strokeWidth="0.5" /><path d="M-41 127.9 H3.4" stroke="#1D3FA8" strokeWidth="1.1" /><path d={`M${f2(3.4 - 44.4 * (q < 54 ? wet : 0))} 127.7 H-41`} stroke="#DCE8FF" strokeWidth="0.6" strokeDasharray="1 0.62" opacity={f2(q < 54 ? 1 : inked)} />
            <path d="M12 128 H39 V131 H12 Z" fill={STEEL} stroke={INK} strokeWidth="1" /><path d="M13 128.3 H38" stroke="#1D3FA8" strokeWidth="0.9" />
          </g>

          {/* ink: duct, duct roller, swinging roller, drums, form rollers */}
          <path d="M173 93 L186 90 L183 104 L174.4 103 Z" fill={IRON_L} {...line} strokeWidth="1.6" /><path d="M174.6 95.4 L183.6 93.4 L182 101.6 L175.4 101 Z" fill="#1D2A5E" /><path d={`M175 ${f2(96 + 0.3 * Math.sin(s * 0.2))} q4 -1.6 8.4 -1.8`} fill="none" stroke="#5B7BE0" strokeWidth="0.9" />
          {roller(DUCT.x, DUCT.y, DUCT.r, (Math.floor(s / SHEET) + ease(q, 74, 100)) * 40, false)}
          <path d={`M164 120 L${f2(tx)} ${f2(ty)}`} {...line} strokeWidth="3" /><path d={`M164 120 L${f2(tx)} ${f2(ty)}`} stroke={STEEL} strokeWidth="1.3" />{roller(tx, ty, 3.2, swing > 0.5 ? (-bed / 3.2) * DEG : -60, true)}
          {ROLLERS.map((r) => <g key={r.key}>{roller(r.x, r.y, r.r, ((r.dir * bed) / r.r) * DEG, r.soft, r.soft ? 0 : Math.sin((q / SHEET) * Math.PI * 2))}</g>)}

          {/* feed board with the pile */}
          <path d="M103 97.6 L190 79 L190 82.4 L104 100.8 Z" fill="#B98552" {...line} strokeWidth="1.8" /><path d="M170 100 L170 86" stroke={INK} strokeWidth="3" />
          <g transform="translate(144 88.4) rotate(-12)">{range(6).map((i) => <path key={i} d={`M${i * 0.5} ${-1.4 - i * 1.25} h44`} stroke={i % 2 ? "#D8CFB6" : CREAM} strokeWidth="1.5" />)}<path d="M0 -0.6 L3 -8.6 H47 V-0.6 Z" fill="none" {...line} strokeWidth="1.4" /></g>

          {/* cylinder: gear rim, flat side, grippers */}
          <g transform={`translate(${AXLE[0]} ${f2(AXLE[1])}) rotate(${f2(-turn)})`}>
            <path d={`M${axis(152, R)} A${R} ${R} 0 1 1 ${axis(-158, R)} Z`} fill={STEEL} {...line} strokeWidth="1.8" /><circle r={R - 3.4} fill="#AEB6C2" stroke={STEEL_D} strokeWidth="1.2" />
            {range(4).map((i) => <path key={i} d={`M0 0 V${-(R - 3.6)}`} stroke={STEEL_D} strokeWidth="2.6" transform={`rotate(${i * 90 + 45})`} />)}<circle r="4.2" fill={IRON} {...line} strokeWidth="1.5" /><circle r="1.5" fill={BRASS} />
            <g transform="rotate(-12)">{(() => { const shut = q > SHEET - 5 ? ease(q, SHEET - 5, SHEET - 1) : q < 46 ? 1 : 1 - ease(q, 46, 50); return <g transform={`translate(0 ${-R + 0.6}) rotate(${f2(-46 * (1 - shut))})`}><path d="M0.4 0 L-0.4 -2.4 L3.4 -2.2" fill="none" {...line} strokeWidth="2" /><path d="M0.4 0 L-0.4 -2.4 L3.4 -2.2" fill="none" stroke={BRASS} strokeWidth="0.8" strokeLinejoin="round" /></g>; })()}</g>
          </g>

          {/* tapes to the left, pile, flyer */}
          <path d="M98 95.4 L52 90.4" stroke={INK} strokeWidth="2.8" strokeLinecap="round" /><path d="M98 95.4 L52 90.4" stroke="#E8D9B4" strokeWidth="1.2" strokeDasharray="4 1" strokeDashoffset={f2(-mod(s * 2.4, 5))} />{[[97, 96.6], [52, 91.8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.9" fill={STEEL} {...line} strokeWidth="1.1" />)}
          <path d="M9 121 H56 V124 H9 Z" fill="#8A5A3A" {...line} strokeWidth="1.6" />{range(7).map((i) => <path key={i} d={`M${10.4 + (i % 3) * 0.4} ${120 - i * 1.25} h44`} stroke={i % 2 ? "#D8CFB6" : CREAM} strokeWidth="1.5" />)}<path d="M10 121 V111.6 M54.6 121 V111.6 M10.4 111.8 H54.6" fill="none" {...line} strokeWidth="1.3" />
          <g transform={`translate(53.4 91.2) rotate(${f2(fork)})`}><path d="M0 0.8 H41" {...line} strokeWidth="2.6" /><path d="M0 0.8 H41" stroke="#C98D55" strokeWidth="1.2" strokeLinecap="round" /></g><circle cx="53.4" cy="91.6" r="2.4" fill={BRASS} {...line} strokeWidth="1.3" />
          <Sheet f={q} /><Sheet f={q - SHEET} />

          {/* counter */}
          <path d="M140 148 h24 v8 h-24 Z" fill={BRASS} {...line} strokeWidth="1.4" /><rect x="142" y="149.4" width="20" height="5.2" fill={IRON_D} /><text x="152" y="154" textAnchor="middle" fontSize="5" fontWeight="800" fontFamily="monospace" letterSpacing="1" fill="#FFF3D6">{String(417 + Math.floor((Math.max(0, t) + SHEET - 84) / SHEET)).padStart(4, "0")}</text>
        </g>

        {/* the finished page turns to us */}
        {show > 0.01 && (() => { const k = show; const w = 0.24 + 0.92 * k; const tilt = Math.max(0.03, Math.sin((k * Math.PI) / 2)); return <g><rect x="8" y="8" width="184" height="184" fill="#2A1A12" opacity={f2(0.5 * k)} /><g transform={`translate(${f2(62 + (100 - 62) * k)} ${f2(112 + (100 - 112) * k)}) rotate(${f2(-3 * k)}) scale(${f2(w)} ${f2(w * tilt)}) translate(-54 -75)`}><path d="M4 5 H112 V155 H4 Z" fill={INK} opacity="0.35" /><path d="M0 0 H108 V150 Q80 147 54 150 T0 150 Z" fill={CREAM} {...line} strokeWidth="3" /><Page ink="#1B2134" /><path d="M96 150 L108 138 V150 Z" fill="#D8CFB6" {...line} strokeWidth="1.6" /></g></g>; })()}
      </g>
      <rect x="8" y="8" width="184" height="184" rx="15" fill="none" stroke={INK} strokeWidth="5" />
    </g>
  );
};
