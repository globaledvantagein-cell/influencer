import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { Img, interpolate, spring, staticFile } from "remotion";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

/** Small logo + site name, always on screen (top centre on Shorts, top right on long videos). */
export const Watermark: React.FC<{ site: string; format: "short" | "long" }> = ({ site, format }) => {
  // on screen from frame 0, no fade: frame 1 is the thumbnail in the Shorts feed
  const o = 1;
  const h = format === "short" ? 54 : 44;
  const pos: React.CSSProperties = format === "short" ? { top: 200, left: 0, right: 0, justifyContent: "center" } : { top: 60, right: 80 };
  return (
    <div style={{ position: "absolute", display: "flex", alignItems: "center", gap: 14, opacity: o * 0.92, ...pos }}>
      <Img src={staticFile("brand/logo.png")} style={{ height: h, width: "auto" }} />
      <span style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: h * 0.56, color: COLORS.inkSoft }}>{site}</span>
    </div>
  );
};

/** Big logo reveal: scales up with a spring, a light sweep runs over it, then it breathes. */
export const LogoReveal: React.FC<{ start?: number; size?: number }> = ({ start = 0, size = 300 }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.bouncy });
  const sweep = interpolate(frame, [start + 14, start + 62], [-50, 150], { ...clamp, easing: EASE.camera });
  const breathe = 1 + Math.sin((frame - start) / 18) * 0.012;
  return (
    <div style={{ position: "relative", width: size, height: size * 1.06, scale: String(s * breathe), rotate: `${(1 - s) * -6}deg` }}>
      <Img src={staticFile("brand/logo.png")} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 24px 40px rgba(15,25,45,0.25))" }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          WebkitMaskImage: `url(${staticFile("brand/logo.png")})`,
          WebkitMaskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          background: `linear-gradient(105deg, transparent ${sweep - 15}%, rgba(255,255,255,0.75) ${sweep}%, transparent ${sweep + 15}%)`,
        }}
      />
    </div>
  );
};
