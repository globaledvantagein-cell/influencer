import type { Pack } from "./pack";
import { capsInTheAir } from "./pack27Caps";
import { chalkAlive } from "./pack27Chalk";
import { cvAssemble } from "./pack27Cv";
import { workshopBuild } from "./pack27Workshop";

/**
 * Effects of pack 27, "Study & First Job" and "Career Tuesday": `scene` = behind a whole scene, `object` = round the hero object
 * [effect, frames after it appears]. All four are in two parts that share one clock; each has a file of its own.
 */
export const pack27 = {
  scene: { chalkAlive: chalkAlive.scene, capsInTheAir: capsInTheAir.scene, workshopBuild: workshopBuild.scene, cvAssemble: cvAssemble.scene },
  object: { chalkAlive: chalkAlive.object, capsInTheAir: capsInTheAir.object, workshopBuild: workshopBuild.object, cvAssemble: cvAssemble.object },
} satisfies Pack;
