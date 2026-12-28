# Cubeaway

Take a GameCube apart without a screwdriver. Cubeaway is a 3D GameCube you can turn, open and pull apart, piece by piece. It runs in a browser, and on a GameCube.

**Early, and not announced.**

| Folder | Contents |
|---|---|
| [`web/`](web) | The browser version, the 3D model itself, and the PicoLoader installation guide that plays on it |
| [`console/`](console) | The GameCube version, in C with libogc2. Its shapes are made from the model in `web/` |

Both keep their full history from when they were separate projects.

## Try it

**In a browser:** `cd web && npm install && npm start`, then open http://localhost:8767/viewer/.

**On a GameCube:** `cd console && make` with devkitPPC and libogc2. This makes `cubeaway.dol`. The [console README](console/README.md) has the controls.

## What has been tested

| Version | Tested on |
|---|---|
| Browser | Chrome on a Mac, and automatic checks of every part, screw and guide step |
| GameCube | The Dolphin emulator only. **It has not run on a real console yet** |

## How this was made

The code, model and text were made by Claude, an AI model, directed by Luke Towers. Measurements come from photographs, published dimensions and design files, listed in [`web/references/SOURCES.md`](web/references/SOURCES.md). Some sizes are estimates, and the data says which. The music was made with Suno.

## Credits

The PicoLoader boards come from the design files of [PicoLoader](https://github.com/makeo/PicoLoader) by makeo, under GPL-2.0. The other work we use is listed in [`console/THIRD-PARTY.txt`](console/THIRD-PARTY.txt).

Nintendo and GameCube are names of Nintendo. This project is not connected with Nintendo.
