/**
 * A beam scale weighs salary against costs, in real time. The beam (0.40 kg) turns on a knife edge that lies 40 mm over
 * its centre of mass: so it finds an angle of rest, tan = (right - left) x arm / (beam x 40 mm), 4 degrees for 7.5 g. A
 * pin stops it at 13 degrees. The more lies on the pans, the slower it swings. Every load that lands gives it a push. At
 * the end both sides carry 272.5 g with their pans and the swings halve each time: 7.6, 3.9, 1.9, 0.9 degrees. The pans always hang
 * straight down, as pendulums of 160 mm.
 */
export const END = 470;
export type Load = { at: number; side: -1 | 1; kg: number; what: "salary" | "house" | "bag" | "ticket" | "coin" | "jar"; x: number; w: number; h: number; fall: number };
export const LOADS: Load[] = [
  { at: 30, side: -1, kg: 0.2, what: "salary", x: -3, w: 26, h: 13, fall: 0.06 }, { at: 78, side: 1, kg: 0.06, what: "house", x: -13.5, w: 15, h: 17, fall: 0.05 }, { at: 112, side: 1, kg: 0.06, what: "bag", x: 2, w: 13, h: 16, fall: 0.05 }, { at: 146, side: 1, kg: 0.045, what: "ticket", x: 14.6, w: 11, h: 12, fall: 0.05 },
  { at: 196, side: -1, kg: 0.0075, what: "coin", x: 15, w: 10, h: 2.8, fall: 0.12 }, { at: 206, side: -1, kg: 0.0075, what: "coin", x: 14.4, w: 10, h: 2.8, fall: 0.12 }, { at: 216, side: -1, kg: 0.0075, what: "coin", x: 15.4, w: 10, h: 2.8, fall: 0.12 }, { at: 262, side: 1, kg: 0.0575, what: "jar", x: -6, w: 14, h: 15, fall: 0.03 },
];
export const DROP = 10; // frames of the fall
const [G, ARM, BEAM, DEEP, STOP] = [9.81, 0.15, 0.4, 0.04, (13 * Math.PI) / 180];
const PAN = 0.05; // kg
const run = (() => {
  const beam: number[] = [];
  const pans: [number, number][] = [];
  const knock: number[] = [];
  let [a, w] = [0, 0];
  const p = [0, 0];
  const v = [0, 0];
  const dt = 1 / 30 / 40;
  for (let f = 0; f <= END; f++) {
    beam.push(a); pans.push([p[0], p[1]]);
    let hit = 0;
    for (const l of LOADS) if (l.at === f) { const m = LOADS.filter((q) => q.at <= f).reduce((s, q) => s + q.kg, 2 * PAN); w += (l.side * l.kg * Math.sqrt(2 * G * l.fall) * ARM) / (0.005 + m * ARM * ARM); v[l.side < 0 ? 0 : 1] += (20 * Math.PI) / 180 * (l.x > 0 ? -1 : 1); }
    const [L, R] = [-1, 1].map((s) => LOADS.filter((q) => q.at <= f && q.side === s).reduce((m, q) => m + q.kg, PAN));
    const I = 0.005 + (L + R) * ARM * ARM;
    for (let s = 0; s < 40; s++) {
      const acc = ((R - L) * G * ARM * Math.cos(a) - BEAM * DEEP * G * Math.sin(a) - 0.022 * w) / I;
      w += acc * dt; a += w * dt;
      if (Math.abs(a) > STOP) { a = Math.sign(a) * STOP; if (Math.abs(w) > 0.25) hit = Math.abs(w); w = -0.25 * w; }
      // the ends of the beam move sideways a little and push the pans
      for (const i of [0, 1]) { const push = -(i ? 1 : -1) * ARM * (Math.cos(a) * w * w + Math.sin(a) * acc); v[i] += (-(G / 0.16) * Math.sin(p[i]) - 1.2 * v[i] - push / 0.16) * dt; p[i] += v[i] * dt; }
    }
    knock.push(hit);
  }
  return { beam, pans, knock };
})();
const at = (t: number) => { const f = Math.min(END - 0.001, Math.max(0, t)); const i = Math.floor(f); return [i, f - i] as const; };
/** Angle of the beam in degrees, positive = right side down; it never lies quite still. */
export const beamAt = (t: number) => { const [i, k] = at(t); return ((run.beam[i] + (run.beam[i + 1] - run.beam[i]) * k) * 180) / Math.PI + (t < 30 || t > 380 ? 0.22 * Math.sin(t / 9) * Math.min(1, t < 30 ? (30 - t) / 6 : (t - 380) / 30) : 0); };
export const panAt = (side: 0 | 1, t: number) => { const [i, k] = at(t); return ((run.pans[i][side] + (run.pans[i + 1][side] - run.pans[i][side]) * k) * 180) / Math.PI; };
/** The beam's knock at its pin makes the column hum. */
export const humAt = (t: number) => { let h = 0; for (let q = 0; q < 10; q++) { const i = Math.floor(t) - q; if (i >= 0 && i <= END) h += run.knock[i] * Math.exp(-q / 2.4) * Math.sin(q * 2.2); } return h * 0.5; };
/** 0 = not there, 0..1 = falling, 1 = on the pan; and the little hop after landing. */
export const loadAt = (l: Load, t: number) => { const q = t - l.at; if (q < -DROP) return null; if (q < 0) return { high: 46 * (1 - ((q + DROP) / DROP) ** 2), hop: 0 }; const air = 7; return { high: 0, hop: q < air ? 2 * Math.sin((q / air) * Math.PI) : q < air + 4 ? 0.5 * Math.sin(((q - air) / 4) * Math.PI) : 0 }; };
export const isLevel = (t: number) => t > 392;
