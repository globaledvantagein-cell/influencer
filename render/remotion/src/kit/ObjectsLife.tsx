import { blend, roll, soft } from "./calm";
import { swell } from "./motion";
import { AquariumObject } from "./ObjectAquarium";
import { BeehiveObject } from "./ObjectBeehive";
import { BooksObject } from "./ObjectBooks";
import { CradleObject } from "./ObjectCradle";
import { ElevatorObject } from "./ObjectElevator";
import { FlagObject } from "./ObjectFlag";
import { CableCarObject } from "./ObjectCableCar";
import { BreadovenObject } from "./ObjectBreadoven";
import { CandleObject } from "./ObjectCandle";
import { CoinObject } from "./ObjectCoin";
import { DayTownObject } from "./ObjectDayTown";
import { DominoObject } from "./ObjectDomino";
import { CuckooObject } from "./ObjectCuckoo";
import { BalloonObject } from "./ObjectBalloon";
import { BubbleObject } from "./ObjectBubble";
import { CraneObject } from "./ObjectCrane";
import { DrawbridgeObject } from "./ObjectDrawbridge";
import { DropObject } from "./ObjectDrop";
import { FerrisObject } from "./ObjectFerris";
import { FlockObject } from "./ObjectFlock";
import { GlassObject } from "./ObjectGlass";
import { HourglassObject } from "./ObjectHourglass";
import { LetterObject } from "./ObjectLetter";
import { LighthouseObject } from "./ObjectLighthouse";
import { MusicBoxObject } from "./ObjectMusicBox";
import { AirportObject } from "./ObjectAirport";
import { PinballObject } from "./ObjectPinball";
import { SorterObject } from "./ObjectSorter";
import { PressObject } from "./ObjectPress";
import { MokaObject } from "./ObjectMoka";
import { OrreryObject } from "./ObjectOrrery";
import { RecordObject } from "./ObjectRecord";
import { TurbineObject } from "./ObjectTurbine";
import { LocoObject } from "./ObjectLoco";
import { MarblesObject } from "./ObjectMarbles";
import { LockObject } from "./ObjectLock";
import { PaperPlaneObject } from "./ObjectPaperPlane";
import { PopupObject } from "./ObjectPopup";
import { SafeObject } from "./ObjectSafe";
import { ScaleObject } from "./ObjectScale";
import { SnowGlobeObject } from "./ObjectSnowGlobe";
import { StormObject } from "./ObjectStorm";
import { SunflowerObject } from "./ObjectSunflower";
import { TowerCraneObject } from "./ObjectTowerCrane";
import { TypewriterObject } from "./ObjectTypewriter";
import { VendingObject } from "./ObjectVending";
import { WaterLockObject } from "./ObjectWaterLock";
import { WatchObject } from "./ObjectWatch";
import { BLUE, GREEN, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L, d, o, type Draw } from "./objectStyle";
import { RocketObject } from "./ObjectRocket";
import { SuitcaseObject } from "./ObjectSuitcase";
import { TrainObject } from "./ObjectTrain";
import { UmbrellaObject } from "./ObjectUmbrella";
import { UniversityObject } from "./ObjectUniversity";
import { FlatObject } from "./ObjectFlat";

/** Object library, part: moving and living objects (suitcase, train, keys, flat …). Same drawing style as Objects.tsx (see objectStyle.tsx). */
const TYRE = "#2B2F38";


const WOOD = "#8A5A3A";

/**
 * Bike: a Dutch-style city bike put together part by part (wheels, step-through frame, saddle and bars, basket
 * with bread and flowers), then ridden: the kickstand folds up, the crank and spokes turn, the chain runs in
 * its guard, the lamp comes on, the road slides by and the bell gives one ring.
 */
const BikeObject: Draw = ({ t }) => {
  const wheelsIn = soft(t, 0, 21);
  const frameIn = soft(t, 8, 30);
  const cockpitIn = soft(t, 17, 38);
  const basketIn = soft(t, 25, 46);
  const stand = soft(t, 40, 54);
  const live = soft(t, 44, 63);
  const run = roll(t, 42, 36);
  const wheelTurn = run * 4.6;
  const crankTurn = 35 + run * 2.1;
  const bob = Math.sin(t / 9) * 0.6 * live;
  const ring = swell((t - 62) / 50);
  // a painted steel tube: ink edge, colour, a light line along its upper side
  const tube = (path: string, width = 5, color: string = BLUE) => (
    <>
      <path d={path} fill="none" stroke={INK} strokeWidth={width + 4.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" transform="translate(-0.9 -0.9)" />
    </>
  );
  const wheel = (cx: number, from: number) => (
    <g transform={`translate(${cx + (1 - wheelsIn) * from} 142) rotate(${wheelTurn + (1 - wheelsIn) * from * 2})`} opacity={Math.min(1, wheelsIn * 3)}>
      <circle r="33" fill="none" stroke={INK} strokeWidth="8" />
      <circle r="33" fill="none" stroke={TYRE} strokeWidth="4" />
      <circle r="33" fill="none" stroke={PAPER} strokeWidth="1.1" strokeDasharray="16 88" opacity="0.7" />
      <circle r="28" fill="none" stroke={GREY} strokeWidth="2.6" />
      <circle r="26.4" fill="none" stroke={INK} strokeWidth="0.9" />
      {/* tangential spokes: each leaves the hub flange at an angle, as on a real wheel */}
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const b = a + (i % 2 ? 0.75 : -0.75);
        return <path key={i} d={`M${Math.cos(b) * 4.4} ${Math.sin(b) * 4.4} L${Math.cos(a) * 26.6} ${Math.sin(a) * 26.6}`} stroke={INK} strokeWidth="0.95" />;
      })}
      <rect x="-3" y="-20" width="6" height="7" rx="1.6" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="-3" y="13" width="6" height="7" rx="1.6" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <path d="M0 -26 V-31" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <circle r="5.2" fill={GREY} stroke={INK} strokeWidth="2.2" />
      <circle r="1.7" fill={INK} />
    </g>
  );
  const pedal = (turn: number) => {
    const a = (turn * Math.PI) / 180;
    const x = 94 + Math.cos(a) * 15;
    const y = 146 + Math.sin(a) * 15;
    return (
      <g opacity={Math.min(1, frameIn * 2)}>
        <path d={`M94 146 L${x} ${y}`} stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
        <path d={`M94 146 L${x} ${y}`} stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
        <rect x={x - 6.5} y={y - 2.8} width="13" height="5.6" rx="1.8" fill={TYRE} stroke={INK} strokeWidth="2" />
        <path d={`M${x - 3.6} ${y} h7.2`} stroke={YELLOW} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <>
      {/* road */}
      <path d="M8 181 H192" {...o} opacity={soft(t, 0, 14)} />
      <path d="M12 188 H188" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeDasharray="18 13" strokeDashoffset={run * 2.6} opacity={0.42 * soft(t, 0, 14)} />
      {[64, 96, 118].map((y, i) => {
        const p = (run / 40 + i / 3) % 1;
        return <path key={y} d={`M${24 - p * 26} ${y} h${13 - i * 2}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity={live * 0.35 * swell(p)} />;
      })}
      {wheel(48, -46)}
      {wheel(154, 46)}
      {pedal(crankTurn + 180)}
      <g transform={`translate(0 ${(1 - frameIn) * -46 + bob})`} opacity={Math.min(1, frameIn * 2.5)}>
        {/* kickstand, folding back */}
        <g transform={`rotate(${stand * 74} 78 148)`}>
          <path d="M78 148 L70 178" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M78 148 L70 177" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* mudguards with stays, coat guard, rear lamp */}
        <path d="M48 104 L83 118 L78 140 L54 141 Z" fill={INK} opacity="0.14" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M50 141 L${54 + i * 6} ${107 + i * 2.6}`} stroke={INK} strokeWidth="0.9" opacity="0.7" />
        ))}
        {tube("M9.5 146 A38.5 38.5 0 0 1 79 119", 3.4)}
        {tube("M129 113 A38.5 38.5 0 0 1 192 134", 3.4)}
        <path d="M48 142 L13 130 M154 142 L186 121" stroke={INK} strokeWidth="1.6" />
        <rect x="6" y="136" width="7" height="9" rx="2" fill={RED} stroke={INK} strokeWidth="2" />
        <path d="M8 138.5 v3.6" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity={0.4 + 0.6 * live} />
        {/* luggage rack with a rolled blanket strapped on */}
        <path d="M22 101 H81 M27 101 L48 142 M66 101 L48 142" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <rect x="26" y="87" width="40" height="13" rx="6.5" fill={RED} {...d} />
        <path d="M30 97 H62" stroke={RED_D} strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="32.5" cy="93.5" r="3.4" fill="none" stroke={INK} strokeWidth="1.4" />
        <path d="M44 87.5 V100 M56 87.5 V100" stroke={WOOD} strokeWidth="3" />
        <path d="M42.4 91.5 h3.2 v3.4 h-3.2 Z M54.4 91.5 h3.2 v3.4 h-3.2 Z" fill={YELLOW} stroke={INK} strokeWidth="0.9" />
        {/* frame: stays, seat tube, two swept step-through tubes, fork */}
        {tube("M48 142 L86 108", 3)}
        {tube("M48 142 L94 146", 3)}
        {tube("M134 98 Q118 128 94 146", 5.4)}
        {tube("M132 86 Q114 118 89 124", 4)}
        {tube("M94 146 L84 96", 5.4)}
        {tube("M136 100 Q142 120 154 142", 4.4)}
        {tube("M129 78 L136.5 102", 6.4)}
        <rect x="128.6" y="86" width="8.6" height="8" rx="2" fill={YELLOW} stroke={INK} strokeWidth="1.4" transform="rotate(-17 133 90)" />
        <circle cx="154" cy="142" r="3.6" fill={GREY} stroke={INK} strokeWidth="2" />
        {/* chain guard with the chain running in its window */}
        <path d="M46 135 L92 134 A12.5 12.5 0 0 1 94 158.6 L47 149 A7 7 0 0 1 46 135 Z" fill={PAPER} {...d} />
        <path d="M50 146.5 L92 155.6 A10 10 0 0 0 103 148 A12 12 0 0 1 94 157 L48 147.6 Z" fill={PAPER_D} />
        <path d="M56 138.6 H88" stroke={INK} strokeWidth="1.7" strokeDasharray="2.4 1.7" strokeDashoffset={-run * 1.6} />
        <circle cx="94" cy="146" r="7.6" fill={GREY} stroke={INK} strokeWidth="2.2" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={94 + Math.cos(((a + crankTurn) * Math.PI) / 180) * 4.6} cy={146 + Math.sin(((a + crankTurn) * Math.PI) / 180) * 4.6} r="1.1" fill={INK} />
        ))}
      </g>
      {pedal(crankTurn)}
      <circle cx="94" cy="146" r="2.6" fill={PAPER} stroke={INK} strokeWidth="1.6" opacity={Math.min(1, frameIn * 2)} />
      {/* sprung leather saddle on its post, stem, swept bars, grips, bell */}
      <g transform={`translate(0 ${(1 - cockpitIn) * -40 + bob})`} opacity={Math.min(1, cockpitIn * 2.5)}>
        <path d="M84 98 L81.6 84" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M84 97 L81.8 85" stroke={GREY} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M70 84 q3 -1.6 0 -3.2 q-3 -1.6 0 -3.2 M76 84 q3 -1.6 0 -3.2 q-3 -1.6 0 -3.2 M69 85 H86" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        <path d="M61 73 Q63 67 73 69 Q88 72 103 71 Q106 74 102 76.4 Q90 77 84 81 Q74 84 65 81 Q60 78 61 73 Z" fill={WOOD} {...d} />
        <path d="M66 72.6 Q76 72 90 74" fill="none" stroke="#C48A5C" strokeWidth="2" strokeLinecap="round" />
        <circle cx="66" cy="77.6" r="1" fill={YELLOW} />
        <circle cx="72" cy="79" r="1" fill={YELLOW} />
        <path d="M130 82 L126.5 66" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M130 81 L126.7 67" stroke={GREY} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M137 62 Q128 58 122 66 Q117 73 106 70" fill="none" stroke={INK} strokeWidth="6.6" strokeLinecap="round" />
        <path d="M137 62 Q128 58 122 66 Q117 73 108 70.6" fill="none" stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M114 71.6 L104 69.6" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M113.6 71.4 L104.4 69.6" stroke={WOOD} strokeWidth="4.6" strokeLinecap="round" />
        <path d="M118 74 Q112 79 105 77" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M128 64 Q140 76 136 98" fill="none" stroke={INK} strokeWidth="1.3" />
        <g transform={`rotate(${Math.sin((t - 62) * 0.38) * 7 * ring} 121 60)`}>
          <path d="M115.6 61 A5.6 5.6 0 0 1 126.8 61 Z" fill={YELLOW} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="121.2" cy="54.6" r="1.3" fill={INK} />
        </g>
        {ring > 0 && <path d="M111 53 l-5 -4 M121 48 v-6 M131 53 l4 -5" {...d} strokeWidth={2.4} opacity={ring} />}
      </g>
      {/* wicker basket with a baguette, flowers and a paper bag; head lamp under it */}
      <g transform={`translate(0 ${(1 - basketIn) * -38 + bob})`} opacity={Math.min(1, basketIn * 2.5)}>
        <g transform={`rotate(${Math.sin(t / 10) * 1.6 * live} 160 74)`}>
          <path d="M168 76 L182 44" stroke={INK} strokeWidth="12" strokeLinecap="round" />
          <path d="M168 76 L182 44" stroke="#D99A52" strokeWidth="7.4" strokeLinecap="round" />
          <path d="M172.6 63 l5 1 M175.6 56 l5 1 M178.6 49.4 l4.6 1" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" />
          {[
            [148, 52, RED],
            [156, 46, YELLOW],
            [163, 53, PAPER],
          ].map(([x, y, color], i) => (
            <g key={x} transform={`rotate(${Math.sin(t / 12 + i) * 4} 156 76)`}>
              <path d={`M156 76 Q${(Number(x) + 156) / 2 - 2} 64 ${x} ${y}`} fill="none" stroke="#17804A" strokeWidth="2.2" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Number(x) + Math.cos((a * Math.PI) / 180) * 3.6} cy={Number(y) + Math.sin((a * Math.PI) / 180) * 3.6} r="2.9" fill={String(color)} stroke={INK} strokeWidth="1" />
              ))}
              <circle cx={x} cy={y} r="2.2" fill={color === YELLOW ? RED : YELLOW} stroke={INK} strokeWidth="1" />
            </g>
          ))}
          <path d="M144 72 q-5 -5 1 -9 q5 3 3 9 Z M167 73 q6 -3 3 -9 q-6 2 -5 8 Z" fill={GREEN} stroke={INK} strokeWidth="1.3" />
        </g>
        <path d="M141 72 H183 L178 98 H147 Z" fill="#C48A5C" {...o} strokeWidth={4} />
        <path d="M171 74 H181 L176.5 96 H168 Z" fill="#A56C3F" />
        {[79, 85, 91].map((y, i) => (
          <path key={y} d={`M${143 + i * 1.3} ${y} H${181 - i * 1.3}`} stroke={WOOD} strokeWidth="2.4" strokeDasharray="4 2.4" strokeDashoffset={i * 3.2} />
        ))}
        <path d="M150 74 L152 97 M158 74 V97 M166 74 V97 M174 74 L172 97" stroke={INK} strokeWidth="0.9" opacity="0.55" />
        <path d="M139 72 H185" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M140 72 H184" stroke="#D9A574" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 2" />
        <path d="M160 102 L190 96 V116 Z" fill={YELLOW_L} opacity={live * 0.85} />
        <path d="M148 100 h8 a5 5 0 0 1 0 10 h-8 q-4 -5 0 -10 Z" fill={GREY} {...d} strokeWidth={2.4} />
        <path d="M157.4 101.6 v6.8" stroke={blend(live, PAPER, YELLOW)} strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  );
};

/** Objects with a long story: the story tick (102 or later) that says most when only one picture is shown (thumbnails, covers). */
export const STILL_AT: Record<string, number> = { builder: 180, chef: 166, hourglass: 150, glass: 136, coin: 330, drop: 150, snowglobe: 135, flock: 124, sunflower: 356, domino: 174, cuckoo: 108, lock: 120, paperplane: 270, ferriswheel: 139, typewriter: 380, harbour: 102, canallock: 240, soapbubble: 180, candle: 236, marblerun: 130, thunderstorm: 236, daynight: 122, scale: 292, elevator: 114, popupbook: 230, hotairballoon: 152, steamloco: 250, lighthouse: 222, musicbox: 170, orrery: 440, mokapot: 262, printingpress: 282, parcelsorter: 296, pinball: 260, windturbine: 436, recordplayer: 185, vendingmachine: 294, safe: 420, cablecar: 102, drawbridge: 180, letterjourney: 750, towercrane: 462, aquarium: 143, beehive: 146, airport: 396, breadoven: 132, flag: 118, interview: 150, ringbinder: 260, noticeboard: 215, timeclock: 104, diploma: 215, filingcabinet: 185, videocall: 200, datestamp: 200, shredder: 135, officechair: 72, bookshelf: 230, whiteboard: 230, labbench: 215, robotarm: 205, applicationfolder: 180, microscope: 200, forklift: 170, turnstile: 114, serverrack: 74, printer3d: 113, cementmixer: 95, doorbell: 166, movingbox: 266, tiltwindow: 191, keybundle: 126, beachchair: 186, powersocket: 194, supermarketbelt: 122, bikeparking: 154, schoolcone: 210, adventwreath: 210, barbecue: 186, trailsign: 162, rotarydryer: 258, raclette: 194, snowshovel: 201, mailboxkey: 210, sbahndoor: 186, ticketmachine: 258, kitchenette: 330, washingmachine: 162, christmasmarket: 210, bakerycounter: 220, allotment: 306, sleepertrain: 306, firstaidbox: 222, smokedetector: 135, photobooth: 205, ticketnumber: 200, departureboard: 175, drone: 130, lecturehall: 100, hospitalbed: 125, languageapp: 80, solarroof: 120, toolboxcart: 48, weldingbench: 115, bluecollarbench: 205, careroom: 118, hotelreception: 180, cncmachine: 165, paycheckphone: 255, probationcalendar: 300, salarytable: 290, examhall: 290 };

export const LIFE_OBJECTS: Record<string, Draw> = {
  cablecar: CableCarObject,
  cradle: CradleObject,
  coin: CoinObject,
  drawbridge: DrawbridgeObject,
  drop: DropObject,
  snowglobe: SnowGlobeObject,
  flock: FlockObject,
  sunflower: SunflowerObject,
  domino: DominoObject,
  cuckoo: CuckooObject,
  lock: LockObject,
  paperplane: PaperPlaneObject,
  ferriswheel: FerrisObject,
  typewriter: TypewriterObject,
  harbour: CraneObject,
  canallock: WaterLockObject,
  soapbubble: BubbleObject,
  candle: CandleObject,
  marblerun: MarblesObject,
  thunderstorm: StormObject,
  daynight: DayTownObject,
  scale: ScaleObject,
  elevator: ElevatorObject,
  popupbook: PopupObject,
  hotairballoon: BalloonObject,
  steamloco: LocoObject,
  lighthouse: LighthouseObject,
  letterjourney: LetterObject,
  towercrane: TowerCraneObject,
  musicbox: MusicBoxObject,
  airport: AirportObject,
  breadoven: BreadovenObject,
  pinball: PinballObject,
  vendingmachine: VendingObject,
  safe: SafeObject,
  parcelsorter: SorterObject,
  printingpress: PressObject,
  mokapot: MokaObject,
  orrery: OrreryObject,
  windturbine: TurbineObject,
  recordplayer: RecordObject,
  aquarium: AquariumObject,
  beehive: BeehiveObject,
  glass: GlassObject,
  hourglass: HourglassObject,
  watch: WatchObject,
  suitcase: SuitcaseObject,
  train: TrainObject,
  flat: FlatObject,
  bike: BikeObject,
  umbrella: UmbrellaObject,
  university: UniversityObject,
  books: BooksObject,
  flag: FlagObject,
  rocket: RocketObject,
};
