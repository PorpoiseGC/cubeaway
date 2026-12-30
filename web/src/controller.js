// The official controllers: the DOL-003 with its cable, which comes apart, and the wireless WaveBird (DOL-004) with its receiver (DOL-005).
// The cases, their openings and their screws follow Wesk's 3D scans to about 0.2 mm. The buttons, sticks and triggers, and everything inside, are scaled from photos, so expect a millimetre or two of error there (references/SOURCES.md).
import * as THREE from 'three'; import { Part, box, span, cyl, tube, lathe, ext, cut, merge, at, rect, rounded, circle, arcPts, fill, wire, join, common, DEG } from './kit.js';
import { words, ink, moulded, label, wordmark, emblem, nintendo } from './letters.js';
import { solid, pierce, outlines } from './solid.js'; import { cross, bean, moved, plane, body, face, rear, seam, waveSeam, SPOTS, PAD_SCREWS, TRIGGER, slot } from './padbody.js'; import { screwGeometry } from './shell.js'; import { frontInside, backInside, buildPads, buildBoard, buildMotor, buildTrigger, cup, beanCup, padPlate, SINK, CORD } from './padinside.js'; import { waveBack, waveBoard, waveTrigger, waveWheel, buildDoor, buildCell, doorHole, well, WHEEL, DOOR, LIP, receiverBoard, plugHolder } from './waveinside.js';
const { PI, cos, sin, max, min } = Math, BOUNDS = [-73.6, 73.6, -71, 39, -58, 4], GRID = 1.05, WALL = 1.8;
/** Where each controller lies on the table: the middle of its face, seen from above. */
export const LOW = 53.6, PADS = { controller: [-165, 215], wavebird: [165, 215] };
/** Lays a controller on the table, face up with its top toward the console. It is drawn upright and moved here. */
function lay(part, [X, Z]) { const m = new THREE.Matrix4().makeTranslation(X, LOW, Z).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)); (function go(k) { for (const l of k.mats.values()) for (const g of l) g.applyMatrix4(m); k.pivot = new THREE.Vector3(...k.pivot).applyMatrix4(m).toArray(); k.kids.forEach(go); })(part); return part; }

/** Lettering that follows the curve of the face. p: its middle. */
const drape = (g, [px, py], wave, spin = 0) => { if (spin) g.rotateZ(spin); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, face(p.getX(i) + px, p.getY(i) + py, wave) + 0.07); return g; };

// ---- outlines of the controls ----
/** Z follows the edge of the case, which is further out at its left end. */
const zed = (g, from = 53) => [...Array.from({ length: 27 }, (_, i) => { const t = i / 26, a = (from - g * 2 + (103 - from + g * 4) * t) * DEG, r = 24.6 + 4.2 * t + 1.6 * sin(PI * t) ** 0.7 + g; return [40.7 + r * cos(a), 0.6 + r * sin(a)]; }), ...arcPts(40.7, 0.6, 21.5, 103 + g * 2, from - g * 2, 26)];
const eight = (r) => circle(0, 0, r, 8);
const letter = (k, s, [x, y], z, size, mat = 'emboss', spin = 0) => k.print(mat, words(s, size), [x, y, z], 'front', spin);

/** Buttons and sticks, the same on both controllers. add(name, pivot) returns the part to fill. sy: how much lower Start is. */
function controls(add, sy = 0, wave) {
  const S = SPOTS, start = [0, sy], up = (p, r) => plane(p, r, wave)(...p), lifted = (pts, h) => pts.map(([r, z]) => [r, z + h]), [ha, hb, hx, hy, hs] = [up(S.a, 9.4), up(S.b, 6.6), up(S.x, 7.5), up(S.y, 7.5), up(start, 5)], k = (n, p, z = 0) => add(n, [...p, z]); let b;
  b = k('a', S.a); b.add('padA', at(cup(8.1, 8.4, lifted([[8.1, 3.4], [7.6, 4.1], [6, 4.5], [0, 4.8]], ha)), [...S.a, 0])); letter(b, 'A', S.a, 4.86 + ha, 4.1);
  b = k('b', S.b); b.add('padB', at(cup(5.2, 6.2, lifted([[5.2, 1.9], [4.7, 2.6], [3, 2.95], [0, 3.1]], hb)), [...S.b, 0])); letter(b, 'B', S.b, 3.16 + hb, 3.4, 'ink');
  for (const [n, h] of [['x', hx], ['y', hy]]) { b = k(n, S[n]); b.add('padGrey', ...beanCup(n, h)); letter(b, n.toUpperCase(), S[n], 5.14 + h, 4); }
  b = k('start', start); b.add('padGrey', at(lathe([[0, -6.7 + SINK], [1.2, -6.7 + SINK], [1.2, -4], [2.4, -4], [2.4, -7.4 + SINK], [4, -7.4 + SINK], [4, -6.4 + SINK], [3.05, -6.2 + SINK], [3.05, 1.1 + hs], [2.6, 1.6 + hs], [0, 1.85 + hs]], 'z', 32), [...start, 0]));
  b = k('dpad', S.dpad); b.add('padGrey', ext('z', moved(cross(9, 2.95), S.dpad), -6 + SINK, 2.9, { bevel: 0.6, crease: 50 }), at(padPlate(), [...S.dpad, SINK])); for (let i = 0; i < 4; i++) { const a = i * 90 * DEG, t = fill([[5, -1.5], [7.4, 0], [5, 1.5]].map(([x, y]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)])); b.print('emboss', t, [...S.dpad, 2.94], 'front'); } b.print('emboss', fill(circle(0, 0, 1.7, 24)), [...S.dpad, 2.94], 'front');
  b = k('stick', S.stick, -9); b.add('padGrey', at(lathe([[0, 6.4], [2.25, 6.4], [2.25, -2], [3.2, -2], [3.2, 1.3], [4.6, 1.5], [7.2, 0.2], [9.8, -1.8], [11.4, -4], [12.2, -6.3], [12.6, -6.6], [13.2, -6], [12.2, -3.2], [10.3, -0.7], [7.6, 1.4], [4.8, 2.7], [4.3, 3.4], [4.1, 9.2], [7.6, 9.8], [8.4, 10.6], [8.4, 11.6], [7.9, 12.3], [7.2, 12.4], [6.9, 12.1], [6.1, 12.2], [5.8, 12.6], [5.1, 12.6], [4.8, 12.3], [4, 12.4], [3.7, 12.8], [3, 12.8], [2.7, 12.5], [1.9, 12.6], [1.6, 13], [0, 13]], 'z', 64), [...S.stick, 0]));
  b = k('c-stick', S.c, -9); b.add('padC', at(lathe([[0, 3.6], [2.25, 3.6], [2.25, -2.6], [3.2, -2.6], [3.2, 0.4], [4.6, 0.6], [7.6, -0.7], [9.4, -2.1], [10.4, -4], [11.2, -6.3], [11.6, -6.6], [12.2, -6], [11.1, -4], [9.5, -1.9], [8, -0.1], [6.4, 1], [5.9, 1.8], [5.8, 5.3], [5.3, 6], [4.4, 6.3], [0, 6.4]], 'z', 56), [...S.c, 0])); letter(b, 'C', S.c, 6.45, 3.6);
}
/** Openings for them: the outline of each, how far down the face is there, and the shallow dish around the control pad. */
const holes = (sy = 0) => { const S = SPOTS; return [circle(...S.a, 8.4, 44), circle(...S.b, 5.5, 36), bean('x'), bean('y'), moved(cross(9.35, 3.3), S.dpad), moved(eight(11), S.c), circle(0, sy, 3.35, 28)].map((pts, i) => [pts, i === 4 ? -1.1 : 0]); };
const openings = (sy, from) => [at(cyl(10.9, 10, 'z', 48), [...SPOTS.dpad, 1]), at(cyl(11.5, 12, 'z', 48), [...SPOTS.stick, -3]), ...holes(sy).map(([pts]) => ext('z', pts, -12, 9)), ext('z', zed(0.35, from), -13.6, -4.9)];
/** The walls inside those openings, and the dish. */
const sleeves = (sy, wave) => { const S = SPOTS, spots = [[S.a, 9.4], [S.b, 6.6], [S.x, 7.5], [S.y, 7.5], [S.dpad, 12.5], [S.c, 12], [[0, sy || 0], 5]].map(([p, r]) => plane(p, r, wave)), sit = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + f(p.getX(i), p.getY(i))); return g; }, grow = (pts) => { const n = pts.length, area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - p[1] * pts[(i + 1) % n][0], 0), w = area > 0 ? 0.7 : -0.7; return pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]; }); };
  return [...holes(sy).map(([pts, top], i) => sit(ext('z', i === 4 ? moved(cross(10.05, 4), SPOTS.dpad) : grow(pts), i === 5 ? -1.3 : i === 6 ? -2.2 : -3.4, top - 0.06, { holes: [pts] }), spots[i])), ...[ext('z', circle(...SPOTS.dpad, 11.6, 48), -3, -1.12, { holes: [moved(cross(9.35, 3.3), SPOTS.dpad)] }), at(lathe([[10.9, -1.1], [11.3, 0.02], [10.9, 0.03], [10, -1.1], [10.9, -1.1]], 'z', 48), [...SPOTS.dpad, 0])].map(g => sit(g, spots[4]))]; };
/** The raised eight-sided collar around the control stick. */
const collar = () => cut(at(lathe([[8, 0.1], [11.7, 0.1], [11.7, -1.7], [17, -1.7], [17, -0.4], [16.4, 0.3], [15.2, 1.5], [14.5, 2.2], [13.8, 2.9], [13, 3.6], [12.2, 4.15], [11.7, 4.42], [11.1, 4.45], [8, 4.45], [8, 0.1]], 'z', 64), [...SPOTS.stick, 0]), ext('z', moved(eight(10.9), SPOTS.stick), -4, 9));
/** L and R: a finger-shaped roller with a raised lip at each end. */
const trigger = (s, size = 1) => { const [x, y] = TRIGGER.at, a = TRIGGER.z[0] + 0.35, b = TRIGGER.z[1] - 0.35, n = 16, pts = [[0, a], [13.4, a]]; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([11.7 + 2.3 * (1 - t) ** 2.4 + 4.1 * t ** 2.4 - 0.3 * (t === 1), a + 0.6 + (b - a - 0.9) * t]); } pts.push([15.2, b], [0, b]); return at(lathe(pts.map(([r, z]) => [r * size, z]), 'z', 72), [x * s, y, 0]); };

/** The openings for the triggers, through the top edge. */
const pockets = () => [-1, 1].map(s => ext('y', slot(s), 4, 45));

// ---- DOL-003 ----
/** Makes halves of a case as hollow shells: the outside, the inside on a coarser grid, and the rim between them where the halves meet. wave: the WaveBird. The function it returns takes a test for which side of the seam to keep, and which way the rim faces. */
function halves(wave) {
  const meet = wave ? waveSeam : seam, outer = (x, y, z) => body(x, y, z, wave), inner = (x, y, z) => body(x, y, z, wave) + WALL;
  const area = [-72, 72, -72, 38], loop = (d) => outlines((x, y) => body(x, y, meet(x, y), wave) + d, area, 1)[0], out = loop(0), hollow = loop(WALL), rim = (up) => { const g = fill(out, [hollow.toReversed()]), p = g.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, meet(p.getX(n), p.getY(n))); if (!up) { const a = p.array; for (let n = 0; n < a.length; n += 9) for (let c = 0; c < 3; c++) [a[n + 3 + c], a[n + 6 + c]] = [a[n + 6 + c], a[n + 3 + c]]; } g.computeVertexNormals(); return g; };
  // a lip on the front half that reaches a little way into the back one, just under the surface. It closes the hairline between them
  const lip = () => { const l = loop(0.14), turn = l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, P = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], [u, v] = turn ? [p, q] : [q, p], e = (r, d) => [r[0], r[1], meet(...r) + d]; P.push(...e(u, -0.4), ...e(v, -0.4), ...e(v, 0.4), ...e(u, -0.4), ...e(v, 0.4), ...e(u, 0.4)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  const only = { keep: (f) => !f }, half = function* (part, up) { const a = solid([outer, part], BOUNDS, GRID, only); yield; const b = solid([inner, part], BOUNDS, 1.35, { ...only, inward: true }); yield; return merge([a, b, rim(up), ...(up ? [] : [lip()])]); };
  return half;
}
function* buildDol003() {
  const S = SPOTS, k = new Part('controller', [0, 0, -20]);
  const half = halves(false);
  const exit = at(lathe([[0, 27], [2.9, 27], [2.9, 31.9], [5.65, 31.9], [5.65, 33.3], [4.35, 33.3], [4.35, 40], [0, 40]], 'y', 36), [0, 0, CORD]);
  k.add('padShell', pierce(yield* half((x, y, z) => seam(x, y) - z, false), [...openings(), exit.clone()]), ...sleeves(0), collar());
  k.print('padShellInk', drape(ink(wordmark(32.4), 1.5), [0, 22.9]), [0, 22.9, 0], 'front').print('padShellInk', drape(words('START/PAUSE', 2.1, { width: 15.5 }, 1.5), [0, 6.6]), [0, 6.6, 0], 'front');
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) { const a = z + 2.4, b = min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => face(x + 3 * cos(i * PI / 4), y + 3 * sin(i * PI / 4)))) - WALL + 0.5; k.add('padShell', at(tube(2.9, 1.2, b - a, 'z', 24), [x * s, y, (a + b) / 2])); }
  const parts = {}, add = (n, p) => { const c = parts[n] = k.child(new Part(`controller-${n}`, p)); return c; }; controls(add);
  const z = add('z', [44, 25, -9]); z.add('padZ', ext('z', zed(0), -13.2, -5.4, { bevel: 0.8, crease: 50 })); letter(z, 'Z', [46.4, 26], -5.34, 2.6, 'ink');
  yield; frontInside(k); buildPads(add('pads', [40, 0, -8])); yield; const b = add('board', [0, 6, -10]); buildBoard(b); buildMotor(b.child(new Part('controller-motor', [0, 16, -25])));
  yield; // the back half, with the triggers in it
  const back = add('back', [0, 0, -30]), pocket = pockets(), bores = [];
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) bores.push(at(cyl(2.7, 40, 'z', 28), [x * s, y, z - 20]), at(cyl(1.5, 20, 'z', 20), [x * s, y, z + 10.1]));
  // the wall of each screw hole, down to wherever the outside of the case is on that side
  const lining = (cx, cy, z) => { const n = 40, p = [], at2 = (i) => { const a = i / n * 2 * PI, x = cx + 2.7 * cos(a), y = cy + 2.7 * sin(a); let e = z; while (e > -58 && body(x, y, e - 0.2) < 0) e -= 0.2; return [x, y, e]; }; for (let i = 0; i < n; i++) { const a = at2(i), b = at2(i + 1), A = [a[0], a[1], z], C = [b[0], b[1], z]; p.push(...A, ...C, ...b, ...A, ...b, ...a, ...A, ...b, ...C, ...A, ...a, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', lining(x * s, y, z));
  back.add('padShell', pierce(yield* half((x, y, z) => z - seam(x, y), true), [...pocket, ...bores, exit, ext('z', zed(0.35), -13.6, -4.9)])); for (const s of [-1, 1]) for (const [x, y, z] of PAD_SCREWS) back.add('padShell', at(tube(3.7, 1.5, 2.2, 'z', 28), [x * s, y, z + 1.1]), at(tube(3.7, 2.72, y < -40 ? 9 : 2.2, 'z', 28), [x * s, y, z - (y < -40 ? 4.5 : 1.1)]));
  // on the back, seen from behind: the marks and the model on the left, Nintendo on the right
  const b2 = (shapes, p) => back.print('padShellInk', drapeBack(ink(shapes, 1.5), p, false), [...p, 0], 'back'), row = (str, size, w, y) => b2(label(str, size, { width: w }), [32.1 - w / 2, y]); b2(emblem(5.8), [22.05, -20.1]); b2(wordmark(19.9), [22.2, -25.55]); b2([[rect(-9.9, 9.9, -0.12, 0.12)]], [22.2, -28.3]); row('Controller', 2.2, 14.9, -30.1); row('DOL-003', 1.7, 9.1, -33); row('MADE IN CHINA', 1.7, 16.3, -35.2); b2(nintendo(22), [-22.2, -29.55]);
  yield; backInside(back); for (const s of [-1, 1]) buildTrigger(back, s, trigger(s), letter);
  // the six three-pointed screws, heads at the back
  let i = 0; for (const [x, y, zz] of PAD_SCREWS) for (const s of [-1, 1]) k.child(new Part(`screw-controller-${++i}`, [x * s, y, zz])).add('screw', at(screwGeometry({ head: 2.35, headHeight: 1.6, thread: 1.1, length: 9, kind: 'triwing' }), [x * s, y, zz], [-PI / 2, 0, 0]));
  return lay(k, PADS.controller);
}
/** A circle with its top cut flat at height f, and its bottom at height b when one is given. */
const dee = (x, y, r, f, b) => { const a = Math.asin(f / r) / DEG, c = b === undefined ? 0 : Math.asin(b / r) / DEG; return moved(b === undefined ? arcPts(0, 0, r, 180 - a, 360 + a, 48) : [...arcPts(0, 0, r, 180 - a, 180 + c, 20), ...arcPts(0, 0, r, 360 - c, 360 + a, 20)], [x, y]); };
/** The end that goes into the console, in port 1: a smooth round barrel with flat finger grips above and below, and a domed end that the cable comes straight out of. */
function buildPlug(D) {
  const x = D.ports.x[0], y = D.ports.y, k = new Part('controller-plug', [x, y, 84]), r = 8.3, z0 = 80.4; metalEnd(k, x, y);
  k.add('rubber', ext('z', dee(x, y, r, 5.7, 6.9), z0, z0 + 28, { bevel: 0.5, crease: 40 }), at(lathe([[0, 25.5], [r - 0.9, 25.5], [r, 26.6], [r, 30.6], [7.8, 32.4], [6.6, 33.8], [4.6, 34.5], [3, 34.7], [2.7, 35.4], [0, 35.4]], 'z', 64), [x, y, z0]));
  for (const s of [-1, 1]) k.add('plastic', at(cyl(0.55, 0.6, 'z', 14), [x + s * 1.5, y + 5.2, z0 + 34.1])); return k;
}
/** The metal end, D-shaped with the flat side up, around a block that fits over the socket's tongue. */
function metalEnd(k, x, y) {
  k.add('plastic', ext('z', dee(x, y, 7.2, 6.2), 75.4, 80.6)); k.add('steel', ext('z', dee(x, y, 6.55, 4.6), 64.9, 76, { holes: [dee(x, y, 6.2, 4.25)] })); k.add('plastic', ext('z', dee(x, y, 6.15, 4.2), 65.2, 75.8, { holes: [rect(x - 5.15, x + 5.15, y - 3.55, y - 0.05, 0.3)] }), ext('z', dee(x, y, 6.15, 4.2), 74.2, 75.8));
  for (const s of [-1, 1]) k.add('plastic', at(box(0.3, 1.9, 1.9), [x + s * 6.45, y + 0.6, 68.2])); // small windows for the catches
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) k.add('gold', at(box(1, 0.15, 6), [x + (i - 1) * 3, y - 3.5 + s * 3.4, 70])); }

// ---- WaveBird ----
/** Lettering on the back of a WaveBird, following its curve. */
const drapeBack = (g, [px, py], wave = true) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.07 - rear(px - p.getX(i), py + p.getY(i), wave)); return g; };
/** Adds points along straight edges, so that a flat shape can bend. */
const short = (pts) => pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); return Array.from({ length: n }, (_, j) => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); });
/** Squeezes or stretches lettering to a width. */
/** A thin line along the surface. */
const crease = (pts, r = 0.17, closed = true) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', 0.1), pts.length * 2, r, 5, closed);
/** Its eight screws: across, up, and how deep the head sits. */
const WAVE_SCREWS = [[26, 24.8, -18], [36.9, -20, -22.8], [25.45, -50.5, -18], [58.6, -53.9, -38]];
function* buildWaveBird() {
  const SCREWS = WAVE_SCREWS, sy = -7.45, k = new Part('wavebird', [0, 0, -20]), T = TRIGGER, W = (x, y) => body(x, y, waveSeam(x, y), true), half = halves(true), both = (f) => [-1, 1].flatMap(s => SCREWS.map(([x, y, z]) => f(x * s, y, z)));
  const track = rounded(rect(-2.45, 2.45, -37.9, -30.1), 2.4, 8), lamp = rect(-1.45, 1.45, -46.2, -43.3);
  k.add('wavebird', pierce(yield* half((x, y, z) => waveSeam(x, y) - z, false), [...openings(sy), at(cyl(WHEEL.r + 0.6, 5, 'z', 64), [...WHEEL.at, -22.9]), ext('z', track, -9, 2), ext('z', lamp, -9, 2)]), ...sleeves(sy, true), collar());
  k.add('wavebird', ext('z', rounded(rect(-3.1, 3.1, -38.6, -29.4), 3, 8), -6.6, face(0, -29.6, true) - 0.9, { holes: [track] })); yield;
  both((x, y, z) => { const a = z + 2.4, b = min(...circle(x, y, 3, 8).map(q => face(...q, true))) - WALL + 0.5; k.add('wavebird', at(tube(2.9, 1.2, b - a, 'z', 24), [x, y, (a + b) / 2])); }); frontInside(k, { mat: 'wavebird', sy, screws: SCREWS });
  yield; const S = SPOTS, print = (mat, shapes, y) => k.print(mat, drape(ink(shapes, 1.5), [0, y], true), [0, y, 0], 'front');
  print('wavebirdInk', wordmark(32.4), 21.1); for (const [str, h, w, y] of [['START/PAUSE', 2.1, 15.5, -1.15], ['ON', 1.8, 2.8, -28.1], ['OFF', 1.8, 3.4, -39.5], ['POWER', 1.8, 6.8, -48]]) print('wavebirdInk', label(str, h, { width: w }), y);
  [...'WAVEBIRD'].forEach((c, i) => { const x = [-17.6, -12.8, -7.8, -2.8, 3.3, 7.9, 12.9, 18][i], a = Math.asin(x / 65), q = [x, 8.4 - 65 * cos(a)]; k.print('wavebirdInk', drape(words(c, 2, { wide: 1.45, weight: 0.2 }, 1.5), q, true, a), [...q, 0], 'front'); });
  yield; const add = (n, p) => k.child(new Part(`wavebird-${n}`, p)); controls(add, sy, true); yield;
  add('z', [44, 25, -9]).add('padZ', ext('z', zed(0), -13.2, -5.4, { bevel: 0.8, crease: 50 }));
  const dip = face(0, -34, true) + 1.5; add('switch', [0, -32.6, -2 + dip]).add('padGrey', at(lathe([[0, -3.4], [2.1, -3.4], [2.1, 0.2], [1.8, 0.6], [0, 0.7]], 'z', 32), [0, -35.6, -1.6 + dip]), span(-3.6, 3.6, -41.4, -29.8, -6.3 + dip, -5.5 + dip, 0.2), span(-1.6, 1.6, -36.8, -34.4, -6 + dip, -4.8 + dip)); { const z = face(0, -44.8, true); k.add('padLight', ext('z', lamp, z - 2, z - 0.05)); }
  { const l = outlines(W, [-72, 72, -72, 38], 1)[0]; k.add('padCarbon', crease(l.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, waveSeam(x, y)]), 0.09)); }
  yield; buildPads(add('pads', [40, 0, -8]), sy); yield; const board = add('board', [0, 6, -10]); yield* waveBoard(board, sy); yield; waveWheel(board.child(new Part('wavebird-wheel', [...WHEEL.at, -23.2])));
  yield; // the back half, with the batteries, their door and the triggers in it
  const back = add('back', [0, 0, -30]), pocket = pockets();
  back.add('wavebird', pierce(yield* half((x, y, z) => z - waveSeam(x, y), true), [...pocket, ...both((x, y, z) => at(cyl(2.4, 40, 'z', 28), [x, y, z - 20])), ext('z', zed(0.35), -13.6, -4.9), ext('z', DOOR, -60, LIP), span(-8.2, 8.2, 20.5, 25.1, -60, -34), at(cyl(WHEEL.r + 0.6, 5, 'z', 64), [...WHEEL.at, -22.9])]), doorHole());
  yield; both((x, y, z) => { const deep = max(z - max(...circle(x, y, 3.6, 8).map(q => rear(...q, true))) - 1, 2.2); back.add('wavebird', well(circle(x, y, 2.4, 40), z), at(tube(3.6, 1.2, 2, 'z', 28), [x, y, z + 1]), at(tube(3.6, 2.42, deep, 'z', 28), [x, y, z - deep / 2])); });
  yield; const cz = rear(0, 19.2, true) + 7, deep = (y0, y1) => max(rear(8, y0, true), rear(8, y1, true), rear(0, y1, true)) + 0.1; back.add('padCarbon', span(-8.4, 8.4, 20.1, 25.3, max(cz, deep(24.7, 25.3) + 1), max(cz, deep(24.7, 25.3) + 1) + 0.4)); for (let i = 0; i < 10; i++) { const y = 20.2 + i * 0.5; for (const s of [-1, 1]) back.add('wavebird', at(box(0.4, 0.5, max(cz + 1.5 - deep(y, y + 0.5), 0.2)), [s * 8.35, y + 0.25, (cz + 1.5 + deep(y, y + 0.5)) / 2])); } back.add('wavebird', span(-8.4, 8.4, 25, 25.4, deep(25, 25.4), cz + 1.5), span(-8.4, 8.4, 20.1, 20.5, deep(20.1, 20.5), cz + 1.5)); waveBack(back);
  yield; const door = back.child(new Part('wavebird-door', [0, -49, -46])); yield* buildDoor(door); door.add('wavebird', span(-5, 5, 19.7, 23.7, deep(22.7, 23.7) + 0.6, deep(22.7, 23.7) + 2.2, 0.5));
  const b = (g, p) => door.print('wavebirdInk', drapeBack(g, p), [...p, 0], 'back'); b(ink(nintendo(24.4), 1.5), [0.3, -17.5]); b(ink(emblem(5.7), 1.5), [11.6, -43.9]); b(ink(wordmark(20.3), 1.5), [-2.3, -44]);
  yield; [1, -1].forEach((s, i) => buildCell(back.child(new Part(`wavebird-cell-${i + 1}`, [7.4 * s, -13.5, -37.3])), 7.4 * s, s > 0)); for (const s of [-1, 1]) { waveTrigger(back, s, trigger(s, 0.83), letter); yield; }
  let i = 0; for (const [x, y, z] of SCREWS) for (const s of [-1, 1]) k.child(new Part(`screw-wavebird-${++i}`, [x * s, y, z])).add('screw', at(screwGeometry({ head: 2.1, headHeight: 1.4, thread: 1, length: 7, kind: 'triwing' }), [x * s, y, z], [-PI / 2, 0, 0]));
  // the small print under the front edge
  const under = (str, z) => { const g = words(str, 1.3, { width: str.length * 0.98 }, 1.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = z + p.getY(i); let y = -64; while (body(x, y, zz, true) > 0) y += 0.05; p.setXYZ(i, x, y - 0.06, zz); } g.computeVertexNormals(); k.add('wavebirdInk', g); }; under('MODEL NO. DOL-004', -9.4); under('BATTERY: R6 OR LR6 (AA) 1.5V X2', -12); under('MADE IN CHINA', -14.6);
  return lay(k, PADS.wavebird);
}
/** The receiver, in port 2: a plain box that hangs up past the top of the front panel, with a black back shaped to lie against the panel's curve. The channel wheel shows through a step near the bottom. Its outside follows Wesk's 3D scan, whose back lies within 0.2 mm of the scanned front panel. */
function buildReceiver(D) {
  const x = D.ports.x[1], y = D.ports.y, k = new Part('wavebird-receiver', [x, y, 104]), top = y + 44.7, low = top - 54, end = top - 60.6, w = 13.75, t = 12.05, back = 88.6, front = back + 22.1, hub = [x, low + 9.4], V = 1.3;
  // the grey shell: hollow from behind, with a round pocket the wheel drops into, which is open to the front below an arc
  let s = join(ext('z', rounded(rect(x - w, x + w, low, top), 1.1, 5), back + 0.45, front, { bevel: 0.7 }), common(ext('z', rounded(rect(x - t, x + t, end, low + 3), 1.1, 5), back + 0.45, front - 2, { bevel: 0.7 }), ext('x', [[back, low + 4], [front - 5, low + 4], [front - 5.2, low], [front - 8.4, end], [back, end]], x - 20, x + 20)));
  s = cut(s, at(cyl(24.6, 7, 'z', 128), [x, low + 2.6 - 24.6, front - 1.9])); s = cut(s, span(x - 7, x + 7, end - 2, end + 1.1, back - 1, back + 9));
  s = cut(s, ext('z', rounded([[x - t + V, end + V], [x + t - V, end + V], [x + t - V, low + V], [x + w - V, low + V], [x + w - V, top - V], [x - w + V, top - V], [x - w + V, low + V], [x - t + V, low + V]], 0.5), back - 1, front - 7.4)); s = cut(s, span(x - w + V, x + w - V, low + 20.6, top - V, back - 1, front - 1.5)); s = cut(s, at(cyl(11, 7.2, 'z', 80), [...hub, front - 5.1])); k.add('padGrey', s);
  for (const q of [-1, 1]) { k.add('padGrey', at(tube(2, 0.8, 11, 'z', 24), [x + q * 5.5, end + 4, front - 14.5])); for (const b of [25.6, 32.7, 39.6]) k.add('padGrey', span(x + q * 12.6 - 0.6, x + q * 12.6 + 0.6, low + b - 0.4, low + b + 0.4, back + 4, front - 1.6)); for (const b of [4, 10]) k.add('padGrey', span(x + q * b - 0.4, x + q * b + 0.4, top - 4, top - 1.2, front - 11.6, front - 1.6)); }
  k.add('clear', span(x - 1.5, x + 1.5, top - 12.2, top - 9.2, front - 6.4, front - 0.06, 0.2)); k.add('padGrey', span(x - 6, x + 6, top - 13.2, top - 12.6, front - 5, front - 1.4), span(x - 6, x + 6, top - 8.8, top - 8.2, front - 5, front - 1.4)); // carries the light to the front
  // the back: a plate, and a block that follows the panel, with an arched top and a hole for the plug
  const lie = [[-59.4, 8.45], [-54, 8.31], [-50, 8.3], [-46, 8.48], [-42, 8.8], [-38, 9.29], [-34, 9.83], [-30, 10.64], [-26, 11.61], [-24, 12.11], [-15.2, 12.08]].map(([h, d]) => [y + 43.5 + h, back - d]), bk = k.child(new Part('wavebird-receiver-back', [x, y, 86])), at2 = [-1, 1].map(q => [x + q * 5.5, end + 4]), bore = ext('z', dee(x, y, 7.5, 6.5), 65, 105);
  bk.add('plastic', cut(ext('z', rounded([[x - t + 1, end + 1.2], [x + t - 1, end + 1.2], [x + t - 1, low + 0.8], [x + w - 1.2, low + 1.2], [x + w - 1.2, top - 1.2], [x - w + 1.2, top - 1.2], [x - w + 1.2, low + 1.2], [x - t + 1, low + 0.8]], 0.6), back - 1, back + 0.4), bore.clone(), ...at2.map(p => at(cyl(1, 8, 'z', 20), [...p, back]))));
  bk.add('plastic', cut(common(ext('x', [...lie.map(([b, z]) => [z, b]), [back, y + 28.3], [back, y - 15.9]], x - 13, x + 13), ext('z', rounded([[x - 9.4, end + 1.2], [x + 9.4, end + 1.2], [x + 9.4, low + 0.6], [x + 11.4, low + 1.4], [x + 11.4, y + 28.2], [x - 11.4, y + 28.2], [x - 11.4, low + 1.4], [x - 9.4, low + 0.6]], [1, 1, 0.6, 0.6, 10, 10, 0.6, 0.6], 8), 70, back)), bore, ...at2.map(p => at(cyl(2.5, 8, 'z', 28), [...p, 79.4])), ...at2.map(p => at(cyl(1, 20, 'z', 20), [...p, 90]))));
  bk.add('plastic', cut(ext('z', rounded(rect(x - 12.2, x + 12.2, low + 2.2, top - 2.4), 0.6), back + 0.3, back + 3), ext('z', rounded(rect(x - 11.2, x + 11.2, low + 3.4, top - 3.4), 0.6), back, back + 4), span(x - 14, x + 14, y - 13, y + 11, back + 0.2, back + 5))); for (const b of [19, 23, 27]) bk.add('plastic', span(x - 11.4, x + 11.4, y + b, y + b + 0.7, back + 0.3, back + 1.6)); // a lip and three ribs
  at2.forEach((p, i) => k.child(new Part(`screw-receiver-${i + 1}`, [...p, 82.6])).add('screw', at(screwGeometry({ head: 1.9, headHeight: 1, thread: 0.9, length: 16, kind: 'triwing' }), [...p, 82.6], [-PI / 2, 0, 0])));
  const pl = bk.child(new Part('wavebird-receiver-plug', [x, y, 84])); metalEnd(pl, x, y); pl.add('padGrey', ext('z', dee(x, y, 7.35, 6.35), 80.8, 90.2)); plugHolder(pl, x, y, back + 0.45).forEach((p, i) => bk.child(new Part(`screw-plughold-${i + 1}`, p)).add('brass', at(screwGeometry({ head: 1.7, headHeight: 1.1, thread: 0.8, length: 4 }), p, [PI / 2, 0, 0])));
  receiverBoard(k.child(new Part('wavebird-receiver-board', [x, y, 100])), x, low - 3.4, hub[1], front - 13.2);
  // the wheel turns in steps, and the number at the bottom is the channel
  const c = k.child(new Part('wavebird-channel', [...hub, front - 3])); c.add('plastic', cut(at(cyl(10.2, 3, 'z', 64), [...hub, front - 3.5]), at(cyl(3, 4, 'z', 32), [...hub, front - 4.6]))); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; c.add('plastic', at(box(0.8, 0.8, 3), [hub[0] + 10.25 * cos(a), hub[1] + 10.25 * sin(a), front - 3.5], [0, 0, a + PI / 4])); }
  for (let i = 0; i < 16; i++) { const a = -PI / 2 + i * PI / 8; c.print('inkGrey', words(String(i + 1), 1.8), [hub[0] + 8 * cos(a), hub[1] + 8 * sin(a), front - 1.97], 'front', a + PI / 2); }
  const mould = (shapes, b) => k.print('emboss', moulded(shapes, 0.16), [x, b, front - 0.02], 'front'); mould(label('RECEIVE', 1.8, { width: 8.9 }), top - 6); mould(wordmark(23.3), top - 35.6); mould(label('CHANNEL', 1.8, { width: 10.1 }), top - 47.6);
  // on its back, seen from behind
  const behind = (shapes, dx, dy, z = back - 1.03) => bk.print('inkGrey', ink(shapes), [x + dx, top + dy, z], 'back'), row = (str, size, w, left, dy) => behind(label(str, size, { width: w }), left - w / 2, dy); behind(emblem(5), 7.9, -5); behind(wordmark(14.4), -2.6, -4.2); row('Wireless Receiver', 1.2, 14.2, 4.6, -7.2); row('MODEL NO. DOL-005', 1.05, 16.8, 10, -9.2); row('RATING: 3.3V = 0.15A 0.5W', 1.05, 20, 10, -11.1); row('PAT.PEND. MADE IN CHINA', 1.05, 20, 10, -13); behind(nintendo(13.6), 0, -21.1, back - 12.14);
  k.print('embossDark', fill([[x - 1.1, low - 3.6], [x + 1.1, low - 3.6], [x, low - 1.6]]).translate(0, -low + 2.6, 0).rotateX(-0.43).translate(0, low - 2.6, front - 6.48), [0, 0, 0], 'front'); k.print('padLight', fill(rect(x - 1.6, x + 1.6, top - 12.3, top - 9.1)), [0, 0, front + 0.03], 'front'); return k;
}
/** Builds in short slices: it yields after each one, so a page can carry on drawing in between. */
export function* buildControllers(D) { const controller = yield* buildDol003(); yield; const plug = buildPlug(D); yield; const wavebird = yield* buildWaveBird(); yield; return { controller, 'controller-plug': plug, wavebird, 'wavebird-receiver': buildReceiver(D) }; }

/** The way the cable runs: out of the plug, down to the table, once around a loop, and up to the controller. a, b: the two ends. da, db: which way it leaves them. */
export function cordPath(a, da, b, db) {
  const V = THREE.Vector3, y = 2.2, down = (p, d, far) => { const q = p.clone().addScaledVector(d, far); q.y = y; return q; }, A = down(a, da, 20 + max(0, a.y - y) * 0.75), B = down(b, db, 34 + max(0, b.y - y) * 0.45), u = B.clone().sub(A).setY(0), L = u.length() || 1; u.divideScalar(L); const n = new V(u.z, 0, -u.x), R = 22 * max(-1, min(1, (190 - L) / 15)) * min(1, (L - 60) / 30), /* it changes little by little, or the cable would jump while it is being moved */ M = A.clone().lerp(B, 0.5), C = M.clone().addScaledVector(n, R), pts = [a.clone(), a.clone().addScaledVector(da, 9), a.clone().addScaledVector(da, 11 + (a.y - y) * 0.42).setY(y + (a.y - y) * 0.5), A.clone().addScaledVector(da, -8), A.clone().addScaledVector(da, 6).addScaledVector(u, 7)];
  if (L > 60) for (let i = 0; i <= 12; i++) { const f = (-90 + i * 30) * DEG; pts.push(C.clone().addScaledVector(u, cos(f) * R + (i / 12 - 0.5) * 10).addScaledVector(n, sin(f) * R).setY(y + (i > 7 ? min((i - 7) / 3, 1) * 4.2 : 0))); }
  pts.push(B.clone().addScaledVector(db, 9).addScaledVector(u, -20), B.clone().addScaledVector(db, -9), b.clone().addScaledVector(db, 13 + (b.y - y) * 0.3).setY(y + (b.y - y) * 0.5), b.clone().addScaledVector(db, 7), b.clone()); return pts.map(p => p.toArray());
}
