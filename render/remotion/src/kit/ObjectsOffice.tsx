import type { Draw } from "./objectStyle";
import { CementmixerObject } from "./ObjectCementmixer";
import { ApplicationfolderObject } from "./ObjectApplicationfolder";
import { DatestampObject } from "./ObjectDatestamp";
import { DiplomaObject } from "./ObjectDiploma";
import { FilingcabinetObject } from "./ObjectFilingcabinet";
import { MicroscopeObject } from "./ObjectMicroscope";
import { ForkliftObject } from "./ObjectForklift";
import { NoticeboardObject } from "./ObjectNoticeboard";
import { BookshelfObject } from "./ObjectBookshelf";
import { LabbenchObject } from "./ObjectLabbench";
import { OfficechairObject } from "./ObjectOfficechair";
import { ServerrackObject } from "./ObjectServerrack";
import { ShredderObject } from "./ObjectShredder";
import { TurnstileObject } from "./ObjectTurnstile";
import { VideocallObject } from "./ObjectVideocall";
import { WhiteboardObject } from "./ObjectWhiteboard";
import { RingbinderObject } from "./ObjectRingbinder";
import { Printer3dObject } from "./ObjectPrinter3d";
import { RobotarmObject } from "./ObjectRobotarm";
import { TimeclockObject } from "./ObjectTimeclock";

/**
 * At work, applying and studying: papers, desks and devices. Every object is built from photos and simulated physics and has a file of its own
 * (Object<Name>.tsx, with its movement in <name>Motion.ts).
 */
export const OFFICE_OBJECTS: Record<string, Draw> = {
  ringbinder: RingbinderObject,
  noticeboard: NoticeboardObject,
  timeclock: TimeclockObject,
  diploma: DiplomaObject,
  filingcabinet: FilingcabinetObject,
  videocall: VideocallObject,
  datestamp: DatestampObject,
  shredder: ShredderObject,
  officechair: OfficechairObject,
  bookshelf: BookshelfObject,
  whiteboard: WhiteboardObject,
  labbench: LabbenchObject,
  robotarm: RobotarmObject,
  applicationfolder: ApplicationfolderObject,
  microscope: MicroscopeObject,
  forklift: ForkliftObject,
  turnstile: TurnstileObject,
  serverrack: ServerrackObject,
  printer3d: Printer3dObject,
  cementmixer: CementmixerObject,
};
