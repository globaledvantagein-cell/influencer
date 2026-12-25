import { inflateSync } from "node:zlib";

/** 8-bit RGBA PNG to pixels: Chrome writes no other kind for a picture with alpha. */
export const readPng = (png) => {
  const parts = [];
  let [w, h] = [0, 0];
  for (let i = 8; i < png.length; ) {
    const size = png.readUInt32BE(i);
    const type = png.toString("latin1", i + 4, i + 8);
    if (type === "IHDR") {
      [w, h] = [png.readUInt32BE(i + 8), png.readUInt32BE(i + 12)];
      if (png[i + 16] !== 8 || png[i + 17] !== 6) throw new Error("expected an 8-bit RGBA picture");
    }
    if (type === "IDAT") parts.push(png.subarray(i + 8, i + 8 + size));
    i += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const row = w * 4;
  const px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const left = x > 3 ? px[y * row + x - 4] : 0;
      const up = y ? px[(y - 1) * row + x] : 0;
      const corner = x > 3 && y ? px[(y - 1) * row + x - 4] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const add = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][kind];
      px[y * row + x] = raw[y * (row + 1) + 1 + x] + add;
    }
  }
  return { px, w };
};
