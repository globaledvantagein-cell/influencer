import React from "react";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { OBJECTS } from "../src/kit";
import { OwnIds } from "../src/kit/ownIds";

/** All objects at one moment of their story, with room round them: what tools/checkSpill.mjs looks at. */
const NAMES = Object.keys(OBJECTS);
const [ACROSS, DOWN] = [16, 8];
const PER_SHEET = ACROSS * DOWN;
const SHEETS = Math.ceil(NAMES.length / PER_SHEET);
const MOMENTS = [...Array.from({ length: 16 }, (_, i) => i * 3 + 1), ...Array.from({ length: 24 }, (_, i) => 52 + i * 11)]; // ticks
const Sheet: React.FC<Record<string, unknown>> = () => {
  const frame = useCurrentFrame();
  const t = MOMENTS[Math.floor(frame / SHEETS)];
  const first = (frame % SHEETS) * PER_SHEET;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${ACROSS}, 120px)` }}>
      {NAMES.slice(first, first + PER_SHEET).map((name) => {
        const Draw = OBJECTS[name];
        return <svg key={name} width={120} height={160} viewBox="-20 -20 240 320" style={{ overflow: "hidden" }}><OwnIds><Draw t={t} /></OwnIds></svg>;
      })}
    </div>
  );
};
registerRoot(() => <Composition id="Spill" component={Sheet} width={ACROSS * 120} height={DOWN * 160} fps={30} durationInFrames={MOMENTS.length * SHEETS} defaultProps={{ names: NAMES, moments: MOMENTS, across: ACROSS, perSheet: PER_SHEET }} />);
