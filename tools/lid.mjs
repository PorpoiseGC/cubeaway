// Checks that the lid clears everything on its way up: node tools/lid.mjs
import { readFileSync } from 'node:fs'; import { createGameCube } from '../src/index.js'; import { overlaps, describe } from './overlaps.mjs';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), gc = createGameCube({ front: false, console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts') }), bad = new Map(); gc.show('disc', true); for (const id of ['drive-plug', 'fold-key']) gc.show(id, false);
for (let i = 0; i <= 50; i++) { gc.lid(i / 50); for (const p of overlaps(gc, { only: (id) => ['disc-lid', 'jewel'].includes(id) })) if (!bad.has(p.pair)) bad.set(p.pair, `${describe(p)}  at ${i * 2}%`); }
for (const b of bad.values()) console.log(b); console.log(`${bad.size} clashes as the lid opens`);
