import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

/**
 * Kinetic headline. Words rise out of a mask one by one (blur → sharp), like a title sequence.
 * Mark words with *stars* to emphasise them: they turn blue and get a marker swipe behind them.
 * Numbers are emphasised automatically.
 */
export const Kinetic: React.FC<{
  text: string;
  start?: number;
  size?: number;
  weight?: number;
  color?: string;
  font?: "display" | "body";
  stagger?: number;
  align?: "center" | "left";
  maxWidth?: number;
  lineHeight?: number;
  emphasis?: string; // colour for *words*
}> = ({
  text,
  start = 0,
  size = 120,
  weight = 700,
  color = COLORS.ink,
  font = "display",
  stagger = 3,
  align = "center",
  maxWidth,
  lineHeight = 1.02,
  emphasis = COLORS.blue,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <div
      style={{
        fontFamily: FONT[font],
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        color,
        textAlign: align,
        maxWidth,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: size * 0.24,
        letterSpacing: font === "display" ? "-0.005em" : "-0.01em",
      }}
    >
      {words.map((raw, i) => {
        const isEmphasis = /^\*.*\*[.,!?:]*$/.test(raw) || /\d/.test(raw);
        const w = raw.replace(/\*/g, "");
        const d = start + i * stagger;
        const p = interpolate(frame, [d, d + 14], [0, 1], { ...clamp, easing: EASE.out });
        const marker = interpolate(frame, [d + 8, d + 20], [0, 1], { ...clamp, easing: EASE.inOut });
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.08, marginBottom: -size * 0.08 }}>
            <span
              style={{
                display: "inline-block",
                position: "relative",
                translate: `0px ${(1 - p) * size * 0.9}px`,
                opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
                filter: `blur(${(1 - p) * 10}px)`,
                color: isEmphasis ? emphasis : color,
              }}
            >
              {isEmphasis && /\*/.test(raw) && (
                <span
                  style={{
                    position: "absolute",
                    left: -size * 0.06,
                    right: -size * 0.06,
                    bottom: size * 0.1,
                    height: size * 0.3,
                    background: COLORS.yellowSoft,
                    borderRadius: size * 0.06,
                    zIndex: -1,
                    scale: `${marker} 1`,
                    transformOrigin: "0% 50%",
                  }}
                />
              )}
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Rolling number with tabular digits. "€60,000", "7,100+", "4.5%" keep their prefix, suffix and separators. */
export const Counter: React.FC<{
  value: string;
  start?: number;
  duration?: number;
  size?: number;
  color?: string;
}> = ({ value, start = 0, duration = 28, size = 300, color = COLORS.ink }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = value.match(/^(\D*?)(\d[\d,.]*)(.*)$/);
  let shown = value;
  if (m) {
    const [, pre, num, post] = m;
    const decimals = num.includes(".") && !/^\d{1,3}(\.\d{3})+$/.test(num) ? num.split(".")[1].length : 0;
    const target = parseFloat(num.replace(/,/g, "").replace(/\.(?=\d{3}\b)/g, ""));
    const p = interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: EASE.out });
    const v = target * p;
    const s = decimals ? v.toFixed(decimals) : Math.round(v).toString();
    const withSep = num.includes(",") ? Number(s).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : s;
    shown = pre + withSep + post;
  }
  const pop = spring({ frame: frame - start - duration + 2, fps, config: SPRING.bouncy });
  const enter = spring({ frame: frame - start, fps, config: SPRING.snappy });
  return (
    <div
      style={{
        fontFamily: FONT.display,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 0.9,
        color,
        fontVariantNumeric: "tabular-nums",
        scale: String(0.7 + 0.3 * enter + 0.04 * Math.sin(pop * Math.PI)),
        opacity: enter,
        filter: `blur(${(1 - enter) * 12}px)`,
        letterSpacing: "-0.02em",
      }}
    >
      {shown}
    </div>
  );
};

/** One line of supporting text that fades up. */
export const Line: React.FC<{ text: string; start?: number; size?: number; color?: string; weight?: number; font?: "display" | "body"; maxWidth?: number }> = ({
  text,
  start = 0,
  size = 48,
  color = COLORS.inkSoft,
  weight = 500,
  font = "body",
  maxWidth,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + 16], [0, 1], { ...clamp, easing: EASE.out });
  return (
    <div
      style={{
        fontFamily: FONT[font],
        fontWeight: weight,
        fontSize: size,
        color,
        textAlign: "center",
        maxWidth,
        lineHeight: 1.25,
        opacity: p,
        translate: `0px ${(1 - p) * 24}px`,
      }}
    >
      {text}
    </div>
  );
};
