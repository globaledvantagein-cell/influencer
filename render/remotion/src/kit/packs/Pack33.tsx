import type { Pack } from "./pack";
import { ClimbRing, ClimbScene } from "./pack33Climb";
import { MachineRing, MachineScene } from "./pack33Machine";
import { MythFilm, MythScene } from "./pack33Myth";
import { SandLeaves, SandScene } from "./pack33Sand";

/** Effects of pack 33, Rules and deadlines: `scene` = behind a whole scene, `object` = round the hero object [effect, ticks after it appears]. */
export const pack33 = {
  scene: { paperMachine: MachineScene, mythBreaks: MythScene, deadlineSand: SandScene, pointsClimb: ClimbScene },
  object: { paperMachine: [MachineRing, 10], mythBreaks: [MythFilm, 4], deadlineSand: [SandLeaves, 8], pointsClimb: [ClimbRing, 8] },
} satisfies Pack;
