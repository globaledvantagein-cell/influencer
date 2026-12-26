import React from "react";
import { INK } from "../vfxTools";
import { BUILDINGS, type BuildingKey } from "./pack32Landmarks";
import { n2, n3, poly } from "./pack32Tools";

/** One building with its ink outline. `s` = pixels per metre, `line` = outline in pixels; the lines inside are thinner in the same measure. `up` = how far it has grown. */
export const BuildingView = React.memo<{ name: BuildingKey; s: number; line?: number; x?: number; y?: number; up?: number }>(({ name, s, line = 4, x = 0, y = 0, up = 1 }) => {
  const { outline, fill, parts } = BUILDINGS[name];
  const shape = poly(outline);
  const inner = (width = 1.6) => n2((width * line) / 5 / s);
  return (
    <g transform={`translate(${n2(x)} ${n2(y)}) scale(${n3(s)} ${n3(s * up)})`}>
      <path d={shape} fill={fill} />
      {parts.map((part, i) => <path key={i} d={part.d} fill={part.fill ?? "none"} stroke={part.line} strokeWidth={part.line ? inner(part.width) : undefined} />)}
      <path d={shape} fill="none" stroke={INK} strokeWidth={n2(line / s)} />
    </g>
  );
});
BuildingView.displayName = "BuildingView";
