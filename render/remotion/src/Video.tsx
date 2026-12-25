import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Background, Camera, Captions, deriveFilm, FilmProvider, getPresentation, Grain, isTransitionName, pickCameras, SCENE_LEAD, SEAMLESS, SEAMLESS_LEAD, SoftBlurs, type TransitionName, toTicks, VfxLite, Vignette, Watermark } from "./kit";
import "./kit/fonts"; // loads the brand fonts before the first frame
import { placeOf, SCENES } from "./scenes";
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

/** One transition per scene (index 0 is unused). Two in a row never match, unless the scenes ask for them (`transition_in`). */
const pickTransitions = (scenes: SceneBase[], cameras: ReturnType<typeof pickCameras>): TransitionName[] => {
  const names: TransitionName[] = [];
  scenes.forEach((scene, i) => {
    if (isTransitionName(scene.transition_in)) {
      names.push(scene.transition_in);
      return;
    }
    // one take: the camera goes on through the cut and only its focus changes
    if (cameras[i].name === "oneTake" && cameras[i - 1]?.name === "oneTake") {
      names.push("rackFocus");
      return;
    }
    const name = transitionInto(scene, i);
    const isRepeat = i > 1 && name === names[i - 1];
    names.push(isRepeat ? (name === "lift" ? "slide" : "lift") : name);
  });
  return names;
};

/** The whole old scene moves off with nothing under or in front of it: its scenery has to be gone by then. */
const MOVES_FREELY: TransitionName[] = ["lift", "push", "slide", "zoom", "smashCut", "zoomThrough", "whipPan", "whipTilt", "cameraRoll"];

/**
 * What a scene component gets: all its times in ticks of 1/30 s (the pipeline counts in frames of the video). Its content
 * starts before the transition is over, so no frame is empty: under a hidden cut the next scene is seen from the middle on
 * and has to be standing by then; in the other transitions its words arrive while it comes in.
 */
const toScene = (scene: SceneBase, name: TransitionName, next: TransitionName | undefined, i: number, video: VideoProps): SceneBase => {
  const { fps } = video;
  const length = toTicks(video.transition, fps);
  const end = toTicks(scene.dur, fps) - length;
  const leave: SceneBase["leave"] = next && MOVES_FREELY.includes(next) ? [end - 0.25 * length, end + 0.3 * length] : undefined;
  const lead = i === 0 ? 0 : name in SEAMLESS ? SEAMLESS_LEAD : SCENE_LEAD;
  return { ...scene, leave, from: toTicks(scene.from, fps), dur: toTicks(scene.dur, fps), items: scene.items.map((at) => toTicks(at, fps)), enter: toTicks(scene.enter, fps) - lead };
};

/** Background mood follows the active scene. */
const LiveBackground: React.FC<{ scenes: SceneBase[] }> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const idx = scenes.reduce((acc, s, i) => (frame >= s.from ? i : acc), 0);
  return <Background accent={idx} />;
};

const GRAIN = 0.6; // very light; the background has a still grain of its own already

export const Video: React.FC<VideoProps> = (p) => {
  const vfx = p.vfx ?? "full";
  const cameras = pickCameras(p.scenes.map((s) => ({ ...s, from: toTicks(s.from, p.fps) })));
  const transitions = pickTransitions(p.scenes, cameras);
  const hasHiddenCut = transitions.some((name) => name in SEAMLESS);
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff" }}>
      <SoftBlurs />
      <LiveBackground scenes={p.scenes} />
      {/* the film look lies on the background only: text and objects keep their clean edges */}
      {vfx !== "off" && (
        <>
          <Vignette />
          <Grain lite={vfx === "lite"} intensity={GRAIN} />
        </>
      )}
      {/* hidden cuts stack things in front of a scene: with a layer of their own the brand mark still stays on top */}
      <TransitionSeries style={hasHiddenCut ? { isolation: "isolate" } : undefined}>
        {p.scenes.flatMap((sc, i) => {
          const Scene = SCENES[sc.type];
          const s: SceneBase = { ...toScene(sc, transitions[i], transitions[i + 1], i, p), ...(vfx === "off" ? { vfx: "none", look: undefined } : {}) };
          const film = deriveFilm(s, cameras[i], p.format, placeOf(s, p.format));
          const isFilmed = film?.shot !== undefined; // then the camera moves the object and the depth behind it, not the words
          const parts = [];
          if (i > 0) {
            parts.push(
              <TransitionSeries.Transition
                key={`t${i}`}
                presentation={getPresentation(transitions[i], sc.transition_shape)}
                timing={linearTiming({ durationInFrames: p.transition })}
              />,
            );
          }
          parts.push(
            <TransitionSeries.Sequence key={`s${i}`} name={`${i + 1}. ${sc.type}`} durationInFrames={sc.dur}>
              {/* the first scene has no landing move: frame 0 is the thumbnail and must be at rest */}
              <Camera seed={`c${i}`} push={isFilmed ? 0 : sc.type === "stat" ? 0.05 : 0.03} drift={isFilmed ? 0 : undefined} hasLanding={i > 0 && !isFilmed}>
                <VfxLite.Provider value={vfx === "lite"}>
                  <FilmProvider value={film}>
                    <Scene s={s} format={p.format} />
                  </FilmProvider>
                </VfxLite.Provider>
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
