/** A calm flame that stands on the point (x, y): blue foot, yellow body, pale heart. It is about 15 units high at size 1. */
export const Flame = ({ x, y, size, lean, stretch }: { x: number; y: number; size: number; lean: number; stretch: number }) => {
  const h = 15.5 * size * stretch;
  const w = 3.7 * size ** 0.7;
  const bend = lean * 2.6 * size;
  const drop = (kw: number, kh: number, up = 0) => { const [ww, hh] = [w * kw, h * kh]; return `M0 ${-up} C${-ww * 1.25} ${-up - hh * 0.12} ${-ww * 1.1 + bend * 0.2} ${-up - hh * 0.5} ${bend * kh} ${-up - hh} C${ww * 1.1 + bend * 0.2} ${-up - hh * 0.5} ${ww * 1.25} ${-up - hh * 0.12} 0 ${-up} Z`; };
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      <path d={drop(1, 1)} fill="#FFA928" stroke="#D9731A" strokeWidth={1.3 * Math.min(1, size * 1.6)} strokeLinejoin="round" />
      <path d={drop(0.74, 0.78, h * 0.03)} fill="#FFD75A" />
      <path d={drop(0.46, 0.52, h * 0.09)} fill="#FFF8DC" />
      <path d={`M${-w * 0.62} ${-h * 0.07} C${-w * 0.4} ${h * 0.04} ${w * 0.4} ${h * 0.04} ${w * 0.62} ${-h * 0.07} C${w * 0.3} ${-h * 0.13} ${-w * 0.3} ${-h * 0.13} ${-w * 0.62} ${-h * 0.07} Z`} fill="#5C8DF0" opacity="0.75" />
    </g>
  );
};
