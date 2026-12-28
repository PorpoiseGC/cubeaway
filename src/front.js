// The front panel with its board: controller sockets, reset switch, power light and clock battery.
import { Part, box, span, cyl, lathe, tube, ext, cut, merge, at, rect, rounded, circle, arcPts, text, lines, fill, ball, DEG } from './kit.js';
import { screwGeometry } from './shell.js';

/** The outline of a card slot: square corners along the top, round ones below. */
export const slotShape = (x, y, w, h, r = 1.4) => rounded(rect(x - w, x + w, y - h, y + h), rect(x - w, x + w, y - h, y + h).map(p => p[1] > y ? 0.3 : r), 6);

export function buildFront(D) {
  const Z = D.body.d / 2, k = new Part('front-panel', [0, 24, Z - 1]), y0 = 25.6, y1 = 86.2, X = 57.4, P = D.ports;
  // the face bows out slightly from bottom to top
  const bow = (y) => Z - 0.6 + D.body.bulge * (1 - ((y - 55.9) / 31) ** 2), N = 18, face = Array.from({ length: N + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / N; return [bow(y), y]; }), back = face.map(([z, y]) => [z - 2.4, y]).reverse();
  let f = ext('x', [...face, ...back], -X, X, { bevel: 0.6, crease: 30 });
  f = cut(f, merge(P.x.map(x => at(cyl(P.r, 20, 'z', 48), [x, P.y, Z])))); f = cut(f, merge(D.slots.x.map(x => ext('z', slotShape(x, D.slots.y, 18.4, 4.05), Z - 8, Z + 8)))); k.add('front', f);
  for (const x of P.x) k.add('front', at(lathe([[P.r - 0.02, 0], [P.r + 1.2, 0], [P.r + 1.2, 6.3], [P.r - 0.02, 6.3], [P.r - 0.02, 0]], 'z', 48), [x, P.y, Z - 4.6]));
  P.x.forEach((x, i) => { for (let j = 0; j <= i; j++) k.print('inkGrey', fill(circle(0, 0, 0.75, 16)), [x + (j - i / 2) * 2.6, P.y + 13.5, bow(P.y + 13.5) + 0.12], 'front'); });
  D.slots.x.forEach((x, i) => { k.add('emboss', at(text(i ? 'SLOT-B' : 'SLOT-A', 2.4, { weight: 0.14 }), [x, 29.4, bow(29.4) + 0.06], [Math.atan(2 * D.body.bulge * (55.9 - 29.4) / 961), 0, 0])); });
  for (const s of [-1, 1]) k.add('front', ext('x', [[Z - 4, y0 + 0.6], ...face.slice(1, -1).map(([z, y]) => [z - 0.7, y]), [Z - 4, y1 - 0.6]], s > 0 ? X - 2 : -X + 0.3, s > 0 ? X - 0.3 : -X + 2)); // closed sides
  k.add('front', span(-X + 1, -2.2, y1 - 1.1, y1, Z - 7, Z - 1, 0.3), span(2.2, X - 1, y1 - 1.1, y1, Z - 7, Z - 1, 0.3), span(-X + 0.4, -X + 2, y0 + 1, y1 - 1, Z - 8.4, Z - 2, 0.3), span(X - 2, X - 0.4, y0 + 1, y1 - 1, Z - 8.4, Z - 2, 0.3));
  // the hooks that go around the front posts
  const [ox, oz] = D.posts[1];
  for (const s of [-1, 1]) k.add('front', ext('y', [...arcPts(ox * s, oz, 7.2, -52, 232, 40), ...arcPts(ox * s, oz, 5.8, 232, -52, 40)], 49, 53.4), ext('y', s > 0 ? [[55.6, 74], [57.2, 74], [57.2, 66.6], [55.6, 65]] : [[-57.2, 74], [-55.6, 74], [-55.6, 65], [-57.2, 66.6]], 48.6, 54));

  // ---- the board behind it ----
  const b = k.child(new Part('front-board')), bz = 64, outline = rounded([[-54, 51.5], [54, 51.5], [54, 86.4], [-2, 86.4], [-2, 90], [-54, 90]], 1), scr = [[-28.2, 70.8], [28.2, 61.9]];
  b.add('pcb', ext('z', outline, bz - 1.6, bz, { holes: scr.map(p => circle(...p, 1.8, 16)) }));
  for (const p of scr) { b.print('padTin', fill(circle(0, 0, 3.4, 24), [circle(0, 0, 1.8, 16).reverse()]), [p[0], p[1], bz - 1.63], 'back'); b.add('screw', at(screwGeometry({ head: 2.6, headHeight: 1.5, thread: 1.2, length: 9 }), [p[0], p[1], bz - 1.6], [-Math.PI / 2, 0, 0])); }
  for (const x of P.x) { b.add('plastic', at(lathe([[P.r - 0.25, 0], [P.r - 0.25, 9], [7.6, 9], [7.6, 0.8], [0, 0.8], [0, 0]], 'z', 44), [x, P.y, bz + 0.1])); { const h = (r, f) => { const a = Math.asin(f / r) / DEG; return arcPts(x, P.y, r, 180 - a, 360 + a, 40); }; b.add('plastic', ext('z', circle(x, P.y, P.r - 0.25, 48), bz + 8.6, bz + 10.4, { bevel: 0.3, holes: [h(6.85, 4.9)] })); } // the face of the socket, with an opening that is flat along the top
    b.add('plastic', span(x - 5, x + 5, P.y - 3.4, P.y - 0.2, bz + 0.8, bz + 9, 0.3)); for (let j = 0; j < 7; j++) b.add('gold', at(box(1, 0.12, 6.4), [x + (j < 3 ? (j - 1) * 3 : (j - 4.5) * 2.4), P.y + (j < 3 ? -0.17 : -3.43), bz + 5])); b.add('steel', at(tube(8.7, 8.4, 5, 'z', 44), [x, P.y, bz + 3]));
    for (const [i, j] of [[-6, 0], [6, 0], [0, 6], [0, -6]]) b.add('solder', at(lathe([[1.9, 0], [1.1, 0.8], [0.6, 1.8], [0, 1.9]], 'y', 16), [x + i, P.y + j, bz - 1.6], [-Math.PI / 2, 0, 0])); for (let j = 0; j < 6; j++) b.add('solder', at(lathe([[0.8, 0], [0.4, 0.6], [0, 1]], 'y', 10), [x + (j % 3 - 1) * 2.4, P.y + (j < 3 ? 1.6 : -1.6), bz - 1.6], [-Math.PI / 2, 0, 0])); }
  for (const s of [-28, 27]) { const g = []; for (let i = 0; i < 20; i++) g.push([s - 13 + i * 1.35, 52.2, s - 10.8 + i * 1.35, 56.2, 0.5]); b.add('padTin', at(lines(g), [0, 0, bz - 1.63], [0, 0, 0])); }
  const tr = []; for (let i = 0; i < 9; i++) tr.push([-6 + i * 1.2, 55.4, -6 + i * 1.2, 59.4 + i, 0.3], [-6 + i * 1.2, 59.4 + i, (i < 4 ? -36 : 40) + i, 63.4 + (i < 4 ? 14 : 12) + i * 0.8, 0.3]); b.add('traceDark', at(lines(tr), [0, 0, bz - 1.63]));
  // battery that keeps the clock, light, reset switch, ribbon socket
  const bat = b.child(new Part('battery')); bat.add('steel', at(cyl(10, 3.2, 'z', 44), [26.5, 80.6, bz + 2.8]), at(cyl(8.4, 0.5, 'z', 44), [26.5, 80.6, bz + 4.6])); bat.add('padTin', at(text('CR2032\n3V', 2), [26.5, 80.6, bz + 4.9])); bat.add('steelDull', span(15.5, 37.5, 79.5, 81.7, bz + 0.2, bz + 1.1));
  b.add('led', at(cyl(1.5, 3, 'y', 20), [0, 89, bz + 2]), at(ball(1.5, 18), [0, 90.5, bz + 2])); b.add('steel', at(cyl(0.25, 3, 'y', 8), [-0.8, 86.4, bz + 1.4]), at(cyl(0.25, 3, 'y', 8), [0.8, 86.4, bz + 1.4]));
  b.add('steelDull', span(-53, -40, 79.4, 88, bz - 8, bz - 1.6, 0.4)); b.add('plastic', span(-52, -42, 87.4, 90.4, bz - 7.4, bz - 2.4, 0.3), at(box(2, 2.2, 11, 0.4), [-55.4, 91.4, bz - 5.6], [0, 40 * DEG, 0])); b.add('steel', at(tube(1.8, 0.9, 1, 'z', 18), [-37.6, 81.4, bz - 2.2]));
  b.add('plastic', span(-8.2, 6.2, 51.9, 54.9, bz - 3.4, bz - 1.6, 0.2)); for (let i = 0; i < 12; i++) b.add('gold', at(box(0.4, 2.2, 0.2), [-7.05 + i * 1.1, 55.7, bz - 1.75]));
  return { 'front-panel': k };
}
