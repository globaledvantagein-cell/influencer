import fastParts from "./fastParts.json";
import fxReach from "./fxReach.json";
import { PACK_OBJECT_FX, PACK_SCENE_FX } from "./packs/registry";
import { Blueprint, ClockSpin, GearWorks, GrowArrow, MarkerArrows, MarkerCircle, MarkerRays, NewSticker, NotificationPop, QuestionMarks, ShieldDome, Steam } from "./VFXMarks";
import { ComicBurst, Fireworks, Flames, Fog, GodRays, InkSplash, Lightning, Orbit, Radar, Scan, SmokePuff, SpeedLines, Spotlight, Viewfinder, WindGust } from "./VFXMore";
import { Frost, GrinderFloor, GrinderSparks, InkWater, PaperBurn, PaperCrumple, PaperOpen } from "./VFXNatureA";
import { Chladni, IronFilings, Ripples, SmokeRing, Whirlwind } from "./VFXNatureB";
import { PaperAsh } from "./VFXNatureFloor";
import { Alps, Autobahn, Bunting, ChristmasMarket, FairyLights, Forest, Harbour, Sky, Skyline, TrainView } from "./VFXScenery";

/**
 * Every effect a scene can ask for by name. A name in both lists has two parts: what happens at the hero object, and what
 * happens in the rest of the picture. The number = ticks after the object appears.
 */
export const OWN_SCENE_FX = {
  speedLines: SpeedLines, fireworks: Fireworks, godRays: GodRays, spotlight: Spotlight, windGust: WindGust,
  fog: Fog, skyline: Skyline, trainView: TrainView, autobahn: Autobahn, harbour: Harbour, alps: Alps,
  christmasMarket: ChristmasMarket, forest: Forest, sky: Sky, bunting: Bunting, fairyLights: FairyLights,
  inkWater: InkWater, frost: Frost, chladni: Chladni, whirlwind: Whirlwind, ripples: Ripples, paperBurn: PaperAsh,
  grinderSparks: GrinderFloor,
};
export const OWN_OBJECT_FX = {
  comicBurst: [ComicBurst, 2], radar: [Radar, 0], inkSplash: [InkSplash, 3], flames: [Flames, 6],
  smokePuff: [SmokePuff, 5], lightning: [Lightning, 14], orbit: [Orbit, 10], scan: [Scan, 14],
  viewfinder: [Viewfinder, 12], markerCircle: [MarkerCircle, 22], markerArrows: [MarkerArrows, 16],
  markerRays: [MarkerRays, 12], clockSpin: [ClockSpin, 0], gearWorks: [GearWorks, 2], blueprint: [Blueprint, 0],
  growArrow: [GrowArrow, 2], shieldDome: [ShieldDome, 14], questionMarks: [QuestionMarks, 10],
  notificationPop: [NotificationPop, 14], steam: [Steam, 16], newSticker: [NewSticker, 22],
  paperBurn: [PaperBurn, 2], paperCrumple: [PaperCrumple, 0], paperOpen: [PaperOpen, 0],
  grinderSparks: [GrinderSparks, 4], ironFilings: [IronFilings, 0], smokeRing: [SmokeRing, 6],
} as const;
export const SCENE_FX = { ...OWN_SCENE_FX, ...PACK_SCENE_FX };
export const OBJECT_FX = { ...OWN_OBJECT_FX, ...PACK_OBJECT_FX } as const;

/** Units an effect reaches above and below its object, measured by tools/measureReach.mjs; -1 = thrown high. */
export const FX_REACH = fxReach as unknown as Record<string, [number, number] | undefined>;
/** Effects in two parts whose object part ends just below the site name: with a large object it is drawn a little smaller, from the ground up. */
export const TIGHT_FX = ["luggageBelt", "starWarp", "paintRoller", "brickAssemble", "boatWake", "compassNeedle", "lavaLamp", "workshopBuild", "bikeLights"];
/** Those of them whose upper part belongs to the scene part. */
export const TIGHT_SCENE_FX = ["starWarp", "paintRoller", "brickAssemble", "lavaLamp"];
/** Effects with things that fly or hang freely: they melt away softly in front of the site name. */
export const MELTING_FX = ["stampStorm", "partyPoppers", "priceTagRain", "mintStrike", "plasmaDome", "circuitTrace"];
/** Effects whose ground or things lie behind the words in 16:9: a soft mist keeps the words readable there. */
export const MIST_FX = [
  "curtainOpen", "sunriseGlow", "rainbowArc", "aurora", "thermalRise", "volcano", "tornado", "fishSchool", "medalDrop", "confettiCannon",
  "envelopeBurst", "stampStorm", "formsFly", "checklistRain", "origamiFold", "mirrorBall", "honeyDrip",
];
/** Effects with a pale sky over the whole page: the site name is readable on it, a hole in the sky would look like a stain. */
export const SKY_FX = ["rainToSun"];
/** Moments (ticks from, to) in which something moves so fast that a camera would blur it: measured by tools/measureMotion.mjs. */
const FAST = fastParts as unknown as Record<string, [number, number][]>;
type FastKind = "object" | "behind" | "around";
const OPENING = 3; // ticks the shutter takes to open and to close, so the blur never switches on in one frame
/** How far the shutter is open at that moment, 0 to 1. */
export const shutterAt = (kind: FastKind, name: unknown, moment: number): number =>
  Math.max(0, ...(FAST[`${kind}:${String(name)}`] ?? []).map(([from, to]) => Math.min(1, (Math.min(moment - from, to - moment) + 1) / OPENING)));
/** Whether it ever gets fast. What never does needs no shutter round it, which is a layer of its own. */
export const hasFastMoments = (kind: FastKind, name: unknown) => `${kind}:${String(name)}` in FAST;
export const isFast = (kind: FastKind, name: unknown, moment: number) => shutterAt(kind, name, moment) > 0;
