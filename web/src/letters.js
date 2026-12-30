// The lettering on the cases: the GameCube and Nintendo marks, and the narrow alphabet of the small labels. Drawn over the moulded letters in Wesk's 3D scans and close photos of the real ones (references/SOURCES.md).
// Everything here is made of shapes: [outline, ...holes], in millimetres, seen from the front. ink() turns them into flat print and moulded() into letters that stand up.
// Writing on circuit boards and chips stays in the plain strokes of kit.js, which is closer to how those are marked.
import { ext, fill, merge, circle, LETTERS } from './kit.js';
const { min, max, hypot, abs, PI, sin, cos, sign } = Math;

// ---- the marks. Units are hundredths of a letter's height, or close to it ----
/** An outline with some of its corners rounded: a third number is the radius. */
const cut = (pts) => pts.flatMap(([x, y, r], i) => { if (!r) return [[x, y]]; const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], n = LETTERS.roundEnds ? (r > 40 || (r > 1.2 && r < 5) ? 14 : 5) : r > 1.2 && r < 5 || r > 40 ? 6 : 2, [p, q] = [a, b].map(([u, v]) => { const l = hypot(u - x, v - y); return [x + (u - x) * r / l, y + (v - y) * r / l]; }); return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, s = 1 - t; return [0, 1].map(j => s * s * s * p[j] + 3 * s * s * t * (p[j] * 0.45 + [x, y][j] * 0.55) + 3 * s * t * t * (q[j] * 0.45 + [x, y][j] * 0.55) + t * t * t * q[j]); }); });
const move = (shapes, x, y = 0) => shapes.map(s => s.map(l => l.map(([a, b]) => [a + x, b + y])));
const E = (w, a, mid) => [cut([[0, 0], [w, 0], [w, 28], [a, 28], [a, 43], [mid, 43], [mid, 68], [a, 68], [a, 82], [w, 82], [w, 108], [0, 108]])];
const CUBE = [
  [cut([[126, 108], [2, 108, 24], [2, 0, 24], [128, 0, 20], [128, 66], [59, 66], [59, 40], [98, 40], [98, 28], [34, 28], [34, 81], [126, 81]])], // G
  [[[124, 0], [200, 0], [200, 27], [168, 27], [197, 70], [237, 0], [286, 0], [286, 48], [318, 0], [342, 0], [369, 46], [369, 0], [398, 0], [398, 108], [369, 108], [328, 40], [289, 108], [258, 108], [258, 30], [213, 108], [183, 108]]], // A and M, which are joined
  ...move([E(113, 34, 80)], 407),
  [cut([[656, 62], [656, 108, 24], [537, 108, 24], [537, 0, 24], [656, 0, 24], [656, 50], [625, 50], [625, 28], [569, 28], [569, 81], [625, 81], [625, 62]])], // C
  [cut([[665, 108], [665, 0, 24], [787, 0, 24], [787, 108], [754, 108], [754, 28], [698, 28], [698, 108]])], // U
  [cut([[796, 0], [912, 0, 20], [912, 54, 9], [904, 54, 3], [911, 56, 9], [911, 108, 20], [796, 108]]), [[829, 66], [829, 81], [879, 81], [879, 66]], [[829, 28], [829, 41], [880, 41], [880, 28]]],
  ...move([E(114, 33, 79)], 920),
];
const n = [[[0, 0], [17, 0], [17, 47], [42, 0], [59, 0], [59, 76], [42, 76], [42, 35], [21, 76], [0, 76]]];
const ABOVE = [[n, 22], [[[[0, 0], [18, 0], [18, 76], [0, 76]]], 155], [n, 247], [[[[24, 0], [42, 0], [42, 60], [66, 60], [66, 76], [0, 76], [0, 60], [24, 60]]], 364],
  [[cut([[0, 0, 20], [57, 0], [57, 16], [18, 16, 3], [18, 31], [57, 31], [57, 46], [18, 46], [18, 60, 3], [57, 60], [57, 76], [0, 76, 20]])], 483], [n, 605], [[cut([[0, 0], [61, 0, 22], [61, 76, 22], [0, 76]]), cut([[17, 16], [17, 61], [44, 61, 9], [44, 16, 9]])], 728], [[cut([[0, 0, 22], [62, 0, 22], [62, 76, 22], [0, 76, 22]]), cut([[17, 16, 9], [17, 61, 9], [45, 61, 9], [45, 16, 9]])], 848]];
/** A round letter: how wide and high it is, and the same for its hole. */
const egg = (x, y, a, b, from = 0, to = 360, k = 2.35) => { const m = LETTERS.roundEnds ? 32 : 14; return Array.from({ length: m + (to - from < 360 ? 1 : 0) }, (_, i) => { const t = (from + (to - from) * i / m) * PI / 180, p = (v) => sign(v) * abs(v) ** (2 / k); return [x + a * p(cos(t)), y + b * p(sin(t))]; }); };
const nn = [[[0, 0], [24, 0], [24, 38], ...egg(38, 38, 14, 8, 180, 0), [52, 0], [76, 0], [76, 36], ...egg(50, 36, 26, 19.5, 0, 118), [24, 47], [24, 54], [0, 54]]], o = [egg(36, 27, 36, 29), egg(36, 27, 12, 21).reverse()];
const NINTENDO = [
  [[46, 0], [70, 0], [70, 46], [112, 0], [138, 0], [138, 81], [114, 81], [114, 37], [72, 81], [46, 81]], [[152, 0], [177, 0], [177, 54], [152, 54]], [[152, 65], [177, 65], [177, 81], [152, 81]], ...nn.map(p => p.map(([x, y]) => [x + 192, y])),
  [[283, 0], [307, 0], [307, 42], [317, 42], [317, 54], [307, 54], [307, 77], [283, 70], [283, 54], [274, 54], [274, 42], [283, 42]],
].map(p => [p]).concat(
  [[[...egg(355, 27, 35, 29, 0, 318), ...egg(355, 27, 12, 21, 318, 180).slice(0), [343, 24], [390, 24]], egg(355, 34, 12, 14.5, 0, 180).map(([x, y]) => [x, max(y, 33)]).reverse()]],
  nn.map(p => [p.map(([x, y]) => [x + 402, y])]), [[[[538, 0], [562, 0], [562, 81], [538, 81], [538, 50], ...egg(521, 27, 34, 29, 62, 298), [538, 4]], egg(526, 27, 12, 19).reverse()]], move([o], 573));

const EMBLEM = [[[[55, 64], [0, 96], [-82, 48], [-82, -48], [0, -96], [82, -48], [82, 46], [0, 2], [-44, 26], [-44, -22], [0, -46], [28, -30], [28, -12], [55, 3], [55, -33], [0, -65], [-55, -33], [-55, 33], [0, 65], [30, 48]].reverse()]];

const place = (shapes, k, x, y) => shapes.map(s => s.map(l => l.map(([a, b]) => [(a - x) * k, (b - y) * k])));
/** GAMECUBE, `width` mm wide and standing on its line. above: NINTENDO as it is spaced over it. */
export const gamecube = (width) => place(CUBE, width / 1032, 518, 0);
export const above = (width) => place(ABOVE.flatMap(([s, x]) => s === n || s.length === 1 ? move([s], x) : move([s], x)), width * 1.114 / 1032, 518 / 1.114, -116.5);
/** Both lines as one mark, centred on its middle. */
export const wordmark = (width) => { const k = width / 1032; return move([...gamecube(width), ...above(width)], 0, -107.3 * k); };
/** The cube that is also a G, `high` mm high. */
export const emblem = (high) => place(EMBLEM, high / 192, 0, 0);
/** The Nintendo mark: its name in an oval, `width` mm wide in all. */
export const nintendo = (width) => { const k = width / 750, bar = (g) => cut([[-375 + g, -92 + g, 92 - g], [375 - g, -92 + g, 92 - g], [375 - g, 92 - g, 92 - g], [-375 + g, 92 - g, 92 - g]].map(([x, y, r]) => [x * k, y * k, r * k * 0.999])); return [...place(NINTENDO, k, 346, 41.5), [bar(0), bar(21).reverse()]]; };

// ---- the alphabet. Each letter is its width and the paths a pen takes, in hundredths of a capital's height. The pen's middle stays half its width inside the edge ----
const bowl = (w, x0, x1, y0, y1) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, a = (x1 - x0) * 0.29, b = (y1 - y0) * 0.34; return `M${mx} ${y1}C${mx + a} ${y1} ${x1} ${my + b} ${x1} ${my}C${x1} ${my - b} ${mx + a} ${y0} ${mx} ${y0}C${mx - a} ${y0} ${x0} ${my - b} ${x0} ${my}C${x0} ${my + b} ${mx - a} ${y1} ${mx} ${y1}Z`; }, stem = 'M0 0L0 100';
const S = 'C80 99 68 100 56 100C20 100 4 90 4 75C4 59 20 55 50 50C84 44 100 39 100 25C100 8 80 0 46 0C32 0 16 1 2 5', SIX = ['M86 97C78 99 70 100 64 100C22 100 0 80 0 36', bowl(55, 0, 100, 0, 61)];
const turned = (d) => d.replace(/([\d.-]+) ([\d.-]+)/g, (_, x, y) => `${100 - x} ${100 - y}`), arch = 'M0 48C14 62 32 70 54 70C84 70 100 60 100 42L100 0', half = 'M0 54C12 65 30 70 50 70C84 70 100 58 100 35C100 11 84 0 48 0C30 0 14 2 0 7', flip = (d) => d.replace(/([\d.-]+) ([\d.-]+)/g, (_, x, y) => `${100 - x} ${y}`);
const FONT = {
  A: [66, 'M0 0L50 100L100 0', 'M20 27L80 27'], B: [56, stem, 'M0 100L45 100C80 100 92 90 92 76C92 62 80 53 48 53L0 53', 'M48 53C84 53 100 42 100 27C100 10 84 0 48 0L0 0'], C: [54, 'M100 96C88 99 78 100 68 100C25 100 0 82 0 50C0 18 25 0 68 0C78 0 88 1 100 4'], D: [60, stem, 'M0 100L35 100C78 100 100 82 100 50C100 18 78 0 35 0L0 0'],
  E: [46, stem, 'M0 100L100 100', 'M0 52L90 52', 'M0 0L100 0'], F: [44, stem, 'M0 100L100 100', 'M0 50L88 50'], G: [62, 'M94 95C82 99 74 100 66 100C25 100 0 82 0 50C0 18 25 0 64 0C78 0 90 2 100 6L100 47L62 47'], H: [60, stem, 'M100 0L100 100', 'M0 52L100 52'], I: [17, stem], J: [36, 'M100 100L100 27C100 6 76 0 46 0C26 0 12 1 0 4'],
  K: [58, stem, 'M92 100L12 50', 'M34 62L100 0'], L: [44, stem, 'M0 0L100 0'], M: [80, stem, 'M100 0L100 100', 'M0 100L50 16L100 100'], N: [62, stem, 'M100 0L100 100', 'M0 100L100 0'], O: [68, bowl(68, 0, 100, 0, 100)], P: [52, stem, 'M0 100L45 100C84 100 100 88 100 71C100 53 84 43 45 43L0 43'], Q: [68, bowl(68, 0, 100, 0, 100), 'M52 22L98 -10'],
  R: [57, stem, 'M0 100L45 100C80 100 94 89 94 73C94 57 80 47 45 47L0 47', 'M46 47L100 0'], S: [50, 'M92 96' + S], T: [52, 'M0 100L100 100', 'M50 100L50 0'], U: [60, 'M0 100L0 32C0 8 18 0 50 0C82 0 100 8 100 32L100 100'], V: [64, 'M0 100L50 0L100 100'], W: [94, 'M0 100L26 0L50 96L74 0L100 100'], X: [60, 'M0 100L100 0', 'M0 0L100 100'], Y: [58, 'M0 100L50 44L100 100', 'M50 48L50 0'], Z: [52, 'M0 100L100 100L0 0L100 0'],
  0: [56, bowl(56, 0, 100, 0, 100)], 1: [40, 'M78 0L78 100', 'M70 92L10 78'], 2: [54, 'M4 93C18 98 30 100 44 100C78 100 96 90 96 73C96 52 66 38 2 0L100 0'], 3: [54, 'M6 96C20 99 32 100 44 100C76 100 92 90 92 76C92 61 76 53 48 53L28 53', 'M48 53C82 53 100 43 100 27C100 8 80 0 46 0C30 0 16 1 2 5'], 4: [58, 'M76 0L76 100', 'M76 100L0 26', 'M0 26L100 26'], 5: [54, 'M90 100L14 100L12 57C22 60 32 61 42 61C82 61 100 49 100 31C100 10 80 0 44 0C28 0 14 1 2 5'], 6: [55, ...SIX], 7: [52, 'M0 100L100 100L30 0'], 8: [56, bowl(56, 7, 93, 53, 100), bowl(56, 0, 100, 0, 53)], 9: [55, ...SIX.map(turned)],
  a: [48, 'M8 66C20 69 32 70 46 70C84 70 96 60 96 44L96 0', 'M96 41C50 42 0 38 0 18C0 5 14 0 34 0C60 0 84 6 96 18'], b: [54, stem, half], c: [44, 'M100 67C88 69 80 70 70 70C24 70 0 58 0 35C0 12 24 0 70 0C80 0 88 1 100 3'], d: [54, 'M100 0L100 100', flip(half)], e: [52, 'M4 36L98 36', 'M98 36C100 60 84 70 54 70C20 70 0 58 0 35C0 12 20 0 58 0C74 0 84 1 94 4'], f: [36, 'M100 99C56 103 34 96 34 76L34 0', 'M0 68L92 68'], g: [54, flip(half), 'M100 70L100 0C100 -20 84 -27 50 -27C32 -27 18 -25 6 -22'], h: [54, stem, arch], i: [17, 'M0 0L0 70', 'M0 99L0 100'], j: [30, 'M100 70L100 -8C100 -22 70 -28 0 -26', 'M100 99L100 100'], k: [52, stem, 'M92 70L12 36', 'M36 46L100 0'], l: [17, stem], m: [84, 'M0 0L0 70', 'M0 48C10 62 20 70 30 70C44 70 50 60 50 42L50 0', 'M50 48C60 62 70 70 80 70C94 70 100 60 100 42L100 0'],
  n: [54, 'M0 0L0 70', arch], o: [56, bowl(56, 0, 100, 0, 70)], p: [54, 'M0 -27L0 70', half], q: [54, 'M100 -27L100 70', flip(half)], r: [36, 'M0 0L0 70', 'M0 46C16 62 50 70 100 69'], s: [42, 'M92 67C80 69 68 70 56 70C20 70 4 64 4 52C4 41 20 38 50 35C84 31 100 27 100 17C100 5 80 0 46 0C32 0 16 1 2 4'], t: [36, 'M34 90L34 20C34 4 60 -1 100 2', 'M0 68L96 68'], u: [54, flip(turned(arch)).replace(/([\d.-]+) ([\d.-]+)/g, (_, x, y) => `${100 - x} ${y - 30}`), 'M100 0L100 70'], v: [54, 'M0 70L50 0L100 70'], w: [80, 'M0 70L26 0L50 66L74 0L100 70'], x: [52, 'M0 70L100 0', 'M0 0L100 70'], y: [54, 'M0 70L52 0', 'M100 70L36 -27'], z: [46, 'M0 70L100 70L0 0L100 0'],
  '-': [34, 'M0 36L100 36'], '.': [17, 'M0 0L0 1'], ':': [17, 'M0 0L0 1', 'M0 54L0 55'], ',': [22, 'M70 4L20 -16'], '/': [52, 'M0 -14L100 114'], '(': [28, 'M100 112C36 92 0 72 0 46C0 20 36 0 100 -20'], ')': [28, 'M0 112C64 92 100 72 100 46C100 20 64 0 0 -20'], '=': [56, 'M0 34L100 34', 'M0 60L100 60'], '+': [56, 'M0 46L100 46', 'M50 18L50 74'], ' ': [24],
};
const FREE = 'AVWXYvwxy/,';
/** The outline of a pen `w` wide along points. */
function ribbon(pts, w, closed) {
  const L = [], R = [], m = pts.length; for (let i = 0; i < m; i++) { const p = pts[i], a = closed ? pts.at(i - 1) : pts[max(i - 1, 0)], b = closed ? pts[(i + 1) % m] : pts[min(i + 1, m - 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u), lv = hypot(...v), d = lu ? u.map(q => q / lu) : v.map(q => q / lv), e = lv ? v.map(q => q / lv) : d; let nx = -(d[1] + e[1]), ny = d[0] + e[0]; const l = hypot(nx, ny) || 1; nx /= l; ny /= l; const h = min(w / 2 / max(0.12, nx * -d[1] + ny * d[0]), w * 4); L.push([p[0] + nx * h, p[1] + ny * h]); R.push([p[0] - nx * h, p[1] - ny * h]); }
  return closed ? [R, L.reverse()].sort((a, b) => abs(area(b)) - abs(area(a))) : [[...R, ...L.reverse()]];
}
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const clip = (p, k, at, s) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], A = (a[k] - at) * s, B = (b[k] - at) * s, o = A <= 0 ? [a] : []; if (A * B < 0) { const t = A / (A - B); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return o; });
function letter(ch, w, wide) {
  const [width, ...paths] = FONT[ch] || FONT['-'], W = max(width * wide, w), X = (x) => w / 2 + x / 100 * (W - w), Y = (y) => w / 2 + y / 100 * (100 - w), steps = LETTERS.roundEnds ? 6 : 3;
  return [W, paths.map(d => {
    const pts = [], closed = d.endsWith('Z'); let curved = false; for (const [, c, body] of d.matchAll(/([MLC])([^MLCZ]*)/g)) { const q = body.trim().split(/\s+/).map(Number), P = []; for (let i = 0; i < q.length; i += 2) P.push([X(q[i]), Y(q[i + 1])]); if (c !== 'C') pts.push(P[0]); else { curved = true; const a = pts.at(-1); for (let i = 1; i <= steps; i++) { const t = i / steps, s = 1 - t; pts.push([0, 1].map(k => s * s * s * a[k] + 3 * s * s * t * P[0][k] + 3 * s * t * t * P[1][k] + t * t * t * P[2][k])); } } }
    if (closed) { pts.pop(); return ribbon(pts, w, true); }
    const ys = pts.map(p => p[1]), lo = min(...ys), hi = max(...ys), slanted = pts.some((p, i) => i && abs(p[0] - pts[i - 1][0]) > 0.5 && abs(p[1] - pts[i - 1][1]) > 0.5) && !curved;
    for (const [e, f] of [[0, 1], [pts.length - 1, pts.length - 2]]) { const [x, y] = pts[e], dx = x - pts[f][0], dy = y - pts[f][1], l = hypot(dx, dy), flat = abs(dx) < 0.5 || abs(dy) < 0.5, far = flat ? w / 2 : slanted && (y === lo || y === hi) && ![',', '1'].includes(ch) && (y === Y(0) || y === Y(70) || y === Y(100)) ? w * 1.2 : 0; pts[e] = [x + dx / l * far, y + dy / l * far]; }
    let r = ribbon(pts, w)[0]; if (slanted && ch !== '/' && ch !== ',') { r = clip(clip(r, 1, hi + w / 2, 1), 1, lo - w / 2, -1); if (!FREE.includes(ch)) r = clip(clip(r, 0, W, 1), 0, 0, -1); } return [r];
  })];
}
/** Lines of lettering. size: the height of a capital. weight: the pen, as a part of it. wide: stretches the letters but not the pen. width: spaces the first line to fit this many mm. */
export function label(str, size = 2, { weight = 0.17, gap = 0.16, wide = 1, align = 'center', valign = 'middle', line = 1.5, slant = 0, width = 0 } = {}) {
  const k = size / 100, rows = String(str).split('\n').map(r => [...r].map(ch => letter(ch, weight * 100, wide))), long = (r, g) => r.reduce((s, [w]) => s + w, 0) + g * (r.length - 1); let g = gap * 100; if (width) g += (width / k - long(rows[0], g)) / max(rows[0].length - 1, 1);
  return rows.flatMap((r, i) => { const w = long(r, g), y = ((valign === 'middle' ? (rows.length - 1) * line * 50 - 50 : 0) - i * line * 100); let x = align === 'center' ? -w / 2 : align === 'right' ? -w : 0; return r.flatMap(([a, shapes]) => { const s = shapes.map(q => q.map(l => l.map(([u, v]) => [(u + x + slant * v) * k, (v + y) * k]))); x += a + g; return s; }); });
}
/** Letters set around a circle, reading from outside it: radius, the angle in the middle of the word in degrees, and how far apart the letters are. */
export function around(str, size, r, mid, step, o = {}) { const a0 = mid + step * (str.length - 1) / 2; return [...str].flatMap((c, i) => { const t = (a0 - i * step) * PI / 180, a = t - PI / 2; return label(c, size, o).map(s => s.map(l => l.map(([x, y]) => [r * cos(t) + x * cos(a) - y * sin(a), r * sin(t) + x * sin(a) + y * cos(a)]))); }); }

/** Flat print. fine: splits it into pieces no longer than this, so it can follow a curved surface. */
export function ink(shapes, fine = 0) { const g = merge(shapes.map(([p, ...holes]) => fill(p, holes))); return fine ? split(g, fine) : g; }
/** A line of flat lettering. */
export const words = (str, size, o, fine) => ink(label(str, size, o), fine);
export const moulded = (shapes, high = 0.4) => merge(shapes.map(([p, ...holes]) => ext('z', p, 0, high, { holes })));
function split(g, most) { let q = g.index ? g.toNonIndexed() : g, T = []; const a = q.attributes.position; for (let i = 0; i < a.count; i += 3) T.push([0, 1, 2].map(k => [a.getX(i + k), a.getY(i + k)])); const out = [];
  while (T.length) { const t = T.pop(), l = [0, 1, 2].map(i => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), m = l.indexOf(max(...l)); if (l[m] <= most) { out.push(t); continue; } const [p, r, s] = [t[m], t[(m + 1) % 3], t[(m + 2) % 3]], c = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; T.push([p, c, s], [c, r, s]); }
  const g2 = fill([[0, 0], [1, 0], [0, 1]]), Q = g2.attributes.position.constructor; if (g2.index) g2.setIndex(null); g2.setAttribute('position', new Q(new Float32Array(out.flat().flatMap(p => [...p, 0])), 3)); g2.setAttribute('normal', new Q(new Float32Array(out.flat().flatMap(() => [0, 0, 1])), 3)); if (g2.attributes.uv) g2.deleteAttribute('uv'); return g2; }
