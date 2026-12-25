import React from "react";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { OWN_OBJECT_FX } from "../src/kit/fxLists";
import { PACK_OBJECT_FX, PACK_SCENE_FX } from "../src/kit/packs/registry";

/** Every effect round an object, alone, with room round it: what tools/measureReach.mjs looks at. */
const NAMES = Object.keys({ ...OWN_OBJECT_FX, ...PACK_OBJECT_FX }).filter((name) => !(name in PACK_SCENE_FX)); // the others place themselves
const FX: Record<string, readonly [React.FC<{ size: number; start?: number; room?: number }>, number]> = { ...OWN_OBJECT_FX, ...PACK_OBJECT_FX };
const [ACROSS, DOWN, CELL, SIZE] = [8, 4, 240, 80];
const MOMENTS = [12, 24, 36, 50, 66, 84, 105, 130, 160, 200, 250]; // ticks
const SHEETS = Math.ceil(NAMES.length / (ACROSS * DOWN));
const Sheet: React.FC<Record<string, unknown>> = () => {
  const frame = useCurrentFrame();
  const sheet = Math.floor(frame / MOMENTS.length);
  const t = MOMENTS[frame % MOMENTS.length];
  const first = sheet * ACROSS * DOWN;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${ACROSS}, ${CELL}px)` }}>
      {NAMES.slice(first, first + ACROSS * DOWN).map((name) => {
        const [Effect] = FX[name];
        return (
          <div key={name} style={{ width: CELL, height: CELL, position: "relative", overflow: "hidden", isolation: "isolate" }}>
            <div style={{ position: "absolute", left: (CELL - SIZE) / 2, top: (CELL - SIZE) / 2, width: SIZE, height: SIZE }}><Effect start={frame - t} size={SIZE} room={6} /></div>
          </div>
        );
      })}
    </div>
  );
};
registerRoot(() => <Composition id="Reach" component={Sheet} width={ACROSS * CELL} height={DOWN * CELL} fps={30} durationInFrames={MOMENTS.length * SHEETS} defaultProps={{ names: NAMES, across: ACROSS, perSheet: ACROSS * DOWN, cell: CELL, size: SIZE, moments: MOMENTS.length }} />);
