import React from "react";
import { BLUE, BLUE_D, type Draw, GREEN, GREY, INK, PAPER, RED, back, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Box, Cast, type Tones, Turned3, type V, type View, Wire, createView, flatPath, hull, range, ringOf, roundedRect, smooth } from "./officeSpace";
import { SHARE, barAt, lightAt, pointerAt, pressAt, ringingAt, rippleAt, sharedAt, tileAt, voiceAt, waterAt, waveAt } from "./videocallMotion";

/**
 * Job interview by video call: desk with monitor, camera, ring light and headset. No people: the windows show an empty office chair, a plant, an
 * armchair and the sound of one's own voice; then the CV is shared. Sources: briefs/videocall.md. x to the right, y away from us, z up; the desk is z = 0.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const WOOD: Tones = { fill: "#D9A05F", shade: "#A8713A", light: "#EBC08A" };
const BLACK: Tones = { fill: "#3A404B", shade: "#22262D", light: "#5C6574" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F1F4F9" };
const WHITE: Tones = { fill: "#EDF1F6", shade: "#B9C3D1", light: "#FFFFFF" };
const PADS: Tones = { fill: "#4A515E", shade: "#2B3038", light: "#717B8B" };

const DESK = { half: 82, back: 52, front: -32 };
const SCREEN = { x: -54, z: 83, w: 100, h: 56, y: 26 }; // upper left corner, size, its plane
const at = (u: number, v: number, near = 0): V => [SCREEN.x + u, SCREEN.y - near, SCREEN.z - v];

/* ---------------------------------------------------------------- pictures in the windows, drawn in 46 x 19.5 */
const [TW, TH] = [46, 19.5];
const Bars = ({ x, y, n, high, wide, t, loud, fill }: { x: number; y: number; n: number; high: number; wide: number; t: number; loud: number; fill: string }) => (
  <path d={range(n).map((k) => { const h = Math.max(0.35, high * barAt(k, t) * loud * (1 - 0.5 * Math.abs((k - (n - 1) / 2) / n))); return `M${(x + k * wide).toFixed(2)} ${(y - h / 2).toFixed(2)} v${h.toFixed(2)}`; }).join(" ")} fill="none" stroke={fill} strokeWidth={wide * 0.55} strokeLinecap="round" />
);
const OfficeRoom = () => (
  <>
    <rect width={TW} height={TH} fill="#BFD7EE" />
    <rect y={15.6} width={TW} height={TH - 15.6} fill="#8FA9C4" />
    {/* shelf with files */}
    <rect x={2.4} y={2} width={15} height={13.6} fill="#8E5430" {...line(0.7)} />
    <path d="M3.4 7.6 H16.4 V3 H3.4 Z M3.4 14.6 H16.4 V9 H3.4 Z" fill="#5E3219" />
    <path d="M4.6 7.6 V3.8 M7 7.6 V3.8 M13.4 7.6 V4.2 M6 14.6 V10 M12.4 14.6 V10" fill="none" {...line(1.7, RED)} strokeLinecap="butt" />
    <path d="M9.4 7.6 V4.2 M8.4 14.6 V10.4 M14.8 14.6 V10" fill="none" {...line(1.7, "#F2B33D")} strokeLinecap="butt" />
    <path d="M11.2 7.6 L12 4 M4.6 14.6 V10.4 M10.4 14.6 V10" fill="none" {...line(1.4, "#2FA58E")} strokeLinecap="butt" />
    {/* office chair, empty */}
    <g transform="translate(0 -1.2)">
    <path d="M29 17.2 V13.4 M29 16.6 L24.4 18.2 M29 16.6 L33.6 18.2 M29 16.6 L29 18.6" fill="none" {...line(1.1)} />
    <path d="M24.4 3.4 Q29 2 33.6 3.4 Q34.4 7 33.2 10.6 Q29 11.6 24.8 10.6 Q23.6 7 24.4 3.4 Z" fill="#3E6FD0" {...line(0.8)} />
    <path d="M25.6 4.6 Q29 3.6 32.4 4.6" fill="none" {...line(0.7, "#8FB2F2")} />
    <path d="M23.4 12.2 H34.6 Q35.4 14.4 33.4 14.4 H24.6 Q22.6 14.4 23.4 12.2 Z" fill="#2C55AB" {...line(0.8)} />
    <path d="M22 12.4 V8.8 H24 M36 12.4 V8.8 H34" fill="none" {...line(0.9)} />
    </g>
    {/* picture on the wall */}
    <rect x={38} y={3.2} width={5.6} height={7} fill={PAPER} {...line(0.6)} />
    <path d="M38.8 9.2 L40.4 6.4 L41.4 7.8 L42.2 6.8 L43 9.2 Z" fill="#2FA58E" />
  </>
);
const PlantRoom = ({ t }: { t: number }) => (
  <>
    <rect width={TW} height={TH} fill="#F6E3C5" />
    <rect y={15.8} width={TW} height={TH - 15.8} fill="#D9B98C" />
    {/* window with a cloud */}
    <rect x={5} y={2} width={18} height={11.4} fill="#A9D8F5" {...line(0.8)} />
    <path d={`M${(8.2 + 1.6 * Math.sin(t / 70)).toFixed(2)} 7.4 h5.4 a1.5 1.5 0 0 0 0 -3 a2.2 2.2 0 0 0 -4 -0.4 a1.7 1.7 0 0 0 -1.4 3.4 Z`} fill={PAPER} />
    <path d="M14 2 V13.4 M5 7.7 H23" fill="none" {...line(0.7)} />
    <path d="M4 13.8 H24" fill="none" {...line(1.4)} />
    {/* plant */}
    <g transform={`rotate(${(1.4 * Math.sin(t / 24)).toFixed(2)} 33 12)`}>
      <path d="M33 12.4 C31 8 28 7 26 7.4 C26.6 10.4 29.6 12.2 33 12.4 Z M33 12.4 C30.4 7.6 31 4 33.4 1.6 C35.8 4.6 35.6 8.6 33 12.4 Z M33 12.4 C35 8.4 38 6.6 40.4 7 C40 10.2 36.8 12.4 33 12.4 Z" fill="#3FA066" {...line(0.7)} />
      <path d="M33 12 L28 8.6 M33 12 V4.4 M33 12 L38.2 8.4" fill="none" {...line(0.5, "#1D5A36")} />
    </g>
    <path d="M29.4 12 H36.6 L35.8 17.4 H30.2 Z" fill="#E0703F" {...line(0.8)} />
    <path d="M28.8 11.6 H37.2 V13.2 H28.8 Z" fill="#F29A6E" {...line(0.7)} />
  </>
);
const LoungeRoom = () => (
  <>
    <rect width={TW} height={TH} fill="#CFE9DD" />
    <rect y={15.4} width={TW} height={TH - 15.4} fill="#9CC4B2" />
    {/* standard lamp */}
    <path d="M10 17 V6 M7.4 17.2 H12.6" fill="none" {...line(0.9)} />
    <path d="M7.4 2 H12.6 L14.4 6.8 H5.6 Z" fill="#FFE08A" {...line(0.8)} />
    {/* armchair, empty */}
    <path d="M20.4 17 V18.4 M34.6 17 V18.4" fill="none" {...line(1.3)} />
    <path d="M20 10 Q19.6 3.4 24 3.4 H31 Q35.4 3.4 35 10 V13 H20 Z" fill="#E4572E" {...line(0.8)} />
    <path d="M22.4 11.4 H32.6 V15 H22.4 Z" fill="#F0805E" {...line(0.7)} />
    <path d="M17.6 10.4 Q17.4 8.6 19.6 8.6 Q21.8 8.6 21.8 10.6 V14.6 H33.2 V10.6 Q33.2 8.6 35.4 8.6 Q37.6 8.6 37.4 10.4 V17 H17.6 Z" fill="#C94420" {...line(0.8)} />
    <path d="M25 6 V6.1 M30 6 V6.1" fill="none" {...line(0.9, "#8E2C12")} />
  </>
);
const VoiceRoom = ({ t, loud }: { t: number; loud: number }) => (
  <>
    <rect width={TW} height={TH} fill="#27407A" />
    <circle cx={23} cy={9.4} r={8.4 + 0.5 * loud * barAt(2, t)} fill="#36559C" />
    <circle cx={23} cy={9.4} r={6.8} fill="#4C74CE" {...line(0.6)} />
    <Bars x={18.9} y={9.4} n={6} high={8.2} wide={1.64} t={t} loud={0.14 + 0.86 * loud} fill={PAPER} />
  </>
);

/** A window: its place on the screen, what it shows, the frame of the one who speaks, the little sound sign. */
const Tile = ({ view, x, y, w, i, t, open }: { view: View; x: number; y: number; w: number; i: number; t: number; open: number }) => {
  const k = (w / TW) * (0.2 + 0.8 * open);
  const [ox, oy] = [x + (w - TW * k) / 2, y + ((w / TW) * TH - TH * k) / 2];
  const loud = voiceAt(i, t);
  return (
    <g transform={`${view.lay(at(ox, oy), [k, 0, 0], [0, 0, -k])}`}>
      {i === 0 ? <OfficeRoom /> : i === 1 ? <PlantRoom t={t} /> : i === 2 ? <LoungeRoom /> : <VoiceRoom t={t} loud={loud} />}
      <rect width={TW} height={TH} fill="none" {...line(1.2)} />
      {loud > 0 && <rect x={0.9} y={0.9} width={TW - 1.8} height={TH - 1.8} fill="none" stroke="#4BE08A" strokeWidth={1.5} strokeLinejoin="round" opacity={loud} />}
      {i < 3 && (
        <>
          <rect x={2.2} y={14} width={8.6} height={3.8} rx={1.2} fill="#1B2436" />
          <Bars x={4} y={15.9} n={4} high={3} wide={1.7} t={t} loud={0.12 + 0.88 * loud} fill="#4BE08A" />
        </>
      )}
    </g>
  );
};

/** The shared page: a CV without name and picture. Drawn in 71.4 x 41. */
const Page = ({ grow }: { grow: number }) => (
  <>
    <rect width={71.4} height={41} fill="#3A4660" {...line(1.2)} />
    <rect x={11} y={2.6} width={49.4} height={38.4} fill={PAPER} {...line(0.9)} />
    <rect x={11.4} y={3} width={13.6} height={37.6} fill="#DCE7FB" />
    <text x={43} y={10.4} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={6.6} fill={INK}>LEBENSLAUF</text>
    <path d="M28 12.8 H57.6" fill="none" {...line(0.9, BLUE)} />
    {[["Beruf", 17.8, 1], ["Studium", 27.4, 0.86], ["Sprachen", 37, 0.7]].map(([text, y, k]) => (
      <React.Fragment key={text}>
        <text x={28} y={y as number} fontFamily="Barlow Condensed" fontWeight="700" fontSize={4.2} fill={BLUE_D}>{text}</text>
        <path d={y === 37 ? "" : `M28 ${(y as number) + 2.4} h${(29 * (k as number) * grow).toFixed(2)} M28 ${(y as number) + 4.8} h${(23 * (k as number) * grow).toFixed(2)}`} fill="none" {...line(0.8, GREY)} />
      </React.Fragment>
    ))}
    <path d={`M45.4 35.8 h${(10.6 * grow).toFixed(2)}`} fill="none" {...line(1.6, "#2FA58E")} />
    <path d="M14.4 8 h7.6 M14.4 11 h5.4 M14.4 14 h6.6 M14.4 22 h7.6 M14.4 25 h6 M14.4 28 h7" fill="none" {...line(0.8, "#8FA9D8")} />
  </>
);
const HANDSET = "M-3.4 -1.2 C-1.6 -2.8 1.6 -2.8 3.4 -1.2 L3.2 0.8 Q2.4 1.4 1.6 0.9 L1.4 -0.4 Q0 -0.9 -1.4 -0.4 L-1.6 0.9 Q-2.4 1.4 -3.2 0.8 Z";

const Monitor = ({ view, t }: { view: View; t: number }) => {
  const light = lightAt(t);
  const ringing = ringingAt(t);
  const shared = sharedAt(t);
  const screen = roundedRect(SCREEN.w, SCREEN.h, 1.4, 4).map(([u, v]) => at(u, v));
  const lay = (u: number, v: number, k = 1, near = 0) => view.lay(at(u, v, near), [k, 0, 0], [0, 0, -k]);
  const pointer = pointerAt(t);
  const ripple = rippleAt(t);
  const isShown = tileAt(0, t) > 0;
  const small = (41 - 6) / 4;
  const place = (i: number) => {
    const [x0, y0, w0] = [3 + (i % 2) * (TW + 2), 3 + Math.floor(i / 2) * (TH + 2), TW];
    const w1 = (small / TH) * TW;
    return { x: x0 + (97 - w1 - x0) * shared, y: y0 + (3 + i * (small + 2) - y0) * shared, w: w0 + (w1 - w0) * shared };
  };
  const button = (x: number, fill: string, picture: React.ReactNode, wide = 3.6) => (
    <g key={x} transform={lay(x, 50.4)}><rect x={-wide} y={-3.2} width={wide * 2} height={6.4} rx={3.2} fill={fill} {...line(0.9)} />{picture}</g>
  );
  return (
    <>
      {/* foot, neck, housing */}
      <Cast view={view} points={ringOf([-4, 32, 0.1], [0, 0, 1], [22, 11], 28).concat(ringOf([-4, 32, 12], [0, 0, 1], [18, 9], 20))} opacity={0.24} />
      <Turned3 view={view} foot={[-4, 34, 0]} shape={[[0, 19], [2, 19]]} tones={BLACK} outer={3.8} inner={1.4} />
      <Box view={view} from={[-10, 33, 2]} to={[2, 37, 40]} tones={BLACK} outer={3.6} inner={1.4} />
      <Box view={view} from={[SCREEN.x - 3.4, SCREEN.y, SCREEN.z - SCREEN.h - 6]} to={[SCREEN.x + SCREEN.w + 3.4, SCREEN.y + 5, SCREEN.z + 3.4]} tones={BLACK} outer={5} inner={1.6} />
      <path d={view.d([at(46, 59), at(54, 59)], true)} fill="none" {...line(1.4, "#8D97A8")} />
      <path d={view.d(screen)} fill={blend(light, "#12151B", "#1E2B4A")} {...line(1.6)} />

      {/* the call rings */}
      {ringing > 0 && (
        <g opacity={light * ringing}>
          <g transform={lay(50, 16.4)}>
            {[0, 1].map((k) => { const p = waveAt(k, t); return p < 0 ? null : <circle key={k} r={8.4 + p * 4.6} fill="none" stroke="#FFC27A" strokeWidth={1.6 * (1 - p)} opacity={0.9 * (1 - p)} />; })}
            <circle r={8.4} fill="#F08A24" {...line(1.2)} />
            <path d={HANDSET} fill={PAPER} transform={`rotate(${(-40 + 7 * Math.sin(t * 0.55)).toFixed(2)}) scale(1.6) translate(0 0.5)`} />
          </g>
          <g transform={lay(50, 35.2)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="6.4" fill={PAPER}>Vorstellungsgespräch</text></g>
          {[["Annehmen", 34, GREEN, 0], ["Ablehnen", 66, RED, 135]].map(([text, x, fill, turn]) => (
            <g key={text} transform={lay(x as number, 43.2)}>
              <rect x={-14} y={-4.4} width={28} height={8.8} rx={4.4} fill={fill as string} {...line(1.1)} />
              <path d={HANDSET} fill={PAPER} transform={`translate(-10.2 ${turn === 0 ? 0.2 : 0.6}) rotate(${turn === 0 ? -45 : 0}) scale(0.72)`} />
              <text x={2.6} y={1.8} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="4.9" fill={PAPER}>{text}</text>
            </g>
          ))}
        </g>
      )}

      {/* the windows, the shared page, the bar with its buttons */}
      {shared > 0.004 && <g transform={lay(3 + 35.7 * 0.8 * (1 - shared), 3 + 20.5 * 0.8 * (1 - shared), 0.2 + 0.8 * shared)}><Page grow={soft(t, SHARE + 16, SHARE + 44)} /></g>}
      {range(4).map((i) => { const open = tileAt(i, t); return open > 0.01 ? <Tile key={i} view={view} {...place(i)} i={i} t={t} open={open} /> : null; })}
      {isShown && (
        <g opacity={soft(t, 50, 53)}>
          <g transform={lay(4.6, 50.4)}>
            <circle r={1.3} cx={0.6} fill="#4BE08A" />
            <text x={3.2} y={1.7} fontFamily="Barlow Condensed" fontWeight="600" fontSize="4.6" fill="#D5DEEC">Verbunden</text>
          </g>
          {button(37.4, "#44506B", <path d="M-1 -2 Q0 -2.8 1 -2 V0 Q0 0.9 -1 0 Z M-1.9 -0.4 Q-1.8 1.5 0 1.5 Q1.8 1.5 1.9 -0.4 M0 1.5 V2.4" fill="none" {...line(0.7, PAPER)} />)}
          {button(46, "#44506B", <path d="M-2.2 -1.4 H0.7 V1.4 H-2.2 Z M1.3 -0.3 L2.5 -1.2 V1.2 L1.3 0.3 Z" fill={PAPER} {...line(0.5, PAPER)} />)}
          {button(54.6, blend(shared, "#44506B", BLUE), <path d="M-2.2 0.4 V2 H2.2 V0.4 M0 1 V-2.1 M-1.2 -1 L0 -2.2 L1.2 -1" fill="none" {...line(0.7, PAPER)} />)}
          {button(63.2, "#44506B", <path d="M-2.2 -1.8 H2.2 V0.9 H0.2 L-1 2.1 V0.9 H-2.2 Z" fill="none" {...line(0.7, PAPER)} />)}
          {button(75.4, RED, <path d={HANDSET} fill={PAPER} transform="translate(0 0.6) scale(0.8)" />, 6)}
        </g>
      )}

      {/* pointer */}
      {ripple >= 0 && <g transform={lay(pointer.x, pointer.y)}><circle r={1.5 + ripple * 6} fill="none" stroke={PAPER} strokeWidth={1.2 * (1 - ripple)} /></g>}
      <g transform={lay(pointer.x, pointer.y, 1 - 0.14 * pressAt(t), 0.4)}><path d="M0 0 L0 8.4 L2.1 6.6 L3.7 10 L5.4 9.2 L3.8 5.9 L6.4 5.6 Z" fill={PAPER} {...line(0.9)} /></g>
      {/* reflection of the light in the glass */}
      <path d={view.d([at(74, 0.6), at(86, 0.6), at(63, 55.4), at(51, 55.4)])} fill={PAPER} opacity="0.05" />

      {/* camera on the upper edge, its lamp says that it runs */}
      <Box view={view} from={[-15, SCREEN.y - 2, SCREEN.z + 3.6]} to={[7, SCREEN.y + 4, SCREEN.z + 13.4]} tones={BLACK} outer={3.4} inner={1.2} />
      <path d={view.d(ringOf([-5, SCREEN.y - 2.1, SCREEN.z + 9.2], [0, 1, 0], 3.1, 32))} fill="#0F1319" {...line(1, "#8D97A8")} />
      <path d={view.d(ringOf([-5, SCREEN.y - 2.2, SCREEN.z + 9.2], [0, 1, 0], 1.6, 24))} fill="#2B57B8" />
      <path d={view.d(ringOf([-5.8, SCREEN.y - 2.3, SCREEN.z + 10.1], [0, 1, 0], 0.6, 12))} fill={PAPER} />
      <path d={view.d(ringOf([3, SCREEN.y - 2.1, SCREEN.z + 9.2], [0, 1, 0], 1.1, 16))} fill={blend(soft(t, 44, 48), "#4A515E", "#4BE08A")} {...line(0.6)} />
    </>
  );
};

/* ---------------------------------------------------------------- ring light on its pole */
const LAMP: V = [-67, 40, 88];
const RingLight = ({ view, t }: { view: View; t: number }) => {
  const light = lightAt(t);
  const o = (y: number): V => [LAMP[0], y, LAMP[2]];
  const ring = (r: number, y = LAMP[1]) => ringOf(o(y), [0, 1, 0], r, 64);
  const both = (a: number, b: number, y = LAMP[1]) => `${view.d(ring(a, y))} ${view.d(ring(b, y))}`;
  return (
    <>
      <path d={both(22.4, 7.4)} fill="#FFE9A8" fillRule="evenodd" opacity={0.32 * light} />
      <Turned3 view={view} foot={[LAMP[0], 42, 0]} shape={[[0, 11], [2.4, 10.4], [3.4, 3]]} tones={BLACK} outer={3.6} inner={1.2} />
      <Box view={view} from={[LAMP[0] - 1.1, 41, 3]} to={[LAMP[0] + 1.1, 43.2, 72]} tones={STEEL} outer={3} inner={0.8} />
      <Box view={view} from={[LAMP[0] - 2, 40, 40]} to={[LAMP[0] + 2, 44.4, 45]} tones={BLACK} outer={2.4} inner={0.8} />
      <path d={both(18.2, 10.2, LAMP[1] + 2)} fill={BLACK.shade} fillRule="evenodd" {...line(2.8)} />
      <path d={both(18.2, 10.2)} fill={BLACK.light} fillRule="evenodd" {...line(1)} />
      <path d={both(16, 12.4)} fill={blend(light, "#C9D0DA", "#FFF6D8")} fillRule="evenodd" {...line(0.9)} />
      <path d={range(24).map((i) => { const q = (i / 24) * 2 * Math.PI; return view.d([[LAMP[0] + Math.cos(q) * 14.2, LAMP[1] - 0.2, LAMP[2] + Math.sin(q) * 14.2], [LAMP[0] + Math.cos(q + 0.05) * 14.2, LAMP[1] - 0.2, LAMP[2] + Math.sin(q + 0.05) * 14.2]], true); }).join(" ")} fill="none" {...line(1.3, blend(light, "#AEB7C4", "#FFD766"))} />
    </>
  );
};

/* ---------------------------------------------------------------- headset on its stand */
const HEAD: V = [68, 12, 0];
const Headset = ({ view }: { view: View }) => {
  const on = (x: number, y: number, z: number): V => [HEAD[0] + x, HEAD[1] + y, z];
  const band = (r: number, z = 33) => range(25).map((i) => { const q = (i / 24) * Math.PI; return on(Math.cos(q) * r, 0, z + Math.sin(q) * r * 1.12); });
  const pad = (s: number) => <Turned3 view={view} foot={on(s * 9.6, 0, 27)} axis={[s, 0, 0]} shape={[[0, 5.6], [0.8, 7], [3.4, 7], [4.2, 6.2], [6.6, 5.4], [7.2, 4.4]]} tones={PADS} outer={3.2} inner={1} n={72} crease={40} />;
  return (
    <>
      <Turned3 view={view} foot={on(0, 0, 0)} shape={[[0, 11], [2.4, 10.6], [3.4, 2.6]]} tones={WOOD} outer={3.6} inner={1.2} />
      <Box view={view} from={on(-1.6, -1.4, 3)} to={on(1.6, 1.4, 45)} tones={WOOD} outer={3.2} inner={1} />
      <Wire view={view} points={smooth([on(12, 2, 20), on(13, 4, 9), on(9, 10, 1.2), on(-4, 15, 0.8), on(-24, 21, 0.8), on(-52, 21, 0.8)], 7)} r={0.55} tones={BLACK} outer={1.6} />
      <path d={view.d([...band(14.2), ...band(11.4).reverse()])} fill={PADS.fill} {...line(3)} />
      <path d={view.d(band(13.1).slice(9, 21), true)} fill="none" {...line(1, PADS.light)} />
      <path d={view.d([...range(9).map((i) => band(11.6)[8 + i]), ...range(9).map((i) => band(9.6)[16 - i])])} fill={BLACK.shade} {...line(1.2)} />
      {pad(-1)}
      {pad(1)}
      <Wire view={view} points={smooth([on(-15, -1, 22), on(-15.4, -6, 15), on(-11, -11, 11), on(-4.6, -13, 10.4)], 7)} r={0.7} tones={PADS} outer={2} />
      <Turned3 view={view} foot={on(-5.4, -13, 10.4)} axis={[1, -0.2, 0]} n={40} shape={[[0, 1.2], [1, 2.3], [4.4, 2.3], [5.4, 1.2]]} tones={BLACK} outer={2.2} inner={0} />
    </>
  );
};

/* ---------------------------------------------------------------- things on the desk in front */
const Keyboard = ({ view }: { view: View }) => {
  const [x0, y0, w, d] = [-42, -24, 62, 21];
  const top = (x: number, y: number): V => [x0 + x, y0 + y, 4.2 + y * 0.07];
  const rows = [[14, 0], [14, 0.6], [13, 1.4], [12, 2.6]];
  return (
    <>
      <path d={flatPath(hull([[0, 0], [w, 0], [w, d], [0, d]].flatMap(([x, y]) => [top(x, y), [x0 + x, y0 + y, 0] as V]).map(view.p)))} fill={WHITE.shade} {...line(2.8)} />
      <path d={view.d([top(0, 0), top(w, 0), top(w, d), top(0, d)])} fill={WHITE.fill} {...line(0.8)} />
      {rows.map(([n, shift], r) => {
        const y = d - 5 - r * 4;
        const step = (w - 4 - shift) / n;
        return <path key={r} d={range(n).map((i) => { const x = 2 + shift + i * step; return view.d([top(x, y), top(x + step - 0.9, y), top(x + step - 0.9, y + 3.1), top(x, y + 3.1)]); }).join(" ")} fill={PAPER} {...line(0.45, "#7C8798")} />;
      })}
      <path d={view.d([top(16, 1.2), top(44, 1.2), top(44, 3.6), top(16, 3.6)])} fill={PAPER} {...line(0.45, "#7C8798")} />
      <path d={[[3, 1.2], [9.2, 1.2], [47, 1.2], [53, 1.2]].map(([x, y]) => view.d([top(x, y), top(x + 5, y), top(x + 5, y + 2.4), top(x, y + 2.4)])).join(" ")} fill="#D5DEEC" {...line(0.45, "#7C8798")} />
    </>
  );
};
const Glass = ({ view, t }: { view: View; t: number }) => {
  const [x, y, r, high] = [-50, 13, 6.4, 16];
  const level = 11 + waterAt(t) * 0.2;
  const ring = (z: number, k = 1) => ringOf([x, y, z], [0, 0, 1], (r - 0.7 + z * 0.05) * k, 36);
  return (
    <>
      <Cast view={view} points={[...ring(0), ...ring(high)]} opacity={0.16} />
      <path d={flatPath(hull([...ring(0), ...ring(high)].map(view.p)))} fill="#E4F1FA" {...line(3)} />
      <path d={flatPath(hull([...ring(1.8, 0.68), ...ring(level, 0.7)].map(view.p)))} fill="#9CCFF0" />
      <path d={view.d(ring(level, 0.7))} fill="#C9E7FA" {...line(0.9, "#5FA3CF")} />
      <path d={view.d(ring(high))} fill="none" {...line(1.4)} />
      <path d={view.d([[x - 2.9, y - 3.6, 4], [x - 3, y - 3.8, 13.4]], true)} fill="none" {...line(1.4, PAPER)} />
    </>
  );
};
const Notes = ({ view }: { view: View }) => {
  const on = (a: number, b: number, z = 2.8): V => { const q = 0.16; return [-76 + a * Math.cos(q) - b * Math.sin(q), -27 + a * Math.sin(q) + b * Math.cos(q), z]; };
  const sheet = (z: number) => [on(0, 0, z), on(22, 0, z), on(22, 26, z), on(0, 26, z)];
  return (
    <>
      <path d={flatPath(hull([...sheet(0), ...sheet(2.8)].map(view.p)))} fill="#C9A227" {...line(2.6)} />
      <path d={view.d(sheet(2.8))} fill="#FFF3C4" {...line(0.8)} />
      <path d={view.d([on(0, 22), on(22, 22), on(22, 26), on(0, 26)])} fill={RED} {...line(1)} />
      <path d={[[3, 18, 14], [3, 14.4, 11], [3, 10.8, 15], [3, 7.2, 9]].map(([a, b, len]) => view.d([on(a, b), on(a + len, b)], true)).join(" ")} fill="none" {...line(1.1, BLUE)} />
      <path d={view.d([on(9, 2.6, 3.8), on(24, 12, 3.8)], true)} fill="none" {...line(3.8)} />
      <path d={view.d([on(9, 2.6, 4), on(24, 12, 4)], true)} fill="none" {...line(2, "#2FA58E")} />
      <path d={view.d([on(11, 4.4, 4.4), on(23, 11.8, 4.4)], true)} fill="none" {...line(0.7, "#9BE3D3")} />
    </>
  );
};

export const VideocallObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const view = createView({ turn: 11, pitch: 21, far: 800, look: [0, 10, 40], at: [99, 104], zoom: 1.06 });
  const ground = 188 - Math.max(view.p([-DESK.half, DESK.front, -7])[1], view.p([DESK.half, DESK.front, -7])[1], view.p([DESK.half - 14, DESK.front + 6, -27])[1]);
  const { half, front } = DESK;
  const light = lightAt(t);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {[-half + 14, half - 24].map((x) => <Box key={x} view={view} from={[x, front + 6, -27]} to={[x + 10, front + 14, -22]} tones={BLACK} outer={3} inner={1} />)}
      {/* desk: frame with a drawer under a thick top */}
      <Box view={view} from={[-half + 9, front + 4, -23]} to={[half - 9, DESK.back - 4, -6]} tones={{ fill: "#A8713A", shade: "#7B4F24", light: "#A8713A" }} outer={3.4} inner={1.4} faces={{ a1: INK }} />
      <path d={view.d([[-30, front + 4, -8.6], [30, front + 4, -8.6], [30, front + 4, -20], [-30, front + 4, -20]])} fill="#BF8447" {...line(1.4)} />
      <Turned3 view={view} foot={[0, front + 4, -14.6]} axis={[0, -1, 0]} shape={[[0, 2.6], [2.2, 2.3]]} tones={STEEL} outer={2} inner={0.7} />
      <Box view={view} from={[-half, front, -7]} to={[half, DESK.back, 0]} tones={WOOD} outer={5} inner={1.8} />
      <path d={[[-70, 46, 40], [10, 48, 52], [28, -12, 24], [-46, 6, 30], [34, 30, 14]].map(([x, y, len]) => view.d([[x, y, 0], [x + len / 2, y + 0.8, 0], [x + len, y, 0]], true)).join(" ")} fill="none" {...line(0.9, "#C48A49")} />
      <path d={[[-74, -3, 50], [-10, -4.4, 40], [44, -2.6, 30]].map(([x, z, len]) => view.d([[x, front, z], [x + len, front, z]], true)).join(" ")} fill="none" {...line(0.8, "#B5793C")} />

      <RingLight view={view} t={t} />
      {/* light of the screen on the desk */}
      <path d={view.d([[-50, 24, 0], [42, 24, 0], [50, 0, 0], [-60, 0, 0]])} fill="#DCE8FF" opacity={0.28 * light} />
      <Monitor view={view} t={t} />
      <Headset view={view} />
      <Glass view={view} t={t} />
      <Notes view={view} />
      <Keyboard view={view} />
      {/* mouse on its mat */}
      <path d={view.d(roundedRect(24, 19, 3).map(([a, b]): V => [28 + a, -6 - b, 0.3]))} fill="#3A4660" {...line(2.2)} />
      <Turned3 view={view} foot={[40, -15.5, 0.4]} n={72} shape={[[0, 4.4], [1.6, 4.7], [2.6, 4.2], [3.4, 3.3], [3.9, 2.2], [4.2, 0.9]]} tones={WHITE} outer={2.6} inner={0} crease={80} />
      <path d={view.d([[40, -19.6, 2.6], [40, -16, 4.4]], true)} fill="none" {...line(0.9)} />
    </g>
  );
};
