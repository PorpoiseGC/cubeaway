// Is the page smooth the first time somebody opens it? Presses the power button at once, while the model is still being built, and measures the time between pictures during the end of the intro and the seconds after it. Run: node tools/frames.mjs. Needs Chrome.
// A first visit is the hard case: when the intro is played again, everything has been built already.
import { spawn } from 'node:child_process'; import { join } from 'node:path'; import { chromium } from 'playwright-core';
const PORT = 8951, LIMIT = 50, server = spawn(process.execPath, ['serve.mjs'], { cwd: join(import.meta.dirname, '..'), env: { ...process.env, PORT } }); await new Promise(r => server.stdout.once('data', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] }); let bad = 0;
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); let worker = false; p.on('worker', () => { worker = true; }); await p.route(u => u.hostname !== 'localhost', r => r.abort());
  await p.addInitScript(() => { const seen = window.seen = { ending: [], after: [] }; let last = 0; const tick = (now) => { requestAnimationFrame(tick); const at = document.querySelector('#view canvas.wide') ? 'ending' : window.ready && !document.getElementById('boot') && !document.getElementById('off') ? 'after' : null; if (at && last) seen[at].push(now - last); last = now; }; requestAnimationFrame(tick); });
  await p.goto(`http://localhost:${PORT}/viewer/`); await p.getByRole('button', { name: /Turn on/ }).click(); await p.waitForFunction(() => window.seen.after.length > 5, null, { timeout: 60000 }); await p.waitForTimeout(5000);
  for (const [at, gaps] of Object.entries(await p.evaluate(() => window.seen))) { const worst = Math.max(0, ...gaps), ok = gaps.length > 20 && worst < LIMIT; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${at}: ${gaps.length} pictures, longest gap ${worst.toFixed(0)} ms, the limit is ${LIMIT}`); }
  if (!worker) { bad++; console.log('FAIL the model was not built in a worker'); }
} finally { await browser.close(); server.kill(); }
process.exit(bad ? 1 : 0);
