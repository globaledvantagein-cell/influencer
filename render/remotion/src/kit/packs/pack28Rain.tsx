import React, { useId, useMemo } from "react";
import { Full, INK, mix, pick, range, type SceneFx, useFx } from "../vfxTools";
import { FONT } from "../theme";
import { CutOut } from "./layerTools";
import { Drawn } from "./pack28City";
import type { House } from "./pack28Bend";
import { box, fine, hold, keptFree, oval, poly, type Rect, type Spot } from "./pack28Tools";
import { blend, bump, rollOn, settleIn, soft } from "./softMotion";

/**
 * `rainToSun`: a wet street after the rain. The ground is a level mirror: what stands on the line of the houses is seen again in
 * it just as far below that line, and a thing in front of them below its own foot. The rain thins out drop by drop, the clouds part, the light
 * comes in slanting shafts, the stones dry from the houses towards us, and the café opens in its usual order: blind, parasols,
 * tables, chairs.
 */
const SKY = { parts: [20, 116], rain: [18, 76], sun: [36, 112], warm: [42, 136], dries: [96, 300], steam: 82 } as const;
const OPENS = { blind: 58, table: 76, chairs: 88, parasol: 100, board: 112, umbrella: 44 } as const;

/** The café: glass front, door with a bell, a blind on two folding arms that is cranked out, lamps that go out when the sun comes. */
const Cafe: React.FC<{ t: number; w: number; h: number; lit: number }> = ({ t, w, h, lit }) => {
  const wall = Math.min(178, h * 0.66);
  const roof = h - wall;
  const a = w / 2;
  const k = soft(t, OPENS.blind, OPENS.blind + 46);
  const q = wall / 178;
  const glass = blend("#A9C6EE", "#FFD66B", lit * 0.8);
  const [top, reach, drop] = [-wall + 34 * q, 6 + 22 * k, 6 + 44 * k * q];
  const n = 12;
  const stripe = (i: number) => { const [u, v] = [i / n, (i + 1) / n]; const at = (m: number, low: boolean): Spot => [mix(-a - (low ? reach : 0), a + (low ? reach : 0), m), top + (low ? drop : 0)]; return poly([at(u, false), at(v, false), at(v, true), at(u, true)]); };
  const hem = (i: number) => { const x = (m: number) => mix(-a - reach, a + reach, m / n); return `M${fine(x(i))} ${fine(top + drop)}H${fine(x(i + 1))}V${fine(top + drop + 9 * q)}Q${fine(x(i + 0.5))} ${fine(top + drop + 19 * q)} ${fine(x(i))} ${fine(top + drop + 9 * q)}Z`; };
  return (
    <g stroke={INK} strokeWidth="3.4">
      <path d={poly([[-a - 14, -wall], [-a + 34, -h], [a - 34, -h], [a + 14, -wall]])} fill="#B5402C" />
      <path d={range(Math.floor(roof / 13)).map((i) => { const u = (i + 0.6) / (roof / 13); return `M${fine(-a - 12 + 46 * u)} ${fine(-wall - roof * u)}H${fine(a + 12 - 46 * u)}`; }).join("")} strokeWidth="1.8" strokeOpacity="0.4" fill="none" />
      {roof > 56 && <><path d={`M-24 ${-wall - 8}V${fine(-wall - roof * 0.5)}L0 ${fine(-wall - roof * 0.82)}L24 ${fine(-wall - roof * 0.5)}V${-wall - 8}Z`} fill="#FFFDF6" /><path d={box(-11, -wall - roof * 0.5, 22, roof * 0.4)} fill={glass} strokeWidth="2.4" /><path d={`M0 ${fine(-wall - roof * 0.5)}v${fine(roof * 0.4)}`} stroke="#fff" strokeWidth="2.4" /></>}
      <path d={box(-a, -wall, w, wall)} fill="#F7EBD3" />
      <path d={box(-a, -wall, w, 27 * q)} fill="#1F6FEB" /><text y={fine(-wall + 21.5 * q)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={fine(24 * q)} fill="#FFFFFF" stroke="none" letterSpacing="5">CAFÉ</text>
      <path d={box(-a + 14, -wall * 0.7, w * 0.36, wall * 0.54) + box(a - 14 - w * 0.36, -wall * 0.7, w * 0.36, wall * 0.54)} fill={glass} />
      <path d={[-a + 14 + w * 0.18, a - 14 - w * 0.18].map((x) => `M${fine(x)} ${fine(-wall * 0.7)}v${fine(wall * 0.54)}M${fine(x - w * 0.18)} ${fine(-wall * 0.55)}h${fine(w * 0.36)}`).join("")} stroke="#FFFDF6" strokeWidth="3" fill="none" />
      {/* cakes in the window, lamps over them */}
      <path d={[-0.33, -0.22, 0.24, 0.35].map((x, i) => `M${fine(w * x - 11)} ${fine(-wall * 0.2)}v${-9 * q}q11 ${-9 * q} 22 0v${9 * q}Z${i % 2 ? "" : oval(w * x, -wall * 0.2 - 15 * q, 2.6)}`).join("")} fill="#E07A3A" strokeWidth="1.8" /><path d={[-0.28, 0.29].map((x) => `M${fine(w * x)} ${fine(-wall * 0.7)}v${12 * q}M${fine(w * x - 9)} ${fine(-wall * 0.7 + 20 * q)}l9 ${-8 * q}l9 ${8 * q}Z`).join("")} fill="#2C3D63" strokeWidth="2" />
      <path d={box(-a + 4, -wall * 0.15, w * 0.4, wall * 0.15) + box(a - 4 - w * 0.4, -wall * 0.15, w * 0.4, wall * 0.15)} fill="#C98F55" strokeWidth="2.6" />
      <path d={box(-w * 0.085, -wall * 0.72, w * 0.17, wall * 0.72)} fill="#17804A" /><path d={box(-w * 0.06, -wall * 0.66, w * 0.12, wall * 0.36)} fill={glass} strokeWidth="2.4" /><path d={oval(w * 0.06, -wall * 0.24, 2.6)} fill="#FFC53D" strokeWidth="1.6" />
      {/* geraniums under the glass */}
      <path d={[-1, 1].flatMap((s) => range(7).map((i) => oval(s * (a - 26 - i * w * 0.048), -wall * 0.16 - (i % 2) * 4, 5.6 * q + 1))).join("")} fill="#DD1F26" strokeWidth="1.5" />
      <path d={`M${fine(-a - reach * 0.9)} ${fine(top + drop)}L${fine(-a + 12)} ${fine(top + 14)}M${fine(a + reach * 0.9)} ${fine(top + drop)}L${fine(a - 12)} ${fine(top + 14)}`} strokeWidth="3" fill="none" />
      <path d={range(n).filter((i) => i % 2 === 0).map(stripe).join("")} fill="#DD1F26" strokeWidth="2" /><path d={range(n).filter((i) => i % 2).map(stripe).join("")} fill="#FFFDF6" strokeWidth="2" />
      <path d={range(n).filter((i) => i % 2 === 0).map(hem).join("")} fill="#C41A20" strokeWidth="2" /><path d={range(n).filter((i) => i % 2).map(hem).join("")} fill="#EFE8DA" strokeWidth="2" />
    </g>
  );
};

/** A folding chair: it is carried out folded, stands up and opens like scissors. `side` = which way it looks. */
const Chair: React.FC<{ k: number; side: number }> = ({ k, side }) => {
  const u = soft(k, 0.55, 1);
  const f = mix(4, 17, u);
  return (
    <g transform={`scale(${side} 1)`} fill="none">
      <path d={`M${fine(-f)} 0L${fine(f * 0.7)} -40M${fine(f)} 0L${fine(-f)} -84`} stroke={INK} strokeWidth="6.4" /><path d={`M${fine(-f)} 0L${fine(f * 0.7)} -40M${fine(f)} 0L${fine(-f)} -84`} stroke="#22A05A" strokeWidth="2.6" />
      <path d={poly([[-f * 0.6, -44], [f * 1.1, -40 - (1 - u) * 26], [f * 1.1, -35 - (1 - u) * 26], [-f * 0.6, -38]])} fill="#E8BD80" stroke={INK} strokeWidth="2.6" />
      <path d={poly([[-f - 3, -84], [-f + 4, -84], [-f * 0.72 + 4, -64], [-f * 0.72 - 3, -64]])} fill="#E8BD80" stroke={INK} strokeWidth="2.6" />
    </g>
  );
};
const CafeTable: React.FC<{ cup: number; t: number }> = ({ cup, t }) => (
  <g stroke={INK} strokeWidth="2.8">
    <path d="M0 -4V-54M-17 0Q0 -10 17 0" fill="none" strokeWidth="5" /><path d={oval(0, -54, 34, 8)} fill="#DDAA6A" /><path d={oval(0, -57, 34, 8)} fill="#FFFDF6" />
    {cup > 0 && <g opacity={cup.toFixed(3)}><path d="M-15 -62h14v-8h-14ZM8 -60q0 -15 6 -15t6 15Z" fill="#FFFDF6" strokeWidth="2" /><path d="M-1 -68q6 1 0 5" fill="none" strokeWidth="2" /><path d={oval(14, -77, 4)} fill="#DD1F26" strokeWidth="1.6" /><path d={`M-10 -74q${fine(4 * Math.sin(t / 14))} -6 0 -11t0 -9`} fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeOpacity="0.8" /></g>}
  </g>
);
/** A parasol grows up its pole and opens rib by rib. */
const Parasol: React.FC<{ k: number; tone: string }> = ({ k, tone }) => {
  const u = soft(k, 0.4, 1);
  const w = mix(9, 104, u);
  const high = mix(60, 156, soft(k, 0, 0.55));
  const dip = mix(66, 30, u);
  const edge = range(5).map((i): Spot => [mix(-w, w, i / 4), -high + dip + Math.cos(((i / 4) * 2 - 1) * 1.5) * 5]);
  return (
    <g stroke={INK} strokeWidth="3">
      <path d="M-20 0Q-20 -9 0 -9T20 0Z" fill="#9AA3B2" /><path d={`M0 -8V${fine(-high)}`} strokeWidth="7" /><path d={`M0 -8V${fine(-high)}`} stroke="#E8BD80" strokeWidth="2.6" />
      <path d={`M0 ${fine(-high - 6)}Q${fine(-w * 0.55)} ${fine(-high + 2)} ${fine(edge[0][0])} ${fine(edge[0][1])}` + edge.slice(1).map(([x, y], i) => `Q${fine((x + edge[i][0]) / 2)} ${fine(y - 7 * u)} ${fine(x)} ${fine(y)}`).join("") + `Q${fine(w * 0.55)} ${fine(-high + 2)} 0 ${fine(-high - 6)}Z`} fill={tone} />
      <path d={`M0 ${fine(-high - 6)}Q${fine(-w * 0.3)} ${fine(-high + 6)} ${fine(edge[1][0])} ${fine(edge[1][1])}Q0 ${fine(edge[2][1] - 7 * u)} ${fine(edge[3][0])} ${fine(edge[3][1])}Q${fine(w * 0.3)} ${fine(-high + 6)} 0 ${fine(-high - 6)}Z`} fill="#FFFDF6" strokeWidth="2.2" />
    </g>
  );
};
/** An iron stand full of wet umbrellas; `more` = the last one that is put in when the rain is over. */
const Stand: React.FC<{ more: number; t: number }> = ({ more, t }) => {
  const stick = (x: number, lean: number, tone: string, up: number, seen = 1) => <g key={x} transform={`translate(${x} ${fine(-14 - up)}) rotate(${lean})`} opacity={seen < 1 ? seen.toFixed(3) : undefined}><path d="M0 0L-6 -44Q0 -54 6 -44Z" fill={tone} /><path d="M0 -50V-66q0 -8 7 -8t6 7" fill="none" strokeWidth="4" /></g>;
  const drip = (t % 46) / 46;
  return (
    <g stroke={INK} strokeWidth="2.6">
      {stick(-12, -9, "#DD1F26", 0)}{stick(1, 2, "#1F6FEB", 4)}{stick(13, 10, "#22A05A", 0)}{more > 0 && stick(6, 5, "#FFC53D", (1 - more) * 60 + 7, more)}
      <path d="M-22 -40H22L18 0H-18Z" fill="#A9B8D3" fillOpacity="0.55" /><path d="M-22 -40H22M-20 -22H20M-11 -40L-9 0M0 -40V0M11 -40L9 0" fill="none" strokeWidth="2.4" />
      <path d={oval(-16, 3 + drip * 3, 0.3 + 2.4 * bump(drip, 0, 1))} fill="#6FA3F7" strokeWidth="1.2" />
    </g>
  );
};
/** The open umbrella that somebody left on the pavement: it closes and hops into the stand. */
const OpenUmbrella: React.FC<{ k: number }> = ({ k }) => {
  const u = 1 - soft(k, 0, 0.55);
  const w = mix(7, 58, u);
  return (
    <g stroke={INK} strokeWidth="3" transform={`rotate(${fine(mix(6, -26, u))})`}>
      <path d="M0 -12V26q0 8 -7 8t-6 -7" fill="none" strokeWidth="4.4" />
      <path d={`M0 -58Q${fine(-w)} -54 ${fine(-w)} -6Q${fine(-w * 0.66)} -16 ${fine(-w * 0.33)} -7Q0 -16 ${fine(w * 0.33)} -7Q${fine(w * 0.66)} -16 ${fine(w)} -6Q${fine(w)} -54 0 -58Z`} fill="#FFC53D" /><path d={`M0 -58Q${fine(-w * 0.4)} -44 ${fine(-w * 0.33)} -7M0 -58Q${fine(w * 0.4)} -44 ${fine(w * 0.33)} -7M0 -58v-9`} fill="none" strokeWidth="2.2" />
    </g>
  );
};

const GLOW = { timber: "#E9C48A", old: "#F1D3B4", steps: "#C46A50", tower: "#E3D3B4", tree: "#22A05A", cafe: "#D9694E" } as const;
type Ball = readonly [number, number, number];
/** A bank of cloud out of balls: one outline round all, shade below, light above. Its colour follows the weather. */
const Cloud: React.FC<{ x: number; y: number; k: number; clear: number; balls: readonly Ball[]; seen?: number }> = ({ x, y, k, clear, balls, seen = 1 }) => {
  const all = (q: number, dx: number, dy: number) => balls.map(([a, b, r]) => oval(a + dx * r, b + dy * r, r * q)).join("");
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k})`} opacity={seen < 1 ? seen.toFixed(3) : undefined}>
      <path d={all(1, 0, 0)} fill={INK} stroke={INK} strokeWidth="9" /><path d={all(1, 0, 0)} fill={blend("#8592AC", "#D9E4F6", clear)} /><path d={all(0.86, -0.06, -0.12)} fill={blend("#A3AEC4", "#F3F7FE", clear)} /><path d={all(0.6, -0.16, -0.26)} fill={blend("#BCC5D6", "#FFFFFF", clear)} />
    </g>
  );
};
const BANK: readonly Ball[] = [[-190, 14, 54], [-122, -28, 76], [-36, -58, 92], [58, -34, 82], [136, -6, 66], [198, 22, 46], [-70, 26, 66], [22, 32, 70], [100, 34, 54], [-140, 34, 46]];
const PUFF: readonly Ball[] = [[-62, 8, 34], [-18, -14, 46], [34, -4, 40], [68, 14, 26], [0, 16, 38]];

export const RainToSun: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen, isLite } = useFx(fx, 24);
  const free = useMemo(() => keptFree(zone, W, H), [W, H, zone]);
  const { isShort } = free;
  const under = free.text[3] + (isShort ? 22 : 10);
  const line = isShort ? Math.max(1602, under + 262) : hold(under + 96, 968, 1000); // the foot of the houses
  const eye = line - (isShort ? 230 : 330);
  const cx = W / 2;
  const spot = useMemo(() => (x: number, s: number): Spot => [cx + (x - cx) * s, eye + (line - eye) * s], [cx, eye, line]);
  const last = (H + 24 - eye) / (line - eye); // how big things are at the lower edge
  const depth = (v: number) => 1 + v * (last - 1);

  // the row of houses: each as high as the words allow at its place
  const row = useMemo(() => {
    const roomAt = (x: number, w: number) => { const [l, , r] = free.text; return x + w / 2 > l - 14 && x - w / 2 < r + 14 ? line - under - 8 : isShort ? line - under - 8 : 400; };
    // on 16:9 the café moves to the right until it stands beside the words, if there is room for it
    const beside = free.text[2] + 14 + 168;
    const cafeX = beside < W - 190 ? Math.max(1540, beside) : 1560;
    const list: [number, number, House["kind"] | "cafe", number, number][] = isShort
      ? [[-20, 190, "timber", 3, 300], [146, 150, "tree", 5, 170], [418, 372, "cafe", 0, 262], [712, 176, "timber", 8, 300], [906, 196, "old", 4, 300], [1092, 180, "timber", 1, 260]]
      : [[60, 196, "timber", 3, 330], [262, 190, "old", 6, 360], [454, 120, "tree", 5, 150], [690, 240, "timber", 9, 200], [900, 110, "tree", 7, 150], [1040, 110, "tree", 2, 150], [1230, 260, "old", 3, 200], [cafeX, 330, "cafe", 0, 262], [cafeX + 270, 200, "timber", 8, 340]];
    return list.map(([x, w, kind, seed, like]) => { const high = Math.min(like, roomAt(x, w)); return kind !== "cafe" && kind !== "tree" && high < 118 ? { x, w: 96, kind: "tree" as const, seed, high } : { x, w, kind, seed, high }; });
  }, [W, free, isShort, line, under]);

  // cobbles in arcs, as they are laid: every stone a small block, a bit crooked; three greys
  const stones = useMemo(() => {
    const out = ["", "", ""];
    const lanes = isShort ? 11 : 6;
    const wide = isShort ? 50 : 56;
    const from = isShort ? 0.34 : 0.3;
    for (let j = 0; j < lanes; j++) for (let i = -2; i < W / wide + 2; i++) {
      const x = cx + (i + 0.5 + (j % 2) / 2) * wide - W / 2;
      const arc = (u: number) => 0.32 * Math.abs(Math.sin((u / (wide * 6)) * Math.PI)) * (1 - from) / lanes * 2;
      const [a, b] = [from + ((1 - from) * j) / lanes, from + ((1 - from) * (j + 1)) / lanes];
      const g = 0.08 + pick(i * 31 + j, "gap") * 0.07;
      const at = (u: number, v: number) => { const px = x + (u - 0.5) * wide * (1 - g); return spot(cx + (px - cx) * 0.82, depth(mix(a, b, g / 2 + v * (1 - g)) + arc(px))); };
      const [p, q, r, s] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
      if (Math.max(q[0], r[0]) < -10 || Math.min(p[0], s[0]) > W + 10) continue;
      const m = (o: Spot, n: Spot, k: number): Spot => [mix(o[0], n[0], k), mix(o[1], n[1], k)];
      const c = (o: Spot, n: Spot) => { const [e, f] = [m(o, n, 0.2), m(o, n, 0.8)]; return `${fine(e[0])} ${fine(e[1])}L${fine(f[0])} ${fine(f[1])}`; };
      out[Math.floor(pick(i * 17 + j * 5, "tone") * 3)] += `M${c(p, q)}Q${fine(q[0])} ${fine(q[1])} ${c(q, r)}Q${fine(r[0])} ${fine(r[1])} ${c(r, s)}Q${fine(s[0])} ${fine(s[1])} ${c(s, p)}Q${fine(p[0])} ${fine(p[1])} ${fine(m(p, q, 0.2)[0])} ${fine(m(p, q, 0.2)[1])}Z`;
    }
    return out;
  }, [W, cx, isShort, spot, last]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOn) return null;
  const clear = soft(t, ...SKY.parts);
  const warm = soft(t, ...SKY.warm);
  const sun = soft(t, ...SKY.sun);
  const dry = soft(t, ...SKY.dries);
  const lit = 1 - soft(t, 48, 104);
  const breeze = Math.sin(t / 40);

  /* the sky: two banks close the picture behind the object, then they part */
  const [ol, ot, or, ob] = free.object;
  const [ox, oy, os] = [(ol + or) / 2, (ot + ob) / 2, or - ol];
  const away = rollOn(t - SKY.parts[0], 46) * 0.12;
  const open = clear * (isShort ? 250 : 420) + away;
  const cloudY = isShort ? Math.max(ot + os * 0.2, free.site[3] + 14 + (os / 520) * 156) : ot + os * 0.3; // its top stays under the site name
  const spin = 0.1 * Math.sin(t / 150);
  const sunAt: Spot = [ox + os * 0.02, ot + os * 0.3];
  // the rays that point at the site name end below it, softly
  const upTo = isShort ? hold(sunAt[1] - free.site[3] - 6, os * 0.2, os * 0.98) : os * 0.98;
  const isUp = (i: number) => { const a = (i / 14) * Math.PI * 2 + spin; const c = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)); return isShort && Math.abs(c) < 0.95; };
  const ray = (i: number, r0: number, r1: number) => { const a = (i / 14) * Math.PI * 2 + spin + Math.sin(t / 90 + i) * 0.03; const w = 0.07 + 0.045 * Math.sin(t / 47 + i * 2.1); return poly([[sunAt[0] + Math.cos(a - w * 0.5) * r0, sunAt[1] + Math.sin(a - w * 0.5) * r0], [sunAt[0] + Math.cos(a - w) * r1, sunAt[1] + Math.sin(a - w) * r1], [sunAt[0] + Math.cos(a + w) * r1, sunAt[1] + Math.sin(a + w) * r1], [sunAt[0] + Math.cos(a + w * 0.5) * r0, sunAt[1] + Math.sin(a + w * 0.5) * r0]]); };

  /* rain: every drop has its own lane; near the words it gets shorter until it is gone, and each stops at its own time */
  const isDry = (x: number, y: number) => { const near = (b: Rect, m: number) => soft(Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3]), 0, m); return Math.min(near(free.text, 70), near(free.site, 50)); };
  const rain = t > SKY.rain[1] + 40 ? null : range(3).map((plane) => {
    const n = (isLite ? 26 : 52) + plane * 8;
    return range(n).map((i) => {
      const end = mix(SKY.rain[0], SKY.rain[1], pick(i, `re${plane}`));
      const strong = soft(t, 0, 12) * (1 - soft(t, end, end + 36));
      if (strong <= 0) return "";
      const speed = 13 + plane * 5;
      const [y0, y1] = [isShort ? 280 : 130, H + 40];
      const v = (pick(i, `ry${plane}`) + (t * speed) / (y1 - y0)) % 1;
      const y = mix(y0, y1, v);
      const x = pick(i, `rx${plane}`) * (W + 200) - 60 - (y - y0) * 0.1;
      const long = (24 + plane * 13) * strong * isDry(x, y) * soft(v, 0, 0.07) * (1 - soft(v, 0.9, 1));
      return long < 2 ? "" : `M${fine(x)} ${fine(y)}l${fine(-long * 0.1)} ${fine(long)}`;
    }).join("");
  });
  const rings = range(isShort ? 26 : 34).map((i) => {
    const end = mix(SKY.rain[0], SKY.rain[1] + 10, pick(i, "ge"));
    const life = 26 + pick(i, "gl") * 12;
    const k = ((t + pick(i, "gp") * life) % life) / life;
    const strong = (1 - soft(t, end, end + 30)) * bump(k, 0, 1);
    const [x, y] = spot(cx + (pick(i, "gx") - 0.5) * W * 0.9, depth(0.12 + pick(i, "gy") * 0.8));
    return { x, y, r: (6 + 26 * k) * (y / H), strong };
  });

  /* the ground as a mirror */
  const puddles: { x: number; v: number; w: number; h: number; seed: number }[] = isShort
    ? [{ x: 372, v: 0.68, w: 178, h: 0.15, seed: 1 }, { x: 778, v: 0.5, w: 128, h: 0.08, seed: 2 }, { x: 806, v: 0.84, w: 118, h: 0.09, seed: 3 }, { x: 170, v: 0.45, w: 72, h: 0.05, seed: 4 }]
    : [{ x: 400, v: 0.62, w: 230, h: 0.24, seed: 1 }, { x: 1000, v: 0.66, w: 280, h: 0.26, seed: 2 }, { x: 1610, v: 0.64, w: 250, h: 0.24, seed: 3 }, { x: 720, v: 0.42, w: 90, h: 0.1, seed: 4 }];
  const pool = (p: (typeof puddles)[number], more: number) => {
    const shrink = (1 - 0.16 * dry) * more;
    const pts = range(18).map((i): Spot => { const a = (i / 18) * Math.PI * 2; const r = (1 + 0.16 * Math.sin(a * 2 + p.seed) + 0.1 * Math.sin(a * 3 + p.seed * 2.2)) * shrink; return spot(p.x + Math.cos(a) * p.w * r, depth(p.v + Math.sin(a) * p.h * r)); });
    const mid = (a: Spot, b: Spot): Spot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return pts.map((q, i) => { const m = mid(q, pts[(i + 1) % 18]); return i ? `Q${fine(q[0])} ${fine(q[1])} ${fine(m[0])} ${fine(m[1])}` : `M${fine(mid(pts[17], q)[0])} ${fine(mid(pts[17], q)[1])}Q${fine(q[0])} ${fine(q[1])} ${fine(m[0])} ${fine(m[1])}`; }).join("") + "Z";
  };
  const [fl, fr] = [-40, W + 40];
  const kerb = isShort ? 0.31 : 0.27;
  const [walkY, kerbY, roadY] = [spot(0, depth(kerb - 0.035))[1], spot(0, depth(kerb))[1], spot(0, depth(kerb + 0.02))[1]];
  const slabs = range(isShort ? 15 : 25).map((i) => { const x = cx + (i - (isShort ? 7 : 12)) * 92; const [a, b] = [spot(x, 1), spot(x, depth(kerb - 0.035))]; return poly([a, b], true); }).join("") + poly([[fl, spot(0, depth(kerb * 0.45))[1]], [fr, spot(0, depth(kerb * 0.45))[1]]], true);

  // the café puts out its furniture
  const cafe = row.find((r) => r.kind === "cafe")!;
  const seats = isShort
    ? [{ x: cafe.x - 118, v: 0.15 }, { x: cafe.x + 112, v: 0.17 }, { x: cafe.x + 292, v: 0.13 }]
    : [{ x: cafe.x - 110, v: 0.12 }, { x: cafe.x + 106, v: 0.12 }, { x: cafe.x - Math.max(210, 330 * Math.min(1, cafe.high / 200)), v: 0.12 }];
  const size = isShort ? 0.94 : hold((cafe.high - 6) / 150, 0.3, 0.9); // the parasols stay under the words
  const things: { v: number; node: React.ReactNode }[] = [];
  const stand = (x: number, v: number, key: string, node: React.ReactNode, up = 0, k = 1, order = v) => {
    const s = depth(v);
    const [px, py] = spot(x, s);
    const q = s * size * k;
    things.push({ v: order, node: (
      <g key={key}>
        <g transform={`translate(${px.toFixed(2)} ${(py + up).toFixed(2)}) scale(${q.toFixed(4)} ${(-q).toFixed(4)})`} opacity={(0.3 * (1 - 0.7 * dry) * k).toFixed(3)}>{node}</g>
        <g transform={`translate(${px.toFixed(2)} ${(py - up).toFixed(2)}) scale(${q.toFixed(4)})`} opacity={k < 1 ? Math.min(1, k * 1.8).toFixed(3) : undefined}>{node}</g>
      </g>
    ) });
  };
  const parts = seats.length; // what stands in front is decided by the last place of a thing, so nothing changes its layer on the way
  seats.forEach(({ x, v }, i) => {
    const comes = (at: number, len = 44) => soft(t, at + i * 9, at + i * 9 + len);
    const k = comes(OPENS.table);
    if (k > 0) stand(mix(cafe.x, x, k), v * k, `t${i}`, <CafeTable cup={soft(t, OPENS.board + 22 + i * 12, OPENS.board + 44 + i * 12)} t={t + i * 20} />, 0, soft(k, 0, 0.6), v);
    for (const side of [-1, 1]) {
      const c = comes(OPENS.chairs + (side > 0 ? 5 : 0), 48);
      if (c > 0) stand(mix(cafe.x, x + side * (isShort ? 58 : 46), soft(c, 0, 0.8)), v * soft(c, 0, 0.8) + 0.004 * side, `c${i}${side}`, <Chair k={c} side={-side} />, 0, soft(c, 0, 0.5), v + 0.004 * side);
    }
    const p = comes(OPENS.parasol, 56);
    if (p > 0 && i !== 1 - (isShort ? 0 : 1)) stand(x + 4, v - 0.02, `p${i}`, <Parasol k={p} tone={["#FFC53D", "#1F6FEB", "#22A05A"][i % parts]} />, 0, soft(p, 0, 0.3) * (isShort ? 1 : 0.86));
  });
  const standX = cafe.x + (isShort ? 62 : 40);
  const closes = soft(t, OPENS.umbrella, OPENS.umbrella + 74);
  stand(standX, 0.03, "stand", <Stand more={soft(t, OPENS.umbrella + 64, OPENS.umbrella + 88)} t={t} />);
  if (closes < 1) stand(mix(standX + (isShort ? 150 : 130), standX + 4, soft(closes, 0.35, 1)), mix(0.2, 0.05, soft(closes, 0.35, 1)), "umbrella", <OpenUmbrella k={closes} />, 40 * Math.sin(Math.PI * soft(closes, 0.35, 1)) + 8 * closes, 1 - 0.55 * soft(closes, 0.82, 1), 0.2);
  const board = settleIn(t - OPENS.board, 34);
  if (board > 0) stand(cafe.x - (isShort ? 232 : 214), 0.2, "board", (
    <g stroke={INK} strokeWidth="3"><path d="M-24 0L-20 -78H20L24 0" fill="none" strokeWidth="6" /><path d="M-22 -80H22L26 -12H-26Z" fill="#2C3D63" /><text textAnchor="middle" y="-56" fontFamily={FONT.display} fontWeight="700" fontSize="17" fill="#FFFDF6" stroke="none">HEUTE</text><text textAnchor="middle" y="-38" fontFamily={FONT.display} fontWeight="700" fontSize="18" fill="#FFC53D" stroke="none">SONNE</text><path d="M-12 -26H12" stroke="#6FA3F7" strokeWidth="2.4" /></g>
  ), (1 - board) * 20, board);
  things.sort((a, b) => a.v - b.v);

  // rough wet stone mirrors only big shapes and colours, the puddles show every window
  const glow = ({ x, w, high, kind }: (typeof row)[number]) => { const y = (v: number) => line + v * high; const a = w / 2; return kind === "tree" ? oval(x, y(0.68), high * 0.44, high * 0.34) : kind === "timber" ? poly([[x - a, line], [x + a, line], [x + a, y(0.62)], [x, y(1)], [x - a, y(0.62)]]) : box(x - a, line, w, high); };
  const houses = row.map((r) => (
    <g key={r.x} transform={`translate(${r.x} ${line})`}>{r.kind === "cafe" ? <g transform={`scale(${Math.min(1, r.high / 200).toFixed(4)})`}><Cafe t={t} w={r.w} h={Math.max(200, r.high)} lit={lit} /></g> : <Drawn kind={r.kind} w={r.w} h={r.high} seed={r.seed} lit={Math.round(lit * 40) / 40} haze={0} />}</g>
  ));
  const sky = blend("#A9B4C8", "#7DB6F5", clear);
  const top = under - 6;
  const shaft = (i: number) => { const x = W * (0.08 + i * 0.27) + Math.sin(t / 70 + i * 1.7) * 46; const w = 54 + 26 * Math.sin(t / 58 + i * 2.6); return poly([[x, top], [x + w, top], [x + w * 1.8 + 150, H], [x + 90, H]]); };
  const steam = soft(t, SKY.steam, SKY.steam + 50) * (1 - 0.55 * soft(t, 260, 420));
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={H}><stop offset="0" stopColor="#FFE08A" stopOpacity="0" /><stop offset="0.3" stopColor="#FFE9A8" stopOpacity="0.62" /><stop offset="1" stopColor="#FFF3C4" stopOpacity="0.1" /></linearGradient>
        <radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx={sunAt[0]} cy={sunAt[1]} r={os * 0.98}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD98A" stopOpacity="0.45" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}u`} gradientUnits="userSpaceOnUse" cx={sunAt[0]} cy={sunAt[1]} r={upTo}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD98A" stopOpacity="0.45" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">{([[0, "#8E9DB8", 0.62, "#8EC0F8", 0.85], [0.38, "#A6B2C6", 0.34, "#B9DAFB", 0.54], [0.64, "#A6B2C6", 0.3, "#E6F1FD", 0.2], [1, "#7C8AA6", 0.5, "#FFE9C4", 0.3]] as const).map(([at, grey, m, blue, n]) => <stop key={at} offset={at} stopColor={blend(grey, blue, clear)} stopOpacity={mix(m, n, clear).toFixed(3)} />)}</linearGradient>
        <radialGradient id={`${id}w`} gradientUnits="userSpaceOnUse" cx={ox} cy={oy} r={os * 1.35}><stop offset="0" stopColor="#FFE3A0" stopOpacity="0.8" /><stop offset="0.5" stopColor="#FFE3A8" stopOpacity="0.36" /><stop offset="1" stopColor="#FFE9C4" stopOpacity="0" /></radialGradient>
        <g id={`${id}h`}>{houses}</g>
      </defs>
      {/* the light of the day: a grey veil over everything that lifts, then warmth; it comes once the scene stands, so no edge of the page shows */}
      <path d={box(0, 0, W, H)} fill={`url(#${id}g)`} fillOpacity={soft(t, 14, 44).toFixed(3)} /><path d={box(0, 0, W, H)} fill={`url(#${id}w)`} fillOpacity={warm.toFixed(3)} />
      {sun > 0 && <g opacity={sun.toFixed(3)}><path d={range(14).filter((i) => !isUp(i)).map((i) => ray(i, os * 0.16, os * 0.98)).join("")} fill={`url(#${id}r)`} /><path d={range(14).filter(isUp).map((i) => ray(i, os * 0.16, upTo)).join("")} fill={`url(#${id}u)`} /><circle cx={sunAt[0]} cy={sunAt[1]} r={fine(os * 0.31)} fill="#FFE9B0" fillOpacity="0.7" /><circle cx={sunAt[0]} cy={sunAt[1]} r={fine(os * 0.25)} fill="#FFC53D" stroke={INK} strokeWidth="5" /></g>}
      <g opacity={soft(t, 0, 14).toFixed(3)}>
        <Cloud x={ox + open * 0.55 + breeze * 4} y={cloudY - os * 0.07 - clear * 24} k={os / 760} clear={clear} balls={PUFF} seen={1 - soft(clear, 0.3, 0.9)} />
        <Cloud x={ox - os * 0.3 - open + breeze * 5} y={cloudY} k={os / 520} clear={clear} balls={BANK} />
        <Cloud x={ox + os * 0.32 + open * 1.02 - breeze * 5} y={cloudY + os * 0.06} k={os / 540} clear={clear} balls={BANK} />
      </g>

      {/* the street */}
      <g opacity={soft(t, 0, 14).toFixed(3)}>
        <use href={`#${id}h`} />
        <path d={box(fl, line, fr - fl, walkY - line)} fill={blend("#8E97A8", "#E9DFCB", dry * 0.55 + warm * 0.45)} /><path d={slabs} stroke={blend("#6E788C", "#B9A98C", warm)} strokeWidth="2" fill="none" />
        <path d={box(fl, roadY, fr - fl, H - roadY + 10)} fill={blend("#4E586C", "#8C8375", warm)} />
        {stones.map((path, i) => <path key={i} d={path} fill={blend(["#7C879B", "#8A94A6", "#6E7A90"][i], ["#CDBFA6", "#D9CCB4", "#BDB09A"][i], warm * 0.75 + dry * 0.25)} />)}
        {/* everything wet mirrors a little */}
        <g opacity={(0.3 * (1 - dry * 0.85)).toFixed(3)}>{row.map((r) => <path key={r.x} d={glow(r)} fill={GLOW[r.kind]} />)}</g>
        <path d={box(fl, walkY, fr - fl, kerbY - walkY)} fill={blend("#A9B1C0", "#F4ECDC", warm)} stroke={INK} strokeWidth="2.6" /><path d={box(fl, kerbY, fr - fl, roadY - kerbY)} fill={blend("#5C677D", "#A3977F", warm)} stroke={INK} strokeWidth="2.6" />
        {/* puddles: the sky, its clouds and the houses upside down */}
        <path d={puddles.map((p) => pool(p, 1.05)).join("")} fill={INK} fillOpacity="0.22" />
        <CutOut id={`${id}m`} d={puddles.map((p) => pool(p, 1)).join("")} box={[-60, line, W + 120, H - line + 60]}>
          <path d={box(-60, line, W + 120, H - line + 60)} fill={sky} />
          <g transform={`translate(${fine(cx - 150 + away * 2)} ${fine(H - (isShort ? 40 : 14))}) scale(1.3 -0.6)`} opacity={(0.5 + 0.4 * clear).toFixed(3)}><path d={PUFF.map(([a, b, r]) => oval(a, b, r) + oval(a + 380, b + 14, r * 0.9) + oval(a - 330, b + 8, r)).join("")} fill={blend("#8592AC", "#FFFFFF", clear)} /></g>
          <g opacity={(0.72 + 0.18 * clear).toFixed(3)}><use href={`#${id}h`} transform={`translate(0 ${line * 2}) scale(1 -1)`} /></g>
          {sun > 0 && <path d={shaft(1) + shaft(3)} fill="#FFF3C4" fillOpacity={(sun * 0.3).toFixed(3)} />}
          <path d={range(9).map((i) => { const [x, y] = spot(cx + (pick(i, "wx") - 0.5) * W * 0.8, depth(0.4 + (i / 9) * 0.58)); const w = 30 + pick(i, "ww") * 50; return `M${fine(x - w + Math.sin(t / 26 + i) * 9)} ${fine(y)}q${fine(w * 0.5)} ${fine(3 * Math.sin(t / 19 + i))} ${fine(w)} 0t${fine(w)} 0`; }).join("")} fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeOpacity={fine(0.36 + 0.3 * sun)} />
        </CutOut>
        <path d={puddles.map((p) => pool(p, 1)).join("")} fill="none" stroke={blend("#33415F", "#5E6F92", warm)} strokeWidth="3" />
      </g>
      {things.map((x) => x.node)}
      {rings.map(({ x, y, r, strong }, i) => (strong < 0.02 ? null : <ellipse key={i} cx={fine(x)} cy={fine(y)} rx={fine(r)} ry={fine(r * 0.34)} fill="none" stroke="#F1F6FF" strokeWidth="2.4" strokeOpacity={(0.85 * strong).toFixed(3)} />))}
      {rain && <g fill="none" opacity={soft(t, 0, 10).toFixed(3)}>{rain.map((path, i) => <path key={i} d={path} stroke={["#9FB0CE", "#7F93B8", "#5F77A6"][i]} strokeWidth={2 + i * 0.9} />)}</g>}
      {sun > 0 && <path d={range(4).map(shaft).join("")} fill={`url(#${id}s)`} fillOpacity={(sun * 0.8).toFixed(3)} />}
      {/* steam rises from the stones where the sun falls on them */}
      {steam > 0 && range(isLite ? 5 : 10).map((i) => {
        const life = 120;
        const k = ((t + pick(i, "vp") * life) % life) / life;
        const [x, y] = spot(cx + (pick(i, "vx") - 0.5) * W * 0.92, depth(0.36 + pick(i, "vy") * 0.56));
        const q = 0.7 + 0.5 * k;
        return <path key={i} d={`M${fine(x + Math.sin(t / 24 + i) * 5)} ${fine(y - k * 66)}q${fine(16 * q)} ${fine(-17 * q)} 0 ${fine(-34 * q)}t0 ${fine(-32 * q)}`} fill="none" stroke="#FFFFFF" strokeWidth="9" strokeOpacity={(0.5 * steam * bump(k, 0, 1)).toFixed(3)} />;
      })}
      {/* glints that wander over the wet stones */}
      {sun > 0 && <path d={range(12).map((i) => { const k = bump(((t + i * 17) % 96) / 96, 0, 0.7) * sun; const [x, y] = spot(cx + (pick(i, "hx") - 0.5) * W * 0.9, depth(0.34 + pick(i, "hy") * 0.62)); const r = 13 * k; return r < 0.6 ? "" : `M${fine(x)} ${fine(y - r)}Q${fine(x)} ${fine(y)} ${fine(x + r)} ${fine(y)}Q${fine(x)} ${fine(y)} ${fine(x)} ${fine(y + r)}Q${fine(x)} ${fine(y)} ${fine(x - r)} ${fine(y)}Q${fine(x)} ${fine(y)} ${fine(x)} ${fine(y - r)}Z`; }).join("")} fill="#FFFFFF" />}
    </Full>
  );
};
