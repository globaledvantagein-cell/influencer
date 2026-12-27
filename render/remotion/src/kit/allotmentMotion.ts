import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/** A watering can goes over lettuces, beans and tomatoes; each bed grows after its water, the tomatoes turn red from below. Then wind and a butterfly. */
const { sin, max } = Math;
export const windAt = (t: number) => 0.6 * sin(t / 23) + 0.4 * sin(t / 37 + 1);

export const CAN_REST: Vec3 = [17, 0, 36];
const [SALAD, BEANS, TOMATO, HOME] = [30, 74, 122, 172];
/** place of the foot of the can; its rose is about 21 units to the left of it */
export const canAt = along(CAN_REST, [
  [8, 26, [4, 32, 26]], [16, 34, [-6, 30, 20]], [36, 58, [-22, 30, 20]],
  [62, BEANS, [30, 26, -4]], [BEANS + 10, BEANS + 28, [26, 26, -4]],
  [108, TOMATO, [64, 46, 12]], [TOMATO + 6, TOMATO + 34, [78, 46, 12]],
  [160, HOME + 6, [30, 30, 30]], [HOME, HOME + 24, CAN_REST],
]);
const pours: [number, number][] = [[SALAD, 58], [BEANS + 2, 104], [TOMATO + 2, 158]];
export const tiltAt = (t: number) => pours.reduce((sum, [a, b]) => sum + soften(t, a - 6, a + 6) * soften(t, b + 6, b - 6), 0);
export const waterAt = (t: number) => pours.reduce((sum, [a, b]) => sum + soften(t, a + 2, a + 10) * soften(t, b + 2, b - 6), 0);

export const saladAt = (t: number, i: number) => 0.22 + 0.78 * soften(t, 52 - i * 5, 128 - i * 5);
/** Share of the pole that the vine has climbed. */
export const vineAt = (t: number, i: number) => 0.1 + 0.88 * soften(t, 96 + i * 7, 214 + i * 7);
export const flowerAt = (t: number, i: number) => soften(t, 196 + i * 5, 224 + i * 5);
export const podAt = (t: number, i: number) => soften(t, 232 + i * 5, 280 + i * 5);
export const tomatoSize = (t: number, i: number) => 0.4 + 0.6 * soften(t, 146 + i * 4, 214 + i * 4);
/** 0 = green, 0.5 = orange, 1 = red. */
export const ripeAt = (t: number, i: number) => soften(t, 176 + i * 8, 240 + i * 8);
export const plantAt = (t: number) => 0.72 + 0.28 * soften(t, 136, 220);
export const butterflyIn = (t: number) => soften(t, 236, 300);
export const butterflyAt = (t: number): [number, number] => { const q = max(0, t - 236); return [16 * sin(q / 47) + 6 * sin(q / 21), 7 * sin(q / 33 + 1) + 2.4 * sin(q / 11)]; };
