import React from "react";
import { blend, puff, soft } from "./calm";
import { swell } from "./motion";
import { type Draw, INK, PAPER, PAPER_D, YELLOW, YELLOW_D, YELLOW_L, beat, reach } from "./objectStyle";
import { type Dot, createTurn, layOn, lightStripe, ring } from "./paperShapes";
import { Floor, Line } from "./SolidParts";
import { type Ring, arcDots, floorView, growFrom, hullOf, turnedDots } from "./solidShapes";

/**
 * Euro: three notes rise behind two stacks of coins that grow piece by piece, then a big one-euro coin comes down on its
 * edge, turns, and slows until the € looks at us. Coins have the proportions and the metals of the real ones: gold ring and
 * silver core (1 €), silver ring and gold core (2 €), brass (50 ct) with a milled edge, copper (5 ct) with a smooth one.
 */
const f = (n: number) => n.toFixed(2);
const LAND = 46;
const [R, HALF] = [50, 4]; // the big coin: radius, half its thickness
type Metal = { edge: string; edgeD: string; edgeL: string; top: string; core: string; line: string; every: number };
const GOLD: Metal = { edge: "#F2BE3E", edgeD: "#A87414", edgeL: "#FFE9A6", top: "#FFD25A", core: "#FFD25A", line: "#C48E20", every: 7 };
const ONE: Metal = { ...GOLD, core: "#DDE3EC", every: 7 };
const TWO: Metal = { edge: "#CBD3DF", edgeD: "#8590A4", edgeL: "#FFFFFF", top: "#DDE3EC", core: "#FFD25A", line: "#8E99AB", every: 5 };
const COPPER: Metal = { edge: "#CF7B47", edgeD: "#8E4A22", edgeL: "#F4BE98", top: "#E09262", core: "#E09262", line: "#A0562A", every: 0 };

const star = (r: number, turn = 0): Dot[] => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + turn; const far = i % 2 ? r * 0.42 : r; return [Math.sin(a) * far, -Math.cos(a) * far]; });

/** A coin lying on a stack; (cx, y) is the middle of its lower face. */
const Flat = ({ cx, y, r, high, metal, turn }: { cx: number; y: number; r: number; high: number; metal: Metal; turn: number }) => {
  const flat = 0.3;
  const body: Ring[] = [[r, y - high], [r, y]];
  const on = (u: number, v: number): Dot => [cx + u, y - high + v * flat];
  return (
    <>
      <Line dots={hullOf([...arcDots(cx, [r, y], flat), ...arcDots(cx, [r, y - high], flat)])} fill={metal.edge} stroke={INK} width={4} />
      <Line dots={turnedDots(cx, body, flat, 30, 90)} fill={blend(0.45, metal.edge, metal.edgeD)} /><Line dots={turnedDots(cx, body, flat, 58, 90)} fill={metal.edgeD} /><Line dots={turnedDots(cx, body, flat, -60, -38)} fill={metal.edgeL} />
      {metal.every > 0 && Array.from({ length: 23 }, (_, i) => -83 + i * metal.every * 1.08).filter((a) => a < 86).map((a) => { const [u, v] = [Math.sin((a * Math.PI) / 180) * r, Math.cos((a * Math.PI) / 180) * r * flat]; return <Line key={a} dots={[[cx + u, y - high + v + 1.6], [cx + u, y + v - 1.2]]} isOpen stroke={metal.edgeD} width={1.3} />; })}
      <Line dots={ring(0, 0, r, 44).map(([u, v]) => on(u, v))} fill={metal.top} stroke={INK} width={2.2} />
      <Line dots={ring(0, 0, r - 2.6, 40).map(([u, v]) => on(u, v))} stroke={metal.edgeL} width={1.4} />
      <Line dots={ring(0, 0, r * 0.68, 36).map(([u, v]) => on(u, v))} fill={metal.core} stroke={metal.line} width={1.5} />
      <Line dots={star(r * 0.42, turn).map(([u, v]) => on(u, v))} fill={metal.line} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + turn; return <Line key={i} dots={ring(Math.sin(a) * r * 0.83, Math.cos(a) * r * 0.83, 1.2, 8).map(([u, v]) => on(u, v))} fill={metal.line} />; })}
    </>
  );
};

type Kind = { value: string; wide: number; high: number; fill: string; dark: string; light: string; tip: number };
const NOTES: Kind[] = [
  { value: "50", wide: 118, high: 65, fill: "#F2A65A", dark: "#B9612A", light: "#FBD9B0", tip: 0.7 },
  { value: "20", wide: 112, high: 61, fill: "#86AEEB", dark: "#2A5CB4", light: "#D3E2FA", tip: 1.5 },
  { value: "100", wide: 124, high: 65, fill: "#86CFA0", dark: "#1F7A48", light: "#D8F1E1", tip: 0.45 },
];
/** A note of thin card with a soft bend: u and v from its middle. */
const Note = ({ kind, x, y, angle, bend }: { kind: Kind; x: number; y: number; angle: number; bend: number }) => {
  const [sin, cos] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
  const [w, h] = [kind.wide / 2, kind.high / 2];
  const at = (u: number, v: number): Dot => { const down = v + bend * (u / w) ** 2 * 5; return [x + u * cos - down * sin, y + u * sin + down * cos]; };
  const box = (u0: number, v0: number, u1: number, v1: number): Dot[] => { const us = Array.from({ length: 13 }, (_, i) => u0 + ((u1 - u0) * i) / 12); return [...us.map((u) => at(u, v0)), ...[...us].reverse().map((u) => at(u, v1))]; };
  const gate = (half: number, foot: number, spring: number, tip: number): Dot[] => [at(-4 - half, foot), ...Array.from({ length: 13 }, (_, i) => { const k = i / 12; return at(-4 - half + 2 * half * k, spring - half * tip * Math.sin(k * Math.PI) ** 0.8); }), at(-4 + half, foot)];
  return (
    <>
      <Line dots={box(-w + 1.4, -h + 2, w + 1.6, h + 2.2)} fill={kind.dark} stroke={INK} width={3.4} />
      <Line dots={box(-w, -h, w, h)} fill={kind.fill} stroke={INK} width={3.6} />
      <Line dots={box(-w + 3, -h + 3, -w + 26, h - 3)} fill={kind.light} /><Line dots={box(w - 22, -h + 2, w - 14, h - 2)} fill="#E9EDF5" stroke={kind.dark} width={1} />
      {[-0.66, -0.22, 0.22, 0.66].map((k) => <Line key={k} dots={[at(w - 18, h * k - 5), at(w - 15.4, h * k), at(w - 18, h * k + 5), at(w - 20.6, h * k)]} fill={YELLOW} stroke={kind.dark} width={0.7} />)}
      {/* fine waves, the gate every note carries, a bow of stars */}
      {[-14, -7, 0, 7, 14].map((v) => <Line key={v} dots={Array.from({ length: 27 }, (_, i) => at(-w + 30 + i * ((kind.wide - 58) / 26), v * (h / 24) + Math.sin(i * 0.8 + v) * 1.4))} isOpen stroke={kind.light} width={1.1} />)}
      <Line dots={gate(15, h - 7, -h + 24, kind.tip)} fill={kind.light} stroke={kind.dark} width={2.4} /><Line dots={gate(8.4, h - 7, -h + 28, kind.tip)} fill={kind.dark} /><Line dots={[at(-23, h - 6.4), at(15, h - 6.4)]} isOpen stroke={kind.dark} width={3} />{[-12.4, 4.4].map((u) => <Line key={u} dots={[at(u, h - 8), at(u, -h + 25)]} isOpen stroke={kind.dark} width={1.2} />)}
      {Array.from({ length: 7 }, (_, i) => { const a = ((96 + i * 28) * Math.PI) / 180; const [cu, cv] = [-20 + Math.cos(a) * 12, -4 + Math.sin(a) * -15]; return <Line key={i} dots={star(2.2).map(([u, v]) => at(cu + u, cv + v))} fill={YELLOW} stroke={kind.dark} width={0.5} />; })}
      <g transform={layOn(at, -w + 5, -h + 17)}><text fontFamily="Barlow Condensed" fontWeight="700" fontSize="16" fill={kind.dark}>{kind.value}</text></g>
      <g transform={layOn(at, w - 24, h - 5)}><text textAnchor="end" fontFamily="Barlow Condensed" fontWeight="700" fontSize="17" fill={kind.dark}>{kind.value}</text></g>
      <g transform={layOn(at, -10, -h + 9.4)}><text fontFamily="Inter" fontWeight="700" fontSize="6.4" fill={kind.dark}>EURO</text></g>
      <Line dots={[at(-w + 3, -h + 2.6), at(0, -h + 2.6 - bend * 0), at(w - 26, -h + 2.6)]} isOpen stroke={PAPER} width={1.4} opacity={0.7} />
    </>
  );
};

/** The big coin on its edge: both faces, the edge between them with three milled and three smooth parts. */
const Coin = ({ x, y, yaw, shine }: { x: number; y: number; yaw: number; shine: number }) => {
  const on = createTurn({ at: [x, y], yaw, pitch: 7, far: 2400 });
  const isFront = Math.cos((yaw * Math.PI) / 180) >= 0;
  const [near, far] = isFront ? [HALF, -HALF] : [-HALF, HALF];
  const circle = (r: number, z: number) => ring(0, 0, r, 60).map(([u, v]) => on(u, v, z));
  /** Something flat on the face that looks at us; the back is written the right way round, too. */
  const face = (u: number, v: number): Dot => on(isFront ? u : -u, v, near);
  const gone = Math.sin((yaw * Math.PI) / 180) * (isFront ? 1 : -1); // to which side the edge shows
  const mark = (dots: Dot[], fill: string, width = 0) => <Line dots={dots.map(([u, v]) => face(u, v))} fill={fill} stroke={width ? INK : "none"} width={width} />;
  const euro: Dot[] = (() => { const arc = (r: number, a0: number, a1: number) => Array.from({ length: 25 }, (_, i): Dot => { const a = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; return [4 + Math.cos(a) * r, Math.sin(a) * r]; }); return [...arc(22.6, -46, -314), ...arc(15.4, -314, -46)]; })();
  const stripe = lightStripe(ring(0, 0, R - 2.4, 48), shine, 16, 26);
  return (
    <>
      <Line dots={hullOf([...circle(R, near), ...circle(R, far)])} fill={GOLD.edgeD} stroke={INK} width={5} />
      {Array.from({ length: 72 }, (_, i) => (i * 5 * Math.PI) / 180).map((a, i) => {
        const [u, v] = [Math.cos(a) * R, Math.sin(a) * R];
        if (u * gone * (isFront ? -1 : -1) < R * 0.04) return null; // this bit of the edge looks away
        const isMilled = Math.floor(i / 12) % 2 === 0;
        const [p, q] = [on(u, v, near), on(u, v, far)];
        return <Line key={i} dots={[p, q]} isOpen stroke={isMilled ? "#6E4A08" : i % 2 ? GOLD.edge : GOLD.edgeL} width={isMilled ? 1.5 : 3.2} cap="butt" />;
      })}
      <Line dots={circle(R, near)} fill={YELLOW} stroke={INK} width={2.6} />
      {mark(Array.from({ length: 41 }, (_, i): Dot => { const a = ((-60 + i * 3.4) * Math.PI) / 180; return [Math.cos(a) * (R - 1.4), Math.sin(a) * (R - 1.4)]; }).concat(Array.from({ length: 41 }, (_, i): Dot => { const a = ((76 - i * 3.4) * Math.PI) / 180; return [Math.cos(a) * (R - 8), Math.sin(a) * (R - 3)]; })), YELLOW_D)}
      <Line dots={ring(0, 0, R - 3.4, 48).map(([u, v]) => face(u, v))} stroke={GOLD.line} width={1.5} /><Line dots={Array.from({ length: 21 }, (_, i): Dot => { const a = ((176 + i * 4) * Math.PI) / 180; return face(Math.cos(a) * (R - 5.6), Math.sin(a) * (R - 5.6)); })} isOpen stroke={YELLOW_L} width={2.8} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const [cu, cv] = [Math.sin(a) * 40.4, -Math.cos(a) * 40.4]; return <React.Fragment key={i}>{mark(star(4.7).map(([u, v]) => [cu + u + 0.6, cv + v + 0.7]), "#8E6410")}{mark(star(4.5).map(([u, v]) => [cu + u, cv + v]), i > 6 || i === 0 ? INK : "#2B2414")}</React.Fragment>; })}
      {mark(ring(0, 0, 32.6, 48), PAPER_D, 2.8)}
      {mark(Array.from({ length: 31 }, (_, i): Dot => { const a = ((-56 + i * 4) * Math.PI) / 180; return [Math.cos(a) * 31, Math.sin(a) * 31]; }).concat(Array.from({ length: 31 }, (_, i): Dot => { const a = ((64 - i * 4) * Math.PI) / 180; return [Math.cos(a) * 26, Math.sin(a) * 28.6]; })), "#AEB8C9")}
      <Line dots={Array.from({ length: 17 }, (_, i): Dot => { const a = ((188 + i * 4.6) * Math.PI) / 180; return face(Math.cos(a) * 28, Math.sin(a) * 28); })} isOpen stroke={PAPER} width={3} />
      {isFront ? (
        [[1, 1.2, "#8590A4"], [0, 0, INK]].map(([du, dv, fill]) => <React.Fragment key={String(fill)}>{mark(euro.map(([u, v]) => [u + Number(du), v + Number(dv)]), String(fill))}{[-7.4, 2.6].map((v) => <React.Fragment key={v}>{mark(([[-24, v], [v < 0 ? 8.6 : 7, v], [v < 0 ? 6.8 : 5.2, v + 4.8], [-25.4, v + 4.8]] as Dot[]).map(([a, b]) => [a + Number(du), b + Number(dv)]), String(fill))}</React.Fragment>)}</React.Fragment>)
      ) : (
        <>{[-15, -9, -3, 3, 9, 15].map((u) => <Line key={u} dots={[face(u, -23), face(u, 23)]} isOpen stroke="#9AA5B8" width={2.2} />)}{mark(star(17), YELLOW, 2.4)}</>
      )}
      {shine > 0.01 && shine < 0.99 && stripe.length > 2 && <Line dots={stripe.map(([u, v]) => face(u, v))} fill={PAPER} opacity={0.6} />}
    </>
  );
};

const LEFT_COINS = [TWO, ONE, GOLD, COPPER, ONE, TWO, ONE];
const RIGHT_COINS = [COPPER, GOLD, COPPER, TWO, COPPER];
const SIZES = new Map([[TWO, 27.5], [ONE, 25], [GOLD, 26], [COPPER, 22.5]]);

export const EuroObject: Draw = ({ t }) => {
  const stack = (x: number, y: number, coins: Metal[], start: number) => {
    const [cx, foot] = floorView(x, y);
    return (
      <>
        <ellipse cx={f(cx + 3)} cy={f(foot + 1)} rx={f(30 * soft(t, start, start + 20))} ry={f(8.4 * soft(t, start, start + 20))} fill={INK} opacity="0.2" />
        {coins.map((metal, i) => {
          const p = soft(t, start + i * 3.2, start + 20 + i * 3.2);
          const px = cx + Math.sin(i * 2.3 + x) * 1.8;
          const py = foot - i * 7.6;
          return p > 0 && <g key={i} {...growFrom(Math.min(1, p * 1.6), px, py - (1 - p) * 34)}><Flat cx={px} y={py - (1 - p) * 34} r={SIZES.get(metal)!} high={7.6} metal={metal} turn={i * 1.3} /></g>;
        })}
      </>
    );
  };
  const note = (kind: Kind, start: number, angle: number, x: number, y: number) => {
    const p = soft(t, start, start + 30);
    return p > 0 && <g {...growFrom(p, 100, 178)}><Note kind={kind} x={100 + (x - 100) * p} y={140 + (y - 140) * p} angle={angle * p + Math.sin(t / 27 + x) * 1.1} bend={0.7} /></g>;
  };
  const size = soft(t, 12, 34);
  const drop = reach(t, [12, LAND], [-46, 0]);
  const yaw = -(1 - soft(t, 10, 92)) * 540 - 16 + Math.sin((t - 80) / 30) * 9 * soft(t, 80, 120);
  const [coinX, coinFoot] = floorView(-2, 6);
  const coinY = coinFoot - R * size;
  return (
    <>
      {note(NOTES[0], 0, -2, 98, 52)}
      {note(NOTES[1], 3, -17, 66, 74)}
      {note(NOTES[2], 6, 15, 136, 72)}
      <Floor fill="#C6D6EF" edge="#6F8DBE">
        {[-66, -22, 22, 66].map((x) => <Line key={x} dots={[floorView(x, 1), floorView(x * 0.985, 57)]} isOpen stroke="#AFC3E2" width={1.2} />)}{[19, 38].map((y) => <Line key={y} dots={[floorView(-95 + y * 0.12, y), floorView(95 - y * 0.12, y)]} isOpen stroke="#AFC3E2" width={1.2} />)}
      </Floor>
      {stack(-64, 27, LEFT_COINS, 4)}
      {stack(64, 27, RIGHT_COINS, 10)}
      {/* dust breathed out where the coin lands */}
      {[-1, 1].map((side) => [0, 1, 2].map((i) => {
        const life = (t - LAND + 6) / 48;
        const p = soft(life, 0, 1);
        return life > 0 && life < 1 ? <circle key={`${side}${i}`} cx={f(coinX + side * (20 + p * (14 + i * 11)))} cy={f(coinFoot + 1 - p * i * 5)} r={f((6.4 - i * 1.3) * (1 - p * 0.4))} fill={PAPER} stroke={INK} strokeWidth="2" opacity={puff(life, 0.3)} /> : null;
      }))}
      {size > 0 && <>
        <ellipse cx={f(coinX + 4)} cy={f(coinFoot + 1)} rx={f((10 + 34 * Math.abs(Math.cos((yaw * Math.PI) / 180))) * size)} ry={f(4.6 * size)} fill={INK} opacity={0.26 * soft(t, 24, LAND)} />
        <g transform={`translate(${f(coinX)} ${f(coinY + drop)}) scale(${f(0.2 + 0.8 * size)}) translate(${f(-coinX)} ${f(-coinY)})`}><Coin x={coinX} y={coinY} yaw={yaw} shine={beat(t, 90, 110, 40)} /></g>
      </>}
      {/* twinkles, one after another */}
      {[[148, 92, 0], [30, 96, 24], [170, 116, 48]].map(([x, y, late]) => { const p = swell(beat(t, 84 + late, 90, 42)); return p > 0.02 ? <path key={x} d="M0 -10 Q1.5 -1.5 10 0 Q1.5 1.5 0 10 Q-1.5 1.5 -10 0 Q-1.5 -1.5 0 -10 Z" fill={PAPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${f(p * 40)}) scale(${f(p)})`} /> : null; })}
    </>
  );
};
