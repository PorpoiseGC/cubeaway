// Shapes on their way from the worker in maker.js to the page: plain arrays there, geometry again here.
import * as THREE from 'three';

/** Shapes as plain arrays. give: a list that receives the buffers, for shapes that are given away instead of copied. */
export function packed(shapes, give) {
  const pack = (p) => ({ id: p.id, pivot: p.pivot, rev: p.rev, kids: p.kids.map(pack), meshes: p.meshes.map(({ mat, g }) => {
    if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, a = Object.fromEntries(Object.entries(g.attributes).map(([k, v]) => [k, [v.array, v.itemSize]])), index = g.index?.array || null;
    if (give) { for (const [x] of Object.values(a)) give.push(x.buffer); if (index) give.push(index.buffer); } return { mat, a, index, ball: [...s.center.toArray(), s.radius] }; }) });
  return Object.fromEntries(Object.entries(shapes).map(([id, p]) => [id, pack(p)]));
}
function unpacked(shapes) {
  const open = (p) => ({ ...p, kids: p.kids.map(open), meshes: p.meshes.map(({ mat, a, index, ball: [x, y, z, r] }) => { const g = new THREE.BufferGeometry(); for (const k in a) g.setAttribute(k, new THREE.BufferAttribute(...a[k])); if (index) g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); return { mat, g }; }) });
  return Object.fromEntries(Object.entries(shapes).map(([id, p]) => [id, open(p)]));
}

/**
 * Builds all shapes in a worker. Resolves to `made` for createGameCube() as soon as the console itself is ready, or to null if there can be no worker: then createGameCube() does the work.
 * made.late is filled in later and onLate() is called. onTrees(trees) gives the search trees by mesh name, for addTrees().
 */
export const make = (data, { onLate, onTrees } = {}) => new Promise(done => {
  let made = null, w; const fail = (e) => { e?.preventDefault?.(); w?.terminate(); if (!made) done(null); else if (!made.late) { made.failed = true; onLate?.(); } };
  try { w = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' }); } catch { return done(null); }
  w.onerror = w.onmessageerror = fail; w.onmessage = ({ data: m }) => { if (m.early) done(made = { parts: unpacked(m.early.parts), mods: unpacked(m.early.mods), sheets: m.early.sheets }); if (m.late) { made.late = unpacked(m.late); onLate?.(); } if (m.trees) onTrees?.(m.trees); };
  w.postMessage(data);
});
/** Gives the meshes of a model the search trees from the worker. Call it again when more has been built. */
export function addTrees(root, trees) { root.traverse(o => { const t = o.isMesh && trees[o.name]; if (t && !o.geometry.boundsTree && t.points === o.geometry.attributes.position.count) { o.geometry.userData.tree = t; delete trees[o.name]; } }); }
