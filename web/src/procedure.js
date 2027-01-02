// Plays an install guide (data/install.json) on the model. Each step is a short list of moves that play one after another, so there is only ever one thing to watch. The state after step n is everything up to and including n, so you can jump anywhere or play backwards.
import * as THREE from 'three'; import { LID, swing, pressed } from './lid.js'; import { clearView, blend } from './view.js'; import { ADAPTERS } from './adapters.js'; import { TRAY, createTray, putWorld } from './tray.js';
const same = (a, b) => JSON.stringify([a.move, a.turn]) === JSON.stringify([b.move, b.turn]), zero = [0, 0, 0], clone = (o) => JSON.parse(JSON.stringify(o)), add = (a, b) => a.map((v, i) => v + b[i]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), clamp = THREE.MathUtils.clamp, ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
/** Pace, in seconds. These are the only numbers that set the speed of the guide. */
export const PACE = { turn: 1.8, lid: [LID.open, LID.close], fold: 2.6, route: 3, part: [1, 2], mmPerSecond: 110, screw: 1.1, toScrew: 0.8, fly: 0.8, look: 1.2, bend: 1.6, pause: 0.3 };

/** Which way a screw leaves when something is right above it: out over the side of the case. */
const LOW_EXIT = [34, 14, 0], EXIT = { 'screw-drive-7': [-11, 6, 0] };

/** adapters: which ones the guide should fit as well. Steps and moves marked with an adapter only play when it is in the list, and those marked without only when it is not. The version none fits the adapters and leaves the inside of the console alone. */
export function createProcedure(gc, guide, version, adapters = Object.keys(ADAPTERS)) {
  adapters = adapters.filter(id => gc.exists(id)); if (adapters.some(id => !gc.parts.has(id))) gc.finish(); const wanted = (s) => (!s.adapter || adapters.includes(s.adapter)) && !adapters.includes(s.without), steps = guide.steps.filter(s => !(s.mod && version === 'none') && (!s.version || [].concat(s.version).includes(version)) && wanted(s)), ids = [...gc.parts.keys()], match = (k) => k === '*' ? ids : k.includes('*') ? ids.filter(i => i.startsWith(k.slice(0, -1))) : (gc.parts.has(k) ? [k] : (() => { throw new Error(`No part called "${k}"`); })()), expand = (list) => (Array.isArray(list) ? list : [list]).flatMap(match);
  // everything starts as a complete, unmodified console with the mod parts out of sight
  gc.reset(); gc.fit('none'); gc.adapt([]); gc.attach([]); const start = { parts: {}, root: { move: zero, turn: zero }, lid: 0, flex: { fold: 0, route: 0, out: 0 }, light: 0, pico: 0, bend: 0 };
  for (const id of ids) start.parts[id] = { move: zero, turn: zero, show: gc.parts.get(id).visible && id !== 'disc' };
  // screws that come out of the console wait in the tray, each kind in its own compartment. A kit's extra screw that does the job of a drive screw comes from that one's place
  const tray = createTray(gc), STANDS = { 'screw-module': 'screw-drive-2' }, bed = (id) => STANDS[id] || id, sorted = (id) => tray.holds(bed(id)) && start.parts[bed(id)].show;
  const states = [start], clips = [[]], seconds = [0];
  for (const s of steps) {
    const n = clone(states.at(-1)), list = []; let now = 0, last = 0;
    const beat = (sec, clip, together) => { if (!together && (clip.screw || list.at(-1)?.screw)) now += PACE.toScrew - (list.length ? PACE.pause : 0); const at = together ? last : now; // time for the camera to get to the next screw, or back
      last = at; list.push({ at, sec, ...clip }); now = Math.max(now, at + sec + PACE.pause); };
    for (const a of (s.do || []).filter(wanted)) {
      if (a.root && !same(n.root, { move: zero, turn: zero, ...a.root })) { const b = { move: zero, turn: zero, ...a.root }; beat(PACE.turn, { kind: 'root', from: n.root, to: b }, a.with); n.root = b; }
      if ('lid' in a) { beat(PACE.lid[a.lid > n.lid ? 0 : 1], { kind: 'lid', from: n.lid, to: a.lid }, a.with); n.lid = a.lid; }
      for (const k of ['light', 'pico']) if (k in a) { beat(0.01, { kind: k, from: n[k], to: a[k] }, a.with); n[k] = a[k]; }
      if ('bend' in a) { beat(PACE.bend, { kind: 'bend', from: n.bend, to: a.bend }, a.with); n.bend = a.bend; }
      if (a.flex) { const b = { ...n.flex, ...a.flex }; beat('route' in a.flex ? PACE.route : 'fold' in a.flex ? PACE.fold : 1, { kind: 'flex', from: n.flex, to: b }, a.with); n.flex = b; }
      if (a.part) expand(a.part).forEach((id, j) => {
        const p = { ...n.parts[id] }, q = n.parts[id]; if (a.home) q.move = q.turn = zero; if (a.move) q.move = a.move; if (a.turn) q.turn = a.turn; if ('show' in a) q.show = a.show; const screw = id.startsWith('screw') && !a.together; // a screw that comes with other parts is already in them
       
        // the way there: where it is, any points in between, where it ends up. A part that appears or leaves comes from or goes to a place out of the way
        const far = (at) => ({ move: add(at.move, a.from || (screw ? [0, EXIT[id] ? 14 : 22, 0] : [0, 130, 0])), turn: a.fromTurn || at.turn }), via = (a.via || []).map(v => Array.isArray(v) ? { move: add(q.show ? q.move : p.move, v), turn: q.show ? q.turn : p.turn } : { turn: zero, ...v });
        const path = p.show && !q.show ? [p, ...via.reverse(), far(p)] : !p.show && q.show ? [far(q), ...via, q] : [p, ...via, q]; let len = 0; for (let i = 1; i < path.length; i++) len += dist(path[i].move, path[i - 1].move) + dist(path[i].turn, path[i - 1].turn) * 0.8; if (a.now || (len < 0.01 && p.show === q.show)) return; // now: set without showing it, for things still out of sight
        const clip = { kind: 'part', id, path, len, screw, side: a.side, tray: screw && p.show !== q.show && sorted(id), appear: !p.show && q.show, leave: p.show && !q.show }, sec = a.sec ? a.sec : screw ? PACE.screw : clamp(len / PACE.mmPerSecond, ...PACE.part);
        beat(sec, { ...clip, set: a }, a.with || (j > 0 && a.together));
      });
    }
    states.push(n); clips.push(list); seconds.push(Math.max(0.01, now - PACE.pause) + (list.at(-1)?.tray && list.at(-1).leave ? PACE.fly + PACE.look : 0)); // time to see the last one land
  }
  const lastTray = clips.findLastIndex(l => l.some(c => c.tray)); // the tray is cleared away once the last screw is back
  const along = (c, k) => { if (k >= 1) return c.path.at(-1); if (k <= 0) return c.path[0]; let s = k * c.len; for (let i = 1; i < c.path.length; i++) { const a = c.path[i - 1], b = c.path[i], l = dist(a.move, b.move) + dist(a.turn, b.turn) * 0.8; if (s <= l || i === c.path.length - 1) return { move: mix(a.move, b.move, l ? Math.min(1, s / l) : 1), turn: mix(a.turn, b.turn, l ? Math.min(1, s / l) : 1) }; s -= l; } };
  // a screw turns around its own length, which is the way it comes out
  const mid = new Map(), middle = (id) => { if (!mid.has(id)) { const b = new THREE.Box3(); gc.parts.get(id).traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } }); mid.set(id, b.getCenter(new THREE.Vector3())); } return mid.get(id).clone(); };
  const spun = (c, move, turn, by) => { const a = c.appear ? [...c.path].reverse() : c.path, way = new THREE.Vector3(...a[1].move.map((v, k) => v - a[0].move[k])).normalize(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn.map(THREE.MathUtils.degToRad))), m = middle(c.id), was = m.clone().applyQuaternion(q), e = new THREE.Euler().setFromQuaternion(q.premultiply(new THREE.Quaternion().setFromAxisAngle(way, by * Math.PI / 180))), off = was.sub(m.applyQuaternion(q)); return [add(move, off.toArray()), [e.x, e.y, e.z].map(THREE.MathUtils.radToDeg)]; };
  const flexKey = (f) => `${f.fold.toFixed(4)},${f.route.toFixed(4)},${f.out.toFixed(4)}`; const lifts = Object.keys(ADAPTERS).filter(id => ADAPTERS[id].lift); let flexNow = ''; const cable = ids.find(id => id in gc.flexes && gc.info[id].mod === version);
  /** Show step i (0 is the untouched console) partly done: t runs from 0, where the step starts, to 1, where it is finished. Play it at seconds[i]. */
  function show(i, t = 1) {
    const from = states[Math.max(0, i - 1)], now = t * seconds[i], s = t >= 1 ? states[i] : clone(from), pose = new Map(), size = new Map(), air = new Map(); if (t >= 1 && s === states[i]) for (const id of ids) pose.set(id, s.parts[id]); else for (const id of ids) pose.set(id, s.parts[id]);
    if (t < 1) for (const c of clips[i]) { const raw = clamp((now - c.at) / c.sec, 0, 1), k = ease(raw); if (c.tray) { const f = c.appear ? 1 - (c.at - now) / PACE.fly : (now - c.at - c.sec) / PACE.fly; if (f > 0 && f < 1 && (raw <= 0 || raw >= 1)) air.set(c.id, { c, f }); } if (raw <= 0) continue;
      if (c.kind === 'root') s.root = { move: mix(c.from.move, c.to.move, k), turn: mix(c.from.turn, c.to.turn, k) }; else if (c.kind === 'flex') s.flex = Object.fromEntries(Object.keys(c.to).map(q => [q, c.from[q] + (c.to[q] - c.from[q]) * k])); else if (c.kind === 'lid') { s.lid = swing(c.from, c.to, raw); s.push = c.to > c.from ? pressed(raw) : 0; } else if (c.kind !== 'part') s[c.kind] = c.from + (c.to - c.from) * k;
      else { const p = { ...along(c, k) }; let turn = p.turn; if (c.screw && raw < 1) [p.move, turn] = spun(c, p.move, turn, (c.appear ? -1 : 1) * k * 1080); pose.set(c.id, { move: p.move, turn, show: c.leave ? raw < 1 : true }); if (c.screw && !c.tray && (c.appear || c.leave)) size.set(c.id, clamp((c.appear ? raw : 1 - raw) * 6, 0.01, 1)); } }
    gc.root.position.set(...s.root.move); const upright = 1 - Math.min(1, Math.abs(s.root.turn[2]) / 180); gc.stand(s.root.move[1] + lifts.reduce((n, id) => n + (s.parts[id]?.show ? ADAPTERS[id].lift : 0), 0) * upright); gc.root.quaternion.setFromEuler(new THREE.Euler(...s.root.turn.map(THREE.MathUtils.degToRad)));
    const f = flexKey(s.flex); if (f !== flexNow) { gc.flex(s.flex, cable); flexNow = f; }
    for (const pass of [true, false]) for (const id of ids) if (id.startsWith('flex') === pass) { const p = pose.get(id), o = gc.parts.get(id); o.visible = p.show; gc.place(id, p); o.scale.setScalar(size.get(id) ?? 1); }
    gc.bend(s.bend); tray.set(i > 0 && i <= lastTray); gc.root.updateMatrixWorld(true);
    for (const id of ids) { if (!id.startsWith('screw') || !sorted(id)) continue; const o = gc.parts.get(id), up = air.get(id), stand = Object.keys(STANDS).find(k => STANDS[k] === id); if (up) fly(o, up); else if (i <= lastTray && !pose.get(id).show && !STANDS[id] && !(stand && (pose.get(stand).show || air.has(stand)))) { const b = tray.spot(id); putWorld(o, b.p, b.q); o.visible = true; o.scale.setScalar(1); } }
    gc.lid(s.lid); if (t < 1 && s.push) gc.parts.get('button-open').position.y -= 1.3 * s.push; gc.light(s.light); gc.picoLight(s.pico); gc.updateRibbon();
  }
  /** Carries a screw through the air between the end of its hole and its place in the tray: up and over everything, then down. */
  function fly(o, { c, f }) {
    const off = c.appear ? c.path[0] : c.path.at(-1), seat = c.appear ? c.path.at(-1) : c.path[0], k = c.appear ? 1 - f : f, b = tray.spot(c.id, bed(c.id)); gc.place(c.id, off); o.visible = true; o.scale.setScalar(1); o.updateWorldMatrix(true, false);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, new THREE.Vector3()); const side = c.side || EXIT[c.id] || (Math.abs(off.move[1] - seat.move[1]) < 12 && Math.abs(off.move[0] - seat.move[0]) < 5 ? LOW_EXIT : null), first = side ? 0.18 : 0, ss = (v) => THREE.MathUtils.smoothstep(v, 0, 1), from = p.clone(); if (side) from.add(new THREE.Vector3(...side).applyQuaternion(gc.root.quaternion)); const high = Math.max(150, from.y + 40), m = (k - first) / (1 - first);
    if (m < 0) p.lerp(from, k / first); else { const over = ss((m - 0.2) / 0.6); p.set(from.x + (b.p.x - from.x) * over, m < 0.5 ? from.y + (high - from.y) * ss(m / 0.45) : high + (b.p.y - high) * ss((m - 0.55) / 0.45), from.z + (b.p.z - from.z) * over); } putWorld(o, p, q.slerp(b.q, ss((m - 0.35) / 0.35)));
  }
  // ---- camera: the step's own view, except while a screw turns, when it goes where that screw is in plain sight ----
  const shots = new Map(), UP = new THREE.Vector3(0, 1, 0);
  function shotsFor(i) { if (shots.has(i)) return shots.get(i); const s = steps[i - 1], home = { eye: s.camera.eye, at: s.camera.at }, keys = [{ from: 0, to: 0, view: home }]; let last = home;
    for (const c of clips[i]) { const end = c.at + c.sec; if (c.kind === 'part' && c.screw) { show(i, c.appear ? 0.999999 * end / seconds[i] : (c.at + 1e-4) / seconds[i]); const seat = c.appear ? c.path.at(-1).move : c.path[0].move, far = c.appear ? c.path[0].move : c.path.at(-1).move, way = new THREE.Vector3(...far.map((v, k) => v - seat[k])), len = way.length(); if (len < 1) way.copy(UP); way.normalize().applyQuaternion(gc.root.quaternion); last = clearView(gc, c.id, { way, len, near: last }); keys.push({ from: c.at, to: end, view: last, screw: c.id }); }
      else if (last !== home) { last = home; keys.push({ from: c.at, to: end, view: home }); } else keys.at(-1).to = Math.max(keys.at(-1).to, end); }
    const end = clips[i].at(-1); if (end?.tray && end.leave) keys.push({ from: end.at + end.sec + PACE.fly, to: seconds[i], view: TRAY.view });
    shots.set(i, keys); return keys; }
  /** Where to look from while step i plays: { eye, at, screw }. */
  function camera(i, t = 1) { const keys = shotsFor(i), now = t * seconds[i]; for (let k = keys.length - 1; k >= 0; k--) { const a = keys[k]; if (now < a.from) continue; const b = keys[k + 1]; if (!b || now <= a.to) return { ...a.view, screw: a.screw }; return blend(a.view, b.view, ease(clamp((now - a.to) / Math.max(0.01, b.from - a.to), 0, 1))); } return keys[0].view; }
  return { steps, states, clips, seconds, show, camera, shots: shotsFor, count: steps.length };
}
