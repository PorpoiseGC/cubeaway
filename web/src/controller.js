// The official controllers: the DOL-003 with its cable, which comes apart, and the wireless WaveBird (DOL-004) with its receiver (DOL-005).
// Buttons and sticks sit where the PhobGCC board has them. Everything else is scaled from photos, so expect a millimetre or two of error, more inside (references/SOURCES.md).
import * as THREE from 'three'; import { Part, box, span, cyl, tube, lathe, ext, cut, merge, at, rect, rounded, circle, arcPts, text, raised, fill, wire, join, common, DEG } from './kit.js';
import { solid, pierce, outlines } from './solid.js'; import { cross, bean, moved, body, face, rear, seam, waveSeam, SPOTS, PAD_SCREWS, TRIGGER } from './padbody.js'; import { screwGeometry } from './shell.js'; import { frontInside, backInside, buildPads, buildBoard, buildMotor, buildTrigger, cup, beanCup, padPlate } from './padinside.js'; import { waveBack, waveBoard, waveTrigger, waveWheel, buildDoor, buildCell, doorHole, well, WHEEL, DOOR, LIP, receiverBoard, plugHolder } from './waveinside.js';
const { PI, cos, sin, max, min } = Math, BOUNDS = [-71, 71, -71, 38, -58, 4], GRID = 1.05, WALL = 1.8, LOW = 53.6;
/** Where each controller lies on the table: the middle of its face, seen from above. */
export const PADS = { controller: [-165, 215], wavebird: [165, 215] };
/** Lays a controller on the table, face up with its top toward the console. It is drawn upright and moved here. */
function lay(part, [X, Z]) { const m = new THREE.Matrix4().makeTranslation(X, LOW, Z).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)); (function go(k) { for (const l of k.mats.values()) for (const g of l) g.applyMatrix4(m); k.pivot = new THREE.Vector3(...k.pivot).applyMatrix4(m).toArray(); k.kids.forEach(go); })(part); return part; }

/** Lettering that follows the curve of the face. p: its middle. */
const drape = (g, [px, py], wave, spin = 0) => { if (spin) g.rotateZ(spin); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, face(p.getX(i) + px, p.getY(i) + py, wave) + 0.07); return g; };

// ---- outlines of the controls ----
const zed = (g, from = 44) => [...arcPts(40.7, 0.6, 28 + g, from - g * 2, 103 + g * 2, 26), ...arcPts(40.7, 0.6, 21.5, 103 + g * 2, from - g * 2, 26)];
const eight = (r) => circle(0, 0, r, 8);
const letter = (k, s, [x, y], z, size, mat = 'emboss', spin = 0) => k.print(mat, text(s, size, { weight: 0.17 }), [x, y, z], 'front', spin);

/** Buttons and sticks, the same on both controllers. add(name, pivot) returns the part to fill. sy: how much lower Start is. */
function controls(add, sy = 0) {
  const S = SPOTS, start = [0, sy], k = (n, p, z = 0) => add(n, [...p, z]); let b;
  b = k('a', S.a); b.add('padA', at(cup(8.1, 9.2, [[8.1, 3.4], [7.6, 4.1], [6, 4.5], [0, 4.8]]), [...S.a, 0])); letter(b, 'A', S.a, 4.86, 4.6);
  b = k('b', S.b); b.add('padB', at(cup(5.2, 6.2, [[5.2, 1.9], [4.7, 2.6], [3, 2.95], [0, 3.1]]), [...S.b, 0])); letter(b, 'B', S.b, 3.16, 3.4, 'ink');
  for (const [n, a, spin] of [['x', 13.8, 0], ['y', 105.8, 0]]) { b = k(n, S[n]); b.add('padGrey', ...beanCup(a)); letter(b, n.toUpperCase(), S[n], 5.14, 3.4, 'emboss', spin); }
  b = k('start', start); b.add('padGrey', at(lathe([[0, -6.7], [1.2, -6.7], [1.2, -4], [2.4, -4], [2.4, -7.4], [4, -7.4], [4, -6.4], [3.05, -6.2], [3.05, -0.4], [2.6, 0.1], [0, 0.35]], 'z', 32), [...start, 0]));
  b = k('dpad', S.dpad); b.add('padGrey', ext('z', moved(cross(9, 2.95), S.dpad), -6, 2.9, { bevel: 0.6, crease: 50 }), at(padPlate(), [...S.dpad, 0])); for (let i = 0; i < 4; i++) { const a = i * 90 * DEG, t = fill([[5, -1.5], [7.4, 0], [5, 1.5]].map(([x, y]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)])); b.print('emboss', t, [...S.dpad, 2.94], 'front'); } b.print('emboss', fill(circle(0, 0, 1.7, 24)), [...S.dpad, 2.94], 'front');
  b = k('stick', S.stick, -9); b.add('padGrey', at(lathe([[0, 6.4], [2.25, 6.4], [2.25, -2], [3.2, -2], [3.2, 1.3], [4.6, 1.5], [7.2, 0.2], [9.8, -1.8], [11.4, -4], [12.2, -6.3], [12.6, -6.6], [13.2, -6], [12.2, -3.2], [10.3, -0.7], [7.6, 1.4], [4.8, 2.7], [4.3, 3.4], [4.1, 9.2], [7.6, 9.8], [8.4, 10.6], [8.4, 11.6], [7.9, 12.3], [7.2, 12.4], [6.9, 12.1], [6.1, 12.2], [5.8, 12.6], [5.1, 12.6], [4.8, 12.3], [4, 12.4], [3.7, 12.8], [3, 12.8], [2.7, 12.5], [1.9, 12.6], [1.6, 13], [0, 13]], 'z', 64), [...S.stick, 0]));
  b = k('c-stick', S.c, -9); b.add('padC', at(lathe([[0, 3.6], [2.25, 3.6], [2.25, -2.6], [3.2, -2.6], [3.2, 0.4], [4.6, 0.6], [7.6, -0.7], [9.4, -2.1], [10.8, -4], [11.6, -6.3], [12, -6.6], [12.6, -6], [11.6, -4], [9.9, -1.9], [8, -0.1], [6.4, 1], [5.9, 1.8], [5.8, 5.3], [5.3, 6], [4.4, 6.3], [0, 6.4]], 'z', 56), [...S.c, 0])); letter(b, 'C', S.c, 6.45, 3.6);
}
/** Openings for them: the outline of each, how far down the face is there, and the shallow dish around the control pad. */
const holes = (sy = 0) => { const S = SPOTS; return [circle(...S.a, 8.4, 44), circle(...S.b, 5.5, 36), bean(S.a, 13.8, 3.65), bean(S.a, 105.8, 3.65), moved(cross(9.35, 3.3), S.dpad), moved(eight(11), S.c), circle(0, sy, 3.35, 28)].map((pts, i) => [pts, i === 6 ? -1.5 : i === 4 ? -1.1 : 0]); };
const openings = (sy, from) => [at(cyl(10.9, 6, 'z', 48), [...SPOTS.dpad, 2.95]), at(cyl(11.5, 12, 'z', 48), [...SPOTS.stick, -3]), ...holes(sy).map(([pts]) => ext('z', pts, -12, 9)), ext('z', zed(0.35, from), -13.6, -4.9)];
/** The walls inside those openings, and the dish. */
const sleeves = (sy) => { const grow = (pts) => { const n = pts.length, area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - p[1] * pts[(i + 1) % n][0], 0), w = area > 0 ? 0.7 : -0.7; return pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]; }); };
  return [...holes(sy).map(([pts, top], i) => ext('z', i === 4 ? moved(cross(10.05, 4), SPOTS.dpad) : grow(pts), i === 5 ? -1.3 : -3.4, top - 0.06, { holes: [pts] })), ext('z', circle(...SPOTS.dpad, 11.6, 48), -3, -1.12, { holes: [moved(cross(9.35, 3.3), SPOTS.dpad)] }), at(lathe([[10.9, -1.1], [11.3, 0.02], [10.9, 0.03], [10, -1.1], [10.9, -1.1]], 'z', 48), [...SPOTS.dpad, 0])]; };
/** The raised eight-sided collar around the control stick. */
const collar = () => cut(at(lathe([[8, 0.1], [11.7, 0.1], [11.7, -1.7], [15.9, -1.7], [15.7, 0.1], [12.2, 4.4], [11.5, 4.7], [8, 4.7], [8, 0.1]], 'z', 64), [...SPOTS.stick, 0]), ext('z', moved(eight(10.9), SPOTS.stick), -4, 9));
/** L and R: a finger-shaped roller with a raised lip at each end. */
const trigger = (s, size = 1) => { const [x, y] = TRIGGER.at, a = TRIGGER.z[0] + 0.35, b = TRIGGER.z[1] - 0.35, n = 16, pts = [[0, a], [13.4, a]]; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([11.7 + 2.3 * (1 - t) ** 2.4 + 4.1 * t ** 2.4 - 0.3 * (t === 1), a + 0.6 + (b - a - 0.9) * t]); } pts.push([15.2, b], [0, b]); return at(lathe(pts.map(([r, z]) => [r * size, z]), 'z', 72), [x * s, y, 0]); };

// ---- DOL-003 ----
/** Makes halves of a case as hollow shells: the outside, the inside on a coarser grid, and the rim between them where the halves meet. wave: the WaveBird. The function it returns takes a test for which side of the seam to keep, and which way the rim faces. */
function halves(wave) {
  const meet = wave ? waveSeam : seam, outer = (x, y, z) => body(x, y, z, wave), inner = (x, y, z) => body(x, y, z, wave) + WALL;
  const area = [-72, 72, -72, 38], loop = (d) => outlines((x, y) => body(x, y, meet(x, y), wave) + d, area, 1)[0], out = loop(0), hollow = loop(WALL), rim = (up) => { const g = fill(out, [hollow.toReversed()]), p = g.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, meet(p.getX(n), p.getY(n))); if (!up) { const a = p.array; for (let n = 0; n < a.length; n += 9) for (let c = 0; c < 3; c++) [a[n + 3 + c], a[n + 6 + c]] = [a[n + 6 + c], a[n + 3 + c]]; } g.computeVertexNormals(); return g; };
  const only = { keep: (f) => !f }, half = function* (part, up) { const a = solid([outer, part], BOUNDS, GRID, only); yield; const b = solid([inner, part], BOUNDS, 1.35, { ...only, inward: true }); yield; return merge([a, b, rim(up)]); };
  return half;
}
function* buildDol003() {
  const S = SPOTS, k = new Part('controller', [0, 0, -20]);
  const half = halves(false);
  const exit = at(cyl(4.3, 12, 'y', 28), [0, 33, -11]);
  k.add('padShell', pierce(yield* half((x, y, z) => seam(x, y) - z, false), [...openings(), exit.clone()]), ...sleeves(), collar());
  k.print('padShellInk', drape(text('NINTENDO', 2.5, { weight: 0.19, gap: 0.62 }), [0, 25.4]), [0, 25.4, 0], 'front').print('padShellInk', drape(text('GAMECUBE', 3.3, { weight: 0.3, gap: 0.2 }), [0, 21.2]), [0, 21.2, 0], 'front').print('padShellInk', drape(text('START/PAUSE', 2, { weight: 0.15, gap: 0.2 }), [0, 6.6]), [0, 6.6, 0], 'front');
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) { const a = z + 2.4, b = min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => face(x + 3 * cos(i * PI / 4), y + 3 * sin(i * PI / 4)))) - WALL + 0.5; k.add('padShell', at(tube(2.9, 1.2, b - a, 'z', 24), [x * s, y, (a + b) / 2])); }
  const parts = {}, add = (n, p) => { const c = parts[n] = k.child(new Part(`controller-${n}`, p)); return c; }; controls(add);
  const z = add('z', [44, 25, -9]); z.add('padZ', ext('z', zed(0), -13.2, -5.4, { bevel: 0.8, crease: 50 })); letter(z, 'Z', [46.4, 26], -5.34, 2.6, 'ink');
  yield; frontInside(k); buildPads(add('pads', [40, 0, -8])); yield; const b = add('board', [0, 6, -10]); buildBoard(b); buildMotor(b.child(new Part('controller-motor', [0, 16, -25])));
  yield; // the back half, with the triggers in it
  const back = add('back', [0, 0, -30]), pocket = [-1, 1].map(s => at(cyl(TRIGGER.r, TRIGGER.z[1] - TRIGGER.z[0], 'z', 64), [TRIGGER.at[0] * s, TRIGGER.at[1], (TRIGGER.z[0] + TRIGGER.z[1]) / 2])), bores = [];
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) bores.push(at(cyl(2.7, 40, 'z', 28), [x * s, y, z - 20]), at(cyl(1.5, 20, 'z', 20), [x * s, y, z + 10.1]));
  // the wall of each screw hole, down to wherever the outside of the case is on that side
  const lining = (cx, cy, z) => { const n = 40, p = [], at2 = (i) => { const a = i / n * 2 * PI, x = cx + 2.7 * cos(a), y = cy + 2.7 * sin(a); let e = z; while (e > -58 && body(x, y, e - 0.2) < 0) e -= 0.2; return [x, y, e]; }; for (let i = 0; i < n; i++) { const a = at2(i), b = at2(i + 1), A = [a[0], a[1], z], C = [b[0], b[1], z]; p.push(...A, ...C, ...b, ...A, ...b, ...a, ...A, ...b, ...C, ...A, ...a, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', lining(x * s, y, z));
  back.add('padShell', pierce(yield* half((x, y, z) => z - seam(x, y), true), [...pocket, ...bores, exit, ext('z', zed(0.35), -13.6, -4.9)])); for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', at(tube(3.7, 1.5, 2.2, 'z', 28), [x * s, y, z + 1.1]), at(tube(3.7, 2.72, y < -40 ? 9 : 2.2, 'z', 28), [x * s, y, z - (y < -40 ? 4.5 : 1.1)]));
  back.print('padShellInk', text('Controller\nDOL-003', 1.9, { weight: 0.16 }), [-21.6, -32.4, -16.04], 'back').print('padShellInk', text('NINTENDO', 1.6, { gap: 0.5 }), [-21.6, -24.6, -16.04], 'back').print('padShellInk', text('GAMECUBE', 2.1, { weight: 0.24, gap: 0.2 }), [-21.6, -27.6, -16.04], 'back').print('padShellInk', text('Nintendo', 2.5, { weight: 0.2, gap: 0.2 }), [21.6, -29, -16.04], 'back').print('padShellInk', fill(rect(-9.8, 9.8, -2.6, 2.6, 2.6, 8), [rect(-9.3, 9.3, -2.1, 2.1, 2.1, 8).reverse()]), [21.6, -29, -16.04], 'back');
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
/** Lettering on the back of a WaveBird, following its curve. */
const drapeBack = (g, [px, py]) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.07 - rear(px - p.getX(i), py + p.getY(i), true)); return g; };
/** Squeezes or stretches lettering to a width. */
const wide = (g, w) => { g.computeBoundingBox(); return g.scale(w / (g.boundingBox.max.x - g.boundingBox.min.x), 1, 1); };
/** A thin line along the surface. */
const crease = (pts, r = 0.17, closed = true) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', 0.1), pts.length * 2, r, 5, closed);
/** Its eight screws: across, up, and how deep the head sits. */
const WAVE_SCREWS = [[24.8, 25, -26], [34.9, -17, -24], [24.6, -46, -26], [58.5, -52, -34]];
function* buildWaveBird() {
  const SCREWS = WAVE_SCREWS.map(([x, y, z]) => [x, y, max(z, rear(x, y, true) + 3)]), sy = -8.1, k = new Part('wavebird', [0, 0, -20]), T = TRIGGER, W = (x, y) => body(x, y, waveSeam(x, y), true), half = halves(true), both = (f) => [-1, 1].flatMap(s => SCREWS.map(([x, y, z]) => f(x * s, y, z)));
  const slot = rounded(rect(-2.45, 2.45, -37.9, -30.1), 2.4, 8), lamp = rect(-1.45, 1.45, -46.2, -43.3);
  k.add('wavebird', pierce(yield* half((x, y, z) => waveSeam(x, y) - z, false), [...openings(sy, 57), ext('z', slot, -6, 2), ext('z', lamp, -5, 2)]), ...sleeves(sy), collar());
  k.add('wavebird', ext('z', rounded(rect(-3.1, 3.1, -38.6, -29.4), 3, 8), -5.4, -2.4, { holes: [slot] })); yield;
  both((x, y, z) => { const a = z + 2.4, b = min(...circle(x, y, 3, 8).map(q => face(...q, true))) - WALL + 0.5; k.add('wavebird', at(tube(2.9, 1.2, b - a, 'z', 24), [x, y, (a + b) / 2])); }); frontInside(k, { mat: 'wavebird', sy, screws: SCREWS });
  yield; const S = SPOTS, print = (mat, str, size, w, y, o) => k.print(mat, drape(wide(text(str, size, o), w), [0, y], true), [0, y, 0], 'front');
  print('wavebirdInk', 'NINTENDO', 2.8, 31.8, 23.5, { weight: 0.17, gap: 0.62 }); print('wavebirdInk', 'GAMECUBE', 3.3, 32.4, 19.4, { weight: 0.2, gap: 0.2 }); for (const [str, h, w, y] of [['START/PAUSE', 2.1, 15.5, -1.6], ['ON', 1.9, 2.8, -28.2], ['OFF', 1.9, 3.5, -39.8], ['POWER', 1.9, 6.9, -48.1]]) print('wavebirdInk', str, h, w, y, { weight: 0.18, gap: 0.2 });
  [...'WAVEBIRD'].forEach((c, i) => { const x = [-17.6, -12.8, -7.8, -2.8, 3.3, 7.9, 12.9, 18][i], a = Math.asin(x / 65), q = [x, 8.4 - 65 * cos(a)]; k.print('wavebirdInk', drape(at(text(c, 2, { weight: 0.18 }).scale(1.25, 1, 1), [0, 0, 0]), q, true, a), [...q, 0], 'front'); });
  yield; const add = (n, p) => k.child(new Part(`wavebird-${n}`, p)); controls(add, sy); yield;
  add('z', [44, 25, -9]).add('padZ', ext('z', zed(0, 57), -13.2, -5.4, { bevel: 0.8, crease: 50 }));
  add('switch', [0, -32.6, -2]).add('padGrey', at(lathe([[0, -3.4], [2.1, -3.4], [2.1, 0.2], [1.8, 0.6], [0, 0.7]], 'z', 32), [0, -35.6, -1.6]), span(-3.6, 3.6, -41.4, -29.8, -6.3, -5.5, 0.2), span(-1.6, 1.6, -36.8, -34.4, -6, -4.8)); k.add('padLight', ext('z', lamp, -4.4, -2.5));
  { const l = outlines(W, [-72, 72, -72, 38], 1)[0]; k.add('padCarbon', crease(l.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, waveSeam(x, y)]), 0.09)); }
  yield; buildPads(add('pads', [40, 0, -8]), sy); yield; const board = add('board', [0, 6, -10]); yield* waveBoard(board, sy); yield; waveWheel(board.child(new Part('wavebird-wheel', [...WHEEL.at, -23.2])));
  yield; // the back half, with the batteries, their door and the triggers in it
  const back = add('back', [0, 0, -30]), pocket = [-1, 1].map(s => common(at(cyl(13.4, T.z[1] - T.z[0], 'z', 64), [T.at[0] * s, T.at[1], (T.z[0] + T.z[1]) / 2]), span(-90, 90, 9, 60, -90, 0)));
  back.add('wavebird', pierce(yield* half((x, y, z) => z - waveSeam(x, y), true), [...pocket, ...both((x, y, z) => at(cyl(2.4, 40, 'z', 28), [x, y, z - 20])), ext('z', zed(0.35, 57), -13.6, -4.9), ext('z', DOOR, -60, LIP), span(-8.2, 8.2, 22.8, 27.4, -60, -34), at(cyl(WHEEL.r + 0.6, 5, 'z', 64), [...WHEEL.at, -22.9])]), doorHole());
  yield; both((x, y, z) => { const deep = max(z - max(...circle(x, y, 3.6, 8).map(q => rear(...q, true))) - 1, 2.2); back.add('wavebird', well(circle(x, y, 2.4, 40), z), at(tube(3.6, 1.2, 2, 'z', 28), [x, y, z + 1]), at(tube(3.6, 2.42, deep, 'z', 28), [x, y, z - deep / 2])); });
  yield; const cz = rear(0, 21.5, true) + 7, deep = (y0, y1) => max(rear(8, y0, true), rear(8, y1, true), rear(0, y1, true)) + 0.1; back.add('padCarbon', span(-8.4, 8.4, 22.4, 27.6, max(cz, deep(27, 27.6) + 1), max(cz, deep(27, 27.6) + 1) + 0.4)); for (let i = 0; i < 10; i++) { const y = 22.5 + i * 0.5; for (const s of [-1, 1]) back.add('wavebird', at(box(0.4, 0.5, max(cz + 1.5 - deep(y, y + 0.5), 0.2)), [s * 8.35, y + 0.25, (cz + 1.5 + deep(y, y + 0.5)) / 2])); } back.add('wavebird', span(-8.4, 8.4, 27.3, 27.7, deep(27.3, 27.7), cz + 1.5), span(-8.4, 8.4, 22.4, 22.8, deep(22.4, 22.8), cz + 1.5)); waveBack(back);
  yield; const door = back.child(new Part('wavebird-door', [0, -49, -46])); yield* buildDoor(door); door.add('wavebird', span(-5, 5, 22, 26, deep(25, 26) + 0.6, deep(25, 26) + 2.2, 0.5));
  const b = (g, p) => door.print('wavebirdInk', drapeBack(g, p), [...p, 0], 'back'); b(wide(text('Nintendo', 3.4, { weight: 0.2, gap: 0.2 }), 19.5), [0, -16.2]); b(fill(rounded(rect(-12.5, 12.5, -3, 3), 3, 8), [rounded(rect(-12, 12, -2.5, 2.5), 2.5, 8).reverse()]), [0, -16.2]); b(wide(text('NINTENDO', 1.9, { gap: 0.5 }), 20), [2.5, -41.4]); b(wide(text('GAMECUBE', 2.4, { weight: 0.16, gap: 0.2 }), 20), [2.5, -44.4]);
  yield; [1, -1].forEach((s, i) => buildCell(back.child(new Part(`wavebird-cell-${i + 1}`, [7.4 * s, -13.5, -37.3])), 7.4 * s, s > 0)); for (const s of [-1, 1]) { waveTrigger(back, s, trigger(s, 0.83), letter); yield; }
  let i = 0; for (const [x, y, z] of SCREWS) for (const s of [-1, 1]) k.child(new Part(`screw-wavebird-${++i}`, [x * s, y, z])).add('screw', at(screwGeometry({ head: 2.1, headHeight: 1.4, thread: 1, length: 7, kind: 'triwing' }), [x * s, y, z], [-PI / 2, 0, 0]));
  // the small print under the front edge
  const under = (str, z) => { const g = wide(text(str, 1.25, { gap: 0.25 }), str.length * 1.02), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = z + p.getY(i); let y = -64; while (body(x, y, zz, true) > 0) y += 0.05; p.setXYZ(i, x, y - 0.06, zz); } g.computeVertexNormals(); k.add('wavebirdInk', g); }; under('MODEL NO. DOL-004', -7.4); under('BATTERY: R6 OR LR6 (AA) 1.5V X2', -10); under('MADE IN CHINA', -12.6);
  return lay(k, PADS.wavebird);
}
/** The receiver, in port 2: a plain box that hangs up past the top of the front panel, with a black back shaped to lie against the panel's curve. The channel wheel shows through a step near the bottom. Size and depths are solved from a photo (tools/measure/wavebird.mjs). */
function buildReceiver(D) {
  const x = D.ports.x[1], y = D.ports.y, k = new Part('wavebird-receiver', [x, y, 104]), top = y + 45.4, low = top - 59.9, end = top - 66.2, w = 14.4, t = 11.6, back = 90, front = back + 23.4, hub = [x, low + 8.9], V = 1.3;
  // the grey shell: hollow from behind, with a round pocket the wheel drops into, which is open to the front below an arc
  let s = join(ext('z', rounded(rect(x - w, x + w, low, top), 1.1, 5), back + 0.45, front, { bevel: 0.7 }), ext('z', rounded(rect(x - t, x + t, end, low + 3), 1.1, 5), back + 0.45, front - 7, { bevel: 0.7 }));
  s = cut(s, at(cyl(15, 7, 'z', 96), [x, low + 3.4 - 15, front - 1.9])); s = cut(s, span(x - 7, x + 7, end - 2, end + 1.1, back - 1, back + 9));
  s = cut(s, ext('z', rounded([[x - t + V, end + V], [x + t - V, end + V], [x + t - V, low + V], [x + w - V, low + V], [x + w - V, top - V], [x - w + V, top - V], [x - w + V, low + V], [x - t + V, low + V]], 0.5), back - 1, front - 7.4)); s = cut(s, span(x - w + V, x + w - V, low + 20.6, top - V, back - 1, front - 1.5)); s = cut(s, at(cyl(11, 7.2, 'z', 80), [...hub, front - 5.1])); k.add('padGrey', s);
  for (const q of [-1, 1]) { k.add('padGrey', at(tube(2, 0.8, 11, 'z', 24), [x + q * 6, end + 3.4, front - 13.8])); for (const b of [24, 30, 36]) k.add('padGrey', span(x + q * 12.6 - 0.6, x + q * 12.6 + 0.6, low + b - 0.4, low + b + 0.4, back + 4, front - 1.6)); for (const b of [4, 10]) k.add('padGrey', span(x + q * b - 0.4, x + q * b + 0.4, top - 4, top - 1.2, back + 6, front - 1.6)); }
  k.add('clear', span(x - 1.5, x + 1.5, top - 12.6, top - 9.6, front - 6.4, front - 0.06, 0.2)); k.add('padGrey', span(x - 6, x + 6, top - 13.6, top - 13, front - 5, front - 1.4), span(x - 6, x + 6, top - 9.2, top - 8.6, front - 5, front - 1.4)); // carries the light to the front
  // the back: a plate, and a block that follows the panel, with an arched top and a hole for the plug
  const lie = [[end + 0.6, 80.8], [y - 8, 81], [y, 80.8], [y + 8, 79.4], [y + 14, 78.1], [y + 20, 76.9], [y + 30.4, 76.7]], bk = k.child(new Part('wavebird-receiver-back', [x, y, 86])), at2 = [-1, 1].map(q => [x + q * 6, end + 3.4]), bore = at(cyl(8.3, 40, 'z', 56), [x, y, 85]);
  bk.add('plastic', cut(ext('z', rounded([[x - t + 1, end + 1.2], [x + t - 1, end + 1.2], [x + t - 1, low + 0.8], [x + w - 1.2, low + 1.2], [x + w - 1.2, top - 1.2], [x - w + 1.2, top - 1.2], [x - w + 1.2, low + 1.2], [x - t + 1, low + 0.8]], 0.6), back - 1, back + 0.4), bore.clone(), ...at2.map(p => at(cyl(1, 8, 'z', 20), [...p, back]))));
  bk.add('plastic', cut(common(ext('x', [...lie.map(([b, z]) => [z, b]), [back, y + 30.4], [back, end + 0.6]], x - 13, x + 13), ext('z', rounded([[x - 9.4, end + 1.2], [x + 9.4, end + 1.2], [x + 9.4, low + 0.6], [x + 11.4, low + 1.4], [x + 11.4, y + 30.2], [x - 11.4, y + 30.2], [x - 11.4, low + 1.4], [x - 9.4, low + 0.6]], [1, 1, 0.6, 0.6, 8, 8, 0.6, 0.6], 8), 70, back)), bore, ...at2.map(p => at(cyl(2.5, 8, 'z', 28), [...p, 79.4])), ...at2.map(p => at(cyl(1, 20, 'z', 20), [...p, 90]))));
  bk.add('plastic', cut(ext('z', rounded(rect(x - 12.2, x + 12.2, low + 2.2, top - 2.4), 0.6), back + 0.3, back + 3), ext('z', rounded(rect(x - 11.2, x + 11.2, low + 3.4, top - 3.4), 0.6), back, back + 4), span(x - 14, x + 14, y - 13, y + 11, back + 0.4, back + 5))); for (const b of [19, 23, 27]) bk.add('plastic', span(x - 11.4, x + 11.4, y + b, y + b + 0.7, back + 0.3, back + 1.6)); // a lip and three ribs
  at2.forEach((p, i) => k.child(new Part(`screw-receiver-${i + 1}`, [...p, 82.6])).add('screw', at(screwGeometry({ head: 1.9, headHeight: 1, thread: 0.9, length: 16, kind: 'triwing' }), [...p, 82.6], [-PI / 2, 0, 0])));
  const pl = bk.child(new Part('wavebird-receiver-plug', [x, y, 84])); metalEnd(pl, x, y); pl.add('padGrey', at(cyl(8.2, 15.4, 'z', 56), [x, y, 82.7])); plugHolder(pl, x, y, back + 0.45).forEach((p, i) => bk.child(new Part(`screw-plughold-${i + 1}`, p)).add('brass', at(screwGeometry({ head: 1.7, headHeight: 1.1, thread: 0.8, length: 4 }), p, [PI / 2, 0, 0])));
  receiverBoard(k.child(new Part('wavebird-receiver-board', [x, y, 100])), x, low - 3.4, hub[1], front - 13.2);
  // the wheel turns in steps, and the number at the bottom is the channel
  const c = k.child(new Part('wavebird-channel', [...hub, front - 3])); c.add('plastic', cut(at(cyl(10.2, 3, 'z', 64), [...hub, front - 3.5]), at(cyl(3, 4, 'z', 32), [...hub, front - 4.6]))); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; c.add('plastic', at(box(0.8, 0.8, 3), [hub[0] + 10.25 * cos(a), hub[1] + 10.25 * sin(a), front - 3.5], [0, 0, a + PI / 4])); }
  for (let i = 0; i < 16; i++) { const a = -PI / 2 + i * PI / 8; c.print('inkGrey', text(String(i + 1), 1.7), [hub[0] + 8 * cos(a), hub[1] + 8 * sin(a), front - 1.97], 'front', a + PI / 2); }
  const mould = (str, size, width, b, weight) => k.print('emboss', raised(str, size, width, 0.16, weight), [x, b, front - 0.02], 'front'); mould('RECEIVE', 1.8, 8.9, top - 6.5); mould('NINTENDO', 1.7, 22.2, top - 37.4, 0.16); mould('GAMECUBE', 2.8, 23.3, top - 40.8, 0.2); mould('CHANNEL', 1.8, 10.1, top - 52.9);
  k.print('embossDark', fill([[x - 1.1, low - 3.6], [x + 1.1, low - 3.6], [x, low - 1.6]]), [0, 0, front - 6.96], 'front'); k.print('padLight', fill(rect(x - 1.7, x + 1.7, top - 12.8, top - 9.4)), [0, 0, front + 0.03], 'front'); return k;
}
/** Builds in short slices: it yields after each one, so a page can carry on drawing in between. */
export function* buildControllers(D) { const controller = yield* buildDol003(); yield; const plug = buildPlug(D); yield; const wavebird = yield* buildWaveBird(); yield; return { controller, 'controller-plug': plug, wavebird, 'wavebird-receiver': buildReceiver(D) }; }

/** The way the cable runs: out of the plug, down to the table, once around a loop, and up to the controller. a, b: the two ends. da, db: which way it leaves them. */
export function cordPath(a, da, b, db) {
  const V = THREE.Vector3, y = 2.2, down = (p, d, far) => { const q = p.clone().addScaledVector(d, far); q.y = y; return q; }, A = down(a, da, 20 + max(0, a.y - y) * 0.75), B = down(b, db, 34 + max(0, b.y - y) * 0.45), u = B.clone().sub(A).setY(0), L = u.length() || 1; u.divideScalar(L); const n = new V(u.z, 0, -u.x), R = 22 * (L > 190 ? -1 : 1), M = A.clone().lerp(B, 0.5), C = M.clone().addScaledVector(n, R), pts = [a.clone(), a.clone().addScaledVector(da, 9), a.clone().addScaledVector(da, 11 + (a.y - y) * 0.42).setY(y + (a.y - y) * 0.5), A.clone().addScaledVector(da, -8), A.clone().addScaledVector(da, 6).addScaledVector(u, 7)];
  if (L > 60) for (let i = 0; i <= 12; i++) { const f = (-90 + i * 30) * DEG; pts.push(C.clone().addScaledVector(u, cos(f) * R + (i / 12 - 0.5) * 10).addScaledVector(n, sin(f) * R).setY(y + (i > 7 ? min((i - 7) / 3, 1) * 4.2 : 0))); }
  pts.push(B.clone().addScaledVector(db, 9).addScaledVector(u, -20), B.clone().addScaledVector(db, -9), b.clone().addScaledVector(db, 13 + (b.y - y) * 0.3).setY(y + (b.y - y) * 0.5), b.clone().addScaledVector(db, 7), b.clone()); return pts.map(p => p.toArray());
}
