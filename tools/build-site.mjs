// Builds the public site into dist/, ready to upload. Run: node tools/build-site.mjs [--no-pictures]
// It works from whatever is in viewer/, src/ and data/ right now. It follows the imports from viewer/viewer.js and copies only the files they reach, so new model files are picked up by themselves. It stops with an error if the page has changed in a way it does not understand, or if a personal path or address would be published.
// The share image and icons are pictures of the model, taken with Chrome. --no-pictures leaves them out.
import { createServer } from 'node:http'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { dirname, extname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), OUT = join(ROOT, 'dist'), MODULES = join(ROOT, 'node_modules'), pictures = !process.argv.includes('--no-pictures');
const SITE = 'https://gamecube.guide', TITLE = 'GameCube in 3D: take it apart, install a PicoLoader', ABOUT = 'A to-scale 3D GameCube you can take apart screw by screw in your browser, with an animated step-by-step PicoLoader install guide. Unofficial.';
const PACKAGES = ['three', 'three-bvh-csg', 'three-mesh-bvh'], libs = Object.fromEntries(PACKAGES.map(p => [p, `lib/${p}-${JSON.parse(readFileSync(join(MODULES, p, 'package.json'))).version}`]));
const IMPORTS = { three: 'three/build/three.module.js', 'three/addons/': 'three/examples/jsm/', 'three-bvh-csg': 'three-bvh-csg/build/index.module.js', 'three-mesh-bvh': 'three-mesh-bvh/build/index.module.js' };
const read = (f) => readFileSync(f, 'utf8'), write = (f, text) => { const to = join(OUT, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); };
const fail = (why) => { console.error(`Build stopped: ${why}`); process.exit(1); };
/** Where a source file goes in dist/. */
const place = (f) => { const m = relative(MODULES, f); if (!m.startsWith('..')) { const p = PACKAGES.find(p => m.startsWith(`${p}/`)); return libs[p] + m.slice(p.length); } const r = relative(ROOT, f); return r.startsWith('viewer/') ? r.slice(7) : r; };

// ---- follow the imports ----
const found = new Set(), order = [];
(function follow(f) {
  if (found.has(f)) return; found.add(f); if (!existsSync(f)) fail(`${relative(ROOT, f)} is imported but does not exist`);
  for (const [, a, b] of read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\b(?:import|export)\b[^'"`;()]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const spec = a || b, key = Object.keys(IMPORTS).find(k => k.endsWith('/') ? spec.startsWith(k) : spec === k);
    if (key) follow(join(MODULES, IMPORTS[key] + spec.slice(key.length))); else if (spec.startsWith('.')) follow(resolve(dirname(f), spec)); else fail(`${relative(ROOT, f)} imports "${spec}", which is not in the import map in this script`);
  }
  order.push(f);
})(join(ROOT, 'viewer/viewer.js'));

// ---- copy ----
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
/** The viewer moves up to the site root, so its paths lose their "../". */
const lift = (text) => text.replace(/\.\.\/(src|data)\//g, './$1/');
for (const f of order) write(place(f), f.startsWith(join(ROOT, 'viewer')) ? lift(read(f)) : readFileSync(f));
for (const p of PACKAGES) write(`${libs[p]}/LICENSE`, readFileSync(join(MODULES, p, 'LICENSE')));
for (const f of readdirSync(join(ROOT, 'viewer'))) if (/\.(css|svg|png|jpe?g|webp|woff2)$/.test(f)) write(f, f.endsWith('.css') ? lift(read(join(ROOT, 'viewer', f))) : readFileSync(join(ROOT, 'viewer', f)));
const code = order.filter(f => !f.startsWith(MODULES)).map(read).join('\n'), data = readdirSync(join(ROOT, 'data')).filter(f => f.endsWith('.json') && new RegExp(`['"\`/]${f.slice(0, -5)}(\\.json)?['"\`]`).test(code));
if (!data.length) fail('no data files were found in the viewer code'); for (const f of data) write(`data/${f}`, readFileSync(join(ROOT, 'data', f)));

// ---- pages ----
const parts = JSON.parse(read(join(ROOT, 'data/picoloader-parts.json'))); let changed = ''; try { changed = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'data/picoloader-parts.json'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not a git checkout */ }
const ICON = pictures ? '<link rel="icon" type="image/png" sizes="64x64" href="/icon-64.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">' : '<link rel="icon" href="data:,">';
const fill = (text) => text.replaceAll('{{icon}}', ICON).replaceAll('{{commit}}', parts.commit).replaceAll('{{changed}}', changed ? ` on ${changed}` : '').replaceAll('{{three}}', libs.three).replaceAll('{{csg}}', libs['three-bvh-csg']).replaceAll('{{bvh}}', libs['three-mesh-bvh']);
for (const f of readdirSync(join(ROOT, 'site'))) if (/\.(html|css|js)$/.test(f)) write(f, fill(read(join(ROOT, 'site', f))));
write('source/LICENSE-PicoLoader.txt', readFileSync(join(ROOT, 'assets/picoloader/LICENSE-PicoLoader.txt'))); write('source/import-picoloader.py', readFileSync(join(ROOT, 'tools/import-picoloader.py')));
let page = lift(read(join(ROOT, 'viewer/index.html')));
/** Replaces something that must be on the page exactly once. */
const swap = (what, pattern, text) => { const n = [...page.matchAll(new RegExp(pattern, 'g'))].length; if (n !== 1) fail(`expected one ${what} in viewer/index.html, found ${n}`); page = page.replace(pattern, () => text); };
const map = JSON.stringify({ imports: Object.fromEntries(Object.entries(IMPORTS).map(([k, v]) => { const p = PACKAGES.find(p => v.startsWith(`${p}/`)); return [k, `./${libs[p]}${v.slice(p.length)}`]; })) });
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
swap('title', /<title>[^<]*<\/title>/, `<title>${TITLE}</title>\n<meta name="description" content="${esc(ABOUT)}">\n<link rel="canonical" href="${SITE}/">\n<meta property="og:type" content="website">\n<meta property="og:url" content="${SITE}/">\n<meta property="og:title" content="${esc(TITLE)}">\n<meta property="og:description" content="${esc(ABOUT)}">${pictures ? `\n<meta property="og:image" content="${SITE}/share.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="A 3D model of an indigo GameCube, partly taken apart">\n<meta name="twitter:card" content="summary_large_image">` : ''}`);
swap('icon link', /<link rel="icon"[^>]*>/, ICON);
swap('import map', /<script type="importmap">[^<]*<\/script>/, `<script type="importmap">${map}</script>`);
swap('</head>', /<\/head>/, `<link rel="stylesheet" href="./site.css">\n${order.map(f => `<link rel="modulepreload" href="./${place(f)}">`).join('\n')}\n</head>`);
swap('viewer script', /<script type="module" src="viewer\.js"><\/script>/, ''); // site.js starts it
swap('</aside>', /<\/aside>/, `  <footer id="credits">Unofficial fan project. Not made, approved or supported by Nintendo or Laser Bear. <a href="./credits">Credits and licences</a> <button type="button" id="intro">Replay the intro</button></footer>\n</aside>\n<script src="./site.js"></script>\n<noscript>This page needs JavaScript to draw the model.</noscript>`);
write('index.html', page);

// ---- headers ----
// Library folders carry their version in the name, so they can be kept forever. Everything else is checked with the server each visit, which costs little and means a new version shows up at once.
// Cloudflare adds its Web Analytics script to the pages by itself. It is the only outside script allowed, and it reports back to this site's own address.
const hash = createHash('sha256').update(map).digest('base64');
write('_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${hash}' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: public, max-age=0, must-revalidate

/lib/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
${pictures ? ['share.jpg', 'icon-64.png', 'icon-192.png', 'apple-touch-icon.png'].map(f => `\n/${f}\n  ! Cache-Control\n  Cache-Control: public, max-age=86400\n`).join('') : ''}`);

// ---- pictures ----
if (pictures) {
  const { chromium } = await import('playwright-core'), types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  const server = createServer((q, r) => { const p = join(OUT, decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = p.endsWith('/') ? `${p}index.html` : p; if (!f.startsWith(OUT) || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': `${types[extname(f)] || 'application/octet-stream'}; charset=utf-8` }); r.end(readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); let b;
  try {
    b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }).catch((e) => fail(`Chrome is needed for the share image. Use --no-pictures to leave it out. ${e.message}`));
    const p = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' }); const broken = new Promise((_, no) => p.on('pageerror', no)); broken.catch(() => {}); await p.goto(`http://127.0.0.1:${server.address().port}/#explore/`);
    await Promise.race([p.waitForFunction('window.ready', null, { timeout: 30000 }), broken]).catch(async (e) => fail(`the built page does not work. ${e.stack || e.message} ${await p.locator('#wait').textContent({ timeout: 500 }).catch(() => '')}`));
    await p.addStyleTag({ content: 'aside,#stagebar,#tip,#boot{display:none!important}body{display:block!important}#view{height:100vh!important}html.icon,html.icon body{background:transparent!important}' });
    const shoot = async (file, w, h, eye, at, apart, more = {}) => { await p.setViewportSize({ width: w, height: h }); await p.evaluate(([eye, at, apart, icon]) => { document.documentElement.classList.toggle('icon', icon); stage.floor.visible = !icon; gc.explode(apart); stage.controls.enableDamping = false; stage.controls.target.set(...at); stage.camera.position.set(...eye); stage.controls.update(); stage.draw(); }, [eye, at, apart, !!more.omitBackground]); await p.waitForTimeout(500); await p.screenshot({ path: join(OUT, file), ...more }); };
    await p.waitForTimeout(500); await shoot('share.jpg', 1200, 630, [330, 300, 560], [0, 82, 0], 0.42, { type: 'jpeg', quality: 86 });
    for (const [file, s] of [['icon-192.png', 192], ['icon-64.png', 64]]) await shoot(file, s, s, [230, 235, 400], [0, 51, 0], 0, { omitBackground: true });
    await shoot('apple-touch-icon.png', 180, 180, [255, 260, 440], [0, 51, 0], 0);
  } finally { await b?.close(); server.close(); }
}

// ---- check and report ----
let total = 0, count = 0; const PRIVATE = /\/Users\/|\/home\/[a-z]|[\w.+-]+@[\w-]+\.[a-z]{2,}|references\/raw|BEGIN [A-Z ]*PRIVATE KEY/i;
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name), r = relative(OUT, f); if (e.isDirectory()) { walk(f); continue; } total += statSync(f).size; count++; if (!r.startsWith('lib/') && /\.(html|css|js|json|py|txt)$/.test(r)) { const m = read(f).match(PRIVATE); if (m) { rmSync(OUT, { recursive: true }); fail(`${r} contains "${m[0]}", which should not be public`); } } } })(OUT);
console.log(`dist/ is ready: ${count} files, ${(total / 1e6).toFixed(1)} MB. Data: ${data.join(', ')}. Model and viewer files: ${order.filter(f => !f.startsWith(MODULES)).length}.`);
