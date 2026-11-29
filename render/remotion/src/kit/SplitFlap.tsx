import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { COLORS, FONT, RADIUS, SHADOW } from "./theme";

/**
 * The site's signature: a split-flap departure board.
 * Each tile flips through random letters (real two-half flap: the top half folds down, then the
 * bottom half of the new letter folds into place) and lands on its letter, tile by tile, left to right.
 *
 * <SplitFlap word="GERMANY" start={10} size={150} />
 */
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export const SplitFlap: React.FC<{
  word: string;
  start?: number; // frame the first tile starts flipping
  size?: number; // tile height in px
  flips?: number; // random letters before landing
  stagger?: number; // frames between tiles starting
  cycle?: number; // frames per flip
  gap?: number;
  isVisible?: boolean; // tiles already on screen (blank) before they flip — for frame 1 of a Short
}> = ({ word, start = 0, size = 150, flips = 6, stagger = 2, cycle = 3, gap, isVisible = false }) => {
  const letters = word.toUpperCase().split("");
  const w = Math.round(size * 0.74);
  return (
    <div style={{ display: "flex", gap: gap ?? Math.round(size * 0.07) }}>
      {letters.map((ch, i) => (
        <Tile key={i} target={ch} index={i} start={start + i * stagger} w={w} h={size} flips={ch === " " ? 0 : flips + (i % 3)} cycle={cycle} isVisible={isVisible} />
      ))}
    </div>
  );
};

const Tile: React.FC<{ target: string; index: number; start: number; w: number; h: number; flips: number; cycle: number; isVisible: boolean }> = ({
  target,
  index,
  start,
  w,
  h,
  flips,
  cycle,
  isVisible,
}) => {
  const frame = useCurrentFrame();
  const local = frame - start;
  const charAt = (n: number) => {
    if (n < 0) return " ";
    if (n >= flips) return target;
    return CHARS[Math.floor(random(`flap-${index}-${n}`) * CHARS.length)];
  };
  const n = local < 0 ? -1 : Math.min(flips, Math.floor(local / cycle));
  const isSettled = n >= flips;
  const phase = isSettled || local < 0 ? 1 : (local % cycle) / cycle + 1 / (cycle * 2);
  const cur = charAt(n);
  const prev = charAt(n - 1);
  // landing bounce on the last flip
  const land = interpolate(local, [flips * cycle, flips * cycle + 4, flips * cycle + 9], [0, -h * 0.05, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const appear = isVisible ? 1 : interpolate(local, [-6, 0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const half = (ch: string, part: "top" | "bottom", style?: React.CSSProperties, shade = 0) => (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: w,
        height: h / 2,
        top: part === "top" ? 0 : h / 2,
        overflow: "hidden",
        background:
          part === "top"
            ? `linear-gradient(180deg, ${COLORS.tileTop}, #1A2846)`
            : `linear-gradient(180deg, #16223D, ${COLORS.tileBottom})`,
        borderRadius: part === "top" ? `${RADIUS.tile}px ${RADIUS.tile}px 2px 2px` : `2px 2px ${RADIUS.tile}px ${RADIUS.tile}px`,
        backfaceVisibility: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          width: w,
          height: h,
          top: part === "top" ? 0 : -h / 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT.display,
          fontWeight: 700,
          fontSize: h * 0.82,
          lineHeight: 1,
          color: COLORS.tileText,
          paddingTop: h * 0.04,
        }}
      >
        {ch}
      </div>
      {shade > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${shade})` }} />}
    </div>
  );

  const isFirstHalf = phase < 0.5;
  const topFlapAngle = interpolate(phase, [0, 0.5], [0, -90], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const botFlapAngle = interpolate(phase, [0.5, 1], [90, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        perspective: h * 4,
        boxShadow: SHADOW.tile,
        borderRadius: RADIUS.tile,
        opacity: appear,
        translate: `0px ${land}px`,
      }}
    >
      {/* static halves: new letter on top, old letter on the bottom until the flap lands */}
      {half(cur, "top")}
      {half(isSettled ? cur : isFirstHalf ? prev : cur, "bottom")}
      {/* moving flap */}
      {!isSettled && local >= 0 && isFirstHalf && half(prev, "top", { transformOrigin: "50% 100%", rotate: `x ${topFlapAngle}deg` }, (phase / 0.5) * 0.35)}
      {!isSettled && local >= 0 && !isFirstHalf && half(cur, "bottom", { transformOrigin: "50% 0%", rotate: `x ${botFlapAngle}deg` }, ((1 - phase) / 0.5) * 0.35)}
      {/* hinge line + pins */}
      <div style={{ position: "absolute", left: 0, right: 0, top: h / 2 - 2, height: 4, background: COLORS.tileHinge }} />
      {[6, w - 6].map((x) => (
        <div key={x} style={{ position: "absolute", left: x - 5, top: h / 2 - 5, width: 10, height: 10, borderRadius: 5, background: "#46546E" }} />
      ))}
      {/* glossy top edge */}
      <div style={{ position: "absolute", left: 4, right: 4, top: 3, height: h * 0.06, borderRadius: 4, background: "rgba(255,255,255,0.08)" }} />
    </div>
  );
};
