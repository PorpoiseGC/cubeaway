// The motherboard with its chips and connectors. Positions are scaled from photos of a DOL-001 board with the heatsink off; the smallest parts are scattered in the areas where the real ones sit.
import { join, Part, box, span, cyl, lathe, tube, ext, cut, merge, at, rect, rounded, circle, text, lines, fill, random } from './kit.js'; import { slotShape } from './front.js';

/** Small outline chip with gull-wing legs along its two long sides (or all four). */
export function chip(part, mat, { x, z, y, w, d, h = 1.2, pins = 8, pitch = 1.27, sides = 'z', leg = 1.1, spin = 0, label = [], ink = 'chipInk', legW = 0.42, size = 1 }) {
  const c = (g) => at(at(g, [0, 0, 0], [0, spin, 0]), [x, y, z]);
  part.add(mat, c(at(box(w, h, d, 0.12, 1), [0, h / 2 + 0.12, 0])));
  const legs = [], row = (n, f) => { for (let i = 0; i < n; i++) legs.push(...f((i - (n - 1) / 2) * pitch)); };
  const zs = (v, D) => [-1, 1].flatMap(s => [at(box(legW, 0.16, leg * 0.6), [v, 0.08, s * (D / 2 + leg * 0.75)]), at(box(legW, h * 0.55, 0.16), [v, h * 0.27, s * (D / 2 + leg * 0.42)]), at(box(legW, 0.16, leg * 0.45), [v, h * 0.55, s * (D / 2 + leg * 0.2)])]);
  if (sides.includes('z')) row(pins, v => zs(v, d)); if (sides.includes('x')) row(sides === 'xz' ? pins : pins, v => zs(v, w).map(g => at(g, [0, 0, 0], [0, Math.PI / 2, 0])));
  part.add('tin', c(merge(legs))); part.print(ink, circleDot(0.35), [x, y + h + 0.13, z]);
  label.forEach((s, i) => part.add(ink, c(at(at(text(s, size, { weight: 0.13 }), [0, ((label.length - 1) / 2 - i) * size * 1.5, 0]), [0, h + 0.14, 0], [-Math.PI / 2, 0, 0]))));
}
const circleDot = (r) => fill(circle(0, 0, r, 12));
/** Surface-mount capacitor or resistor. */
export const smd = (part, x, z, y, w = 1, d = 0.5, h = 0.5, body = 'capBody', turned = false) => { const g = (a, b, c, o) => turned ? at(box(c, b, a), [x, y + b / 2, z + o]) : at(box(a, b, c), [x + o, y + b / 2, z]); part.add(body, g(w * 0.62, h, d, 0)); part.add('tin', g(w * 0.2, h * 1.04, d * 1.03, -w * 0.4), g(w * 0.2, h * 1.04, d * 1.03, w * 0.4)); };
/** Can-type electrolytic capacitor. */
export function can(part, x, z, y, r, h, label) { part.add('plastic', at(box(r * 2.1, 0.8, r * 2.1, 0.3), [x, y + 0.4, z])); part.add('aluminium', at(lathe([[0, 0], [r, 0], [r, 0.8], [r * 0.93, 1.1], [r, 1.5], [r, h - 0.3], [r - 0.3, h], [0, h]], 'y', 28), [x, y + 0.7, z])); part.print('inkDark', fill([...circle(0, 0, r * 0.94, 28).filter(p => p[0] < -r * 0.45)]), [x, y + h + 0.73, z]); if (label) part.print('inkDark', text(label, r * 0.42, { weight: 0.14 }), [x + r * 0.15, y + h + 0.73, z]); }

export function buildBoard(D) {
  const B = D.board, X = B.w / 2, Z = B.d / 2, top = B.y + B.t, bot = B.y, out = {}, C = B.chamfer, R = random(20011118);
  const mb = out.motherboard = new Part('motherboard');
  const edge = (g) => [[-X + g + C, -Z + g], [X - g - C, -Z + g], [X - g, -Z + g + C], [X - g, Z - g - C], [X - g - C, Z - g], [-X + g + C, Z - g], [-X + g, Z - g - C], [-X + g, -Z + g + C]];
  const hs = [[-49, -21.5], [-5.7, -26.3], [51.5, -26.3], [-49, 18.6], [2.7, 23.6], [51.5, 24]], corners = [[-56, -57], [55.5, -57], [-56, 57.5], [54, 57.5]];
  const holes = [...hs.map(p => circle(...p, 1.8, 20)), ...corners.map((p, i) => circle(...p, i === 3 ? 2.4 : 1.4, 20))];
  mb.add('pcb', cut(ext('y', edge(0), bot, top, { holes }), merge(D.screws.slot.map(s => at(cyl(2.9, 9, 'y', 24), [s[0], bot, s[1]])))));
  const F = top + 0.03, U = bot - 0.03, up = (mat, g, x = 0, z = 0, lift = 0) => mb.print(mat, g, [x, F + lift, z]), dn = (mat, g, x = 0, z = 0, lift = 0) => mb.print(mat, g, [x, U - lift, z], 'down');
  const flip = (pts) => pts.map(([a, b]) => [a, -b]);
  // bare gold ground rim, both sides
  up('pad', fill(flip(edge(0.2)), [flip(edge(3.4)).reverse()])); dn('pad', fill(edge(0.2), [edge(3.4).reverse()]));
  for (const p of hs) { up('pad', fill(circle(0, 0, 3.6, 28), [circle(0, 0, 1.85, 20).reverse()]), p[0], p[1], 0.01); dn('pad', fill(rect(-4, 4, -4, 4, 1), [circle(0, 0, 1.85, 20).reverse()]), p[0], p[1], 0.01); }

  // ---- copper: bundles of parallel tracks between the big chips, then loose tracks and holes ----
  const seg = [], bus = (pts, n, pitch = 0.42, w = 0.16) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * pitch; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = [pts[k], pts[k + 1]], off = (p, j) => { const prev = pts[j - 1], next = pts[j + 1], dir = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, d1 = prev ? dir(prev, p) : dir(p, next), d2 = next ? dir(p, next) : d1, n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]], m = [n1[0] + n2[0], n1[1] + n2[1]], q = o * 2 / (m[0] * n1[0] + m[1] * n1[1]) / 2 * 2 / 2; return [p[0] + m[0] * q, p[1] + m[1] * q]; }; const A = off(a, k), Bq = off(b, k + 1); seg.push([A[0], -A[1], Bq[0], -Bq[1], w]); } } };
  bus([[-22, -8], [-18, -8]], 14); bus([[-22, 4], [-18, 4]], 16); bus([[23, -18], [26, -18], [29, -21], [30, -21]], 16); bus([[23, -6], [30, -6]], 10); bus([[23, 8], [26, 8], [29, 11], [30, 11]], 16); bus([[23, 17], [30, 17]], 8);
  bus([[44.5, -16], [48, -16], [52, -12], [52, 10], [48, 14], [44.5, 14]], 14, 0.4); bus([[22, -21], [22, -29], [26, -33], [26, -37]], 10); bus([[4, -22], [4, -34], [0, -38], [-22, -38], [-28, -44], [-28, -50]], 8); bus([[10, 20], [10, 27], [20, 34], [26, 34], [28, 37]], 12, 0.5); bus([[-4, 20], [-4, 40], [-6, 42], [-6, 51]], 8, 0.55); bus([[-20, 12], [-30, 22], [-30, 34], [-34, 38], [-40, 38]], 6, 0.6);
  const vias = [], busy = [[-50, -20, -16, 13], [-19, 24, -22, 20], [28, 46, -29, 27], [22, 48, -45, -29]], clear = (x, z, m = 0) => !busy.some(b => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m) && Math.abs(x) < X - 4.5 && Math.abs(z) < Z - 4.5;
  for (let i = 0; i < 420; i++) { let x = (R() - 0.5) * 108, z = (R() - 0.5) * 114; if (!clear(x, z)) continue; vias.push([x, z]); let dir = Math.floor(R() * 4) * Math.PI / 2; for (let k = 0; k < 3; k++) { const l = 1.5 + R() * 7, nx = x + Math.cos(dir) * l, nz = z + Math.sin(dir) * l; if (!clear(nx, nz)) break; seg.push([x, -z, nx, -nz, 0.17]); x = nx; z = nz; dir += (R() < 0.5 ? 1 : -1) * Math.PI / 4; } vias.push([x, z]); }
  up('trace', lines(seg)); up('padTin', merge(vias.map(([x, z]) => at(circleDot(0.28), [x, -z, 0.01]))), 0, 0, 0.005);
  const under = []; for (let i = 0; i < 520; i++) { let x = (R() - 0.5) * 106, z = (R() - 0.5) * 112, dir = Math.floor(R() * 4) * Math.PI / 2; for (let k = 0; k < 3; k++) { const l = 2 + R() * 9, nx = x + Math.cos(dir) * l, nz = z + Math.sin(dir) * l; if (Math.abs(nx) > 54 || Math.abs(nz) > 57) break; under.push([x, nz === z ? z : z, nx, nz, 0.17]); x = nx; z = nz; dir += (R() < 0.5 ? 1 : -1) * Math.PI / 4; } } dn('trace', lines(under));

  // ---- lettering and yellow keep-clear blocks with connector pins coming through ----
  const S = (s, x, z, size = 1.3, o) => up('silk', text(s, size, o), x, z, 0.012);
  S('SIDE-A', -47, 50.5, 3.2); S('2120928', 40, 31.6, 2.6, { gap: 0.6 }); S('P9', 21.5, 41, 2); S('P3', -11, 50.5, 2); S('P4', -26, 47.5, 1.8); S('P2', -44, -43.5, 1.8); S('P7', -9, -43.5, 1.8); for (const [r, v] of Object.entries(D.revisions)) { const k = mb.child(new Part('')); k.rev = [r]; k.print('silk', text(`C/${v.board}`, 2.4), [-48.5, F + 0.012, 18], 'up', Math.PI / 2); } S('MADE IN CHINA', 37, 49.2, 1.5); S('Nintendo', -31, 27.5, 2.4, { weight: 0.18, gap: 0.2 }); up('silk', lines(rect(-9.5, 9.5, -2.1, 2.1, 2, 6).map((p, i, a) => [...p, ...a[(i + 1) % a.length], 0.3])), -31, 27.5, 0.012); S('U10', -5, 28.6, 1.3); S('U8', -20, 28.6, 1.3); S('X2', -20.5, 35.5, 1.3); dn('silk', text('SIDE-B', 3.2), 42, 33, 0.012); dn('silk', text('P6', 2), -6, 41, 0.012); dn('silk', text('P8', 2), -38, 40, 0.012); dn('silk', text('P10', 2), 20, -53, 0.012);
  const field = (x0, x1, z0, z1, cols, rows, side = 'up', stag = 0.5) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = side === 'up' ? F : U; mb.print('mask', fill(rect(-(x1 - x0) / 2, (x1 - x0) / 2, -(z1 - z0) / 2, (z1 - z0) / 2, 0.4)), [cx, side === 'up' ? y + 0.01 : y - 0.01, cz], side === 'up' ? 'up' : 'down'); const px = (x1 - x0 - 2.4) / cols, pz = (z1 - z0 - 1.4) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) mb.add('solder', at(lathe([[0.62, 0], [0.4, 0.5], [0.22, 0.9], [0, 0.95]], 'y', 10), [x0 + 1.2 + (i + 0.5) * px + (j % 2 ? stag * px / 2 : -stag * px / 2), y, z0 + 0.7 + (j + 0.5) * pz], side === 'up' ? undefined : [Math.PI, 0, 0])); };
  field(-52, -46, -55.5, -27, 2, 11, 'up', 0); field(22, 47, -57, -46.5, 12, 3); field(-50, -43, 32, 46.5, 2, 6); field(-26.5, -9, 36, 45, 6, 2);
  field(-44, -20, -58, -51, 11, 2, 'down'); field(-6, 16, -58, -51, 6, 2, 'down'); field(26, 50, 36, 46.5, 8, 4, 'down'); field(-40, -17, 51, 57.5, 6, 2, 'down'); field(17, 40, 51, 57.5, 6, 2, 'down');

  // ---- the big four ----
  const gekko = mb.child(new Part('chip-gekko')), flipper = mb.child(new Part('chip-flipper'));
  gekko.add('pcbDark', at(box(27, 1, 27, 0.2), [-36, top + 0.9, -1.4])); gekko.add('ceramic', at(box(26.4, 1.6, 26.4, 0.4), [-36, top + 2.1, -1.4])); balls(gekko, -36, -1.4, 26, 1.27, top);
  const gy = top + 2.93; gekko.print('chipInkDark', text('IBM', 6.4, { weight: 0.2, gap: 0.25 }), [-28.5, gy, -1.4], 'up', -Math.PI / 2); ['PPCDBK-EFB486X3', '49A7318  37', '52L5455  0', 'DOL-CPU'].forEach((s, i) => gekko.print('chipInkDark', text(s, 1.2), [-37 - i * 2, gy, -1.4], 'up', -Math.PI / 2)); gekko.print('chipInkDark', circleDot(0.6), [-46.5, gy, -11.5]);
  flipper.add('pcbDark', at(box(40, 1.1, 40, 0.3), [2.8, top + 0.95, -1])); flipper.add('lid', at(box(39, 1.5, 39, 1.4), [2.8, top + 2.2, -1])); balls(flipper, 2.8, -1, 38, 1.27, top); flipper.print('chipInkDark', text('NINTENDO\nATI  FLIPPER', 2.2), [2.8, top + 2.97, 8]);
  flipper.add('paste', at(lathe([[0, 0], [11, 0], [12.5, 0.12], [9, 0.24], [0, 0.3]], 'y', 26), [1, top + 2.93, -7]));
  for (const [id, z, u] of [['chip-ram-1', -16.3, 'U3'], ['chip-ram-2', 14, 'U4']]) { const k = mb.child(new Part(id)); chip(k, 'chip', { x: 37, z, y: top + 0.02, w: 12.6, d: 20, h: 1.3, pins: 28, pitch: 0.65, sides: 'x', leg: 1, legW: 0.3, label: ['MOSYS', 'MS3M32B-5', '1T-SRAM', '0210 TAIWAN'], size: 1.35 }); S(u, 28.4, z - 9, 1.2); }
  const aram = mb.child(new Part('chip-aram')); chip(aram, 'chip', { x: 34.6, z: -36.8, y: top + 0.02, w: 22.2, d: 10.2, h: 1, pins: 27, pitch: 0.8, leg: 0.9, legW: 0.32, label: ['NEC JAPAN', 'D4891281G5', 'A80-9JF'], size: 1.5 }); S('U5', 48, -33, 1.3);

  // ---- smaller chips on top ----
  const ipl = mb.child(new Part('chip-ipl')); chip(ipl, 'chip', { x: -13.6, z: 25.4, y: top + 0.02, w: 9.4, d: 4.4, h: 1.5, pins: 7, pitch: 1.27, leg: 1.2, label: ['MX RTC-DOL'], size: 1.05 });
  chip(mb, 'chip', { x: -26.4, z: 25.8, y: top, w: 5, d: 5, h: 1.1, pins: 7, pitch: 0.65, legW: 0.28 }); chip(mb, 'chip', { x: -21, z: 25.4, y: top, w: 3, d: 3, h: 1, pins: 3, pitch: 0.95 }); chip(mb, 'chip', { x: -32, z: -27.4, y: top, w: 8, d: 4.4, h: 1.4, pins: 7 }); chip(mb, 'chip', { x: 49.5, z: -37, y: top, w: 6, d: 6.4, h: 1.7, pins: 5, pitch: 1.2 }); mb.add('tin', span(46.6, 52.4, top + 0.1, top + 0.5, -43, -40));
  mb.add('chrome', at(cyl(1.5, 6, 'x', 20), [-21, top + 1.6, 31.5])); mb.add('tin', span(-17.8, -15.4, top, top + 0.4, 30.4, 32.6)); // clock crystal X2
  for (const [x, z, r, h, l] of [[-11, -38, 4, 7.4, '220\nEHA'], [-36, -42, 2, 5, ''], [-30, -42, 2, 5, ''], [-22, -42, 2.5, 5.4, '16'], [-22, -34.5, 2.5, 5.4, '47'], [6.5, -36, 1.7, 5, ''], [-1.2, -46.6, 2.6, 5.4, '22'], [9, -46.6, 2.6, 5.4, '22']]) can(mb, x, z, top, r, h, l);
  mb.add('steelDull', at(box(7.4, 3, 6, 0.4), [-32.4, top + 1.5, -35])); for (const [x, z] of [[-17, 31.5], [-14, 30]]) smd(mb, x, z, top, 1.6, 0.8, 0.7);
  // capacitor and resistor areas: [x0, x1, z0, z1, how many]
  const keep = [[-29.5, -8.5, 34, 43], [-52, -42, 29, 44], [22, 50, -57, -47], [-54, -44, -57, -25], [-29.5, -23.5, -17, 40]];
  const taken = [], scatter = (x0, x1, z0, z1, n, y, down) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const big = R() < 0.16, w = big ? 2.6 : R() < 0.5 ? 1.6 : 1, d = w * 0.55, turned = R() < 0.5, x = Math.round((x0 + R() * (x1 - x0)) * 2) / 2, z = Math.round((z0 + R() * (z1 - z0)) * 2) / 2, r = w * 0.75 + 0.2; if (hs.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4 + r) || (down && keep.some(q => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r)) || taken.some(q => q[2] === down && Math.abs(q[0] - x) < r + q[3] && Math.abs(q[1] - z) < r + q[3])) continue; taken.push([x, z, down, r]); smd(mb, x, z, down ? y - (big ? 1.1 : 0.55) : y, w, d, big ? 1.1 : 0.55, R() < 0.3 ? 'resistor' : 'capBody', turned); i++; } };
  for (const a of [[-6, 20, 28, 47, 46], [-35, -28, 30, 46, 10], [12, 20, -43, -28, 26], [-20, -5, -33, -24, 18], [-44, -20, -32, -20, 16], [47, 55, -14, 8, 12], [-46, -24, 14, 22, 16], [22, 30, 28, 35, 6], [-8, 14, -48.6, -46.8, 8]]) scatter(...a, top, false);
  for (const a of [[-50, 50, -28, 28, 150], [-14, 22, 28, 48, 60], [-50, 10, -46, -30, 60]]) scatter(...a, bot, true);
  // six resistor packs
  for (const [x, z] of [[1.5, 31], [1.5, 34.5], [16, -31], [16, -35], [20, -31], [20, -35]]) { mb.add('resistor', at(box(3, 0.6, 1.6), [x, top + 0.35, z])); mb.add('tin', merge([-1.1, -0.37, 0.37, 1.1].flatMap(o => [-1, 1].map(s => at(box(0.4, 0.62, 0.35), [x + o, top + 0.33, z + s * 0.8]))))); }

  // ---- video sockets. The back panel's openings sit right behind their mouths ----
  const z0 = -74.9, zb = -50.5, low = top + 0.1; { const y0 = low + 1.6; // the openings in the scanned back panel set how high each mouth is
    // digital: bright metal box with springs cut into its top, a wide mouth with two clipped corners and one long tongue
    const k = mb.child(new Part('port-av-digital')), x = D.av.digital; let s = cut(span(x - 12.5, x + 12.5, y0, y0 + 13.2, z0, zb, 0.3), ext('z', [[x - 11.7, y0 + 0.9], [x + 11.7, y0 + 0.9], [x + 11.7, y0 + 8.6], [x + 9.2, y0 + 11], [x - 9.2, y0 + 11], [x - 11.7, y0 + 8.6]], z0 - 2, zb - 4));
    const spring = [span(x - 8.4, x - 7.9, y0 + 11.6, y0 + 15, -73, -64), span(x - 5, x - 4.5, y0 + 11.6, y0 + 15, -73, -64), span(x - 8.4, x - 4.5, y0 + 11.6, y0 + 15, -64.4, -63.9)]; s = cut(s, merge([...spring.map(g => g.clone()), ...spring.map(g => at(g, [2 * x, 0, 0], [0, Math.PI, 0]).translate(0, 0, -137))])); s = cut(s, ext('y', [[x - 2, -72.5], [x + 2, -72.5], [x + 1.1, -60], [x - 1.1, -60]], y0 + 11.6, y0 + 15)); k.add('steel', s);
    k.add('plastic', span(x - 11.4, x + 11.4, y0 + 1, y0 + 10.9, -56, zb - 3.9, 0.2), span(x - 10, x + 10, y0 + 4.2, y0 + 5.9, -74, -55.8, 0.2)); for (let i = 0; i < 21; i++) for (const s of [0, 1]) k.add('gold', at(box(0.5, 0.12, 16), [x + (i - 10) * 0.92, y0 + (s ? 5.95 : 4.15), -65.6]));
    k.print('shade', fill([[x - 11.7, y0 + 0.9], [x + 11.7, y0 + 0.9], [x + 11.7, y0 + 8.6], [x + 9.2, y0 + 11], [x - 9.2, y0 + 11], [x - 11.7, y0 + 8.6]].map(([a, b]) => [-a, b])), [0, 0, z0 + 0.3], 'back');
    for (const s of [-1, 1]) k.add('steel', span(x + s * 13 - 1.1, x + s * 13 + 1.1, low - 0.05, low + 0.5, -60, -55));
    for (const s of [-1, 1]) k.add('steel', span(x + s * 12.1 - 0.4, x + s * 12.1 + 0.4, low, y0 + 0.5, z0 + 2, zb)); // the sides reach down to the board
  } { const y0 = low + 1.9;
    // analog: black housing with an eight-sided mouth, under a metal cover
    const k = mb.child(new Part('port-av-analog')), x = D.av.analog, mouth = [[-10.1, 4.2], [-8.2, 2.5], [8.2, 2.5], [10.1, 4.2], [10.1, 7.4], [8.2, 9.3], [3, 9.3], [3, 10], [-3, 10], [-3, 9.3], [-8.2, 9.3], [-10.1, 7.4]].map(([a, b]) => [x + a, y0 + b]);
    k.add('plastic', cut(span(x - 11.95, x + 11.95, y0 + 0.25, y0 + 12.15, z0, -54, 0.3), ext('z', mouth, z0 - 3, -57))); k.add('plastic', span(x - 7.8, x + 7.8, y0 + 5.1, y0 + 6.9, -74.6, -56.8, 0.2)); for (let i = 0; i < 6; i++) for (const s of [0, 1]) k.add('gold', at(box(1.2, 0.12, 15), [x + (i - 2.5) * 2.5, y0 + (s ? 6.95 : 5.05), -65.8]));
    k.print('shade', fill(mouth.map(([a, b]) => [-a, b])), [0, 0, z0 + 0.3], 'back');
    let lid = cut(span(x - 12.6, x + 12.6, low + 0.1, y0 + 13.2, z0 + 3, zb, 0.6), span(x - 12.15, x + 12.15, low - 1, y0 + 12.7, z0, zb - 0.6)); lid = cut(lid, merge([-6.5, 5].flatMap(o => [span(x + o, x + o + 0.6, y0 + 12, y0 + 15, -70, -60), span(x + o + 2.4, x + o + 3, y0 + 12, y0 + 15, -70, -60)]))); k.add('steel', lid);
    for (const s of [-1, 1]) k.add('steel', span(x + s * 13.2 - 1, x + s * 13.2 + 1, low - 0.05, low + 0.5, -60, -55));
  }

  // ---- P9, the disc drive socket that the PicoLoader cable goes into ----
  const [px, pz] = D.drivePort.at, p9 = mb.child(new Part('port-drive')), py = top + 0.4, ph = 11.4; let shroud = span(px - 13.8, px + 13.8, py, py + ph, pz - 4.4, pz + 4.4, 0.35);
  shroud = cut(shroud, span(px - 11.6, px + 11.6, py + 2.6, py + ph + 2, pz - 2.5, pz + 2.5)); shroud = cut(shroud, span(px - 10.2, px + 10.2, py - 1, py + 5.6, pz + 3.2, pz + 6)); p9.add('plastic', shroud);
  p9.add('plastic', span(px - 10.6, px + 10.6, py + 2.4, py + 9.4, pz - 0.65, pz + 0.65, 0.2));
  for (let i = 0; i < 16; i++) { const x = px + (i - 7.5) * 1.27; for (const m of [-1, 1]) p9.add('gold', at(box(0.5, 5.6, 0.14), [x, py + 6.2, pz + m * 0.76])); if (i % 2 === 0) p9.add('gold', at(box(0.5, 0.4, 3), [x + 0.6, py + 0.5, pz + 5]), at(box(0.5, 4.5, 0.35), [x + 0.6, py + 2.6, pz + 3.6])) ; }

  // ---- P3, the front board's ribbon socket, between the two card slots ----
  const p3 = mb.child(new Part('port-front-ribbon')); p3.add('plastic', cut(span(-8.2, 6.2, top + 0.02, top + 3.2, 53.4, 57.4, 0.2), span(-7.8, 5.8, top + 1, top + 5, 54.9, 55.7))); for (let i = 0; i < 12; i++) p3.add('gold', at(box(0.4, 0.3, 2), [-7.05 + i * 1.1, top + 0.2, 52.6]));

  // ---- memory card slots. The back half of each metal cage stands on the board, the front half hangs over its edge ----
  D.slots.x.forEach((x, i) => {
    const k = mb.child(new Part(i ? 'slot-b' : 'slot-a')), w = 19.2, yb = top + 0.05, yt = D.levels.slotTop, zc = Z + 0.25, lo = yb; let m = join(span(x - w, x + w, yb, yt, 50.6, 67, 0.3), span(x - w, x + w, lo, yt, zc, 67, 0.3));
    m = cut(m, join(span(x - w + 0.6, x + w - 0.6, yb + 0.6, yt - 0.6, 51.2, 70), span(x - w + 0.6, x + w - 0.6, lo + 0.6, yt - 0.6, zc + 0.6, 70)));
    m = cut(m, merge([...D.screws.slot.filter(s => Math.abs(s[0] - x) < w).map(s => at(cyl(1.15, 6, 'y', 18), [s[0], yt, s[1]])), ...[-6, 4].map(o => span(x + o * (i ? 1 : -1) - 2.5, x + o * (i ? 1 : -1) + 2.5, yt - 2, yt + 2, 52, 66))])); const posts = merge(D.screws.slot.map(s => at(cyl(2.9, 4, 'y', 24), [s[0], 31.4, s[1]]))); k.add('steel', cut(m, posts));
    for (const o of [-6, 4]) k.add('plastic', span(x + o * (i ? 1 : -1) - 2.4, x + o * (i ? 1 : -1) + 2.4, yt - 0.55, yt - 0.02, 52.1, 65.9)); // plastic showing through two slots in the metal
    k.add('plastic', cut(span(x - 19.7, x + 19.7, 33, D.slots.y + 5, 67.05, 72.7, 0.4), span(x - 18.7, x + 18.7, D.slots.y - 4.2, D.slots.y + 4.15, 64, 80))); k.add('plastic', span(x - 20, x + 20, D.slots.y + 4.15, D.slots.y + 5, 72.6, 74.6, 0.2)); k.add('plastic', cut(span(x - 17, x + 17, yb + 0.7, 40.35, 53.6, 63.8), posts, merge(D.screws.slot.map(s => at(cyl(1.3, 20, 'y', 18), [s[0], 40, s[1]]))))); for (let j = 0; j < 12; j++) k.add('gold', at(box(1.1, 0.2, 8), [x + (j - 5.5) * 2.6, 40.45, 59.4]));
    const door = k.child(new Part(i ? 'door-slot-b' : 'door-slot-a', [x, D.slots.y + 3.3, 76.3])); door.add('door', ext('z', slotShape(x, D.slots.y - 0.1, 17.1, 3.3, 1.2), 75.7, 76.9, { bevel: 0.2 })); door.add('door', at(cyl(0.5, 35.4, 'x', 16), [x, D.slots.y + 3.3, 76.2])); door.add('spring', at(tube(0.58, 0.5, 4, 'x', 16), [x + 6, D.slots.y + 3.3, 76.2]));
  });

  // ---- sockets underneath ----
  const below = (id, x, z, w, d, n, turned, h) => { const k = mb.child(new Part(id)), q = new Part('q'); q.add('steel', cut(span(-w / 2, w / 2, bot - h, bot - 0.05, -d / 2, d / 2, 0.4), span(-w / 2 + 0.6, w / 2 - 0.6, bot - h - 2, bot - 2, -d / 2 + 0.6, d / 2 - 0.6)));
    q.add('plastic', cut(span(-w / 2 + 0.7, w / 2 - 0.7, bot - h + 1.4, bot - 1.6, -d / 2 + 0.7, d / 2 - 0.7), span(-w / 2 + 1.7, w / 2 - 1.7, bot - h - 1, bot - 4, -0.85, 0.85))); for (let i = 0; i < n; i++) for (const m of [-1, 1]) q.add('gold', at(box(n > 9 ? 0.6 : 1, h - 6.4, 0.12), [(i - (n - 1) / 2) * (w - 5) / (n - 1), bot - h / 2 - 1.2, m * 0.8])); for (const [m, g] of q.mats) k.add(m, g, [x, 0, z], [0, turned ? Math.PI / 2 : 0, 0]); }; // each takes a tongue or the edge of a circuit board, so they are slots with contacts down both sides
  below('port-serial-1', -18.3, 39.3, 15.2, 6.4, 6, false, 13.4); below('port-serial-2', -46.7, 36.3, 11.6, 6.4, 4, true, 13.4); below('port-hi-speed', 34.4, -52.6, 24.6, 6.4, 18, false, 14.4);
  // P1, the plug that drops onto the power supply board below
  const p1 = mb.child(new Part('port-power')); p1.add('plastic', cut(span(-52.8, -45.2, bot - 8, bot - 0.05, -56, -26.6, 0.3), span(-51.6, -46.4, bot - 10, bot - 2, -54.4, -28.2))); for (let i = 0; i < 11; i++) for (const m of [-1, 1]) p1.add('tin', at(box(0.14, 6, 0.6), [-49 + m * 2.5, bot - 4.6, -53.5 + i * 2.45]));
  // chips underneath
  for (const [x, z, w, d, n, p, l] of [[-30, -34, 14, 14, 24, 0.5, 'AVE N-DOL'], [-6, -34, 9, 4.4, 7, 1.27, 'AMP-DOL'], [10, -36, 5, 4, 4, 1.1, '']]) { const k = new Part('t'); chip(k, 'chip', { x: 0, z: 0, y: 0, w, d, h: 1.3, pins: n, pitch: p, sides: w === d ? 'xz' : 'z', legW: Math.min(0.42, p * 0.5), label: l ? [l] : [], size: 1.3 }); for (const [m, gs] of k.mats) for (const g of gs) mb.add(m, g, [x, bot, z], [Math.PI, 0, 0]); }
  for (const [x, z, t] of [[-7, 0, 1], [11, 0, 1], [2.8, 6, 0], [-36, -1.4, 0]]) smd(mb, x, z, bot - 2.4, 7.3, 4.2, 2.4, 'chip', !!t);
  return out;
}
function balls(k, x, z, w, pitch, y) { const n = Math.floor(w / pitch), g = []; for (let i = 0; i < n; i++) for (const e of [0, n - 1]) g.push([i, e], [e, i]); k.add('solder', merge(g.map(([i, j]) => at(cyl(0.36, 0.45, 'y', 8), [x + (i - (n - 1) / 2) * pitch, y + 0.26, z + (j - (n - 1) / 2) * pitch])))); }
