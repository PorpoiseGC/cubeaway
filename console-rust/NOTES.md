# Cubeaway in Rust: notes

Turn a GameCube, open its lid, see through its case and take it apart. The first version was written in C and lives in [`../console`](../console). It is called the first explorer below. This one reads the shapes, pictures, letters and sounds from `../console/data`.

## The same as the first one

- **Pictures.** The 15 views and the 4 screens of the first explorer are the approved pictures here. 15 of those 19 passed gcdev's comparison without a change. Four (`open`, `plugged`, `reveal`, `xray`) differed in 0.07 to 0.24 % of the dots, all at edges, and were approved again after a look side by side. The cause is rounding: Porpoise keeps places in other steps than the first explorer did.
- **The newer model.** On 2026-12-30 the shapes in `../console/data` were made again from the model that follows the 3D scans. 19 pictures here were renewed. They differ from the C version's approved ones in at most 0.07 % of the dots.
- **The intro.** It has the C version's name and its newer end: the sides of the cube come away, and the console inside opens and claps shut. The four views of it (`roll`, `reveal`, `away`, `opened`) differ from the C version's in at most 235 dots, all at edges.
- **Sound.** Porpoise's mixer gave the same 5.8 million samples as the first explorer's, one for one, with the music, all 28 effects and a change of volume. The fan was silent in that comparison, because it starts one block of sound later here.
- **Behaviour.** The tests in `src/tests.rs` ask for what the first explorer's tests asked for.
- **Cost.** `gcdev.toml` has the first explorer's own budgets for eleven views. Seven pass in Dolphin. Four are over since the shapes follow the 3D scans: `plugged` with 47,702 triangles of 42,000 and 113,342 corners of 98,000, `treecase` with 93,963 corners of 90,000, `close` with 32,562 triangles of 32,000 and 70,050 corners of 70,000, and `shut` with 47,140 corners of 47,000.

## Different

- Each triangle is stored once. The C version keeps the shapes for the outside beside the full ones. Here the outside is one list and the rest another, and the full shape is both. That saves 2.4 MB, so the release is 15,835,488 bytes and Swiss has room for it, which ends at about 16,744,000.
- The console shuts, and the sides of the cube fade, with a square and not with a power of 2.2, because Porpoise has no powers.
- An effect that begins while all voices are busy is left out. The first explorer cut off the oldest one.
- There is no message for a damaged model, because the model is part of the program.

## Not checked

- A frame in the middle of a movement was never compared with the first explorer. Only the resting views were.
- The release is far too large for the 150 blocks of a memory card. It needs an SD card.
