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
import { PhotoboothObject } from "./ObjectPhotobooth";
import { TicketnumberObject } from "./ObjectTicketnumber";
import { DepartureboardObject } from "./ObjectDepartureboard";
import { LecturehallObject } from "./ObjectLecturehall";
import { ToolboxcartObject } from "./ObjectToolboxcart";
import { SolarroofObject } from "./ObjectSolarroof";
import { LanguageappObject } from "./ObjectLanguageapp";
import { HospitalbedObject } from "./ObjectHospitalbed";
import { DroneObject } from "./ObjectDrone";
import { WeldingbenchObject } from "./ObjectWeldingbench";
import { BluecollarbenchObject } from "./ObjectBluecollarbench";
import { CareroomObject } from "./ObjectCareroom";
import { HotelreceptionObject } from "./ObjectHotelreception";
import { CncmachineObject } from "./ObjectCncmachine";
import { ProbationcalendarObject } from "./ObjectProbationcalendar";
import { SalarytableObject } from "./ObjectSalarytable";
import { PaycheckphoneObject } from "./ObjectPaycheckphone";
import { ExamhallObject } from "./ObjectExamhall";
import { TimeclockObject } from "./ObjectTimeclock";
import { CargobikeObject } from "./ObjectCargobike";
import { DentistchairObject } from "./ObjectDentistchair";
import { BuscockpitObject } from "./ObjectBuscockpit";
import { CarworkshopObject } from "./ObjectCarworkshop";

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
  photobooth: PhotoboothObject,
  ticketnumber: TicketnumberObject,
  departureboard: DepartureboardObject,
  lecturehall: LecturehallObject,
  toolboxcart: ToolboxcartObject,
  solarroof: SolarroofObject,
  languageapp: LanguageappObject,
  hospitalbed: HospitalbedObject,
  drone: DroneObject,
  weldingbench: WeldingbenchObject,
  bluecollarbench: BluecollarbenchObject,
  careroom: CareroomObject,
  hotelreception: HotelreceptionObject,
  cncmachine: CncmachineObject,
  probationcalendar: ProbationcalendarObject,
  salarytable: SalarytableObject,
  paycheckphone: PaycheckphoneObject,
  examhall: ExamhallObject,
  cargobike: CargobikeObject,
  dentistchair: DentistchairObject,
  buscockpit: BuscockpitObject,
  carworkshop: CarworkshopObject,
};
