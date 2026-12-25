import { useKitConfig, useKitFrame } from "./clock";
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
  Lock,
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
  Rocket,
} from "lucide-react";
import React from "react";
import { interpolate, spring } from "remotion";
import { Ripple } from "./FX";
import { EASE, SPRING, swell, TIME, clamp } from "./motion";
import { COLORS, EDGE, FONT, RADIUS } from "./theme";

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
  rocket: Rocket,
};

/**
 * Pictogram sign, like the ones in a station or airport: a flat square with an ink outline, a hard offset
 * shadow and a heavy icon. Yellow with a black pictogram by default; any other `bg` gets a white pictogram.
 * It grows into place with a small turn, like a sign being hung, and does not swing.
 * (For a big illustrated object instead of a sign, use `SceneObject` from Objects.tsx.)
 */
export const IconBadge: React.FC<{ name: string; start?: number; size?: number; bg?: string; fg?: string; hasRing?: boolean; isIdle?: boolean }> = ({
  name,
  start = 0,
  size = 170,
  bg = COLORS.yellow,
  fg,
}) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.bouncy });
  const Icon = ICONS[name] ?? Sparkles;
  const ink = fg ?? (bg === COLORS.yellow ? COLORS.ink : "#fff");
  const drop = size * 0.06;
  return (
    <div style={{ width: size, height: size + drop }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.2,
          background: bg,
          border: `${Math.max(3, size * 0.03)}px solid ${COLORS.ink}`,
          boxShadow: `0 ${drop}px 0 ${COLORS.ink}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(s),
          rotate: `${(1 - s) * -24}deg`,
          boxSizing: "border-box",
        }}
      >
        <Icon size={size * 0.56} color={ink} strokeWidth={2.6} />
      </div>
    </div>
  );
};

/**
 * Label tag, like a printed sticker on a sign: flat, squared-off corners, heavy type.
 * variant: outline (white, ink edge) · blue · yellow · green · dark. It slides in with a soft fade.
 */
export const Chip: React.FC<{
  label: string;
  start?: number;
  size?: number;
  variant?: "outline" | "blue" | "yellow" | "green" | "dark";
  icon?: string;
  dot?: string;
}> = ({ label, start = 0, size = 40, variant = "outline", icon, dot }) => {
  const frame = useKitFrame();
  const p = interpolate(frame, [start, start + TIME.piece], [0, 1], { ...clamp, easing: EASE.out });
  const styles: Record<string, [string, string, string]> = {
    outline: ["#FFFFFF", COLORS.ink, COLORS.ink],
    blue: [COLORS.blue, "#fff", COLORS.blue],
    yellow: [COLORS.yellow, COLORS.ink, COLORS.ink],
    green: [COLORS.greenSoft, "#17804A", COLORS.green],
    dark: [COLORS.ink, "#fff", COLORS.ink],
  };
  const [bg, fg, line] = styles[variant];
  const Icon = icon ? ICONS[icon] : null;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.3,
        padding: `${size * 0.3}px ${size * 0.5}px`,
        borderRadius: Math.min(RADIUS.chip, size * 0.3),
        background: bg,
        color: fg,
        border: `${Math.max(2, size * 0.07)}px solid ${line}`,
        fontFamily: FONT.body,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: "-0.01em",
        whiteSpace: "nowrap",
        opacity: p,
        translate: `${(1 - p) * -16}px 0px`,
      }}
    >
      {dot && <LiveDot color={dot} size={size * 0.4} />}
      {Icon && <Icon size={size * 1.0} strokeWidth={2.6} />}
      {label}
    </div>
  );
};

/** "Live" dot: a flat dot like a status lamp, with one ring leaving it. */
export const LiveDot: React.FC<{ color?: string; size?: number }> = ({ color = COLORS.green, size = 16 }) => {
  const frame = useKitFrame();
  const p = (frame % 60) / 60;
  return (
    <span style={{ position: "relative", width: size, height: size, display: "inline-block", flexShrink: 0 }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: size, border: `2px solid ${color}`, opacity: 1 - p, scale: String(1 + p * 1.4) }} />
      <span style={{ position: "absolute", inset: 0, borderRadius: size, background: color }} />
    </span>
  );
};

/**
 * Panel: a flat white sign with an ink outline and a hard offset shadow. It rises a short way into place.
 * `isActive` = the one being talked about: the outline and shadow turn blue and the panel lifts off its shadow.
 */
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
}> = ({ children, start = 0, from = "bottom", width, padding = 40, isActive = false, style }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const off = (1 - s) * 44; // short travel: a panel never leaves the safe area on its way in
  const tr = from === "left" ? `${-off}px 0px` : from === "right" ? `${off}px 0px` : `0px ${off}px`;
  const lift = isActive ? 5 : 0;
  return (
    <div
      style={{
        position: "relative",
        width,
        padding,
        background: "#FFFFFF",
        borderRadius: RADIUS.card,
        border: `3px solid ${isActive ? COLORS.blue : COLORS.ink}`,
        boxShadow: `0 ${7 + lift}px 0 ${isActive ? COLORS.blue : COLORS.ink}`,
        opacity: interpolate(s, [0, 0.4], [0, 1], clamp),
        translate: `${tr.split(" ")[0]} calc(${tr.split(" ")[1]} - ${lift}px)`,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Job listing as a ticket: an ink monogram block, the role in heavy type, company and city with their own
 * pictograms, a yellow NEW tag, and salary / tags as stickers. The job being spoken is active: blue outline,
 * lifted off its shadow, with a yellow reading bar filling along the bottom.
 */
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
}> = ({ role, company, city, salary, tags = [], start = 0, isActive, scale = 1 }) => {
  const frame = useKitFrame();
  const k = scale;
  const mono = (company || role).replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "EJ";
  const reveal = (d: number) => interpolate(frame, [start + d, start + d + TIME.piece], [0, 1], { ...clamp, easing: EASE.out });
  const meta = (Icon: LucideIcon, text: string, d: number) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 * k, minWidth: 0, opacity: reveal(d), translate: `${(1 - reveal(d)) * 14}px 0px` }}>
      <Icon size={30 * k} strokeWidth={2.4} style={{ flexShrink: 0 }} />
      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{text}</span>
    </span>
  );
  return (
    <Card start={start} from="right" width="100%" padding={30 * k} isActive={isActive} style={{ overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 26 * k, alignItems: "center" }}>
        <div
          style={{
            width: 108 * k,
            height: 108 * k,
            flexShrink: 0,
            borderRadius: 16 * k,
            background: isActive ? COLORS.blue : COLORS.ink,
            color: "#fff",
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 60 * k,
            letterSpacing: "0.02em",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {mono}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16 * k, alignItems: "center" }}>
            <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 46 * k, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", letterSpacing: "-0.02em" }}>
              {role}
            </div>
            <Chip label="NEW" size={26 * k} variant="yellow" start={start + 12} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 22 * k, marginTop: 8 * k, fontFamily: FONT.body, fontWeight: 500, fontSize: 34 * k, color: COLORS.inkSoft }}>
            {company && meta(Building2, company, 8)}
            {city && meta(MapPin, city, 11)}
          </div>
          {(salary || tags.length > 0) && (
            <div style={{ display: "flex", gap: 12 * k, marginTop: 16 * k, flexWrap: "wrap" }}>
              {salary && <Chip label={salary} size={30 * k} variant="green" start={start + 14} />}
              {tags.map((t, i) => (
                <Chip key={t} label={t} size={30 * k} start={start + 16 + i * 3} />
              ))}
            </div>
          )}
        </div>
      </div>
      {isActive && <div style={{ position: "absolute", left: 0, bottom: 0, height: 10 * k, width: `${Math.min(1, ((frame - start) % 120) / 100) * 100}%`, background: COLORS.yellow }} />}
    </Card>
  );
};

/**
 * Address bar: white, ink outline, hard shadow. It types its text with a block caret, shows a padlock for
 * URLs, and has a flat blue button that is pushed down onto its shadow. After the press a yellow loading
 * bar runs along the bottom edge.
 */
export const SearchBar: React.FC<{ text: string; start?: number; width?: number; button?: string; pressAt?: number; size?: number; perChar?: number }> = ({
  text,
  perChar = 1.6,
  start = 0,
  width = 900,
  button = "Search",
  pressAt,
  size = 46,
}) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const s = spring({ frame: frame - start, fps, config: SPRING.snappy });
  const typeStart = start + 10;
  const typed = Math.floor(interpolate(frame, [typeStart, typeStart + text.length * perChar], [0, text.length], clamp));
  const isTyping = typed > 0 && typed < text.length;
  const caret = isTyping ? 1 : 0.5 + 0.5 * Math.cos((frame / 36) * Math.PI * 2); // breathes, never blinks
  const down = pressAt !== undefined ? swell((frame - pressAt) / 18) : 0;
  const load = pressAt !== undefined ? interpolate(frame, [pressAt + 6, pressAt + 42], [0, 1], { ...clamp, easing: EASE.inOut }) : 0;
  const Lead = /\w\.\w/.test(text) ? Lock : Search;
  return (
    <div
      style={{
        position: "relative",
        width,
        display: "flex",
        alignItems: "center",
        gap: size * 0.4,
        padding: `${size * 0.32}px ${size * 0.32}px ${size * 0.32}px ${size * 0.6}px`,
        background: "#fff",
        border: EDGE.line,
        borderRadius: size * 0.45,
        boxShadow: `0 10px 0 ${COLORS.ink}`,
        opacity: s,
        translate: `0px ${(1 - s) * 40}px`,
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      <Lead size={size * 0.95} color={COLORS.ink} strokeWidth={2.6} style={{ flexShrink: 0 }} />
      <div style={{ flex: 1, fontFamily: FONT.body, fontWeight: 700, fontSize: size, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", letterSpacing: "-0.02em" }}>
        {text.slice(0, typed)}
        <span style={{ display: "inline-block", width: size * 0.42, height: size * 1.0, marginLeft: 3, verticalAlign: "-0.16em", background: COLORS.yellow, opacity: caret }} />
      </div>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: size * 0.18,
          background: COLORS.blue,
          color: "#fff",
          fontFamily: FONT.body,
          fontWeight: 700,
          fontSize: size * 0.82,
          padding: `${size * 0.4}px ${size * 0.58}px`,
          borderRadius: size * 0.28,
          border: `3px solid ${COLORS.ink}`,
          boxShadow: `0 ${6 * (1 - down)}px 0 ${COLORS.ink}`,
          translate: `0px ${-6 + 6 * down}px`,
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {pressAt !== undefined && <Ripple start={pressAt} size={size * 3} color="#ffffff" isFilled />}
        {button}
        <ArrowRight size={size * 0.8} strokeWidth={3} />
      </div>
      {load > 0 && <div style={{ position: "absolute", left: 0, bottom: 0, height: Math.max(6, size * 0.14), width: `${load * 100}%`, background: COLORS.yellow }} />}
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
  const frame = useKitFrame();
  const p = interpolate(frame, [start, clickAt - 4], [0, 1], { ...clamp, easing: EASE.inOut });
  // quadratic bezier with a lifted control point → natural hand movement
  const cx = (from[0] + to[0]) / 2 + 120;
  const cy = Math.min(from[1], to[1]) - 160;
  const x = (1 - p) ** 2 * from[0] + 2 * (1 - p) * p * cx + p ** 2 * to[0];
  const y = (1 - p) ** 2 * from[1] + 2 * (1 - p) * p * cy + p ** 2 * to[1];
  const press = 1 - 0.14 * swell((frame - clickAt + 6) / 18);
  const appear = interpolate(frame, [start - 12, start], [0, 1], { ...clamp, easing: EASE.camera });
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: appear, scale: String(press), transformOrigin: "10% 10%", zIndex: 50 }}>
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ overflow: "visible" }}>
        <path d="M5.2 3.6 L5.2 20.6 L9.7 16.4 L12.8 23.1 L15.6 21.8 L12.6 15.3 L18.7 15.3 Z" fill={COLORS.ink} opacity={0.25} />
        <path d="M4 2 L4 19 L8.5 14.8 L11.6 21.5 L14.4 20.2 L11.4 13.7 L17.5 13.7 Z" fill={COLORS.ink} stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </div>
  );
};
