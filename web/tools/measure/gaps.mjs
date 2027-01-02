// Finds holes in the model that the 3D scans do not have: node tools/measure/gaps.mjs scans model. scans holds console-Bottom.stl and the others, model is the folder parts-to-stl.mjs wrote.
// The assembled case is looked at from all six sides, every quarter of a millimetre. Where the model is deeper than the scan by more than 1.5 mm, over a patch at least 1 mm wide, plastic is missing. Then every part by itself is searched for holes right through it, from 0.75 mm wide, where the scan is solid. The scanner could not see to the end of the screw holes and filled them in, so those are always listed.
// It does not compare ribs and posts inside the case, which the model keeps simple.
import { readFileSync } from 'node:fs';
const py = readFileSync(new URL('scan.py', import.meta.url), 'utf8'), SEATS = Object.fromEntries([...py.matchAll(/^ {4}'(\w+)': (\[\[.*\]\]),$/gm)].map(m => [m[1], JSON.parse(m[2])]));
const PAIRS = { top: 'shell-top', Bottom: 'shell-base', Lid: 'disc-lid', Jewel: 'jewel', Handle: 'handle', AVCover: 'rear-panel', ControllerPlate: 'front-panel', BBport: 'cover-serial-1', Serial: 'cover-serial-2' }, STEP = 0.25, DEEP = 1.5;
const [, , scans, model] = process.argv;
function load(path, seat) { const b = readFileSync(path), n = b.readUInt32LE(80), a = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o = 96 + i * 50 + k * 12, p = [b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)]; for (let d = 0; d < 3; d++) a[i * 9 + k * 3 + d] = seat ? seat[d][0] * p[0] + seat[d][1] * p[1] + seat[d][2] * p[2] + seat[d][3] : p[d]; } return a; }
/** How far along an axis the first surface is, for every point of a grid. way: 1 looks toward higher numbers, -1 toward lower ones. */
function look(a, ax, way, box) {
  const [u, v] = [[1, 2], [0, 2], [0, 1]][ax], W = Math.ceil((box[1][u] - box[0][u]) / STEP), H = Math.ceil((box[1][v] - box[0][v]) / STEP), z = new Float32Array(W * H).fill(Infinity);
  for (let i = 0; i < a.length; i += 9) { const p = [0, 3, 6].map(k => [(a[i + k + u] - box[0][u]) / STEP - 0.5, (a[i + k + v] - box[0][v]) / STEP - 0.5, a[i + k + ax] * way]), [A, B, C] = p, d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(d) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); y <= Math.min(H - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(W - 1, Math.max(A[0], B[0], C[0])); x++) { const s = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / d, t = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / d; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue; const q = A[2] + s * (B[2] - A[2]) + t * (C[2] - A[2]); if (q < z[y * W + x]) z[y * W + x] = q; } }
  return { z, W, H, u, v };
}
const bounds = (a) => { const b = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]; for (let i = 0; i < a.length; i++) { b[0][i % 3] = Math.min(b[0][i % 3], a[i]); b[1][i % 3] = Math.max(b[1][i % 3], a[i]); } return b; };
const around = (k, W) => [k - 1, k + 1, k - W, k + W], mid = (l) => l.sort((p, q) => p - q)[l.length >> 1]; let all = 0;
function compare(name, a, b, ways, through) {
  const box = bounds(a); for (const k of [0, 1, 2]) { box[0][k] -= 2; box[1][k] += 2; }
  for (const [ax, way] of ways) {
    const s = look(a, ax, way, box), m = look(b, ax, way, box), { W, H, u, v } = s, gap = new Uint8Array(W * H), core = new Uint8Array(W * H), seen = new Uint8Array(W * H), air = new Uint8Array(W * H);
    if (through) { const todo = [0]; air[0] = 1; while (todo.length) { const k = todo.pop(); for (const q of around(k, W)) if (q >= 0 && q < W * H && !air[q] && m.z[q] === Infinity) { air[q] = 1; todo.push(q); } } } // the space around the part, which is not a hole in it
    for (let i = 0; i < W * H; i++) gap[i] = s.z[i] < Infinity && (through ? m.z[i] === Infinity && !air[i] : m.z[i] - s.z[i] > DEEP) ? 1 : 0;
    const E = through ? 1 : 2; for (let y = E; y < H - E; y++) for (let x = E; x < W - E; x++) { let n = 1; for (let j = -E; j <= E && n; j++) for (let k = -E; k <= E; k++) if (!gap[(y + j) * W + x + k]) { n = 0; break; } core[y * W + x] = n; }
    for (let i = 0; i < W * H; i++) { if (!core[i] || seen[i]) continue; const todo = [i], at = [], deep = []; seen[i] = 1; let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
      while (todo.length) { const k = todo.pop(), x = k % W, y = (k / W) | 0; n++; at.push(s.z[k] * way); deep.push(m.z[k] - s.z[k]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const q of around(k, W)) if (gap[q] && !seen[q]) { seen[q] = 1; todo.push(q); } }
      const f = (k, o) => (box[0][o] + (k + 0.5) * STEP).toFixed(1); all++; console.log(`${name.padEnd(15)} looking ${way > 0 ? '+' : '-'}${'xyz'[ax]}  ${'xyz'[u]} ${f(x0, u)}..${f(x1, u)}  ${'xyz'[v]} ${f(y0, v)}..${f(y1, v)}  ${(n * STEP * STEP).toFixed(1)} mm2  scan at ${'xyz'[ax]} ${mid(at).toFixed(1)}  ${through ? 'hole right through' : `${mid(deep).toFixed(1)} mm too deep`}`); }
  }
}
const ids = Object.entries(PAIRS).map(([scan, id]) => [id, load(`${scans}/console-${scan}.stl`, SEATS[scan]), load(`${model}/${id}.stl`)]), SIDES = [0, 1, 2].flatMap(k => [[k, 1], [k, -1]]);
const join = (l) => { const r = new Float32Array(l.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of l) { r.set(a, o); o += a.length; } return r; };
compare('whole case', join(ids.map(i => i[1])), join([...ids.map(i => i[2]), ...['cover-hi-speed', 'button-open', 'button-reset', 'button-power'].map(id => load(`${model}/${id}.stl`))]), SIDES, false);
for (const [id, a, b] of ids) compare(id, a, b, [[0, 1], [1, 1], [2, 1]], true);
console.log(all, 'gaps');
