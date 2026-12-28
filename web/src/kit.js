// Shape tools shared by every part. No DOM and no textures, so the viewer, the checks and the GLB export all run the same code. Millimetres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Brush, Evaluator, SUBTRACTION, ADDITION, INTERSECTION } from 'three-bvh-csg';

const { PI, sin, cos, hypot, max, min } = Math;
export const DEG = PI / 180;

/** Position and normal only, not indexed, so anything merges with anything. */
export function clean(g) {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k);
  o.morphAttributes = {}; o.clearGroups(); if (!o.attributes.normal) o.computeVertexNormals();
  return o;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
/** Rotate (radians, XYZ order) then move. */
export function at(g, p = [0, 0, 0], r) { const m = new THREE.Matrix4().compose(V.set(...p), Q.setFromEuler(E.set(...(r || [0, 0, 0]))), S1); return g.applyMatrix4(m); }
export const merge = (list) => list.length === 1 ? list[0] : mergeGeometries(list);

// ---- solids. Boxes and cylinders are centred unless a from/to form is used. ----
export const box = (w, h, d, r = 0, seg = 2) => clean(r > 0 ? new RoundedBoxGeometry(w, h, d, seg, min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)) : new THREE.BoxGeometry(w, h, d));
/** Box from one corner to the other. */
export const span = (x0, x1, y0, y1, z0, z1, r = 0) => at(box(x1 - x0, y1 - y0, z1 - z0, r), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
const turn = { x: [0, 0, -PI / 2], y: null, z: [PI / 2, 0, 0] };
export const cyl = (r, h, axis = 'y', seg = 32, r2 = r) => { const g = clean(new THREE.CylinderGeometry(r2, r, h, seg)); return turn[axis] ? at(g, [0, 0, 0], turn[axis]) : g; };
/** Turned shape: [radius, height] pairs around an axis. */
export const lathe = (pts, axis = 'y', seg = 40) => { const g = toCreasedNormals(clean(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg)), 35 * DEG); return turn[axis] ? at(g, [0, 0, 0], turn[axis]) : g; };
export const tube = (ro, ri, h, axis = 'y', seg = 40) => lathe([[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2], [ri, -h / 2]], axis, seg);
export const ball = (r, seg = 16) => clean(new THREE.SphereGeometry(r, seg, seg / 2 | 0));

// ---- outlines ----
/** Round the corners of a polygon. r is one radius, or one per corner. */
export function rounded(pts, r, n = 5) {
  if (!r) return pts; const out = [];
  pts.forEach((p, i) => {
    const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], R = Array.isArray(r) ? r[i] : r;
    const la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]); if (!R) return out.push(p);
    const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], half = Math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    if (half > PI / 2 - 0.02) return out.push(p);
    const d = min(R / Math.tan(half), la * 0.49, lb * 0.49), s = [p[0] + u[0] * d, p[1] + u[1] * d], e = [p[0] + v[0] * d, p[1] + v[1] * d];
    for (let k = 0; k <= n; k++) { const t = k / n, q = 1 - t; out.push([q * q * s[0] + 2 * q * t * p[0] + t * t * e[0], q * q * s[1] + 2 * q * t * p[1] + t * t * e[1]]); }
  });
  return out;
}
export const rect = (x0, x1, y0, y1, r = 0, n = 5) => rounded([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
export const circle = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos(i / n * 2 * PI), y + r * sin(i / n * 2 * PI)]);
export const arcPts = (x, y, r, a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [x + r * cos(t), y + r * sin(t)]; });

/** Push an outline through space. plane 'y': outline is [x, z], from y=a to b. 'z': [x, y], from z=a to b. 'x': [z, y], from x=a to b. */
export function ext(plane, pts, a, b, { holes = [], bevel = 0, crease = 32 } = {}) {
  const f = plane === 'y' ? (p) => [p[0], -p[1]] : plane === 'x' ? (p) => [-p[0], p[1]] : (p) => p, sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...f(p))));
  sh.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...f(p)))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: b - a - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, a + bevel); if (plane === 'y') g.rotateX(-PI / 2); else if (plane === 'x') g.rotateY(PI / 2);
  const o = toCreasedNormals(clean(g), crease * DEG); if (bevel > 0) square(o, 'xyz'.indexOf(plane), a, b, bevel); return o;
}
/** Smoothing across a rounded edge also tilts the light on the flat faces beside it, which shows as streaks. This turns the normals there straight again: along axis c on the two ends, and across it on the sides. */
function square(g, c, a, b, bevel) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, e = 1e-4; for (let i = 0; i < p.length; i += 3) { const z = p[i + c], end = z > b - e ? 1 : z < a + e ? -1 : 0, m = [n[i], n[i + 1], n[i + 2]];
    if (end) { if (m[c] * end > 0.5) for (let k = 0; k < 3; k++) n[i + k] = k === c ? end : 0; } else if (Math.abs(z - a - bevel) < e || Math.abs(z - b + bevel) < e) { if (Math.abs(m[c]) > 0.6) continue; m[c] = 0; const l = hypot(...m); for (let k = 0; k < 3; k++) n[i + k] = m[k] / l; } }
}

// ---- cutting ----
const ev = new Evaluator(); ev.attributes = ['position', 'normal']; ev.useGroups = false;
const brush = (g) => { const b = new Brush(g); b.updateMatrixWorld(); return b; };
const op = (kind) => (base, ...tools) => clean(tools.reduce((a, t) => ev.evaluate(a, brush(t), kind), brush(base)).geometry);
/** cut(base, tool, ...) removes tools. Tools that do not touch each other can be merged into one first, which is much faster. */
export const cut = op(SUBTRACTION), join = op(ADDITION), common = op(INTERSECTION);

// ---- cables ----
export const wire = (pts, r = 0.6, seg = 40) => clean(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8));
/** A flat band along a path of points, `across` is the direction of its width. */
export function band(pts, width, thick, across = [1, 0, 0]) {
  const P = [], w = new THREE.Vector3(...across).normalize().multiplyScalar(width / 2), v = pts.map(p => new THREE.Vector3(...p)), quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  const n = v.map((p, i) => { const t = v[min(i + 1, v.length - 1)].clone().sub(v[max(i - 1, 0)]); return t.cross(w).normalize().multiplyScalar(thick / 2); });
  const c = v.map((p, i) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, k]) => p.clone().addScaledVector(w, s).addScaledVector(n[i], k)));
  for (let i = 0; i < v.length - 1; i++) for (let k = 0; k < 4; k++) quad(c[i][k], c[i][(k + 1) % 4], c[i + 1][(k + 1) % 4], c[i + 1][k]);
  quad(c[0][3], c[0][2], c[0][1], c[0][0]); const e = c.at(-1); quad(e[0], e[1], e[2], e[3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return toCreasedNormals(g, 40 * DEG);
}

// ---- flat print: lines and lettering as thin geometry, facing +z in the x-y plane ----
export function lines(segs) {
  const P = []; for (const [x0, y0, x1, y1, w] of segs) { const l = hypot(x1 - x0, y1 - y0) || 1, h = w / 2, ux = (x1 - x0) / l * h, uy = (y1 - y0) / l * h, a = [x0 - ux + uy, y0 - uy - ux, 0], b = [x1 + ux + uy, y1 + uy - ux, 0], c = [x1 + ux - uy, y1 + uy + ux, 0], d = [x0 - ux - uy, y0 - uy + ux, 0]; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); return g;
}
// Strokes on a 4 by 6 grid: pairs of digits are x and y.
const down = (c) => c === 'a' ? -1 : c === 'b' ? -2 : +c;
const GLYPH = { A: '0004264440 0242', B: '000636454433 03334241 413000', C: '4536160501103041', D: '00062644422000', E: '40000646 0333', F: '000646 0333', G: '453616050110304143 2343', H: '0006 4046 0343', I: '1030 2026 1636', J: '0110304146', K: '0006 4603 1440', L: '060040', M: '0006234640', N: '00064046', O: '100105163645413010', P: '00063645443303', Q: '100105163645413010 2240', R: '00063645443303 2340', S: '011030414233130405163645', T: '2026 0646', U: '06011030414 6', V: '062046', W: '0610233046', X: '0046 0640', Y: '062346 2023', Z: '06460040', 0: '100105163645413010', 1: '152620 1030', 2: '05163645440040', 3: '0516364544334241301001 1333', 4: '30360141', 5: '460603334241301001', 6: '453616050110304142331302', 7: '064610', 8: '13040516364544331302011030414233', 9: '011030414536160504133344', '-': '1333', '.': '2021', ':': '2122 2425', '/': '0046', '(': '36252130', ')': '16252110', '+': '0343 2125', _: '0040', '=': '0242 0444', '>': '064300', '*': '1135 1531' };
GLYPH.U = '060110304146';
Object.assign(GLYPH, { a: '43341403011030 4440', b: '0600 03143443413010 01', c: '4334140301103041', d: '4640 43341403011030 41', e: '02424334140301103041', f: '36261510 0434', g: '444a3b1b 43341403011030 41', h: '0600 0314344340', i: '2420 2526', j: '242a1b 2526', k: '0600 3402 1330', l: '262130', m: '0400 03142420 24344340', n: '0400 0314344340', o: '140301103041433414', p: '040b 03143443413010 01', q: '444b 43341403011030 41', r: '0400 02143443', s: '43341403123241301001', t: '26213041 0434', u: '0401103041 4440', v: '042044', w: '0410223044', x: '0440 0044', y: '0420 441b', z: '04440040' }); // lowercase; a and b are one and two steps below the line
/** The strokes of a line of text, as [x0, y0, x1, y1, width]. */
export function strokes(str, size = 2, { weight = 0.13, align = 'center', valign = 'middle', gap = 0.32, line = 1.5, slant = 0 } = {}) {
  const k = size / 6, adv = (4 / 6 + gap) * size, rows = String(str).split('\n'), segs = [];
  rows.forEach((row, n) => { const w = row.length * adv - gap * size, x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0, y0 = (valign === 'middle' ? -size / 2 + (rows.length - 1) * size * line / 2 : valign === 'top' ? -size : (rows.length - 1) * size * line) - n * size * line;
    [...row].forEach((ch, i) => { for (const s of (GLYPH[ch] || '').split(' ')) { const p = s.match(/\d[\dab]/g); if (p) for (let j = 0; j < p.length - 1; j++) { const q = (c) => [x0 + i * adv + (+c[0] + slant * down(c[1])) * k, y0 + down(c[1]) * k]; segs.push([...q(p[j]), ...q(p[j + 1]), weight * size]); } } }); });
  return segs;
}
/** Every stroke of a letter has round ends. The console version turns that off: they are too small to see on a television and double its triangles. */
export const LETTERS = { roundEnds: true };
export const text = (str, size, o) => { const s = strokes(str, size, o); if (!LETTERS.roundEnds) return lines(s.length ? s : [[0, 0, 0, 0, 0]]); const g = lines(s.length ? s.map(([a, b, c, d, w]) => { const l = hypot(c - a, d - b), k = l ? w / 2 / l : 0; return [a + (c - a) * k, b + (d - b) * k, c - (c - a) * k, d - (d - b) * k, w]; }) : [[0, 0, 0, 0, 0]]), P = [];
  for (const [a, b, c, d, w] of s) { const t = Math.atan2(d - b, c - a); for (const [x, y, from] of [[c, d, t - PI / 2], [a, b, t + PI / 2]]) for (let i = 0; i < 4; i++) { const u = from + PI * i / 4, v = u + PI / 4, h = w / 2; P.push(x, y, 0, x + cos(u) * h, y + sin(u) * h, 0, x + cos(v) * h, y + sin(v) * h, 0); } } // a round end on every stroke
  if (!P.length) return g; const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); return merge([g, r]); };
/** Moulded letters that stand up from the surface by `high`. width: how wide the whole line is, which squeezes or stretches it. */
export function raised(str, size, width, high = 0.4, weight = 0.2) {
  const s = strokes(str, size, { weight }), x0 = min(...s.map(q => min(q[0], q[2]))), x1 = max(...s.map(q => max(q[0], q[2]))), k = (width - weight * size) / (x1 - x0), m = (x0 + x1) / 2;
  return merge(s.map(([a, b, c, d, w]) => { const p = [(a - m) * k, b], q = [(c - m) * k, d], t = Math.atan2(q[1] - p[1], q[0] - p[0]), end = (o, from) => Array.from({ length: 7 }, (_, i) => { const e = from + PI * i / 6; return [o[0] + cos(e) * w / 2, o[1] + sin(e) * w / 2]; }); return ext('z', [...end(q, t - PI / 2), ...end(p, t + PI / 2)], 0, high); }));
}
/** A solid through a stack of outlines, each a list of the same number of points. They must be roughly round, because the ends are closed from their middles. */
export function loft(rows) {
  const P = [], n = rows[0].length, mid = (r) => [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j]]; P.push([a, b, c], [a, c, d]); }
  for (const [r, f] of [[rows[0], 1], [rows.at(-1), 0]]) { const m = mid(r); for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n]; P.push(f ? [m, b, a] : [m, a, b]); } }
  const vol = P.reduce((s, [a, b, c]) => s + a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]), 0), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(t => vol < 0 ? [t[0], t[2], t[1]] : t).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length * 6), 2)); g.computeVertexNormals(); return clean(toCreasedNormals(g, 32 * DEG));
}
/** A filled outline facing +z. */
export const fill = (pts, holes = []) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); s.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return clean(new THREE.ShapeGeometry(s, 1)); };
/** Which way a flat print faces. 'up' reads normally from above with the front of the console toward you. */
export const FACE = { front: [0, 0, 0], back: [0, PI, 0], up: [-PI / 2, 0, 0], down: [PI / 2, 0, 0], right: [0, PI / 2, 0], left: [0, -PI / 2, 0] };

// ---- parts ----
/** Collects geometry per material and becomes one named group. `pivot` is where it turns. */
export class Part {
  constructor(id, pivot = [0, 0, 0]) { this.id = id; this.pivot = pivot; this.mats = new Map(); this.kids = []; }
  /** add(material, geometry or list, ..., [position], [rotation]) */
  add(mat, ...args) {
    const gs = args.flatMap(a => a?.isBufferGeometry ? [a] : Array.isArray(a) && a[0]?.isBufferGeometry ? a : []), [p, r] = args.filter(a => Array.isArray(a) && typeof a[0] === 'number');
    if (!this.mats.has(mat)) this.mats.set(mat, []); for (const g of gs) { if (p || r) at(g, p, r); this.mats.get(mat).push(clean(g)); } return this;
  }
  /** Put a flat print on a face. */
  print(mat, g, p, face = 'up', spin = 0) { if (spin) at(g, [0, 0, 0], [0, 0, spin]); return this.add(mat, g, p, FACE[face]); }
  child(part) { this.kids.push(part); return part; }
  /** The finished shape as plain data, with one geometry for each material. This is the slow half of build(), and a worker can do it: see maker.js. */
  shape() { return { id: this.id, pivot: this.pivot, rev: this.rev, meshes: [...this.mats].map(([mat, list]) => { const g = merge(list); g.translate(...this.pivot.map(v => -v)); return { mat, g }; }), kids: this.kids.map(k => k.shape()) }; }
  build(M) { return assemble(this.shape(), M); }
}
/** Makes the named group from the shape of a part. */
export function assemble({ id, pivot, rev, meshes, kids }, M, parentPivot = [0, 0, 0]) {
  const o = new THREE.Group(); o.name = id; o.position.set(...pivot.map((v, i) => v - parentPivot[i])); o.userData.part = id; if (rev) o.userData.rev = rev;
  for (const { mat, g } of meshes) { if (!M[mat]) throw new Error(`No material "${mat}" (part ${id})`); const m = new THREE.Mesh(g, M[mat]); m.name = `${id}:${mat}`; m.castShadow = !M[mat].userData.flat; m.receiveShadow = true; o.add(m); }
  for (const k of kids) o.add(assemble(k, M, pivot)); return o;
}
/** Repeatable random numbers, so the small components always land in the same places. */
export const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
