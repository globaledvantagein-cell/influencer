import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Euro,
  FileText,
  Globe,
  GraduationCap,
  Home,
  type LucideIcon,
  MapPin,
  MessageCircle,
  Plane,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
  HelpCircle,
  ShieldCheck,
  Languages,
} from "lucide-react";
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { LightSweep, Ripple } from "./FX";
import { EASE, SPRING, clamp, float } from "./motion";
import { COLORS, FONT, RADIUS, SHADOW } from "./theme";

/** Icon names usable in cues.json. Lucide icons (ISC licence). */
export const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  building: Building2,
  calendar: Calendar,
  check: Check,
  clock: Clock,
  euro: Euro,
  doc: FileText,
  globe: Globe,
  cap: GraduationCap,
  house: Home,
  pin: MapPin,
  chat: MessageCircle,
  plane: Plane,
  search: Search,
  sparkles: Sparkles,
  star: Star,
  trend: TrendingUp,
  users: Users,
  cross: X,
  question: HelpCircle,
  shield: ShieldCheck,
  language: Languages,
  arrow: ArrowRight,
};

/** Round icon badge that pops in with a bounce, a little twist and a ripple ring. */
export const IconBadge: React.FC<{ name: string; start?: number; size?: number; bg?: string; fg?: string; hasRing?: boolean; isIdle?: boolean }> = ({
  name,
  start = 0,
  size = 170,
  bg = COLORS.blue,
  fg = "#fff",
  hasRing = true,
  isIdle = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.bouncy });
  const Icon = ICONS[name] ?? Sparkles;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {hasRing && <Ripple start={start + 4} size={size} color={bg} />}
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          background: `radial-gradient(circle at 30% 25%, ${lighten(bg)}, ${bg} 70%)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 ${size * 0.12}px ${size * 0.3}px -${size * 0.08}px ${bg}AA`,
          scale: String(s),
          rotate: `${(1 - s) * -25}deg`,
          translate: `0px ${isIdle ? float(frame, 1, size * 0.025) : 0}px`,
        }}
      >
        <Icon size={size * 0.48} color={fg} strokeWidth={2.4} />
      </div>
    </div>
  );
};

/** Pill like the site's chips. variant: outline (white + border), solid, soft. */
export const Chip: React.FC<{
  label: string;
  start?: number;
  size?: number;
  variant?: "outline" | "blue" | "yellow" | "green" | "dark";
  icon?: string;
  dot?: string;
}> = ({ label, start = 0, size = 40, variant = "outline", icon, dot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const styles: Record<string, [string, string, string]> = {
    outline: ["rgba(255,255,255,0.92)", COLORS.ink, COLORS.line],
    blue: [COLORS.blue, "#fff", COLORS.blue],
    yellow: [COLORS.yellow, COLORS.ink, COLORS.yellow],
    green: [COLORS.greenSoft, COLORS.green, COLORS.greenSoft],
    dark: [COLORS.ink, "#fff", COLORS.ink],
  };
  const [bg, fg, line] = styles[variant];
  const Icon = icon ? ICONS[icon] : null;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.35,
        padding: `${size * 0.34}px ${size * 0.62}px`,
        borderRadius: RADIUS.chip,
        background: bg,
        color: fg,
        border: `${Math.max(2, size * 0.05)}px solid ${line}`,
        fontFamily: FONT.body,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: "nowrap",
        scale: String(0.85 + 0.15 * s),
        opacity: s,
        translate: `0px ${(1 - s) * 16}px`,
        boxShadow: variant === "blue" ? SHADOW.button : "0 6px 16px -8px rgba(15,25,45,0.18)",
      }}
    >
      {dot && <LiveDot color={dot} size={size * 0.42} />}
      {Icon && <Icon size={size * 1.05} strokeWidth={2.4} />}
      {label}
    </div>
  );
};

/** Pulsing "live" dot. */
export const LiveDot: React.FC<{ color?: string; size?: number }> = ({ color = COLORS.green, size = 16 }) => {
  const frame = useCurrentFrame();
  const p = (frame % 36) / 36;
  return (
    <span style={{ position: "relative", width: size, height: size, display: "inline-block" }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: size, background: color, opacity: 0.35 * (1 - p), scale: String(1 + p * 1.6) }} />
      <span style={{ position: "absolute", inset: 0, borderRadius: size, background: color }} />
    </span>
  );
};

/** White card with the site's soft shadow. Slides in, settles with a spring, then floats gently. */
export const Card: React.FC<{
  children: React.ReactNode;
  start?: number;
  from?: "left" | "right" | "bottom";
  width?: number | string;
  padding?: number;
  isActive?: boolean;
  hasSweep?: boolean;
  seed?: number;
  style?: React.CSSProperties;
}> = ({ children, start = 0, from = "bottom", width, padding = 40, isActive = false, hasSweep = true, seed = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const off = (1 - s) * 140;
  const tr = from === "left" ? `${-off}px 0px` : from === "right" ? `${off}px 0px` : `0px ${off}px`;
  return (
    <div
      style={{
        position: "relative",
        width,
        padding,
        background: COLORS.card,
        borderRadius: RADIUS.card,
        border: `2px solid ${isActive ? COLORS.blue : COLORS.line}`,
        boxShadow: isActive ? `${SHADOW.float}, 0 0 0 6px ${COLORS.blueSoft}` : SHADOW.card,
        opacity: interpolate(s, [0, 0.5], [0, 1], clamp),
        translate: `${tr.split(" ")[0]} calc(${tr.split(" ")[1]} + ${float(frame, seed, 3)}px)`,
        rotate: `${(1 - s) * (from === "right" ? 4 : from === "left" ? -4 : 0)}deg`,
        filter: `blur(${(1 - s) * 8}px)`,
        overflow: "hidden",
        ...style,
      }}
    >
      {hasSweep && <LightSweep start={start + 10} />}
      {children}
    </div>
  );
};

/** The site's "Newest jobs" card: company monogram, title, place, tags, "New · Today". */
export const JobCard: React.FC<{
  role: string;
  company?: string;
  city?: string;
  salary?: string;
  tags?: string[];
  start?: number;
  isActive?: boolean;
  seed?: number;
  scale?: number;
}> = ({ role, company, city, salary, tags = [], start = 0, isActive, seed = 0, scale = 1 }) => {
  const k = scale;
  const mono = (company || role).replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "EJ";
  const hue = Math.floor((hash(company || role) % 360 + 360) % 360);
  return (
    <Card start={start} from="right" width="100%" padding={34 * k} isActive={isActive} seed={seed}>
      <div style={{ display: "flex", gap: 28 * k, alignItems: "center" }}>
        <div
          style={{
            width: 104 * k,
            height: 104 * k,
            flexShrink: 0,
            borderRadius: 26 * k,
            background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 40) % 360} 70% 42%))`,
            color: "#fff",
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 52 * k,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {mono}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16 * k, alignItems: "center" }}>
            <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 46 * k, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {role}
            </div>
            <Chip label="New" size={28 * k} variant="yellow" start={start + 12} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 * k, marginTop: 10 * k, fontFamily: FONT.body, fontSize: 34 * k, color: COLORS.inkSoft }}>
            <MapPin size={34 * k} strokeWidth={2.2} />
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {[company, city].filter(Boolean).join(" · ")}
            </span>
          </div>
          {(salary || tags.length > 0) && (
            <div style={{ display: "flex", gap: 12 * k, marginTop: 18 * k, flexWrap: "wrap" }}>
              {salary && <Chip label={salary} size={30 * k} variant="green" start={start + 14} />}
              {tags.map((t, i) => (
                <Chip key={t} label={t} size={30 * k} start={start + 16 + i * 3} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

/** Browser-style URL / search bar that types its text, with a blinking caret and a blue button. */
export const SearchBar: React.FC<{ text: string; start?: number; width?: number; button?: string; pressAt?: number; size?: number; perChar?: number }> = ({
  text,
  perChar = 1.6,
  start = 0,
  width = 900,
  button = "Search",
  pressAt,
  size = 46,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const typed = Math.floor(interpolate(frame, [start + 8, start + 8 + text.length * perChar], [0, text.length], clamp));
  const caret = Math.floor(frame / 8) % 2 === 0 && typed < text.length + 1;
  const press = pressAt !== undefined ? interpolate(frame, [pressAt, pressAt + 3, pressAt + 9], [1, 0.9, 1], clamp) : 1;
  return (
    <div
      style={{
        width,
        display: "flex",
        alignItems: "center",
        gap: size * 0.45,
        padding: `${size * 0.35}px ${size * 0.35}px ${size * 0.35}px ${size * 0.7}px`,
        background: "#fff",
        border: `3px solid ${COLORS.ink}`,
        borderRadius: size * 0.55,
        boxShadow: `0 10px 0 ${COLORS.ink}, ${SHADOW.float}`,
        scale: String(0.9 + 0.1 * s),
        opacity: s,
        translate: `0px ${(1 - s) * 40}px`,
      }}
    >
      <Search size={size * 1.05} color={COLORS.inkSoft} strokeWidth={2.4} />
      <div style={{ flex: 1, fontFamily: FONT.body, fontWeight: 600, fontSize: size, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden" }}>
        {text.slice(0, typed)}
        <span style={{ opacity: caret ? 1 : 0, color: COLORS.blue }}>|</span>
      </div>
      <div
        style={{
          position: "relative",
          background: COLORS.blue,
          color: "#fff",
          fontFamily: FONT.body,
          fontWeight: 700,
          fontSize: size * 0.82,
          padding: `${size * 0.42}px ${size * 0.7}px`,
          borderRadius: size * 0.35,
          scale: String(press),
          boxShadow: SHADOW.button,
          overflow: "hidden",
        }}
      >
        {pressAt !== undefined && <Ripple start={pressAt} size={size * 3} color="#ffffff" isFilled />}
        {button}
      </div>
    </div>
  );
};

/** Mouse pointer that glides along a curve to (x, y) and clicks at `clickAt`. Positions are px in the parent. */
export const Cursor: React.FC<{ from: [number, number]; to: [number, number]; start: number; clickAt: number; size?: number }> = ({
  from,
  to,
  start,
  clickAt,
  size = 70,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, clickAt - 4], [0, 1], { ...clamp, easing: EASE.inOut });
  // quadratic bezier with a lifted control point → natural hand movement
  const cx = (from[0] + to[0]) / 2 + 120;
  const cy = Math.min(from[1], to[1]) - 160;
  const x = (1 - p) ** 2 * from[0] + 2 * (1 - p) * p * cx + p ** 2 * to[0];
  const y = (1 - p) ** 2 * from[1] + 2 * (1 - p) * p * cy + p ** 2 * to[1];
  const press = interpolate(frame, [clickAt - 2, clickAt + 1, clickAt + 6], [1, 0.82, 1], clamp);
  const appear = interpolate(frame, [start - 6, start], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: appear, scale: String(press), transformOrigin: "10% 10%", zIndex: 50 }}>
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M4 2 L4 19 L8.5 14.8 L11.6 21.5 L14.4 20.2 L11.4 13.7 L17.5 13.7 Z" fill={COLORS.ink} stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const lighten = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 50);
  const g = Math.min(255, ((n >> 8) & 255) + 50);
  const b = Math.min(255, (n & 255) + 50);
  return `rgb(${r},${g},${b})`;
};

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
};
