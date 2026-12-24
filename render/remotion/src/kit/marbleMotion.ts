/**
 * A marble machine, twice slower than life; 0.4 units = 1 mm. One marble's way is computed once, all others do the same
 * 60 frames later. A marble rolls, it does not slide: a part of the energy goes into turning, and between two wires it
 * rolls on a smaller radius (6.2 of its 8 mm), so it speeds up with only 0.6 of g x sine of the slope. For the loop it
 * must start 3.1 loop radii high; then it is nearly weightless at the top. The switch is a seesaw that tips under the
 * marble's weight and so sends one to the right and the next to the left, by itself. In the funnel it circles on a
 * surface of depth ~ 1 / radius, with friction.
 */
export const LOOP = 360;
export const EVERY = 60;
export const COUNT = 18;
const LIFE = EVERY * COUNT;
export const R = 3.4;
const [G, GRIP, ROLL, DRAG] = [4.36, 0.6, 2.48, 0.006]; // units per frame² in real time
export const LIFT = { x: 23, low: 177.8, high: 27, time: 600 };
export const LOOPING = { x: 106, y: 117, r: 17 };
export const START = 82; // where the run into the loop begins: 3.1 radii over its lowest point
export const SWITCH = { x: 151, y: 124 };
export const FUNNEL = { x: 157, y: 137, rx: 25, ry: 8.4 };
export const PLATES = [[131, 143], [114, 148.4], [97, 153.8], [80, 159.2], [63, 164.6]] as const;
export const BELL = { x: 45, y: 152 };
type P2 = [number, number];
export type Spot = { x: number; y: number; turn: number; size: number; place: "lift" | "track" | "funnel" | "fall" | "wait" };

/* rails as chains of points */
const straight = (a: P2, b: P2, n = 60): P2[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
export const RAILS = {
  first: straight([30, 29], [155, 41]),
  second: straight([157, 52], [45, 63]),
  run: (() => { const { x, y, r } = LOOPING; const low = y + r; const p: P2[] = Array.from({ length: 121 }, (_, i) => { const k = i / 120; return [41 + (x - 41) * k, START + (low - START) * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, k * 1.16)))]; }); for (let i = 1; i <= 240; i++) { const a = Math.PI / 2 - (i / 240) * Math.PI * 2; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } for (let i = 1; i <= 60; i++) { const k = i / 60; p.push([x + 41 * k, low - 9.4 * k * k]); } return p; })(),
  home: straight([178, 171.4], [LIFT.x + 7, 178]),
};
const measure = (p: P2[]) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return s; };
/** Rolls along a rail from the length `from` with speed v; returns one point per shown frame (half a frame in life). */
const roll = (p: P2[], from: number, v0: number, turn0: number) => {
  const s = measure(p);
  const all = s[s.length - 1];
  const out: Spot[] = [];
  let [q, v, i, turn] = [from, v0, 0, turn0];
  let top = Infinity; // speed over the top of the loop, for the test
  const sub = 80;
  while (q < all && out.length < 400) {
    while (i < s.length - 2 && s[i + 1] < q) i++;
    const k = (q - s[i]) / (s[i + 1] - s[i]);
    out.push({ x: p[i][0] + (p[i + 1][0] - p[i][0]) * k, y: p[i][1] + (p[i + 1][1] - p[i][1]) * k, turn, size: 1, place: "track" });
    for (let n = 0; n < sub && q < all; n++) {
      while (i < s.length - 2 && s[i + 1] < q) i++;
      const slope = (p[i + 1][1] - p[i][1]) / (s[i + 1] - s[i]);
      const dt = 0.5 / sub;
      v = Math.max(0.05, v + GRIP * (G * slope - DRAG * G) * dt);
      const step = v * dt;
      q += step; turn += (Math.sign(p[i + 1][0] - p[i][0]) || 1) * (step / ROLL);
      if (p === RAILS.run && i > 200 && i < 290 && p[i][1] < LOOPING.y - LOOPING.r + 0.2) top = Math.min(top, v);
    }
  }
  return { out, v, turn, top };
};
const drop = (x0: number, y0: number, x1: number, y1: number, turn: number): Spot[] => { const n = Math.max(2, Math.round(2 * Math.sqrt((2 * (y1 - y0)) / G))); return Array.from({ length: n }, (_, i) => { const k = i / n; return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k * k, turn, size: 1, place: "fall" as const }; }); };

/** Laps in the funnel: radius and angle, real speed. */
export const depthOf = (r: number) => 0.4 * (900 / Math.max(11, r) - 900 / 62);
const laps = (() => {
  const out: { r: number; a: number }[] = [];
  const g = 10.9;
  let [r, a, vr] = [62, -0.5, 0];
  let w = (0.97 * Math.sqrt((GRIP * g * 900) / 62)) / 62;
  for (let f = 0; f < 260 && r > 12.5; f++) {
    out.push({ r, a });
    for (let n = 0; n < 100; n++) {
      const dt = 0.01;
      const z1 = 900 / r ** 2;
      const z2 = -1800 / r ** 3;
      const v = Math.hypot(vr, r * w);
      vr += (r * w * w - (GRIP * g * z1 + z1 * z2 * vr * vr) / (1 + z1 * z1) - (0.02 * g * vr) / v) * dt;
      w += (-2 * vr * w / r - (0.02 * g * w) / v) * dt;
      r += vr * dt; a += w * dt;
    }
  }
  return out;
})();

/** The way of a marble from the top of the lift, one place per frame; `side` 0 = funnel, 1 = sound steps. */
const way = (side: 0 | 1) => {
  const out: Spot[] = [];
  const marks: Record<string, number> = {};
  const add = (list: Spot[]) => out.push(...list);
  const a = roll(RAILS.first, 0, 0.4, 0); add(a.out); marks.stop1 = out.length;
  add(drop(156, 41, 157, 52, a.turn));
  const b = roll(RAILS.second, 0, 0.4, a.turn); add(b.out); marks.stop2 = out.length;
  add(drop(44, 63, 41, START, b.turn)); marks.run = out.length;
  const c = roll(RAILS.run, 0.2, 0.12, b.turn); add(c.out); marks.switch = out.length;
  // it stops in the pocket, the seesaw gives way under it
  const s = side ? -1 : 1;
  for (let i = 0; i < 16; i++) { const k = (i / 16) ** 2.2; out.push({ x: SWITCH.x - 2 + s * 9 * k, y: SWITCH.y + 0.4 + 5.4 * k, turn: c.turn + s * 3 * k, size: 1, place: "track" }); }
  let turn = c.turn + s * 3;
  if (side) {
    marks.plates = out.length;
    let from: P2 = [SWITCH.x - 11, SWITCH.y + 6];
    PLATES.forEach(([x, y]) => { const n = 24; const fall = y - R - from[1]; const t1 = 2 * Math.sqrt((2 * fall) / G); for (let f = 0; f < n; f++) { let h = 0; if (f < t1) h = fall * (1 - (f / t1) ** 2); else { let q = f - t1; let v = Math.sqrt(2 * (G / 4) * fall) * 0.55; for (let b2 = 0; b2 < 4; b2++) { const air = (2 * v) / (G / 4); if (q < air) { h = v * q - (G / 8) * q * q; break; } q -= air; v *= 0.55; } } turn -= 0.33; out.push({ x: from[0] + (x - from[0]) * Math.min(1, f / n), y: y - R - h, turn, size: 1, place: "track" }); } from = [x, y - R]; });
    marks.bell = out.length + 7;
    for (let f = 0; f < 9; f++) { turn -= 0.4; out.push({ x: PLATES[4][0] - (f / 9) * 13, y: PLATES[4][1] - R + 0.4 * (f / 9), turn, size: 1, place: "track" }); }
    add(drop(PLATES[4][0] - 13, PLATES[4][1] - R, 47, homeY(47), turn));
  } else {
    marks.funnel = out.length;
    for (let f = 0; f < 6; f++) { const k = f / 6; const g = laps[0]; out.push({ x: SWITCH.x + 7 + (FUNNEL.x + 0.4 * g.r * Math.cos(g.a) - SWITCH.x - 7) * k, y: SWITCH.y + 5.8 + (FUNNEL.y + 0.336 * 0.4 * g.r * Math.sin(g.a) - R - SWITCH.y - 5.8) * k, turn: turn + k * 3, size: 1, place: "track" }); }
    laps.forEach(({ r, a: q }, i) => out.push({ x: FUNNEL.x + 0.4 * r * Math.cos(q), y: FUNNEL.y + 0.4 * 0.336 * r * Math.sin(q) + depthOf(r) * 0.94 - R * 0.8, turn: turn + i * 0.8, size: 1 + 0.05 * Math.sin(q), place: "funnel" }));
    turn += laps.length * 0.8;
    add(drop(FUNNEL.x, FUNNEL.y + 24, FUNNEL.x, homeY(FUNNEL.x), turn).map((q) => ({ ...q, place: "funnel" as const })));
  }
  marks.home = out.length;
  const x0 = side ? 47 : FUNNEL.x;
  const s0 = 178 - x0;
  const h = roll(RAILS.home, s0, 0.3, turn); add(h.out); marks.end = out.length;
  return { out, marks, top: c.top, turn: h.turn };
};
const homeY = (x: number) => 171.4 + ((178 - x) / (178 - LIFT.x - 7)) * 6.6;
export const WAYS = [way(0), way(1)];
export const REST = LIFE - LIFT.time; // frames from the top of the lift until the next marble of that colour starts below
/** Where marble n is in frame t; the number of the marble decides its side at the switch and its colour. */
export const marbleAt = (n: number, time: number): Spot => {
  const age = ((((time + LIFT.time - n * EVERY) % LIFE) + LIFE) % LIFE);
  if (age < LIFT.time) { const k = age / LIFT.time; return { x: LIFT.x + 5.2, y: LIFT.low + (LIFT.high - LIFT.low) * k, turn: -k * 40, size: 1, place: "lift" }; }
  const q = age - LIFT.time;
  const { out, marks, turn } = WAYS[n % 2];
  // at the foot of the lift it queues behind those that leave before it, and moves up when one has gone
  const left = REST - q - 22;
  const place = left < 0 ? 0 : Math.floor(left / EVERY) + Math.min(1, (left % EVERY) / 12);
  const queue = LIFT.x + 5.4 + place * R * 2.04;
  if (q < out.length - 1) {
    const i = Math.floor(q);
    const [a, b] = [out[i], out[i + 1]];
    const k = q - i;
    const spot = { ...a, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, turn: a.turn + (b.turn - a.turn) * k, size: a.size + (b.size - a.size) * k };
    return i >= marks.home && spot.x < queue ? { ...spot, x: queue, y: homeY(queue), place: "wait" } : spot;
  }
  return { x: queue, y: homeY(queue), turn: turn + (queue - LIFT.x) / ROLL, size: 1, place: "wait" };
};
export const markOf = (side: 0 | 1, mark: string) => WAYS[side].marks[mark];
/** Frames since the last marble of a side passed a mark of its way. */
export const sinceMark = (side: 0 | 1, mark: string, time: number) => { const at = LIFT.time + markOf(side, mark); const q = time + LIFT.time - side * EVERY - at; return ((q % 120) + 120) % 120; };
/** The seesaw: rests at one side, tips when the next marble's weight is on it, knocks at the stop. */
export const switchAt = (time: number) => { const [r, l] = [sinceMark(0, "switch", time), sinceMark(1, "switch", time)]; const [q, to] = r < l ? [r, 1] : [l, -1]; const k = q < 13 ? (q / 13) ** 2.4 : 1 - 0.13 * Math.abs(Math.sin((q - 13) * 0.7)) * Math.exp(-(q - 13) / 4); return to * 22 * (2 * k - 1); };
