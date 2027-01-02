// The page around the viewer. It starts viewer.js, and does the power button, the loading animation with its sound, and the panel you can drag on phones.
// The animation and the sounds are original. They nod to consoles of the time and copy nothing from Nintendo.
(() => {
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
  /** The big cube grows with a chord, its sides fly off, and the real console is inside. That opens for a moment, claps shut and goes to its place on the page. If something is already open or chosen, the cube only fades away. A tap or a key skips the rest. */
  const GROW = 420, AWAY = 580, OPEN = 680, SHUT = 1380, CLAP = 1680, SETTLE = 1820, END = 2520;
  const part = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))), soft = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, into = (u) => u ** 2.2;
  function finish() {
    if (!boot || ending) return; ending = true; const box = boot, big = box.querySelector('.big'), gone = () => { box.remove(); if (boot === box) boot = null; }; hush();
    if (calm) { hold(false); gone(); return; }
    big.animate([{ transform: `translateY(${-S * 0.15}px) scale3d(.1,.1,.1)` }, { transform: `translateY(${-S * 1.5}px) scale3d(1,1,1)` }], { duration: GROW, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' }); chord();
    for (const b of box.querySelectorAll('.tile')) for (const a of b.getAnimations()) a.pause(); if (roll.currentTime % LOOP > PATH.length * ROLL) roll.pause(); /* the tiles stay lit, and the next round does not begin */
    if (!window.viewer?.untouched()) { hold(false); box.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 560, duration: 450, easing: 'ease-in', fill: 'forwards' }).onfinish = gone; setTimeout(() => { box.style.pointerEvents = 'none'; }, 560); return; }
    const spot = box.querySelector('.scene').getBoundingClientRect(), tiles = box.querySelectorAll('.tile'), faces = [...big.children], how = faces.map(f => f.style.transform), ground = el('div'), floor = el('div', 'scene'), body = gc.root, began = performance.now(); let view = null, clapped = false, skip = false, apart = -1;
    const press = () => { skip = true; }; addEventListener('keydown', press); box.addEventListener('pointerdown', press);
    const step = () => {
      const t = skip ? END : performance.now() - began;
      if (t >= AWAY && !view && !skip) { /* the cube hides the change: the tiles go behind the model, and the model behind the cube */
        ground.id = 'ground'; floor.style.cssText = `position:absolute;margin:0;left:${spot.left}px;top:${spot.top}px`; for (const b of tiles) for (const a of b.getAnimations()) { a.commitStyles(); a.cancel(); } floor.append(...tiles); ground.append(floor); document.body.append(ground);
        for (const o of box.querySelectorAll('.small,p')) o.style.visibility = 'hidden'; box.style.background = 'none'; view = stage.open([spot.left, spot.top], 0.94); }
      if (view) {
        const g = part(t, AWAY, AWAY + 480), k = 1 - into(g); faces.forEach((f, i) => { f.style.transform = `${how[i]} translateZ(${S * (i === 4 ? 2.6 : 2.4) * out(g)}px)`; f.style.opacity = i < 2 || i === 4 ? k : 0; });
        const wide = 0.3 * (t < SHUT ? soft(part(t, OPEN, OPEN + 470)) : 1 - into(part(t, SHUT, CLAP))); if (wide !== apart) { gc.explode(apart = wide); stage.draw(); } floor.style.opacity = 1 - part(t, 1000, 1600);
        const u = part(t, CLAP, CLAP + 300), b = Math.sin(u * Math.PI * 2) * (1 - u) * 0.06; if (body.scale.x !== 1 + b) { body.scale.set(1 + b, 1 - b, 1 + b); stage.draw(); } if (t >= CLAP && !clapped && !skip) { clapped = true; clap(); }
        const s = stage.ease(part(t, SETTLE, END)); view.settle(s, ...viewer.home); ground.style.opacity = 1 - s; }
      if (t < END) { requestAnimationFrame(step); return; }
      removeEventListener('keydown', press); if (view) { body.scale.set(1, 1, 1); gc.explode(0); view.end(); ground.remove(); } hold(false); gone();
    };
    requestAnimationFrame(step);
  }

  // ---- sound, made by the browser. Browsers only allow it after a tap ----
  let audio = null, bus = null; /* opening the sound device holds the page up for a moment, so that is done before it is needed, and sound.js uses the same one */ const open = () => { try { return audio ||= window.sharedAudio ||= new AudioContext(); } catch { return null; } }, wake = () => { open()?.resume(); };
  const note = (at, hz, sec, vol, out, type = 'sine') => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(hz * 1.5, at); o.frequency.exponentialRampToValueAtTime(hz, at + 0.025); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + sec); o.connect(g).connect(out); o.start(at); o.stop(at + sec + 0.05); };
  /** A knock each time the cube lands. Some loops are planned ahead, because nothing can be added while the model is being built. */
  function ticks() { if (!roll || !audio) return; bus = audio.createGain(); bus.connect(audio.destination); const now = audio.currentTime, t = roll.currentTime || 0, NOTES = [294, 392, 330, 440, 370, 494, 440, 587]; for (let k = Math.floor(t / LOOP), n = 0; n < 8; n++, k++) NOTES.forEach((hz, i) => { const at = (k * LOOP + (i + 1) * ROLL - t) / 1000; if (at > 0.02) { note(now + at, hz, 0.16, 0.16, bus, 'triangle'); note(now + at, 120, 0.07, 0.2, bus); } }); }
  function hush() { if (bus) { bus.gain.setTargetAtTime(0, audio.currentTime, 0.02); bus = null; } }
  function chord() { if (!audio || calm) return; const t = audio.currentTime + 0.05; [[0, 147, 0.2], [0.09, 440, 0.1], [0.18, 554, 0.1], [0.27, 659, 0.1], [0.36, 988, 0.12]].forEach(([d, hz, v]) => { note(t + d, hz, 1.6, v, audio.destination, 'triangle'); note(t + d, hz * 2, 0.7, v * 0.25, audio.destination); }); }

  /** The knock when the console claps shut, lower than those of the cube */
  function clap() { if (!audio) return; const t = audio.currentTime + 0.01; note(t, 196, 0.16, 0.16, audio.destination, 'triangle'); note(t, 120, 0.07, 0.2, audio.destination); }

  // ---- start. The plain address waits for the power button, because browsers allow sound only after a press. A link to a part or a guide step loads straight away, without sound ----
  const wait = $('wait'), text = wait.textContent; document.body.classList.add('booted');
  let loading = null, state = ''; /* '', 'ready' or 'failed' */ const load = () => loading ||= import('./viewer.js').catch(() => {}); /* it says what went wrong on the page itself */
  const watch = new MutationObserver(() => { if (!wait.isConnected) { watch.disconnect(); state = 'ready'; if (boot) setTimeout(finish, pressed ? Math.max(0, PATH.length * ROLL + 100 - (performance.now() - began)) : 0); } else if (wait.textContent !== text) { watch.disconnect(); state = 'failed'; hush(); if (!document.getElementById('off')) hold(false); boot?.remove(); boot = null; } }); watch.observe($('view'), { childList: true, subtree: true, characterData: true });
  let pressed = false;
  if (calm || document.documentElement.dataset.guide || !/^(#explore)?$/.test(location.hash)) { start(); load(); } else {
    const off = el('div'), b = el('button'); off.id = 'off'; b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path d="M12 3v9M6.7 6.7a7.5 7.5 0 1 0 10.6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; b.setAttribute('aria-label', 'Turn on the GameCube model, with sound'); const go = el('button', 'plain', 'Go straight to the mods'); go.type = 'button'; off.append(el('h2', '', 'Cubeaway'), el('p', '', 'Take a GameCube apart, screw by screw.'), el('div', 'still'), b, el('p', 'cue', 'Press power'), go); const by = el('p', 'by', 'Made by '); by.append(Object.assign(el('a', '', 'Luke Towers'), { href: 'https://luketowers.ca' })); by.append('. Unofficial fan project.'); off.append(by); hold(true); document.body.append(off); b.focus({ preventScroll: true });
    // Fetch the data while the person is looking at the button. The code is already on its way through the links in the page head.
    for (const f of ['console', 'picoloader-parts', 'parts', 'install', 'shop']) fetch(`../data/${f}.json`).catch(() => {});
    go.onclick = () => { history.replaceState(null, '', '#mods'); if (state === 'ready') dispatchEvent(new Event('hashchange')); b.onclick(); };
    b.onclick = () => { if (pressed) return; pressed = true; window.count?.('Turn on Cubeaway'); wake(); if (state === 'failed') { hold(false); off.remove(); return; } start(); off.remove(); ticks(); if (state === 'ready') setTimeout(finish, PATH.length * ROLL + 100); else requestAnimationFrame(() => requestAnimationFrame(load)); };
    // Build the model while the button is waiting, once the page itself is there. Then nothing is left to do during the intro, and it runs smoothly.
    const soon = () => (window.requestIdleCallback || setTimeout)(() => { load(); open(); }, { timeout: 800 }); if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
  }
  $('intro').onclick = () => { $('about').close(); if (boot) return; wake(); start(); if (calm) { setTimeout(finish, 900); return; } ticks(); setTimeout(finish, PATH.length * ROLL + 250); };

  // ---- phones: drag the panel to size it, or tap the bar to fold it away ----
  const top = () => { side.scrollTop = 0; for (const k of ['explore', 'guide', 'mods', 'kit']) $(k).scrollTop = 0; }; // the aside scrolls on phones, its sections on wider screens
  const side = document.querySelector('aside'), grip = el('button'), small = matchMedia('(max-width: 820px)'); grip.id = 'grip'; grip.type = 'button'; side.prepend(grip);
  const fold = (on) => { document.body.classList.toggle('folded', on); grip.setAttribute('aria-expanded', !on); grip.setAttribute('aria-label', on ? 'Show the controls' : 'Fold the controls away'); if (on) top(); }; fold(false);
  let from = null; grip.onpointerdown = (e) => { from = { y: e.clientY, h: side.offsetHeight, moved: false }; grip.setPointerCapture(e.pointerId); };
  grip.onpointermove = (e) => { if (!from) return; const d = from.y - e.clientY; if (!from.moved && Math.abs(d) < 6) return; from.moved = true; const h = from.h + d; fold(h < innerHeight * 0.18); side.style.setProperty('--sheet', `${Math.min(innerHeight * 0.8, Math.max(h, innerHeight * 0.22))}px`); };
  let dragged = false; grip.onpointerup = () => { dragged = !!from?.moved; from = null; }; grip.onpointercancel = () => { from = null; }; grip.onclick = () => { if (dragged) { dragged = false; return; } fold(!document.body.classList.contains('folded')); };
  // A new part or step starts at the top of the panel, so bring it into view.
  const roomy = matchMedia('(min-width:821px) and (min-height:701px)'); new ResizeObserver(() => $('explore').style.setProperty('--info', `${$('info').offsetHeight}px`)).observe($('info'));
  for (const id of ['info', 'step']) { let was = ''; new MutationObserver(() => { const now = $(id).querySelector('h2')?.textContent || ''; if (now && now !== was && !$('list').querySelector(roomy.matches ? ':focus' : ':focus-visible,.kind:focus')) top(); /* going through the list of parts leaves it where it is */ was = now; }).observe($(id), { childList: true }); }

  // ---- the panel: each group says what is chosen in it ----
  for (const d of document.querySelectorAll('.group')) d.querySelector('summary').onclick = () => setTimeout(() => { if (d.open) d.scrollIntoView({ block: small.matches ? 'start' : 'nearest' }); }, 30);
  const setup = $('group-setup'), kit = $('group-kit'), all = $('group-steps');
  const tell = (d, text) => { d.querySelector('small').textContent = text; }, chosen = (id) => ($(id).selectedOptions[0]?.textContent || '').replace(/ *\(.*\)/, ''), ticked = (ids) => ids.filter(id => $(id)?.checked).map(id => $(id).closest('label').textContent.trim());
  const sums = () => { const more = [$('mod').value !== 'none', ...['sd2sp2', 'eth2sp1', 'gbplayer', 'controller', 'wavebird', 'memory-card-a', 'memory-card-b'].map(id => $(id).checked)].filter(Boolean).length; tell(setup, [chosen('colour'), chosen('revision').split(/[ ,]/)[0]].filter(Boolean).join(', ') + (more ? ` + ${more}` : '')); const more2 = ticked(['g-sd2sp2', 'g-eth2sp1', 'g-gbplayer']).length, pace = $('speed').value === '1' ? '' : `${chosen('speed')} speed`; tell(kit, [more2 > 1 ? `${more2} add-ons` : '', pace].filter(Boolean).join(', ')); };
  // The viewer also changes these boxes itself, for example after an adapter is plugged in.
  document.addEventListener('change', () => setTimeout(sums)); document.addEventListener('click', () => setTimeout(sums)); setInterval(sums, 1000);
  $('more').onclick = () => { $('how').hidden = !(site && apple && !app); $('about').showModal(); }; $('close').onclick = () => $('about').close(); $('about').onclick = (e) => { if (e.target === $('about')) $('about').close(); };

  // ---- guide progress, links and installing ----
  new MutationObserver(() => { const [n, of] = ($('step').querySelector('.count')?.textContent.match(/\d+/g) || [0, 1]); $('guide').style.setProperty('--done', n / of); tell(all, String(of)); sums(); }).observe($('step'), { childList: true });
  /** The address to pass on: a product's own one for the start of its guide, without the tags that say where this visitor came from. */
  const link = () => { const own = document.documentElement.dataset.guide, home = document.querySelector('link[rel=manifest]'); return !home ? location.href : own && location.hash === `#guide/${own}/1` ? location.origin + location.pathname : new URL('.', home.href).href + location.hash; };
  const share = $('share'), touch = matchMedia('(pointer: coarse)').matches && navigator.share; if (touch) share.textContent = 'Share'; let back = 0;
  share.onclick = async () => { try { if (touch) await navigator.share({ title: document.title, url: link() }); else { await navigator.clipboard.writeText(link()); share.textContent = 'Link copied'; clearTimeout(back); back = setTimeout(() => { share.textContent = 'Copy link'; }, 1800); } } catch (e) { if (e.name !== 'AbortError') share.textContent = 'Copy it from the address bar'; } };
  const install = $('install'), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let offer = null;
  // Only phones show a banner of their own, over the model. On a computer there is none to hold back, and Chrome complains in the console if we try.
  addEventListener('beforeinstallprompt', (e) => { if (matchMedia('(pointer: coarse)').matches) e.preventDefault(); offer = e; install.hidden = false; }); addEventListener('appinstalled', () => { offer = null; install.hidden = true; }); const site = !!document.querySelector('link[rel=manifest]'); /* only the published page can be installed or work offline */ if (site && apple && !app) install.hidden = false;
  install.onclick = async () => { if (!offer) { $('how').hidden = false; $('about').showModal(); return; } offer.prompt(); await offer.userChoice; offer = null; install.hidden = true; };
  if (site && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register(new URL('sw.js', document.querySelector('link[rel=manifest]').href)).catch((e) => console.warn('No offline copy', e)));
})();
