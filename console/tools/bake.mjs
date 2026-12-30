// Turns the web model (../web) into data/model.bin, which the GameCube draws directly. Run: node tools/bake.mjs [path to the web version] [commit]
// It reads a commit, not the working folder, so a half-finished change over there never ends up in here. The layout of the file is described in source/model.h.
import { execFile, execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { resolve } from 'node:path'; import { promisify } from 'node:util'; import { Worker } from 'node:worker_threads'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { weld, seal, dropSmall, simplify, normals, strips, groups } from './mesh.mjs';
const RAW = process.argv.includes('--reference') && process.argv.splice(process.argv.indexOf('--reference'), 1).length > 0;                       // the web model as it is, nothing simplified or left out, for `make holes` to compare with
const HERE = fileURLToPath(new URL('..', import.meta.url)), FROM = resolve(process.argv[2] || `${HERE}/../web`), REF = process.argv[3] || JSON.parse(readFileSync(`${HERE}/data/source.json`)).commit;
const git = (...a) => execFileSync('git', ['-C', FROM, ...a], { maxBuffer: 1 << 28 }), commit = git('rev-parse', REF).toString().trim(), src = `${HERE}/build-bake/${commit.slice(0, 12)}`, started = Date.now(), took = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
if (!existsSync(src)) { mkdirSync(src, { recursive: true }); execFileSync('tar', ['-x', '-C', src], { input: git('archive', commit, 'src', 'data', 'package.json') }); symlinkSync(`${FROM}/node_modules`, `${src}/node_modules`); }
const load = (f) => import(pathToFileURL(`${src}/${f}`)), read = (f) => JSON.parse(readFileSync(`${src}/data/${f}.json`));
(await load('src/kit.js')).LETTERS.roundEnds = false; const { createGameCube, createTeardown, CASES } = await load('src/index.js'), THREE = await load('node_modules/three/build/three.module.js');

// ---- what goes in ----
/** Two switches make four consoles: bit 0 is the PicoLoader, bit 1 the SD card and network adapters. */
const CONFIGS = [0, 1, 2, 3].map(n => ({ mod: n & 1 ? 'laserbear' : 'none', adapters: n & 2 ? ['sd2sp2', 'eth2sp1'] : [] })), SKIP = /^(gbplayer|game-pak|screw-player|screw-tray|pliers|drive-plug|fold-key)/;
/** Shapes that change as the console comes apart. Baked at these points, and blended in between. */
const BENDS = ['front-ribbon', 'power-lead', 'controller-cable'], KEYS = [0, .02, .2, .4, .6, .8, 1];
/** near: a part held up close. far: the whole console, where a pixel is about half a millimetre. coarse: pulled apart, more than a millimetre a pixel. A fourth, `out`, is the part of far that can be seen from outside. error and drop are in mm; turn is how finely directions are told apart, and coarser makes longer strips. */
const LODS = [{ error: .08, drop: .5, print: .5, turn: 80 }, { error: .25, drop: 1.1, print: .8, turn: 20 }, { error: .55, drop: 2.4, print: 2.6, turn: 14 }];                 // print stays sharp at any distance: letters fall apart long before surfaces do
/** Controllers are round all over, so they need more directions, and their shapes come from a grid of 1 mm, so a finer error would be wasted. */
const ROUND = [{ error: .16, turn: 48 }, { error: .3, turn: 36 }, { error: .65, turn: 22 }], SEAMS = [{ error: .08 }, { error: .15 }, { error: .25, turn: 30 }]; // SEAMS: the back of the wired controller does not quite meet along its seams, so moving its points any further shows as specks
/** What is inside a controller shows only when it is open, so it can be a little rougher. Without this the model leaves too little memory. */
const INSIDE = /^(controller|wavebird)(-receiver)?-(board|guard-[lr]|pads|motor|wheel)$|^screw-(controller|guard|wavebird|waveguard|receiver|plughold)-/, ROUGH = [{ error: .2, drop: 1, print: 1.4, turn: 30 }, { error: .7, drop: 2.4, print: 4, turn: 16 }, { error: 1.1, drop: 4, print: 6, turn: 12 }];
/** The case follows a 3D scan, which wobbles by about a tenth of a mm. Finer than that is noise, and costs a fifth more triangles. */
const SCANNED = [.11, .25, .55], ROUND_EDGE = [.08, .1, .3]; // ROUND_EDGE: the disc on the lid and the hole it sits in. With fewer corners the two circles no longer match, and a ragged dark ring shows between them
/** Groups whose lettering you can read from across the room. Print on the boards is for looking at close up. */
const NAMED = new Set(['case', 'front', 'adapters', 'front-plugs']);
const CASE = new Set(['shell', 'shellInner', 'front', 'button', 'button2', 'rearPlastic', 'door', 'handle', 'jewel']), ON_CASE = new Set(['shellInk', 'emboss', 'embossDark', 'seam', 'ink', 'inkGrey', 'inkDark']);

const gcs = CONFIGS.map(c => { const gc = createGameCube({ console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts'), mod: c.mod, adapters: c.adapters, front: false }); gc.reset(); gc.adapt(c.adapters); gc.show('disc', true); return gc; }), info = gcs[0].info, GROUPS = Object.keys(read('parts').groups), groupNames = read('parts').groups;
/** What plugs in at the front, on top of any of the four consoles. Each has a bit of its own, kept in bits 8 and up of a part's `configs`. A fifth model holds them, so that nothing here hides the console behind it. */
const PLUGS = [/^controller(?!-port)/, /^wavebird/, /^memory-card-a/, /^memory-card-b/], plugOf = (id) => info[id].group === 'front-plugs' ? PLUGS.findIndex(p => p.test(id)) : -1;
const plugged = createGameCube({ console: read('console'), picoloader: read('picoloader-parts'), parts: read('parts'), extras: ['controller', 'wavebird', 'memory-card-a', 'memory-card-b'] }); plugged.reset(); plugged.attach(plugged.extras);
const pose = (gc, t) => { gc.explode(t); gc.root.updateMatrixWorld(true); }, r5 = (x) => Math.round(x * 1e5) / 1e5 || 0;
const shown = (o, root) => { for (; o && o !== root; o = o.parent) if (!o.visible) return false; return !!o; };

/** Print is made of thin strokes, two triangles each. From afar, one thinner than a pixel breaks into dots, so give it a pixel's width, and leave out strokes too short to be read. */
function broaden(xyz, width, shortest) {
  const out = []; for (let i = 0; i < xyz.length; i += 18) {
    const q = xyz.slice(i, i + 18), P = (n) => q.slice(n * 3, n * 3 + 3), same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3; if (q.length < 18 || !same(P(0), P(3)) || !same(P(2), P(4))) { out.push(...q); continue; }
    const [a, b, c, d] = [P(0), P(1), P(2), P(5)], w = Math.hypot(...a.map((x, k) => x - d[k])), l = Math.hypot(...a.map((x, k) => x - b[k])); if (l < shortest && w < width) continue; const k = w < width ? (width / w - 1) / 2 : 0, grow = (p, o) => p.map((x, n) => x + (x - o[n]) * k), A = grow(a, d), D = grow(d, a), B = grow(b, c), C = grow(c, b); out.push(...A, ...B, ...C, ...A, ...C, ...D);
  } return out;
}

/** The triangles of one part by material, without the parts that sit on it, in the part's own space. */
function own(part) {
  const by = new Map(), inv = part.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  (function walk(o) { if (o !== part && (o.userData.part || !o.visible)) return;
    if (o.isMesh && o.geometry.attributes.position?.count) { const g = o.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count; m.multiplyMatrices(inv, o.matrixWorld); const flip = m.determinant() < 0, name = o.material.name; let l = by.get(name); if (!l) by.set(name, l = { xyz: [], two: o.material.side === THREE.DoubleSide, flat: !!o.material.userData.flat, N: g.attributes.normal ? [] : null });
      for (let i = 0; i < n; i += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) { const j = I ? I.getX(i + k) : i + k; v.fromBufferAttribute(P, j).applyMatrix4(m); l.xyz.push(v.x, v.y, v.z); } }
    for (const c of o.children) walk(c); })(part);
  return by;
}

// ---- parts, and which consoles they are in ----
const meshes = [], byHash = new Map(), parts = [], materials = [], matOf = (n) => { let i = materials.indexOf(n); if (i < 0) i = materials.push(n) - 1; return i; };
function meshFor(id, group, shapes) { // shapes: one Map per key
  const h = createHash('sha1'); for (const s of shapes) for (const [mat, l] of s) { h.update(mat); h.update(Int32Array.from(l.xyz, x => Math.round(x * 2000))); } h.update(group === 'case' || group === 'front' ? 'case' : ''); const k = h.digest('hex'); let i = byHash.get(k); if (i === undefined) { i = meshes.push({ id, group, shapes }) - 1; byHash.set(k, i); } return i;
}
const order = Object.keys(info).filter(id => !SKIP.test(id)), variants = new Map();
for (const id of order) for (let c = 0; c < (plugOf(id) < 0 ? 4 : 1); c++) {
  const extra = plugOf(id), gc = extra < 0 ? gcs[c] : plugged, o = gc.parts.get(id); if (!o || !gc.exists(id)) continue; pose(gc, 0); if (!shown(o, gc.root)) continue;
  const shapes = (BENDS.includes(id) ? KEYS : [0]).map(t => { pose(gc, t); return own(o); }); const at = [0, 1].map(t => { pose(gc, t); let up = o.parent; while (up !== gc.root && !up.userData.part) up = up.parent; const m = up.matrixWorld.clone().invert().multiply(o.matrixWorld), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return { p: p.toArray().map(r5), q: q.toArray().map(r5), up: up === gc.root ? null : up.userData.part }; });
  const mesh = [...shapes[0].values()].some(l => l.xyz.length) ? meshFor(id, info[id].group, shapes) : -1, key = JSON.stringify([id, mesh, at]); const v = variants.get(key); const bits = extra < 0 ? 1 << c : 15 | 256 << extra; if (v) v.configs |= bits; else variants.set(key, { id, mesh, at, configs: bits });
}
// parents come before their children, and otherwise parts keep the order of the list on the page
const all = [...variants.values()], placed = new Set(); const place = (v) => { if (placed.has(v)) return; placed.add(v); if (v.at[0].up) for (const u of all) if (u.id === v.at[0].up && u.configs & v.configs) place(u); parts.push(v); }; all.forEach(place);
for (const v of parts) { v.parents = [0, 1, 2, 3].map(c => v.configs >> c & 1 && v.at[0].up ? parts.findIndex(u => u.id === v.at[0].up && u.configs >> c & 1) : -1); const s = [...new Set(v.parents.filter((_, c) => v.configs >> c & 1))]; if (s.length > 1) throw new Error(`${v.id} hangs on a part that differs between consoles`); v.parent = s[0]; }
console.log(`${took()}  ${parts.length} parts, ${meshes.length} different shapes`);

// ---- what comes off first ----
const word = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n, lower = (s) => /^.[A-Z0-9]/.test(s) || /^[A-Z][a-z]*[A-Z]/.test(s) || /^\w+ (Speed|Port|Boy)\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const tears = gcs.map(gc => { gc.reset(); gc.show('disc', false); gc.root.updateMatrixWorld(true); return createTeardown(gc); });
for (const v of parts) { const c = [0, 1, 2, 3].find(c => v.configs >> c & 1), t = tears[c]; let list = []; if (t.can(v.id)) list = t.before(v.id); const screws = list.filter(k => k.startsWith('screw')), rest = list.filter(k => !k.startsWith('screw')).map(k => `the ${lower(info[k].name)}`); if (screws.length) rest.push(`${word(screws.length)} screw${screws.length > 1 ? 's' : ''}`); v.first = rest.length ? `${rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest.at(-1)}` : rest[0]}` : ''; }

// ---- shapes: simplify, normals, strips ----
const NRM = [], nrmAt = new Map(), nrm = (x, y, z, turn) => { const top = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), q = [x, y, z].map(v => Math.round(v / top * turn)), k = `${turn},${q}`; let i = nrmAt.get(k); if (i === undefined) { i = NRM.length / 3; nrmAt.set(k, i); const l = Math.hypot(...q) || 1; NRM.push(...q.map(v => Math.round(v / l * 16384))); } return i; };
let before = 0; const after = [0, 0, 0, 0, 0], sent = [0, 0, 0, 0, 0], split = [0, 0, 0, 0, 0];
for (const m of meshes) {
  const pts = [], pAt = new Map(), morph = m.shapes.length > 1, corners = LODS.map(() => [[], []]), mats = [...m.shapes[0].entries()].filter(([, l]) => l.xyz.length); m.keysN = morph ? m.shapes.map(() => []) : null; m.keysP = m.shapes.map(() => []);
  const point = (id, all) => { let i = pAt.get(id); if (i === undefined) { i = m.keysP[0].length / 3; pAt.set(id, i); all.forEach((q, k) => m.keysP[k].push(...q)); } return i; };
  // the case is one solid in two colours, outside and inside. Made simpler apart, the two would drift away from each other along their shared edge, which shows as dots
  const PAIR = ['shell', 'shellInner'], pair = !RAW && !morph && m.group === 'case' && PAIR.map(n => mats.find(([k]) => k === n)?.[1].xyz); let whole = null; const halves = []; if (pair && pair[0] && pair[1]) { const xyz = pair.flat(); whole = seal(weld(xyz, undefined, Uint8Array.from({ length: xyz.length / 9 }, (_, i) => +(i >= pair[0].length / 9)))); }
  const half = (lod, mat, drop, error) => { const s = halves[lod] ||= simplify(dropSmall(whole, drop), error), k = PAIR.indexOf(mat); return { p: s.p, t: s.t.filter((_, c) => s.m[c / 3 | 0] === k) }; };
  for (const [mat, l] of mats) {
    before += l.xyz.length / 9; const /* the controllers' own mesh does not quite meet along its seams */ loose = m.group === 'front-plugs', joined = whole && PAIR.includes(mat), base = RAW || l.flat || morph || joined ? weld(l.xyz) : loose ? seal(weld(l.xyz, .02), .03) : seal(weld(l.xyz)), colour = matOf(mat), batch = (m.group === 'case' || m.id === 'front-panel') && (CASE.has(mat) || ON_CASE.has(mat)) || CASE.has(mat) ? 1 : 0;
    const same = morph && m.shapes.map(s => { const x = s.get(mat).xyz; if (x.length !== l.xyz.length) throw new Error(`${m.id} changes its triangles as it bends`); return x; }), where = morph && (() => { const w = new Map(); for (let i = 0; i < l.xyz.length; i += 3) { const k = [0, 1, 2].map(a => Math.round(l.xyz[i + a] / 1e-3)).join(); if (!w.has(k)) w.set(k, i); } return w; })();
    // print is lifted clear of how far the surface under it may have moved
    LODS.forEach((L, lod) => { const inside = INSIDE.test(m.id); if (inside) L = { ...L, ...ROUGH[lod] }; else if (m.group === 'front-plugs' && !l.flat && !morph) L = { ...L, ...ROUND[lod] }; if (m.id === 'controller-back') L = { ...L, ...SEAMS[lod] };
      const named = NAMED.has(m.group) && !inside, thick = lod && l.flat && named && !morph ? weld(broaden(l.xyz, lod === 1 ? .62 : 1.2, lod === 1 ? .8 : 2)) : base;
      let s = RAW ? base.t.length > 180000 ? simplify(base, .02) /* a table holds 65,535 points */ : { p: base.p, t: base.t } : joined ? half(lod, mat, L.drop, SCANNED[lod]) : simplify(dropSmall(thick, l.flat ? (lod === 1 && !named ? 1.8 : L.print) : L.drop), l.flat && named ? [.05, .1, .2][lod] : m.group === 'case' ? (m.id === 'jewel' || m.id === 'disc-lid' ? ROUND_EDGE : SCANNED)[lod] : lod === 1 && (m.group === 'front' || m.id === 'disc') ? .2 : L.error, lod && l.flat && !named ? 1 : 40); let t = [...s.t]; const N0 = [normals(s)];
      if (morph) for (let k = 1; k < KEYS.length; k++) { const p = Float64Array.from(s.p); for (let v = 0; v < p.length; v += 3) { const i = where.get([0, 1, 2].map(a => Math.round(s.p[v + a] / 1e-3)).join()); for (let a = 0; a < 3; a++) p[v + a] = same[k][i + a]; } N0.push(normals({ p, t: s.t })); (s.poses ||= [s.p]).push(p); }
      const poses = s.poses || [s.p], lift = l.flat ? RAW ? .06 : [.06, .22, .4][lod] : 0;
      t.forEach((v, c) => { const q = poses.map((p, k) => [0, 1, 2].map(a => p[v * 3 + a] + N0[k][c * 3 + a] * lift)), pid = q[0].map(x => Math.round(x * 2000)).join(), P = point(pid, q); let n; if (morph) { const d = N0.map(N => [N[c * 3], N[c * 3 + 1], N[c * 3 + 2]]), k = d.flat().map(x => Math.round(x * 12)).join();   /* cables are thin and round, so about 5 degrees is enough */ m.nAt ||= new Map(); n = m.nAt.get(k); if (n === undefined) { n = m.nAt.size; m.nAt.set(k, n); d.forEach((x, k) => m.keysN[k].push(...x.map(y => Math.round(y * 16384)))); } } else n = nrm(N0[0][c * 3], N0[0][c * 3 + 1], N0[0][c * 3 + 2], L.turn);
        corners[lod][batch].push([P, n, colour, 1, l.flat]); });
      if (l.two && !l.flat && !morph) { const L2 = corners[lod][batch], at = L2.length - t.length; for (let c = at, e = L2.length; c < e; c += 3) for (const k of [0, 2, 1]) { const [P, n, col] = L2[c + k]; L2.push([P, nrm(...[0, 1, 2].map(a => -NRM[n * 3 + a] / 16384), L.turn), col, 1, l.flat]); } }   // both sides of thin things can be seen
    });
  }
  // the box around it, and 16-bit positions within that box
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const P of m.keysP) P.forEach((x, i) => { b[i % 3] = Math.min(b[i % 3], x); b[i % 3 + 3] = Math.max(b[i % 3 + 3], x); }); m.mid = [0, 1, 2].map(a => (b[a] + b[a + 3]) / 2); m.half = [0, 1, 2].map(a => (b[a + 3] - b[a]) / 2); m.scale = Math.max(...m.half) / 32000; m.q = m.keysP.map(P => P.map((x, i) => Math.round((x - m.mid[i % 3]) / m.scale)));
  m.corners = corners;
  if (m.keysP[0].length / 3 > 65535) throw new Error(`${m.id} has too many points`);
}
for (const m of meshes) if (m.keysN && m.keysN[0].length / 3 > 65535) throw new Error(`${m.id} has too many normals`);   // only cables look theirs up by number
// ---- what nobody can ever see: the case is made of slabs that overlap a little, and chips stand on a board. Draw each part by itself from many directions; what never shows then is buried in the part, however far the console is apart ----
const SKY = `${HERE}/build-bake/sky`; if (!RAW) { execFileSync('cc', ['-O3', '-ffast-math', '-o', SKY, `${HERE}/tools/sky.c`, '-lm']); const VIEWS = 600, jobs = meshes.filter(m => m.q.length === 1).flatMap(m => [0, 1, 2].map(lod => [m, lod])); let buried = 0, of = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.pop());) { const [m, lod] = j, all = m.corners[lod].flat(), n = all.length / 3; if (n < 40) continue; const xyz = new Float32Array(all.length * 3); all.forEach(([P], c) => { for (let a = 0; a < 3; a++) xyz[c * 3 + a] = m.keysP[0][P * 3 + a]; });
    const kept = `${HERE}/build-bake/sky-${createHash('sha1').update(xyz).update(readFileSync(`${HERE}/tools/sky.c`)).update(String(VIEWS)).digest('hex')}`; if (!existsSync(kept)) { writeFileSync(`${kept}.in`, xyz); await promisify(execFile)(SKY, [`${kept}.in`, kept, String(VIEWS)]); rmSync(`${kept}.in`); }
    // a triangle under a few pixels in size may fall between them, so it goes only when everything it touches has gone
    const seen = readFileSync(kept), big = 1022 / 2 / Math.hypot(...m.half), size = (f) => { const [a, b, c] = [0, 1, 2].map(k => xyz.subarray((f * 3 + k) * 3, (f * 3 + k) * 3 + 3)), u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 * big * big; };
    const state = Uint8Array.from({ length: n }, (_, f) => seen[f] ? 1 : size(f) >= 6 ? 0 : 2), shows = new Set(); for (let f = 0; f < n; f++) if (state[f] === 1) for (let k = 0; k < 3; k++) shows.add(all[f * 3 + k][0]);
    const stays = (f) => state[f] === 1 || (state[f] === 2 && [0, 1, 2].some(k => shows.has(all[f * 3 + k][0]))); let at = 0; m.corners[lod] = m.corners[lod].map(cs => { const from = at; at += cs.length / 3; return cs.filter((_, c) => stays(from + (c / 3 | 0))); }); of += n; buried += n - m.corners[lod].flat().length / 3; } }));
  console.log(`${took()}  buried inside parts, and left out: ${buried} of ${of} triangles`); }
// ---- what can be seen from outside: draw everything from many directions and note which triangles show. A few pixels of a large triangle, seen through a crack, do not count. With the lid shut and open, bare and with everything fitted ----
if (RAW) { for (const v of parts) v.seen = 3; for (const m of meshes) { m.corners = [m.corners[0], [[], []], [[], []], [[], []], [[], []]]; m.hidden = [m.corners[0], [[], []]]; } } else { for (const v of parts) v.seen = 0; const VIEWS = 1500, run = promisify(execFile), sky = SKY; const sum = (a) => a.reduce((x, y) => x + y, 0);
  const look = async (lod) => { for (const m of meshes) m.out = [0, 1].map(b => new Uint8Array(m.corners[lod][b].length / 3));
    await Promise.all([[0, 0], [0, 1], [3, 0], [3, 1], [0, 0, 1]].map(async ([c, lid, extra]) => { const gc = extra ? plugged : gcs[c]; pose(gc, 0); gc.lid(lid); gc.root.updateMatrixWorld(true); const xyz = [], who = [], v = new THREE.Vector3();
      parts.forEach((q, i) => { if (!(q.configs >> c & 1) || q.mesh < 0 || q.id === 'disc' || (q.configs > 255 && !extra)) return; const M = gc.parts.get(q.id).matrixWorld, m = meshes[q.mesh]; m.corners[lod].forEach((cs, b) => cs.forEach(([P], n) => { v.fromArray(m.keysP[0], P * 3).applyMatrix4(M); xyz.push(v.x, v.y, v.z); if (n % 3 === 2) who.push([i, b, (n - 2) / 3]); })); });
      const pts = Float32Array.from(xyz), kept = `${HERE}/build-bake/sky-${createHash('sha1').update(pts).update(readFileSync(`${HERE}/tools/sky.c`)).update(String(VIEWS)).digest('hex')}`;   // the slow part, so remember the answer
      if (!existsSync(kept)) { writeFileSync(`${kept}.in`, pts); await run(sky, [`${kept}.in`, kept, String(VIEWS)]); rmSync(`${kept}.in`); }
      const seen = readFileSync(kept);
      who.forEach(([i, b, f], t) => { if (extra && parts[i].configs < 256) return; if (seen[t] >= (lod === 1 ? 5 : 3)) { meshes[parts[i].mesh].out[b][f] = 1; if (lod === 1) parts[i].seen |= extra ? 3 : 1 << lid; } }); }));
    for (const m of meshes) { const part = (seen) => m.corners[lod].map((cs, b) => cs.filter((_, c) => (m.id === 'disc' || !!m.out[b][c / 3 | 0]) === seen)); m.corners.push(part(true)); (m.hidden ||= [])[lod] = part(false); }
    console.log(`${took()}  seen from outside, ${lod ? 'far' : 'near'}: ${sum(meshes.map(m => sum(m.out.map(sum))))} of ${sum(meshes.map(m => sum(m.corners[lod].map(c => c.length / 3))))} triangles`); };
  // ---- shade: darken seams, vents and sockets. The graphics chip never makes a normal length 1 again, so a shorter one means less light, for free ----
  const jobs = [], urls = { three: pathToFileURL(`${src}/node_modules/three/build/three.module.js`).href, bvh: pathToFileURL(`${src}/node_modules/three-mesh-bvh/build/index.module.js`).href };
  for (const m of meshes) if (m.q.length === 1) for (const B of m.corners) { const xyz = [], at = [], n = [], who = new Map(); for (const cs of B) for (const c of cs) if (!c[4]) for (let a = 0; a < 3; a++) xyz.push(m.keysP[0][c[0] * 3 + a]); if (!xyz.length) continue;
    for (const cs of B) for (const c of cs) { const k = `${c[0]},${c[1]}`; let l = who.get(k); if (!l) { who.set(k, l = []); for (let a = 0; a < 3; a++) { at.push(m.keysP[0][c[0] * 3 + a]); n.push(NRM[c[1] * 3 + a]); } } l.push(c); } jobs.push({ who: [...who.values()], xyz: Float32Array.from(xyz), at: Float32Array.from(at), n: Float32Array.from(n) }); }
  const teams = Array.from({ length: 6 }, () => []), busy = teams.map(() => 0); for (const j of jobs.sort((a, b) => b.at.length - a.at.length)) { const k = busy.indexOf(Math.min(...busy)); teams[k].push(j); busy[k] += j.at.length; }
  await Promise.all(teams.map(async (t) => { const got = await new Promise((done, fail) => new Worker(new URL('shade.mjs', import.meta.url), { workerData: { ...urls, jobs: t.map(({ xyz, at, n }) => ({ xyz, at, n })) } }).once('message', done).once('error', fail)); t.forEach((j, i) => j.who.forEach((l, k) => { for (const c of l) c[3] = Math.round(Math.max(.3, Math.min(1, got[i][k] * 1.08)) * 12) / 12; })); }));
  console.log(`${took()}  shaded ${jobs.reduce((n, j) => n + j.at.length / 3, 0)} corners`);
  await look(1); await look(0); for (const m of meshes) { const [near, far, coarse, outside, close] = m.corners; m.corners = [near, far, outside, coarse, close]; } }

// Each list is a row of groups, each a display list of its own that starts on 32 bytes. Corners of stiff parts carry their normal along (3 bytes): looking it up in a table would cost the graphics chip a trip to memory for nearly every corner. Points are numbered in the order they are used, for the same reason. What can be seen from outside is a part of the fuller version, and is stored only once: the fuller list begins with it and goes on with what is hidden, and the two share one table of points in the same order
for (const m of meshes) {
  const morph = m.q.length > 1, own = [0, 1, 1, 3, 0], tables = m.corners.map(() => new Map()), lists = []; m.points = m.corners.map(() => morph ? null : []); if (!morph) m.points = own.map(l => m.points[l]);
  for (const lod of [4, 0, 2, 1, 3]) lists[lod] = ((B, first) => { const at = tables[own[lod]], num = (P) => { if (morph) return P; let i = at.get(P); if (i === undefined) { i = at.size; at.set(P, i); m.points[lod].push(...m.q[0].slice(P * 3, P * 3 + 3)); } return i; };
    return B.map((cs, b) => { const out = [], G = [], mm = new Float64Array(cs.length * 3); cs.forEach(([P], c) => { for (let a = 0; a < 3; a++) mm[c * 3 + a] = m.q[0][P * 3 + a] * m.scale + m.mid[a]; });
      const sets = !cs.length ? [] : morph ? [{ tris: Array.from({ length: cs.length / 3 }, (_, i) => i), axis: [0, 1, 0], near: 0, cos: 0, sin: 1, mid: m.mid, radius: 1e6 }] : groups(mm), small = (n, k) => [0, 1, 2].map(a => Math.max(-127, Math.min(127, Math.round(NRM[n * 3 + a] / 256 * k))));
      for (const g of sets) { const mine = g.tris.flatMap(f => [f * 3, f * 3 + 1, f * 3 + 2]), ids = new Map(), key = mine.map(c => { const [P, n, col, dim] = cs[c], k = `${P},${morph ? n : small(n, dim)},${col}`; let i = ids.get(k); if (i === undefined) ids.set(k, i = ids.size); return i; }), s = RAW ? { strips: [], loose: mine.map((_, i) => i) } : strips(key), from = out.length; let corners = 0;
        const vert = (i) => { const [P0, n, col, dim] = cs[mine[i]], P = num(P0); corners++; if (morph) out.push(P >> 8, P & 255, n >> 8, n & 255, col); else out.push(P >> 8, P & 255, ...small(n, dim).map(x => x & 255), col); };
        for (const x of s.strips) for (let i = 0; i < x.length - 2; i += 65000) { const part = x.slice(i, i + 65002); out.push(0x98, part.length >> 8, part.length & 255); part.forEach(vert); } for (let i = 0; i < s.loose.length; i += 60000) { const part = s.loose.slice(i, i + 60000); out.push(0x90, part.length >> 8, part.length & 255); part.forEach(vert); }
        while (out.length % 32) out.push(0); G.push({ ...g, bytes: out.length - from, count: g.tris.length, corners }); sent[lod] += corners; split[lod]++; }
      const start = first?.[b]; if (start) { sent[lod] += start.groups.reduce((n, g) => n + g.corners, 0); split[lod] += start.groups.length; }
      const tris = cs.length / 3 + (start?.tris || 0); after[lod] += tris; return { bytes: start ? start.bytes.concat(out) : out, tris, groups: start ? [...start.groups, ...G] : G, start }; }); })(lod < 2 ? m.hidden[lod] : m.corners[lod], lod < 2 ? lists[lod ? 2 : 4] : null);
  m.lists = lists; m.corners = m.hidden = null;
}
console.log(`${took()}  ${before | 0} triangles became ${after[0]} near and ${after[1]} far (${after[2]} outside, ${after[4]} close) and ${after[3]} coarse; ${split.join('/')} groups, ${sent.map((n, i) => (n / after[i]).toFixed(2)).join('/')} corners a triangle; ${NRM.length / 3} normals, ${materials.length} materials`);

// ---- write ----
const hex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k)), css = (col) => { const c = new THREE.Color(col).getHexString(); return hex(`#${c}`); };
const palettes = Object.values(CASES).map((c, ci) => { gcs[0].colour(Object.keys(CASES)[ci]); return materials.flatMap(n => { const m = gcs[0].materials[n], base = `#${m.color.getHexString()}`; let rgb = hex(base), shell = hex(`#${gcs[0].materials.shell.color.getHexString()}`), metal = m.metalness; if (n === 'emboss') rgb = mix(shell, [0, 0, 0], .3); else if (n === 'seam') rgb = mix(shell, [0, 0, 0], .62); else if (n === 'embossDark') rgb = [16, 16, 18]; if (metal > .5) rgb = rgb.map(x => Math.round(x * .6)); const shine = n === 'shell' && metal > .5 ? 90 : metal > .5 ? 215 : Math.round(Math.max(3, (1 - m.roughness) ** 1.3 * 170)); return [...rgb, m.userData.flat && metal < .5 ? 0 : shine]; }); });
const chunks = []; let size = 0; const put = (b, align = 4) => { const pad = (align - size % align) % align; if (pad) { chunks.push(Buffer.alloc(pad)); size += pad; } const at = size; chunks.push(b); size += b.length; return at; };
const i16 = (a) => { const b = Buffer.alloc(a.length * 2); a.forEach((x, i) => b.writeInt16BE(Math.max(-32768, Math.min(32767, x)), i * 2)); return b; }, words = (...a) => { const b = Buffer.alloc(a.length * 4); a.forEach((x, i) => x instanceof Array ? b.writeFloatBE(x[0], i * 4) : b.writeInt32BE(x | 0, i * 4)); return b; }, f = (x) => [x];
const texts = new Map(), str = (s) => { s ||= ''; if (!texts.has(s)) texts.set(s, put(Buffer.from(`${s.normalize('NFC').replace(/[’]/g, "'").replace(/[–—]/g, '-')}\0`, 'latin1'), 1)); return texts.get(s); };
put(Buffer.alloc(96));
const palAt = palettes.map(p => put(Buffer.from(p), 32)), palNames = Object.values(CASES).map(c => str(c.name)), groupAt = GROUPS.map(g => str(groupNames[g]));
for (const m of meshes) { m.pAt = m.q.length > 1 ? m.q.map(q => put(i16(q), 32)) : [0]; m.nAt3 = m.keysN ? m.keysN.map(n => put(i16(n), 32)) : [0]; for (const B of [m.lists[0], m.lists[1], m.lists[3]]) for (const l of B) { if (l.bytes.length) l.at = put(Buffer.from(l.bytes), 32); if (l.start?.bytes.length) l.start.at = l.at; } m.lAt = m.lists.map(B => B.map(l => l.at || 0)); const done = new Map(); m.oAt = m.points.map(p => { if (!p) return m.pAt[0]; if (!done.has(p)) done.set(p, put(i16(p), 32)); return done.get(p); }); for (const B of [m.lists[0], m.lists[1], m.lists[3]]) for (const l of B) { l.groupsAt = put(words(...l.groups.flatMap(g => [g.bytes, g.count, g.corners, ...g.axis.map(f), f(g.near), f(g.cos), f(g.sin), ...g.mid.map(f), f(g.radius)]))); if (l.start) l.start.groupsAt = l.groupsAt; } m.gAt = m.lists.map(B => B.map(l => l.groupsAt)); }
for (const v of parts) { v.t = [str(v.id), str(info[v.id].name), str(info[v.id].text), str(v.first)]; }
const keyAt = put(words(...KEYS.map(f)));
for (const m of meshes) { m.kAt = m.q.length > 1 ? put(words(...m.pAt, ...m.nAt3)) : 0; }
const meshAt = put(Buffer.concat(meshes.map(m => words(f(m.scale), ...m.mid.map(f), ...m.half.map(f), m.pAt[0], m.keysP[0].length / 3, m.nAt3[0], m.keysN ? m.keysN[0].length / 3 : 0, m.kAt, ...m.lists.flatMap((B, l) => [m.oAt[l], m.points[l] ? m.points[l].length / 3 : m.keysP[0].length / 3, ...B.flatMap((x, b) => [m.lAt[l][b], x.bytes.length, x.tris, m.gAt[l][b], x.groups.length])])))));
const partAt = put(Buffer.concat(parts.map(v => words(v.mesh, v.parent, v.configs, GROUPS.indexOf(info[v.id].group), v.seen, ...v.t, ...v.at[0].p.map(f), ...v.at[1].p.map(f), ...v.at[0].q.map(f)))));
const lists = put(words(...palAt, ...palNames)), groupList = put(words(...groupAt));
const head = words(0x47435833, size, meshes.length, meshAt, parts.length, partAt, 0, 0, palettes.length, lists, materials.length, GROUPS.length, groupList, KEYS.length, keyAt, materials.indexOf('led'), materials.indexOf('lamp'), materials.indexOf('ledLink'), materials.indexOf('ledData'), materials.indexOf('ledGreen')); head.copy(chunks[0]);
const file = Buffer.concat(chunks); if (RAW) { writeFileSync(`${HERE}/build-bake/reference.bin`, file); console.log(`${took()}  build-bake/reference.bin`); process.exit(); }
mkdirSync(`${HERE}/data`, { recursive: true }); writeFileSync(`${HERE}/data/model.bin`, file);
for (const s of texts.keys()) for (const ch of s) if (ch.charCodeAt(0) > 255 && !'’–—'.includes(ch)) console.log(`No letter for "${ch}" in: ${s}`);
writeFileSync(`${HERE}/data/source.json`, `${JSON.stringify({ commit, date: git('show', '-s', '--format=%cs', commit).toString().trim(), triangles: { source: before | 0, near: after[0], far: after[1], outside: after[2], coarse: after[3], close: after[4] }, parts: parts.length, bytes: file.length }, null, 1)}\n`);
const top = (lod) => meshes.map(m => [m.id, m.lists[lod].reduce((n, l) => n + l.tris, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x.join(' ')).join(', ');
console.log(`${took()}  data/model.bin is ${(file.length / 1024).toFixed(0)} KB\n  most triangles, near: ${top(0)}\n  most triangles, outside: ${top(2)}\n  most triangles, coarse: ${top(3)}`);
