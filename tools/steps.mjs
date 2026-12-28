// Pictures of every guide step, for checking by eye. With the server on: node tools/steps.mjs <version> <folder> [how far through each step, 0 to 1]
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs';
const [, , version = 'laserbear', out = 'shots', part = '1'] = process.argv; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 640 } }); p.on('pageerror', e => { console.log('ERROR', e.message); process.exit(1); });
await p.goto(`http://localhost:${process.env.PORT || 8767}/viewer/bare.html`); await p.waitForFunction('window.ready', null, { timeout: 25000 });
const n = await p.evaluate(async (v) => { const { createProcedure } = await import('/src/procedure.js'), guide = await (await fetch('/data/install.json')).json(); window.proc = createProcedure(gc, guide, v); stage.controls.enabled = false; return proc.count; }, version);
for (let i = 1; i <= n; i++) { const id = await p.evaluate(([i, t]) => { const s = proc.steps[i - 1]; proc.show(i, t); stage.controls.target.set(...s.camera.at); stage.camera.position.set(...s.camera.eye); stage.camera.lookAt(...s.camera.at); stage.draw(); return s.id; }, [i, +part]); await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${String(i).padStart(2, '0')}-${id}.png` }); }
await b.close();
