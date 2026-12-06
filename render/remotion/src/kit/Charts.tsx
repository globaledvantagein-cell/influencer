import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Counter } from "./Text";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

export type Bar = { label: string; value: number; display?: string; highlight?: boolean; at: number };

/**
 * Horizontal bars drawn like a printed chart, not a dashboard widget: flat ink bars on an ink baseline with tick
 * marks, the label above in heavy type, the value counting up at the right. The highlighted bar is brand blue
 * with a yellow end cap; the bar being drawn flashes its row yellow. Bars grow on their spoken word.
 */
export const Bars: React.FC<{ bars: Bar[]; width: number; unit?: string; size?: number }> = ({ bars, width, unit = "", size = 44 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = Math.max(...bars.map((b) => b.value), 1);
  const barH = size * 1.2;
  const valueW = size * 4.2;
  const trackW = width - valueW;
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: size * 0.7 }}>
      {bars.map((b, i) => {
        const g = spring({ frame: frame - b.at, fps, config: SPRING.soft, durationInFrames: 26 });
        const full = Math.max(0.06, b.value / max);
        const color = b.highlight ? COLORS.blue : COLORS.ink;
        const labelIn = interpolate(frame, [b.at - 4, b.at + 8], [0, 1], { ...clamp, easing: EASE.out });
        return (
          <div key={i}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", opacity: labelIn, translate: `0px ${(1 - labelIn) * 14}px` }}>
              <span style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: size, color: COLORS.ink, letterSpacing: "-0.02em" }}>{b.label}</span>
              <Counter value={`${b.display ?? b.value}${unit}`} start={b.at} duration={22} size={size * 1.7} color={color} />
            </div>
            <div style={{ position: "relative", height: barH + 16, marginTop: size * 0.18 }}>
              <div style={{ position: "absolute", left: 0, top: 0, height: barH, width: Math.max(barH * 0.3, trackW * full * g + valueW * full * g), background: color }} />
              {b.highlight && <div style={{ position: "absolute", left: Math.max(0, (trackW + valueW) * full * g - barH * 0.35), top: 0, height: barH, width: barH * 0.35, background: COLORS.yellow, opacity: g > 0.05 ? 1 : 0 }} />}
              {/* baseline with a tick every 10 % */}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, height: 4, background: COLORS.ink }} />
              {Array.from({ length: 11 }).map((_, t) => (
                <div key={t} style={{ position: "absolute", left: `calc(${t * 10}% - ${t === 10 ? 4 : 0}px)`, bottom: 0, width: 4, height: t % 5 === 0 ? 16 : 10, background: COLORS.ink }} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Ring that fills to `pct` (0–100) around its children: a flat ink track with a blue arc. */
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
  const sw = size * 0.07;
  const r = (size - sw) / 2;
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} style={{ position: "absolute", rotate: "-90deg" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={COLORS.ink} strokeOpacity={0.12} strokeWidth={sw} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={sw} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - (pct / 100) * g} />
      </svg>
      {children}
    </div>
  );
};
