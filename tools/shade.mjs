// A worker for bake.mjs: how much of the surroundings does each corner see? Gets { three, bvh, jobs: [{ xyz, at, n }] } and answers with a number from 0 to 1 a corner, per job: 1 in the open, lower in seams, vents and sockets.
// Only the part itself counts, and only within a short distance, because parts move apart.
import { parentPort, workerData } from 'node:worker_threads';
const THREE = await import(workerData.three), { MeshBVH } = await import(workerData.bvh), REACH = 14, RAYS = 64, OFF = .12, ray = new THREE.Ray(), N = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
const D = Array.from({ length: RAYS }, (_, i) => { const r = Math.sqrt((i + .5) / RAYS), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });    // more of them straight out, which is how light counts
parentPort.postMessage(workerData.jobs.map(({ xyz, at, n }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); const bvh = new MeshBVH(g), out = new Float32Array(at.length / 3);
  for (let i = 0; i < out.length; i++) { N.fromArray(n, i * 3).normalize(); U.set(Math.abs(N.x) < .7 ? 1 : 0, Math.abs(N.x) < .7 ? 0 : 1, 0).cross(N).normalize(); V.crossVectors(N, U); ray.origin.fromArray(at, i * 3).addScaledVector(N, OFF); let dark = 0;
    for (const [x, y, z] of D) { ray.direction.set(0, 0, 0).addScaledVector(U, x).addScaledVector(V, y).addScaledVector(N, z); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, REACH); if (h) dark += 1 - h.distance / REACH; }
    out[i] = 1 - dark / RAYS; }
  return out; }));
