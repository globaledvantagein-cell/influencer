import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * A foreign plug meets a German wall socket. It rises from the floor, touches the bottom of the round recess and finds no slots for its flat
 * blades, goes back; the adapter lifts off the floor, sinks into the recess until it is flush, the plug goes into the adapter, and only when
 * its blades have contact does the lamp grow bright. The cable follows in one bow.
 * Places are those of the front of a body, on the axis of its pins; z = 0 is the wall.
 */
export const SOCKET: [number, number] = [-36, 90];
export const FACE = 5; // front of the frame
export const BOX = 25; // depth of the adapter in front of the wall
export const BLADE = 16;
export const BODY = 32; // from the front of the plug to the cable
export const LAMP: Vec3 = [54, 0, 30];
export const CONTACT = 144;
export const GLOW = [147, 186] as const;

export const plugAt = along([-17, 11, 28], [[2, 26, [SOCKET[0], SOCKET[1], 34]], [28, 42, [SOCKET[0], SOCKET[1], 5]], [46, 60, [SOCKET[0], SOCKET[1], 38]], [54, 76, [31, 68, 44]], [104, 126, [SOCKET[0], SOCKET[1], FACE + BOX + BLADE + 6]], [128, 146, [SOCKET[0], SOCKET[1], FACE + BOX]]]);
/** Middle of the front of the adapter. */
export const adapterAt = along([-58, 20, 62], [[56, 82, [SOCKET[0], SOCKET[1], FACE + BOX + 41]], [84, 106, [SOCKET[0], SOCKET[1], FACE + BOX]]]);
export const light = (t: number) => soften(t, ...GLOW);

/* the cable: a stiff lamp cable. It leaves the plug straight, sinks to the floor in one soft bow and runs into the foot of the lamp. The bow is
   as deep as the length of the cable asks for, and it follows the plug a moment later. It never swings, and it lies still when the plug does. */
const THICK = 1.7;
const [SPOTS, LAG] = [40, 4];
/** Direction in which the cable leaves the foot of the lamp. */
export const OUTLET: Vec3 = [-0.86, 0, 0.5];
export const outletAt = (far: number): Vec3 => [LAMP[0] + OUTLET[0] * far, THICK + 0.8, LAMP[2] + OUTLET[2] * far];
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Rests on the floor without an edge where it touches it. */
const onFloor = (y: number) => THICK + 6 * Math.log(1 + Math.exp((y - THICK) / 6));
const bow = (ends: Vec3[], deep: number): Vec3[] => {
  const [root, out, knee, weight, plug] = ends;
  const pulled: Vec3 = [knee[0] - deep * 0.42, knee[1] - deep * 0.8, knee[2] + deep * 0.1];
  const all = [root, out, pulled, weight, plug];
  const [low, high] = [root[1] - onFloor(root[1]), plug[1] - onFloor(plug[1])]; // both ends stay exactly where they are
  return Array.from({ length: SPOTS + 1 }, (_, i) => {
    const p = i / SPOTS;
    const q = 1 - p;
    const share = [q ** 4, 4 * p * q ** 3, 6 * p * p * q * q, 4 * p ** 3 * q, p ** 4];
    const [x, y, z] = [0, 1, 2].map((k) => all.reduce((sum, spot, j) => sum + spot[k] * share[j], 0));
    return [x, onFloor(y) + low * q ** 6 + high * p ** 6, z];
  });
};
export const cableAt = (t: number): Vec3[] => {
  const tail = ([x, y, z]: Vec3): Vec3 => [x, y, z + BODY - 2.6];
  const [plug, late] = [tail(plugAt(t)), tail(plugAt(t - LAG))];
  const root = outletAt(18);
  const ends: Vec3[] = [root, outletAt(32), [root[0] * 0.45 + late[0] * 0.55, 4, 47], [late[0] * 0.5 + plug[0] * 0.5, late[1] - 24, plug[2] + 15], plug];
  const wanted = distance(root, plug) * 1.08 + 15;
  let [few, many] = [0, 120];
  for (let i = 0; i < 18; i++) {
    const middle = (few + many) / 2;
    const spots = bow(ends, middle);
    if (spots.slice(1).reduce((sum, spot, k) => sum + distance(spot, spots[k]), 0) < wanted) few = middle;
    else many = middle;
  }
  // stiff rubber: tight bends are drawn wider, while both ends keep their place and direction
  let spots = bow(ends, (few + many) / 2);
  for (let i = 0; i < 22; i++) spots = spots.map((spot, k): Vec3 => (k < 2 || k > SPOTS - 2 ? spot : [0, 1, 2].map((d) => spot[d] * 0.4 + (spots[k - 1][d] + spots[k + 1][d]) * 0.3) as Vec3));
  return spots;
};
