// The outside of the two official controllers. Traced from a photo that shows the DOL-003 square-on from four sides, scaled by the spacing of its buttons (references/SOURCES.md). x is right and y is up as you look at the front, z comes toward you, and the origin is level with the control stick, midway between the grips.
import { blendIn, slab, egg } from './solid.js'; import { rounded, arcPts, DEG } from './kit.js';
const { max, min, abs } = Math; const hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // much faster than Math.hypot
/** Where the controls are. From the PhobGCC board, which has to fit an original case. */
export const SPOTS = { stick: [-41.2, 0], a: [41.25, 0], b: [26.05, -7.6], x: [55.55, 3.5], y: [37.25, 14.2], start: [0, 0], dpad: [-22.3, -29.95], c: [22.3, -29.95], slider: [25, 15.05] };
/** The six screws: across, up, and how deep the head sits. */
export const PAD_SCREWS = [[25.8, 24, -22.4], [36.4, -19.7, -13.4], [59.6, -55.2, -33.5]];
// the grips, as slices from top to bottom: height, middle, half width, middle in depth, half depth
const GRIP = [[24, 45, 12, -21, 15], [5, 49.5, 14.2, -22.5, 19.5], [-9, 51.5, 14.2, -23.6, 21.4], [-21, 53, 13.3, -25.7, 23.2], [-34, 54.3, 12.3, -29, 23], [-47, 55.5, 11.5, -32.3, 21], [-70, 57, 11, -36, 19]];
const slice = (y) => { let i = 0; while (i < GRIP.length - 2 && y < GRIP[i + 1][0]) i++; const a = GRIP[i], b = GRIP[i + 1], p = GRIP[max(i - 1, 0)], n = GRIP[min(i + 2, GRIP.length - 1)], t = max(0, min(1, (a[0] - y) / (a[0] - b[0]))), L = a[0] - b[0]; return [1, 2, 3, 4].map(k => { const m0 = (b[k] - p[k]) / (p[0] - b[0] || 1) * L, m1 = (n[k] - a[k]) / (a[0] - n[0] || 1) * L, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1; }); };
const SLICES = new Float64Array(Array.from({ length: 482 }, (_, i) => slice(-80 + i * 0.25)).flat()); // worked out once, because they are used half a million times
export const TRIGGER = { at: [44, 15.5], r: 16.2, z: [-39.2, -18.8] };

/** The outline of the raised part around the controls, seen from the front. */
export const lobes = (ax, y) => blendIn(hypot(ax - 40.7, y - 0.6) - 23.7, hypot(ax - 21.6, y + 29) - 16.8, 13);
export const bridge = (ax, y) => max(hypot(ax, y + 72) - 106, 72 - hypot(ax, y + 81), ax - 44);
/** Joins two limits with a rounded outside corner about k wide. */
const within = (a, b, k) => -blendIn(-a, -b, k);
/** The WaveBird's middle, seen from the front: straight sides that lean in, round corners and a bowed bottom edge. lean, sides: how far in the bottom edge and the sides are there. */
const apron = (ax, y, lean = 0, sides = lean) => within(hypot(ax, y - 17.5) - 78 + lean, (ax - 35.4) * 0.932 - (y + 41.4) * 0.363 + sides, 7.5);
/** Distance to the outside of a controller. wave: the WaveBird, which has shorter grips and a battery box under a deeper middle. Its depths are solved from a photo (tools/measure/wavebird.mjs). */
export function body(x, y, z, wave = false) {
  const ax = abs(x), gy = wave && y < 0 ? y * 1.05 : y, u = max(0, min(480, (gy + 80) * 4)), i = 4 * (u | 0), t = u - (u | 0), S = SLICES, cx = S[i] + (S[i + 4] - S[i]) * t, rx = S[i + 1] + (S[i + 5] - S[i + 1]) * t, cz = S[i + 2] + (S[i + 6] - S[i + 2]) * t, rz = S[i + 3] + (S[i + 7] - S[i + 3]) * t, dx = ax - cx, dz = z - cz, over = gy < -47 ? (gy + 47) / 20 : gy > 10 ? (gy - 10) / 17 : 0;
  const g = over ? egg(dx, over * 12, dz, rx, 12, rz) : egg(dx, 0, dz, rx, 12, rz);
  const arc = 12 - ax * ax / 190, deep = 30.5 + (wave ? 6 : 10.5) * (1 - (min(ax, 40) / 40) ** 2), side = max(ax - 34, 0), back = egg(side, y - arc, z + 12, 14, 22, z < -12 ? deep : 8.2);
  let d = blendIn(back, g, 9);
  if (wave && y < 34) {
    // the box: smaller toward the back, with sides that lean in more higher up, and a scoop out of its end that leaves two feet
    const h = max(0, min(1, (y + 46) / 34)), low = max(0, -14 - z), lean = low * 0.12 + max(0, -20 - z) * 0.45 * h * h * (3 - 2 * h), box = slab(within(within(apron(ax, y, low * 0.07, lean), ax + lean - 37, 6), y - 12, 9), z, -46 - max(0, min(1, (y + 46) / 56)) * 3, -14, 4), scoop = egg(ax, y + 60.5, z + 49.5, 12, 6.5, 10);
    d = blendIn(d, within(box, -scoop, 1.2), z < -22 ? 9 : 4); d = min(d, slab(max(apron(ax, y, max(0, -z) * 0.03), y + 4, ax - 37), z, -21, -2.4, 2.2));
  }
  if (z < -20) { const h = 11.3 - hypot(ax - (wave ? 27 : 31), y - 31, max(z + 29, 0) * 1.7); d = wave ? within(d, h, 2.5) : max(d, h); } // a hollow around each upper screw
  const mid = wave ? min(bridge(ax, y), max(apron(ax, y, max(0, -3 - z) * 0.1), y - 26, ax - 37)) : bridge(ax, y);
  // the raised part drops to the middle over a short slope, further down near the bottom of the WaveBird
  const low = wave ? 1.5 + 0.8 * max(0, min(1, (-20 - y) / 14)) : 1.5, L = lobes(ax, y), r = max(0, min(1, 0.5 - (L + 1.2) / 2.8)), m = max(0, min(1, -mid / 4)), top = -low * (1 - r * r * (3 - 2 * r)) * m * m * (3 - 2 * m) * max(0, min(1, (z + 13) / 9));
  return blendIn(d, slab(min(L, mid), z - top, -16, 0, 1.6), 1.4);
}
/** How far forward the surface is at a point on the face. */
export const face = (x, y, wave) => { let z = 3; while (z > -50 && body(x, y, z, wave) > 0) z -= 0.05; return z; };
/** The same from behind: how far back the surface is. */
export const rear = (x, y, wave) => { let z = -60; while (z < 0 && body(x, y, z, wave) > 0) z += 0.05; return z; };
/** The WaveBird's halves meet lower down in the middle, just above its channel wheel. */
export const waveSeam = (x, y) => { const k = max(0, min(1, (abs(x) - 40) / 6)), c = max(0, min(1, (-14 - y) / 26)), s = k * k * (3 - 2 * k); return (-11 - 10 * c * c * (3 - 2 * c)) * (1 - s) + seam(x, y) * s; };
/** Where the front and back halves meet, as a depth. It runs level across the middle and slopes back along the grips. */
export const seam = (x, y) => { const k = max(0, min(1, (abs(x) - 36) / 9)), s = k * k * (3 - 2 * k), q = y > 12 ? 0 : 12 - y; return -11 - s * (q * 0.14 + q * q * 0.0025); };

// ---- outlines of the controls ----
export const moved = (pts, [x, y]) => pts.map(([a, b]) => [a + x, b + y]);
export const cross = (l, w) => rounded([[-w, -l], [w, -l], [w, -w], [l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w]], [0.9, 0.9, 0.3, 0.9, 0.9, 0.3, 0.9, 0.9, 0.3, 0.9, 0.9, 0.3], 4);
/** The X and Y buttons bend around A. a: direction from A in degrees. */
export const bean = ([cx, cy], a, w = 3.35, r = 14.7, half = 16.5) => { const end = (t) => [cx + r * Math.cos(t * DEG), cy + r * Math.sin(t * DEG)]; return [...arcPts(cx, cy, r + w, a - half, a + half, 12), ...arcPts(...end(a + half), w, a + half, a + half + 180, 10).slice(1, -1), ...arcPts(cx, cy, r - w, a + half, a - half, 12), ...arcPts(...end(a - half), w, a - half + 180, a - half + 360, 10).slice(1, -1)]; };
