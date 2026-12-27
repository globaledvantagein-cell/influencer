/** The curves on a patient monitor, each over one beat or breath: `p` counts beats, any number. Height -1 to 1, up is plus. */
const bump = (p: number, at: number, wide: number) => Math.exp(-(((p - at) / wide) ** 2));
const partOf = (p: number) => p - Math.floor(p);

/** Heart current: small P wave, the sharp QRS spike, the round T wave. */
export const ecgAt = (beats: number) => {
  const p = partOf(beats);
  return 0.14 * bump(p, 0.2, 0.032) - 0.13 * bump(p, 0.315, 0.012) + bump(p, 0.345, 0.0155) - 0.27 * bump(p, 0.38, 0.0145) + 0.26 * bump(p, 0.6, 0.055);
};
/** Pulse at the finger: a quick rise and a slow fall with a second small hump. */
export const pulseAt = (beats: number) => {
  const p = partOf(beats - 0.42);
  return 1.3 * (p < 0.16 ? 0.5 - 0.5 * Math.cos((Math.PI * p) / 0.16) : Math.exp(-(p - 0.16) * 3.4) + 0.12 * bump(p, 0.46, 0.06) - (Math.exp(-0.84 * 3.4) * (p - 0.16)) / 0.84) - 0.6;
};
/** Breath: a calm wave, breathing out takes longer than breathing in. */
export const breathAt = (breaths: number) => { const p = partOf(breaths); return p < 0.4 ? -Math.cos((Math.PI * p) / 0.4) * 0.6 : Math.cos((Math.PI * (p - 0.4)) / 0.6) * 0.6; };
