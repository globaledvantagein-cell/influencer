import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Counter } from "./Text";
import { SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

export type Bar = { label: string; value: number; display?: string; highlight?: boolean; at: number };

/** Horizontal bars that grow on their spoken word; the value counts up at the bar's tip. */
export const Bars: React.FC<{ bars: Bar[]; width: number; unit?: string; size?: number }> = ({ bars, width, unit = "", size = 44 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = Math.max(...bars.map((b) => b.value), 1);
  const barH = size * 1.55;
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: size * 0.85 }}>
      {bars.map((b, i) => {
        const g = spring({ frame: frame - b.at, fps, config: SPRING.soft, durationInFrames: 26 });
        const full = Math.max(0.08, b.value / max);
        const col = b.highlight ? COLORS.blue : COLORS.ink;
        const labelIn = interpolate(frame, [b.at - 4, b.at + 8], [0, 1], clamp);
        return (
          <div key={i}>
            <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: size, color: COLORS.ink, marginBottom: size * 0.3, opacity: labelIn, translate: `${(1 - labelIn) * -20}px 0px` }}>
              {b.label}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: size * 0.4 }}>
              <div style={{ flex: 1, height: barH, borderRadius: barH / 2, background: "rgba(20,20,20,0.06)", position: "relative", overflow: "hidden" }}>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${full * g * 100}%`,
                    borderRadius: barH / 2,
                    background: b.highlight ? `linear-gradient(90deg, #4F8FF5, ${COLORS.blue})` : `linear-gradient(90deg, #3A3A3A, ${COLORS.ink})`,
                    boxShadow: b.highlight ? "0 10px 24px -10px rgba(31,111,235,0.7)" : undefined,
                  }}
                />
              </div>
              <div style={{ minWidth: size * 3.2, textAlign: "right" }}>
                <Counter value={`${b.display ?? b.value}${unit}`} start={b.at} duration={22} size={size * 1.5} color={col} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Ring that fills to `pct` (0–100) around its children. */
export const Ring: React.FC<{ pct: number; start?: number; size?: number; color?: string; children?: React.ReactNode }> = ({
  pct,
  start = 0,
  size = 520,
  color = COLORS.blue,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = spring({ frame: frame - start, fps, config: SPRING.soft, durationInFrames: 40 });
  const sw = size * 0.06;
  const r = (size - sw) / 2;
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} style={{ position: "absolute", rotate: "-90deg" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(20,20,20,0.07)" strokeWidth={sw} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - (pct / 100) * g} />
      </svg>
      {children}
    </div>
  );
};
