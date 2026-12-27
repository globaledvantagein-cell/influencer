import { CalculatorObject } from "./ObjectCalculator";
import { HealthcardObject } from "./ObjectHealthcard";
import { PfandObject } from "./ObjectPfand";
import { WasherObject } from "./ObjectWasher";
import { type Draw } from "./objectStyle";
import { WifiObject } from "./ObjectWifi";
import { RecyclingObject } from "./ObjectRecycling";
import { ChristmasObject } from "./ObjectChristmas";
import { CartObject } from "./ObjectCart";
import { BakeryObject } from "./ObjectBakery";
import { CarObject } from "./ObjectCar";

/**
 * Everyday Germany: the things a newcomer meets in the first weeks. Machines run, doors open, things sink in;
 * every loop is continuous, so an object is alive for as long as its scene lasts.
 */
export const DAILY_OBJECTS: Record<string, Draw> = {
  calculator: CalculatorObject,
  healthcard: HealthcardObject,
  pfand: PfandObject,
  bakery: BakeryObject,
  cart: CartObject,
  washer: WasherObject,
  car: CarObject,
  christmas: ChristmasObject,
  wifi: WifiObject,
  recycling: RecyclingObject,
};
