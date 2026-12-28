# The public site

`https://gamecube.guide` is the viewer, built into plain files and served by Cloudflare. This folder holds the pages that exist only on the public site. The rest comes from `viewer/`, `src/` and `data/` when you build.

## Build and publish

```bash
node tools/build-site.mjs
```

```bash
npx wrangler@4.177.0 dev --port 8790
```

```bash
npx wrangler@4.177.0 deploy
```

The first makes `dist/`. The second serves it at http://localhost:8790 the way Cloudflare will. The third publishes it, after a one-time `npx wrangler@4.177.0 login`. The build needs `npm install` and Chrome, which takes the share image and icons from the model. The icons leave out the lettering on the case. `--no-pictures` skips them.

To go back to the version before, run `npx wrangler@4.177.0 rollback`.

## What the build does

- Follows the imports from `viewer/page.js` and copies only the files they reach, so new model files need no change here.
- Copies the parts of Three.js and its helpers that are used, with their licences. The only things the site loads from other hosts are the Fathom script and Cloudflare's Web Analytics script, which Cloudflare adds to the pages itself. The security header blocks everything else.
- Changes nothing about how the page looks or works. It is `viewer/index.html`, the same page as on localhost. The plain address waits for the power button, since browsers allow sound only after a press. Links such as `#explore/heatsink` skip it and load without sound.
- Adds the title, description, share tags, structured data, sitemap, icons and the credits page.
- Puts our own code, styles and data in `app-<hash>/`, named after its contents. A page never mixes two versions. Browsers keep it for five minutes only, because the same rule covers "not found" answers while a new version spreads. The service worker keeps repeat visits fast.
- Makes it an installable app that works offline: `site.webmanifest`, and `sw.js` with the list of files to keep. The page is fetched fresh when there is a connection, so updates show up at once.
- Leaves Fathom out while it takes pictures, so builds are not counted as visits. Opening the local preview yourself may be.
- Stops if `viewer/index.html` no longer has the title, icon link, import map, scripts or credits link it looks for, if the built page has an error, or if a file contains a home folder path or an email address.

`references/`, `tools/` and `node_modules/` are never copied, except `tools/import-picoloader.py`. It is published with the GPL-2.0 licence text because it is how the PicoLoader data file was made.
