// The case: top, lid, buttons, handle, base, the three port covers, the back panel and the four case screws.
import * as THREE from 'three'; import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'; import { LID as HINGE } from './lid.js'; import { TRACED } from './traced.js';
import { Part, box, span, cyl, lathe, tube, ball, ext, cut, join, common, merge, at, rect, rounded, circle, arcPts, text, loft, lines, fill, DEG, clean } from './kit.js';
import { words, ink as flat, moulded, label as line, wordmark, emblem, nintendo, around } from './letters.js';

/** A Phillips or three-pointed screw whose head sits at the origin and whose thread points down. */
export function screwGeometry({ head = 3, headHeight = 1.7, thread = 1.5, length = 8, kind = 'phillips' }) {
  const dome = lathe([[0, 0], [head, 0], [head, headHeight * 0.45], [head * 0.72, headHeight * 0.9], [0, headHeight]], 'y', 24);
  const drive = kind === 'triwing' ? merge([0, 1, 2].map(i => at(box(head * 0.6, 1.6, head * 0.24), [Math.cos(i * 2.0944) * head * 0.36, 0, -Math.sin(i * 2.0944) * head * 0.36], [0, i * 2.0944, 0]))) : merge([box(head * 1.15, 1.6, head * 0.26), box(head * 0.26, 1.6, head * 1.15)]);
  const h = kind === 'phillips' ? cut(dome, at(box(head * 1.15, 1.6, head * 0.26), [0, headHeight + 0.1, 0]), at(box(head * 0.26, 1.6, head * 1.15), [0, headHeight + 0.1, 0])) : cut(lathe([[0, 0], [head, 0], [head, headHeight], [0, headHeight]], 'y', 24), at(drive, [0, headHeight, 0]));
  const turns = []; for (let y = -0.5; y > -length + 0.8; y -= 0.75) turns.push(at(lathe([[thread * 0.78, -0.3], [thread, 0], [thread * 0.78, 0.3]], 'y', 14), [0, y, 0]));
  return merge([h, at(cyl(thread * 0.8, length, 'y', 14), [0, -length / 2, 0]), at(cyl(thread * 0.3, 0.8, 'y', 14, thread * 0.8), [0, -length - 0.4, 0]), ...turns]);
}

/** A thread: one ridge that winds down from y = top to y = end, and runs out at both ends. core and r: the radius at its foot and at its edge. */
function winding(core, r, top, end, pitch, n = 20) {
  const N = Math.ceil((top - end) / pitch * n), P = [], row = (i) => { const a = i / n * 2 * Math.PI, y = top - i / n * pitch, k = Math.min(1, i / n * 2, (N - i) / n * 2), q = core + (r - core) * k, w = pitch * 0.24 * k + 0.01; return [[core * 0.96, y + w], [q, y + w * 0.16], [q, y - w * 0.16], [core * 0.96, y - w]].map(([d, h]) => [d * Math.cos(a), h, d * Math.sin(a)]); };
  for (let i = 0; i < N; i++) { const A = row(i), B = row(i + 1); for (let k = 0; k < 3; k++) P.push(...A[k], ...B[k], ...B[k + 1], ...A[k], ...B[k + 1], ...A[k + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return clean(toCreasedNormals(g, 40 * DEG));
}
/** A Gamebit screw, properly called a line head: a solid knob on a flange, with six square notches down its side for the six teeth inside the driver. size is across the knob: 4.6 mm for the driver sold as 4.5, and 3.6 mm for the one sold as 3.8. Its head sits at the origin and its thread points down. Returns the shapes by material: the flange is darker, as it is at the bottom of a deep hole, or the notches would be hard to make out from straight above. */
export function gamebit({ size = 4.6, flange = 3.1, height = 2.7, thread = 1.9, length = 26, pitch = 1.5 }) {
  const R = size / 2 - 0.05, foot = 0.55, deep = R * 0.76, wide = size * 0.19, core = thread * 0.7, knob = lathe([[0, foot - 0.1], [R, foot - 0.1], [R, height - 0.55], [R - 0.22, height - 0.2], [R - 0.7, height], [0, height]], 'y', 48);
  const notches = merge(Array.from({ length: 6 }, (_, i) => at(at(box(2, height, wide), [deep + 1, foot + height / 2, 0]), [0, 0, 0], [0, i * Math.PI / 3, 0])));
  return { screw: merge([cut(knob, notches), at(cyl(core, length - 0.6, 'y', 24), [0, -(length - 0.6) / 2, 0]), at(cyl(core * 0.75, 0.6, 'y', 24, core), [0, -length + 0.3, 0]), winding(core, thread, -0.5, -length + 0.4, pitch)]), screwShade: lathe([[0, 0], [flange - 0.1, 0], [flange, 0.12], [flange, 0.32], [flange - 0.25, foot], [0, foot]], 'y', 48) };
}

/** Shapes traced from a scan, pushed along axis `ax` from a to b. */
export const trace = (name, ax, a, b, o = {}) => merge(TRACED[name].map(([out, ...holes]) => ext(ax, out, a, b, { ...o, holes })));
/** A solid through a stack of [height, outer radius, inner radius]: a piece of a ring around x = 0, z = c, cut off straight at z = end. */
function loftRing(rows, c, end, n = 64) {
  const P = [], put = (a, b, d, e) => P.push(...a, ...b, ...d, ...a, ...d, ...e), ring = ([y, R, r]) => [R, r].map(q => { const a = Math.acos((c - end) / q); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [q * Math.sin(t), y, c - q * Math.cos(t)]; }); }), all = rows.map(ring);
  for (let k = 0; k < all.length - 1; k++) { const [[A, a], [B, b]] = [all[k], all[k + 1]]; for (let i = 0; i < n; i++) { put(A[i + 1], A[i], B[i], B[i + 1]); put(a[i], a[i + 1], b[i + 1], b[i]); } put(A[0], a[0], b[0], B[0]); put(a[n], A[n], B[n], b[n]); }
  const [L, l] = all[0], [T, t] = all.at(-1); for (let i = 0; i < n; i++) { put(L[i], L[i + 1], l[i + 1], l[i]); put(T[i + 1], T[i], t[i], t[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return clean(toCreasedNormals(g, 32 * DEG));
}

/** Outline of a small gear: n teeth, r to the middle of a tooth, t how tall they are. */
const cog = (n, r, t) => Array.from({ length: n }, (_, i) => [[-0.32, -t / 2], [-0.14, t / 2], [0.14, t / 2], [0.32, -t / 2]].map(([a, q]) => { const g = (i + a) / n * 2 * Math.PI; return [(r + q) * Math.cos(g), (r + q) * Math.sin(g)]; })).flat();

export function buildShell(D) {
  const { w, h, seam, front: Z, rear: ZB } = D.body, X = w / 2, P = D.posts, out = {};
  const plan = (g = 0, r = 3.2) => rect(-X + g, X - g, ZB + g, Z - g, r);
  // Traced shapes from the scans, pushed from one height to another. See tools/measure/scan.py.
  const slab = (k, a, b, o) => trace(k, 'y', a, b, o);

  // the back stands out from the body and leans in both above and below the seam. This is where it is at a height y, how wide the panel and its frame are there, and how to lean a flat part
  const LEAN = (y) => y > seam ? (y - seam) * 0.055 : (seam - y) * 0.075, REAR = D.body.back, SIDE = ZB - 0.4, FACE_ = (y) => y > seam ? 63.4 - (y - seam) * 0.07 : 63.4 - (seam - y) * 0.09, EDGE = (y) => y > seam ? 69.9 - (y - seam) * 0.058 : 69.9 - (seam - y) * 0.09;
  const lean = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + LEAN(p.getY(i))); return g; };
  const PANEL = (g = 0) => shrink([[-FACE_(12.4), 12.4], [FACE_(12.4), 12.4], [FACE_(seam), seam], [FACE_(72.6), 72.6], [-FACE_(72.6), 72.6], [-FACE_(seam), seam]], g);
  const rim = (y, x, face, side, i = Math.min(FACE_(y) + 1, x - 2)) => rounded([[-x, ZB + 0.8], [x, ZB + 0.8], [x, side], [i, face], [-i, face], [-x, side]], [0, 0, 1.5, 1.2, 1.2, 1.5], 5).map(([a, b]) => [a, y, b]);

  // ---- top ----
  const top = out['shell-top'] = new Part('shell-top');
  // the skin: four walls and a rounded deck, with the opening for the lid and the three button wells
  let s = ext('y', plan(), seam + 0.9, h, { bevel: 2.2, seg: 5 }); s = cut(s, ext('y', plan(2.5, 2.4), seam - 5, h - 2.6), ext('y', plan(-2), seam - 5, seam + 3.3));
  s = join(s, ext('y', plan(), seam + 0.9, seam + 3.4, { holes: [plan(2.5, 2.4)] }));
  const G = D.grille, grille = []; for (const side of [-1, 1]) for (let i = 0; i < G.z[2]; i++) for (let j = 0; j < G.y[2]; j++) grille.push(at(box(8, G.hole, G.hole, 0.35, 1), [side * X, G.y[0] + j * G.y[1], G.z[0] + i * G.z[1]]));
  s = cut(s, merge(grille)); 
  s = cut(s, ...[ext('z', rect(-58.2, 58.2, seam - 6, 87.1, [0, 0, 1, 1]), Z - 6, Z + 6), ext('z', rect(-66, 66, seam - 6, 95, [0, 0, 2, 2]), ZB - 6, ZB + 6), span(-58, 58, 95, h + 5, ZB - 3, ZB + 5)]); s = cut(s, slab('handle.room', 60, 97.4));
  s = cut(s, slab('top.opening', h - 6, h + 4)); s = cut(s, merge(D.buttons.map(b => at(cyl(8.55, 20, 'y', 56), [b.at[0], h, b.at[1]]))));
  { const y = s.attributes.position; for (let i = 0; i < y.count; i++) if (y.getY(i) > h) y.setY(i, h); } // the cuts leave one stray corner above the deck
  s = cut(s, ...[-1, 1].map(s => span(s > 0 ? 58 : -67.5, s > 0 ? 67.5 : -58, 20, 73, -90, ZB + 2.6)));
  const [outer, inner] = split(s, ([x, y, z]) => Math.abs(x) > X - 0.6 || z > Z - 0.6 || z < ZB + 0.6 || y > h - 2.3 || y < seam + 1.2 || (Math.hypot(Math.max(0, Math.abs(x) - X + 3.2), Math.max(0, z - Z + 3.2, ZB + 3.2 - z)) > 2.6)); top.add('shell', outer); top.add('shellInner', inner);
  top.add('shellInner', cut(ext('y', plan(1.35, 2.6), 25.45, seam + 1, { holes: [plan(2.5, 2.4)] }), span(-59, 59, seam - 4, seam + 3, Z - 8, Z + 3), span(-70, 70, seam - 4, seam + 3, ZB - 3, ZB + 8))); // the tongue that sits inside the edge of the base
  // the well you see with the lid open: a row of steps, each with its wall. The shelves at the back carry the hinge, and ramps lead down from them
  top.add('shell', slab('top.shelf', 106.24, 108.88), cut(slab('top.rear', 102.74, 105.53), span(28.2, 35, 100, 107, -73, -65.5)), slab('top.step', 99.12, 101.7), slab('top.floor', 96.7, 98.32), slab('top.trough', 92.4, 95.12));
  top.add('shell', slab('top.corner', 105.9, 108.3), slab('top.back', 96.75, 102.8)); // the shelf carries on round the front corners, and a wall drops from the rear shelf to the floor
  top.add('shell', slab('top.wall1', 106.2, h - 2.4), slab('top.wall2', 99.2, 106.2), slab('top.wall3', 96.75, 99.2), slab('top.wall4', 92.45, 98.3)); for (const [a, b] of [[-61, 61]]) top.add('shell', common(trace('top.ramp', 'x', a, b), slab('top.ramps', 90, 110)));
  top.add('shellInner', cut(slab('top.ring', 82.4, 95), span(59.2, 64, 82, 94.2, -4.6, 12.7), span(-41, -35.5, 91, 99, -68, -60), merge(D.mounts.map(([x, z]) => at(cyl(6.9, 8, 'y', 32), [x, 82.3, z])))), cut(slab('top.ringTop', 94.95, 96.75), span(-41, -35.5, 90, 99, -68, -60))); // it hangs down around the drive
  for (const s of [1, -1]) top.add('shell', trace('top.knuckle', 'x', s > 0 ? 42.6 : -58, s > 0 ? 58 : -42.6, { crease: 40 })); // the back of each shelf is rounded over the hinge
  top.add('shell', span(54.4, 57.95, 99.12, 101.7, -52.6, -17.4)); // the floor of the gap along the right edge of the lid
  top.add('shell', slab('top.hinge', 102.9, 105.58), slab('top.sill', 92.45, 95.07), slab('top.slope', 99.8, 102.4), slab('top.open', 102.4, 104.1)); // small floors around the hinge and under the Open button
  // behind the well: a low shelf, and the wall that the back edge of the lid drops down behind
  for (const [a, b] of [[-45.4, -41.6], [-35.9, 27.8], [43, 45.4]]) top.add('shell', span(a, b, 92.4, 95.12, ZB - 1.6, -71.8)); top.add('shell', span(-35.9, 27.8, 92.5, 105.5, -72.4, -70), span(-35.9, 27.8, 82.4, 92.6, -69, -67.2)); for (const x of [-20, -10, 0, 10, 20]) top.add('shellInner', span(x - 0.7, x + 0.7, 76, 92.6, -80.4, -72));
  // the damper wheel that slows the lid. Its teeth meet the lid's
  const [py, pz] = HINGE.pivot, m = HINGE.mesh * DEG, R = HINGE.arc + HINGE.wheel, wy = py + R * Math.sin(m), wz = pz + R * Math.cos(m); top.add('shellInner', span(41.4, 42.6, wy - 2.6, 103.4, wz - 2.6, wz + 2.6, 0.3));
  const w_ = top.child(new Part('lid-damper', [38.6, wy, wz])); w_.add('white', ext('x', cog(HINGE.teeth, HINGE.wheel, 1).map(([a, b]) => [wz + a, wy + b]), 37.6, 39.8)); w_.add('steel', at(cyl(0.9, 2, 'x', 16), [40.6, wy, wz]));
  top.add('shell', slab('top.lips', 30.1, 32.5, { bevel: 0.6 })); // the lip under each side grille
  for (const [x, z] of P) { top.add('shellInner', at(tube(3, 2.1, z > 0 ? 51 : 53, 'y', 24), [x, z > 0 ? 84 : 82, z])); }
  for (const s of [-1, 1]) for (const z of [-29.5, -4.4, 20.6]) top.add('shellInner', span(s > 0 ? 66 : -72.6, s > 0 ? 72.6 : -66, 98, h - 2.5, z, z + 1.4));
  for (const s of [-1, 1]) top.add('shellInner', at(tube(2.9, 1.5, 16, 'y', 20), [s * 65.6, 101.3, -58.4])); // where the handle is screwed on
  for (const b of D.buttons) top.add('shell', at(tube(10.4, 8.55, 7, 'y', 48), [b.at[0], 106.1, b.at[1]]), cut(at(cyl(10.2, 2, 'y', 48), [b.at[0], 101.8, b.at[1]]), span(b.at[0] - 4.4, b.at[0] + 4.4, 90, 110, b.at[1] - 4.4, b.at[1] + 4.4))); // the wells the buttons slide in
  // the back: this block carries the handle and sits above the back panel. It frames the panel together with a matching piece on the base
  { const b = loft([[seam + 0.9, 0], [96.4, 0], [98.4, 0.6], [99.8, 1.8], [100.4, 3], [100.7, 4.2]].map(([y, g]) => rim(y, EDGE(y) - g * 0.7, REAR - 1.3 + LEAN(y) + g * 0.8, SIDE + Math.min(g, 1) * 0.4, EDGE(y) - 1.3 - g * 0.7))), P2 = lean(ext('z', PANEL(-0.35), REAR - 8, ZB + 6));
    top.add('shell', cut(b, P2, ...[-1, 1].map(s => ext('z', [[47.4, 66], [62.1, 66], [60.3, 95.3], [48.3, 95.3]].map(([a, b]) => [s * a, b]), -95, -60)), span(-48.95, 48.95, 70, 92.5, -81.3, -60), span(-48.6, 48.6, 95.1, 110, -81.8, -60), span(-53, 53, 91.9, 95.15, -80.75, -77), span(-42, 42, 98.05, 110, -90, -60), ...[-1, 1].flatMap(s => [span(s > 0 ? 59 : -64.4, s > 0 ? 64.4 : -59, 20, 97, -80.7, -60), span(s > 0 ? 58 : -67.2, s > 0 ? 67.2 : -58, 20, 62, -80.4, -60), span(s > 0 ? 58 : -66.8, s > 0 ? 66.8 : -58, 60, 73.2, -80.4, -60)]), common(slab('handle.room', 74, 97.4), span(-90, 90, 60, 110, -81.2, 0)), ...[-1, 1].map(s => at(box(10.6, 4, 4), [s * 32, 72.8, REAR - 1.3 + LEAN(72)], [-45 * DEG, 0, 0])))); }
  // frosted window for the power light, where a finger lifts the lid. It reaches down to the light on the front board, with a cup around it
  top.add('lamp', slab('guide.top', 103, h + 0.02), slab('guide.body', 92.6, 103), slab('guide.feet', 98.6, 100.7), slab('guide.cup', 88.3, 92.7)); for (const s of [-1, 1]) top.add('shellInner', at(tube(2.6, 1.2, 8.7, 'y', 20), [s * 13.4, 105.2, 67.2]));

  // ---- lid ----
  const lid = top.child(new Part('disc-lid', [0, py, pz])), [jx, jz, jr] = D.jewel, into = h - 3.77; const l = ext('y', TRACED['lid.plate'][0][0], h - 2.56, h, { bevel: 0.45, holes: [circle(jx, jz, jr + 0.35, 96)] }); lid.add('shell', l);
  // underneath: walls all round, deepest at the front, the dish that holds the jewel, and a long rounded box over the disc with the boss for the spindle
  lid.add('shell', slab('lid.rim', into - 0.01, h - 2.5), span(18.8, 28.7, h - 6.3, h - 5.2, -14.4, 10.8), /* the floor of the two slanted grooves under the jewel */ slab('lid.tub', h - 6.31, into), slab('lid.wall', h - 9, h - 6.3), cut(slab('lid.skirt', h - 16.5, h - 9), ext('x', [[-90, 80], [33, 80], [33, h - 16.5], [24, 97], [21, 98], [18, 99.4], [15, 100.6], [12, 101.8], [11, 102.65], [-90, 102.65]], -90, 90))); // its lower edge curves up toward the hinge lid.add('shell', at(tube(7.9, 6.9, 1.6, 'y', 40), [D.spindle[0], h - 7, D.spindle[1]]));
  // two warning labels on the front of that wall, bent to its curve
  { const edge = [...TRACED['lid.wall'], ...TRACED['lid.skirt']].map(q => q[0]), zf = (x) => { let z = 0; for (const o of edge) o.forEach(([a, b], i) => { const [c, d] = o[(i + 1) % o.length]; if (a !== c && (a - x) * (c - x) <= 0) z = Math.max(z, b + (d - b) * (x - a) / (c - a)); }); return z + 0.06; }, bend = (g, x0, y0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + x0; p.setXYZ(i, x, p.getY(i) + y0, zf(x) + p.getZ(i)); } g.computeVertexNormals(); return g; }, plate = (w, q) => merge(Array.from({ length: 12 }, (_, i) => fill(rect(-w / 2 + i * w / 12, -w / 2 + (i + 1) * w / 12, -q / 2, q / 2))));
    for (const [x, w, s, a] of [[-29, 20, 'WARNING: READ THE INSTRUCTION\nBOOKLET BEFORE SETUP OR USE\nOF THIS SYSTEM.', 0.78], [-1, 31, 'DO NOT TOUCH THE LENS.\nINSERT DISC / MEMORY CARD SECURELY.\nNE PAS TOUCHER A LA LENTILLE.', 1]]) { lid.add('label', bend(plate(w, 8.6), x, 101.4)); lid.add('ink', bend(at(text(s, a, { weight: 0.13, gap: 0.2, line: 1.9 }), [0, 0, 0.06]), x, 101.4)); } }
  // hinge: two plates turn on pins. The right one is thick, with teeth along its edge that turn the damper wheel, and a long finger that presses the lid switches under the floor. A tight coil spring on its pin pushes the lid up
  lid.add('shell', trace('lid.armRight', 'x', 34.6, 37.4), trace('lid.gear', 'x', 37.2, 40), trace('lid.armLeft', 'x', -39.4, -36.4), span(28.4, 40.4, 73.4, 106, -73.4, -71.6, 0.3)); lid.add('steelDull', at(cyl(1.8, 5.6, 'x', 24), [-41.2, py, pz]), at(cyl(1.8, 8, 'x', 24), [38.6, py, pz]));
  { const N = 9, pts = Array.from({ length: N * 20 + 1 }, (_, i) => new THREE.Vector3(29 + i / 20 * 0.58, py + 2.1 * Math.cos(i / 10 * Math.PI), pz + 2.5 + 2.1 * Math.sin(i / 10 * Math.PI))); lid.add('steelDull', clean(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 20, 0.25, 7))); }
  // the clear disc in the middle, with the key and the two clips that hold it
  const jewel = lid.child(new Part('jewel')), up = h - 0.16; jewel.add('jewel', at(lathe([[0, into + 0.05], [jr - 0.3, into + 0.05], [jr, into + 0.4], [jr - 0.2, up - 0.55], [jr - 0.75, up - 0.12], [30, up + 0.2], [0, up + 0.35]], 'y', 96), [jx, 0, jz])); jewel.add('jewel', cut(slab('jewel.clips', h - 7.6, into + 0.2), span(20, 40, 90, into + 0.3, 10.8, 12), span(20, 40, 90, into + 0.3, -15, -14.4)));
  jewel.print('ink', flat(wordmark(37.4)), [jx, up + 0.38, jz]);
  lid.print('shellInk', flat(nintendo(29.9)), [35.4, h + 0.03, -65.7]);
  for (const [str, i, mid, step] of [['OPEN', 0, 137.6, 13.2], ['RESET', 1, 41, 11.8], ['POWER', 2, 38, 13.6]]) { const [bx, bz] = D.buttons[i].at; lid.print('shellInk', flat(around(str, 2.6, 14.5, mid, step)), [bx, h + 0.03, bz]); } // each word curves around its button

  // ---- buttons: a cap that slides in its well, clips at its edge, and a plunger that reaches down to the switch ----
  for (const b of D.buttons) { const k = top.child(new Part(b.id)), [x, z] = b.at, y = h + 1.1, r = b.r, mat = b.id === 'button-power' ? 'button' : 'button2', long = { 'button-open': 13.2, 'button-reset': 20.5, 'button-power': 19 }[b.id];
    k.add(mat, at(lathe(b.id === 'button-open' ? [[0, -4], [r - 1.5, -4], [r - 1.5, -5.4], [r, -5.4], [r, -0.4], [r - 0.5, 0], [4.6, 0], [3, -0.7], [0, -0.95]] : [[0, -4], [r - 1.5, -4], [r - 1.5, -6.2], [r, -6.2], [r, -0.5], [r - 0.6, 0], [0, 0.1]], 'y', 56), [x, y, z]));
    k.add(mat, b.id === 'button-open' ? span(x - 1, x + 1, y - long, y - 3.9, z - 3.6, z + 3.6, 0.3) : b.id === 'button-power' ? cut(span(x - 3.7, x + 3.7, y - long, y - 3.9, z - 3.4, z + 3.4, 0.3), span(x - 2.3, x + 2.3, y - long - 1, y - 5, z - 2, z + 2)) : merge([span(x - 3.7, x + 3.7, y - 14, y - 3.9, z - 3.4, z + 3.4, 0.3), span(x - 0.8, x + 0.8, y - long, y - 13, z - 3, z + 3, 0.3), span(x - 3, x + 3, y - long, y - 13, z - 0.8, z + 0.8, 0.3)])); }

  // ---- handle: two arcs around one centre, a little wider at the bottom, hollow underneath with five ribs. Behind the case each end has a flange, a sleeve around the screw post and a lug for its own screw ----
  { const handle = top.child(new Part('handle')), c = -50.1, y0 = 69.5, y1 = 94.9, g = join(cut(loftRing([[y0, 69.3, 59.4], [y0 + 0.6, 69.95, 58.8], [y1 - 0.8, 68.55, 59.5], [y1 - 0.2, 68.1, 59.95], [y1, 67.6, 60.45]], c, -84), loftRing([[y0 - 1, 67.8, 60.9], [y1 - 2.4, 66.4, 61.7]], c, -85.2)), slab('handle.ribs', y0 + 0.4, y1 - 2)); handle.add('handle', g);
    { const pins = merge([-1, 1].map(s => at(cyl(3.9, 60, 'y', 32), [s * 64, 80, P[2][1]]))); handle.add('handle', cut(common(slab('handle.mount', 74.05, y1), span(-90, 90, 60, 110, -84.6, -40)), pins), cut(slab('handle.tabs', 93.2, 97.2), pins), slab('handle.foot', 92.4, 94.8)); } for (const s of [-1, 1]) handle.add('handle', at(tube(5.45, 3.95, 25, 'y', 32), [s * 64, 68.4, P[2][1]])); }

  // ---- base: a floor with the port bays cut out of it, the walls around them, the bays' ceilings, and a forest of posts ----
  const base = out['shell-base'] = new Part('shell-base'), floor = 1.6, U = D.covers, GV = U.groove, RIM = seam - 0.05;
  const mouths = merge(P.map(([x, z]) => at(cyl(5.95, 36, 'y', 40), [x, 17.8, z]))), bowl = ([x, z, r, d], g = 0) => { const s = ball(1, 52); s.rotateY(0.07 + r * 0.013); s.scale(r + g, d + g, r + g); return at(s, [x, floor, z]); };
  let b = ext('y', plan(), floor, RIM + 6, { bevel: 2, seg: 5 }); b = common(b, slab('base.floor', floor - 0.5, 4.41)); const tunnel = at(cyl(GV.r, 24, 'x', 48), [-70.9, floor, GV.z]); b = cut(b, mouths, tunnel, merge(U.dimples.map(([x, z]) => at(cyl(2.7, 12, 'y', 28), [x, 4, z])))); base.add('shell', b);
  const Q = D.screws, pilots = merge([...Q.right.map(z => [Q.x, z]), ...[...Q.left, ...Q.leftHidden].map(z => [-Q.x, z]), ...[...Q.back, Q.backHidden].map(x => [x, Q.backZ])].map(([x, z]) => at(cyl(1.6, 9, 'y', 20), [x, 29.8, z])));
  base.add('shell', cut(slab('base.walls', 4.4, 23.24), mouths, tunnel, ...[-53.8, -31].flatMap(z => [span(13.9, 17, 4, 12.2, z - 3.6, z + 3.6), span(51.5, 54.95, 4, 12.2, z - 3.6, z + 3.6)])), cut(slab('base.ceiling', 23.2, 25.4), mouths, span(-50.4, -43, 20, 30, 30, 42.6), span(-26.4, -10.2, 20, 30, 35.6, 43), span(20.4, 48.2, 20, 30, -60, -45.4)), cut(slab('base.bosses', 25.3, 33.2), span(-60, 60, 26.2, 40, 57, 63.1), span(-58, -50, 26.2, 40, 50, 60), span(-50, 50, 25, 40, 69.7, 72), span(-50, 50, 29.3, 40, 62, 72), span(30, 41, 25, 40, -64.2, -62), span(59, 61.1, 25, 40, 40, 53), pilots), cut(slab('base.tall', 33.15, 50.4), span(30, 41, 25, 60, -64.2, -62), span(59, 70, 34.4, 60, 40, 55)), at(cyl(2.9, 16.2, 'y', 28), [64.3, 42.4, 47.9])); base.add('shell', cut(ext('y', plan(), 25.3, RIM, { holes: [plan(1.25, 2.6)] }), span(-70, 70, 12.7, RIM + 2, ZB - 2, ZB + 6))); // the edge the top fits into
  // finger scoops beside each cover, seen from inside as bowls, and a half-round groove out to the left
  const bays = Object.values(U.bays).map(c => c.outline), over = (x, z) => bays.some(o => inside(shrink(o, -1), x, z)); for (const c of U.scoops) { const skin = cut(bowl(c, 1.4), bowl(c), span(-90, 90, -20, 4.3, -90, 90)); base.add('shell', cut(skin, ...bays.map(o => ext('y', o, -5, 20)))); }
  { const arch = (r) => Array.from({ length: 33 }, (_, k) => { const low = Math.asin(0.6 / r), from = (z) => Math.max(low, Math.acos(Math.min(1, Math.abs(z - GV.z) / r))), a0 = from(34.9), a1 = Math.PI - from(14.5), a = a0 + (a1 - a0) * k / 32; return [GV.z + r * Math.cos(a), floor + r * Math.sin(a)]; }); const roof = () => [...arch(GV.r + 1.4), ...arch(GV.r).reverse()]; base.add('shell', ext('x', roof(), Math.max(GV.x[0], -X + 0.02), GV.x[1]), common(ext('x', roof(), GV.x[1] - 0.05, -59.6), span(-64, -59, 4, 12, 13, 18.2))); } // the last piece closes the corner where the groove meets the scoop
  // the lip around each bay that its cover rests on, and the ledges that the serial covers catch behind
  base.add('shell', cut(slab('base.lip', 4.35, 7), tunnel, merge(U.dimples.map(([x, z]) => at(cyl(2.7, 6, 'y', 28), [x, 3.6, z])))), slab('base.catch', 6.95, 8.4), slab('base.scoop', 10.4, 13.2));
  // three round holes in the underside, closed 5 mm up, as in the scan. The screws of the Game Boy Player go into two of them
  for (const [x, z] of U.dimples) base.add('shell', cut(at(cyl(3.9, 6, 'y', 28), [x, 7, z]), at(cyl(2.7, 6, 'y', 28), [x, 3.6, z])));
  // the lip along the back, which the back panel stands on, and the two sides of its frame
  base.add('shell', cut(loft([[3.9, 5, 3.4], [4.5, 3.4, 2.4], [5.6, 1.8, 1.2], [7, 0.8, 0.4], [8.6, 0, 0], [12.6, 0, 0], [seam - 0.05, 0, 0]].map(([y, g, k]) => rim(y, EDGE(y) + 0.9 - g, REAR + LEAN(y) + 0.9 + k, SIDE + Math.min(k, 1) * 0.4, EDGE(y) - 0.4 - g))), lean(ext('z', PANEL(-0.35), REAR - 6, ZB + 6)), span(-66, 66, 9.4, 40, -80.6, ZB + 6)));
  // hollow posts for the four case screws. The front pair is taller
  P.forEach(([x, z]) => { const t = z > 0 ? 50.24 : 47.25, end = z > 0 ? 58.3 : 55.4; base.add('shell', at(lathe([[2.2, 35.8], [5.9, 35.8], [5.9, 4], [6.9, 4], [6.9, 25], [6.6, t], [2.95, t], [2.95, end], [2.2, end], [2.2, 35.8]], 'y', 40), [x, 0, z])); });
  // the metal springs that ground whatever is plugged in
  for (const [x, z, a] of [[22.6, 56, 0], [32.8, 56, 0], [14.6, -30.6, 1], [14.6, -53.6, 1]]) base.add('steel', at(a ? at(box(3.4, 7.8, 1, 0.4), [0, 0, 0], [0, 90 * DEG, 0]) : box(3.4, 7.8, 1, 0.4), [x, 15, z]));
  // rubber feet clipped into the front edge, and two moulded pads at the back
  for (const x of [-49.8, 49.8]) { base.add('rubber', span(x - 3.4, x + 3.4, D.body.feet + 0.6, 7.4, Z - 2, Z + 0.5, 0.5)); base.add('rubber', span(x - 3.4, x + 3.4, D.body.feet, 2.4, Z - 11, Z + 0.2, 0.6)); } base.add('shell', slab('base.pads', D.body.feet, floor + 0.4, { bevel: 0.5 }));
  // rating label on the underside, the way it reads with the console upside down and its front toward you
  const lx = -31.6, lz = -20.8, ink = (g, x, y, k = base) => k.add('ink', at(at(g, [x, y, 0.03]), [lx, floor - 0.03, lz], [90 * DEG, 0, Math.PI])), left = (s, size, x, y, o) => ink(words(s, size, { align: 'left', ...o }), x, y);
  base.print('label', fill(rect(-29.2, 29.2, -23.6, 23.6, 1.5)), [lx, floor - 0.02, lz], 'down', Math.PI);
  ink(flat(emblem(8)), -22.4, 18.5); ink(flat(wordmark(17.6)), -7.8, 18.5); ink(flat(nintendo(15)), 18, 18.7);
  for (const [name, revs] of [['DOL-001(USA)', ['DOL-001', 'DOL-001-late']], ['DOL-101(USA)', ['DOL-101']], ['DOL-002(BRA)', ['DOL-002']]]) { const k = base.child(new Part('')); k.rev = revs; ink(words(`${name}    RATING : DC12V 39W`, 1.5, { align: 'left', weight: 0.15 }), -26, 12.4, k); }
  ['PATENTS ISSUED AND PENDING. SEE BOOKLET. 2001 Nintendo', 'THIS DEVICE COMPLIES WITH PART 15 OF THE FCC RULES.', 'THIS CLASS B DIGITAL APPARATUS COMPLIES WITH ICES-003.', 'CET APPAREIL NUMERIQUE EST CONFORME A LA NORME NMB-003.', 'THIS PRODUCT COMPLIES WITH 21 CFR 1040.10.', '', 'Nintendo Co.,Ltd.', '11-1 KAMITOBA HOKOTATE-CHO, MINAMI-KU, KYOTO, JAPAN'].forEach((s, i) => s && left(s, 1.05, -26, 8.6 - i * 2.9, { weight: 0.13, gap: 0.2 })); left('MADE IN JAPAN', 1.2, -26, -20.6); ink(words('L-DOL-USA', 1.2, { align: 'right' }), 26, -20.6);
  // the serial number sticker. Its bars are made up
  base.print('sticker', fill(rect(-24.4, 24.4, -7, 7, 0.8)), [-26.6, floor - 0.02, -56.6], 'down', Math.PI); { let x = -21.6, i = 0; const bars = []; while (x < 21) { const w = 0.22 + ((i * 7 + 3) % 5) * 0.13; bars.push([x + w / 2, -5.2, x + w / 2, 3, w]); x += w + 0.24 + ((i * 11 + 5) % 4) * 0.15; i++; } base.add('inkDark', at(at(lines(bars), [0, 0, 0.03]), [-26.6, floor - 0.03, -56.6], [90 * DEG, 0, Math.PI])); }
  // the graphics maker's badge at the front corner
  base.print('inkGrey', fill(rect(-5, 5, -3.6, 3.6, 0.5)), [66, 13, Z + 0.03], 'front').print('emboss', text('ATi', 3, { weight: 0.2, gap: 0.2 }), [66, 12.4, Z + 0.06], 'front').print('emboss', words('GRAPHICS BY', 0.9), [66, 15.3, Z + 0.06], 'front');

  // ---- port covers: flat plates that lie flush with the underside, with ribs behind them and clips to squeeze in the finger scoops. The two serial covers are traced from scans. No scan of the Hi Speed cover exists, so it follows the opening it sits in ----
  const f1 = floor + 2.05, wall = (k, x0, x1, z0, z1, y = 17) => k.add('shell', span(x0, x1, floor + 1.4, y, z0, z1, 0.3)), label = (id, c) => { const lab = new Part(''); if (id === 'cover-serial-2') lab.rev = ['DOL-001', 'DOL-002']; out[id].child(lab).print('shellInk', words(c.label, 2.55, { width: 1.68 * c.label.length }), [c.at[0], floor - 0.03, c.at[1]], 'down', Math.PI); };
  for (const [id, c] of Object.entries(U.parts)) { const k = out[id] = new Part(id), n = { 'cover-serial-1': 'serial1', 'cover-serial-2': 'serial2' }[id];
    const beyond = cut(span(-80, -70.6, 4.2, 40, 13, 36.4), at(cyl(GV.r - 0.25, 30, 'x', 48), [-75, floor, GV.z])), fit = (g) => n === 'serial2' ? cut(g, beyond.clone()) : g; // its left end is round, to close the groove
    if (n) k.add('shell', slab(`${n}.plate`, floor, f1, { bevel: 0.25 }), slab(`${n}.low`, f1 - 0.05, 4.28), fit(slab(`${n}.ribs`, 4.25, 9.6)), fit(slab(`${n}.high`, 9.55, n === 'serial1' ? 23 : 14.3)), ...(n === 'serial1' ? [slab('serial1.catchLow', 9.5, 11.8), slab('serial1.catchHigh', 11.7, 14.3)] : []));
    else { let o = c.outline; const [x, z, r] = c.lobe, a = Math.acos((o[0][0] - x) / r) / DEG; o = rounded(o, [1.6, 1.6, 1.4, 0, 0, 1.4, 2.4, 2.4]); k.add('shell', ext('y', [...o, ...arcPts(x, z, r, 360 - a, a, 32)], floor, f1, { bevel: 0.25 })); wall(k, 73, 74.6, -22, -6.6, 18.4); wall(k, 52.4, 53.9, -50, -34.6, 17); k.add('shell', cut(at(tube(r - 1.2, r - 2.4, 0.8, 'y', 72), [x, floor + 2.3, z]), span(13.4, 90, -9, 20, -90, 90))); for (const q of [-7, -63.5]) k.add('shell', span(14.4, 17, floor + 2.9, floor + 4.4, q - 2.4, q + 2.4, 0.3), span(14.4, 16, floor + 1.4, floor + 4.2, q - 2.4, q + 2.4, 0.3)); }
    label(id, c); }

  // ---- back panel. It leans with the back of the case, and its sockets are at the bottom of an upright recess ----
  const rear = out['rear-panel'] = new Part('rear-panel', [0, 8, ZB]), o = REAR + 0.15, deep = -76.9, face = (y) => o + LEAN(y), dc = D.dc, first = (k) => TRACED[k][0];
  const D_ = (g) => { const r = (dc.y[1] - dc.y[0]) / 2 + g, cy = (dc.y[0] + dc.y[1]) / 2, cx = dc.x[1] - r + g; return [...arcPts(cx, cy, r, -90, 90, 20), ...rounded([[dc.x[0] - g, cy + r], [dc.x[0] - g, cy - r]], 0)]; };
  const plain = PANEL(), notch = [32, -32].flatMap(x => [[x + 5.4, 72.6], [x + 5.4, 67.4], [x - 5.4, 67.4], [x - 5.4, 72.6]]), front = [...plain.slice(0, 4), ...notch, ...plain.slice(4)], recess = rect(-49.9, 50.3, 14.8, 51.4, 3), D0 = D_(0);
  rear.add('rearPlastic', ...[[0, seam], [seam, 80]].map(([a, b]) => lean(common(ext('z', front, o, o + 2.2, { bevel: 0.45, holes: [recess, D0] }), span(-90, 90, a, b, -95, -60)))), lean(ext('z', plain, o + 2.1, -80, { holes: [shrink(plain, 1.8)] })));
  rear.add('rearPlastic', ext('z', shrink(recess, -1.9), -81.4, -75, { holes: [recess] }), trace('rear.recess', 'z', deep, -75), trace('rear.sides', 'z', -80.2, -78.6), lean(ext('z', D_(1.8), o + 2, -80.4, { holes: [D0] })), lean(ext('z', D_(1), o - 0.35, o + 0.2, { bevel: 0.15, holes: [D0] })));
  rear.add('rearPlastic', cut(merge([slab('rear.claws', 47.45, 48.7), slab('rear.claws', 53.4, 55)]), merge([2, 3].map(i => at(cyl(3.05, 20, 'y', 32), [P[i][0], 50, P[i][1]]))), ...[2, 3].map(i => span(P[i][0] - 3.05, P[i][0] + 3.05, 40, 60, P[i][1], P[i][1] + 14))), trace('rear.hooks', 'z', -80.2, -76.4)); // what holds it: a flange all round, and a claw around each back post
  for (const x of [-32, 32]) rear.add('rearPlastic', span(x - 6.2, x + 6.2, 66, 72.2, face(70) + 2.2, face(70) + 3.6)); // behind the two notches
  const shade = rear.child(new Part('')); shade.print('shade', fill(rect(-18, 43, 16.6, 29)), [0, 0, -74.9], 'back'); // it is dark behind the vents
  const letters = (str, w, x, y) => { const g = moulded(line(str, 2.6, { width: w })), p = g.attributes.position; at(g, [x, y, face(y) - 0.02], [0, Math.PI, 0]); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.055 * (p.getY(i) - y)); return g; };
  const digitalLabel = rear.child(new Part('')); digitalLabel.rev = ['DOL-001', 'DOL-001-late', 'DOL-002']; digitalLabel.add('shellInk', letters('DIGITAL AV OUT', 23.9, 5.5, 54.75)); rear.add('shellInk', letters('ANALOG AV OUT', 24.3, -24.65, 54.75), letters('DC 12V IN', 15.1, -29.25, 62.35));
  const plug = rear.child(new Part('')); plug.rev = ['DOL-101']; plug.add('rearPlastic', ext('z', shrink(TRACED['rear.digital'][0][0], -0.6), deep + 0.1, -74.8)); // the DOL-101 has no digital opening
  const noPort = base.child(new Part('')); noPort.rev = ['DOL-101', 'DOL-001-late']; noPort.add('shell', span(-51, -42.2, 23.4, 25.2, 29.6, 43, 0.2)); // plastic where Serial Port 2 would be

  // ---- case screws, driven up from underneath ----
  P.forEach(([x, z], i) => { const k = out[`screw-case-${i + 1}`] = new Part(`screw-case-${i + 1}`, [x, 32, z]); for (const [mat, g] of Object.entries(gamebit({}))) k.add(mat, at(g, [x, 35.7, z], [Math.PI, 0, 0])); });
  return out;
}
/** Move an outline inward by g. Good enough for simple rounded shapes. */
export function shrink(pts, g) { const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), k = area > 0 ? 1 : -1; return pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1; return [p[0] - k * t[1] / l * g, p[1] + k * t[0] / l * g]; }); }
const inside = (pts, x, z) => pts.reduce((r, p, i) => { const q = pts.at(i - 1); return (p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0] ? !r : r; }, false);
/** Sort a geometry's triangles in two by where their middles are. */
function split(g, test) { const a = g.index ? g.toNonIndexed() : g, P = a.attributes.position.array, N = a.attributes.normal.array, sets = [[[], []], [[], []]]; for (let i = 0; i < P.length; i += 9) { const m = [0, 1, 2].map(k => (P[i + k] + P[i + 3 + k] + P[i + 6 + k]) / 3), [p, n] = sets[test(m) ? 0 : 1]; for (let k = 0; k < 9; k++) { p.push(P[i + k]); n.push(N[i + k]); } } return sets.map(([p, n]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); return o; }); }
