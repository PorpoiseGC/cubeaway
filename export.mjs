// Writes the model as a GLB file for Blender, game engines or other viewers. Sizes are in metres. Part names are kept.
// node export.mjs [file] [none|laserbear|solder|solderless] [indigo|black|platinum|spice] [adapters]
import { readFileSync, writeFileSync } from 'node:fs'; import * as THREE from 'three'; import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'; import { createGameCube } from './src/index.js';
globalThis.FileReader ??= class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.({}); this.onload?.({}); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = `data:${b.type};base64,${Buffer.from(r).toString('base64')}`; this.onloadend?.({}); this.onload?.({}); }); } };
const [, , file = 'gamecube.glb', mod = 'none', colour = 'indigo'] = process.argv, read = (f) => JSON.parse(readFileSync(new URL(`data/${f}.json`, import.meta.url)));
if (!['none', 'laserbear', 'solder', 'solderless'].includes(mod)) { console.error('The version must be none, laserbear, solder or solderless.'); process.exit(1); }
const gc = createGameCube({ console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts'), mod, colour, adapters: process.argv.includes('adapters') ? ['sd2sp2', 'eth2sp1'] : [] }); gc.show('disc', false);
const scene = new THREE.Scene(); gc.root.scale.setScalar(0.001); scene.add(gc.root); for (const [id, o] of gc.parts) { if (id in gc.info) o.userData = { part: id, title: gc.info[id].name }; }
const out = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true }); writeFileSync(file, Buffer.from(out)); console.log(`${file}: ${(out.byteLength / 1e6).toFixed(1)} MB`);
