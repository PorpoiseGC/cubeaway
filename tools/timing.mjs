// Prints how long each guide step plays and how many moves it has: node tools/timing.mjs <version>
import { readFileSync } from 'node:fs'; import { createGameCube, createProcedure } from '../src/index.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), gc = createGameCube({ front: false, console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts') }), p = createProcedure(gc, read('install'), process.argv[2] || 'laserbear');
for (let i = 1; i <= p.count; i++) console.log(String(i).padStart(2), p.steps[i - 1].id.padEnd(14), p.seconds[i].toFixed(1).padStart(5), 's ', p.clips[i].map(c => `${c.at.toFixed(1)}+${c.sec.toFixed(1)} ${c.id || c.kind}`).join(', ').slice(0, 170));
