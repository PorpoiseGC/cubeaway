// Smooth hand-shaped bodies. A shape is a function that says how far a point is from its surface (negative inside). This finds the surface and turns it into triangles.
import * as THREE from 'three'; import { Brush, Evaluator, HOLLOW_SUBTRACTION } from 'three-bvh-csg'; import { clean } from './kit.js';
const { max, min, abs } = Math; const hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // much faster than Math.hypot
/** Joins two shapes with a rounded inside corner about k wide. */
export const blendIn = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
/** A flat outline (its distance d) pushed from z = a to b, with edges rounded by r. */
export const slab = (d, z, a, b, r) => { const x = d + r, y = Math.abs(z - (a + b) / 2) - (b - a) / 2 + r; return min(max(x, y), 0) + hypot(max(x, 0), max(y, 0)) - r; };
/** About how far a point is from an ellipsoid with these radii. */
export const egg = (x, y, z, rx, ry, rz) => { const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / rx / rx, y / ry / ry, z / rz / rz); return b < 1e-9 ? -min(rx, ry, rz) : a * (a - 1) / b; };

/** The space inside every one of `fields`, as triangles with smooth normals and sharp edges where two of them meet. bounds: [x0, x1, y0, y1, z0, z1]. h: size of the grid. keep(field number, middle): leaves out triangles it says no to. inward: turned inside out, for the inside of a hollow body. */
export function solid(fields, [x0, x1, y0, y1, z0, z1], h, { keep, inward } = {}) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, A = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  const F = fields.length === 1 ? fields[0] : (x, y, z) => { let m = -1e9; for (let q = 0; q < fields.length; q++) m = max(m, fields[q](x, y, z)); return m; };
  // work in blocks, and skip the ones that are nowhere near the surface
  const N = 5, reach = N * h * 1.35; for (let k = 0; k < nz; k += N) for (let j = 0; j < ny; j += N) for (let i = 0; i < nx; i += N) { const c = F(x0 + (i + N / 2 - 0.5) * h, y0 + (j + N / 2 - 0.5) * h, z0 + (k + N / 2 - 0.5) * h), far = Math.abs(c) > reach;
    for (let w = k; w < min(k + N, nz); w++) for (let u = j; u < min(j + N, ny); u++) for (let q = i; q < min(i + N, nx); q++) A[id(q, u, w)] = far ? c : F(x0 + q * h, y0 + u * h, z0 + w * h); }
  const e = 0.02, grad = (f, p) => { const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = hypot(g[0], g[1], g[2]) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; };
  const pull = (f, p) => { const g = grad(f, p), d = max(-h, min(h, f(p[0], p[1], p[2]) / max(g[3], 0.3))); p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d; };
  // one point in every cell the surface passes through, pulled onto the surface, or onto the edge when two surfaces meet there
  const at = new Int32Array(A.length).fill(-1), P = [], C = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0; for (let c = 0; c < 8; c++) { v[c] = A[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) s |= 1 << c; } if (s === 0 || s === 255) continue;
    let n = 0; const p = [0, 0, 0]; for (const [a, b] of C) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); for (let q = 0; q < 3; q++) p[q] += (a >> q & 1) + ((b >> q & 1) - (a >> q & 1)) * t; n++; }
    const w = [x0 + (i + p[0] / n) * h, y0 + (j + p[1] / n) * h, z0 + (k + p[2] / n) * h], near = fields.map((f, q) => [f(w[0], w[1], w[2]), q]).sort((a, b) => b[0] - a[0]), use = near.filter(([d], q) => !q || d > -h * 0.9).map(([, q]) => fields[q]);
    for (let r = 0; r < (use.length > 1 ? 6 : 2); r++) for (const f of use) pull(f, w); at[id(i, j, k)] = P.length; P.push(w);
  }
  const pos = [], nor = [], known = fields.map(() => new Map()), slope = (q, i) => { let g = known[q].get(i); if (!g) known[q].set(i, g = grad(fields[q], P[i])); return g; }, tri = (a, b, c) => { const p = P[a], q = P[b], r = P[c], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(n[0], n[1], n[2]); if (l < 1e-7) return;
    const m = [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3]; let top = 0; /* near an edge: the surface it lies flattest against */ if (fields.length > 1) { const D = fields.map(f => f(m[0], m[1], m[2])), most = max(...D); let fit = -2; D.forEach((x, q) => { if (x < most - 0.3) return; const k = slope(q, a), v = (k[0] * n[0] + k[1] * n[1] + k[2] * n[2]) / l; if (v > fit) { fit = v; top = q; } }); if (top && [a, b, c].every(i => abs(fields[0](P[i][0], P[i][1], P[i][2])) < 0.03)) top = 0; } if (keep && !keep(top, m)) return; const s = inward ? -1 : 1;
    for (const i of inward ? [a, c, b] : [a, b, c]) { const t = P[i], edge = top && abs(fields[0](t[0], t[1], t[2])) < 0.2, g = slope(edge ? 0 : top, i), same = edge || (g[0] * n[0] + g[1] * n[1] + g[2] * n[2]) / l > 0.4; pos.push(...t); nor.push(...(same ? [g[0] * s, g[1] * s, g[2] * s] : n.map(x => x / l * s))); } };
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const like = (i, j) => { let m = 1; for (let q = 0; q < fields.length; q++) { const u = slope(q, i), w = slope(q, j); m = min(m, u[0] * w[0] + u[1] * w[1] + u[2] * w[2]); } return m; }; if (like(b, d) > like(a, c) + 1e-4) [a, b, c, d] = [b, c, d, a]; if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } }; // split along the straighter diagonal
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = A[id(i, j, k)] < 0;
    if (a !== A[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !a);
    if (a !== A[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !a);
    if (a !== A[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

/** Closed outlines of a flat shape, where f(x, y) = 0. Returns the longest one first. */
export function outlines(f, [x0, x1, y0, y1], h) {
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), V = [], P = (i, j) => [x0 + i * h, y0 + j * h], next = new Map(), pts = new Map(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V.push(f(...P(i, j))); const v = (i, j) => V[i + j * (nx + 1)];
  const cut = (i, j, k, l) => { const key = i < k || j < l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`; if (!pts.has(key)) { let a = P(i, j), b = P(k, l), fa = v(i, j); for (let n = 0; n < 22; n++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = f(...m); if (q < 0 === fa < 0) a = m; else b = m; } pts.set(key, a); } return key; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], into = [], from = []; for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4], sa = v(...a) < 0, sb = v(...b) < 0; if (sa !== sb) (sa ? from : into).push(cut(...a, ...b)); } from.forEach((k, n) => next.set(k, into[from.length > 1 ? 1 - n : n])); }
  const out = []; while (next.size) { const loop = [], start = next.keys().next().value; let k = start; while (next.has(k)) { loop.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; } out.push(loop); } return out.sort((a, b) => b.length - a.length);
}

const ev = new Evaluator(); ev.attributes = ['position', 'normal']; ev.useGroups = false;
/** Makes openings in a big body quickly, by cutting only the triangles near each tool. The openings have no walls of their own. */
export function pierce(g, tools) {
  for (const tool of tools) {
    tool.computeBoundingBox(); const { min: a, max: b } = tool.boundingBox, p = g.attributes.position.array, n = g.attributes.normal.array, near = [[], []], rest = [[], []];
    for (let i = 0; i < p.length; i += 9) { const lo = (c) => min(p[i + c], p[i + 3 + c], p[i + 6 + c]), hi = (c) => max(p[i + c], p[i + 3 + c], p[i + 6 + c]), to = lo(0) < b.x && hi(0) > a.x && lo(1) < b.y && hi(1) > a.y && lo(2) < b.z && hi(2) > a.z ? near : rest; for (let c = 0; c < 9; c++) { to[0].push(p[i + c]); to[1].push(n[i + c]); } }
    if (!near[0].length) continue; const make = ([P, N]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; }, brush = (o) => { const w = new Brush(o); w.updateMatrixWorld(); return w; };
    const c = clean(ev.evaluate(brush(make(near)), brush(tool), HOLLOW_SUBTRACTION).geometry); for (const [k, name] of ['position', 'normal'].entries()) for (const x of c.attributes[name].array) rest[k].push(x); g = make(rest);
  }
  return g;
}
