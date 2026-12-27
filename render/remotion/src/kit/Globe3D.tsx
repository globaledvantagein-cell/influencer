import React from "react";
import { interpolate } from "remotion";
import { loop, puff, soft } from "./calm";
import { EASE, clamp } from "./motion";
import { COLORS } from "./theme";
import { Own } from "./ownIds";

/**
 * A real 3-D globe, drawn in SVG: about a thousand dots laid on a sphere (land only, from coarse continent
 * outlines), turned and projected every frame, so the continents slide round with true perspective and
 * dots fade as they near the edge. Flight routes arc up off the surface from where our viewers are
 * (India, Turkey, Nigeria, the Philippines, Brazil) and land on Germany, which carries a pulsing pin.
 * The globe turns from Asia towards Europe while the routes draw, then keeps drifting.
 */
type LonLat = [number, number];

// Coarse continent outlines (longitude, latitude). Only used to decide which dots are land.
const LAND: LonLat[][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 62], [-65, 60], [-55, 50], [-75, 40], [-80, 26], [-97, 18], [-105, 20], [-118, 33], [-125, 48], [-150, 60]],
  [[-105, 20], [-97, 18], [-83, 9], [-78, 8], [-88, 16]],
  [[-80, 8], [-60, 10], [-50, 0], [-35, -7], [-40, -22], [-58, -38], [-68, -54], [-74, -45], [-70, -18], [-81, -5]],
  [[-55, 60], [-22, 70], [-20, 80], [-60, 82], [-70, 76]],
  [[-17, 15], [-10, 30], [10, 37], [32, 31], [43, 11], [51, 11], [40, -15], [32, -28], [20, -35], [12, -17], [9, 4], [-8, 5]],
  [[-10, 36], [-9, 43], [-1, 44], [-4, 48], [3, 51], [8, 55], [5, 58], [12, 66], [25, 71], [40, 67], [40, 47], [28, 41], [22, 37], [12, 44], [3, 42]],
  [[-6, 50], [1, 51], [-2, 58], [-6, 57]],
  [[40, 47], [40, 67], [70, 73], [110, 74], [140, 72], [180, 68], [170, 60], [142, 52], [135, 35], [122, 30], [120, 22], [108, 10], [100, 14], [97, 8], [92, 22], [80, 8], [72, 20], [60, 25], [50, 28], [44, 38]],
  [[35, 30], [48, 30], [58, 23], [52, 13], [43, 13]],
  [[95, 5], [105, -6], [118, -8], [118, 4]],
  [[114, -22], [130, -12], [142, -11], [153, -25], [147, -38], [132, -33], [116, -34]],
  [[130, 32], [141, 36], [142, 44], [138, 37]],
];

const isInside = ([x, y]: LonLat, poly: LonLat[]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

// Dots on a latitude / longitude grid, evenly spaced on the surface. Computed once.
const DOTS: LonLat[] = [];
for (let lat = -58; lat <= 80; lat += 4) {
  const step = 4 / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  for (let lon = -180; lon < 180; lon += step) {
    if (LAND.some((poly) => isInside([lon, lat], poly))) DOTS.push([lon, lat]);
  }
}

const GERMANY: LonLat = [10.4, 51.2];
const ORIGINS: LonLat[] = [
  [78, 21], // India
  [35, 39], // Turkey
  [8, 9], // Nigeria
  [121, 13], // Philippines
  [-47, -15], // Brazil
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const toVec = ([lon, lat]: LonLat): [number, number, number] => [Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.cos(rad(lon))];

export const Globe3D: React.FC<{ t: number; radius?: number }> = ({ t, radius = 78 }) => {
  const lon0 = 70 - 48 * soft(t, 0, 72) - 0.12 * Math.max(0, t - 60) * soft(t, 60, 90);
  const lat0 = 28;
  const cosL = Math.cos(rad(lat0));
  const sinL = Math.sin(rad(lat0));
  // rotate so (lon0, lat0) faces the viewer; returns screen x, y and depth z (z > 0 = front)
  const project = (v: [number, number, number], lift = 1): [number, number, number] => {
    const a = rad(-lon0);
    const x1 = v[0] * Math.cos(a) + v[2] * Math.sin(a);
    const z1 = -v[0] * Math.sin(a) + v[2] * Math.cos(a);
    const y2 = v[1] * cosL - z1 * sinL;
    const z2 = v[1] * sinL + z1 * cosL;
    return [100 + x1 * radius * lift, 100 - y2 * radius * lift, z2];
  };
  const pin = project(toVec(GERMANY));
  const pulse = loop(t, 0, 60);
  return (
    <>
      {/* sphere body with a shaded side and an atmosphere ring */}
      <circle cx="100" cy="100" r={radius + 7} fill="none" stroke={COLORS.blue} strokeWidth="1.2" opacity="0.35" />
      <circle cx="100" cy="100" r={radius} fill="#0F2A5C" stroke={COLORS.ink} strokeWidth="5" />
      <Own.clipPath id="globe3d-clip">
        <circle cx="100" cy="100" r={radius - 2.5} />
      </Own.clipPath>
      <Own.g clipPath="url(#globe3d-clip)">
        <circle cx="76" cy="74" r={radius * 0.95} fill="#1B45A0" opacity="0.9" />
        <circle cx="62" cy="60" r={radius * 0.5} fill="#2F68D8" opacity="0.55" />
        {/* graticule: a few parallels and meridians, projected */}
        {[-30, 0, 30, 60].map((lat) => {
          const pts = Array.from({ length: 37 }, (_, i) => project(toVec([i * 10 - 180, lat])));
          const d = pts.map((p, i) => `${i === 0 || pts[i - 1][2] < 0 || p[2] < 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
          return <path key={lat} d={d} fill="none" stroke="#fff" strokeWidth="0.6" opacity="0.18" />;
        })}
        {/* land dots: bigger and brighter facing us, fading at the limb */}
        {DOTS.map((p, i) => {
          const [x, y, z] = project(toVec(p));
          if (z < 0.02) return null;
          return <circle key={i} cx={x} cy={y} r={0.9 + z * 0.9} fill="#DCE8FF" opacity={(0.25 + z * 0.75) * Math.min(1, (z - 0.02) * 9)} />;
        })}
      </Own.g>
      {/* routes: great-circle arcs lifted off the surface, drawing towards Germany with a travelling dot */}
      {ORIGINS.map((from, n) => {
        const a = toVec(from);
        const b = toVec(GERMANY);
        const omega = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
        const grow = interpolate(t, [12 + n * 7, 56 + n * 7], [0, 1], { ...clamp, easing: EASE.inOut });
        if (grow <= 0) return null;
        const at = (u: number) => {
          const s1 = Math.sin((1 - u) * omega) / Math.sin(omega);
          const s2 = Math.sin(u * omega) / Math.sin(omega);
          return project([a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2], 1 + Math.sin(u * Math.PI) * Math.min(0.32, omega * 0.22));
        };
        const steps = 28;
        // the last point is where the line has got to, not the next whole step
        const pts = Array.from({ length: Math.ceil(steps * grow) + 1 }, (_, i) => at(Math.min(grow, i / steps)));
        const d = pts.map((p, i) => `${i === 0 || pts[i - 1][2] < -0.15 || p[2] < -0.15 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
        const start = at(0);
        // the first traveller leads the line and fades out in Germany; later ones follow, coming and going softly
        const landed = 58 + n * 7;
        const run = loop(t, landed + 14, 72);
        const head = at(run > 0 ? soft(run, 0, 1) : grow);
        const headOpacity = run > 0 ? puff(run, 0.2) * (run < 0.8 ? 1 : soft(1 - run, 0, 0.2)) : 1 - soft(t, landed, landed + 14);
        const color = [COLORS.yellow, "#FF8A4C", COLORS.green, "#F0447A", "#6FE3D6"][n];
        return (
          <g key={n}>
            <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
            {start[2] > 0 && <circle cx={start[0]} cy={start[1]} r="3" fill={color} stroke={COLORS.ink} strokeWidth="1.2" opacity={Math.min(1, start[2] * 8, grow * 20)} />}
            {head[2] > -0.15 && <circle cx={head[0]} cy={head[1]} r="3.2" fill="#fff" stroke={color} strokeWidth="1.6" opacity={headOpacity * Math.min(1, (head[2] + 0.15) * 8, grow * 20)} />}
          </g>
        );
      })}
      {/* Germany: pulsing rings and a pin in the flag colours */}
      {pin[2] > 0 && (
        <g>
          <circle cx={pin[0]} cy={pin[1]} r={4 + pulse * 14} fill="none" stroke="#fff" strokeWidth="1.6" opacity={puff(pulse, 0.25)} />
          <path d={`M${pin[0]} ${pin[1]} q-9 -12 -9 -19 a9 9 0 0 1 18 0 q0 7 -9 19 Z`} fill={COLORS.flagRed} stroke={COLORS.ink} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx={pin[0]} cy={pin[1] - 19} r="3.6" fill={COLORS.flagGold} stroke={COLORS.ink} strokeWidth="1.4" />
        </g>
      )}
      <circle cx="100" cy="100" r={radius} fill="none" stroke={COLORS.ink} strokeWidth="5" />
      <path d={`M${100 - radius * 0.62} ${100 - radius * 0.56} Q${100 - radius * 0.3} ${100 - radius * 0.86} ${100 + radius * 0.1} ${100 - radius * 0.9}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    </>
  );
};
