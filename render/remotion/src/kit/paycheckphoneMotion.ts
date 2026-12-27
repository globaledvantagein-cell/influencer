import { soft } from "./calm";

/** Phone with the banking app, ticks of the story: screen on, message comes from above, it becomes the top booking, the bar of the account grows, coins drop on their pile. */
export const onAt = (t: number) => soft(t, 14, 40);
export const messageAt = (t: number) => ({ come: soft(t, 52, 80), sink: soft(t, 112, 146) });
export const barAt = (t: number) => soft(t, 146, 196);
export const tickAt = (t: number) => soft(t, 218, 242);
/** The phone shivers softly when the message comes: degrees. */
export const buzzAt = (t: number) => { const now = t - 60; return now < 0 || now > 40 ? 0 : 0.5 * Math.sin(now / 2.4) * Math.sin((now / 40) * Math.PI); };
export const COINS = 4;
/** Coin `i` on its way to the pile: 0 above, 1 in its place. */
export const coinAt = (t: number, i: number) => Math.min(1, Math.max(0, (t - 150 - i * 15) / 30));
