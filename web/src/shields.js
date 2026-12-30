// Sheet metal: the tray under the motherboard, the box over it, the two plates in the base, the ground strips, and the screws that hold it all. Also the heatsink.
import * as THREE from 'three'; import { Part, clean, wire, cyl, ball, span, tube, ext, cut, merge, at, rect, rounded, circle, text, box, DEG } from './kit.js';
import { screwGeometry } from './shell.js';

/** Staggered round holes, as punched in the shield walls. */
export const perforations = (cx, cy, nx, ny, pitch, r) => { const o = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) o.push(circle(cx + (i - (nx - 1) / 2 + (j % 2) / 2) * pitch, cy + (j - (ny - 1) / 2) * pitch * 0.866, r, 12)); return o; };
/** The six heatsink screws go through the motherboard into standoffs on the tray. */
export const SINK = [[-49, -21.5], [-5.7, -26.3], [51.5, -26.3], [-49, 18.6], [2.7, 23.6], [51.5, 24]];
const T = 0.6, FLOOR = 26.35; // metal thickness, and the underside of the tray

export function buildShields(D) {
  const out = {}, S = D.screws, fy = D.levels.flange - T, f = fy - 0.05, h = D.levels.shieldTop, bot = D.board.y, hole = (x, z, r = 1.7) => circle(x, z, r, 16);
  // ---- bottom tray: a flat plate with walls, and a flange at every screw. Windows let the sockets through ----
  const tray = out['shield-bottom'] = new Part('shield-bottom'), rim = 60.3, m = (...g) => tray.add('steelDull', ...g);
  m(ext('y', [[-60.9, -55], [-53.5, -63.9], [53.5, -63.9], [60.9, -55], [60.9, 48.6], [-60.9, 48.6], [-60.9, -29], [-56.4, -29], [-56.4, -42], [-60.9, -42]], FLOOR, FLOOR + T, { holes: [rect(-29.4, -8.6, 34.2, 42.8, 0.5), rect(-51.4, -42.6, 29.2, 43.8, 0.5), rect(21.8, 50.2, -56.2, -47.4, 0.5), rect(-54.6, -43.4, -57.6, -25, 0.5), circle(12, -12, 1.6, 14), circle(-30, -6, 1.6, 14), circle(-22, 20, 1.6, 14)] }));
  for (const s of [-1, 1]) { const g = ext('x', rect(-54.6, 47, FLOOR, f, 0.3), s > 0 ? rim : -rim - T, s > 0 ? rim + T : -rim, { holes: perforations(-4, 30.5, 18, 2, 4.7, 1.6) }); m(s > 0 ? g : cut(g, span(-70, -50, 20, 32.6, -42, -29))); }
  for (const [a, b] of [[-52, -43.4], [-16.4, -8.6], [17.9, 32.2], [39.8, 54]]) m(span(a, b, FLOOR, f, -63.9, -63.3)); m(span(-53, 53, FLOOR, 31.4, -63.9, -63.3), ext('y', rect(-55, 55, 48.4, 62.4, 0.6), FLOOR, FLOOR + T, { holes: [...S.slot.map(p => circle(...p, 3, 24)), rect(-9, 9, 51.4, 58)] }));
  const tab = (x0, x1, z0, z1, holes) => m(ext('y', rect(x0, x1, z0, z1, 1.4), f - T, f, { holes })), edge = rim + 0.2;
  tab(edge, 70, 30, 43.3, [hole(S.x, S.right[0])]); tab(edge, 70, -13, 26.5, [hole(S.x, S.right[1]), hole(S.x, S.right[2])]); tab(edge, 70, -54.6, -20, [hole(S.x, S.right[3]), hole(S.x, S.right[4])]);
  tab(-70, -edge, 32, 46, [hole(-S.x, S.left[0])]); tab(-70, -edge, -27, 25, S.leftHidden.map(z => hole(-S.x, z))); tab(-70, -edge, -54.6, -44, [hole(-S.x, S.left[1])]); // the power lead comes up through the gap at z -36
  for (const [a, b, xs] of [[-52, -43.4, [S.backHidden]], [-16.4, -8.6, [S.back[0]]], [17.9, 32.2, [S.back[1]]], [39.8, 54, [S.back[2]]]]) tab(a, b, -74.4, -63.2, xs.map(x => hole(x, S.backZ)));
  for (const p of SINK) m(at(tube(3, 1.35, bot - FLOOR - T - 0.05, 'y', 20), [p[0], (bot + FLOOR + T) / 2, p[1]])); m(at(text('H1-1', 4.4, { weight: 0.08 }), [30, FLOOR + T + 0.03, 4], [-90 * DEG, 0, 90 * DEG]));
  for (const [x, z] of [[1.8, -5.3], [-10.1, 7.4]]) tray.add('screw', at(screwGeometry({ head: 2.4, headHeight: 1.3, thread: 1.1, length: 0.5 }), [x, FLOOR + T, z])); // two short screws hold the tray to the metal below

  // ---- two plates in the base, over the port bays, and the clips that touch them ----
  const plates = out['shield-base'] = new Part('shield-base'), py = 25.5, pm = (...g) => plates.add('steelDull', ...g);
  pm(ext('y', rounded([[17, -64], [55, -64], [55, -20], [17, -20]], 1.2), py, py + T, { holes: [rect(21.4, 50.6, -56.6, -47)] })); pm(ext('y', rounded([[12, 19], [45, 19], [45, 51.6], [12, 51.6]], 1.6), py, py + T)); for (const [x, z] of [[20, -34], [48, -26], [17, 25], [40, 48]]) pm(at(tube(1.6, 0.8, 0.3, 'y', 18), [x, py + T + 0.05, z]));
  for (const [x, z] of [[67.9, 6], [-66.8, 29.6]]) plates.add('copper', span(x - 1.8, x + 1.8, 26.3, 26.8, z - 2.4, z + 2.4), span(x - 1.8, x + 1.8, 26.7, 33.4, z - 2.4, z - 1.9), span(x - 1.8, x + 1.8, 33.3, 33.8, z - 2.4, z + 1.4));

  // ---- top shield: a folded box over the heatsink. The gap at its front right corner is where the mod cable comes out ----
  const top = out['shield-top'] = new Part('shield-top'), x = 59.4, a0 = -59.4, a1 = 50.4, slotY = D.levels.slotTop + 0.05, [px, pz] = D.drivePort.at, t = (...g) => top.add('steel', ...g);
  t(ext('y', rounded([[-x, a0], [x, a0], [x, a1], [-x, a1]], 0.8), h - T, h, { holes: [rect(-16, 16, -34, 24, 3), rect(-52, -42, -8, 22, 2), rect(px - 15.2, px + 15.2, pz - 5.4, pz + 8.4, 1), ...[[-34, -48], [30, -48], [-40, 40]].map(p => circle(...p, 2.4, 16))] }));
  t(ext('x', rect(a0, a1 - 2.8, fy, h - 0.05, 0.4), x - T, x, { holes: perforations(-6, 46, 9, 5, 4.3, 1.8) }), ext('x', rect(a0, a1, fy, h - 0.05, 0.4), -x, -x + T, { holes: perforations(-2, 46, 17, 5, 4.3, 1.8) }));
  t(ext('z', [[-x, 39.6], [-48, 39.6], [-48, slotY + 0.9], [TAB.x, slotY + 0.9], [TAB.x, TAB.y], [x, TAB.y], [x, h - 0.05], [-x, h - 0.05]], a1 - T, a1), ext('z', [[-x, fy], [-43.6, fy], [-43.6, 47.1], [18.2, 47.1], [18.2, fy], [x, fy], [x, h - 0.05], [-x, h - 0.05]], a0, a0 + T));
  t(ext('y', rounded([[x - 0.4, 47], [59.8, 47], [60.6, 43.3], [71, 43.3], [71, 33], [68.5, 31], [68.5, 28], [71, 26], [71, 9], [68.5, 7], [68.5, 3], [71, 1], [71, -56], [x - 0.4, -56]], 1), fy, fy + T, { holes: S.right.map(z => hole(S.x, z)) }));
  t(ext('y', [[-71, -56], [-x + 0.4, -56], [-x + 0.4, 46], [-71, 46], [-71, -32], [-66.6, -33], [-66.6, -42], [-71, -43]], fy, fy + T, { holes: [...S.left, ...S.leftHidden].map(z => hole(-S.x, z)) }));
  for (const [a, b, xs] of [[-52, -43.4, [S.backHidden]], [-16.4, -8.6, [S.back[0]]], [17.9, 32.2, [S.back[1]]], [39.8, 54, [S.back[2]]]]) t(ext('y', rect(a, b, -74.4, a0 + 0.4, 1), fy, fy + T, { holes: xs.map(q => hole(q, S.backZ)) })); t(span(-16.4, -8.6, fy, 47.3, a0, a0 + T));
  for (const s of [-1, 1]) { const c = s * 28.5; t(ext('y', rect(c - 18.6, c + 18.6, a1 - 0.3, 62.5, 1), slotY, slotY + 0.5, { holes: S.slot.filter(p => Math.sign(p[0]) === s).map(p => hole(...p, 1.3)) })); t(span(c - 18.6, c + 18.6, slotY, slotY + 1.1, a1 - T, a1)); }
  // the flap at the front right corner. A slit runs down beside it, and bending its free edge outward makes room for the mod cable
  { const g = (x0, x1, y0, y1, z0, z1, nx, ny) => at(clean(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, nx, ny, 1)), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), k = top.child(new Part('shield-tab')); k.add('steel', g(TAB.x + 0.03, x, fy, TAB.y - 0.03, a1 - T, a1, 18, 30), g(TAB.x + 0.4, x - 2.6, fy, fy + T, a1, a1 + 4.4, 12, 1)); }
  top.print('inkGrey', text('2', 5, { weight: 0.06 }), [x + 0.05, 51, 24], 'right');

  // ---- the two spring strips that ground the front panel ----
  D.slots.x.forEach((c, i) => { const id = i ? 'ground-strip-b' : 'ground-strip-a', k = out[id] = new Part(id), y = slotY + 0.55; k.add('steel', ext('y', rect(c - 18, c + 18, 55.6, 61.6, 1), y, y + 0.5, { holes: S.slot.filter(p => Math.sign(p[0]) === Math.sign(c)).map(p => hole(...p, 1.3)) })); for (let j = 0; j < 6; j++) k.add('steel', at(box(3, 0.4, 7, 0.1), [c + (j - 2.5) * 3.7, y + 1.7, 63.6], [-24 * DEG, 0, 0])); });

  // ---- screws ----
  let n = 0; const screw = (id, sx, sy, sz, o) => { const k = out[id] = new Part(id, [sx, sy, sz]); k.add('screw', at(screwGeometry(o), [sx, sy, sz])); }, y = fy + T + 0.02, foot = BRACKET + 0.02;
  const big = { head: 2.6, headHeight: 1.9, thread: 1.45, length: 7.6 }, long = { ...big, length: 10 }; for (const z of S.right) screw(`screw-drive-${++n}`, S.x, y, z, big); for (const z of S.left) screw(`screw-drive-${++n}`, -S.x, y + foot, z, long); for (const q of S.back) screw(`screw-drive-${++n}`, q, y, S.backZ, big);
  n = 0; for (const z of S.leftHidden) screw(`screw-hidden-${++n}`, -S.x, y, z, big); screw(`screw-hidden-${++n}`, S.backHidden, y, S.backZ, big);
  S.slot.forEach(([sx, sz], i) => screw(`screw-slot-${i + 1}`, sx, slotY + 1.07, sz, { head: 2.1, headHeight: 1.2, thread: 1, length: 8 })); return out;
}
/** The flap at the front right corner of the top shield: its fixed edge, how high the slit beside it goes, how wide it is, and how far its free edge moves when it is bent, in mm. */
export const TAB = { x: 52.4, y: 53.2, wide: 7, bend: 2.8 };
/** Bends the flap: 0 as it was made, 1 with enough room for the cable. The metal curves from its fixed edges toward the free corner. */
export function bendTab(mesh, t) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, o = mesh.userData.flat0 ||= { p: P.array.slice(), n: N.array.slice() };
  for (let i = 0; i < P.count; i++) { const [x, y, z] = [0, 1, 2].map(k => o.p[i * 3 + k]), [a, b, c] = [0, 1, 2].map(k => o.n[i * 3 + k]), u = Math.max(0, (x - TAB.x) / TAB.wide), w = Math.min(1, Math.max(0, (TAB.y - y) / 4)), v = w * w * (3 - 2 * w), A = TAB.bend * t, dx = u ? A * v * 1.3 * u ** 0.3 / TAB.wide : 0, dy = -A * u ** 1.3 * 6 * w * (1 - w) / 4; P.setXYZ(i, x, y, z + A * u ** 1.3 * v); const n = [a - dx * c, b - dy * c, c], l = Math.hypot(...n); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); }
  P.needsUpdate = N.needsUpdate = true; g.boundsTree = undefined; g.computeBoundingBox(); g.computeBoundingSphere();
}
/** Thickness of the fan assembly's two feet, which sit between the shield and their screws. */
export const BRACKET = 2.4;

/** Long-nosed pliers, holding the flap by its free edge. */
export function buildPliers() {
  const k = new Part('pliers', [57.7, 42, 50.1]), jaw = (s) => ext('y', [[55.8, 0.36], [55.8, 1], [60, 1.7], [73, 4.6], [84, 6], [84, 0.36]].map(([x, z]) => [x, 50.1 + s * z]), 39.6, 44.4, { bevel: 0.2 });
  k.add('steelDull', jaw(1), jaw(-1), at(cyl(7.6, 7, 'y', 40), [87, 42, 50.1])); k.add('screwDark', at(cyl(3, 7.8, 'y', 28), [87, 42, 50.1]));
  for (const s of [-1, 1]) k.add('grip', wire([[90, 42, 50.1 + s * 3], [104, 42, 50.1 + s * 11], [125, 42, 50.1 + s * 16], [150, 42, 50.1 + s * 16], [176, 42, 50.1 + s * 12]], 3.8, 60), at(ball(3.8), [176, 42, 50.1 + s * 12]), at(ball(3.8), [90, 42, 50.1 + s * 3])); return { pliers: k };
}

export function buildHeatsink(D) {
  const k = new Part('heatsink'), y0 = D.board.y + D.board.t + 3.3, X = 56, out = { heatsink: k };
  k.add('aluminium', ext('y', rounded([[-X, -26], [-43, -26], [-43, -31], [X, -31], [X, 29], [-X, 29]], 0.8), y0, y0 + 3, { bevel: 0.25, holes: SINK.map(p => circle(...p, 1.7, 16)) }));
  // fins run the width of the console. Where a screw is, the fins stop short of it
  const fin = (z, h, x0 = -X) => { let runs = [[x0, X]]; for (const [sx, sz] of SINK) if (Math.abs(sz - z - 0.4) < 3.4) runs = runs.flatMap(([a, b]) => [[a, Math.min(b, sx - 3.4)], [Math.max(a, sx + 3.4), b]].filter(([p, q]) => q - p > 1)); for (const [a, b] of runs) k.add('aluminium', span(a, b, y0 + 2.8, y0 + h, z, z + 0.8)); };
  for (let i = 0; i < 15; i++) { const z = -30.8 + i * 4.2; fin(z, i === 14 ? 15 : 17, z < -26 ? -43 : -X); }
  for (const p of SINK) k.add('aluminium', at(tube(3, 1.7, 3.2, 'y', 20), [p[0], y0 - 1.6, p[1]]));
  SINK.forEach((p, i) => { const s = out[`screw-heatsink-${i + 1}`] = new Part(`screw-heatsink-${i + 1}`, [p[0], y0 + 3, p[1]]); s.add('screw', at(screwGeometry({ head: 2.4, headHeight: 1.5, thread: 1.25, length: 9 }), [p[0], y0 + 3.02, p[1]])); }); return out;
}
