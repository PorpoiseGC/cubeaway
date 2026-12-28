// The lid of the LTT precision bit case, which comes off and turns into a tray for loose screws, and where each screw lies in it.
// Size and layout: the store page gives 98 x 155 x 37 mm for the whole case; the 13 compartments, hinge and corner magnets are scaled from the shop's photos, so expect about 1 mm of error (references/SOURCES.md).
import * as THREE from 'three'; import { Part, ext, rounded, span, cyl, at, cut, merge } from './kit.js';
const V = (...a) => new THREE.Vector3(...a), DEG = Math.PI / 180, FLOOR = 2, X = 77.5, Z = 47, H = 17, box = (x, z) => [[-x, -z], [x, -z], [x, z], [-x, z]];
/** Where the dividers are: across, then along. The wide compartment in the middle has none along it. */
const ACROSS = [-47.7, -17.2, 15.6, 45.4], ALONG = [-15.6, 14.6];
/** Which screws go where: the compartment as [x0, x1, z0, z1], columns, rows, and how far each one is turned from straight. */
const HOLDS = { wavebird: [-75, ACROSS[0], ALONG[1], 44, 2, 4, 3], waveguard: [ACROSS[3], 75, ALONG[1], 44, 2, 2, 8], receiver: [-75, ACROSS[0], -44, ALONG[0], 2, 1, 5], plughold: [ACROSS[3], 75, -44, ALONG[0], 2, 2, 12], guard: [ACROSS[2], ACROSS[3], -44, ALONG[0], 2, 2, 8], controller: [ACROSS[2], ACROSS[3], ALONG[1], 44, 3, 2, 5], player: [ACROSS[0], ACROSS[1], ALONG[1], 44, 4, 2, 2], case: [ACROSS[1], ACROSS[2], -44, 44, 2, 2, 7], drive: [ACROSS[0], ACROSS[1], ...ALONG, 5, 2, 1], hidden: [-75, ACROSS[0], ...ALONG, 2, 2, 16], slot: [ACROSS[2], ACROSS[3], ...ALONG, 2, 2, 24], heatsink: [ACROSS[3], 75, ...ALONG, 6, 1, 0.8] };
/** Where the tray stands on the table, in front of the console and clear of the front panel, and a good place to look at it from. */
export const TRAY = { at: [0, 0, 210], view: { eye: [70, 215, 440], at: [0, 6, 196] } };

export function buildTray() {
  const k = new Part('screw-tray'), out = rounded(box(X, Z), 13, 16), wall = (g) => rounded(box(X - g, Z - g), 13 - g, 16);
  k.add('caseLid', cut(ext('y', out, 0, H, { bevel: 1.4 }), ext('y', wall(2), FLOOR, H + 5)));
  k.add('caseLid', cut(ext('y', wall(1.4), H - 0.1, H + 0.7), ext('y', wall(2.4), H - 2, H + 3))); // the thin lip that meets the other half
  for (const x of ACROSS) k.add('caseLid', span(x - 0.5, x + 0.5, FLOOR - 0.1, FLOOR + 3.6, -Z + 1.9, Z - 1.9));
  for (const z of ALONG) k.add('caseLid', span(-X + 1.9, ACROSS[1] - 0.45, FLOOR - 0.1, FLOOR + 3.55, z - 0.5, z + 0.5), span(ACROSS[2] + 0.45, X - 1.9, FLOOR - 0.1, FLOOR + 3.55, z - 0.5, z + 0.5));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add('caseLid', at(cyl(4.6, H - FLOOR - 0.6, 'y', 32), [x * (X - 7), (H + FLOOR - 0.6) / 2, z * (Z - 7)])); k.add('steel', at(cyl(2.4, 0.4, 'y', 28), [x * (X - 7), H - 0.45, z * (Z - 7)])); }
  // half of the hinge: four knuckles with steel pins, open on one side so the lid slides off
  for (const x of [-45, -17, 11, 39]) { k.add('caseLid', at(cyl(2.9, 11, 'x', 24), [x, H - 2.6, -Z - 1.6]), span(x - 5.5, x + 5.5, H - 6, H - 0.2, -Z - 1.4, -Z + 0.6)); k.add('steel', at(cyl(1.1, 7, 'x', 16), [x + 8.6, H - 2.6, -Z - 1.6])); }
  return { 'screw-tray': k };
}

/** Puts something at a place in the world, whatever its parent is doing. */
export function putWorld(o, p, q) { const m = new THREE.Matrix4().compose(p, q, V(1, 1, 1)); o.parent.updateWorldMatrix(true, false); m.premultiply(o.parent.matrixWorld.clone().invert()); m.decompose(o.position, o.quaternion, V()); }

export function createTray(gc) {
  const spots = new Map(), base = V(...TRAY.at), kind = (id) => { const m = /^screw-([a-z]+)-(\d+)$/.exec(id); return m && HOLDS[m[1]] ? [HOLDS[m[1]], m[2] - 1] : null; };
  /** How a screw lies in its compartment: on its side, resting on its head and its tip. { p, q } in the world. */
  function spot(id, as = id) {
    if (spots.has(id)) return spots.get(id); const [[x0, x1, z0, z1, nx, nz, skew], i] = kind(as), pts = []; gc.parts.get(id).children.forEach(m => { const a = m.geometry.attributes.position; for (let j = 0; j < a.count; j++) pts.push(V().fromBufferAttribute(a, j)); }); const S = new THREE.Box3().setFromPoints(pts).getSize(V()), stand = new THREE.Quaternion(); if (S.x > S.y) stand.setFromAxisAngle(V(0, 0, 1), 90 * DEG); else if (S.z > S.y) stand.setFromAxisAngle(V(1, 0, 0), 90 * DEG); pts.forEach(p => p.applyQuaternion(stand)); // upright first
    const b = new THREE.Box3().setFromPoints(pts), mid = b.getCenter(V()), L = b.max.y - b.min.y, wide = (lo, hi) => Math.max(...pts.filter(p => p.y >= lo && p.y <= hi).map(p => Math.hypot(p.x - mid.x, p.z - mid.z))), up = wide(b.max.y - L * 0.05, b.max.y), low = wide(b.min.y, b.min.y + L * 0.05), head = up > low ? 1 : -1, lean = Math.atan(Math.abs(up - low) / L);
    const col = i % nx, row = Math.floor(i / nx), flip = (col + row) % 2 ? Math.PI : 0, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), flip + (((i * 7) % 5) / 2 - 1) * skew * DEG).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 90 * DEG - head * lean)), low2 = Math.min(...pts.map(p => p.clone().sub(mid).applyQuaternion(q).y));
    const p = V(x0 + 0.7 + (x1 - x0 - 1.4) * (col + 0.5) / nx, FLOOR + 0.03 - low2, z0 + (z1 - z0) * (row + 0.5) / nz).add(base).sub(mid.applyQuaternion(q)); const s = { p, q: q.multiply(stand) }; spots.set(id, s); return s;
  }
  return { holds: (id) => !!kind(id), spot, /** Shows the tray in its place on the table, or hides it. Call it again whenever the console has been moved or turned. */
    set(on) { const o = gc.parts.get('screw-tray'); o.visible = on; if (on) putWorld(o, base.clone(), new THREE.Quaternion()); } };
}
