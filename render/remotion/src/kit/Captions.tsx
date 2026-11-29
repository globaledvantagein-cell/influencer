import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionPage } from "../types";
import { SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

/**
 * Burned-in captions (most people watch muted). Words are grouped into short pages; each page pops in,
 * the word being isSpoken lights up yellow with a small bounce, isSpoken words stay white,
 * upcoming words are dimmed. Long words never overflow: the page wraps inside a max width.
 */
export const Captions: React.FC<{ pages: CaptionPage[]; bottom: number; size: number; maxWidth: number }> = ({ pages, bottom, size, maxWidth }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const page = pages.find((p, i) => ms >= p.startMs - 60 && ms < Math.min(pages[i + 1]?.startMs ?? Infinity, p.endMs + 500));
  if (!page) return null;
  const pageStart = (page.startMs / 1000) * fps;
  const pop = spring({ frame: frame - pageStart, fps, config: SPRING.snappy, durationInFrames: 10 });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom, pointerEvents: "none" }}>
      <div
        style={{
          maxWidth,
          padding: `${size * 0.32}px ${size * 0.55}px`,
          borderRadius: size * 0.45,
          background: COLORS.capBg,
          boxShadow: "0 18px 40px -16px rgba(0,0,0,0.45)",
          textAlign: "center",
          fontFamily: FONT.body,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.18,
          scale: String(0.92 + 0.08 * pop),
          opacity: interpolate(pop, [0, 0.6], [0, 1], clamp),
          translate: `0px ${(1 - pop) * 18}px`,
        }}
      >
        {page.tokens.map((t, i) => {
          const isActive = ms >= t.fromMs && ms < t.toMs;
          const isSpoken = ms >= t.toMs;
          const tf = (t.fromMs / 1000) * fps;
          const b = spring({ frame: frame - tf, fps, config: SPRING.bouncy, durationInFrames: 12 });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                whiteSpace: "pre",
                color: isActive ? COLORS.capActive : COLORS.capText,
                opacity: isActive || isSpoken ? 1 : 0.55,
                scale: isActive ? String(1 + 0.08 * Math.sin(b * Math.PI)) : "1",
              }}
            >
              {i ? " " : ""}
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
