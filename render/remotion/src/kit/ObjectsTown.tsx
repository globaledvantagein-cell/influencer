import { AnmeldungObject } from "./ObjectAnmeldung";
import { AtmObject } from "./ObjectAtm";
import { DonerObject } from "./ObjectDoner";
import { FridgeObject } from "./ObjectFridge";
import { HeatingObject } from "./ObjectHeating";
import { PostboxObject } from "./ObjectPostbox";
import { TramObject } from "./ObjectTram";
import type { Draw } from "./objectStyle";

/**
 * Around town and at home in Germany. Every object is built from photos and simulated physics and has a file of its own
 * (Object<Name>.tsx, with its movement in <name>Motion.ts).
 */
export const TOWN_OBJECTS: Record<string, Draw> = {
  tram: TramObject,
  atm: AtmObject,
  postbox: PostboxObject,
  doner: DonerObject,
  anmeldung: AnmeldungObject,
  fridge: FridgeObject,
  heating: HeatingObject,
};
