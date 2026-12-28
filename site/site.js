// Added to the viewer by tools/build-site.mjs, and starts viewer.js. The power button, the loading animation with its sound, and the panel you can drag on phones.
// The animation and the sounds are original. They nod to consoles of the time and copy nothing from Nintendo.
(() => {
  const here = new URL('.', document.currentScript.src).href;
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' }), $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- loading animation: a cube rolls round a square and lights the tiles it lands on ----
  // Everything is set up before the model is built, and only moves and fades. The browser can then keep it running while the page is busy building.
  const S = 48, ROLL = 300, HOLD = 600, PATH = [[1, 0], [1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, -1], [0, -1]], LOOP = PATH.length * ROLL + HOLD;
  const solid = (size, cls) => { const o = el('div', `solid ${cls}`), h = size / 2; for (const t of ['', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(270deg)', 'rotateX(90deg)', 'rotateX(-90deg)']) { const f = el('i'); f.style.cssText = `width:${size}px;height:${size}px;margin:${-h}px;transform:${t} translateZ(${h}px)`; o.append(f); } return o; };
  let boot = null, roll = null, ending = false, began = 0; const hold = (on) => { for (const o of [$('view'), document.querySelector('aside')]) o.inert = on; };
  function start() {
    boot = el('div'); boot.id = 'boot'; ending = false; began = performance.now(); const scene = el('div', 'scene'), cube = solid(S, 'small'), big = solid(S * 3, 'big'); big.style.transform = 'scale3d(0,0,0)'; let x = -S, z = -S; const frames = [], cells = [[x, z]];
    PATH.forEach(([dx, dz], i) => { const at = (deg) => `translate3d(${x}px,${-S / 2}px,${z}px) translate3d(${dx * S / 2}px,${S / 2}px,${dz * S / 2}px) rotate3d(${dz ? 1 : 0},0,${dx ? 1 : 0},${deg}deg) translate3d(${-dx * S / 2}px,${-S / 2}px,${-dz * S / 2}px)`; frames.push({ offset: i * ROLL / LOOP, transform: at(0), easing: 'cubic-bezier(.5,0,.8,.6)' }, { offset: (i + 1) * ROLL / LOOP, transform: at(dx ? dx * 90 : -dz * 90) }); x += dx * S; z += dz * S; if (i < PATH.length - 1) cells.push([x, z]); });
    frames.push({ offset: 1, transform: frames.at(-1).transform });
    cells.forEach(([cx, cz], i) => { const t = el('b', 'tile'); t.style.cssText = `width:${S - 4}px;height:${S - 4}px;margin:${-(S - 4) / 2}px;transform:translate3d(${cx}px,0,${cz}px) rotateX(90deg)`; scene.append(t); const on = Math.max(0.001, i * ROLL / LOOP); if (!calm) t.animate([{ offset: 0, opacity: 0.08 }, { offset: on, opacity: 0.08 }, { offset: Math.min(on + 0.03, 0.9), opacity: 1 }, { offset: 0.93, opacity: 1 }, { offset: 1, opacity: 0.08 }], { duration: LOOP, iterations: Infinity }); });
    scene.append(cube, big); if (calm) cube.style.transform = `translate3d(0,${-S / 2}px,0)`; else roll = cube.animate(frames, { duration: LOOP, iterations: Infinity });
    boot.append(scene, el('p', '', 'Building the console…')); document.body.append(boot); hold(true);
  }
  function finish() {
    if (!boot || ending) return; ending = true; const box = boot; hush();
    hold(false); if (calm) { box.remove(); boot = null; return; }
    box.querySelector('.big').animate([{ transform: `translateY(${-S * 0.15}px) scale3d(.1,.1,.1)` }, { transform: `translateY(${-S * 1.5}px) scale3d(1,1,1)` }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
    chord(); box.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 560, duration: 450, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { box.remove(); if (boot === box) boot = null; }; setTimeout(() => { box.style.pointerEvents = 'none'; }, 560);
  }

  // ---- sound, made by the browser. Browsers only allow it after a tap ----
  let audio = null, bus = null; const wake = () => { try { audio ||= new AudioContext(); audio.resume(); return true; } catch { return false; } };
  const note = (at, hz, sec, vol, out, type = 'sine') => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(hz * 1.5, at); o.frequency.exponentialRampToValueAtTime(hz, at + 0.025); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + sec); o.connect(g).connect(out); o.start(at); o.stop(at + sec + 0.05); };
  /** A knock each time the cube lands. Some loops are planned ahead, because nothing can be added while the model is being built. */
  function ticks() { if (!roll || !audio) return; bus = audio.createGain(); bus.connect(audio.destination); const now = audio.currentTime, t = roll.currentTime || 0, NOTES = [294, 392, 330, 440, 370, 494, 440, 587]; for (let k = Math.floor(t / LOOP), n = 0; n < 8; n++, k++) NOTES.forEach((hz, i) => { const at = (k * LOOP + (i + 1) * ROLL - t) / 1000; if (at > 0.02) { note(now + at, hz, 0.16, 0.16, bus, 'triangle'); note(now + at, 120, 0.07, 0.2, bus); } }); }
  function hush() { if (bus) { bus.gain.setTargetAtTime(0, audio.currentTime, 0.02); bus = null; } }
  function chord() { if (!audio || calm) return; const t = audio.currentTime + 0.05; [[0, 147, 0.2], [0.09, 440, 0.1], [0.18, 554, 0.1], [0.27, 659, 0.1], [0.36, 988, 0.12]].forEach(([d, hz, v]) => { note(t + d, hz, 1.6, v, audio.destination, 'triangle'); note(t + d, hz * 2, 0.7, v * 0.25, audio.destination); }); }

  // ---- start. The plain address waits for the power button, because browsers allow sound only after a press. A link to a part or a guide step loads straight away, without sound ----
  const wait = $('wait'), text = wait.textContent; document.body.classList.add('booted');
  const load = () => document.body.append(Object.assign(el('script'), { type: 'module', src: `${here}disc.js` })); // it starts viewer.js
  const watch = new MutationObserver(() => { if (!wait.isConnected) { watch.disconnect(); setTimeout(finish, pressed ? Math.max(0, PATH.length * ROLL + 100 - (performance.now() - began)) : 0); } else if (wait.textContent !== text) { watch.disconnect(); hush(); hold(false); boot?.remove(); boot = null; } }); watch.observe($('view'), { childList: true, subtree: true, characterData: true });
  let pressed = false;
  if (calm || !/^(#explore)?$/.test(location.hash)) { start(); load(); } else {
    const off = el('div'), b = el('button'); off.id = 'off'; b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path d="M12 3v9M6.7 6.7a7.5 7.5 0 1 0 10.6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; b.setAttribute('aria-label', 'Turn on the GameCube model, with sound'); const go = el('button', 'plain', 'Go straight to the install guide'); go.type = 'button'; off.append(el('h2', '', 'GameCube in 3D'), el('p', '', 'Take one apart, screw by screw.'), b, el('p', 'cue', 'Press power'), go); const by = el('p', 'by', 'Made by '); by.append(Object.assign(el('a', '', 'Luke Towers'), { href: 'https://luketowers.ca' })); by.append('. Unofficial fan project.'); off.append(by); hold(true); document.body.append(off); b.focus({ preventScroll: true });
    // Fetch the data while the person is looking at the button. The code is already on its way through the links in the page head.
    for (const f of ['console', 'picoloader-parts', 'parts', 'install']) fetch(`${here}data/${f}.json`).catch(() => {});
    go.onclick = () => { history.replaceState(null, '', '#guide/laserbear/1'); b.onclick(); };
    b.onclick = () => { if (pressed) return; pressed = true; wake(); start(); off.remove(); ticks(); requestAnimationFrame(() => requestAnimationFrame(load)); };
  }
  $('intro').onclick = () => { $('about').close(); if (boot) return; wake(); start(); if (calm) { setTimeout(finish, 900); return; } ticks(); setTimeout(finish, PATH.length * ROLL + 250); };

  // ---- phones: drag the panel to size it, or tap the bar to fold it away ----
  const top = () => { side.scrollTop = 0; for (const k of ['explore', 'guide']) $(k).scrollTop = 0; }; // the aside scrolls on phones, its sections on wider screens
  const side = document.querySelector('aside'), grip = el('button'), small = matchMedia('(max-width: 820px)'); grip.id = 'grip'; grip.type = 'button'; side.prepend(grip);
  const fold = (on) => { document.body.classList.toggle('folded', on); grip.setAttribute('aria-expanded', !on); grip.setAttribute('aria-label', on ? 'Show the controls' : 'Fold the controls away'); if (on) top(); }; fold(false);
  let from = null; grip.onpointerdown = (e) => { from = { y: e.clientY, h: side.offsetHeight, moved: false }; grip.setPointerCapture(e.pointerId); };
  grip.onpointermove = (e) => { if (!from) return; const d = from.y - e.clientY; if (!from.moved && Math.abs(d) < 6) return; from.moved = true; const h = from.h + d; fold(h < innerHeight * 0.18); side.style.setProperty('--sheet', `${Math.min(innerHeight * 0.8, Math.max(h, innerHeight * 0.22))}px`); };
  let dragged = false; grip.onpointerup = () => { dragged = !!from?.moved; from = null; }; grip.onpointercancel = () => { from = null; }; grip.onclick = () => { if (dragged) { dragged = false; return; } fold(!document.body.classList.contains('folded')); };
  // A new part or step starts at the top of the panel, so bring it into view.
  for (const id of ['info', 'step']) { let was = ''; new MutationObserver(() => { const now = $(id).querySelector('h2')?.textContent || ''; if (now && now !== was) top(); was = now; }).observe($(id), { childList: true }); }

  // ---- the panel: a few short groups in place of one long page ----
  const group = (title, open, nodes) => { const d = el('details', 'group'), s = el('summary'), box = el('div', 'inside'); s.append(el('span', '', title), el('small')); d.open = open; nodes[0].before(d); box.append(...nodes); d.append(s, box); s.onclick = () => setTimeout(() => { if (d.open) d.scrollIntoView({ block: small.matches ? 'start' : 'nearest' }); }, 30); return d; };
  const field = (id) => $(id).closest('label'), tell = (d, text) => { d.querySelector('small').textContent = text; }, chosen = (id) => ($(id).selectedOptions[0]?.textContent || '').replace(/ *\(.*\)/, ''), ticked = (ids) => ids.filter(id => $(id)?.checked).map(id => $(id).closest('label').textContent.trim());
  const pair = field('colour').parentElement, two = el('div', 'row two'); pair.before(two); const modded = field('mod'); two.append(field('colour'), field('revision')); const look = group('Console', false, [two, $('boards')]), mods = group('Mods and adapters', false, [modded, $('sd2sp2').closest('fieldset'), $('mine')]), front = group('Controllers and cards', false, [$('controller').closest('fieldset')]), parts = group('All parts', false, [field('find'), $('list')]); for (const d of [look, mods, front, parts]) d.name = 'panel'; $('list').closest('section').append(look, mods, front, parts); pair.remove(); // the shared name lets only one be open
  const kit = group('Your kit', false, [field('version').parentElement, document.querySelector('#guide fieldset')]), all = group('All steps', false, [$('steps')]); $('guide').querySelector('.nav').before(kit, all);
  const sums = () => { tell(look, [chosen('colour'), chosen('revision').split(/[ ,]/)[0]].filter(Boolean).join(', ')); tell(mods, [$('mod').value !== 'none' && chosen('mod'), ...ticked(['sd2sp2', 'eth2sp1', 'gbplayer'])].filter(Boolean).join(', ') || 'None'); tell(front, ticked(['controller', 'wavebird', 'memory-card-a', 'memory-card-b']).join(', ') || 'None'); tell(kit, [chosen('version'), ...ticked(['g-sd2sp2', 'g-eth2sp1', 'g-gbplayer'])].filter(Boolean).join(', ')); };
  // The viewer also changes these boxes itself, for example after an adapter is plugged in.
  document.addEventListener('change', () => setTimeout(sums)); document.addEventListener('click', () => setTimeout(sums)); setInterval(sums, 1000);
  // The viewer writes the part list flat. Fold each kind of part under its own heading, and open them all while searching.
  const opened = new Set(), listing = new MutationObserver(() => { listing.disconnect(); const heads = [...$('list').querySelectorAll(':scope > h3')], q = $('find').value.trim(); let n = 0;
    for (const h of heads) { const d = el('details'), s = el('summary'), rows = []; for (let x = h.nextElementSibling; x && x.tagName !== 'H3'; x = x.nextElementSibling) rows.push(x); n += rows.length; const name = h.textContent; s.append(el('span', '', name), el('small', '', String(rows.length))); d.open = !!q || opened.has(name); d.ontoggle = () => { if (!$('find').value.trim()) opened[d.open ? 'add' : 'delete'](name); }; h.replaceWith(d); d.append(s, ...rows); }
    if (heads.length || q) tell(parts, q ? `${n} found` : String(n)); listing.observe($('list'), { childList: true }); }); listing.observe($('list'), { childList: true });
  $('more').onclick = () => { $('how').hidden = !(apple && !app); $('about').showModal(); }; $('close').onclick = () => $('about').close(); $('about').onclick = (e) => { if (e.target === $('about')) $('about').close(); };

  // ---- guide progress, links and installing ----
  let atStart = null; new MutationObserver(() => { const [n, of] = ($('step').querySelector('.count')?.textContent.match(/\d+/g) || [0, 1]); $('guide').style.setProperty('--done', n / of); tell(all, String(of)); sums(); const first = +n === 1; if (first !== atStart) kit.open = atStart = first; }).observe($('step'), { childList: true });
  const share = $('share'), touch = matchMedia('(pointer: coarse)').matches && navigator.share; if (touch) share.textContent = 'Share'; let back = 0;
  share.onclick = async () => { try { if (touch) await navigator.share({ title: document.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); share.textContent = 'Link copied'; clearTimeout(back); back = setTimeout(() => { share.textContent = 'Copy link'; }, 1800); } } catch (e) { if (e.name !== 'AbortError') share.textContent = 'Copy it from the address bar'; } };
  const install = $('install'), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let offer = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; install.hidden = false; }); addEventListener('appinstalled', () => { offer = null; install.hidden = true; }); if (apple && !app) install.hidden = false;
  install.onclick = async () => { if (!offer) { $('how').hidden = false; $('about').showModal(); return; } offer.prompt(); await offer.userChoice; offer = null; install.hidden = true; };
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('No offline copy', e)));
})();
