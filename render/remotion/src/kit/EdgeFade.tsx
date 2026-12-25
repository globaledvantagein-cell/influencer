import type { ReactNode } from "react";

/**
 * A window on things that pass by. What comes in or goes out at the left and right fades over `fade` units, so a tram,
 * a tree or a parcel is never cut off along a straight line.
 */
export const EdgeFade = ({ id, x = 4, y, width = 192, height, fade = 16, children }: { id: string; x?: number; y: number; width?: number; height: number; fade?: number; children: ReactNode }) => (
  <>
    <linearGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" x1={x} x2={x + width} y1="0" y2="0">
      {/* four stops a side: the fade itself starts and ends softly */}
      {([[0, 0], [0.3, 0.16], [0.7, 0.84], [1, 1]] as const).map(([p, o]) => <stop key={p} offset={(p * fade) / width} stopColor="#fff" stopOpacity={o} />)}
      {([[1, 1], [0.7, 0.84], [0.3, 0.16], [0, 0]] as const).map(([p, o]) => <stop key={p} offset={1 - (p * fade) / width} stopColor="#fff" stopOpacity={o} />)}
    </linearGradient>
    <mask id={id} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
      <rect x={x} y={y} width={width} height={height} fill={`url(#${id}-fade)`} />
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </>
);
