import { BerlinObject } from "./ObjectBerlin";
import { CologneObject } from "./ObjectCologne";
import { FrankfurtObject } from "./ObjectFrankfurt";
import { HamburgObject } from "./ObjectHamburg";
import { MunichObject } from "./ObjectMunich";
import type { Draw } from "./objectStyle";

/**
 * German cities, each known by its landmark, built as a small model on a plate: the buildings go up piece by piece, then
 * the city moves (a train, a crane loading a ship, a plane over the towers). Named after the city, in English.
 */
export const CITY_OBJECTS: Record<string, Draw> = {
  berlin: BerlinObject,
  munich: MunichObject,
  hamburg: HamburgObject,
  cologne: CologneObject,
  frankfurt: FrankfurtObject,
};
