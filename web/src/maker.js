// A worker that builds the shapes of all parts, so the page never has to wait for them and stays smooth. making.js starts it with { console, picoloader }.
// It answers three times: { early: { parts, mods, sheets } } is enough to show the console, { trees } finds what is under the mouse, and { late, trees } holds the parts nobody needs at first.
// Nothing here may touch the page. A worker cannot use the import map, so serve.mjs and tools/build-site.mjs write out the full path of every import.
import { MeshBVH } from 'three-mesh-bvh'; import { everyday, seldom, shapes } from './index.js'; import { buildPicoLoader, cables } from './picoloader.js'; import { cutSheet } from './flex.js'; import { packed } from './making.js';

/** Search trees by the name of the mesh, the same as view.js makes when there is no worker. */
function trees(parts) {
  const out = {}, give = []; (function walk(list) { for (const p of list) { for (const { mat, g } of p.meshes) { if (!g.attributes.position?.count) continue; const t = MeshBVH.serialize(new MeshBVH(g, { indirect: true }), { cloneBuffers: false }); t.index = null; t.points = g.attributes.position.count; out[`${p.id}:${mat}`] = t; give.push(...t.roots, t.indirectBuffer.buffer); } walk(p.kids); } })(Object.values(parts)); return [out, give];
}
onmessage = ({ data: { console: D, picoloader: P } }) => {
  const parts = shapes(everyday(D)), mods = P ? shapes(buildPicoLoader(D, P)) : {}, sheets = P ? Object.fromEntries(cables(D, P).map(([id, board, route]) => [id, cutSheet(board, route)])) : {};
  postMessage({ early: { parts: packed(parts), mods: packed(mods), sheets } }); // copied, not given away: the trees still need the points
  { const [t, give] = trees({ ...parts, ...mods }); postMessage({ trees: t }, give); }
  const slices = seldom(D); let s; do s = slices.next(); while (!s.done);
  const late = shapes(s.value), [t, give] = trees(late); postMessage({ late: packed(late, give), trees: t }, [...new Set(give)]); close();
};
