import { useKitConfig, useKitFrame } from "../kit/clock";
import { FX_REACH, hasFastMoments, isFast, MELTING_FX, MIST_FX, OBJECT_FX, SCENE_FX, shutterAt, SKY_FX, TIGHT_FX, TIGHT_SCENE_FX } from "../kit/fxLists";
import { clearOfName, mistBehindWords } from "../kit/particleTools";
import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile } from "remotion";
import {
  Bars,
  CameraShake,
  Card,
  Chip,
  clamp,
  COLORS,
  Counter,
  Cursor,
  DepartureBoard,
  DepthBlur,
  deriveZone,
  type SceneZone,
  WAITING,
  ZoneContext,
  DrawMark,
  EASE,
  EDGE,
  type FilmPlace,
  FilmBack,
  FilmHero,
  FilmObject,
  FitBox,
  fitFlapSize,
  FlagStripe,
  FONT,
  GlassShatter,
  Glow,
  Grain,
  HandheldDrift,
  ImpactFlash,
  JobCard,
  Kinetic,
  LensStreak,
  Line,
  LogoReveal,
  MotionTrail,
  ParticleForm,
  type ParticlePreset,
  PARTICLES,
  Particles,
  Prism,
  RADIUS,
  Reflection,
  Ruler,
  SalaryRange,
  SceneObject,
  SearchBar,
  Shine,
  Shockwave,
  Shutter,
  SilkReveal,
  SPRING,
  SplitFlap,
  storyAt,
  TIME,
  useFilmPicture,
  useWhen,
  Vignette,
  WaveBreak,
  whenStory,
} from "../kit";
import { TOUCH as ANMELDUNG_TOUCH } from "../kit/anmeldungMotion";
import { CHECK_TOUCH } from "../kit/ObjectsCore";
import type { SceneBase } from "../types";

/**
 * One component per cues.json scene type. All times are ticks of 1/30 s (see kit/clock.tsx). Every scene:
 *  - starts its own animations at `enter` (after the transition in), and items at `items[i]` (on their word)
 *  - lays out on one vertical centre line inside the safe area
 *  - scales for 16:9 through `k`
 */
type Props = { s: SceneBase; format: "short" | "long" };
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);

/** Effects a scene can ask for in cues.json (`"vfx": "confetti"`); "none" switches off the ones it has by itself. */
export type VfxName = ParticlePreset | "glow" | "streak" | "shine" | "shake" | "handheld" | "depthBlur" | "shockwave" | "flash" | "motionBlur" | "trail" | "grain" | "vignette" | keyof typeof SCENE_FX | keyof typeof OBJECT_FX | keyof typeof PLAY_FX | "reflection" | "none";
/** Effects the object takes part in: they get it as their child. The number = frames the object appears after the effect starts. */
const PLAY_FX = { silkReveal: [SilkReveal, 14], glassShatter: [GlassShatter, 0], particleForm: [ParticleForm, 6], prism: [Prism, -20], waveBreak: [WaveBreak, -20] } as const;
const isKeyOf = <T extends object>(map: T, key: unknown): key is keyof T => typeof key === "string" && key in map;
const ENDLESS: ParticlePreset[] = ["rain", "snow", "dust", "leaves", "petals", "bubbles", "stars"]; // as long as the scene
const isParticles = (v: unknown): v is ParticlePreset => PARTICLES.some((name) => name === v);
/** Frame of an object's own story in which something heavy lands. The picture shakes with it. */
const LANDS_AT: Record<string, number> = { check: CHECK_TOUCH, anmeldung: ANMELDUNG_TOUCH };

/** Where the words and the object of a scene stand; only hooks without a board and quotes are known in detail. */
const zoneOf = (s: SceneBase, format: "short" | "long") => {
  const k = kOf(format);
  const maxWidth = format === "short" ? 920 : 1500;
  const gap = 36 * (format === "short" ? 1 : LONG_SCALE);
  if (s.type === "quote") return deriveZone(format, { object: heroSize(format, str(s.text).length, { min: 360, max: 600, longText: 72 }, s), gap, text: str(s.text), size: 128 * k, maxWidth, below: str(s.by) ? gap + 84 * k : 0 });
  if (s.type === "hook" && !str(s.flap)) return deriveZone(format, { object: heroSize(format, str(s.headline).length, { min: 300, max: 600, longText: 60 }, s), gap, text: str(s.headline), size: 150 * k, maxWidth, below: gap + 14 * k + (str(s.kicker) ? gap + 76 * k : 0) });
  return deriveZone(format, null);
};
/** Scenery that stands on the lower edge of the picture. */
const SCENERY = ["skyline", "autobahn", "harbour", "alps", "christmasMarket", "forest", "trainView", "calmTown", "calmTrain", "calmRiver", "calmDesk", "calmMeadow", "calmCrane", "sunriseTown"];
const isScenery = (v: unknown) => SCENERY.some((name) => name === v);
/** What the film crew (kit/film.tsx) has to know about a scene: where things stand, what is behind them, when the action comes. */
export const placeOf = (s: SceneBase, format: "short" | "long"): FilmPlace => {
  const start = s.from === 0 ? OBJECT_HEAD_START : s.enter;
  const { from = 0, speed } = storyOf(s);
  let action: number | undefined; // the first fast moment of the object or its effect, once it stands there
  for (let t = Math.max(0, start + 40); t < s.dur * 0.75 && action === undefined; t += 2) if (isFast("object", s.icon, from + storyAt(t - start, speed)) || isFast("around", s.vfx, t - start) || isFast("behind", s.vfx, t - start)) action = t;
  return {
    zone: zoneOf(s, format),
    isExact: s.type === "quote" || (s.type === "hook" && !str(s.flap)),
    hasEffect: isParticles(s.vfx) || isKeyOf(SCENE_FX, s.vfx) || s.vfx === "depthBlur",
    isGround: isScenery(s.vfx),
    isTwoPart: isKeyOf(SCENE_FX, s.vfx) && isKeyOf(OBJECT_FX, s.vfx),
    isWide: isKeyOf(PLAY_FX, s.vfx),
    action,
  };
};
const [TIGHT, TIGHT_ROOM] = [0.9, 45]; // of the size; units above the object
/** The page with an object that is a little smaller and stands on the same ground. */
const tightZone = ({ text, object: { x, y, size } }: SceneZone): SceneZone => ({ text, object: { x: x + ((1 - TIGHT) / 2) * size, y: y + (1 - TIGHT) * size * 0.998, size: size * TIGHT } });
/** Two places that look the same. */
const isNear = (a: SceneZone, b: SceneZone) => Math.max(Math.abs(a.text.half - b.text.half), Math.abs(a.text.top - b.text.top), Math.abs(a.text.bottom - b.text.bottom), Math.abs(a.object.x - b.object.x), Math.abs(a.object.y - b.object.y), Math.abs(a.object.size - b.object.size)) < 2;
/** Free units of the object's artboard between the brand mark and the object. On 16:9 the mark is not above it. */
const roomOf = ({ object: { y, size } }: SceneZone, format: "short" | "long") => {
  return format === "long" ? undefined : Math.max(6, (y - 268) / (size / 200));
};

type BackProps = { s: SceneBase; at: number; objectStart?: number; format: "short" | "long" };
/** Layers behind the content of a scene; nothing here can lie over text. */
const SceneBack: React.FC<BackProps> = (props) => {
  const frame = useKitFrame();
  const { leave } = props.s;
  if (!leave) return <BackLayers {...props} />;
  // scenery reaches to the edges of the picture: moved with the scene it would show where it is cut off
  const here = 1 - EASE.inOut(interpolate(frame, leave, [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return here > 0 ? <AbsoluteFill style={{ opacity: here }}><BackLayers {...props} /></AbsoluteFill> : null;
};
const BackLayers: React.FC<BackProps> = ({ s, at, objectStart, format }) => {
  const frame = useKitFrame();
  const { width: W, height: H } = useKitConfig();
  const zone = React.useContext(ZoneContext) ?? zoneOf(s, format);
  if (isParticles(s.vfx)) return <Particles preset={s.vfx} start={at} duration={ENDLESS.includes(s.vfx) ? Math.max(40, s.dur - at) : undefined} seed={`v${s.from}`} zone={zone} origin={{ x: (zone.object.x + zone.object.size / 2) / W, y: (zone.object.y + zone.object.size / 2) / H }} />;
  if (isKeyOf(SCENE_FX, s.vfx)) {
    const Effect = SCENE_FX[s.vfx];
    const seen = TIGHT_SCENE_FX.includes(s.vfx) && (roomOf(zone, format) ?? TIGHT_ROOM) < TIGHT_ROOM ? tightZone(zone) : zone;
    // a two-part effect keeps the time of its object
    const start = isKeyOf(OBJECT_FX, s.vfx) && objectStart !== undefined ? objectStart + OBJECT_FX[s.vfx][1] : Math.max(0, at - 8);
    const scenery = (format === "long" && !SKY_FX.includes(s.vfx)) || MELTING_FX.includes(s.vfx) ? <AbsoluteFill style={netOf(s.vfx, W, H, zone)}><Effect start={start} zone={seen} /></AbsoluteFill> : <Effect start={start} zone={seen} />;
    return hasFastMoments("behind", s.vfx) ? <Shutter open={shutterAt("behind", s.vfx, frame - start)}>{scenery}</Shutter> : scenery;
  }
  if (s.vfx === "flash") return <ImpactFlash start={at} color={COLORS.yellow} />;
  if (s.vfx === "grain") return <Grain intensity={3} />;
  if (s.vfx === "vignette") return <Vignette intensity={2} />;
  if (s.vfx === "depthBlur") return (
    // soft from the first word on: sharp lines behind text make it hard to read
    <DepthBlur start={at - 22}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end" }}>
        <SceneObject name={str(s.vfx_back, "berlin")} start={s.enter - 40} size={1080} />
      </AbsoluteFill>
    </DepthBlur>
  );
  return null;
};

const Stage: React.FC<{ format: "short" | "long"; children: React.ReactNode; gap?: number; back?: React.ReactNode; shakeAt?: number; isHandheld?: boolean }> = ({ format, children, gap = 48, back, shakeAt: shakes, isHandheld }) => {
  const shakeAt = useWhen()(shakes);
  // measured once the page is laid out; a difference nobody sees changes nothing, so simulations are not worked out twice
  const [zone, setZone] = React.useState<SceneZone | null>(null);
  const place = React.useCallback((next: SceneZone) => setZone((old) => (old && isNear(old, next) ? old : next)), []);
  const isShort = format === "short";
  const page = (
    <AbsoluteFill
      style={{
        paddingTop: isShort ? 300 : 150,
        paddingBottom: isShort ? 560 : 170,
        paddingLeft: isShort ? 80 : 160,
        paddingRight: isShort ? 80 : 160,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* everything a scene draws must fit this box: 920×1060 on Shorts (64 px+ side margins, clear of the
          watermark above and the app buttons below), 1600×760 on 16:9 */}
      <FitBox maxWidth={isShort ? 920 : 1600} maxHeight={isShort ? 1060 : 760} gap={isShort ? gap : gap * LONG_SCALE} maxGrow={isShort ? 1 : LONG_GROW} onPlaced={place}>
        {children}
      </FitBox>
    </AbsoluteFill>
  );
  const held = isHandheld ? <HandheldDrift>{page}</HandheldDrift> : shakeAt === undefined ? page : <CameraShake start={shakeAt}>{page}</CameraShake>;
  return (
    <ZoneContext.Provider value={zone}>
      <FilmBack>{back}</FilmBack>
      {held}
    </ZoneContext.Provider>
  );
};

/** Flies in from the left and stands still after `FLIGHT` frames. Reads the frame itself, so motion blur can sample it. */
const FLIGHT = 24;
const FlyIn: React.FC<{ start: number; children: React.ReactNode }> = ({ start, children }) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + FLIGHT], [0, 1], { ...clamp, easing: EASE.out });
  return <AbsoluteFill style={{ translate: `${((1 - p) * -900).toFixed(1)}px 0px`, rotate: `${((1 - p) * -7).toFixed(2)}deg` }}>{children}</AbsoluteFill>;
};
type Story = { from?: number; speed?: number };
/** A scene may show a later part of a long object story (`icon_from`, in frames) or run it faster or slower (`icon_speed`). */
const storyOf = (s: SceneBase): Story => ({
  from: typeof s.icon_from === "number" ? Math.max(0, s.icon_from) : undefined,
  speed: typeof s.icon_speed === "number" ? Math.min(3, Math.max(0.25, s.icon_speed)) : undefined,
});
type HeroProps = { name: string; start: number; size: number; vfx?: string; story: Story; room?: number };
/** The object itself, with the light and the thickness a camera gives it. */
const Subject: React.FC<React.ComponentProps<typeof SceneObject> & { size: number }> = (p) => (
  // a name without a drawing gets a smaller sign: it stands in the middle too
  <div style={{ width: p.size, height: p.size * 1.04, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <FilmObject size={p.size}><SceneObject {...p} /></FilmObject>
  </div>
);
/** What keeps the site name free, and in 16:9 the words of the scene too. */
const netOf = (vfx: string, W: number, H: number, zone: SceneZone | null | undefined, scale = 1, extra = 0): React.CSSProperties =>
  zone && W > H && MIST_FX.includes(vfx) ? mistBehindWords(W, H, zone, scale, extra) : { maskImage: clearOfName(W, H, scale, extra) };
/** Free units below the artboard of an object: most of the smallest gap a scene has, and the 4 % its box is higher than wide. */
const roomBelow = (size: number) => 8 + (22 * 200) / size;
/**
 * An object with an effect that reaches further than itself (fxReach.json, measured): if there is not enough room up to the site name
 * or down to the words, both become smaller together, so the effect is seen whole and covers nothing. What is thrown high melts away before the name.
 */
const Roomy: React.FC<{ vfx: string; size: number; room?: number; children: React.ReactNode }> = ({ vfx, size, room: above = 24, children }) => {
  const { width: W, height: H } = useKitConfig();
  const zone = React.useContext(ZoneContext);
  const [top, bottom] = FX_REACH[vfx] ?? [0, 0];
  const [up, below] = [Math.max(0, top), roomBelow(size)];
  const k = Math.min(1, (above + 200 + below) / (up + 200 + bottom));
  const down = k < 1 || up > above ? up * k - above : Math.min(0, below - bottom);
  const isTight = TIGHT_FX.includes(vfx) && above < TIGHT_ROOM;
  const place = isTight ? { transformOrigin: "50% 96%", scale: String(TIGHT) } : { transformOrigin: "50% 0%", scale: String(k), translate: `0px ${((down * size) / 200).toFixed(2)}px` };
  const box: React.CSSProperties = { position: "relative", isolation: "isolate", width: size, height: size * 1.04, ...place };
  const hasMist = W > H && MIST_FX.includes(vfx);
  if ((top >= 0 && !MELTING_FX.includes(vfx) && !hasMist) || !zone) return <div style={box}>{children}</div>;
  // the page as the object sees it, a little wider: only there the mask is needed
  const fit = zone.object.size / size;
  const [left, high, far] = [zone.object.x / fit + EDGE_ROOM, zone.object.y / fit + EDGE_ROOM, 2 * EDGE_ROOM];
  return (
    <div style={{ position: "relative", width: size, height: size * 1.04 }}>
      <div style={{ position: "absolute", left: -left, top: -high, width: W / fit + far, height: H / fit + far, ...netOf(vfx, W, H, zone, fit, EDGE_ROOM) }}>
        <div style={{ ...box, position: "absolute", left, top: high }}>{children}</div>
      </div>
    </div>
  );
};
const EDGE_ROOM = 200; // px
/** The hero object of a scene, with the effect that belongs to an object if the scene asks for one. */
const HeroParts: React.FC<HeroProps> = ({ name, start, size, vfx, story, room }) => {
  const zone = React.useContext(ZoneContext) ?? undefined;
  const hero = <Subject name={name} start={start} size={size} {...story} />;
  const box = { width: size, height: size * 1.04 };
  if (vfx === "motionBlur" || vfx === "trail") return (
    <MotionTrail kind={vfx === "trail" ? "trail" : "blur"} start={start} duration={FLIGHT + 2} {...box}>
      <FlyIn start={start}>
        <Subject name={name} start={start - 20} size={size} {...story} />
      </FlyIn>
    </MotionTrail>
  );
  if (isKeyOf(OBJECT_FX, vfx)) {
    const [Effect, late] = OBJECT_FX[vfx];
    return (
      <Roomy vfx={vfx} size={size} room={room}>
        {hero}
        <Effect start={start + late} size={size} room={room} zone={zone} />
      </Roomy>
    );
  }
  if (isKeyOf(PLAY_FX, vfx)) {
    const [Effect, late] = PLAY_FX[vfx];
    return (
      // the sea needs the lower edge of the picture: there the object stands below the words
      <div style={{ position: "relative", isolation: "isolate", order: vfx === "waveBreak" ? 1 : undefined, ...box }}>
        <Effect name={name} start={start} size={size}><Subject name={name} start={start + late} size={size} {...story} /></Effect>
      </div>
    );
  }
  if (vfx === "reflection") return (
    <div style={{ position: "relative", isolation: "isolate", ...box }}>
      {hero}
      <Reflection start={start} size={size}>{hero}</Reflection>
    </div>
  );
  if (vfx !== "glow" && vfx !== "streak" && vfx !== "shockwave") return hero;
  return (
    <div style={{ position: "relative", isolation: "isolate", ...box }}>
      {vfx === "glow" && <Glow start={start} size={size * 1.8} />}
      {vfx === "streak" && <LensStreak start={start + 10} width={size * 2} />}
      {hero}
      {vfx === "shockwave" && <Shockwave start={start + 18} size={size * 2.2}>{hero}</Shockwave>}
    </div>
  );
};
/** The same as a camera sees it: while the object or its effect is fast, the shutter smears it; standing still it is sharp. */
const HeroSeen: React.FC<HeroProps> = (p) => {
  const t = useKitFrame() - p.start;
  const { from = 0, speed } = p.story;
  const late = isKeyOf(OBJECT_FX, p.vfx) ? OBJECT_FX[p.vfx][1] : 0;
  const open = t > 0 ? Math.max(shutterAt("object", p.name, from + storyAt(t, speed)), shutterAt("around", p.vfx, t - late)) : 0;
  const canBeFast = hasFastMoments("object", p.name) || hasFastMoments("around", p.vfx);
  return <div style={{ position: "relative", width: p.size, height: p.size * 1.04, order: p.vfx === "waveBreak" ? 1 : undefined }}>{canBeFast ? <Shutter open={open}><HeroParts {...p} /></Shutter> : <HeroParts {...p} />}</div>;
};
const Hero: React.FC<Omit<HeroProps, "room"> & { format: "short" | "long" }> = ({ format, ...props }) => {
  const zone = React.useContext(ZoneContext);
  const p: HeroProps = { ...props, room: zone ? roomOf(zone, format) : format === "long" ? undefined : 40 };
  return <FilmHero size={p.size} order={p.vfx === "waveBreak" ? 1 : undefined} canCrop={!isKeyOf(PLAY_FX, p.vfx)}><HeroSeen {...p} /></FilmHero>;
};
/** When the picture shakes: on request, or by itself when the scene's object stamps something. */
const shakeOf = (s: SceneBase, objectStart: number): number | undefined => {
  if (s.vfx === "none") return undefined;
  if (s.vfx === "shake") return objectStart + 20;
  const lands = LANDS_AT[str(s.icon)];
  const { from = 0, speed } = storyOf(s);
  return lands === undefined ? undefined : objectStart + whenStory(lands - from, speed);
};

// 16:9 scenes are the Shorts scenes scaled down; 0.82 keeps type readable on a TV or laptop (FitBox still guards the frame)
const LONG_SCALE = 0.82;
// 16:9 has room the vertical layout doesn't use: a scene may grow up to this much to fill the 1600×760 safe box
const LONG_GROW = 1.5;
const kOf = (format: "short" | "long") => (format === "short" ? 1 : LONG_SCALE);

/**
 * Size of a scene's hero object. On a Short it takes the height its text leaves free (short text = `max`, down to
 * `min` once the text reaches `longText` characters), so its detail reads on a phone while the headline keeps
 * its size. A hook with a flap board is already full, so its object stays at `min`. 16:9 frames have no spare height: they keep `min`.
 */
const heroSize = (format: "short" | "long", textLength: number, { min, max, longText }: { min: number; max: number; longText: number }, s?: SceneBase) => {
  const near = s?.camera === "closeUp" || s?.camera === "macro" ? 1.3 : 1; // a camera that stands near sees a larger object
  return format === "long" ? min * LONG_SCALE * near : Math.round(interpolate(textLength, [longText * 0.4, longText], [max * near, min], clamp));
};

// In the opening scene the object is already this far into its story at frame 0: the picture is complete for the
// thumbnail, and its main action (the coin spins, the stamp lands) plays in the first second.
const OBJECT_HEAD_START = -40;

/* ---------------------------------------------------------------- hook */
export const Hook: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  // Frame 1 of a Short is its thumbnail in the feed: in the opening scene everything is already in place at
  // frame 0 (only the split-flap tiles and the object's own animation move). Later hooks animate in normally.
  const isOpening = s.from === 0;
  const e = isOpening ? -60 : s.enter;
  const flapStart = isOpening ? 0 : e + 8;
  const flap = str(s.flap);
  const kicker = str(s.kicker);
  const isShort = format === "short";
  const W = isShort ? 920 : 1500;
  return (
    <Stage format={format} gap={36} back={<SceneBack s={s} format={format} at={Math.max(0, e + 10)} objectStart={isOpening ? OBJECT_HEAD_START : e} />} shakeAt={shakeOf(s, isOpening ? OBJECT_HEAD_START : e)} isHandheld={s.vfx === "handheld"}>
      {str(s.icon) && <Hero vfx={s.vfx} format={format} story={storyOf(s)} name={str(s.icon)} start={isOpening ? OBJECT_HEAD_START : e} size={heroSize(format, str(s.headline).length, { min: 300, max: flap ? 300 : 600, longText: 60 }, flap ? undefined : s)} />}
      {kicker && !flap && <Chip label={kicker.toUpperCase()} start={e + 4} size={36 * k} variant="dark" dot={COLORS.green} />}
      <Kinetic text={str(s.headline)} start={e + 4} size={(flap ? 126 : 150) * k} maxWidth={W} />
      <FlagStripe start={e + 12} width={200 * k} height={14 * k} isSettled={isOpening} />
      {flap && (
        <DepartureBoard
          word={flap}
          label={kicker}
          width={isShort ? 900 : 1100}
          maxSize={isShort ? 150 : 120}
          start={flapStart}
          isVisible={isOpening}
          // land every tile by ~45 % of the scene, however fast the voice is
          flips={Math.max(2, Math.min(4, Math.floor(((s.dur - s.enter) * 0.45 - 8 - flap.length * 1.5) / 6)))}
        />
      )}
      {str(s.sub) && <Line text={str(s.sub)} start={e + 16} size={50 * k} font="display" weight={600} hasBand />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- stat */
export const Stat: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  const e = s.enter;
  const isWarn = s.tone === "warn";
  const value = str(s.value);
  const W = format === "short" ? 920 : 1500;
  // the number is the picture: as big as the frame allows, smaller only when the value is long
  const numSize = Math.min(400, Math.floor((format === "short" ? 1900 : 2800) / Math.max(3, value.length))) * k;
  return (
    <Stage
      format={format}
      gap={26}
      back={<SceneBack s={s} format={format} at={e + 10} objectStart={e} />}
      shakeAt={shakeOf(s, e)}
      isHandheld={s.vfx === "handheld"}
    >
      {str(s.icon) && <Hero vfx={s.vfx} format={format} story={storyOf(s)} name={str(s.icon)} start={e} size={heroSize(format, str(s.label).length + str(s.sub).length * 0.5, { min: 340, max: 520, longText: 80 }, s)} />}
      {/\d/.test(value) ? (
        // a number lands on the departure board's own tiles: every digit flips through digits to its value
        <SplitFlap word={value} isNumeric start={e + 4} size={fitFlapSize(value, W, format === "short" ? 250 : 200)} flips={3} cycle={5} stagger={9 / Math.max(1, value.length)} />
      ) : (
        <Counter value={value} start={e + 4} size={numSize} color={isWarn ? COLORS.red : undefined} />
      )}
      <Ruler start={e + 10} width={Math.min(W, 760 * k)} color={isWarn ? COLORS.red : COLORS.ink} />
      {str(s.label) && <Kinetic text={str(s.label)} start={e + 10} size={84 * k} weight={700} maxWidth={W} />}
      {str(s.sub) && <Line text={str(s.sub)} start={e + 16} size={44 * k} maxWidth={W} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- list / steps */
type Item = { text: string; icon?: string };
/**
 * Lists and steps are lines on a board, not floating cards: ink rules that draw across, a big index number
 * (steps) or a ✓/✕ block (lists), and the text. The empty board comes with the title, so the picture is never bare; each
 * line is filled on its spoken word and glows yellow as it arrives.
 */
const ListBase: React.FC<Props & { numbered: boolean }> = ({ s, format, numbered }) => {
  const frame = useKitFrame();
  const k = kOf(format);
  const e = s.enter;
  const items = arr<Item>(s.items_data);
  const W = format === "short" ? 920 : 1300;
  return (
    <Stage format={format} gap={30} back={<SceneBack s={s} format={format} at={e} />}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={104 * k} maxWidth={W} />}
      <div style={{ width: W }}>
        {items.map((it, i) => {
          const at = s.items[i] ?? e + 8 + i * 10;
          const isCross = it.icon === "cross";
          const drawAt = Math.min(e - 6 + i * 3, at - 8);
          const rule = interpolate(frame, [drawAt, drawAt + TIME.text], [0, 1], { ...clamp, easing: EASE.inOut });
          const show = interpolate(frame, [at - 2, at + TIME.piece], [0, 1], { ...clamp, easing: EASE.out });
          const flash = interpolate(frame, [at - 2, at + 14, at + 48], [0, 0.8, 0], { ...clamp, easing: EASE.camera }); // it glows up and away, never blinks
          const stamp = interpolate(frame, [at, at + TIME.piece], [0.8, 1], { ...clamp, easing: EASE.out });
          const waitsAt = Math.min(e + 2 + i * 3, at - 6); // the words stand there in pale grey until they are spoken
          const waits = interpolate(frame, [waitsAt, waitsAt + TIME.text], [0, 1], { ...clamp, easing: EASE.out });
          return (
            <div key={i} style={{ position: "relative" }}>
              <div style={{ height: 4, background: COLORS.ink, scale: `${rule} 1`, transformOrigin: "0% 50%" }} />
              <div style={{ position: "absolute", inset: "4px 0 0 0", background: COLORS.yellow, opacity: flash * 0.55 }} />
              {/* the place that waits for its mark */}
              {!numbered && <div style={{ position: "absolute", left: 10 * k, top: "50%", marginTop: -42 * k + 2, width: 84 * k, height: 84 * k, boxSizing: "border-box", borderRadius: 14 * k, border: `${Math.max(2, 3 * k)}px solid ${COLORS.ink}`, opacity: 0.28 * rule * (1 - show) }} />}
              {numbered && <div style={{ position: "absolute", left: 10 * k, top: "50%", translate: "0px -50%", fontFamily: FONT.display, fontWeight: 700, fontSize: 104 * k, lineHeight: 0.9, color: COLORS.blue, fontVariantNumeric: "tabular-nums", opacity: 0.22 * rule * (1 - show) }}>{String(i + 1).padStart(2, "0")}</div>}
              <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 30 * k, padding: `${24 * k}px ${10 * k}px` }}>
                {numbered ? (
                  <div style={{ width: 118 * k, flexShrink: 0, fontFamily: FONT.display, fontWeight: 700, fontSize: 104 * k, lineHeight: 0.9, color: COLORS.blue, fontVariantNumeric: "tabular-nums", opacity: show }}>
                    {String(i + 1).padStart(2, "0")}
                  </div>
                ) : (
                  <div
                    style={{
                      width: 84 * k,
                      height: 84 * k,
                      flexShrink: 0,
                      borderRadius: 14 * k,
                      background: isCross ? COLORS.red : COLORS.green,
                      border: `${Math.max(2, 3 * k)}px solid ${COLORS.ink}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      scale: String(stamp),
                      opacity: show,
                      boxSizing: "border-box",
                    }}
                  >
                    <DrawMark kind={isCross ? "cross" : "check"} start={at + 6} size={52 * k} />
                  </div>
                )}
                <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 50 * k, color: COLORS.ink, lineHeight: 1.16, letterSpacing: "-0.02em", opacity: waits * (WAITING + (1 - WAITING) * show), translate: `0px ${((1 - waits) * 16).toFixed(2)}px` }}>{it.text}</div>
              </div>
              {i === items.length - 1 && <div style={{ height: 4, background: COLORS.ink, scale: `${rule} 1`, transformOrigin: "0% 50%" }} />}
            </div>
          );
        })}
      </div>
    </Stage>
  );
};
export const List: React.FC<Props> = (p) => <ListBase {...p} numbered={false} />;
export const Steps: React.FC<Props> = (p) => <ListBase {...p} numbered />;

/* ---------------------------------------------------------------- jobs */
type Job = { role: string; company?: string; city?: string; salary?: string; tags?: string[] };
/**
 * Jobs turn on a 3-D wheel, like the drum of a departure board: the job being spoken sits in the middle at full
 * size, the ones before and after tilt away above and below it, smaller and dimmer. Each new job rolls the
 * wheel one place with a spring. Two ink markers point at the reading line.
 */
export const Jobs: React.FC<Props> = ({ s, format }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const k = kOf(format);
  const e = s.enter;
  const jobs = arr<Job>(s.jobs).slice(0, 4);
  const W = format === "short" ? 900 : 1100;
  const cardScale = format === "short" ? 1 : 0.8;
  const pitch = 232 * cardScale; // distance between two places on the wheel
  // wheel position: 0 = first job in the middle; each later job adds 1 as its word is spoken
  const pos = jobs.slice(1).reduce((acc, _, i) => acc + spring({ frame: frame - (s.items[i + 1] ?? e + 40 + i * 40), fps, config: SPRING.soft }), 0);
  const active = Math.round(pos);
  return (
    <Stage format={format} gap={34} back={<SceneBack s={s} format={format} at={e} />}>
      <Chip label={str(s.title, "New this week")} start={e} size={38 * k} variant="dark" dot={COLORS.green} />
      <div style={{ position: "relative", width: W, height: pitch * 3.1, perspective: 1500 }}>
        {jobs.map((j, i) => {
          const off = i - pos; // 0 = centre, negative = already spoken (above), positive = coming (below)
          const dist = Math.abs(off);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "50%",
                translate: `0px calc(-50% + ${off * pitch * (1 - dist * 0.07)}px)`,
                rotate: `x ${off * -34}deg`,
                scale: String(Math.max(0.6, 1 - dist * 0.14)),
                opacity: Math.max(0, 1 - dist * 0.62), // only the neighbours show; anything further is gone
                zIndex: 10 - Math.round(dist * 2),
                transformOrigin: "50% 50%",
              }}
            >
              <JobCard {...j} start={e + 4 + i * 5} isActive={i === active} seed={i} scale={cardScale} />
            </div>
          );
        })}
        {/* reading-line markers */}
        {(["left", "right"] as const).map((side) => (
          <div
            key={side}
            style={{
              position: "absolute",
              [side]: -34 * k,
              top: "50%",
              marginTop: -18 * k,
              width: 0,
              height: 0,
              borderTop: `${18 * k}px solid transparent`,
              borderBottom: `${18 * k}px solid transparent`,
              [side === "left" ? "borderLeft" : "borderRight"]: `${24 * k}px solid ${COLORS.ink}`,
              translate: `${(side === "left" ? -1 : 1) * Math.sin(frame / 14) * 4}px 0px`,
            }}
          />
        ))}
      </div>
    </Stage>
  );
};

/* ---------------------------------------------------------------- compare */
type Side = { label: string; value: string; note?: string };
export const Compare: React.FC<Props> = ({ s, format }) => {
  const frame = useKitFrame();
  const k = kOf(format);
  const e = s.enter;
  const L = (s.left ?? { label: "", value: "" }) as Side;
  const R = (s.right ?? { label: "", value: "" }) as Side;
  const vs = interpolate(frame, [e + 12, e + 12 + TIME.piece], [0, 1], { ...clamp, easing: EASE.outBack });
  const colW = format === "short" ? 430 : 520;
  const col = (side: Side, isGood: boolean, start: number) => (
    <Card start={start} from={isGood ? "right" : "left"} padding={36 * k} width={colW} style={isGood ? { background: COLORS.ink } : undefined}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 * k, color: isGood ? "#fff" : COLORS.ink }}>
        <div style={{ width: 84 * k, height: 84 * k, borderRadius: 14 * k, background: isGood ? COLORS.green : COLORS.red, border: `3px solid ${isGood ? "#fff" : COLORS.ink}`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
          <DrawMark kind={isGood ? "check" : "cross"} start={start + 10} size={50 * k} />
        </div>
        <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: Math.min(38, 600 / Math.max(1, side.label.length)) * k, textAlign: "center", whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>{side.label}</div>
        <Counter value={side.value} start={start + 6} size={Math.min(120, Math.floor(720 / Math.max(4, side.value.length))) * k} color={isGood ? "#fff" : COLORS.ink} />
        {side.note && <div style={{ fontFamily: FONT.body, fontWeight: 500, fontSize: 32 * k, textAlign: "center", opacity: 0.75 }}>{side.note}</div>}
      </div>
    </Card>
  );
  return (
    <Stage format={format} gap={44} back={<SceneBack s={s} format={format} at={e} />}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={100 * k} maxWidth={format === "short" ? 920 : 1500} />}
      <div style={{ position: "relative", display: "flex", gap: 44 * k, alignItems: "stretch" }}>
        {col(L, false, e + 6)}
        {col(R, true, e + 12)}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 112 * k,
            height: 112 * k,
            marginLeft: -56 * k,
            marginTop: -56 * k,
            borderRadius: 18 * k,
            background: COLORS.yellow,
            border: EDGE.line,
            boxShadow: EDGE.hard,
            color: COLORS.ink,
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 58 * k,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(vs),
            rotate: `${-8 + (1 - vs) * -20}deg`,
            zIndex: 3,
            boxSizing: "border-box",
          }}
        >
          VS
        </div>
      </div>
    </Stage>
  );
};

/* ---------------------------------------------------------------- bars */
type BarIn = { label: string; value: number; display?: string; highlight?: boolean };
export const BarsScene: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  const e = s.enter;
  const bars = arr<BarIn>(s.bars).map((b, i) => ({ ...b, at: s.items[i] ?? e + 8 + i * 8 }));
  return (
    <Stage format={format} gap={50} back={<SceneBack s={s} format={format} at={e} />}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={104 * k} maxWidth={format === "short" ? 920 : 1300} />}
      <Bars bars={bars} width={format === "short" ? 920 : 1300} unit={str(s.unit)} size={48 * k} start={e} />
    </Stage>
  );
};

/* ---------------------------------------------------------------- salary (What It Pays) */
type Marker = { value: number; label: string; color?: "ink" | "red" | "blue" | "green" };
export const SalaryScene: React.FC<Props> = ({ s, format }) => {
  const frame = useKitFrame();
  const k = kOf(format);
  const e = s.enter;
  const W = format === "short" ? 920 : 1300;
  const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
  const m = s.marker as Marker | undefined;
  const labels = arr<string>(s.labels);
  return (
    <Stage format={format} gap={44} back={<SceneBack s={s} format={format} at={e + 10} objectStart={e} />}>
      {str(s.kicker) && <Chip label={str(s.kicker)} variant="dark" size={40 * k} icon="euro" start={e} />}
      {str(s.title) && <Kinetic text={str(s.title)} start={e + 4} size={96 * k} maxWidth={W} />}
      <div style={{ width: W, opacity: interpolate(frame, [e + 6, e + 6 + TIME.piece], [0, 1], { ...clamp, easing: EASE.out }) }}>
        <SalaryRange
          min={num(s.min)}
          max={num(s.max)}
          axisMin={s.axisMin === undefined ? undefined : num(s.axisMin)}
          axisMax={s.axisMax === undefined ? undefined : num(s.axisMax)}
          start={e + 12}
          width={W - 40}
          unit={str(s.unit)}
          labels={labels.length === 2 ? [labels[0], labels[1]] : undefined}
          marker={m ? { value: num(m.value), label: m.label } : undefined}
          markerColor={m?.color ? COLORS[m.color] : undefined}
        />
      </div>
      {str(s.note) && <Line text={str(s.note)} start={e + 18} size={40 * k} maxWidth={W} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- image */
export const ImageScene: React.FC<Props> = ({ s, format }) => {
  const frame = useKitFrame();
  const { durationInFrames } = useKitConfig();
  const k = kOf(format);
  const e = s.enter;
  const p = interpolate(frame, [e, e + TIME.object], [0, 1], { ...clamp, easing: EASE.out });
  const box = format === "short" ? { width: 920, height: 900 } : { width: 1102, height: 620 };
  const filmed = useFilmPicture(box);
  const kb = interpolate(frame, [0, durationInFrames], [1.0, 1.08], { ...clamp, easing: EASE.camera });
  return (
    <Stage format={format} gap={36}>
      <div
        style={{
          width: format === "short" ? 920 : 1300,
          aspectRatio: format === "short" ? "4 / 5" : "16 / 9",
          maxHeight: format === "short" ? 900 : 620,
          borderRadius: RADIUS.card,
          overflow: "hidden",
          border: EDGE.line,
          boxShadow: EDGE.hard,
          opacity: p,
          scale: String(0.94 + 0.06 * p),
          rotate: `${(1 - p) * -2}deg`,
        }}
      >
        <Img src={staticFile(str(s.src))} style={{ width: "100%", height: "100%", objectFit: "cover", ...(filmed ?? { scale: String(kb) }) }} />
      </div>
      {str(s.caption) && <Line text={str(s.caption)} start={e + 10} size={46 * k} color={COLORS.ink} weight={600} />}
      {str(s.credit) && <Line text={str(s.credit)} start={e + 14} size={26 * k} color={COLORS.inkMute} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- quote / question */
export const Quote: React.FC<Props> = ({ s, format }) => {
  const frame = useKitFrame();
  const k = kOf(format);
  const e = s.enter;
  const dots = Math.floor((frame - e) / 15) % 4;
  return (
    <Stage format={format} gap={36} back={<SceneBack s={s} format={format} at={e + 10} objectStart={e} />} shakeAt={shakeOf(s, e)} isHandheld={s.vfx === "handheld"}>
      <Hero vfx={s.vfx} format={format} story={storyOf(s)} name={str(s.icon, "chat")} start={e} size={heroSize(format, str(s.text).length, { min: 360, max: 600, longText: 72 }, s)} />
      <Kinetic text={str(s.text)} start={e + 6} size={128 * k} maxWidth={format === "short" ? 920 : 1500} />
      {str(s.by) && (
        <div style={{ position: "relative" }}>
          <Chip label={`${str(s.by)}${".".repeat(Math.max(0, dots))}${"\u2008".repeat(3 - Math.max(0, dots))}`} start={e + 14} size={40 * k} variant="yellow" icon="chat" />
          {s.vfx === "shine" && <Shine start={e + 40} repeatEvery={90} radius={8} />}
        </div>
      )}
    </Stage>
  );
};

/* ---------------------------------------------------------------- CTA */
export const Cta: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  const e = s.enter;
  const isShort = format === "short";
  const barW = isShort ? 900 : 1100;
  const url = str(s.url, "englishjobsgermany.com");
  const room = Math.max(24, (s.dur - e) * 0.55 - 30); // frames available for typing
  const perChar = Math.min(1.6, room / url.length);
  const clickAt = e + 12 + 10 + url.length * perChar + 14; // click only after the URL is typed
  return (
    <Stage format={format} gap={44} back={<SceneBack s={s} format={format} at={e} />}>
      <LogoReveal start={e} size={250 * k} />
      {str(s.line) && <Kinetic text={str(s.line)} start={e + 8} size={104 * k} maxWidth={940} />}
      <div style={{ position: "relative" }}>
        <SearchBar text={url} perChar={perChar} start={e + 12} width={barW * (isShort ? 1 : 0.8)} button="Go" pressAt={clickAt} size={44 * k} />
        <Cursor from={[barW * 0.2, 340 * k]} to={[barW * (isShort ? 0.93 : 0.74), 40 * k]} start={clickAt - 34} clickAt={clickAt} size={76 * k} />
      </div>
      {str(s.sub) && <Line text={str(s.sub)} start={e + 18} size={46 * k} font="display" weight={600} />}
    </Stage>
  );
};

export const SCENES: Record<SceneBase["type"], React.FC<Props>> = {
  hook: Hook,
  stat: Stat,
  list: List,
  steps: Steps,
  jobs: Jobs,
  compare: Compare,
  bars: BarsScene,
  salary: SalaryScene,
  image: ImageScene,
  quote: Quote,
  cta: Cta,
};

