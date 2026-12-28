# Cubeaway for the GameCube

Look inside a GameCube, on a GameCube. The console on the screen can be turned, opened, seen through and pulled apart, part by part, each with its name and what it does. There are 133 parts, counting the PicoLoader, the adapters, a wired controller, a WaveBird and two memory cards. It is the console version of the browser viewer in `../web`, made for a controller instead of a mouse.

**It has only run in Dolphin so far.** How fast it is on a real console, and how it looks on a TV, is not known yet: `gcdev hw checklist` leads through that.

## Controls

| | |
|---|---|
| C-stick | go round the console, the way you push |
| Stick down, up | closer, further |
| Z held, C-stick | move the view sideways, up and down. Let go of Z and the C-stick turns again |
| R, L | pull apart, put together. Squeeze harder to go faster |
| D-pad | the tree of all parts, beside the console. Up and down move, right opens a branch, left closes it, A goes to the part, B goes back. The part under the cursor lights up, also deep inside. While a part is picked up: left and right for the next part, up and down for the next group |
| Z held, stick | point at a part. Let go to keep the part under the pointer |
| A | use the part: open the lid, turn on, press reset, put a disc in, or pick it up |
| Y | pick the part up to look at it alone, or put it down |
| X | see through the case |
| B | let go of the part, or put the view back in the middle, at its normal distance |
| START | menu, on two pages that L and R turn. Console: colour, power, disc, controller, WaveBird, memory cards, PicoLoader, SD card and network adapters. Settings: turning when idle, music, sound effects, rumble, smooth edges, screen shape, and this list |

It begins with a cube that rolls around a square, the same as the web version. Any button skips it.

## Working on it

It is built with libogc2 and [gcdev](https://github.com/LukeTowers/gcdev).

| | |
|---|---|
| `gcdev dev` | rebuild and relaunch on save |
| `gcdev test` | unit tests on this computer, then the self-test and all flows in Dolphin |
| `gcdev perf shut` | profile a view and check its budget. Also `close`, `apart`, `xray`, `closeray`, `board`, `nearboard` |
| `make count` | what every view sends to the graphics chip, from all sides |
| `node tools/disc.mjs` | make `data/disc.bin`, the picture on the disc, again from `art/disc.png`. Needs ffmpeg |
| `make holes` | looks for gaps: compares 200 views, pixel by pixel, with the web model as it is. Run it after every bake |
| `node tools/bake.mjs` | make `data/model.bin` again from `../web`. Takes about three minutes the first time, less when the shapes have not changed |
| `node tools/bake.mjs ../web HEAD` | the same from the current commit, which `data/source.json` then remembers. Use this form first: the commit remembered now is from before the two projects were joined, when the folders were different. The branch `newer-model` has a first try |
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

With everything plugged in, the web viewer has 806,000 triangles, far too many. `bake.mjs` makes five versions of every part, and `source/view.c` picks one by distance:

| Version | Triangles, all parts | Used |
|---|---|---|
| near | 229,875 | a part held up close |
| close | 74,240 | the whole console from close by: only what can be seen from outside |
| far | 111,974 | partly pulled apart, or seen through the case |
| outside | 46,738 | the whole console from further away: only what can be seen from outside |
| coarse | 61,388 | far away, and the see-through case |

Each version is cut into groups of triangles that face about the same way and lie together. Before drawing, the program leaves out every group that faces away or is off the screen. `make count` shows what is left from 32 directions for each view, and `make unit` checks that nothing visible is ever left out.

To find what can be seen from outside, `tools/sky.c` draws the console from 1,500 directions and keeps every triangle that shows. An earlier version sent a few rays from each triangle instead and left out too much, which showed as holes in the case. `make holes` guards against that. It also found that making shapes simpler could lose a face while all its corners stayed close to the surface. `tools/mesh.mjs` now follows points inside every face too.

Drawn in one picture, counted by the program in Dolphin. The first two columns are from before this was done:

| View | Triangles before | Pixels before | Triangles now | Pixels now |
|---|---|---|---|---|
| Whole | 19,519 | 658,476 | 17,316 | 1,021,680 |
| Whole, as close as you can go | 136,464 | 994,668 | 29,941 | 824,248 |
| Pulled apart | 47,133 | 471,940 | 23,710 | 889,328 |
| See-through | 80,339 | 909,408 | 40,787 | 1,371,288 |
| See-through, close | 154,106 | 1,757,160 | 48,911 | 1,588,856 |
| Motherboard held up | 7,531 | 556,004 | 4,389 | 813,088 |
| Motherboard, close | 44,105 | 1,042,328 | 27,820 | 1,048,572 |
| Both controllers and both cards | | | 37,027 | 1,017,420 |

About 307,000 of the pixels in the last column are one more full screen, for smooth edges. They are only drawn while something moves.

The background is a soft glow in the colour of the case, which costs no more than a plain one, and a floor of tiles. The floor adds about 200,000 pixels to the normal view.

Swiss can start a program of about 16.7 MB at most, and needs it in main memory in one piece first. This one is 16.0 MB, so new shapes must make room for themselves. What can be seen from outside shares its table of points with the fuller version, which saves about half a megabyte.

## If it cannot start

When memory runs out or the model is damaged, the reason is shown on the TV together with where memory ends. An end at or below `81000000` means the loader took the console for one with 16 MB. The program needs the full 24 MB.

## How it looks smooth

The controllers and memory cards are on top of any of the four consoles, so each part also says what must be plugged in for it to be there. They slide in and out, a card holds the door of its slot open, and the buttons, triggers and sticks of both controllers copy the one in your hands.

Each picture is moved by less than a pixel and mixed with the ones before it. The faster things move, the less of the past is kept, so nothing leaves a trail. Once all is still, 16 pictures are averaged and the result is shown again without drawing the console. "Smooth edges" in the menu turns it off.

Surfaces reflect a small picture of a studio, made when the program starts: a sharp copy for glossy parts and a blurred one for dull parts. Seams, vents and sockets are darker because the bake shortens the normals there, which costs the graphics chip nothing. The picture on the disc is the original artwork from gamecube.guide.

Positions are 16-bit numbers that the graphics chip looks up, in the order it needs them. Normals (3 bytes) and a colour number (1 byte) travel in the display list. A case colour is one table of colours, so changing it costs nothing. Cables that bend are baked in seven positions and blended by the processor. The background is drawn after the solid parts, so what they cover is never shaded.

## Sound

There are two pieces of music, a calm one and a busier one. They play all the time, on the same beat, and pulling the console apart fades from the first to the second. The calm one repeats every 12 bars and the busy one every 10, so together they take 2 minutes 40 to come round. Each has a beginning that plays once.

To swap in another piece, put it in `music/`, and change its line in `tools/sound.mjs`: where the loop begins, how long it is in seconds, and how many bars that is. Both need about the same tempo and related keys.

Every effect is made from plain waves and noise in `tools/sound.mjs`. The knocks and the chord of the intro use the notes of the web version. `source/app.c` decides when each one plays. All sound is stored at 4 bits a sample, 4.4 MB in total, and the processor unpacks and mixes it.

## Left out

The install guide, the hardware versions, the Game Boy Player, taking parts out by hand, and remembering settings between runs. The small print on the jewel breaks up at 480 lines until you go closer.

## Licence

Not decided. The PicoLoader parts come from a GPL-2.0 project, so publishing this program, as source or as a DOL, means following those terms. The music was made with Suno, whose terms depend on the plan it was made with: check them before publishing. See `THIRD-PARTY.txt`. `gcdev release` refuses until `gcdev.toml` names a licence.
