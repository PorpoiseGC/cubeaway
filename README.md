# GameCube Explorer

Look inside a GameCube, on a GameCube. The console on the screen can be turned, opened, seen through and pulled apart, part by part, each with its name and what it does. There are 96 parts, counting the PicoLoader and the adapters. It is the console version of the `console-model` web viewer, made for a controller instead of a mouse.

**It has only run in Dolphin so far.** How fast it is on a real console, and how it looks on a TV, is not known yet: `gcdev hw checklist` leads through that.

## Controls

| | |
|---|---|
| Stick | turn the console, the way you push |
| C-stick up, down | closer, further |
| R, L | pull apart, put together. Squeeze harder to go faster |
| D-pad left, right | the next part. Hold it to keep going |
| D-pad up, down | the next group of parts |
| Z, held | the stick becomes a pointer. Let go to keep the part under it |
| A | use the part: open the lid, turn on, press reset, put a disc in, or pick it up |
| Y | pick the part up to look at it alone, or put it down |
| X | see through the case |
| B | let go of the part, or put the view back to its normal distance |
| START | menu: colour, PicoLoader, SD card and network adapters, disc, power, music, sound effects, rumble, screen shape, and this list |

It begins with a cube that rolls around a square, the same as the web version. Any button skips it.

## Working on it

It is built with libogc2 and [gcdev](https://github.com/LukeTowers/gcdev).

| | |
|---|---|
| `gcdev dev` | rebuild and relaunch on save |
| `gcdev test` | unit tests on this computer, then the self-test and all flows in Dolphin |
| `gcdev perf shut` | profile a view and check its budget. Also `close`, `apart`, `xray`, `closeray`, `board`, `nearboard` |
| `make count` | what every view sends to the graphics chip, from all sides |
| `node tools/bake.mjs` | make `data/model.bin` again from `../console-model`. Takes two minutes the first time, then 20 seconds |
| `node tools/bake.mjs ../console-model COMMIT` | the same from a newer commit, which `data/source.json` then remembers |
| `node tools/sound.mjs` | make `data/sound.bin` again from `music/` and the effects described in the script. Needs ffmpeg |
| `make listen` | write `build-unit/listen.wav`: a visit of a minute and a half, as it sounds on the console |
| `swift tools/font.swift` | make `data/font.bin` again |

| File | |
|---|---|
| `source/app.c` | everything the program does: controls, camera, lid, menu. Knows nothing about the GameCube, so `tests/` can test it |
| `source/model.c`, `font.c`, `m34.h` | reading the baked files, posing the parts, picking, measuring text, maths. Also tested on this computer |
| `source/view.c` | decides which parts and groups are worth drawing. Also tested on this computer |
| `source/sound.c` | mixes the music and the effects. Also tested on this computer |
| `source/draw.c`, `ui.c`, `main.c`, `speaker.c` | the graphics chip, the words and buttons, video and controller, the audio hardware |
| `flows/` | plays the program and compares pictures. `look_*` are still views, the others press buttons |

## How the model fits

The web viewer has 423,000 triangles, far too many. `bake.mjs` makes five versions of every part, and `source/view.c` picks one by distance:

| Version | Triangles, all parts | Used |
|---|---|---|
| near | 173,303 | a part held up close |
| close | 29,226 | the whole console from close by: only what can be seen from outside |
| far | 79,813 | partly pulled apart, or seen through the case |
| outside | 21,250 | the whole console from further away: only what can be seen from outside |
| coarse | 45,756 | far away, and the see-through case |

Each version is cut into groups of triangles that face about the same way and lie together. Before drawing, the program leaves out every group that faces away or is off the screen. `make count` shows what is left from 32 directions for each view, and `make unit` checks that nothing visible is ever left out.

Drawn in one picture, counted by the program in Dolphin. The first two columns are from before this was done:

| View | Triangles before | Pixels before | Triangles now | Pixels now |
|---|---|---|---|---|
| Whole | 19,519 | 658,476 | 10,818 | 490,920 |
| Whole, as close as you can go | 136,464 | 994,668 | 15,080 | 493,024 |
| Pulled apart | 47,133 | 471,940 | 27,272 | 391,892 |
| See-through | 80,339 | 909,408 | 41,845 | 792,944 |
| See-through, close | 154,106 | 1,757,160 | 50,333 | 1,257,932 |
| Motherboard held up | 7,531 | 556,004 | 4,517 | 505,292 |
| Motherboard, close | 44,105 | 1,042,328 | 27,727 | 700,988 |

Positions are 16-bit numbers that the graphics chip looks up, in the order it needs them. Normals (3 bytes) and a colour number (1 byte) travel in the display list. A case colour is one table of colours, so changing it costs nothing. Cables that bend are baked in seven positions and blended by the processor. The background is drawn after the solid parts, so what they cover is never shaded.

## Sound

There are two pieces of music, a calm one and a busier one. They play all the time, on the same beat, and pulling the console apart fades from the first to the second. The calm one repeats every 12 bars and the busy one every 10, so together they take 2 minutes 40 to come round. Each has a beginning that plays once.

To swap in another piece, put it in `music/`, and change its line in `tools/sound.mjs`: where the loop begins, how long it is in seconds, and how many bars that is. Both need about the same tempo and related keys.

Every effect is made from plain waves and noise in `tools/sound.mjs`. The knocks and the chord of the intro use the notes of the web version. `source/app.c` decides when each one plays. All sound is stored at 4 bits a sample, 4.4 MB in total, and the processor unpacks and mixes it.

## Left out

The install guide, the hardware versions, the Game Boy Player, taking parts out by hand, and remembering settings between runs. In 16:9 the model has the right shape but the words are stretched. The small print on the jewel breaks up at 480 lines until you go closer.

## Licence

Not decided. The PicoLoader parts come from a GPL-2.0 project, so publishing this program, as source or as a DOL, means following those terms. The music was made with Suno, whose terms depend on the plan it was made with: check them before publishing. See `THIRD-PARTY.txt`. `gcdev release` refuses until `gcdev.toml` names a licence.
