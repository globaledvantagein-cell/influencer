/** What the particle drawings share (VFX.tsx, particleDrawings.tsx). */
export type ParticleScene = { n: number; t: number; u: number; W: number; H: number; pick: (i: number, what: string) => number; x0: number; y0: number };

/** Thrown into the air it slows down towards its falling speed: exact for any frame, nothing is simulated step by step. */
export const flight = (age: number, v0x: number, v0y: number, fall: number, slow: number, wind = 0) => {
  const k = slow * (1 - Math.exp(-age / slow));
  return { x: wind * age + (v0x - wind) * k, y: fall * age + (v0y - fall) * k };
};
