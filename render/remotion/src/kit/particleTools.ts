/** What the particle drawings share (VFX.tsx, particleDrawings.tsx). */
export type ParticleScene = { n: number; t: number; u: number; W: number; H: number; pick: (i: number, what: string) => number; x0: number; y0: number };

/** |v| without the corner at 0: what tumbles goes softly through the moment in which it shows only its edge. */
export const softAbs = (v: number, edge = 0.16) => Math.sqrt(v * v + edge * edge) / Math.sqrt(1 + edge * edge);
/** The clock of a slow-motion camera: a thrown thing starts from rest, then runs at `tempo` of its real speed. */
export const slowAge = (age: number, tempo: number, wake = 10) => (age <= 0 ? 0 : tempo * (age < wake ? (age * age) / (2 * wake) : age - wake / 2));

/** Thrown into the air it slows down towards its falling speed: exact for any frame, nothing is simulated step by step. */
export const flight = (age: number, v0x: number, v0y: number, fall: number, slow: number, wind = 0) => {
  const k = slow * (1 - Math.exp(-age / slow));
  return { x: wind * age + (v0x - wind) * k, y: fall * age + (v0y - fall) * k };
};

/** A mask (CSS `maskImage`): what drifts across the site name melts away softly in front of it, so the name stays readable. */
export const clearOfName = (W: number, H: number) => {
  const name = W > H ? { x: W - 310, y: 82 } : { x: W / 2, y: 227 }; // where Brand.tsx puts the watermark
  return `radial-gradient(330px 92px at ${name.x}px ${name.y}px, transparent 58%, #000 100%)`;
};
