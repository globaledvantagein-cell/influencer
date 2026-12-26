import React, { useId, useMemo } from "react";
import { CITIES, LAND, RIVERS } from "../germanyMap";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { CutOut, LayerFloor } from "./layerTools";
import { BRIEFCASE, CARD, JobCard, LETTERS, PIN } from "./pack29Card";
import { ellipse, hump, n1, n2, open, type Page, pageOf, plate, poly, rnd, soft } from "./pack29Page";
import { type Camera, cameraOf, type Kind, passAt, type Piece, pointerAt, poseOf, PRESS, ringsAt, type Site, sitesOf } from "./pack29Site";

const MAP = 2.9; // the map of Germany in units of the page
const scaled = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => [x * MAP, y * MAP] as const);
const COAST = LAND.map((part) => poly(scaled(part))).join("");
const WATER = RIVERS.map((part) => open(scaled(part))).join("");
const outlineOf = ({ kind, w, h, r }: Piece) => (kind === "map" ? COAST : plate(0, 0, w, h, r));

/** Colour of the top and of the side of each kind of plate. */
const PAINT: Record<Kind, readonly [string, string]> = {
  window: ["#F4F7FD", "#7E8DAA"], tablet: ["#F4F7FD", "#7E8DAA"], phone: ["#F4F7FD", "#7E8DAA"], search: ["#FFFFFF", "#A9B6CE"], go: ["#1F6FEB", "#1554C0"], chip: ["#1F6FEB", "#1554C0"],
  card: ["#FFFFFF", "#17804A"], map: ["#FFE9AE", "#D79A12"], heart: ["#FFFFFF", "#A8141A"], bell: ["#FFC53D", "#B87D08"], apply: ["#22A05A", "#17804A"],
};
const CHIPS = [["ENGLISH", "#1F6FEB", "#1554C0", "#FFFFFF"], ["VISA", "#FFC53D", "#C78A0B", INK], ["BERLIN", "#DD1F26", "#A8141A", "#FFFFFF"]] as const;
const SCREEN = ["window", "tablet", "phone"];
const HEART = "M0 20C-30 0 -26 -22 -12 -22C-5 -22 0 -16 0 -11C0 -16 5 -22 12 -22C26 -22 30 0 0 20Z";
const BELL = "M-22 14C-15 8 -17 -4 -14 -13C-11 -23 11 -23 14 -13C17 -4 15 8 22 14ZM-6 19a6 6 0 0 0 12 0";

/** What is printed on a plate, round its middle. `lit` = it has been found (after the press), `typed` = letters in the search field. */
const Print: React.FC<{ piece: Piece; t: number; lit: number; typed: number; id: string }> = ({ piece: { kind, w, h, n }, t, lit, typed, id }) => {
  switch (kind) {
    case "window": case "tablet": case "phone": {
      const [x0, y0] = [-w / 2, -h / 2];
      const isWindow = kind === "window";
      const bar = isWindow ? 58 : 52;
      return (
        <g>
          <path d={`M${x0 + 3} ${y0 + bar}V${y0 + 40}a37 37 0 0 1 37 -37H${-x0 - 40}a37 37 0 0 1 37 37V${y0 + bar}Z`} fill="#0C1628" />
          <path d={ellipse(x0 + w * 0.2, h * 0.14, w * 0.24, h * 0.2)} fill="#D9E7FF" fillOpacity="0.75" /><path d={ellipse(w * 0.2, h * 0.24, w * 0.26, h * 0.2)} fill="#FFE8CC" fillOpacity="0.75" /><path d={ellipse(w * 0.16, -h * 0.2, w * 0.2, h * 0.14)} fill="#DDF5E6" fillOpacity="0.8" />
          {isWindow ? (
            <>
              {["#FF5F57", "#FFC53D", "#2FC460"].map((color, i) => <circle key={i} cx={x0 + 42 + i * 25} cy={y0 + 30} r="8" fill={color} />)}
              <path d={plate(20, y0 + 30, 470, 34, 17)} fill="#2C3D63" /><path d={`M-190 ${y0 + 28}v-5a6 6 0 0 1 12 0v5M-193 ${y0 + 28}h18v12h-18Z`} fill="#8FA0BE" stroke="#8FA0BE" strokeWidth="2.5" fillOpacity="1" />
              <text x="28" y={y0 + 38} fontSize="23" fill="#F7F1E3" textAnchor="middle" letterSpacing="0.8" {...LETTERS}>englishjobsgermany.com</text>
              <path d={`M${-x0 - 62} ${y0 + 22}h24M${-x0 - 62} ${y0 + 30}h24M${-x0 - 62} ${y0 + 38}h24`} stroke="#F7F1E3" strokeWidth="3.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d={plate(0, y0 + 26, kind === "phone" ? 104 : 14, 14, 7)} fill="#2C3D63" />
              <path d={`M${x0 + 40} ${y0 + 28}h26M${-x0 - 68} ${y0 + 28}h28`} stroke="#8FA0BE" strokeWidth="6" strokeLinecap="round" /><path d={plate(0, h / 2 - 20, 110, 8, 4)} fill="#0C1628" fillOpacity="0.5" />
            </>
          )}
          <path d={isWindow ? `M${x0 + 40} ${h / 2 - 34}h120M${x0 + 190} ${h / 2 - 34}h70M-40 ${h / 2 - 34}h90` : `M${x0 + 40} ${h / 2 - 52}h110M${x0 + 180} ${h / 2 - 52}h60`} stroke="#C3CEE2" strokeWidth="9" strokeLinecap="round" />
        </g>
      );
    }
    case "search": return (
      <g>
        <circle cx={-w / 2 + 40} cy="-3" r="13" fill="#E8F0FE" stroke={INK} strokeWidth="5" /><path d={`M${-w / 2 + 50} 8l11 12`} stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <text x={-w / 2 + 78} y="13" fontSize="38" fill={INK} letterSpacing="1" {...LETTERS}>{"JOB IN BERLIN".slice(0, Math.floor(typed))}<tspan opacity={n2(soft(typed % 1, 0, 0.9))}>{"JOB IN BERLIN".slice(Math.floor(typed), Math.floor(typed) + 1)}</tspan></text>
      </g>
    );
    case "go": return <text y="14" fontSize="40" fill="#FFFFFF" textAnchor="middle" letterSpacing="2" {...LETTERS}>FIND</text>;
    case "apply": return <text y="15" fontSize="43" fill="#FFFFFF" textAnchor="middle" letterSpacing="2" {...LETTERS}>APPLY</text>;
    case "chip": { const [word, , , ink] = CHIPS[n]; return <g><path d={`M${-w / 2 + 19} 0l6 7l12 -14`} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><text x="14" y="10.500" fontSize="29" fill={ink} textAnchor="middle" letterSpacing="1" {...LETTERS}>{word}</text></g>; }
    case "card": return <g transform={`scale(${n2(w / CARD.w)})`}><JobCard n={n} tick={lit} tone={n} /></g>;
    case "map": return (
      <g>
        <path d={WATER} fill="none" stroke="#6FA3F7" strokeWidth="4" />
        {(["hamburg", "berlin", "cologne", "frankfurt", "munich"] as const).map((key, i) => { const [x, y] = CITIES[key]; const on = soft(lit, i * 0.1, 0.55 + i * 0.1); return <g key={key} transform={`translate(${n1(x * MAP)} ${n1(y * MAP - 13 * on)}) scale(${n2(0.55 + 0.55 * on)})`}><path d={PIN} fill="#DD1F26" stroke={INK} strokeWidth="3.4" /><circle cy="-5" r="4" fill="#FFFFFF" /></g>; })}
      </g>
    );
    case "heart": return <path d={HEART} transform={`translate(0 2) scale(${n2(1 + 0.06 * Math.sin(t * 0.07) + 0.12 * hump(lit, 1))})`} fill="#DD1F26" stroke={INK} strokeWidth="4" />;
    case "bell": return <path d={BELL} transform={`rotate(${n1(9 * Math.sin(t * 0.09) * (0.35 + 0.65 * lit))} 0 -20) scale(1.15)`} fill="#FFFFFF" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />;
    default: return <path d={id} />;
  }
};

const m = ([a, b, c, d, e, f]: readonly number[], dx = 0, dy = 0) => `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${n2(e + dx)} ${n2(f + dy)})`;

const PieceView: React.FC<{ site: Site; i: number; t: number; camera: Camera; id: string; down: number }> = ({ site, i, t, camera, id, down }) => {
  const piece = site.pieces[i];
  const pose = poseOf(site, i, t);
  const outline = useMemo(() => outlineOf(piece), [piece]);
  if (pose.there <= 0.002) return null;
  const isPressed = i === site.press;
  const at = [pose.at[0], pose.at[1], pose.at[2] - (isPressed ? 26 * down : 0)] as const;
  const { m: on } = camera.lay(at, pose.turn);
  const [dx, dy] = camera.inwards(at, pose.turn);
  const [top, side] = piece.kind === "chip" ? [CHIPS[piece.n][1], CHIPS[piece.n][2]] : piece.kind === "card" ? ["#FFFFFF", ["#17804A", "#1554C0", "#C78A0B"][piece.n]] : PAINT[piece.kind];
  const light = passAt(site, piece, t);
  const lit = soft(t, PRESS + 16 + i * 4, PRESS + 46 + i * 4);
  const typed = 13 * Math.min(1, Math.max(0, (t - 96) / 56));
  const [sx, sy] = [dx * piece.thick, dy * piece.thick];
  const steps = SCREEN.includes(piece.kind) ? 6 : 4;
  return (
    <g opacity={n2(pose.there)}>
      <path d={range(2).map(() => outline)[0]} transform={m(on, sx, sy)} fill={INK} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      {range(steps).map((s) => { const q = 1 - s / steps; return <path key={s} d={outline} transform={m(on, sx * q, sy * q)} fill={side} stroke={s ? side : INK} strokeWidth={s ? 1.5 : 6} strokeLinejoin="round" />; })}
      <g transform={m(on)}>
        <path d={outline} fill={top} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <Print piece={piece} t={t} lit={lit} typed={typed} id={id} />
        {light > 0.01 && <path d={outline} fill="none" stroke="#FFE27A" strokeWidth={n1(5 + 5 * light)} strokeOpacity={n2(light)} strokeLinejoin="round" />}
        {light > 0.01 && <path d={outline} fill="#FFFFFF" fillOpacity={n2(0.2 * light)} />}
      </g>
    </g>
  );
};

/** What throws a shadow on the page: only parts close above it, softer the higher they are. */
const Shadows: React.FC<{ site: Site; t: number; camera: Camera; id: string }> = ({ site, t, camera, id }) => {
  const base = poseOf(site, 0, t);
  const { m: on } = camera.lay(base.at, base.turn);
  const { w, h } = site.pieces[0];
  return (
    <g transform={m(on)} opacity={n2(base.there)}>
      <CutOut id={`${id}page`} d={outlineOf(site.pieces[0])} box={[-w / 2 - 2, -h / 2 - 2, w + 4, h + 4]}><g fill="#0B2358">
        {site.pieces.slice(1).map((piece, i) => {
          const { at, home } = poseOf(site, i + 1, t);
          const high = Math.max(0, at[2] - base.at[2]);
          const o = home * Math.exp(-high / 130);
          return o < 0.02 ? null : [0, 1].map((soften) => <path key={`${i}${soften}`} d={outlineOf(piece)} transform={`translate(${n1(at[0] + high * 0.2)} ${n1(at[1] + high * 0.42)}) scale(${n2(1 + soften * 0.07)})`} fillOpacity={n2(o * (soften ? 0.16 : 0.24))} />);
        })}
      </g></CutOut>
    </g>
  );
};

/** The room round the page: a field of dots on the plane it lies on. The ring of light runs through it. */
const Field: React.FC<{ site: Site; page: Page; t: number; camera: Camera; isLite: boolean; isFloor?: boolean }> = ({ site, page, t, camera, isLite, isFloor }) => {
  const { W, H, isWide, near, wordsTop } = page;
  const isShort = page.isShort || isFloor;
  const [bx, by] = site.pieces[site.press].at;
  const rings = ringsAt(t);
  const step = isLite ? 100 : 70;
  const side = site.x < W / 2 ? 0 : 1;
  let [plain, bright] = ["", ""];
  const half = isFloor ? 17 : isShort ? 11 : 6;
  for (const i of range(half * 2 + 1)) for (const j of range(19)) {
    const [x, y] = [(i - half + (j % 2) * 0.5) * step, (j - 9) * step];
    const [px, py, s] = camera.point([x, y, -60]);
    const inner = page.sides[side];
    const fade = isShort ? soft(py, near + 6, near + (isFloor ? 70 : 130)) : soft(side ? px - inner.left : inner.right - px, -6, 90) * soft(py, side ? 120 : 0, side ? 220 : 90) * (isWide ? 1 : 1 - soft(py, wordsTop - 110, wordsTop - 20));
    if (fade < 0.04 || px < -20 || px > W + 20 || py > H + 20) continue;
    const far = Math.hypot(x - bx, y - by);
    const light = Math.min(1, rings.reduce((sum, { age, r }) => sum + Math.exp(-(((far - r) / 62) ** 2)) * (1 - age / 110), 0));
    const r = 2.9 * s * fade * soft(t, j * 1.2, j * 1.2 + 26);
    plain += ellipse(px, py, r);
    if (light > 0.04) bright += ellipse(px, py - 9 * light * s, r + 4.6 * light * s * fade);
  }
  return <><path d={plain} fill="#5E86C9" fillOpacity="0.42" /><path d={bright} fill="#1F6FEB" fillOpacity="0.8" /></>;
};

const ARROW = "M0 0L0 46L11 36L19 54L28 50L20 32L35 32Z";
const SiteView: React.FC<{ site: Site; page: Page; t: number; id: string; isLite: boolean }> = ({ site, page, t, id, isLite }) => {
  const camera = cameraOf(site, t);
  const pointer = pointerAt(site, t);
  const base = poseOf(site, 0, t);
  const { m: ground } = camera.lay([0, 0, -58], [0, 0, 0]);
  const [bx, by] = site.pieces[site.press].at;
  const [{ w, h }] = site.pieces;
  const [tx, ty, ts] = camera.point(pointer.at);
  const rings = ringsAt(t);
  // the ring of light goes out softly before it comes to the words or the site name
  const [y0, y1, y2, y3] = page.isShort ? [page.near + 4, page.near + 120, page.H + 200, page.H + 300] : [site.phase ? 116 : -200, site.phase ? 220 : -100, page.isWide ? page.H + 100 : page.wordsTop - 110, page.isWide ? page.H + 200 : page.wordsTop - 14];
  const stops = [[y0, 0], [y1, 1], [y2, 1], [y3, 0]].map(([y, o]) => [(y - y0) / (y3 - y0), o]);
  return (
    <g>
      <defs>{[["ring", "#FFCB45"], ["ring2", "#5FB4FF"]].map(([name, color]) => <linearGradient key={name} id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={n1(y0)} y2={n1(y3)}>{stops.map(([at, o]) => <stop key={at} offset={at.toFixed(3)} stopColor={color} stopOpacity={o} />)}</linearGradient>)}</defs>
      <Field site={site} page={page} t={t} camera={camera} isLite={isLite} />
      <g transform={m(ground)} opacity={n2(base.home)}>{[1.16, 1.08, 1.02].map((s) => <path key={s} d={plate(18, 34, w * s, h * s, 60)} fill="#0B2358" fillOpacity="0.11" />)}</g>
      <PieceView site={site} i={0} t={t} camera={camera} id={id} down={0} />
      <Shadows site={site} t={t} camera={camera} id={id} />
      {rings.map(({ age, r }, i) => {
        const o = soft(age, 0, 8) * (1 - soft(age, 40, 106)) * (page.isShort ? 1 : 1 - soft(r, 120, page.isWide ? 300 : 440));
        const line = (size: number) => `M${range(49).map((n) => { const a = (n / 48) * Math.PI * 2; const [x, y] = camera.point([bx + Math.cos(a) * size, by + Math.sin(a) * size, 0]); return `${n1(x)} ${n1(y)}`; }).join("L")}Z`;
        const thin = site.k * (1 - age / 130);
        return o < 0.01 ? null : <g key={i} opacity={n2(o)} fill="none" stroke={`url(#${id}ring)`}><path d={line(r)} strokeWidth={n1(26 * thin)} strokeOpacity="0.24" /><path d={line(r)} strokeWidth={n1(9 * thin)} strokeOpacity="0.95" /><path d={line(r * 0.86)} stroke={`url(#${id}ring2)`} strokeWidth={n1(5 * thin)} strokeOpacity="0.7" /></g>;
      })}
      {site.pieces.map((_, i) => i > 0 && <PieceView key={i} site={site} i={i} t={t} camera={camera} id={id} down={pointer.down} />)}
      {pointer.there > 0 && (
        <g transform={`translate(${n1(tx)} ${n1(ty)}) scale(${n2(ts * 1.28 * (1 - 0.1 * pointer.down))})`} opacity={n2(pointer.there)}>
          <path d={ARROW} transform="translate(9 14)" fill="#0B2358" fillOpacity="0.28" />
          <path d={ARROW} fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" /><path d="M0 0L35 32L20 32Z" fill="#CFE0FB" fillOpacity="0.8" />
        </g>
      )}
    </g>
  );
};

export const SiteAssembly: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen, isLite } = useFx(props, 22);
  const id = useId().replace(/:/g, "");
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const sites = useMemo(() => sitesOf(page), [page]);
  if (!isOn) return null;
  const ground: Site | null = page.isShort ? null : { ...sites[0], x: W / 2, y: H - 30, k: 0.95, phase: 0 };
  return (
    <Full opacity={seen}>
      {ground && <Field site={ground} page={page} t={t} camera={cameraOf(ground, t)} isLite={isLite} isFloor />}
      <defs><radialGradient id={`${id}air`}><stop offset="0" stopColor="#6FA3F7" stopOpacity="0.5" /><stop offset="0.55" stopColor="#8FB9FF" stopOpacity="0.22" /><stop offset="1" stopColor="#BBD4FF" stopOpacity="0" /></radialGradient></defs>
      {sites.map((site, i) => {
        const [rx, ry] = page.isShort ? [W * 0.72, (H - page.near) * 0.5] : [page.sides[0].right * 0.62, (page.isWide ? H : page.wordsTop) * 0.5];
        return <React.Fragment key={i}><ellipse cx={n1(site.x)} cy={n1(site.y)} rx={n1(rx)} ry={n1(ry)} fill={`url(#${id}air)`} fillOpacity={n2(soft(t, 0, 40))} /><SiteView site={site} page={page} t={t} id={`${id}${i}`} isLite={isLite} /></React.Fragment>;
      })}
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object */
type Token = { x: number; y: number; w: number; word?: string; icon?: string; color: string; side: string; ink: string };
const TOKENS: Token[] = [
  { x: -14, y: 46, w: 66, word: "ENGLISH", color: "#1F6FEB", side: "#1554C0", ink: "#FFFFFF" }, { x: 214, y: 58, w: 58, word: "BERLIN", color: "#DD1F26", side: "#A8141A", ink: "#FFFFFF" },
  { x: -22, y: 104, w: 27, icon: HEART, color: "#FFFFFF", side: "#A8141A", ink: "#DD1F26" }, { x: 226, y: 112, w: 27, icon: BELL, color: "#FFC53D", side: "#B87D08", ink: "#FFFFFF" },
  { x: -6, y: 158, w: 46, word: "VISA", color: "#FFC53D", side: "#B87D08", ink: INK }, { x: 208, y: 162, w: 66, word: "MÜNCHEN", color: "#22A05A", side: "#17804A", ink: "#FFFFFF" },
  { x: 22, y: 4, w: 27, icon: BRIEFCASE, color: "#FFFFFF", side: "#7E8DAA", ink: "#C98742" }, { x: 180, y: 8, w: 27, icon: PIN, color: "#CFE0FB", side: "#6FA3F7", ink: "#DD1F26" },
];
export const SiteTokens: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const rings = ringsAt(t - 6);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <LayerFloor box={[-90, 0 - room, 380, 210 + room]} />
        {rings.map(({ age }, i) => { const p = age / 110; return <g key={i} fill="none" opacity={n2(soft(age, 0, 14) * (1 - soft(age, 40, 108)))}><ellipse cx="100" cy="100" rx={n1(70 + p * 110)} ry={n1(Math.min(82 + room * 0.9, 62 + p * 78))} stroke="#FFC53D" strokeWidth={n2(5 * (1 - p))} strokeOpacity="0.75" /><ellipse cx="100" cy="100" rx={n1(62 + p * 100)} ry={n1(Math.min(78 + room * 0.9, 54 + p * 70))} stroke="#6FA3F7" strokeWidth={n2(2.6 * (1 - p))} /></g>; })}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {TOKENS.map((token, i) => {
          const from = 4 + i * 7;
          const home = soft(t, from, from + 62);
          const [dx, dy] = [token.x - 100, token.y - 100];
          const out = 1 - home;
          const far = Math.hypot(dx, dy);
          const pass = Math.min(1, rings.reduce((sum, { age }) => sum + hump(age - (far - 60) * 0.55, 44), 0));
          const x = 100 + dx * (1 + 0.95 * out) + Math.sin(t * 0.026 + i * 2.1) * 2.4;
          const y = Math.max(30 - room + 16 * out, 100 + dy * (1 + 0.5 * out) - 34 * Math.sin(Math.PI * home) * (i % 2 ? 0.4 : 1) + Math.sin(t * 0.034 + i * 1.3) * 3 - 5 * pass);
          const [tilt, slant] = [Math.sin(t * 0.021 + i) * 0.16 + (rnd(i, "tt") - 0.5) * 2.2 * out, (dx > 0 ? 0.12 : -0.12) + 0.05 * Math.sin(t * 0.024 + i * 0.7)];
          const k = mix(1.5, 1, home) * (1 + 0.07 * pass);
          const shape = plate(0, 0, token.w, 27, 13.5);
          const on = `${n2(k * Math.cos(tilt))} ${(k * slant).toFixed(3)} ${(-k * slant * 0.5).toFixed(3)} ${n2(k)}`;
          return (
            <g key={i} opacity={n2(soft(t, from, from + 20))}>
              <path d={shape} transform={`matrix(${on} ${n2(x + 2)} ${n2(y + 11)})`} fill="#0B2358" fillOpacity="0.14" />
              <path d={shape} transform={`matrix(${on} ${n2(x)} ${n2(y + 5)})`} fill={token.side} stroke={INK} strokeWidth="2.6" />
              {[3.4, 1.8].map((down) => <path key={down} d={shape} transform={`matrix(${on} ${n2(x)} ${n2(y + down)})`} fill={token.side} />)}
              <g transform={`matrix(${on} ${n2(x)} ${n2(y)})`}>
                <path d={shape} fill={token.color} stroke={INK} strokeWidth="2.6" />
                {token.word && <text y="6.200" fontSize="17" fill={token.ink} textAnchor="middle" letterSpacing="0.6" {...LETTERS}>{token.word}</text>}
                {token.icon && <path d={token.icon} transform={`translate(0 ${token.icon === PIN ? 0 : token.icon === BELL ? 1 : 0.5}) scale(${token.icon === PIN ? 0.68 : 0.42})`} fill={token.ink} stroke={INK} strokeWidth={token.icon === PIN ? 3 : 4.6} strokeLinejoin="round" />}
                <path d={`M${-token.w / 2 + 10} -9.500h${n1(token.w * 0.36)}`} stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.6" strokeLinecap="round" />
                {pass > 0.01 && <path d={shape} fill="none" stroke="#FFE27A" strokeWidth={n2(3.4 * pass)} strokeOpacity={n2(pass)} />}
              </g>
            </g>
          );
        })}
      </OnObject>
    </>
  );
};
