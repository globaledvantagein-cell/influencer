import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, back, d, ease, none, o, reach } from "./objectStyle";
import { FREE, LOOP, SHUT, bottleTilt, doorAngle, doorSpeed, liquidTilt, noteTilt } from "./fridgeMotion";
import { type Vec3, camera } from "./physics";
import { soften, tint } from "./softSteps";
import { swell } from "./motion";

/**
 * Fridge, drawn in real perspective and moved by a simulation (fridgeMotion.ts).
 * Built like the ones in German kitchens: fridge above, freezer drawers below, glass shelves on side rails, a crisper
 * with its own glass top, a light strip, racks in the door. Food lies where it belongs: jam and butter on top, milk in
 * the middle, sausage on the cold glass above the crisper, vegetables in it, drinks and sauces in the door.
 * What happens: the seal lets go, the door swings out on its own weight; the light comes up; cold
 * air, heavier than the warm room, pours over the shelf edges and runs out along the floor; the crisper slides out and
 * back; the door is pushed, trapped air brakes it and the magnets draw it shut.
 */
const MINT = "#8FD6BE";
const MINT_D = "#5FB59A";
const MINT_L = "#C9EFE2";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const ORANGE = "#F08A3C";

const cam = camera(84, 34, 430);
const [L, R] = [36, 122]; // cabinet
const [IL, IR, IT, IB] = [42, 116, 12, 128]; // inside of the fridge compartment
const DEEP = -50;
const quad = (a: Vec3, b: Vec3, c: Vec3, e: Vec3) => cam.path([a, b, c, e]);
/** Round-cornered rectangle on any plane: `at` turns (u, v) into a point in space. */
const roundRect = (at: (u: number, v: number) => Vec3, u0: number, v0: number, u1: number, v1: number, r: number) => {
  const points: Vec3[] = [];
  ([[u1 - r, v0 + r, -90], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180]] as const).forEach(([cu, cv, from]) => {
    for (let k = 0; k <= 5; k++) {
      const a = ((from + k * 18) * Math.PI) / 180;
      points.push(at(cu + Math.cos(a) * r, cv + Math.sin(a) * r));
    }
  });
  return cam.path(points);
};
/** A thing standing upright at a point in space, drawn with its foot at the origin. */
const Stand: React.FC<{ at: Vec3; children: React.ReactNode; tilt?: number }> = ({ at, children, tilt = 0 }) => {
  const [x, y] = cam.point(at);
  return <g transform={`translate(${x} ${y}) scale(${cam.scaleAt(at[2])}) rotate(${tilt})`}>{children}</g>;
};
const thin = { ...d, strokeWidth: 2.3 };

/* ---------------------------------------------------------------- food, foot at (0, 0) */
const Milk = () => (
  <>
    <path d="M-7 0 V-16 L-4.4 -22 H4.4 L7 -16 V0 Z" fill={PAPER} {...thin} />
    <path d="M2.6 -20.8 H4 L6 -16 V-1.2 H2.6 Z" fill={PAPER_D} {...none} />
    <path d="M-7 -16 H7 M-4.4 -22 V-24.6 H4.4 V-22" fill="none" {...thin} strokeWidth={1.8} />
    <path d="M-6 -8 Q-2.6 -11.4 0 -8 T6 -8 V-1.2 H-6 Z" fill={BLUE} />
    <path d="M-3.4 -12.8 h6" stroke={BLUE_D} strokeWidth="1.9" strokeLinecap="round" />
  </>
);
const Jam = ({ fill, shade }: { fill: string; shade: string }) => (
  <>
    <path d="M-5.6 0 Q-6.4 0 -6.4 -1.6 V-10 Q-6.4 -12 -4.4 -12 H4.4 Q6.4 -12 6.4 -10 V-1.6 Q6.4 0 5.6 0 Z" fill={fill} {...thin} />
    <path d="M3 -11 H4.4 Q5.4 -11 5.4 -10 V-1 H3 Z" fill={shade} {...none} />
    <rect x="-6" y="-16" width="12" height="4.4" rx="1.2" fill={PAPER} {...thin} strokeWidth={1.9} />
    <path d="M-3.6 -16 v4 M0 -16 v4 M3.6 -16 v4" stroke={RED} strokeWidth="1.2" />
    <rect x="-4" y="-8.8" width="7" height="5" rx="0.8" fill={PAPER} />
    <path d="M-4.6 -9.6 V-3" stroke={PAPER} strokeWidth="1" strokeLinecap="round" opacity="0.7" />
  </>
);
const Butter = () => (
  <>
    <path d="M-12 0 Q-12.6 -2.4 -10 -2.4 H10 Q12.6 -2.4 12 0 Z" fill={SKY} {...thin} strokeWidth={1.9} />
    <path d="M-8.6 -2.4 V-8.6 L-5.4 -10.8 H9 V-4.6 L6 -2.4 Z" fill={YELLOW_L} {...thin} />
    <path d="M6 -2.4 V-8.6 L9 -10.8 M-8.6 -8.6 H6" fill="none" {...thin} strokeWidth={1.7} />
    <path d="M6.8 -8 L8.2 -9.2 V-5 L6.8 -4 Z" fill={YELLOW_D} />
  </>
);
const Cheese = () => (
  <>
    <path d="M-12 -2 L9 -13.4 Q12 -10 12 -5 V0 H-12 Z" fill={YELLOW} {...thin} />
    <path d="M-12 -4.6 H12 V0 H-12 Z" fill={YELLOW_D} {...thin} strokeWidth={1.7} />
    <circle cx="4.6" cy="-8" r="1.9" fill={YELLOW_D} stroke={INK} strokeWidth="1" />
    <circle cx="-2" cy="-6.6" r="1.2" fill={YELLOW_D} />
    <circle cx="8.6" cy="-2.2" r="1.1" fill={YELLOW} />
  </>
);
const Yoghurt = ({ fill }: { fill: string }) => (
  <>
    <path d="M-5.4 -9.4 H5.4 L4.4 0 H-4.4 Z" fill={PAPER} {...thin} />
    <path d="M-4.9 -7 H4.9 L4.5 -2.4 H-4.5 Z" fill={fill} />
    <ellipse cy="-9.6" rx="6" ry="1.7" fill={STEEL} {...thin} strokeWidth={1.7} />
    <path d="M4.6 -10.6 l2.8 -2" {...thin} strokeWidth={1.7} />
  </>
);
const Sausage = () => (
  <>
    <path d="M-15 0 Q-16 -2.4 -13 -2.4 H13 Q16 -2.4 15 0 Z" fill={PAPER} {...thin} strokeWidth={1.9} />
    {[-9, -3.4, 2.2].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="-5.4" rx="4.9" ry="4.4" fill="#E58A84" {...thin} strokeWidth={1.8} />
        <path d={`M${x - 1.6} -6.4 h0.6 M${x + 1} -4.4 h0.6 M${x + 0.4} -7.4 h0.5`} stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" />
      </g>
    ))}
    <path d="M7 -2.4 Q8 -8 12 -7.6 Q15 -6 13.6 -2.4 Z" fill="#C75A54" {...thin} strokeWidth={1.8} />
  </>
);
const Box = () => (
  <>
    <path d="M-12 0 L-13 -9 H13 L12 0 Z" fill={SKY} fillOpacity="0.85" {...thin} />
    <path d="M-10.4 -1.6 L-11 -6 Q-6 -8 -2 -5.6 T6 -6 T11 -6 L10.6 -1.6 Z" fill={ORANGE} />
    <path d="M-5 -4 h2 M2 -3.4 h2 M6 -4.4 h1.6" stroke={GREEN} strokeWidth="1.8" strokeLinecap="round" />
    <rect x="-14.4" y="-12" width="28.8" height="3.6" rx="1.4" fill={BLUE} {...thin} strokeWidth={1.9} />
  </>
);
/** Bottle whose liquid stays level while the bottle leans: `lean` tips the surface the other way. */
const Bottle = ({ glass, liquid, cap, label, h, lean }: { glass: string; liquid: string; cap: string; label: string; h: number; lean: number }) => (
  <>
    <path d={`M-6 0 V${-h * 0.56} C-6 ${-h * 0.7} -2.6 ${-h * 0.7} -2.6 ${-h * 0.8} V${-h * 0.92} H2.6 V${-h * 0.8} C2.6 ${-h * 0.7} 6 ${-h * 0.7} 6 ${-h * 0.56} V0 Z`} fill={glass} {...thin} />
    <path d={`M-5 -1.2 V${-h * 0.5 + lean * 0.22} L5 ${-h * 0.5 - lean * 0.22} V-1.2 Z`} fill={liquid} />
    <path d={`M-5.6 ${-h * 0.36} H5.6 V${-h * 0.13} H-5.6 Z`} fill={label} stroke={INK} strokeWidth="1.3" />
    <path d={`M-2.6 ${-h * 0.25} h5`} stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    <rect x="-3.4" y={-h} width="6.8" height={h * 0.1} rx="1" fill={cap} {...thin} strokeWidth={1.7} />
    <path d={`M-3.9 ${-h * 0.54} V${-h * 0.4}`} stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
  </>
);
const Squeeze = ({ fill, shade, cap }: { fill: string; shade: string; cap: string }) => (
  <>
    <path d="M-4.6 0 Q-5.8 -7 -4.8 -13 Q-4.4 -16 -1.8 -16.6 H1.8 Q4.4 -16 4.8 -13 Q5.8 -7 4.6 0 Z" fill={fill} {...thin} />
    <path d="M1.8 -15.4 Q3.6 -14.8 3.9 -12.6 Q4.7 -7 3.8 -1.2 H1.6 Z" fill={shade} />
    <path d="M-1.8 -16.6 L-1 -20.6 H1 L1.8 -16.6 Z" fill={cap} {...thin} strokeWidth={1.7} />
    <path d="M-3 -9.4 h4.6" stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" />
  </>
);

/**
 * Cold air: heavier than the room, so it slides off the shelf edges, falls at a steady speed and runs out over the floor
 * in a thin layer that slows down as it spreads (distance grows with time to the power 2/3, like any heavy current).
 */
const ColdAir = ({ c, open }: { c: number; open: number }) => (
  <g>
    {Array.from({ length: 60 }, (_, i) => {
      const born = FREE + 4 + i * 2.1;
      const age = c - born;
      if (age < 0 || age > 110 || born > SHUT - 14) return null;
      const lane = ((i * 37) % 100) / 100;
      const from = [100, 126, 74][i % 3];
      const speed = 1.5 + (i % 4) * 0.12;
      const y = Math.min(181, from + speed * (age - 9 * (1 - Math.exp(-age / 9))));
      const down = 9 + (181 - from) / speed;
      const landed = Math.max(0, age - down);
      const side = lane < 0.42 ? -1 : 1;
      const x0 = IL + 4 + lane * (IR - IL - 8);
      const x = x0 + side * 3.2 * landed ** (2 / 3) + Math.sin(age / 9 + i * 1.7) * 1.2;
      const [px, py] = cam.point([x, y, 8 + Math.min(1, age / 16) * 8]);
      if (landed > 18) return null;
      const fade = soften(age, 0, 14) * (1 - soften(landed, 0, 18));
      const len = 9 + Math.min(1, age / 14) * 8;
      const w = 2.6 + Math.sin(age / 11 + i * 2) * 1.6;
      return <path key={i} d={`M${px} ${py - len} q${w} ${len * 0.25} 0 ${len * 0.5} t0 ${len * 0.5}`} fill="none" stroke={PAPER} strokeWidth={2 + (i % 3) * 0.5} strokeLinecap="round" opacity={fade * 0.75 * Math.min(1, open * 3)} />;
    })}
    {/* the front edge of the layer on the floor */}
    {[-1, 1].map((s) => {
      const age = Math.max(0, c - FREE - 46);
      const reachX = 44 * (1 - Math.exp(-(age ** 1.3) / 60));
      const fade = soften(age, 0, 20) * (1 - soften(c, SHUT - 14, SHUT + 20));
      const x = s < 0 ? L + 4 - reachX * 0.7 : R - 2 + reachX;
      return <path key={s} d={`M${s < 0 ? L + 12 : R - 12} 183 H${x} q${s * 6} -1 ${s * 4} -4 q${-s * 3} -3 ${-s * 7} 0 q${-s * 4} -5 ${-s * 10} -1 q${-s * 5} -4 ${-s * 9} 1`} fill={PAPER} stroke={SKY} strokeWidth="1.6" strokeLinejoin="round" opacity={fade * 0.85} />;
    })}
  </g>
);

export const FridgeObject: Draw = ({ t }) => {
  const c = t % LOOP;
  const angle = doorAngle(t);
  const a = (angle * Math.PI) / 180;
  const open = Math.min(1, angle / 60);
  const isOpen = angle > 0.4;
  // the switch in the frame turns the light on as soon as the door leaves it; the lamp needs a moment to come up
  const light = soften(angle, 1, 34);
  const rack = reach(c, [84, 116, 128, 160], [0, 1, 1, 0]); // the crisper
  const pull = rack * 44;
  const veg = 2.2 * (swell((c - 98) / 34) - swell((c - 142) / 34)); // it leans a little when the drawer slows down
  const tilt = bottleTilt(t);
  const lean = liquidTilt(t);
  const appear = back(t, 0, 13);

  /* the door: u runs from the hinge to the free edge, n from the inside face outwards */
  const HINGE = R;
  const W = R - L;
  const onDoor = (u: number, y: number, n = 0): Vec3 => [HINGE - Math.cos(a) * u + Math.sin(a) * n, y, Math.sin(a) * u + Math.cos(a) * n + 0.5];
  const T = 7; // its thickness
  const [DT, DB] = [4, 131];
  const seesFront = cam.point(onDoor(W, 60, T))[0] < cam.point(onDoor(0, 60, T))[0];
  // near the moment the door is seen edge-on, what stands out from it comes and goes softly
  const [turnedIn, turnedOut] = [cam.point(onDoor(W, 60, 0))[0] - cam.point(onDoor(0, 60, 0))[0], cam.point(onDoor(0, 60, T))[0] - cam.point(onDoor(W, 60, T))[0]].map((wide) => (Math.abs(angle) < 45 ? 1 : soften(wide, 0, 15)));
  const seesInside = cam.point(onDoor(W, 60, 0))[0] > cam.point(onDoor(0, 60, 0))[0];
  const front = (u0: number, v0: number, u1: number, v1: number, r: number) => roundRect((u, v) => onDoor(u, v, T), u0, v0, u1, v1, r);
  const inside = (u0: number, v0: number, u1: number, v1: number, r: number, n = 0) => roundRect((u, v) => onDoor(u, v, n), u0, v0, u1, v1, r);
  /** the thickness of the door: its outline swept from the outside face to the inside one */
  const slab = (
    <>
      {[T, T * 0.66, T * 0.33, 0].map((n) => <path key={n} d={inside(0, DT, W, DB, 7, n)} fill={INK} {...o} />)}
      {[T, T * 0.75, T * 0.5, T * 0.25, 0].map((n) => <path key={n} d={inside(0, DT, W, DB, 7, n)} fill={n > T * 0.3 ? MINT_D : PAPER} stroke={n > T * 0.3 ? MINT_D : PAPER} strokeWidth="1" />)}
    </>
  );
  const racks: { y: number; things: { u: number; node: React.ReactNode }[] }[] = [
    { y: 42, things: [
      { u: 18, node: <Yoghurt fill={RED} /> },
      { u: 36, node: <Jam fill="#8E4FB0" shade="#6B3788" /> },
      { u: 56, node: <Yoghurt fill={GREEN} /> },
    ] },
    { y: 78, things: [
      { u: 16, node: <Squeeze fill={RED} shade={RED_D} cap={PAPER} /> },
      { u: 33, node: <Squeeze fill={YELLOW} shade={YELLOW_D} cap={RED} /> },
      { u: 52, node: <Jam fill={ORANGE} shade="#C9641C" /> },
    ] },
    { y: 121, things: [
      { u: 15, node: <Bottle glass="#4FA06E" liquid="#2F7A4E" cap={YELLOW} label={PAPER} h={32} lean={lean} /> },
      { u: 32, node: <Bottle glass={PAPER} liquid={ORANGE} cap={GREEN} label={YELLOW_L} h={30} lean={lean} /> },
      { u: 49, node: <Bottle glass={SKY} liquid={BLUE_L} cap={BLUE} label={PAPER} h={33} lean={lean} /> },
      { u: 65, node: <Bottle glass="#A8683A" liquid="#7A4824" cap={RED} label={YELLOW} h={28} lean={lean} /> },
    ] },
  ];
  const wall = tint("#5E6C8C", "#F3F7FF", light);
  const wallSide = tint("#4A5674", "#D7E3F7", light);
  const shelf = (y: number, front2: number) => (
    <g key={y}>
      <path d={quad([IL, y, front2], [IR, y, front2], [IR, y, DEEP], [IL, y, DEEP])} fill={SKY} fillOpacity="0.75" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={cam.path([[IL + 16, y, front2], [IL + 26, y, DEEP]], true)} stroke={PAPER} strokeWidth="3" opacity="0.7" />
    </g>
  );
  const rim = (y: number, front2: number) => (
    <path key={y} d={quad([IL, y, front2], [IR, y, front2], [IR, y + 3.2, front2], [IL, y + 3.2, front2])} fill={PAPER} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
  );
  const drawer = pull - 3;
  return (
    <>
      <path d="M4 186 H196" {...o} />
      <g transform={`translate(0 ${(1 - appear) * 50})`} opacity={ease(t, 0, 5)}>
        <path d={`M${L + 9} 181 v5 M${R - 9} 181 v5`} {...o} strokeWidth={8} />
        {/* cabinet */}
        <path d={`M${L + 7} 4 H${R - 7} Q${R} 4 ${R} 11 V176 Q${R} 182 ${R - 6} 182 H${L + 6} Q${L} 182 ${L} 176 V11 Q${L} 4 ${L + 7} 4 Z`} fill={MINT_D} {...o} />
        {/* ---- the compartment: five walls in perspective ---- */}
        <path d={quad([IL, IT, 0], [IR, IT, 0], [IR, IB, 0], [IL, IB, 0])} fill={INK} />
        <path d={quad([IL, IT, 0], [IL, IT, DEEP], [IL, IB, DEEP], [IL, IB, 0])} fill={wallSide} />
        <path d={quad([IR, IT, 0], [IR, IT, DEEP], [IR, IB, DEEP], [IR, IB, 0])} fill={wallSide} />
        <path d={quad([IL, IT, 0], [IR, IT, 0], [IR, IT, DEEP], [IL, IT, DEEP])} fill={tint("#414C68", "#E6EEFB", light)} />
        <path d={quad([IL, IB, 0], [IR, IB, 0], [IR, IB, DEEP], [IL, IB, DEEP])} fill={tint("#414C68", PAPER_D, light)} />
        <path d={quad([IL, IT, DEEP], [IR, IT, DEEP], [IR, IB, DEEP], [IL, IB, DEEP])} fill={wall} stroke={tint(INK, "#A9B8D3", light)} strokeWidth="1.4" strokeLinejoin="round" />
        {/* air duct with slots, drain, side rails that carry the shelves */}
        <path d={quad([71, 20, DEEP], [87, 20, DEEP], [87, 96, DEEP], [71, 96, DEEP])} fill={tint("#6B7898", PAPER, light)} stroke="#A9B8D3" strokeWidth="1.3" />
        {[26, 32, 54, 60, 82, 88].map((y) => <path key={y} d={cam.path([[75, y, DEEP], [83, y, DEEP]], true)} stroke="#8393B2" strokeWidth="1.9" strokeLinecap="round" />)}
        {[30, 44, 58, 74, 88].map((y) => [IL, IR].map((x) => <path key={`${x}${y}`} d={cam.path([[x, y, -5], [x, y, DEEP + 5]], true)} stroke="#A9B8D3" strokeWidth="1.8" />))}
        {/* light strip in the ceiling, and what it throws down */}
        <path d={quad([54, IT, -10], [104, IT, -10], [100, IT, -26], [58, IT, -26])} fill={tint(GREY, YELLOW_L, light * 2)} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        {light > 0 && <path d={quad([56, IT, -18], [102, IT, -18], [IR, IB, -8], [IL, IB, -8])} fill={YELLOW_L} opacity={0.26 * light} />}
        {/* ---- shelves with food, top to bottom, back to front ---- */}
        {shelf(43, -4)}
        <Stand at={[56, 43, -22]}><Butter /></Stand>
        <Stand at={[79, 43, -26]}><Jam fill={RED} shade={RED_D} /></Stand>
        <Stand at={[98, 43, -20]}><Cheese /></Stand>
        {rim(43, -4)}
        {shelf(73, -4)}
        <Stand at={[52, 73, -28]}><Milk /></Stand>
        <Stand at={[65, 73, -18]}><Milk /></Stand>
        <Stand at={[92, 73, -20]}><Box /></Stand>
        <Stand at={[92, 61.4, -20]}><Yoghurt fill={BLUE_L} /></Stand>
        {rim(73, -4)}
        {shelf(97, -2)}
        <Stand at={[62, 97, -16]}><Sausage /></Stand>
        <Stand at={[84, 97, -24]}><Yoghurt fill={RED} /></Stand>
        <Stand at={[101, 97, -18]}><g transform="scale(0.86)"><Cheese /></g></Stand>
        {/* ---- crisper: a clear box that slides out on its rails ---- */}
        {pull > 0 && <path d={quad([IL + 2, 103, 0], [IR - 2, 103, 0], [IR - 2, 103, drawer - 40], [IL + 2, 103, drawer - 40])} fill={INK} opacity={0.2 * Math.min(1, pull / 8)} />}
        <path d={quad([IL + 3, 103, drawer], [IL + 3, 103, drawer - 40], [IL + 5, 126, drawer - 40], [IL + 5, 126, drawer])} fill={SKY} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={quad([IR - 3, 103, drawer], [IR - 3, 103, drawer - 40], [IR - 5, 126, drawer - 40], [IR - 5, 126, drawer])} fill={SKY} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <Stand at={[52, 124, drawer - 14]} tilt={veg}>
          <path d="M-7 0 Q-13 -8 -7 -14 Q-2 -20 4 -15 Q12 -13 10 -5 Q9 0 4 1 Z" fill={GREEN} {...thin} />
          <path d="M0 -1 V-13 M0 -6 L-5 -10 M0 -5 L5 -9" stroke="#7ED6A3" strokeWidth="1.8" strokeLinecap="round" />
        </Stand>
        <Stand at={[68, 124, drawer - 10]} tilt={-veg * 1.4}>
          <path d="M-5.6 -13 Q-9 -20 -13 -20 M-5 -13 Q-5 -20 -3 -24 M-4 -13 Q0 -18 5 -19" stroke={GREEN_D} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M-9 -12 Q-4 -16 0 -11 Q6 -4 9 1 Q-1 0 -7 -5 Q-10 -9 -9 -12 Z" fill={ORANGE} {...thin} />
          <path d="M-5 -10 l3 -1.6 M0 -6 l2.4 -1.6" stroke="#C9641C" strokeWidth="1.6" strokeLinecap="round" />
        </Stand>
        {[82, 94, 88].map((x, i) => (
          <Stand key={x} at={[x, i === 2 ? 115 : 124, drawer - 10]} tilt={veg * (i + 1)}>
            <circle cy="-6" r="6.6" fill={RED} {...thin} />
            <path d="M2 -12 Q6 -9 5 -3 Q4 0 1 0.2 Q4.6 -6 2 -12 Z" fill={RED_D} />
            <path d="M-3 -12 L0 -10.6 L3 -12.4 M0 -10.6 V-13.6" fill="none" stroke={GREEN_D} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="-2.4" cy="-7.6" r="1.1" fill="#FF8A8F" />
          </Stand>
        ))}
        <Stand at={[106, 124, drawer - 12]} tilt={-veg}>
          <path d="M-5 0 Q-7 -12 -2 -17 Q3 -20 5 -15 Q7 -6 4 1 Z" fill={GREEN_D} {...thin} />
          <path d="M-2.6 -4 Q-3.6 -10 -0.6 -14" fill="none" stroke="#7ED6A3" strokeWidth="1.7" strokeLinecap="round" />
        </Stand>
        <path d={roundRect((u, v) => [u, v, drawer], IL + 2, 103, IR - 2, 126.6, 3)} fill={SKY} fillOpacity="0.5" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d={roundRect((u, v) => [u, v, drawer + 1], IL + 2, 102, IR - 2, 108, 2)} fill={PAPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={cam.path([[70, 105.4, drawer + 1], [88, 105.4, drawer + 1]], true)} stroke={STEEL_D} strokeWidth="2.8" strokeLinecap="round" />
        <path d={cam.path([[IL + 7, 112, drawer], [IL + 9, 122, drawer]], true)} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
        {pull < 6 && rim(97, -2)}
        {pull >= 6 && <path d={quad([IL, 97, -2], [IR, 97, -2], [IR, 100.2, -2], [IL, 100.2, -2])} fill={PAPER} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />}
        <path d={quad([IL, IT, 0], [IR, IT, 0], [IR, IB, 0], [IL, IB, 0])} fill="none" {...d} />
        {/* ---- freezer: three drawers' worth behind one front, grille ---- */}
        <path d={`M${L + 4} 134 H${R - 4} Q${R} 134 ${R} 138 V172 Q${R} 176 ${R - 4} 176 H${L + 4} Q${L} 176 ${L} 172 V138 Q${L} 134 ${L + 4} 134 Z`} fill={MINT} {...o} />
        <path d={`M${R - 12} 136.4 H${R - 5} Q${R - 2.4} 136.4 ${R - 2.4} 139 V171 Q${R - 2.4} 173.6 ${R - 5} 173.6 H${R - 15} Q${R - 9} 156 ${R - 12} 136.4 Z`} fill={MINT_D} {...none} />
        <path d={`M${L + 7} 140 H${L + 38}`} stroke={MINT_L} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M58 147 H100" {...o} strokeWidth={7} />
        <path d="M59 147 H99" stroke={STEEL} strokeWidth="3" strokeLinecap="round" />
        <path d="M60 145.8 H86" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" />
        <g transform="translate(79 163)">
          {[0, 60, 120].map((r) => <path key={r} d="M0 -6.4 V6.4 M-2.2 -5 L0 -3 L2.2 -5 M-2.2 5 L0 3 L2.2 5" fill="none" stroke={PAPER} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${r})`} />)}
        </g>
        <path d={`M${L + 12} 179.4 H${R - 12}`} stroke={INK} strokeWidth="2" strokeDasharray="5 3" />

        {/* ---- the door ---- */}
        {isOpen && seesInside && (
          <>
            {/* outer skin peeping out behind, liner, seal, moulded frame */}
            {slab}
            <path d={inside(0, DT, W, DB, 7)} fill={PAPER} {...o} strokeWidth={4} />
            <path d={inside(3, DT + 3, W - 3, DB - 3, 5)} fill="none" stroke={GREY} strokeWidth="3" />
            <path d={inside(7, DT + 7, W - 7, DB - 6, 4)} fill={PAPER_D} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
            <path d={inside(7, DT + 7, W - 7, DB - 6, 4)} fill={YELLOW_L} opacity={0.28 * light} />
            {racks.map(({ y, things }) => (
              <g key={y} opacity={turnedIn}>
                {/* bottom of the rack, things standing in it, then its clear front with the steel rail */}
                <path d={quad(onDoor(8, y, 0), onDoor(W - 8, y, 0), onDoor(W - 8, y, -13), onDoor(8, y, -13))} fill={SKY} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
                {things.map(({ u, node }) => <Stand key={u} at={onDoor(u, y, -6.5)} tilt={tilt * 0.8}>{node}</Stand>)}
                <path d={quad(onDoor(8, y - 11, -13), onDoor(W - 8, y - 11, -13), onDoor(W - 8, y, -13), onDoor(8, y, -13))} fill={SKY} fillOpacity="0.62" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
                <path d={quad(onDoor(W - 8, y - 11, 0), onDoor(W - 8, y - 11, -13), onDoor(W - 8, y, -13), onDoor(W - 8, y, 0))} fill={SKY} fillOpacity="0.8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
                <path d={cam.path([onDoor(8, y - 11, -13), onDoor(W - 8, y - 11, -13)], true)} stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
                <path d={cam.path([onDoor(8, y - 11, -13), onDoor(W - 8, y - 11, -13)], true)} stroke={STEEL} strokeWidth="1.8" strokeLinecap="round" />
              </g>
            ))}
          </>
        )}
        {(!isOpen || !seesInside) && (
          <>
            {slab}
            {/* free edge with the seal, seen while the door is ajar */}
            {isOpen && (
              <>
                <path d={cam.path([onDoor(W, DT + 7, 1), onDoor(W, DB - 7, 1)], true)} stroke={GREY} strokeWidth="2.6" />
              </>
            )}
            {seesFront && (
              <>
                <path d={front(0, DT, W, DB, 7)} fill={MINT} {...o} />
                <path d={cam.path([onDoor(3, DT + 6, T), onDoor(12, DT + 3, T), onDoor(9, 60, T), onDoor(13, DB - 3, T), onDoor(3, DB - 5, T)])} fill={MINT_D} {...none} />
                <path d={cam.path([onDoor(W - 5, 34, T), onDoor(W - 5, 15, T), onDoor(W - 8, 12, T), onDoor(W - 34, 12, T)], true)} fill="none" stroke={MINT_L} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <g opacity={turnedOut}>
                {/* bar handle on two posts, near the free edge */}
                {[62, 104].map((y) => <path key={y} d={cam.path([onDoor(W - 9, y, T), onDoor(W - 9, y, T + 5)], true)} stroke={INK} strokeWidth="6" strokeLinecap="round" />)}
                <path d={cam.path([onDoor(W - 9, 56, T + 6), onDoor(W - 9, 110, T + 6)], true)} stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
                <path d={cam.path([onDoor(W - 9, 56, T + 6), onDoor(W - 9, 110, T + 6)], true)} stroke={STEEL} strokeWidth="4" strokeLinecap="round" />
                <path d={cam.path([onDoor(W - 8, 58, T + 6), onDoor(W - 8, 96, T + 6)], true)} stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" />
                </g>
                {/* shopping list on a magnet: it hangs from one point, so air and shocks swing it */}
                {(() => {
                  const [hx, hy] = cam.point(onDoor(33, 34, T + 0.5));
                  const wide = Math.max(0.08, Math.cos(a));
                  return (
                    <g transform={`translate(${hx} ${hy}) scale(${wide * cam.scaleAt(Math.sin(a) * 33)} ${cam.scaleAt(Math.sin(a) * 33)}) rotate(${noteTilt(t)})`}>
                      <path d={`M-15 -3 H15 V34 Q${8 + noteTilt(t) * 0.3} ${36 - Math.abs(doorSpeed(t))} 0 34 T-15 34 Z`} fill={PAPER} {...d} strokeWidth={2.6} />
                      <path d="M10 -1.6 H13.6 V33 H10 Z" fill={PAPER_D} {...none} />
                      {["M-10 9 l2 2.4 l3.6 -4.6", "M-10 18 l2 2.4 l3.6 -4.6", "M-10 27 h5"].map((p, i) => <path key={p} d={p} fill="none" stroke={i < 2 ? GREEN : GREY} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />)}
                      <path d="M-1 10 h9 M-1 19 h6 M-1 28 h8" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
                      <circle r="4.6" fill={RED} {...d} strokeWidth={2.4} />
                      <circle cx="-1.4" cy="-1.4" r="1.2" fill="#FF8A8F" />
                    </g>
                  );
                })()}
                {/* temperature display */}
                <path d={front(12, 88, 28, 97, 2)} fill={INK} />
                <path d={cam.path([onDoor(24, 92.5, T), onDoor(20, 92.5, T)], true)} stroke="#7ED6A3" strokeWidth="2" strokeLinecap="round" />
                <path d={cam.path([onDoor(17, 92.5, T), onDoor(16, 92.5, T)], true)} stroke={BLUE_L} strokeWidth="2.6" strokeLinecap="round" />
              </>
            )}
          </>
        )}
        {/* hinge caps */}
        {[7, 131].map((y) => <rect key={y} x={R - 8} y={y - 4} width="9" height="5" rx="1.6" fill={STEEL} {...d} strokeWidth={2.2} />)}
        <ColdAir c={c} open={open} />
      </g>
    </>
  );
};
