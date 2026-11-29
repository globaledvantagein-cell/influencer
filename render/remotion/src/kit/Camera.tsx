import { noise2D } from "@remotion/noise";
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp } from "./motion";

/**
 * A virtual camera around a scene: a slow push-in over the scene's length plus a tiny hand-held drift.
 * Makes still layouts feel filmed instead of placed. `push` = total zoom (0.035 = 3.5 %).
 */
export const Camera: React.FC<{ children: React.ReactNode; push?: number; drift?: number; seed?: string }> = ({
  children,
  push = 0.035,
  drift = 6,
  seed = "cam",
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = interpolate(frame, [0, durationInFrames], [1, 1 + push], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const dx = noise2D(`${seed}x`, frame / 90, 0) * drift;
  const dy = noise2D(`${seed}y`, frame / 110, 4) * drift;
  return (
    <AbsoluteFill style={{ scale: String(s), translate: `${dx}px ${dy}px`, transformOrigin: "50% 45%" }}>
      {children}
    </AbsoluteFill>
  );
};
