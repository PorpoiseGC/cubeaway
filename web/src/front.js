// The front panel with its board: controller sockets, reset switch, power light and clock battery.
import { Part, box, span, cyl, lathe, tube, ext, cut, merge, at, rect, rounded, circle, arcPts, text, lines, fill, ball, DEG } from './kit.js';
import { screwGeometry, trace } from './shell.js';
import { words } from './letters.js';

/** The outline of a card slot: square corners along the top, round ones below. */
export const slotShape = (x, y, w, h, r = 1.4) => rounded(rect(x - w, x + w, y - h, y + h), rect(x - w, x + w, y - h, y + h).map(p => p[1] > y ? 0.3 : r), 6);

export function buildFront(D) {
  const Z = D.body.front, k = new Part('front-panel', [0, 24, Z - 1]), X = 57.3, y0 = 27.6, y1 = 85.9, P = D.ports, deep = 72.1;
  // a flat flange that sits behind the edges of the case, with a box standing out of it whose face bows out from bottom to top
  const bow = (y) => { const t = (y - 56) / 29.2; return 80.2 - 4.35 * t * t; }, N = 20, face = (g = 0) => Array.from({ length: N + 1 }, (_, i) => { const y = y0 + g + (y1 - y0 - 2 * g) * i / N; return [bow(y) - g, y]; });
  let f = ext('x', [...face(), [deep, y1], [deep, y0]], -X, X, { bevel: 0.7, crease: 30 }); f = cut(f, ext('x', [...face(2.2), [deep - 4, y1 - 2.2], [deep - 4, y0 + 2.2]], -X + 2, X - 2, { crease: 30 }));
  f = cut(f, merge(P.x.map(x => at(cyl(P.r, 20, 'z', 48), [x, P.y, Z])))); f = cut(f, trace('front.slots', 'z', Z - 8, Z + 8)); k.add('front', f, cut(trace('front.flange', 'z', 69.9, deep), span(-60, 60, 20, 23.4, 60, 80)), cut(trace('front.pegs', 'z', 61.6, 69.95), span(-54.3, 54.3, 51.2, 90.3, 60, 64.1), span(-60, 60, 20, 29.5, 60, 69.9), span(58, 75, 45, 62, 60, 69.9), span(-75, -58, 45, 62, 60, 69.9)));
  for (const x of P.x) k.add('front', at(lathe([[P.r - 0.02, 0], [P.r + 1.4, 0], [P.r + 1.4, 2.4], [P.r - 0.02, 2.4], [P.r - 0.02, 0]], 'z', 48), [x, P.y, 75.6]));
  for (const [x, y] of [[-28, 71.05], [27.9, 60.95]]) k.add('front', at(tube(3.05, 1.55, 6, 'z', 28), [x, y, 74.8])); // the pillars its board is screwed to
  P.x.forEach((x, i) => { for (let j = 0; j <= i; j++) k.print('emboss', fill(circle(0, 0, 0.75, 16)), [x + (j - i / 2) * 2.5, 79.2, bow(79.2) + 0.22], 'front'); });
  D.slots.x.forEach((x, i) => { k.add('emboss', at(words(i ? 'SLOT-B' : 'SLOT-A', 2.5, { width: 10.3 }), [x, 32.25, bow(32.25) + 0.06], [Math.atan(2 * 4.35 * (56 - 32.25) / 29.2 ** 2), 0, 0])); });
  // the claws that go around the front posts
  k.add('front', cut(merge([trace('front.claws', 'y', 50.35, 51.6), trace('front.claws', 'y', 56.4, 57.9)]), merge([0, 1].map(i => at(cyl(3.05, 20, 'y', 32), [D.posts[i][0], 55, D.posts[i][1]])))));

  // ---- the board behind it ----
  const b = k.child(new Part('front-board')), bz = 64, outline = rounded([[-54, 51.5], [54, 51.5], [54, 86.4], [-8, 86.4], [-8, 90], [-54, 90]], 1), scr = [[-28, 71.05], [27.9, 60.95]];
  b.add('pcb', ext('z', outline, bz - 1.6, bz, { holes: scr.map(p => circle(...p, 1.8, 16)) }));
  for (const p of scr) { b.print('padTin', fill(circle(0, 0, 3.4, 24), [circle(0, 0, 1.8, 16).reverse()]), [p[0], p[1], bz - 1.63], 'back'); b.add('screw', at(screwGeometry({ head: 2.6, headHeight: 1.5, thread: 1.2, length: 9 }), [p[0], p[1], bz - 1.6], [-Math.PI / 2, 0, 0])); }
  for (const x of P.x) { b.add('plastic', at(lathe([[8.35, 0], [8.35, 9], [7.6, 9], [7.6, 0.8], [0, 0.8], [0, 0]], 'z', 44), [x, P.y, bz + 0.1])); { const h = (r, f) => { const a = Math.asin(f / r) / DEG; return arcPts(x, P.y, r, 180 - a, 360 + a, 40); }; b.add('plastic', ext('z', circle(x, P.y, 8.35, 48), bz + 8.6, bz + 10.4, { bevel: 0.3, holes: [h(6.85, 4.9)] })); } // the face of the socket, with an opening that is flat along the top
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
