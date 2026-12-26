import React, { useId } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { box, boxFaces, type Camera, type Dot, hold, lookAt, n1, open, oval, type Place, plainId, poly, sheetOf } from "./pack31Page";
import { blend, bump, rollOn, soft } from "./softMotion";

/**
 * `scannerGate`: applicant tracking software as a machine. CVs lie on a belt that comes from far left to near right and runs
 * through a portal, built like the scan tunnels of parcel centres: two posts and a beam over the belt, light from above, a photo
 * eye before it. The light reads a sheet from its right edge on; the words it looks for light up when it passes them. A sheet with
 * all of them is lifted onto the bright track behind the belt, the others go on along the grey one. No real CV, only neutral words.
 * A length of 1 is 10 cm, a sheet is A4. Times are ticks.
 */
const [WIDE, HIGH] = [2.1, 2.97];
const SPEED = 0.058;
const GAP = 3.05;
const GATE = -1.7; // where the portal stands
const [POST, BEAM, TOP] = [2.05, 2.9, 3.5]; // half the way between the posts, lower and upper edge of the beam
const GOOD = [true, false, true, false, false];
const WORDS = [["ENGLISH", "TEAM", "SKILLS"], ["SKILLS", "ENGLISH", "JOB"], ["TEAM", "SKILLS", "ENGLISH"]];
const isGood = (i: number) => i >= 0 && GOOD[i % GOOD.length];

type Paper = { i: number; x: number; y: number; z: number; lean: number; read: number; up: number; good: boolean };
const paperAt = (i: number, t: number): Paper => {
  const run = rollOn(t + 20, 14) * SPEED - i * GAP + GATE - 3.5;
  const good = isGood(i);
  const past = (run - GATE - WIDE / 2 - 0.35) / SPEED; // ticks since its left edge left the portal
  const up = good ? soft(past, 0, 46) : 0;
  const lift = good ? soft(past, 0, 40) : 0;
  return { i, good, up, x: run + (good ? 0.9 * soft(past, 4, 60) : 0), y: mix(0.02, 0.62 + (HIGH / 2) * Math.sin(1.1), lift), z: mix(0, 2.25 + (HIGH / 2) * Math.cos(1.1), up), lean: 1.1 * up, read: (run + WIDE / 2 - GATE) / WIDE };
};
const across = (p: Paper, u: number, v: number): Place => [p.x + (u - 0.5) * WIDE, p.y + (0.5 - v) * HIGH * Math.sin(p.lean), p.z + (0.5 - v) * HIGH * Math.cos(p.lean)];

/** One CV. `read` = how far the light has come, from the right edge (0) to the left one (1). */
const Cv: React.FC<{ c: Camera; p: Paper }> = ({ c, p }) => {
  const at = (u: number, v: number) => c.put(across(p, u, v));
  const quad = (u: number, v: number, w: number, h: number) => poly([at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)]);
  const row = (u: number, v: number, w: number) => open([at(u, v), at(u + w, v)]);
  const unit = c.sizeAt([p.x, p.y, p.z]);
  const words = WORDS[Math.abs(p.i) % 3];
  const done = p.good ? soft(p.read, 1, 1.5) : 0;
  const dull = p.good ? 0 : soft(p.read, 1, 1.7);
  const paper = blend("#FFFFFF", "#D5DAE4", dull);
  const text = blend("#A9B4C8", "#9FA8B8", dull);
  // the words the machine looks for: where they stand on the sheet
  const spots = [[0.1, 0.36, 0.44], [0.48, 0.53, 0.38], [0.1, 0.7, 0.42]] as const;
  const near = (p.x - GATE) / WIDE;
  const line = near > -0.5 && near < 0.5 && p.up === 0 ? 0.5 - near : -1;
  return (
    <g strokeLinejoin="round">
      {p.up > 0.02 && <path d={c.face([[p.x - WIDE / 2, 0.02, -1.4 + p.z], [p.x + WIDE / 2, 0.02, -1.4 + p.z], [p.x + WIDE / 2, 0.02, 1.2], [p.x - WIDE / 2, 0.02, 1.2]])} fill="#FFE08A" opacity={n1(bump(p.up, 0, 1) * 0.85)} />}
      <path d={poly([at(0, 0), at(1, 0), at(1, 1), at(0, 1)])} fill={paper} stroke={INK} strokeWidth={n1(unit * 0.045)} />
      <path d={quad(0.03, 0.02, 0.94, 0.2)} fill={blend("#CFE0FB", "#C4CBD8", dull)} />
      <path d={quad(0.08, 0.05, 0.17, 0.14)} fill={blend("#6FA3F7", "#A3ACBC", dull)} stroke={INK} strokeWidth={n1(unit * 0.022)} />
      <path d={row(0.33, 0.09, 0.44)} stroke={INK} strokeWidth={n1(unit * 0.11)} /><path d={row(0.33, 0.155, 0.28)} stroke={INK} opacity="0.5" strokeWidth={n1(unit * 0.05)} />
      <path d={[0.29, 0.46, 0.63, 0.8].map((v, j) => row(0.1, v, 0.74 - (j % 2) * 0.12)).join("") + row(0.1, 0.87, 0.58) + row(0.1, 0.53, 0.3) + row(0.62, 0.36, 0.26) + row(0.6, 0.7, 0.26)} stroke={text} strokeWidth={n1(unit * 0.055)} />
      {spots.map(([u, v, w], j) => {
        const k = p.good ? soft(p.read, 1 - u - w * 0.7, 1 - u + 0.18) : 0;
        const [m, h] = [0.02 * k, 0.1 + 0.03 * k];
        return (
          <g key={v}>
            <path d={quad(u - m, v - h / 2, w + m * 2, h)} fill={blend(blend("#E4E9F2", "#CBD1DC", dull), "#FFC53D", k)} stroke={k > 0 ? INK : text} strokeWidth={n1(unit * mix(0.018, 0.036, k))} />
            {k < 1 && <path d={row(u + 0.06, v, w - 0.12)} stroke={text} strokeWidth={n1(unit * 0.05)} opacity={(1 - k).toFixed(2)} />}
            {k > 0 && <text transform={c.lay(across(p, u + w / 2, v), [1, 0, 0], [0, -Math.sin(p.lean), -Math.cos(p.lean)])} y="0.115" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.33" fill={INK} opacity={k.toFixed(2)}>{words[j]}</text>}
          </g>
        );
      })}
      {done > 0 && (() => { const [x, y] = at(0.88, 0.1); const r = unit * 0.3 * done; return <g transform={`translate(${n1(x)} ${n1(y)})`}><circle r={n1(r)} fill="#22A05A" stroke={INK} strokeWidth={n1(unit * 0.045)} /><path d={`M${n1(-r * 0.45)} ${n1(r * 0.02)}L${n1(-r * 0.1)} ${n1(r * 0.4)}L${n1(r * 0.5)} ${n1(-r * 0.38)}`} fill="none" stroke="#FFFFFF" strokeWidth={n1(r * 0.27)} strokeLinecap="round" /></g>; })()}
      {dull > 0.3 && (() => { const [x, y] = at(0.86, 0.12); const r = unit * 0.27 * soft(dull, 0.3, 1); return <g><circle cx={n1(x)} cy={n1(y)} r={n1(r)} fill="#8693AE" stroke={INK} strokeWidth={n1(unit * 0.04)} /><path d={[-0.45, 0, 0.45].map((q) => oval(x + q * r, y, r * 0.14)).join("")} fill="#FFFFFF" /></g>; })()}
      {line >= 0 && line <= 1 && <path d={open([at(line, 0), at(line, 1)])} stroke="#FFFFFF" strokeWidth={n1(unit * 0.13)} />}
      {line >= 0 && line <= 1 && <path d={open([at(line, 0), at(line, 1)])} stroke="#E0A211" strokeWidth={n1(unit * 0.045)} />}
    </g>
  );
};

/** A box with ink edges and three tones. */
const Solid: React.FC<{ c: Camera; from: Place; to: Place; tone: readonly [string, string, string]; line: number }> = ({ c, from, to, tone, line }) => {
  const f = boxFaces(c, from, to, "right");
  return <g stroke={INK} strokeWidth={n1(line)} strokeLinejoin="round"><path d={f.top} fill={tone[0]} /><path d={f.front} fill={tone[1]} /><path d={f.side} fill={tone[2]} /></g>;
};
const BLUE = ["#8FB8FA", "#1F6FEB", "#3F85F0"] as const;
const GREY = ["#F1F5FC", "#A9B5CC", "#C3CDDF"] as const;

export const ScannerGate: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = plainId(useId());
  if (!isOn) return null;
  const page = sheetOf(props.zone, W, H);
  const { isShort, near } = page;
  const size = hold((H - near) / (isShort ? 5.9 : 5), isShort ? 78 : 27, isShort ? 112 : 78);
  const drift = Math.sin(t / 95) * 0.5 - 1.2 * (1 - soft(t, 0, 150));
  const lens = { goal: [0, 1, 0] as Place, far: isShort ? 14 : (34 * 45) / size, turn: (isShort ? -29 : -13 * hold((H - near) / 250, 0.55, 1)) + drift, tilt: isShort ? 29 : 21, size, x: W / 2, y: 0 };
  const half = W / 2 / size; // half the page in units of the belt
  const [left, right] = isShort ? [-11, 8] : [-half * 1.4 - 1, half * 1.15 + 1];
  const piles = isShort ? 5 : Math.ceil((GATE - left) / 2.6);
  const posts = Math.ceil((right - GATE) / 2.4);
  const arrows = Math.ceil((right - GATE) / 1.15) + 1;
  // the highest thing, the sheets on the upper track, stays below the words
  const first = lookAt(lens);
  const highest = Math.min(first.put([GATE, TOP, POST])[1], first.put([GATE + 2.6, 0.62 + HIGH * Math.sin(1.1), 2.25 + HIGH * Math.cos(1.1)])[1], ...(isShort ? [] : range(piles).map((j) => first.put([left + j * 2.6, 0.5, 9])).filter(([x]) => x > -90).map(([, y]) => y)));
  const c = lookAt({ ...lens, y: near + 14 - highest });
  const rise = (1 - soft(t, -6, 30)) * (H - near) * 0.35;
  const line = size * 0.045;
  const papers = range(Math.ceil((right - left) / GAP) + 6).map((n) => paperAt(n - Math.ceil(right / GAP) - 1 + Math.floor((rollOn(t + 20, 14) * SPEED) / GAP), t)).filter((p) => p.x > left - 2 && p.x < right + 2);
  const before = papers.filter((p) => p.x < GATE + WIDE / 2 + 0.35 && p.up === 0).sort((a, b) => a.x - b.x);
  const after = papers.filter((p) => !before.includes(p)).sort((a, b) => b.z - a.z || a.x - b.x);
  const inside = papers.reduce((k, p) => Math.max(k, p.up > 0 ? 0 : soft(1 - Math.abs(p.x - GATE) / (WIDE * 0.72), 0, 0.5)), 0);
  const match = papers.reduce((k, p) => Math.max(k, p.good ? soft(p.read, 0.5, 1.1) * (1 - soft(p.read, 1.7, 2.3)) : 0), 0);
  const roll = rollOn(t + 20, 14) * SPEED;
  const light = soft(t, 4, 26) * (0.55 + 0.45 * inside);
  const track = soft(t, 14, 60);
  const seamCount = Math.ceil((right - left) / 0.8) + 1;
  const seams = range(seamCount).map((n) => left + ((roll + n * 0.8) % (seamCount * 0.8))); // a whole number of gaps, or one is too short
  const eye = c.put([GATE - 1.1, 0.75, -1.95]);
  return (
    <Full opacity={seen * soft(t, -4, 16)}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C9D3EA" stopOpacity="0" /><stop offset="0.55" stopColor="#C9D3EA" stopOpacity="0.55" /><stop offset="1" stopColor="#B8C4DF" stopOpacity="0.9" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE08A" stopOpacity="0.95" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0.5" /></linearGradient>
      </defs>
      <path d={box(-20, near, W + 40, H - near + 20)} fill={`url(#${id}f)`} />
      <g transform={`translate(0 ${n1(rise)})`}>
        {/* far away: piles of papers that still wait */}
        <g fill="#AEBAD6" stroke="#8E9CBD" strokeWidth={n1(line * 0.5)} opacity="0.75">
          <path d={((f) => f.front + f.side + f.top)(boxFaces(c, [left - (isShort ? 8 : 4), -1.15, 5.8], [isShort ? GATE - 5.4 : GATE - 4, -0.9, 10.6], "right"))} fill="#C3CCE2" />
          {range(piles).map((j) => { const x = (isShort ? -16.5 : left) + j * (isShort ? 1.9 : 2.6); const z = 6 + pick(j, "pz") * 2.5; const h = Math.round(2 + pick(j, "ph") * 5) * 0.2; return x > GATE - (isShort ? 7 : 2.4) && x < GATE + 9 ? null : range(Math.round(h / 0.2)).map((n) => <path key={`${j}${n}`} d={((f) => f.front + f.side + f.top)(boxFaces(c, [x + (pick(j * 9 + n, "pq") - 0.5) * 0.24, n * 0.2 - 0.9, z], [x + 1.5 + (pick(j * 9 + n, "pq") - 0.5) * 0.24, n * 0.2 - 0.74, z + 2], "right"))} />); })}
        </g>
        {/* the bright upper track behind the belt */}
        <g opacity={soft(track, 0, 0.35).toFixed(3)}>
          {range(posts).map((j) => <path key={j} d={c.stroke([[GATE + 1.3 + j * 2.4, 0.5, 2.5], [GATE + 1.3 + j * 2.4, -2.2, 2.5]])} stroke={INK} strokeWidth={n1(size * 0.17)} />)}
          {range(posts).map((j) => <path key={j} d={c.stroke([[GATE + 1.3 + j * 2.4, 0.5, 2.5], [GATE + 1.3 + j * 2.4, -2.2, 2.5]])} stroke="#E0A211" strokeWidth={n1(size * 0.09)} />)}
          <Solid c={c} from={[GATE + 0.7, 0.38, 2.05]} to={[GATE + 0.7 + (right - GATE) * track, 0.6, 2.95]} tone={["#FFF3C4", "#FFC53D", "#E0A211"]} line={line} />
          <path d={range(arrows).map((j) => { const x = GATE + 1 + ((j * 1.15 + roll * 1.3) % (arrows * 1.15)); const g = Math.min(soft(x, GATE + 1, GATE + 1.9), 1 - soft(x, GATE - 0.9 + (right - GATE) * track, GATE - 0.1 + (right - GATE) * track)); return g < 0.02 ? "" : c.face([[x, 0.61, 2.5 - 0.25 * g], [x + 0.32 * g, 0.61, 2.5], [x, 0.61, 2.5 + 0.25 * g], [x + 0.18 * g, 0.61, 2.5 + 0.25 * g], [x + 0.5 * g, 0.61, 2.5], [x + 0.18 * g, 0.61, 2.5 - 0.25 * g]]); }).join("")} fill="#E0A211" />
        </g>
        {/* the grey belt: frame, legs, rollers, the rubber with its seams */}
        {range(Math.ceil((right - left) / 3.2)).map((j) => { const x = left + 1.2 + j * 3.2; return <Solid key={j} c={c} from={[x, -3.4, -1.75]} to={[x + 0.34, -0.55, -1.45]} tone={GREY} line={line} />; })}
        <Solid c={c} from={[left, -0.6, -1.86]} to={[right, 0, 1.86]} tone={["#3A4967", "#8693AE", "#A9B5CC"]} line={line} />
        <path d={c.face([[left, 0.005, -1.6], [right, 0.005, -1.6], [right, 0.005, 1.6], [left, 0.005, 1.6]])} fill="#33415E" />
        <path d={seams.map((x) => c.stroke([[x, 0.01, -1.6], [x, 0.01, 1.6]])).join("")} stroke="#4C5D80" strokeWidth={n1(size * 0.035)} fill="none" />
        <path d={c.stroke([[left, 0.01, -1.72], [right, 0.01, -1.72]]) + c.stroke([[left, 0.01, 1.72], [right, 0.01, 1.72]])} stroke="#F1F5FC" strokeWidth={n1(size * 0.05)} fill="none" />
        <path d={c.stroke([[left, -0.3, -1.87], [right, -0.3, -1.87]])} stroke="#5A6885" strokeWidth={n1(size * 0.2)} fill="none" />
        <path d={range(Math.ceil((right - left) / 0.8)).map((j) => { const [x, y] = c.put([left + j * 0.8, -0.3, -1.88]); const r = c.sizeAt([left + j * 0.8, -0.3, -1.88]) * 0.07; return oval(x, y, r); }).join("")} fill="#D7DEEA" stroke={INK} strokeWidth={n1(line * 0.5)} />
        {/* the light on the belt under the portal */}
        <path d={c.face([[GATE - 0.9, 0.02, -1.6], [GATE + 0.9, 0.02, -1.6], [GATE + 0.9, 0.02, 1.6], [GATE - 0.9, 0.02, 1.6]])} fill="#FFE9B0" opacity={(light * 0.75).toFixed(3)} />
        <Solid c={c} from={[GATE - 0.5, -0.6, POST]} to={[GATE + 0.5, BEAM, POST + 0.45]} tone={BLUE} line={line} />
        {before.map((p) => <Cv key={p.i} c={c} p={p} />)}
        <path d={c.face([[GATE, BEAM, -POST], [GATE, BEAM, POST], [GATE, 0.02, 1.72], [GATE, 0.02, -1.72]])} fill={`url(#${id}b)`} opacity={(light * 0.62).toFixed(3)} />
        <path d={range(9).map((j) => { const z = -1.6 + j * 0.4 + Math.sin(t / 26 + j) * 0.05; return c.stroke([[GATE, BEAM, z * 1.12], [GATE, 0.03, z]]); }).join("")} stroke="#FFFFFF" strokeWidth={n1(size * 0.03)} opacity={(light * 0.75).toFixed(3)} />
        <Solid c={c} from={[GATE - 0.5, -0.9, -POST - 0.45]} to={[GATE + 0.5, BEAM, -POST]} tone={BLUE} line={line} />
        <Solid c={c} from={[GATE - 0.62, BEAM, -POST - 0.57]} to={[GATE + 0.62, TOP, POST + 0.57]} tone={["#B9D3FC", "#1554C0", "#1F6FEB"]} line={line} />
        {/* lamps along the lower edge of the beam, name and lamp of the machine */}
        <path d={c.stroke([[GATE + 0.63, BEAM + 0.09, -POST - 0.4], [GATE + 0.63, BEAM + 0.09, POST + 0.4]])} stroke={blend("#8FB8FA", "#FFE08A", light)} strokeWidth={n1(size * 0.075)} />
        <text transform={c.lay([GATE + 0.63, BEAM + 0.23, -0.35], [0, 0, 1], [0, -1, 0])} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="0.46" letterSpacing="0.05" fill="#FFFFFF">CV SCAN</text>
        <path d={c.face([[GATE + 0.63, BEAM + 0.2, 1.35], [GATE + 0.63, BEAM + 0.2, 2.2], [GATE + 0.63, TOP - 0.1, 2.2], [GATE + 0.63, TOP - 0.1, 1.35]])} fill={blend("#33415E", "#22A05A", match)} stroke={INK} strokeWidth={n1(line * 0.7)} />
        <path d={c.stroke([[GATE + 0.64, 3.28, 1.52], [GATE + 0.64, 3.17, 1.7], [GATE + 0.64, 3.4, 2.02]])} fill="none" stroke="#FFFFFF" strokeWidth={n1(size * 0.06)} opacity={match.toFixed(3)} />
        {/* near post: a lift button, a gauge that shows how far the sheet is read */}
        <path d={c.face([[GATE + 0.51, 0.6, -POST - 0.34], [GATE + 0.51, 0.6, -POST - 0.11], [GATE + 0.51, 2.5, -POST - 0.11], [GATE + 0.51, 2.5, -POST - 0.34]])} fill="#0E2C66" stroke={INK} strokeWidth={n1(line * 0.6)} />
        {(() => { const k = papers.reduce((m, p) => (p.read > 0 && p.up === 0 && p.read < 1.6 ? Math.max(m, Math.min(1, p.read) * (1 - soft(p.read, 1.15, 1.5))) : m), 0); return <path d={c.face([[GATE + 0.51, 0.64, -POST - 0.32], [GATE + 0.51, 0.64, -POST - 0.13], [GATE + 0.51, 0.64 + 1.82 * k, -POST - 0.13], [GATE + 0.51, 0.64 + 1.82 * k, -POST - 0.32]])} fill="#FFC53D" />; })()}
        <path d={range(5).map((j) => c.stroke([[GATE - 0.3, 0.7 + j * 0.16, -POST - 0.46], [GATE + 0.3, 0.7 + j * 0.16, -POST - 0.46]])).join("")} stroke="#0E3576" strokeWidth={n1(size * 0.05)} />
        {/* the photo eye that sees a sheet coming */}
        <g stroke={INK} strokeWidth={n1(line)}><path d={c.stroke([[GATE - 1.1, -0.2, -1.95], [GATE - 1.1, 0.75, -1.95]])} strokeWidth={n1(size * 0.1)} /><path d={box(eye[0] - size * 0.16, eye[1] - size * 0.13, size * 0.32, size * 0.26)} fill="#E0A211" /><circle cx={n1(eye[0])} cy={n1(eye[1])} r={n1(size * 0.06)} fill={blend("#7A1015", "#FF6A5E", inside)} strokeWidth={n1(line * 0.5)} /></g>
        {after.map((p) => <Cv key={p.i} c={c} p={p} />)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object, in units of its board */
const TAGS = [{ y: 34, word: "ENGLISH", side: -1 }, { y: 92, word: "SKILLS", side: 1 }, { y: 150, word: "TEAM", side: -1 }] as const;
/** A ring of the same machine reads the object from top to bottom; what it finds is written beside it. Later it goes slowly up and down. */
export const ScannerRing: React.FC<ObjectFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  if (!isOn) return null;
  const { object, k: unit } = sheetOf(props.zone, W, H);
  const beside = Math.min(object.x, W - object.x - object.size) / unit; // free units left and right of the board
  const [from, to] = [Math.max(6, -(props.room ?? 30) + 26), 178];
  const later = t - 112;
  const y = later <= 0 ? mix(from, to, soft(t, 16, 92)) : mix(to, from, 0.5 - 0.5 * Math.cos(Math.PI * (rollOn(later, 26) / 88)));
  const come = soft(t, -2, 18);
  const [rx, ry] = [112, 23];
  const arc = (r: number, q: number, isFront: boolean, back = false) => { const list = range(25).map((i): Dot => { const a = Math.PI * (i / 24) + (isFront ? 0 : Math.PI); return [100 + Math.cos(a) * r, y + Math.sin(a) * q]; }); return back ? list.reverse() : list; };
  const band = (isFront: boolean) => poly([...arc(rx, ry, isFront), ...arc(rx, ry, isFront, true).map(([x, v]): Dot => [x, v + 9])]);
  const shine = (isFront: boolean) => open(arc(rx, ry, isFront).slice(3, 11).map(([x, v]): Dot => [x, v + 3.2]));
  const plate = 0.34 * come * (0.75 + 0.25 * Math.sin(t / 20));
  return (
    <>
      <OnObject size={props.size} opacity={seen * come} isBehind>
        <path d={oval(100, y + 5, rx - 3, ry - 2)} fill="#FFC53D" opacity={plate.toFixed(3)} />
        <path d={band(false)} fill="#1554C0" stroke={INK} strokeWidth="3" />
      </OnObject>
      <OnObject size={props.size} opacity={seen}>
        <g opacity={come.toFixed(3)}>
          <path d={poly(arc(rx - 3, ry - 2, true).map(([x, v]): Dot => [x, v + 5]))} fill="#FFE08A" opacity={(plate * 0.9).toFixed(3)} />
          <path d={open(arc(rx - 2, ry - 1, true).map(([x, v]): Dot => [x, v - 2]))} fill="none" stroke="#FFC53D" strokeWidth="3" />
          <path d={band(true)} fill="#1F6FEB" stroke={INK} strokeWidth="3" /><path d={shine(true)} fill="none" stroke="#8FB8FA" strokeWidth="2.4" />
          <path d={range(9).map((i) => { const a = Math.PI * (0.14 + i * 0.09); return oval(100 + Math.cos(a) * rx, y + Math.sin(a) * ry + 4.6, 1.8); }).join("")} fill="#FFE08A" />
        </g>
        {TAGS.map(({ y: v, word, side }) => {
          const passed = 16 + 76 * hold((v - from) / (to - from), 0.12, 0.88);
          const k = soft(t, passed, passed + 24);
          if (k <= 0) return null;
          const hasWord = beside > 58;
          const w = hasWord ? 21 + word.length * 7.9 : 17;
          const reach = Math.min(beside - 9, hasWord ? w + 12 : 24);
          const x = side < 0 ? -reach : 200 + reach - w;
          const root = side < 0 ? 26 : 174;
          const end = side < 0 ? x + w : x;
          return (
            <g key={word} opacity={soft(k, 0, 0.5).toFixed(3)} transform={`translate(${n1(side * (1 - k) * -16)} ${n1(Math.sin(t / 34 + v) * 1.3)})`} stroke={INK} strokeWidth="2.6">
              <path d={`M${n1(mix(end, root, k))} ${v}H${n1(end)}`} /><path d={oval(mix(end, root, k), v, 3)} fill="#FFC53D" strokeWidth="2" />
              <path d={box(x + 1.6, v - 7, w, 18)} fill={INK} /><path d={box(x, v - 9, w, 18)} fill="#FFFFFF" />
              <path d={box(x, v - 9, 17, 18)} fill="#22A05A" /><path d={`M${n1(x + 4.4)} ${v}l3 3.400l5.200 -6.600`} fill="none" stroke="#FFFFFF" />
              {hasWord && <text x={n1(x + 17 + (w - 17) / 2)} y={v + 5.2} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="15" fill={INK} stroke="none">{word}</text>}
            </g>
          );
        })}
      </OnObject>
    </>
  );
};
