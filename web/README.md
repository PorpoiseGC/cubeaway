# GameCube console model

A 3D model of a Nintendo GameCube and its internals, in four hardware versions, built from code with Three.js. Every part and screw is its own named object, so other tools can move, hide, highlight or explain it. It also includes three versions of the PicoLoader mod, two Laser Bear adapters for the ports underneath (SD2SP2 V2.0 ACE and ETH2SP1), the Game Boy Player with a cartridge, and a step-by-step install guide that plays on the model.

## Run it

```bash
npm install
npm start
```

Then open http://localhost:8767/viewer/. **Explore** lets you use the console and take it apart by hand: click buttons, the lid, covers and screws to work them, and double-click bigger parts to lift them out onto the table. It knows what has to come off first. Press **View alone** to hold one part up by itself: turn it to see every side, and go through the parts with Previous and Next or the arrow keys (up and down go to the next group, Esc puts it down). Screws are sorted by kind into the lid of an LTT precision bit case, which works as a parts tray. Plug a controller, a WaveBird or memory cards in at the front, press their buttons, and take the wired controller apart too. Tick an adapter to swap it in for its port cover, or click **Show a Platinum with all three mods**. **Install guide** plays the install. Links work too: `#explore/heatsink`, `#explore/heatsink/alone`, `#guide/laserbear/11`.

| Command | What it does |
|---|---|
| `npm run check` | Checks names, screw counts, sizes, fit inside the case, every console version, that every guide ends with a complete console, and that no part cuts through another, standing still or while a guide plays. Takes about a minute |
| `node tools/overlaps.mjs laserbear DOL-101` | Lists parts that cut through each other |
| `node tools/motion.mjs laserbear` | The same, while the guide plays |
| `node tools/sight.mjs laserbear` | Checks that the camera can see every screw while it turns in the guide |
| `node tools/teardown.mjs` | Takes every part off and puts it back, checking the order and the views |
| `node tools/screws.mjs hand` or `laserbear` | Checks that no screw passes through anything on its way out or in, by hand or in a guide |
| `node tools/smooth.mjs` | Checks that the flex cables fold smoothly, with no sudden jumps |
| `node tools/lid.mjs` | Checks that the disc lid clears everything as it opens |
| `node tools/timing.mjs laserbear` | Lists the moves in each guide step and how long they take |
| `node tools/steps.mjs laserbear folder` | Takes a picture of every guide step |
| `npm run export -- file.glb laserbear black adapters` | Writes a GLB for Blender or a game engine, in metres, with part names |
| `node tools/shots.mjs script.json folder` | Takes pictures of the model (needs Chrome and the server running) |
| `npm run import:picoloader -- <PicoLoader clone>` | Rebuilds the cable, board and mount data from the PicoLoader design files |

## Use it in another tool

```js
import { createGameCube, createProcedure } from 'gamecube-console-model';
const gc = createGameCube({ console, picoloader, parts, colour: 'indigo', mod: 'laserbear' }); // the first three are the JSON files in data/
scene.add(gc.root);
gc.explode(0.5); gc.lid(1); gc.colour('spice'); gc.highlight(['port-drive']); gc.ghost(['heatsink']);
gc.revise('DOL-101');                    // DOL-001, DOL-001-late, DOL-002 or DOL-101
gc.place('drive', { move: [0, 80, 0] }); // mm and degrees from where it belongs
gc.adapt(['sd2sp2', 'eth2sp1']);         // plugged in underneath, in place of their covers. 'gbplayer' as well
gc.attach(['controller', 'memory-card-a']); // at the front. 'wavebird' and 'memory-card-b' as well
gc.kitColour('gbplayer', 'black');       // 'sd2sp2', 'eth2sp1' and 'gbplayer' follow the console's colour until you set one. 'match' goes back
gc.bend(1);                              // the flap in the top shield, bent to let the mod cable out
gc.flex({ fold: 1, route: 0, out: 1 });  // the board follows the end of its cable
const guide = createProcedure(gc, install, 'laserbear');
guide.camera(5, 0.4);                    // { eye, at }: follows each screw as it turns
guide.show(5, 0.4);                      // step 5, 40% done. Play it over guide.seconds[5] seconds
```

To show the console sooner, pass `later: true`. That leaves out the Game Boy Player, controllers and memory cards at first. Call `gc.step()` until it returns false to build them bit by bit, and set `gc.onWhole` to hear when they are in. Asking for one of them early builds the rest at once.

Building takes a few seconds and stops everything else on a page. In a browser, let a worker do it: `const made = await make({ console, picoloader })`, then pass `made` to `createGameCube` too. `make` gives `null` if there can be no worker, and then the page builds the model itself. A worker cannot use an import map, so the server has to write out the paths of the library imports, as `serve.mjs` and `tools/build-site.mjs` do.

`createTeardown(gc)` takes parts off one at a time: `plan(id)` lists what has to happen first, and `move(id)` returns one movement to play. `clearView(gc, id)` finds a camera position with a clear view of a part.

Units are millimetres. As you face the front, x is right, y is up from the table and z is toward you. The origin is under the middle of the case. The model has no textures and does not touch the page, so it also runs in Node.

## Where things are

| Path | Contents |
|---|---|
| `data/console.json` | Console measurements, each with how sure we are of it |
| `data/parts.json` | Name, description and take-apart direction of every part. Made by `tools/make-parts.mjs` |
| `data/install.json` | The install guide. Made by `tools/make-guide.py` |
| `data/picoloader-parts.json` | Exact cable, board and mount shapes from the PicoLoader design files |
| `src/` | The model: `shell`, `front`, `board`, `shields`, `drive`, `power`, `picoloader`, `laserbear`, `adapters` (SD2SP2 and ETH2SP1), `gbplayer` (Game Boy Player and cartridge), `controller` (the wired controller, WaveBird and receiver), `padbody` (the shape of their case), `padinside` (what is inside the wired one), `memcard` (memory cards), `solid` (turns a shape given by a formula into triangles), `tray` (the screw tray and where each screw lies in it), `lid` (how the disc lid moves), `flex` (the bending cables), `procedure` (plays the guide), `teardown` (takes it apart by hand), `view` (finds clear camera views), `kit` (shape helpers), `index` (puts it together) |
| `viewer/` | The web page. `sound.js` makes every sound and the music in the browser. `page.js` starts it, with the power button and the intro. `disc.js` is the disc's artwork and motor and the see-through lid. `tree.js` is the tree of parts, which works like the one in `console-explorer` |
| `references/SOURCES.md` | Every source, with links and dates. Local copies are in `references/raw/`, which git ignores because most are not ours to share |

## How accurate it is

- **Exact:** the two open-source PicoLoader cables, the open-source module and the printed mounts. They come straight from the design files.
- **Traced from 3D scans:** the case: top, base, lid, jewel, handle, front and back panels, buttons and the two serial port covers. [Wesk's 3D scans of a real GameCube](https://bitbuilt.net/forums/threads/gamecube-console-scan.4136/) were cut into slices, and the model is built from those outlines (`tools/measure/scan.py`). Over the outside faces, half of the points are within 0.35 mm of the scan and nine in ten within 0.7 mm. Lettering, and shapes that vary between those slices, are simplified. No scan of the Hi Speed Port cover was found, so it follows its opening. **For anything that needs the real shape in full detail, use [the original scans](https://bitbuilt.net/wesk/3D%20Scans/).** They are free and far more detailed than this model.
- **Matched to 3D scans:** the outsides of the [wired controller](https://bitbuilt.net/forums/threads/gamecube-oem-controller-scan.3844/), the [WaveBird and its receiver](https://bitbuilt.net/forums/threads/gamecube-wavebird-controller-scan.4003/) and the [Game Boy Player](https://bitbuilt.net/forums/threads/gamecube-gba-player-scan.5148/), also scanned by Wesk. The controllers' cases are one smooth shape fitted to each scan (`tools/measure/pads.py`), with nine in ten points of the outside within 0.2 mm on the wired controller and within 0.5 mm on the WaveBird. Their buttons and sticks are placed by the scanned holes. The receiver and the Game Boy Player are drawn with sizes read from the scans, and nine in ten points of the outside of the Game Boy Player are within about 0.6 mm. The two halves of the Game Boy Player are scanned 1.1% longer than the console's screw posts allow, so its depths are scaled to fit.
- **Published:** case size (150 x 161 x 110 mm) and chip and connector names.
- **Measured from photos:** nearly everything inside the case, and all of the Laser Bear kit and adapters. The adapters follow the outline of the covers they replace, and the rest of them is judged by eye from product photos. The lid's angle (50 degrees) comes from a photo of an open console. Where the damper wheel sits, the shape of the latch, the thickness of the toothed arc and the foot that presses the lid switches are estimates. The Game Boy Player's circuit board follows flat scans, but its inner shields are judged by eye. The screw tray's outside size is published, and its compartments are scaled from shop photos. Heights inside were solved by fitting a camera to teardown photos (`tools/measure/`), then moved to fit the scanned case. Expect errors of about 1 to 2 mm. Small hidden shapes, such as ribs under the board, are estimates.
- **Inside the controllers, and memory cards:** measured from photos. The inside of the wired controller follows the photos in one teardown, so its parts are the right ones in the right places, but their sizes are judged by eye. The insides of the WaveBird and its receiver follow photos straightened with the screw holes (`tools/measure/straighten.mjs`), so places are good to about 1.5 mm. The boards sit at the depth of the seats in the scans, but the heights of the parts on them are judged by eye. The small parts on the WaveBird's board are scattered to look right, not copied one by one. The lettering on the cases is drawn over the real letters in the scans and in photos (`src/letters.js`), in the same places and sizes. Most of it is moulded in the colour of the case on the real thing, and is printed in a contrasting ink here so it can be read. The Hi Speed port cover's label is a guess, because no scan of that cover exists. Markings on boards and chips use one simple font. How far the metal end of the plug goes in is an estimate.
- **Back of the console:** the panel, frame and handle are traced from the scans. The sockets and lettering were solved from two photos together (`tools/measure/rear.mjs`), and most points agree within about 0.5 mm. What is behind the vents is an estimate.
- **Simplified:** small components and copper tracks on the motherboard are there for looks and do not match the real circuit.
- **Hardware versions** differ in sockets, back panel, label and board marking only. It is not confirmed whether the DOL-101 has its power regulator on the main board so the model shows the separate regulator in every version. Consoles without Serial Port 2 get a blank cover, which is inferred from a parts listing. The Panasonic Q is not modelled.

Use calipers on a real console before you design anything that has to fit.

## Sound

Nintendo's start-up sound and menu music are copyrighted and this page is public, so none of them are used. Every sound and the music are original and made by the browser as they play. Anyone who has recordings from their own console can choose them under **Sound**. The files stay in that browser and are never uploaded.

## Licences

This folder is part of Cubeaway, under GPL-2.0-only. See [`../LICENSE`](../LICENSE).

`src/traced.js` and `src/padtraced.js` are made from 3D scans of a [GameCube](https://bitbuilt.net/forums/threads/gamecube-console-scan.4136/), a [controller](https://bitbuilt.net/forums/threads/gamecube-oem-controller-scan.3844/) and a [WaveBird](https://bitbuilt.net/forums/threads/gamecube-wavebird-controller-scan.4003/) by Wesk of BitBuilt, who [released them into the public domain](https://bitbuilt.net/forums/threads/wesks-3d-scans-license.5444/) under the Unlicense. Credit is not required, but please give it. You can [support Wesk's scanning on Ko-fi](https://ko-fi.com/weskmods).

`data/picoloader-parts.json` comes from [PicoLoader](https://github.com/makeo/PicoLoader) by makeo, under GPL-2.0 (`assets/picoloader/LICENSE-PicoLoader.txt`). If you publish something that contains it, those terms apply. The Nintendo, GameCube, ATI, Game Boy, LTT and Laser Bear names belong to their owners.
