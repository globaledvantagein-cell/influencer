import { trace, type Spot } from "./homeSpace";
import { PAPER } from "./objectStyle";
import { Own } from "./ownIds";

const { sin, PI } = Math;
const STEPS = Array.from({ length: 25 }, (_, i) => i / 24);

/** One soft thread of steam that rises from a place on the artboard; it has no end one could see, neither below nor above. */
export const Steam = ({ id, from: [x, y], high, power, t, wide = 2.6, tone = PAPER }: { id: string; from: Spot; high: number; power: number; t: number; wide?: number; tone?: string }) => {
  if (power <= 0.01) return null;
  const middle = (s: number) => x + sin(s * 4.6 - t / 14 + x) * (0.5 + high * 0.13 * s) + s * high * 0.08;
  const half = (s: number) => 0.4 + wide * sin(PI * s ** 0.8);
  return (
    <>
      <Own.linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y - high}>
        <stop offset="0" stopColor={tone} stopOpacity="0" />
        <stop offset="0.35" stopColor={tone} stopOpacity={0.85 * power} />
        <stop offset="1" stopColor={tone} stopOpacity="0" />
      </Own.linearGradient>
      <Own.path d={trace([...STEPS.map((s): Spot => [middle(s) - half(s), y - s * high]), ...STEPS.map((s): Spot => [middle(s) + half(s), y - s * high]).reverse()])} fill={`url(#${id})`} />
    </>
  );
};
