// The outside of the two official controllers, from Wesk's 3D scans of a DOL-003 and a DOL-004 (references/SOURCES.md). x is right and y is up as you look at the front, z comes toward you, and the origin is level with the control stick, midway between the grips.
import { rounded } from './kit.js'; import { GRID, PAD, WAVE, SEAM, PAD_SEAM, WAVE_SEAM } from './padtraced.js';
const { max, min, abs } = Math;
/** Where the controls are, from the openings in the scan. The PhobGCC board, which has to fit an original case, agrees to 0.2 mm. */
export const SPOTS = { stick: [-41.1, 0], a: [41.25, 0], b: [26.05, -7.6], x: [55.45, 3.5], y: [37.2, 14.2], start: [0, 0], dpad: [-22.2, -29.85], c: [22.15, -29.9], slider: [25, 15.05] };
/** The six screws: across, up, and how deep the head sits. */
export const PAD_SCREWS = [[25.95, 25.15, -18], [36.95, -19.75, -22.6], [58.85, -53.45, -38.6]];
export const TRIGGER = { at: [44, 15.5], r: 16.2, z: [-37, -19.2] };
/** The slot in the top edge that a trigger comes out of, seen from above: across, and how deep. less: how much smaller to make it, which is the room around a trigger. s: -1 for the left. */
export const slot = (s, less = 0) => { const p = [[33.6, -36.8], [43, -36.8], [48, -35.6], [55, -33.4], [57.4, -30.5], [57.4, -20.2], [56.2, -19], [52, -18.2], [44, -18.2], [38, -18.9], [34.4, -18.9], [33.6, -19.7]].map(([x, z]) => [s * (x + (x < 45 ? less : -less)), z + (z < -28 ? less : -less)]); return s > 0 ? p : p.reverse(); };

// ---- the outside, from the scans ----
const unpack = (s, row) => { const b = atob(s), out = []; for (let i = 0, slope = 0, v = 0; i < b.length;) { let n = 0, shift = 0, c; do { c = b.charCodeAt(i++); n |= (c & 127) << shift; shift += 7; } while (c > 127); if (out.length % row === 0) slope = v = 0; slope += n & 1 ? -(n + 1) / 2 : n / 2; out.push(v += slope); } return out; };
const [NX, NY, NZ] = GRID.n, [, Y0, Z0] = GRID.from, H = GRID.every, wired = unpack(PAD, NX), change = unpack(WAVE, NX), FIELD = [new Float64Array(wired.length), new Float64Array(wired.length)]; wired.forEach((v, i) => { FIELD[0][i] = v * GRID.step; FIELD[1][i] = (v + change[i]) * GRID.step; });
/** Distance to the outside of a controller, negative inside, without the openings and the collar around the stick. It reads a smooth curve through a grid of measured distances. wave: the WaveBird. */
export function body(x, y, z, wave = false) {
  const F = FIELD[wave ? 1 : 0], u = abs(x) / H, v = max(1, min(NY - 2, (y - Y0) / H)), w = max(1, min(NZ - 2, (z - Z0) / H)), i = min(NX - 2, Math.round(u)), j = min(NY - 2, Math.round(v)), k = min(NZ - 2, Math.round(w)), a = min(u - i, 0.5), b = v - j, c = w - k;
  const a0 = 0.5 * (0.5 - a) ** 2, a1 = 0.75 - a * a, a2 = 0.5 * (0.5 + a) ** 2, b0 = 0.5 * (0.5 - b) ** 2, b1 = 0.75 - b * b, b2 = 0.5 * (0.5 + b) ** 2, l = i ? i - 1 : 1, row = (q) => a0 * F[q + l] + a1 * F[q + i] + a2 * F[q + i + 1], flat = (q) => b0 * row(q - NX) + b1 * row(q) + b2 * row(q + NX), q = NX * (j + NY * k);
  return 0.5 * (0.5 - c) ** 2 * flat(q - NX * NY) + (0.75 - c * c) * flat(q) + 0.5 * (0.5 + c) ** 2 * flat(q + NX * NY);
}
/** How far forward the surface is at a point on the face. */
export const face = (x, y, wave) => { let z = 3, d; while (z > -50 && (d = body(x, y, z, wave)) > 0) z -= max(0.02, d * 0.6); return z; };
/** The same from behind: how far back the surface is. */
export const rear = (x, y, wave) => { let z = -60, d; while (z < 0 && (d = body(x, y, z, wave)) > 0) z += max(0.02, d * 0.6); return z; };
const SEAMS = [PAD_SEAM, WAVE_SEAM].map(s => Float64Array.from(unpack(s, SEAM.n[0]), v => v * SEAM.step));
const meet = (S) => (x, y) => { const [n, m] = SEAM.n, u = min(n - 1.001, abs(x) / SEAM.every), v = max(0, min(m - 1.001, (y - SEAM.from[1]) / SEAM.every)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = i + n * j; return (S[q] * (1 - a) + S[q + 1] * a) * (1 - b) + (S[q + n] * (1 - a) + S[q + n + 1] * a) * b; };
/** Where the front and back halves meet, as a depth: level across the middle, and deeper along the grips. */
export const seam = meet(SEAMS[0]);
/** The same for the WaveBird, which dips in the middle, just above its channel wheel. */
export const waveSeam = meet(SEAMS[1]);
/** The face around a control, as a flat plane: how far forward it is at a point. The raised parts lean a little, each its own way. */
export const plane = ([cx, cy], r, wave) => { const f = (dx, dy) => face(cx + dx * r, cy + dy * r, wave), e = f(1, 0), w = f(-1, 0), n = f(0, 1), s = f(0, -1), m = (e + w + n + s) / 4; return (x, y) => m + (e - w) / (2 * r) * (x - cx) + (n - s) / (2 * r) * (y - cy); };

// ---- outlines of the controls ----
export const moved = (pts, [x, y]) => pts.map(([a, b]) => [a + x, b + y]);
export const cross = (l, w) => rounded([[-w, -l], [w, -l], [w, -w], [l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w]], [0.9, 0.9, 0.3, 0.9, 0.9, 0.3, 0.9, 0.9, 0.3, 0.9, 0.9, 0.3], 4);
const OVALS = { x: [[59.24, 7.21], [58.02, 9.07], [56.38, 10.53], [54.28, 11.01], [52.3, 10.19], [51.07, 8.4], [50.52, 6.24], [50.45, 4.02], [50.84, 1.83], [51.65, -0.25], [52.88, -2.09], [54.54, -3.55], [56.65, -4.02], [58.64, -3.22], [59.87, -1.43], [60.39, 0.73], [60.46, 2.95], [60.07, 5.14]], y: [[41.41, 10.68], [43.1, 12.13], [44.31, 13.95], [44.47, 16.1], [43.44, 17.98], [41.54, 19.02], [39.35, 19.38], [37.13, 19.27], [34.99, 18.72], [33.01, 17.71], [31.29, 16.31], [30.07, 14.5], [29.92, 12.36], [31.0, 10.5], [32.92, 9.46], [35.09, 9.03], [37.31, 9.12], [39.46, 9.65]] };
/** The openings for X and Y, which bend around A, from the scan. grow: how much bigger all round. */
export const bean = (k, grow = 0) => OVALS[k].map(([x, y], i, o) => { const p = o.at(i - 1), n = o[(i + 1) % o.length], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.sqrt(dx * dx + dy * dy); return [x + dy / l * grow, y - dx / l * grow]; });
