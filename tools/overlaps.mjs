// Finds parts that cut through each other. As a command: node tools/overlaps.mjs [mod] [revision]. check.mjs uses it too.
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh';
/** Pairs that are meant to meet: threads in their holes, plugs in sockets, and soft things that are pressed together. */
export const MEANT = [[/^screw-/, /./], [/^flex/, /^(port-drive|drive-board|board-laserbear|module|pico|pico-solder|mount|mount-.*|drive-plug|fold-key|screw-.*|diode)$/], [/^front-ribbon$/, /^(port-front-ribbon|front-board)$/], [/^power-lead$/, /^(fan-assembly|regulator)$/], [/^pico-solder$/, /^(pico|mount)$/], [/^eth2sp1-board$/, /^network-cable$/], [/^pliers$/, /^shield-tab$/], [/^lid-damper$/, /^(disc-lid|shell-top)$/], [/^module$/, /^(mount-solderless|spacer)$/], [/^diode$/, /^(pico|mount)$/]];
// a screw may only touch what it is screwed into or passes through snugly, which is checked by eye; heads are kept clear by the sizes in shields.js
const meant = (a, b) => MEANT.some(([p, q]) => (p.test(a) && q.test(b)) || (p.test(b) && q.test(a)));
const g_ = (m) => m.name.startsWith('flex'), cache = new WeakMap(); const tree = (g) => { const v = g.attributes.position.version; let [t, was] = cache.get(g) || []; if (!t || was !== v) { const q = g.index ? g : (() => { const c = g.clone(); c.setIndex([...Array(c.attributes.position.count).keys()]); return c; })(); t = new MeshBVH(q, { indirect: true }); cache.set(g, [t, v]); } return t; };
/** Every pair of visible parts whose surfaces cross. only: a test for the ids to look at, for speed. min: ignore crossings smaller than this many mm. */
export function overlaps(gc, { only, min = 0.05, all = false } = {}) {
  gc.root.updateMatrixWorld(true); const items = [], pairs = new Map(), e = new THREE.Line3(), size = new THREE.Vector3(), warn = console.warn; console.warn = () => {};
  for (const [id, o] of gc.parts) { let seen = true, v = o; for (; v && v !== gc.root; v = v.parent) if (!v.visible) seen = false; if (!v || !seen) continue; const walk = (n) => { for (const m of n.children) { if (m.isMesh) { if (!m.material.userData.flat && m.geometry.attributes.position?.count) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); if (g_(m)) m.geometry.computeBoundingBox(); items.push({ id, m, b: m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld) }); } } else if (!m.userData.part) walk(m); } }; walk(o); }
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.id === b.id || (only && !only(a.id) && !only(b.id)) || (!all && meant(a.id, b.id)) || !a.b.intersectsBox(b.b)) continue;
    const M = a.m.matrixWorld.clone().invert().multiply(b.m.matrixWorld), box = new THREE.Box3(); let n = 0;
    tree(a.m.geometry).bvhcast(tree(b.m.geometry), M, { intersectsTriangles(s, t) { if (s.intersectsTriangle(t, e) && e.distance() > 1e-5) { n++; box.expandByPoint(e.start).expandByPoint(e.end); } return false; } });
    if (!n) continue; box.applyMatrix4(a.m.matrixWorld); const k = [a.id, b.id].sort().join(' | '), p = pairs.get(k) || pairs.set(k, { pair: k, n: 0, box: new THREE.Box3() }).get(k); p.n += n; p.box.union(box); }
  console.warn = warn; return [...pairs.values()].filter(p => [...p.box.getSize(size).toArray()].sort((x, y) => x - y)[1] > min);
}
export const describe = (p) => `${p.pair.padEnd(44)} ${String(p.n).padStart(5)}  x ${p.box.min.x.toFixed(1)}..${p.box.max.x.toFixed(1)}  y ${p.box.min.y.toFixed(1)}..${p.box.max.y.toFixed(1)}  z ${p.box.min.z.toFixed(1)}..${p.box.max.z.toFixed(1)}`;
if (process.argv[1]?.endsWith('overlaps.mjs')) {
  const { readFileSync } = await import('node:fs'), { createGameCube, ADAPTERS } = await import('../src/index.js'), read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
  const gc = createGameCube({ console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts'), mod: process.argv[2] || 'none', revision: process.argv[3] || 'DOL-001', adapters: process.argv.includes('player') ? Object.keys(ADAPTERS) : process.argv.includes('adapters') ? ['sd2sp2', 'eth2sp1'] : [] }); gc.show('disc', false); gc.show('drive-plug', false); for (const id of ['fold-key', 'pliers', 'screw-tray']) gc.show(id, false);
  const l = overlaps(gc, { all: process.argv.includes('all') }); for (const p of l) console.log(describe(p)); console.log(l.length, 'pairs');
}
