// A flexible cable drawn from its real outline, copper and lettering, that bends without stretching.
// The sheet has u to the right and v down, as in the KiCad file. Folding works on v (into the drive socket), routing works on u (out of the case and around the corner).
import * as THREE from 'three';
import { fill, text, circle } from './kit.js';
const { PI, cos, sin, hypot } = Math;

/** Fold at the drive socket, as [length, turn] from the socket's middle outward. Turns shrink to nothing as fold goes to 0. */
const HALF = [[1.34, PI / 2], [4, 0], [1.57, -PI], [6.82, 0]], CENTRE = 28.665;
const FRONT = [...HALF, [7.93, PI], [40, 0]], BACK = [...HALF, [6.28, PI], [40, 0]];
/** Follow a list of bends for a distance s. Starts heading along +z on top of the socket's tongue. */
function follow(list, s, k) {
  let a = 0, z = 0, y = 0; for (const [len, turn] of list) { const l = Math.min(s, len), w = turn * k / len; if (l <= 0) break; if (Math.abs(w) < 1e-6) { z += cos(a) * l; y -= sin(a) * l; } else { z += (sin(a + w * l) - sin(a)) / w; y += (cos(a + w * l) - cos(a)) / w; a += w * l; } s -= l; } return [z, y, a];
}
/** Cut a triangle list along the lines axis = value. */
function slice(tris, axis, values) {
  for (const c of values) { const out = []; for (const t of tris) { const lo = Math.min(t[0][axis], t[1][axis], t[2][axis]), hi = Math.max(t[0][axis], t[1][axis], t[2][axis]); if (hi <= c + 1e-6 || lo >= c - 1e-6) { out.push(t); continue; }
    const A = [], B = []; for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i + 1) % 3]; if (p[axis] <= c) A.push(p); if (p[axis] >= c) B.push(p); if ((p[axis] - c) * (q[axis] - c) < 0) { const k = (c - p[axis]) / (q[axis] - p[axis]), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; m[axis] = c; A.push(m); B.push(m); } } for (const P of [A, B]) for (let i = 1; i < P.length - 1; i++) out.push([P[0], P[i], P[i + 1]]); } tris = out; } return tris;
}
const trianglesOf = (g) => { const a = g.attributes.position.array, o = []; for (let i = 0; i < a.length; i += 9) o.push([[a[i], a[i + 1]], [a[i + 3], a[i + 4]], [a[i + 6], a[i + 7]]]); return o; };
const range = (a, b, d) => Array.from({ length: Math.ceil((b - a) / d) }, (_, i) => a + (i + 0.5) * d);

/** Where a longer cable goes: around the plastic post, then back and forth along the side until its length is used up. x is the plane it ends in, arrive the z where it is straight again. */
export const slack = (x, arrive) => (a) => [[54, 48.3], [56.5, 48.3], [58.9, 49.1], [60.1, 51.4], [61.3, 54], [63, 55], [64.8, 54], [65.6, 51], [65.7, 47.4], [66.2 + a * 0.2, 45], [66.6 + a * 0.42, 43.2], [66.3 + a * 0.36, 41.2], [64.6, 39.9], [63.4 - a * 0.2, 38.6], [63.4 - a * 0.2, 36.4], [64.8, 34.9], [66.2 + a * 0.36, 33.6], [66.4 + a * 0.4, 31.6], [65.8 + a * 0.2, 30], [(x + 65) / 2, 28.4], [x, 26.4], [x, arrive]];

/**
 * route: { socket: [x, z] middle of the drive socket, top: height of the fold over its tongue, strip: z of the strip in front of the socket, floor: the loose part of the cable rests on this height, foot: height of the strip's lower edge at the socket, run: the same where it leaves the shield,
 *          path: instead of leave, plane and arrive, a function giving points for a slack of a. look: other material names,
 *          leave: x where the bend begins, plane: x of the plane it ends up in, arrive: z where it is straight again, end: [u, z] a point on the sheet and where it must be }
 */
export function createFlex(id, board, M, route) {
  const group = new THREE.Group(); group.name = id; group.userData.part = id; const look = { film: 'flex', trace: 'flexTrace', behind: 'flexMesh', ...route.look }, layers = [], U0 = 22, W = board.size[0];
  const vLines = range(0, 59, 0.8), uLines = route.path ? range(33, W, 0.9) : range(33, 70, 0.9), add = (mat, tris, off) => { const g = new THREE.BufferGeometry(), uv = new Float32Array(tris.length * 6); tris.forEach((t, i) => t.forEach((p, j) => { uv[i * 6 + j * 2] = p[0]; uv[i * 6 + j * 2 + 1] = p[1]; })); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.length * 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tris.length * 9), 3)); const m = new THREE.Mesh(g, M[mat]); m.name = `${id}:${mat}`; m.receiveShadow = true; m.castShadow = mat === look.film; m.frustumCulled = false; group.add(m); layers.push({ g, uv, off }); };
  const cutAll = (t) => slice(slice(t, 1, vLines), 0, uLines);
  add(look.film, cutAll(trianglesOf(fill(board.outline, board.cutouts))), 0);
  // copper, front and back
  const strips = (list) => { const o = []; for (const [x0, y0, x1, y1, w] of list) { const l = hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l / 1.6)); if (l < 1e-4) continue; const nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = (t, s) => [x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s]; o.push([p(a, 1), p(a, -1), p(b, -1)], [p(a, 1), p(b, -1), p(b, 1)]); } } return o; };
  for (const side of [0, 1]) { add(look.trace, strips(board.tracks.filter(t => t[5] === side)), side ? -0.035 : 0.035); if (side) add(look.behind, strips(board.tracks.filter(t => t[5] === 1)), 0.03); // the film is thin enough to see the copper on the back
    const pads = []; for (const p of board.pads.filter(p => p.side === 'both' || (p.side === 'back') === !!side)) { const turned = Math.round(p.rot / 90) % 2, w = turned ? p.size[1] : p.size[0], h = turned ? p.size[0] : p.size[1], [x, y] = p.at; pads.push([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2]], [[x - w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]); } if (pads.length) add('flexPad', cutAll(pads), side ? -0.06 : 0.06);
    const ink = []; for (const t of board.text.filter(t => t.side === side)) { const m = t.just.includes('mirror') ? -1 : 1, align = t.just.includes('left') ? 'left' : t.just.includes('right') ? 'right' : 'center'; for (const tri of trianglesOf(text(t.s, t.size * 1.0, { align, valign: t.just.includes('bottom') ? 'bottom' : 'middle', gap: 0.22, line: 1.6 }))) ink.push(tri.map(([x, y]) => { const a = -t.rot * PI / 180, X = x * m, Y = -y; return [t.at[0] + X * cos(a) - Y * sin(a), t.at[1] + X * sin(a) + Y * cos(a)]; })); } if (ink.length) add('silkWhite', cutAll(ink), side ? -0.07 : 0.07); }

  // ---- route: a curve whose bulge is chosen so the cable has exactly its real length ----
  const [sx, sz] = route.socket, A = [route.leave, route.strip], B = [route.plane, route.arrive], bez = (t, m) => { const q = 1 - t, c1 = [A[0] + m, A[1]], c2 = [B[0], B[1] + m]; return [0, 1].map(i => q * q * q * A[i] + 3 * q * q * t * c1[i] + 3 * q * t * t * c2[i] + t * t * t * B[i]); };
  const curve = route.path ? (t, m) => { const p = splines(m).getPoint(t); return [p.x, p.y]; } : bez, cache = {}, splines = (m) => cache[m] ||= new THREE.CatmullRomCurve3(route.path(m).map(p => new THREE.Vector3(...p, 0)), false, 'centripetal');
  const lengthOf = (m) => { let l = 0, p = curve(0, m); for (let i = 1; i <= 80; i++) { const n = curve(i / 80, m); l += hypot(n[0] - p[0], n[1] - p[1]); p = n; } return l; };
  const want = route.end[0] - U0 - (A[0] - sx) - (B[1] - route.end[1]); let lo = route.path ? 0 : 1, hi = route.path ? 16 : 90; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; lengthOf(m) < want ? lo = m : hi = m; } const bulge = (lo + hi) / 2;
  const STEP = 0.5, head = []; { const pts = Array.from({ length: 401 }, (_, i) => curve(i / 400, bulge)), acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const start = U0 + A[0] - sx, L = acc.at(-1); for (let u = STEP / 2, j = 0; u < W + 2; u += STEP) { const s = u - start; if (s <= 0) { head.push(0); continue; } if (s >= L) { head.push(PI / 2); continue; } while (acc[j + 1] < s) j++; let h = Math.atan2(-(pts[j + 1][1] - pts[j][1]), pts[j + 1][0] - pts[j][0]); if (h < -PI / 2) h += 2 * PI; head.push(h); } }
  // before it is tucked in, the tail comes out of the gap in the shield, slips behind the plastic post and points straight out to the side
  const out0 = (i) => { const x = i * STEP - U0 + sx; return x > 58.5 && x < 66.5 ? 0.56 * sin(PI * (x - 58.5) / 8) ** 2 : 0; }, // the far end swings round first and the slack behind the post forms last, so the tail never sweeps through the post
    lag = route.swing ? 1 : 4, late = head.map((_, i) => 1 - THREE.MathUtils.smoothstep(i * STEP, ...(route.swing || [46, 50]))), share = (i, r) => THREE.MathUtils.smoothstep(r * (1 + lag) - lag * late[i], 0, 1), turn = (i, r, o) => { const k = share(i, r); return out0(i) * o * (1 - k ** 4) + head[i] * k; };
  const state = { fold: 1, route: 1, out: 1 };
  /** Where the mounted end is, seen from above: [x, z, heading]. */
  const tip = (r = state.route, o = state.out) => { let x = 0, z = 0, ref; const n = Math.round(route.end[0] / STEP), m = Math.round(U0 / STEP); for (let i = 0; i < n; i++) { if (i === m) ref = [x, z]; const h = turn(i, r, o); x += cos(h) * STEP; z -= sin(h) * STEP; } return [x - ref[0] + sx, z - ref[1] + route.strip, turn(n - 1, r, o)]; };
  /** fold 0 to 1: flat, then folded for the socket. route 0 to 1: straight out to the side, then around the corner to its mount. out 0 to 1: straight, or stepped to slip behind the post. */
  function pose({ fold = state.fold, route: r = state.route, out: o = state.out } = {}) {
    state.fold = fold; state.route = r; state.out = o; const path = [[0, 0, 0]]; for (let i = 0; i < head.length; i++) { const h = turn(i, r, o), [x, z] = path[i]; path.push([x + cos(h) * STEP, z - sin(h) * STEP, h]); } const ref = path[Math.round(U0 / STEP)];
    const along = (u) => { const i = Math.max(0, Math.min(path.length - 2, Math.floor(u / STEP))), k = u / STEP - i, a = path[i], b = path[i + 1], h = b[2]; return [a[0] + (b[0] - a[0]) * k - ref[0] + sx, a[1] + (b[1] - a[1]) * k - ref[1], h]; };
    // side view of the fold, turned so the front strip always hangs straight down
    const last = follow(FRONT, 60, fold), tilt = PI / 2 - last[2], ct = cos(tilt), st = sin(tilt), side = (v) => { let z, y; if (v >= CENTRE) [z, y] = follow(FRONT, v - CENTRE, fold); else { [z, y] = follow(BACK, CENTRE - v, fold); z = -z; } return [z * ct + y * st, y * ct - z * st]; };
    const foot = side(58.8), place = (p) => [p[0] - foot[0], p[1] - foot[1] + route.foot], P11 = place(side(11.4)), P46 = place(side(46)), chord = [P46[0] - P11[0], P46[1] - P11[1]], c = hypot(...chord), dn = chord[0] >= 0 ? [chord[1] / c, -chord[0] / c] : [-chord[1] / c, chord[0] / c];
    // the loose column on the left hangs in a U between the same two ends, with its real length
    const low = fold > 0.6 ? (route.floor ?? -99) : -99, N = 60, arcOf = (g) => { const o = [0]; for (let i = 1; i <= N; i++) { const p = (i - 1) / N, q = i / N; o.push(o[i - 1] + hypot(c / N, 4 * g * (q * (1 - q) - p * (1 - p)))); } return o; }; let g0 = 0, g1 = 30; for (let i = 0; i < 30; i++) { const g = (g0 + g1) / 2; arcOf(g)[N] < 34.6 ? g0 = g : g1 = g; } const sag = g0, arcs = arcOf(sag), share = (d) => { let i = 0; while (i < N - 1 && arcs[i + 1] < d) i++; return (i + (d - arcs[i]) / (arcs[i + 1] - arcs[i])) / N; };
    const prof = (u, v) => { let q; if (u < 8.8 && v > 11.4 && v < 46) { const t = share(v - 11.4); q = [P11[0] + chord[0] * t + dn[0] * sag * 4 * t * (1 - t), P11[1] + chord[1] * t + dn[1] * sag * 4 * t * (1 - t)]; } else q = place(side(v)); if (q[1] < low) q[1] = low - 0.3 * Math.tanh((low - q[1]) / 3); if (u > 33.35) { const k = Math.min(1, (u - 33.35) / 12), s = k * k * (3 - 2 * k) * Math.min(1, fold * 2); q = [q[0] * (1 - s), q[1] * (1 - s) + ((route.run ?? route.foot) + 58.8 - v) * s]; } return q; };
    const map = (u, v) => { const [x, z, h] = along(u), [o, y] = prof(u, v); return [x + sin(h) * o, y, z + cos(h) * o + route.strip]; };
    const memo = new Map(), full = (u, v) => { const k = Math.round(u * 500) * 65536 + Math.round(v * 500); let m = memo.get(k); if (!m) { const e = 0.05, p = map(u, v), a = map(u + e, v), b = map(u - e, v), c2 = map(u, v + e), d = map(u, v - e), t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], w = [d[0] - c2[0], d[1] - c2[1], d[2] - c2[2]], n = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]], l = hypot(...n) || 1; m = [...p, n[0] / l, n[1] / l, n[2] / l]; memo.set(k, m); } return m; };
    for (const { g, uv, off } of layers) { const P = g.attributes.position.array, N = g.attributes.normal.array, s = off < 0 ? -1 : 1; for (let i = 0; i < uv.length / 2; i++) { const m = full(uv[i * 2], uv[i * 2 + 1]); for (let c3 = 0; c3 < 3; c3++) { P[i * 3 + c3] = m[c3] + m[3 + c3] * off; N[i * 3 + c3] = m[3 + c3] * s; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); }
    return group;
  }
  pose(); group.userData.pose = pose; group.userData.state = state; group.userData.tip = tip; return group;
}
