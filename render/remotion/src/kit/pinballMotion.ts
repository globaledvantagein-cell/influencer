import { swell } from "./motion";
import { curveAt } from "./physics";

/**
 * One ball on a pinball table that plays itself, 420 frames, then the same again. The way of the ball was calculated
 * once (slope 6.5 degrees, a rolling ball gains 0.1586 per frame squared; walls keep 55 % of the speed, a bumper throws
 * it out with at least 3.6 per frame) and is stored here frame by frame, in tenths: x, y, x, y ...
 */
const WAY = [980,1499,980,1432,980,1367,980,1303,980,1241,980,1180,980,1122,980,1064,980,1009,980,955,980,903,980,852,980,803,980,756,980,710,980,666,980,623,980,583,980,543,980,506,980,470,971,438,959,408,947,381,933,356,919,332,903,312,887,293,872,275,855,260,839,246,823,234,807,223,791,214,776,206,760,200,744,196,728,193,712,192,696,192,680,194,664,197,648,203,632,209,617,218,601,227,585,239,569,252,553,266,538,283,522,300,506,320,490,340,475,363,459,387,444,413,441,378,439,343,437,310,435,278,434,248,432,220,430,193,428,168,434,169,441,175,448,183,455,192,462,203,469,216,476,230,483,245,490,262,497,281,504,302,511,323,518,347,525,372,532,398,539,427,546,456,553,488,560,520,567,555,574,591,586,599,604,567,579,566,540,574,512,592,511,606,520,602,549,596,571,557,591,520,550,496,530,466,551,423,572,380,594,340,615,301,637,263,658,227,680,193,698,168,705,182,712,196,718,212,725,230,732,250,738,271,745,293,752,317,759,343,765,370,772,399,786,422,830,416,874,412,919,410,961,410,958,430,956,453,953,476,950,502,948,529,945,557,943,587,940,619,938,652,935,687,933,723,930,761,928,800,925,841,923,884,920,928,918,973,915,1020,913,1069,910,1119,908,1171,905,1224,902,1279,900,1336,896,1367,887,1340,878,1315,870,1291,861,1269,853,1248,844,1229,836,1211,827,1196,819,1181,810,1168,802,1158,793,1148,784,1140,776,1134,768,1129,759,1126,751,1124,742,1125,734,1126,725,1130,717,1134,708,1141,700,1149,691,1158,683,1169,675,1182,666,1196,658,1212,649,1230,641,1249,633,1269,624,1291,616,1315,608,1340,599,1367,591,1396,583,1426,574,1457,566,1490,558,1525,549,1561,541,1599,533,1638,525,1679,516,1721,528,1719,574,1643,620,1568,665,1496,711,1425,756,1355,802,1287,847,1221,892,1156,937,1094,983,1032,978,973,954,915,929,858,904,804,879,750,854,699,830,649,805,601,798,568,839,574,881,581,923,590,964,601,990,613,967,627,945,643,922,660,899,678,876,698,854,720,831,743,808,768,786,795,763,822,740,852,718,883,695,916,672,950,650,986,627,1023,605,1062,582,1102,560,1144,538,1188,515,1233,493,1279,470,1327,448,1377,426,1428,403,1481,381,1535,371,1583,411,1601,451,1621,490,1642,530,1664,570,1688,609,1714,635,1711,624,1625,612,1541,601,1459,590,1379,579,1300,568,1222,556,1147,545,1073,534,1001,523,930,512,861,487,816,431,825,375,836,318,848,262,862,206,878,150,895,141,914,172,934,202,956,233,979,264,1004,295,1031,325,1059,356,1089,386,1120,417,1153,448,1187,478,1223,509,1260,539,1299,570,1340,600,1382,630,1426,661,1471,691,1518,721,1566,733,1604,697,1613,661,1624,625,1636,589,1650,553,1665,517,1682,481,1701,451,1708,450,1645,449,1584,448,1524,448,1466,447,1410,446,1356,445,1302,445,1251,444,1201,443,1153,442,1107,442,1062,441,1019,440,977,440,937,439,899,438,862,437,827,437,793,436,762,435,731,434,703,434,676,433,650,433,632,439,668,445,706,451,746,457,787,463,830,469,874,475,920,481,967,487,1016,492,1066,498,1118,504,1172,510,1227,516,1283,522,1341,528,1401,534,1462,540,1525,546,1589,552,1655,558,1722,563,1791,569,1861,575,1933,581,2006];
export const LOOP = 420;
const LAST = WAY.length / 2 - 1; // 347: the ball is in the outhole
export const R = 2.43;
export const BUMPERS: [number, number][] = [[42, 52], [70, 50], [56, 72]];
/** Frame and bumper of every hit. */
export const HITS: [number, number][] = [[55, 0], [85, 2], [86, 1], [89, 0], [90, 2], [90, 0], [92, 2], [94, 1], [96, 0], [116, 1], [210, 1], [262, 2], [322, 0]];
const FLIPS: [number, number][] = [[191, 0], [250, 1], [297, 0], [344, 0], [344, 1]]; // the last two come too late
const TIP = 152.43; // plunger tip at rest
const PULL = 10;
const FIRE = 417.1;
const soft = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * (3 - 2 * k); };

/**
 * Filmed in slow motion: the frame of the table for the time `t`. It begins with the plunger drawn back, follows the
 * ball through the arch and slows down between the bumpers, where the hits come close together.
 */
const START = 408;
const CLOCK = (() => { const out = [0]; for (let n = 0; out[n] < LOOP; n++) { const f = (out[n] + START) % LOOP; const storm = soft((f - 62) / 22) * (1 - soft((f - 98) / 24)); out.push(out[n] + 0.72 - 0.4 * storm); } return out; })();
const ROUND = CLOCK.length - 1;
export const frameAt = (t: number) => (curveAt((i) => CLOCK[i], CLOCK.length, Math.max(0, t) % ROUND) + START) % LOOP;

/** Plunger tip: a cam draws it back, it snaps forward with the ball and swings out once. */
export const plungerAt = (f: number) => {
  if (f >= FIRE) return TIP + PULL - Math.min(PULL, 1.2 * (f - FIRE) ** 2);
  if (f >= 398) return TIP + PULL * soft((f - 398) / 16);
  return TIP - (f < 18 ? 6.9 * f * Math.exp(-f / 1.1) : 0);
};
/** The way back under the apron: from the outhole to the launch lane. */
const BACK: [number, number][] = [[60, 200.6], [84, 200.6], [90.6, 194], [92.4, 162], [98, 147.6]];
const LENS = BACK.slice(1).map((p, i) => Math.hypot(p[0] - BACK[i][0], p[1] - BACK[i][1]));
const TOTAL = LENS.reduce((a, b) => a + b, 0);
const backAt = (k: number): [number, number] => { let d = k * TOTAL; for (let i = 0; i < LENS.length; i++) { if (d <= LENS[i] || i === LENS.length - 1) { const q = Math.min(1, d / LENS[i]); return [BACK[i][0] + (BACK[i + 1][0] - BACK[i][0]) * q, BACK[i][1] + (BACK[i + 1][1] - BACK[i][1]) * q]; } d -= LENS[i]; } return BACK[0]; };
export const BACK_WAY = BACK;

/** Between two stored places the ball runs on a curve, so slow motion shows no corners; at a hit it turns at once. */
const glide = (axis: number, i: number, k: number) => {
  const at = (n: number) => WAY[Math.min(LAST, Math.max(0, n)) * 2 + axis] / 10;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const slope = (p: number, q: number) => (Math.abs(p - q) > 1.4 ? q : (p + q) / 2); // a kink is a hit
  const [m0, m1] = [slope(b - a, c - b), slope(d - c, c - b)];
  return b + (c - b) * (3 * k * k - 2 * k ** 3) + m0 * (k ** 3 - 2 * k * k + k) + m1 * (k ** 3 - k * k);
};
/** Where the ball is; `hidden` = under the apron. */
export const ballAt = (f: number): { x: number; y: number; hidden: boolean } => {
  if (f <= LAST) { const i = Math.min(LAST - 1, Math.floor(f)); const k = f - i; return { x: glide(0, i, k), y: glide(1, i, k), hidden: false }; }
  if (f < 374) { const q = f - LAST; return { x: 58.1 + 1.9 * soft(q / 18), y: 200.6 - 1.4 * Math.sin(Math.PI * Math.min(1, q / 9)) ** 2, hidden: false }; }
  if (f < 396) { const [x, y] = backAt(soft((f - 374) / 22)); return { x, y, hidden: x < 94 }; }
  if (f < 402) return { x: 98, y: 147.6 + (plungerAt(f) - R - 147.6) * soft((f - 396) / 6), hidden: false };
  if (f < FIRE) return { x: 98, y: plungerAt(f) - R, hidden: false };
  return { x: 98, y: TIP + PULL - R - 1.2 * (f - FIRE) ** 2, hidden: false };
};
export const speedAt = (f: number) => { const a = ballAt(f); const b = ballAt(Math.max(0, f - 1)); return Math.hypot(a.x - b.x, a.y - b.y); };

/** A flipper: 0 = at rest, 1 = up. */
export const flipperAt = (side: number, f: number) => FLIPS.reduce((v, [at, s]) => { const q = f - at; return s !== side ? v : Math.max(v, soft((q + 3) / 5.4) * (1 - soft((q - 7) / 11))); }, 0);
/** The ring of a bumper comes down on the ball: its size seen from above. */
export const ringAt = (j: number, f: number) => HITS.reduce((v, [at, b]) => { const q = f - at; return b !== j ? v : Math.min(v, 1 - 0.14 * soft((q + 2) / 3) * (1 - soft((q - 1) / 6))); }, 1);
/** Lamp in the cap: swells up and goes down slowly; a new hit holds it, so nine hits are not nine flashes. */
export const lampAt = (j: number, f: number) => HITS.reduce((v, [at, b]) => { const q = f - at; return b !== j || q < 0 ? v : Math.max(v, soft(q / 8) * (1 - soft((q - 8) / 46))); }, 0);
/** The reels are heavy: one step in four frames, so the hits wait in a line. Value in hundreds, with the turn. */
const COUNTED = HITS.reduce<number[]>((list, [at]) => [...list, Math.max(at, (list[list.length - 1] ?? -9) + 4)], []);
export const scoreAt = (f: number) => {
  const steps = COUNTED.reduce((v, at) => { const q = f - at; return v + soft(q / 4); }, 0);
  const back = (from: number, start: number, len: number) => from + (10 - from) * soft((f - start) / len); // they only turn one way
  const hundreds = f >= 376 ? back(3, 376, 18) % 10 : steps % 10;
  const thousands = f >= 360 ? back(1, 360, 20) % 10 : Math.max(0, Math.min(1, steps - 9));
  return { hundreds, thousands };
};
/** The table leans a little under the hits: one soft push, no shaking. */
export const shakeAt = (f: number) => 0.3 * swell((f - 82) / 30) + FLIPS.reduce((v, [at]) => v + 0.12 * swell((f - at + 3) / 20), 0);
/** Round lamps in the field: lit from the moment the ball rolls over them. */
export const INSERTS: [number, number][] = [[30, 100], [43, 112], [56, 117], [69, 112], [82, 100], [56, 30], [24, 60], [88, 62], [50, 150], [62, 150]];
export const LIT_FROM = INSERTS.map(([x, y]) => { for (let f = 20; f <= LAST; f++) { const b = ballAt(f); if (Math.hypot(b.x - x, b.y - y) < 6) return f; } return 999; });
/** A point the magnifier looks at: the ball, a little calmer than the ball itself. */
export const lookAt = (f: number) => { let [x, y, n] = [0, 0, 0]; for (let k = -5; k <= 5; k++) { const b = ballAt((f + k + LOOP) % LOOP); x += b.x; y += b.y; n++; } return { x: x / n, y: y / n }; };
