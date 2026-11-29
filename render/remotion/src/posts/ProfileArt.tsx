import React from "react";
import { AbsoluteFill } from "remotion";
import { Background, COLORS, Chip, FONT, IconBadge, SplitFlap } from "../kit";
import "../kit/fonts";

/**
 * Profile art for the social accounts (stills, rendered at frame 85):
 *  - FacebookCover  1640×624. Phones crop to the centre ~1110×624, so everything sits in the centre 1000 px.
 *  - HighlightCover 1080×1920 Instagram Story-highlight cover: one icon in the circle Instagram shows + a label.
 */
export const FacebookCover: React.FC = () => (
  <AbsoluteFill>
    <style>{"*, *::before, *::after { box-sizing: border-box; }"}</style>
    <Background accent={1} />
    <div style={{ position: "absolute", left: 320, right: 320, top: 60, bottom: 60, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 80, color: COLORS.ink, lineHeight: 1, whiteSpace: "nowrap" }}>English jobs in</span>
        <SplitFlap word="GERMANY" size={92} cycle={2} flips={2} />
      </div>
      <div style={{ fontFamily: FONT.display, fontWeight: 600, fontSize: 52, color: COLORS.inkSoft }}>German not required.</div>
      <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
        <Chip label="7,000+ English-speaking jobs" size={30} dot={COLORS.green} />
        <Chip label="▶  New Short every day" size={30} variant="blue" />
      </div>
    </div>
  </AbsoluteFill>
);

export type HighlightProps = { icon: string; label: string; color?: string };

// Instagram shows highlight covers as a circle cut from the centre, so the icon sits exactly in the middle.
// `label` is only the file name; the highlight's title is typed in Instagram.
export const HighlightCover: React.FC<HighlightProps> = ({ icon, color }) => (
  <AbsoluteFill>
    <Background accent={2} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <IconBadge name={icon} size={620} bg={color ?? COLORS.blue} hasRing={false} isIdle={false} />
    </AbsoluteFill>
  </AbsoluteFill>
);
