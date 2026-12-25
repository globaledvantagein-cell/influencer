import type { Pack } from "./pack";
import { CityFolds } from "./pack28City";
import { MazeRibbon, OfficeMaze } from "./pack28Maze";
import { RainToSun } from "./pack28Rain";
import { RoomShelf, RoomUnpacks } from "./pack28Room";

/** Life and work in Germany: the way through the offices, a town that folds up round you, moving in, the sun after the rain. */
/** Effects of pack 28: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack28 = { scene: { officeMaze: OfficeMaze, cityFolds: CityFolds, roomUnpacks: RoomUnpacks, rainToSun: RainToSun }, object: { officeMaze: [MazeRibbon, 0], roomUnpacks: [RoomShelf, 0] } } satisfies Pack;
