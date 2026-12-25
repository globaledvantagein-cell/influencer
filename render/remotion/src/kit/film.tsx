import React, { createContext, useContext, useId } from "react";
import { AbsoluteFill } from "remotion";
import { Air, AirColours, backStyle, backView, type CameraName, DISTANCE, heroView, isCameraName, type Pose, poseAt, type ShotScene, UNIT } from "./cameraShots";
import { TimeWarp, useKitConfig, useKitFrame } from "./clock";
import { Anamorphic, BodyFilter, Bokeh, FilmGrain, GradeFilter, isLookName, isMoodName, LensFlare, type LookName, type MoodName } from "./looks";
import { isSpeedName, type RateKey, runAlong, speedKeys, type SpeedName, whenAlong } from "./speedTools";
import type { SceneZone } from "./textZone";
import { useLite } from "./VFX";

/**
 * The film crew of a scene: puts the camera (cameraShots.tsx), the speed (speedTools.ts) and the look (looks.tsx) that its
 * cues.json fields ask for round the two things they may touch, the hero object and the layer behind the words.
 * Words, items, brand mark and background are not inside, so they stand still. Without one of the fields nothing changes.
 */
export type FilmFields = { from: number; dur: number; enter: number; camera?: unknown; speed?: unknown; speed_at?: unknown; look?: unknown; look_mood?: unknown };
export type Film = {
  shot?: ShotScene;
  keys?: RateKey[];
  looks: LookName[];
  mood: MoodName;
  zone: SceneZone;
  headroom: number; // px between the object's place and the brand mark
  hasEffect: boolean; // something is drawn behind the scene
  isGround: boolean; // it stands on the lower edge of the picture
  from: number;
  start: number;
};
/** What the scene knows about itself (see `placeOf` in Scenes.tsx). */
export type FilmPlace = { zone: SceneZone; isExact: boolean; hasEffect: boolean; isGround: boolean; isTwoPart: boolean; isWide: boolean; action?: number };

/** `oneTake` goes on through the scenes after it, until one of them asks for a camera of its own (or `"camera": "none"`). */
export const pickCameras = (scenes: readonly { from: number; camera?: unknown }[]): { name?: CameraName; takeFrom?: number }[] => {
  let takeFrom: number | undefined;
  return scenes.map(({ camera, from }) => {
    if (camera !== undefined && camera !== "oneTake") takeFrom = undefined;
    if (camera === "oneTake") takeFrom ??= from;
    if (takeFrom !== undefined) return { name: "oneTake" as const, takeFrom };
    return { name: isCameraName(camera) ? camera : undefined };
  });
};

const MARK_BOTTOM = { short: 266, long: 40 }; // on 16:9 the brand mark stands in the corner
/** Reads the film fields of a scene (times in ticks). `undefined` if there are none. */
export const deriveFilm = (s: FilmFields, camera: { name?: CameraName; takeFrom?: number }, format: "short" | "long", place: FilmPlace): Film | undefined => {
  const speed: SpeedName | undefined = isSpeedName(s.speed) ? s.speed : undefined;
  const looks = (Array.isArray(s.look) ? s.look : [s.look]).filter(isLookName);
  // bullet time is only half a trick without a camera that goes round
  const name = camera.name ?? (speed === "bulletTime" ? "orbit" : undefined);
  if (!name && !speed && !looks.length) return undefined;
  const isOpening = s.from === 0;
  const { zone } = place;
  const headroom = place.isExact ? Math.max(0, zone.object.y - MARK_BOTTOM[format]) : 12;
  const at = typeof s.speed_at === "number" ? s.speed_at * s.dur : place.action;
  return {
    shot: name && {
      camera: name,
      start: isOpening ? 0 : Math.max(0, s.enter - 8),
      dur: s.dur,
      from: s.from,
      takeFrom: camera.takeFrom,
      isOpening,
      grow: Math.min(0.13, (headroom * 1.7) / zone.object.size),
      tie: place.isWide ? 0.4 : place.isTwoPart ? 0.5 : 1,
      isBullet: speed === "bulletTime",
    },
    keys: speed && speedKeys(speed, { from: isOpening ? 4 : s.enter + 26, dur: s.dur, at }),
    looks,
    mood: isMoodName(s.look_mood) ? s.look_mood : "tealOrange",
    zone,
    headroom,
    hasEffect: place.hasEffect,
    isGround: place.isGround,
    from: s.from,
    start: isOpening ? -30 : s.enter - 10,
  };
};

const FilmContext = createContext<Film | undefined>(undefined);
export const FilmProvider = FilmContext.Provider;
/** What the hero object needs to know inside its own (slowed) time: the camera and the lamp of this moment. */
const RigContext = createContext<{ pose?: Pose; lamp?: number } | undefined>(undefined);

const Warp: React.FC<{ keys?: RateKey[]; children: React.ReactNode }> = ({ keys, children }) => (keys ? <TimeWarp warp={(t) => runAlong(keys, t)}>{children}</TimeWarp> : <>{children}</>);
/** A moment of the object's story as a time of the scene: what happens together with it (the picture nods when the stamp lands). */
export const useWhen = () => {
  const film = useContext(FilmContext);
  const { durationInFrames } = useKitConfig();
  return (moment?: number) => (film?.keys && moment !== undefined ? whenAlong(film.keys, moment, durationInFrames) : moment);
};
const useIds = () => useId().replace(/[^\w]/g, "");

/** The layer behind the words: far lights, the effect of the scene, flares, grain. */
export const FilmBack: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const film = useContext(FilmContext);
  const t = useKitFrame();
  const { width, height } = useKitConfig();
  const isLite = useLite();
  const id = useIds();
  if (!film) return <>{children}</>;
  const { shot, keys, looks, zone, mood } = film;
  const pose = shot && poseAt(shot, t);
  const time = film.from + t;
  const words = { x: width / 2, middle: (zone.text.top + zone.text.bottom) / 2, bottom: zone.text.bottom, isGround: film.isGround };
  const hero = { x: zone.object.x + zone.object.size / 2, y: zone.object.y + zone.object.size / 2 };
  const far = pose ? backView(pose) : { x: 0, y: 0, scale: 1 };
  const p = Math.min(1, Math.max(0, (t - film.start) / 30));
  const seen = p * p * (3 - 2 * p);
  const behind = { id, time, seen, width, height, zone, view: far };
  const hasGrade = looks.includes("grade") && film.hasEffect;
  return (
    <>
      {looks.includes("bokeh") && <Bokeh {...behind} />}
      {looks.includes("anamorphic") && <Anamorphic {...behind} />}
      {pose && !film.hasEffect && !looks.includes("bokeh") && (
        <AbsoluteFill style={{ pointerEvents: "none", opacity: seen }}>
          <svg width={width} height={height} style={{ position: "absolute" }}>
            <AirColours seed={id} />
            <g transform={`translate(${hero.x} ${hero.y})`}><Air pose={pose} time={time} side="far" size={UNIT * Math.min(1, height / 1500)} seed={id} count={isLite ? 12 : 30} /></g>
          </svg>
        </AbsoluteFill>
      )}
      {hasGrade && <GradeFilter id={`${id}-grade`} mood={mood} />}
      {children && (
        <AbsoluteFill style={shot ? backStyle(shot, t, { width, height }, words, isLite) : undefined}>
          <AbsoluteFill style={{ filter: hasGrade ? `url(#${id}-grade)` : undefined }}>
            <Warp keys={keys}>{children}</Warp>
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      {looks.includes("lensFlare") && <LensFlare {...behind} />}
      {looks.includes("filmGrain") && <FilmGrain time={time} seen={seen} />}
    </>
  );
};

/** The hero object with its effect, in front of the camera. `order` = its place in the column. */
export const FilmHero: React.FC<{ size: number; vfx?: string; order?: number; canCrop?: boolean; children: React.ReactNode }> = ({ size, order, canCrop = true, children }) => {
  const film = useContext(FilmContext);
  const t = useKitFrame();
  const isLite = useLite();
  const id = useIds();
  if (!film) return <>{children}</>;
  const { shot, keys, looks, mood } = film;
  const time = film.from + t;
  const pose = shot && poseAt(shot, t);
  const box = { width: size, height: size * 1.04 };
  const isMacro = shot?.camera === "macro" && canCrop;
  const view = pose && heroView(pose, isMacro ? 9 : film.headroom / film.zone.object.size);
  // the lamp goes slowly round, and with the camera: the bright line wanders along the outline
  const lamp = looks.includes("rimLight") ? 48 + 26 * Math.sin(time / 120) - (pose ? pose.yaw * 1.6 : 0) : undefined;
  const hasGrade = looks.includes("grade");
  const lens = 1.75; // macro: life size and more
  let hero = <Warp keys={keys}>{children}</Warp>;
  if (hasGrade) hero = <div style={{ ...box, filter: `url(#${id}-grade)` }}><GradeFilter id={`${id}-grade`} mood={mood} />{hero}</div>;
  if (view) hero = (
    <div
      style={{
        ...box,
        transform: `perspective(${(size * DISTANCE).toFixed(0)}px) translate(${(view.x * size).toFixed(2)}px, ${(view.y * size).toFixed(2)}px) scale(${(view.scale * (isMacro ? lens : 1)).toFixed(4)}) rotateX(${view.pitch.toFixed(3)}deg) rotateY(${view.yaw.toFixed(3)}deg)`,
        transformOrigin: "50% 55%",
      }}
    >
      {hero}
    </div>
  );
  if (isMacro) {
    // the glass shows a round piece; its edge melts away, as nothing but the middle is in focus
    const edge = size * 0.1;
    hero = (
      <div style={{ position: "absolute", left: -edge, right: -edge, top: -edge * 0.7, bottom: -edge * 0.3, maskImage: "radial-gradient(closest-side, #000 56%, rgba(0,0,0,0.92) 66%, rgba(0,0,0,0.5) 82%, rgba(0,0,0,0.12) 94%, transparent 100%)" }}>
        <div style={{ position: "absolute", left: edge, top: edge * 0.7, ...box }}>{hero}</div>
      </div>
    );
  }
  return (
    <RigContext.Provider value={{ pose, lamp }}>
      <div style={{ position: "relative", order, ...box }}>
        {hero}
        {pose && !isMacro && !isLite && (
          <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
            <AirColours seed={id} />
            <Air pose={pose} time={time} side="near" size={size} seed={id} count={9} room={film.headroom / film.zone.object.size} />
          </svg>
        )}
      </div>
    </RigContext.Provider>
  );
};

/** Round the drawing of the object itself (not its effects): the thick edge of a body that turns, and the rim light. */
export const FilmObject: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => {
  const rig = useContext(RigContext);
  const id = useIds();
  if (!rig || (!rig.pose && rig.lamp === undefined)) return <>{children}</>;
  return (
    <div style={{ width: size, height: size * 1.04, display: "flex", alignItems: "center", justifyContent: "center", filter: `url(#${id}-body)` }}>
      <BodyFilter id={`${id}-body`} size={size} turn={rig.pose} lamp={rig.lamp} />
      {children}
    </div>
  );
};

/** A photo in its frame: the camera works inside the frame, which stands still. Gives the style of the picture, or nothing. */
export const useFilmPicture = (size: { width: number; height: number }): React.CSSProperties | undefined => {
  const film = useContext(FilmContext);
  const t = useKitFrame();
  if (!film?.shot) return undefined;
  return { transform: backStyle({ ...film.shot, tie: 0.5 }, t, size, { x: size.width / 2, middle: size.height / 2, bottom: size.height }, true).transform };
};
