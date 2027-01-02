# Cubeaway in Rust

Turn a GameCube, open its lid, look through its case and take it apart, on a GameCube. Every part has a name, and words about what it does.

![A purple GameCube with an open lid and a disc inside](flows/approved/look_open/open.png)

**Source code:** [the program](src), [its tests](src/tests.rs), [the scripts that play it](flows)

It is made with [Porpoise](https://github.com/PorpoiseGC/framework), and it is one of [its samples](https://github.com/PorpoiseGC/porpoise-samples). The shapes of all parts, the music and the letters come from the [C version](../console) beside it.

[Get Porpoise](https://github.com/PorpoiseGC/framework#start) first, with what it needs. Then:

```bash
git clone https://github.com/PorpoiseGC/cubeaway
```

```bash
cd cubeaway/console-rust
```

```bash
porpoise dev
```

This plays it in a window. `porpoise release` makes the files for players: `out/cubeaway.iso`, for Swiss and Dolphin, and `out/cubeaway-release.dol`, for loaders that start only a `.dol`. Dolphin plays the sound only with Config > Audio > **LLE Recompiler**.

## Controls

| | |
|---|---|
| C-stick | turn the console |
| Stick | closer and further away |
| R and L | pull it apart, and put it back together. Squeeze harder to go faster |
| A | use a part: the lid, the power, the disc |
| Y | take a part into your hand |
| X | see through the case |
| D-pad | the list of all parts |
| Z | hold it to point with the stick |
| B | let go |
| START | menu: colours, what is plugged in, settings |

## How it works

This is the largest sample. The same console can also be explored [in your browser](https://gamecube.guide/explore/).

**Every part knows two places.** One is where it belongs, and the other is where it goes when the console is apart. `apart` runs from 0 to 1, and the part is somewhere between the two. A part can be fixed to another one, and then it moves with it.

```rust
let at = place_of(part.home).lerp(place_of(part.apart), self.apart) + moved.shift;
let mut own = Matrix::from_quaternion(part.turn, at);
```

**R is not a switch.** The trigger counts with its square. A light touch moves the parts slowly, and a hard squeeze quickly.

```rust
let force = controls.right * controls.right - controls.left * controls.left;
let apart = (before + force * STEP * 0.75).clamp(0.0, 1.0);
```

**The nearest part is drawn first.** Then the chip can skip whatever lies behind it, before it works out the colours.

```rust
seen.sort_by(|a, b| a.distance.total_cmp(&b.distance));
```

**Far away, a part has a simpler shape.** Each comes in up to five versions. The program takes the simplest one whose mistakes are smaller than about half a dot on the screen. While the console is whole, it leaves out the triangles inside that nobody can see. Every triangle is stored once, so the program stays small enough to start from an SD card.

**The controller on the table copies yours.** Plug one in from the menu, and its buttons, sticks and triggers move with your own.

**The lid has a spring.** It starts fast and gets slower, because grease holds it back. When you shut it, a hand pushes it down until the latch clicks.

## How it is tested

The [first version](../console) of this program was written in C, and its pictures are the ones this version must match: 17 views and 4 screens. Tests go through every part, and check that the camera never ends up inside the console. Eleven views have a limit for how much the chip may have to draw. Four of them are over their limit since the shapes follow 3D scans of a real console: three by 1 to 5 %, and the one with everything plugged in by 16 %.

## Try this

- Change how far the lid opens: `LID_OPENS` in `src/machine.rs`.
- Make parts fly apart faster: `0.75` in `src/behaviour/step.rs`.
- Hold Z and point at something, then press Y.

## Licence

Like all of Cubeaway, it is under the [GPL, version 2](../LICENSE) only, because some of its shapes are. Porpoise and its other samples are under the MIT licence.

## Size

The program is too large for a memory card and needs an SD card. It is 16.1 MB, as `.iso` and as `.dol`. [Swiss](https://github.com/emukidid/swiss-gc) can start a `.dol` of about 16.7 MB at most.
