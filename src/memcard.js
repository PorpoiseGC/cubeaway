// Memory cards, in the two slots at the front. The outline is scaled from a photo of the front (references/SOURCES.md) so that it fits the measured slot, and the thickness is judged by eye.
import { Part, ext, span, cut, rect, text, fill, at, box } from './kit.js';
/** Which way in, and which door it pushes open. */
export const CARDS = { 'memory-card-a': 'door-slot-a', 'memory-card-b': 'door-slot-b' };
export function buildCards(D) {
  const out = {}; D.slots.x.forEach((x, i) => {
    const id = i ? 'memory-card-b' : 'memory-card-a', m = i ? 'cardB' : 'cardA', k = out[id] = new Part(id, [x, 31.2, 90]), W = 18.2, z0 = 53.6, z1 = 95, y0 = 27.9, y1 = 34.7, side = [];
    // grip waves along both sides near the outer end
    for (let j = 0; j <= 18; j++) side.push([W - 0.35 + 0.35 * Math.cos(j / 18 * 8 * Math.PI), 80.4 + j / 18 * 11.4]); const o = [[W, z0], ...side, [W, z1 - 1.6], [W - 1.6, z1]], pts = [...o.map(([a, b]) => [x + a, b]), ...o.toReversed().map(([a, b]) => [x - a, b])];
    let s = ext('y', pts, y0, y1, { bevel: 0.45 }); s = cut(s, span(x - W - 1, x + W + 1, y0 - 2, y1 - 0.85, z0 - 3, 64.6), ext('y', rect(x - W + 2.1, x + W - 2.1, z0 + 4.8, 85.6, 1.6), y1 - 0.35, y1 + 2)); k.add(m, s);
    // the underside is stepped at the inner end, where the contacts are, so that it clears the edge of the motherboard
    for (let j = 0; j < 12; j++) k.add('gold', at(box(1.5, 0.05, 8), [x + (j - 5.5) * 2.6, y1 - 0.86, 59.4]));
    k.print('emboss', fill([[x - 1.1, 0], [x + 1.1, 0], [x, 1.9]].map(([a, b]) => [a - x, b])), [x, y1 + 0.03, 57], 'up'); k.print('embossDark', text('NINTENDO', 1.7, { gap: 0.75, weight: 0.17 }), [x, y1 + 0.03, 87.9], 'up').print('embossDark', text('GAMECUBE', 2.4, { gap: 0.24, weight: 0.27 }), [x, y1 + 0.03, 91.2], 'up');
  }); return out;
}
