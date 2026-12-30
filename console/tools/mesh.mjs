// Mesh work for the bake: weld, simplify, work out normals, and cut into triangle strips. Plain arrays in, plain arrays out; no libraries.

/** Joins corners that share a place. Input: flat xyz triangles [x,y,z × 3 × n]. Output: { p: Float64Array xyz, t: Uint32Array of corners }. */
export function weld(xyz, grid = 1e-3, tag) { // tag: optional, a number for each triangle, returned as m
  const seen = new Map(), p = [], t = [], m = []; let tri = [];
  for (let i = 0; i < xyz.length; i += 3) {
    const k = `${Math.round(xyz[i] / grid)},${Math.round(xyz[i + 1] / grid)},${Math.round(xyz[i + 2] / grid)}`; let v = seen.get(k);
    if (v === undefined) { v = p.length / 3; seen.set(k, v); p.push(xyz[i], xyz[i + 1], xyz[i + 2]); }
    tri.push(v); if (tri.length === 3) { if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) { t.push(...tri); if (tag) m.push(tag[(i - 6) / 9]); } tri = []; }
  }
  return { p: Float64Array.from(p), t: Uint32Array.from(t), m: tag && Uint8Array.from(m) };
}

/** Closes the joints where a corner of one triangle sits partway along an edge of another. Such a joint has no width, but rounding opens it by less than a pixel, and it shows as a row of dots. The edge gets that corner too. */
export function seal({ p, t, m }, near = .004) { // m: optional, a number for each triangle that its pieces keep
  const P = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], N = p.length / 3, flat = (a, b, c) => { const [A, B, C] = [P(a), P(b), P(c)], u = B.map((x, i) => x - A[i]), v = C.map((x, i) => x - A[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-9; };
  let tris = []; for (let i = 0; i < t.length; i += 3) if (!flat(t[i], t[i + 1], t[i + 2])) tris.push([t[i], t[i + 1], t[i + 2], m ? m[i / 3] : 0]);
  for (let round = 0; round < 12; round++) {
    const count = new Map(), key = (a, b) => a < b ? a * N + b : b * N + a; for (const q of tris) for (let k = 0; k < 3; k++) { const e = key(q[k], q[(k + 1) % 3]); count.set(e, (count.get(e) || 0) + 1); }
    const loose = new Set(); for (const [e, n] of count) if (n === 1) { loose.add(Math.floor(e / N)); loose.add(e % N); }
    const CELL = 2, grid = new Map(), id = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, cell = (x) => Math.floor(x / CELL); for (const v of loose) { const k = id(...P(v).map(cell)); const l = grid.get(k); if (l) l.push(v); else grid.set(k, [v]); }
    let cut = 0; const next = [];
    for (const q of tris) { let done = false;
      for (let k = 0; k < 3 && !done; k++) { const a = q[k], b = q[(k + 1) % 3], c = q[(k + 2) % 3]; if (count.get(key(a, b)) !== 1) continue;
        const A = P(a), D = P(b).map((x, i) => x - A[i]), L = Math.hypot(...D), steps = Math.ceil(L / CELL * 2) + 1, tried = new Set(); let best = -1, mid = 1;
        for (let s = 0; s <= steps; s++) { const g = A.map((x, i) => cell(x + D[i] * s / steps)); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const n = id(g[0] + x, g[1] + y, g[2] + z); if (tried.has(n)) continue; tried.add(n);
          for (const w of grid.get(n) || []) { if (w === a || w === b || w === c) continue; const W = P(w).map((x, i) => x - A[i]), f = (W[0] * D[0] + W[1] * D[1] + W[2] * D[2]) / (L * L); if (f * L < near || (1 - f) * L < near) continue; if (Math.hypot(W[0] - f * D[0], W[1] - f * D[1], W[2] - f * D[2]) < near && Math.abs(f - .5) < mid) { mid = Math.abs(f - .5); best = w; } } } }
        if (best >= 0) { next.push([a, best, c, q[3]], [best, b, c, q[3]]); cut++; done = true; } }
      if (!done) next.push(q); }
    tris = next; if (!cut) break;
  }
  return { p, t: Uint32Array.from(tris.flatMap(q => q.slice(0, 3))), m: m && Uint8Array.from(tris, q => q[3]) };
}

/** Removes loose pieces smaller than `size`, corner to corner. They would be less than a pixel or two on screen. */
export function dropSmall({ p, t, m }, size) {
  const up = Uint32Array.from({ length: p.length / 3 }, (_, i) => i), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < t.length; i += 3) { const a = find(t[i]); up[find(t[i + 1])] = a; up[find(t[i + 2])] = find(a); }
  const box = new Map(); for (const v of t) { const r = find(v); let b = box.get(r); if (!b) box.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[v * 3 + k]); b[k + 3] = Math.max(b[k + 3], p[v * 3 + k]); } }
  const out = [], kept = []; for (let i = 0; i < t.length; i += 3) { const b = box.get(find(t[i])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= size) { out.push(t[i], t[i + 1], t[i + 2]); if (m) kept.push(m[i / 3]); } }
  return { p, t: Uint32Array.from(out), m: m && Uint8Array.from(kept) };
}

/** The square of the distance from point q to triangle a, b, c; all are offsets into p */
function away(p, q, a, b, c) {
  const abx = p[b] - p[a], aby = p[b + 1] - p[a + 1], abz = p[b + 2] - p[a + 2], acx = p[c] - p[a], acy = p[c + 1] - p[a + 1], acz = p[c + 2] - p[a + 2], x = p[q] - p[a], y = p[q + 1] - p[a + 1], z = p[q + 2] - p[a + 2];
  const d1 = abx * x + aby * y + abz * z, d2 = acx * x + acy * y + acz * z, bb = abx * abx + aby * aby + abz * abz, bc = abx * acx + aby * acy + abz * acz, cc = acx * acx + acy * acy + acz * acz, l2 = (u, v) => { const X = x - u * abx - v * acx, Y = y - u * aby - v * acy, Z = z - u * abz - v * acz; return X * X + Y * Y + Z * Z; };
  const det = bb * cc - bc * bc, u = (cc * d1 - bc * d2) / det, v = (bb * d2 - bc * d1) / det; if (det > 1e-12 && u >= 0 && v >= 0 && u + v <= 1) return l2(u, v);
  const hold = (n) => n > 0 ? n < 1 ? n : 1 : 0, w = hold((d2 - d1 + bb - bc) / (bb - 2 * bc + cc || 1)); return Math.min(l2(hold(d1 / (bb || 1)), 0), l2(0, hold(d2 / (cc || 1))), l2(1 - w, w));
}

/**
 * Quadric edge collapse (Garland and Heckbert). Corners only ever move onto a neighbour, never to a new place, so a shape that has several poses can use one result for all of them.
 * `error` is the largest allowed distance from the original planes, in mm. An edge with one owner is held by an extra upright plane, with a heavy weight, `hold`: the face next to it may have its own corners along the same line, and if the two move apart a crack opens. The planes of open edges are also added up on their own, in `E`, and never averaged: next to a large face a short edge would weigh nothing.
 * `m` may number the triangles by material. The surface stays whole, so both sides of a line between two materials move together and no crack can open along it. That line is held only lightly.
 * The error is an average too, by area, and lets a small round corner beside a large flat face go almost completely. So every corner that went also stays with the one that took it over, in `held`, and must be within twice `error` of the faces there.
 */
export function simplify({ p, t, m: tag }, error, hold = 40) {
  const n = p.length / 3, Q = new Float64Array(n * 10), E = new Float64Array(n * 10), strict = hold > 1, W = new Float64Array(n), T = Uint32Array.from(t), dead = new Uint8Array(T.length / 3), around = Array.from({ length: n }, () => []), limit = error * error, held = Array.from({ length: n }, (_, i) => [i * 3]), extra = [], inside = Array.from({ length: T.length / 3 }, () => []);
  const add = (v, a, b, c, d, w, Q_ = Q) => { const Q = Q_, q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  const normal = (a, b, c, o) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return Math.hypot(o[0], o[1], o[2]); };
  const N = [0, 0, 0], M = [0, 0, 0], edges = new Map(), first = new Float64Array(T.length);   // first: which way each face looked before anything moved
  for (let f = 0; f < T.length; f += 3) {
    const [a, b, c] = [T[f], T[f + 1], T[f + 2]], l = normal(a, b, c, N); if (l < 1e-9) { dead[f / 3] = 1; continue; }
    const x = N[0] / l, y = N[1] / l, z = N[2] / l; first[f] = x; first[f + 1] = y; first[f + 2] = z; const d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]), w = l / 2;
    for (const v of [a, b, c]) { add(v, x, y, z, d, w); W[v] += w; around[v].push(f / 3); }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u * n + v : v * n + u; const e = edges.get(k); if (e) { e[2]++; if (tag && tag[f / 3] !== e[6]) e[7] = true; } else edges.set(k, [u, v, 1, x, y, z, tag ? tag[f / 3] : 0, false]); }
  }
  if (strict) { for (let f = 0; f < T.length; f += 3) if (!dead[f / 3]) { // points inside every face are followed as well: all its corners can stay near the surface while the face between them is gone. A point belongs to the face that covers it, and moves to another when that one changes
    const [a, b, c] = [T[f], T[f + 1], T[f + 2]], side = (u, v) => Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]), cut = Math.min(5, Math.max(1, Math.ceil(Math.max(side(a, b), side(b, c), side(c, a)) / 3)));
    for (let i = 0; i < cut; i++) for (let j = 0; i + j < cut; j++) { const g = (i + 1 / 3) / cut, h = (j + 1 / 3) / cut, k = 1 - g - h, at = p.length + extra.length; for (let q = 0; q < 3; q++) extra.push(p[a * 3 + q] * g + p[b * 3 + q] * h + p[c * 3 + q] * k); inside[f / 3].push(at); } }
    const whole = new Float64Array(p.length + extra.length); whole.set(p); for (let i = 0; i < extra.length; i++) whole[p.length + i] = extra[i]; p = whole; }
  for (const [u, v, count, x, y, z, , border] of edges.values()) if (count === 1 || border) {                          // an open edge: hold it with a plane at right angles to the face
    const ex = p[v * 3] - p[u * 3], ey = p[v * 3 + 1] - p[u * 3 + 1], ez = p[v * 3 + 2] - p[u * 3 + 2], l2 = ex * ex + ey * ey + ez * ez; let a = ey * z - ez * y, b = ez * x - ex * z, c = ex * y - ey * x; const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    const d = -(a * p[u * 3] + b * p[u * 3 + 1] + c * p[u * 3 + 2]); for (const q of [u, v]) { add(q, a, b, c, d, border ? l2 / 10 : l2 * hold); if (strict && !border) add(q, a, b, c, d, 1, E); W[q] += l2 * .5; }
  }
  const at = (q, v, Q_ = Q) => { const Q = Q_; const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };
  const cost = (u, v) => Math.max(0, at(u * 10, v) + at(v * 10, v)) / (W[u] + W[v] || 1) + (strict && at(u * 10, v, E) + at(v * 10, v, E) > limit ? Infinity : 0);           // move u onto v
  // a heap of [cost, u, v, stamps]; stale entries are skipped when they come out
  const H = [], stamp = new Uint32Array(n), gone = new Uint8Array(n), less = (a, b) => a[0] < b[0];
  const push = (e) => { let i = H.push(e) - 1; while (i) { const q = (i - 1) >> 1; if (!less(e, H[q])) break; H[i] = H[q]; i = q; } H[i] = e; };
  const pop = () => { const top = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && less(H[c + 1], H[c])) c++; if (!less(H[c], e)) break; H[i] = H[c]; i = c; } H[i] = e; } return top; };
  const offer = (u, v) => { const len = Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]) * 1e-7; for (const [a, b] of [[u, v], [v, u]]) { const c = cost(a, b); if (c <= limit) push([c + len, a, b, stamp[a], stamp[b]]); } };
  for (const [u, v] of edges.values()) offer(u, v);
  while (H.length) {
    const [, u, v, su, sv] = pop(); if (gone[u] || gone[v] || stamp[u] !== su || stamp[v] !== sv) continue;
    let ok = true; const near = new Set(); for (const f of around[v]) if (!dead[f]) for (let k = 0; k < 3; k++) near.add(T[f * 3 + k]);
    let shared = 0; const both = new Set();
    for (const f of around[u]) { if (dead[f]) continue; const q = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]]; if (q.includes(v)) { shared++; for (const k of q) if (k !== u && k !== v) both.add(k); continue; }
      const l = normal(q[0], q[1], q[2], N), r = q.map(k => k === u ? v : k), m = normal(r[0], r[1], r[2], M); if (m < 1e-7 || (N[0] * M[0] + N[1] * M[1] + N[2] * M[2]) < .25 * l * m || (first[f * 3] * M[0] + first[f * 3 + 1] * M[1] + first[f * 3 + 2] * M[2]) < .1 * m) { ok = false; break; } }   // no face may turn over or fold up, in one step or bit by bit over many
    if (!ok) continue;
    let common = 0; const seen = new Set(); for (const f of around[u]) if (!dead[f]) for (let k = 0; k < 3; k++) { const w = T[f * 3 + k]; if (w !== u && w !== v && near.has(w) && !seen.has(w)) { seen.add(w); common++; } }
    if (common > both.size) continue;                                                                // would pinch the surface together
    if (strict) { const F = [], G = []; for (const f of around[u]) if (!dead[f]) { const q = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]]; if (!q.includes(v)) { F.push(q.map(k => (k === u ? v : k) * 3)); G.push(f); } } for (const f of around[v]) if (!dead[f]) { const q = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]]; if (!q.includes(u)) { F.push(q.map(k => k * 3)); G.push(f); } }
      const fits = (q) => { for (const [a, b, c] of F) if (away(p, q, a, b, c) <= limit * 4) return true; return false; }; if (!held[u].every(fits) || !held[v].every(fits)) continue;
      const moved = []; for (const f of around[u]) { if (dead[f]) continue; for (const q of inside[f]) { let best = limit * 4, to = -1; for (let i = 0; i < F.length; i++) { const d = away(p, q, ...F[i]); if (d <= best) { best = d; to = G[i]; } } if (to < 0) { ok = false; break; } moved.push(q, to); } if (!ok) break; } if (!ok) continue;
      for (const f of around[u]) if (!dead[f]) inside[f] = []; for (let i = 0; i < moved.length; i += 2) inside[moved[i + 1]].push(moved[i]); }
    for (const f of around[u]) { if (dead[f]) continue; let has = false; for (let k = 0; k < 3; k++) if (T[f * 3 + k] === v) has = true; if (has) dead[f] = 1; else { for (let k = 0; k < 3; k++) if (T[f * 3 + k] === u) T[f * 3 + k] = v; around[v].push(f); } }
    gone[u] = 1; for (const q of held[u]) held[v].push(q); held[u] = null; around[v] = around[v].filter(f => !dead[f]); around[u] = null; for (let k = 0; k < 10; k++) { Q[v * 10 + k] += Q[u * 10 + k]; E[v * 10 + k] += E[u * 10 + k]; } W[v] += W[u]; stamp[v]++;
    const next = new Set(); for (const f of around[v]) for (let k = 0; k < 3; k++) if (T[f * 3 + k] !== v) next.add(T[f * 3 + k]); for (const w of next) offer(v, w);
  }
  const out = []; for (let f = 0; f < dead.length; f++) if (!dead[f]) out.push(T[f * 3], T[f * 3 + 1], T[f * 3 + 2]); return { p: p.slice(0, n * 3), t: Uint32Array.from(out), m: tag && tag.filter((_, f) => !dead[f]) };
}

/** A normal for every corner: smooth across gentle bends, sharp across edges steeper than `crease` degrees. Returns xyz per corner. */
export function normals({ p, t }, crease = 38) {
  const F = t.length / 3, fn = new Float64Array(t.length), area = new Float64Array(F), around = new Map(), cos = Math.cos(crease * Math.PI / 180), out = new Float64Array(t.length * 3);
  for (let f = 0; f < F; f++) { const [a, b, c] = [t[f * 3] * 3, t[f * 3 + 1] * 3, t[f * 3 + 2] * 3], u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1; fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l; area[f] = l; for (let k = 0; k < 3; k++) { const q = t[f * 3 + k]; let r = around.get(q); if (!r) around.set(q, r = []); r.push(f); } }
  for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) { let x = 0, y = 0, z = 0; for (const g of around.get(t[f * 3 + k])) if (fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2] >= cos) { x += fn[g * 3] * area[g]; y += fn[g * 3 + 1] * area[g]; z += fn[g * 3 + 2] * area[g]; } const l = Math.hypot(x, y, z) || 1, o = (f * 3 + k) * 3; out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; }
  return out;
}

/** Cuts triangles into strips. `key[c]` names the full corner (place, normal and colour); two triangles join only where both corners of the edge match. Tries several starting orders and keeps the one that sends the fewest corners. Returns { strips: [[corner, …]], loose: [corner, …] }. */
export function strips(key, tries = 6) {
  const F = key.length / 3, edge = new Map(), K = 0x4000000, e = (a, b) => a * K + b; let used;
  for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) { const q = e(key[f * 3 + k], key[f * 3 + (k + 1) % 3]); const l = edge.get(q); if (l) l.push(f); else edge.set(q, [f]); }
  const next = (a, b) => { const l = edge.get(e(a, b)); if (l) for (const f of l) if (!used[f]) return f; return -1; };        // the neighbour that has this edge in this direction
  const corner = (f, a, b) => { for (let k = 0; k < 3; k++) { const c = f * 3 + k; if (key[c] !== a && key[c] !== b) return c; } return -1; };
  const beside = Array.from({ length: F }, (_, f) => { const o = []; for (let k = 0; k < 3; k++) for (const g of edge.get(e(key[f * 3 + (k + 1) % 3], key[f * 3 + k])) || []) if (g !== f) o.push(g); return o; });
  const walk = (f, k) => { // starts at corner k of f; keeps the winding by turning the edge round on every second triangle
    let s = [f * 3 + k, f * 3 + (k + 1) % 3, f * 3 + (k + 2) % 3]; const mine = [f]; used[f] = 1;
    const grow = () => { for (;;) { const n = s.length, a = key[s[n - 2]], b = key[s[n - 1]], g = n % 2 ? next(b, a) : next(a, b); if (g < 0) break; const c = corner(g, a, b); if (c < 0) break; used[g] = 1; mine.push(g); s.push(c); } };
    grow(); if (s.length % 2 === 0) { s.reverse(); grow(); }                 // an even number of corners can be turned round without turning its triangles over, so it can grow at the other end too
    return { s, mine }; };
  let best = null, seed = 1; const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let go = 0; go < (F < 3 ? 1 : tries); go++) {
    used = new Uint8Array(F); const deg = beside.map(b => b.length), heap = [[], [], [], []]; const file = (f) => heap[Math.min(3, deg[f])].push(f), order = Array.from({ length: F }, (_, i) => i); if (go) for (let i = F - 1; i > 0; i--) { const j = random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } order.forEach(file);
    const out = [], loose = []; let sent = 0;
    for (;;) { let f = -1; for (let d = 0; d < 4 && f < 0; d++) while (heap[d].length) { const g = heap[d].pop(); if (!used[g] && Math.min(3, deg[g]) === d) { f = g; break; } } if (f < 0) break;     // lonely triangles first, or they are left over
      let top = null; for (let k = 0; k < 3; k++) { const r = walk(f, k); for (const g of r.mine) used[g] = 0; if (!top || r.s.length > top.s.length) top = r; } for (const g of top.mine) used[g] = 1; for (const g of top.mine) for (const h of beside[g]) if (!used[h]) { deg[h]--; file(h); }
      sent += top.s.length; if (top.s.length > 3) out.push(top.s); else loose.push(...top.s.sort((a, b) => a - b)); }
    if (!best || sent < best.sent) best = { strips: out, loose, sent };
  }
  return best;
}

/**
 * Sorts triangles into groups that face about the same way and lie together, so that the program can leave out a whole group at once: it faces away, or it is off the screen. `q` holds xyz per corner, in mm. Returns one group per entry:
 * { tris, axis, near, cos, sin, mid, radius }. Every triangle's own direction is within the angle of `axis`, and every corner lies at `near` or further along it.
 */
export function groups(q, { most = 200, least = 6, spread = Math.cos(10 * Math.PI / 180) } = {}) {
  const F = q.length / 9, N = new Float64Array(F * 3), M = new Float64Array(F * 3), at = new Map(), D = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const l = Math.hypot(x, y, z); if (l) D.push([x / l, y / l, z / l, l === 1]); }
  for (let f = 0; f < F; f++) { const i = f * 9, u = [q[i + 3] - q[i], q[i + 4] - q[i + 1], q[i + 5] - q[i + 2]], v = [q[i + 6] - q[i], q[i + 7] - q[i + 1], q[i + 8] - q[i + 2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1;
    N[f * 3] = x / l; N[f * 3 + 1] = y / l; N[f * 3 + 2] = z / l; for (let a = 0; a < 3; a++) M[f * 3 + a] = (q[i + a] + q[i + a + 3] + q[i + a + 6]) / 3;
    let k = 0, best = -2; D.forEach((d, j) => { const c = d[0] * N[f * 3] + d[1] * N[f * 3 + 1] + d[2] * N[f * 3 + 2]; if (c > best) { best = c; k = j; } }); if (D[k][3] && best < .97) k += 100;                                     // truly flat along an axis, or only near it: very different to leave out
    if (!at.has(k)) at.set(k, []); at.get(k).push(f); }
  let lists = [...at.values()]; const rest = lists.filter(l => l.length < least).flat(); lists = lists.filter(l => l.length >= least); if (rest.length) lists.push(rest);
  const split = (l) => { if (l.length <= most) return [l]; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of l) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], M[f * 3 + a]); hi[a] = Math.max(hi[a], M[f * 3 + a]); } const s = hi.map((h, a) => h - lo[a]), a = s.indexOf(Math.max(...s)); l.sort((f, g) => M[f * 3 + a] - M[g * 3 + a] || f - g); const h = l.length >> 1; return [...split(l.slice(0, h)), ...split(l.slice(h))]; };
  const dot = (d, f) => d[0] * N[f * 3] + d[1] * N[f * 3 + 1] + d[2] * N[f * 3 + 2], mean = (l) => { const d = [0, 0, 0]; for (const f of l) for (let a = 0; a < 3; a++) d[a] += N[f * 3 + a]; const n = Math.hypot(...d) || 1; return d.map(x => x / n); };
  const narrow = (l) => { // a wide spread of directions is rarely all turned away, so cut it in two along the spread
    if (l.length < least * 2) return [l]; const d = mean(l); let far = l[0]; for (const f of l) if (dot(d, f) < dot(d, far)) far = f; if (dot(d, far) > spread) return [l];
    let A = [N[far * 3], N[far * 3 + 1], N[far * 3 + 2]], other = l[0]; for (const f of l) if (dot(A, f) < dot(A, other)) other = f; let B = [N[other * 3], N[other * 3 + 1], N[other * 3 + 2]], x, y; for (let k = 0; k < 6; k++) { x = l.filter(f => dot(A, f) >= dot(B, f)); y = l.filter(f => dot(A, f) < dot(B, f)); if (!x.length || !y.length) return [l]; A = mean(x); B = mean(y); }
    return x.length < least || y.length < least ? [l] : [...narrow(x), ...narrow(y)]; };
  return lists.flatMap(narrow).flatMap(split).map(tris => {
    let axis = [0, 0, 0]; for (const f of tris) for (let a = 0; a < 3; a++) axis[a] += N[f * 3 + a]; const l = Math.hypot(...axis); axis = l > 1e-6 ? axis.map(x => x / l) : [0, 1, 0]; let cos = 1, near = 1e9; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const f of tris) { cos = Math.min(cos, axis[0] * N[f * 3] + axis[1] * N[f * 3 + 1] + axis[2] * N[f * 3 + 2]); for (let c = 0; c < 9; c += 3) { let d = 0; for (let a = 0; a < 3; a++) { const x = q[f * 9 + c + a]; d += axis[a] * x; lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x); } near = Math.min(near, d); } }
    const mid = lo.map((x, a) => (x + hi[a]) / 2); let radius = 0; for (const f of tris) for (let c = 0; c < 9; c += 3) radius = Math.max(radius, Math.hypot(q[f * 9 + c] - mid[0], q[f * 9 + c + 1] - mid[1], q[f * 9 + c + 2] - mid[2]));
    if (cos < .05) { cos = 0; } return { tris, axis, near: near - .002, cos, sin: cos ? Math.min(1, Math.sqrt(1 - cos * cos) + 2e-4) : 1, mid, radius: radius + .002 }; });
}
