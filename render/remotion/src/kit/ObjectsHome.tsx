import { BeachchairObject } from "./ObjectBeachchair";
import { DoorbellObject } from "./ObjectDoorbell";
import { KeybundleObject } from "./ObjectKeybundle";
import { MovingboxObject } from "./ObjectMovingbox";
import { TiltwindowObject } from "./ObjectTiltwindow";
import { PowersocketObject } from "./ObjectPowersocket";
import { SupermarketbeltObject } from "./ObjectSupermarketbelt";
import { BikeparkingObject } from "./ObjectBikeparking";
import { SchoolconeObject } from "./ObjectSchoolcone";
import { AdventwreathObject } from "./ObjectAdventwreath";
import { BarbecueObject } from "./ObjectBarbecue";
import { TrailsignObject } from "./ObjectTrailsign";
import { RotarydryerObject } from "./ObjectRotarydryer";
import { RacletteObject } from "./ObjectRaclette";
import { SnowshovelObject } from "./ObjectSnowshovel";
import { SmokedetectorObject } from "./ObjectSmokedetector";
import { SbahndoorObject } from "./ObjectSbahndoor";
import { TicketmachineObject } from "./ObjectTicketmachine";
import { MailboxkeyObject } from "./ObjectMailboxkey";
import { KitchenetteObject } from "./ObjectKitchenette";
import { ChristmasmarketObject } from "./ObjectChristmasmarket";
import { FirstaidboxObject } from "./ObjectFirstaidbox";
import { AllotmentObject } from "./ObjectAllotment";
import { BakerycounterObject } from "./ObjectBakerycounter";
import { SleepertrainObject } from "./ObjectSleepertrain";
import { WashingmachineObject } from "./ObjectWashingmachine";
import { BeergardenObject } from "./ObjectBeergarden";
import { EasterbranchObject } from "./ObjectEasterbranch";
import { EvchargerObject } from "./ObjectEvcharger";
import type { Draw } from "./objectStyle";

/**
 * Living in Germany: at home, in the street, on the way. Every object is built from photos and simulated physics and has a file of its own
 * (Object<Name>.tsx, with its movement in <name>Motion.ts). They share one camera (homeSpace.ts).
 */
export const HOME_OBJECTS: Record<string, Draw> = {
  doorbell: DoorbellObject,
  movingbox: MovingboxObject,
  tiltwindow: TiltwindowObject,
  keybundle: KeybundleObject,
  beachchair: BeachchairObject,
  powersocket: PowersocketObject,
  supermarketbelt: SupermarketbeltObject,
  bikeparking: BikeparkingObject,
  schoolcone: SchoolconeObject,
  adventwreath: AdventwreathObject,
  barbecue: BarbecueObject,
  trailsign: TrailsignObject,
  rotarydryer: RotarydryerObject,
  raclette: RacletteObject,
  snowshovel: SnowshovelObject,
  smokedetector: SmokedetectorObject,
  sbahndoor: SbahndoorObject,
  ticketmachine: TicketmachineObject,
  mailboxkey: MailboxkeyObject,
  kitchenette: KitchenetteObject,
  christmasmarket: ChristmasmarketObject,
  firstaidbox: FirstaidboxObject,
  allotment: AllotmentObject,
  bakerycounter: BakerycounterObject,
  sleepertrain: SleepertrainObject,
  washingmachine: WashingmachineObject,
  beergarden: BeergardenObject,
  easterbranch: EasterbranchObject,
  evcharger: EvchargerObject,
};
