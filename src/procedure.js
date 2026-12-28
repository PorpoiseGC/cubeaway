// Plays an install guide (data/install.json) on the model. Each step is a short list of moves that play one after another, so there is only ever one thing to watch. The state after step n is everything up to and including n, so you can jump anywhere or play backwards.
import * as THREE from 'three'; import { clearView, blend } from './view.js';
const zero = [0, 0, 0], clone = (o) => JSON.parse(JSON.stringify(o)), add = (a, b) => a.map((v, i) => v + b[i]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), clamp = THREE.MathUtils.clamp, ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
/** Pace, in seconds. These are the only numbers that set the speed of the guide. */
export const PACE = { turn: 1.8, lid: 1.1, fold: 2.2, route: 2.2, part: [1, 2], mmPerSecond: 110, screw: 1.1, toScrew: 0.7, pause: 0.3 };

export function createProcedure(gc, guide, version) {
  const steps = guide.steps.filter(s => !s.version || [].concat(s.version).includes(version)), ids = [...gc.parts.keys()], match = (k) => k === '*' ? ids : k.includes('*') ? ids.filter(i => i.startsWith(k.slice(0, -1))) : (gc.parts.has(k) ? [k] : (() => { throw new Error(`No part called "${k}"`); })()), expand = (list) => (Array.isArray(list) ? list : [list]).flatMap(match);
  // everything starts as a complete, unmodified console with the mod parts out of sight
  gc.reset(); gc.fit('none'); const start = { parts: {}, root: { move: zero, turn: zero }, lid: 0, flex: { fold: 0, route: 0, out: 0 }, light: 0, pico: 0 };
  for (const id of ids) start.parts[id] = { move: zero, turn: zero, show: gc.parts.get(id).visible && id !== 'disc' };
  const states = [start], clips = [[]], seconds = [0];
  for (const s of steps) {
    const n = clone(states.at(-1)), list = []; let now = 0, last = 0;
    const beat = (sec, clip, together) => { if (!together && (clip.screw || list.at(-1)?.screw)) now += PACE.toScrew - (list.length ? PACE.pause : 0); const at = together ? last : now; // time for the camera to get to the next screw, or back
      last = at; list.push({ at, sec, ...clip }); now = Math.max(now, at + sec + PACE.pause); };
    for (const a of s.do || []) {
      if (a.root) { const b = { move: zero, turn: zero, ...a.root }; beat(PACE.turn, { kind: 'root', from: n.root, to: b }, a.with); n.root = b; }
      if ('lid' in a) { beat(PACE.lid, { kind: 'lid', from: n.lid, to: a.lid }, a.with); n.lid = a.lid; }
      for (const k of ['light', 'pico']) if (k in a) { beat(0.01, { kind: k, from: n[k], to: a[k] }, a.with); n[k] = a[k]; }
      if (a.flex) { const b = { ...n.flex, ...a.flex }; beat('route' in a.flex ? PACE.route : 'fold' in a.flex ? PACE.fold : 1, { kind: 'flex', from: n.flex, to: b }, a.with); n.flex = b; }
      if (a.part) expand(a.part).forEach((id, j) => {
        const p = { ...n.parts[id] }, q = n.parts[id]; if (a.home) q.move = q.turn = zero; if (a.move) q.move = a.move; if (a.turn) q.turn = a.turn; if ('show' in a) q.show = a.show; const screw = id.startsWith('screw') && !a.together; // a screw that comes with other parts is already in them
       
        // the way there: where it is, any points in between, where it ends up. A part that appears or leaves comes from or goes to a place out of the way
        const far = (at) => ({ move: add(at.move, a.from || (screw ? [0, 26, 0] : [0, 130, 0])), turn: a.fromTurn || at.turn }), via = (a.via || []).map(v => Array.isArray(v) ? { move: add(q.show ? q.move : p.move, v), turn: q.show ? q.turn : p.turn } : { turn: zero, ...v });
        const path = p.show && !q.show ? [p, ...via.reverse(), far(p)] : !p.show && q.show ? [far(q), ...via, q] : [p, ...via, q]; let len = 0; for (let i = 1; i < path.length; i++) len += dist(path[i].move, path[i - 1].move) + dist(path[i].turn, path[i - 1].turn) * 0.8; if (len < 0.01 && p.show === q.show) return;
        const clip = { kind: 'part', id, path, len, screw, appear: !p.show && q.show, leave: p.show && !q.show }, sec = screw ? PACE.screw : clamp(len / PACE.mmPerSecond, ...PACE.part);
        beat(sec, { ...clip, set: a }, a.with || (j > 0 && a.together));
      });
    }
    states.push(n); clips.push(list); seconds.push(Math.max(0.01, now - PACE.pause));
  }
  const along = (c, k) => { if (k >= 1) return c.path.at(-1); if (k <= 0) return c.path[0]; let s = k * c.len; for (let i = 1; i < c.path.length; i++) { const a = c.path[i - 1], b = c.path[i], l = dist(a.move, b.move) + dist(a.turn, b.turn) * 0.8; if (s <= l || i === c.path.length - 1) return { move: mix(a.move, b.move, l ? Math.min(1, s / l) : 1), turn: mix(a.turn, b.turn, l ? Math.min(1, s / l) : 1) }; s -= l; } };
  const flexKey = (f) => `${f.fold.toFixed(4)},${f.route.toFixed(4)},${f.out.toFixed(4)}`; let flexNow = '';
  /** Show step i (0 is the untouched console) partly done: t runs from 0, where the step starts, to 1, where it is finished. Play it at seconds[i]. */
  function show(i, t = 1) {
    const from = states[Math.max(0, i - 1)], now = t * seconds[i], s = t >= 1 ? states[i] : clone(from), pose = new Map(), size = new Map(); if (t >= 1 && s === states[i]) for (const id of ids) pose.set(id, s.parts[id]); else for (const id of ids) pose.set(id, s.parts[id]);
    if (t < 1) for (const c of clips[i]) { const raw = clamp((now - c.at) / c.sec, 0, 1), k = ease(raw); if (raw <= 0) continue;
      if (c.kind === 'root') s.root = { move: mix(c.from.move, c.to.move, k), turn: mix(c.from.turn, c.to.turn, k) }; else if (c.kind === 'flex') s.flex = Object.fromEntries(Object.keys(c.to).map(q => [q, c.from[q] + (c.to[q] - c.from[q]) * k])); else if (c.kind !== 'part') s[c.kind] = c.from + (c.to - c.from) * k;
      else { const p = along(c, k); let turn = p.turn; if (c.screw && raw < 1) turn = [turn[0], turn[1] + (c.appear ? -1 : 1) * k * 1080, turn[2]]; pose.set(c.id, { move: p.move, turn, show: c.leave ? raw < 1 : true }); if (c.screw && (c.appear || c.leave)) size.set(c.id, clamp((c.appear ? raw : 1 - raw) * 6, 0.01, 1)); } }
    gc.root.position.set(...s.root.move); gc.root.quaternion.setFromEuler(new THREE.Euler(...s.root.turn.map(THREE.MathUtils.degToRad)));
    const f = flexKey(s.flex); if (f !== flexNow) { gc.flex(s.flex); flexNow = f; }
    for (const pass of [true, false]) for (const id of ids) if (id.startsWith('flex') === pass) { const p = pose.get(id), o = gc.parts.get(id); o.visible = p.show; gc.place(id, p); o.scale.setScalar(size.get(id) ?? 1); }
    gc.lid(s.lid); gc.light(s.light); gc.picoLight(s.pico); gc.updateRibbon();
  }
  // ---- camera: the step's own view, except while a screw turns, when it goes where that screw is in plain sight ----
  const shots = new Map(), UP = new THREE.Vector3(0, 1, 0);
  function shotsFor(i) { if (shots.has(i)) return shots.get(i); const s = steps[i - 1], home = { eye: s.camera.eye, at: s.camera.at }, keys = [{ from: 0, to: 0, view: home }]; let last = home;
    for (const c of clips[i]) { const end = c.at + c.sec; if (c.kind === 'part' && c.screw) { show(i, c.appear ? 0.999999 * end / seconds[i] : (c.at + 1e-4) / seconds[i]); const seat = c.appear ? c.path.at(-1).move : c.path[0].move, far = c.appear ? c.path[0].move : c.path.at(-1).move, way = new THREE.Vector3(...far.map((v, k) => v - seat[k])), len = way.length(); if (len < 1) way.copy(UP); way.normalize().applyQuaternion(gc.root.quaternion); last = clearView(gc, c.id, { way, len, near: last }); keys.push({ from: c.at, to: end, view: last, screw: c.id }); }
      else if (last !== home) { last = home; keys.push({ from: c.at, to: end, view: home }); } else keys.at(-1).to = Math.max(keys.at(-1).to, end); }
    shots.set(i, keys); return keys; }
  /** Where to look from while step i plays: { eye, at, screw }. */
  function camera(i, t = 1) { const keys = shotsFor(i), now = t * seconds[i]; for (let k = keys.length - 1; k >= 0; k--) { const a = keys[k]; if (now < a.from) continue; const b = keys[k + 1]; if (!b || now <= a.to) return { ...a.view, screw: a.screw }; return blend(a.view, b.view, ease(clamp((now - a.to) / Math.max(0.01, b.from - a.to), 0, 1))); } return keys[0].view; }
  return { steps, states, clips, seconds, show, camera, shots: shotsFor, count: steps.length };
}
