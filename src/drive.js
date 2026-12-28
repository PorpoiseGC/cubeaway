// The disc drive in its plastic tray, with its metal underside, circuit board, cables and lid switches. Also the game disc.
import { Part, box, span, cyl, lathe, tube, ext, cut, at, rect, rounded, circle, arcPts, text, wire, band, ball, DEG } from './kit.js';
import { screwGeometry, shrink } from './shell.js';
import { chip, smd } from './board.js';

export function buildDrive(D) {
  const [cx, cz] = D.spindle, L = D.levels, out = {}, d = out.drive = new Part('drive'), p = (...g) => d.add('plastic', ...g);
  // Outlines were traced in pixels from a photo taken straight down (FlippyDrive docs, 4X1A7479, shown at 1800 px). The scale is the one that camera has at the height of the tray, from tools/measure/inside.mjs.
  const T = (pts) => pts.map(([x, y]) => [(x - 869) * 0.1175, (y - 672) * 0.1175]), [y0, y1] = L.tray, [c0, c1] = L.chassis, DECK = 73.6;
  const plan = T([[602, 160], [1050, 160], [1050, 268], [1345, 268], [1345, 372], [1268, 372], [1268, 515], [1345, 600], [1345, 1062], [1345, 1100], [490, 1100], [490, 515], [590, 515], [590, 392], [540, 392], [540, 330], [602, 330]]), inner = shrink(plan, 1.6);
  p(ext('y', plan, DECK - 1.8, DECK, { holes: [circle(cx, cz, 38, 56), rect(-5, 5, cz - 47.6, cz - 42.4)] })); p(ext('y', plan, y0, y1, { holes: [inner], crease: 25 })); for (const [x, z] of [[-10, -52], [18.5, -52], [36, -46]]) p(span(x - 0.7, x + 0.7, DECK - 0.1, y1 - 5, z - 5, z + 5));
  // the back right corner is closed over, with a hole for its mount, and a ledge runs down the right side
  { const m = D.mounts[2]; p(ext('y', [[22.6, -45.6], [54.4, -45.6], [54.4, -36.6], [45.6, -36.6], [45.6, -17.6], [31, -17.6], [29.2, -26], [29.2, -43], [22.6, -43]], 83.4, 85, { holes: [circle(...m, 8, 36)] })); p(at(tube(8, 7.3, 11, 'y', 36), [m[0], 79.4, m[1]])); }
  // four rubber mounts
  for (const [x, z] of D.mounts) { p(at(tube(7.2, 3.4, 5, 'y', 32), [x, DECK + 2.4, z])); d.add('rubber', at(lathe([[2.1, 0], [6.4, 0], [6.7, 1.2], [5.4, 2.4], [4.6, 3.8], [5.2, 5.4], [4.4, 6.6], [2.1, 6.6]], 'y', 32), [x, L.mountTop - 5.2, z])); d.add('screwDark', at(screwGeometry({ head: 2.6, headHeight: 1.4, thread: 1.6, length: 8 }), [x, L.mountTop + 1.42, z])); }
  // arm at the front right, and the leg under it that the mod cable passes behind
  p(span(54, 71.6, 74, 84.3, 45.8, 50.3, 0.5), span(66, 71.4, L.shieldTop + 1.4, 74.2, 46.4, 50.2, 0.4)); p(at(lathe([[0.9, 0], [1.3, 0], [2.1, 2.4], [2.1, 8], [0.9, 8], [0.9, 0]], 'y', 24), [69, 50.6, 48.6]));
  // small feet that stand on the top shield
  for (const [x, z] of [[-26, -40], [50, -40], [-40, 30], [53, 20]]) d.add('rubber', at(cyl(3, c0 - L.shieldTop - 0.1, 'y', 20), [x, (c0 + L.shieldTop) / 2, z]));
  d.print('inkDark', text('4.5M', 2.8), [44.5, DECK + 0.03, -40]);

  // ---- the mechanism under the disc: a keyhole-shaped dust cover, laser sled, spindle, and the motor housing at the right ----
  const mech = d.child(new Part('drive-mechanism')), ty = L.cover, soft = (...g) => mech.add('plasticSoft', ...g), R = 42, dome = (x0, x1, z, up) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [x0 + (x1 - x0) * u, z - up * (1 - (2 * u - 1) ** 2)]; });
  const keyhole = (g) => { const r = R - g, lx = -28.6 + g, rx = 31.4 - g, junction = (x) => Math.atan2(-Math.sqrt(r * r - (x - cx) ** 2), x - cx) / DEG; return [...arcPts(cx, cz, r, junction(rx), junction(lx) + 360, 64), ...dome(lx, rx, -41 + g, 3.4)]; }, key = keyhole(0), hubHole = circle(cx, cz, 15.8, 56), slot = rect(cx - 4.8, cx + 4.8, cz - 45.6, cz - 16.4, 0.6);
  mech.add('plastic', ext('y', keyhole(4.2), DECK + 0.6, ty - 3.9, { holes: [keyhole(5.6)] })); soft(ext('y', key, ty - 7.4, ty - 3.9, { holes: [keyhole(1.3)] }), ext('y', key, ty - 4, ty - 1.1, { bevel: 0.7, holes: [slot, hubHole] }));
  const drop = [...Array.from({ length: 41 }, (_, i) => { const a = Math.PI * i / 40; return [1.4 + 30.4 * Math.cos(a), -4 + 36.4 * Math.sin(a)]; }), [-28.4, -18], ...dome(-26.6, 29.4, -39.4, 3.2), [31.2, -18]]; soft(ext('y', drop, ty - 1.3, ty, { bevel: 0.6, holes: [slot, hubHole] })); mech.add('plastic', at(tube(15.7, 12.6, 2.6, 'y', 56), [cx, ty - 1.4, cz]));
  mech.add('plasticSoft', at(lathe([[0, 0], [16.6, 0], [16.6, 15.4], [15.8, 16.4], [0, 16.4]], 'y', 56), [37, DECK + 0.4, 2.4])); for (const [x, z] of [[-33.5, -7.4], [49, 14.6 - 6], [17, 45.6]]) mech.add('screwDark', at(cyl(1.3, 0.3, 'y', 20), [x, x > 40 ? DECK + 16.95 : ty - 1, z]));
  const hub = mech.child(new Part('spindle', [cx, ty, cz])); hub.add('plastic', at(lathe([[0, -6], [12, -6], [12, 0.2], [11.6, 1.3], [7.9, 1.3], [7.4, 1.7], [7.2, 4.4], [6.4, 5], [0, 5]], 'y', 56), [cx, ty, cz])); hub.add('chrome', at(cyl(4.1, 0.4, 'y', 40), [cx, ty + 5.1, cz])); for (const a of [90, 210, 330]) hub.add('steel', at(ball(0.9, 14), [cx + 6.5 * Math.cos(a * DEG), ty + 3.4, cz + 6.5 * Math.sin(a * DEG)]));
  const sled = mech.child(new Part('laser')); sled.add('plastic', span(cx - 4, cx + 4, ty - 6, ty - 1.6, cz - 35, cz - 17.4, 0.4), span(cx - 7.2, cx + 7.2, ty - 9.6, ty - 5.9, cz - 32, cz - 19, 0.4)); sled.add('steel', span(cx - 3, cx + 3, ty - 1.8, ty - 0.9, cz - 26, cz - 19.6, 0.3), at(tube(2.4, 1.6, 0.7, 'y', 28), [cx, ty - 0.6, cz - 22.6]), span(cx - 3.4, cx + 3.4, ty - 1.8, ty - 1.1, cz - 33.6, cz - 31.4, 0.2)); sled.add('lens', at(lathe([[1.7, 0], [1.4, 0.5], [0.7, 0.8], [0, 0.9]], 'y', 24), [cx, ty - 0.8, cz - 22.6])); for (const s of [-1, 1]) mech.add('steel', at(cyl(0.9, 40, 'z', 16), [cx + s * 9, ty - 7.6, cz - 34]));
  sled.add('ribbonOrange', band([[cx, ty - 4.4, cz - 34.4], [cx, ty - 4.2, cz - 38], [cx, ty - 4.8, cz - 41.6], [cx, ty - 9, cz - 44.4], [cx, DECK + 4, cz - 45], [cx, DECK - 4, cz - 45], [cx, 66.2, cz - 44], [cx, 65.7, cz - 41]], 6.4, 0.2));

  // ---- metal underside: a shallow tray with a wall along the right, back and left ----
  const under = [[-31, -44.4], [57.2, -44.4], [57.2, 45], [-43, 45], [-43, -17], [-31, -17]], [qx, qz] = D.drivePort.at, ch = d.child(new Part('drive-chassis')), s = (...g) => ch.add('steelDull', ...g);
  s(ext('y', under, c0, c0 + 0.8, { holes: [circle(cx, cz, 13, 32), rect(-34, -18, -8, 22, 2), rect(qx - 14.6, qx + 14.6, qz - 4.6, qz + 3.7)] })); s(ext('x', rounded([[-44.4, c0], [45, c0], [45, c1], [20, c1], [16, c1 - 3], [-18, c1 - 3], [-22, c1], [-44.4, c1]], 0.6), 57.2, 58, { holes: [rect(-37, -34, 60, 63, 0.3)] })); s(span(-31, 38, c0, c1, -45.2, -44.4), span(-43.8, -43, c0, c1, -17, 45), span(-43, -31, c0, c1, -17.8, -17), span(-31.8, -31, c0, c1, -44.4, -17.8), span(-43, 20, c0, 60, 45, 45.8)); ch.print('inkGrey', text('2', 4, { weight: 0.06 }), [58.05, 62.6, 12], 'right');

  // ---- the drive's own circuit board, face down, whose plug reaches down into P9 ----
  const bd = d.child(new Part('drive-board')), by = 61.4; bd.add('pcb', ext('y', rounded([[-30, -43.4], [56, -43.4], [56, 44], [-42, 44], [-42, -16], [-30, -16]], 1.4), by, by + 1.4, { holes: [circle(cx, cz, 14, 32)] })); const face = new Part('q'); chip(face, 'chip', { x: 28, z: 18, y: 0, w: 16, d: 16, h: 1.2, pins: 26, pitch: 0.5, legW: 0.24, sides: 'xz', label: ['Panasonic', 'MN102H'], size: 1.6 }); chip(face, 'chip', { x: -24, z: -20, y: 0, w: 6, d: 14, h: 1.1, pins: 14, pitch: 0.8, legW: 0.3, sides: 'x' }); for (const [x, z] of [[8, 34], [12, 34], [16, 34], [-20, 4], [-24, 4], [44, 2], [44, 6], [0, 36], [20, 36]]) smd(face, x, z, 0, 1.6, 0.8, 0.7); for (const [m, g] of face.mats) bd.add(m, g, [0, by, 0], [Math.PI, 0, 0]);
  for (const o of [-1, 1]) bd.add('plastic', span(qx - 11.3, qx + 11.3, 35, 57, qz + (o > 0 ? 1.15 : -2.3), qz + (o > 0 ? 2.3 : -1.15), 0.2)); bd.add('plastic', span(qx - 13, qx + 13, 45.4, by, qz - 3.4, qz + 3.4, 0.4)); for (let i = 0; i < 16; i++) for (const m of [-1, 1]) bd.add('gold', at(box(0.5, 5, 0.12), [qx + (i - 7.5) * 1.27, 38.4, qz + m * 1.11]));
  bd.add('white', span(-9, 9, by + 1.4, by + 4, cz - 41.6, cz - 38.4, 0.2), span(-22, -8, by + 1.4, by + 4, 40.4, 43.6, 0.2), span(0, 6, by + 1.4, by + 5, 40, 43.6, 0.2), span(43, 51, by + 1.4, by + 5, -42.6, -38.6, 0.2));
  // printed ribbon and motor leads down the front of the tray, over the edge of the board
  d.add('ribbon', band([[-15, 80, 51.7], [-15, 72, 51.7], [-15, 67.6, 50.6], [-15, 66, 47], [-15, 65.6, 43.4]], 12, 0.2)); d.add('blueInk', band([[-11, 79.4, 51.86], [-11, 73, 51.86]], 1.2, 0.05)); p(span(-22, -8, 79, 84, 50.2, 52.6, 0.3), span(1, 7, 79, 84, 50.2, 52.8, 0.3));
  for (const [m, o] of [['wireRed', 0], ['wireBlack', 1.6]]) d.add(m, wire([[3.2 + o, 79.4, 51.8], [3.2 + o, 73, 52], [3 + o, 68.6, 50.6], [2.4 + o, 67.4, 46], [2.2 + o, 67.1, 42]], 0.5));

  // ---- lid switches: two levers on a small brown board, on their own bracket beside the tray ----
  const sw = d.child(new Part('lid-switches')), sy = L.switches; sw.add('plastic', span(25.6, 46, 57, sy - 0.02, -71.4, -69.8, 0.3), span(25.6, 27.2, 57, sy - 0.02, -71.4, -50, 0.3), span(44.4, 46, 57, sy - 0.02, -71.4, -50, 0.3), ext('y', rect(25.6, 46, -71.4, -46.4, 1), sy - 1.8, sy - 0.02)); sw.add('pcbBrown', ext('y', rect(26.6, 45, -70.6, -50.2, 0.8), sy, sy + 1.4));
  for (const x of [32, 39]) { sw.add('plastic', cut(span(x - 3.2, x + 3.2, sy + 1.4, sy + 8.6, -68.8, -59, 0.3), span(x - 1.1, x + 1.1, sy + 5, sy + 10, -70, -60))); sw.add('plasticShiny', at(ext('x', rounded([[-1.4, 0], [1.4, 0], [1.1, 8.4], [2.6, 12.5], [0.4, 13.9], [-1.6, 8.6]], 0.6), -0.8, 0.8), [x, sy + 2.2, -63.4])); }
  sw.add('white', span(38.4, 44.6, sy + 1.4, sy + 6, -57.4, -51.6, 0.3)); sw.add('screw', at(screwGeometry({ head: 1.7, headHeight: 1, thread: 0.8, length: 1.6 }), [31, sy + 1.42, -54.4])); for (const [i, m] of ['wireBlue', 'wireBlue', 'wireBlack'].entries()) sw.add(m, wire([[44.4, sy + 3.4, -56 + i * 1.5], [47.4, sy + 3.2, -55.6 + i * 1.5], [49.4 + i * 0.3, sy, -52.6 + i * 1.3], [48.6 + i * 0.5, sy - 0.6, -48.4 + i * 0.5], [46 + i * 1.3, sy + 1.2, -45], [45.4 + i * 1.6, sy + 1.5, -41]], 0.45));
  return out;
}

/** The game disc, 80 mm across. */
export function buildDisc(D) { const y = D.levels.disc, k = new Part('disc', [D.spindle[0], y, D.spindle[1]]), p = [D.spindle[0], y, D.spindle[1]]; k.add('discFace', at(lathe([[20, 0], [40, 0], [40, 1.2], [20, 1.2], [20, 0]], 'y', 96), p)); k.add('discRing', at(lathe([[7.6, 0], [20, 0], [20, 1.15], [7.6, 1.15], [7.6, 0]], 'y', 64), p)); return { disc: k }; }
