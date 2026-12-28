// Artwork for the game disc, a motor that spins it up and lets it slow down, and a lid you can see through.
import * as THREE from 'three';
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the label. Original artwork, because the ones on real games belong to their publishers ----
function label(stage, S = 1024) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), R = S / 2, FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif'; c.width = c.height = S; x.scale(R / 100, R / 100); x.translate(100, 100);
  const fill = (style, draw) => { x.beginPath(); draw(); x.fillStyle = style; x.fill(); }, poly = (p) => { x.moveTo(...p[0]); for (const q of p.slice(1)) x.lineTo(...q); x.closePath(); }, fade = (y0, y1, ...stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  x.fillStyle = fade(-100, 30, '#0d0a2c', '#35218a', '#c2417f'); x.fillRect(-100, -100, 200, 200);
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) fill(`rgba(255,255,255,${0.35 + rnd() * 0.6})`, () => x.arc(rnd() * 200 - 100, rnd() * 95 - 100, 0.25 + rnd() * 0.6, 0, 7));
  // a striped sun behind the horizon
  x.save(); x.beginPath(); for (let y = -40, h = 13; y < 30; y += h + 2.2, h = Math.max(2, h - 2)) x.rect(-100, y - 14, 200, h); x.clip(); fill(fade(-50, 26, '#ffe27a', '#ff9a3c', '#ff4f6d'), () => x.arc(34, -8, 40, 0, 7)); x.restore();
  // the ground, with a grid running to the horizon
  x.fillStyle = fade(26, 100, '#23104f', '#0b0722'); x.fillRect(-100, 26, 200, 80); x.strokeStyle = '#7d6bff'; x.lineWidth = 0.7; x.beginPath(); for (let i = -14; i <= 14; i++) { x.moveTo(i * 7, 26); x.lineTo(i * 34, 100); } for (let i = 0, y = 26; y < 100; i++, y += 1.6 + i * 1.7) { x.moveTo(-100, y); x.lineTo(100, y); } x.stroke();
  // a cube coming apart, which is what the site does
  const cube = (cx, cy, s, lift) => { const w = s * 0.87, h = s / 2; fill('#5a48c9', () => poly([[cx - w, cy - h], [cx, cy], [cx, cy + s], [cx - w, cy + h]])); fill('#34277f', () => poly([[cx + w, cy - h], [cx, cy], [cx, cy + s], [cx + w, cy + h]])); fill('#ffb648', () => poly([[cx - w, cy - h], [cx, cy], [cx + w, cy - h], [cx, cy - s]])); fill('#b9adff', () => poly([[cx - w, cy - h - lift], [cx, cy - lift], [cx + w, cy - h - lift], [cx, cy - s - lift]])); fill('#7f6eea', () => poly([[cx - w, cy - h - lift], [cx, cy - lift], [cx, cy - lift + 3], [cx - w, cy - h - lift + 3]])); fill('#5243b5', () => poly([[cx + w, cy - h - lift], [cx, cy - lift], [cx, cy - lift + 3], [cx + w, cy - h - lift + 3]])); }; cube(-60, 4, 20, 13);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `italic 900 23px ${FONT}`; x.fillText('DEMO DISC', 0, 62); x.fillStyle = '#ffcf6b'; x.font = `700 8px ${FONT}`; x.fillText('gamecube.guide', 0, 75);
  // words around the top edge
  x.fillStyle = '#ffffffd0'; x.font = `700 6px ${FONT}`; const words = 'TAKE IT APART  •  PUT IT BACK TOGETHER'; [...words].forEach((ch, i) => { x.save(); x.rotate((i - (words.length - 1) / 2) * 0.054); x.fillText(ch, 0, -88); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = stage.renderer.capabilities.getMaxAnisotropy(); return t;
}
/** Dresses the disc and the lid. Call it once the page is set up, because it listens to what the page does to the model. */
export function createDisc(gc, stage) {
  const art = new THREE.Mesh(new THREE.RingGeometry(11.5, 39.3, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: label(stage), roughness: 0.3, metalness: 0.1 }));
  art.name = 'disc:art'; art.position.y = 1.24; art.receiveShadow = true; art.userData.onFilm = true; gc.parts.get('disc').add(art);

  // ---- the motor. As on the console, it runs with the power on and the lid shut, and stops when the lid opens ----
  const TOP = 14; let speed = 0, running = false, open = 0;
  const wanted = () => !calm && !$('explore').hidden && $('power').checked && $('disc').checked && open < 0.02 ? TOP : 0;
  // It keeps its own time and stays out of stage.tasks, because the viewer waits for those to finish before it builds the controllers and cards.
  function wake() { if (running || !wanted()) return; running = true; let last = performance.now(); requestAnimationFrame(function turn(now) { const dt = Math.min(0.05, Math.max(0, now - last) / 1000), to = wanted(); last = now; speed = to > speed ? Math.min(to, speed + dt * 9) : Math.max(to, speed - dt * 7); art.rotation.y -= speed * dt; stage.draw(); if (speed || to) requestAnimationFrame(turn); else running = false; }); }

  // ---- the lid. Its pieces get materials of their own, so it can turn clear while the case stays solid ----
  const M = gc.materials, lid = gc.parts.get('disc-lid'), CLEAR = { shell: 0.13, jewel: 0.1, label: 0.2, ink: 0.09, shellInk: 0.09, inkGrey: 0.09, emboss: 0.15 }, own = {}, pieces = [];
  lid.traverse((o) => { const k = o.isMesh && Object.keys(CLEAR).find(k => M[k] === o.material); if (!k) return; if (!own[k]) { const from = M[k], m = own[k] = from.clone(); m.color = from.color; for (const p of ['metalness', 'roughness']) Object.defineProperty(m, p, { get: () => from[p], set() {} }); m.userData.solid = [from.transparent, from.opacity, from.depthWrite]; } o.material = own[k]; pieces.push([o, k]); }); // sharing the colour keeps the lid in step with the console colour
  let xray = false; const see = () => $('clear').checked && !$('explore').hidden;
  function paint() { const on = see(); for (const [o, k] of pieces) { const through = on || (xray && (k === 'shell' || k === 'jewel')), [t, a, d] = own[k].userData.solid; for (const m of new Set([own[k], o.material])) { if (m.name !== k) continue; m.transparent = through || t; m.opacity = on ? CLEAR[k] : through ? 0.16 : a; m.depthWrite = through ? false : d; m.needsUpdate = true; } o.castShadow = !on && !own[k].userData.flat; } stage.draw(); }

  const after = (name, fn) => { const was = gc[name]; gc[name] = (...a) => { const r = was.apply(gc, a); fn(...a); return r; }; };
  after('lid', (t) => { open = t; wake(); }); after('light', wake); after('show', wake); after('xray', (on) => { xray = !!on; paint(); }); after('ghost', paint);
  $('clear').onchange = () => { paint(); if (see() && +$('explode').value < 0.02) stage.fly([120, 390, 230], [0, 66, 0], 1); }; // from above, where the disc is in view
  $('clear').disabled = false; paint(); wake();
}
