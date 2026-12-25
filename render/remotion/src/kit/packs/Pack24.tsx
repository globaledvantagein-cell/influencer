import type { Pack } from "./pack";
import { BorderMist, BorderScene } from "./pack24BorderOpens";
import { WeaveFoil, WeaveScene } from "./pack24GuillocheWeave";
import { NewsRings, NewsScene } from "./pack24NewsWave";
import { BreakDust, BreakScene } from "./pack24RuleBreaks";

/** Effects of pack 24, Visa & News: `scene` = behind a whole scene, `object` = round the hero object [effect, ticks after it appears]. */
export const pack24 = {
  scene: { guillocheWeave: WeaveScene, borderOpens: BorderScene, ruleBreaks: BreakScene, newsWave: NewsScene },
  object: { guillocheWeave: [WeaveFoil, 14], borderOpens: [BorderMist, 0], ruleBreaks: [BreakDust, 8], newsWave: [NewsRings, 12] },
} satisfies Pack;
