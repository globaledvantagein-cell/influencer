import React from "react";
import { type CalculateMetadataFunction, Composition, registerRoot } from "remotion";
import { SceneObject, TimeWarp } from "../src/kit";

/** Objects on a plain page, one row each, one column per moment (seconds after the object appeared): what tools/showObjects.mjs photographs. */
type SheetProps = { names: string[]; moments: number[]; cell: number; crop: [x: number, y: number, size: number]; page: string };
const Sheet: React.FC<SheetProps> = ({ names, moments, cell, crop: [x, y, size], page }) => {
  const scale = cell / size; // px per unit of the artboard
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${moments.length}, ${cell}px)`, background: page }}>
      {names.flatMap((name) => moments.map((at) => (
        <div key={`${name}-${at}`} style={{ position: "relative", width: cell, height: cell, overflow: "hidden", boxShadow: "inset 0 0 0 1px #B8C0D0" }}>
          <div style={{ position: "absolute", left: -x * scale, top: -y * scale }}><TimeWarp warp={() => at * 30}><SceneObject name={name} size={200 * scale} /></TimeWarp></div>
          <div style={{ position: "absolute", left: 6, bottom: 4, font: "14px sans-serif", color: "#5A6885" }}>{name} {at} s</div>
        </div>
      )))}
    </div>
  );
};
const measure: CalculateMetadataFunction<SheetProps> = ({ props }) => ({ width: props.cell * props.moments.length, height: props.cell * props.names.length });
const START: SheetProps = { names: ["passport"], moments: [6], cell: 400, crop: [-20, -20, 240], page: "#F3EEE9" };
registerRoot(() => <Composition id="Objects" component={Sheet} width={400} height={400} fps={60} durationInFrames={1} defaultProps={START} calculateMetadata={measure} />);
