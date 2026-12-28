// What takes the place of the port covers underneath. The Game Boy Player is in gbplayer.js. Here are the two Laser Bear adapters: SD2SP2 V2.0 ACE in Serial Port 2 and ETH2SP1 in Serial Port 1, with a microSD card and a network cable to go in them.
// Outlines follow the covers they replace. Everything else is measured by eye from the product photos (references/SOURCES.md), so expect about a millimetre of error.
import * as THREE from 'three';
import { Part, box, span, cyl, tube, lathe, ext, cut, at, rect, arcPts, text, wire, band } from './kit.js';
import { chip, smd } from './board.js';
import { screwGeometry, tabbed, shrink } from './shell.js'; import { buildGameBoyPlayer, FEET } from './gbplayer.js';
const { PI } = Math, FLOOR = 1.6, TOP = 18.2; // the bay's ceiling is at 18.7
/** Which cover each adapter replaces, and what plugs into it. lift: how much higher the console stands on it. */
export const ADAPTERS = { sd2sp2: { cover: 'cover-serial-2', extra: 'microsd' }, eth2sp1: { cover: 'cover-serial-1', extra: 'network-cable' }, gbplayer: { cover: 'cover-hi-speed', extra: 'game-pak', lift: -FEET } };

export function buildAdapters(D) {
  const U = D.covers.parts, z0 = D.covers.groove.z, out = {}, hole = (x, z, r) => at(cyl(r, 8, 'y', 24), [x, FLOOR, z]);

  // ---- SD2SP2 ACE: a printed cover that carries the circuit board, with a tower around the plug ----
  { const k = out.sd2sp2 = new Part('sd2sp2'), c = U['cover-serial-2'], o = c.outline, [px, pz] = [-47, 36.5], screws = [19.6, pz - 8.2, pz + 8.2], r = D.covers.groove.r - 0.35;
    const [plate, ...clip] = tabbed(ext('y', o, FLOOR, 2.5, { bevel: 0.2 }), c.tabs, FLOOR); let tray = plate; for (const z of screws) tray = cut(tray, hole(px, z, 1.7));
    const notch = span(px - 5.4, px + 5.4, 0, 9, 10, 21.9); k.add('printedSilver', tray, ...clip, cut(ext('y', shrink(o, 0.05), 2.4, 3.7, { holes: [shrink(o, 1.5)] }), notch));
    // the half-round end that fills the groove in the side of the case, with the card slot through it
    const end = [...arcPts(z0, FLOOR, r, 0, 180, 40)]; k.add('printedSilver', cut(ext('x', end, -74.6, -72.6, { bevel: 0.2 }), span(-80, -70, 4.2, 6.2, z0 - 6.2, z0 + 6.2, 0.3)), span(-72.4, -70, 0.3, 2, z0 - 7, z0 + 7, 0.6));
    // the tower: eight-sided, open right through, standing on two legs either side of the pins
    const eight = (a, b, q) => [[-a + q, -b], [a - q, -b], [a, -b + q * 1.3], [a, b - q * 1.3], [a - q, b], [-a + q, b], [-a, b - q * 1.3], [-a, -b + q * 1.3]].map(([x, z]) => [px + x, pz + z]), bore = rect(px - 3.8, px + 3.8, pz - 6.9, pz + 6.9, 0.4);
    k.add('printedSilver', ext('y', eight(5.7, 10.4, 3.2), 9, TOP, { holes: [bore], bevel: 0.25 }), ...[-1, 1].map(s => cut(ext('y', eight(5.7, 10.4, 3.2), 3.75, 9.05), span(px - 9, px + 9, 0, 12, s > 0 ? pz - 20 : pz - 6.1, s > 0 ? pz + 6.1 : pz + 20))));
    k.add('printedSilver', cut(span(px - 3.4, px + 3.4, 2.45, 8, 18.2, 22, 0.2), hole(px, screws[0], 0.75))); // the foot of the clip, which the first screw goes into
    for (const z of screws) k.add('screwDark', at(screwGeometry({ head: 1.65, headHeight: 0.8, thread: 0.8, length: 4.6 }), [px, 2.45, z], [PI, 0, 0]));
    const b = k.child(new Part('sd2sp2-board')), top = 3.65, inner = shrink(o, 1.7); let pcb = cut(ext('y', inner, 2.6, top), span(px - 5.6, px + 5.6, 0, 9, 10, 23.6), span(-80, -72.5, 0, 9, 0, 60)); for (const z of screws.slice(1)) pcb = cut(pcb, hole(px, z, 1.75)); b.add('pcbBlack', pcb);
    // microSD socket, with its mouth toward the slot
    b.add('steel', cut(span(-71.6, -57.4, top, top + 1.9, z0 - 7, z0 + 7, 0.2), span(-75, -58.4, top + 0.45, top + 1.6, z0 - 5.9, z0 + 5.9), ...[-3.6, 1.6].map(z => span(-66, -61.4, top + 1.2, top + 3, z0 + z, z0 + z + 0.35)), span(-61.4, -59, top + 1.2, top + 3, z0 + 3.4, z0 + 5.4)), ...[-1, 1].flatMap(s => [-70.4, -58.8].map(x => at(box(1.4, 0.4, 1.2), [x, top + 0.2, z0 + s * 7.5]))));
    for (let i = 0; i < 8; i++) b.add('gold', at(box(1.2, 0.2, 0.6), [-56.9, top + 0.12, z0 - 4.2 + i * 1.1]));
    { const q = new Part('q'); chip(q, 'chip', { x: -54.4, z: 31.4, y: top, w: 1.3, d: 2.1, h: 0.9, pins: 3, pitch: 0.65, sides: 'x', leg: 0.5, legW: 0.25 }); smd(q, -54.4, 22.3, top, 1.8, 1, 0.9); smd(q, -54.6, 27.6, top, 1.2, 0.7, 0.5, 'resistor', true); smd(q, -54.6, 25.2, top, 1.2, 0.7, 0.5, 'resistor', true); for (const [m, g] of q.mats) b.add(m, g); }
    // the small upright board that goes into the port, on bent pins
    b.add('pcbBlack', span(px - 0.6, px + 0.6, 8.4, 24, pz - 4.4, pz + 4.4)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = pz - 3.3 + i * 2.2; b.add('gold', at(box(0.05, 6.6, 1.5), [px + s * 0.61, 20.4, z])); b.add('tin', wire([[px + s * 3.6, top + 0.35, z], [px + s * 2.6, top + 0.4, z], [px + s * 1.4, top + 2.2, z], [px + s * 0.95, 8.6, z], [px + s * 0.95, 10.8, z]], 0.36, 20)); }
    b.print('silkWhite', text('SD2SP2v2.0 ACE', 1.9, { weight: 0.15 }), [-36.5, top + 0.03, 37], 'up', PI / 2).print('silkWhite', text('Laser Bear\nIndustries 2026', 1.2, { weight: 0.13 }), [-56.4, top + 0.03, 46], 'up', -PI / 2);
  }
  // a microSD card. The contacts face the board
  { const k = out.microsd = new Part('microsd', [-66.5, 4.7, z0]), x = -73.9, card = [[0, -5.5], [15, -5.5], [15, 4.1], [9.4, 4.1], [8.2, 5.5], [0, 5.5]].map(([a, b]) => [x + a, z0 + b]); k.add('plastic', ext('y', card, 4.3, 5, { bevel: 0.08 }), span(x + 0.02, x + 0.9, 4.95, 5.25, z0 - 5.2, z0 + 5.2, 0.1)); for (let i = 0; i < 8; i++) k.add('gold', at(box(2.6, 0.03, 0.75), [x + 13, 4.29, z0 - 4.5 + i * 1.08]));
    k.print('silkWhite', text('microSD', 1.7, { weight: 0.16 }), [x + 5.6, 5.02, z0], 'up', PI / 2); }

  // ---- ETH2SP1: a printed box that fills the whole bay, with a network socket at the case's right side ----
  { const k = out.eth2sp1 = new Part('eth2sp1'), c = U['cover-serial-1'], [px, pz] = [-19, 38.5], JZ = 38.2, wallT = 1.4;
    const body = [[-29.9, 18.9], [57.2, 18.9], [66.2, 28.2], [74.6, 28.2], [74.6, 48.3], [59.8, 48.3], [53.6, 54.5], [-29.9, 54.5]], tabX = c.tabs[0][0], bay = (g) => [span(tabX - 5.9 - g, tabX + 5.9 + g, 3.3, 30, 51.4 - g, 70), span(tabX - 5.9 - g, tabX + 5.9 + g, 3.3, 30, 5, 24.1 + g)];
    const [plate, ...clip] = tabbed(ext('y', c.outline, FLOOR, 3.6, { bevel: 0.3 }), c.tabs, FLOOR); k.add('printedSilver', plate, ...clip);
    // the walls step in around the two clips
    let walls = cut(ext('y', body, 3.5, 16.9), ...bay(0)); walls = cut(walls, cut(ext('y', shrink(body, wallT), 3.4, 20), ...bay(wallT))); walls = cut(walls, span(70, 80, 4, 17.6, JZ - 8.1, JZ + 8.1), ...[[-22, 1], [38, 1], [-22, -1], [40, -1]].map(([x, s]) => span(x - 2.2, x + 2.2, 12, 14.4, s > 0 ? 52 : 17, s > 0 ? 58 : 21)));
    for (const s of [-1, 1]) { const z = s > 0 ? 54.5 : 18.9, near = Math.min(z, z - s * 1.2), far = Math.max(z, z - s * 1.2); walls = cut(walls, span(12, 28, 5, 15.4, s > 0 ? z - 0.7 : z - 3, s > 0 ? z + 3 : z + 0.7)); k.add('printedSilver', ...[17.2, 21.8].map(x => span(x, x + 1.4, 4.6, 15.6, near + 0.05, far - 0.05, 0.3))); }
    k.add('printedSilver', walls, span(69.6, 72, 0.3, 2, JZ - 7, JZ + 7, 0.6)); // the ridge you pull it out by
    k.add('printedSilver', span(-12, -9.6, 3.55, 11, 35, 42), span(-26.5, -24.6, 3.55, 9, 34.4, 42.6), span(-13.4, -11.9, 3.55, 9, 34.4, 42.6)); // what holds the plug upright
    const lid = k.child(new Part('eth2sp1-lid')); let l = cut(ext('y', shrink(body, 0.05), 16.95, TOP, { bevel: 0.3 }), ...bay(0.05), span(px - 10, px + 10, 10, 30, pz - 4, pz + 4)); lid.add('printedSilver', l);
    // inside: the network socket, its board, and an orange cable to the plug
    const b = k.child(new Part('eth2sp1-board')), jack = [53.4, 74.4], y0 = 4.05, y1 = 16.9, open = [-5.9, 5.9]; let metal = cut(span(jack[0], jack[1], y0, y1, JZ - 8, JZ + 8, 0.3), span(jack[0] + 0.5, jack[1] + 3, y0 + 0.5, y1 - 0.5, JZ - 7.5, JZ + 7.5)); b.add('steel', metal);
    let guts = span(jack[0] + 0.55, jack[1] - 0.5, y0 + 0.55, y1 - 0.55, JZ - 7.45, JZ + 7.45); guts = cut(guts, span(60, 80, y0 + 3.6, y1 - 1.6, JZ + open[0], JZ + open[1]), span(60, 80, y0 + 1.2, y0 + 3.7, JZ - 3.2, JZ + 3.2), ...[-1, 1].map(s => span(73, 80, y0 + 0.9, y0 + 3.3, JZ + s * 5.6 - 1.7, JZ + s * 5.6 + 1.7))); b.add('plastic', guts);
    b.add('ledLink', span(73.05, 74, y0 + 1, y0 + 3.2, JZ + 4, JZ + 7.2, 0.1)); b.add('ledData', span(73.05, 74, y0 + 1, y0 + 3.2, JZ - 7.2, JZ - 4, 0.1)); for (let i = 0; i < 8; i++) b.add('gold', at(box(7, 0.22, 0.35), [65, y1 - 2.6, JZ - 3.57 + i * 1.02], [0, 0, -0.22]));
    b.print('chipInk', text('HCTL\nHC612601A-M\n899-A', 1.4, { weight: 0.14 }), [63, y1 + 0.02, JZ], 'up', PI / 2);
    const top = 7.2; b.add('pcb', span(29.6, 53.3, 6, top, JZ - 9.4, JZ + 9.4, 0.1)); { const q = new Part('q'); chip(q, 'chip', { x: 42, z: JZ, y: top, w: 7, d: 7, h: 1.2, pins: 12, pitch: 0.5, sides: 'xz', leg: 0.9, legW: 0.22, label: ['W5500'], size: 1.1 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) smd(q, 36 + i * 2.4, JZ + s * 6.4, top, 1.1, 0.6, 0.5, i % 2 ? 'resistor' : 'capBody', true); smd(q, 49.4, JZ + 3, top, 1.6, 0.9, 0.8); smd(q, 49.4, JZ - 3, top, 1.6, 0.9, 0.8); smd(q, 33.6, JZ - 6.6, top, 2.5, 2, 0.7, 'lid'); for (const [m, g] of q.mats) b.add(m, g); }
    b.add('white', span(30, 32.6, top, top + 1.9, JZ - 5.2, JZ + 5.2, 0.15)); b.add('plastic', span(29.4, 30.1, top + 0.7, top + 1.7, JZ - 4.9, JZ + 4.9, 0.1));
    const dz = pz - JZ; b.add('flex', band([[30.6, top + 0.6, JZ], [27, top + 0.9, JZ], [18, top + 1.6, JZ + dz * 0.4], [6, top + 1.4, JZ + dz * 0.8], [-4, top + 4.8, pz], [-9, top + 5.4, pz], [-12.6, top + 5.2, pz]], 5.6, 0.16, [0, 0, 1]), span(px - 5.8, px + 6.6, 9.4, 16, pz - 0.5, pz + 0.5), span(px - 5.8, px + 5.8, 15.9, 24, pz - 0.5, pz + 0.5)); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.add('gold', at(box(1.1, 6.6, 0.05), [px - 4.75 + i * 1.9, 20.4, pz + s * 0.52]));
    b.print('silkWhite', text('Laser Bear Industries', 0.9, { weight: 0.14 }), [18, top + 1.95, JZ + dz * 0.5], 'up');
  }
  // a network cable: clear plug, soft boot, and a lead that drops to the table
  { const JZ = 38.2, k = out['network-cable'] = new Part('network-cable', [74, 11.4, JZ]), y = 11.55; k.add('clear', cut(span(62.4, 83.5, y - 3.3, y + 3.3, JZ - 5.7, JZ + 5.7, 0.3), span(76, 90, y - 2.6, y + 2.6, JZ - 4.6, JZ + 4.6)), ext('z', [[63, y - 3.35], [64.6, y - 3.35], [79, y - 5.6], [79, y - 6.2], [71.5, y - 5.4], [63, y - 4]], JZ - 1.5, JZ + 1.5));
    for (let i = 0; i < 8; i++) k.add('gold', at(box(3.4, 0.5, 0.3), [65, y + 3.15, JZ - 3.57 + i * 1.02])); k.add('rubber', lathe([[0, 78], [2.4, 78], [2.4, 83.6], [5.2, 83.8], [5, 90], [3.6, 97], [3.3, 106], [0, 106]].map(([r, x]) => [r, x]), 'y', 28).applyMatrix4(turnX(y, JZ))); for (let i = 0; i < 4; i++) k.add('rubber', at(tube(4.6 - i * 0.3, 3, 1, 'x', 24), [92 + i * 3.2, y, JZ]));
    // the lead drops to the table, which is further down when the console stands on a Game Boy Player
    for (const low of [0, FEET]) { const l = k.child(new Part(low ? 'lead-low' : 'lead')), h = 3 + low; l.add('rubber', wire([[104, y, JZ], [112, y - 0.4, JZ + 1], [120, 7.6 + low * 0.45, JZ + 6], [124.4, 4 + low * 0.85, JZ + 16], [125.6, h, JZ + 32], [125, h, JZ + 70], [119, h, JZ + 118]], 2.7, 90), at(cyl(2.7, 0.6, 'y', 20), [119, h, JZ + 118.2], [PI / 2, 0, 0])); } }
  return Object.assign(out, buildGameBoyPlayer(D));
}
/** Lays a shape turned around y along x instead, at a height and depth. */
const turnX = (y, z) => new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationZ(-PI / 2));
