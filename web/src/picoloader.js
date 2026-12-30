// The PicoLoader mod in its two open versions. The Laser Bear kit is in laserbear.js. Soldered: Raspberry Pi Pico, flex cable, diode, printed mount. Solderless: ready-made module, its own flex cable, mount and spacer.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Part, box, span, cyl, lathe, tube, ext, cut, merge, at, rect, circle, text, lines, fill, FACE, clean } from './kit.js';
import { screwGeometry } from './shell.js';
import { chip, smd } from './board.js';
import { behind, slack } from './flex.js';
import { buildLaserBear, plugInFlex, flexRoute } from './laserbear.js';

/** Printed part from its STL. `axes` says where the file's x, y and z point, as [[x,y,z], ...]. */
function printed({ v, i }, axes, p) { const g = new THREE.BufferGeometry(), P = new Float32Array(i.length * 3); i.forEach((q, n) => P.set(v.slice(q * 3, q * 3 + 3), n * 3)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.applyMatrix4(new THREE.Matrix4().makeBasis(...axes.map(a => new THREE.Vector3(...a))).setPosition(...p)); g.computeVertexNormals(); return toCreasedNormals(clean(g), 0.5); }

const SHELF = 35.45, RIGHT = FACE.right; // height of the shield's flange, and "faces right"
export const PICO_AT = [63.4, 67.35, 11.6], MODULE_AT = [63.45, 54.55, 10.4];

/** Raspberry Pi Pico, 51 x 21 mm, USB up, chip side toward +z. */
function pico(k) {
  const y = (i) => 24.13 - i * 2.54, notch = []; for (const s of [-1, 1]) for (let i = 0; i < 20; i++) notch.push(circle(s * 8.89, y(i), 0.5, 12));
  const edge = []; const side = (s) => { const o = []; for (let i = 0; i < 20; i++) { const c = y(i); o.push([s * 10.5, c + 0.5], [s * 10.15, c + 0.35], [s * 10, c], [s * 10.15, c - 0.35], [s * 10.5, c - 0.5]); } return o; }; edge.push([-10.5, 25.5], [10.5, 25.5], ...side(1), [10.5, -25.5], [-10.5, -25.5], ...side(-1).reverse());
  const mounts = [[-5.7, 23.5], [5.7, 23.5], [-5.7, -23.5], [5.7, -23.5]]; k.add('pico', ext('z', edge, -0.5, 0.5, { holes: [...notch, ...mounts.map(m => circle(...m, 1.05, 18))] }));
  for (const f of [0.52, -0.52]) { const face = f > 0 ? 'front' : 'back'; for (const s of [-1, 1]) for (let i = 0; i < 20; i++) k.print('pad', fill(rect(-1.3, 1.3, -0.8, 0.8, i % 5 === 2 ? 0.1 : 0.7), [circle(s * (f > 0 ? 1 : -1) * -0.0 + (f > 0 ? s : -s) * -0.6, 0, 0.5, 12).reverse()]), [s * 9.2, y(i), f], face); for (const m of mounts) k.print('pad', fill(circle(0, 0, 1.75, 24), [circle(0, 0, 1.05, 18).reverse()]), [...m, f], face); for (const x of [-2.54, 0, 2.54]) k.print('pad', fill(rect(-0.8, 0.8, -1.5, 1.5, 0.6)), [x, -23.9, f], face); }
  k.add('steel', cut(at(box(7.6, 5.7, 2.7, 0.5), [0, 24, 1.85]), at(box(6.7, 4, 1.8, 0.3), [0, 26.4, 1.85]))); k.add('plastic', at(box(4, 3, 0.6), [0, 24.6, 1.5]));
  k.add('white', at(box(3, 4, 1.6, 0.3), [-3.6, 14, 1.3])); k.add('steel', at(cyl(1.15, 0.8, 'z', 24), [-3.6, 14, 2.4])); k.add('chip', at(box(7, 7, 0.9, 0.1), [0, 0, 1]), at(box(2, 3, 0.7), [-3.9, 7, 0.9]), at(box(2.4, 2.4, 1), [2.8, 15.2, 1]), at(box(2, 2.6, 1.4), [6, 15.2, 1.2]), at(box(1.5, 2.5, 0.9), [6, 19.6, 0.95])); k.print('chipInk', text('RP2040', 1.1), [0, 0.4, 1.47], 'front'); k.add('steel', at(box(3.2, 2.5, 0.8, 0.2), [-2.4, -8.9, 0.9]));
  k.add('ledGreen', at(box(1.6, 0.8, 0.7, 0.1), [-5.9, 20.9, 0.85]));
  for (const [x, z, t] of [[2.8, 18, 0], [2.8, 12.2, 0], [4.4, 9.4, 1], [7, 9.6, 0], [6.6, 7.6, 0], [-5.8, 9, 0], [-1, 5.2, 1], [0.4, 5.2, 1], [1.8, 5.2, 1], [3.4, 5.2, 1], [5.6, 5, 1], [5.9, 0.6, 0], [4.8, -1.6, 1], [-4.6, -5.4, 1], [0.2, -5.4, 1], [0.2, -8.4, 1], [-1.2, -6.8, 0], [-3, 18.9, 1], [-5.6, 5.8, 1]]) { const q = new Part('q'); smd(q, 0, 0, 0, 1.1, 0.55, 0.5, 'capBody', !!t); for (const [m, g] of q.mats) k.add(m, g, [x, z, 0.5], [Math.PI / 2, 0, 0]); }
  k.print('silkWhite', text('Raspberry Pi Pico © 2020', 1.15, { gap: 0.18 }), [-6.7, -8.6, 0.54], 'front', Math.PI / 2).print('silkWhite', text('BOOTSEL', 1), [-6.4, 14, 0.54], 'front', Math.PI / 2).print('silkWhite', text('USB', 0.9), [0, 20.2, 0.54], 'front').print('silkWhite', text('DEBUG', 0.9), [0, -21.6, 0.54], 'front').print('silkWhite', text('LED', 0.7), [-5.9, 19.6, 0.54], 'front');
  const berry = []; for (const [x, z, r] of [[0, 0, 1.2], [-1.8, 0.7, 0.9], [1.8, 0.7, 0.9], [-1.3, -1.4, 1], [1.3, -1.4, 1], [0, -2.9, 0.9], [-0.9, 1.9, 0.9], [0.9, 1.9, 0.9]]) berry.push(...circle(x, z, r, 14).map((p, i, a) => [...p, ...a[(i + 1) % 14], 0.32])); k.print('silkWhite', lines(berry), [0, -15.4, 0.54], 'front'); k.print('silkWhite', fill([[-0.1, 0], [-2.4, 1.6], [-1.3, 0.1]]), [-0.1, -12.3, 0.54], 'front').print('silkWhite', fill([[0.1, 0], [1.3, 0.1], [2.4, 1.6]]), [0.1, -12.3, 0.54], 'front');
}
const solderPads = () => { const g = []; for (const s of [-1, 1]) for (let i = 0; i < 20; i++) g.push(at(lathe([[0, 0], [1.0, 0], [0.75, 0.25], [0.35, 0.7], [0, 0.75]], 'z', 12), [s * 10.5, 24.13 - i * 2.54, -0.5])); return merge(g); };

/** Every part, already where it belongs in the console. The cables are apart, in cables(). */
export function buildPicoLoader(D, P) {
  const parts = {}, [px, pz] = D.drivePort.at, S = D.screws;
  // ---- soldered version ----
  const turned = (id, make, where, pivot = where) => { const k = new Part('tmp'); make(k); const o = parts[id] = new Part(id, pivot); for (const [m, g] of k.mats) o.add(m, g, where, RIGHT); return o; };
  turned('pico', pico, PICO_AT); turned('pico-solder', k => k.add('solder', solderPads()), PICO_AT);
  parts.mount = new Part('mount', [62, SHELF, 11]); parts.mount.add('printed', printed(P.printed.mount, [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [41.5, SHELF, S.right[0] - 20.4]));
  turned('diode', k => { k.add('plastic', at(cyl(1.3, 4.4, 'y', 24), [0.83, -0.5, -2.2])); k.add('silkWhite', at(cyl(1.33, 0.8, 'y', 24), [0.83, 1.1, -2.2])); for (const s of [-1, 1]) { k.add('tin', at(cyl(0.32, 4.2, 'y', 10), [0.83, -0.5 + s * 4.2, -2])); k.add('solder', at(lathe([[1.1, 0], [0.8, 0.6], [0.3, 1], [0, 1.05]], 'z', 16), [0.83, -0.5 + s * 6.8, -0.75], [0, Math.PI, 0])); } }, PICO_AT);
  [[-5.7, 23.5], [5.7, -23.5]].forEach((q, i) => turned(`screw-pico-${i + 1}`, k => k.add('screwDark', at(screwGeometry({ head: 1.8, headHeight: 1.1, thread: 0.95, length: 3.6 }), [...q, 0.55], [Math.PI / 2, 0, 0])), PICO_AT));
  // ---- solderless version ----
  parts['mount-solderless'] = new Part('mount-solderless', [62, SHELF, 11]); parts['mount-solderless'].add('printed', printed(P.printed.mountSolderless, [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [59.8, SHELF, S.right[0] + 4.3]));
  turned('module', k => module(k, P.module), MODULE_AT);
  const bore = [2.9 - 13.23 + 2.1, 17.205 - 14.4]; parts.spacer = new Part('spacer', MODULE_AT); parts.spacer.add('printed', printed(P.printed.spacer, [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [MODULE_AT[0] + 0.7, MODULE_AT[1] + bore[1] - 3, MODULE_AT[2] - bore[0] + 3]));
  turned('screw-module', k => k.add('screw', at(screwGeometry({ head: 3, headHeight: 1.9, thread: 1.45, length: 9 }), [...bore, 5.7], [Math.PI / 2, 0, 0])), MODULE_AT);
  // ---- printed helpers ----
  parts['drive-plug'] = new Part('drive-plug', [px, 45, pz]); parts['drive-plug'].add('printed', printed(P.printed.drivePlug, [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [px - 13.75, 46, pz - 5]));
  parts['fold-key'] = new Part('fold-key', [130, 3, 40]); parts['fold-key'].add('printed', printed(P.printed.foldKey, [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [165, 0, -3]));
  Object.assign(parts, buildLaserBear(D)); return parts;
}
/** The three cables: [id, board, route] for createFlex(). */
export function cables(D, P) {
  const socket = D.drivePort.at, common = { floor: D.board.y + D.board.t + 1.5, socket, strip: 48.3, foot: 35.1, run: 38.05, leave: 54 };
  return [['flex', P.flexSolder, { ...common, swing: [34, 72], plane: PICO_AT[0] - 0.62, arrive: 33, path: behind(PICO_AT[0] - 0.62), end: [85.97, PICO_AT[2]] }], ['flex-solderless', P.flexSolderless, { ...common, foot: 36.4, run: 39.6, plane: MODULE_AT[0] + 1.3, arrive: 23, path: slack(MODULE_AT[0] + 1.3, 23), end: [P.flexSolderless.size[0], MODULE_AT[2] + 13.23 - 3.4] }], ['flex-laserbear', plugInFlex(P.flexSolderless), flexRoute(common)]];
}

/** The solderless board, from its KiCad file: outline, pads, tracks and part positions. */
function module(k, B) {
  const [w, h] = B.size, X = (p) => p[0] - w / 2, Y = (p) => h / 2 - p[1], f = 0.6;
  k.add('pcbBlack', ext('z', B.outline.map(p => [X(p), Y(p)]).reverse(), -f, f, { holes: B.cutouts.map(c => c.map(p => [X(p), Y(p)])) }));
  const seg = B.tracks.filter(t => !t[5]).map(t => [t[0] - w / 2, h / 2 - t[1], t[2] - w / 2, h / 2 - t[3], t[4]]); k.add('seam', at(lines(seg), [0, 0, f + 0.01]));
  k.add('pad', at(merge(B.pads.filter(p => p.side !== 'back' && p.at[0] > 0.3).map(p => { const t = Math.round(p.rot / 90) % 2, a = (t ? p.size[1] : p.size[0]) / 2, b = (t ? p.size[0] : p.size[1]) / 2, x = X(p.at), y = Y(p.at); return fill(rect(x - a, x + a, y - b, y + b)); })), [0, 0, f + 0.02]));
  for (const t of B.text.filter(t => !t.side)) k.print('silkWhite', text(t.s, t.size, { gap: 0.2, align: t.just.includes('left') ? 'left' : t.just.includes('right') ? 'right' : 'center' }), [X(t.at), Y(t.at), f + 0.03], 'front', t.rot * Math.PI / 180);
  const lay = (m, g, p) => k.add(m, g, [X(p.at), Y(p.at), f], [0, 0, p.rot * Math.PI / 180]), stand = [Math.PI / 2, 0, 0];
  for (const p of B.parts) {
    if (/^[RC]_0402/.test(p.name)) { const q = new Part('q'); smd(q, 0, 0, 0, 1, 0.5, 0.4, p.name[0] === 'R' ? 'resistor' : 'capBody'); for (const [m, g] of q.mats) lay(m, g.map(o => at(o, [0, 0, 0], stand)), p); }
    else if (p.name.startsWith('SOIC') || p.name.startsWith('SOT')) { const q = new Part('q'), big = p.name.startsWith('SOIC'); chip(q, 'chip', { x: 0, z: 0, y: 0, w: big ? 5.2 : 2.9, d: big ? 5.3 : 1.3, h: big ? 1.7 : 0.9, pins: big ? 4 : 2, pitch: big ? 1.27 : 1.9 }); for (const [m, g] of q.mats) lay(m, g.map(o => at(o, [0, 0, 0], [Math.PI / 2, big ? Math.PI / 2 : 0, 0])), p); }
    else if (p.name.startsWith('QFN')) { lay('chip', at(box(7, 7, 0.85, 0.05), [0, 0, 0.45]), p); k.print('chipInk', text('RP2040', 1), [X(p.at), Y(p.at), f + 0.9], 'front'); }
    else if (p.name.startsWith('USB_C')) { const c = [X(p.at), h / 2 - 3.1, f + 1.65]; k.add('steel', cut(at(box(9, 7.4, 3.2, 1.2, 4), c), at(box(8.3, 6.4, 2.5, 1, 4), [c[0], c[1] + 1.6, c[2]]))); k.add('plastic', at(box(6.7, 5, 0.7), [c[0], c[1] + 0.6, c[2]])); }
    else if (p.name.startsWith('CONN')) { const c = [X(p.at), Y(p.at)]; k.add('white', at(box(3.6, 14.6, 1, 0.1), [c[0] + 0.3, c[1], f + 0.5])); k.add('plastic', at(box(1.5, 13.4, 0.5, 0.1), [c[0] - 0.9, c[1], f + 1.1])); }
    else if (p.name.startsWith('Crystal')) lay('steel', at(box(3.2, 2.5, 0.8, 0.2), [0, 0, 0.4]), p); else if (p.name.startsWith('LED')) lay('ledGreen', at(box(2, 1.25, 0.8, 0.1), [0, 0, 0.4]), p); else if (p.name.startsWith('D_SOD')) lay('chip', at(box(1.8, 1.25, 1), [0, 0, 0.5]), p);
    else if (p.name.startsWith('TS-')) { lay('steelDull', at(box(5.1, 5.1, 1.5, 0.2), [0, 0, 0.8]), p); lay('gold', at(cyl(1.2, 0.9, 'z', 24), [0, 0, 1.9]), p); }
  }
}
