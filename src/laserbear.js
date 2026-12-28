// The PicoLoaderLB kit sold by Laser Bear Industries: a ready-made board on a printed mount, and a black plug-in flex cable. No soldering.
// There are no published design files, so sizes are measured from the product photos (references/SOURCES.md), scaled by the 44.6 mm between the mount's screw holes and checked against the 7 mm main chip. Expect about half a millimetre of error.
import { Part, box, span, cyl, ext, cut, at, rect, rounded, circle, text, lines, fill, FACE } from './kit.js';
import { screwGeometry } from './shell.js';
import { chip, smd } from './board.js';
import { slack } from './flex.js';
const W = 20.6, H = 25, CENTRE = [62.4, 50.5, 15.5], SHELF = 35.45; // board size, its middle, and the height of the shield's flange

/** The plug-in cable. Its drive end matches the PicoLoader v1.4 cable, so that part comes from the real files. Only the tail differs: 101 mm long, with a step up to a wider plug. */
export function plugInFlex(base) {
  const LEN = 101, more = LEN - base.size[0], far = (p) => p[0] > 60 ? p[0] + more : p[0], outline = [];
  for (const p of base.outline) outline.push([far(p), p[0] > 60 && p[1] < 52 ? p[1] - 1.8 : p[1]]);
  const i = outline.findIndex((p, k) => { const q = outline[(k + 1) % outline.length]; return (p[0] > 90) !== (q[0] > 90) && Math.min(p[1], q[1]) < 52 && p[1] < 52 && q[1] < 52; }), right = outline[i][0] > 90, step = [[67, 46.8], [69, 45]]; outline.splice(i + 1, 0, ...(right ? step.reverse() : step));
  return { ...base, size: [LEN, base.size[1]], outline, tracks: base.tracks.map(t => [far(t), t[1], far([t[2]]), t[3], t[4], t[5]]), pads: base.pads.filter(p => p.at[0] < 40),
    text: [{ s: 'TOP\nDVD DRIVE SIDE', at: [21.5, 11], rot: 0, size: 1.8, just: [], side: 0 }, { s: 'v0.2', at: [31, 1.8], rot: 0, size: 1.1, just: [], side: 0 }, { s: 'PicoLoader Plug-In Flex', at: [50, 50.6], rot: 0, size: 2.3, just: [], side: 0 }, { s: 'based on v1.4', at: [50, 53.6], rot: 0, size: 1.1, just: [], side: 0 }, { s: 'github.com/makeo/PicoLoader', at: [50, 55.9], rot: 0, size: 1.8, just: [], side: 0 }] };
}
/** Where the cable runs. See flex.js. */
export const flexRoute = (common) => { const x = CENTRE[0] + 1.4; return { ...common, foot: 35.6, run: 39.6, plane: x, arrive: 25.5, end: [101, CENTRE[2] + W / 2 - 3.6], look: { film: 'flexBlack', trace: 'flexBlackTrace', behind: 'flexBlackTrace' },
  path: slack(x, 25.5) }; };

export function buildLaserBear(D) {
  const parts = {}, f = 0.6, P = (x, y) => [x - W / 2, H / 2 - y]; // positions below are from the board's top left corner, as in the photo
  const turn = (id, make) => { const k = new Part('tmp'); make(k); const o = parts[id] = new Part(id, CENTRE); for (const [m, g] of k.mats) o.add(m, g, CENTRE, FACE.right); };
  turn('board-laserbear', (k) => {
    const put = (make, x, y, spin = 0) => { const q = new Part('q'), [X, Y] = P(x, y); make(q); for (const [m, g] of q.mats) k.add(m, g.map(o => at(o, [0, 0, 0], [Math.PI / 2, 0, 0])), [X, Y, f], [0, 0, spin]); }, block = (mat, w, h, t, x, y, r = 0.1) => k.add(mat, at(box(w, h, t, r), [...P(x, y), f + t / 2]));
    k.add('pcbBlack', ext('z', rounded(rect(-W / 2, W / 2, -H / 2, H / 2), 0.8), -f, f, { holes: [circle(...P(2.6, 2.9), 1.1, 24)] })); k.print('pad', fill(circle(0, 0, 1.7, 28), [circle(0, 0, 1.1, 24).reverse()]), [...P(2.6, 2.9), f + 0.02], 'front');
    const u = [...P(13, 0)]; k.add('steel', cut(at(box(9, 7.4, 3.2, 1.2, 4), [u[0], u[1] - 2.1, f + 1.65]), at(box(8.3, 6.4, 2.5, 1, 4), [u[0], u[1] - 0.5, f + 1.65]))); k.add('plastic', at(box(6.7, 5, 0.7), [u[0], u[1] - 1.5, f + 1.65])); k.add('pad', at(box(8, 1, 0.06), [u[0], u[1] - 6.3, f + 0.04]));
    put(q => chip(q, 'chip', { x: 0, z: 0, y: 0, w: 1.6, d: 2.9, h: 1, pins: 3, pitch: 0.95 }), 3.8, 6.5, Math.PI / 2); block('chip', 2.6, 1.6, 1.1, 2.6, 9.6); block('tin', 3.6, 1.2, 0.3, 2.6, 9.6); block('chip', 3, 2, 0.6, 8.8, 10.5, 0.05);
    k.add('white', at(box(2.9, 13, 1, 0.1), [...P(2.9, 17.5), f + 0.5])); k.add('plastic', at(box(1, 12.4, 0.5, 0.1), [...P(4, 17.5), f + 1.15])); k.add('padTin', ...Array.from({ length: 24 }, (_, i) => at(box(0.8, 0.22, 0.05), [...P(4.8, 11.8 + i * 0.5), f + 0.04])));
    block('chip', 7, 7, 0.85, 12.3, 17.3, 0.05); k.print('chipInk', text('RP2040', 1), [...P(12.3, 18.6), f + 0.88], 'front'); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) k.add('padTin', at(box(0.5, 0.2, 0.05), [...P(12.3 + s * 3.7, 14.7 + i * 0.4), f + 0.03]), at(box(0.2, 0.5, 0.05), [...P(9.7 + i * 0.4, 17.3 + s * 3.7), f + 0.03]));
    block('steelDull', 2.9, 3.9, 1.3, 18, 10.8, 0.2); k.add('plastic', at(cyl(0.9, 0.7, 'z', 24), [...P(18, 10.8), f + 1.6])); block('steel', 2, 2.4, 0.7, 19.2, 22.6, 0.2); block('ledGreen', 0.7, 1.1, 0.5, 16.8, 14.7, 0.05);
    for (const [x, y, t] of [[1.3, 6.8, 1], [6.4, 6.8, 1], [8.4, 8.9, 0], [10.7, 8.3, 0], [11.6, 8.3, 0], [12.5, 8.3, 0], [13.4, 8.3, 0], [14.6, 8.1, 0], [11.7, 12.4, 1], [12.7, 12.4, 1], [13.8, 12.4, 1], [14.8, 12.4, 1], [15.8, 12.4, 1], [17, 16.4, 0], [18, 17.2, 1], [7.2, 18.3, 1], [12.4, 22, 1], [14.6, 22, 0], [17.2, 22, 1], [17.2, 24, 1]]) put(q => smd(q, 0, 0, 0, 1, 0.5, 0.4, t ? 'capBody' : 'resistor'), x, y, Math.PI / 2);
    k.print('silkWhite', text('PicoLoaderLB\nNano v1', 0.75, { gap: 0.2 }), [...P(19.6, 3.4), f + 0.03], 'front', Math.PI / 2).print('silkWhite', text('U1', 1), [...P(8, 13), f + 0.03], 'front').print('silkWhite', text('LBI 2026', 1.1), [...P(5.4, 24.4), f + 0.03], 'front').print('silkWhite', text('J1', 0.7), [...P(5.4, 11), f + 0.03], 'front');
    k.print('seam', lines(Array.from({ length: 9 }, (_, i) => [...P(5.3, 14 + i * 0.9), ...P(8.4, 15 + i * 0.6), 0.14])), [0, 0, f + 0.01], 'front');
  });
  const m = parts['mount-laserbear'] = new Part('mount-laserbear', CENTRE), [z1, , z3] = D.screws.right, sx = D.screws.x, t = 2.05;
  const plate = (a, b, x0, x1) => ext('y', rounded(rect(x0, x1, a, b), 1), SHELF, SHELF + t, { bevel: 0.25, holes: [z1, z3].filter(z => z > a && z < b).map(z => circle(sx, z, 1.75, 24)) });
  m.add('printed', plate(z1 - 9.2, z1 + 4.4, 61.2, 69), plate(z3 - 9.2, z1 - 13.4, 61.2, 69), span(63.6, 66.4, SHELF, SHELF + t, z1 - 13.8, z1 - 8.8)); m.add('printed', span(63.2, 64.6, SHELF + t - 0.1, SHELF + t + 0.4, z3 - 8.8, z1 - 13.6, 0.3), at(ext('z', [...rounded(rect(-W / 2, W / 2, -H / 2 - 2.4, H / 2), 0.8)], -1.6, 0, { holes: [circle(...P(2.6, 2.9), 0.85, 20)] }), [CENTRE[0] - f - 0.03, CENTRE[1], CENTRE[2]], FACE.right));
  // the real screw is 6 mm; what happens behind the mount is not visible in any photo, so it is drawn only as deep as the mount
  turn('screw-laserbear', k => k.add('screwDark', at(screwGeometry({ head: 1.8, headHeight: 1.1, thread: 0.95, length: 2.6 }), [...P(2.6, 2.9), f], [Math.PI / 2, 0, 0])));
  return parts;
}
