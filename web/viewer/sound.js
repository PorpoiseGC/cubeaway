// Sound for the viewer. Everything here is made up on the spot by the browser: none of it is recorded from, or copied from, a GameCube. You can load your own recordings of the start-up sound and the menu music, and they stay in this browser.
const KEY = 'gamecube-sound', SLOTS = ['startup', 'menu'];
export function createSound() {
  let ctx = null, out, fx, tunes, hiss, hum = null, song = null, starting = null; const on = (() => { try { return { effects: true, music: false, volume: 0.6, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { effects: true, music: false, volume: 0.6 }; } })(), own = {}, names = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* private window */ } };
  /** Browsers only allow sound after a click, so nothing is set up before one. */
  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; } if (!navigator.userActivation?.hasBeenActive && navigator.userActivation) return false;
    try { ctx = window.sharedAudio ||= new AudioContext(); } catch { return false; } const squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); fx = ctx.createGain(); tunes = ctx.createGain(); out.gain.value = on.volume; fx.connect(out); tunes.connect(out); out.connect(squash).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true;
  }
  const ready = () => on.effects && wake();
  /** A fade in and out. */
  const env = (t, a, d, v) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
  function tone(f, { at = 0, a = 0.003, d = 0.1, v = 0.2, type = 'sine', to, into = fx } = {}) { const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); o.connect(env(t, a, d, v)).connect(into); o.start(t); o.stop(t + a + d + 0.05); return o; }
  function noise(f, { at = 0, a = 0.002, d = 0.05, v = 0.2, q = 1, type = 'bandpass', to } = {}) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); b.Q.value = q; s.connect(b).connect(env(t, a, d, v)).connect(fx); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
  const S = {
    click: (at = 0, p = 1) => { noise(2600 * p, { at, d: 0.018, v: 0.35, q: 1.4 }); tone(420 * p, { at, d: 0.03, v: 0.12, type: 'triangle' }); noise(1900 * p, { at: at + 0.085, d: 0.014, v: 0.16, q: 1.4 }); },
    soft: (at = 0, p = 1) => { noise(900 * p, { at, d: 0.035, v: 0.3, q: 0.9 }); tone(190 * p, { at, d: 0.05, v: 0.14 }); },
    lift: (at = 0) => noise(700, { at, a: 0.03, d: 0.16, v: 0.1, q: 0.7, to: 1500 }),
    down: (at = 0) => { tone(150, { at, d: 0.12, v: 0.4, to: 70 }); noise(500, { at, d: 0.05, v: 0.3, q: 0.7 }); noise(1400, { at: at + 0.05, d: 0.03, v: 0.06 }); },
    plug: (at = 0) => { noise(1100, { at, a: 0.05, d: 0.05, v: 0.12, q: 0.8 }); noise(2100, { at: at + 0.09, d: 0.02, v: 0.45, q: 1.2 }); tone(240, { at: at + 0.09, d: 0.06, v: 0.25, to: 130 }); },
    unplug: (at = 0) => { noise(1700, { at, d: 0.025, v: 0.35, q: 1.2 }); noise(900, { at: at + 0.03, a: 0.02, d: 0.09, v: 0.12, q: 0.8, to: 1600 }); },
    /** A driver turning, then either the screw coming free or going tight. */
    screw: (at, sec, tighten) => { for (let i = 0, n = Math.max(3, Math.round(sec / 0.075)); i < n; i++) { const k = i / n; noise(2300 + 500 * Math.sin(k * 9), { at: at + k * sec, d: 0.03, v: 0.05 + 0.05 * Math.sin(Math.PI * k), q: 5 }); } if (tighten) { noise(1500, { at: at + sec, d: 0.04, v: 0.25, q: 2 }); tone(310, { at: at + sec, d: 0.05, v: 0.1, type: 'triangle', to: 220 }); } else tone(2900, { at: at + sec, d: 0.09, v: 0.03 }); },
    /** A screw dropping into the metal tray. */
    tink: (at = 0) => [3150, 4720, 6900].forEach((f, i) => { tone(f, { at, d: 0.16 - i * 0.04, v: 0.05 }); tone(f * 1.01, { at: at + 0.09, d: 0.07, v: 0.02 }); }),
    lidOpen: () => { S.click(0, 0.8); noise(500, { at: 0.05, a: 0.12, d: 0.4, v: 0.07, q: 0.6, to: 1100 }); tone(120, { at: 0.62, d: 0.09, v: 0.16, to: 80 }); },
    lidClose: (sec = 0.8) => { noise(900, { a: 0.1, d: sec * 0.7, v: 0.05, q: 0.6, to: 420 }); tone(170, { at: sec * 0.92, d: 0.1, v: 0.45, to: 75 }); S.click(sec * 0.92, 0.75); },
    slide: () => { noise(1300, { a: 0.05, d: 0.2, v: 0.12, q: 0.8, to: 800 }); S.click(0.26, 0.7); }, turn: () => noise(260, { a: 0.3, d: 0.9, v: 0.12, q: 0.5, to: 420 }), switch: () => { noise(3000, { d: 0.014, v: 0.3, q: 1.5 }); tone(700, { d: 0.02, v: 0.08, type: 'square' }); },
    disc: () => { noise(3200, { a: 0.02, d: 0.08, v: 0.08 }); tone(980, { at: 0.07, d: 0.12, v: 0.05 }); S.soft(0.07); },
  };
  const effects = Object.fromEntries(Object.entries(S).map(([k, f]) => [k, (...a) => { if (ready()) f(...a); }]));

  /** One move from the teardown or the guide. put: it is going in. */
  function move({ screw, plug, put, sec }) { if (!ready()) return; if (screw) { if (put) S.screw(sec * 0.55, sec * 0.42, true); else { S.screw(0, sec * 0.4, false); S.tink(sec * 0.97); } } else if (plug) { if (put) { S.lift(); S.plug(sec * 0.9); } else { S.unplug(); S.down(sec * 0.95); } } else { S.lift(); if (put) S.soft(sec * 0.93, 0.8); S.down(sec * 0.95); } }

  // ---- your own recordings, kept by this browser only ----
  const db = () => new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const store = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const r = fn(d.transaction('files', mode).objectStore('files')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };
  const known = (async () => { for (const k of SLOTS) try { const f = await store('readonly', s => s.get(k)); if (f) { own[k] = f.data; names[k] = f.name; } } catch { /* nothing kept */ } })();
  const decoded = {}; const decode = async (k) => decoded[k] ||= await ctx.decodeAudioData(own[k].slice(0));
  function play(buf, into, loop) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = !!loop; s.connect(g).connect(into); s.start(); return { stop(t = 0.4) { g.gain.setTargetAtTime(0, ctx.currentTime, t / 4); s.stop(ctx.currentTime + t * 2); } }; }

  // ---- power: a start-up sound, then the fan ----
  /** Four glassy notes that open out into a chord. */
  function chime() { [[293.66, 0], [440, 0.16], [554.37, 0.3], [830.61, 0.42]].forEach(([f, at], i) => { tone(f, { at, a: 0.006, d: 1.5 - i * 0.12, v: 0.13 }); tone(f * 3.01, { at, a: 0.004, d: 0.3, v: 0.025 }); }); [146.83, 220, 369.99].forEach(f => tone(f, { at: 0.5, a: 0.22, d: 1.6, v: 0.07, type: 'triangle' })); }
  function fan(go) { if (!go || !ctx) { hum?.stop(); hum = null; return; } if (hum) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), h = ctx.createGain(), t = ctx.currentTime; s.buffer = hiss; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(90, t); b.frequency.exponentialRampToValueAtTime(620, t + 1.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 1.6); o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(118, t + 1.6); h.gain.value = 0.12; o.connect(h).connect(g); s.connect(b).connect(g).connect(fx); s.start(); o.start();
    hum = { stop() { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, 0.25); o.frequency.cancelScheduledValues(n); o.frequency.setTargetAtTime(30, n, 0.4); s.stop(n + 1.5); o.stop(n + 1.5); } }; }
  let live = false; /** quiet: the console was already on, so only the fan comes back. */
  async function power(to, quiet) { live = to; starting?.stop(0.2); starting = null; if (!to || !ready()) return fan(false); fan(true); if (quiet) return; if (own.startup) try { const b = await decode('startup'); if (live) starting = play(b, fx); return; } catch { /* could not be read, so play ours */ } chime(); }

  // ---- music: slow chords with a few notes over them, never the same twice ----
  const CHORDS = [[146.83, 220, 277.18, 329.63], [123.47, 185, 246.94, 293.66], [98, 196, 246.94, 369.99], [110, 164.81, 246.94, 277.18]], NOTES = [440, 493.88, 554.37, 659.26, 739.99, 880, 987.77];
  function drift() { const bus = ctx.createGain(), wet = ctx.createDelay(1), back = ctx.createGain(), low = ctx.createBiquadFilter(); wet.delayTime.value = 0.46; back.gain.value = 0.42; low.type = 'lowpass'; low.frequency.value = 1900; bus.connect(tunes); bus.connect(wet); wet.connect(low).connect(back).connect(wet); low.connect(tunes); let n = 0, next = ctx.currentTime + 0.1, spot = 3; const bar = 6.4;
    const fill = () => { while (next < ctx.currentTime + 2) { const at = next - ctx.currentTime; CHORDS[n % 4].forEach((f, i) => { for (const off of [0.998, 1.003]) tone(f * off, { at: at + i * 0.09, a: 2.2, d: 5.4, v: 0.028, type: i ? 'triangle' : 'sine', into: bus }); }); for (let i = 0; i < 8; i++) if (Math.random() < 0.46) { spot = Math.max(0, Math.min(NOTES.length - 1, spot + Math.round(Math.random() * 4 - 2))); tone(NOTES[spot], { at: at + i * bar / 8 + Math.random() * 0.03, a: 0.012, d: 1.1, v: 0.05, into: bus }); } n++; next += bar; } }; fill(); const t = setInterval(fill, 700);
    return { stop() { clearInterval(t); bus.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { bus.disconnect(); low.disconnect(); }, 1800); } }; }
  let turn = 0; async function music() { const me = ++turn; song?.stop(); song = null; if (!on.music || !wake()) return; await known; if (own.menu) try { const b = await decode('menu'); if (me === turn) song = play(b, tunes, true); return; } catch { /* could not be read, so play ours */ } if (me === turn) song = drift(); }
  // a page that remembers "music on" has to wait for the first click
  if (on.music) addEventListener('pointerup', () => { if (!song) music(); }, { once: true }); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

  return { ...effects, move, power, on, names, known, get context() { return ctx; }, get playing() { return { fan: !!hum, music: !!song, startup: !!starting }; },
    setEffects(v) { on.effects = v; save(); if (!v) { fan(false); starting?.stop(0.1); starting = null; } else if (live && wake()) fan(true); }, setMusic(v) { on.music = v; save(); return music(); }, setVolume(v) { on.volume = v; save(); if (ctx) out.gain.setTargetAtTime(v, ctx.currentTime, 0.03); },
    /** Keeps a recording for the start-up sound or the menu music. file: null forgets it. Throws when the browser cannot play it. */
    async use(k, file) { await known; if (file) { wake(); const data = await file.arrayBuffer(), test = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data.slice(0)); if (!test.duration) throw new Error('empty'); own[k] = data; names[k] = file.name; } else { delete own[k]; delete names[k]; } delete decoded[k]; if (k === 'menu') music(); try { await store('readwrite', s => file ? s.put({ data: own[k], name: file.name }, k) : s.delete(k)); return true; } catch { return false; } } };
}
