// Taking the console apart by hand, one part at a time. Knows what has to come off first, where parts go on the table, and how each one moves. The page only decides what was clicked.
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), screws = (p, a, b = a) => Array.from({ length: b - a + 1 }, (_, i) => `screw-${p}-${a + i}`);
/** What must be off before a part can come out. A part that is not listed is fixed to another part and only comes out with it. */
const NEEDS = {
  'cover-serial-1': [], 'cover-serial-2': [], 'cover-hi-speed': [], 'shell-top': screws('case', 1, 4), 'handle': ['shell-top'], 'jewel': [], 'button-open': ['shell-top'], 'button-reset': ['shell-top'], 'button-power': ['shell-top'],
  'front-panel': ['shell-top'], 'front-board': ['front-panel'], 'battery': ['front-board'], 'rear-panel': ['shell-top'], 'fan-assembly': ['rear-panel', ...screws('drive', 6, 7)], 'fan-rotor': ['fan-assembly'],
  'ground-strip-a': screws('slot', 1, 2), 'ground-strip-b': screws('slot', 3, 4), 'drive': ['front-panel', 'fan-assembly', 'ground-strip-a', 'ground-strip-b', ...screws('drive', 1, 10), ...screws('hidden', 1, 4)], 'shield-top': ['drive'],
  'drive-mechanism': ['drive'], 'spindle': ['drive-mechanism'], 'laser': ['drive-mechanism'], 'drive-board': ['drive', 'drive-chassis'], 'drive-chassis': ['drive'], 'lid-switches': ['drive'],
  'heatsink': screws('heatsink', 1, 6), 'motherboard': ['heatsink'], 'shield-base': ['motherboard'], 'regulator': ['shield-base'], 'regulator-cage': ['shield-base'], 'shield-bottom': ['motherboard'],
  ...Object.fromEntries([...screws('case', 1, 4).map(k => [k, []]), ...screws('drive', 1, 10).map(k => [k, ['shell-top']]), ...screws('hidden', 1, 4).map(k => [k, ['fan-assembly']]), ...screws('slot', 1, 4).map(k => [k, ['front-panel']]), ...screws('heatsink', 1, 6).map(k => [k, ['shield-top']])]),
};
const UNDER = /^(cover-|screw-case)/, ease = (t) => t * t * t * (t * (6 * t - 15) + 10), clamp = THREE.MathUtils.clamp, FLIP = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI); let TOP = 112;

export function createTeardown(gc) {
  const out = new Map(), spots = new Map(), here = (id) => gc.parts.has(id) && gc.exists(id) && id in NEEDS, kids = {}; for (const [id, l] of Object.entries(NEEDS)) for (const n of l) (kids[n] ||= []).push(id); let over = 0;
  const present = (id) => { for (let o = gc.parts.get(id); o && o !== gc.root; o = o.parent) if (!o.visible) return false; return here(id); };
  const isOut = (id) => out.has(id), before = (id) => (isOut(id) ? kids[id] || [] : NEEDS[id] || []).filter(k => here(k) && (isOut(id) ? isOut(k) : !isOut(k) && present(k)));
  /** Everything to do, in order, to take a part out or put it back. The part itself is last. */
  function plan(id) { const list = [], seen = new Set(), go = (k) => { if (seen.has(k)) return; seen.add(k); before(k).forEach(go); list.push(k); }; go(id); return list; }
  // where a part lies on the table: screws in rows at the front, everything else in columns to the right, the fan on the left
  let sx = 0, col = 112, z = -105, wide = 0;
  function spot(id, size) { if (spots.has(id)) return spots.get(id); let p; if (id.startsWith('screw')) { p = V(-72 + (sx % 13) * 12, 0, 135 + Math.floor(sx / 13) * 46); sx++; } else if (id === 'fan-assembly') p = V(-112 - size.x / 2, 0, 0); else { if (z + size.z > 175 && z > -105) { col += wide + 12; z = -105; wide = 0; } p = V(col + size.x / 2, 0, z + size.z / 2); z += size.z + 10; wide = Math.max(wide, size.x); } spots.set(id, p); return p; }
  const rootPose = (k) => { gc.root.quaternion.identity().slerp(FLIP, k); gc.root.position.set(0, TOP * k + Math.sin(Math.PI * k) * 45, 0); gc.root.updateMatrixWorld(true); };
  // parts on the table stay put while the console turns over
  const settle = () => { for (const [id, r] of out) if (r.world) put(id, r.world.p, r.world.q); }, put = (id, p, q) => { const o = gc.parts.get(id), m = new THREE.Matrix4().compose(p, q, V(1, 1, 1)); o.parent.updateWorldMatrix(true, false); m.premultiply(o.parent.matrixWorld.clone().invert()); m.decompose(o.position, o.quaternion, V()); };
  const cables = () => { for (const [cable, end] of [['front-ribbon', 'front-panel'], ['power-lead', 'fan-assembly']]) if (gc.parts.has(cable)) gc.show(cable, !isOut(end) && !isOut('motherboard')); };
  const way = (id) => { return (UNDER.test(id) ? V(0, -1, 0) : id.startsWith('screw') ? V(0, 1, 0) : id === 'rear-panel' ? V(0, 0, -1) : id === 'front-panel' ? V(0, 0, 1) : V(0, 1, 0)).applyQuaternion(gc.root.quaternion); };
  /** One movement: { id, sec, screw, way, step(t) }. Run step from 0 to 1. The part counts as moved from the start. */
  function move(id) {
    const o = gc.parts.get(id), screw = id.startsWith('screw'), taking = !isOut(id); gc.root.updateMatrixWorld(true); let from, to, dir = way(id);
    const pose = () => { const p = V(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, V()); return { p, q }; };
    if (taking) { from = pose(); const b = new THREE.Box3().setFromObject(o), s = b.getSize(V()), c = b.getCenter(V()), sp = spot(id, s); to = screw ? { p: V(sp.x, 3, sp.z), q: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2) } : { p: from.p.clone().add(V(sp.x - c.x, 0.3 - b.min.y, sp.z - c.z)), q: from.q.clone() }; out.set(id, { local: { p: o.position.clone(), q: o.quaternion.clone() } }); }
    else { from = out.get(id).world; const l = out.get(id).local, m = new THREE.Matrix4().compose(l.p, l.q, V(1, 1, 1)); o.parent.updateWorldMatrix(true, false); m.premultiply(o.parent.matrixWorld); const p = V(), q = new THREE.Quaternion(); m.decompose(p, q, V()); to = { p, q }; }
    const seat = taking ? from : to, table = taking ? to : from, rise = screw ? (UNDER.test(id) ? 64 : 26) : UNDER.test(id) ? 45 : /panel/.test(id) ? 34 : id === 'shell-top' ? 120 : 95, high = Math.max(seat.p.y + dir.y * rise, table.p.y) + (screw ? 0 : 15), path = [seat.p, seat.p.clone().addScaledVector(dir, rise)]; if (!screw) path.push(V(path[1].x, Math.max(high, path[1].y), path[1].z)); path.push(V(table.p.x, screw ? Math.max(60, path[1].y) : Math.max(high, table.p.y + 20), table.p.z), table.p);
    const marks = [0]; for (let i = 1; i < path.length; i++) marks.push(marks[i - 1] + path[i].distanceTo(path[i - 1])); const L = marks.at(-1), sec = screw ? 1.9 : clamp(L / 330, 1.1, 2.2), turn = 0.58; if (!taking) out.get(id).world = null; cables();
    const where = (d) => { let i = 1; while (i < path.length - 1 && marks[i] < d) i++; const l = marks[i] - marks[i - 1]; return path[i - 1].clone().lerp(path[i], l ? clamp((d - marks[i - 1]) / l, 0, 1) : 1); };
    return { id, sec, screw, taking, way: dir, rise, step(t) { const u = taking ? t : 1 - t, q = seat.q.clone().slerp(table.q, clamp(u, 0, 1)); let d; if (screw) { d = u < turn ? ease(u / turn) * rise : rise + ease((u - turn) / (1 - turn)) * (L - rise); q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.min(u / turn, 1) * Math.PI * 6)); } else d = ease(u) * L;
      if (t >= 1 && !taking) { const l = out.get(id).local; o.position.copy(l.p); o.quaternion.copy(l.q); out.delete(id); cables(); } else { const p = t >= 1 ? table.p : where(d), qq = t >= 1 ? table.q : q; put(id, p, qq); if (t >= 1) out.get(id).world = { p: p.clone(), q: qq.clone() }; } gc.root.updateMatrixWorld(true); gc.updateRibbon(); } };
  }
  return {
    plan, move, isOut, before, can: (id) => here(id), out, get over() { return over; },
    /** Does this part need the console upside down? null when either way is fine. */
    side: (id) => UNDER.test(id) ? 1 : 0,
    /** Turn the console over. k goes from 0, standing, to 1, upside down. */
    turn(k) { if (!over) { const b = new THREE.Box3(); for (const o of gc.root.children) if (o.visible && !out.has(o.userData.part)) b.expandByObject(o); TOP = b.max.y + 1; } over = k; rootPose(k); settle(); },
    /** Everything back at once. */
    reset() { for (const [id, r] of [...out].reverse()) { const o = gc.parts.get(id); o.position.copy(r.local.p); o.quaternion.copy(r.local.q); } out.clear(); over = 0; gc.root.position.set(0, 0, 0); gc.root.quaternion.identity(); cables(); gc.updateRibbon(); spots.clear(); sx = 0; col = 112; z = -105; wide = 0; },
  };
}
