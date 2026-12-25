import { noise2D } from "@remotion/noise";
import React from "react";
import { random } from "remotion";
import { feather } from "./speedTools";
import { COLORS } from "./theme";

/**
 * Camera shots (`"camera"` in cues.json). A real pinhole camera looks at three depths: the words (they are printed on the
 * lens and never move), the hero object, and the effect far behind it. A shot is only a path of the camera from one place
 * to another; how much each depth moves, grows and turns comes out of the perspective, as on a film set: a thing 2.6 times
 * as far away moves 2.6 times less. Lengths are counted in sizes of the hero object.
 */
export const CAMERAS = ["establishing", "closeUp", "macro", "dollyIn", "dollyOut", "tracking", "craneUp", "craneDown", "orbit", "dollyZoom", "oneTake"] as const;
export type CameraName = (typeof CAMERAS)[number];
export const isCameraName = (name: unknown): name is CameraName => CAMERAS.some((known) => known === name);

export type Pose = {
  x: number; // the camera beside its place, + = to the right
  y: number; // + = lower
  z: number; // how far it has moved in, as a part of its distance to the object
  zoom: number; // the lens
  yaw: number; // degrees round the object
  pitch: number; // degrees over it: below 0 it looks down on the object
  ahead: number; // how far the object itself stands beside the middle
  open: number; // aperture: 0 = everything is sharp, 1 = the far depth is soft
};
const REST: Pose = { x: 0, y: 0, z: 0, zoom: 1, yaw: 0, pitch: 0, ahead: 0, open: 0 };

/** Distance camera to object, in object sizes: a normal lens. */
export const DISTANCE = 2.6;
const BACK_DEPTH = 1.6; // the effect stands this many camera distances behind the object
const BACK_SWING = 0.58; // how far the far depth swings past when the camera goes round (a studio wall is bent, so less than in the open)
export const UNIT = 600; // px of one object size at the far depths

type Shot = { from: Partial<Pose>; to: Partial<Pose>; ticks: number };
/** `grow` = how much larger than its place the object may get before it touches the words or the brand mark. */
const shotOf = (name: Exclude<CameraName, "oneTake">, grow: number): Shot => {
  const near = grow / (1 + grow); // moved in so far, the object is exactly `grow` larger
  switch (name) {
    case "establishing": return { from: { z: -0.72, y: -0.16, pitch: -9 }, to: { open: 0.35 }, ticks: 135 };
    case "closeUp": return { from: { z: -0.14, yaw: -9, x: -0.05, open: 0.7 }, to: { z: near * 0.6, yaw: 4, x: 0.02, open: 1 }, ticks: 165 };
    case "macro": return { from: { x: -0.17, y: -0.15, z: -0.08, open: 1.2 }, to: { x: 0.1, y: 0.05, z: 0.06, open: 1.4 }, ticks: 190 };
    case "dollyIn": return { from: { z: -0.42, open: 0 }, to: { z: near, open: 0.9 }, ticks: 150 };
    case "dollyOut": return { from: { z: near, open: 1 }, to: { z: -0.3, open: 0 }, ticks: 150 };
    case "tracking": return { from: { x: -0.5, ahead: -0.44, yaw: -9, open: 0.4 }, to: { x: 0.5, ahead: 0.47, yaw: 7, open: 0.4 }, ticks: 170 };
    case "craneUp": return { from: { y: 0.15, z: -0.16, pitch: 20, open: 0.2 }, to: { pitch: -9, open: 0.4 }, ticks: 155 };
    case "craneDown": return { from: { y: -0.06, z: -0.3, pitch: -21, open: 0.2 }, to: { y: 0.02, pitch: 7, open: 0.4 }, ticks: 155 };
    case "orbit": return { from: { yaw: -27, z: -0.08, pitch: -4, open: 0.5 }, to: { yaw: 20, z: 0, open: 0.5 }, ticks: 175 };
    case "dollyZoom": return { from: { z: 0 }, to: { z: -0.95, open: 0.7 }, ticks: 140 };
  }
};
const blend = (a: Partial<Pose>, b: Partial<Pose>, p: number): Pose => {
  const pose = { ...REST };
  (Object.keys(REST) as (keyof Pose)[]).forEach((key) => { pose[key] = (a[key] ?? REST[key]) * (1 - p) + (b[key] ?? REST[key]) * p; });
  return pose;
};

export type ShotScene = {
  camera: CameraName;
  start: number; // when the camera sets off, ticks of the scene
  dur: number;
  from: number; // the scene's own start in the video
  takeFrom?: number; // oneTake: where in the video the take began
  isOpening: boolean;
  grow: number;
  tie: number; // 1 = the full move; less if the effect behind the object and the object belong together
  isBullet?: boolean; // time stands still: the camera goes a long way round
};
/** The moving camera at `t`. Frame 0 of the opening scene is the thumbnail: there it is still, and near its place. */
export const poseAt = (s: ShotScene, t: number): Pose => {
  const time = s.from + t;
  let pose: Pose;
  if (s.camera === "oneTake") {
    // one endless loop through the room, by the clock of the whole video: at a cut both scenes see the same camera
    const since = Math.max(0, time - (s.takeFrom ?? 0));
    const way = (since < 50 ? since ** 2 / 100 : since - 25) / 330; // rounds
    const [turn, nod] = [Math.sin(way * 2 * Math.PI), Math.sin(way * 4 * Math.PI)];
    pose = { ...REST, x: 0.3 * turn, ahead: 0.24 * turn, yaw: 13 * turn, y: 0.03 * nod, pitch: -5 * nod, z: (Math.cos(way * 2 * Math.PI) - 1) * 0.07, open: 0.3 * Math.min(1, since / 60) };
  } else {
    const { from, to, ticks } = shotOf(s.camera, s.grow);
    const end = Math.max(s.start + 45, Math.min(s.dur - 14, s.start + ticks));
    const p = feather((t - s.start) / (end - s.start));
    pose = blend(from, to, p);
    // the thumbnail wants a large object: the opening shot starts nearer to its place
    if (s.isOpening) pose = blend(pose, to.z !== undefined && s.camera === "dollyOut" ? from : { ...REST, open: pose.open, z: s.camera === "dollyZoom" ? pose.z : 0 }, 0.45 * (1 - p));
    if (s.isBullet) pose.yaw *= 1.15;
    if (s.camera === "dollyZoom") pose.zoom = 1 - pose.z; // the lens takes back what the dolly does
  }
  // a hand on the camera: slow, tiny, never quite still; it comes in softly
  const woken = Math.min(1, Math.max(0, t - (s.isOpening ? 0 : s.start)) / 75);
  const alive = woken * woken * (3 - 2 * woken);
  const sway = (what: string, slow: number) => noise2D(`shot-${what}`, time / slow, 0) * alive;
  pose.x += sway("x", 150) * 0.018;
  pose.y += sway("y", 170) * 0.012;
  pose.yaw += sway("yaw", 190) * 1.6;
  if (s.tie >= 1) return pose;
  return { ...blend(REST, pose, s.tie), open: pose.open * s.tie };
};

/* ------------------------------------------------------------------ what each depth sees */
/** The hero object: offsets in object sizes, scale, and its turn. */
export const heroView = (p: Pose, room: number) => {
  const scale = p.zoom / (1 - p.z);
  // seen from below the object stands higher in the picture, but it never reaches the mark: it comes nearer and nearer to it
  const slip = -p.y * scale;
  const free = Math.max(0.01, room + (1 - scale) * 0.5);
  return { x: (p.ahead - p.x) * scale, y: slip < 0 ? free * Math.tanh(slip / free) : slip, scale, yaw: p.yaw, pitch: p.pitch };
};
/** A point of the room (object sizes from the object's middle, z towards the camera) on the screen, in object sizes. */
export const project = (p: Pose, x: number, y: number, z: number) => {
  const [a, b] = [(p.yaw * Math.PI) / 180, (p.pitch * Math.PI) / 180];
  const x1 = x * Math.cos(a) + z * Math.sin(a);
  const z1 = -x * Math.sin(a) + z * Math.cos(a);
  const y2 = y * Math.cos(b) - z1 * Math.sin(b);
  const z2 = y * Math.sin(b) + z1 * Math.cos(b);
  const scale = (p.zoom * DISTANCE) / Math.max(0.5, DISTANCE * (1 - p.z) - z2);
  return { x: (x1 - (p.x - p.ahead * 0.5)) * scale, y: (y2 - p.y) * scale, z: z2, scale };
};
/** The far depth: a whole picture, in px. */
export const backView = (p: Pose) => {
  const far = 1 + BACK_DEPTH;
  const scale = (p.zoom * far) / (far - p.z);
  return {
    x: (-p.x / far - Math.sin((p.yaw * Math.PI) / 180) * BACK_SWING) * UNIT * scale,
    y: (-p.y / far + Math.sin((p.pitch * Math.PI) / 180) * BACK_SWING) * UNIT * scale,
    scale,
  };
};
const GROUND = 0.77; // scenery stands in the picture from here down
const FAR_BLUR = 4.5; // px at an aperture of 1

/**
 * The far depth as a style. It is made just large enough that its edges never come into the picture during the whole shot,
 * and it grows away from the middle of the words, so what kept clear of them still does. Scenery that stands on the lower edge
 * (`isGround`) grows from the ground instead and keeps its feet in the picture; its roofs rise, but only up to the words.
 */
export const backStyle = (s: ShotScene, t: number, picture: { width: number; height: number }, words: { x: number; middle: number; bottom: number; isGround?: boolean }, isLite: boolean): React.CSSProperties => {
  const { width, height } = picture;
  const viewAt = (moment: number) => { const v = backView(poseAt(s, moment)); return words.isGround ? { ...v, y: v.y * 0.35 } : v; };
  const lowest = words.isGround ? 0.9 * height : words.middle;
  let [base, most] = [1, 1];
  for (let i = 0; i <= 16; i++) {
    const v = viewAt((s.dur * i) / 16);
    const side = Math.min(words.x, width - words.x);
    const high = Math.min(lowest, height - lowest);
    base = Math.max(base, (1 + (Math.abs(v.x) + 14) / side) / v.scale, (1 + (Math.abs(v.y) + (words.isGround ? 5 : 14)) / high) / v.scale);
    most = Math.max(most, v.scale);
  }
  const grown = most * base;
  const from = words.isGround && grown > 1.01 ? Math.min(lowest, Math.max(words.middle, (grown * GROUND * height - words.bottom - 24) / (grown - 1))) : words.middle;
  const v = viewAt(t);
  const blur = isLite ? 0 : poseAt(s, t).open * FAR_BLUR;
  return {
    transform: `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) scale(${(v.scale * base).toFixed(4)})`,
    transformOrigin: `${words.x}px ${from.toFixed(1)}px`,
    filter: blur > 0.4 ? `blur(${blur.toFixed(2)}px)` : undefined,
  };
};

/* ------------------------------------------------------------------ air */
const AIR = [COLORS.yellow, COLORS.blueLight, "#F2A65A", "#A79BF0"];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/**
 * Dust in the air round the object: the eye reads depth from it, as the near specks pass faster than the far ones.
 * `side` = the ones behind the object, or the few in front of it (those stay over the object and never reach the words).
 */
export const Air: React.FC<{ pose: Pose; time: number; side: "far" | "near"; size: number; seed: string; count: number; room?: number; opacity?: number }> = ({ pose, time, side, size, seed, count, room = 0, opacity = 1 }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }, (_, i) => {
      const pick = (what: string) => random(`air-${seed}-${i}-${what}`);
      const isNear = side === "near";
      const angle = pick("angle") * 2 * Math.PI;
      const wide = isNear ? mix(0.25, 0.75, pick("wide")) : mix(0.5, 2.6, pick("wide"));
      const px = Math.sin(angle) * wide + Math.sin(time / mix(150, 260, pick("slow")) + i) * 0.05;
      const py = (isNear ? mix(-0.45, 0.3, pick("y")) : mix(-0.9, 1.6, pick("y"))) - Math.sin(time / mix(170, 300, pick("rise")) + i * 2) * 0.06;
      const at = project(pose, px, py, isNear ? Math.abs(Math.cos(angle)) * wide + 0.12 : -Math.abs(Math.cos(angle)) * wide - 0.12);
      // out of focus: wider and paler the further it is from the object
      const soft = Math.abs(at.z) * 0.011;
      const r0 = mix(0.006, 0.014, pick("r")) * at.scale;
      const r = r0 + soft;
      const edge = isNear ? Math.min(1, Math.max(0, (0.62 - Math.abs(at.x)) / 0.16)) * Math.min(1, Math.max(0, (0.44 - at.y) / 0.14)) * Math.min(1, Math.max(0, (at.y + 0.5 + room) / 0.12)) : 1;
      const alpha = Math.min(0.75, 0.24 + 0.55 * (r0 / r)) * edge * (0.75 + 0.25 * Math.sin(time / mix(40, 70, pick("glow")) + i));
      if (alpha < 0.01) return null;
      return <circle key={i} cx={(at.x * size).toFixed(2)} cy={(at.y * size).toFixed(2)} r={(r * 1.5 * size).toFixed(2)} fill={`url(#${seed}-air-${i % AIR.length})`} opacity={alpha.toFixed(3)} />;
    })}
  </g>
);
export const AirColours: React.FC<{ seed: string }> = ({ seed }) => (
  <defs>
    {AIR.map((color, i) => (
      <radialGradient key={color} id={`${seed}-air-${i}`}>
        <stop offset="0" stopColor={color} />
        <stop offset="0.45" stopColor={color} stopOpacity="0.85" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    ))}
  </defs>
);
