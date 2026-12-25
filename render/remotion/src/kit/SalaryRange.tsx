import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { EASE, SPRING, clamp } from "./motion";
import { Counter } from "./Text";
import { COLORS, FONT } from "./theme";

/**
 * Salary range drawn as a measuring scale: an ink axis with ticks and labelled steps, a flat blue block for the
 * range growing from the low value to the high one, the two values counting up above its ends, and an optional
 * marker (e.g. the EU Blue Card threshold, or the median) as a flag planted on the axis. Values in euros.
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
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const lo = axisMin ?? Math.floor((Math.min(min, marker?.value ?? min) * 0.8) / 5000) * 5000;
  const hi = axisMax ?? Math.ceil((Math.max(max, marker?.value ?? max) * 1.1) / 5000) * 5000;
  const pos = (v: number) => ((v - lo) / (hi - lo)) * width;
  const grow = spring({ frame: frame - start, fps, config: SPRING.soft });
  const flag = spring({ frame: frame - start - 14, fps, config: SPRING.bouncy });
  const axis = interpolate(frame, [start - 4, start + 16], [0, 1], { ...clamp, easing: EASE.out });
  const barH = 96;
  const fmt = (v: number) => `€${Math.round(v / 1000)}k`;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  const value = (v: number, label: string, at: number, color: string, align: "left" | "right") => (
    <div style={{ textAlign: align }}>
      <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 28, letterSpacing: "0.08em", color: COLORS.inkSoft }}>{label}</div>
      <Counter value={`€${v.toLocaleString("en-US")}`} start={at} size={92} color={color} />
    </div>
  );
  // the two values sit side by side above the middle of the range (never on top of each other, never off the scale)
  const mid = Math.min(Math.max((pos(min) + pos(max)) / 2, 290), width - 290);
  return (
    <div style={{ width, position: "relative", paddingTop: 150, paddingBottom: marker ? 96 : 20 }}>
      <div style={{ position: "absolute", left: mid, top: 0, translate: "-50% 0", display: "flex", gap: 56, alignItems: "flex-end", whiteSpace: "nowrap" }}>
        {value(min, labels[0], start + 4, COLORS.ink, "right")}
        <div style={{ width: 44, height: 8, background: COLORS.ink, marginBottom: 34 }} />
        {value(max, labels[1], start + 8, COLORS.blue, "left")}
      </div>
      {/* the range block */}
      <div style={{ position: "relative", height: barH }}>
        <div style={{ position: "absolute", left: pos(min), width: (pos(max) - pos(min)) * grow, top: 0, bottom: 0, background: COLORS.blue }} />
        <div style={{ position: "absolute", left: pos(min), width: 10, top: 0, bottom: 0, background: COLORS.ink }} />
        <div style={{ position: "absolute", left: pos(min) + (pos(max) - pos(min)) * grow - 10, width: 10, top: 0, bottom: 0, background: COLORS.yellow, opacity: grow > 0.05 ? 1 : 0 }} />
        {marker && (
          <div style={{ position: "absolute", left: pos(marker.value) - 4, top: -24, bottom: -6, width: 8, background: mc, scale: `1 ${flag}`, transformOrigin: "50% 100%", boxShadow: "0 0 0 3px #fff" }} />
        )}
      </div>
      {/* axis: baseline, ticks, step labels */}
      <div style={{ position: "relative", height: 70 }}>
        <div style={{ position: "absolute", left: 0, top: 0, width, height: 5, background: COLORS.ink, scale: `${axis} 1`, transformOrigin: "0% 50%" }} />
        {Array.from({ length: 21 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: (i / 20) * (width - 4), top: 0, width: 4, height: i % 5 === 0 ? 22 : 12, background: COLORS.ink, opacity: axis }} />
        ))}
        {ticks.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: pos(t), top: 28, translate: `${i === 0 ? "0" : i === 4 ? "-100%" : "-50%"} 0`, fontFamily: FONT.display, fontWeight: 600, fontSize: 34, color: COLORS.inkSoft, opacity: axis }}>
            {fmt(t)}
          </div>
        ))}
      </div>
      {marker && (
        <div
          style={{
            position: "absolute",
            left: Math.min(Math.max(pos(marker.value), 190), width - 190),
            bottom: 0,
            translate: "-50% 0",
            padding: "10px 20px",
            borderRadius: 10,
            background: mc,
            color: "#fff",
            fontFamily: FONT.body,
            fontWeight: 700,
            fontSize: 30,
            whiteSpace: "nowrap",
            opacity: flag,
            scale: String(0.8 + 0.2 * flag),
          }}
        >
          {marker.label}: €{marker.value.toLocaleString("en-US")}
          {unit}
        </div>
      )}
    </div>
  );
};
