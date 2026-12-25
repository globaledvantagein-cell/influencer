import React, { useId, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { between } from "../clock";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { buildTown, type Pane, type Row, type Tone, type Town } from "./pack23City";
import { between01, box, ellipse, fine, type Page, pageOf, poly, type Spot } from "./pack23Stage";
import { LightBeam, RayFan, reachOf } from "./pack23Light";
import { blend, bump, soft, wave } from "./softMotion";

/**
 * searchBeam: the lens of a lighthouse stands round the object and sweeps its light over a town at dusk. Where it passes, the town
 * is seen in the colours of the day and its windows go on; it comes back and stops at one house, whose door opens.
 */
const TIMES = { dusk: 0, lamp: 10, sweep: 30, turn: 104, rests: 168, door: 166, open: 206 };
/** Where the light points: -1 = left edge of the page, 1 = right edge, 0 at the end = the house. Soft at every turn. */
const SWEEP = (() => {
  const steps = range(260).map((t) => {
    const a = soft(t, TIMES.sweep - 14, TIMES.turn);
    const b = soft(t, TIMES.turn + 2, TIMES.rests);
    return { across: a, back: b };
  });
  return { across: steps.map((s) => s.across), back: steps.map((s) => s.back) };
})();
const sweepAt = (t: number) => ({ across: between(SWEEP.across, t), back: between(SWEEP.back, t) });
/** x on the page for a time; the beam breathes a little when it rests. */
const beamX = (t: number, w: number, rest: number) => { const { across, back } = sweepAt(t); return mix(mix(-w * 0.06, w * 0.99, across), rest, back) + Math.sin(t / 42) * 7 * back; };

type Look = Record<Tone, string> & { ink: string; line: string; lit0: string; lit1: string };
const DUSK: Look = { wall0: "#8C86BE", wall1: "#74719F", wall2: "#6A78B4", wall3: "#96789F", roof0: "#4B3E74", roof1: "#3A3D70", timber: "#332B58", trim: "#AFA9D6", stone: "#5F6295", pane: "#262C58", green: "#35557C", gold: "#C6A25A", metal: "#3A3F6C", ink: "#151A3A", line: "#2B2C5C", lit0: "#FFD15C", lit1: "#FFE7A0" };
const DUSK_FAR: Look = { ...DUSK, wall0: "#8F87C4", wall1: "#7F7BB6", wall2: "#7B84C2", wall3: "#9A83B4", roof0: "#62559A", roof1: "#565A9C", timber: "#4C4588", trim: "#A9A3D8", stone: "#7376AE", pane: "#40457E", ink: "#33376F", line: "#4E4F92" };
const DAY: Look = { wall0: "#FFF1CF", wall1: "#F3D3A4", wall2: "#D5E5F8", wall3: "#F9C6AE", roof0: "#D9523A", roof1: "#B5453A", timber: "#7A4A26", trim: "#FFFFFF", stone: "#D8CAB2", pane: "#8FB8E8", green: "#22A05A", gold: "#FFC53D", metal: "#58627C", ink: INK, line: "#5A4038", lit0: "#FFC53D", lit1: "#FFF0B4" };
const ORDER: Tone[] = ["wall0", "wall1", "wall2", "wall3", "roof0", "roof1", "metal", "trim", "green", "stone", "timber", "gold"];

const panePath = ({ x, y, w, h, isRound }: Pane) => (isRound ? `M${fine(x)} ${fine(y + h)}V${fine(y + w / 2)}A${fine(w / 2)} ${fine(w / 2)} 0 0 1 ${fine(x + w)} ${fine(y + w / 2)}V${fine(y + h)}Z` : box(x, y, w, h));
type RowPaths = { fills: { tone: Tone; d: string }[]; ink: string; detail: string; timber: string; panes: string };
const pathsOf = (row: Row): RowPaths => ({ fills: ORDER.flatMap((tone) => { const d = row.fills.get(tone)?.join(""); return d ? [{ tone, d }] : []; }), ink: row.ink.join(""), detail: row.detail.join(""), timber: row.timber.join(""), panes: row.panes.map(panePath).join("") });
/** Windows that are fully lit as two paths, those that are just going on one by one. */
type Lights = { on: string[]; coming: { d: string; k: number; tone: number }[] };
const lightsOf = (row: Row, litAt: number[], t: number): Lights => {
  const lights: Lights = { on: ["", ""], coming: [] };
  row.panes.forEach((pane, i) => {
    if (pane.isOff) return;
    // people go to another room now and then: softly, and only a few
    const away = pane.tone > 0.82 ? bump((t + pane.at * 37) % 420, 250, 400) * soft(t, 230, 300) : 0;
    const k = soft(t, litAt[i], litAt[i] + 22) * (1 - away * 0.85);
    const tone = pane.tone > 0.5 ? 1 : 0;
    if (k >= 1) lights.on[tone] += panePath(pane); else if (k > 0) lights.coming.push({ d: panePath(pane), k, tone });
  });
  return lights;
};
const RowArt: React.FC<{ paths: RowPaths; look: Look; lights: Lights; line: number }> = ({ paths, look, lights, line }) => (
  <g>
    <path d={paths.ink} fill="none" stroke={look.ink} strokeWidth={line * 2} />
    {paths.fills.filter(({ tone }) => tone !== "gold").map(({ tone, d }) => <path key={tone} d={d} fill={look[tone]} />)}
    <path d={paths.timber} fill="none" stroke={look.timber} strokeWidth={line * 1.7} strokeLinecap="butt" />
    {paths.fills.filter(({ tone }) => tone === "gold" || tone === "trim" || tone === "green").map(({ tone, d }) => <path key={tone} d={d} fill={look[tone]} />)}
    <path d={paths.panes} fill={look.pane} />
    <path d={lights.on[0]} fill={look.lit0} /><path d={lights.on[1]} fill={look.lit1} />
    {lights.coming.map(({ d, k, tone }, i) => <path key={i} d={d} fill={tone ? look.lit1 : look.lit0} opacity={k.toFixed(3)} />)}
    <path d={paths.detail} fill="none" stroke={look.line} strokeWidth={line * 0.62} />
  </g>
);

/** The door opens inwards, as German house doors do; light falls out over the steps. */
const Door: React.FC<{ town: Town; t: number; look: Look; id: string }> = ({ town: { hero }, t, look, id }) => {
  const { x, y, w, h } = hero.door;
  const open = soft(t, TIMES.door, TIMES.open);
  const turn = open * 1.18;
  const wide = w * Math.cos(turn);
  const deep = h * 0.13 * Math.sin(turn);
  const leaf = (p: number, q: number): Spot => [x + wide * p, y + deep * p + (h - deep * 1.5 * p) * q];
  const quad = (p0: number, q0: number, p1: number, q1: number) => poly([leaf(p0, q0), leaf(p1, q0), leaf(p1, q1), leaf(p0, q1)]);
  return (
    <g>
      <path d={box(x - 7, y - 7, w + 14, h + 7)} fill={look.trim} stroke={look.ink} strokeWidth="3" />
      <path d={box(x, y, w, h)} fill={`url(#${id}hall)`} />
      {/* inside: a coat hook, a lamp, a picture */}
      <g opacity={soft(open, 0.3, 0.9).toFixed(3)}><path d={`M${fine(x + w * 0.62)} ${fine(y)}v12`} stroke="#8A5A1C" strokeWidth="2" /><path d={ellipse(x + w * 0.62, y + 18, 8)} fill="#FFFDF0" /><path d={box(x + w * 0.56, y + h * 0.42, 15, 12)} fill="none" stroke="#D99A32" strokeWidth="2.4" /></g>
      <path d={quad(0, 0, 1, 1)} fill={blend(look.green, "#2F9A66", open)} stroke={look.ink} strokeWidth="3" />
      <path d={quad(0.18, 0.08, 0.82, 0.38)} fill={open > 0 ? blend(look.lit0, "#FFF3C4", open) : look.lit0} stroke={look.ink} strokeWidth="2" /><path d={quad(0.18, 0.5, 0.82, 0.9)} fill="none" stroke={look.ink} strokeWidth="1.8" opacity="0.6" />
      <path d={ellipse(...leaf(0.88, 0.5), 2.6)} fill={look.gold} stroke={look.ink} strokeWidth="1.2" />
    </g>
  );
};

const Lantern: React.FC<{ x: number; y: number; k: number; look: Look; id: string; scale: number }> = ({ x, y, k, look, id, scale }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${scale.toFixed(3)})`}>
    <circle cy="-150" r="92" fill={`url(#${id}glow)`} opacity={(k * 0.8).toFixed(3)} /><ellipse cy="8" rx="78" ry="13" fill="#FFD66B" opacity={(k * 0.34).toFixed(3)} />
    <path d="M-9 6L-5 -22V-124H5V-22L9 6Z" fill={look.metal} stroke={look.ink} strokeWidth="3" /><path d="M-9 -30H9M-8 -112H8M-17 -120H17" stroke={look.ink} strokeWidth="3.6" fill="none" />
    <path d="M-10 -126L-15 -160H15L10 -126Z" fill={blend(look.pane, "#FFE48F", k)} stroke={look.ink} strokeWidth="3" /><path d="M-19 -160L-9 -174H9L19 -160Z" fill={look.metal} stroke={look.ink} strokeWidth="3" /><path d="M0 -174v-9M0 -160L0 -126" stroke={look.ink} strokeWidth="2.6" />
  </g>
);
const Bicycle: React.FC<{ x: number; y: number; look: Look }> = ({ x, y, look }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(1.12)`} fill="none" stroke={look.ink} strokeWidth="2.6">
    <path d={ellipse(-27, -18, 18) + ellipse(27, -18, 18)} /><path d={[-27, 27].map((c) => range(6).map((i) => { const a = (i * Math.PI) / 6 + 0.2; return `M${fine(c - Math.cos(a) * 17)} ${fine(-18 - Math.sin(a) * 17)}L${fine(c + Math.cos(a) * 17)} ${fine(-18 + Math.sin(a) * 17)}`; }).join("")).join("")} strokeWidth="0.7" />
    <path d="M-27 -18L-14 -44H17L-2 -18ZM17 -44L27 -18M-14 -44L-2 -18M17 -44L15 -54Q22 -59 28 -53" stroke={look.roof0} strokeWidth="4" /><path d="M-16 -44L-18 -51M-26 -52Q-18 -55 -9 -51" strokeWidth="4" /><path d="M-45 -20Q-42 -40 -24 -38M-2 -18l6 6" strokeWidth="2" />
    <path d="M22 -52h20l-3 15h-15Z" fill={look.stone} strokeWidth="2" /><path d="M24 -47h17M26 -42h14" strokeWidth="1" />
  </g>
);

const useTown = (page: Page) => useMemo(() => {
  const town = buildTown(page);
  // the moment the light first comes to a window, plus the time somebody needs to find the switch
  const times = range(TIMES.turn + 1).map((t) => beamX(t, page.w, town.hero.x));
  const passes = (x: number) => { const i = times.findIndex((v) => v >= x); return i < 0 ? TIMES.turn : i; };
  const litAt = (row: Row) => row.panes.map((p, i) => passes(p.x + p.w / 2) + between01(i + p.at, "switch", -3, 16));
  return { town, passes, back: pathsOf(town.back), front: pathsOf(town.front), hero: pathsOf(town.heroRow), lit: { back: litAt(town.back), front: litAt(town.front), hero: litAt(town.heroRow).map((v) => v + 78) } };
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [page.w, page.h, page.text.bottom, page.text.top, page.text.half]);

const SMOKE = 5;
const TownArt: React.FC<{ page: Page; t: number; id: string; reveal: { x: number; y: number; k: number } }> = ({ page, t, id, reveal }) => {
  const { town, passes, back, front, hero, lit } = useTown(page);
  const { w, h } = page;
  const { street } = town;
  const lights = { back: lightsOf(town.back, lit.back, t), front: lightsOf(town.front, lit.front, t), hero: lightsOf(town.heroRow, lit.hero, t) };
  const lanterns = (page.isShort ? [0.06, 0.44, 0.95] : [0.02, 0.135, 0.3, 0.5, 0.7, 0.985]).map((p) => p * w);
  const isBetween = page.isShort ? 0.31 : 0.075;
  const open = soft(t, TIMES.door + 6, TIMES.open + 14);
  const { door, base } = town.hero;
  const stones = useMemo(() => range(page.isShort ? 4 : 3).map((r) => { const y = street + 44 + r * 17 + r * r * 1.4; const wide = 34 + r * 7; return range(Math.ceil(w / wide) + 2).map((i) => `M${fine((i - (r % 2) * 0.5) * wide - 6)} ${fine(y)}q${fine(wide / 2)} -9 ${fine(wide * 0.92)} 0`).join(""); }).join(""), [w, street, page.isShort]);
  const smoke = [...town.back.smoke, ...town.front.smoke.slice(0, 4), ...town.heroRow.smoke].map(([x, y], c) => range(SMOKE).map((i) => { const p = ((t + c * 23 + (i * 110) / SMOKE) % 110) / 110; return { p, x: x + p * p * 44 + Math.sin(p * 6 + c) * 6, y: y - p * Math.min(74, Math.max(10, y - page.text.bottom - 46)), r: 4 + p * 12, o: Math.sin(Math.PI * p) }; }));
  const all = (look: Look, far: Look, isDay: boolean) => (
    <>
      <RowArt paths={back} look={far} lights={lights.back} line={1.7} />
      <RowArt paths={front} look={look} lights={lights.front} line={2.2} />
      {/* pavement, kerb, cobbles */}
      <path d={box(-20, street, w + 40, 26)} fill={isDay ? "#E9DCC6" : "#7C7BB0"} /><path d={box(-20, street + 24, w + 40, h - street)} fill={isDay ? "#C9BDAE" : "#5A5B92"} />
      <path d={`M-20 ${fine(street)}h${fine(w + 40)}M-20 ${fine(street + 25)}h${fine(w + 40)}`} stroke={look.ink} strokeWidth="3" /><path d={stones} fill="none" stroke={isDay ? "#8D8070" : "#44467C"} strokeWidth="2.6" />
      <RowArt paths={hero} look={look} lights={lights.hero} line={2.7} />
      <Door town={town} t={t} look={look} id={id} />
      <Bicycle x={isBetween * w} y={street + 27} look={look} />
    </>
  );
  const sign = { x: door.x + door.w + 36, y: door.y + 8, sway: wave(t - TIMES.door, 46, 60) * 5 + Math.sin(t / 27) * 1.6 };
  return (
    <>
      <defs>
        <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.85" /><stop offset="0.4" stopColor="#FFD66B" stopOpacity="0.32" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}hall`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#FFF6D2" /><stop offset="1" stopColor="#FFC24A" /></linearGradient>
        <linearGradient id={`${id}spill`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#FFE08A" stopOpacity="0.95" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0.1" /></linearGradient>
        <radialGradient id={`${id}pool`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${fine(reveal.x)} ${fine(reveal.y)}) scale(182 236)`}><stop offset="0" stopColor="#fff" /><stop offset="0.6" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id={`${id}light`} maskUnits="userSpaceOnUse" x={fine(reveal.x - 190)} y={fine(reveal.y - 240)} width="380" height="480"><rect x={fine(reveal.x - 190)} y={fine(reveal.y - 240)} width="380" height="480" fill={`url(#${id}pool)`} /></mask>
      </defs>
      <path d={town.hills} fill="#A493D6" opacity="0.8" /><path d={town.far} fill="#8E82CB" stroke="#7468B4" strokeWidth="2.4" /><path d={town.farDetail} fill="#FFDC8A" opacity="0.75" />
      {town.towers.map(([x, y], i) => <circle key={i} cx={fine(x)} cy={fine(y)} r="5" fill="#FF6B5E" opacity={(0.35 + 0.65 * bump((t + i * 30) % 80, 0, 80)).toFixed(3)} />)}
      <path d={smoke.map((list) => list.map(({ x, y, r, o }) => ellipse(x, y, r * (0.4 + 0.6 * o))).join("")).join("")} fill="#D9D2F2" opacity="0.5" />
      {all(DUSK, DUSK_FAR, false)}
      {reveal.k > 0 && <g mask={`url(#${id}light)`} opacity={reveal.k.toFixed(3)}>{all(DAY, DAY, true)}</g>}
      {lanterns.map((x, i) => <Lantern key={i} x={x} y={street + 30} k={soft(t, passes(x) + 4, passes(x) + 26)} look={DUSK} id={id} scale={x > page.left - 40 && x < page.right + 40 ? Math.min(1, (street - page.text.bottom + 6) / 190) : 1} />)}
      {/* the light from the door on steps and street, the mat, the sign */}
      <path d={poly([[door.x + 2, base - 8], [door.x + door.w - 2, base - 8], [door.x + door.w + 120, h + 10], [door.x - 120, h + 10]])} fill={`url(#${id}spill)`} opacity={(open * 0.5).toFixed(3)} />
      <path d={poly([[door.x + 9, base - 8], [door.x + door.w - 9, base - 8], [door.x + door.w + 76, h + 10], [door.x - 76, h + 10]])} fill={`url(#${id}spill)`} opacity={(open * 0.6).toFixed(3)} />
      <circle cx={fine(door.x + door.w / 2)} cy={fine(door.y + door.h * 0.5)} r="150" fill={`url(#${id}glow)`} opacity={(open * (0.72 + 0.06 * Math.sin(t / 20))).toFixed(3)} />
      <path d={poly([[door.x - 4, base + 3], [door.x + door.w + 4, base + 3], [door.x + door.w + 12, base + 15], [door.x - 12, base + 15]])} fill="#A8743C" stroke={INK} strokeWidth="2.4" /><path d={`M${fine(door.x + 4)} ${fine(base + 9)}h${fine(door.w - 8)}`} stroke="#F3D3A4" strokeWidth="3" strokeDasharray="4 2.4" />
      <g transform={`translate(${fine(sign.x)} ${fine(sign.y)})`}>
        <path d="M-22 -4H48M-22 -13V8M-22 8Q8 8 30 -4M48 -4q8 -5 3 -10" fill="none" stroke={INK} strokeWidth="4" />
        <g transform={`rotate(${fine(sign.sway)} 20 -4)`}><path d="M2 -4v11M38 -4v11" stroke={INK} strokeWidth="2.4" /><path d={ellipse(20, 26, 36, 20)} fill={blend("#8E88BE", "#FFC53D", open)} stroke={INK} strokeWidth="4" /><text x="20" y="35.5" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="27" fill={INK}>JOB</text></g>
      </g>
    </>
  );
};

/** Dust that is only seen where the light is. */
const Motes: React.FC<{ from: Spot; to: Spot; page: Page; t: number; k: number }> = ({ from, to, page, t, k }) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  return <>{range(64).map((i) => {
    const y = mix(page.object.y, to[1] + 60, (between01(i, "my") + t * between01(i, "mv", 0.0004, 0.0011)) % 1);
    const p = (y - from[1]) / dy;
    const off = between01(i, "mx", -1, 1) * 1.15;
    // they hang in the air of the whole page; near the beam they glint
    const x = from[0] + dx * p + off * 118 + Math.sin(t / 34 + i) * 9;
    const isWord = y > page.text.top - 20 && y < page.text.bottom + 16 && x > page.left - 14 && x < page.right + 14;
    const glint = isWord || p < 0.02 ? 0 : (1 - Math.min(1, Math.abs(off))) * (0.55 + 0.45 * Math.sin(t / 17 + i * 2.1)) * Math.min(1, (long * p) / 160);
    return glint > 0.02 && <circle key={i} cx={fine(x)} cy={fine(y)} r={fine(between01(i, "mr", 1.6, 4.4))} fill="#FFF8DC" stroke="#E9B23C" strokeWidth="0.8" opacity={(glint * k).toFixed(3)} />;
  })}</>;
};

export const SearchBeam: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = `sb${useId().replace(/\W/g, "")}`;
  const { t, W, H, u, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const page = pageOf(zone, W, H, u);
  const { object, text, w, h, isShort } = page;
  const street = h - (isShort ? 104 : 74);
  const heroX = isShort ? w * 0.655 : Math.min(w - 128, Math.max(page.right + 60 + 118, w * 0.86));
  const come = soft(t, TIMES.dusk, 26);
  const lamp = soft(t, TIMES.lamp, TIMES.sweep + 6);
  const from: Spot = [object.x + object.size / 2, object.y + object.size * 0.445];
  const to: Spot = [beamX(t, w, heroX), street - mix(190, 130, sweepAt(t).back)];
  // the evening sky: [height on the page, colour, how strong]
  const sky: [number, string, number][] = isShort
    ? [[text.bottom - 6, "#BEB0EE", 0], [street - 330, "#BEB0EE", 0.7], [street - 210, "#F09696", 0.92], [street - 60, "#FFBE72", 1]]
    : [[text.top - 330, "#C8BCF2", 0], [text.top + 40, "#C8BCF2", 0.5], [text.bottom - 10, "#F6BEBA", 0.6], [street - 20, "#FFBE72", 1]];
  const [top, foot] = [sky[0][0], sky[3][0]];
  return (
    <AbsoluteFill style={{ opacity: seen, pointerEvents: "none" }}>
      <Full>
        <g transform={`scale(${u.toFixed(4)})`}>
          <linearGradient id={`${id}sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={fine(top)} y2={fine(foot)}>{sky.map(([y, tone, o]) => <stop key={y} offset={((y - top) / (foot - top)).toFixed(4)} stopColor={tone} stopOpacity={o} />)}</linearGradient>
          <g opacity={come.toFixed(3)}>
            <path d={box(-20, top, w + 40, h - top + 20)} fill={`url(#${id}sky)`} />
            {/* long evening clouds, the first star, the moon */}
            {range(5).map((i) => { const y = street - (isShort ? 300 : 420) + i * (isShort ? 34 : 60); const x = ((between01(i, "cx") * (w + 500) + t * (0.35 + i * 0.09)) % (w + 500)) - 250; const wide = between01(i, "cw", 90, 170); return <path key={i} d={`M${fine(x - wide)} ${fine(y)}q${fine(wide * 0.3)} -15 ${fine(wide * 0.7)} -9q${fine(wide * 0.35)} -15 ${fine(wide * 0.75)} 1q${fine(wide * 0.4)} -3 ${fine(wide * 0.55)} 8Z`} fill="#FFD9C2" opacity={awayOk(page, x, y, wide) ? 0.7 : 0} />; })}
            <TownArt page={page} t={t} id={id} reveal={{ x: to[0], y: to[1] - 8, k: lamp }} />
          </g>
          <RayFan id={id} at={from} reach={reachOf(page, from[1])} count={12} seed="ray" turn={t * 0.12 - sweepAt(t).across * 30 + sweepAt(t).back * 14} k={lamp * 0.8} />
          <LightBeam id={id} from={from} to={to} page={page} k={lamp} t={t} lens={object.size * 0.4} />
          <Motes from={from} to={to} page={page} t={t} k={lamp} />
        </g>
      </Full>
    </AbsoluteFill>
  );
};
const awayOk = (page: Page, x: number, y: number, wide: number) => page.isShort ? y > page.text.bottom + 24 : x + wide < page.left - 10 || x - wide > page.right + 10;

/* ------------------------------------------------------------------ the lens round the object */
const LENS = { x: 100, y: 89, r: 110 };
/** Fresnel lens: a bull's eye and rings of prisms in a brass frame. It turns with its beam, so it is seen a little from the side. */
export const BeamLens: React.FC<ObjectFx> = ({ size, room = 40, ...fx }) => {
  const id = `sl${useId().replace(/\W/g, "")}`;
  const { t, W, H, isOn, seen } = useFx(fx, 24);
  if (!isOn) return null;
  const isShort = H > W;
  const { across, back } = sweepAt(t);
  const turn = mix(mix(-34, 27, across), isShort ? 8 : 40, back) + Math.sin(t / 42) * 0.5 * back;
  const a = (turn * Math.PI) / 180;
  const come = soft(t, 0, 24);
  const lamp = soft(t, TIMES.lamp, TIMES.sweep + 6);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  // the rings stand in steps behind each other
  const ring = (r: number, depth: number) => ellipse(LENS.x + depth * s, LENS.y, r * c, r);
  const R = Math.min(LENS.r, LENS.y + Math.max(8, room) - 25);
  const radii = [R - 8, R * 0.8, R * 0.68, R * 0.56, R * 0.44];
  const gear = range(28).map((i) => { const x = ((i / 28) * 2 - 1); const p = (x + ((turn / 14) % (2 / 28)) * 1); return Math.abs(p) < 0.98 ? `M${fine(100 + Math.sin((p * Math.PI) / 2) * 58)} 195.5v6` : ""; }).join("");
  return (
    <>
      <OnObject size={size} opacity={seen * come} isBehind>
        <defs>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFF6CF" stopOpacity="1" /><stop offset="0.45" stopColor="#FFE08A" stopOpacity="0.75" /><stop offset="1" stopColor="#FFD66B" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${id}b`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#FFE7A6" /><stop offset="0.45" stopColor="#E0A93C" /><stop offset="1" stopColor="#8E5F16" /></linearGradient>
        </defs>
        {/* mount: base plate with a toothed ring, fork */}
        <path d="M34 196Q34 190 44 190H156Q166 190 166 196V203H34Z" fill={`url(#${id}b)`} stroke={INK} strokeWidth="3.4" /><path d={gear} stroke="#6E4810" strokeWidth="2" />
        <path d={`M${fine(94 - R)} ${LENS.y}Q${fine(88 - R)} 170 40 193H62Q${fine(106 - R)} 168 ${fine(105 - R)} ${LENS.y}ZM${fine(106 + R)} ${LENS.y}Q${fine(112 + R)} 170 160 193H138Q${fine(94 + R)} 168 ${fine(95 + R)} ${LENS.y}Z`} fill={`url(#${id}b)`} stroke={INK} strokeWidth="3.2" />
        {[99.5 - R, 100.5 + R].map((x) => <g key={x}><circle cx={fine(x)} cy={LENS.y} r="7.5" fill="#E0A93C" stroke={INK} strokeWidth="3" /><path d={`M${fine(x - 3.5)} ${LENS.y - 3}l7 6`} stroke={INK} strokeWidth="1.8" /></g>)}
        {/* the brass drum behind, then the glass */}
        <path d={ring(R, -9)} fill="#9A6A1E" stroke={INK} strokeWidth="3.4" /><path d={ring(R, 0)} fill={`url(#${id}b)`} stroke={INK} strokeWidth="3.4" />
        {radii.map((r, i) => <path key={r} d={ring(r, i * 2.2)} fill={blend(["#BFD9F5", "#DCEBFC", "#C6DEF8", "#E4F0FD", "#D3E6FB"][i], ["#FFE6A0", "#FFF3CC", "#FFEAB0", "#FFF7DD", "#FFFBEA"][i], lamp * 0.9)} stroke="#4C78B4" strokeWidth="1.7" />)}
        {/* light on the steps of the prisms */}
        <path d={radii.map((r, i) => { const [cx, rx] = [LENS.x + i * 2.2 * s, (r - 4) * c]; const [p, q] = [3.5 + turn / 90, 4.35 + turn / 90]; return `M${fine(cx + Math.cos(p) * rx)} ${fine(LENS.y + Math.sin(p) * (r - 4))}A${fine(rx)} ${fine(r - 4)} 0 0 1 ${fine(cx + Math.cos(q) * rx)} ${fine(LENS.y + Math.sin(q) * (r - 4))}`; }).join("")} fill="none" stroke="#fff" strokeWidth="3.4" opacity="0.95" />
        <path d={radii.map((r, i) => { const [cx, rx] = [LENS.x + i * 2.2 * s, (r - 4) * c]; const [p, q] = [0.3 + turn / 90, 1.1 + turn / 90]; return `M${fine(cx + Math.cos(p) * rx)} ${fine(LENS.y + Math.sin(p) * (r - 4))}A${fine(rx)} ${fine(r - 4)} 0 0 1 ${fine(cx + Math.cos(q) * rx)} ${fine(LENS.y + Math.sin(q) * (r - 4))}`; }).join("")} fill="none" stroke="#6E9AD2" strokeWidth="2.6" opacity="0.55" />
        {/* brass bars that hold the prisms */}
        <path d={range(8).map((i) => { const q = (i * Math.PI) / 4 + Math.PI / 8; return `M${fine(100 + 8.8 * s + Math.cos(q) * R * 0.44 * c)} ${fine(LENS.y + Math.sin(q) * R * 0.44)}L${fine(100 + Math.cos(q) * (R - 8) * c)} ${fine(LENS.y + Math.sin(q) * (R - 8))}`; }).join("")} stroke="#A87420" strokeWidth="3" />
        <path d={range(12).map((i) => { const q = (i * Math.PI) / 6; return ellipse(100 + Math.cos(q) * (R - 4) * c, LENS.y + Math.sin(q) * (R - 4), 1.6 * c, 1.6); }).join("")} fill={INK} />
        <circle cx={fine(100 + 9 * s)} cy={LENS.y} r="52" fill={`url(#${id}g)`} opacity={(lamp * 0.95).toFixed(3)} />
      </OnObject>
      <OnObject size={size} opacity={seen * lamp}>
        {range(14).map((i) => { const p = (between01(i, "lp") + t * between01(i, "lv", 0.0011, 0.0024)) % 1; const q = between01(i, "la", 0, 6.28) + t * 0.004; const r = 78 + p * 40; return <circle key={i} cx={fine(100 + Math.cos(q) * r)} cy={fine(96 + Math.sin(q) * r * 0.95)} r={fine(between01(i, "lr", 0.7, 1.7))} fill="#FFF8DC" stroke="#E0A93C" strokeWidth="0.4" opacity={(Math.sin(Math.PI * p) * 0.9).toFixed(3)} />; })}
      </OnObject>
    </>
  );
};
