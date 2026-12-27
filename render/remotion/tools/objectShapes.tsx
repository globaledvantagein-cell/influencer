import React from "react";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { OBJECTS } from "../src/kit";
import { OwnIds } from "../src/kit/ownIds";

/** Contact sheets of the bare objects on nothing, 10 × 10 to a frame: what tools/buildObjectShapes.mjs measures. */
const NAMES = Object.keys(OBJECTS);
const PER_SHEET = 100;
const CELL = 200;
const STILL = 60; // most objects are complete two seconds after they appear
const Sheets: React.FC<{ names: string[] }> = ({ names }) => {
  const sheet = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(10, ${CELL}px)` }}>
      {names.slice(sheet * PER_SHEET, (sheet + 1) * PER_SHEET).map((name) => {
        const Draw = OBJECTS[name];
        return <svg key={name} width={CELL} height={CELL} viewBox="0 0 200 200" style={{ overflow: "hidden" }}><OwnIds><Draw t={STILL} /></OwnIds></svg>;
      })}
    </div>
  );
};
registerRoot(() => <Composition id="Shapes" component={Sheets} width={CELL * 10} height={CELL * 10} fps={30} durationInFrames={Math.ceil(NAMES.length / PER_SHEET)} defaultProps={{ names: NAMES }} />);
