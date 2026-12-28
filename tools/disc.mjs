// Makes data/disc.bin, the picture on the game disc, from art/disc.png: a 256 × 256 texture with smaller copies for further away, in the graphics chip's own layout.
// The artwork is the one from gamecube.guide (site/disc.js in console-model), original because the labels of real games belong to their publishers. `node tools/disc.mjs SITE_DISC_JS` draws art/disc.png again from there, with Chrome; without an argument it only packs the picture. Needs ffmpeg.
import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('..', import.meta.url)), PNG = `${HERE}art/disc.png`, CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.argv[2]) {
  const js = readFileSync(process.argv[2], 'utf8'), from = js.indexOf('function label('), to = js.indexOf('\n}\n', from) + 2; if (from < 0 || to < 2) throw new Error('No label() in there'); const dir = mkdtempSync(`${tmpdir()}/disc-`);
  writeFileSync(`${dir}/a.html`, `<meta charset="utf-8"><body style="margin:0"><script>const THREE={CanvasTexture:class{constructor(c){this.c=c}}},stage={renderer:{capabilities:{getMaxAnisotropy:()=>1}}};${js.slice(from, to)};const c=label(1024).c;c.style.display='block';document.body.append(c)</script>`);
  execFileSync(CHROME, ['--headless', '--disable-gpu', `--user-data-dir=${dir}/profile`, '--hide-scrollbars', '--window-size=1024,1024', `--screenshot=${PNG}`, `file://${dir}/a.html`], { stdio: 'ignore' }); rmSync(dir, { recursive: true });
}
const out = []; for (let n = 256; n >= 8; n /= 2) { const px = execFileSync('ffmpeg', ['-v', 'error', '-i', PNG, '-vf', `scale=${n}:${n}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']), b = Buffer.alloc(n * n * 2); let o = 0;
  for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = ((y + j) * n + x + i) * 3; b.writeUInt16BE(px[p] >> 3 << 11 | px[p + 1] >> 2 << 5 | px[p + 2] >> 3, o); o += 2; }     // GX_TF_RGB565 is stored in blocks of 4 by 4
  out.push(b); }
writeFileSync(`${HERE}data/disc.bin`, Buffer.concat(out)); console.log(`data/disc.bin is ${Buffer.concat(out).length >> 10} KB`);
