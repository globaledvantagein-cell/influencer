import type { Pack } from "./pack";
import { BeamLens, SearchBeam } from "./pack23Beam";
import { JobMagnet, MagnetRing } from "./pack23Magnet";
import { LettersRound, OfferRain } from "./pack23Rain";
import { HiringStreet, ShopFront } from "./pack23Street";

/** Effects of pack 23, "Jobs of the Week": `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack23 = { scene: { jobMagnet: JobMagnet, searchBeam: SearchBeam, hiringStreet: HiringStreet, offerRain: OfferRain }, object: { jobMagnet: [MagnetRing, -6], searchBeam: [BeamLens, -4], hiringStreet: [ShopFront, -4], offerRain: [LettersRound, -4] } } satisfies Pack;
