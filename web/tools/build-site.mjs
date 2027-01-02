// Builds the public site into dist/, ready to upload. Run: node tools/build-site.mjs [--no-pictures] [--out FOLDER] [--base /explore/] [--frame FILE]
// It works from whatever is in viewer/, src/ and data/ right now. The page is viewer/index.html, the same one you see on localhost, so this only packages it. It follows the imports from viewer/page.js and copies only the files they reach, so new model files are picked up by themselves. It stops with an error if the page has changed in a way it does not understand, or if a personal path or address would be published.
// --base is for a site that has the viewer in one of its folders. That site makes its own headers, robots.txt, sitemap and pictures. --frame is a JSON file from that site: { head, top, keep }, with HTML for the page head, HTML to put before the viewer, and other addresses to keep for offline use.
// The share image and icons are pictures of the model, taken with Chrome. --no-pictures leaves them out.
import { createServer } from 'node:http'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { dirname, extname, join, relative, resolve } from 'node:path'; import { parseArgs } from 'node:util'; import { IMPORTS, library, written } from './imports.mjs';

const ROOT = resolve(import.meta.dirname, '..'), ARGS = parseArgs({ options: { 'no-pictures': { type: 'boolean' }, out: { type: 'string', default: join(ROOT, 'dist') }, base: { type: 'string', default: '/' }, frame: { type: 'string' } } }).values, OUT = resolve(ARGS.out), BASE = ARGS.base, inside = BASE !== '/', MODULES = join(ROOT, 'node_modules'), pictures = !ARGS['no-pictures'] && !inside;
const FRAME = { head: '', top: '', keep: [], ...(ARGS.frame ? JSON.parse(readFileSync(ARGS.frame, 'utf8')) : {}) }, CREDITS = inside ? `${BASE}credits/` : '/credits';
const SITE = 'https://gamecube.guide', NAME = 'Cubeaway', SHORT = 'Cubeaway', TITLE = 'Cubeaway: take a GameCube apart in 3D', ABOUT = 'A to-scale 3D GameCube you can take apart screw by screw in your browser, with an animated step-by-step PicoLoader install guide. Unofficial.';
const PACKAGES = ['three', 'three-bvh-csg', 'three-mesh-bvh'], libs = Object.fromEntries(PACKAGES.map(p => [p, `lib/${p}-${JSON.parse(readFileSync(join(MODULES, p, 'package.json'))).version}`]));
const read = (f) => readFileSync(f, 'utf8'), write = (f, text) => { const to = join(OUT, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); };
const fail = (why) => { console.error(`Build stopped: ${why}`); process.exit(1); };
/** The folder for our own code, styles and data. It is renamed after a hash of its contents, so browsers can keep it forever and a page never mixes versions. */
let app = 'app';
/** Where a source file goes in dist/. */
const place = (f) => { const m = relative(MODULES, f); if (!m.startsWith('..')) { const p = PACKAGES.find(p => m.startsWith(`${p}/`)); return libs[p] + m.slice(p.length); } const r = relative(ROOT, f); return `${app}/${r.startsWith('viewer/') ? r.slice(7) : r}`; };

// ---- follow the imports ----
const found = new Set(), order = [];
(function follow(f) {
  if (found.has(f)) return; found.add(f); if (!existsSync(f)) fail(`${relative(ROOT, f)} is imported but does not exist`);
  for (const [, a, b, c] of read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\b(?:import|export)\b[^'"`;()]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]|\bnew Worker\(new URL\(['"]([^'"]+)['"]/g)) {
    const spec = a || b || c, lib = library(spec);
    if (lib) follow(join(MODULES, lib)); else if (spec.startsWith('.')) follow(resolve(dirname(f), spec)); else fail(`${relative(ROOT, f)} imports "${spec}", which is not in the import map in this script`);
  }
  order.push(f);
})(join(ROOT, 'viewer/page.js'));

// ---- copy ----
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
/** The viewer sits beside src/ and data/ on the site, so its paths lose their "../". Data is found from the script, not from the page. */
const lift = (text) => { const t = text.replace(/fetch\(([`'"])\.\.\/data\/([^`'"]*)\1\)/g, 'fetch(new URL($1./data/$2$1, import.meta.url))').replace(/\.\.\/src\//g, './src/'); if (t.includes('../data/')) fail('the viewer loads data in a way this script does not understand'); return t; };
for (const f of order) { const text = f.startsWith(join(ROOT, 'viewer')) ? lift(read(f)) : read(f); write(place(f), written(text, (lib) => { const to = relative(dirname(place(f)), place(join(MODULES, lib))); return to.startsWith('.') ? to : `./${to}`; })); }
for (const p of PACKAGES) write(`${libs[p]}/LICENSE`, readFileSync(join(MODULES, p, 'LICENSE')));
for (const f of readdirSync(join(ROOT, 'viewer'))) if (/\.(css|svg|png|jpe?g|webp|woff2)$/.test(f)) write(`${app}/${f}`, f.endsWith('.css') ? lift(read(join(ROOT, 'viewer', f))) : readFileSync(join(ROOT, 'viewer', f)));
const code = order.filter(f => !f.startsWith(MODULES)).map(read).join('\n'), data = readdirSync(join(ROOT, 'data')).filter(f => f.endsWith('.json') && new RegExp(`['"\`/]${f.slice(0, -5)}(\\.json)?['"\`]`).test(code));
if (!data.length) fail('no data files were found in the viewer code'); for (const f of data) write(`${app}/data/${f}`, readFileSync(join(ROOT, 'data', f)));

const list = (d) => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? list(join(d, e.name)) : [join(d, e.name)]).sort(), digest = (files) => { const h = createHash('sha256'); for (const f of files) h.update(relative(OUT, f).replace(/^app[^/]*/, 'app')).update(readFileSync(f)); return h.digest('hex').slice(0, 10); };
app = `app-${digest(list(join(OUT, 'app')))}`; renameSync(join(OUT, 'app'), join(OUT, app));

// ---- pages ----
const parts = JSON.parse(read(join(ROOT, 'data/picoloader-parts.json'))); let changed = ''; try { changed = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'data/picoloader-parts.json'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not a git checkout */ }
const ICON = `<link rel="manifest" href="${BASE}site.webmanifest">\n<meta name="theme-color" content="#f7f8fa" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#14161b" media="(prefers-color-scheme: dark)">${pictures || inside ? `\n<link rel="icon" type="image/png" sizes="96x96" href="${BASE}favicon-96.png">\n<link rel="apple-touch-icon" sizes="180x180" href="${BASE}apple-touch-icon.png">` : '\n<link rel="icon" href="data:,">'}`;
const FATHOM = '<!-- Fathom - beautiful, simple website analytics -->\n<script src="https://cdn.usefathom.com/script.js" data-site="HZVQPWKR" defer></script>\n<!-- / Fathom -->';
const COUNTING = 'It counts visits with <a href="https://usefathom.com">Fathom Analytics</a> and <a href="https://www.cloudflare.com/web-analytics/">Cloudflare Web Analytics</a>, which record things like the page, the site that linked to it, the country, the browser and how fast the page loaded. Nothing else is loaded from other sites.';
const fill = (text) => text.replaceAll('{{base}}', BASE).replaceAll('{{site}}', SITE).replaceAll('{{credits}}', CREDITS).replaceAll('{{counting}}', inside ? FRAME.counting || 'Nothing is loaded from other sites.' : COUNTING).replaceAll('{{icon}}', ICON).replaceAll('{{fathom}}', inside ? '' : FATHOM).replaceAll('{{app}}', app).replaceAll('{{commit}}', parts.commit).replaceAll('{{changed}}', changed ? ` on ${changed}` : '').replaceAll('{{three}}', libs.three).replaceAll('{{csg}}', libs['three-bvh-csg']).replaceAll('{{bvh}}', libs['three-mesh-bvh']);
for (const f of readdirSync(join(ROOT, 'site'))) if (f.endsWith('.html') && !(inside && f === '404.html')) write(inside ? f.replace('.html', '/index.html') : f, fill(read(join(ROOT, 'site', f))).replace('</head>', () => `${FRAME.head}\n</head>`).replace(/<body[^>]*>/, (b) => b + FRAME.top));
write('source/LICENSE-PicoLoader.txt', readFileSync(join(ROOT, 'assets/picoloader/LICENSE-PicoLoader.txt'))); write('source/import-picoloader.py', readFileSync(join(ROOT, 'tools/import-picoloader.py')));
let page = lift(read(join(ROOT, 'viewer/index.html')));
/** Replaces something that must be on the page exactly once. */
const swap = (what, pattern, text) => { const n = [...page.matchAll(new RegExp(pattern, 'g'))].length; if (n !== 1) fail(`expected one ${what} in viewer/index.html, found ${n}`); page = page.replace(pattern, () => text); };
const map = JSON.stringify({ imports: Object.fromEntries(Object.entries(IMPORTS).map(([k, v]) => { const p = PACKAGES.find(p => v.startsWith(`${p}/`)); return [k, `${BASE}${libs[p]}${v.slice(p.length)}`]; })) });
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const PERSON = { '@type': 'Person', name: 'Luke Towers', url: 'https://luketowers.ca', sameAs: ['https://github.com/LukeTowers'] };
const LD = { '@context': 'https://schema.org', '@type': 'WebApplication', name: NAME, url: `${SITE}${BASE}`, description: ABOUT, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and WebGL', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'CAD' }, inLanguage: 'en', image: `${SITE}${BASE}share.jpg`, author: PERSON, creator: PERSON };
const meta = (o) => Object.entries(o).map(([k, v]) => `<meta ${k.startsWith('og:') ? 'property' : 'name'}="${k}" content="${esc(String(v))}">`).join('\n'), CARD = `${SITE}${BASE}share.jpg?v=${app.slice(4)}`;
swap('title', /<title>[^<]*<\/title>/, `<title>${TITLE}</title>\n<link rel="canonical" href="${SITE}${BASE}">\n${meta({ description: ABOUT, author: 'Luke Towers', 'application-name': NAME, robots: 'index, follow, max-image-preview:large', 'mobile-web-app-capable': 'yes', 'apple-mobile-web-app-capable': 'yes', 'apple-mobile-web-app-title': SHORT, 'apple-mobile-web-app-status-bar-style': 'default', 'og:type': 'website', 'og:site_name': NAME, 'og:locale': 'en_CA', 'og:url': `${SITE}${BASE}`, 'og:title': TITLE, 'og:description': ABOUT, ...(pictures || inside ? { 'og:image': CARD, 'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': 'A 3D model of an indigo GameCube, partly taken apart', 'twitter:card': 'summary_large_image', 'twitter:image': CARD } : {}), 'twitter:title': TITLE, 'twitter:description': ABOUT })}\n<script type="application/ld+json">${JSON.stringify(LD).replaceAll('<', '\\u003c')}</script>`);
swap('icon link', /<link rel="icon"[^>]*>/, ICON);
swap('import map', /<script type="importmap">[^<]*<\/script>/, `<script type="importmap">${map}</script>`);
swap('stylesheet', /<link rel="stylesheet" href="viewer\.css">/, `<link rel="stylesheet" href="${BASE}${app}/viewer.css">`);
swap('</head>', /<\/head>/, `${order.map(f => `<link rel="modulepreload" href="${BASE}${place(f)}">`).join('\n')}\n${inside ? '' : FATHOM}${FRAME.head}\n</head>`);
swap('page script', /<script type="module" src="page\.js">/, `<script type="module" src="${BASE}${app}/page.js">`);
swap('credits link', /<a href="https:\/\/gamecube\.guide\/credits">/, `<a href="${CREDITS}">`);
if (FRAME.top) swap('body', /<body>/, `<body>\n${FRAME.top}`);
write('index.html', page);
// Every product has an address of its own that opens its guide, for its maker to link to: install/<name>/. It is the same page with another title, so the addresses in it start at the root.
const guides = Object.entries(JSON.parse(read(join(ROOT, 'data/install.json'))).guides).filter(([, g]) => g.product).map(([id, g]) => ({ id, path: `${BASE}install/${id}/`, title: `Install the ${g.name} in 3D: ${NAME}`, about: `An interactive 3D guide to fitting the ${g.name} to a GameCube. Watch each step, turn the console to see it from any side, and go at your own pace. Unofficial.` }));
for (const g of guides) write(`install/${g.id}/index.html`, page.replace('<html lang="en">', `<html lang="en" data-guide="${g.id}">`).replace(/<script type="application\/ld\+json">.*?<\/script>\n?/, '').replaceAll(`"${SITE}${BASE}"`, `"${SITE}${g.path}"`).replaceAll(TITLE, esc(g.title)).replaceAll(ABOUT, esc(g.about)));

// ---- headers ----
// Library folders carry their version in the name and ours a hash, so they can be kept forever. Everything else is checked with the server each visit, which costs little and means a new version shows up at once.
// Cloudflare adds its Web Analytics script to the pages by itself. It reports back to this site's own address. Fathom is the only other outside script allowed.
const hash = createHash('sha256').update(map).digest('base64');
// Five minutes, not a year: these rules also cover "not found" answers, and while a new version spreads over Cloudflare a new file can be missing for a few seconds. A longer time would leave that visitor with a broken page. Repeat visits use the service worker's copy, so they stay fast.
if (inside) write('viewer.json', JSON.stringify({ script: `sha256-${hash}`, app, libs: Object.values(libs) })); // what the outer site needs for its own headers
else write('_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${hash}' https://static.cloudflareinsights.com https://cdn.usefathom.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.usefathom.com; connect-src 'self' https://cdn.usefathom.com; manifest-src 'self'; worker-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: public, max-age=0, must-revalidate

/lib/*
  ! Cache-Control
  Cache-Control: public, max-age=300, must-revalidate

/${app}/*
  ! Cache-Control
  Cache-Control: public, max-age=300, must-revalidate
${pictures ? ['share.jpg', 'favicon-96.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map(f => `\n/${f}\n  ! Cache-Control\n  Cache-Control: public, max-age=86400\n`).join('') : ''}`);

// ---- installable app and search engines ----
const pic = (src, sizes, purpose) => ({ src, sizes, type: 'image/png', purpose });
write('site.webmanifest', JSON.stringify({ id: BASE, name: NAME, short_name: SHORT, description: ABOUT, start_url: BASE, scope: BASE, display: 'standalone', lang: 'en', categories: ['education', 'utilities'], theme_color: '#0f0d1c', background_color: '#0f0d1c',
  icons: pictures || inside ? ['any', 'maskable'].flatMap(use => [pic(`${BASE}icon-192.png`, '192x192', use), pic(`${BASE}icon-512.png`, '512x512', use)]) : [],
  shortcuts: [{ name: 'Mods', url: `${BASE}#mods` }, { name: 'Explore the console', url: `${BASE}#explore/` }],
  ...(pictures ? { screenshots: [{ src: '/screen-wide.jpg', sizes: '1280x800', type: 'image/jpeg', form_factor: 'wide', label: 'The console partly taken apart' }, { src: '/screen-phone.jpg', sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: 'The install guide on a phone' }] } : {}) }, null, 2));
if (!inside) write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
if (!inside) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/credits'].map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);

// ---- pictures ----
if (pictures) {
  const { chromium } = await import('playwright-core'), types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const server = createServer((q, r) => { const p = join(OUT, decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = p.endsWith('/') ? `${p}index.html` : p; if (!f.startsWith(OUT) || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': `${types[extname(f)] || 'application/octet-stream'}; charset=utf-8` }); r.end(readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); let b;
  try {
    b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }).catch((e) => fail(`Chrome is needed for the share image. Use --no-pictures to leave it out. ${e.message}`));
    const p = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' }); await p.context().route(/usefathom\.com/, r => r.fulfill({ body: '' })); const broken = new Promise((_, no) => p.on('pageerror', no)); broken.catch(() => {}); await p.goto(`http://127.0.0.1:${server.address().port}/#explore/`);
    await Promise.race([p.waitForFunction('window.ready', null, { timeout: 30000 }), broken]).catch(async (e) => fail(`the built page does not work. ${e.stack || e.message} ${await p.locator('#wait').textContent({ timeout: 500 }).catch(() => '')}`));
    await p.addStyleTag({ content: 'aside,#stagebar,#tip,#boot,#share{display:none!important}body{display:block!important}#view{height:100vh!important}' });
    await p.evaluate(() => { gc.explode(0.42); stage.controls.enableDamping = false; stage.controls.target.set(0, 82, 0); stage.camera.position.set(330, 300, 560); stage.controls.update(); stage.draw(); }); await p.waitForTimeout(900); await p.screenshot({ path: join(OUT, 'share.jpg'), type: 'jpeg', quality: 86 });
    // The icons are the console with its lettering hidden, so an installed copy does not pass for an official app. The app icons keep it inside the middle 80%, because phones cut the corners off.
    await p.evaluate(() => { gc.explode(0); stage.floor.visible = false; gc.root.traverse(m => { if (/:(ink|inkGrey|shellInk|emboss)$/.test(m.name)) m.visible = false; }); }); await p.addStyleTag({ content: 'html,body,#view{background:var(--icon)!important}' });
    for (const [file, size, back, far] of [['icon-512.png', 512, '#0f0d1c', 1.3], ['icon-192.png', 192, '#0f0d1c', 1.3], ['apple-touch-icon.png', 180, '#0f0d1c', 1.15], ['favicon-96.png', 96, 'transparent', 0.93]]) { await p.setViewportSize({ width: size, height: size }); await p.evaluate(([back, far]) => { document.documentElement.style.setProperty('--icon', back); stage.controls.target.set(0, 51, 0); stage.camera.position.set(230 * far, 51 + 184 * far, 400 * far); stage.controls.update(); stage.draw(); }, [back, far]); await p.waitForTimeout(400); await p.screenshot({ path: join(OUT, file), omitBackground: true }); }
    // The pictures browsers show when they offer to install the app.
    const screen = async (file, size, scale, hash, act) => { const c = await b.newContext({ viewport: size, deviceScaleFactor: scale, colorScheme: 'light' }), q = await c.newPage(); await c.route(/usefathom\.com/, r => r.fulfill({ body: '' })); await q.goto(`http://127.0.0.1:${server.address().port}/${hash}`); await q.waitForFunction(() => window.ready && !document.getElementById('boot'), null, { timeout: 30000 }); await act(q); await q.waitForTimeout(1300); await q.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 82 }); };
    await Promise.all([screen('screen-wide.jpg', { width: 1280, height: 800 }, 1, '#explore/', q => q.locator('#explode').fill('0.5')), screen('screen-phone.jpg', { width: 390, height: 844 }, 2, '#guide/picoloader/12', async () => {})]);
  } finally { await b?.close(); server.close(); }
}

// ---- offline copy ----
const keep = [...list(OUT).map(f => relative(OUT, f)).filter(f => !/^(_headers|viewer\.json|404\.html|robots\.txt|sitemap\.xml|share\.jpg|screen-|source\/)|LICENSE$/.test(f)).map(f => BASE + f.replace(/^(install\/[\w-]+\/)?index\.html$/, '$1').replace(/^credits\.html$/, 'credits').replace(/^credits\/index\.html$/, 'credits/')), ...FRAME.keep], sw = read(join(ROOT, 'site/sw.js'));
write('sw.js', `self.SITE = ${JSON.stringify({ version: createHash('sha256').update(digest(list(OUT)) + sw).digest('hex').slice(0, 10), files: keep, pages: [BASE, CREDITS, ...guides.map(g => g.path)], name: inside ? 'cubeaway' : 'site' })};\n${sw}`);

// ---- check and report ----
let total = 0, count = 0; const PRIVATE = /\/Users\/|\/home\/[a-z]|[\w.+-]+@[\w-]+\.[a-z]{2,}|references\/raw|BEGIN [A-Z ]*PRIVATE KEY/i;
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name), r = relative(OUT, f); if (e.isDirectory()) { walk(f); continue; } total += statSync(f).size; count++; if (!r.startsWith('lib/') && /\.(html|css|js|json|py|txt|svg|xml|webmanifest)$/.test(r)) { const m = read(f).match(PRIVATE); if (m) { rmSync(OUT, { recursive: true }); fail(`${r} contains "${m[0]}", which should not be public`); } } } })(OUT);
console.log(`dist/ is ready: ${count} files, ${(total / 1e6).toFixed(1)} MB. Data: ${data.join(', ')}. Model and viewer files: ${order.filter(f => !f.startsWith(MODULES)).length}.`);
