import type { Pack } from "./pack";
import { CalmCrane } from "./pack30Crane";
import { CalmDesk } from "./pack30Desk";
import { CalmMeadow } from "./pack30Meadow";
import { CalmRiver } from "./pack30River";
import { CalmTown } from "./pack30Town";
import { CalmTrain } from "./pack30Train";

/** Calm, pale sceneries for the lower part of the picture: they stand behind lists, bars and comparisons and never ask to be looked at. */
/** Effects of pack 30: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack30 = { scene: { calmTown: CalmTown, calmTrain: CalmTrain, calmRiver: CalmRiver, calmDesk: CalmDesk, calmMeadow: CalmMeadow, calmCrane: CalmCrane }, object: {} } satisfies Pack;
