import { roll, soft } from "./calm";

/**
 * A robot arm puts the missing cog wheel between two others, then all three turn. Ticks of the story; lengths in room units (x right, y away, z up).
 * The gripper always points straight down, so the way of the wrist is an angle, a distance from the foot and a height.
 */
const RAD = Math.PI / 180;
export const FOOT = { x: 0, y: 26 };
export const STORE = { x: -55, y: -18, z: 11.5 };
export const FREE = { x: 46, y: -25, z: 4 }; // place of the missing wheel
const TOOL = 28; // from the lower side of a held wheel up to the wrist
const HIGH = 70;
const [DOWN, GRIP, LIFT, TURN, LOWER, OPEN, RISE, PARK] = [[6, 24], [24, 31], [34, 54], [44, 82], [74, 100], [102, 109], [111, 130], [122, 156]];
export const RUN = 134; // the wheels start to turn
const pass = (t: number, [a, b]: number[]) => soft(t, a, b);

const polarOf = (q: { x: number; y: number }) => ({ angle: Math.atan2(q.y - FOOT.y, q.x - FOOT.x), reach: Math.hypot(q.x - FOOT.x, q.y - FOOT.y) });
const [FROM, TO] = [polarOf(STORE), polarOf(FREE)];
export const wristAt = (t: number) => {
  const turned = pass(t, TURN);
  const parked = pass(t, PARK);
  const alive = soft(t, PARK[1], PARK[1] + 40);
  const folded = soft(t, 44, 63) - soft(t, 63, 82);
  return {
    angle: FROM.angle + (TO.angle - FROM.angle) * turned + (-132 * RAD - TO.angle) * parked + alive * 0.05 * Math.sin((t - PARK[1]) / 34),
    reach: FROM.reach + (TO.reach - FROM.reach) * turned - 15 * folded + (56 - TO.reach) * parked,
    height: STORE.z + TOOL + (HIGH - STORE.z - TOOL) * (1 - pass(t, DOWN) + pass(t, LIFT) - pass(t, LOWER) + pass(t, RISE)) + (FREE.z - STORE.z) * (pass(t, LOWER) - pass(t, RISE)) + alive * 1.6 * Math.sin((t - PARK[1]) / 27),
  };
};
/** How far each jaw stands off the hub. */
export const jawAt = (t: number) => 2.6 * (1 - pass(t, GRIP) + pass(t, OPEN));
/** Place of the third wheel: in the store, in the gripper, on its shaft. */
export const wheelAt = (t: number) => {
  if (t <= LIFT[0]) return STORE;
  if (t >= LOWER[1]) return FREE;
  const { angle, reach, height } = wristAt(t);
  return { x: FOOT.x + Math.cos(angle) * reach, y: FOOT.y + Math.sin(angle) * reach, z: height - TOOL };
};

/* ---------------------------------------------------------------- the wheels: pitch circles touch, teeth stand in gaps */
export const MODULE = 3;
export const TEETH = { left: 10, middle: 8, right: 7 };
const [LEFT, RIGHT] = [160, 25]; // directions from the middle wheel, degrees
const beside = (degrees: number, teeth: number) => { const far = (MODULE * (teeth + TEETH.middle)) / 2; return { x: FREE.x + Math.cos(degrees * RAD) * far, y: FREE.y + Math.sin(degrees * RAD) * far }; };
export const AT_LEFT = beside(LEFT, TEETH.left);
export const AT_RIGHT = beside(RIGHT, TEETH.right);
/** Angle of a wheel whose gap receives the tooth of its neighbour; `towards` = direction from the neighbour to it. */
const meshed = (neighbour: number, teethNeighbour: number, teeth: number, towards: number) => towards + 180 + 180 / teeth - ((neighbour - towards) * teethNeighbour) / teeth;
export const turnsAt = (t: number) => {
  const left = roll(t, RUN, 40) * 1.25;
  const middle = meshed(left, TEETH.left, TEETH.middle, LEFT + 180);
  return { left, middle, right: meshed(middle, TEETH.middle, TEETH.right, RIGHT) };
};
/** Signal lamp: 0 = yellow (it is being set up), 1 = green (it runs). */
export const greenAt = (t: number) => soft(t, RUN - 10, RUN + 4);
