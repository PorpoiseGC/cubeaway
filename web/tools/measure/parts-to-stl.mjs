// Writes the parts of the case as STL files, in millimetres and in place, to lay them over the 3D scans: node tools/measure/parts-to-stl.mjs folder [part ...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import * as THREE from 'three'; import { createGameCube } from '../../src/index.js';
export const SCANNED = ['disc-lid', 'jewel', 'shell-top', 'shell-base', 'front-panel', 'rear-panel', 'handle', 'button-open', 'button-reset', 'button-power', 'cover-serial-1', 'cover-serial-2', 'cover-hi-speed'];
const [, , to, ...names] = process.argv, read = (f) => JSON.parse(readFileSync(new URL(`../../data/${f}.json`, import.meta.url)));
const gc = createGameCube({ console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts') }); gc.root.position.set(0, 0, 0); gc.root.updateMatrixWorld(true); mkdirSync(to, { recursive: true });
const FLAT = /ink|label|emboss|sticker|shade/i, v = new THREE.Vector3(), all = names.length ? names : SCANNED;
for (const id of all) {
  const tris = []; const walk = (o, top) => { if (!top && o.name && gc.parts.has(o.name)) return; if (o.isMesh && !FLAT.test(o.material.name || o.name.split(':')[1])) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, o.geometry.index ? o.geometry.index.getX(i) : i).applyMatrix4(o.matrixWorld); tris.push(v.x, v.y, v.z); } } o.children.forEach(c => walk(c)); };
  walk(gc.parts.get(id), true); const n = tris.length / 9, b = Buffer.alloc(84 + n * 50); b.writeUInt32LE(n, 80); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) b.writeFloatLE(tris[i * 9 + k], 84 + i * 50 + 12 + k * 4); writeFileSync(`${to}/${id}.stl`, b); console.log(id, n);
}
