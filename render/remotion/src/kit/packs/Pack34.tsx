import type { Pack } from "./pack";
import { LetterLamps, LetterShop } from "./pack34Letters";
import { PortalPapers, PortalScene } from "./pack34Portal";
import { SunriseTown } from "./pack34Sunrise";
import { ThreadsHome } from "./pack34Threads";

/** Effects of pack 34: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack34 = {
  scene: { portalOpen: PortalScene, giantLetters: LetterShop, threadsHome: ThreadsHome, sunriseTown: SunriseTown },
  object: { portalOpen: [PortalPapers, 0], giantLetters: [LetterLamps, 0] },
} satisfies Pack;
