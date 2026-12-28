// The viewer page: an Explore mode for looking at parts and an install guide that plays data/install.json.
// Address options: #explore/<part id> or #guide/<solder|solderless>/<step number>.
import * as THREE from 'three';
import { createStage } from './stage.js';
import { createGameCube, createProcedure, createTeardown, clearView, accelerate, CASES } from '../src/index.js';
const $ = (id) => document.getElementById(id), el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, props);
const load = (f) => fetch(`../data/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}.json did not load`); return r.json(); });
let stage, gc, info, guide;
try { stage = createStage($('view')); } catch { $('wait').textContent = 'This page needs WebGL to draw the model, and your browser has it turned off.'; throw new Error('No WebGL'); }
try { const [c, p, i, g] = await Promise.all(['console', 'picoloader-parts', 'parts', 'install'].map(load)); info = i; guide = g; await new Promise(r => setTimeout(r)); gc = createGameCube({ console: c, picoloader: p, parts: i }); } catch (e) { $('wait').textContent = `The model did not load. ${e.message}`; throw e; }
$('wait').remove(); stage.scene.add(gc.root); gc.show('disc', false); accelerate(gc); const tear = createTeardown(gc);
const HOME = [[235, 250, 430], [0, 52, 0]]; let speed = 1, mode = 'explore', picked = null, running = 0, step = 1, proc = null;

// ---- explore ----
for (const [k, c] of Object.entries(CASES)) $('colour').append(el('option', c.name, { value: k }));
const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const say = (text) => { $('say').textContent = text; }, name = (id) => info.parts[id]?.name || id, lc = (s) => s[0].toLowerCase() + s.slice(1);
let skipping = false, busy = false, lidOn = 0, note = ''; const flaps = new Map();
/** What a click does to a part: { label, run, now }. now: the click does it straight away. Otherwise the click selects the part and the button in the panel does it. */
function deed(id) {
  if (!id || !visible(gc.parts.get(id))) return null; const taken = tear.isOut(id), topOff = tear.isOut('shell-top');
  if (id === 'button-power' && !topOff) return { label: $('power').checked ? 'Turn off' : 'Turn on', now: true, run: () => press(id, () => { $('power').checked = !$('power').checked; $('power').dispatchEvent(new Event('change')); }) };
  if (id === 'button-reset' && !topOff) return { label: 'Press reset', now: true, run: () => press(id, () => { if ($('power').checked) { gc.light(false); setTimeout(() => { gc.light($('power').checked); stage.draw(); }, 260); } }) };
  if ((id === 'button-open' || id === 'disc-lid' || (id === 'jewel' && !taken)) && !topOff) return { label: lidOn ? 'Close the lid' : 'Open the lid', now: true, run: async () => { if (tear.over) await turnOver(0); const go = () => { $('lid').checked = !lidOn; return swing(); }; return id === 'button-open' ? press(id, go) : go(); } };
  if (id === 'disc') return { label: 'Take the disc out', now: true, run: () => { $('disc').checked = false; gc.show('disc', false); pick(null); } };
  if (id === 'spindle' && lidOn && !tear.isOut('drive')) return { label: 'Put a disc in', now: true, run: () => { $('disc').checked = true; gc.show('disc', true); pick('disc'); } };
  if (id.startsWith('door-slot')) return { label: flaps.get(id) ? 'Close the flap' : 'Push the flap in', now: true, run: async () => { const a = flaps.get(id) || 0, b = a ? 0 : 1, o = gc.parts.get(id); flaps.set(id, b); await stage.animate(0.45, (k) => { o.rotation.x = (a + (b - a) * k) * 1.35; }); } };
  if (!tear.can(id)) return null; const screw = id.startsWith('screw'), cover = id.startsWith('cover-');
  return { label: screw ? (taken ? 'Screw it back in' : 'Unscrew it') : taken ? 'Put it back' : cover ? 'Take the cover off' : 'Take it out', now: screw || cover || taken, blocked: tear.before(id), run: () => doPlan(tear.before(id).length ? tear.plan(id) : [id]) };
}
const press = async (id, then) => { const o = gc.parts.get(id), y = o.position.y; await stage.animate(0.12, (k) => { o.position.y = y - 1.3 * k; }); const p = then(); await stage.animate(0.16, (k) => { o.position.y = y - 1.3 * (1 - k); }); o.position.y = y; return p; };
const swing = async () => { const a = lidOn, b = $('lid').checked ? 1 : 0; lidOn = b; if (a !== b) await stage.animate(0.7, (k) => gc.lid(a + (b - a) * k)); };
async function turnOver(to) { const a = tear.over; if (a === to) return; if (lidOn) { $('lid').checked = false; await swing(); } stage.fly(to ? [170, 430, 330] : HOME[0], [0, to ? 70 : 52, 0], 1.3); if (skipping) return tear.turn(to); await stage.animate(1.4, (k) => tear.turn(skipping ? to : a + (to - a) * k)); }
/** Does moves one after another. The camera goes to each screw first, so you can see it turn. */
async function doPlan(ids) {
  const me = running; $('skip').hidden = ids.length < 3; for (const id of ids) { if (me !== running) return; const need = tear.side(id); if (need !== tear.over) await turnOver(need); if (!tear.isOut(id) && id === 'shell-top') { $('disc').checked = false; gc.show('disc', false); }
    let done = false; const put = tear.isOut(id), mv = tear.move(id), view = { eye: stage.camera.position.toArray(), at: stage.controls.target.toArray() };
    say(`${put ? 'Putting back' : 'Taking out'} the ${lc(name(id))}${ids.length > 1 ? ` (${ids.indexOf(id) + 1} of ${ids.length})` : ''}`);
    if (skipping) { mv.step(1); stage.draw(); continue; } gc.highlight(mv.screw ? [id] : [], '#ffa726', 0.2);
    if (mv.screw) { if (put) mv.step(0.9999); const w = clearView(gc, id, { way: mv.way, len: mv.rise, near: view }); if (put) mv.step(0); await stage.fly(w.eye, w.at, 0.7); await stage.wait(0.1); } else if (ids.length > 1 && stage.camera.position.distanceTo(stage.controls.target) < 330) await stage.fly(...(tear.over ? [[170, 430, 330], [0, 70, 0]] : [[HOME[0][0] * 1.25, HOME[0][1] * 1.25, HOME[0][2] * 1.25], [30, 52, 0]]), 0.8);
    await stage.animate(mv.sec / speed, (k) => { if (me === running && !done) { done = skipping || k >= 1; mv.step(done ? 1 : k); } }, mv.screw); } say('');
  if (skipping) { skipping = false; stage.fly(...(tear.over ? [[170, 430, 330], [0, 70, 0]] : [HOME[0].map(v => v * 1.4), [50, 40, 10]]), 0.8); }
}
/** Runs one thing at a time, then refreshes the panel. */
async function act(id) { const d = deed(id); if (!d || busy) return; busy = true; note = ''; pick(id); document.body.classList.add('busy'); try { await d.run(); } finally { busy = false; skipping = false; $('skip').hidden = true; document.body.classList.remove('busy'); if (mode === 'explore') { pick(picked && visible(gc.parts.get(picked)) ? picked : null); tidy(); } } }
const tidy = () => { $('tidy').disabled = !tear.out.size && !tear.over; $('over').textContent = tear.over ? 'Turn it upright' : 'Turn it over'; };
/** Straight back to a whole console, with nothing moving. */
function restore() { running++; tear.reset(); for (const [id] of flaps) gc.parts.get(id).rotation.x = 0; flaps.clear(); say(''); tidy(); }
function pick(id, look) {
  picked = id; const p = info.parts[id]; gc.highlight(); gc.ghost(id && look && p.group !== 'case' && !tear.isOut(id) ? [id] : []); gc.highlight(id ? [id] : [], '#2f8cff', look && p.group !== 'case' ? 0.12 : id?.startsWith('screw') ? 0.2 : 0.45); const box = $('info'); box.replaceChildren(); for (const b of $('list').querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.id === id); if (mode === 'explore') history.replaceState(null, '', id ? `#explore/${id}` : '#explore');
  if (p) { const d = deed(id); box.append(el('h2', p.name), el('p', p.text)); const row = el('div', '', { className: 'links' }), hidden = !visible(gc.parts.get(id)), a = el('button', 'Look closer'), b = el('button', hidden ? 'Show' : 'Hide'), c = el('button', 'Clear');
    if (d) { const first = d.blocked || [], back = tear.isOut(id); if (first.length) { const names = first.some(k => k.startsWith('screw')) && first.length > 2 ? `${first.filter(k => k.startsWith('screw')).length} screws${first.filter(k => !k.startsWith('screw')).map(k => `, ${lc(name(k))}`).join('')}` : first.map(k => lc(name(k))).join(', '); box.append(el('p', `${back ? 'Goes back before this' : 'Comes off first'}: ${names}.`, { className: 'first' })); } const n = first.length ? tear.plan(id).length : 1, go = el('button', n > 1 ? `${d.label} (${n} steps)` : d.label, { className: 'main', disabled: busy }); go.onclick = () => act(id); row.append(go); }
    a.onclick = () => closer(id); b.onclick = () => { if (hidden) { for (let o = gc.parts.get(id); o && o !== gc.root; o = o.parent) o.visible = true; } else gc.show(id, false); pick(id); }; c.onclick = () => pick(null); row.append(a, b, c); box.append(row); }
  if (look) closer(id); stage.draw();
}
function closer(id) { const b = new THREE.Box3().setFromObject(gc.parts.get(id)), c = b.getCenter(new THREE.Vector3()), r = Math.max(14, b.getSize(new THREE.Vector3()).length() / 2), d = stage.camera.position.clone().sub(stage.controls.target).normalize().multiplyScalar(r * 4.4 + 30).add(c); d.y = Math.max(d.y, 12); stage.fly(d.toArray(), c.toArray()); }
function list(q = '') { const box = $('list'); box.replaceChildren(); q = q.trim().toLowerCase(); for (const [g, name] of Object.entries(info.groups)) { const rows = Object.entries(info.parts).filter(([id, p]) => p.group === g && (!q || `${id} ${p.name} ${p.text}`.toLowerCase().includes(q)) && (!p.mod || p.mod === gc.mod) && gc.exists(id)); if (!rows.length) continue; box.append(el('h3', name)); for (const [id, p] of rows) { const b = el('button', p.name); b.dataset.id = id; b.setAttribute('aria-current', id === picked); b.onclick = () => pick(id, true); box.append(b); } } if (!box.children.length) box.append(el('p', 'No part matches that.')); }
let apart = -1; function setExplore() { const x = +$('explode').value; if (x !== apart) { if (tear.out.size || tear.over) restore(); gc.explode(x); apart = x; } lidOn = $('lid').checked && x < 0.02 ? 1 : 0; gc.lid(lidOn); gc.show('disc', $('disc').checked); gc.xray($('xray').checked); gc.light($('power').checked); gc.picoLight($('power').checked); $('lid').disabled = x >= 0.02; stage.draw(); }
let framed = 0; $('explode').oninput = () => { const x = +$('explode').value; if (Math.abs(x - framed) > 0.12 || (x === 0 && framed)) { framed = x; stage.fly([HOME[0][0] * (1 + x * 0.75), HOME[0][1] * (1 + x * 0.35), HOME[0][2] * (1 + x * 0.75)], [0, 52 + x * 58, 0], 0.7); } setExplore(); };
for (const id of ['xray', 'disc', 'power']) $(id).onchange = setExplore; $('lid').onchange = swing;
$('over').onclick = async () => { if (busy) return; busy = true; if (+$('explode').value) { $('explode').value = 0; setExplore(); } await turnOver(tear.over ? 0 : 1); busy = false; tidy(); pick(picked); };
$('skip').onclick = () => { skipping = true; $('skip').hidden = true; };
$('tidy').onclick = () => { restore(); busy = false; pick(null); setExplore(); stage.fly(...HOME, 0.8); };
$('colour').onchange = () => { gc.colour($('colour').value); pick(picked); }; for (const [k, r] of Object.entries(gc.data.revisions)) $('revision').append(el('option', r.name, { value: k })); $('revision').onchange = () => { restore(); pick(null); gc.revise($('revision').value); $('boards').textContent = `Boards: ${gc.data.revisions[gc.revision].boards}`; list($('find').value); setExplore(); }; $('boards').textContent = `Boards: ${gc.data.revisions[gc.revision].boards}`;
$('mod').onchange = () => { restore(); pick(null); gc.fit($('mod').value); apart = -1; setExplore(); list($('find').value); }; $('find').oninput = () => list($('find').value);
let spinning = false; const spin = () => { const on = mode === 'explore' && $('power').checked && !matchMedia('(prefers-reduced-motion: reduce)').matches; if (on && !spinning) { spinning = true; stage.tasks.add((dt) => { if (!(mode === 'explore' && $('power').checked)) { spinning = false; return false; } gc.parts.get('fan-rotor').rotation.x += dt * 14; const d = gc.parts.get('disc'); if (d.visible) d.rotation.y -= dt * 20; }); } }; $('power').addEventListener('change', spin);
// ---- pointing and clicking. One click works buttons, lids, covers and screws. Anything bigger is selected first, and a double click or the button in the panel takes it out ----
const canvas = stage.renderer.domElement, ray = new THREE.Raycaster(), tip = $('tip'); ray.firstHitOnly = true; let down, hoverId = null, spot = null;
function under(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), stage.camera); const clear = $('xray').checked, list = []; (function walk(o) { if (!o.visible) return; if (o.isMesh && !(clear && o.material.opacity < 0.5)) list.push(o); for (const c of o.children) walk(c); })(gc.root); let o = ray.intersectObjects(list, false)[0]?.object; while (o && !o.userData.part) o = o.parent; return o?.userData.part || null; }
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; tip.hidden = true; });
canvas.addEventListener('pointerup', (e) => { if (mode !== 'explore' || busy || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; down = null; const id = under(e), d = +$('explode').value ? null : deed(id); if (d?.now && !d.blocked?.length) act(id); else pick(id); });
canvas.addEventListener('dblclick', (e) => { if (mode !== 'explore' || busy || +$('explode').value) return; const id = under(e), d = deed(id); if (d && !d.now) act(id); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || e.buttons || mode !== 'explore') { tip.hidden = true; return; } if (!spot) requestAnimationFrame(() => { const at = spot; spot = null; if (mode !== 'explore' || busy) { tip.hidden = true; canvas.style.cursor = ''; return; } hoverId = under(at); tip.hidden = !hoverId; canvas.style.cursor = hoverId ? 'pointer' : ''; if (!hoverId) return; const d = +$('explode').value ? null : deed(hoverId); tip.replaceChildren(el('strong', name(hoverId))); if (d) tip.append(el('span', d.blocked?.length ? 'Click to see what comes first' : d.now ? `Click: ${lc(d.label)}` : `Double-click: ${lc(d.label)}`)); const r = canvas.getBoundingClientRect(); tip.style.left = `${Math.min(at.clientX - r.left + 16, r.width - tip.offsetWidth - 8)}px`; tip.style.top = `${Math.min(at.clientY - r.top + 18, r.height - tip.offsetHeight - 8)}px`; }); spot = e; });
canvas.addEventListener('pointerleave', () => { spot = null; tip.hidden = true; });

// ---- guide ----
for (const [k, v] of Object.entries(guide.versions)) $('version').append(el('option', v.name, { value: k }));
function openGuide(version, n = 1) { proc = createProcedure(gc, guide, version); const ol = $('steps'); ol.replaceChildren(...proc.steps.map((s, i) => { const li = el('li'), b = el('button'); b.append(el('span', i + 1), el('span', s.title)); b.onclick = () => go(i + 1); li.append(b); return li; })); go(Math.min(Math.max(1, n), proc.count), false); }
async function go(n, play = true) {
  const s = proc.steps[n - 1], me = ++running; step = n; gc.highlight(); history.replaceState(null, '', `#guide/${$('version').value}/${n}`); const box = $('step'); box.replaceChildren(el('p', `Step ${n} of ${proc.count}`, { className: 'count' }), el('h2', s.title), el('p', s.text)); if (s.caution) box.append(el('p', s.caution, { className: 'warn' })); if (s.note) box.append(el('p', s.note)); if (s.tools.length) box.append(el('p', `You need: ${s.tools.map(t => guide.tools[t]).join(', ')}.`, { className: 'tools' }));
  const src = el('p', '', { className: 'src' }); for (const l of [...(s.links || []), { text: 'Original instructions with photos', url: s.source }]) src.append(el('a', l.text, { href: l.url, target: '_blank', rel: 'noopener' }), ' '); box.append(src);
  [...$('steps').querySelectorAll('button')].forEach((b, i) => i === n - 1 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); $('prev').disabled = n === 1; $('next').disabled = n === proc.count;
  if (!play) { proc.show(n, 1); stage.fly(s.camera.eye, s.camera.at, 0); } else { proc.show(n, 0); if (s.highlight) gc.highlight(s.highlight); stage.draw(); await stage.fly(s.camera.eye, s.camera.at, 1); if (me !== running) return; proc.shots(n); proc.show(n, 0); await stage.wait(0.25); if (me !== running) return; const steer = stage.steer(); await stage.animate(proc.seconds[n] / speed, (t) => { if (me !== running) return; proc.show(n, t); steer(proc.camera(n, t)); }, true); if (me === running && proc.clips[n].at(-1)?.screw) { await stage.wait(0.5); if (me === running && steer(proc.camera(n, 1))) await stage.fly(s.camera.eye, s.camera.at, 0.9); } }
  if (me !== running) return; gc.highlight(s.highlight || [], '#2f8cff', 0.07); stage.draw();
}
$('prev').onclick = () => go(step - 1); $('next').onclick = () => go(step + 1); $('replay').onclick = () => go(step); $('speed').onchange = () => { speed = +$('speed').value; }; $('version').onchange = () => { gc.highlight(); openGuide($('version').value, 1); };
addEventListener('keydown', (e) => { if (mode !== 'guide' || /INPUT|SELECT/.test(e.target.tagName) || e.target.role === 'tab') return; if (e.key === 'ArrowRight' && step < proc.count) go(step + 1); if (e.key === 'ArrowLeft' && step > 1) go(step - 1); });

function setMode(m, a, b) { mode = m; restore(); busy = false; tip.hidden = true; apart = -1; $('stagebar').hidden = m !== 'explore'; for (const k of ['explore', 'guide']) { $(k).hidden = k !== m; $(`tab-${k}`).setAttribute('aria-selected', k === m); $(`tab-${k}`).tabIndex = k === m ? 0 : -1; } gc.highlight(); gc.ghost();
  if (m === 'guide') { gc.xray(false); if (guide.versions[a]) $('version').value = a; openGuide($('version').value, +b || 1); }
  else { proc = null; gc.root.position.set(0, 0, 0); gc.root.rotation.set(0, 0, 0); for (const [id, o] of gc.parts) if (!info.parts[id]?.mod) o.visible = true; gc.mod = $('mod').value; gc.reset(); setExplore(); spin(); stage.fly(...HOME, 0); list($('find').value); pick(info.parts[a] ? a : null, !!info.parts[a]); } stage.draw(); }
for (const k of ['explore', 'guide']) $(`tab-${k}`).onclick = () => setMode(k); document.querySelector('.tabs').onkeydown = (e) => { if (/Arrow(Left|Right)/.test(e.key)) { const k = mode === 'explore' ? 'guide' : 'explore'; setMode(k); $(`tab-${k}`).focus(); } };
const fromAddress = () => { const [m, a, b] = location.hash.slice(1).split('/'); setMode(m === 'guide' ? 'guide' : 'explore', a, b); }; addEventListener('hashchange', fromAddress); fromAddress();
Object.assign(window, { gc, stage, viewer: { go, pick, setMode, get proc() { return proc; } }, ready: true });
