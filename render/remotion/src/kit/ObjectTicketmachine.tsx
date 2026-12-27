import { Solid, Words, edge, line } from "./homeDrawing";
import { look, roundedPoints, type Spot } from "./homeSpace";
import { type Draw, BLUE, BLUE_D, GREEN, GREEN_D, INK, PAPER, RED, YELLOW, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { tint } from "./softSteps";
import { chosenAt, flapAt, isInMouth, isInside, isShown, isStamped, isUnderFlap, lampAt, pageAt, pressAt, printedAt, ticketAt, trainShift, tripAt, turnAt } from "./ticketmachineMotion";

/** Ticket machine on the platform, the blue validator on its post and a plan of the lines behind it. Movement: ticketmachineMotion.ts. */
const cam = look({ yaw: 15, pitch: 11, distance: 640, zoom: 0.96, target: [0, 72, 0], place: [101, 94] });
const { sin, cos, PI, hypot } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const [LEFT, RIGHT, FRONT, BACK] = [-66, -8, 16, -16];
const face = upright(FRONT);
const side = cam.sheet([RIGHT, 0, 0], [0, 0, 1], [0, 1, 0]);

/* ---------------------------------------------------------------- the platform */
const floor = cam.box([-78, -8, -34], [78, 0, 48]);
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const Platform = () => (
  <>
    <Solid outer={4.6} inner={1.5} sides={[{ d: floor.right, fill: "#A39C90" }, { d: floor.front, fill: "#8C8579" }, { d: floor.top, fill: "#D3CDC1" }]} />
    {[-14, 4, 22].map((z) => <path key={z} d={ground.line([[-75.2, z], [75.2, z]])} {...line(0.7, "#AAA295")} />)}
    {range(4).flatMap((row) => range(8).map((i) => { const x = -68 + i * 20 + (row % 2) * 10; return x > 73 ? null : <path key={`${row}-${i}`} d={ground.line([[x, row === 0 ? -30.6 : -14 + (row - 1) * 18], [x, Math.min(36.4, -14 + row * 18)]])} {...line(0.7, "#AAA295")} />; }))}
    <path d={ground.rect(-75.6, 37, 75.6, 44.4)} fill="#B9B1A3" />
    {range(4).map((i) => <path key={i} d={ground.line([[-74, 38.1 + i * 1.75], [74, 38.1 + i * 1.75]])} {...line(0.5, "#DAD4C8")} />)}
    {range(4).map((i) => <path key={i} d={upright(48).line([[-49 + i * 34, -2.4], [-49 + i * 34, -5]])} {...line(0.9, "#6F695F")} />)}
  </>
);

/* ---------------------------------------------------------------- the plan of the lines */
const [PX0, PX1, PY0, PY1, PZ] = [12, 72, 92, 146, -22];
const plan = upright(PZ);
const LINES: { tone: string; spots: Spot[] }[] = [
  { tone: BLUE, spots: [[18, 104], [30, 104], [40, 114], [54, 114], [64, 124]] },
  { tone: RED, spots: [[18, 124], [30, 124], [40, 114], [54, 114], [60, 102]] },
  { tone: GREEN_D, spots: [[47, 132], [47, 98]] },
];
const alongLine = (spots: Spot[], share: number): Spot => {
  const long = spots.slice(1).map(([x, y], i) => hypot(x - spots[i][0], y - spots[i][1]));
  let rest = share * long.reduce((a, b) => a + b, 0);
  for (const [i, part] of long.entries()) { if (rest <= part || i === long.length - 1) { const p = Math.min(1, rest / part); return [spots[i][0] + (spots[i + 1][0] - spots[i][0]) * p, spots[i][1] + (spots[i + 1][1] - spots[i][1]) * p]; } rest -= part; }
  return spots[0];
};
const board = cam.box([PX0, PY0, PZ - 4], [PX1, PY1, PZ]);
const Plan = ({ t }: { t: number }) => {
  const [x, y] = alongLine(LINES[0].spots, tripAt(t));
  return (
    <>
      {[18, 66].map((px) => { const post = cam.box([px - 1.8, 0, PZ - 10], [px + 1.8, PY0 + 2, PZ]); return <Solid key={px} outer={3} inner={0.9} sides={[{ d: post.right, fill: "#6C7686" }, { d: post.front, fill: "#A9B4C4" }]} />; })}
      <Solid outer={4} inner={1.3} sides={[{ d: board.right, fill: "#6C7686" }, { d: board.top, fill: "#C9D2DF" }, { d: board.front, fill: "#A9B4C4" }]} />
      <path d={plan.rect(PX0 + 2.2, PY0 + 2.2, PX1 - 2.2, PY1 - 2.2)} fill={PAPER} {...edge(1)} />
      <path d={plan.rect(PX0 + 2.7, PY1 - 10, PX1 - 2.7, PY1 - 2.7)} fill={BLUE_D} />
      <g transform={words((PX0 + PX1) / 2, PY1 - 8.6, PZ)}><Words size={6.6} fill={PAPER} spacing={0.5}>Liniennetz</Words></g>
      {LINES.map(({ tone, spots }) => <path key={tone} d={plan.line(spots)} {...line(2.2, tone)} />)}
      {[[18, 104], [30, 104], [64, 124], [18, 124], [30, 124], [60, 102], [47, 132], [47, 98], [47, 106], [47, 123]].map(([a, b]) => <path key={`${a}-${b}`} d={plan.disc(a, b, 1.5, 1.5, 32)} fill={PAPER} {...edge(0.8)} />)}
      <path d={plan.round(38.4, 112, 55.6, 116, 1.9)} fill={PAPER} {...edge(0.9)} />
      <path d={plan.disc(x, y, 2.5, 2.5, 36)} fill={YELLOW} {...edge(1)} />
    </>
  );
};

/* ---------------------------------------------------------------- the machine */
const plinth = cam.box([LEFT + 3, 0, BACK + 2], [RIGHT - 3, 16, FRONT - 2]);
const body = cam.box([LEFT, 15, BACK], [RIGHT, 134, FRONT]);
const sign = cam.box([LEFT - 2, 134, BACK - 1], [RIGHT + 2, 149, FRONT + 4]);
const [SX0, SX1, SY0, SY1] = [-59, -28, 88, 122];
const SCREEN = face.round(SX0, SY0, SX1, SY1, 1.4);
const Page = ({ t }: { t: number }) => {
  const at = pageAt(t);
  const width = SX1 - SX0;
  const [middle, picked] = [(SX0 + SX1) / 2, chosenAt(t)];
  const text = (x: number, y: number, size: number, fill: string, say: string) => <g transform={words(x, y, FRONT)}><Words size={size} fill={fill}>{say}</Words></g>;
  const shown = (page: number) => Math.abs(at - page) < 0.99;
  return (
    <>
      <path d={SCREEN} fill="#E4F0FF" />
      {shown(0) && (() => { const x = middle - at * width; return (
        <>
          <path d={face.rect(x - width / 2, SY1 - 8, x + width / 2, SY1)} fill={BLUE_D} />
          {text(x, SY1 - 6.2, 5.6, PAPER, "Fahrkarten")}
          {["Einzelfahrt", "Tageskarte", "Monatskarte"].map((name, i) => { const y = SY1 - 16.6 - i * 7.8; return (
            <g key={name}>
              <path d={face.round(x - 13.8, y, x + 13.8, y + 6.2, 1.2)} fill={i ? PAPER : tint(PAPER, GREEN, picked)} {...edge(0.8)} />
              {text(x, y + 1.5, 4.6, INK, name)}
            </g>
          ); })}
        </>
      ); })()}
      {shown(1) && (() => { const x = middle + (1 - at) * width; return (
        <>
          {text(x, SY1 - 9, 5.8, INK, "Bitte warten")}
          <path d={face.round(x - 5, SY0 + 11.6, x + 5, SY0 + 22, 0.8)} fill="#FFF1C4" {...edge(0.9)} />
          {range(3).map((i) => <path key={i} d={face.line([[x - 3, SY0 + 19.4 - i * 2.6], [x + (i === 2 ? 0 : 3), SY0 + 19.4 - i * 2.6]])} {...line(0.8, "#A98C3C")} />)}
          <path d={face.round(x - 12, SY0 + 4, x + 12, SY0 + 8, 1.8)} fill={PAPER} {...edge(0.9)} />
          <path d={face.round(x - 11.2, SY0 + 4.8, x - 11.2 + 2 + 20.4 * printedAt(t), SY0 + 7.2, 1)} fill={GREEN} />
        </>
      ); })()}
      {shown(2) && (() => { const x = middle + (2 - at) * width; const s = x + trainShift(t); return (
        <>
          {text(x, SY1 - 9, 6.2, GREEN_D, "Gute Fahrt!")}
          <path d={face.line([[x - 13, SY0 + 5], [x + 13, SY0 + 5]])} {...line(1.1, "#6C7686")} />
          <path d={face.draw(`M${s - 9} ${SY0 + 7.6} V${SY0 + 18} H${s + 3} C${s + 7} ${SY0 + 18} ${s + 10} ${SY0 + 12} ${s + 10} ${SY0 + 7.6} Z`)} fill={BLUE} {...edge(1)} />
          {[-7, -2.6].map((a) => <path key={a} d={face.round(s + a, SY0 + 12.4, s + a + 3.2, SY0 + 16, 0.6)} fill="#CFE8FB" {...edge(0.6)} />)}
          <path d={face.draw(`M${s + 2.4} ${SY0 + 12.4} V${SY0 + 16} H${s + 3.6} C${s + 5.4} ${SY0 + 15.6} ${s + 6.8} ${SY0 + 14} ${s + 7.4} ${SY0 + 12.4} Z`)} fill="#CFE8FB" {...edge(0.6)} />
          {[-5.6, 5.6].map((a) => <path key={a} d={face.disc(s + a, SY0 + 7, 1.7, 1.7, 32)} fill="#4A5363" {...edge(0.7)} />)}
        </>
      ); })()}
      <path d={face.draw(`M${SX0} ${SY1} H${SX0 + 9} L${SX0} ${SY1 - 17} Z`)} fill={PAPER} opacity="0.3" />
    </>
  );
};
const [TX0, TX1, TY0, TY1] = [-46, -14.4, 38, 61];
const TRAY = face.round(TX0, TY0, TX1, TY1, 2);
const Machine = ({ t }: { t: number }) => (
  <>
    <Solid outer={4.4} inner={1.3} sides={[{ d: plinth.right, fill: "#7B8596" }, { d: plinth.front, fill: "#A9B4C4" }]} />
    <Solid outer={5} inner={1.6} sides={[{ d: body.right, fill: "#1E8F55" }, { d: body.front, fill: GREEN }]} />
    {/* side: vents and the seam of its door */}
    <path d={side.round(BACK + 4, 22, FRONT - 4, 128, 1.5)} {...line(0.9, "#12663A")} />
    {range(6).map((i) => <path key={i} d={side.line([[-7, 104 + i * 3.6], [7, 104 + i * 3.6]])} {...line(1.2, "#12663A")} />)}
    {/* front: light edge, panel, column with keys */}
    <path d={face.line([[LEFT + 2.4, 19], [LEFT + 2.4, 130.4], [RIGHT - 3, 130.4]])} {...line(1.2, "#A8F0C6")} />
    <path d={face.round(-62, 84, -10.6, 126.4, 2.4)} fill="#E8EDF4" {...edge(1.4)} />
    <path d={face.round(SX0 - 1.4, SY0 - 1.4, SX1 + 1.4, SY1 + 1.4, 2)} fill={INK} />
    <Own.clipPath id="screen"><path d={SCREEN} /></Own.clipPath>
    <Own.g clipPath="url(#screen)"><Page t={t} /></Own.g>
    <path d={face.round(-23.4, 116.6, -13.4, 122.6, 1)} fill="#4A5363" {...edge(0.9)} />
    <path d={face.line([[-21.4, 119.4], [-15.4, 119.4]])} {...line(1.1)} />
    <path d={face.disc(-14.6, 114, 0.9, 0.9, 32)} fill={YELLOW} {...edge(0.5)} />
    {range(12).map((i) => { const [x, y] = [-22.8 + (i % 3) * 3.6, 108.8 - Math.floor(i / 3) * 3.5]; return <path key={i} d={face.round(x, y, x + 2.8, y + 2.6, 0.5)} fill={i === 9 ? RED : i === 11 ? GREEN_D : PAPER} {...edge(0.6)} />; })}
    <path d={face.round(-22.6, 88.6, -13.6, 94.4, 1)} fill="#C3CBD7" {...edge(0.9)} />
    <path d={face.line([[-18.1, 90], [-18.1, 93]])} {...line(1.2)} />
    {/* below: bank notes, a small sign with a ticket, the lock */}
    <path d={face.round(-61.6, 66, -46.6, 77, 1.6)} fill="#4A5363" {...edge(1.2)} />
    <path d={face.line([[-59, 71.4], [-49.2, 71.4]])} {...line(1.8)} />
    <path d={face.line([[-58.6, 74.4], [-49.6, 74.4]])} {...line(0.9, "#7BE3A6")} />
    <path d={face.round(-34, 66.6, -19, 77, 1.2)} fill={BLUE} {...edge(1.1)} />
    <path d={face.round(-31.4, 69.4, -26, 74.4, 0.5)} fill={PAPER} {...edge(0.6)} />
    <path d={face.line([[-22.8, 74.8], [-22.8, 69.4]])} {...line(1.2, PAPER)} /><path d={face.line([[-24.6, 71.2], [-22.8, 69.2], [-21, 71.2]])} {...line(1.2, PAPER)} />
    <path d={face.disc(-54, 52, 2.6, 2.6, 36)} fill="#C3CBD7" {...edge(1)} /><path d={face.line([[-54, 50.8], [-54, 53.2]])} {...line(1)} />
    <path d={face.line([[-61, 28], [-13, 28]])} {...line(1, GREEN_D)} />
    {/* sign on top */}
    <Solid outer={4.6} inner={1.4} sides={[{ d: sign.right, fill: "#10306E" }, { d: sign.top, fill: "#5C98F5" }, { d: sign.front, fill: BLUE_D }]} />
    <g transform={words(-38, 138, FRONT + 4)}><Words size={11} fill={PAPER} spacing={0.8}>Fahrkarten</Words></g>
  </>
);
/** The opening where the ticket falls down, with depth to its left and above. */
const Tray = ({ children }: { children: React.ReactNode }) => {
  const deep = upright(2);
  return (
    <>
      <path d={face.round(TX0 - 2.6, TY0 - 2.6, TX1 + 2.6, TY1 + 2.6, 4.6)} fill="#C3CBD7" {...edge(1.1)} />
      <Own.clipPath id="tray"><path d={TRAY} /></Own.clipPath>
      <Own.g clipPath="url(#tray)">
        <path d={TRAY} fill="#39424F" />
        <path d={deep.rect(TX0, TY0 + 1, TX1, TY1 + 10)} fill="#566173" />
        <path d={cam.path([[TX0, TY0 + 1, 2], [TX1, TY0 + 1, 2], [TX1, TY0, FRONT], [TX0, TY0, FRONT]])} fill="#8D97A7" />
        {children}
      </Own.g>
      <path d={TRAY} {...line(1)} />
    </>
  );
};
/** The clear flap hangs at the upper edge of the opening and swings out over the ticket. */
const Flap = ({ t }: { t: number }) => {
  const angle = (flapAt(t) * PI) / 180;
  const flap = (x: number, down: number): Vec3 => [x, TY1 - 1 - cos(angle) * down, FRONT + 0.2 + sin(angle) * down];
  const lid = cam.path(roundedPoints(TX0 + 2.2, 0.8, TX1 - 2.2, 19.6, 0.6).map(([x, down]) => flap(x, down)));
  return (
    <>
      <path d={lid} fill="#BFE0FF" opacity="0.32" /><path d={lid} {...line(0.7)} />
      <path d={cam.path([flap(-34, 16.4), flap(-26.4, 16.4)], true)} {...line(1.7)} />
    </>
  );
};

/* ---------------------------------------------------------------- the validator */
const [VX0, VX1, VY0, VY1, VZ0, VZ1] = [29, 61, 56, 106, 22, 36];
const box = roundedPoints(VX0, VY0, VX1, VY1, 4);
const BOX = cam.silhouette([VZ0, VZ1].flatMap((z) => box.map(([x, y]): Vec3 => [x, y, z])));
const front = upright(VZ1);
const [MX, MOUTH] = [45, 63];
const Validator = ({ t }: { t: number }) => {
  const post = cam.box([42, 0, 21], [48, 58, 33]);
  const lamp = lampAt(t);
  return (
    <>
      <path d={ground.disc(48, 30, 15.5, 10, 40)} fill={INK} opacity="0.16" />
      <path d={ground.disc(45, 27, 12.5, 9, 44)} fill="#A9B4C4" {...edge(1.8)} />
      <Solid outer={3.2} inner={1} sides={[{ d: post.right, fill: "#6C7686" }, { d: post.front, fill: "#A9B4C4" }]} />
      <path d={BOX} fill={INK} {...edge(4.4)} /><path d={BOX} fill="#174BB0" />
      <path d={front.line(box, false)} fill={BLUE} {...edge(1.3)} />
      <path d={front.line([[VX0 + 2.2, VY0 + 8], ...range(9).map((i): Spot => { const a = PI - (i / 8) * (PI / 2); return [VX0 + 4 + cos(a) * 1.8, VY1 - 4 + sin(a) * 1.8]; }), [VX1 - 8, VY1 - 2.2]])} {...line(1.1, "#8FBBFF")} />
      <path d={front.round(VX0 + 4.6, 84, VX1 - 4.6, 101, 1.6)} fill={PAPER} {...edge(1)} />
      <g transform={words(MX, 94.2, VZ1)}><Words size={4.5} spacing={0.1}>Bitte hier</Words></g>
      <g transform={words(MX, 87.8, VZ1)}><Words size={4.5} spacing={0.1}>entwerten</Words></g>
      <path d={front.disc(MX, 79, 2.6, 2.6, 36)} fill={tint("#FF6A55", "#5BF09A", lamp)} {...edge(1.1)} />
      {/* the mouth: a grey frame, its slot is open at the bottom */}
      <path d={front.round(MX - 12.4, MOUTH - 3.4, MX + 12.4, MOUTH + 10.6, 1.8)} fill="#C3CBD7" {...edge(1.2)} />
      <path d={front.draw(`M${MX - 10} ${MOUTH - 0.4} V${MOUTH + 5} C${MX - 10} ${MOUTH + 7.6} ${MX - 9} ${MOUTH + 8} ${MX - 8} ${MOUTH + 8} H${MX + 8} C${MX + 9} ${MOUTH + 8} ${MX + 10} ${MOUTH + 7.6} ${MX + 10} ${MOUTH + 5} V${MOUTH - 0.4} Z`)} fill="#2B313C" {...edge(0.9)} />
    </>
  );
};
/** Upper lip of the mouth: it stands before the ticket that is pushed in. */
const Lip = ({ t }: { t: number }) => {
  const low = MOUTH + 3.4 - 0.9 * pressAt(t);
  return <path d={upright(VZ1 + 3).round(MX - 9.9, low, MX + 11.3, MOUTH + 9.2, 1.6)} fill="#E1E7EF" {...edge(1.3)} />;
};

/* ---------------------------------------------------------------- the ticket: x to its right, y up, middle at 0/0 */
const [HW, HH] = [9, 14];
const Ticket = ({ t }: { t: number }) => {
  const [place, angle] = [ticketAt(t), (turnAt(t) * PI) / 180];
  const card = cam.sheet(place, [cos(angle), sin(angle), 0], [-sin(angle), cos(angle), 0]);
  const upside = cam.sheet(card.to(0, 0), [cos(angle), sin(angle), 0], [sin(angle), -cos(angle), 0]);
  const text = (y: number, size: number, fill: string, say: string, spacing = 0.1) => <g transform={upside.lay(0, -y)}><Words size={size} fill={fill} spacing={spacing}>{say}</Words></g>;
  return (
    <>
      <path d={card.round(-HW, -HH, HW, HH, 1)} fill="#FFF1C4" {...edge(2.4)} />
      <path d={card.rect(-HW + 1.1, -HH + 1.1, HW - 1.1, -HH + 3.6)} fill={GREEN} />
      {text(-1.2, 3.2, INK, "Einzelfahrt", 0)}
      <path d={card.line([[-4.8, -5.2], [4.8, -5.2]])} {...line(0.9, BLUE_D)} />
      {[-4.8, 4.8].map((x) => <path key={x} d={card.disc(x, -5.2, 1.2, 1.2, 32)} fill={PAPER} {...edge(0.7)} />)}
      <path d={card.line([[-6.6, -8.6], [3.4, -8.6]])} {...line(0.7, "#A98C3C")} />
      {isStamped(t) ? (
        <>
          <path d={card.rect(-6.9, 5, 6.9, 11.8)} {...line(0.8, "#5B3FA8")} />
          {text(7.7, 2.75, "#5B3FA8", "ENTWERTET", 0)}
          {range(7).map((i) => <path key={i} d={card.line([[-5 + i * 1.65, 5.9], [-5 + i * 1.65, 6.6]])} {...line(0.6, "#5B3FA8")} />)}
        </>
      ) : (
        <>
          <path d={card.round(-7, 4.4, 7, 12.4, 0.8)} {...line(0.6, "#C9A94F")} strokeDasharray="1.4 1.2" />
          <path d={card.draw("M0 6 V10.6 M-1.8 8.8 L0 10.8 L1.8 8.8")} {...line(0.8, "#C9A94F")} />
        </>
      )}
    </>
  );
};

/* ---------------------------------------------------------------- all together */
export const TicketmachineObject: Draw = ({ t }) => {
  const [isTicket, isIn, isUnder, isMouth] = [isShown(t), isInside(t), isUnderFlap(t), isInMouth(t)];
  return (
    <g opacity={ease(t, 0, 4)}>
      <Platform />
      <path d={ground.draw("M-64 14 H-6 L6 -8 H-52 Z")} fill={INK} opacity="0.16" />
      <Plan t={t} />
      <Machine t={t} />
      <Tray>{isTicket && isIn && <Ticket t={t} />}</Tray>
      {isUnder && <Ticket t={t} />}
      <Flap t={t} />
      <Validator t={t} />
      {isMouth && <Ticket t={t} />}
      <Lip t={t} />
      {isTicket && !isIn && !isUnder && !isMouth && <Ticket t={t} />}
    </g>
  );
};
