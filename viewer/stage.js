// Camera, light and drawing. Draws only when something changes, so it costs nothing while you look.
import * as THREE from 'three'; import { blend } from '../src/view.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export function createStage(box) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; box.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 5, 4000), pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#fff4e6', 2.0); key.position.set(160, 420, 260); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -400, right: 400, top: 380, bottom: -380, near: 10, far: 1100 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.35; key.shadow.radius = 4; scene.add(key, key.target); const rim = new THREE.DirectionalLight('#cfe0ff', 0.8); rim.position.set(-300, 180, -260); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.dampingFactor = 0.09; ctl.minDistance = 25; ctl.maxDistance = 1500; ctl.target.set(0, 50, 0);
  let dirty = 2; const tasks = new Set(), draw = () => { dirty = Math.max(dirty, 2); }; ctl.addEventListener('change', draw);
  let side = 0; const lens = () => { const w = box.clientWidth, h = box.clientHeight; if (side) cam.setViewOffset(w, h, -side / 2, 0, w, h); else cam.clearViewOffset(); draw(); };
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); lens(); }; new ResizeObserver(size).observe(box); size();
  let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const t of tasks) if (t(dt) === false) tasks.delete(t); else draw(); ctl.update(); if (dirty > 0) { dirty--; r.render(scene, cam); } }; requestAnimationFrame(loop);
  const ease = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Run fn(0 to 1) over some seconds. Returns a promise. */
  const animate = (sec, fn, even) => new Promise(done => { if (calm || sec <= 0) { fn(1); draw(); return done(); } let t = 0; tasks.add((dt) => { t = Math.min(1, t + dt / sec); fn(even ? t : ease(t)); if (t >= 1) { done(); draw(); return false; } }); });
  const wait = (sec) => calm ? Promise.resolve() : new Promise(r => setTimeout(r, sec * 1000)); let flight = 0; const fly = (pos, target, sec = 0.9) => { const me = ++flight, from = { eye: cam.position.toArray(), at: ctl.target.toArray() }, p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target), k = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 1.1 : 1; p1.sub(t1).multiplyScalar(k).add(t1); return animate(sec, (t) => { if (me !== flight) return; const v = blend(from, { eye: p1.toArray(), at: t1.toArray() }, t); cam.position.set(...v.eye); ctl.target.set(...v.at); }); }; 
  /** Moves the picture over to make room for a panel this many pixels wide at the left. */
  let shifting = 0; const shift = (to, sec = 0.35) => { const me = ++shifting, from = side; if (to === from) return; animate(sec, (t) => { if (me === shifting) { side = from + (to - from) * t; lens(); } }); };
  /** Lets fn(t) steer the camera through { eye, at } until the person takes over by dragging or scrolling. */
  const steer = () => { const me = ++flight; return (v) => { if (me !== flight) return false; const k = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 1.1 : 1; cam.position.set(...v.eye.map((q, i) => v.at[i] + (q - v.at[i]) * k)); ctl.target.set(...v.at); draw(); return true; }; }; for (const e of ['pointerdown', 'wheel']) r.domElement.addEventListener(e, () => flight++, { passive: true });
  return { renderer: r, scene, camera: cam, controls: ctl, draw, animate, wait, fly, shift, steer, floor, key, tasks };
}
