import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Background } from "./kit/Background";
import { Watermark } from "./kit/Brand";
import { Camera } from "./kit/Camera";
import { Captions } from "./kit/Captions";
import "./kit/fonts";
import { PRESENTATIONS, type TransitionName } from "./kit/transitions";
import { SCENES } from "./scenes/Scenes";
import type { SceneBase, VideoProps } from "./types";

/** Which transition leads INTO a scene: chosen by what the scene is, so motion has meaning. */
const transitionInto = (next: SceneBase, i: number): TransitionName => {
  if (next.type === "jobs") return "flap"; // the departure board drops in the jobs
  if (next.type === "stat" || next.type === "cta") return "zoom"; // big reveal
  if (next.type === "list" || next.type === "steps" || next.type === "bars") return "push";
  return i % 2 ? "lift" : "push";
};

/** Background mood follows the active scene. */
const LiveBackground: React.FC<{ scenes: SceneBase[] }> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const idx = scenes.reduce((acc, s, i) => (frame >= s.from ? i : acc), 0);
  return <Background accent={idx} />;
};

export const Video: React.FC<VideoProps> = (p) => {
  const short = p.format === "short";
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff" }}>
      <LiveBackground scenes={p.scenes} />
      <TransitionSeries>
        {p.scenes.flatMap((sc, i) => {
          const Scene = SCENES[sc.type];
          const parts = [];
          if (i > 0) {
            parts.push(
              <TransitionSeries.Transition
                key={`t${i}`}
                presentation={PRESENTATIONS[transitionInto(sc, i)]}
                timing={linearTiming({ durationInFrames: p.transition })}
              />,
            );
          }
          parts.push(
            <TransitionSeries.Sequence key={`s${i}`} name={`${i + 1}. ${sc.type}`} durationInFrames={sc.dur}>
              <Camera seed={`c${i}`} push={sc.type === "stat" ? 0.05 : 0.03}>
                <Scene s={sc} format={p.format} />
              </Camera>
            </TransitionSeries.Sequence>,
          );
          return parts;
        })}
      </TransitionSeries>
      <Watermark site={p.site} format={p.format} />
      <Captions pages={p.pages} bottom={short ? 420 : 70} size={short ? 60 : 46} maxWidth={short ? 900 : 1500} />
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
