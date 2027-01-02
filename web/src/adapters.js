// What takes the place of the port covers underneath. The Game Boy Player is in gbplayer.js. Here are the two Laser Bear adapters: SD2SP2 V2.0 ACE in Serial Port 2 and ETH2SP1 in Serial Port 1, with a microSD card and a network cable to go in them.
// Outlines follow the covers they replace. Everything else is measured by eye from the product photos (references/SOURCES.md), so expect about a millimetre of error.
import * as THREE from 'three';
import { Part, box, span, cyl, tube, lathe, ext, cut, at, rect, rounded, arcPts, text, wire, band } from './kit.js';
import { chip, smd } from './board.js';
import { screwGeometry, shrink } from './shell.js'; import { FEET } from './gbplayer.js';
const { PI } = Math, FLOOR = 1.6, TOP = 18.2; // the top of the SD2SP2's tower
/** The ETH2SP1 fills its bay, whose walls and ceiling are from the scans. top: its lid, just under the ceiling. The network socket's middle is at z, and jack is its lowest and highest point. */
const ETH = { top: 22.85, z: 37.35, jack: [7.2, 20.05] };
/** Which cover each adapter replaces, and what plugs into it. lift: how much higher the console stands on it. */
export const ADAPTERS = { sd2sp2: { cover: 'cover-serial-2', extra: 'microsd' }, eth2sp1: { cover: 'cover-serial-1', extra: 'network-cable' }, gbplayer: { cover: 'cover-hi-speed', extra: 'game-pak', lift: -FEET - 0.9 } };

/** A springy clip at x on the front (s = 1) or back (s = -1) edge of a cover. Its pad sticks out past the edge into the finger scoop, and an arm loops up from it and back down behind the edge. Press the pad inward and the hook on the arm lets go of the ledge above the edge of the bay.
 * wide: the pad. notch: how wide and how deep the edge is cut away for it. arm: how far in the arm's outside, and its far leg's outside, lie. bend: how high the loop starts. foot: how low the far leg comes. Returns the cut and the clip. */
function clip(x, s, { wide, notch: [nw, nd], arm: [d0, d1], bend, foot, thick = 1.1 }) {
  const e = s > 0 ? 60.2 : 14.2, z = (d) => e - s * d, turn = (pts) => s > 0 ? pts : pts.reverse(), w = wide / 2, m = (d0 + d1) / 2, R = (d1 - d0) / 2, side = (pts, a = w) => ext('x', turn(pts.map(([d, y]) => [z(d), y])), x - a, x + a, { bevel: 0.15 });
  const half = (r) => Array.from({ length: 17 }, (_, i) => { const a = PI * i / 16; return [m - r * Math.cos(a), bend + r * Math.sin(a)]; });
  const pad = [[-w, d0 + thick + 0.6], [-w, -0.5], ...Array.from({ length: 9 }, (_, i) => { const q = -1 + i / 4; return [q * (w - 0.5), -1.4 + 0.5 * q * q]; }), [w, -0.5], [w, d0 + thick + 0.6]];
  return { cut: span(x - nw / 2, x + nw / 2, -4, 9, Math.min(z(nd), z(-4)), Math.max(z(nd), z(-4))), clip: [ext('y', turn(pad.map(([a, d]) => [x + a, z(d)])), FLOOR + 0.05, FLOOR + 1.75, { bevel: 0.35 }), side([[d0, FLOOR + 1.2], ...half(R), [d1, foot], [d1 - thick, foot], ...half(R - thick).reverse(), [d0 + thick, FLOOR + 1.2]]), side([[d0 + 0.3, 8.5], [0.5, 8.6], [0.5, 8.85], [d0 + 0.9, 9.7]], w - 0.6)] };
}

export function buildAdapters(D) {
  const U = D.covers.parts, z0 = D.covers.groove.z, out = {}, hole = (x, z, r) => at(cyl(r, 8, 'y', 24), [x, FLOOR, z]);

  // ---- SD2SP2 ACE: a printed cover that carries the circuit board, with a tower around the plug ----
  { const k = out.sd2sp2 = new Part('sd2sp2'), c = U['cover-serial-2'], o = c.outline, [px, pz] = [-46.7, 36.3], screws = [18.3, pz - 8.2, pz + 8.2], r = D.covers.groove.r - 0.35;
    const snap = clip(px, -1, { wide: 7.4, notch: [8.4, 1.6], arm: [1.5, 4.8], bend: 8, foot: 7.8, thick: 1 }); let tray = cut(ext('y', shrink(rounded(o, 1.6), 0.2), FLOOR, 2.5, { bevel: 0.2 }), snap.cut); for (const z of screws) tray = cut(tray, hole(px, z, 1.7));
    const notch = span(px - 4.2, px + 4.2, 0, 9, 10, 21.9); k.add('printSd2sp2', tray, ...snap.clip, cut(ext('y', shrink(rounded(o, 1.6), 0.25), 2.4, 3.7, { holes: [shrink(o, 1.5)] }), notch));
    // the half-round end that fills the groove in the side of the case, with the card slot through it
    const end = [...arcPts(z0, FLOOR, r, 0, 180, 40)]; k.add('printSd2sp2', cut(ext('x', end, -74.6, -72.6, { bevel: 0.2 }), span(-80, -70, 4.2, 6.2, z0 - 6.2, z0 + 6.2, 0.3)), span(-72.4, -70, 0.3, 2, z0 - 7, z0 + 7, 0.6));
    // the tower: eight-sided, open right through, standing on two legs either side of the pins
    const eight = (a, b, q) => [[-a + q, -b], [a - q, -b], [a, -b + q * 1.3], [a, b - q * 1.3], [a - q, b], [-a + q, b], [-a, b - q * 1.3], [-a, -b + q * 1.3]].map(([x, z]) => [px + x, pz + z]), bore = rect(px - 3.8, px + 3.8, pz - 6.9, pz + 6.9, 0.4);
    k.add('printSd2sp2', ext('y', eight(5.7, 10.4, 3.2), 9, TOP, { holes: [bore], bevel: 0.25 }), ...[-1, 1].map(s => cut(ext('y', eight(5.7, 10.4, 3.2), 3.75, 9.05), span(px - 9, px + 9, 0, 12, s > 0 ? pz - 20 : pz - 6.1, s > 0 ? pz + 6.1 : pz + 20))));
    k.add('printSd2sp2', cut(span(px - 3.7, px + 3.7, 2.45, 8, 16.5, 20.6, 0.2), hole(px, screws[0], 0.75))); // the foot of the clip, which the first screw goes into
    for (const z of screws) k.add('screwDark', at(screwGeometry({ head: 1.65, headHeight: 0.8, thread: 0.8, length: 4.6 }), [px, 2.45, z], [PI, 0, 0]));
    const b = k.child(new Part('sd2sp2-board')), top = 3.65, inner = shrink(o, 1.7); let pcb = cut(ext('y', inner, 2.6, top), span(px - 4.6, px + 4.6, 0, 9, 10, 21.4), span(-80, -72.5, 0, 9, 0, 60)); for (const z of screws.slice(1)) pcb = cut(pcb, hole(px, z, 1.75)); b.add('pcbBlack', pcb);
    // microSD socket, with its mouth toward the slot
    b.add('steel', cut(span(-71.6, -57.4, top, top + 1.9, z0 - 7, z0 + 7, 0.2), span(-75, -58.4, top + 0.45, top + 1.6, z0 - 5.9, z0 + 5.9), ...[-3.6, 1.6].map(z => span(-66, -61.4, top + 1.2, top + 3, z0 + z, z0 + z + 0.35)), span(-61.4, -59, top + 1.2, top + 3, z0 + 3.4, z0 + 5.4)), ...[-1, 1].flatMap(s => [-70.4, -58.8].map(x => at(box(1.4, 0.4, 1.2), [x, top + 0.2, z0 + s * 7.5]))));
    for (let i = 0; i < 8; i++) b.add('gold', at(box(1.2, 0.2, 0.6), [-56.9, top + 0.12, z0 - 4.2 + i * 1.1]));
    { const q = new Part('q'); chip(q, 'chip', { x: -54.4, z: 31.4, y: top, w: 1.3, d: 2.1, h: 0.9, pins: 3, pitch: 0.65, sides: 'x', leg: 0.5, legW: 0.25 }); smd(q, -54.4, 22.3, top, 1.8, 1, 0.9); smd(q, -54.6, 27.6, top, 1.2, 0.7, 0.5, 'resistor', true); smd(q, -54.6, 25.2, top, 1.2, 0.7, 0.5, 'resistor', true); for (const [m, g] of q.mats) b.add(m, g); }
    // the small upright board that goes into the port, on bent pins
    b.add('pcbBlack', span(px - 0.6, px + 0.6, 8.4, 24, pz - 3.8, pz + 3.8)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = pz - 3 + i * 2; b.add('gold', at(box(0.05, 6.6, 1.3), [px + s * 0.61, 20.4, z])); b.add('tin', wire([[px + s * 3.6, top + 0.35, z], [px + s * 2.6, top + 0.4, z], [px + s * 1.4, top + 2.2, z], [px + s * 0.95, 8.6, z], [px + s * 0.95, 10.8, z]], 0.36, 20)); }
    b.print('silkWhite', text('SD2SP2v2.0 ACE', 1.9, { weight: 0.15 }), [-38.7, top + 0.03, 37], 'up', PI / 2).print('silkWhite', text('Laser Bear\nIndustries 2026', 1.2, { weight: 0.13 }), [-56.4, top + 0.03, 46], 'up', -PI / 2);
  }
  // a microSD card. The contacts face the board
  { const k = out.microsd = new Part('microsd', [-66.5, 4.7, z0]), x = -73.9, card = [[0, -5.5], [15, -5.5], [15, 4.1], [9.4, 4.1], [8.2, 5.5], [0, 5.5]].map(([a, b]) => [x + a, z0 + b]); k.add('plastic', ext('y', card, 4.3, 5, { bevel: 0.08 }), span(x + 0.02, x + 0.9, 4.95, 5.25, z0 - 5.2, z0 + 5.2, 0.1)); for (let i = 0; i < 8; i++) k.add('gold', at(box(2.6, 0.03, 0.75), [x + 13, 4.29, z0 - 4.5 + i * 1.08]));
    k.print('silkWhite', text('microSD', 1.7, { weight: 0.16 }), [x + 5.6, 5.02, z0], 'up', PI / 2); }

  // ---- ETH2SP1: a printed box that fills the whole bay, with a network socket at the case's right side ----
  { const k = out.eth2sp1 = new Part('eth2sp1'), c = U['cover-serial-1'], [px, pz] = [-18.3, 39.3], JZ = ETH.z, [y0, y1] = ETH.jack, wallT = 1.4, rim = ETH.top - 1.3;
    const body = [[-32.6, 17], [59.1, 17], [66.7, 24.6], [74.6, 24.6], [74.6, 50.1], [61.6, 50.1], [54.1, 57.6], [-32.6, 57.6]], tabX = c.tabs[0][0], bay = (g) => [span(tabX - 6.3 - g, tabX + 6.3 + g, 3.3, 30, 51.4 - g, 70), span(tabX - 6.3 - g, tabX + 6.3 + g, 3.3, 30, 5, 24.1 + g), span(19 - g, 37.4 + g, 3.3, 30, 54.9 - g, 70), span(19 - g, 37.4 + g, 3.3, 30, 5, 19.3 + g)];
    const snaps = [1, -1].map(s => clip(tabX, s, { wide: 9.1, notch: [12.6, 4.3], arm: [1.75, 6], bend: 9.2, foot: 3 })); k.add('printEth2sp1', cut(ext('y', shrink(rounded(c.outline, 1.6), 0.2), FLOOR, 3.6, { bevel: 0.3 }), ...snaps.map(q => q.cut)), ...snaps.flatMap(q => q.clip));
    // the walls step in around the two clips, and around the grounding springs and ribs of the bay
    let walls = cut(ext('y', body, 3.5, rim - 0.05), ...bay(0)); walls = cut(walls, cut(ext('y', shrink(body, wallT), 3.4, 30), ...bay(wallT))); walls = cut(walls, span(70, 80, y0 - 0.05, y1 + 0.05, JZ - 8.05, JZ + 8.05), ...[[-22, 1], [46, 1], [-22, -1], [46, -1]].map(([x, s]) => span(x - 2.2, x + 2.2, 16, 18.4, s > 0 ? 55 : 15, s > 0 ? 60 : 19.5)));
    for (const s of [-1, 1]) { const z = s > 0 ? 54.9 : 19.3; k.add('printEth2sp1', ...[27, 28.6].map(x => span(x, x + 0.8, 4.6, 19, Math.min(z - s * 0.1, z + s * 1.9), Math.max(z - s * 0.1, z + s * 1.9), 0.3))); }
    k.add('printEth2sp1', span(54, 73.3, 3.5, y0 - 0.02, JZ - 8, JZ + 8), ...[-1, 1].map(s => span(31, 53.2, 3.5, y0 + 1.93, JZ + s * 8.2 - 1, JZ + s * 8.2 + 1))); // what the socket and its board stand on
    k.add('printEth2sp1', walls, span(69.6, 72, 0.3, 2, JZ - 7, JZ + 7, 0.6)); // the ridge you pull it out by
    k.add('printEth2sp1', span(-11.2, -8.8, 3.55, 11, 35.8, 42.8), span(-25.8, -23.9, 3.55, 9, 35.2, 43.4), span(-12.6, -11.1, 3.55, 9, 35.2, 43.4)); // what holds the plug upright
    const lid = k.child(new Part('eth2sp1-lid')); let l = cut(ext('y', shrink(body, 0.05), rim, ETH.top, { bevel: 0.3 }), ...bay(0.05), span(px - 10, px + 10, 10, 30, pz - 4, pz + 4)); lid.add('printEth2sp1', l);
    // inside: the network socket, its board, and an orange cable to the plug
    const b = k.child(new Part('eth2sp1-board')), jack = [53.4, 74.4], open = [-5.9, 5.9]; let metal = cut(span(jack[0], jack[1], y0, y1, JZ - 8, JZ + 8, 0.3), span(jack[0] + 0.5, jack[1] + 3, y0 + 0.5, y1 - 0.5, JZ - 7.5, JZ + 7.5)); b.add('steel', metal);
    let guts = span(jack[0] + 0.55, jack[1] - 0.5, y0 + 0.55, y1 - 0.55, JZ - 7.45, JZ + 7.45); guts = cut(guts, span(60, 80, y0 + 3.6, y1 - 1.6, JZ + open[0], JZ + open[1]), span(60, 80, y0 + 1.2, y0 + 3.7, JZ - 3.2, JZ + 3.2), ...[-1, 1].map(s => span(73, 80, y0 + 0.9, y0 + 3.3, JZ + s * 5.6 - 1.7, JZ + s * 5.6 + 1.7))); b.add('plastic', guts);
    b.add('ledLink', span(73.05, 74, y0 + 1, y0 + 3.2, JZ + 4, JZ + 7.2, 0.1)); b.add('ledData', span(73.05, 74, y0 + 1, y0 + 3.2, JZ - 7.2, JZ - 4, 0.1)); for (let i = 0; i < 8; i++) b.add('gold', at(box(7, 0.22, 0.35), [65, y1 - 2.6, JZ - 3.57 + i * 1.02], [0, 0, -0.22]));
    b.print('chipInk', text('HCTL\nHC612601A-M\n899-A', 1.4, { weight: 0.14 }), [63, y1 + 0.02, JZ], 'up', PI / 2);
    const top = y0 + 3.15; b.add('pcb', span(29.6, 53.3, top - 1.2, top, JZ - 9.4, JZ + 9.4, 0.1)); { const q = new Part('q'); chip(q, 'chip', { x: 42, z: JZ, y: top, w: 7, d: 7, h: 1.2, pins: 12, pitch: 0.5, sides: 'xz', leg: 0.9, legW: 0.22, label: ['W5500'], size: 1.1 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) smd(q, 36 + i * 2.4, JZ + s * 6.4, top, 1.1, 0.6, 0.5, i % 2 ? 'resistor' : 'capBody', true); smd(q, 49.4, JZ + 3, top, 1.6, 0.9, 0.8); smd(q, 49.4, JZ - 3, top, 1.6, 0.9, 0.8); smd(q, 33.6, JZ - 6.6, top, 2.5, 2, 0.7, 'lid'); for (const [m, g] of q.mats) b.add(m, g); }
    b.add('white', span(30, 32.6, top, top + 1.9, JZ - 5.2, JZ + 5.2, 0.15)); b.add('plastic', span(29.4, 30.1, top + 0.7, top + 1.7, JZ - 4.9, JZ + 4.9, 0.1));
    const dz = pz - JZ; b.add('flex', band([[30.6, top + 0.6, JZ], [27, top + 0.9, JZ], [18, top + 1.6, JZ + dz * 0.4], [6, top + 1.4, JZ + dz * 0.8], [-4, top + 4.8, pz], [-9, top + 5.4, pz], [-12.6, top + 5.2, pz]], 5.6, 0.16, [0, 0, 1]), span(px - 5.8, px + 6.6, 9.4, 16, pz - 0.5, pz + 0.5), span(px - 5.8, px + 5.8, 15.9, 24, pz - 0.5, pz + 0.5)); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.add('gold', at(box(1.1, 6.6, 0.05), [px - 4.75 + i * 1.9, 20.4, pz + s * 0.52]));
    b.print('silkWhite', text('Laser Bear Industries', 0.9, { weight: 0.14 }), [18, top + 1.95, JZ + dz * 0.5], 'up');
  }
  // a network cable: clear plug, soft boot, and a lead that drops to the table
  { const JZ = ETH.z, y = ETH.jack[0] + 7.5, k = out['network-cable'] = new Part('network-cable', [74, y, JZ]); k.add('clear', cut(span(62.4, 83.5, y - 3.3, y + 3.3, JZ - 5.7, JZ + 5.7, 0.3), span(76, 90, y - 2.6, y + 2.6, JZ - 4.6, JZ + 4.6)), ext('z', [[63, y - 3.35], [64.6, y - 3.35], [79, y - 5.6], [79, y - 6.2], [71.5, y - 5.4], [63, y - 4]], JZ - 1.5, JZ + 1.5));
    for (let i = 0; i < 8; i++) k.add('gold', at(box(3.4, 0.5, 0.3), [65, y + 3.15, JZ - 3.57 + i * 1.02])); k.add('rubber', lathe([[0, 78], [2.4, 78], [2.4, 83.6], [5.2, 83.8], [5, 90], [3.6, 97], [3.3, 106], [0, 106]].map(([r, x]) => [r, x]), 'y', 28).applyMatrix4(turnX(y, JZ))); for (let i = 0; i < 4; i++) k.add('rubber', at(tube(4.6 - i * 0.3, 3, 1, 'x', 24), [92 + i * 3.2, y, JZ]));
    // the lead drops to the table, which is further down when the console stands on a Game Boy Player
    for (const low of [0, FEET]) { const l = k.child(new Part(low ? 'lead-low' : 'lead')), h = low ? 3 + low : 2.1; l.add('rubber', wire([[104, y, JZ], [112, y - 0.4, JZ + 1], [120, 9.4 + low * 0.45, JZ + 6], [124.4, 4 + low * 0.85, JZ + 16], [125.6, h, JZ + 32], [125, h, JZ + 70], [119, h, JZ + 118]], 2.7, 90), at(cyl(2.7, 0.6, 'y', 20), [119, h, JZ + 118.2], [PI / 2, 0, 0])); } }
  return out;
}
/** Lays a shape turned around y along x instead, at a height and depth. */
const turnX = (y, z) => new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationZ(-PI / 2));
