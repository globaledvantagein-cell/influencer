import React from "react";
import { type CalculateMetadataFunction, Composition } from "remotion";
import demo from "./demo-props.json";
import type { VideoProps } from "./types";
import { Video } from "./Video";

/**
 * Data-driven template: every video is the same component with different props
 * (written by render/pipeline/remotion_props.py). Duration and fps come from the props.
 */
const fromProps: CalculateMetadataFunction<VideoProps> = ({ props }) => ({
  durationInFrames: props.durationInFrames,
  fps: props.fps,
});

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Short"
      component={Video}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={900}
      defaultProps={demo as unknown as VideoProps}
      calculateMetadata={fromProps}
    />
    <Composition
      id="Long"
      component={Video}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={900}
      defaultProps={{ ...(demo as unknown as VideoProps), format: "long" as const }}
      calculateMetadata={fromProps}
    />
  </>
);
