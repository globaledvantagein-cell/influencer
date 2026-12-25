import { useKitFrame } from "./clock";
import React from "react";
import { AbsoluteFill, interpolate, random } from "remotion";
import { EASE, clamp } from "./motion";
import { COLORS } from "./theme";

/** A soft diagonal band of light that crosses the parent once (put it inside a card with overflow hidden). */
export const LightSweep: React.FC<{ start?: number; duration?: number; strength?: number }> = ({ start = 0, duration = 48, strength = 0.55 }) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + duration], [-0.4, 1.4], { ...clamp, easing: EASE.inOut });
  if (frame < start || frame > start + duration) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        // a wide soft band with a thin bright core, like light catching a glossy edge
        background: `linear-gradient(105deg, transparent ${p * 100 - 18}%, rgba(255,255,255,${strength * 0.6}) ${p * 100 - 4}%, rgba(255,255,255,${strength}) ${p * 100}%, rgba(255,255,255,${strength * 0.6}) ${p * 100 + 4}%, transparent ${p * 100 + 18}%)`,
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
  const frame = useKitFrame();
  return (
    <>
      {Array.from({ length: rings }).map((_, i) => {
        const p = interpolate(frame, [start + i * 12, start + i * 12 + 50], [0, 1], { ...clamp, easing: EASE.out });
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
              border: isFilled ? undefined : `${Math.max(2, size * 0.025 * (1 - p * 0.6))}px solid ${color}`,
              background: isFilled ? color : undefined,
              opacity: (1 - p) * Math.min(1, p * 6) * (isFilled ? 0.35 : 0.6),
              scale: String(0.6 + p * 1.1),
              pointerEvents: "none",
            }}
          />
        );
      })}
    </>
  );
};

/**
 * Burst of confetti from the centre of the parent, for a key number. Deterministic.
 * Mixed pieces (dots, streaks, small rings, plus signs) fly out, turn, and fall slightly as they fade.
 */
export const Sparks: React.FC<{ start?: number; count?: number; radius?: number; colors?: string[]; seed?: string }> = ({
  start = 0,
  count = 22,
  radius = 360,
  colors = [COLORS.blue, COLORS.yellow, COLORS.ink, COLORS.flagRed],
  seed = "s",
}) => {
  const frame = useKitFrame();
  const local = frame - start;
  if (local < 0 || local > 72) return null;
  const p = EASE.out(Math.min(1, local / 62));
  const fall = (local / 72) ** 2 * radius * 0.12; // gravity
  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center", justifyContent: "center" }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + random(`${seed}a${i}`) * 0.5;
        const r = radius * (0.5 + random(`${seed}r${i}`) * 0.65) * p;
        const sz = 10 + random(`${seed}z${i}`) * 16;
        const kind = i % 4; // 0 streak, 1 dot, 2 ring, 3 plus
        const color = colors[i % colors.length];
        const spin = (random(`${seed}s${i}`) - 0.5) * 320 * p;
        const base: React.CSSProperties = {
          position: "absolute",
          translate: `${Math.cos(a) * r}px ${Math.sin(a) * r + fall}px`,
          opacity: Math.min(1, local / 6) * (1 - interpolate(local, [30, 72], [0, 1], { ...clamp, easing: EASE.camera })),
          scale: String(1 - p * 0.35),
        };
        if (kind === 0) {
          return <div key={i} style={{ ...base, width: sz * 0.42, height: sz * 2.2, borderRadius: sz, background: color, rotate: `${(a * 180) / Math.PI + 90}deg` }} />;
        }
        if (kind === 1) {
          return <div key={i} style={{ ...base, width: sz, height: sz, borderRadius: sz, background: color }} />;
        }
        if (kind === 2) {
          return <div key={i} style={{ ...base, width: sz * 1.1, height: sz * 1.1, borderRadius: sz, border: `${Math.max(3, sz * 0.22)}px solid ${color}` }} />;
        }
        return (
          <div key={i} style={{ ...base, width: sz * 1.2, height: sz * 1.2, rotate: `${spin}deg` }}>
            <div style={{ position: "absolute", left: "38%", width: "24%", top: 0, bottom: 0, borderRadius: sz, background: color }} />
            <div style={{ position: "absolute", top: "38%", height: "24%", left: 0, right: 0, borderRadius: sz, background: color }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Rays behind a hero number: two layers of soft light turning against each other. */
export const Rays: React.FC<{ start?: number; size?: number; color?: string }> = ({ start = 0, size = 900, color = "rgba(31,111,235,0.10)" }) => {
  const frame = useKitFrame();
  const o = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: EASE.out });
  const layer = (angle: number, a: number, b: number, scale: number, opacity: number) => (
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
        background: `repeating-conic-gradient(from ${angle}deg, ${color} 0deg ${a}deg, transparent ${a}deg ${b}deg)`,
        maskImage: "radial-gradient(circle, black 18%, transparent 70%)",
        WebkitMaskImage: "radial-gradient(circle, black 18%, transparent 70%)",
        opacity: o * opacity,
        scale: String((0.7 + 0.3 * o) * scale),
        pointerEvents: "none",
      }}
    />
  );
  return (
    <>
      {layer(frame * 0.4, 8, 24, 1, 1)}
      {layer(-frame * 0.25 + 7, 3, 18, 0.82, 0.7)}
    </>
  );
};

/** Hand-drawn marker underline: a thick stroke draws itself, then a thinner second pass crosses back under it. */
export const Underline: React.FC<{ start?: number; width?: number; color?: string; thickness?: number }> = ({
  start = 0,
  width = 400,
  color = COLORS.yellow,
  thickness = 14,
}) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: EASE.inOut });
  const p2 = interpolate(frame, [start + 12, start + 30], [0, 1], { ...clamp, easing: EASE.inOut });
  const d = `M 4 ${thickness} Q ${width * 0.3} ${thickness * 0.2} ${width * 0.55} ${thickness * 0.9} T ${width - 4} ${thickness * 0.5}`;
  const d2 = `M ${width - 14} ${thickness * 1.5} Q ${width * 0.6} ${thickness * 1.05} ${width * 0.34} ${thickness * 1.7} T ${width * 0.1} ${thickness * 1.5}`;
  return (
    <svg width={width} height={thickness * 2.4} style={{ display: "block", overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <path d={d2} fill="none" stroke={color} strokeWidth={thickness * 0.42} strokeLinecap="round" opacity={0.75} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p2} />
    </svg>
  );
};

/** Check / cross that draws its strokes on (for list items and verdicts). */
export const DrawMark: React.FC<{ kind: "check" | "cross"; start?: number; size?: number; color?: string }> = ({ kind, start = 0, size = 60, color = "#fff" }) => {
  const frame = useKitFrame();
  const p1 = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: EASE.inOut });
  const p2 = interpolate(frame, [start + 10, start + 28], [0, 1], { ...clamp, easing: EASE.inOut });
  const sw = size * 0.16;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ overflow: "visible", filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.18))" }}>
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

/** The logo's flag as a thin three-colour stripe that wipes in left to right: the kit's small signature. */
export const FlagStripe: React.FC<{ start?: number; width?: number; height?: number; isSettled?: boolean }> = ({ start = 0, width = 120, height = 10, isSettled = false }) => {
  const frame = useKitFrame();
  const colors = [COLORS.flagBlack, COLORS.flagRed, COLORS.flagGold];
  return (
    <div style={{ display: "flex", width, height, overflow: "hidden" }}>
      {colors.map((c, i) => {
        const p = isSettled ? 1 : interpolate(frame, [start + i * 4, start + i * 4 + 18], [0, 1], { ...clamp, easing: EASE.out });
        return <div key={c} style={{ flex: 1, background: c, scale: `${p} 1`, transformOrigin: "0% 50%" }} />;
      })}
    </div>
  );
};

/**
 * Ruler: an ink baseline that draws across with tick marks rising along it (every fifth one taller).
 * Sits under a hero number like the scale on a gauge or a timetable column.
 */
export const Ruler: React.FC<{ start?: number; width?: number; color?: string; ticks?: number }> = ({ start = 0, width = 700, color = COLORS.ink, ticks = 40 }) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + 24], [0, 1], { ...clamp, easing: EASE.inOut });
  return (
    <div style={{ position: "relative", width, height: 34 }}>
      {Array.from({ length: ticks + 1 }).map((_, i) => {
        const x = i / ticks;
        const up = interpolate(p, [x * 0.9, x * 0.9 + 0.1], [0, 1], clamp);
        const isMajor = i % 5 === 0;
        return <div key={i} style={{ position: "absolute", left: x * (width - 4), bottom: 6, width: 4, height: isMajor ? 28 : 14, background: color, opacity: isMajor ? 1 : 0.45, scale: `1 ${up}`, transformOrigin: "50% 100%" }} />;
      })}
      <div style={{ position: "absolute", left: 0, bottom: 0, width, height: 6, background: color, scale: `${p} 1`, transformOrigin: "0% 50%" }} />
    </div>
  );
};
