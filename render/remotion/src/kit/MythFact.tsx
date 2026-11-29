import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DrawMark } from "./FX";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT, RADIUS, SHADOW } from "./theme";

/**
 * Myth vs fact: the MYTH card (red) gets struck through, then the FACT card (green) flips up under it.
 * `flipAt` = frame the fact appears (in videos: on its spoken word; in posts: early so the still shows both).
 */
export const MythFact: React.FC<{ myth: string; fact: string; start?: number; flipAt?: number; width?: number; size?: number }> = ({
  myth,
  fact,
  start = 0,
  flipAt,
  width = 920,
  size = 46,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = flipAt ?? start + 20;
  const mythIn = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const strike = interpolate(frame, [at - 10, at], [0, 1], { ...clamp, easing: EASE.inOut });
  const flip = spring({ frame: frame - at, fps, config: SPRING.snappy });
  const card = (kind: "myth" | "fact", text: string, style: React.CSSProperties) => {
    const isFact = kind === "fact";
    const color = isFact ? COLORS.green : COLORS.red;
    return (
      <div
        style={{
          position: "relative",
          width,
          padding: `${size * 0.7}px ${size * 0.8}px`,
          borderRadius: RADIUS.card,
          background: isFact ? "#fff" : "rgba(255,255,255,0.86)",
          border: `3px solid ${isFact ? COLORS.green : COLORS.line}`,
          boxShadow: isFact ? `${SHADOW.float}, 0 0 0 8px ${COLORS.greenSoft}` : SHADOW.card,
          display: "flex",
          gap: size * 0.6,
          alignItems: "center",
          ...style,
        }}
      >
        <div style={{ flexShrink: 0, width: size * 2, height: size * 2, borderRadius: size, background: color, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <DrawMark kind={isFact ? "check" : "cross"} start={isFact ? at + 4 : start + 6} size={size * 1.1} />
        </div>
        <div>
          <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: size * 0.7, letterSpacing: "0.08em", color }}>{isFact ? "FACT" : "MYTH"}</div>
          <div style={{ position: "relative", fontFamily: FONT.body, fontWeight: 600, fontSize: size, lineHeight: 1.22, color: isFact ? COLORS.ink : COLORS.inkSoft }}>
            {text}
            {!isFact && (
              <div style={{ position: "absolute", left: -6, right: -6, top: "52%", height: size * 0.12, borderRadius: 4, background: COLORS.red, scale: `${strike} 1`, transformOrigin: "0% 50%" }} />
            )}
          </div>
        </div>
      </div>
    );
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: size * 0.7, perspective: 1600 }}>
      {card("myth", myth, { opacity: mythIn, translate: `0px ${(1 - mythIn) * 60}px` })}
      {card("fact", fact, { opacity: flip, rotate: `x ${(1 - flip) * -70}deg`, transformOrigin: "50% 0%" })}
    </div>
  );
};
