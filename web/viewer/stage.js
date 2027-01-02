// Camera, light and drawing. Draws only when something changes, so it costs nothing while you look. Shadows are only made again when the model changes, not when just the camera moves.
import * as THREE from 'three'; import { blend } from '../src/view.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export function createStage(box) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; box.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 5, 4000), pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#fff4e6', 2.0); key.position.set(160, 420, 260); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -400, right: 400, top: 380, bottom: -380, near: 10, far: 1100 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.35; key.shadow.radius = 4; scene.add(key, key.target); const rim = new THREE.DirectionalLight('#cfe0ff', 0.8); const RIM = [-300, 180, -260]; rim.position.set(...RIM); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.dampingFactor = 0.09; ctl.minDistance = 25; ctl.maxDistance = 1500; ctl.target.set(0, 50, 0);
  let dirty = 2, stale = true, wide = null; const tasks = new Set(), still = new WeakSet(); /* the tasks that only move the camera */
  /** draw(): the model has changed. look(): only the camera has. The first and the last picture of a movement always get fresh shadows. */
  const look = () => { if (!dirty) stale = true; dirty = Math.max(dirty, 2); }, draw = () => { look(); stale = true; }; ctl.addEventListener('change', look);
  let held = []; const over = new THREE.Vector3(); /* the part on its own, and the way from it to a light over your left shoulder, so that no side of it is dark */
  const render = () => { if (held.length) rim.position.copy(cam.position).sub(ctl.target).normalize().add(over.set(-0.35, 0.45, 0).applyQuaternion(cam.quaternion)); r.shadowMap.needsUpdate = stale; stale = false; r.render(scene, cam); };
  // ---- sharpness: full whenever the picture is at rest. A computer that cannot keep up gets fewer pixels while something moves ----
  const full = Math.min(devicePixelRatio, 2), least = Math.min(full, 0.75); let pace = full, slow = 0, fast = 0, seen = 0, rest = 0, late = false; const sharp = (k) => { if (r.getPixelRatio() !== k) { r.setPixelRatio(k); if (wide) spread(); } };
  const keepUp = (gap) => {
    if (gap > 90 && !late) { late = true; return; } /* one long gap: the page was busy or hidden, not the graphics chip */ late = gap > 90;
    if (gap > 24) { slow += late ? 4 : 1; fast = 0; } else if (++fast > 20) slow = 0; if (slow >= 8 && pace > least) { pace = Math.max(least, pace * (gap > 50 ? 0.6 : 0.8)); slow = 0; } sharp(pace); };
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; if (wide) { r.setSize(innerWidth, innerHeight); spread(); return; } r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }; new ResizeObserver(size).observe(box); size();
  let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const t of tasks) if (t(dt) === false) tasks.delete(t); else if (still.has(t)) look(); else draw(); ctl.update();
    if (dirty > 0) { if (seen) keepUp(now - seen); seen = rest = now; if (!--dirty) stale = true; render(); } else { seen = slow = 0; if (now - rest > 150 && r.getPixelRatio() !== full) { sharp(full); render(); } } }; requestAnimationFrame(loop);
  const ease = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Run fn(0 to 1) over some seconds. Returns a promise. */
  const animate = (sec, fn, even, camera) => new Promise(done => { if (calm || sec <= 0) { fn(1); draw(); return done(); } let t = 0; const task = (dt) => { t = Math.min(1, t + dt / sec); fn(even ? t : ease(t)); if (t >= 1) { done(); draw(); return false; } }; if (camera) still.add(task); tasks.add(task); });
  const wait = (sec) => calm ? Promise.resolve() : new Promise(r => setTimeout(r, sec * 1000)); let flight = 0; const fly = (pos, target, sec = 0.9) => { const me = ++flight, from = { eye: cam.position.toArray(), at: ctl.target.toArray() }, p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target), k = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 1.1 : 1; p1.sub(t1).multiplyScalar(k).add(t1); return animate(sec, (t) => { if (me !== flight) return; const v = blend(from, { eye: p1.toArray(), at: t1.toArray() }, t); cam.position.set(...v.eye); ctl.target.set(...v.at); }, false, true); };
  /** Lets fn(t) steer the camera through { eye, at } until the person takes over by dragging or scrolling. */
  const steer = () => { const me = ++flight; return (v) => { if (me !== flight) return false; const k = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 1.1 : 1; cam.position.set(...v.eye.map((q, i) => v.at[i] + (q - v.at[i]) * k)); ctl.target.set(...v.at); look(); return true; }; }; for (const e of ['pointerdown', 'wheel']) r.domElement.addEventListener(e, () => flight++, { passive: true });
  // ---- for the intro: the canvas covers the whole window, and the camera draws what it would in its own box and everything around that, so nothing jumps when it goes back ----
  const now = () => { ctl.update(); stale = true; render(); }; /* a canvas is empty after its size changes: without this the model would be gone for a moment */
  const spread = () => { const b = box.getBoundingClientRect(), [x, y] = wide.at, mix = (p, q) => p + (q - p) * wide.k; cam.aspect = b.width / b.height; cam.setViewOffset(b.width, b.height, -mix(x - b.width / 2, b.left), -mix(y - b.height / 2, b.top), innerWidth, innerHeight); look(); };
  /** Puts the point of the floor under the model at a place in the window, `scale` pixels to a mm, seen from the corner like the rolling cube. Returns { settle(k), end() }. */
  const open = (at, scale) => {
    flight++; wide = { at, k: 0 }; const far = ctl.maxDistance, c = r.domElement; ctl.maxDistance = 1e4; c.classList.add('wide'); size(); const d = box.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * scale), up = 32 * Math.PI / 180, side = Math.cos(up) * Math.SQRT1_2; ctl.target.set(0, 0, 0); cam.position.set(side * d, Math.sin(up) * d, side * d); cam.far = Math.max(4000, d * 2); spread(); now();
    const from = { eye: cam.position.toArray(), at: [0, 0, 0] }; let to = null;
    return { settle(k, eye, look) { const z = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 1.1 : 1; to ||= { eye: eye.map((q, i) => look[i] + (q - look[i]) * z), at: look }; wide.k = k; const v = blend(from, to, k); cam.position.set(...v.eye); ctl.target.set(...v.at); spread(); }, end() { wide = null; c.classList.remove('wide'); cam.clearViewOffset(); cam.far = 4000; ctl.maxDistance = far; size(); now(); } };
  };
  // ---- everything a part needs before its first picture, a little in each frame ----
  const tiny = new THREE.WebGLRenderTarget(1, 1), plain = new THREE.MeshBasicMaterial(), frame = () => new Promise(done => { const t = setTimeout(done, 60); requestAnimationFrame(() => { clearTimeout(t); done(); }); });
  /** Sends the shapes of an object to the graphics chip, about `size` bytes in a frame, by drawing each into a picture of one pixel. Without this, the first time it is seen would take one long frame. */
  const upload = async (root, size = 3e6) => { const list = []; root.traverse(o => { if (o.isMesh && o.geometry.attributes.position?.count && !o.geometry.userData.sent) list.push(o); }); while (list.length) { await frame(); r.setRenderTarget(tiny); for (let n = 0; list.length && n < size;) { const o = list.pop(), g = o.geometry, was = [o.material, o.visible, o.frustumCulled]; g.userData.sent = true; o.material = plain; o.visible = true; o.frustumCulled = false; r.render(o, cam); [o.material, o.visible, o.frustumCulled] = was; for (const k in g.attributes) n += g.attributes[k].array.byteLength; } r.setRenderTarget(null); } };
  /** Gets a model ready before it joins the scene: its materials are compiled in the background, then its shapes are sent. */
  const prepare = async (root) => { await r.compileAsync(root, cam, scene).catch(() => {}); await upload(root); };
  // ---- one part on its own: the camera and the lights see a layer that only its shapes are on. The floor and everything else stay where they are, but are not drawn ----
  const far = [ctl.minDistance, ctl.maxDistance];
  /** Draws only this object, or these, about r mm in size. Pass nothing to draw everything again. */
  const only = (o, r) => { for (const h of held) h.traverse(q => q.layers.disable(1)); held = o ? [o].flat() : []; for (const h of held) h.traverse(q => q.layers.enable(1)); cam.layers.set(o ? 1 : 0); rim.intensity = o ? 2.4 : 0.8; if (!o) rim.position.set(...RIM); for (const l of [key, rim]) l.layers.enable(1); cam.near = o ? Math.min(5, Math.max(0.5, r * 0.2)) : 5; [ctl.minDistance, ctl.maxDistance] = o ? [r * 1.25 + 2, r * 14 + 60] : far; cam.updateProjectionMatrix(); draw(); };
  return { open, only, upload, prepare, look, ease, renderer: r, scene, camera: cam, controls: ctl, draw, animate, wait, fly, steer, floor, key, tasks };
}
