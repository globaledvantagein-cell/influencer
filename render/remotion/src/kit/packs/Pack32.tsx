import type { Pack } from "./pack";
import { StatesFloat, StatesPuzzle } from "./pack32PuzzleView";
import { RailNight, RailRing } from "./pack32RailView";
import { RentScale } from "./pack32ScaleView";
import { CityMorph } from "./pack32SkylineView";

/** Effects of pack 32: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack32 = { scene: { statesPuzzle: StatesPuzzle, rentScale: RentScale, railNight: RailNight, cityMorph: CityMorph }, object: { statesPuzzle: [StatesFloat, 0], railNight: [RailRing, 0] } } satisfies Pack;
