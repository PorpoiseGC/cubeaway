// A worker for bake.mjs: which triangles can see open sky? Gets { three, bvh, xyz, ask } and answers with one byte a triangle. `ask` says which triangles matter; the others only stand in the way.
import { parentPort, workerData } from 'node:worker_threads';
const { xyz, ask } = workerData, THREE = await import(workerData.three), { MeshBVH } = await import(workerData.bvh), n = xyz.length / 9, out = new Uint8Array(n);
const SKY = Array.from({ length: 36 }, (_, d) => { const y = 1 - (d + .5) / 18, r = Math.sqrt(1 - y * y), a = d * 2.39996; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); });
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(xyz.slice(), 3)); const bvh = new MeshBVH(g), ray = new THREE.Ray(), [A, B, C, N, U] = Array.from({ length: 5 }, () => new THREE.Vector3());
const open = (t) => { A.fromArray(xyz, t * 9); B.fromArray(xyz, t * 9 + 3); C.fromArray(xyz, t * 9 + 6); N.copy(B).sub(A).cross(U.copy(C).sub(A)).normalize(); const long = A.distanceTo(B) + B.distanceTo(C) > 8;
  for (const w of long ? [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]] : [[1, 1, 1]]) { const k = w[0] + w[1] + w[2]; ray.origin.set(0, 0, 0).addScaledVector(A, w[0] / k).addScaledVector(B, w[1] / k).addScaledVector(C, w[2] / k).addScaledVector(N, .05); for (const d of SKY) if (d.dot(N) > .05) { ray.direction.copy(d); if (!bvh.raycastFirst(ray, THREE.DoubleSide)) return 1; } }
  return 0; };
for (let t = 0; t < n; t++) if (ask[t]) out[t] = open(t); parentPort.postMessage(out);
