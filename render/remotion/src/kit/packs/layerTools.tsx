import React from "react";

/**
 * Two small tools that keep an effect in ONE layer of Chrome, painted once per frame.
 *  - A group with `opacity` < 1 whose pieces stand far apart gets a layer for each piece, and everything drawn after it one more.
 *  - A `clipPath`, or any other cut that is not the page itself, makes Chrome paint the whole layer twice for every frame.
 */
type Box = readonly [x: number, y: number, width: number, height: number];

/** First thing in a group: invisible, as large as all of its pieces together, so they are painted into one layer. */
export const LayerFloor: React.FC<{ box: Box }> = ({ box: [x, y, width, height] }) => <rect x={x} y={y} width={width} height={height} fill="#FFFFFF" fillOpacity="0.003" stroke="none" />;

/** `children` seen only inside the outline `d`: they are its filling, not cut out by a clipPath. `box` holds the outline; `id` must be unique. */
export const CutOut: React.FC<{ id: string; d: string; box: Box; opacity?: string; children: React.ReactNode }> = ({ id, d, box: [x, y, width, height], opacity, children }) => (
  <>
    <pattern id={id} patternUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}><g transform={`translate(${-x} ${-y})`}>{children}</g></pattern>
    <path d={d} fill={`url(#${id})`} fillOpacity={opacity} stroke="none" />
  </>
);
