# Cubeaway in Rust: notes

Turn a GameCube, open its lid, see through its case and take it apart. The first version was written in C and lives in [`../console`](../console). It is called the first explorer below. This one reads the shapes, pictures, letters and sounds from `../console/data`.

## The same as the first one

- **Pictures.** The 15 views and the 4 screens of the first explorer are the approved pictures here. 15 of those 19 passed gcdev's comparison without a change. Four (`open`, `plugged`, `reveal`, `xray`) differed in 0.07 to 0.24 % of the dots, all at edges, and were approved again after a look side by side. The cause is rounding: Porpoise keeps places in other steps than the first explorer did.
- **The newer model.** On 2026-12-30 the shapes in `../console/data` were made again from the model that follows the 3D scans. 19 pictures here were renewed. They differ from the C version's approved ones in at most 0.07 % of the dots. With the Porpoise of 2027-01-02, five of them changed by at most 23 of 255 steps of brightness, in 0.05 to 0.45 % of the dots, and were renewed.
- **The intro.** It has the C version's name and its newer end: the sides of the cube come away, and the console inside opens and claps shut. The four views of it (`roll`, `reveal`, `away`, `opened`) differ from the C version's in at most 235 dots, all at edges.
- **Sound.** The music, all 28 effects and the volumes are those of the first explorer. There, the processor mixes them. Here, the sound chip does, at 48,000 samples a second.
- **Behaviour.** The tests in `src/tests.rs` ask for what the first explorer's tests asked for.
- **Cost.** `gcdev.toml` has the first explorer's own budgets for eleven views. Seven pass in Dolphin. Four are over since the shapes follow the 3D scans: `plugged` with 47,852 triangles of 42,000 and 113,796 vertices of 98,000, `treecase` with 94,405 vertices of 90,000, `close` with 32,708 triangles of 32,000 and 70,492 vertices of 70,000, and `shut` with 47,582 vertices of 47,000. `all_vertices` was called `corners` before, and now also counts the floor, the shadows and the words.

## Different

- Each triangle is stored once. The C version keeps the shapes for the outside beside the full ones. Here the outside is one list and the rest another, and the full shape is both. That saves 2.4 MB, so the `.dol` is 16,058,592 bytes and Swiss has room for it, which ends at about 16,744,000. In memory the program ends at `80fb7760`. The start of a disc image needs the space from `81200000`, so 2.4 MB are free there. 223,000 bytes came with the Porpoise of 2027-01-02, all of them code.
- The console shuts, and the sides of the cube fade, with a square and not with a power of 2.2, because Porpoise had no powers at that time.
- When the sound chip has no time for another effect, the quietest one stops. The first explorer cut off the oldest one.
- There is no message for a damaged model, because the model is part of the program.

## Not checked

- A frame in the middle of a movement was never compared with the first explorer. Only the resting views were.
- The release is far too large for the 150 blocks of a memory card. It needs an SD card.
