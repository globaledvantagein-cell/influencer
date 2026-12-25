import type { Pack } from "./pack";
import { BellPetals, BellRope } from "./pack29BellsView";
import { FunnelMill, FunnelSwirl } from "./pack29FunnelView";
import { RoutesArrive, WorldMeets } from "./pack29RoutesView";
import { SiteAssembly, SiteTokens } from "./pack29SiteView";

/** Effects of pack 29: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack29 = {
  scene: { filterFunnel: FunnelMill, worldRoutes: WorldMeets, siteBuilds: SiteAssembly, alertBells: BellRope },
  object: { filterFunnel: [FunnelSwirl, 6], worldRoutes: [RoutesArrive, 6], siteBuilds: [SiteTokens, 6], alertBells: [BellPetals, 6] },
} satisfies Pack;
