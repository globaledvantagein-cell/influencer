import React, { useId, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { buildHouses, type Tone } from "./pack23City";
import { Ink, Lines, SHOPS, Word } from "./pack23Shops";
import { between01, box, ellipse, fine, pageOf, poly, type Spot } from "./pack23Stage";
import { rollOn, soft, wave } from "./softMotion";

/**
 * hiringStreet: a tracking shot along a German shopping street in six planes: far roofs, a second row of houses, five places of work,
 * things on the pavement, the road, leaves close to the camera. In front of each shop a sign turns from "WIR STELLEN EIN" to "WE'RE HIRING".
 */
const PACE = 4.9; // units of the page per tick on the plane of the shops
const camAt = (t: number) => PACE * rollOn(t, 26);
const [PITCH, WIDE] = [566, 470]; // from shop to shop, width of a shop
const EYE = -150; // height of the horizon above the pavement

/** An enamel sign on its arm that turns round its upright axis from German (0) to English (1) and on. */
const TurningSign: React.FC<{ turned: number; t: number }> = ({ turned, t }) => {
  const a = turned * Math.PI + Math.sin(t / 34) * 0.07;
  const isBack = Math.cos(a) < 0;
  const k = Math.max(0.03, Math.abs(Math.cos(a)));
  const rim = Math.sin(a) * 11;
  return (
    <g>
      <Lines d="M-104 -62H104M0 -62V-78" w={6} /><Ink d={ellipse(0, -80, 6)} fill="#FFC53D" w={3} /><Lines d={`M${fine(-70 * k)} -62v10M${fine(70 * k)} -62v10`} w={4} />
      <Ink d={box(-94 * k + Math.min(0, rim), -52, 188 * k + Math.abs(rim), 104)} fill="#26324E" />
      <g transform={`scale(${k.toFixed(4)} 1)`}>
        <Ink d="M-94 -44Q-94 -52 -86 -52H86Q94 -52 94 -44V44Q94 52 86 52H-86Q-94 52 -94 44Z" fill={isBack ? "#1F6FEB" : "#FFCE1F"} w={5} /><Lines d="M-85 -40Q-85 -44 -81 -44H81Q85 -44 85 -40V40Q85 44 81 44H-81Q-85 44 -85 40Z" color={isBack ? "#fff" : INK} w={2.6} />
        <Word x={0} y={-5} size={isBack ? 41 : 34} color={isBack ? "#fff" : INK} spacing={isBack ? 1 : 0}>{isBack ? "WE'RE" : "WIR STELLEN"}</Word><Word x={0} y={33} size={isBack ? 41 : 40} color={isBack ? "#FFE08A" : INK} spacing={1}>{isBack ? "HIRING" : "EIN"}</Word>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ the other planes */
export const HOUSE_LONG = 1350;
export const HAZE: Partial<Record<Tone, string>> = { wall0: "#EFE3F0", wall1: "#E8D3DF", wall2: "#D9DFF4", wall3: "#EED3D8", roof0: "#D9A4AE", roof1: "#C394B0", trim: "#F8F4FB", green: "#A9CDBB", stone: "#D2C8DE", timber: "#A991B4" };
export const useBackRow = () => useMemo(() => {
  const row = buildHouses(HOUSE_LONG, 300, 21);
  return { ink: row.ink.join(""), tones: (Object.keys(HAZE) as Tone[]).map((tone) => ({ tone, d: row.fills.get(tone)?.join("") ?? "" })), beams: row.timber.join(""), panes: row.panes.map(({ x, y, w, h }) => box(x, y, w, h)).join("") };
}, []);
const FAR = "M0 0V-190q60 -26 130 -8t150 -14t170 10t190 -16t260 28V0ZM96 -180V-330l18 -52l18 52v150ZM142 -180V-330l18 -52l18 52v150ZM520 -180l8 -140h-12a20 18 0 1 1 28 0h-12l8 140ZM526 -350l4 -60l4 60ZM700 -190v-70h20v-24h70v24h20v80Z";

export const Tree: React.FC<{ x: number; t: number; seed: number }> = ({ x, t, seed }) => {
  const lean = Math.sin(t / 38 + seed) * 3;
  const crown = (dx: number, dy: number, r: number) => ellipse(x + dx + lean * (-dy / 190), dy, r);
  const all = crown(-34, -128, 34) + crown(32, -124, 36) + crown(0, -168, 42) + crown(-4, -122, 38);
  return <><Ink d={`M${x - 8} 0L${x - 5} -96H${x + 5}L${x + 8} 0Z`} fill="#8A5A2B" /><Ink d={all} fill="#2FA866" w={8} /><path d={all} fill="#2FA866" /><path d={crown(36, -112, 22) + crown(4, -100, 20) + crown(-32, -108, 18)} fill="#23864F" /><path d={crown(-14, -184, 12) + crown(-44, -140, 10) + crown(22, -148, 9)} fill="#74D39B" /><Ink d={`M${x - 26} 2Q${x} -8 ${x + 26} 2Z`} fill="#7A4A26" w={3} /></>;
};
export const Lamp: React.FC<{ x: number }> = ({ x }) => <><Ink d={`M${x - 8} 0L${x - 4} -20V-192H${x + 4}V-20L${x + 8} 0Z`} fill="#2C3A57" /><Lines d={`M${x - 24} -186H${x + 24}`} w={6} /><Ink d={[-24, 24].map((s) => `M${x + s - 9} -196L${x + s - 13} -226H${x + s + 13}L${x + s + 9} -196ZM${x + s - 16} -226L${x + s} -240L${x + s + 16} -226Z`).join("")} fill="#FFE9A8" w={3.4} /></>;
const Postbox: React.FC<{ x: number }> = ({ x }) => <><Ink d={box(x - 4, -44, 8, 44)} fill="#58627C" /><Ink d={`M${x - 27} -44V-104Q${x - 27} -116 ${x - 15} -116H${x + 15}Q${x + 27} -116 ${x + 27} -104V-44Z`} fill="#FFCE1F" /><Lines d={`M${x - 18} -98H${x + 18}`} w={6} /><Ink d={box(x - 15, -82, 30, 20)} fill="#fff" w={2.4} /><Lines d={`M${x - 10} -76h20M${x - 10} -70h12`} w={2} /></>;
const Stop: React.FC<{ x: number }> = ({ x }) => <><Ink d={box(x - 4, -204, 8, 204)} fill="#9AA3B2" w={3.4} /><Ink d={ellipse(x, -210, 27)} fill="#FFCE1F" /><path d={ellipse(x, -210, 21)} fill="#17804A" /><Word x={x + 1.5} y={-197} size={36} color="#FFCE1F">H</Word><Ink d={box(x - 20, -150, 40, 54)} fill="#fff" w={3} /><Lines d={`M${x - 13} -138h26M${x - 13} -128h26M${x - 13} -118h18M${x - 13} -108h22`} color="#58627C" w={2} /></>;
const Bench: React.FC<{ x: number }> = ({ x }) => <><Lines d={`M${x - 46} 0V-40M${x + 46} 0V-40M${x - 46} -40L${x - 50} -72M${x + 46} -40L${x + 50} -72`} w={6} /><Ink d={box(x - 60, -42, 120, 9) + box(x - 62, -58, 124, 8) + box(x - 63, -73, 126, 8)} fill="#D9903F" w={3} /></>;
const Bike: React.FC<{ x: number }> = ({ x }) => {
  const frame = `M${x - 32} -24L${x - 14} -58H${x + 24}L${x} -24ZM${x + 24} -58L${x + 36} -24M${x - 14} -58L${x} -24M${x + 24} -58L${x + 20} -74`;
  const spokes = [-32, 36].map((c) => range(5).map((i) => { const a = (i * Math.PI) / 5; return `M${fine(x + c - Math.cos(a) * 21)} ${fine(-24 - Math.sin(a) * 21)}L${fine(x + c + Math.cos(a) * 21)} ${fine(-24 + Math.sin(a) * 21)}`; }).join("")).join("");
  return <><Lines d={spokes} color="#6B7690" w={1.2} /><Lines d={ellipse(x - 32, -24, 23) + ellipse(x + 36, -24, 23)} w={4} /><Lines d={frame} w={8} /><Lines d={frame} color="#1F6FEB" w={3.6} /><Lines d={`M${x - 30} -70q12 -5 22 0M${x - 18} -68v10M${x + 12} -76q10 -4 20 2`} w={6} /></>;
};
/** Leaves, flowers and bollards close to the camera. */
const Near: React.FC<{ t: number }> = ({ t }) => {
  const leaf = (i: number, dx: number, dy: number, rx: number, ry: number) => ellipse(i * 34 + dx, dy - 26 * Math.sin((i / 8) * Math.PI) + Math.sin(t / 30 + i) * 2, rx, ry);
  return <><path d={range(9).map((i) => leaf(i, 0, 14, 34, 30)).join("")} fill="#1D5E46" /><path d={range(9).map((i) => leaf(i, -8, 2, 15, 12)).join("")} fill="#2F8A63" /><path d={range(6).map((i) => ellipse(30 + i * 42, -10 - 16 * Math.sin((i / 5) * Math.PI) + between01(i, "fl", -8, 8), 7)).join("")} fill="#FFC53D" /><path d={[720, 1010].map((px) => `M${px - 17} 30V-44Q${px} -66 ${px + 17} -44V30Z`).join("")} fill="#26324E" /><path d={[720, 1010].map((px) => box(px - 17, -34, 34, 9)).join("")} fill="#F4F0EA" /></>;
};
/** A plane that repeats every `long`: only what is on the page. */
const placesOf = (long: number, shift: number, w: number, margin: number) => { const first = Math.floor((shift - margin) / long); return range(Math.ceil((w + 2 * margin) / long) + 1).map((i) => ({ n: first + i, x: (first + i) * long - shift })).filter(({ x }) => x < w + margin); };

export const HiringStreet: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = `hs${useId().replace(/\W/g, "")}`;
  const { t, W, H, u, isOn, seen } = useFx(fx, 24);
  const row = useBackRow();
  if (!isOn) return null;
  const { w, h, isShort, text, object } = pageOf(zone, W, H, u);
  const come = soft(t, 0, 26);
  // on a Short the street lies below the words, on 16:9 the object stands on its pavement
  const street = isShort ? h - 118 : object.y + object.size * 0.955;
  const k = isShort ? Math.min(1.12, (street - text.bottom - 26) / 424) : Math.min(1, (street - 116) / 424);
  const [wide, cam, start] = [w / k, camAt(t), isShort ? 40 : 60];
  const mid = wide / 2;
  const kerb = isShort ? 26 : Math.max(10, Math.min(30, (text.top - street) / k - 8));
  // what lies further back moves towards the middle of the picture
  const back = (x: number, y: number, q: number): Spot => [mid + (x - mid) * q, EYE + (y - EYE) * q];
  const shops = placesOf(PITCH, cam - start, wide, 120 + WIDE).map(({ n, x }) => ({ n, x, ...SHOPS[((n % 5) + 5) % 5] }));
  /** The sign of a shop turns when it has come a quarter of the page; the first ones turn one after the other. */
  const turnsAt = (n: number) => Math.max((n * PITCH + 385 + start - wide * 0.76) / PACE + 26, 40 + Math.max(0, n) * 30);
  const hero = `${((object.x + object.size / 2) * u).toFixed(0)}px ${((object.y + object.size * 0.52) * u).toFixed(0)}px`;
  const haze = isShort ? undefined : `radial-gradient(ellipse ${(object.size * 0.98 * u).toFixed(0)}px ${(object.size * 0.86 * u).toFixed(0)}px at ${hero}, rgba(0,0,0,0.1) 46%, #000 100%)`;
  const wrap = (v: number, long: number) => ((v % long) + long) % long;
  return (
    <AbsoluteFill style={{ opacity: seen * come, pointerEvents: "none" }}>
      <AbsoluteFill style={{ maskImage: haze, WebkitMaskImage: haze }}>
        <Full>
          <defs><linearGradient id={`${id}sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-424" y2="0"><stop offset="0" stopColor="#CFE6FB" stopOpacity="0" /><stop offset="0.35" stopColor="#CFE6FB" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE9C9" /></linearGradient></defs>
          <g transform={`scale(${(u * k).toFixed(4)}) translate(0 ${fine(street / k)})`}>
            <path d={box(-20, -424, wide + 40, 426)} fill={`url(#${id}sky)`} />
            {placesOf(900, cam * 0.14, wide, 60).map(({ n, x }) => <path key={n} transform={`translate(${fine(x)} 0)`} d={FAR} fill="#D3CBEE" />)}
            {placesOf(HOUSE_LONG, cam * 0.42, wide, 60).map(({ n, x }) => (
              <g key={n} transform={`translate(${fine(x)} -22)`}><path d={row.ink} fill="none" stroke="#9C8FBE" strokeWidth="3.4" />{row.tones.map(({ tone, d }) => <path key={tone} d={d} fill={HAZE[tone]} />)}<path d={row.beams} fill="none" stroke="#B49DBE" strokeWidth="4" /><path d={row.panes} fill="#BFCDEB" /></g>
            ))}
            <path d={box(-20, -24, wide + 40, 30)} fill="#D8D0E4" />
            {/* the side walls show how deep the houses are */}
            {shops.map(({ n, x, high, side }) => { const edge = x + WIDE < mid ? x + WIDE : x > mid ? x : undefined; return edge !== undefined && <g key={n}><Ink d={poly([[edge, 0], [edge, -high], back(edge, -high, 0.86), back(edge, 0, 0.86)])} fill={side} /><Lines d={[0.3, 0.62].map((q) => poly([[edge, -high * q], back(edge, -high * q, 0.86)], true)).join("")} w={2} o={0.35} /></g>; })}
            {shops.map(({ n, x, Shop }) => x > -WIDE - 80 && x < wide + 20 && <g key={n} transform={`translate(${fine(x)} 0)`}><Shop t={t + n * 31 + 400} /></g>)}
            {/* pavement with its slabs, kerb, road */}
            <path d={box(-20, 0, wide + 40, kerb)} fill="#E4DAD0" /><Lines d={range(Math.ceil(wide / 58) + 3).map((i) => { const px = i * 58 - wrap(cam, 58) - 30; return poly([[px, 1], [mid + (px - mid) * (1 + kerb / 260), kerb]], true); }).join("")} color="#B9AC9E" w={2} />
            {isShort && <><path d={box(-20, kerb, wide + 40, 140)} fill="#8E93AE" /><path d={box(-20, kerb, wide + 40, 9)} fill="#F4F0EA" /><Lines d={`M-20 ${kerb + 9}H${fine(wide + 20)}`} w={3} /><path d={range(9).map((i) => { const px = wrap(i * 210 - cam * 1.42, 1890) - 180; return poly([[px, kerb + 52], [px + 104, kerb + 52], [px + 112, kerb + 62], [px + 4, kerb + 62]]); }).join("")} fill="#F4F0EA" /></>}
            <Lines d={`M-20 0H${fine(wide + 20)}M-20 ${fine(kerb)}H${fine(wide + 20)}`} w={4} />
            {placesOf(1240, cam * 1.28 - 60, wide, 1240).map(({ n, x }) => <g key={n} transform={`translate(${fine(x)} ${fine(kerb * 0.72)})`}><Lamp x={60} /><Bike x={250} /><Tree x={478} t={t} seed={n} /><Postbox x={640} /><Lamp x={760} /><Bench x={930} /><Stop x={1096} /></g>)}
            {/* the signs hang in front of everything on the pavement */}
            {shops.map(({ n, x }) => { const at = mid + (x + 385 - mid) * 1.05; const turns = turnsAt(n); return at > -130 && at < wide + 130 && <g key={n} transform={`translate(${fine(at)} -196)`}><TurningSign turned={soft(t, turns, turns + 34)} t={t + n * 20} /></g>; })}
          </g>
        </Full>
      </AbsoluteFill>
      {isShort && <Full><g transform={`scale(${(u * k).toFixed(4)}) translate(0 ${fine(h / k)})`}>{placesOf(1500, cam * 1.95 - 300, wide, 1100).map(({ n, x }) => <g key={n} transform={`translate(${fine(x)} 0)`}><Near t={t} /></g>)}</g></Full>}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ the object in its own shop front */
export const ShopFront: React.FC<ObjectFx> = ({ size, room = 60, zone, ...fx }) => {
  const { t, W, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const half = (W / (zone?.object.size ?? size)) * 100;
  const high = Math.min(34, room - 13); // its case is 9 high and stays below the site name; without room the awning hangs a little over the object
  const out = soft(t, 4, 40); // the awning is cranked out
  const [n, left, wide] = [10, -14, 228];
  const s = wide / n;
  const [top, deep] = [-high, 8 + Math.max(12, high + 2) * out];
  const lean = (v: number) => mix(-7, 7, v / n) * out;
  const strips = range(n).map((i) => `M${fine(left + i * s)} ${fine(top)}h${fine(s)}L${fine(left + (i + 1) * s + lean(i + 1))} ${fine(top + deep)}q${fine(-s / 2)} ${fine(11 + Math.sin(t / 15 + i * 0.7) * 1.4)} ${fine(-s - (14 / n) * out)} 0Z`);
  const signX = 100 + Math.min(half - 40, 142);
  const turned = soft(t, 62, 98) + soft(t, 330, 366) + soft(t, 500, 536);
  const bushes = [-34, 234].filter((x) => Math.abs(x - 100) + 24 < half);
  return (
    <>
      <OnObject size={size} opacity={seen * soft(t, 0, 20)} isBehind>
        <path d="M-52 194H252L262 205H-62Z" fill="#D8CAB2" stroke={INK} strokeWidth="3.4" /><path d="M-48 196H248" stroke="#fff" strokeWidth="2" />
        {bushes.map((x) => { const sway = Math.sin(t / 36 + x) * 0.8; const ball = ellipse(x + sway, 128, 18) + ellipse(x, 158, 22); return <g key={x}><path d={ball} fill="#2FA866" stroke={INK} strokeWidth="6" /><path d={ball} fill="#2FA866" /><path d={ellipse(x + 7 + sway, 134, 8) + ellipse(x + 8, 166, 11)} fill="#23864F" /><path d={ellipse(x - 6 + sway, 121, 5) + ellipse(x - 8, 149, 6)} fill="#74D39B" /><path d={`M${x - 15} 176H${x + 15}L${x + 11} 197H${x - 11}Z`} fill="#1F6FEB" stroke={INK} strokeWidth="3.4" /><path d={`M${x - 17} 173H${x + 17}V180H${x - 17}Z`} fill="#6FA3F7" stroke={INK} strokeWidth="3" /></g>; })}
      </OnObject>
      <OnObject size={size} opacity={seen * soft(t, 0, 20)}>
        <path d={`M-8 ${fine(top + 6)}L-16 ${fine(top + deep)}M208 ${fine(top + 6)}L216 ${fine(top + deep)}`} stroke={INK} strokeWidth="4" />
        <path d={strips.join("")} fill="#fff" stroke={INK} strokeWidth="4.4" /><path d={strips.filter((_, i) => i % 2 === 0).join("")} fill="#1F6FEB" /><path d={`${strips.join("")}M${fine(left - 7 * out)} ${fine(top + deep)}h${fine(wide + 14 * out)}`} fill="none" stroke={INK} strokeWidth="1.9" />
        <path d={`M${left - 5} ${fine(top - 7)}h${wide + 10}v8h${-wide - 10}Z`} fill="#26324E" stroke={INK} strokeWidth="3" />
        <g transform={`translate(${fine(signX)} ${fine(top + deep + 46)}) scale(0.36) rotate(${fine(wave(t - 70, 60, 70) * 2 + Math.sin(t / 30) * 1.2)} 0 -80)`} opacity={soft(t, 26, 46).toFixed(3)}><path d={`M${fine((214 - signX) / 0.36)} -84H0`} stroke={INK} strokeWidth="11" /><TurningSign turned={turned} t={t} /></g>
      </OnObject>
    </>
  );
};
