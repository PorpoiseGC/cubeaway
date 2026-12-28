// Looks for parts that cut through each other while a guide plays: node tools/motion.mjs <version> [samples per second]
import { readFileSync } from 'node:fs'; import { createGameCube, createProcedure } from '../src/index.js'; import { overlaps, describe } from './overlaps.mjs';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
/** Returns [{ step, from, to, pair, box }]: every clash while something moves, with the part of the step it happens in. */
export function motion(gc, guide, version, perSecond = 6) {
  const p = createProcedure(gc, guide, version), out = [];
  for (let i = 1; i <= p.count; i++) { const n = Math.max(2, Math.ceil(p.seconds[i] * perSecond)), seen = new Map(), moving = new Set(p.clips[i].filter(c => c.kind === 'part').map(c => c.id)), flex = p.clips[i].some(c => c.kind === 'flex'), lid = p.clips[i].some(c => c.kind === 'lid'); if (!moving.size && !flex && !lid) continue;
    for (const id of [...moving]) gc.parts.get(id).traverse(o => o.userData.part && moving.add(o.userData.part)); if (moving.has('front-panel')) moving.add('front-ribbon'); if (moving.has('fan-assembly')) moving.add('power-lead');
    const only = (id) => moving.has(id) || (flex && /^(flex|board-|mount|module|pico|spacer|diode|screw-(pico|module|laser))/.test(id)) || (lid && ['disc-lid', 'jewel'].includes(id));
    for (let k = 0; k <= n; k++) { p.show(i, k / n); for (const c of overlaps(gc, { only, min: 0.3 })) { const s = seen.get(c.pair); if (s) { s.to = k / n; s.times++; s.box.union(c.box); } else seen.set(c.pair, { step: i, id: p.steps[i - 1].id, from: k / n, to: k / n, times: 1, ...c }); } } out.push(...seen.values()); }
  return out;
}
if (process.argv[1]?.endsWith('motion.mjs')) { const guide = read('install'), version = process.argv[2] || 'laserbear', gc = createGameCube({ front: false, console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts') }), l = motion(gc, guide, version, +process.argv[3] || 6); for (const c of l) console.log(`${String(c.step).padStart(2)} ${c.id.padEnd(13)} ${(c.from * 100).toFixed(0)}-${(c.to * 100).toFixed(0)}%  ${describe(c)}`); console.log(l.length, 'clashes in', version); }
