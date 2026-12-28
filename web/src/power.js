// Power and cooling: the fan with the power inlet and switch built onto it, the leads, and the power supply board under the motherboard.
import { Part, box, span, cyl, lathe, tube, ext, cut, merge, at, rect, rounded, circle, arcPts, text, lines, fill, wire, random, DEG } from './kit.js';
import { screwGeometry } from './shell.js';
import { chip, smd, can } from './board.js';
import { perforations, BRACKET } from './shields.js';

export function buildFan(D) {
  const k = new Part('fan-assembly', [-68, 36, 0]), cx = -65, cy = 66, cz = -1, r = 23, L = D.levels, S = D.screws, base = L.flange + 0.05, p = (...g) => k.add('plastic', ...g);
  // the fan: a square frame, open on the outside, with the motor on four slanted struts
  p(ext('x', rect(cz - 25.4, cz + 25.4, cy - 25.4, cy + 25.4, 2.4), -69.4, -60.6, { bevel: 0.4, holes: [circle(cz, cy, r + 0.7, 64)] })); p(at(cyl(10.4, 1.4, 'x', 40), [-68.7, cy, cz])); for (const a of [38, 128, 218, 308]) p(at(at(box(1.6, 15, 3), [0, 17, 0], [0, 0, 0]), [-68.5, cy, cz], [a * DEG, 0, 0]));
  k.print('label', fill(circle(0, 0, 9.4, 40)), [-69.43, cy, cz], 'left').print('ink', text('Nidec', 3, { weight: 0.17, gap: 0.22 }), [-69.46, cy + 2, cz], 'left').print('ink', text('DC BRUSHLESS\nDC12V', 1.1), [-69.46, cy - 3, cz], 'left');
  const rotor = k.child(new Part('fan-rotor', [-64, cy, cz])); rotor.add('plasticShiny', at(lathe([[0, -3.3], [9.4, -3.3], [9.8, -2.9], [9.8, 3], [0, 3]], 'x', 44), [-64, cy, cz]));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * Math.PI, rows = []; for (let q = 0; q <= 7; q++) { const u = q / 7, R = 9.6 + (r - 10.4) * u, s = a + 0.3 * u, by = cy + R * Math.cos(s), bz = cz + R * Math.sin(s), w = 3.6 + 3 * u, c = Math.cos(0.5), n = Math.sin(0.5) * 5.4 / w; rows.push([[-64 - w * n, by + Math.sin(s) * w * c, bz - Math.cos(s) * w * c], [-64 + w * n, by - Math.sin(s) * w * c, bz + Math.cos(s) * w * c]]); } rotor.add('plasticShiny', blade(rows, 0.8)); }
  // the duct behind it: down the side of the shield, whose holes it draws through, and up over its edge
  p(span(-69.4, -53, cy + 25.5, cy + 27.2, -28, 25.6, 0.4)); for (const z of [-28, 24.5]) p(ext('z', [[-69.4, base + 0.2], [-59.7, base + 0.2], [-59.7, L.shieldTop + 0.6], [-53, L.shieldTop + 0.6], [-53, cy + 26], [-69.4, cy + 26]], z, z + 1.1)); p(span(-54.3, -53, L.shieldTop + 0.6, cy + 26, -28, 25.6, 0.3));
  // two feet, each under a drive screw
  const foot = (z0, z1, sz) => p(ext('y', rect(-70.6, -60, z0, z1, 1.2), base, base + BRACKET - 0.05, { holes: [circle(-S.x, sz, 1.8, 16)] })); foot(25.7, 46, S.left[0]); p(ext('y', [[-70.6, -55.6], [-60, -55.6], [-60, -28.1], [-70.6, -28.1], [-70.6, -32], [-66.6, -33], [-66.6, -42], [-70.6, -43]], base, base + BRACKET - 0.05, { holes: [circle(-S.x, S.left[1], 1.8, 16)] })); p(span(-61.2, -59.9, base + BRACKET - 0.1, 62, 25, 34, 0.3), span(-61.2, -59.9, base + BRACKET - 0.1, 62, -46, -27.6, 0.3));
  // arm that carries the power board over the shield
  const by = L.power; p(span(-61.2, -42, L.shieldTop + 0.8, L.shieldTop + 2.6, -57, -28.2, 0.4)); for (const [x, z] of [[-47, -55.8], [-59, -34.6], [-59, -45], [-41, -47.5]]) p(at(tube(2.4, 1, by - L.shieldTop - 2.5, 'y', 20), [x, (by + L.shieldTop + 2.5) / 2 - 0.02, z]));

  // ---- power inlet: D-shaped, two pins side by side in a black tongue ----
  const dc = D.dc, my = (dc.y[0] + dc.y[1]) / 2, shape = (g) => { const R = (dc.y[1] - dc.y[0]) / 2 + g, X = dc.x[1] - R + g; return [...arcPts(X, my, R, -90, 90, 20), [dc.x[0] - g, my + R], [dc.x[0] - g, my - R]]; };
  p(ext('z', shape(0.7), -81.6, -70.8, { holes: [shape(-0.1)] }), ext('z', rect(dc.x[0], dc.x[1] + 2, 51.6, by - 0.05, 0.6), -70.9, -61), span(-52, -44, L.shieldTop + 0.8, 60, -61.4, -56.4)); p(ext('z', rounded([[dc.pins[0] - 3.6, 55.9], [dc.pins[1] + 2.4, 55.9], [dc.pins[1] + 2.4, 61.4], [dc.pins[0] - 3.6, 61.4]], [0.5, 2.7, 2.7, 0.5], 8), -79.4, -70.8, { holes: dc.pins.map(x => circle(x, my, 1.15, 18)) })); k.print('shade', fill(shape(-0.1).map(([a, b]) => [-a, b])), [0, 0, -79.7], 'back'); for (const x of dc.pins) k.add('gold', at(cyl(0.75, 8.6, 'z', 18), [x, my, -75]), at(lathe([[0.75, 0], [0.4, 0.5], [0, 0.6]], 'y', 14), [x, my, -79.3], [-Math.PI / 2, 0, 0]));

  // ---- its circuit board, and the spring-loaded switch under the POWER button ----
  const pt = by + 1.4; k.add('pcb', ext('y', rounded([[-54.4, -73], [-37.6, -73], [-37.6, -46], [-46, -32], [-63.4, -32], [-63.4, -46], [-54.4, -52]], 0.8), by, pt, { holes: [circle(-47, -55.8, 1.1, 14)] })); k.print('silkWhite', text('DOL-PWR-01', 1.5), [-46, pt + 0.04, -59.5]).print('silkWhite', text('Nintendo', 1.6, { weight: 0.2, gap: 0.2 }), [-40, pt + 0.04, -61], 'up', -Math.PI / 2).print('silkWhite', text('F1  3.15A', 1.3), [-46, pt + 0.04, -70.6]);
  for (const x of dc.pins) k.add('solder', at(lathe([[1.7, 0], [1, 0.7], [0, 1]], 'y', 14), [x, pt, -66])); k.add('steel', at(cyl(1.5, 7.6, 'x', 18), [-46, pt + 1.7, -62.8])); k.add('screwDark', at(screwGeometry({ head: 2.1, headHeight: 1.2, thread: 0.95, length: 5 }), [-47, pt + 0.02, -55.8]));
  const plug = (x, z) => { k.add('white', cut(span(x - 3.2, x + 3.2, pt, pt + 5.6, z - 2.6, z + 2.6, 0.2), span(x - 2.6, x + 2.6, pt + 3, pt + 8, z - 1.9, z + 1.9))); k.add('white2', span(x - 2.5, x + 2.5, pt + 3, pt + 7, z - 1.8, z + 1.8, 0.2)); }; plug(-50.6, -47.6); plug(-43.2, -47.6);
  const [sx, sz] = [-57, -39.6]; k.add('steel', span(sx - 5.2, sx + 5.2, pt, pt + 7.6, sz - 4.8, sz + 4.8, 0.4)); p(at(box(4, 14, 4, 0.4), [sx, pt + 13.6, sz]), at(lathe([[0, 0], [6.4, 0], [6.6, 0.6], [6.6, 2.2], [6, 2.8], [0, 2.8]], 'y', 36), [sx, pt + 19.8, sz]), at(box(3.4, 1.6, 3.4, 0.3), [sx, pt + 23, sz]));
  const coil = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * 6 * 2 * Math.PI; coil.push([sx + 5 * Math.cos(a), pt + 8 + 11.4 * i / 96, sz + 5 * Math.sin(a)]); } k.add('spring', wire(coil, 0.3, 220));
  // the fan's own leads run over the top of the duct and in through its outer edge
  const roof = cy + 27.2; for (const [m, o] of [['wireGrey', 0], ['wireBlack', 1.3]]) k.add(m, wire([[-44 + o * 1.3, pt + 6.4, -47.6], [-44 + o * 1.3, pt + 11, -46.4], [-47 + o, pt + 17, -38], [-49.4 + o, roof - 1.6, -31.4 + o], [-52 + o, roof + 0.8, -26], [-55.6 + o, roof + 0.75, -10], [-61 + o * 0.6, roof + 0.75, 6 + o], [-67, roof + 0.75, 13 + o], [-70.15, roof - 1, 15 + o], [-70.4, cy + 20, 15 + o], [-70.2, cy + 11, 8 + o]], 0.55, 90));
  return { 'fan-assembly': k };
}

/** Where the red and black lead runs: from the plug on the power board, down behind the fan, through the gap in the shield and under the tray to the power supply board. */
export const powerLead = (D) => { const pt = D.levels.power + 1.4; return [[-50.6, pt + 6.4, -47.6], [-50.8, pt + 10.6, -48.6], [-54, pt + 12.8, -51.6], [-60, pt + 10.6, -53], [-66, pt + 2, -51.6], [-69.4, 58, -46], [-69.7, 46, -39.6], [-69.2, 37, -37.4], [-66.4, 29, -36.4], [-64.2, 22, -33.6], [-60.4, 15.4, -24], [-59.6, 13.6, -14.4], [-57.6, 13.4, -10.8], [-54.8, 13.4, -10.2]]; };

/** The power supply board. It turns 12 V into everything the motherboard needs, and sits in its own metal cage in the base. */
export function buildRegulator(D) {
  const y = 8, t = 1.4, top = y + t, [x0, x1] = D.regulator.x, [z0, z1] = D.regulator.z, k = new Part('regulator', [-30, y, -27]), R = random(12), F = top + 0.03;
  const scr = [[x1 - 3, z0 + 3.4], [x1 - 3, z1 - 3.4], [-36.4, z0 + 2.8], [x0 + 3.4, z1 - 3]];
  k.add('pcb', ext('y', rect(x0, x1, z0, z1, 0.8), y, top, { holes: scr.map(p => circle(...p, 1.4, 14)) })); for (const p of scr) { k.print('white', fill(circle(0, 0, 3, 26), [circle(0, 0, 1.4, 14).reverse()]), [p[0], F, p[1]]); k.add('screw', at(screwGeometry({ head: 2.3, headHeight: 1.3, thread: 1.1, length: 2.6 }), [p[0], top + 0.05, p[1]])); }
  const S = (s, x, z, size = 1.2) => k.print('silkWhite', text(s, size), [x, F + 0.01, z]); S('L4', -17.6, -43.5); S('JP1', -44, -27); S('C48', -44.6, -17); S('C63', -31.4, -40.4); S('2974101808', -9.5, -6.5, 1.1);
  // coils
  k.add('white', span(-31.4, -18.6, top, top + 0.7, -55, -42.6, 0.2)); k.add('chip', at(box(11.6, 5.6, 11.6, 1.2), [-25, top + 3.4, -48.8]), at(cyl(4.8, 0.5, 'y', 40), [-25, top + 6.3, -48.8])); k.print('inkGrey', text('100', 2), [-25, top + 6.58, -48.8]);
  k.add('chip', at(lathe([[0, 0], [5.2, 0], [5.4, 0.6], [5.4, 4.6], [5, 5.2], [0, 5.2]], 'y', 40), [-32, top, -16.6])); k.print('inkGrey', text('100', 2), [-32, top + 5.23, -16.6]);
  const [tx, tz] = [-25, -32.4]; k.add('white', at(cyl(7.4, 0.6, 'y', 40), [tx, top + 0.3, tz])); k.add('coilBlue', at(tube(6, 3.3, 5, 'y', 48), [tx, top + 3.8, tz])); const wind = []; for (let i = 0; i < 20; i++) { const a = (i * 15.5 - 60) * DEG, c = Math.cos(a), s = Math.sin(a), ring = []; for (let q = 0; q <= 12; q++) { const b = q / 12 * 2 * Math.PI, rr = 4.65 + 2 * Math.cos(b); ring.push([tx + rr * c, top + 3.8 + 3.05 * Math.sin(b), tz + rr * s]); } wind.push(wire(ring, 0.48, 18)); } k.add('copper', merge(wind));
  k.add('white2', span(-47, -36.6, top, top + 0.8, -14.6, -4.4, 0.3)); k.add('coilGreen', at(rotX(tube(3.4, 1.4, 4.6, 'y', 32)), [-41.8, top + 4.4, -9.5])); for (const [m, s] of [['copper', -1], ['wireRed', 1]]) for (let i = 0; i < 5; i++) { const a = (s > 0 ? 0 : 180) + (i - 2) * 24, c = Math.cos(a * DEG), n = Math.sin(a * DEG), ring = []; for (let q = 0; q <= 12; q++) { const b = q / 12 * 2 * Math.PI, rr = 2.4 + 1.5 * Math.cos(b); ring.push([-41.8 + rr * c, top + 4.4 + rr * n, -9.5 + 2.8 * Math.sin(b)]); } k.add(m, wire(ring, 0.42, 18)); }
  // capacitors
  for (const [x, z, r, h, l] of [[-39.4, -47, 4, 8.4, '1000\n6V'], [-39.4, -37, 4, 8.4, '390\n6V'], [-39.4, -27, 4, 8.4, '390\n6V'], [-49, -20.4, 3.2, 6.4, '100']]) can(k, x, z, top, r, h, l);
  // JP1, which the motherboard's P1 plugs into
  k.add('plastic', span(-53.4, -44.6, top, 20.9, -56.8, -56.05), span(-53.4, -44.6, top, 20.9, -26.55, -25.6), span(-53.4, -44.6, top, 21.55, -56.8, -25.6, 0.3), span(-51.2, -46.8, 21.4, 27.4, -54, -28.6, 0.3)); for (let i = 0; i < 11; i++) for (const m of [-1, 1]) k.add('gold', at(box(0.16, 5, 0.6), [-49 + m * 2.28, 24.4, -53.5 + i * 2.45]));
  // plug for the lead from the power inlet
  k.add('white2', cut(span(x0 + 0.4, x0 + 6.6, top, top + 6.4, -13.6, -6.8, 0.2), merge([-11.6, -8.8].map(z => span(x0 - 1, x0 + 3, top + 2.4, top + 5, z - 0.9, z + 0.9)))));
  // control chips and small parts along the inner edge
  chip(k, 'chip', { x: -10.6, z: -27, y: top, w: 5.4, d: 6.4, h: 1.1, pins: 8, pitch: 0.65, legW: 0.28, sides: 'x' }); chip(k, 'chip', { x: -14.6, z: -11.6, y: top, w: 5.4, d: 6.4, h: 1.1, pins: 8, pitch: 0.65, legW: 0.28, sides: 'x' }); chip(k, 'chip', { x: -29.4, z: -4.6, y: top, w: 3.9, d: 4.9, h: 1.4, pins: 4, pitch: 1.27, sides: 'x' });
  const busy = [[-32, -18, -56, -24.6], [-38, -26, -23, -10.6], [-34, -25, -9, 0], [-15, -6, -32, -22.6], [-19.4, -10, -16.6, -7], ...scr.map(([x, z]) => [x - 3.6, x + 3.6, z - 3.6, z + 3.6])], used = []; for (let i = 0; i < 900 && used.length < 92; i++) { const x = -33 + R() * 26, z = z0 + 1.6 + R() * (z1 - z0 - 3.2), w = R() < 0.2 ? 2.6 : 1.5; if (busy.some(b => x > b[0] - 1.4 && x < b[1] + 1.4 && z > b[2] - 1.4 && z < b[3] + 1.4) || used.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.75 * (w + q[2]))) continue; used.push([x, z, w]); smd(k, x, z, top, w, w * 0.55, w > 2 ? 1.1 : 0.55, R() < 0.35 ? 'resistor' : 'capBody', R() < 0.5); }
  // ---- cage: a punched metal box with a flange around its top ----
  const c = new Part('regulator-cage'), m = (...g) => c.add('steelDull', ...g), a = x0 - 1.6, b = x1 + 1.6, e = z0 - 1.6, f = z1 + 1.6, lo = 5.2, hi = 20.2;
  m(ext('y', rect(a, b, e, f, 0.6), lo, lo + 0.6, { holes: perforations(0, 0, 9, 11, 4.4, 1.5).map(q => q.map(([p, r]) => [p + (a + b) / 2, r + (e + f) / 2])).filter(q => scr.every(s => Math.hypot(q[0][0] - 1.5 - s[0], q[0][1] - s[1]) > 4)) })); for (const p of scr) m(at(tube(2.4, 1.2, y - lo - 0.65, 'y', 18), [p[0], (y + lo + 0.6) / 2, p[1]]));
  const side = (z) => perforations(z, 12.8, 11, 3, 4.6, 1.6); m(ext('x', rect(e, f, lo, hi), b - 0.6, b, { holes: side((e + f) / 2) }), cut(ext('x', rect(e, f, lo, hi), a, a + 0.6, { holes: side((e + f) / 2) }), span(a - 2, a + 2, 10, hi + 2, -14.4, -5.6))); for (const z of [e, f - 0.6]) m(ext('z', rect(a, b, lo, hi), z, z + 0.6, { holes: perforations((a + b) / 2, 12.8, 9, 3, 4.6, 1.6) }));
  m(ext('y', rect(b - 0.6, b + 8.4, e, f, 1), hi, hi + 0.6, { holes: [circle(2, -5.4, 1.5, 14)] }), ext('y', rect(a + 1, b - 1, e - 6, e + 0.6, 1), hi, hi + 0.6), ext('y', rect(-53.4, b + 7, f - 0.6, 11, 1), hi, hi + 0.6, { holes: [circle(-9, 6.4, 1.5, 14)] }), ext('y', rect(a - 4, a + 0.6, e + 1, -15.4, 0.6), hi, hi + 0.6));
  return { 'regulator': k, 'regulator-cage': c };
}
const rotX = (g) => at(g, [0, 0, 0], [Math.PI / 2, 0, 0]);
/** A solid strip between pairs of points. */
function blade(rows, t) { const g = []; for (let i = 0; i < rows.length - 1; i++) { const [a, b] = rows[i], [c, d] = rows[i + 1]; g.push(prism([a, b, d, c], t)); } return merge(g); }
function prism(q, t) { const sub = (a, b) => a.map((v, i) => v - b[i]), u = sub(q[1], q[0]), v = sub(q[3], q[0]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, o = n.map(c => c / l * t / 2), A = q.map(p => p.map((c, i) => c + o[i])), B = q.map(p => p.map((c, i) => c - o[i])), g = box(1, 1, 1), P = [], tri = (...s) => s.forEach(p => P.push(...p)); tri(A[0], A[1], A[2], A[0], A[2], A[3], B[0], B[2], B[1], B[0], B[3], B[2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(A[i], B[i], B[j], A[i], B[j], A[j]); } g.setAttribute('position', new g.attributes.position.constructor(new Float32Array(P), 3)); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; }
