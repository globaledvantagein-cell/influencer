import { ArrowRight } from "lucide-react";
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import {
  Background,
  COLORS,
  Card,
  Chip,
  Counter,
  DrawMark,
  FitBox,
  FONT,
  IconBadge,
  JobPoster,
  type JobPosterData,
  Kinetic,
  Line,
  LogoReveal,
  MythFact,
  Rays,
  SHADOW,
  SalaryRange,
  SearchBar,
  SplitFlap,
} from "../kit";
import "../kit/fonts";

/**
 * Instagram post kit (1080×1350, images only — Reels are the same Shorts as YouTube).
 * Each slide is rendered as a still at frame 85, when every animation has settled.
 * Slide types: cover · job · checklist · stat · salary · mythfact · news · numbers · cta
 */
export type Slide = { type: string; [key: string]: unknown };
export type PostProps = { slide: Slide; index: number; total: number; series: string; site: string; source?: string };

const s = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const n = (v: unknown, d = 0) => (typeof v === "number" ? v : d);
const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const W = 920;

/* ------------------------------------------------------------------ frame */
const Frame: React.FC<PostProps & { children: React.ReactNode }> = ({ index, total, series, site, source, children }) => (
  <AbsoluteFill>
    {/* width includes padding everywhere in posts, so cards never stick out past the margins */}
    <style>{"*, *::before, *::after { box-sizing: border-box; }"}</style>
    <Background accent={index} />
    {/* top bar: logo + site, series chip */}
    <div style={{ position: "absolute", top: 56, left: 80, right: 80, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Img src={staticFile("brand/logo.png")} style={{ height: 58 }} />
        <span style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 30, color: COLORS.ink }}>{site}</span>
      </div>
      <div style={{ padding: "12px 22px", borderRadius: 999, background: COLORS.ink, color: "#fff", fontFamily: FONT.body, fontWeight: 700, fontSize: 24, letterSpacing: "0.06em" }}>
        {series.toUpperCase()}
      </div>
    </div>
    {/* content */}
    <div style={{ position: "absolute", top: 150, bottom: 150, left: 80, right: 80, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <FitBox maxWidth={920} maxHeight={1050} gap={36}>
        {children}
      </FitBox>
    </div>
    {/* bottom bar: source, progress dots, swipe */}
    <div style={{ position: "absolute", bottom: 56, left: 80, right: 80, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      {/* the source line may wrap onto two lines; it never runs under the label on the right */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 0, marginRight: 24 }}>
        {total > 1 &&
          Array.from({ length: total }).map((_, i) => (
            <div key={i} style={{ width: i === index ? 34 : 12, height: 12, flexShrink: 0, borderRadius: 6, background: i === index ? COLORS.blue : "rgba(20,20,20,0.18)" }} />
          ))}
        {source && <span style={{ fontFamily: FONT.body, fontSize: 22, lineHeight: 1.2, color: COLORS.inkMute, marginLeft: total > 1 ? 16 : 0, minWidth: 0 }}>Source: {source}</span>}
      </div>
      {total > 1 && index < total - 1 ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0, fontFamily: FONT.body, fontWeight: 700, fontSize: 28, color: COLORS.blue }}>
          Swipe <ArrowRight size={32} strokeWidth={2.6} />
        </div>
      ) : (
        <span style={{ flexShrink: 0, whiteSpace: "nowrap", fontFamily: FONT.body, fontWeight: 600, fontSize: 24, color: COLORS.inkSoft }}>Save it for later 🔖</span>
      )}
    </div>
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ slides */
const Cover: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    {s(d.kicker) && <Chip label={s(d.kicker).toUpperCase()} variant="dark" dot={COLORS.green} size={34} />}
    <Kinetic text={s(d.headline)} size={s(d.flap) ? 98 : 124} maxWidth={W} />
    {s(d.flap) && <SplitFlap word={s(d.flap)} size={Math.min(150, Math.floor(900 / (s(d.flap).length * 0.81)))} cycle={2} flips={3} />}
    {s(d.sub) && <Line text={s(d.sub)} size={44} font="display" weight={600} color={COLORS.inkSoft} maxWidth={W} />}
    {list<string>(d.chips).length > 0 && (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", maxWidth: W }}>
        {list<string>(d.chips).map((c) => (
          <Chip key={c} label={c} size={32} />
        ))}
      </div>
    )}
  </>
);

const Job: React.FC<{ d: Slide; index: number; total: number }> = ({ d, index, total }) => {
  const j = d.job as JobPosterData;
  return (
    <>
      <Chip label={`${s(d.label, "New this week")} · ${index} of ${total - 2}`.toUpperCase()} variant="dark" dot={COLORS.green} size={30} />
      <JobPoster job={j} width={W} />
    </>
  );
};

type Step = { text: string; sub?: string };
const Checklist: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    <Kinetic text={s(d.title)} size={92} maxWidth={W} />
    <div style={{ width: W, display: "flex", flexDirection: "column", gap: 20 }}>
      {list<Step>(d.steps).map((st, i) => (
        <Card key={i} padding={28} hasSweep={false} seed={i}>
          <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
            <div style={{ flexShrink: 0, width: 78, height: 78, borderRadius: 39, background: COLORS.blue, color: "#fff", fontFamily: FONT.display, fontWeight: 700, fontSize: 46, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: SHADOW.button }}>
              {i + 1}
            </div>
            <div>
              <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 38, color: COLORS.ink, lineHeight: 1.2 }}>{st.text}</div>
              {st.sub && <div style={{ fontFamily: FONT.body, fontSize: 28, color: COLORS.inkSoft, marginTop: 6, lineHeight: 1.3 }}>{st.sub}</div>}
            </div>
          </div>
        </Card>
      ))}
    </div>
  </>
);

const Stat: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    {s(d.icon) && <IconBadge name={s(d.icon)} size={140} />}
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Rays size={900} />
      <Counter value={s(d.value)} size={280} />
    </div>
    <Kinetic text={s(d.label)} size={78} maxWidth={W} />
    {s(d.sub) && <Line text={s(d.sub)} size={40} maxWidth={W} />}
  </>
);

const Salary: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    <Chip label={s(d.kicker, "WHAT IT PAYS")} variant="dark" size={32} icon="euro" />
    <Kinetic text={s(d.role)} size={88} maxWidth={W} />
    <Card padding={40} width={W} hasSweep={false}>
      <SalaryRange
        min={n(d.min)}
        max={n(d.max)}
        width={W - 80}
        marker={d.marker ? (d.marker as { value: number; label: string }) : undefined}
        labels={Array.isArray(d.labels) ? (d.labels as [string, string]) : undefined}
        unit={s(d.unit) || undefined}
        axisMin={d.axisMin === undefined ? undefined : n(d.axisMin)}
        axisMax={d.axisMax === undefined ? undefined : n(d.axisMax)}
        markerColor={(d.marker as { color?: keyof typeof COLORS } | undefined)?.color ? COLORS[(d.marker as { color: keyof typeof COLORS }).color] : undefined}
      />
    </Card>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {n(d.openJobs) > 0 && <Chip label={`${n(d.openJobs)} open jobs on englishjobsgermany.com`} variant="green" size={32} icon="briefcase" />}
      {s(d.note) && <Line text={s(d.note)} size={30} maxWidth={W} />}
    </div>
  </>
);

const Myth: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    <Kinetic text={s(d.title, "Myth vs fact")} size={90} maxWidth={W} />
    <MythFact myth={s(d.myth)} fact={s(d.fact)} start={0} flipAt={20} width={W} size={44} />
  </>
);

type Point = { icon: string; label: string; text: string };
const News: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    {s(d.kicker) && <Chip label={s(d.kicker).toUpperCase()} variant="dark" dot={COLORS.red} size={32} />}
    <Kinetic text={s(d.headline)} size={86} maxWidth={W} />
    <div style={{ width: W, display: "flex", flexDirection: "column", gap: 18 }}>
      {list<Point>(d.points).map((p, i) => (
        <Card key={i} padding={26} hasSweep={false} seed={i}>
          <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
            <IconBadge name={p.icon} size={76} hasRing={false} isIdle={false} bg={[COLORS.blue, COLORS.green, COLORS.ink][i % 3]} />
            <div>
              <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 26, letterSpacing: "0.06em", color: COLORS.inkSoft }}>{p.label.toUpperCase()}</div>
              <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 34, color: COLORS.ink, lineHeight: 1.25 }}>{p.text}</div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  </>
);

type Tile = { value: string; label: string; icon?: string };
const Numbers: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    <Kinetic text={s(d.title, "This week in numbers")} size={84} maxWidth={W} />
    <div style={{ width: W, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      {list<Tile>(d.tiles).map((t, i) => (
        <Card key={i} padding={34} hasSweep={false} seed={i} isActive={i === 0}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {t.icon && <IconBadge name={t.icon} size={64} hasRing={false} isIdle={false} bg={i === 0 ? COLORS.blue : COLORS.ink} />}
            <Counter value={t.value} size={110} color={i === 0 ? COLORS.blue : COLORS.ink} />
            <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 30, color: COLORS.inkSoft, lineHeight: 1.25 }}>{t.label}</div>
          </div>
        </Card>
      ))}
    </div>
  </>
);

const Cta: React.FC<{ d: Slide }> = ({ d }) => (
  <>
    <LogoReveal size={230} />
    <Kinetic text={s(d.line, "Find your next job in Germany")} size={92} maxWidth={W} />
    <SearchBar text="englishjobsgermany.com" width={W} button="Go" size={42} />
    <div style={{ display: "flex", gap: 16 }}>
      <Chip label="Link in bio" variant="blue" size={34} icon="arrow" />
      <Chip label="Follow for daily jobs" size={34} icon="users" />
    </div>
    <div style={{ display: "flex", gap: 22, alignItems: "center", fontFamily: FONT.body, fontSize: 30, color: COLORS.inkSoft }}>
      <span style={{ display: "inline-flex", width: 44, height: 44, borderRadius: 22, background: COLORS.green, alignItems: "center", justifyContent: "center" }}>
        <DrawMark kind="check" size={26} />
      </span>
      Every ad checked: no German required
    </div>
  </>
);

const SLIDES: Record<string, React.FC<{ d: Slide; index: number; total: number }>> = {
  cover: Cover,
  job: Job,
  checklist: Checklist,
  stat: Stat,
  salary: Salary,
  mythfact: Myth,
  news: News,
  numbers: Numbers,
  cta: Cta,
};

export const Post: React.FC<PostProps> = (p) => {
  const Body = SLIDES[p.slide.type] ?? Cover;
  return (
    <Frame {...p} source={s(p.slide.source) || p.source}>
      <Body d={p.slide} index={p.index} total={p.total} />
    </Frame>
  );
};

export const POST_SLIDE_TYPES = Object.keys(SLIDES);
