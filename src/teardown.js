// Taking the console apart by hand, one part at a time. Knows what has to come off first, where parts go on the table, and how each one moves. The page only decides what was clicked.
import * as THREE from 'three'; import { ADAPTERS } from './adapters.js'; import { createTray, putWorld } from './tray.js';
const V = (...a) => new THREE.Vector3(...a), screws = (p, a, b = a) => Array.from({ length: b - a + 1 }, (_, i) => `screw-${p}-${a + i}`);
/** What must be off before a part can come out. A part that is not listed is fixed to another part and only comes out with it. */
const NEEDS = {
  'cover-serial-1': ['gbplayer'], 'cover-serial-2': ['gbplayer'], ...Object.fromEntries(Object.entries(ADAPTERS).flatMap(([id, a]) => [[id, id === 'gbplayer' ? [a.extra] : [a.extra, 'gbplayer']], [a.extra, []]])), 'cover-hi-speed': [], 'gbplayer-lid': ['gbplayer', ...screws('player', 1, 8)], 'gbplayer-shield': ['gbplayer-lid'], 'gbplayer-board': ['gbplayer-shield'], 'gbplayer-shield-lower': ['gbplayer-board'], 'gbplayer-eject': ['gbplayer-shield-lower'], 'shell-top': screws('case', 1, 4), 'handle': ['shell-top'], 'jewel': [], 'button-open': ['shell-top'], 'button-reset': ['shell-top'], 'button-power': ['shell-top'],
  'front-panel': ['shell-top'], 'front-board': ['front-panel'], 'battery': ['front-board'], 'rear-panel': ['shell-top'], 'fan-assembly': ['rear-panel', ...screws('drive', 6, 7)], 'fan-rotor': ['fan-assembly'],
  'ground-strip-a': screws('slot', 1, 2), 'ground-strip-b': screws('slot', 3, 4), 'drive': ['front-panel', 'fan-assembly', 'ground-strip-a', 'ground-strip-b', ...screws('drive', 1, 10), ...screws('hidden', 1, 4)], 'shield-top': ['drive'],
  'drive-mechanism': ['drive'], 'spindle': ['drive-mechanism'], 'laser': ['drive-mechanism'], 'drive-board': ['drive', 'drive-chassis'], 'drive-chassis': ['drive'], 'lid-switches': ['drive'],
  'heatsink': screws('heatsink', 1, 6), 'motherboard': ['heatsink'], 'shield-base': ['motherboard'], 'regulator': ['shield-base'], 'regulator-cage': ['shield-base'], 'shield-bottom': ['motherboard'],
  ...Object.fromEntries([...screws('case', 1, 4).map(k => [k, ['gbplayer']]), ...screws('player', 1, 8).map(k => [k, ['gbplayer']]), ...screws('drive', 1, 10).map(k => [k, ['shell-top']]), ...screws('hidden', 1, 4).map(k => [k, ['fan-assembly']]), ...screws('slot', 1, 4).map(k => [k, ['front-panel']]), ...screws('heatsink', 1, 6).map(k => [k, ['shield-top']])]),
};
/** Screws that cannot go straight up, because a cable crosses above them: first so far up, then so far sideways. */
const AROUND = { 'screw-drive-7': [14, -11] };
/** Parts that share a place, so one has to come out before the other can go in. */
const SWAP = Object.fromEntries(Object.entries(ADAPTERS).flatMap(([id, a]) => [[id, a.cover], [a.cover, id]])), SIDEWAYS = { microsd: V(-1, 0, 0), 'network-cable': V(1, 0, 0), 'game-pak': V(0, 0, 1) }, PLACE = { 'game-pak': V(-112, 0, 118), microsd: V(-95, 0, 62), 'network-cable': V(-135, 0, 155) };
/** Screws that stay in their part. They are undone before it comes away: how far they drop, and the share of the time they take. */
const CAPTIVE = { gbplayer: { ids: ['gbplayer-screw-1', 'gbplayer-screw-2'], drop: 6.4, part: 0.42 } };
/** How a part lies on the table, when that is not the way up it was. */
const LIES = { gbplayer: new THREE.Quaternion(), 'game-pak': new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI) };
const UNDER = /^(cover-|screw-case|sd2sp2$|eth2sp1$|gbplayer$)/, ease = (t) => t * t * t * (t * (6 * t - 15) + 10), clamp = THREE.MathUtils.clamp, FLIP = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI); let TOP = 112;

export function createTeardown(gc) {
  const loose = new Set(), tray = createTray(gc), TRAY = 'screw-tray', out = new Map(), spots = new Map(), here = (id) => gc.parts.has(id) && gc.exists(id) && id in NEEDS, kids = {}; for (const [id, l] of Object.entries(NEEDS)) for (const n of l) (kids[n] ||= []).push(id); let over = 0;
  const present = (id) => { for (let o = gc.parts.get(id); o && o !== gc.root; o = o.parent) if (!o.visible) return false; return here(id); };
  const isOut = (id) => out.has(id), before = (id) => [...(isOut(id) && SWAP[id] && !isOut(SWAP[id]) && present(SWAP[id]) ? [SWAP[id]] : []), ...(isOut(id) ? kids[id] || [] : NEEDS[id] || []).filter(k => here(k) && (isOut(id) ? isOut(k) && !(id === 'gbplayer' && SWAP[k] && !isOut(SWAP[k]) && present(SWAP[k])) : !isOut(k) && present(k)))];
  /** Everything to do, in order, to take a part out or put it back. The part itself is last. */
  function plan(id) { const list = [], seen = new Set(), go = (k) => { if (seen.has(k)) return; seen.add(k); before(k).forEach(go); list.push(k); }; go(id); return list; }
  // where a part lies on the table: screws sorted by kind in the tray at the front, everything else in columns to the right, the fan on the left
  let col = 134, z = -105, wide = 0;
  function spot(id, size) { if (spots.has(id)) return spots.get(id); let p; if (PLACE[id]) p = PLACE[id].clone(); else if (id === 'fan-assembly') p = V(-112 - size.x / 2, 0, 0); else { if (z + size.z > 175 && z > -105) { col += wide + 12; z = -105; wide = 0; } p = V(col + size.x / 2, 0, z + size.z / 2); z += size.z + 10; wide = Math.max(wide, size.x); } spots.set(id, p); return p; }
  const rootPose = (k) => { gc.root.quaternion.identity().slerp(FLIP, k); gc.root.position.set(0, 0, 0); gc.stand(TOP * k + Math.sin(Math.PI * k) * 45 + lift() * (1 - k)); gc.root.updateMatrixWorld(true); }, lift = () => out.has('gbplayer') ? 0 : gc.lift;
  // parts on the table stay put while the console turns over
  const trayOn = () => tray.set([...out.keys()].some(id => id.startsWith('screw'))), settle = () => { trayOn(); for (const [id, r] of out) if (r.world) put(id, r.world.p, r.world.q); }, put = (id, p, q) => putWorld(gc.parts.get(id), p, q);
  const cables = () => { for (const [cable, end] of [['front-ribbon', 'front-panel'], ['power-lead', 'fan-assembly']]) if (gc.parts.has(cable)) gc.show(cable, !isOut(end) && !isOut('motherboard')); };
  const way = (id) => { return (SIDEWAYS[id] ? SIDEWAYS[id].clone() : UNDER.test(id) ? V(0, -1, 0) : id.startsWith('screw') ? V(0, 1, 0) : id === 'rear-panel' ? V(0, 0, -1) : id === 'front-panel' ? V(0, 0, 1) : V(0, 1, 0)).applyQuaternion(gc.root.quaternion); };
  /** How far straight up a screw has to go before it can move sideways over whatever is still in place. */
  const clearOf = (o) => { const b = new THREE.Box3(), s = new THREE.Box3().setFromObject(o); for (const k of gc.root.children) if (k.visible && k !== o && k.userData.part !== TRAY && !out.has(k.userData.part)) b.expandByObject(k); return Math.max(30, b.max.y - s.min.y + 5); };
  /** One movement: { id, sec, screw, way, step(t) }. Run step from 0 to 1. The part counts as moved from the start. */
  function move(id) {
    const o = gc.parts.get(id), screw = id.startsWith('screw'), taking = !isOut(id); gc.root.updateMatrixWorld(true); let from, to, dir = way(id);
    const pose = () => { const p = V(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, V()); return { p, q }; };
    if (taking) { from = pose(); const b = new THREE.Box3().setFromObject(o), s = b.getSize(V()), c = b.getCenter(V()), sp = screw ? null : spot(id, s), lies = LIES[id], rel = lies && b.clone().translate(from.p.clone().negate()).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(lies.clone().multiply(from.q.clone().invert()))); to = lies ? { p: V(sp.x - (rel.min.x + rel.max.x) / 2, 0.1 - rel.min.y, sp.z - (rel.min.z + rel.max.z) / 2), q: lies.clone() } : screw ? { p: tray.spot(id).p.clone(), q: tray.spot(id).q.clone() } : { p: from.p.clone().add(V(sp.x - c.x, 0.3 - b.min.y, sp.z - c.z)), q: from.q.clone() }; out.set(id, { local: { p: o.position.clone(), q: o.quaternion.clone() } }); trayOn(); }
    else { from = out.get(id).world; const l = out.get(id).local, m = new THREE.Matrix4().compose(l.p, l.q, V(1, 1, 1)); o.parent.updateWorldMatrix(true, false); m.premultiply(o.parent.matrixWorld); const p = V(), q = new THREE.Quaternion(); m.decompose(p, q, V()); to = { p, q }; }
    const seat = taking ? from : to, table = taking ? to : from, rise = screw ? clearOf(o) : id === 'gbplayer' ? 95 : UNDER.test(id) ? 45 : /panel/.test(id) ? 34 : id === 'shell-top' ? 120 : 95, high = Math.max(seat.p.y + dir.y * rise, table.p.y) + (screw ? 0 : id === 'network-cable' ? 130 : 15), path = [seat.p, seat.p.clone().addScaledVector(dir, rise)]; if (AROUND[id]) { const [y, x] = AROUND[id]; path.splice(1, 0, seat.p.clone().add(V(0, y, 0)), seat.p.clone().add(V(x, y + 6, 0))); path[3].x += x; } if (!screw) path.push(V(path[1].x, Math.max(high, path[1].y), path[1].z)); path.push(V(table.p.x, screw ? path.at(-1).y : Math.max(high, table.p.y + 20), table.p.z), table.p);
    const marks = [0]; for (let i = 1; i < path.length; i++) marks.push(marks[i - 1] + path[i].distanceTo(path[i - 1])); const L = marks.at(-1), cap = CAPTIVE[id], sec = screw ? 3.1 : clamp(L / 330, 1.1, 2.2) + (cap ? 1.8 : 0), turn = 0.45, THREAD = AROUND[id]?.[0] ?? 26; if (!taking) out.get(id).world = null; cables();
    const where = (d) => { let i = 1; while (i < path.length - 1 && marks[i] < d) i++; const l = marks[i] - marks[i - 1]; return path[i - 1].clone().lerp(path[i], l ? clamp((d - marks[i - 1]) / l, 0, 1) : 1); };
    return { id, sec, screw, taking, way: dir, rise: screw ? 26 : rise, step(t) { const u = taking ? t : 1 - t, q = seat.q.clone(); let d; if (screw) { d = u < turn ? ease(u / turn) * THREAD : THREAD + ease((u - turn) / (1 - turn)) * (L - THREAD); q.slerp(table.q, clamp((d - marks.at(-3)) / (marks.at(-2) - marks.at(-3)), 0, 1)); // it only tips over once it is above everything
        q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.min(u / turn, 1) * Math.PI * 6)); } else { const w = cap ? clamp((u - cap.part) / (1 - cap.part), 0, 1) : u; if (cap) { const k = clamp(u / cap.part, 0, 1); for (const n of cap.ids) { if (loose.has(n)) continue; const c = gc.parts.get(n); c.position.y = gc.home(n).y - cap.drop * k; c.rotation.y = k * Math.PI * 8; } } d = ease(w) * L; q.slerp(table.q, ease(clamp((d - marks[1]) / (L - marks[1]), 0, 1))); }
      if (t >= 1 && !taking) { tight(id); const l = out.get(id).local; o.position.copy(l.p); o.quaternion.copy(l.q); out.delete(id); cables(); trayOn(); } else { const p = t >= 1 ? table.p : where(d), qq = t >= 1 ? table.q : q; put(id, p, qq); if (t >= 1) out.get(id).world = { p: p.clone(), q: qq.clone() }; } gc.root.updateMatrixWorld(true); gc.updateRibbon(); } };
  }
  /** Puts a part on the table at once, without showing it move. */
  const stow = (id) => { if (!isOut(id)) move(id).step(1); };
  /** A screw that stays in its part: undo it, or do it up again. Returns step(t), run from 0 to 1. null for anything else. */
  const captive = (n) => { const cap = Object.values(CAPTIVE).find(c => c.ids.includes(n)); if (!cap) return null; const undo = !loose.has(n), o = gc.parts.get(n), y = gc.home(n).y; return { undo, step(t) { const k = undo ? t : 1 - t; o.position.y = y - cap.drop * k; o.rotation.y = k * Math.PI * 8; if (t >= 1) undo ? loose.add(n) : loose.delete(n); } }; };
  const tight = (id) => { for (const n of CAPTIVE[id]?.ids || []) { loose.delete(n); const c = gc.parts.get(n); c.position.copy(gc.home(n)); c.rotation.set(0, 0, 0); } };
  /** Forgets a part that is on the table: it goes back to its place at once, ready to be hidden. */
  const drop = (id) => { const r = out.get(id), o = gc.parts.get(id); for (const k of [...out.keys()].reverse()) for (let p = gc.parts.get(k).parent; p; p = p.parent) if (p === o) { drop(k); break; } if (!r) return; tight(id); o.position.copy(r.local.p); o.quaternion.copy(r.local.q); out.delete(id); };
  return {
    captive, isLoose: (id) => loose.has(id), stow, drop, plan, move, isOut, before, can: (id) => present(id), out, get over() { return over; },
    /** Does this part need the console upside down? null when either way is fine. */
    side: (id) => UNDER.test(id) ? 1 : 0,
    /** Turn the console over. k goes from 0, standing, to 1, upside down. */
    turn(k) { if (!over) { const b = new THREE.Box3(); for (const o of gc.root.children) if (o.visible && o.userData.part !== TRAY && !out.has(o.userData.part)) b.expandByObject(o); TOP = b.max.y + 1 - gc.root.position.y; } over = k; rootPose(k); settle(); },
    /** Everything back at once. */
    reset() { for (const id in CAPTIVE) tight(id); for (const [id, r] of [...out].reverse()) { tight(id); const o = gc.parts.get(id); o.position.copy(r.local.p); o.quaternion.copy(r.local.q); } out.clear(); over = 0; gc.root.position.set(0, 0, 0); gc.stand(); gc.root.quaternion.identity(); cables(); gc.updateRibbon(); spots.clear(); tray.set(false); col = 134; z = -105; wide = 0; },
  };
}
