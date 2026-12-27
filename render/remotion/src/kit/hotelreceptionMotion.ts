import { loop, soft } from "./calm";

/** Hotel desk, ticks of the story: the luggage trolley rolls in, the bell rings, a key card comes out of the writer; then the bell rings now and then. */
const [ROLL, TAP, CARD] = [[6, 78], [84, 100], [112, 160]];
const AGAIN = 210;
const WAY = 34;
export const awayAt = (t: number) => WAY * (1 - soft(t, ROLL[0], ROLL[1]));
/** Luggage gives way a little when the trolley stops: degrees of the hanging bag. */
export const swingAt = (t: number) => { const q = t - ROLL[1] + 16; return q < 0 ? -3.4 * soft(t, ROLL[0], ROLL[0] + 26) * (1 - soft(t, 44, 62)) : 3.6 * Math.exp(-q / 44) * Math.sin(q / 8) * soft(q, 0, 12); };
const tapNow = (t: number) => (t < TAP[0] ? -1 : (t - TAP[0]) % AGAIN);
/** Plunger of the bell: 0 up, 1 down. */
export const tapAt = (t: number) => { const now = tapNow(t); return now < 0 ? 0 : soft(now, 0, 7) * (1 - soft(now, 8, 24)); };
/** Ring of sound `i`: how far it has run, 0 to 1. */
export const ringAt = (t: number, i: number) => { const now = tapNow(t); return Math.min(1, Math.max(0, (now - 6 - i * 13) / 50)); };
/** The card on its way out, 0 to 1; it stays there. */
export const cardAt = (t: number) => soft(t, CARD[0], CARD[1]);
export const readyAt = (t: number) => soft(t, CARD[1] - 6, CARD[1] + 14);
export const glowAt = (t: number) => soft(t, 6, 40);
/** Light that wanders over the brass, 0 to 1. */
export const gleamAt = (t: number) => loop(t, 176, 160);
export const pendulumAt = (t: number) => Math.sin(t / 13);
