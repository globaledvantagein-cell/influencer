import { CheckObject } from "./ObjectCheck";
export { CHECK_TOUCH } from "./ObjectCheck";
import { type Draw } from "./objectStyle";
import { ChatObject } from "./ObjectChat";
import { BriefcaseObject } from "./ObjectBriefcase";
import { ShieldObject } from "./ObjectShield";
import { CrossObject } from "./ObjectCross";
import { EuroObject } from "./ObjectEuro";

/**
 * The six objects our videos use most: check, euro, shield, chat, cross, briefcase. Each one plays a small story
 * in four beats: it assembles, winds up, does the thing it means, then stays alive with quiet secondary motion.
 */

export const CORE_OBJECTS: Record<string, Draw> = {
  check: CheckObject,
  euro: EuroObject,
  shield: ShieldObject,
  chat: ChatObject,
  cross: CrossObject,
  briefcase: BriefcaseObject,
};
