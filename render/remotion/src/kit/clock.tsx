import React, { createContext, useContext } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * The kit's clock. Every time in the kit is counted in TICKS of 1/30 second, whatever frame rate the video has: at 60 fps
 * the clock moves on by half a tick per frame, so every movement has the same speed at 30 and at 60 fps and is drawn at
 * its true in-between moments. Never call `useCurrentFrame` or read `fps` in the kit: use these two hooks.
 * A tick is a fraction (12.5): look things up in a table with `between`, never with `table[t]` or `Math.floor(t)`.
 */
export const TICKS_PER_SECOND = 30;
/** Seconds to ticks, for writing times the way people say them: `sec(0.8)`. */
export const sec = (seconds: number) => seconds * TICKS_PER_SECOND;
/** Frames of the video (props of the pipeline) to ticks. */
export const toTicks = (frames: number, fps: number) => (frames * TICKS_PER_SECOND) / fps;

/** What the pieces of a scene see as the time: normally the frame, but see `Shutter` and `TimeWarp`. */
type Clock = (ticks: number) => number;
const same: Clock = (ticks) => ticks;
const ClockContext = createContext<Clock>(same);

/** The time in ticks since the start of the sequence. */
export const useKitFrame = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return useContext(ClockContext)(toTicks(frame, fps));
};

/** Size of the picture, and its length in ticks. `fps` is the rate of the kit's clock: what `spring()` has to be told. */
export const useKitConfig = () => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  return { width, height, fps: TICKS_PER_SECOND, durationInFrames: toTicks(durationInFrames, fps) };
};

/** Runs everything inside on another time: slow motion, a freeze, a speed ramp. `warp` gets and gives ticks. */
export const TimeWarp: React.FC<{ warp: Clock; children: React.ReactNode }> = ({ warp, children }) => {
  const outer = useContext(ClockContext);
  return <ClockContext.Provider value={(ticks) => warp(outer(ticks))}>{children}</ClockContext.Provider>;
};

/** A value between two entries of a table that was worked out tick by tick. */
export const between = (table: ArrayLike<number>, t: number): number => {
  const at = Math.min(table.length - 1, Math.max(0, t));
  const i = Math.floor(at);
  const next = table[Math.min(table.length - 1, i + 1)];
  return table[i] + (next - table[i]) * (at - i);
};

/**
 * An invisible page as the first thing in a layer. Chrome gives scattered pieces a layer each, and blending those in is most of the work
 * of a frame; if the layer is as large as the page from the start, they are all painted into it. It also keeps the layer on the same dots.
 */
export const WholePage: React.FC = () => <div style={{ position: "absolute", inset: -PAGE_SPARE, backgroundColor: "rgb(255 255 255 / 0.003)" }} />;
export const PAGE_SPARE = 40; // px beyond the page, for a camera that moves
/** For the camera: cuts off what nobody sees; pieces that reach out further than the invisible page would get a layer of their own again. */
export const pageClip: React.CSSProperties = { overflow: "clip", overflowClipMargin: PAGE_SPARE };

/* ------------------------------------------------------------------ motion blur */
/** How long the shutter is open, as a part of one frame: 0.9 is the softest that still looks like a camera at 60 fps. */
export const SHUTTER = 0.9;
// How much each of the five pictures counts, in 255ths: a shutter opens and closes softly. The sum is exactly 255, and as the
// parts are not equal, their rounding errors do not add up to a visible step in flat colours.
const WEIGHTS = [29, 55, 87, 53, 31];

/**
 * What a camera records while its shutter is open: everything inside is drawn at five moments of the same frame and the
 * pictures are averaged. The smear is as long as the way a thing moves in that time, so it fades to nothing by itself
 * before the thing stands still. `open` = 0 to 1, how far it is open. Costs five drawings: only while something is fast. Never
 * around text.
 */
export const Shutter: React.FC<{ open: number; children: React.ReactNode }> = ({ open, children }) => {
  const { fps } = useVideoConfig();
  const outer = useContext(ClockContext);
  const time = toTicks(SHUTTER, fps) * Math.min(1, open);
  // standing still it is drawn as one layer of the same kind: otherwise every edge moves by a part of a pixel when the shutter opens
  const pictures = open > 0 ? WEIGHTS.map((weight, i) => ({ share: weight / 255, late: (i / (WEIGHTS.length - 1) - 0.5) * time })) : [{ share: 1, late: 0 }];
  return (
    <AbsoluteFill style={{ isolation: "isolate" }}>
      {pictures.map(({ share, late }, i) => (
        <AbsoluteFill key={i} style={{ opacity: share, mixBlendMode: "plus-lighter" }}>
          <WholePage />
          {/* late first, then the speed of the scene: in slow motion the smear is short too */}
          <ClockContext.Provider value={(ticks) => outer(ticks + late)}>{children}</ClockContext.Provider>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
