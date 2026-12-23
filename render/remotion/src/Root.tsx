import React from "react";
import { type CalculateMetadataFunction, Composition } from "remotion";
import demo from "./demo-props.json";
import type { VideoProps } from "./types";
import { FacebookCover, HighlightCover, type HighlightProps, Post, type PostProps } from "./posts";
import { Video } from "./Video";
import { Cover, type ThumbProps, Thumbnail } from "./thumbs/Thumbnail";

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
    <Composition
      id="Post"
      component={Post}
      width={1080}
      height={1350}
      fps={30}
      durationInFrames={90}
      defaultProps={
        {
          slide: { type: "cover", kicker: "This week", headline: "English-speaking jobs in", flap: "BERLIN", sub: "No German needed." },
          index: 0,
          total: 5,
          series: "Jobs of the Week",
          site: "englishjobsgermany.com",
        } as PostProps
      }
    />
    <Composition id="FacebookCover" component={FacebookCover} width={1640} height={624} fps={30} durationInFrames={90} />
    <Composition
      id="HighlightCover"
      component={HighlightCover}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={90}
      defaultProps={{ icon: "briefcase", label: "Jobs" } as HighlightProps}
    />
    <Composition id="Thumbnail" component={Thumbnail} width={1280} height={720} fps={30} durationInFrames={90} defaultProps={{ lines: ["€14.60"], size: 220, accent: "Minimum wage from 1 Jan 2027", icon: "euro", variant: "a" } as ThumbProps} />
    <Composition id="Cover" component={Cover} width={1080} height={1920} fps={30} durationInFrames={90} defaultProps={{ lines: ["€14.60"], size: 220, accent: "Minimum wage from 1 Jan 2027", icon: "euro", variant: "a" } as ThumbProps} />
  </>
);
