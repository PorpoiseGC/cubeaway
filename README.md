<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/lockup-dark.svg">
  <img src="docs/lockup-light.svg" height="72" alt="Cubeaway">
</picture>

# Take a GameCube apart without a screwdriver

Cubeaway is a 3D GameCube you can turn, open and pull apart, piece by piece. It runs in a browser, and on a GameCube.

**[Take it apart at gamecube.guide](https://gamecube.guide/explore/)**

<a href="https://gamecube.guide/explore/"><img src="docs/apart.webp" width="420" alt="A purple GameCube coming apart: the lid with the disc, the case, the drive, the motherboard and the front panel, one above the other"></a>

| Folder | Contents |
|---|---|
| [`web/`](web) | The browser version, the 3D model itself, and the PicoLoader installation guide that plays on it |
| [`console/`](console) | The GameCube version, in C with [libogc2](https://github.com/extremscorner/libogc2). Its shapes are made from the model in `web/` |
| [`console-rust/`](console-rust) | The same GameCube version again, in Rust with [Porpoise](https://github.com/PorpoiseGC/framework). It uses the shapes, letters and sounds in `console/data/` |

All keep their full history from when they were separate projects.

## Try it

**In a browser:** `cd web && npm install && npm start`, then open http://localhost:8767/viewer/.

**On a GameCube, or in Dolphin:** get `cubeaway-VERSION.iso` from the [newest release](https://github.com/PorpoiseGC/cubeaway/releases/latest). Put it on an SD card and start it from [Swiss](https://github.com/emukidid/swiss-gc), or open it in the [Dolphin](https://dolphin-emu.org) emulator. In Dolphin, choose Config > Audio > **LLE Recompiler** first, or it is silent. For a loader that starts only `.dol` files, there is a `.dol` too. The [Rust version's README](console-rust/README.md#controls) has the controls.

**Build it yourself:** `porpoise release` in [`console-rust/`](console-rust) makes the release. It needs [Porpoise](https://github.com/PorpoiseGC/framework). `make` in [`console/`](console) makes the version in C, with devkitPPC and libogc2.

## What has been tested

| Version | Tested on |
|---|---|
| Browser | Chrome on a Mac, and automatic checks of every part, screw and guide step |
| GameCube, in C and in Rust | The Dolphin emulator, and the Rust version also on a real GameCube |

## More from PorpoiseGC

[gamecube.guide](https://gamecube.guide) explains how to run your own software on a GameCube. The console version is built and tested with [gcdev](https://github.com/PorpoiseGC/gcdev). [Porpoise](https://github.com/PorpoiseGC/framework) is for making games in Rust. The version in [`console-rust/`](console-rust) is made with it, and is listed with [its samples](https://github.com/PorpoiseGC/porpoise-samples).

## How this was made

The code, model and text were made by Claude, an AI model, directed by Luke Towers. Measurements come from 3D scans, photographs, published dimensions and design files, listed in [`web/references/SOURCES.md`](web/references/SOURCES.md). Some sizes are estimates, and the data says which. The music was made with Suno.

## Licence and credits

Cubeaway is under the [GNU General Public License, version 2](LICENSE) only.

- **3D scans** by Wesk of BitBuilt, public domain. Both versions follow Wesk's scans of a real [GameCube](https://bitbuilt.net/forums/threads/gamecube-console-scan.4136/), [controller](https://bitbuilt.net/forums/threads/gamecube-oem-controller-scan.3844/), [WaveBird and receiver](https://bitbuilt.net/forums/threads/gamecube-wavebird-controller-scan.4003/) and [Game Boy Player](https://bitbuilt.net/forums/threads/gamecube-gba-player-scan.5148/). The originals are far more detailed. If you need the exact shapes, [get them all here](https://bitbuilt.net/wesk/3D%20Scans/). You can [support that work on Ko-fi](https://ko-fi.com/weskmods).
- **PicoLoader** by [makeo](https://github.com/makeo/PicoLoader), GPL-2.0. The shapes of its boards and mounts come from its design files, converted by [`web/tools/import-picoloader.py`](web/tools/import-picoloader.py).
- **Laser Bear Industries** designs and sells the PicoLoaderLB kit, the SD2SP2 V2.0 ACE and the ETH2SP1. We drew our own models of them by looking at photographs, so they are approximate. If you want one, [buy it from them](https://www.laserbear.net/LUKETOWERS). That link takes 5% off your order and pays Luke Towers a commission. They do not make or support this project.
- **Everything else** is listed in [`console/THIRD-PARTY.txt`](console/THIRD-PARTY.txt), [`web/README.md`](web/README.md) and [`web/references/SOURCES.md`](web/references/SOURCES.md). The music is under the GPL too.

If something here is yours and you want it changed or removed, please [open an issue](https://github.com/PorpoiseGC/cubeaway/issues).

Nintendo, GameCube and the other product names belong to their owners. This project is not connected with any of them.
