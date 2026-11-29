import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { FONT } from "./theme";

// Local, licence-safe fonts (OFL). loadFont() holds the render until they are ready.
const faces: [string, string, string][] = [
  [FONT.display, "fonts/BarlowCondensed-Medium.ttf", "500"],
  [FONT.display, "fonts/BarlowCondensed-SemiBold.ttf", "600"],
  [FONT.display, "fonts/BarlowCondensed-Bold.ttf", "700"],
  [FONT.body, "fonts/Inter-Regular.otf", "400"],
  [FONT.body, "fonts/Inter-SemiBold.otf", "600"],
  [FONT.body, "fonts/Inter-Bold.otf", "700"],
  ["Inter Display", "fonts/InterDisplay-Black.otf", "900"],
];

export const fontsReady = Promise.all(
  faces.map(([family, file, weight]) => loadFont({ family, url: staticFile(file), weight })),
);
