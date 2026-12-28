// Makes data/sound.bin: two pieces of music that loop, and every sound effect. Run: node tools/sound.mjs. Needs ffmpeg.
// Everything is 48 kHz, squeezed to 4 bits a sample in the ADPCM format that the console's own sound chip uses. Format: see source/sound.h.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('..', import.meta.url).pathname, RATE = 48000, BAR = 129780;            // samples in a bar at about 88.8 beats a minute. A multiple of 14, the samples in a block

// ---- music. Both pieces have a beginning and an end; the loop is cut from the middle, on the first beat of a bar ----
/** The part before `from` plays once, then `bars` bars repeat. Stretched by less than a thousandth, so that both pieces have bars of the same length and stay on one beat. */
function music(file, from, length, bars, before) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', here + file, '-f', 'f32le', '-ac', '2', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 }), x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), n = x.length / 2;
  const step = length * RATE / (bars * BAR), lead = before * BAR, total = lead + bars * BAR, mix = RATE / 5, W = 16, out = [new Float32Array(total), new Float32Array(total)];
  const at = (c, t) => { const i = Math.floor(t), f = t - i; let s = 0; for (let k = 1 - W; k <= W; k++) { const j = i + k; if (j < 0 || j >= n) continue; const d = f - k; s += x[j * 2 + c] * (d ? Math.sin(Math.PI * d) / (Math.PI * d) : 1) * (.5 + .5 * Math.cos(Math.PI * d / (W + 1))); } return s; };
  for (let c = 0; c < 2; c++) for (let i = 0; i < total; i++) {
    let v = at(c, from * RATE + (i - lead) * step); const k = i - (total - mix);
    if (k >= 0) { const u = (k + .5) / mix * Math.PI / 2; v = v * Math.cos(u) + at(c, from * RATE + (i - bars * BAR - lead) * step) * Math.sin(u); }   // the last fifth of a second becomes what comes before the first beat
    out[c][i] = v * Math.min(1, i / 480);
  }
  return { ch: out, loop: lead };
}

// ---- effects: all made here, from plain waves and noise ----
const sec = (s) => new Float32Array(Math.ceil(s * RATE / 14) * 14), TAU = 2 * Math.PI; let seed = 1; const noise = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
const triangle = (p) => 2 / Math.PI * Math.asin(Math.sin(p)), sine = Math.sin;
/** One note, the same as in the web version: it starts half as high again and drops to its pitch in 25 ms, which makes it a knock */
function note(o, at, hz, len, vol, wave = sine, bend = 1.5) {
  let p = 0; for (let i = 0; i < (len + .02) * RATE; i++) { const t = i / RATE, j = i + Math.round(at * RATE); if (j >= o.length) return; const f = t < .025 ? hz * bend * Math.pow(1 / bend, t / .025) : hz; p += TAU * f / RATE; const g = t < .006 ? .0001 * Math.pow(vol / .0001, t / .006) : t < len ? vol * Math.pow(.0001 / vol, (t - .006) / (len - .006)) : 0; o[j] += wave(p) * g; }
}
/** A puff of noise, kept to around one pitch. `to`: where that pitch ends up */
function hiss(o, at, len, hz, vol, { q = 1.2, to = hz, rise = .002, shape = 1 } = {}) {
  let lo = 0, band = 0; for (let i = 0; i < len * RATE; i++) { const u = i / RATE / len, j = i + Math.round(at * RATE); if (j >= o.length) return; const f = 2 * Math.sin(Math.PI * hz * Math.pow(to / hz, u) / RATE); lo += f * band; band += f * (noise() - lo - band / q); const t = i / RATE; o[j] += band * vol * Math.min(1, t / rise) * Math.pow(1 - u, 2 * shape); }
}
const make = (len, f) => { const o = sec(len); f(o); return { ch: [o] }; };
const E = {};
for (const [i, hz] of [294, 392, 330, 440, 370, 494, 440, 587].entries()) E['knock' + (i + 1)] = make(.2, (o) => { note(o, 0, hz, .16, .34, triangle); note(o, 0, 120, .07, .42); });
E.chord = make(2.05, (o) => { for (const [d, hz, v] of [[0, 147, .2], [.09, 440, .1], [.18, 554, .1], [.27, 659, .1], [.36, 988, .12]]) { note(o, d, hz, 1.6, v * 1.6, triangle); note(o, d, hz * 2, .7, v * .4); } });
E.move = make(.06, (o) => { note(o, 0, 740, .05, .2, triangle, 1.2); });
E.group = make(.12, (o) => { note(o, 0, 587, .06, .2, triangle, 1.2); note(o, .045, 880, .07, .18, triangle, 1.2); });
E.change = make(.12, (o) => { note(o, 0, 880, .1, .22, triangle, 1.3); note(o, 0, 220, .04, .2); });
E.open = make(.26, (o) => { note(o, 0, 294, .1, .22, triangle, 1.2); note(o, .06, 440, .18, .2, triangle, 1.2); });
E.back = make(.26, (o) => { note(o, 0, 440, .1, .2, triangle, 1.2); note(o, .06, 294, .18, .22, triangle, 1.2); });
E.lift = make(.34, (o) => { hiss(o, 0, .22, 500, .16, { to: 2200, rise: .05 }); note(o, .02, 370, .12, .16, triangle, .8); note(o, .1, 554, .2, .16, triangle, .8); });
E.drop = make(.3, (o) => { hiss(o, 0, .1, 1600, .1, { to: 500, rise: .02 }); note(o, .07, 150, .12, .5); hiss(o, .07, .04, 1800, .16); note(o, .07, 294, .14, .12, triangle); });
E.lidopen = make(1.3, (o) => { hiss(o, 0, .03, 2600, .4); note(o, 0, 190, .07, .4); hiss(o, .05, 1.2, 900, .07, { to: 380, rise: .15, q: 2, shape: .7 }); for (let k = 0; k < 9; k++) hiss(o, .1 + .035 * k + .008 * k * k, .012, 3200 - 150 * k, .05 * (1 - k / 12)); });
E.lidshut = make(.32, (o) => { note(o, 0, 105, .18, .7); note(o, .004, 210, .08, .3); hiss(o, 0, .05, 1500, .3); hiss(o, .035, .025, 3000, .3); });
E.discin = make(.5, (o) => { hiss(o, 0, .035, 2400, .34); note(o, 0, 330, .06, .24, triangle); hiss(o, .05, .42, 700, .09, { to: 2100, rise: .2, q: 3 }); });
E.discout = make(.36, (o) => { hiss(o, 0, .03, 1900, .3); note(o, 0, 260, .05, .22, triangle); hiss(o, .02, .3, 900, .1, { to: 2600, rise: .08, q: 2 }); });
E.poweron = make(.8, (o) => { hiss(o, 0, .02, 2100, .4); note(o, 0, 160, .06, .42); hiss(o, .07, .02, 2900, .26); note(o, .1, 220, .5, .16, triangle, .6); note(o, .2, 330, .5, .12, triangle, .8); });
E.poweroff = make(.6, (o) => { hiss(o, 0, .02, 2900, .34); hiss(o, .06, .02, 2000, .34); note(o, .06, 140, .07, .42); note(o, .08, 330, .16, .12, triangle, 1.1); note(o, .18, 196, .32, .14, triangle, 1.3); });
E.reset = make(.14, (o) => { hiss(o, 0, .018, 2700, .36); note(o, 0, 240, .05, .3); hiss(o, .07, .018, 3300, .22); });
E.ratchet1 = make(.05, (o) => { hiss(o, 0, .016, 2500, .3, { q: 2 }); note(o, 0, 300, .03, .16, triangle); });
E.ratchet2 = make(.05, (o) => { hiss(o, 0, .016, 2100, .3, { q: 2 }); note(o, 0, 262, .03, .16, triangle); });
E.end = make(.3, (o) => { note(o, 0, 120, .16, .6); hiss(o, 0, .04, 1500, .26); note(o, .01, 294, .2, .14, triangle); });
E.xray = make(.5, (o) => { hiss(o, 0, .42, 700, .1, { to: 4200, rise: .12, q: 4 }); note(o, .02, 587, .3, .09, sine, .7); note(o, .1, 880, .35, .08, sine, .8); });
E.solid = make(.42, (o) => { hiss(o, 0, .34, 3800, .1, { to: 600, rise: .05, q: 4 }); note(o, .02, 880, .22, .08, sine, 1.2); note(o, .08, 587, .3, .09, sine, 1.2); });
{ // the fan, for as long as the power is on: whole turns only, and noise blended into its own beginning, so that the loop has no seam
  const n = 14 * 6860, blend = 14 * 1000, w = new Float32Array(n + blend); let a = 0, b = 0; for (let i = 0; i < n + blend; i++) { a += .045 * (noise() - a); b += .045 * (a - b); w[i] = b; }
  const o = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i - (n - blend), t = i / n * TAU; let v = k < 0 ? w[i + blend] : w[i + blend] * Math.cos(k / blend * Math.PI / 2) + w[k] * Math.sin(k / blend * Math.PI / 2); o[i] = v * 1.5 + .035 * Math.sin(t * 236) + .02 * Math.sin(t * 472) + .012 * Math.sin(t * 118); }
  E.fan = { ch: [o], loop: 0 };
}

// ---- 14 samples in 8 bytes: each is a guess from the two before it, plus a correction of 4 bits ----
const clamp = (v) => v < -32768 ? -32768 : v > 32767 ? 32767 : v;
/** Eight ways of guessing that suit this sound, found by sorting its blocks into eight kinds */
function guesses(x) {
  const n = x.length / 14, R = [], all = [];
  for (let f = 0; f < n; f++) { const r = new Float64Array(6); for (let i = f * 14; i < f * 14 + 14; i++) { const a = x[i], b = i > 0 ? x[i - 1] : 0, c = i > 1 ? x[i - 2] : 0; r[0] += a * a; r[1] += a * b; r[2] += a * c; r[3] += b * b; r[4] += b * c; r[5] += c * c; } if (r[0] > 14) R.push(r); }
  const solve = (r) => { const e = r[3] * 1e-4 + 1, a = r[3] + e, d = r[5] + e, det = a * d - r[4] * r[4]; let p = (r[1] * d - r[2] * r[4]) / det, q = (r[2] * a - r[1] * r[4]) / det; q = Math.max(-.99, Math.min(.99, q)); p = Math.max(-1.98, Math.min(1.98, p)); return [p, q]; };
  const miss = (r, [p, q]) => (r[0] - 2 * p * r[1] - 2 * q * r[2] + p * p * r[3] + 2 * p * q * r[4] + q * q * r[5]) / (r[0] + 100);                 // as a share of the block's loudness, or the loud blocks would decide everything
  let c = [[0, 0], [.9, 0], [1.6, -.7], [1.9, -.92], [1.2, -.3], [1.8, -.85], [.5, .3], [1.96, -.97]];
  for (let turn = 0; turn < 12 && R.length; turn++) { const sum = c.map(() => new Float64Array(6)); for (const r of R) { let b = 0, m = 1e99; for (let k = 0; k < 8; k++) { const e = miss(r, c[k]); if (e < m) { m = e; b = k; } } const w = 1 / (r[0] + 100); for (let i = 0; i < 6; i++) sum[b][i] += r[i] * w * 1e6; } c = c.map((o, k) => sum[k][0] ? solve(sum[k]) : o); }
  return c.map(([p, q]) => [Math.round(p * 2048), Math.round(q * 2048)]);
}
let worst = 1e9; const report = [];
function squeeze(name, f, loop) {
  const x = Int16Array.from(f, (v) => clamp(Math.round(v * 32767))), c = guesses(x), out = new Uint8Array(x.length / 14 * 8); let h1 = 0, h2 = 0, l1 = 0, l2 = 0, err = 0, sig = 0; const nib = new Int8Array(14), best = new Int8Array(14);
  for (let b = 0; b < x.length / 14; b++) {
    if (b * 14 === loop) { l1 = h1; l2 = h2; }
    let least = Infinity, head = 0, e1 = 0, e2 = 0;
    for (let k = 0; k < 8; k++) {
      const [p, q] = c[k]; let a = h1, z = h2, top = 0; for (let i = 0; i < 14; i++) { const v = x[b * 14 + i], d = Math.abs(v - ((p * a + q * z) >> 11)); if (d > top) top = d; z = a; a = v; }
      let s = 0; while (s < 12 && top > 7.5 * (1 << s)) s++;
      for (let t = Math.max(0, s - 1); t <= Math.min(12, s + 1); t++) {
        a = h1; z = h2; let e = 0; for (let i = 0; i < 14 && e < least; i++) { const v = x[b * 14 + i], g = p * a + q * z; let y = Math.round((v * 2048 - g) / 2048 / (1 << t)); y = y < -8 ? -8 : y > 7 ? 7 : y; const r = clamp(((y << t) * 2048 + 1024 + g) >> 11); e += (v - r) ** 2; nib[i] = y; z = a; a = r; }
        if (e < least) { least = e; head = k << 4 | t; best.set(nib); e1 = a; e2 = z; }
      }
    }
    h1 = e1; h2 = e2; err += least; for (let i = 0; i < 14; i++) sig += x[b * 14 + i] ** 2; out[b * 8] = head; for (let i = 0; i < 14; i += 2) out[b * 8 + 1 + i / 2] = (best[i] & 15) << 4 | best[i + 1] & 15;
  }
  const db = 10 * Math.log10(sig / Math.max(1, err)); report.push(`${name} ${db.toFixed(0)} dB`); worst = Math.min(worst, db); return { out, c, l1, l2, peak: x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
}

const music1 = music('music/calm.flac', 10.883, 32.464, 12, 4), music2 = music('music/busy.flac', 5.473, 27.021, 10, 2);
const LIST = { calm: music1, busy: music2, ...E }, names = Object.keys(LIST), HEAD = 48, tracks = []; for (const [name, s] of Object.entries(LIST)) s.ch.forEach((f, i) => tracks.push({ name, i, f, loop: s.loop ?? -1, of: s.ch.length }));
let at = Math.ceil((16 + tracks.length * HEAD) / 32) * 32; const parts = tracks.map((t) => { const q = squeeze(t.name + (t.of > 1 ? 'LR'[t.i] : ''), t.f, t.loop), o = { ...t, ...q, at }; at += Math.ceil(q.out.length / 32) * 32; return o; });
const file = Buffer.alloc(at); file.writeUInt32BE(0x47435331, 0); file.writeUInt32BE(tracks.length, 4); file.writeUInt32BE(names.length, 8);
parts.forEach((t, i) => { let p = 16 + i * HEAD; for (const v of [t.at, t.f.length]) p = file.writeUInt32BE(v, p); p = file.writeInt32BE(t.loop, p); p = file.writeInt16BE(t.l1, p); p = file.writeInt16BE(t.l2, p); for (const g of t.c) for (const v of g) p = file.writeInt16BE(v, p); file.set(t.out, t.at); });
mkdirSync(here + 'data', { recursive: true }); writeFileSync(here + 'data/sound.bin', file);
console.log(report.join(', ')); console.log(`data/sound.bin is ${Math.round(at / 1024)} KB; loudest ${Math.max(...parts.map((t) => t.peak))}`); console.log(`enum { ${names.map((n) => 'S_' + n.toUpperCase()).join(', ')} };`);
