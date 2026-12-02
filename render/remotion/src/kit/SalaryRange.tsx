import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SPRING, clamp } from "./motion";
import { Counter } from "./Text";
import { COLORS, FONT, SHADOW } from "./theme";

/**
 * Salary range bar: the range grows in, min/max count up, an optional marker line (e.g. the EU Blue Card
 * threshold) drops onto the axis with its label. Values in euros per year.
 */
export const SalaryRange: React.FC<{
  min: number;
  max: number;
  axisMin?: number;
  axisMax?: number;
  marker?: { value: number; label: string };
  start?: number;
  width?: number;
  unit?: string; // shown after the numbers, e.g. " / year"
  labels?: [string, string]; // words above min / max (default FROM / UP TO)
  markerColor?: string; // default red (a threshold); use ink for a median
}> = ({ min, max, axisMin, axisMax, marker, start = 0, width = 900, unit = "", labels = ["FROM", "UP TO"], markerColor }) => {
  const mc = markerColor ?? COLORS.red;
  const mBg = markerColor ? "rgba(20,20,20,0.08)" : COLORS.redSoft;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lo = axisMin ?? Math.floor((Math.min(min, marker?.value ?? min) * 0.8) / 5000) * 5000;
  const hi = axisMax ?? Math.ceil((Math.max(max, marker?.value ?? max) * 1.1) / 5000) * 5000;
  const pos = (v: number) => ((v - lo) / (hi - lo)) * width;
  const grow = spring({ frame: frame - start, fps, config: SPRING.soft, durationInFrames: 30 });
  const markerDrop = spring({ frame: frame - start - 18, fps, config: SPRING.bouncy });
  const trackH = 56;
  const fmt = (v: number) => `€${Math.round(v / 1000)}k`;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  return (
    <div style={{ width, position: "relative", paddingTop: 130, paddingBottom: 64 }}>
      {/* min / max labels above the bar */}
      <div style={{ position: "absolute", left: pos(min), top: 0, translate: "-50% 0", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 26, color: COLORS.inkSoft }}>{labels[0]}</div>
        <Counter value={`€${min.toLocaleString("en-US")}`} start={start + 4} size={64} />
      </div>
      <div style={{ position: "absolute", left: pos(max), top: 0, translate: "-50% 0", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 26, color: COLORS.inkSoft }}>{labels[1]}</div>
        <Counter value={`€${max.toLocaleString("en-US")}`} start={start + 8} size={64} color={COLORS.blue} />
      </div>
      {/* track */}
      <div style={{ position: "relative", height: trackH, borderRadius: trackH / 2, background: "rgba(20,20,20,0.07)", boxShadow: "inset 0 2px 6px rgba(0,0,0,0.06)" }}>
        <div
          style={{
            position: "absolute",
            left: pos(min),
            width: (pos(max) - pos(min)) * grow,
            top: 0,
            bottom: 0,
            borderRadius: trackH / 2,
            background: `linear-gradient(90deg, #6FA3F7, ${COLORS.blue})`,
            boxShadow: SHADOW.button,
          }}
        />
        {marker && (
          <div style={{ position: "absolute", left: pos(marker.value), top: -26, bottom: -26, width: 6, marginLeft: -3, borderRadius: 3, background: mc, opacity: markerDrop, scale: `1 ${markerDrop}`, transformOrigin: "50% 0%" }} />
        )}
      </div>
      {/* axis */}
      <div style={{ position: "relative", height: 40, marginTop: 14 }}>
        {ticks.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: pos(t), translate: "-50% 0", fontFamily: FONT.body, fontSize: 24, color: COLORS.inkMute }}>
            {fmt(t)}
          </div>
        ))}
      </div>
      {marker && (
        <div
          style={{
            position: "absolute",
            left: Math.min(Math.max(pos(marker.value), 160), width - 160),
            bottom: 0,
            translate: "-50% 0",
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 18px",
            borderRadius: 999,
            background: mBg,
            color: mc,
            fontFamily: FONT.body,
            fontWeight: 700,
            fontSize: 26,
            whiteSpace: "nowrap",
            opacity: interpolate(markerDrop, [0, 1], [0, 1], clamp),
          }}
        >
          ▲ {marker.label}: €{marker.value.toLocaleString("en-US")}
          {unit}
        </div>
      )}
    </div>
  );
};
