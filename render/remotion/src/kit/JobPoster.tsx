import { Briefcase, Building2, Euro, Laptop, MapPin, Plane, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { LightSweep } from "./FX";
import { SPRING, clamp } from "./motion";
import { COLORS, FONT, RADIUS, SHADOW } from "./theme";

/**
 * A full-size job poster (a whole slide / scene for ONE job): company monogram, big title, an info grid
 * (salary, location, work mode, level) and badges (visa sponsorship, relocation, entry level, no German).
 * Everything springs in in a short stagger; the info tiles pop one by one.
 */
export type JobPosterData = {
  role: string;
  company?: string;
  city?: string;
  salary?: string;
  workplace?: string; // Hybrid / Remote / On-site
  level?: string; // Junior / Mid-level / Senior
  category?: string;
  hasVisa?: boolean;
  hasRelocation?: boolean;
  isEntry?: boolean;
};

const hashOf = (text: string) => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const JobPoster: React.FC<{ job: JobPosterData; start?: number; width?: number }> = ({ job, start = 0, width = 920 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const hue = hashOf(job.company || job.role) % 360;
  const mono = (job.company || job.role).replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "EJ";
  const tiles = [
    { icon: Euro, label: "Salary", value: job.salary || "Not listed", isHighlight: Boolean(job.salary) },
    { icon: MapPin, label: "Location", value: job.city || "Germany" },
    { icon: Laptop, label: "Work mode", value: job.workplace || "See ad" },
    { icon: TrendingUp, label: "Level", value: job.level || "See ad" },
  ];
  const badges = [
    job.hasVisa && { icon: ShieldCheck, text: "Visa sponsorship", bg: COLORS.blue, fg: "#fff" },
    job.hasRelocation && { icon: Plane, text: "Relocation support", bg: COLORS.green, fg: "#fff" },
    job.isEntry && { icon: Sparkles, text: "Entry level", bg: COLORS.yellow, fg: COLORS.ink },
    { icon: Briefcase, text: "No German required", bg: COLORS.ink, fg: "#fff" },
  ].filter(Boolean) as { icon: typeof Euro; text: string; bg: string; fg: string }[];
  return (
    <div
      style={{
        position: "relative",
        width,
        padding: 44,
        borderRadius: RADIUS.card + 8,
        background: "#fff",
        border: `2px solid ${COLORS.line}`,
        boxShadow: SHADOW.float,
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 80}px`,
        scale: String(0.96 + 0.04 * enter),
      }}
    >
      <LightSweep start={start + 14} strength={0.5} />
      {/* coloured top band */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 12, background: `linear-gradient(90deg, hsl(${hue} 70% 55%), ${COLORS.blue})` }} />
      {/* company row */}
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <div
          style={{
            width: 124,
            height: 124,
            borderRadius: 32,
            flexShrink: 0,
            background: `linear-gradient(135deg, hsl(${hue} 72% 56%), hsl(${(hue + 40) % 360} 70% 40%))`,
            color: "#fff",
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 14px 30px -12px hsl(${hue} 70% 40%)`,
          }}
        >
          {mono}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: FONT.body, fontWeight: 700, fontSize: 36, color: COLORS.ink }}>
            <Building2 size={34} strokeWidth={2.2} color={COLORS.inkSoft} />
            {job.company || "Company"}
          </div>
          {job.category && <div style={{ fontFamily: FONT.body, fontSize: 28, color: COLORS.inkSoft, marginTop: 6 }}>{job.category}</div>}
        </div>
        <div style={{ marginLeft: "auto", alignSelf: "flex-start", padding: "10px 18px", borderRadius: 999, background: COLORS.yellow, fontFamily: FONT.body, fontWeight: 700, fontSize: 26, color: COLORS.ink }}>
          New
        </div>
      </div>
      {/* title */}
      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: job.role.length > 26 ? 76 : 92, lineHeight: 1.0, color: COLORS.ink, marginTop: 30, letterSpacing: "-0.01em" }}>
        {job.role}
      </div>
      {/* info grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 34 }}>
        {tiles.map((t, i) => {
          const pop = spring({ frame: frame - start - 8 - i * 3, fps, config: SPRING.bouncy });
          const Icon = t.icon;
          return (
            <div
              key={t.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "20px 22px",
                borderRadius: 24,
                background: t.isHighlight ? COLORS.greenSoft : COLORS.bgSoft,
                border: `2px solid ${t.isHighlight ? "#BFE8CF" : COLORS.line}`,
                scale: String(0.85 + 0.15 * pop),
                opacity: interpolate(pop, [0, 0.4], [0, 1], clamp),
              }}
            >
              <div style={{ width: 58, height: 58, borderRadius: 16, background: t.isHighlight ? COLORS.green : COLORS.ink, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={32} color="#fff" strokeWidth={2.4} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 22, letterSpacing: "0.06em", color: COLORS.inkSoft }}>{t.label.toUpperCase()}</div>
                <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 32, color: t.isHighlight ? COLORS.green : COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {t.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* badges */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 28 }}>
        {badges.map((b, i) => {
          const pop = spring({ frame: frame - start - 20 - i * 3, fps, config: SPRING.snappy });
          const Icon = b.icon;
          return (
            <div
              key={b.text}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "14px 22px",
                borderRadius: 999,
                background: b.bg,
                color: b.fg,
                fontFamily: FONT.body,
                fontWeight: 700,
                fontSize: 28,
                opacity: pop,
                translate: `0px ${(1 - pop) * 14}px`,
              }}
            >
              <Icon size={30} strokeWidth={2.4} />
              {b.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};
