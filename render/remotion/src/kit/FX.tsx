import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { EASE, clamp } from "./motion";
import { COLORS } from "./theme";

/** A soft diagonal band of light that crosses the parent once (put it inside a card with overflow hidden). */
export const LightSweep: React.FC<{ start?: number; duration?: number; strength?: number }> = ({ start = 0, duration = 26, strength = 0.55 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + duration], [-0.4, 1.4], { ...clamp, easing: EASE.inOut });
  if (frame < start || frame > start + duration) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: `linear-gradient(105deg, transparent ${p * 100 - 18}%, rgba(255,255,255,${strength}) ${p * 100}%, transparent ${p * 100 + 18}%)`,
        mixBlendMode: "screen",
        zIndex: 5,
      }}
    />
  );
};

/** Expanding ring(s) that fade out — the "something happened here" signal. */
export const Ripple: React.FC<{ start?: number; size?: number; color?: string; rings?: number; isFilled?: boolean }> = ({
  start = 0,
  size = 160,
  color = COLORS.blue,
  rings = 2,
  isFilled = false,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: rings }).map((_, i) => {
        const p = interpolate(frame, [start + i * 6, start + i * 6 + 26], [0, 1], { ...clamp, easing: EASE.out });
        if (p <= 0 || p >= 1) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: size,
              height: size,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              borderRadius: "50%",
              border: isFilled ? undefined : `${Math.max(2, size * 0.025)}px solid ${color}`,
              background: isFilled ? color : undefined,
              opacity: (1 - p) * (isFilled ? 0.35 : 0.6),
              scale: String(0.6 + p * 1.1),
              pointerEvents: "none",
            }}
          />
        );
      })}
    </>
  );
};

/** Burst of small sparks from the centre of the parent: for a key number or the verdict. Deterministic. */
export const Sparks: React.FC<{ start?: number; count?: number; radius?: number; colors?: string[]; seed?: string }> = ({
  start = 0,
  count = 18,
  radius = 360,
  colors = [COLORS.blue, COLORS.yellow, COLORS.green, COLORS.red],
  seed = "s",
}) => {
  const frame = useCurrentFrame();
  const local = frame - start;
  if (local < 0 || local > 40) return null;
  const p = EASE.out(Math.min(1, local / 34));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center", justifyContent: "center" }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + random(`${seed}a${i}`) * 0.5;
        const r = radius * (0.55 + random(`${seed}r${i}`) * 0.6) * p;
        const sz = 10 + random(`${seed}z${i}`) * 16;
        const isElongated = i % 3 === 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: isElongated ? sz * 0.45 : sz,
              height: isElongated ? sz * 2.2 : sz,
              borderRadius: sz,
              background: colors[i % colors.length],
              translate: `${Math.cos(a) * r}px ${Math.sin(a) * r}px`,
              rotate: `${(a * 180) / Math.PI + 90}deg`,
              opacity: 1 - interpolate(local, [18, 40], [0, 1], clamp),
              scale: String(1 - p * 0.4),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Rays behind a hero number: slow-rotating soft light. */
export const Rays: React.FC<{ start?: number; size?: number; color?: string }> = ({ start = 0, size = 900, color = "rgba(31,111,235,0.10)" }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: EASE.out });
  return (
    <div
      style={{
        position: "absolute",
        width: size,
        height: size,
        left: "50%",
        top: "50%",
        marginLeft: -size / 2,
        marginTop: -size / 2,
        borderRadius: "50%",
        background: `repeating-conic-gradient(from ${frame * 0.4}deg, ${color} 0deg 8deg, transparent 8deg 24deg)`,
        maskImage: "radial-gradient(circle, black 20%, transparent 70%)",
        WebkitMaskImage: "radial-gradient(circle, black 20%, transparent 70%)",
        opacity: o,
        scale: String(0.7 + 0.3 * o),
        pointerEvents: "none",
      }}
    />
  );
};

/** Hand-drawn style underline that draws itself under the parent's content. */
export const Underline: React.FC<{ start?: number; width?: number; color?: string; thickness?: number }> = ({
  start = 0,
  width = 400,
  color = COLORS.yellow,
  thickness = 14,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + 14], [0, 1], { ...clamp, easing: EASE.inOut });
  const d = `M 4 ${thickness} Q ${width * 0.3} ${thickness * 0.2} ${width * 0.55} ${thickness * 0.9} T ${width - 4} ${thickness * 0.5}`;
  return (
    <svg width={width} height={thickness * 2} style={{ display: "block", overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

/** Check / cross that draws its strokes on (for list items and verdicts). */
export const DrawMark: React.FC<{ kind: "check" | "cross"; start?: number; size?: number; color?: string }> = ({ kind, start = 0, size = 60, color = "#fff" }) => {
  const frame = useCurrentFrame();
  const p1 = interpolate(frame, [start, start + 8], [0, 1], { ...clamp, easing: EASE.out });
  const p2 = interpolate(frame, [start + 5, start + 13], [0, 1], { ...clamp, easing: EASE.out });
  const sw = size * 0.16;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ overflow: "visible" }}>
      {kind === "check" ? (
        <path d="M4 12.5 L9.5 18 L20 6.5" fill="none" stroke={color} strokeWidth={sw / (size / 24)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p1} />
      ) : (
        <>
          <path d="M6 6 L18 18" fill="none" stroke={color} strokeWidth={sw / (size / 24)} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p1} />
          <path d="M18 6 L6 18" fill="none" stroke={color} strokeWidth={sw / (size / 24)} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p2} />
        </>
      )}
    </svg>
  );
};
