import type { Pack } from "./pack";
import { BruttoNetto, BruttoNettoRing } from "./pack26Brutto";
import { PayClimb, PayClimbShoulder } from "./pack26Climb";
import { GoldDust, GoldDustOrbit } from "./pack26Dust";
import { MintStrike, MintStrikeFlakes } from "./pack26Mint";

/**
 * "What It Pays": the pay of a role, brutto and netto, minimum wage, pay during an Ausbildung. Pictures without figures: nothing here
 * can be read as an amount or a share. `scene` = behind a whole scene, `object` = round the hero object [effect, ticks after it
 * appears]; both parts of an effect share one clock.
 */
export const pack26 = {
  scene: { bruttoNetto: BruttoNetto, mintStrike: MintStrike, payClimb: PayClimb, goldDust: GoldDust },
  object: { bruttoNetto: [BruttoNettoRing, 6], mintStrike: [MintStrikeFlakes, 4], payClimb: [PayClimbShoulder, 4], goldDust: [GoldDustOrbit, 4] },
} satisfies Pack;
