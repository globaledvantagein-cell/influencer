import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Background, Camera, Captions, PRESENTATIONS, type TransitionName, Watermark } from "./kit";
import "./kit/fonts"; // loads the brand fonts before the first frame
import { SCENES } from "./scenes";
import type { SceneBase, VideoProps } from "./types";

/** Which transition leads INTO a scene: chosen by what the scene is, so motion has meaning. */
const transitionInto = (next: SceneBase, i: number): TransitionName => {
  const type: string = next.type;
  if (type === "jobs") return "flap"; // the departure board drops in the jobs
  if (type === "stat" || type === "cta") return "zoom"; // big reveal: dolly in
  if (type === "list" || type === "steps") return "push"; // the next point comes up from below
  if (type === "bars" || type === "salary") return "wipe"; // data: a sign slides across
  if (type === "compare") return "slide"; // the other side
  return i % 2 ? "lift" : "slide";
};

/** One transition per scene (index 0 is unused). Two in a row never match. */
const pickTransitions = (scenes: SceneBase[]): TransitionName[] => {
  const names: TransitionName[] = [];
  scenes.forEach((scene, i) => {
    const name = transitionInto(scene, i);
    const isRepeat = i > 1 && name === names[i - 1];
    names.push(isRepeat ? (name === "lift" ? "slide" : "lift") : name);
  });
  return names;
};

/** Background mood follows the active scene. */
const LiveBackground: React.FC<{ scenes: SceneBase[] }> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const idx = scenes.reduce((acc, s, i) => (frame >= s.from ? i : acc), 0);
  return <Background accent={idx} />;
};

export const Video: React.FC<VideoProps> = (p) => {
  const transitions = pickTransitions(p.scenes);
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
                presentation={PRESENTATIONS[transitions[i]]}
                timing={linearTiming({ durationInFrames: p.transition })}
              />,
            );
          }
          parts.push(
            <TransitionSeries.Sequence key={`s${i}`} name={`${i + 1}. ${sc.type}`} durationInFrames={sc.dur}>
              {/* the first scene has no landing move: frame 0 is the thumbnail and must be at rest */}
              <Camera seed={`c${i}`} push={sc.type === "stat" ? 0.05 : 0.03} hasLanding={i > 0}>
                <Scene s={sc} format={p.format} />
              </Camera>
            </TransitionSeries.Sequence>,
          );
          return parts;
        })}
      </TransitionSeries>
      <Watermark site={p.site} format={p.format} />
      {/* Burned-in subtitles are off by default (owner, 6 Dec 2026): config/channel.json video.burned_captions. */}
      {p.showCaptions && <Captions pages={p.pages} bottom={p.format === "short" ? 420 : 70} size={p.format === "short" ? 60 : 46} maxWidth={p.format === "short" ? 900 : 1500} />}
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
