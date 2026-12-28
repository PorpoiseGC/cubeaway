# References

What the model was built from. `raw/` is git-ignored, because most of it is other people's photos with no stated licence. Keep those copies for private reference and don't publish them. `images.tsv` lists every wiki photo with its address, the page it is on and a checksum, so they can be fetched again.

| What | Where from | Version | Local copy | Licence | Used for |
|---|---|---|---|---|---|
| PicoLoader design files | https://github.com/makeo/PicoLoader | `c45c2208` (2026-01-28) | `raw/PicoLoader/` | GPL-2.0 | Exact flex cables, solderless board, printed mounts |
| PicoLoader wiki, text and 50 photos | https://github.com/makeo/PicoLoader/wiki | `b9314b46` (2026-03-06) | `raw/PicoLoader.wiki/`, `raw/picoloader-wiki-images/` | none stated | Install order, cable route, mount position |
| Laser Bear PicoLoaderLB product page and 3 photos | https://www.laserbear.net/products/picoloader-rev-1-4 | read 2026-12-27 | `raw/laserbear/` | all rights reserved, do not republish | Laser Bear kit: contents, board layout, cable shape, mount. No design files exist, so sizes are scaled from the photos |
| Laser Bear install video (4:33, 2025-09-24) | https://www.youtube.com/watch?v=Q5jLDpBj9iI | transcript read 2026-12-27 | none, link only | YouTube | Folding by hand (0:21), fitting the socket (1:35), bending the shield tab with pliers and refitting the drive (2:40). Shows an older kit with the cable already attached to the Pico |
| Macho Nacho Productions PicoLoader video | https://www.youtube.com/watch?v=keQBqmzVATo | found on the product page, not watched | none, link only | YouTube | Background |
| FlippyDrive docs | https://github.com/OffBroadway/flippydrive | `be540bd3` (2025-09-28) | `../../knowledge/clones/flippydrive-docs/` | none found | Straight-down teardown photos: screws, drive, fan, front board |
| PicoBoot wiring diagram | https://github.com/webhdx/PicoBoot | `d6f52302` (2025-11-09) | `../../knowledge/clones/picoboot/` | see repository | Motherboard with the heatsink off, close-up of the front edge, DOL-101 underside |
| KunaiGC photos | https://github.com/KunaiGC/KunaiGC | `f96645ac` (2024-03-31) | `../../knowledge/clones/kunaigc/` | see repository | Serial port 1 connector and the IPL chip area |
| SD2SP2 board and photos | https://github.com/Extrems/SD2SP2 | `2f95e8e4` (2024-06-24) | `../../knowledge/clones/sd2sp2/` | see repository | Serial port 2 bay, clip tabs and finger scoops on the port covers |
| YAGCD chapter 2 | https://www.gc-forever.com/yagcd/chap2.html | captured by the knowledge base | `../../knowledge/cache/web/yagcd-chap2.*` | none stated | Connector and chip names, which video port is digital |
| Body size, 150 x 161 x 110 mm | https://en.wikipedia.org/wiki/GameCube | read 2026-12-27 through search | none | CC BY-SA | Overall size |
| Board size, about 119 x 126 mm | https://www.gc-forever.com/forums/viewtopic.php?t=3788 | read 2026-12-27 through search | none | none stated | Motherboard size. Agrees with scaling from the 27 mm Gekko package |
| iFixit teardown 1727 | https://www.ifixit.com/Teardown/Nintendo+GameCube+Teardown/1727 | read 2026-12-27 | `raw/ifixit-1727/` | CC BY-NC-SA | Heatsink screws, power supply board and its lead, shields, heights |
| Rear and underside photos | https://upload.wikimedia.org/wikipedia/commons/a/a3/Nintendo_GameCube_rear.jpg, https://upload.wikimedia.org/wikipedia/commons/f/f2/Nintendo-GameCube-Console-Bottom-BR.jpg | read 2026-12-27 | `raw/wikimedia/` | not checked, see the file pages on Wikimedia Commons | Back panel, video and power sockets, underside with the port covers off |
| XYAB replacement port covers, product render | https://stoneagegamer.com/port-covers-3-pack-for-gamecube-xyab.html | read 2026-12-27 | `raw/port-covers/` | all rights reserved, do not republish | Shape of the three port covers and their clips. These are copies, not Nintendo's own parts |
| Blank Serial Port 2 cover listing | https://arcadesupplycompany.com/products/gamecube-missing-serial-port-cover | read 2026-12-27 through search | none | none stated | Says one cover fits the DOL-001 and DOL-101 |
| ConsoleArtisan GameCube reference | https://consoleartisan.com/reference/gamecube/ | read 2026-12-27 | none | none stated | Hardware versions and connectors |
| GameCube versions table | GC-Forever wiki, `GameCube_versions`, through the knowledge base | read 2026-12-27 | `../../knowledge/` | none stated | Which boards have which ports |
| Laser Bear ETH2SP1 product page and 18 photos | https://www.laserbear.net/products/gamecube-eth2sp1-ethernet-adapter-for-swiss-bba-alternative | read 2026-12-27 | `raw/laserbear-eth2sp1/` | all rights reserved, do not republish | ETH2SP1: printed box, network board, cable to the plug, needed Swiss version |
| Laser Bear SD2SP2 V2.0 product page and 29 photos | https://www.laserbear.net/products/gamecube-sd2sp2-v2-0-sd-card-adapter-for-serial-port-2 | read 2026-12-27 | `raw/laserbear-sd2sp2-ace/` | all rights reserved, do not republish | SD2SP2 ACE: cover, card slot, tower, screws, board, needed Swiss version |
| iFixit stuck eject button guide | https://www.ifixit.com/Guide/How+to+Repair+a+Stuck+GameCube+Eject+Button/166433 | read 2026-12-27 | `raw/ifixit-166433/` | CC BY-NC-SA | Inside of the top case, latch and hinge |
| Open console photo | https://commons.wikimedia.org/wiki/File:Nintendo-GameCube-Console-FL-Open.jpg | read 2026-12-27 | `raw/wikimedia/` | public domain | Lid angle, depth, toothed arc, warning labels and the well under the lid (`tools/measure/lid.mjs`) |
| Swiss settings | https://github.com/emukidid/swiss-gc, through the knowledge base | read 2026-12-27 | `../../knowledge/clones/swiss-gc/` | see repository | Names of the settings in the SD2SP2 and ETH2SP1 steps |
| Game Boy Player booklet | https://csassets.nintendo.com/noaext/image/private/t_KA_PDF/gbplayer_trilingual | read 2026-12-27 | `raw/nintendo-gbplayer/` | Nintendo, do not republish | Outside shape, names of the parts, how to fit it |
| Game Boy Player board scans, both sides | https://assemblergames.org/viewtopic.php?t=15803 | posted 2010, read 2026-12-27 | `raw/assemblergames-gbp/` | none stated | Circuit board outline, chips and connectors |
| Game Boy Player photos | https://hitmanmcc.com/consoles/nintendo/game-boy-player | read 2026-12-27 | `raw/hitmanmcc-gbp/` | none stated, do not republish | Case, cartridge slot, underside |
| Game Boy Player photos on Wikimedia Commons | https://commons.wikimedia.org | read 2026-12-27 | `raw/wikimedia/` (`GBPlayer_Usage`, `Game-Boy-Advance-Player`, `GameCube-Game-Boy-Player`, `GameCube_Gameboy_Player_Disc`, `Gborgy2lg` to `Gborgy4lg`) | not checked, see the file pages | Case from several sides, colours |
| Game Boy Player background | https://en.wikipedia.org/wiki/Game_Boy_Player, https://metroid.fandom.com/wiki/Game_Boy_Player | read 2026-12-27 | none | CC BY-SA | Model number, year, colours |
| iFixit Game Boy Player teardown | https://www.ifixit.com/Teardown/Nintendo+GameCube+Gameboy+Player+Teardown/165022 | read 2026-12-27 | `raw/ifixit-165022/` (text only, its photos could not be fetched) | CC BY-NC-SA | Order of the inner parts |
| LTT Precision Bit Set + Case product page and 7 photos | https://www.lttstore.com/products/precision-bit-set-case | read 2026-12-27 | `raw/lttstore-precision-case/` | all rights reserved, do not republish | Screw tray: 13 compartments, hinge, corner magnets. The overall size, 98 x 155 x 37 mm, was read through search |
| ConsoleMods wiki | https://consolemods.org | not read, the site blocks automated reading | none | | Gap: may have more on hardware versions |
| PicoBoot install guide | https://support.webhdx.dev/gc/picoboot/installation-guide | read 2026-12-27 | none | none stated | Background only. PicoBoot is a different mod |

`raw/sheets/` holds contact sheets and crops made from the pictures above.
