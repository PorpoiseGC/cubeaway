// A flexible cable drawn from its real outline, copper and lettering, that bends without stretching.
// The sheet has u to the right and v down, as in the KiCad file. Folding works on v (into the drive socket), routing works on u (out of the case and around the corner).
import * as THREE from 'three';
import { fill, text, circle } from './kit.js';
const { PI, cos, sin, hypot } = Math, { clamp, smoothstep } = THREE.MathUtils;

/** Fold at the drive socket, as [length, turn] from the socket's middle outward. Turns shrink to nothing as fold goes to 0. */
const HALF = [[1.34, PI / 2], [4, 0], [1.57, -PI], [6.82, 0]], CENTRE = 28.665;
const FRONT = [...HALF, [7.93, PI], [40, 0]], BACK = [...HALF, [6.28, PI], [40, 0]];
/** Follow a list of bends for a distance s. Starts heading along +z on top of the socket's tongue. */
function follow(list, s, k) {
  let a = 0, z = 0, y = 0; for (const [len, turn] of list) { const l = Math.min(s, len), w = turn * k / len; if (l <= 0) break; if (Math.abs(w) < 1e-6) { z += cos(a) * l; y -= sin(a) * l; } else { z += (sin(a + w * l) - sin(a)) / w; y += (cos(a + w * l) - cos(a)) / w; a += w * l; } s -= l; } return [z, y, a];
}
/** Cut a triangle list along the lines axis = value. The values must be in order. */
function slice(tris, axis, values) {
  const done = []; for (const one of tris) { const lo1 = Math.min(one[0][axis], one[1][axis], one[2][axis]), hi1 = Math.max(one[0][axis], one[1][axis], one[2][axis]); let n = 0, b = values.length; while (n < b) { const m = (n + b) >> 1; if (values[m] <= lo1) n = m + 1; else b = m; } let left = [one]; // only the lines that cross this triangle. The values are in order
  for (; n < values.length && values[n] < hi1; n++) { const c = values[n], out = []; for (const t of left) { const lo = Math.min(t[0][axis], t[1][axis], t[2][axis]), hi = Math.max(t[0][axis], t[1][axis], t[2][axis]); if (hi <= c + 1e-6 || lo >= c - 1e-6) { out.push(t); continue; }
    const A = [], B = []; for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i + 1) % 3]; if (p[axis] <= c) A.push(p); if (p[axis] >= c) B.push(p); if ((p[axis] - c) * (q[axis] - c) < 0) { const k = (c - p[axis]) / (q[axis] - p[axis]), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; m[axis] = c; A.push(m); B.push(m); } } for (const P of [A, B]) for (let i = 1; i < P.length - 1; i++) out.push([P[0], P[i], P[i + 1]]); } left = out; } for (const t of left) done.push(t); } return done;
}
/** The same, for a whole sheet: plain squares wherever the sheet fills one completely, and cut triangles only along its edges. */
function tiled(tris, us, vs) {
  const area = (t) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2, find = (l, x) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; l[m] < x ? a = m + 1 : b = m; } return a; }, cells = new Map(), out = [];
  for (const t of slice(slice(tris, 1, vs), 0, us)) { const A = area(t); if (A < 1e-7) continue; const i = find(us, (t[0][0] + t[1][0] + t[2][0]) / 3), j = find(vs, (t[0][1] + t[1][1] + t[2][1]) / 3), k = i * 4096 + j; if (!cells.has(k)) cells.set(k, { i, j, list: [], sum: 0 }); const c = cells.get(k); c.list.push(t); c.sum += A; }
  for (const { i, j, list, sum } of cells.values()) { const [a, b, c, d] = [us[i - 1], us[i], vs[j - 1], vs[j]]; if ([a, b, c, d].every(Number.isFinite) && Math.abs(sum - (b - a) * (d - c)) < 1e-5) { const t = list[0], up = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]) > 0, q = up ? [[a, c], [b, c], [b, d], [a, d]] : [[a, c], [a, d], [b, d], [b, c]]; out.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); } else out.push(...list); }
  return out;
}
const trianglesOf = (g) => { const a = g.attributes.position.array, o = []; for (let i = 0; i < a.length; i += 9) o.push([[a[i], a[i + 1]], [a[i + 3], a[i + 4]], [a[i + 6], a[i + 7]]]); return o; };
const range = (a, b, d) => Array.from({ length: Math.ceil((b - a) / d) }, (_, i) => a + (i + 0.5) * d);

/** Where a longer cable goes: behind the plastic post in the base, then back and forth along the side until its length is used up. It passes on the inside of the drive screw at z 37.4, so the screw can come and go. x is the plane it ends in, arrive the z where it is straight again. */
export const slack = (x, arrive) => (a) => [[54, 48.3], [57.4, 48.4], [59.7, 48.1], [60.9, 46.6], [61.4, 45], [63, 43.8], [65.6, 43.7], [68 + a * 0.3, 43.8], [69 + a * 0.3, 42.6], [67.6 + a * 0.3, 41.5], [64.4, 41.3], [62.2, 40.6], [61.5, 38.8], [61.5, 36.4], [62.4, 34.9], [65 + a * 0.2, 34.2], [68 + a * 0.3, 33.7], [68.6 + a * 0.3, 32], [67 + a * 0.2, 30.4], [(x + 65) / 2, 28.6], [x, 26.4], [x, arrive]];
/** The soldered cable is shorter. It passes behind the post, and what is left over bows out before the drive screw. */
export const behind = (x) => (a) => [[54, 48.3], [57.4, 48.4], [59.7, 48.1], [60.9, 46.6], [61.2, 44.9], [61.8 + a * 0.3, 43.2], [62.2 + a * 0.35, 41.8], [61.7 + a * 0.1, 39.8], [61.5, 37.6], [61.8, 35.6], [x, 34], [x, 33]];

const LOOK = { film: 'flex', trace: 'flexTrace', behind: 'flexMesh' };
/** The flat sheet, cut into pieces small enough to bend, as plain data. This is the slow half of createFlex(), and a worker can do it: see maker.js. */
export function cutSheet(board, route) {
  const look = { ...LOOK, ...route.look }, layers = [], W = board.size[0];
  // lines the sheet can bend along, closer together where it folds tightest
  const tight = [1, -1].flatMap(d => [[0, 1.5], [5.2, 7.1]].flatMap(([a, b]) => range(a, b, 0.2).map(v => CENTRE + d * v))), vLines = [...range(0, 59, 0.8).filter(v => !tight.some(t => Math.abs(t - v) < 0.3)), ...tight].sort((a, b) => a - b), uLines = route.path ? range(33, W, 0.9) : range(33, 70, 0.9), us = new Map(), vs = new Map(), slot = (m, x) => { const k = Math.round(x * 2000); let i = m.get(k); if (i === undefined) m.set(k, i = m.size); return i; };
  // every point is stored once, as the numbers of its place along the cable and its place across it
  const add = (mat, tris, off) => { const seen = new Map(), at = [], idx = []; for (const t of tris) for (const p of t) { const i = slot(us, p[0]), j = slot(vs, p[1]), k = i * 65536 + j; let n = seen.get(k); if (n === undefined) { seen.set(k, n = at.length / 2); at.push(i, j); } idx.push(n); }
    layers.push({ mat, off, at: new Uint16Array(at), idx: at.length / 2 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) }); };
  const cutAll = (t) => slice(slice(t, 1, vLines), 0, uLines);
  add(look.film, tiled(trianglesOf(fill(board.outline, board.cutouts)), [...range(0, 33, 3), ...uLines], vLines), 0);
  // copper, front and back
  const strips = (list) => { const o = []; for (const [x0, y0, x1, y1, w] of list) { const l = hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l / 1.6)); if (l < 1e-4) continue; const nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = (t, s) => [x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s]; o.push([p(a, 1), p(a, -1), p(b, -1)], [p(a, 1), p(b, -1), p(b, 1)]); } } return o; };
  for (const side of [0, 1]) { add(look.trace, strips(board.tracks.filter(t => t[5] === side)), side ? -0.035 : 0.035); if (side) add(look.behind, strips(board.tracks.filter(t => t[5] === 1)), 0.03); // the film is thin enough to see the copper on the back
    const pads = []; for (const p of board.pads.filter(p => p.side === 'both' || (p.side === 'back') === !!side)) { const turned = Math.round(p.rot / 90) % 2, w = turned ? p.size[1] : p.size[0], h = turned ? p.size[0] : p.size[1], [x, y] = p.at; pads.push([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2]], [[x - w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]); } if (pads.length) add('flexPad', cutAll(pads), side ? -0.06 : 0.06);
    const ink = []; for (const t of board.text.filter(t => t.side === side)) { const m = t.just.includes('mirror') ? -1 : 1, align = t.just.includes('left') ? 'left' : t.just.includes('right') ? 'right' : 'center'; for (const tri of trianglesOf(text(t.s, t.size * 1.0, { align, valign: t.just.includes('bottom') ? 'bottom' : 'middle', gap: 0.22, line: 1.6 }))) ink.push(tri.map(([x, y]) => { const a = -t.rot * PI / 180, X = x * m, Y = -y; return [t.at[0] + X * cos(a) - Y * sin(a), t.at[1] + X * sin(a) + Y * cos(a)]; })); } if (ink.length) add('silkWhite', cutAll(ink), side ? -0.07 : 0.07); }
  return { us: [...us.keys()], vs: [...vs.keys()], layers };
}

/**
 * route: { socket: [x, z] middle of the drive socket, top: height of the fold over its tongue, strip: z of the strip in front of the socket, floor: the loose part of the cable rests on this height, foot: height of the strip's lower edge at the socket, run: the same where it leaves the shield,
 *          path: instead of leave, plane and arrive, a function giving points for a slack of a. look: other material names,
 *          leave: x where the bend begins, plane: x of the plane it ends up in, arrive: z where it is straight again, end: [u, z] a point on the sheet and where it must be }
 */
export function createFlex(id, board, M, route, sheet = cutSheet(board, route)) {
  const group = new THREE.Group(); group.name = id; group.userData.part = id; const look = { ...LOOK, ...route.look }, layers = [], U0 = 22, W = board.size[0];
  for (const { mat, off, at, idx } of sheet.layers) { const g = new THREE.BufferGeometry(), n = at.length / 2; g.setIndex(new THREE.BufferAttribute(idx, 1)); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.Mesh(g, M[mat]); m.name = `${id}:${mat}`; m.receiveShadow = true; m.castShadow = mat === look.film; m.frustumCulled = false; m.userData.onFilm = mat !== look.film; group.add(m); layers.push({ g, at, off }); }

  // ---- route: a curve whose bulge is chosen so the cable has exactly its real length ----
  const [sx, sz] = route.socket, A = [route.leave, route.strip], B = [route.plane, route.arrive], bez = (t, m) => { const q = 1 - t, c1 = [A[0] + m, A[1]], c2 = [B[0], B[1] + m]; const p = [0, 1].map(i => q * q * q * A[i] + 3 * q * q * t * c1[i] + 3 * q * t * t * c2[i] + t * t * t * B[i]); if (p[0] > 60) p[0] -= 1.3 * Math.exp(-(((p[1] - 38.6) / 2.6) ** 2)); return p; }; // it bows in a little beside the drive screw
  const curve = route.path ? (t, m) => { const p = splines(m).getPoint(t); return [p.x, p.y]; } : bez, cache = {}, splines = (m) => cache[m] ||= new THREE.CatmullRomCurve3(route.path(m).map(p => new THREE.Vector3(...p, 0)), false, 'centripetal');
  const lengthOf = (m) => { let l = 0, p = curve(0, m); for (let i = 1; i <= 80; i++) { const n = curve(i / 80, m); l += hypot(n[0] - p[0], n[1] - p[1]); p = n; } return l; };
  const want = route.end[0] - U0 - (A[0] - sx) - (B[1] - route.end[1]); let lo = route.path ? 0 : 1, hi = route.path ? 16 : 90; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; lengthOf(m) < want ? lo = m : hi = m; } const bulge = (lo + hi) / 2;
  const STEP = 0.5, head = []; { const pts = Array.from({ length: 401 }, (_, i) => curve(i / 400, bulge)), acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const start = U0 + A[0] - sx, L = acc.at(-1); for (let u = STEP / 2, j = 0; u < W + 2; u += STEP) { const s = u - start; if (s <= 0) { head.push(0); continue; } if (s >= L) { head.push(PI / 2); continue; } while (acc[j + 1] < s) j++; let h = Math.atan2(-(pts[j + 1][1] - pts[j][1]), pts[j + 1][0] - pts[j][0]); if (h < -PI / 2) h += 2 * PI; head.push(h); } }
  // before it is tucked in, the tail comes out of the gap in the shield, slips behind the plastic post and points straight out to the side
  const out0 = (i) => { const x = i * STEP - U0 + sx; return x > 58.2 && x < 65.8 ? 1.5 * sin(PI * (x - 58.2) / 7.6) ** 2 : 0; }, // the far end swings round first and the slack behind the post forms last, so the tail never sweeps through the post
    lag = route.swing ? 1 : 4, late = head.map((_, i) => 1 - THREE.MathUtils.smoothstep(i * STEP, ...(route.swing || [46, 50]))), even = (r) => lag < 2 ? r : r < 0.45 ? r / 0.45 * 0.2 : r < 0.55 ? 0.2 + (r - 0.45) * 6 : 0.8 + (r - 0.55) / 0.45 * 0.2, // the tail, then the slack, each with its fair share of the time
    share = (i, r) => THREE.MathUtils.smootherstep(even(r) * (1 + lag) - lag * late[i], 0, 1), turn = (i, r, o) => { const k = share(i, r); return out0(i) * o * (1 - k) + head[i] * k; };
  const state = { fold: 1, route: 1, out: 1 };
  /** Where the mounted end is, seen from above: [x, z, heading]. */
  const tip = (r = state.route, o = state.out) => { let x = 0, z = 0, ref; const n = Math.round(route.end[0] / STEP), m = Math.round(U0 / STEP); for (let i = 0; i < n; i++) { if (i === m) ref = [x, z]; const h = turn(i, r, o); x += cos(h) * STEP; z -= sin(h) * STEP; } return [x - ref[0] + sx, z - ref[1] + route.strip, turn(n - 1, r, o)]; };
  /** fold 0 to 1: flat, then folded for the socket. route 0 to 1: straight out to the side, then around the corner to its mount. out 0 to 1: straight, or stepped to slip behind the post. */
  function pose({ fold = state.fold, route: r = state.route, out: o = state.out } = {}) {
    state.fold = fold; state.route = r; state.out = o; const path = [[0, 0, 0]]; for (let i = 0; i < head.length; i++) { const h = turn(i, r, o), [x, z] = path[i]; path.push([x + cos(h) * STEP, z - sin(h) * STEP, h]); } const ref = path[Math.round(U0 / STEP)];
    const along = (u) => { const i = Math.max(0, Math.min(path.length - 2, Math.floor(u / STEP))), k = u / STEP - i, a = path[i], b = path[i + 1], e = u / STEP - 0.5, m = Math.max(0, Math.min(path.length - 3, Math.floor(e))), h = path[m + 1][2] + (path[m + 2][2] - path[m + 1][2]) * clamp(e - m, 0, 1); return [a[0] + (b[0] - a[0]) * k - ref[0] + sx, a[1] + (b[1] - a[1]) * k - ref[1], h]; };
    // side view of the fold, turned so the front strip always hangs straight down
    const last = follow(FRONT, 60, fold), tilt = PI / 2 - last[2], ct = cos(tilt), st = sin(tilt), side = (v) => { let z, y; if (v >= CENTRE) [z, y] = follow(FRONT, v - CENTRE, fold); else { [z, y] = follow(BACK, CENTRE - v, fold); z = -z; } return [z * ct + y * st, y * ct - z * st]; };
    const foot = side(58.8), place = (p) => [p[0] - foot[0], p[1] - foot[1] + route.foot], P11 = place(side(11.4)), P46 = place(side(46)), chord = [P46[0] - P11[0], P46[1] - P11[1]], c = hypot(...chord), turned = clamp(chord[0] / 3, -1, 1), dn = [chord[1] / c * turned, -chord[0] / c * turned];
    // the loose column on the left hangs in a U between the same two ends, with its real length
    const low = route.floor ?? -99, rest = smoothstep(fold, 0.4, 1), // how much of it lies on the board: it settles as the fold closes
      N = 60, arcOf = (g) => { const o = [0]; for (let i = 1; i <= N; i++) { const p = (i - 1) / N, q = i / N; o.push(o[i - 1] + hypot(c / N, 4 * g * (q * (1 - q) - p * (1 - p)))); } return o; }; let g0 = 0, g1 = 30; for (let i = 0; i < 30; i++) { const g = (g0 + g1) / 2; arcOf(g)[N] < 34.6 ? g0 = g : g1 = g; } const sag = g0, arcs = arcOf(sag), share = (d) => { let i = 0; while (i < N - 1 && arcs[i + 1] < d) i++; return (i + (d - arcs[i]) / (arcs[i + 1] - arcs[i])) / N; };
    const settle = (q) => { if (q[1] < low) q[1] += (low - 0.3 * Math.tanh((low - q[1]) / 3) - q[1]) * rest; return q; };
    // two tables, one for each place across the cable and one for each place along it. Every point is then a few sums
    const E = 0.05, across = (v) => settle(place(side(v))), hung = (v) => { if (v <= 11.4 || v >= 46) return across(v); const t = share(v - 11.4); return settle([P11[0] + chord[0] * t + dn[0] * sag * 4 * t * (1 - t), P11[1] + chord[1] * t + dn[1] * sag * 4 * t * (1 - t)]); }, nv = V.length, nu = U.length, base = (route.run ?? route.foot) + 58.8;
    // worked out every tenth of a millimetre, then read off between those
    const D = 0.1, rows = 612, cols = Math.ceil(W / D) + 4;
    [across, hung].forEach((f, c) => { for (let j = 0; j < rows; j++) { const p = f((j - 5) * D); GV[(c * rows + j) * 2] = p[0]; GV[(c * rows + j) * 2 + 1] = p[1]; } for (let j = 0; j < nv; j++) { const e = V[j] / D + 5, m = Math.floor(e), k = e - m, a = (c * rows + m) * 2, w = (c * nv + j) * 4; for (const q of [0, 1]) { const [y0, y1, y2, y3] = [GV[a - 2 + q], GV[a + q], GV[a + 2 + q], GV[a + 4 + q]]; TV[w + q] = y1 + (y2 - y1) * k; TV[w + 2 + q] = ((y2 - y0) * (1 - k) + (y3 - y1) * k) / (2 * D); } } });
    const flat = (u) => { if (u <= 33.35) return 0; const k = Math.min(1, (u - 33.35) / 12); return k * k * (3 - 2 * k) * smoothstep(fold, 0, 0.9); };
    for (let i = 0; i < cols; i++) { const p = along((i - 1) * D); GU[i * 3] = p[0]; GU[i * 3 + 1] = p[1]; GU[i * 3 + 2] = p[2]; }
    for (let i = 0; i < nu; i++) { const u = U[i], e = u / D + 1, m = Math.min(cols - 3, Math.floor(e)), q = e - m, a = m * 3, k = i * 7, h = GU[a + 2] + (GU[a + 5] - GU[a + 2]) * q; TU[k] = GU[a] + (GU[a + 3] - GU[a]) * q; TU[k + 1] = GU[a + 1] + (GU[a + 4] - GU[a + 1]) * q + route.strip; TU[k + 2] = sin(h); TU[k + 3] = cos(h); TU[k + 4] = flat(u); TU[k + 5] = (flat(u + E) - flat(u - E)) / (2 * E); TU[k + 6] = (GU[a + 5] - GU[a + 2]) / D; }
    for (const { g, at, off } of layers) { const P = g.attributes.position.array, N = g.attributes.normal.array, sg = off < 0 ? -1 : 1; for (let n = 0, c = 0; n < at.length; n += 2, c += 3) {
      const i = at[n] * 7, j = at[n + 1], v = V[j], w = (U[at[n]] < 8.8 ? nv + j : j) * 4, S = TU[i + 2], C = TU[i + 3], s = TU[i + 4], ds = TU[i + 5], o0 = TV[w], y0 = TV[w + 1], o = o0 * (1 - s), y = y0 * (1 - s) + (base - v) * s, ov = TV[w + 2] * (1 - s), yv = TV[w + 3] * (1 - s) - s;
      const go = 1 + TU[i + 6] * o, ou = -o0 * ds, yu = (base - v - y0) * ds, ax = C * go + S * ou, az = -S * go + C * ou, bx = -S * ov, by = -yv, bz = -C * ov; // the two directions of the sheet here, and what stands square to both
      let nx = yu * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - yu * bx; const l = sg / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), d = off * sg; nx *= l; ny *= l; nz *= l; N[c] = nx; N[c + 1] = ny; N[c + 2] = nz; P[c] = TU[i] + S * o + nx * d; P[c + 1] = y + ny * d; P[c + 2] = TU[i + 1] + C * o + nz * d; }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.boundingSphere = g.boundingBox = g.boundsTree = null; }
    return group;
  }
  const listed = (keys) => keys.map(k => k / 2000), U = listed(sheet.us), V = listed(sheet.vs), TU = new Float64Array(U.length * 7), TV = new Float64Array(V.length * 8), GV = new Float64Array(612 * 4), GU = new Float64Array((Math.ceil(W / 0.1) + 4) * 3);
  pose(); group.userData.pose = pose; group.userData.state = state; group.userData.tip = tip; return group;
}
