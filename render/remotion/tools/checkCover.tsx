import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { OWN_OBJECT_FX, OWN_SCENE_FX } from "../src/kit/fxLists";
import { PACK_OBJECT_FX, PACK_SCENE_FX } from "../src/kit/packs/registry";
import { PARTICLES } from "../src/kit/VFX";
import type { VideoProps } from "../src/types";
import { Video } from "../src/Video";

/** Every effect in the scenes it is used in, at a few moments: what tools/checkCover.mjs looks at. */
const FPS = 30;
const SECONDS = 7;
const MOMENTS = [0.7, 1.7, 3.4, 6.3]; // s
const EMPTY = { type: "hook", headline: "" };
const SCENES = [
  { type: "hook", headline: "Applying via *uni-assist?*", icon: "university", flap: "€75" },
  { type: "hook", headline: "You need *this* first", icon: "passport" },
  { type: "quote", text: "German is not needed for *every* job", icon: "language" },
  { type: "stat", value: "1,240", label: "English-speaking jobs", sub: "on englishjobsgermany.com", icon: "euro" },
];
const NAMES = [...new Set([...Object.keys({ ...OWN_OBJECT_FX, ...PACK_OBJECT_FX, ...OWN_SCENE_FX, ...PACK_SCENE_FX }), ...PARTICLES, "glow", "streak", "shockwave", "reflection", "motionBlur", "trail"])];
type Job = { name: string; scene: number; isWords?: boolean };
/** First the empty page, then per scene the page without an effect and its words alone, then the effects. */
const jobsOf = (names: string[]): Job[] => [
  { name: "none", scene: -1 },
  ...SCENES.flatMap((_, scene) => [{ name: "none", scene }, { name: "none", scene, isWords: true }]),
  ...names.flatMap((name) => SCENES.map((_, scene) => ({ name, scene }))),
];
const propsOf = ({ name, scene }: Job, isLong: boolean) => ({
  id: "cover", format: isLong ? "long" : "short", fps: FPS, durationInFrames: FPS * SECONDS, transition: 0, audio: null, site: "englishjobsgermany.com",
  scenes: [{ ...(scene < 0 ? EMPTY : SCENES[scene]), vfx: name, from: 0, dur: FPS * SECONDS, items: [], enter: 0 }],
  captions: [], pages: [], words: [], showCaptions: false,
}) as unknown as VideoProps;

/** An effect that crashes turns the picture black; the rest goes on. */
class Net extends React.Component<{ children: React.ReactNode }, { isBroken: boolean }> {
  state = { isBroken: false };
  static getDerivedStateFromError = () => ({ isBroken: true });
  render() { return this.state.isBroken ? <div style={{ position: "absolute", inset: 0, background: "#000" }} /> : this.props.children; }
}
const Sheet: React.FC<{ names: string[] }> = ({ names }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const n = Math.floor(frame / MOMENTS.length);
  const job = jobsOf(names)[n];
  return (
    <Freeze frame={Math.round(MOMENTS[frame % MOMENTS.length] * FPS)}>
      {job.isWords && <style>{"[data-scene-object] { visibility: hidden }"}</style>}
      <Net key={n}><Video {...propsOf(job, width > height)} /></Net>
    </Freeze>
  );
};
const Cover: React.FC<{ id: string; width: number; height: number }> = (size) => (
  <Composition
    {...size}
    component={Sheet}
    fps={FPS}
    durationInFrames={1}
    defaultProps={{ names: NAMES }}
    calculateMetadata={({ props }) => ({ durationInFrames: jobsOf(props.names).length * MOMENTS.length })}
  />
);
registerRoot(() => <><Cover id="CoverShort" width={1080} height={1920} /><Cover id="CoverLong" width={1920} height={1080} /></>);
