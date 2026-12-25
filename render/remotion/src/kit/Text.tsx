import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { blurOf, EASE, SPRING, TIME, clamp } from "./motion";
import { breakLines } from "./textZone";
import { COLORS, FONT } from "./theme";

/**
 * Kinetic headline. Words rise softly into place one by one (fade + blur → sharp),
 * like a title sequence, and all of them stand still 0.9 s after `start`, however long the text is. Nothing is clipped: every letter is whole at every frame. Mark words with *stars* to
 * emphasise them: a solid yellow highlighter block wipes in behind the word (ink text on yellow, the way a
 * sign marks what matters). Numbers turn blue automatically.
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
}> = ({ text, start = 0, size = 120, weight = 700, color, font = "display", stagger = 3, align = "center", maxWidth, lineHeight = 1.02, emphasis }) => {
  const frame = useKitFrame();
  const ink = color ?? COLORS.ink;
  const accent = emphasis ?? COLORS.blue;
  // lines of about equal length; a font without measured widths is wrapped by the browser
  const lines = maxWidth !== undefined && font === "display" ? breakLines(text, size, maxWidth) : [text.split(/\s+/).filter(Boolean)];
  const isWrapped = maxWidth === undefined || font !== "display";
  const step = Math.min(stagger, TIME.spread / Math.max(1, lines.flat().length - 1));
  return (
    <div
      style={{
        fontFamily: FONT[font],
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        color: ink,
        textAlign: align,
        maxWidth,
        letterSpacing: font === "display" ? "-0.005em" : "-0.01em",
      }}
    >
      {lines.map((words, n) => (
      <div key={n} style={{ display: "flex", flexWrap: isWrapped ? "wrap" : "nowrap", justifyContent: align === "center" ? "center" : "flex-start", columnGap: size * 0.24 }}>
      {words.map((raw, inLine) => {
        const i = lines.slice(0, n).reduce((sum, line) => sum + line.length, inLine);
        const isMarked = /^\*.*\*[.,!?:]*$/.test(raw);
        const isEmphasis = isMarked || /\d/.test(raw);
        const w = raw.replace(/\*/g, "");
        const d = start + i * step;
        const p = interpolate(frame, [d, d + TIME.text], [0, 1], { ...clamp, easing: EASE.out });
        const marker = interpolate(frame, [d + 2, d + TIME.text], [0, 1], { ...clamp, easing: EASE.inOut });
        return (
          <span key={i} style={{ display: "inline-block" }}>
            <span
              style={{
                display: "inline-block",
                position: "relative",
                translate: `0px ${(1 - p) * size * 0.34}px`,
                scale: String(0.96 + 0.04 * p),
                transformOrigin: "0% 100%",
                opacity: interpolate(p, [0, 0.7], [0, 1], clamp),
                filter: blurOf((1 - p) * 9),
                color: isMarked ? COLORS.ink : isEmphasis ? accent : ink,
              }}
            >
              {isMarked && (
                <>
                  <span
                    style={{
                      position: "absolute",
                      left: -size * 0.1,
                      right: -size * 0.1,
                      bottom: size * 0.02,
                      top: size * 0.06,
                      background: COLORS.yellow,
                      zIndex: -1,
                      scale: `${marker} 1`,
                      rotate: "-1.2deg",
                      transformOrigin: "0% 50%",
                    }}
                  />
                </>
              )}
              {w}
            </span>
          </span>
        );
      })}
      </div>
      ))}
    </div>
  );
};

/** One digit of the counter: always a whole, sharp digit (never two overlapping), dimmed while it is a leading zero. */
const Digit: React.FC<{ position: number; isLeadingZero: boolean }> = ({ position, isLeadingZero }) => (
  <span style={{ display: "inline-block", opacity: isLeadingZero ? 0.18 : 1 }}>{Math.floor(((position % 10) + 10) % 10)}</span>
);

/**
 * Rolling number, built like a mechanical counter: every digit rolls to its value on its own, the
 * right-hand digits spin fastest, and the number keeps its final width from the first frame (no layout jump).
 * "€60,000", "7,100+", "4.5%", "€13.90" keep their prefix, suffix and separators. Text without digits just pops in.
 */
export const Counter: React.FC<{
  value: string;
  start?: number;
  duration?: number;
  size?: number;
  color?: string;
}> = ({ value, start = 0, duration = TIME.object, size = 300, color }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const ink = color ?? COLORS.ink;
  const m = value.match(/^(\D*?)(\d[\d,.]*)(.*)$/);
  const enter = spring({ frame: frame - start, fps, config: SPRING.snappy });
  let body: React.ReactNode = value;
  if (m) {
    const [, pre, num, post] = m;
    const digits = num.replace(/\D/g, "");
    const target = Number(digits);
    const p = interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: EASE.out });
    const v = target * p;
    const isMoving = p > 0 && p < 1;
    let place = digits.length; // place of the next digit, counted from the right
    body = (
      <>
        {pre}
        {num.split("").map((ch, i) => {
          if (!/\d/.test(ch)) {
            // separators appear once the number is big enough to need them
            const needs = ch === "." || v >= 10 ** place || !isMoving;
            return (
              <span key={i} style={{ opacity: needs ? 1 : 0.22 }}>
                {ch}
              </span>
            );
          }
          place -= 1;
          const unit = 10 ** place;
          const whole = Math.floor(v / unit);
          const lower = place === 0 ? 0 : (v % unit) / unit;
          // the lowest digit rolls continuously; higher digits only turn while the digit to their right passes 9
          const roll = place === 0 ? v % 10 : (whole % 10) + (lower > 0.9 ? (lower - 0.9) * 10 : 0);
          return <Digit key={i} position={p >= 1 ? Number(ch) : roll} isLeadingZero={isMoving && v < unit && place > 0} />;
        })}
        {post}
      </>
    );
  }
  return (
    <div
      style={{
        fontFamily: FONT.display,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 0.9,
        color: ink,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        scale: String(0.9 + 0.1 * enter),
        opacity: enter,
        filter: blurOf((1 - enter) * 10),
        letterSpacing: "-0.02em",
      }}
    >
      {body}
    </div>
  );
};

/**
 * One line of supporting text that fades up. `hasBand` puts it on a yellow marker band that wipes in first:
 * the high-contrast strip that carries a claim on frame 1.
 */
export const Line: React.FC<{
  text: string;
  start?: number;
  size?: number;
  color?: string;
  weight?: number;
  font?: "display" | "body";
  maxWidth?: number;
  hasBand?: boolean;
}> = ({ text, start = 0, size = 48, color, weight = 500, font = "body", maxWidth, hasBand = false }) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + TIME.text], [0, 1], { ...clamp, easing: EASE.out });
  const band = interpolate(frame, [start - 3, start + TIME.text - 3], [0, 1], { ...clamp, easing: EASE.inOut });
  return (
    <div style={{ position: "relative", maxWidth, padding: hasBand ? `${size * 0.22}px ${size * 0.55}px` : undefined }}>
      {hasBand && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: COLORS.yellow,
            border: `3px solid ${COLORS.ink}`,
            boxShadow: `0 6px 0 ${COLORS.ink}`,
            scale: `${band} 1`,
            rotate: "-1deg",
            transformOrigin: "0% 50%",
          }}
        />
      )}
      <div
        style={{
          position: "relative",
          fontFamily: FONT[font],
          fontWeight: hasBand ? Math.max(weight, 600) : weight,
          fontSize: size,
          color: hasBand ? COLORS.ink : (color ?? COLORS.inkSoft),
          textAlign: "center",
          textWrap: "balance",
          lineHeight: 1.25,
          opacity: p,
          translate: `0px ${(1 - p) * 24}px`,
        }}
      >
        {text}
      </div>
    </div>
  );
};
