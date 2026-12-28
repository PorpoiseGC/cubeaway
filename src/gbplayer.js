// The Game Boy Player (DOL-017): a slab the size of the console that screws on underneath and plugs into the Hi Speed Port, with a Game Boy Advance cartridge to go in it.
// Outside: scaled from Nintendo's booklet and photos with the console's 150 mm width as the ruler. Its posts, screws and edge slots were then lined up with the holes and feet they fit on the console. Circuit board: from flat scans of both sides. Expect about 1.5 mm of error outside and more inside, where the shields and the eject bar are judged by eye (references/SOURCES.md).
import { Part, box, span, cyl, tube, lathe, ext, cut, join, common, at, rect, rounded, circle, fill, text, merge } from './kit.js';
import { chip, smd, can } from './board.js';
import { screwGeometry, shrink } from './shell.js';
const { PI } = Math;
/** Heights: the top of its deck, which touches the console, the underside, and the bottom of its feet. */
export const DECK = 1.5, UNDER = -24.5, FEET = -29;
/** Where the two attachment screws go up into the console. */
export const FIXINGS = [[-66, 50], [66, 5.5]];

/** Builds in short slices, like the controllers. */
export function* buildGameBoyPlayer(D) {
  const out = {}, U = D.covers, k = out.gbplayer = new Part('gbplayer'), plan = (g = 0) => rect(-75 + g, 75 - g, -75.4 + g, 76 - g, Math.max(0.4, 3 - g)), SEAM = -1.5, CX = -2, holes = [[-37, 61], [36, 61], [-56.6, 30], [-16, -0.4]], LINK = -8.2, [hx, hz] = [36, -51.8], well = (x, z, r, a, b) => at(cyl(r, b - a, 'y', 32), [x, (a + b) / 2, z]);

  // ---- lower shell ----
  const notch = (g = 0) => span(-43 - g, 40.5 + g, -40, -13.2 + g, 68 - g, 90); let b = cut(ext('y', plan(), UNDER, SEAM, { bevel: 0.9 }), notch()); b = cut(b, cut(ext('y', plan(2), UNDER + 2, 5), notch(2)));
  yield; b = join(b, merge([...FIXINGS.map(([x, z]) => common(well(x, z, 7.2, UNDER + 1, -2.4), ext('y', plan(1), -30, 5))), ...holes.map(([x, z]) => well(x, z, 3.4, UNDER + 1, -14.5))]));
  yield; b = cut(b, merge(FIXINGS.map(([x, z]) => well(x, z, 5.7, UNDER - 2, -18))), merge(FIXINGS.map(([x, z]) => well(x, z, 2.7, -19, 4))), merge(holes.map(([x, z]) => well(x, z, 1.1, -21, -10))));
  yield; b = cut(b, span(CX - 30, CX + 30, -21.4, -13.3, 60, 69), span(72, 80, -20, -5, 26, 50, 0.4), span(LINK - 5.2, LINK + 5.2, -10.6, 3, 73, 80), merge([-26.6, 26.6].map(x => span(x - 1.9, x + 1.9, -9.8, -4.6, 73, 80, 0.3)))); k.add('player', b);
  for (const [x, z] of [[-58.5, -61], [58.5, -61], [-58.5, 57], [58.5, 57]]) k.add('rubber', at(lathe([[0, FEET], [4.4, FEET], [4.9, FEET + 0.7], [5.1, UNDER - 0.02], [0, UNDER - 0.02]], 'y', 32), [x, 0, z]));
  k.add('player', ...[-26.6, 26.6].map(x => cut(span(x - 2.8, x + 2.8, -9, -4, 69, 73.9), span(x - 1.9, x + 1.9, -9.8, -4.6, 70, 80)))); // the pockets behind the two accessory slots
  for (const x of [-34.6, 30.6]) k.add('player', span(x - 0.8, x + 0.8, UNDER + 1.9, -14, 44, 65.9)); // the walls that guide the cartridge in
  // lettering. The booklet's name for the socket is EXT.
  k.print('embossDark', text('GAME BOY', 3, { weight: 0.2, gap: 0.12, slant: 0.15, align: 'left' }), [-71.6, -6.2, 76.02], 'front').print('embossDark', text('PLAYER', 1.8, { weight: 0.18, gap: 0.95, align: 'left' }), [-71.6, -9.6, 76.02], 'front').print('embossDark', text('EXT.', 2.1, { weight: 0.18 }), [2, -7.4, 76.02], 'front').print('embossDark', text('EJECT', 2.1, { weight: 0.18 }), [75.02, -3.4, 37], 'right').print('embossDark', fill([[0, 0], [2.4, 0], [2.4, 1.5]]), [75.02, -4.2, 47.4], 'right');
  k.print('label', fill(rect(-31, 31, -24, 24, 2)), [0, UNDER - 0.02, -27], 'down').print('ink', text('GAME BOY PLAYER', 3.2, { weight: 0.15 }), [0, UNDER - 0.05, -44], 'down', PI).print('ink', text('MODEL NO. DOL-017', 2, { weight: 0.14 }), [0, UNDER - 0.05, -36], 'down', PI);
  // the two attachment screws, turned with a coin. They stay in the Player when it comes off
  FIXINGS.forEach(([x, z], i) => { const s = k.child(new Part(`gbplayer-screw-${i + 1}`, [x, -20, z])), head = cut(lathe([[0, -22.2], [4.3, -22.2], [5, -21.6], [5, -18.2], [0, -18.2]], 'y', 36), span(-6, 6, -24, -20.6, -0.7, 0.7)); s.add('steel', at(merge([head, at(cyl(1.75, 25.6, 'y', 20), [0, -5.5, 0]), at(cyl(1.75, 0.9, 'y', 20, 1.1), [0, 7.7, 0]), ...Array.from({ length: 9 }, (_, n) => at(lathe([[1.7, -0.38], [2.25, 0], [1.7, 0.38]], 'y', 20), [0, 0.6 + n * 0.8, 0]))]), [x, 0, z])); });

  // eight small screws hold the lid down. They are reached through holes in the deck once the Player is off the console
  [...holes, ...D.posts].forEach(([x, z], i) => k.child(new Part(`screw-player-${i + 1}`, [x, -5.2, z])).add('screwDark', at(screwGeometry({ head: 2.9, headHeight: 2, thread: 1.4, length: 9, kind: 'gamebit' }), [x, -5.2, z])));

  yield; // ---- lid: the deck, and the raised part that fills the bay around the Hi Speed Port ----
  { const l = k.child(new Part('gbplayer-lid')), o = U.bays['hi-speed'].outline, inside = shrink(o, 3.5), trim = span(-80, 74.6, -20, 40, -90, 90), hump = common(join(ext('y', shrink(o, 0.7), DECK - 0.5, 3.4), cut(ext('y', inside, DECK - 0.6, 18.2, { bevel: 0.5 }), span(-2, 80, 3.3, 20, -80, -65), span(53.9, 80, 3.3, 20, -40, -18))), trim);
    let d = cut(ext('y', plan(), SEAM + 0.1, DECK, { bevel: 0.7 }), ext('y', plan(3), -6, -0.7)); d = join(d, hump); d = cut(d, common(ext('y', shrink(o, 5.1), -6, 16.6), span(-80, 73, -20, 40, -90, 90)));
    yield; // rings that sit in the four deep holes of the console, open for the screws below them
    const ring = (x, z) => at(lathe([[3.7, DECK - 0.4], [5.5, DECK - 0.4], [5.5, 4.2], [5.1, 4.6], [3.9, 4.6], [3.7, 4.3], [3.7, DECK - 0.4]], 'y', 40), [x, 0, z]); l.add('player', ...D.posts.map(p => ring(...p)));
    d = cut(d, merge(D.posts.map(([x, z]) => well(x, z, 3.7, -4, 6))), merge([...FIXINGS.map(([x, z]) => well(x, z, 2.7, -4, 6)), ...holes.map(([x, z]) => well(x, z, 3.2, -4, 6))]));
    // room for the console's own feet, pads and pull tabs
    d = cut(d, merge([-50, 50].map(x => span(x - 4.1, x + 4.1, -0.1, 4, 64.6, 80))), span(-52.6, -31.4, -0.1, 4, -72.2, -68.6, 0.4), span(26.9, 48.1, -0.1, 4, -72.2, -68.6, 0.4), span(-73.4, -69.2, -0.1, 4, 17.4, 33.6, 0.4), span(68.8, 73.4, -0.1, 4, 30, 46.4, 0.4), span(LINK - 5.2, LINK + 5.2, -4, -1.1, 73, 80));
    yield; // four openings in the raised part, where springs from the shield inside touch the console's shield
    const gaps = [-51, -31]; d = cut(d, merge(gaps.flatMap(z => [span(12, 17, 8.4, 20, z - 3.9, z + 3.9), span(49.9, 56, 8.4, 20, z - 2.6, z + 2.6)]))); for (const z of gaps) l.add('player', span(17.1, 18.3, 8.4, 17.6, z - 3.9, z + 3.9), span(49.02, 49.85, 8.4, 17.6, z - 2.6, z + 2.6));
    for (const z of gaps) l.add('steel', ext('z', [[49.9, 9], [51.2, 11], [51.6, 13.6], [51.2, 16.2], [50.2, 17.8], [49.9, 17.6], [50.8, 16], [51.2, 13.6], [50.8, 11.2], [49.9, 9.6]], z - 1.3, z + 1.3));
    yield; // the lip around the plug
    d = cut(d, span(hx - 12.9, hx + 12.9, 10, 30, hz - 3.8, hz + 3.8)); l.add('player', cut(ext('y', rect(hx - 14, hx + 14, hz - 4.8, hz + 4.8, 0.8), 18.1, 19.9, { bevel: 0.25 }), span(hx - 12.9, hx + 12.9, 10, 30, hz - 3.8, hz + 3.8))); l.add('player', d);
    for (const [x, z] of holes) l.add('player', at(tube(4.4, 3.2, 5, 'y', 28), [x, -3.2, z])); for (const [x, z] of D.posts) l.add('player', at(tube(4.7, 3.7, 5, 'y', 28), [x, -3.2, z]));
    l.print('embossDark', fill(rect(-15, 15, -3.2, 3.2, 3.2, 10), [rect(-14.3, 14.3, -2.5, 2.5, 2.5, 10)]), [2, DECK + 0.02, 61]).print('embossDark', text('Nintendo', 3.2, { weight: 0.2, gap: 0.2 }), [2, DECK + 0.02, 61]); for (const [x, y, z] of [[24, 18.22, -8], [-20, DECK + 0.02, 14]]) l.print('embossDark', fill(circle(0, 0, 1.5, 24), [circle(0, 0, 1.1, 24)]), [x, y, z]); }

  yield; // ---- circuit board, L-shaped. The processor of a Game Boy Advance is on the underside, next to the cartridge socket ----
  const B = [-10.6, -9.2], [by, ty] = B, corners = [[14, -70.5], [59.6, -70.5], [59.6, 68], [24, 68], [24, 71], [-24, 71], [-24, 68], [-41.3, 68], [-41.3, 0], [14, 0]], curves = [1, 1, 1, 0, 1, 1, 0, 1, 11, 10], edge = rounded(corners, curves), inset = (g) => rounded(shrink(corners, g), curves), bites = [[66, 5.5, 8], [36, 61, 5.2], [-37, 61, 5.2], [-16, -0.4, 5.2], [63, 63, 5.4], [63, -65, 5.4]];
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
    c.add('plastic', cut(span(CX - 31.4, CX + 31.4, -21.7, by - 0.05, 34, 56.4, 0.3), span(CX - 29, CX + 29, -20.9, -13.5, 46.4, 70), span(CX - 26, CX + 26, -19.6, -15.2, 42, 50))); for (let i = 0; i < 32; i++) c.add('gold', at(box(0.6, 0.25, 6), [CX - 23.25 + i * 1.5, -15.5, 47.6])); }

  yield; // ---- shields ----
  { const s = k.child(new Part('gbplayer-shield')), y = -1.45, o = inset(0.5), pass = [merge(bites.map(([x, z, r]) => well(x, z, r + 0.3, -9.6, 2))), span(LINK - 5.4, LINK + 5.4, -9.6, 2, 54, 80), span(-30, 30, -9.6, -3.8, 66, 80), span(hx - 13.2, hx + 13.2, -3, 2, hz - 5.6, hz + 5.6)]; s.add('steelDull', cut(join(ext('y', o, y - 0.4, y), cut(ext('y', o, ty + 0.1, y - 0.1), ext('y', inset(0.9), -12, 4))), ...pass)); for (const [x, z] of [[-34, 14], [-34, 40], [8, 28], [28, 36], [52, 52], [52, 20], [27, -20], [52, -30]]) s.add('screw', at(cyl(2, 0.5, 'y', 20), [x, y + 0.27, z]));
    s.add('steelDull', cut(span(hx - 13.45, hx + 13.45, y - 0.3, 8, hz - 6.2, hz + 6.2), span(hx - 13.1, hx + 13.1, -4, 20, hz - 5.8, hz + 5.8))); // the small one around the plug
    const t = k.child(new Part('gbplayer-shield-lower')), yl = -18.2, p = inset(0.5), room = [span(-24.6, 24.6, -26, -8, 67, 80), merge(bites.map(([x, z, r]) => well(x, z, r + 0.3, -26, -8))), span(-36, 32, -26, -10.7, 33, 80), span(-45.4, 42.9, -26, -10.7, 64.9, 81)]; t.add('steelDull', cut(join(ext('y', p, yl, yl + 0.4), cut(ext('y', p, yl + 0.1, by - 0.1), ext('y', inset(0.9), -26, -4))), ...room)); }

  yield; // ---- eject lever: slide it toward the front and the bar behind the cartridge pushes it out ----
  { const e = k.child(new Part('gbplayer-eject', [70, -12.5, 32])); e.add('plastic', span(66.4, 73.6, -19.4, -5.6, 26.6, 37.6, 0.5), span(73, 74.6, -18.8, -6.2, 35.8, 37.2, 0.3), span(31.8, 66.6, -21.9, -19.2, 29.4, 31.8, 0.3), span(-36.4, 32.4, -21.9, -19.2, 29.4, 31.8, 0.3)); e.add('spring', at(tube(1.2, 0.8, 9, 'z', 18), [62, -17.6, 27])); }

  yield; // ---- a Game Boy Advance cartridge. It goes in with its label facing down ----
  { const g = out['game-pak'] = new Part('game-pak', [CX, -17, 64]), y0 = -20.4, y1 = -14.1; g.add('gamepak', cut(span(CX - 28.4, CX + 28.4, y0, y1, 47, 73.5, 0.6), span(CX - 25.6, CX + 25.6, y0 + 1.6, y1 - 0.9, 40, 53)), ext('z', rounded([[CX - 30.5, -21.2], [CX + 30.5, -21.2], [CX + 30.5, -13.7], [CX - 30.5, -13.7]], 0.9), 73, 80.6, { bevel: 0.5 }));
    const arc = Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return [CX + 21 * u, -21.1 - 1.9 * (0.5 + 0.5 * Math.cos(PI * u))]; }); g.add('gamepak', ext('z', [...arc.reverse()], 73.2, 79.8, { bevel: 0.3 })); g.add('pcb', span(CX - 25.2, CX + 25.2, -17.6, -16.6, 47.4, 60)); for (let i = 0; i < 32; i++) g.add('gold', at(box(1, 0.05, 4.6), [CX - 23.25 + i * 1.5, -16.57, 50]));
    g.print('sticker', fill(rect(-21, 21, -8.6, 8.6, 1.4)), [CX, y0 - 0.02, 62.6], 'down').print('wireBlueFlat', fill(rect(-21, 21, 4.4, 8.6, 1.2)), [CX, y0 - 0.04, 62.6], 'down', PI).print('inkDark', text('GAME PAK', 4.2, { weight: 0.17 }), [CX, y0 - 0.05, 63.6], 'down', PI).print('embossDark', text('GAME BOY ADVANCE', 2.3, { weight: 0.18, gap: 0.24 }), [CX, -17.4, 80.63], 'front'); }
  return out;
}
