// The Game Boy Player (DOL-017): a slab the size of the console that screws on underneath and plugs into the Hi Speed Port, with a Game Boy Advance cartridge to go in it.
// Outside, screw posts and eject lever: measured from Wesk's 3D scans of both halves and the lever, lined up with the holes they fit on the console. The scans of the halves are 1.1% longer front to back than those holes allow, so depths are scaled to match. Circuit board: from flat scans of both sides. Expect more error inside, where the shields are judged by eye (references/SOURCES.md).
import { Part, box, span, cyl, tube, lathe, ext, cut, join, common, at, rect, rounded, circle, arcPts, fill, text, merge } from './kit.js';
import { chip, smd, can } from './board.js';
import { gamebit, shrink } from './shell.js';
import { words, ink, label, nintendo } from './letters.js';
const { PI } = Math;
/** Heights: the top of its deck, which touches the console, the underside, and the bottom of its feet. */
export const DECK = 1.5, UNDER = -24.6, FEET = -30;
/** Where the two attachment screws go up into the console. The holes are closed 5 mm up, so the screws end just below that. */
export const FIXINGS = [[-67.05, 49.2], [66.92, 3.6]];

/** Builds in short slices, like the controllers. */
export function* buildGameBoyPlayer(D) {
  const out = {}, U = D.covers, k = out.gbplayer = new Part('gbplayer'), plan = (g = 0) => rect(-75.1 + g, 75.1 - g, -77.2 + g, 76.3 - g, Math.max(0.4, 3 - g)), SEAM = -1.5, CX = 0.5, holes = [[-35, 60.9], [35, 60.9], [-54.5, 30.2], [-15, 1.5]], LINK = -8.6, [hx, hz] = [34.4, -52.6], well = (x, z, r, a, b) => at(cyl(r, b - a, 'y', 32), [x, (a + b) / 2, z]);

  // ---- lower shell ----
  const notch = (g = 0) => span(-43.5 - g, 44.4 + g, -40, -14 + g, 68.6 - g, 90); let b = cut(ext('y', plan(), UNDER, SEAM, { bevel: 0.9 }), notch()); b = cut(b, cut(ext('y', plan(2), UNDER + 2, 5), notch(2)));
  yield; b = join(b, merge([...FIXINGS.map(([x, z]) => common(well(x, z, 7.2, UNDER + 1, -2.4), ext('y', plan(1), -30, 5))), ...holes.map(([x, z]) => well(x, z, 3.4, UNDER + 1, -14.5))]));
  yield; b = cut(b, merge(FIXINGS.map(([x, z]) => well(x, z, 5.7, UNDER - 2, -18))), merge(FIXINGS.map(([x, z]) => well(x, z, 2.7, -19, 4))), merge(holes.map(([x, z]) => well(x, z, 1.1, -21, -10))));
  yield; b = cut(b, span(CX - 30, CX + 30, -21.4, -13.3, 60, 69), span(72, 80, -21.3, -5.4, 23.9, 51.1, 0.4), span(LINK - 5.2, LINK + 5.2, -10.6, 3, 73, 80), merge([-26.9, 26.9].map(x => span(x - 2.2, x + 2.2, -9.4, -3.3, 73, 80, 0.3)))); k.add('player', b);
  // feet: round and hollow at the back, and two upright half discs at the front
  for (const s of [-1, 1]) { k.add('player', at(lathe([[4.2, UNDER - 0.02], [4.2, FEET + 0.6], [4.5, FEET + 0.4], [6.3, FEET + 0.4], [6.8, FEET + 0.9], [6.9, UNDER - 0.02], [4.2, UNDER - 0.02]], 'y', 48), [s * 57.4, 0, -62.1])); k.add('rubber', at(cyl(4.15, 2.7, 'y', 36), [s * 57.4, UNDER - 1.35, -62.1]));
    k.add('player', ext('x', [...arcPts(-59.9, FEET + 11.6, 11.6, 236.5, 303.5, 18), [-53.5, UNDER - 0.02], [-66.3, UNDER - 0.02]].map(([a, b]) => [-a, b]).reverse(), s * 54 - 3.4, s * 54 + 3.4, { bevel: 0.4 })); }
  k.add('player', ...[-26.9, 26.9].map(x => cut(span(x - 2.7, x + 2.7, -9.9, -2.8, 69, 74.9), span(x - 2.2, x + 2.2, -9.4, -3.3, 70, 80)))); // the pockets behind the two accessory slots
  for (const x of [-30.2, 30.2]) k.add('player', span(CX + x - 0.6, CX + x + 0.6, UNDER + 1.9, -14.4, 57, 66.9)); // the walls that guide the cartridge in
  // lettering, where the scan has it
  const sign = (shapes, x, y) => k.print('playerInk', ink(shapes), [x, y, 76.32], 'front'); sign(label('GAME BOY', 3.4, { weight: 0.21, wide: 1.25, slant: 0.2, width: 19.9 }), -59.4, -5.7); sign(label('PLAYER', 1.5, { weight: 0.2, wide: 1.4, width: 20 }), -59.5, -8.5); sign(label('EXT.', 2.3, { width: 4.9 }), 0.7, -4.3); k.print('playerInk', words('EJECT', 2.5, { width: 7.9 }), [75.12, -3.95, 36.55], 'right').print('playerInk', fill([[0, 0], [3.3, 0], [3.3, 2.5]]), [75.12, -5.2, 44.7], 'right');
  k.print('label', fill(rect(-31, 31, -24, 24, 2)), [0, UNDER - 0.02, -27], 'down').print('ink', words('GAME BOY PLAYER', 3.2), [0, UNDER - 0.05, -44], 'down', PI).print('ink', words('MODEL NO. DOL-017', 2), [0, UNDER - 0.05, -36], 'down', PI);
  // the two attachment screws, turned with a coin. They stay in the Player when it comes off
  FIXINGS.forEach(([x, z], i) => { const s = k.child(new Part(`gbplayer-screw-${i + 1}`, [x, -20, z])), head = cut(lathe([[0, -22.2], [4.3, -22.2], [5, -21.6], [5, -18.2], [0, -18.2]], 'y', 36), span(-6, 6, -24, -20.6, -0.7, 0.7)); s.add('steel', at(merge([head, at(cyl(1.75, 23.7, 'y', 20), [0, -6.45, 0]), at(cyl(1.75, 0.9, 'y', 20, 1.1), [0, 5.85, 0]), ...Array.from({ length: 7 }, (_, n) => at(lathe([[1.7, -0.38], [2.25, 0], [1.7, 0.38]], 'y', 20), [0, 0.6 + n * 0.8, 0]))]), [x, 0, z])); });

  // eight small screws hold the lid down. They are reached through holes in the deck once the Player is off the console
  [...holes, ...D.posts].forEach(([x, z], i) => { const s = k.child(new Part(`screw-player-${i + 1}`, [x, -5.2, z])); for (const [mat, g] of Object.entries(gamebit({ size: 3.6, flange: 2.6, height: 2.1, thread: 1.4, length: 9, pitch: 1.1 }))) s.add(mat, at(g, [x, -5.2, z])); });

  yield; // ---- lid: the deck, and the raised part that fills the bay around the Hi Speed Port ----
  { const l = k.child(new Part('gbplayer-lid')), TOP = 22.9, raised = [[14.1, 0.2], [54.5, 0.2], [54.5, -5.6], [90, -5.6], [90, -22.3], [54.5, -22.3], [54.5, -69.2], [14.1, -69.2]], trim = span(-80, 75.1, -20, 40, -90, 90), hump = common(join(ext('y', rounded(raised, 1.7), DECK - 0.5, TOP, { bevel: 0.6 }), ext('y', rounded(raised, 1.7), DECK - 0.5, DECK + 0.5)), trim);
    let d = cut(ext('y', plan(), SEAM + 0.1, DECK, { bevel: 0.7 }), ext('y', plan(3), -6, -0.7)); d = join(d, hump); d = cut(d, common(ext('y', shrink(raised, 1.6), -6, TOP - 1.7), span(-80, 73.4, -20, 40, -90, 90)));
    yield; // rings that sit in the four deep holes of the console, open for the screws below them
    const ring = (x, z) => at(lathe([[3.7, DECK - 0.4], [5.5, DECK - 0.4], [5.5, 4.2], [5.1, 4.6], [3.9, 4.6], [3.7, 4.3], [3.7, DECK - 0.4]], 'y', 40), [x, 0, z]); l.add('player', ...D.posts.map(p => ring(...p)));
    d = cut(d, merge(D.posts.map(([x, z]) => well(x, z, 3.7, -4, 6))), merge([...FIXINGS.map(([x, z]) => well(x, z, 2.7, -4, 6)), ...holes.map(([x, z]) => well(x, z, 3.2, -4, 6))]));
    // room for the console's own feet, pads and pull tabs
    d = cut(d, merge([-50, 50].map(x => span(x - 4.3, x + 4.3, -1.2, 4, 64.4, 80))), ...[[-50.4, -29.7, -75.7, -71.8], [29.7, 50.4, -75.7, -71.8], [-72.6, -68.4, 17.4, 33.1], [68.4, 72.3, 26.8, 47.8]].map(r => ext('y', rect(...r, 0.8), Math.abs(r[0]) < 60 ? -1.05 : -0.25, 4)), span(LINK - 5.2, LINK + 5.2, -4, -1.1, 73, 80));
    yield; // four openings in the raised part, where springs from the shield inside touch the console's shield
    const gaps = [-53.85, -30.8], notch = (z, g) => [span(12, 16.7 + g, 9.6 - g, 24, z - 3.7 - g, z + 3.7 + g), span(52 - g, 56, 9.6 - g, 24, z - 3.7 - g, z + 3.7 + g)];
    // notches for the console's contact springs and the clips that hold them, each with a window in its back
    d = cut(d, merge(gaps.flatMap(z => notch(z, 0)))); l.add('player', ...gaps.flatMap(z => notch(z, 1.2).map((g, i) => cut(common(g, ext('y', shrink(raised, 0.05), 5, TOP - 0.05)), notch(z, 0)[i], span(12, 56, 10.8, 20.6, z - 2.3, z + 2.3)))));
    for (const z of gaps) l.add('steel', ...[-1, 1].map(s => ext('z', ((p) => s > 0 ? p : p.reverse())([[-1, 11], [0.8, 13], [1.2, 15.6], [0.8, 18.2], [-0.2, 19.8], [-0.5, 19.6], [0.4, 18], [0.8, 15.6], [0.4, 13.2], [-1, 11.6]].map(([x, y]) => [34.25 + s * (17.8 + x), y])), z - 1.3, z + 1.3)));
    yield; // the lip around the plug
    d = cut(d, span(21.9, 46.9, 10, 30, -58.6, -46.7)); l.add('player', cut(ext('y', rect(20.9, 47.8, -59.6, -45.7, 0.8), TOP - 0.1, 25.3, { bevel: 0.25 }), span(21.9, 46.9, 10, 30, -58.6, -46.7))); l.add('player', d);
    for (const [x, z] of holes) l.add('player', at(tube(4.4, 3.2, 5, 'y', 28), [x, -3.2, z])); for (const [x, z] of D.posts) l.add('player', at(tube(4.7, 3.7, 5, 'y', 28), [x, -3.2, z]));
    l.print('playerInk', ink(nintendo(29.8)), [0, DECK + 0.02, 61.15]); for (const [x, y, z] of [[24, TOP + 0.02, -8], [-20, DECK + 0.02, 14]]) l.print('playerInk', fill(circle(0, 0, 1.5, 24), [circle(0, 0, 1.1, 24)]), [x, y, z]); }

  yield; // ---- circuit board, L-shaped. The processor of a Game Boy Advance is on the underside, next to the cartridge socket ----
  const B = [-10.6, -9.2], [by, ty] = B, corners = [[14, -70.5], [59.6, -70.5], [59.6, 68], [24, 68], [24, 71], [-24, 71], [-24, 68], [-41.3, 68], [-41.3, 0], [14, 0]], curves = [1, 1, 1, 0, 1, 1, 0, 1, 11, 10], edge = rounded(corners, curves), inset = (g) => rounded(shrink(corners, g), curves), bites = [[...FIXINGS[1], 8.6], [35, 60.9, 5.2], [-35, 60.9, 5.2], [-15, 1.5, 5.2], [64.1, 62.75, 6], [64.1, -68.4, 6]];
  { const c = k.child(new Part('gbplayer-board')), nibble = (g, m = 0) => cut(g, merge(bites.map(([x, z, r]) => well(x, z, r + m, -16, -4)))), q = new Part('q');
    c.add('pcb', nibble(ext('y', edge, by, ty))); const border = (y0, y1) => nibble(cut(ext('y', edge, y0, y1), ext('y', inset(3.6), y0 - 1, y1 + 1))); c.add('gold', border(ty + 0.01, ty + 0.05), border(by - 0.05, by - 0.01));
    yield; // top: work memory, regulators, the link port, and the upright board that carries the plug
    chip(q, 'chip', { x: 15.3, z: 10.2, y: ty, w: 18.3, d: 12, h: 1, pins: 24, pitch: 0.5, sides: 'x', leg: 0.8, legW: 0.22, label: ['BSI', 'BS616LV2018TC'], size: 1.3 }); for (const [x, z] of [[51, -0.4], [51.4, 38.5]]) chip(q, 'chip', { x, z, y: ty, w: 3.9, d: 4.9, h: 1.5, pins: 4, pitch: 1.27, sides: 'x' }); for (let i = 0; i < 4; i++) chip(q, 'chip', { x: 33.6 + i * 3.5, z: -38.6, y: ty, w: 2.2, d: 3, h: 0.9, pins: 4, pitch: 0.65, sides: 'z', leg: 0.5, legW: 0.25 });
    for (const [x, z, t] of [[31, 8.6], [31, 11.4], [31.6, -32], [35, -31], [38.6, -30], [44, -30.6], [51, 8.6], [56.4, 21, 1], [56.4, 26, 1], [-26, 41, 1], [-23.6, 41, 1], [-21.2, 41, 1], [8, 44], [1.6, 52]]) smd(q, x, z, ty, 1.6, 0.8, 0.6, 'capBody', !!t);
    c.print('silkWhite', text('© 2003 Nintendo', 1.9, { weight: 0.14 }), [34, ty + 0.06, 47]).print('silkWhite', text('DOL-GBS-10', 2.2, { weight: 0.14 }), [34, ty + 0.06, 50.6]);
    const lk = [[-4.6, -9.1], [4.6, -9.1], [4.6, -4.4], [2.6, -2.2], [-2.6, -2.2], [-4.6, -4.4]].map(([x, y]) => [LINK + x, y]); c.add('steel', cut(ext('z', lk, 58, 75.4), ext('z', shrink(lk, 0.5), 60, 80))); c.add('plastic', span(LINK - 4.4, LINK + 4.4, -9.1, -2.4, 54.5, 57.9), span(LINK - 2.9, LINK + 2.9, -6.3, -5, 57.9, 73.6)); for (let i = 0; i < 3; i++) c.add('gold', at(box(0.7, 0.12, 9), [LINK - 1.8 + i * 1.8, -4.9, 67.6]), at(box(0.7, 0.12, 9), [LINK - 1.8 + i * 1.8, -6.4, 67.6]));
    c.add('pcb', span(hx - 13, hx + 13, ty + 0.1, 9.9, hz - 0.8, hz + 0.6)); c.add('plastic', span(hx - 13, hx + 13, ty + 0.05, -5.4, hz - 2.6, hz - 0.85), span(hx - 13, hx + 13, ty + 0.05, -5.4, hz + 0.65, hz + 2.4)); for (let i = 0; i < 18; i++) c.add('tin', at(box(0.35, 1.6, 0.3), [hx - 9.35 + i * 1.1, -4.6, hz + 0.75])); for (let i = 0; i < 4; i++) c.add('chip', at(box(2.6, 3.4, 1), [hx - 6 + i * 4, 1.6, hz + 1.1]));
    // the plug: a metal frame around a tongue with contacts down both sides
    c.add('plastic', cut(span(hx - 12.8, hx + 12.8, 9.95, 14.9, hz - 3.7, hz + 3.7), span(hx - 12, hx + 12, 11.2, 20, hz - 3, hz + 3)), span(hx - 10.2, hx + 10.2, 11.1, 18.4, hz - 0.62, hz + 0.62, 0.15)); c.add('steel', cut(span(hx - 12.8, hx + 12.8, 14.95, 20.1, hz - 3.7, hz + 3.7, 0.2), span(hx - 12.55, hx + 12.55, 10, 30, hz - 3.45, hz + 3.45))); for (let i = 0; i < 18; i++) for (const s of [-1, 1]) c.add('gold', at(box(0.6, 5.4, 0.06), [hx - 9.35 + i * 1.1, 15, hz + s * 0.64]));
    for (const [m, g] of q.mats) c.add(m, g);
    yield; // underside: built the right way up, then turned over
    const w = new Part('w'), turned = (x, z) => [x, -z]; { const [x, z] = turned(15.4, 15.8); chip(w, 'chip', { x, z, y: 0, w: 20, d: 14, h: 2.2, pins: 32, pitch: 0.5, sides: 'xz', leg: 1, legW: 0.2, label: ['CPU AGB A', '© 2000 Nintendo', 'JAPAN  ARM'], size: 1.7 }); } { const [x, z] = turned(37.8, -21.8); chip(w, 'chip', { x, z, y: 0, w: 14, d: 14, h: 1.5, pins: 25, pitch: 0.5, sides: 'xz', leg: 1, legW: 0.2, label: ['Nintendo', 'GBS-DOL'], size: 1.6 }); }
    for (const [x, z, r, t] of [[21.8, -33, 3.1, '220'], [47.4, 6.9, 3.1, '100'], [51, 24.2, 2.9, '33'], [43.6, 23.3, 2, ''], [43.6, 31.5, 2, ''], [43.8, 42.2, 2, '']]) can(w, ...turned(x, z), 0, r, r > 2.5 ? 6 : 5, t); w.add('plastic', at(cyl(2.9, 3.4, 'y', 28), [46, 1.8, -15.4])); w.add('lid', at(ext('y', rect(-2.1, 2.1, -5, 5, 2.1, 8), 0.1, 3.4, { bevel: 0.3 }), [22.3, 0, 21.8])); for (let i = 0; i < 15; i++) smd(w, 28.6 + i * 1.6, 41.4, 0, 1.6, 0.8, 0.5, 'resistor', true);
    for (const [m, l] of w.mats) c.add(m, ...l.map(g => at(g, [0, by - 0.02, 0], [PI, 0, 0])));
    yield; // the cartridge socket, open toward the front
    c.add('plastic', cut(join(span(CX - 31.4, CX + 31.4, -21.7, by - 0.05, 44, 56.4, 0.3), span(CX - 31.4, CX + 31.4, -16, by - 0.05, 34, 45)), span(CX - 29, CX + 29, -20.9, -13.5, 46.4, 70), span(CX - 26, CX + 26, -19.6, -15.2, 42, 50))); for (let i = 0; i < 32; i++) c.add('gold', at(box(0.6, 0.25, 6), [CX - 23.25 + i * 1.5, -15.5, 47.6])); }

  yield; // ---- shields ----
  { const s = k.child(new Part('gbplayer-shield')), y = -1.45, o = inset(0.5), pass = [merge(bites.map(([x, z, r]) => well(x, z, r + 0.3, -9.6, 2))), span(LINK - 5.4, LINK + 5.4, -9.6, 2, 54, 80), span(-30, 30, -9.6, -3.8, 66, 80), span(hx - 13.2, hx + 13.2, -3, 2, hz - 5.6, hz + 5.6)]; s.add('steelDull', cut(join(ext('y', o, y - 0.4, y), cut(ext('y', o, ty + 0.1, y - 0.1), ext('y', inset(0.9), -12, 4))), ...pass)); for (const [x, z] of [[-34, 14], [-34, 40], [8, 28], [28, 36], [52, 52], [52, 20], [27, -20], [52, -30]]) s.add('screw', at(cyl(2, 0.5, 'y', 20), [x, y + 0.27, z]));
    s.add('steelDull', cut(span(hx - 13.45, hx + 13.45, y - 0.3, 8, hz - 6.2, hz + 6.2), span(hx - 13.1, hx + 13.1, -4, 20, hz - 5.8, hz + 5.8))); // the small one around the plug
    const t = k.child(new Part('gbplayer-shield-lower')), yl = -18.2, p = inset(0.5), room = [span(-24.6, 24.6, -26, -8, 67, 80), merge(bites.map(([x, z, r]) => well(x, z, r + 0.3, -26, -8))), span(-36, 32, -26, -10.7, 33, 80), span(-46, 46.9, -26, -10.7, 66.4, 81)]; t.add('steelDull', cut(join(ext('y', p, yl, yl + 0.4), cut(ext('y', p, yl + 0.1, by - 0.1), ext('y', inset(0.9), -26, -4))), ...room)); }

  yield; // ---- eject lever: slide it toward the front and the bar behind the cartridge pushes it out ----
  { const e = k.child(new Part('gbplayer-eject', [72, -12.5, 36])); const [ex, ez] = holes[2], plate = [[0, 5.9], [49.2, 6.1], [49.2, 12.6], [50, 13.1], [60.4, 13.1], [61.2, 12.6], [61.2, 5.3], [66.5, 4.3], [73, 3.4], [81, 3.2], [95.4, 4.2], [103, 5.6], [110, 7.8], [120, 12.1], [125, 13.1], [127, 13.1], [127, -0.6], [118.6, -0.9], [110.6, -3.3], [103, -5], [95.4, -7.4], [81, -9.8], [66.5, -9.8], [48, -8.8], [30.4, -7.4], [0, -5.9]].map(([x, z]) => [ex + x, ez + z]); e.add('plastic', cut(join(ext('y', plate, -22.3, -20.7), at(cyl(5.9, 1.6, 'y', 40), [ex, -21.5, ez])), at(cyl(3.7, 6, 'y', 32), [ex, -21.5, ez])), at(tube(5.2, 3.7, 6, 'y', 40), [ex, -18, ez]), span(71.4, 74.7, -20.8, -6, 29.9, 43.3, 0.4), span(74.6, 75.6, -20.6, -6.2, 41.8, 43.2, 0.3)); e.add('spring', at(tube(1.2, 0.8, 9, 'z', 18), [57, -19.9, 27])); }

  yield; // ---- a Game Boy Advance cartridge. It goes in with its label facing down ----
  { const g = out['game-pak'] = new Part('game-pak', [CX, -17, 64]), y0 = -20.4, y1 = -14.1; g.add('gamepak', cut(span(CX - 28.4, CX + 28.4, y0, y1, 47, 73.5, 0.6), span(CX - 25.6, CX + 25.6, y0 + 1.6, y1 - 0.9, 40, 53)), ext('z', rounded([[CX - 30.5, -21.2], [CX + 30.5, -21.2], [CX + 30.5, -14.2], [CX - 30.5, -14.2]], 0.9), 73, 80.6, { bevel: 0.5 }));
    const arc = Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return [CX + 21 * u, -21.1 - 1.9 * (0.5 + 0.5 * Math.cos(PI * u))]; }); g.add('gamepak', ext('z', [...arc.reverse()], 73.2, 79.8, { bevel: 0.3 })); g.add('pcb', span(CX - 25.2, CX + 25.2, -17.6, -16.6, 47.4, 60)); for (let i = 0; i < 32; i++) g.add('gold', at(box(1, 0.05, 4.6), [CX - 23.25 + i * 1.5, -16.57, 50]));
    g.print('sticker', fill(rect(-21, 21, -8.6, 8.6, 1.4)), [CX, y0 - 0.02, 62.6], 'down').print('wireBlueFlat', fill(rect(-21, 21, 4.4, 8.6, 1.2)), [CX, y0 - 0.04, 62.6], 'down', PI).print('inkDark', words('GAME PAK', 4.2), [CX, y0 - 0.05, 63.6], 'down', PI).print('ink', words('GAME BOY ADVANCE', 2.5, { wide: 1.2, weight: 0.19 }), [CX, -17.4, 80.63], 'front'); }
  return out;
}
