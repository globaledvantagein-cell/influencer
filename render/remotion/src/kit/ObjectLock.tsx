import { blend, soft } from "./calm";
import { PlateBase, frontWall, rect, sideWall, tonesOf } from "./cityParts";
import { BEGIN, BLADE, LOOP, NOSE, OPEN, boltAt, depthAt, doorAt, plugAt, profile } from "./lockMotion";
import { type Draw, INK, PAPER, PAPER_D, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView, cutTo, ring } from "./paperShapes";
import { Block, Line, Plate } from "./SolidParts";
import { type Space, curveDots, growUp } from "./solidShapes";

/**
 * A door is unlocked: a piece of a blue front door in its white frame, cut open like the models in a locksmith's window.
 * The key goes into the cylinder and turns, the nose behind it goes round and draws the bolt out of the frame, the lever
 * goes down, and warm light falls through the gap. Handle 72 mm above the cylinder and nearer to the edge than the hinge,
 * as in German front doors. All movements come from lockMotion.ts.
 */
const [DOOR, DOOR_D, DOOR_L] = ["#4E86C6", "#315C93", "#8DB9EA"];
const [STEEL, STEEL_D, STEEL_L] = ["#CBD3DF", "#8E99AB", "#EEF2F8"];
const [BRASS, BRASS_D, BRASS_L] = ["#E6BE5E", "#B07F27", "#FBE9B4"];
const [WOOD, WOOD_D, WOOD_L] = ["#C98B52", "#8A5A30", "#E8B47E"];
const DEG = Math.PI / 180;
const at = createView({ tilt: 13, far: 720, at: [106, 172], turn: -31, zoom: 1.24 });

const [LEFT, EDGE, THICK, HIGH] = [-82, 18, 17, 116]; // the leaf: hinge side, lock side, thickness, height of the piece
const [POST0, POST1] = [23, 54];
const [HOLE0, HOLE1, HOLE_Z0, HOLE_Z1] = [-66, 14, 14, 104]; // window cut into the leaf
const [CX, CZ, LEVER_Z] = [-18, 40, 87]; // axis of the cylinder, height of the lever
const [BOLT0, BOLT1] = [CZ + NOSE - 3, CZ + NOSE + 9];
const MM = 1.25; // the key is drawn a little large

/** Cylinder: a round head with a leg below it. */
const pear = (grow = 0): Dot[] => { const r = 10.4 + grow; const w = 5.6 + grow; const a0 = Math.asin(w / r); return [...Array.from({ length: 29 }, (_, i): Dot => { const a = -Math.PI + a0 + (i / 28) * (2 * Math.PI - 2 * a0); return [Math.sin(a) * r, Math.cos(a) * r]; }), ...Array.from({ length: 9 }, (_, i): Dot => { const a = (i / 8) * Math.PI; return [Math.cos(a) * w, -19 - grow * 0.4 - Math.sin(a) * w * 0.8]; })]; };
/** The key lying in a plane: u = millimetres out of the lock from the shoulder (negative = blade), v across. */
const KEY: Dot[] = (() => {
  const teeth = Array.from({ length: 53 }, (_, i): Dot => { const s = (i / 52) * BLADE; return [-s * MM, (4 - profile(s)) * MM]; });
  const bow = Array.from({ length: 25 }, (_, i): Dot => { const a = (-152 + (i / 24) * 304) * DEG; return [16.6 + Math.cos(a) * 12.4, Math.sin(a) * 12]; });
  return [[-BLADE * MM, 4 * MM], [0, 4 * MM], [0, 6.6], [4.4, 6.6], ...bow.reverse(), [4.4, -6.6], [0, -6.6], ...teeth];
})();

const Screw = ({ spot, turn }: { spot: Dot; turn: number }) => <><Line dots={ring(...spot, 2, 16)} fill={STEEL} stroke={INK} width={1.1} /><Line dots={[[spot[0] - Math.cos(turn) * 1.3, spot[1] - Math.sin(turn) * 1.3], [spot[0] + Math.cos(turn) * 1.3, spot[1] + Math.sin(turn) * 1.3]]} isOpen stroke={INK} width={0.9} /></>;

/** An opening cut into a front at y = 0 of `on`, `deep` into it: its back, its right wall and its floor are seen. */
const Cut = ({ on, box: [x0, z0, x1, z1], deep, back, wall, floor }: { on: Space; box: [number, number, number, number]; deep: number; back: string; wall: string; floor: string }) => (
  <>
    <Line dots={rect(frontWall(on, 0), x0, z0, x1, z1)} fill={back} stroke={INK} width={2.6} />
    <Line dots={[on(x1, 0, z1), on(x1, deep, z1), on(x1, deep, z0), on(x1, 0, z0)]} fill={wall} stroke={INK} width={1} />
    <Line dots={[on(x0, 0, z0), on(x0 + deep * 0.62, deep, z0), on(x1, deep, z0), on(x1, 0, z0)]} fill={floor} stroke={INK} width={1} />
    <Line dots={rect(frontWall(on, 0), x0, z0, x1, z1)} stroke={INK} width={2.2} />
  </>
);

export const LockObject: Draw = ({ t: time }) => {
  const s = (Math.max(0, time) + BEGIN) % LOOP;
  const up = soft(time, 0, 18);
  const angle = plugAt(s) * DEG;
  const [pull, open] = [-28.7 * boltAt(s), doorAt(s)];
  const press = soft(s, OPEN - 16, OPEN + 6) - soft(s, OPEN + 22, OPEN + 46); // lever down while the door gives way
  const swing = -11 * open * DEG;
  /** The leaf turns round its hinge at the left, away from us. */
  const leaf: Space = (x, y, z) => { const [u, v] = [x - LEFT, y]; return at(LEFT + u * Math.cos(swing) + v * Math.sin(swing), v * Math.cos(swing) - u * Math.sin(swing), z); };
  const front = frontWall(leaf, 0);
  const inner = frontWall(leaf, 5); // the plane of the lock case
  const end = sideWall(leaf, LEFT);
  const post = frontWall(at, -5);
  const jamb = sideWall(at, POST0);
  const face = 8; // how far the cylinder stands in front of the case
  const head: Space = (u, v, y = 0) => leaf(CX + u, y, CZ + v);
  const out = (BLADE - depthAt(s)) * MM;
  const key: Space = (u, v, w = 0) => leaf(CX - v * Math.sin(angle) + w * Math.cos(angle), 5 - face - 1.6 - u - out, CZ - v * Math.cos(angle) - w * Math.sin(angle));
  const shown = cutTo(KEY, [[-out, -40], [80, -40], [80, 40], [-out, 40]]);
  const arm = press * 27 * DEG;
  const lever = (u: number, v: number, y: number): Dot => leaf(CX - u * Math.cos(arm) + v * Math.sin(arm), y, LEVER_Z - u * Math.sin(arm) - v * Math.cos(arm));
  const latch = press * -9;
  const glow = blend(open, "#4A3426", YELLOW_L);
  const white = tonesOf("#F7F8FB", "#C9D1DE", "#FFFFFF");
  const steel = tonesOf(STEEL, STEEL_D, STEEL_L);
  const foot = at(0, 0, 0)[1];
  return (
    <>
      <PlateBase on={at} box={[-88, -26, 62, 30]} top="#D9DEE8" front="#9AA5B8" right="#7C8799" high={5}>
        <Line dots={[at(-86, -13), at(60, -13)]} isOpen stroke="#B4BECD" width={1.1} />{[-58, -22, 14, 46].map((x) => <Line key={x} dots={[at(x, -26), at(x, -13)]} isOpen stroke="#B4BECD" width={1.1} />)}
        {/* light that falls through the gap onto the floor */}
        {open > 0.01 && <Line dots={[at(EDGE - 1, 4), at(POST0, 4), at(POST0 - 1 + 6 * open, 4 - 28 * open), at(EDGE - 4 - 24 * open, 4 - 28 * open)]} fill={YELLOW_L} opacity={0.85 * open} />}
      </PlateBase>
      <Line dots={[at(LEFT, -4), at(POST1, -10), at(POST1 + 2, 0), at(LEFT, 2)]} fill={INK} opacity={0.17} />
      <g {...growUp(up, foot)}>
        {/* what is behind the gap */}
        <Line dots={[at(EDGE - 14, 24, 0), at(POST0 + 2, 24, 0), at(POST0 + 2, 24, HIGH - 8), at(EDGE - 14, 24, HIGH - 8)]} fill={glow} stroke={INK} width={3} />
        {/* frame: post with rebate, its inner side with the strike plate, a window cut into its front */}
        <Block on={at} at={[POST0, -5, 0]} size={[POST1 - POST0, 29, HIGH]} tones={{ ...white, left: blend(open, "#C9D1DE", "#FFF1BF") }} line={4.6} inner={1.6} />
        <Line dots={[jamb(3, 0), jamb(3, HIGH)]} isOpen stroke="#9AA5B8" width={1.4} /><Line dots={[jamb(-1, 50), jamb(15, 50), jamb(15, 100), jamb(-1, 100)]} fill={STEEL} stroke={INK} width={1.6} /><Line dots={[jamb(2, BOLT0 - 2), jamb(12, BOLT0 - 2), jamb(12, BOLT1 + 2), jamb(2, BOLT1 + 2)]} fill={INK} /><Line dots={[jamb(2, LEVER_Z - 7), jamb(12, LEVER_Z - 7), jamb(12, LEVER_Z + 7), jamb(2, LEVER_Z + 7)]} fill={INK} />
        {[POST0 + 13, POST1 - 4].map((x) => <Line key={x} dots={[post(x, 1), post(x, HIGH - 1)]} isOpen stroke="#C9D1DE" width={1.4} />)}
        <Cut on={(x, y, z) => at(x, y - 5, z)} box={[POST0 + 0.6, BOLT0 - 7, POST0 + 24, LEVER_Z + 12]} deep={9} back="#4B5568" wall={WOOD} floor={WOOD_L} />
        <Line dots={[[POST0 + 24, BOLT1 + 8], [POST0 + 6, BOLT1 + 8], [POST0 + 6, BOLT1 + 13], [POST0 + 24, BOLT1 + 13]].map(([x, z]) => at(x, -2, z))} fill={WOOD} stroke={INK} width={1} />

        {/* the leaf with the grain of its cut end */}
        <Block on={leaf} at={[LEFT, 0, 0]} size={[EDGE - LEFT, THICK, HIGH]} tones={{ ...tonesOf(DOOR, DOOR_D, WOOD_L), left: WOOD }} line={4.8} inner={1.6} />
        <Line dots={[end(0.4, 0.4), end(2.6, 0.4), end(2.6, HIGH - 0.4), end(0.4, HIGH - 0.4)]} fill={DOOR_D} /><Line dots={[end(THICK - 2.6, 0.4), end(THICK - 0.4, 0.4), end(THICK - 0.4, HIGH - 0.4), end(THICK - 2.6, HIGH - 0.4)]} fill={DOOR_D} />
        {[5.4, 8.6, 11.8].map((y, i) => <Line key={y} dots={curveDots([0, 22, 46, 70, 94, HIGH - 1].map((z, k) => end(y + Math.sin(k * 1.9 + i) * 0.7, z + 0.6)), 6)} isOpen stroke={WOOD_D} width={1} />)}
        {/* milled panel line round the window */}
        <Line dots={rect(front, LEFT + 8, 7, EDGE - 1.6, HIGH - 6)} stroke={DOOR_D} width={2} /><Line dots={[front(LEFT + 9, 8), front(LEFT + 9, HIGH - 7), front(EDGE - 2.6, HIGH - 7)]} isOpen stroke={DOOR_L} width={1.4} />
        <Cut on={leaf} box={[HOLE0, HOLE_Z0, HOLE1, HOLE_Z1]} deep={6} back="#7C8799" wall={WOOD} floor={WOOD_L} />
        {/* case of the lock */}
        <Line dots={rect(inner, HOLE0 + 5, HOLE_Z0 + 5, HOLE1, HOLE_Z1 - 4)} fill={STEEL} stroke={INK} width={2} /><Line dots={rect(inner, HOLE0 + 8, HOLE_Z0 + 8, HOLE1 - 2, HOLE_Z1 - 7)} stroke={STEEL_D} width={1.2} />
        <Line dots={[inner(HOLE0 + 7, HOLE_Z0 + 24), inner(HOLE0 + 7, HOLE_Z1 - 6), inner(HOLE0 + 30, HOLE_Z1 - 6)]} isOpen stroke={STEEL_L} width={1.8} />
        {[[HOLE0 + 10, HOLE_Z0 + 10], [HOLE0 + 10, HOLE_Z1 - 9], [HOLE1 - 5, HOLE_Z0 + 10]].map(([x, z], i) => <Screw key={i} spot={inner(x, z)} turn={i * 1.1 + 0.4} />)}
        {/* spring of the bolt */}
        <Line dots={Array.from({ length: 15 }, (_, i) => { const from = HOLE0 + 11; const to = CX + 3 + pull; return inner(from + ((to - from) * i) / 14, BOLT0 + 6 + (i % 2 ? 2.8 : -2.8)); })} isOpen stroke={INK} width={2.8} /><Line dots={Array.from({ length: 15 }, (_, i) => { const from = HOLE0 + 11; const to = CX + 3 + pull; return inner(from + ((to - from) * i) / 14, BOLT0 + 6 + (i % 2 ? 2.8 : -2.8)); })} isOpen stroke={YELLOW} width={1.2} />
        {/* nose of the cylinder, behind the bolt's teeth */}
        <Line dots={[[-7, 0], [-4.4, NOSE - 2], [-2, NOSE + 0.6], [2, NOSE + 0.6], [4.4, NOSE - 2], [7, 0]].map(([u, v]) => leaf(CX - v * Math.sin(angle) + u * Math.cos(angle), 4, CZ - v * Math.cos(angle) - u * Math.sin(angle)))} fill={BRASS_D} stroke={INK} width={2.4} />
        {/* bolt with the notch into which the nose reaches */}
        {(() => {
          const b = (u: number, z: number, y = 2): Dot => leaf(CX + u + pull, y, z);
          const tip = POST0 + 21 - CX;
          return (
            <>
              <Line dots={[b(3, BOLT1), b(6.4, BOLT1, 7), b(tip, BOLT1, 7), b(tip, BOLT1)]} fill={STEEL_L} stroke={INK} width={2} />
              <Line dots={[b(3, BOLT1), b(tip, BOLT1), b(tip, BOLT0), b(30, BOLT0), b(30, BOLT0 - 1), b(19.6, BOLT0 - 1), b(19.6, BOLT0 + 4.6), b(9.2, BOLT0 + 4.6), b(9.2, BOLT0 - 1), b(3, BOLT0 - 1)]} fill={STEEL} stroke={INK} width={2.8} />
              <Line dots={[b(5, BOLT1 - 2.2), b(tip - 3, BOLT1 - 2.2)]} isOpen stroke={PAPER} width={2} /><Line dots={[b(31, BOLT0 + 2), b(tip - 2, BOLT0 + 2)]} isOpen stroke={STEEL_D} width={1.6} />
            </>
          );
        })()}
        {/* latch with its slanted tip */}
        {(() => { const l = (x: number, z: number, y = 2): Dot => leaf(x + latch, y, z); return <><Line dots={[l(-10, LEVER_Z + 6), l(POST0 + 6, LEVER_Z + 6), l(POST0 + 13, LEVER_Z + 1), l(POST0 + 13, LEVER_Z - 6), l(-10, LEVER_Z - 6)]} fill={STEEL} stroke={INK} width={2.6} /><Line dots={[l(-8, LEVER_Z + 3.6), l(POST0 + 4, LEVER_Z + 3.6)]} isOpen stroke={PAPER} width={1.8} /><Line dots={[l(POST0 + 5, LEVER_Z + 5.4), l(POST0 + 5, LEVER_Z - 5.4)]} isOpen stroke={STEEL_D} width={1.4} /></>; })()}
        {/* face plate on the edge of the leaf, strike plate on the post */}
        <Block on={leaf} at={[EDGE - 4, -0.4, HOLE_Z0 - 4]} size={[4, 2, HOLE_Z1 - HOLE_Z0 + 8]} tones={steel} line={2.4} inner={0.8} />
        <Block on={at} at={[POST0 - 0.6, -5.4, BOLT0 - 11]} size={[3, 2, 50]} tones={steel} line={2.2} inner={0.8} />
        {/* cylinder: brass, its plug with the keyway */}
        <Plate on={head} dots={pear()} back={5} front={5 - face} fill={BRASS} dark={BRASS_D} line={3.2}>
          <Line dots={[-128, -100, -70, -40].map((a) => head(Math.sin(a * DEG) * 9, Math.cos(a * DEG) * 9, 5 - face))} isOpen stroke={BRASS_L} width={1.6} />
          <Line dots={[head(-3.2, -11, 5 - face), head(-3.2, -20, 5 - face)]} isOpen stroke={BRASS_L} width={1.6} />
        </Plate>
        <Line dots={ring(0, 0, 7.6, 28).map(([u, v]) => head(u, v, 5 - face - 0.6))} fill={BRASS_L} stroke={INK} width={1.8} />
        <Line dots={[[-1.4, -5.6], [1.4, -5.6], [1.4, 5.6], [-1.4, 5.6]].map(([u, v]) => head(u * Math.cos(angle) + v * Math.sin(angle), v * Math.cos(angle) - u * Math.sin(angle), 5 - face - 0.8))} fill={INK} stroke={INK} width={1} />
        {/* lever: rose, neck, handle that bends to the left */}
        <Line dots={ring(0, 0, 10, 32).map(([u, v]) => leaf(CX + u, 2, LEVER_Z + v))} fill={STEEL_D} stroke={INK} width={2.6} /><Line dots={ring(0, 0, 8.4, 32).map(([u, v]) => leaf(CX + u, 0, LEVER_Z + v))} fill={STEEL_L} stroke={INK} width={1.4} />
        {(() => {
          const way = curveDots([lever(0, 0, -1), lever(0, 0, -9), lever(3.4, 0, -14), lever(12, 0, -15.4), lever(30, 0, -15), lever(40, -0.6, -13)], 8);
          return <><Line dots={way} isOpen stroke={INK} width={13.6} /><Line dots={way} isOpen stroke={STEEL_D} width={9} /><g transform="translate(-0.4 -1)"><Line dots={way} isOpen stroke={STEEL} width={6.4} /></g><g transform="translate(-0.6 -2.2)"><Line dots={way.slice(18)} isOpen stroke={PAPER} width={1.8} /></g></>;
        })()}
        {/* the key, as far as it still looks out of the lock */}
        <Plate on={key} dots={shown} back={-1.3} front={1.3} fill={STEEL} dark={STEEL_D} line={3.4} slices={4} />
        <Line dots={ring(20.4, 0, 3.6, 24).map(([u, v]) => key(u, v, 1.3))} fill={blend(0.4, STEEL_D, INK)} stroke={INK} width={1.6} />
        <Line dots={Array.from({ length: 9 }, (_, i): Dot => { const a = (100 + i * 14) * DEG; return key(16.6 + Math.cos(a) * 9, Math.sin(a) * -8.6, 1.4); })} isOpen stroke={PAPER} width={1.8} />
        {out > 6 && <Line dots={[key(-1, 1.4, 1.4), key(-out + 1, 1.4, 1.4)]} isOpen stroke={PAPER_D} width={1.4} />}
      </g>
    </>
  );
};
