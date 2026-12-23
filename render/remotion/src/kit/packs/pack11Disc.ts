/**
 * A round thing in space (cap, medal, paper disc), seen from slightly above: its outline is an ellipse.
 * x = right, y = up, z = towards us; `pitch` = how far the camera looks down.
 */
export type Vec = readonly [number, number, number];
export type Disc = { ry: number; angle: number; facing: number; side: [number, number] };
/** `normal` = unit vector out of its front. Gives the short half axis (radius 1), its direction, and where the back edge shows. */
export const discOf = ([nx, ny, nz]: Vec, pitch: number): Disc => {
  const facing = ny * Math.sin(pitch) + nz * Math.cos(pitch); // > 0: the front is seen
  const [px, py] = [nx, -(ny * Math.cos(pitch) - nz * Math.sin(pitch))]; // the normal on the screen, y down
  return { ry: Math.max(0.02, Math.abs(facing)), angle: (Math.atan2(py, px) * 180) / Math.PI + 90, facing, side: [px * -Math.sign(facing || 1), py * -Math.sign(facing || 1)] };
};
/** Outline of the disc round 0, 0. */
export const discPath = (disc: Disc, r: number, dx = 0, dy = 0) => {
  const a = (disc.angle * Math.PI) / 180;
  const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
  const arc = `A${r.toFixed(2)} ${(r * disc.ry).toFixed(2)} ${disc.angle.toFixed(1)}`;
  return `M${(dx - x).toFixed(2)} ${(dy - y).toFixed(2)}${arc} 1 0 ${(dx + x).toFixed(2)} ${(dy + y).toFixed(2)}${arc} 1 0 ${(dx - x).toFixed(2)} ${(dy - y).toFixed(2)}Z`;
};
