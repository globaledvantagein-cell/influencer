import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, random, spring } from "remotion";
import { minJerk } from "./objectStyle";
import { EASE, SPRING, clamp } from "./motion";
import { COLORS, FONT, RADIUS } from "./theme";

/**
 * The site's signature: a split-flap departure board.
 * Each tile flips through random letters (real two-half flap: the top half folds down, then the
 * bottom half of the new letter folds into place) and lands on its letter, tile by tile, left to right.
 * Tile details: moulded edges, a recessed hinge with two pins, the stack of waiting flaps under the tile,
 * a shadow the falling flap throws on the card below, and a soft light when the tile lands.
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
  isNumeric?: boolean; // a number: digits flip through digits only, and signs (€ , . % +) sit on narrow fixed tiles
}> = ({ word, start = 0, size = 150, flips = 3, stagger = 1.5, cycle = 6, gap, isVisible = false, isNumeric = false }) => {
  const letters = (isNumeric ? word : word.toUpperCase()).split("");
  const w = Math.round(size * 0.74);
  return (
    <div style={{ display: "flex", gap: gap ?? Math.round(size * 0.07) }}>
      {letters.map((ch, i) => {
        const isSign = isNumeric && !/\d/.test(ch);
        return (
          <Tile
            key={i}
            target={ch}
            index={i}
            start={start + i * stagger}
            w={isSign && ch !== "%" ? Math.round(w * (/[,.]/.test(ch) ? 0.42 : 0.7)) : w} // "%" is as wide as a digit
            h={size}
            flips={ch === " " || isSign ? 0 : flips}
            cycle={cycle}
            isVisible={isVisible}
            chars={isNumeric ? "0123456789" : CHARS}
          />
        );
      })}
    </div>
  );
};

/** Largest tile height (≤ max) at which `word` fits in `width` px (numbers: signs take narrower tiles, so this is a safe upper bound). */
export const fitFlapSize = (word: string, width: number, max = 150) => {
  const n = Math.max(1, word.length);
  return Math.min(max, Math.floor(width / (n * 0.74 + (n - 1) * 0.07)));
};

const Tile: React.FC<{ target: string; index: number; start: number; w: number; h: number; flips: number; cycle: number; isVisible: boolean; chars: string }> = ({
  target,
  index,
  start,
  w,
  h,
  flips,
  cycle,
  isVisible,
  chars,
}) => {
  const frame = useKitFrame();
  const local = frame - start;
  const charAt = (n: number) => {
    if (n < 0) return " ";
    if (n >= flips) return target;
    return chars[Math.floor(random(`flap-${index}-${n}`) * chars.length)];
  };
  const n = local < 0 ? -1 : Math.min(flips, Math.floor(local / cycle));
  const isSettled = n >= flips;
  // a flap starts to fall slowly and is laid down, not dropped
  const phase = isSettled || local < 0 ? 1 : minJerk((local % cycle) / cycle);
  const cur = charAt(n);
  const prev = charAt(n - 1);
  const landAt = flips * cycle;
  const appear = isVisible ? 1 : interpolate(local, [-12, 2], [0, 1], { ...clamp, easing: EASE.camera });
  // a soft light as the tile lands on its letter, then a slow passing sheen every few seconds
  const flash = interpolate(local, [landAt - 4, landAt + 8, landAt + 30], [0, 0.14, 0], { ...clamp, easing: EASE.camera });
  const sheenT = ((frame + index * 5) % 150) / 150;
  const sheen = isSettled ? interpolate(sheenT, [0, 0.12, 0.24], [0, 0.1, 0], clamp) : 0;
  const r = RADIUS.tile * (h / 150);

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
            ? `linear-gradient(180deg, #2B3D66 0%, ${COLORS.tileTop} 22%, #1A2846 100%)`
            : `linear-gradient(180deg, #16223D 0%, #101A30 60%, ${COLORS.tileBottom} 100%)`,
        borderRadius: part === "top" ? `${r}px ${r}px 2px 2px` : `2px 2px ${r}px ${r}px`,
        backfaceVisibility: "hidden",
        boxShadow:
          part === "top"
            ? "inset 0 2px 0 rgba(255,255,255,0.16), inset 2px 0 0 rgba(255,255,255,0.05), inset -2px 0 0 rgba(0,0,0,0.25), inset 0 -6px 8px -4px rgba(0,0,0,0.45)"
            : "inset 0 6px 8px -4px rgba(0,0,0,0.55), inset 2px 0 0 rgba(255,255,255,0.04), inset -2px 0 0 rgba(0,0,0,0.3), inset 0 -3px 0 rgba(0,0,0,0.35)",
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
          textShadow: `0 ${h * 0.014}px 0 rgba(0,0,0,0.45)`,
        }}
      >
        {ch}
      </div>
      {shade > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${shade})` }} />}
    </div>
  );

  const isFirstHalf = phase < 0.5;
  const isFlipping = !isSettled && local >= 0;
  const topFlapAngle = interpolate(phase, [0, 0.5], [0, -90], clamp);
  const botFlapAngle = interpolate(phase, [0.5, 1], [90, 0], clamp);
  // the falling flap darkens the card under it: strongest just before it lands
  const castShadow = isFlipping ? (isFirstHalf ? 0.1 : interpolate(phase, [0.5, 1], [0.45, 0.05], clamp)) : 0;

  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        perspective: h * 4,
        borderRadius: r,
        opacity: appear,
        boxShadow: `0 ${h * 0.025}px 0 #0A1426, 0 ${h * 0.05}px 0 #070E1C, 0 ${h * 0.072}px 0 #050A14, 0 ${h * 0.16}px ${h * 0.2}px -${h * 0.05}px rgba(5, 10, 20, 0.55)`,
      }}
    >
      {/* static halves: new letter on top, old letter on the bottom until the flap lands */}
      {half(cur, "top")}
      {half(isSettled ? cur : isFirstHalf ? prev : cur, "bottom")}
      {castShadow > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: h / 2, height: h / 2, borderRadius: `2px 2px ${r}px ${r}px`, background: `linear-gradient(180deg, rgba(0,0,0,${castShadow}), transparent 80%)` }} />
      )}
      {/* moving flap */}
      {isFlipping && isFirstHalf && half(prev, "top", { transformOrigin: "50% 100%", rotate: `x ${topFlapAngle}deg` }, (phase / 0.5) * 0.35)}
      {isFlipping && !isFirstHalf && half(cur, "bottom", { transformOrigin: "50% 0%", rotate: `x ${botFlapAngle}deg` }, ((1 - phase) / 0.5) * 0.35)}
      {/* recessed hinge: dark slot, a hairline of light under it, and a pin at each edge */}
      <div style={{ position: "absolute", left: 0, right: 0, top: h / 2 - h * 0.014, height: h * 0.028, background: COLORS.tileHinge }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: h / 2 + h * 0.014, height: 1.5, background: "rgba(255,255,255,0.10)" }} />
      {[h * 0.045, w - h * 0.045].map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: x - h * 0.035,
            top: h / 2 - h * 0.035,
            width: h * 0.07,
            height: h * 0.07,
            borderRadius: h,
            background: "radial-gradient(circle at 35% 30%, #8795B3, #3A4763 60%, #1C2538)",
            boxShadow: "0 1px 2px rgba(0,0,0,0.6)",
          }}
        />
      ))}
      {/* glossy top edge + landing flash + passing sheen */}
      <div style={{ position: "absolute", left: h * 0.04, right: h * 0.04, top: h * 0.025, height: h * 0.05, borderRadius: h, background: "linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0))" }} />
      {(flash > 0 || sheen > 0) && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: r,
            background: flash > 0 ? `rgba(160,200,255,${flash})` : `linear-gradient(110deg, transparent 30%, rgba(255,255,255,${sheen}) 50%, transparent 70%)`,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};

/**
 * The whole departure board: a framed panel with a header row (status lights + an amber LED label) and the
 * split-flap tiles in a recessed tray. This is the kit's hero object for hooks and post covers.
 * `label` is the LED text (e.g. the scene's kicker), `width` the outer width the board may use.
 */
export const DepartureBoard: React.FC<{
  word: string;
  label?: string;
  width: number;
  start?: number;
  maxSize?: number;
  flips?: number;
  cycle?: number;
  stagger?: number;
  isVisible?: boolean; // already on screen at frame 0 (first frame of a Short = its thumbnail)
}> = ({ word, label, width, start = 0, maxSize = 150, flips = 3, cycle = 6, stagger = 1.5, isVisible = false }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const k = Math.min(1, width / 920);
  const pad = Math.round(30 * k);
  const size = fitFlapSize(word, width - pad * 2 - 8, maxSize);
  const enter = isVisible ? 1 : spring({ frame: frame - start + 14, fps, config: SPRING.snappy });
  const breath = 0.5 + 0.5 * Math.sin((frame / 60) * Math.PI * 2);
  const head = Math.round(46 * k);
  const screw = (pos: React.CSSProperties) => (
    <div
      style={{
        position: "absolute",
        width: 16 * k,
        height: 16 * k,
        borderRadius: 16,
        background: "radial-gradient(circle at 35% 30%, #93A0BC, #414E6B 55%, #1A2234)",
        boxShadow: "inset 0 -1px 1px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.08)",
        ...pos,
      }}
    >
      <div style={{ position: "absolute", left: "20%", right: "20%", top: "44%", height: "12%", background: "rgba(0,0,0,0.55)", rotate: "35deg" }} />
    </div>
  );
  const light = (color: string, on: number) => (
    <div
      style={{
        width: 14 * k,
        height: 14 * k,
        borderRadius: 14,
        background: "#1B2740",
        boxShadow: "inset 0 1px 2px rgba(0,0,0,0.7)",
      }}
    >
      {on > 0 && <div style={{ width: "100%", height: "100%", borderRadius: 14, opacity: on, background: `radial-gradient(circle at 35% 30%, #fff, ${color} 55%)`, boxShadow: `0 0 ${12 * k}px ${color}, 0 0 ${3 * k}px ${color}` }} />}
    </div>
  );
  return (
    <div
      style={{
        position: "relative",
        padding: `${Math.round(18 * k)}px ${pad}px ${Math.round(30 * k)}px`,
        borderRadius: 36 * k,
        background: `linear-gradient(180deg, #16223E 0%, ${COLORS.boardFrame} 55%, #060B16 100%)`,
        border: `${Math.max(2, 3 * k)}px solid ${COLORS.boardEdge}`,
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.14), inset 0 -4px 0 rgba(0,0,0,0.5), 0 ${14 * k}px 0 ${COLORS.ink}`,
        opacity: enter,
        scale: String(0.92 + 0.08 * enter),
        translate: `0px ${(1 - enter) * 40}px`,
      }}
    >
      {screw({ left: 12 * k, top: 12 * k })}
      {screw({ right: 12 * k, top: 12 * k })}
      {screw({ left: 12 * k, bottom: 10 * k })}
      {screw({ right: 12 * k, bottom: 10 * k })}
      {/* header: status lights, LED label, small tricolour */}
      <div style={{ height: head, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${26 * k}px`, marginBottom: Math.round(14 * k) }}>
        <div style={{ display: "flex", gap: 9 * k, alignItems: "center" }}>
          {light("#25BE6B", 1)}
          {light(COLORS.led, breath)}
          {light(COLORS.flagRed, 0)}
        </div>
        {label && (
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 600,
              fontSize: 34 * k,
              letterSpacing: "0.16em",
              color: COLORS.led,
              textShadow: `0 0 ${14 * k}px rgba(255,181,46,0.65)`,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: width * 0.62,
            }}
          >
            {label.toUpperCase()}
          </div>
        )}
        <div style={{ display: "flex", width: 54 * k, height: 12 * k, borderRadius: 4, overflow: "hidden", opacity: 0.95 }}>
          {[COLORS.flagBlack, COLORS.flagRed, COLORS.flagGold].map((c) => (
            <div key={c} style={{ flex: 1, background: c }} />
          ))}
        </div>
      </div>
      {/* recessed tray holding the tiles */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          padding: `${Math.round(16 * k)}px 0 ${Math.round(24 * k)}px`,
          borderRadius: 22 * k,
          background: "linear-gradient(180deg, #04070E, #0A1222)",
          boxShadow: "inset 0 6px 14px rgba(0,0,0,0.85), inset 0 -1px 0 rgba(255,255,255,0.08)",
        }}
      >
        <SplitFlap word={word} start={start} size={size} flips={flips} cycle={cycle} stagger={stagger} isVisible={isVisible} />
      </div>
    </div>
  );
};
