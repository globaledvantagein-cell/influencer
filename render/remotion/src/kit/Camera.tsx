import { pageClip, useKitConfig, useKitFrame, WholePage } from "./clock";
import { noise2D } from "@remotion/noise";
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { clamp, EASE } from "./motion";
import { STEADY } from "./seamlessTools";

const LANDING_SCALE = 0.012; // how much larger a scene starts before it settles
const LANDING_FRAMES = 42; // a little longer than the transition, so the settle outlives it
const DRIFT_RAMP_FRAMES = 40; // drift fades in, so frame 0 of a scene has no offset

/**
 * A virtual camera around a scene, operated like a person would:
 *  - an eased push-in over the whole scene (soft start, soft end, never a linear creep);
 *  - a tiny slow drift that fades in after the scene has landed;
 *  - with `hasLanding`, a small counter-move at the start so the scene "lands" after its transition.
 * `push` = total zoom (0.035 = 3.5 %). At frame 0 without `hasLanding` the scene is exactly at rest
 * (scale 1, no offset): that is the thumbnail frame.
 */
export const Camera: React.FC<{
  children: React.ReactNode;
  push?: number;
  drift?: number;
  seed?: string;
  hasLanding?: boolean;
}> = ({ children, push = 0.035, drift = 5, seed = "cam", hasLanding = false }) => {
  const frame = useKitFrame();
  const { durationInFrames, width, height } = useKitConfig();
  const pushIn = interpolate(frame, [0, durationInFrames], [0, push], { ...clamp, easing: EASE.camera });
  const landing = hasLanding
    ? LANDING_SCALE * (1 - interpolate(frame, [0, LANDING_FRAMES], [0, 1], { ...clamp, easing: EASE.out }))
    : 0;
  const driftRamp = interpolate(frame, [0, DRIFT_RAMP_FRAMES], [0, 1], { ...clamp, easing: EASE.inOut });
  const dx = noise2D(`${seed}x`, frame / 120, 0) * drift * driftRamp;
  const dy = noise2D(`${seed}y`, frame / 150, 4) * drift * driftRamp;
  return (
    <AbsoluteFill
      style={{
        // letters move by parts of a pixel, instead of hopping from one whole pixel to the next
        transform: STEADY,
        scale: String(1 + pushIn + landing),
        translate: `${dx.toFixed(3)}px ${dy.toFixed(3)}px`,
        // grows from the lower edge of the site name, so what stands close below it never moves up into it
        transformOrigin: `50% ${width > height ? 120 : 268}px`,
      }}
    >
      <AbsoluteFill style={pageClip}>
        <WholePage />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
