/* Mixes the music and the effects into 48 kHz stereo. Knows nothing about the machine, so the tests on this computer hear exactly what the console plays.
   data/sound.bin, made by tools/sound.mjs, big-endian: "GCS1", tracks, sounds, 0. Then 48 bytes for each track: where it is, how many samples, where its loop starts (-1: it does not repeat), the two samples before the loop, and 8 pairs of numbers for guessing the next sample. The first two sounds are the music, with two tracks each, left and right. */
#ifndef SOUND_H
#define SOUND_H
#include <stdbool.h>
#include <stdint.h>
enum { S_CALM, S_BUSY, S_KNOCK1, S_KNOCK2, S_KNOCK3, S_KNOCK4, S_KNOCK5, S_KNOCK6, S_KNOCK7, S_KNOCK8, S_CHORD, S_MOVE, S_GROUP, S_CHANGE, S_OPEN, S_BACK, S_LIFT, S_DROP, S_LIDOPEN, S_LIDSHUT, S_DISCIN, S_DISCOUT, S_POWERON, S_POWEROFF, S_RESET, S_RATCHET1, S_RATCHET2, S_END, S_XRAY, S_SOLID, S_FAN, SOUNDS };
typedef struct { const uint8_t *data; int samples, loop; int16_t before[2], guess[16]; } Track;
typedef struct { float calm, busy, effects, fan; } Levels;                /* 0 to 1 */
extern struct SoundStats { int32_t blocks, loudest, clipped, playing, started, music; } sound_stats;   /* for tests and flows. music: samples since it began */
bool sound_load(const uint8_t *file);
void sound_play(int sound);                                               /* may be called while sound_mix() runs in another thread */
void sound_music(void);                                                   /* start it from the beginning */
void sound_levels(Levels l);                                              /* reached within one block, without a click */
void sound_mix(int16_t *out, int frames);                                 /* left and right in turn */
void sound_start(void);                                                   /* the console's part, in speaker.c */
void sound_stop(void);
extern int32_t sound_late;                                                /* blocks that were not ready in time. Must stay 0 */
#endif
