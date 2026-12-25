import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { DrawMark } from "./FX";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT, RADIUS } from "./theme";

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
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const at = flipAt ?? start + 20;
  const mythIn = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const strike = interpolate(frame, [at - 18, at], [0, 1], { ...clamp, easing: EASE.inOut });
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
          background: "#fff",
          border: `3px solid ${COLORS.ink}`,
          boxShadow: `0 7px 0 ${isFact ? COLORS.green : COLORS.ink}`,
          boxSizing: "border-box",
          display: "flex",
          gap: size * 0.6,
          alignItems: "center",
          ...style,
        }}
      >
        <div style={{ flexShrink: 0, width: size * 2, height: size * 2, borderRadius: size * 0.36, background: color, border: `3px solid ${COLORS.ink}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <DrawMark kind={isFact ? "check" : "cross"} start={isFact ? at + 4 : start + 6} size={size * 1.1} />
        </div>
        <div>
          <div style={{ display: "inline-block", fontFamily: FONT.display, fontWeight: 700, fontSize: size * 0.62, letterSpacing: "0.12em", color: "#fff", background: color, padding: `${size * 0.02}px ${size * 0.24}px`, marginBottom: size * 0.14 }}>{isFact ? "FACT" : "MYTH"}</div>
          <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: size, lineHeight: 1.24, letterSpacing: "-0.01em", color: isFact ? COLORS.ink : COLORS.inkSoft }}>
            {isFact ? (
              text
            ) : (
              // inline + box-decoration-break: every wrapped line gets its own strike, growing left to right
              <span style={{ backgroundImage: `linear-gradient(${COLORS.red}, ${COLORS.red})`, backgroundRepeat: "no-repeat", backgroundSize: `${strike * 100}% ${size * 0.12}px`, backgroundPosition: "0 58%", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{text}</span>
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
