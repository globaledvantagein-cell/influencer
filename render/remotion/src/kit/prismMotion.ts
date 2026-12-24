/**
 * White light through a prism of heavy flint glass (SF11). Nothing in the picture is painted by eye: for 36 colours the
 * glass bends the ray by its own index (Sellmeier's formula with the maker's numbers), twice by Snell's law, and the fan
 * is what comes out. Red (700 nm) is bent least, violet (400 nm) most. While the lamp wanders the prism turns with it,
 * always close to the position in which the ray runs through symmetrically, as on a spectroscope.
 * Angles in radians, screen axes (y down), units of the object's artboard.
 */
type P2 = readonly [number, number];
export const SIDE = 58;
export const CENTRE: P2 = [-28, 62];
export const SWEEP = [16, 92] as const; // the fan wanders over the object
const APEX = Math.PI / 3;
const B = [1.73848403, 0.311168974, 1.17490871];
const C = [0.0136068604, 0.0615960463, 121.922711];
/** Refractive index of SF11 for a wavelength in nm (Schott). */
export const indexOf = (nm: number) => { const l = (nm / 1000) ** 2; return Math.sqrt(1 + B.reduce((s, b, i) => s + (b * l) / (l - C[i]), 0)); };
/** By how much the prism turns a ray that meets it at angle `into` to the normal of its first face. */
export const bendOf = (into: number, nm: number) => {
  const n = indexOf(nm);
  const inside = Math.asin(Math.sin(into) / n);
  return into + Math.asin(Math.sin(APEX - inside) * n) - APEX;
};
/** The angle of incidence at which the ray runs through symmetrically: the smallest turn. */
export const symmetric = (nm: number) => Math.asin(indexOf(nm) * Math.sin(APEX / 2));

/** Colour of a wavelength on a bright page: hue of the light, dark enough to be seen on white. */
const HUES: [number, number, number, number][] = [[400, 104, 40, 190], [425, 86, 44, 214], [450, 44, 74, 232], [475, 18, 132, 236], [495, 0, 178, 200], [515, 22, 178, 92], [545, 96, 194, 40], [572, 226, 206, 0], [590, 255, 172, 0], [610, 255, 116, 0], [640, 240, 44, 24], [701, 190, 8, 26]];
export const colorOf = (nm: number) => {
  const i = HUES.findIndex((h) => h[0] > nm) - 1;
  const [a, b] = [HUES[i], HUES[i + 1]];
  const k = (nm - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map((q) => Math.round(a[q] + (b[q] - a[q]) * k)).join(" ")})`;
};

const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
/** Direction in which the middle of the fan leaves: from the foot of the object to its top and back to rest. */
const LOW = 0.52;
const HIGH = -0.44;
const REST = 0.13;
export const aimAt = (t: number) => {
  const up = ease((t - SWEEP[0]) / (SWEEP[1] - SWEEP[0]));
  const back = ease((t - SWEEP[1] - 4) / 44);
  const late = t - SWEEP[1] - 48;
  const calm = late > 0 ? 0.045 * Math.sin(late / 19) * Math.min(1, late / 30) : 0;
  return LOW + (HIGH - LOW) * up + (REST - HIGH) * back + calm;
};

const RAYS = 36;
export type Ray = { nm: number; from: P2; to: P2; way: number; color: string };
export type View = { corners: P2[]; enter: P2; lamp: number; face: number; rays: Ray[] };
/** Prism, ray of the lamp and the fan in frame t. */
export const prismAt = (t: number): View => {
  const into = symmetric(545);
  // the ray turns towards the thick side (here: upwards), so the lamp shines down more steeply than the fan leaves
  const lamp = aimAt(t) + bendOf(into, 545);
  // the outer normal of the first face looks back at the lamp, `into` away from the ray
  const face = lamp + Math.PI - into;
  const second = face - (Math.PI * 2) / 3;
  const inner = SIDE / (2 * Math.sqrt(3));
  // every corner lies opposite to a face
  const corners = [0, 1, 2].map((q): P2 => { const a = face + (q * Math.PI * 2) / 3; return [CENTRE[0] - Math.cos(a) * inner * 2, CENTRE[1] - Math.sin(a) * inner * 2]; });
  const enter: P2 = [CENTRE[0] + Math.cos(face) * inner, CENTRE[1] + Math.sin(face) * inner];
  const [nx, ny] = [Math.cos(second), Math.sin(second)];
  const rays = Array.from({ length: RAYS }, (_, i): Ray => {
    const nm = 700 - (300 * i) / (RAYS - 1);
    const inside = lamp - (into - Math.asin(Math.sin(into) / indexOf(nm)));
    const far = ((CENTRE[0] + nx * inner - enter[0]) * nx + (CENTRE[1] + ny * inner - enter[1]) * ny) / (Math.cos(inside) * nx + Math.sin(inside) * ny);
    return { nm, from: enter, to: [enter[0] + Math.cos(inside) * far, enter[1] + Math.sin(inside) * far], way: lamp - bendOf(into, nm), color: colorOf(nm) };
  });
  return { corners, enter, lamp, face, rays };
};
