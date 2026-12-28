// Is the flex cable smooth while it bends? Plays the fold, the step out and the swing round at 60 pictures a second and measures, for each point of the film: how suddenly its speed changes from one picture to the next, and how long a picture takes to work out. node tools/smooth.mjs [solder|solderless|laserbear]
import { readFileSync } from 'node:fs'; import { createGameCube } from '../src/index.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), only = process.argv[2], LIMIT = 0.35; let bad = 0;
const gc = createGameCube({ front: false, console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts') }), ease = (t) => t * t * t * (t * (6 * t - 15) + 10), names = { solder: 'flex', solderless: 'flex-solderless', laserbear: 'flex-laserbear' };
for (const [version, id] of Object.entries(names)) { if (only && only !== version) continue; const f = gc.flexes[id], P = f.children[0].geometry.attributes.position;
  for (const [what, sec, at] of [['fold', 2.6, (k) => ({ fold: k, route: 0, out: 0 })], ['out', 1, (k) => ({ fold: 1, route: 0, out: k })], ['route', 3, (k) => ({ fold: 1, route: k, out: 1 })]]) {
    let a, b, worst = 0, when = 0, where = 0, spent = 0, slow = 0; const frames = Math.round(sec * 60);
    for (let i = 0; i <= frames; i++) { const t0 = performance.now(); f.userData.pose(at(ease(i / frames))); const ms = performance.now() - t0; spent += ms; slow = Math.max(slow, ms); const c = P.array.slice();
      if (a) for (let j = 0; j < c.length; j += 3) { const d = Math.hypot(c[j] - 2 * b[j] + a[j], c[j + 1] - 2 * b[j + 1] + a[j + 1], c[j + 2] - 2 * b[j + 2] + a[j + 2]); if (d > worst) { worst = d; when = i / frames; where = j / 3; } }
      a = b; b = c; }
    const pass = worst < LIMIT; if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'JUMP'} ${version} ${what}: jump ${worst.toFixed(2)} mm at ${(when * 100).toFixed(0)}% (point ${[0, 1].map(q => f.children[0].geometry.attributes.position.array.length && b[where * 3 + q].toFixed(0))}), ${(spent / (frames + 1)).toFixed(1)} ms a picture, ${slow.toFixed(0)} at worst, ${P.count} points`); } }
console.log(`${bad} problems`);
