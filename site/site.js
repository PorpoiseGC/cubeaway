// Added to the viewer by tools/build-site.mjs, before viewer.js runs. The loading animation with its sound, and the panel you can drag on phones.
// The animation and the sounds are original. They nod to consoles of the time and copy nothing from Nintendo.
(() => {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' }), $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- loading animation: a cube rolls round a square and lights the tiles it lands on ----
  // Everything is set up before the model is built, and only moves and fades. The browser can then keep it running while the page is busy building.
  const S = 48, ROLL = 300, HOLD = 600, PATH = [[1, 0], [1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, -1], [0, -1]], LOOP = PATH.length * ROLL + HOLD;
  const solid = (size, cls) => { const o = el('div', `solid ${cls}`), h = size / 2; for (const t of ['', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(270deg)', 'rotateX(90deg)', 'rotateX(-90deg)']) { const f = el('i'); f.style.cssText = `width:${size}px;height:${size}px;margin:${-h}px;transform:${t} translateZ(${h}px)`; o.append(f); } return o; };
  let boot = null, roll = null, ending = false;
  function start() {
    boot = el('div'); boot.id = 'boot'; ending = false; const scene = el('div', 'scene'), cube = solid(S, 'small'), big = solid(S * 3, 'big'); big.style.transform = 'scale3d(0,0,0)'; let x = -S, z = -S; const frames = [], cells = [[x, z]];
    PATH.forEach(([dx, dz], i) => { const at = (deg) => `translate3d(${x}px,${-S / 2}px,${z}px) translate3d(${dx * S / 2}px,${S / 2}px,${dz * S / 2}px) rotate3d(${dz ? 1 : 0},0,${dx ? 1 : 0},${deg}deg) translate3d(${-dx * S / 2}px,${-S / 2}px,${-dz * S / 2}px)`; frames.push({ offset: i * ROLL / LOOP, transform: at(0), easing: 'cubic-bezier(.5,0,.8,.6)' }, { offset: (i + 1) * ROLL / LOOP, transform: at(dx ? dx * 90 : -dz * 90) }); x += dx * S; z += dz * S; if (i < PATH.length - 1) cells.push([x, z]); });
    frames.push({ offset: 1, transform: frames.at(-1).transform });
    cells.forEach(([cx, cz], i) => { const t = el('b', 'tile'); t.style.cssText = `width:${S - 4}px;height:${S - 4}px;margin:${-(S - 4) / 2}px;transform:translate3d(${cx}px,0,${cz}px) rotateX(90deg)`; scene.append(t); const on = Math.max(0.001, i * ROLL / LOOP); if (!calm) t.animate([{ offset: 0, opacity: 0.08 }, { offset: on, opacity: 0.08 }, { offset: Math.min(on + 0.03, 0.9), opacity: 1 }, { offset: 0.93, opacity: 1 }, { offset: 1, opacity: 0.08 }], { duration: LOOP, iterations: Infinity }); });
    scene.append(cube, big); if (calm) cube.style.transform = `translate3d(0,${-S / 2}px,0)`; else roll = cube.animate(frames, { duration: LOOP, iterations: Infinity });
    const sound = el('button', '', 'Tap for sound'); sound.type = 'button'; sound.onclick = () => { if (!wake()) return; sound.textContent = 'Sound on'; sound.disabled = true; if (!ending) ticks(); };
    boot.append(scene, el('p', '', 'Building the console…'), sound); if (audio) sound.hidden = true; document.body.append(boot); return boot;
  }
  function finish() {
    if (!boot || ending) return; ending = true; const box = boot; hush();
    if (calm) { box.remove(); boot = null; return; }
    box.querySelector('.big').animate([{ transform: `translateY(${-S * 0.15}px) scale3d(.1,.1,.1)` }, { transform: `translateY(${-S * 1.5}px) scale3d(1,1,1)` }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
    // A tap made while the model was being built is only handled now, so give it a moment.
    setTimeout(chord, 60); box.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 560, duration: 450, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { box.remove(); if (boot === box) boot = null; }; setTimeout(() => { box.style.pointerEvents = 'none'; }, 560);
  }

  // ---- sound, made by the browser. Browsers only allow it after a tap ----
  let audio = null, bus = null; const wake = () => { try { audio ||= new AudioContext(); audio.resume(); return true; } catch { return false; } };
  const note = (at, hz, sec, vol, out, type = 'sine') => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(hz * 1.5, at); o.frequency.exponentialRampToValueAtTime(hz, at + 0.025); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + sec); o.connect(g).connect(out); o.start(at); o.stop(at + sec + 0.05); };
  /** A knock each time the cube lands. Some loops are planned ahead, because nothing can be added while the model is being built. */
  function ticks() { if (!roll) return; bus = audio.createGain(); bus.connect(audio.destination); const now = audio.currentTime, t = roll.currentTime || 0, NOTES = [294, 392, 330, 440, 370, 494, 440, 587]; for (let k = Math.floor(t / LOOP), n = 0; n < 8; n++, k++) NOTES.forEach((hz, i) => { const at = (k * LOOP + (i + 1) * ROLL - t) / 1000; if (at > 0.02) { note(now + at, hz, 0.16, 0.16, bus, 'triangle'); note(now + at, 120, 0.07, 0.2, bus); } }); }
  function hush() { if (bus) { bus.gain.setTargetAtTime(0, audio.currentTime, 0.02); bus = null; } }
  function chord() { if (!audio || calm) return; const t = audio.currentTime + 0.05; [[0, 147, 0.2], [0.09, 440, 0.1], [0.18, 554, 0.1], [0.27, 659, 0.1], [0.36, 988, 0.12]].forEach(([d, hz, v]) => { note(t + d, hz, 1.6, v, audio.destination, 'triangle'); note(t + d, hz * 2, 0.7, v * 0.25, audio.destination); }); }

  const wait = $('wait'); document.body.classList.add('booted'); if (wait) { start(); const text = wait.textContent, watch = new MutationObserver(() => { if (!wait.isConnected) { watch.disconnect(); finish(); } else if (wait.textContent !== text) { watch.disconnect(); boot?.remove(); boot = null; } }); watch.observe($('view'), { childList: true, subtree: true, characterData: true }); }
  $('intro').onclick = () => { if (boot) return; wake(); start(); if (calm) { setTimeout(finish, 900); return; } ticks(); setTimeout(finish, PATH.length * ROLL + 250); };

  // ---- phones: drag the panel to size it, or tap the bar to fold it away ----
  const side = document.querySelector('aside'), grip = el('button'), small = matchMedia('(max-width: 820px)'); grip.id = 'grip'; grip.type = 'button'; side.prepend(grip);
  const fold = (on) => { document.body.classList.toggle('folded', on); grip.setAttribute('aria-expanded', !on); grip.setAttribute('aria-label', on ? 'Show the controls' : 'Fold the controls away'); if (on) side.scrollTop = 0; }; fold(false);
  let from = null; grip.onpointerdown = (e) => { from = { y: e.clientY, h: side.offsetHeight, moved: false }; grip.setPointerCapture(e.pointerId); };
  grip.onpointermove = (e) => { if (!from) return; const d = from.y - e.clientY; if (!from.moved && Math.abs(d) < 6) return; from.moved = true; const h = from.h + d; fold(h < innerHeight * 0.18); side.style.setProperty('--sheet', `${Math.min(innerHeight * 0.8, Math.max(h, innerHeight * 0.22))}px`); };
  let dragged = false; grip.onpointerup = () => { dragged = !!from?.moved; from = null; }; grip.onpointercancel = () => { from = null; }; grip.onclick = () => { if (dragged) { dragged = false; return; } fold(!document.body.classList.contains('folded')); };
  // A new part or step starts at the top of the panel, so bring it into view.
  for (const id of ['info', 'step']) { let was = ''; new MutationObserver(() => { const now = $(id).querySelector('h2')?.textContent || ''; if (now && now !== was && small.matches) side.scrollTop = 0; was = now; }).observe($(id), { childList: true }); }
})();
