/**
 * Brand tokens — taken from englishjobsgermany.com so videos, banner and site feel like one brand.
 * Change colours here only.
 */
export const COLORS = {
  // surfaces
  bg: "#FFFFFF",
  bgSoft: "#F6F7FA",
  card: "#FFFFFF",
  line: "#E4E6EB",
  // text
  ink: "#141414",
  inkSoft: "#525252",
  inkMute: "#8A8F98",
  // brand
  blue: "#1F6FEB",
  blueSoft: "#E8F0FE",
  blueLight: "#6FA3F7", // top of blue gradients
  blueDeep: "#1554C0", // bottom of blue gradients, pressed states
  inkDeep: "#0A0D14", // bottom of dark gradients
  // the logo's flag colours (a thin tricolour stripe is the kit's signature detail)
  flagBlack: "#1A1A1A",
  flagRed: "#DD1F26",
  flagGold: "#FFCE00",
  // departure-board details
  boardFrame: "#0A1222",
  boardEdge: "#2C3D63",
  led: "#FFB52E", // amber LED text on the board
  green: "#22A05A",
  greenSoft: "#E3F6EA",
  red: "#D93025",
  redSoft: "#FDE8E6",
  yellow: "#FFC53D",
  yellowSoft: "#FFF4D6",
  // split-flap tiles (the site's signature)
  tileTop: "#243458",
  tileBottom: "#0C1628",
  tileText: "#F7F1E3",
  tileHinge: "#050A14",
  // background glows (site hero)
  glowPeach: "rgba(255, 205, 160, 0.55)",
  glowLavender: "rgba(205, 196, 255, 0.55)",
  glowMint: "rgba(196, 238, 214, 0.50)",
  glowSky: "rgba(190, 215, 255, 0.45)",
  // captions
  capBg: "rgba(20, 20, 20, 0.92)",
  capText: "#FFFFFF",
  capActive: "#FFC53D",
} as const;

export const FONT = {
  display: "Barlow Condensed", // headlines, numbers, tiles
  body: "Inter", // labels, cards, captions
} as const;

export const SHADOW = {
  card: "0 18px 40px -12px rgba(15, 25, 45, 0.22), 0 2px 6px rgba(15, 25, 45, 0.06)",
  float: "0 30px 70px -20px rgba(15, 25, 45, 0.35), 0 4px 12px rgba(15, 25, 45, 0.08)",
  button: "0 14px 30px -10px rgba(31, 111, 235, 0.55)",
  tile: "0 10px 0 #060C18, 0 22px 30px -8px rgba(5, 10, 20, 0.45)",
} as const;

/**
 * The kit's look is transit signage, not app UI: flat fields, ink outlines, hard offset shadows, big condensed
 * type, yellow as the highlighter. No gradients, gloss, glows or soft multi-layer shadows on elements.
 */
export const EDGE = {
  line: `3px solid ${COLORS.ink}`,
  hard: `0 7px 0 ${COLORS.ink}`, // the one shadow: a solid offset, like a printed sign on a wall
  hardBlue: `0 7px 0 ${COLORS.blue}`,
} as const;

export const RADIUS = { card: 20, chip: 10, tile: 16 } as const;
