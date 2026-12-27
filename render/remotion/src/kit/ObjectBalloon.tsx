import { BEGIN, FAN, OFF, RADIUS, TALL, TOUCH, burnAt, driftAt, eyeAt, farAt, fillAt, heightAt, part, shapeAt, standAt, tipAt, ventAt } from "./balloonMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { cruise, during, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * A hot-air balloon from the bag to the landing. The land below is drawn in true perspective from the height of the
 * balloon, so fields, river, village and railway open up as it climbs and its shadow comes to meet it when it lands. The
 * envelope is sewn of twenty-four gores; the burner lights it from inside. The basket is empty; a clockwork opens the
 * valve. Path and shape: balloonMotion.ts. The land is a floating island: its shore stays, the land under it moves with the
 * wind and tips up as we climb; trees and houses grow at one shore and sink away at the other.
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const RAD = Math.PI / 180;
const LENS = 138;
const PAINT = ["#FFC53D", "#FFF6E2", "#1F6FEB"];
const CLOUD = "M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z";
const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
const WIDE = 91; // half the width of the island

export const BalloonObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const [high, x, eye, far] = [heightAt(t), driftAt(t), eyeAt(t), farAt(t)];
  const sky = 122 - 14 * part(high, 2, 34); // the horizon sinks a little in the picture when we look down more
  const cam = x + (t < OFF ? 6 * (1 - part(t, 118, 160)) : 0);
  /** Point of the land: x to the side, z away from us, h over the ground. */
  const see = (px: number, z: number, h = 0): P2 => { const d = Math.max(3.2, z); return [100 + ((px - cam) * LENS) / d, sky + ((eye - h) * LENS) / d]; };
  const size = (z: number) => LENS / Math.max(3.2, z);
  // shore of the island: a flat lens on the ground, a broad plate from above
  const [mid, tall] = [sky + 1 + 21 + 14 * part(high, 1, 26), 21 + 14 * part(high, 1, 26)];
  const shore = (dy = 0) => poly(range(150).map((i): P2 => { const a = (i / 150) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const wave = 1 + 0.009 * Math.sin(a * 5 + 1) + 0.006 * Math.sin(a * 9); return [100 + WIDE * Math.sign(c) * Math.abs(c) ** 0.8 * wave, mid + dy + tall * Math.sign(s) * Math.abs(s) ** 0.86 * wave]; }));
  /** Far shore at the picture place a. */
  const farShore = (a: number) => { const c = Math.min(1, Math.abs((a - 100) / WIDE)) ** 1.25; return mid - tall * (1 - c * c) ** 0.43; };
  /** How grown a thing at the picture point (a, b) is: 1 inland, 0 on the shore. */
  const grown = (a: number, b: number) => { const k = smooth((1 - Math.abs((a - 100) / WIDE)) * 4.4 - 0.25) * smooth(1 - Math.abs((a - 100) / WIDE) ** 2.6 - ((b - mid) / tall) ** 2 + 0.6 - 0.48 * smooth((b - mid) / 10 + 0.5)); return Math.max(0, (k - 0.12) / 0.88); };
  const S = LENS / far;
  const R = RADIUS * S;
  const fill = fillAt(t);
  const stand = standAt(t);
  const burn = burnAt(t);
  const upright = part(stand, 55, 88);
  const [bx, by] = see(x, far, high); // foot of the basket
  const mouthHigh = (3.4 + 1.2) * S;
  const lying = 1 - part(stand, 10, 88);
  const wide = fill ** 0.7;
  /* envelope in its own axes: along = from the mouth to the crown, r = across */
  const ripple = 0.13 * (1 - fill) ** 1.1 + 0.006 * upright;
  const turn = t * 0.15;
  const LEVELS = 13;
  const point = (deg: number, k: number): P2 => { const s = k / (LEVELS - 1); const w = shapeAt(s) * wide * (1 + ripple * Math.sin(s * 19 - t * 0.23 + deg * 0.03)); const sag = lying * (1 - wide) * 0.3; return [w * Math.sin(deg * RAD) * R + sag * R * Math.sin(s * Math.PI), -s * TALL * R]; };
  const seams = range(13).map((i) => -90 + i * 15 + (((turn % 15) + 15) % 15) - 15).concat([90]).map((d) => Math.max(-90, Math.min(90, d)));
  const first = Math.floor(turn / 15);
  const FINE = range(53).map((i) => (LEVELS - 1) * (1 - (1 - i / 52) ** 1.7));
  const outline = poly([...FINE.map((k) => point(-90, k)), ...FINE.map((k) => point(90, k)).reverse()]);
  const mouth: P2 = [bx + 1.4 * S * lying * 2.2, by - (mouthHigh * (1 - lying) + 0.92 * R * wide * lying)];
  const lean = 90 - stand;
  const glowTop = burn * (0.8 + 0.2 * upright);
  const shadow = see(x + high * 0.9, far + high * 0.5);
  const isSeen = high < 60 && t > 12;

  /* land: strips of fields, road, river, railway */
  const patch = (x0: number, x1: number, z0: number, z1: number, c: string, i: number) => <path key={i} d={poly([see(x0, z0), see(x1, z0), see(x1, z1), see(x0, z1)])} fill={c} stroke="#5E8F5C" strokeWidth="0.7" />;
  const fields = range(9).flatMap((r) => range(11).map((c) => { const i = r * 11 + c; const z0 = 30 + r * 21 * (1 + r * 0.17); const z1 = 30 + (r + 1) * 21 * (1 + (r + 1) * 0.17); const w = 26; const x0 = -110 + c * w + (r % 2) * 9; if (rnd(i, 1) < 0.3) return null; return patch(x0, x0 + w * (0.8 + rnd(i, 2) * 0.2), z0, z1, ["#E9CF6E", "#A9D07C", "#C8DB8A", "#8DBF6B", "#D9B45A", "#B7D793"][Math.floor(rnd(i, 3) * 6)], i); }));
  const river: P2[] = range(30).map((i) => { const z = 34 + i * i * 0.42; return see(24 + 17 * Math.sin(z * 0.045) + z * 0.05, z); });
  const bank: P2[] = range(30).map((i) => { const z = 34 + i * i * 0.42; return see(30.5 + 17 * Math.sin(z * 0.045) + z * 0.06, z); });
  const Tree = ({ px, z, i }: { px: number; z: number; i: number }) => { const [a, b0] = see(px, z); const b = Math.max(b0, farShore(a) + 1); const k = size(z) * (0.8 + rnd(i, 5) * 0.5) * grown(a, b); return k > 0.04 ? <g {...line} strokeWidth={Math.min(2.2, 0.5 + k * 0.34)}><path d={`M${a} ${b} v${-2.4 * k}`} strokeWidth={Math.max(0.8, k * 0.7)} /><circle cx={a} cy={b - 4.4 * k} r={2.7 * k} fill={i % 3 ? "#4F9B62" : "#6DB57E"} /></g> : null; };
  const House = ({ px, z, i }: { px: number; z: number; i: number }) => { const [a, b0] = see(px, z); const b = Math.max(b0, farShore(a) + 1); const k = size(z) * grown(a, b); return k > 0.04 ? <g {...line} strokeWidth={Math.min(2, 0.4 + k * 0.3)}><path d={`M${a - 4 * k} ${b} v${-4 * k} h${8 * k} v${4 * k} Z`} fill={["#FFF1D8", "#F3C6A5", "#DCE8F2"][i % 3]} /><path d={`M${a - 4.8 * k} ${b - 4 * k} L${a - 2.4 * k} ${b - 7.6 * k} h${4.8 * k} L${a + 4.8 * k} ${b - 4 * k} Z`} fill={i % 2 ? "#C4513B" : "#A8432F"} /></g> : null; };
  const things = [
    ...range(46).map((i) => { const px = -90 + rnd(i, 11) * 220; const z = 36 + rnd(i, 12) ** 1.6 * 230; return Math.abs(px - 27 - 17 * Math.sin(z * 0.045) - z * 0.055) < 9 ? null : { z, node: <Tree key={`t${i}`} px={px} z={z} i={i} /> }; }).filter((q) => q !== null),
    ...([[46, 92], [56, 88], [66, 94], [50, 104], [61, 106], [72, 105], [43, 112], [78, 96], [-38, 130], [-28, 136], [-46, 141]] as P2[]).map(([px, z], i) => ({ z, node: <House key={`h${i}`} px={px} z={z} i={i} /> })),
    { z: 100, node: (() => { const [a, b] = see(58, 100); const k = size(100) * grown(a, b); return k < 0.04 ? null : <g key="church" {...line} strokeWidth={Math.min(2, 0.4 + k * 0.3)}><path d={`M${a} ${b} v${-9 * k} h${4 * k} v${9 * k} Z`} fill="#F1E5CF" /><path d={`M${a - 0.7 * k} ${b - 9 * k} L${a + 2 * k} ${b - 18 * k} L${a + 4.7 * k} ${b - 9 * k} Z`} fill="#56718A" /></g>; })() },
    { z: 150, node: <g key="train">{range(5).map((i) => { const [a, b] = see(-120 + ((t * 0.9) % 330) - i * 9.4, 150); const k = size(150) * grown(a, b); return k < 0.04 ? null : <g key={i} {...line} strokeWidth="0.9"><path d={`M${a - 4.4 * k} ${b - 0.6 * k} v${-3.6 * k} h${8.8 * k} v${3.6 * k} Z`} fill={i ? "#E5484D" : "#2E6B4F"} /></g>; })}</g> },
  ].sort((a, b) => b.z - a.z);
  const basket = (
    <g transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)}) rotate(${tipAt(t).toFixed(3)} ${-1.1 * S} 0) scale(${(S / 5.4).toFixed(4)})`} {...line}>
      {/* poles in sleeves, burner frame with coils, then the wicker basket with its padded rim */}
      <path d="M-6.4 -7 L-5 -17 M6.4 -7 L5 -17 M-2.4 -7 L-2 -17 M2.4 -7 L2 -17" fill="none" strokeWidth="1.9" /><path d="M-6 -17.4 H6" strokeWidth="2.6" />{[-2.5, 2.5].map((q) => <g key={q}><path d={`M${q - 1.7} -18 h3.4 v-3.4 h-3.4 Z`} fill="#E5484D" strokeWidth="1.3" /><path d={`M${q - 1.6} -22.4 h3.2 M${q - 1.6} -23.9 h3.2`} stroke={tint("#C6CFDC", "#FF9A5A", burn)} strokeWidth="1.2" /></g>)}
      <path d="M-7.4 0 V-7.6 H7.4 V0 Q0 1.4 -7.4 0 Z" fill="#D9A866" strokeWidth="2.2" /><path d={range(4).map((i) => `M-7 ${-1.4 - i * 1.7} ${range(5).map(() => "q1.4 -1.1 2.8 0").join(" ")}`).join("")} fill="none" stroke="#A9743A" strokeWidth="0.9" /><path d="M-3.6 -7.4 v7.4 M3.6 -7.4 v7.4" stroke="#A9743A" strokeWidth="0.9" /><path d="M-7.9 -7.8 H7.9" strokeWidth="3.4" /><path d="M-4 -8.6 v-2.6 h3 v2.6 M1 -8.6 v-2.6 h3 v2.6" fill="#E5484D" strokeWidth="1.1" />
    </g>
  );
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.linearGradient id="bal-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B5D6A4" /><stop offset="1" stopColor="#86BF76" /></Own.linearGradient><Own.linearGradient id="bal-glow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FFB84A" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFD27A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFE9B8" stopOpacity="0.08" /></Own.linearGradient><Own.clipPath id="bal-shore"><path d={shore()} /></Own.clipPath></defs>
      <g transform={`translate(0 ${(10 * (1 - part(high, 1, 26))).toFixed(2)})`}>
        {/* sun and clouds float free; the clouds drift past and sink a little while we climb */}
        <circle cx="27" cy={48 + high * 0.3} r="10" fill="#FFD75E" {...line} strokeWidth="2.6" />{range(10).map((i) => <path key={i} d="M0 -14 V-17.6" stroke="#F2A81D" strokeWidth="2.6" strokeLinecap="round" transform={`translate(27 ${48 + high * 0.3}) rotate(${i * 36 + t * 0.2})`} />)}
        {[[60, 30, 0.8], [150, 44, 0.9], [112, 66, 0.55], [20, 62, 0.6]].map(([q, r, k], i) => <path key={q} d={CLOUD} fill={PAPER} {...line} strokeWidth={2.4 / k} transform={(() => { const cx = (((q - x * (0.35 + 0.2 * (i % 2)) + 40) % 270) + 270) % 270 - 30; const grow = k * smooth((cx - 12) / 20) * smooth((188 - cx) / 20); return `translate(${cx.toFixed(2)} ${(r + high * 0.35).toFixed(2)}) scale(${grow.toFixed(4)})`; })()} />)}
        {/* blue hills behind the far shore, then the island: earth below, land on top */}
        <path d={(() => { const up = range(53).map((i): P2 => { const a = 22 + i * 3; const h = smooth((a - 24) / 40) * smooth((176 - a) / 40) * (12 + 4 * Math.sin((a + x * 0.3) * 0.085) + 3 * Math.sin((a + x * 0.3) * 0.19)); return [a, farShore(a) + 2 - h]; }); return poly([...up, ...up.map(([a]): P2 => [a, farShore(a) + 3]).reverse()]); })()} fill="#9DBFD0" {...line} strokeWidth="2" />
        <path d={shore(9)} fill="#8A6246" {...line} strokeWidth="4" /><path d={shore(4.4)} fill="none" stroke="#B98E68" strokeWidth="2" /><Own.path d={shore()} fill="url(#bal-land)" {...line} strokeWidth="3.4" />
        <Own.g clipPath="url(#bal-shore)">{fields}<path d={poly([...river, ...bank.reverse()])} fill="#6FB4EA" stroke="#3F7FB8" strokeWidth="0.8" /><path d={poly([see(-150, 149), see(230, 149), see(230, 152), see(-150, 152)])} fill="#8A8072" /><path d={poly([see(-70, 62), see(140, 70), see(140, 73), see(-70, 65)])} fill="#E8DCC4" stroke="#B9A98A" strokeWidth="0.6" />
        {isSeen && t > 104 && <ellipse cx={shadow[0]} cy={shadow[1]} rx={RADIUS * size(far + high * 0.5) * (0.3 + 0.7 * wide)} ry={RADIUS * size(far + high * 0.5) * (eye / (far + high * 0.5)) * 1.1 + 0.8} fill="#23422C" opacity={0.3 * part(t, 104, 150)} />}</Own.g>
        <path d={shore()} fill="none" {...line} strokeWidth="3" />
        {things.filter((q) => q.z > far).map((q) => q.node)}
        {/* fan that blows the first, cold air in */}
        {t < 176 && <g transform={`translate(${(bx - 5.4 * S).toFixed(2)} ${by.toFixed(2)}) scale(${(S / 5.4).toFixed(4)})`} opacity={1 - part(t, 160, 174)} {...line}><path d="M-5 0 L-3 -5 M5 0 L3 -5" strokeWidth="1.8" /><circle cy="-9" r="7" fill="#DCE3EC" strokeWidth="2.2" /><g transform={`translate(0 -9) rotate(${2640 * cruise(t, FAN[0] - 10, FAN[1] + 46, 34)})`}>{range(3).map((i) => <path key={i} d="M0 0 Q4 -2 2 -6 Q-1 -5 0 0 Z" fill="#E5484D" strokeWidth="1" transform={`rotate(${i * 120})`} />)}</g>{t > FAN[0] && t < FAN[1] && range(3).map((i) => { const k = (t * 0.07 + i / 3) % 1; return <path key={i} d={`M${9 + k * 12} ${-13 + i * 4} h5`} strokeWidth="1.3" stroke={PAPER} opacity={swell(k) * during(t, FAN[0], FAN[1], 14)} />; })}</g>}
        {/* ropes, flame, envelope */}
        <path d={range(4).map((i) => { const m = 0.3 * R * wide * [-1, -0.4, 0.4, 1][i]; const a = lean * RAD; const g = tipAt(t) * RAD; const [u, v] = [([-5, -2, 2, 5][i] + 5.9) * (S / 5.4), -17.4 * (S / 5.4)]; const px = bx - 5.9 * (S / 5.4) + u * Math.cos(g) - v * Math.sin(g); const py = by + u * Math.sin(g) + v * Math.cos(g); return `M${px.toFixed(2)} ${py.toFixed(2)} L${(mouth[0] + m * Math.cos(a)).toFixed(2)} ${(mouth[1] + m * Math.sin(a)).toFixed(2)}`; }).join("")} stroke={INK} strokeWidth="0.9" />
        <g transform={`translate(${mouth[0].toFixed(2)} ${mouth[1].toFixed(2)}) rotate(${lean.toFixed(3)})`} {...line}>
          <Own.clipPath id="bal-cloth"><path d={outline} /></Own.clipPath><path d={outline} fill="#FFC53D" strokeWidth={Math.max(2.4, S * 0.62)} /><Own.g clipPath="url(#bal-cloth)">
          {seams.slice(0, -1).map((a, i) => { const b = seams[i + 1]; if (b - a < 0.4) return null; const gore = i - first; return range(6).map((r) => { const [k0, k1] = [r * 2, r * 2 + 2]; const colour = PAINT[(((gore + r) % 3) + 3) % 3]; const p = [point(a, k0), point(a, k0 + 1), point(a, k1), point(b, k1), point(b, k0 + 1), point(b, k0)]; return <path key={`${i}${r}`} d={poly(p)} fill={colour} strokeWidth="0.55" strokeOpacity="0.55" />; }); })}
          </Own.g>
          {glowTop > 0.02 && <Own.path d={outline} fill="url(#bal-glow)" stroke="none" opacity={(0.55 * glowTop).toFixed(3)} />}
          <path d={poly([...range(LEVELS).map((k) => point(48, k)), ...range(LEVELS).map((k) => point(90, k)).reverse()])} fill={INK} stroke="none" opacity="0.12" /><path d={poly(range(8).map((k) => { const p = point(-58, k + 3); return p; }), true)} fill="none" stroke={PAPER} strokeWidth={Math.max(1.4, S * 0.4)} opacity="0.55" />
          {ventAt(t) > 0.02 && <ellipse cy={-0.955 * TALL * R} rx={0.36 * R} ry={0.07 * R + 1.4 * ventAt(t)} fill="none" strokeWidth={1.2 + 1.6 * ventAt(t)} />}
          <path d={outline} fill="none" strokeWidth={Math.max(2, S * 0.5)} /><path d={`M${-0.3 * R * wide} 0 Q0 ${0.07 * R} ${0.3 * R * wide} 0 L${0.25 * R * wide} ${0.1 * R} Q0 ${0.17 * R} ${-0.25 * R * wide} ${0.1 * R} Z`} fill="#33425E" strokeWidth={Math.max(1.2, S * 0.3)} />
        </g>
        {burn > 0.01 && (() => { const a = lean * (1 - upright); const f = (0.94 + 0.06 * Math.sin(t * 0.4)) * (0.25 + 0.75 * burn) * S; return <g opacity={Math.min(1, burn * 2.5)} transform={`translate(${(bx + 4 * (1 - upright) * (S / 5.4)).toFixed(2)} ${(by - 24 * (S / 5.4) * Math.max(0.35, Math.cos(tipAt(t) * RAD))).toFixed(2)}) rotate(${a.toFixed(3)})`}><path d={`M${-0.5 * S} 0 Q${-1 * S} ${-2 * f} ${-0.2 * S} ${-4.6 * f} Q${0.1 * S} ${-3.8 * f} ${0.3 * S} ${-5.2 * f} Q${1.1 * S} ${-2 * f} ${0.5 * S} 0 Z`} fill="#FF9A2E" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" /><path d={`M${-0.28 * S} 0 Q${-0.55 * S} ${-1.6 * f} 0 ${-3.4 * f} Q${0.6 * S} ${-1.6 * f} ${0.28 * S} 0 Z`} fill="#FFF0AE" /></g>; })()}
        {basket}
        {things.filter((q) => q.z <= far).map((q) => q.node)}
        {/* birds go out of its way */}
        {high > 3 && range(4).map((i) => { const k = ((t - 200) / 190 + i * 0.05) % 1; const a = Math.sin(t * 0.3 + i * 2) * 2.4; return k > 0 ? <path key={i} opacity={part(high, 3, 14)} d={`M-4.6 ${a} Q-2 -2 0 0 Q2 -2 4.6 ${a}`} fill="none" {...line} strokeWidth="1.5" transform={`translate(${(192 - k * 184).toFixed(2)} ${(sky - 22 - i * 5 + 16 * Math.sin(k * 5)).toFixed(2)}) scale(${(smooth(k * 9) * smooth((1 - k) * 9)).toFixed(4)})`} /> : null; })}
        {t > TOUCH - 4 && t < TOUCH + 34 && range(6).map((i) => { const k = part(t, TOUCH - 4, TOUCH + 34); return <circle key={i} cx={bx + (i - 2.5) * (5 + 6 * k)} cy={by - 1 - 3 * k} r={1.6 + 2.6 * k} fill="#E9E2CF" stroke={INK} strokeWidth={0.9 * (1 - k)} opacity={during(t, TOUCH - 4, TOUCH + 34, 14)} />; })}
      </g>

    </g>
  );
};
