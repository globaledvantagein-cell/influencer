import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";

/**
 * A job interview by video call, ticks of the story: light on, the call rings, the pointer accepts it, the windows open one after another, somebody
 * speaks, the CV is shared; from then on they talk for ever, one after the other.
 */
const LIGHT = 4;
const TO_ACCEPT = 22;
export const ACCEPT = 42;
export const TILES = 52;
const TO_SHARE = 96;
export const SHARE = 118;
export const TALK = 74;

export const lightAt = (t: number) => soft(t, LIGHT, LIGHT + 12);
/** The call as long as it rings (1) and how it makes room for the windows (0). */
export const ringingAt = (t: number) => 1 - soft(t, ACCEPT + 4, ACCEPT + 7);
/** Rings that run out from the picture of the call, one every 26 ticks: 0 to 1. */
export const waveAt = (k: number, t: number) => { const s = t - 8 - k * 13; return s < 0 ? -1 : (s % 26) / 26; };
export const tileAt = (i: number, t: number) => soft(t, TILES + i * 6, TILES + i * 6 + 15);
/** The layout: 0 = four windows, 1 = the shared page is large, the windows stand beside it. */
export const sharedAt = (t: number) => soft(t, SHARE + 4, SHARE + 24);
/** Pointer on the screen (from its upper left corner) and how far its button is pressed. */
const STOPS: [number, number, number][] = [[0, 84, 48], [TO_ACCEPT, 84, 48], [ACCEPT - 3, 36.6, 41.6], [ACCEPT + 14, 36.6, 41.6], [ACCEPT + 34, 71, 34], [TO_SHARE, 71, 34], [SHARE - 3, 54.6, 51.4], [SHARE + 12, 54.6, 51.4], [SHARE + 40, 67, 28]];
export const pointerAt = (t: number) => {
  const next = STOPS.findIndex((s) => s[0] > t);
  if (next < 0) { const s = t - STOPS[STOPS.length - 1][0]; const k = soft(s, 0, 40); return { x: 67 + k * 2.4 * Math.sin(s / 47), y: 28 + k * 1.6 * Math.sin(s / 31) }; }
  if (next === 0) return { x: STOPS[0][1], y: STOPS[0][2] };
  const [a, b] = [STOPS[next - 1], STOPS[next]];
  const k = minJerk((t - a[0]) / (b[0] - a[0]));
  return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k };
};
export const pressAt = (t: number) => [ACCEPT, SHARE].reduce((sum, at) => sum + soft(t, at - 2, at + 1) - soft(t, at + 1, at + 6), 0);
export const rippleAt = (t: number) => { const s = t - (t < SHARE ? ACCEPT : SHARE); return s < 0 || s > 16 ? -1 : s / 16; };

/** Who speaks when: turns of two to three seconds, then the next one. */
const TURN = 66;
const ORDER = [0, 3, 2, 0, 3, 1];
export const voiceAt = (i: number, t: number) => {
  const s = t - TALK;
  if (s < 0) return 0;
  const turn = Math.floor(s / TURN);
  const inTurn = s - turn * TURN;
  return ORDER[turn % ORDER.length] === i ? soft(inTurn, 0, 9) * (1 - soft(inTurn, TURN - 12, TURN - 1)) : 0;
};
/** Height of a bar of the sound picture: speech swells and pauses, softly. */
export const barAt = (k: number, t: number) => 0.24 + 0.76 * Math.abs(Math.sin(t * 0.17 + k * 1.9) * Math.sin(t * 0.071 + k * 0.8 + 0.6)) ** 0.8;
/** Water in the glass still trembles a little when the desk is touched by the click. */
const water = simulate(140, [0, 0.5], (s, _time, dt) => { s[1] += (-0.35 * s[0] - 0.07 * s[1]) * dt; s[0] += s[1] * dt; });
export const waterAt = (t: number) => stateAt(water, 0, t < SHARE ? t - ACCEPT : t - SHARE);
