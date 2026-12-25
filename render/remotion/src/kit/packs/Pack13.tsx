import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ARMS, type Cell, COLUMNS, GLOWS, litAt, memoryAt, PICTURE, RIDES, RIM, ROWS, trailAt, wheelAt } from "./pack13Lights";
import { dustAt, type Field, FLIGHT, flightOf, planeAt, smokeAt, strengthAt, windAt } from "./pack13Loop";
import { breathAt, CAR, DRIVE, driveOf, type Lot, poseAt, printOf, sprayAt } from "./pack13Tracks";
import { type Air, armAt, CALL, crossheadAt, driverTurn, LOCO, lumpsOf, pulledAt, puffsAt, wayAt, wheelTurn } from "./pack13Train";
import { boatAt, crestAt, foamAt, type Lake, onCanopy, onPage, openAt, rockAt, sprayAt as dropsAt, SPEED } from "./pack13Wake";
import { nudge, rollOn, soft, soften, softWhile } from "./softMotion";

/**
 * Traces of travel. Laws and numbers are in the motion file of each effect; here they are only drawn. Every effect has a part
 * behind the whole scene, which knows where the words are, and most have one in front of the object.
 */
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
const blend = (k: number, from: string, to: string) => interpolateColors(k, [0, 1], [from, to]);

/**
 * The page in units of the object's board: its edges, `ceiling` just under the line at the top (on 16:9 that line is at the
 * right, beside the object), the box of the words, and `near` where the free part under the words begins.
 */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const unit = object.size / 200;
  const x = (px: number) => (px - object.x) / unit;
  const y = (px: number) => (px - object.y) / unit;
  return { isShort, left: x(0), right: x(W), top: y(0), foot: y(H), ceiling: y(isShort ? 266 : 20), wordsTop: y(text.top), wordsLeft: x(W / 2 - text.half), wordsRight: x(W / 2 + text.half), near: y(text.bottom + 16), place: `translate(${object.x} ${object.y}) scale(${unit})` };
};
type Page = ReturnType<typeof pageOf>;
/** A strip of land: a wavy upper edge from side to side, down past the foot of the page. */
const landPath = (page: Page, y: number, wave: (x: number) => number) => `M${range(41).map((i) => { const x = mix(page.left - 12, page.right + 12, i / 40); return `${fine(x)} ${fine(y + wave(x))}`; }).join("L")}L${fine(page.right + 12)} ${fine(page.foot + 20)}L${fine(page.left - 12)} ${fine(page.foot + 20)}Z`;
/** A soft closed shape round 0, 0: `reach(angle, i)` = distance of its edge. */
const blob = (x: number, y: number, count: number, reach: (angle: number, i: number) => readonly [number, number]) => {
  const spots = range(count).map((i) => { const a = (i / count) * Math.PI * 2; const [rx, ry] = reach(a, i); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
  const between = (i: number) => { const [a, b] = [spots[i % count], spots[(i + 1) % count]]; return `${fine((a[0] + b[0]) / 2)} ${fine((a[1] + b[1]) / 2)}`; };
  return `M${between(0)}${range(count).map((i) => `Q${fine(spots[(i + 1) % count][0])} ${fine(spots[(i + 1) % count][1])} ${between(i + 1)}`).join("")}Z`;
};

/* ------------------------------------------------------------------ TireTracks */
const SNOW = { bed: "#B9C8E4", tread: "#8199C8", wall: "#7189BC", light: "#FFFFFF", shade: "#D5DFF1" };
const CAR_BODY = "M-6 -11.300Q-11 -11 -11.2 -5L-11.2 5Q-11 11 -6 11.300L34 11.500Q42 11 44 5Q44.600 0 44 -5Q42 -11 34 -11.500Z";
/** The car that moves house: an estate with the whole flat on its roof rack. `lean` = how far the load swings outwards. */
const MovingCar: React.FC<{ t: number; steer: number; lean: number; lamps: number; brake: number; back: number; blink: number }> = ({ t, steer, lean, lamps, brake, back, blink }) => {
  const wheel = (x: number, y: number, turn: number) => <rect x="-5.2" y="-2.6" width="10.4" height="5.2" rx="1.6" fill={INK} transform={`translate(${x} ${y}) rotate(${fine((turn * 180) / Math.PI)})`} />;
  return (
    <g stroke={INK} strokeWidth="1.7">
      {[-1, 1].map((s) => <React.Fragment key={s}>{wheel(0, s * 10.6, 0)}{wheel(CAR.base, s * 10.6, steer)}</React.Fragment>)}
      <path d="M25 -11L24 -15.500L28 -14.500L29 -11ZM25 11L24 15.500L28 14.500L29 11Z" fill="#1554C0" strokeWidth="1.3" />
      <path d={CAR_BODY} fill="#2B78F0" />
      {/* light from the upper left: one long side bright, the other in shade; the lines of the bonnet */}
      <path d="M-7 9.300H35Q40 8.8 42 5L42.300 3Q40 7 34 7.300H-9Z" fill="#1554C0" stroke="none" /><path d="M-8 -9.600H33" stroke="#8DBBFF" strokeWidth="1.5" />
      <path d="M31 -6.500Q38 -6 42 -4.500M31 6.500Q38 6 42 4.5" fill="none" stroke="#1554C0" strokeWidth="1.1" />
      <path d="M39.500 -9.500Q43 -8.5 43.7 -5L41 -5.500ZM39.500 9.500Q43 8.5 43.7 5L41 5.500Z" fill={blend(lamps, "#DCE6F7", "#FFF0A8")} strokeWidth="1.1" />
      <path d="M-10.9 -9V-4.500H-8.800V-9.500ZM-10.9 9V4.500H-8.800V9.500Z" fill={blend(brake, "#A3222A", "#FF4B3E")} strokeWidth="1" />
      <path d="M-11 -3.500H-9V-1.200H-11ZM-11 3.500H-9V1.200H-11Z" fill={blend(back, "#C6D2E8", "#FFFFFF")} strokeWidth=".8" />
      <path d="M40.500 -10.400L42.800 -8.300M40.500 10.400L42.800 8.300M-10.3 -10.200L-8 -10.900M-10.3 10.200L-8 10.9" stroke={blend(blink, "#C27A1E", "#FF9A1F")} strokeWidth="2.2" />
      <path d="M22 -9.300Q29 -6 29 0T22 9.300L17.500 7.600V-7.600Z" fill="#26375F" strokeWidth="1.4" /><path d="M24 -6.500Q27 -4 27.2 0L23 -1Z" fill="#8FB1E8" stroke="none" />
      <path d="M-6.5 -8.600L-3 -7V7L-6.5 8.600Q-8.5 0 -6.5 -8.600Z" fill="#26375F" strokeWidth="1.3" />
      <path d={`M27.600 -5.500L${fine(20.5 + 2.5 * Math.sin(t * 0.13))} -1.500M27.600 1.500L${fine(20.5 + 2.5 * Math.sin(t * 0.13))} 5.5`} strokeWidth="1" />
      <path d="M-3 -8.200H17.500V8.200H-3Z" fill="#5B9BFA" strokeWidth="1.3" />
      <path d="M-1 -9V9M8 -9V9M16 -9V9" stroke="#C9D5EA" strokeWidth="1.8" />
      {/* the load: rolled carpet, suitcase, box, plant */}
      <g transform={`translate(0 ${fine(lean)})`} strokeWidth="1.3">
        <path d="M-7 1.200H18V8H-7Z" fill={INK} stroke="none" opacity="0.28" />
        <path d="M-6 -8.800H17.500V-4.200H-6Z" fill="#DD1F26" /><path d="M-3 -8.500V-4.500M0 -8.500V-4.500M11.500 -8.500V-4.500M14.500 -8.500V-4.5" stroke="#FFD9A0" strokeWidth="1.1" /><ellipse cx="17.5" cy="-6.5" rx="1.3" ry="2.3" fill="#FFD9A0" strokeWidth="1" />
        <path d="M-4 -3H7V6.500H-4Z" fill="#FFC53D" /><path d="M-4 -3H7V-1.200H-4Z" fill="#FFE08A" stroke="none" /><path d="M-1.5 -3V6.500M4.500 -3V6.500" stroke="#B07A12" strokeWidth="1.2" /><path d="M7 .3H9V3.300H7" fill="none" />
        <path d="M9.500 -3H18V5H9.500Z" fill="#D9A566" /><path d="M9.500 1H18" stroke="#F4DDB4" strokeWidth="1.7" />
        <circle cx="12" cy="8" r="2.9" fill="#C8643A" /><path d={range(6).map((i) => { const a = (i / 6) * 6.283 + 0.1 * Math.sin(t * 0.13 + i); return `M12 8Q${fine(12 + Math.cos(a - 0.5) * 3.6)} ${fine(8 + Math.sin(a - 0.5) * 3.6)} ${fine(12 + Math.cos(a) * 5.6)} ${fine(8 + Math.sin(a) * 5.6)}Q${fine(12 + Math.cos(a + 0.5) * 3.6)} ${fine(8 + Math.sin(a + 0.5) * 3.6)} 12 8Z`; }).join("")} fill="#3FA457" strokeWidth=".9" />
      </g>
      <path d="M34 -3Q38 -4.5 40 -1.500Q41 1.5 37.5 2T34 -3Z" fill="#FFFFFF" stroke="#9DB2DA" strokeWidth=".9" />
    </g>
  );
};
/** A car that has slept under the snow; `peek` = the paint that still shows, `isWiped` = somebody has cleaned its windscreen. */
const SnowedCar: React.FC<{ x: number; y: number; k: number; seed: number; peek: string; isWiped: boolean }> = ({ x, y, k, seed, peek, isWiped }) => {
  const edge = (grow: number, dx: number) => blob(16.5 + dx, 0, 18, (a) => { const square = (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** -0.2; const wave = 0.75 * Math.sin(a * 5 + seed) + 0.5 * Math.sin(a * 8 + seed * 3); return [(27.5 * grow) * square + wave, (11.3 * grow) * square + wave * 0.8]; });
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(-90 + mix(-1.5, 1.5, pick(seed, "tsr2")))}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="1.7">
      <path d="M-11 -9L-13.5 -7V15.500Q-12 18 -8 17.500H36L42 11Z" fill="#8DA3D0" stroke="none" opacity="0.65" />
      <path d={CAR_BODY} fill={peek} /><path d="M39.500 -9.500Q43 -8.5 43.7 -5L41 -5.500ZM39.500 9.500Q43 8.5 43.7 5L41 5.500Z" fill="#DCE6F7" strokeWidth="1.1" />
      <path d="M25 -11L24 -15.500L28 -14.500L29 -11ZM25 11L24 15.500L28 14.500L29 11Z" fill="#FFFFFF" strokeWidth="1.3" />
      <path d="M-9.5 -8V8M43 -4V4" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" /><path d={edge(mix(0.84, 0.93, pick(seed, "tsg")), -0.5)} fill="#FFFFFF" strokeWidth="1.3" />
      <path d="M-7 7.200Q12 9.6 34 7.300Q38 7 39 3Q41 9 34 10L-6 9.700Q-10 9 -9.5 4Q-9 7 -7 7.200Z" fill="#C3D0EA" stroke="none" />
      <path d="M-2 -6.500Q8 -8 17 -6.500Q19.500 0 17 6.500Q8 8 -2 6.500Q-4 0 -2 -6.500Z" fill="#FFFFFF" stroke="#A9BBDF" strokeWidth="1.2" /><path d="M-1 4.800Q8 6.5 17 4.8" stroke="#A9BBDF" strokeWidth="1.5" fill="none" />
      {!isWiped && <path d="M20.500 -6.500Q25.500 -3.5 25.5 0T20.500 6.5" fill="none" stroke="#A9BBDF" strokeWidth="1.2" />}
      {isWiped && <><path d="M21.500 -7Q27 -4 27 0T21.500 7L19.500 6V-6Z" fill="#26375F" strokeWidth="1.2" /><path d="M23 -5Q25.500 -3 25.5 0L22.500 -.5Z" fill="#8FB1E8" stroke="none" /></>}
    </g>
  );
};
/** A fir from above: every storey smaller and lighter, snow on the branches, its shadow on the ground. */
const FirTop: React.FC<{ x: number; y: number; r: number; seed: number; t: number }> = ({ x, y, r, seed, t }) => {
  const star = (grow: number, turn: number, count = 11) => { const spots = range(count * 2).map((i) => { const a = (i / (count * 2)) * 6.283 + turn; const far = r * grow * (i % 2 ? 0.62 : mix(0.88, 1.1, pick(seed * 31 + i, "tfr"))); return `${fine(Math.cos(a) * far)} ${fine(Math.sin(a) * far)}`; }); return `M${spots.join("L")}Z`; };
  const sway = Math.sin(t * 0.05 + seed) * 0.5;
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`} stroke={INK} strokeWidth="1.6">
      <path d={star(1, seed)} transform="translate(4.5 6)" fill="#8DA3D0" stroke="none" opacity="0.6" />
      {[[1, "#2E7D4F"], [0.74, "#3F9A5F"], [0.48, "#5DB573"]].map(([grow, color], i) => (
        <g key={i} transform={`translate(${fine(sway * i)} ${fine(-i * 0.9)})`}>
          <path d={star(Number(grow), seed + i * 0.7)} fill={String(color)} strokeWidth={i ? 1 : 1.7} />
          <path d={star(Number(grow) * 0.72, seed + i * 0.7 + 0.1)} transform={`translate(${fine(-r * 0.07)} ${fine(-r * 0.09)})`} fill="#FFFFFF" stroke="none" opacity="0.92" />
        </g>
      ))}
      <circle cx={fine(sway * 3)} cy="-3" r="1.5" fill="#8A5A34" strokeWidth=".9" />
    </g>
  );
};
/** The prints of a tyre: groove with its shaded wall, tread, the lit wall. */
const Print: React.FC<{ id: string; k: number }> = ({ id, k }) => (
  <g fill="none" strokeLinecap="butt">
    <use href={`#${id}`} stroke={SNOW.light} strokeWidth={fine(6.4 * k)} transform={`translate(${fine(1.1 * k)} ${fine(1.2 * k)})`} />
    <use href={`#${id}`} stroke={SNOW.wall} strokeWidth={fine(6.2 * k)} transform={`translate(${fine(-0.6 * k)} ${fine(-0.7 * k)})`} />
    <use href={`#${id}`} stroke={SNOW.bed} strokeWidth={fine(5.4 * k)} />
    <use href={`#${id}`} stroke={SNOW.tread} strokeWidth={fine(5 * k)} strokeDasharray={`${fine(1.3 * k)} ${fine(1.9 * k)}`} />
    <use href={`#${id}`} stroke={SNOW.bed} strokeWidth={fine(1.1 * k)} />
  </g>
);

/** A car drives into fresh snow, all round the object and down beside the words, and backs into the one free space. */
const TireTracks: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, ceiling, wordsRight } = page;
  const k = isShort ? 1.1 : 0.7;
  const pitch = 31 * k;
  const bayTop = foot - (isShort ? 95 : 54);
  const lot: Lot = { left, right, top: Math.max(ceiling + 16 * k + 6, -20), rightWay: isShort ? Math.max(right - 12.5 * k, (wordsRight + right) / 2) : wordsRight + 24, lane: isShort ? near + 44 : near + 15, space: 100, end: bayTop + 52 * k, k };
  const drive = driveOf(lot);
  const pose = poseAt(drive, t);
  const isBack = pose.isBack;
  const come = soft(t, -6, 40);
  const lean = -1.6 * Math.tanh((pose.speed ** 2 * Math.tan(pose.steer) * 1.3) / 1.6);
  const nod = nudge(t - DRIVE.stop + 6, 9) - nudge(t - DRIVE.parked + 6, 9);
  const locked = soft(t, DRIVE.parked + 14, DRIVE.parked + 38);
  const blink = Math.max(isBack && t < DRIVE.parked ? 0.5 - 0.5 * Math.cos(((t - DRIVE.back) / 30) * 6.283) : 0, softWhile(t, DRIVE.parked + 14, DRIVE.parked + 54, 16, 22));
  const lamps = 1 - locked;
  const bays = range(isShort ? 7 : 17).map((i) => i - (isShort ? 3 : 8));
  const paints = ["#D8553F", "#F6B21B", "#2FA36B", "#7C5CD6", "#E8E2D4", "#DD1F26"];
  const kerb = foot - 13 * k;
  const firs = isShort ? [[left + 16, bayTop + 14, 27], [left - 4, foot - 14, 24], [right - 6, foot - 8, 26]] : [[left + 26, bayTop + 12, 25], [left + 74, foot - 12, 19], [right - 30, bayTop + 14, 26], [right - 84, foot - 10, 18]];
  // flakes melt away before the words and come again under them
  const flakes = range(isLite ? 22 : 54).flatMap((i) => {
    const lane = mix(left, right, pick(i, "tkx"));
    const y = ((pick(i, "tky") * 700 + t * mix(0.75, 1.4, pick(i, "tks"))) % 700) - 130;
    const x = lane + Math.sin(t * 0.04 + i) * 5;
    const away = Math.max(page.wordsTop - 4 - y, y - near, page.wordsLeft - x, x - wordsRight);
    const r = mix(0.9, 2, pick(i, "tkr")) * soften(away / 16) * soft(y, ceiling, ceiling + 16);
    return r > 0.02 && y < foot && (isShort || lane < 380) ? [{ x, y, r }] : [];
  });
  const bird = { x: isShort ? left + 56 : left + 190, y: near + (isShort ? 30 : 16) };
  const fly = ramp(t, 104, 164);
  return (
    <Full opacity={seen}>
      <defs>
        <path id={`${id}ff`} d={printOf(drive.forward, isBack ? drive.forward.length - 1 : pose.along, true, k)} />
        <path id={`${id}fr`} d={printOf(drive.forward, isBack ? drive.forward.length - 1 : pose.along, false, k)} />
        {isBack && <><path id={`${id}br`} d={printOf(drive.back, pose.along, false, k)} /><path id={`${id}bf`} d={printOf(drive.back, pose.along, true, k)} /></>}
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near - 10} y2={foot}><stop offset="0" stopColor="#E3EBF8" stopOpacity="0" /><stop offset="0.24" stopColor="#DCE6F6" stopOpacity="0.95" /><stop offset="1" stopColor="#C6D4EC" /></linearGradient>
        <linearGradient id={`${id}l`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#FFD24A" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <rect x={left - 5} y={near - 10} width={right - left + 10} height={foot - near + 20} fill={`url(#${id}g)`} opacity={come} />
        <g opacity={come}>
          {/* wind has laid the snow in soft waves */}
          <path d={range(isShort ? 13 : 30).map((i) => { const [x, y, w] = [mix(left, right, pick(i, "tdx")), mix(near + 4, bayTop - 6, (i + 0.5) / (isShort ? 13 : 30)), mix(16, 44, pick(i, "tdw"))]; return `M${fine(x - w)} ${fine(y)}Q${fine(x - w * 0.3)} ${fine(y - 5)} ${fine(x)} ${fine(y - 1)}T${fine(x + w)} ${fine(y)}`; }).join("")} fill="none" stroke="#A9BBDF" strokeWidth="1.3" />
          <path d={range(isShort ? 26 : 50).map((i) => { const [x, y] = [mix(left, right, pick(i, "tgx")), mix(near, foot, pick(i, "tgy"))]; return `M${fine(x)} ${fine(y - 1.6)}V${fine(y + 1.6)}M${fine(x - 1.6)} ${fine(y)}H${fine(x + 1.6)}`; }).join("")} stroke="#FFFFFF" strokeWidth="1" opacity={(0.75 + 0.25 * Math.sin(t * 0.06)).toFixed(2)} />
          {/* a track from last night, half filled again */}
          <path d={[0, 1].map((q) => `M${range(25).map((i) => { const x = mix(left - 10, right + 10, i / 24); return `${fine(x)} ${fine(bayTop - 17 * k + q * 17 * k - 3 * k + Math.sin(x * 0.015) * 5 * k)}`; }).join("L")}`).join("")} fill="none" stroke="#B4C4E2" strokeWidth={fine(5.4 * k)} opacity="0.8" />
        </g>
        {/* the free space: swept clean, with its lines, the P and a wall of snow round it */}
        <g transform={`translate(0 ${fine((1 - come) * 90)})`}>
          <path d={landPath(page, kerb, (x) => Math.sin(x * 0.08) * 1.3)} fill="#FFFFFF" stroke={INK} strokeWidth="1.6" /><path d={landPath(page, kerb + 5 * k, (x) => Math.sin(x * 0.05 + 2) * 1.2)} fill="#BFCDE8" />
          <path d={blob(100, bayTop + 33 * k, 22, (a, i) => { const q = (Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6) ** (-1 / 6); const w = 1 + 0.05 * Math.sin(i * 2.7); return [18.5 * k * q * w, 38 * k * q * w]; })} fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
          <path d={`M${fine(100 - 15 * k)} ${fine(bayTop - 2 * k)}H${fine(100 + 15 * k)}V${fine(bayTop + 68 * k)}H${fine(100 - 15 * k)}Z`} fill="#51607F" stroke={INK} strokeWidth="1.4" />
          <path d={`M${fine(100 - 15 * k)} ${fine(bayTop - 2 * k)}h${fine(30 * k)}v${fine(3.5 * k)}h${fine(-26.5 * k)}v${fine(66.5 * k)}h${fine(-3.5 * k)}Z`} fill="#35425F" />
          <path d={`M${fine(100 - 12 * k)} ${fine(bayTop + 4 * k)}V${fine(bayTop + 66 * k)}M${fine(100 + 12.5 * k)} ${fine(bayTop + 4 * k)}V${fine(bayTop + 66 * k)}`} stroke="#F4F7FD" strokeWidth={fine(1.8 * k)} strokeDasharray={`${fine(15 * k)} ${fine(1.6 * k)}`} strokeLinecap="butt" />
          <rect x={fine(100 - 8.5 * k)} y={fine(bayTop + 18 * k)} width={fine(17 * k)} height={fine(22 * k)} rx={fine(2.5 * k)} fill="#1F6FEB" stroke="#F4F7FD" strokeWidth={fine(1.3 * k)} />
          <text x="100" y={fine(bayTop + 35.4 * k)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={fine(19 * k)} fill="#FFFFFF">P</text>
          <path d={range(18).filter((i) => Math.abs(pick(i, "tcy") - 0.42) > 0.2).map((i) => ellipse(100 + mix(-13, 13, pick(i, "tcx")) * k, bayTop + mix(2, 66, pick(i, "tcy")) * k, mix(0.5, 1.5, pick(i, "tcr")) * k)).join("")} fill="#E8EEF9" />
          {bays.filter((b) => b !== 0).map((b) => <SnowedCar key={b} x={100 + b * pitch} y={bayTop + 52 * k + mix(-3, 3, pick(b + 20, "tcj")) * k} k={k} seed={b + 11} peek={paints[(b + 12) % paints.length]} isWiped={b === 2 || b === -6} />)}
          {/* what was shovelled out of the space, and the shovel */}
          <g transform={`translate(${fine(100 + (isShort ? 4.15 : 9.4) * pitch)} ${fine(bayTop + (isShort ? 22 : 40) * k)}) scale(${k})`} stroke={INK} strokeWidth="1.6">
            <path d={blob(4, 7, 13, (_, i) => [17 + 2 * Math.sin(i * 2.3), 15 + 2 * Math.sin(i * 1.7)])} fill="#8DA3D0" stroke="none" opacity="0.6" />
            <path d={blob(0, 0, 13, (_, i) => [17 + 2 * Math.sin(i * 2.3), 15 + 2 * Math.sin(i * 1.7)])} fill="#FFFFFF" /><path d={blob(-2, -3, 9, (_, i) => [9 + 1.5 * Math.sin(i * 2.3), 7 + 1.5 * Math.sin(i * 1.7)])} fill="none" stroke="#A9BBDF" strokeWidth="1.3" />
            <path d="M10 10Q2 16 -9 11" fill="none" stroke="#A9BBDF" strokeWidth="1.4" />
            <path d="M-1 1L-23 24" strokeWidth="4.4" /><path d="M-1 1L-23 24" stroke="#C98B4B" strokeWidth="1.8" /><path d="M-26.5 21L-20 27.5" strokeWidth="4.2" /><path d="M-26.5 21L-20 27.5" stroke="#C98B4B" strokeWidth="1.6" />
            <path d="M-7 -2L4 -9Q9 -4 9 1L1 8Z" fill="#DD1F26" /><path d="M-4 -2L4 -7M-1 1L7 -4M1.500 4.500L8 -.5" stroke="#FF8A7E" strokeWidth="1.1" />
          </g>
          {firs.map(([x, y, r], i) => <FirTop key={i} x={x} y={y} r={r} seed={i + 2} t={t} />)}
        </g>
        {/* the prints: front wheels first, the rear ones over them; on the way back the other way round */}
        <Print id={`${id}ff`} k={k} /><Print id={`${id}fr`} k={k} />
        {isBack && <><Print id={`${id}br`} k={k} /><Print id={`${id}bf`} k={k} /></>}
        {/* a crow walks through the snow until the car comes */}
        <g opacity={come}>
          {range(9).map((i) => { const [x, y, pressed] = [bird.x - 48 + i * 6, bird.y + 10 + (i % 2) * 3.4 + Math.sin(i) * 1.2, soft(t, i * 10 + 3, i * 10 + 19)]; return pressed > 0 && <path key={i} d={`M${fine(x)} ${fine(y)}l3.600 -2.200M${fine(x)} ${fine(y)}h4.300M${fine(x)} ${fine(y)}l3.600 2.200M${fine(x)} ${fine(y)}h-2`} stroke="#6F86B8" strokeWidth="1" fill="none" opacity={pressed.toFixed(2)} />; })}
          {fly < 1 && (() => {
            const step = Math.min(9, Math.floor(t / 10) + soft(t % 10, 1, 10));
            const [x, y] = [bird.x - 48 + step * 6 - fly * fly * (isShort ? 100 : 270), bird.y + 11 - fly * fly * (isShort ? 8 : 4)];
            const spread = soft(t, 94, 114);
            const flap = 0.5 - 0.5 * Math.cos((t - 104) * 0.34);
            const wing = (out: number) => fine(2 + spread * (out - 2 + flap * 8));
            return (
              <g transform={`translate(${fine(x)} ${fine(y)}) scale(${fine((1 + fly * 0.5) * (isShort ? 1 : 0.8))}) rotate(${fine(mix(Math.sin(t * 0.1) * 9, 180, soft(t, 92, 118)))})`} fill={INK}>
                <path d="M-3 0Q0 -4 6 -2.500Q9 -2.5 9.5 -.5L13 0L9.500 .8Q8 2.7 5 2.500Q0 3.8 -3 0L-9 2.200L-8 0L-9 -2.200Z" />
                {spread > 0 && <path d={`M4 -2Q2 -${wing(8)} -5 -${wing(10)}Q-3 -${fine(2 + spread * 3)} -2 -1ZM4 2Q2 ${wing(8)} -5 ${wing(10)}Q-3 ${fine(2 + spread * 3)} -2 1Z`} />}
                <circle cx="8.3" cy="-.8" r=".6" fill="#FFFFFF" />
              </g>
            );
          })()}
        </g>
        <path d={sprayAt(drive, t, k).map((s) => ({ ...s, r: s.r * ramp(s.y, ceiling + 2, ceiling + 12) })).filter((s) => s.r > 0.04).map((s) => ellipse(s.x, s.y, s.r)).join("")} fill="#FFFFFF" stroke="#7F97C8" strokeWidth=".9" />
        {breathAt(drive, t, k).map((b, i) => <circle key={i} cx={fine(b.x)} cy={fine(b.y)} r={fine(b.r)} fill="#FFFFFF" stroke="#8DA3D0" strokeWidth="1.1" opacity={(0.9 * (1 - b.old)).toFixed(2)} />)}
        {/* the car: first its shadow and its light on the snow */}
        <g transform={`translate(${fine(pose.x + 3 * k)} ${fine(pose.y + 4 * k)}) rotate(${fine((pose.angle * 180) / Math.PI)}) scale(${k})`}><path d={CAR_BODY} fill="#5E77AE" opacity="0.5" /></g>
        <g transform={`translate(${fine(pose.x)} ${fine(pose.y)}) rotate(${fine((pose.angle * 180) / Math.PI)}) scale(${k})`}>
          {lamps > 0 && <path d="M43 -10L86 -17Q91 -8 86 -1L43 -5ZM43 10L86 17Q91 8 86 1L43 5Z" fill={`url(#${id}l)`} opacity={(lamps * 0.8).toFixed(2)} />}
          <g transform={`translate(${fine(nod)} ${fine(lean * 0.35)})`}><MovingCar t={t} steer={pose.steer} lean={lean} lamps={lamps} brake={Math.max(softWhile(t, DRIVE.stop - 30, DRIVE.back + 12, 18, 18), soft(t, DRIVE.parked - 24, DRIVE.parked - 6) * (1 - locked))} back={softWhile(t, DRIVE.back - 16, DRIVE.parked + 20, 16, 20)} blink={blink} /></g>
        </g>
        <path d={flakes.map((f) => ellipse(f.x, f.y, f.r)).join("")} fill="#FFFFFF" stroke="#8FA6D2" strokeWidth=".8" />
      </g>
    </Full>
  );
};
/** The object stands in the snow: a low drift lies in front of its foot. */
const TireDrift: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const grow = soft(t, 0, 48);
  const drift = (low: number, high: number, seed: number) => `M${range(31).map((i) => { const k = i / 30; const hill = Math.sin(k * Math.PI) ** 0.6; return `${fine(mix(18, 182, k))} ${fine(191 - hill * grow * (low + high * (0.5 + 0.5 * Math.sin(k * 11 + seed))))}`; }).join("L")}Q100 201 18 191Z`;
  return (
    <OnObject size={size} opacity={seen * soft(t, 0, 18)}>
      <path d={drift(6, 9, 1)} fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
      <path d={drift(1, 6, 3.4)} fill="#C9D6EE" />
      <path d={range(9).map((i) => { const x = mix(34, 168, pick(i, "twx")); return `M${fine(x)} 187.500h${fine(mix(3, 9, pick(i, "tww")))}`; }).join("")} stroke="#8FA6D2" strokeWidth="1.2" opacity={grow} />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ TrainSmoke */
const IRON = { dark: "#1D2742", body: "#2E3B5E", light: "#6F84B4", red: "#D8262C", redDark: "#96151C", brass: "#F2B632" };
const spokes = (r: number, count: number, turn: number) => range(count).map((i) => { const a = turn + (i / count) * 6.283; return `M0 0L${fine(Math.cos(a) * r)} ${fine(Math.sin(a) * r)}`; }).join("");
const Wheel: React.FC<{ x: number; r: number; turn: number; count: number; weight?: boolean; color?: string }> = ({ x, r, turn, count, weight, color = IRON.red }) => (
  <g transform={`translate(${fine(x)} ${fine(-r)})`}>
    <circle r={r} fill={IRON.dark} stroke={INK} strokeWidth="1.3" /><circle r={r - 1.4} fill="#C9D5EA" stroke="none" /><circle r={r - 2.1} fill={IRON.redDark} stroke="none" />
    <path d={spokes(r - 2, count, turn)} stroke={color} strokeWidth={r > 7 ? 1.5 : 1.2} />
    {weight && <path d={`M${fine(Math.cos(turn + 2.3) * (r - 2))} ${fine(Math.sin(turn + 2.3) * (r - 2))}A${r - 2} ${r - 2} 0 0 1 ${fine(Math.cos(turn + 3.98) * (r - 2))} ${fine(Math.sin(turn + 3.98) * (r - 2))}Z`} fill={color} stroke={INK} strokeWidth=".7" />}
    <circle r={r * 0.24} fill={color} stroke={INK} strokeWidth=".9" />
  </g>
);
/** A goods and passenger engine of the 1920s, its front at 0, 0 on the rail; the rods follow the wheels. */
const Engine: React.FC<{ t: number; k: number; fire: number }> = ({ t, k, fire }) => {
  const turn = driverTurn(t, k);
  const pin = [Math.cos(turn) * LOCO.crank, Math.sin(turn) * LOCO.crank - LOCO.wheel];
  const main = LOCO.drivers[1];
  const head = main + crossheadAt(turn);
  return (
    <g stroke={INK} strokeWidth="1.4">
      <path d="M-84 -19H-2V-13H-84Z" fill={IRON.redDark} /><path d="M-3 -19.500H1.500V-9H-3Z" fill={IRON.red} /><path d="M1.500 -17H4M4 -19V-13.500M1.500 -14H4" strokeWidth="1.7" /><path d="M-4 -9L4 -3.500H-6Z" fill={IRON.body} strokeWidth="1.1" />
      <Wheel x={-10.5} r={5.2} turn={wheelTurn(t, 5.2, k)} count={8} />
      {LOCO.drivers.map((x) => <Wheel key={x} x={x} r={LOCO.wheel} turn={turn} count={12} weight />)}
      {/* cylinder, slide, crosshead, rods */}
      <path d="M-21 -16.500H-5.500V-6H-21Z" fill={IRON.body} strokeWidth="1.2" /><path d="M-19.5 -14.800H-7" stroke={IRON.light} strokeWidth="1.5" /><path d="M-18 -19.500H-8V-16.500H-18Z" fill={IRON.body} strokeWidth="1" />
      <path d={`M${fine(head)} -10.500H-20M-32 -13H-21M-32 -8H-21`} stroke="#DCE5F4" strokeWidth="1.3" />
      <path d={`M${fine(main + pin[0])} ${fine(pin[1])}L${fine(head)} -10.5`} strokeWidth="3.6" /><path d={`M${fine(main + pin[0])} ${fine(pin[1])}L${fine(head)} -10.5`} stroke="#DCE5F4" strokeWidth="1.8" />
      <path d={`M${fine(LOCO.drivers[0] + pin[0])} ${fine(pin[1])}H${fine(LOCO.drivers[2] + pin[0])}`} strokeWidth="4" /><path d={`M${fine(LOCO.drivers[0] + pin[0])} ${fine(pin[1])}H${fine(LOCO.drivers[2] + pin[0])}`} stroke="#B9C7E0" strokeWidth="2.1" />
      <path d={`M${fine(main + Math.cos(turn - 1.5) * 2.4)} ${fine(Math.sin(turn - 1.5) * 2.4 - LOCO.wheel)}L-31.5 ${fine(-20 + Math.sin(turn) * 1.2)}L-17 -18.2`} fill="none" stroke="#DCE5F4" strokeWidth="1.2" />
      <path d={LOCO.drivers.map((x) => ellipse(x + pin[0], pin[1], 1.5)).join("") + ellipse(head, -10.5, 1.7)} fill={IRON.brass} strokeWidth=".8" />
      {/* boiler: light from the upper left, bands, rivets, handrail */}
      <path d="M-73 -40.500H-9Q-4 -40 -4 -30T-9 -19.500H-73Z" fill={IRON.body} />
      <path d="M-73 -24H-6Q-7.5 -19.8 -10 -19.800H-73Z" fill={IRON.dark} stroke="none" /><path d="M-72 -37.200H-11" stroke={IRON.light} strokeWidth="2.4" /><path d="M-60 -34.600H-40M-34 -34.600H-24" stroke="#94A7D0" strokeWidth=".9" />
      <path d="M-20.5 -40.500V-19.500M-31 -40.500V-19.500M-46 -40.500V-19.500M-60 -40.500V-19.5" stroke={IRON.brass} strokeWidth="1.3" /><path d="M-70 -30.500H-8" stroke="#C9D5EA" strokeWidth=".9" />
      <path d="M-5 -38.500Q-1.3 -30 -5 -21.500Q-8 -30 -5 -38.500Z" fill={IRON.light} strokeWidth="1.1" /><path d="M-4 -30H-1" strokeWidth="1.2" />
      <path d={range(9).map((i) => `M-17.5 ${fine(-38 + i * 2)}h.01`).join("")} stroke={IRON.light} strokeWidth=".8" />
      {/* chimney, bell dome, sand dome, valves, whistle */}
      <path d="M-18 -40V-46.500H-19.500V-49H-8.500V-46.500H-10V-40Z" fill={IRON.body} /><path d="M-19 -47.900H-9" stroke={IRON.brass} strokeWidth="1.4" /><path d="M-16.5 -45V-41" stroke={IRON.light} strokeWidth="1.3" />
      <path d="M-42 -40Q-42 -47.5 -36.5 -47.500T-31 -40Z" fill={IRON.brass} /><path d="M-40 -42Q-39.5 -45.5 -37 -45.8" fill="none" stroke="#FFF1C2" strokeWidth="1.2" />
      <path d="M-57 -40Q-57 -46 -53 -46H-50Q-47 -46 -47 -40Z" fill={IRON.body} /><path d="M-55.3 -42Q-55 -44.3 -53 -44.3" fill="none" stroke={IRON.light} strokeWidth="1.1" />
      <path d="M-65 -40V-44M-66.5 -44.500H-63.5" stroke={IRON.brass} strokeWidth="1.8" />
      {/* cab without anybody to be seen: the glow of the fire on the back wall */}
      <path d="M-88 -13V-46H-71V-13Z" fill={IRON.body} /><path d="M-85 -42H-74.500V-30.500H-85Z" fill={blend(fire, "#7A3A20", "#FF9A2E")} strokeWidth="1.2" /><path d="M-85 -42H-79L-85 -34Z" fill="#FFE08A" stroke="none" opacity="0.5" />
      <path d="M-91 -46.500Q-79.5 -51.5 -69 -46.500V-44.500H-91Z" fill={IRON.dark} /><path d="M-89 -47Q-80 -50.3 -72 -47.7" fill="none" stroke={IRON.light} strokeWidth="1.1" />
      <path d="M-86 -26.500H-73.500V-20.500H-86Z" fill="#1F2A47" stroke={IRON.brass} strokeWidth=".8" /><text x="-79.75" y="-21.7" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="5.6" fill="#F7E3AE" stroke="none">24 12</text>
      {/* lamps */}
      <path d="M-3.5 -23.500H1V-19.500H-3.500ZM-6 -45.500H-2V-41.500H-6Z" fill="#46587F" strokeWidth="1" /><path d="M1 -23.200Q3 -21.5 1 -19.800ZM-2 -45.200Q0 -43.5 -2 -41.800Z" fill="#FFE27A" strokeWidth=".8" />
    </g>
  );
};
const Tender: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <g stroke={INK} strokeWidth="1.4">
    {[-100, -112, -124].map((x) => <Wheel key={x} x={x} r={5.4} turn={wheelTurn(t, 5.4, k)} count={8} />)}
    <path d={blob(-114, -36, 15, (_, i) => [15 + 1.5 * Math.sin(i * 2.6), 6 + 1.2 * Math.sin(i * 1.9)])} fill={IRON.dark} /><path d="M-122 -40l3 -1.5 2 2M-114 -41.500l3 -.5 1.5 2M-107 -39l2 -1.5 2 2M-118 -37.500l2 -1" fill="none" stroke={IRON.light} strokeWidth="1" />
    <path d="M-130 -34H-95V-11H-130Z" fill={IRON.body} /><path d="M-130 -15H-95V-11H-130Z" fill={IRON.redDark} strokeWidth="1" /><path d="M-128.5 -31.500H-97" stroke={IRON.light} strokeWidth="1.5" /><path d="M-127 -28H-98V-18H-127Z" fill="none" stroke={IRON.brass} strokeWidth=".8" />
    <path d={range(8).map((i) => `M${fine(-126 + i * 4)} -16.700h.01`).join("")} stroke={IRON.light} strokeWidth=".9" /><path d="M-95 -14H-90" strokeWidth="2.2" />
  </g>
);
/** A coach from its front end at 0 to -84; `isLast` carries the red tail lamps. */
const Coach: React.FC<{ t: number; k: number; seed: number; isLast: boolean }> = ({ t, k, seed, isLast }) => (
  <g stroke={INK} strokeWidth="1.4">
    <path d="M-78 -9H-8" strokeWidth="2.4" />{[-11, -21, -63, -73].map((x) => <Wheel key={x} x={x} r={4.6} turn={wheelTurn(t, 4.6, k)} count={6} color="#8C9BBD" />)}
    <path d="M-24.5 -8.500H-7.500M-76.5 -8.500H-59.5" strokeWidth="3.2" /><path d="M-24 -8.700H-8M-76 -8.700H-60" stroke="#6F84B4" strokeWidth="1.3" /><path d="M-48 -11H-34V-5.500H-48Z" fill={IRON.body} strokeWidth="1" />
    <path d="M-83 -39H-1V-11H-83Z" fill="#C3262C" /><path d="M-83 -38.500H-1V-23H-83Z" fill="#FFEFCB" strokeWidth="1" /><path d="M-82 -13.500H-2" stroke="#8B141B" strokeWidth="2.2" /><path d="M-82 -21.600H-2" stroke={IRON.brass} strokeWidth="1" />
    <path d="M-85 -39Q-82 -45 -74 -45H-10Q-2 -45 1 -39Z" fill="#7F8FB2" /><path d="M-78 -42.800H-9" stroke="#C4D0E8" strokeWidth="1.5" /><path d="M-66 -45V-47.500H-61V-45M-44.5 -45V-47.500H-39.500V-45M-23 -45V-47.500H-18V-45" fill="#5E6E92" strokeWidth="1.1" />
    {/* lit windows with curtains, tables and lamps */}
    <path d={range(6).map((i) => `M${fine(-69.5 + i * 9.6)} -36.500h7.400v11h-7.400Z`).join("")} fill="#FFD766" strokeWidth="1.1" />
    <path d={range(6).map((i) => { const x = -69.5 + i * 9.6; return `M${fine(x + 0.6)} -36h2.200q-.2 4 -2.2 5.500ZM${fine(x + 6.8)} -36h-2.200q.2 4 2.2 5.500Z`; }).join("")} fill="#D8553F" stroke="none" />
    <path d={range(6).filter((i) => (i + seed) % 2 === 0).map((i) => { const x = -65.8 + i * 9.6; return `M${fine(x)} -25.800v-2.200M${fine(x - 1.4)} -28h2.800l-.8 -2.200h-1.200Z`; }).join("")} fill="#FF9A2E" stroke="#8A4B12" strokeWidth=".7" />
    <path d="M-80.5 -36.500H-73.500V-12H-80.500ZM-10.5 -36.500H-3.500V-12H-10.500Z" fill="#D8262C" strokeWidth="1.1" /><path d="M-79 -34.500H-75V-26H-79ZM-9 -34.500H-5V-26H-9Z" fill="#FFD766" strokeWidth=".9" /><path d="M-75.3 -21.500V-18.500M-5.3 -21.500V-18.5" stroke="#F7E3AE" strokeWidth="1.1" />
    <path d="M-1 -13H4" strokeWidth="2.2" /><path d={ellipse(-30, -17.3, 1.5)} fill="#FFEFCB" strokeWidth=".7" />
    {isLast && <><path d="M-85.5 -20.500H-83V-17H-85.500ZM-85.5 -36H-83V-32.500H-85.500Z" fill="#FF3B30" strokeWidth="1" /><path d="M-83 -13H-87M-87 -15V-10.5" strokeWidth="1.7" /></>}
  </g>
);
const SHOPS = [["CAF\u00c9", "#D8553F", "#FFF6E6"], ["B\u00dcCHER", "#1F6FEB", "#FFFFFF"], ["BLUMEN", "#2FA36B", "#FFFFFF"], ["B\u00c4CKER", "#F2A51E", "#141414"], ["R\u00c4DER", "#7C5CD6", "#FFFFFF"]] as const;
/** One arch of the brick viaduct with a small shop in it, as under the city railway. Middle of its foot at 0, 0, 60 wide, 50 high; drawn once per kind and used again. */
const ShopArch: React.FC<{ id: string; kind: number; t: number }> = ({ id, kind, t }) => {
  const [name, color, ink] = SHOPS[kind];
  return (
    <g id={id} stroke={INK} strokeWidth="1.4">
      <path d="M-25 0V-24A25 22 0 0 1 25 -24V0Z" fill="#FFE3A0" /><path d="M-25 -20V-24A25 22 0 0 1 25 -24V-20Q14 -34 0 -34T-25 -20Z" fill="#6E3527" stroke="none" opacity="0.55" />
      <path d="M-25 -24.500H25M-9 -24.500V0M9 -24.500V0M-9 -12H9" strokeWidth="1.1" /><path d="M-8.3 -23.800H8.300V0H-8.300Z" fill="#FFF3D0" strokeWidth="1.2" /><path d="M0 -23.800V0" strokeWidth="1" /><path d="M-1.7 -10.500V-7.500M1.700 -10.500V-7.5" stroke={color} strokeWidth="1.2" />
      {kind === 0 && <path d="M-22 -8H-12M-17 -8V-1M15 -8H22M18.500 -8V-1M-19 -12.500H-15.500V-8.500H-19ZM17 -12.500H20.500V-8.500H17Z" fill="#FFFFFF" strokeWidth="1.1" />}
      {kind === 1 && <><path d="M-24 -7H-10M-24 -15H-10M10 -7H24M10 -15H24" strokeWidth="1" /><path d={range(12).map((i) => { const q = i % 6; return `M${fine((i < 6 ? -23 : 11) + q * 2.1)} ${i % 4 < 2 ? -7.5 : -15.5}v-${fine(4 + (i * 7) % 3)}`; }).join("")} stroke="#D8553F" strokeWidth="1.7" strokeLinecap="butt" /></>}
      {kind === 2 && <><path d="M-24 0L-23 -6H-12L-11 0ZM11 0L12 -6H23L24 0Z" fill="#C98B4B" strokeWidth="1.1" /><path d={range(8).map((i) => ellipse((i < 4 ? -21.5 : 13.5) + (i % 4) * 2.7, -9 - (i % 2) * 2.4, 1.9)).join("")} fill="#F0567A" strokeWidth=".8" /></>}
      {kind === 3 && <><path d="M-24 -9H-11M11 -9H24M-24 -3H-11M11 -3H24" strokeWidth="1.1" /><path d={range(6).map((i) => ellipse((i < 3 ? -21 : 13.7) + (i % 3) * 3.8, -10.8, 2.1, 1.7)).join("") + range(6).map((i) => ellipse((i < 3 ? -21 : 13.7) + (i % 3) * 3.8, -4.6, 2.1, 1.5)).join("")} fill="#D98C3A" strokeWidth=".8" /></>}
      {kind === 4 && <path d={`${ellipse(-20, -4.5, 4)}${ellipse(-12, -4.5, 4)}M-20 -4.500L-17 -10H-12.500L-12 -4.500M-17 -10L-15 -4.500L-12.5 -10M-18.5 -11H-15.500M-13.5 -12H-11.5`} fill="none" strokeWidth="1.2" />}
      {/* awning and sign */}
      <path d="M-26 -25H26L29 -18.500Q25 -15.5 21.7 -18.500Q18 -15.5 14.5 -18.500Q11 -15.5 7.2 -18.500Q3.600 -15.5 0 -18.500Q-3.6 -15.5 -7.2 -18.500Q-11 -15.5 -14.5 -18.500Q-18 -15.5 -21.7 -18.500Q-25 -15.5 -29 -18.500Z" fill={color} /><path d="M-18 -25L-20 -18M-6 -25L-6.8 -18M6 -25L6.800 -18M18 -25L20 -18" stroke="#FFFFFF" strokeWidth="3.3" strokeLinecap="butt" />
      <path d="M-15 -36H15V-27.500H-15Z" fill={color} strokeWidth="1.2" /><text x="0" y="-29.3" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="7.6" letterSpacing=".5" fill={ink} stroke="none">{name}</text>
      <path d="M-29 -31V-27M-31 -27H-27L-28 -22.500H-30Z" fill="#FFE27A" strokeWidth="1" opacity={(0.9 + 0.1 * Math.sin(t * 0.1 + kind)).toFixed(2)} />
    </g>
  );
};
/** Clock, roof on iron columns, name of the stop, bench and luggage, which has gone when the train has left. */
const Station: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const minute = t / 30;
  const hand = (share: number, long: number) => { const a = share * 6.283 - 1.571; return `M0 0L${fine(Math.cos(a) * long)} ${fine(Math.sin(a) * long)}`; };
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.4">
      <path d="M-78 0V-5H78V0Z" fill="#D9CDB8" /><path d="M-78 -3.800H78" stroke="#FFFFFF" strokeWidth="1.3" />
      <path d="M-55 -5V-52M0 -5V-52M55 -5V-52" strokeWidth="4.2" /><path d="M-55 -5V-52M0 -5V-52M55 -5V-52" stroke="#3F8F78" strokeWidth="1.9" />
      <path d="M-55 -42Q-55 -52 -66 -52M-55 -42Q-55 -52 -44 -52M0 -42Q0 -52 -11 -52M0 -42Q0 -52 11 -52M55 -42Q55 -52 44 -52M55 -42Q55 -52 66 -52" fill="none" stroke="#2C6F5C" strokeWidth="1.5" />
      <path d="M-76 -52H76L70 -60H-70Z" fill="#4F9F88" /><path d="M-70 -58.600H70" stroke="#A9DCCB" strokeWidth="1.2" /><path d={`M-76 -52${range(19).map(() => "q4 4.5 8 0").join("")}Z`} fill="#FFF6E6" strokeWidth="1.1" />
      <path d="M-46 -36H-9V-25H-46Z" fill="#1F4FB8" /><path d="M-44.5 -34.500H-10.500V-26.500H-44.500Z" fill="none" stroke="#FFFFFF" strokeWidth=".8" /><text x="-27.5" y="-27.6" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8.4" letterSpacing=".4" fill="#FFFFFF" stroke="none">NEUSTART</text><path d="M-40 -36V-47M-15 -36V-47" strokeWidth="1" />
      <g transform="translate(28 -38)"><path d="M0 -9V-13" strokeWidth="1.8" /><circle r="8.8" fill="#FFFFFF" strokeWidth="2" /><path d={range(12).map((i) => { const a = (i / 12) * 6.283; return `M${fine(Math.cos(a) * 6)} ${fine(Math.sin(a) * 6)}L${fine(Math.cos(a) * 7.2)} ${fine(Math.sin(a) * 7.2)}`; }).join("")} strokeWidth="1" /><path d={hand((9 + minute / 60) / 12, 4)} strokeWidth="1.9" /><path d={hand((56 + minute) / 60, 6.2)} strokeWidth="1.4" /><path d={hand((t % 1800) / 60 / 30, 6)} stroke="#D8262C" strokeWidth=".9" /><circle r="1" fill="#D8262C" stroke="none" /></g>
      <path d="M-44 -13H-14M-44 -16.500H-14M-41 -13V-5M-17 -13V-5" stroke="#8A5A34" strokeWidth="2" />
      {t < CALL.stop + 44 && <g strokeWidth="1.3" opacity={(1 - soft(t, CALL.stop + 14, CALL.stop + 44)).toFixed(2)}>
        <path d="M8 -17H22V-5H8Z" fill="#D8553F" /><path d="M12.500 -17V-20H17.500V-17" fill="none" strokeWidth="1.5" /><path d="M11 -17V-5M19 -17V-5" stroke="#7E1F17" strokeWidth="1.3" /><path d="M24 -24H35V-5H24Z" fill="#1F6FEB" /><path d="M27 -24V-28.500H32V-24" fill="none" strokeWidth="1.5" /><path d="M26.500 -20V-9M29.500 -20V-9M32.500 -20V-9" stroke="#8DBBFF" strokeWidth="1.1" /><path d="M11 -22.500H20V-20H11Z" fill="#F6B21B" />
      </g>}
    </g>
  );
};
/** A signal of the old kind: level arm = stop, raised arm = go. The glasses in front of its lamp move with it. */
const Semaphore: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const arm = armAt(t);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.4">
      <path d="M-3.5 0L-2 -84H2L3.500 0Z" fill="#8493B5" /><path d={range(7).map((i) => `M${fine(-3.2 + i * 0.18)} ${-4 - i * 11}L${fine(2.9 - i * 0.15)} ${-15 - i * 11}`).join("")} strokeWidth=".9" /><path d="M-2.5 -84H2.500V-88H-2.500Z" fill="#D8262C" /><path d="M-5 0H5V-5H-5Z" fill="#5E6E92" />
      <path d="M-5 -74H-1V-67H-5Z" fill="#46587F" strokeWidth="1" />
      <g transform={`translate(0 -78) rotate(${fine(arm)})`}>
        <path d="M-9 -2.500H22V2.500H-9Z" fill="#FFFFFF" /><circle cx="24.5" cy="0" r="5" fill="#D8262C" /><circle cx="24.5" cy="0" r="2.2" fill="#FFFFFF" stroke="none" /><path d="M-7.5 -1H20V1H-7.500Z" fill="#D8262C" stroke="none" />
        <circle cx="-8" cy="5" r="2.6" fill="#FF4B3E" strokeWidth="1" /><circle cx="-5.6" cy="10.5" r="2.6" fill="#38C172" strokeWidth="1" />
      </g>
      <circle cx="0" cy="-78" r="2" fill={IRON.brass} strokeWidth="1" />
    </g>
  );
};
const HOUSES = range(64).map((i) => ({ wide: mix(20, 34, pick(i, "shw")), high: mix(18, 40, pick(i, "shh")), roof: i % 4 }));

/** A steam train calls at a station above small shops; its smoke climbs beside the words and becomes a cloud behind the object. */
const TrainSmoke: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, wordsLeft, wordsRight, wordsTop } = page;
  const k = isShort ? 1 : 0.6;
  const rail = foot - (isShort ? 76 : 37);
  const margin = isShort ? (wordsRight + right) / 2 : wordsRight + 26;
  const stopX = margin - LOCO.chimney.x * k;
  const air: Air = { chimneyY: rail + LOCO.chimney.y * k, stopX, calmLeft: wordsLeft, calmRight: wordsRight + 6, low: near - 4, wordsTop, ceiling: Math.max(page.ceiling, -32), gap: isShort ? (right - wordsRight) / 2 : 15, k };
  const puffs = puffsAt(t, air);
  const come = soft(t, -6, 40);
  const way = wayAt(t);
  const places = [stopX + way, stopX + pulledAt(t, 1), stopX + pulledAt(t, 2) - 134 * k, stopX + pulledAt(t, 3) - 222 * k];
  const speed = Math.abs(wayAt(t + 0.5) - wayAt(t - 0.5));
  const jolt = (i: number) => Math.min(1, speed) * 0.35 * Math.sin((way / k) * 0.025 + i * 2); // the springs of the coaches give a little
  const cloud = (list: typeof puffs, grow: number, dx: number, dy: number, lumps = 4) => list.flatMap((p) => lumpsOf(p).slice(0, lumps).map((q) => ellipse(q.x + p.r * dx, q.y + p.r * dy, Math.max(0.05, q.r * grow)))).join("");
  const bank = (list: typeof puffs, key: string) => list.length > 0 && (
    <g key={key}>
      <path d={cloud(list, 1, 0, 0)} fill={INK} stroke={INK} strokeWidth="3" />
      <path d={cloud(list, 1, 0, 0)} fill={`url(#${id}s)`} />
      <path d={cloud(list, 0.78, -0.12, -0.16)} fill={`url(#${id}m)`} />
      <path d={cloud(list, 0.36, -0.24, -0.33, 2)} fill="#FFFFFF" />
    </g>
  );
  const arches = range(Math.ceil((right - left) / (62 * k)) + 2).map((i) => ({ x: 100 + (i - Math.ceil((100 - left) / (62 * k))) * 62 * k, index: i }));
  const steam = (from: number, x: number, y: number, dx: number, dy: number, long: number) => range(7).map((i) => { const age = t - from - i * 5; return age <= 0 || age > long ? null : { x: x + dx * (1 - Math.exp(-age / 16)) + mix(-3, 3, pick(i, "ssx")) * k, y: y + dy * (1 - Math.exp(-age / 16)), r: (1.5 + age * 0.24) * k * soft(age, 0, 9) * (1 - soft(age, long * 0.3, long)) }; }).filter((s) => s !== null);
  const jets = [...steam(CALL.whistle, places[0] + LOCO.whistle.x * k, rail + (LOCO.whistle.y - 6) * k, -5 * k, -15 * k, 46), ...steam(CALL.go, places[0] - 14 * k, rail - 6 * k, 22 * k, 1, 56), ...steam(CALL.stop - 8, places[0] - 40 * k, rail - 7 * k, -26 * k, 0, 60)];
  let houseX = left - 8;
  const town = HOUSES.map((h) => { const x = houseX; houseX += h.wide * k + 1; return { ...h, x }; }).filter((h) => h.x < right + 4);
  const roofLine = rail - 8 * k;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={rail - 60 * k} y2="0"><stop offset="0" stopColor="#8F9BBE" /><stop offset="0.35" stopColor="#A9B4D8" /><stop offset="1" stopColor="#BFC8EC" /></linearGradient>
        <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={rail - 60 * k} y2="0"><stop offset="0" stopColor="#C2CBE2" /><stop offset="0.4" stopColor="#DDE4F6" /><stop offset="1" stopColor="#FFEBDD" /></linearGradient>
        {SHOPS.map((_, kind) => <ShopArch key={kind} id={`${id}h${kind}`} kind={kind} t={t} />)}
        <linearGradient id={`${id}b`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#C4694F" /><stop offset="1" stopColor="#9C4636" /></linearGradient>
      </defs>
      <g transform={page.place}>
        {bank(puffs.filter((p) => !p.isLow), "high")}
        {/* the line comes up from below, and the train on it */}
        <g transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`}>
          {/* the town behind the line */}
          <path d={town.map((h) => { const [w, top] = [h.wide * k, roofLine - h.high * k]; const x = h.x; return h.roof === 3 ? `M${fine(x)} ${fine(rail)}V${fine(top - 8 * k)}L${fine(x + w / 2)} ${fine(top - 34 * k)}L${fine(x + w)} ${fine(top - 8 * k)}V${fine(rail)}Z` : h.roof === 1 ? `M${fine(x)} ${fine(rail)}V${fine(top)}h${fine(w * 0.2)}v${fine(-5 * k)}h${fine(w * 0.2)}v${fine(-5 * k)}h${fine(w * 0.2)}v${fine(5 * k)}h${fine(w * 0.2)}v${fine(5 * k)}h${fine(w * 0.2)}V${fine(rail)}Z` : `M${fine(x)} ${fine(rail)}V${fine(top)}L${fine(x + w * 0.24)} ${fine(top - 9 * k)}H${fine(x + w * 0.76)}L${fine(x + w)} ${fine(top)}V${fine(rail)}Z`; }).join("")} fill="#B9C8EA" stroke="#7F95C8" strokeWidth="1.2" />
          <path d={town.flatMap((h) => range(Math.floor(h.wide / 7)).flatMap((q) => [0, 1, 2].map((s) => `M${fine(h.x + (3.5 + q * 6.5) * k)} ${fine(roofLine - (h.high - 5 - s * 8) * k)}h${fine(2.6 * k)}v${fine(3.6 * k)}h${fine(-2.6 * k)}Z`))).join("")} fill="#FFF3C9" opacity="0.9" />
          <Station x={isShort ? 62 : 40} y={rail - 1} k={k * 1.02} t={t} />
          <Semaphore x={isShort ? 178 : 262} y={rail + 1} k={k} t={t} />
        {bank(puffs.filter((p) => p.isLow), "low")}
        {/* the train */}
        <g transform={`translate(${fine(places[3])} ${fine(rail + jolt(3))}) scale(${k})`}><Coach t={t} k={k} seed={1} isLast /></g>
        <g transform={`translate(${fine(places[2])} ${fine(rail + jolt(2))}) scale(${k})`}><Coach t={t} k={k} seed={0} isLast={false} /></g>
        <g transform={`translate(${fine(places[1])} ${fine(rail)}) scale(${k})`}><Tender t={t} k={k} /></g>
        <g transform={`translate(${fine(places[0])} ${fine(rail + jolt(0) * 0.5)}) scale(${k})`}><Engine t={t} k={k} fire={0.6 + 0.25 * Math.sin(t * 0.08) + 0.12 * Math.sin(t * 0.19)} /></g>
        {jets.length > 0 && (() => { const d = jets.map((s) => ellipse(s.x, s.y, s.r)).join(""); return <><path d={d} fill="#7F95C8" stroke="#7F95C8" strokeWidth="2.4" /><path d={d} fill="#FFFFFF" /></>; })()}
        {/* the viaduct in front: track, cornice, brick, shops, street */}
          <path d={`M${fine(left - 5)} ${fine(rail + 5 * k)}H${fine(right + 5)}V${fine(foot + 10)}H${fine(left - 5)}Z`} fill={`url(#${id}b)`} stroke={INK} strokeWidth="1.6" />
          <path d={range(6).map((q) => range(Math.ceil((right - left) / (26 * k))).map((i) => { const h = i * 7 + q; return pick(h, "sbr") > 0.45 ? "" : `M${fine(left + (i * 26 + mix(0, 16, pick(h, "sbx"))) * k)} ${fine(rail + (18 + q * 6.5) * k)}h${fine(6 * k)}`; }).join("")).join("")} stroke="#7E3527" strokeWidth={fine(1.5 * k)} opacity="0.7" />
          <path d={`M${fine(left - 5)} ${fine(rail - 0.5)}H${fine(right + 5)}V${fine(rail + 11 * k)}H${fine(left - 5)}Z`} fill="#E7DCC8" stroke={INK} strokeWidth="1.4" /><path d={`M${fine(left - 5)} ${fine(rail + 8.5 * k)}H${fine(right + 5)}`} stroke="#B9A98C" strokeWidth={fine(3 * k)} /><path d={`M${fine(left - 5)} ${fine(rail)}H${fine(right + 5)}`} stroke={INK} strokeWidth={fine(2.6 * k)} /><path d={`M${fine(left - 5)} ${fine(rail - 0.4)}H${fine(right + 5)}`} stroke="#DCE5F4" strokeWidth={fine(1 * k)} />
          <path d={range(Math.ceil((right - left) / (7 * k))).map((i) => `M${fine(left + i * 7 * k)} ${fine(rail + 2.6 * k)}v${fine(2.4 * k)}`).join("")} stroke="#8A6B4A" strokeWidth={fine(2.6 * k)} strokeLinecap="butt" />
          {arches.map((a) => <use key={a.index} href={`#${id}h${a.index % SHOPS.length}`} transform={`translate(${fine(a.x)} ${fine(foot - (isShort ? 9 : 5))}) scale(${k})`} />)}
          <path d={`M${fine(left - 5)} ${fine(foot - (isShort ? 9 : 5))}H${fine(right + 5)}V${fine(foot + 10)}H${fine(left - 5)}Z`} fill="#C9D3E6" stroke={INK} strokeWidth="1.4" /><path d={range(Math.ceil((right - left) / (22 * k))).map((i) => `M${fine(left + i * 22 * k)} ${fine(foot - (isShort ? 8 : 4))}l${fine(-6 * k)} ${fine(12 * k)}`).join("")} stroke="#9DACCB" strokeWidth="1.1" />
        </g>
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ ContrailLoop */
/** A stunt plane from the side, its nose to the right, wheels 7 below its middle. Dark glass: nobody to be seen. */
const StuntPlane: React.FC<{ turn: number; power: number; pull: number }> = ({ turn, power, pull }) => {
  const blade = Math.cos(turn) * 9.5;
  return (
    <g stroke={INK} strokeWidth="1.3">
      {/* the wing on the far side, tail, fuselage */}
      <path d="M8 1.500L-3 -.5L-5 -3.500L2 -3.500Z" fill="#1554C0" strokeWidth="1" />
      <path d="M-21 -1.500L-26.5 -12.500Q-27 -14 -25 -14H-21.500L-12.5 -3.500Z" fill="#FFC53D" /><path d="M-25.5 -13L-21.5 -4" stroke="#B07A12" strokeWidth="1" /><path d="M-24.2 -10.500H-20M-23 -8H-18" stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M20 -3.200Q21.500 0 20 3.500L8 5.200Q-8 5.5 -25 .8L-25.5 -1.800Q-12 -3.6 -4 -4.200H10Z" fill="#2B78F0" />
      <path d="M20.300 1.500Q20.500 2.7 20 3.500L8 5.200Q-8 5.5 -25 .8L-25 0Q-8 3 8 2.700Z" fill="#1554C0" stroke="none" /><path d="M-22 -1.500Q-10 -2.8 -4 -3H18" fill="none" stroke="#9DC4FF" strokeWidth="1.1" />
      <path d="M-20 .4Q-4 2.3 20.6 -.3" fill="none" stroke="#FFFFFF" strokeWidth="1.7" /><path d="M13.500 -4V4.500" strokeWidth="1" /><path d="M15 2.800H18.500M15 -2H18.500" stroke="#0E2F75" strokeWidth="1.2" />
      {/* canopy */}
      <path d="M-7 -4Q-3 -9.8 3 -9.300Q7.500 -8.5 10 -4Z" fill="#26375F" /><path d="M-3.5 -5.500Q-.5 -8.3 3 -8Q5.500 -7.5 6.5 -6L1 -5.200Z" fill="#9DC4FF" stroke="none" /><path d="M2.500 -9.300L3.500 -4" strokeWidth="1" />
      {/* near wing, seen on its edge, with its aileron and the smoke pipe */}
      <path d="M9.500 2.200Q10 .3 7 0L-4 1Q-7 1.8 -5 3.300L3 4Z" fill="#FFC53D" strokeWidth="1.2" /><path d="M7 1.200L-3 1.9" stroke="#FFF1C2" strokeWidth="1" />
      <g transform={`rotate(${fine(-pull * 14)} -21 -1)`}><path d="M-19 -1.600L-29 -2.200Q-30.5 -.8 -29 0L-19 .2Z" fill="#FFC53D" strokeWidth="1.1" /></g>
      <path d="M9 4.500L11.500 7M-22 1L-23.5 4.2" strokeWidth="1.7" /><path d="M7 5.500Q11 3.6 14.8 6.500L13.500 8H8Z" fill="#2B78F0" strokeWidth="1" /><circle cx="11.2" cy="7.8" r="2.2" fill={INK} strokeWidth=".8" /><circle cx="11.2" cy="7.8" r=".8" fill="#C9D5EA" stroke="none" /><circle cx="-23.5" cy="5" r="1.3" fill={INK} strokeWidth=".6" />
      <path d="M4 5L-1 7H-4" fill="none" strokeWidth="1.2" />
      {/* propeller: single blades at first, which melt into a disc */}
      <path d={ellipse(23, 0, 1.6, 10)} fill="#8FA6D2" stroke="none" opacity={(0.55 * power).toFixed(2)} /><path d={`M23 ${fine(-blade)}V${fine(blade)}`} stroke={INK} strokeWidth="2.2" opacity={(1 - 0.85 * power).toFixed(2)} /><path d="M20 -2.600Q25.500 -1.8 25.5 0T20 2.800Z" fill="#DD1F26" strokeWidth="1.1" />
    </g>
  );
};
/** Tower with a lamp that turns, flat hall beside it. */
const ControlTower: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const beam = Math.cos(t * 0.06);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.5">
      <path d="M-14 0V-20H44V0Z" fill="#F6F1E4" /><path d="M-14 -5H44V0H-14Z" fill="#D8CDB6" stroke="none" /><path d="M-16 -20H46V-24H-16Z" fill="#D8553F" /><path d={range(5).map((i) => `M${15 + i * 5.7} -16h4v6h-4Z`).join("")} fill="#8FC0F2" strokeWidth="1" /><path d="M8 -15H13V0H8Z" fill="#1F6FEB" strokeWidth="1.1" />
      <path d="M-9 0L-7 -46H7L9 0Z" fill="#FFFFFF" /><path d="M2 -45H7L9 0H4Z" fill="#CBD6EA" stroke="none" /><path d="M-8.4 -14H8.400M-7.8 -30H7.800" stroke="#D8553F" strokeWidth="4" strokeLinecap="butt" /><path d="M-2 -42H2V-36H-2ZM-2 -26H2V-20H-2Z" fill="#8FC0F2" strokeWidth="1" />
      <path d="M-11 -46H11V-49H-11Z" fill="#5E6E92" /><path d="M-10 -49L-13.5 -62H13.500L10 -49Z" fill="#5FA6E8" /><path d="M-8 -50L-10 -61H-4L-3 -50Z" fill="#CFE6FF" stroke="none" /><path d="M-4 -49L-5 -62M4 -49L5 -62" strokeWidth="1.2" /><path d="M-15 -62H15L10 -66.500H-10Z" fill="#D8553F" />
      <path d="M5 -66.500V-78M2 -74H8M3 -77H7" strokeWidth="1.1" /><path d="M-4 -66.500V-70" strokeWidth="1.5" /><circle cx="-4" cy="-72" r="2.4" fill="#FFC53D" strokeWidth="1" />
      <path d={`M-4 -73L${fine(-4 + beam * 30)} -78V-66L-4 -71Z`} fill="#FFD24A" stroke="none" opacity={(0.42 * soft(Math.abs(beam), 0.05, 0.6)).toFixed(3)} />
      <path d="M13.500 -60H18M18 -64V-56" strokeWidth="1.1" />
    </g>
  );
};
/** Open hangar, in it a glider with its long wing. */
const Hangar: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.5">
    <path d="M-34 0V-16Q0 -42 34 -16V0Z" fill="#7F95C8" /><path d={range(9).map((i) => { const q = -28 + i * 7; return `M${q} ${fine(-17.5 - Math.cos((q / 34) * 1.45) * 10.5)}V-18`; }).join("")} stroke="#B9C8EA" strokeWidth="1.1" />
    <path d="M-27 0V-14Q0 -31 27 -14V0Z" fill="#26345A" /><path d="M-24 -7.500L20 -9.5" strokeWidth="3.2" /><path d="M-24 -7.500L20 -9.5" stroke="#FFFFFF" strokeWidth="1.5" /><path d="M-12 -1.500Q-8 -8 1 -6.500L16 -4.500V-13H18.500V-3.500L2 -1Z" fill="#FFFFFF" strokeWidth="1" /><path d="M-9 -4.500Q-7 -6.7 -3 -6.300L-3.5 -3.900Z" fill="#5FA6E8" stroke="none" />
    <path d="M-34 0V-16L-26.5 -20.500V0Z" fill="#DD6A4F" /><path d="M34 0V-16L26.500 -20.500V0Z" fill="#DD6A4F" /><path d="M-30 -16V-2M30 -16V-2" stroke="#F4A48E" strokeWidth="1.2" />
  </g>
);
const Windsock: React.FC<{ x: number; y: number; k: number; t: number; blow: number }> = ({ x, y, k, t, blow }) => {
  const spine = range(6).map((i) => { const sag = (1 - Math.min(1, blow)) * 1.25; const a = sag * (0.4 + i * 0.16) + Math.sin(t * 0.13 - i * 0.8) * 0.07 * i * blow; return a; });
  const spots: [number, number][] = [[0, 0]];
  spine.forEach((a) => { const [px, py] = spots[spots.length - 1]; spots.push([px + Math.cos(a) * 6, py + Math.sin(a) * 6]); });
  const ring = (i: number, s: number) => { const a = spine[Math.min(5, i)] + 1.571; const r = 4.6 - i * 0.45; return `${fine(spots[i][0] + Math.cos(a) * r * s)} ${fine(spots[i][1] + Math.sin(a) * r * s)}`; };
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.3">
      <path d="M0 0V-44" strokeWidth="3.6" /><path d="M0 0V-44" stroke="#FFFFFF" strokeWidth="1.3" /><path d="M-4 0H4" strokeWidth="3" />
      <g transform="translate(1 -40)">{range(6).map((i) => <path key={i} d={`M${ring(i, -1)}L${ring(i + 1, -1)}L${ring(i + 1, 1)}L${ring(i, 1)}Z`} fill={i % 2 ? "#FFFFFF" : "#F2683C"} />)}<path d={`M${ring(0, -1)}L${ring(0, 1)}`} strokeWidth="2" /></g>
    </g>
  );
};
const CLOUD_LUMPS = [[-17, 0, 7], [-8, -5, 9], [4, -7, 10.5], [14, -1, 8], [0, 1, 9]] as const;

/** A stunt plane takes off below the words, draws two rings of smoke round the object and lands again; the smoke breaks up into links. */
const ContrailLoop: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, ceiling, wordsLeft, wordsRight, wordsTop } = page;
  const k = isShort ? 1 : 0.62;
  const size = isShort ? 1.05 : 0.8;
  const runway = foot - (isShort ? 66 : 33);
  const roof = Math.max(ceiling + 18, -24);
  const field: Field = { start: isShort ? left + 34 : -60, runway: runway - 8.5 * size, left: isShort ? Math.max(left + 14, (left + wordsLeft) / 2) : wordsLeft - 30, right: isShort ? Math.min(right - 14, (wordsRight + right) / 2) : wordsRight + 30, ring: { left: -38, right: 238, top: roof, bottom: wordsTop - 14 }, inner: roof + 12, end: isShort ? 176 : 150 };
  const flight = flightOf(field);
  const plane = planeAt(flight, t);
  const come = soft(t, -6, 40);
  const smoke = smokeAt(flight, t, isShort ? 1 : 0.95, isLite ? 8 : 20);
  const height = Math.max(0, field.runway - plane.y);
  const onGround = 1 - ramp(height, 0, 40);
  const tail = plane.along < flight.lift ? 7 * (1 - soft(plane.speed, 1, 5.5)) : plane.along >= flight.touch - 24 ? 7 * soft(plane.along, flight.touch - 24, flight.touch + 22) : 0; // it rests on its tail wheel
  const power = soft(t, 2, 36) * (1 - soft(t, FLIGHT.stop + 2, FLIGHT.stop + 40));
  const turn = 0.5 * (rollOn(Math.min(t, FLIGHT.stop) - 2, 14) + 16 * (1 - Math.exp(-Math.max(0, t - FLIGHT.stop) / 16))); // the engine runs up and runs out
  const [liftTime, touchTime] = [flight.clock[flight.lift], flight.clock[flight.touch]];
  const blow = windAt(t, liftTime + 4);
  const horizon = isShort ? runway - 46 : runway - 26;
  // on the grass it sways a little on its wheels; when it touches down it is carried once more, softly
  const bump = (1 - ramp(height, 0, 6)) * Math.min(1, plane.speed / 5) * 0.4 * Math.sin(plane.along * 0.16) - 1.8 * nudge(t - touchTime, 12);
  const clouds = isShort ? [[left + 30, near + 26, 0.95, 0.05], [118, near + 16, 0.7, 0.035], [right - 74, near + 36, 0.8, 0.045]] : [[left + 60, near + 10, 0.55, 0.05], [-60, near + 14, 0.5, 0.035], [260, near + 9, 0.55, 0.045], [right - 70, near + 14, 0.6, 0.04]];
  const lumps = (grow: number, dx: number, dy: number) => clouds.map(([x, y, s, v]) => CLOUD_LUMPS.map(([lx, ly, r]) => ellipse(x + t * v + (lx + dx) * s, y + (ly + dy) * s, r * s * grow)).join("")).join("");
  return (
    <Full opacity={seen}>
      <defs>
        {smoke.map((s, i) => <React.Fragment key={i}><path id={`${id}a${i}`} d={s.left} /><path id={`${id}b${i}`} d={s.right} /></React.Fragment>)}
        <linearGradient id={`${id}y`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near - 12} y2={horizon + 8}><stop offset="0" stopColor="#CFE4FF" stopOpacity="0" /><stop offset="0.5" stopColor="#C3DDFF" stopOpacity="0.9" /><stop offset="1" stopColor="#FFE9CC" /></linearGradient>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={horizon} y2={foot}><stop offset="0" stopColor="#A6D68C" /><stop offset="1" stopColor="#5FB05A" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <rect x={left - 5} y={near - 12} width={right - left + 10} height={horizon - near + 30} fill={`url(#${id}y)`} opacity={come} transform={`translate(0 ${fine((1 - come) * (foot - near + 30))})`} />
        <g opacity={come}><path d={lumps(1, 0, 0)} fill="#7F9FD8" stroke="#7F9FD8" strokeWidth="2.6" /><path d={lumps(1, 0, 0)} fill="#D6E3FA" /><path d={lumps(0.8, -1.5, -2)} fill="#FFFFFF" /></g>
        {/* the airfield: hills, wood, buildings, runway */}
        <g transform={`translate(0 ${fine((1 - come) * (foot - near + 30))})`}>
          <path d={landPath(page, horizon - 9 * k, (x) => (Math.sin(x * 0.019 + 1) * 8 + Math.sin(x * 0.045) * 3) * k)} fill="#9DBDE6" stroke="#6F93CB" strokeWidth="1.3" />
          <path d={landPath(page, horizon + 1, (x) => (Math.sin(x * 0.03 + 3) * 3.5 - Math.abs(Math.sin(x * 0.32)) * 3 - Math.abs(Math.sin(x * 0.19 + 1)) * 3) * k)} fill="#4E9B63" stroke={INK} strokeWidth="1.3" />
          <path d={`M${fine(left - 5)} ${fine(horizon + 8 * k)}H${fine(right + 5)}V${fine(foot + 10)}H${fine(left - 5)}Z`} fill={`url(#${id}g)`} stroke={INK} strokeWidth="1.5" />
          <path d={range(5).map((i) => `M${fine(left - 5)} ${fine(horizon + (12 + i * 5) * k)}H${fine(right + 5)}`).join("")} stroke="#8CC678" strokeWidth={fine(2 * k)} />
          <Hangar x={isShort ? 150 : 300} y={runway - 21 * k} k={k * 0.95} /><ControlTower x={isShort ? 26 : -20} y={runway - 20 * k} k={k * 0.92} t={t} />
          <path d={`M${fine(left - 5)} ${fine(runway - 12 * k)}H${fine(right + 5)}V${fine(runway + 14 * k)}H${fine(left - 5)}Z`} fill="#6B7896" stroke={INK} strokeWidth="1.5" /><path d={`M${fine(left - 5)} ${fine(runway - 9.5 * k)}H${fine(right + 5)}M${fine(left - 5)} ${fine(runway + 11.5 * k)}H${fine(right + 5)}`} stroke="#FFFFFF" strokeWidth={fine(1.3 * k)} />
          <path d={range(Math.ceil((right - left) / (30 * k)) + 1).map((i) => `M${fine(left + i * 30 * k)} ${fine(runway + 1.2 * k)}l${fine(-1.5 * k)} ${fine(2.6 * k)}h${fine(16 * k)}l${fine(1.5 * k)} ${fine(-2.6 * k)}Z`).join("")} fill="#FFFFFF" />
          <path d={range(5).map((i) => `M${fine(left + 14 * k)} ${fine(runway - (7 - i * 3.8) * k)}h${fine(16 * k)}`).join("")} stroke="#FFFFFF" strokeWidth={fine(1.9 * k)} strokeLinecap="butt" />
          <path d={range(9).map((i) => { const [x, w] = [mix(-10, 130, pick(i, "lrx")), mix(10, 26, pick(i, "lrw"))]; return `M${fine(x)} ${fine(runway + mix(-3, 8, pick(i, "lry")) * k)}h${fine(w)}`; }).join("")} stroke="#47526F" strokeWidth={fine(1.5 * k)} opacity="0.7" />
          {/* lamps at the edge of the runway: they run towards the start */}
          {range(isShort ? 9 : 21).map((i) => { const x = mix(left + 12, right - 12, i / (isShort ? 8 : 20)); const lit = 0.5 + 0.5 * Math.cos(t * 0.08 - i * 0.7); return <g key={i} stroke={INK} strokeWidth="1"><path d={`M${fine(x)} ${fine(runway + 17.5 * k)}v${fine(-3 * k)}`} /><circle cx={fine(x)} cy={fine(runway + 13 * k)} r={fine(2 * k)} fill={blend(lit, "#D9C27A", "#FFF07A")} /></g>; })}
        </g>
        {/* the shadow of the plane runs over the ground and is sharp only when it is low */}
        <path d={ellipse(plane.x - 2, runway + 1.5 * k + (1 - come) * (foot - near + 30), (24 - 9 * (1 - onGround)) * size, 2.7 * size)} fill={INK} opacity={(0.38 * onGround * come).toFixed(3)} />
        {/* smoke: two lines that swing against each other until they join to links */}
        {(["edge", "fill", "light"] as const).map((layer) => (
          <g key={layer} fill="none">
            {smoke.map((s, i) => {
              const strong = strengthAt(s.age);
              const thick = (3.8 + 2.2 * ramp(s.age, 0, 30)) * (0.25 + 0.75 * strong);
              const old = ramp(s.age, 10, 120);
              const [one, two] = layer === "edge" ? Array<string>(2).fill(blend(old, INK, "#4D6BB2")) : layer === "fill" ? [blend(old, "#2B78F0", "#8FB9FF"), blend(old, "#FFB92E", "#FFDC94")] : ["#FFFFFF", "#FFFFFF"];
              return (
                <g key={i} strokeWidth={fine(layer === "edge" ? thick + 2.8 : layer === "fill" ? thick : thick * 0.32)} opacity={(Math.min(1, strong * 1.6) * (layer === "light" ? 0.8 : 1)).toFixed(3)} transform={layer === "light" ? "translate(-.8 -.9)" : undefined}>
                  <use href={`#${id}a${i}`} stroke={one} /><use href={`#${id}b${i}`} stroke={two} />
                </g>
              );
            })}
          </g>
        ))}
        <g transform={`translate(${fine(plane.x)} ${fine(plane.y + bump + (1 - come) * (foot - near + 30))}) rotate(${fine((plane.angle * 180) / Math.PI - tail)}) scale(${size})`}><StuntPlane turn={turn} power={power} pull={Math.min(1, Math.abs(plane.bend) * 60) * ramp(height, 0, 8)} /></g>
        <path d={dustAt(t, touchTime).map((d) => ellipse(flight.way[flight.touch].x + 6 + d.x * k, runway + d.y * k, Math.max(0.05, d.r * k))).join("")} fill="#FFFFFF" stroke="#8DA3D0" strokeWidth="1.1" />
        {/* in front: grass, wind bag, two deck chairs with a view */}
        <g transform={`translate(0 ${fine((1 - come) * (foot - near + 30))})`}>
          <Windsock x={isShort ? 214 : 250} y={runway + (isShort ? 36 : 22)} k={isShort ? 1.15 : 0.72} t={t} blow={blow} />
          <path d={landPath(page, runway + (isShort ? 40 : 24), (x) => Math.sin(x * 0.024) * 3 * k)} fill="#4C9E4E" stroke={INK} strokeWidth="1.5" />
          <path d={range(isShort ? 46 : 100).map((i) => { const [x, y] = [mix(left, right, pick(i, "lgx")), mix(runway + (isShort ? 50 : 29), foot + 2, pick(i, "lgy"))]; const lean = blow * 3 + Math.sin(t * 0.09 + x * 0.05) * 1.2; return `M${fine(x - 2)} ${fine(y)}l${fine(lean * 0.6)} ${fine(-5 * k)}M${fine(x)} ${fine(y)}l${fine(lean)} ${fine(-7.5 * k)}M${fine(x + 2)} ${fine(y)}l${fine(lean * 0.7)} ${fine(-5 * k)}`; }).join("")} fill="none" stroke="#2F7A3C" strokeWidth="1.3" />
          {range(isShort ? 9 : 20).map((i) => { const [x, y] = [mix(left, right, pick(i, "lfx")), mix(runway + (isShort ? 48 : 28), foot - 2, pick(i, "lfy"))]; return <g key={i} stroke={INK} strokeWidth=".8"><path d={range(5).map((q) => ellipse(x + Math.cos(q * 1.257) * 2.1 * k, y + Math.sin(q * 1.257) * 2.1 * k, 1.5 * k)).join("")} fill={["#FFFFFF", "#F2683C", "#FFD23F"][i % 3]} /><circle cx={fine(x)} cy={fine(y)} r={fine(1.2 * k)} fill="#F6B21B" stroke="none" /></g>; })}
          <g transform={`translate(${fine(isShort ? 66 : 60)} ${fine(foot - (isShort ? 13 : 6))}) scale(${isShort ? 1.15 : 0.7})`} stroke={INK} strokeWidth="1.5">
            {[-26, 17].map((x, i) => <g key={x} transform={`translate(${x} 0)`}><path d="M-9 0L9 -17M-1 0L-9 -8M9 0L-6 -6" strokeWidth="2.6" stroke="#8A5A34" /><path d={`M10.500 -19Q6 -7 -8 -6.500L-7 -4Q8 -4 12.5 -18Z`} fill={i ? "#1F6FEB" : "#DD1F26"} /><path d="M9.500 -15.500L11.500 -14M7 -11.500L9 -10M3.500 -8.700L5 -7M-1 -7.200L0 -5" stroke="#FFFFFF" strokeWidth="1.6" /></g>)}
            <path d="M-4 -8H8M2 -8V0M-2 0H6" strokeWidth="1.8" /><path d="M-2 -14.500H1.500L1 -8.500H-1.500Z" fill="#FFD23F" strokeWidth="1.1" /><path d="M0 -14.500L2 -18" stroke="#DD1F26" strokeWidth="1.2" /><path d="M4 -13H7L6.700 -8.500H4.300Z" fill="#FFD23F" strokeWidth="1.1" />
          </g>
        </g>
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ BoatWake */
/** A motor boat from the side, its bow to the right, 0, 0 on the water line; dark glass, nobody to be seen. */
const MotorBoat: React.FC<{ t: number; winch: number }> = ({ t, winch }) => (
  <g stroke={INK} strokeWidth="1.5">
    {/* outboard engine */}
    <path d="M-42 -13H-34V-4L-37 6H-41Z" fill="#46587F" /><path d="M-45 -20Q-44 -23 -39 -23T-33 -20V-12H-45Z" fill="#F4F7FD" /><path d="M-44 -16H-34" stroke="#DD1F26" strokeWidth="2" />
    {/* hull: white side, blue band, red below the water line; shade under the edge */}
    <path d="M-36 -12Q-10 -12.5 14 -14.500Q32 -16 45 -21Q41 -8 27 4H-32Q-36 -2 -36 -12Z" fill="#FFFFFF" /><path d="M-35 -2.500Q0 -2 33 -3.500Q30 1.5 27 4H-32Q-34.5 1 -35 -2.500Z" fill="#D8262C" /><path d="M-36 -8Q0 -7.5 40 -12.500Q37.500 -7.5 33.5 -3.500Q0 -2 -35 -2.500Z" fill="#1F6FEB" />
    <path d="M-34.5 .5Q0 1.5 28.5 .5L27 4H-32Z" fill="#96151C" stroke="none" /><path d="M-33 -10.200Q0 -10.2 38 -15.5" fill="none" stroke="#C6D2E8" strokeWidth="1.4" /><path d="M-34 -6.600Q0 -6 37 -10.5" fill="none" stroke="#7DB0FF" strokeWidth="1.1" />
    <path d="M27 -13L31 -13.600M22 -12.300L24 -12.6" stroke={INK} strokeWidth="1.3" />
    {/* cabin, windscreen, rail, seats at the stern */}
    <path d="M-12 -13V-27Q-12 -29 -10 -29H9Q13 -29 16 -24L21 -14.500Z" fill="#F4F7FD" /><path d="M-9 -26H8.500Q11.500 -25.5 13.5 -21.500L16 -17H-9Z" fill="#22325A" strokeWidth="1.2" /><path d="M-6 -25H0L-5 -18H-8V-23ZM5 -25H8L4 -18H1Z" fill="#7FA6E4" stroke="none" /><path d="M2.500 -26V-17" strokeWidth="1.2" /><path d="M-14 -29H11V-31.500H-14Z" fill="#1F6FEB" strokeWidth="1.2" />
    <path d="M22 -16V-22M30 -17.500V-23.500M38 -19.500V-25.500M21 -21.500Q32 -23 41 -26.5" fill="none" strokeWidth="1.2" /><path d="M-32 -12V-17H-24V-12ZM-22 -12V-16H-15V-12Z" fill="#FFC53D" strokeWidth="1.2" />
    {/* mast with the winch: here the line is made fast */}
    <path d="M-29 -12L-20 -40M-15 -13L-20 -40M-26 -21H-17.5" strokeWidth="3.3" /><path d="M-29 -12L-20 -40M-15 -13L-20 -40M-26 -21H-17.5" stroke="#DCE5F4" strokeWidth="1.3" /><circle cx="-21.5" cy="-20.5" r="4" fill="#F2B632" strokeWidth="1.2" /><path d={`M-21.5 -20.500L${fine(-21.5 + Math.cos(winch) * 3.2)} ${fine(-20.5 + Math.sin(winch) * 3.2)}`} strokeWidth="1.2" /><circle cx="-20" cy="-40" r="2.2" fill="#F2B632" strokeWidth="1.1" />
    {/* life ring, fenders, pennant */}
    <circle cx="-4" cy="-13" r="4.6" fill="#F2683C" strokeWidth="1.2" /><circle cx="-4" cy="-13" r="2" fill="#F4F7FD" strokeWidth="1" /><path d="M-7.7 -15.500L-5.7 -14.200M-.3 -15.500L-2.3 -14.200M-7.7 -10.500L-5.7 -11.800M-.3 -10.500L-2.3 -11.8" stroke="#FFFFFF" strokeWidth="1.3" />
    <path d="M12 -13V-9M-24 -11.500V-8" strokeWidth="1" /><path d="M10 -9H14V-3.500H10ZM-26 -8H-22V-2.500H-26Z" fill="#26345A" strokeWidth="1" />
    <path d={`M9 -31.500V-43M9 -43Q3 ${fine(-44 + Math.sin(t * 0.2) * 1.6)} -5 ${fine(-40.5 + Math.sin(t * 0.2 + 1) * 2)}Q3 ${fine(-39 + Math.sin(t * 0.2) * 1.6)} 9 -37.500Z`} fill="#FFD23F" strokeWidth="1.1" /><circle cx="14.5" cy="-26.5" r="1.5" fill="#38C172" strokeWidth=".8" />
  </g>
);
const SailBoat: React.FC<{ x: number; y: number; k: number; tilt: number; color: string }> = ({ x, y, k, tilt, color }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)}) rotate(${fine(tilt)})`} stroke={INK} strokeWidth="2">
    <path d="M-20 -5H22Q19 4 13 5H-14Q-19 2 -20 -5Z" fill="#FFFFFF" /><path d="M-18.5 0H18" stroke={color} strokeWidth="2.2" /><path d="M1 -5V-58" strokeWidth="2.4" /><path d="M-1 -55Q-14 -30 -19 -10Q-9 -8 -1 -10Z" fill={color} /><path d="M-1 -40Q-7 -38 -10.5 -36M-1 -26Q-9 -24 -15 -22" stroke="#FFFFFF" strokeWidth="1.5" fill="none" /><path d="M4 -54Q14 -30 20 -9Q11 -8 4 -9Z" fill="#FFFFFF" />
  </g>
);
const Duck: React.FC<{ x: number; y: number; k: number; tilt: number; isMother: boolean }> = ({ x, y, k, tilt, isMother }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)}) rotate(${fine(tilt)})`} stroke={INK} strokeWidth="1.4">
    <path d="M-11 -4L-14 -9Q-6 -7 2 -8Q6 -9 5.5 -13Q5 -19 10 -19T15.500 -14Q15.500 -11 13.5 -9Q15 -1 6 1H-5Q-10 0 -11 -4Z" fill={isMother ? "#B98553" : "#FFD23F"} /><path d="M15 -15L20 -13.500L15 -12Z" fill="#F2683C" strokeWidth="1.1" /><circle cx="11.5" cy="-15" r="1.1" fill={INK} stroke="none" /><path d="M-7 -5Q-1 -8 4 -5Q1 -1.5 -5 -2.500Z" fill={isMother ? "#8A5A34" : "#F2B632"} strokeWidth="1.1" />
    <path d="M-15 2.500Q-10 .5 -5 2.500T5 2.500T16 2" stroke="#FFFFFF" strokeWidth="1.6" fill="none" />
  </g>
);
/** Blue mountains, wooded shore, a village with an onion tower. */
const Shore: React.FC<{ page: Page; y: number; k: number; shift: number }> = ({ page, y, k, shift }) => {
  const { left, right } = page;
  const ridge = (high: number, seed: number, move: number) => `M${range(31).map((i) => { const x = mix(left - 10, right + 10, i / 30); const w = (x + move) / k; return `${fine(x)} ${fine(y - k * high * (0.55 + 0.3 * Math.abs(Math.sin(w * 0.021 + seed)) + 0.22 * Math.abs(Math.sin(w * 0.047 + seed * 2)) + 0.05 * Math.sin(w * 0.2)))}`; }).join("L")}L${fine(right + 10)} ${fine(y + 2)}L${fine(left - 10)} ${fine(y + 2)}Z`;
  const village = mix(left, right, 0.36) - shift + 30 * k;
  return (
    <g>
      <path d={ridge(40, 1.2, shift * 0.45)} fill="#A9C1EC" stroke="#7E9FD8" strokeWidth="1.3" /><path d={ridge(27, 3.1, shift * 0.7)} fill="#86AADF" stroke="#5F86C6" strokeWidth="1.2" />
      <path d={`M${range(61).map((i) => { const x = mix(left - 10, right + 10, i / 60); const w = (x + shift) / k; return `${fine(x)} ${fine(y - k * (7 + 3 * Math.sin(w * 0.04) + 2.5 * Math.abs(Math.sin(w * 0.33)) + 2 * Math.abs(Math.sin(w * 0.21))))}`; }).join("L")}L${fine(right + 10)} ${fine(y + 2)}L${fine(left - 10)} ${fine(y + 2)}Z`} fill="#4E9B63" stroke={INK} strokeWidth="1.3" />
      <g transform={`translate(${fine(village)} ${fine(y + 1)}) scale(${(k * 0.8).toFixed(3)})`} stroke={INK} strokeWidth="1.5">
        <path d="M-4 0V-30H8V0Z" fill="#FFF6E6" /><path d="M-5 -30Q-7 -37 0 -40Q2 -42 2 -47Q2 -42 4 -40Q11 -37 9 -30Z" fill="#3F8F78" /><path d="M2 -47V-52" strokeWidth="1.2" /><circle cx="2" cy="-23" r="3" fill="#FFFFFF" strokeWidth="1" />
        {[[-44, 18, 11, "#FFFFFF"], [-23, 16, 14, "#F6D9A8"], [11, 20, 12, "#FFEFCB"], [35, 15, 10, "#FFFFFF"], [54, 17, 13, "#F6D9A8"]].map(([hx, wide, high, wall]) => { const [a, w, h] = [Number(hx), Number(wide), Number(high)]; return <g key={a}><path d={`M${a} 0V${-h}H${a + w}V0Z`} fill={String(wall)} /><path d={`M${a - 2.5} ${-h}L${a + w / 2} ${-h - 9}L${a + w + 2.5} ${-h}Z`} fill="#D8553F" /><path d={`M${a + 3} ${-h + 3}h3v3.500h-3ZM${a + w - 6} ${-h + 3}h3v3.500h-3Z`} fill="#5B7FB5" strokeWidth=".8" /></g>; })}
      </g>
    </g>
  );
};
const GLINTS = range(90);

/** A motor boat runs over a lake below the words; its waves fill the water, its line goes up beside the words to the parasail that carries the object. */
const BoatWake: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot, wordsRight, wordsTop } = page;
  const k = isShort ? 1 : 0.62;
  const sky = near + (isShort ? 44 : 24);
  const line = sky + (isShort ? 76 : 36);
  const boat = boatAt(t);
  const lake: Lake = { sky, line, boatX: isShort ? right - 80 : wordsRight + 14, middle: isShort ? (left + right) / 2 : wordsRight - 90, tilt: isShort ? 0.56 : 0.3 };
  const power = Math.min(1, boat.speed / SPEED);
  const come = soft(t, -6, 40);
  /** From the water to the page; along the boat's course lengths are drawn at the size of the boat. */
  const spot = (x: number, z: number) => onPage(lake, x * k, z * k);
  const path = (points: { x: number; z: number }[]) => points.map((p) => { const q = spot(p.x, p.z); return `${fine(q.x)} ${fine(q.y)}`; }).join("L");
  const curve = (lines: { x: number; z: number }[][]) => lines.map((points) => `M${path(points)}`).join("");
  const here = spot(0, 0);
  const place = onPage(lake, 0, boat.z * k * 0.6);
  const count = isLite ? 5 : isShort ? 7 : 9;
  const strong = soft(power, 0.24, 0.8);
  // the boat keeps its place on the page, so its waves are moved with it
  const lift = place.y - here.y;
  const crests = strong > 0 ? range(count).map((i) => { const n = i + 1; return { n, wide: 1.7 / (1 + i * 0.09), near: curve(crestAt(t, n, -1.3, -0.5, 16)), far: curve(crestAt(t, n, 0.5, 1.3, 16)), cross: curve(crestAt(t, n, -0.62, 0.62, 18)) }; }) : [];
  const foam = path(foamAt(t, 46, 1.3));
  const core = path(foamAt(t, 34, 0.7));
  const drops = dropsAt(t);
  const rise = -7 * soft(power, 0.15, 0.7) * (1 - 0.6 * soft(power, 0.5, 1)) - 2.5 * power + Math.sin(t * 0.1) * 0.8 * power; // the bow comes up, then the boat planes
  const hop = Math.sin(t * 0.1 + 0.8) * 1.2 * power;
  /** A thing that floats at a fixed place on the lake; it comes round again far behind the edge of the page. */
  const float = (x: number, z: number, every: number) => { const wide = every; const rel = ((((x - boat.x) % wide) + wide) % wide) - wide * 0.62; const p = spot(rel, z); return { ...p, rock: rockAt(t, rel, z - boat.z) }; };
  const swims = [float(2050, 118, 1100), float(2560, 170, 1250), float(1700, 84, 1350)];
  const buoys = [float(1950, 52, 760), float(2190, -46, 760)];
  const family = range(4).map((i) => float(2085 - i * (i ? 17 : 0) - (i ? 9 : 0), (isShort ? -36 : -30) - (i % 2) * 4, 1500));
  const glints = GLINTS.filter((i) => !isLite || i % 2).map((i) => { const z = mix(-104, 420, pick(i, "bgz") ** 1.8); const p = float(pick(i, "bgx") * 1800, z, 900 * (1 + Math.max(0, z) / 150)); return { ...p, index: i, wide: mix(5, 15, pick(i, "bgw")) * p.size * k }; }).filter((g) => g.x > left - 45 && g.x < right + 45 && g.y < foot + 5);
  const mast = { x: place.x + (-20 * Math.cos((rise * Math.PI) / 180) + 40 * Math.sin((rise * Math.PI) / 180)) * k * place.size, y: place.y + hop - 40 * k * place.size };
  const open = openAt(t);
  const slack = 1 - Math.min(1, open);
  const hook = { x: 188, y: 187.5 };
  const bend = { x: isShort ? Math.min(right - 12, Math.max(wordsRight + 12, 250)) : wordsRight + 34, y: wordsTop + (isShort ? 22 : 8) };
  const rope = `M${hook.x} ${hook.y}C${fine(mix(hook.x, bend.x, 0.6))} ${fine(hook.y + 3 + slack * 8)} ${fine(bend.x)} ${fine(bend.y - 26)} ${fine(bend.x)} ${fine(bend.y + 14)}S${fine(mix(bend.x, mast.x, 0.45) + slack * 10)} ${fine(mix(bend.y, mast.y, 0.8) + slack * 26)} ${fine(mast.x)} ${fine(mast.y)}`;
  const taut = soft(t, 18, 62);
  const gulls = range(isShort ? 3 : 5).map((i) => { const a = t * (0.022 + i * 0.004) + i * 2.1; return { x: mix(left + 50, right - 120, i / (isShort ? 2 : 4)) + Math.cos(a) * 26 * k, y: near + (isShort ? 9 : 5) + Math.sin(a * 2) * 5 * k, wing: Math.sin(t * 0.21 + i * 2) * mix(0.15, 1, soft(Math.sin(t * 0.04 + i), -0.7, 0.2)), k: k * mix(0.8, 1.15, pick(i, "bgk")) }; });
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={sky} y2={foot}><stop offset="0" stopColor="#9FD0F5" /><stop offset="0.3" stopColor="#4FA0EA" /><stop offset="1" stopColor="#1B5FC2" /></linearGradient>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near - 12} y2={sky}><stop offset="0" stopColor="#D5E7FF" stopOpacity="0" /><stop offset="0.6" stopColor="#CFE4FF" stopOpacity="0.85" /><stop offset="1" stopColor="#FFEAD0" /></linearGradient>
        <clipPath id={`${id}c`}><rect x={left - 5} y={sky} width={right - left + 10} height={foot - sky + 10} /></clipPath>
      </defs>
      <g transform={page.place}>
        <rect x={left - 5} y={near - 12} width={right - left + 10} height={sky - near + 14} fill={`url(#${id}s)`} opacity={come} transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`} />
        <g transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`}>
          <Shore page={page} y={sky} k={k} shift={(boat.x - 1900) * 0.055 * k} />
          {[INK, "#FFFFFF"].map((color, i) => <path key={color} d={gulls.map((g) => `M${fine(g.x - 8 * g.k)} ${fine(g.y - 1 - g.wing * 4 * g.k)}Q${fine(g.x - 4 * g.k)} ${fine(g.y - 4.5 * g.k - g.wing * 2)} ${fine(g.x)} ${fine(g.y)}Q${fine(g.x + 4 * g.k)} ${fine(g.y - 4.5 * g.k - g.wing * 2)} ${fine(g.x + 8 * g.k)} ${fine(g.y - 1 - g.wing * 4 * g.k)}`).join("")} fill="none" stroke={color} strokeWidth={fine((i ? 1.7 : 4) * k)} />)}
          <rect x={left - 5} y={sky} width={right - left + 10} height={foot - sky + 10} fill={`url(#${id}w)`} /><path d={`M${fine(left - 5)} ${fine(sky)}H${fine(right + 5)}`} stroke={INK} strokeWidth="1.5" />
          <g clipPath={`url(#${id}c)`}>
            {/* the hills lie on the water, broken into strips */}
            <path d={range(11).map((i) => { const y = sky + (1.8 + i * 1.9) * k; const w = mix(46, 10, i / 10) * k; return range(isShort ? 6 : 12).map((q) => { const x = mix(left, right, (q + 0.5) / (isShort ? 6 : 12)) + 14 * Math.sin(q * 2.3 + i * 0.4) * k + Math.sin(t * 0.06 + i * 1.7 + q) * 3 * k; return `M${fine(x - w / 2)} ${fine(y)}h${fine(w)}`; }).join(""); }).join("")} stroke="#5B93CF" strokeWidth={fine(1.2 * k)} opacity="0.6" />
            <path d={glints.filter((g) => g.index % 3 > 0).map((g) => `M${fine(g.x - g.wide)} ${fine(g.y)}q${fine(g.wide * 0.5)} ${fine(-1.9 * g.size * k)} ${fine(g.wide)} 0t${fine(g.wide)} 0`).join("")} fill="none" stroke="#1C56AE" strokeWidth={fine(1.6 * k)} opacity="0.65" />
            <path d={glints.filter((g) => g.index % 3 === 0).map((g) => `M${fine(g.x - g.wide * 0.6)} ${fine(g.y)}h${fine(g.wide * 1.2)}`).join("")} stroke="#D9F0FF" strokeWidth={fine(1.5 * k)} />
            {swims.map((s, i) => s.x > left - 60 && s.x < right + 60 && <React.Fragment key={i}><path d={range(4).map((q) => `M${fine(s.x - (11 - q * 2) * s.size * k + Math.sin(t * 0.09 + q * 2) * 2)} ${fine(s.y + (5 + q * 4.5) * s.size * k)}h${fine((22 - q * 4) * s.size * k)}`).join("")} stroke="#E4F3FF" strokeWidth="1.3" opacity="0.8" /><SailBoat x={s.x} y={s.y - s.rock * 2.5 * s.size} k={s.size * 1.15 * k} tilt={-5 + s.rock * 7} color={["#DD1F26", "#FFC53D", "#2FA36B"][i]} /></React.Fragment>)}
            {/* waves of the boat: each crest dark behind, light on its face */}
            <g transform={`translate(0 ${fine(lift)})`} fill="none" opacity={strong.toFixed(3)}>
              {crests.map((c) => <path key={`d${c.n}`} d={c.near + c.far} stroke="#134795" strokeWidth={fine(4.6 * c.wide * k)} transform={`translate(${fine(-2.4 * k)} ${fine(1.3 * k)})`} opacity={(0.8 - c.n * 0.03).toFixed(2)} />)}
              <path d={crests.map((c) => c.cross).join("")} stroke="#1B55AB" strokeWidth={fine(4.4 * k)} transform={`translate(${fine(-2.8 * k)} ${fine(0.6 * k)})`} opacity="0.7" /><path d={crests.map((c) => c.cross).join("")} stroke="#B5E0FF" strokeWidth={fine(2.2 * k)} />
              {crests.map((c) => <path key={`l${c.n}`} d={c.near + c.far} stroke={c.n < 4 ? "#F2FAFF" : "#BFE4FF"} strokeWidth={fine(2.4 * c.wide * k)} />)}
              <path d={`M${foam}Z`} fill="#CDEBFF" stroke="#2C6CC4" strokeWidth="1.2" opacity="0.95" /><path d={`M${core}Z`} fill="#FFFFFF" />
              <path d={range(20).map((i) => { const at = ((i * 23 + boat.x) % 460) + 30; const p = spot(-at, boatAt(t - at / Math.max(1, boat.speed)).z - boat.z + mix(-7, 7, pick(i, "bfz"))); const grown = p.size * k * Math.max(0.01, soft(at, 30, 90) * (1 - soft(at, 380, 490))); return ellipse(p.x, p.y, mix(1.5, 4, pick(i, "bfr")) * grown, mix(0.6, 1.5, pick(i, "bfr")) * grown); }).join("")} fill="#6DB4F2" opacity={ramp(power, 0.5, 0.9).toFixed(2)} />
            </g>
            {buoys.map((b, i) => b.x > left - 30 && b.x < right + 30 && <g key={i} transform={`translate(${fine(b.x)} ${fine(b.y - b.rock * 4 * b.size)}) scale(${(b.size * k).toFixed(3)}) rotate(${fine(b.rock * 16)})`} stroke={INK} strokeWidth="1.5"><ellipse cx="0" cy="2" rx="13" ry="3" fill="#BFE4FF" stroke="none" /><path d="M-8 1L-5 -9H5L8 1Q0 5 -8 1Z" fill={i ? "#2FA36B" : "#DD1F26"} /><path d="M-3 -9L-2 -23H2L3 -9Z" fill="#FFFFFF" /><path d="M-2.6 -15H2.600" stroke={i ? "#2FA36B" : "#DD1F26"} strokeWidth="3" /><path d={i ? "M-4 -24L0 -31L4 -24Z" : "M-4 -30H4V-24H-4Z"} fill={i ? "#2FA36B" : "#DD1F26"} /></g>)}
          </g>
          {/* the boat with its mirror image */}
          <path d={range(6).map((q) => `M${fine(place.x + (-34 + q * 4 + Math.sin(t * 0.12 + q * 1.9) * 3) * k)} ${fine(place.y + (6 + q * 3) * k)}h${fine((66 - q * 9) * k)}`).join("")} stroke="#0F3F8C" strokeWidth={fine(2.2 * k)} opacity="0.55" />
          <g transform={`translate(${fine(place.x)} ${fine(place.y + hop)}) scale(${(place.size * k).toFixed(3)}) rotate(${fine(rise)} -20 0)`}><MotorBoat t={t} winch={boat.x * 0.045} /></g>
          <path d={`M${fine(place.x - 40 * k)} ${fine(place.y + 4 * k)}Q${fine(place.x - 10 * k)} ${fine(place.y + (7 + 2 * Math.sin(t * 0.18)) * k)} ${fine(place.x + 14 * k)} ${fine(place.y + 3 * k)}Q${fine(place.x + 26 * k)} ${fine(place.y - 4 * power * k)} ${fine(place.x + 34 * k)} ${fine(place.y - 2 * k)}Q${fine(place.x + 26 * k)} ${fine(place.y + 8 * k)} ${fine(place.x)} ${fine(place.y + 11 * k)}T${fine(place.x - 40 * k)} ${fine(place.y + 4 * k)}Z`} fill="#FFFFFF" stroke="#2C6CC4" strokeWidth="1.2" />
          {drops.length > 0 && <path d={drops.map((d) => ellipse(place.x + d.x * k, place.y + (d.y - d.z * 0.42) * k, Math.max(0.1, d.r * k))).join("")} fill="#FFFFFF" stroke="#2C6CC4" strokeWidth=".9" />}
          {family.map((d, i) => d.x > left - 30 && d.x < right + 30 && <Duck key={i} x={d.x} y={d.y - d.rock * 5} k={d.size * k * (i ? 0.52 : 0.85)} tilt={-d.rock * 15} isMother={i === 0} />)}
        </g>
        {/* the line up to the parasail */}
        {taut > 0 && <g fill="none" strokeDasharray={`${fine(taut * 700)} 900`}><path d={rope} stroke={INK} strokeWidth="3.2" /><path d={rope} stroke="#FFC53D" strokeWidth="1.3" /></g>}
      </g>
    </Full>
  );
};
const GORES = ["#1F6FEB", "#FFFFFF", "#FFC53D", "#DD1F26", "#FFFFFF", "#DD1F26", "#FFC53D", "#FFFFFF", "#1F6FEB"];
/** The parasail behind the object: gores, seams, vents, lines; and the seat on which the object rides, in front. */
const WakeParasail: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn || t < 14) return null;
  const n = GORES.length;
  const edge = (i: number) => (i / n) * 2 - 1;
  const seam = (across: number, from = 0, to = 1) => range(9).map((q) => { const p = onCanopy(t, across, mix(from, to, q / 8)); return `${fine(p.x)} ${fine(p.y)}`; });
  const skirt = (a: number, b: number) => { const [p, q] = [onCanopy(t, a, 1), onCanopy(t, b, 1)]; return `Q${fine((p.x + q.x) / 2)} ${fine((p.y + q.y) / 2 - 7)} ${fine(q.x)} ${fine(q.y)}`; };
  const show = soft(t, 14, 44);
  const sway = 0.7 * Math.sin(t * 0.06);
  const rows = [0.62, 0.8];
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs><linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="0.25"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" /><stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="1" stopColor="#0C1C48" stopOpacity="0.42" /></linearGradient></defs>
        <g opacity={soft(t, 34, 56)}>{/* seen from when it has risen above the seat */}
          {/* inside of the far half, seen below the skirt */}
          <path d={`M${range(n + 1).map((i) => { const p = onCanopy(t, edge(i), 1); return `${fine(p.x)} ${fine(p.y - 1)}`; }).join("L")}${range(n + 1).map((i) => { const p = onCanopy(t, -edge(i) * 0.96, 0.95); return `L${fine(p.x)} ${fine(p.y - 13 * openAt(t))}`; }).join("")}Z`} fill="#27428A" stroke={INK} strokeWidth="1.5" />
          {/* lines from every seam to the ends of the seat */}
          <path d={range(n + 1).map((i) => { const p = onCanopy(t, edge(i), 1); const to = i <= n / 2 ? 14 : 186; return `M${fine(p.x)} ${fine(p.y)}Q${fine(mix(p.x, to, 0.5) + (1 - openAt(t)) * 9 * Math.sin(i * 2.4 + t * 0.12))} ${fine(mix(p.y, 184, 0.5))} ${to} ${fine(184 + sway)}`; }).join("")} fill="none" stroke={INK} strokeWidth="1.5" />
          {GORES.map((color, i) => <path key={i} d={`M${seam(edge(i)).join("L")}${skirt(edge(i), edge(i + 1))}L${seam(edge(i + 1)).reverse().join("L")}Z`} fill={color} stroke={INK} strokeWidth="1.7" />)}
          {/* vents that let the air out backwards, and the belts sewn across */}
          <path d={range(n).flatMap((i) => rows.map((d) => { const [a, b] = [edge(i) + 0.06, edge(i + 1) - 0.06]; const [p, q, r, s] = [onCanopy(t, a, d), onCanopy(t, b, d), onCanopy(t, b, d + 0.05), onCanopy(t, a, d + 0.05)]; return i % 2 ? "" : `M${fine(p.x)} ${fine(p.y)}L${fine(q.x)} ${fine(q.y)}L${fine(r.x)} ${fine(r.y)}L${fine(s.x)} ${fine(s.y)}Z`; })).join("")} fill="#1B2D5E" stroke={INK} strokeWidth=".9" />
          <path d={[0.42, 0.94].map((d) => `M${range(n * 2 + 1).map((i) => { const p = onCanopy(t, (i / (n * 2)) * 2 - 1, d); return `${fine(p.x)} ${fine(p.y)}`; }).join("L")}`).join("")} fill="none" stroke={INK} strokeWidth="1" opacity="0.55" />
          <path d={`M${seam(-1).join("L")}${range(n).map((i) => skirt(edge(i), edge(i + 1))).join("")}L${seam(1).reverse().join("L")}Z`} fill={`url(#${id}s)`} />
          <path d={range(n).map((i) => { const a = edge(i) + 0.05; return `M${range(5).map((q) => { const p = onCanopy(t, a, mix(0.25, 0.58, q / 4)); return `${fine(p.x)} ${fine(p.y)}`; }).join("L")}`; }).join("")} fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.6" />
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen * show}>
        <g transform={`translate(0 ${fine(sway)})`} stroke={INK} strokeWidth="1.7">
          <path d="M9 184H191V191.500H9Z" fill="#C98B4B" /><path d="M10 188.500H190V191H10Z" fill="#96602F" stroke="none" /><path d="M11 185.700H189" stroke="#EDBE84" strokeWidth="1.4" /><path d="M40 187.500H58M84 187H104M132 187.700H150" stroke="#96602F" strokeWidth="1.1" />
          <path d="M9 183L14 177L19 183V193H9ZM181 183L186 177L191 183V193H181Z" fill="#F2B632" /><path d="M12 188H16M184 188H188" strokeWidth="1.5" />
          <path d={`M30 191.500Q31 197 ${fine(29 + Math.sin(t * 0.14) * 2)} 202M168 191.500Q169 197 ${fine(167 + Math.sin(t * 0.14 + 1) * 2)} 202`} fill="none" stroke="#DD1F26" strokeWidth="1.8" />
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ BikeLights */
const NIGHT = { deep: "#0E1738", mid: "#1D2B63", dusk: "#6C5AA8", warm: "#F59A66" };
/** A line that shines: wide faint light, the colour, a white heart. */
const Shine: React.FC<{ d: string; color: string; wide: number }> = ({ d, color, wide }) => (
  <g fill="none"><path d={d} stroke={color} strokeWidth={fine(wide * 3.6)} opacity="0.22" /><path d={d} stroke={color} strokeWidth={fine(wide * 1.5)} /><path d={d} stroke="#FFFFFF" strokeWidth={fine(wide * 0.5)} opacity="0.9" /></g>
);
/** A town bicycle on its stand: basket with bread and flowers, lamps, chain guard. */
const TownBike: React.FC<{ x: number; y: number; k: number; t: number; lit: number }> = ({ x, y, k, t, lit }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke="#070C20" strokeWidth="1.5">
    <path d={ellipse(22, 1, 44, 3.5)} fill="#070C20" stroke="none" opacity="0.5" />
    {lit > 0 && [[132, -26, -2], [112, -29.3, -10.6], [92, -32.7, -19.2]].map(([x, top, low]) => <path key={x} d={`M60 -38L${x} ${top}Q${x + 6} ${(top + low) / 2} ${x} ${low}L60 -33Z`} fill="#FFE27A" stroke="none" opacity={(lit * 0.15).toFixed(3)} />)}
    {[0, 46].map((wx) => <g key={wx} transform={`translate(${wx} -15)`} fill="none"><circle r="14" strokeWidth="4.6" /><circle r="14" stroke="#A9B8DC" strokeWidth="1.3" /><path d={spokes(12.8, 14, 0.2)} stroke="#8494C2" strokeWidth=".7" /><circle r="2.4" fill="#C9D5EA" /><path d="M7.500 -8.500L10 -6" stroke="#FF9A1F" strokeWidth="2.6" /></g>)}
    <path d="M-17 -17A17.500 17.5 0 0 1 11 -29M32.500 -27A17.500 17.5 0 0 1 63.5 -17" fill="none" strokeWidth="3.6" /><path d="M-17 -17A17.500 17.5 0 0 1 11 -29M32.500 -27A17.500 17.5 0 0 1 63.5 -17" fill="none" stroke="#3FB59A" strokeWidth="1.7" />
    <path d="M0 -15L10 -38M0 -15H19L10 -38M19 -15L38 -33L10 -30M38 -40L46 -15M14 -27L38 -36" fill="none" strokeWidth="4.6" /><path d="M0 -15L10 -38M0 -15H19L10 -38M19 -15L38 -33L10 -30M38 -40L46 -15M14 -27L38 -36" fill="none" stroke="#3FB59A" strokeWidth="2.3" />
    <path d="M0 -18H19Q23 -15 19 -11.500H0Z" fill="#F4F7FD" strokeWidth="1.2" /><circle cx="19" cy="-15" r="4.8" fill="#C9D5EA" strokeWidth="1.2" /><path d="M19 -15L23 -7M20.500 -6.500H26" strokeWidth="2.2" /><path d="M10 -9L4 1" strokeWidth="2.2" />
    <path d="M10 -38L9 -43M2 -45Q10 -48 17 -43.500Q10 -42 4 -41.500Q1 -42 2 -45Z" fill="#8A5A34" strokeWidth="1.7" /><path d="M38 -40L36.500 -49Q34 -52 28 -50" fill="none" strokeWidth="3.4" /><path d="M38 -40L36.500 -49Q34 -52 28 -50" fill="none" stroke="#C9D5EA" strokeWidth="1.3" />
    {/* rack and rear lamp, front lamp */}
    <path d="M-14 -32H8M-10 -32L0 -15" fill="none" strokeWidth="2" /><path d="M-17.5 -34H-13.500V-29H-17.500Z" fill={blend(lit, "#96151C", "#FF4B3E")} strokeWidth="1.1" />{lit > 0 && <circle cx="-16" cy="-31.5" r="6" fill="#FF4B3E" stroke="none" opacity={(lit * 0.35).toFixed(3)} />}
    <path d="M54 -40H59.500V-33.500H54Z" fill={blend(lit, "#C9D5EA", "#FFF6C2")} strokeWidth="1.2" />
    {/* basket */}
    <path d="M45 -56L43 -69M48 -56L50 -71" stroke="#D98C3A" strokeWidth="4" /><path d={range(5).map((i) => ellipse(53.5 + (i % 3) * 3.2, -60 - (i % 2) * 4 + Math.sin(t * 0.07 + i) * 0.5, 2.3)).join("")} fill="#FF7FA6" strokeWidth=".9" /><path d="M40 -57H63L60 -42H43Z" fill="#C98B4B" /><path d="M41.500 -52.500H62M42.500 -47.500H61M47 -57L48.500 -42M52 -57V-42M57 -57L55.500 -42" stroke="#7A4A22" strokeWidth="1" />
  </g>
);
const PathLamp: React.FC<{ x: number; y: number; k: number; lit: number }> = ({ x, y, k, lit }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke="#070C20" strokeWidth="1.5">
    {lit > 0 && <><path d="M-6 -60L-30 0Q0 7 30 0L6 -60Z" fill="#FFD66B" stroke="none" opacity={(lit * 0.2).toFixed(3)} /><path d={ellipse(0, 0, 30, 5)} fill="#FFD66B" stroke="none" opacity={(lit * 0.4).toFixed(3)} /><circle cy="-66" r="15" fill="#FFE08A" stroke="none" opacity={(lit * 0.32).toFixed(3)} /></>}
    <path d="M0 1V-58" strokeWidth="3.8" /><path d="M-3.5 1H3.500L2 -8H-2Z" fill="#33437E" /><path d="M-5 -58H5L7 -72H-7Z" fill={blend(lit, "#7C8BBB", "#FFF0A8")} /><path d="M-8.5 -72H8.500L3 -78H-3Z" fill="#33437E" /><path d="M0 -58V-72" strokeWidth="1" />
  </g>
);
const TOWN = range(96).map((i) => ({ wide: mix(17, 30, pick(i, "btw")), high: mix(17, 34, pick(i, "bth")), kind: i % 17 === 7 ? "tower" : ["gable", "steps", "hip"][i % 3], shade: i % 3 }));

/** Night on a path by the river: bicycles pass with the shutter open, and only their lights stay in the picture. */
const BikeLights: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, left, right, near, foot } = page;
  const k = isShort ? 1 : 0.62;
  const come = EASE.camera(ramp(t, 0, 40)); // night falls slowly: it is the darkest scene
  const bank = near + (isShort ? 70 : 37);
  const quay = bank + (isShort ? 34 : 15);
  const track = quay + (isShort ? 50 : 24);
  const span = right - left;
  let edge = left - 8;
  const town = TOWN.map((h, i) => { const x = edge; edge += h.wide * k * (h.kind === "tower" ? 0.72 : 1); return { ...h, x, w: h.wide * k * (h.kind === "tower" ? 0.72 : 1), h: h.high * k, i }; }).filter((h) => h.x < right + 5);
  const outline = (h: (typeof town)[number]) => {
    const [a, b, c] = [h.x, h.x + h.w, bank - h.h];
    if (h.kind === "tower") return `M${fine(a)} ${fine(bank)}V${fine(c - 8 * k)}L${fine((a + b) / 2)} ${fine(c - 32 * k)}L${fine(b)} ${fine(c - 8 * k)}V${fine(bank)}Z`;
    if (h.kind === "gable") return `M${fine(a)} ${fine(bank)}V${fine(c)}L${fine((a + b) / 2)} ${fine(c - 11 * k)}L${fine(b)} ${fine(c)}V${fine(bank)}Z`;
    if (h.kind === "hip") return `M${fine(a)} ${fine(bank)}V${fine(c)}L${fine(a + h.w * 0.22)} ${fine(c - 8 * k)}H${fine(b - h.w * 0.22)}L${fine(b)} ${fine(c)}V${fine(bank)}Z`;
    const q = h.w / 5;
    return `M${fine(a)} ${fine(bank)}V${fine(c)}h${fine(q)}v${fine(-5 * k)}h${fine(q)}v${fine(-5 * k)}h${fine(q)}v${fine(5 * k)}h${fine(q)}v${fine(5 * k)}h${fine(q)}V${fine(bank)}Z`;
  };
  const panes = town.flatMap((h) => { const cols = Math.max(1, Math.floor(h.w / (6.5 * k))); return range(cols * 3).map((q) => ({ x: h.x + (h.w * ((q % cols) + 0.5)) / cols, y: bank - h.h + (4 + Math.floor(q / cols) * 7.5) * k, i: h.i * 12 + q })).filter((p) => p.y < bank - 6 * k && pick(p.i, "bpw") > 0.34); });
  const lit = panes.map((p) => ({ ...p, glow: litAt(t, p.i) })).filter((p) => p.glow > 0);
  const paneOf = (p: { x: number; y: number }) => `M${fine(p.x - 1.4 * k)} ${fine(p.y)}h${fine(2.8 * k)}v${fine(3.8 * k)}h${fine(-2.8 * k)}Z`;
  const trails = RIDES.map((ride) => trailAt(t, ride, left, right, track, k)).filter((q) => q !== null);
  const lampsX = isShort ? [left + 34, right - 34] : [left + 60, left + span * 0.31, left + span * 0.68, right - 60];
  const lampsLit = soft(t, 12, 48);
  const moon = { x: isShort ? right - 58 : right - 120, y: near + (isShort ? 25 : 14) };
  const thin = isShort ? 1 : 0.62;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}k`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={near - 5} y2={bank}><stop offset="0" stopColor="#8E86DC" stopOpacity="0" /><stop offset="0.12" stopColor="#6F69C4" stopOpacity="0.5" /><stop offset="0.3" stopColor="#2A3380" stopOpacity="0.96" /><stop offset="0.5" stopColor={NIGHT.mid} /><stop offset="0.75" stopColor={NIGHT.dusk} /><stop offset="1" stopColor={NIGHT.warm} /></linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={bank} y2={quay}><stop offset="0" stopColor="#B0688C" /><stop offset="0.4" stopColor="#3B4390" /><stop offset="1" stopColor="#16215A" /></linearGradient>
        <linearGradient id={`${id}p`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={quay} y2={foot}><stop offset="0" stopColor="#3A4780" /><stop offset="1" stopColor="#151F4C" /></linearGradient>
      </defs>
      <g transform={page.place}>
        <rect x={left - 5} y={near - 5} width={span + 10} height={bank - near + 7} fill={`url(#${id}k)`} opacity={come} transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`} />
        <g opacity={come} transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`}>
          <path d={range(isShort ? 26 : 60).map((i) => ellipse(mix(left, right, pick(i, "bsx")), mix(near + (isShort ? 17 : 9), bank - 34 * k, pick(i, "bsy")), mix(0.4, 1.1, pick(i, "bsr")) * (0.85 + 0.15 * Math.sin(t * 0.09 + i)))).join("")} fill="#E9F0FF" />
          <circle cx={moon.x} cy={moon.y} r={17 * thin} fill="#FFF0B8" opacity="0.18" /><circle cx={moon.x} cy={moon.y} r={10 * thin} fill="#FFF0B8" /><path d={`${ellipse(moon.x - 3 * thin, moon.y - 2 * thin, 2.2 * thin)}${ellipse(moon.x + 3.5 * thin, moon.y + 3 * thin, 1.7 * thin)}${ellipse(moon.x + 2 * thin, moon.y - 5 * thin, 1.1 * thin)}`} fill="#E8CF8A" />
        </g>
        <g transform={`translate(0 ${fine((1 - come) * (foot - near + 40))})`}>
          {/* the old town on the other bank, its windows, its image in the river */}
          {[0, 1, 2].map((shade) => <path key={shade} d={town.filter((h) => h.shade === shade).map(outline).join("")} fill={["#2A3874", "#223066", "#34417F"][shade]} stroke="#0B1230" strokeWidth="1.3" />)}
          {lit.length > 0 && <path d={lit.filter((p) => p.glow >= 1).map(paneOf).join("")} fill="#FFD23F" />}
          {lit.filter((p) => p.glow < 1).map((p) => <path key={p.i} d={paneOf(p)} fill="#FFD23F" opacity={p.glow.toFixed(2)} />)}
          <path d={`M${fine(left - 5)} ${fine(bank)}H${fine(right + 5)}V${fine(quay + 4)}H${fine(left - 5)}Z`} fill={`url(#${id}r)`} stroke="#0B1230" strokeWidth="1.5" />
          <path d={lit.filter((p) => p.i % 2 === 0).map((p) => range(4).map((q) => { const y = bank + (3 + q * 6.5 + (pick(p.i, "brf") * 4)) * k; const w = (2 + q * 1.5) * k * p.glow; return y > quay - 2 ? "" : `M${fine(p.x - w + Math.sin(t * 0.07 + p.i + q * 1.7) * 1.6 * k)} ${fine(y)}h${fine(w * 2)}`; }).join("")).join("")} stroke="#FFC857" strokeWidth={fine(1.5 * k)} opacity="0.75" />
          <path d={range(isShort ? 16 : 34).map((i) => { const wide = span + 30 * k; const x = left - 25 * k + ((pick(i, "bqx") * wide + t * 0.12) % wide); return `M${fine(x)} ${fine(mix(bank + 4, quay - 3, pick(i, "bqy")))}q${fine(5 * k)} ${fine(-2 * k)} ${fine(10 * k)} 0t${fine(10 * k)} 0`; }).join("")} fill="none" stroke="#7F8FDB" strokeWidth="1" opacity="0.7" />
          {/* quay wall, railing, path with its middle line */}
          <path d={`M${fine(left - 5)} ${fine(quay)}H${fine(right + 5)}V${fine(foot + 10)}H${fine(left - 5)}Z`} fill={`url(#${id}p)`} stroke="#0B1230" strokeWidth="1.5" /><path d={`M${fine(left - 5)} ${fine(quay + 2.5 * k)}H${fine(right + 5)}`} stroke="#7A89C4" strokeWidth={fine(2 * k)} />
          <path d={`M${fine(left - 5)} ${fine(quay - 13 * k)}H${fine(right + 5)}M${fine(left - 5)} ${fine(quay - 7 * k)}H${fine(right + 5)}${range(Math.ceil(span / (15 * k)) + 1).map((i) => `M${fine(left + i * 15 * k)} ${fine(quay)}V${fine(quay - 14.5 * k)}`).join("")}`} stroke="#0B1230" strokeWidth={fine(1.9 * k)} />
          <path d={`M${fine(left - 5)} ${fine(track - 17 * k)}H${fine(right + 5)}V${fine(track + 14 * k)}H${fine(left - 5)}Z`} fill="#2A3568" stroke="#0B1230" strokeWidth="1.3" /><path d={`M${fine(left - 5)} ${fine(track - 14 * k)}H${fine(right + 5)}M${fine(left - 5)} ${fine(track + 11 * k)}H${fine(right + 5)}`} stroke="#A9B6E6" strokeWidth={fine(1.3 * k)} />
          <path d={`M${fine(left)} ${fine(track - 1.5 * k)}H${fine(right + 5)}`} stroke="#A9B6E6" strokeWidth={fine(1.6 * k)} strokeDasharray={`${fine(13 * k)} ${fine(10 * k)}`} strokeLinecap="butt" />
          {lampsX.map((x) => <PathLamp key={x} x={x} y={quay + 6 * k} k={k} lit={lampsLit} />)}
          {/* wet path: the lines lie on it a second time, faint */}
          {trails.map((q, i) => <g key={i} transform={`translate(0 ${fine(2 * track + 26 * k)}) scale(1 -1)`} fill="none" opacity="0.2"><path d={q.white} stroke="#FFF3B0" strokeWidth={fine(4 * k)} /><path d={q.red} stroke="#FF4B3E" strokeWidth={fine(4 * k)} /></g>)}
          {trails.map((q, i) => (
            <g key={i}>
              {q.pedals && <g opacity="0.8"><Shine d={q.pedals} color={q.second} wide={0.7 * k} /></g>}
              <Shine d={q.front + q.rear} color={q.spoke} wide={1.05 * k} />
              <Shine d={q.red} color="#FF3B30" wide={1.8 * k} /><Shine d={q.white} color="#FFE27A" wide={2 * k} />
            </g>
          ))}
          {/* the lamps themselves, with the light they throw ahead */}
          {trails.map((q, i) => (
            <g key={i}>
              {q.lamp && <g opacity={q.lamp.shine.toFixed(3)}><path d={`M${fine(q.lamp.x)} ${fine(q.lamp.y - 2 * k)}L${fine(q.lamp.x + q.way * 74 * k)} ${fine(q.lamp.y + 12 * k)}V${fine(q.lamp.y + 33 * k)}L${fine(q.lamp.x)} ${fine(q.lamp.y + 3 * k)}Z`} fill="#FFE9A0" opacity="0.32" /><circle cx={fine(q.lamp.x)} cy={fine(q.lamp.y)} r={fine(9 * k)} fill="#FFE27A" opacity="0.4" /><path d={`M${fine(q.lamp.x - 13 * k)} ${fine(q.lamp.y)}h${fine(26 * k)}M${fine(q.lamp.x)} ${fine(q.lamp.y - 13 * k)}v${fine(26 * k)}`} stroke="#FFFFFF" strokeWidth={fine(1.2 * k)} /><circle cx={fine(q.lamp.x)} cy={fine(q.lamp.y)} r={fine(3.6 * k)} fill="#FFFFFF" /></g>}
              {q.tail && <><circle cx={fine(q.tail.x)} cy={fine(q.tail.y)} r={fine(7 * k)} fill="#FF4B3E" opacity="0.45" /><circle cx={fine(q.tail.x)} cy={fine(q.tail.y)} r={fine(3 * k)} fill="#FFD9D2" stroke="#FF3B30" strokeWidth={fine(1.2 * k)} /></>}
            </g>
          ))}
          {/* in front: grass, the bicycle that waits for tomorrow */}
          <path d={landPath(page, foot - (isShort ? 17 : 9), (x) => Math.sin(x * 0.03) * 2.2 * k)} fill="#17305A" stroke="#0B1230" strokeWidth="1.5" />
          <path d={range(isLite ? 24 : isShort ? 40 : 84).map((i) => { const [x, y] = [mix(left, right, pick(i, "bgx2")), mix(foot - (isShort ? 13 : 6), foot + 3, pick(i, "bgy2"))]; const lean = 1.2 * Math.sin(t * 0.06 + x * 0.05); return `M${fine(x - 2)} ${fine(y)}l${fine(-1 + lean)} ${fine(-6 * k)}M${fine(x)} ${fine(y)}l${fine(lean)} ${fine(-9 * k)}M${fine(x + 2)} ${fine(y)}l${fine(1.5 + lean)} ${fine(-6 * k)}`; }).join("")} fill="none" stroke="#3C6F86" strokeWidth="1.3" />
          <TownBike x={isShort ? 62 : 80} y={foot - (isShort ? 9 : 4)} k={isShort ? 1.05 : 0.64} t={t} lit={soft(t, 200, 240)} />
        </g>
      </g>
    </Full>
  );
};
const arcOf = (r: number, from: number, to: number) => `M${fine(RIM.x + Math.cos(from) * r)} ${fine(RIM.y + Math.sin(from) * r)}A${fine(r)} ${fine(r)} 0 0 1 ${fine(RIM.x + Math.cos(to) * r)} ${fine(RIM.y + Math.sin(to) * r)}`;
/** The town in the spokes as arcs, one bundle for every column: a column has one brightness. */
const COLUMN_ARCS = range(COLUMNS).map((column) => {
  const step = (2 * Math.PI) / COLUMNS;
  const arc = (cell: Cell) => arcOf(ROWS.from - cell.row * ROWS.step, (cell.column + 0.09) * step, (cell.column + 0.91) * step);
  return GLOWS.map((color, glow) => ({ color, d: PICTURE.filter((cell) => cell.column === column && cell.glow === glow).map(arc).join("") })).filter((arcs) => arcs.d);
});
/** A wheel behind the object; strips of lamps in its spokes paint a small town that stands still when it turns fast enough. */
const LightWheel: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { angle, speed } = wheelAt(t);
  const come = soft(t, -6, 40);
  const night = soft(t, 14, 58);
  const on = 30;
  const memory = memoryAt(t, on);
  const blur = ramp(speed, 0.035, 0.13);
  const ring = range(40).map((i) => { const a = angle + (i / 40) * 6.283; return `M${fine(RIM.x + Math.cos(a) * 109.5)} ${fine(RIM.y + Math.sin(a) * 109.5)}L${fine(RIM.x + Math.cos(a + 0.03) * 112.8)} ${fine(RIM.y + Math.sin(a + 0.03) * 112.8)}`; }).join("");
  const wires = range(28).map((i) => { const a = angle + (i / 28) * 6.283; const b = a + (i % 2 ? 1 : -1) * 1.15; return `M${fine(RIM.x + Math.cos(b) * 9)} ${fine(RIM.y + Math.sin(b) * 9)}L${fine(RIM.x + Math.cos(a) * 105)} ${fine(RIM.y + Math.sin(a) * 105)}`; }).join("");
  const valve = angle + 0.4;
  const power = soft(t, on - 4, on + 26);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g transform={`translate(${RIM.x} ${RIM.y}) scale(${come.toFixed(3)}) translate(${-RIM.x} ${-RIM.y})`}>
        <circle cx={RIM.x} cy={RIM.y} r="106" fill={NIGHT.deep} opacity={(0.97 * night).toFixed(3)} />
        <circle cx={RIM.x} cy={RIM.y} r="62" fill={NIGHT.mid} opacity={(0.55 * night).toFixed(3)} /><circle cx={RIM.x} cy={RIM.y} r="84" fill={NIGHT.mid} opacity={(0.4 * night).toFixed(3)} />
        <path d={wires} stroke={blend(night, "#46587F", "#7686BC")} strokeWidth="1" opacity={mix(1, 0.24, blur).toFixed(2)} />
        {/* the picture */}
        {COLUMN_ARCS.map((arcs, column) => memory[column] > 0.02 && <g key={column} fill="none" strokeWidth="4.2" strokeLinecap="butt" opacity={Math.min(1, memory[column] * 1.25).toFixed(3)}>{arcs.map((a) => <path key={a.color} d={a.d} stroke={a.color} />)}</g>)}
        {/* the strips of lamps */}
        {range(ARMS).map((i) => { const a = angle + (i / ARMS) * 6.283; const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (r: number) => `${fine(RIM.x + c * r)} ${fine(RIM.y + s * r)}`; return <g key={i}><path d={`M${at(16)}L${at(105)}`} stroke="#070C20" strokeWidth="5.2" /><path d={`M${at(18)}L${at(104)}`} stroke="#3A4780" strokeWidth="2.4" />{power > 0 && <path d={range(ROWS.count).map((q) => { const r = ROWS.from - q * ROWS.step; return ellipse(RIM.x + c * r, RIM.y + s * r, 1.7); }).join("")} fill="#FFFFFF" opacity={(power * 0.95).toFixed(2)} />}</g>; })}
        {/* rim with its valve, tyre with the white ring that shines in the light of cars, tread */}
        <circle cx={RIM.x} cy={RIM.y} r="106" fill="none" stroke={INK} strokeWidth="4.8" /><circle cx={RIM.x} cy={RIM.y} r="106" fill="none" stroke="#C9D5EA" strokeWidth="2" />
        <path d={`M${fine(RIM.x + Math.cos(valve) * 104)} ${fine(RIM.y + Math.sin(valve) * 104)}L${fine(RIM.x + Math.cos(valve) * 97)} ${fine(RIM.y + Math.sin(valve) * 97)}`} stroke="#F2B632" strokeWidth="2.6" />
        <circle cx={RIM.x} cy={RIM.y} r="110.5" fill="none" stroke={INK} strokeWidth="6.6" /><circle cx={RIM.x} cy={RIM.y} r="110" fill="none" stroke="#33416F" strokeWidth="4" /><path d={ring} stroke="#7686BC" strokeWidth="1.3" opacity={mix(1, 0.16, blur).toFixed(2)} />
        <path d={arcOf(110.5, 3.5, 5)} fill="none" stroke="#AAB8E4" strokeWidth="1.5" />
        <circle cx={RIM.x} cy={RIM.y} r="11" fill="#C9D5EA" stroke={INK} strokeWidth="1.7" /><circle cx={RIM.x} cy={RIM.y} r="4" fill={INK} />
      </g>
    </OnObject>
  );
};

/** Effects of pack 13: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack13 = {
  scene: { tireTracks: TireTracks, trainSmoke: TrainSmoke, contrailLoop: ContrailLoop, boatWake: BoatWake, bikeLights: BikeLights },
  object: { tireTracks: [TireDrift, 6], boatWake: [WakeParasail, 6], bikeLights: [LightWheel, 6] },
} satisfies Pack;
