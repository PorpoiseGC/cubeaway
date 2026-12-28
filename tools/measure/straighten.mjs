// Straightens a photo into the controller's own millimetres and draws a grid on it, so places can be read off: node tools/measure/straighten.mjs in.jpg out.png px,py=x,y ...
// Give at least four pairs: a point in the photo in pixels, and where that point is on the controller (x right, y up, seen from the front, with the origin level with the control stick). Screw holes work well. For a photo of the back, x is mirrored. Needs ImageMagick.
// Used for the WaveBird with its eight screws at (±24.8, 25), (±34.9, -17), (±24.6, -46) and (±58.5, -52). Things that stand higher than the screws shift outward by up to about 2 mm.
import { execFileSync } from 'node:child_process';
const [, , file, out, ...pairs] = process.argv, K = 8, U = (x) => (x + 75) * K, V = (y) => (45 - y) * K; if (pairs.length < 4) { console.log('Needs a photo, a file to write and at least four pairs: px,py=x,y'); process.exit(1); }
const points = pairs.map(p => { const [a, b] = p.split('=').map(q => q.split(',').map(Number)); return [...a, U(b[0]), V(b[1])].join(','); }).join(' '), grid = [];
for (let x = -70; x <= 70; x += 10) grid.push('-draw', `stroke ${x ? '#f0f8' : '#f00c'} line ${U(x)},0 ${U(x)},960`, '-draw', `stroke none fill #f0f text ${U(x) + 2},10 '${x}'`);
for (let y = -70; y <= 40; y += 10) grid.push('-draw', `stroke ${y ? '#f0f8' : '#f00c'} line 0,${V(y)} 1200,${V(y)}`, '-draw', `stroke none fill #f0f text 2,${V(y) - 2} '${y}'`);
execFileSync('magick', [file, '-set', 'option:distort:viewport', '1200x960+0+0', '-virtual-pixel', 'black', '-distort', 'Perspective', points, '+repage', '-pointsize', '12', ...grid, out]);
