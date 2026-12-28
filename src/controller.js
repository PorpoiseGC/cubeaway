// The official controllers: the DOL-003 with its cable, which comes apart, and the wireless WaveBird (DOL-004) with its receiver (DOL-005).
// Buttons and sticks sit where the PhobGCC board has them. Everything else is scaled from photos, so expect a millimetre or two of error, more inside (references/SOURCES.md).
import * as THREE from 'three'; import { Part, box, span, cyl, tube, lathe, ext, cut, merge, at, rect, rounded, circle, arcPts, text, fill, wire, DEG } from './kit.js';
import { solid, pierce, outlines } from './solid.js'; import { cross, bean, moved, body, face, seam, SPOTS, PAD_SCREWS, TRIGGER } from './padbody.js'; import { screwGeometry } from './shell.js'; import { frontInside, backInside, buildPads, buildBoard, buildMotor, buildTrigger, cup, beanCup, padPlate } from './padinside.js';
const { PI, cos, sin, max, min } = Math, BOUNDS = [-71, 71, -71, 38, -58, 4], GRID = 1.05, WALL = 1.8, LOW = 53.6;
/** Where each controller lies on the table: the middle of its face, seen from above. */
export const PADS = { controller: [-165, 215], wavebird: [165, 215] };
/** Lays a controller on the table, face up with its top toward the console. It is drawn upright and moved here. */
function lay(part, [X, Z]) { const m = new THREE.Matrix4().makeTranslation(X, LOW, Z).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)); (function go(k) { for (const l of k.mats.values()) for (const g of l) g.applyMatrix4(m); k.pivot = new THREE.Vector3(...k.pivot).applyMatrix4(m).toArray(); k.kids.forEach(go); })(part); return part; }

/** Lettering that follows the curve of the face. p: its middle. */
const drape = (g, [px, py], wave, spin = 0) => { if (spin) g.rotateZ(spin); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, face(p.getX(i) + px, p.getY(i) + py, wave) + 0.07); return g; };

// ---- outlines of the controls ----
const zed = (g) => [...arcPts(40.7, 0.6, 28 + g, 44 - g * 2, 103 + g * 2, 26), ...arcPts(40.7, 0.6, 21.5, 103 + g * 2, 44 - g * 2, 26)];
const eight = (r) => circle(0, 0, r, 8);
const letter = (k, s, [x, y], z, size, mat = 'emboss', spin = 0) => k.print(mat, text(s, size, { weight: 0.17 }), [x, y, z], 'front', spin);

/** Buttons and sticks, the same on both controllers. add(name, pivot) returns the part to fill. sy: how much lower Start is. */
function controls(add, sy = 0) {
  const S = SPOTS, start = [0, sy], k = (n, p, z = 0) => add(n, [...p, z]); let b;
  b = k('a', S.a); b.add('padA', at(cup(8.1, 9.2, [[8.1, 3.4], [7.6, 4.1], [6, 4.5], [0, 4.8]]), [...S.a, 0])); letter(b, 'A', S.a, 4.86, 4.6);
  b = k('b', S.b); b.add('padB', at(cup(5.2, 6.2, [[5.2, 1.9], [4.7, 2.6], [3, 2.95], [0, 3.1]]), [...S.b, 0])); letter(b, 'B', S.b, 3.16, 3.4);
  for (const [n, a, spin] of [['x', 13.8, 0], ['y', 105.8, 0]]) { b = k(n, S[n]); b.add('padGrey', ...beanCup(a)); letter(b, n.toUpperCase(), S[n], 5.14, 3.4, 'emboss', spin); }
  b = k('start', start); b.add('padGrey', at(lathe([[0, -6.7], [1.2, -6.7], [1.2, -4], [2.4, -4], [2.4, -7.4], [4, -7.4], [4, -6.4], [3.05, -6.2], [3.05, -0.4], [2.6, 0.1], [0, 0.35]], 'z', 32), [...start, 0]));
  b = k('dpad', S.dpad); b.add('padGrey', ext('z', moved(cross(9, 2.95), S.dpad), -6, 2.9, { bevel: 0.6, crease: 50 }), at(padPlate(), [...S.dpad, 0])); for (let i = 0; i < 4; i++) { const a = i * 90 * DEG, t = fill([[5, -1.5], [7.4, 0], [5, 1.5]].map(([x, y]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)])); b.print('emboss', t, [...S.dpad, 2.94], 'front'); } b.print('emboss', fill(circle(0, 0, 1.7, 24)), [...S.dpad, 2.94], 'front');
  b = k('stick', S.stick, -9); b.add('padGrey', at(lathe([[0, 6.4], [2.25, 6.4], [2.25, -2], [3.2, -2], [3.2, 1.3], [4.6, 1.5], [7.2, 0.2], [9.8, -1.8], [11.4, -4], [12.2, -6.3], [12.6, -6.6], [13.2, -6], [12.2, -3.2], [10.3, -0.7], [7.6, 1.4], [4.8, 2.7], [4.3, 3.4], [4.1, 9.2], [7.6, 9.8], [8.4, 10.6], [8.4, 11.6], [7.9, 12.3], [7.2, 12.4], [6.9, 12.1], [6.1, 12.2], [5.8, 12.6], [5.1, 12.6], [4.8, 12.3], [4, 12.4], [3.7, 12.8], [3, 12.8], [2.7, 12.5], [1.9, 12.6], [1.6, 13], [0, 13]], 'z', 64), [...S.stick, 0]));
  b = k('c-stick', S.c, -9); b.add('padC', at(lathe([[0, 3.6], [2.25, 3.6], [2.25, -2.6], [3.2, -2.6], [3.2, 0.4], [4.6, 0.6], [7.6, -0.7], [9.4, -2.1], [10.8, -4], [11.6, -6.3], [12, -6.6], [12.6, -6], [11.6, -4], [9.9, -1.9], [8, -0.1], [6.4, 1], [5.9, 1.8], [5.8, 5.3], [5.3, 6], [4.4, 6.3], [0, 6.4]], 'z', 56), [...S.c, 0])); letter(b, 'C', S.c, 6.45, 3.6);
}
/** Openings for them: the outline of each, how far down the face is there, and the shallow dish around the control pad. */
const holes = (sy = 0) => { const S = SPOTS; return [circle(...S.a, 8.4, 44), circle(...S.b, 5.5, 36), bean(S.a, 13.8, 3.65), bean(S.a, 105.8, 3.65), moved(cross(9.35, 3.3), S.dpad), moved(eight(11), S.c), circle(0, sy, 3.35, 28)].map((pts, i) => [pts, i === 6 ? -1.5 : i === 4 ? -1.1 : 0]); };
const openings = (sy) => [at(cyl(10.9, 6, 'z', 48), [...SPOTS.dpad, 2.95]), at(cyl(11.5, 12, 'z', 48), [...SPOTS.stick, -3]), ...holes(sy).map(([pts]) => ext('z', pts, -12, 9)), ext('z', zed(0.35), -13.6, -4.9)];
/** The walls inside those openings, and the dish. */
const sleeves = (sy) => { const grow = (pts) => { const n = pts.length, area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - p[1] * pts[(i + 1) % n][0], 0), w = area > 0 ? 0.7 : -0.7; return pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]; }); };
  return [...holes(sy).map(([pts, top], i) => ext('z', i === 4 ? moved(cross(10.05, 4), SPOTS.dpad) : grow(pts), i === 5 ? -1.3 : -3.4, top - 0.06, { holes: [pts] })), ext('z', circle(...SPOTS.dpad, 11.6, 48), -3, -1.12, { holes: [moved(cross(9.35, 3.3), SPOTS.dpad)] }), at(lathe([[10.9, -1.1], [11.3, 0.02], [10.9, 0.03], [10, -1.1], [10.9, -1.1]], 'z', 48), [...SPOTS.dpad, 0])]; };
/** The raised eight-sided collar around the control stick. */
const collar = () => cut(at(lathe([[8, 0.1], [11.7, 0.1], [11.7, -1.7], [15.9, -1.7], [15.7, 0.1], [12.2, 4.4], [11.5, 4.7], [8, 4.7], [8, 0.1]], 'z', 64), [...SPOTS.stick, 0]), ext('z', moved(eight(10.9), SPOTS.stick), -4, 9));
/** L and R: a finger-shaped roller with a raised lip at each end. */
const trigger = (s) => { const [x, y] = TRIGGER.at, a = TRIGGER.z[0] + 0.35, b = TRIGGER.z[1] - 0.35, n = 16, pts = [[0, a], [13.4, a]]; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([11.7 + 2.3 * (1 - t) ** 2.4 + 4.1 * t ** 2.4 - 0.3 * (t === 1), a + 0.6 + (b - a - 0.9) * t]); } pts.push([15.2, b], [0, b]); return at(lathe(pts, 'z', 72), [x * s, y, 0]); };

// ---- DOL-003 ----
function* buildDol003() {
  const S = SPOTS, k = new Part('controller', [0, 0, -20]), outer = (x, y, z) => body(x, y, z), inner = (x, y, z) => body(x, y, z) + WALL;
  /** Half of the case as a hollow shell: the outside, the inside on a coarser grid, and the rim between them where the halves meet. up: which way the rim faces. */
  const area = [-72, 72, -72, 38], loop = (d) => outlines((x, y) => body(x, y, seam(x, y)) + d, area, 1)[0], out = loop(0), hollow = loop(WALL), rim = (up) => { const g = fill(out, [hollow.toReversed()]), p = g.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, seam(p.getX(n), p.getY(n))); if (!up) { const a = p.array; for (let n = 0; n < a.length; n += 9) for (let c = 0; c < 3; c++) [a[n + 3 + c], a[n + 6 + c]] = [a[n + 6 + c], a[n + 3 + c]]; } g.computeVertexNormals(); return g; };
  const only = { keep: (f) => !f }, half = function* (part, up) { const a = solid([outer, part], BOUNDS, GRID, only); yield; const b = solid([inner, part], BOUNDS, 1.35, { ...only, inward: true }); yield; return merge([a, b, rim(up)]); };
  const exit = at(cyl(4.3, 12, 'y', 28), [0, 33, -11]);
  k.add('padShell', pierce(yield* half((x, y, z) => seam(x, y) - z, false), [...openings(), exit.clone()]), ...sleeves(), collar());
  k.print('padInk', drape(text('NINTENDO', 2.5, { weight: 0.19, gap: 0.62 }), [0, 25.4]), [0, 25.4, 0], 'front').print('padInk', drape(text('GAMECUBE', 3.3, { weight: 0.3, gap: 0.2 }), [0, 21.2]), [0, 21.2, 0], 'front').print('emboss', drape(text('START/PAUSE', 2, { weight: 0.15, gap: 0.2 }), [0, 6.6]), [0, 6.6, 0], 'front');
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) { const a = z + 2.4, b = min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => face(x + 3 * cos(i * PI / 4), y + 3 * sin(i * PI / 4)))) - WALL + 0.5; k.add('padShell', at(tube(2.9, 1.2, b - a, 'z', 24), [x * s, y, (a + b) / 2])); }
  const parts = {}, add = (n, p) => { const c = parts[n] = k.child(new Part(`controller-${n}`, p)); return c; }; controls(add);
  const z = add('z', [44, 25, -9]); z.add('padZ', ext('z', zed(0), -13.2, -5.4, { bevel: 0.8, crease: 50 })); letter(z, 'Z', [46.4, 26], -5.34, 2.6);
  yield; frontInside(k); buildPads(add('pads', [40, 0, -8])); yield; const b = add('board', [0, 6, -10]); buildBoard(b); buildMotor(b.child(new Part('controller-motor', [0, 16, -25])));
  yield; // the back half, with the triggers in it
  const back = add('back', [0, 0, -30]), pocket = [-1, 1].map(s => at(cyl(TRIGGER.r, TRIGGER.z[1] - TRIGGER.z[0], 'z', 64), [TRIGGER.at[0] * s, TRIGGER.at[1], (TRIGGER.z[0] + TRIGGER.z[1]) / 2])), bores = [];
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) bores.push(at(cyl(2.7, 40, 'z', 28), [x * s, y, z - 20]), at(cyl(1.5, 20, 'z', 20), [x * s, y, z + 10.1]));
  // the wall of each screw hole, down to wherever the outside of the case is on that side
  const lining = (cx, cy, z) => { const n = 40, p = [], at2 = (i) => { const a = i / n * 2 * PI, x = cx + 2.7 * cos(a), y = cy + 2.7 * sin(a); let e = z; while (e > -58 && body(x, y, e - 0.2) < 0) e -= 0.2; return [x, y, e]; }; for (let i = 0; i < n; i++) { const a = at2(i), b = at2(i + 1), A = [a[0], a[1], z], C = [b[0], b[1], z]; p.push(...A, ...C, ...b, ...A, ...b, ...a, ...A, ...b, ...C, ...A, ...a, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', lining(x * s, y, z));
  back.add('padShell', pierce(yield* half((x, y, z) => z - seam(x, y), true), [...pocket, ...bores, exit, ext('z', zed(0.35), -13.6, -4.9)])); for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', at(tube(3.7, 1.5, 2.2, 'z', 28), [x * s, y, z + 1.1]), at(tube(3.7, 2.72, y < -40 ? 9 : 2.2, 'z', 28), [x * s, y, z - (y < -40 ? 4.5 : 1.1)]));
  back.print('embossDark', text('Controller\nDOL-003', 1.9, { weight: 0.16 }), [-21.6, -32.4, -16.04], 'back').print('embossDark', text('NINTENDO', 1.6, { gap: 0.5 }), [-21.6, -24.6, -16.04], 'back').print('embossDark', text('GAMECUBE', 2.1, { weight: 0.24, gap: 0.2 }), [-21.6, -27.6, -16.04], 'back').print('embossDark', text('Nintendo', 2.5, { weight: 0.2, gap: 0.2 }), [21.6, -29, -16.04], 'back').print('embossDark', fill(rect(-9.8, 9.8, -2.6, 2.6, 2.6, 8), [rect(-9.3, 9.3, -2.1, 2.1, 2.1, 8).reverse()]), [21.6, -29, -16.04], 'back');
  yield; backInside(back); for (const s of [-1, 1]) buildTrigger(back, s, trigger(s), letter);
  // the six three-pointed screws, heads at the back
  let i = 0; for (const [x, y, zz] of PAD_SCREWS) for (const s of [-1, 1]) k.child(new Part(`screw-controller-${++i}`, [x * s, y, zz])).add('screw', at(screwGeometry({ head: 2.35, headHeight: 1.6, thread: 1.1, length: 9, kind: 'triwing' }), [x * s, y, zz], [-PI / 2, 0, 0]));
  return lay(k, PADS.controller);
}
/** A circle with its top cut flat at height f, and its bottom at height b when one is given. */
const dee = (x, y, r, f, b) => { const a = Math.asin(f / r) / DEG, c = b === undefined ? 0 : Math.asin(b / r) / DEG; return moved(b === undefined ? arcPts(0, 0, r, 180 - a, 360 + a, 48) : [...arcPts(0, 0, r, 180 - a, 180 + c, 20), ...arcPts(0, 0, r, 360 - c, 360 + a, 20)], [x, y]); };
/** The end that goes into the console, in port 1: a smooth round barrel with flat finger grips above and below, and a domed end that the cable comes straight out of. */
function buildPlug(D) {
  const x = D.ports.x[0], y = D.ports.y, k = new Part('controller-plug', [x, y, 84]), r = 8.3, z0 = 75; metalEnd(k, x, y);
  k.add('rubber', ext('z', dee(x, y, r, 5.7, 6.9), z0, z0 + 28, { bevel: 0.5, crease: 40 }), at(lathe([[0, 25.5], [r - 0.9, 25.5], [r, 26.6], [r, 30.6], [7.8, 32.4], [6.6, 33.8], [4.6, 34.5], [3, 34.7], [2.7, 35.4], [0, 35.4]], 'z', 64), [x, y, z0]));
  for (const s of [-1, 1]) k.add('plastic', at(cyl(0.55, 0.6, 'z', 14), [x + s * 1.5, y + 5.2, z0 + 34.1])); return k;
}
/** The metal end, D-shaped with the flat side up, around a block that fits over the socket's tongue. */
function metalEnd(k, x, y) {
  k.add('steel', ext('z', dee(x, y, 6.55, 4.6), 64.9, 76, { holes: [dee(x, y, 6.2, 4.25)] })); k.add('plastic', ext('z', dee(x, y, 6.15, 4.2), 65.2, 75.8, { holes: [rect(x - 5.15, x + 5.15, y - 3.55, y - 0.05, 0.3)] }), ext('z', dee(x, y, 6.15, 4.2), 74.2, 75.8));
  for (const s of [-1, 1]) k.add('plastic', at(box(0.3, 1.9, 1.9), [x + s * 6.45, y + 0.6, 68.2])); // small windows for the catches
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) k.add('gold', at(box(1, 0.15, 6), [x + (i - 1) * 3, y - 3.5 + s * 3.4, 70])); }

// ---- WaveBird ----
function* buildWaveBird() {
  const sy = -7.4, k = new Part('wavebird', [0, 0, -20]), T = TRIGGER;
  const skin = solid([(x, y, z) => body(x, y, z, true)], BOUNDS, GRID); yield;
  k.add('wavebird', pierce(skin, [...[-1, 1].map(s => at(cyl(T.r, T.z[1] - T.z[0], 'z', 64), [T.at[0] * s, T.at[1], (T.z[0] + T.z[1]) / 2])), ...openings(sy), ext('z', rect(-2.1, 2.1, -37.6, -30.4, 1), -5, 2), ext('z', rect(-1.6, 1.6, -44.4, -41.2, 0.4), -3, 2)]), ...sleeves(sy), collar()); k.add('padCarbon', span(-2.4, 2.4, -38, -30, -3.4, -3.2), span(-1.8, 1.8, -44.6, -41, -3.4, -3.2));
  k.print('inkGrey', drape(text('NINTENDO', 2.5, { weight: 0.19, gap: 0.62 }), [0, 23], true), [0, 23, 0], 'front').print('inkGrey', drape(text('GAMECUBE', 3.3, { weight: 0.3, gap: 0.2 }), [0, 18.8], true), [0, 18.8, 0], 'front').print('embossDark', drape(text('START/PAUSE', 2, { weight: 0.15, gap: 0.2 }), [0, -1.2], true), [0, -1.2, 0], 'front').print('embossDark', drape(text('ON', 1.5), [0, -28.4], true), [0, -28.4, 0], 'front').print('embossDark', drape(text('OFF', 1.5), [0, -39.4], true), [0, -39.4, 0], 'front').print('embossDark', drape(text('POWER', 1.7), [0, -46.8], true), [0, -46.8, 0], 'front');
  [...'WAVEBIRD'].forEach((c, i) => { const a = (i - 3.5) * 5.6 * DEG, r = 47.4; const q = [sin(a) * r, -6 - cos(a) * r]; k.print('embossDark', drape(text(c, 2.4, { weight: 0.15, slant: 0.2 }), q, true, a), [...q, 0], 'front'); });
  yield; const add = (n, p) => k.child(new Part(`wavebird-${n}`, p)); controls(add, sy); yield;
  add('z', [44, 25, -9]).add('padZ', ext('z', zed(0), -13.2, -5.4, { bevel: 0.8, crease: 50 })); for (const s of [-1, 1]) { const t = add(`trigger-${s < 0 ? 'l' : 'r'}`, [(T.at[0] - 2) * s, 2, -29]); t.add('padGrey', trigger(s)); letter(t, s < 0 ? 'L' : 'R', [(T.at[0] - 2.6) * s, T.at[1] + 11.6], T.z[1] - 0.3, 5); }
  add('switch', [0, -32.6, -2]).add('padGrey', at(cyl(1.8, 2.8, 'z', 24), [0, -35.6, -1.6])); k.add('padLight', span(-1.4, 1.4, -44.2, -41.4, -3, -1.5, 0.3));
  // the battery door
  const dz = (x, y) => { let z = -30; for (let i = 0; i < 24; i++) z -= body(x, y, z, true) * -0.8; return z - 0.05; }; { const r = rounded([[-13, -38], [13, -38], [13, -2], [-13, -2]], 2.5), P = r.map(([x, y]) => new THREE.Vector3(x, y, dz(x, y))), c = new THREE.CatmullRomCurve3(P, true, 'catmullrom', 0.1); k.add('padCarbon', new THREE.TubeGeometry(c, 160, 0.16, 5, true)); }
  return lay(k, PADS.wavebird);
}
/** The receiver, in port 2. It reaches up beside the front panel and stays clear of the card slot. */
function buildReceiver(D) {
  const x = D.ports.x[1], y = D.ports.y, k = new Part('wavebird-receiver', [x, y, 84]), out = rounded([[x - 10.6, y - 18.8], [x + 10.6, y - 18.8], [x + 11, y - 15.4], [x + 13.7, y - 14.8], [x + 13.7, y + 40], [x - 13.7, y + 40], [x - 13.7, y - 14.8], [x - 11, y - 15.4]], [1.5, 1.5, 0.6, 1.5, 3, 3, 1.5, 0.6], 6), front = 101;
  metalEnd(k, x, y); k.add('wavebird', at(cyl(8.2, 9, 'z', 56), [x, y, 79.5]), cut(ext('z', out, 86.6, front, { bevel: 1.1 }), at(cyl(8.6, 6, 'z', 56), [x, y, front]))); k.add('plastic', ext('z', out.map(([a, b]) => [x + (a - x) * 0.95, y + 10 + (b - y - 10) * 0.97]), 83.4, 86.7, { bevel: 0.5 }), at(cyl(10.5, 2, 'z', 48), [x, y, 82.8]));
  for (const s of [-1, 1]) k.add('screw', at(screwGeometry({ head: 1.9, headHeight: 1, thread: 0.9, length: 3, kind: 'triwing' }), [x + s * 5.4, y - 15, 83.3], [-PI / 2, 0, 0]));
  const w = k.child(new Part('wavebird-channel', [x, y, front - 1])); w.add('plastic', at(lathe([[0, -1.6], [8.1, -1.6], [8.3, -1.2], [8.3, 0.7], [7.9, 1.1], [5, 1.1], [4.6, 0.7], [0, 0.7]], 'z', 60), [x, y, front - 1])); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; w.add('plastic', at(box(0.5, 0.7, 2), [x + cos(a) * 8.35, y + sin(a) * 8.35, front - 1.1], [0, 0, a])); } w.add('white', at(box(0.8, 3, 0.3), [x, y + 6.4, front + 0.05])); w.add('plastic', at(box(9, 1.6, 1.4, 0.4), [x, y, front - 0.2]));
  for (let i = 1; i <= 16; i++) { const a = (90 - (i - 1) * 22.5) * DEG; k.print('embossDark', text(String(i), 1.25), [x + cos(a) * 11, y + sin(a) * 11, front + 0.04], 'front'); }
  k.add('padLight', at(cyl(1.4, 0.8, 'z', 20), [x, y + 32, front])); k.print('embossDark', text('WAVEBIRD', 2, { gap: 0.36, slant: 0.2 }), [x, y + 24.6, front + 0.04], 'front').print('embossDark', text('CHANNEL', 1.6), [x, y + 15, front + 0.04], 'front'); return k;
}
/** Builds in short slices: it yields after each one, so a page can carry on drawing in between. */
export function* buildControllers(D) { const controller = yield* buildDol003(); yield; const plug = buildPlug(D); yield; const wavebird = yield* buildWaveBird(); yield; return { controller, 'controller-plug': plug, wavebird, 'wavebird-receiver': buildReceiver(D) }; }

/** The way the cable runs: out of the plug, down to the table, once around a loop, and up to the controller. a, b: the two ends. da, db: which way it leaves them. */
export function cordPath(a, da, b, db) {
  const V = THREE.Vector3, y = 2.2, down = (p, d, far) => { const q = p.clone().addScaledVector(d, far); q.y = y; return q; }, A = down(a, da, 20 + max(0, a.y - y) * 0.75), B = down(b, db, 34 + max(0, b.y - y) * 0.45), u = B.clone().sub(A).setY(0), L = u.length() || 1; u.divideScalar(L); const n = new V(u.z, 0, -u.x), R = 22 * (L > 190 ? -1 : 1), M = A.clone().lerp(B, 0.5), C = M.clone().addScaledVector(n, R), pts = [a.clone(), a.clone().addScaledVector(da, 9), a.clone().addScaledVector(da, 11 + (a.y - y) * 0.42).setY(y + (a.y - y) * 0.5), A.clone().addScaledVector(da, -8), A.clone().addScaledVector(da, 6).addScaledVector(u, 7)];
  if (L > 60) for (let i = 0; i <= 12; i++) { const f = (-90 + i * 30) * DEG; pts.push(C.clone().addScaledVector(u, cos(f) * R + (i / 12 - 0.5) * 10).addScaledVector(n, sin(f) * R).setY(y + (i > 7 ? min((i - 7) / 3, 1) * 4.2 : 0))); }
  pts.push(B.clone().addScaledVector(db, 9).addScaledVector(u, -20), B.clone().addScaledVector(db, -9), b.clone().addScaledVector(db, 13 + (b.y - y) * 0.3).setY(y + (b.y - y) * 0.5), b.clone().addScaledVector(db, 7), b.clone()); return pts.map(p => p.toArray());
}
