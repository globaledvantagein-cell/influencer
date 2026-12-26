import type { Pack } from "./pack";
import { CallComesIn, CallRings } from "./pack31Call";
import { DoorBehind, DoorsOpen } from "./pack31Doors";
import { ScannerGate, ScannerRing } from "./pack31Gate";
import { AnswerPuzzle, PuzzleRing } from "./pack31Puzzle";

/** Getting the interview: the machine that reads the CV, the doors that open, the call that comes in, the answers that fit. */
/** Effects of pack 31: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack31 = { scene: { scannerGate: ScannerGate, doorsOpen: DoorsOpen, callComesIn: CallComesIn, answerPuzzle: AnswerPuzzle }, object: { scannerGate: [ScannerRing, 0], doorsOpen: [DoorBehind, 0], callComesIn: [CallRings, 0], answerPuzzle: [PuzzleRing, 0] } } satisfies Pack;
