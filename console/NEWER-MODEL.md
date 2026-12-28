# The newer model, not finished

This branch holds the console version with the newest shapes: the opened-up WaveBird, the rebuilt lid hinge and lettering that shows on every case colour. `main` keeps the earlier shapes until the points below are solved.

| Check | Result on 2026-12-28 |
|---|---|
| Memory left | Passes, just. The first bake left 1.3 MB and the self-test asks for 3 MB. Rougher controllers (`INSIDE`, `ROUGH` and `ROUND` in `tools/bake.mjs`) brought it back |
| Specks in smooth faces, `make holes` | **Fails:** 12.7 a picture, 10 allowed. The first bake had 9.4, so the rougher controllers cause it |
| Drawing budget, `close` view | **Over:** 32,173 triangles of 32,000. `main` draws 29,941 |
| Drawing budget, `nearboard` view | **Over:** 33,904 triangles of 32,000. `main` draws 27,820 |
| Pictures | All 23 looked at. Only the intended changes, but not approved while the checks above fail |

The budgets were measured one bake earlier than the rest. A way out may be to keep the 4.4 MB of sound in the audio memory, which would leave room for finer controllers.
