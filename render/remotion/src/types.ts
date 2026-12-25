/** Props written by render/pipeline/remotion_props.py from cues.json + words.json. All times in frames of `fps`; Video.tsx turns
    those of a scene into ticks of 1/30 s before a scene component sees them. */

import type { MaskShape } from "./kit/transitions-seamless";

export type Word = { t: string; s: number; e: number }; // spoken token, start/end frame

export type SceneBase = {
  type: "hook" | "stat" | "list" | "steps" | "jobs" | "compare" | "bars" | "salary" | "image" | "quote" | "cta";
  from: number; // absolute frame where the scene starts entering
  dur: number; // frames in its TransitionSeries.Sequence (includes the transition overlap)
  items: number[]; // frames (relative to scene start) when each item should appear
  enter: number; // frame (relative) when the transition into this scene has finished
  transition_in?: string; // asks for one transition by name; without it Video.tsx picks one
  transition_shape?: MaskShape; // the opening of `maskReveal`
  icon_from?: number; // starts the object's story at this frame, e.g. 165 = the flock forms its pin
  icon_speed?: number; // story frames per film frame, 0.25 to 3
  leave?: [number, number]; // set by Video.tsx: from when to when the scenery melts away before the whole scene moves off
  vfx?: string; // asks for one effect by name (see VfxName in scenes/Scenes.tsx)
  camera?: string; // asks for one camera shot by name (CAMERAS in kit/cameraShots.tsx); "none" ends a oneTake
  speed?: string; // how time runs for the object and its effect (SPEEDS in kit/speedTools.ts)
  speed_at?: number; // 0 to 1: where in the scene the slow part or the stop comes
  look?: string | string[]; // one or several looks (LOOKS in kit/looks.tsx)
  look_mood?: string; // colours of the look `grade`: tealOrange, golden, blueHour
  // the cues.json fields for this scene type:
  [key: string]: unknown;
};

export type Caption = { text: string; startMs: number; endMs: number; timestampMs: number | null; confidence: number | null };

export type CaptionPage = { startMs: number; endMs: number; tokens: { text: string; fromMs: number; toMs: number }[] };

export type VideoProps = {
  id: string;
  format: "short" | "long";
  fps: number;
  durationInFrames: number;
  transition: number; // frames of each scene transition
  audio: string | null; // path inside public/
  site: string;
  scenes: SceneBase[];
  captions: Caption[]; // per word (for tools that want raw captions)
  pages: CaptionPage[]; // grouped for display
  showCaptions?: boolean; // burned-in subtitles; off by default (owner's decision)
  words: Word[];
  vfx?: "full" | "lite" | "off"; // film look and effects of the scenes; "full" by default
};
