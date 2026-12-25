import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { COLORS, EDGE, FONT, FlagStripe, STILL_AT, SceneObject, storyAt } from "../kit";
import "../kit/fonts";

/**
 * Thumbnails in the kit's signage style (rendered as stills by render/images/poster.py):
 *  - Thumbnail 1280×720  YouTube thumbnail, variant "a" (light, object right) and "b" (dark board, object left)
 *  - Cover     1080×1920 Short / Reel cover; everything inside the centre 1080×1350 (Instagram grid crop)
 * Layout is decided in Python (poster.py measures the real font): `lines` and `size` come in as props, so the
 * phone-readability check there matches what is drawn here. Text is only what cues.json gives: no extra claims.
 */
export type ThumbProps = {
  lines: string[]; // headline lines, already broken
  size: number; // headline font size in px
  accent?: string;
  icon?: string;
  variant?: "a" | "b";
  site?: string;
};

const NUM = /\d/;
const SETTLED = 60; // the still is rendered at frame STILL: every object has landed
const STILL = 75;
const COMPLETE = 135; // tick of the story at which an object without a best moment of its own is drawn

const Headline: React.FC<{ lines: string[]; size: number; dark: boolean; align: "left" | "center" }> = ({ lines, size, dark, align }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : "center", gap: size * 0.04 }}>
    {lines.map((line, i) => (
      <div key={i} style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.005em", whiteSpace: "nowrap", color: dark ? COLORS.tileText : COLORS.ink }}>
        {line.split(" ").map((w, j) => {
          const isNumber = NUM.test(w);
          return (
            <React.Fragment key={j}>
              {j > 0 && " "}
              {isNumber ? (
                dark ? (
                  <span style={{ color: COLORS.led }}>{w}</span>
                ) : (
                  <span style={{ background: COLORS.yellow, padding: `0 ${size * 0.08}px`, boxShadow: EDGE.hard, border: EDGE.line, borderRadius: 6 }}>{w}</span>
                )
              ) : (
                w
              )}
            </React.Fragment>
          );
        })}
      </div>
    ))}
  </div>
);

const Accent: React.FC<{ text: string; size: number; dark: boolean }> = ({ text, size, dark }) => (
  <div
    style={{
      fontFamily: FONT.body,
      fontWeight: 700,
      fontSize: text.length > 22 ? size * 0.85 : size,
      lineHeight: 1.15,
      whiteSpace: "nowrap",
      padding: `${size * 0.28}px ${size * 0.55}px`,
      borderRadius: 10,
      background: dark ? COLORS.yellow : COLORS.ink,
      color: dark ? COLORS.ink : COLORS.bg,
      border: dark ? EDGE.line : `3px solid ${COLORS.ink}`,
      boxShadow: dark ? "none" : `0 7px 0 ${COLORS.flagGold}`,
      maxWidth: "100%",
    }}
  >
    {text}
  </div>
);

const SiteMark: React.FC<{ site: string; size: number; dark: boolean }> = ({ site, size, dark }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.45 }}>
    <Img src={staticFile("brand/logo.png")} style={{ height: size * 1.7, width: "auto" }} />
    <span style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: size, color: dark ? COLORS.tileText : COLORS.inkSoft }}>{site}</span>
  </div>
);

/** The object on a round sign: a solid disc with an ink ring and the kit's hard offset shadow. */
const ObjectDisc: React.FC<{ icon: string; size: number; dark: boolean }> = ({ icon, size, dark }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: dark ? COLORS.tileTop : COLORS.yellow,
      border: `5px solid ${dark ? COLORS.boardEdge : COLORS.ink}`,
      boxShadow: `0 12px 0 ${dark ? COLORS.inkDeep : COLORS.ink}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <SceneObject name={icon} start={-SETTLED} size={size * 0.66} from={Math.max(0, (STILL_AT[icon] ?? COMPLETE) - storyAt(SETTLED + STILL))} />
  </div>
);

export const Thumbnail: React.FC<ThumbProps> = ({ lines, size, accent, icon = "briefcase", variant = "a", site = "englishjobsgermany.com" }) => {
  const dark = variant === "b";
  const text = (
    <div style={{ position: "absolute", top: 0, bottom: 0, left: dark ? 560 : 70, width: 660, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
      <FlagStripe width={150} height={12} isSettled />
      <Headline lines={lines} size={size} dark={dark} align="left" />
      {accent && (
        <div style={{ display: "flex" }}>
          <Accent text={accent} size={40} dark={dark} />
        </div>
      )}
    </div>
  );
  return (
    <AbsoluteFill style={{ background: dark ? COLORS.boardFrame : COLORS.bgSoft }}>
      {/* a faint board grid gives the flat field some texture without gradients */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${dark ? "rgba(255,255,255,0.04)" : "rgba(20,20,20,0.045)"} 2px, transparent 2px), linear-gradient(90deg, ${dark ? "rgba(255,255,255,0.04)" : "rgba(20,20,20,0.045)"} 2px, transparent 2px)`,
          backgroundSize: "64px 64px",
        }}
      />
      <div style={{ position: "absolute", top: 110, left: dark ? 70 : 790 }}>
        <ObjectDisc icon={icon} size={440} dark={dark} />
      </div>
      {text}
      <div style={{ position: "absolute", bottom: 34, left: dark ? 560 : 74 }}>
        <SiteMark site={site} size={24} dark={dark} />
      </div>
    </AbsoluteFill>
  );
};

export const Cover: React.FC<ThumbProps> = ({ lines, size, accent, icon = "briefcase", site = "englishjobsgermany.com" }) => (
  <AbsoluteFill style={{ background: COLORS.bgSoft }}>
    <AbsoluteFill
      style={{
        backgroundImage: "linear-gradient(rgba(20,20,20,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(20,20,20,0.045) 2px, transparent 2px)",
        backgroundSize: "72px 72px",
      }}
    />
    {/* everything inside y 285–1635 (Instagram's 1080×1350 grid crop) */}
    <div style={{ position: "absolute", left: 80, right: 80, top: 285, height: 1350, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 44 }}>
      <ObjectDisc icon={icon} size={500} dark={false} />
      <FlagStripe width={180} height={14} isSettled />
      <div style={{ textAlign: "center" }}>
        <Headline lines={lines} size={size} dark={false} align="center" />
      </div>
      {accent && <Accent text={accent} size={58} dark={false} />}
    </div>
    <div style={{ position: "absolute", top: 1660, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <SiteMark site={site} size={36} dark={false} />
    </div>
  </AbsoluteFill>
);
