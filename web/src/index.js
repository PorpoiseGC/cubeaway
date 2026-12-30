// The whole console as one Three.js group. Every part is a named group you can move, hide or highlight. See README.md.
import * as THREE from 'three';
import { materials, setCase, setKit, CASES, KITS } from './materials.js';
import { buildShell } from './shell.js';
import { buildBoard } from './board.js';
import { buildShields, buildHeatsink, buildPliers, bendTab } from './shields.js'; import { buildTray, putWorld } from './tray.js'; export { TRAY } from './tray.js';
import { buildFan, buildRegulator, powerLead } from './power.js';
import { buildDrive, buildDisc } from './drive.js';
import { buildFront } from './front.js';
import { buildPicoLoader, cables } from './picoloader.js'; import { createFlex } from './flex.js';
import { buildAdapters, ADAPTERS } from './adapters.js'; import { buildGameBoyPlayer } from './gbplayer.js'; export { ADAPTERS };
import { buildControllers, cordPath, PADS, LOW } from './controller.js'; import { CORD } from './padinside.js'; import { buildCards, CARDS } from './memcard.js'; export { CARDS };
import { assemble, band, wire } from './kit.js'; import { LID } from './lid.js'; export { LID, swing, pressed } from './lid.js';
export { CASES, KITS };
export { createProcedure, PACE } from './procedure.js';
export { make, addTrees } from './making.js'; export { createTeardown } from './teardown.js'; export { clearView, sight, blend, accelerate } from './view.js';
/** What plugs in at the front: every part of each, starting with the one that goes into the console. */
export const EXTRAS = { controller: ['controller-plug', 'controller', 'controller-cable'], wavebird: ['wavebird-receiver', 'wavebird'], 'memory-card-a': ['memory-card-a'], 'memory-card-b': ['memory-card-b'] };
/** From drive screw 2's hole to the storage hole on the side of the soldered mount. */
export const STORED = [-0.6, 10.3, -24.8];

export const shapes = (parts) => Object.fromEntries(Object.entries(parts).map(([id, p]) => [id, p.shape()]));
/** Every part of the console itself, and the tools for the guide. */
export const everyday = (D) => ({ ...buildShell(D), ...buildShields(D), ...buildHeatsink(D), ...buildBoard(D), ...buildFan(D), ...buildRegulator(D), ...buildDrive(D), ...buildDisc(D), ...buildFront(D), ...buildAdapters(D), ...buildTray(), ...buildPliers() });
/** The parts nobody needs to see at first, in short slices. */
export function* seldom(D, front = true) { const late = yield* buildGameBoyPlayer(D); yield; if (front) { Object.assign(late, yield* buildControllers(D)); yield; Object.assign(late, buildCards(D)); yield; } return late; }

/**
 * createGameCube({ console, picoloader, parts, colour, mod, adapters })
 *   console, picoloader, parts: the contents of data/console.json, data/picoloader-parts.json and data/parts.json. picoloader is optional.
 *   revision: 'DOL-001', 'DOL-001-late', 'DOL-101' or 'DOL-002'.
 *   colour: 'indigo', 'black', 'platinum' or 'spice'.   mod: 'none', 'laserbear', 'solder' or 'solderless'.
 *   extras: any of 'controller', 'wavebird', 'memory-card-a' and 'memory-card-b'. front: false leaves these out of the model for good, which builds much faster.
 *   later: true returns sooner, without the Game Boy Player, controllers and cards. Call step() until it returns false to build them bit by bit. Asking for one of them before that builds the rest at once. onWhole() is called when they are in.
 *   made: shapes that a worker has already built, from make() in making.js. Nothing slow is left to do then. With later: true its `late` may be filled in afterwards, before step() is called.
 *   adapters: any of 'sd2sp2', 'eth2sp1' and 'gbplayer'. With the last one the console stands higher: see lift.
 */
export function createGameCube({ console: D, picoloader: P, parts: info, colour = 'indigo', mod = 'none', adapters = [], extras = [], front = true, later = false, revision = 'DOL-001', made = null }) {
  const M = materials(colour), root = new THREE.Group(); root.name = 'gamecube'; const parts = new Map(), home = new Map();
  const early = made?.parts || shapes(everyday(D)); for (const p of Object.values(early)) root.add(assemble(p, M));
  const m = P && { flexes: Object.fromEntries(cables(D, P).map(([id, board, route]) => [id, createFlex(id, board, M, route, made?.sheets[id])])) }; if (m) { for (const p of Object.values(made?.mods || shapes(buildPicoLoader(D, P)))) root.add(assemble(p, M)); for (const f of Object.values(m.flexes)) root.add(f); }
  // things nobody needs to see at first, built in slices. They join the model all together at the end
  let whole = false, padEnd = null, apart = 0; const more = (function* () {
    let late = made?.late; if (!late) { const list = yield* seldom(D, front); late = {}; for (const [id, p] of Object.entries(list)) { late[id] = p.shape(); yield; } }
    const objects = Object.values(late).map(p => assemble(p, M));
    if (front) { const o = objects.find(o => o.name === 'controller'); o.updateMatrixWorld(true); padEnd = o.getObjectByName('controller-board').worldToLocal(new THREE.Vector3(PADS.controller[0], LOW + CORD, PADS.controller[1] - 41)); }
    for (const o of objects) { root.add(o); if (later) o.visible = false; o.traverse(k => { const id = k.userData.part; if (!id || parts.has(id)) return; parts.set(id, k); home.set(id, k.position.clone()); const e = apart && info?.parts?.[id]?.explode; if (e) api.place(id, { move: e.map(q => q * apart) }); }); } whole = true; if (later) api.onWhole?.();
  })(), finish = () => { while (!whole) more.next(); }; if (!later) finish();
  // the ribbon to the front board follows the front panel wherever it goes
  const ribbon = new THREE.Group(), rm = new THREE.Mesh(new THREE.BufferGeometry(), M.ribbon), ends = new THREE.Mesh(new THREE.BufferGeometry(), M.blueInk); ribbon.name = 'front-ribbon'; ribbon.userData.part = 'front-ribbon'; rm.name = 'front-ribbon:ribbon'; ends.name = 'front-ribbon:blueInk'; rm.castShadow = rm.receiveShadow = true; ribbon.add(rm, ends); root.add(ribbon);
  for (const n of ['lead', 'lead-low']) root.getObjectByName(n).userData.part = undefined; // two shapes of the same cable
  root.traverse(o => { if (o.userData.part && !parts.has(o.userData.part)) { parts.set(o.userData.part, o); home.set(o.userData.part, o.position.clone()); } });

  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  function updateRibbon() {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), f = parts.get('front-panel'), b = parts.get('motherboard'), h = home.get('front-panel'), toRoot = (o, p, hp) => p.sub(hp).applyMatrix4(o.matrixWorld).applyMatrix4(inv), hb = home.get('motherboard');
    const a = toRoot(b, v(-1, 32.8, 55.3), hb), a2 = toRoot(b, v(-1, 42, 55.3), hb), c = toRoot(f, v(-1, 53.1, 61.2), h), c2 = toRoot(f, v(-1, 46.5, 60.4), h), d = a.distanceTo(c), slack = Math.max(0, 46 - d) * 0.5; a2.sub(a).setLength(6 + slack * 0.35).add(a); c2.sub(c).setLength(6 + slack * 0.35).add(c);
    const q = new THREE.CubicBezierCurve3(a, a2, c2, c).getPoints(30).map(p => p.toArray()); rm.geometry.dispose(); rm.geometry = band(q, 13.4, 0.25); ends.geometry.dispose(); ends.geometry = band(q.slice(4, 27).map(p => [p[0] + 1.6, p[1], p[2]]), 1.2, 0.36); updateLead(); updateCord(); doors();
  }
  // the red and black lead from the power inlet bends to follow the fan assembly when that is moved aside
  const lead = new THREE.Group(), reds = [M.wireRed, M.wireBlack].map(m => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.name = `power-lead:${m.name}`; o.castShadow = o.receiveShadow = true; lead.add(o); return o; }); lead.name = lead.userData.part = 'power-lead'; root.add(lead); parts.set('power-lead', lead); home.set('power-lead', v(0, 0, 0)); let leadKey = '';
  function updateLead() {
    const o = parts.get('fan-assembly'), hf = home.get('fan-assembly'), key = [...o.position.toArray(), ...o.quaternion.toArray()].map(n => n.toFixed(3)).join(); if (key === leadKey) return; leadKey = key; const m = new THREE.Matrix4().compose(o.position, o.quaternion, v(1, 1, 1)), moved = o.position.distanceTo(hf) > 0.01 || Math.abs(o.quaternion.w) < 0.99999, path = powerLead(D), N = path.length;
    const pts = path.map((p, i) => { const r = v(...p); if (!moved || i > 5) return r; return r.sub(hf).applyMatrix4(m); }), use = moved ? [...pts.slice(0, 2), ...pts.slice(6)] : pts, side = (s) => use.map((p, i) => { const k = moved ? i / (use.length - 1) * (N - 1) : i, a = k < 5 ? [1, 0, 0] : [0, 0, 1]; return [p.x + a[0] * s, p.y, p.z + a[2] * s]; });
    reds.forEach((o, i) => { o.geometry.dispose(); o.geometry = wire(side(i ? 1 : -1 + 0.2), 0.7, 110); });
  }

  // the controller's cable runs from its plug to its board, wherever they are. Controllers lie on the table, so they stay where they are when the console is raised or turned over
  const cord = new THREE.Mesh(new THREE.BufferGeometry(), M.rubber), cable = new THREE.Group(), free = new Set(['controller', 'wavebird']); cord.name = 'controller-cable:rubber'; cord.castShadow = cord.receiveShadow = true; cable.name = cable.userData.part = 'controller-cable'; cable.add(cord); root.add(cable); parts.set('controller-cable', cable); home.set('controller-cable', v(0, 0, 0)); root.updateMatrixWorld(true);
  const plugEnd = v(0, 0, 25.6); let cordKey = '';
  function updateCord() { if (!padEnd) return;
    if (!cable.visible) return; const ends = ['controller-plug', 'controller-board'].map(id => parts.get(id)); ends.forEach(o => o.updateWorldMatrix(true, false)); root.updateWorldMatrix(true, false); const key = [...ends, root].map(o => o.matrixWorld.elements.map(n => n.toFixed(2)).join()).join(); if (key === cordKey) return; cordKey = key;
    const [p, b] = ends, way = (o, d) => v(...d).transformDirection(o.matrixWorld), path = cordPath(plugEnd.clone().applyMatrix4(p.matrixWorld), way(p, [0, 0, 1]), padEnd.clone().applyMatrix4(b.matrixWorld), way(b, [0, 0, -1])), inv = root.matrixWorld.clone().invert(); cord.geometry.dispose(); cord.geometry = wire(path.map(q => v(...q).applyMatrix4(inv).toArray()), 1.9, 150);
  }
  const pin = () => { for (const id of padEnd ? free : []) { const o = parts.get(id), { move, turn } = offsets.get(id) || { move: [0, 0, 0], turn: [0, 0, 0] }; putWorld(o, home.get(id).clone().add(v(...move)), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn.map(THREE.MathUtils.degToRad)))); } };
  /** A card holds its door open, all the way until it is nearly out. */
  const doors = () => { if (padEnd) for (const [id, door] of Object.entries(CARDS)) { const o = parts.get(id), d = parts.get(door), far = o.position.distanceTo(home.get(id)); if (!o.visible) { if (d.userData.card) d.rotation.x = 0; d.userData.card = false; continue; } const k = THREE.MathUtils.smoothstep(30 - far, 0, 10); if (k > 0 || d.userData.card) d.rotation.x = Math.PI / 2 * k; d.userData.card = k > 0; } };

  // Things that only some versions of the console have. Taken out of the scene, not hidden, so nothing else can switch them back on.
  const some = []; root.traverse(o => { if (o.userData.rev) some.push([o, o.parent, (r) => o.userData.rev.includes(r)]); }); for (const [id, k] of [['port-av-digital', 'digital'], ['port-serial-2', 'serial2'], ['sd2sp2', 'serial2'], ['microsd', 'serial2']]) some.push([parts.get(id), parts.get(id).parent, (r) => D.revisions[r][k]]);

  const flap = parts.get('shield-tab').children.find(o => o.isMesh); flap.userData.bends = true; let bent = 0;
  let shade = colour; const kitShade = {};
  const has = (id) => { if (!parts.has(id)) finish(); const o = parts.get(id); if (!o) throw new Error(`No part called "${id}"`); return o; };
  // Parts that sit on the free end of a flex cable. They swing with it when the cable is routed.
  const RIDERS = { solder: ['flex', ['pico', 'pico-solder', 'mount', 'diode', 'screw-pico-1', 'screw-pico-2']], solderless: ['flex-solderless', ['module', 'mount-solderless', 'spacer', 'screw-module']], laserbear: ['flex-laserbear', ['board-laserbear', 'mount-laserbear', 'screw-laserbear']] }, rides = new Map(), offsets = new Map(), UP = v(0, 1, 0);
  if (m) for (const [f, ids] of Object.values(RIDERS)) for (const id of ids) rides.set(id, m.flexes[f]);
  const seat = (id) => { const o = parts.get(id), h = home.get(id), { move, turn } = offsets.get(id) || { move: [0, 0, 0], turn: [0, 0, 0] }, f = rides.get(id); o.rotation.set(...turn.map(THREE.MathUtils.degToRad)); o.position.set(h.x + move[0], h.y + move[1], h.z + move[2]);
    if (f) { const a = f.userData.tip(1), b = f.userData.tip(), q = new THREE.Quaternion().setFromAxisAngle(UP, b[2] - a[2]); o.position.sub(v(a[0], 0, a[1])).applyQuaternion(q).add(v(b[0], 0, b[1])).add(f.position); o.quaternion.premultiply(q); } };
  const tinted = new Map(), faded = new Map(), GHOST = new THREE.MeshStandardMaterial({ color: '#8a90a4', roughness: 0.9, transparent: true, opacity: 0.045, depthWrite: false });
  const api = {
    root, parts, materials: M, data: D, info: info?.parts || {}, flexes: m?.flexes || {}, mod,
    /** Move a part away from where it belongs, in mm and degrees. place(id) puts it back. */
    place(id, { move = [0, 0, 0], turn = [0, 0, 0] } = {}) { has(id); offsets.set(id, { move, turn }); seat(id); return parts.get(id); },
    /** Shape of the fitted flex cable. fold: 0 flat to 1 folded for the socket. route: 0 straight out to 1 around the corner. The Pico or module moves with it. only: the id of one cable, when the others are out of sight. */
    flex(pose, only) { for (const [id, f] of Object.entries(api.flexes)) if (!only || only === id) f.userData.pose(pose); for (const id of rides.keys()) seat(id); },
    /** The flap at the corner of the top shield, which is bent to let the cable out: 0 as it was made to 1 bent outward. */
    bend(t) { if (t !== bent) bendTab(flap, bent = t); },
    show(id, on = true) { has(id).visible = on; },
    home: (id) => { has(id); return home.get(id).clone(); },
    /** How far open the lid is, 0 to 1. The damper wheel turns with it. For natural movement, feed it swing() from src/lid.js. */
    lid(t) { const a = -t * LID.angle * Math.PI / 180; has('disc-lid').rotation.x = a; has('lid-damper').rotation.x = -a * (LID.arc + 1) / LID.wheel; },
    /** Take everything apart along the directions in parts.json. t is 0 to 1. */
    explode(t) { apart = t; api.fit(api.mod); for (const [id, o] of parts) { const e = info?.parts?.[id]?.explode; if (e) { api.place(id, { move: e.map(q => q * t) }); } } pin(); updateRibbon(); },
    reset() { apart = 0; for (const id of parts.keys()) api.place(id); api.lid(0); api.flex({ fold: 1, route: 1 }); api.fit(api.mod); pin(); updateRibbon(); },
    colour(name) { setCase(M, name); shade = name; for (const k in KITS) if (!kitShade[k] && !KITS[k].own) setKit(M, k, name); },
    /** The colour of anything that plugs in (a key of KITS): a name from its colours, or 'match' to follow the console, which is how each starts. Memory cards start grey. */
    kitColour(kit, name) { kitShade[kit] = name === 'match' ? null : name; setKit(M, kit, kitShade[kit] || (KITS[kit].own ? '' : shade)); },
    /** What is plugged in at the front: attach(['controller', 'memory-card-a']). Names are the keys of EXTRAS. */
    attach(list = []) { api.extras = [...list]; for (const [id, ids] of Object.entries(EXTRAS)) for (const k of front ? ids : []) if (parts.has(k) || list.includes(id)) has(k).visible = list.includes(id); pin(); updateRibbon(); },
    /** Controllers that lie in their usual place on the table. Taking one off this list lets it be moved. */
    free, pin,
    /** How much higher the console stands because of what is under it, in mm. */
    get lift() { return Object.entries(ADAPTERS).reduce((n, [id, a]) => n + (a.lift && parts.get(id)?.visible && api.exists(id) ? a.lift : 0), 0); },
    /** The orange lights on the WaveBird and its receiver. */
    waveLight(on) { M.padLight.emissiveIntensity = on ? 2.4 : 0; },
    light(on) { M.led.emissiveIntensity = on ? 2.4 : 0; M.lamp.emissiveIntensity = on ? 1.1 : 0; M.ledLink.emissiveIntensity = M.ledData.emissiveIntensity = on && has('network-cable').visible ? 2 : 0; }, picoLight(on) { M.ledGreen.emissiveIntensity = on ? 2.6 : 0; },
    /** Which adapters are plugged in underneath, in place of their covers: adapt(['sd2sp2', 'eth2sp1']). bare: without the card and the network cable. */
    adapt(list = [], { bare = false } = {}) { api.adapters = [...list]; for (const [id, a] of Object.entries(ADAPTERS)) { const on = list.includes(id) && api.exists(id); if (on || parts.has(id)) { has(id).visible = on; has(a.extra).visible = on && !bare; } has(a.cover).visible = !on; } api.stand(); },
    /** Stand the console on the table at the right height: its feet are at -0.9. */
    stand(y = api.lift) { root.position.y = y - D.body.feet; pin(); updateCord(); const low = y > 1; root.getObjectByName('lead').visible = !low; root.getObjectByName('lead-low').visible = low; },
    /** Which version of the mod is fitted. */
    fit(kind) { api.mod = kind; api.bend(kind === 'none' ? 0 : 1); for (const id of parts.keys()) { const k = info?.parts?.[id]?.mod; if (k) has(id).visible = k === kind; }
      // the mount spans drive screws 1 and 3 and takes the place of 2, which is stored in the mount, holds the module, or is left over
      const on = kind !== 'none', up = !on ? 0 : kind === 'laserbear' ? 2.7 : 2.3; for (const n of [1, 3]) api.place(`screw-drive-${n}`, { move: [0, up, 0] }); has('screw-drive-2').visible = !on || kind === 'solder'; api.place('screw-drive-2', kind === 'solder' ? { move: STORED, turn: [0, 0, -90] } : {}); },
    updateRibbon,
    /** With later: true, builds one more slice. Returns false when everything is in. */
    step() { if (!whole) more.next(); return !whole; },
    /** Builds whatever is left right now. */
    finish,
    /** Switch to another version of the console. Names are in data/console.json under revisions. */
    revise(name) { if (!D.revisions[name]) throw new Error(`No revision called "${name}"`); api.revision = name; for (const [o, home, on] of some) { if (on(name)) home.add(o); else o.removeFromParent(); } api.adapt(api.adapters); },
    /** Is this part in the current version of the console? */
    exists: (id) => { if (!whole && !parts.has(id) && info?.parts?.[id]) return true; let o = has(id); while (o && o !== root) o = o.parent; return !!o; },
    /** Fade everything except these parts, so you can see something buried. Pass nothing to clear. haze: how much of the rest is left, from 0 to 1. It can be changed later without starting again. */
    haze(k = 0.045) { GHOST.opacity = k; },
    ghost(ids, k) { this.haze(k); for (const [mesh, mat] of faded) { mesh.material = mat; mesh.castShadow = !mat.userData.flat; } faded.clear(); if (!ids?.length) return; const keep = new Set(); for (const id of ids) has(id).traverse(o => keep.add(o)); root.traverse(o => { if (o.isMesh && !keep.has(o)) { faded.set(o, o.material); o.material = GHOST; o.castShadow = false; } }); },
    /** Tint parts so they stand out. Pass nothing to clear. */
    highlight(ids = [], colour = '#2f8cff', strength = 0.55) { for (const [mesh, mat] of tinted) { mesh.material.dispose(); mesh.material = mat; } tinted.clear(); const all = new Set(ids.flatMap(k => k.endsWith('*') ? [...parts.keys()].filter(i => i.startsWith(k.slice(0, -1))) : [k])); for (const id of all) has(id).traverse(o => { if (o.isMesh && !tinted.has(o)) { const c = o.material.clone(); c.emissive.set(colour); c.emissiveIntensity = strength; tinted.set(o, o.material); o.material = c; } }); },
    /** See through the case. */
    xray(on) { for (const k of ['shell', 'shellInner', 'front', 'button', 'button2', 'rearPlastic', 'door', 'handle', 'jewel']) { const q = M[k]; q.transparent = on; q.opacity = on ? 0.16 : 1; q.depthWrite = !on; q.needsUpdate = true; } },
  };
  api.revise(revision); api.fit(mod); api.attach(extras); api.adapt(adapters); updateRibbon(); return api;
}
