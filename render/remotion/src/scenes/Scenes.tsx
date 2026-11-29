import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Bars } from "../kit/Charts";
import { DrawMark, Rays, Sparks, Underline } from "../kit/FX";
import { LogoReveal } from "../kit/Brand";
import { EASE, clamp, float } from "../kit/motion";
import { SplitFlap } from "../kit/SplitFlap";
import { Counter, Kinetic, Line } from "../kit/Text";
import { C, FONT, RADIUS, SHADOW } from "../kit/theme";
import { Card, Chip, Cursor, IconBadge, JobCard, SearchBar } from "../kit/UI";
import type { SceneBase } from "../types";

/**
 * One component per cues.json scene type. Every scene:
 *  - starts its own animations at `enter` (after the transition in), and items at `items[i]` (on their word)
 *  - lays out on one vertical centre line inside the safe area
 *  - scales for 16:9 through `k`
 */
type Props = { s: SceneBase; format: "short" | "long" };
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);

const Stage: React.FC<{ format: "short" | "long"; children: React.ReactNode; gap?: number }> = ({ format, children, gap = 48 }) => {
  const short = format === "short";
  return (
    <AbsoluteFill
      style={{
        paddingTop: short ? 300 : 150,
        paddingBottom: short ? 600 : 230,
        paddingLeft: short ? 80 : 160,
        paddingRight: short ? 80 : 160,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: short ? gap : gap * 0.62,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const kOf = (format: "short" | "long") => (format === "short" ? 1 : 0.62);

/* ---------------------------------------------------------------- hook */
export const Hook: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  // Frame 1 of a Short is its thumbnail in the feed: in the opening scene the words are already in place at
  // frame 0 (only the split-flap tiles move). Later hook scenes animate in normally.
  const opening = s.from === 0;
  const e = opening ? -60 : s.enter;
  const flapStart = opening ? 0 : e + 8;
  const flap = str(s.flap);
  return (
    <Stage format={format} gap={44}>
      {str(s.icon) && <IconBadge name={str(s.icon)} start={e} size={170 * k} />}
      {str(s.kicker) && <Chip label={str(s.kicker).toUpperCase()} start={e + 4} size={36 * k} variant="dark" dot={C.green} />}
      <Kinetic text={str(s.headline)} start={e + 6} size={(flap ? 118 : 150) * k} maxWidth={920 / (format === "short" ? 1 : 0.62) * k} />
      {flap && (
        <SplitFlap
          word={flap}
          start={flapStart}
          visible={opening}
          size={format === "short" ? 150 : 120}
          // land every tile by ~45 % of the scene, however fast the voice is
          cycle={2}
          stagger={2}
          flips={Math.max(2, Math.min(6, Math.floor(((s.dur - s.enter) * 0.45 - 8 - flap.length * 2) / 2) - 2))}
        />
      )}
      {str(s.sub) && <Line text={str(s.sub)} start={e + 26} size={50 * k} font="display" weight={500} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- stat */
export const Stat: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  const e = s.enter;
  const warn = s.tone === "warn";
  return (
    <Stage format={format} gap={30}>
      {str(s.icon) && <IconBadge name={str(s.icon)} start={e} size={140 * k} bg={warn ? C.red : C.blue} />}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Rays start={e + 4} size={1000 * k} color={warn ? "rgba(217,48,37,0.09)" : "rgba(31,111,235,0.10)"} />
        <Sparks start={e + 30} radius={420 * k} seed={s.from.toString()} />
        <Counter value={str(s.value)} start={e + 4} size={320 * k} color={warn ? C.red : C.ink} />
      </div>
      {str(s.label) && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kinetic text={str(s.label)} start={e + 16} size={80 * k} weight={700} />
          <Underline start={e + 30} width={Math.min(560, 40 * str(s.label).length) * k} />
        </div>
      )}
      {str(s.sub) && <Line text={str(s.sub)} start={e + 28} size={44 * k} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- list / steps */
type Item = { text: string; icon?: string };
const ListBase: React.FC<Props & { numbered: boolean }> = ({ s, format, numbered }) => {
  const k = kOf(format);
  const e = s.enter;
  const items = arr<Item>(s.items_data);
  return (
    <Stage format={format} gap={34}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={96 * k} />}
      <div style={{ width: format === "short" ? 920 : 1100, display: "flex", flexDirection: "column", gap: 26 * k }}>
        {items.map((it, i) => {
          const at = s.items[i] ?? e + 8 + i * 10;
          const cross = it.icon === "cross";
          const badgeBg = numbered ? C.blue : cross ? C.red : C.green;
          return (
            <Card key={i} start={at} from="left" padding={30 * k} seed={i} active={false}>
              <div style={{ display: "flex", alignItems: "center", gap: 28 * k }}>
                <div
                  style={{
                    width: 92 * k,
                    height: 92 * k,
                    flexShrink: 0,
                    borderRadius: 46 * k,
                    background: badgeBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: `0 10px 22px -10px ${badgeBg}`,
                  }}
                >
                  {numbered ? (
                    <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 58 * k, color: "#fff" }}>{i + 1}</span>
                  ) : (
                    <DrawMark kind={cross ? "cross" : "check"} start={at + 6} size={54 * k} />
                  )}
                </div>
                <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 48 * k, color: C.ink, lineHeight: 1.2 }}>{it.text}</div>
              </div>
            </Card>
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
export const Jobs: React.FC<Props> = ({ s, format }) => {
  const frame = useCurrentFrame();
  const k = kOf(format);
  const e = s.enter;
  const jobs = arr<Job>(s.jobs).slice(0, 4);
  // the most recently spoken job is "active" (blue ring); earlier ones step back a little
  const active = s.items.reduce((acc, t, i) => (frame >= t ? i : acc), -1);
  const long = format === "long";
  const compact = !long && jobs.length > 3 ? 0.84 : 1; // 4 cards must fit between the logo and the captions
  return (
    <Stage format={format} gap={30}>
      <Chip label={str(s.title, "New this week")} start={e} size={38 * k} variant="dark" dot={C.green} />
      <div
        style={{
          width: long ? 1500 : 920,
          display: "grid",
          gridTemplateColumns: long ? "1fr 1fr" : "1fr",
          gap: 24 * k * compact,
        }}
      >
        {jobs.map((j, i) => (
          <div
            key={i}
            style={{
              scale: String(i === active || active < 0 ? 1 : interpolate(frame, [s.items[active] ?? 0, (s.items[active] ?? 0) + 10], [1, 0.97], clamp)),
              opacity: i === active || active < i ? 1 : 0.78,
            }}
          >
            <JobCard {...j} start={s.items[i] ?? e + 6 + i * 8} active={i === active} seed={i} scale={long ? 0.8 : compact} />
          </div>
        ))}
      </div>
    </Stage>
  );
};

/* ---------------------------------------------------------------- compare */
type Side = { label: string; value: string; note?: string };
export const Compare: React.FC<Props> = ({ s, format }) => {
  const frame = useCurrentFrame();
  const k = kOf(format);
  const e = s.enter;
  const L = (s.left ?? { label: "", value: "" }) as Side;
  const R = (s.right ?? { label: "", value: "" }) as Side;
  const vs = interpolate(frame, [e + 14, e + 24], [0, 1], { ...clamp, easing: EASE.outBack });
  const col = (side: Side, good: boolean, start: number) => (
    <Card start={start} from={good ? "right" : "left"} padding={40 * k} width={430 / (format === "short" ? 1 : 0.62) * k} style={{ background: good ? C.ink : C.card, border: `2px solid ${good ? C.ink : C.line}` }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 * k, color: good ? "#fff" : C.ink }}>
        <div style={{ width: 84 * k, height: 84 * k, borderRadius: 42 * k, background: good ? C.green : C.red, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <DrawMark kind={good ? "check" : "cross"} start={start + 10} size={50 * k} />
        </div>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: Math.min(38, 600 / Math.max(1, side.label.length)) * k, textAlign: "center", opacity: 0.85, whiteSpace: "nowrap" }}>{side.label}</div>
        <Counter value={side.value} start={start + 6} size={110 * k} color={good ? "#fff" : C.ink} />
        {side.note && <div style={{ fontFamily: FONT.body, fontSize: 32 * k, textAlign: "center", opacity: 0.75 }}>{side.note}</div>}
      </div>
    </Card>
  );
  return (
    <Stage format={format} gap={40}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={92 * k} />}
      <div style={{ position: "relative", display: "flex", gap: 40 * k, alignItems: "stretch" }}>
        {col(L, false, e + 6)}
        {col(R, true, e + 12)}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 110 * k,
            height: 110 * k,
            marginLeft: -55 * k,
            marginTop: -55 * k,
            borderRadius: 55 * k,
            background: C.yellow,
            color: C.ink,
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 50 * k,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(vs),
            boxShadow: SHADOW.card,
            zIndex: 3,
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
    <Stage format={format} gap={50}>
      {str(s.title) && <Kinetic text={str(s.title)} start={e} size={92 * k} />}
      <Card start={e + 4} padding={48 * k} width={format === "short" ? 920 : 1300} sweep={false}>
        <Bars bars={bars} width={(format === "short" ? 920 : 1300) - 96 * k} unit={str(s.unit)} size={42 * k} />
      </Card>
    </Stage>
  );
};

/* ---------------------------------------------------------------- image */
export const ImageScene: React.FC<Props> = ({ s, format }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const k = kOf(format);
  const e = s.enter;
  const p = interpolate(frame, [e, e + 18], [0, 1], { ...clamp, easing: EASE.out });
  const kb = interpolate(frame, [0, durationInFrames], [1.0, 1.08], clamp);
  return (
    <Stage format={format} gap={36}>
      <div
        style={{
          width: format === "short" ? 920 : 1300,
          aspectRatio: format === "short" ? "4 / 5" : "16 / 9",
          maxHeight: format === "short" ? 900 : 620,
          borderRadius: RADIUS.card,
          overflow: "hidden",
          boxShadow: SHADOW.float,
          opacity: p,
          scale: String(0.94 + 0.06 * p),
          rotate: `${(1 - p) * -2}deg`,
        }}
      >
        <Img src={staticFile(str(s.src))} style={{ width: "100%", height: "100%", objectFit: "cover", scale: String(kb) }} />
      </div>
      {str(s.caption) && <Line text={str(s.caption)} start={e + 10} size={46 * k} color={C.ink} weight={600} />}
      {str(s.credit) && <Line text={str(s.credit)} start={e + 14} size={26 * k} color={C.inkMute} />}
    </Stage>
  );
};

/* ---------------------------------------------------------------- quote / question */
export const Quote: React.FC<Props> = ({ s, format }) => {
  const frame = useCurrentFrame();
  const k = kOf(format);
  const e = s.enter;
  const dots = Math.floor((frame - e) / 6) % 4;
  return (
    <Stage format={format} gap={40}>
      <IconBadge name={str(s.icon, "chat")} start={e} size={160 * k} bg={C.yellow} fg={C.ink} />
      <Kinetic text={str(s.text)} start={e + 6} size={124 * k} maxWidth={920 / (format === "short" ? 1 : 0.62) * k} />
      {str(s.by) && (
        <Chip label={`${str(s.by)}${".".repeat(Math.max(0, dots))}`} start={e + 22} size={40 * k} icon="chat" />
      )}
    </Stage>
  );
};

/* ---------------------------------------------------------------- CTA */
export const Cta: React.FC<Props> = ({ s, format }) => {
  const k = kOf(format);
  const e = s.enter;
  const short = format === "short";
  const barW = short ? 900 : 1100;
  const url = str(s.url, "englishjobsgermany.com");
  const room = Math.max(24, (s.dur - e) * 0.55 - 30); // frames available for typing
  const perChar = Math.min(1.6, room / url.length);
  const clickAt = e + 16 + 8 + Math.ceil(url.length * perChar) + 6; // click only after the URL is typed
  return (
    <Stage format={format} gap={44}>
      <LogoReveal start={e} size={250 * k} />
      {str(s.line) && <Kinetic text={str(s.line)} start={e + 8} size={104 * k} maxWidth={940} />}
      <div style={{ position: "relative" }}>
        <SearchBar text={url} perChar={perChar} start={e + 16} width={barW * (short ? 1 : 0.8)} button="Go" pressAt={clickAt} size={44 * k} />
        <Cursor from={[barW * 0.2, 340 * k]} to={[barW * (short ? 0.93 : 0.74), 40 * k]} start={clickAt - 20} clickAt={clickAt} size={76 * k} />
      </div>
      {str(s.sub) && <Line text={str(s.sub)} start={e + 40} size={46 * k} font="display" weight={600} color={C.inkSoft} />}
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
  image: ImageScene,
  quote: Quote,
  cta: Cta,
};

export const floatY = float;
