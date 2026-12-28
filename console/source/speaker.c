/* Hands blocks of sound to the console's audio hardware. It asks for the next one when it begins the last, and a thread of its own mixes it, so a slow picture never makes the sound stutter. */
#include <gccore.h>
#include <string.h>
#include "sound.h"
#define FRAMES 512                                                        /* 10.7 ms */
static s16 block[3][FRAMES * 2] ATTRIBUTE_ALIGN(32); static volatile u32 next, mixed; static volatile bool on; static sem_t wake; static lwp_t mixer; int32_t sound_late;   /* how often a block was not ready in time */

static void asks(void) { /* a block has begun: name the one after it */
	if (mixed > next) next++; else sound_late++;
	AUDIO_InitDMA((u32)block[next % 3], sizeof block[0]); LWP_SemPost(wake);
}
static void *mix(void *x) {
	while (on) { LWP_SemWait(wake); while (on && mixed < next + 1) { s16 *b = block[(mixed + 1) % 3]; sound_mix(b, FRAMES); for (int i = 0; i < FRAMES * 2; i += 2) { s16 left = b[i]; b[i] = b[i + 1]; b[i + 1] = left; } /* this hardware takes the right side first */ DCFlushRange(b, sizeof block[0]); mixed++; } }
	return NULL;
}
void sound_start(void) {
	memset(block, 0, sizeof block); DCFlushRange(block, sizeof block); on = true; next = 0; mixed = 1; /* block 0 plays first and block 1 is ready, both silent */ LWP_SemInit(&wake, 0, 8); LWP_CreateThread(&mixer, mix, NULL, NULL, 16 * 1024, 100);
	AUDIO_Init(NULL); AUDIO_SetDSPSampleRate(AI_SAMPLERATE_48KHZ); AUDIO_RegisterDMACallback(asks); AUDIO_InitDMA((u32)block[0], sizeof block[0]); AUDIO_StartDMA();
}
void sound_stop(void) { sound_levels((Levels){0}); for (int i = 0; i < 4; i++) VIDEO_WaitVSync(); AUDIO_StopDMA(); AUDIO_RegisterDMACallback(NULL); on = false; LWP_SemPost(wake); LWP_JoinThread(mixer, NULL); }
