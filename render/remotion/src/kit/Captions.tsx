import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import type { CaptionPage } from "../types";
import { SPRING, clamp } from "./motion";
import { COLORS, FONT } from "./theme";

/**
 * Burned-in captions (most people watch muted). Words are grouped into short pages; each page pops in.
 * The word being spoken sits on a yellow block that springs in behind it and lifts the word a little;
 * spoken words stay white, upcoming words are dimmed. A thin line along the bottom of the pill shows how far
 * through the phrase the voice is. Long words never overflow: the page wraps inside a max width.
 */
export const Captions: React.FC<{ pages: CaptionPage[]; bottom: number; size: number; maxWidth: number }> = ({ pages, bottom, size, maxWidth }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const ms = (frame / fps) * 1000;
  const page = pages.find((p, i) => ms >= p.startMs - 60 && ms < Math.min(pages[i + 1]?.startMs ?? Infinity, p.endMs + 500));
  if (!page) return null;
  const pageStart = (page.startMs / 1000) * fps;
  const pop = spring({ frame: frame - pageStart, fps, config: SPRING.snappy, durationInFrames: 14 });
  const first = page.tokens[0]?.fromMs ?? page.startMs;
  const last = page.tokens[page.tokens.length - 1]?.toMs ?? page.endMs;
  const progress = interpolate(ms, [first, last], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom, pointerEvents: "none" }}>
      <div
        style={{
          position: "relative",
          maxWidth,
          padding: `${size * 0.32}px ${size * 0.5}px ${size * 0.38}px`,
          borderRadius: size * 0.22,
          background: COLORS.ink,
          boxShadow: "0 0 0 4px #fff",
          textAlign: "center",
          fontFamily: FONT.body,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.22,
          letterSpacing: "-0.01em",
          scale: String(0.92 + 0.08 * pop),
          opacity: interpolate(pop, [0, 0.6], [0, 1], clamp),
          translate: `0px ${(1 - pop) * 18}px`,
          overflow: "hidden",
        }}
      >
        {page.tokens.map((t, i) => {
          const isActive = ms >= t.fromMs && ms < t.toMs;
          const isSpoken = ms >= t.toMs;
          const tf = (t.fromMs / 1000) * fps;
          const b = spring({ frame: frame - tf, fps, config: SPRING.bouncy, durationInFrames: 14 });
          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                whiteSpace: "pre",
                padding: `0 ${size * 0.14}px`,
                margin: `0 ${size * 0.03}px`,
                color: isActive ? COLORS.ink : COLORS.capText,
                opacity: isActive || isSpoken ? 1 : 0.5,
                translate: isActive ? `0px ${-size * 0.05 * Math.sin(b * Math.PI)}px` : undefined,
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: "absolute",
                    inset: `${size * 0.04}px 0`,
                    background: COLORS.capActive,
                    scale: `${0.94 + 0.06 * b} ${0.88 + 0.12 * b}`,
                    rotate: "-1deg",
                    zIndex: -1,
                  }}
                />
              )}
              {t.text}
            </span>
          );
        })}
        <div style={{ position: "absolute", left: 0, bottom: 0, height: Math.max(4, size * 0.08), width: `${progress * 100}%`, background: COLORS.capActive }} />
      </div>
    </AbsoluteFill>
  );
};
